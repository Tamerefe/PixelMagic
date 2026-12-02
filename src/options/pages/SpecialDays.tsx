import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarHeart, CalendarPlus, Gift, Plus, Trash2 } from 'lucide-react';
import { CATEGORIES, THEMES, THEME_BY_ID } from '../../data/themes';
import { useI18n } from '../../lib/i18n';
import { daysUntil, listOccasions, resolveActive, type Occasion } from '../../lib/occasions';
import { cn } from '../../lib/cn';
import type { CustomDay } from '../../lib/types';
import { Badge, Button, Card, CardHeader, IconButton, PageHeader, Select, Switch, TextInput } from '../../ui/primitives';
import { useToast } from '../../ui/Toast';
import { useApp } from '../App';

export function SpecialDays({ openAdd }: { openAdd: boolean }) {
  const { settings, update } = useApp();
  const { t, l, fmtDate, locale } = useI18n();
  const toast = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [day, setDay] = useState(new Date().getDate());
  const [base, setBase] = useState('birthday');

  useEffect(() => {
    if (openAdd) focusForm();
  }, [openAdd]);

  const focusForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => nameRef.current?.focus(), 350);
  };

  const now = new Date();
  const active = resolveActive(settings, now);
  const horizon = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate());

  /** Next occurrence of every occasion within 12 months, including disabled ones (so they can be re-enabled). */
  const items = useMemo(() => {
    const seen = new Set<string>();
    const all = listOccasions({ ...settings, disabledOccasions: [] }, now).filter((o) => o.end > now && o.date < horizon);
    return all.filter((o) => {
      const id = o.custom ? o.key.split(':')[0] : o.theme.id;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [settings]); // eslint-disable-line react-hooks/exhaustive-deps

  const groups = useMemo(() => {
    const m = new Map<string, Occasion[]>();
    for (const o of items) {
      const k = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(o.date);
      m.set(k, [...(m.get(k) ?? []), o]);
    }
    return [...m.entries()];
  }, [items, locale]);

  const idOf = (o: Occasion) => (o.custom ? o.key.split(':')[0] : o.theme.id);
  const toggle = (id: string, on: boolean) => update((s) => ({ disabledOccasions: on ? s.disabledOccasions.filter((x) => x !== id) : [...s.disabledOccasions, id] }));

  const daysInMonth = new Date(2028, month, 0).getDate(); // leap-safe
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return nameRef.current?.focus();
    const c: CustomDay = { id: `c-${Date.now().toString(36)}`, name: name.trim(), month, day: Math.min(day, daysInMonth), baseThemeId: base };
    update((s) => ({ customDays: [...s.customDays, c] }));
    toast(t('days.added', { name: c.name }));
    setName('');
  };

  const months = Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat(locale, { month: 'long' }).format(new Date(2026, i, 1)));

  return (
    <>
      <PageHeader title={t('days.title')} subtitle={t('days.subtitle')} action={<Button variant="primary" icon={CalendarPlus} onClick={focusForm}>{t('days.add')}</Button>} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader icon={CalendarHeart} title={t('days.upcoming')} />
          <div className="px-3 pb-3">
            {groups.map(([month, list]) => (
              <div key={month} className="mb-2">
                <p className="sticky top-0 z-10 bg-surface/95 px-2 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-fg-faint backdrop-blur">{month}</p>
                <ul className="space-y-1">
                  {list.map((o) => {
                    const id = idOf(o);
                    const on = !settings.disabledOccasions.includes(id);
                    const isLive = active.occasion?.key === o.key;
                    const d = daysUntil(o.date, now);
                    const cat = CATEGORIES.find((c) => c.id === o.theme.category);
                    return (
                      <li key={o.key} className={cn('flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-white/[0.025]', !on && 'opacity-55')}>
                        <div className="flex w-12 shrink-0 flex-col items-center rounded-xl py-1.5 ring-1 ring-inset ring-white/[0.07]" style={{ background: `linear-gradient(180deg, ${o.theme.accent}22, transparent)` }}>
                          <span className="text-[9.5px] font-semibold uppercase tracking-wider" style={{ color: o.theme.accent }}>
                            {fmtDate(o.date, { month: 'short' })}
                          </span>
                          <span className="font-display text-[18px] font-semibold leading-none text-fg">{o.date.getDate()}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-[13.5px] font-semibold text-fg">{l(o.custom ? o.name : o.occasion)}</p>
                            {isLive && (
                              <Badge tone="green" dot pulse>
                                {t('common.live')}
                              </Badge>
                            )}
                            {o.custom && <Badge tone="gold" icon={Gift}>{t('gallery.yourDay')}</Badge>}
                          </div>
                          <p className="truncate text-[12px] text-fg-muted">
                            {l(o.theme.name)} · {cat && l(cat.label)} ·{' '}
                            {o.start.getTime() !== o.date.getTime() || o.end.getTime() - o.date.getTime() > 86400000
                              ? t('days.liveWindow', { from: fmtDate(o.start), to: fmtDate(new Date(o.end.getTime() - 1)) })
                              : d === 0
                                ? t('common.today')
                                : t('common.inDays', { n: d })}
                          </p>
                        </div>
                        <span className="hidden shrink-0 text-[11.5px] tabular-nums text-fg-faint sm:block">{d > 0 ? t('common.inDays', { n: d }) : ''}</span>
                        <Switch size="sm" checked={on} onChange={(v) => toggle(id, v)} label={t('days.toggle', { name: l(o.custom ? o.name : o.occasion) })} />
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-5 lg:sticky lg:top-8">
          <Card>
            <CardHeader icon={Gift} title={t('days.yours')} subtitle={t('days.yoursSub')} />
            <ul className="px-3">
              {settings.customDays.length === 0 && <li className="px-2 pb-3 text-[12.5px] text-fg-muted">{t('days.emptyCustom')}</li>}
              {settings.customDays.map((c) => {
                const th = THEME_BY_ID[c.baseThemeId] ?? THEME_BY_ID.birthday;
                return (
                  <li key={c.id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/[0.025]">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: `${th.accent}22`, color: th.accent }}>
                      <Gift size={16} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="truncate text-[13px] font-semibold text-fg">{c.name}</p>
                      <p className="truncate text-[12px] text-fg-muted">
                        {fmtDate(new Date(2026, c.month - 1, c.day), { month: 'long', day: 'numeric' })} · {l(th.name)}
                      </p>
                    </div>
                    <IconButton
                      icon={Trash2}
                      size="sm"
                      label={`${t('common.remove')} ${c.name}`}
                      className="hover:!text-danger"
                      onClick={() => {
                        update((s) => ({ customDays: s.customDays.filter((x) => x.id !== c.id) }));
                        toast(t('days.removed'));
                      }}
                    />
                  </li>
                );
              })}
            </ul>

            <form ref={formRef} onSubmit={add} className="mt-2 space-y-3 border-t border-line px-5 py-4">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-fg">
                <CalendarPlus size={15} className="text-gold" aria-hidden /> {t('days.add')}
              </p>
              <label className="block">
                <span className="mb-1 block text-[12px] text-fg-muted">{t('days.name')}</span>
                <TextInput ref={nameRef} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('days.namePh')} maxLength={40} required />
              </label>
              <div className="grid grid-cols-[1.4fr_1fr] gap-2">
                <label className="block">
                  <span className="mb-1 block text-[12px] text-fg-muted">{t('days.month')}</span>
                  <Select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                    {months.map((m, i) => (
                      <option key={m} value={i + 1}>
                        {m}
                      </option>
                    ))}
                  </Select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12px] text-fg-muted">{t('days.day')}</span>
                  <Select value={Math.min(day, daysInMonth)} onChange={(e) => setDay(Number(e.target.value))}>
                    {Array.from({ length: daysInMonth }, (_, i) => (
                      <option key={i} value={i + 1}>
                        {i + 1}
                      </option>
                    ))}
                  </Select>
                </label>
              </div>
              <label className="block">
                <span className="mb-1 block text-[12px] text-fg-muted">{t('days.theme')}</span>
                <Select value={base} onChange={(e) => setBase(e.target.value)}>
                  {THEMES.map((th) => (
                    <option key={th.id} value={th.id}>
                      {l(th.name)}
                    </option>
                  ))}
                </Select>
              </label>
              <Button type="submit" variant="primary" icon={Plus} className="w-full">
                {t('common.add')}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}
