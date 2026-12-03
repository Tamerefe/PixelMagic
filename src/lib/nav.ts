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

import { version } from '../../package.json';

export { version as VERSION };
export const REPO_URL = 'https://github.com/Tamerefe/PixelMagic';
export const PRIVACY_URL = `${REPO_URL}/blob/main/PRIVACY.md`;

/** A pre-filled GitHub issue: the user's message plus the version and browser, which they can still edit. */
export function feedbackUrl(message = '') {
  const browser = /firefox\/(\d+)/i.exec(navigator.userAgent)?.[0] ?? /edg\/(\d+)/i.exec(navigator.userAgent)?.[0] ?? /chrome\/(\d+)/i.exec(navigator.userAgent)?.[0] ?? 'unknown';
  const body = `${message.trim() || '<!-- What happened, or what would you like to see? -->'}\n\n---\nPixelMagic ${version} · ${browser.replace('/', ' ')}`;
  return `${REPO_URL}/issues/new?title=${encodeURIComponent('Feedback: ')}&body=${encodeURIComponent(body)}`;
}
