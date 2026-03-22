# Research: Local LLM Chatbot with Cello-Themed UI

**Branch**: `001-cello-llm-chatbot` | **Date**: 2026-03-22

## Decision 1: Streaming Architecture (Ollama → Backend → Frontend)

**Decision**: Use Ollama NDJSON streaming → FastAPI `StreamingResponse` with SSE format → `fetch()` + `ReadableStream` reader on the client.

**Rationale**: Ollama streams NDJSON (one JSON object per line, `done: true` signals end). FastAPI's `StreamingResponse` with `media_type="text/event-stream"` forwards tokens as SSE events. The browser `EventSource` API only supports GET, so we use `fetch()` with a stream reader for POST requests (needed to send message history in the body).

**Alternatives considered**:
- WebSockets: More complex setup for a request-response pattern. SSE is simpler and sufficient for unidirectional streaming.
- EventSource API: Cannot send POST body. Would require a two-step flow (POST to start, GET to stream), adding unnecessary complexity.

## Decision 2: Markdown Rendering

**Decision**: Use **marked.js** (v15.x) for client-side markdown rendering with `gfm: true` and `breaks: true`.

**Rationale**: Smallest footprint (~7 KB gzip), fastest parsing, native `highlight` callback for syntax highlighting integration, no dependencies, works perfectly in vanilla JS. Re-parsing the full accumulated text on each streaming token takes < 1ms.

**Alternatives considered**:
- markdown-it: Richer plugin ecosystem (~12 KB) but unnecessary for this use case. Marked.js covers GFM which is sufficient.
- Server-side rendering: Adds latency and complexity. Client-side is simpler for streaming.

## Decision 3: Syntax Highlighting

**Decision**: Use **highlight.js** (v11.x) with the `/lib/common.min.js` bundle (~40 KB gzip).

**Rationale**: Auto-detection of languages when not specified (critical for LLM output that may omit language tags), seamless integration with marked.js via `highlight` callback, 90+ themes including dark themes that complement the cello aesthetic, no build step needed.

**Alternatives considered**:
- Prism.js: Smaller core but no auto-detection. Requires explicit language specification which LLMs don't always provide.

## Decision 4: Database Pattern

**Decision**: Single long-lived aiosqlite connection with WAL mode, initialized at app startup via FastAPI lifespan.

**Rationale**: For a single-user local app, connection pooling is unnecessary overhead. A single connection with WAL mode handles concurrent reads during streaming writes. PRAGMAs: `journal_mode=WAL`, `synchronous=NORMAL`, `foreign_keys=ON`.

**Alternatives considered**:
- Connection-per-request: Overhead of opening/closing connections on every request. Unnecessary for single user.
- Connection pool (e.g., databases library): Overengineered for single-user SQLite.

## Decision 5: Frontend Libraries

**Decision**: Vanilla HTML/CSS/JS with CDN-loaded libraries: marked.js, highlight.js, Google Fonts (Playfair Display, Inter).

**Rationale**: Per project requirements, no CSS or JS frameworks. CDN-loaded libraries keep the project simple with zero build steps. The three static files (index.html, style.css, script.js) are served by FastAPI's StaticFiles mount.

**Alternatives considered**:
- React/Vue: Explicitly excluded by project requirements (vanilla JS).
- Self-hosted libraries: Unnecessary complexity for a local-only app with internet access for CDN.

## Decision 6: Copy-to-Clipboard for Code Blocks

**Decision**: Inject a "Copy" button into each rendered `<pre><code>` block via JavaScript after markdown rendering. Use the `navigator.clipboard.writeText()` API.

**Rationale**: Modern browsers all support the Clipboard API. The button can be positioned absolutely within the code block container. Visual feedback ("Copied!") confirms the action.

**Alternatives considered**:
- document.execCommand('copy'): Deprecated. Clipboard API is the modern standard.

## Decision 7: Conversation Title Generation

**Decision**: Truncate the first user message to the first 50 characters as the conversation title. No LLM-based summarization.

**Rationale**: Simple, instant, predictable. Calling the LLM to generate a title adds latency and complexity for minimal benefit in a personal tool. The user can see the full first message by opening the conversation.

**Alternatives considered**:
- LLM-generated summary title: Adds a second LLM call, latency, and potential failures. Overkill for single-user local tool.

## Decision 8: Ollama Model Listing

**Decision**: Use `GET http://localhost:11434/api/tags` to fetch available models for the model selector.

**Rationale**: This is the standard Ollama API endpoint for listing installed models. Returns model names, sizes, and modification dates. Called once when the selector is opened.

**Alternatives considered**:
- Hardcoding models: Brittle, doesn't adapt to installed models.
