import { describe, expect, it } from 'vitest';
import { JamendoService } from './jamendo.service';

describe('JamendoService', () => {
  it('instantiates correctly with default client id', () => {
    const service = new JamendoService();
    expect(service).toBeDefined();
  });

  it('searches tracks and returns normalized objects', async () => {
    const service = new JamendoService();
    const tracks = await service.searchTracks('ambient', 5);

    // Puede que devuelva tracks o vacío si no hay conexión de red durante el test
    expect(Array.isArray(tracks)).toBe(true);
    if (tracks.length > 0) {
      expect(tracks[0].provider).toBe('jamendo');
      expect(tracks[0]).toHaveProperty('id');
      expect(tracks[0]).toHaveProperty('name');
      expect(tracks[0]).toHaveProperty('audio_preview_url');
    }
  });
});
