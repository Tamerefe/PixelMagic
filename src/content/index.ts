import { Decorator } from '../engine/decorator';
import { buildConfig } from '../engine/config';
import { resolveActive } from '../lib/occasions';
import { normalizeHost, overrideFor, siteStatus } from '../lib/sites';
import { loadSettings, onSettingsChange } from '../lib/storage';
import type { Settings } from '../lib/types';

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
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function apply(settings: Settings) {
    const active = resolveActive(settings);
    const status = siteStatus(settings, location.href, !!active.theme);
    lastStatus = status;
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
