const express = require('express');
const healthController = require('../controllers/healthController');
const requirementController = require('../controllers/requirementController');
const bookingController = require('../controllers/bookingController');
const auditController = require('../controllers/auditController');
const { attachActor, requireRole } = require('../middleware/auth');
const { validateObjectIdParam } = require('../middleware/validateObjectId');

const router = express.Router();

router.get('/health', healthController.getHealth);

// Attach simulated role context (`x-role: client | admin`) to operational routes
router.use(attachActor);

router.get('/requirements', requirementController.listRequirements);

router.get(
  '/requirements/:id',
  validateObjectIdParam('id'),
  requirementController.getRequirement
);

router.get(
  '/requirements/:id/proposals',
  validateObjectIdParam('id'),
  requirementController.getRequirementProposals
);

router.get(
  '/requirements/:id/history',
  validateObjectIdParam('id'),
  requirementController.getRequirementHistory
);

router.post(
  '/bookings/:id/cancel',
  requireRole('admin'),
  validateObjectIdParam('id'),
  bookingController.cancelBooking
);

router.post(
  '/bookings/:id/request-cancellation',
  requireRole('client', 'admin'),
  validateObjectIdParam('id'),
  bookingController.requestCancellation
);

router.post(
  '/requirements/:id/reassign',
  requireRole('admin'),
  validateObjectIdParam('id'),
  bookingController.reassignRequirement
);

router.get(
  '/admin/audit-logs',
  requireRole('admin'),
  auditController.getAuditLogs
);

module.exports = router;
