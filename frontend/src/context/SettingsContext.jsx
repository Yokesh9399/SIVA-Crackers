import { useMemo, useState } from 'react';
import { SettingsContext } from './settings-context.js';
import { useAsync } from '../hooks/useAsync.js';
import { settingsService } from '../services/settingsService.js';
import { peekCached } from '../services/publicCache.js';

// Loads shop settings (name, contact details, disclaimers, announcement) once
// and shares them with every component through useSettings().
export function SettingsProvider({ children }) {
  // Already loaded before the first render when the page started the request early (see main.jsx).
  const [initial] = useState(() => peekCached('/public/settings'));
  const { data, loading, error } = useAsync(() => settingsService.get(), []);
  const settings = data ?? initial ?? null;
  const busy = loading && !initial;
  const value = useMemo(() => ({ settings, loading: busy, error }), [settings, busy, error]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
