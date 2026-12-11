const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const parseOrigins = (raw) => {
  if (!raw) return ['http://localhost:3000'];
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/gopratle',
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
  reassignmentCap: Number(process.env.REASSIGNMENT_CAP) || 2,
  reassignmentCutoffHours: Number(process.env.REASSIGNMENT_CUTOFF_HOURS) || 24,
  mongodbTransactions: (process.env.MONGODB_TRANSACTIONS || 'auto').toLowerCase(),
};

module.exports = env;
