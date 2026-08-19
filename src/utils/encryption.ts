import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { getDataDir } from './paths';

const ALGORITHM = 'aes-256-gcm';
const DEFAULT_FALLBACK_SEED = 'short-ia-super-secret-key-change-this-in-production';

let cachedMasterSecret: string | null = null;

/**
 * Obtiene o auto-genera el APP_SECRET único de la instalación actual.
 * 1. Prioridad: process.env.APP_SECRET si está definido y no es el valor por defecto.
 * 2. Archivo persistente: data/.secret.
 * 3. Si no existe en disco, genera un token criptográfico seguro de 256 bits y lo guarda.
 */
export function getMasterSecret(): string {
  if (cachedMasterSecret) {
    return cachedMasterSecret;
  }

  const envSecret = process.env['APP_SECRET']?.trim();
  if (envSecret && envSecret !== DEFAULT_FALLBACK_SEED && envSecret.length >= 16) {
    cachedMasterSecret = envSecret;

    return cachedMasterSecret;
  }

  try {
    const secretFilePath = path.join(getDataDir(), '.secret');

    if (fs.existsSync(secretFilePath)) {
      const fileSecret = fs.readFileSync(secretFilePath, 'utf8').trim();
      if (fileSecret && fileSecret.length >= 16) {
        cachedMasterSecret = fileSecret;
        return cachedMasterSecret;
      }
    }

    // Auto-generar una nueva clave criptográfica de 256 bits (64 caracteres hex)
    const newSecret = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretFilePath, newSecret, { encoding: 'utf8', mode: 0o600 });
    cachedMasterSecret = newSecret;
    return cachedMasterSecret;
  } catch {
    // Fallback de emergencia si el sistema de archivos tuviera problemas de permisos
    cachedMasterSecret = envSecret || DEFAULT_FALLBACK_SEED;
    return cachedMasterSecret;
  }
}

/**
 * Deriva una clave de 32 bytes (256 bits) a partir de cualquier secreto usando SHA-256.
 */
function deriveKey(secret?: string): Buffer {
  const seed = secret || getMasterSecret();

  return crypto.createHash('sha256').update(seed).digest();
}

/**
 * Encripta un texto usando AES-256-GCM.
 * Retorna una cadena codificada en formato hex: iv:authTag:encryptedData
 */
export function encryptText(text: string, customSecret?: string): string {
  if (!text) return '';

  const keyBuffer = deriveKey(customSecret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, keyBuffer, iv);

  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');

  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

/**
 * Desencripta una cadena formateada como iv:authTag:encryptedData.
 * Si el texto no está encriptado (por ejemplo legado o plano), lo devuelve directamente.
 */
export function decryptText(encryptedText: string, customSecret?: string): string {
  if (!encryptedText) return '';

  const parts = encryptedText.split(':');

  if (parts.length !== 3) {
    // No cumple con el formato encriptado, devolver texto tal cual
    return encryptedText;
  }

  try {
    const keyBuffer = deriveKey(customSecret);
    const [ivHex, authTagHex, encryptedDataHex] = parts;
    const iv = Buffer.from(ivHex!, 'hex');
    const authTag = Buffer.from(authTagHex!, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, keyBuffer, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encryptedDataHex!, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  } catch {
    // Si falla la desencripción con el secreto actual, retornar original
    return encryptedText;
  }
}

/**
 * Estructura del paquete de respaldo exportado.
 */
export interface AppBackupPayload {
  version: string;
  timestamp: string;
  appName: string;
  data: string; // JSON de configuraciones encriptado con AES-256-GCM
}
