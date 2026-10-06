// Writes public/design-tool-catalog.json for public/design-tool.js:
//   [{path, name, cats, img (150px), photo (300px)}]
// and src/data/menu-thumbs.json (product path -> 150px thumbnail) for the
// header dropdowns. Photos come from the product's own gallery image; a .webp
// sibling is preferred when scripts/webp.mjs has written one.
import fs from 'node:fs';
import pages from '../src/data/pages.json' with { type: 'json' };
import catalogue from '../src/data/catalogue.json' with { type: 'json' };

const PUB = 'public';
// A sparse checkout may not hold the uploads, so a rendition's .webp sibling
// is confirmed against the live site when it is not on disk; answers are
// cached in scripts/.webp-cache.json.
const CACHE = 'scripts/.webp-cache.json';
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
async function hasWebp(u) {
  const w = u.replace(/\.(jpe?g|png)$/i, '.webp');
  if (fs.existsSync(PUB + w)) return true;
  if (fs.existsSync(PUB + u)) return false;
  if (w in cache) return cache[w];
  try { const r = await fetch('https://theburgerboxes.com' + w, { method: 'HEAD', headers: { 'user-agent': 'Mozilla/5.0 Chrome/129' } }); cache[w] = r.ok; }
  catch { cache[w] = false; }
  return cache[w];
}
const webp = async (u) => (u && await hasWebp(u) ? u.replace(/\.(jpe?g|png)$/i, '.webp') : u);
const byRoute = Object.fromEntries(Object.values(pages).map((p) => [p.route, p]));

const catalog = [], thumbs = {};
for (const p of Object.values(catalogue.products)) {
  const path = p.url.replace('https://theburgerboxes.com', '');
  const page = byRoute[path];
  if (!page) continue;
  const cats = [...new Set([...(page.bodyClass + ' ' + page.content).matchAll(/product_cat-([a-z0-9-]+)/g)].map((m) => m[1]))];
  const main = page.content.match(/<img[^>]*class="[^"]*\bwp-post-image\b[^"]*"[^>]*>/)?.[0] || '';
  const set = main.match(/srcset="([^"]+)"/)?.[1].split(',').map((s) => s.trim().split(' ')[0]) || [];
  const pick = (size) => set.find((u) => new RegExp(`-${size}x${size}\\.\\w+$`).test(u));
  const base = (p.image || '').replace(/-\d+x\d+(\.\w+)$/, '$1');
  const img = pick(150) || pick(300) || p.image || null;
  const photo = pick(300) || pick(600) || img;
  const item = { path, name: p.name, cats, img: await webp(img), photo: await webp(photo) };
  catalog.push(item);
  if (item.img) thumbs[path] = item.img;
}
catalog.sort((a, b) => a.name.localeCompare(b.name));
fs.writeFileSync('public/design-tool-catalog.json', JSON.stringify(catalog));
fs.writeFileSync('src/data/menu-thumbs.json', JSON.stringify(Object.fromEntries(Object.entries(thumbs).sort()), null, 1) + '\n');
fs.writeFileSync(CACHE, JSON.stringify(cache, null, 0));
console.log(catalog.length, 'products in the catalog;', Object.keys(thumbs).length, 'menu thumbnails;', catalog.filter((c) => c.cats.length).length, 'with categories');
