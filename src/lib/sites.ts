import { sensitiveUrl } from './sensitive';
import type { Settings } from './types';

export type SiteReason = 'active' | 'paused' | 'snoozed' | 'sensitive' | 'blocked' | 'not-allowed' | 'restricted' | 'no-theme';

/** Pages where Chrome, Edge or Firefox never let extensions inject content. */
const RESTRICTED = [
  /^chrome:/, /^chrome-extension:/, /^edge:/, /^about:/, /^view-source:/, /^moz-extension:/, /^resource:/,
  /^https:\/\/chromewebstore\.google\.com/, /^https:\/\/chrome\.google\.com\/webstore/, /^https:\/\/microsoftedge\.microsoft\.com\/addons/,
  /^https:\/\/addons\.mozilla\.org/, /^https:\/\/accounts\.firefox\.com/,
];

export function normalizeHost(input: string): string {
  let s = input.trim().toLowerCase();
  if (!s) return '';
  try {
    if (!/^[a-z]+:\/\//.test(s)) s = `https://${s}`;
    return new URL(s).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

/** `github.com` in a list matches `github.com` and `gist.github.com`. */
export function hostMatches(list: string[], host: string): string | undefined {
  return list.find((entry) => host === entry || host.endsWith(`.${entry}`));
}

export function isRestrictedUrl(url: string) {
  return RESTRICTED.some((r) => r.test(url));
}

export function siteStatus(settings: Settings, url: string | undefined, hasTheme: boolean): SiteReason {
  if (!url || isRestrictedUrl(url)) return 'restricted';
  if (!settings.enabled) return 'paused';
  if (isSnoozed(settings)) return 'snoozed';
  if (settings.protectSensitive !== false && sensitiveUrl(url)) return 'sensitive';
  const host = normalizeHost(url);
  if (hostMatches(settings.blocklist, host)) return 'blocked';
  if (settings.siteMode === 'allowlist' && !hostMatches(settings.allowlist, host)) return 'not-allowed';
  if (!hasTheme) return 'no-theme';
  return 'active';
}

export function overrideFor(settings: Settings, host: string) {
  const key = Object.keys(settings.siteOverrides).find((k) => host === k || host.endsWith(`.${k}`));
  return key ? { key, value: settings.siteOverrides[key] } : null;
}

export function isSnoozed(settings: Pick<Settings, 'snoozeUntil'>, now = Date.now()) {
  return !!settings.snoozeUntil && settings.snoozeUntil > now;
}

/** Snooze presets: one hour from now, or until local midnight. */
export function snoozeTarget(kind: '1h' | 'today', now = new Date()): number {
  if (kind === '1h') return now.getTime() + 3_600_000;
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
}
