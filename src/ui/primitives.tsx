import { useId, type ButtonHTMLAttributes, type ComponentPropsWithRef, type ReactNode, type SelectHTMLAttributes } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../lib/cn';

/* ────────────────────────────── Button ────────────────────────────── */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

const BTN_BASE =
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium transition-all duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45';
const BTN_VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-brand-gradient text-ink shadow-glow-sm hover:brightness-110 hover:shadow-glow',
  secondary: 'border border-line-strong bg-surface-2 text-fg hover:bg-surface-3 hover:border-white/20',
  ghost: 'text-fg-muted hover:bg-white/5 hover:text-fg',
  danger: 'text-danger hover:bg-danger/10',
};
const BTN_SIZE: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[12px]',
  md: 'h-9 px-3.5 text-[13px]',
  lg: 'h-11 px-5 text-[14px]',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
}

export function Button({ variant = 'secondary', size = 'md', icon: Icon, iconRight: IconRight, className, children, type = 'button', ...rest }: ButtonProps) {
  const is = size === 'lg' ? 18 : size === 'sm' ? 14 : 16;
  return (
    <button type={type} className={cn(BTN_BASE, BTN_VARIANT[variant], BTN_SIZE[size], className)} {...rest}>
      {Icon && <Icon size={is} strokeWidth={2.2} aria-hidden />}
      {children}
      {IconRight && <IconRight size={is} strokeWidth={2.2} aria-hidden />}
    </button>
  );
}

export function IconButton({ icon: Icon, label, className, size = 'md', ...rest }: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & { icon: LucideIcon; label: string; size?: 'sm' | 'md' }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'inline-grid place-items-center rounded-xl text-fg-muted transition-colors hover:bg-white/[0.06] hover:text-fg active:scale-95',
        size === 'sm' ? 'h-8 w-8' : 'h-9 w-9',
        className,
      )}
      {...rest}
    >
      <Icon size={size === 'sm' ? 16 : 18} strokeWidth={2} aria-hidden />
    </button>
  );
}

/* ────────────────────────────── Switch ────────────────────────────── */

export function Switch({ checked, onChange, label, size = 'md', disabled, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; size?: 'sm' | 'md' | 'lg'; disabled?: boolean; id?: string }) {
  const dims = { sm: ['h-[18px] w-8', 'h-3.5 w-3.5', 'translate-x-[14px]'], md: ['h-6 w-[42px]', 'h-[18px] w-[18px]', 'translate-x-[18px]'], lg: ['h-7 w-12', 'h-[22px] w-[22px]', 'translate-x-5'] }[size];
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex shrink-0 items-center rounded-full p-[3px] transition-all duration-200 disabled:opacity-40',
        dims[0],
        checked ? 'bg-brand-gradient shadow-[0_0_16px_-2px_rgba(255,170,64,0.6)]' : 'bg-surface-3 ring-1 ring-inset ring-white/10',
      )}
    >
      <span
        aria-hidden
        className={cn('rounded-full shadow-md transition-transform duration-200 ease-[cubic-bezier(.3,1.4,.5,1)]', dims[1], checked ? cn(dims[2], 'bg-ink') : 'translate-x-0 bg-fg-muted')}
      />
    </button>
  );
}

/* ────────────────────────────── Slider ────────────────────────────── */

export function Slider({ value, onChange, label, lo, hi, min = 0, max = 100, step = 1, compact }: { value: number; onChange: (v: number) => void; label: string; lo?: string; hi?: string; min?: number; max?: number; step?: number; compact?: boolean }) {
  const id = useId();
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div className={cn(compact ? 'space-y-1' : 'space-y-2.5')}>
      {!compact && (
        <div className="flex items-baseline justify-between">
          <label htmlFor={id} className="text-[13px] font-medium text-fg">
            {label}
          </label>
          <span className="rounded-md bg-white/5 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-gold">{value}%</span>
        </div>
      )}
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={compact ? label : undefined}
        aria-valuetext={`${value}%`}
        onChange={(e) => onChange(Number(e.target.value))}
        className="pm-range"
        style={{ ['--fill' as string]: `${fill}%` }}
      />
      {(lo || hi) && (
        <div className="flex justify-between text-[11px] text-fg-faint">
          <span>{lo}</span>
          <span>{hi}</span>
        </div>
      )}
    </div>
  );
}

/* ────────────────────────────── Segmented ────────────────────────────── */

export interface SegOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
  hint?: string;
}

export function Segmented<T extends string>({ value, onChange, options, label, size = 'md', className }: { value: T; onChange: (v: T) => void; options: SegOption<T>[]; label: string; size?: 'sm' | 'md'; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('inline-flex rounded-xl bg-ink/70 p-1 ring-1 ring-inset ring-white/[0.06]', className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            title={o.hint}
            onClick={() => onChange(o.value)}
            className={cn(
              'flex flex-1 items-center justify-center gap-1.5 rounded-lg font-medium transition-all duration-200',
              size === 'sm' ? 'h-7 px-2.5 text-[12px]' : 'h-8 px-3 text-[13px]',
              on ? 'bg-surface-3 text-fg shadow-[0_1px_0_rgba(255,255,255,0.06)_inset,0_4px_12px_-4px_rgba(0,0,0,0.6)]' : 'text-fg-muted hover:text-fg',
            )}
          >
            {o.icon && <o.icon size={14} className={on ? 'text-gold' : ''} aria-hidden />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ────────────────────────────── Badge ────────────────────────────── */

type Tone = 'gold' | 'green' | 'muted' | 'red' | 'blue';
const TONE: Record<Tone, string> = {
  gold: 'bg-gold/10 text-gold ring-gold/25',
  green: 'bg-ok/10 text-ok ring-ok/25',
  muted: 'bg-white/[0.05] text-fg-muted ring-white/10',
  red: 'bg-danger/10 text-danger ring-danger/25',
  blue: 'bg-sky-400/10 text-sky-300 ring-sky-400/25',
};

export function Badge({ tone = 'muted', dot, pulse, children, className, icon: Icon }: { tone?: Tone; dot?: boolean; pulse?: boolean; children: ReactNode; className?: string; icon?: LucideIcon }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset', TONE[tone], className)}>
      {dot && (
        <span className="relative flex h-1.5 w-1.5">
          {pulse && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />}
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
        </span>
      )}
      {Icon && <Icon size={12} aria-hidden />}
      {children}
    </span>
  );
}

/* ────────────────────────────── Card ────────────────────────────── */

export function Card({ children, className, as: As = 'section', ...rest }: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'article'; id?: string; 'aria-labelledby'?: string }) {
  return (
    <As className={cn('card-surface', className)} {...rest}>
      {children}
    </As>
  );
}

export function CardHeader({ title, subtitle, icon: Icon, action, id }: { title: ReactNode; subtitle?: ReactNode; icon?: LucideIcon; action?: ReactNode; id?: string }) {
  return (
    <header className="flex items-start gap-3 px-5 pb-3 pt-5">
      {Icon && (
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-gold/20 to-ember/10 text-gold ring-1 ring-inset ring-gold/20">
          <Icon size={18} aria-hidden />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <h2 id={id} className="font-display text-[15px] font-semibold tracking-[-0.01em] text-fg">
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 text-[12.5px] text-fg-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

/* ────────────────────────────── SettingRow ────────────────────────────── */

export function SettingRow({ icon: Icon, title, description, control, htmlFor }: { icon?: LucideIcon; title: ReactNode; description?: ReactNode; control: ReactNode; htmlFor?: string }) {
  return (
    <div className="flex items-center gap-4 px-5 py-3.5 [&+&]:border-t [&+&]:border-line">
      {Icon && (
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[0.04] text-fg-muted ring-1 ring-inset ring-white/[0.06]">
          <Icon size={16} aria-hidden />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <label htmlFor={htmlFor} className="block text-[13px] font-medium text-fg">
          {title}
        </label>
        {description && <p className="mt-0.5 text-[12px] leading-relaxed text-fg-muted">{description}</p>}
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  );
}

/* ────────────────────────────── Inputs ────────────────────────────── */

export function TextInput({ icon: Icon, className, invalid, ...rest }: ComponentPropsWithRef<'input'> & { icon?: LucideIcon; invalid?: boolean }) {
  return (
    <div className={cn('relative', className)}>
      {Icon && <Icon size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-faint" aria-hidden />}
      <input
        {...rest}
        aria-invalid={invalid || undefined}
        className={cn(
          'h-9 w-full rounded-xl border bg-ink/60 text-[13px] text-fg placeholder:text-fg-faint transition-colors focus:outline-none focus:ring-2',
          Icon ? 'pl-9 pr-3' : 'px-3',
          invalid ? 'border-danger/60 focus:ring-danger/30' : 'border-line-strong focus:border-gold/50 focus:ring-gold/20',
        )}
      />
    </div>
  );
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={cn('relative', className)}>
      <select
        {...rest}
        className="h-9 w-full appearance-none rounded-xl border border-line-strong bg-ink/60 pl-3 pr-8 text-[13px] text-fg focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
      >
        {children}
      </select>
      <svg className="pointer-events-none absolute right-3 top-1/2 h-3 w-3 -translate-y-1/2 text-fg-muted" viewBox="0 0 12 12" aria-hidden>
        <path d="M3 4.5 6 7.5 9 4.5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
}

/* ────────────────────────────── Page header ────────────────────────────── */

export function PageHeader({ title, subtitle, action, eyebrow }: { title: string; subtitle?: string; action?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4 animate-fade-up">
      <div className="max-w-2xl">
        {eyebrow}
        <h1 className="font-display text-[28px] font-semibold leading-tight tracking-[-0.02em] text-fg">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[14px] leading-relaxed text-fg-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
