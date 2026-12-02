import { splitDuration } from '../lib/occasions';
import { useI18n } from '../lib/i18n';
import { useNow } from '../lib/useSettings';
import { cn } from '../lib/cn';

export function Countdown({ to, className, size = 'md' }: { to: Date; className?: string; size?: 'sm' | 'md' }) {
  const now = useNow(1000);
  const { t } = useI18n();
  const d = splitDuration(to.getTime() - now.getTime());
  const parts: [number, string][] = [
    [d.days, t('unit.d')],
    [d.hours, t('unit.h')],
    [d.minutes, t('unit.m')],
    [d.seconds, t('unit.s')],
  ];
  return (
    <div className={cn('flex items-center gap-1', className)} role="timer" aria-live="off">
      {parts.map(([v, u], i) => (
        <span key={u} className="flex items-center gap-1">
          <span
            className={cn(
              'flex items-baseline gap-0.5 rounded-lg bg-ink/70 font-display tabular-nums ring-1 ring-inset ring-white/[0.06]',
              size === 'sm' ? 'px-1.5 py-0.5' : 'px-2 py-1',
            )}
          >
            <span className={cn('font-semibold text-fg', size === 'sm' ? 'text-[12px]' : 'text-[14px]')}>{String(v).padStart(i === 0 ? 1 : 2, '0')}</span>
            <span className="text-[10px] font-medium text-fg-faint">{u}</span>
          </span>
        </span>
      ))}
    </div>
  );
}
