const mongoose = require('mongoose');

const AUDIT_ACTIONS = [
  'BOOKING_CREATED',
  'BOOKING_CANCELLED',
  'REQUIREMENT_REASSIGNED',
  'CANCELLATION_REQUESTED',
  'SEED_INITIALIZED',
];

const ACTOR_ROLES = ['admin', 'client', 'system'];

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: AUDIT_ACTIONS,
      required: true,
    },
    requirementId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Requirement',
      default: null,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
    },
    previousBookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
    },
    proposalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Proposal',
      default: null,
    },
    actorRole: {
      type: String,
      enum: ACTOR_ROLES,
      required: true,
    },
    actorId: {
      type: String,
      required: true,
      trim: true,
    },
    reason: {
      type: String,
      trim: true,
      default: null,
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    createdAt: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  {
    versionKey: false,
    collection: 'audit_logs',
  }
);

const rejectMutation = function () {
  throw new Error('AuditLog records are append-only and immutable.');
};

auditLogSchema.pre('updateOne', rejectMutation);
auditLogSchema.pre('updateMany', rejectMutation);
auditLogSchema.pre('findOneAndUpdate', rejectMutation);
auditLogSchema.pre('findOneAndDelete', rejectMutation);
auditLogSchema.pre('deleteOne', rejectMutation);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ requirementId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

module.exports = {
  AuditLog,
  AUDIT_ACTIONS,
  ACTOR_ROLES,
};
