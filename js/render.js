// render.js — boucle d'affichage : toile de fond, entités, lumières avec ombres, brouillard de guerre.
import { T, App, QUALITY, clamp, hexRgb, groundAt } from './core.js';
import * as art from './art.js';
import { makeBlocker, prepareLights, computeVisible, visibilityPolygon } from './lighting.js';

const TAU = Math.PI * 2;
const qs = (s) => document.querySelector(s);

// Vacillement d'une lumière : renvoie deux facteurs (-1..1).
export function flickerOf(L, t) {
  const seed = ((L.x | 0) * 13 + (L.y | 0) * 7) * 0.37 + (L.t ? L.t.charCodeAt(0) : 0);
  const typeGain = L.t === 'crystal' ? 0.4 : L.t === 'lantern' ? 0.55 : L.t === 'brazier' ? 1.15 : L.t === 'hero' ? 0.25 : 1;
  const a = (Math.sin(t * 11.3 + seed) * 0.5 + Math.sin(t * 23.7 + seed * 2.1) * 0.3 + Math.sin(t * 6.1 + seed * 0.7) * 0.2) * typeGain;
  const n = (0.65 + 0.35 * Math.sin(t * 3.7 + seed * 1.3)) * typeGain;
  return { a, n };
}

export const Renderer = {
  canvas: null, ctx: null, cw: 0, ch: 0, dpr: 1,
  baseScale: 1, zoom: 1, scale: 1,
  cam: { x: 0, y: 0 },
  lc: null, lctx: null, lw: 0, lh: 0, lightDown: 3,
  fg: null, fgctx: null, fgImg: null,
  vis: null, explored: null, visDirty: true, lastVis: 0,
  block: null, lights: [], heroTile: -1,
  top: 0, bottom: 0, // bandes réservées à l'interface (en pixels CSS)
  glowOn: true, vignetteOn: false,
  q: QUALITY.moyen,
  TARGET_W: 8.8, TARGET_H: 12.2,

  init(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
    this.applyQuality(true);
  },

  resolveQuality() {
    const chosen = App.quality;
    if (chosen === 'auto') {
      // Auto : Moyen sur téléphone, Haut sur grand écran.
      const big = Math.min(window.innerWidth, window.innerHeight) > 700 && (navigator.hardwareConcurrency || 4) >= 8;
      return big ? QUALITY.haut : QUALITY.moyen;
    }
    return QUALITY[chosen] || QUALITY.moyen;
  },

  applyQuality(doResize) {
    this.q = this.resolveQuality();
    App.qualityResolved = App.quality === 'auto' ? 'moyen' : App.quality;
    this.glowOn = this.q.glow;
    this.vignetteOn = this.q.vignette;
    if (doResize !== false) this.resize();
  },

  resize() {
    const cw = Math.max(300, window.innerWidth);
    const ch = Math.max(300, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, this.q.dpr);
    this.cw = cw; this.ch = ch; this.dpr = dpr;
    const c = this.canvas;
    c.width = Math.round(cw * dpr);
    c.height = Math.round(ch * dpr);
    c.style.width = cw + 'px';
    c.style.height = ch + 'px';
    // échelle : ~8,8 cases de large sur téléphone portrait, sans jamais dépasser
    let s = Math.min(cw / (this.TARGET_W * T), ch / (this.TARGET_H * T));
    s = Math.min(s, 1.9);
    this.baseScale = s;
    this.lightDown = this.q.lightDown;
    this.lw = Math.max(16, Math.ceil(c.width / this.lightDown));
    this.lh = Math.max(16, Math.ceil(c.height / this.lightDown));
    this.lc = document.createElement('canvas'); this.lc.width = this.lw; this.lc.height = this.lh;
    this.lctx = this.lc.getContext('2d');
    if (App.dun) {
      this.fg = document.createElement('canvas'); this.fg.width = App.dun.w * 2; this.fg.height = App.dun.h * 2;
      this.fgctx = this.fg.getContext('2d');
      this.fgImg = this.fgctx.createImageData(this.fg.width, this.fg.height);
    }
  },

  /* ---------- Toile de fond et lumières ---------- */
  rebuildBase() {
    const dun = App.dun;
    App.base = art.paintBase(dun);
    App.baseDirty = false;
    App.lightDirty = true;
    if (!this.fg || this.fg.width !== dun.w * 2 || this.fg.height !== dun.h * 2) {
      this.fg = document.createElement('canvas'); this.fg.width = dun.w * 2; this.fg.height = dun.h * 2;
      this.fgctx = this.fg.getContext('2d');
      this.fgImg = this.fgctx.createImageData(dun.w * 2, dun.h * 2);
    }
    if (this.vis && this.vis.length !== dun.w * dun.h) this.vis = null;
  },

  markMapChanged() {
    App.baseDirty = true;
    App.lightDirty = true;
    this.heroTile = -1;
    if (App.game) App.game.onMapChanged();
  },

  // changement complet de donjon (autre emplacement) : on oublie tout le cache
  markDungeonChanged() {
    App.baseDirty = true;
    App.lightDirty = true;
    this.heroTile = -1;
    this.vis = null; this.explored = null; this.fg = null;
  },

  prepare() {
    const dun = App.dun;
    const g = App.game;
    const inGame = App.mode === 'game' && g && g.running;
    this.block = makeBlocker(dun, inGame ? g.closedGates : null);
    const list = dun.lights.slice();
    if (inGame) {
      list.push(g.heroLight, g.heroSight, g.exitLight);
    }
    prepareLights(dun, this.block, list);
    if (inGame) {
      // la lumière du héros suit le héros : polygone recalculé quand il change de case
      const h = g.hero;
      g.heroLight._dead = false; g.heroLight._o = { x: h.x, y: h.y }; g.heroLight._poly = visibilityPolygon(this.block, h.x, h.y, g.heroLight.r);
      g.heroSight._dead = false; g.heroSight._o = { x: h.x, y: h.y }; g.heroSight._poly = visibilityPolygon(this.block, h.x, h.y, g.heroSight.r);
      this.heroTile = (h.y | 0) * dun.w + (h.x | 0);
    }
    this.lights = list;
    if (!this.vis || this.vis.length !== dun.w * dun.h) {
      this.vis = new Uint8Array(dun.w * dun.h);
      this.explored = new Uint8Array(dun.w * dun.h);
    }
    this.visDirty = true;
    App.lightDirty = false;
  },

  updateHeroLight() {
    const g = App.game, h = g.hero, dun = App.dun;
    const tile = (h.y | 0) * dun.w + (h.x | 0);
    if (tile === this.heroTile) return false;
    this.heroTile = tile;
    g.heroLight._o = { x: h.x, y: h.y };
    g.heroLight._poly = visibilityPolygon(this.block, h.x, h.y, g.heroLight.r);
    g.heroSight._o = { x: h.x, y: h.y };
    g.heroSight._poly = visibilityPolygon(this.block, h.x, h.y, g.heroSight.r);
    return true;
  },

  updateVisibility(t, force) {
    const g = App.game, dun = App.dun;
    if (!g.running) return;
    if (!force && t - this.lastVis < 0.07 && !this.visDirty) return;
    this.lastVis = t; this.visDirty = false;
    const h = g.hero;
    const lamps = dun.lights.concat([g.exitLight]);
    computeVisible(dun, h.x, h.y, 6.3, lamps, this.block, this.vis);
    const n = dun.w * dun.h;
    for (let i = 0; i < n; i++) if (this.vis[i]) this.explored[i] = 1;
  },

  /* ---------- Coordonnées ---------- */
  updateScale() {
    this.zoom = (App.mode === 'editor' && App.editor) ? App.editor.zoom : 1;
    this.scale = this.baseScale * this.zoom;
    if (App.mode === 'editor' && App.editor) {
      this.cam.x = App.editor.cam.x; this.cam.y = App.editor.cam.y;
    }
  },
  worldToScreen(wx, wy) { return { x: (wx - this.cam.x) * this.scale + this.cw / 2, y: (wy - this.cam.y) * this.scale + this.ch / 2 }; },
  screenToWorld(sx, sy) { return { x: (sx - this.cw / 2) / this.scale + this.cam.x, y: (sy - this.ch / 2) / this.scale + this.cam.y }; },
  clampCam() {
    const dun = App.dun; if (!dun) return;
    const W = dun.w * T, H = dun.h * T;
    const hw = this.cw / (2 * this.scale) - 14, hh = this.ch / (2 * this.scale) - 14;
    const cx = this.cam.x, cy = this.cam.y;
    if (W <= hw * 2) this.cam.x = W / 2; else this.cam.x = clamp(cx, hw, W - hw);
    if (H <= hh * 2) this.cam.y = H / 2; else this.cam.y = clamp(cy, hh, H - hh);
  },

  /* ---------- Image ---------- */
  frame(now) {
    if (!App.dun) return;
    const t = now / 1000;
    App.now = t;
    if (App.baseDirty || !App.base) this.rebuildBase();
    if (App.lightDirty) this.prepare();
    this.updateScale();
    const dun = App.dun, g = App.game;
    const inGame = App.mode === 'game' && g && g.running;

    if (inGame) {
      // caméra qui suit le héros
      const h = g.hero;
      const tx = h.x * T, ty = h.y * T;
      const k = Math.min(1, (1 / 60) * 9);
      this.cam.x += (tx - this.cam.x) * k; this.cam.y += (ty - this.cam.y) * k;
    }
    this.clampCam();
    if (inGame) {
      const moved = this.updateHeroLight();
      this.updateVisibility(t, moved || this.visDirty);
    }

    const ctx = this.ctx, canvas = this.canvas, dpr = this.dpr;
    const a = this.scale * dpr;
    const ox = (this.cw / 2 - this.cam.x * this.scale) * dpr;
    const oy = (this.ch / 2 - this.cam.y * this.scale) * dpr;
    const W = dun.w * T, H = dun.h * T;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#05040a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.setTransform(a, 0, 0, a, ox, oy);
    // 1) toile de fond (seule la partie visible est dessinée)
    const vx0 = Math.max(0, this.cam.x - this.cw / (2 * this.scale) - 4);
    const vy0 = Math.max(0, this.cam.y - this.ch / (2 * this.scale) - 4);
    const vx1 = Math.min(W, this.cam.x + this.cw / (2 * this.scale) + 4);
    const vy1 = Math.min(H, this.cam.y + this.ch / (2 * this.scale) + 4);
    if (vx1 > vx0 && vy1 > vy0) {
      ctx.drawImage(App.base, vx0, vy0, vx1 - vx0, vy1 - vy0, vx0, vy0, vx1 - vx0, vy1 - vy0);
    }

    // 2) objets animés, flammes, héros, monstres
    this.drawEntities(ctx, t, inGame);

    // 3) lumières et ombres
    if (inGame) this.drawLightsGame(ctx, t);
    else this.drawLightsEditor(ctx, t);

    // 4) brouillard de guerre
    if (inGame) this.drawFog(ctx, t, a, ox, oy);

    // 5) halos additifs (bloom)
    if (this.glowOn) this.drawGlow(ctx, t, a, ox, oy, inGame);

    // 6) vignette
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    if (this.vignetteOn) {
      const g2 = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.42,
        canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.72);
      g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(2,2,8,0.55)');
      ctx.fillStyle = g2; ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // 7) calque d'interface dessiné sur la carte (éditeur : sélection, jeu : chiffres de dégâts)
    ctx.setTransform(a, 0, 0, a, ox, oy);
    ctx.globalCompositeOperation = 'source-over';
    if (inGame && g.drawOverlay) g.drawOverlay(ctx, t);
    if (App.mode === 'editor' && App.editor && App.editor.drawOverlay) App.editor.drawOverlay(ctx, t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  },

  drawEntities(ctx, t, inGame) {
    const dun = App.dun, g = App.game;
    const keyOf = (i) => i;
    // objets dynamiques (coffres, herses, pièges, trésors, sortie)
    for (let i = 0; i < dun.objects.length; i++) {
      const o = dun.objects[i];
      const cx = o.x * T + T / 2, cy = o.y * T + T / 2;
      if (inGame && g.collected.has(keyOf(i))) continue;
      switch (o.t) {
        case 'chest': art.drawChest(ctx, cx, cy, inGame ? g.opened.has(keyOf(i)) : false, false, t); break;
        case 'chest_locked': art.drawChest(ctx, cx, cy, inGame ? g.opened.has(keyOf(i)) : false, true, t); break;
        case 'portcullis': {
          const vert = this.gateVertical(o.x, o.y);
          art.drawPortcullis(ctx, cx, cy, inGame ? g.opened.has(keyOf(i)) : false, vert, t);
          break;
        }
        case 'trap': {
          if (inGame) { const p = g.trapAnim.get(keyOf(i)) || 0; art.drawTrapSpikes(ctx, cx, cy, p); }
          break;
        }
        case 'key': art.drawKey(ctx, cx, cy, t, o.x * 3 + o.y); break;
        case 'gold': art.drawGold(ctx, cx, cy, t, o.x * 5 + o.y * 3); break;
        case 'exit': art.drawExit(ctx, cx, cy, t, inGame ? g.exitSealed : false); break;
      }
    }
    // flammes des lumières
    for (const L of dun.lights) {
      const cx = L.x * T + T / 2, cy = L.y * T + T / 2;
      if (inGame && !g.lampLit(L)) continue;
      art.drawLightFlame(ctx, L, t, cx, cy);
    }
    // monstres
    if (inGame) {
      for (const m of g.monsters) {
        if (!m.alive) continue;
        art.drawMonster(ctx, m.kind, m.x * T, m.y * T, t, {
          seed: m.seed, moving: m.moving, attack: m.attackAnim > 0 ? 1 - m.attackAnim / 0.3 : 0, hurt: m.hurt,
        });
        if (m.hp < m.maxHp) {
          const w = m.kind === 'boss' ? 64 : 36;
          const yy = m.y * T - (m.kind === 'boss' ? 46 : 28);
          ctx.fillStyle = 'rgba(8,6,16,0.8)'; ctx.fillRect(m.x * T - w / 2 - 1, yy - 1, w + 2, 7);
          const p = clamp(m.hp / m.maxHp, 0, 1);
          ctx.fillStyle = m.kind === 'boss' ? '#ff5a3c' : '#e04848';
          ctx.fillRect(m.x * T - w / 2, yy, w * p, 5);
          ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(m.x * T - w / 2, yy, w * p, 2);
        }
      }
      // héros
      const h = g.hero;
      art.drawHero(ctx, h.x * T, h.y * T, t, {
        fx: h.fx, fy: h.fy, moving: h.moving,
        attack: h.attackAnim >= 0 ? 1 - h.attackAnim / 0.26 : -1,
        invuln: h.invuln > 0,
      });
    } else {
      // en éditeur : monstres et héros à leur place de départ
      for (const o of dun.objects) {
        const cx = o.x * T + T / 2, cy = o.y * T + T / 2;
        if (o.t === 'goblin' || o.t === 'skeleton' || o.t === 'bat' || o.t === 'boss') {
          art.drawMonster(ctx, o.t, cx, cy, t, { seed: (o.x * 5 + o.y * 3) % 10, moving: false, attack: 0, hurt: 0 });
        }
      }
      for (const o of dun.objects) {
        if (o.t === 'hero') art.drawHero(ctx, o.x * T + T / 2, o.y * T + T / 2, t, { fx: 0, fy: 1, moving: false, attack: -1, invuln: 0 });
      }
    }
  },

  gateVertical(x, y) {
    const dun = App.dun;
    const wl = (c) => c === '#' || c === ' ';
    return wl(groundAt(dun, x - 1, y)) || wl(groundAt(dun, x + 1, y));
  },

  /* ---------- Lumières ---------- */
  lightTransform(lctx, dpr) {
    const lf = dpr / this.lightDown;
    const a = this.scale * lf;
    return { a, ox: (this.cw * dpr / 2 - this.cam.x * this.scale * dpr) / this.lightDown, oy: (this.ch * dpr / 2 - this.cam.y * this.scale * dpr) / this.lightDown };
  },

  fillLight(lctx, L, t, Lx, Ly) {
    if (L._dead || !L._poly || L._poly.length < 6) return;
    const fl = flickerOf(L, t);
    const o = L._o;
    const R = L.r * T * (0.97 + 0.05 * fl.n);
    const I = clamp(L.i * (1 + 0.14 * fl.a), 0, 2.2);
    // couleur un peu plus saturée pour que la teinte de la lumière se voie bien sur la pierre
    const c0 = hexRgb(L.c);
    const mean = (c0[0] + c0[1] + c0[2]) / 3;
    const c = [0, 1, 2].map(i => clamp(Math.round(mean + (c0[i] - mean) * 1.5), 0, 255));
    lctx.save();
    const poly = L._poly;
    lctx.beginPath();
    lctx.moveTo(poly[0] * T, poly[1] * T);
    for (let i = 2; i < poly.length; i += 2) lctx.lineTo(poly[i] * T, poly[i + 1] * T);
    lctx.closePath();
    lctx.clip();
    const gx = o.x * T, gy = o.y * T;
    const g = lctx.createRadialGradient(gx, gy, 0, gx, gy, R);
    const a = Math.min(1, I);
    g.addColorStop(0, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')');
    g.addColorStop(0.32, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a * 0.74) + ')');
    g.addColorStop(0.62, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a * 0.42) + ')');
    g.addColorStop(0.85, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a * 0.15) + ')');
    g.addColorStop(1, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0)');
    lctx.globalCompositeOperation = 'lighter';
    lctx.fillStyle = g;
    lctx.beginPath(); lctx.arc(gx, gy, R, 0, TAU); lctx.fill();
    lctx.restore();
  },

  drawLightsGame(ctx, t) {
    const lctx = this.lctx, dpr = this.dpr;
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.globalCompositeOperation = 'source-over';
    lctx.globalAlpha = 1;
    // nuit bleutée : ce qui n'est pas éclairé reste à peine visible (souvenir des salles explorées)
    lctx.fillStyle = '#242842';
    lctx.fillRect(0, 0, this.lw, this.lh);
    const lt = this.lightTransform(lctx, dpr);
    lctx.setTransform(lt.a, 0, 0, lt.a, lt.ox, lt.oy);
    for (const L of this.lights) this.fillLight(lctx, L, t);
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.lc, 0, 0, this.lw, this.lh, 0, 0, this.canvas.width, this.canvas.height);
    ctx.globalCompositeOperation = 'source-over';
  },

  drawLightsEditor(ctx, t) {
    // dans l'éditeur, la carte reste bien visible ; les lumières colorent et éclairent autour d'elles
    const lctx = this.lctx, dpr = this.dpr;
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.globalCompositeOperation = 'source-over';
    lctx.globalAlpha = 1;
    lctx.fillStyle = '#8a8aa4';
    lctx.fillRect(0, 0, this.lw, this.lh);
    const lt = this.lightTransform(lctx, dpr);
    lctx.setTransform(lt.a, 0, 0, lt.a, lt.ox, lt.oy);
    for (const L of this.lights) this.fillLight(lctx, L, t);
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.lc, 0, 0, this.lw, this.lh, 0, 0, this.canvas.width, this.canvas.height);
    ctx.globalCompositeOperation = 'source-over';
  },

  /* ---------- Brouillard de guerre ---------- */
  drawFog(ctx, t, a, ox, oy) {
    const dun = App.dun;
    if (!this.fg || !this.explored) return;
    const img = this.fgImg, data = img.data;
    const w = dun.w, h = dun.h;
    for (let i = 0; i < w * h; i++) {
      const v = this.explored[i] ? 255 : 0;
      const p = i * 4 * 4; // 2x2 pixels par case
      // les 4 pixels du bloc 2x2 : positions (x*2, y*2), (x*2+1, y*2), (x*2, y*2+1), (x*2+1, y*2+1)
      const x = i % w, y = (i / w) | 0;
      const base = ((y * 2) * (w * 2) + x * 2) * 4;
      for (let k = 0; k < 2; k++) {
        const o1 = base + k * (w * 2) * 4;
        data[o1] = v; data[o1 + 1] = v; data[o1 + 2] = v; data[o1 + 3] = 255;
        data[o1 + 4] = v; data[o1 + 5] = v; data[o1 + 6] = v; data[o1 + 7] = 255;
      }
    }
    this.fgctx.putImageData(img, 0, 0);
    ctx.setTransform(a, 0, 0, a, ox, oy);
    ctx.globalCompositeOperation = 'multiply';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.fg, 0, 0, this.fg.width, this.fg.height, 0, 0, dun.w * T, dun.h * T);
    ctx.globalCompositeOperation = 'source-over';
  },

  /* ---------- Halos ---------- */
  drawGlow(ctx, t, a, ox, oy, inGame) {
    ctx.setTransform(a, 0, 0, a, ox, oy);
    ctx.globalCompositeOperation = 'lighter';
    const g = App.game;
    const canvas = this.canvas;
    const view = { x0: this.cam.x - this.cw / (2 * this.scale), y0: this.cam.y - this.ch / (2 * this.scale), x1: this.cam.x + this.cw / (2 * this.scale), y1: this.cam.y + this.ch / (2 * this.scale) };
    for (const L of this.lights) {
      if (L._dead || !L._o || !L._poly || L._poly.length < 6) continue;
      const gx = L._o.x * T, gy = L._o.y * T;
      if (gx < view.x0 - 80 || gx > view.x1 + 80 || gy < view.y0 - 80 || gy > view.y1 + 80) continue;
      if (inGame && g && !g.lampGlow(L)) continue;
      const fl = flickerOf(L, t);
      const R = L.r * T * (0.48 + 0.03 * fl.n);
      const c = hexRgb(L.c);
      const alpha = clamp(L.i, 0, 1.6) * (0.16 + 0.07 * fl.a) * (inGame ? 1 : 0.8);
      const poly = L._poly;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(poly[0] * T, poly[1] * T);
      for (let i = 2; i < poly.length; i += 2) ctx.lineTo(poly[i] * T, poly[i + 1] * T);
      ctx.closePath(); ctx.clip();
      const gr = ctx.createRadialGradient(gx, gy, 0, gx, gy, R);
      gr.addColorStop(0, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + alpha + ')');
      gr.addColorStop(0.5, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (alpha * 0.4) + ')');
      gr.addColorStop(1, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(gx, gy, R, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
  },
};
