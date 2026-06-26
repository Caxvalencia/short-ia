# Guía de Instalación y Configuración (Setup)

Este documento detalla los prerrequisitos, variables de entorno y comandos necesarios para poner en marcha el proyecto **Short-IA**.

---

## 1. Prerrequisitos de Sistema

El pipeline depende de herramientas externas de procesamiento multimedia que deben estar configuradas en tu sistema operativo (macOS).

### A. Node.js y pnpm
* Asegúrate de tener instalado **Node.js** (versión 18 o superior).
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
IMAGE_PROVIDER=pexels     # Opciones: pexels, gemini

# API Keys de proveedores
GEMINI_API_KEY=tu_api_key_de_gemini
OPENAI_API_KEY=tu_api_key_de_openai_o_vacia
OPEN_ROUTER_API_KEY=tu_api_key_de_openrouter_o_vacia
PEXELS_API_KEY=tu_api_key_de_pexels

# Parámetros por defecto de salida de video
VIDEO_WIDTH=1080
VIDEO_HEIGHT=1920
VIDEO_FPS=30
```

> [!NOTE]
> Si no configuras `OPENAI_API_KEY` (o usas una clave dummy), el pipeline activará automáticamente el **algoritmo de alineación heurística local** para la generación de subtítulos de forma 100% gratuita.
> Si no configuras `PEXELS_API_KEY`, el pipeline usará **Picsum Photos** como fallback visual automático.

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

---

## 4. Endpoints del API

* **`POST /api/jobs`**: Crea y encola un nuevo job en background.
  * *Request Body*: `{"topic": "Tema del video"}` (admite parámetros adicionales como `tone`, `language`, etc.)
* **`GET /api/jobs`**: Lista todos los jobs registrados en la base de datos con su estado actual.
* **`GET /api/jobs/:id`**: Detalle del estado, guión generado o errores de un job específico.
* **`GET /api/output/:id`**: Descarga directa del archivo de video MP3/MP4 finalizado.
