import { describe, expect, it } from 'vitest';
import { ideasService } from './ideas.service';

describe('IdeasService', () => {
  it('builds prompt with custom niche and count', () => {
    const prompt = ideasService.buildPrompt({
      topic: 'Física Cuántica',
      count: 4,
      language: 'español',
    });

    expect(prompt).toContain('Física Cuántica');
    expect(prompt).toContain('exactamente 4 ideas');
    expect(prompt).toContain('ESPAÑOL');
    expect(prompt).toContain('titulo_sugerido');
    expect(prompt).toContain('gancho_0_3s');
    expect(prompt).toContain('explicacion_narrada');
    expect(prompt).toContain('apoyo_visual_sugerido');
    expect(prompt).toContain('cierre_o_cta');
  });

  it('builds default general science prompt when topic is omitted', () => {
    const prompt = ideasService.buildPrompt({
      count: 5,
    });

    expect(prompt).toContain('exactamente 5 ideas');
    expect(prompt).toContain('Fenómenos científicos variados');
    expect(prompt).toContain('titulo_sugerido');
  });

  it('clamps count between 1 and 10', () => {
    const promptLow = ideasService.buildPrompt({ count: 0 });
    expect(promptLow).toContain('exactamente 1 idea');

    const promptHigh = ideasService.buildPrompt({ count: 99 });
    expect(promptHigh).toContain('exactamente 10 ideas');
  });
});
