<!--
Sync Impact Report
==================
- Version change: 1.0.0 → 2.0.0 (full rewrite for new project)
- Principles modified:
  1. "Layered Separation & Decoupling" (FHIR-specific) → "Simplicity & Flat Architecture"
  2. "Security-First & Graceful Failure" → "Local-First & Zero Config"
  3. "Test-Driven Development (Non-Negotiable)" → "Manual Testing & Rapid Iteration"
- Sections modified:
  - "Code Conventions & Standards" → updated for vanilla JS + Python (no React)
  - "Development Workflow" → updated for flat monolith (no FHIR build order)
- Removed sections:
  - All FHIR-specific references
  - OAuth/secrets management (not applicable)
  - React/frontend framework conventions
- Templates requiring updates:
  - .specify/templates/plan-template.md — ✅ no update needed (Constitution Check is generic)
  - .specify/templates/spec-template.md — ✅ no update needed (user stories structure compatible)
  - .specify/templates/tasks-template.md — ✅ no update needed (phase structure compatible, TDD optional)
- Follow-up TODOs: none
-->

# LLM Local Chatbot Constitution

## Core Principles

### I. Simplicity & Flat Architecture

The system MUST remain as simple as possible for a single-user
local tool. Specifically:

- The project MUST use a flat file structure: no nested `src/`,
  `lib/`, or deep directory hierarchies.
- Backend logic MUST be contained in at most 2 Python files
  (`main.py` for routes/streaming, `database.py` for persistence).
- Frontend MUST be vanilla HTML/CSS/JS with no build step,
  no frameworks, and no package managers. CDN imports are
  acceptable for rendering libraries (marked.js, highlight.js).
- No abstractions, patterns, or layers beyond what is directly
  needed. No repository pattern, no service layer, no dependency
  injection.
- Each file MUST have a single clear responsibility and SHOULD
  NOT exceed 300 lines.

**Rationale**: This is a personal local tool, not a production
service. Complexity slows development and makes maintenance
harder for a single-user project. Every layer added must justify
its existence.

### II. Local-First & Zero Config

The system MUST work out of the box on the local machine with
minimal setup:

- No authentication, no login, no user management.
- No environment variables required. Connection URLs and model
  names MUST be hardcoded constants (easily changeable at the
  top of `main.py`).
- No external services beyond Ollama (which is already running).
- SQLite for persistence — no database server to install or
  configure. The database file MUST be auto-created on first run.
- The entire setup MUST be: `pip install -r requirements.txt`
  then `python main.py`.

**Rationale**: A local chatbot should work immediately. Every
configuration step or external dependency is friction that
defeats the purpose of running a local LLM.

### III. Manual Testing & Rapid Iteration

This project does NOT require automated tests:

- Testing is manual: open the browser, use the chatbot, verify
  behavior visually.
- No test framework, no test files, no CI/CD pipeline.
- Focus on shipping working features quickly over test coverage.
- Code MUST be simple enough that manual verification is
  sufficient — if code is too complex to verify manually,
  simplify the code rather than adding tests.

**Rationale**: Automated testing adds overhead that is not
justified for a single-user local tool with no production
deployment, no team, and no CI pipeline. The user is the
tester.

## Code Conventions & Standards

### Python (backend)

- Type hints on function signatures are recommended but not
  required.
- All HTTP calls to Ollama MUST use `async`/`await` via `httpx`.
- Naming: `snake_case` for variables/functions, `PascalCase` for
  classes, `UPPER_SNAKE_CASE` for constants.
- Configuration constants (Ollama URL, default model, server port)
  MUST be defined at the top of `main.py`.
- Use `logging` module for server logs. `print()` is acceptable
  for startup messages only.

### JavaScript (frontend)

- Vanilla JS only — no frameworks, no TypeScript, no bundlers.
- `camelCase` for variables/functions.
- Use `fetch` API for HTTP requests and SSE streaming.
- DOM manipulation via `document.querySelector` and standard APIs.

### CSS

- Single `style.css` file for all styles.
- CSS custom properties (variables) for the cello theme colors.
- No CSS frameworks or preprocessors.
- Mobile-first responsive design using media queries.

### File Organization

- One file per responsibility (no monolithic files).
- No file SHOULD exceed 300 lines.
- Static frontend files served from `static/` directory.

## Development Workflow

- Build order: database.py → main.py → static files (HTML → CSS → JS).
- Commits MUST be atomic: one commit per completed functionality.
- The app MUST be runnable at every commit — no broken intermediate
  states.

## Governance

- This constitution supersedes all other project practices and
  conventions. In case of conflict, the constitution wins.
- Amendments require:
  1. A written proposal describing the change and rationale.
  2. Update to this document with version bump.
  3. A migration plan if the change affects existing code.
- Version follows semantic versioning:
  - MAJOR: Principle removal or backward-incompatible redefinition.
  - MINOR: New principle/section added or materially expanded.
  - PATCH: Clarifications, typos, non-semantic refinements.
- Compliance review: verify adherence to the three core principles
  before any major change.

**Version**: 2.0.0 | **Ratified**: 2026-03-16 | **Last Amended**: 2026-03-22
