<?php
// GYM OS — pont Garmin Connect (API personnelle officielle de Garmin, lecture seule).
// 1. La clé personnelle (config.php → garmin_api_key) est échangée contre un jeton d'accès de 24 h, mis en cache.
// 2. Les résumés quotidiens et la VFC sont lus sur personal.connectapi.garmin.com.
// 3. Les valeurs utiles sont renvoyées à l'application, qui les range dans Récupération.
// GET ?days=7       → données normalisées
// GET ?debug=1      → réponses brutes de Garmin (pour diagnostic)
// Authentification : en-tête X-Gym-Token identique à sync.php.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$cfgFile = __DIR__ . '/config.php';
$cfg = is_file($cfgFile) ? require $cfgFile : [];

$origins = isset($cfg['allowed_origins']) ? (array)$cfg['allowed_origins'] : ['https://alexpearsontorque.github.io'];
$origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
if ($origin && in_array($origin, $origins, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: GET, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-Gym-Token');
    header('Access-Control-Max-Age: 86400');
}
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

function fail($code, $msg) { http_response_code($code); echo json_encode(['error' => $msg], JSON_UNESCAPED_UNICODE); exit; }

if (!$cfg) fail(500, 'config.php manquant : copiez config.example.php');
$secret = isset($cfg['token']) ? (string)$cfg['token'] : '';
$given = isset($_SERVER['HTTP_X_GYM_TOKEN']) ? (string)$_SERVER['HTTP_X_GYM_TOKEN'] : '';
if (strlen($secret) < 16 || !hash_equals($secret, $given)) fail(401, 'Jeton invalide');

$key = isset($cfg['garmin_api_key']) ? trim((string)$cfg['garmin_api_key']) : '';
if ($key === '') fail(400, 'Clé Garmin absente : ajoutez garmin_api_key dans config.php');
if (!function_exists('curl_init')) fail(500, 'L’extension PHP cURL est requise');
date_default_timezone_set(isset($cfg['timezone']) ? $cfg['timezone'] : 'America/Toronto');

$base = rtrim(isset($cfg['garmin_base']) ? $cfg['garmin_base'] : 'https://personal.connectapi.garmin.com', '/');
$dir = isset($cfg['data_dir']) ? $cfg['data_dir'] : __DIR__ . '/data';
if (!is_dir($dir)) @mkdir($dir, 0700, true);
$tokFile = $dir . '/garmin-token.json';

function http($method, $url, $headers, $body = null) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CUSTOMREQUEST => $method, CURLOPT_HTTPHEADER => $headers,
        CURLOPT_TIMEOUT => 25, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_FOLLOWLOCATION => false]);
    if ($body !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
    $res = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    return [$code, $res === false ? '' : $res, $err];
}

// Échange clé → jeton (le jeton peut arriver en texte brut ou en JSON)
function token($force) {
    global $base, $key, $tokFile;
    if (!$force && is_file($tokFile)) {
        $t = json_decode((string)file_get_contents($tokFile), true);
        if ($t && !empty($t['token']) && $t['exp'] > time() + 3600) return $t['token'];
    }
    list($c, $r, $e) = http('POST', $base . '/personalapitoken-service/personal-api/personal-api-key/token',
        ['Authorization: ApiKey ' . $key, 'Accept: application/json, text/plain'], '');
    if ($c === 401 || $c === 403) fail(502, 'Clé Garmin refusée ou expirée : créez-en une nouvelle dans Garmin Connect');
    if ($c !== 200) fail(502, 'Garmin (jeton) : erreur ' . $c . ($e ? ' · ' . $e : ''));
    $r = trim($r);
    $j = json_decode($r, true);
    $tok = is_array($j) ? (isset($j['accessToken']) ? $j['accessToken'] : (isset($j['access_token']) ? $j['access_token'] : (isset($j['token']) ? $j['token'] : ''))) : trim($r, "\" \n\r");
    if (!$tok) fail(502, 'Garmin : jeton illisible');
    $exp = time() + 23 * 3600;
    $p = explode('.', $tok);
    if (count($p) === 3) {
        $pl = json_decode(base64_decode(strtr($p[1], '-_', '+/')), true);
        if (!empty($pl['exp'])) $exp = (int)$pl['exp'];
    }
    @file_put_contents($tokFile, json_encode(['token' => $tok, 'exp' => $exp]), LOCK_EX);
    @chmod($tokFile, 0600);
    return $tok;
}

function api($path) {
    global $base;
    $h = function ($t) { return ['Authorization: Bearer ' . $t, 'Accept: application/json']; };
    list($c, $r) = http('GET', $base . $path, $h(token(false)));
    if ($c === 401) list($c, $r) = http('GET', $base . $path, $h(token(true)));
    if ($c !== 200) return ['_error' => $c];
    $j = json_decode($r, true);
    return $j === null ? ['_error' => 'json'] : $j;
}

// Outils de lecture tolérants (les noms de champs peuvent varier selon le jeu de données)
function listOf($x) {
    if (!is_array($x)) return [];
    if (isset($x[0]) && is_array($x[0])) return $x;
    foreach ($x as $v) if (is_array($v) && isset($v[0]) && is_array($v[0])) return $v;
    return isset($x['calendarDate']) ? [$x] : [];
}
function pick($o, $keys) {
    foreach ($keys as $k) if (isset($o[$k]) && is_numeric($o[$k]) && $o[$k] >= 0) return $o[$k] + 0;
    return null;
}
function dateOf($o) {
    foreach (['calendarDate', 'summaryDate', 'date'] as $k) if (!empty($o[$k])) return substr((string)$o[$k], 0, 10);
    return null;
}

$days = max(1, min(30, (int)(isset($_GET['days']) ? $_GET['days'] : 7)));
$end = date('Y-m-d');
$start = date('Y-m-d', strtotime('-' . ($days - 1) . ' days'));

$raw = [
    'summaries' => api('/usersummary-service/v2/dailysummaries?startDate=' . $start . '&endDate=' . $end),
    'hrv' => api('/hrv-service/hrv/daily/' . $start . '/' . $end),
];
if (isset($_GET['debug'])) { echo json_encode(['start' => $start, 'end' => $end, 'raw' => $raw], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE); exit; }

$out = []; $warn = [];
foreach (['summaries', 'hrv'] as $k) if (isset($raw[$k]['_error'])) $warn[] = $k . ' : erreur ' . $raw[$k]['_error'];

foreach (listOf($raw['summaries']) as $s) {
    $d = dateOf($s); if (!$d) continue;
    $sleep = pick($s, ['sleepingSeconds', 'sleepTimeSeconds', 'sleepDurationInSeconds']);
    $out[$d] = array_filter([
        'id' => $d,
        'steps' => pick($s, ['totalSteps', 'steps']),
        'rhr' => pick($s, ['restingHeartRate', 'restingHeartRateInBeatsPerMinute']),
        'stress' => pick($s, ['averageStressLevel', 'avgStressLevel', 'averageStress']),
        'bb' => pick($s, ['bodyBatteryAtWakeTime', 'bodyBatteryHighestValue', 'bodyBatteryMostRecentValue']),
        'sleep' => $sleep !== null ? (int)round($sleep / 60) : null,
    ], function ($v) { return $v !== null; });
}
foreach (listOf($raw['hrv']) as $h) {
    $d = dateOf($h); if (!$d) continue;
    $v = pick($h, ['lastNightAvg', 'lastNightAverage', 'hrvLastNightAvg', 'lastNight5MinHigh']);
    if ($v !== null) { if (!isset($out[$d])) $out[$d] = ['id' => $d]; $out[$d]['hrv'] = (int)round($v); }
}
ksort($out);
echo json_encode(['ok' => true, 'start' => $start, 'end' => $end, 'days' => array_values($out), 'warnings' => $warn], JSON_UNESCAPED_UNICODE);
