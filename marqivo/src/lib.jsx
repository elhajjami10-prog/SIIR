import { useState, useEffect, useRef } from 'preact/hooks';
import places from '../public/api/seed/places.json';
import media from './data/media.json';
import seedListings from '../public/api/seed/listings.json';
import seedActs from '../public/api/seed/activities.json';
import transfer from '../public/api/seed/transfer.json';

/* ---------- Mémoire du navigateur (préférences seulement, jamais de compte) ---------- */
const box = (st) => ({ get: (k, d) => { try { const v = st().getItem('mq2_' + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => { try { st().setItem('mq2_' + k, JSON.stringify(v)); } catch { /* stockage refusé */ } }, del: (k) => { try { st().removeItem('mq2_' + k); } catch { /* idem */ } } });
export const store = box(() => localStorage), tab = box(() => sessionStorage);

/* ---------- État partagé ---------- */
const subs = new Set(); let ver = 0;
export const S = { lang: store.get('lang', (navigator.language || 'fr').slice(0, 2) === 'en' ? 'en' : 'fr'), cur: store.get('cur', 'MAD'), favs: store.get('favs', []), listings: [], trips: [], activities: [], settings: {}, session: {}, demo: false, ready: false, toast: null };
export const set = (o) => { Object.assign(S, o); ver++; subs.forEach((f) => f()); };
export const useS = () => { const [, f] = useState(0), seen = useRef(ver); useEffect(() => { const g = () => f((n) => n + 1); subs.add(g); if (seen.current !== ver) g(); /* un changement a pu arriver avant l'abonnement */ return () => subs.delete(g); }, []); return S; };
export const T = (fr, en) => (S.lang === 'en' ? en ?? fr : fr);
export const L = (o) => (!o ? '' : typeof o === 'string' ? o : o[S.lang] || o.fr || o.en || '');
export const setLang = (l) => { store.set('lang', l); document.documentElement.lang = l; set({ lang: l }); };
export const setCur = (c) => { store.set('cur', c); set({ cur: c }); };
let tt; export const toast = (msg, bad) => { clearTimeout(tt); set({ toast: { msg, bad } }); tt = setTimeout(() => set({ toast: null }), 5000); };
export const toggleFav = (id) => { const f = S.favs.includes(id) ? S.favs.filter((x) => x !== id) : [...S.favs, id]; store.set('favs', f); set({ favs: f }); };

/* ---------- API ---------- */
const URL_ = 'api/index.php?r=';
export async function api(r, body) {
  let res; const opt = body ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-MQ-CSRF': S.session.csrf || '' }, body: JSON.stringify(body) } : {};
  try { res = await fetch(URL_ + r, { credentials: 'same-origin', ...opt }); } catch { throw new ApiError('network'); }
  let j; try { j = await res.json(); } catch { throw new ApiError('offline'); }
  if (!j.ok) {
    if (j.error === 'csrf' && !body?.__retry) { const s = await api('state'); set({ session: s.session }); return api(r, { ...body, __retry: 1 }); }
    throw new ApiError(j.error, j);
  }
  if (j.session) set({ session: j.session }); return j;
}
export class ApiError extends Error { constructor(code, info = {}) { super(code); this.code = code; this.info = info; } }
const ERR = {
  network: ['Connexion impossible. Vérifiez votre réseau, puis réessayez.', 'No connection. Check your network and try again.'],
  offline: ['Cette action a besoin du serveur, qui n’est pas disponible dans cet aperçu.', 'This action needs the server, which is not available in this preview.'],
  required: ['Ce champ est obligatoire.', 'This field is required.'], invalid_email: ['Adresse e-mail invalide.', 'Invalid email address.'], invalid_phone: ['Numéro de téléphone invalide.', 'Invalid phone number.'],
  invalid_number: ['Valeur numérique invalide.', 'Invalid number.'], invalid_date: ['Date invalide.', 'Invalid date.'], date_past: ['Cette date est passée.', 'This date is in the past.'], invalid_date_order: ['La date de fin doit suivre la date de début (30 nuits maximum).', 'The end date must follow the start date (30 nights at most).'],
  consent_required: ['Cochez la case pour continuer.', 'Tick the box to continue.'], dates_unavailable: ['Ces dates viennent d’être prises. Choisissez-en d’autres.', 'These dates have just been taken. Please choose others.'], capacity_exceeded: ['Le nombre de personnes dépasse la capacité.', 'The number of people exceeds the capacity.'],
  vehicle_capacity: ['Ce véhicule est trop petit pour votre groupe.', 'This vehicle is too small for your group.'], listing_unavailable: ['Cet hébergement n’est plus disponible.', 'This stay is no longer available.'], email_used: ['Un compte existe déjà avec cet e-mail.', 'An account already exists with this email.'],
  invalid_credentials: ['E-mail ou mot de passe incorrect.', 'Wrong email or password.'], account_blocked: ['Ce compte est suspendu. Contactez MARQIVO.', 'This account is suspended. Contact MARQIVO.'], weak_password: ['8 caractères minimum.', 'At least 8 characters.'], wrong_password: ['Mot de passe actuel incorrect.', 'Current password is wrong.'],
  invalid_token: ['Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.', 'This link has expired or was already used. Request a new one.'], not_found: ['Introuvable. Vérifiez les informations saisies.', 'Not found. Check what you entered.'], unauthorized: ['Votre session a expiré. Reconnectez-vous.', 'Your session has expired. Log in again.'],
  rate_limit: ['Trop de tentatives. Réessayez dans une heure.', 'Too many attempts. Try again in an hour.'], too_late: ['Le séjour a commencé : contactez directement l’établissement.', 'The stay has started: contact the property directly.'], trip_unavailable: ['Ce voyage n’est plus ouvert.', 'This trip is no longer open.'],
  edit_conflict: ['Quelqu’un a modifié ce voyage entre-temps. Rechargez avant d’enregistrer.', 'Someone else edited this trip. Reload before saving.'], image_required: ['Ajoutez au moins une photo avant de publier.', 'Add at least one photo before publishing.'], invalid_image: ['Image illisible. Utilisez un fichier JPG, PNG ou WebP.', 'Unreadable image. Use a JPG, PNG or WebP file.'], image_too_large: ['Image trop lourde.', 'Image too large.'],
  desc_short: ['La description doit faire au moins 40 caractères.', 'The description needs at least 40 characters.'], amenities_required: ['Choisissez au moins un équipement.', 'Choose at least one amenity.'], rooms_required: ['Ajoutez au moins une chambre avec son tarif.', 'Add at least one room with its rate.'], invalid_url: ['Le lien doit commencer par https://', 'The link must start with https://'], listing_incomplete: ['Fiche incomplète : description, équipements et chambres sont nécessaires.', 'Incomplete listing: description, amenities and rooms are needed.'],
  price_order: ['Le prix maximum doit dépasser le prix de départ.', 'The maximum price must exceed the starting price.'],
  activity_unavailable: ['Cette activité n’est plus proposée.', 'This activity is no longer offered.'], ai_key_format: ['Une clé Claude commence par sk-ant-', 'A Claude key starts with sk-ant-'],
  has_listings: ['Supprimez ou réattribuez d’abord les fiches de ce partenaire.', 'Delete or reassign this partner’s listings first.'], listing_suspended: ['Cette fiche est suspendue par MARQIVO.', 'This listing is suspended by MARQIVO.'], admin_setup_required: ['Le compte administrateur n’est pas encore créé.', 'The administrator account has not been created yet.'], storage_not_writable: ['Le serveur ne peut pas écrire ses données. Voir le guide d’installation.', 'The server cannot write its data. See the installation guide.'],
};
export const errText = (e) => { const m = ERR[e?.code]; if (!m && !(e instanceof ApiError)) console.error(e); return m ? T(...m) : T('Le serveur n’a pas pu répondre. Réessayez dans un instant.', 'The server could not respond. Try again in a moment.'); };
export async function boot() {
  try { const b = await api('boot'); set({ down: '', listings: b.listings, trips: b.trips, activities: b.activities || [], settings: b.settings, ready: true, demo: false }); }
  catch (e) {
    /* Hors aperçu, on ne montre jamais le catalogue d'exemple à la place d'un serveur en panne. */
    if (!window.MQ_PREVIEW) { set({ ready: true, down: errText(e), listings: [], trips: [], activities: [], settings: {}, session: {} }); return; }
    set({ demo: true, ready: true, activities: seedActs, session: {}, listings: seedListings.map((l) => ({ ...l, taken: {}, reviews: [], reviewCount: 0, rating: null })), settings: { serviceRate: 5, touristTax: 25, rates: { EUR: 10.8, USD: 9.3, GBP: 12.4 }, announcements: [], contact: {}, hero: {}, heroSub: {}, banner: { fr: 'Aperçu : catalogue d’exemple. Réserver ou se connecter demande le site installé.', en: 'Preview: sample catalogue. Booking and logging in need the installed site.' }, heroImage: {} },
      trips: [{ id: 'apercu-maroc', title: 'Le Maroc, à découvrir ensemble', titleEn: 'Discover Morocco, together', description: 'Excursions et voyages organisés au Maroc : petits groupes, guides locaux et hébergements de caractère.', descriptionEn: 'Excursions and organised trips in Morocco: small groups, local guides and characterful stays.', content: 'Des médinas de Fès aux dunes de Merzouga, nos voyages organisés réunissent petits groupes, guides locaux et hébergements de caractère.', contentEn: 'From the medinas of Fes to the dunes of Merzouga, our trips bring together small groups, local guides and characterful stays.', format: 'voyage', start: '', end: '', price: null, capacity: null, featured: true, published: true, sample: true, images: ['atlas_2', 'merzouga_2', 'chaouen_2'] }] });
  }
}

/* ---------- Référentiel ---------- */
/* Un pigment par ville : la couleur que l'on retient en y allant. */
const PIG = { marrakech: '#D2603A', fes: '#2F6FB5', chefchaouen: '#3F8FE0', essaouira: '#4FA7B8', agadir: '#E39A3B', casablanca: '#C98F5A', rabat: '#3E9A7C', merzouga: '#E5812B', ouarzazate: '#B9553A', tanger: '#4C86C6' };
export const cities = places.destinations.map((d) => ({ ...d, pig: PIG[d.id] })), cityOf = (id) => cities.find((c) => c.id === id), cityName = (id) => L(cityOf(id)?.name) || id;
export const airports = places.airports, countries = places.countries, TR = transfer, credits = media;
export const TYPES = { riad: ['Riad', 'Riad'], hotel: ['Hôtel', 'Hotel'], guesthouse: ['Maison d’hôtes', 'Guesthouse'], villa: ['Villa', 'Villa'], apartment: ['Appartement', 'Apartment'], hostel: ['Auberge', 'Hostel'], resort: ['Resort', 'Resort'], ecolodge: ['Écolodge', 'Ecolodge'], other: ['Autre', 'Other'] };
export const AMEN = { wifi: ['Wi-Fi', 'Wi-Fi'], pool: ['Piscine', 'Pool'], ac: ['Climatisation', 'Air conditioning'], parking: ['Parking', 'Parking'], breakfast: ['Petit-déjeuner', 'Breakfast'], kitchen: ['Cuisine', 'Kitchen'], family: ['Familles bienvenues', 'Family friendly'], transfer: ['Transfert aéroport', 'Airport transfer'], terrace: ['Terrasse', 'Terrace'], hammam: ['Hammam', 'Hammam'], restaurant: ['Restaurant', 'Restaurant'], gym: ['Salle de sport', 'Gym'], spa: ['Spa', 'Spa'], seaview: ['Vue mer', 'Sea view'], desk: ['Espace de travail', 'Workspace'] };
export const THEMES = { culture: ['Culture et médina', 'Culture and medina'], food: ['Cuisine', 'Food'], craft: ['Artisanat', 'Crafts'], desert: ['Désert', 'Desert'], nature: ['Nature et randonnée', 'Nature and hiking'], adventure: ['Aventure', 'Adventure'], wellness: ['Bien-être', 'Wellness'], daytrip: ['Excursion à la journée', 'Day trip'], multiday: ['Excursion de plusieurs jours', 'Multi-day trip'] };
export const actIn = (a, id) => a.city === id || !!a.visits?.includes(id);
export const VEH = { standard: ['Berline', 'Sedan'], comfort: ['Berline confort', 'Comfort sedan'], minivan: ['Minivan', 'Minivan'], premium: ['Premium', 'Premium'] };
export const CANCEL = { flexible: ['Flexible', 'Flexible', 'Annulation sans frais jusqu’à 2 jours avant l’arrivée.', 'Free cancellation up to 2 days before arrival.'], moderate: ['Modérée', 'Moderate', 'Sans frais jusqu’à 7 jours avant l’arrivée, puis 50 % du séjour.', 'Free up to 7 days before arrival, then 50% of the stay.'], strict: ['Stricte', 'Strict', 'Sans frais jusqu’à 14 jours avant l’arrivée, puis séjour dû.', 'Free up to 14 days before arrival, then the stay is due.'] };
export const lab = (map, k) => (map[k] ? T(map[k][0], map[k][1]) : k);
export const STATUS = { new: ['En attente', 'Pending'], confirmed: ['Confirmée', 'Confirmed'], cancelled: ['Annulée', 'Cancelled'], received: ['Reçue', 'Received'], draft: ['Brouillon', 'Draft'], pending: ['À valider', 'Under review'], published: ['En ligne', 'Online'], suspended: ['Suspendue', 'Suspended'], approved: ['Validé', 'Approved'], rejected: ['Refusé', 'Rejected'], blocked: ['Bloqué', 'Blocked'], open: ['Répondu', 'Answered'], closed: ['Clos', 'Closed'] };
export const countryName = (c) => { if (c === 'OTHER') return T('Autre pays', 'Other country'); try { return new Intl.DisplayNames([S.lang], { type: 'region' }).of(c); } catch { return c; } };
export const photo = (p, sm) => (!p ? '' : p.startsWith('media:') ? URL_ + 'media&id=' + p.slice(6) : p.startsWith('https:') ? p : window.MQ_PREVIEW ? window.MQ_PREVIEW[p] : `assets/img/${sm ? 'sm/' : ''}${p}.jpg`);
export const alt = (p) => L(media[p]?.alt);

/* ---------- Dates et montants ---------- */
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca' }).format(new Date());
export const addDays = (d, n) => new Date(Date.parse(d + 'T00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const nights = (a, b) => (a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 864e5) : 0);
export const fdate = (d, o = { day: 'numeric', month: 'short', year: 'numeric' }) => (d ? new Intl.DateTimeFormat(S.lang === 'en' ? 'en-GB' : 'fr-FR', { timeZone: d.length > 10 ? 'Africa/Casablanca' : 'UTC', ...o }).format(new Date(d.length > 10 ? d : d + 'T00:00Z')) : '');
export const mad = (n) => new Intl.NumberFormat(S.lang === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits: 0 }).format(Math.round(n || 0)) + ' MAD';
export const money = (n) => { const r = S.settings.rates?.[S.cur]; return S.cur === 'MAD' || !r ? mad(n) : '≈ ' + new Intl.NumberFormat(S.lang === 'en' ? 'en-GB' : 'fr-FR', { style: 'currency', currency: S.cur, maximumFractionDigits: 0 }).format(n / r); };
export const plural = (n, fr, en, frs, ens) => `${n} ${S.lang === 'en' ? (n === 1 ? en : ens || en + 's') : n < 2 ? fr : frs || fr + 's'}`;
export const minPrice = (l) => (l.rooms?.length && l.mode !== 'request' ? Math.min(...l.rooms.map((r) => r.price)) : null);
export const maxGuests = (l) => Math.max(0, ...(l.rooms || []).map((r) => r.guests * r.count));

/* ---------- Disponibilité et prix (le serveur recalcule toujours) ---------- */
export function roomLeft(l, r, a, b) { let m = r.count; if (!a || !b) return m; for (let d = a; d < b; d = addDays(d, 1)) { if (l.blocked?.includes(d)) return 0; m = Math.min(m, r.count - (l.taken?.[r.id]?.[d] || 0) - (l.taken?.['*']?.[d] || 0)); } return Math.max(0, m); }
export const fits = (l, q) => { if (l.mode === 'request') return !q.checkin || !q.checkout || !nightsBlocked(l, q); const p = q.adults + q.children; return l.rooms.some((r) => r.guests * q.rooms >= p && roomLeft(l, r, q.checkin, q.checkout) >= q.rooms); };
const nightsBlocked = (l, q) => { for (let d = q.checkin; d < q.checkout; d = addDays(d, 1)) if (l.blocked?.includes(d)) return true; return false; };
export function quote(l, r, q) { const n = nights(q.checkin, q.checkout), s = S.settings; if (l.mode === 'request' || !r) return null; const lodging = r.price * q.rooms * n, service = Math.round((lodging * s.serviceRate) / 100), tax = Math.round(s.touristTax * q.adults * n); return { n, lodging, service, tax, total: lodging + service + tax }; }
export function transferPrice(t) { const v = TR.vehicles.find((x) => x.id === t.vehicle), base = TR.base[t.airport]?.[t.city]; if (!base || !v) return null; const R = TR.rules, route = Math.round(base * v.factor); let p = route; if (t.trip === 'round') p += Math.round(route * (R.roundTripFactor - 1)); const h = +(t.time || '12').slice(0, 2); if (h >= R.nightStart || h < R.nightEnd) p += Math.round(route * R.nightSurcharge); return p + R.childSeat * (t.childSeats || 0); }

/* ---------- Routage par # (aucune règle serveur nécessaire) ---------- */
export const parse = () => { const [p, q] = location.hash.replace(/^#\/?/, '').split('?'); const dec = (x) => { try { return decodeURIComponent(x); } catch { return x; } }; return { path: p.split('/').filter(Boolean).map(dec), q: new URLSearchParams(q || '') }; };
export const go = (to) => { location.hash = '#/' + to; };
export const swap = (to) => { history.replaceState(null, '', '#/' + to); window.dispatchEvent(new HashChangeEvent('hashchange')); };
export const readSearch = (q) => { const i = (k, d) => Math.max(k === 'children' ? 0 : 1, parseInt(q.get(k), 10) || d), D = /^\d{4}-\d\d-\d\d$/; let a = q.get('checkin') || '', b = q.get('checkout') || ''; if (!D.test(a) || a < today()) a = ''; if (!a || !D.test(b) || b <= a || nights(a, b) > 30) b = ''; return { city: cityOf(q.get('city')) ? q.get('city') : '', checkin: a, checkout: b, adults: i('adults', 2), children: i('children', 0), rooms: i('rooms', 1) }; };
export const searchStr = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v != null && !(Array.isArray(v) && !v.length)).map(([k, v]) => [k, String(v)])).toString();
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const useInView = (opt = { rootMargin: '0px 0px -12% 0px' }) => { const r = useRef(), [v, s] = useState(false); useEffect(() => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { s(true); o.disconnect(); } }, opt); if (r.current) o.observe(r.current); return () => o.disconnect(); }, []); return [r, v]; };
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
