import { writable, get } from 'svelte/store';

type Theme = 'light' | 'dark' | 'business';

export const theme = writable<Theme>('business');

export function initializeTheme(): void {
  const currentTheme = get(theme);
  const root = document.querySelector('div[data-theme]');
  if (root) {
    root.setAttribute('data-theme', currentTheme);
  }
}

export function toggleTheme(): void {
  theme.update((current) => {
    const themes: Theme[] = ['business', 'light', 'dark'];
    const currentIndex = themes.indexOf(current);
    const newTheme: Theme = themes[(currentIndex + 1) % themes.length];
    const root = document.querySelector('div[data-theme]');
    if (root) {
      root.setAttribute('data-theme', newTheme);
    }
    return newTheme;
  });
}
