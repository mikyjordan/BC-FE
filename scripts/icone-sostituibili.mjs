// Fa importare le icone da src/icons invece che da 'lucide-react', così il Superadmin può
// sostituirle. Si può rilanciare quante volte si vuole: node scripts/icone-sostituibili.mjs
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve(import.meta.dirname, '../src');
const ICONS = path.join(SRC, 'icons');
const exported = new Set([...fs.readFileSync(path.join(ICONS, 'index.tsx'), 'utf8').matchAll(/export (?:const|type) (\w+)/g)].map((m) => m[1]));

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
let changed = 0;
const missing = new Set();
for (const file of walk(SRC)) {
  if (!/\.tsx?$/.test(file) || file.startsWith(ICONS + path.sep)) continue;
  const code = fs.readFileSync(file, 'utf8');
  let rel = path.relative(path.dirname(file), ICONS).split(path.sep).join('/');
  if (!rel.startsWith('.')) rel = `./${rel}`;
  for (const m of code.matchAll(/import\s+(?:type\s+)?\{([^}]+)\}\s+from\s+'(?:lucide-react|[./]+icons)'/g)) {
    for (const part of m[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/)[0].replace(/^type\s+/, '');
      if (name && !exported.has(name) && !['LucideIcon', 'LucideProps'].includes(name)) missing.add(`${name} (${path.relative(SRC, file)})`);
    }
  }
  const next = code.replace(/from 'lucide-react'/g, `from '${rel}'`);
  if (next !== code) {
    fs.writeFileSync(file, next);
    changed++;
  }
}
console.log(`File aggiornati: ${changed}`);
if (missing.size) {
  console.log('Icone usate ma non presenti in src/icons/index.tsx (aggiungile lì):');
  for (const m of missing) console.log(`  - ${m}`);
  process.exitCode = 1;
}
