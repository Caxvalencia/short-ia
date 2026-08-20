# Guía de API Keys y Variables Secretas

Este proyecto lee las credenciales desde `.env`. No subas `.env` a GitHub ni pegues keys en el frontend. Usa `.env.example` solo como plantilla.

## Resumen de Variables

| Variable              | Para qué sirve                                                                    | Dónde conseguirla   |
| --------------------- | --------------------------------------------------------------------------------- | ------------------- |
| `GEMINI_API_KEY`      | Guion con Gemini, Gemini TTS, generación de imágenes IA y extracción de keywords. | Google AI Studio    |
| `OPENAI_API_KEY`      | LLM OpenAI y subtítulos con Whisper si está configurado.                          | OpenAI Platform     |
| `OPEN_ROUTER_API_KEY` | Acceso a modelos vía OpenRouter.                                                  | OpenRouter          |
| `ELEVENLABS_API_KEY`  | TTS ElevenLabs si se implementa/activa ese proveedor.                             | ElevenLabs          |
| `PEXELS_API_KEY`      | Videos/fotos stock desde Pexels.                                                  | Pexels API          |
| `PIXABAY_API_KEY`     | Fallback de videos stock desde Pixabay.                                           | Pixabay API         |
| `UNSPLASH_API_KEY`    | Fotografías HD verticales de alta definición desde Unsplash.                      | Unsplash Developers |
| `FREESOUND_API_KEY`   | Descarga dinámica de música de fondo (BGM) desde Freesound.org según el tono.     | Freesound.org API   |

> [!NOTE]
> Los proveedores **NASA Library** (`nasa`) y **Coverr** (`coverr`) **no requieren ninguna API key** y funcionan de forma 100% libre e ilimitada de forma nativa.

## Gemini / Google AI Studio

1. Abre <https://aistudio.google.com/app/apikey>.
2. Inicia sesión con tu cuenta de Google.
3. Crea una API key nueva.
4. Copia el valor en `GEMINI_API_KEY`.
5. Si vas a generar imágenes con Gemini IA, deja `IMAGE_PROVIDER=gemini` o selecciónalo desde el frontend.

Referencia oficial: Google indica crear la key desde AI Studio API Keys y copiarla a las variables de entorno.  
Docs: <https://ai.google.dev/gemini-api/docs/api-key>

Modelo recomendado para imágenes:

```ini
GEMINI_IMAGE_MODEL=gemini-3.1-flash-image
```

## OpenAI

1. Abre <https://platform.openai.com/api-keys>.
2. Inicia sesión o crea una cuenta.
3. Crea una secret key de proyecto.
4. Copia el valor en `OPENAI_API_KEY`.

Referencia oficial: OpenAI documenta la creación de credenciales/API keys para llamadas a la API.  
Docs: <https://developers.openai.com/api/reference/overview/>

## OpenRouter

1. Abre <https://openrouter.ai/settings/keys>.
2. Inicia sesión.
3. Crea una API key.
4. Copia el valor en `OPEN_ROUTER_API_KEY`.
5. Define el modelo en `OPEN_ROUTER_MODEL`.

Referencia oficial: OpenRouter autentica llamadas con Bearer tokens/API keys.  
Docs: <https://openrouter.ai/docs/api/reference/authentication>

## ElevenLabs

1. Abre <https://elevenlabs.io/app/settings/api-keys>.
2. Inicia sesión.
3. Crea una API key.
4. Copia el valor en `ELEVENLABS_API_KEY`.
5. Copia el ID de voz que quieras usar en `ELEVENLABS_VOICE_ID`.

Referencia oficial: ElevenLabs usa API keys para autenticar cada request.  
Docs: <https://elevenlabs.io/docs/api-reference/authentication>

## Pexels

1. Abre <https://www.pexels.com/api/>.
2. Crea o inicia sesión en una cuenta Pexels.
3. Solicita tu API key.
4. Copia el valor en `PEXELS_API_KEY`.

Referencia oficial: Pexels permite pedir una API key con una cuenta y usarla en el header `Authorization`.  
Docs: <https://www.pexels.com/api/documentation/>

## Pixabay

1. Abre <https://pixabay.com/api/docs/>.
2. Inicia sesión en Pixabay.
3. Busca tu key en la sección de API/documentación de tu cuenta.
4. Copia el valor en `PIXABAY_API_KEY`.

Referencia oficial: Pixabay documenta su API REST para buscar imágenes y videos.  
Docs: <https://pixabay.com/api/docs/>

## Unsplash

1. Abre <https://unsplash.com/developers>.
2. Registra una nueva aplicación para desarrolladores.
3. Copia el valor de **Access Key** e inyéctalo en `UNSPLASH_API_KEY`.

Referencia oficial: Unsplash autentica peticiones vía `Authorization: Client-ID ACCESS_KEY`.  
Docs: <https://unsplash.com/documentation>

## Freesound

1. Abre <https://freesound.org/apiv2/apply>.
2. Crea una cuenta en Freesound.org e inicia sesión.
3. Solicita credenciales para una nueva aplicación API.
4. Copia el valor de la columna **Client secret/Api key** en `FREESOUND_API_KEY`.

## Licencia Comercial de Producto (Gumroad)

La aplicación integra un sistema de licenciamiento y activación comercial a través de **Gumroad**.

1. Adquiere tu clave de licencia en la tienda de **Gumroad**.
2. Ingresa el serial en la sección **Ajustes > Licencia Comercial de Producto** en la interfaz de usuario.
3. La aplicación valida el serial contra `api.gumroad.com` y lo almacena **cifrado con AES-256-GCM** en la base de datos local SQLite (`system_settings`).
4. **Modo Desarrollo:** En entornos de desarrollo (`NODE_ENV=development`), se puede activar con la clave de prueba `DEV-TEST-LICENSE`.

## Recomendaciones de Seguridad

- No compartas `.env` ni exportes de copias de seguridad sin contraseña.
- Rota cualquier key que hayas pegado por error en chats, issues o commits.
- Usa límites de gasto/cuota cuando el proveedor lo permita.
- Usa keys separadas por ambiente: desarrollo, staging y producción.
- Si usas Docker, monta `.env` localmente con `env_file` como hace `docker-compose.yml`.
- En copias de seguridad cifradas, utiliza una contraseña segura si vas a restaurar en otro equipo.
