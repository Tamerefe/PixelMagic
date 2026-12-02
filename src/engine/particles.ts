import type { AnimationStyle, ParticleKind } from '../lib/types';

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
      const minDt = 1000 / this.opts.maxFps;
      const elapsed = t - this.last;
      if (elapsed < minDt - 1) return;
      this.last = t;
      this.step(Math.min(elapsed, 50) / 16.67);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  /** Render a single still frame (reduced motion / paused previews). */
  still() {
    this.populate();
    this.draw();
  }

  destroy() {
    this.stop();
    this.ps = [];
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
        base.y = rand(this.h * 0.05, this.h * 0.55);
        base.x = anywhere ? rand(0, this.w) : base.vx > 0 ? -30 : this.w + 30;
        base.alpha = 0.95;
        base.color = '#14101C';
        break;
    }
    return base;
  }

  private step(dt: number) {
    const t = performance.now() / 1000;
    for (let i = 0; i < this.ps.length; i++) {
      const p = this.ps[i];
      p.rot += p.spin * dt;
      p.phase += 0.02 * dt;
      switch (p.kind) {
        case 'bat':
          p.x += p.vx * dt;
          p.y += Math.sin(t * 2 + p.phase * 6) * 0.6 * dt;
          if (p.x < -50 || p.x > this.w + 50) this.ps[i] = this.spawn('bat', false);
          continue;
        case 'sparkle':
          p.life += dt;
          p.y += p.vy * dt;
          if (p.life > p.maxLife) this.ps[i] = this.spawn('sparkle', true);
          continue;
        default:
          p.x += (p.vx + Math.sin(p.phase * 3) * 0.45 * p.sway) * dt;
          p.y += p.vy * dt;
      }
      const out = p.vy < 0 ? p.y < -40 : p.y > this.h + 30;
      if (out || p.x < -60 || p.x > this.w + 60) this.ps[i] = this.spawn(p.kind, false);
    }

    if (this.opts.kinds.includes('firework')) this.stepFireworks(dt);
    this.draw();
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
    for (const p of this.ps) this.drawParticle(p);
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
