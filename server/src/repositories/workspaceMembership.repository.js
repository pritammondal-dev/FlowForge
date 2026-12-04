'use strict';

const WorkspaceMembership = require('../models/WorkspaceMembership');
const { handleDbError, requireWorkspaceId } = require('./base.repository');

async function createMembership(data) {
  try {
    requireWorkspaceId(data.workspaceId);
    return await WorkspaceMembership.create(data);
  } catch (err) {
    return handleDbError(err);
  }
}

async function findMembership(workspaceId, userId) {
  try {
    requireWorkspaceId(workspaceId);
    return await WorkspaceMembership.findOne({ workspaceId, userId }).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

async function listMembershipsForUser(userId) {
  try {
    return await WorkspaceMembership.find({ userId }).populate('workspaceId').exec();
  } catch (err) {
    return handleDbError(err);
  }
}

async function listMembershipsForWorkspace(workspaceId) {
  try {
    requireWorkspaceId(workspaceId);
    return await WorkspaceMembership.find({ workspaceId }).populate('userId').exec();
  } catch (err) {
    return handleDbError(err);
  }
}

module.exports = {
  createMembership,
  findMembership,
  listMembershipsForUser,
  listMembershipsForWorkspace,
};
