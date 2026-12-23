// Buyers upload a photo or PDF of their own item list. It is saved in Annapurna's private
// Supabase storage and shows on the owner page. WhatsApp stays as a second way to send it.
(() => {
const card = document.querySelector('.ownlist'); if (!card) return;
const CFG = (window.SITE || {}).supabase || {};
const TYPES = {'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf'};
const MAX = 10 * 1024 * 1024;
const WAMSG = 'https://wa.me/' + SITE.phones.whatsapp.number + '?text=' + encodeURIComponent('Hi Annapurna, I am sending you my item list as a photo or file. Please send me a quotation (rates only, not an order yet) for these items.');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

card.innerHTML = `<div class="ownhd"><div><b>Already have your list?</b><span>Upload a photo of it, or a PDF. We'll reply with rates.</span></div>
<button type="button" class="ownbtn" id="lupen" aria-expanded="false" aria-controls="luf"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m0 0-5 5m5-5 5 5M5 20h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>Upload your list</button></div>
<form class="luf" id="luf" hidden novalidate>
  <label>Business name<input id="lubiz" autocomplete="organization" maxlength="120" placeholder="Hotel, restaurant or shop name"></label>
  <label>Mobile number<input id="luph" type="tel" inputmode="numeric" autocomplete="tel" maxlength="14" placeholder="10-digit number for our reply"></label>
  <label class="lufile">Photo or PDF of your list<input id="lufile" type="file" accept="image/jpeg,image/png,image/webp,application/pdf"><span class="lusub">JPG, PNG or PDF, up to 10 MB. On a phone you can take a photo.</span></label>
  <label>Anything to add? <i>(optional)</i><textarea id="lunote" rows="2" maxlength="500" placeholder="For example, delivery by Friday"></textarea></label>
  <input id="luhp" tabindex="-1" autocomplete="off" aria-hidden="true" class="luhp">
  <p class="luerr" id="luerr" role="alert" hidden></p>
  <div class="luacts"><button type="submit" class="ownbtn" id="lugo">Send list for rates</button><a class="luwa" href="${WAMSG}" target="_blank" rel="noopener">or send it on WhatsApp</a></div>
  <p class="lusub">This only asks for rates. It's not an order yet.</p>
</form>
<div class="ludone" id="ludone" role="status" hidden></div>`;

const $ = id => document.getElementById(id), form = $('luf'), btn = $('lupen');
function open(scroll) {
  form.hidden = false; $('ludone').hidden = true; btn.setAttribute('aria-expanded', 'true');
  const qb = $('qbiz'); if (qb && qb.value.trim() && !$('lubiz').value) $('lubiz').value = qb.value.trim();
  if (scroll) card.scrollIntoView({behavior: 'smooth', block: 'start'});
  setTimeout(() => $('lubiz').value ? $('luph').focus() : $('lubiz').focus(), scroll ? 400 : 0);
}
btn.addEventListener('click', () => form.hidden ? open(false) : (form.hidden = true, btn.setAttribute('aria-expanded', 'false')));
// the quote list drawer and the bottom bar point here too
for (const id of ['qownl', 'qbown', 'hupl']) { const a = $(id); if (!a) continue;
  a.removeAttribute('target'); a.href = '#catalog';
  a.addEventListener('click', e => { e.preventDefault(); const c = document.querySelector('.qwrap'); if (c && !c.hidden) { const x = document.querySelector('[data-qclose],.qx,#qclose'); x ? x.click() : (c.hidden = true, document.documentElement.classList.remove('qlock')); } open(true); });
}
const qo = $('qownl'); if (qo) qo.textContent = 'Upload a photo of it';

const err = m => { const e = $('luerr'); e.innerHTML = m; e.hidden = !m; };
let sbp = null;
function client() {
  if (sbp) return sbp;
  sbp = new Promise((res, rej) => {
    if (window.supabase) return res(window.supabase.createClient(CFG.url, CFG.key, {auth: {persistSession: false, autoRefreshToken: false}}));
    const s = document.createElement('script'); s.src = 'js/supabase.js';
    s.onload = () => res(window.supabase.createClient(CFG.url, CFG.key, {auth: {persistSession: false, autoRefreshToken: false}}));
    s.onerror = () => { sbp = null; rej(new Error('load')); };
    document.head.appendChild(s);
  });
  return sbp;
}
const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));

form.addEventListener('submit', async e => {
  e.preventDefault(); err('');
  const biz = $('lubiz').value.trim(), note = $('lunote').value.trim(), f = $('lufile').files[0];
  let ph = $('luph').value.replace(/\D/g, ''); if (ph.length === 12 && ph.startsWith('91')) ph = ph.slice(2); if (ph.length === 11 && ph.startsWith('0')) ph = ph.slice(1);
  if (!biz) { err('Please write your business name.'); return $('lubiz').focus(); }
  if (!/^[6-9][0-9]{9}$/.test(ph)) { err('Please write a 10-digit mobile number, so we can send you the rates.'); return $('luph').focus(); }
  if (!f) { err('Please choose a photo or PDF of your list.'); return $('lufile').focus(); }
  if (!TYPES[f.type]) { err('This file type doesn\'t work. Please choose a JPG, PNG or PDF.'); return $('lufile').focus(); }
  if (f.size > MAX) { err('This file is bigger than 10 MB. Please send a smaller photo, or <a href="' + WAMSG + '" target="_blank" rel="noopener">send it on WhatsApp</a>.'); return $('lufile').focus(); }
  const done = () => { form.hidden = true; form.reset(); btn.setAttribute('aria-expanded', 'false');
    const d = $('ludone'); d.innerHTML = `<b>Thank you, ${esc(biz)}. We got your list.</b><span>We'll send the rates to ${ph.slice(0, 5)} ${ph.slice(5)}.</span>`; d.hidden = false; };
  if ($('luhp').value) return done();   // filled only by spam bots
  const go = $('lugo'); go.disabled = true; go.textContent = 'Sending…';
  try {
    const sb = await client();
    const path = 'incoming/' + uuid() + '.' + TYPES[f.type];
    const up = await sb.storage.from('list-uploads').upload(path, f, {contentType: f.type, upsert: false});
    if (up.error) throw up.error;
    const ins = await sb.from('list_uploads').insert({business_name: biz, phone: ph, note: note || null, file_path: path, file_type: f.type});
    if (ins.error) throw ins.error;
    done();
  } catch (x) {
    err('Your list didn\'t go through. Please check your internet and try again, or <a href="' + WAMSG + '" target="_blank" rel="noopener">send it on WhatsApp</a>.');
  } finally { go.disabled = false; go.textContent = 'Send list for rates'; }
});
})();
