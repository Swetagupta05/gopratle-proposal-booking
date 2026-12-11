const auditService = require('../services/auditService');

async function getAuditLogs(req, res, next) {
  try {
    const data = await auditService.listAuditLogs(req.query);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAuditLogs,
};
