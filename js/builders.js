// Catalogue des pièces du plateau, matériaux PBR et petits utilitaires de construction.
import * as THREE from 'three';

// size = taille par défaut (échelle appliquée au modèle) · radius = rayon au sol pour le jeu
export const ITEM_TYPES = {
  // --- Jeu ---
  gobelin:          { label: 'Gobelin',          emoji: '👺', size: 0.40, radius: 0.42 },
  squelette:        { label: 'Squelette',        emoji: '💀', size: 0.42, radius: 0.44 },
  chauveSouris:     { label: 'Chauve-souris',    emoji: '🦇', size: 0.40, radius: 0.40 },
  ogre:             { label: 'Ogre (gardien)',   emoji: '👹', size: 0.44, radius: 0.62 },
  roiSquelette:     { label: 'Roi squelette',    emoji: '☠️', size: 0.40, radius: 0.64 },
  necromancien:     { label: 'Nécromancien',     emoji: '🧙', size: 0.40, radius: 0.64 },
  coffre:           { label: 'Coffre',           emoji: '🧰', size: 0.52, radius: 0.50 },
  coffreVerrouille: { label: 'Coffre verrouillé', emoji: '🔐', size: 0.52, radius: 0.50 },
  cle:              { label: 'Clé',              emoji: '🔑', size: 0.44, radius: 0.40 },
  or:               { label: 'Or',               emoji: '💰', size: 0.55, radius: 0.35 },
  piege:            { label: 'Piège',            emoji: '🪤', size: 0.60, radius: 0.45 },
  flecheur:         { label: 'Lance-flèches',    emoji: '🏹', size: 0.55, radius: 0.45 },
  herse:            { label: 'Herse',            emoji: '⛓️', size: 1.00, radius: 0.85 },
  sortie:           { label: 'Sortie',           emoji: '🌀', size: 1.00, radius: 0.70 },
  // --- Pièces du décor ---
  torche:   { label: 'Torche',   emoji: '🔥', size: 1.00, radius: 0.25, light: { color: '#ffb347', radius: 6.0, intensity: 0.95 } },
  pilier:   { label: 'Pilier',   emoji: '🏛️', size: 1.00, radius: 0.35 },
  tonneau:  { label: 'Tonneau',  emoji: '🛢️', size: 1.00, radius: 0.35 },
  caisse:   { label: 'Caisse',   emoji: '📦', size: 1.00, radius: 0.38 },
  os:       { label: 'Os',       emoji: '🦴', size: 1.00, radius: 0.30 },
  statue:   { label: 'Statue',   emoji: '🗿', size: 0.42, radius: 0.42 },
};

export function createMaterials(tex, envMap) {
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ envMap: envMap || null, envMapIntensity: 0.35 }, o));
  const M = {};
  // pierre et bois
  M.stone = std({ map: tex.wall, color: 0xb8c4ca, roughness: 0.92, metalness: 0.02 });
  M.stoneDark = std({ map: tex.wall, color: 0x7d8a92, roughness: 0.95, metalness: 0.02 });
  M.wood = std({ color: 0x6a4527, roughness: 0.86, metalness: 0.0 });
  M.chestWood = std({ color: 0x7a4e2b, roughness: 0.82, metalness: 0.0 });
  M.leather = std({ color: 0x4a3626, roughness: 0.86, metalness: 0.0 });
  // métaux
  M.chrome = std({ color: 0xdfe6ee, metalness: 0.95, roughness: 0.16, envMapIntensity: 1.35 });
  M.steel = std({ color: 0x9aa5b0, metalness: 0.85, roughness: 0.34, envMapIntensity: 1.0 });
  M.darkMetal = std({ color: 0x343a42, metalness: 0.7, roughness: 0.5, envMapIntensity: 0.7 });
  M.trapMetal = std({ color: 0xaab2bb, metalness: 0.9, roughness: 0.3, envMapIntensity: 1.2 });
  M.rust = std({ color: 0x8a7462, metalness: 0.55, roughness: 0.7, envMapIntensity: 0.6 });
  M.gold = std({ color: 0xffc24d, metalness: 0.95, roughness: 0.26, envMapIntensity: 1.6 });
  M.lock = std({ color: 0xffc24d, metalness: 0.95, roughness: 0.28, emissive: 0x5a2a00, emissiveIntensity: 0.5, envMapIntensity: 1.4 });
  // créatures
  M.skinGreen = std({ color: 0x5f8f3a, roughness: 0.75 });
  M.skinOgre = std({ color: 0x7a6a42, roughness: 0.85 });
  M.skin = std({ color: 0xd9a47a, roughness: 0.72 });
  M.bone = std({ color: 0xe8dec4, roughness: 0.68 });
  M.tusks = std({ color: 0xf0e8d0, roughness: 0.6 });
  M.batBody = std({ color: 0x2c2034, roughness: 0.82 });
  M.batWing = std({ color: 0x3d2b4a, roughness: 0.86, side: THREE.DoubleSide });
  M.eye = std({ color: 0xffe066, emissive: 0xffc400, emissiveIntensity: 3.2, roughness: 0.2 });
  M.eyeRed = std({ color: 0xff5030, emissive: 0xff2a10, emissiveIntensity: 3.2, roughness: 0.2 });
  // tissus, lumières, magie
  M.cloth = std({ color: 0x7c1622, roughness: 0.88 });
  M.clothDark = std({ color: 0x3a1e55, roughness: 0.88, side: THREE.DoubleSide });
  M.lampGlow = std({ color: 0xffd28a, emissive: 0xff9a2a, emissiveIntensity: 2.4, roughness: 0.4 });
  M.flame = std({ color: 0xffd166, emissive: 0xff8a1a, emissiveIntensity: 3.4, roughness: 0.3 });
  M.gem = std({ color: 0xffd166, emissive: 0xff9a2a, emissiveIntensity: 2.0, roughness: 0.25, metalness: 0.3 });
  M.portal = std({ color: 0xa47cff, emissive: 0x7a3cff, emissiveIntensity: 2.4, roughness: 0.3 });
  M.portalStone = std({ color: 0x8d84a8, roughness: 0.7, metalness: 0.1, emissive: 0x2a1e4a, emissiveIntensity: 0.6 });
  return M;
}

const GEO = {};
export function geo(key, make) { return GEO[key] || (GEO[key] = make()); }

export function add(parent, geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
