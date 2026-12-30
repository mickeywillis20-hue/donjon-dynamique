// game.js — le jeu : héros au doigt (joystick ou case touchée), monstres, clés, or, coffres, pièges, boss, sortie.
import { T, App, OBJECTS, clamp, groundAt } from './core.js';
import { Renderer } from './render.js';
import { los } from './lighting.js';

const MONSTERS = {
  goblin:   { name: 'Gobelin',        hp: 22,  dmg: 6,  speed: 2.15, aggro: 5.4, r: 0.27, atkRange: 0.95, atkCd: 0.95 },
  skeleton: { name: 'Squelette',      hp: 34,  dmg: 9,  speed: 1.7,  aggro: 5.2, r: 0.3,  atkRange: 0.95, atkCd: 1.1 },
  bat:      { name: 'Chauve-souris',  hp: 12,  dmg: 4,  speed: 2.9,  aggro: 4.6, r: 0.24, atkRange: 0.85, atkCd: 0.8, fly: true },
  boss:     { name: 'Gardien du donjon', hp: 115, dmg: 16, speed: 1.5, aggro: 7.5, r: 0.4, atkRange: 1.25, atkCd: 1.25 },
};
const WALK_CH = { '.': 1, ',': 1, '"': 1, 'd': 1, 's': 1 };

export const Game = {
  running: false,
  hero: { x: 2.5, y: 2.5, fx: 0, fy: 1, moving: false, invuln: 0, attackAnim: -1, attackCd: 0 },
  monsters: [],
  closedGates: new Set(),
  opened: new Set(),
  collected: new Set(),
  trapAnim: new Map(),
  trapCd: new Map(),
  keys: 0, gold: 0, hp: 100, maxHp: 100,
  rooms: [], roomOf: null, seenRooms: null, roomsTotal: 0, roomsSeen: 0,
  state: 'play', exitSealed: false, exitIdx: -1,
  top: [],
  joy: { active: false, x: 0, y: 0 },
  path: [], targetMonster: null,
  floats: [], sparks: [],
  heroLight: { t: 'hero', x: 0, y: 0, c: '#ffe2b8', r: 4.4, i: 0.85 },
  heroSight: { t: 'sight', x: 0, y: 0, c: '#b9c8ff', r: 6.6, i: 0.32 },
  exitLight: { t: 'exit', x: 0, y: 0, c: '#a06bff', r: 3.6, i: 0.9, _dead: true },
  chase: 0,
  time: 0,
  hintCd: {},

  /* ------------------------------------------------------------ */
  start() {
    this.resetRun();
    this.running = true;
  },
  stop() { this.running = false; },

  onMapChanged() {
    if (this.running) this.resetRun();
  },

  resetRun() {
    const dun = App.dun;
    this.hero = { x: 2.5, y: 2.5, fx: 0, fy: 1, moving: false, invuln: 0, attackAnim: -1, attackCd: 0 };
    this.monsters = [];
    this.closedGates = new Set();
    this.opened = new Set();
    this.collected = new Set();
    this.trapAnim = new Map();
    this.trapCd = new Map();
    this.keys = 0; this.gold = 0; this.hp = this.maxHp = 100;
    this.state = 'play';
    this.path = []; this.targetMonster = null;
    this.floats = []; this.sparks = [];
    this.hintCd = {};
    this.joy.active = false; this.joy.x = 0; this.joy.y = 0;

    // position du héros
    let heroObj = null, exitObj = null;
    for (let i = 0; i < dun.objects.length; i++) {
      const o = dun.objects[i];
      if (o.t === 'hero' && !heroObj) heroObj = o;
      if (o.t === 'exit' && !exitObj) { exitObj = o; this.exitIdx = i; }
    }
    if (heroObj) { this.hero.x = heroObj.x + 0.5; this.hero.y = heroObj.y + 0.5; }
    else {
      // pas de héros posé : première case marchable
      let found = false;
      for (let y = 0; y < dun.h && !found; y++) for (let x = 0; x < dun.w && !found; x++) {
        if (WALK_CH[dun.rows[y][x]] && !this.solidObjAt(x, y)) { this.hero.x = x + 0.5; this.hero.y = y + 0.5; found = true; }
      }
    }

    // monstres, herses, sortie
    let bossAlive = false;
    for (let i = 0; i < dun.objects.length; i++) {
      const o = dun.objects[i];
      if (MONSTERS[o.t]) {
        const def = MONSTERS[o.t];
        this.monsters.push({
          idx: i, kind: o.t, def, x: o.x + 0.5, y: o.y + 0.5, hx: o.x + 0.5, hy: o.y + 0.5,
          hp: def.hp, maxHp: def.hp, alive: true, awake: false, atkCd: 0.6 + Math.random() * 0.4,
          attackAnim: 0, hurt: 0, moving: false, seed: (o.x * 5 + o.y * 3) % 10,
        });
        if (o.t === 'boss') bossAlive = true;
      } else if (o.t === 'portcullis') {
        this.closedGates.add(o.x + ',' + o.y);
      }
    }
    this.exitSealed = bossAlive;
    this.exitLight._dead = true;
    if (exitObj) {
      this.exitLight._dead = false;
      this.exitLight.x = exitObj.x; this.exitLight.y = exitObj.y;
      this.exitLight.c = bossAlive ? '#ff5a6a' : '#a06bff';
    }

    // salles (détectées automatiquement : zones larges de cases marchables)
    const res = this.detectRooms(dun);
    this.rooms = res.rooms; this.roomOf = res.roomOf;
    this.roomsTotal = res.rooms.length; this.roomsSeen = 0;
    this.seenRooms = new Uint8Array(res.rooms.length);

    // lumière du héros
    this.heroLight.x = this.hero.x; this.heroLight.y = this.hero.y;
    this.heroSight.x = this.hero.x; this.heroSight.y = this.hero.y;

    const R = Renderer;
    R.cam.x = this.hero.x * T; R.cam.y = this.hero.y * T;
    R.heroTile = -1;
    if (R.explored) R.explored.fill(0);
    R.visDirty = true;
    App.lightDirty = true;
    this.checkRoom();
    if (App.updateHud) App.updateHud();
  },

  detectRooms(dun) {
    const w = dun.w, h = dun.h;
    const core = new Uint8Array(w * h);
    // une porte sépare deux salles : elle compte comme marchable pour le héros, pas pour découper les salles
    const walk = (x, y) => { const c = groundAt(dun, x, y); return c === '.' || c === ',' || c === '"' || c === 's'; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!walk(x, y)) continue;
      let cnt = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((dx || dy) && walk(x + dx, y + dy)) cnt++;
      }
      if (cnt >= 6) core[y * w + x] = 1;
    }
    const roomOf = new Int16Array(w * h).fill(-1);
    const rooms = [];
    const stack = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i0 = y * w + x;
      if (!core[i0] || roomOf[i0] >= 0) continue;
      const id = rooms.length;
      const tiles = [];
      let x0 = x, x1 = x, y0 = y, y1 = y;
      stack.push(i0); roomOf[i0] = id;
      while (stack.length) {
        const i = stack.pop();
        const cx = i % w, cy = (i / w) | 0;
        tiles.push(i);
        if (cx < x0) x0 = cx; if (cx > x1) x1 = cx; if (cy < y0) y0 = cy; if (cy > y1) y1 = cy;
        const nb = [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]];
        for (const n of nb) {
          if (n[0] < 0 || n[1] < 0 || n[0] >= w || n[1] >= h) continue;
          const j = n[1] * w + n[0];
          if (core[j] && roomOf[j] < 0) { roomOf[j] = id; stack.push(j); }
        }
      }
      if (x1 - x0 + 1 >= 3 && y1 - y0 + 1 >= 3) rooms.push({ x0, y0, x1, y1, tiles });
      else for (const i of tiles) roomOf[i] = -1;
    }
    // les salles rejetées ne doivent pas compter : on renvoie roomOf cohérent
    return { rooms, roomOf };
  },

  checkRoom() {
    const dun = App.dun;
    const tx = this.hero.x | 0, ty = this.hero.y | 0;
    if (tx < 0 || ty < 0 || tx >= dun.w || ty >= dun.h) return;
    const id = this.roomOf ? this.roomOf[ty * dun.w + tx] : -1;
    if (id >= 0 && !this.seenRooms[id]) {
      this.seenRooms[id] = 1;
      this.roomsSeen++;
      const r = this.rooms[id];
      const name = id === 0 ? 'Entrée du donjon' : (this.roomsSeen === this.roomsTotal ? 'Dernière salle' : 'Nouvelle salle');
      this.float((r.x0 + r.x1 + 1) / 2, r.y0 + 0.6, name + ' explorée !', '#ffe08a');
      if (App.updateHud) App.updateHud();
    }
  },

  /* ------------------------------------------------------------ */
  walkable(tx, ty) {
    const dun = App.dun;
    if (tx < 0 || ty < 0 || tx >= dun.w || ty >= dun.h) return false;
    return !!WALK_CH[dun.rows[ty][tx]];
  },
  solidObjAt(tx, ty, skipIdx) {
    const dun = App.dun;
    for (let i = 0; i < dun.objects.length; i++) {
      const o = dun.objects[i];
      if (o.x !== tx || o.y !== ty) continue;
      if (!OBJECTS[o.t] || !OBJECTS[o.t].solid) continue;
      if (o.t === 'portcullis' && this.opened.has(i)) continue;
      if (i === skipIdx) continue;
      return true;
    }
    return false;
  },
  // collision d'un cercle (x, y en cases, rayon r) avec les murs, l'eau, le vide, le mobilier et les herses fermées
  collides(x, y, r, fly) {
    const dun = App.dun;
    const x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y - r), y1 = Math.floor(y + r);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        let blocked;
        if (tx < 0 || ty < 0 || tx >= dun.w || ty >= dun.h) blocked = true;
        else {
          const ch = dun.rows[ty][tx];
          blocked = !(!!WALK_CH[ch] || (fly && ch === '~'));
        }
        if (!blocked) continue;
        const nx = clamp(x, tx, tx + 1), ny = clamp(y, ty, ty + 1);
        const ddx = x - nx, ddy = y - ny;
        if (ddx * ddx + ddy * ddy < r * r) return true;
      }
    }
    // objets solides proches
    for (let i = 0; i < dun.objects.length; i++) {
      const o = dun.objects[i];
      if (!OBJECTS[o.t] || !OBJECTS[o.t].solid) continue;
      if (o.t === 'portcullis' && this.opened.has(i)) continue;
      if (Math.abs(o.x + 0.5 - x) > 1 || Math.abs(o.y + 0.5 - y) > 1) continue;
      const ddx = x - (o.x + 0.5), ddy = y - (o.y + 0.5);
      const rr2 = r + 0.33;
      if (ddx * ddx + ddy * ddy < rr2 * rr2) return true;
    }
    return false;
  },

  /* ------------------------------------------------------------ */
  setJoy(x, y, active) {
    this.joy.active = active; this.joy.x = x; this.joy.y = y;
    if (active && (x || y)) { this.path.length = 0; this.targetMonster = null; }
  },

  // BFS : chemin le plus court en cases marchables
  bfs(sx, sy, goals) {
    const dun = App.dun, w = dun.w, h = dun.h;
    const goalSet = new Set(goals.map(g => g[1] * w + g[0]));
    const prev = new Int32Array(w * h).fill(-2);
    const q = [sy * w + sx];
    prev[sy * w + sx] = -1;
    let found = -1;
    for (let qi = 0; qi < q.length; qi++) {
      const cur = q[qi];
      if (goalSet.has(cur)) { found = cur; break; }
      const cx = cur % w, cy = (cur / w) | 0;
      const nb = [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]];
      for (const n of nb) {
        if (!this.walkable(n[0], n[1])) continue;
        const j = n[1] * w + n[0];
        if (prev[j] !== -2) continue;
        if (this.solidObjAt(n[0], n[1])) continue;
        prev[j] = cur; q.push(j);
      }
    }
    if (found < 0) return null;
    const path = [];
    let c = found;
    while (c >= 0 && prev[c] >= 0) { path.push({ x: (c % w) + 0.5, y: ((c / w) | 0) + 0.5 }); c = prev[c]; }
    path.reverse();
    return path;
  },

  pathTo(tx, ty) {
    const h = this.hero;
    const sx = h.x | 0, sy = h.y | 0;
    if (sx === tx && sy === ty) { this.path.length = 0; return true; }
    let goals = [[tx, ty]];
    if (!this.walkable(tx, ty) || this.solidObjAt(tx, ty)) {
      goals = [[tx + 1, ty], [tx - 1, ty], [tx, ty + 1], [tx, ty - 1]].filter(g => this.walkable(g[0], g[1]) && !this.solidObjAt(g[0], g[1]));
      if (!goals.length) return false;
    }
    const path = this.bfs(sx, sy, goals);
    if (!path) return false;
    this.path = path;
    return true;
  },

  // toucher sur la carte en jeu : attaquer un monstre ou marcher vers la case
  tap(clientX, clientY) {
    if (!this.running || this.state !== 'play') return;
    const R = Renderer;
    const rect = R.canvas.getBoundingClientRect();
    const wp = R.screenToWorld(clientX - rect.left, clientY - rect.top);
    const tx = Math.floor(wp.x / T), ty = Math.floor(wp.y / T);
    const h = this.hero;
    // 1) un monstre sous le doigt ?
    let best = null, bd = 0.95;
    for (const m of this.monsters) {
      if (!m.alive) continue;
      const d = Math.hypot(wp.x / T - m.x, wp.y / T - m.y);
      if (d < bd) { bd = d; best = m; }
    }
    if (best) {
      this.targetMonster = best;
      const dHero = Math.hypot(best.x - h.x, best.y - h.y);
      if (dHero <= 1.75) {
        this.faceTo(best.x, best.y);
        this.tryAttack(best);
      } else {
        if (!this.pathTo(best.x | 0, best.y | 0)) this.setHint('Chemin bloqué');
      }
      return;
    }
    // 2) marcher vers la case touchée
    this.targetMonster = null;
    if (tx < 0 || ty < 0 || tx >= App.dun.w || ty >= App.dun.h) return;
    if (!this.pathTo(tx, ty)) {
      if (!this.walkable(tx, ty)) this.setHint('Impossible d\'aller là');
    }
  },

  faceTo(tx, ty) {
    const h = this.hero, dx = tx - h.x, dy = ty - h.y, d = Math.hypot(dx, dy);
    if (d > 0.001) { h.fx = dx / d; h.fy = dy / d; }
  },

  setHint(text, sec) {
    const now = this.time;
    if (this.hintCd[text] && now < this.hintCd[text]) return;
    this.hintCd[text] = now + (sec || 2.2);
    if (App.showHint) App.showHint(text);
  },

  float(x, y, text, color) {
    this.floats.push({ x, y, text, color: color || '#fff', t0: this.time, life: 1.0 });
    if (this.floats.length > 24) this.floats.shift();
  },
  spark(x, y, color, n) {
    for (let i = 0; i < (n || 6); i++) {
      const a = Math.random() * Math.PI * 2, s = 1.2 + Math.random() * 2.6;
      this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t0: this.time, life: 0.35 + Math.random() * 0.25, color: color || '#ffe08a' });
    }
    if (this.sparks.length > 90) this.sparks.splice(0, this.sparks.length - 90);
  },

  /* ------------------------------------------------------------ */
  tryAttack(target) {
    const h = this.hero;
    if (this.state !== 'play' || h.attackCd > 0) return;
    let best = target || null;
    if (!best) {
      let bd = 1.8;
      for (const m of this.monsters) {
        if (!m.alive) continue;
        const d = Math.hypot(m.x - h.x, m.y - h.y);
        if (d < bd) { bd = d; best = m; }
      }
    }
    h.attackCd = 0.45;
    h.attackAnim = 0.26;
    if (!best) return;
    this.faceTo(best.x, best.y);
    const crit = Math.random() < 0.12;
    let dmg = 15 + Math.floor(Math.random() * 7);
    if (crit) dmg = Math.round(dmg * 1.6);
    this.hitMonster(best, dmg, crit);
  },

  hitMonster(m, dmg, crit) {
    if (!m.alive) return;
    m.hp -= dmg;
    m.hurt = 0.2;
    m.awake = true;
    this.float(m.x, m.y - 0.55, (crit ? '💥 ' : '') + dmg, crit ? '#ffd166' : '#ffffff');
    this.spark(m.x, m.y - 0.1, m.kind === 'boss' ? '#ff8a5a' : '#ffe08a', crit ? 9 : 5);
    // petit recul
    const h = this.hero;
    const dx = m.x - h.x, dy = m.y - h.y, d = Math.hypot(dx, dy) || 1;
    const kx = m.x + (dx / d) * 0.18, ky = m.y + (dy / d) * 0.18;
    if (!this.collides(kx, ky, m.def.r, m.def.fly)) { m.x = kx; m.y = ky; }
    if (m.hp <= 0) {
      m.alive = false; m.hp = 0;
      this.spark(m.x, m.y, '#ffb056', 14);
      this.float(m.x, m.y - 0.8, 'Vaincu !', '#9dff9d');
      if (m.kind === 'boss') {
        this.exitSealed = false;
        this.exitLight.c = '#a06bff';
        this.setHint('Le Gardien est vaincu ! Le portail de sortie est ouvert 🌀', 4);
      }
    }
  },

  hurtHero(dmg, fromX, fromY) {
    const h = this.hero;
    if (this.state !== 'play' || h.invuln > 0) return;
    this.hp -= dmg;
    h.invuln = 0.55;
    this.float(h.x, h.y - 0.6, '-' + dmg, '#ff6b6b');
    this.spark(h.x, h.y - 0.1, '#ff6b6b', 6);
    if (fromX !== undefined) {
      const dx = h.x - fromX, dy = h.y - fromY, d = Math.hypot(dx, dy) || 1;
      const kx = h.x + (dx / d) * 0.22, ky = h.y + (dy / d) * 0.22;
      if (!this.collides(kx, ky, 0.3)) { h.x = kx; h.y = ky; }
    }
    if (this.hp <= 0) {
      this.hp = 0;
      this.state = 'dead';
      this.setHint('Tu es tombé…', 3);
      if (App.showEnd) App.showEnd(false, this.stats());
    }
    if (App.updateHud) App.updateHud();
  },

  stats() {
    return { gold: this.gold, keys: this.keys, rooms: this.roomsSeen, roomsTotal: this.roomsTotal, time: Math.round(this.time) };
  },

  win() {
    if (this.state !== 'play') return;
    this.state = 'win';
    this.joy.active = false;
    if (App.showEnd) App.showEnd(true, this.stats());
  },

  /* ------------------------------------------------------------ */
  update(dt) {
    if (!this.running) return;
    if (!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.05);
    const t = this.time += dt;
    const h = this.hero;
    if (this.state !== 'play') {
      this.updateFx(dt);
      return;
    }
    h.invuln = Math.max(0, h.invuln - dt);
    h.attackCd = Math.max(0, h.attackCd - dt);
    if (h.attackAnim >= 0) { h.attackAnim -= dt; if (h.attackAnim < 0) h.attackAnim = -1; }

    // --- déplacement du héros ---
    const speed = 3.7;
    let vx = 0, vy = 0;
    if (this.joy.active && (this.joy.x || this.joy.y)) {
      const m = Math.hypot(this.joy.x, this.joy.y);
      const k = Math.min(1, m);
      vx = (this.joy.x / (m || 1)) * k; vy = (this.joy.y / (m || 1)) * k;
    } else if (this.path.length) {
      // avance de case en case
      let remain = speed * dt;
      while (remain > 0 && this.path.length) {
        const wp = this.path[0];
        const dx = wp.x - h.x, dy = wp.y - h.y;
        const d = Math.hypot(dx, dy);
        if (d < 0.06) { this.path.shift(); continue; }
        const step = Math.min(remain, d);
        vx = dx / d; vy = dy / d;
        const nx = h.x + vx * step, ny = h.y + vy * step;
        if (!this.collides(nx, h.y, 0.3)) h.x = nx;
        if (!this.collides(h.x, ny, 0.3)) h.y = ny;
        remain -= step;
        this.faceTo(h.x + vx, h.y + vy);
        break;
      }
      vx = 0; vy = 0; // le déplacement a déjà été appliqué
    }
    if (vx || vy) {
      const len = Math.hypot(vx, vy);
      const sp = len < 1 ? speed * len : speed; // joystick à moitié penché = marche lente
      const ux = vx / (len || 1), uy = vy / (len || 1);
      const nx = h.x + ux * sp * dt, ny = h.y + uy * sp * dt;
      if (!this.collides(nx, h.y, 0.3)) h.x = nx;
      if (!this.collides(h.x, ny, 0.3)) h.y = ny;
      h.fx = ux; h.fy = uy;
      h.moving = true;
    } else h.moving = false;

    // --- interactions avec les objets ---
    const dun = App.dun;
    for (let i = 0; i < dun.objects.length; i++) {
      const o = dun.objects[i];
      const ox = o.x + 0.5, oy = o.y + 0.5;
      const d = Math.hypot(ox - h.x, oy - h.y);
      if (o.t === 'key' && !this.collected.has(i) && d < 0.62) {
        this.collected.add(i); this.keys++;
        this.float(ox, oy - 0.5, '+1 🔑', '#ffd45a');
        this.spark(ox, oy, '#ffd45a', 5);
        this.setHint('Une clé ramassée ! Elle ouvre un coffre verrouillé ou une herse.', 3);
        if (App.updateHud) App.updateHud();
      } else if (o.t === 'gold' && !this.collected.has(i) && d < 0.62) {
        this.collected.add(i);
        const g = 10 + Math.floor(Math.random() * 11);
        this.gold += g;
        this.float(ox, oy - 0.5, '+' + g + ' 💰', '#ffd45a');
        this.spark(ox, oy, '#ffd45a', 4);
        if (App.updateHud) App.updateHud();
      } else if ((o.t === 'chest' || o.t === 'chest_locked') && !this.opened.has(i) && d < 1.02) {
        if (o.t === 'chest_locked' && this.keys <= 0) {
          this.setHint('Coffre verrouillé 🔐 : il te faut une clé 🔑', 2.5);
          continue;
        }
        this.opened.add(i);
        let g = 14 + Math.floor(Math.random() * 12);
        if (o.t === 'chest_locked') { this.keys--; g += 22; }
        this.gold += g;
        this.float(ox, oy - 0.7, '+' + g + ' 💰', '#ffd45a');
        this.spark(ox, oy - 0.2, '#ffe08a', 10);
        this.addGoldSparks(ox, oy);
        if (App.updateHud) App.updateHud();
      } else if (o.t === 'portcullis' && !this.opened.has(i) && d < 1.15) {
        if (this.keys > 0) {
          this.keys--; this.opened.add(i);
          this.closedGates.delete(o.x + ',' + o.y);
          App.lightDirty = true;
          this.float(ox, oy - 0.7, 'Herse ouverte !', '#c8b8ff');
          this.spark(ox, oy, '#c8b8ff', 10);
          this.setHint('La herse s\'est levée.', 2.2);
          if (App.updateHud) App.updateHud();
        } else {
          this.setHint('Herse fermée ⛓️ : il te faut une clé 🔑', 2.5);
        }
      } else if (o.t === 'exit' && d < 0.62) {
        if (this.exitSealed) this.setHint('Portail scellé 🔒 : bats le Gardien du donjon !', 2.8);
        else if (d < 0.45) this.win();
      }
    }

    // --- pièges ---
    for (let i = 0; i < dun.objects.length; i++) {
      const o = dun.objects[i];
      if (o.t !== 'trap') continue;
      let p = this.trapAnim.get(i) || 0;
      if (p > 0) {
        p += dt / 0.55;
        if (p >= 1) { this.trapAnim.delete(i); p = 0; } else this.trapAnim.set(i, p);
      }
      const on = ((h.y | 0) === o.y && (h.x | 0) === o.x);
      if (on && p === 0 && !(this.trapCd.get(i) > t)) {
        this.trapAnim.set(i, 0.001);
        this.trapCd.set(i, t + 2.6);
        this.spark(o.x + 0.5, o.y + 0.5, '#ffd0d0', 8);
        this.hurtHero(12, o.x + 0.5, o.y + 0.5);
        // les monstres proches du piège sont blessés aussi
        for (const m of this.monsters) {
          if (!m.alive) continue;
          if (Math.hypot(m.x - (o.x + 0.5), m.y - (o.y + 0.5)) < 0.85) this.hitMonster(m, 14, false);
        }
      }
    }

    // --- monstres ---
    const block = Renderer.block;
    for (const m of this.monsters) {
      if (!m.alive) continue;
      m.hurt = Math.max(0, m.hurt - dt);
      m.atkCd = Math.max(0, m.atkCd - dt);
      if (m.attackAnim > 0) m.attackAnim = Math.max(0, m.attackAnim - dt);
      const dx = h.x - m.x, dy = h.y - m.y, d = Math.hypot(dx, dy);
      const def = m.def;
      if (!m.awake) {
        if (d < def.aggro && (d < 1.4 || los(block, m.x, m.y, h.x, h.y))) m.awake = true;
      } else if (d > def.aggro * 2.1) {
        m.awake = false;
        // retourne à son poste
        const bx = m.hx - m.x, by = m.hy - m.y, bd = Math.hypot(bx, by);
        if (bd > 0.2) {
          const nx = m.x + (bx / bd) * def.speed * 0.6 * dt, ny = m.y + (by / bd) * def.speed * 0.6 * dt;
          if (!this.collides(nx, m.y, def.r, def.fly)) m.x = nx;
          if (!this.collides(m.x, ny, def.r, def.fly)) m.y = ny;
        }
      }
      if (m.awake && d <= def.aggro * 2.1) {
        if (d > def.atkRange * 0.78) {
          let ux = dx / (d || 1), uy = dy / (d || 1);
          if (m.kind === 'bat') {
            const wob = Math.sin(t * 6 + m.seed * 2.1) * 0.9;
            const wx = ux - uy * wob, wy = uy + ux * wob;
            const wl = Math.hypot(wx, wy) || 1;
            ux = wx / wl; uy = wy / wl;
          }
          const nx = m.x + ux * def.speed * dt, ny = m.y + uy * def.speed * dt;
          let movedX = false, movedY = false;
          if (!this.collides(nx, m.y, def.r, def.fly)) { m.x = nx; movedX = true; }
          if (!this.collides(m.x, ny, def.r, def.fly)) { m.y = ny; movedY = true; }
          // contourne un petit obstacle
          if (!movedX && !movedY) {
            const ang = Math.atan2(uy, ux) + (m.seed % 2 ? 1.1 : -1.1);
            const ax = m.x + Math.cos(ang) * def.speed * dt, ay = m.y + Math.sin(ang) * def.speed * dt;
            if (!this.collides(ax, m.y, def.r, def.fly)) m.x = ax;
            if (!this.collides(m.x, ay, def.r, def.fly)) m.y = ay;
          }
          m.moving = true;
        } else {
          m.moving = false;
          if (m.atkCd <= 0) {
            m.atkCd = def.atkCd;
            m.attackAnim = 0.3;
            this.hurtHero(def.dmg, m.x, m.y);
          }
        }
      } else m.moving = false;
      // attaque au contact : si le héros bouscule un monstre, il frappe
      if (d < 0.66 && h.attackCd <= 0) this.tryAttack(m);
    }

    // cible suivie : attaque dès qu'elle est à portée
    if (this.targetMonster && this.targetMonster.alive) {
      const m = this.targetMonster;
      const d = Math.hypot(m.x - h.x, m.y - h.y);
      if (d <= 1.6 && h.attackCd <= 0) { this.faceTo(m.x, m.y); this.tryAttack(m); }
    } else if (this.targetMonster && !this.targetMonster.alive) this.targetMonster = null;

    this.updateFx(dt);
    this.checkRoom();
    // zone de dégâts (pour les tests et le réglage)
    if (App.updateHud && (this._lastHp !== this.hp || this._lastKeys !== this.keys || this._lastGold !== this.gold)) {
      this._lastHp = this.hp; this._lastKeys = this.keys; this._lastGold = this.gold;
      App.updateHud();
    }
  },

  addGoldSparks(x, y) {
    for (let i = 0; i < 6; i++) {
      this.sparks.push({ x: x + (Math.random() - 0.5) * 0.4, y: y - 0.2 + Math.random() * 0.2, vx: (Math.random() - 0.5) * 0.5, vy: -0.8 - Math.random() * 0.9, t0: this.time, life: 0.7, color: '#ffe08a', gravity: 2.4 });
    }
  },

  updateFx() {
    const t = this.time;
    while (this.floats.length && t - this.floats[0].t0 > this.floats[0].life) this.floats.shift();
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      if (t - s.t0 > s.life) { this.sparks.splice(i, 1); continue; }
    }
  },

  /* ------------------------------------------------------------ */
  // Une lumière est-elle allumée (flamme visible) ?
  lampLit(L) { return !L._dead; },
  lampGlow(L) { return !L._dead; },

  drawOverlay(ctx, t) {
    // chemin prévu (petits points clairs)
    if (this.state === 'play' && this.path.length) {
      ctx.fillStyle = 'rgba(255,235,190,0.55)';
      let count = 0;
      for (const wp of this.path) {
        if (count++ > 30) break;
        const pulse = 0.7 + 0.3 * Math.sin(t * 6 - count * 0.5);
        ctx.beginPath(); ctx.arc(wp.x * T, wp.y * T, 4.2 * pulse, 0, Math.PI * 2); ctx.fill();
      }
    }
    // cible
    if (this.targetMonster && this.targetMonster.alive) {
      const m = this.targetMonster;
      ctx.strokeStyle = 'rgba(255,120,120,0.85)'; ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.arc(m.x * T, m.y * T + 4, (m.kind === 'boss' ? 38 : 24) + Math.sin(t * 5) * 2, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    // étincelles
    for (const s of this.sparks) {
      const k = (t - s.t0) / s.life;
      if (k < 0 || k > 1) continue;
      const age = t - s.t0;
      const px = (s.x + s.vx * age) * T, py = (s.y + s.vy * age + (s.gravity ? 0.5 * s.gravity * age * age : 0)) * T;
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = s.color;
      ctx.beginPath(); ctx.arc(px, py, 3.4 * (1 - k * 0.5), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // chiffres flottants
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 21px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    for (const f of this.floats) {
      const k = (t - f.t0) / f.life;
      if (k < 0 || k > 1) continue;
      const px = f.x * T, py = (f.y - k * 0.6) * T;
      ctx.globalAlpha = k < 0.75 ? 1 : (1 - k) / 0.25;
      ctx.lineWidth = 4.5; ctx.strokeStyle = 'rgba(8,6,16,0.85)';
      ctx.strokeText(f.text, px, py);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, px, py);
    }
    ctx.globalAlpha = 1;
  },
};
