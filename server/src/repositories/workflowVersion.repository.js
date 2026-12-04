'use strict';

const WorkflowVersion = require('../models/WorkflowVersion');
const { handleDbError, requireWorkspaceId } = require('./base.repository');

async function createWorkflowVersion(workspaceId, data) {
  try {
    requireWorkspaceId(workspaceId);
    return await WorkflowVersion.create({ ...data, workspaceId });
  } catch (err) {
    return handleDbError(err);
  }
}

async function findWorkflowVersionById(workspaceId, versionId) {
  try {
    requireWorkspaceId(workspaceId);
    return await WorkflowVersion.findOne({ _id: versionId, workspaceId }).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

async function listWorkflowVersions(workspaceId, workflowId) {
  try {
    requireWorkspaceId(workspaceId);
    return await WorkflowVersion.find({ workspaceId, workflowId })
      .sort({ versionNumber: -1 })
      .exec();
  } catch (err) {
    return handleDbError(err);
  }
}

module.exports = {
  createWorkflowVersion,
  findWorkflowVersionById,
  listWorkflowVersions,
};
