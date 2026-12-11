const mongoose = require('mongoose');
const { badRequest } = require('../utils/errors');

function validateCancelBookingBody(body = {}) {
  const rawReason = body?.reason;
  if (typeof rawReason !== 'string' || rawReason.trim().length === 0) {
    throw badRequest(
      'MISSING_CANCELLATION_REASON',
      'A cancellation reason is mandatory.'
    );
  }

  const reason = rawReason.trim();
  if (reason.length < 3) {
    throw badRequest(
      'INVALID_CANCELLATION_REASON',
      'Cancellation reason must be at least 3 characters.'
    );
  }

  if (reason.length > 500) {
    throw badRequest(
      'INVALID_CANCELLATION_REASON',
      'Cancellation reason must not exceed 500 characters.'
    );
  }

  return { reason };
}

function validateReassignBody(body = {}) {
  const { proposalId, reason } = body || {};

  if (!proposalId || typeof proposalId !== 'string' || !mongoose.Types.ObjectId.isValid(proposalId)) {
    throw badRequest(
      'INVALID_PROPOSAL_ID',
      'A valid proposalId (24-character MongoDB ObjectId) is required.'
    );
  }

  let normalizedReason = null;
  if (reason !== undefined && reason !== null && String(reason).trim() !== '') {
    normalizedReason = String(reason).trim();
    if (normalizedReason.length > 500) {
      throw badRequest(
        'INVALID_REASSIGNMENT_REASON',
        'Reassignment note must not exceed 500 characters.'
      );
    }
  }

  return {
    proposalId,
    reason: normalizedReason,
  };
}

function validatePaginationQuery(query = {}) {
  const rawPage = query.page !== undefined ? Number(query.page) : 1;
  const rawLimit = query.limit !== undefined ? Number(query.limit) : 20;

  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit =
    Number.isInteger(rawLimit) && rawLimit >= 1 && rawLimit <= 100
      ? rawLimit
      : 20;

  return { page, limit, skip: (page - 1) * limit };
}

module.exports = {
  validateCancelBookingBody,
  validateReassignBody,
  validatePaginationQuery,
};
