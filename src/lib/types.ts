export type Lang = 'en' | 'tr';
export type Localized = { en: string; tr: string };

export type Category = 'seasonal' | 'national' | 'holidays' | 'celebrations' | 'custom';

export type ParticleKind =
  | 'snow'
  | 'heart'
  | 'confetti'
  | 'leaf'
  | 'petal'
  | 'sparkle'
  | 'bat'
  | 'firework'
  | 'balloon'
  | 'crescent';

export type OrnamentKind =
  | 'lights'
  | 'tree'
  | 'gifts'
  | 'pumpkins'
  | 'web'
  | 'bunting'
  | 'flag'
  | 'hearts'
  | 'eggs'
  | 'tulips'
  | 'balloons'
  | 'sun'
  | 'kite'
  | 'lanterns';

export type EffectId = ParticleKind | OrnamentKind;

export type Slot = 'top' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export type AnimationStyle = 'gentle' | 'lively' | 'whimsical';

/** How a theme's date is resolved for a given year. */
export type DateRule =
  | { kind: 'fixed'; month: number; day: number }
  | { kind: 'easter' }
  | { kind: 'table'; dates: Record<number, string> }; // year -> "MM-DD" (lunar calendars)

export interface ThemeDef {
  id: string;
  category: Category;
  name: Localized;
  occasion: Localized;
  description: Localized;
  date: DateRule;
  /** Days before / after the occasion date during which the theme is live. */
  window: [number, number];
  /** Higher wins when two windows overlap (holiday beats season). */
  priority: number;
  sky: [string, string];
  accent: string;
  palette: string[];
  particles: ParticleKind[];
  ornaments: { kind: OrnamentKind; slot: Slot }[];
  note?: Localized;
}

export interface CustomDay {
  id: string;
  name: string;
  month: number;
  day: number;
  baseThemeId: string;
}

export interface SiteOverride {
  particles: boolean;
  ornaments: boolean;
  density: number; // 0-100
}

export interface Settings {
  enabled: boolean;
  /** Epoch ms until which decorations are paused; null when not snoozed. */
  snoozeUntil: number | null;
  /** Countdown + fireworks on open tabs at midnight on New Year's Eve. */
  newYearMoment: boolean;
  autoActivate: boolean;
  pinnedThemeId: string | null;
  language: Lang;
  intensity: number; // 0-100, animation speed/energy
  density: number; // 0-100, how many decorations
  animationStyle: AnimationStyle;
  disabledEffects: EffectId[];
  edgesOnly: boolean;
  respectReducedMotion: boolean;
  batterySaver: boolean;
  fadeNearCursor: boolean;
  siteMode: 'everywhere' | 'allowlist';
  allowlist: string[];
  blocklist: string[];
  siteOverrides: Record<string, SiteOverride>;
  disabledOccasions: string[];
  customDays: CustomDay[];
  notifications: {
    occasionStart: boolean;
    dayBefore: boolean;
    weeklyPreview: boolean;
  };
  onboarded: boolean;
}
