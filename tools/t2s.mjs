// Convert any Traditional characters in Chinese strings to Simplified: node t2s.mjs <opencc-js dir> files...
import fs from 'fs';
const [dir, ...files] = process.argv.slice(2);
const OpenCC = await import(dir + '/dist/esm/full.js');
const conv = OpenCC.Converter({ from: 'tw', to: 'cn' });
const conv2 = OpenCC.Converter({ from: 't', to: 'cn' });
let changed = [];
const walk = (v, k) => {
  if (typeof v === 'string') { if (!/[\u4e00-\u9fff]/.test(v)) return v; const n = conv2(v); if (n !== v) changed.push([v.slice(0, 40), n.slice(0, 40)]); return n; }
  if (Array.isArray(v)) return v.map(x => walk(x));
  if (v && typeof v === 'object') { for (const key of Object.keys(v)) v[key] = walk(v[key], key); return v; }
  return v;
};
for (const f of files) {
  const before = changed.length;
  const d = walk(JSON.parse(fs.readFileSync(f)));
  if (changed.length > before) fs.writeFileSync(f, JSON.stringify(d, null, 1));
}
console.log(changed.length, JSON.stringify(changed.slice(0, 40)));
