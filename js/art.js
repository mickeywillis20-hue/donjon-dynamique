// art.js — tout le dessin procédural du jeu (canvas 2D), aucun fichier externe.
// Sols, murs qui s'assemblent seuls, portes, escaliers, mobilier, torches, héros, monstres, trésors.
import { T, GROUND_BY_CH, hash, clamp, hexRgb } from './core.js';

const TAU = Math.PI * 2;
const rgb = (r, g, b) => 'rgb(' + clamp(r | 0, 0, 255) + ',' + (g | 0) + ',' + (b | 0) + ')';
function rgbaStr(r, g, b, a) { return 'rgba(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ',' + a + ')'; }

function rr(ctx, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.lineTo(x + w - q, y); ctx.quadraticCurveTo(x + w, y, x + w, y + q);
  ctx.lineTo(x + w, y + h - q); ctx.quadraticCurveTo(x + w, y + h, x + w - q, y + h);
  ctx.lineTo(x + q, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - q);
  ctx.lineTo(x, y + q); ctx.quadraticCurveTo(x, y, x + q, y);
  ctx.closePath();
}
function ell(ctx, x, y, rx, ry, rot) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
}
function softShadow(ctx, cx, cy, rx, ry, a) {
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
  g.addColorStop(0, 'rgba(0,0,0,' + a + ')');
  g.addColorStop(0.65, 'rgba(0,0,0,' + (a * 0.72) + ')');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill();
  ctx.restore();
}
function woodFill(ctx, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#b0773c'); g.addColorStop(0.45, '#8a5628'); g.addColorStop(1, '#5a3416');
  return g;
}

/* =====================================================================
   SOLS
   ===================================================================== */
function paintStone(ctx, x, y) {
  const px = x * T, py = y * T;
  const h0 = hash(x, y, 1), h1 = hash(x, y, 2), h2 = hash(x, y, 3);
  const light = ((x + y) & 1) === 0;
  const v = (h0 - 0.5) * 16;
  const r = (light ? 88 : 76) + v, g = (light ? 86 : 74) + v, b = (light ? 100 : 88) + v;
  const grad = ctx.createLinearGradient(px, py, px + T, py + T);
  grad.addColorStop(0, rgb(r + 7, g + 7, b + 9)); grad.addColorStop(1, rgb(r - 7, g - 7, b - 6));
  ctx.fillStyle = grad; ctx.fillRect(px, py, T, T);
  // grande tache douce
  const bx = px + 12 + h1 * 40, by = py + 12 + h2 * 40;
  const bg = ctx.createRadialGradient(bx, by, 2, bx, by, 26);
  const dark = h2 > 0.5;
  bg.addColorStop(0, dark ? 'rgba(20,18,32,0.16)' : 'rgba(255,250,240,0.07)'); bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg; ctx.fillRect(px, py, T, T);
  // petits grains de pierre
  for (let i = 0; i < 16; i++) {
    const gx = px + hash(x + i * 7, y, 11) * (T - 4), gy = py + hash(x, y + i * 5, 13) * (T - 4);
    ctx.fillStyle = hash(x + i, y + i, 17) > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.20)';
    ctx.fillRect(gx, gy, 2, 2);
  }
  // fissure
  if (h2 > 0.72) {
    ctx.strokeStyle = 'rgba(10,8,18,0.38)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath();
    let cx = px + 8 + h0 * 20, cy = py + 6 + h1 * 16;
    ctx.moveTo(cx, cy);
    for (let i = 0; i < 4; i++) { cx += 7 + hash(x + i, y, 23) * 8; cy += 6 + hash(x, y + i, 29) * 8; ctx.lineTo(cx, cy); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px + 8, py + 10); ctx.lineTo(px + 20, py + 24); ctx.stroke();
  }
  // biseau : lumière en haut à gauche, ombre en bas à droite
  ctx.fillStyle = 'rgba(255,255,255,0.085)';
  ctx.fillRect(px + 3, py + 3, T - 6, 2); ctx.fillRect(px + 3, py + 3, 2, T - 6);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(px + 3, py + T - 5, T - 6, 2); ctx.fillRect(px + T - 5, py + 3, 2, T - 6);
  // joint entre les dalles
  ctx.fillStyle = 'rgba(6,5,14,0.5)';
  ctx.fillRect(px, py + T - 2, T, 2); ctx.fillRect(px + T - 2, py, 2, T);
  // éclat au coin
  if (h1 > 0.78) {
    ctx.fillStyle = 'rgba(8,6,16,0.4)';
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 9, py); ctx.lineTo(px, py + 9); ctx.closePath(); ctx.fill();
  }
}

function paintDirt(ctx, x, y) {
  const px = x * T, py = y * T;
  ctx.fillStyle = rgb(84 + (hash(x, y, 1) - 0.5) * 12, 65 + (hash(x, y, 2) - 0.5) * 10, 47 + (hash(x, y, 3) - 0.5) * 8);
  ctx.fillRect(px, py, T, T);
  for (let i = 0; i < 5; i++) {
    const bx = px + hash(x + i * 3, y, 31) * T, by = py + hash(x, y + i * 4, 37) * T;
    const bgr = ctx.createRadialGradient(bx, by, 1, bx, by, 14 + hash(x + i, y, 41) * 12);
    const lite = hash(x + i, y + i, 43) > 0.5;
    bgr.addColorStop(0, lite ? 'rgba(128,100,68,0.35)' : 'rgba(48,34,22,0.35)'); bgr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bgr; ctx.fillRect(px, py, T, T);
  }
  for (let i = 0; i < 22; i++) {
    ctx.fillStyle = hash(x + i, y, 47) > 0.55 ? 'rgba(0,0,0,0.22)' : 'rgba(190,150,100,0.14)';
    ctx.fillRect(px + hash(x + i * 5, y, 53) * T, py + hash(x, y + i * 3, 59) * T, 2, 2);
  }
  // cailloux
  const n = 2 + (hash(x, y, 61) * 3 | 0);
  for (let i = 0; i < n; i++) {
    const gx = px + 8 + hash(x + i, y, 67) * (T - 16), gy = py + 8 + hash(x, y + i, 71) * (T - 16);
    const rr2 = 2.5 + hash(x + i, y + i, 73) * 3;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ell(ctx, gx + 1.5, gy + 2, rr2, rr2 * 0.75); ctx.fill();
    ctx.fillStyle = '#8b8174'; ell(ctx, gx, gy, rr2, rr2 * 0.75); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ell(ctx, gx - rr2 * 0.3, gy - rr2 * 0.25, rr2 * 0.4, rr2 * 0.28); ctx.fill();
  }
}

function paintGrass(ctx, x, y) {
  const px = x * T, py = y * T;
  const v = (hash(x, y, 1) - 0.5) * 14;
  ctx.fillStyle = rgb(48 + v, 88 + v, 52 + v); ctx.fillRect(px, py, T, T);
  for (let i = 0; i < 4; i++) {
    const bx = px + hash(x + i * 3, y, 79) * T, by = py + hash(x, y + i * 5, 83) * T;
    const bgr = ctx.createRadialGradient(bx, by, 1, bx, by, 18);
    bgr.addColorStop(0, hash(x + i, y, 89) > 0.5 ? 'rgba(110,160,80,0.35)' : 'rgba(22,54,28,0.4)'); bgr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bgr; ctx.fillRect(px, py, T, T);
  }
  // brins d'herbe
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const gx = px + 2 + hash(x + i, y, 97) * (T - 4), gy = py + 6 + hash(x, y + i, 101) * (T - 8);
    const dx = (hash(x + i, y + i, 103) - 0.5) * 6;
    ctx.strokeStyle = hash(x + i, y, 107) > 0.45 ? 'rgba(128,182,92,0.7)' : 'rgba(26,62,34,0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(gx, gy + 4); ctx.quadraticCurveTo(gx + dx * 0.4, gy, gx + dx, gy - 4); ctx.stroke();
  }
  if (hash(x, y, 109) > 0.84) {
    const fx = px + 12 + hash(x, y, 113) * (T - 24), fy = py + 12 + hash(x, y, 127) * (T - 24);
    ctx.fillStyle = '#ffe9a8'; ell(ctx, fx, fy, 2.6, 2.6); ctx.fill();
    ctx.fillStyle = '#ffb84a'; ell(ctx, fx, fy, 1.2, 1.2); ctx.fill();
  }
}

function paintWater(ctx, x, y) {
  const px = x * T, py = y * T;
  const g = ctx.createLinearGradient(px, py, px + T * 0.6, py + T);
  g.addColorStop(0, '#1e587c'); g.addColorStop(0.55, '#174566'); g.addColorStop(1, '#113350');
  ctx.fillStyle = g; ctx.fillRect(px, py, T, T);
  for (let i = 0; i < 3; i++) {
    const wy = py + 12 + i * 18 + hash(x, y + i, 131) * 6;
    const wx = px + 6 + hash(x + i, y, 137) * 16;
    ctx.strokeStyle = i === 1 ? 'rgba(170,225,250,0.34)' : 'rgba(120,190,225,0.2)';
    ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(wx, wy);
    ctx.bezierCurveTo(wx + 8, wy - 5, wx + 16, wy + 5, wx + 26, wy);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ell(ctx, px + hash(x, y, 139) * T, py + hash(x, y, 149) * T, 14, 8); ctx.fill();
}

/* ---------- Murs qui s'assemblent tout seuls ---------- */
function wallPath(ctx, px, py, r, nw, ne, se, sw) {
  ctx.beginPath();
  ctx.moveTo(px + (nw ? r : 0), py);
  ctx.lineTo(px + T - (ne ? r : 0), py);
  if (ne) ctx.quadraticCurveTo(px + T, py, px + T, py + r);
  ctx.lineTo(px + T, py + T - (se ? r : 0));
  if (se) ctx.quadraticCurveTo(px + T, py + T, px + T - r, py + T);
  ctx.lineTo(px + (sw ? r : 0), py + T);
  if (sw) ctx.quadraticCurveTo(px, py + T, px, py + T - r);
  ctx.lineTo(px, py + (nw ? r : 0));
  if (nw) ctx.quadraticCurveTo(px, py, px + r, py);
  ctx.closePath();
}

function paintWall(ctx, dun, x, y) {
  const chAt = (xx, yy) => (xx < 0 || yy < 0 || xx >= dun.w || yy >= dun.h) ? '#' : dun.rows[yy][xx];
  const wallLike = (c) => c === '#' || c === ' ';
  const n = wallLike(chAt(x, y - 1)), e = wallLike(chAt(x + 1, y)), s = wallLike(chAt(x, y + 1)), w = wallLike(chAt(x - 1, y));
  const px = x * T, py = y * T;
  const nw = !n && !w, ne = !n && !e, se = !s && !e, sw = !s && !w;
  const anyRound = nw || ne || se || sw;
  ctx.save();
  if (anyRound) { wallPath(ctx, px, py, 13, nw, ne, se, sw); ctx.clip(); }
  ctx.beginPath(); ctx.rect(px, py, T, T); ctx.clip();

  // fond de pierre
  const g = ctx.createLinearGradient(px, py, px, py + T);
  const v = (hash(x, y, 151) - 0.5) * 10;
  g.addColorStop(0, rgb(112 + v, 104 + v, 130 + v));
  g.addColorStop(0.5, rgb(88 + v, 82 + v, 106 + v));
  g.addColorStop(1, rgb(60 + v, 55 + v, 76 + v));
  ctx.fillStyle = g; ctx.fillRect(px, py, T, T);

  // gros blocs de pierre (assises décalées)
  const rowsN = 4, rh = T / rowsN;
  for (let r = 0; r < rowsN; r++) {
    const off = (r & 1) ? 19 : 6;
    const tint = (hash(x + r * 3, y, 157) - 0.5) * 22;
    ctx.fillStyle = tint > 0 ? 'rgba(255,250,255,' + (tint / 220) + ')' : 'rgba(10,6,20,' + (-tint / 180) + ')';
    ctx.fillRect(px + ((off) % 12), py + r * rh, T, rh);
    // joints horizontaux
    ctx.fillStyle = 'rgba(16,10,28,0.5)';
    ctx.fillRect(px, py + r * rh + rh - 1.5, T, 2);
    // joints verticaux
    for (let k = 0; k < 2; k++) {
      const jx = px + ((off + k * 32 + (r & 1) * 14) % T);
      ctx.fillStyle = 'rgba(16,10,28,0.45)';
      ctx.fillRect(jx - 1, py + r * rh, 2, rh);
    }
    // éclat clair sur le dessus de chaque bloc
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fillRect(px, py + r * rh + 1, T, 1.5);
  }
  // grains
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = hash(x + i * 3, y, 163) > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.2)';
    ctx.fillRect(px + hash(x, y + i * 7, 167) * (T - 4), py + hash(x + i * 11, y, 173) * (T - 4), 2.5, 2.5);
  }
  // arête supérieure / gauche éclairée, inférieure / droite dans l'ombre
  if (!n) {
    const tg = ctx.createLinearGradient(px, py, px, py + 14);
    tg.addColorStop(0, 'rgba(226,220,246,0.85)'); tg.addColorStop(0.35, 'rgba(180,172,206,0.4)'); tg.addColorStop(1, 'rgba(180,172,206,0)');
    ctx.fillStyle = tg; ctx.fillRect(px, py, T, 14);
  }
  if (!w) {
    const lg = ctx.createLinearGradient(px, py, px + 12, py);
    lg.addColorStop(0, 'rgba(210,203,235,0.6)'); lg.addColorStop(0.4, 'rgba(170,162,200,0.25)'); lg.addColorStop(1, 'rgba(170,162,200,0)');
    ctx.fillStyle = lg; ctx.fillRect(px, py, 12, T);
  }
  if (!s) {
    const bg2 = ctx.createLinearGradient(px, py + T - 16, px, py + T);
    bg2.addColorStop(0, 'rgba(14,10,26,0)'); bg2.addColorStop(1, 'rgba(14,10,26,0.78)');
    ctx.fillStyle = bg2; ctx.fillRect(px, py + T - 16, T, 16);
  }
  if (!e) {
    const rg = ctx.createLinearGradient(px + T - 12, py, px + T, py);
    rg.addColorStop(0, 'rgba(14,10,26,0)'); rg.addColorStop(1, 'rgba(14,10,26,0.6)');
    ctx.fillStyle = rg; ctx.fillRect(px + T - 12, py, 12, T);
  }
  ctx.restore();
  // contour sombre autour de la zone murale (bordure extérieure)
  if (anyRound) {
    ctx.save();
    wallPath(ctx, px + 0.5, py + 0.5, 13, nw, ne, se, sw);
    ctx.strokeStyle = 'rgba(8,6,16,0.75)'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.restore();
  } else {
    ctx.fillStyle = 'rgba(8,6,16,0.55)';
    if (!n) ctx.fillRect(px, py, T, 2);
    if (!w) ctx.fillRect(px, py, 2, T);
    if (!s) ctx.fillRect(px, py + T - 2.4, T, 2.4);
    if (!e) ctx.fillRect(px + T - 2, py, 2, T);
  }
}

/* ---------- Portes & escaliers ---------- */
function paintDoor(ctx, dun, x, y) {
  const px = x * T, py = y * T, cx = px + T / 2, cy = py + T / 2;
  const chAt = (xx, yy) => (xx < 0 || yy < 0 || xx >= dun.w || yy >= dun.h) ? '#' : dun.rows[yy][xx];
  const wall = (c) => c === '#' || c === ' ';
  // dalles sous la porte
  paintStone(ctx, x, y);
  const vert = wall(chAt(x, y - 1)) || wall(chAt(x, y + 1));  // mur au nord/sud : le passage traverse est-ouest
  ctx.save();
  if (vert) {
    // montants de pierre à gauche et à droite, seuil, porte ouverte
    ctx.fillStyle = '#77708a';
    rr(ctx, px + 2, py + 6, 11, T - 12, 4); ctx.fill();
    rr(ctx, px + T - 13, py + 6, 11, T - 12, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(px + 4, py + 9, 3, T - 18); ctx.fillRect(px + T - 11, py + 9, 3, T - 18);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(px + 10, py + 8, 2, T - 16); ctx.fillRect(px + T - 6, py + 8, 2, T - 16);
    // porte en bois ouverte (vue de dessus, en biais)
    ctx.save();
    ctx.translate(px + 12, cy - 17);
    ctx.rotate(0.32);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, 2, 4, 13, 38, 3); ctx.fill();
    ctx.fillStyle = woodFill(ctx, 0, 0, 13, 38); rr(ctx, 0, 0, 13, 38, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(40,20,8,0.6)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(4, 2); ctx.lineTo(4, 36); ctx.moveTo(9, 2); ctx.lineTo(9, 36); ctx.stroke();
    ctx.fillStyle = '#3c3a48'; ctx.fillRect(0, 8, 13, 4); ctx.fillRect(0, 26, 13, 4);
    ctx.restore();
    // poignée
    ctx.strokeStyle = '#e0b84a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px + 26, cy + 13, 3.4, 0, TAU); ctx.stroke();
  } else {
    ctx.fillStyle = '#77708a';
    rr(ctx, px + 6, py + 2, T - 12, 11, 4); ctx.fill();
    rr(ctx, px + 6, py + T - 13, T - 12, 11, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(px + 9, py + 4, T - 18, 3); ctx.fillRect(px + 9, py + T - 11, T - 18, 3);
    ctx.save();
    ctx.translate(cx - 17, py + 12);
    ctx.rotate(-0.32);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, 2, 4, 38, 13, 3); ctx.fill();
    ctx.fillStyle = woodFill(ctx, 0, 0, 38, 13); rr(ctx, 0, 0, 38, 13, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(40,20,8,0.6)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(2, 4); ctx.lineTo(36, 4); ctx.moveTo(2, 9); ctx.lineTo(36, 9); ctx.stroke();
    ctx.fillStyle = '#3c3a48'; ctx.fillRect(8, 0, 4, 13); ctx.fillRect(26, 0, 4, 13);
    ctx.restore();
    ctx.strokeStyle = '#e0b84a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx + 13, py + 26, 3.4, 0, TAU); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(px + 2, py + T - 4, T - 4, 2);
}

function paintStairs(ctx, x, y, dun) {
  const px = x * T, py = y * T;
  paintStone(ctx, x, y);
  const g = ctx.createLinearGradient(px, py, px, py + T);
  g.addColorStop(0, '#2c2a3a'); g.addColorStop(1, '#4a465c');
  ctx.fillStyle = g; rr(ctx, px + 5, py + 4, T - 10, T - 8, 5); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const yy = py + 8 + i * 10;
    const l = 42 + i * 16;
    ctx.fillStyle = rgb(l, l - 4, l + 20);
    ctx.fillRect(px + 10 + i * 0.5, yy, T - 20 - i, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(px + 10 + i * 0.5, yy, T - 20 - i, 1.6);
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(px + 10 + i * 0.5, yy + 7, T - 20 - i, 2.2);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(px + 6, py + T - 7, T - 12, 3);
  ctx.strokeStyle = 'rgba(10,8,18,0.7)'; ctx.lineWidth = 2; rr(ctx, px + 5, py + 4, T - 10, T - 8, 5); ctx.stroke();
}

/* =====================================================================
   DÉCOR FIXE (peint dans la toile de fond)
   ===================================================================== */
function objBarrel(ctx, cx, cy, s) {
  const R = 21 * s;
  softShadow(ctx, cx + 2, cy + R * 0.85, R * 1.15, R * 0.5, 0.5);
  let g = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.1, cx, cy, R * 1.2);
  g.addColorStop(0, '#c58a4a'); g.addColorStop(0.42, '#8f5a2a'); g.addColorStop(1, '#472810');
  ctx.fillStyle = g; ell(ctx, cx, cy, R, R); ctx.fill();
  ctx.strokeStyle = 'rgba(35,18,8,0.6)'; ctx.lineWidth = 1.6;
  for (let i = -2; i <= 2; i++) {
    const ox = i * R * 0.36;
    ctx.beginPath(); ctx.moveTo(cx + ox, cy - R * 0.92); ctx.quadraticCurveTo(cx + ox * 1.35, cy, cx + ox, cy + R * 0.92); ctx.stroke();
  }
  ctx.strokeStyle = '#35333f'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.ellipse(cx, cy, R * 0.98, R * 0.5, 0, 0, Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(cx, cy - R * 0.45, R * 0.9, R * 0.32, 0, 0, Math.PI); ctx.stroke();
  // couvercle
  ctx.fillStyle = '#4a2a12'; ell(ctx, cx, cy - R * 0.12, R * 0.68, R * 0.56); ctx.fill();
  ctx.fillStyle = '#c99356'; ell(ctx, cx, cy - R * 0.16, R * 0.62, R * 0.5); ctx.fill();
  ctx.strokeStyle = 'rgba(60,32,12,0.55)'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.ellipse(cx, cy - R * 0.16, R * 0.42, R * 0.33, 0, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#5a3416'; ell(ctx, cx + R * 0.18, cy - R * 0.24, R * 0.09, R * 0.07); ctx.fill();
  ctx.strokeStyle = 'rgba(255,235,200,0.28)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy - R * 0.16, R * 0.55, Math.PI * 1.05, Math.PI * 1.45); ctx.stroke();
}

function objCrate(ctx, cx, cy, s) {
  const W = 42 * s, x = cx - W / 2, y = cy - W / 2 + 2;
  softShadow(ctx, cx + 2, y + W - 2, W * 0.62, W * 0.3, 0.5);
  ctx.fillStyle = woodFill(ctx, x, y, x + W, y + W); rr(ctx, x, y, W, W, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(45,24,10,0.55)'; ctx.lineWidth = 1.4;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 3, y + i * W / 4); ctx.lineTo(x + W - 3, y + i * W / 4); ctx.stroke(); }
  ctx.strokeStyle = '#5c3618'; ctx.lineWidth = 5; rr(ctx, x + 2.5, y + 2.5, W - 5, W - 5, 3); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,170,0.22)'; ctx.lineWidth = 1.5; rr(ctx, x + 5, y + 5, W - 10, W - 10, 2); ctx.stroke();
  ctx.strokeStyle = '#6b4220'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 7, y + 7); ctx.lineTo(x + W - 7, y + W - 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,170,0.18)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x + 7, y + 5.5); ctx.lineTo(x + W - 5.5, y + W - 7); ctx.stroke();
  ctx.fillStyle = '#2e2018';
  for (const p of [[7, 7], [W - 7, 7], [7, W - 7], [W - 7, W - 7]]) { ell(ctx, x + p[0], y + p[1], 1.8, 1.8); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x + 4, y + 3, W - 8, 2);
}

function objTable(ctx, cx, cy, s) {
  const W = 56 * s, H = 38 * s, x = cx - W / 2, y = cy - H / 2 + 3;
  softShadow(ctx, cx + 3, y + H + 2, W * 0.58, H * 0.42, 0.5);
  ctx.fillStyle = '#3d2410'; rr(ctx, x, y + 4, W, H, 5); ctx.fill();
  ctx.fillStyle = woodFill(ctx, x, y, x + W, y + H); rr(ctx, x, y, W, H, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(45,24,10,0.5)'; ctx.lineWidth = 1.4;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + i * W / 4, y + 3); ctx.lineTo(x + i * W / 4, y + H - 3); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,225,180,0.22)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x + 4, y + 2.5); ctx.lineTo(x + W - 4, y + 2.5); ctx.stroke();
  ctx.strokeStyle = 'rgba(30,16,6,0.65)'; ctx.lineWidth = 2.4; rr(ctx, x + 1, y + 1, W - 2, H - 2, 4); ctx.stroke();
  // chope de bière et assiette
  ctx.fillStyle = '#b8b2a2'; ell(ctx, x + W * 0.28, y + H * 0.52, 8, 6); ctx.fill();
  ctx.fillStyle = '#6d685c'; ell(ctx, x + W * 0.28, y + H * 0.52, 5, 3.6); ctx.fill();
  ctx.fillStyle = '#c48a3a'; ell(ctx, x + W * 0.72, y + H * 0.42, 5.5, 5); ctx.fill();
  ctx.fillStyle = '#f6ecd2'; ell(ctx, x + W * 0.72, y + H * 0.36, 4.6, 2.6); ctx.fill();
}

function objBed(ctx, cx, cy, s) {
  const W = 40 * s, H = 58 * s, x = cx - W / 2, y = cy - H / 2 + 2;
  softShadow(ctx, cx + 2, y + H - 2, W * 0.62, H * 0.32, 0.5);
  ctx.fillStyle = '#3f2410'; rr(ctx, x, y, W, H, 5); ctx.fill();
  // matelas
  const mg = ctx.createLinearGradient(x, y, x + W, y + H);
  mg.addColorStop(0, '#e4dccb'); mg.addColorStop(1, '#b9ae98');
  ctx.fillStyle = mg; rr(ctx, x + 3, y + 8, W - 6, H - 11, 4); ctx.fill();
  // oreiller
  ctx.fillStyle = '#f4eedf'; rr(ctx, x + 7, y + 11, W - 14, 15, 5); ctx.fill();
  ctx.fillStyle = 'rgba(110,95,70,0.35)'; rr(ctx, x + 7, y + 23, W - 14, 3, 1.5); ctx.fill();
  // couverture
  const bg = ctx.createLinearGradient(x, y + 28, x + W, y + H);
  bg.addColorStop(0, '#b23a3a'); bg.addColorStop(0.55, '#8c272d'); bg.addColorStop(1, '#5c181f');
  ctx.fillStyle = bg; rr(ctx, x + 3, y + 30, W - 6, H - 36, 4); ctx.fill();
  ctx.fillStyle = 'rgba(255,225,200,0.22)'; rr(ctx, x + 3, y + 30, W - 6, 5, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(40,10,14,0.4)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x + 8, y + 42); ctx.lineTo(x + W - 8, y + 42); ctx.stroke();
  // tête de lit
  ctx.fillStyle = '#6b4220'; rr(ctx, x - 1, y - 1, W + 2, 9, 4); ctx.fill();
  ctx.fillStyle = 'rgba(255,225,180,0.22)'; ctx.fillRect(x + 3, y + 0.5, W - 6, 2);
}

function objPillar(ctx, cx, cy, s) {
  const R = 23 * s;
  softShadow(ctx, cx + 2, cy + R * 0.7, R * 1.2, R * 0.55, 0.55);
  ctx.fillStyle = '#484459'; ell(ctx, cx, cy, R, R); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ell(ctx, cx, cy, R - 3, R - 3); ctx.fill();
  const g = ctx.createRadialGradient(cx - R * 0.38, cy - R * 0.42, R * 0.08, cx, cy, R);
  g.addColorStop(0, '#d3cde4'); g.addColorStop(0.5, '#8e87a4'); g.addColorStop(1, '#3a3549');
  ctx.fillStyle = g; ell(ctx, cx, cy, R * 0.84, R * 0.84); ctx.fill();
  ctx.strokeStyle = 'rgba(25,20,40,0.4)'; ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8 + 0.39;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R * 0.2, cy + Math.sin(a) * R * 0.2);
    ctx.lineTo(cx + Math.cos(a) * R * 0.78, cy + Math.sin(a) * R * 0.78); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(240,236,255,0.5)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.84, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,16,32,0.65)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,16,32,0.35)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(cx + R * 0.2, cy - R * 0.45); ctx.lineTo(cx + R * 0.32, cy - R * 0.2); ctx.lineTo(cx + R * 0.22, cy - R * 0.05); ctx.stroke();
}

function objTrapBase(ctx, cx, cy) {
  const x = cx - 24, y = cy - 24;
  softShadow(ctx, cx + 1, cy + 8, 34, 28, 0.35);
  ctx.fillStyle = '#1c1b26'; rr(ctx, x, y, 48, 48, 6); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x + 48, y + 48);
  g.addColorStop(0, '#4a4958'); g.addColorStop(0.5, '#35343f'); g.addColorStop(1, '#23222b');
  ctx.fillStyle = g; rr(ctx, x + 3, y + 3, 42, 42, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1.4; rr(ctx, x + 4.5, y + 4.5, 39, 39, 3); ctx.stroke();
  // rivets
  ctx.fillStyle = '#8b8a9a';
  for (const p of [[8, 8], [40, 8], [8, 40], [40, 40]]) { ell(ctx, x + p[0], y + p[1], 2, 2); ctx.fill(); }
  // trous à pointes
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const hx = cx - 11 + i * 11, hy = cy - 11 + j * 11;
    ctx.fillStyle = '#0b0a10'; ell(ctx, hx, hy, 3.6, 3.6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ell(ctx, hx - 0.8, hy - 1, 1.4, 1); ctx.fill();
  }
}

/* ---------- Bases des lumières (partie fixe) ---------- */
function lightBaseTorch(ctx, cx, cy, s) {
  // applique murale en fer + manche en bois
  softShadow(ctx, cx + 2, cy + 12 * s, 15 * s, 9 * s, 0.4);
  ctx.fillStyle = '#262430'; rr(ctx, cx - 8 * s, cy + 4 * s, 16 * s, 16 * s, 4); ctx.fill();
  ctx.fillStyle = '#4a4758'; rr(ctx, cx - 5 * s, cy + 7 * s, 10 * s, 10 * s, 2); ctx.fill();
  ctx.fillStyle = '#9a96aa'; ell(ctx, cx - 2 * s, cy + 9.5 * s, 1.3 * s, 1.3 * s); ctx.fill(); ell(ctx, cx + 2 * s, cy + 12 * s, 1.3 * s, 1.3 * s); ctx.fill();
  // manche
  ctx.save(); ctx.translate(cx, cy + 2 * s); ctx.rotate(-0.18);
  const g = ctx.createLinearGradient(-5 * s, 0, 5 * s, 0);
  g.addColorStop(0, '#5a3416'); g.addColorStop(0.5, '#9a6432'); g.addColorStop(1, '#4a2a12');
  ctx.fillStyle = g; rr(ctx, -5.5 * s, -18 * s, 11 * s, 26 * s, 3); ctx.fill();
  // coupelle en fer
  ctx.fillStyle = '#35333f'; rr(ctx, -9 * s, -24 * s, 18 * s, 9 * s, 3); ctx.fill();
  ctx.fillStyle = '#6b687c'; rr(ctx, -9 * s, -24 * s, 18 * s, 3.5 * s, 2); ctx.fill();
  ctx.restore();
}
function lightBaseBrazier(ctx, cx, cy, s) {
  softShadow(ctx, cx + 2, cy + 12 * s, 24 * s, 13 * s, 0.5);
  ctx.strokeStyle = '#262430'; ctx.lineWidth = 4.5 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - 14 * s, cy + 18 * s); ctx.lineTo(cx, cy + 2 * s); ctx.lineTo(cx + 14 * s, cy + 18 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, cy + 2 * s); ctx.lineTo(cx, cy + 20 * s); ctx.stroke();
  ctx.fillStyle = '#3f3c4c'; ell(ctx, cx, cy + 20 * s, 20 * s, 9 * s); ctx.fill();
  const g = ctx.createRadialGradient(cx - 6 * s, cy - 3 * s, 2, cx, cy + 2 * s, 22 * s);
  g.addColorStop(0, '#77738a'); g.addColorStop(0.55, '#3b3848'); g.addColorStop(1, '#1c1a26');
  ctx.fillStyle = g; ell(ctx, cx, cy + 1 * s, 19 * s, 13 * s); ctx.fill();
  ctx.strokeStyle = '#8e8aa2'; ctx.lineWidth = 2.2 * s; ctx.beginPath(); ctx.ellipse(cx, cy + 1 * s, 19 * s, 13 * s, 0, 0, TAU); ctx.stroke();
  // braises
  ctx.fillStyle = '#ff8a3a'; ell(ctx, cx - 4 * s, cy + 1 * s, 6 * s, 4 * s); ctx.fill();
  ctx.fillStyle = '#ffd166'; ell(ctx, cx + 5 * s, cy + 3 * s, 3.5 * s, 2.4 * s); ctx.fill();
  ctx.fillStyle = '#ff5a2a'; ell(ctx, cx + 1 * s, cy - 3 * s, 4 * s, 2.4 * s); ctx.fill();
}
function lightBaseLantern(ctx, cx, cy, s) {
  softShadow(ctx, cx + 2, cy + 14 * s, 19 * s, 10 * s, 0.45);
  // socle en pierre
  ctx.fillStyle = '#3a3648'; ell(ctx, cx, cy + 13 * s, 17 * s, 9 * s); ctx.fill();
  ctx.fillStyle = '#5e5873'; ell(ctx, cx, cy + 11 * s, 15 * s, 7.5 * s); ctx.fill();
  // cage en fer
  ctx.fillStyle = '#262430'; rr(ctx, cx - 11 * s, cy - 14 * s, 22 * s, 26 * s, 5); ctx.fill();
  const g = ctx.createLinearGradient(cx - 8 * s, cy - 10 * s, cx + 8 * s, cy + 8 * s);
  g.addColorStop(0, '#fff2b8'); g.addColorStop(0.5, '#f2b650'); g.addColorStop(1, '#a5661f');
  ctx.fillStyle = g; rr(ctx, cx - 8 * s, cy - 11 * s, 16 * s, 20 * s, 3); ctx.fill();
  ctx.strokeStyle = '#3a3747'; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(cx, cy - 11 * s); ctx.lineTo(cx, cy + 9 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 8 * s, cy - 1 * s); ctx.lineTo(cx + 8 * s, cy - 1 * s); ctx.stroke();
  ctx.fillStyle = '#4a4758'; rr(ctx, cx - 13 * s, cy - 18 * s, 26 * s, 7 * s, 3); ctx.fill();
  ctx.fillStyle = '#8e8aa2'; rr(ctx, cx - 13 * s, cy - 18 * s, 26 * s, 2.6 * s, 2); ctx.fill();
  ctx.strokeStyle = '#6b677d'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.arc(cx, cy - 22 * s, 4.5 * s, 0, TAU); ctx.stroke();
}
function lightBaseCrystal(ctx, cx, cy, s) {
  softShadow(ctx, cx + 2, cy + 14 * s, 24 * s, 11 * s, 0.45);
  // cercle de runes
  ctx.strokeStyle = 'rgba(170,205,255,0.42)'; ctx.lineWidth = 1.8 * s;
  ctx.setLineDash([5 * s, 4 * s]);
  ctx.beginPath(); ctx.arc(cx, cy + 4 * s, 26 * s, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(170,205,255,0.25)'; ctx.lineWidth = 1.2 * s;
  ctx.beginPath(); ctx.arc(cx, cy + 4 * s, 19 * s, 0, TAU); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6 + 0.3;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 21 * s, cy + 4 * s + Math.sin(a) * 21 * s);
    ctx.lineTo(cx + Math.cos(a) * 25 * s, cy + 4 * s + Math.sin(a) * 25 * s); ctx.stroke();
  }
  // rochers
  ctx.fillStyle = '#3c3850'; ell(ctx, cx, cy + 10 * s, 17 * s, 8 * s); ctx.fill();
  ctx.fillStyle = '#565070'; ell(ctx, cx - 7 * s, cy + 9 * s, 7 * s, 4 * s); ctx.fill();
  // cristaux
  const shard = (ox, oy, w, h, rot) => {
    ctx.save(); ctx.translate(cx + ox * s, cy + oy * s); ctx.rotate(rot);
    const g = ctx.createLinearGradient(-w * s, 0, w * s, 0);
    g.addColorStop(0, '#f0fbff'); g.addColorStop(0.45, '#9fe4ff'); g.addColorStop(1, '#6a6bd8');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(0, -h * s); ctx.lineTo(w * s, -h * 0.35 * s); ctx.lineTo(w * 0.8 * s, h * 0.4 * s);
    ctx.lineTo(0, h * 0.62 * s); ctx.lineTo(-w * 0.8 * s, h * 0.4 * s); ctx.lineTo(-w * s, -h * 0.35 * s); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,20,50,0.55)'; ctx.lineWidth = 1.6 * s; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5 * s;
    ctx.beginPath(); ctx.moveTo(-w * 0.3 * s, -h * 0.5 * s); ctx.lineTo(-w * 0.2 * s, h * 0.2 * s); ctx.stroke();
    ctx.restore();
  };
  shard(-12, 2, 6, 14, -0.45);
  shard(12, 3, 6, 13, 0.5);
  shard(0, 0, 9, 22, 0);
}

/* =====================================================================
   TOILE DE FOND COMPLÈTE
   ===================================================================== */
export function paintBase(dun) {
  const c = document.createElement('canvas');
  c.width = dun.w * T; c.height = dun.h * T;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#06050b'; ctx.fillRect(0, 0, c.width, c.height);

  const chAt = (x, y) => (x < 0 || y < 0 || x >= dun.w || y >= dun.h) ? ' ' : dun.rows[y][x];
  const wallLike = (ch) => ch === '#' || ch === ' ';
  const floorLike = (ch) => ch !== '#' && ch !== ' ';

  // 1) sols
  for (let y = 0; y < dun.h; y++) for (let x = 0; x < dun.w; x++) {
    const ch = dun.rows[y][x];
    if (ch === '#' || ch === ' ') continue;
    if (ch === '.') paintStone(ctx, x, y);
    else if (ch === ',') paintDirt(ctx, x, y);
    else if (ch === '"') paintGrass(ctx, x, y);
    else if (ch === '~') paintWater(ctx, x, y);
    else if (ch === 'd' || ch === 's') paintStone(ctx, x, y);
    else paintStone(ctx, x, y);
  }

  // 2) ombres portées des murs sur le sol + pied des murs
  for (let y = 0; y < dun.h; y++) for (let x = 0; x < dun.w; x++) {
    const ch = dun.rows[y][x];
    if (wallLike(ch)) continue;
    const px = x * T, py = y * T;
    if (wallLike(chAt(x, y - 1))) {
      const g = ctx.createLinearGradient(px, py, px, py + T * 0.32);
      g.addColorStop(0, 'rgba(4,3,12,0.66)'); g.addColorStop(1, 'rgba(4,3,12,0)');
      ctx.fillStyle = g; ctx.fillRect(px, py, T, T * 0.32);
    }
    if (wallLike(chAt(x - 1, y))) {
      const g = ctx.createLinearGradient(px, py, px + T * 0.26, py);
      g.addColorStop(0, 'rgba(4,3,12,0.5)'); g.addColorStop(1, 'rgba(4,3,12,0)');
      ctx.fillStyle = g; ctx.fillRect(px, py, T * 0.26, T);
    }
    if (wallLike(chAt(x, y + 1))) {
      const g = ctx.createLinearGradient(px, py + T * 0.75, px, py + T);
      g.addColorStop(0, 'rgba(4,3,12,0)'); g.addColorStop(1, 'rgba(4,3,12,0.34)');
      ctx.fillStyle = g; ctx.fillRect(px, py + T * 0.75, T, T * 0.25);
    }
  }
  // ombre que chaque mur jette sur la case du dessous
  for (let y = 0; y < dun.h; y++) for (let x = 0; x < dun.w; x++) {
    if (dun.rows[y][x] !== '#') continue;
    const px = x * T, py = (y + 1) * T;
    if (floorLike(chAt(x, y + 1))) {
      const g = ctx.createLinearGradient(px, py, px, py + T * 0.42);
      g.addColorStop(0, 'rgba(3,2,10,0.58)'); g.addColorStop(0.55, 'rgba(3,2,10,0.25)'); g.addColorStop(1, 'rgba(3,2,10,0)');
      ctx.fillStyle = g; ctx.fillRect(px, py, T, T * 0.42);
    }
    if (floorLike(chAt(x + 1, y))) {
      const g = ctx.createLinearGradient(px + T, py - T, px + T + T * 0.22, py - T);
      g.addColorStop(0, 'rgba(3,2,10,0.34)'); g.addColorStop(1, 'rgba(3,2,10,0)');
      ctx.fillStyle = g; ctx.fillRect(px + T, py - T, T * 0.22, T);
    }
  }

  // 3) berges de l'eau
  for (let y = 0; y < dun.h; y++) for (let x = 0; x < dun.w; x++) {
    if (dun.rows[y][x] !== '~') continue;
    const px = x * T, py = y * T;
    const sides = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    for (const sd of sides) {
      if (chAt(x + sd[0], y + sd[1]) === '~') continue;
      ctx.save();
      ctx.strokeStyle = 'rgba(190,235,255,0.5)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath();
      if (sd[0] === 0) { const yy = sd[1] < 0 ? py + 4 : py + T - 4; ctx.moveTo(px + 4, yy); ctx.lineTo(px + T - 4, yy); ctx.stroke(); }
      else { const xx = sd[0] < 0 ? px + 4 : px + T - 4; ctx.moveTo(xx, py + 4); ctx.lineTo(xx, py + T - 4); ctx.stroke(); }
      ctx.restore();
    }
  }

  // 4) murs
  for (let y = 0; y < dun.h; y++) for (let x = 0; x < dun.w; x++) {
    if (dun.rows[y][x] === '#') paintWall(ctx, dun, x, y);
  }

  // 5) portes et escaliers
  for (let y = 0; y < dun.h; y++) for (let x = 0; x < dun.w; x++) {
    const ch = dun.rows[y][x];
    if (ch === 'd') paintDoor(ctx, dun, x, y);
    else if (ch === 's') paintStairs(ctx, x, y, dun);
  }

  // 6) décor fixe + bases des lumières
  for (const o of dun.objects) {
    const cx = o.x * T + T / 2, cy = o.y * T + T / 2;
    switch (o.t) {
      case 'barrel': objBarrel(ctx, cx, cy, 1); break;
      case 'crate': objCrate(ctx, cx, cy, 1); break;
      case 'table': objTable(ctx, cx, cy, 1); break;
      case 'bed': objBed(ctx, cx, cy, 1); break;
      case 'pillar': objPillar(ctx, cx, cy, 1); break;
      case 'trap': objTrapBase(ctx, cx, cy); break;
    }
  }
  for (const L of dun.lights) {
    const cx = L.x * T + T / 2, cy = L.y * T + T / 2;
    if (L.t === 'torch') lightBaseTorch(ctx, cx, cy, 1);
    else if (L.t === 'brazier') lightBaseBrazier(ctx, cx, cy, 1);
    else if (L.t === 'lantern') lightBaseLantern(ctx, cx, cy, 1);
    else if (L.t === 'crystal') lightBaseCrystal(ctx, cx, cy, 1);
  }
  return c;
}

/* =====================================================================
   ÉLÉMENTS ANIMÉS (dessinés à chaque image)
   ===================================================================== */
// Flammes des lumières : renvoie true si la lumière est allumée.
export function drawLightFlame(ctx, L, t, cx, cy) {
  const seed = (L.x * 13 + L.y * 7) % 100;
  const fl = Math.sin(t * 11 + seed) * 0.5 + Math.sin(t * 23.7 + seed * 2.3) * 0.3 + Math.sin(t * 5.3 + seed * 0.7) * 0.2;
  const c = hexRgb(L.c);
  const col = (a) => rgbaStr(c[0], c[1], c[2], a);
  if (L.t === 'torch') {
    const h = 15 + fl * 3.5;
    ctx.save(); ctx.translate(cx, cy - 24);
    // halo
    const g = ctx.createRadialGradient(0, -h * 0.4, 1, 0, -h * 0.4, 26);
    g.addColorStop(0, col(0.55)); g.addColorStop(0.5, col(0.18)); g.addColorStop(1, col(0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -h * 0.4, 26, 0, TAU); ctx.fill();
    // flamme extérieure
    ctx.fillStyle = col(0.95);
    flamePath(ctx, 0, 0, 8.5, h, fl * 2.2, t * 9 + seed);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,236,170,0.95)';
    flamePath(ctx, 0, -1, 5, h * 0.66, fl * 1.4, t * 11 + seed + 1);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,240,0.95)';
    ell(ctx, 0, -3, 2.3, 3.6); ctx.fill();
    ctx.restore();
  } else if (L.t === 'brazier') {
    const h = 22 + fl * 4.5;
    ctx.save(); ctx.translate(cx, cy - 4);
    const g = ctx.createRadialGradient(0, -h * 0.35, 1, 0, -h * 0.35, 34);
    g.addColorStop(0, col(0.6)); g.addColorStop(0.5, col(0.2)); g.addColorStop(1, col(0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -h * 0.35, 34, 0, TAU); ctx.fill();
    ctx.fillStyle = col(0.95);
    flamePath(ctx, -7, 0, 7.5, h * 0.72, fl * 2, t * 8 + seed); ctx.fill();
    flamePath(ctx, 7, 0, 7.5, h * 0.66, -fl * 2, t * 9 + seed + 2); ctx.fill();
    flamePath(ctx, 0, 0, 10, h, fl * 2.4, t * 10 + seed + 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,236,170,0.95)';
    flamePath(ctx, 0, -2, 5.6, h * 0.6, fl * 1.5, t * 12 + seed); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,240,0.95)'; ell(ctx, 0, -4, 2.6, 4.2); ctx.fill();
    ctx.restore();
  } else if (L.t === 'lantern') {
    const p = 0.7 + 0.3 * Math.sin(t * 6 + seed);
    ctx.save(); ctx.translate(cx, cy - 1);
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 22);
    g.addColorStop(0, col(0.7 * p)); g.addColorStop(0.5, col(0.24 * p)); g.addColorStop(1, col(0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 22, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,252,235,0.95)';
    flamePath(ctx, 0, 6, 3.6, 10 + fl * 1.5, fl, t * 7 + seed); ctx.fill();
    ctx.restore();
  } else if (L.t === 'crystal') {
    const p = 0.72 + 0.28 * Math.sin(t * 2.6 + seed);
    ctx.save(); ctx.translate(cx, cy - 2);
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 30);
    g.addColorStop(0, col(0.5 * p)); g.addColorStop(0.5, col(0.16 * p)); g.addColorStop(1, col(0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.fill();
    // éclats de lumière
    for (let i = 0; i < 3; i++) {
      const a = t * (1.2 + i * 0.4) + i * 2.1 + seed;
      const rr2 = 12 + i * 5;
      const sx = Math.cos(a) * rr2, sy = Math.sin(a * 1.3) * rr2 * 0.7 - 4;
      const tw = 0.5 + 0.5 * Math.sin(t * 5 + i * 2);
      ctx.fillStyle = col(0.55 + tw * 0.4);
      ctx.beginPath(); ctx.arc(sx, sy, 1.6 + tw * 1.4, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
}

function flamePath(ctx, x, y, w, h, sway, phase) {
  const wob = Math.sin(phase) * 0.5 + Math.sin(phase * 2.1) * 0.3;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.55, y);
  ctx.bezierCurveTo(x - w, y - h * 0.35, x - w * 0.5 + sway, y - h * 0.7, x + wob * 1.5 + sway * 0.4, y - h);
  ctx.bezierCurveTo(x + w * 0.6 + sway, y - h * 0.66, x + w, y - h * 0.35, x + w * 0.55, y);
  ctx.quadraticCurveTo(x, y + w * 0.5, x - w * 0.55, y);
  ctx.closePath();
}

/* ---------- Coffres (fermé / ouvert) ---------- */
export function drawChest(ctx, cx, cy, open, locked, t) {
  const W = 46, H = 34, x = cx - W / 2, y = cy - 8;
  softShadow(ctx, cx + 2, y + H - 2, W * 0.62, 14, 0.5);
  if (open) {
    // couvercle relevé
    ctx.fillStyle = '#3d2410'; rr(ctx, x + 2, y - 22, W - 4, 20, 6); ctx.fill();
    const lg = ctx.createLinearGradient(x, y - 22, x, y - 2);
    lg.addColorStop(0, '#6b4220'); lg.addColorStop(1, '#3d2410');
    ctx.fillStyle = lg; rr(ctx, x + 4, y - 20, W - 8, 16, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,170,0.2)'; rr(ctx, x + 6, y - 19, W - 12, 3, 2); ctx.fill();
  }
  // caisse
  ctx.fillStyle = '#2e1a0c'; rr(ctx, x - 1, y - 1, W + 2, H + 2, 6); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x, y + H);
  g.addColorStop(0, '#9a6432'); g.addColorStop(0.5, '#7c4a22'); g.addColorStop(1, '#4a2a12');
  ctx.fillStyle = g; rr(ctx, x + 1, y + 1, W - 2, H - 2, 5); ctx.fill();
  // intérieur ouvert avec l'or qui brille
  if (open) {
    ctx.fillStyle = '#1a0f08'; rr(ctx, x + 5, y + 3, W - 10, 12, 4); ctx.fill();
    const gg = ctx.createRadialGradient(cx, y + 9, 1, cx, y + 9, 20);
    gg.addColorStop(0, 'rgba(255,236,140,0.95)'); gg.addColorStop(0.6, 'rgba(255,190,60,0.5)'); gg.addColorStop(1, 'rgba(255,190,60,0)');
    ctx.fillStyle = gg; ell(ctx, cx, y + 9, 18, 8); ctx.fill();
    ctx.fillStyle = '#ffe08a';
    for (let i = 0; i < 5; i++) { ell(ctx, cx - 12 + i * 6, y + 10 + (i % 2), 4, 2.4); ctx.fill(); }
  } else {
    // couvercle bombé
    const dg = ctx.createLinearGradient(x, y - 16, x, y + 8);
    dg.addColorStop(0, '#a8703a'); dg.addColorStop(0.6, '#7c4a22'); dg.addColorStop(1, '#4f2c12');
    ctx.fillStyle = dg; ctx.beginPath(); ctx.moveTo(x + 3, y + 6); ctx.quadraticCurveTo(cx, y - 26, x + W - 3, y + 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,15,6,0.7)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,225,180,0.3)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + 10, y - 4); ctx.quadraticCurveTo(cx, y - 18, x + W - 10, y - 4); ctx.stroke();
  }
  // ferrures
  ctx.fillStyle = '#3c3a48';
  ctx.fillRect(x + 8, y + (open ? 0 : -10), 6, H - 2 + (open ? 0 : 4));
  ctx.fillRect(x + W - 14, y + (open ? 0 : -10), 6, H - 2 + (open ? 0 : 4));
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x + 9, y + (open ? 0 : -10), 1.6, H - 4);
  // serrure
  if (!open) {
    ctx.fillStyle = '#e0b84a'; ell(ctx, cx, y + 9, 6, 6); ctx.fill();
    ctx.strokeStyle = '#7a5a18'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#3a2a10'; ctx.beginPath(); ctx.arc(cx, y + 8, 2, 0, TAU); ctx.fill(); ctx.fillRect(cx - 1.2, y + 8, 2.4, 4.5);
    if (locked) {
      ctx.strokeStyle = '#cfd6e4'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, y + 1, 5.5, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#d84a4a'; ell(ctx, cx, y + 9.5, 2.4, 2.4); ctx.fill();
    }
  }
}

/* ---------- Herse ---------- */
export function drawPortcullis(ctx, cx, cy, open, vertical, t) {
  ctx.save();
  ctx.translate(cx, cy);
  if (!vertical) ctx.rotate(Math.PI / 2);
  // montants en pierre
  ctx.fillStyle = '#4a4458'; rr(ctx, -31, -30, 7, 60, 3); ctx.fill();
  rr(ctx, 24, -30, 7, 60, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(-30, -28, 2, 56); ctx.fillRect(25, -28, 2, 56);
  if (open) {
    // barreaux relevés
    ctx.fillStyle = '#26242f'; ctx.fillRect(-24, -31, 48, 9);
    ctx.fillStyle = '#55525f'; ctx.fillRect(-24, -31, 48, 2.4);
    ctx.fillStyle = '#8a8798';
    for (let i = 0; i < 6; i++) { ctx.fillRect(-21 + i * 8, -24, 3.4, 8); }
  } else {
    // grille en fer
    const g = ctx.createLinearGradient(-24, 0, 24, 0);
    g.addColorStop(0, '#2c2a35'); g.addColorStop(0.5, '#55525f'); g.addColorStop(1, '#26242f');
    ctx.fillStyle = g; ctx.fillRect(-24, -31, 48, 62);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (let i = 0; i < 5; i++) { ctx.fillRect(-19 + i * 9.6, -31, 4, 62); }
    ctx.fillStyle = '#3b3946'; ctx.fillRect(-24, -14, 48, 5); ctx.fillRect(-24, 8, 48, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(-24, -14, 48, 1.4); ctx.fillRect(-24, 8, 48, 1.4);
    // pointes vers le bas
    ctx.fillStyle = '#1c1a24';
    for (let i = 0; i < 6; i++) {
      const bx = -21 + i * 8;
      ctx.beginPath(); ctx.moveTo(bx - 2.4, 31); ctx.lineTo(bx + 3.4, 31); ctx.lineTo(bx + 0.5, 38); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#1c1a24'; ctx.fillRect(-24, -34, 48, 4);
  }
  ctx.restore();
}

/* ---------- Piège à pointes (pointes qui jaillissent) ---------- */
export function drawTrapSpikes(ctx, cx, cy, p) {
  if (p <= 0) return;
  const rise = p < 0.25 ? p / 0.25 : p > 0.75 ? (1 - p) / 0.25 : 1;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const hx = cx - 11 + i * 11, hy = cy - 11 + j * 11;
    const h = 11 * rise;
    if (h < 1) continue;
    ctx.fillStyle = '#0b0a10'; ell(ctx, hx, hy, 4, 4); ctx.fill();
    const g = ctx.createLinearGradient(hx, hy - h, hx, hy);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#c4c9d8'); g.addColorStop(1, '#4a4e60');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(hx - 3.6, hy + 1); ctx.lineTo(hx, hy - h); ctx.lineTo(hx + 3.6, hy + 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(220,40,40,0.8)'; ell(ctx, hx, hy - h + 1.5, 1.4, 1.4); ctx.fill();
  }
}

/* ---------- Trésors et sortie ---------- */
export function drawKey(ctx, cx, cy, t, phase) {
  const bob = Math.sin(t * 2.4 + phase) * 2.2;
  const glow = 0.55 + 0.45 * Math.sin(t * 3.2 + phase);
  ctx.save();
  ctx.translate(cx, cy + bob);
  const g0 = ctx.createRadialGradient(0, 0, 1, 0, 0, 24);
  g0.addColorStop(0, 'rgba(255,214,90,' + (0.34 + glow * 0.22) + ')'); g0.addColorStop(1, 'rgba(255,214,90,0)');
  ctx.fillStyle = g0; ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.fill();
  ctx.rotate(-0.5);
  softShadow(ctx, 1, 13, 12, 5, 0.35);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#5a3c0c'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(-7, 0, 6.2, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-1, 0); ctx.lineTo(15, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(9, 6); ctx.moveTo(14, 0); ctx.lineTo(14, 5); ctx.stroke();
  ctx.strokeStyle = '#ffd45a'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(-7, 0, 6.2, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-1, 0); ctx.lineTo(15, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(9, 6); ctx.moveTo(14, 0); ctx.lineTo(14, 5); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,235,0.85)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(-7, 0, 6.2, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1, -1.2); ctx.lineTo(11, -1.2); ctx.stroke();
  ctx.restore();
}

export function drawGold(ctx, cx, cy, t, seed) {
  const tw = 0.5 + 0.5 * Math.sin(t * 3.6 + seed * 2.7);
  ctx.save();
  ctx.translate(cx, cy + 2);
  softShadow(ctx, 1, 9, 20, 8, 0.4);
  const g0 = ctx.createRadialGradient(0, 0, 1, 0, 0, 26);
  g0.addColorStop(0, 'rgba(255,214,90,' + (0.18 + tw * 0.14) + ')'); g0.addColorStop(1, 'rgba(255,214,90,0)');
  ctx.fillStyle = g0; ctx.beginPath(); ctx.arc(0, 0, 26, 0, TAU); ctx.fill();
  const coins = [[-9, 4], [4, 6], [-2, -1], [10, -2], [-11, -4], [2, -7]];
  for (let i = 0; i < coins.length; i++) {
    const x = coins[i][0], y = coins[i][1];
    ctx.fillStyle = '#6b4508'; ell(ctx, x, y + 1.8, 8, 4.6); ctx.fill();
    const g = ctx.createLinearGradient(x - 6, y - 4, x + 6, y + 4);
    g.addColorStop(0, '#fff1a8'); g.addColorStop(0.5, '#ffcf4a'); g.addColorStop(1, '#c98a1e');
    ctx.fillStyle = g; ell(ctx, x, y, 7.4, 4.2); ctx.fill();
    ctx.strokeStyle = 'rgba(110,70,10,0.6)'; ctx.lineWidth = 1; ell(ctx, x, y, 4, 2); ctx.stroke();
  }
  // reflet qui scintille
  const sx = -6 + ((seed * 7) % 14), sy = -8;
  ctx.fillStyle = 'rgba(255,255,240,' + (0.35 + tw * 0.65) + ')';
  ctx.beginPath(); ctx.moveTo(sx, sy - 5 - tw * 2); ctx.lineTo(sx + 1.6, sy); ctx.lineTo(sx, sy + 5 + tw * 2); ctx.lineTo(sx - 1.6, sy); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawExit(ctx, cx, cy, t, sealed) {
  ctx.save();
  ctx.translate(cx, cy);
  const col1 = sealed ? '#ff5a6a' : '#a06bff';
  const col2 = sealed ? '#ffb0b8' : '#59e0ff';
  const r1 = hexRgb(col1), r2 = hexRgb(col2);
  // anneau de pierre
  softShadow(ctx, 2, 10, 30, 14, 0.45);
  ctx.fillStyle = '#3a3348'; ell(ctx, 0, 4, 29, 25); ctx.fill();
  ctx.strokeStyle = '#8b7bb5'; ctx.lineWidth = 3; ell(ctx, 0, 4, 29, 25); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1.4; ell(ctx, 0, 2, 26, 22); ctx.stroke();
  // runes qui tournent
  ctx.save(); ctx.translate(0, 4);
  for (let i = 0; i < 8; i++) {
    const a = t * (sealed ? 0.3 : 0.8) + i * TAU / 8;
    ctx.fillStyle = rgbaStr(r2[0], r2[1], r2[2], 0.9);
    const x = Math.cos(a) * 23, y = Math.sin(a) * 19;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.fillRect(-2.4, -1.6, 4.8, 3.2);
    ctx.restore();
  }
  ctx.restore();
  // vortex
  const g = ctx.createRadialGradient(0, 4, 1, 0, 4, 22);
  g.addColorStop(0, sealed ? 'rgba(255,150,160,0.95)' : 'rgba(230,250,255,0.98)');
  g.addColorStop(0.35, rgbaStr(r2[0], r2[1], r2[2], 0.9));
  g.addColorStop(0.75, rgbaStr(r1[0], r1[1], r1[2], 0.85));
  g.addColorStop(1, 'rgba(20,10,40,0.95)');
  ctx.fillStyle = g; ell(ctx, 0, 4, 21, 17); ctx.fill();
  // spirale
  ctx.save(); ctx.translate(0, 4);
  for (let k = 0; k < 3; k++) {
    ctx.strokeStyle = sealed ? 'rgba(255,210,215,0.55)' : 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath();
    const a0 = t * (sealed ? -0.6 : -1.8) + k * TAU / 3;
    for (let i = 0; i <= 10; i++) {
      const a = a0 + i * 0.2;
      const rr2 = 2 + i * 1.5;
      const x = Math.cos(a) * rr2, y = Math.sin(a) * rr2 * 0.8;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  if (sealed) {
    ctx.strokeStyle = '#ffd0d6'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(8, 12); ctx.moveTo(8, -4); ctx.lineTo(-8, 12); ctx.stroke();
    ctx.strokeStyle = '#7a1f2c'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(8, 12); ctx.moveTo(8, -4); ctx.lineTo(-8, 12); ctx.stroke();
  }
  ctx.restore();
}

/* ---------- Le héros ---------- */
export function drawHero(ctx, cx, cy, t, st) {
  const fx = st.fx || 0, fy = st.fy || 1;
  const moving = !!st.moving;
  const bob = moving ? Math.sin(t * 13) * 2.2 : Math.sin(t * 2.6) * 1.1;
  const swing = st.attack; // 0..1 pendant l'attaque, sinon < 0
  ctx.save();
  if (st.invuln && Math.floor(t * 18) % 2 === 0) ctx.globalAlpha = 0.55;
  // ombre
  softShadow(ctx, cx + 2, cy + 20, 21, 9, 0.55);
  const lean = moving ? Math.sin(t * 13) * 0.06 : 0;
  ctx.translate(cx, cy + bob);
  ctx.rotate(lean);
  // cape (à l'opposé de la direction)
  ctx.fillStyle = '#7c1f2e';
  ctx.beginPath();
  ctx.moveTo(-fx * 4 - 13, -2 - fy * 3);
  ctx.quadraticCurveTo(-fx * 20, 6 - fy * 10, -fx * 12 + 2, 18 - fy * 6);
  ctx.quadraticCurveTo(4, 20, 13 - fx * 4, -2 - fy * 3);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4a0f1a'; ctx.lineWidth = 1.6; ctx.stroke();

  // bouclier (côté gauche du héros)
  const lx = -fy, ly = fx;
  const shX = lx * 16 - fx * 3, shY = ly * 12 - 3;
  ctx.save(); ctx.translate(shX, shY);
  ctx.fillStyle = '#6b4d16'; ell(ctx, 1, 1.5, 11.5, 11.5); ctx.fill();
  const sg = ctx.createRadialGradient(-3, -3, 1, 0, 0, 11);
  sg.addColorStop(0, '#ffe89a'); sg.addColorStop(0.55, '#e0b84a'); sg.addColorStop(1, '#8a6a1e');
  ctx.fillStyle = sg; ell(ctx, 0, 0, 10.5, 10.5); ctx.fill();
  ctx.strokeStyle = '#5c420f'; ctx.lineWidth = 2; ell(ctx, 0, 0, 10.5, 10.5); ctx.stroke();
  ctx.fillStyle = '#3b6fd6'; ctx.fillRect(-1.8, -6, 3.6, 12); ctx.fillRect(-6, -1.8, 12, 3.6);
  ctx.restore();

  // corps (armure bleue et tabard)
  const bg = ctx.createLinearGradient(-12, -14, 12, 14);
  bg.addColorStop(0, '#5f8bea'); bg.addColorStop(0.5, '#3b6fd6'); bg.addColorStop(1, '#23478f');
  ctx.fillStyle = bg; rr(ctx, -12, -13, 24, 28, 9); ctx.fill();
  ctx.strokeStyle = '#16295c'; ctx.lineWidth = 2; rr(ctx, -12, -13, 24, 28, 9); ctx.stroke();
  // plastron
  ctx.fillStyle = 'rgba(225,235,250,0.85)'; rr(ctx, -6.5, -9, 13, 12, 4); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; rr(ctx, -4.5, -7.5, 4, 6, 2); ctx.fill();
  // ceinture
  ctx.fillStyle = '#5a3c14'; ctx.fillRect(-12, 6, 24, 4.6);
  ctx.fillStyle = '#ffd166'; rr(ctx, -3.4, 5.6, 6.8, 5.4, 1.6); ctx.fill();

  // épée (côté droit), animée pendant l'attaque
  const rx = fy, ry = -fx;
  let ang = Math.atan2(ry, rx);
  let ext = 1;
  ctx.save();
  ctx.translate(fx * 2, -6);
  if (swing >= 0) {
    const e = 1 - Math.pow(1 - swing, 3);
    ang += (-1.3 + e * 2.9);
    ext = 1 + Math.sin(swing * Math.PI) * 0.35;
  }
  ctx.rotate(ang);
  ctx.scale(ext, ext);
  // lame
  const bladeG = ctx.createLinearGradient(0, -3, 0, 3);
  bladeG.addColorStop(0, '#ffffff'); bladeG.addColorStop(0.5, '#cfd8ea'); bladeG.addColorStop(1, '#7d8aa6');
  ctx.fillStyle = bladeG;
  ctx.beginPath(); ctx.moveTo(10, -3.4); ctx.lineTo(31, -2.2); ctx.lineTo(36, 0); ctx.lineTo(31, 2.2); ctx.lineTo(10, 3.4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#313a52'; ctx.lineWidth = 1.4; ctx.stroke();
  // garde + poignée
  ctx.fillStyle = '#e0b84a'; rr(ctx, 7, -7, 4.5, 14, 2); ctx.fill();
  ctx.fillStyle = '#5a3416'; rr(ctx, 0, -2.6, 8, 5.2, 2); ctx.fill();
  ctx.fillStyle = '#ffd166'; ell(ctx, 0, 0, 2.6, 2.6); ctx.fill();
  ctx.restore();
  if (swing >= 0) {
    // traînée lumineuse de l'épée
    const e = 1 - Math.pow(1 - swing, 3);
    const a0 = Math.atan2(ry, rx) - 1.3 + e * 2.9 - 1.1, a1 = a0 + 1.1;
    ctx.strokeStyle = 'rgba(210,235,255,' + (0.7 * (1 - swing)) + ')';
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -6, 30, a0, a1); ctx.stroke();
  }

  // tête : heaume d'acier
  const hy = -22 + fy * 1.5;
  const hx = fx * 3;
  const hg = ctx.createRadialGradient(hx - 4, hy - 5, 1.5, hx, hy, 15);
  hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.45, '#cfd6e6'); hg.addColorStop(1, '#7c859c');
  ctx.fillStyle = hg; ell(ctx, hx, hy, 13, 12.5); ctx.fill();
  ctx.strokeStyle = '#2c3348'; ctx.lineWidth = 2; ell(ctx, hx, hy, 13, 12.5); ctx.stroke();
  // panache
  ctx.fillStyle = '#e0435a';
  ctx.beginPath(); ctx.moveTo(hx - 3, hy - 11); ctx.quadraticCurveTo(hx - 12 - fx * 3, hy - 20, hx - 12, hy - 9);
  ctx.quadraticCurveTo(hx - 7, hy - 12, hx - 3, hy - 8); ctx.closePath(); ctx.fill();
  // visière (fente) tournée vers la direction
  const vx = hx + fx * 3.5, vy = hy + 0.5 + fy * 2.5;
  ctx.fillStyle = '#141826'; rr(ctx, vx - 8, vy - 3, 16, 5.4, 2.6); ctx.fill();
  if (fy >= 0.1 || Math.abs(fx) > 0.4) {
    // reflets des yeux
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(hx + fx * 5 - 4, hy + 0.4 + fy * 2.5, 2.4, 2.4);
    ctx.fillRect(hx + fx * 5 + 1.6, hy + 0.4 + fy * 2.5, 2.4, 2.4);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ell(ctx, hx - 5, hy - 6.5, 3.4, 2.2, -0.5); ctx.fill();
  ctx.restore();
}

/* ---------- Les monstres ---------- */
export function drawMonster(ctx, kind, cx, cy, t, st) {
  const seed = st.seed || 0;
  const moving = !!st.moving;
  const bob = moving ? Math.abs(Math.sin(t * 9 + seed)) * 2.6 : Math.sin(t * 2 + seed) * 1;
  const atk = st.attack || 0; // 0..1
  ctx.save();
  if (st.hurt > 0) ctx.globalAlpha = 0.65;
  ctx.translate(cx, cy);
  if (kind === 'goblin') {
    softShadow(ctx, 2, 20, 17, 7, 0.5);
    ctx.translate(0, bob - 2 + (atk > 0 ? -4 : 0));
    // corps
    ctx.fillStyle = '#6b4a22'; rr(ctx, -10, 0, 20, 18, 7); ctx.fill();
    ctx.strokeStyle = '#2e1c0c'; ctx.lineWidth = 1.8; rr(ctx, -10, 0, 20, 18, 7); ctx.stroke();
    ctx.fillStyle = '#8a6a2e'; rr(ctx, -4, 4, 8, 8, 3); ctx.fill();
    // dague
    ctx.save(); ctx.translate(13, 6); ctx.rotate(0.5 - atk * 1.6);
    ctx.fillStyle = '#d5dbe8'; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(13, 0); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a4256'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#5a3416'; rr(ctx, -8, -2.2, 8, 4.4, 2); ctx.fill();
    ctx.restore();
    // tête verte
    const g = ctx.createRadialGradient(-4, -17, 1, 0, -13, 14);
    g.addColorStop(0, '#b6e06a'); g.addColorStop(0.55, '#76b23c'); g.addColorStop(1, '#355f22');
    ctx.fillStyle = g; ell(ctx, 0, -13, 12.5, 11); ctx.fill();
    ctx.strokeStyle = '#1e3a14'; ctx.lineWidth = 1.8; ell(ctx, 0, -13, 12.5, 11); ctx.stroke();
    // oreilles pointues
    ctx.fillStyle = '#76b23c';
    ctx.beginPath(); ctx.moveTo(-11, -15); ctx.lineTo(-22, -21); ctx.lineTo(-10, -9); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(11, -15); ctx.lineTo(22, -21); ctx.lineTo(10, -9); ctx.closePath(); ctx.fill(); ctx.stroke();
    // yeux + dents
    ctx.fillStyle = '#ffef8a'; ell(ctx, -4.5, -14, 3, 2.6); ctx.fill(); ell(ctx, 4.5, -14, 3, 2.6); ctx.fill();
    ctx.fillStyle = '#c8202a'; ell(ctx, -4, -14, 1.5, 1.5); ctx.fill(); ell(ctx, 5, -14, 1.5, 1.5); ctx.fill();
    ctx.fillStyle = '#1c1008'; rr(ctx, -5, -8.6, 10, 4, 2); ctx.fill();
    ctx.fillStyle = '#fff6dc'; ctx.fillRect(-3.4, -8.6, 1.8, 2.4); ctx.fillRect(1.6, -8.6, 1.8, 2.4);
  } else if (kind === 'skeleton') {
    softShadow(ctx, 2, 21, 17, 7, 0.5);
    ctx.translate(0, bob - 2 + (atk > 0 ? -3 : 0));
    // épée rouillée
    ctx.save(); ctx.translate(12, 4); ctx.rotate(0.45 - atk * 1.7);
    ctx.fillStyle = '#b9b3a4'; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(20, -2); ctx.lineTo(24, 0); ctx.lineTo(20, 2); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a4438'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#6b5a2e'; rr(ctx, 5, -4, 3.4, 8, 1.6); ctx.fill();
    ctx.restore();
    // colonne + côtes
    ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, 17); ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const yy = 2 + i * 5;
      ctx.beginPath(); ctx.moveTo(-9, yy); ctx.quadraticCurveTo(0, yy + 4, 9, yy); ctx.stroke();
    }
    ctx.strokeStyle = '#2e2a24'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-9, 3); ctx.lineTo(-15, 13); ctx.stroke();
    // crâne
    const sg = ctx.createRadialGradient(-4, -15, 1, 0, -12, 14);
    sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.6, '#e4dfd0'); sg.addColorStop(1, '#9a9484');
    ctx.fillStyle = sg; ell(ctx, 0, -12, 12, 12.5); ctx.fill();
    ctx.strokeStyle = '#35302a'; ctx.lineWidth = 1.9; ell(ctx, 0, -12, 12, 12.5); ctx.stroke();
    ctx.fillStyle = '#15131a'; ell(ctx, -4.6, -12, 3.6, 4.6, 0.15); ctx.fill(); ell(ctx, 4.6, -12, 3.6, 4.6, -0.15); ctx.fill();
    ctx.fillStyle = '#ff5a3c'; ell(ctx, -4.4, -11.6, 1.5, 1.7); ctx.fill(); ell(ctx, 4.8, -11.6, 1.5, 1.7); ctx.fill();
    ctx.fillStyle = '#15131a'; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-2.4, -5); ctx.lineTo(2.4, -5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#35302a'; ctx.lineWidth = 1.4;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 3, -3.4); ctx.lineTo(i * 3, 1); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ell(ctx, -5, -19, 3.4, 2, -0.5); ctx.fill();
  } else if (kind === 'bat') {
    const flap = Math.sin(t * 17 + seed * 2) * 0.6 + 0.4;
    const fy = Math.sin(t * 3.4 + seed) * 6 - 6;
    softShadow(ctx, 2, 20, 14, 5, 0.35);
    ctx.translate(0, fy);
    // ailes
    ctx.fillStyle = '#4a3570';
    for (const dir of [-1, 1]) {
      ctx.save(); ctx.scale(dir, 1); ctx.rotate(flap * 0.5 * dir * dir);
      ctx.beginPath();
      ctx.moveTo(4, 0); ctx.quadraticCurveTo(16, -14 - flap * 8, 28, -6 + flap * 2);
      ctx.quadraticCurveTo(20, -2, 22, 6); ctx.quadraticCurveTo(14, 0, 10, 6); ctx.quadraticCurveTo(8, 2, 4, 6);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#231936'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.restore();
    }
    const bg = ctx.createRadialGradient(-2, -3, 1, 0, 0, 11);
    bg.addColorStop(0, '#7a62b6'); bg.addColorStop(1, '#2f2150');
    ctx.fillStyle = bg; ell(ctx, 0, 0, 9, 8.6); ctx.fill();
    ctx.strokeStyle = '#1a1230'; ctx.lineWidth = 1.8; ctx.stroke();
    // oreilles
    ctx.fillStyle = '#4a3570';
    ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(-8, -14); ctx.lineTo(-1, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -6); ctx.lineTo(8, -14); ctx.lineTo(1, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff4a4a'; ell(ctx, -3.4, -1, 2.2, 2.2); ctx.fill(); ell(ctx, 3.4, -1, 2.2, 2.2); ctx.fill();
    ctx.fillStyle = '#fff'; ell(ctx, -3, -1.4, 0.8, 0.8); ctx.fill(); ell(ctx, 3.8, -1.4, 0.8, 0.8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-2.4, 3, 1.6, 2); ctx.fillRect(1, 3, 1.6, 2);
  } else if (kind === 'boss') {
    const s = 1.5;
    softShadow(ctx, 3, 24, 34, 13, 0.6);
    ctx.translate(0, (atk > 0 ? -5 : 0) + (moving ? Math.abs(Math.sin(t * 6 + seed)) * 3 : Math.sin(t * 1.8) * 1.5));
    ctx.scale(s, s);
    // massue
    ctx.save(); ctx.translate(14, -2); ctx.rotate(0.5 - atk * 2.2);
    ctx.fillStyle = '#4a2e16'; rr(ctx, -2, -3.4, 22, 6.8, 3); ctx.fill();
    const mg = ctx.createLinearGradient(14, -9, 26, 9);
    mg.addColorStop(0, '#8a8298'); mg.addColorStop(0.5, '#565064'); mg.addColorStop(1, '#2a2636');
    ctx.fillStyle = mg; ell(ctx, 22, 0, 9.5, 8.5); ctx.fill();
    ctx.strokeStyle = '#15121e'; ctx.lineWidth = 1.6; ell(ctx, 22, 0, 9.5, 8.5); ctx.stroke();
    ctx.fillStyle = '#b8b2c8';
    for (const p of [[18, -5], [24, -3], [22, 4], [27, 3]]) { ell(ctx, p[0], p[1], 1.8, 1.8); ctx.fill(); }
    ctx.restore();
    // corps massif
    const bg = ctx.createRadialGradient(-5, -7, 2, 0, 0, 24);
    bg.addColorStop(0, '#b0573a'); bg.addColorStop(0.5, '#7c3226'); bg.addColorStop(1, '#3d1516');
    ctx.fillStyle = bg; ell(ctx, 0, 2, 19, 18); ctx.fill();
    ctx.strokeStyle = '#260c10'; ctx.lineWidth = 2.4; ell(ctx, 0, 2, 19, 18); ctx.stroke();
    // épaulières
    ctx.fillStyle = '#565064';
    ell(ctx, -15, -6, 8, 7); ctx.fill(); ctx.strokeStyle = '#15121e'; ctx.lineWidth = 1.8; ctx.stroke();
    ell(ctx, 15, -6, 8, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b8b2c8'; ell(ctx, -17, -9, 2, 2); ctx.fill(); ell(ctx, 13, -9, 2, 2); ctx.fill();
    // ceinture à crâne
    ctx.fillStyle = '#2c1a10'; ctx.fillRect(-18, 8, 36, 5);
    ctx.fillStyle = '#ffd166'; ell(ctx, 0, 10.5, 4, 4); ctx.fill();
    // tête
    const hg = ctx.createRadialGradient(-4, -19, 1, 0, -15, 13);
    hg.addColorStop(0, '#c16a48'); hg.addColorStop(1, '#5c221c');
    ctx.fillStyle = hg; ell(ctx, 0, -14, 12.5, 11); ctx.fill();
    ctx.strokeStyle = '#260c10'; ctx.lineWidth = 2.2; ell(ctx, 0, -14, 12.5, 11); ctx.stroke();
    // cornes
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.moveTo(-9, -20); ctx.quadraticCurveTo(-20, -28, -15, -34); ctx.quadraticCurveTo(-13, -26, -6, -22); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9, -20); ctx.quadraticCurveTo(20, -28, 15, -34); ctx.quadraticCurveTo(13, -26, 6, -22); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a3c24'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.moveTo(-7, -23); ctx.lineTo(-6, -30); ctx.lineTo(-2.5, -26); ctx.lineTo(0, -32); ctx.lineTo(2.5, -26); ctx.lineTo(6, -30); ctx.lineTo(7, -23); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7a5410'; ctx.lineWidth = 1.2; ctx.stroke();
    // yeux rouges
    ctx.fillStyle = '#ff3b2e'; ell(ctx, -4.4, -15, 3.2, 2.6); ctx.fill(); ell(ctx, 4.4, -15, 3.2, 2.6); ctx.fill();
    ctx.fillStyle = '#fff2a8'; ell(ctx, -4, -15.2, 1.2, 1.2); ctx.fill(); ell(ctx, 4.8, -15.2, 1.2, 1.2); ctx.fill();
    // crocs
    ctx.fillStyle = '#1c0a0c'; rr(ctx, -6, -10, 12, 4.4, 2); ctx.fill();
    ctx.fillStyle = '#fff6dc';
    ctx.beginPath(); ctx.moveTo(-5, -10); ctx.lineTo(-3, -5); ctx.lineTo(-1, -10); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(1, -10); ctx.lineTo(3, -5); ctx.lineTo(5, -10); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
