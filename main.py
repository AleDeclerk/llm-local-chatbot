import json
import logging
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from database import Database

# Configuration constants
OLLAMA_URL = "http://localhost:11434"
DEFAULT_MODEL = "qwen2.5:14b"

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

db = Database()


@asynccontextmanager
async def lifespan(app: FastAPI):
    await db.connect()
    logger.info("Database connected")
    yield
    await db.disconnect()
    logger.info("Database disconnected")


app = FastAPI(lifespan=lifespan)


class ChatRequest(BaseModel):
    conversation_id: str
    message: str
    model: str | None = None


# --- Chat endpoint ---

@app.post("/api/chat")
async def chat(request: ChatRequest):
    model = request.model or DEFAULT_MODEL

    # Save user message
    await db.add_message(request.conversation_id, "user", request.message)

    # Auto-set title from first message
    title = request.message[:50]
    await db.update_conversation_title(request.conversation_id, title)

    # Get full conversation history
    history = await db.get_messages(request.conversation_id)
    ollama_messages = [{"role": m["role"], "content": m["content"]} for m in history]

    async def event_generator():
        full_response = ""
        try:
            async with httpx.AsyncClient(
                timeout=httpx.Timeout(connect=5.0, read=120.0, write=5.0, pool=5.0)
            ) as client:
                async with client.stream(
                    "POST",
                    f"{OLLAMA_URL}/api/chat",
                    json={"model": model, "messages": ollama_messages, "stream": True},
                ) as response:
                    response.raise_for_status()
                    async for line in response.aiter_lines():
                        if not line:
                            continue
                        chunk = json.loads(line)
                        token = chunk.get("message", {}).get("content", "")
                        full_response += token
                        yield f"data: {json.dumps({'content': token})}\n\n"
                        if chunk.get("done"):
                            break
        except httpx.ConnectError:
            yield f"event: error\ndata: {json.dumps({'error': 'No se pudo conectar con Ollama. Asegurate de que esté corriendo en localhost:11434.'})}\n\n"
            return
        except httpx.HTTPStatusError as e:
            yield f"event: error\ndata: {json.dumps({'error': f'Error de Ollama: {e.response.status_code}'})}\n\n"
            return
        except Exception as e:
            yield f"event: error\ndata: {json.dumps({'error': str(e)})}\n\n"
            return

        # Save assistant response
        if full_response:
            await db.add_message(request.conversation_id, "assistant", full_response)
        await db.update_conversation_timestamp(request.conversation_id)
        yield f"data: {json.dumps({'done': True})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive", "X-Accel-Buffering": "no"},
    )


# --- Conversation endpoints ---

@app.get("/api/conversations")
async def list_conversations():
    return await db.get_conversations()


@app.post("/api/conversations", status_code=201)
async def create_conversation():
    return await db.create_conversation()


@app.get("/api/conversations/{conv_id}")
async def get_conversation(conv_id: str):
    result = await db.get_conversation_with_messages(conv_id)
    if not result:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return result


@app.delete("/api/conversations/{conv_id}")
async def delete_conversation(conv_id: str):
    deleted = await db.delete_conversation(conv_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"deleted": True}


# --- Models endpoint ---

@app.get("/api/models")
async def list_models():
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(f"{OLLAMA_URL}/api/tags")
            response.raise_for_status()
            data = response.json()
            models = []
            for m in data.get("models", []):
                size_gb = m.get("size", 0) / (1024**3)
                models.append({
                    "name": m.get("name", ""),
                    "size": f"{size_gb:.1f} GB",
                    "modified_at": m.get("modified_at", ""),
                })
            return models
    except httpx.ConnectError:
        raise HTTPException(
            status_code=503,
            detail="LLM service unavailable. Please ensure Ollama is running.",
        )


# --- Static files ---

app.mount("/static", StaticFiles(directory="static"), name="static")


@app.get("/")
async def root():
    return FileResponse("static/index.html")


if __name__ == "__main__":
    import uvicorn
    print("Starting chatbot server at http://localhost:8000")
    uvicorn.run(app, host="0.0.0.0", port=8000)
