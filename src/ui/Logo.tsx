import logoSvg from '../brand/pixelmagic-logo.svg?raw';
import { useId, useMemo } from 'react';
import { cn } from '../lib/cn';

/**
 * The app-icon tile: a browser window touched by a magic wand.
 * Each instance gets its own gradient/mask IDs — otherwise every copy points at
 * the first one in the document, and if that copy is hidden (e.g. the desktop
 * sidebar on a narrow window) the others render blank.
 */
export function LogoMark({ size = 32, className, glow }: { size?: number; className?: string; glow?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const svg = useMemo(() => logoSvg.replace(/pm-(tile|shine|cut)/g, `pm-$1-${uid}`), [uid]);
  return (
    <span
      role="img"
      aria-label="PixelMagic"
      className={cn('inline-block shrink-0 [&>svg]:h-full [&>svg]:w-full', glow && 'drop-shadow-[0_6px_18px_rgba(255,160,60,0.45)]', className)}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export function Wordmark({ className, size = 'md' }: { className?: string; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const s = { sm: 'text-[15px]', md: 'text-[17px]', lg: 'text-[22px]', xl: 'text-[44px]' }[size];
  return (
    <span className={cn('font-display font-semibold tracking-[-0.025em] text-fg', s, className)}>
      Pixel<span className="text-gradient">Magic</span>
    </span>
  );
}

export function Logo({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const mark = { sm: 24, md: 30, lg: 40 }[size];
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={mark} glow />
      <Wordmark size={size} />
    </span>
  );
}
