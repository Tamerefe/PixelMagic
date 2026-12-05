/**
 * Page awareness: where the content is, so decorations can stay in the empty
 * space around it, and which surfaces (videos, big images) snow can settle on.
 *
 * Kept cheap on busy sites: one full scan at start, then only the subtrees
 * that MutationObserver reports as added. An IntersectionObserver keeps the
 * set of on-screen elements, and boxes are only measured for those.
 */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A surface snow can settle on: its top edge, tracked by element identity. */
export interface Surface extends Box {
  key: object;
}

export interface PageLayout {
  /** Areas with content: particles are not drawn here. */
  masks: Box[];
  /** Top edges where snow piles up. */
  surfaces: Surface[];
}

export type LayoutSource = () => PageLayout;

const MEDIA = 'img, video, iframe, canvas, picture, svg, input, textarea, select, button, [role="img"], [role="button"], [contenteditable="true"]';
const SURFACE_TAGS = new Set(['VIDEO', 'IMG', 'IFRAME', 'CANVAS', 'PICTURE']);
// Separate budgets: a long, text-heavy page must never crowd out its videos and images.
const MAX_TEXT = 8000;
const MAX_MEDIA = 2000;
const MAX_MASKS = 1500;
const MAX_SURFACES = 10;

/** Content tracking for a real web page (content script). */
export class PageContent {
  private tracked = new Set<Element>();
  private textCount = 0;
  private media = new Set<Element>();
  private mediaCount = 0;
  private visible = new Set<Element>();
  private textOf = new Map<Element, Text[]>();
  private io: IntersectionObserver;
  private mo: MutationObserver;
  private cache: PageLayout = { masks: [], surfaces: [] };
  private dirty = true;
  private lastMeasure = 0;
  private onScroll = () => this.markDirty();
  private pendingAdds: Node[] = [];
  private flushTimer = 0;
  /** True once the IntersectionObserver has reported; until then every tracked element is measured. */
  private ioReady = false;
  private changeTimer = 0;

  /**
   * @param ignore elements to leave out (our own layers)
   * @param onChange called (at most every 150ms) when the layout may have changed —
   *        used to redraw still frames, which have no animation loop to pick changes up.
   */
  constructor(private ignore: (el: Element) => boolean, private onChange?: () => void) {
    this.io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) this.visible.add(e.target);
          else this.visible.delete(e.target);
        }
        this.ioReady = true;
        this.markDirty();
      },
      { rootMargin: '150px' },
    );
    this.mo = new MutationObserver((records) => {
      for (const r of records) for (const n of Array.from(r.addedNodes)) if (n.nodeType === Node.ELEMENT_NODE || n.nodeValue?.trim()) this.pendingAdds.push(n);
      if (!this.pendingAdds.length) return;
      // Coalesced: the flush (at most every 400ms) marks the layout dirty if anything was added.
      if (!this.flushTimer) this.flushTimer = window.setTimeout(() => this.flush(), 400);
    });
    this.scan(document.body ?? document.documentElement);
    this.mo.observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener('scroll', this.onScroll, { passive: true, capture: true });
    window.addEventListener('resize', this.onScroll, { passive: true });
  }

  private markDirty() {
    this.dirty = true;
    if (this.onChange && !this.changeTimer) {
      this.changeTimer = window.setTimeout(() => {
        this.changeTimer = 0;
        this.onChange?.();
      }, 150);
    }
  }

  destroy() {
    this.io.disconnect();
    this.mo.disconnect();
    clearTimeout(this.flushTimer);
    clearTimeout(this.changeTimer);
    window.removeEventListener('scroll', this.onScroll, { capture: true } as EventListenerOptions);
    window.removeEventListener('resize', this.onScroll);
  }

  private flush() {
    this.flushTimer = 0;
    const adds = this.pendingAdds.splice(0);
    for (const n of adds) if (n.isConnected) this.scan(n);
    // Newly added content (e.g. a video player built by script) must reach the next frame.
    if (adds.length) this.markDirty();
  }

  /** Finds media/controls first, then text-bearing elements, inside `root` (and open shadow roots). */
  private scan(root: Node) {
    const track = (el: Element | null, media: boolean) => {
      if (!el || this.tracked.has(el) || this.ignore(el)) return;
      if (media ? this.mediaCount >= MAX_MEDIA : this.textCount >= MAX_TEXT) return;
      if (media) {
        this.mediaCount++;
        this.media.add(el);
      } else this.textCount++;
      this.tracked.add(el);
      this.io.observe(el);
    };
    const noteText = (t: Text) => {
      const parent = t.parentElement;
      if (!parent || parent.closest('script, style, noscript, template')) return;
      track(parent, false);
      const list = this.textOf.get(parent);
      if (list) list.push(t);
      else this.textOf.set(parent, [t]);
    };
    const scanTree = (r: Node) => {
      if (r.nodeType === Node.TEXT_NODE) {
        if (r.nodeValue?.trim()) noteText(r as Text);
        return;
      }
      if (!(r instanceof Element || r instanceof DocumentFragment)) return;
      // Media and controls first.
      if (r instanceof Element && r.matches(MEDIA)) track(r, true);
      r.querySelectorAll(MEDIA).forEach((el) => track(el, true));
      if (this.textCount < MAX_TEXT) {
        const walker = document.createTreeWalker(r, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeValue && n.nodeValue.trim().length > 0 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
        for (let n = walker.nextNode(); n && this.textCount < MAX_TEXT; n = walker.nextNode()) noteText(n as Text);
      }
      // Open shadow roots (e.g. Reddit's web components) are separate trees.
      r.querySelectorAll('*').forEach((el) => {
        if (el.shadowRoot) scanTree(el.shadowRoot);
      });
    };
    scanTree(root);
  }

  /** Boxes in viewport coordinates. Re-measured after scrolls/changes, otherwise every 300ms. */
  layout = (): PageLayout => {
    const now = performance.now();
    if (!this.dirty && now - this.lastMeasure < 300) return this.cache;
    this.dirty = false;
    this.lastMeasure = now;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const masks: Box[] = [];
    const surfaces: Surface[] = [];
    const pool = this.ioReady ? this.visible : this.tracked;
    const ordered = [...pool].sort((a, b) => Number(this.media.has(b)) - Number(this.media.has(a)));
    for (const el of ordered) {
      if (!el.isConnected) {
        if (!this.visible.has(el) && !this.tracked.has(el)) continue;
        this.visible.delete(el);
        this.tracked.delete(el);
        if (this.textOf.delete(el)) this.textCount--;
        if (this.media.delete(el)) this.mediaCount--;
        this.io.unobserve(el);
        continue;
      }
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
      const big = r.width * r.height > vw * vh * 0.25;
      const texts = this.textOf.get(el);
      if (big && texts) {
        // A huge wrapper with loose text: mask the text lines, not the whole wrapper.
        for (const t of texts.slice(0, 30)) {
          if (!t.isConnected) continue;
          const range = document.createRange();
          range.selectNodeContents(t);
          for (const lr of Array.from(range.getClientRects()).slice(0, 12)) if (lr.width > 1) masks.push(pad(lr, 3));
        }
      } else if (!(big && SURFACE_TAGS.has(el.tagName) && r.width >= vw * 0.98 && r.height >= vh * 0.98)) {
        // (A full-viewport background image/video is a backdrop, not content.)
        masks.push(pad(r, 3));
      }
      if (SURFACE_TAGS.has(el.tagName) && r.width >= 160 && r.height >= 90 && r.top > 12 && r.top < vh - 40 && !(r.width >= vw * 0.98 && r.height >= vh * 0.9)) {
        surfaces.push({ key: el, x: r.left, y: r.top, w: r.width, h: r.height });
      }
      if (masks.length >= MAX_MASKS) break;
    }
    surfaces.sort((a, b) => b.w * b.h - a.w * a.h);
    this.cache = { masks, surfaces: surfaces.slice(0, MAX_SURFACES) };
    return this.cache;
  };
}

/** Content tracking for the in-app mock pages: elements marked data-pm-content / data-pm-surface. */
export function previewLayout(parent: HTMLElement): LayoutSource {
  let cache: PageLayout = { masks: [], surfaces: [] };
  let last = 0;
  return () => {
    const now = performance.now();
    if (now - last < 300) return cache;
    last = now;
    const base = parent.getBoundingClientRect();
    const rel = (r: DOMRect): Box => ({ x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height });
    cache = {
      masks: Array.from(parent.querySelectorAll('[data-pm-content]')).map((el) => pad(rel(el.getBoundingClientRect()), 1)),
      surfaces: Array.from(parent.querySelectorAll('[data-pm-surface]')).map((el) => ({ key: el, ...rel(el.getBoundingClientRect()) })),
    };
    return cache;
  };
}

function pad(r: Box | DOMRect, p: number): Box {
  const x = 'x' in r ? r.x : 0;
  const y = 'y' in r ? r.y : 0;
  const w = 'w' in r ? r.w : (r as DOMRect).width;
  const h = 'h' in r ? r.h : (r as DOMRect).height;
  return { x: x - p, y: y - p, w: w + p * 2, h: h + p * 2 };
}
