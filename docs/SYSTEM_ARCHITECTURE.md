# System Architecture — FlowForge

**Status:** Proposed Architecture (Milestone 0 — Foundation)

---

## 1. High-Level Overview

FlowForge follows a decoupled, event-driven architecture separating the **Web Client**, **API Server**, and **Background Worker** processes. All three tiers communicate through well-defined boundaries backed by **MongoDB** (persistent state) and **Redis** (job queue and pub/sub coordination).

```
+-------------------+        HTTPS / WSS         +----------------------+
|   React Client    | <------------------------> |   Express API Server |
| (Vite + Tailwind  |    REST + Socket.IO        |  (Auth, RBAC, CRUD,  |
|   + React Flow)   |                            |   Webhook Ingress)   |
+-------------------+                            +----------+-----------+
                                                            |
                       +------------------------------------+------------------------------------+
                       |                                                                         |
                       v                                                                         v
            +---------------------+                                                   +---------------------+
            |       MongoDB       |                                                   |   Redis + BullMQ    |
            | (Users, Workspaces, |                                                   | (Workflow Job Queue |
            |  Workflows, Leads,  |                                                   |  & Event Pub/Sub)   |
            |  Executions, Logs)  |                                                   +----------+----------+
            +----------+----------+                                                              |
                       ^                                                                         |
                       |                                                                         v
                       |                                                              +---------------------+
                       +--------------------------------------------------------------+  Background Worker  |
                                           Reads versions, writes logs                | (BullMQ Consumers & |
                                                                                      |   Action Runners)   |
                                                                                      +---------------------+
```

---

## 2. Component Responsibilities

### 2.1 Frontend (`client/`)
- **Stack:** React, Vite, Tailwind CSS, React Flow, Socket.IO Client (JavaScript only).
- **Responsibilities:**
  - Authentication UI and session-aware routing.
  - Workspace switcher and member/role management UI.
  - Visual drag-and-drop workflow canvas (React Flow) for configuring triggers, conditions, and actions.
  - Execution history viewer and real-time execution status updates via Socket.IO.
  - Client-side form validation for UX (never relied upon for security).

### 2.2 API Server (`server/` — API Process)
- **Stack:** Node.js, Express, Mongoose (or official MongoDB driver — *pending final ORM/ODM decision*), Socket.IO, BullMQ Producer.
- **Responsibilities:**
  - User authentication (JWT in `HttpOnly` cookies) and RBAC enforcement.
  - Workspace-scoped CRUD for workflows, leads, and encrypted credentials.
  - Publishing workflows (validating graph structure and creating immutable `WorkflowVersion` records).
  - Webhook ingress endpoint: validates webhook tokens/signatures, creates an `Execution` record in `queued` state, and enqueues a job to BullMQ.
  - Hosting Socket.IO connections, authenticating handshake cookies, and joining users to authorized workspace rooms.
  - **Does NOT** execute long-running workflow steps synchronously.

### 2.3 Background Worker (`server/` — Worker Process)
- **Stack:** Node.js, BullMQ Consumer, MongoDB client, Redis Pub/Sub (or Socket.IO Redis Emitter).
- **Responsibilities:**
  - Consumes workflow execution jobs from BullMQ queues.
  - Loads the exact immutable `WorkflowVersion` referenced by the execution.
  - Traverses the workflow graph, evaluates conditions safely (no `eval` or arbitrary JS), and executes action handlers (`Save Lead`, `Send Email`, `HTTP Request`).
  - Records `ExecutionStepLog` entries and updates `Execution` status in MongoDB.
  - Publishes real-time execution events so the API server (via Redis adapter/emitter) broadcasts updates to connected Socket.IO clients.

---

## 3. Data & Control Flow: Workflow Execution Lifecycle

1. **Trigger Event:** A user clicks "Run Manually" (authenticated API call) or an external system sends an HTTP POST to `/api/webhooks/:token` (or `/webhooks/:token` — *final route pending API review*).
2. **Execution Creation:** The API server verifies the workflow is `published`, resolves the active `WorkflowVersion`, inserts an `Execution` document (`status: "queued"`), and adds a job `{ executionId, workspaceId }` to BullMQ.
3. **Immediate Response:** The API server responds with `202 Accepted` and the `executionId`.
4. **Worker Pickup:** An available BullMQ worker picks up the job, transitions `Execution.status` to `"running"`, and emits an `execution:started` event.
5. **Graph Traversal:**
   - Starts at the trigger node with the initial trigger payload.
   - Evaluates outgoing edges and condition nodes deterministically.
   - Executes each reached action node, writing an `ExecutionStepLog` before/after execution and emitting step events.
6. **Completion / Failure:**
   - If all active branches finish, `Execution.status` becomes `"completed"`.
   - If an unrecoverable error occurs or retries exhaust, `Execution.status` becomes `"failed"` with sanitized error details.
7. **Real-Time UI Update:** Socket.IO clients subscribed to `workspace:<workspaceId>` receive live status transitions without polling.

---

## 4. Security Boundaries

1. **Authentication Boundary:** JWTs are signed and stored exclusively in `HttpOnly`, `SameSite` cookies (`Secure` in production). Tokens are never exposed to `localStorage`.
2. **Tenant Isolation Boundary:** Every database query for tenant-owned entities must include `workspaceId` derived from verified membership, never solely from unvalidated client-supplied IDs.
3. **RBAC Boundary:** Middleware verifies both workspace membership and minimum required role (`owner`, `admin`, `editor`, `viewer`) per endpoint.
4. **Execution Sandbox Boundary:**
   - Conditions use a strict declarative operator evaluator (`equals`, `not_equals`, `greater_than`, `less_than`, `contains`) — **never** `eval()`, `new Function()`, or `vm` with user code.
   - **HTTP Request Action SSRF Protection:** Outbound URLs must be validated against an allowlist/blocklist before DNS resolution and after DNS resolution (blocking `localhost`, `127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, IPv6 loopback/link-local/ULA), with redirects disabled or re-validated and strict timeouts enforced.
5. **Secret Management Boundary:** Workspace credentials (e.g., SMTP passwords, API keys) are encrypted at rest (e.g., AES-256-GCM using an environment master key) and decrypted only inside the worker at execution time. Secrets are never written to logs or returned in API responses.

---

## 5. Deployment & Scaling Direction

- **Containerization:** Separate Docker images or entrypoints for `client` (static build served via Nginx/CDN), `api`, and `worker`.
- **Horizontal Scaling:**
  - `api` instances scale statelessly behind a load balancer (using `@socket.io/redis-adapter` for multi-instance Socket.IO).
  - `worker` instances scale independently based on BullMQ queue depth.
- **Health & Readiness:** Dedicated `/health` endpoints checking MongoDB and Redis connectivity (to be implemented in later milestones).

---

## 6. Pending Architectural Decisions

- **MongoDB Driver vs. Mongoose:** Whether to use Mongoose schemas or the native MongoDB driver with Zod/Joi validation.
- **Socket.IO Cross-Process Emission:** Using `@socket.io/redis-emitter` from the worker vs. custom Redis Pub/Sub channel consumed by the API server.
- **Monorepo Tooling:** Plain npm workspaces vs. independent `client/` and `server/` `package.json` setups.
