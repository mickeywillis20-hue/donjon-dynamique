// core.js — état partagé, catalogues et petites fonctions utiles.
// Aucune dépendance : tout le jeu « Donjon Dynamique » tient dans ces quelques modules.

export const T = 64; // taille d'une case en pixels du monde

// État global partagé entre les modules (rempli par main.js).
export const App = {
  mode: 'game',            // 'game' | 'editor'
  slot: 0,                 // donjon en cours (0 ou 1)
  quality: 'auto',         // réglage choisi : auto | bas | moyen | haut
  qualityResolved: 'moyen',// réglage appliqué
  dun: null,               // donjon en cours d'édition / de jeu
  base: null,              // toile de fond pré-rendue (sols, murs, décor fixe)
  baseDirty: true,         // la toile de fond doit être reconstruite
  lightDirty: true,        // polygones d'ombre à recalculer
  renderer: null,
  editor: null,
  game: null,
  hintTimer: 0,
  toastTimer: 0,
  saveTimer: 0,
};

/* ---------- Réglages de qualité ---------- */
export const QUALITY = {
  auto:  { label: 'Auto',  dpr: 1.5, lightDown: 3, glow: true,  vignette: true },
  bas:   { label: 'Bas',   dpr: 1,   lightDown: 5, glow: false, vignette: false },
  moyen: { label: 'Moyen', dpr: 1.5, lightDown: 3, glow: true,  vignette: false },
  haut:  { label: 'Haut',  dpr: 2,   lightDown: 2, glow: true,  vignette: true },
};

/* ---------- Sols (calque « cases ») ---------- */
// ch = caractère stocké dans les lignes du donjon.
export const GROUNDS = {
  stone:  { ch: '.', name: 'Dalle',    icon: '⬜', walk: true,  blocksLight: false },
  dirt:   { ch: ',', name: 'Terre',    icon: '🟫', walk: true,  blocksLight: false },
  grass:  { ch: '"', name: 'Herbe',    icon: '🌿', walk: true,  blocksLight: false },
  water:  { ch: '~', name: 'Eau',      icon: '💧', walk: false, blocksLight: false },
  wall:   { ch: '#', name: 'Mur',      icon: '🧱', walk: false, blocksLight: true  },
  door:   { ch: 'd', name: 'Porte',    icon: '🚪', walk: true,  blocksLight: false },
  stairs: { ch: 's', name: 'Escalier', icon: '🪜', walk: true,  blocksLight: false },
  void:   { ch: ' ', name: 'Vide',     icon: '⬛', walk: false, blocksLight: true  },
};
export const GROUND_BY_CH = {};
for (const key in GROUNDS) GROUND_BY_CH[GROUNDS[key].ch] = key;

/* ---------- Objets ---------- */
export const OBJECTS = {
  barrel:       { name: 'Tonneau',          icon: '🛢️', group: 'decor',    solid: true  },
  crate:        { name: 'Caisse',           icon: '📦', group: 'decor',    solid: true  },
  chest:        { name: 'Coffre',           icon: '🧰', group: 'decor',    solid: true  },
  chest_locked: { name: 'Coffre verrouillé',icon: '🔐', group: 'decor',    solid: true  },
  table:        { name: 'Table',            icon: '🪑', group: 'decor',    solid: true  },
  bed:          { name: 'Lit',              icon: '🛏️', group: 'decor',    solid: true  },
  pillar:       { name: 'Pilier',           icon: '🏛️', group: 'decor',    solid: true,  blocksLight: true },
  portcullis:   { name: 'Herse',            icon: '⛓️', group: 'decor',    solid: true,  blocksLight: true },
  trap:         { name: 'Piège à pointes',  icon: '⚔️', group: 'decor',    solid: false },
  goblin:       { name: 'Gobelin',          icon: '👺', group: 'monsters', solid: false },
  skeleton:     { name: 'Squelette',        icon: '💀', group: 'monsters', solid: false },
  bat:          { name: 'Chauve-souris',    icon: '🦇', group: 'monsters', solid: false },
  boss:         { name: 'Boss gardien',     icon: '👹', group: 'monsters', solid: false },
  hero:         { name: 'Héros (départ)',   icon: '🛡️', group: 'special',  solid: false },
  exit:         { name: 'Sortie',           icon: '🌀', group: 'special',  solid: false },
  key:          { name: 'Clé',              icon: '🔑', group: 'special',  solid: false },
  gold:         { name: 'Or',               icon: '💰', group: 'special',  solid: false },
};

/* ---------- Lumières ---------- */
export const LIGHTS = {
  torch:   { name: 'Torche murale',    icon: '🔥', c: '#ffb056', r: 5.5, i: 1.0  },
  brazier: { name: 'Brasero',          icon: '🪔', c: '#ff7f38', r: 6.5, i: 1.15 },
  lantern: { name: 'Lanterne',         icon: '🏮', c: '#ffe08a', r: 4.5, i: 0.9  },
  crystal: { name: 'Cristal magique',  icon: '🔮', c: '#59e0ff', r: 5.5, i: 1.0  },
};
export const LIGHT_COLORS = [
  ['#ffb056', 'Orange'], ['#ffd166', 'Or'], ['#ff5a3c', 'Rouge'], ['#ff6bd6', 'Rose'],
  ['#a06bff', 'Violet'], ['#4f8bff', 'Bleu'], ['#59e0ff', 'Cyan'], ['#58f0a0', 'Vert'], ['#f4f0ff', 'Blanc'],
];

/* ---------- Outils ---------- */
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;

export function hexRgb(hex) {
  let h = String(hex || '#ffffff').replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h, 16);
  if (isNaN(n)) return [255, 255, 255];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgba(hex, a) {
  const c = hexRgb(hex);
  return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
}

// Hasard déterministe par case : la même case donne toujours le même dessin.
export function hash(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + (s || 0) * 2246822519) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return ((h >>> 0) % 100000) / 100000;
}
export function rng(seed) {
  let a = (seed || 1) >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Accès à la grille ---------- */
export function groundAt(dun, x, y) {
  if (!dun || x < 0 || y < 0 || x >= dun.w || y >= dun.h) return ' ';
  return dun.rows[y][x];
}
export function setGround(dun, x, y, ch) {
  if (x < 0 || y < 0 || x >= dun.w || y >= dun.h) return;
  const row = dun.rows[y];
  dun.rows[y] = row.slice(0, x) + ch + row.slice(x + 1);
}
export function groundInfo(ch) {
  return GROUNDS[GROUND_BY_CH[ch] || 'void'];
}
export function objectAt(dun, x, y) {
  if (!dun) return null;
  for (const o of dun.objects) if (o.x === x && o.y === y) return o;
  return null;
}
export function lightAt(dun, x, y) {
  if (!dun) return null;
  for (const l of dun.lights) if (l.x === x && l.y === y) return l;
  return null;
}
export function cloneDun(d) {
  return {
    w: d.w, h: d.h,
    rows: d.rows.slice(),
    lights: d.lights.map(l => ({ t: l.t, x: l.x, y: l.y, c: l.c, r: l.r, i: l.i })),
    objects: d.objects.map(o => ({ t: o.t, x: o.x, y: o.y })),
  };
}
export function serDun(d) {
  return {
    w: d.w, h: d.h,
    rows: d.rows.slice(),
    lights: d.lights.map(l => ({ t: l.t, x: l.x | 0, y: l.y | 0, c: String(l.c), r: +l.r, i: +l.i })),
    objects: d.objects.map(o => ({ t: o.t, x: o.x | 0, y: o.y | 0 })),
  };
}
export function validDun(d) {
  return !!(d && d.w > 3 && d.h > 3 && Array.isArray(d.rows) && d.rows.length === d.h &&
    d.rows.every(r => typeof r === 'string' && r.length === d.w) &&
    Array.isArray(d.lights) && Array.isArray(d.objects));
}
