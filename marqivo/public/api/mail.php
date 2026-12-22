<?php
/* MARQIVO — e-mails : SMTP configuré dans l'administration, sinon mail() de PHP. */
declare(strict_types=1);

function mail_config(): array {
  return array_replace(array('enabled' => true, 'host' => '', 'port' => 587, 'secure' => 'tls', 'user' => '', 'pass' => '', 'anyCert' => false, 'from' => 'contact@marqivo.ma', 'fromName' => 'MARQIVO', 'notify' => 'contact@marqivo.ma'), load('mail'));
}
function mail_word(string $s): string { if (!preg_match('/[^\x20-\x7e]/', $s)) { return $s; } return function_exists('mb_encode_mimeheader') ? mb_encode_mimeheader($s, 'UTF-8', 'B', "\r\n") : '=?UTF-8?B?' . base64_encode($s) . '?='; }
/* En-têtes et corps complets : version texte, version HTML, lignes courtes, identifiant au nom du domaine. Les filtres anti-spam pénalisent leur absence. */
function mail_mime(array $c, string $html, string $replyTo): array {
  $from = trim((string) $c['from']); $name = trim((string) $c['fromName']) ?: 'MARQIVO'; $dom = substr((string) strrchr($from, '@'), 1) ?: 'marqivo.ma'; $cut = 'mq' . bin2hex(random_bytes(12));
  $t = preg_replace(array('~<head.*?</head>~s', '~<a [^>]*href="([^"]+)"[^>]*>(.*?)</a>~s', '~</td><td[^>]*>~', '~<br ?/?>|</(p|h1|tr)>~'), array('', '$2 : $1', ' : ', "\n"), $html);
  $t = trim((string) preg_replace('/\n{3,}/', "\n\n", html_entity_decode(strip_tags((string) $t), ENT_QUOTES, 'UTF-8')));
  $part = function (string $type, string $x) use ($cut): string { return '--' . $cut . "\r\nContent-Type: " . $type . "; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($x), 76, "\r\n"); };
  $h = 'From: ' . (preg_match('/^[A-Za-z0-9 ]+$/D', $name) ? $name : mail_word($name)) . ' <' . $from . ">\r\n" . ($replyTo !== '' ? 'Reply-To: <' . $replyTo . ">\r\n" : '') . 'Date: ' . date('r') . "\r\nMessage-ID: <" . bin2hex(random_bytes(12)) . '@' . $dom . ">\r\nAuto-Submitted: auto-generated\r\nMIME-Version: 1.0\r\nContent-Type: multipart/alternative; boundary=\"" . $cut . '"';
  return array($h, $part('text/plain', $t) . $part('text/html', $html) . '--' . $cut . '--');
}
function mq_ehlo(): string { return preg_replace('/[^a-z0-9.-]/i', '', (string) ($_SERVER['SERVER_NAME'] ?? '')) ?: 'marqivo.ma'; }
/* Ouvre la connexion, jusqu'au canal chiffré. Aucun identifiant n'est envoyé ici. */
function mq_smtp_open(string $host, int $port, string $secure, bool $verify): array {
  $o = array('verify_peer' => $verify, 'verify_peer_name' => $verify, 'allow_self_signed' => !$verify, 'SNI_enabled' => true, 'peer_name' => $host, 'capture_peer_cert' => true); $ca = __DIR__ . '/cacert.pem'; if (is_file($ca)) { $o['cafile'] = $ca; }
  $ctx = stream_context_create(array('ssl' => $o)); $no = function (string $e, string $d = '') use (&$fp): array { if (is_resource($fp)) { fclose($fp); } return array('ok' => false, 'error' => $e, 'detail' => $d); };
  $fp = @stream_socket_client('tcp://' . $host . ':' . $port, $en, $es, 12, STREAM_CLIENT_CONNECT, $ctx); if (!$fp) { return $no('connect'); } stream_set_timeout($fp, 12);
  $m = STREAM_CRYPTO_METHOD_TLS_CLIENT; if (defined('STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT')) { $m |= STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT; }
  $tls = function () use ($fp, $m): array { $msg = ''; set_error_handler(function ($n, $s) use (&$msg) { $msg .= ' ' . $s; return true; }); $r = stream_socket_enable_crypto($fp, true, $m); restore_error_handler(); return $r ? array('') : array(preg_match('/certificate|peer|CN=/i', $msg) ? 'cert' : 'tls', $msg); };
  $say = function (string $x) use ($fp): int { if ($x !== '') { fwrite($fp, $x . "\r\n"); } $l = ''; while (($l = fgets($fp, 1024)) !== false && isset($l[3]) && $l[3] === '-') { } return (int) substr((string) $l, 0, 3); };
  if ($secure === 'ssl') { $r = $tls(); if ($r[0] !== '') { return $no($r[0]); } } if ($say('') !== 220) { return $no('banner'); }
  $h = mq_ehlo(); if ($say('EHLO ' . $h) !== 250) { $say('HELO ' . $h); }
  if ($secure === 'tls') { if ($say('STARTTLS') !== 220) { return $no('starttls'); } $r = $tls(); if ($r[0] !== '') { return $no($r[0]); } $say('EHLO ' . $h); }
  $names = ''; $x = stream_context_get_params($fp)['options']['ssl']['peer_certificate'] ?? null; if ($x && function_exists('openssl_x509_parse')) { $i = openssl_x509_parse($x) ?: array(); preg_match_all('/DNS:([^,\s]+)/', $i['extensions']['subjectAltName'] ?? '', $k); $names = implode(', ', array_slice($k[1] ?: array((string) ($i['subject']['CN'] ?? '')), 0, 4)); if (($i['validTo_time_t'] ?? PHP_INT_MAX) < time()) { $names .= '|expired'; } }
  $ip = function (bool $r) use ($fp): string { return (string) preg_replace('/:\d+$/', '', (string) stream_socket_get_name($fp, $r)); }; $far = $ip(true);
  return array('ok' => true, 'fp' => $fp, 'names' => $names, 'same' => $far !== '' && ($far === $ip(false) || strpos($far, '127.') === 0 || $far === '[::1]'));
}
/** Envoi SMTP minimal (sans dépendance externe). */
function mq_smtp_send(array $c, string $to, string $subject, string $html, string $replyTo = ''): array
{
    $host = trim((string) $c['host']);
    $port = (int) $c['port'];
    $secure = strtolower((string) $c['secure']);
    if ($host === '' || $port === 0) { return ['ok' => false, 'error' => 'smtp_not_configured']; }

    /* D'abord avec vérification du certificat. S'il est refusé, on lit son nom pour l'expliquer, et on ne
       continue sans vérification que si l'administrateur l'a choisi ou si le serveur est cette machine. */
    $try = mq_smtp_open($host, $port, $secure, empty($c['anyCert']));
    if (!$try['ok'] && $try['error'] === 'cert' && empty($c['anyCert'])) {
        $t2 = mq_smtp_open($host, $port, $secure, false);
        if ($t2['ok'] && $t2['same']) { $try = $t2; } elseif ($t2['ok']) { @fclose($t2['fp']); return ['ok' => false, 'error' => 'cert:' . $t2['names']]; } else { $try = $t2; }
    }
    if (!$try['ok']) { return ['ok' => false, 'error' => $try['error'] . (empty($try['detail']) ? '' : ':' . $try['detail'])]; }
    $fp = $try['fp'];
    stream_set_timeout($fp, 12);

    $read = function () use ($fp): string {
        $out = '';
        while (($line = fgets($fp, 1024)) !== false) {
            $out .= $line;
            if (($line[3] ?? '') !== '-') { break; }
        }
        return $out;
    };
    $cmd = function (string $c, array $expect) use ($fp, $read): array {
        fwrite($fp, $c . "\r\n");
        $r = $read();
        $code = (int) substr(trim($r), 0, 3);
        return [in_array($code, $expect, true), $code, $r];
    };

    if (trim((string) $c['user']) !== '') {
        [$ok] = $cmd('AUTH LOGIN', [334]);
        if (!$ok) { fclose($fp); return ['ok' => false, 'error' => 'auth']; }
        $cmd(base64_encode((string) $c['user']), [334]);
        [$ok, $code, $r] = $cmd(base64_encode((string) $c['pass']), [235]);
        if (!$ok) { fclose($fp); return ['ok' => false, 'error' => 'auth_failed:' . $code]; }
    }

    $from = trim((string) $c['from']);
    [$ok] = $cmd('MAIL FROM:<' . $from . '>', [250]);
    if (!$ok) { fclose($fp); return ['ok' => false, 'error' => 'mail_from']; }
    [$ok] = $cmd('RCPT TO:<' . $to . '>', [250, 251]);
    if (!$ok) { fclose($fp); return ['ok' => false, 'error' => 'rcpt']; }
    [$ok] = $cmd('DATA', [354]);
    if (!$ok) { fclose($fp); return ['ok' => false, 'error' => 'data']; }

    [$headers, $body] = mail_mime($c, $html, $replyTo);
    fwrite($fp, 'To: <' . $to . ">\r\nSubject: " . mail_word($subject) . "\r\n" . $headers . "\r\n\r\n" . $body . "\r\n.\r\n");
    $r = $read();
    $ok = (int) substr(trim($r), 0, 3) === 250;
    $cmd('QUIT', [221]);
    fclose($fp);
    return $ok ? ['ok' => true] : ['ok' => false, 'error' => 'rejected'];
}

function send_mail(string $to, string $subject, string $html, string $replyTo = ''): array {
  $c = mail_config();
  if (empty($c['enabled'])) { return array('ok' => false, 'error' => 'disabled'); }
  if (!filter_var($to, FILTER_VALIDATE_EMAIL)) { return array('ok' => false, 'error' => 'bad_address'); }
  if (!filter_var($replyTo, FILTER_VALIDATE_EMAIL)) { $replyTo = ''; }
  $subject = (string) preg_replace('/[\r\n]+/', ' ', $subject);
  if (trim((string) $c['host']) !== '') { return mq_smtp_send($c, $to, $subject, $html, $replyTo); }
  @ini_set('sendmail_from', (string) $c['from']); list($h, $body) = mail_mime($c, $html, $replyTo);
  return @mail($to, mail_word($subject), $body, $h) ? array('ok' => true) : array('ok' => false, 'error' => 'mail_function');
}
function notify_team(string $subject, string $html, string $replyTo = ''): array { $c = mail_config(); return send_mail((string) ($c['notify'] ?: $c['from']), $subject, $html, $replyTo); }

function h($s): string { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }
function site_url(): string { return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' ? 'https' : 'http') . '://' . (preg_match('/^[a-z0-9.:-]+$/iD', $_SERVER['HTTP_HOST'] ?? '') ? $_SERVER['HTTP_HOST'] : 'www.marqivo.ma') . '/'; }
function mail_page(string $title, string $intro, array $rows = array(), string $after = '', array $cta = array()): string {
  $r = ''; foreach ($rows as $k => $v) { if ((string) $v !== '') { $r .= '<tr><td style="padding:9px 0;color:#5b6f70;font-size:14px;border-bottom:1px solid #e3e8e4">' . h($k) . '</td><td style="padding:9px 0;font-size:14px;text-align:right;color:#104349;border-bottom:1px solid #e3e8e4"><b>' . h($v) . '</b></td></tr>'; } }
  return '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;padding:24px 12px;background:#eef1ec;font-family:Arial,Helvetica,sans-serif;color:#0b2529"><table role="presentation" width="100%"><tr><td align="center"><table role="presentation" width="600" style="max-width:600px;width:100%;background:#fff;border-collapse:collapse">'
    . '<tr><td style="background:#07191c;padding:22px 28px;color:#fff;font-size:19px;letter-spacing:4px"><b>MAR<span style="color:#cdb07b">Q</span>IVO</b></td></tr><tr><td style="padding:28px"><h1 style="margin:0 0 10px;font-size:22px">' . h($title) . '</h1><p style="margin:0 0 18px;font-size:15px;line-height:1.55;color:#41575a">' . nl2br(h($intro)) . '</p>'
    . ($r ? '<table role="presentation" width="100%" style="border-collapse:collapse">' . $r . '</table>' : '') . ($after !== '' ? '<p style="margin:18px 0 0;font-size:14px;line-height:1.55;color:#41575a">' . nl2br(h($after)) . '</p>' : '')
    . ($cta ? '<p style="margin:24px 0 0"><a href="' . h($cta[1]) . '" style="background:#104349;color:#fff;text-decoration:none;padding:13px 22px;font-size:14px;display:inline-block">' . h($cta[0]) . '</a></p>' : '') . '</td></tr></table></td></tr></table></body></html>';
}
function mad($n): string { return number_format((float) $n, 0, ',', ' ') . ' MAD'; }
function booking_rows(array $b, bool $en): array {
  $t = $b['transfer'] ?? null;
  return array(($en ? 'Reference' : 'Référence') => $b['ref'], ($en ? 'Property' : 'Établissement') => $b['estName'] ?? '', ($en ? 'Room' : 'Chambre') => $b['roomName'] ?? '', ($en ? 'Check-in' : 'Arrivée') => $b['checkin'], ($en ? 'Check-out' : 'Départ') => $b['checkout'],
    ($en ? 'Guests' : 'Voyageurs') => $b['adults'] . ' + ' . $b['children'] . ' · ' . $b['rooms'] . ($en ? ' room(s)' : ' chambre(s)'), ($en ? 'Accommodation' : 'Hébergement') => empty($b['quote']) ? mad($b['lodging']) : '', ($en ? 'Service fee' : 'Frais de service') => empty($b['quote']) ? mad($b['service']) : '', ($en ? 'Tourist tax' : 'Taxe de séjour') => empty($b['quote']) ? mad($b['tax']) : '',
    ($en ? 'Airport transfer' : 'Transfert aéroport') => $t ? ($t['airport'] . ' · ' . $t['date'] . ' ' . $t['time'] . ' · ' . ($t['price'] === null ? ($en ? 'on request' : 'sur devis') : mad($t['price']))) : '', 'Total' => empty($b['quote']) ? mad($b['total']) : ($en ? 'Rate on request' : 'Tarif sur demande'));
}
