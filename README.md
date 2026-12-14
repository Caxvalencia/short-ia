<div align="center">
  <img src="docs/logo.png" alt="Short-IA Logo" width="220" />
  <h1>Short-IA</h1>
  <p><b>Generador Automático de Videos Cortos Verticales (9:16) con Inteligencia Artificial</b></p>
  
  <p>
    <img src="https://img.shields.io/badge/Angular-v22--Standalone-red?style=flat-square&logo=angular" alt="Angular Standalone" />
    <img src="https://img.shields.io/badge/Node.js-v22%2B-blue?style=flat-square&logo=node.js" alt="Node.js" />
    <img src="https://img.shields.io/badge/pnpm-v9%2B-orange?style=flat-square&logo=pnpm" alt="pnpm" />
    <img src="https://img.shields.io/badge/FFmpeg-Full-brightgreen?style=flat-square&logo=ffmpeg" alt="FFmpeg Full" />
    <img src="https://img.shields.io/badge/SQLite-Native-lightblue?style=flat-square&logo=sqlite" alt="SQLite Native" />
    <img src="https://img.shields.io/badge/License-MIT-yellow?style=flat-square" alt="MIT License" />
    <a href="https://github.com/sponsors/Caxvalencia">
      <img src="https://img.shields.io/badge/Sponsor-%E2%9D%A4-pink?style=flat-square&logo=github-sponsors" alt="GitHub Sponsors" />
    </a>
  </p>
</div>

---

**Short-IA** es un sistema modular automatizado desarrollado en Node.js (TypeScript) + Express, SQLite nativo y un **Frontend moderno en Angular 22 (Standalone + Signals)**, diseñado para construir videos de formato corto a partir de una idea, un lote de temas o materiales visuales locales.

El sistema orquesta la generación del guión (LLM), la locución de voz (TTS), la generación o descarga de clips/imágenes de apoyo (B-Roll con Gemini IA / Pexels), la alineación inteligente de subtítulos, música de fondo configurable y el renderizado final con FFmpeg.

---

## 📖 Documentación Detallada

Hemos desglosado la información técnica y de configuración en secciones dedicadas dentro de la carpeta `docs/`:

- ⚙️ **[Guía de Instalación y Configuración (docs/setup.md)](docs/setup.md)**: Prerrequisitos de sistema, instalación de la dependencia crítica `ffmpeg-full` en macOS, configuración del `.env` y endpoints del API REST.
- 🔐 **[Guía de API Keys (docs/api-keys.md)](docs/api-keys.md)**: Pasos para conseguir las keys de Gemini, OpenAI, OpenRouter, ElevenLabs, Pexels y Pixabay.
- 📺 **[Guía de Publicación en YouTube (docs/youtube-publishing.md)](docs/youtube-publishing.md)**: Pasos detallados para configurar Google Cloud Console, OAuth 2.0 y automatizar la subida de Shorts a tu canal.
- 🔄 **[Funcionamiento del Pipeline Paso a Paso (docs/pipeline.md)](docs/pipeline.md)**: Detalle del flujo lógico de los 6 pasos, algoritmos de alineación de subtítulos y robustez de red ante fallas.
- 🏛️ **[Arquitectura y Diseño de Software (docs/architecture.md)](docs/architecture.md)**: Organización de carpetas del proyecto, esquema de la app Angular en `/frontend`, base de datos SQLite y gestión inteligente de espacio en disco.
- 💻 **[Guía de App de Escritorio Electron (docs/desktop-electron.md)](docs/desktop-electron.md)**: Arquitectura desktop, empaquetado nativo `.dmg`/`.exe`, y almacenamiento seguro de credenciales con `safeStorage`.
- 🗺️ **[Roadmap y Estrategia Comercial (ROADMAP.md)](ROADMAP.md)**: Fases del producto (Desktop App BYOK vs SaaS Cloud), calculadora de márgenes y modelo de créditos.

---

## ⚡ Flujo de Trabajo del Pipeline (Módulos 1 al 6)

El pipeline de procesamiento ejecuta de forma secuencial y en segundo plano los siguientes pasos:

```
[Guión] ──> [Audio TTS] ──> [B-Roll Stock / IA] ──> [Subtítulos] ──> [Preprocesado] ──> [Render Final]
```

1. **Guión (Paso 1):** El LLM configurado genera un guión interactivo en formato JSON con duración, escenas y formato configurable (`9:16`, `16:9`, `1:1`).
2. **Audio (Paso 2):** Generación de locución mediante Gemini TTS con validación de tolerancia del 15% para ajustar los tiempos reales del habla.
3. **B-Roll (Paso 3):** Descarga recursos desde Pexels/Pixabay, genera imágenes con Gemini IA o permite subir archivos locales por escena.
4. **Subtítulos (Paso 4):** Sincronización palabra por palabra (karaoke) con estilo configurable: tipografía, tamaño, posición, colores, outline y mayúsculas.
5. **Preprocesado (Paso 5):** FFmpeg formatea todos los clips multimedia al formato vertical elegido.
6. **Render Final (Paso 6):** Ensambla las escenas, mezcla la música de fondo (BGM) y quema subtítulos, depositando el video final en `output/`.

---

## ✨ Funciones Destacadas del Frontend (Angular 22)

- **Hub Central de Edición (2 Columnas)**: Edición inline de voz y subtítulos con reproductor `<audio>` nativo para la locución generada, previews multimedia de video/imagen de B-roll y botón **🤖 Generar IA**.
- **Fuente de Iconos Vectoriales (`Lucide Angular`)**: Integración limpia de iconos vectoriales SVG en componentes Standalone.
- **Manejo de Estado Reactivo (`Signals`)**: Gestión del pipeline y notificaciones en tiempo real sin overhead de subscripciones manuales.

---

## ⚙️ Configuración e Inicio Rápido (Un Solo Comando)

### 1. Prerrequisito Crítico: FFmpeg Full

Para inyectar subtítulos quemados en el video final con estilos tipográficos, macOS requiere la versión completa de FFmpeg con `libass`:

```bash
brew uninstall ffmpeg
brew install ffmpeg-full
brew link --overwrite --force ffmpeg-full
```

### 2. Iniciar el Proyecto (Backend API + Frontend Angular)

Ejecuta el servidor de desarrollo de la API Express y la aplicación Angular simultáneamente con **un único comando**:

```bash
# 1. Instalar dependencias del proyecto raíz y frontend
pnpm install && pnpm --prefix frontend install

# 2. Copiar configuración de variables de entorno (.env)
cp .env.example .env
# (Edita el .env con tus API Keys correspondientes)

# 3. Iniciar el entorno completo en desarrollo (API en :3030 + Angular en :4200)
pnpm dev
```

La aplicación Angular estará disponible en **`http://localhost:4200`** (con proxy automático hacia el API backend en `http://localhost:3030`).

### 3. Compilación para Producción

```bash
# Compila Angular hacia dist/frontend/browser y el backend TypeScript hacia dist/
pnpm build

# Inicia el servidor de producción en el puerto 3030 (Express sirve el bundle compilado de Angular)
pnpm start
```

### 🚀 Automatización de Releases (CI/CD Multisistema)

Short-IA cuenta con un pipeline automatizado en **GitHub Actions** que genera los ejecutables nativos para **macOS (`.dmg`)**, **Windows (`.exe`)** y **Linux (`.AppImage`, `.deb`)**.

Para lanzar una nueva versión y generar los instaladores automáticamente en **GitHub Releases**:

```bash
# 1. Crear un Release Patch por defecto (ej. 0.1.0 -> 0.1.1)
pnpm release

# 2. O especificar un incremento de versión (minor / major):
pnpm release minor   # (ej. 0.1.0 -> 0.2.0)
pnpm release major   # (ej. 0.1.0 -> 1.0.0)
```

El comando `pnpm release` verifica el estado de Git, incrementa la versión en `package.json`, crea el commit y la etiqueta Git correspondiente (ej. `v0.1.1`), y los sube a GitHub para disparar la compilación multisistema.

### ⚠️ Instaladores sin firma digital (macOS y Windows)

Al ser un proyecto gratuito y de código abierto, los instaladores generados en **GitHub Releases** no incluyen certificados de firma de pago (Apple Developer / Windows Code Signing). Por eso, la primera vez que abras la app el sistema operativo mostrará un aviso de seguridad. Es completamente normal — el código fuente es público y auditable en este repositorio.

#### macOS (Gatekeeper)

1. Abre el `.dmg` descargado y arrastra **Short-IA Studio** a la carpeta **Aplicaciones**.
2. Intenta abrir la app; verás un aviso indicando que no se pudo verificar el desarrollador. Haz clic en **Listo** / **Aceptar** (no en _Mover al basurero_).
3. Ve a **Configuración del Sistema → Privacidad y seguridad**.
4. Baja hasta la sección **Seguridad**, donde aparecerá **Short-IA Studio** bloqueada, y haz clic en **Abrir de todos modos** → **Abrir**.

Si macOS muestra el mensaje _"está dañada y no se puede abrir"_, quita el atributo de cuarentena ejecutando en Terminal:

```bash
xattr -cr "/Applications/Short-IA Studio.app"
```

#### Windows (SmartScreen)

1. Ejecuta el instalador `Short-IA.Setup.exe`.
2. Cuando aparezca la pantalla azul **"Windows protegió su PC"**, haz clic en **Más información**.
3. Luego haz clic en el botón **Ejecutar de todas formas** y continúa con la instalación normalmente.

> **Linux:** no suele mostrar avisos de firma; para el `.AppImage` basta con darle permisos de ejecución (`chmod +x Short-IA-*.AppImage`) y abrirlo.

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

- 📂 **`output/[job_id].mp4`** (en la raíz del proyecto).
- También lo puedes descargar o reproducir desde la **Galería del Frontend Angular**.
- O consumiendo directamente el API mediante: `GET http://localhost:3030/api/output/[job_id]`

---

## ❤️ Apoya el Proyecto

**Short-IA** es un proyecto gratuito y de código abierto (**licencia MIT**). Si te resulta útil para crear contenido o automatizar tu flujo de trabajo, puedes apoyarlo:

- Dándole una ⭐ en GitHub.
- Reportando bugs, sugiriendo mejoras o enviando Pull Requests.
- Haciendo una donación voluntaria en [**GitHub Sponsors**](https://github.com/sponsors/Caxvalencia).

## 📄 Licencia

Distribuido bajo la licencia **MIT**. Consulta el archivo [LICENSE](LICENSE) para más detalles.
