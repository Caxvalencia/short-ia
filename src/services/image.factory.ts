import {
  IImageService,
  ImageProvider,
} from '../types/script.types';
import { logger } from '../utils/logger';

/**
 * Factory que instancia el servicio de B-Roll (imagen/video) correcto
 * según la variable de entorno IMAGE_PROVIDER.
 */
export function createImageService(provider?: ImageProvider): IImageService {
  const activeProvider: ImageProvider =
    (provider ?? (process.env['IMAGE_PROVIDER'] as ImageProvider)) ?? 'pexels';

  logger.info(`[ImageFactory] Usando proveedor de B-Roll: ${activeProvider}`);

  switch (activeProvider) {
    case 'pexels':
    default: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { PexelsService } = require('./pexels.service') as {
        PexelsService: new () => IImageService;
      };
      return new PexelsService();
    }
  }
}

/**
 * Retorna el nombre del proveedor de imágenes activo.
 */
export function getActiveImageProvider(): string {
  return process.env['IMAGE_PROVIDER'] ?? 'pexels';
}
