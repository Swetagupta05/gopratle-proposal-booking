const mongoose = require('mongoose');

const BOOKING_STATUSES = ['CONFIRMED', 'CANCELLED'];
const BOOKING_TYPES = ['INITIAL', 'REASSIGNMENT'];

const bookingSchema = new mongoose.Schema(
  {
    requirementId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Requirement',
      required: [true, 'requirementId is required'],
    },
    proposalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Proposal',
      required: [true, 'proposalId is required'],
    },
    professionalId: {
      type: String,
      required: [true, 'professionalId is required'],
      trim: true,
    },
    professionalName: {
      type: String,
      required: [true, 'professionalName is required'],
      trim: true,
    },
    quoteAmount: {
      type: Number,
      required: [true, 'quoteAmount is required'],
      min: 0,
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'CONFIRMED',
      required: true,
    },
    bookingType: {
      type: String,
      enum: BOOKING_TYPES,
      default: 'INITIAL',
      required: true,
    },
    reassignmentSequence: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    previousBookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
    },
    replacedProfessionalId: {
      type: String,
      default: null,
    },
    replacedProfessionalName: {
      type: String,
      default: null,
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelledByRole: {
      type: String,
      default: null,
    },
    cancelledByActor: {
      type: String,
      default: null,
    },
    cancellationRequestedAt: {
      type: Date,
      default: null,
    },
    cancellationRequestedReason: {
      type: String,
      trim: true,
      default: null,
    },
    cancellationRequestedBy: {
      type: String,
      default: null,
    },
    assignedByRole: {
      type: String,
      required: true,
      default: 'admin',
    },
    assignedByActor: {
      type: String,
      required: true,
      default: 'system',
    },
  },
  {
    timestamps: true,
    collection: 'bookings',
  }
);

// Enforces at the storage engine level that at most one CONFIRMED booking exists per requirement.
bookingSchema.index(
  { requirementId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'CONFIRMED' },
  }
);

// Enforces that a single proposal can never be booked twice.
bookingSchema.index({ proposalId: 1 }, { unique: true });

// Supports chronological chain-of-custody queries per requirement.
bookingSchema.index({ requirementId: 1, reassignmentSequence: 1, createdAt: 1 });

const Booking = mongoose.model('Booking', bookingSchema);

module.exports = {
  Booking,
  BOOKING_STATUSES,
  BOOKING_TYPES,
};
