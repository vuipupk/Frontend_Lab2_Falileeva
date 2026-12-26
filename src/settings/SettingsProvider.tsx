import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { SettingsContext, type Theme } from './settingsContext';

const STORAGE_KEY = 'memoryGameSettings';

function loadTheme(): Theme {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return 'light';

  try {
    const parsed: unknown = JSON.parse(saved);
    if (typeof parsed === 'object' && parsed !== null && 'theme' in parsed) {
      const theme = (parsed as { theme: unknown }).theme;
      if (theme === 'dark' || theme === 'light') return theme;
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }

  return 'light';
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(loadTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme }));
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      setTheme: (next: Theme) => setThemeState(next),
      toggleTheme: () =>
        setThemeState((prev) => (prev === 'light' ? 'dark' : 'light')),
    }),
    [theme]
  );

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  );
}