export interface TranslationDictionary {
  [key: string]: string | TranslationDictionary;
}

/**
 * Resuelve una traducción a partir de una ruta de clave (ej. 'createJob.title')
 * sobre un diccionario principal con soporte opcional de diccionario fallback
 * e interpolación de variables {paramKey}.
 */
export function resolveTranslation(
  dictionary: TranslationDictionary | Record<string, any>,
  keyPath: string,
  params?: Record<string, string | number | boolean>,
  fallbackDictionary?: TranslationDictionary | Record<string, any>,
): string {
  if (!keyPath) {
    return '';
  }

  const keys = keyPath.split('.');
  let current: any = dictionary;

  for (const k of keys) {
    if (current && typeof current === 'object' && k in current) {
      current = current[k];
    } else {
      current = undefined;
      break;
    }
  }

  // Fallback si no se encontró en el diccionario primario
  if (current === undefined && fallbackDictionary) {
    let fbCurrent: any = fallbackDictionary;

    for (const fk of keys) {
      if (fbCurrent && typeof fbCurrent === 'object' && fk in fbCurrent) {
        fbCurrent = fbCurrent[fk];
      } else {
        fbCurrent = undefined;
        break;
      }
    }

    current = fbCurrent;
  }

  // Si no se encuentra ni en el principal ni en el fallback, retornar la clave tal cual
  if (typeof current !== 'string') {
    return keyPath;
  }

  // Interpolación de parámetros {param}
  if (params && typeof params === 'object') {
    let result = current;

    for (const [paramKey, paramVal] of Object.entries(params)) {
      result = result.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(paramVal));
    }

    return result;
  }

  return current;
}
