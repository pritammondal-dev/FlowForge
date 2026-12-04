'use strict';

const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

/**
 * Ensures a valid workspaceId is provided for tenant-scoped operations.
 * @param {string | import('mongoose').Types.ObjectId} workspaceId
 * @returns {string | import('mongoose').Types.ObjectId}
 */
function requireWorkspaceId(workspaceId) {
  if (!workspaceId || !mongoose.isValidObjectId(workspaceId)) {
    throw new ApiError(400, 'INVALID_WORKSPACE_ID', 'A valid workspaceId is required');
  }
  return workspaceId;
}

/**
 * Translates low-level Mongoose/MongoDB errors into safe ApiErrors without leaking internals.
 * @param {Error & { code?: number, keyPattern?: Record<string, unknown>, name?: string }} err
 * @returns {never}
 */
function handleDbError(err) {
  if (err instanceof ApiError) {
    throw err;
  }

  if (err && err.code === 11000) {
    const fields = err.keyPattern ? Object.keys(err.keyPattern) : [];
    throw new ApiError(409, 'DUPLICATE_RESOURCE', 'Resource already exists', { fields });
  }

  if (err && err.name === 'ValidationError') {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Database validation failed');
  }

  if (err && err.name === 'CastError') {
    throw new ApiError(400, 'INVALID_IDENTIFIER', 'Invalid resource identifier');
  }

  throw err;
}

module.exports = {
  requireWorkspaceId,
  handleDbError,
};
