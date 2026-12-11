const mongoose = require('mongoose');
const env = require('./env');

let transactionSupported = null;

async function detectTransactionSupport() {
  if (env.mongodbTransactions === 'disabled') {
    transactionSupported = false;
    return false;
  }

  try {
    const admin = mongoose.connection.db.admin();
    const topologyInfo = await admin.command({ hello: 1 });
    transactionSupported = Boolean(
      topologyInfo.setName || topologyInfo.msg === 'isdbgrid'
    );
    return transactionSupported;
  } catch (err) {
    console.warn(
      '[Database] Unable to inspect MongoDB topology; disabling multi-document transactions:',
      err.message
    );
    transactionSupported = false;
    return false;
  }
}

async function connectDB(uri = env.mongodbUri) {
  if (mongoose.connection.readyState === 1) {
    if (transactionSupported === null) {
      await detectTransactionSupport();
    }
    return mongoose.connection;
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  await detectTransactionSupport();
  return mongoose.connection;
}

async function disconnectDB() {
  transactionSupported = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

function isTransactionSupported() {
  return Boolean(transactionSupported);
}

function setTransactionSupported(value) {
  transactionSupported = Boolean(value);
}

module.exports = {
  connectDB,
  disconnectDB,
  detectTransactionSupport,
  isTransactionSupported,
  setTransactionSupported,
};
