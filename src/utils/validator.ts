import { z } from 'zod';
import { Guion } from '../types/script.types';
import { logger } from './logger';

// Schema Zod para validar estrictamente el JSON del guión
const EscenaSchema = z.object({
  id: z.number().int().positive(),
  texto_voz: z.string().min(10, 'El texto de voz es demasiado corto'),
  texto_pantalla: z.string().min(1),
  texto_subtitulo: z.string().optional(),
  director_notes: z.string().optional(),
  emocion_predominante: z.string().optional(),
  descripcion_visual_broll: z.string().min(10),
  broll_keywords: z.string().optional(),
  duracion_escena_segundos: z.number().positive().max(60),
});

const EntregablePlataformaSchema = z.object({
  titulo: z.string(),
  descripcion: z.string(),
  tags: z.array(z.string()).optional(),
  hashtags: z.array(z.string()).optional(),
});

const EntregablesSchema = z.object({
  youtube: EntregablePlataformaSchema.optional(),
  tiktok: EntregablePlataformaSchema.optional(),
  instagram: EntregablePlataformaSchema.optional(),
  facebook: EntregablePlataformaSchema.optional(),
});

const GuionSchema = z.object({
  meta: z.object({
    duracion_estimada_segundos: z.number().positive(),
    tono: z.string().min(1),
    idioma: z.string().optional(),
    plataforma: z.string().optional(),
    audio_profile: z.string().optional(),
    scene_context: z.string().optional(),
    angulo_narrativo: z.string().optional(),
    conclusion_clave: z.string().optional(),
  }),
  escenas: z
    .array(EscenaSchema)
    .min(1, 'El guión debe tener al menos una escena')
    .max(20, 'El guión no puede tener más de 20 escenas'),
  entregables: EntregablesSchema.optional(),
});

export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  errors?: string[];
}

export function validateGuion(raw: unknown): ValidationResult<Guion> {
  let target = raw;

  if (target && typeof target === 'object' && !Array.isArray(target)) {
    const obj = target as Record<string, any>;

    // Si el LLM envolvió el guión en una clave principal (ej. { "guion": { ... } } o { "data": { ... } })
    if (!obj['escenas'] && !obj['scenes']) {
      const wrapperKey = ['guion', 'script', 'data', 'result', 'video_script'].find(
        (key) => obj[key] && typeof obj[key] === 'object',
      );

      if (wrapperKey) {
        target = obj[wrapperKey];
      }
    }

    // Si el LLM usó la clave 'scenes' en inglés
    const currentObj = target as Record<string, any>;

    if (!currentObj['escenas'] && Array.isArray(currentObj['scenes'])) {
      currentObj['escenas'] = currentObj['scenes'];
    }
  }

  const result = GuionSchema.safeParse(target);

  if (result.success) {
    const data = result.data as Guion;
    data.escenas = data.escenas.map((escena) => sanitizeSceneTexts(escena));

    return { success: true, data };
  }

  const errors = result.error.errors.map((e) => `[${e.path.join('.')}] ${e.message}`);

  return { success: false, errors };
}

/**
 * Limpia y corrige los textos de la escena:
 * - Quita signos menor/mayor (< >) si el LLM encerró el texto entre ellos.
 * - Asegura que 'texto_subtitulo' contenga la narración completa limpia sin corchetes,
 *   corrigiendo automáticamente si el LLM lo confundió con 'texto_pantalla' o lo truncó.
 */
export function sanitizeSceneTexts<
  T extends { texto_voz: string; texto_subtitulo?: string; texto_pantalla?: string },
>(escena: T): T {
  let textoVoz = (escena.texto_voz || '').trim();

  if (textoVoz.startsWith('<') && textoVoz.endsWith('>')) {
    textoVoz = textoVoz.substring(1, textoVoz.length - 1).trim();
  }

  textoVoz = textoVoz.replace(/^<+|>+$/g, '').trim();

  const cleanedNarration = textoVoz
    .replace(/\[.*?\]/g, '')
    .replace(/<.*?>/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const subInput = (escena.texto_subtitulo || '').trim();
  const panInput = (escena.texto_pantalla || '').trim();

  const subWords = subInput ? subInput.split(/\s+/).length : 0;
  const cleanWords = cleanedNarration ? cleanedNarration.split(/\s+/).length : 0;

  const isSubInvalid =
    !subInput ||
    (panInput.length > 0 && subInput.toUpperCase() === panInput.toUpperCase()) ||
    (cleanWords > 4 && subWords < cleanWords * 0.6);

  const finalSubtitulo = isSubInvalid ? cleanedNarration : subInput;

  return {
    ...escena,
    texto_voz: textoVoz,
    texto_subtitulo: finalSubtitulo,
  };
}

/**
 * Valida que la diferencia entre duración planificada y real
 * no supere el umbral dado (por defecto 15%).
 */
export function validateAudioDuration(
  plannedSeconds: number,
  realMs: number,
  thresholdPercent = 15,
): { valid: boolean; diffPercent: number } {
  const realSeconds = realMs / 1000;
  const diffPercent = (Math.abs(realSeconds - plannedSeconds) / plannedSeconds) * 100;
  return {
    valid: diffPercent <= thresholdPercent,
    diffPercent: Math.round(diffPercent * 100) / 100,
  };
}

/**
 * Parsea de forma segura un string JSON devuelto por un LLM.
 * Soporta limpieza de markdown, reparación de comas colgadas,
 * escapes de control y recuperación de JSON ligeramente truncado.
 */
export function safeParseJSON(text: string): unknown {
  if (!text || typeof text !== 'string') {
    throw new Error('La respuesta del LLM está vacía o no es una cadena válida.');
  }

  // 1. Limpieza de bloques markdown
  let cleaned = text.trim();
  cleaned = cleaned
    .replace(/^```(?:json)?\s*/gi, '')
    .replace(/\s*```$/gi, '')
    .trim();

  // 2. Intento directo
  try {
    return JSON.parse(cleaned);
  } catch {
    // 3. Extraer desde la primera '{' hasta la última '}'
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');

    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const extracted = cleaned.substring(firstBrace, lastBrace + 1);
      try {
        return JSON.parse(extracted);
      } catch {
        // 4. Intentar saneamiento de errores comunes de sintaxis LLM
        // - Quitar comas finales antes de } o ]
        // - Reemplazar caracteres de control o saltos de línea sin escapar en cadenas
        const sanitized = extracted
          .replace(/,\s*([\}\]])/g, '$1')
          .replace(/[\u0000-\u001F]+/g, (match) => {
            if (match === '\n') return '\\n';
            if (match === '\r') return '\\r';
            if (match === '\t') return '\\t';
            return '';
          });

        try {
          return JSON.parse(sanitized);
        } catch {
          // Continuar al intento de recuperación de truncado
        }
      }
    }

    // 5. Intentar auto-cerrar JSON truncado si empezó con '{'
    if (firstBrace !== -1) {
      let partial = cleaned.substring(firstBrace);
      // Eliminar residuos de markdown al final
      partial = partial.replace(/```.*$/s, '').trim();
      partial = partial.replace(/,\s*$/, '');

      let openBraces = 0;
      let openBrack = 0;
      let inString = false;
      let escape = false;

      for (let i = 0; i < partial.length; i++) {
        const char = partial[i];
        if (escape) {
          escape = false;
          continue;
        }
        if (char === '\\') {
          escape = true;
          continue;
        }
        if (char === '"') {
          inString = !inString;
          continue;
        }
        if (!inString) {
          if (char === '{') openBraces++;
          else if (char === '}') openBraces--;
          else if (char === '[') openBrack++;
          else if (char === ']') openBrack--;
        }
      }

      // Si terminó a mitad de una cadena, cerrar comilla
      if (inString) {
        partial += '"';
      }

      // Quitar comas sobrantes antes de cerrar estructuras
      partial = partial.replace(/,\s*$/, '');

      // Cerrar corchetes y llaves pendientes
      while (openBrack > 0) {
        partial += ']';
        openBrack--;
      }
      while (openBraces > 0) {
        partial += '}';
        openBraces--;
      }

      try {
        return JSON.parse(partial);
      } catch {
        // Falla final
      }
    }

    // Registrar el texto crudo completo en logs para análisis post-mortem
    logger.error(
      `[safeParseJSON] Error al parsear JSON del LLM (Longitud: ${text.length} caracteres).\nContenido completo:\n${text}`,
    );

    throw new Error(`La respuesta del LLM no contiene JSON válido: ${cleaned.slice(0, 300)}...`);
  }
}
