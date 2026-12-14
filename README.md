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

**Short-IA** es un sistema modular automatizado desarrollado en Node.js (TypeScript) + Express, SQLite nativo y un **Frontend en Angular 22 (Standalone + Signals)**, diseñado para construir videos de formato corto a partir de una idea, un lote de temas o materiales visuales locales.

El sistema orquesta la generación del guión (LLM), la locución de voz (TTS), la generación o descarga de clips/imágenes de apoyo (B-Roll con Gemini IA / Pexels), la alineación inteligente de subtítulos, música de fondo configurable y el renderizado final con FFmpeg.

---

## Descargas (Última versión)

Los instaladores de escritorio se compilan automáticamente con **GitHub Actions** y se publican en la sección de [Releases](https://github.com/Caxvalencia/short-ia/releases/latest).

| Sistema operativo | Arquitectura | Formato | Descarga directa |
| :--- | :--- | :--- | :--- |
| **macOS** | Apple Silicon (`arm64`) | `.dmg` | [Short-IA-mac-arm64.dmg](https://github.com/Caxvalencia/short-ia/releases/latest/download/Short-IA-mac-arm64.dmg) |
| **macOS** | Intel (`x64`) | `.dmg` | [Short-IA-mac-x64.dmg](https://github.com/Caxvalencia/short-ia/releases/latest/download/Short-IA-mac-x64.dmg) |
| **Windows** | 64-bit (`x64`) | `.exe` | [Short-IA.Setup.exe](https://github.com/Caxvalencia/short-ia/releases/latest/download/Short-IA.Setup.exe) |
| **Linux** | 64-bit (`x64`) | `.AppImage` | [Short-IA-x64.AppImage](https://github.com/Caxvalencia/short-ia/releases/latest/download/Short-IA-x64.AppImage) |
| **Linux** | 64-bit (`x64`) | `.deb` | [Short-IA-x64.deb](https://github.com/Caxvalencia/short-ia/releases/latest/download/Short-IA-x64.deb) |

Para ver todas las versiones, archivos `.zip` y notas de cambios, visita [github.com/Caxvalencia/short-ia/releases](https://github.com/Caxvalencia/short-ia/releases).

## Instaladores sin firma digital (macOS y Windows)

Al ser un proyecto gratuito y de código abierto, los instaladores generados en **GitHub Releases** no incluyen certificados de firma de pago (Apple Developer / Windows Code Signing). Por eso, la primera vez que abras la app el sistema operativo mostrará un aviso de seguridad. Es normal y el código fuente es público y auditable en este repositorio.

### macOS (Gatekeeper)

1. Abre el `.dmg` descargado y arrastra **Short-IA Studio** a la carpeta **Aplicaciones**.
2. Intenta abrir la app; verás un aviso indicando que no se pudo verificar el desarrollador. Haz clic en **Listo** / **Aceptar** (no en _Mover al basurero_).
3. Ve a **Configuración del Sistema -> Privacidad y seguridad**.
4. Baja hasta la sección **Seguridad**, donde aparecerá **Short-IA Studio** bloqueada, y haz clic en **Abrir de todos modos** -> **Abrir**.

Si macOS muestra el mensaje _"está dañada y no se puede abrir"_, quita el atributo de cuarentena ejecutando en Terminal:

```bash
xattr -cr "/Applications/Short-IA Studio.app"
```

### Windows (SmartScreen)

1. Ejecuta el instalador `Short-IA.Setup.exe`.
2. Cuando aparezca la pantalla azul **"Windows protegió su PC"**, haz clic en **Más información**.
3. Haz clic en **Ejecutar de todas formas** y continúa con la instalación normalmente.

> **Linux:** no suele mostrar avisos de firma; para el `.AppImage` basta con darle permisos de ejecución (`chmod +x Short-IA-*.AppImage`) y abrirlo.

---

## Funciones Destacadas del Frontend (Angular 22)

- **Hub Central de Edición (2 Columnas):** edición inline de voz y subtítulos con reproductor `<audio>` nativo para la locución generada, previews multimedia de video/imagen de B-roll y botón **Generar IA**.
- **Iconos Vectoriales (`Lucide Angular`):** integración limpia de iconos SVG en componentes Standalone.
- **Estado Reactivo (`Signals`):** gestión del pipeline y notificaciones en tiempo real sin suscripciones manuales.

---

## Flujo de Trabajo del Pipeline (Módulos 1 al 6)

El pipeline de procesamiento ejecuta de forma secuencial y en segundo plano los siguientes pasos:

```
[Guión] --> [Audio TTS] --> [B-Roll Stock / IA] --> [Subtítulos] --> [Preprocesado] --> [Render Final]
```

1. **Guión (Paso 1):** el LLM configurado genera un guión interactivo en formato JSON con duración, escenas y formato configurable (`9:16`, `16:9`, `1:1`).
2. **Audio (Paso 2):** generación de locución mediante TTS con validación de tolerancia del 15% para ajustar los tiempos reales del habla.
3. **B-Roll (Paso 3):** descarga recursos desde Pexels/Pixabay, genera imágenes con IA o permite subir archivos locales por escena.
4. **Subtítulos (Paso 4):** sincronización palabra por palabra (karaoke) con estilo configurable: tipografía, tamaño, posición, colores, outline y mayúsculas.
5. **Preprocesado (Paso 5):** FFmpeg formatea todos los clips multimedia al formato elegido.
6. **Render Final (Paso 6):** ensambla las escenas, mezcla la música de fondo (BGM) y quema subtítulos, depositando el video final en `output/`.

---

## Documentación Detallada

- **[Guía de Instalación y Configuración (docs/setup.md)](docs/setup.md):** prerrequisitos de sistema, instalación de `ffmpeg-full` en macOS, configuración del `.env` y endpoints del API REST.
- **[Guía de API Keys (docs/api-keys.md)](docs/api-keys.md):** pasos para conseguir las keys de Gemini, OpenAI, OpenRouter, ElevenLabs, Pexels y Pixabay.
- **[Guía de Publicación en YouTube (docs/youtube-publishing.md)](docs/youtube-publishing.md):** pasos para configurar Google Cloud Console, OAuth 2.0 y automatizar la subida de Shorts a tu canal.
- **[Funcionamiento del Pipeline (docs/pipeline.md)](docs/pipeline.md):** detalle del flujo lógico de los 6 pasos, alineación de subtítulos y robustez ante fallas.
- **[Arquitectura y Diseño de Software (docs/architecture.md)](docs/architecture.md):** organización de carpetas, esquema Angular en `/frontend`, base de datos SQLite y gestión de espacio en disco.
- **[Guía de App de Escritorio Electron (docs/desktop-electron.md)](docs/desktop-electron.md):** arquitectura desktop, empaquetado nativo `.dmg`/`.exe` y almacenamiento seguro con `safeStorage`.
- **[Guía de Desarrollo, Contribuciones y Releases (DEVELOPMENT.md)](DEVELOPMENT.md):** entorno local, tests, empaquetado multiplataforma, versionado semántico con `Makefile` y flujo de Pull Requests.
- **[Roadmap (ROADMAP.md)](ROADMAP.md):** ideas y evolución futura del proyecto.

---

## Inicio Rápido desde Código Fuente

### 1. Prerrequisito: FFmpeg Full

Para quemar subtítulos en el video final con estilos tipográficos, macOS requiere la versión completa de FFmpeg con `libass`:

```bash
brew uninstall ffmpeg
brew install ffmpeg-full
brew link --overwrite --force ffmpeg-full
```

### 2. Iniciar el Proyecto (Backend API + Frontend Angular)

```bash
# 1. Instalar dependencias del proyecto raíz y frontend
pnpm install && pnpm --prefix frontend install

# 2. Copiar configuración base de variables de entorno (.env)
cp .env.example .env
# (Las API Keys se configuran directamente desde la app en Configuración)

# 3. Iniciar el entorno completo en desarrollo (API en :3030 + Angular en :4200)
pnpm dev
```

La aplicación Angular estará disponible en `http://localhost:4200` (con proxy automático hacia el API backend en `http://localhost:3030`).

> Para compilación de producción, empaquetado local, tests, versionado semántico y publicación de Releases con GitHub Actions, consulta **[DEVELOPMENT.md](DEVELOPMENT.md)**.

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

## Dónde quedan los videos finales

Una vez completado el pipeline para un Job, el video resultante se guarda en:

- `output/[job_id].mp4` (en la raíz del proyecto).
- También se puede reproducir o descargar desde la **Galería del Frontend Angular**.
- O consumiendo directamente el API: `GET http://localhost:3030/api/output/[job_id]`

---

## Apoya el Proyecto

**Short-IA** es un proyecto gratuito y de código abierto (**licencia MIT**). Si te resulta útil para crear contenido o automatizar tu flujo de trabajo, puedes apoyarlo:

- Dejando una estrella en el repositorio.
- Reportando bugs, sugiriendo mejoras o enviando Pull Requests.
- Haciendo una donación voluntaria en [**GitHub Sponsors**](https://github.com/sponsors/Caxvalencia).

## Licencia

Distribuido bajo la licencia **MIT**. Consulta el archivo [LICENSE](LICENSE) para más detalles.
