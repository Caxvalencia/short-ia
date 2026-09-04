import { TestBed } from '@angular/core/testing';
import { VersionChangelogService } from './version-changelog.service';

describe('VersionChangelogService', () => {
  let service: VersionChangelogService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(VersionChangelogService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('debe comparar versiones semver correctamente', () => {
    expect(service.compareVersions('0.1.9', '0.1.8')).toBe(1);
    expect(service.compareVersions('0.2.0', '0.1.9')).toBe(1);
    expect(service.compareVersions('1.0.0', '0.9.9')).toBe(1);
    expect(service.compareVersions('0.1.8', '0.1.8')).toBe(0);
    expect(service.compareVersions('0.1.7', '0.1.8')).toBe(-1);
    expect(service.compareVersions('v0.2.0', '0.1.8')).toBe(1);
  });

  it('no debe mostrar modal de changelog si el onboarding no está completado', () => {
    localStorage.setItem('shortia_last_seen_version', '0.1.0');
    expect(service.shouldShowOnStartup(false)).toBe(false);
  });

  it('debe registrar y no mostrar changelog en la primera instalación limpia (onboarding previo)', () => {
    expect(service.getLastSeenVersion()).toBeNull();
    const shouldShow = service.shouldShowOnStartup(true);
    expect(shouldShow).toBe(false);
    expect(service.getLastSeenVersion()).toBe(service.currentVersion());
  });

  it('debe mostrar modal si hay una versión mayor a la última registrada', () => {
    localStorage.setItem('shortia_last_seen_version', '0.1.0');
    expect(service.shouldShowOnStartup(true)).toBe(true);
  });

  it('no debe mostrar modal si la versión actual es igual a la última vista', () => {
    localStorage.setItem('shortia_last_seen_version', service.currentVersion());
    expect(service.shouldShowOnStartup(true)).toBe(false);
  });

  it('permite cambiar la versión seleccionada para inspección', () => {
    const current = service.currentVersion();
    service.selectReleaseByVersion(current);
    expect(service.selectedRelease().version).toBe(current);
  });

  it('debe mantener un catálogo acotado a un máximo de 3 versiones', () => {
    expect(service.getReleases().length).toBeGreaterThan(0);
    expect(service.getReleases().length).toBeLessThanOrEqual(3);
  });

  it('debe resolver textos internacionalizados según el idioma', () => {
    const latest = service.getLatestRelease();
    expect(latest.highlightTitle).toBeTruthy();
    expect(latest.items.length).toBeGreaterThan(0);
    expect(latest.items[0].title).toBeTruthy();
    expect(latest.items[0].description).toBeTruthy();
  });
});
