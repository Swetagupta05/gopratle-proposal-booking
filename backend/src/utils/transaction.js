const mongoose = require('mongoose');
const env = require('../config/env');
const { isTransactionSupported, setTransactionSupported } = require('../config/db');
const { AppError } = require('./errors');

let loggedFallbackNotice = false;

function isUnsupportedTransactionError(err) {
  if (!err) return false;
  const message = String(err.message || '');
  return (
    err.code === 20 ||
    err.codeName === 'IllegalOperation' ||
    message.includes('Transaction numbers are only allowed on a replica set member or mongos') ||
    message.includes('does not support retryable writes')
  );
}

/**
 * Runs multi-document mutations inside a MongoDB transaction when the deployment
 * supports replica-set or sharded transactions (e.g., MongoDB Atlas).
 *
 * When running against a standalone local mongod in `auto` mode, falls back to
 * atomic conditional updates and unique indexes rather than failing local setups.
 * Business errors (AppError) and transient write conflicts are always propagated.
 */
async function runWithTransaction(work) {
  const mode = env.mongodbTransactions;
  const shouldUseTransaction =
    mode === 'required' || (mode === 'auto' && isTransactionSupported());

  if (!shouldUseTransaction) {
    return work(null);
  }

  const session = await mongoose.startSession();
  try {
    let outcome;
    await session.withTransaction(async () => {
      outcome = await work(session);
    });
    return outcome;
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }

    if (mode === 'auto' && isUnsupportedTransactionError(err)) {
      if (!loggedFallbackNotice) {
        console.warn(
          '[Transaction] Standalone MongoDB detected; falling back to atomic conditional updates.'
        );
        loggedFallbackNotice = true;
      }
      setTransactionSupported(false);
      return work(null);
    }

    throw err;
  } finally {
    await session.endSession();
  }
}

module.exports = {
  runWithTransaction,
  isUnsupportedTransactionError,
};
