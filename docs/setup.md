# Guía de Instalación y Configuración (Setup)

Este documento detalla los prerrequisitos, variables de entorno y comandos necesarios para poner en marcha el proyecto **Short-IA**.

---

## 1. Prerrequisitos de Sistema

El pipeline depende de herramientas externas de procesamiento multimedia que deben estar configuradas en tu sistema operativo (macOS).

### A. Node.js y pnpm
* Asegúrate de tener instalado **Node.js** (versión 22 o superior; el proyecto usa `node:sqlite`).
* El proyecto utiliza **pnpm** como gestor de paquetes. Si no lo tienes, puedes instalarlo globalmente con npm:
  ```bash
  npm install -g pnpm
  ```

### B. FFmpeg Full (Requisito Crítico)
El renderizado final del video vertical y la inyección de subtítulos requieren filtros especiales (`subtitles` y `drawtext`) que no están en la versión básica de FFmpeg. Se debe instalar la versión completa `ffmpeg-full` mediante Homebrew:

```bash
# 1. Desinstalar la versión básica de ffmpeg (si está instalada)
brew uninstall ffmpeg

# 2. Instalar la versión con dependencias completas (incluye libass y freetype)
brew install ffmpeg-full

# 3. Forzar el enlazado simbólico para sobreescribir la ruta global
brew link --overwrite --force ffmpeg-full
```

Para verificar que FFmpeg se instaló correctamente con soporte de subtítulos, ejecuta:
```bash
ffmpeg -filters | grep subtitles
```
Debe aparecer listada la línea del filtro `subtitles`.

---

## 2. Variables de Entorno (.env)

Copia el archivo `.env.example` como `.env` en la raíz del proyecto:
```bash
cp .env.example .env
```

Configura las variables según los proveedores que decidas utilizar:

```ini
# Configuración del servidor
PORT=3000
NODE_ENV=development

# Directorios de datos y salida
OUTPUT_DIR=./output
TEMP_DIR=./temp
DB_PATH=./data/short-ia.db

# Proveedores por defecto del pipeline
LLM_PROVIDER=gemini       # Opciones: openai, gemini, openrouter
TTS_PROVIDER=gemini       # Opciones: openai, gemini, elevenlabs
IMAGE_PROVIDER=pexels     # Opciones: gemini, pexels, pixabay, local

# API Keys de proveedores
GEMINI_API_KEY=tu_api_key_de_gemini
OPENAI_API_KEY=tu_api_key_de_openai_o_vacia
OPEN_ROUTER_API_KEY=tu_api_key_de_openrouter_o_vacia
PEXELS_API_KEY=tu_api_key_de_pexels
PIXABAY_API_KEY=tu_api_key_de_pixabay_o_vacia

# Parámetros por defecto de salida de video
VIDEO_WIDTH=1080
VIDEO_HEIGHT=1920
VIDEO_FPS=30
DEFAULT_BGM_MODE=tone
BACKGROUND_MUSIC_VOLUME=0.2
```

Consulta [docs/api-keys.md](api-keys.md) para ver cómo obtener cada key desde los proveedores oficiales.

> [!NOTE]
> Si no configuras `OPENAI_API_KEY` (o usas una clave dummy), el pipeline activará automáticamente el **algoritmo de alineación heurística local** para la generación de subtítulos de forma 100% gratuita.
> Si no configuras `PEXELS_API_KEY`, el pipeline intentará Pixabay si `PIXABAY_API_KEY` existe y luego usará **Picsum Photos** como fallback visual automático.
> Si seleccionas `IMAGE_PROVIDER=gemini`, `GEMINI_API_KEY` se usa para generar imágenes IA por escena. Si falla, cae a la cadena stock.

---

## 3. Comandos Útiles de Desarrollo

### Instalar dependencias
```bash
pnpm install
```

### Iniciar en modo desarrollo (con recarga automática)
```bash
pnpm dev
```
El servidor levantará en `http://localhost:3000`.

### Compilar el código TypeScript
```bash
pnpm build
```
Generará la salida compilada en la carpeta `dist/` resolviendo todos los tipos de TypeScript.

### Ejecutar CLI
```bash
pnpm cli --topic "Tema del video" --auto --variations 3 --language español
pnpm cli --topic "Tema del video" --auto --local-materials ./clips
```

### Docker
```bash
docker compose up --build
```
El compose monta `data/`, `output/`, `temp/`, `logs/` y `resources/` como volúmenes locales.

---

## 4. Endpoints del API

* **`POST /api/jobs`**: Crea y encola un nuevo job en background.
  * *Request Body*: `{"topic": "Tema del video"}`. Admite `tone`, `language`, `llm_provider`, `tts_provider`, `image_provider`, `aspect_ratio`, `target_duration_seconds`, `num_scenes`, `subtitle_style` y `bgm`.
* **`POST /api/jobs/batch`**: Crea hasta 5 jobs con `topics[]` o `topic + variations`; se ejecutan secuencialmente.
* **`GET /api/jobs`**: Lista todos los jobs registrados en la base de datos con su estado actual.
* **`GET /api/jobs/:id`**: Detalle del estado, guión generado o errores de un job específico.
* **`GET /api/output/:id`**: Descarga directa del archivo de video MP3/MP4 finalizado.
* **`GET /api/output/:id/stream`**: Streaming del video final con Range requests.
* **`GET /api/output/:id/stream/clean`**: Streaming del video limpio sin subtítulos quemados.
* **`POST /api/jobs/:id/subtitles`**: Re-renderiza subtítulos y BGM desde el video limpio.
* **`GET /api/broll/search?query=...`**: Busca videos en Pexels y Pixabay.
* **`POST /api/jobs/:id/scenes/:sceneId/broll`**: Asigna un B-roll remoto por URL.
* **`POST /api/jobs/:id/scenes/:sceneId/broll/upload`**: Sube material local para una escena.
* **`POST /api/tts/preview`**: Genera un audio corto para previsualizar voz/estilo.
* **`GET /api/bgm`**: Lista pistas disponibles en `resources/bgm`.
