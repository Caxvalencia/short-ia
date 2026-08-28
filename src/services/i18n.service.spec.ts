import { describe, expect, it } from 'vitest';
import { AppLanguage } from '../shared/app-constants';
import { configService } from './config.service';
import { i18nBackend } from './i18n.service';

describe('BackendI18nService', () => {
  it('resolves pipeline translations in backend in english default', () => {
    configService.updateConfig({ APP_LANGUAGE: AppLanguage.ENGLISH });
    i18nBackend.clearCache();

    const text = i18nBackend.t('pipeline.step1Start');
    expect(text).not.toBe('pipeline.step1Start');
    expect(text).toContain('Generating narrative script');
  });

  it('resolves pipeline translations in spanish when language is changed', () => {
    configService.updateConfig({ APP_LANGUAGE: AppLanguage.SPANISH });
    i18nBackend.clearCache();

    const text = i18nBackend.t('pipeline.step1Start');
    expect(text).not.toBe('pipeline.step1Start');
    expect(text).toContain('Generando guión narrativo');

    // Restaurar
    configService.updateConfig({ APP_LANGUAGE: AppLanguage.ENGLISH });
    i18nBackend.clearCache();
  });

  it('interpolates params correctly in backend translations', () => {
    const text = i18nBackend.t('pipeline.pipelineTopic', { topic: 'Neurociencia' });
    expect(text).not.toBe('pipeline.pipelineTopic');
    expect(text).toContain('Neurociencia');
  });

  it('resolves gemini generating script text', () => {
    const text = i18nBackend.t('gemini.generatingScript', {
      topic: 'Física',
      model: 'gemini-2.5-flash',
    });
    expect(text).not.toBe('gemini.generatingScript');
    expect(text).toContain('Física');
  });
});
