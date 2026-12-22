<?php
/* MARQIVO — activités proposées par des guides : fiches, demandes, e-mails. */
declare(strict_types=1);

const ACT_THEMES = array('culture', 'food', 'craft', 'desert', 'nature', 'adventure', 'wellness', 'daytrip', 'multiday');
/* Première installation, ou mise à jour d'un site déjà en ligne : la liste n'est posée qu'une fois. */
function seed_activities(): void {
  $f = data_dir() . '/v2-activities.php'; if (is_file($f)) { return; } lock(); if (is_file($f)) { unlock(); return; }
  $n = json_decode(mq_storage_read(__DIR__ . '/seed/activity-notes.php'), true) ?: array(); $o = array(); foreach (seed('activities') as $a) { $a += $n[$a['id']] ?? array('provider' => '', 'source' => '', 'note' => ''); $a['updatedAt'] = gmdate('c'); $o[$a['id']] = $a; } save('activities', $o); unlock();
}
function act_price(array $a, bool $en): string {
  if ($a['price'] === null) { return $en ? 'on request' : 'sur demande'; } if ($a['price'] === 0) { return $en ? 'free, tip-based' : 'gratuit, au pourboire'; }
  return ($en ? 'from ' : 'dès ') . mad($a['price']) . ($a['unit'] === 'group' ? ($en ? ' for the group' : ' pour le groupe') : ($en ? ' per person' : ' par personne'));
}
function public_activities(): array {
  $o = array(); foreach (load('activities') as $a) { if (!empty($a['published'])) { unset($a['note'], $a['provider'], $a['source'], $a['guidePhone'], $a['guideEmail'], $a['updatedAt']); $o[] = $a; } }
  usort($o, function ($a, $b) { return array(empty($a['featured']) ? 1 : 0, $a['createdAt']) <=> array(empty($b['featured']) ? 1 : 0, $b['createdAt']); }); return $o;
}
function save_activity(array $in): array {
  $all = load('activities'); $id = line_in($in, 'id', 40); $old = $id === '' ? null : ($all[$id] ?? null); if ($id !== '' && !$old) { fail('not_found', 404); }
  if (!empty($in['delete'])) { unset($all[$id]); save('activities', $all); return array(); }
  $a = array('id' => $id === '' ? new_id('AC') : $id, 'createdAt' => $old['createdAt'] ?? gmdate('c'), 'updatedAt' => gmdate('c'));
  foreach (array('title' => 140, 'description' => 500, 'content' => 8000) as $k => $n) { $a[$k] = str_in($in, $k, $n, $k !== 'content'); $a[$k . 'En'] = str_in($in, $k . 'En', $n); }
  foreach (array('included', 'excluded', 'includedEn', 'excludedEn') as $k) { $a[$k] = str_in($in, $k, 1500); }
  $a['city'] = enum_in($in, 'city', array_column(seed('places')['destinations'], 'id')); $a['theme'] = enum_in($in, 'theme', ACT_THEMES); foreach (array('duration' => 60, 'durationEn' => 60, 'languages' => 120, 'languagesEn' => 120, 'meeting' => 200, 'meetingEn' => 200, 'when' => 160, 'whenEn' => 160, 'guide' => 80, 'provider' => 300, 'source' => 300) as $k => $n) { $a[$k] = line_in($in, $k, $n); }
  $a['guidePhone'] = phone_in($in, 'guidePhone', false); $a['guideEmail'] = email_in($in, 'guideEmail', false);
  foreach (array('price' => 1000000, 'priceMax' => 1000000, 'maxPeople' => 500) as $k => $mx) { $a[$k] = ($in[$k] ?? '') === '' || $in[$k] === null ? null : int_in($in, $k, $k === 'price' ? 0 : 1, $mx); }
  if ($a['priceMax'] !== null && ($a['price'] === null || $a['priceMax'] < $a['price'])) { fail('price_order', 400, array('field' => 'priceMax')); } $a['unit'] = enum_in($in, 'unit', array('person', 'group'), 'person'); $a['priceNote'] = line_in($in, 'priceNote', 160); $a['priceNoteEn'] = line_in($in, 'priceNoteEn', 160); $a['checkedAt'] = date_in($in, 'checkedAt', false); $a['note'] = str_in($in, 'note', 1500);
  $a['visits'] = array_values(array_intersect(array_column(seed('places')['destinations'], 'id'), sub_in($in, 'visits')));
  $a['images'] = clean_photos($in['images'] ?? array(), 10); $a['featured'] = !empty($in['featured']); $a['published'] = !empty($in['published']);
  $all[$a['id']] = $a; save('activities', $all); return array('activity' => $a);
}
function act_rows(array $r, bool $en): array {
  return array(($en ? 'Reference' : 'Référence') => $r['id'], ($en ? 'Activity' : 'Activité') => $r['title'], 'Date' => $r['date'], ($en ? 'People' : 'Personnes') => $r['adults'] . ' + ' . $r['children'], ($en ? 'Indicative rate' : 'Tarif indicatif') => $r['rate']);
}
function request_activity(array $in): array {
  rate('activity', 20); $a = load('activities')[line_in($in, 'activityId', 40, true)] ?? null; if (!$a || empty($a['published'])) { fail('activity_unavailable', 409); } if (($in['consent'] ?? false) !== true) { fail('consent_required', 400, array('field' => 'consent')); }
  $all = load('activity-requests'); $rid = line_in($in, 'requestId', 80, true); foreach ($all as $r) { if ($r['requestId'] === $rid) { return array('ref' => $r['id']); } }
  $d = date_in($in, 'date'); if ($d < morocco_today()) { fail('date_past', 400, array('field' => 'date')); } $ad = int_in($in, 'adults', 1, 100); $ch = int_in($in, 'children', 0, 50); if ($a['maxPeople'] !== null && $ad + $ch > $a['maxPeople']) { fail('capacity_exceeded', 409); }
  $r = array('id' => 'A-' . strtoupper(bin2hex(random_bytes(4))), 'activityId' => $a['id'], 'title' => $a['title'], 'city' => $a['city'], 'date' => $d, 'adults' => $ad, 'children' => $ch, 'total' => $a['price'] === null ? null : $a['price'] * ($a['unit'] === 'group' ? 1 : $ad + $ch), 'rate' => act_price($a, ($in['lang'] ?? '') === 'en'), 'name' => line_in($in, 'name', 160, true), 'email' => email_in($in), 'phone' => phone_in($in), 'message' => str_in($in, 'message', 1500), 'lang' => ($in['lang'] ?? '') === 'en' ? 'en' : 'fr', 'status' => 'received', 'createdAt' => gmdate('c'), 'requestId' => $rid);
  $all[$r['id']] = $r; save('activity-requests', $all); unlock(); $en = $r['lang'] === 'en'; $adm = act_rows($r, false) + array('Nom' => $r['name'], 'E-mail' => $r['email'], 'Téléphone' => $r['phone'], 'Message' => $r['message']);
  send_mail($r['email'], 'MARQIVO — ' . $r['id'], mail_page($en ? 'We have your request' : 'Votre demande est enregistrée', $en ? 'We are checking availability with the guide and will email you shortly.' : 'Nous vérifions la disponibilité avec le guide et vous écrivons rapidement.', act_rows($r, $en)));
  notify_team('Demande d’activité — ' . $r['title'], mail_page('Nouvelle demande d’activité', $r['title'], $adm, '', array('Ouvrir l’administration', site_url() . '#/admin/activites')), $r['email']);
  if ($a['guideEmail'] !== '') { send_mail($a['guideEmail'], 'MARQIVO — demande ' . $r['id'], mail_page('Nouvelle demande d’activité', 'MARQIVO vous contacte pour confirmer votre disponibilité.', act_rows($r, false))); } return array('ref' => $r['id']);
}
function set_activity_request(array $in): array {
  $all = load('activity-requests'); $id = line_in($in, 'id', 40, true); if (!isset($all[$id])) { fail('not_found', 404); } $st = enum_in($in, 'status', array('received', 'confirmed', 'cancelled')); $was = $all[$id]['status']; $all[$id]['status'] = $st; save('activity-requests', $all); $r = $all[$id]; unlock();
  if ($st !== $was && $st !== 'received') { $en = $r['lang'] === 'en'; $ok = $st === 'confirmed'; send_mail($r['email'], 'MARQIVO — ' . $r['id'], mail_page($ok ? ($en ? 'Your activity is confirmed' : 'Votre activité est confirmée') : ($en ? 'Your activity is cancelled' : 'Votre activité est annulée'), $r['title'], act_rows($r, $en))); } return array();
}
