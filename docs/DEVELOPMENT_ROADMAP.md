# Development Roadmap — FlowForge

**Status:** Proposed Milestone Plan (Milestone 0 — Foundation)

Each milestone is designed to be small, reviewable, and verified with tests before moving to the next.

---

## Milestone 0: Project Foundation *(Current)*
- Repository structure (`client/`, `server/`, `docs/`).
- Git configuration (`.gitignore`, `.editorconfig`, `CONTRIBUTING.md`, `AGENTS.md`, `README.md`).
- Product, architecture, database, API, and workflow engine documentation.
- **Gate:** User review and approval of foundation and open architectural decisions.

---

## Milestone 1: Backend & Frontend Scaffolding + Tooling
- Initialize `server/` (Node.js + Express, ESLint/Prettier, Jest + Supertest, env config validation, `/health` endpoint).
- Initialize `client/` (React + Vite + Tailwind CSS, routing shell, ESLint).
- Docker Compose for local MongoDB + Redis development dependencies.
- **Gate:** `/health` endpoint passes Supertest, client builds cleanly, no business features yet.

---

## Milestone 2: Database Layer & Authentication
- MongoDB connection and schema/model definitions for `users`, `workspaces`, `workspace_memberships`.
- Password hashing and JWT `HttpOnly` cookie auth (`/auth/register`, `/auth/login`, `/auth/logout`, `/auth/me`).
- Auth middleware and Jest + Supertest integration tests.
- **Gate:** Auth flows and cookie security flags verified by tests.

---

## Milestone 3: Workspaces & RBAC
- Workspace CRUD and membership management (`owner`, `admin`, `editor`, `viewer`).
- Workspace isolation middleware and RBAC permission guards.
- Frontend workspace switcher and member management UI.
- **Gate:** Cross-workspace isolation and RBAC negative tests pass.

---

## Milestone 4: Workflow CRUD, Versioning & Visual Builder
- `workflows` and `workflow_versions` persistence and graph validation (DAG check, required trigger).
- Draft editing and publish-to-immutable-version flow.
- React Flow visual builder in `client/` with Trigger, Condition, and Action nodes + configuration panels.
- **Gate:** Users can visually build, save drafts, and publish immutable workflow versions.

---

## Milestone 5: Background Worker & Execution Engine Core
- Redis + BullMQ queue setup and separate worker entrypoint in `server/`.
- Graph traversal, declarative condition evaluator (`equals`, `not_equals`, `greater_than`, `less_than`, `contains`).
- `executions` and `execution_step_logs` persistence.
- Manual trigger execution flow.
- **Gate:** Manual trigger executes a multi-step branching workflow asynchronously and records step logs.

---

## Milestone 6: Integrations & Core Actions
- Webhook trigger ingress (`/webhooks/:webhookToken`) with payload validation.
- **Save Lead** action + idempotency key deduplication + Leads UI.
- **Send Email** action + encrypted `credentials` management.
- **HTTP Request** action with mandatory SSRF protection and timeouts.
- **Gate:** Lead management example workflow (`budget > 50000`) works end-to-end; SSRF tests pass.

---

## Milestone 7: Real-Time Monitoring & Execution UI
- Socket.IO integration with `HttpOnly` cookie handshake auth and workspace rooms.
- Cross-process event emission from BullMQ worker to API server.
- Frontend live execution status and step-by-step log inspector.
- **Gate:** Real-time status updates appear in the UI without page refresh.

---

## Milestone 8: Hardening, Testing & Deployment Readiness
- Comprehensive Jest + Supertest integration suite and end-to-end verification of MVP acceptance criteria.
- Security audit (rate limiting, input validation, header hardening, secret redaction).
- Production `Dockerfile`s (`client`, `api`, `worker`) and deployment documentation.
- **Gate:** All MVP acceptance criteria met and ready for cloud deployment.
