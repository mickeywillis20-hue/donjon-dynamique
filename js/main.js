// Donjon Dynamique — plateau de donjon 3D vu de haut : jeu, éditeur, deux donjons.
import * as THREE from 'three';
import { ITEM_TYPES, createMaterials } from './builders.js';
import { createItem, createCharacter } from './items.js';
import { makeTextures } from './textures.js';

const SAVE_KEY_MAPS = 'julu-donjon-dynamique-plateau-v1';
const QUALITY_KEY = 'julu-donjon-dynamique-qualite-v3';
const CELL = 1.6, WALL_H = 1.32, FLOOR_T = 0.34;
const CAM_H = 15.2, CAM_D = 10.8, FOV = 50;

// ------------------------------------------------------------------ Règles du jeu
const MONSTERS = {
  gobelin:      { label: 'Gobelin',        hp: 26,  speed: 1.9, dmg: 8,  aggro: 6.0, range: 1.05, cd: 1.15, gold: 6,  radius: 0.40 },
  squelette:    { label: 'Squelette',      hp: 34,  speed: 1.6, dmg: 10, aggro: 6.5, range: 1.15, cd: 1.25, gold: 8,  radius: 0.42 },
  chauveSouris: { label: 'Chauve-souris',  hp: 16,  speed: 2.5, dmg: 6,  aggro: 6.8, range: 0.95, cd: 0.95, gold: 5,  radius: 0.38 },
  ogre:         { label: 'Ogre gardien',   hp: 120, speed: 1.30, dmg: 16, aggro: 8.0, range: 1.55, cd: 1.55, gold: 40, radius: 0.58, boss: true },
  roiSquelette: { label: 'Roi squelette',  hp: 150, speed: 1.35, dmg: 18, aggro: 8.5, range: 1.65, cd: 1.4,  gold: 60, radius: 0.60, boss: true }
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
  }
];
let mapIndex = 0;
const mapStore = [null, null];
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
const game = { hp: HERO.hp, keys: 0, gold: 0, bossAlive: false, gateOpen: false, gateT: 0, over: false, win: false, atkCd: 0, invuln: 0, hurtT: 0 };
const cs = { x: 0, z: 0, yaw: Math.PI, speed: 0, phase: 0, swingT: 0, r: HERO.radius };
const cam = { yaw: 0, zoom: 1, target: new THREE.Vector3(), focus: new THREE.Vector3(), ready: false };
const joy = { x: 0, y: 0, active: false };
const keysDown = new Set();
let hintTimer = 0, hintBase = '';
let ui = {};
let raycaster, groundPlane;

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
function addItem(type, x, z, rotY = 0, scale = 1, id = null, silent = false, light = null, tint = null) {
  const info = ITEM_TYPES[type]; if (!info) return null;
  const g = createItem(type, M);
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
  }
  scene.add(g);
  items.push(entry);
  if (tint) applyTint(entry);
  if (!silent) autosave();
  return entry;
}
function removeItem(entry) {
  const i = items.indexOf(entry); if (i >= 0) items.splice(i, 1);
  scene.remove(entry.group);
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
    items: items.map(e => {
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
  mapIndex = (saved && saved.active === 1) ? 1 : 0;
}
function applyMapItems() {
  for (const e of [...items]) { scene.remove(e.group); }
  items.length = 0; selectedId = null;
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
  if (game.win) return '🏆 Victoire ! Tu as traversé la sortie : ' + info.name + '.';
  if (game.gateOpen) return '🌀 La herse est ouverte : entre dans la salle du fond et prends la sortie !';
  return '⚔️ Bats les monstres, trouve la clé 🔑, ouvre les coffres et vaincs ' + info.bossLabel + ' pour ouvrir la herse.';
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
function showEnd(ico, title, txt) {
  ui.endIco.textContent = ico; ui.endTitle.textContent = title; ui.endTxt.textContent = txt;
  ui.end.classList.remove('hidden');
  game.over = true;
}
function winGame() {
  if (game.over) return;
  game.win = true;
  const info = currentMapInfo();
  showEnd('🏆', 'Victoire !', 'Tu as vaincu ' + info.bossLabel + ' et traversé la sortie : ' + info.name + '. Or ramassé : ' + game.gold + ' pièces.');
}
function loseGame() {
  if (game.over) return;
  game.win = false;
  showEnd('💀', 'Défaite…', 'Tu es tombé dans ' + currentMapInfo().name + '. Réessaie : les monstres et les pièges ne t\'attendent pas !');
}
function toast(msg) {
  if (!ui.toast) return;
  ui.toast.textContent = msg; ui.toast.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => ui.toast.classList.remove('show'), 2600);
}

function startRun() {
  const def = currentMapInfo();
  const st = c2w(def.start[0], def.start[1]);
  cs.x = st.x; cs.z = st.z; cs.yaw = Math.PI; cs.speed = 0; cs.swingT = 0; cs.phase = 0;
  game.hp = HERO.hp; game.keys = 0; game.gold = 0; game.atkCd = 0; game.invuln = 0.6; game.over = false; game.win = false;
  game.gateOpen = false; game.gateT = 0; game.bossAlive = false;
  // remet les objets de jeu à zéro
  for (const e of items) {
    const m = MONSTERS[e.type];
    if (m) { e.alive = true; e.hp = m.hp; e.aggro = false; e.cd = 0.5 + Math.random() * 0.7; e.swingT = 0; e.x = e.home.x; e.z = e.home.z; e.tx = e.x; e.tz = e.z; e.group.visible = true; applyTransform(e); }
    else if (e.type === 'cle' || e.type === 'or') { e.taken = false; e.group.visible = true; }
    else if (e.type === 'coffre' || e.type === 'coffreVerrouille') { e.opened = false; closeChest(e); }
    else if (e.type === 'piege') { e.cd = 0; }
    if (m && m.boss) { game.bossAlive = true; }
  }
  if (!game.bossAlive) game.gateOpen = true;
  updateGateVisual();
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
  if (e.hp <= 0) {
    e.alive = false; e.hp = 0; e.group.visible = false;
    game.gold += m.gold;
    toast(m.boss ? '☠️ ' + m.label + ' vaincu ! La herse s\'ouvre ⛓️.' : '⚔️ ' + m.label + ' vaincu ! +' + m.gold + ' or');
    updateHud();
    if (m.boss) {
      let anyBoss = false;
      for (const o of items) { const om = MONSTERS[o.type]; if (om && om.boss && o.alive) anyBoss = true; }
      if (!anyBoss) { game.bossAlive = false; game.gateOpen = true; }
    }
  }
}
function doAttack() {
  if (mode !== 'play' || game.over) return;
  if (game.atkCd > 0) return;
  game.atkCd = HERO.atkCd; cs.swingT = 0.28;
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

// ------------------------------------------------------------------ Mise à jour du jeu
function updateGame(dt) {
  // timers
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

  // monstres
  for (const e of items) {
    const m = MONSTERS[e.type]; if (!m || !e.alive) continue;
    e.cd = Math.max(0, e.cd - dt);
    e.swingT = Math.max(0, e.swingT - dt);
    const dx = cs.x - e.x, dz = cs.z - e.z; const d = Math.hypot(dx, dz);
    const rad = e.radius || 0.4;
    if (d < m.aggro) {
      e.aggro = true;
      if (d > m.range + rad * 0.35) {
        const sp = m.speed * dt;
        if (d > 0.001) { tryMove(e, dx / d * sp, dz / d * sp, rad); e.group.rotation.y = Math.atan2(dx, dz); }
        e.group.position.set(e.x, 0, e.z);
      } else {
        e.group.rotation.y = Math.atan2(dx, dz);
        if (e.cd <= 0) {
          e.cd = m.cd; e.swingT = 0.3;
          if (d <= m.range + rad) hitHero(m.dmg);
        }
      }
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

  // objets interactifs
  if (!game.over) {
    for (const e of items) {
      if (e.taken) { if (e.group.visible) e.group.visible = false; continue; }
      const dx = e.x - cs.x, dz = e.z - cs.z; const d = Math.hypot(dx, dz);
      if (e.type === 'cle') {
        if (d < 0.7) { e.taken = true; e.group.visible = false; game.keys++; toast('🔑 Clé trouvée ! Elle ouvre le coffre verrouillé.'); updateHud(); }
      } else if (e.type === 'or') {
        if (d < 0.68) { e.taken = true; e.group.visible = false; game.gold += 15; toast('💰 +15 or'); updateHud(); }
      } else if (e.type === 'coffre' || e.type === 'coffreVerrouille') {
        const locked = e.type === 'coffreVerrouille';
        if (!e.opened && d < 1.02) {
          if (locked && game.keys <= 0) hintOnce('🔐 Ce coffre est verrouillé : trouve la clé 🔑 dans une autre salle.');
          else {
            if (locked) game.keys--;
            e.opened = true; openChest(e);
            const gain = locked ? 35 : 20; game.gold += gain;
            toast((locked ? '🔐 Coffre déverrouillé ! +' : '🧰 Coffre ouvert ! +') + gain + ' or'); updateHud();
          }
        }
      } else if (e.type === 'piege') {
        e.cd = Math.max(0, e.cd - dt);
        if (d < 0.62 && e.cd <= 0) { e.cd = 1.7; e.swingT = 0.3; hitHero(10); }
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
  updateAnimatedItems(dt);
  updateCharacterAnim(dt);
  updateCamera(dt);
  updateLights(dt);
  updateSelectionRing();
  renderer.render(scene, camera);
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
  const e = addItem(type, x, z, 0, 1, null, true, light, null);
  if (!e) return;
  if (MONSTERS[type] && MONSTERS[type].boss) { game.bossAlive = true; game.gateOpen = false; game.gateT = 0; updateGateVisual(); if (mode === 'play') {} }
  selectItem(e.id);
  saveNow(true);
  toast(info.emoji + ' ' + info.label + ' ajouté. Glisse-le pour le placer.');
}
function deleteSelected() {
  const e = selectedId ? items.find(x => x.id === selectedId) : null; if (!e) return;
  removeItem(e); saveNow(true);
  toast('🗑️ ' + ITEM_TYPES[e.type].label + ' supprimé.');
}
function resetMap() {
  if (!confirm('Remettre la carte de départ de ce donjon ? Ta carte actuelle sera effacée.')) return;
  mapStore[mapIndex] = { v: 1, items: buildMap(mapIndex) };
  applyMapItems();
  saveNow(true);
  selectItem(null);
  toast('↺ Carte de départ restaurée.');
  if (mode === 'play') startRun();
}

// ------------------------------------------------------------------ Changer de donjon / mode
function updateMapButton() {
  if (!ui.btnMap) return;
  const info = currentMapInfo();
  ui.btnMap.textContent = '🗺️ ' + (mapIndex + 1) + '/' + MAP_DEFS.length + ' ›';
  ui.btnMap.setAttribute('aria-label', 'Changer de donjon (actuel : ' + info.name + ')');
}
function switchMap() {
  syncCurrentMap();
  mapIndex = (mapIndex + 1) % MAP_DEFS.length;
  buildBoard(currentMapInfo());
  applyMapItems();
  saveNow(true);
  updateMapButton();
  cam.yaw = 0; cam.zoom = 1;
  startRun();
  const now = currentMapInfo();
  toast(now.emoji + ' ' + now.name + ' : bats ' + now.bossLabel + ' et sors par le portail !');
}
function setMode(m) {
  mode = m === 'editor' ? 'editor' : 'play';
  document.body.classList.toggle('mode-editor', mode === 'editor');
  ui.btnMode.textContent = mode === 'editor' ? '🎮 Jouer' : '✏️ Éditeur';
  ui.btnMode.classList.toggle('editing', mode === 'editor');
  if (mode === 'editor') {
    cam.target.set(cs.x, 0, cs.z);
    selectItem(null);
    ui.edStatus.textContent = 'Les modifications sont sauvegardées sur ce téléphone';
  } else {
    selectItem(null);
    syncCurrentMap();
    saveNow(true);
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
const pointers = new Map();
let drag = null;
function bindPointer() {
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button > 0 && e.pointerType === 'mouse') return;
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
      if (mode === 'play') cam.yaw -= (mx - drag.midX) * 0.006;
      drag.midX = mx; drag.midY = my;
      return;
    }
    if (drag.kind === 'item') {
      const g = pickGround(e.clientX, e.clientY); if (!g) return;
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
      cam.yaw -= dx * 0.006;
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
    keysDown.add(e.code);
    if (e.code === 'Space' || e.code === 'KeyF') { e.preventDefault(); doAttack(); }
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
  ui.btnAttack.addEventListener('pointerdown', (e) => { e.preventDefault(); doAttack(); });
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
  // panneau objet
  ui.sRot.addEventListener('input', applyPanelToEntry);
  ui.sScale.addEventListener('input', applyPanelToEntry);
  ui.tintPick.addEventListener('input', () => {
    const e = selectedId ? items.find(x => x.id === selectedId) : null; if (!e) return;
    e.tint = ui.tintPick.value === '#ffffff' ? null : ui.tintPick.value;
    applyTint(e); autosave();
  });
  ui.sRadius.addEventListener('input', applyPanelToEntry);
  ui.sInt.addEventListener('input', applyPanelToEntry);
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
    edSide: document.getElementById('ed-side'), sideToggle: document.getElementById('ed-side-toggle'),
    selPanel: document.getElementById('sel-panel'), propEmpty: document.getElementById('prop-empty'),
    selName: document.getElementById('sel-name'), posTxt: document.getElementById('pos-txt'),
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
    doAttack, hitHero, damageMonster, switchMap, addNewItem, deleteSelected, rotateSelected, applyTint, applyTransform
  };
}

boot().catch(err => {
  console.error(err);
  const t = document.getElementById('loading-text');
  if (t) t.textContent = 'Erreur : ' + (err && err.message ? err.message : err);
});
