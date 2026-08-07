import { Injectable, signal } from '@angular/core';
import { AppTheme } from '@short-ia/shared';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  themeMode = signal<AppTheme>(AppTheme.DARK);
  effectiveTheme = signal<AppTheme>(AppTheme.DARK);

  private mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

  constructor() {
    const saved = localStorage.getItem('shortia_theme') as AppTheme;

    if (
      saved &&
      (saved === AppTheme.DARK || saved === AppTheme.LIGHT || saved === AppTheme.SYSTEM)
    ) {
      this.setTheme(saved);
    } else {
      this.setTheme(AppTheme.DARK);
    }

    // Escuchar cambios del sistema en tiempo real si está en modo 'system'
    this.mediaQuery.addEventListener('change', (e) => {
      if (this.themeMode() === AppTheme.SYSTEM) {
        this.applyTheme(e.matches ? AppTheme.DARK : AppTheme.LIGHT);
      }
    });
  }

  setTheme(mode: AppTheme) {
    this.themeMode.set(mode);
    localStorage.setItem('shortia_theme', mode);

    if (mode === AppTheme.SYSTEM) {
      const isSystemDark = this.mediaQuery.matches;
      this.applyTheme(isSystemDark ? AppTheme.DARK : AppTheme.LIGHT);
    } else {
      this.applyTheme(mode);
    }
  }

  private applyTheme(resolved: AppTheme) {
    this.effectiveTheme.set(resolved);
    document.documentElement.setAttribute('data-theme', resolved);
  }
}
