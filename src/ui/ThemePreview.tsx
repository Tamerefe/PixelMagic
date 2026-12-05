import { useEffect, useRef } from 'react';
import { Lock } from 'lucide-react';
import { Decorator } from '../engine/decorator';
import { buildConfig } from '../engine/config';
import { DEFAULT_SETTINGS } from '../lib/defaults';
import { cn } from '../lib/cn';
import type { Settings, ThemeDef } from '../lib/types';

type Look = Pick<Settings, 'intensity' | 'density' | 'animationStyle' | 'disabledEffects' | 'edgesOnly' | 'batterySaver' | 'fadeNearCursor' | 'respectContent' | 'snowPiles' | 'cursorPlay'>;

export interface ThemePreviewProps {
  theme: ThemeDef;
  look?: Partial<Look>;
  variant?: 'mini' | 'card' | 'hero';
  url?: string;
  off?: boolean;
  paused?: boolean;
  mobile?: boolean;
  className?: string;
}

/**
 * A miniature browser window rendering a mock web page, decorated by the
 * exact same engine the content script uses on real websites.
 */
export function ThemePreview({ theme, look, variant = 'card', url = 'medium.com/@elif/winter-reads', off, paused, mobile, className }: ThemePreviewProps) {
  const stage = useRef<HTMLDivElement>(null);
  const deco = useRef<Decorator | null>(null);
  const merged: Look = { ...DEFAULT_SETTINGS, ...look };

  useEffect(() => {
    if (off || !stage.current) return;
    deco.current = new Decorator(stage.current, 'preview');
    return () => {
      deco.current?.destroy();
      deco.current = null;
    };
  }, [off]);

  useEffect(() => {
    deco.current?.update(buildConfig(merged, theme, { still: paused }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, off, paused, merged.intensity, merged.density, merged.animationStyle, merged.disabledEffects.join(), merged.edgesOnly, merged.batterySaver, merged.respectContent, merged.snowPiles, merged.cursorPlay]);

  const mini = variant === 'mini';
  return (
    <div
      className={cn(
        'relative overflow-hidden bg-[#0d0f16] ring-1 ring-inset ring-white/[0.07]',
        mini ? 'rounded-xl' : 'rounded-2xl',
        mobile && 'mx-auto max-w-[300px]',
        className,
      )}
    >
      {/* browser chrome */}
      <div className={cn('flex items-center gap-2 border-b border-white/[0.06] bg-[#171a24]', mini ? 'h-6 px-2.5' : 'h-8 px-3')}>
        <div className="flex gap-1" aria-hidden>
          {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => (
            <span key={c} className={cn('rounded-full opacity-80', mini ? 'h-1.5 w-1.5' : 'h-2 w-2')} style={{ background: c }} />
          ))}
        </div>
        <div className={cn('mx-auto flex min-w-0 items-center gap-1 truncate rounded-md bg-white/[0.05] text-fg-faint', mini ? 'h-3.5 max-w-[60%] px-2 text-[8px]' : 'h-5 max-w-[55%] px-2.5 text-[10px]')}>
          <Lock size={mini ? 7 : 9} aria-hidden className="shrink-0" />
          <span className="truncate">{url}</span>
        </div>
      </div>

      {/* page */}
      <div ref={stage} className="relative h-[calc(100%-2rem)] min-h-0" style={{ height: mini ? 'calc(100% - 1.5rem)' : 'calc(100% - 2rem)' }}>
        <div className="absolute inset-0" style={{ background: `radial-gradient(120% 70% at 50% -10%, ${theme.sky[0]} 0%, ${theme.sky[1]} 55%, #0d0f16 100%)` }} aria-hidden />
        <MockPage mini={mini} mobile={mobile} accent={theme.accent} />
      </div>
    </div>
  );
}

function MockPage({ mini, mobile, accent }: { mini: boolean; mobile?: boolean; accent: string }) {
  const bar = 'rounded-full bg-white/[0.09]';
  if (mini) {
    return (
      <div className="absolute inset-0 px-[14%] pt-5" aria-hidden>
        <div data-pm-content className={cn(bar, 'h-2 w-2/3 bg-white/[0.16]')} />
        <div data-pm-content className={cn(bar, 'mt-2 h-1.5 w-full')} />
        <div data-pm-content className={cn(bar, 'mt-1.5 h-1.5 w-5/6')} />
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} data-pm-content data-pm-surface className="h-9 rounded-md bg-white/[0.05] ring-1 ring-inset ring-white/[0.05]" />
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="absolute inset-0" aria-hidden>
      <div className="flex items-center justify-between px-[7%] pt-[4.5%]">
        <div className="flex items-center gap-1.5">
          <span data-pm-content className="h-3 w-3 rounded-[4px]" style={{ background: accent, opacity: 0.85 }} />
          <span data-pm-content className={cn(bar, 'h-1.5 w-10 bg-white/[0.2]')} />
        </div>
        {!mobile && (
          <div className="flex gap-2.5">
            {[8, 10, 7, 9].map((w, i) => (
              <span key={i} data-pm-content className={cn(bar, 'h-1.5')} style={{ width: w * 2.4 }} />
            ))}
          </div>
        )}
        <span data-pm-content className="h-3.5 w-9 rounded-full bg-white/[0.12]" />
      </div>
      <div className={cn('mx-auto mt-[7%]', mobile ? 'w-[82%]' : 'w-[58%]')}>
        <div data-pm-content className={cn(bar, 'mx-auto h-2.5 w-[80%] bg-white/[0.22]')} />
        <div data-pm-content className={cn(bar, 'mx-auto mt-2 h-2.5 w-[55%] bg-white/[0.22]')} />
        <div data-pm-content className={cn(bar, 'mx-auto mt-3.5 h-1.5 w-[90%]')} />
        <div data-pm-content className={cn(bar, 'mx-auto mt-1.5 h-1.5 w-[70%]')} />
        <div className="mt-4 flex justify-center gap-2">
          <span data-pm-content className="h-4 w-14 rounded-full" style={{ background: accent, opacity: 0.8 }} />
          <span data-pm-content className="h-4 w-14 rounded-full bg-white/[0.1]" />
        </div>
      </div>
      <div className={cn('mx-auto mt-[6%] grid gap-2.5', mobile ? 'w-[82%] grid-cols-1' : 'w-[78%] grid-cols-3')}>
        {(mobile ? [0] : [0, 1, 2]).map((i) => (
          <div key={i} data-pm-surface className="rounded-lg bg-white/[0.045] p-2 ring-1 ring-inset ring-white/[0.05]">
            <div data-pm-content className="h-10 rounded-md bg-white/[0.06]" />
            <div data-pm-content className={cn(bar, 'mt-2 h-1.5 w-3/4 bg-white/[0.14]')} />
            <div data-pm-content className={cn(bar, 'mt-1.5 h-1 w-full')} />
            <div data-pm-content className={cn(bar, 'mt-1 h-1 w-2/3')} />
          </div>
        ))}
      </div>
    </div>
  );
}
