# Product Requirements Document (PRD) — FlowForge

**Status:** Draft (Milestone 0 — Foundation)  
**Product:** FlowForge — Visual Workflow Automation SaaS  
**Target Audience:** Small businesses and digital agencies  

---

## 1. Problem Statement

Small businesses and digital agencies rely on repetitive manual processes to handle incoming leads, notifications, and third-party tool updates. Existing enterprise automation platforms are often expensive, complex to self-host or customize, or lack workspace-level multi-tenancy tailored to agency/client operations.

**FlowForge** solves this by providing a clean, visual drag-and-drop workflow automation platform with workspace-level isolation, reliable asynchronous execution, and real-time visibility into every run.

---

## 2. Target Audience & Personas

1. **Agency Owner / Operations Lead (Workspace Owner / Admin)**
   - Sets up workspaces for internal operations or client teams.
   - Manages team members and role-based access (RBAC).
   - Configures reusable credentials (e.g., email/SMTP, webhook secrets).
2. **Automation Builder / Marketing Ops (Editor / Member)**
   - Designs, tests, and publishes workflows using the visual builder.
   - Inspects execution logs and troubleshoots failed runs.
3. **Team Viewer / Client Stakeholder (Viewer)**
   - Views workflow definitions, lead records, and execution history without modifying production automations.

---

## 3. Core Concepts

| Concept | Definition |
| --- | --- |
| **Trigger** | The entry point that starts a workflow execution (e.g., Manual trigger or incoming Webhook). |
| **Condition** | A branching node that evaluates data using declarative rules and routes execution down matching paths. |
| **Action** | A step that performs an operation (e.g., Save Lead, Send Email, HTTP Request). |
| **Workflow** | A directed graph of connected triggers, conditions, and actions owned by a workspace. |
| **Workflow Version** | An immutable snapshot of a workflow graph created when a workflow is published. |
| **Execution** | A single run of a specific published workflow version, tracked with step-by-step logs. |

---

## 4. Primary MVP Use Case: Lead Management Automation

1. A potential customer submits a lead form on an external website.
2. An HTTP POST webhook triggers the published FlowForge workflow.
3. FlowForge validates and executes the **Save Lead** action, persisting the lead within the workspace.
4. A **Condition** node checks whether `lead.budget > 50000` (₹50,000).
5. Based on the outcome:
   - **True branch:** FlowForge sends a priority notification (e.g., Send Email / HTTP Request).
   - **False branch:** FlowForge sends a standard notification.
6. Operators see the execution status and step logs update in real time in the dashboard.

---

## 5. MVP Scope

### Included in MVP
- User registration, login, and logout using JWT stored in secure `HttpOnly` cookies.
- Workspace-level data ownership and Role-Based Access Control (RBAC).
- Workflow CRUD (Create, Read, Update, Delete) with `draft` and `published` states.
- Visual drag-and-drop workflow builder built with React Flow.
- Triggers: **Manual** trigger and **Webhook** trigger.
- Basic Conditions: `equals`, `not_equals`, `greater_than`, `less_than`, and `contains`.
- Sequential execution and basic conditional branching.
- Actions:
  - **Save Lead**
  - **Send Email**
  - **HTTP Request**
- Execution history and per-step execution logs.
- Real-time execution status updates via Socket.IO.

### Out of Scope for MVP
- Arbitrary user-provided JavaScript/code execution nodes.
- Scheduled (cron) triggers, polling triggers, or sub-workflows.
- Complex loops, parallel fan-out/join, or visual marketplace templates.
- Billing/subscription metering and OAuth2 social login.

---

## 6. User Stories

- **US-01 (Auth):** As a user, I can register and log in securely so that my session is protected via `HttpOnly` cookies.
- **US-02 (Workspaces):** As an agency owner, I can create a workspace and invite members with specific roles so that client data remains isolated.
- **US-03 (Workflow Authoring):** As an editor, I can build a workflow visually using triggers, conditions, and actions, save it as a draft, and publish an immutable version.
- **US-04 (Webhook Triggering):** As an editor, I can generate a webhook URL for a published workflow so external lead forms can trigger automations automatically.
- **US-05 (Lead Capture):** As an editor, I can configure a Save Lead action so incoming form payloads are stored in my workspace's lead list.
- **US-06 (Branching):** As an editor, I can route leads with `budget > 50000` to a priority notification branch and others to a normal notification branch.
- **US-07 (Observability):** As an operator, I can view execution history, step-by-step inputs/outputs, error messages, and live status updates without refreshing the page.

---

## 7. Functional Requirements

- **FR-1 Authentication & Sessions:** JWT authentication via `HttpOnly`, `Secure` (in production), `SameSite` cookies. Passwords hashed using a strong adaptive hashing algorithm (bcrypt/argon2).
- **FR-2 Multi-Tenancy & RBAC:** Every workspace-scoped resource (workflows, executions, leads, credentials) must belong to a `workspaceId` and enforce membership and role checks on every API request.
- **FR-3 Workflow Lifecycle:** Drafts can be freely edited. Publishing creates an immutable `WorkflowVersion`. Executions always bind to a specific `workflowVersionId`.
- **FR-4 Asynchronous Execution:** Triggering a workflow enqueues a job in Redis/BullMQ and returns immediately with an execution identifier; the worker process executes steps asynchronously.
- **FR-5 Real-Time Updates:** Execution and step status transitions emit workspace-scoped events over Socket.IO.
- **FR-6 Security Controls:** Strict backend input validation, SSRF protection on HTTP Request actions, no arbitrary code execution, and encrypted storage for workspace credentials.

---

## 8. Non-Functional Requirements

- **NFR-1 Technology Compliance:** JavaScript (no TypeScript), React + Vite + Tailwind CSS, React Flow, Node.js + Express, MongoDB, Redis + BullMQ, Socket.IO, Jest + Supertest.
- **NFR-2 Reliability & Idempotency:** Background jobs must support safe retries with idempotency keys to avoid duplicate side effects (e.g., duplicate leads or duplicate emails).
- **NFR-3 Isolation & Security:** Zero cross-workspace data leakage; secrets never logged or returned in plaintext API responses after creation.
- **NFR-4 Deployability:** Stateless API and worker processes suitable for Docker containerization and horizontal scaling.
- **NFR-5 Testability:** Unit and integration tests covering auth, RBAC, workflow validation, condition evaluation, and API endpoints.

---

## 9. Acceptance Criteria (Milestone & MVP Gate)

An MVP release is complete only when:
1. All MVP functional requirements pass automated Jest + Supertest integration tests and manual end-to-end verification.
2. The lead management example workflow (Webhook → Save Lead → Condition `budget > 50000` → Priority/Normal Notification) executes end-to-end with live Socket.IO status updates.
3. Workspace isolation and SSRF protections are verified by negative security tests.
