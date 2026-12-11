const mongoose = require('mongoose');
const { AppError } = require('../utils/errors');

function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  // MongoDB duplicate key (race condition caught by unique / partial unique index)
  if (err && (err.code === 11000 || err.name === 'MongoServerError' && err.code === 11000)) {
    return res.status(409).json({
      success: false,
      error: {
        code: 'CONFLICTING_BOOKING_STATE',
        message:
          'A conflicting booking or duplicate assignment was detected. Please refresh and try again.',
      },
    });
  }

  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_IDENTIFIER',
        message: `Invalid identifier format for field "${err.path}".`,
      },
    });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: Object.values(err.errors)
          .map((e) => e.message)
          .join('; '),
      },
    });
  }

  // Invalid JSON body from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request payload.',
      },
    });
  }

  console.error('[UnhandledError]', err);

  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected internal error occurred.',
    },
  });
}

function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `Endpoint ${req.method} ${req.originalUrl} does not exist.`,
    },
  });
}

module.exports = {
  errorHandler,
  notFoundHandler,
};
