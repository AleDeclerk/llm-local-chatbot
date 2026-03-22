import aiosqlite
import uuid
from datetime import datetime, timezone


class Database:
    def __init__(self, db_path: str = "chatbot.db"):
        self.db_path = db_path
        self._db: aiosqlite.Connection | None = None

    async def connect(self):
        self._db = await aiosqlite.connect(self.db_path)
        self._db.row_factory = aiosqlite.Row
        await self._db.execute("PRAGMA journal_mode=WAL")
        await self._db.execute("PRAGMA synchronous=NORMAL")
        await self._db.execute("PRAGMA foreign_keys=ON")
        await self._create_tables()

    async def disconnect(self):
        if self._db:
            await self._db.close()

    async def _create_tables(self):
        await self._db.executescript("""
            CREATE TABLE IF NOT EXISTS conversations (
                id TEXT PRIMARY KEY,
                title TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                conversation_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_conversations_updated
                ON conversations(updated_at DESC);

            CREATE INDEX IF NOT EXISTS idx_messages_conversation
                ON messages(conversation_id);
        """)
        await self._db.commit()

    async def create_conversation(self) -> dict:
        conv_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()
        await self._db.execute(
            "INSERT INTO conversations (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)",
            (conv_id, None, now, now),
        )
        await self._db.commit()
        return {"id": conv_id, "title": None, "created_at": now, "updated_at": now}

    async def get_conversations(self) -> list[dict]:
        cursor = await self._db.execute(
            "SELECT id, title, created_at, updated_at FROM conversations ORDER BY updated_at DESC"
        )
        rows = await cursor.fetchall()
        return [dict(row) for row in rows]

    async def get_conversation_with_messages(self, conv_id: str) -> dict | None:
        cursor = await self._db.execute(
            "SELECT id, title, created_at, updated_at FROM conversations WHERE id = ?",
            (conv_id,),
        )
        conv = await cursor.fetchone()
        if not conv:
            return None

        cursor = await self._db.execute(
            "SELECT id, role, content, created_at FROM messages WHERE conversation_id = ? ORDER BY id ASC",
            (conv_id,),
        )
        messages = await cursor.fetchall()
        result = dict(conv)
        result["messages"] = [dict(m) for m in messages]
        return result

    async def delete_conversation(self, conv_id: str) -> bool:
        cursor = await self._db.execute(
            "DELETE FROM conversations WHERE id = ?", (conv_id,)
        )
        await self._db.commit()
        return cursor.rowcount > 0

    async def add_message(self, conv_id: str, role: str, content: str) -> dict:
        now = datetime.now(timezone.utc).isoformat()
        cursor = await self._db.execute(
            "INSERT INTO messages (conversation_id, role, content, created_at) VALUES (?, ?, ?, ?)",
            (conv_id, role, content, now),
        )
        await self._db.commit()
        return {"id": cursor.lastrowid, "role": role, "content": content, "created_at": now}

    async def update_conversation_title(self, conv_id: str, title: str):
        await self._db.execute(
            "UPDATE conversations SET title = ? WHERE id = ? AND title IS NULL",
            (title, conv_id),
        )
        await self._db.commit()

    async def update_conversation_timestamp(self, conv_id: str):
        now = datetime.now(timezone.utc).isoformat()
        await self._db.execute(
            "UPDATE conversations SET updated_at = ? WHERE id = ?",
            (now, conv_id),
        )
        await self._db.commit()

    async def get_messages(self, conv_id: str) -> list[dict]:
        cursor = await self._db.execute(
            "SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY id ASC",
            (conv_id,),
        )
        rows = await cursor.fetchall()
        return [dict(row) for row in rows]
