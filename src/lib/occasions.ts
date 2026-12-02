import { THEMES, THEME_BY_ID } from '../data/themes';
import type { Localized, Settings, ThemeDef } from './types';

const DAY = 86_400_000;

export interface Occasion {
  key: string;
  theme: ThemeDef;
  name: Localized;
  occasion: Localized;
  date: Date; // local midnight of the occasion day
  start: Date; // when decorations go live
  end: Date; // exclusive
  custom: boolean;
}

export interface ActiveState {
  occasion: Occasion | null;
  theme: ThemeDef | null;
  name: Localized | null;
  source: 'pinned' | 'auto' | 'none';
}

/** Anonymous Gregorian algorithm (Meeus/Jones/Butcher). */
export function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

export function occurrence(theme: ThemeDef, year: number): Date | null {
  const rule = theme.date;
  if (rule.kind === 'fixed') return new Date(year, rule.month - 1, rule.day);
  if (rule.kind === 'easter') return easterSunday(year);
  const md = rule.dates[year];
  if (!md) return null;
  const [m, d] = md.split('-').map(Number);
  return new Date(year, m - 1, d);
}

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** All occasions (built-in + the user's custom days) whose window touches [from-1y, from+1y]. */
export function listOccasions(settings: Settings, now: Date = new Date()): Occasion[] {
  const out: Occasion[] = [];
  const y = now.getFullYear();
  for (const year of [y - 1, y, y + 1]) {
    for (const theme of THEMES) {
      if (theme.category === 'custom') continue;
      if (settings.disabledOccasions.includes(theme.id)) continue;
      const date = occurrence(theme, year);
      if (!date) continue;
      out.push({
        key: `${theme.id}:${year}`,
        theme,
        name: theme.name,
        occasion: theme.occasion,
        date,
        start: addDays(date, -theme.window[0]),
        end: addDays(date, theme.window[1] + 1),
        custom: false,
      });
    }
    for (const c of settings.customDays) {
      if (settings.disabledOccasions.includes(c.id)) continue;
      const theme = THEME_BY_ID[c.baseThemeId] ?? THEME_BY_ID.birthday;
      const date = new Date(year, c.month - 1, c.day);
      out.push({
        key: `${c.id}:${year}`,
        theme: { ...theme, priority: 50 },
        name: { en: c.name, tr: c.name },
        occasion: { en: c.name, tr: c.name },
        date,
        start: date,
        end: addDays(date, 1),
        custom: true,
      });
    }
  }
  return out.sort((a, b) => a.date.getTime() - b.date.getTime());
}

export function resolveActive(settings: Settings, now: Date = new Date()): ActiveState {
  if (settings.pinnedThemeId && THEME_BY_ID[settings.pinnedThemeId]) {
    const theme = THEME_BY_ID[settings.pinnedThemeId];
    const live = liveOccasions(settings, now).find((o) => o.theme.id === theme.id) ?? null;
    return { occasion: live, theme, name: theme.name, source: 'pinned' };
  }
  if (!settings.autoActivate) return { occasion: null, theme: null, name: null, source: 'none' };
  const live = liveOccasions(settings, now);
  const top = live[0];
  if (!top) return { occasion: null, theme: null, name: null, source: 'none' };
  return { occasion: top, theme: top.theme, name: top.name, source: 'auto' };
}

function liveOccasions(settings: Settings, now: Date) {
  return listOccasions(settings, now)
    .filter((o) => o.start <= now && now < o.end)
    .sort((a, b) => b.theme.priority - a.theme.priority);
}

/** Upcoming occasions after `now` (by occasion date), excluding seasonal ones unless asked. */
export function upcoming(settings: Settings, now: Date = new Date(), includeSeasonal = true): Occasion[] {
  return listOccasions(settings, now).filter(
    (o) => o.date.getTime() + DAY > now.getTime() && (includeSeasonal || o.theme.category !== 'seasonal'),
  );
}

/** The occasion the popup counts down to: the active one if its big day is still ahead, else the next one. */
export function countdownTarget(settings: Settings, now: Date = new Date()): Occasion | null {
  const active = resolveActive(settings, now).occasion;
  if (active && active.date > now) return active;
  return upcoming(settings, now, false).find((o) => o.date > now && o.key !== active?.key) ?? null;
}

export function splitDuration(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

export function daysUntil(date: Date, now: Date = new Date()) {
  const a = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((date.getTime() - a) / DAY);
}
