import { useState } from 'react';
import { Bell, Feather, Globe, Heart, Search, Shuffle, Sparkles, Zap } from 'lucide-react';
import { THEME_BY_ID } from '../../data/themes';
import { useI18n } from '../../lib/i18n';
import { cn } from '../../lib/cn';
import { LogoMark, Wordmark } from '../../ui/Logo';
import { Badge, Button, Card, CardHeader, IconButton, PageHeader, Segmented, Select, SettingRow, Slider, Switch, TextInput } from '../../ui/primitives';
import { Countdown } from '../../ui/Countdown';
import { ThemePreview } from '../../ui/ThemePreview';

const COLORS = [
  { name: 'Golden Yellow', role: 'Primary · actions, focus, highlights', hex: '#FFC247' },
  { name: 'Ember Orange', role: 'Secondary · gradients, warmth', hex: '#FF963D' },
  { name: 'Dark Navy', role: 'Background', hex: '#11131B' },
  { name: 'Surface', role: 'Cards & panels', hex: '#1C1F2B' },
  { name: 'Snow', role: 'Primary text', hex: '#F5F5F7' },
  { name: 'Mist', role: 'Secondary text', hex: '#A1A1B2' },
  { name: 'Mint', role: 'Live / success', hex: '#4ADE9B' },
  { name: 'Coral', role: 'Destructive', hex: '#FF6B6B' },
];

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

export function BrandKit() {
  const { t } = useI18n();
  const [sw, setSw] = useState(true);
  const [sl, setSl] = useState(62);
  const [seg, setSeg] = useState<'gentle' | 'lively' | 'whimsical'>('gentle');
  const xmas = new Date(2026, 11, 25);

  return (
    <>
      <PageHeader title={t('brandkit.title')} subtitle={t('brandkit.subtitle')} />

      {/* Logo */}
      <Card className="mb-6 overflow-hidden">
        <CardHeader title={t('brandkit.logo')} subtitle={t('brandkit.logoSub')} />
        <div className="grid gap-4 p-5 pt-2 md:grid-cols-[1.2fr_1fr]">
          <div className="relative grid min-h-[260px] place-items-center overflow-hidden rounded-2xl bg-ink ring-1 ring-inset ring-white/[0.06]">
            <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(255,180,70,0.18),transparent_60%)]" />
            <div aria-hidden className="noise absolute inset-0 opacity-60" />
            <div className="relative flex flex-col items-center gap-5">
              <LogoMark size={112} glow />
              <div className="text-center">
                <Wordmark size="xl" />
                <p className="mt-1 font-display text-[15px] font-medium tracking-wide text-fg-muted">{t('brand.slogan')}</p>
              </div>
            </div>
          </div>
          <div className="grid gap-4">
            <div className="flex items-end justify-around rounded-2xl bg-ink/60 px-4 py-6 ring-1 ring-inset ring-white/[0.06]">
              {[128, 48, 32, 16].map((s) => (
                <div key={s} className="flex flex-col items-center gap-2">
                  <LogoMark size={s === 128 ? 72 : s} />
                  <span className="font-mono text-[10.5px] text-fg-faint">{s}px</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center justify-center gap-2 rounded-2xl bg-[#F5F5F7] p-5">
                <LogoMark size={30} />
                <span className="font-display text-[17px] font-semibold tracking-[-0.025em] text-ink">
                  Pixel<span className="text-[#E0861F]">Magic</span>
                </span>
              </div>
              <div className="flex items-center justify-center gap-2 rounded-2xl bg-brand-gradient p-5">
                <span className="font-display text-[17px] font-semibold tracking-[-0.025em] text-ink">PixelMagic</span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Color */}
      <Card className="mb-6">
        <CardHeader title={t('brandkit.colors')} />
        <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2 lg:grid-cols-4">
          {COLORS.map((c) => {
            // Background colours are rated by how well text reads on them; foreground colours by how they read on navy.
            const isBg = luminance(c.hex) < 0.05;
            const ratio = isBg ? contrast('#F5F5F7', c.hex) : contrast(c.hex, '#11131B');
            return (
              <button
                key={c.hex}
                type="button"
                onClick={() => navigator.clipboard?.writeText(c.hex)}
                title="Copy hex"
                className="overflow-hidden rounded-xl text-left ring-1 ring-inset ring-white/[0.07] transition-transform hover:-translate-y-0.5"
              >
                <div className="flex h-20 items-end justify-end p-2" style={{ background: c.hex }}>
                  <span className={cn('rounded-md px-1.5 py-0.5 font-mono text-[10px]', luminance(c.hex) > 0.3 ? 'bg-black/10 text-ink' : 'bg-white/10 text-fg')}>{isBg ? 'Aa ' : ''}{ratio.toFixed(1)}:1</span>
                </div>
                <div className="bg-ink/50 p-3">
                  <p className="text-[13px] font-semibold text-fg">{c.name}</p>
                  <p className="font-mono text-[11.5px] text-gold">{c.hex}</p>
                  <p className="mt-0.5 text-[11.5px] text-fg-muted">{c.role}</p>
                </div>
              </button>
            );
          })}
        </div>
        <div className="mx-5 mb-5 flex h-14 items-center justify-between rounded-xl bg-brand-gradient px-4 shadow-glow-sm">
          <span className="font-display text-[14px] font-semibold text-ink">Brand gradient</span>
          <span className="font-mono text-[11px] text-ink/80">135° · #FFC247 → #FF963D</span>
        </div>
      </Card>

      {/* Typography */}
      <Card className="mb-6">
        <CardHeader title={t('brandkit.type')} />
        <div className="grid gap-4 px-5 pb-5 md:grid-cols-2">
          <div className="rounded-xl bg-ink/50 p-5 ring-1 ring-inset ring-white/[0.06]">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-faint">Display · Outfit</p>
            <p className="mt-2 font-display text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] text-fg">
              Make Every <span className="text-gradient">Day</span> Special
            </p>
            <p className="mt-3 font-display text-[13px] text-fg-muted">Aa Bb Çç Ğğ İı Öö Şş Üü 0123456789</p>
          </div>
          <div className="rounded-xl bg-ink/50 p-5 ring-1 ring-inset ring-white/[0.06]">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-faint">Interface · Inter</p>
            <dl className="mt-3 space-y-3">
              {[
                ['Page title', 'font-display text-[28px] font-semibold tracking-[-0.02em]', '28 / Semibold'],
                ['Card title', 'font-display text-[15px] font-semibold', '15 / Semibold'],
                ['Body text for settings and descriptions', 'text-[13px]', '13 / Regular'],
                ['CAPTION · METADATA', 'text-[11px] font-medium uppercase tracking-[0.08em] text-fg-faint', '11 / Medium'],
              ].map(([sample, cls, spec]) => (
                <div key={spec} className="flex items-baseline justify-between gap-4">
                  <dt className={cn('truncate text-fg', cls)}>{sample}</dt>
                  <dd className="shrink-0 font-mono text-[10.5px] text-fg-faint">{spec}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Card>

      {/* Components */}
      <Card className="mb-6">
        <CardHeader title={t('brandkit.components')} />
        <div className="grid gap-4 px-5 pb-5 lg:grid-cols-2">
          <Specimen label="Button">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" icon={Sparkles}>
                Activate
              </Button>
              <Button>Preview</Button>
              <Button variant="ghost">Cancel</Button>
              <Button variant="danger">Remove</Button>
              <IconButton icon={Bell} label="Notifications" />
            </div>
          </Specimen>
          <Specimen label="Switch · Badge">
            <div className="flex flex-wrap items-center gap-3">
              <Switch size="lg" checked={sw} onChange={setSw} label="Demo switch" />
              <Switch checked={!sw} onChange={(v) => setSw(!v)} label="Demo switch 2" />
              <Switch size="sm" checked={sw} onChange={setSw} label="Demo switch 3" />
              <Badge tone="green" dot pulse>
                Live
              </Badge>
              <Badge tone="gold">Pinned</Badge>
              <Badge>Paused</Badge>
              <Badge tone="red">Excluded</Badge>
            </div>
          </Specimen>
          <Specimen label="Slider · Segmented">
            <Slider label="Decoration density" value={sl} onChange={setSl} lo="Minimal" hi="Festive" />
            <Segmented
              className="mt-4"
              label="Style"
              value={seg}
              onChange={setSeg}
              options={[
                { value: 'gentle', label: 'Gentle', icon: Feather },
                { value: 'lively', label: 'Lively', icon: Zap },
                { value: 'whimsical', label: 'Whimsical', icon: Shuffle },
              ]}
            />
          </Specimen>
          <Specimen label="Input · Select · Countdown">
            <div className="grid gap-2 sm:grid-cols-2">
              <TextInput icon={Search} placeholder="Search themes…" aria-label="Search demo" />
              <Select aria-label="Language demo" defaultValue="tr">
                <option value="en">English</option>
                <option value="tr">Türkçe</option>
              </Select>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl bg-ink/50 px-3 py-2 ring-1 ring-inset ring-white/[0.05]">
              <span className="text-[12px] text-fg-muted">Christmas Day in</span>
              <Countdown to={xmas} size="sm" />
            </div>
          </Specimen>
          <Specimen label="Setting row" flush>
            <SettingRow icon={Globe} title="Keep to the page edges" description="Particles only fall in the side margins." control={<Switch checked={sw} onChange={setSw} label="Edges demo" />} />
            <SettingRow icon={Heart} title="Fade near cursor" description="Ornaments fade as your pointer approaches." control={<Switch checked={!sw} onChange={(v) => setSw(!v)} label="Fade demo" />} />
          </Specimen>
          <Specimen label="Theme preview">
            <ThemePreview theme={THEME_BY_ID['republic-day']} variant="card" className="aspect-[16/9]" url="haber.pixelmagic.app" />
          </Specimen>
        </div>
      </Card>

      {/* Motion */}
      <Card>
        <CardHeader title={t('brandkit.motion')} subtitle={t('brandkit.motionSub')} />
        <div className="grid gap-3 px-5 pb-5 sm:grid-cols-3">
          {[
            ['Hover lift', '150ms · ease-out', 'hover:-translate-y-1 hover:shadow-glow'],
            ['Press', '100ms · scale .97', 'active:scale-[0.97]'],
            ['Enter', '350ms · fade-up', 'animate-fade-up'],
          ].map(([name, spec, cls]) => (
            <div key={name} className={cn('cursor-default rounded-xl bg-ink/50 p-4 ring-1 ring-inset ring-white/[0.06] transition-all duration-150', cls)}>
              <p className="text-[13px] font-semibold text-fg">{name}</p>
              <p className="font-mono text-[11px] text-fg-faint">{spec}</p>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}

function Specimen({ label, children, flush }: { label: string; children: React.ReactNode; flush?: boolean }) {
  return (
    <div className="rounded-xl bg-ink/40 ring-1 ring-inset ring-white/[0.06]">
      <p className="px-4 pt-3 text-[11px] font-medium uppercase tracking-[0.08em] text-fg-faint">{label}</p>
      <div className={flush ? 'pb-1' : 'p-4'}>{children}</div>
    </div>
  );
}
