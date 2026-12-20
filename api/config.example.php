<?php
// GYM OS — configuration du point de synchronisation.
// Copiez ce fichier en « config.php » (il n'est jamais inclus dans les mises à jour)
// et remplacez le jeton par une longue chaîne aléatoire (32 caractères ou plus).
return [
    'token'    => 'REMPLACEZ-MOI-par-une-longue-chaine-aleatoire',
    'data_dir' => __DIR__ . '/data',
    // Origines autorisées à synchroniser (l'appli sur GitHub Pages)
    'allowed_origins' => ['https://alexpearsontorque.github.io'],
    // Garmin Connect : clé personnelle créée sur connect.garmin.com/app/settings/personalApiToken
    'garmin_api_key' => '',
    'timezone' => 'America/Toronto',
];
