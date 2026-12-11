const mongoose = require('mongoose');
const env = require('../config/env');
const { Requirement } = require('../models/Requirement');
const { Proposal } = require('../models/Proposal');
const { Booking } = require('../models/Booking');
const { AuditLog } = require('../models/AuditLog');
const { notFound } = require('../utils/errors');
const { validatePaginationQuery } = require('../validators/bookingValidator');

const EMPTY_PROPOSAL_SUMMARY = {
  total: 0,
  active: 0,
  booked: 0,
  cancelled: 0,
  replaced: 0,
};

const PROPOSAL_SORT_ORDER = {
  BOOKED: 0,
  ACTIVE: 1,
  CANCELLED: 2,
  REPLACED: 3,
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function computeGuardrails(requirement, referenceTime = new Date()) {
  const eventTimestampMs = new Date(requirement.eventStartTime).getTime();
  const hoursUntilEvent = Number(
    ((eventTimestampMs - referenceTime.getTime()) / (1000 * 60 * 60)).toFixed(2)
  );
  const maxReassignments = requirement.maxReassignments ?? env.reassignmentCap;
  const withinCutoff = hoursUntilEvent <= env.reassignmentCutoffHours;
  const reassignmentCapReached = requirement.reassignmentCount >= maxReassignments;
  const hasActiveBooking = Boolean(requirement.activeBookingId);

  let reassignmentBlockedReason = null;
  if (hasActiveBooking) {
    reassignmentBlockedReason =
      'Current confirmed booking must be cancelled before a replacement can be assigned.';
  } else if (reassignmentCapReached) {
    reassignmentBlockedReason = `Maximum reassignment limit (${maxReassignments}) reached for this requirement.`;
  } else if (withinCutoff) {
    reassignmentBlockedReason = `Reassignment is prohibited within ${env.reassignmentCutoffHours} hours of the event start time (${Math.max(0, hoursUntilEvent).toFixed(1)}h remaining).`;
  }

  return {
    cutoffHours: env.reassignmentCutoffHours,
    hoursUntilEvent,
    withinCutoff,
    reassignmentCount: requirement.reassignmentCount,
    maxReassignments,
    remainingReassignments: Math.max(0, maxReassignments - requirement.reassignmentCount),
    reassignmentCapReached,
    hasActiveBooking,
    canCancelActiveBooking: hasActiveBooking,
    canReassign: !hasActiveBooking && !withinCutoff && !reassignmentCapReached,
    reassignmentBlockedReason,
  };
}

async function getDashboardMetrics() {
  const referenceTime = new Date();

  const [
    totalRequirements,
    currentlyBookedEvents,
    activeProposals,
    reassignmentsPerformed,
    upcomingEvents,
    requirementsNeedingAttention,
  ] = await Promise.all([
    Requirement.countDocuments({}),
    Requirement.countDocuments({ status: 'BOOKED' }),
    Proposal.countDocuments({ status: 'ACTIVE' }),
    Booking.countDocuments({ bookingType: 'REASSIGNMENT' }),
    Requirement.countDocuments({
      eventStartTime: { $gt: referenceTime },
      status: { $ne: 'CANCELLED' },
    }),
    Requirement.countDocuments({
      status: { $in: ['NEEDS_REASSIGNMENT', 'OPEN'] },
    }),
  ]);

  return {
    totalRequirements,
    currentlyBookedEvents,
    activeProposals,
    reassignmentsPerformed,
    upcomingEvents,
    requirementsNeedingAttention,
  };
}

async function aggregateProposalSummaries(requirementIds) {
  const summariesByRequirement = new Map();
  if (!requirementIds.length) return summariesByRequirement;

  for (const requirementId of requirementIds) {
    summariesByRequirement.set(String(requirementId), { ...EMPTY_PROPOSAL_SUMMARY });
  }

  const objectIds = requirementIds.map((id) => new mongoose.Types.ObjectId(id));
  const statusBuckets = await Proposal.aggregate([
    { $match: { requirementId: { $in: objectIds } } },
    {
      $group: {
        _id: { requirementId: '$requirementId', status: '$status' },
        count: { $sum: 1 },
      },
    },
  ]);

  for (const bucket of statusBuckets) {
    const summary = summariesByRequirement.get(String(bucket._id.requirementId));
    if (!summary) continue;
    summary.total += bucket.count;
    const statusKey = String(bucket._id.status).toLowerCase();
    if (statusKey in summary) {
      summary[statusKey] += bucket.count;
    }
  }

  return summariesByRequirement;
}

function enrichRequirementRecord(
  requirement,
  summariesByRequirement,
  referenceTime = new Date()
) {
  const activeBooking = requirement.activeBookingId || null;
  const activeBookingId = activeBooking ? activeBooking._id : null;

  return {
    ...requirement,
    activeBookingId,
    activeBooking,
    proposalSummary: summariesByRequirement.get(String(requirement._id)) || {
      ...EMPTY_PROPOSAL_SUMMARY,
    },
    guardrails: computeGuardrails({ ...requirement, activeBookingId }, referenceTime),
  };
}

async function listRequirements(query = {}) {
  const { page, limit, skip } = validatePaginationQuery(query);
  const filter = {};

  if (query.status && query.status !== 'ALL') {
    filter.status = String(query.status).trim().toUpperCase();
  }
  if (query.city) {
    filter.city = new RegExp(`^${escapeRegex(String(query.city).trim())}$`, 'i');
  }
  if (query.category) {
    filter.category = new RegExp(`^${escapeRegex(String(query.category).trim())}$`, 'i');
  }
  if (query.search) {
    const pattern = new RegExp(escapeRegex(String(query.search).trim()), 'i');
    filter.$or = [{ title: pattern }, { city: pattern }, { category: pattern }];
  }

  const [requirementRecords, total, metrics] = await Promise.all([
    Requirement.find(filter)
      .sort({ eventStartTime: 1 })
      .skip(skip)
      .limit(limit)
      .populate('activeBookingId')
      .lean(),
    Requirement.countDocuments(filter),
    getDashboardMetrics(),
  ]);

  const summariesByRequirement = await aggregateProposalSummaries(
    requirementRecords.map((requirement) => requirement._id)
  );
  const referenceTime = new Date();

  const requirements = requirementRecords.map((requirement) =>
    enrichRequirementRecord(requirement, summariesByRequirement, referenceTime)
  );

  return {
    metrics,
    requirements,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function getRequirementById(requirementId) {
  const requirement = await Requirement.findById(requirementId)
    .populate('activeBookingId')
    .lean();

  if (!requirement) {
    throw notFound('REQUIREMENT_NOT_FOUND', `Requirement "${requirementId}" was not found.`);
  }

  const summariesByRequirement = await aggregateProposalSummaries([requirement._id]);
  return enrichRequirementRecord(requirement, summariesByRequirement);
}

function getIneligibilityReason(status) {
  switch (status) {
    case 'ACTIVE':
      return null;
    case 'BOOKED':
      return 'Currently assigned to the active confirmed booking.';
    case 'CANCELLED':
      return 'Cancelled professional is permanently ineligible for reassignment on this requirement.';
    case 'REPLACED':
      return 'Previously replaced proposal cannot be reassigned.';
    default:
      return 'Proposal is not in ACTIVE status.';
  }
}

async function findProposalsForRequirement(requirementId) {
  const requirement = await Requirement.findById(requirementId).lean();
  if (!requirement) {
    throw notFound('REQUIREMENT_NOT_FOUND', `Requirement "${requirementId}" was not found.`);
  }

  const proposals = await Proposal.find({ requirementId })
    .sort({ quoteAmount: 1, createdAt: 1 })
    .lean();

  const annotatedProposals = proposals
    .map((proposal) => ({
      ...proposal,
      isEligibleForReassignment: proposal.status === 'ACTIVE',
      ineligibilityReason: getIneligibilityReason(proposal.status),
    }))
    .sort((first, second) => {
      const rankDiff =
        (PROPOSAL_SORT_ORDER[first.status] ?? 99) -
        (PROPOSAL_SORT_ORDER[second.status] ?? 99);
      if (rankDiff !== 0) return rankDiff;
      return first.quoteAmount - second.quoteAmount;
    });

  return {
    requirementId: String(requirement._id),
    guardrails: computeGuardrails(requirement),
    proposals: annotatedProposals,
  };
}

async function getRequirementHistory(requirementId) {
  const requirement = await Requirement.findById(requirementId).lean();
  if (!requirement) {
    throw notFound('REQUIREMENT_NOT_FOUND', `Requirement "${requirementId}" was not found.`);
  }

  const [bookings, auditLogs] = await Promise.all([
    Booking.find({ requirementId })
      .sort({ reassignmentSequence: 1, createdAt: 1 })
      .lean(),
    AuditLog.find({ requirementId })
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  return {
    requirementId: String(requirement._id),
    requirementTitle: requirement.title,
    bookings,
    auditLogs,
  };
}

module.exports = {
  computeGuardrails,
  getDashboardMetrics,
  listRequirements,
  getRequirementById,
  findProposalsForRequirement,
  getRequirementHistory,
};
