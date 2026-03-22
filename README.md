# Cello Chat

Un chatbot local con inteligencia artificial, potenciado por [Ollama](https://ollama.com) y envuelto en una interfaz elegante inspirada en el mundo del cello y la musica clasica.

![Python](https://img.shields.io/badge/Python-3.11+-blue?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-local-black?logo=ollama)
![License](https://img.shields.io/badge/license-MIT-green)

## Que es esto?

Cello Chat es un chatbot web que corre 100% en tu maquina. No necesita internet, no envia tus datos a ningun servidor externo, y no requiere cuentas ni API keys. Solo vos, tu computadora y un LLM local.

**Caracteristicas principales:**

- Chat en tiempo real con streaming (las respuestas aparecen palabra por palabra)
- Memoria de conversaciones persistente (sobreviven reinicios)
- Markdown con syntax highlighting y boton de copiar en bloques de codigo
- Selector de modelos (cambia entre los modelos instalados en Ollama)
- Interfaz tematica de cello con fotos de cellistas legendarios
- Funciona 100% offline (fonts, librerias JS e imagenes incluidas)

## Screenshots

```
┌─────────────────────────────────────────────────────────┐
│  Sidebar                │  Chat                         │
│  ┌───────────────────┐  │                               │
│  │  Cello Chat       │  │  Bienvenido a Cello Chat      │
│  │  + Nueva          │  │                               │
│  ├───────────────────┤  │  [Foto de Jacqueline du Pre]  │
│  │  Conversacion 1   │  │                               │
│  │  Conversacion 2   │  │  "El cello es el instrumento  │
│  │                   │  │   mas cercano a la voz        │
│  │                   │  │   humana." — Yo-Yo Ma         │
│  ├───────────────────┤  │                               │
│  │  Yo-Yo  du Pre    │  │  [Yo-Yo] [du Pre] [Casals]   │
│  │  Casals Maisky    │  │  [Maisky] [Rostropovich]      │
│  │  Rostropovich     │  │                               │
│  ├───────────────────┤  │  Crea una nueva conversacion  │
│  │  Modelo: qwen2.5  │  │  para comenzar                │
│  └───────────────────┘  │                               │
└─────────────────────────────────────────────────────────┘
```

## Inicio rapido

### Prerequisitos

1. **Python 3.11+**
2. **Ollama** instalado y corriendo ([ollama.com](https://ollama.com))
3. Al menos un modelo descargado:
   ```bash
   ollama pull qwen2.5:14b
   ```

### Instalacion

```bash
# Clonar el repositorio
git clone <url-del-repo>
cd chatbot-local

# Crear entorno virtual e instalar dependencias
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Correr el servidor
python main.py
```

Abrir **http://localhost:8000** en el navegador. Listo.

## Arquitectura

```
┌─────────────────┐     ┌──────────────┐     ┌─────────────┐
│   Browser       │────▶│  FastAPI      │────▶│   Ollama    │
│   (HTML/JS)     │◀────│  (main.py)   │◀────│   (local)   │
└─────────────────┘ SSE │              │NDJSON└─────────────┘
                        │  ┌────────┐  │
                        │  │ SQLite │  │
                        │  └────────┘  │
                        └──────────────┘
```

**Flujo de un mensaje:**

1. El usuario escribe un mensaje en el browser
2. El frontend envia `POST /api/chat` con el mensaje y el `conversation_id`
3. El backend recupera el historial completo de la conversacion desde SQLite
4. El backend envia todo el historial + el nuevo mensaje a Ollama
5. Ollama genera la respuesta en streaming (NDJSON)
6. El backend la reenvía al frontend como SSE (Server-Sent Events)
7. El frontend renderiza cada token en tiempo real con markdown
8. Al finalizar, el backend guarda la respuesta completa en SQLite

## Estructura del proyecto

```
chatbot-local/
├── main.py                  # FastAPI: rutas, streaming, proxy a Ollama
├── database.py              # SQLite: schema, CRUD de conversaciones/mensajes
├── requirements.txt         # Dependencias Python
├── static/
│   ├── index.html           # Estructura de la pagina
│   ├── style.css            # Tema cello (colores, tipografia, layout)
│   ├── script.js            # Logica del frontend (streaming, markdown, UI)
│   ├── img/                 # Fotos de cellistas (servidas localmente)
│   │   ├── dupre-hero.jpg   # Jacqueline du Pre (welcome screen)
│   │   ├── cellist-1.jpg    # Yo-Yo Ma
│   │   ├── cellist-2.jpg    # Jacqueline du Pre
│   │   ├── cellist-3.jpg    # Pablo Casals
│   │   ├── cellist-4.jpg    # Mischa Maisky
│   │   └── rostropovich.jpg # Mstislav Rostropovich
│   └── vendor/              # Librerias JS/CSS/Fonts (offline)
│       ├── js/              # marked.js, highlight.js
│       ├── css/             # github-dark theme
│       └── fonts/           # Playfair Display, Inter (woff2)
└── chatbot.db               # Base de datos (se crea sola)
```

## API

| Metodo   | Ruta                       | Descripcion                                |
|----------|----------------------------|--------------------------------------------|
| `GET`    | `/`                        | Sirve la interfaz web                      |
| `POST`   | `/api/chat`                | Envia mensaje, recibe respuesta en SSE     |
| `GET`    | `/api/conversations`       | Lista todas las conversaciones             |
| `POST`   | `/api/conversations`       | Crea nueva conversacion                    |
| `GET`    | `/api/conversations/{id}`  | Obtiene una conversacion con sus mensajes  |
| `DELETE` | `/api/conversations/{id}`  | Elimina una conversacion                   |
| `GET`    | `/api/models`              | Lista modelos disponibles en Ollama        |

## Tema visual: Cello

La interfaz esta disenada con una estetica inspirada en el cello y la musica clasica:

- **Paleta de colores**: tonos calidos de madera (ambar, caramelo, caoba), acentos dorados como cuerdas de cello, fondos oscuros de sala de concierto
- **Tipografia**: Playfair Display (titulos) + Inter (texto)
- **Cellistas legendarios**: fotos de Yo-Yo Ma, Jacqueline du Pre, Pablo Casals, Mischa Maisky y Mstislav Rostropovich
- **Interactividad**: al hacer click en la foto de un cellista, se abre una conversacion sobre su vida y carrera
- **Citas**: frases celebres sobre musica y el cello en la pantalla de bienvenida

## Stack tecnologico

| Capa       | Tecnologia             | Por que                                      |
|------------|------------------------|----------------------------------------------|
| Backend    | Python + FastAPI       | Async, simple, ideal para proxy y streaming   |
| Frontend   | HTML + CSS + JS vanilla| Sin build step, sin frameworks, sin bundlers  |
| Base de datos | SQLite (aiosqlite)  | Zero config, un archivo, persistencia local   |
| LLM        | Ollama                 | Modelos locales, API simple, ya instalado     |
| HTTP       | httpx                  | Cliente async para comunicarse con Ollama     |
| Markdown   | marked.js              | Renderizado rapido, GFM, ~7KB                 |
| Highlighting | highlight.js         | Syntax highlighting con auto-deteccion        |

## Configuracion

Todo esta hardcodeado para uso local (sin `.env` ni variables de entorno):

```python
# main.py - lineas 14-15
OLLAMA_URL = "http://localhost:11434"
DEFAULT_MODEL = "qwen2.5:14b"
```

Para cambiar el modelo por defecto o el puerto de Ollama, edita esas constantes.

## Licencia

MIT
