// On-page fixes from the 2026-10-06 SEO/AEO audit, applied to the captured
// content at render time so pages.json stays the byte-identical capture.
//
// - Headings: the homepage carried eight <h1>s (the product slider's tile
//   titles) and no heading naming the business; three product pages and
//   /products/ carried a second <h1>; /contact-us/ had none.
// - MOQ: six product pages still stated a 500-unit minimum in their spec tables
//   or FAQ while the cart, the price line and every other page say 100.
// - Category archives: an H1 of "Boxes By Material" and no copy at all above
//   the grid; they get a keyword-led H1 and a short intro (src/data/faqs.json).
// - FAQ: product pages with five questions, and one with none, get theirs
//   extended inside the existing FAQ tab, so schemaFor() reads them the same
//   way it reads the captured ones.
import faqs from '../data/faqs.json' with { type: 'json' };
import categoryContent from '../data/category-content.json' with { type: 'json' };
import { designTool } from './designtool.js';
import anchorSections from '../data/anchor-sections.json' with { type: 'json' };
import { applyMoqSweep } from './moq-sweep.js';
import seoSections from '../data/seo-sections.json' with { type: 'json' };
import { addNewProductTiles, NEW_PRODUCTS } from './newproducts.js';

const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const text = (s) => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** Keep the first <h1> in `html`; turn every later one into an <h2>. */
function demoteExtraH1(html) {
  let seen = false;
  return html.replace(/<h1(\s[^>]*)?>([\s\S]*?)<\/h1>/g, (m, attrs = '', inner) => {
    if (!seen) { seen = true; return m; }
    return `<h2${attrs}>${inner}</h2>`;
  });
}

const HOME_H1 = `<div class="tbb-home-intro"><h1>Custom Burger Boxes, Printed Wholesale</h1>` +
  `<p>Burger boxes and burger packaging made to your size, board and print, starting from $0.20 per box, ` +
  `minimum order (MOQ) 100 boxes. Free design, free shipping, production in 7–10 business days.</p>` +
  `<p class="tbb-home-cta"><a class="tbb-btn tbb-btn-yellow" href="#design-your-box">Design your box</a>` +
  `<a class="tbb-btn tbb-btn-white" href="/wholesale-burger-boxes/">Wholesale pricing</a></p></div>`;
const DESIGN_TOOL_HOME = designTool({ route: '/', name: 'Burger Box' });

const MOQ_FIXES = {
  // The captured article quoted a generic trade's numbers, not this printer's.
  '/what-every-restaurant-owner-should-know-about-custom-burger-boxes/': [
    [/Custom printing typically requires 500-1,000 unit minimums/, 'Our minimum order is 100 units, printed or plain'],
    [/One-time fees for printing plates or digital setup \(\$100-300\)/, 'None here: there are no die or plate charges'],
    [/Allow 2-3 weeks for custom printed orders/, 'Production is typically 7–10 business days after artwork approval; rush is available'],
    [/<td>100-500<\/td>\s*<td>\$0\.25-0\.40<\/td>/, '<td>100-500</td>\n<td>From $0.20</td>'],
    [/<td>500-1,000<\/td>\s*<td>\$0\.18-0\.30<\/td>/, '<td>500-1,000</td>\n<td>From $0.20, falling with volume</td>'],
    [/<td>1,000-2,500<\/td>\s*<td>\$0\.12-0\.22<\/td>/, '<td>1,000-2,500</td>\n<td>Quoted per run</td>'],
    [/<td>2,500-5,000<\/td>\s*<td>\$0\.10-0\.18<\/td>/, '<td>2,500-5,000</td>\n<td>Quoted per run</td>'],
    [/<td>5,000-10,000<\/td>\s*<td>\$0\.08-0\.15<\/td>/, '<td>5,000-10,000</td>\n<td>Quoted per run</td>'],
  ],
  '/product/burger-parcel-boxes/': [[/(Minimum Order Quantity\)<\/strong><\/td>\s*<td>)500/, '$1100']],
  '/product/cardboard-burger-boxes/': [[/(Minimum Order Quantity\)<\/strong><\/td>\s*<td>)500 units/, '$1100 units'],
    [/for our Cardboard Burger Boxes is 500 units/, 'for our Cardboard Burger Boxes is 100 units']],
  '/product/clamshell-burger-boxes/': [[/minimum order quantity is typically 500 units/, 'minimum order quantity is 100 units']],
  '/product/personalised-burger-boxes/': [[/(Minimum Order Quantity<\/strong><\/td>\s*<td>)500/g, '$1100'],
    [/(MOQ<\/strong><\/td>\s*<td>)500/g, '$1100']],
  '/product/premium-burger-boxes/': [[/MOQ 500 units/g, 'MOQ 100 units']],
  // 2026-11-02: the FAQ dodged the question the rest of the page answers.
  '/product/slider-burger-boxes/': [[/Please contact us for the current MOQ details\./,
    'The minimum order is 100 boxes, and the unit price falls as the quantity goes up.']],
  '/product/printed-burger-boxes/': [[/(MOQ \(Minimum Order Quantity\)<\/td>\s*<td>)500/, '$1100']],
};

/** Index just past the balanced close of the div that `open` matches, or -1. */
function blockEnd(html, open) {
  const m = open.exec(html);
  if (!m) return -1;
  const re = /<div\b[^>]*>|<\/div>/g;
  re.lastIndex = m.index;
  let depth = 0;
  for (let t = re.exec(html); t; t = re.exec(html)) {
    depth += t[0] === '</div>' ? -1 : 1;
    if (depth === 0) return t.index + t[0].length;
  }
  return -1;
}

/** Balanced-div end of a WooCommerce tab panel, or -1. */
function panelEnd(html, name) {
  const m = new RegExp(`<div class="woocommerce-Tabs-panel woocommerce-Tabs-panel--${name}[^"]*"[^>]*>`).exec(html);
  if (!m) return -1;
  const re = /<div\b[^>]*>|<\/div>/g;
  re.lastIndex = m.index;
  let depth = 0;
  for (let t = re.exec(html); t; t = re.exec(html)) {
    depth += t[0] === '</div>' ? -1 : 1;
    if (depth === 0) return t.index;
  }
  return -1;
}

const qa = (list) => list.map(({ q, a }) => `<h3>${esc(q)}</h3>\n<p>${a}</p>`).join('\n');

/** Extra questions, written into the product page's FAQ tab. */
function extendProductFaq(html, route) {
  const extra = faqs.products?.[route];
  if (!extra?.length) return html;
  const end = panelEnd(html, 'faqs_tab');
  if (end !== -1) return html.slice(0, end) + '\n' + qa(extra) + '\n' + html.slice(end);

  // No FAQ tab at all (paper-food-trays): add the tab and its panel beside the
  // specifications tab, in the markup WooCommerce uses for the others.
  const spec = panelEnd(html, 'specifications_tab');
  if (spec === -1) throw new Error(`onpage: no FAQ or spec tab to extend on ${route}`);
  const close = spec + '</div>'.length;
  const panel = `\n<div class="woocommerce-Tabs-panel woocommerce-Tabs-panel--faqs_tab panel entry-content wc-tab" ` +
    `id="tab-faqs_tab" role="tabpanel" aria-labelledby="tab-title-faqs_tab">\n${qa(extra)}\n</div>`;
  let out = html.slice(0, close) + panel + html.slice(close);
  out = out.replace(/(<li role="presentation" class="specifications_tab_tab"[\s\S]*?<\/li>)/,
    `$1\n<li role="presentation" class="faqs_tab_tab" id="tab-title-faqs_tab">` +
    `<a href="#tab-faqs_tab" role="tab" aria-controls="tab-faqs_tab">Faqs</a></li>`);
  return out;
}

// Homepage product grid: 69 tiles in one column made the mobile page 43,000px
// tall. The first GRID_VISIBLE stay, the rest are hidden by CSS and reached
// through the catalog link appended after the grid.
export const GRID_VISIBLE = 24;

const PFT_IMAGE = '/wp-content/uploads/2025/11/11-8-300x300.jpg';

function homepageGrid(html) {
  const at = html.indexOf('eael-post-appender');
  if (at === -1) return html;
  const end = html.indexOf('</ul>', at);
  const tiles = (html.slice(at, end).match(/<li class="product /g) || []).length;
  if (tiles <= GRID_VISIBLE) return html;
  const close = end + '</ul>'.length;
  return html.slice(0, close) +
    `<p class="tbb-view-all"><a class="button" href="/products/">View all ${tiles + NEW_PRODUCTS.length} products</a></p>` +
    html.slice(close);
}

export function applyOnpage(html, route) {
  let out = html;

  // One Large size across the site (2026-12-31): the product page and the feed
  // say 6 x 6 x 3, the captured homepage table and one article said 3.5. Every
  // size is an example; any custom size is made to order.
  out = out
    .replace('<td>Large Burger Boxes</td>\n      <td>6&quot; x 6&quot; x 3.5&quot;</td>', '<td>Large Burger Boxes</td>\n      <td>6&quot; x 6&quot; x 3&quot;</td>')
    .replace('<b>Note:</b> Sizes are examples and fully customizable.', '<b>Note:</b> Sizes are examples. Any custom size is made to order.')
    .replace('<strong>Large (6&#8243; x 6&#8243; x 3.5&#8243;):</strong>', '<strong>Large (6&#8243; x 6&#8243; x 3&#8243;):</strong>');
  if (route === '/product/large-burger-boxes/') {
    const cell = 'Standard: 6&#8243; × 6&#8243; × 3&#8243;<br />\nCustom sizes available';
    if (!out.includes(cell)) throw new Error('onpage: Large Burger Boxes dimensions cell not found');
    out = out.replace(cell, 'Standard: 6&#8243; × 6&#8243; × 3&#8243;<br />\nAny custom size is made to order');
  }

  // Products added after the capture are listed in the grids first, so every
  // later step (prices, MOQ, the blocks placed after a grid) sees them.
  out = addNewProductTiles(out, route);

  // The "Secure Payment Methods" card strip (Visa, MasterCard, AmEx, PayPal) on
  // every product page advertised gateways the checkout does not offer.
  out = out.replace(/<div class="elementor-element [^"]*elementor-widget-image"[^>]*>\s*<div class="elementor-widget-container">\s*<img[^>]*Secure-Payment-Methods[^>]*>\s*<\/div>\s*<\/div>/g, '');

  // The "Complementary Food Packaging" category tile shipped WooCommerce's
  // grey placeholder; it gets the paper food trays photo from that category.
  out = out.replace(/src="\/wp-content\/uploads\/woocommerce-placeholder\.png" alt="Complementary Food Packaging"/g,
    `src="${PFT_IMAGE}" alt="Complementary Food Packaging"`);

  if (route === '/') out = homepageGrid(out);

  if (route === '/') {
    out = out.replace(/<div class="eael-product-title"><h1>([\s\S]*?)<\/h1><\/div>/g,
      '<div class="eael-product-title"><h2>$1</h2></div>');
    // The intro sits inside the hero container, on its gradient, above the slides.
    out = out.replace(/(<div[^>]*class="elementor-element elementor-element-03a6fa3 [^"]*"[^>]*>)/, `$1\n${HOME_H1}`);
    // The design tool goes right before the "MOST SELLING PRODUCTS" section.
    const heading = out.indexOf('MOST SELLING PRODUCTS');
    const parent = out.lastIndexOf('e-con e-parent"', heading);
    const open = out.lastIndexOf('<div ', parent);
    if (heading === -1 || parent === -1) throw new Error('onpage: homepage product section not found');
    out = out.slice(0, open) + DESIGN_TOOL_HOME + out.slice(open);
  } else if (route === '/contact-us/') {
    out = out.replace(/<h2( class="elementor-heading-title[^"]*")>contact us<\/h2>/, '<h1$1>Contact Us</h1>');
  } else {
    out = demoteExtraH1(out);
  }

  for (const [re, to] of MOQ_FIXES[route] || []) {
    if (!re.test(out)) throw new Error(`onpage: MOQ fix did not match on ${route}: ${re}`);
    out = out.replace(re, to);
  }
  out = applyMoqSweep(out, route);

  const cat = faqs.pages?.[route];
  if (route.startsWith('/product-category/') && cat?.h1) {
    // Buying guide + design tool below the product grid (before the FAQ and quote form).
    const guide = categoryContent[route];
    const more = seoSections[route]?.html || '';
    const block = (guide ? `<section class="tbb-cat-guide"><h2>${esc(guide.heading)}</h2>${guide.html}${more}</section>` : '') +
      designTool({ route, name: cat.h1.replace(/^Burger Boxes by /i, '').replace(/ Burger Boxes$/i, '') + (/^Burger Boxes by/i.test(cat.h1) ? ' Burger Boxes' : '') });
    out = out.replace(/(<\/ul>\s*(?:<\/div>\s*)*<\/main>)/, (m) => block + m);
    if (!out.includes('tbb-dt')) throw new Error(`onpage: design tool not placed on ${route}`);
  }
  if (cat?.h1) {
    out = out.replace(/<h1 class="category-title">[^<]*<\/h1>/,
      `<h1 class="category-title">${esc(cat.h1)}</h1>` +
      (cat.intro ? `<p class="tbb-cat-intro">${esc(cat.intro)}</p>` : ''));
  }

  // Extra sections for the pages that get backlinks (2026-11-02), added after
  // the captured copy, never replacing it. The build fails if one cannot land.
  const add = anchorSections[route];
  if (add) {
    if (add.before) {
      const at = out.indexOf(add.before);
      if (at === -1) throw new Error(`onpage: anchor section marker not found on ${route}`);
      out = out.slice(0, at) + add.html + out.slice(at);
    } else {
      const end = panelEnd(out, 'description');
      if (end === -1) throw new Error(`onpage: description panel not found on ${route}`);
      out = out.slice(0, end) + `<div class="tbb-anchor-section">${add.html}</div>\n` + out.slice(end);
    }
  }

  // Sections added in the 2026-12-30 SEO/AEO pass (src/data/seo-sections.json),
  // after the captured copy and after any anchor section. The build fails if
  // one cannot land.
  const more = seoSections[route];
  if (more && !route.startsWith('/product-category/')) {
    if (more.before) {
      const at = out.indexOf(more.before);
      if (at === -1) throw new Error(`onpage: seo section marker not found on ${route}`);
      out = out.slice(0, at) + more.html + out.slice(at);
    } else if (route.startsWith('/product/')) {
      const end = panelEnd(out, 'description');
      if (end === -1) throw new Error(`onpage: description panel not found on ${route}`);
      out = out.slice(0, end) + `<div class="tbb-anchor-section">${more.html}</div>\n` + out.slice(end);
    } else {
      const at = out.lastIndexOf('</main>');
      if (at === -1) throw new Error(`onpage: no </main> to place the seo section on ${route}`);
      out = out.slice(0, at) + more.html + out.slice(at);
    }
  }
  if (more && route.startsWith('/product-category/') && !out.includes(more.html)) {
    throw new Error(`onpage: seo section not placed on ${route}`);
  }

  if (route.startsWith('/product/')) {
    out = extendProductFaq(out, route);
    // The reviews tab had nothing in it (0 reviews, a form nobody used).
    out = out.replace(/<li role="presentation" class="reviews_tab"[\s\S]*?<\/li>/, '');
    out = out.replace(/<div class="woocommerce-Tabs-panel woocommerce-Tabs-panel--reviews[\s\S]*?(?=<div class="woocommerce-Tabs-panel woocommerce-Tabs-panel--specifications_tab)/, '');
    // "Design Your Custom <product>" right after the tabs block.
    const h1 = text(out.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] || 'Burger Box');
    const tabsEnd = blockEnd(out, /<div class="woocommerce-tabs wc-tabs-wrapper">/);
    if (tabsEnd === -1) throw new Error(`onpage: tabs block not found on ${route}`);
    out = out.slice(0, tabsEnd) + designTool({ route, name: h1 }) + out.slice(tabsEnd);
    // The main gallery image is the page's largest element and WordPress
    // marked it loading="lazy"; the browser then waits for layout before it
    // even requests it (LCP 8.7s on mobile).
    out = out.replace(/<img loading="lazy"([^>]*class="[^"]*\bwp-post-image\b[^"]*"[^>]*)>/,
      '<img loading="eager" fetchpriority="high"$1>');
  }
  return out;
}

/** Authored FAQ list for a page that renders its own section, or null. */
export function pageFaqs(route) {
  return faqs.pages?.[route]?.faqs || faqs.guides?.[route] || null;
}

/** FAQPage JSON-LD for an authored FAQ list. */
export function faqSchema(route, list) {
  const plain = (s) => String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': 'https://theburgerboxes.com' + route + '#faq',
    mainEntity: list.map(({ q, a }) => ({
      '@type': 'Question',
      name: plain(q),
      acceptedAnswer: { '@type': 'Answer', text: plain(a) },
    })),
  };
}
