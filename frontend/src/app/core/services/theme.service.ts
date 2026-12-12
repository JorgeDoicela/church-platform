import { Injectable, effect, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'cp_theme_mode';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly _theme = signal<ThemeMode>(this.readInitialTheme());
  readonly theme = this._theme.asReadonly();

  constructor() {
    effect(() => {
      const current = this._theme();
      document.documentElement.setAttribute('data-theme', current);
      localStorage.setItem(THEME_STORAGE_KEY, current);
    });
  }

  toggle(): void {
    this._theme.update((mode) => (mode === 'light' ? 'dark' : 'light'));
  }

  private readInitialTheme(): ThemeMode {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }

    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
}
