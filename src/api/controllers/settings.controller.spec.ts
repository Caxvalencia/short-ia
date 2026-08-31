import { beforeEach, describe, expect, it } from 'vitest';
import { configService } from '../../services/config.service';
import { ConfigKey } from '../../shared';
import { decryptText, encryptText } from '../../utils/encryption';
import { SettingsController } from './settings.controller';

function createMockReqRes(body: any = {}) {
  const req: any = { body };
  let statusCode = 200;
  let jsonResponse: any = null;

  const res: any = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(data: any) {
      jsonResponse = data;
      return this;
    },
    getStatusCode: () => statusCode,
    getBody: () => jsonResponse,
  };

  return { req, res, getStatus: () => statusCode, getData: () => jsonResponse };
}

describe('SettingsController - Backup & Restore', () => {
  beforeEach(() => {
    // Configurar claves de prueba a través de configService
    configService.updateConfig({
      [ConfigKey.GEMINI_API_KEY]: 'AIzaSyValidGeminiKey123',
      [ConfigKey.YOUTUBE_CLIENT_SECRET]: 'GOCSPX-ValidYoutubeSecret456',
      [ConfigKey.YOUTUBE_CLIENT_ID]: '393940198906-test.apps.googleusercontent.com',
      [ConfigKey.OPEN_ROUTER_MODEL]: 'deepseek/deepseek-v4-flash',
    });
  });

  describe('exportBackup', () => {
    it('debe exportar un backup cifrado que al descifrarse contiene las claves en texto plano y en mayúsculas', () => {
      const { req, res, getData, getStatus } = createMockReqRes({});

      SettingsController.exportBackup(req, res);

      expect(getStatus()).toBe(200);
      const data = getData();
      expect(data.success).toBe(true);
      expect(data.backup).toBeDefined();
      expect(data.backup.version).toBe('1.0');

      // Descifrar el payload del backup con la clave maestra actual
      const decryptedJson = decryptText(data.backup.data);
      const cleanSettings = JSON.parse(decryptedJson);

      expect(cleanSettings[ConfigKey.GEMINI_API_KEY]).toBe('AIzaSyValidGeminiKey123');
      expect(cleanSettings[ConfigKey.YOUTUBE_CLIENT_SECRET]).toBe('GOCSPX-ValidYoutubeSecret456');
      expect(cleanSettings[ConfigKey.YOUTUBE_CLIENT_ID]).toBe(
        '393940198906-test.apps.googleusercontent.com',
      );
      expect(cleanSettings[ConfigKey.OPEN_ROUTER_MODEL]).toBe('deepseek/deepseek-v4-flash');
    });

    it('debe cifrar el backup con una contraseña personalizada si se proporciona', () => {
      const customPassword = 'MiPasswordSeguro123!';
      const { req, res, getData } = createMockReqRes({ password: customPassword });

      SettingsController.exportBackup(req, res);
      const data = getData();
      expect(data.backup.isCustomPassword).toBe(true);

      // Intentar descifrar con clave maestra por defecto debe fallar el parseo
      const failedDecryption = decryptText(data.backup.data);
      expect(() => JSON.parse(failedDecryption)).toThrow();

      // Descifrar con la contraseña personalizada debe tener éxito
      const decryptedWithPassword = decryptText(data.backup.data, customPassword);
      const cleanSettings = JSON.parse(decryptedWithPassword);
      expect(cleanSettings[ConfigKey.GEMINI_API_KEY]).toBe('AIzaSyValidGeminiKey123');
    });
  });

  describe('restoreBackup', () => {
    it('debe restaurar correctamente un backup con claves estándar canónicas en mayúsculas', () => {
      const backupPayload = {
        [ConfigKey.GEMINI_API_KEY]: 'AIzaSyRestoredGeminiKey789',
        [ConfigKey.YOUTUBE_CLIENT_SECRET]: 'GOCSPX-RestoredYoutubeSecret789',
        [ConfigKey.YOUTUBE_CLIENT_ID]: '999999-restored.apps.googleusercontent.com',
        [ConfigKey.LLM_PROVIDER]: 'gemini',
      };

      const encryptedData = encryptText(JSON.stringify(backupPayload));
      const backup = { version: '1.0', data: encryptedData };

      const { req, res, getData, getStatus } = createMockReqRes({ backup });

      SettingsController.restoreBackup(req, res);

      expect(getStatus()).toBe(200);
      const data = getData();
      expect(data.success).toBe(true);
      expect(data.restoredCount).toBe(4);

      // Verificar que los secretos se guardaron cifrados en SQLite y se cargaron en configService
      expect(configService.get(ConfigKey.GEMINI_API_KEY)).toBe('AIzaSyRestoredGeminiKey789');
      expect(configService.get(ConfigKey.YOUTUBE_CLIENT_SECRET)).toBe(
        'GOCSPX-RestoredYoutubeSecret789',
      );
      expect(configService.get(ConfigKey.YOUTUBE_CLIENT_ID)).toBe(
        '999999-restored.apps.googleusercontent.com',
      );

      // Verificar que la configuración pública los muestra enmascarados correctamente
      const publicConfig = data.settings;
      expect(publicConfig.GEMINI_API_KEY).toContain('...');
      expect(publicConfig.YOUTUBE_CLIENT_SECRET).toContain('...');
      expect(publicConfig.YOUTUBE_CLIENT_ID).toBe('999999-restored.apps.googleusercontent.com');
    });

    it('debe normalizar y mapear correctamente variantes en minúsculas y aliases a mayúsculas', () => {
      const backupWithAliases = {
        gemini_api_key: 'AIzaSyFromSnakeCaseKey111',
        youtube_client_secret: 'GOCSPX-FromSnakeCaseSecret222',
        youtube_client_id: '777777-alias.apps.googleusercontent.com',
        openai_api_key: 'sk-proj-FromAliasKey333',
        open_router_model: 'meta-llama/llama-3.3-70b-instruct',
      };

      const encryptedData = encryptText(JSON.stringify(backupWithAliases));
      const backup = { version: '1.0', data: encryptedData };

      const { req, res, getData, getStatus } = createMockReqRes({ backup });

      SettingsController.restoreBackup(req, res);

      expect(getStatus()).toBe(200);
      const data = getData();
      expect(data.success).toBe(true);

      // Validar que se asignaron a los ConfigKeys oficiales en mayúsculas
      expect(configService.get(ConfigKey.GEMINI_API_KEY)).toBe('AIzaSyFromSnakeCaseKey111');
      expect(configService.get(ConfigKey.YOUTUBE_CLIENT_SECRET)).toBe(
        'GOCSPX-FromSnakeCaseSecret222',
      );
      expect(configService.get(ConfigKey.YOUTUBE_CLIENT_ID)).toBe(
        '777777-alias.apps.googleusercontent.com',
      );
      expect(configService.get(ConfigKey.OPENAI_API_KEY)).toBe('sk-proj-FromAliasKey333');
    });

    it('debe solicitar contraseña (requiresPassword = true) si el backup no puede descifrarse con la clave maestra actual', () => {
      const foreignSecret = 'clave-de-otra-instalacion-123456';
      const foreignPayload = { [ConfigKey.GEMINI_API_KEY]: 'AIzaForeign123' };
      const encryptedWithOtherKey = encryptText(JSON.stringify(foreignPayload), foreignSecret);
      const backup = { version: '1.0', data: encryptedWithOtherKey };

      const { req, res, getData, getStatus } = createMockReqRes({ backup });

      SettingsController.restoreBackup(req, res);

      expect(getStatus()).toBe(400);
      const data = getData();
      expect(data.success).toBe(false);
      expect(data.requiresPassword).toBe(true);

      // Ahora restaurar enviando la clave/contraseña correcta
      const {
        req: req2,
        res: res2,
        getData: getData2,
        getStatus: getStatus2,
      } = createMockReqRes({
        backup,
        password: foreignSecret,
      });

      SettingsController.restoreBackup(req2, res2);
      expect(getStatus2()).toBe(200);
      expect(getData2().success).toBe(true);
      expect(configService.get(ConfigKey.GEMINI_API_KEY)).toBe('AIzaForeign123');
    });
  });
});
