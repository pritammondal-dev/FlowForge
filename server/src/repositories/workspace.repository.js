'use strict';

const Workspace = require('../models/Workspace');
const { handleDbError } = require('./base.repository');

async function createWorkspace(data) {
  try {
    return await Workspace.create(data);
  } catch (err) {
    return handleDbError(err);
  }
}

async function findWorkspaceById(workspaceId) {
  try {
    return await Workspace.findById(workspaceId).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

async function findWorkspaceBySlug(slug) {
  try {
    return await Workspace.findOne({ slug: String(slug).toLowerCase().trim() }).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

module.exports = {
  createWorkspace,
  findWorkspaceById,
  findWorkspaceBySlug,
};
