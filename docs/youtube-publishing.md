# Guía Paso a Paso: Configuración de la Publicación Automática en YouTube

Esta guía te guiará detalladamente para configurar las credenciales de **Google Cloud** y habilitar la publicación automática de tus videos generados en tu canal de YouTube (Shorts) directamente desde la interfaz de **Short-IA**.

---

## Paso 1: Crear un Proyecto en Google Cloud

1. Abre la consola de [Google Cloud Console](https://console.cloud.google.com/).
2. Inicia sesión con la cuenta de Google donde tienes el canal de YouTube (o con cualquier cuenta de desarrollador).
3. Haz clic en el selector de proyectos en la parte superior izquierda y presiona **"New Project"**.
4. Escribe un nombre descriptivo para tu proyecto (por ejemplo, `Short-IA-Publisher`) y haz clic en **"Create"**.

---

## Paso 2: Habilitar la API de YouTube

1. Con tu nuevo proyecto seleccionado, ve al menú lateral izquierdo y selecciona **APIs & Services > Library**.
2. En la barra de búsqueda del catálogo, escribe:
   `YouTube Data API v3`
3. Haz clic sobre el resultado correspondiente y presiona el botón **"Enable"**.

---

## Paso 3: Configurar la Pantalla de Consentimiento (OAuth Consent Screen)

Antes de crear las credenciales, Google requiere configurar cómo se presentará la pantalla de inicio de sesión.

1. Ve a **APIs & Services > OAuth consent screen**.
2. En **User Type**, selecciona **"External"** (para poder autenticar tu cuenta de prueba) y presiona **"Create"**.
3. Completa los datos obligatorios de la aplicación:
   * **App name:** `Short-IA`
   * **User support email:** Selecciona tu correo electrónico.
   * **Developer contact information:** Coloca tu correo electrónico.
4. Presiona **"Save and Continue"**.
5. **Scopes (Permisos):**
   * Presiona **"Add or Remove Scopes"**.
   * Busca y selecciona los siguientes permisos:
     * `.../auth/youtube.upload` (Para poder subir videos en tu nombre).
     * `.../auth/youtube.readonly` (Para leer la información básica de tu canal y mostrarla en la cabecera).
   * Haz clic en **"Update"** y luego en **"Save and Continue"**.
6. **Test Users (Usuarios de Prueba) — CRÍTICO:**
   * Dado que tu aplicación de Google Cloud estará en modo *Testing* (no verificada por Google), por seguridad solo se permitirá el acceso a los correos que añadas en esta sección.
   * Presiona **"Add Users"** e ingresa **el correo electrónico del canal de YouTube donde vas a publicar los videos**.
   * Presiona **"Save and Continue"** y finaliza el asistente.

---

## Paso 4: Crear Credenciales de Cliente OAuth 2.0

1. Ve al menú lateral izquierdo y haz clic en **APIs & Services > Credentials**.
2. En la parte superior, haz clic en **"+ Create Credentials"** y selecciona **"OAuth client ID"**.
3. En **Application type**, selecciona **"Web application"**.
4. En **Name**, ponle algo descriptivo (ej. `Short-IA Client`).
5. En la sección **"Authorized redirect URIs"**, haz clic en **"+ Add URI"** e ingresa exactamente la siguiente URL:
   ```text
   http://localhost:3030/api/publish/youtube/callback
   ```
   *(Si has cambiado el puerto `PORT` en tu archivo `.env`, asegúrate de actualizar el puerto `3030` por el tuyo en la URL).*
6. Presiona **"Create"**.
7. Te aparecerá una ventana emergente con tu **Your Client ID** y **Your Client Secret**. Cópialos.

---

## Paso 5: Configurar el archivo `.env` en Short-IA

Abre el archivo `.env` en la raíz de tu proyecto e ingresa las claves que obtuviste en el paso anterior:

```ini
# --- Configuración de Publicación en YouTube ---
YOUTUBE_CLIENT_ID=tu_client_id_obtenido_en_google_cloud.apps.googleusercontent.com
YOUTUBE_CLIENT_SECRET=tu_client_secret_obtenido_en_google_cloud
YOUTUBE_REDIRECT_URI=http://localhost:3030/api/publish/youtube/callback
```

---

## Paso 6: Iniciar Sesión y Publicar desde la UI

Una vez configuradas las variables de entorno, inicia el servidor:
```bash
npm run dev
```

1. **Vincular tu cuenta:**
   * Abre la WebUI (`http://localhost:3030`).
   * En la esquina superior derecha verás el indicador **YouTube: Desconectado**.
   * Haz clic sobre él. Se abrirá una pestaña emergente de Google.
   * Selecciona tu cuenta, presiona **"Continuar"** (Google te advertirá que la app no está verificada, haz clic en *Configuración Avanzada > Ir a Short-IA (no seguro)*) y concede los permisos de subida.
   * La pestaña se cerrará sola y el indicador pasará a verde mostrando **YouTube: [El nombre de tu canal]**.
2. **Subir videos:**
   * Crea un video de forma manual o automática.
   * Cuando el video esté renderizado con éxito en la sección de descarga, haz clic en el botón rojo **"Publicar en YouTube"**.
   * El video se subirá a YouTube Studio en segundo plano como **Privado** (para que puedas revisarlo y programarlo) con el título, descripción y etiquetas que generó la IA para YouTube en el entregable del script.
