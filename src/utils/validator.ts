import { z } from 'zod';
import { Guion } from '../types/script.types';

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

/**
 * Valida el JSON del guión usando Zod.
 * Retorna los datos tipados si es válido, o una lista de errores.
 */
export function validateGuion(raw: unknown): ValidationResult<Guion> {
  const result = GuionSchema.safeParse(raw);
  if (result.success) {
    return { success: true, data: result.data as Guion };
  }
  const errors = result.error.errors.map((e) => `[${e.path.join('.')}] ${e.message}`);
  return { success: false, errors };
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
 * Parsea de forma segura un string JSON.
 * Extrae el JSON de respuestas de LLM que pueden tener texto adicional.
 */
export function safeParseJSON(text: string): unknown {
  // Intentar parsear directo
  try {
    return JSON.parse(text);
  } catch {
    // Buscar el primer bloque JSON en el texto (por si el LLM añadió texto)
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[0]);
      } catch {
        throw new Error(
          `No se pudo parsear el JSON del guión. Respuesta recibida:\n${text.slice(0, 500)}`,
        );
      }
    }
    throw new Error(`La respuesta del LLM no contiene JSON válido:\n${text.slice(0, 500)}`);
  }
}
