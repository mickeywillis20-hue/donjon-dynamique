# Donjon Dynamique

Un jeu 3D Three.js jouable **et** éditable, fait pour le téléphone de Julu (outils maison).
Même moteur, même monde et même interface que Dynamic Dungeon Editor, avec un vrai jeu de donjon par-dessus.

- Vue de derrière (caméra troisième personne, épaule) : un chevalier au bord d'un chemin forestier, un château, des gobelins, des squelettes, des chauves-souris, un ogre gardien, des lanternes colorées et une lagune.
- Le chevalier marche au joystick ; la caméra tourne au doigt.
- **Jeu** : ramasse la clé 🔑, ouvre les coffres 🧰 (dont un coffre verrouillé 🔐), prends l'or 💰, évite les pièges 🪤, bats les monstres avec l'épée (bouton ⚔️) et vaincs l'ogre 👹 : la herse ⛓️ se lève et la sortie 🌀 s'ouvre. Victoire, défaite, vie, clés, or.
- **Éditeur** (bouton ✏️ Éditeur) : déplace librement chaque élément (monstres, coffres, clés, pièges, herse, sortie, arbres, rochers, murs, tours, donjon, portail, vitraux, phares, dragons, lanternes, statues) : sélection au toucher, glisser sur le plan, rotation, hauteur, échelle, ajout et suppression. Une lanterne sélectionnée montre sa **lumière** : couleur (9 pastilles), rayon, intensité. Elle éclaire vraiment autour d'elle et vacille.
- **Deux donjons** (bouton 🗺️ 1/2 › en haut) : **Le Château** (l'ogre gardien 👹) et **La Crypte de l'Améthyste** (le roi squelette ☠️, un géant d'os couronné). Chacun a sa carte, son boss, sa herse, sa sortie et sa propre sauvegarde.
- Chaque carte éditée est sauvegardée automatiquement dans le téléphone (localStorage). Rien n'est envoyé sur Internet.
- Réglage de qualité **Auto / Bas / Moyen / Haut** ; en **Haut**, tous les effets graphiques sont actifs.

## Les effets graphiques

1. **Bruit procédural** : terrain déformé à plusieurs échelles (collines, rochers, bosses).
2. **Cartes de relief** : normal maps procédurales sur la roche, les troncs, la pierre et les toits.
3. **Rugosité** : armure chrome presque lisse, vitraux vernis, pierre et bois mats.
4. **Occlusion ambiante** : AO précalculée dans les textures + ombres de contact sous le personnage.
5. **Ciel HDRI** : ciel de fin de journée généré, éclairage et reflets par PMREM.
6. **Ombres douces** : soleil bas, ombres longues, filtre doux (PCF doux).
7. **Réflexion planaire** : la lagune est un miroir (2e rendu de la scène depuis sous la surface).
8. **Translucidité** : les vitraux s'illuminent à contre-jour et laissent passer la lumière.
9. **Particules** : poussière et feuilles à chaque pas, étincelles aux combats.
10. **Lumière volumétrique** : faisceaux des phares et rayons du soleil à travers les vitraux.
11. **Flou de mouvement** : accumulation d'images ; le personnage reste net, les bords de la carte filent.
12. **Étalonnage** : ombres froides, lumières chaudes, halo et vignette.
13. **Lanternes vivantes** : chaque lanterne allume une vraie lumière colorée qui vacille (rayon et intensité réglables).

## Fichiers

- `index.html`, `styles.css` : l'interface (mobile-first, en français)
- `js/main.js` : moteur, jeu (monstres, combat, objets), éditeur, post-traitement
- `js/terrain.js`, `js/noise.js` : relief et bruit procédural
- `js/textures.js` : textures, cartes de normales/rugosité/AO, vitraux, ciel HDRI
- `js/builders.js` : matériaux PBR et shaders
- `js/items.js` : modèles 3D des éléments (monstres, coffres, pièges, herse, sortie, décor) et du chevalier
- `sw.js`, `manifest.webmanifest`, `icons/` : installation sur l'écran d'accueil et hors ligne (icônes reprises de Dynamic Dungeon Editor)

Tout est généré procéduralement : aucune image externe, aucun compte, aucun jeton.

Adresse : https://mickeywillis20-hue.github.io/donjon-dynamique/
