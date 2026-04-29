const ApiError = require('../utils/api-error');

/**
 * Global error-handling middleware.
 * Must be registered LAST in the middleware chain (4 params required).
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, _req, res, _next) => {
  let { statusCode, message } = err;

  /* Default to 500 for unexpected errors */
  if (!statusCode) {
    statusCode = 500;
  }

  /* In production, hide internal error details */
  if (statusCode === 500 && process.env.NODE_ENV === 'production') {
    message = 'Internal Server Error';
  }

  /* Log non-operational (unexpected) errors */
  if (!(err instanceof ApiError) || !err.isOperational) {
    console.error('[ERROR]', err);
  }

  return res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = { errorHandler };
