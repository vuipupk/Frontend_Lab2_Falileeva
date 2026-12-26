import { render } from '@testing-library/react';
import App from './App';
import { SettingsProvider } from './settings/SettingsProvider';

export function renderApp() {
  return render(
    <SettingsProvider>
      <App />
    </SettingsProvider>
  );
}