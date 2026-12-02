import logoUrl from '../brand/pixelmagic-logo.svg?url';
import { cn } from '../lib/cn';

/** The app-icon tile: a browser window touched by a magic wand. */
export function LogoMark({ size = 32, className, glow }: { size?: number; className?: string; glow?: boolean }) {
  return (
    <img
      src={logoUrl}
      alt="PixelMagic"
      width={size}
      height={size}
      draggable={false}
      className={cn('inline-block shrink-0 select-none', glow && 'drop-shadow-[0_6px_18px_rgba(255,160,60,0.45)]', className)}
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
