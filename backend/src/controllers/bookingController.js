const bookingService = require('../services/bookingService');
const {
  validateCancelBookingBody,
  validateReassignBody,
} = require('../validators/bookingValidator');

async function cancelBooking(req, res, next) {
  try {
    const { reason } = validateCancelBookingBody(req.body);
    const result = await bookingService.cancelBookedProfessional({
      bookingId: req.params.id,
      reason,
      actor: req.actor,
    });

    return res.status(200).json({
      success: true,
      message: 'Booking cancelled and preserved in historical ledger.',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

async function requestCancellation(req, res, next) {
  try {
    const { reason } = validateCancelBookingBody(req.body);
    const result = await bookingService.requestCancellation({
      bookingId: req.params.id,
      reason,
      actor: req.actor,
    });

    return res.status(200).json({
      success: true,
      message: 'Cancellation request recorded for operations admin review.',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

async function reassignRequirement(req, res, next) {
  try {
    const { proposalId, reason } = validateReassignBody(req.body);
    const result = await bookingService.reassignRequirement({
      requirementId: req.params.id,
      proposalId,
      reason,
      actor: req.actor,
    });

    return res.status(201).json({
      success: true,
      message: 'Requirement reassigned with new confirmed booking record.',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  cancelBooking,
  requestCancellation,
  reassignRequirement,
};
