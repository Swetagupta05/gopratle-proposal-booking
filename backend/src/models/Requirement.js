const mongoose = require('mongoose');

const REQUIREMENT_STATUSES = [
  'OPEN',
  'BOOKED',
  'NEEDS_REASSIGNMENT',
  'COMPLETED',
  'CANCELLED',
];

const requirementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Requirement title is required'],
      trim: true,
      maxlength: 160,
    },
    category: {
      type: String,
      required: [true, 'Event category is required'],
      trim: true,
      maxlength: 80,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: 80,
    },
    eventStartTime: {
      type: Date,
      required: [true, 'Event start time is required'],
    },
    status: {
      type: String,
      enum: REQUIREMENT_STATUSES,
      default: 'OPEN',
      required: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: 2000,
    },
    activeBookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
    },
    reassignmentCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxReassignments: {
      type: Number,
      default: 2,
      min: 0,
    },
    version: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    collection: 'requirements',
  }
);

requirementSchema.index({ status: 1, eventStartTime: 1 });
requirementSchema.index({ city: 1, category: 1 });
requirementSchema.index({ eventStartTime: 1 });

const Requirement = mongoose.model('Requirement', requirementSchema);

module.exports = {
  Requirement,
  REQUIREMENT_STATUSES,
};
