const { env } = require('../config/env');
const { AppError } = require('../utils/errors');

function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found.`,
      details: [],
    },
  });
}

function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details || [],
      },
    });
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request body.',
        details: [],
      },
    });
  }

  // PostgreSQL error codes
  if (err && err.code === '23505') {
    return res.status(409).json({
      error: {
        code: 'CONFLICT',
        message: 'A conflicting record already exists.',
        details: [],
      },
    });
  }

  if (err && (err.code === '22P02' || err.code === '23514')) {
    return res.status(400).json({
      error: {
        code: 'BAD_REQUEST',
        message: 'Invalid request data.',
        details: [],
      },
    });
  }

  if (err && err.code === '23503') {
    return res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Referenced record was not found.',
        details: [],
      },
    });
  }

  if (env.nodeEnv !== 'test') {
    console.error('Unhandled error:', err);
  }

  return res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Something went wrong. Please try again later.',
      details: [],
    },
  });
}

module.exports = { notFoundHandler, errorHandler };
