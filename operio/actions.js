/* Operio — fenêtres, formulaires et actions */
const D = $('#dlg');
let form = null; // formulaire ouvert : { name, arg, def, vals }
function dlg(title, body, foot = '', cls = '') {
  form = null; D.className = cls;
  $('#dbox').innerHTML = `<header><h2>${title}</h2>${ib('x', 'x', T('Fermer', 'إغلاق'))}</header><div class="bd">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}`;
  if (!D.open) D.showModal(); $('.bd', D).scrollTop = 0;
}
const shut = () => { stopCam(); form = null; ui.pay = null; if (D.open) D.close(); };
D.addEventListener('close', () => { if (D.open) return; stopCam(); form = null; ui.pay = null; });
D.addEventListener('click', e => { if (e.target === D) shut(); });

/* ---------- Formulaires ---------- */
const opt = (o, v) => o.map(x => `<option value="${esc(x[0])}" ${String(x[0]) === String(v) ? 'selected' : ''}>${esc(x[1])}</option>`).join('');
const money0 = v => v || v === 0 ? String(v).replace('.', ',') : '';
function field(f, v) {
  const id = 'f-' + f.k, w = f.wide ? ' wide' : '';
  if (f.t === 'pic') return `<fieldset class="fd wide"><legend>${f.l}</legend><div class="pics">${Object.keys(PIC).map(k => `<label><input type="radio" name="f-ic" value="${k}" data-c="fpic" ${!form.vals.img && form.vals.ic === k ? 'checked' : ''}>${pic({ ic: k })}</label>`).join('')}<label class="up">${form.vals.img ? pic({ img: form.vals.img }) : ic('cam')}<span>${T('Ma photo', 'صورتي')}</span><input type="file" accept="image/*" data-c="photo" id="f-photo"></label></div></fieldset>`;
  if (f.t === 'seg') return `<fieldset class="fd wide"><legend>${f.l}</legend><div class="seg">${f.o.map(o => `<label><input type="radio" name="${id}" value="${o[0]}" data-c="fseg" data-v="${f.k}" ${String(o[0]) === String(v) ? 'checked' : ''}><span>${o[2] ? ic(o[2]) : ''}${esc(o[1])}</span></label>`).join('')}</div></fieldset>`;
  const inp = f.t === 'select' ? `<select id="${id}" data-i="fld" data-v="${f.k}">${opt(f.o, v)}</select>` : f.t === 'num' ? `<input id="${id}" data-i="fld" data-v="${f.k}" inputmode="decimal" autocomplete="off" placeholder="${f.ph || '0'}" value="${esc(money0(v))}">` : `<input id="${id}" data-i="fld" data-v="${f.k}" type="${f.t || 'text'}" autocomplete="off" ${f.im ? `inputmode="${f.im}"` : ''} placeholder="${esc(f.ph || '')}" value="${esc(v ?? '')}">`;
  return `<label class="fd${w}"><span>${f.l}${f.u ? ` <i>${f.u}</i>` : ''}</span>${f.b ? `<span class="wb">${inp}${f.b}</span>` : inp}${f.h ? `<small>${f.h}</small>` : ''}</label>`;
}
function openForm(name, arg, vals) {
  const def = F[name](arg); if (!def) return;
  dlg(def.title, '', '', 'form'); form = { name, arg, def, vals: { ...def.vals, ...vals } }; drawForm();
  if (matchMedia('(pointer:fine)').matches) $('.bd input:not([type=radio]):not([type=file])', D)?.focus();
}
function drawForm() {
  const { def, vals } = form, f = def.fields.filter(Boolean);
  $('.bd', D).innerHTML = `${def.sub ? `<p class="hint">${def.sub}</p>` : ''}<form id="ff" class="fg" novalidate>${f.filter(x => !x.adv).map(x => field(x, vals[x.k])).join('')}${f.some(x => x.adv) ? `<details class="wide" ${form.adv ? 'open' : ''}><summary>${T('Plus de détails (facultatif)', 'تفاصيل إضافية (اختياري)')}</summary><div class="fg">${f.filter(x => x.adv).map(x => field(x, vals[x.k])).join('')}</div></details>` : ''}<p class="err wide" id="ferr" role="alert"></p><button class="vh" tabindex="-1">ok</button></form>`;
  let ft = $('footer', D); if (!ft) { ft = document.createElement('footer'); $('#dbox').append(ft); }
  ft.innerHTML = (def.del ? btn('fdel', T('Supprimer', 'حذف'), { i: 'trash', k: 'del' }) : '') + btn('fsave', def.ok || T('Enregistrer', 'حفظ'), { k: 'pri grow' }); live();
}
const live = () => { const e = $('#flive'); if (e && form.def.live) e.innerHTML = form.def.live(form.vals); };
function submitForm() {
  const v = { ...form.vals }; form.def.fields.forEach(f => { if (f && f.t === 'num') v[f.k] = r2(num(v[f.k])); else if (typeof v[f?.k] === 'string') v[f.k] = v[f.k].trim(); });
  const e = form.def.save(v); if (e) { $('#ferr').textContent = e; $('#ferr').scrollIntoView({ block: 'nearest' }); return; }
  commit();
  if (form && form.def.then) return form.def.then(v); shut(); render(1);
}
const UN = () => [['u', T('À la pièce', 'بالوحدة')], ['kg', T('Au kilo', 'بالكيلو')], ['l', T('Au litre', 'باللتر')], ['m', T('Au mètre', 'بالمتر')]];
const PM = () => ['cash', 'card', 'cheque', 'bank'].map(m => [m, payN(m), PAY[m][2]]);
const F = {
  product: a => {
    const p = prod(a); const code = !p && a ? a : '';
    return {
      title: p ? T('Modifier le produit', 'تعديل السلعة') : T('Nouveau produit', 'سلعة جديدة'), sub: p ? '' : T('Le nom et le prix de vente suffisent pour commencer.', 'الاسم وثمن البيع يكفيان للبدء.'), del: !!p,
      vals: p ? { ...p, cat2: '' } : { n: '', a: '', cat: S.cats[0]?.id, buy: '', sell: '', qty: '', min: 5, unit: 'u', tva: rates()[0], code, ic: 'box', sup: '', cat2: '' },
      fields: [{ k: 'n', l: T('Nom du produit', 'اسم السلعة'), wide: 1, ph: T('Exemple : Lait frais 1 L', 'مثال: حليب 1 لتر') }, { k: 'sell', l: T('Prix de vente', 'ثمن البيع'), u: 'DH', t: 'num' }, { k: 'buy', l: T('Prix d’achat', 'ثمن الشراء'), u: 'DH', t: 'num', h: '<span id="flive"></span>' }, { k: 'qty', l: T('Quantité en stock', 'الكمية المتوفرة'), t: 'num' }, { k: 'min', l: T('M’alerter quand il reste', 'نبهني عندما يبقى'), t: 'num' }, { k: 'cat', l: T('Catégorie', 'الصنف'), t: 'select', o: S.cats.map(c => [c.id, catN(c.id)]) }, { k: 'unit', l: T('Se vend', 'يباع'), t: 'select', o: UN() }, { t: 'pic', k: 'ic', l: T('Image', 'الصورة') },
      { k: 'code', l: T('Code-barres', 'الباركود'), im: 'numeric', adv: 1, wide: 1, b: `<button type="button" class="b sm" data-a="gencode">${T('En créer un', 'إنشاء باركود')}</button>` }, S.shop.tva && { k: 'tva', l: 'TVA', t: 'select', adv: 1, o: [...new Set([...rates(), ...(p ? [p.tva] : [])])].map(r => [r, r + ' %']) }, { k: 'a', l: T('Nom en arabe', 'الاسم بالعربية'), adv: 1 }, { k: 'cat2', l: T('Créer une catégorie', 'إنشاء صنف جديد'), adv: 1 }, { k: 'sup', l: T('Fournisseur habituel', 'المورد المعتاد'), t: 'select', adv: 1, o: [['', '—'], ...S.sups.map(s => [s.id, s.n])] }],
      live: v => { const b = num(v.buy), s = num(v.sell); return b && s ? (s >= b ? `${T('Vous gagnez', 'تربح')} ${M(s - b)} ${T('par vente', 'في كل بيع')}` : `<em>${T('Attention : vous vendez à perte', 'انتبه: تبيع بخسارة')}</em>`) : ''; },
      save: v => {
        if (!v.n) return T('Écrivez le nom du produit.', 'اكتب اسم السلعة.'); if (v.sell <= 0) return T('Indiquez le prix de vente.', 'أدخل ثمن البيع.');
        if (v.code && S.products.some(x => x.code === v.code && x.id !== p?.id)) return T('Ce code-barres est déjà utilisé par un autre produit.', 'هذا الباركود مستعمل لسلعة أخرى.');
        if (v.cat2) { const c = { id: uid(), n: v.cat2, a: '' }; S.cats.push(c); v.cat = c.id; } delete v.cat2; v.tva = num(v.tva);
        if (p) { const q = r2(v.qty - p.qty); Object.assign(p, v, { qty: p.qty }); move(p.id, q, 'adj'); } else { const n = { ...v, id: uid(), qty: 0, code: v.code || newCode() }; S.products.push(n); move(n.id, v.qty, 'init'); S.done.prod = 1; }
        toast(T('Produit enregistré', 'تم حفظ السلعة'));
      }, remove: () => { S.products = S.products.filter(x => x !== p); S.cart.L = S.cart.L.filter(l => l.p !== p.id); }, delMsg: T('Produit supprimé', 'تم حذف السلعة')
    };
  },
  adj: a => {
    const p = prod(a); return p && {
      title: esc(pn(p)), sub: `${T('Il y en a', 'يوجد')} <b>${Q(p.qty)} ${un(p.unit)}</b> ${T('en stock.', 'في المخزون.')}`, vals: { w: 'add', q: '' },
      fields: [{ k: 'w', t: 'seg', l: T('Que s’est-il passé ?', 'ماذا حدث؟'), o: [['add', T('J’en ai reçu', 'استلمت'), 'plus'], ['lost', T('Perdu ou cassé', 'ضاع أو تلف'), 'minus'], ['set', T('J’ai recompté', 'أعدت العد'), 'check']] }, { k: 'q', l: T('Quantité', 'الكمية'), t: 'num', wide: 1, h: '<span id="flive"></span>' }],
      live: v => { const q = num(v.q); return `${T('Nouveau stock', 'المخزون الجديد')} : <b>${Q(v.w === 'set' ? q : v.w === 'add' ? p.qty + q : p.qty - q)}</b>`; },
      save: v => { if (v.w !== 'set' && v.q <= 0) return T('Indiquez une quantité.', 'أدخل الكمية.'); move(p.id, v.w === 'add' ? v.q : v.w === 'lost' ? -v.q : r2(v.q - p.qty), { add: 'in', lost: 'lost', set: 'adj' }[v.w]); toast(T('Stock mis à jour', 'تم تحديث المخزون')); }
    };
  },
  client: a => person('clients', cli(a)), sup: a => person('sups', sup(a)),
  pay: a => { const c = cli(a), o = owes(a); return c && { title: T('Encaisser un crédit', 'تحصيل كريدي'), sub: `<b>${esc(c.n)}</b> ${T('vous doit', 'مدين لك بـ')} <b>${M(o)}</b>`, ok: T('Encaisser', 'تحصيل'), vals: { a: o > 0 ? o : '', m: 'cash' }, fields: [{ k: 'a', l: T('Combien paie-t-il ?', 'كم يؤدي؟'), u: 'DH', t: 'num', wide: 1, h: '<span id="flive"></span>' }, { k: 'm', t: 'seg', l: T('Comment ?', 'كيف؟'), o: PM() }], live: v => { const r = r2(o - num(v.a)); return r > 0 ? `${T('Il restera', 'سيبقى')} ${M(r)}` : r < 0 ? `${T('Avance pour ses prochains achats', 'تسبيق للمشتريات القادمة')} : ${M(-r)}` : T('Tout sera réglé.', 'سيتم أداء الكل.'); }, save: v => { if (v.a <= 0) return T('Indiquez le montant.', 'أدخل المبلغ.'); payClient(a, v.a, v.m); S.done.pay = 1; toast(T('Paiement enregistré', 'تم تسجيل الأداء')); } }; },
  payd: a => { const d = by(S.docs, a), o = due(d); return { title: T('Encaisser la facture', 'تحصيل الفاتورة') + ` <bdi>${d.no}</bdi>`, sub: `${T('Reste à payer', 'الباقي')} : <b>${M(o)}</b>`, ok: T('Encaisser', 'تحصيل'), vals: { a: o, m: 'bank' }, fields: [{ k: 'a', l: T('Montant reçu', 'المبلغ المستلم'), u: 'DH', t: 'num', wide: 1 }, { k: 'm', t: 'seg', l: T('Comment ?', 'كيف؟'), o: PM() }], save: v => { if (v.a <= 0 || v.a > o) return T('Le montant doit être entre 0 et ', 'يجب أن يكون المبلغ بين 0 و ') + money(o); payClient(d.p, v.a, v.m, d); toast(T('Paiement enregistré', 'تم تسجيل الأداء')); }, then: () => { render(1); A.doc(a); } }; },
  spay: a => { const c = sup(a), o = weOwe(a); return c && { title: T('Payer le fournisseur', 'أداء المورد'), sub: `${T('Vous devez', 'أنت مدين بـ')} <b>${M(o)}</b> ${T('à', 'لـ')} <b>${esc(c.n)}</b>`, ok: T('Payer', 'أداء'), vals: { a: o || '', m: 'cash' }, fields: [{ k: 'a', l: T('Montant payé', 'المبلغ المؤدى'), u: 'DH', t: 'num', wide: 1 }, { k: 'm', t: 'seg', l: T('Comment ?', 'كيف؟'), o: PM() }], save: v => { if (v.a <= 0 || v.a > o) return T('Le montant doit être entre 0 et ', 'يجب أن يكون المبلغ بين 0 و ') + money(o); paySup(a, v.a, v.m); toast(T('Paiement enregistré', 'تم تسجيل الأداء')); } }; },
  exp: a => { const e = by(S.exps, a); return { title: e ? T('Modifier la dépense', 'تعديل المصروف') : T('Nouvelle dépense', 'مصروف جديد'), vals: e ? { ...e, d: dk(e.d) } : { a: '', cat: 'loyer', n: '', d: dk(Date.now()), m: 'cash' }, fields: [{ k: 'a', l: T('Montant', 'المبلغ'), u: 'DH', t: 'num' }, { k: 'd', l: T('Date', 'التاريخ'), t: 'date' }, { k: 'cat', t: 'seg', l: T('Pour quoi ?', 'لأي غرض؟'), o: Object.keys(EXP).map(k => [k, T(...EXP[k])]) }, { k: 'n', l: T('Détail (facultatif)', 'تفاصيل (اختياري)'), wide: 1 }, { k: 'm', t: 'seg', l: T('Payé comment ?', 'كيف تم الأداء؟'), o: PM() }], save: v => { if (v.a <= 0) return T('Indiquez le montant.', 'أدخل المبلغ.'); const same = v.d === dk(Date.now()), x = { ...v, n: v.n || T(...EXP[v.cat]), d: e && dk(e.d) === v.d ? e.d : same ? Date.now() : fromDk(v.d || dk(Date.now())) }; if (e) Object.assign(e, x); else S.exps.push({ ...x, id: uid(), at: Date.now() }); toast(T('Dépense enregistrée', 'تم حفظ المصروف')); } }; },
  fund: () => ({ title: T('Argent au départ', 'المبلغ عند الافتتاح'), sub: T('La monnaie que vous laissez dans le tiroir avant d’ouvrir.', 'الصرف الذي تتركه في الصندوق قبل الافتتاح.'), vals: { a: S.till.fund }, fields: [{ k: 'a', l: T('Montant', 'المبلغ'), u: 'DH', t: 'num', wide: 1 }], save: v => { S.till.fund = Math.max(0, v.a); } }),
  disc: () => ({ title: T('Remise sur le ticket', 'تخفيض على التذكرة'), vals: { a: S.cart.disc || '', t: S.cart.dt }, fields: [{ k: 't', t: 'seg', l: T('Type', 'النوع'), o: [['dh', T('En dirhams', 'بالدرهم')], ['pc', T('En pourcentage', 'بالنسبة المئوية')]] }, { k: 'a', l: T('Remise', 'التخفيض'), t: 'num', wide: 1, h: '<span id="flive"></span>' }], live: v => `${T('Le client paiera', 'سيؤدي الزبون')} ${M(tot({ L: S.cart.L, disc: discOf({ L: S.cart.L, disc: num(v.a), dt: v.t }) }).ttc)}`, save: v => { S.cart.disc = Math.max(0, v.a); S.cart.dt = v.t; } }),
  line: a => { const l = S.cart.L[a]; return l && { title: esc(pn(l)), vals: { q: l.q, u: l.u }, fields: [{ k: 'q', l: T('Quantité', 'الكمية') + (l.un && l.un !== 'u' ? ` (${un(l.un)})` : ''), t: 'num' }, { k: 'u', l: T('Prix pour ce client', 'الثمن لهذا الزبون'), u: 'DH', t: 'num' }], live: null, del: true, delMsg: T('Article enlevé', 'تم حذف السلعة'), remove: () => S.cart.L.splice(a, 1), save: v => { if (v.q <= 0) return T('La quantité doit être supérieure à zéro.', 'يجب أن تكون الكمية أكبر من صفر.'); l.q = v.q; l.u = Math.max(0, v.u); } }; }
};
function person(key, p) {
  const c = key === 'clients';
  return {
    title: p ? T('Modifier', 'تعديل') : c ? T('Nouveau client', 'زبون جديد') : T('Nouveau fournisseur', 'مورد جديد'), vals: p ? { ...p } : { n: '', ph: '', ice: '', city: '', addr: '', lim: '' }, del: !!p, delMsg: T('Supprimé', 'تم الحذف'),
    fields: [{ k: 'n', l: T('Nom', 'الاسم'), wide: 1 }, { k: 'ph', l: T('Téléphone', 'الهاتف'), t: 'tel', ph: '06 …' }, c && { k: 'lim', l: T('Limite de crédit', 'سقف الكريدي'), u: 'DH', t: 'num', h: T('0 : pas de limite', '0: بدون سقف') }, { k: 'ice', l: 'ICE', im: 'numeric', adv: 1, h: T('15 chiffres, pour les entreprises', '15 رقما، للشركات') }, { k: 'city', l: T('Ville', 'المدينة'), adv: 1 }, { k: 'addr', l: T('Adresse', 'العنوان'), adv: 1, wide: 1 }],
    save: v => { if (!v.n) return T('Écrivez le nom.', 'اكتب الاسم.'); if (v.ice && !/^\d{15}$/.test(v.ice.replace(/\s/g, ''))) return T('L’ICE doit avoir 15 chiffres.', 'يجب أن يتكون ICE من 15 رقما.'); v.ice = (v.ice || '').replace(/\s/g, ''); if (p) Object.assign(p, v); else S[key].push({ ...v, id: uid(), adv: 0 }); toast(T('Enregistré', 'تم الحفظ')); },
    check: () => (c ? owes(p.id) : weOwe(p.id)) ? T('Impossible : il reste un montant à régler.', 'غير ممكن: يوجد مبلغ غير مؤدى.') : '', remove: () => { S.docs.forEach(d => { if (d.p === p.id) d.pn = p.n; }); S[key] = S[key].filter(x => x !== p); }
  };
}

/* ---------- Paiement ---------- */
function payDlg() {
  const y = ui.pay, t = tot({ L: S.cart.L, disc: discOf(S.cart) }).ttc, g = num(y.g), ch = r2(g - t), c = cli(y.c), ow = c ? owes(c.id) : 0;
  const cash = [...new Set([t, ...[10, 20, 50, 100, 200].map(n => Math.ceil(t / n) * n)])].filter(x => x >= t).sort((a, b) => a - b).slice(0, 5);
  const body = `<div class="ptot"><span>${T('À payer', 'المبلغ الواجب')}</span><strong>${M(t)}</strong></div><div class="pm" role="group" aria-label="${T('Mode de paiement', 'طريقة الأداء')}">${Object.keys(PAY).map(m => `<button type="button" data-a="pm" data-v="${m}" aria-pressed="${y.m === m}">${ic(PAY[m][2])}<span>${payN(m)}</span></button>`).join('')}</div>` +
    (y.m === 'cash' ? `<label class="fd"><span>${T('Le client vous donne', 'أعطاك الزبون')} <i>DH</i></span><input id="pgiven" class="xl" inputmode="decimal" data-i="given" value="${esc(y.g)}" placeholder="${nf(t)}"></label><div class="bills">${cash.map(n => `<button type="button" data-a="bill" data-v="${n}">${n === t ? T('Compte juste', 'المبلغ بالضبط') : nf(n, 0) + ' DH'}</button>`).join('')}</div><div id="chg">${change(ch, y.g)}</div>` :
      y.m === 'credit' ? `<label class="fd"><span>${T('Qui prend à crédit ?', 'من يأخذ كريدي؟')}</span><select id="pcli" data-c="pcli"><option value="">${T('Choisir le client', 'اختر الزبون')}</option>${S.clients.map(z => `<option value="${z.id}" ${z.id === y.c ? 'selected' : ''}>${esc(z.n)}</option>`).join('')}<option value="new" ${y.c === 'new' ? 'selected' : ''}>+ ${T('Nouveau client', 'زبون جديد')}</option></select></label>${y.c === 'new' ? `<div class="fg"><label class="fd"><span>${T('Nom', 'الاسم')}</span><input id="pnn" data-i="pnn" value="${esc(y.nn || '')}"></label><label class="fd"><span>${T('Téléphone', 'الهاتف')}</span><input id="pnp" type="tel" data-i="pnp" value="${esc(y.np || '')}"></label></div>` : ''}<label class="fd"><span>${T('Il paie une partie maintenant ?', 'هل يؤدي جزءا الآن؟')} <i>DH</i></span><input id="pgiven" inputmode="decimal" data-i="acc" value="${esc(y.g)}" placeholder="0"></label>${c ? `<p class="note">${ic('book')}<span>${T('Doit déjà', 'مدين حاليا بـ')} ${M(Math.max(0, ow))}. ${T('Après cette vente', 'بعد هذا البيع')} : <b>${M(ow + t - Math.min(t, g))}</b>${c.lim && ow + t - g > c.lim ? `<br><em>${T('Au-dessus de sa limite de', 'فوق السقف المحدد')} ${M0(c.lim)}</em>` : ''}</span></p>` : ''}` :
        `<p class="hint">${{ card: T('Passez la carte sur votre terminal, puis validez ici.', 'مرر البطاقة في جهاز الأداء ثم أكد هنا.'), cheque: T('Vérifiez le nom, la date et la signature du chèque.', 'تحقق من الاسم والتاريخ والتوقيع على الشيك.'), bank: T('Validez quand le virement est visible sur votre compte.', 'أكد عندما يظهر التحويل في حسابك.') }[y.m]}</p>`) + '<p class="err" id="ferr" role="alert"></p>';
  const keep = ui.pay; dlg(T('Comment paie le client ?', 'كيف يؤدي الزبون؟'), body, `<button type="button" class="cash mark2" data-a="valid">${T('Valider la vente', 'تأكيد البيع')}</button>`, 'pay'); ui.pay = keep;
}
const change = (c, g) => !String(g).trim() ? `<div class="chg z"><span>${T('Tapez le montant reçu pour connaître la monnaie.', 'أدخل المبلغ المستلم لمعرفة الباقي.')}</span></div>` : c < 0 ? `<div class="chg bad"><span>${T('Il manque', 'ينقص')}</span><strong>${M(-c)}</strong></div>` : `<div class="chg"><span>${T('Monnaie à rendre', 'الباقي للزبون')}</span><strong>${M(c)}</strong></div>`;
const share = (s, ph) => wa(ph, `${S.shop.name}\n${s.no} · ${fdl(s.d)}\n${s.L.map(l => `${Q(l.q)} × ${pn(l)} = ${money(l.q * l.u)}`).join('\n')}\nTotal : ${money(amt(s))}`);
function saleDlg(id, fresh) {
  const s = by(S.sales, id); if (!s) return; const fa = S.docs.find(d => d.sale === id && !d.x), ch = s.m === 'cash' && s.given > s.tot;
  dlg(fresh ? T('Vente enregistrée', 'تم تسجيل البيع') : `${T('Ticket', 'التذكرة')} <bdi>${s.no}</bdi>`, (fresh && ch ? `<div class="chg"><span>${T('Rendez au client', 'أرجع للزبون')}</span><strong>${M(s.given - s.tot)}</strong></div>` : '') + `<div class="desk">${ticketHTML(s)}</div><div class="acts2">${btn('tpdf', T('Ticket PDF', 'تذكرة PDF'), { v: id, i: 'down' })}${canPrint ? btn('tprint', T('Imprimer', 'طباعة'), { v: id, i: 'print' }) : ''}${s.c && cli(s.c)?.ph ? `<a class="b" target="_blank" rel="noopener" href="${esc(share(s, cli(s.c).ph))}">${ic('chat')}<span>WhatsApp</span></a>` : ''}${s.x ? '' : fa ? btn('doc', T('Voir la facture', 'عرض الفاتورة'), { v: fa.id, i: 'doc' }) : btn('tofac', T('En faire une facture', 'تحويل إلى فاتورة'), { v: id, i: 'doc' })}${s.x || fresh ? '' : btn('ask', T('Annuler la vente', 'إلغاء البيع'), { v: 'xsale:' + id, i: 'trash', k: 'del' })}</div>`, fresh ? btn('x', T('Vente suivante', 'البيع التالي'), { k: 'pri grow' }) : '', 'wide');
}

/* ---------- Confirmations ---------- */
const ASK = {
  xsale: id => [T('Annuler cette vente ?', 'إلغاء هذا البيع؟'), T('Les produits reviennent en stock et la vente ne compte plus. Rendez l’argent au client.', 'ترجع السلع إلى المخزون ولا يحتسب البيع. أرجع المال للزبون.'), T('Annuler la vente', 'إلغاء البيع'), () => { cancel(by(S.sales, id)); commit(); shut(); render(1); toast(T('Vente annulée', 'تم إلغاء البيع')); }],
  xdoc: id => [T('Annuler ce document ?', 'إلغاء هذه الوثيقة؟'), T('Il reste visible avec la mention « Annulé » pour garder une numérotation sans trou. Le stock est corrigé.', 'تبقى ظاهرة مع عبارة «ملغى» للحفاظ على الترقيم. يتم تصحيح المخزون.'), T('Annuler le document', 'إلغاء الوثيقة'), () => { cancel(by(S.docs, id)); commit(); shut(); render(1); toast(T('Document annulé', 'تم إلغاء الوثيقة')); }],
  fresh: () => [T('Commencer avec votre commerce ?', 'البدء بمحلك؟'), T('Les données d’exemple seront effacées : produits, ventes, clients, factures.', 'سيتم حذف بيانات المثال: السلع، المبيعات، الزبناء، الفواتير.'), T('Tout vider et commencer', 'إفراغ الكل والبدء'), () => { undoSnap = JSON.stringify(S); const n = seed(S.lang); Object.assign(n, { demo: false, products: [], clients: [], sups: [], sales: [], docs: [], exps: [], moves: [], pays: [], spays: [], closings: [], seq: {}, till: { since: Date.now(), fund: 0 }, shop: { ...n.shop, name: T('Mon commerce', 'محلي'), act: '', addr: '', city: '', phone: '', ice: '', ifi: '', rc: '', tp: '', cnss: '' } }); S = n; commit(); shut(); go('reglages'); toast(T('C’est à vous : remplissez votre commerce.', 'الآن دورك: أدخل معلومات محلك.'), 0, 1); }],
  reseed: () => [T('Remettre les données d’exemple ?', 'إرجاع بيانات المثال؟'), T('Tout ce que vous avez saisi sera remplacé.', 'سيتم استبدال كل ما أدخلته.'), T('Remettre l’exemple', 'إرجاع المثال'), () => { undoSnap = JSON.stringify(S); S = seed(S.lang); save(); shut(); go('accueil'); toast(T('Données d’exemple remises', 'تم إرجاع بيانات المثال'), 0, 1); }]
};

/* ---------- Scanner ---------- */
let cam = null;
const stopCam = () => { if (cam) { cam.on = false; cam.s?.getTracks().forEach(t => t.stop()); cam = null; } };
async function decode(src, w, h) {
  const k = Math.min(1, 1400 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d', { willReadFrequently: true }).drawImage(src, 0, 0, c.width, c.height);
  if (window.BarcodeDetector) try { const r = await new BarcodeDetector().detect(c); if (r[0]) return r[0].rawValue; } catch { }
  await lib('https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js');
  try { const Z = window.ZXing, R = new Z.MultiFormatReader(); R.setHints(new Map([[Z.DecodeHintType.TRY_HARDER, true]])); return R.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)))).getText(); } catch { return ''; }
}
function scanDlg() {
  const s = S.products.filter(p => p.code).slice(0, 6);
  dlg(T('Scanner un code-barres', 'مسح الباركود'), `<div id="cam" class="cam"><video playsinline muted hidden></video><div>${ic('scan')}<p id="camt">${T('Placez le code-barres devant la caméra.', 'ضع الباركود أمام الكاميرا.')}</p><div class="acts2">${btn('camon', T('Ouvrir la caméra', 'فتح الكاميرا'), { i: 'cam', k: 'pri' })}<label class="b filebtn">${ic('cam')}<span>${T('Prendre une photo', 'التقاط صورة')}</span><input type="file" accept="image/*" capture="environment" id="scanf" data-c="scanf"></label></div></div></div>
  <form id="codef" class="wb"><input id="codei" inputmode="numeric" autocomplete="off" placeholder="${T('Ou tapez le numéro du code', 'أو اكتب رقم الباركود')}" aria-label="${T('Numéro du code-barres', 'رقم الباركود')}"><button class="b pri">${T('Valider', 'تأكيد')}</button></form>
  <p class="hint">${T('Avec un lecteur USB ou Bluetooth, scannez directement : aucun réglage.', 'مع قارئ USB أو بلوتوث، امسح مباشرة: بدون أي إعداد.')}</p>${s.length ? `<h3>${T('Pour essayer sans scanner, touchez un code', 'للتجربة بدون ماسح، المس أحد الرموز')}</h3><div class="codes">${s.map(p => `<button type="button" data-a="code" data-v="${esc(p.code)}">${bars(p.code, 46)}<span>${esc(pn(p))}</span></button>`).join('')}</div>` : ''}`, '', 'wide');
}
function onCode(code) {
  code = String(code).trim(); if (!code) return; const p = S.products.find(x => x.code === code);
  if (!p) { beep(0); dlg(T('Code inconnu', 'باركود غير معروف'), `<p>${T('Aucun produit ne porte le code', 'لا توجد سلعة بالرمز')} <bdi><b>${esc(code)}</b></bdi>.</p>`, btn('x', T('Fermer', 'إغلاق')) + btn('form', T('Créer ce produit', 'إنشاء هذه السلعة'), { v: 'product:' + code, i: 'plus', k: 'pri grow' })); return; }
  beep(1); if (ui.v === 'stock') { stopCam(); return A.prod(p.id); }
  if (ui.v === 'documents' && ui.ed) { A.edadd(p.id); return shut(); }
  shut(); if (ui.v !== 'vendre') go('vendre'); A.add(p.id); toast(`${pn(p)} · ${money(p.sell)}`);
}

/* ---------- Actions ---------- */
const go = v => { const [a, b, c] = v.split(':'); ui.q = ''; ui.f = a === 'documents' ? c || '' : b || ''; ui.max = 0; ui.ed = null; ui.sheet = false; if (a === 'documents' && b) ui.tab = b; ui.v = a; if (location.hash !== '#' + a) location.hash = a; render(); scrollTo(0, 0); };
const setEd = (t, o = {}) => { ui.ed = { t, p: '', np: {}, d: Date.now(), due: Date.now() + 30 * 864e5, L: [], disc: 0, note: '', pay: '', ...o }; ui.tab = t; ui.q = ''; edTb(); ui.v = 'documents'; if (location.hash !== '#documents') location.hash = 'documents'; render(); scrollTo(0, 0); };
const edTb = () => { const e = ui.ed; e.tb = e.t === 'FA' && S.shop.timbre && e.pay === 'cash'; };
const copyL = L => L.map(l => ({ ...l }));
const A = {
  x: shut, go: v => { shut(); go(v); }, form: v => { const i = v.indexOf(':'); openForm(i < 0 ? v : v.slice(0, i), i < 0 ? '' : v.slice(i + 1)); }, fsave: submitForm,
  fdel: () => { const d = form.def, e = d.check?.(); if (e) return void ($('#ferr').textContent = e); withUndo(d.delMsg, d.remove); shut(); render(1); },
  gencode: () => { form.vals.code = newCode(); $('#f-code').value = form.vals.code; },
  undo: () => { if (!undoSnap) return; S = JSON.parse(undoSnap); undoSnap = null; save(); render(1); toast(T('Annulé', 'تم التراجع')); },
  lang: () => { S.lang = S.lang === 'ar' ? 'fr' : 'ar'; save(); render(1); }, hide: () => { S.hide = !S.hide; save(); render(1); },
  menu: () => dlg(T('Tous les écrans', 'كل الشاشات'), `<div class="menu">${Object.keys(NAV).map(k => `<button type="button" data-a="go" data-v="${k}">${ic(NAV[k][0])}<span>${nav(k)}</span></button>`).join('')}</div>`),
  cat: v => { ui.cat = v; chipOn('cat', v); relist(); }, f: v => { ui.f = v; ui.max = 0; chipOn('f', v); relist(); }, tab: v => { ui.tab = v; ui.f = ''; ui.q = ''; ui.max = 0; render(1); }, per: v => { ui.per = v; render(1); }, more: v => { ui.max = +v; relist(); },
  scan: scanDlg, code: onCode,
  camon: async () => {
    const t = $('#camt');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw 0; const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); if (!D.open || !$('#cam')) return s.getTracks().forEach(x => x.stop());
      const v = $('#cam video'), me = cam = { s, on: true }; v.srcObject = s; v.hidden = false; await v.play(); $('#cam').classList.add('live');
      while (me.on) { if (v.videoWidth) { const c = await decode(v, v.videoWidth, v.videoHeight); if (c && me.on) { stopCam(); return onCode(c); } } await new Promise(r => setTimeout(r, 180)); }
    } catch { if (t) t.textContent = T('La caméra n’est pas disponible ici. Prenez plutôt une photo du code, ou tapez son numéro.', 'الكاميرا غير متاحة هنا. التقط صورة للباركود أو اكتب رقمه.'); }
  },
  /* caisse */
  add: id => { const p = prod(id); if (!p) return; const l = S.cart.L.find(x => x.p === id); if (l) l.q = r2(l.q + 1); else S.cart.L.push({ p: id, n: p.n, a: p.a, q: 1, u: p.sell, r: p.tva, c: p.buy, un: p.unit }); commit(); posRefresh(); const q = S.cart.L.find(x => x.p === id).q; if (p.cat !== 'serv' && q > p.qty) toast(T(`Attention : il ne reste que ${Q(Math.max(0, p.qty))} en stock.`, `انتبه: بقي ${Q(Math.max(0, p.qty))} فقط في المخزون.`), 1); },
  qty: v => { const [i, d] = v.split(':').map(Number), l = S.cart.L[i]; l.q = r2(l.q + d * (l.un === 'kg' ? .5 : 1)); if (l.q <= 0) S.cart.L.splice(i, 1); commit(); posRefresh(); },
  line: v => openForm('line', +v), sheet: () => { ui.sheet = !ui.sheet; $('#tick').classList.toggle('open', ui.sheet); },
  clear: () => { withUndo(T('Ticket vidé', 'تم إفراغ التذكرة'), () => S.cart = { L: [], c: '', disc: 0, dt: 'dh' }); posRefresh(); },
  hold: () => { S.held.push({ ...S.cart, d: Date.now() }); S.cart = { L: [], c: '', disc: 0, dt: 'dh' }; ui.sheet = false; commit(); posRefresh(); toast(T('Ticket mis en attente', 'التذكرة في الانتظار')); },
  heldlist: () => dlg(T('Tickets en attente', 'التذاكر في الانتظار'), `<ul class="rows">${S.held.map((h, i) => `<li><button type="button" data-a="resume" data-v="${i}"><span class="t"><b>${items(h)}</b><small>${ft(h.d)}</small></span><span class="v">${M(tot({ L: h.L, disc: discOf(h) }).ttc)}</span></button></li>`).join('')}</ul>`),
  resume: v => { const h = S.held.splice(+v, 1)[0]; if (S.cart.L.length) S.held.push({ ...S.cart, d: Date.now() }); S.cart = h; commit(); shut(); posRefresh(); },
  pay: () => { ui.pay = { m: 'cash', g: '', c: '' }; payDlg(); if (matchMedia('(pointer:fine)').matches) $('#pgiven')?.focus(); },
  pm: v => { ui.pay.m = v; ui.pay.g = ''; payDlg(); }, bill: v => { ui.pay.g = String(v).replace('.', ','); $('#pgiven').value = ui.pay.g; $('#chg').innerHTML = change(r2(num(v) - tot({ L: S.cart.L, disc: discOf(S.cart) }).ttc), v); },
  valid: () => {
    const y = ui.pay, t = tot({ L: S.cart.L, disc: discOf(S.cart) }).ttc, g = num(y.g), er = m => { $('#ferr').textContent = m; };
    if (!S.cart.L.length) return shut();
    if (y.m === 'cash' && String(y.g).trim() && g < t) return er(T('Le montant reçu ne suffit pas. Pour un paiement partiel, choisissez « Crédit ».', 'المبلغ غير كاف. للأداء الجزئي اختر «كريدي».'));
    if (y.m === 'credit') { if (y.c === 'new') { if (!(y.nn || '').trim()) return er(T('Écrivez le nom du client.', 'اكتب اسم الزبون.')); const c = { id: uid(), n: y.nn.trim(), ph: (y.np || '').trim(), lim: 0, ice: '', city: '', addr: '', adv: 0 }; S.clients.push(c); y.c = c.id; } if (!cli(y.c)) return er(T('Choisissez le client qui prend à crédit.', 'اختر الزبون الذي يأخذ كريدي.')); }
    const s = makeSale(S.cart, y.m, y.m === 'credit' ? y.c : '', g); S.cart = { L: [], c: '', disc: 0, dt: 'dh' }; ui.sheet = false; S.done.sale = 1; commit(); beep(1); render(1); saleDlg(s.id, 1);
  },
  sale: v => saleDlg(v), tpdf: v => { const s = by(S.sales, v); pdf(ticketHTML(s), 'ticket-' + s.no, 80); }, tprint: v => printHTML(ticketHTML(by(S.sales, v)), 80),
  tofac: v => { const s = by(S.sales, v); shut(); setEd('FA', { p: s.c, L: copyL(s.L), disc: s.disc, sale: v, pay: s.m === 'credit' ? '' : s.m }); },
  ask: v => { const i = v.indexOf(':'), a = ASK[i < 0 ? v : v.slice(0, i)](v.slice(i + 1)); dlg(a[0], `<p>${a[1]}</p>`, btn('x', T('Non, garder', 'لا، احتفظ')) + btn('yes', a[2], { k: 'del grow' })); A.yes = a[3]; },
  /* stock */
  prod: id => {
    const p = prod(id); if (!p) return; const W = { sale: T('Vente', 'بيع'), buy: T('Commande reçue', 'طلبية مستلمة'), in: T('Reçu', 'استلام'), lost: T('Perdu ou cassé', 'ضياع أو تلف'), adj: T('Recompté', 'إعادة العد'), init: T('Stock de départ', 'المخزون الأولي'), back: T('Retour', 'إرجاع'), out: T('Livré ou facturé', 'تسليم أو فوترة') }, mv = S.moves.filter(m => m.p === id).slice(-8).reverse();
    dlg(esc(pn(p)), `<div class="pv">${pic(p, 'l')}<dl><dt>${T('En stock', 'المتوفر')}</dt><dd><b>${p.cat === 'serv' ? '—' : Q(p.qty) + ' ' + un(p.unit)}</b> ${stockTag(p)}</dd><dt>${T('Prix de vente', 'ثمن البيع')}</dt><dd>${M(p.sell)}</dd><dt>${T('Prix d’achat', 'ثمن الشراء')}</dt><dd>${secret(M(p.buy))}</dd><dt>${T('Gain par vente', 'الربح في كل بيع')}</dt><dd>${secret(M(p.sell - p.buy))}</dd></dl></div><div class="acts2">${btn('form', T('Modifier', 'تعديل'), { v: 'product:' + id, i: 'edit' })}${p.cat === 'serv' ? '' : btn('form', T('Ajouter / retirer', 'إضافة / سحب'), { v: 'adj:' + id, i: 'box' })}</div>${p.code ? `<div class="bcode"><div>${bars(p.code)}<bdi>${esc(p.code)}</bdi></div>${btn('labels', T('Étiquettes PDF', 'ملصقات PDF'), { v: id, i: 'tag' })}</div>` : ''}<h3>${T('Derniers mouvements', 'آخر الحركات')}</h3>${mv.length ? `<ul class="mv">${mv.map(m => `<li><span>${W[m.w] || ''}</span><small><bdi>${fdl(m.d)} ${ft(m.d)}</bdi></small><b><bdi dir="ltr">${m.q > 0 ? '+' : '−'}${Q(Math.abs(m.q))}</bdi></b></li>`).join('')}</ul>` : `<p class="hint">${T('Aucun mouvement récent.', 'لا توجد حركات حديثة.')}</p>`}`, '', 'wide');
  },
  labels: id => pdf(labelsHTML(prod(id), 24), 'etiquettes-' + prod(id).code, 210),
  reorder: () => { const a = low(), g = {}; a.forEach(p => g[p.sup || ''] = (g[p.sup || ''] || 0) + 1); const s = Object.keys(g).sort((x, y) => g[y] - g[x])[0]; setEd('BC', { p: sup(s) ? s : '', L: a.map(p => ({ p: p.id, n: p.n, a: p.a, q: Math.max(1, Math.ceil(p.min * 2 - Math.max(0, p.qty))), u: p.buy, r: p.tva, c: p.buy, un: p.unit })) }); },
  stockfiles: () => dlg(T('Importer ou exporter les produits', 'استيراد أو تصدير السلع'), `<p>${T('Téléchargez la liste, modifiez-la dans Excel, puis importez-la. Les produits sont reconnus par leur code-barres.', 'حمّل اللائحة، عدلها في إكسل ثم استوردها. يتم التعرف على السلع بالباركود.')}</p><div class="stackb">${btn('pcsv', T('Exporter la liste (CSV pour Excel)', 'تصدير اللائحة (CSV لإكسل)'), { i: 'down' })}<label class="b filebtn">${ic('up')}<span>${T('Importer une liste CSV', 'استيراد لائحة CSV')}</span><input type="file" id="impf" accept=".csv,text/csv" data-c="import"></label></div>`),
  pcsv: () => saveFile('operio-produits.csv', csv([['nom', 'nom_arabe', 'categorie', 'code_barres', 'prix_achat', 'prix_vente', 'stock', 'alerte', 'unite', 'tva'], ...S.products.map(p => [p.n, p.a, by(S.cats, p.cat)?.n, p.code, p.buy, p.sell, p.qty, p.min, p.unit, p.tva])]), 'text/csv'),
  /* documents */
  newdoc: t => { shut(); setEd(t); },
  doc: id => {
    const d = by(S.docs, id); if (!d) return; const p = party(d), kid = t => S.docs.find(x => x.from === id && x.t === t && !x.x), o = [];
    if (!d.x) {
      if (d.t === 'DV' && d.st === 'wait') o.push(btn('dst', T('Le client accepte', 'الزبون موافق'), { v: id + ':ok', i: 'check', k: 'pri' }), btn('dst', T('Il refuse', 'رفض'), { v: id + ':no', i: 'x' }));
      if (d.t === 'DV' && d.st !== 'no') { if (!kid('FA') && !kid('BL')) o.push(btn('conv', T('Transformer en facture', 'تحويل إلى فاتورة'), { v: id + ':FA', i: 'doc', k: d.st === 'ok' ? 'pri' : '' }), btn('conv', T('Transformer en bon de livraison', 'تحويل إلى سند تسليم'), { v: id + ':BL', i: 'truck' })); }
      if (d.t === 'BL') { if (d.st !== 'done') o.push(btn('dst', T('Marchandise livrée', 'تم تسليم السلعة'), { v: id + ':done', i: 'check', k: 'pri' })); else if (!kid('FA')) o.push(btn('conv', T('Facturer', 'فوترة'), { v: id + ':FA', i: 'doc', k: 'pri' })); }
      if (d.t === 'FA' && !d.sale && due(d) > 0) { o.push(btn('form', T('Encaisser', 'تحصيل'), { v: 'payd:' + id, i: 'cash', k: 'mint' })); }
      if (d.t === 'BC' && d.st === 'sent') o.push(btn('recv', T('Marchandise reçue', 'تم استلام السلعة'), { v: id, i: 'check', k: 'pri' }));
      ['FA', 'BL'].forEach(t => { const k = kid(t); if (k) o.push(btn('doc', `${T('Voir', 'عرض')} <bdi>${k.no}</bdi>`, { v: k.id })); });
    }
    o.push(btn('dpdf', 'PDF', { v: id, i: 'down' })); if (canPrint) o.push(btn('dprint', T('Imprimer', 'طباعة'), { v: id, i: 'print' }));
    if (p?.ph) o.push(`<a class="b" target="_blank" rel="noopener" href="${esc(share(d, p.ph))}">${ic('chat')}<span>WhatsApp</span></a>`);
    const ed = !d.x && (d.t === 'DV' && !kid('FA') && !kid('BL') || d.t === 'BL' && d.st !== 'done' || d.t === 'BC' && d.st === 'sent');
    if (ed) o.push(btn('dedit', T('Modifier', 'تعديل'), { v: id, i: 'edit' })); o.push(btn('ddup', T('Dupliquer', 'نسخ'), { v: id, i: 'plus' }));
    if (!d.x && !(d.t === 'BL' && kid('FA')) && !(d.t === 'BC' && d.st === 'recv')) o.push(btn('ask', T('Annuler', 'إلغاء'), { v: 'xdoc:' + id, i: 'trash', k: 'del' }));
    dlg(`<bdi>${d.no}</bdi> ${DST(d)}`, `<div class="acts2">${o.join('')}</div><div class="desk doc"><div class="fit">${docHTML(d)}</div></div>`, '', 'xl');
  },
  dst: v => { const [id, s] = v.split(':'), d = by(S.docs, id); if (d.t === 'BL' && s === 'done' && d.st !== 'done') moveAll(d, -1, 'out'); d.st = s; commit(); render(1); A.doc(id); },
  recv: id => { const d = by(S.docs, id); if (d.st === 'recv') return; receive(d); commit(); render(1); A.doc(id); toast(T('Stock augmenté. Vous pourrez payer le fournisseur plus tard.', 'تمت زيادة المخزون. يمكنك أداء المورد لاحقا.')); },
  conv: v => { const [id, t] = v.split(':'), d = by(S.docs, id); shut(); setEd(t, { p: d.p, L: copyL(d.L), disc: d.disc, note: d.note, from: id, bl: d.t === 'BL' }); },
  dedit: id => { const d = by(S.docs, id); shut(); setEd(d.t, { ...d, L: copyL(d.L), np: {}, pay: '' }); }, ddup: id => { const d = by(S.docs, id); shut(); setEd(d.t, { p: party(d) ? d.p : '', L: copyL(d.L), disc: d.disc, note: d.note }); },
  dpdf: id => { const d = by(S.docs, id); pdf(docHTML(d), d.no, 210); }, dprint: id => printHTML(docHTML(by(S.docs, id)), 210),
  edx: () => { ui.ed = null; render(); }, edfree: () => { ui.ed.L.push({ n: '', q: 1, u: 0, r: rates()[0], c: 0 }); edDraw(); $('#eln' + (ui.ed.L.length - 1)).focus(); },
  edadd: id => { const p = prod(id), l = ui.ed.L.find(x => x.p === id); if (l) l.q = r2(l.q + 1); else ui.ed.L.push({ p: id, n: p.n, a: p.a, q: 1, u: ui.ed.t === 'BC' ? p.buy : p.sell, r: p.tva, c: p.buy, un: p.unit }); ui.q = ''; $('#q').value = ''; $('#edf').innerHTML = ''; edDraw(); },
  edrm: i => { ui.ed.L.splice(+i, 1); edDraw(); },
  edsave: () => {
    const e = ui.ed, bc = e.t === 'BC', er = m => toast(m, 1);
    if (!e.p) return er(bc ? T('Choisissez le fournisseur.', 'اختر المورد.') : T('Choisissez le client.', 'اختر الزبون.'));
    if (e.p === 'new' && !(e.np.n || '').trim()) return er(T('Écrivez le nom.', 'اكتب الاسم.')); if (e.np.ice && !/^\d{15}$/.test(e.np.ice.replace(/\s/g, ''))) return er(T('L’ICE doit avoir 15 chiffres.', 'يجب أن يتكون ICE من 15 رقما.'));
    if (!e.L.length) return er(T('Ajoutez au moins un article.', 'أضف سلعة واحدة على الأقل.')); if (e.L.some(l => !l.n.trim() || !(l.q > 0))) return er(T('Chaque ligne a besoin d’un nom et d’une quantité.', 'كل سطر يحتاج اسما وكمية.'));
    if (e.p === 'new') { const c = { id: uid(), n: e.np.n.trim(), ph: e.np.ph || '', ice: (e.np.ice || '').replace(/\s/g, ''), city: e.np.city || '', addr: '', lim: 0, adv: 0 }; S[bc ? 'sups' : 'clients'].push(c); e.p = c.id; }
    const v = { p: e.p, d: e.d, due: e.due, L: e.L, disc: e.disc, note: e.note, tb: e.tb }; let d;
    if (e.id) { d = by(S.docs, e.id); Object.assign(d, v); }
    else {
      d = { id: uid(), t: e.t, no: nextNo(e.t), st: { DV: 'wait', BL: 'prep', BC: 'sent', FA: '' }[e.t], paid: 0, ...v }; if (e.from) d.from = e.from; if (e.sale) d.sale = e.sale; if (e.bl) d.bl = true; S.docs.push(d);
      const src = by(S.docs, e.from); if (src?.t === 'DV') src.st = 'ok';
      if (d.t === 'FA') { if (!d.sale && !d.bl) moveAll(d, -1, 'out'); if (d.sale) d.paid = Math.min(tot(d).net, by(S.sales, d.sale)?.m === 'credit' ? by(S.sales, d.sale).paid : tot(d).net); else if (e.pay) payClient(d.p, tot(d).net, e.pay, d); S.done.doc = 1; }
    }
    ui.ed = null; commit(); render(); A.doc(d.id); toast(T('Document enregistré', 'تم حفظ الوثيقة'));
  },
  /* personnes */
  client: id => {
    const c = cli(id); if (!c) return; const o = owes(id), h = [...S.sales.filter(s => s.c === id && !s.x).map(s => [s.d, T('Achat', 'شراء') + ' · ' + s.no, s.tot, 1, 'sale', s.id]), ...S.docs.filter(d => d.p === id && d.t === 'FA' && !d.x && !d.sale).map(d => [d.d, T('Facture', 'فاتورة') + ' · ' + d.no, amt(d), 1, 'doc', d.id]), ...S.pays.filter(p => p.c === id).map(p => [p.d, T('Paiement', 'أداء') + ' · ' + payN(p.m), p.a, 0])].sort((a, b) => b[0] - a[0]);
    dlg(esc(c.n), `<div class="chg ${o > 0 ? 'bad' : ''}"><span>${o > 0 ? T('Vous doit', 'مدين لك بـ') : o < 0 ? T('A une avance de', 'لديه تسبيق') : T('Ne doit rien', 'لا يدين بشيء')}</span><strong>${M(Math.abs(o))}</strong></div><div class="acts2">${o > 0 ? btn('form', T('Encaisser', 'تحصيل'), { v: 'pay:' + id, i: 'cash', k: 'mint' }) : ''}${o > 0 && c.ph ? `<a class="b" target="_blank" rel="noopener" href="${esc(remind(c, o))}">${ic('chat')}<span>${T('Rappel WhatsApp', 'تذكير واتساب')}</span></a>` : ''}${btn('cfac', T('Nouvelle facture', 'فاتورة جديدة'), { v: id, i: 'doc' })}${btn('form', T('Modifier', 'تعديل'), { v: 'client:' + id, i: 'edit' })}</div><h3>${T('Historique', 'السجل')}</h3>${h.length ? `<ul class="rows">${h.slice(0, 40).map(x => `<li><button type="button" ${x[4] ? `data-a="${x[4]}" data-v="${x[5]}"` : 'disabled'}><span class="t"><b>${x[1]}</b><small><bdi>${fdl(x[0])}</bdi></small></span><span class="v">${x[3] ? '' : '−'}${M(x[2])}</span></button></li>`).join('')}</ul>` : `<p class="hint">${T('Aucun achat pour le moment.', 'لا توجد مشتريات حاليا.')}</p>`}`, '', 'wide');
  },
  cfac: id => { shut(); setEd('FA', { p: id }); },
  supv: id => { const c = sup(id), o = weOwe(id), h = S.docs.filter(d => d.t === 'BC' && d.p === id).sort((a, b) => b.d - a.d); dlg(esc(c.n), `<div class="chg ${o ? 'bad' : ''}"><span>${o ? T('Vous lui devez', 'مدين له بـ') : T('Vous ne lui devez rien', 'لا تدين له بشيء')}</span><strong>${M(o)}</strong></div><div class="acts2">${o ? btn('form', T('Payer', 'أداء'), { v: 'spay:' + id, i: 'cash', k: 'mint' }) : ''}${btn('sbc', T('Nouvelle commande', 'طلبية جديدة'), { v: id, i: 'truck' })}${btn('form', T('Modifier', 'تعديل'), { v: 'sup:' + id, i: 'edit' })}</div><h3>${T('Commandes', 'الطلبيات')}</h3>${h.length ? `<ul class="rows">${h.map(d => `<li><button type="button" data-a="doc" data-v="${d.id}"><span class="t"><b><bdi>${d.no}</bdi></b><small><bdi>${fdl(d.d)}</bdi></small></span>${DST(d)}<span class="v">${M(amt(d))}</span></button></li>`).join('')}</ul>` : `<p class="hint">${T('Aucune commande.', 'لا توجد طلبيات.')}</p>`}`, '', 'wide'); },
  sbc: id => { shut(); setEd('BC', { p: id }); },
  delexp: id => { withUndo(T('Dépense supprimée', 'تم حذف المصروف'), () => S.exps = S.exps.filter(e => e.id !== id)); render(1); },
  close: () => { const t = till(), got = r2(NOTES.reduce((q, n) => q + n * (ui.cnt[n] || 0), 0)); withUndo(T('Caisse fermée', 'تم إغلاق الصندوق'), () => { S.closings.push({ d: Date.now(), from: S.till.since, exp: t.exp, got }); S.till = { since: Date.now(), fund: got }; }); ui.cnt = {}; render(1); },
  backup: () => saveFile(`operio-sauvegarde-${dk(Date.now())}.json`, JSON.stringify(S), 'application/json'),
  repcsv: () => { const r = report(); saveFile(`operio-rapport-${dk(r.a)}.csv`, csv([['Du', fdl(r.a), 'au', fdl(r.b - 1)], ['Ventes TTC', r.ca], ['Bénéfice sur les ventes', r.pf], ['Dépenses', r.ex], ['Résultat', r2(r.pf - r.ex)], [], ['Jour', 'Ventes', 'Montant'], ...r.days.map(d => [d.l, d.n, d.v]), [], ['Produit', 'Quantité', 'Montant'], ...r.top.map(x => [x.n, r2(x.q), r2(x.v)]), [], ['Taux TVA', 'Base HT', 'TVA'], ...r.tv.map(x => [x.r + ' %', r2(x.ht), r2(x.tva)])]), 'text/csv'); }
};
const chipOn = (a, v) => document.querySelectorAll(`#main [data-a="${a}"].chip`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
const edDraw = () => { $('#edl').innerHTML = edLines(); $('#edt').innerHTML = edTot(); };

/* Saisie en direct (I) et changements validés (C) */
const I = {
  q: v => { ui.q = v; if (ui.ed) $('#edf').innerHTML = edFind(); else { ui.max = 0; relist(); } },
  fld: (v, k) => { form.vals[k] = v; live(); }, given: v => { ui.pay.g = v; $('#chg').innerHTML = change(r2(num(v) - tot({ L: S.cart.L, disc: discOf(S.cart) }).ttc), v); }, acc: v => { ui.pay.g = v; }, pnn: v => { ui.pay.nn = v; }, pnp: v => { ui.pay.np = v; },
  cnt: (v, n) => { ui.cnt[n] = Math.max(0, Math.floor(num(v))); $('#cntr').innerHTML = cntRes(r2(NOTES.reduce((q, x) => q + x * (ui.cnt[x] || 0), 0)), till().exp); },
  ednp: (v, k) => { ui.ed.np[k] = v; }, ednote: v => { ui.ed.note = v; }, edd: v => { if (v) ui.ed.d = v === dk(Date.now()) ? Date.now() : fromDk(v); }, eddue: v => { if (v) ui.ed.due = fromDk(v); },
  edl: (v, k) => { const [i, f] = k.split(':'), l = ui.ed.L[i]; l[f] = f === 'n' ? v : Math.max(0, num(v)); $('#elt' + i).innerHTML = M(l.q * l.u); $('#edt').innerHTML = edTot(); }
};
const C = {
  fseg: (v, k) => { form.vals[k] = v; live(); }, fpic: v => { form.vals.ic = v; form.vals.img = ''; }, pcli: v => { ui.pay.c = v; payDlg(); }, edp: v => { ui.ed.p = v; render(1); }, edlr: (v, i) => { ui.ed.L[i].r = num(v); $('#edt').innerHTML = edTot(); }, eddisc: v => { ui.ed.disc = Math.max(0, num(v)); $('#edt').innerHTML = edTot(); }, edpay: v => { ui.ed.pay = v; edTb(); $('#edt').innerHTML = edTot(); },
  d1: v => { if (v) { ui.d1 = v; render(1); } }, d2: v => { if (v) { ui.d2 = v; render(1); } },
  shop: (v, k) => { S.shop[k] = v.trim(); commit(); render(1); toast(T('Enregistré', 'تم الحفظ')); }, shopb: (v, k, e) => { S.shop[k] = e.checked; commit(); render(1); },
  photo: async (v, k, e) => { try { const b = await createImageBitmap(e.files[0]), s = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 200; c.getContext('2d').drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, 200, 200); form.vals.img = c.toDataURL('image/jpeg', .8); form.adv = $('details', D)?.open; drawForm(); } catch { toast(T('Cette image ne peut pas être lue.', 'تعذر قراءة هذه الصورة.'), 1); } },
  scanf: async (v, k, e) => { $('#camt').textContent = T('Lecture du code…', 'قراءة الباركود…'); let c = ''; try { const b = await createImageBitmap(e.files[0]); c = await decode(b, b.width, b.height); } catch { } if (c) return onCode(c); beep(0); if ($('#camt')) $('#camt').textContent = T('Code illisible. Approchez-vous, à plat et bien éclairé.', 'الباركود غير مقروء. اقترب أكثر مع إضاءة جيدة.'); e.value = ''; },
  restore: async (v, k, e) => { try { const j = JSON.parse(await e.files[0].text()); if (j.v !== 1 || !Array.isArray(j.products) || !Array.isArray(j.sales) || !j.shop) throw 0; undoSnap = JSON.stringify(S); S = { ...seed(j.lang), ...j }; commit(); render(); toast(T('Sauvegarde restaurée', 'تم استرجاع النسخة'), 0, 1); } catch { toast(T('Ce fichier n’est pas une sauvegarde Operio.', 'هذا الملف ليس نسخة Operio.'), 1); e.value = ''; } },
  import: async (v, k, e) => {
    const rows = parseCsv(await e.files[0].text()), h = (rows.shift() || []).map(x => x.trim().toLowerCase()), g = (r, n) => (r[h.indexOf(n)] || '').trim(); if (!h.includes('nom') || !h.includes('prix_vente')) return toast(T('Il faut au moins les colonnes « nom » et « prix_vente ».', 'يجب توفر عمودي «nom» و «prix_vente».'), 1);
    let a = 0, b = 0; withUndo('', () => rows.forEach(r => { const n = g(r, 'nom'); if (!n) return; const code = g(r, 'code_barres').replace(/^'/, ''), cn = g(r, 'categorie'); let c = S.cats.find(x => x.n.toLowerCase() === cn.toLowerCase()); if (!c && cn) S.cats.push(c = { id: uid(), n: cn, a: '' }); const p = code && S.products.find(x => x.code === code), z = { n, a: g(r, 'nom_arabe'), cat: c?.id || S.cats[0]?.id, buy: r2(num(g(r, 'prix_achat'))), sell: r2(num(g(r, 'prix_vente'))), min: num(g(r, 'alerte')), unit: ['u', 'kg', 'l', 'm'].includes(g(r, 'unite')) ? g(r, 'unite') : 'u', tva: num(g(r, 'tva')) }, q = r2(num(g(r, 'stock'))); if (p) { Object.assign(p, z); move(p.id, r2(q - p.qty), 'adj'); b++; } else { const x = { ...z, id: uid(), code: code || newCode(), ic: 'box', sup: '', qty: 0 }; S.products.push(x); move(x.id, q, 'init'); a++; } })); shut(); render(); toast(T(`${a} produits ajoutés, ${b} mis à jour`, `${a} سلع أضيفت، ${b} تم تحديثها`), 0, 1);
  }
};
function parseCsv(t) { t = t.replace(/^\ufeff/, ''); const sep = (t.split('\n')[0].match(/;/g) || []).length ? ';' : ','; const out = []; let r = [], c = '', q = false; for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"') q = true; else if (x === sep) { r.push(c); c = ''; } else if (x === '\n') { r.push(c.replace(/\r$/, '')); out.push(r); r = []; c = ''; } else c += x; } if (c || r.length) { r.push(c); out.push(r); } return out; }

/* ---------- Événements ---------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && A[b.dataset.a]) A[b.dataset.a](b.dataset.v ?? '', b); });
document.addEventListener('input', e => { const f = I[e.target.dataset?.i]; if (f) { f(e.target.value, e.target.dataset.v, e.target); keepHot(); } });
document.addEventListener('change', e => { const f = C[e.target.dataset?.c]; if (f) f(e.target.value, e.target.dataset.v, e.target); });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'ff') submitForm(); if (e.target.id === 'codef') onCode($('#codei').value); });
/* Un lecteur USB/Bluetooth tape très vite puis valide par Entrée */
let buf = '', last = 0;
document.addEventListener('keydown', e => {
  const t = Date.now(), inp = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  if (e.key === 'Enter') {
    if (e.target.id === 'q' && !ui.ed) { const c = e.target.value.trim(), p = S.products.find(x => x.code === c) || (ui.v === 'vendre' && S.products.filter(x => has(x.n, x.a, x.code)).length === 1 && c && S.products.find(x => has(x.n, x.a, x.code))); if (p) { e.target.value = ''; ui.q = ''; relist(); ui.v === 'vendre' ? A.add(p.id) : A.prod(p.id); beep(1); } else if (/^\d{8,}$/.test(c)) onCode(c); }
    else if (e.target.id === 'pgiven') A.valid(); else if (!inp && !ui.pay && !form && buf.length >= 6) { e.preventDefault(); onCode(buf); } buf = ''; return;
  }
  if (e.key.length === 1) { buf = t - last < 60 ? buf + e.key : e.key; last = t; }
});
const tip = $('#tip'), showTip = e => { const r = e.target.closest?.('[data-tip]'); if (!r) return tip.hidden = true; tip.textContent = r.dataset.tip; tip.hidden = false; const b = r.getBoundingClientRect(), w = tip.offsetWidth; tip.style.left = Math.min(innerWidth - w - 8, Math.max(8, b.left + b.width / 2 - w / 2)) + 'px'; tip.style.top = Math.max(8, b.top - tip.offsetHeight - 4) + 'px'; };
document.addEventListener('pointerover', showTip); document.addEventListener('focusin', showTip); addEventListener('scroll', () => tip.hidden = true, { passive: true });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (V[h] && h !== ui.v) { shut(); Object.assign(ui, { v: h, q: '', f: '', max: 0, ed: null, sheet: false }); render(); scrollTo(0, 0); } });
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && !e.ctrlKey && !e.metaKey) { e.preventDefault(); go(a.getAttribute('href').slice(1)); } });

/* ---------- Démarrage (reprend l'écran et la saisie en cours après une mise à jour) ---------- */
const state = () => { const { v, tab, f, cat, per, d1, d2, ed, pay, cnt } = ui; return JSON.parse(JSON.stringify({ ui: { v, tab, f, cat, per, d1, d2, ed, pay, cnt }, form: form && { name: form.name, arg: form.arg, vals: form.vals } })); };
const keepHot = () => window.claude?.hot?.snapshot(state);
function start(h) {
  S = load(); if (!S || (S.demo && !S.touched && S.seeded !== dk(Date.now()))) { S = seed(S?.lang || (/^ar/.test(navigator.language) ? 'ar' : 'fr')); save(); }
  if (h?.ui) Object.assign(ui, h.ui); else { const x = location.hash.slice(1); if (V[x]) ui.v = x; }
  render(); if (h?.form) openForm(h.form.name, h.form.arg, h.form.vals); else if (ui.pay) payDlg(); keepHot();
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
