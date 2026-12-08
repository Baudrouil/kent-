# Kent : installer l'app sur iPhone

Kent est une application web installable (PWA) : des fichiers statiques, sans compte, sans serveur, sans dépendance. Toutes les données restent sur ton iPhone.

## 1. Mettre les fichiers en ligne (nécessaire : Safari exige une adresse web pour « Sur l'écran d'accueil » en mode application)

### Option A : Netlify Drop (le plus simple, gratuit)
1. Va sur https://app.netlify.com/drop
2. Glisse-dépose le dossier de Kent (celui qui contient `index.html`).
3. Netlify te donne une adresse en `https://…netlify.app`. Ouvre-la sur l'iPhone.

### Option B : GitHub Pages (gratuit)
1. Crée un dépôt GitHub, envoie-y tous les fichiers à la racine.
2. Réglages > Pages > « Deploy from a branch » > `main` / `/ (root)`.
3. Ouvre `https://TON-PSEUDO.github.io/NOM-DU-DEPOT/` sur l'iPhone.

### Option C : depuis ton Mac, sur le même wifi
1. Dans le dossier de Kent : `python3 -m http.server 8000`
2. Trouve l'IP du Mac (Réglages Système > Wifi > Détails, ex. `192.168.1.20`).
3. Sur l'iPhone (même wifi) : `http://192.168.1.20:8000`
4. Limite : le mode hors ligne (service worker) demande normalement HTTPS ; en http sur IP locale, l'app marche mais peut ne pas se mettre en cache. Pour un usage durable, préfère A ou B.

## 2. Installer sur l'écran d'accueil
Dans **Safari** (pas Chrome) : bouton **Partager** > **Sur l'écran d'accueil** > **Ajouter**. Ouvre ensuite Kent depuis l'icône : il s'affiche en plein écran.

## 3. Sauvegarde (important)
- Réglages (onglet Moi) > **Exporter (JSON)** : produit un fichier `kent-sauvegarde-AAAA-MM-JJ.json`. Enregistre-le dans Fichiers / iCloud Drive ou envoie-le-toi.
- **Importer** : choisis ce fichier ; il remplace les données actuelles (confirmation demandée).
- Kent te rappelle de sauvegarder après 7 jours (première fois) puis tous les 14 jours.
- Kent demande à iOS de protéger le stockage (`navigator.storage.persist`). Une app installée sur l'écran d'accueil échappe à la purge des 7 jours de Safari, mais iOS peut quand même supprimer des données si le téléphone manque d'espace : l'export reste ta vraie sécurité.
- Supprimer l'icône de l'écran d'accueil efface les données de l'app.

## 4. Rappels : ce qui est possible, honnêtement
- Le rappel quotidien (Moi > Réglages) est une **bannière dans l'app** : elle s'affiche quand tu ouvres Kent après l'heure choisie.
- De **vraies notifications** (écran verrouillé) demandent un serveur de push (Web Push + clé VAPID) : impossible avec de simples fichiers statiques. Sans serveur, Kent ne peut pas t'envoyer une notification à heure fixe si l'app est fermée. Piste pour plus tard : un petit serveur ou un service d'envoi de push, ou un raccourci/rappel iOS natif.
- Pas de vibrations (non supportées par Safari) : les retours sont visuels.

## 5. Mettre à jour
Après modification des fichiers, change `VERSION` dans `sw.js` (ex. `kent-v2`) avant de republier, sinon l'ancienne version reste en cache.

## Fichiers
`index.html`, `style.css`, `app.js` (interface), `logic.js` (séries, semaines, taux), `sw.js`, `manifest.webmanifest`, icônes PNG, `make_icons.py` (régénère les icônes), `test.js` (`node test.js`).
