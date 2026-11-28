// Concatenates src/*.js (filename order) into the single self-contained index.html and syntax-checks the result.
import { readFileSync, writeFileSync, readdirSync, mkdtempSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = dirname(fileURLToPath(import.meta.url));
const files = readdirSync(join(root, 'src')).filter((f) => f.endsWith('.js') && f !== 'mesher.worker.js').sort();
const code = files.map((f) => `// ==================== ${f} ====================\n${readFileSync(join(root, 'src', f), 'utf8')}`).join('\n');
// static check: every K.name used anywhere must exist in the palette (a typo would otherwise surface as a runtime crash or a missing material)
{
  const util = readFileSync(join(root, 'src', '00_util.js'), 'utf8'); const keys = new Function(util + '; return Object.keys(K);')(); const known = new Set([...keys, 'name']); const bad = new Map();
  const cloth = new Function(util + '; return Object.keys(CLOTH_COLORS);')(); const clothSet = new Set(cloth);
  for (const f of files) { const src = readFileSync(join(root, 'src', f), 'utf8'); for (const m of src.matchAll(/\bK\.([A-Za-z_][A-Za-z0-9_]*)/g)) if (!known.has(m[1])) { const l = bad.get(m[1]) || []; l.push(f); bad.set(m[1], l); } for (const m of src.matchAll(/(?:clothVar\(|banner\([^)]*?,\s*|pennant\([^)]*?,\s*)'([A-Za-z0-9]+)'/g)) if (!clothSet.has(m[1]) && !known.has(m[1])) { const l = bad.get('cloth:' + m[1]) || []; l.push(f); bad.set('cloth:' + m[1], l); } }
  if (bad.size) { for (const [k, v] of bad) console.error(`UNKNOWN PALETTE NAME ${k} used in ${[...new Set(v)].join(', ')}`); process.exit(1); }
}
const mesher = readFileSync(join(root, 'src', 'mesher.worker.js'), 'utf8');
if (mesher.includes('</script')) throw new Error('mesher contains </script');
const tpl = readFileSync(join(root, 'template.html'), 'utf8');
const html = tpl.replace('/*MESHER*/', () => mesher).replace('/*BUNDLE*/', () => code);
// syntax check: bundle as an ES module (imports are not resolved by --check)
const dir = mkdtempSync(join(tmpdir(), 'fkbuild-'));
const head = "import * as THREE from 'three';\nimport { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';\nimport { RenderPass } from 'three/addons/postprocessing/RenderPass.js';\nimport { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';\nimport { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';\nimport { OutputPass } from 'three/addons/postprocessing/OutputPass.js';\n";
writeFileSync(join(dir, 'bundle.mjs'), head + code);
writeFileSync(join(dir, 'mesher.js'), mesher);
let bad = false;
for (const f of ['bundle.mjs', 'mesher.js']) { const r = spawnSync(process.execPath, ['--check', join(dir, f)], { encoding: 'utf8' }); if (r.status !== 0) { console.error(`SYNTAX ERROR in ${f}:\n${r.stderr}`); bad = true; } }
if (bad) { console.error('Build aborted (no index.html written).'); process.exit(1); }
writeFileSync(join(root, 'index.html'), html);
console.log(`built index.html ${(html.length / 1024).toFixed(0)} KB from ${files.length} modules + mesher`);
