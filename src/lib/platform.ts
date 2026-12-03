import { hasChrome } from './storage';

/**
 * Small browser differences between Chrome (and other Chromium browsers) and
 * Firefox. Firefox exposes the same `chrome.*` APIs, so only a handful of
 * pages, links and labels need to differ.
 */
export const isFirefox = typeof navigator !== 'undefined' && /firefox/i.test(navigator.userAgent);

/** Until the store listings exist, these search the stores for PixelMagic. Replace with the listing URLs once published. */
export const STORE_URL = isFirefox ? 'https://addons.mozilla.org/firefox/search/?q=PixelMagic' : 'https://chromewebstore.google.com/search/PixelMagic';

/** Opens the browser's keyboard-shortcut settings for extensions. */
export function openShortcutSettings() {
  if (!hasChrome) return void window.open(isFirefox ? 'https://support.mozilla.org/kb/manage-extension-shortcuts-firefox' : 'https://support.google.com/chrome/answer/157179');
  const cmds = chrome.commands as typeof chrome.commands & { openShortcutSettings?: () => Promise<void> };
  if (isFirefox) {
    // Firefox 137+ can open its shortcut page directly; extensions may not open about:addons themselves.
    if (cmds.openShortcutSettings) return void cmds.openShortcutSettings();
    return void chrome.tabs.create({ url: 'https://support.mozilla.org/kb/manage-extension-shortcuts-firefox' });
  }
  void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
}

/** Opens the page where the user can review this extension's permissions. */
export function openPermissionSettings() {
  if (isFirefox || !hasChrome) {
    const url = isFirefox ? 'https://support.mozilla.org/kb/extensions-permissions' : 'https://support.google.com/chrome_webstore/answer/2664769';
    return hasChrome ? void chrome.tabs.create({ url }) : void window.open(url);
  }
  void chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` });
}
