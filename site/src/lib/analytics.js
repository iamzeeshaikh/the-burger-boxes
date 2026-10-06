// Google Analytics 4. The captured WordPress head already loads gtag.js for the
// Google Ads tag (AW-16676761289) with a consent-mode default, so this block
// only has to add the GA4 property; gtag() and dataLayer are shared.
// Emitted from one constant because the site has two renderers -- Shell.astro
// and the plain-JS twin in shell.js -- and scripts/audit-shell.mjs asserts they
// produce byte-identical documents.
import { analyticsLoader } from './perf.js';

export const GA4_ID = 'G-49QLK3ZNLR';

export const GA4_TAG =
  `\n<!-- Google tag (gtag.js) - GA4; the library itself loads through src/lib/perf.js -->\n` +
  `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}` +
  `gtag('js',new Date());gtag('config','${GA4_ID}');</script>\n` +
  // Conversion events (whatsapp_click, phone_call, email_click, lead_form_submit).
  `<script defer src="/ga4-events.js"></script>\n` +
  // The joinchat WhatsApp widget is a <div role="button"> that opens wa.me from
  // JS, so the click listener in ga4-events.js never sees a link. Send
  // whatsapp_click from its own open event instead, and cancel joinchat's
  // built-in gtag "generate_lead" call so the click is not counted twice.
  `<script>document.addEventListener('joinchat:open',function(e){if(typeof gtag==='function')gtag('event','whatsapp_click',{link_url:(e.detail&&e.detail.link)||'',link_text:'joinchat'});});` +
  `document.addEventListener('joinchat:event',function(e){e.preventDefault();});</script>\n`;

// Microsoft Clarity — heatmaps, session recordings, rage/dead clicks and form
// drop-off. Packaging-portfolio project yk7d21q01g. Emitted from the same
// constant as GA4 so both renderers stay byte-identical.
export const CLARITY_ID = 'yk7d21q01g';

// Clarity is loaded by the same deferred loader as gtag.js (src/lib/perf.js).
export const CLARITY_TAG = `<!-- Microsoft Clarity: loaded deferred, see src/lib/perf.js -->\n`;

// Everything the analytics layer adds to <head>, in one value. Both renderers
// print DEFER_RUNTIME at the top of the head, before any loader.
export const ANALYTICS_TAGS = GA4_TAG + CLARITY_TAG + analyticsLoader(GA4_ID, CLARITY_ID);
