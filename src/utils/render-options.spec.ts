import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';

import { VideoAspectRatio } from '../types/script.types';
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
      topic: 'Test Topic',
      aspect_ratio: 'invalid' as any,
      target_duration_seconds: 999,
      num_scenes: 999,
      clip_duration_seconds: 999,
      subtitle_style: {
        font_size: 999,
        outline_size: 999,
        words_per_block: 999,
      },
      bgm: {
        volume: 5,
      },
    });

    expect(options.video?.aspect_ratio).toBe(VideoAspectRatio.PORTRAIT);
    expect(options.video?.target_duration_seconds).toBe(180);
    expect(options.video?.num_scenes).toBe(20);
    expect(options.video?.clip_duration_seconds).toBe(30);
    expect(options.subtitle_style?.font_size).toBe(280);
    expect(options.subtitle_style?.outline_size).toBe(30);
    expect(options.subtitle_style?.words_per_block).toBe(6);
    expect(options.bgm?.volume).toBe(1);
  });

  it('maps supported aspect ratios to dimensions', () => {
    expect(dimensionsForAspectRatio(VideoAspectRatio.PORTRAIT)).toEqual({
      width: 1080,
      height: 1920,
    });
    expect(dimensionsForAspectRatio(VideoAspectRatio.LANDSCAPE)).toEqual({
      width: 1920,
      height: 1080,
    });
    expect(dimensionsForAspectRatio(VideoAspectRatio.SQUARE)).toEqual({
      width: 1080,
      height: 1080,
    });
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
