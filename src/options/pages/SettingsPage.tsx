import { useEffect, useState } from 'react';
import {
  ArrowRight, BatteryLow, Bell, BellRing, CalendarCheck, CalendarDays, Database, Download, ExternalLink, Eye, Gauge, Globe, Info, Languages, Lock,
  MessageSquareHeart, Power, RotateCcw, ShieldCheck, Sparkles, Star, Wand2, type LucideIcon,
} from 'lucide-react';
import { THEMES } from '../../data/themes';
import { useI18n } from '../../lib/i18n';
import { resetSettings, hasChrome } from '../../lib/storage';
import { FEEDBACK_URL, VERSION } from '../../lib/nav';
import { cn } from '../../lib/cn';
import type { Lang } from '../../lib/types';
import { LogoMark, Wordmark } from '../../ui/Logo';
import { Button, Card, CardHeader, PageHeader, Select, SettingRow, Switch } from '../../ui/primitives';
import { useToast } from '../../ui/Toast';
import { useApp } from '../App';
import { go } from '../router';

const SECTIONS: { id: string; icon: LucideIcon; label: Parameters<ReturnType<typeof useI18n>['t']>[0] }[] = [
  { id: 'general', icon: Power, label: 'settings.general' },
  { id: 'activation', icon: Wand2, label: 'settings.auto' },
  { id: 'notifications', icon: Bell, label: 'settings.notifications' },
  { id: 'animation', icon: Gauge, label: 'settings.animation' },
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

  useEffect(() => {
    if (section) window.setTimeout(() => document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
  }, [section]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setCurrent(vis.target.id);
      },
      { rootMargin: '-15% 0px -70% 0px' },
    );
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  const n = (k: keyof typeof settings.notifications, v: boolean) => update((s) => ({ notifications: { ...s.notifications, [k]: v } }));
  const builtIn = THEMES.filter((th) => th.category !== 'custom');
  const enabledCount = builtIn.filter((th) => !settings.disabledOccasions.includes(th.id)).length;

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
            </div>
          </Card>

          <Card id="activation" className="scroll-mt-8">
            <CardHeader icon={Wand2} title={t('settings.auto')} />
            <div className="pb-2">
              <SettingRow icon={CalendarCheck} title={t('settings.autoOn')} description={t('settings.autoOnSub')} control={<Switch checked={settings.autoActivate} onChange={(v) => update({ autoActivate: v })} label={t('settings.autoOn')} />} />
              <SettingRow
                icon={CalendarDays}
                title={t('settings.manageDays')}
                description={t('settings.manageDaysSub', { n: enabledCount, total: builtIn.length })}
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
                    onClick={() => (hasChrome ? chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` }) : window.open('https://support.google.com/chrome_webstore/answer/2664769'))}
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
                <Button variant="primary" icon={MessageSquareHeart} onClick={() => window.open(`${FEEDBACK_URL}&body=${encodeURIComponent(feedback)}`)}>
                  {t('settings.feedback')}
                </Button>
                <Button icon={Star} iconRight={ExternalLink} onClick={() => window.open('https://chromewebstore.google.com/')}>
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
