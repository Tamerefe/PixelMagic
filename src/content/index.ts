import { Decorator } from '../engine/decorator';
import { buildConfig } from '../engine/config';
import { resolveActive } from '../lib/occasions';
import { playNewYearMoment } from '../engine/moment';
import { playBurst } from '../engine/burst';
import { recognize } from '../lib/reactions';
import { isSnoozed, normalizeHost, overrideFor, siteStatus } from '../lib/sites';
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

  function apply(settings: Settings) {
    const active = resolveActive(settings);
    const status = siteStatus(settings, location.href, !!active.theme);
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

  const start = () => loadSettings().then(apply);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();

  onSettingsChange(apply);
  reduced.addEventListener('change', start);

  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
      if (msg?.type === 'pixelmagic:status') reply({ status: lastStatus, decorating: !!deco });
    });
  }
})();
