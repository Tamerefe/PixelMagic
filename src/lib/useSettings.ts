import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_SETTINGS } from './defaults';
import { loadSettings, onSettingsChange, saveSettings } from './storage';
import type { Settings } from './types';

/** Live, persisted settings shared across popup, options page and content scripts. */
export function useSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);
  const latest = useRef(settings);
  latest.current = settings;

  useEffect(() => {
    let alive = true;
    loadSettings().then((s) => {
      if (!alive) return;
      setSettings(s);
      setReady(true);
    });
    const off = onSettingsChange((s) => setSettings(s));
    return () => {
      alive = false;
      off();
    };
  }, []);

  const update = useCallback((patch: Partial<Settings> | ((s: Settings) => Partial<Settings>)) => {
    const cur = latest.current;
    const next = { ...cur, ...(typeof patch === 'function' ? patch(cur) : patch) };
    latest.current = next;
    setSettings(next);
    void saveSettings(next);
  }, []);

  return { settings, update, ready };
}

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
