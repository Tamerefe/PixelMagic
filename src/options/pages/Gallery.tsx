import { useMemo, useState } from 'react';
import { CalendarDays, Check, Eye, Plus, RotateCcw, Search, SlidersHorizontal, Sparkles, Wand2, X } from 'lucide-react';
import { CATEGORIES, EFFECTS, THEMES, themeEffects } from '../../data/themes';
import { useI18n } from '../../lib/i18n';
import { daysUntil, listOccasions, resolveActive, type Occasion } from '../../lib/occasions';
import { EFFECT_ICONS } from '../../lib/effectIcons';
import { cn } from '../../lib/cn';
import type { Category, ThemeDef } from '../../lib/types';
import { Badge, Button, Card, IconButton, PageHeader, TextInput } from '../../ui/primitives';
import { ThemePreview } from '../../ui/ThemePreview';
import { Modal } from '../../ui/Modal';
import { useToast } from '../../ui/Toast';
import { useApp } from '../App';
import { go } from '../router';

export function Gallery({ welcome }: { welcome: boolean }) {
  const { settings, update } = useApp();
  const { t, l, fmtDate } = useI18n();
  const toast = useToast();
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [q, setQ] = useState('');
  const [previewing, setPreviewing] = useState<ThemeDef | null>(null);
  const [showWelcome, setShowWelcome] = useState(welcome);

  const now = new Date();
  const active = resolveActive(settings, now);
  const occasions = useMemo(() => listOccasions({ ...settings, disabledOccasions: [] }, now), [settings]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Next (or current) occurrence for each theme. */
  const nextFor = (id: string): Occasion | undefined => occasions.find((o) => o.theme.id === id && !o.custom && o.end > now);

  const filtered = THEMES.filter((th) => (cat === 'all' || th.category === cat) && (!q || `${l(th.name)} ${l(th.occasion)} ${th.name.en}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => {
    const da = nextFor(a.id)?.date.getTime() ?? Infinity;
    const db = nextFor(b.id)?.date.getTime() ?? Infinity;
    return da - db;
  });

  const activate = (th: ThemeDef) => {
    update({ pinnedThemeId: th.id, enabled: true });
    toast(t('gallery.activated', { name: l(th.name) }));
    setPreviewing(null);
  };

  const counts = (c: Category | 'all') => (c === 'all' ? THEMES.length : THEMES.filter((th) => th.category === c).length + (c === 'custom' ? settings.customDays.length : 0));

  return (
    <>
      <PageHeader
        title={t('gallery.title')}
        subtitle={t('gallery.subtitle')}
        action={<TextInput icon={Search} placeholder={t('gallery.search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('gallery.search')} className="w-full sm:w-72" />}
      />

      {showWelcome && (
        <div className="relative mb-6 flex items-center gap-4 overflow-hidden rounded-2xl border border-gold/25 bg-gradient-to-r from-gold/[0.12] via-ember/[0.06] to-transparent px-5 py-4 animate-fade-up">
          <Wand2 className="shrink-0 text-gold" size={22} aria-hidden />
          <div className="flex-1">
            <p className="font-display text-[15px] font-semibold text-fg">{t('gallery.welcomeTitle')}</p>
            <p className="text-[13px] text-fg-muted">
              {t('gallery.welcomeText')}
            </p>
          </div>
          <IconButton icon={X} label={t('common.close')} onClick={() => setShowWelcome(false)} />
        </div>
      )}

      {/* Featured / live now */}
      {active.theme && cat === 'all' && !q && (
        <Card className="mb-8 overflow-hidden animate-fade-up">
          <div className="grid gap-0 md:grid-cols-[1.35fr_1fr]">
            <div className="p-3">
              <ThemePreview theme={active.theme} look={settings} variant="hero" url="medium.com/@elif/winter-reads" className="aspect-[16/10] w-full" paused={!settings.enabled} />
            </div>
            <div className="flex flex-col p-6 md:pl-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="green" dot pulse>
                  {t('gallery.featured')}
                </Badge>
                <Badge tone="muted">{l(CATEGORIES.find((c) => c.id === active.theme!.category)!.label)}</Badge>
              </div>
              <h2 className="mt-3 font-display text-[28px] font-semibold leading-tight tracking-[-0.02em] text-fg">{l(active.theme.name)}</h2>
              <p className="mt-1 flex items-center gap-1.5 text-[13px] text-fg-muted">
                <CalendarDays size={14} aria-hidden />
                {l(active.theme.occasion)}
                {active.occasion && <> · {t('gallery.liveUntil', { date: fmtDate(new Date(active.occasion.end.getTime() - 1), { month: 'long', day: 'numeric' }) })}</>}
              </p>
              <p className="mt-4 text-[14px] leading-relaxed text-fg-muted">{l(active.theme.description)}</p>

              <p className="mb-2 mt-5 text-[11px] font-medium uppercase tracking-[0.08em] text-fg-faint">{t('gallery.effects')}</p>
              <EffectChips theme={active.theme} />

              {active.source === 'pinned' && (
                <div className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-ink/60 px-3 py-2 text-[12.5px] text-fg-muted ring-1 ring-inset ring-white/[0.06]">
                  {t('gallery.pinnedNote')}
                  <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => update({ pinnedThemeId: null })}>
                    {t('gallery.returnAuto')}
                  </Button>
                </div>
              )}
              <div className="mt-auto flex flex-wrap gap-2 pt-6">
                <Button variant="primary" icon={SlidersHorizontal} onClick={() => go('customize')}>
                  {t('gallery.customizeTheme')}
                </Button>
                <Button icon={Eye} onClick={() => setPreviewing(active.theme)}>
                  {t('common.preview')}
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Categories */}
      <div role="tablist" aria-label="Categories" className="mb-5 flex gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((c) => {
          const on = cat === c.id;
          return (
            <button
              key={c.id}
              role="tab"
              aria-selected={on}
              type="button"
              onClick={() => setCat(c.id)}
              className={cn(
                'flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all duration-150',
                on ? 'bg-fg text-ink' : 'bg-surface text-fg-muted ring-1 ring-inset ring-white/[0.07] hover:text-fg',
              )}
            >
              {l(c.label)}
              <span className={cn('rounded-full px-1.5 text-[11px] tabular-nums', on ? 'bg-ink/10' : 'bg-white/[0.06]')}>{counts(c.id)}</span>
            </button>
          );
        })}
      </div>

      {/* Grid */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((th, i) => (
          <ThemeCard
            key={th.id}
            theme={th}
            index={i}
            next={nextFor(th.id)}
            isLive={active.theme?.id === th.id}
            onPreview={() => setPreviewing(th)}
            onActivate={() => activate(th)}
          />
        ))}
        {(cat === 'custom' || cat === 'all') &&
          !q &&
          settings.customDays.map((c) => {
            const th = THEMES.find((x) => x.id === c.baseThemeId) ?? THEMES[THEMES.length - 1];
            const date = new Date(now.getFullYear(), c.month - 1, c.day);
            if (date < now) date.setFullYear(now.getFullYear() + 1);
            return (
              <Card key={c.id} as="article" className="group flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-gold/20">
                <div className="relative p-2.5 pb-0">
                  <ThemePreview theme={th} variant="card" className="aspect-[16/10]" url="your-day.app" />
                  <DateTag date={date} />
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <Badge tone="gold" className="self-start">
                    {t('gallery.yourDay')}
                  </Badge>
                  <h3 className="mt-2 font-display text-[16px] font-semibold text-fg">{c.name}</h3>
                  <p className="text-[12.5px] text-fg-muted">
                    {l(th.name)} · {daysUntil(date) === 0 ? t('common.today') : t('common.inDays', { n: daysUntil(date) })}
                  </p>
                  <div className="mt-auto flex gap-2 pt-4">
                    <Button size="sm" icon={Eye} onClick={() => setPreviewing(th)} className="flex-1">
                      {t('common.preview')}
                    </Button>
                    <Button size="sm" icon={CalendarDays} onClick={() => go('days')} className="flex-1">
                      {t('common.edit')}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        {(cat === 'custom' || cat === 'all') && !q && (
          <button
            type="button"
            onClick={() => go('days', { add: '1' })}
            className="group flex min-h-[300px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/15 p-6 text-center transition-all duration-200 hover:border-gold/40 hover:bg-gold/[0.03]"
          >
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-gradient text-ink shadow-glow-sm transition-transform duration-200 group-hover:scale-110 group-hover:rotate-6">
              <Plus size={22} aria-hidden />
            </span>
            <span className="font-display text-[15px] font-semibold text-fg">{t('gallery.createCustom')}</span>
            <span className="max-w-[240px] text-[12.5px] text-fg-muted">{t('gallery.createCustomSub')}</span>
          </button>
        )}
      </div>
      {!filtered.length && q && <p className="py-16 text-center text-fg-muted">{t('gallery.empty', { q })}</p>}

      <Modal open={!!previewing} onClose={() => setPreviewing(null)} title={t('gallery.fullPreview')} closeLabel={t('common.close')} className="max-w-4xl">
        {previewing && <PreviewBody theme={previewing} isLive={active.theme?.id === previewing.id} onActivate={() => activate(previewing)} next={nextFor(previewing.id)} />}
      </Modal>
    </>
  );
}

function DateTag({ date }: { date: Date }) {
  const { fmtDate } = useI18n();
  return (
    <span className="absolute left-5 top-11 flex flex-col items-center rounded-lg bg-ink/75 px-2 py-1 leading-none ring-1 ring-inset ring-white/10 backdrop-blur">
      <span className="text-[9.5px] font-semibold uppercase tracking-wider text-gold">{fmtDate(date, { month: 'short' })}</span>
      <span className="mt-0.5 font-display text-[16px] font-semibold text-fg">{date.getDate()}</span>
    </span>
  );
}

function EffectChips({ theme, small }: { theme: ThemeDef; small?: boolean }) {
  const { l } = useI18n();
  return (
    <ul className="flex flex-wrap gap-1.5">
      {themeEffects(theme).map((e) => {
        const Icon = EFFECT_ICONS[e];
        return (
          <li key={e} className={cn('flex items-center gap-1.5 rounded-lg bg-white/[0.04] text-fg-muted ring-1 ring-inset ring-white/[0.06]', small ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-1 text-[12px]')}>
            <Icon size={small ? 11 : 13} style={{ color: theme.accent }} aria-hidden />
            {l(EFFECTS[e].label)}
          </li>
        );
      })}
    </ul>
  );
}

function ThemeCard({ theme, next, isLive, onPreview, onActivate, index }: { theme: ThemeDef; next?: Occasion; isLive: boolean; onPreview: () => void; onActivate: () => void; index: number }) {
  const { t, l } = useI18n();
  const d = next ? daysUntil(next.date) : null;
  const liveNow = next && next.start <= new Date();
  return (
    <Card
      as="article"
      className={cn('group flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-white/15', isLive && 'glow-ring border-gold/30')}
    >
      <div className="relative p-2.5 pb-0 animate-fade-up" style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}>
        <ThemePreview theme={theme} variant="card" className="aspect-[16/10]" url={`${theme.id.replace(/-/g, '')}.pixelmagic.app`} />
        {theme.category !== 'custom' && next && <DateTag date={next.date} />}
        {isLive && (
          <Badge tone="green" dot pulse className="absolute right-5 top-11 bg-ink/75 backdrop-blur">
            {t('common.live')}
          </Badge>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: theme.accent, boxShadow: `0 0 10px ${theme.accent}` }} aria-hidden />
          <span className="truncate text-[11.5px] font-medium text-fg-muted">{l(theme.occasion)}</span>
        </div>
        <h3 className="mt-1.5 font-display text-[17px] font-semibold tracking-[-0.01em] text-fg">{l(theme.name)}</h3>
        <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-fg-muted">{l(theme.description)}</p>
        <p className="mt-2 text-[11.5px] text-fg-faint">
          {theme.category === 'custom' ? t('gallery.createCustomSub') : liveNow ? t('common.live') : d === 1 ? t('common.tomorrow') : d !== null ? t('common.inDays', { n: d }) : ''}
          {theme.note && <> · {l(theme.note)}</>}
        </p>
        <div className="mt-auto flex gap-2 pt-4">
          <Button size="sm" icon={Eye} onClick={onPreview} className="flex-1" aria-label={`${t('common.preview')} ${l(theme.name)}`}>
            {t('common.preview')}
          </Button>
          {isLive ? (
            <Button size="sm" icon={Check} disabled className="flex-1 !opacity-100 text-ok">
              {t('common.activated')}
            </Button>
          ) : (
            <Button size="sm" variant="primary" icon={Sparkles} onClick={onActivate} className="flex-1" aria-label={`${t('common.activate')} ${l(theme.name)}`}>
              {t('common.activate')}
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

function PreviewBody({ theme, isLive, onActivate, next }: { theme: ThemeDef; isLive: boolean; onActivate: () => void; next?: Occasion }) {
  const { t, l, fmtDate } = useI18n();
  const { settings } = useApp();
  return (
    <div>
      <div className="p-3 pb-0">
        <ThemePreview theme={theme} look={settings} variant="hero" className="aspect-[16/9]" url="news.pixelmagic.app/today" />
      </div>
      <div className="grid gap-6 p-6 md:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="text-[12px] font-medium text-fg-muted">
            {l(theme.occasion)}
            {next && theme.category !== 'custom' && <> · {fmtDate(next.date, { month: 'long', day: 'numeric', year: 'numeric' })}</>}
          </p>
          <h2 className="mt-1 font-display text-[24px] font-semibold tracking-[-0.02em] text-fg">{l(theme.name)}</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-fg-muted">{l(theme.description)}</p>
        </div>
        <div className="flex flex-col gap-4">
          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-fg-faint">{t('gallery.effects')}</p>
            <EffectChips theme={theme} small />
          </div>
          {isLive ? (
            <Button variant="secondary" icon={Check} disabled className="!opacity-100 text-ok">
              {t('common.activated')}
            </Button>
          ) : (
            <Button variant="primary" size="lg" icon={Sparkles} onClick={onActivate}>
              {t('common.activate')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
