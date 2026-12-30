// Mobile performance, 2026-10-06.
//
// Lighthouse (mobile, live homepage) read 47 with LCP 10.5s. Three things ate
// the budget, none of them the page's own markup: reCAPTCHA's 356 KB bundle
// loaded in <head> for a form 77% of the way down the page, gtag.js loaded
// twice (Ads tag in the capture, GA4 added later) plus Clarity, and the hero
// container starting at `elementor-invisible` so the largest element did not
// paint until Elementor's fadeInDown ran (see also [[project_cwv_playbook]]).
//
// Nothing here changes what a visitor can do: every third-party script still
// loads, on the first interaction or a few seconds after `load`, whichever
// comes first. reCAPTCHA loads when a form scrolls near the viewport.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// One small inline runtime: `__tbbDefer(fn)` runs fn on first interaction or
// 3.5s after load. Thank-you pages skip the delay so Ads conversions fire
// before the visitor leaves.
export const DEFER_RUNTIME =
  `<script>(function(){var w=window,d=document,done=false,q=[];` +
  `function run(){if(done)return;done=true;q.splice(0).forEach(function(f){try{f()}catch(e){}})}` +
  `w.__tbbDefer=function(f){done?f():q.push(f)};` +
  `if(w.__tbbNow){run();return}` +
  `function arm(){['pointerdown','keydown','touchstart'].forEach(function(e){w.addEventListener(e,run,{once:true,passive:true})});setTimeout(run,3500)}` +
  `if(d.readyState==='complete')arm();else w.addEventListener('load',arm)})();</script>\n`;

export const NOW_FLAG = `<script>window.__tbbNow=true;</script>\n`;

// Loads gtag.js once (GA4 id; the queued Ads config is honoured by the same
// library) and Clarity, both through the deferral above.
export const analyticsLoader = (ga4Id, clarityId) =>
  `<script>__tbbDefer(function(){var d=document,s=d.createElement('script');s.async=true;` +
  `s.src='https://www.googletagmanager.com/gtag/js?id=${ga4Id}';d.head.appendChild(s);` +
  `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};` +
  `t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;` +
  `y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,d,"clarity","script","${clarityId}");` +
  `});</script>\n`;

// reCAPTCHA. Elementor's form handler polls for window.grecaptcha every 350ms
// so it renders whenever the API arrives; the self-rendering `.g-recaptcha`
// widgets (category quote form, guarded policy forms) are rendered from the
// onload callback because `render=explicit` turns auto-render off.
export const RECAPTCHA_LOADER =
  `<script>(function(){var w=window,d=document,loaded=false;w.__tbbLoadRc=function(){load()};` +
  `function load(){if(loaded)return;loaded=true;var s=d.createElement('script');` +
  `w.__tbbLoadRc=load;` +
  `s.src='https://www.google.com/recaptcha/api.js?onload=__tbbRcReady&render=explicit';s.async=true;s.defer=true;d.head.appendChild(s)}` +
  `w.__tbbRcReady=function(){d.querySelectorAll('.g-recaptcha').forEach(function(el){if(el.querySelector('iframe')||el.getAttribute('data-rendered'))return;` +
  `el.setAttribute('data-rendered','1');try{grecaptcha.render(el,{sitekey:el.getAttribute('data-sitekey'),theme:el.getAttribute('data-theme')||'light',size:el.getAttribute('data-size')||'normal'})}catch(e){}})};` +
  `function arm(){var els=d.querySelectorAll('.g-recaptcha,.elementor-g-recaptcha');if(!els.length)return;` +
  // 2026-11-02: product pages put a form within 900px of the top, so the
  // observer fired at once and reCAPTCHA (5 chunks, ~900 KB) ate the main
  // thread during load (PSI mobile TBT 1.7s, LCP 12-16s). It now waits for
  // the visitor: first tap, key, scroll or focus. A form cannot be sent
  // without one of those, and the widget renders in under a second.
  `['pointerdown','keydown','touchstart','scroll','focusin','mousemove'].forEach(function(e){w.addEventListener(e,load,{once:true,passive:true})})}` +
  `if(d.readyState!=='loading')arm();else d.addEventListener('DOMContentLoaded',arm)})();</script>\n`;

const GTAG_SRC = /<script[^>]*src="https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=AW-[^"]*"[^>]*><\/script>\s*/g;
const RC_API = /<script[^>]*src="https:\/\/www\.google\.com\/recaptcha\/api\.js[^"]*"[^>]*><\/script>\s*/g;

const ZEEOPS = /<script src="(https:\/\/chat\.zeeops\.dev\/widget\.js[^"]*)"[^>]*>\s*<\/script>/;
const late = (m, src) =>
  `<script>__tbbDefer(function(){var s=document.createElement('script');s.src=${JSON.stringify(src)};document.body.appendChild(s)});</script>`;

/**
 * Drop the eager Ads gtag.js and reCAPTCHA api.js from a captured head or
 * footer, and load the ZeeOps chat widget (in the head on every page) late.
 */
export function stripEagerScripts(head) {
  return head.replace(GTAG_SRC, '').replace(RC_API, '').replace(ZEEOPS, late);
}

/** The WhatsApp widget's script, loaded through the deferral instead of at parse. */
export function deferJoinchat(bodyTail) {
  return bodyTail.replace(/<script[^>]*id="joinchat-js"[^>]*src="([^"]+)"[^>]*><\/script>/, late);
}

/**
 * The hero container on the homepage is captured as `elementor-invisible` with
 * a fadeInDown entrance, so the slide image -- the page's largest element --
 * is not an LCP candidate until the animation fires. Let it paint at frame 1.
 * Only the hero: the rest of the page keeps its entrance animations.
 */
export function paintHeroFirst(html) {
  return html.replace(
    /(<div[^>]*class="elementor-element elementor-element-03a6fa3 [^"]*?)\s*elementor-invisible([^"]*"[^>]*data-settings="[^"]*?)&quot;animation&quot;:&quot;fadeInDown&quot;/,
    '$1$2&quot;animation&quot;:&quot;none&quot;',
  );
}

// ---------------------------------------------------------------- WebP
// scripts/webp.mjs writes a .webp beside every referenced upload worth
// converting. At render time any upload URL with a sibling .webp is pointed at
// it; the originals stay on disk (and in the Merchant feed and JSON-LD), so a
// URL that has already been crawled still resolves.
// Resolved from the working directory, not import.meta.url: Astro bundles this
// module into dist/.prerender/ at build time, from where a relative path
// would point at nothing and every image would silently stay a JPEG.
const UPLOADS = [process.cwd(), path.join(process.cwd(), 'site'),
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')]
  .map((d) => path.join(d, 'public/wp-content/uploads'))
  .find((d) => fs.existsSync(d)) || '';

function listWebp(dir, out = new Set()) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) listWebp(p, out);
    else if (e.name.endsWith('.webp')) out.add('/wp-content/uploads/' + path.relative(UPLOADS, p).split(path.sep).join('/'));
  }
  return out;
}
const WEBP = listWebp(UPLOADS);

export function toWebp(html) {
  if (!html || !WEBP.size) return html;
  return html.replace(/(\/wp-content\/uploads\/[^"'\s)<>]+?)\.(?:jpe?g|png)\b/gi,
    (m, stem) => (WEBP.has(stem + '.webp') ? stem + '.webp' : m));
}

// ---------------------------------------------------------------- alt text
// The capture left the logo, social icons and trust/courier badges with
// alt="" (2026-11-02 audit). Name them from the file, nothing else changes.
const ALTS = [
  [/\/Burger-Boxes-1[.-]/, 'The Burger Boxes logo'],
  [/circle-linkedin/, 'The Burger Boxes on LinkedIn'],
  [/fb-icon/, 'The Burger Boxes on Facebook'],
  [/Secure-Site/, 'Secure site badge'],
  [/SSL-Badge/, 'SSL secured badge'],
  [/dmca-badge/, 'DMCA protected badge'],
  [/\/DHL\./, 'Ships with DHL'],
  [/\/FEDEX\./, 'Ships with FedEx'],
];
export function fillAlts(html) {
  if (!html) return html;
  return html.replace(/<img\b[^>]*>/g, (tag) => {
    if (!/\balt=""/.test(tag)) return tag;
    const src = tag.match(/\bsrc="([^"]+)"/)?.[1] || '';
    const hit = ALTS.find(([re]) => re.test(src));
    if (hit) return tag.replace(/\balt=""/, `alt="${hit[1]}"`);
    // Product thumbnails (the /products/ slider) are named after the product:
    // "Red-Burger-Boxes-1-300x300.jpg" -> "Red Burger Boxes".
    const file = src.match(/\/wp-content\/uploads\/\d{4}\/\d{2}\/([A-Za-z-]+?Boxes)(?:-\d+)*(?:-\d+x\d+)?\.(?:jpe?g|png|webp)$/)?.[1];
    return file ? tag.replace(/\balt=""/, `alt="${file.replace(/-/g, ' ')}"`) : tag;
  });
}
