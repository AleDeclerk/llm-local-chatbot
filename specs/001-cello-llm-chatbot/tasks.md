# Tasks: Local LLM Chatbot with Cello-Themed UI

**Input**: Design documents from `/specs/001-cello-llm-chatbot/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md, quickstart.md

**Tests**: Not required — manual testing per plan.md (single-user local tool).

**Organization**: Tasks grouped by user story. Each story is independently testable.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3, US4)
- All file paths are relative to repository root

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization — create files and install dependencies

- [ ] T001 Create project structure: `mkdir -p static` and create `requirements.txt` with fastapi, uvicorn[standard], aiosqlite, httpx

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database layer and FastAPI app skeleton that ALL user stories depend on

**CRITICAL**: No user story work can begin until this phase is complete

- [ ] T002 [P] Implement database module in `database.py`: Database class with async connect/disconnect, WAL mode PRAGMAs (journal_mode=WAL, synchronous=NORMAL, foreign_keys=ON), schema creation (conversations table: id TEXT PK, title TEXT, created_at TIMESTAMP, updated_at TIMESTAMP; messages table: id INTEGER PK AUTOINCREMENT, conversation_id TEXT FK with CASCADE, role TEXT, content TEXT, created_at TIMESTAMP; indexes on conversations.updated_at and messages.conversation_id), and CRUD methods: create_conversation, get_conversations (ordered by updated_at DESC), get_conversation_with_messages, delete_conversation, add_message, update_conversation_title, update_conversation_timestamp
- [ ] T003 [P] Create FastAPI app skeleton in `main.py`: FastAPI app with lifespan (init/close database), StaticFiles mount for `/static`, root route serving `static/index.html`, default model constant `DEFAULT_MODEL = "qwen2.5:14b"`, Ollama base URL constant `OLLAMA_URL = "http://localhost:11434"`

**Checkpoint**: Server starts, database auto-creates on first run, static files served

---

## Phase 3: User Story 1 — Send a Message and Receive a Streaming Response (Priority: P1) MVP

**Goal**: User types a message, gets a real-time streaming response from the LLM with markdown rendering and syntax-highlighted code blocks

**Independent Test**: Open http://localhost:8000, type a message, verify response streams word-by-word with markdown formatting and code highlighting

### Implementation for User Story 1

- [ ] T004 [US1] Implement POST `/api/chat` endpoint in `main.py`: accept JSON body (conversation_id, message, optional model), save user message to DB via database.py, stream response from Ollama `/api/chat` using httpx async streaming (aiter_lines, parse NDJSON, check done flag), forward tokens as SSE events (`data: {"content": "..."}\n\n`), send final `data: {"done": true}\n\n`, accumulate full response and save assistant message to DB after stream completes, send SSE error event if Ollama unavailable or returns error, set read timeout to 120s for slow models
- [ ] T005 [P] [US1] Create HTML structure in `static/index.html`: page layout with sidebar placeholder (empty for now) and main chat area, chat messages container div, message input textarea with send button, typing indicator element (hidden by default), CDN imports for marked.js (v15.x), highlight.js (v11.x, common bundle + github-dark theme CSS), Google Fonts (Playfair Display, Inter)
- [ ] T006 [P] [US1] Implement basic functional CSS in `static/style.css`: layout with sidebar + main chat area (CSS Grid or Flexbox), chat message bubbles (user vs assistant with different alignment/colors), message input area fixed at bottom, typing indicator styling (pulsing dots animation), auto-scroll behavior, code block styling (position relative for copy button, overflow-x auto), copy button positioning (absolute top-right of code block), basic responsive layout, minimal clean styling (theme comes in US3)
- [ ] T007 [US1] Implement frontend chat logic in `static/script.js`: sendMessage() — POST to /api/chat with fetch, read SSE stream via ReadableStream reader, parse SSE data lines, accumulate tokens and re-render markdown on each token via marked.parse(), configure marked.js with highlight.js integration (highlight callback with hljs.highlight and hljs.highlightAuto fallback, gfm: true, breaks: true), after markdown render inject copy-to-clipboard buttons on all pre>code blocks using navigator.clipboard.writeText(), show/hide typing indicator during streaming, auto-scroll chat container during streaming, disable send button while streaming (prevent concurrent sends), disable send button when input is empty (FR-019), display user-friendly error message if fetch fails or SSE error event received, handle Enter to send / Shift+Enter for newline

**Checkpoint**: Core chat loop works — type a message, see streaming response with markdown and syntax highlighting. This is the MVP.

---

## Phase 4: User Story 2 — Manage Conversations (Priority: P2)

**Goal**: Create, list, switch, and delete conversations with persistent history. LLM receives full conversation context.

**Independent Test**: Create multiple conversations, switch between them, verify history persists after browser reload, verify LLM is aware of prior messages when continuing a conversation

### Implementation for User Story 2

- [ ] T008 [US2] Add conversation CRUD endpoints to `main.py`: GET `/api/conversations` (list all, ordered by updated_at DESC), POST `/api/conversations` (create new, return 201 with new conversation JSON), GET `/api/conversations/{id}` (return conversation with messages array, 404 if not found), DELETE `/api/conversations/{id}` (delete with cascade, 404 if not found)
- [ ] T009 [US2] Update POST `/api/chat` in `main.py` to send full conversation history: before streaming, fetch all previous messages for the conversation_id from DB, build messages array (all prior messages + new user message) in Ollama format [{role, content}], send full array to Ollama /api/chat, auto-set conversation title (first 50 chars of first user message) if title is null, update conversation updated_at after response completes
- [ ] T010 [US2] Add sidebar HTML to `static/index.html`: sidebar container with "New Conversation" button at top, scrollable conversation list area, each conversation item shows title (or "New Conversation" if null) and can be clicked to load, delete button (icon) on each conversation item
- [ ] T011 [US2] Add sidebar CSS to `static/style.css`: sidebar fixed width on desktop, conversation list items with hover states, active conversation highlight, "New Conversation" button styling, delete button styling (visible on hover), scrollable overflow for long lists
- [ ] T012 [US2] Implement conversation management JS in `static/script.js`: loadConversations() — GET /api/conversations, render in sidebar, createConversation() — POST /api/conversations, add to sidebar and select it, loadConversation(id) — GET /api/conversations/{id}, render all messages in chat area with markdown, deleteConversation(id) — DELETE /api/conversations/{id}, remove from sidebar and clear chat if active, track currentConversationId state, on page load call loadConversations() and show welcome screen (or last conversation), update sidebar title after first message in a conversation, handle conversation switching while streaming (abort current stream cleanly)

**Checkpoint**: Full conversation management works. History persists across reloads. LLM has full context.

---

## Phase 5: User Story 3 — Premium Cello-Themed Interface (Priority: P3)

**Goal**: Transform the functional interface into a premium, visually distinctive cello/classical music-themed experience

**Independent Test**: Open the app — cello theme is immediately recognizable. Welcome screen shows cello imagery and quote. Responsive on mobile and desktop. Animations are smooth.

**NOTE**: Use the `/frontend-design` skill for this phase per CLAUDE.md instructions.

### Implementation for User Story 3

- [ ] T013 [US3] Apply cello color palette and typography in `static/style.css`: dark concert-hall background (near-black/very dark gray), warm wood tones for sidebar (amber, caramelo, caoba), gold accent color for interactive elements and highlights (like cello strings), text in cream/soft white, heading font: Playfair Display (serif) from Google Fonts, body/chat font: Inter from Google Fonts, update message bubbles with subtle shadows and warm border tones
- [ ] T014 [US3] Implement welcome screen in `static/index.html` and `static/style.css`: hero section visible when no conversation is active, cello hero image with dramatic lighting (from Unsplash, direct URL), elegant welcome text with Playfair Display, rotating or static inspiring quote about music/cello (e.g., quotes from Pablo Casals, Yo-Yo Ma), hide welcome screen when a conversation is active, show welcome screen when last conversation is deleted
- [ ] T015 [US3] Add cellist images and decorative elements: famous cellist photos in sidebar or welcome screen (Yo-Yo Ma, Jacqueline du Pré, Mischa Maisky, Pablo Casals, Sheku Kanneh-Mason) sourced from Unsplash or freely available URLs, subtle musical icons (bass clef, notes, cello silhouette) as CSS pseudo-elements or inline SVGs, sidebar background texture evoking wood grain
- [ ] T016 [US3] Add animations and hover effects in `static/style.css`: smooth transitions on sidebar conversation items (hover, active states), elegant button hover effects (gold glow or subtle lift), fade-in animation for new messages, smooth sidebar open/close on mobile, transition on welcome screen hide/show, all animations using CSS transitions (200-300ms ease)
- [ ] T017 [US3] Implement responsive design in `static/style.css`: mobile breakpoint (< 768px): collapsible sidebar with hamburger toggle, full-width chat area, tablet and desktop: sidebar visible, adjust proportions, ultra-wide (> 1920px): max-width container to prevent excessive stretching, touch-friendly tap targets on mobile (min 44px), input area adapts to screen width

**Checkpoint**: The app looks and feels premium with a distinctive cello theme. Responsive across devices.

---

## Phase 6: User Story 4 — Select an LLM Model (Priority: P3)

**Goal**: User can see the active model and switch between available locally installed models

**Independent Test**: Open model selector, see list of installed models, switch model, send message and verify response comes from the new model

### Implementation for User Story 4

- [ ] T018 [US4] Add GET `/api/models` endpoint to `main.py`: proxy GET request to Ollama `http://localhost:11434/api/tags`, parse response and return array of {name, size, modified_at}, return 503 with user-friendly error if Ollama unavailable
- [ ] T019 [US4] Add model selector UI: display current model name in header/toolbar area of `static/index.html`, dropdown or modal triggered by clicking model name, fetch model list from GET /api/models on open, highlight currently selected model, on selection update active model in JS state and close selector, pass selected model in POST /api/chat requests, style model selector to match cello theme in `static/style.css`, implement model selector logic in `static/script.js`

**Checkpoint**: Model selection works. User can switch models and see responses from the selected model.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Edge cases, error handling, and final refinements

- [ ] T020 Handle edge cases in `static/script.js` and `main.py`: handle conversation switch during active stream (abort fetch, clean up UI state), validate message length (max 10,000 chars, show warning), handle Ollama context limit errors (detect error in stream, show "start a new conversation" message), handle very long conversations gracefully (smooth scrolling with 100+ messages)
- [ ] T021 Error handling polish in `static/script.js`: Ollama service unavailable — show friendly message with guidance ("Please ensure Ollama is running on localhost:11434"), network errors — show retry suggestion, stream interruption — clean up typing indicator and show partial response, 404 on conversation load — remove from sidebar and show error
- [ ] T022 Run quickstart.md validation: verify `pip install -r requirements.txt && python main.py` starts successfully, verify http://localhost:8000 loads the chat interface, verify a message can be sent and streamed

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 — BLOCKS all user stories
- **US1 (Phase 3)**: Depends on Phase 2 — MVP, must complete first
- **US2 (Phase 4)**: Depends on Phase 2. Modifies files from US1 (main.py, index.html, style.css, script.js) so should run after US1
- **US3 (Phase 5)**: Depends on Phase 2. Modifies style.css and index.html from US1/US2, so should run after US2
- **US4 (Phase 6)**: Depends on Phase 2. Adds to main.py and frontend files. Can run after US1, but best after US3 (for theme consistency)
- **Polish (Phase 7)**: Depends on all user stories being complete

### User Story Dependencies

- **US1 (P1)**: After Foundational. No dependencies on other stories. **This is the MVP.**
- **US2 (P2)**: After Foundational. Extends US1 files (adds sidebar, conversation switching). Should follow US1.
- **US3 (P3)**: After Foundational. Themes the existing UI. Should follow US2 (so all UI elements exist to theme).
- **US4 (P3)**: After Foundational. Adds model selector. Should follow US3 (for consistent theming).

### Within Each User Story

- Backend endpoints before frontend consumption
- HTML structure before CSS styling before JS logic
- Core implementation before integration and polish

### Parallel Opportunities

- T002 and T003 (database.py and main.py skeleton) can be written in parallel [P] since they're separate files
- T005 and T006 (index.html and style.css) can be written in parallel [P] within US1
- T013-T017 (US3 theme tasks) touch different aspects of style.css but are logically sequential
- US3 and US4 could theoretically run in parallel (different concerns) but share files, so sequential is safer

---

## Parallel Example: Phase 2 (Foundational)

```bash
# These two tasks can run in parallel (different files):
Task T002: "Implement database module in database.py"
Task T003: "Create FastAPI app skeleton in main.py"
```

## Parallel Example: User Story 1

```bash
# After T004 (backend endpoint), these can run in parallel:
Task T005: "Create HTML structure in static/index.html"
Task T006: "Implement basic functional CSS in static/style.css"
# Then T007 (JS logic) depends on both HTML and CSS being in place
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001)
2. Complete Phase 2: Foundational (T002-T003)
3. Complete Phase 3: User Story 1 (T004-T007)
4. **STOP and VALIDATE**: Open browser, send a message, verify streaming works
5. This is a fully functional chatbot — deploy/demo ready

### Incremental Delivery

1. Setup + Foundational (T001-T003) → Server starts, serves static page
2. Add US1 (T004-T007) → Streaming chat works → **MVP!**
3. Add US2 (T008-T012) → Conversation management → Persistent, multi-conversation chatbot
4. Add US3 (T013-T017) → Cello theme → Premium look and feel
5. Add US4 (T018-T019) → Model selection → Power user flexibility
6. Polish (T020-T022) → Edge cases and error handling → Production quality

Each increment adds value without breaking previous stories.

---

## Notes

- No test tasks included — manual testing per plan.md
- US3 (cello theme) should use the `/frontend-design` skill per CLAUDE.md
- All files are at the repository root or in `static/` — flat monolith structure
- Total: 22 tasks across 7 phases
- Commit after each task or logical group
