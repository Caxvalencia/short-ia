<div align="center">
  <img src="docs/logo.png" alt="Short-IA Logo" width="220" />
  <h1>Short-IA</h1>
  <p><b>Generador Automático de Videos Cortos Verticales (9:16) con Inteligencia Artificial</b></p>
  
  <p>
    <img src="https://img.shields.io/badge/Node.js-v18%2B-blue?style=flat-square&logo=node.js" alt="Node.js" />
    <img src="https://img.shields.io/badge/pnpm-v9%2B-orange?style=flat-square&logo=pnpm" alt="pnpm" />
    <img src="https://img.shields.io/badge/FFmpeg-Full-brightgreen?style=flat-square&logo=ffmpeg" alt="FFmpeg Full" />
    <img src="https://img.shields.io/badge/SQLite-Native-lightblue?style=flat-square&logo=sqlite" alt="SQLite Native" />
  </p>
</div>

---

**Short-IA** es un pipeline modular automatizado desarrollado en Node.js (TypeScript) + Express y SQLite nativo, diseñado para construir videos de formato vertical (optimizados para TikTok, YouTube Shorts e Instagram Reels) a partir de una simple idea o tema de entrada.

El sistema orquesta la generación del guión (LLM), la locución de voz (TTS), la descarga de clips de apoyo (B-Roll), la alineación inteligente de subtítulos y el renderizado final acelerado por hardware con FFmpeg.

---

## 📖 Documentación Detallada

Hemos desglosado la información técnica y de configuración en secciones dedicadas dentro de la carpeta `docs/`:

* ⚙️ **[Guía de Instalación y Configuración (docs/setup.md)](docs/setup.md)**: Prerrequisitos de sistema, instalación de la dependencia crítica `ffmpeg-full` en macOS, configuración del `.env` y endpoints del API REST.
* 🔄 **[Funcionamiento del Pipeline Paso a Paso (docs/pipeline.md)](docs/pipeline.md)**: Detalle del flujo lógico de los 6 pasos, algoritmos de alineación de subtítulos y robustez de red ante fallas.
* 🏛️ **[Arquitectura y Diseño de Software (docs/architecture.md)](docs/architecture.md)**: Organización de carpetas del proyecto, esquema y concurrencia de la base de datos SQLite y gestión inteligente de espacio en disco (temporales).

---

## ⚡ Flujo de Trabajo del Pipeline (Módulos 1 al 6)

El pipeline de procesamiento ejecuta de forma secuencial y en segundo plano los siguientes pasos:

```
[Guión] ──> [Audio TTS] ──> [B-Roll Stock] ──> [Subtítulos] ──> [Preprocesado] ──> [Render Final]
```

1. **Guión (Paso 1):** Gemini genera un guión interactivo en formato JSON de 6 escenas adaptadas para retener la atención del usuario en formato vertical.
2. **Audio (Paso 2):** Generación de locución mediante Gemini TTS. Incluye una validación de tolerancia del 15% para reajustar los tiempos de las escenas según la velocidad real del habla.
3. **B-Roll (Paso 3):** Descarga de videos o fotos de apoyo usando la API de Pexels. Incluye robustez con timeouts de red y un fallback automático de Picsum Photos si no hay claves de API o la red falla.
4. **Subtítulos (Paso 4):** Sincronización palabra por palabra agrupada en bloques de hasta 3 palabras. Utiliza **Alineación Heurística Proporcional** local de forma 100% gratuita si no se dispone de OpenAI Whisper.
5. **Preprocesado (Paso 5):** FFmpeg formatea todos los clips multimedia a vertical estricto (`1080x1920` @ `30fps` `yuv420p`), remueve el audio original y ajusta la duración exacta (soporta loops infinitos para videos cortos y conversión de fotos a video).
6. **Render Final (Paso 6):** Ensambla cada escena, concatena de manera instantánea sin pérdida de calidad y quema los subtítulos usando el filtro `subtitles` (requiere `ffmpeg-full` con `libass`), depositando el video final en `output/` y limpiando archivos temporales.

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
El panel web estará accesible inmediatamente en **`http://localhost:3000`**.

---

## 📍 ¿Dónde quedan los videos finales?

Una vez completado con éxito el pipeline para un Job, el video resultante se deposita en:
* 📂 **`output/[job_id].mp4`** (en la raíz de este proyecto).
* También lo puedes descargar desde el frontend web una vez que el estado cambia a `done`, o consumiendo directamente el API mediante:
  `GET http://localhost:3000/api/output/[job_id]`
