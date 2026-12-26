/* Operio — pictogrammes, icônes et données d'exemple */

/* ---------- Dessins des produits (64 × 64) ---------- */
const bottle = (c, cap, lab) => `<path d="M26 8h12v9c0 4 8 7 8 15v22a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V32c0-8 8-11 8-15z" fill="${c}"/><path d="M38 17c0 4 8 7 8 15v22a4 4 0 0 1-4 4h-5V14z" fill="#000" opacity=".12"/><rect x="25" y="5" width="14" height="7" rx="2" fill="${cap}"/><rect x="18" y="34" width="28" height="14" fill="${lab}"/>`;
const sack = (c, lab, dot) => `<path d="M17 12h30l3 8-2 34a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4l-2-34z" fill="${c}"/><path d="M17 12h30l3 8H14z" fill="#000" opacity=".16"/><rect x="21" y="28" width="22" height="18" rx="3" fill="${lab}"/><circle cx="32" cy="37" r="5" fill="${dot}"/>`;
const can = (c, lab) => `<path d="M18 14h28v36c0 4-6 7-14 7s-14-3-14-7z" fill="${c}"/><path d="M38 14h8v36c0 3-3 5-8 6z" fill="#000" opacity=".15"/><ellipse cx="32" cy="14" rx="14" ry="5" fill="#d5dae8"/><ellipse cx="32" cy="14" rx="9" ry="3" fill="#aab2c9"/><path d="M18 28h28v13H18z" fill="${lab}"/>`;
const PIC = {
  bread: ['#ffe9c9', `<ellipse cx="32" cy="40" rx="26" ry="14" fill="#9c5a1e"/><ellipse cx="32" cy="35" rx="26" ry="14" fill="#e2a251"/><ellipse cx="30" cy="32" rx="19" ry="8" fill="#f2c079"/><g fill="#b97229"><circle cx="24" cy="32" r="1.6"/><circle cx="33" cy="29" r="1.6"/><circle cx="40" cy="34" r="1.6"/><circle cx="31" cy="37" r="1.6"/></g>`],
  milk: ['#dceaff', `<path d="M20 22l6-10h16l4 10v32a4 4 0 0 1-4 4H22a2 2 0 0 1-2-2z" fill="#fff"/><path d="M38 22l4-10 4 10v32a4 4 0 0 1-4 4h-4z" fill="#c3d2ee"/><rect x="26" y="7" width="16" height="6" rx="1" fill="#1d6bff"/><path d="M20 38c6-5 11 5 18 0v14H20z" fill="#1d6bff"/>`],
  oil: ['#fff2bd', bottle('#f6c21c', '#e4572e', '#fff')],
  olive: ['#e6efcf', bottle('#6f8f2a', '#2f3d14', '#f7f3df') + `<ellipse cx="32" cy="41" rx="5" ry="4" fill="#6f8f2a"/>`],
  sugar: ['#dfe0ff', `<path d="M32 6c5 0 13 42 14 50H18C19 48 27 6 32 6z" fill="#fdfdff"/><path d="M34 6c5 4 11 42 12 50h-9z" fill="#ced5ea"/><path d="M22.500 32h19c2.500 9 4 18 4.500 24H18c.5-6 2-15 4.500-24z" fill="#4a35c9"/><path d="M38 32h3.500c2.500 9 4 18 4.500 24h-8z" fill="#33209b"/><ellipse cx="31" cy="45" rx="6" ry="5" fill="#fff"/>`],
  tea: ['#cdf3e2', `<path d="M19 28h26c5 6 5 20-2 26H21c-7-6-7-20-2-26z" fill="#c6cede"/><path d="M39 28h6c5 6 5 20-2 26h-7c5-7 6-18 3-26z" fill="#98a3bd"/><path d="M47 36c6-1 7-8 10-11l2 2c-2 6-3 14-11 17z" fill="#aab4cb"/><path d="M16 32C5 30 4 48 17 48" fill="none" stroke="#98a3bd" stroke-width="4"/><path d="M22 28c1-7 5-10 10-10s9 3 10 10z" fill="#e3e8f2"/><path d="M30 18l2-9 2 9z" fill="#00a884"/><path d="M22 40h20" stroke="#eef1f8" stroke-width="2"/>`],
  mint: ['#d3f7dd', `<path d="M32 58V26" stroke="#1e7a45" stroke-width="3"/><g fill="#2fae62"><path d="M32 30C20 30 14 22 14 14c10 0 18 6 18 16z"/><path d="M32 46c-11 0-17-6-18-14 10 0 18 5 18 14z"/></g><g fill="#1f8f4d"><path d="M32 30c12 0 18-8 18-16-10 0-18 6-18 16z"/><path d="M32 46c11 0 17-6 18-14-10 0-18 5-18 14z"/></g><path d="M32 22c-5-5-5-11 0-16 5 5 5 11 0 16z" fill="#4cc97c"/><rect x="26" y="50" width="12" height="4" rx="2" fill="#e4572e"/>`],
  flour: ['#f4ead9', sack('#fbf4e6', '#d9402f', '#ffd76a')],
  couscous: ['#ffe5bf', sack('#f3a93b', '#fff', '#b8611a')],
  lentil: ['#e9e2d3', sack('#8b9a46', '#fff', '#5b6a22')],
  egg: ['#ffe6d6', `<ellipse cx="23" cy="34" rx="12" ry="16" fill="#f0c7a2"/><ellipse cx="41" cy="34" rx="12" ry="16" fill="#e2ad81"/><path d="M8 40h48l-4 14a4 4 0 0 1-4 3H16a4 4 0 0 1-4-3z" fill="#8f97ad"/><path d="M8 40h48l-1 5H9z" fill="#aeb5c8"/>`],
  water: ['#d8f1ff', bottle('#8fd3f7', '#1d6bff', '#fff') + `<path d="M22 44c4-5 8-5 11-1s6 2 9-1v6H22z" fill="#1d9bf0"/>`],
  soda: ['#ffdcd9', can('#e02f2f', '#fff')],
  sardine: ['#d6ecff', `<path d="M8 26h48v18a8 8 0 0 1-8 8H16a8 8 0 0 1-8-8z" fill="#1d6bff"/><rect x="8" y="18" width="48" height="14" rx="7" fill="#d5dae8"/><path d="M16 42c8-7 18-7 24 0-6 7-16 7-24 0z" fill="#fff"/><path d="M39 42l8-5v10z" fill="#fff"/><circle cx="22" cy="41" r="1.500" fill="#000a2b"/>`],
  coffee: ['#ecdccd', `<path d="M18 10h28v44a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4z" fill="#5a331b"/><path d="M38 10h8v44a4 4 0 0 1-4 4h-4z" fill="#3b1f0e"/><path d="M18 10h28v7H18z" fill="#d9a05b"/><ellipse cx="31" cy="37" rx="7" ry="10" fill="#d9a05b"/><path d="M31 28c-4 6 4 11 0 18" fill="none" stroke="#5a331b" stroke-width="2"/>`],
  date: ['#f1dcc6', `<g fill="#6d3413"><ellipse cx="21" cy="38" rx="9" ry="14" transform="rotate(18 21 38)"/><ellipse cx="43" cy="38" rx="9" ry="14" transform="rotate(-18 43 38)"/></g><ellipse cx="32" cy="40" rx="9" ry="15" fill="#8d4a1e"/><path d="M28 32c0 6 0 10 2 15" fill="none" stroke="#c98650" stroke-width="2.500" stroke-linecap="round"/><path d="M32 26c0-8 4-14 10-17M20 26c4-6 9-8 12-6" fill="none" stroke="#7b8f2b" stroke-width="3"/>`],
  orange: ['#ffe3bd', `<circle cx="32" cy="37" r="20" fill="#ff8a1f"/><path d="M44 21a20 20 0 0 1-22 33 22 22 0 0 0 22-33z" fill="#e56f08"/><path d="M32 18c2-8 8-11 15-10-1 7-7 11-15 10z" fill="#2fae62"/>`],
  olives: ['#e2ecc9', `<path d="M8 34h48c0 14-9 23-24 23S8 48 8 34z" fill="#1d6bff"/><path d="M46 34h10c0 14-9 23-24 23 10-3 14-12 14-23z" fill="#0d3fc0"/><g fill="#7c9a2e"><ellipse cx="19" cy="30" rx="8" ry="6"/><ellipse cx="45" cy="30" rx="8" ry="6"/><ellipse cx="32" cy="27" rx="9" ry="7"/></g><g fill="#d43b2f"><circle cx="16" cy="29" r="2"/><circle cx="29" cy="25" r="2"/><circle cx="47" cy="29" r="2"/></g><path d="M13 42h38" stroke="#fff" stroke-width="2" stroke-dasharray="4 4"/>`],
  soap: ['#dff5ea', `<path d="M16 26h32v24a8 8 0 0 1-8 8H24a8 8 0 0 1-8-8z" fill="#3d4a2a"/><path d="M39 26h9v24a8 8 0 0 1-8 8h-3z" fill="#273019"/><rect x="13" y="16" width="38" height="11" rx="3" fill="#d9a05b"/><rect x="20" y="34" width="20" height="14" rx="2" fill="#f7f3df"/><path d="M30 37c4 3 4 6 0 9-4-3-4-6 0-9z" fill="#6f8f2a"/>`],
  wash: ['#e3deff', `<path d="M14 16h30l6-4v42l-6 4H14z" fill="#6a3df0"/><path d="M44 16l6-4v42l-6 4z" fill="#4520b8"/><path d="M14 16l6-4h30l-6 4z" fill="#8e6bff"/><circle cx="29" cy="37" r="11" fill="#fff"/><path d="M21 38c4-5 7 4 12-1 2-2 4-1 5 0a9 9 0 0 1-17 1z" fill="#00c8e6"/>`],
  biscuit: ['#ffe9cf', `<circle cx="38" cy="38" r="17" fill="#b97229"/><circle cx="28" cy="29" r="18" fill="#e2a251"/><g fill="#6d3413"><circle cx="22" cy="24" r="2.500"/><circle cx="33" cy="22" r="2.500"/><circle cx="29" cy="32" r="2.500"/><circle cx="20" cy="35" r="2.500"/><circle cx="37" cy="32" r="2.500"/></g>`],
  phone: ['#d4fbf1', `<rect x="19" y="6" width="26" height="52" rx="5" fill="#000a2b"/><rect x="22" y="12" width="20" height="36" fill="#0000ff"/><path d="M33 17l-7 14h6l-2 12 8-16h-6z" fill="#00e6b8"/><circle cx="32" cy="53" r="2" fill="#fff"/>`],
  yogurt: ['#ffe0ea', `<path d="M16 20h32l-4 34a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4z" fill="#fff"/><path d="M39 20h9l-4 34a4 4 0 0 1-4 4h-4z" fill="#e6d3dd"/><rect x="13" y="14" width="38" height="7" rx="3" fill="#e8467c"/><circle cx="31" cy="38" r="8" fill="#e8467c"/><path d="M31 30c1-3 3-4 6-4 0 3-2 5-6 4z" fill="#2fae62"/>`],
  cheese: ['#fff0b8', `<path d="M8 38L44 16c8 2 12 10 12 22z" fill="#ffd64a"/><path d="M8 38h48v16H8z" fill="#f5b81c"/><g fill="#d99a0a"><circle cx="20" cy="46" r="4"/><circle cx="38" cy="48" r="3"/><circle cx="49" cy="43" r="3"/></g>`],
  shirt: ['#dfe4ff', `<path d="M22 10l-14 9 5 11 6-3v29h26V27l6 3 5-11-14-9c-3 6-17 6-20 0z" fill="#0000ff"/><path d="M45 27l6 3 5-11-14-9c-1 2-3 3-5 4z" fill="#0000b8"/>`],
  tool: ['#e8eaf2', `<path d="M12 50l24-24 6 6-24 24a4 4 0 0 1-6-6z" fill="#e4572e"/><path d="M34 26c-4-9 5-19 14-16l-7 8 2 5 5 2 8-7c3 9-7 18-16 14z" fill="#8f97ad"/>`],
  box: ['#f3e3cc', `<path d="M8 20l24-10 24 10-24 11z" fill="#e8bd84"/><path d="M8 20l24 11v27L8 47z" fill="#c98f4d"/><path d="M56 20L32 31v27l24-11z" fill="#a86f31"/><path d="M20 15l24 11v9l-5 2v-9L15 17z" fill="#00e6b8"/>`]
};
const pic = (p, cls = '') => p.img
  ? `<span class="pic ${cls}"><img src="${esc(p.img)}" alt=""></span>`
  : `<span class="pic ${cls}" style="background:${(PIC[p.ic] || PIC.box)[0]}"><svg viewBox="0 0 64 64" aria-hidden="true">${(PIC[p.ic] || PIC.box)[1]}</svg></span>`;

/* ---------- Icônes d'interface (trait 24 × 24) ---------- */
const IC = {
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  sell: '<path d="M4 9h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM7 9V4h10v5M8 13h2M14 13h2M8 17h2M14 17h2"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>',
  doc: '<path d="M6 3h8l5 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5M9 13h6M9 17h6"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M18 15c2 .5 4 2.500 4 6"/>',
  truck: '<path d="M2 6h12v11H2zM14 10h4l4 4v3h-8z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  wallet: '<path d="M4 6h15a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h12v3M15 13h6"/>',
  chart: '<path d="M4 20V11M10 20V4M16 20v-7M21 20H3"/>',
  till: '<path d="M3 13h18v7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM5 13l2-8h10l2 8M10 17h4M9 9h6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500c0-3.500 5-3.300 5 0 0 2-2.500 2-2.500 4M12 17v.1"/>',
  gear: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  scan: '<path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4M7 8v8M11 8v8M14 8v8M17 8v8"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M16 16l5 5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13M10 11v6M14 11v6"/>',
  edit: '<path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/>',
  print: '<path d="M7 8V3h10v5M7 17H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-3M7 14h10v7H7z"/>',
  down: '<path d="M12 3v12M7 11l5 5 5-5M4 20h16"/>', up: '<path d="M12 16V4M7 8l5-5 5 5M4 20h16"/>',
  chat: '<path d="M4 20l1.500-4A8.500 8.500 0 1 1 9 19z"/><path d="M9 10c0 3 2.500 5 5 5"/>',
  eye: '<path d="M2 12c4-8 16-8 20 0-4 8-16 8-20 0z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M2 12c4-8 16-8 20 0-4 8-16 8-20 0zM4 20L20 4"/>',
  check: '<path d="M4 12l6 6L20 6"/>', alert: '<path d="M12 3l10 18H2zM12 10v5M12 18v.1"/>',
  pause: '<path d="M8 5v14M16 5v14"/>', more: '<path d="M4 6h16M4 12h16M4 18h16"/>', cam: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', cash: '<path d="M2 6h20v12H2z"/><circle cx="12" cy="12" r="3"/><path d="M5 9v.1M19 15v.1"/>',
  card: '<path d="M2 5h20v14H2zM2 10h20M6 15h4"/>', cheque: '<path d="M2 6h20v12H2zM5 10h7M5 14h4M14 15c1-3 2-3 2 0s2-1 3-1"/>',
  bank: '<path d="M3 9l9-6 9 6zM5 9v9M10 9v9M14 9v9M19 9v9M3 21h18"/>', book: '<path d="M5 3h13a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5zM5 3v18M9 8h6M9 12h6"/>',
  tag: '<path d="M3 4h8l10 10-7 7L3 11zM7.500 8v.1"/>', play: '<path d="M7 4l12 8-12 8z"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

/* ---------- Données d'exemple ---------- */
const CATS = [['epi', 'Épicerie', 'بقالة'], ['frais', 'Frais', 'طري'], ['boi', 'Boissons', 'مشروبات'], ['fl', 'Fruits et légumes', 'خضر وفواكه'], ['hyg', 'Hygiène et maison', 'نظافة ومنزل'], ['serv', 'Services', 'خدمات']];
/* nom, arabe, catégorie, achat, vente, TVA, stock, alerte, unité, dessin, poids dans les ventes */
const PRODS = [
  ['Pain rond (khobz)', 'خبز', 'epi', 1.2, 1.5, 0, 46, 20, 'u', 'bread', 30],
  ['Lait frais 1 L', 'حليب 1 لتر', 'frais', 6.4, 7.5, 0, 38, 15, 'u', 'milk', 18],
  ['Thé vert 200 g', 'أتاي أخضر 200غ', 'epi', 14, 18, 20, 27, 10, 'u', 'tea', 7],
  ['Pain de sucre 2 kg', 'قالب سكر 2كغ', 'epi', 11.8, 13.5, 10, 6, 10, 'u', 'sugar', 6],
  ['Menthe fraîche', 'نعناع', 'fl', 1, 2, 0, 24, 10, 'u', 'mint', 13],
  ['Huile de table 1 L', 'زيت المائدة 1 لتر', 'epi', 15.2, 17.5, 10, 31, 12, 'u', 'oil', 9],
  ["Huile d'olive 1 L", 'زيت الزيتون 1 لتر', 'epi', 70, 85, 10, 9, 5, 'u', 'olive', 2],
  ['Œufs', 'بيض', 'frais', 1.1, 1.4, 0, 180, 60, 'u', 'egg', 14],
  ['Farine 5 kg', 'دقيق 5كغ', 'epi', 27, 32, 0, 14, 6, 'u', 'flour', 4],
  ['Couscous 1 kg', 'كسكس 1كغ', 'epi', 10.5, 13, 0, 22, 8, 'u', 'couscous', 5],
  ['Eau minérale 1,5 L', 'ماء معدني 1.5 لتر', 'boi', 4.2, 6, 20, 64, 24, 'u', 'water', 15],
  ['Soda canette 33 cl', 'مشروب غازي 33سل', 'boi', 3.8, 5, 20, 4, 24, 'u', 'soda', 12],
  ['Café moulu 250 g', 'قهوة مطحونة 250غ', 'epi', 18, 23, 20, 16, 6, 'u', 'coffee', 4],
  ['Sardines en boîte', 'علبة سردين', 'epi', 4, 5.5, 20, 42, 15, 'u', 'sardine', 8],
  ['Olives vertes', 'زيتون أخضر', 'frais', 18, 26, 20, 7.5, 3, 'kg', 'olives', 5],
  ['Dattes', 'تمر', 'fl', 28, 40, 0, 11.2, 4, 'kg', 'date', 3],
  ['Oranges', 'برتقال', 'fl', 4, 6.5, 0, 32.5, 10, 'kg', 'orange', 7],
  ['Yaourt', 'ياغورت', 'frais', 2, 2.5, 20, 0, 20, 'u', 'yogurt', 12],
  ['Fromage portion', 'جبن مثلث', 'frais', 1, 1.5, 20, 88, 30, 'u', 'cheese', 12],
  ['Lentilles', 'عدس', 'epi', 14, 18, 0, 18, 5, 'kg', 'lentil', 4],
  ['Biscuits', 'بسكويت', 'epi', 1.5, 2, 20, 75, 25, 'u', 'biscuit', 14],
  ['Savon noir 250 g', 'صابون بلدي 250غ', 'hyg', 9, 14, 20, 12, 5, 'u', 'soap', 3],
  ['Lessive 1 kg', 'مسحوق الغسيل 1كغ', 'hyg', 16, 21, 20, 8, 8, 'u', 'wash', 3],
  ['Recharge téléphone 20 DH', 'تعبئة 20 درهم', 'serv', 19, 20, 20, 50, 10, 'u', 'phone', 8]
];
const ean = s => { let t = 0; for (let i = 0; i < 12; i++) t += +s[i] * (i % 2 ? 3 : 1); return s + (10 - t % 10) % 10; };

function seed(lang) {
  let r = 20261; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
  const now = Date.now(), H = 36e5, D = 864e5;
  const s = {
    v: 1, demo: true, seeded: dk(now), lang: lang || 'fr', hide: false,
    shop: { name: 'Épicerie Al Baraka', act: 'Alimentation générale', addr: '12, rue des Orangers, Maârif', city: 'Casablanca', phone: '05 00 00 00 00', ice: '000000000000000', ifi: '00000000', rc: '000000', tp: '00000000', cnss: '0000000', tva: true, timbre: true, rates: '20, 10, 0', foot: 'Merci de votre visite — شكرا لزيارتكم' },
    cats: CATS.map(([id, n, a]) => ({ id, n, a })),
    products: PRODS.map((p, i) => ({ id: 'p' + (i + 1), n: p[0], a: p[1], cat: p[2], buy: p[3], sell: p[4], tva: p[5], qty: p[6], min: p[7], unit: p[8], ic: p[9], code: ean('61100000' + String(1001 + i * 7)), sup: ['s1', 's2', 's3'][i % 3] })),
    clients: [
      ['Fatima Zahra B.', '06 00 00 00 01', 500], ['Youssef El Amrani', '06 00 00 00 02', 300], ['Café Atlas SARL', '05 00 00 00 03', 5000, '001234567000089', 'Casablanca'],
      ['Khadija M.', '06 00 00 00 04', 200], ['École Ibn Batouta', '05 00 00 00 05', 8000, '002345678000012', 'Casablanca'], ['Hassan T.', '06 00 00 00 06', 400]
    ].map((c, i) => ({ id: 'c' + (i + 1), n: c[0], ph: c[1], lim: c[2], ice: c[3] || '', city: c[4] || '', addr: '', adv: 0 })),
    sups: [['Grossiste Derb Omar', '05 00 00 00 11', '003456789000034'], ['Laiterie du Centre', '05 00 00 00 12', '004567891000056'], ['Atlas Distribution', '05 00 00 00 13', '005678912000078']].map((c, i) => ({ id: 's' + (i + 1), n: c[0], ph: c[1], ice: c[2], city: 'Casablanca', addr: '' })),
    sales: [], docs: [], exps: [], moves: [], pays: [], spays: [], closings: [], held: [], seq: {}, done: {},
    cart: { L: [], c: '', disc: 0, dt: 'dh' }, till: { since: 0, fund: 500 }
  };
  const bag = s.products.flatMap((p, i) => Array(PRODS[i][10]).fill(p));
  const line = (p, q) => ({ p: p.id, n: p.n, a: p.a, q, u: p.sell, r: p.tva, c: p.buy, un: p.unit });
  const d0 = new Date(); d0.setHours(0, 0, 0, 0); const t0 = +d0;
  let no = 0;
  for (let d = 45; d >= 0; d--) {
    const day = new Date(d0); day.setDate(day.getDate() - d); const wd = day.getDay();
    let n = Math.round((wd === 5 ? 13 : wd === 6 || wd === 0 ? 24 : 18) + rnd() * 6 + (45 - d) / 11);
    let a = +day + 8 * H, b = +day + 21.5 * H;
    if (!d) { if (now < a + H) { a = Math.max(t0, now - 3 * H); n = 7; } else { n = Math.max(6, Math.round(n * Math.min(1, (now - a) / (b - a)))); } b = Math.min(b, now - 6e4); if (b < a) b = a; }
    const ts = Array.from({ length: n }, () => Math.round(a + rnd() * (b - a))).sort((x, y) => x - y);
    for (const t of ts) {
      const L = [], k = 2 + Math.floor(rnd() * 6);
      for (let j = 0; j < k; j++) { const p = pick(bag); if (L.some(l => l.p === p.id)) continue; L.push(line(p, p.unit === 'kg' ? pick([.5, 1, 1.5, 2]) : p.id === 'p8' ? pick([6, 10, 12]) : PRODS[+p.id.slice(1) - 1][10] > 10 ? pick([1, 2, 3, 4]) : pick([1, 1, 2]))); }
      const x = rnd(), cr = x > .965 && d < 24, m = cr ? 'credit' : x > .9 ? 'card' : 'cash';
      const o = { id: 'v' + (++no), no: 'T-' + String(no).padStart(5, '0'), d: t, L, disc: 0, m, c: cr ? pick(['c1', 'c2', 'c4', 'c6']) : '', paid: 0 };
      o.tot = r2(L.reduce((q, l) => q + r2(l.q * l.u), 0)); if (!cr) o.paid = o.tot;
      s.sales.push(o);
      if (d < 3) L.forEach(l => s.moves.push({ d: t, p: l.p, q: -l.q, w: 'sale', ref: o.no }));
    }
  }
  s.seq.T = no;
  const P = i => s.products[i - 1], yr = new Date(now).getFullYear();
  const doc = (t, days, p, L, x = {}) => { const k = t + yr; s.seq[k] = (s.seq[k] || 0) + 1; const o = { id: 'd' + s.docs.length, t, no: `${t}-${yr}-${String(s.seq[k]).padStart(4, '0')}`, d: now - days * D, due: now - days * D + 30 * D, p, L, disc: 0, note: '', st: '', paid: 0, ...x }; s.docs.push(o); return o; };
  const bl = (i, q, buy) => ({ ...line(P(i), q), ...(buy ? { u: P(i).buy } : {}) });
  doc('FA', 38, 'c3', [bl(2, 40), bl(13, 12), bl(4, 10)]);
  const f1 = s.docs[0]; f1.paid = tot(f1, s).net; s.pays.push({ d: now - 12 * D, c: 'c3', a: f1.paid, m: 'bank', w: f1.no });
  doc('DV', 9, 'c5', [bl(11, 120), bl(21, 200), bl(17, 30)], { st: 'ok' });
  doc('FA', 34, 'c5', [bl(11, 96), bl(21, 150)], { due: now - 4 * D });
  doc('BL', 2, 'c3', [bl(2, 30), bl(3, 8), bl(4, 6)], { st: 'done' });
  doc('DV', 1, 'c3', [bl(13, 20), bl(2, 60), bl(11, 48)], { st: 'wait' });
  doc('FA', 5, 'c3', [bl(2, 36), bl(5, 40), bl(13, 6)], { due: now + 25 * D, paid: 200 }); s.pays.push({ d: now - 3 * D, c: 'c3', a: 200, m: 'cheque', w: s.docs[5].no });
  const bc = doc('BC', 15, 's1', [bl(4, 40, 1), bl(6, 36, 1), bl(9, 20, 1)], { st: 'recv' }); bc.paid = 900; s.spays.push({ d: now - 15 * D, c: 's1', a: 900, m: 'cash' });
  doc('BC', 1, 's3', [bl(12, 96, 1), bl(18, 60, 1)], { st: 'sent' });
  [[40, 'loyer', 'Loyer du local', 3500, 'bank'], [33, 'elec', 'Électricité et eau', 640, 'cash'], [21, 'trans', 'Transport marchandise', 180, 'cash'], [10, 'loyer', 'Loyer du local', 3500, 'bank'], [8, 'net', 'Internet et téléphone', 299, 'card'], [4, 'elec', 'Électricité et eau', 585, 'cash'], [2, 'trans', 'Transport marchandise', 120, 'cash']]
    .forEach((e, i) => s.exps.push({ id: 'e' + i, d: now - e[0] * D, cat: e[1], n: e[2], a: e[3], m: e[4] }));
  s.till.since = Math.min(t0, now);
  return s;
}
