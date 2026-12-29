import fs from 'fs';
import path from 'path';
import { compile } from 'tailwindcss';

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (/\.(tsx|ts|jsx|js)$/.test(entry.name)) files.push(full);
  }
  return files;
}

const candidates = new Set();
for (const file of walk('src')) {
  const code = fs.readFileSync(file, 'utf8');
  const tokens = code.match(/[a-zA-Z0-9_:!\-\[\]\/\.#%]+/g) || [];
  for (const t of tokens) candidates.add(t);
}

const baseCss = fs.readFileSync('node_modules/tailwindcss/index.css', 'utf8');
const compiler = await compile(baseCss, { base: path.resolve('node_modules/tailwindcss') });
const built = compiler.build(Array.from(candidates));
fs.writeFileSync('public/tailwind.css', built);
console.log('✅ STATIC TAILWIND CSS DERLENDI:', built.length, 'bytes');
