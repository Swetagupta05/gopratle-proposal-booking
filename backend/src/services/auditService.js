const { AuditLog } = require('../models/AuditLog');
const { validatePaginationQuery } = require('../validators/bookingValidator');

async function listAuditLogs(query = {}) {
  const { page, limit, skip } = validatePaginationQuery(query);
  const filter = {};

  if (query.requirementId) {
    filter.requirementId = query.requirementId;
  }
  if (query.action) {
    filter.action = String(query.action).trim().toUpperCase();
  }

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('requirementId', 'title category city eventStartTime')
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  return {
    logs,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

module.exports = {
  listAuditLogs,
};
