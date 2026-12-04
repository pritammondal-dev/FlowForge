'use strict';

const mongoose = require('mongoose');
const ApiError = require('../src/utils/ApiError');
const { requireWorkspaceId, handleDbError } = require('../src/repositories/base.repository');
const {
  workflowRepository,
  leadRepository,
  executionRepository,
  credentialRepository,
} = require('../src/repositories');
const { Workflow, Lead, Execution, Credential } = require('../src/models');

describe('Repository layer isolation and error translation', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('rejects missing or invalid workspaceId in tenant-scoped repositories', async () => {
    expect(() => requireWorkspaceId(null)).toThrow(ApiError);
    expect(() => requireWorkspaceId('not-an-object-id')).toThrow(/valid workspaceId/i);

    await expect(workflowRepository.listWorkflows(undefined)).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_WORKSPACE_ID',
    });
    await expect(leadRepository.listLeads('bad-id')).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_WORKSPACE_ID',
    });
    await expect(executionRepository.listExecutions(null)).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_WORKSPACE_ID',
    });
    await expect(credentialRepository.listCredentialsMetadata('')).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_WORKSPACE_ID',
    });
  });

  it('translates MongoDB duplicate key, validation, and cast errors to safe ApiErrors', () => {
    expect(() => handleDbError({ code: 11000, keyPattern: { email: 1 } })).toThrow(ApiError);
    try {
      handleDbError({ code: 11000, keyPattern: { email: 1 } });
    } catch (err) {
      expect(err.statusCode).toBe(409);
      expect(err.code).toBe('DUPLICATE_RESOURCE');
      expect(err.details).toEqual({ fields: ['email'] });
    }

    try {
      handleDbError({ name: 'ValidationError', message: 'internal schema path detail' });
    } catch (err) {
      expect(err.statusCode).toBe(400);
      expect(err.code).toBe('VALIDATION_ERROR');
      expect(err.message).toBe('Database validation failed');
    }

    try {
      handleDbError({ name: 'CastError' });
    } catch (err) {
      expect(err.statusCode).toBe(400);
      expect(err.code).toBe('INVALID_IDENTIFIER');
    }
  });

  it('scopes workflow, lead, execution, and credential queries by workspaceId', async () => {
    const workspaceId = new mongoose.Types.ObjectId();
    const workflowId = new mongoose.Types.ObjectId();
    const executionId = new mongoose.Types.ObjectId();
    const credentialId = new mongoose.Types.ObjectId();

    const wfFindOneSpy = jest.spyOn(Workflow, 'findOne').mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });
    await workflowRepository.findWorkflowById(workspaceId, workflowId);
    expect(wfFindOneSpy).toHaveBeenCalledWith({ _id: workflowId, workspaceId });

    const execFindOneSpy = jest.spyOn(Execution, 'findOne').mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });
    await executionRepository.findExecutionById(workspaceId, executionId);
    expect(execFindOneSpy).toHaveBeenCalledWith({ _id: executionId, workspaceId });

    const leadUpsertSpy = jest.spyOn(Lead, 'findOneAndUpdate').mockReturnValue({
      exec: jest.fn().mockResolvedValue({ _id: new mongoose.Types.ObjectId() }),
    });
    await leadRepository.upsertLeadByIdempotencyKey(workspaceId, 'exec1:node1', {
      name: 'Priya',
      budget: 80000,
    });
    expect(leadUpsertSpy).toHaveBeenCalledWith(
      { workspaceId, idempotencyKey: 'exec1:node1' },
      {
        $setOnInsert: { name: 'Priya', budget: 80000, workspaceId, idempotencyKey: 'exec1:node1' },
      },
      { upsert: true, new: true, runValidators: true }
    );

    const credSelectSpy = jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });
    const credFindOneSpy = jest.spyOn(Credential, 'findOne').mockReturnValue({
      select: credSelectSpy,
    });
    await credentialRepository.findCredentialWithSecrets(workspaceId, credentialId);
    expect(credFindOneSpy).toHaveBeenCalledWith({ _id: credentialId, workspaceId });
    expect(credSelectSpy).toHaveBeenCalledWith('+encryptedData +iv +authTag');
  });
});
