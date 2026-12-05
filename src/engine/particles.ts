import type { AnimationStyle, ParticleKind } from '../lib/types';
import type { LayoutSource, Surface } from './layout';

/**
 * A tiny, dependency-free canvas particle system. Shared by the content
 * script (full-page overlay) and the in-app theme previews, so what users
 * preview is exactly what they get.
 */

export interface ParticleOptions {
  kinds: ParticleKind[];
  palette: string[];
  intensity: number; // 0..1  → speed / energy
  density: number; // 0..1  → particle count
  style: AnimationStyle;
  scale: number; // size multiplier (previews are smaller)
  edgesOnly: boolean;
  maxFps: number;
  /** Let snow settle on the top edge of videos and images. */
  piles?: boolean;
  /** Particles drift away from the cursor; the cursor brushes settled snow off. */
  cursor?: boolean;
}

export interface ShapeParticle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  spin: number;
  phase: number;
  sway: number;
  color: string;
  alpha: number;
  life: number; // used by fireworks sparks / sparkles
  maxLife: number;
  /** Extra sideways drift from cursor wind, decays over time. */
  wx?: number;
  /** 0..1 visibility for whole-shape particles that fade instead of being cut by content. */
  vis?: number;
}

/** Settled snow on one surface: heights per 3px column above its top edge. */
interface Pile {
  heights: Float32Array;
  seen: number;
}

const PILE_CELL = 3;

/**
 * Bigger shapes look broken when content cuts through them (half a bat), so they
 * are never clipped: they fade out while over content and back in once clear.
 * Small ones (snow, confetti, petals, sparkles) simply pass behind content.
 */
const SOLID = new Set<ParticleKind>(['bat', 'balloon', 'heart', 'crescent', 'leaf']);

type Rect = { x: number; y: number; w: number; h: number };
function hits(masks: Rect[], x: number, y: number, hw: number, hh: number) {
  for (const m of masks) if (x + hw > m.x && x - hw < m.x + m.w && y + hh > m.y && y - hh < m.y + m.h) return true;
  return false;
}

interface Rocket {
  x: number;
  y: number;
  vy: number;
  targetY: number;
  color: string;
}

const TAU = Math.PI * 2;
const SNOW_EDGE = 'rgba(72,104,150,0.42)';
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

const STYLE = {
  gentle: { speed: 0.75, sway: 0.7, spin: 0.6 },
  lively: { speed: 1.35, sway: 1, spin: 1.5 },
  whimsical: { speed: 0.95, sway: 2.1, spin: 1.1 },
} as const;

/** Base count per 1440×900 viewport at density 1. */
const BASE_COUNT: Record<ParticleKind, number> = {
  snow: 120,
  heart: 28,
  confetti: 90,
  leaf: 30,
  petal: 46,
  sparkle: 34,
  bat: 7,
  firework: 0,
  balloon: 12,
  crescent: 22,
};

export class ParticleField {
  private ctx: CanvasRenderingContext2D;
  private ps: ShapeParticle[] = [];
  private sparks: ShapeParticle[] = [];
  private rockets: Rocket[] = [];
  private w = 0;
  private h = 0;
  private dpr = 1;
  private raf = 0;
  private last = 0;
  private running = false;
  private nextRocket = 0;
  private layoutSource: LayoutSource | null = null;
  private piles = new Map<object, Pile>();
  private debris: ShapeParticle[] = [];
  private pointer = { x: -9999, y: -9999, vx: 0, vy: 0, t: 0 };
  /** Every cursor position since the last frame, so a quick sweep brushes its whole path. */
  private sweep: { x: number; y: number; vx: number }[] = [];
  private frame = 0;
  /** Smoothed cost of one frame (ms) and the frame-rate cap it led to. */
  private cost = 0;
  private autoFps = 60;
  /** Smoothed time between animation frames: when the browser itself can't keep up, draw less often. */
  private gap = 16.7;
  private prevRaf = 0;
  private lastLayout: ReturnType<LayoutSource> | null = null;

  constructor(private canvas: HTMLCanvasElement, private opts: ParticleOptions) {
    this.ctx = canvas.getContext('2d')!;
  }

  setOptions(opts: ParticleOptions) {
    const kindsChanged = opts.kinds.join() !== this.opts.kinds.join() || opts.palette.join() !== this.opts.palette.join();
    this.opts = opts;
    if (kindsChanged) this.ps = [];
    this.populate();
  }

  resize(w: number, h: number) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = w;
    this.h = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.populate();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (t: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      if (this.prevRaf) this.gap = this.gap * 0.95 + Math.min(t - this.prevRaf, 100) * 0.05;
      this.prevRaf = t;
      const minDt = 1000 / Math.min(this.opts.maxFps, this.autoFps);
      const elapsed = t - this.last;
      if (elapsed < minDt - 1) return;
      this.last = t;
      const t0 = performance.now();
      this.step(Math.min(elapsed, 50) / 16.67);
      this.adapt(performance.now() - t0);
    };
    this.raf = requestAnimationFrame(loop);
  }

  /** Keeps decorations light on slow machines: expensive frames lower the frame rate; cheap ones restore it. */
  private adapt(ms: number) {
    this.cost = this.cost * 0.95 + ms * 0.05;
    if (this.frame % 60 !== 0) return;
    // Our own work is too slow, or the browser can't keep up with frames (often: no GPU help).
    const struggling = this.cost > 6 || (this.autoFps === 60 && this.gap > 24);
    if (struggling && this.autoFps > 20) this.autoFps = this.autoFps === 60 ? 30 : 20;
    else if (!struggling && this.cost < 2.5 && this.gap < 19 && this.autoFps < 60) this.autoFps = this.autoFps === 20 ? 30 : 60;
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  /** Render a single still frame (reduced motion / paused previews). */
  still() {
    this.populate();
    // A still frame has no loop running, so it must take the current page layout itself
    // (and give visible surfaces their settled snow), or it would mask with a stale layout.
    this.lastLayout = this.layoutSource?.() ?? null;
    if (this.lastLayout && this.opts.piles && this.opts.kinds.includes('snow')) for (const s of this.lastLayout.surfaces) this.pileFor(s);
    this.draw();
  }

  /** Where the page's content is (masked out) and which surfaces snow can settle on. */
  setLayout(source: LayoutSource | null) {
    this.layoutSource = source;
    if (!source) this.piles.clear();
  }

  setPointer(x: number, y: number) {
    const now = performance.now();
    const dt = Math.max(8, now - this.pointer.t);
    if (this.pointer.t && now - this.pointer.t < 120) {
      this.pointer.vx = ((x - this.pointer.x) / dt) * 16;
      this.pointer.vy = ((y - this.pointer.y) / dt) * 16;
    }
    // Fill in the path between samples (fast moves skip many pixels between events).
    if (this.opts.cursor && this.pointer.t && now - this.pointer.t < 120) {
      const steps = Math.min(24, Math.ceil(Math.hypot(x - this.pointer.x, y - this.pointer.y) / 6));
      for (let k = 1; k <= steps && this.sweep.length < 256; k++) {
        this.sweep.push({ x: this.pointer.x + ((x - this.pointer.x) * k) / steps, y: this.pointer.y + ((y - this.pointer.y) * k) / steps, vx: this.pointer.vx });
      }
    }
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.t = now;
  }

  destroy() {
    this.stop();
    this.ps = [];
    this.piles.clear();
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  // ───────────────────────────── simulation ─────────────────────────────

  private targetCount(kind: ParticleKind) {
    const area = (this.w * this.h) / (1440 * 900);
    const areaFactor = Math.max(0.32, Math.min(1.4, area));
    const edge = this.opts.edgesOnly ? 0.45 : 1;
    return Math.round(BASE_COUNT[kind] * this.opts.density * areaFactor * edge);
  }

  private populate() {
    if (!this.w || !this.h) return;
    for (const kind of this.opts.kinds) {
      if (kind === 'firework') continue;
      const want = this.targetCount(kind);
      const have = this.ps.filter((p) => p.kind === kind);
      if (have.length > want) {
        const drop = new Set(have.slice(want));
        this.ps = this.ps.filter((p) => !drop.has(p));
      } else {
        for (let i = have.length; i < want; i++) this.ps.push(this.spawn(kind, true));
      }
    }
    this.ps = this.ps.filter((p) => this.opts.kinds.includes(p.kind));
  }

  /** A height to fly at that crosses as little content as possible (tries a few, keeps the clearest). */
  private freeLane(size: number) {
    const masks = this.lastLayout?.masks;
    let best = rand(this.h * 0.05, this.h * 0.55);
    if (!masks?.length) return best;
    let bestScore = Infinity;
    for (let k = 0; k < 10; k++) {
      const y = rand(this.h * 0.04, this.h * 0.7);
      let score = 0;
      for (let i = 0; i < 16; i++) if (hits(masks, ((i + 0.5) / 16) * this.w, y, size, size * 0.6)) score++;
      if (score < bestScore) {
        bestScore = score;
        best = y;
        if (score === 0) break;
      }
    }
    return best;
  }

  private spawnX() {
    if (!this.opts.edgesOnly) return rand(0, this.w);
    const band = Math.max(60, this.w * 0.14);
    return Math.random() < 0.5 ? rand(0, band) : rand(this.w - band, this.w);
  }

  private spawn(kind: ParticleKind, anywhere: boolean): ShapeParticle {
    const s = this.opts.scale;
    const st = STYLE[this.opts.style];
    const sp = (0.4 + this.opts.intensity * 1.2) * st.speed;
    const base: ShapeParticle = {
      kind,
      x: this.spawnX(),
      y: anywhere ? rand(0, this.h) : rand(-40, -10),
      vx: 0,
      vy: 0,
      size: 4,
      rot: rand(0, TAU),
      spin: rand(-0.03, 0.03) * st.spin,
      phase: rand(0, TAU),
      sway: rand(0.4, 1) * st.sway,
      color: pick(this.opts.palette),
      alpha: 1,
      life: 0,
      maxLife: 0,
    };
    switch (kind) {
      case 'snow': {
        const depth = Math.random();
        base.size = (1.4 + depth * 3.6) * s;
        base.vy = (0.35 + depth * 0.9) * sp;
        base.alpha = 0.45 + depth * 0.5;
        base.color = pick(['#FFFFFF', '#FFFFFF', ...this.opts.palette]);
        break;
      }
      case 'heart':
        base.size = rand(7, 15) * s;
        base.vy = -rand(0.35, 0.8) * sp;
        base.alpha = rand(0.55, 0.9);
        if (!anywhere) base.y = this.h + rand(10, 40);
        break;
      case 'balloon':
        base.size = rand(10, 16) * s;
        base.vy = -rand(0.4, 0.85) * sp;
        base.alpha = 0.92;
        if (!anywhere) base.y = this.h + rand(20, 60);
        break;
      case 'confetti':
        base.size = rand(4, 8) * s;
        base.vy = rand(0.8, 1.7) * sp;
        base.spin = rand(-0.12, 0.12) * st.spin;
        break;
      case 'leaf':
        base.size = rand(9, 15) * s;
        base.vy = rand(0.5, 1.1) * sp;
        base.spin = rand(-0.04, 0.04) * st.spin;
        base.alpha = 0.9;
        break;
      case 'petal':
        base.size = rand(5, 9) * s;
        base.vy = rand(0.4, 0.9) * sp;
        base.vx = rand(0.1, 0.5) * sp;
        base.alpha = 0.85;
        break;
      case 'sparkle':
        base.size = rand(3, 7) * s;
        base.vy = rand(0.08, 0.3) * sp;
        base.maxLife = rand(120, 260);
        base.life = anywhere ? rand(0, base.maxLife) : 0;
        break;
      case 'crescent':
        base.size = rand(6, 11) * s;
        base.vy = rand(0.3, 0.7) * sp;
        base.color = pick(this.opts.palette);
        base.alpha = rand(0.6, 0.95);
        break;
      case 'bat':
        base.size = rand(12, 20) * s;
        base.vx = (Math.random() < 0.5 ? -1 : 1) * rand(0.8, 1.6) * sp;
        base.y = this.freeLane(base.size);
        base.x = anywhere ? rand(0, this.w) : base.vx > 0 ? -30 : this.w + 30;
        base.alpha = 0.95;
        base.color = '#14101C';
        break;
    }
    return base;
  }

  private step(dt: number) {
    this.frame++;
    const layout = this.layoutSource?.() ?? null;
    this.lastLayout = layout;
    const surfaces = layout && this.opts.piles && this.opts.kinds.includes('snow') ? layout.surfaces : null;
    const wind = !!this.opts.cursor && performance.now() - this.pointer.t < 1500;
    const t = performance.now() / 1000;
    for (let i = 0; i < this.ps.length; i++) {
      const p = this.ps[i];
      p.rot += p.spin * dt;
      p.phase += 0.02 * dt;
      switch (p.kind) {
        case 'bat': {
          p.x += p.vx * dt;
          p.y += Math.sin(t * 2 + p.phase * 6) * 0.6 * dt;
          const masks = this.lastLayout?.masks;
          if (masks?.length) {
            const ahead = p.x + Math.sign(p.vx) * (p.size * 2.5 + 40);
            if (hits(masks, ahead, p.y, p.size, p.size * 0.6)) {
              const up = !hits(masks, ahead, p.y - 40, p.size, p.size * 0.6);
              const down = !hits(masks, ahead, p.y + 40, p.size, p.size * 0.6);
              const dir = up ? -1 : down ? 1 : p.y > this.h / 2 ? 1 : -1;
              p.y += dir * 1.8 * dt;
            }
            p.y = Math.max(p.size, Math.min(this.h - p.size, p.y));
          }
          if (p.x < -50 || p.x > this.w + 50) this.ps[i] = this.spawn('bat', false);
          continue;
        }
        case 'sparkle':
          p.life += dt;
          p.y += p.vy * dt;
          if (p.life > p.maxLife) this.ps[i] = this.spawn('sparkle', true);
          continue;
        default: {
          const prevY = p.y;
          if (wind) this.blow(p, dt);
          p.x += (p.vx + (p.wx ?? 0) + Math.sin(p.phase * 3) * 0.45 * p.sway) * dt;
          p.y += p.vy * dt;
          if (p.wx) p.wx *= 0.94;
          if (p.kind === 'snow' && surfaces && this.land(p, prevY, surfaces)) {
            this.ps[i] = this.spawn('snow', false);
            continue;
          }
        }
      }
      const out = p.vy < 0 ? p.y < -40 : p.y > this.h + 30;
      if (out || p.x < -60 || p.x > this.w + 60) this.ps[i] = this.spawn(p.kind, false);
    }

    if (surfaces) this.tendPiles(surfaces, dt);
    this.stepDebris(dt);
    if (this.opts.kinds.includes('firework')) this.stepFireworks(dt);
    this.draw();
  }

  /** Cursor wind: particles near a moving pointer are pushed along and away from it. */
  private blow(p: ShapeParticle, dt: number) {
    const dx = p.x - this.pointer.x;
    const dy = p.y - this.pointer.y;
    const r = 110 * this.opts.scale;
    const d2 = dx * dx + dy * dy;
    if (d2 > r * r) return;
    const d = Math.sqrt(d2) || 1;
    const k = (1 - d / r) * 0.9 * dt;
    const speed = Math.min(14, Math.hypot(this.pointer.vx, this.pointer.vy));
    p.wx = (p.wx ?? 0) + (dx / d) * k * 1.2 + this.pointer.vx * 0.06 * k;
    p.y += (dy / d) * k * 0.8 + this.pointer.vy * 0.03 * k * (speed > 1 ? 1 : 0);
  }

  /** A snowflake that reaches a surface's (pile) top settles there. */
  private land(p: ShapeParticle, prevY: number, surfaces: Surface[]) {
    for (const s of surfaces) {
      if (p.x < s.x || p.x > s.x + s.w) continue;
      const pile = this.pileFor(s);
      const col = Math.min(pile.heights.length - 1, Math.max(0, Math.floor((p.x - s.x) / PILE_CELL)));
      const top = s.y - pile.heights[col];
      if (prevY < top && p.y >= top - 1) {
        this.deposit(pile, col, p.size * 1.1);
        return true;
      }
    }
    return false;
  }

  private pileFor(s: Surface): Pile {
    const n = Math.max(1, Math.ceil(s.w / PILE_CELL));
    let pile = this.piles.get(s.key);
    if (!pile || pile.heights.length !== n) {
      const next = new Float32Array(n);
      if (pile) for (let i = 0; i < n; i++) next[i] = pile.heights[Math.floor((i / n) * pile.heights.length)];
      else {
        // It has been snowing for a while: start with a thin, uneven dusting that tapers at the corners.
        const s = this.opts.scale;
        const phase = Math.random() * 10;
        for (let i = 0; i < n; i++) {
          const edge = Math.min(1, i / 6, (n - 1 - i) / 6);
          next[i] = edge * (4.2 + Math.sin(i * 0.17 + phase) * 1.1 + Math.sin(i * 0.05 + phase * 2) * 1.0) * s;
        }
      }
      pile = { heights: next, seen: this.frame };
      this.piles.set(s.key, pile);
    }
    return pile;
  }

  /** Adds snow around a column, then lets steep spots slide sideways (a soft, natural mound). */
  private deposit(pile: Pile, col: number, amount: number) {
    const h = pile.heights;
    const max = 13 * this.opts.scale;
    const spread = 7;
    for (let i = -spread; i <= spread; i++) {
      const c = col + i;
      if (c < 0 || c >= h.length) continue;
      h[c] = Math.min(max, h[c] + amount * 0.55 * Math.exp(-(i * i) / 14));
    }
    for (let pass = 0; pass < 3; pass++) {
      for (let c = Math.max(1, col - 16); c < Math.min(h.length - 1, col + 16); c++) {
        const slope = 0.7;
        if (h[c] - h[c - 1] > slope) {
          const m = (h[c] - h[c - 1] - slope) / 2;
          h[c] -= m;
          h[c - 1] += m;
        }
        if (h[c] - h[c + 1] > slope) {
          const m = (h[c] - h[c + 1] - slope) / 2;
          h[c] -= m;
          h[c + 1] += m;
        }
      }
    }
    // The very ends stay low, so snow looks like it rounds off the corners.
    h[0] = Math.min(h[0], 1);
    h[h.length - 1] = Math.min(h[h.length - 1], 1);
  }

  /** Brush snow off along the cursor's path; forget piles whose surface is gone. */
  private tendPiles(surfaces: Surface[], dt: number) {
    const live = new Set<object>();
    const path = this.sweep.splice(0);
    for (const s of surfaces) {
      live.add(s.key);
      const pile = this.pileFor(s);
      pile.seen = this.frame;
      if (!this.opts.cursor) continue;
      for (const pt of path) {
        if (pt.x < s.x || pt.x > s.x + s.w || pt.y < s.y - 22 * this.opts.scale || pt.y > s.y + 8) continue;
        const c0 = Math.floor((pt.x - s.x) / PILE_CELL);
        for (let c = c0 - 5; c <= c0 + 5; c++) {
          if (c < 0 || c >= pile.heights.length || pile.heights[c] < 0.6) continue;
          const removed = pile.heights[c] * 0.85;
          pile.heights[c] -= removed;
          if (this.debris.length < 160 && Math.random() < removed / 5) {
            this.debris.push({ kind: 'snow', x: s.x + c * PILE_CELL, y: s.y - pile.heights[c] - 2, vx: pt.vx * 0.25 + rand(-0.6, 0.6), vy: -rand(0.5, 2) * dt, size: rand(1.6, 3) * this.opts.scale, rot: 0, spin: 0, phase: 0, sway: 0, color: '#FFFFFF', alpha: 1, life: 0, maxLife: rand(50, 90) });
          }
        }
      }
    }
    if (this.frame % 60 === 0) for (const [k, pile] of this.piles) if (!live.has(k) && this.frame - pile.seen > 600) this.piles.delete(k);
  }

  private stepDebris(dt: number) {
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life += dt;
      d.vx *= 0.97;
      d.vy += 0.12 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.alpha = Math.max(0, 1 - d.life / d.maxLife);
      if (d.life >= d.maxLife || d.y > this.h + 20) this.debris.splice(i, 1);
    }
  }

  private stepFireworks(dt: number) {
    const now = performance.now();
    const every = 1500 - this.opts.density * 900;
    if (now > this.nextRocket && this.rockets.length < 3) {
      this.nextRocket = now + rand(every * 0.6, every * 1.3);
      this.rockets.push({ x: this.spawnX(), y: this.h + 10, vy: -rand(5, 7) * this.opts.scale * (0.7 + this.opts.intensity * 0.6), targetY: rand(this.h * 0.12, this.h * 0.45), color: pick(this.opts.palette) });
    }
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.y += r.vy * dt;
      if (r.y <= r.targetY) {
        this.rockets.splice(i, 1);
        const n = Math.round(rand(26, 40));
        for (let k = 0; k < n; k++) {
          const a = (k / n) * TAU + rand(-0.1, 0.1);
          const v = rand(1.2, 3) * this.opts.scale;
          this.sparks.push({ kind: 'firework', x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: rand(1.4, 2.4) * this.opts.scale, rot: 0, spin: 0, phase: 0, sway: 0, color: Math.random() < 0.2 ? '#FFFFFF' : r.color, alpha: 1, life: 0, maxLife: rand(50, 80) });
        }
      }
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      s.vx *= 0.97;
      s.vy = s.vy * 0.97 + 0.04 * this.opts.scale;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.alpha = 1 - s.life / s.maxLife;
      if (s.life >= s.maxLife) this.sparks.splice(i, 1);
    }
  }

  // ───────────────────────────── drawing ─────────────────────────────

  private draw() {
    const { ctx } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    const layoutNow = this.lastLayout ?? (this.layoutSource ? this.layoutSource() : null);
    const masking = !!layoutNow?.masks.length;
    for (const p of this.ps) if (!(masking && SOLID.has(p.kind))) this.drawParticle(p);
    for (const r of this.rockets) {
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 1.6 * this.opts.scale, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 0.25;
      ctx.fillRect(r.x - 0.6, r.y, 1.2, 14 * this.opts.scale);
    }
    for (const s of this.sparks) {
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const d of this.debris) drawShape(ctx, d, this.opts.scale);
    const layout = this.lastLayout ?? (this.layoutSource ? this.layoutSource() : null);
    // Content areas (text, media, controls) are cut out, so everything above
    // appears to pass behind the page's content instead of over it.
    if (layout && layout.masks.length) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      for (const m of layout.masks) ctx.fillRect(m.x, m.y, m.w, m.h);
      ctx.globalCompositeOperation = 'source-over';
    }
    // Settled snow rests on top of a surface's edge, so it is drawn after the cut-out.
    if (layout && this.opts.piles && this.opts.kinds.includes('snow')) this.drawPiles(layout.surfaces);
    // Whole shapes: drawn after the cut-out, fading out over content instead of being sliced.
    if (masking && layout) {
      for (const p of this.ps) {
        if (!SOLID.has(p.kind)) continue;
        const hw = p.kind === 'bat' ? p.size * 1.05 : p.size * 1.1;
        const hh = p.kind === 'bat' ? p.size * 0.55 : p.kind === 'balloon' ? p.size * 1.6 : p.size * 1.1;
        const target = hits(layout.masks, p.x, p.y, hw, hh) ? 0 : 1;
        p.vis = p.vis === undefined ? target : p.vis + (target - p.vis) * 0.18;
        if (p.vis < 0.02) continue;
        const a = p.alpha;
        p.alpha = a * p.vis;
        this.drawParticle(p);
        p.alpha = a;
      }
    }
  }

  private drawPiles(surfaces: Surface[]) {
    const { ctx } = this;
    for (const s of surfaces) {
      const pile = this.piles.get(s.key);
      if (!pile) continue;
      const h = pile.heights;
      let peak = 0;
      for (let i = 0; i < h.length; i++) peak = Math.max(peak, h[i]);
      if (peak < 0.4) continue;
      const base = s.y + 1;
      // Smooth contour through the column midpoints.
      const contour = () => {
        ctx.moveTo(s.x, base);
        let px = s.x;
        let py = base - h[0];
        ctx.lineTo(px, py);
        for (let i = 1; i < h.length; i++) {
          const x = s.x + i * PILE_CELL + PILE_CELL / 2;
          const y = base - h[i];
          ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
          px = x;
          py = y;
        }
        ctx.lineTo(s.x + s.w, base - h[h.length - 1]);
      };
      ctx.globalAlpha = 1;
      ctx.beginPath();
      contour();
      ctx.lineTo(s.x + s.w, base);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, base - peak, 0, base);
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(1, '#DCE8F6');
      ctx.fillStyle = g;
      ctx.fill();
      // A soft blue-grey edge keeps white snow readable on white websites.
      ctx.beginPath();
      contour();
      ctx.strokeStyle = 'rgba(96, 130, 180, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  private drawParticle(p: ShapeParticle) {
    drawShape(this.ctx, p, this.opts.scale);
  }
}

/** Draws one particle (shared by the falling field and click bursts). */
export function drawShape(ctx: CanvasRenderingContext2D, p: ShapeParticle, scale: number) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.globalAlpha = p.alpha;
  ctx.fillStyle = p.color;
  ctx.strokeStyle = p.color;
  switch (p.kind) {
    case 'snow':
      if (p.size > 3.8 * scale) {
        ctx.rotate(p.rot);
        const lw = Math.max(0.8, p.size * 0.22);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI) / 3;
          ctx.moveTo(Math.cos(a) * p.size, Math.sin(a) * p.size);
          ctx.lineTo(-Math.cos(a) * p.size, -Math.sin(a) * p.size);
        }
        // Soft blue-grey halo keeps white flakes visible on light websites.
        ctx.strokeStyle = SNOW_EDGE;
        ctx.lineWidth = lw + 1.6;
        ctx.stroke();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = lw;
        ctx.stroke();
      } else {
        ctx.fillStyle = SNOW_EDGE;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.6 + 0.8, 0, TAU);
        ctx.fill();
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.6, 0, TAU);
        ctx.fill();
      }
      break;
    case 'heart': {
      ctx.rotate(Math.sin(p.phase * 2) * 0.25);
      heartPath(ctx, p.size);
      ctx.fill();
      break;
    }
    case 'confetti': {
      ctx.rotate(p.rot);
      const flip = Math.cos(p.phase * 8);
      ctx.scale(1, flip);
      ctx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
      break;
    }
    case 'leaf': {
      ctx.rotate(p.rot);
      ctx.scale(1, 0.75 + Math.sin(p.phase * 4) * 0.25);
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.quadraticCurveTo(p.size * 0.8, -p.size * 0.2, 0, p.size);
      ctx.quadraticCurveTo(-p.size * 0.8, -p.size * 0.2, 0, -p.size);
      ctx.fill();
      ctx.globalAlpha = p.alpha * 0.5;
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, -p.size * 0.8);
      ctx.lineTo(0, p.size * 1.15);
      ctx.stroke();
      break;
    }
    case 'petal': {
      ctx.rotate(p.rot);
      ctx.scale(1, 0.6 + Math.abs(Math.sin(p.phase * 3)) * 0.4);
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.bezierCurveTo(p.size, -p.size * 0.6, p.size * 0.6, p.size, 0, p.size * 0.7);
      ctx.bezierCurveTo(-p.size * 0.6, p.size, -p.size, -p.size * 0.6, 0, -p.size);
      ctx.fill();
      break;
    }
    case 'sparkle': {
      const k = Math.sin((p.life / p.maxLife) * Math.PI);
      ctx.globalAlpha = k * 0.95;
      ctx.rotate(p.rot * 0.3);
      sparklePath(ctx, p.size * (0.6 + k * 0.6));
      ctx.fill();
      break;
    }
    case 'crescent': {
      ctx.rotate(Math.sin(p.phase * 2) * 0.3);
      const r = p.size;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.arc(r * 0.28, 0, r * 0.8, 0, TAU, true);
      ctx.fill('evenodd');
      sparklePath(ctx, r * 0.32, r * 0.95, 0);
      ctx.fill();
      break;
    }
    case 'balloon': {
      ctx.rotate(Math.sin(p.phase * 2) * 0.12);
      const r = p.size;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.82, r, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-r * 0.15, r);
      ctx.lineTo(r * 0.15, r);
      ctx.lineTo(0, r * 1.12);
      ctx.fill();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(-r * 0.3, -r * 0.35, r * 0.18, r * 0.3, -0.4, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(0, r * 1.12);
      ctx.quadraticCurveTo(r * 0.3, r * 1.7, -r * 0.1, r * 2.4);
      ctx.stroke();
      break;
    }
    case 'bat': {
      const flap = Math.sin(performance.now() / 90 + p.phase * 10);
      if (p.vx < 0) ctx.scale(-1, 1);
      batPath(ctx, p.size, flap);
      ctx.fill();
      // A faint pumpkin-orange rim keeps dark bats visible on dark websites too.
      ctx.strokeStyle = 'rgba(255, 150, 70, 0.55)';
      ctx.lineWidth = 1;
      ctx.lineJoin = 'round';
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

function heartPath(ctx: CanvasRenderingContext2D, s: number) {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 1.1, -s * 0.35, -s * 0.5, -s * 1.05, 0, -s * 0.45);
  ctx.bezierCurveTo(s * 0.5, -s * 1.05, s * 1.1, -s * 0.35, 0, s * 0.35);
  ctx.closePath();
}

function sparklePath(ctx: CanvasRenderingContext2D, r: number, cx = 0, cy = 0) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx, cy, cx + r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + r);
  ctx.quadraticCurveTo(cx, cy, cx - r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - r);
  ctx.closePath();
}

function batPath(ctx: CanvasRenderingContext2D, s: number, flap: number) {
  const wy = flap * s * 0.45;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.12);
  ctx.quadraticCurveTo(s * 0.35, -s * 0.35 - wy, s, -s * 0.1 - wy);
  ctx.quadraticCurveTo(s * 0.78, s * 0.05 - wy * 0.4, s * 0.62, s * 0.22);
  ctx.quadraticCurveTo(s * 0.45, s * 0.05, s * 0.3, s * 0.25);
  ctx.quadraticCurveTo(s * 0.15, s * 0.1, 0, s * 0.3);
  ctx.quadraticCurveTo(-s * 0.15, s * 0.1, -s * 0.3, s * 0.25);
  ctx.quadraticCurveTo(-s * 0.45, s * 0.05, -s * 0.62, s * 0.22);
  ctx.quadraticCurveTo(-s * 0.78, s * 0.05 - wy * 0.4, -s, -s * 0.1 - wy);
  ctx.quadraticCurveTo(-s * 0.35, -s * 0.35 - wy, 0, -s * 0.12);
  ctx.closePath();
  // ears
  ctx.moveTo(-s * 0.1, -s * 0.12);
  ctx.lineTo(-s * 0.06, -s * 0.3);
  ctx.lineTo(0, -s * 0.16);
  ctx.lineTo(s * 0.06, -s * 0.3);
  ctx.lineTo(s * 0.1, -s * 0.12);
}
