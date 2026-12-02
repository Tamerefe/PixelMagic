// Turns the Chrome build (dist/) into a Firefox build (dist-firefox/).
// The code is shared; only the manifest differs:
// - Firefox runs MV3 background code as an event page ("scripts"), not a service worker.
// - Firefox needs an add-on ID, a minimum version and a data-collection declaration.
// - Options open in a full tab via options_ui; Chrome-only keys are removed.
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const src = join(root, 'dist');
const out = join(root, 'dist-firefox');
if (!existsSync(join(src, 'manifest.json'))) {
  console.error('dist/ not found — run "npm run build" first.');
  process.exit(1);
}

rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true });

const m = JSON.parse(readFileSync(join(out, 'manifest.json'), 'utf8'));
m.background = { scripts: ['background.js'], type: 'module' };
delete m.options_page;
m.options_ui = { page: 'options.html', open_in_tab: true };
delete m.minimum_chrome_version;
m.browser_specific_settings = {
  gecko: {
    // Permanent once published on addons.mozilla.org — change it before the first upload if needed.
    id: 'pixelmagic@pixelmagic.app',
    // 140 (current ESR) is the first version that understands data_collection_permissions.
    strict_min_version: '140.0',
    // PixelMagic collects no data at all.
    data_collection_permissions: { required: ['none'] },
  },
  gecko_android: { strict_min_version: '142.0' },
};
writeFileSync(join(out, 'manifest.json'), JSON.stringify(m, null, 2) + '\n');
console.log('✓ dist-firefox/ ready');
