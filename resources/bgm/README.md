# Carpeta de Recursos: Música de Fondo (BGM)

Coloca en este directorio los archivos de música en formato `.mp3` correspondientes a cada tono del guión.

El pipeline mapea automáticamente el tono del video (`tone`) a los archivos de audio de la siguiente manera:

* **Tono Educativo / Informativo:** `inspiring.mp3` (BGM motivador, sutil e inspirador)
* **Tono Enérgico / Divertido:** `happy.mp3` (BGM alegre, dinámico y movido)
* **Tono Dramático / Serio:** `dramatic.mp3` (BGM misterioso, tenso o solemne)
* **Tono por Defecto (si no coincide o no se especifica):** `inspiring.mp3`

### Requisitos:
1. Formato: `.mp3`
2. Volumen de mezcla recomendado: La música será atenuada mediante **sidechaincompress** (autoducking) tomando como control la locución de voz principal, por lo que es preferible utilizar pistas de fondo instrumentales (sin voces).
