# Funcionamiento del Pipeline de Generación (Paso a Paso)

El pipeline de **Short-IA** consta de 6 módulos secuenciales que transforman una idea o tema inicial en un video vertical completo con audio locutado, videos de B-roll sincronizados y subtítulos animados.

---

## Módulo 1: Generación del Guión (Paso 1)
* **Entrada**: Un tema en texto plano (ej: *"La increíble vida de las hormigas"*).
* **Lógica**: Envía el tema al LLM configurado (Gemini 2.5-flash por defecto) utilizando instrucciones de sistema estrictas y las opciones del job (`target_duration_seconds`, `num_scenes`, formato/plataforma). El LLM devuelve un formato JSON estructurado con:
  * Metadatos (duración estimada, tono, idioma).
  * Lista de escenas (cada una con guión hablado, texto corto para pantalla y sugerencia de descripción visual para B-roll).
* **Salida**: Registro del guión en base de datos SQLite y transición del job a `step1_done`.

---

## Módulo 2: Audio TTS con Gemini (Paso 2)
* **Entrada**: Escenas estructuradas del Paso 1.
* **Lógica**: 
  1. Envía el texto de voz de cada escena a la API de Gemini configurando la modalidad de salida como `AUDIO` (PCM 16-bit 24kHz mono little-endian).
  2. Guarda los bytes en Base64 en disco y utiliza **FFmpeg** para convertirlos a un archivo `.mp3` final optimizado (`-f s16le -ar 24000 -ac 1`).
  3. Ejecuta **ffprobe** de manera interna para obtener la duración exacta del audio generado al milisegundo.
  4. **Validación del 15%**: Compara la duración real del audio con la estimada por el LLM. Si la diferencia es mayor al 15%, reajusta automáticamente la duración planificada de la escena en el guión final para asegurar una sincronización visual óptima.
* **Salida**: Archivos de audio individuales en `temp/{job_id}/audio/escena_{n}.mp3` y actualización a `step2_done`.

---

## Módulo 3: Adquisición de B-Roll (Paso 3)
* **Entrada**: Descripciones visuales del guión.
* **Lógica**:
  1. **Traducción de keywords**: Envía la descripción visual en español a Gemini para extraer 2 o 3 palabras clave (keywords) en inglés muy descriptivas para stock de video.
  2. **Búsqueda en Pexels**: Consulta la API de videos de Pexels filtrando por orientación vertical. Si los encuentra, los descarga.
  3. **Búsqueda de imágenes en Pexels**: Si no hay videos relacionados, busca fotografías verticales en Pexels.
  4. **Gemini IA**: Si el proveedor visual seleccionado es `gemini`, genera una imagen nueva por escena usando `GEMINI_API_KEY` y `GEMINI_IMAGE_MODEL`.
  5. **Fallback Pixabay**: Si Pexels no está disponible o no encuentra resultados, intenta videos de Pixabay cuando `PIXABAY_API_KEY` está configurada.
  6. **Fallback Picsum**: Si no hay stock disponible o la llamada falla, descarga imágenes verticales de `picsum.photos` usando parámetros aleatorios para forzar variedad visual.
  7. **Material local**: El usuario puede reemplazar cualquier escena con upload local desde la WebUI o `--local-materials` en CLI.
* **Robustez de Red**: El servicio tiene configurados **timeouts de 60 segundos** en axios y captura de errores a nivel de stream de lectura. Si un video tarda en responder o la conexión falla, cambia automáticamente a la cadena Pixabay/Picsum para que el render continúe sin interrupción.
* **Salida**: Clips multimedia en `temp/{job_id}/broll/escena_{n}.[mp4/jpg]` y actualización a `step3_done`.

---

## Módulo 4: Subtítulos con Timestamps (Paso 4)
* **Entrada**: Audios reales generados en el Paso 2 y textos del guión.
* **Lógica**:
  1. Si hay una API Key de OpenAI configurada, utiliza **Whisper API** con granularidad de palabra por palabra para obtener los timestamps exactos.
  2. Si no, utiliza el algoritmo de **Alineación Heurística Proporcional**:
     * Limpia el texto de signos de puntuación y divide el texto de la escena en palabras.
     * Mide la longitud en caracteres de cada palabra en relación al total del texto.
     * Distribuye proporcionalmente la duración real del audio (en ms) entre cada palabra.
     * Agrupa las palabras en bloques de lectura rápida configurables.
  3. Genera archivos `.srt` por escena y compila archivos globales `consolidado.srt` y `consolidado.ass` con estilo configurable: fuente, tamaño, posición, colores, outline, mayúsculas y palabras por bloque.
* **Salida**: Archivos `.srt` individuales y globales en `temp/{job_id}/subtitles/`, actualizando a `step4_done`.

---

## Módulo 5: Pre-procesamiento de B-Roll con FFmpeg (Paso 5)
* **Entrada**: Recursos multimedia descargados en el Paso 3 y duraciones reales del Paso 2.
* **Lógica**: Utiliza FFmpeg para homogeneizar todos los recursos y evitar fallos de formato en la concatenación final.
  * **Video**: Escala y recorta al formato elegido (`9:16`, `16:9` o `1:1`) usando filtros de relación de aspecto (`scale` y `crop`). Codifica a `H.264`, fuerza `30 fps` e `yuv420p`, remueve pistas de audio originales (`-an`) y recorta la duración exacta (`-t`). Si el video de stock es más corto que la locución, aplica `-stream_loop -1` en la entrada para hacer bucle continuo del video de forma limpia.
  * **Imagen (Fotos/Picsum)**: Utiliza `-loop 1` para convertir la imagen fija en un clip de video de la duración exacta con las mismas dimensiones y tasa de fotogramas.
* **Salida**: Videos preprocesados listos para unir en `temp/{job_id}/preprocess/escena_{n}.mp4` y actualización a `step5_done`.

---

## Módulo 6: Renderizado Final (Paso 6)
* **Entrada**: Clips preprocesados, audios y subtítulos consolidados.
* **Lógica**:
  1. **Assemble**: Mezcla el video preprocesado y el audio de narración de cada escena de forma súper rápida, copiando el flujo de video (`-c:v copy`) y convirtiendo el audio a AAC (`-c:a aac`).
  2. **Concat**: Une todos los clips de escenas ensambladas en una sola pista utilizando el demuxer `concat` de FFmpeg (`-c copy`) de manera instantánea y sin pérdida de calidad.
  3. **BGM Resolving & Burn Subtitles**: Resuelve la música de fondo (BGM) de forma dinámica. Si el modo es `freesound`, busca e introduce pistas instrumentales utilizando la API de Freesound basadas en el tono del video. Si es `tone`, `random` o `specific`, utiliza archivos locales desde `resources/bgm/`. Luego, quema el archivo `consolidado.ass` usando el filtro `subtitles` de FFmpeg y mezcla el BGM.
  4. **Persistencia y Limpieza**: Guarda `output/{job_id}.mp4` y `output/{job_id}_clean.mp4`, actualiza el estado del job a `done` y elimina temporales. El video limpio permite re-renderizar subtítulos/BGM sin rehacer guion/audio/B-roll.
* **Salida**: Video final listo en `output/{job_id}.mp4`.
