'use strict';

const { describe, it, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { connectDatabase, disconnectDatabase } = require('../src/config/database');
const { runMigrations } = require('../src/db/migrate');
const models = require('../src/models');
const {
  userRepository,
  workspaceRepository,
  workspaceMembershipRepository,
  workflowRepository,
  workflowVersionRepository,
  executionRepository,
  leadRepository,
  credentialRepository,
} = require('../src/repositories');

const TEST_MONGODB_URI =
  process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/flowforge_integration_test';

describe('MongoDB real database integration', () => {
  before(async () => {
    await connectDatabase({ uri: TEST_MONGODB_URI, autoIndex: false });
    await mongoose.connection.dropDatabase();

    const first = await runMigrations();
    assert.deepEqual(first.applied, ['001_initial_collections_and_indexes']);

    const second = await runMigrations();
    assert.deepEqual(second.applied, []);
    assert.deepEqual(second.skipped, ['001_initial_collections_and_indexes']);
  });

  afterEach(async () => {
    await Promise.all(Object.values(models).map((Model) => Model.deleteMany({})));
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  });

  it('creates users, enforces unique email, and excludes passwordHash by default', async () => {
    const created = await userRepository.createUser({
      name: 'Alice',
      email: 'Alice@Example.com',
      passwordHash: 'hashed-secret',
    });
    assert.equal(created.email, 'alice@example.com');

    const fetched = await userRepository.findUserByEmail('alice@example.com');
    assert.ok(fetched);
    assert.equal(fetched.passwordHash, undefined);

    const withSecret = await userRepository.findUserByEmail('alice@example.com', {
      includePasswordHash: true,
    });
    assert.equal(withSecret.passwordHash, 'hashed-secret');

    await assert.rejects(
      () =>
        userRepository.createUser({
          name: 'Alice Duplicate',
          email: 'alice@example.com',
          passwordHash: 'other-hash',
        }),
      (err) => err.statusCode === 409 && err.code === 'DUPLICATE_RESOURCE'
    );
  });

  it('creates workspaces, enforces unique slug, and enforces unique workspace memberships', async () => {
    const owner = await userRepository.createUser({
      name: 'Owner',
      email: 'owner@example.com',
      passwordHash: 'hash',
    });

    const workspace = await workspaceRepository.createWorkspace({
      name: 'Acme Agency',
      slug: 'acme-agency',
      ownerId: owner._id,
    });
    assert.equal(workspace.slug, 'acme-agency');

    await assert.rejects(
      () =>
        workspaceRepository.createWorkspace({
          name: 'Acme Clone',
          slug: 'acme-agency',
          ownerId: owner._id,
        }),
      (err) => err.statusCode === 409 && err.code === 'DUPLICATE_RESOURCE'
    );

    const membership = await workspaceMembershipRepository.createMembership({
      workspaceId: workspace._id,
      userId: owner._id,
      role: 'owner',
    });
    assert.equal(membership.role, 'owner');

    await assert.rejects(
      () =>
        workspaceMembershipRepository.createMembership({
          workspaceId: workspace._id,
          userId: owner._id,
          role: 'admin',
        }),
      (err) => err.statusCode === 409 && err.code === 'DUPLICATE_RESOURCE'
    );
  });

  it('enforces workspace isolation across repository queries', async () => {
    const owner = await userRepository.createUser({
      name: 'Tenant User',
      email: 'tenant@example.com',
      passwordHash: 'hash',
    });
    const wsA = await workspaceRepository.createWorkspace({
      name: 'Workspace A',
      slug: 'workspace-a',
      ownerId: owner._id,
    });
    const wsB = await workspaceRepository.createWorkspace({
      name: 'Workspace B',
      slug: 'workspace-b',
      ownerId: owner._id,
    });

    const wfA = await workflowRepository.createWorkflow(wsA._id, {
      name: 'Lead Flow A',
      createdBy: owner._id,
    });
    await workflowRepository.createWorkflow(wsB._id, {
      name: 'Lead Flow B',
      createdBy: owner._id,
    });

    const listA = await workflowRepository.listWorkflows(wsA._id);
    assert.equal(listA.length, 1);
    assert.equal(listA[0].name, 'Lead Flow A');

    const crossTenantLookup = await workflowRepository.findWorkflowById(wsB._id, wfA._id);
    assert.equal(crossTenantLookup, null);
  });

  it('links Workflow and immutable WorkflowVersion and enforces Execution and Lead idempotency', async () => {
    const owner = await userRepository.createUser({
      name: 'Builder',
      email: 'builder@example.com',
      passwordHash: 'hash',
    });
    const ws = await workspaceRepository.createWorkspace({
      name: 'Builder WS',
      slug: 'builder-ws',
      ownerId: owner._id,
    });

    const wf = await workflowRepository.createWorkflow(ws._id, {
      name: 'Lead Router',
      draftGraph: {
        nodes: [{ id: 'trigger-1', type: 'webhook' }],
        edges: [],
      },
      createdBy: owner._id,
    });

    const version = await workflowVersionRepository.createWorkflowVersion(ws._id, {
      workflowId: wf._id,
      versionNumber: 1,
      graph: wf.draftGraph,
      publishedBy: owner._id,
    });

    const publishedWf = await workflowRepository.updateWorkflowById(ws._id, wf._id, {
      status: 'published',
      activeVersionId: version._id,
    });
    assert.equal(publishedWf.activeVersionId.toString(), version._id.toString());

    await assert.rejects(
      () => models.WorkflowVersion.updateOne({ _id: version._id }, { $set: { versionNumber: 99 } }),
      /immutable/i
    );

    const exec = await executionRepository.createExecution(ws._id, {
      workflowId: wf._id,
      workflowVersionId: version._id,
      triggerType: 'webhook',
      triggerPayload: { budget: 75000 },
      idempotencyKey: 'webhook-req-123',
    });
    assert.equal(exec.workflowVersionId.toString(), version._id.toString());

    await assert.rejects(
      () =>
        executionRepository.createExecution(ws._id, {
          workflowId: wf._id,
          workflowVersionId: version._id,
          triggerType: 'webhook',
          idempotencyKey: 'webhook-req-123',
        }),
      (err) => err.statusCode === 409 && err.code === 'DUPLICATE_RESOURCE'
    );

    const lead1 = await leadRepository.upsertLeadByIdempotencyKey(ws._id, `${exec._id}:save-1`, {
      name: 'Neha',
      email: 'neha@example.com',
      budget: 75000,
      sourceExecutionId: exec._id,
    });
    const lead2 = await leadRepository.upsertLeadByIdempotencyKey(ws._id, `${exec._id}:save-1`, {
      name: 'Neha',
      email: 'neha@example.com',
      budget: 75000,
      sourceExecutionId: exec._id,
    });
    assert.equal(lead1._id.toString(), lead2._id.toString());
    assert.equal((await leadRepository.listLeads(ws._id)).length, 1);
  });

  it('excludes Credential secret fields from ordinary queries', async () => {
    const owner = await userRepository.createUser({
      name: 'Admin',
      email: 'admin@example.com',
      passwordHash: 'hash',
    });
    const ws = await workspaceRepository.createWorkspace({
      name: 'Cred WS',
      slug: 'cred-ws',
      ownerId: owner._id,
    });

    const created = await credentialRepository.createCredential(ws._id, {
      name: 'Primary SMTP',
      type: 'smtp',
      encryptedData: 'ciphertext',
      iv: 'iv-hex',
      authTag: 'tag-hex',
      createdBy: owner._id,
    });

    const metadataList = await credentialRepository.listCredentialsMetadata(ws._id);
    assert.equal(metadataList.length, 1);
    assert.equal(metadataList[0].name, 'Primary SMTP');
    assert.equal(metadataList[0].encryptedData, undefined);
    assert.equal(metadataList[0].iv, undefined);
    assert.equal(metadataList[0].authTag, undefined);

    const withSecrets = await credentialRepository.findCredentialWithSecrets(ws._id, created._id);
    assert.equal(withSecrets.encryptedData, 'ciphertext');
    assert.equal(withSecrets.iv, 'iv-hex');
    assert.equal(withSecrets.authTag, 'tag-hex');
  });
});
