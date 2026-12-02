import { DEFAULT_SETTINGS } from './defaults';
import type { Settings } from './types';

const KEY = 'pixelmagic.settings';

export const hasChrome = typeof chrome !== 'undefined' && !!chrome.storage?.sync;

function merge(raw: Partial<Settings> | undefined): Settings {
  return {
    ...DEFAULT_SETTINGS,
    ...(raw ?? {}),
    notifications: { ...DEFAULT_SETTINGS.notifications, ...(raw?.notifications ?? {}) },
    reactions: { ...DEFAULT_SETTINGS.reactions, ...(raw?.reactions ?? {}) },
  };
}

export async function loadSettings(): Promise<Settings> {
  if (hasChrome) {
    const res = await chrome.storage.sync.get(KEY);
    return merge(res[KEY] as Partial<Settings> | undefined);
  }
  try {
    return merge(JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? undefined);
  } catch {
    return merge(undefined);
  }
}

export async function saveSettings(next: Settings): Promise<void> {
  if (hasChrome) {
    await chrome.storage.sync.set({ [KEY]: next });
    return;
  }
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent('pixelmagic:settings', { detail: next }));
}

/** Subscribe to settings changes from any context (popup, options, other tabs). */
export function onSettingsChange(cb: (s: Settings) => void): () => void {
  if (hasChrome) {
    const listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'sync' && changes[KEY]) cb(merge(changes[KEY].newValue as Partial<Settings>));
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }
  const local = (e: Event) => cb((e as CustomEvent<Settings>).detail);
  const cross = (e: StorageEvent) => {
    if (e.key === KEY && e.newValue) cb(merge(JSON.parse(e.newValue)));
  };
  window.addEventListener('pixelmagic:settings', local);
  window.addEventListener('storage', cross);
  return () => {
    window.removeEventListener('pixelmagic:settings', local);
    window.removeEventListener('storage', cross);
  };
}

export async function resetSettings() {
  await saveSettings(DEFAULT_SETTINGS);
}
