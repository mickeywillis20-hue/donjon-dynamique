// Sons et ambiance synthétisés (Web Audio) : aucun fichier, marche hors ligne.
let ctx = null, master = null, noiseBuf = null;
let enabled = true;
let ambient = null, ambientTimer = null;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
    const len = Math.floor(ctx.sampleRate * 1.2);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
  } catch (e) { ctx = null; }
  return ctx;
}

export function initSound() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(function () {});
}
export function setSoundEnabled(on) {
  enabled = !!on;
  if (!enabled) setAmbient(false);
  else initSound();
}
export function isSoundOn() { return enabled; }

function tone(freq, dur, type, vol, slideTo, delay) {
  if (!enabled) return;
  const c = ensure(); if (!c) return;
  try {
    const t0 = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.02, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) {}
}
function noise(dur, vol, freq, q, delay, type) {
  if (!enabled) return;
  const c = ensure(); if (!c) return;
  try {
    const t0 = c.currentTime + (delay || 0);
    const src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = type || 'bandpass';
    f.frequency.setValueAtTime(freq || 900, t0); f.Q.value = q || 0.8;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0, Math.random()); src.stop(t0 + dur + 0.03);
  } catch (e) {}
}

export function sfx(name) {
  if (!enabled) return;
  switch (name) {
    case 'swing': noise(0.16, 0.22, 1800, 0.7); break;
    case 'hit': tone(150, 0.12, 'square', 0.16, 70); noise(0.09, 0.18, 700, 1); break;
    case 'bossHit': tone(90, 0.2, 'sawtooth', 0.2, 45); noise(0.12, 0.22, 400, 0.8); break;
    case 'kill': tone(220, 0.18, 'triangle', 0.18, 110); noise(0.12, 0.2, 600, 1); break;
    case 'hurt': tone(300, 0.22, 'sawtooth', 0.18, 90); noise(0.12, 0.18, 500, 0.9); break;
    case 'coin': tone(1180, 0.1, 'sine', 0.16, 0, 0); tone(1560, 0.14, 'sine', 0.16, 0, 0.07); break;
    case 'key': tone(880, 0.12, 'triangle', 0.18); tone(1320, 0.2, 'triangle', 0.18, 0, 0.09); break;
    case 'chest': tone(440, 0.12, 'triangle', 0.18); tone(660, 0.12, 'triangle', 0.18, 0, 0.1); tone(880, 0.25, 'triangle', 0.18, 0, 0.2); break;
    case 'trap': noise(0.1, 0.28, 2500, 2); tone(240, 0.15, 'square', 0.14, 120); break;
    case 'gate': tone(55, 0.9, 'sawtooth', 0.22, 35); noise(0.9, 0.22, 160, 0.6, 0, 'lowpass'); break;
    case 'bolt': noise(0.18, 0.18, 900, 1.2); break;
    case 'slam': tone(60, 0.45, 'sawtooth', 0.36, 30); noise(0.35, 0.32, 180, 0.5, 0, 'lowpass'); break;
    case 'telegraph': tone(180, 0.3, 'sine', 0.12, 260); break;
    case 'summon': tone(140, 0.5, 'sawtooth', 0.16, 70); noise(0.5, 0.16, 300, 2); break;
    case 'click': tone(600, 0.05, 'square', 0.07); break;
    case 'win':
      [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.32, 'triangle', 0.2, 0, i * 0.13); });
      break;
    case 'lose':
      [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.38, 'sawtooth', 0.16, 0, i * 0.16); });
      break;
  }
}

function drip() {
  tone(900 + Math.random() * 500, 0.12, 'sine', 0.05, 500);
}

export function setAmbient(on) {
  if (on && enabled) {
    const c = ensure(); if (!c) return;
    if (ambient) return;
    try {
      if (c.state === 'suspended') c.resume().catch(function () {});
      const g = c.createGain(); g.gain.value = 0.0001; g.connect(master);
      g.gain.exponentialRampToValueAtTime(0.5, c.currentTime + 1.5);
      const o1 = c.createOscillator(); o1.type = 'sine'; o1.frequency.value = 55;
      const g1 = c.createGain(); g1.gain.value = 0.16; o1.connect(g1); g1.connect(g);
      const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 82.6;
      const g2 = c.createGain(); g2.gain.value = 0.05; o2.connect(g2); g2.connect(g);
      const src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 240;
      const gn = c.createGain(); gn.gain.value = 0.5; src.connect(f); f.connect(gn); gn.connect(g);
      o1.start(); o2.start(); src.start();
      ambient = { g: g, nodes: [o1, o2, src] };
      // gouttes d'eau et grains de sable de temps en temps
      ambientTimer = setInterval(function () {
        if (!enabled || !ambient) return;
        if (Math.random() < 0.75) drip();
      }, 3200);
    } catch (e) {}
  } else if (ambient) {
    const a = ambient; ambient = null;
    if (ambientTimer) { clearInterval(ambientTimer); ambientTimer = null; }
    try {
      const c = ensure();
      a.g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.5);
    } catch (e) {}
    setTimeout(function () { try { a.nodes.forEach(function (n) { n.stop(); }); } catch (e) {} }, 700);
  }
}
