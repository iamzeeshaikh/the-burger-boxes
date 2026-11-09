// Owner rule 2026-11-08: state the minimum order (MOQ 100 boxes, the smallest
// quantity the cart accepts) instead of "low minimums", "no minimum", "flexible
// MOQ", "short runs" or a 500-unit figure, and show prices only as "Starting
// from $0.20 per box". Applied to the captured content at render time like the
// other on-page fixes, so pages.json stays the byte-identical capture. The
// policy pages are frozen and are skipped.
const A = "(?:’|&#8217;|&rsquo;|')"; // apostrophe as captured

export const POLICY_ROUTES = new Set(['/privacy-policy/', '/refund_returns/', '/terms-conditions/']);

const R = (src, to, flags = 'g') => [new RegExp(src, flags), to];

export const MOQ_SWEEP = [
  R('Low Minimum Order Quantity', 'Minimum Order Quantity: 100'),
  R('Our standard MOQs range from 100 to 500,000 units depending on material and style, with competitive pricing and discounts for larger volumes\\.',
    'Yes. The minimum order (MOQ) is 100 boxes, starting from $0.20 per box; larger or custom runs are quoted per job.'),
  R('Low minimum order quantity for wholesale', 'Minimum order quantity: 100 boxes'),
  R('Flexible MOQ for startups', 'MOQ 100 boxes'),
  R('Yes, the minimum order quantity may vary depending on your customization needs\\.', 'Yes. The minimum order (MOQ) is 100 boxes.'),
  R('Our standard MOQ is 100 units, but we can handle both small and large runs depending on your needs\\.', 'Our MOQ is 100 units; larger or custom runs are quoted per job.'),
  R('Suitable for sample runs, small batches, or limited editions\\.', 'Minimum order 100 boxes, suitable for limited editions.'),
  R('We understand that businesses come in all sizes, so we offer flexible minimum order quantities\\.', 'Yes. The minimum order (MOQ) is 100 boxes.'),
  R('Our minimum order quantity depends on the size, material, and printing complexity you select\\.', 'The minimum order (MOQ) is 100 boxes.'),
  R(`Please contact us with your specifications, and we${A}ll provide the MOQ for your custom order\\.`, 'Larger or custom runs are quoted per job.'),
  R('We have a low MOQ for wholesale orders, making it easy for businesses of all sizes to purchase our boxes\\.', 'Yes. The minimum order (MOQ) is 100 boxes, so businesses of all sizes can buy wholesale.'),
  R('Small cafes can order short runs, while big chains ask for bulk cartons\\.', 'Small cafes can order from the 100-box minimum, while big chains ask for bulk cartons.'),
  R('Short runs are possible for small sellers or food trucks\\.', 'The minimum order is 100, which suits small sellers and food trucks.'),
  R('MOQ Based on Customization', 'MOQ 100 Boxes'),
  R('Yes, the minimum order quantity varies depending on the level of customization\\.', 'Yes. The minimum order (MOQ) is 100 boxes.'),
  R('The minimum order quantity for our Cardboard Burger Boxes is 500 units\\.', 'The minimum order quantity for our Cardboard Burger Boxes is 100 units.'),
  R('Low setup cost for small runs', 'Minimum order 100 boxes'),
  R(`We have a minimum order quantity, but it${A}s quite low to accommodate small businesses and startups\\.`, 'Our minimum order (MOQ) is 100 boxes, which suits small businesses and startups.'),
  R('Yes, we offer flexible MOQs to support small businesses, seasonal promotions, and limited-run product launches\\.', 'Yes. The minimum order (MOQ) is 100 boxes, which suits small businesses, seasonal promotions and product launches.'),
  R('We offer flexible MOQs to support both small shops and large chains\\. Minimums vary based on printing style and box size\\.', 'The minimum order (MOQ) is 100 boxes for both small shops and large chains.'),
  R('We offer flexible MOQs to support both small shops and large chains\\.', 'The minimum order (MOQ) is 100 boxes for both small shops and large chains.'),
  R('Minimums vary based on printing style and box size\\.', 'Larger or custom runs are quoted per job.'),
  R('Our minimum order quantity is typically 500 units, but you can contact us to discuss special requirements\\.', 'The minimum order (MOQ) is 100 boxes; larger or custom runs are quoted per job.'),
  R('minimum order quantity is typically 500 units', 'minimum order quantity is 100 units'),
  R(`We offer flexible MOQs suited for small caf(?:é|&eacute;|e)s and large chains\\.`, 'The minimum order (MOQ) is 100 cups for small cafés and large chains.'),
  R('Custom printed boxes no minimum For Branding Beginners', 'Custom Printed Boxes From a 100-Box Minimum For Branding Beginners'),
  R('Custom printed boxes no minimum helps them order small quantities and test designs\\.', 'A minimum order of 100 boxes helps them order small quantities and test designs.'),
  R('<li>Short Runs</li>|>Short Runs<', (m) => m.replace('Short Runs', 'MOQ 100 Boxes')),
  R('Small orders allowed', 'Minimum order 100 boxes'),
  R('Yes, small businesses and home kitchens order short runs for daily sales\\.', 'Yes. The minimum order is 100 boxes, which suits small businesses and home kitchens.'),
  R(`Yes, small caf(?:é|&eacute;|e)s and food trucks can request short runs\\.`, 'Yes. The minimum order is 100 boxes, which suits small cafés and food trucks.'),
  R('Low MOQ for startups', 'MOQ 100 boxes'),
  R('Custom printed food boxes no minimum allow startup kitchens to order a small batch while testing new menu items\\.', 'A minimum order of 100 boxes lets startup kitchens order a small batch while testing new menu items.'),
  R('Custom printed food boxes no minimum helps sellers test branding, menu sizes, artwork, and customer feedback\\.', 'A minimum order of 100 boxes helps sellers test branding, menu sizes, artwork, and customer feedback.'),
  R('Low minimum order<', 'Minimum order 100 boxes<'),
  R('Our MOQ is low, allowing businesses of all sizes to place wholesale orders without hassle\\.', 'Our MOQ is 100 boxes, so businesses of all sizes can place wholesale orders without hassle.'),
  R('Cost-effective for sample or test runs', 'Starting from $0.20 per box'),
  R('Based on customization needs \\(contact for exact MOQ\\)', 'MOQ 100 boxes'),
  R('Lower MOQs for startups, higher volumes for enterprise orders', 'MOQ 100 boxes for startups, higher volumes for enterprise orders'),
  R('The minimum order quantity depends on the level of customization required\\.', 'The minimum order (MOQ) is 100 boxes.'),
  R('Ideal for short runs and small businesses', 'Ideal for small businesses, from a 100-box minimum'),
  R('Low minimum order quantities to support small and startup businesses\\.', 'A 100-box minimum order to support small and startup businesses.'),
  R('\\(as low as \\$0\\.12 per unit depending on design &(?:amp;)? specs\\)', '(starting from $0.20 per box)'),
  R('Low MOQ with bulk pricing', 'MOQ 100 boxes'),
  R('With low minimum order quantities, businesses of all sizes can benefit from our wholesale packaging services\\.', 'With a minimum order of 100 boxes, businesses of all sizes can benefit from our wholesale packaging services.'),
  R('Yes, the minimum order quantity varies based on the level of customization\\.', 'Yes. The minimum order (MOQ) is 100 boxes.'),
  R('MOQ 500 units', 'MOQ 100 units'),
  R('>Flexible MOQ<', '>MOQ 100 boxes<'),
  R('>MOQ flexibility<', '>MOQ 100 boxes<'),
  R('Our MOQ depends on material, size, and print method\\. Typically, orders start from <strong([^>]*)>100–500 units</strong> \\(or higher for coated or specialty finishes\\)\\.',
    'Our MOQ is <strong$1>100 boxes</strong> in any material, size, or print method.'),
  R('Our MOQ depends on material, size, and print method\\.', 'Our MOQ is 100 boxes in any material, size, or print method.'),
  R('Contact us for the exact MOQ based on your design\\.', 'Larger or custom runs are quoted per job.'),
  R('Test runs available', 'MOQ 100 boxes'),
  R('We have a minimum order quantity \\(MOQ\\) to ensure efficient production\\.', 'Our minimum order quantity (MOQ) is 100 boxes.'),
  R('Please contact us for the current MOQ details\\.', 'The unit price falls as the quantity goes up.'),
  R('Minimum order quantity varies based on customization and order volume', 'Minimum order quantity: 100 boxes'),
  R('The minimum order quantity varies based on customization requirements\\.', 'The minimum order (MOQ) is 100 boxes.'),
  R('Low minimum order for smaller businesses', 'Minimum order 100 boxes for smaller businesses'),
  R('Short runs with clear visuals', 'MOQ 100 boxes, clear visuals'),
];

export function applyMoqSweep(html, route) {
  if (POLICY_ROUTES.has(route)) return html;
  let out = html;
  for (const [re, to] of MOQ_SWEEP) out = out.replace(re, to);
  return out;
}
