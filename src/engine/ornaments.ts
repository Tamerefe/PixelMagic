import type { OrnamentKind } from '../lib/types';

/**
 * Hand-drawn SVG ornaments. Each returns markup at a base size; the decorator
 * scales them. Animations use the `pm-*` classes defined in ORNAMENT_CSS.
 */

export interface OrnamentArt {
  w: number;
  h: number;
  svg: string;
}

const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%" aria-hidden="true" focusable="false">${body}</svg>`;

/** Turkish flag drawn on a 150×100 grid (official proportions). */
export const TR_FLAG = `<rect width="150" height="100" fill="#E30A17"/><circle cx="53.125" cy="50" r="25" fill="#fff"/><circle cx="59.375" cy="50" r="20" fill="#E30A17"/><polygon fill="#fff" points="72.917,50 95.529,57.347 81.554,38.112 81.554,61.888 95.529,42.653"/>`;

const BULBS = ['#FF5A5A', '#FFC247', '#4ADE9B', '#4FC3F7', '#FF8FB1'];

function lights(width: number): OrnamentArt {
  const h = 46;
  const seg = 170;
  const count = Math.ceil(width / seg);
  let wire = '';
  let bulbs = '';
  let i = 0;
  for (let s = 0; s < count; s++) {
    const x0 = s * seg;
    wire += `M${x0} 4 Q${x0 + seg / 2} 30 ${x0 + seg} 4 `;
    for (let k = 1; k <= 4; k++) {
      const t = k / 5;
      const x = x0 + seg * t;
      const y = 4 + 2 * (1 - t) * t * 26; // point on the quadratic
      const c = BULBS[i % BULBS.length];
      const rot = (t - 0.5) * -30;
      bulbs += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)})"><rect x="-2.6" y="0" width="5.2" height="5" rx="1.2" fill="#2E3A2E"/><path class="pm-twinkle" style="animation-delay:${((i * 0.37) % 2.4).toFixed(2)}s;color:${c}" d="M0 4 C5.5 6 6 14 0 18 C-6 14 -5.5 6 0 4Z" fill="${c}"/></g>`;
      i++;
    }
  }
  return { w: width, h, svg: svg(width, h, `<path d="${wire}" stroke="#2B3A2B" stroke-width="1.6" fill="none"/>${bulbs}`) };
}

function bunting(width: number): OrnamentArt {
  const h = 44;
  const seg = 200;
  const count = Math.ceil(width / seg);
  let wire = '';
  let flags = '';
  let i = 0;
  for (let s = 0; s < count; s++) {
    const x0 = s * seg;
    wire += `M${x0} 3 Q${x0 + seg / 2} 22 ${x0 + seg} 3 `;
    for (let k = 1; k <= 4; k++) {
      const t = k / 5;
      const x = x0 + seg * t;
      const y = 3 + 2 * (1 - t) * t * 19;
      flags += `<g transform="translate(${(x - 13).toFixed(1)} ${y.toFixed(1)})"><g class="pm-sway" style="animation-delay:${((i * 0.29) % 2).toFixed(2)}s"><svg width="26" height="17.3" viewBox="0 0 150 100">${TR_FLAG}</svg></g></g>`;
      i++;
    }
  }
  return { w: width, h, svg: svg(width, h, `<path d="${wire}" stroke="#F5F5F7" stroke-opacity=".75" stroke-width="1.2" fill="none"/>${flags}`) };
}

const STATIC: Record<Exclude<OrnamentKind, 'lights' | 'bunting'>, () => OrnamentArt> = {
  // Memorial ornaments: deliberately still (no pm-* animation classes).
  ribbon: () => {
    const a = 'M35 9 C19 9 15 27 26 43 L53 93';
    const b = 'M35 9 C51 9 55 27 44 43 L17 93';
    const edge = 'stroke="#E8E9EE" stroke-opacity=".55" stroke-width="12.5"';
    const body = 'stroke="#0E0F14" stroke-width="10"';
    return {
      w: 70,
      h: 100,
      svg: svg(
        70,
        100,
        `<g fill="none" stroke-linejoin="round"><path d="${a}" ${edge}/><path d="${a}" ${body}/><path d="${b}" ${edge}/><path d="${b}" ${body}/></g>`,
      ),
    };
  },
  halfmast: () => ({
    w: 110,
    h: 150,
    svg: svg(
      110,
      150,
      `<defs><linearGradient id="pmhm" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".14"/><stop offset=".5" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs>
       <rect x="10" y="8" width="4" height="142" rx="2" fill="#D9D9E0"/><circle cx="12" cy="7" r="4.5" fill="#B9BCC6"/>
       <svg x="14" y="76" width="84" height="56" viewBox="0 0 150 100">${TR_FLAG}</svg>
       <rect x="14" y="76" width="84" height="56" fill="url(#pmhm)"/>`,
    ),
  }),
  flag: () => ({
    w: 110,
    h: 140,
    svg: svg(
      110,
      140,
      `<rect x="10" y="8" width="4" height="132" rx="2" fill="#D9D9E0"/><circle cx="12" cy="7" r="4.5" fill="#FFC247"/>
       <g class="pm-wave" style="transform-origin:14px 12px"><svg x="14" y="12" width="90" height="60" viewBox="0 0 150 100">${TR_FLAG}</svg>
       <path d="M14 12 h90 v60 h-90z" fill="url(#pmfs)"/></g>
       <defs><linearGradient id="pmfs" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".12"/><stop offset=".35" stop-color="#fff" stop-opacity=".12"/><stop offset=".65" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></linearGradient></defs>`,
    ),
  }),
  tree: () => ({
    w: 96,
    h: 124,
    svg: svg(
      96,
      124,
      `<rect x="42" y="102" width="12" height="16" rx="2" fill="#6B4226"/>
       <path d="M48 14 L80 58 H64 L88 92 H66 L92 106 H4 L30 92 H8 L32 58 H16 Z" fill="#1E8A55"/>
       <path d="M48 14 L80 58 H64 L88 92 H66 L92 106 H48 Z" fill="#17704A"/>
       <path d="M22 70 Q48 84 74 66" stroke="#FFC247" stroke-width="1.6" fill="none" opacity=".8"/>
       <path d="M16 96 Q50 108 82 90" stroke="#FFC247" stroke-width="1.6" fill="none" opacity=".8"/>
       <circle class="pm-twinkle" style="animation-delay:.2s" cx="36" cy="60" r="4" fill="#FF5A5A"/>
       <circle class="pm-twinkle" style="animation-delay:.9s" cx="58" cy="74" r="4" fill="#4FC3F7"/>
       <circle class="pm-twinkle" style="animation-delay:1.4s" cx="30" cy="96" r="4.2" fill="#FFC247"/>
       <circle class="pm-twinkle" style="animation-delay:.6s" cx="66" cy="99" r="4.2" fill="#FF8FB1"/>
       <circle class="pm-twinkle" style="animation-delay:1.8s" cx="48" cy="44" r="3.4" fill="#FFF"/>
       <path class="pm-glow" d="M48 0 L51.5 9 L61 9.5 L53.5 15 L56 24 L48 19 L40 24 L42.5 15 L35 9.5 L44.5 9 Z" fill="#FFC247"/>`,
    ),
  }),
  gifts: () => ({
    w: 112,
    h: 72,
    svg: svg(
      112,
      72,
      `<rect x="6" y="26" width="52" height="44" rx="4" fill="#E2434B"/><rect x="28" y="26" width="8" height="44" fill="#FFC247"/><rect x="2" y="18" width="60" height="12" rx="3" fill="#F25560"/><rect x="28" y="18" width="8" height="12" fill="#FFD57F"/>
       <path d="M32 18 C22 4 10 10 18 18 Z M32 18 C42 4 54 10 46 18 Z" fill="#FFC247"/>
       <rect x="66" y="40" width="40" height="30" rx="4" fill="#2FB67A"/><rect x="82" y="40" width="7" height="30" fill="#F5F5F7"/><rect x="63" y="34" width="46" height="9" rx="3" fill="#3CCB8A"/><rect x="82" y="34" width="7" height="9" fill="#FFF"/>
       <path d="M85.5 34 C78 24 70 28 75 34 Z M85.5 34 C93 24 101 28 96 34 Z" fill="#F5F5F7"/>`,
    ),
  }),
  pumpkins: () => ({
    w: 124,
    h: 74,
    svg: svg(
      124,
      74,
      `<g><ellipse cx="40" cy="46" rx="36" ry="27" fill="#F2801F"/><ellipse cx="40" cy="46" rx="18" ry="27" fill="#FF963D"/><ellipse cx="40" cy="46" rx="6" ry="26" fill="#F2801F" opacity=".6"/>
       <path d="M36 21 Q38 10 46 8" stroke="#3D6B2F" stroke-width="5" stroke-linecap="round" fill="none"/>
       <g class="pm-flicker" fill="#FFE08A"><path d="M24 40 L32 34 L34 44 Z"/><path d="M56 40 L48 34 L46 44 Z"/><path d="M22 54 Q40 66 58 54 L52 54 L49 59 L45 54 L35 54 L31 59 L28 54 Z"/></g></g>
       <g><ellipse cx="96" cy="56" rx="24" ry="17" fill="#E06A12"/><ellipse cx="96" cy="56" rx="11" ry="17" fill="#F2801F"/>
       <path d="M94 40 Q95 32 101 30" stroke="#3D6B2F" stroke-width="4" stroke-linecap="round" fill="none"/>
       <g class="pm-flicker" style="animation-delay:.5s" fill="#FFE08A"><circle cx="88" cy="53" r="3"/><circle cx="104" cy="53" r="3"/><path d="M88 62 Q96 68 104 62 Z"/></g></g>`,
    ),
  }),
  web: () => {
    let lines = '';
    const cx = 120;
    const cy = 0;
    const angles = [90, 112, 135, 157, 180];
    for (const a of angles) {
      const r = (a * Math.PI) / 180;
      lines += `M${cx} ${cy} L${(cx + Math.cos(r) * 125).toFixed(1)} ${(cy + Math.sin(r) * 125).toFixed(1)} `;
    }
    let rings = '';
    for (const R of [26, 50, 74, 98]) {
      const pts = angles.map((a) => {
        const r = (a * Math.PI) / 180;
        return [cx + Math.cos(r) * R, cy + Math.sin(r) * R];
      });
      rings += `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)} `;
      for (let i = 1; i < pts.length; i++) {
        const [px, py] = pts[i - 1];
        const [qx, qy] = pts[i];
        const mx = (px + qx) / 2 + (cx - (px + qx) / 2) * 0.12;
        const my = (py + qy) / 2 + (cy - (py + qy) / 2) * 0.12;
        rings += `Q${mx.toFixed(1)} ${my.toFixed(1)} ${qx.toFixed(1)} ${qy.toFixed(1)} `;
      }
    }
    return {
      w: 124,
      h: 130,
      svg: svg(
        124,
        130,
        `<path d="${lines}${rings}" stroke="#E8E6F0" stroke-opacity=".55" stroke-width="1" fill="none"/>
         <g class="pm-bob"><path d="M66 0 V78" stroke="#E8E6F0" stroke-opacity=".5" stroke-width=".8"/><ellipse cx="66" cy="86" rx="6" ry="7.5" fill="#1A1020"/><circle cx="66" cy="77" r="4" fill="#1A1020"/>
         <path d="M60 82 l-8 -5 M60 86 l-9 0 M60 90 l-8 5 M72 82 l8 -5 M72 86 l9 0 M72 90 l8 5" stroke="#1A1020" stroke-width="1.4" stroke-linecap="round"/><circle cx="64.5" cy="76.5" r=".9" fill="#FF963D"/><circle cx="67.5" cy="76.5" r=".9" fill="#FF963D"/></g>`,
      ),
    };
  },
  hearts: () => ({
    w: 120,
    h: 132,
    svg: svg(
      120,
      132,
      [
        [18, 70, '#FF5D8F', 0],
        [46, 104, '#FF8FB1', 0.6],
        [74, 58, '#E8336B', 1.1],
        [100, 88, '#FFC2D4', 0.3],
      ]
        .map(
          ([x, len, c, d]) =>
            `<g class="pm-sway" style="transform-origin:${x}px 0;animation-delay:${d}s"><path d="M${x} 0 V${len}" stroke="#FFC2D4" stroke-opacity=".6" stroke-width="1"/><path transform="translate(${x} ${Number(len) + 10})" d="M0 10 C-14 1 -9 -11 0 -4 C9 -11 14 1 0 10Z" fill="${c}"/></g>`,
        )
        .join(''),
    ),
  }),
  eggs: () => ({
    w: 112,
    h: 84,
    svg: svg(
      112,
      84,
      `<ellipse cx="34" cy="34" rx="15" ry="20" fill="#FFC6E0"/><path d="M20 30 Q34 24 48 30" stroke="#FF8FB1" stroke-width="3" fill="none"/><path d="M20 40 Q34 34 48 40" stroke="#B9A7FF" stroke-width="2.4" fill="none"/>
       <ellipse cx="58" cy="28" rx="15" ry="20" fill="#C9F0D2"/><circle cx="52" cy="22" r="2.6" fill="#2FB67A"/><circle cx="62" cy="30" r="2.6" fill="#FFC247"/><circle cx="56" cy="38" r="2.6" fill="#4FC3F7"/>
       <ellipse cx="80" cy="36" rx="14" ry="18" fill="#FFF1A8"/><path d="M68 34 l6 -5 l6 5 l6 -5 l6 5" stroke="#FF963D" stroke-width="2.2" fill="none"/>
       <path d="M8 44 H104 L94 80 H18 Z" fill="#B07A45"/><path d="M8 44 H104 L102 51 H10 Z" fill="#C8925A"/>
       <path d="M14 58 H98 M16 66 H96 M17 73 H95" stroke="#8E5F33" stroke-width="1.6"/>
       <path d="M10 46 Q56 -6 102 46" stroke="#8E5F33" stroke-width="4" fill="none" opacity=".9"/>`,
    ),
  }),
  tulips: () => {
    const tulip = (x: number, top: number, c: string, dark: string, d: number) =>
      `<g class="pm-sway" style="transform-origin:${x}px 112px;animation-delay:${d}s"><path d="M${x} 112 Q${x - 2} ${top + 30} ${x} ${top + 14}" stroke="#3FA35B" stroke-width="3" fill="none"/>
       <path d="M${x - 11} ${top} Q${x - 13} ${top + 18} ${x} ${top + 20} Q${x + 13} ${top + 18} ${x + 11} ${top} L${x + 5} ${top + 7} L${x} ${top - 2} L${x - 5} ${top + 7} Z" fill="${c}"/>
       <path d="M${x} ${top - 2} L${x + 5} ${top + 7} L${x + 11} ${top} Q${x + 13} ${top + 18} ${x} ${top + 20} Z" fill="${dark}" opacity=".55"/></g>`;
    return {
      w: 100,
      h: 114,
      svg: svg(
        100,
        114,
        `${tulip(28, 34, '#FF5A6E', '#C9304A', 0)}${tulip(52, 18, '#FFC247', '#E0A12A', 0.7)}${tulip(76, 40, '#FF8FB1', '#E0608A', 1.3)}
         <path d="M20 112 Q14 84 30 72 Q30 96 34 112 Z" fill="#2E8C4C"/><path d="M84 112 Q90 86 74 76 Q74 98 68 112 Z" fill="#2E8C4C"/>`,
      ),
    };
  },
  balloons: () => ({
    w: 104,
    h: 156,
    svg: svg(
      104,
      156,
      [
        [30, 44, '#FF5D8F', 0],
        [56, 30, '#FFC247', 0.8],
        [80, 52, '#7CC6FF', 1.5],
      ]
        .map(
          ([x, y, c, d]) =>
            `<g class="pm-bob" style="animation-delay:${d}s"><path d="M${x} ${Number(y) + 26} Q${Number(x) + 6} ${Number(y) + 70} 56 150" stroke="#F5F5F7" stroke-opacity=".55" stroke-width="1" fill="none"/>
             <ellipse cx="${x}" cy="${y}" rx="18" ry="22" fill="${c}"/><path d="M${Number(x) - 3} ${Number(y) + 22} h6 l-3 5z" fill="${c}"/>
             <ellipse cx="${Number(x) - 7}" cy="${Number(y) - 8}" rx="4" ry="7" fill="#fff" opacity=".35" transform="rotate(-25 ${Number(x) - 7} ${Number(y) - 8})"/></g>`,
        )
        .join(''),
    ),
  }),
  sun: () => {
    let rays = '';
    for (let i = 0; i < 12; i++) rays += `<rect x="-2.5" y="-50" width="5" height="14" rx="2.5" fill="#FFC247" transform="rotate(${i * 30})"/>`;
    return {
      w: 112,
      h: 112,
      svg: svg(
        112,
        112,
        `<defs><radialGradient id="pmsun"><stop offset="0" stop-color="#FFE9A8"/><stop offset="1" stop-color="#FFB13D"/></radialGradient></defs>
         <g transform="translate(56 56)"><g class="pm-spin">${rays}</g><circle r="28" fill="url(#pmsun)"/><circle r="34" fill="#FFC247" opacity=".18"/></g>`,
      ),
    };
  },
  kite: () => ({
    w: 104,
    h: 148,
    svg: svg(
      104,
      148,
      `<g class="pm-sway" style="transform-origin:52px 0">
       <path d="M52 6 L84 44 L52 92 L20 44 Z" fill="#E30A17"/><path d="M52 6 L84 44 L52 44 Z" fill="#FF4655"/><path d="M52 44 L20 44 L52 92 Z" fill="#B80813"/>
       <path d="M52 6 V92 M20 44 H84" stroke="#FFFFFF" stroke-opacity=".7" stroke-width="1.4"/>
       <circle cx="48" cy="44" r="7" fill="#fff"/><circle cx="50" cy="44" r="5.6" fill="#E30A17"/><path d="M55 44 l5 1.6 l-3.1 -4.2 v5.2 l3.1 -4.2z" fill="#fff"/>
       <path d="M52 92 Q40 106 54 116 Q68 126 52 140" stroke="#F5F5F7" stroke-opacity=".7" stroke-width="1.2" fill="none"/>
       <path d="M46 104 l6 3 l-6 3z M58 104 l-6 3 l6 3z" fill="#FFC247"/><path d="M50 124 l6 3 l-6 3z M62 124 l-6 3 l6 3z" fill="#4FC3F7"/></g>`,
    ),
  }),
  lanterns: () => {
    const lantern = (x: number, len: number, c: string, d: number) =>
      `<g class="pm-sway" style="transform-origin:${x}px 0;animation-delay:${d}s"><path d="M${x} 0 V${len}" stroke="#FFD57F" stroke-opacity=".7" stroke-width="1"/>
       <g transform="translate(${x} ${len})"><path d="M-4 0 h8 l2 6 h-12z" fill="#C8962E"/>
       <path d="M-12 6 h24 l4 10 q0 18 -6 26 h-20 q-6 -8 -6 -26z" fill="#C8962E"/>
       <path class="pm-glow" d="M-9 10 h18 l3 7 q0 15 -5 21 h-14 q-5 -6 -5 -21z" fill="${c}"/>
       <path d="M0 10 V38 M-6 11 Q-8 24 -5 38 M6 11 Q8 24 5 38" stroke="#C8962E" stroke-width="1.3" fill="none"/>
       <path d="M-8 42 h16 l-3 5 h-10z" fill="#C8962E"/><path d="M0 47 v8" stroke="#FFC247" stroke-width="1.5"/><circle cx="0" cy="57" r="2.4" fill="#FFC247"/></g></g>`;
    return {
      w: 132,
      h: 150,
      svg: svg(132, 150, `${lantern(26, 30, '#FFE08A', 0)}${lantern(66, 74, '#FFC247', 0.8)}${lantern(106, 18, '#FFB13D', 1.4)}`),
    };
  },
};

/** Turns our own static SVG markup into a DOM node without innerHTML. */
export function svgNode(markup: string): Element {
  const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
  return document.importNode(doc.documentElement, true);
}

export function ornamentArt(kind: OrnamentKind, width = 1200): OrnamentArt {
  if (kind === 'lights') return lights(width);
  if (kind === 'bunting') return bunting(width);
  return STATIC[kind]();
}

export const ORNAMENT_CSS = `
.pm-twinkle{animation:pm-twinkle 2.4s ease-in-out infinite;filter:drop-shadow(0 0 4px currentColor)}
.pm-glow{filter:drop-shadow(0 0 6px rgba(255,194,71,.85))}
.pm-flicker{animation:pm-flicker 1.8s ease-in-out infinite;filter:drop-shadow(0 0 4px #FFC247)}
.pm-sway{animation:pm-sway 3.2s ease-in-out infinite;transform-box:view-box}
.pm-bob{animation:pm-bob 3.6s ease-in-out infinite}
.pm-wave{animation:pm-wave 2.6s ease-in-out infinite;transform-box:view-box}
.pm-spin{animation:pm-spin 40s linear infinite}
@keyframes pm-twinkle{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes pm-flicker{0%,100%{opacity:1}40%{opacity:.75}60%{opacity:.92}}
@keyframes pm-sway{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
@keyframes pm-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes pm-wave{0%,100%{transform:skewY(0deg) scaleX(1)}50%{transform:skewY(2.5deg) scaleX(.97)}}
@keyframes pm-spin{to{transform:rotate(360deg)}}
.pm-still *{animation:none!important}
`;
