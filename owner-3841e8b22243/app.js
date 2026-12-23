// Annapurna owner dashboard: reads and writes the owner's own Supabase tables.
(() => {
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const rs = n => "₹" + Number(n || 0).toLocaleString("en-IN", {maximumFractionDigits: 2});
const d = s => { const [y, m, dd] = String(s).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, dd); };
const iso = dt => dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
const addDays = (dt, n) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + n);
const dayDiff = (a, b) => Math.round((a - b) / 864e5);
const fd = (dt, o = {day: "numeric", month: "short", year: "numeric"}) => dt.toLocaleDateString("en-IN", o);
const fds = dt => fd(dt, {day: "numeric", month: "short"});
const fdw = dt => dt.toLocaleDateString("en-IN", {weekday: "short", day: "numeric", month: "short"});
const ph = p => String(p).slice(0, 5) + " " + String(p).slice(5);
const num = v => { const n = parseFloat(String(v).replace(/[^\d.]/g, "")); return isFinite(n) ? n : 0; };
const newPin = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return String(1000 + a[0] % 9000); };
const inDays = n => n === 0 ? "today" : "in " + n + " day" + (n === 1 ? "" : "s");
const MODES = ["UPI", "Cash", "Cheque", "NEFT bank transfer", "Other"];

let sb = null, TODAY = new Date();
let buyers = [], bills = [], pays = [], lists = [];

function nice(e) {
  const m = (e && e.message) || "";
  if (e && e.code === "23505") return m.includes("phone") ? "Another buyer already has this mobile number." : m.includes("bill_no") ? "A bill with this number is already saved." : "This is already saved.";
  if (/JWT|session|auth/i.test(m)) return "You've been logged out. Please log in again.";
  if (/Failed to fetch|NetworkError/i.test(m)) return "Couldn't reach the server. Check your internet and try again.";
  return m || "Something went wrong. Please try again.";
}

// ---------- derived figures ----------
function derive() {
  TODAY = new Date(); TODAY = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate());
  const byId = Object.fromEntries(buyers.map(b => [b.id, b]));
  const paidOn = {};
  pays.forEach(p => { if (p.bill_id) paidOn[p.bill_id] = (paidOn[p.bill_id] || 0) + Number(p.amount); });
  bills.forEach(x => {
    const b = byId[x.buyer_id];
    x.buyer = b; x.date = d(x.bill_date); x.del = x.delivered_on ? d(x.delivered_on) : null;
    x.paidAmt = paidOn[x.id] || 0;
    x.owed = x.paid_on ? 0 : Math.max(0, Number(x.total) - x.paidAmt);
    x.open = !x.paid_on && x.owed > 0;
    x.due = addDays(x.date, b ? b.credit_days : 15);
    x.left = dayDiff(x.due, TODAY);
    x.items = (x.bill_items || []).slice().sort((a, c) => a.id - c.id);
  });
  bills.sort((a, c) => c.date - a.date || c.id - a.id);
  buyers.forEach(b => {
    b.open = bills.filter(x => x.buyer_id === b.id && x.open).sort((a, c) => a.due - c.due);
    b.used = b.open.reduce((t, x) => t + x.owed, 0);
    b.odAmt = b.open.filter(x => x.left < 0).reduce((t, x) => t + x.owed, 0);
    b.next = b.open.find(x => x.left >= 0);
  });
}

const dueChip = x => x.left < 0 ? `<span class="chip bad">Overdue by ${-x.left} day${x.left === -1 ? "" : "s"}</span>` : x.left <= 3 ? `<span class="chip warn">Due ${inDays(x.left)}</span>` : `<span class="chip mu">Due ${fds(x.due)}</span>`;
const billChip = x => x.open ? dueChip(x) : `<span class="chip ok">Paid${x.paid_on ? " " + fds(d(x.paid_on)) : ""}</span>`;
function statusChip(b) {
  if (!b.login_enabled) return `<span class="chip mu">Login turned off</span>`;
  if (b.odAmt) return `<span class="chip bad">${rs(b.odAmt)} overdue</span>`;
  if (b.next && b.next.left <= 3) return `<span class="chip warn">${rs(b.next.owed)} due ${inDays(b.next.left)}</span>`;
  if (b.next) return `<span class="chip mu">Next due ${fds(b.next.due)}</span>`;
  return `<span class="chip ok">Nothing due</span>`;
}
const empty = t => `<p class="sub empty">${t}</p>`;

// ---------- main screen ----------
function render() {
  derive();
  $("supd").textContent = `As of ${fdw(TODAY)}. Add a bill when you make one, and record a payment when it comes in.`;
  const open = bills.filter(x => x.open), total = open.reduce((t, x) => t + x.owed, 0);
  const od = open.filter(x => x.left < 0), odB = new Set(od.map(x => x.buyer_id));
  const week = open.filter(x => x.left >= 0 && x.left <= 7);
  const mStart = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1), monthName = TODAY.toLocaleDateString("en-IN", {month: "long"});
  const rec = pays.filter(p => d(p.paid_on) >= mStart).reduce((t, p) => t + Number(p.amount), 0);
  $("snums").innerHTML = [
    ["To collect", rs(total), `from ${new Set(open.map(x => x.buyer_id)).size} buyer${new Set(open.map(x => x.buyer_id)).size === 1 ? "" : "s"}`, ""],
    ["Overdue", rs(od.reduce((t, x) => t + x.owed, 0)), `${odB.size} buyer${odB.size === 1 ? "" : "s"} late`, "bad"],
    ["Due in next 7 days", rs(week.reduce((t, x) => t + x.owed, 0)), `${week.length} bill${week.length === 1 ? "" : "s"}`, ""],
    ["Received in " + monthName, rs(rec), "so far", ""]
  ].map(([l, v, s, c]) => `<div class="${c}"><span class="l">${l}</span><span class="big">${v}</span><span class="s">${s}</span></div>`).join("");

  const owing = buyers.filter(b => b.used > 0).sort((a, c) => c.used - a.used);
  const mx = Math.max(1, ...owing.map(b => b.used)), w = n => (n / mx * 100).toFixed(2) + "%";
  $("sowe").innerHTML = owing.map(b => `<div class="hb"><div class="t"><span>${esc(b.name)}</span><b>${rs(b.used)}</b></div><div class="bar" role="img" aria-label="${rs(b.used)} owed, ${rs(b.odAmt)} overdue"><i class="o" style="width:${w(b.odAmt)}"></i><i class="u" style="width:${w(b.used - b.odAmt)}"></i></div></div>`).join("")
    || empty("Nobody owes you anything right now.");

  const sum = f => open.filter(f).reduce((t, x) => t + x.owed, 0);
  const grp = [["Overdue", sum(x => x.left < 0), "bad"], ["Next 7 days", sum(x => x.left >= 0 && x.left <= 7), ""], ["8 to 14 days", sum(x => x.left > 7 && x.left <= 14), ""], ["Later", sum(x => x.left > 14), ""]];
  const gmx = Math.max(1, ...grp.map(g => g[1])), short = n => n >= 1e5 ? "₹" + (n / 1e5).toFixed(2) + "L" : n >= 1000 ? "₹" + Math.round(n / 1000) + "k" : rs(n);
  $("swhen").innerHTML = open.length ? grp.map(([l, v, c]) => `<div class="vb ${c}"><span class="v">${short(v)}</span><span class="col"><i style="height:${(v / gmx * 100).toFixed(2)}%" role="img" aria-label="${l}: ${rs(v)}"></i></span><span class="l">${l}</span></div>`).join("")
    : empty("No unpaid bills.");

  $("blist").innerHTML = buyers.slice().sort((a, c) => a.name.localeCompare(c.name)).map(b => {
    const pct = n => (b.credit_limit > 0 ? Math.min(100, n / b.credit_limit * 100) : 0).toFixed(2) + "%";
    return `<button class="brow" type="button" data-id="${b.id}">
      <span><span class="n">${esc(b.name)}</span><span class="p">${b.contact ? esc(b.contact) + " · " : ""}+91 ${esc(ph(b.phone))}</span></span>
      <span class="mini"><span>${rs(b.used)} used of ${rs(b.credit_limit)} · ${b.credit_days} days credit</span><span class="bar"><i class="o" style="width:${pct(b.odAmt)}"></i><i class="u" style="width:${pct(b.used - b.odAmt)}"></i></span></span>
      <span>${statusChip(b)}</span></button>`;
  }).join("") || empty("No buyers yet. Tap “+ Create buyer account” to add your first one.");

  $("sdue").innerHTML = open.slice().sort((a, c) => a.due - c.due).map(x => `<button class="drow drowb" type="button" data-bill="${x.id}"><div><div class="a">${rs(x.owed)}</div><div class="d">${esc(x.buyer ? x.buyer.name : "")} · bill ${esc(x.bill_no)} · due ${fdw(x.due)}</div></div>${dueChip(x)}</button>`).join("")
    || empty("Nothing to collect.");
  const byId = Object.fromEntries(buyers.map(b => [b.id, b]));
  $("spays").innerHTML = pays.slice(0, 12).map(p => `<div class="pay"><div><div><b>${fd(d(p.paid_on))}</b> · ${esc(byId[p.buyer_id] ? byId[p.buyer_id].name : "")}</div><div class="d">${esc(p.mode)}${p.bill_id && bills.find(x => x.id === p.bill_id) ? " · bill " + esc(bills.find(x => x.id === p.bill_id).bill_no) : ""}</div></div><div class="a">${rs(p.amount)}</div></div>`).join("")
    || empty("No payments recorded yet.");
  $("sbills").innerHTML = bills.slice(0, 20).map(x => `<button class="drow drowb" type="button" data-bill="${x.id}"><div><div class="a">${rs(x.total)}</div><div class="d">${esc(x.buyer ? x.buyer.name : "")} · bill ${esc(x.bill_no)} · ${fds(x.date)}</div></div>${billChip(x)}</button>`).join("")
    || empty("No bills yet. Tap “+ Add a bill” after you make one.");
  const needBuyer = !buyers.length;
  $("addb").disabled = needBuyer; $("addp").disabled = needBuyer || !open.length;
}

async function load() {
  $("serr").hidden = true;
  const [r1, r2, r3, r4] = await Promise.all([
    sb.from("buyers").select("id,name,tally_name,contact,phone,credit_limit,credit_days,login_enabled,created_at").order("name"),
    sb.from("bills").select("id,buyer_id,bill_no,bill_date,delivered_on,paid_on,total,source,bill_items(id,item_name,unit,qty,rate,amount)").order("bill_date", {ascending: false}),
    sb.from("payments").select("id,buyer_id,bill_id,paid_on,amount,mode,note,created_at").order("paid_on", {ascending: false}).order("id", {ascending: false}),
    sb.from("list_uploads").select("id,business_name,phone,note,file_path,file_type,status,created_at").order("created_at", {ascending: false}).limit(100)
  ]);
  const e = r1.error || r2.error || r3.error || r4.error;
  if (e) { $("serr").textContent = "Couldn't load your data: " + nice(e); $("serr").hidden = false; return false; }
  buyers = r1.data; bills = r2.data; pays = r3.data; lists = r4.data;
  render(); renderLists(); return true;
}

// ---------- sheets ----------
function sheet(html, focusId) { $("sheet").innerHTML = html; $("shade").hidden = false; ($(focusId) || $("close")).focus(); }
function closeSheet() { $("shade").hidden = true; $("sheet").innerHTML = ""; }
const head = (t, s) => `<div class="shd"><div><h3 id="shh">${t}</h3>${s ? `<p class="sub">${s}</p>` : ""}</div><button class="x" type="button" id="close" aria-label="Close">×</button></div>`;
const fail = (id, e) => { const el = $(id); if (el) { el.textContent = typeof e === "string" ? e : nice(e); el.hidden = false; } };
function busy(form, on) { form && form.querySelectorAll("button").forEach(b => b.disabled = on); }
const buyerOpts = sel => buyers.slice().sort((a, c) => a.name.localeCompare(c.name)).map(b => `<option value="${b.id}"${b.id === sel ? " selected" : ""}>${esc(b.name)}</option>`).join("");
const selStyle = `style="border:0;background:transparent;color:inherit;width:100%;font:inherit;font-size:17px;padding:12px 0;outline:0"`;

function manage(id, msg = "") {
  const b = buyers.find(x => x.id === id); if (!b) return closeSheet();
  sheet(head(esc(b.name), `${b.contact ? esc(b.contact) + " · " : ""}+91 ${esc(ph(b.phone))}`) + `
    <div class="facts"><div><span>Credit used</span><b>${rs(b.used)}</b></div><div><span>Credit left</span><b>${rs(b.credit_limit - b.used)}</b></div><div><span>Overdue</span><b>${rs(b.odAmt)}</b></div><div><span>Login</span><b>${b.login_enabled ? "On" : "Turned off"}</b></div></div>
    <div class="acts"><button class="btn sm" type="button" data-addbill="${b.id}">+ Add a bill</button>${b.open.length ? `<button class="btn ghost sm" type="button" data-addpay="${b.id}">Record a payment</button>` : ""}</div>
    <form class="fgrid" id="ef" data-id="${b.id}" novalidate>
      <div class="two">
        <label for="eLimit">Credit limit<div class="fld"><span>₹</span><input id="eLimit" inputmode="numeric" value="${Number(b.credit_limit)}"></div></label>
        <label for="eDays">Credit days<div class="fld"><input id="eDays" inputmode="numeric" value="${b.credit_days}"><span>days</span></div></label>
      </div>
      <span class="otpnote">Each bill is due this many days after its bill date. Changing it moves the due dates of this buyer's unpaid bills too.</span>
      <p class="err" id="eerr" hidden></p>
      <button class="btn" type="submit">Save changes</button>
      ${msg ? `<p class="okmsg">${msg}</p>` : ""}
    </form>
    <div class="sec"><h4>Unpaid bills</h4>${b.open.map(x => `<button class="drow drowb" type="button" data-bill="${x.id}"><div><div class="a">${rs(x.owed)}</div><div class="d">Bill ${esc(x.bill_no)} · billed ${fds(x.date)} · due ${fdw(x.due)}</div></div>${dueChip(x)}</button>`).join("") || `<p class="sub">None.</p>`}</div>
    <div class="sec"><h4>PIN</h4><p class="sub">If the buyer forgets their PIN, make a new one and tell them. Their old PIN stops working.</p><div id="pinout"></div><p class="err" id="perr" hidden></p><button class="btn ghost" type="button" id="rpin" data-id="${b.id}">Reset PIN</button></div>
    <div class="sec"><h4>Login</h4><p class="sub">${b.login_enabled ? "Turn off their login if they stop buying from you. Their bills stay saved." : "Their login is off. Turn it on to let them see their account again."}</p><p class="err" id="terr" hidden></p><button class="btn ghost" type="button" id="tog" data-id="${b.id}">${b.login_enabled ? "Turn off login" : "Turn login back on"}</button></div>`);
}
async function saveBuyer(f) {
  const id = +f.dataset.id, lim = num($("eLimit").value), days = Math.round(num($("eDays").value));
  if (!(lim > 0) || !(days >= 1 && days <= 90)) return fail("eerr", "Enter a credit limit above zero and credit days from 1 to 90.");
  busy(f, true);
  const {error} = await sb.from("buyers").update({credit_limit: lim, credit_days: days}).eq("id", id);
  busy(f, false);
  if (error) return fail("eerr", error);
  await load(); manage(id, `Saved. Bills are now due ${days} days after the bill date.`);
}

function create() {
  sheet(head("Create buyer account", "Fill this in once. You give the buyer their mobile number and PIN.") + `
    <form class="fgrid" id="cf" novalidate autocomplete="off">
      <label for="cName">Business name<div class="fld"><input id="cName" autocomplete="off" placeholder="Hotel, restaurant or caterer"></div></label>
      <label for="cTally">Name in Tally<div class="fld"><input id="cTally" autocomplete="off" placeholder="Their ledger name in Tally"></div><span class="otpnote">Optional. Helps match their Tally bills later.</span></label>
      <div class="two">
        <label for="cContact">Contact person<div class="fld"><input id="cContact" autocomplete="off"></div></label>
        <label for="cPhone">Mobile number<div class="fld"><span>+91</span><input id="cPhone" inputmode="numeric" maxlength="10" autocomplete="off"></div></label>
      </div>
      <div class="two">
        <label for="cLimit">Credit limit<div class="fld"><span>₹</span><input id="cLimit" inputmode="numeric" value="50000"></div></label>
        <label for="cDays">Credit days<div class="fld"><input id="cDays" inputmode="numeric" value="15"><span>days</span></div></label>
      </div>
      <p class="err" id="cerr" hidden></p>
      <button class="btn" type="submit">Create account</button>
    </form>`, "cName");
}
async function createBuyer(f) {
  const v = id => $(id).value.trim(), phone = v("cPhone").replace(/\D/g, ""), lim = num(v("cLimit")), days = Math.round(num(v("cDays")));
  const err = !v("cName") ? "Enter the business name." : phone.length !== 10 ? "Enter a 10-digit mobile number." : !(lim > 0) ? "Enter a credit limit." : !(days >= 1 && days <= 90) ? "Enter credit days from 1 to 90." : "";
  if (err) return fail("cerr", err);
  busy(f, true);
  const {data, error} = await sb.from("buyers").insert({name: v("cName"), tally_name: v("cTally") || null, contact: v("cContact") || null, phone, credit_limit: lim, credit_days: days}).select("id").single();
  if (error) { busy(f, false); return fail("cerr", error); }
  const pin = newPin(), r = await sb.rpc("set_buyer_pin", {p_buyer_id: data.id, p_pin: pin});
  await load();
  sheet(head("Account created", esc(v("cName") || buyers.find(b => b.id === data.id).name)) + `
    <p style="margin-top:14px">Give the buyer these details:</p>
    <div class="facts"><div><span>Mobile number</span><b>+91 ${esc(ph(phone))}</b></div><div><span>PIN</span><b>${r.error ? "Not set" : pin}</b></div><div><span>Credit limit</span><b>${rs(lim)}</b></div><div><span>Credit days</span><b>${days} days</b></div></div>
    ${r.error ? `<p class="err">The account is saved, but the PIN wasn't: ${esc(nice(r.error))} Open the buyer and tap Reset PIN.</p>` : `<p class="otpnote">This PIN is shown only now. If it's lost, open the buyer and tap Reset PIN. Buyers can't log in to see their account yet; that comes next.</p>`}
    <button class="btn" type="button" id="done" style="margin-top:16px">Done</button>`, "done");
}

function addBill(buyerId) {
  sheet(head("Add a bill", "Copy it from Tally: the bill number, date and items.") + `
    <form class="fgrid" id="bf" novalidate autocomplete="off">
      <label for="bBuyer">Buyer<div class="fld"><select id="bBuyer" ${selStyle}>${buyerOpts(buyerId)}</select></div></label>
      <div class="two">
        <label for="bNo">Bill number<div class="fld"><input id="bNo" autocomplete="off"></div></label>
        <label for="bDate">Bill date<div class="fld"><input id="bDate" type="date" value="${iso(TODAY)}"></div></label>
      </div>
      <div><b style="font-size:15px">Items</b><div class="irows" id="irows"></div><button class="lnk" type="button" id="iadd">+ Add another item</button></div>
      <div class="facts"><div><span>Bill total</span><b id="btot">₹0</b></div><div><span>Payment due</span><b id="bdue"></b></div></div>
      <label class="chk"><input type="checkbox" id="bDel"> Already delivered</label>
      <p class="err" id="berr" hidden></p>
      <button class="btn" type="submit">Save bill</button>
    </form>`, "bNo");
  addRow(); addRow(); billCalc();
}
function addRow() {
  const r = document.createElement("div"); r.className = "irow";
  r.innerHTML = `<input class="iname" placeholder="Item" aria-label="Item"><input class="iunit" placeholder="Unit" aria-label="Unit"><input class="iqty" inputmode="decimal" placeholder="Qty" aria-label="Quantity"><input class="irate" inputmode="decimal" placeholder="Rate ₹" aria-label="Rate"><span class="iamt">₹0</span>`;
  $("irows").appendChild(r);
}
function readRows() {
  return [...document.querySelectorAll("#irows .irow")].map(r => ({
    item_name: r.querySelector(".iname").value.trim(), unit: r.querySelector(".iunit").value.trim() || null,
    qty: num(r.querySelector(".iqty").value), rate: num(r.querySelector(".irate").value), el: r
  }));
}
function billCalc() {
  if (!$("bf")) return;
  let t = 0;
  readRows().forEach(x => { const a = Math.round(x.qty * x.rate * 100) / 100; t += a; x.el.querySelector(".iamt").textContent = rs(a); });
  $("btot").textContent = rs(t);
  const b = buyers.find(x => x.id === +$("bBuyer").value), v = $("bDate").value;
  $("bdue").textContent = b && v ? fdw(addDays(d(v), b.credit_days)) : "";
}
async function saveBill(f) {
  const buyer_id = +$("bBuyer").value, bill_no = $("bNo").value.trim(), bill_date = $("bDate").value;
  const rows = readRows().filter(x => x.item_name || x.qty || x.rate);
  if (!buyer_id || !bill_no || !bill_date) return fail("berr", "Enter the bill number and the bill date.");
  if (!rows.length) return fail("berr", "Add at least one item.");
  if (rows.some(x => !x.item_name || !(x.qty > 0))) return fail("berr", "Each item needs a name and a quantity.");
  const total = Math.round(rows.reduce((t, x) => t + x.qty * x.rate, 0) * 100) / 100;
  busy(f, true);
  const {data, error} = await sb.from("bills").insert({buyer_id, bill_no, bill_date, total, delivered_on: $("bDel").checked ? bill_date : null}).select("id").single();
  if (error) { busy(f, false); return fail("berr", error); }
  const r = await sb.from("bill_items").insert(rows.map(x => ({bill_id: data.id, item_name: x.item_name, unit: x.unit, qty: x.qty, rate: x.rate})));
  if (r.error) { await sb.from("bills").delete().eq("id", data.id); busy(f, false); return fail("berr", r.error); }
  await load(); billView(data.id, "Bill saved.");
}

function billView(id, msg = "") {
  const x = bills.find(b => b.id === id); if (!x) return closeSheet();
  const pl = pays.filter(p => p.bill_id === id);
  sheet(head("Bill " + esc(x.bill_no), `${esc(x.buyer ? x.buyer.name : "")} · ${rs(x.total)}`) + `
    ${msg ? `<p class="okmsg">${msg}</p>` : ""}
    <div class="facts">
      <div><span>Bill date</span><b>${fdw(x.date)}</b></div>
      <div><span>Delivered</span><b>${x.del ? fdw(x.del) : "Not yet"}</b></div>
      <div><span>Payment due</span><b>${fdw(x.due)}</b></div>
      <div><span>Status</span><b>${x.open ? (x.left < 0 ? "Overdue by " + (-x.left) + " days" : "Not paid yet") + (x.paidAmt ? ", " + rs(x.owed) + " left" : "") : "Paid"}</b></div>
    </div>
    ${x.items.length ? `<table><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Amount</th></tr></thead>
    <tbody>${x.items.map(l => `<tr><td>${esc(l.item_name)}${l.unit ? `<br><small class="sub">${esc(l.unit)}</small>` : ""}</td><td class="r">${Number(l.qty)}</td><td class="r">${rs(l.rate)}</td><td class="r">${rs(l.amount)}</td></tr>`).join("")}</tbody>
    <tfoot><tr><td colspan="3">Total</td><td class="r">${rs(x.total)}</td></tr></tfoot></table>` : ""}
    ${pl.length ? `<div class="sec"><h4>Payments on this bill</h4>${pl.map(p => `<div class="pay"><div><div><b>${fd(d(p.paid_on))}</b> · ${esc(p.mode)}</div>${p.note ? `<div class="d">${esc(p.note)}</div>` : ""}</div><div class="a">${rs(p.amount)}</div></div>`).join("")}</div>` : ""}
    <p class="err" id="verr" hidden></p>
    <div class="acts">
      ${x.open ? `<button class="btn sm" type="button" data-addpay="${x.buyer_id}" data-forbill="${x.id}">Record a payment</button>` : ""}
      ${x.del ? "" : `<button class="btn ghost sm" type="button" id="mdel" data-id="${x.id}">Mark delivered today</button>`}
      <button class="btn ghost sm" type="button" data-buyer="${x.buyer_id}">Open ${esc(x.buyer ? x.buyer.name : "buyer")}</button>
      ${pl.length ? "" : `<button class="lnk danger" type="button" id="bdelx" data-id="${x.id}">Delete this bill</button>`}
    </div>`);
}

function addPay(buyerId, billId) {
  const b = buyers.find(x => x.id === buyerId) || buyers.find(x => x.open && x.open.length) || buyers[0];
  sheet(head("Record a payment", "When a buyer pays, note it here against their bill.") + `
    <form class="fgrid" id="pf" novalidate autocomplete="off">
      <label for="pBuyer">Buyer<div class="fld"><select id="pBuyer" ${selStyle}>${buyerOpts(b ? b.id : 0)}</select></div></label>
      <label for="pBill">Bill<div class="fld"><select id="pBill" ${selStyle}></select></div></label>
      <div class="two">
        <label for="pAmt">Amount<div class="fld"><span>₹</span><input id="pAmt" inputmode="decimal"></div></label>
        <label for="pDate">Date received<div class="fld"><input id="pDate" type="date" value="${iso(TODAY)}"></div></label>
      </div>
      <label for="pMode">How they paid<div class="fld"><select id="pMode" ${selStyle}>${MODES.map(m => `<option>${m}</option>`).join("")}</select></div></label>
      <label for="pNote">Note<div class="fld"><input id="pNote" autocomplete="off" placeholder="Optional, like a UPI or cheque reference"></div></label>
      <p class="err" id="pferr" hidden></p>
      <button class="btn" type="submit">Save payment</button>
    </form>`, "pAmt");
  fillBills(billId);
}
function fillBills(billId) {
  const b = buyers.find(x => x.id === +$("pBuyer").value), list = b ? b.open : [];
  $("pBill").innerHTML = list.map(x => `<option value="${x.id}"${x.id === billId ? " selected" : ""}>Bill ${esc(x.bill_no)} · ${rs(x.owed)} left · due ${fds(x.due)}</option>`).join("") || `<option value="">No unpaid bills</option>`;
  const x = list.find(y => y.id === +$("pBill").value);
  $("pAmt").value = x ? x.owed : "";
}
async function savePay(f) {
  const buyer_id = +$("pBuyer").value, bill_id = +$("pBill").value, amount = Math.round(num($("pAmt").value) * 100) / 100, paid_on = $("pDate").value;
  const x = bills.find(y => y.id === bill_id);
  if (!bill_id || !x) return fail("pferr", "Pick the bill this payment is for.");
  if (!(amount > 0)) return fail("pferr", "Enter the amount received.");
  if (!paid_on) return fail("pferr", "Enter the date you received it.");
  if (amount > x.owed + 0.001) return fail("pferr", `That's more than the ${rs(x.owed)} left on this bill.`);
  busy(f, true);
  const {error} = await sb.from("payments").insert({buyer_id, bill_id, amount, paid_on, mode: $("pMode").value, note: $("pNote").value.trim() || null});
  if (error) { busy(f, false); return fail("pferr", error); }
  let done = false;
  if (amount >= x.owed - 0.001) { const r = await sb.from("bills").update({paid_on}).eq("id", bill_id); done = !r.error; }
  await load(); billView(bill_id, done ? "Payment saved. This bill is now fully paid." : "Payment saved.");
}

// ---------- events ----------
$("sheet").addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === "ef") saveBuyer(f);
  if (f.id === "cf") createBuyer(f);
  if (f.id === "bf") saveBill(f);
  if (f.id === "pf") savePay(f);
});
$("sheet").addEventListener("click", async e => {
  const t = e.target.closest("button"); if (!t) return;
  if (t.id === "close" || t.id === "done") return closeSheet();
  if (t.id === "iadd") { addRow(); return; }
  if (t.dataset.bill) return billView(+t.dataset.bill);
  if (t.dataset.buyer) return manage(+t.dataset.buyer);
  if (t.dataset.addbill) return addBill(+t.dataset.addbill);
  if (t.dataset.addpay) return addPay(+t.dataset.addpay, t.dataset.forbill ? +t.dataset.forbill : 0);
  if (t.id === "rpin") {
    const pin = newPin(); t.disabled = true;
    const {error} = await sb.rpc("set_buyer_pin", {p_buyer_id: +t.dataset.id, p_pin: pin}); t.disabled = false;
    if (error) return fail("perr", error);
    $("perr").hidden = true; $("pinout").innerHTML = `<div class="pinbox"><span>New PIN to give the buyer</span><b>${pin}</b></div>`;
  }
  if (t.id === "tog") {
    const id = +t.dataset.id, on = !buyers.find(x => x.id === id).login_enabled; t.disabled = true;
    const {error} = await sb.from("buyers").update({login_enabled: on}).eq("id", id); t.disabled = false;
    if (error) return fail("terr", error);
    await load(); manage(id, on ? "Login turned back on." : "Login turned off.");
  }
  if (t.id === "mdel") {
    const id = +t.dataset.id; t.disabled = true;
    const {error} = await sb.from("bills").update({delivered_on: iso(TODAY)}).eq("id", id); t.disabled = false;
    if (error) return fail("verr", error);
    await load(); billView(id, "Marked as delivered today.");
  }
  if (t.id === "bdelx") {
    const id = +t.dataset.id, x = bills.find(b => b.id === id);
    if (!confirm(`Delete bill ${x.bill_no}? This can't be undone.`)) return;
    const {error} = await sb.from("bills").delete().eq("id", id);
    if (error) return fail("verr", error);
    await load(); closeSheet();
  }
});
$("sheet").addEventListener("input", e => { if (e.target.closest("#bf")) billCalc(); });
$("sheet").addEventListener("change", e => {
  if (e.target.id === "bBuyer" || e.target.id === "bDate") billCalc();
  if (e.target.id === "pBuyer") fillBills(0);
  if (e.target.id === "pBill") { const x = bills.find(y => y.id === +$("pBill").value); $("pAmt").value = x ? x.owed : ""; }
});
$("shade").addEventListener("click", e => { if (e.target.id === "shade") closeSheet(); });
addEventListener("keydown", e => { if (e.key === "Escape" && !$("shade").hidden) closeSheet(); });
$("seller").addEventListener("click", e => {
  const t = e.target.closest("button"); if (!t) return;
  if (t.dataset.id) return manage(+t.dataset.id);
  if (t.dataset.bill) return billView(+t.dataset.bill);
  if (t.id === "newb") return create();
  if (t.id === "addb") return addBill(0);
  if (t.id === "addp") return addPay(0, 0);
  if (t.id === "sreload") return load();
  if (t.id === "sout" && window.annapurnaSignOut) return window.annapurnaSignOut();
});

// ---------- lists that buyers uploaded on the website ----------
function renderLists() {
  const box = $("slists"), n = lists.filter(x => x.status === "new").length;
  $("slh").textContent = n ? `Uploaded lists (${n} new)` : "Uploaded lists";
  if (!lists.length) { box.innerHTML = `<p class="sub empty">No lists yet. When a buyer uploads a photo or PDF of their item list on the website, it shows up here.</p>`; return; }
  box.innerHTML = lists.map(x => {
    const t = new Date(x.created_at), kind = x.file_type === "application/pdf" ? "PDF" : "Photo";
    return `<div class="lrow"><div class="lmain"><b>${esc(x.business_name)}</b> ${x.status === "new" ? `<span class="chip warn">New</span>` : `<span class="chip mu">Seen</span>`}
      <p class="sub">${kind} · ${fdw(t)}, ${t.toLocaleTimeString("en-IN", {hour: "numeric", minute: "2-digit"})} · <a href="tel:+91${esc(x.phone)}">${ph(x.phone)}</a> · <a href="https://wa.me/91${esc(x.phone)}" target="_blank" rel="noopener">WhatsApp</a></p>
      ${x.note ? `<p class="lnote">${esc(x.note)}</p>` : ""}<p class="err" id="lerr${x.id}" role="alert" hidden></p></div>
      <div class="lacts"><button class="btn sm" type="button" data-lopen="${x.id}">Open list</button>${x.status === "new" ? `<button class="lnk" type="button" data-lseen="${x.id}">Mark seen</button>` : ""}<button class="lnk danger" type="button" data-ldel="${x.id}">Delete</button></div></div>`;
  }).join("");
}
$("slists").addEventListener("click", async e => {
  const t = e.target.closest("button"); if (!t) return;
  const id = +(t.dataset.lopen || t.dataset.lseen || t.dataset.ldel), x = lists.find(y => y.id === id); if (!x) return;
  const err = m => fail("lerr" + id, m);
  if (t.dataset.lopen) {
    const w = window.open("", "_blank"); t.disabled = true;
    const {data, error} = await sb.storage.from("list-uploads").createSignedUrl(x.file_path, 600); t.disabled = false;
    if (error || !data) { w && w.close(); return err(error && /not found/i.test(error.message) ? "This file is missing. The upload may not have finished." : error); }
    if (w) w.location = data.signedUrl; else location.href = data.signedUrl;
    if (x.status === "new") { const r = await sb.from("list_uploads").update({status: "seen"}).eq("id", id); if (!r.error) { x.status = "seen"; renderLists(); } }
  }
  if (t.dataset.lseen) {
    t.disabled = true; const {error} = await sb.from("list_uploads").update({status: "seen"}).eq("id", id); t.disabled = false;
    if (error) return err(error); x.status = "seen"; renderLists();
  }
  if (t.dataset.ldel) {
    if (!confirm(`Delete the list from ${x.business_name}? This can't be undone.`)) return;
    t.disabled = true;
    const r1 = await sb.storage.from("list-uploads").remove([x.file_path]);
    if (r1.error) { t.disabled = false; return err(r1.error); }
    const {error} = await sb.from("list_uploads").delete().eq("id", id); t.disabled = false;
    if (error) return err(error); lists = lists.filter(y => y.id !== id); renderLists();
  }
});

window.annapurnaStart = async client => { sb = client; return load(); };
})();
