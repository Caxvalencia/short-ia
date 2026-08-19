# Guía de Instalación y Configuración (Setup)

Este documento detalla los prerrequisitos, variables de entorno y comandos necesarios para poner en marcha el proyecto **Short-IA**.

---

## 1. Prerrequisitos de Sistema

El pipeline depende de herramientas externas de procesamiento multimedia que deben estar configuradas en tu sistema operativo (macOS).

### A. Node.js y pnpm

- Asegúrate de tener instalado **Node.js** (versión 22 o superior; el proyecto usa `node:sqlite`).
- El proyecto utiliza **pnpm** como gestor de paquetes. Si no lo tienes, puedes instalarlo globalmente con npm:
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

El archivo `.env` solo requiere las configuraciones base de infraestructura y seguridad:

```ini
# ─── Seguridad y Cifrado Base ─────────────────────────────────────────
APP_SECRET=short-ia-super-secret-key-change-this-in-production

# ─── Configuración del Servidor ───────────────────────────────────────
PORT=3030
NODE_ENV=development

# ─── Rutas de Almacenamiento Interno ──────────────────────────────────
DB_PATH=./data/short-ia.db
TEMP_DIR=./temp
```

> **Nota:** Las API Keys (Gemini, OpenAI, ElevenLabs, Pexels, etc.), selección de modelos, integración de YouTube OAuth y configuración de video se gestionan y personalizan directamente desde la interfaz gráfica (**Settings / Configuración**) y se guardan de forma encriptada en la base de datos local SQLite (`data/short-ia.db`).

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

Ver **[api-reference.md](./api-reference.md)** para la referencia completa. Los endpoints principales son:

| Método   | Ruta                            | Descripción                           |
| -------- | ------------------------------- | ------------------------------------- |
| `POST`   | `/api/jobs`                     | Crear job nuevo                       |
| `POST`   | `/api/jobs/batch`               | Crear hasta 5 jobs en lote            |
| `GET`    | `/api/jobs`                     | Listar todos los jobs                 |
| `GET`    | `/api/jobs/:id`                 | Detalle de un job                     |
| `GET`    | `/api/jobs/:id/logs`            | Logs en tiempo real de un job         |
| `POST`   | `/api/jobs/:id/continue`        | Aprobar guión y reanudar pipeline     |
| `DELETE` | `/api/jobs/:id`                 | Eliminar job y video                  |
| `GET`    | `/api/output`                   | Galería de videos disponibles         |
| `GET`    | `/api/output/:id/stream`        | Streaming de video con Range requests |
| `POST`   | `/api/jobs/:id/subtitles`       | Re-renderizar subtítulos y BGM        |
| `GET`    | `/api/broll/search?query=...`   | Buscar videos en Pexels + Pixabay     |
| `POST`   | `/api/tts/preview`              | Preview de voz TTS                    |
| `GET`    | `/api/bgm`                      | Listar pistas de música disponibles   |
| `GET`    | `/api/settings`                 | Ver configuración global              |
| `POST`   | `/api/settings`                 | Guardar configuración global          |
| `GET`    | `/api/flow-bridge/status`       | Estado de la extensión Chrome         |
| `POST`   | `/api/jobs/:id/publish/youtube` | Publicar en YouTube                   |
