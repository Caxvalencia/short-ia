# API REST — Referencia Completa

Todos los endpoints se sirven desde el servidor Express en `http://localhost:3030/api`.

---

## Jobs — Ciclo de vida del pipeline

### `POST /api/jobs`

Crea un nuevo job y lanza el pipeline en background. Si `auto_mode: false` (por defecto), el pipeline se detiene en `step1_done` esperando aprobación del guión.

**Body (JSON):**
| Campo | Tipo | Requerido | Descripción |
|---|---|---|---|
| `topic` | string | ✅ | Tema del video (mínimo 3 caracteres) |
| `auto_mode` | boolean | — | Si `true`, corre los 6 pasos sin pausa. Default: `false` |
| `llm_provider` | string | — | `gemini` \| `openai` \| `openrouter` |
| `tts_provider` | string | — | `gemini` \| `openai` \| `elevenlabs` |
| `image_provider` | string | — | `pexels` \| `pixabay` \| `unsplash` \| `nasa` \| `coverr` \| `gemini` \| `google-flow` \| `hybrid` |
| `language` | string | — | Idioma del guión (ej: `español`, `english`) |
| `tone` | string | — | Tono narrativo (ej: `educativo`, `misterioso`) |
| `aspect_ratio` | string | — | `9:16` \| `16:9` \| `1:1`. Default: `9:16` |
| `target_duration_seconds` | number | — | Duración objetivo en segundos. Default: `60` |
| `num_scenes` | number | — | Número de escenas. Default: `6` |
| `clip_duration_seconds` | number | — | Duración por escena. Default: `10` |
| `gemini_voice` | string | — | Nombre de voz Gemini TTS (ej: `Puck`, `Kore`, `Zephyr`) |
| `voice_instructions` | string | — | Instrucciones de dirección de voz en lenguaje natural |
| `voice_style` | string | — | Estilo emocional inline (ej: `excited`, `whispers`) |
| `subtitle_style` | object | — | Ver [Objeto SubtitleStyle](#objeto-subtitlestyle) |
| `bgm` | object | — | Ver [Objeto BGM](#objeto-bgm) |
| `web_search` | boolean | — | Si `true`, enriquece el guión con búsqueda web |
| `feedback` | string | — | Feedback de iteración para regenerar el guión |

**Respuesta `202`:**

```json
{
  "job_id": "uuid-del-job",
  "status": "pending",
  "llm_provider": "gemini",
  "options": { ... }
}
```

---

### `POST /api/jobs/batch`

Crea hasta **5 jobs** y los ejecuta secuencialmente en background.

**Body (JSON):**

```json
{
  "topics": ["Tema 1", "Tema 2", "Tema 3"],
  "auto_mode": true,
  "image_provider": "hybrid"
}
```

O bien:

```json
{
  "topic": "Tema base",
  "variations": 3,
  "auto_mode": true
}
```

---

### `GET /api/jobs`

Lista todos los jobs con su estado actual.

**Respuesta:**

```json
{
  "total": 12,
  "jobs": [
    {
      "id": "uuid",
      "topic": "Las hormigas",
      "status": "done",
      "has_script": true,
      "has_video": true,
      "llm_provider": "gemini",
      "created_at": "2026-07-24T...",
      "updated_at": "2026-07-24T..."
    }
  ]
}
```

---

### `GET /api/jobs/:id`

Detalle completo de un job: estado, guión JSON, proveedores y opciones usadas.

**Respuesta incluye:** `id`, `topic`, `status`, `error`, `script` (guión completo), `options`, `has_video`, `_links.download`.

---

### `GET /api/jobs/:id/logs`

Retorna los logs de consola asociados a un job. Primero busca en el buffer en memoria (jobs activos); si no, filtra el archivo `logs/app.log`.

**Respuesta:**

```json
{
  "logs": [{ "timestamp": "...", "level": "info", "message": "...", "step": "STEP3" }]
}
```

---

### `POST /api/jobs/:id/continue`

Aprueba el guión (opcionalmente editado) y reanuda el pipeline desde el Paso 2. También acepta guión editado parcialmente en el body.

**Casos de uso:**

- Job en `step1_done`: reanuda pasos 2–6.
- Job en `failed` sin guión: relanza desde Paso 1.
- Job en `done`: permite re-renderizar con nuevas opciones.

**Body (opcional):**

```json
{
  "guion": {
    "escenas": [
      {
        "id": 1,
        "texto_voz": "Texto editado...",
        "descripcion_visual_broll": "Nueva descripción visual"
      }
    ]
  },
  "subtitle_style": { "font_size": 72, "position": "bottom" },
  "bgm": { "mode": "tone", "volume": 0.15 }
}
```

> [!IMPORTANT]
> Si se cambia `texto_voz` de una escena, el pipeline elimina automáticamente el audio y subtítulos previos de esa escena para re-generarlos.

---

### `POST /api/jobs/:id/regenerate-script`

Regenera el guión completo usando feedback textual.

**Body:**

```json
{ "feedback": "Hazlo más humorístico y enfocado en adolescentes" }
```

---

### `POST /api/jobs/:id/regenerate-metadata`

Regenera los copys y hashtags para redes sociales (YouTube, TikTok, Instagram, Facebook) usando el guión existente.

---

### `DELETE /api/jobs/:id`

Elimina el job de la base de datos y borra el video del disco (`.mp4` y `_clean.mp4`).

---

## Video — Reproducción y Descarga

### `GET /api/output`

Lista todos los videos disponibles en disco para la galería.

### `GET /api/output/:id`

Descarga directa del video final `.mp4`.

### `GET /api/output/:id/stream`

Streaming del video con soporte para **Range requests** (permite reproducción en el navegador con control de posición).

### `GET /api/output/:id/stream/clean`

Streaming del video limpio (sin subtítulos quemados). Usado para re-renderizar subtítulos sin rehacer el pipeline completo.

---

## Escenas — B-Roll y Recursos

### `GET /api/jobs/:id/scenes/:sceneId/media`

Sirve el archivo B-Roll (imagen o video) de una escena específica del job.

### `GET /api/jobs/:id/scenes/:sceneId/audio`

Sirve el audio TTS de una escena específica (`audio/mpeg`).

### `GET /api/broll/search?query=...`

Busca videos en **Pexels** y **Pixabay** en paralelo y devuelve hasta 30 resultados combinados.

### `POST /api/jobs/:id/scenes/:sceneId/broll`

Asigna un clip de stock a una escena descargándolo desde una URL.

**Body:** `{ "download_url": "https://...", "source": "pexels" }`

Si el job ya está en estado `done`, re-lanza automáticamente el pipeline desde Paso 2.

### `POST /api/jobs/:id/scenes/:sceneId/broll/upload`

Sube un archivo local (video o imagen) para una escena vía `multipart/form-data`.

**Campo:** `file` — Formatos aceptados: `mp4`, `mov`, `jpg`, `jpeg`, `png`, `webp` (máx 250 MB).

### `POST /api/jobs/:id/scenes/:sceneId/broll/generate-ia`

Genera una imagen IA para una escena usando **Gemini** o **Google Flow Bridge**.

**Body:**

```json
{
  "prompt": "Descripción visual personalizada (opcional)",
  "provider": "google-flow"
}
```

Si `provider` es `google-flow` y la extensión está online, usa Google Labs Flow. Si no, usa Gemini API.

---

## Subtítulos y BGM

### `POST /api/jobs/:id/subtitles`

Re-renderiza el video final con nuevo estilo de subtítulos y/o BGM, usando el video limpio como base (sin rehacer el pipeline completo).

**Body:**

```json
{
  "subtitle_style": {
    "font_name": "Montserrat",
    "font_size": 80,
    "position": "bottom",
    "primary_color": "&H00FFFFFF",
    "active_color": "&H00FFFF00",
    "outline_color": "&H00000000",
    "outline_size": 3,
    "uppercase": true,
    "words_per_block": 3
  },
  "bgm": {
    "mode": "specific",
    "filename": "epic_beat.mp3",
    "volume": 0.15
  }
}
```

---

## TTS Preview

### `POST /api/tts/preview`

Genera un audio corto de muestra para previsualizar una voz y estilo sin crear un job completo.

**Body:**

```json
{
  "text": "Este es un preview de la voz seleccionada.",
  "tts_provider": "gemini",
  "gemini_voice": "Kore",
  "voice_instructions": "Habla con entusiasmo y energía",
  "voice_style": "excited"
}
```

**Respuesta:** Audio `audio/mpeg` directo (inline).

---

## BGM

### `GET /api/bgm`

Lista las pistas de música disponibles en `resources/bgm/`.

**Respuesta:**

```json
{
  "total": 8,
  "tracks": [{ "filename": "epic_beat.mp3", "path": "resources/bgm/epic_beat.mp3" }],
  "modes": ["none", "tone", "random", "specific"]
}
```

---

## Proveedores

### `GET /api/providers`

Retorna los proveedores activos y los disponibles.

---

## Configuración

### `GET /api/settings`

Retorna la configuración global actual. Las API keys se devuelven enmascaradas (`AIza...cXyZ`).

### `POST /api/settings`

Actualiza y persiste la configuración. Los secretos (API keys) se encriptan en la base de datos SQLite.

**Body:** Cualquier campo de `AppConfig` (ver [architecture.md](./architecture.md)).

> [!NOTE]
> Si envías una API key ya enmascarada (con `...`), el servidor la ignora para no sobrescribir el valor real.

---

## YouTube — Publicación

Ver [youtube-publishing.md](./youtube-publishing.md) para el flujo completo de OAuth y publicación.

| Endpoint                                   | Descripción                           |
| ------------------------------------------ | ------------------------------------- |
| `GET /api/publish/youtube/status`          | Estado de autenticación OAuth         |
| `GET /api/publish/youtube/auth`            | Redirige al flujo OAuth de Google     |
| `GET /api/publish/youtube/callback`        | Callback del flujo OAuth              |
| `POST /api/jobs/:id/publish/youtube`       | Sube el video a YouTube en background |
| `GET /api/jobs/:id/publish/youtube/status` | Progreso de la subida                 |

---

## Flow Bridge — Extensión Chrome

Ver [flow-bridge.md](./flow-bridge.md) para detalles completos.

| Endpoint                         | Descripción                                       |
| -------------------------------- | ------------------------------------------------- |
| `GET /api/flow-bridge/pending`   | La extensión consulta si hay tareas de generación |
| `POST /api/flow-bridge/complete` | La extensión envía el resultado (imagen base64)   |
| `GET /api/flow-bridge/status`    | Estado de conexión y cola de la extensión         |

---

## Objetos de Configuración

### Objeto `SubtitleStyle`

```json
{
  "font_name": "Montserrat",
  "font_size": 72,
  "position": "bottom",
  "primary_color": "&H00FFFFFF",
  "active_color": "&H0000FFFF",
  "outline_color": "&H00000000",
  "outline_size": 3,
  "uppercase": true,
  "words_per_block": 3
}
```

- `position`: `top` | `center` | `bottom`
- Colores en formato ASS: `&HAABBGGRR` (alpha, azul, verde, rojo en hex)

### Objeto `BGM`

```json
{
  "mode": "tone",
  "filename": "epic_beat.mp3",
  "volume": 0.15
}
```

- `mode`: `none` | `random` | `tone` | `specific` | `freesound`
- `tone`: selecciona un BGM según el tono del guión
- `specific`: usa el `filename` especificado desde `resources/bgm/`
- `freesound`: descarga una pista de Freesound.org según el tono del video

---

## Códigos de Estado HTTP

| Código | Significado                                                     |
| ------ | --------------------------------------------------------------- |
| `200`  | OK — respuesta exitosa                                          |
| `202`  | Accepted — proceso lanzado en background                        |
| `400`  | Bad Request — datos inválidos o estado incorrecto               |
| `401`  | Unauthorized — no autenticado (YouTube)                         |
| `404`  | Not Found — recurso no existe                                   |
| `500`  | Internal Server Error — error del pipeline o servicios externos |
