import type { Settings, SiteOverride, ThemeDef } from '../lib/types';
import type { DecorConfig } from './decorator';

export function buildConfig(
  settings: Pick<Settings, 'intensity' | 'density' | 'animationStyle' | 'disabledEffects' | 'edgesOnly' | 'batterySaver' | 'fadeNearCursor'> &
    Partial<Pick<Settings, 'respectContent' | 'snowPiles' | 'cursorPlay'>>,
  theme: ThemeDef,
  opts: { override?: SiteOverride | null; reducedMotion?: boolean; still?: boolean } = {},
): DecorConfig {
  const o = opts.override;
  return {
    theme,
    intensity: settings.intensity / 100,
    density: (o ? o.density : settings.density) / 100,
    style: settings.animationStyle,
    disabled: settings.disabledEffects,
    edgesOnly: settings.edgesOnly,
    particles: o ? o.particles : true,
    ornaments: o ? o.ornaments : true,
    still: !!opts.still || !!opts.reducedMotion || !!theme.solemn,
    maxFps: settings.batterySaver ? 30 : 60,
    fadeNearCursor: settings.fadeNearCursor,
    respectContent: settings.respectContent ?? true,
    snowPiles: (settings.respectContent ?? true) && (settings.snowPiles ?? true),
    cursorPlay: settings.cursorPlay ?? true,
  };
}
