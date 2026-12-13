'use strict';
/* =========================================================
   PixiPet — mascota virtual de criaturas elementales
   ========================================================= */

const SAVE_KEY = 'pixipet-save-v1';
const W = 128, H = 96, GROUND = 80;
const MAX_OFFLINE_MIN = 48 * 60;

const SPECIES = {
  fuego:  { type: 'Fuego',  names: ['Huevo', 'Chispín', 'Llamarón', 'Volcanix'],   color: '#f27d3a', dark: '#a8431a', light: '#ffd9a0', egg: '#f27d3a' },
  agua:   { type: 'Agua',   names: ['Huevo', 'Burbu', 'Marejo', 'Abismar'],        color: '#4aa3e8', dark: '#22609e', light: '#cdeeff', egg: '#4aa3e8' },
  planta: { type: 'Planta', names: ['Huevo', 'Brotín', 'Hojardo', 'Selvasauro'],   color: '#6cc24a', dark: '#357a22', light: '#e0f8b8', egg: '#6cc24a' },
};
const EVOLVE_LEVEL = { 2: 5, 3: 12 };
const OUTLINE = '#20142e';

/* ---------------- Estado ---------------- */
let S = null;            // estado persistente
const A = {              // estado de animación (no se guarda)
  x: 64, targetX: 64, facing: 0, nextWander: 0,
  happyUntil: 0, sadUntil: 0, eating: null, flashUntil: 0,
  wobble: 0, particles: [], forcedFacingUntil: 0,
};
let panel = 'actions';
let soundOn = localStorage.getItem('pixipet-sound') !== 'off';

function newState(species, name) {
  const now = Date.now();
  return {
    v: 1, species, name: name || '', stage: 0, hatch: 0,
    born: now, lastUpdate: now,
    hunger: 80, happy: 80, energy: 90, hygiene: 100, health: 100,
    level: 1, xp: 0, poops: 0, digest: 0,
    sleeping: false, sick: false, alive: true,
  };
}
function save() { if (S) localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }
function load() {
  try { const d = JSON.parse(localStorage.getItem(SAVE_KEY)); if (d && d.v === 1) return d; } catch (e) { /* nada */ }
  return null;
}
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const speciesName = () => SPECIES[S.species].names[S.stage];
const displayName = () => S.name || speciesName();

/* ---------------- Simulación ---------------- */
function nightAt(ts) { const h = new Date(ts).getHours(); return h < 7 || h >= 22; }

function stepSim(m, ts) {
  if (!S.alive || S.stage === 0) return;
  const night = nightAt(ts);
  // de noche se duerme solo; por la mañana se despierta si ha descansado
  if (night && !S.sleeping && S.energy < 85 && !S.awakeOverride) S.sleeping = true;
  if (!night) S.awakeOverride = false;
  if (S.sleeping) {
    S.hunger -= 0.07 * m; S.happy -= 0.04 * m; S.hygiene -= 0.05 * m;
    S.energy += 0.9 * m;
    if (S.energy >= 100) { S.energy = 100; if (!night) S.sleeping = false; }
  } else {
    S.hunger -= 0.18 * m; S.happy -= 0.15 * m;
    S.energy -= 0.14 * m;
    S.hygiene -= (0.14 + 0.2 * S.poops) * m;
    S.xp += 0.12 * m;
    if (S.energy <= 0) { S.energy = 0; S.sleeping = true; }
  }
  if (S.poops >= 2) S.happy -= 0.1 * m;

  // digestión → caquitas
  if (S.digest > 0 && !S.sleeping && Math.random() < m / 45) { S.digest--; S.poops = Math.min(4, S.poops + 1); }
  // enfermedad
  if (!S.sick && (S.poops >= 3 || S.hygiene < 20 || S.hunger < 10) && Math.random() < m / 90) S.sick = true;

  S.hunger = clamp(S.hunger); S.happy = clamp(S.happy); S.hygiene = clamp(S.hygiene); S.energy = clamp(S.energy);

  // salud
  let dh = 0;
  if (S.hunger <= 0) dh -= 0.12;
  if (S.happy <= 0) dh -= 0.05;
  if (S.hygiene <= 0) dh -= 0.05;
  if (S.sick) dh -= 0.06;
  if (dh === 0 && S.hunger > 40 && S.happy > 40 && S.hygiene > 30) dh = 0.3;
  S.health = clamp(S.health + dh * m);
  if (S.health <= 0) S.alive = false;
}

function simulate(mins, endTs) {
  let ts = endTs - mins * 60000;
  while (mins > 0 && S.alive) {
    const st = Math.min(1, mins);
    ts += st * 60000;
    stepSim(st, ts);
    mins -= st;
  }
  checkLevel(true);
}

function tick() {
  if (!S) return;
  const now = Date.now();
  let mins = (now - S.lastUpdate) / 60000;
  S.lastUpdate = now;
  if (mins <= 0) return;
  const offline = mins > 5;
  const before = offline ? { hunger: S.hunger, happy: S.happy, poops: S.poops, sick: S.sick } : null;
  simulate(Math.min(mins, MAX_OFFLINE_MIN), now);
  if (S.stage === 0) { S.hatch += mins * 60 / 90; if (S.hatch >= 1) hatch(); }
  if (offline && S.alive && S.stage > 0) {
    const notes = [];
    if (S.poops > before.poops) notes.push('ha hecho caquita');
    if (S.sick && !before.sick) notes.push('se ha puesto malito');
    if (S.hunger < 30) notes.push('tiene hambre');
    if (S.happy < 30) notes.push('se siente solo');
    toast(`Mientras no estabas, ${displayName()} ${notes.length ? notes.join(', ') : 'te ha echado de menos'}.`, 4000);
  }
  if (!S.alive) showGameOver();
  save();
  updateUI();
}

/* ---------------- Nivel y evolución ---------------- */
const xpNeeded = lvl => 40 + lvl * 25;
function addXP(n) { S.xp += n; checkLevel(false); }
function checkLevel(silent) {
  if (!S || S.stage === 0) return;
  let up = false;
  while (S.xp >= xpNeeded(S.level)) { S.xp -= xpNeeded(S.level); S.level++; up = true; }
  if (!up) return;
  const target = S.level >= EVOLVE_LEVEL[3] ? 3 : S.level >= EVOLVE_LEVEL[2] ? 2 : 1;
  if (target > S.stage) {
    const old = speciesName();
    S.stage = target;
    A.flashUntil = performance.now() + 2200;
    sfx('evolve');
    burst('star', 12);
    toast(`¡${S.name || old} ha evolucionado a ${speciesName()}!`, 4000);
  } else if (!silent) {
    sfx('level');
    burst('star', 6);
    toast(`¡Sube a nivel ${S.level}!`);
  }
}

function hatch() {
  S.stage = 1; S.hatch = 1;
  S.born = Date.now(); S.lastUpdate = Date.now();
  A.flashUntil = performance.now() + 1200;
  A.happyUntil = performance.now() + 3000;
  burst('heart', 8);
  sfx('evolve');
  toast(`¡Ha nacido ${S.name ? S.name + ' (' + speciesName() + ')' : speciesName()}!`, 3500);
}

/* ---------------- Acciones ---------------- */
function canAct(needAwake = true) {
  if (!S || !S.alive) return false;
  if (S.stage === 0) { toast('¡Toca el huevo para ayudarle a nacer!'); return false; }
  if (needAwake && S.sleeping) { toast('Shhh… está durmiendo.'); return false; }
  return true;
}
const happyFor = ms => { A.happyUntil = performance.now() + ms; };
const sadFor = ms => { A.sadUntil = performance.now() + ms; };

function feed(kind) {
  if (!canAct()) return;
  if (kind !== 'candy' && S.hunger >= 95) { toast('¡No tiene hambre!'); sadFor(1200); sfx('no'); return; }
  if (kind === 'berry') { S.hunger += 25; S.happy += 3; addXP(4); }
  if (kind === 'candy') { S.hunger += 6; S.happy += 15; S.health -= 2; addXP(2); }
  if (kind === 'cake')  { S.hunger += 35; S.happy += 20; S.health -= 8; S.hygiene -= 5; addXP(3); }
  S.digest += 1;
  normalize();
  A.eating = { kind, t0: performance.now() };
  happyFor(2200);
  sfx('eat');
  showPanel('actions');
  updateUI();
}

function clean() {
  if (!canAct(false)) return;
  if (S.poops === 0 && S.hygiene > 90) { toast('¡Ya está limpio!'); return; }
  S.poops = 0; S.hygiene = 100; addXP(3);
  burst('bubble', 10); happyFor(1500); sfx('clean');
  toast('¡Todo limpio!');
  updateUI();
}

function medicine() {
  if (!canAct(false)) return;
  if (!S.sick) { toast('No está enfermo… ¡y no le gusta la medicina!'); S.happy = clamp(S.happy - 5); sadFor(1500); sfx('no'); updateUI(); return; }
  S.sick = false; S.health = clamp(S.health + 20);
  burst('star', 5); sfx('level');
  toast('¡Se siente mucho mejor!');
  updateUI();
}

function lights() {
  if (!canAct(false)) return;
  S.sleeping = !S.sleeping;
  if (S.sleeping) toast('Buenas noches…');
  else {
    if (nightAt(Date.now())) S.awakeOverride = true;
    if (S.energy < 40) { S.happy = clamp(S.happy - 5); toast('Se ha despertado con sueño…'); sadFor(1500); }
    else toast('¡Buenos días!');
  }
  sfx('click');
  updateUI();
}

/* --- Minijuego: ¿hacia dónde mirará? --- */
const G = { round: 0, wins: 0, busy: false };
function startPlay() {
  if (!canAct()) return;
  if (S.energy < 15) { toast('Está demasiado cansado para jugar.'); sadFor(1200); return; }
  G.round = 0; G.wins = 0; G.busy = false;
  showPanel('game');
  setGameText();
}
function setGameText() { $('#gameText').textContent = `Ronda ${G.round + 1}/5 · Aciertos: ${G.wins} — ¿Hacia dónde mirará?`; }
function guess(dir) {
  if (G.busy) return;
  G.busy = true;
  const real = Math.random() < 0.5 ? -1 : 1;
  A.facing = real; A.forcedFacingUntil = performance.now() + 900;
  A.targetX = A.x;
  if (real === dir) { G.wins++; happyFor(900); burst('heart', 3); sfx('win'); }
  else { sadFor(900); sfx('no'); }
  G.round++;
  $('#gameText').textContent = real === dir ? '¡Acertaste!' : '¡Fallaste!';
  setTimeout(() => {
    G.busy = false;
    if (G.round >= 5) {
      S.happy += 6 + G.wins * 6; S.energy -= 10; S.hunger -= 5;
      normalize(); addXP(G.wins * 6);
      toast(G.wins >= 3 ? `¡Ganaste ${G.wins}/5! Está encantado.` : `${G.wins}/5… ¡Se lo ha pasado bien igualmente!`);
      if (G.wins >= 3) { happyFor(2000); burst('note', 5); }
      showPanel('actions'); updateUI();
    } else setGameText();
  }, 950);
}

/* --- Minijuego: entrenamiento --- */
const T = { tries: 0, xp: 0, pos: 0, dir: 1, speed: 1.4, running: false, last: 0 };
function startTrain() {
  if (!canAct()) return;
  if (S.energy < 20) { toast('Está demasiado cansado para entrenar.'); sadFor(1200); return; }
  if (S.hunger < 15) { toast('Tiene demasiada hambre para entrenar.'); sadFor(1200); return; }
  Object.assign(T, { tries: 0, xp: 0, pos: 0, dir: 1, speed: 1.2 + S.level * 0.06, running: true, last: performance.now() });
  $('#trainText').textContent = 'Intento 1/3 — ¡Pulsa en el centro!';
  showPanel('train');
}
function trainLoop(now) {
  if (!T.running) return;
  const dt = Math.min(50, now - T.last); T.last = now;
  T.pos += T.dir * T.speed * dt / 10;
  if (T.pos >= 100) { T.pos = 100; T.dir = -1; }
  if (T.pos <= 0) { T.pos = 0; T.dir = 1; }
  $('#trainMark').style.left = T.pos + '%';
}
function trainHit() {
  if (!T.running) return;
  const d = Math.abs(T.pos - 50);
  let gain, msg;
  if (d < 8) { gain = 15; msg = '¡PERFECTO!'; burst('star', 4); sfx('win'); happyFor(700); }
  else if (d < 20) { gain = 8; msg = '¡Bien!'; sfx('level'); }
  else { gain = 2; msg = 'Casi…'; sfx('no'); }
  T.xp += gain; T.tries++;
  T.speed += 0.25;
  if (T.tries >= 3) {
    T.running = false;
    S.energy -= 15; S.hunger -= 8; S.happy += 2;
    normalize(); addXP(T.xp);
    toast(`${msg} Entrenamiento terminado: +${T.xp} EXP`);
    showPanel('actions'); updateUI();
  } else $('#trainText').textContent = `${msg} Intento ${T.tries + 1}/3`;
}

function normalize() {
  for (const k of ['hunger', 'happy', 'energy', 'hygiene', 'health']) S[k] = clamp(S[k]);
}

/* ---------------- Dibujo pixel-art ---------------- */
const cv = document.getElementById('scene');
const mainCtx = cv.getContext('2d');
let g = mainCtx;
function withCtx(c, fn) { const o = g; g = c; fn(); g = o; }

function px(x, y, c, w = 1, h = 1) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); }
function ell(cx, cy, rx, ry, c) {
  cx = Math.round(cx); cy = Math.round(cy); rx = Math.max(0, Math.round(rx)); ry = Math.max(0, Math.round(ry));
  g.fillStyle = c;
  if (ry === 0) { g.fillRect(cx - rx, cy, rx * 2 + 1, 1); return; }
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    g.fillRect(cx - w, cy + y, w * 2 + 1, 1);
  }
}
function oell(cx, cy, rx, ry, c) { ell(cx, cy, rx + 1, ry + 1, OUTLINE); ell(cx, cy, rx, ry, c); }
function tri(ax, ay, bx, by, cx, cy, c) {
  g.fillStyle = c;
  const x0 = Math.floor(Math.min(ax, bx, cx)), x1 = Math.ceil(Math.max(ax, bx, cx));
  const y0 = Math.floor(Math.min(ay, by, cy)), y1 = Math.ceil(Math.max(ay, by, cy));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const X = x + 0.5, Y = y + 0.5;
    const w0 = (bx - X) * (cy - Y) - (by - Y) * (cx - X);
    const w1 = (cx - X) * (ay - Y) - (cy - Y) * (ax - X);
    const w2 = (ax - X) * (by - Y) - (ay - Y) * (bx - X);
    if ((w0 >= 0 && w1 >= 0 && w2 >= 0) || (w0 <= 0 && w1 <= 0 && w2 <= 0)) g.fillRect(x, y, 1, 1);
  }
}
function sprite(rows, x, y, c) {
  g.fillStyle = c;
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === 'X') g.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1); });
}
const SPR = {
  heart: ['.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..'],
  note:  ['..XX', '..X.', '..X.', 'XXX.', 'XX..'],
  star:  ['..X..', '.XXX.', 'XXXXX', '.XXX.', '.X.X.'],
  z:     ['XXX', '..X', '.X.', 'X..', 'XXX'],
  bubble:['.X.', 'X.X', '.X.'],
  skull: ['.XXX.', 'X.X.X', 'XXXXX', '.X.X.'],
};
const PCOL = { heart: '#ff4f7b', note: '#6a3fd1', star: '#ffd23a', z: '#ffffff', bubble: '#ffffff' };

function isNight() { return nightAt(Date.now()); }

function drawBackground(t) {
  const night = isNight();
  const sky = night ? ['#141a3a', '#1d2552', '#283270'] : ['#8fd0ff', '#a9dcff', '#c7eaff'];
  px(0, 0, sky[0], W, 26); px(0, 26, sky[1], W, 26); px(0, 52, sky[2], W, GROUND - 52);
  if (night) {
    for (let i = 0; i < 18; i++) {
      const sx = (i * 37 + 11) % W, sy = (i * 23 + 5) % 50;
      if ((Math.floor(t * 2) + i) % 5) px(sx, sy, '#fff8c8');
    }
    ell(104, 14, 7, 7, '#fff3b0'); ell(107, 12, 6, 6, sky[0]);
  } else {
    ell(108, 14, 8, 8, '#ffe066'); ell(108, 14, 6, 6, '#fff3a0');
    const cx = (t * 3) % (W + 40) - 20;
    ell(cx, 20, 9, 3, '#ffffff'); ell(cx + 6, 17, 6, 3, '#ffffff');
    const cx2 = (t * 2 + 70) % (W + 40) - 20;
    ell(cx2, 34, 7, 2, '#ffffff'); ell(cx2 - 4, 32, 4, 2, '#ffffff');
  }
  // colinas y suelo
  ell(20, GROUND + 4, 34, 14, night ? '#1f4a3a' : '#5db35a');
  ell(100, GROUND + 6, 40, 16, night ? '#1a4033' : '#4fa04c');
  px(0, GROUND, night ? '#2c5e3f' : '#7bc96f', W, H - GROUND);
  px(0, GROUND, night ? '#3a7550' : '#9be08a', W, 1);
  for (let i = 0; i < 16; i++) px((i * 13 + 4) % W, GROUND + 3 + (i * 7) % 12, night ? '#24503a' : '#62b25a', 2, 1);
}

function drawEgg(x, baseY, sp, prog, t, wob) {
  const P = SPECIES[sp];
  const shake = wob > 0 ? Math.round(Math.sin(t * 40) * 1.5) : (prog > 0.7 && Math.sin(t * 3) > 0.8 ? Math.round(Math.sin(t * 30)) : 0);
  const cx = x + shake, cy = baseY - 13;
  oell(cx, cy, 9, 12, '#fffaf0');
  ell(cx - 3, cy - 4, 3, 2, P.egg); ell(cx + 4, cy + 1, 2, 3, P.egg); ell(cx - 2, cy + 6, 3, 2, P.egg);
  px(cx - 5, cy - 8, '#ffffff', 2, 3);
  if (prog > 0.35) { px(cx - 2, cy - 2, OUTLINE); px(cx - 1, cy - 1, OUTLINE); px(cx, cy - 2, OUTLINE); px(cx + 1, cy - 1, OUTLINE); }
  if (prog > 0.7) { px(cx + 2, cy - 2, OUTLINE); px(cx + 3, cy - 3, OUTLINE); px(cx - 3, cy - 1, OUTLINE); px(cx - 4, cy - 2, OUTLINE); px(cx + 4, cy - 2, OUTLINE); }
}

function drawCreature(x, baseY, sp, stage, o) {
  const P = SPECIES[sp];
  const t = o.t, f = o.facing || 0, k = stage;
  const rx = [0, 9, 12, 15][k], ry = Math.round(rx * 0.85);
  const bob = o.mood === 'sleep' ? (Math.sin(t * 2) > 0 ? 1 : 0) : (o.mood === 'sick' ? 0 : (Math.sin(t * 6) > 0 ? -1 : 0));
  const cy = baseY - ry - 3 + bob;
  const side = f === 0 ? 1 : -f; // lado de la cola

  // --- detrás del cuerpo ---
  if (sp === 'fuego') {
    const tx = x + side * (rx + 1), ty = cy + Math.round(ry * 0.3);
    oell(tx, ty, 2 + Math.floor(k / 2), 2, P.color);
    const fl = Math.sin(t * 18) > 0 ? 1 : 0;
    const fx = tx + side * (2 + k), fy = ty - 3 - k;
    ell(fx, fy - fl, 2 + k, 3 + k, '#ff5a1f');
    ell(fx, fy + 1 - fl, 1 + k, 2 + k, '#ffb030');
    ell(fx, fy + 2, k, 1 + Math.floor(k / 2), '#fff07a');
  } else if (sp === 'agua') {
    const tx = x + side * (rx - 1), ty = cy + Math.round(ry * 0.4);
    const sw = Math.sin(t * 5) > 0 ? 1 : 0;
    tri(tx, ty - 2, tx, ty + 3, tx + side * (6 + k * 2), ty - 4 - k - sw, OUTLINE);
    tri(tx, ty - 1, tx, ty + 2, tx + side * (5 + k * 2), ty - 3 - k - sw, P.light);
    if (k === 3) { tri(x - rx + 2, cy - 2, x - rx + 2, cy + 4, x - rx - 6, cy - 6, P.dark); tri(x + rx - 2, cy - 2, x + rx - 2, cy + 4, x + rx + 6, cy - 6, P.dark); }
  } else if (sp === 'planta' && k >= 2) {
    const sw = Math.sin(t * 2) > 0 ? 1 : 0;
    oell(x - rx + 1, cy - ry + 4 - sw, 5 + k, 3, P.dark);
    oell(x + rx - 1, cy - ry + 4 + sw, 5 + k, 3, P.dark);
  }

  // --- pies ---
  oell(x - Math.round(rx * 0.5), baseY - 2, 2 + Math.floor(k / 2), 1, P.dark);
  oell(x + Math.round(rx * 0.5), baseY - 2, 2 + Math.floor(k / 2), 1, P.dark);

  // --- cuerpo ---
  oell(x, cy, rx, ry, P.color);
  ell(x + f, cy + Math.round(ry * 0.4), Math.round(rx * 0.55), Math.round(ry * 0.42), P.light);
  ell(x - Math.round(rx * 0.45), cy - Math.round(ry * 0.55), 2, 1, '#ffffff88');

  // brazos
  if (k >= 2) {
    const ay = cy + 2 + (o.mood === 'happy' && Math.sin(t * 12) > 0 ? -3 : 0);
    oell(x - rx, ay, 2, 2 + (k - 2), P.color);
    oell(x + rx, ay, 2, 2 + (k - 2), P.color);
  }

  // --- cabeza / adornos ---
  const top = cy - ry;
  if (sp === 'fuego') {
    if (k === 1) { ell(x, top - 1, 2, 2, '#ff5a1f'); ell(x, top, 1, 1, '#ffb030'); }
    else {
      const hh = 4 + k * 2;
      tri(x - rx * 0.6 - 1, top + 4, x - rx * 0.15 + 1, top + 1, x - rx * 0.6, top - hh - 1, OUTLINE);
      tri(x + rx * 0.6 + 1, top + 4, x + rx * 0.15 - 1, top + 1, x + rx * 0.6, top - hh - 1, OUTLINE);
      tri(x - rx * 0.6, top + 4, x - rx * 0.2, top + 2, x - rx * 0.6, top - hh, '#ffe0b0');
      tri(x + rx * 0.6, top + 4, x + rx * 0.2, top + 2, x + rx * 0.6, top - hh, '#ffe0b0');
      if (k === 3) { ell(x, top - 1, 3, 3, '#ff5a1f'); ell(x, top, 2, 2, '#ffb030'); }
    }
  } else if (sp === 'agua') {
    const fh = 3 + k * 3;
    tri(x - 4 - k, top + 3, x + 3 + k, top + 3, x - side * 3, top - fh - 1, OUTLINE);
    tri(x - 3 - k, top + 3, x + 2 + k, top + 3, x - side * 3, top - fh, P.light);
    if (k >= 2) for (let i = -1; i <= 1; i++) px(x + i * 4, cy + ry - 4, P.dark, 2, 1);
  } else if (sp === 'planta') {
    const sh = 2 + k;
    px(x, top - sh, '#3e7f2a', 1, sh + 1);
    const sw = Math.sin(t * 3) > 0 ? 1 : 0;
    oell(x - 3 - k, top - sh + sw, 2 + k, 1 + Math.floor(k / 2), '#7fd65a');
    oell(x + 3 + k, top - sh - sw, 2 + k, 1 + Math.floor(k / 2), '#7fd65a');
    if (k === 3) {
      const fy = top - sh - 4;
      for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) oell(x + dx, fy + dy, 2, 2, '#ff6fa8');
      ell(x, fy, 2, 2, '#ffe14d');
    }
    if (k >= 2) { px(x - rx * 0.5, cy - 2, P.dark, 2, 2); px(x + rx * 0.4, cy + 3, P.dark, 2, 2); }
  }

  // --- cara ---
  const ex = Math.round(rx * 0.42), ey = Math.round(cy - ry * 0.18), fo = f;
  const L = x - ex + fo, R = x + ex + fo;
  const mood = o.mood;
  const blink = mood === 'normal' && (t % 4) < 0.12;
  for (const exx of [L, R]) {
    if (mood === 'sleep' || blink) px(exx - 1, ey + 1, OUTLINE, 3, 1);
    else if (mood === 'happy') { px(exx - 1, ey + 1, OUTLINE); px(exx, ey, OUTLINE); px(exx + 1, ey + 1, OUTLINE); }
    else if (mood === 'sick') { px(exx - 1, ey - 1, OUTLINE); px(exx + 1, ey - 1, OUTLINE); px(exx, ey, OUTLINE); px(exx - 1, ey + 1, OUTLINE); px(exx + 1, ey + 1, OUTLINE); }
    else {
      px(exx - 1, ey - 1, OUTLINE, 2, 3 + (k >= 2 ? 1 : 0));
      px(exx - 1, ey - 1, '#ffffff');
      if (mood === 'sad') { px(exx - 2, ey - 3, OUTLINE, 1, 1); px(exx - 1, ey - 3, OUTLINE, 1, 1); px(exx + (exx < x ? 0 : -1), ey - 4, OUTLINE); }
    }
  }
  // mejillas
  px(L - 3, ey + 2, '#ff8fa8', 2, 1); px(R + 2, ey + 2, '#ff8fa8', 2, 1);
  // boca
  const mx = x + fo, my = ey + 3 + (k >= 2 ? 1 : 0);
  if (o.eating) {
    if (Math.sin(t * 20) > 0) px(mx - 1, my, '#8a1f2b', 3, 2); else px(mx - 1, my + 1, OUTLINE, 3, 1);
  } else if (mood === 'happy') { px(mx - 1, my, '#8a1f2b', 3, 2); px(mx, my + 1, '#ff6f7f'); }
  else if (mood === 'sad' || mood === 'sick') { px(mx - 1, my + 1, OUTLINE); px(mx, my, OUTLINE); px(mx + 1, my + 1, OUTLINE); }
  else if (mood === 'sleep') px(mx, my, OUTLINE, 2, 1);
  else { px(mx - 1, my, OUTLINE); px(mx, my + 1, OUTLINE); px(mx + 1, my, OUTLINE); }

  if (mood === 'sick') { ell(x + rx + 4, top - 4, 4, 3, '#b48cff'); sprite(SPR.skull, x + rx + 2, top - 6, OUTLINE); }

  return { headX: x, headY: top, mouthX: mx + (f || 1) * (rx - 2), mouthY: my };
}

function drawFood(kind, x, y, scale) {
  if (scale <= 0) return;
  const r = Math.max(1, Math.round(3 * scale));
  if (kind === 'berry') { oell(x, y, r, r, '#4b55d6'); px(x - 1, y - r - 1, '#3fa34d', 3, 1); px(x - 1, y - 1, '#9aa5ff'); }
  else if (kind === 'candy') { oell(x, y, r, r, '#ff7ac0'); tri(x - r, y, x - r - 3, y - 2, x - r - 3, y + 2, '#ffd23a'); tri(x + r, y, x + r + 3, y - 2, x + r + 3, y + 2, '#ffd23a'); }
  else { px(x - r - 1, y - r, OUTLINE, r * 2 + 3, r * 2 + 2); px(x - r, y - r + 1, '#fff3d6', r * 2 + 1, r * 2); px(x - r, y - r + 1, '#ff7ac0', r * 2 + 1, 2); px(x, y - r - 2, '#ff3b4f', 1, 2); }
}

function drawPoops(n, t) {
  const slots = [[112, GROUND - 1], [100, GROUND + 6], [120, GROUND + 8], [88, GROUND + 9]];
  for (let i = 0; i < n; i++) {
    const [x, y] = slots[i];
    oell(x, y, 4, 2, '#8a5a2b'); ell(x, y - 3, 3, 2, '#9c6a35'); ell(x, y - 5, 1, 1, '#9c6a35');
    if (Math.sin(t * 4 + i) > 0) { px(x - 4, y - 9, '#7a6a4a'); px(x - 3, y - 10, '#7a6a4a'); px(x + 3, y - 9, '#7a6a4a'); px(x + 4, y - 10, '#7a6a4a'); }
  }
}

function burst(type, n) {
  for (let i = 0; i < n; i++) A.particles.push({
    type, x: A.x + (Math.random() * 24 - 12), y: GROUND - 20 - Math.random() * 10,
    vx: Math.random() * 16 - 8, vy: -14 - Math.random() * 14, life: 1.2 + Math.random() * 0.6,
  });
}

function currentMood(now) {
  if (S.sleeping) return 'sleep';
  if (now < A.happyUntil) return 'happy';
  if (now < A.sadUntil) return 'sad';
  if (S.sick) return 'sick';
  if (S.hunger < 25 || S.happy < 25 || S.health < 30) return 'sad';
  return 'normal';
}

/* ---------------- Bucle de render ---------------- */
let lastFrame = performance.now(), zTimer = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  const t = now / 1000;
  trainLoop(now);
  drawBackground(t);
  if (S) {
    if (S.stage === 0) {
      A.wobble = Math.max(0, A.wobble - dt);
      drawEgg(64, GROUND + 2, S.species, S.hatch, t, A.wobble);
    } else {
      // movimiento
      const active = !S.sleeping && S.alive && panel === 'actions' && !A.eating && S.health > 15;
      if (active && now > A.nextWander) { A.targetX = 26 + Math.random() * 60; A.nextWander = now + 2500 + Math.random() * 4000; }
      if (!active && panel !== 'actions') A.targetX = 54;
      const dx = A.targetX - A.x;
      if (Math.abs(dx) > 0.5 && !S.sleeping) {
        A.x += Math.sign(dx) * Math.min(Math.abs(dx), 14 * dt);
        if (now > A.forcedFacingUntil) A.facing = Math.sign(dx);
      } else if (now > A.forcedFacingUntil) A.facing = 0;

      let flash = now < A.flashUntil && Math.floor(now / 120) % 2 === 0;
      const info = drawCreature(Math.round(A.x), GROUND + 2, S.species, S.stage, {
        t, facing: A.facing, mood: currentMood(now), eating: !!A.eating,
      });
      if (flash) { g.globalAlpha = 0.85; ell(A.x, GROUND - 12, 20, 18, '#ffffff'); g.globalAlpha = 1; }
      if (A.eating) {
        const p = (now - A.eating.t0) / 1600;
        if (p >= 1) A.eating = null;
        else drawFood(A.eating.kind, info.mouthX + (A.facing || 1) * 4, info.mouthY + 1, 1 - p);
      }
      if (S.sleeping) {
        zTimer -= dt;
        if (zTimer <= 0) { zTimer = 1.4; A.particles.push({ type: 'z', x: A.x + 10, y: GROUND - 26, vx: 5, vy: -8, life: 2 }); }
      }
    }
    drawPoops(S.poops, t);
  }
  // partículas
  for (const p of A.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 6 * dt;
    if (p.life > 0) sprite(SPR[p.type], p.x, p.y, PCOL[p.type]);
  }
  A.particles = A.particles.filter(p => p.life > 0);
  if (S && S.sleeping) { g.fillStyle = 'rgba(5,5,30,0.55)'; g.fillRect(0, 0, W, H); for (const p of A.particles) if (p.type === 'z') sprite(SPR.z, p.x, p.y, '#ffffff'); }
  requestAnimationFrame(frame);
}

/* ---------------- Sonido ---------------- */
let audio = null;
function tone(freq, dur, when = 0, type = 'square', vol = 0.06) {
  if (!soundOn) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), gn = audio.createGain();
    o.type = type; o.frequency.value = freq;
    const t0 = audio.currentTime + when;
    gn.gain.setValueAtTime(vol, t0); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(gn); gn.connect(audio.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  } catch (e) { /* sin audio */ }
}
function sfx(n) {
  const seq = {
    click: [[660, .06]], eat: [[400, .08], [500, .08, .1], [400, .08, .2]],
    win: [[660, .08], [880, .12, .09]], no: [[220, .15], [180, .18, .12]],
    level: [[523, .08], [659, .08, .08], [784, .14, .16]], clean: [[900, .05], [1200, .05, .06], [1500, .05, .12]],
    evolve: [[392, .1], [523, .1, .1], [659, .1, .2], [784, .1, .3], [1047, .3, .4]], tap: [[300, .05]],
  }[n] || [];
  for (const [f, d, w] of seq) tone(f, d, w || 0);
}

/* ---------------- UI ---------------- */
const $ = s => document.querySelector(s);
const STATS = [
  ['hunger', '🍖 Hambre'], ['happy', '😊 Felicidad'], ['energy', '⚡ Energía'],
  ['hygiene', '🛁 Higiene'], ['health', '❤️ Salud'],
];
function buildStats() {
  $('#stats').innerHTML = STATS.map(([k, l]) =>
    `<div class="stat"><span class="lbl">${l}</span><div class="bar"><div id="bar-${k}"></div></div></div>`).join('');
}
function barColor(v) { return v > 60 ? '#5ee07a' : v > 30 ? '#ffcc33' : '#ff5a5a'; }
function fmtAge() {
  const m = Math.floor((Date.now() - S.born) / 60000);
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m % 60}min` : `${m}min`;
}
function updateUI() {
  if (!S) return;
  $('#petName').textContent = S.stage === 0 ? 'Huevo misterioso' : displayName();
  $('#petInfo').textContent = S.stage === 0
    ? `Tipo ${SPECIES[S.species].type} · ¡tócalo para que nazca!`
    : `${S.name ? speciesName() + ' · ' : ''}Tipo ${SPECIES[S.species].type} · Edad ${fmtAge()}${S.sick ? ' · 🤒' : ''}`;
  $('#lvl').textContent = `Nv. ${S.level}`;
  $('#xpFill').style.width = (S.stage === 0 ? S.hatch * 100 : (S.xp / xpNeeded(S.level)) * 100) + '%';
  for (const [k] of STATS) { const el = $('#bar-' + k); el.style.width = S[k] + '%'; el.style.background = barColor(S[k]); }
  $('#lightIcon').textContent = S.sleeping ? '☀️' : '🌙';
  $('#lightLbl').textContent = S.sleeping ? 'Despertar' : 'Dormir';
  document.querySelectorAll('#p-actions .act').forEach(b => {
    b.disabled = S.stage === 0 || (S.sleeping && !['lights', 'clean', 'medicine'].includes(b.dataset.act));
  });
}
function showPanel(name) {
  panel = name;
  for (const p of ['actions', 'food', 'game', 'train']) $('#p-' + p).classList.toggle('hidden', p !== name);
}
let toastTimer = 0;
function toast(msg, ms = 2200) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}
function showGameOver() {
  T.running = false; showPanel('actions');
  $('#goText').textContent = `${displayName()} se ha debilitado y ha vuelto a la naturaleza tras ${fmtAge()} juntos, llegando al nivel ${S.level}. ¡Seguro que te recuerda con cariño!`;
  $('#gameOver').classList.remove('hidden');
}

/* --- Pantalla inicial --- */
let chosen = null;
function buildStart() {
  const wrap = $('#eggChoices'); wrap.innerHTML = '';
  for (const sp of Object.keys(SPECIES)) {
    const b = document.createElement('button');
    b.className = 'egg-opt';
    const c = document.createElement('canvas'); c.width = 32; c.height = 32;
    withCtx(c.getContext('2d'), () => drawEgg(16, 30, sp, 0, 0, 0));
    b.appendChild(c);
    b.appendChild(document.createTextNode(SPECIES[sp].type));
    b.onclick = () => {
      chosen = sp;
      wrap.querySelectorAll('.egg-opt').forEach(e => e.classList.remove('sel'));
      b.classList.add('sel'); $('#btnStart').disabled = false; sfx('click');
    };
    wrap.appendChild(b);
  }
}
function startGame() {
  if (!chosen) return;
  S = newState(chosen, $('#nameInput').value.trim());
  Object.assign(A, { x: 64, targetX: 64, particles: [] });
  save();
  $('#startScreen').classList.add('hidden');
  showPanel('actions');
  updateUI();
  toast('¡Toca el huevo para ayudarle a nacer!', 3000);
}

/* --- Eventos --- */
function bind() {
  $('#p-actions').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    sfx('click');
    ({
      food: () => { if (canAct()) showPanel('food'); },
      play: startPlay, train: startTrain, clean, medicine, lights,
    })[b.dataset.act]();
  });
  $('#p-food').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.back !== undefined) { sfx('click'); showPanel('actions'); return; }
    feed(b.dataset.food);
  });
  $('#p-game').addEventListener('click', e => { const b = e.target.closest('[data-dir]'); if (b) guess(+b.dataset.dir); });
  $('#trainHit').addEventListener('click', trainHit);

  cv.addEventListener('pointerdown', e => {
    if (!S || !S.alive) return;
    if (S.stage === 0) {
      S.hatch = Math.min(1, S.hatch + 0.07); A.wobble = 0.3; sfx('tap');
      if (S.hatch >= 1) hatch();
      save(); updateUI();
    } else if (!S.sleeping && panel === 'actions') {
      // caricia
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * W;
      if (Math.abs(x - A.x) < 18) {
        A.petCount = (A.petCount || 0) + 1;
        if (A.petCount % 3 === 0) { S.happy = clamp(S.happy + 2); updateUI(); }
        happyFor(900); burst('heart', 1); tone(880, .05);
      }
    }
  });

  $('#btnStart').onclick = startGame;
  $('#btnRestart').onclick = () => {
    localStorage.removeItem(SAVE_KEY); S = null; chosen = null;
    $('#gameOver').classList.add('hidden'); $('#nameInput').value = '';
    $('#btnStart').disabled = true; buildStart(); $('#startScreen').classList.remove('hidden');
  };
  $('#btnSound').onclick = () => {
    soundOn = !soundOn; localStorage.setItem('pixipet-sound', soundOn ? 'on' : 'off');
    $('#btnSound').textContent = soundOn ? '🔊' : '🔇'; sfx('click');
  };
  $('#btnMenu').onclick = () => {
    $('#menuInfo').innerHTML = S && S.stage > 0
      ? `<b>${displayName()}</b> (${speciesName()})<br>Tipo ${SPECIES[S.species].type} · Nivel ${S.level}<br>Edad: ${fmtAge()}<br>` +
        (S.stage < 3 ? `Próxima evolución en nivel ${EVOLVE_LEVEL[S.stage + 1]}` : '¡Evolución final alcanzada!')
      : 'Aún no ha nacido.';
    $('#menu').classList.remove('hidden');
  };
  $('#btnCloseMenu').onclick = () => $('#menu').classList.add('hidden');
  $('#btnHelp').onclick = () => $('#help').classList.remove('hidden');
  $('#btnCloseHelp').onclick = () => $('#help').classList.add('hidden');
  $('#btnReset').onclick = () => {
    if (!confirm('¿Seguro que quieres empezar de cero? Perderás a tu criatura.')) return;
    $('#menu').classList.add('hidden');
    $('#btnRestart').onclick();
  };

  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else tick(); });
  window.addEventListener('pagehide', save);
}

/* ---------------- Inicio ---------------- */
function init() {
  buildStats();
  bind();
  $('#btnSound').textContent = soundOn ? '🔊' : '🔇';
  S = load();
  if (S) {
    $('#startScreen').classList.add('hidden');
    tick();
    updateUI();
    if (!S.alive) showGameOver();
  } else buildStart();
  setInterval(tick, 1000);
  requestAnimationFrame(frame);
}
init();
