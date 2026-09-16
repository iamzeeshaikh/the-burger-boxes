// Google Analytics 4. The captured WordPress head already loads gtag.js for the
// Google Ads tag (AW-16676761289) with a consent-mode default, so this block
// only has to add the GA4 property; gtag() and dataLayer are shared.
// Emitted from one constant because the site has two renderers -- Shell.astro
// and the plain-JS twin in shell.js -- and scripts/audit-shell.mjs asserts they
// produce byte-identical documents.
export const GA4_ID = 'G-49QLK3ZNLR';

export const GA4_TAG =
  `\n<!-- Google tag (gtag.js) - GA4 -->\n` +
  `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA4_ID}"></script>\n` +
  `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}` +
  `gtag('js',new Date());gtag('config','${GA4_ID}');</script>\n`;
