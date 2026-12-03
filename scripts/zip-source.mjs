// Packages the committed source (git HEAD) as release/pixelmagic-source-v<version>.zip.
// addons.mozilla.org asks for the source of bundled add-ons so reviewers can rebuild it.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const dirty = execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' }).trim();
if (dirty) console.warn('⚠ Uncommitted changes are NOT in the source zip — commit first so it matches the build.');

mkdirSync(join(root, 'release'), { recursive: true });
const out = join('release', `pixelmagic-source-v${version}.zip`);
execFileSync('git', ['archive', '--format=zip', `--prefix=pixelmagic-${version}/`, '-o', out, 'HEAD'], { cwd: root });
console.log(`✓ ${out.replace(/\\/g, '/')}  (${(statSync(join(root, out)).size / 1024).toFixed(0)} KB)`);
