// Captures the store images (1280×800 screenshots, 440×280 tile, 1400×560 marquee) in English
// and Turkish from store/shots/ into store/images/<lang>/. Usage: npm run store:images
// Uses Chrome or Edge in headless mode; set BROWSER=<path> to pick another Chromium browser.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';

const root = join(import.meta.dirname, '..');
const SCENES = [
  ['1-hero', 'hero', 1280, 800],
  ['2-gallery', 'gallery', 1280, 800],
  ['3-customize', 'customize', 1280, 800],
  ['4-special-days', 'days', 1280, 800],
  ['5-never-in-your-way', 'safety', 1280, 800],
  ['promo-tile-440x280', 'tile', 440, 280],
  ['marquee-1400x560', 'marquee', 1400, 560],
];
const LANGS = ['en', 'tr'];

const browserPath =
  process.env.BROWSER ??
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].find(existsSync);
if (!browserPath) throw new Error('No Chrome/Edge found — set BROWSER=<path to a Chromium browser>.');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await createServer({ root, logLevel: 'error', server: { port: 5191, strictPort: true } });
await server.listen();

const profile = mkdtempSync(join(tmpdir(), 'pm-shots-'));
const browser = spawn(browserPath, ['--headless=new', `--user-data-dir=${profile}`, '--remote-debugging-port=9351', '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore' });

let ws;
for (let i = 0; i < 40 && !ws; i++) {
  await sleep(300);
  try {
    const t = (await (await fetch('http://127.0.0.1:9351/json/list')).json()).find((x) => x.type === 'page');
    if (t) ws = new WebSocket(t.webSocketDebuggerUrl);
  } catch {}
}
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) (pend.get(d.id)(d), pend.delete(d.id));
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

for (const lang of LANGS) {
  const dir = join(root, 'store', 'images', lang);
  mkdirSync(dir, { recursive: true });
  for (const [file, scene, w, h] of SCENES) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: `http://localhost:5191/store/shots/?scene=${scene}&lang=${lang}` });
    for (let i = 0; i < 100; i++) {
      await sleep(250);
      const r = await send('Runtime.evaluate', { expression: 'document.title', returnByValue: true });
      if (r.result?.result?.value === 'ready') break;
    }
    const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
    writeFileSync(join(dir, `${file}.png`), Buffer.from(shot.result.data, 'base64'));
    console.log(`✓ store/images/${lang}/${file}.png`);
  }
}

browser.kill();
await server.close();
await sleep(1000);
try {
  rmSync(profile, { recursive: true, force: true });
} catch {
  // Windows may still hold the browser's files for a moment; the temp folder is harmless.
}
process.exit(0);
