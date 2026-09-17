// Build gate for merchant-eligible Product markup.
//
// The failure this exists to prevent is a silent one. An Offer whose
// priceValidUntil has passed is dropped by Google, the Product it belongs to
// stops being merchant-eligible, and nothing anywhere says so: the page renders
// the same, Search Console reports no error, the listings just stop appearing.
// The site shipped with that date frozen at capture time, so it was always
// going to happen -- the only question was which month.
//
// So the date is now computed (see ./schema.js) and this runs on every build to
// prove it, alongside the rest of what an Offer has to carry to be read at all.
// Anything wrong throws, and `astro build` fails, which is the point: a broken
// offer must never be deployable again.
//
// It also asserts the price is on the page a human sees. A page whose markup
// claims a price it never displays is the mismatch Merchant Center calls
// "Misrepresentation" -- it suspended a sibling site in this portfolio for
// exactly that in August 2026.

/** How close to expiry is already too close. A build must outlive its date. */
const MIN_DAYS_VALID = 30;

// What Google reads in `availability`. schema.org defines more -- MadeToOrder
// among them, which sibling sites were found using and which Google does not
// support, dropping the offer as surely as an expired date would.
const AVAILABILITY = new Set([
  'https://schema.org/InStock',
  'https://schema.org/OutOfStock',
  'https://schema.org/PreOrder',
  'https://schema.org/BackOrder',
  'https://schema.org/SoldOut',
  'https://schema.org/LimitedAvailability',
  'https://schema.org/OnlineOnly',
  'https://schema.org/InStoreOnly',
  'https://schema.org/Discontinued',
]);

const CONDITION = new Set([
  'https://schema.org/NewCondition',
  'https://schema.org/UsedCondition',
  'https://schema.org/RefurbishedCondition',
  'https://schema.org/DamagedCondition',
]);

const LD = /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g;

const isType = (node, name) => (Array.isArray(node['@type'])
  ? node['@type'].includes(name)
  : node['@type'] === name);

/** Every object carrying an @type anywhere in a JSON-LD document. */
function nodes(json, out = []) {
  if (Array.isArray(json)) { json.forEach((x) => nodes(x, out)); return out; }
  if (json && typeof json === 'object') {
    if (json['@type']) out.push(json);
    Object.values(json).forEach((x) => nodes(x, out));
  }
  return out;
}

/** The Product nodes in a rendered head, wherever in the graph they sit. */
export function productNodes(head) {
  const found = [];
  for (const block of String(head).matchAll(LD)) {
    let parsed;
    try {
      parsed = JSON.parse(block[1]);
    } catch (e) {
      throw new Error(`JSON-LD in the head does not parse: ${e.message}`);
    }
    found.push(...nodes(parsed).filter((n) => isType(n, 'Product')));
  }
  return found;
}

/**
 * Fail the build on any Product offer that would not be read.
 *
 * Called from the layout, so it covers every route that renders a head --
 * product pages, the category archives that inline a priced Product per tile,
 * and anything added later -- rather than a list of routes someone has to
 * remember to extend.
 */
export function assertOffers(head, route) {
  const products = productNodes(head);
  if (!products.length) return 0;

  const bad = (msg) => { throw new Error(`${route}: ${msg}`); };
  const now = Date.now();
  let count = 0;

  for (const product of products) {
    const offers = [].concat(product.offers || []);
    if (!offers.length) bad(`Product "${product.name || product['@id']}" has no offers`);

    for (const offer of offers) {
      count += 1;
      const where = `offer for "${product.name || product['@id']}"`;

      const until = Date.parse(offer.priceValidUntil);
      if (!offer.priceValidUntil || Number.isNaN(until)) {
        bad(`${where} has no usable priceValidUntil (${offer.priceValidUntil})`);
      }
      const days = (until - now) / 86400000;
      if (days < MIN_DAYS_VALID) {
        bad(`${where} has priceValidUntil ${offer.priceValidUntil}, ` +
          `${days < 0 ? 'already past' : `only ${Math.floor(days)} days out`}. ` +
          'It must be computed from the build date -- see refreshOffers() in ' +
          'src/lib/schema.js -- never written as a literal.');
      }

      if (!(Number(offer.price) > 0)) bad(`${where} has price "${offer.price}"`);
      if (!/^[A-Z]{3}$/.test(offer.priceCurrency || '')) {
        bad(`${where} has priceCurrency "${offer.priceCurrency}"`);
      }
      if (!AVAILABILITY.has(offer.availability)) {
        bad(`${where} has availability "${offer.availability}", which Google does not read`);
      }
      if (!CONDITION.has(offer.itemCondition)) {
        bad(`${where} has itemCondition "${offer.itemCondition}"`);
      }
      if (!/^https:\/\/theburgerboxes\.com\//.test(offer.url || '')) {
        bad(`${where} has url "${offer.url}"`);
      }
    }
  }
  return count;
}

/**
 * Fail the build if a priced page never prints its price.
 *
 * Checked against the markup a visitor gets with the JSON-LD and the scripts
 * taken out, so the offer cannot satisfy it by describing itself.
 */
export function assertPriceVisible(head, body, route, rendered) {
  if (!productNodes(head).length) return;

  const text = String(body)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');

  if (!text.includes(rendered)) {
    throw new Error(`${route}: Product schema declares a price but the page body ` +
      `never shows ${rendered}. A priced offer on a page with no visible price is ` +
      'the Merchant Center "Misrepresentation" shape.');
  }
}
