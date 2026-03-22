# API Contracts: Local LLM Chatbot

**Branch**: `001-cello-llm-chatbot` | **Date**: 2026-03-22

## Base URL

`http://localhost:8000`

---

## POST /api/chat

Send a message and receive a streaming LLM response via SSE.

**Request**:
```json
{
  "conversation_id": "uuid-string",
  "message": "User's message text",
  "model": "qwen2.5:14b"
}
```

| Field           | Type   | Required | Description                          |
|-----------------|--------|----------|--------------------------------------|
| conversation_id | string | Yes      | UUID of the conversation             |
| message         | string | Yes      | User message, 1-10,000 chars, non-empty |
| model           | string | No       | Model name. Defaults to configured default |

**Response**: `200 OK`, `Content-Type: text/event-stream`

Each SSE event contains a JSON payload:

```
data: {"content": "Hello"}\n\n
data: {"content": " world"}\n\n
data: {"content": "", "done": true}\n\n
```

| Field   | Type    | Description                            |
|---------|---------|----------------------------------------|
| content | string  | Token fragment from the LLM            |
| done    | boolean | Present and `true` on the final event  |

**Error events**:
```
event: error\ndata: {"error": "LLM service unavailable"}\n\n
```

**Side effects**:
- Saves user message to database before streaming
- Saves complete assistant response to database after stream ends
- Updates conversation `updated_at` timestamp
- Sets conversation title from first user message (first 50 chars) if not yet set

---

## GET /api/conversations

List all conversations, ordered by most recently updated.

**Response**: `200 OK`
```json
[
  {
    "id": "uuid-string",
    "title": "How do I implement...",
    "created_at": "2026-03-22T10:30:00Z",
    "updated_at": "2026-03-22T11:45:00Z"
  }
]
```

Returns an empty array `[]` if no conversations exist.

---

## POST /api/conversations

Create a new empty conversation.

**Request**: No body required.

**Response**: `201 Created`
```json
{
  "id": "uuid-string",
  "title": null,
  "created_at": "2026-03-22T10:30:00Z",
  "updated_at": "2026-03-22T10:30:00Z"
}
```

---

## GET /api/conversations/{id}

Get a conversation with all its messages.

**Path parameter**: `id` — UUID of the conversation.

**Response**: `200 OK`
```json
{
  "id": "uuid-string",
  "title": "How do I implement...",
  "created_at": "2026-03-22T10:30:00Z",
  "updated_at": "2026-03-22T11:45:00Z",
  "messages": [
    {
      "id": 1,
      "role": "user",
      "content": "How do I implement a binary search?",
      "created_at": "2026-03-22T10:30:00Z"
    },
    {
      "id": 2,
      "role": "assistant",
      "content": "Here's how to implement binary search...",
      "created_at": "2026-03-22T10:30:05Z"
    }
  ]
}
```

**Error**: `404 Not Found` if conversation does not exist.

---

## DELETE /api/conversations/{id}

Delete a conversation and all its messages.

**Path parameter**: `id` — UUID of the conversation.

**Response**: `200 OK`
```json
{
  "deleted": true
}
```

**Error**: `404 Not Found` if conversation does not exist.

**Side effect**: Cascading delete of all messages in the conversation.

---

## GET /api/models

List available LLM models from the local runtime.

**Response**: `200 OK`
```json
[
  {
    "name": "qwen2.5:14b",
    "size": "9.0 GB",
    "modified_at": "2026-03-20T08:00:00Z"
  },
  {
    "name": "glm-5:cloud",
    "size": "remote",
    "modified_at": "2026-03-15T12:00:00Z"
  }
]
```

**Error**: If LLM service is unavailable, returns `503 Service Unavailable`:
```json
{
  "error": "LLM service unavailable. Please ensure Ollama is running."
}
```
