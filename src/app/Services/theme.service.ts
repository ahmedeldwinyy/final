import { Injectable, signal, effect } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  isDark = signal<boolean>(this.getInitialMode());

  constructor() {
    // Apply the saved theme on startup
    this.applyTheme(this.isDark());

    // Whenever the signal changes, persist and apply
    effect(() => {
      const dark = this.isDark();
      localStorage.setItem('theme', dark ? 'dark' : 'light');
      this.applyTheme(dark);
    });
  }

  toggle(): void {
    this.isDark.update(d => !d);
  }

  private applyTheme(dark: boolean): void {
    if (dark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  private getInitialMode(): boolean {
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
}
