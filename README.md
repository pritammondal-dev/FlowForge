# FlowForge

**FlowForge** is a visual workflow automation SaaS built for small businesses and digital agencies.

---

## Problem & Solution

### The Problem
Small businesses and digital agencies spend significant time on repetitive operational tasks—such as capturing incoming leads from web forms, qualifying them by budget, and sending follow-up notifications. Existing enterprise automation tools are often costly, rigid, or lack clean multi-tenant workspace isolation for agencies managing multiple teams or clients.

### The Solution
FlowForge provides a visual drag-and-drop workflow builder where teams can connect **Triggers**, **Conditions**, and **Actions** into automated pipelines, backed by an asynchronous execution engine and real-time status monitoring.

**First Use Case — Lead Management Automation:**
1. A potential customer submits a lead form.
2. A webhook triggers the published FlowForge workflow.
3. FlowForge saves the lead into the workspace.
4. A condition checks whether the lead's budget is greater than ₹50,000.
5. FlowForge routes execution to send either a priority notification or a normal notification.

---

## Planned Features (MVP)

- **Authentication & Security:** User accounts with JWT stored in secure `HttpOnly` cookies.
- **Workspaces & RBAC:** Workspace-level data ownership and role-based access control.
- **Visual Workflow Builder:** Drag-and-drop canvas powered by React Flow with `draft` and immutable `published` workflow versions.
- **Triggers:** Manual trigger and Webhook trigger.
- **Conditions:** Declarative branching (`equals`, `not_equals`, `greater_than`, `less_than`, `contains`).
- **Actions:** Save Lead, Send Email, and SSRF-protected HTTP Request.
- **Observability:** Execution history, per-step execution logs, and real-time status updates via Socket.IO.

---

## Technology Stack

- **Language:** JavaScript (no TypeScript)
- **Frontend:** React, Vite, Tailwind CSS, React Flow
- **Backend:** Node.js, Express
- **Database:** MongoDB
- **Background Jobs:** Redis, BullMQ
- **Real-Time:** Socket.IO
- **Authentication:** JWT in `HttpOnly` cookies + RBAC
- **Testing:** Jest, Supertest
- **Deployment Direction:** Docker & cloud hosting

---

## Architecture Overview

FlowForge separates the **React Client**, **Express API Server**, and **BullMQ Background Worker**:
- The **API Server** handles authentication, RBAC, workspace-scoped CRUD, webhook ingress, and Socket.IO broadcasting.
- **Redis + BullMQ** decouple incoming triggers from workflow execution.
- The **Background Worker** loads immutable published workflow versions, evaluates conditions safely, executes actions, writes step logs to **MongoDB**, and emits live execution events.

See [docs/SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md) and [docs/WORKFLOW_ENGINE.md](docs/WORKFLOW_ENGINE.md) for details.

---

## Repository Structure

```text
FlowForge/
├── client/                  # React + Vite + Tailwind CSS frontend (planned)
├── server/                  # Node.js + Express API & BullMQ worker (planned)
├── docs/                    # Architecture, PRD, database, API, engine & roadmap docs
├── .editorconfig            # Consistent formatting rules
├── .gitignore               # Monorepo ignore rules
├── AGENTS.md                # Permanent AI development rules
├── CONTRIBUTING.md          # Git, commit, testing & PR conventions
└── README.md                # Project overview
```

---

## Development Status

**Current Milestone:** Milestone 0 — Project Foundation  
This repository currently contains the project structure, engineering guidelines, and architectural documentation only. Application code, dependencies, and runtime services have not been implemented yet.

See [docs/DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md) for the milestone plan.

---

## Planned Local Setup

> **Not yet available:** Application dependencies, environment templates (`.env.example`), Docker Compose configuration, and startup scripts will be added in **Milestone 1** once `client/` and `server/` scaffolding is approved.
