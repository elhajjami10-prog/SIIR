<?php
/* MARQIVO — socle serveur : réponses JSON, stockage, sessions, validation.
   Compatible PHP 7.4 à 8.x, sans extension particulière. */
declare(strict_types=1);
@ini_set('display_errors', '0');
@ini_set('log_errors', '1');
@ini_set('session.gc_maxlifetime', '14400');
error_reporting(E_ALL);
require_once __DIR__ . '/storage.php';

class ApiStop extends Exception { public $status; public $extra;
  public function __construct(string $code, int $status = 400, array $extra = array()) { parent::__construct($code); $this->status = $status; $this->extra = $extra; } }
function fail(string $code, int $status = 400, array $extra = array()) { throw new ApiStop($code, $status, $extra); }
function send(array $a, int $status = 200) {
  while (ob_get_level() > 0) { ob_end_clean(); }
  http_response_code($status);
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  header('X-Content-Type-Options: nosniff');
  echo json_encode($a, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
}

/* ---------- Stockage : une collection = un fichier protégé ---------- */
function data_dir(): string {
  static $dir = null;
  if ($dir === null) {
    $r = mq_resolve_storage(realpath(dirname(__DIR__)) ?: dirname(__DIR__));
    if (!$r['dir']) { fail('storage_not_writable', 503); }
    $dir = $r['dir'];
  }
  return $dir;
}
$GLOBALS['mq_cache'] = array();
function load(string $col, array $def = array()): array {
  if (isset($GLOBALS['mq_cache'][$col])) { return $GLOBALS['mq_cache'][$col]; }
  $f = data_dir() . '/v2-' . $col . '.php';
  if (!is_file($f)) { return $def; }
  $j = json_decode(mq_storage_read($f), true);
  if (!is_array($j)) { fail('storage_corrupt', 503, array('collection' => $col)); }
  return $GLOBALS['mq_cache'][$col] = $j;
}
function save(string $col, array $data): void {
  $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
  if ($json === false) { fail('write_failed', 503); }
  $f = data_dir() . '/v2-' . $col . '.php';
  /* Sous Windows, le remplacement échoue si un lecteur tient le fichier : on réessaie. */
  for ($i = 0; $i < 12; $i++) { if (mq_storage_write($f, $json)) { $GLOBALS['mq_cache'][$col] = $data; return; } usleep(25000); }
  fail('write_failed', 503);
}
$GLOBALS['mq_lock'] = null;
function lock(): void {
  $fp = @fopen(data_dir() . '/v2.lock', 'c+');
  if (!$fp || !flock($fp, LOCK_EX)) { fail('storage_unavailable', 503); }
  $GLOBALS['mq_lock'] = $fp; $GLOBALS['mq_cache'] = array();
}
function unlock(): void { if ($GLOBALS['mq_lock']) { flock($GLOBALS['mq_lock'], LOCK_UN); fclose($GLOBALS['mq_lock']); $GLOBALS['mq_lock'] = null; } }

/* ---------- Session ---------- */
function start_session(): void {
  session_name('MQSID');
  $https = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
  session_start(array('cookie_httponly' => true, 'cookie_secure' => $https, 'cookie_samesite' => 'Lax', 'use_strict_mode' => true));
  if (empty($_SESSION['csrf'])) { $_SESSION['csrf'] = bin2hex(random_bytes(24)); }
  if (!empty($_SESSION['admin'])) {
    if (($_SESSION['admin_until'] ?? 0) < time()) { unset($_SESSION['admin']); } else { $_SESSION['admin_until'] = time() + 7200; }
  }
}
function check_csrf(): void { if (!hash_equals((string) $_SESSION['csrf'], (string) ($_SERVER['HTTP_X_MQ_CSRF'] ?? ''))) { fail('csrf', 403); } }
function need_admin(): void { if (empty($_SESSION['admin'])) { fail('unauthorized', 401); } }
function current_user(string $kind): ?array {
  $id = $_SESSION[$kind] ?? ''; if ($id === '') { return null; }
  $u = load($kind === 'guest' ? 'guests' : 'partners')[$id] ?? null;
  if (!$u || in_array($u['status'], array('blocked', 'rejected'), true)) { return null; }
  return $u;
}
function need_user(string $kind): array { $u = current_user($kind); if (!$u) { fail('unauthorized', 401); } return $u; }
function public_user(array $u): array { unset($u['hash'], $u['reset']); return $u; }
function rate(string $kind, int $max, int $window = 3600): void {
  $l = load('limits'); $now = time();
  foreach ($l as $k => $v) { if ($v['until'] < $now) { unset($l[$k]); } }
  $key = hash('sha256', $kind . '|' . ($_SERVER['REMOTE_ADDR'] ?? '?'));
  $v = $l[$key] ?? array('n' => 0, 'until' => $now + $window); $v['n']++; $l[$key] = $v; save('limits', $l);
  if ($v['n'] > $max) { fail('rate_limit', 429); }
}

/* ---------- Validation ---------- */
function str_in(array $in, string $k, int $max = 200, bool $req = false): string {
  $v = $in[$k] ?? '';
  if (!is_string($v)) { $v = is_numeric($v) ? (string) $v : ''; }
  $v = trim((string) preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/', '', str_replace("\r\n", "\n", $v)));
  if (function_exists('mb_substr')) { $v = mb_substr($v, 0, $max, 'UTF-8'); } else { $v = substr($v, 0, $max); }
  if ($req && $v === '') { fail('required', 400, array('field' => $k)); }
  return $v;
}
function line_in(array $in, string $k, int $max = 200, bool $req = false): string { return trim((string) preg_replace('/\s+/u', ' ', str_in($in, $k, $max, $req))); }
function int_in(array $in, string $k, int $min, int $max): int {
  $v = $in[$k] ?? null;
  if (!is_numeric($v) || (float) $v != (int) $v || $v < $min || $v > $max) { fail('invalid_number', 400, array('field' => $k)); }
  return (int) $v;
}
function num_in(array $in, string $k, float $min, float $max): float {
  $v = $in[$k] ?? null; if (!is_numeric($v) || $v < $min || $v > $max) { fail('invalid_number', 400, array('field' => $k)); } return (float) $v;
}
function enum_in(array $in, string $k, array $ok, ?string $def = null): string {
  $v = $in[$k] ?? $def; if (!in_array($v, $ok, true)) { fail('invalid_value', 400, array('field' => $k)); } return $v;
}
function email_in(array $in, string $k = 'email', bool $req = true): string {
  $v = strtolower(line_in($in, $k, 160, $req)); if ($v !== '' && !filter_var($v, FILTER_VALIDATE_EMAIL)) { fail('invalid_email', 400, array('field' => $k)); } return $v;
}
function phone_in(array $in, string $k = 'phone', bool $req = true): string {
  $v = line_in($in, $k, 40, $req); if ($v !== '' && !preg_match('/^\+?[0-9 ().\/-]{6,25}$/D', $v)) { fail('invalid_phone', 400, array('field' => $k)); } return $v;
}
function is_date($v): bool { if (!is_string($v) || !preg_match('/^\d{4}-\d{2}-\d{2}$/D', $v)) { return false; } $d = DateTime::createFromFormat('!Y-m-d', $v); return $d && $d->format('Y-m-d') === $v; }
function date_in(array $in, string $k, bool $req = true): string { $v = $in[$k] ?? ''; if ($v === '' && !$req) { return ''; } if (!is_date($v)) { fail('invalid_date', 400, array('field' => $k)); } return $v; }
function time_in(array $in, string $k, string $def): string { $v = $in[$k] ?? $def; return is_string($v) && preg_match('/^([01]\d|2[0-3]):[0-5]\d$/D', $v) ? $v : $def; }
function bi_in(array $in, string $k, int $max, bool $req = false): array { $o = is_array($in[$k] ?? null) ? $in[$k] : array(); return array('fr' => str_in($o, 'fr', $max, $req), 'en' => str_in($o, 'en', $max)); }
function sub_in(array $in, string $k): array { return is_array($in[$k] ?? null) ? $in[$k] : array(); }
function pass_in(array $in, string $k = 'password'): string { $p = $in[$k] ?? ''; if (!is_string($p) || strlen($p) < 8 || strlen($p) > 200) { fail('weak_password', 400, array('field' => $k)); } return $p; }
function new_id(string $p): string { return $p . '-' . strtoupper(bin2hex(random_bytes(5))); }
function days_between(string $a, string $b): int { return (int) round((strtotime($b . ' UTC') - strtotime($a . ' UTC')) / 86400); }
function add_day(string $d, int $n = 1): string { return gmdate('Y-m-d', strtotime($d . ' UTC') + $n * 86400); }
function morocco_today(): string { return (new DateTime('now', new DateTimeZone('Africa/Casablanca')))->format('Y-m-d'); }

/* ---------- Images : contenu vérifié, servies par l'API ---------- */
function store_image(string $dataUrl): string {
  if (!preg_match('#^data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$#D', $dataUrl, $m)) { fail('invalid_image'); }
  $bytes = base64_decode($m[2], true);
  if ($bytes === false || strlen($bytes) > 4000000) { fail('image_too_large', 413); }
  $info = @getimagesizefromstring($bytes);
  if (!$info || $info['mime'] !== 'image/' . $m[1] || $info[0] > 6000 || $info[1] > 6000) { fail('invalid_image'); }
  $dir = data_dir() . '/media'; if (!is_dir($dir)) { @mkdir($dir, 0700, true); }
  $id = bin2hex(random_bytes(10)) . '.' . ($m[1] === 'jpeg' ? 'jpg' : $m[1]);
  if (@file_put_contents($dir . '/' . $id, $bytes) !== strlen($bytes)) { fail('write_failed', 503); }
  return 'media:' . $id;
}
function clean_photos($arr, int $max = 20): array {
  $out = array(); if (!is_array($arr)) { return $out; }
  foreach (array_slice($arr, 0, $max) as $p) {
    if (!is_string($p)) { continue; }
    if (preg_match('/^[a-z0-9_]{2,40}$/D', $p) && is_file(dirname(__DIR__) . '/assets/img/' . $p . '.jpg')) { $out[] = $p; }
    elseif (preg_match('/^media:[a-f0-9]{20}\.(jpg|png|webp)$/D', $p)) { $out[] = $p; }
    elseif (strlen($p) < 600 && preg_match('#^https://[^\s"\'<>]+$#D', $p)) { $out[] = $p; }
  }
  return array_values(array_unique($out));
}
