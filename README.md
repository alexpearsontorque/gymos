# GYM OS — v1.0.0

Application personnelle d'entraînement pensée pour un iPad Pro 12,9 po (1re génération) fixé au mur, une Smith Machine et un tapis roulant. C'est une PWA hors ligne, en français québécois, sans aucune dépendance externe.

## Accès

L'application est publiée automatiquement par **GitHub Pages** à chaque mise à jour de la branche `main` :
**https://alexpearsontorque.github.io/gymos/**

1. Sur l'iPad, dans **Safari**, ouvrez l'adresse, puis touchez **Partager › Sur l'écran d'accueil**. Faites la même chose sur le Samsung avec Chrome (**Menu › Ajouter à l'écran d'accueil**).
3. Ouvrez GYM OS **depuis l'icône**. À partir de là, l'application fonctionne sans connexion.
4. Recommandé pour l'iPad mural : dans Réglages iPadOS › Luminosité et affichage, réglez **Verrouillage auto. › Jamais**. GYM OS demande aussi à l'écran de rester allumé pendant les séances, mais iPadOS 16 peut ignorer cette demande en mode écran d'accueil.

### Synchronisation entre appareils (facultatif)

GitHub Pages ne fait pas tourner de PHP : le dossier `api/` s'installe sur **votre serveur** (PHP 7.4+, HTTPS). `sync.php` autorise déjà l'origine `https://alexpearsontorque.github.io`.

1. Sur le serveur, copiez `api/config.example.php` en **`api/config.php`**, puis remplacez le jeton par une longue chaîne aléatoire d'au moins 32 caractères.
2. Le dossier `api/data/` est protégé par un `.htaccess` (Apache). Avec nginx, ou pour plus de sécurité, indiquez dans `config.php` un `data_dir` situé **hors de la racine web**.
3. Dans GYM OS › Paramètres › Synchronisation, entrez l'adresse `https://votre-domaine/gymos/api/sync.php` et le même jeton, puis touchez « Synchroniser maintenant ». Faites-le sur chaque appareil.
4. Le mode « Auto » synchronise 20 secondes après chaque modification, au lancement et au retour en ligne. Le serveur garde aussi une copie de sécurité par jour.

### Mises à jour

- Les archives de mise à jour ne contiennent **jamais** `api/config.php` : votre configuration n'est pas écrasée.
- Après chaque déploiement, augmentez `VERSION` dans `sw.js`. La nouvelle version s'active au lancement suivant.

## Décisions techniques

| Décision | Raison |
|---|---|
| HTML, CSS et JavaScript « vanilla », sans framework ni étape de compilation | Démarrage instantané sur un A9X de 2015, aucune dépendance à maintenir, compatibilité Safari 16 garantie (aucune fonction postérieure à Safari 16.0, sauf le maintien de l'écran, détecté avant usage). |
| Scripts classiques regroupés sous un espace de noms `G` | Modularité (un fichier par module) sans chargeur de modules. |
| `localStorage` + instantané quotidien automatique | Simple, synchrone et fiable. Les applications installées sur l'écran d'accueil sont exemptées de l'effacement automatique de Safari. Environ 1 Mo par année d'utilisation intensive, donc bien sous la limite de 5 Mo. La couche `store.js` est isolée et pourra passer à IndexedDB sans toucher au reste. |
| Séance en cours dans une clé séparée, écrite immédiatement | Une fermeture, un verrouillage ou un plantage ne fait rien perdre : la séance est proposée à la reprise. |
| Chronomètres calculés à partir d'**horodatages** | Le temps écoulé, le repos, la distance et les pas restent exacts après un verrouillage d'écran ; rien ne dépend d'un compteur qui tourne en arrière-plan. |
| Identifiants stables + date de modification + « pierres tombales » de suppression | Fusion entre appareils sans doublons et sans faire réapparaître les éléments supprimés. Les données par défaut ont des identifiants fixes, pour ne pas être dupliquées. |
| Une pesée par jour (clé = date) | Protection contre les doublons de poids. |
| Pavé numérique à l'écran | Pas de clavier iOS pour les nombres. Le clavier ne sert que pour nommer un exercice, un aliment ou un repas. |
| Graphiques en SVG générés à la main | Aucune bibliothèque, rendu net en Retina, coût négligeable. |
| Interface sans animation (seulement des transitions de 80 à 180 ms) | Performance et sobriété. |

## Ce qui est estimé (et affiché comme tel)

- **Tapis** : distance = Σ vitesse × temps réellement écoulé, segment par segment (pauses exclues). Pas = distance ÷ longueur de pas. Calories = équation de marche de l'ACSM (VO₂ = 0,1·v + 1,8·v·pente + 3,5), avec le poids le plus récent. Vous pouvez saisir les calories mesurées pour remplacer l'estimation.
- **Pas du jour** : si le total de la montre Garmin est saisi, il fait foi (la montre compte déjà les pas du tapis). Sinon, l'application affiche l'estimation du tapis. Aucune double addition.
- **1RM estimé** : formule d'Epley. Un record est signalé quand une série dépasse le meilleur 1RM estimé antérieur pour cet exercice.
- **Poids** : les variations sur 7 et 30 jours comparent des moyennes mobiles sur 7 jours (la tendance), pas des pesées isolées.
- **Aliments** : les valeurs par 100 g fournies sont des références approximatives (type USDA), modifiables. Les objectifs nutritionnels par défaut sont à ajuster.

Aucune donnée fictive n'est créée : l'historique démarre vide.

## Garmin Connect

GYM OS utilise l'**API personnelle officielle** de Garmin (accès en lecture seule à vos propres données) :

1. Sur connect.garmin.com › Paramètres › **Personal API Key** : créez une clé (validité de 30 jours à 1 an).
2. Ajoutez-la dans `api/config.php` sur votre serveur : `'garmin_api_key' => 'votre-clé',`. La clé ne quitte jamais le serveur.
3. `api/garmin.php` échange la clé contre un jeton de 24 h (mis en cache), lit les résumés quotidiens et la VFC, puis l'application les range dans Récupération : sommeil, Body Battery au réveil, FC au repos, VFC, stress moyen et pas totaux.
4. Importation automatique au lancement et au retour dans l'appli (au plus une fois par heure), ou bouton « Importer depuis Garmin » dans Récupération.

Diagnostic : `api/garmin.php?debug=1` (avec l'en-tête X-Gym-Token) renvoie les réponses brutes de Garmin.

## Structure

```
index.html            coquille de l'application
manifest.webmanifest  installation PWA
sw.js                 hors ligne (cache)
css/app.css           système de design (palette, composants, tactile ≥ 56 px, adaptatif)
js/util.js            dates, formats, icônes, son, feuilles modales, pavé numérique, graphiques
js/store.js           persistance, sauvegarde auto, fusion, exports CSV/JSON, synchronisation
js/domain.js          calculs métier (poids, records, plaques, tapis, pas, nutrition, statistiques)
js/ui.js              calculateur de plaques, sélecteur et éditeur d'exercices, éditeur de série
js/v-*.js             écrans : tableau de bord, Smith, tapis, poids, nutrition, récupération, progression/historique, paramètres
js/app.js             routeur, événements, minuteries globales, maintien de l'écran, service worker
api/sync.php          point de synchronisation (PHP 7.4+)
api/garmin.php        pont Garmin Connect (API personnelle officielle, cURL requis)
api/config.example.php modèle de configuration (à copier en config.php)
```

## État des phases

1. Architecture, design system et tableau de bord : **fait**
2. Module Smith Machine (programmes, séance guidée, repos, plaques, préremplissage, records, volume) : **fait**
3. Module tapis roulant (objectifs, vitesses rapides, estimations, pause, reprise) : **fait**
4. Poids et statistiques (moyennes mobiles, graphiques de 7 à 365 jours, comparaisons, carte de constance) : **fait**
5. Nutrition (journal en grammes, cru ou cuit, favoris, repas en un clic, eau) et récupération : **fait**
6. Synchronisation (PHP), export et restauration : **fait**. Intégration Garmin officielle : **architecture prête**, en attente d'un accès à l'API.
