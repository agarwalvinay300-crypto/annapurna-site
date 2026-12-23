/* Annapurna website script. Phone numbers: js/site-config.js. Catalog: js/catalog.js. */
{
const SITE = window.SITE;
const wa = m => 'https://wa.me/' + SITE.phones.whatsapp.number + '?text=' + encodeURIComponent(m);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
document.querySelectorAll('.js-wa').forEach(a => a.href = wa(a.dataset.msg));
/* phone numbers and labels come from js/site-config.js */
document.querySelectorAll('[data-tel]').forEach(a => { const p = SITE.phones[a.dataset.tel]; if (!p) return; a.href = 'tel:+' + p.number; a.textContent = p.display; });
document.querySelectorAll('[data-tel-label]').forEach(el => { const p = SITE.phones[el.dataset.telLabel]; if (p && p.label) el.textContent = p.label; });
/* shop photos, if added in js/site-config.js */
document.querySelectorAll('[data-shop]').forEach(a => { const sh = SITE.shops[+a.dataset.shop]; if (!sh || !sh.photo) return; const im = new Image(); im.className = 'shopimg'; im.src = sh.photo; im.alt = sh.name + ' shop front'; im.loading = 'lazy'; im.decoding = 'async'; im.onerror = () => im.remove(); a.prepend(im); });
/* Google business details (both shops), built from js/site-config.js */
{
  const url = location.origin + location.pathname;
  const ld = { '@context':'https://schema.org', '@graph': SITE.shops.map((sh,i) => ({
    '@type':'GroceryStore', '@id': url + '#shop-' + (i+1), name: sh.name, alternateName: 'Annapurna',
    description: SITE.description, url, image: new URL('images/og-image.png', url).href,
    telephone: '+' + SITE.phones.whatsapp.number,
    address: { '@type':'PostalAddress', streetAddress: sh.street, addressLocality: sh.area + ', Guwahati', addressRegion:'Assam', addressCountry:'IN' },
    areaServed: { '@type':'City', name:'Guwahati' },
    hasMap: sh.map, priceRange: 'Wholesale',
    contactPoint: Object.values(SITE.phones).map(p => ({ '@type':'ContactPoint', telephone:'+' + p.number, contactType:'sales', areaServed:'IN', availableLanguage:['English','Hindi','Assamese'] }))
  })) };
  const sc = document.createElement('script'); sc.type = 'application/ld+json'; sc.textContent = JSON.stringify(ld); document.head.appendChild(sc);
}
{
 const ITEMS = [['rice','Joha rice'],['atta','Wheat atta'],['dal','Toor dal'],['oil','Mustard oil'],['ghee','Ghee'],['sugar','Sugar'],['chilli','Red chilli powder'],['tea','Assam CTC tea'],['onion','Onion'],['potato','Potato']];
 const name = Object.fromEntries(ITEMS);
 const shelf = document.getElementById('shelf'), basket = document.getElementById('basket'), bin = document.getElementById('bin'), cnt = document.getElementById('bcount');
 const done = document.getElementById('done'), dlist = document.getElementById('dlist'), dwa = document.getElementById('dwa'), live = document.getElementById('blive'), reset = document.getElementById('reset'), hint = document.getElementById('hint');
 const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
 const got = [];
 shelf.innerHTML = ITEMS.map(([k,n],i) => `<button type="button" class="item" style="--i:${i}" data-k="${k}" aria-pressed="false"><svg><use href="#p-${k}"/></svg>${esc(n)}</button>`).join('');
 const icon = k => `<svg viewBox="0 0 100 100"><use href="#p-${k}"/></svg>`;
 function render(newest){
  const show = got.slice(-7);
  bin.innerHTML = show.map((k,i) => { const n = show.length, x = n<2 ? 37 : 4 + i*(66/(n-1)), r = ((i*37)%21)-10; return `<span class="${k===newest?'new':''}" style="left:${x}%;--r:${r}deg;transform:rotate(${r}deg);z-index:${i}">${icon(k)}</span>`; }).join('');
  cnt.textContent = got.length;
  shelf.querySelectorAll('.item').forEach(b => { const on = got.includes(b.dataset.k); b.classList.toggle('got', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', name[b.dataset.k] + (on ? ', in your basket. Press to take it out' : ', add to basket')); });
  reset.hidden = !got.length;
  hint.textContent = got.length >= 3 ? 'Nice. Keep adding, or get today\'s rates' : got.length ? `${3-got.length} more to complete your order` : 'Tap any item, or drag it into the basket, to build your order';
  if (got.length >= 3){ const names = got.map(k => name[k]); dlist.textContent = `${got.length} items: ${names.join(', ')}`; dwa.href = wa('Hi Annapurna, please share today\'s rates for: ' + names.join(', ') + '.'); if (done.hidden){ done.hidden = false; } } else done.hidden = true;
 }
 function bump(){ if (still) return; basket.classList.remove('bump'); cnt.classList.remove('pop'); void basket.offsetWidth; basket.classList.add('bump'); cnt.classList.add('pop'); }
 function add(k, from){
  if (got.includes(k)) return;
  const finish = () => { got.push(k); render(k); bump(); live.textContent = `${name[k]} added. ${got.length} in your basket.`; };
  if (still || !from) return finish();
  const to = basket.getBoundingClientRect(), s = Math.min(from.width, from.height);
  const f = document.createElement('div'); f.className = 'flyer'; f.innerHTML = icon(k);
  Object.assign(f.style, {left: from.left + (from.width - s)/2 + 'px', top: from.top + (from.height - s)/2 + 'px', width: s + 'px', height: s + 'px'});
  document.body.appendChild(f);
  const dx = to.left + to.width/2 - (from.left + from.width/2), dy = to.top + to.height*.3 - (from.top + from.height/2);
  const a = f.animate([{transform:'translate(0,0) scale(1) rotate(0)'},{transform:`translate(${dx*.5}px,${Math.min(dy*.5, dy*.5 - 90)}px) scale(.95) rotate(-12deg)`,offset:.5},{transform:`translate(${dx}px,${dy}px) scale(.45) rotate(8deg)`,opacity:.9}],{duration:680,easing:'cubic-bezier(.45,0,.35,1)'});
  a.onfinish = () => { f.remove(); finish(); };
 }
 function drop(k){ const i = got.indexOf(k); if (i < 0) return; got.splice(i,1); render(); live.textContent = `${name[k]} taken out. ${got.length} in your basket.`; }
 let drag = null, skip = false;
 const overB = (x,y) => { const r = basket.getBoundingClientRect(); return x > r.left - 24 && x < r.right + 24 && y > r.top - 40 && y < r.bottom + 10; };
 shelf.addEventListener('pointerdown', e => {
  const b = e.target.closest('.item'); if (!b || e.pointerType === 'touch' || e.button) return;
  drag = {b, k:b.dataset.k, x:e.clientX, y:e.clientY, on:false, id:e.pointerId};
 });
 addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.on){ if (Math.hypot(e.clientX-drag.x, e.clientY-drag.y) < 6 || got.includes(drag.k)) return; drag.on = true; const r = drag.b.querySelector('svg').getBoundingClientRect(); drag.s = r.width; drag.g = document.createElement('div'); drag.g.className = 'flyer'; drag.g.innerHTML = icon(drag.k); Object.assign(drag.g.style,{width:r.width*1.15+'px',height:r.width*1.15+'px'}); document.body.appendChild(drag.g); drag.b.classList.add('lift'); document.body.style.cursor = 'grabbing'; }
  const z = drag.s*1.15; Object.assign(drag.g.style,{left:e.clientX - z/2 + 'px', top:e.clientY - z/2 + 'px'});
  drag.g.style.transform = `rotate(${Math.max(-12,Math.min(12,(e.clientX-drag.x)/20))}deg)`;
  basket.classList.toggle('over', overB(e.clientX, e.clientY));
 });
 const end = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null; basket.classList.remove('over'); document.body.style.cursor = '';
  if (!d.on) return;
  skip = true; setTimeout(() => skip = false, 0);
  d.b.classList.remove('lift');
  const r = d.g.getBoundingClientRect();
  if (e.type === 'pointerup' && overB(e.clientX, e.clientY)){ d.g.remove(); add(d.k, r); }
  else { const h = d.b.querySelector('svg').getBoundingClientRect(); const a = still ? null : d.g.animate([{transform:d.g.style.transform},{transform:`translate(${h.left-r.left}px,${h.top-r.top}px) scale(.85)`}],{duration:300,easing:'ease-out'}); a ? a.onfinish = () => d.g.remove() : d.g.remove(); }
 };
 addEventListener('pointerup', end); addEventListener('pointercancel', end);
 const unNudge = () => { const n = shelf.querySelector('.nudge'); n && n.classList.remove('nudge'); }; shelf.addEventListener('pointerdown', unNudge); shelf.addEventListener('keydown', unNudge); shelf.querySelector('.item') && shelf.querySelector('.item').classList.add('nudge');
shelf.addEventListener('click', e => { const b = e.target.closest('.item'); if (!b || skip) return; const k = b.dataset.k; got.includes(k) ? drop(k) : add(k, b.querySelector('svg').getBoundingClientRect()); });
 reset.addEventListener('click', () => { got.length = 0; render(); live.textContent = 'Basket emptied.'; });
 render();
}
/* quotation list: buyers add catalog items, set quantity and brand, and send one tidy list on WhatsApp */
const QUNITS = ['kg','quintal','bag','litre','tin','packet','box','piece','dozen'];
const QS = 'annapurna-quote';
let QL = []; try { QL = JSON.parse(localStorage.getItem(QS) || '[]').filter(x => x && x.n); } catch (e) { QL = []; }
const qsave = () => { try { localStorage.setItem(QS, JSON.stringify(QL)); } catch (e) {} };
const inQ = n => QL.some(x => x.n === n);
const qunit = n => /oil|ghee|dalda|vinegar|sauce|phenyl|cleaner/i.test(n) ? 'litre' : /tea|masala|powder|salt|soap|tissue|foil|wrap|cup|plate|spoon|box|bag/i.test(n) ? 'packet' : 'kg';
const qstepOf = u => /^(kg|litre)$/.test(u) ? 5 : 1;
const qfmt = v => { const n = parseFloat(v); return isFinite(n) ? String(Math.round(n * 100) / 100) : ''; };
const qbtn = (n, c) => inQ(n) ? (() => { const x = QL.find(y => y.n === n); return `<div class="qstep" data-q="${esc(n)}" data-qc="${esc(c)}"><button type="button" class="qm" aria-label="Less ${esc(n)}">&minus;</button><button type="button" class="qv" aria-label="${esc(n)}: ${esc(x.q || 0)} ${esc(x.u)} in your quote list. Change it"><b>${esc(x.q || '0')}</b> ${esc(x.u)}</button><button type="button" class="qp" aria-label="More ${esc(n)}">+</button></div>`; })() : false ? `<button type="button" class="qadd on" data-q="${esc(n)}" data-qc="${esc(c)}" aria-label="${esc(n)} is in your quote list. Open the list"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>In your quote list</button>` : `<button type="button" class="qadd" data-q="${esc(n)}" data-qc="${esc(c)}" aria-label="Add ${esc(n)} to your quote list"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>Add to quote list</button>`;
const Qf = document.createElement('div');
Qf.innerHTML = `<div class="qbar" id="qbar" hidden><button type="button" class="qbl" id="qfab"><span class="qfi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10l2 3v13H5V7zM5 7h14M9 11h6M9 15h4" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round"/></svg><b id="qn">0</b></span><span class="qbt"><b id="qbn">0 items</b><small>Tap to see or change your list</small></span></button><a class="qbo" id="qbown" href="#" target="_blank" rel="noopener" aria-label="Send your own list as a photo on WhatsApp">Own list?</a><a class="qbs" id="qbsend" href="#" target="_blank" rel="noopener"><svg><use href="#wa"/></svg><span>Send list on WhatsApp</span></a></div>
<div class="qwrap" id="qwrap" hidden><div class="qshade" data-qclose></div>
<aside class="qdraw" role="dialog" aria-modal="true" aria-labelledby="qtitle">
<div class="qhd"><div><h3 id="qtitle">Your quote list</h3><p>Add how much you need and any brand you prefer.</p></div><button type="button" class="qx" data-qclose aria-label="Close the quote list">&times;</button></div>
<div class="qbody"><ol class="qlist" id="qlist"></ol><p class="qempty" id="qempty">Your list is empty. Tap Add to quote list on any item in the catalog.</p><p class="qown">Already have your list on paper? <a id="qownl" href="#" target="_blank" rel="noopener">Send a photo of it on WhatsApp</a> instead.</p>
<form class="qmore" id="qmore"><input id="qmi" placeholder="Something not in the catalog? Type it here" aria-label="Add another item"><button class="btn line" type="submit">Add</button></form>
<p class="qwhohint" id="qwhohint" hidden>Add your business or your name, so we know who the list is from. Then tap Request quotation on WhatsApp below.</p><div class="qwho"><label>Business name<input id="qbiz" autocomplete="organization" placeholder="Hotel, restaurant or canteen"></label><label>Your name<input id="qnm" autocomplete="name"></label><label>Area<input id="qarea" placeholder="For example, Zoo Road"></label><label class="qfull">Notes<textarea id="qnote" rows="2" placeholder="Delivery day, packing or anything else"></textarea></label></div></div>
<p class="qnote">This is only a request for prices. No order and no payment now. We'll send you today's rates on WhatsApp.</p><div class="qft"><button type="button" class="qclear" id="qclear">Clear list</button><a class="btn red" id="qsend" href="#" target="_blank" rel="noopener"><svg><use href="#wa"/></svg>Request quotation on WhatsApp</a></div>
</aside></div>`;
document.body.append(...Qf.children);
document.getElementById('qownl').href = document.getElementById('qbown').href = wa('Hi Annapurna, I am sending you my item list as a photo or file. Please send me a quotation (rates only, not an order yet) for these items.');
const qbar = document.getElementById('qbar'), qbsend = document.getElementById('qbsend'), qfab = document.getElementById('qfab'), qwrap = document.getElementById('qwrap'), qlist = document.getElementById('qlist'), qsend = document.getElementById('qsend');
const QF = ['qbiz','qnm','qarea','qnote']; let qwho = {}; try { qwho = JSON.parse(localStorage.getItem(QS + '-who') || '{}'); } catch (e) {}
QF.forEach(id => { const el = document.getElementById(id); el.value = qwho[id] || ''; el.addEventListener('input', () => { qwho[id] = el.value; try { localStorage.setItem(QS + '-who', JSON.stringify(qwho)); } catch (e) {} qmsg(); }); });
function qmsg(){
  const l = ['Hi Annapurna, please send me a quotation (rates only, not an order yet) for these items:', ''];
  QL.forEach((x,i) => { const q = x.q ? ` ${x.q} ${x.u}` : ''; l.push(`${i+1}. ${x.n}${hiOf(x.n) ? ` (${hiOf(x.n)})` : ''}${q ? ':' + q : ''}${x.b ? ` (brand: ${x.b})` : ''}`); });
  const v = id => document.getElementById(id).value.trim();
  const extra = [['Business', v('qbiz')], ['Name', v('qnm')], ['Area', v('qarea')], ['Notes', v('qnote')]].filter(([,t]) => t);
  if (extra.length) { l.push(''); extra.forEach(([k,t]) => l.push(`${k}: ${t}`)); }
  qsend.href = wa(l.join('\n')); qbsend.href = qsend.href;
  qsend.classList.toggle('off', !QL.length); qsend.setAttribute('aria-disabled', !QL.length);
}
function qrender(){
  qlist.innerHTML = QL.map((x,i) => `<li data-i="${i}"><div class="qn"><b>${hiOf(x.n) ? esc(hiOf(x.n)) + ' · ' : ''}${esc(x.n)}</b>${x.c ? `<i>${esc(x.c)}</i>` : ''}</div><div class="qf"><label class="qq"><span class="sr">Quantity of ${esc(x.n)}</span><input type="number" inputmode="decimal" min="0" step="any" placeholder="Qty" value="${esc(x.q || '')}" data-f="q"></label><label class="qu"><span class="sr">Unit</span><select data-f="u">${QUNITS.map(u => `<option${u === x.u ? ' selected' : ''}>${u}</option>`).join('')}</select></label><label class="qb"><span class="sr">Brand for ${esc(x.n)}</span><input placeholder="Brand (optional)" value="${esc(x.b || '')}" data-f="b"></label><button type="button" class="qdel" aria-label="Remove ${esc(x.n)}">&times;</button></div></li>`).join('');
  document.getElementById('qempty').hidden = QL.length > 0;
  document.getElementById('qn').textContent = QL.length;
  qbar.hidden = !QL.length; document.documentElement.classList.toggle('qhas', QL.length > 0);
  document.getElementById('qbn').textContent = QL.length + (QL.length === 1 ? ' item' : ' items') + ' in your quote list';
  document.getElementById('qclear').hidden = !QL.length;
  document.querySelectorAll('.qadd,.qstep').forEach(b => { b.outerHTML = qbtn(b.dataset.q, b.dataset.qc); });
  qmsg(); qsave();
}
let qlast = null;
function qopen(focusName){ qlast = document.activeElement; qwrap.hidden = false; document.documentElement.classList.add('qlock'); const i = QL.findIndex(x => x.n === focusName); const t = i >= 0 ? qlist.querySelector(`li[data-i="${i}"] input[data-f="q"]`) : qwrap.querySelector('.qx'); t && t.focus(); }
function qclose(){ qwrap.hidden = true; document.documentElement.classList.remove('qlock'); qlast && qlast.focus && qlast.focus(); }
function qadd(n, c, open){ if (!inQ(n)) { { const u = qunit(n + ' ' + c); QL.push({n, c, q: open === false ? '' : String(qstepOf(u)), u, b:''}); } qrender(); qbar.classList.remove('bounce'); void qbar.offsetWidth; qbar.classList.add('bounce'); const lv = document.getElementById('blive'); if (lv) lv.textContent = `${n} added to your quote list. ${QL.length} items.`; } if (open) qopen(n); }
document.addEventListener('click', e => {
  const a = e.target.closest('.qadd'); if (a) { const n = a.dataset.q; inQ(n) ? qopen(n) : qadd(n, a.dataset.qc, null); return; }
  const st = e.target.closest('.qstep'); if (st) { const n = st.dataset.q, x = QL.find(y => y.n === n); if (!x) return;
    if (e.target.closest('.qv')) return qopen(n);
    const k = qstepOf(x.u), cur = parseFloat(x.q) || 0, up = !!e.target.closest('.qp'); if (!up && !e.target.closest('.qm')) return;
    const nv = up ? cur + k : Math.max(0, cur - k);
    if (!up && nv <= 0) { QL.splice(QL.indexOf(x), 1); qrender(); const b = document.querySelector(`.qadd[data-q="${CSS.escape(n)}"]`); b && b.focus(); return; }
    x.q = qfmt(nv); qrender(); const again = document.querySelector(`.qstep[data-q="${CSS.escape(n)}"] .${up ? 'qp' : 'qm'}`); again && again.focus(); return; }
  if (e.target.closest('[data-qclose]')) return qclose();
  const d = e.target.closest('.qdel'); if (d) { const li = d.closest('li'); QL.splice(+li.dataset.i, 1); qrender(); const f = qlist.querySelector('input'); (f || qwrap.querySelector('#qmi')).focus(); return; }
});
qfab.addEventListener('click', () => qopen());
qlist.addEventListener('input', e => { const f = e.target.dataset.f, li = e.target.closest('li'); if (!f || !li) return; QL[+li.dataset.i][f] = e.target.value.trim(); qmsg(); qsave(); });
qlist.addEventListener('change', e => { if (e.target.dataset.f === 'u') { QL[+e.target.closest('li').dataset.i].u = e.target.value; qmsg(); qsave(); } });
document.getElementById('qmore').addEventListener('submit', e => { e.preventDefault(); const i = document.getElementById('qmi'), v = i.value.trim(); if (!v) return; i.value = ''; qadd(v, '', false); const q = qlist.querySelector('li:last-child input[data-f="q"]'); q && q.focus(); });
document.getElementById('qclear').addEventListener('click', () => { QL = []; qrender(); qwrap.querySelector('#qmi').focus(); });
qsend.addEventListener('click', e => { if (!QL.length) e.preventDefault(); });
qbsend.addEventListener('click', e => { if (!QL.length) return e.preventDefault(); if (!document.getElementById('qbiz').value.trim() && !document.getElementById('qnm').value.trim()) { e.preventDefault(); qopen(); const w = document.getElementById('qwhohint'); if (w) w.hidden = false; document.getElementById('qbiz').focus(); } });
document.addEventListener('keydown', e => { if (qwrap.hidden) return; if (e.key === 'Escape') return qclose(); if (e.key === 'Tab') { const fs = [...qwrap.querySelectorAll('button:not([hidden]),a[href],input,select,textarea')].filter(x => x.offsetParent !== null); if (!fs.length) return; const a = fs[0], z = fs[fs.length-1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } });
const HIN = window.CATALOG_HI || {};
const HIB = {}; Object.keys(HIN).forEach(k => { const m = k.match(/^(.*?)\s*\((.*)\)$/); HIB[m ? m[1] : k] = HIN[k]; });
const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const hiOf = n => HIB[n] && !sameName(HIB[n], n) ? HIB[n] : '';
const CAT = window.CATALOG.map(c => [c.name, c.icon, '', '', c.items, c.drawing, c.photo]);
const total = CAT.reduce((n,c) => n + c[4].length, 0);
{ const ni = document.getElementById('nitems'), n = Math.floor(total/10)*10; if (ni) ni.dataset.n = n; document.querySelectorAll('[data-nitems]').forEach(e => e.textContent = n + '+'); }
const slug = s => s.toLowerCase().replace(/[^a-z]+/g,'-');
const ico = (k,bg,fg,cls='ic') => `<span class="${cls}" ><svg><use href="#i-${k}"/></svg></span>`;
const split = n => { const m = n.match(/^(.*?)\s*\((.*)\)$/); return m ? [m[1], m[2]] : [n, '']; };
const OWNMSG = wa('Hi Annapurna, I am sending you my item list as a photo or file. Please send me a quotation (rates only, not an order yet) for these items.');
{ const ch = document.getElementById('chips'); if (ch) { const o = document.createElement('div'); o.className = 'ownlist';
  o.innerHTML = `<div><b>Already have your list?</b><span>Send a photo of it, or a file, on WhatsApp. We'll reply with rates.</span></div><a class="ownbtn" href="${OWNMSG}" target="_blank" rel="noopener"><svg><use href="#wa"/></svg>Send your own list</a>`;
  const tl = ch.closest('.ctools') || ch; tl.parentNode.insertBefore(o, tl); } }
const chips = document.getElementById('chips'), cats = document.getElementById('cats'), q = document.getElementById('q');
let active = 'all';
chips.innerHTML = '<button class="chip" type="button" data-c="all" aria-pressed="true">All</button>' + CAT.map(([c]) => `<button class="chip" type="button" data-c="${slug(c)}" aria-pressed="false">${esc(c)}</button>`).join('');
const card = (c,k,bg,fg,i) => { const [a,b] = split(i), h = hiOf(a); return `<div class="pc"><div class="im"><span class="tag">Wholesale rate</span><svg><use href="#i-${k}"/></svg></div><div class="bd">${h ? `<b class="hn">${esc(h)}</b><i class="en">${esc(a)}</i>` : `<b class="hn">${esc(a)}</b><i>${b?esc(b):esc(c)}</i>`}${qbtn(a, c)}</div></div>`; };
function draw(){
  const t = q.value.trim().toLowerCase();
  if (active==='all' && !t) {
    cats.innerHTML = '<div class="tiles">' + CAT.map(([c,k,,,items,dr,ph]) => `<button type="button" class="tile" data-go="${slug(c)}" aria-label="${esc(c)}, ${items.length} types. Show them"><span class="ph">${ph ? `<img src="${esc(ph)}" alt="" loading="lazy" decoding="async" onerror="this.remove()"><svg viewBox="0 0 100 100" aria-hidden="true"><use href="#${dr}"/></svg>` : `<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#${dr}"/></svg>`}</span><span class="tx"><b>${esc(c)}</b><i>${items.length} types<em aria-hidden="true">See types &rarr;</em></i></span></button>`).join('') + '</div>';
    return;
  }
  const one = !t && CAT.find(([c]) => slug(c)===active);
  const head = one ? `<div class="crumb"><button type="button" class="back" data-go="all">&larr; All categories</button><h3>${esc(one[0])} <span>${one[4].length} types. Tap Add to quote list, then ask for prices on WhatsApp</span></h3></div>` : '';
  const body = CAT.filter(([c]) => t || slug(c)===active).map(([c,k,bg,fg,items]) => {
    const hit = items.filter(i => !t || i.toLowerCase().includes(t) || c.toLowerCase().includes(t) || (HIN[i] || '').toLowerCase().includes(t));
    if (!hit.length) return '';
    return `<div class="row">${one?'':`<h3>${esc(c)}</h3>`}<div class="grid">${hit.map(i => card(c,k,bg,fg,i)).join('')}</div></div>`;
  }).join('');
  cats.innerHTML = head + (body || '<p style="color:var(--mu)">Nothing matches that. Ask us on WhatsApp, we probably stock it.</p>');
}
const pick = c => { active = c; chips.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', x.dataset.c===c)); const b = chips.querySelector(`[data-c="${c}"]`); b && b.scrollIntoView({block:'nearest',inline:'center'}); draw(); };
chips.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) pick(b.dataset.c); });
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (!g) return; const fromTile = g.classList.contains('tile'), back = g.classList.contains('back'); q.value=''; pick(g.dataset.go); document.getElementById('catalog').scrollIntoView(); if (fromTile) { const b = cats.querySelector('.back'); b && b.focus({preventScroll:true}); } else if (back) { const tl = cats.querySelector(`.tile[data-go="${g.dataset.go==='all'?'':g.dataset.go}"]`) || cats.querySelector('.tile'); tl && tl.focus({preventScroll:true}); } });
q.addEventListener('input', draw);
qrender();
document.getElementById('hf').addEventListener('submit', e => { e.preventDefault(); q.value = document.getElementById('hq').value; pick('all'); document.getElementById('catalog').scrollIntoView(); });
draw();

/* GST and FSSAI numbers come from js/site-config.js; the line stays hidden until one is filled */
{
const r = SITE.registration || {}, parts = [];
if (r.gstin) parts.push('GSTIN ' + r.gstin);
if (r.fssai) parts.push('FSSAI licence no. ' + r.fssai);
if (parts.length) document.querySelectorAll('[data-regs]').forEach(el => { el.textContent = parts.join('  ·  '); el.hidden = false; });
}

/* delivery network */
{
const net = document.getElementById('net');
const W = 1000, H = 600, B = {lo:91.675, hi:91.845, la:26.222, lb:26.112};
const Q = (la,lg) => [ (lg-B.lo)/(B.hi-B.lo)*W, (B.la-la)/(B.la-B.lb)*H ];
const f = v => v.toFixed(1);
const HUBS = [['Fancy Bazar shop',26.1845,91.7465,'hubl'],['Hatigaon big store',26.1350,91.7960,'hubl']].map(([n,a,b,k]) => ({n, k, p:Q(a,b)}));
const AR = [['North Guwahati',26.2135,91.718,''],['Maligaon',26.160,91.693,'m'],['Bharalumukh',26.177,91.731,'m'],['Paltan Bazar',26.1786,91.7537,'m'],['Uzan Bazar',26.188,91.762,''],['Chandmari',26.182,91.779,'m'],['Zoo Road',26.169,91.781,''],['GS Road',26.155,91.772,'l'],['Ganeshguri',26.1475,91.783,'m l'],['Dispur',26.141,91.789,'m l'],['Kahilipara',26.127,91.765,'m l'],['Beltola',26.120,91.799,''],['Six Mile',26.133,91.815,''],['Khanapara',26.122,91.830,'m l']];
const d2 = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
const curve = (a,b,k) => { const mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2, dx=b[0]-a[0], dy=b[1]-a[1]; return `M${f(a[0])} ${f(a[1])}Q${f(mx-dy*k)} ${f(my+dx*k)} ${f(b[0])} ${f(b[1])}`; };
const smooth = pts => { let d = `M${f(pts[0][0])} ${f(pts[0][1])}`; for (let i=1;i<pts.length-1;i++){ const m=[(pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2]; d += `Q${f(pts[i][0])} ${f(pts[i][1])} ${f(m[0])} ${f(m[1])}`; } const l = pts[pts.length-1]; return d + `L${f(l[0])} ${f(l[1])}`; };
const river = smooth([[26.172,91.665],[26.1845,91.70],[26.1915,91.725],[26.1965,91.745],[26.2005,91.765],[26.2035,91.79],[26.2045,91.82],[26.200,91.855]].map(([a,b]) => Q(a,b)));
let seed = 11; const rnd = () => (seed = (seed*9301 + 49297) % 233280) / 233280;
const nodes = AR.map(([n,a,b,k]) => { const p = Q(a,b), h = HUBS.reduce((x,y) => d2(y.p,p) < d2(x.p,p) ? y : x); return {n,k,p,h,d:d2(h.p,p)}; }).sort((x,y) => x.d - y.d);
let L = `<path class="nl hub" d="${curve(HUBS[0].p, HUBS[1].p, .14)}" style="transition-delay:.2s"/>`, N = '', lbl = '';
const pc = (x,y) => `left:${(x/W*100).toFixed(2)}%;top:${(y/H*100).toFixed(2)}%`;
nodes.forEach((o,i) => {
  const t = .6 + i*.13;
  L += `<path class="nl" d="${curve(o.h.p, o.p, i%2 ? .16 : -.16)}" style="transition-delay:${t.toFixed(2)}s"/>`;
  N += `<circle class="nn" data-i="${i}" cx="${f(o.p[0])}" cy="${f(o.p[1])}" r="7.5" fill="#86222F" stroke="#fff" stroke-width="2.5" style="transition-delay:${(t+.75).toFixed(2)}s"/>`;
  for (let j=0;j<2;j++){ const ang = rnd()*Math.PI*2, r = 18 + rnd()*18, q = [o.p[0]+Math.cos(ang)*r, o.p[1]+Math.sin(ang)*r];
    L += `<path class="nl s" d="M${f(o.p[0])} ${f(o.p[1])}L${f(q[0])} ${f(q[1])}" style="transition-delay:${(t+.9+j*.12).toFixed(2)}s"/>`;
    N += `<circle class="nn sat" cx="${f(q[0])}" cy="${f(q[1])}" r="3" fill="#DF7F8C" style="transition-delay:${(t+1.1+j*.12).toFixed(2)}s"/>`; }
  lbl += `<span class="nlbl ${o.k}" style="${pc(...o.p)};transition-delay:${(t+.8).toFixed(2)}s">${esc(o.n)}</span>`;
});
let HB = '';
HUBS.forEach(h => { const [x,y] = h.p.map(f); HB += `<g class="nh" transform="translate(${x} ${y})"><circle r="78" fill="url(#nhg)"/><ellipse class="pinsh" rx="15" ry="5.5"/><circle class="ring" r="16" fill="none" stroke-width="2"/><circle class="ring" style="animation-delay:1.3s" r="16" fill="none" stroke-width="2"/><path class="pin" d="M0 0C-5 -11 -18 -19 -18 -32A18 18 0 1 1 18 -32C18 -19 5 -11 0 0Z"/><path class="pinic" d="M-8 -36h16l-2 -6h-12zM-7 -35h14v10h-14z"/></g>`; lbl += `<span class="nlbl ${h.k}" style="${pc(...h.p)}">${esc(h.n)}</span>`; });
const [rx, ry] = Q(26.2085,91.80);
lbl += `<span class="nlbl river" style="${pc(rx,ry)}">Brahmaputra</span>`;
net.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>
<pattern id="ngp" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="#fff" fill-opacity=".07"/></pattern>
<linearGradient id="nrg" x1="0" x2="1"><stop offset="0" stop-color="#421B20"/><stop offset="1" stop-color="#5E242C"/></linearGradient>
<radialGradient id="nhg"><stop offset="0" stop-color="#DCAAB0" stop-opacity=".30"/><stop offset="1" stop-color="#DCAAB0" stop-opacity="0"/></radialGradient>
<filter id="nglow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs><rect width="${W}" height="${H}" fill="url(#ngp)"/>
<path d="${river}" fill="none" stroke="url(#nrg)" stroke-width="44" stroke-linecap="round"/>
<path class="flow" d="${river}" fill="none" stroke="#CC7F89" stroke-opacity=".35" stroke-width="2" stroke-dasharray="3 14"/>
<g>${L}</g><g>${N}</g><g>${HB}</g><g class="pulses"></g></svg>` + lbl;
net.querySelectorAll('.nl').forEach(p => { const l = p.getTotalLength(); p.style.strokeDasharray = l; p.style.strokeDashoffset = l; });
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const links = [...net.querySelectorAll('.nl:not(.s):not(.hub)')], dots = [...net.querySelectorAll('.nn[data-i]')], pg = net.querySelector('.pulses');
let run = false, seen = false, inview = false, last = 0, act = [];
const spawn = () => { const i = Math.floor(Math.random()*links.length), p = links[i]; const c = document.createElementNS('http://www.w3.org/2000/svg','circle'); c.setAttribute('r','4.5'); c.setAttribute('fill','#DCAAB0'); c.setAttribute('filter','url(#nglow)'); pg.appendChild(c); act.push({p, c, i, l:p.getTotalLength(), t0:performance.now()}); };
const tick = t => {
  if (!run){ act.forEach(a => a.c.remove()); act = []; return; }
  if (t - last > 380){ last = t; spawn(); }
  act = act.filter(a => { const k = Math.min(1, (t - a.t0)/1400), e = k < .5 ? 2*k*k : 1 - Math.pow(-2*k + 2, 2)/2, pt = a.p.getPointAtLength(a.l*e); a.c.setAttribute('cx', pt.x); a.c.setAttribute('cy', pt.y);
    if (k >= 1){ a.c.remove(); const d = dots[a.i]; d.classList.remove('hit'); void d.getBoundingClientRect(); d.classList.add('hit'); return false; } return true; });
  requestAnimationFrame(tick);
};
const go = () => { if (!inview || run || still) return; run = true; requestAnimationFrame(tick); };
new IntersectionObserver(es => es.forEach(e => {
  inview = e.isIntersecting;
  if (!inview){ run = false; return; }
  net.classList.add('in');
  if (!seen){ seen = true; setTimeout(go, 1200 + nodes.length*130); } else go();
}), {threshold:.25}).observe(net);
}

/* motion */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const count = el => { const n = +el.dataset.n, s = el.dataset.s || ''; if (reduce) { el.textContent = n + s; return; } const t0 = performance.now(); const f = t => { const p = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(n * e) + s; if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; e.target.classList.add('in'); if (e.target.dataset.n) count(e.target); io.unobserve(e.target); }), {threshold:.15, rootMargin:'0px 0px -40px 0px'});
document.querySelectorAll('[data-r],.num').forEach(el => io.observe(el));
const hd = document.getElementById('hd'); addEventListener('scroll', () => hd.classList.toggle('sc', scrollY > 10), {passive:true});

/* form */
const send = document.getElementById('send'), val = id => document.getElementById(id).value.trim();
function msg(){ const l = ['Hi Annapurna, I would like to start buying from you.']; if (val('biz')) l.push('Business: '+val('biz')); if (val('nm')) l.push('Name: '+val('nm')); l.push('Type: '+val('type')); if (val('area')) l.push('Area: '+val('area')); if (val('need')) l.push('Need: '+val('need')); send.href = wa(l.join('\n')); }
document.getElementById('f').addEventListener('input', msg);
document.getElementById('f').addEventListener('submit', e => e.preventDefault());
msg();
}

/* today's date on the live badge, in Guwahati time */
(() => { const t = document.getElementById('today'); if (!t) return; try { const d = new Date();
  t.textContent = new Intl.DateTimeFormat('en-IN', {timeZone:'Asia/Kolkata', weekday:'long', day:'numeric', month:'long'}).format(d).replace(',', '');
  t.dateTime = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata'}).format(d); } catch (e) {} })();
