class AppError extends Error {
  constructor(statusCode, code, message, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

const badRequest = (code, message, details = null) =>
  new AppError(400, code, message, details);

const unauthorized = (code, message, details = null) =>
  new AppError(401, code, message, details);

const forbidden = (code, message, details = null) =>
  new AppError(403, code, message, details);

const notFound = (code, message, details = null) =>
  new AppError(404, code, message, details);

const conflict = (code, message, details = null) =>
  new AppError(409, code, message, details);

module.exports = {
  AppError,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  conflict,
};
