// Product thumbnails in the header dropdowns and the off-canvas menu.
//
// Each product link under a category gets its 150px gallery thumbnail
// (src/data/menu-thumbs.json, written by scripts/design-catalog.mjs) in front
// of its label. Applied to the rendered header and off-canvas strings, never
// to chrome.json, for the same reason as the footer links: chromeDiff
// addresses that markup by token index.
import thumbs from '../data/menu-thumbs.json' with { type: 'json' };

// Origin-agnostic: a QA build rewrites the links to localhost before this runs.
const ANCHOR = /<a href="(https?:\/\/[^/"]+)(\/product\/[^"]+\/)"([^>]*)>(?!<img)/g;

export function menuThumbs(html) {
  if (!html) return html;
  return html.replace(ANCHOR, (m, origin, path, attrs, offset) => {
    const src = thumbs[path];
    if (!src) return m;
    // The label follows the image inside the link; name the photo after it.
    const label = (html.slice(offset + m.length).match(/^\s*([^<]+)/)?.[1] || '').trim();
    const alt = label ? `${label} photo` : '';
    return `<a href="${origin}${path}"${attrs} class="tbb-menu-link">` +
      `<img class="tbb-menu-thumb" src="${src}" alt="${alt.replace(/"/g, '&quot;')}" width="44" height="44" loading="lazy" decoding="async">`;
  });
}
