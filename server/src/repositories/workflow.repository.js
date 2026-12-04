'use strict';

const Workflow = require('../models/Workflow');
const { handleDbError, requireWorkspaceId } = require('./base.repository');

async function createWorkflow(workspaceId, data) {
  try {
    requireWorkspaceId(workspaceId);
    return await Workflow.create({ ...data, workspaceId });
  } catch (err) {
    return handleDbError(err);
  }
}

async function findWorkflowById(workspaceId, workflowId) {
  try {
    requireWorkspaceId(workspaceId);
    return await Workflow.findOne({ _id: workflowId, workspaceId }).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

async function listWorkflows(workspaceId, { status } = {}) {
  try {
    requireWorkspaceId(workspaceId);
    const filter = { workspaceId };
    if (status) {
      filter.status = status;
    }
    return await Workflow.find(filter).sort({ updatedAt: -1 }).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

async function updateWorkflowById(workspaceId, workflowId, updates) {
  try {
    requireWorkspaceId(workspaceId);
    return await Workflow.findOneAndUpdate(
      { _id: workflowId, workspaceId },
      { $set: updates },
      { new: true, runValidators: true }
    ).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

async function findWorkflowByWebhookToken(webhookToken) {
  try {
    return await Workflow.findOne({ webhookToken, status: 'published' }).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

module.exports = {
  createWorkflow,
  findWorkflowById,
  listWorkflows,
  updateWorkflowById,
  findWorkflowByWebhookToken,
};
