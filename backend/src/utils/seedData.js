const { Requirement } = require('../models/Requirement');
const { Proposal } = require('../models/Proposal');
const { Booking } = require('../models/Booking');
const { AuditLog } = require('../models/AuditLog');

function daysFromNow(days, hour = 18) {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hour, 0, 0, 0);
  return date;
}

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

async function clearAllCollections() {
  await Promise.all([
    Requirement.deleteMany({}),
    Proposal.deleteMany({}),
    Booking.deleteMany({}),
    AuditLog.collection.deleteMany({}),
  ]);
}

async function seedDatabase() {
  await clearAllCollections();

  // Ensure partial and unique indexes are synced before inserting sample data.
  await Promise.all([
    Requirement.syncIndexes(),
    Proposal.syncIndexes(),
    Booking.syncIndexes(),
    AuditLog.syncIndexes(),
  ]);

  // 1. Normally Booked Requirement (Bengaluru Corporate Summit)
  const summitRequirement = await Requirement.create({
    title: 'Q4 Tech Founders Summit & Expo',
    category: 'Corporate Summit',
    city: 'Bengaluru',
    eventStartTime: daysFromNow(14, 9),
    status: 'BOOKED',
    description:
      'Full-day 650-guest leadership summit at Indiranagar Convention Hall requiring main-stage AV, keynote lighting, registration desk crew, and live breakout room coordination.',
    reassignmentCount: 0,
    maxReassignments: 2,
    version: 1,
  });

  const summitProposals = await Proposal.insertMany([
    {
      requirementId: summitRequirement._id,
      professionalId: 'prof_aarav_mehta',
      professionalName: 'Aarav Mehta Studio',
      professionalSpecialty: 'Corporate Stage & AV Architect',
      quoteAmount: 185000,
      status: 'BOOKED',
      statusReason: 'Selected as initial confirmed vendor',
    },
    {
      requirementId: summitRequirement._id,
      professionalId: 'prof_kinetix_lab',
      professionalName: 'Kinetix Event Lab',
      professionalSpecialty: 'Tech Conference Production',
      quoteAmount: 172000,
      status: 'ACTIVE',
    },
    {
      requirementId: summitRequirement._id,
      professionalId: 'prof_prism_stagecraft',
      professionalName: 'Prism Stagecraft',
      professionalSpecialty: 'Lighting & LED Wall Specialist',
      quoteAmount: 194000,
      status: 'ACTIVE',
    },
    {
      requirementId: summitRequirement._id,
      professionalId: 'prof_verve_prod',
      professionalName: 'Verve Production Co.',
      professionalSpecialty: 'Executive Summit Crew',
      quoteAmount: 210000,
      status: 'ACTIVE',
    },
    {
      requirementId: summitRequirement._id,
      professionalId: 'prof_summit_craft',
      professionalName: 'Summit Craft Collective',
      professionalSpecialty: 'Turnkey Expo Management',
      quoteAmount: 168000,
      status: 'ACTIVE',
    },
  ]);

  const summitBooking = await Booking.create({
    requirementId: summitRequirement._id,
    proposalId: summitProposals[0]._id,
    professionalId: summitProposals[0].professionalId,
    professionalName: summitProposals[0].professionalName,
    quoteAmount: summitProposals[0].quoteAmount,
    status: 'CONFIRMED',
    bookingType: 'INITIAL',
    reassignmentSequence: 0,
    assignedByRole: 'client',
    assignedByActor: 'client-techfounders',
    createdAt: hoursAgo(96),
  });

  await Requirement.updateOne(
    { _id: summitRequirement._id },
    { $set: { activeBookingId: summitBooking._id } }
  );

  // 2. Cancelled + Successfully Reassigned Requirement (Udaipur Wedding)
  const weddingRequirement = await Requirement.create({
    title: 'Royal Heritage Courtyard Wedding',
    category: 'Wedding & Reception',
    city: 'Udaipur',
    eventStartTime: daysFromNow(22, 13),
    status: 'BOOKED',
    description:
      'Two-day lakeside heritage palace wedding for 320 guests with floral mandap architecture, folk ensemble acoustics, hospitality concierge, and reception lighting.',
    reassignmentCount: 1,
    maxReassignments: 2,
    version: 3,
  });

  const weddingProposals = await Proposal.insertMany([
    {
      requirementId: weddingRequirement._id,
      professionalId: 'prof_meera_kapoor',
      professionalName: 'Meera Kapoor Decor',
      professionalSpecialty: 'Heritage Mandap & Floral Lead',
      quoteAmount: 320000,
      status: 'REPLACED',
      statusReason: 'Replaced by Saffron & Stone Planners (Booking #1)',
    },
    {
      requirementId: weddingRequirement._id,
      professionalId: 'prof_saffron_stone',
      professionalName: 'Saffron & Stone Planners',
      professionalSpecialty: 'Palace Wedding Operations',
      quoteAmount: 345000,
      status: 'BOOKED',
      statusReason: 'Confirmed as replacement booking',
    },
    {
      requirementId: weddingRequirement._id,
      professionalId: 'prof_aravalli_royal',
      professionalName: 'Aravalli Royal Events',
      professionalSpecialty: 'Destination Production Crew',
      quoteAmount: 360000,
      status: 'ACTIVE',
    },
    {
      requirementId: weddingRequirement._id,
      professionalId: 'prof_lotus_atelier',
      professionalName: 'Lotus Atelier Weddings',
      professionalSpecialty: 'Bespoke Floral & Lighting',
      quoteAmount: 335000,
      status: 'ACTIVE',
    },
    {
      requirementId: weddingRequirement._id,
      professionalId: 'prof_darbar_crew',
      professionalName: 'Darbar Hospitality Crew',
      professionalSpecialty: 'Guest Logistics & Hospitality',
      quoteAmount: 310000,
      status: 'ACTIVE',
    },
    {
      requirementId: weddingRequirement._id,
      professionalId: 'prof_zari_marigold',
      professionalName: 'Zari & Marigold Co.',
      professionalSpecialty: 'Boutique Decor & Sound',
      quoteAmount: 375000,
      status: 'ACTIVE',
    },
  ]);

  const weddingCancelledAt = hoursAgo(30);
  const weddingInitialBooking = await Booking.create({
    requirementId: weddingRequirement._id,
    proposalId: weddingProposals[0]._id,
    professionalId: weddingProposals[0].professionalId,
    professionalName: weddingProposals[0].professionalName,
    quoteAmount: weddingProposals[0].quoteAmount,
    status: 'CANCELLED',
    bookingType: 'INITIAL',
    reassignmentSequence: 0,
    cancellationReason:
      'Lead floral fabricator team double-booked out-of-state; vendor withdrew ahead of site inspection.',
    cancelledAt: weddingCancelledAt,
    cancelledByRole: 'admin',
    cancelledByActor: 'admin-ops-lead',
    assignedByRole: 'client',
    assignedByActor: 'client-singhania-family',
    createdAt: hoursAgo(120),
  });

  const weddingReplacementBooking = await Booking.create({
    requirementId: weddingRequirement._id,
    proposalId: weddingProposals[1]._id,
    professionalId: weddingProposals[1].professionalId,
    professionalName: weddingProposals[1].professionalName,
    quoteAmount: weddingProposals[1].quoteAmount,
    status: 'CONFIRMED',
    bookingType: 'REASSIGNMENT',
    reassignmentSequence: 1,
    previousBookingId: weddingInitialBooking._id,
    replacedProfessionalId: weddingInitialBooking.professionalId,
    replacedProfessionalName: weddingInitialBooking.professionalName,
    assignedByRole: 'admin',
    assignedByActor: 'admin-ops-lead',
    createdAt: hoursAgo(24),
  });

  await Requirement.updateOne(
    { _id: weddingRequirement._id },
    { $set: { activeBookingId: weddingReplacementBooking._id } }
  );

  // 3. Requirement Needing Attention with Several Active Alternatives (Mumbai)
  const musicGalaRequirement = await Requirement.create({
    title: 'Sundowner Indie Music & Culinary Gala',
    category: 'Live Music & Festival',
    city: 'Mumbai',
    eventStartTime: daysFromNow(9, 12),
    status: 'NEEDS_REASSIGNMENT',
    description:
      'Waterfront open-air music showcase and curated chef pop-up for 450 attendees at Bandra Amphitheatre requiring acoustic rigging, line-array audio, and F&B stage crew.',
    activeBookingId: null,
    reassignmentCount: 0,
    maxReassignments: 2,
    version: 2,
  });

  const musicGalaProposals = await Proposal.insertMany([
    {
      requirementId: musicGalaRequirement._id,
      professionalId: 'prof_rhythm_pulse',
      professionalName: 'Rhythm Pulse Productions',
      professionalSpecialty: 'Concert Acoustics & Rigging',
      quoteAmount: 140000,
      status: 'CANCELLED',
      statusReason:
        'Booking cancelled: Chief FOH sound engineer hospitalized; unable to guarantee line-array crew.',
    },
    {
      requirementId: musicGalaRequirement._id,
      professionalId: 'prof_tide_tempo',
      professionalName: 'Tide & Tempo Crew',
      professionalSpecialty: 'Outdoor Acoustic & Backline',
      quoteAmount: 135000,
      status: 'ACTIVE',
    },
    {
      requirementId: musicGalaRequirement._id,
      professionalId: 'prof_bombay_soundworks',
      professionalName: 'Bombay Soundworks',
      professionalSpecialty: 'Festival Audio & Stage Crew',
      quoteAmount: 148000,
      status: 'ACTIVE',
    },
    {
      requirementId: musicGalaRequirement._id,
      professionalId: 'prof_acoustic_loft',
      professionalName: 'Acoustic Loft Collective',
      professionalSpecialty: 'Indie Live Mix & Lighting',
      quoteAmount: 155000,
      status: 'ACTIVE',
    },
    {
      requirementId: musicGalaRequirement._id,
      professionalId: 'prof_neon_bay',
      professionalName: 'Neon Bay Stagecraft',
      professionalSpecialty: 'Waterfront Concert Production',
      quoteAmount: 162000,
      status: 'ACTIVE',
    },
  ]);

  const musicGalaCancelledAt = hoursAgo(6);
  const musicGalaInitialBooking = await Booking.create({
    requirementId: musicGalaRequirement._id,
    proposalId: musicGalaProposals[0]._id,
    professionalId: musicGalaProposals[0].professionalId,
    professionalName: musicGalaProposals[0].professionalName,
    quoteAmount: musicGalaProposals[0].quoteAmount,
    status: 'CANCELLED',
    bookingType: 'INITIAL',
    reassignmentSequence: 0,
    cancellationReason:
      'Chief FOH sound engineer hospitalized; unable to guarantee line-array crew.',
    cancelledAt: musicGalaCancelledAt,
    cancelledByRole: 'admin',
    cancelledByActor: 'admin-ops-lead',
    assignedByRole: 'client',
    assignedByActor: 'client-indiewave',
    createdAt: hoursAgo(72),
  });

  await AuditLog.insertMany([
    {
      action: 'BOOKING_CREATED',
      requirementId: weddingRequirement._id,
      bookingId: weddingInitialBooking._id,
      proposalId: weddingProposals[0]._id,
      actorRole: 'client',
      actorId: 'client-singhania-family',
      reason: 'Initial vendor confirmed by event host',
      details: {
        requirementTitle: weddingRequirement.title,
        professionalName: weddingInitialBooking.professionalName,
        quoteAmount: weddingInitialBooking.quoteAmount,
        reassignmentSequence: 0,
      },
      createdAt: hoursAgo(120),
    },
    {
      action: 'BOOKING_CREATED',
      requirementId: summitRequirement._id,
      bookingId: summitBooking._id,
      proposalId: summitProposals[0]._id,
      actorRole: 'client',
      actorId: 'client-techfounders',
      reason: 'Initial vendor confirmed by event host',
      details: {
        requirementTitle: summitRequirement.title,
        professionalName: summitBooking.professionalName,
        quoteAmount: summitBooking.quoteAmount,
        reassignmentSequence: 0,
      },
      createdAt: hoursAgo(96),
    },
    {
      action: 'BOOKING_CREATED',
      requirementId: musicGalaRequirement._id,
      bookingId: musicGalaInitialBooking._id,
      proposalId: musicGalaProposals[0]._id,
      actorRole: 'client',
      actorId: 'client-indiewave',
      reason: 'Initial vendor confirmed by event host',
      details: {
        requirementTitle: musicGalaRequirement.title,
        professionalName: musicGalaInitialBooking.professionalName,
        quoteAmount: musicGalaInitialBooking.quoteAmount,
        reassignmentSequence: 0,
      },
      createdAt: hoursAgo(72),
    },
    {
      action: 'BOOKING_CANCELLED',
      requirementId: weddingRequirement._id,
      bookingId: weddingInitialBooking._id,
      proposalId: weddingProposals[0]._id,
      actorRole: 'admin',
      actorId: 'admin-ops-lead',
      reason: weddingInitialBooking.cancellationReason,
      details: {
        requirementTitle: weddingRequirement.title,
        professionalId: weddingInitialBooking.professionalId,
        professionalName: weddingInitialBooking.professionalName,
        quoteAmount: weddingInitialBooking.quoteAmount,
        reassignmentSequence: 0,
        cancelledAt: weddingCancelledAt.toISOString(),
      },
      createdAt: weddingCancelledAt,
    },
    {
      action: 'REQUIREMENT_REASSIGNED',
      requirementId: weddingRequirement._id,
      bookingId: weddingReplacementBooking._id,
      previousBookingId: weddingInitialBooking._id,
      proposalId: weddingProposals[1]._id,
      actorRole: 'admin',
      actorId: 'admin-ops-lead',
      reason: 'Reassigned to Saffron & Stone Planners after vendor withdrawal',
      details: {
        requirementTitle: weddingRequirement.title,
        reassignmentSequence: 1,
        originalBookingId: String(weddingInitialBooking._id),
        originalProfessionalId: weddingInitialBooking.professionalId,
        originalProfessionalName: weddingInitialBooking.professionalName,
        cancellationReason: weddingInitialBooking.cancellationReason,
        cancellationTimestamp: weddingCancelledAt.toISOString(),
        replacementBookingId: String(weddingReplacementBooking._id),
        replacementProfessionalId: weddingReplacementBooking.professionalId,
        replacementProfessionalName: weddingReplacementBooking.professionalName,
        replacementQuoteAmount: weddingReplacementBooking.quoteAmount,
      },
      createdAt: hoursAgo(24),
    },
    {
      action: 'BOOKING_CANCELLED',
      requirementId: musicGalaRequirement._id,
      bookingId: musicGalaInitialBooking._id,
      proposalId: musicGalaProposals[0]._id,
      actorRole: 'admin',
      actorId: 'admin-ops-lead',
      reason: musicGalaInitialBooking.cancellationReason,
      details: {
        requirementTitle: musicGalaRequirement.title,
        professionalId: musicGalaInitialBooking.professionalId,
        professionalName: musicGalaInitialBooking.professionalName,
        quoteAmount: musicGalaInitialBooking.quoteAmount,
        reassignmentSequence: 0,
        cancelledAt: musicGalaCancelledAt.toISOString(),
      },
      createdAt: musicGalaCancelledAt,
    },
  ]);

  return {
    requirements: [summitRequirement, weddingRequirement, musicGalaRequirement],
    counts: {
      requirements: 3,
      proposals:
        summitProposals.length +
        weddingProposals.length +
        musicGalaProposals.length,
      bookings: 4,
      auditLogs: 6,
    },
  };
}

module.exports = {
  seedDatabase,
  clearAllCollections,
};
