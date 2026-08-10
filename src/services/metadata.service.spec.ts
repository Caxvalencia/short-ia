import { describe, expect, it } from 'vitest';
import { metadataService } from './metadata.service';

describe('MetadataService deliverables cleaning', () => {
  it('strips placeholder links like [Tu enlace aquí] from descriptions', () => {
    const rawDeliverables = {
      youtube: {
        title: 'Video sobre entrenamiento cerebral',
        description:
          '¿Crees que los juegos cerebrales te vuelven más listo? #Shorts\n\n🔗 Más sobre entrenamiento cerebral: [Tu enlace aquí]',
        tags: ['brain', 'science'],
      },
      tiktok: {
        caption: 'Aprende algo nuevo hoy! [Link aquí]',
        hashtags: ['#BrainTraining'],
      },
    };

    const cleaned = (metadataService as any).cleanDeliverables(rawDeliverables);

    expect(cleaned.youtube?.description).not.toContain('[Tu enlace aquí]');
    expect(cleaned.youtube?.description).not.toContain('🔗');
    expect(cleaned.youtube?.description).toContain(
      '¿Crees que los juegos cerebrales te vuelven más listo? #Shorts',
    );

    expect(cleaned.tiktok?.caption).not.toContain('[Link aquí]');
    expect(cleaned.tiktok?.caption).toContain('Aprende algo nuevo hoy!');
  });
});
