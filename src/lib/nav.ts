import { hasChrome } from './storage';

/** Open a route of the full-page app (options.html) from anywhere — popup included. */
export function openApp(route: string) {
  const path = `options.html#${route}`;
  if (hasChrome && chrome.runtime?.id) {
    void chrome.tabs.create({ url: chrome.runtime.getURL(path) });
    window.close();
  } else {
    window.open(path, '_blank');
  }
}

export const FEEDBACK_URL = 'mailto:hello@pixelmagic.app?subject=PixelMagic%20feedback';
export const VERSION = '1.0.0';
