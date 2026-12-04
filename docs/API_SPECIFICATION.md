# API Specification (Proposed) — FlowForge

**Status:** Proposed Modules & Responsibilities (Milestone 0 — Foundation)  
**Base Prefix:** `/api/v1` *(proposed — pending review)*

> **Important:** Exact request/response schemas, pagination envelopes, and error payload formats are **pending review** and will be finalized in their respective feature milestones. This document defines module boundaries, responsibilities, and authorization expectations only.

---

## 1. Cross-Cutting API Conventions (Proposed)

- **Authentication:** JWT stored in an `HttpOnly` cookie (never in `Authorization: Bearer` for browser sessions unless explicitly approved later).
- **Workspace Context:** Workspace-scoped endpoints require verified membership via `workspaceId` (e.g., `/api/v1/workspaces/:workspaceId/...` — *URL structure pending review*).
- **Validation:** All request params, query strings, and bodies validated server-side before reaching controllers/services.
- **Rate Limiting:** Planned for auth endpoints and public webhook ingress (*thresholds pending review*).

---

## 2. Proposed API Modules

### 2.1 Health Module (`/health`)
- **Responsibility:** Liveness and readiness checks for container orchestration (Docker/cloud hosting).
- **Auth:** Public.
- **Pending Review:** Exact health payload fields and dependency check timeouts (MongoDB, Redis).

### 2.2 Auth Module (`/auth`)
- **Responsibilities:**
  - `POST /auth/register` — Create user account and set session cookie.
  - `POST /auth/login` — Verify credentials and issue JWT `HttpOnly` cookie.
  - `POST /auth/logout` — Clear session cookie.
  - `GET /auth/me` — Return authenticated user profile (and optionally workspace memberships).
- **Pending Review:** Password complexity rules, refresh token rotation vs. single short-lived access cookie, email verification in MVP or post-MVP.

### 2.3 Workspaces & RBAC Module (`/workspaces`)
- **Responsibilities:**
  - Create workspace (creator becomes `owner`) and list user's workspaces.
  - Get/update workspace settings (`owner` / `admin`).
  - List members, invite/add member, update member role, remove member (`owner` / `admin`).
- **Pending Review:** Invitation flow (direct add by existing email vs. email invite token), role permission matrix edge cases.

### 2.4 Workflows Module (`/workspaces/:workspaceId/workflows`)
- **Responsibilities:**
  - List workflows in workspace, get workflow detail (including `draftGraph` and `activeVersionId`).
  - Create new workflow (`editor`+).
  - Update workflow metadata and `draftGraph` (`editor`+).
  - Publish workflow: validate graph structure, create immutable `WorkflowVersion`, update `activeVersionId` and `status` (`editor`+ or `admin`+ — *pending review*).
  - List published versions of a workflow (`viewer`+).
  - Trigger manual execution of the active published version (`editor`+).
  - Archive/delete workflow (`admin`+).
- **Pending Review:** Graph validation rules (e.g., max nodes, cycle handling, disconnected nodes), webhook token regeneration endpoint.

### 2.5 Webhook Ingress Module (`/webhooks`)
- **Responsibilities:**
  - `POST /webhooks/:webhookToken` — Public ingress endpoint for external forms/services.
  - Resolves `webhookToken` to a published workflow and its `activeVersionId`.
  - Validates payload size/content-type and optional webhook secret header.
  - Creates `Execution` (`status: "queued"`) and enqueues BullMQ job.
  - Returns `202 Accepted` with execution reference.
- **Pending Review:** Optional signature verification (`X-FlowForge-Signature`), idempotency header (`Idempotency-Key`), and maximum payload size limit.

### 2.6 Executions & Logs Module (`/workspaces/:workspaceId/executions`)
- **Responsibilities:**
  - List executions for a workspace (filterable by `workflowId`, `status`).
  - Get single execution detail including `workflowVersionId` and ordered `ExecutionStepLog` entries (`viewer`+).
  - Cancel/retry execution (*pending review*).
- **Pending Review:** Pagination style (cursor vs. offset), log payload truncation thresholds.

### 2.7 Leads Module (`/workspaces/:workspaceId/leads`)
- **Responsibilities:**
  - List and inspect leads captured within the workspace (`viewer`+).
  - Optionally create/update/delete leads manually (`editor`+ — *pending review*).
- **Pending Review:** Search/filter parameters and CSV export in MVP vs. post-MVP.

### 2.8 Credentials Module (`/workspaces/:workspaceId/credentials`)
- **Responsibilities:**
  - Create, list (metadata only — **never** decrypted secrets), update, and delete encrypted workspace credentials (`admin`+).
- **Pending Review:** Supported credential types in MVP (`smtp`, `http_bearer`, `http_api_key`) and credential test/verify endpoint.

---

## 3. Real-Time Events (Socket.IO — Proposed)

- **Connection Auth:** Handshake authenticates the `HttpOnly` JWT cookie; server joins socket to authorized `workspace:<workspaceId>` rooms only.
- **Proposed Events (Server → Client):**
  - `execution:created` / `execution:started`
  - `execution:step_updated`
  - `execution:completed` / `execution:failed`
- **Pending Review:** Exact event payload shapes and room subscription lifecycle when switching workspaces.
