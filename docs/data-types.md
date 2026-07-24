# Tipos y Estructura de Datos

Este documento describe la estructura de datos interna del proyecto: tipos TypeScript, campos del guión JSON y modelos de la base de datos.

Todos los tipos están definidos en [`src/types/script.types.ts`](../src/types/script.types.ts).

---

## 1. Guión (`Guion`)

El guión es el objeto central que fluye y se enriquece a través de todos los pasos del pipeline.

```typescript
interface Guion {
  meta: EscenaMeta;
  escenas: Escena[];
  entregables?: EntregablesRedes;
  options?: JobRuntimeOptions;
}
```

### `EscenaMeta`

```typescript
interface EscenaMeta {
  duracion_estimada_segundos: number;
  tono: string; // ej: "educativo", "misterioso"
  idioma?: string; // ej: "español"
  plataforma?: string; // ej: "YouTube Shorts / TikTok"
}
```

### `Escena`

Cada escena se crea en el Paso 1 (generación de guión) y se enriquece en los pasos siguientes:

| Campo                      | Paso | Descripción                                                                                                   |
| -------------------------- | ---- | ------------------------------------------------------------------------------------------------------------- |
| `id`                       | 1    | Número de escena (empieza en 1)                                                                               |
| `texto_voz`                | 1    | Texto narrado por el TTS                                                                                      |
| `texto_pantalla`           | 1    | Texto corto para mostrar en pantalla                                                                          |
| `descripcion_visual_broll` | 1    | Descripción de la imagen/video de fondo                                                                       |
| `broll_keywords`           | 1    | Palabras clave en inglés para buscar en stock                                                                 |
| `duracion_escena_segundos` | 1    | Duración estimada por el LLM                                                                                  |
| `duracion_audio_real_ms`   | 2    | Duración real del audio generado (ms)                                                                         |
| `audio_path`               | 2    | Ruta al archivo `.mp3` de la locución                                                                         |
| `broll_path`               | 3    | Ruta al clip/imagen de B-Roll descargado                                                                      |
| `broll_type`               | 3    | `"video"` o `"image"`                                                                                         |
| `broll_source`             | 3    | `pexels` \| `pixabay` \| `unsplash` \| `nasa` \| `coverr` \| `picsum` \| `local` \| `gemini` \| `google-flow` |
| `broll_provider`           | 3    | Proveedor de imagen configurado para esa escena                                                               |
| `broll_preprocessed_path`  | 5    | Ruta al clip procesado y listo para concatenar                                                                |
| `timestamps_srt`           | 4    | Ruta al archivo `.srt` de la escena                                                                           |
| `timestamps_json`          | 4    | Array de `WordTimestamp[]` con tiempos exactos por palabra                                                    |

### `WordTimestamp`

```typescript
interface WordTimestamp {
  word: string;
  start: number; // segundos
  end: number; // segundos
}
```

---

## 2. Entregables para Redes Sociales (`EntregablesRedes`)

El Paso 1 (o `POST /api/jobs/:id/regenerate-metadata`) genera copys optimizados por plataforma:

```typescript
interface EntregablesRedes {
  youtube?: EntregablePlataforma;
  tiktok?: EntregablePlataforma;
  instagram?: EntregablePlataforma;
  facebook?: EntregablePlataforma;
}

interface EntregablePlataforma {
  titulo: string;
  descripcion: string;
  tags?: string[];
  hashtags?: string[];
}
```

---

## 3. Opciones de Ejecución (`JobRuntimeOptions`)

Opciones que controlan el comportamiento del pipeline. Se persisten en `options_json` en la base de datos y en `Guion.options`.

```typescript
interface JobRuntimeOptions {
  llm_provider?: LLMProvider; // "openai" | "gemini" | "openrouter"
  tts_provider?: TTSProvider; // "elevenlabs" | "gemini" | "openai"
  image_provider?: ImageProvider; // "gemini" | "pexels" | "pixabay" | "local" | "hybrid" | "google-flow"
  language?: string;
  tone?: string;
  gemini_voice?: string;
  voice_instructions?: string;
  voice_style?: string;
  video?: VideoPresetOptions;
  subtitle_style?: SubtitleStyleOptions;
  bgm?: BgmOptions;
}
```

### `VideoPresetOptions`

```typescript
interface VideoPresetOptions {
  aspect_ratio?: '9:16' | '16:9' | '1:1';
  target_duration_seconds?: number; // Default: 60
  num_scenes?: number; // Default: 6
  clip_duration_seconds?: number; // Default: 10
}
```

### `SubtitleStyleOptions`

```typescript
interface SubtitleStyleOptions {
  font_name?: string; // Default: "Montserrat"
  font_size?: number; // Default: 72
  position?: 'top' | 'center' | 'bottom'; // Default: "bottom"
  primary_color?: string; // Color ASS: &HAABBGGRR. Default: "&H00FFFFFF" (blanco)
  active_color?: string; // Color palabra activa. Default: "&H0000FFFF" (amarillo)
  outline_color?: string; // Color borde. Default: "&H00000000" (negro)
  outline_size?: number; // Default: 3
  uppercase?: boolean; // Default: false
  words_per_block?: number; // Palabras por bloque karaoke. Default: 3
}
```

> [!NOTE]
> Los colores en formato ASS usan la sintaxis `&HAABBGGRR` donde AA=alpha (00=opaco, FF=transparente), BB=azul, GG=verde, RR=rojo en hexadecimal.

### `BgmOptions`

```typescript
type BgmMode = 'none' | 'random' | 'tone' | 'specific' | 'freesound';

interface BgmOptions {
  mode?: BgmMode;
  filename?: string; // Para mode="specific": nombre del archivo en resources/bgm/
  volume?: number; // 0.0 a 1.0. Default: 0.2
}
```

| Modo        | Descripción                                                              |
| ----------- | ------------------------------------------------------------------------ |
| `none`      | Sin música de fondo                                                      |
| `random`    | Pista aleatoria de `resources/bgm/`                                      |
| `tone`      | Selecciona la pista más adecuada según el tono del guión                 |
| `specific`  | Usa el archivo especificado en `filename`                                |
| `freesound` | Descarga una pista instrumental de Freesound.org según el tono del video |

---

## 4. Job (`Job`)

Registro en la base de datos SQLite que representa un trabajo de generación:

```typescript
interface Job {
  id: string; // UUID v4
  topic: string;
  status: JobStatus;
  script_json: Guion | null;
  llm_provider?: string | null;
  tts_provider?: string | null;
  image_provider?: string | null;
  options_json?: JobRuntimeOptions | null;
  output_path: string | null; // Ruta al video final
  error: string | null;
  created_at: string; // ISO 8601
  updated_at: string; // ISO 8601
}
```

### Estados del Job (`JobStatus`)

```
pending
  │
  ▼
step1_script  →  step1_done  (pausa para revisión)
  │                  │
  │            (usuario aprueba)
  │                  ▼
step2_audio  →  step2_done
                    ▼
             step3_broll   →  step3_done
                                  ▼
                          step4_subtitles  →  step4_done
                                                  ▼
                                          step5_preprocess  →  step5_done
                                                                    ▼
                                                             step6_render  →  done
                                                                                │
                                                                          (cualquier paso)
                                                                                ▼
                                                                            failed
```

---

## 5. Tipos de Proveedores

```typescript
type LLMProvider = 'openai' | 'gemini' | 'openrouter';
type TTSProvider = 'elevenlabs' | 'gemini' | 'openai';
type ImageProvider =
  | 'gemini'
  | 'pexels'
  | 'pixabay'
  | 'unsplash'
  | 'nasa'
  | 'coverr'
  | 'local'
  | 'hybrid'
  | 'google-flow';
type VideoAspectRatio = '9:16' | '16:9' | '1:1';
```

---

## 6. Interfaces de Servicios (contratos)

Todos los servicios de imagen, audio y LLM implementan una interfaz común que los hace intercambiables:

```typescript
interface IImageService {
  getBroll(
    description: string,
    sceneId: number,
    jobId: string,
    durationSeconds: number,
    aspectRatio?: VideoAspectRatio,
    keywords?: string,
  ): Promise<BrollResult>;
}

interface ITTSService {
  generateAudio(
    text: string,
    sceneId: number,
    jobId: string,
    voiceName?: string,
    voiceInstructions?: string,
    voiceStyle?: string,
  ): Promise<AudioResult>;
}

interface ILLMService {
  generateScript(topic: string, options?: ScriptOptions): Promise<Guion>;
}
```

---

## 7. Resultados de Servicios

```typescript
interface BrollResult {
  scene_id: number;
  file_path: string;
  type: 'video' | 'image';
  source?: 'pexels' | 'pixabay' | 'picsum' | 'local' | 'gemini' | 'google-flow';
}

interface AudioResult {
  scene_id: number;
  file_path: string; // Ruta al .mp3
  duration_ms: number; // Duración real en milisegundos
}

interface SubtitleResult {
  scene_id: number;
  srt_path: string;
  word_timestamps: WordTimestamp[];
}
```

---

## 8. Configuración Global (`AppConfig`)

Campos manejados por el `ConfigService`. Las API keys se encriptan en SQLite y se enmascaran al consultarlas:

| Categoría       | Variable                          | Default                        |
| --------------- | --------------------------------- | ------------------------------ |
| **Proveedores** | `LLM_PROVIDER`                    | `gemini`                       |
|                 | `TTS_PROVIDER`                    | `gemini`                       |
|                 | `IMAGE_PROVIDER`                  | `pexels`                       |
| **Modelos**     | `OPENAI_MODEL`                    | `gpt-4o`                       |
|                 | `GEMINI_TEXT_MODEL`               | `gemini-2.5-flash`             |
|                 | `GEMINI_TTS_MODEL`                | `gemini-2.5-flash-preview-tts` |
|                 | `GEMINI_TTS_VOICE`                | `Puck`                         |
|                 | `GEMINI_IMAGE_MODEL`              | `gemini-3.1-flash-image`       |
|                 | `OPEN_ROUTER_MODEL`               | `google/gemini-2.5-flash-lite` |
| **Video**       | `VIDEO_WIDTH`                     | `1080`                         |
|                 | `VIDEO_HEIGHT`                    | `1920`                         |
|                 | `VIDEO_FPS`                       | `30`                           |
|                 | `DEFAULT_ASPECT_RATIO`            | `9:16`                         |
|                 | `DEFAULT_TARGET_DURATION_SECONDS` | `60`                           |
|                 | `DEFAULT_NUM_SCENES`              | `6`                            |
|                 | `DEFAULT_CLIP_DURATION_SECONDS`   | `10`                           |
|                 | `BACKGROUND_MUSIC_VOLUME`         | `0.2`                          |
|                 | `DEFAULT_BGM_MODE`                | `tone`                         |
| **Sistema**     | `PORT`                            | `3030`                         |
|                 | `CLEANUP_ON_COMPLETE`             | `false`                        |
