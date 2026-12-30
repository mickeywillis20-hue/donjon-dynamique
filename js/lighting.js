// lighting.js — ombres portées des lumières et brouillard de guerre.
// Les polygones d'ombre sont calculés une seule fois (quand la carte change) puis réutilisés à chaque image.

// Construit la fonction « cette case bloque-t-elle la lumière ? » pour un donjon.
// closed : ensemble des clés "x,y" des herses encore fermées (en jeu) ; null = toutes fermées.
export function makeBlocker(dun, closed) {
  const w = dun.w, h = dun.h, rows = dun.rows;
  const objBlock = new Set();
  for (const o of dun.objects) {
    if (o.t !== 'pillar' && o.t !== 'portcullis') continue;
    if (o.t === 'portcullis' && closed && !closed.has(o.x + ',' + o.y)) continue;
    objBlock.add(o.y * w + o.x);
  }
  return function block(x, y) {
    if (x < 0 || y < 0 || x >= w || y >= h) return true;
    const ch = rows[y][x];
    if (ch === '#' || ch === ' ') return true;
    return objBlock.has(y * w + x);
  };
}

// La lumière d'une torche posée sur un mur sort par la face qui donne sur le sol.
export function lightOrigin(dun, tx, ty, block) {
  const cx = tx + 0.5, cy = ty + 0.5;
  if (!block(tx, ty)) return { x: cx, y: cy };
  const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]];
  for (const d of dirs) {
    if (!block(tx + d[0], ty + d[1])) {
      return { x: cx + d[0] * 0.56, y: cy + d[1] * 0.56 };
    }
  }
  return null; // mur plein : aucune lumière ne sort
}

// Lance un rayon dans la grille (DDA). Renvoie la distance du premier mur (ou maxDist).
export function castRay(block, ox, oy, dx, dy, maxDist) {
  let tx = Math.floor(ox), ty = Math.floor(oy);
  const stepX = dx > 0 ? 1 : -1, stepY = dy > 0 ? 1 : -1;
  const dtX = dx !== 0 ? Math.abs(1 / dx) : Infinity;
  const dtY = dy !== 0 ? Math.abs(1 / dy) : Infinity;
  let tMaxX = dx !== 0 ? ((dx > 0 ? (tx + 1 - ox) : (ox - tx)) * dtX) : Infinity;
  let tMaxY = dy !== 0 ? ((dy > 0 ? (ty + 1 - oy) : (oy - ty)) * dtY) : Infinity;
  let t = 0;
  for (let i = 0; i < 160; i++) {
    if (tMaxX < tMaxY) { t = tMaxX; tx += stepX; tMaxX += dtX; }
    else { t = tMaxY; ty += stepY; tMaxY += dtY; }
    if (t > maxDist) return maxDist;
    if (block(tx, ty)) return t;
  }
  return maxDist;
}

// Ligne de vue entre deux points (coordonnées en cases).
// ignX / ignY : case cible que l'on ne compte pas comme obstacle (pour voir un mur).
export function los(block, x0, y0, x1, y1, ignX, ignY) {
  const dx = x1 - x0, dy = y1 - y0;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d < 0.001) return true;
  const b = (ignX === undefined) ? block : function (x, y) {
    if (x === ignX && y === ignY) return false;
    return block(x, y);
  };
  const dist = castRay(b, x0, y0, dx / d, dy / d, d);
  return dist >= d - 0.002;
}

// Polygone de visibilité d'une lumière : tous les points atteignables sans traverser un mur.
export function visibilityPolygon(block, ox, oy, radius) {
  if (radius <= 0.05) return [[ox, oy]];
  const minX = Math.floor(ox - radius - 1), maxX = Math.floor(ox + radius + 1);
  const minY = Math.floor(oy - radius - 1), maxY = Math.floor(oy + radius + 1);
  const r2 = radius * radius;
  const rays = [];
  const e = 0.0006;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (!block(x, y)) continue;
      // seuls les murs qui touchent une case libre comptent
      if (!block(x + 1, y) || !block(x - 1, y) || !block(x, y + 1) || !block(x, y - 1)) {
        const cs = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
        for (const c of cs) {
          const dx = c[0] - ox, dy = c[1] - oy;
          if (dx * dx + dy * dy <= r2 + 0.000001) {
            const a = Math.atan2(dy, dx);
            rays.push(a - e, a, a + e);
          }
        }
      }
    }
  }
  // échantillonnage régulier du cercle pour fermer le polygone
  const RING = 44;
  for (let i = 0; i < RING; i++) rays.push(-Math.PI + (i + 0.5) * (2 * Math.PI / RING));
  rays.sort((a, b) => a - b);

  const pts = [];
  let lastX = 1e9, lastY = 1e9;
  for (let i = 0; i < rays.length; i++) {
    const a = rays[i];
    const dx = Math.cos(a), dy = Math.sin(a);
    const d = castRay(block, ox, oy, dx, dy, radius);
    const px = ox + dx * d, py = oy + dy * d;
    if (Math.abs(px - lastX) + Math.abs(py - lastY) > 0.004) {
      pts.push(px, py);
      lastX = px; lastY = py;
    }
  }
  return pts;
}

// Calcule (et garde en cache) l'origine et le polygone de chaque lumière.
export function prepareLights(dun, block, lights) {
  for (const L of lights) {
    const o = lightOrigin(dun, L.x | 0, L.y | 0, block);
    if (!o) { L._dead = true; L._poly = null; L._o = null; continue; }
    L._dead = false;
    L._o = o;
    L._poly = visibilityPolygon(block, o.x, o.y, Math.max(0.8, L.r));
  }
}

// Cases actuellement visibles : celles que le héros voit + celles éclairées par une lumière.
// out : Uint8Array(dun.w * dun.h), remis à zéro puis rempli.
export function computeVisible(dun, vx, vy, sight, lights, block, out) {
  const w = dun.w, h = dun.h;
  out.fill(0);
  // 1) vue du héros
  const s2 = sight * sight;
  const x0 = Math.max(0, Math.floor(vx - sight)), x1 = Math.min(w - 1, Math.floor(vx + sight));
  const y0 = Math.max(0, Math.floor(vy - sight)), y1 = Math.min(h - 1, Math.floor(vy + sight));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const cx = x + 0.5, cy = y + 0.5;
      const dx = cx - vx, dy = cy - vy;
      if (dx * dx + dy * dy <= s2 && los(block, vx, vy, cx, cy, x, y)) out[y * w + x] = 1;
    }
  }
  // Seule la vue du héros révèle les cases : une salle éclairée derrière un mur reste dans le noir
  // tant que le héros ne l'a pas vue. Une fois vue, elle reste mémorisée (explored) en plus sombre.
  void lights;
}
