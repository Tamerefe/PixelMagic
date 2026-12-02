import { createContext, useContext, useMemo } from 'react';
import { CalendarHeart, Globe, LayoutGrid, Palette, Settings as SettingsIcon, SlidersHorizontal, type LucideIcon } from 'lucide-react';
import { I18nProvider, useI18n, type TKey } from '../lib/i18n';
import { resolveActive } from '../lib/occasions';
import { useSettings } from '../lib/useSettings';
import { VERSION } from '../lib/nav';
import { cn } from '../lib/cn';
import type { Lang, Settings } from '../lib/types';
import { Logo } from '../ui/Logo';
import { Badge, Segmented } from '../ui/primitives';
import { ThemePreview } from '../ui/ThemePreview';
import { ToastProvider } from '../ui/Toast';
import { go, useRoute, type Route } from './router';
import { Gallery } from './pages/Gallery';
import { Customize } from './pages/Customize';
import { SpecialDays } from './pages/SpecialDays';
import { Sites } from './pages/Sites';
import { SettingsPage } from './pages/SettingsPage';
import { BrandKit } from './pages/BrandKit';

type Update = (p: Partial<Settings> | ((s: Settings) => Partial<Settings>)) => void;
const AppCtx = createContext<{ settings: Settings; update: Update }>(null!);
export const useApp = () => useContext(AppCtx);

const NAV: { route: Route; label: TKey; icon: LucideIcon }[] = [
  { route: 'themes', label: 'nav.themes', icon: LayoutGrid },
  { route: 'customize', label: 'nav.customize', icon: SlidersHorizontal },
  { route: 'days', label: 'nav.days', icon: CalendarHeart },
  { route: 'sites', label: 'nav.sites', icon: Globe },
  { route: 'settings', label: 'nav.settings', icon: SettingsIcon },
  { route: 'brand', label: 'nav.brand', icon: Palette },
];

export function App() {
  const { settings, update, ready } = useSettings();
  const ctx = useMemo(() => ({ settings, update }), [settings, update]);
  return (
    <I18nProvider lang={settings.language}>
      <AppCtx.Provider value={ctx}>
        <ToastProvider>
          <div className={cn('min-h-screen transition-opacity duration-300', ready ? 'opacity-100' : 'opacity-0')}>
            <Shell />
          </div>
        </ToastProvider>
      </AppCtx.Provider>
    </I18nProvider>
  );
}

function Shell() {
  const { route, query } = useRoute();
  const { t } = useI18n();
  const page = {
    themes: <Gallery welcome={query.get('welcome') === '1'} />,
    customize: <Customize />,
    days: <SpecialDays openAdd={query.get('add') === '1'} />,
    sites: <Sites host={query.get('host')} />,
    settings: <SettingsPage section={query.get('section')} />,
    brand: <BrandKit />,
  }[route];

  return (
    <div className="relative flex min-h-screen">
      {/* ambient background */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/3 h-[420px] w-[720px] rounded-full bg-gold/[0.07] blur-[120px]" />
        <div className="absolute -right-40 top-1/3 h-[380px] w-[520px] rounded-full bg-ember/[0.05] blur-[120px]" />
      </div>

      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-gold focus:px-3 focus:py-2 focus:text-ink">
        Skip to content
      </a>

      <Sidebar route={route} />

      <div className="relative min-w-0 flex-1">
        {/* compact top nav for narrow windows */}
        <div className="sticky top-0 z-30 border-b border-line bg-ink/85 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between px-5 py-3">
            <Logo size="sm" />
            <LangSwitch />
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2" aria-label="Sections">
            {NAV.map((n) => (
              <a
                key={n.route}
                href={`#/${n.route}`}
                aria-current={route === n.route ? 'page' : undefined}
                className={cn('flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px]', route === n.route ? 'bg-surface-2 text-fg' : 'text-fg-muted')}
              >
                <n.icon size={14} aria-hidden /> {t(n.label)}
              </a>
            ))}
          </nav>
        </div>

        <main id="main" key={route} className="mx-auto w-full max-w-[1180px] px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
          {page}
        </main>
      </div>
    </div>
  );
}

function Sidebar({ route }: { route: Route }) {
  const { t, l, fmtDate } = useI18n();
  const { settings } = useApp();
  const active = resolveActive(settings);
  return (
    <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 flex-col border-r border-line bg-[#0E1017]/80 px-4 py-6 backdrop-blur lg:flex">
      <a href="#/themes" className="mb-8 px-2" aria-label="PixelMagic home">
        <Logo />
      </a>
      <nav aria-label="Sections" className="space-y-0.5">
        {NAV.map((n) => {
          const on = route === n.route;
          return (
            <a
              key={n.route}
              href={`#/${n.route}`}
              aria-current={on ? 'page' : undefined}
              className={cn(
                'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-all duration-150',
                on ? 'bg-surface-2 text-fg shadow-[0_1px_0_rgba(255,255,255,0.05)_inset]' : 'text-fg-muted hover:bg-white/[0.03] hover:text-fg',
              )}
            >
              {on && <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-brand-gradient" aria-hidden />}
              <n.icon size={17} className={cn('transition-colors', on ? 'text-gold' : 'text-fg-faint group-hover:text-fg-muted')} aria-hidden />
              {t(n.label)}
            </a>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3">
        <button
          type="button"
          onClick={() => go('themes')}
          className="block w-full rounded-2xl border border-line bg-surface p-2 text-left shadow-card transition-colors hover:border-gold/25"
        >
          {active.theme ? (
            <>
              <ThemePreview theme={active.theme} look={settings} variant="mini" paused={!settings.enabled} className="h-[92px]" url="pixelmagic.app" />
              <div className="px-1.5 pb-1 pt-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-fg-faint">{t('nav.liveNow')}</span>
                  {settings.enabled ? <Badge tone="green" dot pulse>{t('common.live')}</Badge> : <Badge>{t('common.paused')}</Badge>}
                </div>
                <p className="mt-1 truncate font-display text-[14px] font-semibold text-fg">{l(active.theme.name)}</p>
                {active.occasion && <p className="text-[11.5px] text-fg-muted">{t('gallery.liveUntil', { date: fmtDate(new Date(active.occasion.end.getTime() - 1)) })}</p>}
              </div>
            </>
          ) : (
            <p className="p-2 text-[12px] text-fg-muted">{t('nav.nothingLive')}</p>
          )}
        </button>
        <div className="flex items-center justify-between px-1">
          <LangSwitch />
          <span className="text-[11px] text-fg-faint">{t('nav.version', { v: VERSION })}</span>
        </div>
      </div>
    </aside>
  );
}

function LangSwitch() {
  const { settings, update } = useApp();
  const { t } = useI18n();
  return (
    <Segmented<Lang>
      size="sm"
      label={t('settings.language')}
      value={settings.language}
      onChange={(v) => update({ language: v })}
      options={[
        { value: 'en', label: 'EN', hint: 'English' },
        { value: 'tr', label: 'TR', hint: 'Türkçe' },
      ]}
    />
  );
}
