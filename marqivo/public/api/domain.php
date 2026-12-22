<?php
/* MARQIVO — règles métier : catalogue, disponibilités, prix, reprise des données historiques. */
declare(strict_types=1);

function default_settings(): array {
  return array('relay' => 'direct', 'serviceRate' => 5, 'touristTax' => 25, 'commission' => 15, 'costRate' => 22, 'cityCommission' => array(),
    'rates' => array('EUR' => 10.8, 'USD' => 9.3, 'GBP' => 12.4),
    'banner' => array('fr' => '', 'en' => ''), 'hero' => array('fr' => '', 'en' => ''), 'heroSub' => array('fr' => '', 'en' => ''),
    'heroImage' => array('image' => '', 'captionFr' => '', 'captionEn' => '', 'credit' => ''),
    'contact' => array('email' => '', 'phone' => '', 'address' => '', 'instagram' => '', 'facebook' => '', 'youtube' => '', 'tiktok' => '', 'linkedin' => '', 'x' => ''),
    'announcements' => array());
}
function settings(): array { return array_replace(default_settings(), load('settings')); }
function seed(string $f): array { return json_decode((string) file_get_contents(__DIR__ . '/seed/' . $f . '.json'), true) ?: array(); }
function default_trip(): array {
  return array('id' => 'apercu-maroc', 'revision' => 1, 'title' => 'Le Maroc, à découvrir ensemble', 'titleEn' => 'Discover Morocco, together',
    'description' => 'Excursions et voyages organisés au Maroc : petits groupes, guides locaux et hébergements de caractère.',
    'descriptionEn' => 'Excursions and organised trips in Morocco: small groups, local guides and characterful stays.',
    'content' => "Des médinas de Fès aux dunes de Merzouga, en passant par les villages de l’Atlas et les remparts d’Essaouira, nos voyages organisés réunissent petits groupes, guides locaux et hébergements de caractère.\n\nAccompagnement francophone et anglophone, hébergements sélectionnés, transferts et temps libres pour profiter à votre rythme.\n\nChaque départ est confirmé par notre équipe selon la saison, la taille du groupe et les disponibilités. Inscrivez-vous pour recevoir le programme détaillé et les dates d’ouverture.",
    'contentEn' => "From the medinas of Fes to the dunes of Merzouga, via the Atlas villages and the ramparts of Essaouira, our organised trips bring together small groups, local guides and characterful stays.\n\nFrench- and English-speaking support, selected accommodation, transfers and free time to explore at your own pace.\n\nEvery departure is confirmed by our team according to season, group size and availability. Register to receive the detailed programme and opening dates.",
    'format' => 'voyage', 'start' => '', 'end' => '', 'price' => null, 'capacity' => null, 'featured' => true, 'published' => true, 'sample' => true,
    'images' => array('atlas_2', 'merzouga_2', 'chaouen_2'));
}

/* Premier démarrage : catalogue de lancement + reprise des fichiers de l'ancien site
   (réservations, voyages, inscriptions, e-mails, compte administrateur). Rien n'est supprimé. */
function legacy(string $name): array {
  foreach (array('.php', '.json') as $x) { $f = data_dir() . '/' . $name . $x; if (is_file($f)) { $j = json_decode(mq_storage_read($f), true); if (is_array($j)) { return $j; } } }
  return array();
}
function bootstrap_data(): void {
  seed_activities();
  if (is_file(data_dir() . '/v2-meta.php')) { return; }
  lock();
  if (is_file(data_dir() . '/v2-meta.php')) { unlock(); return; }
  $l = array(); foreach (seed('listings') as $x) { $l[$x['id']] = $x; } save('listings', $l);
  $old = legacy('voyages'); $img = function ($s) {
    if (!is_string($s)) { return ''; }
    if (preg_match('#^assets/img/(?:sm/)?([a-z0-9_]+)\.jpg$#i', $s, $m)) { return $m[1]; }
    if (strpos($s, 'data:') === 0) { try { return store_image($s); } catch (ApiStop $e) { return ''; } }
    return '';
  };
  $trips = array(); foreach (($old['trips'] ?? array()) as $id => $t) { $t['images'] = array_values(array_filter(array_map($img, $t['images'] ?? array()))); $trips[$id] = $t; }
  if (!$trips) { $d = default_trip(); $trips[$d['id']] = $d; } save('trips', $trips);
  save('registrations', $old['registrations'] ?? array());
  $s = default_settings(); if (!empty($old['site']['hero'])) { $h = $old['site']['hero']; $s['heroImage'] = array_replace($s['heroImage'], $h, array('image' => $img($h['image'] ?? ''))); } save('settings', $s);
  $b = array(); foreach ((legacy('marqivo-store')['bookings'] ?? array()) as $ref => $x) { $x['listingId'] = $x['propId'] ?? ''; $x['roomName'] = $x['roomName'] ?? ''; $x['history'] = array(); $b[$ref] = $x; } save('bookings', $b);
  $m = legacy('marqivo-mail'); if ($m) { save('mail', $m); }
  $a = legacy('admin'); if (!empty($a['hash'])) { save('admin', $a); }
  foreach (partner_seed() as $x) { add_partner($x); }
  save('meta', array('version' => 2, 'at' => gmdate('c'), 'imported' => array('bookings' => count($b), 'registrations' => count($old['registrations'] ?? array()), 'trips' => count($old['trips'] ?? array()))));
  unlock();
}

/* ---------- Catalogue ---------- */
function listing_complete(array $l): bool {
  if ($l['name'] === '' || strlen($l['desc']['fr'] ?? '') < 40) { return false; }
  if (($l['mode'] ?? '') === 'request') { return true; } /* visible sans tarif : le voyageur envoie une demande */
  if (!$l['amenities'] || !$l['rooms']) { return false; }
  foreach ($l['rooms'] as $r) { if ($r['price'] <= 0 || $r['guests'] <= 0) { return false; } } return true;
}
function listing_live(array $l): bool {
  if ($l['status'] !== 'published' || !listing_complete($l)) { return false; }
  if ($l['owner'] === '') { return true; }
  $p = load('partners')[$l['owner']] ?? null; return $p && $p['status'] === 'approved';
}
/* Chambres prises par nuit, à partir des réservations non annulées. */
function taken_rooms(): array {
  $out = array(); $today = morocco_today();
  foreach (load('bookings') as $b) {
    if (($b['status'] ?? '') === 'cancelled' || !is_date($b['checkin'] ?? '') || !is_date($b['checkout'] ?? '') || $b['checkout'] <= $today) { continue; }
    $id = $b['listingId'] ?? ''; $r = $b['roomId'] ?? '*';
    for ($d = $b['checkin'], $i = 0; $d < $b['checkout'] && $i < 60; $d = add_day($d), $i++) { $out[$id][$r][$d] = ($out[$id][$r][$d] ?? 0) + (int) ($b['rooms'] ?? 1); }
  }
  return $out;
}
function review_stats(): array {
  $o = array(); foreach (load('reviews') as $r) { if ($r['status'] === 'approved') { $o[$r['listingId']][] = array('name' => $r['name'], 'rating' => $r['rating'], 'text' => $r['text'], 'at' => substr($r['at'], 0, 10)); } } return $o;
}
function public_listings(): array {
  $out = array(); $taken = taken_rooms(); $rev = review_stats();
  foreach (load('listings') as $l) {
    if (!listing_live($l)) { continue; }
    $rs = $rev[$l['id']] ?? array();
    $l['taken'] = (object) ($taken[$l['id']] ?? array()); $l['reviews'] = array_slice(array_reverse($rs), 0, 30); $l['reviewCount'] = count($rs);
    $l['rating'] = $rs ? round(array_sum(array_column($rs, 'rating')) / count($rs), 1) : null;
    unset($l['owner'], $l['commission'], $l['address'], $l['phone'], $l['email'], $l['web'], $l['updatedAt']);
    $out[] = $l;
  }
  return $out;
}
function clean_listing(array $in, ?array $old, bool $admin): array {
  $types = array('riad', 'hotel', 'guesthouse', 'villa', 'apartment', 'hostel', 'resort', 'ecolodge', 'other');
  $cities = array('marrakech', 'fes', 'chefchaouen', 'essaouira', 'agadir', 'casablanca', 'rabat', 'merzouga', 'ouarzazate', 'tanger');
  $am = array('wifi', 'pool', 'ac', 'parking', 'breakfast', 'kitchen', 'family', 'transfer', 'terrace', 'hammam', 'restaurant', 'gym', 'spa', 'seaview', 'desk');
  $l = $old ?: array('id' => new_id('ES'), 'owner' => '', 'status' => 'draft', 'sample' => false, 'blocked' => array(), 'commission' => null, 'highlights' => array('fr' => array(), 'en' => array()), 'createdAt' => gmdate('c'));
  $l['mode'] = ($in['mode'] ?? '') === 'request' ? 'request' : 'instant'; $req = $l['mode'] === 'request'; $l['name'] = line_in($in, 'name', 80, true); $l['type'] = enum_in($in, 'type', $types); $l['city'] = enum_in($in, 'city', $cities);
  $l['district'] = bi_in($in, 'district', 60); $l['address'] = line_in($in, 'address', 200, !$admin);
  $l['phone'] = phone_in($in, 'phone', false); $l['email'] = email_in($in, 'email', false);
  $l['web'] = line_in($in, 'web', 200); if ($l['web'] !== '' && !preg_match('#^https?://[^\s"<>]+$#iD', $l['web'])) { fail('invalid_url', 400, array('field' => 'web')); }
  $l['desc'] = bi_in($in, 'desc', 400, true); if (strlen($l['desc']['fr']) < 40) { fail('desc_short', 400, array('field' => 'desc')); }
  $l['long'] = bi_in($in, 'long', 3000);
  $l['amenities'] = array_values(array_intersect($am, is_array($in['amenities'] ?? null) ? $in['amenities'] : array())); if (!$l['amenities'] && !$req) { fail('amenities_required', 400, array('field' => 'amenities')); }
  $l['photos'] = clean_photos($in['photos'] ?? array()); $l['checkin'] = time_in($in, 'checkin', '15:00'); $l['checkout'] = time_in($in, 'checkout', '12:00');
  $l['cancellation'] = enum_in($in, 'cancellation', array('flexible', 'moderate', 'strict'));
  $rooms = array(); $ids = array();
  foreach (array_slice(is_array($in['rooms'] ?? null) ? $in['rooms'] : array(), 0, 40) as $r) {
    if (!is_array($r)) { continue; }
    $id = is_string($r['id'] ?? null) && preg_match('/^[A-Za-z0-9-]{1,24}$/D', $r['id']) && !isset($ids[$r['id']]) ? $r['id'] : new_id('R'); $ids[$id] = 1;
    $rooms[] = array('id' => $id, 'name' => bi_in($r, 'name', 80, true), 'guests' => int_in($r, 'guests', 1, 30), 'count' => int_in($r, 'count', 1, 500), 'price' => int_in($r, 'price', 1, 500000));
  }
  if (!$rooms && !$req) { fail('rooms_required', 400, array('field' => 'rooms')); } $l['rooms'] = $rooms;
  if ($admin) {
    $l['commission'] = ($in['commission'] ?? null) === null || $in['commission'] === '' ? null : num_in($in, 'commission', 0, 50);
    $o = line_in($in, 'owner', 40); if ($o !== '' && !isset(load('partners')[$o])) { fail('not_found', 404); } $l['owner'] = $o;
    $l['status'] = enum_in($in, 'status', array('draft', 'pending', 'published', 'suspended'), $l['status']); $l['sample'] = !empty($in['sample']);
  }
  if (!$old || $old['name'] !== $l['name']) {
    $t = function_exists('iconv') ? (string) @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $l['name']) : $l['name'];
    $base = trim((string) preg_replace('/[^a-z0-9]+/', '-', strtolower($t)), '-') ?: 'etablissement'; $slug = $base; $i = 1;
    $used = array(); foreach (load('listings') as $x) { if ($x['id'] !== $l['id']) { $used[$x['slug']] = 1; } } while (isset($used[$slug])) { $slug = $base . '-' . (++$i); } $l['slug'] = $slug;
  }
  $l['updatedAt'] = gmdate('c'); return $l;
}
function commission_rate(array $l, array $s): float {
  if (isset($l['commission'])) { return $l['commission'] / 100; }
  foreach ($s['cityCommission'] as $c) { if ($c['city'] === $l['city']) { return $c['rate'] / 100; } }
  return $s['commission'] / 100;
}

/* ---------- Transferts : le prix est toujours recalculé ici ---------- */
function clean_transfer(array $in): array {
  $T = seed('transfer'); $ap = enum_in($in, 'airport', array_keys($T['base'])); $veh = null;
  foreach ($T['vehicles'] as $v) { if ($v['id'] === ($in['vehicle'] ?? 'standard')) { $veh = $v; } } if (!$veh) { fail('invalid_value', 400, array('field' => 'vehicle')); }
  $city = line_in($in, 'city', 30, true); $t = array('airport' => $ap, 'city' => $city, 'destLabel' => line_in($in, 'destLabel', 200, true), 'flight' => strtoupper(line_in($in, 'flight', 12)),
    'date' => date_in($in, 'date'), 'time' => time_in($in, 'time', '12:00'), 'adults' => int_in($in, 'adults', 1, 20), 'children' => int_in($in, 'children', 0, 10), 'bags' => int_in($in, 'bags', 0, 30),
    'childSeats' => int_in($in, 'childSeats', 0, 6), 'trip' => enum_in($in, 'trip', array('oneway', 'round')), 'returnDate' => '', 'returnTime' => '', 'vehicle' => $veh['id']);
  if ($t['date'] < morocco_today()) { fail('date_past', 400, array('field' => 'date')); }
  if ($t['trip'] === 'round') { $t['returnDate'] = date_in($in, 'returnDate'); $t['returnTime'] = time_in($in, 'returnTime', '12:00'); if ($t['returnDate'] < $t['date']) { fail('invalid_date_order', 400, array('field' => 'returnDate')); } }
  if ($t['adults'] + $t['children'] > $veh['seats']) { fail('vehicle_capacity', 400, array('field' => 'vehicle')); }
  $base = $T['base'][$ap][$city] ?? null; $t['price'] = null;
  if ($base !== null) {
    $R = $T['rules']; $route = round($base * $veh['factor']); $p = $route; if ($t['trip'] === 'round') { $p += round($route * ($R['roundTripFactor'] - 1)); }
    $h = (int) substr($t['time'], 0, 2); if ($h >= $R['nightStart'] || $h < $R['nightEnd']) { $p += round($route * $R['nightSurcharge']); }
    $t['price'] = (int) ($p + $R['childSeat'] * $t['childSeats']);
  }
  return $t;
}
function clean_guest(array $g): array {
  return array('first' => line_in($g, 'first', 80, true), 'last' => line_in($g, 'last', 80, true), 'email' => email_in($g), 'phone' => phone_in($g), 'country' => line_in($g, 'country', 8), 'notes' => str_in($g, 'notes', 1000));
}
function build_booking(array $in): array {
  $l = load('listings')[line_in($in, 'listingId', 60, true)] ?? null; if (!$l || !listing_live($l)) { fail('listing_unavailable', 409); }
  $ask = ($l['mode'] ?? '') === 'request';
  $room = null; foreach ($l['rooms'] as $r) { if ($r['id'] === ($in['roomId'] ?? '')) { $room = $r; } }
  if (!$room && $ask) { $room = array('id' => '', 'name' => array('fr' => ''), 'guests' => 20, 'count' => 999, 'price' => 0); } if (!$room) { fail('listing_unavailable', 409); }
  $a = date_in($in, 'checkin'); $z = date_in($in, 'checkout'); $n = days_between($a, $z);
  if ($a < morocco_today()) { fail('date_past', 400, array('field' => 'checkin')); } if ($n < 1 || $n > 30) { fail('invalid_date_order', 400, array('field' => 'checkout')); }
  $ad = int_in($in, 'adults', 1, 60); $ch = int_in($in, 'children', 0, 40); $rm = int_in($in, 'rooms', 1, 30);
  if ($ad + $ch > $room['guests'] * $rm) { fail('capacity_exceeded', 409); }
  $tk = taken_rooms()[$l['id']] ?? array();
  for ($d = $a; $d < $z; $d = add_day($d)) { if (in_array($d, $l['blocked'], true) || ($tk[$room['id']][$d] ?? 0) + ($tk['*'][$d] ?? 0) + $rm > $room['count']) { fail('dates_unavailable', 409, array('date' => $d)); } }
  $s = settings(); $lodging = $ask ? 0 : $room['price'] * $rm * $n; $service = (int) round($lodging * $s['serviceRate'] / 100); $tax = $ask ? 0 : (int) round($s['touristTax'] * $ad * $n);
  $tr = empty($in['transfer']) ? null : clean_transfer(sub_in($in, 'transfer'));
  return array('ref' => 'MQ-' . strtoupper(bin2hex(random_bytes(4))), 'receivedAt' => gmdate('c'), 'status' => 'new', 'read' => false, 'note' => '', 'quote' => $ask, 'listingId' => $l['id'], 'estName' => $l['name'], 'partnerId' => $l['owner'], 'city' => $l['city'],
    'roomId' => $room['id'], 'roomName' => $room['name']['fr'], 'checkin' => $a, 'checkout' => $z, 'nights' => $n, 'rooms' => $rm, 'adults' => $ad, 'children' => $ch, 'lodging' => $lodging, 'service' => $service, 'tax' => $tax,
    'total' => $lodging + $service + $tax + ($tr['price'] ?? 0), 'commissionRate' => commission_rate($l, $s), 'cancellation' => $l['cancellation'], 'currency' => 'MAD', 'lang' => ($in['lang'] ?? 'fr') === 'en' ? 'en' : 'fr',
    'transfer' => $tr, 'guest' => clean_guest(sub_in($in, 'guest')), 'owner' => $_SESSION['guest'] ?? '', 'history' => array());
}
/* Ce que voit le voyageur : l'adresse n'est donnée qu'après réservation. */
function guest_booking(array $b): array {
  unset($b['commissionRate'], $b['note'], $b['read'], $b['mailGuest'], $b['mailTeam'], $b['history'], $b['partnerId'], $b['requestId'], $b['estEmail'], $b['mailHost'], $b['held'], $b['pNew']);
  $l = load('listings')[$b['listingId']] ?? null; if ($l) { $b['slug'] = $l['slug']; $b['photo'] = $l['photos'][0] ?? ''; $b['address'] = $l['address']; $b['estPhone'] = $l['phone']; $b['checkinTime'] = $l['checkin']; }
  $b['reviewed'] = false; foreach (load('reviews') as $r) { if ($r['ref'] === $b['ref']) { $b['reviewed'] = true; } }
  return $b;
}
function find_owned_booking(array $in): string {
  $ref = strtoupper(line_in($in, 'ref', 40, true)); $b = load('bookings')[$ref] ?? null; $g = current_user('guest');
  $mine = $b && (($g && (($b['owner'] ?? '') === $g['id'])) || (($in['email'] ?? '') !== '' && hash_equals(strtolower($b['guest']['email'] ?? ''), email_in($in))));
  if (!$mine) { fail('not_found', 404); } return $ref;
}

/* ---------- Partenaires conventionnés ---------- */
function partner_seed(): array { $f = __DIR__ . '/seed/partners.php'; return is_file($f) ? (json_decode(mq_storage_read($f), true) ?: array()) : array(); }
/* Crée le compte (sans mot de passe : lien d'invitation) et, si demandé, sa fiche « tarif sur demande ». */
function add_partner(array $x): ?array {
  $ps = load('partners'); $email = email_in($x); foreach ($ps as $p) { if ($p['email'] === $email) { return null; } }
  $type = $x['type'] ?? 'riad'; if (!in_array($type, array('riad', 'hotel', 'guesthouse', 'villa', 'apartment', 'hostel', 'resort', 'ecolodge', 'other'), true)) { $type = 'other'; }
  $city = $x['city'] ?? 'fes'; $name = line_in($x, 'company', 80, true);
  $p = array('id' => new_id('PA'), 'company' => $name, 'contact' => line_in($x, 'contact', 80), 'phone' => phone_in($x, 'phone', false), 'email' => $email, 'hash' => '', 'type' => $type, 'city' => $city, 'rooms' => null, 'web' => '',
    'google' => preg_match('#^https://[^\s"<>]+$#D', $x['google'] ?? '') ? $x['google'] : '', 'status' => 'approved', 'createdAt' => gmdate('c'));
  $ps[$p['id']] = $p; save('partners', $ps);
  if (!empty($x['listing'])) {
    $types = array('riad' => array('Riad', 'Riad'), 'guesthouse' => array('Maison d’hôtes', 'Guesthouse'), 'hotel' => array('Hôtel', 'Hotel')); $t = $types[$type] ?? array('Hébergement', 'Property');
    $desc = $x['desc'] ?? array('fr' => $t[0] . ' partenaire de MARQIVO. Présentation détaillée, photos et tarifs en cours de préparation avec l’établissement.', 'en' => $t[1] . ' partnering with MARQIVO. Full description, photos and rates are being prepared with the property.');
    $l = clean_listing(array('name' => $name, 'type' => $type, 'city' => $city, 'mode' => 'request', 'district' => $x['district'] ?? array(), 'address' => $x['address'] ?? '', 'phone' => $p['phone'], 'email' => $email, 'web' => '', 'desc' => $desc, 'amenities' => $x['amenities'] ?? array(),
      'photos' => array(), 'cancellation' => 'moderate', 'rooms' => array(), 'owner' => $p['id'], 'status' => 'published'), null, true);
    $ls = load('listings'); $ls[$l['id']] = $l; save('listings', $ls);
  }
  return $p;
}
