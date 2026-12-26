import { useContext } from 'react';
import { SettingsContext, type SettingsValue } from './settingsContext';

export function useSettings(): SettingsValue {
  const value = useContext(SettingsContext);
  if (!value) {
    throw new Error('useSettings must be used within SettingsProvider');
  }
  return value;
}