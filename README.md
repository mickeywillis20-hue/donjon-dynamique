# Donjon Dynamique

Un donjon médiéval-fantasy **vu de dessus**, jouable **et** éditable au doigt, fait pour le téléphone Android de Julu (outils maison). C'est le style de l'appli *Dynamic Dungeon Editor* : cases de pierre en damier, murs en pierre qui s'assemblent tout seuls, torches et lumières colorées qui vacillent avec de vraies ombres portées, brouillard de guerre, mobilier, monstres et boss.

Adresse : https://mickeywillis20-hue.github.io/donjon-dynamique/

Tout est en HTML/CSS/JS simple (canvas 2D), **100 % procédural** : aucune image, aucun son, aucune bibliothèque à télécharger, aucun compte, aucun jeton. Rien ne quitte le téléphone.

## Ce que contient le jeu

- **Le look** : damier de dalles de pierre avec joints, biseaux et fissures ; terre, herbe, eau avec berges ; murs en briques arrondis aux coins qui se raccordent tout seuls ; portes en bois ouvertes, escaliers, piliers, tonneaux, caisses, coffres, tables, lits, herses, pièges à pointes ; torches murales, braseros, lanternes, cristaux magiques.
- **Les lumières dynamiques** : chaque lumière a une couleur, un rayon et une intensité réglables ; elle vacille en permanence ; les murs, piliers et herses bloquent la lumière (polygone de visibilité calculé une seule fois par lumière quand la carte change, puis réutilisé à chaque image). Les lumières éclairent le décor, le héros et les monstres.
- **Le brouillard de guerre** : le donjon est sombre ; seules les zones vues par le héros sont éclairées ; ce qui a déjà été vu reste mémorisé en plus sombre ; ce qui n'a jamais été vu est noir.
- **Le jeu** : un chevalier (joystick, toucher une case, ou flèches du clavier), des clés, de l'or, des coffres (dont un verrouillé), une herse qui se lève avec une clé, des pièges à pointes, des gobelins, squelettes, chauves-souris, un boss gardien, et une sortie scellée tant que le boss vit. HUD : vie, clés, or, salles explorées.
- **L'éditeur** : palette tactile à onglets (Sols, Lumières, Mobilier, Monstres, Spécial), peinture case par case avec le doigt, pose de portes, torches, lumières colorées, mobilier, monstres, coffres, pièges, héros, sortie, clés et or. Avec l'outil **Toucher**, on choisit une lumière pour régler sa couleur, son rayon et son intensité ; on choisit un objet pour le changer ou l'enlever. Bouton **🎮 Jouer** pour tester tout de suite, bouton **↺ Effacer** (avec confirmation) pour remettre le donjon de départ, deux donjons (Donjon de départ et Crypte de l'Améthyste) et sauvegarde automatique sur le téléphone (localStorage).
- **Qualité** : Auto / Bas / Moyen / Haut (bouton ✨ en mode jeu). Auto choisit Moyen sur téléphone ; Bas réduit la finesse des lumières et coupe les halos si ça rame.
- **Hors ligne** : manifest, service worker et icônes générées par `tools/faire-icones.py` pour installer le jeu sur l'écran d'accueil.

## Fichiers

- `index.html`, `styles.css` : interface tactile mobile-first, en français
- `js/core.js` : catalogues (sols, objets, lumières), état partagé, outils
- `js/maps.js` : les deux donjons de départ
- `js/art.js` : tout le dessin procédural (sols, murs, objets, flammes, héros, monstres, trésors)
- `js/lighting.js` : ligne de vue, polygones d'ombre, cases visibles
- `js/render.js` : boucle d'affichage, toile de fond, lumières, brouillard, halos
- `js/game.js` : déplacement, combats, pièges, coffres, herses, boss, sortie, HUD
- `js/editor.js` : palette, peinture, sélection, réglages, zoom et déplacement
- `js/main.js` : sauvegarde locale, commandes tactiles, panneaux, démarrage
- `sw.js`, `manifest.webmanifest`, `icon.svg`, `icons/`, `tools/faire-icones.py` : installation et hors ligne

Le site est publié directement depuis la branche `main` par GitHub Pages (aucune compilation).

## Comment jouer

1. Ouvre https://mickeywillis20-hue.github.io/donjon-dynamique/ sur le téléphone (ou la carte **Donjon Dynamique** dans **Mes applis**).
2. Joystick en bas à gauche ou touche le sol pour marcher ; ⚔️ ou touche un monstre pour frapper. Ramasse les clés 🔑, ouvre les coffres, évite les pièges, bats le Gardien puis rejoins le portail 🌀.
3. Touche **✏️ Éditeur** pour construire ton propre donjon (palette en bas, outil 👆 Toucher pour régler une lumière ou un objet, ✋ Déplacer pour bouger la carte), puis **🎮 Jouer** pour l'essayer. Tout est sauvegardé tout seul sur le téléphone.

Aucune inscription, aucun compte, aucune donnée ne quitte le téléphone.
