import { describe, expect, it } from 'vitest';
import { BgmSearchService } from './bgm-search.service';

describe('BgmSearchService', () => {
  it('instantiates and searches local and external tracks', async () => {
    const service = new BgmSearchService();
    const response = await service.search({ query: 'chill', limit: 10 });

    expect(response).toBeDefined();
    expect(response.providers).toContain('jamendo');
    expect(response.providers).toContain('freesound');
    expect(response.providers).toContain('local');
    expect(Array.isArray(response.results)).toBe(true);
  });

  it('searches local tracks specifically', async () => {
    const service = new BgmSearchService();
    const response = await service.search({ provider: 'local', limit: 10 });

    expect(response).toBeDefined();
    expect(Array.isArray(response.results)).toBe(true);
    for (const track of response.results) {
      expect(track.provider).toBe('local');
      expect(track.audio_preview_url).toContain('/api/bgm/stream');
    }
  });
});
