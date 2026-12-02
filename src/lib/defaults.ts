import type { Settings } from './types';

export const DEFAULT_SETTINGS: Settings = {
  enabled: true,
  snoozeUntil: null,
  newYearMoment: true,
  reactions: { enabled: true, like: true, share: true, save: true, comment: false },
  autoActivate: true,
  pinnedThemeId: null,
  language: 'en',
  intensity: 55,
  density: 50,
  animationStyle: 'gentle',
  disabledEffects: [],
  edgesOnly: false,
  respectReducedMotion: true,
  batterySaver: false,
  fadeNearCursor: true,
  siteMode: 'everywhere',
  allowlist: ['github.com', 'medium.com', 'wikipedia.org', 'notion.so'],
  blocklist: ['meet.google.com', 'zoom.us', 'ziraatbank.com.tr', 'docs.google.com'],
  siteOverrides: {
    'youtube.com': { particles: false, ornaments: true, density: 35 },
    'github.com': { particles: true, ornaments: true, density: 60 },
    'x.com': { particles: true, ornaments: false, density: 30 },
  },
  disabledOccasions: [],
  customDays: [
    { id: 'c-elif', name: "Elif's Birthday", month: 3, day: 14, baseThemeId: 'birthday' },
    { id: 'c-anniv', name: 'Our Anniversary', month: 6, day: 8, baseThemeId: 'valentines' },
  ],
  notifications: { occasionStart: true, dayBefore: false, weeklyPreview: false },
  onboarded: false,
};
