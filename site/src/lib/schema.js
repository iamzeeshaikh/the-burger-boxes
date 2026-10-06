// Structured data the WordPress site never emitted.
//
// Two things every product page already shows a human but told a machine
// nothing about: the breadcrumb trail rendered in #crumbs, and the fifteen
// questions and answers in the FAQ tab, marked up as plain <h3>/<p>.
//
// Breadcrumbs are read by Google and shown in the result. The FAQ pairs no
// longer earn a rich result -- Google restricted those in 2023 -- but they are
// the part of these pages an answer engine can actually quote, and right now
// they read as undifferentiated prose. Both are derived from the page's own
// markup rather than authored again, so they cannot drift from what a visitor
// sees.

const SITE = 'https://theburgerboxes.com';

// The two profiles the header links on every page.
export const SAME_AS = [
  'https://www.facebook.com/theburgerboxes/',
  'https://www.linkedin.com/company/105122863/',
];

const text = (html) => String(html)
  .replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#0?39;|&#8217;|&rsquo;/g, '’')
  .replace(/&nbsp;/g, ' ').replace(/&#8211;|&ndash;/g, '–')
  .replace(/&#\d+;/g, '')
  .replace(/\s+/g, ' ')
  .trim();

/**
 * The contents of one WooCommerce tab panel.
 *
 * Matching to the first `</div>` looked fine on the pages whose FAQ answers are
 * bare <h3>/<p> and silently returned nothing on the ten whose panel wraps its
 * content in a div, so the divs are balanced instead.
 */
function tabPanel(content, name) {
  const open = new RegExp(
    `<div class="woocommerce-Tabs-panel woocommerce-Tabs-panel--${name}[^"]*"[^>]*>`);
  const m = open.exec(content);
  if (!m) return null;

  const from = m.index;
  const re = /<div\b[^>]*>|<\/div>/g;
  re.lastIndex = from;
  let depth = 0;
  for (let t = re.exec(content); t; t = re.exec(content)) {
    depth += t[0] === '</div>' ? -1 : 1;
    if (depth === 0) return content.slice(from + m[0].length, t.index);
  }
  return null;
}

/** The trail rendered in #crumbs, in order. */
export function breadcrumbList(content) {
  const block = /<div id="crumbs"[\s\S]*?<\/div>\s*<\/div>/.exec(content);
  if (!block) return null;

  const items = [];
  for (const m of block[0].matchAll(/<a href="([^"]+)"[^>]*>\s*<span[^>]*>([\s\S]*?)<\/span>\s*<\/a>/g)) {
    const name = text(m[2]);
    if (name) items.push({ url: m[1], name });
  }
  if (items.length < 2) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}

/** The Q&A pairs in the product page's FAQ tab. */
export function faqPage(content, route) {
  const body = tabPanel(content, 'faqs_tab');
  if (!body) return null;

  // The FAQ tab comes in three shapes across the catalogue: <h3>1. Question?</h3>
  // on most pages, <ul><li><strong>Question</strong></li></ul> on ten of them,
  // and <p><strong>1. Question</strong></p> on one; on some the <strong> is
  // followed by the answer inside the same <li> rather than closing it.
  // Reading only the first shape
  // looked like a clean 59-of-69 rather than a parser quietly missing a format,
  // so all three are matched and the result is asserted below.
  const QUESTION = new RegExp([
    '<h3[^>]*>([\\s\\S]*?)<\\/h3>',
    '<li[^>]*>\\s*<strong[^>]*>([\\s\\S]*?)<\\/strong>',
    '<p[^>]*>\\s*<strong[^>]*>([\\s\\S]*?)<\\/strong>\\s*<\\/p>',
  ].join('|'), 'g');

  const marks = [];
  for (const m of body.matchAll(QUESTION)) {
    const q = text(m[1] ?? m[2] ?? m[3]).replace(/^\d+[.)]\s*/, '');
    if (q.length <= 8) continue;
    // An <h3> inside the FAQ tab is a question by construction. <strong> is
    // not -- it is also how these pages bold a lead-in mid-answer -- so there
    // it has to look like one. Requiring the question mark of both dropped 22
    // pages whose headings simply do not end in one.
    const isHeading = m[1] !== undefined;
    if (isHeading || q.endsWith('?')) marks.push({ q, at: m.index, end: m.index + m[0].length });
  }

  const pairs = [];
  for (let i = 0; i < marks.length; i += 1) {
    const until = i + 1 < marks.length ? marks[i + 1].at : body.length;
    const between = body.slice(marks[i].end, until);
    // Usually the answer is one or more <p>; on a couple of pages it is bare
    // text sitting beside the question inside the same <li>, so fall back to
    // everything between this question and the next.
    const paras = [...between.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)]
      .map((x) => text(x[1])).filter(Boolean).join(' ');
    const a = paras || text(between);
    // A question with no answer is worse than no markup at all.
    if (a.length > 20) pairs.push({ q: marks[i].q, a });
  }
  if (pairs.length < 2) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': SITE + route + '#faq',
    mainEntity: pairs.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };
}

/**
 * Who this business is.
 *
 * The captured markup carries an Organization node with a name, a URL and an
 * empty sameAs, on eighteen of a hundred and eighteen pages. That is enough for
 * a crawler to know the site has an owner and not enough for anything to say
 * who it is. An answer engine asked "who supplies custom burger boxes" needs the
 * entity resolved: a name, a place, a way to make contact.
 *
 * Every value here is already published on the site -- the contact block prints
 * the address and phone, the footer the email, the header the logo. Nothing is
 * asserted that a visitor cannot read. sameAs lists the two profiles the header links.
 *
 * It reuses the @id the captured node already claims, so the two describe one
 * entity rather than two.
 */
export function organization() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': SITE + '#Organization',
    name: 'The Burger Boxes',
    url: SITE + '/',
    logo: SITE + '/wp-content/uploads/2024/08/Burger-Boxes-1.png',
    image: SITE + '/wp-content/uploads/2024/08/Burger-Boxes-1.png',
    description: 'Custom burger boxes and food packaging printed to order at wholesale ' +
      'prices for restaurants, cafes, food trucks, takeaways and caterers.',
    email: 'info@theburgerboxes.com',
    telephone: '+1-503-461-4788',
    // The header links both profiles on every page.
    sameAs: SAME_AS,
    address: {
      '@type': 'PostalAddress',
      streetAddress: '409 N 7th Ave Unit #529',
      addressLocality: 'Phoenix',
      addressRegion: 'AZ',
      postalCode: '85013',
      addressCountry: 'US',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'sales',
      telephone: '+1-503-461-4788',
      email: 'info@theburgerboxes.com',
      availableLanguage: 'English',
    },
  };
}

/** The site itself, on the homepage; the search box is the theme's /?s= endpoint. */
export function website() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': SITE + '/#website',
    url: SITE + '/',
    name: 'The Burger Boxes',
    publisher: { '@id': SITE + '#Organization' },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: SITE + '/?s={search_term_string}' },
      'query-input': 'required name=search_term_string',
    },
  };
}

/** Both blocks for one page, ready to drop into the head. */

export function schemaFor(page) {
  const blocks = [organization(), breadcrumbList(page.content)];
  if (page.route === '/') blocks.push(website());
  if (page.route.startsWith('/product/')) blocks.push(faqPage(page.content, page.route));

  return blocks.filter(Boolean).map((b) =>
    '<script type="application/ld+json">' +
    // a closing tag inside JSON would end the script element early
    JSON.stringify(b).replace(/<\/script/gi, '<\\/script') +
    '</script>').join('\n');
}

/**
 * Offer freshness.
 *
 * The capture froze WooCommerce's `priceValidUntil` at the moment the site was
 * crawled -- one fixed timestamp per product, roughly a year out from whenever
 * that product was last saved in WordPress. A static export never revisits it,
 * so those dates were counting down: the bulk of the catalogue expired on
 * 2026-11-13 and the rest on 2027-01-14.
 *
 * Google drops an Offer whose priceValidUntil has passed, and a Product with no
 * valid Offer stops being merchant-eligible. It fails silently -- no error in
 * Search Console, no change on the page, the listings simply stop. A sibling
 * site in this portfolio was found carrying dates that had expired in 2024 on
 * half its offers, months after the fact, with nobody the wiser.
 *
 * So the date is computed here rather than stored anywhere: build date plus one
 * year, recalculated on every deploy. There is no literal to go stale, and the
 * check in ./offercheck.js fails the build if one ever comes back.
 *
 * `itemCondition` is added in the same pass. The capture omitted it on all 123
 * offers; Google lists it among the fields it reads on a merchant listing, and
 * custom boxes printed to order are new goods, so the value is not a guess.
 */
const BUILD_TIME = new Date();

/** Build date + one year, in the same offset format the capture used. */
export const PRICE_VALID_UNTIL = (() => {
  const d = new Date(BUILD_TIME);
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d.toISOString().replace(/\.\d+Z$/, '+00:00');
})();

const ITEM_CONDITION = 'https://schema.org/NewCondition';

/** Build date, for Offer.validFrom. */
const VALID_FROM = BUILD_TIME.toISOString().replace(/\.\d+Z$/, '+00:00');

// The three optional Merchant-listing fields the Rich Results test flags.
// Values mirror the Merchant Center settings and /shipping-delivery/: free
// shipping to four countries, 7-10 business days handling, 3-5 in transit,
// and the 10-day by-mail return policy the account declares.
const COUNTRIES = ['US', 'GB', 'CA', 'AU'];
const OFFER_EXTRAS = {
  validFrom: VALID_FROM,
  shippingDetails: {
    '@type': 'OfferShippingDetails',
    shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'USD' },
    shippingDestination: COUNTRIES.map((c) => ({ '@type': 'DefinedRegion', addressCountry: c })),
    deliveryTime: {
      '@type': 'ShippingDeliveryTime',
      handlingTime: { '@type': 'QuantitativeValue', minValue: 7, maxValue: 10, unitCode: 'DAY' },
      transitTime: { '@type': 'QuantitativeValue', minValue: 3, maxValue: 5, unitCode: 'DAY' },
    },
  },
  hasMerchantReturnPolicy: {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: COUNTRIES,
    returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
    merchantReturnDays: 10,
    returnMethod: 'https://schema.org/ReturnByMail',
    returnFees: 'https://schema.org/FreeReturn',
    refundType: 'https://schema.org/FullRefund',
    merchantReturnLink: SITE + '/refund_returns/',
  },
};
const OFFER_EXTRAS_JSON = JSON.stringify(OFFER_EXTRAS).slice(1, -1);

/**
 * Refresh every Offer in a captured head.
 *
 * Deliberately a string rewrite rather than a parse-and-reserialise: the head
 * is kept byte-for-byte from WordPress so parity audits stay meaningful, and
 * the Product nodes carry aggregateRating and review blocks that must not be
 * touched. Rewriting only the two keys leaves every other byte -- including
 * every rating -- exactly as captured.
 *
 * Applied to all 76 pages that carry a Product node, which is the 69 product
 * pages plus the 7 product-category archives; the archives inline a full
 * priced Product per tile, so a fix aimed only at /product/ would have left
 * 54 of the 123 offers to expire.
 */
export function refreshOffers(head) {
  if (!head || !head.includes('"priceValidUntil"')) return head;
  return head
    // Re-applied below, so a head that already carries one cannot end up with
    // two. Nothing in the capture has one today.
    .replace(/,"itemCondition":"[^"]*"/g, '')
    .replace(/,"validFrom":"[^"]*"/g, '')
    .replace(/,"shippingDetails":\{.*?\}\]\}\}/g, '')
    .replace(/,"hasMerchantReturnPolicy":\{[^{}]*\}/g, '')
    .replace(/"priceValidUntil":"[^"]*"/g,
      `"priceValidUntil":"${PRICE_VALID_UNTIL}","itemCondition":"${ITEM_CONDITION}",${OFFER_EXTRAS_JSON}`);
}

/**
 * Strip the editor's paste residue.
 *
 * Nine product pages carry the markup ChatGPT's own interface wraps around a
 * reply -- `data-message-author-role="assistant"`, message ids, and its
 * Tailwind class soup -- pasted into WordPress along with the copy. None of it
 * renders (those classes do not exist here) but it is in every crawl of the
 * page, and `data-message-author-role="assistant"` says plainly where the copy
 * came from. The elements stay; only the residue goes, so nothing moves.
 */
const PASTE_NAMES = 'data-message-author-role|data-message-id|data-start|data-end' +
  '|data-sourcepos|data-col-size|data-is-last-node|data-is-only-node';
// The same attributes also survive inside the WooCommerce settings blob, where
// the excerpt is a JSON string and the quotes are escaped. Both quote pairs are
// removed together, so the JSON stays valid.
const PASTE_ATTRS = new RegExp(`\\s(?:${PASTE_NAMES})=(?:"[^"]*"|\\\\"[^"\\\\]*\\\\")`, 'g');
const PASTE_CLASSES = /\sclass="(?:[^"]*\b(?:dark:prose-invert|text-message|whitespace-pre-wrap|markdown prose|text-token-text-primary)\b[^"]*)"/g;

export function stripPasteResidue(html) {
  return html.replace(PASTE_ATTRS, '').replace(PASTE_CLASSES, '');
}

/**
 * One phone number on the site.
 *
 * The capture carried a second number, +1-929-2141-874: as the href behind a
 * link that displayed (503) 461-4788 in the header and footer, and as visible
 * body copy on the homepage and its four paginated copies. It is also not
 * dialable as written -- a US number groups 3-3-4, and that groups 3-4-3.
 *
 * The business uses (503) 461-4788, so every form of the other number is
 * replaced with it rather than only the one that was linked. Applied to the
 * head, the body, the chrome and the search index, so there is nowhere left
 * for it to survive.
 */
// (503) 358-0443 is the number the site displayed before 2026-09-01; the
// header and footer contact links still printed it while dialing the new one.
const OLD_TEL = /\(?503\)?[-\s.]?358[-\s.]?0443\b|\+?1?-?5033580443\b|\+?1?[-\s]?\(?929\)?[-\s]?2141[-\s]?874\b|\+?1?[-\s]?\(?929\)?[-\s]?214[-\s]?1874\b|9292141874/g;
const TEL_DISPLAY = '(503) 461-4788';
const TEL_HREF = 'tel:+15034614788';

export function normalizePhone(html) {
  if (!html) return html;
  // The site has one number, so every tel: href resolves to the same canonical
  // form. That also repairs the ones the capture carried with a raw space or a
  // leading %20 inside the URI -- tel:(503) 461-4788 and friends, on the contact
  // and policy pages, which are not reliably dialable.
  return html
    .replace(/href="tel:[^"]*"/g, `href="${TEL_HREF}"`)
    .replace(OLD_TEL, TEL_DISPLAY);
}
