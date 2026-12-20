<?php
// GYM OS — synchronisation minimale entre appareils.
// GET  : renvoie la dernière copie enregistrée  {"data": {...}}
// POST : enregistre une nouvelle copie (déjà fusionnée côté appareil) {"data": {...}}
// Authentification : en-tête X-Gym-Token identique au jeton de config.php.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$cfgFile = __DIR__ . '/config.php';
$cfg = is_file($cfgFile) ? require $cfgFile : [];

// CORS : autorise l'appli hébergée sur GitHub Pages (et les origines ajoutées dans config.php)
$origins = isset($cfg['allowed_origins']) ? (array)$cfg['allowed_origins'] : ['https://alexpearsontorque.github.io'];
$origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
if ($origin && in_array($origin, $origins, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-Gym-Token');
    header('Access-Control-Max-Age: 86400');
}
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if (!$cfg) { http_response_code(500); echo '{"error":"config.php manquant : copiez config.example.php"}'; exit; }
$token = isset($_SERVER['HTTP_X_GYM_TOKEN']) ? (string)$_SERVER['HTTP_X_GYM_TOKEN'] : '';
$secret = isset($cfg['token']) ? (string)$cfg['token'] : '';
if (strlen($secret) < 16 || strpos($secret, 'REMPLACEZ') === 0) { http_response_code(500); echo '{"error":"Jeton non configuré dans config.php"}'; exit; }
if (!hash_equals($secret, $token)) { http_response_code(401); echo '{"error":"Jeton invalide"}'; exit; }

$dir = isset($cfg['data_dir']) ? $cfg['data_dir'] : __DIR__ . '/data';
if (!is_dir($dir) && !mkdir($dir, 0700, true)) { http_response_code(500); echo '{"error":"Dossier de données inaccessible"}'; exit; }
$file = $dir . '/gymos.json';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    echo is_file($file) ? file_get_contents($file) : '{"data":null}';
    exit;
}
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = file_get_contents('php://input');
    if (strlen($body) > 25 * 1024 * 1024) { http_response_code(413); echo '{"error":"Trop volumineux"}'; exit; }
    $j = json_decode($body, true);
    if (!is_array($j) || !isset($j['data']['cfg'])) { http_response_code(400); echo '{"error":"Format invalide"}'; exit; }
    if (is_file($file)) { @copy($file, $dir . '/gymos-' . date('Y-m-d') . '.bak.json'); } // une copie de sécurité par jour
    $tmp = $file . '.tmp';
    if (file_put_contents($tmp, $body, LOCK_EX) === false || !rename($tmp, $file)) { http_response_code(500); echo '{"error":"Écriture impossible"}'; exit; }
    echo '{"ok":true,"saved":' . time() . '}';
    exit;
}
http_response_code(405);
echo '{"error":"Méthode non permise"}';
