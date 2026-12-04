'use strict';

const Credential = require('../models/Credential');
const { handleDbError, requireWorkspaceId } = require('./base.repository');

async function createCredential(workspaceId, data) {
  try {
    requireWorkspaceId(workspaceId);
    return await Credential.create({ ...data, workspaceId });
  } catch (err) {
    return handleDbError(err);
  }
}

async function listCredentialsMetadata(workspaceId) {
  try {
    requireWorkspaceId(workspaceId);
    return await Credential.find({ workspaceId }).sort({ name: 1 }).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

async function findCredentialWithSecrets(workspaceId, credentialId) {
  try {
    requireWorkspaceId(workspaceId);
    return await Credential.findOne({ _id: credentialId, workspaceId })
      .select('+encryptedData +iv +authTag')
      .exec();
  } catch (err) {
    return handleDbError(err);
  }
}

async function deleteCredential(workspaceId, credentialId) {
  try {
    requireWorkspaceId(workspaceId);
    return await Credential.findOneAndDelete({ _id: credentialId, workspaceId }).exec();
  } catch (err) {
    return handleDbError(err);
  }
}

module.exports = {
  createCredential,
  listCredentialsMetadata,
  findCredentialWithSecrets,
  deleteCredential,
};
