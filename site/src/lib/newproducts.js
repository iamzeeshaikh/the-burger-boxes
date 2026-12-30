// Product pages added after the WordPress capture (2026-12-30).
//
// pages.json is the byte-identical capture and is never edited, so a product
// that did not exist in WordPress cannot simply be added to it. Instead each
// new product is authored in src/data/new-products.json (copy, specs, FAQs,
// photos) and rendered here into the same page record the capture produces,
// using the French Fries Boxes page as the template. From that point the page
// goes through exactly the same pipeline as the other products: pricing, the
// offer in the JSON-LD, breadcrumbs, FAQ schema, the quote forms, the build
// gates. Nothing about price is decided in this file.
//
// The new products are in catalogue.json (so the price line, the cart and
// /llms.txt know them). Their Merchant feed items were added to merchant.json
// on 2026-12-31 as gla_<id>, like every other product.
import pages from '../data/pages.json' with { type: 'json' };
import catalogue from '../data/catalogue.json' with { type: 'json' };
import products from '../data/new-products.json' with { type: 'json' };

const SITE = 'https://theburgerboxes.com';
const TEMPLATE = pages['product__french-fries-boxes'];
const T = {
  id: '1359',
  slug: 'french-fries-boxes',
  name: 'French Fries Boxes',
  title: 'Custom Printed French Fries Boxes | Food Service Packaging',
};
// Anything of the template product that survives into a new page is a bug.
const LEFTOVER = /french|fries|1359|\/2025\/11\/(?:11|2\.png1_|3\.png1_|41)(?:-\d+x\d+)?\.(?:jpg|webp)/i;

export const NEW_PRODUCTS = products;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const catSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const sized = (file, s) => file.replace(/\.jpg$/, `-${s}x${s}.jpg`);
const bySlug = Object.fromEntries(Object.values(catalogue.products).map((p) => [p.slug, p]));

/** Replace the contents of the div that `open` matches (divs balanced). */
function replaceInner(html, open, inner, what) {
  const m = open.exec(html);
  if (!m) throw new Error(`newproducts: ${what} not found in the template`);
  const re = /<div\b[^>]*>|<\/div>/g;
  re.lastIndex = m.index;
  let depth = 0;
  for (let t = re.exec(html); t; t = re.exec(html)) {
    depth += t[0] === '</div>' ? -1 : 1;
    if (depth === 0) return html.slice(0, m.index + m[0].length) + inner + html.slice(t.index);
  }
  throw new Error(`newproducts: ${what} is not closed in the template`);
}

/** Fail if anything of the template product is left, ignoring this product's own text. */
function assertClean(html, own, where) {
  let rest = html;
  for (const s of own) rest = rest.split(s).join('');
  const m = LEFTOVER.exec(rest);
  if (m) throw new Error(`newproducts: template product left in ${where}: ${m[0]}`);
}

function must(html, re, to, what) {
  if (!re.test(html)) throw new Error(`newproducts: ${what} not found in the template`);
  return html.replace(re, to);
}

/**
 * One product tile, in the markup WooCommerce printed for the grids.
 * `style` is 'related' (the grid on a product page) or 'archive' (a category
 * or /products/ grid, where `pos` decides the first/last float classes).
 */
export function tile(slug, { route, style, pos = 0 }) {
  const p = bySlug[slug];
  if (!p) throw new Error(`newproducts: no catalogue entry for ${slug}`);
  const cat = p.categories[0];
  const url = `${SITE}/product/${p.slug}/`;
  const catUrl = `${SITE}/product-category/${catSlug(cat)}/`;
  const name = esc(p.name);
  const edge = style === 'archive' ? (pos % 4 === 1 ? ' first' : pos % 4 === 0 ? ' last' : '') : '';
  const cls = style === 'related'
    ? `rishi-post rishi-single post-autoload product type-product post-${p.id} status-publish instock product_cat-${catSlug(cat)} has-post-thumbnail shipping-taxable purchasable product-type-simple normal thumbs-bottom`
    : `rishi-post product type-product post-${p.id} status-publish${edge} instock product_cat-${catSlug(cat)} has-post-thumbnail shipping-taxable purchasable product-type-simple`;
  return `<li class="${cls}">
	<a href="${url}" class="woocommerce-LoopProduct-link woocommerce-loop-product__link"><img loading="lazy" width="300" height="300" src="${p.image}" class="attachment-woocommerce_thumbnail size-woocommerce_thumbnail" alt="${name}" decoding="async" /><div class="caption-content-wrapper"><div class="cat-wrap"><a href="${catUrl}" rel="tag">${esc(cat)}</a></div><a href="${url}" ><a href="${url}"><h2 class="woocommerce-loop-product__title">${name}</h2></a>
	<span class="price"><span class="woocommerce-Price-amount amount"><bdi><span class="woocommerce-Price-currencySymbol" translate="no">&#36;</span>${Number(p.price).toFixed(2)}</bdi></span></span>
</a><a href="${route}?add-to-cart=${p.id}" aria-describedby="woocommerce_loop_add_to_cart_link_describedby_${p.id}" data-quantity="1" class="button product_type_simple add_to_cart_button ajax_add_to_cart" data-product_id="${p.id}" data-product_sku="" aria-label="Add to cart: &ldquo;${name}&rdquo;" rel="nofollow" data-success_message="&ldquo;${name}&rdquo; has been added to your cart">Add to cart</a>	<span id="woocommerce_loop_add_to_cart_link_describedby_${p.id}" class="screen-reader-text">
			</span>
</div></li>
`;
}

function galleryItem(img, i) {
  const full = img.file;
  const srcset = [...img.sizes.map((s) => `${sized(full, s)} ${s}w`), `${full} ${img.w}w`].join(', ');
  const main = img.sizes.includes(600) ? sized(full, 600) : full;
  const alt = esc(img.alt);
  return `<div data-thumb="${sized(full, 100)}" data-thumb-alt="${alt}" data-thumb-srcset="${srcset}"  data-thumb-sizes="(max-width: 100px) 100vw, 100px" class="woocommerce-product-gallery__image">` +
    `<a href="${full}"><img loading="lazy" width="600" height="600" src="${main}" class="${i === 0 ? 'wp-post-image' : ''}" alt="${alt}" data-caption="" data-src="${full}" data-large_image="${full}" data-large_image_width="${img.w}" data-large_image_height="${img.w}" decoding="async" srcset="${srcset}" sizes="(max-width: 600px) 100vw, 600px" /></a></div>`;
}

function buildContent(p, route) {
  let c = TEMPLATE.content;
  // 1. Lift out everything that is this product's own, leaving a marker.
  c = replaceInner(c, /<div class="woocommerce-product-details__short-description">/, '%%SHORT%%', 'short description');
  c = replaceInner(c, /<div class="woocommerce-product-gallery__wrapper">/, '%%GALLERY%%', 'gallery');
  for (const name of ['description', 'specifications_tab', 'faqs_tab']) {
    c = replaceInner(c, new RegExp(`<div class="woocommerce-Tabs-panel woocommerce-Tabs-panel--${name}[^"]*"[^>]*>`), `%%${name}%%`, `${name} panel`);
  }
  c = must(c, /(<section class="related products">[\s\S]*?<ul class="products[^"]*">)[\s\S]*?(<\/ul>)/, '$1%%RELATED%%$2', 'related grid');

  // 2. What is left is the shared template; rename the product in it.
  c = c.split(esc(T.title)).join(esc(p.title))
    .split(T.slug).join(p.slug)
    .split(T.name).join(esc(p.name))
    .split(T.id).join(p.id);
  if (LEFTOVER.test(c)) throw new Error(`newproducts: template product left in the body of ${route}: ${LEFTOVER.exec(c)[0]}`);

  // 3. Put this product's own parts in.
  const faqs = p.faqs.map((f, i) => `<h3>${i + 1}. ${esc(f.q)}</h3>\n<p>${f.a}</p>`).join('\n');
  const fill = {
    SHORT: `\n\t<p>${p.short}</p>\n`,
    GALLERY: `\n\t\t${p.images.map(galleryItem).join('')}\t`,
    // One wrapper, as the added sections on the captured pages have: a plugin
    // stylesheet shrinks every direct child of the panel to its content width,
    // which would leave the tables narrow.
    description: `\n\t\t\t\t\n\t<h2>Description</h2>\n\n<div class="tbb-anchor-section">${p.descriptionHtml}</div>\n\t\t\t`,
    specifications_tab: `\n\t\t\t\t${p.specsHtml}\n\t\t\t`,
    faqs_tab: `\n\t\t\t\t${faqs}\n\t\t\t`,
    RELATED: '\n' + p.related.map((slug) => tile(slug, { route, style: 'related' })).join(''),
  };
  for (const [key, html] of Object.entries(fill)) {
    if (c.split(`%%${key}%%`).length !== 2) throw new Error(`newproducts: marker ${key} missing on ${route}`);
    c = c.replace(`%%${key}%%`, () => html);
  }
  return c;
}

function buildHead(p, url) {
  const img = p.images[0];
  // No aggregateRating and no review: a product nobody has reviewed must not
  // claim a rating. The price here is only a placeholder in the shape the
  // capture uses; applySchemaPrice() and refreshOffers() write the real offer,
  // the same one every other product carries.
  const product = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    '@id': `${url}#Product`,
    url,
    name: p.name,
    sku: p.id,
    description: p.description,
    offers: {
      '@type': 'Offer',
      availability: 'https://schema.org/InStock',
      price: String(bySlug[p.slug].price),
      priceCurrency: 'USD',
      url,
      priceValidUntil: '2000-01-01T00:00:00+00:00',
    },
    mpn: p.id,
    brand: { '@type': 'Brand', name: 'The Burger Boxes' },
    image: p.images.map((i, n) => ({
      '@type': 'ImageObject',
      ...(n === 0 ? { '@id': `${url}#primaryimage` } : {}),
      url: SITE + i.file,
      width: String(i.w),
      height: String(i.w),
      caption: i.alt,
    })),
  };
  const ld = JSON.stringify([product]).replace(/<\/script/gi, '<\\/script');

  let h = TEMPLATE.head;
  h = must(h, /(<script type="application\/ld\+json" class="saswp-schema-markup-output">)[\s\S]*?(<\/script>)/, (_, a, b) => `${a}\n${ld}\n${b}`, 'product JSON-LD');
  h = must(h, /<title>[\s\S]*?<\/title>/, () => `<title>${esc(p.title)}</title>`, 'title');
  h = must(h, /(<meta name="description" content=")[^"]*(")/, (_, a, b) => a + esc(p.description) + b, 'meta description');
  h = must(h, /(<meta property="og:title" content=")[^"]*(")/, (_, a, b) => a + esc(p.title) + b, 'og:title');
  h = must(h, /(<meta property="og:description" content=")[^"]*(")/, (_, a, b) => a + esc(p.description) + b, 'og:description');
  h = must(h, /(<meta property="article:modified_time" content=")[^"]*(")/, (_, a, b) => a + p.published + b, 'modified time');
  h = must(h, /(<meta property="og:image" content=")[^"]*(")/, (_, a, b) => a + SITE + img.file + b, 'og:image');
  h = must(h, /(<meta property="og:image:width" content=")[^"]*(")/, (_, a, b) => a + img.w + b, 'og:image:width');
  h = must(h, /(<meta property="og:image:height" content=")[^"]*(")/, (_, a, b) => a + img.w + b, 'og:image:height');
  h = h.split(T.slug).join(p.slug);
  assertClean(h, [ld, esc(p.title), esc(p.description)], `the head of ${p.slug}`);
  return h;
}

function buildTail(p) {
  let t = TEMPLATE.bodyTail;
  t = must(t, /"post":\{"id":1359,"title":"[^"]*","excerpt":"(?:[^"\\]|\\.)*"/,
    () => `"post":{"id":${p.id},"title":"${encodeURIComponent(p.title)}","excerpt":${JSON.stringify(p.short)}`, 'elementor post config');
  t = t.replace(/("featuredImage":")[^"]*(")/, (_, a, b) => a + SITE + p.images[0].file + b);
  t = must(t, /var glaGtagData = \{[^\n]*\};/,
    () => `var glaGtagData = {"currency_minor_unit":"2","products":{"${p.id}":{"name":${JSON.stringify(p.name)},"price":${bySlug[p.slug].price}}}};`, 'gtag product data');
  t = t.split(T.slug).join(p.slug);
  assertClean(t, [JSON.stringify(p.short), encodeURIComponent(p.title)], `the tail of ${p.slug}`);
  return t;
}

/** Page records for the new products, in the shape pages.json uses. */
export function newProductPages() {
  return products.map((p) => {
    if (!bySlug[p.slug]) throw new Error(`newproducts: ${p.slug} is not in catalogue.json`);
    if (pages[`product__${p.slug}`]) throw new Error(`newproducts: ${p.slug} already exists in the capture`);
    if (p.images.length < 2) throw new Error(`newproducts: ${p.slug} needs at least two photos`);
    if (p.faqs.length < 10) throw new Error(`newproducts: ${p.slug} needs at least ten FAQs`);
    const route = `/product/${p.slug}/`;
    const url = SITE + route;
    const join = JSON.parse(TEMPLATE.joinchatSettings);
    join.message_send = `Hi The Burger Boxes! I need more info about ${p.name} ${url}`;
    return {
      slug: `product__${p.slug}`,
      route,
      url,
      bodyClass: TEMPLATE.bodyClass.replace(`postid-${T.id}`, `postid-${p.id}`),
      head: buildHead(p, url),
      content: buildContent(p, route),
      joinchatSettings: JSON.stringify(join),
      chromeDiff: TEMPLATE.chromeDiff,
      bodyOpen: TEMPLATE.bodyOpen,
      bodyTail: buildTail(p),
    };
  });
}

// Where the new products are linked from. Category and catalog grids list all
// of them; each product page below gains four of them in its Related grid.
const CATEGORY_ROUTE = '/product-category/complementary-food-packaging/';
const RELATED_ON = {
  '/product/french-fries-boxes/': ['kids-meal-boxes', 'popcorn-boxes', 'taco-boxes', 'pizza-boxes'],
  '/product/salad-bowls/': ['soup-containers', 'noodle-boxes', 'pizza-boxes', 'taco-boxes'],
  '/product/chicken-nugget-boxes/': ['kids-meal-boxes', 'popcorn-boxes', 'noodle-boxes', 'soup-containers'],
  '/product/custom-combo-boxes/': ['kids-meal-boxes', 'pizza-boxes', 'taco-boxes', 'popcorn-boxes'],
  '/product/food-delivery-boxes/': ['noodle-boxes', 'soup-containers', 'pizza-boxes', 'taco-boxes'],
};

/** Add the new products' tiles to the grids that should list them. */
export function addNewProductTiles(html, route) {
  if (route === CATEGORY_ROUTE || route === '/products/') {
    const start = html.indexOf('<ul class="products columns-');
    const end = start === -1 ? -1 : html.indexOf('</ul>', start);
    if (end === -1) throw new Error(`newproducts: product grid not found on ${route}`);
    const have = (html.slice(start, end).match(/<li class="/g) || []).length;
    const tiles = products.map((p, i) => tile(p.slug, { route, style: 'archive', pos: have + i + 1 })).join('');
    return html.slice(0, end) + tiles + html.slice(end);
  }
  const extra = RELATED_ON[route];
  if (extra) {
    const m = /<section class="related products">[\s\S]*?<ul class="products[^"]*">/.exec(html);
    const end = m ? html.indexOf('</ul>', m.index + m[0].length) : -1;
    if (end === -1) throw new Error(`newproducts: related grid not found on ${route}`);
    return html.slice(0, end) + extra.map((slug) => tile(slug, { route, style: 'related' })).join('') + html.slice(end);
  }
  return html;
}
