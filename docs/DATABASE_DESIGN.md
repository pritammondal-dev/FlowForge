# Database Design — FlowForge

**Status:** Proposed Design (Milestone 0 — Foundation)  
**Database:** MongoDB

> **Note:** This document clearly distinguishes **Confirmed Decisions** from **Design Proposals (Pending Review)**.

---

## 1. Confirmed Decisions

1. **Primary Database:** MongoDB is the system of record.
2. **Workspace-Level Ownership:** All business entities (`Workflows`, `WorkflowVersions`, `Executions`, `ExecutionStepLogs`, `Leads`, `Credentials`) are owned by a `Workspace` via `workspaceId`.
3. **Immutable Published Versions:** Publishing a workflow creates a new immutable `WorkflowVersion` document.
4. **Execution Version Binding:** Every `Execution` document must reference the exact `workflowVersionId` it runs.

---

## 2. Planned Collections & Relationships

```
Users 1---* WorkspaceMemberships *---1 Workspaces
                                          |
          +---------------+---------------+---------------+---------------+
          |               |               |               |               |
          v               v               v               v               v
      Workflows      Executions         Leads        Credentials   (Scoped by workspaceId)
          |               ^
          v               |
   WorkflowVersions ------+ (referenced by workflowVersionId)
          |
          +--- ExecutionStepLogs (referenced by executionId + workspaceId)
```

---

## 3. Proposed Collection Schemas (Pending Review)

### 3.1 `users`
Stores platform user accounts.
- `_id`: ObjectId
- `name`: String (required)
- `email`: String (required, unique, lowercase)
- `passwordHash`: String (required, never selected/returned by default)
- `isActive`: Boolean (default `true`)
- `createdAt`, `updatedAt`: Date
- **Proposed Indexes:** `{ email: 1 }` (unique)

### 3.2 `workspaces`
Represents a tenant (small business or agency client workspace).
- `_id`: ObjectId
- `name`: String (required)
- `slug`: String (required, unique)
- `ownerId`: ObjectId (ref `users`, required)
- `createdAt`, `updatedAt`: Date
- **Proposed Indexes:** `{ slug: 1 }` (unique), `{ ownerId: 1 }`

### 3.3 `workspace_memberships`
Join collection mapping users to workspaces with RBAC roles.
- `_id`: ObjectId
- `workspaceId`: ObjectId (ref `workspaces`, required)
- `userId`: ObjectId (ref `users`, required)
- `role`: String enum `["owner", "admin", "editor", "viewer"]` (required)
- `invitedBy`: ObjectId (ref `users`, optional)
- `createdAt`, `updatedAt`: Date
- **Proposed Indexes:** `{ workspaceId: 1, userId: 1 }` (unique compound), `{ userId: 1 }`

### 3.4 `workflows`
Stores mutable workflow metadata and the current draft graph.
- `_id`: ObjectId
- `workspaceId`: ObjectId (ref `workspaces`, required)
- `name`: String (required)
- `description`: String
- `status`: String enum `["draft", "published", "archived"]` (default `"draft"`)
- `draftGraph`: Object `{ nodes: [...], edges: [...] }` (mutable React Flow state)
- `activeVersionId`: ObjectId (ref `workflow_versions`, nullable — points to latest published version)
- `webhookToken`: String (unique, sparse — used for webhook trigger URLs; *pending review whether token lives on workflow or version*)
- `createdBy`: ObjectId (ref `users`)
- `createdAt`, `updatedAt`: Date
- **Proposed Indexes:** `{ workspaceId: 1, updatedAt: -1 }`, `{ webhookToken: 1 }` (unique, sparse)

### 3.5 `workflow_versions`
Stores immutable snapshots created at publish time.
- `_id`: ObjectId
- `workspaceId`: ObjectId (ref `workspaces`, required)
- `workflowId`: ObjectId (ref `workflows`, required)
- `versionNumber`: Number (monotonically increasing per workflow)
- `graph`: Object `{ nodes: [...], edges: [...] }` (immutable once created)
- `triggerConfig`: Object (extracted trigger metadata for fast lookup)
- `publishedBy`: ObjectId (ref `users`, required)
- `publishedAt`: Date (required)
- **Proposed Indexes:** `{ workflowId: 1, versionNumber: -1 }` (unique compound), `{ workspaceId: 1, workflowId: 1 }`

### 3.6 `executions`
Represents a single run of a published workflow version.
- `_id`: ObjectId
- `workspaceId`: ObjectId (ref `workspaces`, required)
- `workflowId`: ObjectId (ref `workflows`, required)
- `workflowVersionId`: ObjectId (ref `workflow_versions`, required)
- `triggerType`: String enum `["manual", "webhook"]` (required)
- `triggerPayload`: Object (sanitized input payload)
- `idempotencyKey`: String (optional/sparse unique per workspace or workflow to prevent duplicate runs)
- `status`: String enum `["queued", "running", "completed", "failed", "cancelled"]` (default `"queued"`)
- `error`: Object `{ message, code, nodeId }` (nullable)
- `startedAt`, `finishedAt`, `createdAt`, `updatedAt`: Date
- **Proposed Indexes:** `{ workspaceId: 1, createdAt: -1 }`, `{ workflowId: 1, createdAt: -1 }`, `{ workspaceId: 1, idempotencyKey: 1 }` (unique, sparse)

### 3.7 `execution_step_logs`
Stores per-node execution trace for debugging and observability.
- `_id`: ObjectId
- `workspaceId`: ObjectId (ref `workspaces`, required)
- `executionId`: ObjectId (ref `executions`, required)
- `nodeId`: String (required)
- `nodeType`: String (e.g., `"trigger"`, `"condition"`, `"action"`)
- `actionType`: String (e.g., `"save_lead"`, `"send_email"`, `"http_request"`, nullable)
- `status`: String enum `["running", "completed", "failed", "skipped"]`
- `attempt`: Number (default `1`)
- `input`: Object (sanitized)
- `output`: Object (sanitized, secrets redacted)
- `error`: Object `{ message, code }` (nullable)
- `startedAt`, `finishedAt`: Date
- `durationMs`: Number
- **Proposed Indexes:** `{ executionId: 1, startedAt: 1 }`, `{ workspaceId: 1, executionId: 1 }`

### 3.8 `leads`
Stores leads captured by the **Save Lead** action (and potentially managed via UI).
- `_id`: ObjectId
- `workspaceId`: ObjectId (ref `workspaces`, required)
- `name`: String
- `email`: String
- `phone`: String
- `budget`: Number
- `source`: String
- `metadata`: Object (extra custom fields from form)
- `sourceExecutionId`: ObjectId (ref `executions`, nullable)
- `idempotencyKey`: String (prevents duplicate lead creation on job retry)
- `createdAt`, `updatedAt`: Date
- **Proposed Indexes:** `{ workspaceId: 1, createdAt: -1 }`, `{ workspaceId: 1, email: 1 }`, `{ workspaceId: 1, idempotencyKey: 1 }` (unique, sparse)

### 3.9 `credentials`
Stores encrypted third-party credentials (e.g., SMTP config, API headers/tokens) scoped to a workspace.
- `_id`: ObjectId
- `workspaceId`: ObjectId (ref `workspaces`, required)
- `name`: String (required)
- `type`: String enum `["smtp", "http_bearer", "http_api_key"]` (*pending review*)
- `encryptedData`: String (AES-256-GCM ciphertext, required)
- `iv`: String (initialization vector, required)
- `authTag`: String (GCM auth tag, required)
- `keyVersion`: Number (for future key rotation)
- `createdBy`: ObjectId (ref `users`)
- `createdAt`, `updatedAt`: Date
- **Proposed Indexes:** `{ workspaceId: 1, name: 1 }` (unique compound)

---

## 4. Important Constraints & Design Proposals Pending Review

1. **Credential Encryption Strategy:** Confirm AES-256-GCM with an environment `CREDENTIALS_ENCRYPTION_KEY` vs. envelope encryption.
2. **Soft Deletes vs. Hard Deletes:** Decide whether `workflows` and `leads` use `deletedAt` soft deletes so historical `executions` retain referential context.
3. **Log Retention & Size Limits:** Execution step logs can grow large; propose capping `input`/`output` payload sizes per log entry and adding optional TTL indexes in later milestones.
4. **Lead Deduplication Rule:** Confirm whether `leads` deduplicate strictly by `idempotencyKey` (per execution/step) or also optionally upsert by `(workspaceId, email)`.
