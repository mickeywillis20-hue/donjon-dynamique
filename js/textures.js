// Textures procédurales du plateau : dalles de pierre, murs, table sombre, halo de feu, environnement métal.
import * as THREE from 'three';

function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

function blotches(g, w, h, r, light, dark, n, maxR) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = maxR * (0.25 + r() * 0.75);
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() < 0.5 ? light.replace('A', (0.04 + r() * 0.10).toFixed(2)) : dark.replace('A', (0.05 + r() * 0.12).toFixed(2)));
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}
function specks(g, w, h, r, n, lightC, darkC, a) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h;
    g.fillStyle = r() < 0.5 ? lightC.replace('A', (r() * a).toFixed(2)) : darkC.replace('A', (r() * a).toFixed(2));
    g.fillRect(x, y, 1.6, 1.6);
  }
}

// Dalle de pierre bleu-gris, joints sombres, biseau clair en haut à gauche, fissures.
function drawFloor(g, w, h) {
  const r = rng(11);
  g.fillStyle = '#5d7682'; g.fillRect(0, 0, w, h);
  blotches(g, w, h, r, 'rgba(150,190,205,A)', 'rgba(8,18,24,A)', 120, 70);
  specks(g, w, h, r, 2200, 'rgba(205,230,240,A)', 'rgba(0,0,0,A)', 0.10);
  // biseau
  g.lineCap = 'square';
  g.strokeStyle = 'rgba(190,225,235,0.30)'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(10, h - 10); g.lineTo(10, 10); g.lineTo(w - 10, 10); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.5)';
  g.beginPath(); g.moveTo(w - 10, 10); g.lineTo(w - 10, h - 10); g.lineTo(10, h - 10); g.stroke();
  // fissures
  for (let k = 0; k < 3; k++) {
    if (r() < 0.5) continue;
    let x = 30 + r() * (w - 60), y = 30 + r() * (h - 60);
    g.strokeStyle = 'rgba(6,10,13,0.75)'; g.lineWidth = 1.8;
    g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < 7; i++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); }
    g.stroke();
  }
  // joints (bord de la dalle)
  g.strokeStyle = '#0a1014'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
  g.strokeStyle = 'rgba(150,190,205,0.12)'; g.lineWidth = 2; g.strokeRect(15, 15, w - 30, h - 30);
}

// Pierre de mur : plus sombre et plus rugueuse.
function drawWall(g, w, h) {
  const r = rng(23);
  g.fillStyle = '#4b606a'; g.fillRect(0, 0, w, h);
  blotches(g, w, h, r, 'rgba(140,175,190,A)', 'rgba(4,10,14,A)', 90, 60);
  specks(g, w, h, r, 2600, 'rgba(200,225,235,A)', 'rgba(0,0,0,A)', 0.14);
  // blocs de pierre
  g.strokeStyle = 'rgba(5,10,13,0.55)'; g.lineWidth = 3;
  for (let y = 0; y < 4; y++) {
    g.beginPath(); g.moveTo(0, y * h / 4 + 6); g.lineTo(w, y * h / 4 + 6); g.stroke();
    const off = (y % 2) * w / 4;
    for (let x = off; x < w; x += w / 2) { g.beginPath(); g.moveTo(x, y * h / 4 + 6); g.lineTo(x, (y + 1) * h / 4 + 6); g.stroke(); }
  }
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
}

// Chapeau de mur : plus clair, arêtes marquées (comme sur l'image du plateau).
function drawCap(g, w, h) {
  const r = rng(37);
  g.fillStyle = '#a9bcc4'; g.fillRect(0, 0, w, h);
  blotches(g, w, h, r, 'rgba(235,245,250,A)', 'rgba(40,55,62,A)', 60, 44);
  specks(g, w, h, r, 1200, 'rgba(255,255,255,A)', 'rgba(20,30,35,A)', 0.16);
  g.strokeStyle = 'rgba(30,42,48,0.85)'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  g.strokeStyle = 'rgba(240,250,255,0.4)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(12, h - 12); g.lineTo(12, 12); g.lineTo(w - 12, 12); g.stroke();
}

// Table sombre autour du plateau.
function drawTable(g, w, h) {
  const r = rng(53);
  g.fillStyle = '#12171c'; g.fillRect(0, 0, w, h);
  blotches(g, w, h, r, 'rgba(70,90,105,A)', 'rgba(0,0,0,A)', 120, 90);
  specks(g, w, h, r, 2800, 'rgba(120,145,160,A)', 'rgba(0,0,0,A)', 0.10);
}

function drawEnv(g, w, h) {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#2c3b48'); gr.addColorStop(0.45, '#44586a'); gr.addColorStop(0.55, '#2a343d'); gr.addColorStop(1, '#0a0d10');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // taches chaudes (torches) et froides (ciel)
  const blobs = [[0.22, 0.42, 0.16, 'rgba(255,190,110,0.95)'], [0.72, 0.4, 0.12, 'rgba(160,200,230,0.8)'], [0.5, 0.12, 0.2, 'rgba(190,215,235,0.6)']];
  for (const [x, y, rad, col] of blobs) {
    const rg = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, rad * w);
    rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, w, h);
  }
}

export function makeTextures() {
  const rep = (t, rx, ry) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); return c; };
  const floor = canvasTex(256, 256, drawFloor);
  const wall = canvasTex(256, 256, drawWall);
  const cap = canvasTex(256, 256, drawCap);
  const table = canvasTex(256, 256, drawTable);
  const tableBig = rep(table, 26, 26);

  // halo (sprite additif)
  const glow = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    gr.addColorStop(0.6, 'rgba(255,255,255,0.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  glow.wrapS = glow.wrapT = THREE.ClampToEdgeWrapping;

  // environnement pour les reflets du métal
  const envCanvas = document.createElement('canvas'); envCanvas.width = 128; envCanvas.height = 64;
  drawEnv(envCanvas.getContext('2d'), 128, 64);
  const envTex = new THREE.CanvasTexture(envCanvas);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;

  return { floor, wall, cap, table: tableBig, glow, envTex };
}
