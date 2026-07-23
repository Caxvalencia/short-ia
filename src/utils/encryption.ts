import crypto from 'crypto';

// Clave derivada para AES-256-GCM. Si no existe APP_SECRET, usamos una semilla consistente basada en el entorno.
const SECRET_SEED = process.env['APP_SECRET'] || 'short-ia-secure-encryption-key-2026';
const ENCRYPTION_KEY = crypto.createHash('sha256').update(SECRET_SEED).digest();
const ALGORITHM = 'aes-256-gcm';

/**
 * Encripta un texto usando AES-256-GCM.
 * Retorna una cadena codificada en formato hex: iv:authTag:encryptedData
 */
export function encryptText(text: string): string {
  if (!text) return '';

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);

  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');

  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

/**
 * Desencripta una cadena formateada como iv:authTag:encryptedData.
 * Si el texto no está encriptado (por ejemplo legado o plano), lo devuelve directamente.
 */
export function decryptText(encryptedText: string): string {
  if (!encryptedText) return '';

  const parts = encryptedText.split(':');

  if (parts.length !== 3) {
    // No cumple con el formato encriptado, devolver texto tal cual
    return encryptedText;
  }

  try {
    const [ivHex, authTagHex, encryptedDataHex] = parts;
    const iv = Buffer.from(ivHex!, 'hex');
    const authTag = Buffer.from(authTagHex!, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encryptedDataHex!, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  } catch (err) {
    // Si falla la desencripción, retornar original por compatibilidad
    return encryptedText;
  }
}
