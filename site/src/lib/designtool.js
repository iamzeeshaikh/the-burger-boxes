// The "Design Your Custom Burger Box" section, server-rendered as a string so
// it can sit anywhere inside captured content: above the product grid on the
// homepage, below the grid on category archives, after the tabs on product
// pages. public/design-tool.js builds the steps when the section nears the
// viewport. Copy rules: no tool jargon in the heading, product photos on the
// options -- see src/lib/onpage.js for where it is placed.
import { SITE_KEY } from './protect.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const custom = (name) => (/^custom\b/i.test(name) ? name.replace(/^custom\s+/i, 'Custom ') : `Custom ${name}`);

export function designTool({ route, name }) {
  let attrs, title, intro;
  if (route === '/') {
    attrs = 'data-home';
    title = 'Design Your Custom Burger Box';
    intro = 'Pick the box, set the size, board, print and finish, add your logo and send it for a free quote with a digital proof. Takes about a minute.';
  } else if (route.startsWith('/product/')) {
    attrs = `data-product="${esc(route)}"`;
    title = `Design Your ${custom(name)}`;
    intro = `Set the size, board, printing and finish for your ${name.replace(/^custom\s+/i, '').toLowerCase()}, add your artwork, and get a free quote with a digital proof before anything is printed.`;
  } else {
    const slug = route.match(/^\/product-category\/([^/]+)\/$/)?.[1] || '';
    attrs = `data-category="${esc(slug)}"`;
    title = `Design Your ${custom(name)}`;
    intro = 'Not sure which one to pick? Start with a box from this range, set your size, board and print, add your logo, and get a free quote with a digital proof.';
  }
  return `<section class="tbb-dt" id="design-your-box" data-dt ${attrs} data-sitekey="${esc(SITE_KEY)}" aria-labelledby="tbb-dt-title">`
    + `<div class="tbb-dt-head"><h2 id="tbb-dt-title">${esc(title)}</h2><p>${esc(intro)}</p></div>`
    + `<div class="tbb-dt-app"><div class="tbb-dt-wait"><p>Choose your box, size, board, printing, finish and quantity, add your logo, and send it for a free quote. `
    + `If this section does not load, <a href="/contact-us/">request your free quote here</a>.</p></div></div>`
    + `</section>`;
}

export const DESIGN_TOOL_SCRIPT = '<script src="/design-tool.js?v=1" defer></script>';
