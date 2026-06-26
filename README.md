# Short-IA — Generador Automático de Videos Cortos con IA

## Prerrequisitos

- Node.js >= 20
- pnpm >= 9 (`npm install -g pnpm`)
- FFmpeg instalado (`brew install ffmpeg` en macOS)

## Instalación

```bash
# 1. Instalar dependencias
pnpm install

# 2. Configurar variables de entorno
cp .env.example .env
# Edita .env con tus claves de API

# 3. Iniciar en modo desarrollo
pnpm dev
```

## Configuración de Proveedores (`.env`)

| Variable | Descripción |
|----------|-------------|
| `LLM_PROVIDER` | `gemini` \| `openai` \| `openrouter` |
| `TTS_PROVIDER` | `gemini` \| `elevenlabs` \| `openai` |
| `IMAGE_PROVIDER` | `gemini` \| `pexels` |
| `GEMINI_API_KEY` | Clave Google AI Studio |
| `OPENAI_API_KEY` | Clave OpenAI |
| `OPEN_ROUTER_API_KEY` | Clave OpenRouter |
| `ELEVENLABS_API_KEY` | Clave ElevenLabs |
| `PEXELS_API_KEY` | Clave Pexels (gratuita) |

## API REST

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/api/jobs` | Crear job con `{ topic, tone?, language?, llm_provider? }` |
| `GET` | `/api/jobs` | Listar todos los jobs |
| `GET` | `/api/jobs/:id` | Estado y guión del job |
| `GET` | `/api/output/:id` | Descargar video final |
| `GET` | `/api/providers` | Proveedores activos |
| `GET` | `/health` | Health check |

## Estados del Pipeline

```
pending → step1_script → step1_done → step2_audio → step2_done
→ step3_broll → step3_done → step4_subtitles → step4_done
→ step5_preprocess → step5_done → step6_render → done
```

## Scripts

```bash
pnpm dev      # Desarrollo con hot reload
pnpm build    # Compilar TypeScript
pnpm start    # Producción
```
