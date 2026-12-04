'use strict';

const mongoose = require('mongoose');
const {
  User,
  Workspace,
  WorkspaceMembership,
  Workflow,
  WorkflowVersion,
  Execution,
  ExecutionStepLog,
  Lead,
  Credential,
} = require('../src/models');

describe('MongoDB schemas, constraints, and indexes', () => {
  const objectId = () => new mongoose.Types.ObjectId();

  it('validates User schema and hides passwordHash by default', async () => {
    const user = new User({ name: 'Alice', email: 'ALICE@EXAMPLE.COM', passwordHash: 'hashed' });
    await expect(user.validate()).resolves.toBeUndefined();
    expect(user.email).toBe('alice@example.com');
    expect(User.schema.path('passwordHash').options.select).toBe(false);

    const invalid = new User({ name: 'Alice' });
    await expect(invalid.validate()).rejects.toMatchObject({
      errors: { email: expect.any(Object) },
    });
  });

  it('validates Workspace slug pattern and required ownerId', async () => {
    const valid = new Workspace({ name: 'Acme', slug: 'acme-agency', ownerId: objectId() });
    await expect(valid.validate()).resolves.toBeUndefined();

    const invalidSlug = new Workspace({ name: 'Acme', slug: 'Acme Agency!', ownerId: objectId() });
    await expect(invalidSlug.validate()).rejects.toMatchObject({
      errors: { slug: expect.any(Object) },
    });
  });

  it('enforces WorkspaceMembership RBAC role enum and compound unique index', async () => {
    const valid = new WorkspaceMembership({
      workspaceId: objectId(),
      userId: objectId(),
      role: 'editor',
    });
    await expect(valid.validate()).resolves.toBeUndefined();

    const invalid = new WorkspaceMembership({
      workspaceId: objectId(),
      userId: objectId(),
      role: 'superadmin',
    });
    await expect(invalid.validate()).rejects.toMatchObject({
      errors: { role: expect.any(Object) },
    });

    const indexes = WorkspaceMembership.schema.indexes();
    expect(indexes).toEqual(
      expect.arrayContaining([[{ workspaceId: 1, userId: 1 }, { unique: true }]])
    );
  });

  it('validates Workflow draftGraph defaults and webhookToken sparse unique index', async () => {
    const wf = new Workflow({ workspaceId: objectId(), name: 'Lead Router' });
    await expect(wf.validate()).resolves.toBeUndefined();
    expect(wf.status).toBe('draft');
    expect(wf.draftGraph.nodes).toEqual([]);
    expect(wf.draftGraph.edges).toEqual([]);

    const indexes = Workflow.schema.indexes();
    expect(indexes).toEqual(
      expect.arrayContaining([[{ webhookToken: 1 }, { unique: true, sparse: true }]])
    );
  });

  it('enforces WorkflowVersion immutability on non-new saves and updates', async () => {
    const version = new WorkflowVersion({
      workspaceId: objectId(),
      workflowId: objectId(),
      versionNumber: 1,
      graph: { nodes: [{ id: 't1' }], edges: [] },
      publishedBy: objectId(),
    });
    await expect(version.validate()).resolves.toBeUndefined();

    version.isNew = false;
    await expect(version.save()).rejects.toThrow(/immutable/i);
    await expect(
      WorkflowVersion.updateOne({ _id: version._id }, { versionNumber: 2 })
    ).rejects.toThrow(/immutable/i);
  });

  it('requires workflowVersionId and triggerType on Execution', async () => {
    const missingVersion = new Execution({
      workspaceId: objectId(),
      workflowId: objectId(),
      triggerType: 'webhook',
    });
    await expect(missingVersion.validate()).rejects.toMatchObject({
      errors: { workflowVersionId: expect.any(Object) },
    });

    const valid = new Execution({
      workspaceId: objectId(),
      workflowId: objectId(),
      workflowVersionId: objectId(),
      triggerType: 'manual',
    });
    await expect(valid.validate()).resolves.toBeUndefined();
    expect(valid.status).toBe('queued');
  });

  it('validates ExecutionStepLog statuses and indexes', async () => {
    const log = new ExecutionStepLog({
      workspaceId: objectId(),
      executionId: objectId(),
      nodeId: 'node-1',
      nodeType: 'action',
      actionType: 'save_lead',
      status: 'completed',
    });
    await expect(log.validate()).resolves.toBeUndefined();

    const indexes = ExecutionStepLog.schema.indexes();
    expect(indexes).toEqual(
      expect.arrayContaining([[{ executionId: 1, startedAt: 1 }, expect.any(Object)]])
    );
  });

  it('validates Lead idempotency index and Credential secret hiding', async () => {
    const lead = new Lead({
      workspaceId: objectId(),
      name: 'Ravi',
      email: 'RAVI@EXAMPLE.COM',
      budget: 75000,
    });
    await expect(lead.validate()).resolves.toBeUndefined();
    expect(lead.email).toBe('ravi@example.com');

    expect(Lead.schema.indexes()).toEqual(
      expect.arrayContaining([
        [
          { workspaceId: 1, idempotencyKey: 1 },
          { unique: true, sparse: true },
        ],
      ])
    );

    expect(Credential.schema.path('encryptedData').options.select).toBe(false);
    expect(Credential.schema.path('iv').options.select).toBe(false);
    expect(Credential.schema.path('authTag').options.select).toBe(false);
    expect(Credential.schema.indexes()).toEqual(
      expect.arrayContaining([[{ workspaceId: 1, name: 1 }, { unique: true }]])
    );
  });
});
