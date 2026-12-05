import { useState } from 'react';
import {
  Ban, CircleCheck, CircleSlash, Globe, Layers, ListChecks, MousePointerClick, Plus, ScanEye, ShieldCheck, Sparkles, Trash2, Video, X, Landmark, CreditCard, KeyRound, Lock, type LucideIcon,
} from 'lucide-react';
import { useI18n, type TKey } from '../../lib/i18n';
import { resolveActive } from '../../lib/occasions';
import { hostMatches, normalizeHost, overrideFor, siteStatus, type SiteReason } from '../../lib/sites';
import { cn } from '../../lib/cn';
import { isFirefox } from '../../lib/platform';
import type { Settings } from '../../lib/types';
import { Badge, Button, Card, CardHeader, IconButton, PageHeader, SettingRow, Slider, Switch, TextInput } from '../../ui/primitives';
import { useToast } from '../../ui/Toast';
import { useApp } from '../App';

const STATUS: Record<SiteReason, { key: TKey; tone: 'green' | 'muted' | 'red' | 'gold'; icon: LucideIcon }> = {
  active: { key: 'sites.statusActive', tone: 'green', icon: CircleCheck },
  blocked: { key: 'sites.statusBlocked', tone: 'red', icon: Ban },
  'not-allowed': { key: 'sites.statusNotAllowed', tone: 'muted', icon: CircleSlash },
  paused: { key: 'sites.statusPaused', tone: 'muted', icon: CircleSlash },
  snoozed: { key: 'sites.statusSnoozed', tone: 'muted', icon: CircleSlash },
  sensitive: { key: 'sites.statusSensitive', tone: 'gold', icon: ShieldCheck },
  'no-theme': { key: 'sites.statusNoTheme', tone: 'gold', icon: CircleCheck },
  restricted: { key: 'sites.statusRestricted', tone: 'muted', icon: Ban },
};

type Level = 'full' | 'smart' | 'auto' | 'never';
const COMPAT: { host: string; level: Level; note: { en: string; tr: string } }[] = [
  { host: 'github.com', level: 'full', note: { en: 'Ornaments sit in the wide margins; code and buttons stay clear.', tr: 'Süsler geniş kenar boşluklarında durur; kod ve düğmeler açık kalır.' } },
  { host: 'wikipedia.org', level: 'full', note: { en: 'Plenty of whitespace — the full theme shows beautifully.', tr: 'Bol boşluk — temanın tamamı güzelce görünür.' } },
  { host: 'medium.com', level: 'full', note: { en: 'Particles drift beside the reading column.', tr: 'Parçacıklar okuma sütununun yanında süzülür.' } },
  { host: 'x.com', level: 'smart', note: { en: 'Ornaments step aside for the fixed side navigation.', tr: 'Süsler sabit yan menüye yer açar.' } },
  { host: 'figma.com', level: 'smart', note: { en: 'Ornaments hide over the design canvas automatically.', tr: 'Süsler tasarım tuvalinin üzerinde kendiliğinden gizlenir.' } },
  { host: 'youtube.com', level: 'auto', note: { en: 'Everything pauses when a video goes fullscreen.', tr: 'Video tam ekrana geçtiğinde her şey durur.' } },
  { host: 'meet.google.com', level: 'auto', note: { en: 'Excluded by default — no distractions in calls.', tr: 'Varsayılan olarak hariç — görüşmelerde dikkat dağıtmaz.' } },
  isFirefox
    ? { host: 'about:  ·  addons.mozilla.org', level: 'never', note: { en: 'Firefox blocks every add-on on its own pages.', tr: 'Firefox kendi sayfalarında tüm eklentileri engeller.' } }
    : { host: 'chrome://  ·  Web Store', level: 'never', note: { en: 'Chrome blocks every extension on its own pages.', tr: 'Chrome kendi sayfalarında tüm eklentileri engeller.' } },
];

const LEVEL_TONE: Record<Level, 'green' | 'gold' | 'blue' | 'muted'> = { full: 'green', smart: 'gold', auto: 'blue', never: 'muted' };

export function Sites({ host: hostParam }: { host: string | null }) {
  const { settings, update } = useApp();
  const { t, l } = useI18n();
  const host = hostParam ? normalizeHost(hostParam) : '';
  const active = resolveActive(settings);
  const status = host ? siteStatus(settings, `https://${host}/`, !!active.theme) : null;
  const ov = host ? overrideFor(settings, host) : null;

  return (
    <>
      <PageHeader title={t('sites.title')} subtitle={t('sites.subtitle')} />

      {/* Current website */}
      <Card className="mb-6 overflow-hidden">
        <div className="relative flex flex-wrap items-center gap-4 p-5">
          <div aria-hidden className={cn('pointer-events-none absolute inset-y-0 left-0 w-1/2 opacity-60', status === 'active' ? 'bg-gradient-to-r from-ok/[0.08] to-transparent' : 'bg-gradient-to-r from-white/[0.03] to-transparent')} />
          {host && status ? (
            <>
              <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-surface-3 to-surface-2 font-display text-[18px] font-semibold uppercase text-fg ring-1 ring-inset ring-white/10">
                {host[0]}
                <span className={cn('absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full ring-[3px] ring-surface', status === 'active' ? 'bg-ok' : status === 'blocked' ? 'bg-danger' : 'bg-fg-faint')} aria-hidden />
              </span>
              <div className="relative min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-faint">{t('sites.current')}</p>
                <p className="mt-0.5 font-display text-[18px] font-semibold text-fg">{t(STATUS[status].key, { host })}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge tone={STATUS[status].tone} icon={STATUS[status].icon}>
                    {status === 'active' ? t('common.active') : t('common.paused')}
                  </Badge>
                  {ov && (
                    <>
                      <Badge>
                        {t('sites.col.particles')}: {ov.value.particles ? t('common.on') : t('common.off')}
                      </Badge>
                      <Badge>
                        {t('sites.col.ornaments')}: {ov.value.ornaments ? t('common.on') : t('common.off')}
                      </Badge>
                      <Badge>
                        {t('sites.col.density')}: {ov.value.density}%
                      </Badge>
                    </>
                  )}
                </div>
              </div>
              <div className="relative flex flex-wrap gap-2">
                {status === 'blocked' ? (
                  <Button variant="primary" icon={CircleCheck} onClick={() => update((s) => ({ blocklist: s.blocklist.filter((h) => h !== hostMatches(s.blocklist, host)) }))}>
                    {t('popup.includeSite')}
                  </Button>
                ) : status === 'not-allowed' ? (
                  <Button variant="primary" icon={CircleCheck} onClick={() => update((s) => ({ allowlist: [...s.allowlist, host] }))}>
                    {t('popup.allowSite')}
                  </Button>
                ) : status !== 'restricted' ? (
                  <Button icon={Ban} onClick={() => update((s) => ({ blocklist: [...s.blocklist, host] }))}>
                    {t('popup.excludeSite')}
                  </Button>
                ) : null}
                {!ov && status !== 'restricted' && (
                  <Button icon={Plus} onClick={() => update((s) => ({ siteOverrides: { ...s.siteOverrides, [host]: { particles: true, ornaments: true, density: s.density } } }))}>
                    {t('sites.addRule')}
                  </Button>
                )}
              </div>
            </>
          ) : (
            <>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/[0.04] text-fg-muted ring-1 ring-inset ring-white/10">
                <Globe size={20} aria-hidden />
              </span>
              <div className="flex-1">
                <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-faint">{t('sites.current')}</p>
                <p className="mt-0.5 text-[14px] text-fg-muted">{t('sites.currentNone')}</p>
              </div>
            </>
          )}
        </div>
      </Card>

      {/* Mode */}
      <Card className="mb-6">
        <CardHeader icon={Globe} title={t('sites.mode')} />
        <div role="radiogroup" aria-label={t('sites.mode')} className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
          {(
            [
              ['everywhere', 'sites.everywhere', 'sites.everywhereSub', Globe],
              ['allowlist', 'sites.allowlist', 'sites.allowlistSub', ListChecks],
            ] as const
          ).map(([value, title, sub, Icon]) => {
            const on = settings.siteMode === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => update({ siteMode: value })}
                className={cn('flex items-start gap-3 rounded-xl p-4 text-left ring-1 ring-inset transition-all', on ? 'bg-gold/[0.07] ring-gold/50' : 'bg-ink/40 ring-white/[0.07] hover:ring-white/15')}
              >
                <span className={cn('mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ring-2 ring-inset', on ? 'ring-gold' : 'ring-white/20')} aria-hidden>
                  {on && <span className="h-2.5 w-2.5 rounded-full bg-gold" />}
                </span>
                <div>
                  <p className="flex items-center gap-2 text-[14px] font-semibold text-fg">
                    <Icon size={15} className={on ? 'text-gold' : 'text-fg-muted'} aria-hidden /> {t(title)}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-fg-muted">{t(sub)}</p>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Sensitive pages */}
      <Card className="mb-6">
        <CardHeader icon={ShieldCheck} title={t('sites.sensitive')} subtitle={t('sites.sensitiveSub')} />
        <div className="pb-2">
          <SettingRow
            icon={Lock}
            title={t('sites.sensitiveOn')}
            description={t('sites.sensitiveOnSub')}
            control={<Switch checked={settings.protectSensitive} onChange={(v) => update({ protectSensitive: v })} label={t('sites.sensitiveOn')} />}
          />
          <SettingRow
            icon={KeyRound}
            title={t('sites.loginsOn')}
            description={t('sites.loginsOnSub')}
            control={<Switch checked={settings.protectSensitive && settings.protectLogins} disabled={!settings.protectSensitive} onChange={(v) => update({ protectLogins: v })} label={t('sites.loginsOn')} />}
          />
        </div>
        <div className={cn('flex flex-wrap gap-1.5 border-t border-line px-5 py-3 transition-opacity', !settings.protectSensitive && 'opacity-40')}>
          {(
            [
              [Landmark, 'sites.cat.bank'],
              [CreditCard, 'sites.cat.payment'],
              [ShieldCheck, 'sites.cat.government'],
              [Lock, 'sites.cat.fields'],
            ] as const
          ).map(([Icon, key]) => (
            <Badge key={key} tone="gold" icon={Icon}>
              {t(key)}
            </Badge>
          ))}
        </div>
      </Card>

      {/* Lists */}
      <div className="mb-6 grid gap-6 md:grid-cols-2">
        <HostList
          title={t('sites.allowed')}
          subtitle={t('sites.allowedSub')}
          icon={CircleCheck}
          tone="green"
          list={settings.allowlist}
          dim={settings.siteMode !== 'allowlist'}
          suggestions={['youtube.com', 'reddit.com', 'stackoverflow.com', 'eksisozluk.com']}
          onChange={(allowlist) => update({ allowlist })}
          current={host}
        />
        <HostList
          title={t('sites.excluded')}
          subtitle={t('sites.excludedSub')}
          icon={Ban}
          tone="red"
          list={settings.blocklist}
          suggestions={['teams.microsoft.com', 'mail.google.com', 'isbank.com.tr', 'turkiye.gov.tr']}
          onChange={(blocklist) => update({ blocklist })}
          current={host}
        />
      </div>

      {/* Per-site rules */}
      <SiteRules settings={settings} update={update} current={host} />

      {/* Compatibility + safety */}
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader icon={ScanEye} title={t('sites.compat')} subtitle={t('sites.compatSub')} />
          <ul className="px-5 pb-4">
            {COMPAT.map((c) => (
              <li key={c.host} className="flex items-start gap-3 border-t border-line py-3 first:border-t-0">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/[0.04] font-display text-[12px] font-semibold uppercase text-fg-muted ring-1 ring-inset ring-white/[0.06]">{c.level === 'never' ? '⌘' : c.host[0]}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium text-fg">{c.host}</p>
                  <p className="text-[12px] text-fg-muted">{l(c.note)}</p>
                </div>
                <Badge tone={LEVEL_TONE[c.level]}>{t(`sites.level.${c.level}` as TKey)}</Badge>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gold/10 blur-3xl" />
          <CardHeader icon={ShieldCheck} title={t('sites.safety')} />
          <ul className="space-y-3 px-5 pb-5">
            {(
              [
                [MousePointerClick, 'sites.safety1'],
                [Layers, 'sites.safety2'],
                [Video, 'sites.safety3'],
                [ShieldCheck, 'sites.safety4'],
              ] as const
            ).map(([Icon, key]) => (
              <li key={key} className="flex gap-3 text-[13px] leading-relaxed text-fg-muted">
                <Icon size={16} className="mt-0.5 shrink-0 text-gold" aria-hidden />
                {t(key)}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}

function HostList({ title, subtitle, icon, tone, list, onChange, suggestions, dim, current }: { title: string; subtitle: string; icon: LucideIcon; tone: 'green' | 'red'; list: string[]; onChange: (l: string[]) => void; suggestions: string[]; dim?: boolean; current: string }) {
  const { t } = useI18n();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const add = (raw: string) => {
    const h = normalizeHost(raw);
    if (!h || !h.includes('.')) return setError(t('sites.invalid'));
    if (list.includes(h)) return setError(t('sites.duplicate', { host: h }));
    onChange([...list, h]);
    setValue('');
    setError('');
  };
  const sugg = suggestions.filter((s) => !list.includes(s));
  return (
    <Card className={cn('transition-opacity', dim && 'opacity-60 hover:opacity-100')}>
      <CardHeader icon={icon} title={title} subtitle={subtitle} action={<Badge tone={tone === 'green' ? 'green' : 'red'}>{list.length}</Badge>} />
      <form
        className="px-5"
        onSubmit={(e) => {
          e.preventDefault();
          add(value);
        }}
      >
        <div className="flex gap-2">
          <TextInput
            icon={Globe}
            value={value}
            onChange={(e) => (setValue(e.target.value), setError(''))}
            placeholder={t('sites.addPh')}
            aria-label={`${t('common.add')} — ${title}`}
            invalid={!!error}
            className="flex-1"
            aria-describedby={error ? `${title}-err` : undefined}
          />
          <Button type="submit" icon={Plus}>
            {t('common.add')}
          </Button>
        </div>
        {error && (
          <p id={`${title}-err`} className="mt-1.5 text-[12px] text-danger" role="alert">
            {error}
          </p>
        )}
      </form>
      <ul className="mt-3 max-h-64 overflow-y-auto px-3">
        {list.map((h) => (
          <li key={h} className="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-white/[0.03]">
            <span className={cn('h-1.5 w-1.5 rounded-full', tone === 'green' ? 'bg-ok' : 'bg-danger')} aria-hidden />
            <span className="flex-1 truncate text-[13px] text-fg">{h}</span>
            {current && (current === h || current.endsWith(`.${h}`)) && <Badge tone="gold">{t('sites.thisSite')}</Badge>}
            <IconButton icon={X} size="sm" label={`${t('common.remove')} ${h}`} onClick={() => onChange(list.filter((x) => x !== h))} className="opacity-60 group-hover:opacity-100" />
          </li>
        ))}
      </ul>
      {sugg.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-line px-5 py-3">
          <span className="mr-1 text-[11.5px] text-fg-faint">{t('sites.suggested')}</span>
          {sugg.map((s) => (
            <button key={s} type="button" onClick={() => add(s)} className="flex items-center gap-1 rounded-full bg-white/[0.04] px-2 py-0.5 text-[11.5px] text-fg-muted ring-1 ring-inset ring-white/[0.07] transition-colors hover:text-fg hover:ring-white/20">
              <Plus size={11} aria-hidden /> {s}
            </button>
          ))}
        </div>
      )}
    </Card>
  );
}

function SiteRules({ settings, update, current }: { settings: Settings; update: (p: Partial<Settings> | ((s: Settings) => Partial<Settings>)) => void; current: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const [value, setValue] = useState('');
  const rows = Object.entries(settings.siteOverrides);
  const patch = (host: string, p: Partial<Settings['siteOverrides'][string]>) => update((s) => ({ siteOverrides: { ...s.siteOverrides, [host]: { ...s.siteOverrides[host], ...p } } }));
  const remove = (host: string) =>
    update((s) => {
      const next = { ...s.siteOverrides };
      delete next[host];
      return { siteOverrides: next };
    });
  return (
    <Card>
      <CardHeader
        icon={Sparkles}
        title={t('sites.rules')}
        subtitle={t('sites.rulesSub')}
        action={
          <form
            className="hidden gap-2 sm:flex"
            onSubmit={(e) => {
              e.preventDefault();
              const h = normalizeHost(value);
              if (!h || !h.includes('.')) return toast(t('sites.invalid'));
              update((s) => ({ siteOverrides: { ...s.siteOverrides, [h]: { particles: true, ornaments: true, density: s.density } } }));
              setValue('');
            }}
          >
            <TextInput value={value} onChange={(e) => setValue(e.target.value)} placeholder={t('sites.addPh')} aria-label={t('sites.addRule')} className="w-44" />
            <Button type="submit" icon={Plus}>
              {t('sites.addRule')}
            </Button>
          </form>
        }
      />
      <div className="overflow-x-auto px-5 pb-4">
        <table className="w-full min-w-[640px] text-left">
          <thead>
            <tr className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-faint">
              <th className="py-2 font-medium">{t('sites.col.site')}</th>
              <th className="py-2 text-center font-medium">{t('sites.col.particles')}</th>
              <th className="py-2 text-center font-medium">{t('sites.col.ornaments')}</th>
              <th className="py-2 text-center font-medium">{t('sites.col.reactions')}</th>
              <th className="w-[30%] py-2 font-medium">{t('sites.col.density')}</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {rows.map(([host, o]) => (
              <tr key={host} className="border-t border-line">
                <td className="py-3">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/[0.04] font-display text-[12px] font-semibold uppercase text-fg-muted ring-1 ring-inset ring-white/[0.06]">{host[0]}</span>
                    <span className="text-[13px] font-medium text-fg">{host}</span>
                    {current && (current === host || current.endsWith(`.${host}`)) && <Badge tone="gold">{t('sites.thisSite')}</Badge>}
                  </div>
                </td>
                <td className="py-3 text-center">
                  <Switch size="sm" checked={o.particles} onChange={(v) => patch(host, { particles: v })} label={`${t('sites.col.particles')} — ${host}`} />
                </td>
                <td className="py-3 text-center">
                  <Switch size="sm" checked={o.ornaments} onChange={(v) => patch(host, { ornaments: v })} label={`${t('sites.col.ornaments')} — ${host}`} />
                </td>
                <td className="py-3 text-center">
                  <Switch size="sm" checked={o.reactions !== false} onChange={(v) => patch(host, { reactions: v })} label={`${t('sites.col.reactions')} — ${host}`} />
                </td>
                <td className="py-3 pr-4">
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <Slider compact label={`${t('sites.col.density')} — ${host}`} value={o.density} onChange={(v) => patch(host, { density: v })} />
                    </div>
                    <span className="w-9 text-right font-mono text-[11px] tabular-nums text-fg-muted">{o.density}%</span>
                  </div>
                </td>
                <td className="py-3">
                  <IconButton icon={Trash2} size="sm" label={`${t('common.remove')} ${host}`} onClick={() => remove(host)} className="hover:!text-danger" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
