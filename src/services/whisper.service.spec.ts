import { describe, expect, it } from 'vitest';
import { WhisperService } from './whisper.service';

describe('WhisperService ASS rendering', () => {
  it('fits long subtitle words with a smaller ASS font size', () => {
    const service = new WhisperService();
    const ass = service.generateASSEvents(
      [
        { word: 'SIN', start: 0, end: 0.3 },
        { word: 'BACKPROPAGATION', start: 0.3, end: 0.8 },
        { word: 'CHATGPT', start: 0.8, end: 1.2 },
      ],
      0,
      { font_size: 150, words_per_block: 3 },
    );

    expect(ass).toContain('\\q0');
    expect(ass).toMatch(/\\fs\d+/);
    expect(ass).not.toContain('\\fs150');
  });
});
