<?php
/* MARQIVO — API unique : /api/index.php?r=<action>. Lecture en GET, écriture en POST + jeton CSRF. */
declare(strict_types=1);
ob_start();
require __DIR__ . '/core.php';
require __DIR__ . '/domain.php';
require __DIR__ . '/mail.php';
require __DIR__ . '/activities.php';
require __DIR__ . '/agent.php';

function session_info(): array {
  $g = current_user('guest'); $p = current_user('partner');
  return array('csrf' => $_SESSION['csrf'], 'guest' => $g ? public_user($g) : null, 'partner' => $p ? public_user($p) : null, 'admin' => !empty($_SESSION['admin']));
}
function public_settings(): array { $s = settings(); return array('ai' => ai_on(), 'serviceRate' => $s['serviceRate'], 'touristTax' => $s['touristTax'], 'rates' => $s['rates'], 'banner' => $s['banner'], 'hero' => $s['hero'], 'heroSub' => $s['heroSub'], 'heroImage' => $s['heroImage'], 'contact' => $s['contact'], 'announcements' => array_values(array_filter($s['announcements'], function ($a) { return !empty($a['on']); }))); }
function my_messages(string $id): array { return array_values(array_filter(load('messages'), function ($m) use ($id) { return ($m['fromId'] ?? '') === $id; })); }
function sorted(array $l, string $k): array { $l = array_values($l); usort($l, function ($a, $b) use ($k) { return strcmp((string) ($b[$k] ?? ''), (string) ($a[$k] ?? '')); }); return $l; }
function log_in(string $kind, string $id): void { session_regenerate_id(true); $_SESSION[$kind] = $id; $_SESSION['csrf'] = bin2hex(random_bytes(24)); if ($kind === 'admin') { $_SESSION['admin_until'] = time() + 7200; } }
function user_col(string $kind): string { return $kind === 'guest' ? 'guests' : 'partners'; }
function email_taken(string $kind, string $email, string $except = ''): bool { foreach (load(user_col($kind)) as $u) { if ($u['email'] === $email && $u['id'] !== $except) { return true; } } return false; }
function make_token(string $kind, string $id, int $ttl): string { $all = load(user_col($kind)); $t = bin2hex(random_bytes(20)); $all[$id]['reset'] = array('h' => hash('sha256', $t), 'until' => time() + $ttl); save(user_col($kind), $all); return $t; }
function token_url(string $kind, string $t): string { return site_url() . '#/activation/' . $kind . '/' . $t; }
function add_message(string $role, string $id, string $name, string $email, array $in): array {
  $m = array('id' => new_id('M'), 'fromRole' => $role, 'fromId' => $id, 'fromName' => $name, 'fromEmail' => $email, 'subject' => line_in($in, 'subject', 120, true), 'body' => str_in($in, 'body', 4000, true), 'createdAt' => gmdate('c'), 'status' => 'new', 'replies' => array());
  $all = load('messages'); $all[$m['id']] = $m; save('messages', $all); return $m;
}
function reply_message(array $in, string $by, string $owner): array {
  $all = load('messages'); $id = line_in($in, 'id', 40, true); $m = $all[$id] ?? null; if (!$m || ($owner !== '' && $m['fromId'] !== $owner)) { fail('not_found', 404); }
  if (!empty($in['toggle'])) { $m['status'] = $m['status'] === 'closed' ? 'open' : 'closed'; }
  else { $m['replies'][] = array('by' => $by, 'body' => str_in($in, 'body', 4000, true), 'at' => gmdate('c')); $m['status'] = $by === 'admin' ? 'open' : 'new'; }
  $all[$id] = $m; save('messages', $all); return $m;
}
function set_booking(string $ref, callable $fn): array { $all = load('bookings'); if (!isset($all[$ref])) { fail('not_found', 404); } $all[$ref] = $fn($all[$ref]); $all[$ref]['updatedAt'] = gmdate('c'); save('bookings', $all); return $all[$ref]; }

/* ---------- Lecture ---------- */
$GET = array(
  'boot' => function () { return array('settings' => public_settings(), 'listings' => public_listings(), 'trips' => array_values(array_filter(load('trips'), function ($t) { return !empty($t['published']); })), 'activities' => public_activities(), 'session' => session_info()); },
  'me' => function () {
    $g = need_user('guest'); $f = function ($x) use ($g) { return ($x['owner'] ?? '') === $g['id']; };
    return array('bookings' => sorted(array_map('guest_booking', array_filter(load('bookings'), $f)), 'receivedAt'), 'transfers' => sorted(array_filter(load('transfers'), $f), 'createdAt'), 'messages' => sorted(my_messages($g['id']), 'createdAt'));
  },
  'host' => function () {
    $p = need_user('partner'); $mine = array_filter(load('listings'), function ($l) use ($p) { return $l['owner'] === $p['id']; });
    foreach ($mine as &$l) { $l['live'] = listing_live($l); } unset($l); $s = settings();
    $b = array_map(function ($b) { unset($b['note'], $b['requestId'], $b['mailGuest'], $b['mailTeam'], $b['mailHost'], $b['held']); return $b; }, array_filter(load('bookings'), function ($b) use ($p) { return ($b['partnerId'] ?? '') === $p['id'] && empty($b['held']); }));
    return array('partner' => public_user($p), 'listings' => sorted($mine, 'createdAt'), 'bookings' => sorted($b, 'receivedAt'), 'messages' => sorted(my_messages($p['id']), 'createdAt'), 'commission' => $s['commission']);
  },
  'admin' => function () {
    need_admin(); $ai = ai_config(); $ai['hasKey'] = $ai['key'] !== ''; unset($ai['key']); $ai['used'] = ai_used(); $c = mail_config(); $c['hasPass'] = $c['pass'] !== ''; unset($c['pass']);
    $u = function (string $col) { $o = array(); foreach (load($col) as $x) { $x2 = public_user($x); $x2['active'] = !empty($x['hash']); $o[] = $x2; } return sorted($o, 'createdAt'); };
    $ls = load('listings'); foreach ($ls as &$l) { $l['live'] = listing_live($l); } unset($l);
    return array('settings' => settings(), 'listings' => sorted($ls, 'createdAt'), 'partners' => $u('partners'), 'guests' => $u('guests'), 'bookings' => sorted(load('bookings'), 'receivedAt'), 'transfers' => sorted(load('transfers'), 'createdAt'),
      'messages' => sorted(load('messages'), 'createdAt'), 'reviews' => sorted(load('reviews'), 'at'), 'trips' => array_values(load('trips')), 'registrations' => sorted(load('registrations'), 'createdAt'), 'activities' => array_values(load('activities')), 'activityRequests' => sorted(load('activity-requests'), 'createdAt'), 'ai' => $ai, 'mail' => $c, 'adminEmail' => load('admin')['email'] ?? '', 'meta' => load('meta'), 'php' => PHP_VERSION);
  },
  'state' => function () { return array('needsSetup' => empty(load('admin')['hash']), 'session' => session_info()); },
);

/* ---------- Écriture ---------- */
$POST = array(
  'booking' => function (array $in) {
    rate('booking', 30); $rid = line_in($in, 'requestId', 80, true); $all = load('bookings');
    foreach ($all as $x) { if (($x['requestId'] ?? '') === $rid) { return array('booking' => guest_booking($x)); } }
    if (($in['terms'] ?? false) !== true) { fail('consent_required', 400, array('field' => 'terms')); }
    $b = build_booking($in); $b['requestId'] = $rid; $b['held'] = settings()['relay'] === 'review' && $b['partnerId'] !== ''; $b['pNew'] = true; $all[$b['ref']] = $b; save('bookings', $all); $pub = guest_booking($b);
    unlock(); $en = $b['lang'] === 'en'; $rows = booking_rows($b, $en);
    $g = send_mail($b['guest']['email'], 'MARQIVO — ' . ($en ? 'booking request ' : 'demande de réservation ') . $b['ref'], mail_page($en ? 'We have your request' : 'Votre demande est enregistrée',
      $en ? 'Hello ' . $b['guest']['first'] . ', ' . ($b['held'] ? 'we have received your booking request and are checking it with the property.' : 'your booking request has been sent to the property.') . ' We will email you as soon as it is confirmed.' : 'Bonjour ' . $b['guest']['first'] . ', ' . ($b['held'] ? 'nous avons bien reçu votre demande et la vérifions avec l’établissement.' : 'votre demande de réservation a été transmise à l’établissement.') . ' Nous vous écrivons dès qu’elle est confirmée.', $rows, $en ? 'Payment is made directly at the property.' : 'Le paiement se règle directement auprès de l’établissement.', array($en ? 'Track my booking' : 'Suivre ma réservation', site_url() . '#/suivi')));
    $adm = $rows + array('Client' => $b['guest']['first'] . ' ' . $b['guest']['last'], 'E-mail' => $b['guest']['email'], 'Téléphone' => $b['guest']['phone'], 'Demande' => $b['guest']['notes']);
    $t = notify_team('Nouvelle réservation — ' . $b['estName'], mail_page($b['held'] ? 'Nouvelle demande à transmettre à l’établissement' : 'Nouvelle demande de réservation', $b['estName'], $adm, '', array('Ouvrir l’administration', site_url() . '#/admin/reservations')), $b['guest']['email']);
    $h = $b['held'] ? null : tell_partner($b, 'Nouvelle demande de réservation');
    lock(); set_booking($b['ref'], function ($x) use ($g, $t, $h) { if ($h) { $x['mailHost'] = $h['ok'] ? gmdate('c') : 'err:' . $h['error']; } $x['mailGuest'] = $g['ok'] ? gmdate('c') : 'err:' . $g['error']; $x['mailTeam'] = $t['ok'] ? gmdate('c') : 'err:' . $t['error']; return $x; });
    return array('booking' => $pub, 'mailed' => $g['ok']);
  },
  'booking-find' => function (array $in) { rate('find', 20); return array('booking' => guest_booking(load('bookings')[find_owned_booking($in)])); },
  'booking-cancel' => function (array $in) {
    $ref = find_owned_booking($in); if ((load('bookings')[$ref]['checkin'] ?? '') <= morocco_today()) { fail('too_late', 409); }
    $b = set_booking($ref, function ($x) { $x['status'] = 'cancelled'; $x['cancelledBy'] = 'guest'; $x['read'] = false; $x['pNew'] = true; return $x; }); $pub = guest_booking($b); unlock(); if (empty($b['held'])) { tell_partner($b, 'Réservation annulée par le voyageur'); }
    notify_team('Annulation — ' . $ref, mail_page('Réservation annulée par le voyageur', $b['estName'], booking_rows($b, false))); return array('booking' => $pub);
  },
  'review' => function (array $in) {
    rate('review', 10); $ref = find_owned_booking($in); $b = load('bookings')[$ref]; if ($b['status'] !== 'confirmed' || $b['checkout'] > morocco_today()) { fail('review_not_allowed', 409); }
    $all = load('reviews'); foreach ($all as $r) { if ($r['ref'] === $ref) { fail('already_reviewed', 409); } }
    $r = array('id' => new_id('AV'), 'ref' => $ref, 'listingId' => $b['listingId'], 'estName' => $b['estName'], 'name' => $b['guest']['first'], 'rating' => int_in($in, 'rating', 1, 5), 'text' => str_in($in, 'text', 1500, true), 'status' => 'pending', 'at' => gmdate('c'));
    $all[$r['id']] = $r; save('reviews', $all); return array();
  },
  'transfer' => function (array $in) {
    rate('transfer', 30); $t = clean_transfer($in) + array('ref' => 'TR-' . strtoupper(bin2hex(random_bytes(4))), 'status' => 'new', 'createdAt' => gmdate('c'), 'owner' => $_SESSION['guest'] ?? '', 'guest' => clean_guest(sub_in($in, 'guest')));
    $all = load('transfers'); $all[$t['ref']] = $t; save('transfers', $all); unlock();
    $rows = array('Référence' => $t['ref'], 'Trajet' => $t['airport'] . ' → ' . $t['destLabel'], 'Date' => $t['date'] . ' ' . $t['time'], 'Vol' => $t['flight'], 'Passagers' => $t['adults'] + $t['children'], 'Véhicule' => $t['vehicle'], 'Estimation' => $t['price'] === null ? 'sur devis' : mad($t['price']));
    send_mail($t['guest']['email'], 'MARQIVO — transfert ' . $t['ref'], mail_page('Votre demande de transfert / Your transfer request', 'Notre équipe confirme la prise en charge avant votre départ. Our team will confirm the pickup before you travel.', $rows));
    notify_team('Nouveau transfert — ' . $t['ref'], mail_page('Nouvelle demande de transfert', $t['guest']['first'] . ' ' . $t['guest']['last'] . ' · ' . $t['guest']['phone'], $rows), $t['guest']['email']); return array('transfer' => $t);
  },
  'trip-register' => function (array $in) {
    rate('registration', 20); $t = load('trips')[line_in($in, 'tripId', 80, true)] ?? null; if (!$t || !$t['published']) { fail('trip_unavailable', 409); }
    if (($in['consent'] ?? false) !== true) { fail('consent_required', 400, array('field' => 'consent')); }
    $all = load('registrations'); $rid = line_in($in, 'requestId', 80, true); foreach ($all as $r) { if (($r['requestId'] ?? '') === $rid) { return array('ref' => $r['id']); } }
    $n = int_in($in, 'persons', 1, 50); if ($t['capacity'] !== null && $n > $t['capacity']) { fail('capacity_exceeded', 409); }
    $r = array('id' => 'V-' . strtoupper(bin2hex(random_bytes(5))), 'tripId' => $t['id'], 'tripTitle' => $t['title'], 'kind' => empty($t['sample']) ? 'booking' : 'info', 'name' => line_in($in, 'name', 160, true), 'email' => email_in($in), 'phone' => phone_in($in), 'persons' => $n, 'message' => str_in($in, 'message', 2000), 'status' => 'received', 'createdAt' => gmdate('c'), 'consentAt' => gmdate('c'), 'requestId' => $rid);
    $all[$r['id']] = $r; save('registrations', $all); unlock();
    notify_team('Inscription voyage — ' . $r['name'], mail_page('Nouvelle inscription', $t['title'], array('Référence' => $r['id'], 'Nom' => $r['name'], 'E-mail' => $r['email'], 'Téléphone' => $r['phone'], 'Personnes' => $n, 'Message' => $r['message'])), $r['email']); return array('ref' => $r['id']);
  },
  'activity-request' => function (array $in) { return request_activity($in); },
  'agent' => function (array $in) { return ai_chat($in); },
  'contact' => function (array $in) {
    rate('contact', 10); $g = current_user('guest'); $p = current_user('partner'); $u = $g ?: $p;
    $m = add_message($g ? 'guest' : ($p ? 'partner' : 'visitor'), $u['id'] ?? '', line_in($in, 'name', 120, true), email_in($in), $in); unlock();
    notify_team('Message — ' . $m['subject'], mail_page($m['subject'], $m['body'], array('De' => $m['fromName'], 'E-mail' => $m['fromEmail'])), $m['fromEmail']); return array();
  },

  /* Comptes */
  'signup' => function (array $in) {
    rate('signup', 10); $kind = enum_in($in, 'kind', array('guest', 'partner')); $email = email_in($in); if (email_taken($kind, $email)) { fail('email_used', 409, array('field' => 'email')); }
    if (($in['terms'] ?? false) !== true) { fail('consent_required', 400, array('field' => 'terms')); }
    $u = array('id' => new_id($kind === 'guest' ? 'GU' : 'PA'), 'email' => $email, 'hash' => password_hash(pass_in($in), PASSWORD_DEFAULT), 'status' => 'pending', 'createdAt' => gmdate('c'));
    if ($kind === 'guest') { $u += array('first' => line_in($in, 'first', 80, true), 'last' => line_in($in, 'last', 80, true), 'country' => line_in($in, 'country', 8), 'phone' => phone_in($in, 'phone', false)); }
    else { $u += array('company' => line_in($in, 'company', 80, true), 'contact' => line_in($in, 'contact', 80, true), 'phone' => phone_in($in), 'type' => line_in($in, 'type', 20), 'city' => line_in($in, 'city', 20), 'rooms' => (int) ($in['rooms'] ?? 0) ?: null, 'web' => line_in($in, 'web', 200), 'google' => ''); }
    $all = load(user_col($kind)); $all[$u['id']] = $u; save(user_col($kind), $all); log_in($kind, $u['id']); unlock();
    if ($kind === 'partner') { notify_team('Nouveau partenaire à valider — ' . $u['company'], mail_page('Inscription partenaire', $u['company'], array('Contact' => $u['contact'], 'E-mail' => $email, 'Téléphone' => $u['phone']), '', array('Valider', site_url() . '#/admin/partenaires')), $email); }
    return array('session' => session_info());
  },
  'login' => function (array $in) {
    rate('login', 20); $kind = enum_in($in, 'kind', array('guest', 'partner', 'admin')); $email = email_in($in); $pw = is_string($in['password'] ?? null) ? $in['password'] : ''; $u = null;
    if ($kind === 'admin') { $a = load('admin'); if (empty($a['hash'])) { fail('admin_setup_required', 409); } if (empty($a['email']) || strtolower($a['email']) === $email) { $u = array('id' => '1', 'hash' => $a['hash'], 'status' => 'approved'); } }
    else { foreach (load(user_col($kind)) as $x) { if ($x['email'] === $email) { $u = $x; } } }
    $ok = password_verify($pw, !empty($u['hash']) ? $u['hash'] : '$2y$10$usesomesillystringfore7hnbRJHxXVLeakoG8K30oukPsA.ztMG'); if (!$u || empty($u['hash']) || !$ok) { fail('invalid_credentials', 401); }
    if (in_array($u['status'], array('blocked', 'rejected'), true)) { fail('account_blocked', 403); } log_in($kind, $u['id']); return array('session' => session_info());
  },
  'logout' => function (array $in) { unset($_SESSION[enum_in($in, 'kind', array('guest', 'partner', 'admin'))]); return array('session' => session_info()); },
  'forgot' => function (array $in) {
    rate('forgot', 6); $kind = enum_in($in, 'kind', array('guest', 'partner')); $email = email_in($in); $hit = null; foreach (load(user_col($kind)) as $u) { if ($u['email'] === $email) { $hit = $u; } }
    if ($hit) { $t = make_token($kind, $hit['id'], 3600); unlock(); send_mail($email, 'MARQIVO — mot de passe / password', mail_page('Choisir un nouveau mot de passe', "Ce lien est valable une heure. Si vous n’êtes pas à l’origine de cette demande, ignorez ce message.\nThis link is valid for one hour. If you did not request it, ignore this email.", array(), '', array('Nouveau mot de passe / New password', token_url($kind, $t)))); } return array();
  },
  'activate' => function (array $in) {
    rate('activate', 20); $kind = enum_in($in, 'kind', array('guest', 'partner')); $h = hash('sha256', line_in($in, 'token', 80, true)); $all = load(user_col($kind)); $pw = pass_in($in);
    foreach ($all as $id => $u) { if (!empty($u['reset']) && hash_equals($u['reset']['h'], $h) && $u['reset']['until'] > time()) { $all[$id]['hash'] = password_hash($pw, PASSWORD_DEFAULT); unset($all[$id]['reset']); save(user_col($kind), $all); log_in($kind, $id); return array('session' => session_info()); } } fail('invalid_token', 410);
  },
  'profile' => function (array $in) {
    $kind = enum_in($in, 'kind', array('guest', 'partner')); $u = need_user($kind); $email = email_in($in); if (email_taken($kind, $email, $u['id'])) { fail('email_used', 409, array('field' => 'email')); }
    if ($email !== $u['email'] || !empty($in['password'])) { if (!password_verify((string) ($in['current'] ?? ''), $u['hash'])) { fail('wrong_password', 403, array('field' => 'current')); } }
    $u['email'] = $email; if (!empty($in['password'])) { $u['hash'] = password_hash(pass_in($in), PASSWORD_DEFAULT); }
    if ($kind === 'guest') { $u['first'] = line_in($in, 'first', 80, true); $u['last'] = line_in($in, 'last', 80, true); $u['country'] = line_in($in, 'country', 8); $u['phone'] = phone_in($in, 'phone', false); }
    else { $u['company'] = line_in($in, 'company', 80, true); $u['contact'] = line_in($in, 'contact', 80); $u['phone'] = phone_in($in); $u['city'] = line_in($in, 'city', 20); }
    $all = load(user_col($kind)); $all[$u['id']] = $u; save(user_col($kind), $all); return array('session' => session_info());
  },
  'message-reply' => function (array $in) { $k = enum_in($in, 'kind', array('guest', 'partner')); $u = need_user($k); return array('message' => reply_message($in, $k, $u['id'])); },
  'upload' => function (array $in) { if (empty($_SESSION['admin'])) { need_user('partner'); rate('upload', 80); } $img = $in['image'] ?? ''; return array('photo' => store_image(is_string($img) ? $img : '')); },

  /* Partenaire */
  'host-listing' => function (array $in) {
    $p = need_user('partner'); $all = load('listings'); $id = line_in($in, 'id', 40); $old = null; if ($id !== '') { $old = $all[$id] ?? null; if (!$old || $old['owner'] !== $p['id']) { fail('not_found', 404); } }
    if (!$old && count(array_filter($all, function ($l) use ($p) { return $l['owner'] === $p['id']; })) >= 50) { fail('limit', 409); }
    $l = clean_listing($in, $old, false); $l['owner'] = $p['id'];
    if (!empty($in['publish']) && $l['status'] !== 'suspended') { $l['status'] = $p['status'] === 'approved' ? 'published' : 'pending'; } $all[$l['id']] = $l; save('listings', $all); return array('listing' => $l);
  },
  'host-status' => function (array $in) {
    $p = need_user('partner'); $all = load('listings'); $id = line_in($in, 'id', 40, true); $l = $all[$id] ?? null; if (!$l || $l['owner'] !== $p['id']) { fail('not_found', 404); } if ($l['status'] === 'suspended') { fail('listing_suspended', 403); }
    if (!empty($in['publish'])) { if (!listing_complete($l)) { fail('listing_incomplete', 409); } $l['status'] = $p['status'] === 'approved' ? 'published' : 'pending'; } else { $l['status'] = 'draft'; } $all[$id] = $l; save('listings', $all); return array('listing' => $l);
  },
  'calendar' => function (array $in) {
    $all = load('listings'); $id = line_in($in, 'id', 40, true); $l = $all[$id] ?? null; if (!$l) { fail('not_found', 404); } if (empty($_SESSION['admin'])) { $p = need_user('partner'); if ($l['owner'] !== $p['id']) { fail('not_found', 404); } }
    $d = array(); foreach (array_slice(is_array($in['blocked'] ?? null) ? $in['blocked'] : array(), 0, 800) as $x) { if (is_date($x) && $x >= morocco_today()) { $d[$x] = 1; } } ksort($d); $l['blocked'] = array_keys($d); $all[$id] = $l; save('listings', $all); return array('blocked' => $l['blocked']);
  },
  'host-booking' => function (array $in) {
    $p = need_user('partner'); $ref = line_in($in, 'ref', 40, true); $x = load('bookings')[$ref] ?? array(); if (($x['partnerId'] ?? '') !== $p['id'] || !empty($x['held'])) { fail('not_found', 404); } $st = enum_in($in, 'status', array('confirmed', 'cancelled'));
    if ($st === 'confirmed' && load('bookings')[$ref]['status'] === 'cancelled') { fail('invalid_status', 409); }
    $b = set_booking($ref, function ($x) use ($st) { $x['status'] = $st; $x['read'] = false; $x['pNew'] = false; return $x; }); unlock(); mail_status($b);
    notify_team(($st === 'confirmed' ? 'Confirmée' : 'Refusée') . ' par l’établissement — ' . $ref, mail_page($st === 'confirmed' ? 'L’établissement a confirmé' : 'L’établissement a refusé', $b['estName'], booking_rows($b, false), '', array('Ouvrir l’administration', site_url() . '#/admin/reservations'))); return array();
  },
  'host-seen' => function (array $in) { $p = need_user('partner'); $all = load('bookings'); foreach ($all as &$b) { if (($b['partnerId'] ?? '') === $p['id'] && empty($b['held'])) { $b['pNew'] = false; } } unset($b); save('bookings', $all); return array(); },
  'host-message' => function (array $in) { $p = need_user('partner'); rate('contact', 10); add_message('partner', $p['id'], $p['company'], $p['email'], $in); return array(); },

  /* Administration */
  'admin-setup' => function (array $in) { rate('setup', 10); if (!empty(load('admin')['hash'])) { fail('already_configured', 409); } save('admin', array('email' => email_in($in), 'hash' => password_hash(pass_in($in), PASSWORD_DEFAULT), 'created' => gmdate('c'))); log_in('admin', '1'); return array('session' => session_info()); },
  'admin-password' => function (array $in) { need_admin(); $a = load('admin'); if (!password_verify((string) ($in['current'] ?? ''), $a['hash'])) { fail('wrong_password', 403, array('field' => 'current')); } $a['email'] = email_in($in); if (!empty($in['password'])) { $a['hash'] = password_hash(pass_in($in), PASSWORD_DEFAULT); } save('admin', $a); return array(); },
  'admin-listing' => function (array $in) { need_admin(); $all = load('listings'); $id = line_in($in, 'id', 40); $old = $id === '' ? null : ($all[$id] ?? null); if ($id !== '' && !$old) { fail('not_found', 404); } $l = clean_listing($in, $old, true); $all[$l['id']] = $l; save('listings', $all); return array('listing' => $l); },
  'admin-listing-status' => function (array $in) {
    need_admin(); $all = load('listings'); $st = enum_in($in, 'status', array('draft', 'pending', 'published', 'suspended', 'delete')); $n = 0;
    foreach ($all as $id => $l) { if (($in['id'] ?? '') === $id || (!empty($in['samples']) && !empty($l['sample']))) { $n++; if ($st === 'delete') { unset($all[$id]); } else { if ($st === 'published' && !listing_complete($l)) { fail('listing_incomplete', 409); } $all[$id]['status'] = $st; } } }
    if (!$n) { fail('not_found', 404); } save('listings', $all); return array('count' => $n);
  },
  'admin-user' => function (array $in) {
    need_admin(); $kind = enum_in($in, 'kind', array('guest', 'partner')); $all = load(user_col($kind)); $id = line_in($in, 'id', 40, true); if (!isset($all[$id])) { fail('not_found', 404); } $st = enum_in($in, 'status', array('pending', 'approved', 'rejected', 'blocked', 'delete'));
    if ($st === 'delete') { if ($kind === 'partner') { foreach (load('listings') as $l) { if ($l['owner'] === $id) { fail('has_listings', 409); } } } unset($all[$id]); } else { $all[$id]['status'] = $st; } save(user_col($kind), $all); return array();
  },
  'admin-partner' => function (array $in) {
    need_admin(); $rows = is_array($in['partners'] ?? null) ? array_slice($in['partners'], 0, 300) : array(); if (!$rows) { fail('required'); } $n = 0; $skip = array();
    foreach ($rows as $i => $r) { if (!is_array($r)) { continue; } try { if (add_partner($r)) { $n++; } else { $skip[] = array('row' => $i + 1, 'name' => (string) ($r['company'] ?? ''), 'why' => 'email_used'); } } catch (ApiStop $e) { $skip[] = array('row' => $i + 1, 'name' => (string) ($r['company'] ?? ''), 'why' => $e->getMessage()); } } return array('added' => $n, 'skipped' => $skip);
  },
  'admin-invite' => function (array $in) {
    need_admin(); $id = line_in($in, 'id', 40, true); $p = load('partners')[$id] ?? null; if (!$p) { fail('not_found', 404); } $url = token_url('partner', make_token('partner', $id, 14 * 86400)); $sent = null; unlock();
    if (!empty($in['email'])) { $r = send_mail($p['email'], 'MARQIVO — votre accès partenaire', mail_page('Bienvenue chez MARQIVO', "Bonjour,\n\nL’espace partenaire de « " . $p['company'] . " » est prêt. Choisissez votre mot de passe, puis complétez vos photos, vos chambres et vos tarifs.", array('Identifiant' => $p['email']), 'Ce lien est personnel et valable 14 jours.', array('Activer mon accès', $url))); $sent = $r['ok'] ? true : ($r['error'] ?? 'error'); } return array('url' => $url, 'sent' => $sent);
  },
  'admin-booking' => function (array $in) {
    need_admin(); $ref = line_in($in, 'ref', 40, true); if (!empty($in['delete'])) { $all = load('bookings'); if (!isset($all[$ref])) { fail('not_found', 404); } unset($all[$ref]); save('bookings', $all); return array(); } $before = load('bookings')[$ref]['status'] ?? ''; $held = !empty(load('bookings')[$ref]['held']); $go = !empty($in['forward']) || ($in['status'] ?? '') === 'confirmed';
    $b = set_booking($ref, function ($x) use ($in, $go) {
      if ($go) { $x['held'] = false; } if ($go || isset($in['status'])) { $x['pNew'] = true; }
      if (isset($in['status'])) { $x['status'] = enum_in($in, 'status', array('new', 'confirmed', 'cancelled')); } if (isset($in['read'])) { $x['read'] = (bool) $in['read']; } if (isset($in['note'])) { $x['note'] = str_in($in, 'note', 1000); }
      if (isset($in['lodging']) && !empty($x['quote'])) { $s = settings(); $x['lodging'] = int_in($in, 'lodging', 0, 5000000); $x['service'] = (int) round($x['lodging'] * $s['serviceRate'] / 100); $x['tax'] = (int) round($s['touristTax'] * $x['adults'] * $x['nights']); $x['total'] = $x['lodging'] + $x['service'] + $x['tax'] + (int) ($x['transfer']['price'] ?? 0); $x['quote'] = $x['lodging'] === 0; } return $x; });
    unlock(); $chg = isset($in['status']) && $before !== $b['status']; if ($chg) { mail_status($b); } $h = null;
    if ($chg && $b['status'] === 'confirmed') { $h = tell_partner($b, 'Réservation confirmée par MARQIVO'); } elseif ($chg && $b['status'] === 'cancelled' && !$held) { $h = tell_partner($b, 'Réservation annulée par MARQIVO'); } elseif ($held && !empty($in['forward'])) { $h = tell_partner($b, 'Nouvelle demande de réservation'); }
    if ($h) { lock(); $b = set_booking($ref, function ($x) use ($h) { $x['mailHost'] = $h['ok'] ? gmdate('c') : 'err:' . $h['error']; return $x; }); unlock(); } return array('booking' => $b);
  },
  'admin-transfer' => function (array $in) { need_admin(); $all = load('transfers'); $ref = line_in($in, 'ref', 40, true); if (!isset($all[$ref])) { fail('not_found', 404); } $all[$ref]['status'] = enum_in($in, 'status', array('new', 'confirmed', 'cancelled')); save('transfers', $all); return array(); },
  'admin-review' => function (array $in) { need_admin(); $all = load('reviews'); $id = line_in($in, 'id', 40, true); if (!isset($all[$id])) { fail('not_found', 404); } $all[$id]['status'] = enum_in($in, 'status', array('approved', 'rejected', 'pending')); save('reviews', $all); return array(); },
  'admin-reply' => function (array $in) { need_admin(); $m = reply_message($in, 'admin', ''); unlock(); if (empty($in['toggle'])) { $last = end($m['replies']); send_mail($m['fromEmail'], 'MARQIVO — ' . $m['subject'], mail_page($m['subject'], $last['body']), (string) mail_config()['notify']); } return array('message' => $m); },
  'admin-trip' => function (array $in) {
    need_admin(); $all = load('trips'); $id = line_in($in, 'id', 80); $old = $id === '' ? null : ($all[$id] ?? null); if ($id !== '' && !$old) { fail('not_found', 404); } if ($old && (int) ($in['revision'] ?? 0) !== (int) $old['revision']) { fail('edit_conflict', 409); }
    if (!empty($in['delete'])) { unset($all[$id]); save('trips', $all); return array(); } if ($id === '') { $id = 'trip-' . bin2hex(random_bytes(6)); }
    $t = array('id' => $id, 'revision' => (int) ($old['revision'] ?? 0) + 1); foreach (array('title' => 180, 'description' => 600, 'content' => 12000, 'titleEn' => 180, 'descriptionEn' => 600, 'contentEn' => 12000) as $k => $n) { $t[$k] = str_in($in, $k, $n, in_array($k, array('title', 'description', 'content'), true)); }
    $t['format'] = enum_in($in, 'format', array('excursion', 'voyage')); $t['start'] = date_in($in, 'start', false); $t['end'] = date_in($in, 'end', false); if ($t['start'] && $t['end'] && $t['end'] < $t['start']) { fail('invalid_date_order', 400, array('field' => 'end')); }
    foreach (array('price' => 1000000, 'capacity' => 10000) as $k => $mx) { $t[$k] = ($in[$k] ?? '') === '' || $in[$k] === null ? null : int_in($in, $k, 0, $mx); } foreach (array('featured', 'published', 'sample') as $k) { $t[$k] = !empty($in[$k]); }
    $t['images'] = clean_photos($in['images'] ?? array(), 8); if ($t['published'] && !$t['images']) { fail('image_required', 400, array('field' => 'images')); } if ($t['featured']) { foreach ($all as &$o) { $o['featured'] = false; } unset($o); } $all[$id] = $t; save('trips', $all); return array('trip' => $t);
  },
  'admin-registration' => function (array $in) {
    need_admin(); $all = load('registrations'); $id = line_in($in, 'id', 80, true); if (!isset($all[$id])) { fail('not_found', 404); } $st = enum_in($in, 'status', array('received', 'confirmed', 'cancelled'));
    if ($st === 'confirmed') { $cap = load('trips')[$all[$id]['tripId']]['capacity'] ?? null; if ($cap !== null) { $used = $all[$id]['persons']; foreach ($all as $x) { if ($x['tripId'] === $all[$id]['tripId'] && $x['status'] === 'confirmed' && $x['id'] !== $id) { $used += $x['persons']; } } if ($used > $cap) { fail('capacity_exceeded', 409); } } } $all[$id]['status'] = $st; save('registrations', $all); return array();
  },
  'admin-activity' => function (array $in) { need_admin(); return save_activity($in); },
  'admin-activity-request' => function (array $in) { need_admin(); return set_activity_request($in); },
  'admin-ai' => function (array $in) {
    need_admin(); $c = ai_config(); $c['enabled'] = !empty($in['enabled']); $c['model'] = enum_in($in, 'model', AI_MODELS); $c['daily'] = int_in($in, 'daily', 1, 10000); if (!empty($in['forget'])) { $c['key'] = ''; }
    $k = line_in($in, 'key', 300); if ($k !== '') { if (!preg_match('/^sk-ant-[A-Za-z0-9_-]{10,}$/D', $k)) { fail('ai_key_format', 400, array('field' => 'key')); } $c['key'] = $k; } save('ai', $c); $t = null;
    if (!empty($in['test'])) { if ($c['key'] === '') { fail('required', 400, array('field' => 'key')); } unlock(); @set_time_limit(110); $r = ai_ask(array(array('role' => 'user', 'content' => 'Deux jours à Fès, pour deux personnes.')), 'fr', $c); $t = isset($r['plan']) ? array('ok' => true, 'reply' => $r['plan']['reply'], 'days' => count($r['plan']['days'])) : array('ok' => false, 'error' => $r['error']); } return array('test' => $t);
  },
  'admin-settings' => function (array $in) {
    need_admin(); $s = settings(); if (isset($in['relay'])) { $s['relay'] = enum_in($in, 'relay', array('direct', 'review')); }
    if (isset($in['fees'])) { $f = sub_in($in, 'fees'); $s['serviceRate'] = num_in($f, 'serviceRate', 0, 30); $s['touristTax'] = num_in($f, 'touristTax', 0, 200); $s['commission'] = num_in($f, 'commission', 0, 50); $s['costRate'] = num_in($f, 'costRate', 0, 80);
      $cc = array(); foreach (sub_in($f, 'cityCommission') as $c) { if (is_array($c)) { $cc[] = array('city' => line_in($c, 'city', 20, true), 'rate' => num_in($c, 'rate', 0, 50)); } } $s['cityCommission'] = $cc; $r = sub_in($f, 'rates'); foreach (array('EUR', 'USD', 'GBP') as $k) { $s['rates'][$k] = num_in($r, $k, 0.01, 1000); } }
    if (isset($in['content'])) { $c = sub_in($in, 'content'); $s['banner'] = bi_in($c, 'banner', 220); $s['hero'] = bi_in($c, 'hero', 90); $s['heroSub'] = bi_in($c, 'heroSub', 200); $k = sub_in($c, 'contact'); foreach ($s['contact'] as $n => $v) { $s['contact'][$n] = line_in($k, $n, 200); if (!in_array($n, array('email', 'phone', 'address'), true) && $s['contact'][$n] !== '' && strpos($s['contact'][$n], 'https://') !== 0) { fail('invalid_url', 400, array('field' => $n)); } }
      $h = sub_in($c, 'heroImage'); $s['heroImage'] = array('image' => clean_photos(array($h['image'] ?? ''))[0] ?? '', 'captionFr' => line_in($h, 'captionFr', 160), 'captionEn' => line_in($h, 'captionEn', 160), 'credit' => line_in($h, 'credit', 160)); }
    if (isset($in['announcements'])) { $a = array(); foreach (array_slice(sub_in($in, 'announcements'), 0, 30) as $x) { if (is_array($x)) { $a[] = array('fr' => line_in($x, 'fr', 200, true), 'en' => line_in($x, 'en', 200), 'at' => line_in($x, 'at', 40) ?: gmdate('c'), 'on' => !empty($x['on'])); } } $s['announcements'] = $a; } save('settings', $s); return array('settings' => $s);
  },
  'admin-mail' => function (array $in) {
    need_admin(); $c = mail_config(); foreach (array('host', 'user', 'fromName') as $k) { $c[$k] = line_in($in, $k, 160); } $c['enabled'] = !empty($in['enabled']); $c['anyCert'] = !empty($in['anyCert']); $c['port'] = int_in($in, 'port', 1, 65535); $c['secure'] = enum_in($in, 'secure', array('tls', 'ssl', 'none')); $c['from'] = email_in($in, 'from'); $c['notify'] = email_in($in, 'notify');
    if (!empty($in['pass']) && is_string($in['pass'])) { $c['pass'] = $in['pass']; } save('mail', $c); $to = email_in($in, 'testTo', false); $r = null; if ($to !== '') { unlock(); $r = send_mail($to, 'MARQIVO — test', mail_page('L’envoi fonctionne', 'Ce message confirme que les e-mails de MARQIVO partent correctement.')); } return array('test' => $r);
  },
  /* Reprise des données que l'ancien site gardait dans le navigateur de l'administrateur. */
  'admin-import' => function (array $in) {
    need_admin(); $n = array('partners' => 0, 'listings' => 0, 'guests' => 0, 'messages' => 0); $map = array(); $ps = load('partners');
    foreach (sub_in($in, 'partners') as $p) { if (!is_array($p) || !filter_var($p['email'] ?? '', FILTER_VALIDATE_EMAIL) || email_taken('partner', strtolower($p['email']))) { continue; } $id = new_id('PA'); $map[$p['id'] ?? ''] = $id; $ps[$id] = array('id' => $id, 'email' => strtolower($p['email']), 'hash' => !empty($p['pass']) ? password_hash((string) $p['pass'], PASSWORD_DEFAULT) : '', 'company' => line_in($p, 'company', 80), 'contact' => line_in($p, 'contact', 80), 'phone' => line_in($p, 'phone', 40), 'type' => line_in($p, 'type', 20), 'city' => line_in($p, 'city', 20), 'rooms' => null, 'web' => '', 'google' => '', 'status' => in_array($p['status'] ?? '', array('pending', 'approved', 'rejected', 'blocked'), true) ? $p['status'] : 'pending', 'createdAt' => line_in($p, 'createdAt', 40)); save('partners', $ps); $n['partners']++; }
    $gs = load('guests'); foreach (sub_in($in, 'guests') as $g) { if (!is_array($g) || !filter_var($g['email'] ?? '', FILTER_VALIDATE_EMAIL) || email_taken('guest', strtolower($g['email']))) { continue; } $id = new_id('GU'); $gs[$id] = array('id' => $id, 'email' => strtolower($g['email']), 'hash' => !empty($g['pass']) ? password_hash((string) $g['pass'], PASSWORD_DEFAULT) : '', 'first' => line_in($g, 'first', 80), 'last' => line_in($g, 'last', 80), 'country' => line_in($g, 'country', 8), 'phone' => '', 'status' => 'approved', 'createdAt' => line_in($g, 'createdAt', 40)); save('guests', $gs); $n['guests']++; }
    foreach (sub_in($in, 'ests') as $e) { if (!is_array($e)) { continue; } $e['owner'] = $map[$e['owner'] ?? ''] ?? ''; if ($e['owner'] === '') { continue; } $e['district'] = array('fr' => $e['district'] ?? '', 'en' => ''); $e['id'] = ''; $e['status'] = ($e['status'] ?? '') === 'published' ? 'published' : 'draft'; try { $l = clean_listing($e, null, true); $all = load('listings'); $all[$l['id']] = $l; save('listings', $all); $n['listings']++; } catch (ApiStop $x) { /* fiche incomplète : ignorée */ } } return array('imported' => $n);
  },
);
/* L'établissement est prévenu à l'adresse de sa fiche, sinon à celle de son compte. */
function tell_partner(array $b, string $title): array {
  $to = load('listings')[$b['listingId']]['email'] ?? ''; if ($to === '') { $to = load('partners')[$b['partnerId'] ?? '']['email'] ?? ''; } if ($to === '') { return array('ok' => false, 'error' => 'no_address'); } $g = $b['guest'];
  return send_mail($to, 'MARQIVO — ' . $title . ' ' . $b['ref'], mail_page($title, $b['estName'], booking_rows($b, false) + array('Client' => $g['first'] . ' ' . $g['last'], 'E-mail' => $g['email'], 'Téléphone' => $g['phone'] ?? '', 'Demande' => $g['notes'] ?? ''), '', array('Ouvrir mon espace', site_url() . '#/host/reservations')), $g['email']);
}
function mail_status(array $b): void {
  if (empty($b['guest']['email']) || !in_array($b['status'], array('confirmed', 'cancelled'), true)) { return; } $en = ($b['lang'] ?? 'fr') === 'en'; $ok = $b['status'] === 'confirmed';
  send_mail($b['guest']['email'], 'MARQIVO — ' . $b['ref'], mail_page($ok ? ($en ? 'Your booking is confirmed' : 'Votre réservation est confirmée') : ($en ? 'Your booking is cancelled' : 'Votre réservation est annulée'), $b['estName'], booking_rows($b, $en)));
}

/* ---------- Aiguillage ---------- */
try {
  $r = (string) ($_GET['r'] ?? 'boot'); $method = $_SERVER['REQUEST_METHOD'] ?? 'GET'; bootstrap_data();
  if ($r === 'media' && $method === 'GET') {
    $id = (string) ($_GET['id'] ?? ''); $f = data_dir() . '/media/' . $id; if (!preg_match('/^[a-f0-9]{20}\.(jpg|png|webp)$/D', $id, $m) || !is_file($f)) { fail('not_found', 404); }
    while (ob_get_level() > 0) { ob_end_clean(); } header('Content-Type: image/' . ($m[1] === 'jpg' ? 'jpeg' : $m[1])); header('Cache-Control: public, max-age=31536000, immutable'); header('X-Content-Type-Options: nosniff'); header('Content-Length: ' . filesize($f)); readfile($f); exit;
  }
  start_session();
  if ($method === 'GET') { if (!isset($GET[$r])) { fail('unknown_action', 404); } session_write_close(); send(array('ok' => true) + $GET[$r]()); }
  elseif ($method === 'POST') {
    if (!isset($POST[$r])) { fail('unknown_action', 404); } check_csrf(); if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 8000000) { fail('payload_too_large', 413); }
    $in = json_decode((string) file_get_contents('php://input'), true); if (!is_array($in)) { fail('invalid_json'); } lock(); $out = $POST[$r]($in); unlock(); send(array('ok' => true) + $out);
  } else { fail('method', 405); }
} catch (ApiStop $e) { unlock(); send(array('ok' => false, 'error' => $e->getMessage()) + $e->extra, $e->status); }
catch (Throwable $e) { unlock(); error_log('MARQIVO ' . $e->getMessage() . ' @' . $e->getFile() . ':' . $e->getLine()); send(array('ok' => false, 'error' => 'server'), 500); }
