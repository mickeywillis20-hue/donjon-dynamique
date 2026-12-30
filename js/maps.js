// maps.js — les deux donjons de départ.
// Chaque donjon est une grille de cases (rows), une liste de lumières et une liste d'objets.

function build(w, h, floors, overrides, lights, objects) {
  const g = [];
  for (let y = 0; y < h; y++) g.push(new Array(w).fill('#'));
  // floors : [x0, y0, x1, y1, caractère] (bornes incluses)
  for (const f of floors) {
    const ch = f[4] || '.';
    for (let y = f[1]; y <= f[3]; y++) for (let x = f[0]; x <= f[2]; x++) g[y][x] = ch;
  }
  for (const o of (overrides || [])) g[o[1]][o[0]] = o[2];
  return {
    w, h,
    rows: g.map(r => r.join('')),
    lights: (lights || []).map(l => ({ t: l[0], x: l[1], y: l[2], c: l[3], r: l[4], i: l[5] })),
    objects: (objects || []).map(o => ({ t: o[0], x: o[1], y: o[2] })),
  };
}

/* =========================================================================
   Donjon 1 — « Le Donjon de départ » (30 x 22)
   A : entrée (1..6, 8..13)       B : garde-manger (11..18, 5..12)
   C : salle au trésor (20..27, 5..10)   D : tanière du boss (11..18, 15..19)
   E : lagune souterraine (20..27, 13..18)
   ========================================================================= */
function donjonDepart() {
  const T = 'torch', B = 'brazier', L = 'lantern', K = 'crystal';
  const floors = [
    // pièce A (entrée)
    [1, 8, 6, 13, '.'],
    // couloir A -> B
    [7, 10, 10, 11, '.'],
    // pièce B
    [11, 5, 18, 12, '.'],
    // couloir de la herse (B -> D)
    [14, 13, 14, 13, '.'],
    [14, 14, 14, 14, '.'],
    // pièce D
    [11, 15, 18, 19, '.'],
    // pièce C
    [20, 5, 27, 10, '.'],
    // couloir C -> E
    [23, 11, 23, 12, '.'],
    // pièce E
    [20, 13, 27, 18, '.'],
  ];
  const overrides = [
    // porte entre B et C
    [19, 8, 'd'],
    // terre dans le garde-manger (coin ouest) et dans la tanière du boss
    [11, 10, ','], [12, 10, ','], [13, 10, ','], [11, 11, ','], [12, 11, ','], [13, 11, ','], [11, 12, ','], [12, 12, ','], [13, 12, ','],
    [11, 15, ','], [12, 15, ','], [13, 15, ','], [14, 15, ','], [15, 15, ','], [16, 15, ','], [17, 15, ','], [18, 15, ','],
    [11, 16, ','], [12, 16, ','], [13, 16, ','], [14, 16, ','], [15, 16, ','], [16, 16, ','], [17, 16, ','], [18, 16, ','],
    [11, 17, ','], [12, 17, ','], [13, 17, ','], [14, 17, ','], [15, 17, ','], [16, 17, ','], [17, 17, ','], [18, 17, ','],
    [11, 18, ','], [12, 18, ','], [13, 18, ','], [14, 18, ','], [15, 18, ','], [16, 18, ','], [17, 18, ','], [18, 18, ','],
    [11, 19, ','], [12, 19, ','], [13, 19, ','], [14, 19, ','], [15, 19, ','], [16, 19, ','], [17, 19, ','], [18, 19, ','],
    // lagune : bassin d'eau sur le bord est, herbe autour, escalier de pierre au coin
    [25, 14, '~'], [26, 14, '~'], [27, 14, '~'],
    [25, 15, '~'], [26, 15, '~'], [27, 15, '~'],
    [25, 16, '~'], [26, 16, '~'], [27, 16, '~'],
    [20, 14, '"'], [21, 14, '"'], [22, 14, '"'],
    [20, 18, '"'], [21, 18, '"'], [22, 18, '"'],
    [27, 18, 's'],
  ];
  const lights = [
    // entrée
    [T, 4, 7, '#ffb056', 5.5, 1.0], [L, 1, 9, '#ffe08a', 4.5, 0.8],
    // garde-manger
    [T, 12, 4, '#ffb056', 5.5, 1.0], [T, 17, 4, '#ffb056', 5.5, 1.0], [B, 15, 8, '#ff7f38', 6, 1.05], [L, 18, 12, '#ffe08a', 4.2, 0.8],
    // salle au trésor
    [T, 22, 4, '#ffd166', 5.5, 1.0], [T, 25, 4, '#ffd166', 5.5, 1.0], [K, 27, 5, '#59e0ff', 5.5, 1.0], [L, 27, 9, '#ffe08a', 4.2, 0.85],
    // couloir C -> E
    [T, 23, 11, '#8a6bff', 4.8, 0.9],
    // tanière du boss
    [B, 11, 19, '#ff5a3c', 6.5, 1.15], [B, 18, 19, '#ff5a3c', 6.5, 1.15], [T, 12, 14, '#ffb056', 5, 0.95], [T, 17, 14, '#ffb056', 5, 0.95],
    // lagune souterraine
    [K, 22, 13, '#59e0ff', 6, 1.05], [K, 26, 13, '#a06bff', 5.5, 1.0], [K, 22, 17, '#58f0a0', 5.5, 0.95],
    [T, 20, 12, '#ffb056', 5, 0.9], [T, 27, 12, '#ffb056', 5, 0.9],
  ];
  const objects = [
    // héros
    ['hero', 3, 11],
    // entrée
    ['barrel', 1, 13], ['crate', 6, 8], ['barrel', 1, 8],
    // garde-manger
    ['key', 13, 11], ['barrel', 16, 9], ['crate', 17, 9], ['table', 16, 6], ['bed', 18, 5], ['chest', 17, 5],
    ['gold', 13, 6], ['goblin', 15, 7], ['goblin', 14, 9], ['skeleton', 17, 11], ['bat', 12, 8],
    // couloir de la herse
    ['portcullis', 14, 14],
    // tanière du boss
    ['boss', 15, 18], ['skeleton', 12, 17], ['bat', 17, 16], ['trap', 13, 17], ['trap', 16, 17],
    ['gold', 12, 19], ['chest', 18, 19],
    // salle au trésor
    ['chest_locked', 26, 6], ['chest', 21, 6], ['key', 21, 9], ['gold', 22, 9], ['gold', 25, 5],
    ['skeleton', 23, 7], ['skeleton', 25, 8],
    // lagune
    ['exit', 21, 16], ['gold', 20, 15],
  ];
  return build(30, 22, floors, overrides, lights, objects);
}

/* =========================================================================
   Donjon 2 — « La Crypte de l'Améthyste » (22 x 18)
   A : entrée (1..5, 5..9)   B : grande halle (8..18, 2..8)   C : crypte du boss (9..16, 12..16)
   ========================================================================= */
function crypte() {
  const T = 'torch', B = 'brazier', K = 'crystal';
  const floors = [
    [1, 5, 5, 9, '.'],
    [6, 7, 7, 7, '.'],
    [8, 2, 18, 8, '.'],
    [12, 9, 12, 10, '.'],
    [9, 12, 16, 16, '.'],
  ];
  const overrides = [
    // couloir de la herse entre la halle et la crypte
    [12, 11, '.'],
    // bassin magique au centre de la halle
    [13, 5, '~'], [14, 5, '~'], [15, 5, '~'],
    [13, 6, '~'], [14, 6, '~'], [15, 6, '~'],
    // herbe autour du bassin
    [12, 5, '"'], [12, 6, '"'], [16, 5, '"'], [16, 6, '"'],
    // terre dans la crypte
    [9, 12, ','], [9, 13, ','], [9, 14, ','], [9, 15, ','], [9, 16, ','],
    [10, 12, ','], [10, 13, ','], [10, 14, ','], [10, 15, ','], [10, 16, ','],
    [11, 12, ','], [11, 13, ','], [11, 14, ','], [11, 15, ','], [11, 16, ','],
    [12, 12, ','], [12, 13, ','], [12, 14, ','], [12, 15, ','], [12, 16, ','],
    [13, 12, ','], [13, 13, ','], [13, 14, ','], [13, 15, ','], [13, 16, ','],
    [14, 12, ','], [14, 13, ','], [14, 14, ','], [14, 15, ','], [14, 16, ','],
    [15, 12, ','], [15, 13, ','], [15, 14, ','], [15, 15, ','], [15, 16, ','],
    [16, 12, ','], [16, 13, ','], [16, 14, ','], [16, 15, ','], [16, 16, ','],
    [16, 16, 's'],
  ];
  const lights = [
    // entrée
    [T, 3, 4, '#ffb056', 5.5, 1.0],
    // grande halle
    [K, 9, 3, '#59e0ff', 6, 1.05], [K, 17, 3, '#a06bff', 5.5, 1.0], [K, 18, 8, '#ff6bd6', 5, 0.95], [K, 8, 8, '#58f0a0', 5, 0.95],
    [T, 11, 1, '#ffb056', 5, 0.95], [T, 16, 1, '#ffb056', 5, 0.95],
    // couloir de la herse
    [K, 12, 9, '#a06bff', 4.5, 0.9],
    // crypte du boss
    [K, 9, 12, '#a06bff', 5.5, 1.0], [B, 16, 12, '#ff5a3c', 6.5, 1.1], [T, 10, 11, '#ffb056', 5, 0.9], [T, 15, 11, '#ffb056', 5, 0.9],
  ];
  const objects = [
    ['hero', 2, 7],
    // entrée
    ['barrel', 1, 5], ['crate', 1, 9], ['chest', 5, 5],
    // grande halle
    ['pillar', 11, 3], ['pillar', 16, 3], ['pillar', 11, 7], ['pillar', 16, 7],
    ['key', 9, 6], ['gold', 18, 5], ['chest', 18, 2],
    ['skeleton', 13, 3], ['skeleton', 14, 7], ['skeleton', 15, 3], ['bat', 12, 6],
    // couloir de la herse
    ['portcullis', 12, 10],
    // crypte du boss
    ['boss', 12, 13], ['key', 16, 15], ['gold', 10, 16], ['gold', 14, 16], ['exit', 16, 14],
    ['trap', 13, 14], ['trap', 11, 14],
  ];
  return build(22, 18, floors, overrides, lights, objects);
}

export const STARTERS = [
  { name: 'Donjon de départ', make: donjonDepart },
  { name: 'Crypte de l\'Améthyste', make: crypte },
];
