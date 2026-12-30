// Donjon Dynamique — plateau de donjon 3D vu de haut : jeu, éditeur, deux donjons.
import * as THREE from 'three';
import { ITEM_TYPES, createMaterials } from './builders.js';
import { createItem, createCharacter } from './items.js';
import { makeTextures } from './textures.js';
import { initSound, setSoundEnabled, sfx, setAmbient } from './sound.js';

const SAVE_KEY_MAPS = 'julu-donjon-dynamique-plateau-v1';
const QUALITY_KEY = 'julu-donjon-dynamique-qualite-v3';
const ADV_KEY = 'julu-donjon-dynamique-aventure-v1';
const CONF_KEY = 'julu-donjon-dynamique-confort-v1';
const CELL = 1.6, WALL_H = 1.32, FLOOR_T = 0.34;
const CAM_H = 15.2, CAM_D = 10.8, FOV = 50;

// ------------------------------------------------------------------ Règles du jeu
const MONSTERS = {
  // rapide et faible, fonce au corps à corps
  gobelin:      { label: 'Gobelin',        emoji: '👺', hp: 26,  speed: 2.0,  dmg: 8,  aggro: 6.0, range: 1.05, cd: 1.15, gold: 6,  radius: 0.40, behavior: 'melee' },
  // tire des os à distance et recule si on l'approche
  squelette:    { label: 'Squelette',      emoji: '💀', hp: 34,  speed: 1.55, dmg: 9,  aggro: 7.5, range: 5.0,  minRange: 2.6, cd: 1.9, gold: 8,  radius: 0.42, behavior: 'ranged', bolt: 'bone', boltSpeed: 6.2 },
  // voltige en zigzag
  chauveSouris: { label: 'Chauve-souris',  emoji: '🦇', hp: 16,  speed: 2.6,  dmg: 6,  aggro: 6.8, range: 0.95, cd: 0.95, gold: 5,  radius: 0.38, behavior: 'erratic' },
  // lent, frappe le sol en zone (cercle d'alerte orange)
  ogre:         { label: 'Ogre gardien',   emoji: '👹', hp: 120, speed: 1.30, dmg: 14, aggro: 8.0, range: 1.55, cd: 1.4,  gold: 40, radius: 0.58, boss: true, behavior: 'slam', slamRange: 2.1, slamRadius: 2.5, slamDmg: 18, slamCd: 3.2, slamWindup: 0.6 },
  // épée + salve de trois éclairs pourpres
  roiSquelette: { label: 'Roi squelette',  emoji: '☠️', hp: 150, speed: 1.35, dmg: 18, aggro: 8.5, range: 1.65, cd: 1.4,  gold: 60, radius: 0.60, boss: true, behavior: 'volley', bolt: 'purple', boltSpeed: 5.6, boltDmg: 11 },
  // éclairs + squelettes invoqués
  necromancien: { label: 'Nécromancien',   emoji: '🧙', hp: 170, speed: 1.15, dmg: 12, aggro: 9.0, range: 9.0,  cd: 2.0,  gold: 80, radius: 0.62, boss: true, behavior: 'summon', bolt: 'purple', boltSpeed: 5.4, boltDmg: 12, summonCd: 9.0 }
};
const HERO = { hp: 100, speed: 3.6, radius: 0.40, atkRange: 1.7, atkArc: 0.25, atkDmg: 16, atkCd: 0.42 };
const LIGHT_COLORS = ['#ffb347', '#ffd166', '#ff6b3d', '#ff4d6d', '#c06bff', '#6b8cff', '#4dd0e1', '#7dff8a', '#fff3e2'];

// ------------------------------------------------------------------ Les deux donjons (plateaux)
const T = (c, r, o) => { const a = ['torche', c, r]; if (o) a.push(o); return a; };
const MAP_DEFS = [
  {
    id: 'chateau', name: 'Le Château', emoji: '🏰', bossLabel: "l'ogre gardien 👹",
    W: 25, H: 19,
    rects: [[2, 14, 7, 17], [4, 10, 5, 13], [1, 5, 6, 9], [7, 6, 11, 7], [11, 5, 17, 10], [8, 15, 10, 16], [11, 13, 17, 17], [14, 11, 15, 12], [14, 3, 14, 4], [12, 1, 16, 3]],
    start: [4.5, 15.5],
    items: [
      // torches
      T(2, 15), T(7, 14), T(1, 9), T(6, 5), T(11, 5), T(17, 5), T(11, 10), T(17, 10), T(11, 13), T(17, 17), T(12, 1), T(16, 3), T(4, 12),
      // monstres
      ['gobelin', 12, 15], ['gobelin', 14, 17], ['gobelin', 16, 14], ['gobelin', 12, 8], ['gobelin', 9, 15], ['gobelin', 3, 8],
      ['squelette', 16, 9], ['squelette', 13, 6], ['squelette', 16, 16],
      ['chauveSouris', 9, 6], ['chauveSouris', 16, 6], ['chauveSouris', 14, 12],
      ['ogre', 14, 6],
      // objets
      ['cle', 2, 6], ['coffre', 5, 8], ['coffreVerrouille', 16, 15],
      ['or', 5, 5], ['or', 15, 8], ['or', 13, 17], ['or', 15, 2],
      ['piege', 4, 11], ['piege', 9, 16], ['piege', 15, 11], ['piege', 8, 7],
      // décor
      ['tonneau', 2, 17], ['tonneau', 3, 17], ['tonneau', 6, 9], ['tonneau', 11, 17],
      ['caisse', 7, 17], ['caisse', 1, 5], ['caisse', 17, 13],
      ['pilier', 12, 6], ['pilier', 16, 6], ['pilier', 12, 9], ['pilier', 16, 9],
      ['os', 15, 9], ['os', 14, 14], ['os', 4, 7],
      ['statue', 3, 5], ['statue', 17, 16]
    ],
    herse: [14, 4], sortie: [14, 2]
  },
  {
    id: 'crypte', name: "La Crypte de l'Améthyste", emoji: '🪦', bossLabel: 'le roi squelette ☠️',
    W: 25, H: 19,
    rects: [[10, 15, 14, 17], [12, 11, 13, 14], [8, 7, 16, 10], [4, 8, 7, 9], [1, 6, 4, 11], [17, 8, 20, 9], [21, 6, 23, 11], [12, 4, 12, 6], [8, 1, 16, 3]],
    start: [12, 16],
    items: [
      // torches (couleur améthyste près du roi et de la sortie)
      T(10, 17), T(14, 15), T(8, 7), T(16, 7), T(8, 10), T(16, 10),
      T(1, 6, { light: { color: '#c06bff', radius: 6.5, intensity: 1.0 } }), T(4, 11),
      T(21, 6, { light: { color: '#ff6b3d', radius: 6.5, intensity: 1.0 } }), T(23, 11, { light: { color: '#4dd0e1', radius: 6.5, intensity: 1.0 } }),
      T(8, 1, { light: { color: '#c06bff', radius: 7.0, intensity: 1.05 } }), T(16, 3, { light: { color: '#c06bff', radius: 7.0, intensity: 1.05 } }),
      T(13, 13),
      // monstres
      ['gobelin', 10, 8], ['gobelin', 15, 9], ['gobelin', 2, 9], ['gobelin', 22, 8], ['gobelin', 12, 13],
      ['squelette', 3, 7], ['squelette', 22, 10], ['squelette', 14, 10],
      ['chauveSouris', 13, 12], ['chauveSouris', 5, 8], ['chauveSouris', 19, 9], ['chauveSouris', 2, 10],
      ['roiSquelette', 12, 8],
      // objets
      ['cle', 2, 7], ['coffre', 1, 11], ['coffreVerrouille', 23, 9],
      ['or', 3, 6], ['or', 14, 9], ['or', 22, 6], ['or', 11, 1],
      ['piege', 12, 12], ['piege', 6, 9], ['piege', 19, 8], ['piege', 13, 9],
      // décor
      ['tonneau', 10, 15], ['tonneau', 11, 17], ['tonneau', 23, 7],
      ['caisse', 14, 17], ['caisse', 3, 11], ['caisse', 21, 11],
      ['pilier', 9, 8], ['pilier', 15, 8],
      ['os', 14, 8], ['os', 10, 10], ['os', 22, 9],
      ['statue', 4, 6], ['statue', 23, 8]
    ],
    herse: [12, 5], sortie: [12, 2]
  },
  {
    id: 'labyrinthe', name: 'Le Labyrinthe du Nécromancien', emoji: '🧙', bossLabel: 'le nécromancien 🧙',
    W: 25, H: 19,
    rects: [[10, 15, 14, 17], [12, 13, 12, 14], [5, 10, 19, 12], [2, 8, 4, 12], [20, 8, 22, 12], [12, 7, 12, 9], [8, 4, 16, 6], [12, 3, 12, 3], [10, 1, 14, 2]],
    start: [12, 16],
    items: [
      // torches (couleur pourpre dans la salle du boss et près de la sortie)
      T(10, 17), T(14, 17), T(12, 13), T(5, 10), T(19, 12), T(2, 8), T(4, 12), T(20, 8), T(22, 12),
      T(12, 8), T(8, 4), T(16, 4), T(8, 6), T(16, 6),
      T(10, 1, { light: { color: '#c06bff', radius: 7.0, intensity: 1.05 } }), T(14, 2, { light: { color: '#c06bff', radius: 7.0, intensity: 1.05 } }),
      // monstres
      ['gobelin', 10, 11], ['gobelin', 14, 12], ['gobelin', 3, 9], ['gobelin', 21, 11], ['gobelin', 9, 5], ['gobelin', 15, 5], ['gobelin', 12, 10],
      ['squelette', 6, 10], ['squelette', 18, 12], ['squelette', 8, 6], ['squelette', 16, 6], ['squelette', 11, 4],
      ['chauveSouris', 13, 14], ['chauveSouris', 3, 11], ['chauveSouris', 21, 9], ['chauveSouris', 13, 8], ['chauveSouris', 4, 10],
      ['necromancien', 12, 5],
      // objets
      ['cle', 2, 10], ['coffre', 3, 12], ['coffreVerrouille', 22, 8],
      ['or', 2, 9], ['or', 21, 12], ['or', 9, 4], ['or', 14, 1],
      ['piege', 12, 11], ['piege', 7, 12], ['piege', 17, 10], ['piege', 12, 14], ['piege', 10, 6], ['piege', 14, 6],
      // pièges à déclencheur (flèches)
      ['flecheur', 8, 10], ['flecheur', 16, 12], ['flecheur', 12, 7], ['flecheur', 14, 4],
      // décor
      ['tonneau', 10, 15], ['tonneau', 3, 8], ['tonneau', 21, 12],
      ['caisse', 14, 17], ['caisse', 2, 12], ['caisse', 22, 11],
      ['pilier', 10, 5], ['pilier', 14, 5],
      ['os', 13, 16], ['os', 9, 11], ['os', 15, 11], ['os', 11, 4],
      ['statue', 4, 8], ['statue', 20, 12]
    ],
    herse: [12, 3], sortie: [12, 2]
  }
];
let mapIndex = 0;
const mapStore = MAP_DEFS.map(() => null);
function currentMapInfo() { return MAP_DEFS[mapIndex] || MAP_DEFS[0]; }

// ------------------------------------------------------------------ Qualité
const QUALITIES = {
  bas:   { label: 'Bas',   dpr: 1,   shadows: 0,    lights: 0, effects: 'Dalles texturées, halos de feu, brouillard sombre' },
  moyen: { label: 'Moyen', dpr: 1.5, shadows: 1024, lights: 3, effects: 'Ombres portées, 3 torches qui éclairent et vacillent' },
  haut:  { label: 'Haut',  dpr: 2,   shadows: 2048, lights: 5, effects: 'Ombres douces nettes, 5 torches qui éclairent et vacillent' }
};
let qualityMode = 'auto';
let Q = QUALITIES.haut;
function detectQuality() {
  const mem = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  const touch = matchMedia('(pointer: coarse)').matches;
  if (mem <= 2 || cores <= 2) return 'bas';
  if (touch) return 'moyen';
  return 'haut';
}
function resolveQuality() { return qualityMode === 'auto' ? detectQuality() : qualityMode; }
function loadQuality() { try { const v = localStorage.getItem(QUALITY_KEY); if (v && (v === 'auto' || QUALITIES[v])) qualityMode = v; } catch (e) {} }

// ------------------------------------------------------------------ Aventure (records) et confort
let adv = { best: {} };
let conf = { fixedCam: false, bigUi: false, sound: true };
function loadAdv() {
  try { const raw = localStorage.getItem(ADV_KEY); const o = raw ? JSON.parse(raw) : null; if (o && o.best && typeof o.best === 'object') adv = { best: o.best }; } catch (e) { adv = { best: {} }; }
}
function saveAdv() { try { localStorage.setItem(ADV_KEY, JSON.stringify(adv)); } catch (e) {} }
function loadConf() {
  try {
    const raw = localStorage.getItem(CONF_KEY); const o = raw ? JSON.parse(raw) : null;
    if (o && typeof o === 'object') conf = { fixedCam: !!o.fixedCam, bigUi: !!o.bigUi, sound: o.sound !== false };
  } catch (e) {}
}
function saveConf() { try { localStorage.setItem(CONF_KEY, JSON.stringify(conf)); } catch (e) {} }
// Score d'un donjon : or ramassé + bonus de rapidité (maxi 480 points de temps)
function scoreOf(t, g) { return Math.round(g * 10 + Math.max(0, 240 - t) * 2); }
function totalScore() { let s = 0; for (const d of MAP_DEFS) { const b = adv.best[d.id]; if (b && typeof b.score === 'number') s += b.score; } return s; }
function allDone() { return MAP_DEFS.every(d => adv.best[d.id]); }
function fmtTime(t) { const s = Math.max(0, Math.round(t)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

// ------------------------------------------------------------------ État global
let renderer, scene, camera, canvas;
let tex, M, envRT;
let hemi, dirLight, dirTarget;
const lightPool = [];
let boardGroup, tableMesh, selectionRing;
let grid = null;          // { W, H, floor:Set, walls:[], half:{x,z} }
let char;
const items = [];
let itemSeq = 1;
let selectedId = null;
let mode = 'play';        // 'play' | 'editor'
let elapsed = 0;
const game = { hp: HERO.hp, keys: 0, gold: 0, bossAlive: false, gateOpen: false, gateT: 0, over: false, win: false, atkCd: 0, invuln: 0, hurtT: 0, time: 0, gateSfx: false };
const bolts = [];              // projectiles (os, éclairs, flèches)
const rings = [];              // cercles d'effet au sol (attaque de l'ogre, invocation)
const flow = { dist: new Map(), t: -1 };  // champ de distance jusqu'au héros (cheminement des monstres)
let pendingSummons = [];
const cs = { x: 0, z: 0, yaw: Math.PI, speed: 0, phase: 0, swingT: 0, r: HERO.radius };
const cam = { yaw: 0, zoom: 1, target: new THREE.Vector3(), focus: new THREE.Vector3(), ready: false };
const joy = { x: 0, y: 0, active: false };
const keysDown = new Set();
let hintTimer = 0, hintBase = '';
let ui = {};
let raycaster, groundPlane;
let testing = false;     // partie d'essai lancée depuis l'éditeur
let testCam = null;      // caméra de l'éditeur à retrouver après le test
const undoStack = [];    // états précédents de la carte (annuler la dernière action)
const UNDO_MAX = 40;
let panelUndoOpen = false;

// ------------------------------------------------------------------ Outils grille / monde
function c2w(c, r) { const d = currentMapInfo(); return { x: (c - (d.W - 1) / 2) * CELL, z: (r - (d.H - 1) / 2) * CELL }; }
function buildGrid(def) {
  const floor = new Set();
  for (const [x0, z0, x1, z1] of def.rects) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) floor.add(x + ',' + z);
  const walls = [];
  for (let x = -1; x <= def.W; x++) for (let z = -1; z <= def.H; z++) {
    if (floor.has(x + ',' + z)) continue;
    let adj = false;
    for (let dx = -1; dx <= 1 && !adj; dx++) for (let dz = -1; dz <= 1; dz++) {
      if (!dx && !dz) continue;
      if (floor.has((x + dx) + ',' + (z + dz))) { adj = true; break; }
    }
    if (adj) walls.push([x, z]);
  }
  return { W: def.W, H: def.H, floor, walls };
}
function cellOf(x, z) { return { c: Math.floor(x / CELL + grid.W / 2), r: Math.floor(z / CELL + grid.H / 2) }; }
function isFloorAt(x, z) {
  if (!grid) return false;
  const { c, r } = cellOf(x, z);
  if (c < 0 || r < 0 || c >= grid.W || r >= grid.H) return false;
  return grid.floor.has(c + ',' + r);
}
function herseBlock(e, x, z, pad) {
  const horiz = Math.abs(Math.cos(e.rotY)) > 0.5;
  const hw = horiz ? 0.98 : 0.55, hd = horiz ? 0.55 : 0.98;
  return Math.abs(x - e.x) < hw + pad && Math.abs(z - e.z) < hd + pad;
}
function solidPoint(x, z, pad = 0) {
  if (!isFloorAt(x, z)) return true;
  if (!game.gateOpen) for (const e of items) if (e.type === 'herse' && herseBlock(e, x, z, pad)) return true;
  return false;
}
function canStand(x, z, r) {
  if (solidPoint(x, z, r * 0.45)) return false;
  return !solidPoint(x + r, z, r * 0.45) && !solidPoint(x - r, z, r * 0.45) && !solidPoint(x, z + r, r * 0.45) && !solidPoint(x, z - r, r * 0.45);
}
function tryMove(o, dx, dz, r) {
  let moved = false;
  if (dx !== 0 && canStand(o.x + dx, o.z, r)) { o.x += dx; moved = true; }
  if (dz !== 0 && canStand(o.x, o.z + dz, r)) { o.z += dz; moved = true; }
  return moved;
}
function clampToBoard(x, z) {
  const hx = grid.W * CELL / 2, hz = grid.H * CELL / 2;
  return { x: Math.max(-hx + 0.3, Math.min(hx - 0.3, x)), z: Math.max(-hz + 0.3, Math.min(hz - 0.3, z)) };
}

// ------------------------------------------------------------------ Plateau 3D
function disposeBoard() {
  if (!boardGroup) return;
  boardGroup.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
  scene.remove(boardGroup);
  boardGroup = null;
}
function buildBoard(def) {
  disposeBoard();
  grid = buildGrid(def);
  boardGroup = new THREE.Group();
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const rand = (() => { let s = 12345; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; })();

  // sol : dalles
  const matFloor = new THREE.MeshStandardMaterial({ map: tex.floor, color: 0xffffff, roughness: 0.8, metalness: 0.06, envMap: envRT.texture, envMapIntensity: 0.25 });
  const floorGeo = new THREE.BoxGeometry(CELL - 0.05, FLOOR_T, CELL - 0.05);
  const floorMesh = new THREE.InstancedMesh(floorGeo, matFloor, grid.floor.size);
  let i = 0;
  for (const key of grid.floor) {
    const [c, r] = key.split(',').map(Number);
    const w = c2w(c, r);
    dummy.position.set(w.x, -FLOOR_T / 2, w.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    floorMesh.setMatrixAt(i, dummy.matrix);
    const b = 0.80 + rand() * 0.24; const hue = 0.53 + (rand() - 0.5) * 0.05; const sat = 0.10 + rand() * 0.10;
    col.setHSL(hue, sat, 0.5).multiplyScalar(b); col.setRGB(col.r * 2, col.g * 2, col.b * 2);
    // couleur proche du blanc, légèrement teintée, pour moduler la texture
    col.setRGB(0.93 + (rand() - 0.5) * 0.12 + (hue - 0.53) * 0.8, 0.95 + (rand() - 0.5) * 0.10, 0.97 + (rand() - 0.5) * 0.10);
    floorMesh.setColorAt(i, col);
    i++;
  }
  floorMesh.instanceMatrix.needsUpdate = true; if (floorMesh.instanceColor) floorMesh.instanceColor.needsUpdate = true;
  floorMesh.receiveShadow = true;
  boardGroup.add(floorMesh);

  // murs : corps + chapeau clair
  const matWall = new THREE.MeshStandardMaterial({ map: tex.wall, color: 0x8fa3ad, roughness: 0.9, metalness: 0.04, envMap: envRT.texture, envMapIntensity: 0.2 });
  const matCap = new THREE.MeshStandardMaterial({ map: tex.cap, color: 0xffffff, roughness: 0.72, metalness: 0.06, envMap: envRT.texture, envMapIntensity: 0.35 });
  const nW = grid.walls.length;
  const wallGeo = new THREE.BoxGeometry(CELL, WALL_H, CELL);
  const capGeo = new THREE.BoxGeometry(CELL - 0.16, 0.16, CELL - 0.16);
  const wallMesh = new THREE.InstancedMesh(wallGeo, matWall, nW);
  const capMesh = new THREE.InstancedMesh(capGeo, matCap, nW);
  i = 0;
  for (const [c, r] of grid.walls) {
    const w = c2w(c, r);
    dummy.position.set(w.x, WALL_H / 2 - 0.04, w.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    wallMesh.setMatrixAt(i, dummy.matrix);
    const b1 = 0.86 + rand() * 0.16; col.setRGB(b1, b1, b1); wallMesh.setColorAt(i, col);
    dummy.position.set(w.x, WALL_H + 0.06, w.z); dummy.updateMatrix();
    capMesh.setMatrixAt(i, dummy.matrix);
    const b2 = 0.90 + rand() * 0.14; col.setRGB(b2, b2 * 0.99, b2 * 0.97); capMesh.setColorAt(i, col);
    i++;
  }
  wallMesh.instanceMatrix.needsUpdate = true; if (wallMesh.instanceColor) wallMesh.instanceColor.needsUpdate = true;
  capMesh.instanceMatrix.needsUpdate = true; if (capMesh.instanceColor) capMesh.instanceColor.needsUpdate = true;
  wallMesh.castShadow = true; wallMesh.receiveShadow = true; capMesh.castShadow = true; capMesh.receiveShadow = true;
  boardGroup.add(wallMesh, capMesh);

  // table sombre
  const matTable = new THREE.MeshStandardMaterial({ map: tex.table, color: 0xaab4bc, roughness: 0.95, metalness: 0.0 });
  tableMesh = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), matTable);
  tableMesh.rotation.x = -Math.PI / 2; tableMesh.position.y = -FLOOR_T - 0.03; tableMesh.receiveShadow = true;
  boardGroup.add(tableMesh);

  scene.add(boardGroup);
}

// ------------------------------------------------------------------ Objets (items)
function applyTint(entry) {
  const tint = entry.tint && entry.tint !== '#ffffff' ? new THREE.Color(entry.tint) : null;
  entry.group.traverse(o => {
    if (!o.isMesh || !o.material || !o.material.color) return;
    if (o.userData.origMat === undefined) { o.userData.origMat = o.material; o.userData.origColor = o.material.color.getHex(); }
    if (tint) {
      if (!o.userData.tintMat) { o.userData.tintMat = o.userData.origMat.clone(); }
      o.material = o.userData.tintMat;
      o.material.color.setHex(o.userData.origColor).multiply(tint);
    } else {
      o.material = o.userData.origMat;
    }
  });
}
function applyTransform(entry) {
  const info = ITEM_TYPES[entry.type];
  entry.group.position.set(entry.x, 0, entry.z);
  entry.group.rotation.y = entry.rotY;
  entry.group.scale.setScalar((info.size || 1) * entry.scale);
}
function makeGlow(color, size, y) {
  const mat = new THREE.SpriteMaterial({ map: tex.glow, color: new THREE.Color(color), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85 });
  const sp = new THREE.Sprite(mat); sp.scale.set(size, size, 1); sp.position.y = y; sp.renderOrder = 3;
  return sp;
}
// Barre de vie au-dessus des monstres (sprite collé à la caméra)
const BAR_H = { gobelin: 2.4, squelette: 2.65, chauveSouris: 2.95, ogre: 4.5, roiSquelette: 5.2, necromancien: 4.2 };
function makeHpBar(entry, m) {
  if (!BAR_H[entry.type] || typeof document === 'undefined') return;
  const c = document.createElement('canvas'); c.width = 64; c.height = 10;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false }));
  sp.renderOrder = 8; sp.visible = false;
  const big = !!m.boss; sp.scale.set(big ? 1.5 : 0.85, big ? 0.19 : 0.12, 1);
  scene.add(sp);
  entry.bar = sp; entry.barCanvas = c; entry.barTex = t; entry.barDrawn = -1; entry.barY = BAR_H[entry.type];
}
function drawHpBar(entry) {
  if (!entry.bar) return;
  const f = Math.max(0, Math.min(1, entry.hp / entry.maxHp));
  if (entry.barDrawn === f) return;
  entry.barDrawn = f;
  const g = entry.barCanvas.getContext('2d');
  g.clearRect(0, 0, 64, 10);
  g.fillStyle = 'rgba(6,10,14,0.86)'; g.fillRect(0, 0, 64, 10);
  g.fillStyle = '#241010'; g.fillRect(2, 2, 60, 6);
  g.fillStyle = f > 0.5 ? '#7dff8a' : f > 0.25 ? '#ffd166' : '#ff5c5c';
  g.fillRect(2, 2, 60 * f, 6);
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, 63, 9);
  entry.barTex.needsUpdate = true;
}
function removeBar(entry) {
  if (entry.bar) { scene.remove(entry.bar); entry.bar.material.dispose(); entry.barTex.dispose(); entry.bar = null; }
}
function addItem(type, x, z, rotY = 0, scale = 1, id = null, silent = false, light = null, tint = null) {
  const info = ITEM_TYPES[type]; if (!info) return null;
  const g = createItem(type, M);
  if (id) { const mm = /^i(\d+)$/.exec(id); if (mm) itemSeq = Math.max(itemSeq, Number(mm[1]) + 1); }
  const entry = {
    id: id || ('i' + (itemSeq++)), type, x, z, rotY, scale,
    tint: tint || null, light: null, group: g,
    phase: Math.random() * 6.28, swingT: 0, cd: 0, alive: true, opened: false, taken: false, aggro: false,
    wanderT: 1 + Math.random() * 3, tx: x, tz: z, home: { x, z }, glow: null, radius: info.radius || 0.4
  };
  g.userData.itemId = entry.id;
  g.scale.setScalar((info.size || 1) * scale);
  g.position.set(x, 0, z); g.rotation.y = rotY;
  const anim = g.userData.anim || {};
  if (type === 'torche' || type === 'sortie') {
    const c = type === 'torche' ? ((light && light.color) || info.light.color) : '#a47cff';
    entry.glow = makeGlow(c, type === 'torche' ? 1.9 : 2.0, type === 'torche' ? 1.0 : 0.9);
    g.add(entry.glow);
  }
  if (type === 'torche') {
    const ld = light || info.light;
    entry.light = { color: ld.color, radius: ld.radius, intensity: ld.intensity };
  }
  const m = MONSTERS[type];
  if (m) {
    entry.hp = m.hp; entry.maxHp = m.hp; entry.cd = 0.5 + Math.random() * 0.7;
    entry.radius = Math.max(entry.radius, m.radius || 0);
    entry.slamT = 0; entry.slamCd = 1.2 + Math.random(); entry.summonCd = 3.0 + Math.random() * 2; entry.volleyCd = 0;
  }
  if (type === 'flecheur') { entry.cd = 1.0; }
  scene.add(g);
  items.push(entry);
  if (m) makeHpBar(entry, m);
  if (tint) applyTint(entry);
  if (!silent) autosave();
  return entry;
}
function removeItem(entry) {
  const i = items.indexOf(entry); if (i >= 0) items.splice(i, 1);
  scene.remove(entry.group);
  removeBar(entry);
  if (selectedId === entry.id) selectItem(null);
  autosave();
}

// ------------------------------------------------------------------ Carte par défaut / sauvegarde
function buildMap(i) {
  const def = MAP_DEFS[i];
  const out = [];
  for (const it of def.items) {
    const type = it[0], c = it[1], r = it[2], o = (it[3] && typeof it[3] === 'object') ? it[3] : {};
    const w = c2w(c, r);
    const e = { type, x: +w.x.toFixed(3), z: +w.z.toFixed(3), rotY: o.rotY || 0, scale: 1 };
    if (o.tint) e.tint = o.tint;
    if (o.light) e.light = o.light; else if (ITEM_TYPES[type].light) e.light = Object.assign({}, ITEM_TYPES[type].light);
    out.push(e);
  }
  const hw = c2w(def.herse[0], def.herse[1]);
  out.push({ type: 'herse', x: +hw.x.toFixed(3), z: +hw.z.toFixed(3), rotY: 0, scale: 1 });
  const sw = c2w(def.sortie[0], def.sortie[1]);
  out.push({ type: 'sortie', x: +sw.x.toFixed(3), z: +sw.z.toFixed(3), rotY: 0, scale: 1 });
  return out;
}
function mapData() {
  return {
    v: 1,
    items: items.filter(e => !e.temp).map(e => {
      const o = { id: e.id, type: e.type, x: +e.x.toFixed(3), z: +e.z.toFixed(3), rotY: +e.rotY.toFixed(3), scale: +e.scale.toFixed(3) };
      if (e.tint) o.tint = e.tint;
      if (e.light) o.light = { color: e.light.color, radius: e.light.radius, intensity: e.light.intensity };
      return o;
    })
  };
}
function syncCurrentMap() { mapStore[mapIndex] = mapData(); }
function validItems(arr) { return Array.isArray(arr) && arr.length > 0; }
function loadMaps() {
  let saved = null;
  try { const raw = localStorage.getItem(SAVE_KEY_MAPS); if (raw) saved = JSON.parse(raw); } catch (e) { saved = null; }
  for (let i = 0; i < MAP_DEFS.length; i++) {
    const m = saved && saved.v === 1 && Array.isArray(saved.maps) ? saved.maps[i] : null;
    mapStore[i] = (m && validItems(m.items)) ? { v: 1, items: m.items } : { v: 1, items: buildMap(i) };
  }
  const act = saved && typeof saved.active === 'number' ? Math.floor(saved.active) : 0;
  mapIndex = Math.max(0, Math.min(MAP_DEFS.length - 1, act));
}
function applyMapItems() {
  for (const e of [...items]) { scene.remove(e.group); removeBar(e); }
  items.length = 0; selectedId = null;
  clearFx();
  const data = mapStore[mapIndex];
  if (data && Array.isArray(data.items)) {
    for (const it of data.items) {
      if (!it || !ITEM_TYPES[it.type]) continue;
      const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
      addItem(it.type, num(it.x, 0), num(it.z, 0), num(it.rotY, 0), clamp(num(it.scale, 1), 0.4, 3), it.id || null, true, it.light || null, it.tint || null);
    }
  }
  selectItem(null);
}
let saveTimer = null;
function autosave() { if (saveTimer) clearTimeout(saveTimer); saveTimer = setTimeout(() => saveNow(true), 350); }
function saveNow(quiet) {
  try {
    syncCurrentMap();
    localStorage.setItem(SAVE_KEY_MAPS, JSON.stringify({ v: 1, active: mapIndex, maps: mapStore }));
    if (!quiet) flashStatus('💾 Sauvegardé sur ce téléphone ✓');
  } catch (e) { flashStatus('⚠️ Sauvegarde impossible'); }
}
function flashStatus(txt) {
  if (!ui.edStatus) return;
  ui.edStatus.textContent = txt; ui.edStatus.classList.add('flash');
  setTimeout(() => { if (ui.edStatus) { ui.edStatus.textContent = 'Les modifications sont sauvegardées sur ce téléphone'; ui.edStatus.classList.remove('flash'); } }, 1800);
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

// ------------------------------------------------------------------ Jeu : HUD, objectif, fin
function currentMap() { return currentMapInfo(); }
function objectiveText() {
  const info = currentMapInfo();
  const pre = testing ? '🧪 Test — ' : '';
  if (game.win) return pre + '🏆 Victoire ! Tu as traversé la sortie : ' + info.name + '.';
  if (game.gateOpen) return pre + '🌀 La herse est ouverte : entre dans la salle du fond et prends la sortie !';
  return pre + '⚔️ Bats les monstres, trouve la clé 🔑, ouvre les coffres et vaincs ' + info.bossLabel + ' pour ouvrir la herse.';
}
function setHint(txt) { ui.hint.textContent = txt; }
function hintOnce(msg) {
  const now = performance.now();
  if (hintOnce.msg === msg && now - hintOnce.t < 3200) return;
  hintOnce.msg = msg; hintOnce.t = now;
  setHint(msg);
  if (hintTimer) clearTimeout(hintTimer);
  hintTimer = setTimeout(() => { hintTimer = 0; if (!game.over) setHint(objectiveText()); }, 2800);
}
function updateHud() {
  const pct = Math.max(0, Math.round(game.hp / HERO.hp * 100));
  ui.hpFill.style.width = pct + '%';
  ui.hpTxt.textContent = Math.max(0, Math.round(game.hp));
  ui.keysTxt.textContent = game.keys;
  ui.goldTxt.textContent = game.gold;
}
function openChest(e) { const a = e.group.userData.anim; if (a && a.lid) a.lid.rotation.x = -1.95; }
function closeChest(e) { const a = e.group.userData.anim; if (a && a.lid) a.lid.rotation.x = 0; }
function updateGateVisual() {
  for (const e of items) {
    if (e.type !== 'herse') continue;
    const a = e.group.userData.anim;
    if (a && a.bars) a.bars.position.y = -game.gateT * 1.95;
  }
}
function flashHurt() {
  if (!ui.dmg) return;
  ui.dmg.classList.add('show');
  clearTimeout(flashHurt.t);
  flashHurt.t = setTimeout(() => ui.dmg.classList.remove('show'), 170);
}
function hitHero(dmg) {
  if (game.over || game.invuln > 0) return false;
  game.hp = Math.max(0, game.hp - dmg);
  game.invuln = 0.8; game.hurtT = 0.3;
  flashHurt(); updateHud();
  if (game.hp <= 0) loseGame();
  return true;
}
function showEnd(ico, title, txt, showNext) {
  ui.endIco.textContent = ico; ui.endTitle.textContent = title; ui.endTxt.textContent = txt;
  ui.btnNext.classList.toggle('hidden', !showNext);
  if (showNext) {
    const next = MAP_DEFS[mapIndex + 1];
    ui.btnNext.textContent = '▶ ' + next.emoji + ' ' + next.name;
  }
  ui.end.classList.remove('hidden');
  game.over = true;
}
function winGame() {
  if (game.over) return;
  game.win = true;
  sfx('win');
  const info = currentMapInfo();
  const t = game.time, g = game.gold, sc = scoreOf(t, g);
  if (testing) {
    showEnd('🏆', 'Victoire ! (test)', '🧪 Test de ta carte réussi : ' + info.name + '.\n⏱️ Temps : ' + fmtTime(t) + '  ·  💰 Or : ' + g + '  ·  ⭐ Score : ' + sc + ' (non enregistré)\nTouche ✏️ Éditeur pour revenir à ta carte.', false);
    return;
  }
  const prev = adv.best[info.id];
  const record = !prev || sc > prev.score;
  if (record) { adv.best[info.id] = { time: +t.toFixed(1), gold: g, score: sc }; saveAdv(); }
  let txt = 'Tu as vaincu ' + info.bossLabel + ' et traversé la sortie : ' + info.name + '.';
  txt += '\n⏱️ Temps : ' + fmtTime(t) + '  ·  💰 Or : ' + g + '  ·  ⭐ Score : ' + sc + (record ? '  (nouveau record !)' : '  (record : ' + prev.score + ')');
  txt += '\n🏆 Score total de l\'aventure : ' + totalScore() + (allDone() ? ' — Aventure terminée !' : ' / ' + MAP_DEFS.length + ' donjons');
  showEnd('🏆', 'Victoire !', txt, mapIndex + 1 < MAP_DEFS.length);
}
function loseGame() {
  if (game.over) return;
  game.win = false;
  sfx('lose');
  if (testing) {
    showEnd('💀', 'Défaite… (test)', '🧪 Test de ta carte : ' + currentMapInfo().name + '. Touche 🔄 Rejouer pour réessayer, ou ✏️ Éditeur pour modifier ta carte.', false);
    return;
  }
  showEnd('💀', 'Défaite…', 'Tu es tombé dans ' + currentMapInfo().name + '. Réessaie : les monstres et les pièges ne t\'attendent pas !', false);
}
function toast(msg) {
  if (!ui.toast) return;
  ui.toast.textContent = msg; ui.toast.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => ui.toast.classList.remove('show'), 2600);
}

// remet le plateau dans son état de départ : monstres vivants à leur place, coffres fermés, objets visibles
function resetWorldObjects() {
  clearFx();
  game.gateOpen = false; game.gateT = 0; game.bossAlive = false;
  updateGateVisual();
  // enlève les squelettes invoqués par le nécromancien
  for (const e of [...items]) {
    if (!e.temp) continue;
    const i = items.indexOf(e); if (i >= 0) items.splice(i, 1);
    scene.remove(e.group); removeBar(e);
    if (selectedId === e.id) selectItem(null);
  }
  // remet les objets de jeu à zéro
  for (const e of items) {
    const m = MONSTERS[e.type];
    if (m) { e.alive = true; e.hp = m.hp; e.maxHp = m.hp; e.aggro = false; e.cd = 0.5 + Math.random() * 0.7; e.swingT = 0; e.x = e.home.x; e.z = e.home.z; e.tx = e.x; e.tz = e.z; e.group.visible = true; applyTransform(e); e.slamT = 0; e.slamCd = 1.2 + Math.random(); e.summonCd = 3.0 + Math.random() * 2; e.barDrawn = -1; if (e.bar) e.bar.visible = false; }
    else if (e.type === 'cle' || e.type === 'or') { e.taken = false; e.group.visible = true; }
    else if (e.type === 'coffre' || e.type === 'coffreVerrouille') { e.opened = false; closeChest(e); }
    else if (e.type === 'piege') { e.cd = 0; }
    else if (e.type === 'flecheur') { e.cd = 1.0; }
    if (m && m.boss) { game.bossAlive = true; }
  }
  if (!game.bossAlive) game.gateOpen = true;
  updateGateVisual();
}

function startRun() {
  const def = currentMapInfo();
  const st = c2w(def.start[0], def.start[1]);
  cs.x = st.x; cs.z = st.z; cs.yaw = Math.PI; cs.speed = 0; cs.swingT = 0; cs.phase = 0;
  game.hp = HERO.hp; game.keys = 0; game.gold = 0; game.atkCd = 0; game.invuln = 0.6; game.over = false; game.win = false;
  game.gateOpen = false; game.gateT = 0; game.bossAlive = false; game.time = 0; game.gateSfx = false;
  resetWorldObjects();
  ui.end.classList.add('hidden');
  ui.dmg.classList.remove('show');
  if (mode === 'editor') setMode('play');
  setHint(objectiveText());
  updateHud();
  cam.target.set(cs.x, 0, cs.z);
  if (!cam.ready) { cam.focus.set(cs.x, 0, cs.z); cam.ready = true; }
}

// ------------------------------------------------------------------ Combat
function damageMonster(e, dmg) {
  const m = MONSTERS[e.type]; if (!m || !e.alive) return;
  e.hp -= dmg; e.aggro = true; e.swingT = Math.max(e.swingT, 0.18);
  sfx(m.boss ? 'bossHit' : 'hit');
  if (e.hp <= 0) {
    e.alive = false; e.hp = 0; e.group.visible = false; e.slamT = 0;
    if (e.bar) e.bar.visible = false;
    game.gold += m.gold;
    sfx('kill');
    toast(m.boss ? '☠️ ' + m.label + ' vaincu ! La herse s\'ouvre ⛓️.' : m.emoji + ' ' + m.label + ' vaincu ! +' + m.gold + ' or');
    updateHud();
    if (m.boss) {
      // les squelettes invoqués par le nécromancien tombent en poussière
      if (e.type === 'necromancien') {
        for (const o of items) if (o.temp && o.alive) { o.alive = false; o.group.visible = false; if (o.bar) o.bar.visible = false; }
      }
      let anyBoss = false;
      for (const o of items) { const om = MONSTERS[o.type]; if (om && om.boss && o.alive) anyBoss = true; }
      if (!anyBoss) { game.bossAlive = false; game.gateOpen = true; sfx('gate'); }
    }
  }
}
function doAttack() {
  if (mode !== 'play' || game.over) return;
  if (game.atkCd > 0) return;
  game.atkCd = HERO.atkCd; cs.swingT = 0.28; sfx('swing');
  // visée automatique vers le monstre le plus proche
  let best = null, bd = 2.5;
  for (const e of items) {
    const m = MONSTERS[e.type]; if (!m || !e.alive) continue;
    const d = Math.hypot(e.x - cs.x, e.z - cs.z) - (m.radius || 0);
    if (d < bd) { bd = d; best = e; }
  }
  if (best) cs.yaw = Math.atan2(best.x - cs.x, best.z - cs.z);
  const fx = Math.sin(cs.yaw), fz = Math.cos(cs.yaw);
  for (const e of items) {
    const m = MONSTERS[e.type]; if (!m || !e.alive) continue;
    const dx = e.x - cs.x, dz = e.z - cs.z; const d = Math.hypot(dx, dz);
    if (d > HERO.atkRange + (m.radius || 0)) continue;
    const dot = d > 0.01 ? (dx * fx + dz * fz) / d : 1;
    if (dot < HERO.atkArc) continue;
    damageMonster(e, HERO.atkDmg);
    // petit recul
    if (e.alive && d > 0.05) { const kb = 0.22; if (canStand(e.x + dx / d * kb, e.z + dz / d * kb, (m.radius || 0.4))) { e.x += dx / d * kb; e.z += dz / d * kb; applyTransform(e); } }
  }
}

// ------------------------------------------------------------------ Cheminement (BFS), projectiles, cercles d'effet
function computeFlow() {
  flow.dist = new Map();
  if (!grid) { flow.t = elapsed; return; }
  const hc = cellOf(cs.x, cs.z);
  const sk = hc.c + ',' + hc.r;
  if (!grid.floor.has(sk)) { flow.t = elapsed; return; }
  flow.dist.set(sk, 0);
  const q = [[hc.c, hc.r]];
  for (let qi = 0; qi < q.length; qi++) {
    const c = q[qi][0], r = q[qi][1], d = flow.dist.get(c + ',' + r);
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc, nr = r + dr, nk = nc + ',' + nr;
      if (flow.dist.has(nk) || !grid.floor.has(nk)) continue;
      let blocked = false;
      if (!game.gateOpen) {
        // herse fermée : on teste plusieurs points entre les deux cases
        for (const t of [0.25, 0.5, 0.75]) {
          const w = c2w(c + dc * t, r + dr * t);
          if (solidPoint(w.x, w.z, 0.02)) { blocked = true; break; }
        }
      }
      if (blocked) continue;
      flow.dist.set(nk, d + 1); q.push([nc, nr]);
    }
  }
  flow.t = elapsed;
}
function flowDir(e) {
  const hc = cellOf(e.x, e.z);
  const cur = flow.dist.get(hc.c + ',' + hc.r);
  if (cur === undefined) return null;
  if (cur <= 0) {
    // même case que le héros : on vise le héros directement
    const dx = cs.x - e.x, dz = cs.z - e.z, l = Math.hypot(dx, dz);
    return l > 0.01 ? { x: dx / l, z: dz / l } : null;
  }
  let best = cur, bx = 0, bz = 0;
  for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const v = flow.dist.get((hc.c + dc) + ',' + (hc.r + dr));
    if (v !== undefined && v < best) {
      best = v; const w = c2w(hc.c + dc, hc.r + dr);
      bx = w.x - e.x; bz = w.z - e.z;
    }
  }
  const l = Math.hypot(bx, bz);
  return l > 0.001 ? { x: bx / l, z: bz / l } : null;
}
// avance vers (dirX, dirZ) ; si un mur ou la herse bloque, suit le chemin BFS
function chaseMove(e, dirX, dirZ, speed, dt, rad) {
  const sp = speed * dt;
  let moved = tryMove(e, dirX * sp, dirZ * sp, rad);
  if (!moved) {
    const fd = flowDir(e);
    if (fd) moved = tryMove(e, fd.x * sp, fd.z * sp, rad);
  }
  if (!moved) {
    // petit pas de côté pour se décaler d'un coin de mur
    const a = e.phase + elapsed * 1.7;
    tryMove(e, Math.cos(a) * sp * 0.8, Math.sin(a) * sp * 0.8, rad);
  }
  return moved;
}
let boltBoneGeo = null, boltArrowGeo = null, boltOrbGeo = null, boltPurpleMat = null, ringGeo = null;
function spawnBolt(kind, x, z, angle, speed, dmg) {
  let mesh;
  const y = kind === 'bone' ? 0.75 : kind === 'arrow' ? 0.55 : 0.8;
  if (kind === 'bone') {
    if (!boltBoneGeo) boltBoneGeo = new THREE.SphereGeometry(0.1, 6, 5);
    mesh = new THREE.Mesh(boltBoneGeo, M.bone); mesh.scale.set(0.75, 0.75, 2.3);
  } else if (kind === 'arrow') {
    if (!boltArrowGeo) boltArrowGeo = new THREE.ConeGeometry(0.07, 0.5, 6).rotateX(Math.PI / 2);
    mesh = new THREE.Mesh(boltArrowGeo, M.trapMetal);
  } else {
    if (!boltOrbGeo) boltOrbGeo = new THREE.IcosahedronGeometry(0.13, 1);
    if (!boltPurpleMat) boltPurpleMat = new THREE.MeshBasicMaterial({ color: 0xc06bff });
    mesh = new THREE.Mesh(boltOrbGeo, boltPurpleMat);
  }
  mesh.rotation.y = angle;
  mesh.position.set(x, y, z);
  scene.add(mesh);
  bolts.push({ mesh, x, z, y, vx: Math.sin(angle) * speed, vz: Math.cos(angle) * speed, life: 2.6, dmg, kind });
}
function updateBolts(dt) {
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i]; b.life -= dt;
    b.x += b.vx * dt; b.z += b.vz * dt;
    b.mesh.position.set(b.x, b.y + 0.05 * Math.sin(elapsed * 18 + i), b.z);
    let dead = b.life <= 0;
    if (!dead && solidPoint(b.x, b.z, 0.02)) dead = true;
    if (!dead && !game.over && mode === 'play') {
      const d = Math.hypot(cs.x - b.x, cs.z - b.z);
      if (d < 0.5) { if (hitHero(b.dmg)) sfx('hurt'); dead = true; }
    }
    if (dead) { scene.remove(b.mesh); bolts.splice(i, 1); }
  }
}
function spawnRing(x, z, radius, dur, color, startR) {
  if (!ringGeo) ringGeo = new THREE.RingGeometry(0.86, 1.0, 40);
  const mesh = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, 0.07, z); mesh.scale.setScalar(startR || 0.25); mesh.renderOrder = 5;
  scene.add(mesh);
  rings.push({ mesh, x, z, radius, dur, t: 0, startR: startR || 0.25 });
}
function updateRings(dt) {
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i]; r.t += dt;
    const k = Math.min(1, r.t / r.dur);
    const e = 1 - (1 - k) * (1 - k);
    r.mesh.scale.setScalar(r.startR + (r.radius - r.startR) * e);
    r.mesh.material.opacity = (1 - k * 0.85) * 0.85;
    if (k >= 1) { scene.remove(r.mesh); r.mesh.material.dispose(); rings.splice(i, 1); }
  }
}
function clearFx() {
  for (const b of bolts) scene.remove(b.mesh);
  bolts.length = 0;
  for (const r of rings) { scene.remove(r.mesh); r.mesh.material.dispose(); }
  rings.length = 0;
  pendingSummons = [];
  flow.dist = new Map(); flow.t = -1;
}
function updateMonsterBars() {
  for (const e of items) {
    if (!e.bar) continue;
    const m = MONSTERS[e.type];
    const show = mode === 'play' && !game.over && !!m && e.alive && e.hp < e.maxHp;
    e.bar.visible = show;
    if (!show) continue;
    const info = ITEM_TYPES[e.type];
    e.bar.position.set(e.x, e.barY * e.group.scale.y / (info.size || 1), e.z);
    drawHpBar(e);
  }
}

// ------------------------------------------------------------------ Mise à jour du jeu
function updateGame(dt) {
  // timers et chrono
  game.time += dt;
  game.atkCd = Math.max(0, game.atkCd - dt);
  game.invuln = Math.max(0, game.invuln - dt);
  cs.swingT = Math.max(0, cs.swingT - dt);

  // entrée : joystick + clavier
  let ix = joy.x, iu = -joy.y; // iu > 0 = vers le haut de l'écran
  if (keysDown.has('ArrowLeft') || keysDown.has('KeyA') || keysDown.has('KeyQ')) ix -= 1;
  if (keysDown.has('ArrowRight') || keysDown.has('KeyD')) ix += 1;
  if (keysDown.has('ArrowUp') || keysDown.has('KeyW') || keysDown.has('KeyZ')) iu += 1;
  if (keysDown.has('ArrowDown') || keysDown.has('KeyS')) iu -= 1;
  const len = Math.hypot(ix, iu);
  if (len > 0.08) {
    if (len > 1) { ix /= len; iu /= len; }
    const cy = cam.yaw;
    const wx = Math.cos(cy) * ix - Math.sin(cy) * iu;
    const wz = -Math.sin(cy) * ix - Math.cos(cy) * iu;
    const sp = HERO.speed * Math.min(1, len) * dt;
    const moved = tryMove(cs, wx * sp, wz * sp, cs.r);
    cs.speed = moved ? HERO.speed * Math.min(1, len) : 0;
    const targetYaw = Math.atan2(wx, wz);
    let dy = targetYaw - cs.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    cs.yaw += dy * Math.min(1, dt * 14);
  } else cs.speed = 0;

  // cheminement : recalculé souvent, seulement si un monstre chasse
  if (elapsed - flow.t > 0.16) computeFlow();

  // monstres
  pendingSummons = [];
  for (const e of items) {
    const m = MONSTERS[e.type]; if (!m || !e.alive) continue;
    e.cd = Math.max(0, e.cd - dt);
    e.swingT = Math.max(0, e.swingT - dt);
    if (e.slamCd > 0) e.slamCd = Math.max(0, e.slamCd - dt);
    if (e.summonCd > 0) e.summonCd -= dt;
    const dx = cs.x - e.x, dz = cs.z - e.z; const d = Math.hypot(dx, dz);
    const rad = e.radius || 0.4;

    // attaque au sol de l'ogre en cours : il ne bouge plus
    if (e.slamT > 0 && !game.over) {
      e.slamT -= dt;
      e.group.rotation.y = Math.atan2(dx, dz);
      if (e.slamT <= 0) {
        e.slamT = 0;
        spawnRing(e.x, e.z, m.slamRadius, 0.32, '#ffb347', 0.5);
        sfx('slam');
        if (Math.hypot(cs.x - e.x, cs.z - e.z) <= m.slamRadius + cs.r * 0.4) hitHero(m.slamDmg);
      }
      continue;
    }
    if (game.over) continue;

    if (d < m.aggro) {
      e.aggro = true;
      const ux = d > 0.001 ? dx / d : 0, uz = d > 0.001 ? dz / d : 1;
      const ang = Math.atan2(dx, dz);
      switch (m.behavior) {
        case 'ranged': {
          // squelette : garde ses distances et lance des os
          if (d > m.range) chaseMove(e, ux, uz, m.speed, dt, rad);
          else if (d < m.minRange) {
            const sp = m.speed * 0.9 * dt;
            if (!tryMove(e, -ux * sp, -uz * sp, rad)) tryMove(e, (-ux * 0.5 - uz * 0.86) * sp * 0.8, (-uz * 0.5 + ux * 0.86) * sp * 0.8, rad);
          }
          e.group.rotation.y = ang;
          if (e.cd <= 0 && d < 6.5) {
            e.cd = m.cd; e.swingT = 0.3;
            spawnBolt('bone', e.x + ux * 0.45, e.z + uz * 0.45, ang, m.boltSpeed, m.dmg);
            sfx('bolt');
          }
          break;
        }
        case 'erratic': {
          // chauve-souris : zigzag autour de la direction du héros
          const zig = Math.sin(elapsed * 6 + e.phase) * 0.95;
          let tx2 = ux - uz * zig, tz2 = uz + ux * zig; const tl = Math.hypot(tx2, tz2) || 1;
          chaseMove(e, tx2 / tl, tz2 / tl, m.speed, dt, rad);
          e.group.rotation.y = ang;
          if (d <= m.range + rad && e.cd <= 0) { e.cd = m.cd; e.swingT = 0.25; hitHero(m.dmg); }
          break;
        }
        case 'slam': {
          // ogre : approche, puis frappe le sol en zone (cercle orange d'alerte)
          if (d <= m.slamRange) {
            if (e.slamCd <= 0) {
              e.slamCd = m.slamCd; e.slamT = m.slamWindup; e.cd = m.slamWindup + 0.5;
              spawnRing(e.x, e.z, m.slamRadius, m.slamWindup, '#ff6b3d', 0.3);
              sfx('telegraph');
            } else if (d <= m.range + rad && e.cd <= 0) {
              e.cd = 1.2; e.swingT = 0.3; hitHero(m.dmg);
            }
            e.group.rotation.y = ang;
          } else {
            chaseMove(e, ux, uz, m.speed, dt, rad);
            e.group.rotation.y = ang;
            if (d <= m.range + rad && e.cd <= 0) { e.cd = 1.2; e.swingT = 0.3; hitHero(m.dmg); }
          }
          break;
        }
        case 'volley': {
          // roi squelette : épée au contact, salve de trois éclairs à distance
          if (d > 4.4) chaseMove(e, ux, uz, m.speed, dt, rad);
          e.group.rotation.y = ang;
          if (d <= m.range + rad) {
            if (e.cd <= 0) { e.cd = m.cd; e.swingT = 0.3; hitHero(m.dmg); }
          } else if (e.cd <= 0 && d < 9.5) {
            e.cd = 2.4; e.swingT = 0.3;
            for (const off of [-0.34, 0, 0.34]) spawnBolt('purple', e.x + ux * 0.6, e.z + uz * 0.6, ang + off, m.boltSpeed, m.boltDmg);
            sfx('bolt');
          }
          break;
        }
        case 'summon': {
          // nécromancien : reste à distance, tire des éclairs et invoque des squelettes
          if (d < 3.8) {
            const sp = m.speed * 0.9 * dt;
            if (!tryMove(e, -ux * sp, -uz * sp, rad)) tryMove(e, (-ux * 0.5 - uz * 0.86) * sp * 0.8, (-uz * 0.5 + ux * 0.86) * sp * 0.8, rad);
          } else if (d > 6.4) chaseMove(e, ux, uz, m.speed, dt, rad);
          e.group.rotation.y = ang;
          if (e.summonCd <= 0) {
            e.summonCd = m.summonCd;
            let count = 0; for (const o of items) if (o.temp && o.alive) count++;
            if (count < 4) {
              let added = 0;
              for (let k = 0; k < 2; k++) {
                const a = Math.random() * 6.283, r = 1.3 + Math.random() * 0.5;
                let sx = e.x + Math.cos(a) * r, sz = e.z + Math.sin(a) * r;
                if (!canStand(sx, sz, 0.42)) { sx = e.x; sz = e.z + 1.0; if (!canStand(sx, sz, 0.42)) continue; }
                pendingSummons.push({ x: sx, z: sz }); added++;
                spawnRing(sx, sz, 0.7, 0.6, '#c06bff', 0.1);
              }
              if (added) { sfx('summon'); toast('🧙 Le nécromancien invoque des squelettes !'); }
            }
          }
          if (e.cd <= 0 && d < 9.5) {
            e.cd = m.cd; e.swingT = 0.3;
            spawnBolt('purple', e.x + ux * 0.55, e.z + uz * 0.55, ang, m.boltSpeed, m.boltDmg);
            sfx('bolt');
          }
          break;
        }
        default: {
          // gobelin : fonce et frappe au corps à corps
          chaseMove(e, ux, uz, m.speed, dt, rad);
          e.group.rotation.y = ang;
          if (d <= m.range + rad && e.cd <= 0) { e.cd = m.cd; e.swingT = 0.3; hitHero(m.dmg); }
        }
      }
      e.group.position.set(e.x, 0, e.z);
    } else if (e.aggro) {
      // rentre chez lui
      const hx = e.home.x - e.x, hz = e.home.z - e.z; const hd = Math.hypot(hx, hz);
      if (hd > 0.15) { const sp = m.speed * 0.6 * dt; tryMove(e, hx / hd * sp, hz / hd * sp, rad); e.group.rotation.y = Math.atan2(hx, hz); e.group.position.set(e.x, 0, e.z); }
      else if (hd < 0.5 && d > m.aggro * 1.15) e.aggro = false;
    } else {
      e.wanderT -= dt;
      if (e.wanderT <= 0) {
        e.wanderT = 2 + Math.random() * 3.5;
        const a = Math.random() * 6.283, R = Math.random() * 1.1;
        e.tx = e.home.x + Math.cos(a) * R; e.tz = e.home.z + Math.sin(a) * R;
      }
      const tx = e.tx - e.x, tz = e.tz - e.z; const td = Math.hypot(tx, tz);
      if (td > 0.12) { const sp = m.speed * 0.32 * dt; tryMove(e, tx / td * sp, tz / td * sp, rad); e.group.rotation.y = Math.atan2(tx, tz); e.group.position.set(e.x, 0, e.z); }
    }
  }
  // squelettes invoqués par le nécromancien (jamais sauvegardés dans la carte)
  for (const s of pendingSummons) {
    const sk = addItem('squelette', s.x, s.z, 0, 1, null, true, null, null);
    if (sk) { sk.temp = true; sk.aggro = true; sk.cd = 1.1; }
  }
  pendingSummons = [];

  // objets interactifs
  if (!game.over) {
    for (const e of items) {
      if (e.taken) { if (e.group.visible) e.group.visible = false; continue; }
      const dx = e.x - cs.x, dz = e.z - cs.z; const d = Math.hypot(dx, dz);
      if (e.type === 'cle') {
        if (d < 0.7) { e.taken = true; e.group.visible = false; game.keys++; sfx('key'); toast('🔑 Clé trouvée ! Elle ouvre le coffre verrouillé.'); updateHud(); }
      } else if (e.type === 'or') {
        if (d < 0.68) { e.taken = true; e.group.visible = false; game.gold += 15; sfx('coin'); toast('💰 +15 or'); updateHud(); }
      } else if (e.type === 'coffre' || e.type === 'coffreVerrouille') {
        const locked = e.type === 'coffreVerrouille';
        if (!e.opened && d < 1.02) {
          if (locked && game.keys <= 0) hintOnce('🔐 Ce coffre est verrouillé : trouve la clé 🔑 dans une autre salle.');
          else {
            if (locked) game.keys--;
            e.opened = true; openChest(e); sfx('chest');
            const gain = locked ? 35 : 20; game.gold += gain;
            toast((locked ? '🔐 Coffre déverrouillé ! +' : '🧰 Coffre ouvert ! +') + gain + ' or'); updateHud();
          }
        }
      } else if (e.type === 'piege') {
        e.cd = Math.max(0, e.cd - dt);
        if (d < 0.62 && e.cd <= 0) { e.cd = 1.7; e.swingT = 0.3; sfx('trap'); hitHero(10); }
      } else if (e.type === 'flecheur') {
        // piège à déclencheur : tire une flèche vers le héros quand il approche
        e.cd = Math.max(0, e.cd - dt);
        if (d < 5.4 && d > 0.4) {
          e.group.rotation.y = Math.atan2(dx, dz);
          if (e.cd <= 0) {
            e.cd = 2.4; e.swingT = 0.3;
            const a = Math.atan2(dx, dz);
            spawnBolt('arrow', e.x + Math.sin(a) * 0.72, e.z + Math.cos(a) * 0.72, a, 7.5, 8);
            sfx('trap'); sfx('bolt');
          }
        }
      } else if (e.type === 'sortie') {
        if (d < 0.8) {
          if (game.gateOpen) winGame();
          else hintOnce('🌀 La sortie est scellée : bats ' + currentMapInfo().bossLabel + ' pour ouvrir la herse.');
        }
      }
    }
  }

  // herse
  const gt = game.gateOpen ? 1 : 0;
  if (game.gateT !== gt) {
    game.gateT += Math.sign(gt - game.gateT) * dt * 0.9;
    game.gateT = clamp(game.gateT, 0, 1);
    updateGateVisual();
    if (game.gateOpen && game.gateT >= 1) hintOnce('🌀 La herse est ouverte : la sortie t\'attend dans la salle du fond !');
  }
}

// ------------------------------------------------------------------ Animations
function updateAnimatedItems(dt) {
  for (const e of items) {
    const a = e.group.userData.anim; if (!a) continue;
    if (e.type === 'torche') {
      const f = 1 + 0.14 * Math.sin(elapsed * 9 + e.phase) + 0.07 * Math.sin(elapsed * 23 + e.phase * 2.3);
      if (a.flame) { a.flame.scale.set(0.92 + 0.08 * f, f, 0.92 + 0.08 * f); a.flame.rotation.y = elapsed * 1.5 + e.phase; }
      if (e.glow) { e.glow.material.opacity = 0.62 + 0.2 * Math.sin(elapsed * 10 + e.phase) + 0.08 * Math.sin(elapsed * 27 + e.phase); const s = 1.85 + 0.16 * f; e.glow.scale.set(s, s, 1); }
    } else if (e.type === 'sortie') {
      if (e.glow) { e.glow.material.opacity = 0.55 + 0.22 * Math.sin(elapsed * 3.2 + e.phase); const s = 2.0 + 0.25 * Math.sin(elapsed * 2.1 + e.phase); e.glow.scale.set(s, s, 1); }
      a.ringT = (a.ringT || 0);
    } else if (e.type === 'cle') {
      if (e.group.visible && a.rig) { a.rig.rotation.y += dt * 1.8; a.rig.position.y = 1.2 + 0.12 * Math.sin(elapsed * 2.4 + e.phase); }
    } else if (e.type === 'piege') {
      const up = e.swingT > 0 ? Math.sin((1 - e.swingT / 0.3) * Math.PI) : 0;
      e.group.scale.y = (ITEM_TYPES.piege.size * e.scale) * (1 + up * 0.9);
    } else if (e.type === 'chauveSouris') {
      if (e.group.visible) {
        const fly = e.alive ? 1 : 0;
        if (a.wingL) a.wingL.rotation.z = Math.sin(elapsed * 17 + e.phase) * 0.6 * fly;
        if (a.wingR) a.wingR.rotation.z = -Math.sin(elapsed * 17 + e.phase) * 0.6 * fly;
        if (a.rig) a.rig.position.y = a.baseY + Math.sin(elapsed * 3.4 + e.phase) * 0.12;
      }
    } else if (e.type === 'necromancien') {
      // orbe qui palpite, robe qui lévite, bâton qui se lève
      if (a.orb) { const s = 1 + 0.14 * Math.sin(elapsed * 4 + e.phase); a.orb.scale.setScalar(s); a.orb.position.y = 1.05 + 0.07 * Math.sin(elapsed * 2.6 + e.phase); }
      if (a.rig) a.rig.position.y = e.alive ? 0.05 + Math.sin(elapsed * 2 + e.phase) * 0.06 : 0;
      if (a.armR) {
        if (e.swingT > 0) { const k = 1 - e.swingT / 0.3; a.armR.rotation.x = -Math.sin(clamp(k, 0, 1) * Math.PI) * 0.85; }
        else a.armR.rotation.x = 0;
      }
      if (e.alive === false) e.group.visible = false;
    } else if (a.armR) {
      // bras qui frappe (gobelin, squelette, ogre, roi squelette, chevalier)
      if (e.swingT > 0) {
        const k = 1 - e.swingT / 0.3;
        a.armR.rotation.x = -Math.sin(clamp(k, 0, 1) * Math.PI) * 1.9;
      } else a.armR.rotation.x = 0;
      if (e.alive === false) e.group.visible = false;
    }
    if (e.type === 'gobelin' || e.type === 'squelette' || e.type === 'ogre' || e.type === 'roiSquelette') {
      // petit balancement de marche quand le monstre bouge / respire
      const bob = e.alive ? Math.sin(elapsed * 2.2 + e.phase) * 0.02 : 0;
      if (e.group.userData.rig) e.group.userData.rig.position.y = bob;
    }
  }
}
function updateCharacterAnim(dt) {
  const u = char.userData;
  const moving = cs.speed > 0.3;
  cs.phase += dt * (moving ? 9.5 : 3.0);
  const w = moving ? 1 : 0.12;
  u.legL.rotation.x = Math.sin(cs.phase) * 0.6 * w;
  u.legR.rotation.x = -Math.sin(cs.phase) * 0.6 * w;
  u.armL.rotation.x = -Math.sin(cs.phase) * 0.45 * w;
  if (cs.swingT > 0) {
    const k = 1 - cs.swingT / 0.28;
    u.armR.rotation.x = -2.4 + Math.sin(clamp(k, 0, 1) * Math.PI * 0.6) * 2.2;
    u.armR.rotation.z = -0.25;
  } else { u.armR.rotation.x = -Math.sin(cs.phase) * 0.35 * w; u.armR.rotation.z = 0; }
  u.rig.position.y = moving ? Math.abs(Math.sin(cs.phase)) * 0.045 : 0;
  char.position.set(cs.x, 0, cs.z);
  char.rotation.y = cs.yaw;
  // clignote quand blessé
  char.visible = !(game.invuln > 0 && !game.over && Math.floor(elapsed * 18) % 2 === 0 && game.hurtT > 0);
  if (game.hurtT > 0) game.hurtT = Math.max(0, game.hurtT - dt);
}

// ------------------------------------------------------------------ Caméra
function updateCamera(dt) {
  if (mode === 'play' && !game.over) { cam.target.x = cs.x; cam.target.z = cs.z; }
  const hx = grid.W * CELL / 2 - 0.6, hz = grid.H * CELL / 2 - 0.6;
  cam.target.x = clamp(cam.target.x, -hx, hx); cam.target.z = clamp(cam.target.z, -hz, hz);
  const k = 1 - Math.exp(-dt * 9);
  cam.focus.x += (cam.target.x - cam.focus.x) * k;
  cam.focus.z += (cam.target.z - cam.focus.z) * k;
  cam.focus.y = 0;
  const ox = Math.sin(cam.yaw) * CAM_D * cam.zoom, oz = Math.cos(cam.yaw) * CAM_D * cam.zoom, oy = CAM_H * cam.zoom;
  camera.position.set(cam.focus.x + ox, oy, cam.focus.z + oz);
  camera.lookAt(cam.focus.x, 0.35, cam.focus.z);
  // la lumière du dessus suit la vue
  dirTarget.position.set(cam.focus.x, 0, cam.focus.z);
  dirLight.position.set(cam.focus.x - 5.2, 11.5, cam.focus.z + 4.2);
}
function updateLights(dt) {
  const torches = [];
  for (const e of items) if (e.type === 'torche' && e.light) torches.push(e);
  torches.sort((a, b) => (Math.hypot(a.x - cam.focus.x, a.z - cam.focus.z) - Math.hypot(b.x - cam.focus.x, b.z - cam.focus.z)));
  for (let i = 0; i < lightPool.length; i++) {
    const l = lightPool[i], t = torches[i];
    if (!t || i >= Q.lights) { l.intensity = 0; l.visible = false; continue; }
    l.visible = true;
    const fl = 0.86 + 0.10 * Math.sin(elapsed * 11 + t.phase) + 0.06 * Math.sin(elapsed * 27 + t.phase * 1.7);
    l.position.set(t.x, 1.05, t.z);
    l.color.set(t.light.color);
    l.distance = t.light.radius * 2.8;
    l.intensity = t.light.intensity * 16 * fl;
  }
}

// ------------------------------------------------------------------ Boucle
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.08);
  elapsed += dt;
  if (mode === 'play' && !game.over) updateGame(dt);
  else if (mode === 'play') { game.atkCd = 0; }
  if (mode === 'play') updateBolts(dt);
  updateRings(dt);
  updateMonsterBars();
  updateAnimatedItems(dt);
  updateCharacterAnim(dt);
  updateCamera(dt);
  updateLights(dt);
  updateSelectionRing();
  renderer.render(scene, camera);
}

// ------------------------------------------------------------------ Annuler (historique de la carte)
function updateUndoBtn() {
  if (!ui.btnUndo) return;
  ui.btnUndo.disabled = undoStack.length === 0;
}
function pushUndo() {
  undoStack.push({ map: mapIndex, items: JSON.stringify(mapData().items) });
  if (undoStack.length > UNDO_MAX) undoStack.shift();
  panelUndoOpen = false;
  updateUndoBtn();
}
function clearUndo() { undoStack.length = 0; panelUndoOpen = false; updateUndoBtn(); }
function undoLast() {
  if (mode !== 'editor') return;
  const entry = undoStack.pop();
  if (!entry) { toast('Rien à annuler.'); return; }
  panelUndoOpen = false;
  selectedId = null;
  if (entry.map !== mapIndex) { mapIndex = entry.map; buildBoard(currentMapInfo()); updateMapButton(); }
  mapStore[mapIndex] = { v: 1, items: JSON.parse(entry.items) };
  applyMapItems();
  saveNow(true);
  updateUndoBtn();
  toast('↶ Dernière action annulée.');
}

// ------------------------------------------------------------------ Éditeur
function itemFromObject(obj) {
  let o = obj;
  while (o) { if (o.userData && o.userData.itemId) return items.find(e => e.id === o.userData.itemId) || null; o = o.parent; }
  return null;
}
function pickItem(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  const nx = ((clientX - r.left) / r.width) * 2 - 1, ny = -((clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
  const groups = items.filter(e => e.group.visible).map(e => e.group);
  const hits = raycaster.intersectObjects(groups, true);
  for (const h of hits) { const e = itemFromObject(h.object); if (e) return e; }
  return null;
}
function pickGround(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  const nx = ((clientX - r.left) / r.width) * 2 - 1, ny = -((clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
  const v = new THREE.Vector3();
  return raycaster.ray.intersectPlane(groundPlane, v) ? v : null;
}
function updateSelectionRing() {
  if (!selectionRing) return;
  const e = selectedId ? items.find(x => x.id === selectedId) : null;
  if (!e || mode !== 'editor' || !e.group.visible) { selectionRing.visible = false; return; }
  selectionRing.visible = true;
  selectionRing.position.set(e.x, 0.035, e.z);
  const s = Math.max(0.55, (ITEM_TYPES[e.type].size || 1) * e.scale * 1.25);
  selectionRing.scale.setScalar(s);
}
function selectItem(id) {
  selectedId = id;
  const e = id ? items.find(x => x.id === id) : null;
  syncPanelFromEntry(e);
  updateSelectionRing();
}
function syncPanelFromEntry(e) {
  if (!ui.selPanel) return;
  if (!e) { ui.selPanel.classList.add('hidden'); ui.propEmpty.classList.remove('hidden'); return; }
  ui.selPanel.classList.remove('hidden'); ui.propEmpty.classList.add('hidden');
  const info = ITEM_TYPES[e.type];
  ui.selName.textContent = info.emoji + ' ' + info.label;
  ui.sRot.value = Math.round(THREE.MathUtils.radToDeg(e.rotY));
  ui.vRot.textContent = Math.round(THREE.MathUtils.radToDeg(e.rotY)) + '°';
  ui.sScale.value = Math.round(e.scale * 100);
  ui.vScale.textContent = '×' + e.scale.toFixed(2);
  ui.posTxt.textContent = 'x ' + e.x.toFixed(1) + ' · y ' + e.z.toFixed(1);
  ui.tintPick.value = e.tint || '#ffffff';
  const hasLight = e.type === 'torche';
  ui.lightBox.classList.toggle('hidden', !hasLight);
  if (hasLight && e.light) {
    ui.sRadius.value = Math.round(e.light.radius);
    ui.vRadius.textContent = e.light.radius.toFixed(1) + ' m';
    ui.sInt.value = Math.round(e.light.intensity * 100);
    ui.vInt.textContent = e.light.intensity.toFixed(2);
    for (const sw of ui.swatches.children) sw.classList.toggle('sel', sw.dataset.c === e.light.color);
  }
}
function applyPanelToEntry() {
  const e = selectedId ? items.find(x => x.id === selectedId) : null; if (!e) return;
  e.rotY = THREE.MathUtils.degToRad(+ui.sRot.value);
  e.scale = clamp(+ui.sScale.value / 100, 0.4, 3);
  ui.vRot.textContent = ui.sRot.value + '°';
  ui.vScale.textContent = '×' + e.scale.toFixed(2);
  ui.posTxt.textContent = 'x ' + e.x.toFixed(1) + ' · y ' + e.z.toFixed(1);
  if (e.type === 'torche' && e.light) {
    e.light.radius = clamp(+ui.sRadius.value, 3, 12);
    e.light.intensity = clamp(+ui.sInt.value / 100, 0, 2);
    ui.vRadius.textContent = e.light.radius.toFixed(1) + ' m';
    ui.vInt.textContent = e.light.intensity.toFixed(2);
    if (e.glow) e.glow.material.color.set(e.light.color);
  }
  applyTransform(e);
  autosave();
  updateSelectionRing();
}
function addNewItem(type) {
  if (mode !== 'editor') return;
  const info = ITEM_TYPES[type]; if (!info) return;
  let x = cam.target.x, z = cam.target.z;
  const off = (items.length % 5 - 2) * 0.45;
  if (!isFloorAt(x + off, z + off)) {
    // cherche une dalle libre autour du centre
    let found = false;
    for (let R = 1; R <= 6 && !found; R++) for (let dx = -R; dx <= R && !found; dx++) for (let dz = -R; dz <= R; dz++) {
      if (isFloorAt(x + dx * CELL * 0.5, z + dz * CELL * 0.5) && canStand(x + dx * CELL * 0.5, z + dz * CELL * 0.5, 0.45)) { x += dx * CELL * 0.5; z += dz * CELL * 0.5; found = true; break; }
    }
  } else { x += off; z += off; }
  const light = info.light ? Object.assign({}, info.light) : null;
  pushUndo();
  const e = addItem(type, x, z, 0, 1, null, true, light, null);
  if (!e) return;
  if (MONSTERS[type] && MONSTERS[type].boss) { game.bossAlive = true; game.gateOpen = false; game.gateT = 0; updateGateVisual(); if (mode === 'play') {} }
  selectItem(e.id);
  saveNow(true);
  toast(info.emoji + ' ' + info.label + ' ajouté. Glisse-le pour le placer.');
}
function deleteSelected() {
  const e = selectedId ? items.find(x => x.id === selectedId) : null; if (!e) return;
  pushUndo();
  removeItem(e); saveNow(true);
  toast('🗑️ ' + ITEM_TYPES[e.type].label + ' supprimé.');
}
function resetMap() {
  if (!confirm('Remettre la carte de départ de ce donjon ? Ta carte actuelle sera effacée.')) return;
  pushUndo();
  mapStore[mapIndex] = { v: 1, items: buildMap(mapIndex) };
  applyMapItems();
  saveNow(true);
  selectItem(null);
  toast('↺ Carte de départ restaurée.');
  if (mode === 'play') startRun();
}

// ------------------------------------------------------------------ Partager / importer une carte
function shareData() {
  return items.filter(e => !e.temp).map(e => {
    const o = { t: e.type, x: +e.x.toFixed(2), z: +e.z.toFixed(2) };
    if (e.rotY) o.r = +e.rotY.toFixed(3);
    if (e.scale !== 1) o.s = +e.scale.toFixed(2);
    if (e.tint) o.c = e.tint;
    if (e.light) o.l = { c: e.light.color, r: +e.light.radius.toFixed(1), i: +e.light.intensity.toFixed(2) };
    return o;
  });
}
function encodeMap() { return 'DD1.' + btoa(unescape(encodeURIComponent(JSON.stringify(shareData())))); }
function decodeShare(code) {
  const m = /^\s*DD1\.([A-Za-z0-9+/=\s]+)\s*$/.exec(String(code || ''));
  if (!m) return null;
  let arr;
  try { arr = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/\s+/g, ''))))); } catch (e) { return null; }
  if (!Array.isArray(arr) || !arr.length || arr.length > 400) return null;
  const out = [];
  for (const it of arr) {
    if (!it || typeof it !== 'object' || !ITEM_TYPES[it.t]) return null;
    const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
    const e = { type: it.t, x: clamp(num(it.x, 0), -60, 60), z: clamp(num(it.z, 0), -60, 60), rotY: num(it.r, 0), scale: clamp(num(it.s, 1), 0.4, 3) };
    if (typeof it.c === 'string' && /^#[0-9a-fA-F]{6}$/.test(it.c)) e.tint = it.c;
    if (it.l && typeof it.l === 'object') {
      e.light = {
        color: /^#[0-9a-fA-F]{6}$/.test(it.l.c || '') ? it.l.c : (ITEM_TYPES[it.t].light ? ITEM_TYPES[it.t].light.color : '#ffb347'),
        radius: clamp(num(it.l.r, 6), 3, 12), intensity: clamp(num(it.l.i, 0.95), 0, 2)
      };
    } else if (ITEM_TYPES[it.t].light) e.light = Object.assign({}, ITEM_TYPES[it.t].light);
    out.push(e);
  }
  return out;
}
let shareMode = 'export';
function openShare(m) {
  shareMode = m;
  const exp = m === 'export';
  ui.shareTitle.textContent = exp ? '📤 Partager ce donjon' : '📥 Importer une carte';
  ui.shareHint.textContent = exp
    ? 'Copie ce code et donne-le à un ami. Il l\'importe avec 📥 dans le donjon affiché : tout le plateau arrive (monstres, torches, décors).'
    : 'Colle ici un code reçu (il commence par DD1.) puis touche Importer ce code. La carte du donjon affiché sera remplacée.';
  ui.shareCode.value = exp ? encodeMap() : '';
  ui.shareCode.readOnly = exp;
  ui.shareCopy.classList.toggle('hidden', !exp);
  ui.shareLoad.classList.toggle('hidden', exp);
  ui.share.classList.remove('hidden');
}
function closeShare() { ui.share.classList.add('hidden'); }
async function copyShare() {
  const code = ui.shareCode.value;
  let ok = false;
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(code); ok = true; } } catch (e) {}
  if (!ok) { try { ui.shareCode.focus(); ui.shareCode.select(); ok = document.execCommand('copy'); } catch (e) {} }
  toast(ok ? '📋 Code copié !' : 'Sélectionne le code et copie-le à la main.');
}
function importShare() {
  const list = decodeShare(ui.shareCode.value);
  if (!list) { toast('⚠️ Code invalide. Vérifie qu\'il commence par DD1. et qu\'il est complet.'); return; }
  pushUndo();
  syncCurrentMap();
  mapStore[mapIndex] = { v: 1, items: list };
  applyMapItems();
  saveNow(true);
  closeShare();
  toast('📥 Carte importée dans ' + currentMapInfo().name + ' (' + list.length + ' objets).');
}

// ------------------------------------------------------------------ Changer de donjon / mode
function updateMapButton() {
  if (!ui.btnMap) return;
  const info = currentMapInfo();
  ui.btnMap.textContent = '🗺️ ' + (mapIndex + 1) + '/' + MAP_DEFS.length + ' ›';
  ui.btnMap.setAttribute('aria-label', 'Changer de donjon (actuel : ' + info.name + ')');
}
function switchMap() { goToMap((mapIndex + 1) % MAP_DEFS.length); }
function goToMap(idx) {
  syncCurrentMap();
  testing = false; testCam = null;
  mapIndex = ((idx % MAP_DEFS.length) + MAP_DEFS.length) % MAP_DEFS.length;
  buildBoard(currentMapInfo());
  applyMapItems();
  clearUndo();
  saveNow(true);
  updateMapButton();
  updateModeButton();
  cam.yaw = 0; cam.zoom = 1;
  startRun();
  const now = currentMapInfo();
  toast(now.emoji + ' ' + now.name + ' : bats ' + now.bossLabel + ' et sors par le portail !');
}
function updateModeButton() {
  if (!ui.btnMode) return;
  ui.btnMode.classList.toggle('editing', mode === 'editor');
  ui.btnMode.classList.toggle('testing', mode === 'play' && testing);
  if (mode === 'editor') { ui.btnMode.textContent = '🎮 Jouer'; ui.btnMode.setAttribute('aria-label', 'Passer en mode jeu'); }
  else if (testing) { ui.btnMode.textContent = '✏️ Fin test'; ui.btnMode.setAttribute('aria-label', 'Revenir à l’éditeur'); }
  else { ui.btnMode.textContent = '✏️ Éditeur'; ui.btnMode.setAttribute('aria-label', 'Passer en mode éditeur'); }
}
// ▶ Tester la carte : lance une partie d'essai sur la carte en cours d'édition, sans quitter le plateau
function startTest() {
  if (mode !== 'editor') return;
  syncCurrentMap();
  saveNow(true);
  testCam = { yaw: cam.yaw, zoom: cam.zoom, tx: cam.target.x, tz: cam.target.z, fx: cam.focus.x, fz: cam.focus.z };
  testing = true;
  setMode('play');
  toast('🧪 Test de ta carte : bats le boss et sors par le portail. Le bouton ✏️ Fin test te ramène à l’éditeur.');
}
function setMode(m) {
  const next = m === 'editor' ? 'editor' : 'play';
  if (next === mode) { updateModeButton(); return; }
  mode = next;
  document.body.classList.toggle('mode-editor', mode === 'editor');
  updateModeButton();
  if (mode === 'editor') {
    const back = testing;
    testing = false;
    if (back) {
      // fin du test : les monstres et objets retrouvent leur place, l'éditeur retrouve sa vue
      resetWorldObjects();
      game.over = false; game.win = false;
      updateModeButton();
      if (testCam) { cam.yaw = testCam.yaw; cam.zoom = testCam.zoom; cam.target.set(testCam.tx, 0, testCam.tz); cam.focus.set(testCam.fx, 0, testCam.fz); testCam = null; }
    } else {
      cam.target.set(cs.x, 0, cs.z);
    }
    selectItem(null);
    updateUndoBtn();
    ui.edStatus.textContent = 'Les modifications sont sauvegardées sur ce téléphone';
    setAmbient(false);
  } else {
    selectItem(null);
    syncCurrentMap();
    saveNow(true);
    if (audioReady && conf.sound) setAmbient(true);
    // si on revient au jeu : on repart du début du donjon avec les objets placés
    startRun();
  }
}

// ------------------------------------------------------------------ Interface
function fillEffectsList() {
  const q = QUALITIES[Q.name] || QUALITIES.haut;
  if (ui.qCurrent) ui.qCurrent.textContent = q.label;
  const list = [
    ['Plateau de pierre', 'Dalles texturées, murs épais avec chapeau clair, table sombre autour'],
    ['Torches', q.lights > 0 ? q.lights + ' lumières qui éclairent vraiment et vacillent, halos de feu' : 'flammes et halos de feu (lumières réservées aux qualités Moyen et Haut)'],
    ['Ombres', q.shadows > 0 ? 'ombres portées des murs, monstres et objets' : 'aucune ombre portée en qualité Bas'],
    ['Brume', 'brouillard sombre qui efface le lointain'],
    ['Reflets', 'métal poli (armure, herse, or) grâce à un environnement réfléchissant'],
    ['Portail de sortie', 'disque violet lumineux et anneaux dorés qui respirent']
  ];
  if (ui.effectsList) ui.effectsList.innerHTML = list.map(([a, b]) => '<li><b>' + a + '</b><span>' + b + '</span></li>').join('');
}
function buildPalette() {
  ui.palette.innerHTML = '';
  for (const [type, info] of Object.entries(ITEM_TYPES)) {
    const b = document.createElement('button');
    b.className = 'pal-btn'; b.type = 'button'; b.dataset.type = type;
    b.innerHTML = '<span class="pal-emoji">' + info.emoji + '</span><span class="pal-lbl">' + info.label + '</span>';
    b.addEventListener('click', () => addNewItem(type));
    ui.palette.appendChild(b);
  }
}
function buildSwatches() {
  ui.swatches.innerHTML = '';
  for (const c of LIGHT_COLORS) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'swatch'; b.style.background = c; b.dataset.c = c;
    b.setAttribute('aria-label', 'Couleur de lumière ' + c);
    b.addEventListener('click', () => {
      const e = selectedId ? items.find(x => x.id === selectedId) : null;
      if (!e || !e.light) return;
      pushUndo();
      e.light.color = c;
      if (e.glow) e.glow.material.color.set(c);
      for (const sw of ui.swatches.children) sw.classList.toggle('sel', sw.dataset.c === c);
      autosave();
    });
    ui.swatches.appendChild(b);
  }
}

// ------------------------------------------------------------------ Qualité : application
function applyQuality(initial) {
  const name = resolveQuality();
  Q = Object.assign({ name }, QUALITIES[name]);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Q.dpr));
  if (dirLight) {
    dirLight.castShadow = Q.shadows > 0;
    if (Q.shadows > 0) {
      dirLight.shadow.mapSize.set(Q.shadows, Q.shadows);
      if (dirLight.shadow.map) { dirLight.shadow.map.dispose(); dirLight.shadow.map = null; }
    }
  }
  if (ui.selQuality) ui.selQuality.value = qualityMode;
  fillEffectsList();
  onResize();
}
function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}

// ------------------------------------------------------------------ Entrées (pointeur, joystick, clavier)
let audioReady = false;
function wakeAudio() {
  initSound();
  if (!audioReady) { audioReady = true; if (mode === 'play' && conf.sound) setAmbient(true); }
}
function applyConf() {
  document.body.classList.toggle('ui-large', !!conf.bigUi);
  if (ui.btnSound) {
    ui.btnSound.textContent = conf.sound ? '🔊' : '🔇';
    ui.btnSound.classList.toggle('off', !conf.sound);
    ui.btnSound.setAttribute('aria-label', conf.sound ? 'Couper le son' : 'Remettre le son');
  }
  if (ui.optFixedCam) ui.optFixedCam.checked = !!conf.fixedCam;
  if (ui.optBigUi) ui.optBigUi.checked = !!conf.bigUi;
  setSoundEnabled(!!conf.sound);
  if (conf.sound && audioReady && mode === 'play') setAmbient(true);
}
function toggleSound() {
  conf.sound = !conf.sound; saveConf(); audioReady = true;
  if (conf.sound) initSound();
  applyConf();
  sfx('click');
}
const pointers = new Map();
let drag = null;
function bindPointer() {
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button > 0 && e.pointerType === 'mouse') return;
    wakeAudio();
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      drag = { kind: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom0: cam.zoom, midX: (a.x + b.x) / 2, midY: (a.y + b.y) / 2 };
      return;
    }
    if (pointers.size > 2) return;
    if (mode === 'editor') {
      const hit = pickItem(e.clientX, e.clientY);
      if (hit) {
        selectItem(hit.id);
        const g = pickGround(e.clientX, e.clientY);
        drag = { kind: 'item', entry: hit, ox: g ? hit.x - g.x : 0, oz: g ? hit.z - g.z : 0, moved: 0, sx: e.clientX, sy: e.clientY };
      } else {
        const g = pickGround(e.clientX, e.clientY);
        drag = { kind: 'pan', lastX: e.clientX, lastY: e.clientY, moved: 0, downX: e.clientX, downY: e.clientY, ground: g };
      }
    } else {
      drag = { kind: 'orbit', lastX: e.clientX, lastY: e.clientY, moved: 0 };
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId); if (p) { p.x = e.clientX; p.y = e.clientY; }
    if (!drag) return;
    if (drag.kind === 'pinch') {
      if (pointers.size < 2) return;
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      cam.zoom = clamp(drag.zoom0 * (drag.d0 / d), 0.72, 1.95);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (mode === 'play' && !conf.fixedCam) cam.yaw -= (mx - drag.midX) * 0.006;
      drag.midX = mx; drag.midY = my;
      return;
    }
    if (drag.kind === 'item') {
      const g = pickGround(e.clientX, e.clientY); if (!g) return;
      if (!drag.undoPushed) { pushUndo(); drag.undoPushed = true; }
      const p = clampToBoard(g.x + drag.ox, g.z + drag.oz);
      drag.entry.x = p.x; drag.entry.z = p.z;
      applyTransform(drag.entry); updateSelectionRing();
      drag.moved += Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy); drag.sx = e.clientX; drag.sy = e.clientY;
      ui.posTxt.textContent = 'x ' + drag.entry.x.toFixed(1) + ' · y ' + drag.entry.z.toFixed(1);
      autosave();
    } else if (drag.kind === 'pan') {
      const dx = e.clientX - drag.lastX, dy = e.clientY - drag.lastY;
      drag.lastX = e.clientX; drag.lastY = e.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      const wpp = 2 * Math.tan(FOV * Math.PI / 360) * CAM_H * cam.zoom / window.innerHeight;
      const cy = cam.yaw, kz = 1.25;
      const rx = Math.cos(cy), rz = -Math.sin(cy), fx = -Math.sin(cy), fz = -Math.cos(cy);
      cam.target.x += (-rx * dx + fx * dy * kz) * wpp;
      cam.target.z += (-rz * dx + fz * dy * kz) * wpp;
    } else if (drag.kind === 'orbit') {
      const dx = e.clientX - drag.lastX; drag.lastX = e.clientX; drag.lastY = e.clientY;
      drag.moved += Math.abs(dx);
      if (!conf.fixedCam) cam.yaw -= dx * 0.006;
    }
  });
  const endPointer = (e) => {
    pointers.delete(e.pointerId);
    if (!drag) return;
    if (drag.kind === 'pinch') { if (pointers.size < 2) drag = null; return; }
    if (drag.kind === 'pan' && drag.moved < 7 && e.type === 'pointerup') {
      const hit = pickItem(e.clientX, e.clientY);
      selectItem(hit ? hit.id : null);
    }
    drag = null;
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    cam.zoom = clamp(cam.zoom * (e.deltaY > 0 ? 1.08 : 0.93), 0.72, 1.95);
  }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}
function bindJoystick() {
  let jid = null, cx = 0, cy = 0, R = 48;
  const setKnob = (dx, dy) => { ui.joyKnob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)'; };
  const start = (e) => {
    if (mode !== 'play') return;
    wakeAudio();
    jid = e.pointerId; ui.joy.setPointerCapture(jid);
    const r = ui.joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; R = r.width * 0.36;
    move(e);
  };
  const move = (e) => {
    if (jid === null || e.pointerId !== jid) return;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    setKnob(dx, dy);
    joy.x = dx / R; joy.y = dy / R; joy.active = true;
  };
  const end = (e) => {
    if (jid === null || e.pointerId !== jid) return;
    jid = null; joy.x = 0; joy.y = 0; joy.active = false; setKnob(0, 0);
  };
  ui.joy.addEventListener('pointerdown', (e) => { e.preventDefault(); start(e); });
  ui.joy.addEventListener('pointermove', move);
  ui.joy.addEventListener('pointerup', end);
  ui.joy.addEventListener('pointercancel', end);
  ui.joy.addEventListener('lostpointercapture', end);
}
function bindKeys() {
  window.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    wakeAudio();
    keysDown.add(e.code);
    if (e.code === 'Space' || e.code === 'KeyF') { e.preventDefault(); doAttack(); }
    if (mode === 'editor' && (e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); undoLast(); return; }
    if (mode === 'editor' && selectedId) {
      if (e.code === 'Delete' || e.code === 'Backspace') { e.preventDefault(); deleteSelected(); }
      if (e.code === 'KeyR') rotateSelected(15);
      if (e.code === 'KeyE') rotateSelected(-15);
    }
  });
  window.addEventListener('keyup', (e) => keysDown.delete(e.code));
  window.addEventListener('blur', () => keysDown.clear());
}
function rotateSelected(deg) {
  const e = selectedId ? items.find(x => x.id === selectedId) : null; if (!e) return;
  pushUndo();
  e.rotY += THREE.MathUtils.degToRad(deg);
  applyTransform(e); syncPanelFromEntry(e); autosave(); updateSelectionRing();
}

function bindUI() {
  ui.btnMode.addEventListener('click', () => setMode(mode === 'editor' ? 'play' : 'editor'));
  ui.btnMap.addEventListener('click', switchMap);
  ui.btnHelp.addEventListener('click', () => ui.help.classList.toggle('hidden'));
  ui.helpClose.addEventListener('click', () => ui.help.classList.add('hidden'));
  ui.selQuality.addEventListener('change', () => {
    qualityMode = ui.selQuality.value;
    try { localStorage.setItem(QUALITY_KEY, qualityMode); } catch (e) {}
    applyQuality(false);
  });
  ui.btnAttack.addEventListener('pointerdown', (e) => { e.preventDefault(); wakeAudio(); doAttack(); });
  ui.btnSound.addEventListener('click', toggleSound);
  ui.btnNext.addEventListener('click', () => { goToMap(mapIndex + 1); });
  // partage et import de carte
  ui.btnShare.addEventListener('click', () => openShare('export'));
  ui.btnImport.addEventListener('click', () => openShare('import'));
  ui.shareClose.addEventListener('click', closeShare);
  ui.shareCopy.addEventListener('click', copyShare);
  ui.shareLoad.addEventListener('click', importShare);
  ui.share.addEventListener('click', (e) => { if (e.target === ui.share) closeShare(); });
  // confort : caméra fixe et grands boutons
  ui.optFixedCam.addEventListener('change', () => { conf.fixedCam = !!ui.optFixedCam.checked; saveConf(); if (conf.fixedCam) cam.yaw = 0; });
  ui.optBigUi.addEventListener('change', () => { conf.bigUi = !!ui.optBigUi.checked; saveConf(); applyConf(); });
  // repli / depli du panneau de droite
  ui.sideToggle.addEventListener('click', () => {
    const collapsed = ui.edSide.classList.toggle('collapsed');
    ui.sideToggle.textContent = collapsed ? '📚 Bibliothèque ▸' : '📚 Bibliothèque ▾';
  });
  ui.sideToggle.textContent = '📚 Bibliothèque ▾';
  // barre d'outils
  ui.btnCenter.addEventListener('click', () => {
    const e = selectedId ? items.find(x => x.id === selectedId) : null;
    if (e) { cam.target.set(e.x, 0, e.z); cam.yaw = 0; } else { cam.target.set(cs.x, 0, cs.z); cam.yaw = 0; }
  });
  ui.btnRotL.addEventListener('click', () => rotateSelected(-15));
  ui.btnRotR.addEventListener('click', () => rotateSelected(15));
  ui.btnDel.addEventListener('click', deleteSelected);
  ui.btnDesel.addEventListener('click', () => selectItem(null));
  // ▶ Tester la carte et ↶ annuler
  ui.btnTest.addEventListener('click', startTest);
  ui.btnUndo.addEventListener('click', undoLast);
  // panneau objet (un seul pas d'annulation par glissement de curseur)
  const panelInput = () => { if (!panelUndoOpen) { pushUndo(); panelUndoOpen = true; } applyPanelToEntry(); };
  ui.sRot.addEventListener('input', panelInput);
  ui.sScale.addEventListener('input', panelInput);
  ui.sRadius.addEventListener('input', panelInput);
  ui.sInt.addEventListener('input', panelInput);
  for (const el of [ui.sRot, ui.sScale, ui.sRadius, ui.sInt, ui.tintPick]) el.addEventListener('change', () => { panelUndoOpen = false; });
  ui.tintPick.addEventListener('input', () => {
    const e = selectedId ? items.find(x => x.id === selectedId) : null; if (!e) return;
    if (!panelUndoOpen) { pushUndo(); panelUndoOpen = true; }
    e.tint = ui.tintPick.value === '#ffffff' ? null : ui.tintPick.value;
    applyTint(e); autosave();
  });
  ui.btnSave.addEventListener('click', () => saveNow(false));
  ui.btnReset.addEventListener('click', resetMap);
  ui.btnReplay.addEventListener('click', () => { startRun(); });
  ui.btnEndEdit.addEventListener('click', () => { ui.end.classList.add('hidden'); game.over = false; setMode('editor'); });
  // aide : fermer en touchant le fond
  ui.help.addEventListener('click', (e) => { if (e.target === ui.help) ui.help.classList.add('hidden'); });
}

// ------------------------------------------------------------------ Démarrage
async function boot() {
  ui = {
    scene: document.getElementById('scene'), dmg: document.getElementById('dmg'),
    btnMode: document.getElementById('btn-mode'), btnMap: document.getElementById('btn-map'),
    selQuality: document.getElementById('sel-quality'), btnHelp: document.getElementById('btn-help'),
    hpFill: document.getElementById('hp-fill'), hpTxt: document.getElementById('hp-txt'),
    keysTxt: document.getElementById('keys-txt'), goldTxt: document.getElementById('gold-txt'),
    hint: document.getElementById('hint'), joy: document.getElementById('joy'), joyKnob: document.getElementById('joy-knob'),
    btnAttack: document.getElementById('btn-attack'),
    btnSound: document.getElementById('btn-sound'), btnNext: document.getElementById('btn-next'),
    btnShare: document.getElementById('btn-share'), btnImport: document.getElementById('btn-import'),
    share: document.getElementById('share'), shareTitle: document.getElementById('share-title'), shareHint: document.getElementById('share-hint'),
    shareCode: document.getElementById('share-code'), shareCopy: document.getElementById('share-copy'), shareLoad: document.getElementById('share-load'), shareClose: document.getElementById('share-close'),
    optFixedCam: document.getElementById('opt-fixed-cam'), optBigUi: document.getElementById('opt-big-ui'),
    edSide: document.getElementById('ed-side'), sideToggle: document.getElementById('ed-side-toggle'),
    selPanel: document.getElementById('sel-panel'), propEmpty: document.getElementById('prop-empty'),
    selName: document.getElementById('sel-name'), posTxt: document.getElementById('pos-txt'),
    btnUndo: document.getElementById('btn-undo'), btnTest: document.getElementById('btn-test'),
    btnCenter: document.getElementById('btn-center'), btnRotL: document.getElementById('btn-rotl'), btnRotR: document.getElementById('btn-rotr'),
    btnDel: document.getElementById('btn-del'), btnDesel: document.getElementById('btn-desel'),
    sRot: document.getElementById('s-rot'), vRot: document.getElementById('v-rot'),
    sScale: document.getElementById('s-scale'), vScale: document.getElementById('v-scale'),
    tintPick: document.getElementById('tint-pick'),
    lightBox: document.getElementById('light-box'), swatches: document.getElementById('light-swatches'),
    sRadius: document.getElementById('s-radius'), vRadius: document.getElementById('v-radius'),
    sInt: document.getElementById('s-int'), vInt: document.getElementById('v-int'),
    palette: document.getElementById('palette'),
    edStatus: document.getElementById('ed-status'), btnSave: document.getElementById('btn-save'), btnReset: document.getElementById('btn-reset'),
    help: document.getElementById('help'), helpClose: document.getElementById('help-close'),
    end: document.getElementById('end'), endIco: document.getElementById('end-ico'), endTitle: document.getElementById('end-title'), endTxt: document.getElementById('end-txt'),
    btnReplay: document.getElementById('btn-replay'), btnEndEdit: document.getElementById('btn-end-edit'),
    toast: document.getElementById('toast'), loading: document.getElementById('loading'),
    qCurrent: document.getElementById('q-current'), effectsList: document.getElementById('effects-list')
  };
  ui.loadingText = document.getElementById('loading-text');

  // rendu
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.id = 'game-canvas';
  ui.scene.appendChild(renderer.domElement);
  canvas = renderer.domElement;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070a);
  scene.fog = new THREE.FogExp2(0x05070a, 0.017);
  camera = new THREE.PerspectiveCamera(FOV, window.innerWidth / window.innerHeight, 0.4, 90);

  tex = makeTextures();
  const pmrem = new THREE.PMREMGenerator(renderer);
  envRT = pmrem.fromEquirectangular(tex.envTex);
  tex.envTex.dispose();
  M = createMaterials(tex, envRT.texture);

  hemi = new THREE.HemisphereLight(0x8fb0d6, 0x17130f, 0.36);
  scene.add(hemi);
  dirTarget = new THREE.Object3D(); scene.add(dirTarget);
  dirLight = new THREE.DirectionalLight(0xd8e0f0, 1.0);
  dirLight.position.set(-5.2, 11.5, 4.2);
  dirLight.target = dirTarget;
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.left = -10; dirLight.shadow.camera.right = 10;
  dirLight.shadow.camera.top = 10; dirLight.shadow.camera.bottom = -10;
  dirLight.shadow.camera.near = 1; dirLight.shadow.camera.far = 40;
  dirLight.shadow.bias = -0.0006; dirLight.shadow.normalBias = 0.025;
  scene.add(dirLight);
  for (let i = 0; i < 5; i++) {
    const l = new THREE.PointLight(0xffb347, 0, 12, 1.9);
    l.visible = false; scene.add(l); lightPool.push(l);
  }

  // chevalier
  char = createCharacter(M);
  char.scale.setScalar(0.46);
  scene.add(char);

  // anneau de sélection
  selectionRing = new THREE.Mesh(
    new THREE.RingGeometry(0.52, 0.62, 36),
    new THREE.MeshBasicMaterial({ color: 0xb6ff6b, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })
  );
  selectionRing.rotation.x = -Math.PI / 2; selectionRing.renderOrder = 4; selectionRing.visible = false;
  scene.add(selectionRing);

  raycaster = new THREE.Raycaster();
  groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  loadQuality();
  buildPalette();
  buildSwatches();
  bindUI();
  bindPointer();
  bindJoystick();
  bindKeys();
  applyQuality(true);
  loadAdv(); loadConf(); applyConf();

  loadMaps();
  buildBoard(currentMapInfo());
  applyMapItems();
  updateMapButton();
  startRun();
  onResize();
  window.addEventListener('resize', onResize);
  ui.loading.classList.add('hidden');
  requestAnimationFrame(frame);

  // raccourcis de test
  window.__dd = {
    get items() { return items; }, get mode() { return mode; }, get quality() { return Q; }, game, lights: lightPool,
    charState: cs, camState: cam, scene, renderer, camera, MONSTERS, ITEM_TYPES, HERO, MAP_DEFS,
    get mapIndex() { return mapIndex; }, get maps() { return MAP_DEFS.map(m => m.name); }, get grid() { return grid; },
    c2w, isFloorAt, canStand, solidPoint, setMode, addItem, removeItem, selectItem, saveNow, resetMap, startRun,
    doAttack, hitHero, damageMonster, switchMap, goToMap, addNewItem, deleteSelected, rotateSelected, applyTint, applyTransform,
    get adv() { return adv; }, get conf() { return conf; }, get time() { return game.time; },
    encodeMap, decodeShare, importShare, openShare, computeFlow, spawnBolt, spawnRing,
    startTest, undoLast, pushUndo, resetWorldObjects,
    get testing() { return testing; }, get undoStack() { return undoStack; },
    get bolts() { return bolts; }, get rings() { return rings; }, get flow() { return flow; }
  };
}

boot().catch(err => {
  console.error(err);
  const t = document.getElementById('loading-text');
  if (t) t.textContent = 'Erreur : ' + (err && err.message ? err.message : err);
});
