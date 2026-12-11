process.env.NODE_ENV = 'test';
process.env.MONGODB_URI =
  process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/gopratle_test';

const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');

const { connectDB, disconnectDB } = require('../src/config/db');
const createApp = require('../src/app');
const { seedDatabase } = require('../src/utils/seedData');
const { Requirement } = require('../src/models/Requirement');
const { Proposal } = require('../src/models/Proposal');
const { Booking } = require('../src/models/Booking');
const { AuditLog } = require('../src/models/AuditLog');

let app;

describe('GoPratle Proposal-Based Booking & Reassignment API', () => {
  before(async () => {
    await connectDB(process.env.MONGODB_URI);
    app = createApp();
  });

  beforeEach(async () => {
    await seedDatabase();
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDB();
  });

  it('1. GET /api/health reports healthy connected database and guardrails', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, 'ok');
    assert.equal(res.body.data.database, 'connected');
    assert.equal(res.body.data.guardrails.reassignmentCap, 2);
    assert.equal(res.body.data.guardrails.cutoffHours, 24);
  });

  it('2. GET /api/requirements, /:id, /:id/proposals, /:id/history retrieve seeded state accurately', async () => {
    const listRes = await request(app).get('/api/requirements');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.requirements.length, 3);
    assert.deepEqual(listRes.body.data.metrics, {
      totalRequirements: 3,
      currentlyBookedEvents: 2,
      activeProposals: 12,
      reassignmentsPerformed: 1,
      upcomingEvents: 3,
      requirementsNeedingAttention: 1,
    });

    const summit = listRes.body.data.requirements.find((r) =>
      r.title.includes('Founders Summit')
    );
    assert.ok(summit);

    const detailRes = await request(app).get(`/api/requirements/${summit._id}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.requirement.status, 'BOOKED');
    assert.equal(detailRes.body.data.requirement.guardrails.canCancelActiveBooking, true);
    assert.equal(detailRes.body.data.requirement.guardrails.canReassign, false);

    const proposalsRes = await request(app).get(`/api/requirements/${summit._id}/proposals`);
    assert.equal(proposalsRes.status, 200);
    assert.equal(proposalsRes.body.data.proposals.length, 5);

    const historyRes = await request(app).get(`/api/requirements/${summit._id}/history`);
    assert.equal(historyRes.status, 200);
    assert.equal(historyRes.body.data.bookings.length, 1);

    const badIdRes = await request(app).get('/api/requirements/not-an-object-id');
    assert.equal(badIdRes.status, 400);
    assert.equal(badIdRes.body.error.code, 'INVALID_OBJECT_ID');
  });

  it('3. POST /api/bookings/:id/cancel cancels active booking, updates DB, and logs audit trail', async () => {
    const summit = await Requirement.findOne({ title: /Founders Summit/i });
    const bookingBefore = await Booking.findById(summit.activeBookingId);
    assert.equal(bookingBefore.status, 'CONFIRMED');

    const res = await request(app)
      .post(`/api/bookings/${bookingBefore._id}/cancel`)
      .set('x-role', 'admin')
      .set('x-actor', 'admin-qa')
      .send({ reason: 'Confirmed vendor reported equipment logistics failure' });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);

    const bookingAfter = await Booking.findById(bookingBefore._id);
    const reqAfter = await Requirement.findById(summit._id);
    const proposalAfter = await Proposal.findById(bookingBefore.proposalId);
    const auditAfter = await AuditLog.findOne({
      bookingId: bookingBefore._id,
      action: 'BOOKING_CANCELLED',
    });

    assert.equal(bookingAfter.status, 'CANCELLED');
    assert.equal(
      bookingAfter.cancellationReason,
      'Confirmed vendor reported equipment logistics failure'
    );
    assert.ok(bookingAfter.cancelledAt instanceof Date);
    assert.equal(bookingAfter.cancelledByActor, 'admin-qa');
    assert.equal(proposalAfter.status, 'CANCELLED');
    assert.equal(reqAfter.status, 'NEEDS_REASSIGNMENT');
    assert.equal(reqAfter.activeBookingId, null);
    assert.ok(auditAfter);
  });

  it('4. POST /api/bookings/:id/cancel rejects missing or blank cancellation reason (400)', async () => {
    const summit = await Requirement.findOne({ title: /Founders Summit/i });

    const missingRes = await request(app)
      .post(`/api/bookings/${summit.activeBookingId}/cancel`)
      .set('x-role', 'admin')
      .send({});
    assert.equal(missingRes.status, 400);
    assert.equal(missingRes.body.error.code, 'MISSING_CANCELLATION_REASON');

    const blankRes = await request(app)
      .post(`/api/bookings/${summit.activeBookingId}/cancel`)
      .set('x-role', 'admin')
      .send({ reason: '   ' });
    assert.equal(blankRes.status, 400);
    assert.equal(blankRes.body.error.code, 'MISSING_CANCELLATION_REASON');

    const bookingStillConfirmed = await Booking.findById(summit.activeBookingId);
    assert.equal(bookingStillConfirmed.status, 'CONFIRMED');
  });

  it('5. POST /api/bookings/:id/cancel rejects client role (403) while allowing cancellation request', async () => {
    const summit = await Requirement.findOne({ title: /Founders Summit/i });

    const cancelRes = await request(app)
      .post(`/api/bookings/${summit.activeBookingId}/cancel`)
      .set('x-role', 'client')
      .send({ reason: 'Client trying direct cancellation' });
    assert.equal(cancelRes.status, 403);
    assert.equal(cancelRes.body.error.code, 'INSUFFICIENT_PERMISSIONS');

    const reqCancelRes = await request(app)
      .post(`/api/bookings/${summit.activeBookingId}/request-cancellation`)
      .set('x-role', 'client')
      .send({ reason: 'Client needs date change due to venue schedule' });
    assert.equal(reqCancelRes.status, 200);

    const booking = await Booking.findById(summit.activeBookingId);
    assert.equal(booking.status, 'CONFIRMED');
    assert.equal(
      booking.cancellationRequestedReason,
      'Client needs date change due to venue schedule'
    );
  });

  it('6. POST /api/bookings/:id/cancel rejects duplicate cancellation of an already cancelled booking (409)', async () => {
    const gala = await Requirement.findOne({ title: /Music & Culinary Gala/i });
    const cancelledBooking = await Booking.findOne({
      requirementId: gala._id,
      status: 'CANCELLED',
    });
    assert.ok(cancelledBooking);

    const res = await request(app)
      .post(`/api/bookings/${cancelledBooking._id}/cancel`)
      .set('x-role', 'admin')
      .send({ reason: 'Duplicate cancel attempt' });

    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'BOOKING_ALREADY_CANCELLED');
  });

  it('7 & 16. POST /api/requirements/:id/reassign succeeds with ACTIVE proposal and preserves historical booking', async () => {
    const gala = await Requirement.findOne({ title: /Music & Culinary Gala/i });
    const originalBooking = await Booking.findOne({
      requirementId: gala._id,
      status: 'CANCELLED',
    });
    const activeProposal = await Proposal.findOne({
      requirementId: gala._id,
      status: 'ACTIVE',
    });

    const res = await request(app)
      .post(`/api/requirements/${gala._id}/reassign`)
      .set('x-role', 'admin')
      .set('x-actor', 'admin-ops-2')
      .send({
        proposalId: String(activeProposal._id),
        reason: 'Selected verified acoustic team from active bids',
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);

    const allBookings = await Booking.find({ requirementId: gala._id }).sort({
      reassignmentSequence: 1,
    });
    assert.equal(allBookings.length, 2);

    // Original booking preserved untouched
    assert.equal(String(allBookings[0]._id), String(originalBooking._id));
    assert.equal(allBookings[0].status, 'CANCELLED');
    assert.equal(allBookings[0].cancellationReason, originalBooking.cancellationReason);
    assert.equal(allBookings[0].professionalName, originalBooking.professionalName);

    // New booking created with full chain of custody
    assert.equal(allBookings[1].status, 'CONFIRMED');
    assert.equal(allBookings[1].bookingType, 'REASSIGNMENT');
    assert.equal(allBookings[1].reassignmentSequence, 1);
    assert.equal(String(allBookings[1].previousBookingId), String(originalBooking._id));
    assert.equal(allBookings[1].replacedProfessionalName, originalBooking.professionalName);
    assert.equal(allBookings[1].professionalName, activeProposal.professionalName);
    assert.equal(allBookings[1].assignedByActor, 'admin-ops-2');

    // Superseded proposal marked REPLACED; new proposal marked BOOKED
    const oldProp = await Proposal.findById(originalBooking.proposalId);
    const newProp = await Proposal.findById(activeProposal._id);
    const reqAfter = await Requirement.findById(gala._id);
    const auditLog = await AuditLog.findOne({
      bookingId: allBookings[1]._id,
      action: 'REQUIREMENT_REASSIGNED',
    });

    assert.equal(oldProp.status, 'REPLACED');
    assert.equal(newProp.status, 'BOOKED');
    assert.equal(reqAfter.status, 'BOOKED');
    assert.equal(reqAfter.reassignmentCount, 1);
    assert.equal(String(reqAfter.activeBookingId), String(allBookings[1]._id));
    assert.ok(auditLog);
    assert.equal(auditLog.details.originalProfessionalName, originalBooking.professionalName);
    assert.equal(auditLog.details.replacementProfessionalName, activeProposal.professionalName);
  });

  it('8. POST /api/requirements/:id/reassign rejects CANCELLED proposal (409)', async () => {
    const gala = await Requirement.findOne({ title: /Music & Culinary Gala/i });
    const cancelledProp = await Proposal.findOne({
      requirementId: gala._id,
      status: 'CANCELLED',
    });
    assert.ok(cancelledProp);

    const res = await request(app)
      .post(`/api/requirements/${gala._id}/reassign`)
      .set('x-role', 'admin')
      .send({ proposalId: String(cancelledProp._id) });

    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'PROPOSAL_CANCELLED');
  });

  it('9. POST /api/requirements/:id/reassign rejects REPLACED proposal (409)', async () => {
    const wedding = await Requirement.findOne({ title: /Heritage Courtyard Wedding/i });
    // Cancel current active booking first so requirement is open for reassignment
    await request(app)
      .post(`/api/bookings/${wedding.activeBookingId}/cancel`)
      .set('x-role', 'admin')
      .send({ reason: 'Vendor staffing change' });

    const replacedProp = await Proposal.findOne({
      requirementId: wedding._id,
      status: 'REPLACED',
    });
    assert.ok(replacedProp);

    const res = await request(app)
      .post(`/api/requirements/${wedding._id}/reassign`)
      .set('x-role', 'admin')
      .send({ proposalId: String(replacedProp._id) });

    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'PROPOSAL_REPLACED');
  });

  it('10. POST /api/requirements/:id/reassign enforces maximum 2 reassignments cap (409 on 3rd)', async () => {
    const wedding = await Requirement.findOne({ title: /Heritage Courtyard Wedding/i });
    // Seeded with reassignmentCount: 1 and active booking #1
    assert.equal(wedding.reassignmentCount, 1);

    // Cancel booking #1
    const cancel1 = await request(app)
      .post(`/api/bookings/${wedding.activeBookingId}/cancel`)
      .set('x-role', 'admin')
      .send({ reason: 'Second vendor unable to meet revised stage specs' });
    assert.equal(cancel1.status, 200);

    // Reassign #2 (reassignmentCount -> 2)
    const activeProposals = await Proposal.find({
      requirementId: wedding._id,
      status: 'ACTIVE',
    });
    assert.ok(activeProposals.length >= 2);

    const reassign2 = await request(app)
      .post(`/api/requirements/${wedding._id}/reassign`)
      .set('x-role', 'admin')
      .send({ proposalId: String(activeProposals[0]._id) });
    assert.equal(reassign2.status, 201);
    assert.equal(reassign2.body.data.requirement.reassignmentCount, 2);

    // Cancel booking #2
    const cancel2 = await request(app)
      .post(`/api/bookings/${reassign2.body.data.booking._id}/cancel`)
      .set('x-role', 'admin')
      .send({ reason: 'Third cancellation stress test' });
    assert.equal(cancel2.status, 200);

    // 3rd reassignment attempt must be rejected by cap
    const reassign3 = await request(app)
      .post(`/api/requirements/${wedding._id}/reassign`)
      .set('x-role', 'admin')
      .send({ proposalId: String(activeProposals[1]._id) });
    assert.equal(reassign3.status, 409);
    assert.equal(reassign3.body.error.code, 'REASSIGNMENT_CAP_REACHED');
  });

  it('11. POST /api/requirements/:id/reassign rejects reassignment within 24-hour cutoff (409)', async () => {
    const gala = await Requirement.findOne({ title: /Music & Culinary Gala/i });
    const activeProp = await Proposal.findOne({ requirementId: gala._id, status: 'ACTIVE' });

    // Move eventStartTime to 12 hours from now (inside 24h cutoff)
    await Requirement.updateOne(
      { _id: gala._id },
      { $set: { eventStartTime: new Date(Date.now() + 12 * 60 * 60 * 1000) } }
    );

    const res = await request(app)
      .post(`/api/requirements/${gala._id}/reassign`)
      .set('x-role', 'admin')
      .send({ proposalId: String(activeProp._id) });

    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'REASSIGNMENT_CUTOFF_VIOLATION');
  });

  it('12. POST /api/requirements/:id/reassign rejects malformed or non-existent proposalId', async () => {
    const gala = await Requirement.findOne({ title: /Music & Culinary Gala/i });

    const malformedRes = await request(app)
      .post(`/api/requirements/${gala._id}/reassign`)
      .set('x-role', 'admin')
      .send({ proposalId: 'invalid-id-123' });
    assert.equal(malformedRes.status, 400);
    assert.equal(malformedRes.body.error.code, 'INVALID_PROPOSAL_ID');

    const missingId = new mongoose.Types.ObjectId();
    const notFoundRes = await request(app)
      .post(`/api/requirements/${gala._id}/reassign`)
      .set('x-role', 'admin')
      .send({ proposalId: String(missingId) });
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFoundRes.body.error.code, 'PROPOSAL_NOT_FOUND');
  });

  it('13. POST /api/requirements/:id/reassign rejects proposal belonging to another requirement (409)', async () => {
    const gala = await Requirement.findOne({ title: /Music & Culinary Gala/i });
    const summit = await Requirement.findOne({ title: /Founders Summit/i });
    const foreignProposal = await Proposal.findOne({
      requirementId: summit._id,
      status: 'ACTIVE',
    });

    const res = await request(app)
      .post(`/api/requirements/${gala._id}/reassign`)
      .set('x-role', 'admin')
      .send({ proposalId: String(foreignProposal._id) });

    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'PROPOSAL_REQUIREMENT_MISMATCH');
  });

  it('14. POST /api/requirements/:id/reassign rejects duplicate reassignment when requirement already booked (409)', async () => {
    const summit = await Requirement.findOne({ title: /Founders Summit/i });
    const activeProposal = await Proposal.findOne({
      requirementId: summit._id,
      status: 'ACTIVE',
    });

    const res = await request(app)
      .post(`/api/requirements/${summit._id}/reassign`)
      .set('x-role', 'admin')
      .send({ proposalId: String(activeProposal._id) });

    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'ACTIVE_BOOKING_EXISTS');

    const propAfter = await Proposal.findById(activeProposal._id);
    assert.equal(propAfter.status, 'ACTIVE');
  });

  it('15. Concurrent reassignment attempts allow exactly 1 booking and reject the racing request (409)', async () => {
    const gala = await Requirement.findOne({ title: /Music & Culinary Gala/i });
    const activeProposals = await Proposal.find({
      requirementId: gala._id,
      status: 'ACTIVE',
    }).limit(2);
    assert.equal(activeProposals.length, 2);

    const [propA, propB] = activeProposals;

    const [resA, resB] = await Promise.all([
      request(app)
        .post(`/api/requirements/${gala._id}/reassign`)
        .set('x-role', 'admin')
        .set('x-actor', 'admin-1')
        .send({ proposalId: String(propA._id) }),
      request(app)
        .post(`/api/requirements/${gala._id}/reassign`)
        .set('x-role', 'admin')
        .set('x-actor', 'admin-2')
        .send({ proposalId: String(propB._id) }),
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [201, 409]);

    const confirmedBookings = await Booking.find({
      requirementId: gala._id,
      status: 'CONFIRMED',
    });
    assert.equal(confirmedBookings.length, 1);

    const winnerId = String(confirmedBookings[0].proposalId);
    const loserId = winnerId === String(propA._id) ? String(propB._id) : String(propA._id);

    const loserProposal = await Proposal.findById(loserId);
    assert.equal(loserProposal.status, 'ACTIVE');
  });

  it('Role authorization: client cannot reassign or access admin audit logs (403); admin can', async () => {
    const gala = await Requirement.findOne({ title: /Music & Culinary Gala/i });
    const activeProposal = await Proposal.findOne({
      requirementId: gala._id,
      status: 'ACTIVE',
    });

    const clientReassign = await request(app)
      .post(`/api/requirements/${gala._id}/reassign`)
      .set('x-role', 'client')
      .send({ proposalId: String(activeProposal._id) });
    assert.equal(clientReassign.status, 403);

    const clientAudit = await request(app)
      .get('/api/admin/audit-logs')
      .set('x-role', 'client');
    assert.equal(clientAudit.status, 403);

    const adminAudit = await request(app)
      .get('/api/admin/audit-logs?page=1&limit=10')
      .set('x-role', 'admin');
    assert.equal(adminAudit.status, 200);
    assert.ok(adminAudit.body.data.logs.length >= 6);
  });
});
