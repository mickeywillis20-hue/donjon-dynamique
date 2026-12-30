// main.js — démarrage, sauvegarde sur le téléphone, commandes tactiles, HUD et panneaux.
import { T, App, GROUNDS, OBJECTS, LIGHTS, GROUND_BY_CH, validDun, serDun, clamp } from './core.js';
import { STARTERS } from './maps.js';
import { Renderer } from './render.js';
import { Game } from './game.js';
import { Editor } from './editor.js';

const KEY = 'julu-donjon-dynamique-v1';
const $ = (s) => document.querySelector(s);
let store = null;
let lastFrame = 0;
const keys = new Set();

/* ---------------- Sauvegarde locale ---------------- */
function cleanDun(d) {
  const o = { w: d.w | 0, h: d.h | 0, rows: [], lights: [], objects: [] };
  const okGround = {};
  for (const k in GROUND_BY_CH) okGround[k] = 1;
  for (let y = 0; y < o.h; y++) {
    let r = String(d.rows[y] || '');
    let out = '';
    for (let x = 0; x < o.w; x++) {
      const c = r[x];
      out += okGround[c] ? c : '.';
    }
    o.rows.push(out);
  }
  for (const l of (d.lights || [])) {
    if (!l || typeof l !== 'object') continue;
    const t = LIGHTS[l.t] ? l.t : 'torch';
    const x = l.x | 0, y = l.y | 0;
    if (x < 0 || y < 0 || x >= o.w || y >= o.h) continue;
    const c = /^#[0-9a-fA-F]{6}$/.test(String(l.c)) ? String(l.c) : LIGHTS[t].c;
    const r = clamp(Number(l.r) || LIGHTS[t].r, 1.5, 12);
    const i = clamp(Number(l.i) || LIGHTS[t].i, 0.15, 2);
    o.lights.push({ t, x, y, c, r, i });
  }
  for (const ob of (d.objects || [])) {
    if (!ob || typeof ob !== 'object' || !OBJECTS[ob.t]) continue;
    const x = ob.x | 0, y = ob.y | 0;
    if (x < 0 || y < 0 || x >= o.w || y >= o.h) continue;
    o.objects.push({ t: ob.t, x, y });
  }
  return o;
}

function defaultStore() {
  return { v: 1, active: 0, quality: 'auto', dungeons: STARTERS.map(s => serDun(s.make())) };
}

function loadStore() {
  const base = defaultStore();
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
  if (!raw) return base;
  let st = null;
  try { st = JSON.parse(raw); } catch (e) { st = null; }
  if (!st || typeof st !== 'object') return base;
  const out = { v: 1, active: 0, quality: 'auto', dungeons: [] };
  out.active = (st.active === 1) ? 1 : 0;
  out.quality = ['auto', 'bas', 'moyen', 'haut'].indexOf(st.quality) >= 0 ? st.quality : 'auto';
  const src = Array.isArray(st.dungeons) ? st.dungeons : [];
  for (let i = 0; i < STARTERS.length; i++) {
    out.dungeons[i] = validDun(src[i]) ? cleanDun(src[i]) : base.dungeons[i];
  }
  return out;
}

function saveNow() {
  if (!store) return;
  clearTimeout(App.saveTimer); App.saveTimer = 0;
  try {
    store.dungeons[App.slot] = serDun(App.dun);
    store.active = App.slot;
    store.quality = App.quality;
    localStorage.setItem(KEY, JSON.stringify(store));
    setStatus('Sauvegardé sur ce téléphone ✓', true);
  } catch (e) {
    setStatus('Sauvegarde impossible : stockage indisponible', false);
  }
}
function scheduleSave() {
  setStatus('Sauvegarde…', false);
  clearTimeout(App.saveTimer);
  App.saveTimer = setTimeout(saveNow, 450);
}
function setStatus(txt, ok) {
  const el = $('#ed-status'); if (!el) return;
  el.textContent = txt;
  el.classList.toggle('flash', !!ok);
}

/* ---------------- Petits messages ---------------- */
let hintTimer = 0;
App.showHint = function (text) {
  const el = $('#hint'); if (!el) return;
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => el.classList.remove('show'), 2600);
};
let toastTimer = 0;
App.toast = function (text) {
  const el = $('#toast'); if (!el) return;
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
};

/* ---------------- HUD ---------------- */
App.updateHud = function () {
  const hp = Math.max(0, Game.hp);
  const fill = $('#hp-fill');
  if (fill) { fill.style.width = hp + '%'; fill.classList.toggle('low', hp <= 30); }
  const t = $('#hp-text'); if (t) t.textContent = hp + ' / ' + Game.maxHp;
  const k = $('#keys-count'); if (k) k.textContent = Game.keys;
  const g = $('#gold-count'); if (g) g.textContent = Game.gold;
  const r = $('#rooms-count'); if (r) r.textContent = Game.roomsSeen + '/' + Game.roomsTotal;
};

/* ---------------- Changement de mode ---------------- */
function setMode(mode) {
  hideHint();
  if (mode === App.mode) return;
  if (mode === 'editor') {
    if (App.saveTimer) saveNow();
    App.mode = 'editor';
    document.body.dataset.mode = 'editor';
    updateSlotLabel();
    Editor.enter();
    setStatus('Sauvegarde automatique sur ce téléphone ✓', true);
  } else {
    App.mode = 'game';
    document.body.dataset.mode = 'game';
    if (App.saveTimer) saveNow();
    App.lightDirty = true;
    Game.start();
    App.updateHud();
    App.showHint('Joystick ou touche le sol pour marcher. ⚔️ pour frapper.');
  }
}
App.setMode = setMode;

function hideHint() { const el = $('#hint'); if (el) el.classList.remove('show'); }

function updateSlotLabel() {
  const b = $('#ed-slot'); if (!b) return;
  b.textContent = '🗺️ ' + (App.slot + 1) + '/' + store.dungeons.length + ' ›';
  b.title = STARTERS[App.slot] ? STARTERS[App.slot].name : 'Donjon';
}

function switchSlot() {
  if (App.mode !== 'editor') return;
  saveNow();
  const next = (App.slot + 1) % store.dungeons.length;
  App.slot = next; store.active = next;
  App.dun = store.dungeons[next];
  Editor.sel = null; Editor.select(null);
  Renderer.markDungeonChanged();
  Editor.centerOnStart();
  updateSlotLabel();
  saveNow();
  App.toast('Donjon ' + (next + 1) + ' : ' + (STARTERS[next] ? STARTERS[next].name : ''));
}

function resetDungeon() {
  askConfirm('↺ Effacer ce donjon ?',
    'Le donjon n°' + (App.slot + 1) + ' sera remplacé par le donjon de départ « ' + STARTERS[App.slot].name + ' ». L\'autre donjon n\'est pas touché.',
    function () {
      store.dungeons[App.slot] = serDun(STARTERS[App.slot].make());
      App.dun = store.dungeons[App.slot];
      Editor.sel = null; Editor.select(null);
      Renderer.markDungeonChanged();
      Editor.centerOnStart();
      saveNow();
      App.toast('Donjon remis à zéro');
    });
}

/* ---------------- Panneaux ---------------- */
function askConfirm(title, text, onYes) {
  const ov = $('#confirm');
  $('#confirm-title').textContent = title;
  $('#confirm-text').textContent = text;
  ov.classList.remove('hidden');
  const yes = $('#confirm-yes'), no = $('#confirm-no');
  const close = () => { ov.classList.add('hidden'); yes.onclick = null; no.onclick = null; };
  yes.onclick = () => { close(); onYes(); };
  no.onclick = close;
}
App.askConfirm = askConfirm;

App.showEnd = function (win, st) {
  const ov = $('#end');
  $('#end-title').textContent = win ? '🏆' : '💀';
  $('#end-name').textContent = win ? 'Donjon conquis !' : 'Tu es tombé…';
  $('#end-text').innerHTML =
    (win ? 'Le portail t\'a ramené à la lumière.' : 'Les monstres ont eu le dernier mot. Réessaie !') +
    '<br>💰 Or : <b>' + st.gold + '</b> · 🔑 Clés restantes : <b>' + st.keys + '</b><br>🏛️ Salles explorées : <b>' + st.rooms + '/' + st.roomsTotal + '</b> · ⏱️ ' + st.time + ' s';
  ov.classList.remove('hidden');
};
function hideEnd() { $('#end').classList.add('hidden'); }

function refreshQualityUi() {
  document.querySelectorAll('.q-opt').forEach(b => b.classList.toggle('active', b.dataset.q === App.quality));
  const cur = $('#q-current');
  const names = { auto: 'Auto', bas: 'Bas', moyen: 'Moyen', haut: 'Haut' };
  const real = { bas: 'Bas', moyen: 'Moyen', haut: 'Haut' };
  if (cur) cur.textContent = names[App.quality] + ' (appliqué : ' + real[App.qualityResolved] + ')';
}

/* ---------------- Commandes du jeu ---------------- */
function wireGameInput() {
  const canvas = Renderer.canvas;
  // toucher sur la carte : marcher ou attaquer
  let tapId = -1, tapX = 0, tapY = 0, tapT = 0, tapMoved = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (App.mode !== 'game') return;
    tapId = e.pointerId; tapX = e.clientX; tapY = e.clientY; tapT = performance.now(); tapMoved = 0;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== tapId) return;
    tapMoved += Math.abs(e.clientX - tapX) + Math.abs(e.clientY - tapY);
    tapX = e.clientX; tapY = e.clientY;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (App.mode !== 'game' || e.pointerId !== tapId) return;
    tapId = -1;
    if (tapMoved < 16 && performance.now() - tapT < 500) Game.tap(e.clientX, e.clientY);
  });
  canvas.addEventListener('pointercancel', () => { tapId = -1; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // joystick
  const joy = $('#joy'), knob = $('#joy-knob');
  let joyId = -1, cx = 0, cy = 0, max = 44;
  const moveJoy = (e) => {
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const m = Math.hypot(dx, dy);
    if (m > max) { dx = (dx / m) * max; dy = (dy / m) * max; }
    knob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
    const k = Math.min(1, Math.hypot(dx, dy) / max);
    Game.setJoy(dx / max, dy / max, true);
  };
  const endJoy = (e) => {
    if (e.pointerId !== joyId) return;
    joyId = -1; knob.style.transform = 'translate(0,0)'; Game.setJoy(0, 0, false);
    joy.classList.remove('active');
  };
  joy.addEventListener('pointerdown', (e) => {
    if (App.mode !== 'game') return;
    e.preventDefault();
    const r = joy.getBoundingClientRect();
    cx = r.left + r.width / 2; cy = r.top + r.height / 2; max = r.width * 0.34;
    joyId = e.pointerId;
    try { joy.setPointerCapture(e.pointerId); } catch (err) {}
    joy.classList.add('active');
    moveJoy(e);
  });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) { e.preventDefault(); moveJoy(e); } });
  joy.addEventListener('pointerup', endJoy);
  joy.addEventListener('pointercancel', endJoy);

  // bouton épée
  const atk = $('#btn-attack');
  atk.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (App.mode !== 'game') return;
    Game.tryAttack();
    atk.classList.add('hit');
    setTimeout(() => atk.classList.remove('hit'), 140);
  });

  // clavier (ordinateur)
  window.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    keys.add(e.code);
    if (e.code === 'KeyE') { setMode(App.mode === 'game' ? 'editor' : 'game'); }
    if (e.code === 'Space' && App.mode === 'game') { e.preventDefault(); Game.tryAttack(); }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
}
function keyboardMove() {
  if (App.mode !== 'game' || !keys.size) return;
  let x = 0, y = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA') || keys.has('KeyQ')) x -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW') || keys.has('KeyZ')) y -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
  if (x || y) {
    const m = Math.hypot(x, y);
    Game.setJoy(x / m, y / m, true);
  } else if (Game.joy.active && !Game._joyPointer) {
    // relâchement clavier
    Game.setJoy(0, 0, false);
  }
}

/* ---------------- Branchement de l'interface ---------------- */
function wireUi() {
  $('#btn-mode').addEventListener('click', () => setMode('editor'));
  $('#ed-play').addEventListener('click', () => setMode('game'));
  $('#ed-slot').addEventListener('click', switchSlot);
  $('#ed-reset').addEventListener('click', resetDungeon);

  // aide
  $('#btn-help').addEventListener('click', () => $('#help').classList.remove('hidden'));
  $('#help-close').addEventListener('click', () => $('#help').classList.add('hidden'));
  $('#help').addEventListener('click', (e) => { if (e.target === $('#help')) $('#help').classList.add('hidden'); });

  // qualité
  $('#btn-quality').addEventListener('click', () => { refreshQualityUi(); $('#quality-panel').classList.remove('hidden'); });
  $('#q-close').addEventListener('click', () => $('#quality-panel').classList.add('hidden'));
  $('#quality-panel').addEventListener('click', (e) => { if (e.target === $('#quality-panel')) $('#quality-panel').classList.add('hidden'); });
  document.querySelectorAll('.q-opt').forEach(b => b.addEventListener('click', () => {
    App.quality = b.dataset.q;
    Renderer.applyQuality(true);
    App.lightDirty = true;
    Renderer.visDirty = true;
    refreshQualityUi();
    saveNow();
    App.toast('Qualité : ' + b.textContent.trim());
  }));

  // fin de partie
  $('#end-replay').addEventListener('click', () => { hideEnd(); Game.start(); App.updateHud(); App.showHint('Nouvelle tentative : bonne chance !'); });
  $('#end-editor').addEventListener('click', () => { hideEnd(); setMode('editor'); });

  // sauvegarde quand on quitte l'appli
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && App.saveTimer) saveNow(); });
  window.addEventListener('pagehide', () => { if (App.saveTimer) saveNow(); });

  Editor.refreshSelPanel();
}

/* ---------------- Démarrage ---------------- */
function loop(now) {
  requestAnimationFrame(loop);
  if (!lastFrame) lastFrame = now;
  let dt = (now - lastFrame) / 1000;
  lastFrame = now;
  if (!(dt > 0) || dt > 0.1) dt = 0.016;
  keyboardMove();
  if (App.mode === 'game') Game.update(dt);
  Renderer.frame(now);
}

function boot() {
  store = loadStore();
  App.slot = store.active;
  App.quality = store.quality;
  App.dun = store.dungeons[App.slot];
  App.game = Game;
  App.editor = Editor;
  App.saveTimer = 0;
  App.scheduleSave = scheduleSave;
  App.saveNow = saveNow;
  App.store = () => store;

  Renderer.init($('#game'));
  App.renderer = Renderer;
  refreshQualityUi();
  Editor.init();
  wireUi();
  wireGameInput();

  App.mode = 'editor'; // pour que setMode('game') fasse le démarrage complet
  document.body.dataset.mode = 'editor';
  setMode('game');

  // retire l'écran de chargement
  const ld = $('#loading');
  if (ld) setTimeout(() => ld.classList.add('gone'), 120);
  requestAnimationFrame(loop);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
  }
}

// points d'entrée pour les vérifications automatiques
window.__dd = { App, Renderer, Game, Editor, getStore: () => store, setMode, switchSlot };

try {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
} catch (err) {
  const t = document.getElementById('loading-text');
  if (t) t.textContent = 'Erreur au démarrage : ' + (err && err.message ? err.message : err);
  throw err;
}
