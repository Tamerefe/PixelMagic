import type { AnimationStyle, EffectId, ParticleKind, Slot, ThemeDef } from '../lib/types';
import { ParticleField } from './particles';
import { PageContent, previewLayout } from './layout';
import { ORNAMENT_CSS, ornamentArt, svgNode } from './ornaments';

export interface DecorConfig {
  theme: ThemeDef;
  intensity: number; // 0..1
  density: number; // 0..1
  style: AnimationStyle;
  disabled: EffectId[];
  edgesOnly: boolean;
  particles: boolean;
  ornaments: boolean;
  still: boolean;
  maxFps: number;
  fadeNearCursor: boolean;
  respectContent: boolean;
  snowPiles: boolean;
  cursorPlay: boolean;
}

type Mode = 'page' | 'preview';

/** Anything a user might want to click, read or type into. Ornaments never sit on top of these. */
const BUSY_SELECTOR =
  'a,button,input,select,textarea,label,summary,img,video,iframe,canvas,svg,[role=button],[role=link],[role=textbox],[role=menuitem],[role=tab],[role=combobox],[role=search],[contenteditable=""],[contenteditable=true],[tabindex]:not([tabindex="-1"])';

const HOST_CSS = `
:host{all:initial}
.root{position:absolute;inset:0;overflow:hidden;pointer-events:none;contain:strict}
canvas{position:absolute;inset:0;pointer-events:none}
.orn{position:absolute;pointer-events:none;transition:opacity .45s ease, transform .6s cubic-bezier(.2,.7,.2,1);opacity:0;transform:translateY(6px)}
.orn.top{transform:translateY(-8px)}
.orn.on{opacity:1;transform:none}
.orn.near{opacity:.12}
.orn.blocked{opacity:0!important;visibility:hidden}
${ORNAMENT_CSS}`;

export class Decorator {
  private host: HTMLElement;
  private root: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private layer: HTMLDivElement;
  private field: ParticleField | null = null;
  private content: PageContent | null = null;
  private cfg: DecorConfig | null = null;
  private ro: ResizeObserver | null = null;
  private timers: number[] = [];
  private cleanup: (() => void)[] = [];
  private w = 0;
  private h = 0;
  private visible = true;

  constructor(private parent: HTMLElement, private mode: Mode) {
    this.host = document.createElement(mode === 'page' ? 'pixelmagic-overlay' : 'div');
    this.host.setAttribute('aria-hidden', 'true');
    Object.assign(this.host.style, {
      position: mode === 'page' ? 'fixed' : 'absolute',
      inset: '0',
      pointerEvents: 'none',
      zIndex: mode === 'page' ? '2147483646' : '5',
      display: 'block',
    } satisfies Partial<CSSStyleDeclaration>);
    const shadow = this.host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = HOST_CSS;
    this.root = document.createElement('div');
    this.root.className = 'root';
    this.canvas = document.createElement('canvas');
    this.layer = document.createElement('div');
    this.root.append(this.canvas, this.layer);
    shadow.append(style, this.root);
    parent.appendChild(this.host);

    if (mode === 'page') {
      const onResize = () => this.measure();
      window.addEventListener('resize', onResize, { passive: true });
      this.cleanup.push(() => window.removeEventListener('resize', onResize));
      const onScroll = throttle(() => this.checkObstruction(), 250);
      window.addEventListener('scroll', onScroll, { passive: true, capture: true });
      this.cleanup.push(() => window.removeEventListener('scroll', onScroll, { capture: true } as EventListenerOptions));
      const onMove = throttle((e: MouseEvent) => this.fadeNear(e.clientX, e.clientY), 60);
      window.addEventListener('mousemove', onMove, { passive: true });
      this.cleanup.push(() => window.removeEventListener('mousemove', onMove));
      const onPointer = (e: MouseEvent) => this.cfg?.cursorPlay && this.field?.setPointer(e.clientX, e.clientY);
      window.addEventListener('mousemove', onPointer, { passive: true });
      this.cleanup.push(() => window.removeEventListener('mousemove', onPointer));
      const onVis = () => this.syncRunning();
      document.addEventListener('visibilitychange', onVis);
      document.addEventListener('fullscreenchange', onVis);
      this.cleanup.push(() => {
        document.removeEventListener('visibilitychange', onVis);
        document.removeEventListener('fullscreenchange', onVis);
      });
      this.timers.push(window.setInterval(() => this.checkObstruction(), 2500));
    } else {
      this.ro = new ResizeObserver(() => this.measure());
      this.ro.observe(parent);
      const io = new IntersectionObserver(([e]) => {
        this.visible = e.isIntersecting;
        this.syncRunning();
      });
      io.observe(parent);
      this.cleanup.push(() => io.disconnect());
      const onPointer = (e: PointerEvent) => {
        if (!this.cfg?.cursorPlay) return;
        const r = parent.getBoundingClientRect();
        this.field?.setPointer(e.clientX - r.left, e.clientY - r.top);
      };
      parent.addEventListener('pointermove', onPointer, { passive: true });
      this.cleanup.push(() => parent.removeEventListener('pointermove', onPointer));
    }
  }

  update(cfg: DecorConfig) {
    const prev = this.cfg;
    this.cfg = cfg;
    this.measure(false);
    const kinds = cfg.particles ? cfg.theme.particles.filter((k) => !cfg.disabled.includes(k)) : [];
    const pOpts = {
      kinds: kinds as ParticleKind[],
      palette: cfg.theme.palette,
      intensity: cfg.intensity,
      density: cfg.density,
      style: cfg.style,
      scale: this.scale(),
      edgesOnly: cfg.edgesOnly,
      maxFps: cfg.maxFps,
      piles: cfg.snowPiles,
      cursor: cfg.cursorPlay,
    };
    if (!this.field) {
      this.field = new ParticleField(this.canvas, pOpts);
      this.field.resize(this.w, this.h);
    } else this.field.setOptions(pOpts);

    // Page awareness: on real pages, map the content; on previews, use the marked mock blocks.
    if (cfg.respectContent && this.mode === 'page') {
      if (!this.content) this.content = new PageContent((el) => el.tagName.startsWith('PIXELMAGIC-'), () => this.redrawIfStill());
      this.field.setLayout(this.content.layout);
    } else if (cfg.respectContent) {
      this.field.setLayout(previewLayout(this.parent));
    } else {
      this.content?.destroy();
      this.content = null;
      this.field.setLayout(null);
    }

    const ornKey = (c: DecorConfig | null) => c && [c.theme.id, c.ornaments, c.disabled.join(), c.density.toFixed(2)].join('|');
    if (ornKey(prev) !== ornKey(cfg)) this.renderOrnaments();
    this.root.classList.toggle('pm-still', cfg.still);
    this.syncRunning();
  }

  /** Still frames (reduced motion, hidden tab) have no loop; redraw them when the page layout changes. */
  private redrawIfStill() {
    if (!this.field || !this.cfg) return;
    const hidden = document.hidden || !!document.fullscreenElement;
    if (this.cfg.still || hidden) this.field.still();
  }

  destroy() {
    this.field?.destroy();
    this.content?.destroy();
    this.ro?.disconnect();
    this.timers.forEach(clearInterval);
    this.cleanup.forEach((f) => f());
    this.host.remove();
  }

  // ─────────────────────────────────────────────────────────────

  private scale() {
    if (this.mode === 'page') return Math.max(0.75, Math.min(1.1, this.w / 1440));
    return Math.max(0.36, Math.min(1, this.w / 950));
  }

  private measure(rerender = true) {
    const w = this.mode === 'page' ? window.innerWidth : this.parent.clientWidth;
    const h = this.mode === 'page' ? window.innerHeight : this.parent.clientHeight;
    if (w === this.w && h === this.h) return;
    const widthChanged = w !== this.w;
    this.w = w;
    this.h = h;
    this.field?.resize(w, h);
    if (rerender && widthChanged && this.cfg) this.renderOrnaments();
    if (this.cfg?.still) this.field?.still();
  }

  private syncRunning() {
    if (!this.field || !this.cfg) return;
    const hidden = this.mode === 'page' ? document.hidden || !!document.fullscreenElement : !this.visible;
    this.host.style.visibility = this.mode === 'page' && document.fullscreenElement ? 'hidden' : 'visible';
    if (this.cfg.still || hidden) {
      this.field.stop();
      this.field.still();
    } else this.field.start();
  }

  private renderOrnaments() {
    const cfg = this.cfg!;
    this.layer.textContent = '';
    if (!cfg.ornaments) return;
    const items = cfg.theme.ornaments.filter((o) => !cfg.disabled.includes(o.kind));
    const sc = this.scale() * (0.85 + cfg.density * 0.3);
    const hasTop = items.some((o) => o.slot === 'top');
    const pad = Math.round(14 * this.scale());
    items.forEach((o, i) => {
      const art = ornamentArt(o.kind, Math.ceil(this.w / sc) + 20);
      const el = document.createElement('div');
      el.className = `orn ${o.slot.startsWith('top') ? 'top' : ''}`;
      el.dataset.slot = o.slot;
      el.append(svgNode(art.svg));
      const w = o.slot === 'top' ? this.w + 20 * sc : art.w * sc;
      const h = art.h * sc;
      const s = el.style;
      s.width = `${w}px`;
      s.height = `${h}px`;
      const topOffset = hasTop && o.slot !== 'top' && o.kind !== 'web' ? Math.round(22 * sc) : 0;
      const pos: Record<Slot, () => void> = {
        top: () => ((s.left = `${-10 * sc}px`), (s.top = '0')),
        'top-left': () => ((s.left = o.kind === 'web' ? '0' : `${pad}px`), (s.top = `${topOffset}px`)),
        'top-right': () => ((s.right = o.kind === 'web' ? '0' : `${pad}px`), (s.top = `${topOffset}px`)),
        'bottom-left': () => ((s.left = `${pad}px`), (s.bottom = '0')),
        'bottom-right': () => ((s.right = `${pad}px`), (s.bottom = '0')),
      };
      pos[o.slot]();
      if (o.kind === 'web' && o.slot === 'top-left') s.transform = 'scaleX(-1)';
      this.layer.appendChild(el);
      window.setTimeout(() => el.classList.add('on'), 80 + i * 140);
    });
    if (this.mode === 'page') window.setTimeout(() => this.checkObstruction(), 50);
  }

  /** Hide any ornament that would sit on top of links, buttons, inputs, media or text. */
  private checkObstruction() {
    if (this.mode !== 'page') return;
    for (const el of Array.from(this.layer.children) as HTMLElement[]) {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const top = el.dataset.slot === 'top';
      // Garlands are wide but shallow: sample densely across the width and down their
      // full drop (bulbs hang ~45px), or a site header's search box / links get covered.
      const cols = top ? Math.max(8, Math.floor(r.width / 40)) : 5;
      const rows = top ? Math.max(3, Math.ceil(r.height / 9)) : 4;
      let busy = false;
      for (let cx = 0; cx < cols && !busy; cx++) {
        for (let ry = 0; ry < rows && !busy; ry++) {
          const x = r.left + ((cx + 0.5) / cols) * r.width;
          const y = top ? r.top + 4 + ry * 9 : r.top + ((ry + 0.5) / rows) * r.height;
          busy = isBusyPoint(x, y);
        }
      }
      el.classList.toggle('blocked', busy);
    }
  }

  private fadeNear(x: number, y: number) {
    if (!this.cfg?.fadeNearCursor) return;
    for (const el of Array.from(this.layer.children) as HTMLElement[]) {
      const r = el.getBoundingClientRect();
      const dx = Math.max(r.left - x, 0, x - r.right);
      const dy = Math.max(r.top - y, 0, y - r.bottom);
      el.classList.toggle('near', Math.hypot(dx, dy) < 70);
    }
  }
}

function isBusyPoint(x: number, y: number): boolean {
  if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return false;
  const el = document.elementFromPoint(x, y);
  if (!el || el === document.documentElement || el === document.body) return false;
  if (el.closest(BUSY_SELECTOR)) return true;
  // Text under the point? caretPositionFromPoint is the standard (Firefox, Chrome 128+);
  // caretRangeFromPoint covers older Chromium.
  const doc = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  const node = doc.caretPositionFromPoint?.(x, y)?.offsetNode ?? doc.caretRangeFromPoint?.(x, y)?.startContainer;
  if (node && node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
    const rr = document.createRange();
    rr.selectNodeContents(node);
    for (const rect of Array.from(rr.getClientRects())) {
      if (x >= rect.left - 6 && x <= rect.right + 6 && y >= rect.top - 6 && y <= rect.bottom + 6) return true;
    }
  }
  return false;
}

function throttle<A extends unknown[]>(fn: (...a: A) => void, ms: number) {
  let t = 0;
  let pending: number | null = null;
  return (...a: A) => {
    const now = Date.now();
    if (now - t >= ms) {
      t = now;
      fn(...a);
    } else if (pending === null) {
      pending = window.setTimeout(() => {
        pending = null;
        t = Date.now();
        fn(...a);
      }, ms - (now - t));
    }
  };
}
