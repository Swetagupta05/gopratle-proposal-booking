const mongoose = require('mongoose');

const PROPOSAL_STATUSES = ['ACTIVE', 'BOOKED', 'CANCELLED', 'REPLACED'];

const proposalSchema = new mongoose.Schema(
  {
    requirementId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Requirement',
      required: [true, 'requirementId is required'],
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
      maxlength: 120,
    },
    professionalSpecialty: {
      type: String,
      trim: true,
      default: 'Event Specialist',
      maxlength: 120,
    },
    quoteAmount: {
      type: Number,
      required: [true, 'quoteAmount is required'],
      min: [0, 'quoteAmount cannot be negative'],
    },
    status: {
      type: String,
      enum: PROPOSAL_STATUSES,
      default: 'ACTIVE',
      required: true,
    },
    statusReason: {
      type: String,
      trim: true,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'proposals',
  }
);

proposalSchema.index({ requirementId: 1, status: 1 });
proposalSchema.index({ requirementId: 1, professionalId: 1 }, { unique: true });
proposalSchema.index({ requirementId: 1, quoteAmount: 1 });

const Proposal = mongoose.model('Proposal', proposalSchema);

module.exports = {
  Proposal,
  PROPOSAL_STATUSES,
};
