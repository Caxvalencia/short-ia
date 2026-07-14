<div align="center">
  <img src="docs/logo.png" alt="Short-IA Logo" width="220" />
  <h1>Short-IA</h1>
  <p><b>Generador Automático de Videos Cortos Verticales (9:16) con Inteligencia Artificial</b></p>
  
  <p>
    <img src="https://img.shields.io/badge/Node.js-v22%2B-blue?style=flat-square&logo=node.js" alt="Node.js" />
    <img src="https://img.shields.io/badge/pnpm-v9%2B-orange?style=flat-square&logo=pnpm" alt="pnpm" />
    <img src="https://img.shields.io/badge/FFmpeg-Full-brightgreen?style=flat-square&logo=ffmpeg" alt="FFmpeg Full" />
    <img src="https://img.shields.io/badge/SQLite-Native-lightblue?style=flat-square&logo=sqlite" alt="SQLite Native" />
  </p>
</div>

---

**Short-IA** es un pipeline modular automatizado desarrollado en Node.js (TypeScript) + Express y SQLite nativo, diseñado para construir videos de formato corto a partir de una idea, un lote de temas o materiales visuales locales.

El sistema orquesta la generación del guión (LLM), la locución de voz (TTS), la descarga o carga local de clips de apoyo (B-Roll), la alineación inteligente de subtítulos, música de fondo configurable y el renderizado final con FFmpeg.

---

## 📖 Documentación Detallada

Hemos desglosado la información técnica y de configuración en secciones dedicadas dentro de la carpeta `docs/`:

- ⚙️ **[Guía de Instalación y Configuración (docs/setup.md)](docs/setup.md)**: Prerrequisitos de sistema, instalación de la dependencia crítica `ffmpeg-full` en macOS, configuración del `.env` y endpoints del API REST.
- 🔐 **[Guía de API Keys (docs/api-keys.md)](docs/api-keys.md)**: Pasos para conseguir las keys de Gemini, OpenAI, OpenRouter, ElevenLabs, Pexels y Pixabay.
- 📺 **[Guía de Publicación en YouTube (docs/youtube-publishing.md)](docs/youtube-publishing.md)**: Pasos detallados para configurar Google Cloud Console, OAuth 2.0 y automatizar la subida de Shorts a tu canal.
- 🔄 **[Funcionamiento del Pipeline Paso a Paso (docs/pipeline.md)](docs/pipeline.md)**: Detalle del flujo lógico de los 6 pasos, algoritmos de alineación de subtítulos y robustez de red ante fallas.
- 🏛️ **[Arquitectura y Diseño de Software (docs/architecture.md)](docs/architecture.md)**: Organización de carpetas del proyecto, esquema y concurrencia de la base de datos SQLite y gestión inteligente de espacio en disco (temporales).

---

## ⚡ Flujo de Trabajo del Pipeline (Módulos 1 al 6)

El pipeline de procesamiento ejecuta de forma secuencial y en segundo plano los siguientes pasos:

```
[Guión] ──> [Audio TTS] ──> [B-Roll Stock] ──> [Subtítulos] ──> [Preprocesado] ──> [Render Final]
```

1. **Guión (Paso 1):** El LLM configurado genera un guión interactivo en formato JSON con duración, escenas y formato configurable (`9:16`, `16:9`, `1:1`).
2. **Audio (Paso 2):** Generación de locución mediante Gemini TTS. Incluye una validación de tolerancia del 15% para reajustar los tiempos de las escenas según la velocidad real del habla.
3. **B-Roll (Paso 3):** Descarga recursos desde Pexels, intenta Pixabay como segundo proveedor, puede generar imágenes con Gemini IA y cae a Picsum si hace falta. También permite reemplazar una escena con material local.
4. **Subtítulos (Paso 4):** Sincronización palabra por palabra con estilo configurable: tipografía, tamaño, posición, colores, outline, mayúsculas y palabras por bloque.
5. **Preprocesado (Paso 5):** FFmpeg formatea todos los clips multimedia al formato elegido, remueve audio original y ajusta la duración exacta.
6. **Render Final (Paso 6):** Ensambla cada escena, concatena, mezcla BGM (`none`, `tone`, `random`, `specific`) y quema subtítulos, depositando el video final en `output/`.

## Funciones destacadas

- Generación individual o por lote (`POST /api/jobs/batch`, máximo 5).
- Panel web con revisión/edición de guion, galería, streaming, búsqueda manual de B-roll, upload local por escena y re-render rápido de subtítulos.
- Preview corto de voz desde el frontend o `POST /api/tts/preview`.
- CLI: `pnpm cli --topic "Tema" --auto --variations 3 --language español --tone "educativo"`.
- Docker: `docker compose up --build`.

---

## ⚙️ Configuración Rápida

### 1. Prerrequisito Crítico: FFmpeg Full

Para inyectar subtítulos quemados en el video final con estilos tipográficos, macOS requiere la versión completa de FFmpeg con `libass`:

```bash
brew uninstall ffmpeg
brew install ffmpeg-full
brew link --overwrite --force ffmpeg-full
```

### 2. Iniciar el Proyecto

```bash
# Instalar dependencias
pnpm install

# Copiar configuración de variables de entorno (.env)
cp .env.example .env
# (Edita el .env con tus API Keys correspondientes)

# Iniciar servidor Express de desarrollo
pnpm dev
```

El panel web estará accesible inmediatamente en **`http://localhost:3030`**.

### CLI

```bash
pnpm cli --topic "Los 5 errores de emprendedores" --auto --variations 3
pnpm cli --topic "Mi producto" --auto --local-materials ./clips
```

### Docker

```bash
cp .env.example .env
docker compose up --build
```

---

## 📍 ¿Dónde quedan los videos finales?

Una vez completado con éxito el pipeline para un Job, el video resultante se deposita en:

- 📂 **`output/[job_id].mp4`** (en la raíz de este proyecto).
- También lo puedes descargar desde el frontend web una vez que el estado cambia a `done`, o consumiendo directamente el API mediante:
  `GET http://localhost:3000/api/output/[job_id]`
- El render limpio sin subtítulos queda como `output/[job_id]_clean.mp4` para re-renderizar estilos sin rehacer todo el pipeline.
