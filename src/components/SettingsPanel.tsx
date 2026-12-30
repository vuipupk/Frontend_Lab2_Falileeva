import { useSettings } from '../settings/useSettings';

export function SettingsPanel() {
  const { theme, toggleTheme } = useSettings();

  return (
    <div className="panel">
      <h3>Настройки</h3>
      <button type="button" onClick={toggleTheme}>
        {theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
      </button>
    </div>
  );
}