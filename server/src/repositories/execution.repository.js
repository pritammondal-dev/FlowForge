'use strict';

const Execution = require('../models/Execution');
const { handleDbError, requireWorkspaceId } = require('./base.repository');

async function createExecution(workspaceId, data) {
  try {
    requireWorkspaceId(workspaceId);
    return await Execution.create({ ...data, workspaceId });
  } catch (err) {
    return handleDbError(err);
  }
}

async function findExecutionById(workspaceId, executionId) {
  try {
    requireWorkspaceId(workspaceId);
    return await Execution.findOne({ _id: executionId, workspaceId }).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

async function listExecutions(workspaceId, { workflowId, status, limit = 50 } = {}) {
  try {
    requireWorkspaceId(workspaceId);
    const filter = { workspaceId };
    if (workflowId) filter.workflowId = workflowId;
    if (status) filter.status = status;

    return await Execution.find(filter).sort({ createdAt: -1 }).limit(limit).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

async function updateExecutionStatus(workspaceId, executionId, updates) {
  try {
    requireWorkspaceId(workspaceId);
    return await Execution.findOneAndUpdate(
      { _id: executionId, workspaceId },
      { $set: updates },
      { new: true, runValidators: true }
    ).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

module.exports = {
  createExecution,
  findExecutionById,
  listExecutions,
  updateExecutionStatus,
};
