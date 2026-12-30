// editor.js — l'éditeur tactile : palette, peinture case par case, réglage des lumières et des objets.
import { T, App, GROUNDS, OBJECTS, LIGHTS, LIGHT_COLORS, groundAt, setGround, objectAt, lightAt, clamp } from './core.js';
import { Renderer } from './render.js';

const $ = (s) => document.querySelector(s);

const TABS = [
  { id: 'sols', label: '🧱 Sols', items: ['stone', 'dirt', 'grass', 'water', 'wall', 'door', 'stairs', 'void'].map(id => ({ kind: 'ground', id, icon: GROUNDS[id].icon, name: GROUNDS[id].name })) },
  { id: 'lumieres', label: '💡 Lumières', items: Object.keys(LIGHTS).map(id => ({ kind: 'light', id, icon: LIGHTS[id].icon, name: LIGHTS[id].name, color: LIGHTS[id].c })) },
  { id: 'decor', label: '📦 Mobilier', items: ['barrel', 'crate', 'chest', 'chest_locked', 'table', 'bed', 'pillar', 'portcullis', 'trap'].map(id => ({ kind: 'object', id, icon: OBJECTS[id].icon, name: OBJECTS[id].name })) },
  { id: 'monstres', label: '👹 Monstres', items: ['goblin', 'skeleton', 'bat', 'boss'].map(id => ({ kind: 'object', id, icon: OBJECTS[id].icon, name: OBJECTS[id].name })) },
  {
    id: 'special', label: '✨ Spécial', items: [
      { kind: 'object', id: 'hero', icon: OBJECTS.hero.icon, name: 'Héros' },
      { kind: 'object', id: 'exit', icon: OBJECTS.exit.icon, name: 'Sortie' },
      { kind: 'object', id: 'key', icon: OBJECTS.key.icon, name: 'Clé' },
      { kind: 'object', id: 'gold', icon: OBJECTS.gold.icon, name: 'Or' },
      { kind: 'erase', id: 'erase', icon: '🧽', name: 'Gomme' },
    ],
  },
];

export const Editor = {
  cam: { x: 0, y: 0 },
  zoom: 1,
  tool: { kind: 'select', id: '' },
  tab: 'sols',
  sel: null, // { kind: 'light' | 'object', ref: objet réel dans App.dun }
  pointers: new Map(),
  panLast: null,
  pinch: null,
  painting: false,
  lastTile: null,
  downX: 0, downY: 0, downTime: 0, moved: 0,

  init() {
    const canvas = Renderer.canvas;
    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    canvas.addEventListener('pointerup', (e) => this.onUp(e));
    canvas.addEventListener('pointercancel', (e) => this.onUp(e));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // onglets + palette
    const tabsEl = $('#palette-tabs'), palEl = $('#palette');
    tabsEl.innerHTML = '';
    for (const tab of TABS) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tab-btn'; b.textContent = tab.label; b.dataset.tab = tab.id;
      b.addEventListener('click', () => { this.tab = tab.id; this.buildPalette(); });
      tabsEl.appendChild(b);
    }
    palEl.innerHTML = '';
    this.buildPalette();

    $('#tool-select').addEventListener('click', () => this.setTool({ kind: 'select', id: '' }));
    $('#tool-move').addEventListener('click', () => this.setTool({ kind: 'move', id: '' }));
    $('#ed-zoom-in').addEventListener('click', () => this.zoomBy(1.3));
    $('#ed-zoom-out').addEventListener('click', () => this.zoomBy(1 / 1.3));

    // panneau de réglage
    $('#sel-close').addEventListener('click', () => this.select(null));
    $('#sel-del').addEventListener('click', () => this.deleteSelected());
    $('#sel-r').addEventListener('input', (e) => this.onSlider('r', e.target.value));
    $('#sel-i').addEventListener('input', (e) => this.onSlider('i', e.target.value));
    this.refreshToolUi();
  },

  buildPalette() {
    const palEl = $('#palette');
    palEl.innerHTML = '';
    const tab = TABS.find(t => t.id === this.tab) || TABS[0];
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab.id));
    for (const it of tab.items) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'pal-btn';
      b.dataset.kind = it.kind; b.dataset.id = it.id;
      const ico = document.createElement('span'); ico.className = 'pal-ico';
      ico.textContent = it.icon;
      if (it.color) { ico.style.textShadow = '0 0 12px ' + it.color + ', 0 0 4px ' + it.color; }
      const lab = document.createElement('span'); lab.className = 'pal-lab'; lab.textContent = it.name;
      b.appendChild(ico); b.appendChild(lab);
      b.addEventListener('click', () => this.setTool({ kind: it.kind, id: it.id }));
      palEl.appendChild(b);
    }
    this.refreshToolUi();
  },

  setTool(tool) {
    this.tool = tool;
    if (tool.kind !== 'select') this.select(null);
    this.refreshToolUi();
  },

  refreshToolUi() {
    const t = this.tool;
    $('#tool-select').classList.toggle('active', t.kind === 'select');
    $('#tool-move').classList.toggle('active', t.kind === 'move');
    document.querySelectorAll('.pal-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.kind === t.kind && b.dataset.id === t.id);
    });
    const hint = $('#ed-tool-hint');
    if (hint) {
      if (t.kind === 'select') hint.textContent = 'Touche une lumière ou un objet pour le régler ou l\'enlever.';
      else if (t.kind === 'move') hint.textContent = 'Glisse le doigt pour déplacer la carte, pince pour zoomer.';
      else if (t.kind === 'ground') hint.textContent = 'Touche ou glisse sur les cases pour peindre : ' + GROUNDS[t.id].name + '.';
      else if (t.kind === 'light') hint.textContent = 'Touche une case pour poser : ' + LIGHTS[t.id].name + '.';
      else if (t.kind === 'object') hint.textContent = 'Touche une case pour poser : ' + OBJECTS[t.id].name + '.';
      else if (t.kind === 'erase') hint.textContent = 'Touche un objet ou une lumière pour l\'effacer.';
    }
  },

  /* ---------- Entrée / sortie du mode éditeur ---------- */
  enter() {
    App.mode = 'editor';
    if (App.game) App.game.stop();
    this.sel = null;
    this.select(null);
    this.zoom = 1;
    this.centerOnStart();
    Renderer.markMapChanged();
    this.refreshToolUi();
  },

  centerOnStart() {
    const dun = App.dun;
    let h = dun.objects.find(o => o.t === 'hero');
    if (h) { this.cam.x = (h.x + 0.5) * T; this.cam.y = (h.y + 0.5) * T; }
    else { this.cam.x = dun.w * T / 2; this.cam.y = dun.h * T / 2; }
    Renderer.updateScale(); Renderer.cam.x = this.cam.x; Renderer.cam.y = this.cam.y; Renderer.clampCam();
    this.cam.x = Renderer.cam.x; this.cam.y = Renderer.cam.y;
  },

  zoomBy(f) {
    this.zoom = clamp(this.zoom * f, 0.4, 2.6);
    Renderer.updateScale();
    Renderer.clampCam();
    this.cam.x = Renderer.cam.x; this.cam.y = Renderer.cam.y;
  },

  /* ---------- Coordonnées ---------- */
  tileAt(clientX, clientY) {
    const R = Renderer;
    const rect = R.canvas.getBoundingClientRect();
    const wp = R.screenToWorld(clientX - rect.left, clientY - rect.top);
    return { x: wp.x / T, y: wp.y / T, tx: Math.floor(wp.x / T), ty: Math.floor(wp.y / T) };
  },

  /* ---------- Gestes tactiles ---------- */
  onDown(e) {
    if (App.mode !== 'editor') return;
    e.preventDefault();
    Renderer.canvas.setPointerCapture && Renderer.canvas.setPointerCapture(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 1) {
      this.downX = e.clientX; this.downY = e.clientY; this.downTime = performance.now(); this.moved = 0;
      this.panLast = { x: e.clientX, y: e.clientY };
      const t = this.tool;
      if (t.kind === 'ground' || t.kind === 'light' || t.kind === 'object' || t.kind === 'erase') {
        this.painting = true; this.lastTile = null;
        this.applyAt(e.clientX, e.clientY);
      } else if (t.kind === 'select') {
        this.selectAt(e.clientX, e.clientY);
      }
      // 'move' : le déplacement se fait dans onMove
    } else if (this.pointers.size === 2) {
      this.painting = false; this.lastTile = null;
      const pts = Array.from(this.pointers.values());
      this.pinch = { d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), cx: (pts[0].x + pts[1].x) / 2, cy: (pts[0].y + pts[1].y) / 2 };
    }
  },

  onMove(e) {
    if (App.mode !== 'editor') return;
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    e.preventDefault();
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    this.moved += Math.abs(dx) + Math.abs(dy);
    if (this.pointers.size === 2 && this.pinch) {
      const pts = Array.from(this.pointers.values());
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const cx = (pts[0].x + pts[1].x) / 2, cy = (pts[0].y + pts[1].y) / 2;
      // déplacement
      const R = Renderer;
      this.cam.x -= (cx - this.pinch.cx) / R.scale;
      this.cam.y -= (cy - this.pinch.cy) / R.scale;
      // zoom
      if (this.pinch.d > 10 && d > 10) {
        this.zoom = clamp(this.zoom * (d / this.pinch.d), 0.4, 2.6);
      }
      this.pinch = { d, cx, cy };
      R.updateScale(); R.clampCam(); this.cam.x = R.cam.x; this.cam.y = R.cam.y;
      return;
    }
    if (this.pointers.size !== 1) return;
    if (this.tool.kind === 'move') {
      const R = Renderer;
      this.cam.x -= dx / R.scale; this.cam.y -= dy / R.scale;
      R.updateScale(); R.clampCam(); this.cam.x = R.cam.x; this.cam.y = R.cam.y;
    } else if (this.painting) {
      this.applyAt(e.clientX, e.clientY);
    }
  },

  onUp(e) {
    if (App.mode !== 'editor') return;
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.pinch = null;
    if (this.pointers.size === 0) { this.painting = false; this.lastTile = null; }
    if (this.sel && this.sel.kind === 'light') {
      // la lumière a pu changer : on rafraîchit les polygones
      Renderer.markMapChanged();
    }
  },

  /* ---------- Peinture ---------- */
  applyAt(clientX, clientY) {
    const p = this.tileAt(clientX, clientY);
    const dun = App.dun;
    if (p.tx < 0 || p.ty < 0 || p.tx >= dun.w || p.ty >= dun.h) return;
    const key = p.tx + ',' + p.ty;
    if (key === this.lastTile) return;
    this.lastTile = key;
    const tool = this.tool;
    let changed = false;
    if (tool.kind === 'ground') {
      const ch = GROUNDS[tool.id].ch;
      if (groundAt(dun, p.tx, p.ty) !== ch) {
        setGround(dun, p.tx, p.ty, ch);
        if (ch === '#' || ch === ' ') {
          // un mur ou du vide ne garde aucun objet
          dun.objects = dun.objects.filter(o => !(o.x === p.tx && o.y === p.ty));
        } else if (ch === '~') {
          dun.objects = dun.objects.filter(o => !(o.x === p.tx && o.y === p.ty));
        }
        if (ch === ' ') dun.lights = dun.lights.filter(l => !(l.x === p.tx && l.y === p.ty));
        changed = true;
      }
    } else if (tool.kind === 'light') {
      const def = LIGHTS[tool.id];
      if (groundAt(dun, p.tx, p.ty) === ' ') { setGround(dun, p.tx, p.ty, '.'); changed = true; }
      const ex = lightAt(dun, p.tx, p.ty);
      if (ex) { ex.t = tool.id; ex.c = def.c; ex.r = def.r; ex.i = def.i; }
      else dun.lights.push({ t: tool.id, x: p.tx, y: p.ty, c: def.c, r: def.r, i: def.i });
      changed = true;
    } else if (tool.kind === 'object') {
      if (tool.id === 'hero') {
        if (groundAt(dun, p.tx, p.ty) === ' ' || groundAt(dun, p.tx, p.ty) === '#' || groundAt(dun, p.tx, p.ty) === '~') {
          setGround(dun, p.tx, p.ty, '.');
        }
        const h = dun.objects.find(o => o.t === 'hero');
        if (h) { h.x = p.tx; h.y = p.ty; }
        else dun.objects.push({ t: 'hero', x: p.tx, y: p.ty });
        changed = true;
      } else if (tool.id === 'exit' && dun.objects.find(o => o.t === 'exit')) {
        const ex = dun.objects.find(o => o.t === 'exit'); ex.x = p.tx; ex.y = p.ty;
        if (groundAt(dun, p.tx, p.ty) === ' ') setGround(dun, p.tx, p.ty, '.');
        changed = true;
      } else {
        if (groundAt(dun, p.tx, p.ty) === ' ' || groundAt(dun, p.tx, p.ty) === '#' || groundAt(dun, p.tx, p.ty) === '~') {
          setGround(dun, p.tx, p.ty, '.');
        }
        const ex = objectAt(dun, p.tx, p.ty);
        if (ex) { if (ex.t !== tool.id) { ex.t = tool.id; } }
        else dun.objects.push({ t: tool.id, x: p.tx, y: p.ty });
        changed = true;
      }
    } else if (tool.kind === 'erase') {
      const n0 = dun.objects.length + dun.lights.length;
      dun.objects = dun.objects.filter(o => !(o.x === p.tx && o.y === p.ty));
      dun.lights = dun.lights.filter(l => !(l.x === p.tx && l.y === p.ty));
      changed = (dun.objects.length + dun.lights.length) !== n0;
      if (this.sel && !dun.objects.includes(this.sel.ref) && !dun.lights.includes(this.sel.ref)) this.select(null);
    }
    if (changed) {
      Renderer.markMapChanged();
      if (this.sel) {
        // l'objet sélectionné a peut-être été retiré
        if (!dun.objects.includes(this.sel.ref) && !dun.lights.includes(this.sel.ref)) this.select(null);
        else this.refreshSelPanel();
      }
      if (App.scheduleSave) App.scheduleSave();
    }
  },

  /* ---------- Sélection et réglages ---------- */
  select(sel) {
    this.sel = sel;
    this.refreshSelPanel();
  },

  selectAt(clientX, clientY) {
    const p = this.tileAt(clientX, clientY);
    const dun = App.dun;
    let best = null, bd = 0.85;
    for (const L of dun.lights) {
      const d = Math.hypot(L.x + 0.5 - p.x, L.y + 0.5 - p.y);
      if (d < bd) { bd = d; best = { kind: 'light', ref: L }; }
    }
    for (const o of dun.objects) {
      if (best && best.kind === 'light') break;
      const d = Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.y);
      if (d < bd) { bd = d; best = { kind: 'object', ref: o }; }
    }
    this.select(best);
  },

  deleteSelected() {
    if (!this.sel) return;
    const dun = App.dun;
    if (this.sel.kind === 'light') dun.lights = dun.lights.filter(l => l !== this.sel.ref);
    else dun.objects = dun.objects.filter(o => o !== this.sel.ref);
    this.select(null);
    Renderer.markMapChanged();
    if (App.scheduleSave) App.scheduleSave();
  },

  swapType(newType) {
    if (!this.sel) return;
    const dun = App.dun;
    if (this.sel.kind === 'light') {
      const def = LIGHTS[newType]; if (!def) return;
      const L = this.sel.ref;
      L.t = newType; L.c = def.c; L.r = def.r; L.i = def.i;
    } else {
      const def = OBJECTS[newType]; if (!def) return;
      const o = this.sel.ref;
      // un seul héros et une seule sortie dans le donjon
      if (newType === 'hero' || newType === 'exit') {
        const ex = dun.objects.find(x => x !== o && x.t === newType);
        if (ex) {
          const tx = o.x, ty = o.y;
          dun.objects = dun.objects.filter(x => x !== o);
          ex.x = tx; ex.y = ty;
          this.sel = { kind: 'object', ref: ex };
          Renderer.markMapChanged(); this.refreshSelPanel();
          if (App.scheduleSave) App.scheduleSave();
          return;
        }
      }
      o.t = newType;
    }
    Renderer.markMapChanged();
    this.refreshSelPanel();
    if (App.scheduleSave) App.scheduleSave();
  },

  onSlider(which, value) {
    if (!this.sel || this.sel.kind !== 'light') return;
    const L = this.sel.ref;
    const v = parseFloat(value);
    if (!isFinite(v)) return;
    if (which === 'r') { L.r = clamp(v, 1.5, 12); $('#sel-rv').textContent = L.r.toFixed(1) + ' cases'; }
    else { L.i = clamp(v, 0.15, 2); $('#sel-iv').textContent = Math.round(L.i * 100) + ' %'; }
    Renderer.markMapChanged();
    if (App.scheduleSave) App.scheduleSave();
  },

  refreshSelPanel() {
    const panel = $('#sel-panel');
    if (!panel) return;
    const sel = this.sel;
    if (!sel || (!App.dun.lights.includes(sel.ref) && !App.dun.objects.includes(sel.ref))) {
      this.sel = null;
      panel.classList.add('hidden');
      return;
    }
    panel.classList.remove('hidden');
    const typesEl = $('#sel-types'), colorsEl = $('#sel-colors'), slidersEl = $('#sel-sliders');
    typesEl.innerHTML = ''; colorsEl.innerHTML = '';
    if (sel.kind === 'light') {
      const L = sel.ref;
      const def = LIGHTS[L.t] || LIGHTS.torch;
      $('#sel-title').textContent = '💡 ' + def.name;
      for (const id of Object.keys(LIGHTS)) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'chip' + (L.t === id ? ' active' : '');
        b.textContent = LIGHTS[id].icon + ' ' + LIGHTS[id].name;
        b.addEventListener('click', () => this.swapType(id));
        typesEl.appendChild(b);
      }
      for (const c of LIGHT_COLORS) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'swatch' + (String(L.c).toLowerCase() === c[0] ? ' active' : '');
        b.style.background = c[0]; b.title = c[1]; b.setAttribute('aria-label', 'Couleur ' + c[1]);
        b.addEventListener('click', () => {
          L.c = c[0];
          this.refreshSelPanel();
          Renderer.markMapChanged();
          if (App.scheduleSave) App.scheduleSave();
        });
        colorsEl.appendChild(b);
      }
      colorsEl.classList.remove('hidden');
      slidersEl.classList.remove('hidden');
      $('#sel-r').value = L.r; $('#sel-rv').textContent = (+L.r).toFixed(1) + ' cases';
      $('#sel-i').value = L.i; $('#sel-iv').textContent = Math.round(L.i * 100) + ' %';
    } else {
      const o = sel.ref;
      const def = OBJECTS[o.t] || { name: o.t };
      $('#sel-title').textContent = (def.icon || '📦') + ' ' + def.name;
      const group = def.group === 'monsters' ? ['goblin', 'skeleton', 'bat', 'boss']
        : def.group === 'special' ? ['hero', 'exit', 'key', 'gold']
          : ['barrel', 'crate', 'chest', 'chest_locked', 'table', 'bed', 'pillar', 'portcullis', 'trap'];
      for (const id of group) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'chip' + (o.t === id ? ' active' : '');
        b.textContent = OBJECTS[id].icon + ' ' + OBJECTS[id].name;
        b.addEventListener('click', () => this.swapType(id));
        typesEl.appendChild(b);
      }
      colorsEl.classList.add('hidden');
      slidersEl.classList.add('hidden');
    }
  },

  /* ---------- Calque de sélection dessiné sur la carte ---------- */
  drawOverlay(ctx, t) {
    const sel = this.sel;
    if (!sel) return;
    const dun = App.dun;
    if (sel.kind === 'light') {
      const L = sel.ref;
      const cx = (L.x + 0.5) * T, cy = (L.y + 0.5) * T;
      const R = Math.max(1.5, L.r) * T;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,236,170,0.95)'; ctx.lineWidth = 2.6; ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -t * 24;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(20,14,30,0.8)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(cx, cy, 19 + Math.sin(t * 5) * 1.5, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(cx, cy, 19 + Math.sin(t * 5) * 1.5, 0, Math.PI * 2); ctx.stroke();
      // halo de la couleur choisie
      ctx.fillStyle = L.c; ctx.globalAlpha = 0.28;
      ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else {
      const o = sel.ref;
      const cx = (o.x + 0.5) * T, cy = (o.y + 0.5) * T;
      const s = 26 + Math.sin(t * 5) * 1.5;
      ctx.save();
      ctx.strokeStyle = 'rgba(20,14,30,0.8)'; ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.arc(cx, cy, s, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(cx, cy, s, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  },
};
