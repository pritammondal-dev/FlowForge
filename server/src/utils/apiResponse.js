'use strict';

/**
 * Sends a standardized success JSON response.
 * @param {import('express').Response} res
 * @param {number} statusCode
 * @param {unknown} data
 * @param {Record<string, unknown>} [meta]
 */
function sendSuccess(res, statusCode, data, meta = undefined) {
  const payload = {
    success: true,
    data,
  };

  if (meta !== undefined) {
    payload.meta = meta;
  }

  return res.status(statusCode).json(payload);
}

/**
 * Sends a standardized error JSON response.
 * @param {import('express').Response} res
 * @param {number} statusCode
 * @param {string} code
 * @param {string} message
 * @param {unknown} [details]
 */
function sendError(res, statusCode, code, message, details = null) {
  const error = {
    code,
    message,
  };

  if (details !== null && details !== undefined) {
    error.details = details;
  }

  return res.status(statusCode).json({
    success: false,
    error,
  });
}

module.exports = {
  sendSuccess,
  sendError,
};
