const env = require('../config/env');
const { Requirement } = require('../models/Requirement');
const { Proposal } = require('../models/Proposal');
const { Booking } = require('../models/Booking');
const { AuditLog } = require('../models/AuditLog');
const { runWithTransaction } = require('../utils/transaction');
const { conflict, notFound } = require('../utils/errors');

function buildSessionOptions(session) {
  return session ? { session } : {};
}

async function createAuditLog(entry, session = null) {
  const [auditLog] = await AuditLog.create([entry], buildSessionOptions(session));
  return auditLog;
}

/**
 * Transitions a confirmed booking to CANCELLED without overwriting or deleting
 * the record, so financial and vendor reliability history stays auditable.
 */
async function recordBookingCancellation({ booking, reason, actor, cancelledAt, session }) {
  const sessionOptions = buildSessionOptions(session);

  const cancelledBooking = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'CONFIRMED' },
    {
      $set: {
        status: 'CANCELLED',
        cancellationReason: reason,
        cancelledAt,
        cancelledByRole: actor.role,
        cancelledByActor: actor.id,
      },
    },
    { new: true, ...sessionOptions }
  );

  if (!cancelledBooking) {
    throw conflict(
      'BOOKING_ALREADY_CANCELLED',
      'Booking was cancelled concurrently by another operation.'
    );
  }

  return cancelledBooking;
}

async function revertStandaloneCancellation({ bookingId, proposalId, shouldRevertProposal }) {
  try {
    await Booking.updateOne(
      { _id: bookingId },
      {
        $set: {
          status: 'CONFIRMED',
          cancellationReason: null,
          cancelledAt: null,
          cancelledByRole: null,
          cancelledByActor: null,
        },
      }
    );

    if (shouldRevertProposal) {
      await Proposal.updateOne(
        { _id: proposalId },
        { $set: { status: 'BOOKED', statusReason: null } }
      );
    }
  } catch (compensationErr) {
    console.error(
      '[CancellationCompensation] Failed to revert standalone changes:',
      compensationErr
    );
  }
}

/**
 * Cancels the currently booked professional for a requirement.
 * Marks both the booking and its source proposal as CANCELLED so the same
 * professional cannot be re-booked onto this requirement during reassignment.
 */
async function cancelBookedProfessional({ bookingId, reason, actor }) {
  return runWithTransaction(async (session) => {
    const sessionOptions = buildSessionOptions(session);
    const booking = await Booking.findById(bookingId, null, sessionOptions);

    if (!booking) {
      throw notFound('BOOKING_NOT_FOUND', `Booking "${bookingId}" was not found.`);
    }

    if (booking.status !== 'CONFIRMED') {
      throw conflict(
        'BOOKING_ALREADY_CANCELLED',
        `Booking "${bookingId}" is already ${booking.status} and cannot be cancelled again.`
      );
    }

    const requirement = await Requirement.findById(
      booking.requirementId,
      null,
      sessionOptions
    );
    if (!requirement) {
      throw notFound(
        'REQUIREMENT_NOT_FOUND',
        `Parent requirement "${booking.requirementId}" was not found.`
      );
    }

    const cancelledAt = new Date();
    const cancelledBooking = await recordBookingCancellation({
      booking,
      reason,
      actor,
      cancelledAt,
      session,
    });

    const cancelledProposal = await Proposal.findOneAndUpdate(
      { _id: booking.proposalId, status: 'BOOKED' },
      {
        $set: {
          status: 'CANCELLED',
          statusReason: `Booking cancelled: ${reason}`,
        },
      },
      { new: true, ...sessionOptions }
    );

    // Conditional version check prevents cancelling against a stale requirement snapshot.
    const updatedRequirement = await Requirement.findOneAndUpdate(
      {
        _id: requirement._id,
        version: requirement.version,
        activeBookingId: booking._id,
      },
      {
        $set: {
          status: 'NEEDS_REASSIGNMENT',
          activeBookingId: null,
        },
        $inc: { version: 1 },
      },
      { new: true, ...sessionOptions }
    );

    if (!updatedRequirement) {
      if (!session) {
        await revertStandaloneCancellation({
          bookingId: booking._id,
          proposalId: booking.proposalId,
          shouldRevertProposal: Boolean(cancelledProposal),
        });
      }
      throw conflict(
        'CONCURRENT_MODIFICATION',
        'Requirement state changed concurrently during cancellation. Please refresh and retry.'
      );
    }

    const auditLog = await createAuditLog(
      {
        action: 'BOOKING_CANCELLED',
        requirementId: requirement._id,
        bookingId: cancelledBooking._id,
        proposalId: booking.proposalId,
        actorRole: actor.role,
        actorId: actor.id,
        reason,
        details: {
          requirementTitle: requirement.title,
          professionalId: cancelledBooking.professionalId,
          professionalName: cancelledBooking.professionalName,
          quoteAmount: cancelledBooking.quoteAmount,
          reassignmentSequence: cancelledBooking.reassignmentSequence,
          cancelledAt: cancelledAt.toISOString(),
        },
      },
      session
    );

    return {
      booking: cancelledBooking.toObject(),
      proposal: cancelledProposal ? cancelledProposal.toObject() : null,
      requirement: updatedRequirement.toObject(),
      auditLog: auditLog.toObject(),
    };
  });
}

/**
 * Records a client's request to cancel without altering the confirmed booking,
 * preserving admin-only control over actual cancellations and reassignments.
 */
async function requestCancellation({ bookingId, reason, actor }) {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw notFound('BOOKING_NOT_FOUND', `Booking "${bookingId}" was not found.`);
  }

  if (booking.status !== 'CONFIRMED') {
    throw conflict(
      'BOOKING_NOT_ACTIVE',
      `Cancellation cannot be requested because booking is already ${booking.status}.`
    );
  }

  const requestedAt = new Date();
  const updatedBooking = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'CONFIRMED' },
    {
      $set: {
        cancellationRequestedAt: requestedAt,
        cancellationRequestedReason: reason,
        cancellationRequestedBy: actor.id,
      },
    },
    { new: true }
  );

  const auditLog = await createAuditLog({
    action: 'CANCELLATION_REQUESTED',
    requirementId: booking.requirementId,
    bookingId: booking._id,
    proposalId: booking.proposalId,
    actorRole: actor.role,
    actorId: actor.id,
    reason,
    details: {
      professionalId: booking.professionalId,
      professionalName: booking.professionalName,
      requestedAt: requestedAt.toISOString(),
    },
  });

  return {
    booking: updatedBooking.toObject(),
    auditLog: auditLog.toObject(),
  };
}

function assertRequirementEligibleForReassignment(requirement) {
  if (requirement.activeBookingId) {
    throw conflict(
      'ACTIVE_BOOKING_EXISTS',
      'Cannot reassign while a confirmed booking is still active. Cancel the active booking first.'
    );
  }

  const maxReassignments = requirement.maxReassignments ?? env.reassignmentCap;
  if (requirement.reassignmentCount >= maxReassignments) {
    throw conflict(
      'REASSIGNMENT_CAP_REACHED',
      `Maximum reassignment limit (${maxReassignments}) has been reached for this requirement.`
    );
  }

  // Block last-minute vendor swaps within 24h of start time to protect event reliability.
  const hoursUntilEvent =
    (new Date(requirement.eventStartTime).getTime() - Date.now()) / (1000 * 60 * 60);

  if (hoursUntilEvent <= env.reassignmentCutoffHours) {
    throw conflict(
      'REASSIGNMENT_CUTOFF_VIOLATION',
      `Reassignment is prohibited within ${env.reassignmentCutoffHours} hours of event start time.`
    );
  }

  return maxReassignments;
}

async function assertProposalEligibleForReassignment(proposal, requirementId, session) {
  if (!proposal.requirementId.equals(requirementId)) {
    throw conflict(
      'PROPOSAL_REQUIREMENT_MISMATCH',
      'Selected proposal does not belong to this requirement.'
    );
  }

  if (proposal.status !== 'ACTIVE') {
    const statusMessages = {
      CANCELLED:
        'Cancelled professional is permanently ineligible for reassignment on this requirement.',
      REPLACED: 'Previously replaced proposal cannot be reassigned.',
      BOOKED: 'This proposal is already booked.',
    };
    throw conflict(
      `PROPOSAL_${proposal.status}`,
      statusMessages[proposal.status] ||
        `Proposal has status "${proposal.status}" and cannot be reassigned.`
    );
  }

  const existingBookingForProposal = await Booking.findOne(
    { proposalId: proposal._id },
    null,
    buildSessionOptions(session)
  );

  if (existingBookingForProposal) {
    throw conflict(
      'DUPLICATE_PROPOSAL_BOOKING',
      'A booking record already exists for this proposal.'
    );
  }
}

async function revertStandaloneReassignment({ createdBookingId, lockedProposalId }) {
  try {
    if (createdBookingId) {
      await Booking.deleteOne({ _id: createdBookingId });
    }
    await Proposal.updateOne(
      { _id: lockedProposalId, status: 'BOOKED' },
      { $set: { status: 'ACTIVE', statusReason: null } }
    );
  } catch (compensationErr) {
    console.error(
      '[ReassignmentCompensation] Failed to revert standalone changes:',
      compensationErr
    );
  }
}

/**
 * Reassigns a requirement to an ACTIVE proposal by creating a brand-new Booking
 * record linked to the prior cancelled booking, preserving the complete history.
 */
async function reassignRequirement({ requirementId, proposalId, reason, actor }) {
  return runWithTransaction(async (session) => {
    const sessionOptions = buildSessionOptions(session);
    const requirement = await Requirement.findById(requirementId, null, sessionOptions);

    if (!requirement) {
      throw notFound('REQUIREMENT_NOT_FOUND', `Requirement "${requirementId}" was not found.`);
    }

    const maxReassignments = assertRequirementEligibleForReassignment(requirement);

    const proposal = await Proposal.findById(proposalId, null, sessionOptions);
    if (!proposal) {
      throw notFound('PROPOSAL_NOT_FOUND', `Proposal "${proposalId}" was not found.`);
    }

    await assertProposalEligibleForReassignment(proposal, requirement._id, session);

    const previousBooking = await Booking.findOne(
      { requirementId: requirement._id, status: 'CANCELLED' },
      null,
      sessionOptions
    ).sort({ reassignmentSequence: -1, cancelledAt: -1, createdAt: -1 });

    // Atomically claim the ACTIVE proposal before inserting the booking.
    const lockedProposal = await Proposal.findOneAndUpdate(
      {
        _id: proposal._id,
        requirementId: requirement._id,
        status: 'ACTIVE',
      },
      {
        $set: {
          status: 'BOOKED',
          statusReason: 'Confirmed as replacement booking',
        },
      },
      { new: true, ...sessionOptions }
    );

    if (!lockedProposal) {
      throw conflict(
        'CONCURRENT_PROPOSAL_MODIFICATION',
        'Selected proposal was claimed concurrently and is no longer ACTIVE.'
      );
    }

    const reassignmentSequence = requirement.reassignmentCount + 1;
    let createdBooking = null;

    try {
      // Partial unique index on Bookings ensures at most one CONFIRMED booking per requirement.
      const [newBooking] = await Booking.create(
        [
          {
            requirementId: requirement._id,
            proposalId: lockedProposal._id,
            professionalId: lockedProposal.professionalId,
            professionalName: lockedProposal.professionalName,
            quoteAmount: lockedProposal.quoteAmount,
            status: 'CONFIRMED',
            bookingType: 'REASSIGNMENT',
            reassignmentSequence,
            previousBookingId: previousBooking ? previousBooking._id : null,
            replacedProfessionalId: previousBooking ? previousBooking.professionalId : null,
            replacedProfessionalName: previousBooking ? previousBooking.professionalName : null,
            assignedByRole: actor.role,
            assignedByActor: actor.id,
          },
        ],
        sessionOptions
      );
      createdBooking = newBooking;

      const updatedRequirement = await Requirement.findOneAndUpdate(
        {
          _id: requirement._id,
          version: requirement.version,
          activeBookingId: null,
          reassignmentCount: { $lt: maxReassignments },
        },
        {
          $set: {
            activeBookingId: createdBooking._id,
            status: 'BOOKED',
          },
          $inc: {
            reassignmentCount: 1,
            version: 1,
          },
        },
        { new: true, ...sessionOptions }
      );

      if (!updatedRequirement) {
        throw conflict(
          'CONCURRENT_MODIFICATION',
          'Requirement was modified concurrently by another administrator.'
        );
      }

      let supersededProposal = null;
      if (previousBooking) {
        supersededProposal = await Proposal.findOneAndUpdate(
          { _id: previousBooking.proposalId, status: 'CANCELLED' },
          {
            $set: {
              status: 'REPLACED',
              statusReason: `Replaced by ${lockedProposal.professionalName} (Booking #${reassignmentSequence})`,
            },
          },
          { new: true, ...sessionOptions }
        );
      }

      const auditLog = await createAuditLog(
        {
          action: 'REQUIREMENT_REASSIGNED',
          requirementId: requirement._id,
          bookingId: createdBooking._id,
          previousBookingId: previousBooking ? previousBooking._id : null,
          proposalId: lockedProposal._id,
          actorRole: actor.role,
          actorId: actor.id,
          reason:
            reason || `Reassigned to ${lockedProposal.professionalName} after cancellation`,
          details: {
            requirementTitle: requirement.title,
            reassignmentSequence,
            originalBookingId: previousBooking ? String(previousBooking._id) : null,
            originalProfessionalId: previousBooking ? previousBooking.professionalId : null,
            originalProfessionalName: previousBooking
              ? previousBooking.professionalName
              : null,
            cancellationReason: previousBooking ? previousBooking.cancellationReason : null,
            cancellationTimestamp: previousBooking?.cancelledAt
              ? previousBooking.cancelledAt.toISOString()
              : null,
            replacementBookingId: String(createdBooking._id),
            replacementProfessionalId: createdBooking.professionalId,
            replacementProfessionalName: createdBooking.professionalName,
            replacementQuoteAmount: createdBooking.quoteAmount,
          },
        },
        session
      );

      return {
        booking: createdBooking.toObject(),
        previousBooking: previousBooking ? previousBooking.toObject() : null,
        proposal: lockedProposal.toObject(),
        supersededProposal: supersededProposal ? supersededProposal.toObject() : null,
        requirement: updatedRequirement.toObject(),
        auditLog: auditLog.toObject(),
      };
    } catch (err) {
      if (!session) {
        await revertStandaloneReassignment({
          createdBookingId: createdBooking?._id || null,
          lockedProposalId: lockedProposal._id,
        });
      }

      if (err && err.code === 11000) {
        throw conflict(
          'CONCURRENT_REASSIGNMENT_CONFLICT',
          'Another reassignment was confirmed concurrently for this requirement.'
        );
      }
      throw err;
    }
  });
}

module.exports = {
  cancelBookedProfessional,
  requestCancellation,
  reassignRequirement,
  createAuditLog,
};
