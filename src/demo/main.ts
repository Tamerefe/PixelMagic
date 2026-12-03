// Dev-only: runs the real decorations on a mock article page so they can be tested
// without loading the extension. Not shipped in the extension.
import '../content/index';
import { Decorator } from '../engine/decorator';
import { buildConfig } from '../engine/config';
import { THEMES } from '../data/themes';
import { resolveActive } from '../lib/occasions';
import { loadSettings, onSettingsChange, saveSettings } from '../lib/storage';

const select = document.getElementById('theme') as HTMLSelectElement;
select.innerHTML = `<option value="">Automatic</option>` + THEMES.map((t) => `<option value="${t.id}">${t.name.en}</option>`).join('');
loadSettings().then((s) => (select.value = s.pinnedThemeId ?? ''));
select.addEventListener('change', async () => {
  const s = await loadSettings();
  await saveSettings({ ...s, pinnedThemeId: select.value || null, enabled: true });
});

// ?lang=tr shows the article in Turkish (used for the Turkish store screenshots).
if (new URLSearchParams(location.search).get('lang') === 'tr') {
  document.documentElement.lang = 'tr';
  const set = (sel: string, texts: string[]) => document.querySelectorAll(sel).forEach((el, i) => texts[i] !== undefined && (el.textContent = texts[i]));
  set('nav b', ['Günlük Okuma']);
  set('nav a', ['Dünya', 'Kültür', 'Teknoloji', 'Abone ol']);
  set('.meta', ['1 Aralık 2026 · 6 dk okuma']);
  set('main h1', ['Küçük ritüeller kışı neden daha kısa hissettirir']);
  set('main > p:not(.meta)', [
    'Akşamlar kısaldığında küçük geleneklere sarılırız: ilk fincan salep, pencerede yılbaşı ışıkları, yalnızca Aralık’ta dinlediğimiz bir çalma listesi. Psikologlara göre bu ritüeller yılın en karanlık haftalarına bir şekil verir.',
    '“Beklemek, sevincin yarısıdır” diyor konuştuğumuz bir araştırmacı. Bir bayrama, doğum gününe ya da kavuşmaya geri saymak, aradaki günlere bir hareket katar.',
    'Her ritüelin büyük olması gerekmez. Her akşam aynı saatte yapılan bir yürüyüş, her pazar bir telefon ya da masanı mevsime göre süslemek, zamanın geçişini yumuşakça işaretlemeye yeter.',
    'Ve günün çoğunu ekran başında geçiriyorsan, belki ekran da biraz kutlamayı hak ediyordur.',
  ]);
  set('.subscribe input', []);
  (document.querySelector('.subscribe input') as HTMLInputElement | null)?.setAttribute('placeholder', 'sen@ornek.com');
  set('.subscribe button', ['Abone ol']);
  set('footer', ['© 2026 Günlük Okuma · Gizlilik · İletişim']);
}

// ?clean hides the demo controls (used for store screenshots).
if (new URLSearchParams(location.search).has('clean')) document.getElementById('switcher')?.remove();

// The content script only runs in a top-level page. When this demo is shown inside a
// frame (store screenshot compositions), mount the same engine directly instead.
if (window.top !== window) {
  let deco: Decorator | null = null;
  const show = async () => {
    const s = await loadSettings();
    const theme = resolveActive(s).theme;
    deco?.destroy();
    deco = null;
    if (!s.enabled || !theme) return;
    deco = new Decorator(document.documentElement, 'page');
    deco.update(buildConfig(s, theme));
  };
  void show();
  onSettingsChange(() => void show());
}
