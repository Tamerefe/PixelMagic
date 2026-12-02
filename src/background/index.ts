import { countdownTarget, daysUntil, resolveActive, upcoming } from '../lib/occasions';
import { loadSettings, onSettingsChange } from '../lib/storage';
import type { Settings } from '../lib/types';

/**
 * MV3 service worker: keeps the toolbar badge in sync with the live theme
 * and sends (opt-in) notifications when an occasion starts.
 */

const ALARM = 'pixelmagic:daily';

async function refresh(settings?: Settings) {
  const s = settings ?? (await loadSettings());
  const active = resolveActive(s);
  const live = s.enabled && !!active.theme;
  await chrome.action.setBadgeBackgroundColor({ color: live ? '#FFC247' : '#3A3F52' });
  await chrome.action.setBadgeTextColor?.({ color: '#11131B' });
  await chrome.action.setBadgeText({ text: live ? '✦' : '' });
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
      title: tr ? `${active.occasion.name.tr} başladı ✨` : `${active.occasion.name.en} is live ✨`,
      message: tr ? 'Web siteleriniz bugün için süslendi.' : 'Your favourite websites have been decorated for the occasion.',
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

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  chrome.alarms.create(ALARM, { periodInMinutes: 60 });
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
