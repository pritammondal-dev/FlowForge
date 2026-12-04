# Workflow Engine Design — FlowForge

**Status:** Proposed Architecture (Milestone 0 — Foundation)

---

## 1. Design Principles

1. **Immutability of Published Versions:** Editing a workflow's `draftGraph` never affects in-flight or historical executions. Every execution is pinned to a specific `WorkflowVersion`.
2. **Deterministic, Safe Evaluation:** No arbitrary JavaScript (`eval`, `new Function`, `vm`) is ever executed. Conditions and variable interpolation use a strict, declarative evaluator.
3. **Separation of Ingress and Execution:** The API server only validates, records, and enqueues; the BullMQ worker executes.
4. **Idempotency & Safe Retries:** Transient failures (e.g., network hiccups on email/HTTP) can be retried without duplicating side effects like saving duplicate leads.

---

## 2. Node Types

### 2.1 Triggers (Entry Nodes)
A published workflow has one trigger node:
- **Manual Trigger:** Started by an authenticated workspace user with optional test payload.
- **Webhook Trigger:** Started by an HTTP POST to the workflow's unique webhook endpoint. Produces normalized `{ headers, body, query, receivedAt }` context.

### 2.2 Conditions (Branching Nodes)
Evaluates a single rule or rule group against the execution context (e.g., `trigger.body.budget` or `steps.saveLead.budget`).
- **MVP Operators:**
  - `equals`
  - `not_equals`
  - `greater_than` (numeric coercion with strict NaN guard)
  - `less_than` (numeric coercion with strict NaN guard)
  - `contains` (string/array membership)
- **Outputs:** Two deterministic outgoing handles: `true` and `false`. Unselected branches are either not traversed or marked `skipped`.

### 2.3 Actions (Operation Nodes)
- **Save Lead:**
  - Maps fields (`name`, `email`, `phone`, `budget`, `source`, `metadata`) from the execution context.
  - Persists a `Lead` document scoped to `workspaceId` using a deterministic `idempotencyKey` (`executionId + ":" + nodeId`) to prevent duplicates on retry.
- **Send Email:**
  - Sends an email using workspace SMTP credentials (or configured system mailer in dev/test — *pending review*).
  - Supports safe template interpolation (e.g., `{{trigger.body.name}}`) without code execution.
- **HTTP Request:**
  - Performs an outbound HTTP call (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) with configurable headers, body, and timeout.
  - **SSRF Protection (Mandatory):** Validates protocol (`http:`/`https:` only), resolves DNS, blocks private/loopback/link-local/metadata IP ranges, disables or re-validates redirects, and enforces strict request timeouts and response size caps.

---

## 3. Execution States

| State | Meaning |
| --- | --- |
| `queued` | Execution record created and job enqueued in BullMQ. |
| `running` | Worker has picked up the job and is traversing the graph. |
| `completed` | All reachable branches finished without unhandled errors. |
| `failed` | A step failed after exhausting retries (or hit a non-retryable error). |
| `cancelled` | Execution was cancelled before completion *(if cancellation is enabled in MVP)*. |

Step-level (`ExecutionStepLog`) states: `running`, `completed`, `failed`, `skipped`.

---

## 4. Graph Traversal & Execution Flow

1. **Load Immutable Version:** Worker fetches `WorkflowVersion` by `workflowVersionId`.
2. **Initialize Context:**
   - `context.trigger` = sanitized trigger payload.
   - `context.steps` = `{}` (stores sanitized outputs keyed by `nodeId` or node alias).
3. **DAG Traversal:**
   - MVP supports sequential flows and conditional branching (Directed Acyclic Graph).
   - Cycles are rejected at **publish time** during graph validation.
4. **Step Execution Loop:**
   - For each reached node:
     - Write `ExecutionStepLog` (`status: "running"`, `startedAt`).
     - Execute node handler (condition or action).
     - On success: store sanitized output in `context.steps[nodeId]`, update log (`status: "completed"`, `finishedAt`, `durationMs`), emit `execution:step_updated`.
     - Follow outgoing edges (for conditions, only edges matching the evaluated boolean handle).

---

## 5. Retries, Idempotency & Failure Handling

- **Retryable vs. Non-Retryable Errors:**
  - *Retryable:* Network timeouts, 5xx HTTP responses, transient SMTP errors, temporary DB/Redis blips.
  - *Non-Retryable:* Invalid node configuration, SSRF block, 4xx client errors (except `429`), missing required lead fields, decryption failure.
- **Retry Strategy:**
  - BullMQ job-level or step-level exponential backoff (*exact strategy — job-level resume vs. per-step retry — pending review*).
- **Idempotency:**
  - Webhook ingress supports optional `Idempotency-Key` header to prevent duplicate `Execution` creation.
  - `Save Lead` enforces a unique `(workspaceId, idempotencyKey)` index so a retried step does not insert a second lead.
- **Error Sanitization:**
  - Error messages saved to `Execution` and `ExecutionStepLog` must strip credentials, Authorization headers, and internal stack traces before storage or Socket.IO broadcast.

---

## 6. Pending Engine Decisions

- **Job-Level vs. Step-Level Retries:** Whether BullMQ retries the entire job (skipping already-completed steps via `ExecutionStepLog` checkpoints) or retries individual action calls in-process with bounded backoff.
- **Template Interpolation Syntax:** Confirm `{{path.to.field}}` syntax and escaping behavior for JSON/HTML bodies.
- **Execution Timeout:** Maximum wall-clock duration for a single workflow execution.
