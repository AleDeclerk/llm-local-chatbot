# Data Model: Local LLM Chatbot

**Branch**: `001-cello-llm-chatbot` | **Date**: 2026-03-22

## Entities

### Conversation

Represents a distinct chat thread.

| Field      | Type      | Constraints                        |
|------------|-----------|------------------------------------|
| id         | TEXT (UUID) | Primary key, generated at creation |
| title      | TEXT      | Auto-generated from first message (first 50 chars), nullable until first message |
| created_at | TIMESTAMP | Set at creation, immutable         |
| updated_at | TIMESTAMP | Updated on each new message        |

**State transitions**: Created (no messages) → Active (has messages with title) → Deleted (hard delete, cascade to messages)

**Ordering**: Listed by `updated_at` descending (most recently active first)

### Message

A single exchange within a conversation.

| Field           | Type    | Constraints                                        |
|-----------------|---------|----------------------------------------------------|
| id              | INTEGER | Primary key, auto-increment                        |
| conversation_id | TEXT    | Foreign key → Conversation.id, NOT NULL, ON DELETE CASCADE |
| role            | TEXT    | One of: "user", "assistant". NOT NULL               |
| content         | TEXT    | Message text, NOT NULL, max 10,000 chars for user messages |
| created_at      | TIMESTAMP | Set at creation, immutable                        |

**Ordering**: Listed by `id` ascending (chronological within conversation)

## Relationships

```
Conversation 1 ──── * Message
  (id)                (conversation_id)
```

- One conversation has zero or more messages
- Each message belongs to exactly one conversation
- Deleting a conversation cascades to all its messages

## Validation Rules

- **Conversation.title**: If null (new conversation with no messages), displayed as "New Conversation" in the sidebar. Set to first 50 characters of the first user message content.
- **Message.role**: Must be exactly "user" or "assistant". No "system" role stored (system prompts, if any, are injected at request time, not persisted).
- **Message.content**: Must not be empty or whitespace-only for user messages. Assistant messages may be empty if the LLM returns nothing (edge case).
- **Message ordering**: Messages within a conversation are always returned in `id` ascending order, which matches chronological order due to auto-increment.

## Indexes

- `conversations`: Primary key on `id`. Index on `updated_at` for sidebar ordering.
- `messages`: Primary key on `id`. Index on `conversation_id` for fetching conversation history.
