// Concatenates src/*.js (in filename order) into the single self-contained index.html.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const files = readdirSync(join(root, 'src')).filter((f) => f.endsWith('.js')).sort();
const code = files
  .map((f) => `// ==================== ${f} ====================\n${readFileSync(join(root, 'src', f), 'utf8')}`)
  .join('\n');
const html = readFileSync(join(root, 'template.html'), 'utf8').replace('/*SRC*/', () => `'use strict';\n${code}`);
writeFileSync(join(root, 'index.html'), html);
console.log(`built index.html  ${(html.length / 1024).toFixed(0)} KB from ${files.length} modules`);
