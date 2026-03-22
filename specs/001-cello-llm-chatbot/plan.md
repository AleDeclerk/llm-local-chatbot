# Implementation Plan: Local LLM Chatbot with Cello-Themed UI

**Branch**: `001-cello-llm-chatbot` | **Date**: 2026-03-22 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-cello-llm-chatbot/spec.md`

## Summary

Build a local web chatbot that proxies messages to Ollama's LLM API with streaming responses, persists conversation history in SQLite, and presents a premium cello/classical music-themed interface. The backend is a Python FastAPI server that handles SSE streaming and CRUD operations. The frontend is vanilla HTML/CSS/JS with CDN-loaded marked.js and highlight.js for rich markdown and code rendering.

## Technical Context

**Language/Version**: Python 3.11+
**Primary Dependencies**: FastAPI >= 0.115, uvicorn[standard], httpx >= 0.27, aiosqlite >= 0.20
**Frontend Libraries (CDN)**: marked.js v15.x, highlight.js v11.x, Google Fonts (Playfair Display, Inter)
**Storage**: SQLite via aiosqlite (single file: `chatbot.db`, WAL mode)
**Testing**: Manual testing (single-user local tool, no automated test suite required)
**Target Platform**: Local web app, macOS, modern browsers (Chrome/Firefox/Safari/Edge)
**Project Type**: Web application (monolith — backend + frontend in one project)
**Performance Goals**: First streaming token within 5 seconds, conversation operations < 2 seconds
**Constraints**: Local-only, single user, no auth, no build step, no external services beyond Ollama
**Scale/Scope**: Single user, ~100s of conversations, ~1000s of messages

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Validated against LLM Local Chatbot Constitution v2.0.0:

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Simplicity & Flat Architecture | PASS | 2 Python files (main.py, database.py), vanilla HTML/CSS/JS, flat structure, no abstractions. Each file < 300 lines. |
| II. Local-First & Zero Config | PASS | No auth, hardcoded constants in main.py, SQLite auto-created, setup is pip install + python main.py. |
| III. Manual Testing & Rapid Iteration | PASS | No test framework or test files. Manual browser testing only. |

No violations requiring justification.

## Project Structure

### Documentation (this feature)

```text
specs/001-cello-llm-chatbot/
├── plan.md              # This file
├── spec.md              # Feature specification
├── research.md          # Phase 0: technology decisions
├── data-model.md        # Phase 1: entity model
├── quickstart.md        # Phase 1: setup guide
├── contracts/
│   └── api.md           # Phase 1: API endpoint contracts
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (via /speckit.tasks)
```

### Source Code (repository root)

```text
chatbot-local/
├── CLAUDE.md            # Project documentation
├── requirements.txt     # Python dependencies
├── main.py              # FastAPI app: routes, Ollama proxy, SSE streaming
├── database.py          # SQLite schema, CRUD for conversations and messages
├── static/
│   ├── index.html       # Chat page structure, CDN imports
│   ├── style.css        # Cello-themed visual design (colors, typography, layout)
│   └── script.js        # Frontend logic: streaming, markdown, UI interactions
└── chatbot.db           # SQLite database (auto-created at runtime)
```

**Structure Decision**: Flat monolith — all backend code in 2 Python files (`main.py`, `database.py`), all frontend in 3 static files. No `src/`, `tests/`, or subdirectory nesting. This matches CLAUDE.md requirements and the project's simplicity. FastAPI serves static files from `static/` and exposes API routes at `/api/*`.

## Complexity Tracking

No constitution violations to justify. The project is intentionally minimal.
