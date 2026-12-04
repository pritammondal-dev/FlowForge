# AGENTS.md — FlowForge Development Instructions

This file defines permanent engineering and architectural rules for all AI coding sessions working on **FlowForge**. These rules apply at all times unless explicitly overridden by the project owner.

---

## Approved Technology Stack

- **Language:** JavaScript only (no TypeScript).
- **Frontend:** React + Vite + Tailwind CSS.
- **Visual Workflow Editor:** React Flow.
- **Backend:** Node.js + Express.
- **Database:** MongoDB.
- **Background Jobs:** Redis + BullMQ.
- **Authentication:** JWT using secure `HttpOnly` cookies.
- **Authorization:** RBAC (workspace-scoped).
- **Real-Time Updates:** Socket.IO.
- **Testing:** Jest + Supertest.
- **Deployment Target:** Docker and cloud hosting.

---

## Mandatory Rules

1. **Never implement features outside the currently approved milestone.** Stay strictly within the scope of the active milestone.
2. **Never rewrite existing working code without a clear reason and approval.** Prefer targeted, minimal changes over sweeping refactors.
3. **Never change the approved technology stack without approval.** Do not introduce TypeScript, alternative databases, or unapproved frameworks.
4. **Follow modular, maintainable, and secure architecture.** Keep concerns separated (routes, controllers, services, repositories/models, middleware, workers).
5. **Validate all untrusted inputs on the backend.** Never trust client-side validation or raw webhook payloads.
6. **Enforce workspace-level data isolation.** Every tenant-owned query, mutation, and real-time room subscription must be scoped to an authorized `workspaceId`.
7. **Never expose secrets, credentials, or tokens in source code or logs.** Redact sensitive fields in error messages, HTTP logs, and execution step logs.
8. **Never execute arbitrary user-provided JavaScript.** Condition evaluation and template interpolation must be strictly declarative (no `eval`, `new Function`, or untrusted `vm` execution).
9. **Protect HTTP Request actions against SSRF and internal-network access.** Validate URLs, block private/loopback/link-local/metadata IP ranges (including after DNS resolution), restrict protocols to `http`/`https`, and enforce timeouts.
10. **Design retryable operations with idempotency safeguards.** Prevent duplicate side effects (such as duplicate leads) when BullMQ jobs or actions are retried.
11. **Published workflow versions must be immutable.** Once published, a `WorkflowVersion` must never be mutated; edits happen only on drafts.
12. **Every execution must reference the exact workflow version it runs.** Bind `workflowVersionId` at execution creation time.
13. **Keep the API server and background worker responsibilities separate.** The API server validates and enqueues; the BullMQ worker executes workflows.
14. **Add tests for implemented business logic.** Write Jest + Supertest tests covering happy paths, edge cases, RBAC/isolation, and security guards.
15. **Do not claim a feature is complete unless it has been implemented and verified.** Report only observed test results and verified behavior.
16. **Before modifying files, inspect the existing project structure and relevant code.** Read existing docs and code before proposing or applying changes.
17. **Report changed files, implementation decisions, tests, and known limitations after every milestone.** Wait for review and approval before starting the next milestone.
