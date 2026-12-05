import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, BatteryLow, Bell, BellRing, CalendarCheck, CalendarDays, Database, Download, ExternalLink, Eye, Gauge, Globe, Info, Keyboard, Languages, Lock, PartyPopper, Play, Bookmark, Heart, MessageCircle, MessageSquareHeart, MousePointerClick, Power, Repeat2, RotateCcw, ShieldCheck, Sparkles, Star, Wand2, ShieldAlert, type LucideIcon,
} from 'lucide-react';
import { BUILT_IN_OCCASION_IDS } from '../../data/themes';
import { nextNewYear, playNewYearMoment } from '../../engine/moment';
import { useI18n, type TKey } from '../../lib/i18n';
import { resetSettings, hasChrome } from '../../lib/storage';
import { PRIVACY_URL, VERSION, feedbackUrl } from '../../lib/nav';
import { STORE_URL, openPermissionSettings, openShortcutSettings } from '../../lib/platform';
import { cn } from '../../lib/cn';
import type { Lang } from '../../lib/types';
import { LogoMark, Wordmark } from '../../ui/Logo';
import { Button, Card, CardHeader, PageHeader, Select, SettingRow, Switch } from '../../ui/primitives';
import { useToast } from '../../ui/Toast';
import { useApp } from '../App';
import { playBurst } from '../../engine/burst';
import { resolveActive } from '../../lib/occasions';
import { recognize, type ReactionKind } from '../../lib/reactions';
import { THEME_BY_ID } from '../../data/themes';
import { go } from '../router';

const SECTIONS: { id: string; icon: LucideIcon; label: Parameters<ReturnType<typeof useI18n>['t']>[0] }[] = [
  { id: 'general', icon: Power, label: 'settings.general' },
  { id: 'activation', icon: Wand2, label: 'settings.auto' },
  { id: 'notifications', icon: Bell, label: 'settings.notifications' },
  { id: 'animation', icon: Gauge, label: 'settings.animation' },
  { id: 'reactions', icon: MousePointerClick, label: 'settings.reactions' },
  { id: 'permissions', icon: Globe, label: 'settings.permissions' },
  { id: 'privacy', icon: Lock, label: 'settings.privacy' },
  { id: 'about', icon: Info, label: 'settings.about' },
];

export function SettingsPage({ section }: { section: string | null }) {
  const { settings, update } = useApp();
  const { t } = useI18n();
  const toast = useToast();
  const [current, setCurrent] = useState(section ?? 'general');
  const [feedback, setFeedback] = useState('');
  const [shortcut, setShortcut] = useState(hasChrome ? '' : 'Alt+Shift+D');
  const [momentPlaying, setMomentPlaying] = useState(false);

  useEffect(() => {
    if (hasChrome && chrome.commands) chrome.commands.getAll().then((c) => setShortcut(c.find((x) => x.name === 'toggle-decorations')?.shortcut ?? ''));
  }, []);

  /** Preview the New Year's Eve moment right here, with a short 5-second countdown. */
  const tryMoment = () => {
    setMomentPlaying(true);
    playNewYearMoment({
      target: new Date(Date.now() + 5000),
      year: nextNewYear().getFullYear(),
      lang: settings.language,
      happyText: t('moment.happy'),
      reducedMotion: settings.respectReducedMotion && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      onDone: () => setMomentPlaying(false),
    });
  };

  useEffect(() => {
    if (section) window.setTimeout(() => document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
  }, [section]);

  // Scroll-spy: the active section is the last one whose top has scrolled near the
  // top of the viewport; at the very bottom of the page the last section wins.
  const clickLock = useRef(0);
  useEffect(() => {
    const onScroll = () => {
      if (Date.now() < clickLock.current) return; // a nav click already chose the section
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) return setCurrent(SECTIONS[SECTIONS.length - 1].id);
      let id = SECTIONS[0].id;
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= 140) id = s.id;
      }
      setCurrent(id);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const n = (k: keyof typeof settings.notifications, v: boolean) => update((s) => ({ notifications: { ...s.notifications, [k]: v } }));
  const r = (k: keyof typeof settings.reactions, v: boolean) => update((s) => ({ reactions: { ...s.reactions, [k]: v } }));
  const REACTIONS: { kind: ReactionKind; icon: LucideIcon }[] = [
    { kind: 'like', icon: Heart },
    { kind: 'share', icon: Repeat2 },
    { kind: 'save', icon: Bookmark },
    { kind: 'comment', icon: MessageCircle },
  ];
  /** The demo buttons go through the very same recognizer the content script uses on websites. */
  const tryReaction = (e: React.MouseEvent) => {
    const hit = recognize(e.nativeEvent.composedPath());
    if (!hit || !settings.reactions.enabled || !settings.reactions[hit.kind]) return;
    const theme = resolveActive(settings).theme;
    playBurst(e.clientX, e.clientY, theme && !theme.solemn ? theme : THEME_BY_ID.christmas);
  };
  const enabledCount = BUILT_IN_OCCASION_IDS.filter((id) => !settings.disabledOccasions.includes(id)).length;

  const exportSettings = () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'pixelmagic-settings.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />
      <div className="grid items-start gap-8 xl:grid-cols-[190px_minmax(0,1fr)]">
        <nav aria-label={t('settings.title')} className="sticky top-8 hidden space-y-0.5 xl:block">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#/settings?section=${s.id}`}
              onClick={(e) => {
                e.preventDefault();
                setCurrent(s.id);
                clickLock.current = Date.now() + 1000;
                document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className={cn('flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors', current === s.id ? 'bg-white/[0.05] text-fg' : 'text-fg-muted hover:text-fg')}
            >
              <s.icon size={15} className={current === s.id ? 'text-gold' : ''} aria-hidden />
              {t(s.label)}
            </a>
          ))}
        </nav>

        <div className="max-w-3xl space-y-5">
          <Card id="general" className="scroll-mt-8">
            <CardHeader icon={Power} title={t('settings.general')} />
            <div className="pb-2">
              <SettingRow icon={Sparkles} title={t('settings.enabled')} description={t('settings.enabledSub')} control={<Switch size="lg" checked={settings.enabled} onChange={(v) => update({ enabled: v })} label={t('settings.enabled')} />} />
              <SettingRow
                icon={Languages}
                title={t('settings.language')}
                description={t('settings.languageSub')}
                htmlFor="lang"
                control={
                  <Select id="lang" value={settings.language} onChange={(e) => update({ language: e.target.value as Lang })} className="w-36">
                    <option value="en">English</option>
                    <option value="tr">Türkçe</option>
                  </Select>
                }
              />
              <SettingRow
                icon={Keyboard}
                title={t('settings.shortcut')}
                description={t('settings.shortcutSub')}
                control={
                  <div className="flex items-center gap-2">
                    <kbd className="rounded-lg bg-ink/70 px-2 py-1 font-mono text-[12px] text-fg ring-1 ring-inset ring-white/10">{shortcut || t('settings.shortcutUnset')}</kbd>
                    <Button
                      size="sm"
                      variant="ghost"
                      iconRight={ExternalLink}
                      onClick={openShortcutSettings}
                    >
                      {t('settings.shortcutChange')}
                    </Button>
                  </div>
                }
              />
            </div>
          </Card>

          <Card id="activation" className="scroll-mt-8">
            <CardHeader icon={Wand2} title={t('settings.auto')} />
            <div className="pb-2">
              <SettingRow icon={CalendarCheck} title={t('settings.autoOn')} description={t('settings.autoOnSub')} control={<Switch checked={settings.autoActivate} onChange={(v) => update({ autoActivate: v })} label={t('settings.autoOn')} />} />
              <SettingRow
                icon={CalendarDays}
                title={t('settings.manageDays')}
                description={t('settings.manageDaysSub', { n: enabledCount, total: BUILT_IN_OCCASION_IDS.length })}
                control={
                  <Button size="sm" iconRight={ArrowRight} onClick={() => go('days')}>
                    {t('nav.days')}
                  </Button>
                }
              />
            </div>
          </Card>

          <Card id="notifications" className="scroll-mt-8">
            <CardHeader icon={Bell} title={t('settings.notifications')} />
            <div className="pb-2">
              <SettingRow icon={BellRing} title={t('settings.nStart')} description={t('settings.nStartSub')} control={<Switch checked={settings.notifications.occasionStart} onChange={(v) => n('occasionStart', v)} label={t('settings.nStart')} />} />
              <SettingRow icon={CalendarDays} title={t('settings.nBefore')} description={t('settings.nBeforeSub')} control={<Switch checked={settings.notifications.dayBefore} onChange={(v) => n('dayBefore', v)} label={t('settings.nBefore')} />} />
              <SettingRow icon={Star} title={t('settings.nWeekly')} description={t('settings.nWeeklySub')} control={<Switch checked={settings.notifications.weeklyPreview} onChange={(v) => n('weeklyPreview', v)} label={t('settings.nWeekly')} />} />
            </div>
          </Card>

          <Card id="animation" className="scroll-mt-8">
            <CardHeader icon={Gauge} title={t('settings.animation')} />
            <div className="pb-2">
              <SettingRow icon={Eye} title={t('settings.reduced')} description={t('settings.reducedSub')} control={<Switch checked={settings.respectReducedMotion} onChange={(v) => update({ respectReducedMotion: v })} label={t('settings.reduced')} />} />
              <SettingRow
                icon={PartyPopper}
                title={t('settings.newYear')}
                description={t('settings.newYearSub')}
                control={
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="ghost" icon={Play} onClick={tryMoment} disabled={momentPlaying}>
                      {t('settings.tryIt')}
                    </Button>
                    <Switch checked={settings.newYearMoment} onChange={(v) => update({ newYearMoment: v })} label={t('settings.newYear')} />
                  </div>
                }
              />
              <SettingRow icon={BatteryLow} title={t('settings.battery')} description={t('settings.batterySub')} control={<Switch checked={settings.batterySaver} onChange={(v) => update({ batterySaver: v })} label={t('settings.battery')} />} />
              <SettingRow
                icon={Wand2}
                title={t('nav.customize')}
                description={t('customize.subtitle')}
                control={
                  <Button size="sm" iconRight={ArrowRight} onClick={() => go('customize')}>
                    {t('settings.openCustomize')}
                  </Button>
                }
              />
            </div>
          </Card>

          <Card id="reactions" className="scroll-mt-8">
            <CardHeader icon={MousePointerClick} title={t('settings.reactions')} subtitle={t('settings.reactionsSub')} />
            <div className="pb-2">
              <SettingRow
                icon={Sparkles}
                title={t('settings.reactionsOn')}
                description={t('settings.reactionsNote')}
                control={<Switch checked={settings.reactions.enabled} onChange={(v) => r('enabled', v)} label={t('settings.reactionsOn')} />}
              />
              {REACTIONS.map(({ kind, icon }) => (
                <SettingRow
                  key={kind}
                  icon={icon}
                  title={t(`settings.react.${kind}` as TKey)}
                  description={t(`settings.react.${kind}Sub` as TKey)}
                  control={
                    <Switch
                      checked={settings.reactions.enabled && settings.reactions[kind]}
                      disabled={!settings.reactions.enabled}
                      onChange={(v) => r(kind, v)}
                      label={t(`settings.react.${kind}` as TKey)}
                    />
                  }
                />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-4">
              <span className="mr-1 text-[12.5px] font-medium text-fg-muted">{t('settings.reactionsTry')}</span>
              {REACTIONS.map(({ kind, icon: Icon }) => (
                <button
                  key={kind}
                  type="button"
                  aria-label={t(`settings.demo.${kind}` as TKey)}
                  onClick={tryReaction}
                  className="flex items-center gap-1.5 rounded-full bg-white/[0.05] px-3 py-1.5 text-[12.5px] font-medium text-fg ring-1 ring-inset ring-white/10 transition-all hover:bg-white/[0.09] active:scale-95"
                >
                  <Icon size={14} aria-hidden /> {t(`settings.demo.${kind}` as TKey)}
                </button>
              ))}
            </div>
          </Card>

          <Card id="permissions" className="scroll-mt-8">
            <CardHeader icon={Globe} title={t('settings.permissions')} />
            <div className="pb-2">
              <SettingRow
                icon={ShieldCheck}
                title={t('settings.permAccess')}
                description={t('settings.permAccessSub')}
                control={
                  <Button
                    size="sm"
                    iconRight={ExternalLink}
                    onClick={openPermissionSettings}
                  >
                    {t('settings.permManage')}
                  </Button>
                }
              />
              <SettingRow
                icon={Globe}
                title={t('settings.permSites')}
                description={t('settings.permSitesSub', { a: settings.allowlist.length, b: settings.blocklist.length })}
                control={
                  <Button size="sm" iconRight={ArrowRight} onClick={() => go('sites')}>
                    {t('nav.sites')}
                  </Button>
                }
              />
            </div>
          </Card>

          <Card id="privacy" className="scroll-mt-8">
            <CardHeader icon={Lock} title={t('settings.privacy')} />
            <ul className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
              {(['settings.privacy1', 'settings.privacy2', 'settings.privacy3', 'settings.privacy4'] as const).map((k) => (
                <li key={k} className="flex gap-2.5 rounded-xl bg-ink/40 p-3 text-[12.5px] leading-relaxed text-fg-muted ring-1 ring-inset ring-white/[0.05]">
                  <ShieldCheck size={16} className="mt-0.5 shrink-0 text-ok" aria-hidden />
                  {t(k)}
                </li>
              ))}
            </ul>
            <div className="pb-2">
              <SettingRow
                icon={ShieldAlert}
                title={t('sites.sensitiveOn')}
                description={t('sites.sensitiveOnSub')}
                control={<Switch checked={settings.protectSensitive} onChange={(v) => update({ protectSensitive: v })} label={t('sites.sensitiveOn')} />}
              />
            </div>
            <div className="px-5 pb-4">
              <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-gold hover:underline">
                {t('settings.privacyPolicy')} <ExternalLink size={12} aria-hidden />
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
              <Database size={15} className="text-fg-faint" aria-hidden />
              <span className="mr-auto text-[12.5px] text-fg-muted">{t('settings.data')}</span>
              <Button size="sm" variant="ghost" icon={Download} onClick={exportSettings}>
                {t('settings.export')}
              </Button>
              <Button
                size="sm"
                variant="danger"
                icon={RotateCcw}
                onClick={async () => {
                  if (!window.confirm(t('settings.resetConfirm'))) return;
                  await resetSettings();
                  toast(t('settings.resetDone'));
                }}
              >
                {t('settings.reset')}
              </Button>
            </div>
          </Card>

          <Card id="about" className="relative scroll-mt-8 overflow-hidden">
            <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-gold/15 blur-3xl" />
            <div className="relative flex flex-wrap items-center gap-5 p-6">
              <LogoMark size={64} glow />
              <div className="min-w-0 flex-1">
                <Wordmark size="lg" />
                <p className="text-[13px] font-medium text-gold">{t('brand.slogan')}</p>
                <p className="mt-0.5 text-[12px] text-fg-faint">{t('nav.version', { v: VERSION })} · Manifest V3</p>
              </div>
            </div>
            <p className="relative px-6 text-[13.5px] leading-relaxed text-fg-muted">{t('settings.aboutText')}</p>
            <div className="relative mt-5 border-t border-line p-5">
              <label htmlFor="fb" className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-fg">
                <MessageSquareHeart size={15} className="text-gold" aria-hidden /> {t('settings.feedback')}
              </label>
              <textarea
                id="fb"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                rows={3}
                placeholder={t('settings.feedbackPh')}
                className="w-full resize-none rounded-xl border border-line-strong bg-ink/60 px-3 py-2 text-[13px] text-fg placeholder:text-fg-faint focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="primary" icon={MessageSquareHeart} onClick={() => window.open(feedbackUrl(feedback))}>
                  {t('settings.feedback')}
                </Button>
                <Button icon={Star} iconRight={ExternalLink} onClick={() => window.open(STORE_URL)}>
                  {t('settings.rate')}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
