# Contributing to FlowForge

Thank you for contributing to **FlowForge**! Please follow these conventions to keep the codebase clean, predictable, and reviewable.

---

## 1. Branch Naming Conventions

Create feature or fix branches from `main` using lowercase kebab-case:

- `feat/<short-description>` — New feature or milestone work (e.g., `feat/webhook-trigger`, `feat/workspace-rbac`)
- `fix/<short-description>` — Bug fix (e.g., `fix/duplicate-lead-creation`)
- `docs/<short-description>` — Documentation updates (e.g., `docs/workflow-engine-design`)
- `chore/<short-description>` — Tooling, config, or maintenance (e.g., `chore/eslint-setup`)
- `test/<short-description>` — Adding or improving tests (e.g., `test/ssrf-protection`)

---

## 2. Commit Message Conventions

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>[optional scope]: <imperative summary>
```

Common types:
- `feat`: A new feature
- `fix`: A bug fix
- `docs`: Documentation-only changes
- `chore`: Tooling, dependencies, or configuration
- `refactor`: Code change that neither fixes a bug nor adds a feature
- `test`: Adding or updating tests

Examples:
- `feat: add webhook trigger`
- `fix: prevent duplicate lead creation`
- `docs: update workflow engine design`
- `chore: configure project tooling`

---

## 3. Development Workflow

1. Review `AGENTS.md` and the relevant files in `docs/` for the active milestone.
2. Create a dedicated branch from `main`.
3. Keep changes scoped to the approved milestone—do not bundle unrelated refactors or future features.
4. Ensure code adheres to `.editorconfig` (UTF-8, LF line endings, 2-space indentation).
5. Run linters and tests before opening a pull request.

---

## 4. Testing Expectations

- All backend business logic, API endpoints, RBAC rules, and security controls (such as workspace isolation and SSRF protection) must be covered by **Jest + Supertest** tests.
- Bug fixes should include a regression test that fails without the fix and passes with it.
- Do not skip or weaken existing tests to make a suite pass.

---

## 5. Pull Request Expectations

Every PR should include:
- A clear summary of **what changed** and **why**.
- Reference to the active milestone.
- Confirmation that tests and linting pass locally.
- Notes on any new environment variables (documented in `.env.example`, never committed with real secrets) or known limitations.
