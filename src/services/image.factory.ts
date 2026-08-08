import { ImageProviderOption } from '@short-ia/shared';
import { IImageService, ImageProvider } from '../types/script.types';
import { logger } from '../utils/logger';
import { configService } from './config.service';

/**
 * Factory que instancia el servicio de B-Roll (imagen/video) correcto
 * según la configuración del sistema.
 */
export function createImageService(provider?: ImageProvider): IImageService {
  const activeProvider: ImageProvider =
    provider ?? (configService.getConfig().IMAGE_PROVIDER as ImageProvider);

  logger.info(`[ImageFactory] Usando proveedor de B-Roll: ${activeProvider}`);

  switch (activeProvider) {
    case ImageProviderOption.HYBRID: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { HybridImageService } = require('./hybrid-image.service') as {
        HybridImageService: new () => IImageService;
      };

      return new HybridImageService();
    }

    case ImageProviderOption.GEMINI: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { GeminiImageService } = require('./gemini-image.service') as {
        GeminiImageService: new () => IImageService;
      };

      return new GeminiImageService();
    }

    case ImageProviderOption.GOOGLE_FLOW: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { FlowImageService } = require('./flow-image.service') as {
        FlowImageService: new () => IImageService;
      };

      return new FlowImageService();
    }

    case ImageProviderOption.PIXABAY: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { PixabayService } = require('./pixabay.service') as {
        PixabayService: new () => IImageService;
      };

      return new PixabayService();
    }

    case ImageProviderOption.NASA: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { NasaService } = require('./nasa.service') as {
        NasaService: new () => IImageService;
      };

      return new NasaService();
    }

    case ImageProviderOption.UNSPLASH: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { UnsplashService } = require('./unsplash.service') as {
        UnsplashService: new () => IImageService;
      };

      return new UnsplashService();
    }

    case ImageProviderOption.COVERR: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { CoverrService } = require('./coverr.service') as {
        CoverrService: new () => IImageService;
      };

      return new CoverrService();
    }

    case ImageProviderOption.LOCAL:
      logger.warn(
        '[ImageFactory] IMAGE_PROVIDER=local solo aplica a uploads manuales. Usando cadena Pexels/Pixabay para generación automática.',
      );

      {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { PexelsService } = require('./pexels.service') as {
          PexelsService: new () => IImageService;
        };

        return new PexelsService();
      }
    case ImageProviderOption.PEXELS:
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
  return configService.getConfig().IMAGE_PROVIDER;
}
