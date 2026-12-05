import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const FORBIDDEN = new Set(['utils', 'helpers']);
const IGNORE = new Set([
  'node_modules',
  '.git',
  'dist',
  'coverage',
  '.vite',
  'playwright-report',
  'test-results',
]);

const violations = [];

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (IGNORE.has(entry)) continue;
    const full = join(dir, entry);
    if (!statSync(full).isDirectory()) continue;
    if (FORBIDDEN.has(entry.toLowerCase())) {
      violations.push(full);
    }
    walk(full);
  }
}

walk(process.cwd());

if (violations.length > 0) {
  console.error(
    'Violación B-07: carpetas prohibidas encontradas:\n' +
      violations.map((v) => `  - ${v}`).join('\n'),
  );
  process.exit(1);
}

console.log('B-07 OK: sin carpetas utils/ ni helpers/.');
