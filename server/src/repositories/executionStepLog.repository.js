'use strict';

const ExecutionStepLog = require('../models/ExecutionStepLog');
const { handleDbError, requireWorkspaceId } = require('./base.repository');

async function createStepLog(workspaceId, data) {
  try {
    requireWorkspaceId(workspaceId);
    return await ExecutionStepLog.create({ ...data, workspaceId });
  } catch (err) {
    return handleDbError(err);
  }
}

async function updateStepLog(workspaceId, stepLogId, updates) {
  try {
    requireWorkspaceId(workspaceId);
    return await ExecutionStepLog.findOneAndUpdate(
      { _id: stepLogId, workspaceId },
      { $set: updates },
      { new: true, runValidators: true }
    ).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

async function listStepLogsForExecution(workspaceId, executionId) {
  try {
    requireWorkspaceId(workspaceId);
    return await ExecutionStepLog.find({ workspaceId, executionId }).sort({ startedAt: 1 }).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

module.exports = {
  createStepLog,
  updateStepLog,
  listStepLogsForExecution,
};
