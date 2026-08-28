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

  it('resolves pipeline step4Consolidating translation', () => {
    configService.updateConfig({ APP_LANGUAGE: AppLanguage.ENGLISH });
    i18nBackend.clearCache();
    expect(i18nBackend.t('pipeline.step4Consolidating')).toContain(
      'Consolidating global video subtitles',
    );

    configService.updateConfig({ APP_LANGUAGE: AppLanguage.SPANISH });
    i18nBackend.clearCache();
    expect(i18nBackend.t('pipeline.step4Consolidating')).toContain(
      'Consolidando subtítulos globales del video',
    );
  });

  it('resolves webSearch completed log translation in the active language', () => {
    configService.updateConfig({ APP_LANGUAGE: AppLanguage.ENGLISH });
    i18nBackend.clearCache();
    expect(i18nBackend.t('webSearch.completed', { length: 3813 })).toContain(
      'Google research completed (3813 characters gathered).',
    );

    configService.updateConfig({ APP_LANGUAGE: AppLanguage.SPANISH });
    i18nBackend.clearCache();
    expect(i18nBackend.t('webSearch.completed', { length: 3813 })).toContain(
      'Investigación en Google completada (3813 caracteres recopilados).',
    );
  });
});
