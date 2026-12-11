const mongoose = require('mongoose');
const { badRequest } = require('../utils/errors');

function validateObjectIdParam(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!value || !mongoose.Types.ObjectId.isValid(value)) {
      return next(
        badRequest(
          'INVALID_OBJECT_ID',
          `Invalid ${paramName} "${value}". Must be a valid 24-character MongoDB ObjectId.`
        )
      );
    }
    return next();
  };
}

module.exports = {
  validateObjectIdParam,
};
