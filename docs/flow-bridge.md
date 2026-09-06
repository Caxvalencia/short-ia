# Google Flow Bridge — Generación de Imágenes Gratis vía Chrome Extension

Este documento describe el módulo **Google Flow Bridge**, que permite a Short-IA generar imágenes de alta calidad usando **Google Labs Flow** (Imagen 3/4) de forma completamente gratuita, a través de una extensión de Chrome que actúa como puente entre el backend y la interfaz web de Google Flow.

---

## 1. ¿Qué es y por qué existe?

La API de Gemini para generación de imágenes consume cuota de pago. Google Labs Flow expone el mismo modelo de generación de imágenes (Imagen) de forma gratuita en su interfaz web, pero no tiene una API pública.

El **Flow Bridge** resuelve esto inyectando un Content Script en la pestaña de Google Flow, automatizando la escritura del prompt, el clic en enviar y la captura de la imagen resultante, que luego envía al backend de Short-IA como base64.

```
Backend Short-IA          Chrome Extension          Google Labs Flow
      │                         │                         │
      │  GET /pending (poll)    │                         │
      │◄────────────────────────│                         │
      │  {prompt, sceneId, ...} │                         │
      │────────────────────────►│                         │
      │                         │  Escribe prompt en      │
      │                         │  editor Slate.js        │
      │                         │────────────────────────►│
      │                         │  Clic en botón enviar   │
      │                         │────────────────────────►│
      │                         │  Espera imagen nueva    │
      │                         │◄────────────────────────│
      │                         │  Descarga imagen        │
      │  POST /complete         │                         │
      │◄────────────────────────│                         │
      │  {imageBase64, taskId}  │                         │
```

---

## 2. Componentes del sistema

### 2.1 Extensión de Chrome (`tools/chrome-extension/`)

| Archivo | Descripción |
|---|---|
| `content.js` | Script principal inyectado en `flow.google.com` (o `labs.google/fx/tools/flow`) |
| `manifest.json` | Permisos de la extensión (host: `flow.google.com`, `labs.google`) |
| `icon48.png` / `icon128.png` | Íconos de la extensión |

**Flujo interno del `content.js`:**
1. Hace polling a `GET /api/flow-bridge/pending` cada ~3 segundos.
2. Si hay una tarea pendiente, escribe el prompt en el editor Slate.js de Google Flow usando eventos nativos del DOM (`input`, `keydown`).
3. Hace clic en el botón de envío (`button > i` con texto `arrow_forward`).
4. Espera a que una imagen nueva aparezca en la galería de Flow (detectada por MutationObserver o cambio de `src`).
5. Descarga la imagen y la convierte a base64.
6. Envía el resultado a `POST /api/flow-bridge/complete`.
7. Muestra un overlay visual en la esquina inferior derecha con el estado de la conexión.

### 2.2 Backend — `FlowBridgeService` (`src/services/flow-bridge.service.ts`)

Singleton que gestiona la cola FIFO de tareas y las promesas pendientes.

| Método | Descripción |
|---|---|
| `enqueue(task)` | Encola una tarea y retorna una `Promise` que se resuelve cuando la extensión completa la imagen. Tiene timeout de **3 minutos**. |
| `getNextTask()` | Retorna la siguiente tarea de la cola. Llamado por la extensión vía polling. Actualiza el timestamp de último ping. |
| `completeTask(result)` | Recibe el resultado (base64) de la extensión y resuelve la promesa correspondiente. |
| `isExtensionOnline()` | Retorna `true` si la extensión hizo polling en los últimos **15 segundos**. |
| `getStatus()` | Retorna estadísticas: estado online, timestamp último ping, longitud de cola. |

### 2.3 Backend — `FlowImageService` (`src/services/flow-image.service.ts`)

Implementa la interfaz `IImageService`. Se integra transparentemente con el pipeline de generación de video.

- Verifica si la extensión está online antes de encolar.
- Si **online**: encola la tarea en `FlowBridgeService`, espera la imagen, la guarda en `temp/{jobId}/broll/escena_{n}_flow.png`.
- Si **offline** o si falla: ejecuta `stockFallback()` usando `PexelsService`.

### 2.4 Rutas API (`src/api/`)

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/flow-bridge/pending` | La extensión consulta si hay tareas. Si hay una, la retorna y la saca de la cola. |
| `POST` | `/api/flow-bridge/complete` | La extensión envía el resultado `{ taskId, imageBase64, mimeType, success }`. |
| `GET` | `/api/flow-bridge/status` | Estado del puente: `extensionOnline`, `queueLength`, `pendingTasks`. |

---

## 3. Modo Híbrido con Flow Bridge

Cuando `IMAGE_PROVIDER=hybrid`, el `HybridImageService` clasifica cada escena con IA (Gemini texto) y decide si necesita imagen generativa o video de stock.

### Jerarquía de prioridad para imágenes IA (modo híbrido)

```
Escena clasificada como "AI" (abstracta, conceptual, fantasía, ciencia ficción...)
         │
         ▼
¿flowBridgeService.isExtensionOnline()?
    │
    ├── SÍ ──► FlowImageService (Google Labs Flow — GRATIS 🆓)
    │               │
    │               └── Si falla ──► GeminiImageService (Gemini API)
    │
    └── NO ──► GeminiImageService (Gemini API)

Escena clasificada como "STOCK" (escena física del mundo real)
         │
         ▼
    PexelsService → Pixabay → (si no hay video real)
         │
         └── Fallback imagen ──► mismo flujo: Flow → Gemini
```

> [!IMPORTANT]
> La extensión debe estar activa y Google Labs Flow debe estar abierto en el navegador para que `isExtensionOnline()` retorne `true`. La ventana puede permanecer en segundo plano; no es necesario que esté en primer plano.

### Ejemplo de logs esperados

```
[HybridImageService] Clasificación de escena: "AI" para "partículas cuánticas en colisión"
[HybridImageService] Escena clasificada como conceptual/fantasía. Generando imagen IA vía Google Flow Bridge para escena 3...
[FlowBridge] Tarea encolada: flow_1721234567_ab3x9f (Job: a1b2c3d4, Escena: 3)
[Short-IA] (extensión) Prompt escrito en editor Slate.js
[Short-IA] (extensión) Imagen detectada en galería de Flow
[FlowBridge] Tarea completada exitosamente: flow_1721234567_ab3x9f
[FlowImageService] Imagen generada con éxito vía Google Flow: temp/a1b2c3d4.../broll/escena_3_flow.png
```

---

## 4. Instalación de la extensión Chrome

1. Abre Chrome y ve a `chrome://extensions`.
2. Activa el **Modo desarrollador** (toggle superior derecho).
3. Haz clic en **"Cargar sin empaquetar"** y selecciona la carpeta `tools/chrome-extension/`.
4. Abre una pestaña con [Google Labs Flow](https://labs.google/fx/tools/flow) y mantenla abierta.
5. El overlay de Short-IA aparecerá en la esquina inferior derecha mostrando el estado de conexión.

> [!TIP]
> No es necesario que la pestaña de Google Flow esté activa en primer plano. El navegador puede estar minimizado o con otra pestaña activa mientras el pipeline corre en background.

---

## 5. Configuración en `.env`

```env
# Proveedor de B-Roll. Opciones: pexels | pixabay | gemini | google-flow | hybrid
IMAGE_PROVIDER=hybrid
```

Cuando `IMAGE_PROVIDER=google-flow`, **todas** las escenas usan Google Flow (con fallback a Pexels si la extensión falla).

Cuando `IMAGE_PROVIDER=hybrid`, la IA clasifica cada escena y aplica la jerarquía descrita en la sección 3.

---

## 6. Configuración desde la WebUI

En **Configuración → Proveedor Img/Video B-Roll** puedes seleccionar:

| Opción | Valor | Descripción |
|---|---|---|
| Pexels Stock | `pexels` | Videos/fotos reales de Pexels (con fallback Pixabay/Picsum) |
| Pixabay Stock | `pixabay` | Videos/fotos reales de Pixabay |
| Gemini Image (Generativo) | `gemini` | Todas las escenas generadas con Gemini API |
| Google Flow Bridge (Chrome Ext) | `google-flow` | Todas las escenas generadas vía extensión de Chrome |
| Híbrido (Stock video, fallback IA) | `hybrid` | IA clasifica cada escena: stock real o imagen generativa |

---

## 7. Timeouts y robustez

| Evento | Timeout | Comportamiento |
|---|---|---|
| Extensión sin responder al backend | 15 s | `isExtensionOnline()` retorna `false` → usa Gemini API |
| Tarea sin completar por la extensión | 3 min | `FlowBridgeService` rechaza la promesa → `FlowImageService` usa stock fallback |
| Generación en Google Flow | 2.5 min | La extensión aborta la espera y reporta error al backend |

---

## 8. Relación con otros documentos

- **[pipeline.md](./pipeline.md)** — Paso 3 (Adquisición de B-Roll): describe el contexto general del paso donde se usa este módulo.
- **[architecture.md](./architecture.md)** — Sección 3B (Diseño Extensible de Proveedores): menciona el sistema de fábricas de proveedores de imagen.
- **[api-keys.md](./api-keys.md)** — Configuración de `GEMINI_API_KEY` usada como fallback cuando la extensión está offline.
