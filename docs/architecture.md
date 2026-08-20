# Arquitectura del Proyecto y Base de Datos

Este documento describe el diseño de software, la organización de archivos y la estructura de datos del backend de **Short-IA**.

---

## 1. Estructura de Directorios

El código está escrito en **TypeScript** y organizado por responsabilidades claras para facilitar su mantenimiento y modularidad:

```text
short-ia/
├── data/                  # Base de datos SQLite (short-ia.db)
├── docs/                  # Documentación del proyecto
│   ├── README.md          #   Índice principal y inicio rápido
│   ├── setup.md           #   Instalación y variables de entorno
│   ├── pipeline.md        #   Paso a paso del pipeline de generación
│   ├── architecture.md    #   Arquitectura y base de datos
│   ├── data-types.md      #   Tipos TypeScript y estructura del guión
│   ├── api-reference.md   #   Referencia completa de la API REST
│   ├── flow-bridge.md     #   Módulo Google Flow Bridge (extensión Chrome)
│   ├── api-keys.md        #   Configuración de API Keys
│   └── youtube-publishing.md # Publicación automática en YouTube
├── output/                # Carpeta final de exportación de videos finalizados (.mp4)
├── public/                # Frontend web estático (HTML, CSS vanilla, JavaScript)
├── src/
│   ├── api/               # Definición de rutas Express e integraciones
│   ├── db/                # Inicialización de esquema SQLite y repositorio de Jobs
│   ├── pipeline/          # Orquestador del pipeline y pasos secuenciales (step1 a step6)
│   ├── services/          # Clientes e implementaciones de IA (LLMs, TTS, B-Roll, FFmpeg)
│   ├── types/             # Tipados compartidos de TypeScript
│   ├── utils/             # Helpers y utilidades comunes (logs, cleanup, validation)
│   └── index.ts           # Punto de entrada principal (Servidor Express)
├── temp/                  # Archivos temporales generados durante el procesamiento (Audio, B-roll, SRT)
└── package.json           # Dependencias administradas con pnpm
```

---

## 2. Base de Datos (SQLite Nativo)

El proyecto utiliza la característica nativa experimental de Node.js para SQLite (`node:sqlite`), evitando dependencias complejas de bases de datos externas o ORMs.

### Modo WAL (Write-Ahead Logging)

La base de datos se inicializa en modo WAL para habilitar escrituras y lecturas concurrentes rápidas sin bloquear el hilo principal de Node:

```sql
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
```

### Esquema de la Tabla `jobs`

La base de datos cuenta con tablas especializadas:

| Campo            | Tipo        | Descripción                                                                                                                       |
| ---------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `id`             | TEXT (PK)   | UUID v4 que identifica de forma única al Job de generación.                                                                       |
| `topic`          | TEXT        | Tema del video provisto por el usuario.                                                                                           |
| `status`         | TEXT        | Estado actual: `pending`, `step1_done`, `step2_done`, `step3_done`, `step4_done`, `step5_done`, `step6_render`, `done`, `failed`. |
| `script_json`    | TEXT (JSON) | Estructura completa del guión, escenas, tiempos reales y paths de recursos.                                                       |
| `llm_provider`   | TEXT        | Proveedor LLM pedido al crear el job.                                                                                             |
| `tts_provider`   | TEXT        | Proveedor TTS pedido al crear el job.                                                                                             |
| `image_provider` | TEXT        | Proveedor B-roll pedido al crear el job.                                                                                          |
| `options_json`   | TEXT (JSON) | Opciones normalizadas del job: formato, duración, subtítulos y BGM.                                                               |
| `output_path`    | TEXT        | Ruta absoluta del video renderizado final una vez completado.                                                                     |
| `error`          | TEXT        | Detalle del error si el estado cambia a `failed`.                                                                                 |
| `created_at`     | TEXT        | Timestamp de creación.                                                                                                            |
| `updated_at`     | TEXT        | Timestamp de última actualización de estado.                                                                                      |

### Esquema de la Tabla `system_settings` y Almacenamiento de Licencias

Todas las configuraciones dinámicas, API Keys de proveedores y la **Licencia Comercial de Gumroad** se almacenan de forma local en la tabla `system_settings`:

| Campo        | Tipo      | Descripción                                                                           |
| ------------ | --------- | ------------------------------------------------------------------------------------- |
| `key`        | TEXT (PK) | Nombre de la variable (ej. `GUMROAD_LICENSE_KEY`, `OPENAI_API_KEY`, `APP_ACTIVATED`). |
| `value`      | TEXT      | Valor almacenado (cifrado con AES-256-GCM si `is_secret = 1`).                        |
| `is_secret`  | INTEGER   | `1` si el valor es confidencial/secreto, `0` si es público o plano.                   |
| `updated_at` | TEXT      | Timestamp de última modificación.                                                     |

#### 🔐 Seguridad y Cifrado de la Licencia
- **Cifrado en reposo**: La clave de activación de Gumroad (`GUMROAD_LICENSE_KEY`) se encripta mediante **AES-256-GCM** utilizando la Clave Maestra del sistema (`APP_SECRET`).
- **Validación offline/caché**: El estado de activación (`APP_ACTIVATED = 'true'`) y el correo vinculado (`GUMROAD_LICENSE_EMAIL`) permiten verificar la licencia localmente en cada arranque de la app sin requerir llamadas de red bloqueantes hacia los servidores de Gumroad.
- **Aislamiento en Copias de Seguridad**: Por políticas estrictas de seguridad antipiratería y privacidad, los datos de la licencia (`GUMROAD_LICENSE_KEY`, `GUMROAD_LICENSE_EMAIL`, `APP_ACTIVATED`) **nunca se incluyen en los backups exportables**, garantizando que compartir o mover backups de API Keys no exponga la licencia comercial del comprador.
- **Enmascaramiento en la API**: La API REST (`GET /api/license/status`) expone únicamente los primeros 8 caracteres de la clave (ej. `b3d66597...`) para proteger los datos en pantalla.

#### 📍 Ubicación del archivo `short-ia.db`

- **Desarrollo**: `./data/short-ia.db` (en la raíz del proyecto).
- **Escritorio macOS**: `~/Library/Application Support/Short-IA Studio/data/short-ia.db`
- **Escritorio Windows**: `%APPDATA%\Short-IA Studio\data\short-ia.db`
- **Escritorio Linux**: `~/.config/Short-IA Studio/data/short-ia.db`

---

## 3. Principio de Robustez y Gestión de Temporales

### A. Limpieza de Temporales

Para prevenir problemas de saturación de disco debido a la acumulación de archivos multimedia crudos (videos de stock, imágenes temporales, locuciones PCM/MP3, archivos SRT):

1. Cada job tiene una carpeta dedicada en `temp/{job_id}/`.
2. Al **finalizar exitosamente** el Paso 6, el orquestador invoca `cleanupJobTemp(jobId)` la cual elimina recursivamente la carpeta temporal del Job.
3. El render final conserva también `output/{job_id}_clean.mp4`, un video sin subtítulos quemados que permite re-renderizar estilos y BGM sin rehacer la generación completa.
4. Si el pipeline **falla en cualquier punto**, se atrapa la excepción en el `catch` general del orquestador, se registra el error en la base de datos y se conserva la información suficiente para reintentar desde el guión.

### B. Diseño Extensible de Proveedores

El pipeline hace uso de fábricas (`llm.factory.ts`, `tts.factory.ts`, `image.factory.ts`) que permiten intercambiar proveedor por `.env` o por job. B-Roll soporta los siguientes modos:

| Proveedor             | Valor         | Descripción                                                                                                                                                                              |
| --------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Híbrido (Recomendado) | `hybrid`      | IA clasifica cada escena (AI / NASA / STOCK) y enruta automáticamente a Google Flow Bridge, Gemini IA, NASA Library API, Pexels, Pixabay, Coverr o Unsplash con control anti-repetición. |
| Pexels Stock          | `pexels`      | Videos y fotos de stock reales con cascada de resiliencia (Pexels → Pixabay → Coverr → NASA → Unsplash)                                                                                  |
| Pixabay Stock         | `pixabay`     | Videos y fotos de stock en HD con soporte multilingüe y orientación adaptativa                                                                                                           |
| NASA Library          | `nasa`        | Footage oficial y fotografías científicas/astronómicas de la NASA                                                                                                                        |
| Coverr HD             | `coverr`      | Clips de video cinematográficos HD                                                                                                                                                       |
| Unsplash HD           | `unsplash`    | Fotografías profesionales de estudio                                                                                                                                                     |
| Gemini IA             | `gemini`      | Imágenes generadas vía Gemini API                                                                                                                                                        |
| Google Flow Bridge    | `google-flow` | Imágenes generadas gratis vía extensión Chrome + Google Labs Flow                                                                                                                        |
| Local                 | `local`       | Materiales subidos manualmente por el usuario                                                                                                                                            |

Ver [flow-bridge.md](./flow-bridge.md) y [pipeline.md](./pipeline.md) para detalles del modo híbrido y la extensión de Chrome.

### C. Opciones por Job

Las opciones de creación se normalizan en `options_json` y se copian en `script_json.options`. Esto permite que reintentos, cambio de B-roll, re-render de subtítulos y CLI conserven formato, BGM y estilo sin depender únicamente de variables globales.
