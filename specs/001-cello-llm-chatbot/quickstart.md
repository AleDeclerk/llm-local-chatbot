# Quickstart: Local LLM Chatbot

**Branch**: `001-cello-llm-chatbot` | **Date**: 2026-03-22

## Prerequisites

1. **Python 3.11+** installed
2. **Ollama** installed and running at `http://localhost:11434`
3. At least one model pulled: `ollama pull qwen2.5:14b`

## Setup

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python main.py
```

Open `http://localhost:8000` in your browser.

## Project Files

| File | Purpose |
|------|---------|
| `main.py` | FastAPI app, routes, Ollama proxy, SSE streaming |
| `database.py` | SQLite schema, CRUD operations for conversations/messages |
| `static/index.html` | Chat page structure |
| `static/style.css` | Cello-themed visual design |
| `static/script.js` | Frontend logic: fetch, streaming, markdown rendering, UI |
| `requirements.txt` | Python dependencies |
| `chatbot.db` | SQLite database (auto-created on first run) |

## Dependencies

```
fastapi
uvicorn[standard]
aiosqlite
httpx
```

## Key Integration Points

- **Ollama API**: `POST http://localhost:11434/api/chat` (streaming) and `GET http://localhost:11434/api/tags` (model list)
- **Frontend libraries (CDN)**: marked.js (markdown), highlight.js (syntax highlighting), Google Fonts (Playfair Display, Inter)
- **Database**: SQLite file `chatbot.db` in project root, auto-initialized with schema on startup

## Development Notes

- No build step required — vanilla HTML/CSS/JS served as static files
- SQLite database is auto-created with tables on first startup
- Default model is `qwen2.5:14b`, configurable as a constant in `main.py`
- Server runs on `http://localhost:8000` via uvicorn
