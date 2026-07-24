# Documentación de Short-IA

**Short-IA** es un pipeline de generación automática de videos cortos verticales (Shorts, TikTok, Reels) impulsado por IA. Convierte un tema en texto plano en un video completo con locución, B-Roll, subtítulos animados y música de fondo.

---

## Índice de Documentos

| Documento                                        | Descripción                                                            |
| ------------------------------------------------ | ---------------------------------------------------------------------- |
| [setup.md](./setup.md)                           | Instalación, prerrequisitos, variables de entorno y comandos de inicio |
| [pipeline.md](./pipeline.md)                     | Funcionamiento paso a paso del pipeline de generación (Pasos 1–6)      |
| [architecture.md](./architecture.md)             | Arquitectura del proyecto, estructura de directorios y base de datos   |
| [data-types.md](./data-types.md)                 | Tipos TypeScript, estructura del guión JSON y estados del Job          |
| [api-reference.md](./api-reference.md)           | Referencia completa de todos los endpoints de la API REST              |
| [flow-bridge.md](./flow-bridge.md)               | Google Flow Bridge: extensión Chrome para generar imágenes gratis      |
| [api-keys.md](./api-keys.md)                     | Cómo obtener cada API Key desde los proveedores oficiales              |
| [youtube-publishing.md](./youtube-publishing.md) | Publicación automática de videos en YouTube vía OAuth                  |

---

## Flujo General

```
[Usuario] → Tema en texto
    │
    ▼
[Paso 1] Guión IA (LLM: Gemini / OpenAI / OpenRouter)
    │
    ▼ (aprobación opcional del usuario)
    │
[Paso 2] Audio TTS (Gemini Live TTS / OpenAI / ElevenLabs)
    │
[Paso 3] B-Roll por escena:
    │       ├── google-flow → Google Labs Flow (gratis 🆓)
    │       ├── gemini      → Gemini Image API
    │       ├── pexels      → Pexels + Pixabay + Picsum
    │       └── hybrid      → Clasifica con IA y elige el mejor
    │
[Paso 4] Subtítulos con timestamps (Whisper API o heurístico local)
    │
[Paso 5] Pre-procesamiento FFmpeg (resize, loop, crop)
    │
[Paso 6] Renderizado Final (concat + BGM + subtítulos quemados)
    │
    ▼
[output/{id}.mp4]  ←  Video final listo para descargar o publicar
```

---

## Stack Tecnológico

| Capa                    | Tecnología                                                                                |
| ----------------------- | ----------------------------------------------------------------------------------------- |
| **Backend**             | Node.js 22 + TypeScript + Express                                                         |
| **Base de datos**       | SQLite nativo (`node:sqlite`)                                                             |
| **LLM**                 | Gemini 2.5 Flash / OpenAI GPT-4o / OpenRouter                                             |
| **TTS**                 | Gemini Live TTS / OpenAI Speech / ElevenLabs                                              |
| **Imágenes IA**         | Google Labs Flow (via Chrome Extension) / Gemini Image API                                |
| **Stock Video / Fotos** | Pexels API + Pixabay API + Coverr API + NASA Library API + Unsplash API + Picsum fallback |
| **Subtítulos**          | Whisper API (OpenAI) + Alineación Heurística local                                        |
| **Renderizado**         | FFmpeg Full (libass, freetype)                                                            |
| **BGM**                 | Freesound.org API + archivos locales `resources/bgm/`                                     |
| **Frontend**            | Angular 19 (WebUI)                                                                        |
| **Extensión**           | Chrome Extension (Manifest V3)                                                            |
| **Publicación**         | YouTube Data API v3 (OAuth 2.0)                                                           |

---

## Inicio Rápido

```bash
# 1. Instalar dependencias
pnpm install

# 2. Configurar variables de entorno
cp .env.example .env
# Editar .env con tus API keys

# 3. Iniciar servidor
pnpm dev
# → http://localhost:3030

# 4. (Opcional) Instalar extensión Chrome
# Ver: docs/flow-bridge.md
```

Para instrucciones detalladas, ver [setup.md](./setup.md).
