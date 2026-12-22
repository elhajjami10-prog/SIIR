import { useEffect, useRef, useState } from 'preact/hooks';
import { S, T, L, cities, cityName, photo, alt, calm, go, searchStr, readSearch, tab, useInView, useS, airports, TR, transferPrice, VEH, lab, money, plural, fdate } from './lib.jsx';
import { hero } from './hero.js'; import { MapSection } from './map.jsx';
import { SearchDock, Card, Btn, Icon, Pic, Field } from './ui.jsx';

const Clock = () => { const [n, s] = useState(() => new Date()); useEffect(() => { const i = setInterval(() => s(new Date()), 15e3); return () => clearInterval(i); }, []); return <time>{new Intl.DateTimeFormat(S.lang === 'en' ? 'en-GB' : 'fr-FR', { timeZone: 'Africa/Casablanca', hour: '2-digit', minute: '2-digit' }).format(n)}</time>; };
export const Reveal = ({ children, cls = '', as: A = 'div', ...p }) => { const [r, v] = useInView(); return <A ref={r} class={`rv ${v ? 'seen' : ''} ${cls}`} {...p}>{children}</A>; };

function Hero() {
  const cv = useRef(), door = useRef(), eng = useRef(), [i, setI] = useState(0), [nogl, setN] = useState(false), [q, setQ] = useState(() => ({ ...readSearch(new URLSearchParams(tab.get('search', ''))), city: '' })), hold = useRef(false), h = S.settings.heroImage?.image;
  const img = (k) => (k === 0 && h ? h : cities[k].img), c = cities[i];
  useEffect(() => { try { eng.current = hero(cv.current, door.current, [img(0), cities[0].pig], () => setN(true)); } catch (e) { console.error(e); setN(true); } return () => eng.current?.stop(); }, []);
  const pick = (k) => { setI(k); eng.current?.show(img(k), cities[k].pig); eng.current?.warm(img((k + 1) % cities.length)); };
  useEffect(() => { if (calm()) return; const t = setInterval(() => { if (!hold.current && !document.hidden && scrollY < innerHeight * 0.6) pick((i + 1) % cities.length); }, 6500); return () => clearInterval(t); }, [i]);
  const s = S.settings, title = L(s.hero) || T('Le Maroc commence derrière cette porte', 'Morocco begins behind this door'), sub = L(s.heroSub) || T('Riads, hôtels, transferts et voyages organisés, réservés auprès de ceux qui vous accueillent.', 'Riads, hotels, transfers and organised trips, booked with the people who host you.');
  return <section class={'hero night' + (nogl ? ' nogl' : '')} style={{ '--pig': c.pig }}>
    <canvas ref={cv} aria-hidden="true" /><div class="door" ref={door}>{nogl && <img src={photo(img(i))} alt={alt(img(i))} />}</div>
    <div class="hero-name" aria-hidden="true" key={c.id}><b style={{ '--n': L(c.name).length }}>{L(c.name)}</b><em lang="ar" dir="rtl">{c.ar}</em></div>
    <div class="hero-tx"><h1>{title}</h1><p>{sub}</p></div>
    <p class="hero-now"><Clock /> {T('au Maroc', 'in Morocco')}</p>
    <nav class="rail" aria-label={T('Villes', 'Cities')} onMouseEnter={() => (hold.current = true)} onMouseLeave={() => (hold.current = false)}>{cities.map((x, k) => <button type="button" key={x.id} class={k === i ? 'on' : ''} style={{ '--pig': x.pig }} aria-current={k === i} onClick={() => pick(k)}><i /><span>{L(x.name)}</span></button>)}</nav>
    <div class="hero-dock" onFocusIn={() => (hold.current = true)}><SearchDock q={q} on={(v) => { setQ(v); if (v.city && v.city !== q.city) pick(cities.findIndex((x) => x.id === v.city)); }} submit={(v) => { tab.set('search', searchStr(v)); go('search?' + searchStr(v)); }} /></div></section>;
}

const DAY = [
  ['06:10', 'merzouga_2', 'merzouga', ['L’erg Chebbi s’allume', 'Erg Chebbi lights up'], ['On monte la dune dans le noir, pieds nus. Le soleil fait le reste.', 'You climb the dune in the dark, barefoot. The sun does the rest.'], '#1B3550,#D9794A'],
  ['09:30', 'chaouen_2', 'chefchaouen', ['Chefchaouen se repeint', 'Chefchaouen repaints itself'], ['Les ruelles sont encore vides, le bleu est encore frais.', 'The lanes are still empty, the blue still fresh.'], '#3E86C9,#BFD9EA'],
  ['13:00', 'tannery_2', 'fes', ['Fès travaille', 'Fes at work'], ['Depuis les terrasses, les cuves de Chouara comme une palette ouverte.', 'From the terraces, the Chouara vats like an open paintbox.'], '#5B97BD,#E9D9B4'],
  ['18:40', 'hassan2_0', 'casablanca', ['L’Atlantique prend feu', 'The Atlantic catches fire'], ['La Hassan II se découpe sur l’océan, la corniche ralentit.', 'The Hassan II stands out against the ocean, the corniche slows down.'], '#4A2F4E,#E08A45'],
  ['21:00', 'jemaa_2', 'marrakech', ['Jemaa el-Fna s’allume', 'Jemaa el-Fnaa lights up'], ['Fumées de grillades, tambours, et mille lampes d’un coup.', 'Grill smoke, drums, and a thousand lamps at once.'], '#081A22,#5A2E34'],
];
function Day() {
  const r = useRef(), [p, setP] = useState(0), still = calm(), n = DAY.length;
  useEffect(() => { if (still) return; let f = 0; const s = () => { f ||= requestAnimationFrame(() => { f = 0; const b = r.current?.getBoundingClientRect(); if (b) setP(Math.min(1, Math.max(0, -b.top / (b.height - innerHeight)))); }); }; addEventListener('scroll', s, { passive: true }); s(); return () => { removeEventListener('scroll', s); cancelAnimationFrame(f); }; }, []);
  const k = Math.min(n - 1, Math.floor(p * n * 0.999)), a = Math.PI * Math.min(1, p / 0.8);
  return <section class={'day' + (still ? ' still' : '')} ref={r} style={{ '--c': n }}><div class="day-in night">
    {!still && <div class="skies" aria-hidden="true">{DAY.map((d, i) => <i key={i} style={{ background: `linear-gradient(${d[5]})`, opacity: i === k ? 1 : 0 }} />)}<u class={k === 4 ? 'moon' : ''} style={innerWidth < 760 ? { left: '86%', top: k === 4 ? '14%' : 58 - Math.sin(a) * 44 + '%' } : { left: 45 + p * 9 + '%', top: k === 4 ? '20%' : 88 - Math.sin(a) * 72 + '%' }} /></div>}
    <h2>{T('Un jour au Maroc', 'A day in Morocco')}</h2><div class="day-list">{DAY.map((d, i) => <a key={i} class={'scene' + (i === k ? ' on' : i < k ? ' was' : '')} href={'#/destination/' + d[2]} tabIndex={still || i === k ? 0 : -1} aria-hidden={!still && i !== k}><div class="arch"><Pic p={d[1]} /></div><div class="scene-tx"><time>{d[0]}</time><h3>{T(...d[3])}</h3><p>{T(...d[4])}</p><span class="go">{cityName(d[2])}<Icon n="arrow" /></span></div></a>)}</div></div></section>;
}
function Quick() {
  const [ap, setA] = useState('RAK'), base = Object.keys(TR.base[ap]), [ci, setC] = useState('marrakech'), city = base.includes(ci) ? ci : base[0], [v, setV] = useState('standard'), p = transferPrice({ airport: ap, city, vehicle: v, trip: 'oneway', time: '12:00' });
  return <section class="quick"><div class="wrap"><Reveal><h2>{T('Votre chauffeur vous attend à la sortie', 'Your driver is waiting at arrivals')}</h2><p class="lead">{T('Une estimation avant de partir, une confirmation par notre équipe, et le numéro de vol pour suivre les retards.', 'An estimate before you leave, confirmation from our team, and your flight number so we can follow delays.')}</p></Reveal>
    <Reveal cls="ticket"><div class="t-row"><Field label={T('Aéroport', 'Airport')} val={ap} on={setA} opts={airports.map((a) => [a.code, `${a.code} · ${a.name}`])} /><Field label={T('Destination', 'Destination')} val={city} on={setC} opts={base.map((c) => [c, cityName(c)])} /><Field label={T('Véhicule', 'Vehicle')} val={v} on={setV} opts={TR.vehicles.map((x) => [x.id, `${lab(VEH, x.id)} · ${x.seats} pl.`])} /></div><div class="t-end"><p><span class="big">{ap}<Icon n="plane" s={22} />{cityName(city)}</span><b>{money(p)}</b><small>{T('Aller simple, de jour. Estimation à confirmer.', 'One way, daytime. Estimate to be confirmed.')}</small></p><Btn kind="gold" to={`transfer?airport=${ap}&city=${city}&vehicle=${v}`}>{T('Demander ce transfert', 'Request this transfer')}</Btn></div></Reveal></div></section>;
}
export function Home() {
  useS(); const real = S.listings.filter((l) => !l.sample), list = [...real.filter((l) => l.photos.length), ...S.listings.filter((l) => l.sample), ...real.filter((l) => !l.photos.length)]; const show = [...list.slice(0, 5), ...real.filter((l) => !l.photos.length).slice(0, 3)].filter((l, i, a) => a.indexOf(l) === i).slice(0, 8), t = S.trips.find((x) => x.featured) || S.trips[0], ann = S.settings.announcements || [];
  return <><Hero /><MapSection />
    <section class="wrap sec"><div class="sec-h"><Reveal><h2>{T('Où dormir, chez qui', 'Where to stay, and with whom')}</h2></Reveal><a class="more" href="#/search">{T(`Voir les ${S.listings.length} adresses`, `See all ${S.listings.length} places`)}<Icon n="arrow" s={18} /></a></div><div class="cards slide">{show.map((l) => <Card key={l.id} l={l} />)}</div></section>
    <Day />
    {t && <section class="wrap sec trip-f"><Reveal cls="arch"><Pic p={t.images[0]} name={t.title} /></Reveal><Reveal><h2>{S.lang === 'en' ? t.titleEn || t.title : t.title}</h2><p class="lead">{S.lang === 'en' ? t.descriptionEn || t.description : t.description}</p><p class="facts">{t.start ? <span>{fdate(t.start)}{t.end ? ' – ' + fdate(t.end) : ''}</span> : <span>{T('Dates à annoncer', 'Dates to be announced')}</span>}{t.price != null && <span>{money(t.price)}</span>}{t.capacity && <span>{plural(t.capacity, 'place', 'seat')}</span>}</p><div class="row"><Btn to={'voyage/' + t.id}>{T('Voir le voyage', 'See the trip')}</Btn><Btn kind="line" to="voyages">{T('Tous les voyages', 'All trips')}</Btn></div></Reveal></section>}
    <Quick />
    {ann.length > 0 && <section class="wrap sec news"><h2>{T('En ce moment', 'Right now')}</h2><ul>{ann.map((a, i) => <li key={i}><time>{fdate(a.at?.slice(0, 10), { day: 'numeric', month: 'long' })}</time>{L(a)}</li>)}</ul></section>}
    <section class="host-cta night"><div class="wrap"><Reveal><h2>{T('Vous tenez un riad, un hôtel, une maison d’hôtes ?', 'Do you run a riad, a hotel or a guesthouse?')}</h2><p class="lead">{T('Ouvrez votre espace : vos photos, vos chambres, vos tarifs, votre calendrier. Les demandes arrivent directement chez vous.', 'Open your space: your photos, rooms, rates and calendar. Requests come straight to you.')}</p><div class="row"><Btn kind="gold" to="host/signup">{T('Devenir partenaire', 'Become a partner')}</Btn><Btn kind="ghost" to="host/login">{T('J’ai déjà un accès', 'I already have access')}</Btn></div></Reveal></div></section></>;
}
