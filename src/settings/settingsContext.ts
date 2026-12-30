import { createContext } from 'react';

export type Theme = 'light' | 'dark';

export interface SettingsValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

export const SettingsContext = createContext<SettingsValue | null>(null);