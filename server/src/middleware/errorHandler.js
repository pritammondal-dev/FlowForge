'use strict';

const ApiError = require('../utils/ApiError');
const { sendError } = require('../utils/apiResponse');

/**
 * Centralized Express error-handling middleware.
 * Normalizes operational ApiErrors, malformed JSON errors, and unexpected failures.
 * @param {Error} err
 * @param {import('express').Request} _req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 */
function errorHandler(err, _req, res, _next) {
  if (err instanceof ApiError) {
    return sendError(res, err.statusCode, err.code, err.message, err.details);
  }

  // Handle invalid JSON payloads rejected by express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, 400, 'INVALID_JSON', 'Malformed JSON request body');
  }

  const isTestOrDev = process.env.NODE_ENV !== 'production';
  if (process.env.NODE_ENV !== 'test') {
    console.error('[Error]', err.message);
  }

  return sendError(
    res,
    500,
    'INTERNAL_SERVER_ERROR',
    isTestOrDev ? err.message || 'Internal server error' : 'Internal server error'
  );
}

module.exports = errorHandler;
