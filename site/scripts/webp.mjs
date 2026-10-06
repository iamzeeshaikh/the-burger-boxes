// Write a .webp beside every upload the pages reference, when it is worth it.
//
//   node scripts/webp.mjs            # convert what is missing
//   node scripts/webp.mjs --force    # re-encode everything
//
// Only files the rendered pages actually reference (pages.json content and
// bodyTail, chrome.json) and that are at least MIN_BYTES; the originals are
// never touched. src/lib/perf.js rewrites the URLs at render time.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import pages from '../src/data/pages.json' with { type: 'json' };
import chrome from '../src/data/chrome.json' with { type: 'json' };

const ROOT = path.resolve(import.meta.dirname, '../public');
const MIN_BYTES = 12 * 1024;
const force = process.argv.includes('--force');

const refs = new Set();
const scan = (s) => {
  for (const m of String(s).matchAll(/\/wp-content\/uploads\/[^"'\s)<>]+?\.(?:jpe?g|png)\b/gi)) refs.add(m[0]);
};
for (const p of Object.values(pages)) { scan(p.content); scan(p.bodyTail); scan(p.bodyOpen); }
for (const v of Object.values(chrome)) scan(v);

let done = 0, skipped = 0, missing = 0, saved = 0;
for (const url of refs) {
  const src = path.join(ROOT, url);
  if (!fs.existsSync(src)) { missing++; continue; }
  const st = fs.statSync(src);
  if (st.size < MIN_BYTES) { skipped++; continue; }
  const out = src.replace(/\.(jpe?g|png)$/i, '.webp');
  if (!force && fs.existsSync(out)) { skipped++; continue; }
  try {
    await sharp(src).webp({ quality: 78, effort: 4 }).toFile(out);
    const o = fs.statSync(out).size;
    if (o >= st.size) { fs.unlinkSync(out); skipped++; continue; }
    saved += st.size - o; done++;
  } catch (e) { console.error('fail', url, e.message); }
}
console.log(`webp: ${done} written, ${skipped} skipped, ${missing} missing, ${(saved / 1048576).toFixed(1)} MB saved`);
