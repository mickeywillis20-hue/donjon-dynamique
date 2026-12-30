# Donjon Dynamique

Un plateau de donjon 3D posé sur une table sombre, vu de haut, jouable et éditable au doigt. Outils maison de Julu.

## Ce que tu vois

- **Plateau** : un donjon en dalles de pierre bleu-gris, entouré de murs épais à chapeau clair, avec des salles et des couloirs. Le reste est noir (brouillard sombre).
- **Torches** : des braseros de pierre et de fer avec une flamme qui vacille. Chacun éclaire vraiment autour de lui (halo + lumière colorée) : doré, pourpre, turquoise, etc.
- **Miniatures** : un chevalier à l'armure d'acier (le héros), des gobelins, des squelettes, des chauves-souris, des coffres, une clé, de l'or, des pièges, des piliers, des tonneaux, des caisses, des os, des statues. Deux boss : l'**ogre gardien** 👹 et le **roi squelette** ☠️ (géant d'os couronné, cape pourpre et grande épée).
- **Lumière** : une lumière du dessus, des torches qui éclairent, et des reflets sur le métal (armure, herse, or) grâce à un environnement réfléchissant.

## Deux donjons à finir

Bouton **🗺️ 1/2 ›** en haut : il passe d'un donjon à l'autre.

1. **Le Château** 🏰 — l'ogre gardien 👹. La salle du boss est au nord.
2. **La Crypte de l'Améthyste** 🪦 — le roi squelette ☠️, au sud. Torches pourpres près du boss et de la sortie.

Règles : ramasse la clé 🔑, ouvre les coffres 🧰 (dont un coffre verrouillé 🔐), prends l'or 💰, évite les pièges 🪤, bats les monstres avec l'épée (bouton ⚔️). Tant que le boss vit, la **herse** ⛓️ est fermée et bloque le couloir de la salle du fond. Quand le boss est vaincu, la herse descend sous le sol : entre et touche le **portail de sortie** 🌀 pour gagner. Victoire, défaite, vie, clés, or.

## Commandes

- **Joystick** en bas à gauche (ou ZQSD / WASD / flèches). **⚔️** en bas à droite (ou Espace / F) : le chevalier vise tout seul le monstre le plus proche.
- Glisse un doigt sur le plateau pour tourner la caméra, deux doigts pour zoomer.

## Éditeur

Bouton **✏️ Éditeur** en haut. Style du vrai éditeur : barre d'outils à gauche, panneau bleu nuit à droite, titres orange.

- Touche un objet pour le sélectionner (anneau vert), **glisse-le** au doigt pour le déplacer sur les dalles.
- Panneau **Objet sélectionné** : Rotation, Taille, **Teinte** (couleur), position, et pour une torche : couleur de lumière (9 pastilles), Rayon, Intensité.
- Barre de gauche : 🎯 recentrer, ↺ ↻ tourner, 🗑️ supprimer, ✕ désélectionner.
- **Bibliothèque** : touche une pièce pour l'ajouter au centre de la vue, puis place-la.
- Glisse le fond pour déplacer la vue ; deux doigts pour tourner et zoomer.
- **💾 Sauvegarder** et **↺ Carte de départ** (remet le plateau par défaut du donjon affiché).
- Chaque donjon a sa propre carte, sauvegardée séparément dans le téléphone (localStorage). Rien n'est envoyé sur Internet.

## Qualité

Auto / Bas / Moyen / Haut. En **Bas** : pas d'ombres portées ni de lumières de torches (flammes et halos seulement). En **Moyen** : ombres 1024 et 3 torches. En **Haut** : ombres 2048 et 5 torches. La qualité Auto choisit selon l'appareil.

## Fichiers

- `index.html`, `styles.css` : interface (jeu + éditeur)
- `sw.js`, `manifest.webmanifest`, `icons/`, `icon.svg` : application hors ligne
- `js/main.js` : plateau, caméra, jeu (règles, combat, objets), éditeur, sauvegarde
- `js/builders.js` : catalogue des pièces, matériaux
- `js/items.js` : modèles 3D (monstres, objets, décors, chevalier)
- `js/textures.js` : textures procédurales (dalles, murs, table, halo, environnement)

Trois.js 0.160 est chargé depuis le CDN jsDelivr (mis en cache par le service worker pour le hors ligne).

Adresse : https://mickeywillis20-hue.github.io/donjon-dynamique/
