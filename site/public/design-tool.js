// "Design Your Custom Burger Box": a step-by-step order builder that ends in a
// quote request. No prices, no payment. Mounted into
// <section class="tbb-dt" data-dt data-product|data-category|data-home> by
// src/lib/designtool.js on the homepage, every category page and every product
// page. The catalog (photos per product) is fetched when the section nears the
// viewport; the request goes to /wp-admin/admin-ajax.php like every other form
// on the site (form_id "design-tool" in src/data/forms.json).
(() => {
const mounts = [...document.querySelectorAll('section.tbb-dt[data-dt]')];
if (!mounts.length) return;

const SIZES = [
  ['Mini', '4 × 4 × 2 in, sliders and kids meals'], ['Slider', '5 × 3 × 2.5 in, one or two sliders'],
  ['Standard', '5 × 5 × 3 in, a regular single burger'], ['Large', '6 × 6 × 3.5 in, quarter-pounders and stacked builds'],
  ['Double', '6.5 × 6.5 × 4 in, double patty with cheese'], ['Tall', '6 × 6 × 5 in, tower and loaded burgers'],
  ['XL', '7 × 7 × 4 in, oversized and challenge burgers'], ['Burger and chips', '8 × 5 × 2.5 in, burger plus a side'],
  ['Custom size', 'Enter your own dimensions'],
];
// Each material shows the product photo that best matches it.
const MATERIALS = [
  ['White SBS paperboard', 'Brightest print, sharpest detail', '/product/white-burger-boxes/'],
  ['Kraft paperboard', 'Natural brown, prints bold logos well', '/product/kraft-burger-boxes/'],
  ['Recycled kraft', 'Speckled surface, recycled story', '/product/recycled-kraft-burger-boxes/'],
  ['Corrugated E flute', 'Strongest board, stacks in delivery bags', '/product/corrugated-burger-boxes/'],
  ['Bagasse (sugarcane)', 'Compostable, no coating needed', '/product/bagasse-burger-boxes/'],
  ['Polystyrene foam', 'Insulated, plain or with a label', '/product/polystyrene-burger-boxes/'],
  ['Not sure yet', 'Recommend one for my menu', null],
];
const PRINT = [['Full color (CMYK)', 'Photos, patterns, any artwork'], ['Pantone (PMS) match', 'Exact brand colors'], ['1 color', 'Simple logo, lowest setup'], ['2 colors', 'Logo plus an accent'], ['Plain, no print', 'Stock look in your size']];
const SIDES = ['Outside only', 'Outside and inside'];
const FINISHES = ['Matte', 'Gloss', 'Soft-touch', 'Spot UV', 'Gold foil', 'Silver foil', 'Embossing', 'Debossing', 'Die-cut window', 'Grease-resistant lining'];
const QTY = ['100', '250', '500', '1,000', '2,500', '5,000', '10,000+'];
const STEPS = ['Box', 'Size', 'Material', 'Printing', 'Finish', 'Quantity', 'Artwork', 'Your details'];
const PHONE = '(503) 461-4788';

let catalogPromise;
const loadCatalog = () => catalogPromise ||= fetch('/design-tool-catalog.json').then(r => r.json()).catch(() => []);
let cssLoaded = false;
const loadCss = () => {
  if (cssLoaded) return; cssLoaded = true;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/design-tool.css?v=1'; document.head.append(l);
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const img = (src, size) => src ? `<img src="${esc(src)}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async">` : '';
let uid = 0;

function start(mount) {
  loadCss();
  if (window.__tbbLoadRc) window.__tbbLoadRc();
  loadCatalog().then(catalog => build(mount, catalog));
}

function build(mount, catalog) {
  const id = 'dt' + (++uid);
  const productPath = mount.dataset.product, catSlug = mount.dataset.category;
  const current = catalog.find(p => p.path === productPath) || null;
  const st = {product: current, size: '', customSize: '', unit: 'in', material: '', print: '', sides: SIDES[0], finishes: [], qty: '', customQty: '', design: false, file: null, step: 0, done: new Set()};
  const choices = () => {
    const pool = catSlug ? catalog.filter(p => p.cats.includes(catSlug)) : current ? catalog.filter(p => p.cats.some(c => current.cats.includes(c))) : catalog;
    return pool.length ? pool : catalog;
  };
  const body = mount.querySelector('.tbb-dt-app');
  body.innerHTML = `
    <div class="dt">
      <div class="dt-main">
        <ol class="dt-steps" aria-label="Steps"></ol>
        <div class="dt-progress" aria-hidden="true"><span></span></div>
        <form class="dt-form" novalidate>
          <div class="dt-panel" tabindex="-1"></div>
          <div class="dt-nav">
            <button type="button" class="dt-back">Back</button>
            <button type="button" class="dt-next">Next</button>
            <button type="submit" class="dt-submit" hidden>Get my free quote</button>
          </div>
          <p class="dt-msg" role="alert" hidden></p>
        </form>
      </div>
      <aside class="dt-summary" aria-label="Your box so far">
        <div class="dt-photo"></div>
        <h3 class="dt-title">Your custom box</h3>
        <dl class="dt-list"></dl>
        <ul class="dt-trust">
          <li>From $0.20 a unit, minimum order 100</li><li>Free design help and a digital proof</li><li>7–10 business days after proof approval</li><li>Free shipping to the US, UK, Canada and Australia</li>
        </ul>
      </aside>
    </div>`;
  const $ = s => body.querySelector(s);
  const panel = $('.dt-panel'), form = $('.dt-form'), msg = $('.dt-msg');
  const sizeText = () => st.size === 'Custom size' ? (st.customSize ? `${st.customSize} ${st.unit}` : 'Custom size') : st.size;
  const qtyText = () => st.qty === 'custom' ? st.customQty : st.qty;
  const valueOf = i => ['', sizeText(), st.material, st.print && `${st.print}${st.print.startsWith('Plain') ? '' : ', ' + st.sides.toLowerCase()}`, st.finishes.join(', ') || (st.done.has(4) ? 'None' : ''), qtyText() && `${qtyText()} units`, st.done.has(6) ? (st.file ? st.file.name : st.design ? 'Free design help' : 'Send later') : '', ''][i];
  const valid = i => {
    if (i === 0) return !!st.product;
    if (i === 1) return st.size && (st.size !== 'Custom size' || st.customSize.trim());
    if (i === 2) return !!st.material;
    if (i === 3) return !!st.print;
    if (i === 5) { if (st.qty !== 'custom') return !!st.qty; return +String(st.customQty).replace(/\D/g, '') >= 100; }
    return true;
  };
  function renderSteps() {
    $('.dt-steps').innerHTML = STEPS.map((s, i) => {
      const reach = i <= st.step || st.done.has(i) || [...Array(i).keys()].every(valid);
      return `<li class="${i === st.step ? 'is-on' : ''} ${st.done.has(i) && i !== st.step ? 'is-done' : ''}"><button type="button" data-go="${i}" ${reach ? '' : 'disabled'} ${i === st.step ? 'aria-current="step"' : ''}><span class="dt-n">${i + 1}</span><span class="dt-s">${s}</span></button></li>`;
    }).join('');
    $('.dt-progress span').style.width = `${(st.step / (STEPS.length - 1)) * 100}%`;
  }
  function renderSummary() {
    const p = st.product;
    const mat = MATERIALS.find(m => m[0] === st.material);
    const shot = p ? (p.photo || p.img) : null;
    $('.dt-photo').classList.toggle('dt-mosaic', !shot);
    $('.dt-photo').innerHTML = shot ? img(shot, 300)
      : choices().slice(0, 4).map(x => img(x.img, 150)).join('');
    $('.dt-title').textContent = p ? p.name : 'Your custom box';
    $('.dt-list').innerHTML = STEPS.slice(1, 7).map((s, k) => { const v = valueOf(k + 1); return v ? `<div><dt>${s}</dt><dd>${esc(v)}</dd></div>` : ''; }).join('') || `<div><dt>Next</dt><dd>${p ? 'Choose your size and options' : 'Pick a box to begin'}</dd></div>`;
    if (mat && mat[2] && !p) { /* nothing */ }
  }
  const radios = (name, opts, cur, cls = '') => `<div class="dt-opts ${cls}" role="radiogroup">${opts.map(o => { const [label, hint, pic] = Array.isArray(o) ? o : [o]; return `<label class="dt-opt${pic ? ' dt-opt-pic' : ''}"><input type="radio" name="${id}-${name}" value="${esc(label)}" ${cur === label ? 'checked' : ''}><span class="dt-card">${pic ? img(pic, 150) : ''}<span class="dt-card-t"><b>${esc(label)}</b>${hint ? `<small>${esc(hint)}</small>` : ''}</span></span></label>`; }).join('')}</div>`;
  const photoFor = path => { const p = catalog.find(x => x.path === path); return p ? (p.img || p.photo) : null; };

  function renderPanel() {
    let h = '';
    if (st.step === 0) {
      const list = choices();
      h = `<h3 class="dt-q">Which box are you printing?</h3>
        ${list.length > 9 ? `<input type="search" class="dt-filter" placeholder="Filter ${list.length} boxes" aria-label="Filter boxes">` : ''}
        <div class="dt-prods" role="radiogroup">${list.map(p => `<label class="dt-prod" data-name="${esc(p.name.toLowerCase())}"><input type="radio" name="${id}-prod" value="${esc(p.path)}" ${st.product?.path === p.path ? 'checked' : ''}><span class="dt-card">${img(p.img, 150)}<b>${esc(p.name)}</b></span></label>`).join('')}</div>`;
    } else if (st.step === 1) {
      h = `<h3 class="dt-q">Pick a size</h3>${radios('size', SIZES, st.size)}
        <div class="dt-custom" ${st.size === 'Custom size' ? '' : 'hidden'}><label>Dimensions (length × width × height)<input type="text" class="dt-dim" value="${esc(st.customSize)}" placeholder="e.g. 5.5 × 5.5 × 3" maxlength="60"></label>
        <label>Unit<select class="dt-unit"><option ${st.unit === 'in' ? 'selected' : ''}>in</option><option ${st.unit === 'cm' ? 'selected' : ''}>cm</option><option ${st.unit === 'mm' ? 'selected' : ''}>mm</option></select></label></div>
        <p class="dt-hint">Measure your tallest regular build with the bun on. Not sure? Choose the closest size and we confirm exact dimensions before printing.</p>`;
    } else if (st.step === 2) {
      h = `<h3 class="dt-q">Choose the board</h3>${radios('mat', MATERIALS.map(([l, hint, path]) => [l, hint, path ? photoFor(path) : null]), st.material, 'dt-opts-pic')}<p class="dt-hint">Every board can take a grease-resistant food-grade lining. Food-safe inks on all printed surfaces.</p>`;
    } else if (st.step === 3) {
      h = `<h3 class="dt-q">How should it be printed?</h3>${radios('print', PRINT, st.print)}
        <div class="dt-sub" ${!st.print || st.print.startsWith('Plain') ? 'hidden' : ''}><h4>Print on</h4>${radios('sides', SIDES, st.sides, 'dt-opts-sm')}</div>`;
    } else if (st.step === 4) {
      h = `<h3 class="dt-q">Add finishes <span>(optional, pick any)</span></h3><div class="dt-opts dt-opts-sm">${FINISHES.map(x => `<label class="dt-opt"><input type="checkbox" value="${x}" ${st.finishes.includes(x) ? 'checked' : ''}><span class="dt-card"><span class="dt-card-t"><b>${x}</b></span></span></label>`).join('')}</div>`;
    } else if (st.step === 5) {
      h = `<h3 class="dt-q">How many do you need?</h3>${radios('qty', [...QTY.map(q => [q, q === '100' ? 'Minimum order' : '']), ['Other amount', 'Enter a number']], st.qty === 'custom' ? 'Other amount' : st.qty, 'dt-opts-sm')}
        <div class="dt-custom" ${st.qty === 'custom' ? '' : 'hidden'}><label>Quantity (100 or more)<input type="number" min="100" step="50" class="dt-qty" value="${esc(st.customQty)}" inputmode="numeric"></label></div>
        <p class="dt-hint">The unit price falls as the run gets longer. Your quote shows the price for this quantity and the next one up.</p>`;
    } else if (st.step === 6) {
      h = `<h3 class="dt-q">Add your artwork</h3>
        <label class="dt-drop"><input type="file" class="dt-file" accept=".pdf,.png,.jpg,.jpeg,.ai,.eps"><span><b>${st.file ? esc(st.file.name) : 'Upload your logo or design'}</b><small>PDF, AI, EPS, PNG or JPG, up to 7 MB</small></span></label>
        <label class="dt-check"><input type="checkbox" class="dt-design" ${st.design ? 'checked' : ''}><span>I'd like free design help from your team</span></label>
        <p class="dt-hint">No file yet? Skip this step and email artwork after we send your quote. Every order gets a digital proof before printing.</p>`;
    } else {
      h = `<h3 class="dt-q">Where should we send your quote?</h3>
        <div class="dt-fields">
          <label>Name<input name="form_fields[name]" autocomplete="name" required maxlength="200"></label>
          <label>Email<input name="form_fields[email]" type="email" autocomplete="email" required maxlength="254"></label>
          <label>Phone<input name="form_fields[phone]" type="tel" autocomplete="tel" required maxlength="100"></label>
          <label><span class="dt-l">Company <i>(optional)</i></span><input name="form_fields[company]" autocomplete="organization" maxlength="200"></label>
          <label class="dt-wide"><span class="dt-l">Notes <i>(optional)</i></span><textarea name="form_fields[message]" rows="3" maxlength="3000" placeholder="Menu items, colors, delivery date…"></textarea></label>
          <label class="dt-hp" aria-hidden="true">Leave empty<input name="form_fields[website]" tabindex="-1" autocomplete="off"></label>
        </div>
        <div class="dt-rc"><div class="g-recaptcha" data-sitekey="${esc(mount.dataset.sitekey || '')}" data-theme="light" data-size="normal"></div></div>
        <p class="dt-hint">We reply with a quote and a free digital proof. No payment is taken here.</p>`;
    }
    panel.innerHTML = h;
    if (st.step === STEPS.length - 1) renderCaptcha();
    $('.dt-back').hidden = st.step === 0;
    $('.dt-next').hidden = st.step === STEPS.length - 1;
    $('.dt-submit').hidden = st.step !== STEPS.length - 1;
    $('.dt-next').textContent = st.step === 4 || st.step === 6 ? 'Next (optional)' : 'Next';
    msg.hidden = true;
    renderSteps(); renderSummary();
  }
  function renderCaptcha() {
    const el = panel.querySelector('.g-recaptcha');
    if (!el || el.querySelector('iframe')) return;
    if (window.grecaptcha && window.grecaptcha.render) {
      el.setAttribute('data-rendered', '1');
      try { window.grecaptcha.render(el, {sitekey: el.getAttribute('data-sitekey'), theme: 'light', size: 'normal'}); } catch (e) {}
    } else if (window.__tbbLoadRc) window.__tbbLoadRc();
    // the API's onload callback (src/lib/perf.js) renders any .g-recaptcha it finds
  }
  const go = (i, focus = true) => {
    for (let k = 0; k < i; k++) if (!valid(k)) { i = k; break; }
    st.step = i; renderPanel();
    if (focus) { panel.focus({preventScroll: true}); const top = mount.getBoundingClientRect().top; if (top < 0) mount.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start'}); }
  };
  const note = t => { msg.textContent = t; msg.hidden = false; };

  body.addEventListener('change', e => {
    const t = e.target, n = t.name || '';
    if (n.endsWith('-prod')) { st.product = catalog.find(p => p.path === t.value); st.done.add(0); renderSummary(); renderSteps(); setTimeout(() => go(1), 180); return; }
    if (n.endsWith('-size')) { st.size = t.value; const c = panel.querySelector('.dt-custom'); c.hidden = t.value !== 'Custom size'; if (!c.hidden) c.querySelector('input').focus(); }
    if (n.endsWith('-mat')) st.material = t.value;
    if (n.endsWith('-print')) { st.print = t.value; panel.querySelector('.dt-sub').hidden = t.value.startsWith('Plain'); }
    if (n.endsWith('-sides')) st.sides = t.value;
    if (n.endsWith('-qty')) { st.qty = t.value === 'Other amount' ? 'custom' : t.value; const c = panel.querySelector('.dt-custom'); c.hidden = st.qty !== 'custom'; if (!c.hidden) c.querySelector('input').focus(); }
    if (t.classList.contains('dt-unit')) st.unit = t.value;
    if (st.step === 4 && t.type === 'checkbox') st.finishes = [...panel.querySelectorAll('input:checked')].map(x => x.value);
    if (t.classList.contains('dt-file')) {
      const file = t.files[0];
      if (file && file.size > 7 * 1024 * 1024) { t.value = ''; note('That file is over 7 MB. Please choose a smaller file, or email it to us after you send this form.'); return; }
      if (file && !/\.(pdf|png|jpe?g|ai|eps)$/i.test(file.name)) { t.value = ''; note('Please upload a PDF, AI, EPS, PNG or JPG file.'); return; }
      st.file = file || null; panel.querySelector('.dt-drop b').textContent = file ? file.name : 'Upload your logo or design'; msg.hidden = true;
    }
    if (t.classList.contains('dt-design')) st.design = t.checked;
    if (st.step < 6) st.done.add(st.step);
    renderSummary(); renderSteps();
    if (t.type === 'radio' && valid(st.step) && !n.endsWith('-sides') && !(n.endsWith('-print') && !t.value.startsWith('Plain')) && t.value !== 'Custom size' && t.value !== 'Other amount') setTimeout(() => go(st.step + 1), 180);
  });
  body.addEventListener('input', e => {
    const t = e.target;
    if (t.classList.contains('dt-dim')) { st.customSize = t.value; renderSummary(); }
    if (t.classList.contains('dt-qty')) { st.customQty = t.value; renderSummary(); }
    if (t.classList.contains('dt-filter')) { const q = t.value.trim().toLowerCase(); panel.querySelectorAll('.dt-prod').forEach(l => { l.hidden = q && !l.dataset.name.includes(q); }); }
  });
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.go) go(+b.dataset.go);
    else if (b.classList.contains('dt-back')) go(st.step - 1);
    else if (b.classList.contains('dt-next')) {
      if (!valid(st.step)) { note(st.step === 5 ? 'Please choose a quantity of at least 100 units.' : st.step === 1 && st.size === 'Custom size' ? 'Please enter your dimensions.' : 'Please make a choice to continue.'); return; }
      st.done.add(st.step); go(st.step + 1);
    }
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    for (let k = 0; k < 6; k++) if (!valid(k)) { go(k); note('Please complete this step first.'); return; }
    if (!form.reportValidity() || form.dataset.busy) return;
    const fd = new FormData(form);
    const token = fd.get('g-recaptcha-response');
    if (!token) { note('Please tick "I\'m not a robot" first.'); return; }
    fd.set('action', 'elementor_pro_forms_send_form');
    fd.set('form_id', 'design-tool');
    fd.set('form_fields[product]', `${st.product.name} (${location.origin}${st.product.path})`);
    fd.set('form_fields[size]', sizeText());
    fd.set('form_fields[material]', st.material);
    fd.set('form_fields[printing]', st.print + (st.print.startsWith('Plain') ? '' : `, ${st.sides.toLowerCase()}`));
    fd.set('form_fields[finishes]', st.finishes.join(', ') || 'None');
    fd.set('form_fields[quantity]', qtyText());
    fd.set('form_fields[design]', st.design ? 'Yes, free design help requested' : 'No');
    fd.set('referer_title', document.title);
    fd.set('referrer', location.origin + location.pathname);
    if (st.file) fd.set('form_fields[upload]', st.file);
    const btn = $('.dt-submit'); form.dataset.busy = '1'; btn.disabled = true; btn.textContent = 'Sending…'; msg.hidden = true;
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 25000);
    try {
      const r = await fetch('/wp-admin/admin-ajax.php', {method: 'POST', body: fd, signal: ctl.signal});
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.success !== true) throw new Error((j.data && j.data.message) || `Something went wrong. Please call ${PHONE} or email info@theburgerboxes.com.`);
      location.assign((j.data && j.data.data && j.data.data.redirect_url) || '/thank-you/');
    } catch (err) {
      note(err.name === 'AbortError' ? `We could not confirm your request was sent. Please call ${PHONE} before sending it again.` : err.message);
      btn.disabled = false; btn.textContent = 'Get my free quote'; delete form.dataset.busy;
      if (window.grecaptcha && window.grecaptcha.reset) try { window.grecaptcha.reset(); } catch (e2) {}
    } finally { clearTimeout(timer); }
  });

  if (current) { st.done.add(0); st.step = 1; }
  mount.classList.add('is-ready');
  renderPanel();
}

const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => entries.forEach(en => { if (en.isIntersecting) { io.unobserve(en.target); start(en.target); } }), {rootMargin: '600px 0px'}) : null;
mounts.forEach(m => io ? io.observe(m) : start(m));
document.addEventListener('click', e => { const a = e.target.closest('a[href="#design-your-box"]'); if (a) mounts.forEach(m => { if (!m.classList.contains('is-ready')) { io?.unobserve(m); start(m); } }); });
})();
