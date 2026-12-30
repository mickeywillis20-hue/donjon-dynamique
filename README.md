# Donjon Dynamique

Un plateau de donjon 3D posé sur une table sombre, vu de haut, jouable et éditable au doigt. Outils maison de Julu.

## Ce que tu vois

- **Plateau** : un donjon en dalles de pierre bleu-gris, entouré de murs épais à chapeau clair, avec des salles et des couloirs. Le reste est noir (brouillard sombre).
- **Torches** : des braseros de pierre et de fer avec une flamme qui vacille. Chacun éclaire vraiment autour de lui (halo + lumière colorée) : doré, pourpre, turquoise, etc.
- **Miniatures** : un chevalier à l'armure d'acier (le héros), des gobelins, des squelettes, des chauves-souris, des coffres, une clé, de l'or, des pièges, des lance-flèches, des piliers, des tonneaux, des caisses, des os, des statues. Trois boss : l'**ogre gardien** 👹, le **roi squelette** ☠️ et le **nécromancien** 🧙 (robe sombre, bâton à orbe violette).
- **Lumière** : une lumière du dessus, des torches qui éclairent, et des reflets sur le métal (armure, herse, or).
- **Son** : ambiance de donjon (souffle grave, gouttes d'eau) et effets (épée, coups, pièces, coffre, herse, victoire) synthétisés par le navigateur. Aucun fichier audio.

## Trois donjons à finir

Bouton **🗺️ 1/3 ›** en haut : il passe d'un donjon à l'autre.

1. **Le Château** 🏰 — l'ogre gardien 👹. La salle du boss est au nord.
2. **La Crypte de l'Améthyste** 🪦 — le roi squelette ☠️, au sud. Torches pourpres près du boss et de la sortie.
3. **Le Labyrinthe du Nécromancien** 🧙 — le nécromancien, qui invoque des squelettes. Salle du boss au centre-nord, sortie tout en haut.

Règles : ramasse la clé 🔑, ouvre les coffres 🧰 (dont un coffre verrouillé 🔐), prends l'or 💰, évite les pièges 🪤, bats les monstres avec l'épée (bouton ⚔️). Tant que le boss vit, la **herse** ⛓️ est fermée et bloque le couloir de la salle du fond. Quand le boss est vaincu, la herse descend sous le sol : entre et touche le **portail de sortie** 🌀 pour gagner.

### Monstres

- **👺 Gobelin** : rapide et faible, il fonce au corps à corps.
- **💀 Squelette** : lance des os à distance et recule quand on l'approche.
- **🦇 Chauve-souris** : voltige en zigzag.
- **👹 Ogre** : lent ; il frappe le sol et blesse en zone (cercle orange au sol avant l'impact : sors du cercle).
- **☠️ Roi squelette** : épée au contact et salve de trois éclairs pourpres à distance.
- **🧙 Nécromancien** : éclairs pourpres et squelettes invoqués (ils disparaissent avec lui et ne sont jamais enregistrés dans la carte).
- **🏹 Lance-flèches** : piège à déclencheur ; il tire une flèche vers le héros qui passe à portée.

Les monstres contournent les murs et la herse fermée grâce à un champ de distance calculé sur la grille. Une barre de vie apparaît au-dessus des monstres blessés.

### Fin de donjon et score

À la victoire : temps, or ramassé et score (`or × 10 + bonus de rapidité`). Le meilleur score de chaque donjon est gardé. Le bouton **▶ Donjon suivant** enchaîne les donjons ; l'écran de fin affiche le score total de l'aventure (somme des trois records).

## Commandes

- **Joystick** en bas à gauche (ou ZQSD / WASD / flèches). **⚔️** en bas à droite (ou Espace / F) : le chevalier vise tout seul le monstre le plus proche.
- Glisse un doigt sur le plateau pour tourner la caméra, deux doigts pour zoomer.
- **🔊** en haut : coupe ou remet le son.

## Éditeur

Bouton **✏️ Éditeur** en haut. Style du vrai éditeur : barre d'outils à gauche, panneau bleu nuit à droite, titres orange.

- Touche un objet pour le sélectionner (anneau vert), **glisse-le** au doigt pour le déplacer sur les dalles.
- Panneau **Objet sélectionné** : Rotation, Taille, **Teinte** (couleur), position, et pour une torche : couleur de lumière (9 pastilles), Rayon, Intensité.
- Barre de gauche : ↶ **annuler la dernière action** (aussi Ctrl+Z), 🎯 recentrer, ↺ ↻ tourner, 🗑️ supprimer, ✕ désélectionner. L'historique garde les 40 dernières actions de la session : ajout, suppression, déplacement, rotation, taille, teinte, lumière, import, remise à zéro. Il se vide quand on change de donjon.
- **Bibliothèque** : touche une pièce pour l'ajouter au centre de la vue, puis place-la.
- Glisse le fond pour déplacer la vue ; deux doigts pour tourner et zoomer.
- **▶ Tester** lance une partie d'essai sur la carte en cours d'édition, sans quitter le plateau. Pendant le test, le bouton en haut affiche **✏️ Fin test** : il ramène à l'éditeur, avec les monstres et objets remis en place et la vue de l'éditeur retrouvée. Les scores et records ne sont pas modifiés par un test.
- **💾 Sauvegarder** et **↺ Carte de départ** (remet le plateau par défaut du donjon affiché).
- **📤 Partager** : crée un code (`DD1.` + texte) pour la carte du donjon affiché. **📋 Copier** le met dans le presse-papiers.
- **📥 Importer** : colle un code reçu et touche **Importer ce code** ; la carte du donjon affiché est remplacée. Un code invalide est refusé sans rien changer.
- Chaque donjon a sa propre carte, sauvegardée séparément dans le téléphone (localStorage). Rien n'est envoyé sur Internet.

## Son et réglages

Dans l'aide (**?**) :

- **Caméra fixe** : en jeu, le doigt ne fait plus tourner la vue (le zoom à deux doigts reste).
- **Grands boutons** : joystick, attaque, menus et barre de l'éditeur plus grands.

Les réglages sont gardés dans le téléphone. Le son se coupe aussi avec **🔊** en haut.

## Qualité

Auto / Bas / Moyen / Haut. En **Bas** : pas d'ombres portées ni de lumières de torches (flammes et halos seulement). En **Moyen** : ombres 1024 et 3 torches. En **Haut** : ombres 2048 et 5 torches. La qualité Auto choisit selon l'appareil.

## Fichiers

- `index.html`, `styles.css` : interface (jeu + éditeur + partage)
- `sw.js`, `manifest.webmanifest`, `icons/`, `icon.svg` : application hors ligne (cache `julu-donjon-dynamique-v7`)
- `js/main.js` : plateau, caméra, jeu (règles, combat, cheminement, objets), éditeur, sauvegarde, partage
- `js/builders.js` : catalogue des pièces, matériaux
- `js/items.js` : modèles 3D (monstres, objets, décors, chevalier)
- `js/sound.js` : sons et ambiance synthétisés (Web Audio)
- `js/textures.js` : textures procédurales (dalles, murs, table, halo, environnement)
- `js/vendor/three.module.js` : Three.js 0.160, copié dans le dépôt ( aucun CDN, marche sans réseau)

Clés de sauvegarde (localStorage) : `julu-donjon-dynamique-plateau-v1` (cartes), `julu-donjon-dynamique-qualite-v3` (qualité), `julu-donjon-dynamique-aventure-v1` (records), `julu-donjon-dynamique-confort-v1` (son, caméra fixe, grands boutons).

Adresse : https://mickeywillis20-hue.github.io/donjon-dynamique/
