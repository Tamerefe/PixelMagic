import { Decorator } from '../engine/decorator';
import { buildConfig } from '../engine/config';
import { resolveActive } from '../lib/occasions';
import { playNewYearMoment } from '../engine/moment';
import { playBurst } from '../engine/burst';
import { recognize } from '../lib/reactions';
import { isSnoozed, normalizeHost, overrideFor, siteStatus, type SiteReason } from '../lib/sites';
import { sensitiveIn, sensitivePage } from '../lib/sensitive';
import { loadSettings, onSettingsChange } from '../lib/storage';
import type { Settings, ThemeDef } from '../lib/types';

/**
 * PixelMagic content script. Runs in the top frame only, draws into a
 * closed shadow root with pointer-events disabled, and re-evaluates
 * whenever settings change.
 */
(() => {
  if (window.top !== window || (window as unknown as { __pixelmagic?: boolean }).__pixelmagic) return;
  (window as unknown as { __pixelmagic?: boolean }).__pixelmagic = true;

  let deco: Decorator | null = null;
  let lastStatus = 'restricted';
  let snoozeTimer = 0;
  let momentTimer = 0;
  let momentPlaying = false;
  /** What celebration reactions may do on this page right now (null = nothing). */
  let reactions: { theme: ThemeDef; kinds: Settings['reactions'] } | null = null;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  let lastSettings: Settings | null = null;

  function apply(settings: Settings) {
    lastSettings = settings;
    const active = resolveActive(settings);
    let status: SiteReason = siteStatus(settings, location.href, !!active.theme);
    // Banking / payment pages are recognised by their address (above) and by their fields:
    // a card number, CVV or one-time-code field anywhere means "leave this page alone".
    if (status === 'active' && settings.protectSensitive !== false && sensitivePage(document, settings.protectLogins)) status = 'sensitive';
    lastStatus = status;

    // Come back by ourselves the moment a snooze ends (the worker also clears it).
    clearTimeout(snoozeTimer);
    if (isSnoozed(settings)) snoozeTimer = window.setTimeout(() => apply({ ...settings, snoozeUntil: null }), settings.snoozeUntil! - Date.now() + 50);

    scheduleMoment(settings, status === 'active' || status === 'no-theme');

    const override = overrideFor(settings, normalizeHost(location.href))?.value;
    reactions =
      status === 'active' &&
      active.theme &&
      !active.theme.solemn &&
      settings.reactions.enabled &&
      override?.reactions !== false &&
      !(settings.respectReducedMotion && reduced.matches)
        ? { theme: active.theme, kinds: settings.reactions }
        : null;

    if (status !== 'active' || !active.theme) {
      deco?.destroy();
      deco = null;
      return;
    }
    const host = normalizeHost(location.href);
    const cfg = buildConfig(settings, active.theme, {
      override: overrideFor(settings, host)?.value,
      reducedMotion: settings.respectReducedMotion && reduced.matches,
    });
    if (!deco) deco = new Decorator(document.documentElement, 'page');
    deco.update(cfg);
  }

  /**
   * New Year's Eve: start a 10-second countdown at 23:59:50 local time, only on
   * a tab the user is actually looking at. Pages opened in the first half
   * minute of the new year still get the fireworks.
   */
  function scheduleMoment(settings: Settings, allowed: boolean) {
    clearTimeout(momentTimer);
    if (!settings.newYearMoment || !allowed || momentPlaying) return;
    const now = new Date();
    const justTurned = new Date(now.getFullYear(), 0, 1);
    const target = now.getTime() - justTurned.getTime() < 30_000 ? justTurned : new Date(now.getFullYear() + 1, 0, 1);
    const delay = target.getTime() - 10_000 - now.getTime();
    if (delay > 2 ** 31 - 1) return; // > ~24 days away; re-checked on the next page load
    momentTimer = window.setTimeout(() => {
      if (document.hidden || momentPlaying) return;
      momentPlaying = true;
      playNewYearMoment({
        target,
        lang: settings.language,
        happyText: settings.language === 'tr' ? 'Mutlu Yıllar' : 'Happy New Year', // kept inline: the i18n module would pull React into this script
        reducedMotion: settings.respectReducedMotion && reduced.matches,
        onDone: () => (momentPlaying = false),
      });
    }, Math.max(0, delay));
  }

  /**
   * Celebration reactions: listen (passively) for clicks on like/share/save/reply
   * buttons and play a themed burst. The page's own handling is never touched.
   */
  window.addEventListener(
    'click',
    (e) => {
      if (!reactions || !e.isTrusted) return;
      const hit = recognize(e.composedPath());
      if (!hit || !reactions.kinds[hit.kind]) return;
      let { clientX: x, clientY: y } = e;
      if (e.detail === 0 || (x === 0 && y === 0)) {
        // Keyboard activation (Enter/Space): burst from the button's centre.
        const r = hit.el.getBoundingClientRect();
        x = r.left + r.width / 2;
        y = r.top + r.height / 2;
      }
      playBurst(x, y, reactions.theme);
    },
    { capture: true, passive: true },
  );

  let started = false;
  // A card / CVV / SMS-code field added later (a shop's checkout step, a payment popup) stops
  // everything immediately. MutationObserver callbacks aren't throttled like timers are.
  new MutationObserver((records) => {
    if (!lastSettings || lastStatus !== 'active' || lastSettings.protectSensitive === false) return;
    for (const r of records) {
      for (const n of Array.from(r.addedNodes)) {
        if (n instanceof Element && sensitiveIn(n, lastSettings.protectLogins)) return apply(lastSettings);
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
  // One more look once everything (including scripts that build forms) has loaded.
  window.addEventListener('load', () => lastSettings && lastStatus === 'active' && apply(lastSettings), { once: true });

  // Pages also change address without reloading: re-check that every 1.5s as a backstop.
  let lastHref = location.href;
  window.setInterval(() => {
    if (!lastSettings || lastStatus !== 'active') {
      if (lastSettings && location.href !== lastHref) apply(lastSettings);
      lastHref = location.href;
      return;
    }
    const changedUrl = location.href !== lastHref;
    lastHref = location.href;
    if (changedUrl || (lastSettings.protectSensitive !== false && sensitivePage(document, lastSettings.protectLogins))) apply(lastSettings);
  }, 1500);

  const start = () => {
    if (started) return;
    started = true;
    void loadSettings().then(apply);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
    // Some heavy pages stream their HTML for a long time; once there is a body, don't wait forever.
    const early = () => (document.body ? start() : window.setTimeout(early, 500));
    window.setTimeout(early, 2500);
  } else start();

  onSettingsChange(apply);
  reduced.addEventListener('change', start);

  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
      if (msg?.type === 'pixelmagic:status') reply({ status: lastStatus, decorating: !!deco });
    });
  }
})();
