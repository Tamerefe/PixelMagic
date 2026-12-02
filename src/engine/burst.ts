import type { ParticleKind, ThemeDef } from '../lib/types';
import { drawShape, type ShapeParticle } from './particles';

/**
 * A short, themed burst at a point — the "celebration reaction" when someone
 * likes, shares or saves something. Lives in its own closed shadow root with
 * pointer-events disabled; the canvas only runs while a burst is playing.
 */

const TAU = Math.PI * 2;
/** Shapes that read well as a small burst; others (bats, balloons, fireworks) fall back to these. */
const BURSTABLE: ParticleKind[] = ['heart', 'snow', 'confetti', 'petal', 'leaf', 'sparkle', 'crescent'];

interface Burst {
  x: number;
  y: number;
  age: number;
  ring: string;
  parts: (ShapeParticle & { life: number })[];
}

let host: HTMLElement | null = null;
let canvas: HTMLCanvasElement;
let ctx: CanvasRenderingContext2D;
let bursts: Burst[] = [];
let raf = 0;
let last = 0;
let dpr = 1;

function luminance(hex: string) {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex);
  if (!m) return 1;
  const [r, g, b] = [m[1], m[2], m[3]].map((h) => {
    const c = parseInt(h, 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Shapes and colours for a theme's burst (dark palette colours are dropped so it shows on any site). */
export function burstStyle(theme: ThemeDef) {
  const kinds = theme.particles.filter((k) => BURSTABLE.includes(k));
  const palette = [...new Set([...theme.palette, theme.accent])].filter((c) => luminance(c) > 0.08);
  return { kinds: kinds.length ? kinds : (['sparkle'] as ParticleKind[]), palette: palette.length ? palette : ['#FFC247'], accent: theme.accent };
}

function ensureLayer() {
  if (host?.isConnected) return;
  host = document.createElement('pixelmagic-burst');
  host.setAttribute('aria-hidden', 'true');
  Object.assign(host.style, { position: 'fixed', inset: '0', zIndex: '2147483647', pointerEvents: 'none', display: 'block' });
  const shadow = host.attachShadow({ mode: 'closed' });
  canvas = document.createElement('canvas');
  Object.assign(canvas.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
  shadow.append(canvas);
  (document.body ?? document.documentElement).appendChild(host);
  ctx = canvas.getContext('2d')!;
}

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }
}

export function playBurst(x: number, y: number, theme: ThemeDef) {
  ensureLayer();
  resize();
  if (bursts.length >= 4) bursts.shift(); // rapid clicking never piles up
  const { kinds, palette, accent } = burstStyle(theme);
  const n = 14;
  const parts: Burst['parts'] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (Math.random() - 0.5) * 0.5;
    const speed = 2.2 + Math.random() * 2.8;
    const kind = kinds[i % kinds.length];
    parts.push({
      kind,
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 1.6, // a little upward lift
      size: (kind === 'confetti' ? 5 : 6) + Math.random() * 4,
      rot: Math.random() * TAU,
      spin: (Math.random() - 0.5) * 0.3,
      phase: Math.random() * TAU,
      sway: 0,
      color: palette[i % palette.length],
      alpha: 1,
      life: 0,
      maxLife: 46 + Math.random() * 22,
    });
  }
  bursts.push({ x, y, age: 0, ring: accent, parts });
  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
}

function tick(t: number) {
  const dt = Math.min(t - last, 50) / 16.67;
  last = t;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const b of bursts) {
    b.age += dt;
    // A soft expanding ring makes the "pop".
    if (b.age < 22) {
      const k = b.age / 22;
      ctx.globalAlpha = (1 - k) * 0.55;
      ctx.strokeStyle = b.ring;
      ctx.lineWidth = 2.2 * (1 - k) + 0.6;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 6 + k * 30, 0, TAU);
      ctx.stroke();
    }
    for (const p of b.parts) {
      p.life += dt;
      p.vx *= 0.95;
      p.vy = p.vy * 0.95 + 0.14 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      p.phase += 0.05 * dt;
      p.alpha = Math.max(0, 1 - (p.life / p.maxLife) ** 2);
      if (p.alpha > 0) drawShape(ctx, p, 1);
    }
  }
  ctx.globalAlpha = 1;
  bursts = bursts.filter((b) => b.parts.some((p) => p.life < p.maxLife));
  if (bursts.length) raf = requestAnimationFrame(tick);
  else {
    raf = 0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}
