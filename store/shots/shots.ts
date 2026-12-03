// Composes store screenshots from the real extension pages (served by the dev server).
// /store/shots/?scene=<hero|gallery|customize|days|safety|tile|marquee>&lang=<en|tr>
import { Decorator } from '../../src/engine/decorator';
import { buildConfig } from '../../src/engine/config';
import { THEME_BY_ID } from '../../src/data/themes';
import { DEFAULT_SETTINGS } from '../../src/lib/defaults';
import logoUrl from '../../src/brand/pixelmagic-logo.svg?url';

const q = new URLSearchParams(location.search);
const scene = q.get('scene') ?? 'hero';
const lang = (q.get('lang') === 'tr' ? 'tr' : 'en') as 'en' | 'tr';

type Copy = { eyebrow: string; title: string; sub: string; points?: string[] };
const COPY: Record<string, Record<'en' | 'tr', Copy>> = {
  hero: {
    en: { eyebrow: 'PixelMagic', title: 'Make every day <em>special</em>', sub: 'Beautiful decorations for the websites you love — automatically, on the right day.', points: ['Snow at Christmas, fireworks at New Year', 'Works on almost every website', 'Never covers what you’re reading'] },
    tr: { eyebrow: 'PixelMagic', title: 'Her günü <em>özel</em> kıl', sub: 'Sevdiğin web siteleri için zarif süslemeler — kendiliğinden, doğru günde.', points: ['Noel’de kar, Yılbaşında havai fişek', 'Neredeyse her web sitesinde çalışır', 'Okuduğun hiçbir şeyi kapatmaz'] },
  },
  gallery: {
    en: { eyebrow: 'Theme gallery', title: '23 themes for the <em>days that matter</em>', sub: 'Seasons, holidays, celebrations and national days — each one goes live on its own.' },
    tr: { eyebrow: 'Tema galerisi', title: 'Önemli günler için <em>23 tema</em>', sub: 'Mevsimler, bayramlar, kutlamalar ve milli günler — her biri kendi gününde kendiliğinden yayına girer.' },
  },
  customize: {
    en: { eyebrow: 'Customize', title: 'Make it yours, <em>see it live</em>', sub: 'Pick effects, motion and density — and preview every change before you apply it.' },
    tr: { eyebrow: 'Özelleştir', title: 'Senin tarzın, <em>canlı önizleme</em>', sub: 'Efektleri, hareketi ve yoğunluğu seç — her değişikliği uygulamadan önce önizle.' },
  },
  days: {
    en: { eyebrow: 'Special days', title: 'Every holiday — <em>and your own</em>', sub: 'Bayrams, Kandil nights, national days, Mother’s Day… plus birthdays and anniversaries you add.' },
    tr: { eyebrow: 'Özel günler', title: 'Bayramlar, kandiller — <em>ve senin günlerin</em>', sub: 'Milli günler, Anneler Günü, Yılbaşı… ve eklediğin doğum günleri, yıl dönümleri.' },
  },
  safety: {
    en: { eyebrow: 'Built to stay out of the way', title: 'Festive, <em>never in your way</em>', sub: 'Decorations can’t be clicked and hide themselves around links, buttons, forms and text.', points: ['Alt+Shift+D to toggle, snooze for an hour', 'Pauses in fullscreen video', 'No tracking, no data collection'] },
    tr: { eyebrow: 'Yoluna çıkmamak için tasarlandı', title: 'Şenlikli, <em>ama asla engel değil</em>', sub: 'Süslemelere tıklanamaz; bağlantı, düğme, form ve metnin çevresinde kendiliğinden gizlenir.', points: ['Alt+Shift+D ile aç/kapat, bir saat ertele', 'Tam ekran videoda durur', 'Takip yok, veri toplama yok'] },
  },
  tile: { en: { eyebrow: '', title: '', sub: 'Make Every Day Special' }, tr: { eyebrow: '', title: '', sub: 'Her Günü Özel Kıl' } },
  marquee: { en: { eyebrow: '', title: '', sub: 'Make Every Day Special' }, tr: { eyebrow: '', title: '', sub: 'Her Günü Özel Kıl' } },
};

// Every frame reads the same settings (same origin), so set language and theme first.
const pinned = scene === 'safety' ? 'republic-day' : null;
localStorage.setItem('pixelmagic.settings', JSON.stringify({ ...DEFAULT_SETTINGS, language: lang, pinnedThemeId: pinned, density: 78 }));

document.documentElement.lang = lang;
const root = document.getElementById('root')!;
const c = COPY[scene][lang];
const html = (s: string) => document.createRange().createContextualFragment(s);
let pending = 0;

function frame(src: string, url: string, box: { x: number; y: number; w: number; h: number }, pageWidth: number) {
  const scale = box.w / pageWidth;
  const vh = box.h - 34;
  const el = document.createElement('div');
  el.className = 'frame';
  Object.assign(el.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
  el.append(html(`<div class="bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><span>${url}</span></div>`));
  const vp = document.createElement('div');
  vp.className = 'viewport';
  vp.style.height = `${vh}px`;
  const iframe = document.createElement('iframe');
  Object.assign(iframe.style, { width: `${pageWidth}px`, height: `${vh / scale}px`, transform: `scale(${scale})` });
  iframe.src = src;
  pending++;
  iframe.onload = () => pending--;
  vp.append(iframe);
  el.append(vp);
  return el;
}

function popup(x: number, y: number, scale: number, site = 'blog.example.com') {
  const el = document.createElement('div');
  el.className = 'popup';
  el.style.zIndex = '10';
  Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${380 * scale}px`, height: `${572 * scale}px` });
  const iframe = document.createElement('iframe');
  Object.assign(iframe.style, { width: '380px', height: '572px', transform: `scale(${scale})`, transformOrigin: '0 0' });
  iframe.src = `/popup.html?url=${encodeURIComponent(`https://${site}/`)}`;
  pending++;
  iframe.onload = () => pending--;
  el.append(iframe);
  return el;
}

function copySide() {
  const pts = c.points ? `<ul class="points">${c.points.map((p) => `<li>${p}</li>`).join('')}</ul>` : '';
  // The brand name keeps English casing even in Turkish (no "PİXELMAGİC").
  const eyebrowLang = c.eyebrow === 'PixelMagic' ? ' lang="en"' : '';
  return html(`<div class="copy"><div class="eyebrow"${eyebrowLang}><img src="${logoUrl}" alt="">${c.eyebrow}</div><h1>${c.title}</h1><p class="sub">${c.sub}</p>${pts}</div>`);
}

function copyTop() {
  return html(`<div class="copy" style="left:72px;top:48px;width:1136px"><div class="eyebrow"><img src="${logoUrl}" alt="">${c.eyebrow}</div><h1 style="font-size:44px;margin-top:16px">${c.title}</h1><p class="sub" style="font-size:18px;margin-top:12px;max-width:900px">${c.sub}</p></div>`);
}

function promo(w: number, h: number, size: number, withPopup: boolean) {
  const el = document.createElement('div');
  el.className = 'promo';
  Object.assign(el.style, { width: `${w}px`, height: `${h}px` });
  const deco = document.createElement('div');
  Object.assign(deco.style, { position: 'absolute', inset: '0' });
  el.append(deco);
  el.append(html(`<div class="brand" style="margin-left:${size * 0.9}px;gap:${size * 0.35}px"><img src="${logoUrl}" alt="" style="width:${size * 1.6}px;height:${size * 1.6}px;filter:drop-shadow(0 10px 30px rgba(255,160,60,.5))"><div><div class="word" style="font-size:${size}px">Pixel<em>Magic</em></div><div class="slogan" style="font-size:${size * 0.36}px;margin-top:${size * 0.12}px">${c.sub}</div></div></div>`));
  root.append(el);
  const d = new Decorator(deco, 'preview');
  d.update(buildConfig({ ...DEFAULT_SETTINGS, density: 70 }, THEME_BY_ID.christmas));
  if (withPopup) el.append(popup(w - 380 * 0.78 - 90, (h - 572 * 0.78) / 2, 0.78));
}

if (scene === 'tile') promo(440, 280, 40, false);
else if (scene === 'marquee') promo(1400, 560, 76, true);
else {
  const stage = document.createElement('div');
  stage.className = 'stage';
  root.append(stage);
  if (scene === 'hero' || scene === 'safety') {
    stage.append(copySide());
    stage.append(frame(`/demo.html?clean&lang=${lang}`, scene === 'safety' ? 'haber.example.com' : 'blog.example.com', { x: 520, y: 70, w: 700, h: 560 }, 1280));
    stage.append(popup(888, 36, 0.8, scene === 'safety' ? 'haber.example.com' : 'blog.example.com'));
  } else {
    stage.append(copyTop());
    const route = { gallery: '/themes', customize: '/customize', days: '/days' }[scene as 'gallery' | 'customize' | 'days'];
    stage.append(frame(`/options.html#${route}`, 'PixelMagic', { x: 72, y: 250, w: 1136, h: 600 }, 1440));
  }
}

// The capture script waits for this title: frames loaded and animations settled.
const ready = () => (pending > 0 ? setTimeout(ready, 200) : setTimeout(() => (document.title = 'ready'), 3500));
ready();
