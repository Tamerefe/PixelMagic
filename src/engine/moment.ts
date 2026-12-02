import { ParticleField } from './particles';

/**
 * The New Year's Eve moment: a short countdown that ends in a burst of
 * fireworks and a greeting. Like every PixelMagic layer it sits in a closed
 * shadow root and lets every click through to the page.
 */

const CSS = `
:host{all:initial}
.root{position:fixed;inset:0;pointer-events:none;overflow:hidden;font-family:"Outfit Variable",Outfit,"Inter Variable",Inter,system-ui,sans-serif}
canvas{position:absolute;inset:0}
.veil{position:absolute;inset:0;background:radial-gradient(60% 50% at 50% 45%,rgba(17,19,27,.55),transparent 75%);opacity:0;transition:opacity .6s ease}
.on .veil{opacity:1}
.stage{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);text-align:center;color:#F5F5F7}
.num{font-size:min(22vw,180px);font-weight:700;line-height:1;letter-spacing:-.04em;background:linear-gradient(135deg,#FFD57F,#FFC247 45%,#FF963D);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 10px 40px rgba(255,160,60,.55));animation:pop .9s cubic-bezier(.2,.9,.3,1.2) both}
.hello{font-size:min(9vw,76px);font-weight:700;letter-spacing:-.03em;filter:drop-shadow(0 8px 30px rgba(0,0,0,.45));animation:rise 1s cubic-bezier(.2,.8,.2,1) both}
.hello b{background:linear-gradient(135deg,#FFD57F,#FF963D);-webkit-background-clip:text;background-clip:text;color:transparent}
.sub{margin-top:10px;font-size:15px;font-weight:500;letter-spacing:.12em;text-transform:uppercase;color:rgba(245,245,247,.75);animation:rise 1s .2s both}
.out{transition:opacity 1.2s ease;opacity:0!important}
@keyframes pop{0%{opacity:0;transform:scale(1.6)}35%{opacity:1}100%{opacity:1;transform:scale(1)}}
@keyframes rise{from{opacity:0;transform:translateY(18px) scale(.96)}to{opacity:1;transform:none}}
`;

export interface MomentOptions {
  /** The moment the year turns (local time). */
  target: Date;
  lang: 'en' | 'tr';
  reducedMotion?: boolean;
  happyText: string;
  /** Year shown in the greeting; defaults to the target's year (previews pass the coming year). */
  year?: number;
  /** Called once everything has faded out. */
  onDone?: () => void;
}

export function playNewYearMoment({ target, lang, reducedMotion, happyText, year = target.getFullYear(), onDone }: MomentOptions): () => void {
  const host = document.createElement('pixelmagic-moment');
  host.setAttribute('aria-hidden', 'true');
  Object.assign(host.style, { position: 'fixed', inset: '0', zIndex: '2147483647', pointerEvents: 'none', display: 'block' });
  const shadow = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = CSS;
  const root = el('div', 'root');
  root.lang = lang;
  const canvas = document.createElement('canvas');
  const stage = el('div', 'stage');
  root.append(el('div', 'veil'), canvas, stage);
  shadow.append(style, root);
  (document.body ?? document.documentElement).appendChild(host);
  requestAnimationFrame(() => root.classList.add('on'));

  const timers: number[] = [];
  let field: ParticleField | null = null;
  let finished = false;

  const finish = () => {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    field?.destroy();
    host.remove();
    onDone?.();
  };

  const celebrate = () => {
    const hello = el('div', 'hello', `${happyText} `);
    hello.append(el('b', '', String(year)));
    stage.replaceChildren(hello, el('div', 'sub', `${lang === 'tr' ? 'PixelMagic ile' : 'from PixelMagic'} ✦`));
    if (!reducedMotion) {
      field = new ParticleField(canvas, {
        kinds: ['firework', 'confetti'],
        palette: ['#FFC247', '#FF963D', '#FF5DA2', '#7CC6FF', '#4ADE9B', '#FFFFFF'],
        intensity: 0.85,
        density: 1,
        style: 'lively',
        scale: Math.max(0.8, Math.min(1.2, window.innerWidth / 1440)),
        edgesOnly: false,
        maxFps: 60,
      });
      field.resize(window.innerWidth, window.innerHeight);
      field.start();
    }
    timers.push(window.setTimeout(() => root.classList.add('out'), 8000));
    timers.push(window.setTimeout(finish, 9300));
  };

  // Tick on wall-clock seconds so every tab shows the same number at the same time.
  const tick = () => {
    const left = Math.ceil((target.getTime() - Date.now()) / 1000);
    if (left <= 0) return celebrate();
    stage.replaceChildren(el('div', 'num', String(left)));
    const msToNext = target.getTime() - Date.now() - (left - 1) * 1000;
    timers.push(window.setTimeout(tick, Math.max(30, msToNext)));
  };
  tick();

  return finish;
}

function el(tag: string, className: string, text?: string) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Local midnight of the coming January 1st. */
export function nextNewYear(now = new Date()) {
  return new Date(now.getFullYear() + 1, 0, 1);
}
