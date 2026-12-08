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
- Kent te rappelle de sauvegarder chaque semaine (désactivable dans Réglages > Sauvegarde ; sinon 7 jours la première fois puis 14 jours).
- Exports lisibles (Moi > Plus > Exports lisibles) : Markdown complet, CSV tâches / suivis / séances (séparateur point-virgule, ouvrable dans Numbers ou Excel). Ce ne sont pas des sauvegardes restaurables : seul le JSON l'est.
- Kent demande à iOS de protéger le stockage (`navigator.storage.persist`). Une app installée sur l'écran d'accueil échappe à la purge des 7 jours de Safari, mais iOS peut quand même supprimer des données si le téléphone manque d'espace : l'export reste ta vraie sécurité.
- Supprimer l'icône de l'écran d'accueil efface les données de l'app.

## 4. Rappels : ce qui est possible, honnêtement
- Le rappel quotidien (Moi > Réglages) est une **bannière dans l'app** : elle s'affiche quand tu ouvres Kent après l'heure choisie.
- De **vraies notifications** (écran verrouillé) demandent un serveur de push (Web Push + clé VAPID) : impossible avec de simples fichiers statiques. Sans serveur, Kent ne peut pas t'envoyer une notification à heure fixe si l'app est fermée. Piste pour plus tard : un petit serveur ou un service d'envoi de push, ou un raccourci/rappel iOS natif.
- Pas de vibrations (non supportées par Safari) : les retours sont visuels.

## 5. Mettre à jour
Après modification des fichiers, change `VERSION` dans `sw.js` (actuellement `kent-v2`, passe à `kent-v3`, etc.) avant de republier, sinon l'ancienne version reste en cache.

**Passage v1 → v2 :** à la première ouverture, Kent copie tes données v1 dans `kent.data.sauvegarde-v1` (stockage de l'appareil) puis les migre sans rien perdre. Un import de sauvegarde v1 est aussi migré ; avant tout import ou réinitialisation, l'état courant est gardé dans `kent.data.avant-import` / `kent.data.avant-reinit`.

## 6. Nouveautés de la version 2
L'écran Aujourd'hui reste sobre : tout le reste vit derrière des cartes repliables, le menu **Moi > Plus** et des feuilles de saisie. Chaque module s'active ou se masque dans **Réglages > Modules**.

| Module | Où le trouver |
|---|---|
| Focus du jour (3 priorités), mode Forteresse (zen) | haut d'Aujourd'hui, icône cristal |
| Calendrier mois / semaine, saisie d'habitude après coup | Projets > Calendrier |
| Routines (matin, soir, modèles modifiables) | Moi > Plus > Routines, carte repliable d'Aujourd'hui |
| Suivis numériques (eau, sommeil, poids, pas, dépenses…) | Moi > Plus > Suivis |
| Sport : séances, records, minuteur de repos | Moi > Plus > Sport |
| Études : cartes (5 boîtes de Leitner), charge avant examen, temps et notes par matière | Moi > Plus > Études |
| Objectifs long terme à jalons | Objectifs (bas de page) ou Moi > Plus |
| Revue hebdomadaire « Daily Planet » (bannière le dimanche) | Moi > Plus > Revue |
| Journal enrichi : humeur, énergie, gratitude, recherche, souvenirs | Moi > Journal |
| Le Talon : notes et listes libres | Moi > Notes et listes |
| Recherche globale | loupe d'Aujourd'hui ou Moi > Plus |
| Tâches récurrentes, tags, report à demain (glisser vers la gauche ou bouton), modèles de projet | feuille d'une tâche, Projets |
| Pomodoro réglable, temps de focus cumulé | Moi > Minuteur, Réglages > Pomodoro |
| Code à 4 chiffres | Réglages > Écran et sécurité |
| Niveau, XP et succès | barre fine d'Aujourd'hui, Moi |

Notes :
- Le code à 4 chiffres est une protection de confidentialité locale, pas un chiffrement : l'export JSON n'est pas chiffré. Code oublié : écran de verrouillage > « Code oublié » réinitialise Kent (puis importe ta sauvegarde JSON).
- L'XP ne diminue jamais ; chaque action ne rapporte qu'une fois (décocher puis recocher ne rapporte rien de plus).
- Estimation de charge de révision : 0,75 min par révision de carte restante et 20 min par tâche ouverte de la matière, réparties jusqu'à l'examen. C'est un repère, pas une mesure.
- Les icônes PNG de l'app n'ont pas changé en v2 (`make_icons.py` les régénère si tu veux un nouvel emblème).

## Fichiers
`index.html`, `style.css`, `app.js` (cœur : Aujourd'hui, Objectifs, Projets, minuteur), `mod-a.js` (focus, calendrier, routines, suivis, sport), `mod-b.js` (Moi/Plus, succès, études, long terme, revue, journal, Talon, recherche, réglages, exports, verrou), `logic.js` (dates, séries, migration, Leitner, récurrences, XP, recherche, exports), `content.js` (phrases, symboles SVG, modèles de projet), `sw.js`, `manifest.webmanifest`, icônes PNG, `make_icons.py`, `test.js` (`node test.js`), dossier `v1-backup-src` (sources de la v1, conservées).
