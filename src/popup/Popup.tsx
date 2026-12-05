import { useEffect, useMemo, useState } from 'react';
import { CalendarHeart, ChevronRight, Info, LayoutGrid, MessageSquareHeart, Moon, Pin, Settings as SettingsIcon, SlidersHorizontal, Sparkles, type LucideIcon } from 'lucide-react';
import { THEMES, THEME_BY_ID } from '../data/themes';
import { I18nProvider, useI18n, type TKey } from '../lib/i18n';
import { countdownTarget, resolveActive, upcoming } from '../lib/occasions';
import { hostMatches, isSnoozed, normalizeHost, siteStatus, snoozeTarget, type SiteReason } from '../lib/sites';
import { hasChrome } from '../lib/storage';
import { useSettings, useNow } from '../lib/useSettings';
import { VERSION, feedbackUrl, openApp } from '../lib/nav';
import { cn } from '../lib/cn';
import type { Settings } from '../lib/types';
import { LogoMark, Wordmark } from '../ui/Logo';
import { Badge, Button, IconButton, Switch } from '../ui/primitives';
import { ThemePreview } from '../ui/ThemePreview';
import { Countdown } from '../ui/Countdown';

const DEV_URL = 'https://github.com/trending';

function useCurrentTab() {
  // Outside the extension (dev server / store screenshots) a ?url= parameter stands in for the current tab.
  const [url, setUrl] = useState<string | undefined>(hasChrome ? undefined : (new URLSearchParams(location.search).get('url') ?? DEV_URL));
  const [pageStatus, setPageStatus] = useState<string | null>(null);
  useEffect(() => {
    if (!hasChrome || !chrome.tabs) return;
    chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
      setUrl(tab?.url);
      // The page knows more than its address (e.g. a card form on a shop's checkout step).
      if (tab?.id !== undefined)
        chrome.tabs
          .sendMessage(tab.id, { type: 'pixelmagic:status' })
          .then((r: { status?: string } | undefined) => setPageStatus(r?.status ?? null))
          .catch(() => undefined);
    });
  }, []);
  return { url, pageStatus };
}

/** The keys actually bound to the toggle command (the user may have changed them). */
function useShortcut() {
  const [keys, setKeys] = useState(hasChrome ? '' : 'Alt+Shift+D');
  useEffect(() => {
    if (!hasChrome || !chrome.commands) return;
    chrome.commands.getAll().then((cmds) => setKeys(cmds.find((c) => c.name === 'toggle-decorations')?.shortcut ?? ''));
  }, []);
  return keys;
}

export function Popup() {
  const { settings, update, ready } = useSettings();
  return (
    <I18nProvider lang={settings.language}>
      <div className={cn('relative w-[380px] overflow-hidden bg-ink transition-opacity duration-300', ready ? 'opacity-100' : 'opacity-0')}>
        <PopupBody settings={settings} update={update} />
      </div>
    </I18nProvider>
  );
}

const SITE_TEXT: Record<SiteReason, TKey> = {
  active: 'popup.siteActive',
  paused: 'popup.sitePaused',
  snoozed: 'popup.siteSnoozed',
  sensitive: 'popup.siteSensitive',
  blocked: 'popup.siteBlocked',
  'not-allowed': 'popup.siteNotAllowed',
  restricted: 'popup.siteRestricted',
  'no-theme': 'popup.siteNoTheme',
};

function PopupBody({ settings, update }: { settings: Settings; update: (p: Partial<Settings> | ((s: Settings) => Partial<Settings>)) => void }) {
  const { t, l, fmtDate } = useI18n();
  const now = useNow(60_000);
  const { url, pageStatus } = useCurrentTab();
  const active = useMemo(() => resolveActive(settings, now), [settings, now]);
  const target = useMemo(() => countdownTarget(settings, now), [settings, now]);
  const upcomingCount = useMemo(() => upcoming(settings, now).filter((o) => o.date.getTime() - now.getTime() < 90 * 86400000).length, [settings, now]);
  const theme = active.theme ?? THEME_BY_ID.winter;
  const snoozed = isSnoozed(settings, now.getTime());
  const live = settings.enabled && !!active.theme && !snoozed;
  const shortcut = useShortcut();
  const fmtTime = (ms: number) => new Intl.DateTimeFormat(settings.language === 'tr' ? 'tr-TR' : 'en-US', { hour: 'numeric', minute: '2-digit' }).format(ms);
  const host = url ? normalizeHost(url) : '';
  const status: SiteReason = pageStatus === 'sensitive' ? 'sensitive' : siteStatus(settings, url, !!active.theme);

  const toggleSite = () => {
    if (status === 'blocked') {
      const entry = hostMatches(settings.blocklist, host);
      update((s) => ({ blocklist: s.blocklist.filter((h) => h !== entry) }));
    } else if (status === 'not-allowed') {
      update((s) => ({ allowlist: [...s.allowlist, host] }));
    } else {
      update((s) => ({ blocklist: [...s.blocklist, host] }));
    }
  };

  return (
    <>
      {/* ambient theme glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[460px] -translate-x-1/2 rounded-full opacity-40 blur-3xl transition-colors duration-700"
        style={{ background: `radial-gradient(closest-side, ${live ? theme.accent : '#3A3F52'}, transparent)` }}
      />

      {/* Header */}
      <header className="relative flex items-center gap-2.5 px-4 pb-3 pt-4">
        <LogoMark size={32} glow />
        <div className="min-w-0 flex-1 leading-tight">
          <Wordmark size="sm" />
          <p className="flex items-center gap-1.5 truncate text-[11.5px] text-fg-muted">
            {active.occasion ? (
              <>
                <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: theme.accent }} aria-hidden />
                <span className="truncate">
                  {l(active.occasion.occasion)} · {fmtDate(active.occasion.date)}
                </span>
              </>
            ) : (
              <span className="truncate">{t('brand.slogan')}</span>
            )}
          </p>
        </div>
        <IconButton icon={SettingsIcon} label={t('popup.settings')} onClick={() => openApp('/settings')} />
      </header>

      {/* Status card */}
      <section aria-label={t('popup.currentTheme')} className="relative mx-4 rounded-2xl border border-line bg-surface p-2.5 shadow-card">
        <div className="relative">
          <ThemePreview
            theme={theme}
            look={settings}
            variant="mini"
            url={host || 'pixelmagic.app'}
            paused={!live}
            className={cn('h-[136px] transition-[filter,opacity] duration-500', !live && 'opacity-60 grayscale-[0.7]')}
          />
          <div className="absolute left-2 top-8 flex gap-1.5">
            {live && theme.solemn ? (
              <Badge tone="muted" className="bg-ink/70 backdrop-blur">
                {t('common.today')}
              </Badge>
            ) : live ? (
              <Badge tone="green" dot pulse className="bg-ink/70 backdrop-blur">
                {t('common.live')}
              </Badge>
            ) : (
              <Badge tone="muted" dot className="bg-ink/70 backdrop-blur">
                {t('common.paused')}
              </Badge>
            )}
          </div>
          {active.source === 'pinned' && (
            <Badge tone="gold" icon={Pin} className="absolute right-2 top-8 bg-ink/70 backdrop-blur">
              {t('popup.pinned')}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-3 px-1.5 pb-1 pt-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-faint">{t('popup.currentTheme')}</p>
            {active.theme ? (
              <h1 className="truncate font-display text-[18px] font-semibold tracking-[-0.015em] text-fg">{l(active.theme.name)}</h1>
            ) : (
              <h1 className="truncate font-display text-[16px] font-semibold text-fg">{t('popup.noTheme')}</h1>
            )}
            {snoozed ? (
              <p className="mt-0.5 flex items-center gap-1.5 text-[12px] font-medium text-gold">
                <Moon size={12} aria-hidden />
                {t('popup.snoozedUntil', { time: fmtTime(settings.snoozeUntil!) })}
                <span aria-hidden className="text-fg-faint">·</span>
                <button type="button" onClick={() => update({ snoozeUntil: null })} className="rounded font-semibold text-fg underline decoration-white/30 underline-offset-2 hover:decoration-gold">
                  {t('popup.resume')}
                </button>
              </p>
            ) : (
              <p className={cn('mt-0.5 flex items-center gap-1.5 text-[12px] font-medium', live ? 'text-ok' : 'text-fg-muted')}>
                <span className={cn('h-1.5 w-1.5 rounded-full', live ? 'bg-ok shadow-[0_0_8px_#4ADE9B]' : 'bg-fg-faint')} aria-hidden />
                {settings.enabled ? (active.theme ? t('common.active') : t('popup.noThemeSub')) : t('common.paused')}
                {live && (
                  <span role="group" aria-label={t('popup.snooze')} className="ml-1 flex items-center gap-1 font-normal">
                    <span aria-hidden className="text-fg-faint">·</span>
                    <Moon size={11} className="text-fg-faint" aria-hidden />
                    <span className="sr-only">{t('popup.snooze')}:</span>
                    {(['1h', 'today'] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => update({ snoozeUntil: snoozeTarget(k) })}
                        title={`${t('popup.snooze')} — ${k === '1h' ? t('popup.snooze1h') : t('popup.snoozeToday')}`}
                        className="rounded-full bg-white/[0.04] px-1.5 py-px text-[11px] font-medium text-fg-muted ring-1 ring-inset ring-white/[0.07] transition-colors hover:text-fg hover:ring-gold/40"
                      >
                        {k === '1h' ? t('popup.snooze1h') : t('popup.snoozeToday')}
                      </button>
                    ))}
                  </span>
                )}
              </p>
            )}
          </div>
          <span title={shortcut ? t('popup.shortcutHint', { keys: shortcut }) : undefined} aria-keyshortcuts={shortcut || undefined}>
            <Switch size="lg" checked={settings.enabled && !snoozed} onChange={(v) => update({ enabled: v, snoozeUntil: null })} label={t('popup.toggleLabel')} />
          </span>
        </div>


        {target && (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-ink/50 px-2.5 py-2 ring-1 ring-inset ring-white/[0.05]">
            <div className="flex min-w-0 items-center gap-2">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-gold/10 text-gold">
                <CalendarHeart size={15} aria-hidden />
              </span>
              <div className="min-w-0 leading-tight">
                <p className="text-[10.5px] text-fg-faint">{target.key === active.occasion?.key ? t('popup.bigDay') : t('popup.nextUp')}</p>
                <p className="truncate text-[12px] font-medium text-fg">{t('popup.countdown', { name: l(target.occasion) })}</p>
              </div>
            </div>
            <Countdown to={target.date} size="sm" />
          </div>
        )}
      </section>

      {/* This site */}
      {host && (
        <section aria-label={t('popup.thisSite')} className="relative mx-4 mt-2.5 flex items-center gap-2.5 rounded-xl border border-line bg-surface/60 px-3 py-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-surface-3 to-surface-2 font-display text-[13px] font-semibold uppercase text-fg ring-1 ring-inset ring-white/10">
            {host[0]}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[13px] font-medium text-fg">{host}</p>
            <p className={cn('truncate text-[11.5px]', status === 'active' ? 'text-ok' : 'text-fg-muted')}>{t(SITE_TEXT[status])}</p>
          </div>
          {status !== 'restricted' && status !== 'paused' && status !== 'snoozed' && status !== 'sensitive' && (
            <Button size="sm" variant={status === 'blocked' || status === 'not-allowed' ? 'primary' : 'secondary'} onClick={toggleSite}>
              {status === 'blocked' ? t('popup.includeSite') : status === 'not-allowed' ? t('popup.allowSite') : t('popup.excludeSite')}
            </Button>
          )}
          <IconButton icon={ChevronRight} size="sm" label={t('nav.sites')} onClick={() => openApp(`/sites?host=${encodeURIComponent(host)}`)} />
        </section>
      )}

      {/* Quick actions */}
      <nav aria-label="Quick actions" className="relative mx-4 mt-2.5 grid grid-cols-3 gap-2">
        <QuickAction icon={LayoutGrid} label={t('popup.explore')} sub={t('popup.exploreSub', { n: THEMES.length })} onClick={() => openApp('/themes')} />
        <QuickAction icon={SlidersHorizontal} label={t('popup.customize')} sub={t('popup.customizeSub')} onClick={() => openApp('/customize')} />
        <QuickAction icon={CalendarHeart} label={t('popup.days')} sub={t('popup.daysSub', { n: upcomingCount })} onClick={() => openApp('/days')} />
      </nav>

      {/* Footer */}
      <footer className="relative mt-3 flex items-center border-t border-line px-2 py-1.5">
        <FooterLink icon={SettingsIcon} label={t('nav.settings')} onClick={() => openApp('/settings')} />
        <FooterLink icon={Info} label={t('popup.about')} onClick={() => openApp('/settings?section=about')} />
        <FooterLink icon={MessageSquareHeart} label={t('popup.feedback')} onClick={() => window.open(feedbackUrl())} />
        <span className="ml-auto flex items-center gap-1 pr-2 text-[11px] text-fg-faint">
          <Sparkles size={11} aria-hidden /> v{VERSION}
        </span>
      </footer>
    </>
  );
}

function QuickAction({ icon: Icon, label, sub, onClick }: { icon: LucideIcon; label: string; sub: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={sub}
      className="group flex flex-col items-start gap-1.5 rounded-xl border border-line bg-surface/60 p-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-gold/30 hover:bg-surface hover:shadow-glow-sm"
    >
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-gold/20 to-ember/5 text-gold ring-1 ring-inset ring-gold/20 transition-transform duration-200 group-hover:scale-105">
        <Icon size={16} aria-hidden />
      </span>
      <span className="leading-tight">
        <span className="block whitespace-nowrap text-[12px] font-semibold tracking-[-0.01em] text-fg">{label}</span>
        <span className="block truncate text-[11px] text-fg-faint">{sub}</span>
      </span>
    </button>
  );
}

function FooterLink({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12px] text-fg-muted transition-colors hover:bg-white/5 hover:text-fg">
      <Icon size={13} aria-hidden />
      {label}
    </button>
  );
}
