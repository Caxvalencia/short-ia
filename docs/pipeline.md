# Funcionamiento del Pipeline de Generación (Paso a Paso)

El pipeline de **Short-IA** consta de 6 módulos secuenciales que transforman una idea o tema inicial en un video vertical completo con audio locutado, videos de B-roll sincronizados y subtítulos animados.

---

## Módulo 1: Generación del Guión (Paso 1)

- **Entrada**: Un tema en texto plano (ej: _"La increíble vida de las hormigas"_).
- **Lógica**: Envía el tema al LLM configurado (Gemini 2.5-flash por defecto) utilizando instrucciones de sistema estrictas y las opciones del job (`target_duration_seconds`, `num_scenes`, formato/plataforma). El LLM devuelve un formato JSON estructurado con:
  - Metadatos (duración estimada, tono, idioma).
  - Lista de escenas (cada una con guión hablado, texto corto para pantalla y sugerencia de descripción visual para B-roll).
- **Salida**: Registro del guión en base de datos SQLite y transición del job a `step1_done`.

---

## Módulo 2: Audio TTS con Gemini (Paso 2)

- **Entrada**: Escenas estructuradas del Paso 1.
- **Lógica**:
  1. Envía el texto de voz de cada escena a la API de Gemini configurando la modalidad de salida como `AUDIO` (PCM 16-bit 24kHz mono little-endian).
  2. Guarda los bytes en Base64 en disco y utiliza **FFmpeg** para convertirlos a un archivo `.mp3` final optimizado (`-f s16le -ar 24000 -ac 1`).
  3. Ejecuta **ffprobe** de manera interna para obtener la duración exacta del audio generado al milisegundo.
  4. **Validación del 15%**: Compara la duración real del audio con la estimada por el LLM. Si la diferencia es mayor al 15%, reajusta automáticamente la duración planificada de la escena en el guión final para asegurar una sincronización visual óptima.
- **Salida**: Archivos de audio individuales en `temp/{job_id}/audio/escena_{n}.mp3` y actualización a `step2_done`.

---

## Módulo 3: Adquisición de B-Roll (Paso 3)

- **Entrada**: Descripciones visuales del guión.
- **Proveedor seleccionable**: Configurado por `IMAGE_PROVIDER` en `.env` o por el formulario de creación en la WebUI. Opciones: `hybrid` (Recomendado), `google-flow`, `gemini`, `pexels`, `pixabay`, `unsplash`, `nasa`, `coverr`, `local`.
- **Lógica por proveedor**:
  1. **`hybrid`** _(Recomendado — Modo Híbrido Multimodular e Inteligente)_:
     - **Clasificación por IA**: Cada escena es analizada por el LLM Gemini y clasificada autónomamente en 3 categorías:
       - **`AI`** (Fantasía, abstracto, ciencia ficción, diagramas teóricos) $\rightarrow$ **Google Flow Bridge** (Chrome Ext) $\rightarrow$ **Gemini API**.
       - **`NASA`** (Cosmos, planetas, galaxias, cohetes, astrofísica) $\rightarrow$ **NASA Library API** (videos/fotos oficiales en HD).
       - **`STOCK`** (Mundo físico real, personas, ciudades, trabajo) $\rightarrow$ **Pexels** $\rightarrow$ **Pixabay** $\rightarrow$ **Coverr** $\rightarrow$ **Unsplash**.
     - **Control Anti-Repetición**: Si se detectan 2 imágenes estáticas consecutivas, el algoritmo fuerza la búsqueda de video de stock real para garantizar dinamismo constante.
  2. **`pexels`**: Traduce la descripción a keywords en inglés con Gemini, busca videos en Pexels, con fallback a Pixabay (videos/fotos HD), Coverr, NASA, Unsplash y finalmente Picsum Photos.
  3. **`pixabay`**: Consulta la API oficial de Pixabay (`lang=es/en`), priorizando la orientación (`vertical` para 9:16, `horizontal` para 16:9), con fallback a fotos HD de Pixabay y resiliencia de red.
  4. **`nasa`**: Busca videos y fotografías espaciales, astronómicas y científicas en la API libre de la NASA.
  5. **`unsplash`**: Busca fotografías HD verticales profesionales en Unsplash.
  6. **`coverr`**: Busca clips de video HD/4K de calidad cinematográfica en Coverr.co.
  7. **`gemini`**: Genera una imagen por escena usando `GEMINI_API_KEY` y `GEMINI_IMAGE_MODEL`.
  8. **`google-flow`**: Genera imágenes vía extensión de Chrome conectada a Google Labs Flow (gratis).
  9. **`local`**: Material subido manualmente desde la WebUI.
- **Robustez de Red**: Cadena de fallbacks extendida: Pexels → Pixabay → Coverr → NASA → Unsplash → Picsum Photos.
- **Salida**: Clips multimedia en `temp/{job_id}/broll/escena_{n}.[mp4/jpg/png]` y actualización a `step3_done`.

Ver [architecture.md](./architecture.md) y [flow-bridge.md](./flow-bridge.md) para más detalles.

---

## Módulo 4: Subtítulos con Timestamps (Paso 4)

- **Entrada**: Audios reales generados en el Paso 2 y textos del guión.
- **Lógica**:
  1. Si hay una API Key de OpenAI configurada, utiliza **Whisper API** con granularidad de palabra por palabra para obtener los timestamps exactos.
  2. Si no, utiliza el algoritmo de **Alineación Heurística Proporcional**:
     - Limpia el texto de signos de puntuación y divide el texto de la escena en palabras.
     - Mide la longitud en caracteres de cada palabra en relación al total del texto.
     - Distribuye proporcionalmente la duración real del audio (en ms) entre cada palabra.
     - Agrupa las palabras en bloques de lectura rápida configurables.
  3. Genera archivos `.srt` por escena y compila archivos globales `consolidado.srt` y `consolidado.ass` con estilo configurable: fuente, tamaño, posición, colores, outline, mayúsculas y palabras por bloque.
- **Salida**: Archivos `.srt` individuales y globales en `temp/{job_id}/subtitles/`, actualizando a `step4_done`.

---

## Módulo 5: Pre-procesamiento de B-Roll con FFmpeg (Paso 5)

- **Entrada**: Recursos multimedia descargados en el Paso 3 y duraciones reales del Paso 2.
- **Lógica**: Utiliza FFmpeg para homogeneizar todos los recursos y evitar fallos de formato en la concatenación final.
  - **Video**: Escala y recorta al formato elegido (`9:16`, `16:9` o `1:1`) usando filtros de relación de aspecto (`scale` y `crop`). Codifica a `H.264`, fuerza `30 fps` e `yuv420p`, remueve pistas de audio originales (`-an`) y recorta la duración exacta (`-t`). Si el video de stock es más corto que la locución, aplica `-stream_loop -1` en la entrada para hacer bucle continuo del video de forma limpia.
  - **Imagen (Fotos/Picsum)**: Utiliza `-loop 1` para convertir la imagen fija en un clip de video de la duración exacta con las mismas dimensiones y tasa de fotogramas.
- **Salida**: Videos preprocesados listos para unir en `temp/{job_id}/preprocess/escena_{n}.mp4` y actualización a `step5_done`.

---

## Módulo 6: Renderizado Final (Paso 6)

- **Entrada**: Clips preprocesados, audios y subtítulos consolidados.
- **Lógica**:
  1. **Assemble**: Mezcla el video preprocesado y el audio de narración de cada escena de forma súper rápida, copiando el flujo de video (`-c:v copy`) y convirtiendo el audio a AAC (`-c:a aac`).
  2. **Concat**: Une todos los clips de escenas ensambladas en una sola pista utilizando el demuxer `concat` de FFmpeg (`-c copy`) de manera instantánea y sin pérdida de calidad.
  3. **BGM Resolving & Burn Subtitles**: Resuelve la música de fondo (BGM) de forma dinámica. Si el modo es `freesound`, busca e introduce pistas instrumentales utilizando la API de Freesound basadas en el tono del video. Si es `tone`, `random` o `specific`, utiliza archivos locales desde `resources/bgm/`. Luego, quema el archivo `consolidado.ass` usando el filtro `subtitles` de FFmpeg y mezcla el BGM.
  4. **Persistencia y Limpieza**: Guarda `output/{job_id}.mp4` y `output/{job_id}_clean.mp4`, actualiza el estado del job a `done` y elimina temporales. El video limpio permite re-renderizar subtítulos/BGM sin rehacer guion/audio/B-roll.
- **Salida**: Video final listo en `output/{job_id}.mp4`.

---

## Documentación relacionada

| Documento                              | Descripción                                  |
| -------------------------------------- | -------------------------------------------- |
| [flow-bridge.md](./flow-bridge.md)     | Módulo Google Flow Bridge (extensión Chrome) |
| [api-reference.md](./api-reference.md) | Referencia completa de la API REST           |
| [data-types.md](./data-types.md)       | Tipos TypeScript y estructura del guión JSON |
| [architecture.md](./architecture.md)   | Arquitectura y base de datos                 |
| [setup.md](./setup.md)                 | Instalación y variables de entorno           |
