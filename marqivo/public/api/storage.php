<?php
/* ============================================================
   MARQIVO — Résolution du dossier de données.
   Compatible IIS / Plesk : open_basedir peut interdire l'accès
   au-dessus de httpdocs, et App_Data peut être en lecture seule.
   Chaque test est étouffé (@) : aucune alerte PHP ne doit sortir.
   ============================================================ */
declare(strict_types=1);
if (!function_exists('str_starts_with')) { function str_starts_with($h, $n) { return $n === '' || strncmp($h, $n, strlen($n)) === 0; } }
if (!function_exists('str_ends_with')) { function str_ends_with($h, $n) { return $n === '' || substr($h, -strlen($n)) === $n; } }

function mq_storage_candidates(string $root): array
{
    $sep = DIRECTORY_SEPARATOR;
    $out = array();
    $env = (string) getenv('MQ_PRIVATE_DIR');
    if ($env !== '') { $out[] = array('Variable MQ_PRIVATE_DIR', $env, false); }
    $out[] = array('Dossier privé hors racine web', dirname($root) . $sep . 'marqivo-private', false);
    $out[] = array('App_Data', $root . $sep . 'App_Data', true);
    $out[] = array('marqivo-data dans httpdocs', $root . $sep . 'marqivo-data', true);
    /* Dernier recours : le dossier temporaire du serveur est toujours autorisé
       par open_basedir et toujours accessible en écriture au compte IIS. */
    $tmp = @sys_get_temp_dir();
    if ($tmp) { $out[] = array('Dossier temporaire serveur (secours)', rtrim($tmp, '/\\') . $sep . 'marqivo-data', false); }
    return $out;
}

function mq_dir_writable(string $dir): bool
{
    $probe = $dir . DIRECTORY_SEPARATOR . '.w' . bin2hex(random_bytes(5));
    if (@file_put_contents($probe, '1', LOCK_EX) === false) { return false; }
    @unlink($probe);
    return true;
}

function mq_resolve_storage(string $root): array
{
    $root = rtrim($root, '/\\');
    $tried = array();
    foreach (mq_storage_candidates($root) as $c) {
        list($label, $dir, $guarded) = $c;
        $exists = @is_dir($dir);
        if (!$exists) { @mkdir($dir, 0700, true); $exists = @is_dir($dir); }
        $real = $exists ? @realpath($dir) : false;
        $real = $real === false ? '' : $real;
        $inside = $real !== '' && ($real === $root || str_starts_with($real, $root . DIRECTORY_SEPARATOR));
        $writable = $real !== '' && mq_dir_writable($real);
        $ok = $writable && (!$inside || $guarded);
        $tried[] = array(
            'label' => $label, 'path' => $dir, 'real' => $real,
            'exists' => $exists, 'writable' => $writable,
            'inside' => $inside, 'guarded' => $guarded, 'ok' => $ok,
        );
        if ($ok) {
            @file_put_contents($real . DIRECTORY_SEPARATOR . 'index.html', '');
            @file_put_contents($real . DIRECTORY_SEPARATOR . '.htaccess', "Require all denied\nDeny from all\n");
            return array('dir' => $real, 'guarded' => $guarded, 'tried' => $tried);
        }
    }
    return array('dir' => false, 'guarded' => null, 'tried' => $tried);
}

/* Les fichiers de données sont nommés .php dans la racine publique : un appel
   direct exécute <?php exit; ?> et ne divulgue rien, sans module serveur. */
function mq_storage_read(string $f): string
{
    if (!@is_file($f)) { return ''; }
    $t = @file_get_contents($f);
    if ($t === false) { return ''; }
    if (str_ends_with(strtolower($f), '.php')) {
        $p = strpos($t, "?>\n");
        $t = $p === false ? '' : substr($t, $p + 3);
    }
    return $t;
}

function mq_storage_write(string $f, string $data): bool
{
    $tmp = $f . '.' . bin2hex(random_bytes(5)) . '.tmp';
    $body = str_ends_with(strtolower($f), '.php') ? "<?php exit; ?>\n" . $data : $data;
    if (@file_put_contents($tmp, $body, LOCK_EX) !== strlen($body)) { @unlink($tmp); return false; }
    if (!@rename($tmp, $f)) { @unlink($tmp); return false; }
    return true;
}

function mq_storage_status(array $tried): string
{
    $parts = array();
    foreach ($tried as $t) {
        $state = !$t['exists'] ? 'inaccessible' : ($t['writable'] ? 'écriture ok' : 'lecture seule');
        $parts[] = $t['path'] . ' (' . $state . ')';
    }
    return implode(' | ', $parts);
}
