import { countdownTarget, daysUntil, resolveActive, upcoming } from '../lib/occasions';
import { hostMatches, isSnoozed, normalizeHost, snoozeTarget } from '../lib/sites';
import { loadSettings, onSettingsChange, saveSettings } from '../lib/storage';
import type { Settings } from '../lib/types';

/**
 * MV3 service worker: keeps the toolbar badge in sync with the live theme
 * and sends (opt-in) notifications when an occasion starts. Also owns the
 * keyboard shortcut, the right-click menus and the snooze timer.
 */

const ALARM = 'pixelmagic:daily';
const SNOOZE_ALARM = 'pixelmagic:snooze-end';

async function refresh(settings?: Settings) {
  const s = settings ?? (await loadSettings());
  const active = resolveActive(s);
  const snoozed = isSnoozed(s);
  const live = s.enabled && !!active.theme && !snoozed;
  await chrome.action.setBadgeBackgroundColor({ color: live ? '#FFC247' : '#3A3F52' });
  await chrome.action.setBadgeTextColor?.({ color: live ? '#11131B' : '#F5F5F7' });
  await chrome.action.setBadgeText({ text: live ? (active.theme?.solemn ? '' : '✦') : snoozed ? 'zz' : '' });
  // Wake up exactly when a snooze ends so the badge (and tabs) come back on time.
  if (snoozed) await chrome.alarms.create(SNOOZE_ALARM, { when: s.snoozeUntil! });
  else await chrome.alarms.clear(SNOOZE_ALARM);
  void buildMenus(s.language);
  const name = active.name?.[s.language] ?? '';
  await chrome.action.setTitle({ title: live ? `PixelMagic — ${name}` : 'PixelMagic — Make Every Day Special' });
  return { s, active };
}

async function daily() {
  const { s, active } = await refresh();
  const { lastNotified } = (await chrome.storage.local.get('lastNotified')) as { lastNotified?: string };
  const tr = s.language === 'tr';
  if (s.notifications.occasionStart && active.occasion && lastNotified !== active.occasion.key) {
    chrome.notifications.create(`start:${active.occasion.key}`, {
      type: 'basic',
      iconUrl: 'icons/icon-128.png',
      title: active.occasion.theme.solemn
        ? active.occasion.occasion[s.language]
        : tr
          ? `${active.occasion.name.tr} başladı ✨`
          : `${active.occasion.name.en} is live ✨`,
      message: active.occasion.theme.solemn
        ? tr
          ? 'Saygıyla anıyoruz. PixelMagic bugün sade ve sabit bir görünüme geçti.'
          : 'In remembrance. PixelMagic has switched to a quiet, still look for today.'
        : tr
          ? 'Web siteleriniz bugün için süslendi.'
          : 'Your favourite websites have been decorated for the occasion.',
    });
    await chrome.storage.local.set({ lastNotified: active.occasion.key });
  }
  // Weekly preview: once per week, on Mondays, list what's coming in the next seven days.
  const today = new Date();
  const weekKey = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
  const { lastWeekly } = (await chrome.storage.local.get('lastWeekly')) as { lastWeekly?: string };
  if (s.notifications.weeklyPreview && today.getDay() === 1 && lastWeekly !== weekKey) {
    const soon = upcoming(s, today).filter((o) => daysUntil(o.date, today) >= 0 && daysUntil(o.date, today) <= 7);
    if (soon.length) {
      const fmt = new Intl.DateTimeFormat(tr ? 'tr-TR' : 'en-US', { weekday: 'short', day: 'numeric', month: 'short' });
      chrome.notifications.create(`weekly:${weekKey}`, {
        type: 'basic',
        iconUrl: 'icons/icon-128.png',
        title: tr ? 'Bu hafta PixelMagic’te' : 'This week on PixelMagic',
        message: soon.slice(0, 4).map((o) => `${fmt.format(o.date)} · ${o.name[s.language]}`).join('\n'),
      });
    }
    await chrome.storage.local.set({ lastWeekly: weekKey });
  }

  const next = countdownTarget(s);
  if (s.notifications.dayBefore && next && daysUntil(next.date) === 1) {
    chrome.notifications.create(`soon:${next.key}`, {
      type: 'basic',
      iconUrl: 'icons/icon-128.png',
      title: tr ? `Yarın: ${next.name.tr}` : `Tomorrow: ${next.name.en}`,
      message: tr ? 'PixelMagic yeni temayı hazırlıyor.' : 'PixelMagic is getting the new theme ready.',
    });
  }
}

// ───────────────────────── Shortcut, menus & snooze ─────────────────────────

async function patch(fn: (s: Settings) => Partial<Settings>) {
  const s = await loadSettings();
  await saveSettings({ ...s, ...fn(s) });
}

/** Shortcut / menu toggle: resumes if snoozed, otherwise flips the master switch. */
const toggleEnabled = () => patch((s) => (isSnoozed(s) ? { enabled: true, snoozeUntil: null } : { enabled: !s.enabled, snoozeUntil: null }));

/** Decorate ⇄ don't decorate the given site, mirroring the popup's site button. */
const toggleSite = (url: string) =>
  patch((s) => {
    const host = normalizeHost(url);
    if (!host) return {};
    const blocked = hostMatches(s.blocklist, host);
    if (blocked) return { blocklist: s.blocklist.filter((h) => h !== blocked) };
    if (s.siteMode === 'allowlist' && !hostMatches(s.allowlist, host)) return { allowlist: [...s.allowlist, host] };
    return { blocklist: [...s.blocklist, host] };
  });

let menuLang: string | null = null;
let menuQueue = Promise.resolve();
function buildMenus(lang: Settings['language']) {
  if (menuLang === lang) return menuQueue;
  menuLang = lang;
  const tr = lang === 'tr';
  menuQueue = menuQueue.then(async () => {
    await chrome.contextMenus.removeAll();
    const pages = ['http://*/*', 'https://*/*'];
    chrome.contextMenus.create({ id: 'pm-site', title: tr ? 'PixelMagic: bu sitede süslemeleri kapat / aç' : 'PixelMagic: turn decorations off / on for this site', contexts: ['page'], documentUrlPatterns: pages });
    chrome.contextMenus.create({ id: 'pm-snooze-1h', title: tr ? 'PixelMagic: 1 saat ertele' : 'PixelMagic: snooze for 1 hour', contexts: ['page'], documentUrlPatterns: pages });
    chrome.contextMenus.create({ id: 'pm-toggle', title: tr ? 'Süslemeleri aç / kapat' : 'Turn decorations on / off', contexts: ['action'] });
    chrome.contextMenus.create({ id: 'pm-snooze-1h-action', title: tr ? '1 saat ertele' : 'Snooze for 1 hour', contexts: ['action'] });
    chrome.contextMenus.create({ id: 'pm-snooze-today', title: tr ? 'Bugünlük ertele' : 'Snooze for the rest of today', contexts: ['action'] });
  });
  return menuQueue;
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  switch (info.menuItemId) {
    case 'pm-site':
      return void toggleSite(info.pageUrl ?? tab?.url ?? '');
    case 'pm-snooze-1h':
    case 'pm-snooze-1h-action':
      return void patch(() => ({ snoozeUntil: snoozeTarget('1h') }));
    case 'pm-snooze-today':
      return void patch(() => ({ snoozeUntil: snoozeTarget('today') }));
    case 'pm-toggle':
      return void toggleEnabled();
  }
});

chrome.commands.onCommand.addListener((cmd) => cmd === 'toggle-decorations' && void toggleEnabled());

chrome.alarms.onAlarm.addListener((a) => {
  if (a.name !== SNOOZE_ALARM) return;
  void patch((s) => (s.snoozeUntil && s.snoozeUntil <= Date.now() + 1000 ? { snoozeUntil: null } : {}));
});

// ───────────────────────── Lifecycle ─────────────────────────

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  chrome.alarms.create(ALARM, { periodInMinutes: 60 });
  menuLang = null;
  await refresh();
  if (reason === 'install') chrome.tabs.create({ url: chrome.runtime.getURL('options.html#/themes?welcome=1') });
});
chrome.runtime.onStartup.addListener(() => void daily());
chrome.alarms.onAlarm.addListener((a) => a.name === ALARM && void daily());
onSettingsChange((s) => void refresh(s));
chrome.notifications.onClicked.addListener((nid) => {
  chrome.notifications.clear(nid);
  void chrome.tabs.create({ url: chrome.runtime.getURL(nid.startsWith('weekly') ? 'options.html#/days' : 'options.html#/themes') });
});
