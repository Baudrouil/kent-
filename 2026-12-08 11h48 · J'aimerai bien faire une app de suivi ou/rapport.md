# Rapport : l'app de suivi parfaite (recherche du 08/12/2026)

## 0. Ce qu'il faut savoir sur cette recherche
- **Reddit et Trustpilot étaient inaccessibles** pour nos outils. Les « avis » viennent donc des **pages App Store** (notes et nombre d'avis), de **tests de médias** (Zapier, The Sweet Setup, MacRumors, AppleInsider), d'**études scientifiques** et de blogs. Les blogs comparatifs sont parfois affiliés : on les traite comme des indices, pas comme des preuves.
- Les prix varient selon les pays et les sources : à revérifier avant tout achat.
- Les points marqués *(estimation)* sont des déductions, pas des faits sourcés.

## 1. Ce que les apps qui marchent ont en commun

| App | Note App Store | Ce qui plaît | Ce qui déplaît |
|---|---|---|---|
| Streaks | 4,8 (27 k avis) | Simple, sans compte, widgets, achat unique 5,99 $ | Limite de 24 habitudes, stats pauvres |
| HabitKit | 4,8 (2,7 k) | Grille visuelle façon GitHub, hors-ligne | Widgets et stats payants |
| Things 3 | 4,82 (28 k) | Design épuré, vue « Aujourd'hui », achat unique | Organisation longue à comprendre, pas de gratuit |
| Todoist | 4,80 (131 k) | Saisie rapide, interface propre | Gratuit limité, trop de notifications |
| TickTick | 4,86 (47 k) | Tout-en-un (tâches, habitudes, Pomodoro) | Jugé chargé |
| Structured | 4,79 (170 k) | Frise visuelle de la journée | Pas de vue semaine ou mois |
| Daylio | 4,8 (63 k) | Humeur en quelques taps | Paywall |
| Strong / Hevy | 4,9 | Saisie sportive rapide, minuteur de repos | Abonnement, limites du gratuit |

Sources : pages App Store, Zapier, The Sweet Setup, MacRumors (liens dans les rapports des chercheurs).

## 2. Pourquoi on abandonne ces apps
1. **Surcharge** : maintenir le système prend plus d'énergie que les tâches elles-mêmes (Notion, TickTick).
2. **Notifications et e-mails envahissants.**
3. **Culpabilité** : une série qui retombe à zéro au premier raté décourage (effet « what the hell »).
4. **Paywalls et abonnements**, avec des fonctions de base payantes.
5. **Friction de saisie** : plus c'est long, moins on le fait.
6. **Perte de données ou de séries.**

Repère chiffré : rétention à 30 jours d'environ 8 % en moyenne pour les apps de productivité (benchmarks de vendeurs, ordre de grandeur seulement).

## 3. Ce que dit la science (sérieux, vérifié)
- **Lally et al. (2010, European Journal of Social Psychology)** : 66 jours en moyenne pour qu'une habitude devienne automatique (de 18 à 254 selon les gens). **Rater un jour n'affecte pas matériellement le processus.**
- **James Clear** : « Rater une fois est un accident, rater deux fois est le début d'une nouvelle habitude. »
- **BJ Fogg (Tiny Habits)** : rendre le geste minuscule et célébrer tout de suite, sobrement.
- **Étude *On or Off Track* (Journal of Consumer Research)** : une série brisée démotive surtout quand on se sent responsable de la rupture. Il vaut mieux ne pas mettre les séries brisées en avant.
- **NN/g et Apple HIG** : navigation visible en bas avec libellés (pas de menu caché), haptiques courts, design minimaliste qui retire le bruit sans retirer l'utile.

## 4. Limites d'une app web sur iPhone (PWA) et solutions
- Les **notifications** marchent depuis iOS 16.4, **uniquement** si l'app est ajoutée à l'écran d'accueil. Elles passent par un serveur de push, ce qui complique les choses. Au début, les rappels seront **dans l'app** (et on pourra ajouter le vrai push plus tard).
- **Stockage** : une app installée sur l'écran d'accueil est **épargnée par la purge de 7 jours** de Safari. Mais iOS peut quand même supprimer des données en cas de manque d'espace. Solution : demander le stockage persistant, **export/import JSON** facile, et rappel de sauvegarde.
- **Vibrations** (`navigator.vibrate`) : non supportées sur Safari. Les retours seront **visuels** (animations douces), les haptiques seraient un bonus non garanti.
- Non vérifié : détails de l'icône, de la barre d'état et du plein écran. Ils seront testés au développement.

## 5. Les 10 règles de l'app (déduites de la recherche)
1. **Un écran d'accueil « Aujourd'hui » unique** qui fusionne tâches, habitudes et rappels : c'est la demande la mieux étayée.
2. **Net et clean** : 4 onglets en bas avec libellés, pas de menu caché. Les options avancées restent cachées tant qu'on ne les ouvre pas.
3. **Saisie en un tap** : cocher une habitude = 1 geste. Ajouter une tâche = un champ, le reste en option.
4. **Aucune culpabilité** : séries indulgentes (un jour de grâce), pas de rouge « raté », message « ne jamais rater deux fois ».
5. **Motivation sobre** : animation courte et discrète à la validation, une phrase d'encouragement, un récap hebdo.
6. **Modulable au max** : catégories (Études, Sport, Projets…) créées par toi, avec couleur et icône ; une habitude ou un objectif peut être quotidien, certains jours, ou X fois par semaine.
7. **Pas de plafond** : aucune limite d'habitudes ou de catégories (reproche fait à Streaks).
8. **Stats simples** : une tendance claire par catégorie, grille de régularité, pas de tableaux de bord chargés.
9. **Une seule notification quotidienne** au choix, jamais envahissante.
10. **Données à toi** : tout reste sur l'iPhone, sans compte, avec export/import et sauvegarde guidée.

## 6. Spécifications proposées

**Nom de travail : « Kent »** (clin d'œil à Smallville, modifiable).
**Style :** minimaliste, bleu marine profond + rouge sobre en accent, beaucoup d'espace, typographie système, thème automatique (clair / sombre / auto, réglable).

**4 onglets :**
1. **Aujourd'hui** : jauge de progression, habitudes du jour, tâches du jour, « à ne pas oublier ». Un bouton + pour ajouter.
2. **Objectifs** : quotidiens et hebdomadaires, avec cible chiffrée, séries indulgentes et grille de régularité.
3. **Projets** : catégories (Études, Sport, Projets…) → projets → tâches et sous-tâches, échéances, Boîte de réception et « Plus tard ».
4. **Moi** : stats, journal du soir et humeur, minuteur de concentration, notes, réglages, export.

**Spécifique études :** matières, examens et deadlines avec compte à rebours, minuteur de concentration lié à une matière.
**Spécifique sport :** objectifs hebdo (X séances), suivi simple des séances.

## 7. Prochaine étape recommandée
Lancer le développeur avec ces spécifications pour produire la PWA (index.html, manifest, service worker, icônes, guide d'installation). Ensuite, test sur ton iPhone et ajustements.

## 8. Points à valider avec toi
- Le nom « Kent » te va-t-il ?
- Veux-tu au départ **tout** (journal, humeur, minuteur) ou une première version centrée sur Aujourd'hui, Objectifs et Projets, puis le reste en deuxième temps ? **Je recommande la deuxième option** : plus net, plus vite testable.
