import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Feather, Globe, Monitor, MousePointer2, Pause, PanelsTopLeft, Play, Shuffle, Smartphone, Sparkles, Wand2, Zap, Layers, Snowflake, Wind, type LucideIcon } from 'lucide-react';
import { EFFECTS, THEMES, THEME_BY_ID, themeEffects } from '../../data/themes';
import { useI18n, type TKey } from '../../lib/i18n';
import { resolveActive } from '../../lib/occasions';
import { EFFECT_ICONS } from '../../lib/effectIcons';
import { cn } from '../../lib/cn';
import type { AnimationStyle, EffectId, Settings } from '../../lib/types';
import { Badge, Button, Card, CardHeader, PageHeader, Segmented, Select, SettingRow, Slider, Switch } from '../../ui/primitives';
import { ThemePreview } from '../../ui/ThemePreview';
import { useToast } from '../../ui/Toast';
import { useApp } from '../App';
import { go } from '../router';

const DRAFT_KEYS = ['intensity', 'density', 'animationStyle', 'disabledEffects', 'edgesOnly', 'respectContent', 'snowPiles', 'cursorPlay', 'fadeNearCursor', 'autoActivate', 'siteMode'] as const;
type Draft = Pick<Settings, (typeof DRAFT_KEYS)[number]>;
const pickDraft = (s: Settings): Draft => Object.fromEntries(DRAFT_KEYS.map((k) => [k, s[k]])) as Draft;

export function Customize() {
  const { settings, update } = useApp();
  const { t, l } = useI18n();
  const toast = useToast();
  const saved = useMemo(() => pickDraft(settings), [settings]);
  const [draft, setDraft] = useState<Draft>(saved);

  // Follow the saved settings while the user hasn't edited anything: they load
  // asynchronously after the first render (and can change from another tab).
  // Without this, opening this page directly showed the defaults as "unsaved
  // changes", and Apply would have overwritten the user's real settings.
  const lastSaved = useRef(saved);
  const savedKey = JSON.stringify(saved);
  useEffect(() => {
    setDraft((d) => (JSON.stringify(d) === JSON.stringify(lastSaved.current) ? saved : d));
    lastSaved.current = saved;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedKey]);
  const [themeId, setThemeId] = useState(resolveActive(settings).theme?.id ?? 'christmas');
  const [after, setAfter] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');

  const theme = THEME_BY_ID[themeId];
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const toggleEffect = (e: EffectId, on: boolean) => set('disabledEffects', on ? draft.disabledEffects.filter((x) => x !== e) : [...draft.disabledEffects, e]);

  const own = themeEffects(theme);
  const others = (Object.keys(EFFECTS) as EffectId[]).filter((e) => !own.includes(e));

  const STYLES: { value: AnimationStyle; icon: LucideIcon }[] = [
    { value: 'gentle', icon: Feather },
    { value: 'lively', icon: Zap },
    { value: 'whimsical', icon: Shuffle },
  ];

  return (
    <div className="pb-24">
      <PageHeader title={t('customize.title')} subtitle={t('customize.subtitle')} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
        {/* ── Controls ── */}
        <div className="space-y-5">
          <Card>
            <CardHeader
              icon={Sparkles}
              title={t('customize.effects')}
              subtitle={t('customize.effectsSub')}
              action={
                <Select value={themeId} onChange={(e) => setThemeId(e.target.value)} aria-label={t('customize.previewing')} className="w-44">
                  {THEMES.map((th) => (
                    <option key={th.id} value={th.id}>
                      {l(th.name)}
                    </option>
                  ))}
                </Select>
              }
            />
            <div className="grid gap-2 px-5 pb-5 sm:grid-cols-2">
              {own.map((e) => (
                <EffectTile key={e} effect={e} accent={theme.accent} on={!draft.disabledEffects.includes(e)} onChange={(v) => toggleEffect(e, v)} />
              ))}
            </div>
            <details className="group border-t border-line px-5 py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between text-[12.5px] font-medium text-fg-muted hover:text-fg">
                {t('customize.otherEffects')}
                <span className="text-fg-faint transition-transform group-open:rotate-90">›</span>
              </summary>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {others.map((e) => (
                  <EffectTile key={e} effect={e} compact on={!draft.disabledEffects.includes(e)} onChange={(v) => toggleEffect(e, v)} />
                ))}
              </div>
            </details>
          </Card>

          <Card>
            <CardHeader icon={Wand2} title={t('customize.motion')} />
            <div className="space-y-6 px-5 pb-5">
              <Slider label={t('customize.intensity')} value={draft.intensity} onChange={(v) => set('intensity', v)} lo={t('customize.intensityLo')} hi={t('customize.intensityHi')} />
              <Slider label={t('customize.density')} value={draft.density} onChange={(v) => set('density', v)} lo={t('customize.densityLo')} hi={t('customize.densityHi')} />
              <div>
                <p className="mb-2.5 text-[13px] font-medium text-fg" id="style-label">
                  {t('customize.style')}
                </p>
                <div role="radiogroup" aria-labelledby="style-label" className="grid grid-cols-3 gap-2">
                  {STYLES.map(({ value, icon: Icon }) => {
                    const on = draft.animationStyle === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => set('animationStyle', value)}
                        className={cn(
                          'rounded-xl p-3 text-left ring-1 ring-inset transition-all duration-150',
                          on ? 'bg-gold/[0.08] ring-gold/50' : 'bg-ink/40 ring-white/[0.07] hover:ring-white/15',
                        )}
                      >
                        <Icon size={17} className={on ? 'text-gold' : 'text-fg-muted'} aria-hidden />
                        <span className="mt-2 block text-[13px] font-semibold text-fg">{t(`customize.style.${value}` as TKey)}</span>
                        <span className="block text-[11.5px] text-fg-muted">{t(`customize.style.${value}Sub` as TKey)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader icon={PanelsTopLeft} title={t('customize.behaviour')} />
            <div className="pb-2">
              <SettingRow icon={Layers} title={t('customize.respect')} description={t('customize.respectSub')} control={<Switch checked={draft.respectContent} onChange={(v) => set('respectContent', v)} label={t('customize.respect')} />} />
              <SettingRow
                icon={Snowflake}
                title={t('customize.piles')}
                description={t('customize.pilesSub')}
                control={<Switch checked={draft.respectContent && draft.snowPiles} disabled={!draft.respectContent} onChange={(v) => set('snowPiles', v)} label={t('customize.piles')} />}
              />
              <SettingRow icon={Wind} title={t('customize.cursor')} description={t('customize.cursorSub')} control={<Switch checked={draft.cursorPlay} onChange={(v) => set('cursorPlay', v)} label={t('customize.cursor')} />} />
              <SettingRow icon={PanelsTopLeft} title={t('customize.edges')} description={t('customize.edgesSub')} control={<Switch checked={draft.edgesOnly} onChange={(v) => set('edgesOnly', v)} label={t('customize.edges')} />} />
              <SettingRow icon={MousePointer2} title={t('customize.fade')} description={t('customize.fadeSub')} control={<Switch checked={draft.fadeNearCursor} onChange={(v) => set('fadeNearCursor', v)} label={t('customize.fade')} />} />
              <SettingRow icon={Wand2} title={t('customize.auto')} description={t('customize.autoSub')} control={<Switch checked={draft.autoActivate} onChange={(v) => set('autoActivate', v)} label={t('customize.auto')} />} />
            </div>
          </Card>

          <Card>
            <CardHeader icon={Globe} title={t('customize.where')} subtitle={t('customize.whereSub')} />
            <div className="flex flex-wrap items-center gap-3 px-5 pb-5">
              <Segmented
                label={t('customize.where')}
                value={draft.siteMode}
                onChange={(v) => set('siteMode', v)}
                options={[
                  { value: 'everywhere', label: t('sites.everywhere') },
                  { value: 'allowlist', label: t('sites.allowlist') },
                ]}
              />
              <Button variant="ghost" size="sm" iconRight={ArrowRight} onClick={() => go('sites')}>
                {t('customize.manageSites')}
              </Button>
            </div>
          </Card>
        </div>

        {/* ── Live preview ── */}
        <div className="lg:sticky lg:top-8">
          <Card className="p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-[15px] font-semibold text-fg">{t('customize.livePreview')}</h2>
                <Badge tone="gold">{l(theme.name)}</Badge>
              </div>
              <div className="flex items-center gap-1.5">
                <Segmented
                  size="sm"
                  label="Device"
                  value={device}
                  onChange={setDevice}
                  options={[
                    { value: 'desktop', label: '', icon: Monitor, hint: t('customize.desktop') },
                    { value: 'mobile', label: '', icon: Smartphone, hint: t('customize.mobile') },
                  ]}
                />
                <Button size="sm" variant="secondary" icon={playing ? Pause : Play} onClick={() => setPlaying((p) => !p)} aria-label={playing ? t('customize.pause') : t('customize.play')} className="w-8 !px-0" />
              </div>
            </div>
            <div className={cn('rounded-2xl bg-ink/60 p-3 ring-1 ring-inset ring-white/[0.05]', device === 'mobile' && 'py-5')}>
              <ThemePreview
                key={device}
                theme={theme}
                look={{ ...draft }}
                variant="hero"
                off={!after}
                paused={!playing}
                mobile={device === 'mobile'}
                className={device === 'mobile' ? 'aspect-[9/16]' : 'aspect-[16/10]'}
                url={device === 'mobile' ? 'm.wikipedia.org' : 'en.wikipedia.org/wiki/Celebration'}
              />
            </div>
            <div className="mt-3 flex justify-center">
              <Segmented
                label={`${t('customize.before')} / ${t('customize.after')}`}
                value={after ? 'after' : 'before'}
                onChange={(v) => setAfter(v === 'after')}
                options={[
                  { value: 'before', label: t('customize.before') },
                  { value: 'after', label: t('customize.after'), icon: Sparkles },
                ]}
              />
            </div>
          </Card>
        </div>
      </div>

      {/* Draft action bar */}
      <div
        className={cn(
          'fixed bottom-5 left-1/2 z-40 flex w-[min(640px,calc(100%-2rem))] -translate-x-1/2 items-center gap-3 rounded-2xl border border-gold/25 bg-surface-2/95 px-4 py-3 shadow-[0_20px_60px_-12px_rgba(0,0,0,0.8)] backdrop-blur transition-all duration-300 lg:ml-[130px]',
          dirty ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0',
        )}
        role="region"
        aria-label={t('customize.unsaved')}
        aria-hidden={!dirty}
      >
        <span className="h-2 w-2 shrink-0 rounded-full bg-gold shadow-[0_0_10px_#FFC247]" aria-hidden />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-[13px] font-semibold text-fg">{t('customize.unsaved')}</p>
          <p className="text-[12px] text-fg-muted">{t('customize.unsavedSub')}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setDraft(saved)} tabIndex={dirty ? 0 : -1}>
          {t('customize.reset')}
        </Button>
        <Button
          variant="primary"
          size="sm"
          tabIndex={dirty ? 0 : -1}
          onClick={() => {
            update(draft);
            toast(t('customize.applied'));
          }}
        >
          {t('customize.apply')}
        </Button>
      </div>
    </div>
  );
}

function EffectTile({ effect, on, onChange, accent = '#FFC247', compact }: { effect: EffectId; on: boolean; onChange: (v: boolean) => void; accent?: string; compact?: boolean }) {
  const { l, t } = useI18n();
  const Icon = EFFECT_ICONS[effect];
  const meta = EFFECTS[effect];
  return (
    <div className={cn('flex items-center gap-3 rounded-xl px-3 ring-1 ring-inset transition-colors', compact ? 'py-2' : 'py-2.5', on ? 'bg-white/[0.035] ring-white/[0.08]' : 'bg-transparent ring-white/[0.05]')}>
      <span
        className={cn('grid shrink-0 place-items-center rounded-lg transition-all', compact ? 'h-7 w-7' : 'h-8 w-8', on ? '' : 'opacity-40 grayscale')}
        style={{ background: `${accent}1f`, color: accent }}
      >
        <Icon size={compact ? 14 : 16} aria-hidden />
      </span>
      <div className="min-w-0 flex-1 leading-tight">
        <p className={cn('truncate text-[13px] font-medium', on ? 'text-fg' : 'text-fg-muted')}>{l(meta.label)}</p>
        {!compact && <p className="text-[11px] text-fg-faint">{meta.type === 'particle' ? t('customize.particle') : t('customize.ornament')}</p>}
      </div>
      <Switch size="sm" checked={on} onChange={onChange} label={l(meta.label)} />
    </div>
  );
}
