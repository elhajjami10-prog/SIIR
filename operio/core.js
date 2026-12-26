/* Operio — état, calculs, outils */
const $ = (q, e = document) => e.querySelector(q);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
const num = v => { const n = parseFloat(String(v ?? '').replace(/[\s\u202f\u00a0]/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const p2 = n => String(n).padStart(2, '0');
const dk = t => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const fromDk = k => { const [y, m, d] = k.split('-').map(Number); return +new Date(y, m - 1, d, 12); };
const day0 = (t = Date.now(), back = 0) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - back); return +d; };

const KEY = 'operio.v1';
let S;
const load = () => { try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.v === 1) return j; } catch { } return null; };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { if (e.name === 'QuotaExceededError') toast(T('Mémoire du navigateur pleine : faites une sauvegarde.', 'ذاكرة المتصفح ممتلئة: قم بنسخة احتياطية.'), 1); } };
/* toute action de l'utilisateur fige la démo : elle n'est plus régénérée le lendemain */
const commit = () => { S.touched = true; save(); };

/* ---------- Langue et formats ---------- */
const T = (fr, ar) => S.lang === 'ar' ? ar : fr;
const nf = (n, d = 2) => Number(n || 0).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/[\u202f\u00a0]/g, ' ');
const money = n => nf(n) + ' DH';
const M = n => `<bdi class="num" dir="ltr">${money(n).replace(/ /g, '\u00a0')}</bdi>`;
const M0 = n => `<bdi class="num" dir="ltr">${nf(n, 0).replace(/ /g, '\u00a0')}\u00a0DH</bdi>`;
const Q = q => nf(q, Number.isInteger(r2(q)) ? 0 : r2(q * 10) % 1 ? 2 : 1);
const loc = () => S.lang === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-FR';
const fd = (t, o = { day: 'numeric', month: 'short' }) => new Date(t).toLocaleDateString(loc(), o);
const fdl = t => `${p2(new Date(t).getDate())}/${p2(new Date(t).getMonth() + 1)}/${new Date(t).getFullYear()}`;
const ft = t => `${p2(new Date(t).getHours())}:${p2(new Date(t).getMinutes())}`;
const pn = p => S.lang === 'ar' && p.a ? p.a : p.n;
const un = u => u === 'kg' ? T('kg', 'كغ') : u === 'l' ? T('L', 'لتر') : u === 'm' ? T('m', 'متر') : '';
const wa = (ph, txt) => { let n = String(ph || '').replace(/\D/g, ''); if (n.startsWith('00')) n = n.slice(2); if (n.startsWith('0')) n = '212' + n.slice(1); return `https://wa.me/${n}?text=${encodeURIComponent(txt)}`; };

const PAY = { cash: ['Espèces', 'نقدا', 'cash'], card: ['Carte bancaire', 'بطاقة بنكية', 'card'], cheque: ['Chèque', 'شيك', 'cheque'], bank: ['Virement', 'تحويل بنكي', 'bank'], credit: ['Crédit (carnet)', 'كريدي', 'book'] };
const payN = m => PAY[m] ? T(PAY[m][0], PAY[m][1]) : '';
const EXP = { loyer: ['Loyer', 'الكراء'], elec: ['Électricité et eau', 'الماء والكهرباء'], sal: ['Salaires', 'الأجور'], trans: ['Transport', 'النقل'], net: ['Internet et téléphone', 'الإنترنت والهاتف'], tax: ['Impôts et taxes', 'الضرائب'], autre: ['Autre', 'أخرى'] };
const DT = {
  FA: ['Facture', 'فاتورة', 'Factures', 'الفواتير'], DV: ['Devis', 'عرض أسعار', 'Devis', 'عروض الأسعار'],
  BL: ['Bon de livraison', 'سند تسليم', 'Bons de livraison', 'سندات التسليم'], BC: ['Bon de commande', 'سند طلب', 'Bons de commande', 'سندات الطلب']
};

/* ---------- Accès ---------- */
const by = (a, id) => a.find(x => x.id === id);
const prod = id => by(S.products, id), cli = id => by(S.clients, id), sup = id => by(S.sups, id);
const party = d => d.t === 'BC' ? sup(d.p) : cli(d.p);
const partyN = d => party(d)?.n || d.pn || T('Client de passage', 'زبون عابر');
const catN = id => { const c = by(S.cats, id); return c ? (S.lang === 'ar' && c.a ? c.a : c.n) : ''; };
const rates = () => S.shop.tva ? S.shop.rates.split(/[;,\s]+/).map(num).filter((x, i, a) => x >= 0 && x <= 100 && a.indexOf(x) === i) : [0];

/* ---------- Calculs ---------- */
/* Prix saisis TTC. Renvoie sous-total, remise, HT, TVA par taux, timbre, net à payer. */
function tot(o, st = S) {
  const sub = r2(o.L.reduce((q, l) => q + r2(l.q * l.u), 0)), disc = Math.min(r2(o.disc || 0), sub), ttc = r2(sub - disc);
  const on = st.shop.tva, g = {}; o.L.forEach(l => { const r = on ? +l.r || 0 : 0; g[r] = (g[r] || 0) + r2(l.q * l.u); });
  const ks = Object.keys(g).map(Number).sort((a, b) => b - a), byR = []; let left = ttc;
  ks.forEach((r, i) => { const t = i === ks.length - 1 ? r2(left) : r2(sub ? g[r] * ttc / sub : 0); left -= t; const ht = r2(t / (1 + r / 100)); byR.push({ r, ttc: t, ht, tva: r2(t - ht) }); });
  const ht = r2(byR.reduce((q, x) => q + x.ht, 0)), tb = o.tb ? r2(ttc * .0025) : 0;
  return { sub, disc, ttc, ht, tva: r2(ttc - ht), byR, tb, net: r2(ttc + tb) };
}
const ex = (a, r) => S.shop.tva ? a / (1 + (r || 0) / 100) : a;
const profit = o => { const t = tot(o); return r2(t.ht - o.L.reduce((q, l) => q + ex(l.q * (l.c || 0), l.r), 0)); };
/* Ventes réelles = tickets + factures (hors factures tirées d'un ticket, déjà compté) */
const revenue = (a = 0, b = Infinity) => [
  ...S.sales.filter(s => !s.x && s.d >= a && s.d < b),
  ...S.docs.filter(d => d.t === 'FA' && !d.x && !d.sale && d.d >= a && d.d < b)
];
const amt = o => o.t ? tot(o).net : o.tot;
const sum = (a, f) => r2(a.reduce((q, x) => q + f(x), 0));
const due = o => o.x ? 0 : o.sale ? due(by(S.sales, o.sale) || { x: 1 }) : Math.max(0, r2(amt(o) - (o.paid || 0)));

const openItems = c => [...S.sales.filter(s => s.c === c && s.m === 'credit' && due(s) > 0), ...S.docs.filter(d => d.t === 'FA' && !d.sale && d.p === c && due(d) > 0)].sort((a, b) => a.d - b.d);
const owes = c => r2(sum(openItems(c), due) - (cli(c)?.adv || 0));
const supOrders = s => S.docs.filter(d => d.t === 'BC' && d.p === s && d.st === 'recv' && due(d) > 0).sort((a, b) => a.d - b.d);
const weOwe = s => sum(supOrders(s), due);
const low = () => S.products.filter(p => p.cat !== 'serv' && p.qty <= p.min);

/* ---------- Mouvements ---------- */
const nextNo = t => { const k = t === 'T' ? 'T' : t + new Date().getFullYear(); S.seq[k] = (S.seq[k] || 0) + 1; return t === 'T' ? 'T-' + String(S.seq.T).padStart(5, '0') : `${t}-${new Date().getFullYear()}-${String(S.seq[k]).padStart(4, '0')}`; };
const move = (id, q, w, ref = '') => { const p = prod(id); if (!p || !q) return; p.qty = r2(p.qty + q); S.moves.push({ d: Date.now(), p: id, q, w, ref }); if (S.moves.length > 3000) S.moves.splice(0, 500); };
const moveAll = (o, sign, w) => o.L.forEach(l => l.p && move(l.p, sign * l.q, w, o.no));

function payClient(c, a, m, only) {
  let left = r2(a);
  for (const o of only ? [only] : openItems(c)) { const x = Math.min(left, due(o)); o.paid = r2((o.paid || 0) + x); left = r2(left - x); if (left <= 0) break; }
  if (left > 0 && cli(c)) cli(c).adv = r2((cli(c).adv || 0) + left);
  S.pays.push({ d: Date.now(), c, a: r2(a), m, w: only?.no || '' });
}
function paySup(s, a, m) {
  let left = r2(a);
  for (const o of supOrders(s)) { const x = Math.min(left, due(o)); o.paid = r2((o.paid || 0) + x); left = r2(left - x); if (left <= 0) break; }
  S.spays.push({ d: Date.now(), c: s, a: r2(a), m });
}
function makeSale(cart, m, c, given) {
  const t = tot({ L: cart.L, disc: discOf(cart) });
  const o = { id: uid(), no: nextNo('T'), d: Date.now(), L: cart.L.map(l => ({ ...l, c: prod(l.p)?.buy ?? l.c ?? 0 })), disc: t.disc, tot: t.ttc, m, c: c || '', paid: m === 'credit' ? 0 : t.ttc, given: m === 'cash' ? given : 0 };
  S.sales.push(o); moveAll(o, -1, 'sale');
  if (m === 'credit' && given > 0) { const a = Math.min(given, o.tot); o.paid = a; S.pays.push({ d: o.d, c, a, m: 'cash', w: o.no }); }
  return o;
}
const discOf = c => { const s = c.L.reduce((q, l) => q + r2(l.q * l.u), 0); return r2(Math.min(s, Math.max(0, c.dt === 'pc' ? s * Math.min(100, c.disc) / 100 : c.disc))); };
function cancel(o) {
  o.x = true; o.xd = Date.now();
  if (o.t === 'FA') { if (!o.sale && !o.bl) moveAll(o, 1, 'back'); if (o.paid && !o.sale && cli(o.p)) cli(o.p).adv = r2((cli(o.p).adv || 0) + o.paid); }
  else if (o.t === 'BL') { if (o.st === 'done') moveAll(o, 1, 'back'); }
  else if (!o.t) { S.docs.forEach(d => { if (d.sale === o.id) d.x = true; }); moveAll(o, 1, 'back'); if (o.m === 'credit' && o.paid && cli(o.c)) cli(o.c).adv = r2((cli(o.c).adv || 0) + o.paid); }
}
/* Coût moyen pondéré à la réception d'une commande */
function receive(o) {
  o.L.forEach(l => { const p = prod(l.p); if (!p) return; const q0 = Math.max(0, p.qty); p.buy = r2((q0 * p.buy + l.q * l.u) / (q0 + l.q)); move(l.p, l.q, 'buy', o.no); });
  o.st = 'recv'; o.rd = Date.now();
}
/* Espèces attendues dans le tiroir depuis l'ouverture */
function till() {
  const a = S.till.since, inn = x => x.d >= a;
  const sales = sum(S.sales.filter(s => inn(s) && s.m === 'cash' && !(s.x && s.xd >= a)), s => s.tot);
  const pays = sum(S.pays.filter(p => inn(p) && p.m === 'cash'), p => p.a), exps = sum(S.exps.filter(e => (e.at || e.d) >= a && e.m === 'cash'), e => e.a);
  const sp = sum(S.spays.filter(p => inn(p) && p.m === 'cash'), p => p.a), back = sum(S.sales.filter(s => s.x && s.m === 'cash' && s.xd >= a && s.d < a), s => s.tot);
  return { fund: S.till.fund, sales, pays, exps, sp, back, exp: r2(S.till.fund + sales + pays - exps - sp - back) };
}

/* ---------- Montant en lettres ---------- */
function words(n) {
  const U = 'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize'.split(' '), D = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];
  const c2 = (n, end) => { if (n < 17) return U[n]; if (n < 20) return 'dix-' + U[n - 10]; const d = Math.floor(n / 10), u = n % 10, x = d === 7 || d === 9 ? u + 10 : u; if (!x) return D[d] + (d === 8 && end ? 's' : ''); if ((x === 1 || x === 11) && d < 8) return D[d] + ' et ' + U[x]; return D[d] + '-' + c2(x, end); };
  const c3 = (n, end) => { const h = Math.floor(n / 100), r = n % 100; return [h ? (h > 1 ? U[h] + ' ' : '') + 'cent' + (h > 1 && !r && end ? 's' : '') : '', r ? c2(r, end) : ''].filter(Boolean).join(' '); };
  const all = n => { if (!n) return 'zéro'; const b = Math.floor(n / 1e9), m = Math.floor(n / 1e6) % 1000, k = Math.floor(n / 1000) % 1000, r = n % 1000; return [b && c3(b, true) + ' milliard' + (b > 1 ? 's' : ''), m && c3(m, true) + ' million' + (m > 1 ? 's' : ''), k && (k > 1 ? c3(k, false) + ' ' : '') + 'mille', r && c3(r, true)].filter(Boolean).join(' '); };
  const e = Math.floor(r2(n)), c = Math.round((r2(n) - e) * 100), de = e >= 1e6 && !(e % 1e6) ? ' de' : '';
  return `${all(e)}${de} dirham${e > 1 ? 's' : ''}${c ? ` et ${all(c)} centime${c > 1 ? 's' : ''}` : ''}`;
}

/* ---------- Code-barres EAN-13 / Code 128 ---------- */
const isEan = c => /^\d{13}$/.test(c) && ean(c.slice(0, 12)) === c;
function bars(code, h = 60) {
  let b = '', s = String(code);
  if (isEan(s)) {
    const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'][+s[0]];
    const inv = x => x.replace(/./g, c => 1 - c), R = d => inv(L[d]), G = d => [...R(d)].reverse().join('');
    b = '101'; for (let i = 1; i < 7; i++) b += P[i - 1] === 'L' ? L[+s[i]] : G(+s[i]); b += '01010'; for (let i = 7; i < 13; i++) b += R(+s[i]); b += '101';
  } else {
    const W = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
    const v = [...s].map(c => c.charCodeAt(0) - 32).filter(x => x >= 0 && x < 95); let k = 104; v.forEach((x, i) => k += x * (i + 1));
    [104, ...v, k % 103, 106].forEach(x => [...W[x]].forEach((w, i) => b += (i % 2 ? '0' : '1').repeat(+w)));
  }
  let r = ''; for (let i = 0; i < b.length;) { let j = i; while (b[j] === b[i]) j++; if (b[i] === '1') r += `<rect x="${i + 10}" y="0" width="${j - i}" height="${h}"/>`; i = j; }
  return `<svg class="bars" viewBox="0 0 ${b.length + 20} ${h}" preserveAspectRatio="none" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><g fill="#000">${r}</g></svg>`;
}
const newCode = () => { let c; do c = ean('2' + String(Math.floor(Math.random() * 1e11)).padStart(11, '0')); while (S.products.some(p => p.code === c)); return c; };

/* ---------- Fichiers ---------- */
const inArtifact = !!window.claude?.use;
const canPrint = !inArtifact && window.self === window.top;
let dl = null; if (inArtifact) window.claude.use('downloads').then(d => dl = d, () => { });
async function saveFile(filename, data, type) {
  if (inArtifact) {
    dl = dl || await window.claude.use('downloads').catch(() => null);
    if (!dl) return toast(T('Le téléchargement n’est pas disponible ici. Ouvrez la démo dans un navigateur.', 'التحميل غير متاح هنا. افتح التجربة في متصفح.'), 1);
    try { await dl.save({ filename, data }); toast(T('Fichier enregistré', 'تم حفظ الملف')); }
    catch (e) { if (e.code === 'declined') return; toast(e.code === 'rate_limited' ? T('Patientez un instant puis réessayez.', 'انتظر قليلا ثم أعد المحاولة.') : T('Impossible d’enregistrer ici. Ouvrez la démo dans un navigateur ou sur un ordinateur.', 'تعذر الحفظ هنا. افتح التجربة في متصفح أو على حاسوب.'), 1); }
    return;
  }
  const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })), a = document.createElement('a');
  a.href = u; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5e3);
}
const libs = {};
const lib = u => libs[u] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { delete libs[u]; no(new Error('lib')); }; document.head.append(s); });
async function pdf(html, name, wmm) {
  toast(T('Préparation du PDF…', 'جاري تحضير الملف…'));
  const box = document.createElement('div'); box.className = 'off'; box.innerHTML = html; document.body.append(box);
  try {
    await Promise.all([lib('https://cdn.jsdelivr.net/npm/html2canvas-pro@1.5.8/dist/html2canvas-pro.min.js'), lib('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')]);
    await document.fonts.ready;
    const el = box.firstElementChild, c = await html2canvas(el, { scale: 2.5, backgroundColor: '#ffffff', logging: false });
    const { jsPDF } = window.jspdf, hmm = c.height * wmm / c.width; let d;
    if (wmm === 210) {
      d = new jsPDF({ unit: 'mm', format: 'a4' }); const ph = Math.floor(c.width * 297 / 210);
      for (let y = 0, i = 0; y < c.height - 4; y += ph, i++) { const s = document.createElement('canvas'); s.width = c.width; s.height = Math.min(ph, c.height - y); s.getContext('2d').drawImage(c, 0, -y); if (i) d.addPage(); d.addImage(s.toDataURL('image/jpeg', .92), 'JPEG', 0, 0, 210, s.height * 210 / c.width); }
    } else { d = new jsPDF({ unit: 'mm', format: [wmm, Math.max(hmm, wmm + 1)] }); d.addImage(c.toDataURL('image/jpeg', .95), 'JPEG', 0, 0, wmm, hmm); }
    await saveFile(name + '.pdf', d.output('blob'));
  } catch (e) { console.error(e); toast(T('Le PDF n’a pas pu être créé. Vérifiez la connexion internet.', 'تعذر إنشاء الملف. تحقق من الإنترنت.'), 1); } finally { box.remove(); }
}
function printHTML(html, w) {
  const b = document.createElement('div'); b.id = 'print'; b.innerHTML = `<style>@page{size:${w === 80 ? '80mm auto' : 'A4'};margin:0}</style>` + html; document.body.append(b);
  window.print(); b.remove();
}
const csv = rows => '\ufeff' + rows.map(r => r.map(c => { let s = typeof c === 'number' ? String(c).replace('.', ',') : String(c ?? ''); if (typeof c !== 'number' && /^[=+\-@]/.test(s)) s = "'" + s; return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(';')).join('\r\n');

/* ---------- Messages, son ---------- */
let tt;
function toast(m, bad, undo) {
  const t = $('#toast'); t.className = 'on' + (bad ? ' bad' : ''); t.innerHTML = `${ic(bad ? 'alert' : 'check')}<span>${esc(m)}</span>${undo ? `<button data-a="undo">${T('Annuler', 'تراجع')}</button>` : ''}`;
  try { t.hidePopover(); } catch { } try { t.showPopover(); } catch { }
  clearTimeout(tt); tt = setTimeout(() => t.className = '', undo ? 7000 : 3200);
}
let undoSnap = null;
const withUndo = (msg, f) => { undoSnap = JSON.stringify(S); f(); commit(); toast(msg, 0, 1); };
let ac; const beep = ok => { try { ac ||= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = ok ? 1250 : 240; g.gain.setValueAtTime(.08, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + (ok ? .12 : .3)); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .3); } catch { } };

/* ---------- Graphique en colonnes ---------- */
function columns(el, data) {
  const W = el.clientWidth, H = Math.max(210, el.clientHeight - 2), pl = 46, pb = 24, pt = 22; if (!W) return;
  const mx = Math.max(1, ...data.map(d => d.v)), st = [1, 2, 2.5, 5, 10].map(k => k * 10 ** Math.floor(Math.log10(mx / 3))).find(k => k * 3 >= mx) || mx / 3, top = st * 3;
  const y = v => pt + (H - pt - pb) * (1 - v / top), bw = (W - pl) / data.length, w = Math.min(24, Math.max(2, bw - 2)), hi = data.reduce((a, d, i) => d.v > data[a].v ? i : a, 0), ev = Math.ceil(data.length / Math.max(2, Math.floor((W - pl) / 62)));
  el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${T('Ventes par jour', 'المبيعات حسب اليوم')}">` +
    [0, 1, 2, 3].map(i => `<line x1="${pl}" x2="${W}" y1="${y(st * i)}" y2="${y(st * i)}" class="gl"/><text x="${pl - 8}" y="${y(st * i) + 4}" text-anchor="end">${nf(st * i, 0)}</text>`).join('') +
    data.map((d, i) => { const x = pl + bw * i + (bw - w) / 2, t = y(d.v), h = y(0) - t, r = Math.min(4, w / 2, h); return (h > 0 ? `<path class="cb${d.now ? ' now' : ''}" d="M${x} ${y(0)}V${t + r}q0-${r} ${r}-${r}h${w - 2 * r}q${r} 0 ${r} ${r}V${y(0)}z"/>` : '') + (i === hi && d.v ? `<text class="cv" x="${Math.min(W - 24, Math.max(pl + 20, x + w / 2))}" y="${t - 7}" text-anchor="middle">${nf(d.v, 0)}</text>` : '') + ((data.length - 1 - i) % ev === 0 ? `<text x="${Math.min(W - 18, x + w / 2)}" y="${H - 6}" text-anchor="middle">${esc(d.l)}</text>` : '') + `<rect class="hit" tabindex="0" x="${pl + bw * i}" y="${pt}" width="${bw}" height="${H - pt - pb}" data-tip="${esc(d.tip)}" aria-label="${esc(d.tip)}"/>`; }).join('') + '</svg>';
}
