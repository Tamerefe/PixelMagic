// Writes release/SHA256SUMS.txt for the current version's zips, so downloads can be verified.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const dir = join(root, 'release');
const files = readdirSync(dir).filter((f) => f.endsWith(`-v${version}.zip`)).sort();
const lines = files.map((f) => `${createHash('sha256').update(readFileSync(join(dir, f))).digest('hex')}  ${f}`);
writeFileSync(join(dir, 'SHA256SUMS.txt'), lines.join('\n') + '\n');
console.log(`✓ release/SHA256SUMS.txt (${files.length} files)`);
