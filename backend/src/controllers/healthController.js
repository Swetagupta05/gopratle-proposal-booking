const mongoose = require('mongoose');
const env = require('../config/env');
const { isTransactionSupported } = require('../config/db');

function getHealth(_req, res) {
  const readyState = mongoose.connection.readyState;
  const stateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const healthy = readyState === 1;
  const statusCode = healthy ? 200 : 503;

  return res.status(statusCode).json({
    success: healthy,
    data: {
      status: healthy ? 'ok' : 'degraded',
      service: 'gopratle-booking-api',
      database: stateMap[readyState] || 'unknown',
      transactionsSupported: isTransactionSupported(),
      transactionMode: env.mongodbTransactions,
      guardrails: {
        reassignmentCap: env.reassignmentCap,
        cutoffHours: env.reassignmentCutoffHours,
      },
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
}

module.exports = {
  getHealth,
};
