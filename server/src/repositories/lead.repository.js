'use strict';

const Lead = require('../models/Lead');
const { handleDbError, requireWorkspaceId } = require('./base.repository');

async function createLead(workspaceId, data) {
  try {
    requireWorkspaceId(workspaceId);
    return await Lead.create({ ...data, workspaceId });
  } catch (err) {
    return handleDbError(err);
  }
}

async function upsertLeadByIdempotencyKey(workspaceId, idempotencyKey, data) {
  try {
    requireWorkspaceId(workspaceId);
    return await Lead.findOneAndUpdate(
      { workspaceId, idempotencyKey },
      { $setOnInsert: { ...data, workspaceId, idempotencyKey } },
      { upsert: true, new: true, runValidators: true }
    ).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

async function listLeads(workspaceId, { limit = 50 } = {}) {
  try {
    requireWorkspaceId(workspaceId);
    return await Lead.find({ workspaceId }).sort({ createdAt: -1 }).limit(limit).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

module.exports = {
  createLead,
  upsertLeadByIdempotencyKey,
  listLeads,
};
