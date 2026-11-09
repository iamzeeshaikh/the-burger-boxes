// /llms.txt -- a plain-text map of the site for AI answer engines.
//
// Built from the same data the pages are, so a new product or guide appears
// here without anyone remembering to add it.
import type { APIRoute } from 'astro';
import catalogue from '../data/catalogue.json';

const SITE = 'https://theburgerboxes.com';

const CATEGORIES: [string, string][] = [
  ['/product-category/boxes-by-type/', 'Burger boxes by type: clamshell, parcel, takeaway, window, foldable, trays, liners, wraps'],
  ['/product-category/boxes-by-material/', 'Burger boxes by material: kraft, cardboard, corrugated, bagasse, polystyrene'],
  ['/product-category/boxes-by-size/', 'Burger boxes by size: mini, slider, large, double, tall'],
  ['/product-category/boxes-by-color/', 'Burger boxes by color: black, brown, pink, red, white'],
  ['/product-category/boxes-by-customization/', 'Printed, branded, personalised and seasonal burger boxes'],
  ['/product-category/complementary-food-packaging/', 'Cups, fries boxes, trays, bowls and delivery bags'],
  ['/product-category/food-occasion-packaging/', 'Catering, combo and meal boxes'],
];

export const GET: APIRoute = () => {
  const guides = Object.entries(import.meta.glob('../data/blog/*.md', { eager: true }) as Record<string, any>)
    .map(([file, mod]) => ({ slug: file.split('/').pop()!.replace(/\.md$/, ''), ...mod.frontmatter }))
    .sort((a, b) => a.title.localeCompare(b.title));
  const products = Object.values((catalogue as any).products as Record<string, any>)
    .sort((a, b) => a.name.localeCompare(b.name));

  const body = [
    '# The Burger Boxes',
    '',
    '> US printer of custom burger boxes and food packaging for restaurants, food trucks, takeaways and caterers. ' +
      'Every box is printed to order: starting from $0.20 per box, minimum order (MOQ) 100 boxes, free design and free US shipping, ' +
      'production typically 7–10 business days after artwork approval.',
    '',
    'Contact: (503) 461-4788 · info@theburgerboxes.com · 409 N 7th Ave Unit #529, Phoenix, AZ 85013. ' +
      `Quotes: ${SITE}/contact-us/`,
    '',
    '## Key pages',
    `- [Custom burger boxes](${SITE}/): the full range and how ordering works`,
    `- [Burger box packaging](${SITE}/burger-box-packaging/): styles, board materials, sizes and finishes`,
    `- [Wholesale burger boxes](${SITE}/wholesale-burger-boxes/): pricing, minimums and what a quote needs`,
    `- [All products](${SITE}/products/)`,
    `- [Shipping and delivery](${SITE}/shipping-delivery/): free shipping, production and transit times, payment`,
    '',
    '## Categories',
    ...CATEGORIES.map(([p, d]) => `- [${d}](${SITE}${p})`),
    '',
    '## Guides',
    ...guides.map((g) => `- [${g.title}](${SITE}/${g.slug}/): ${g.description}`),
    '',
    '## Products',
    ...products.map((p) => `- [${p.name}](${p.url})`),
    '',
  ].join('\n');

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
