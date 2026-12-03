// package.json is the single source of truth for PixelMagic's version.
// Copies it into public/manifest.json (what the browser and the stores read).
// Runs automatically before every build, and during `npm version <patch|minor|major>`.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

// Browsers only accept 1–4 dot-separated integers (no "-beta" suffixes).
if (!/^\d+(\.\d+){0,3}$/.test(version)) {
  console.error(`package.json version "${version}" is not a valid extension version (use e.g. 1.2.0).`);
  process.exit(1);
}

const file = join(root, 'public', 'manifest.json');
const manifest = JSON.parse(readFileSync(file, 'utf8'));
if (manifest.version !== version) {
  manifest.version = version;
  writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`✓ manifest.json version → ${version}`);
}
