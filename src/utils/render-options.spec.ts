import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';

import {
  dimensionsForAspectRatio,
  hexToAssColor,
  normalizeRuntimeOptions,
  normalizeSubtitleStyle,
  selectBgmPath,
} from './render-options';

describe('render-options', () => {
  it('normalizes runtime defaults and clamps numeric inputs', () => {
    const options = normalizeRuntimeOptions({
      topic: 'demo',
      target_duration_seconds: 999,
      num_scenes: 0,
      clip_duration_seconds: 1,
      subtitle_style: {
        font_size: 999,
        words_per_block: 99,
      },
      bgm: {
        mode: 'tone',
        volume: 3,
      },
    });

    expect(options.video?.target_duration_seconds).toBe(180);
    expect(options.video?.num_scenes).toBe(1);
    expect(options.video?.clip_duration_seconds).toBe(2);
    expect(options.subtitle_style?.font_size).toBe(220);
    expect(options.subtitle_style?.words_per_block).toBe(6);
    expect(options.bgm?.volume).toBe(1);
  });

  it('maps supported aspect ratios to dimensions', () => {
    expect(dimensionsForAspectRatio('9:16')).toEqual({ width: 1080, height: 1920 });
    expect(dimensionsForAspectRatio('16:9')).toEqual({ width: 1920, height: 1080 });
    expect(dimensionsForAspectRatio('1:1')).toEqual({ width: 1080, height: 1080 });
  });

  it('normalizes subtitle colors and converts them to ASS BGR format', () => {
    const style = normalizeSubtitleStyle({
      primary_color: 'ff0000',
      active_color: '#00ff00',
      outline_color: 'bad-value',
    });

    expect(style.primary_color).toBe('#ff0000');
    expect(style.active_color).toBe('#00ff00');
    expect(style.outline_color).toBe('#000000');
    expect(hexToAssColor('#ff0000')).toBe('&H000000FF');
  });

  it('selects BGM by tone or specific filename', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'short-ia-bgm-'));
    fs.writeFileSync(path.join(dir, 'inspiring.mp3'), '');
    fs.writeFileSync(path.join(dir, 'dramatic.mp3'), '');
    fs.writeFileSync(path.join(dir, 'happy.mp3'), '');

    expect(path.basename(selectBgmPath('tono dramático', { mode: 'tone' }, dir)!)).toBe(
      'dramatic.mp3',
    );
    expect(path.basename(selectBgmPath('alegre', { mode: 'tone' }, dir)!)).toBe('happy.mp3');
    expect(
      path.basename(selectBgmPath('x', { mode: 'specific', filename: 'inspiring.mp3' }, dir)!),
    ).toBe('inspiring.mp3');
    expect(selectBgmPath('x', { mode: 'none' }, dir)).toBeNull();
  });
});
