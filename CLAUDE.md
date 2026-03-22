# LLM Local Chatbot

## Descripcion del proyecto

Chatbot web local que usa Ollama como backend de LLM. Interfaz web simple sin autenticacion, con memoria de conversaciones persistente.

## Infraestructura existente

- **Ollama** ya esta corriendo en `http://localhost:11434`
- **Modelos disponibles**:
  - `qwen2.5:14b` (~9GB) - modelo de chat principal, muy bueno en español
  - `qwen3-coder:30b` (30.5B params) - modelo de coding, NO usar para este proyecto
  - `glm-5:cloud` - modelo remoto via ollama.com
- **Modelo por defecto**: `qwen2.5:14b`
- **Endpoint de chat de Ollama**: `POST http://localhost:11434/api/chat`

## Stack tecnologico

| Capa | Tecnologia | Justificacion |
|------|-----------|---------------|
| Backend | Python 3.11+ con FastAPI | Async, simple, excelente para proxy a Ollama API |
| Frontend | HTML + CSS + JavaScript vanilla | No se necesita framework para un chat simple |
| Base de datos | SQLite via aiosqlite | Persistencia de conversaciones sin dependencias externas |
| LLM Runtime | Ollama (ya instalado y corriendo) | Ya esta configurado en la maquina |
| HTTP Client | httpx (async) | Para comunicacion async con Ollama API |

## Arquitectura

```
┌─────────────────┐     ┌──────────────┐     ┌─────────────┐
│   Frontend Web  │────▶│  FastAPI      │────▶│   Ollama    │
│   (HTML/JS)     │◀────│  Backend     │◀────│   API       │
└─────────────────┘     │              │     └─────────────┘
                        │  ┌────────┐  │
                        │  │SQLite  │  │
                        │  │(memory)│  │
                        │  └────────┘  │
                        └──────────────┘
```

### Flujo de datos
1. Usuario escribe mensaje en el frontend
2. Frontend envia POST a `/api/chat` del backend con `conversation_id` y `message`
3. Backend recupera historial de la conversacion desde SQLite
4. Backend envia historial completo + nuevo mensaje a Ollama `/api/chat`
5. Ollama responde con streaming (SSE)
6. Backend hace stream de la respuesta al frontend y guarda en SQLite
7. Frontend renderiza la respuesta en tiempo real

## Estructura de archivos esperada

```
chatbot-local/
├── CLAUDE.md
├── requirements.txt
├── main.py              # FastAPI app, rutas, logica principal
├── database.py          # Modelo SQLite, CRUD de conversaciones y mensajes
├── static/
│   ├── index.html       # Pagina principal del chat
│   ├── style.css        # Estilos del chat
│   └── script.js        # Logica del frontend (fetch, SSE, render)
└── chatbot.db           # SQLite (se crea automaticamente)
```

## Funcionalidades requeridas

### Core
- Chat con el modelo LLM local via Ollama
- Streaming de respuestas (Server-Sent Events)
- Memoria de conversacion: el modelo recibe el historial completo de la conversacion actual
- Persistencia en SQLite: las conversaciones sobreviven reinicios del servidor

### Gestion de conversaciones
- Crear nueva conversacion
- Listar conversaciones anteriores
- Cargar y continuar una conversacion existente
- Cada conversacion tiene titulo auto-generado (del primer mensaje)

### Interfaz web
- Sin login ni autenticacion
- Chat estilo burbuja (usuario vs asistente)
- Sidebar con lista de conversaciones
- Boton "Nueva conversacion"
- Indicador de "escribiendo..." durante streaming
- Auto-scroll al nuevo contenido
- Soporte basico de markdown en respuestas
- **IMPORTANTE**: Usar el skill `/frontend-design` para disenar la interfaz

### Tematica y diseno visual: CELLO
La interfaz debe tener una estetica elegante e inspirada en el mundo del cello y la musica clasica.

#### Paleta de colores
- Tonos calidos de madera (ambar, caramelo, caoba, roble oscuro)
- Acentos dorados (como las cuerdas)
- Fondos oscuros elegantes (negro o gris muy oscuro, como un escenario de concierto)
- Textos en crema o blanco suave

#### Elementos visuales
- Sidebar con fondo que evoque madera de cello
- Imagenes de fondo sutiles de cellos o salas de concierto (usar Unsplash con URLs directas)
- Fotos de cellistas famosos como decoracion en el sidebar o pantalla de bienvenida:
  - Yo-Yo Ma
  - Jacqueline du Pre
  - Mischa Maisky
  - Pablo Casals
  - Sheku Kanneh-Mason
- Tipografia serif elegante para titulos (Google Fonts: Playfair Display o similar)
- Tipografia legible para el chat (Inter, Source Sans, o system fonts)
- Burbujas de chat con bordes suaves y sombras sutiles
- Iconos musicales sutiles (clave de fa, notas, silueta de cello)

#### Pantalla de bienvenida (cuando no hay conversacion activa)
- Imagen hero de un cello con iluminacion dramatica
- Texto de bienvenida elegante
- Citas celebres sobre musica o el cello

#### Detalles de refinamiento
- Transiciones suaves y animaciones elegantes
- Hover effects sofisticados
- El diseno debe sentirse como una app premium, no un proyecto de tutorial
- Responsive: debe verse bien en desktop y mobile

## Endpoints API

| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/` | Sirve el frontend (static files) |
| POST | `/api/chat` | Envia mensaje, recibe respuesta en streaming (SSE) |
| GET | `/api/conversations` | Lista todas las conversaciones |
| GET | `/api/conversations/{id}` | Obtiene mensajes de una conversacion |
| DELETE | `/api/conversations/{id}` | Elimina una conversacion |
| POST | `/api/conversations` | Crea nueva conversacion |

## Modelo de datos SQLite

### Tabla: conversations
- `id` TEXT PRIMARY KEY (uuid)
- `title` TEXT
- `created_at` TIMESTAMP
- `updated_at` TIMESTAMP

### Tabla: messages
- `id` INTEGER PRIMARY KEY AUTOINCREMENT
- `conversation_id` TEXT FOREIGN KEY
- `role` TEXT (user/assistant/system)
- `content` TEXT
- `created_at` TIMESTAMP

## Configuracion

- El servidor FastAPI corre en `http://localhost:8000`
- Ollama corre en `http://localhost:11434`
- No se necesitan variables de entorno, todo hardcodeado para uso local
- El modelo se puede cambiar facilmente en una constante al inicio de `main.py`

## Comandos para correr el proyecto

```bash
pip install -r requirements.txt
python main.py
# Abrir http://localhost:8000 en el navegador
```

## Dependencias (requirements.txt)

```
fastapi
uvicorn[standard]
aiosqlite
httpx
```

## Notas de implementacion

- Usar `StreamingResponse` de FastAPI para SSE
- El frontend debe parsear SSE con `EventSource` o `fetch` con reader
- Ollama API `/api/chat` acepta `"stream": true` y devuelve JSON lines
- Guardar tanto el mensaje del usuario como la respuesta del asistente en SQLite
- No agregar system prompt complejo, mantenerlo simple
- El frontend debe ser responsivo y funcional, sin librerias CSS externas

## Active Technologies
- Python 3.11+ + FastAPI >= 0.115, uvicorn[standard], httpx >= 0.27, aiosqlite >= 0.20 (001-cello-llm-chatbot)
- SQLite via aiosqlite (single file: `chatbot.db`, WAL mode) (001-cello-llm-chatbot)

## Recent Changes
- 001-cello-llm-chatbot: Added Python 3.11+ + FastAPI >= 0.115, uvicorn[standard], httpx >= 0.27, aiosqlite >= 0.20
