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
  | 'lanterns'
  | 'ribbon'
  | 'halfmast';

export type EffectId = ParticleKind | OrnamentKind;

export type Slot = 'top' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export type AnimationStyle = 'gentle' | 'lively' | 'whimsical';

/** How a theme's date is resolved for a given year. */
export type DateRule =
  | { kind: 'fixed'; month: number; day: number }
  | { kind: 'easter' }
  /** e.g. 2nd Sunday of May. weekday: 0 = Sunday … 6 = Saturday. */
  | { kind: 'nthWeekday'; month: number; weekday: number; n: number }
  /**
   * A date on the Hijri (Umm al-Qura) calendar. With `weekday`, the first such
   * weekday on/after month/day is used. `offset` shifts by whole days — Kandil
   * nights are marked on the day whose evening begins the holy night.
   */
  | { kind: 'hijri'; month: number; day: number; weekday?: number; offset?: number };

/** One named date. Most themes have one; a theme like Kandil nights has several. */
export interface OccasionDef {
  id: string;
  occasion: Localized;
  date: DateRule;
}

export interface ThemeDef {
  id: string;
  category: Category;
  name: Localized;
  occasion: Localized;
  description: Localized;
  date: DateRule;
  /** Several named dates sharing this theme's look (each can be toggled on its own). */
  occasions?: OccasionDef[];
  /** Memorial days: no motion, no festive wording, no countdown. */
  solemn?: boolean;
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
  /** Celebration reactions on this site (missing = on). */
  reactions?: boolean;
  density: number; // 0-100
}

export interface Settings {
  enabled: boolean;
  /** Epoch ms until which decorations are paused; null when not snoozed. */
  snoozeUntil: number | null;
  /** Countdown + fireworks on open tabs at midnight on New Year's Eve. */
  newYearMoment: boolean;
  /** A themed burst when the user likes / shares / saves / replies on any site. */
  reactions: {
    enabled: boolean;
    like: boolean;
    share: boolean;
    save: boolean;
    comment: boolean;
  };
  autoActivate: boolean;
  pinnedThemeId: string | null;
  language: Lang;
  intensity: number; // 0-100, animation speed/energy
  density: number; // 0-100, how many decorations
  animationStyle: AnimationStyle;
  disabledEffects: EffectId[];
  edgesOnly: boolean;
  /** Keep particles off text, media and controls: they only show in empty space. */
  respectContent: boolean;
  /** Let snow settle on the top edges of videos and images. */
  snowPiles: boolean;
  /** Cursor wind and brushing settled snow off. */
  cursorPlay: boolean;
  respectReducedMotion: boolean;
  batterySaver: boolean;
  fadeNearCursor: boolean;
  /** Never run on banking, payment/checkout and government pages (or pages with card fields). */
  protectSensitive: boolean;
  /** Also stay off sign-in pages (any page with a password field). */
  protectLogins: boolean;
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
