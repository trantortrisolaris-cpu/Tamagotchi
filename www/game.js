'use strict';
/* =========================================================
   Huellitas — mascota virtual de perros
   (el catálogo de razas y su dibujo están en dogs.js)
   ========================================================= */

const SAVE_KEY = 'huellitas-save-v1';
const W = 320, H = 240, GROUND = 204;
const MAX_OFFLINE_MIN = 48 * 60;
const GROW_LEVEL = { 2: 5, 3: 12, 4: 25 };
const STEP_GOAL = 3000;

/* ---------------- Estado ---------------- */
let S = null;
const A = {
  x: 160, targetX: 160, facing: 0, nextWander: 0, moving: false,
  happyUntil: 0, sadUntil: 0, eating: null, flashUntil: 0,
  wobble: 0, particles: [], forcedFacingUntil: 0, petCount: 0,
  walkUntil: 0, scroll: 0,
};
let panel = 'actions';
let soundOn = localStorage.getItem('huellitas-sound') !== 'off';

function newState(species, name) {
  const now = Date.now();
  return {
    v: 1, species, name: name || '', stage: 0, hatch: 0,
    born: now, lastUpdate: now,
    hunger: 80, happy: 80, energy: 90, hygiene: 100, health: 100, fitness: 70,
    level: 1, xp: 0, poops: 0, digest: 0,
    sleeping: false, sick: false, alive: true, awakeOverride: false,
    stepsToday: 0, stepsDay: todayKey(), stepsTotal: 0, goalDone: false,
  };
}
function todayKey() { return new Date().toDateString(); }
function save() { if (S) localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (d && d.v === 1 && BREEDS[d.species]) return Object.assign(newState(d.species), d);
  } catch (e) { /* nada */ }
  return null;
}
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const stageName = () => breedStageName(S.species, S.stage);
const displayName = () => S.name || stageName();

/* ---------------- Simulación ---------------- */
function nightAt(ts) { const h = new Date(ts).getHours(); return h < 7 || h >= 22; }

function stepSim(m, ts) {
  if (!S.alive || S.stage === 0) return;
  const night = nightAt(ts);
  const old = S.stage === 4;
  // de noche se duerme solo; por la mañana se despierta si ha descansado
  if (night && !S.sleeping && S.energy < 85 && !S.awakeOverride) S.sleeping = true;
  if (!night) S.awakeOverride = false;
  if (S.sleeping) {
    S.hunger -= 0.07 * m; S.happy -= 0.04 * m; S.hygiene -= 0.05 * m; S.fitness -= 0.01 * m;
    S.energy += (old ? 0.7 : 0.9) * m;
    if (S.energy >= 100) { S.energy = 100; if (!night) S.sleeping = false; }
  } else {
    S.hunger -= 0.18 * m; S.happy -= 0.15 * m;
    S.energy -= (old ? 0.17 : 0.14) * m;
    S.hygiene -= (0.14 + 0.2 * S.poops) * m;
    S.fitness -= (old ? 0.045 : 0.035) * m;
    S.xp += 0.12 * m;
    if (S.energy <= 0) { S.energy = 0; S.sleeping = true; }
  }
  if (S.poops >= 2) S.happy -= 0.1 * m;
  if (S.fitness < 20) S.happy -= 0.05 * m;

  if (S.digest > 0 && !S.sleeping && Math.random() < m / 45) { S.digest--; S.poops = Math.min(4, S.poops + 1); }
  if (!S.sick && (S.poops >= 3 || S.hygiene < 20 || S.hunger < 10 || S.fitness < 8) && Math.random() < m / 90) S.sick = true;

  normalize();

  let dh = 0;
  if (S.hunger <= 0) dh -= 0.12;
  if (S.happy <= 0) dh -= 0.05;
  if (S.hygiene <= 0) dh -= 0.05;
  if (S.sick) dh -= 0.06;
  if (dh === 0 && S.hunger > 40 && S.happy > 40 && S.hygiene > 30 && S.fitness >= 20) dh = S.fitness > 70 ? 0.4 : 0.3;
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
  const mins = (now - S.lastUpdate) / 60000;
  S.lastUpdate = now;
  if (S.stepsDay !== todayKey()) { S.stepsDay = todayKey(); S.stepsToday = 0; S.goalDone = false; }
  if (mins <= 0) return;
  const offline = mins > 5;
  const before = offline ? { poops: S.poops, sick: S.sick } : null;
  simulate(Math.min(mins, MAX_OFFLINE_MIN), now);
  if (S.stage === 0) { S.hatch += mins * 60 / 90; if (S.hatch >= 1) hatch(); }
  if (offline && S.alive && S.stage > 0) {
    const notes = [];
    if (S.poops > before.poops) notes.push('ha hecho caquita');
    if (S.sick && !before.sick) notes.push('se ha puesto malito');
    if (S.hunger < 30) notes.push('tiene hambre');
    if (S.happy < 30) notes.push('se siente solo');
    if (S.fitness < 30) notes.push('necesita un paseo');
    toast(`Mientras no estabas, ${displayName()} ${notes.length ? notes.join(', ') : 'te ha echado de menos'}.`, 4000);
  }
  if (!S.alive) showGameOver();
  save();
  updateUI();
}

/* ---------------- Nivel y crecimiento ---------------- */
const xpNeeded = lvl => 40 + lvl * 25;
function addXP(n) { S.xp += n; checkLevel(false); }
function checkLevel(silent) {
  if (!S || S.stage === 0) return;
  let up = false;
  while (S.xp >= xpNeeded(S.level)) { S.xp -= xpNeeded(S.level); S.level++; up = true; }
  if (!up) return;
  const target = S.level >= GROW_LEVEL[4] ? 4 : S.level >= GROW_LEVEL[3] ? 3 : S.level >= GROW_LEVEL[2] ? 2 : 1;
  if (target > S.stage) {
    S.stage = target;
    A.flashUntil = performance.now() + 2000;
    sfx('evolve'); burst('star', 12);
    const word = STAGE_WORDS[S.stage];
    toast(target === 4
      ? `${S.name || 'Tu perro'} ya es un abuelito. ¡Toda una vida de cuidados!`
      : `¡${S.name || 'Tu perro'} ha crecido! Ahora es ${word}.`, 4000);
  } else if (!silent) {
    sfx('level'); burst('star', 6);
    toast(`¡Sube a nivel ${S.level}!`);
  }
}

function hatch() {
  S.stage = 1; S.hatch = 1;
  S.born = Date.now(); S.lastUpdate = Date.now();
  A.flashUntil = performance.now() + 900;
  A.happyUntil = performance.now() + 3000;
  burst('heart', 8); sfx('evolve');
  toast(`¡${S.name || stageName()} se ha despertado! Cuídalo bien.`, 3500);
}

/* ---------------- Acciones ---------------- */
function canAct(needAwake = true) {
  if (!S || !S.alive) return false;
  if (S.stage === 0) { toast('¡Toca la cesta para despertarlo!'); return false; }
  if (needAwake && S.sleeping) { toast('Shhh… está durmiendo.'); return false; }
  return true;
}
const happyFor = ms => { A.happyUntil = performance.now() + ms; };
const sadFor = ms => { A.sadUntil = performance.now() + ms; };

function feed(kind) {
  if (!canAct()) return;
  if (kind !== 'treat' && S.hunger >= 95) { toast('¡No tiene hambre!'); sadFor(1200); sfx('no'); return; }
  if (kind === 'main')  { S.hunger += 25; S.happy += 3; addXP(4); }
  if (kind === 'treat') { S.hunger += 6; S.happy += 15; S.health -= 2; S.fitness -= 1; addXP(2); }
  if (kind === 'cake')  { S.hunger += 35; S.happy += 20; S.health -= 8; S.hygiene -= 5; S.fitness -= 4; addXP(3); }
  S.digest += 1;
  normalize();
  A.eating = { kind, t0: performance.now() };
  A.targetX = A.x;
  happyFor(2200); sfx('eat');
  showPanel('actions'); updateUI();
}

function clean() {
  if (!canAct(false)) return;
  if (S.poops === 0 && S.hygiene > 90) { toast('¡Ya está limpio!'); return; }
  S.poops = 0; S.hygiene = 100; addXP(3);
  burst('bubble', 14); happyFor(1500); sfx('clean');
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
  if (S.sleeping) { toast('Buenas noches…'); if (panel === 'walk') endWalk(); }
  else {
    if (nightAt(Date.now())) S.awakeOverride = true;
    if (S.energy < 40) { S.happy = clamp(S.happy - 5); toast('Se ha despertado con sueño…'); sadFor(1500); }
    else toast('¡Buenos días!');
  }
  sfx('click'); updateUI();
}

/* --- Minijuego: ¿hacia dónde mirará? --- */
const G = { round: 0, wins: 0, busy: false };
function startPlay() {
  if (!canAct()) return;
  if (S.energy < 15) { toast('Está demasiado cansado para jugar.'); sadFor(1200); return; }
  G.round = 0; G.wins = 0; G.busy = false;
  showPanel('game'); setGameText();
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
      S.happy += 6 + G.wins * 6; S.energy -= 10; S.hunger -= 5; S.fitness += 2;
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
  Object.assign(T, { tries: 0, xp: 0, pos: 0, dir: 1, speed: 1.2 + S.level * 0.05, running: true, last: performance.now() });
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
  T.xp += gain; T.tries++; T.speed += 0.25;
  if (T.tries >= 3) {
    T.running = false;
    S.energy -= 15; S.hunger -= 8; S.happy += 2; S.fitness += 5;
    normalize(); addXP(T.xp);
    toast(`${msg} Entrenamiento terminado: +${T.xp} EXP`);
    showPanel('actions'); updateUI();
  } else $('#trainText').textContent = `${msg} Intento ${T.tries + 1}/3`;
}

/* ---------------- Podómetro (acelerómetro) ---------------- */
const STEP = { avg: 9.8, last: 0, above: false, sensor: false, walkSteps: 0, wakeLock: null, permAsked: false };

function onMotion(e) {
  const a = e.accelerationIncludingGravity;
  if (!a || a.x == null) return;
  STEP.sensor = true;
  const m = Math.hypot(a.x, a.y, a.z);
  STEP.avg = STEP.avg * 0.97 + m * 0.03;
  const d = m - STEP.avg;
  const now = performance.now();
  if (!STEP.above && d > 1.4 && now - STEP.last > 300) { STEP.above = true; STEP.last = now; onStep(); }
  else if (STEP.above && d < 0.2) STEP.above = false;
}

function onStep() {
  if (!S || !S.alive || S.stage === 0 || S.sleeping) return;
  if (S.stepsDay !== todayKey()) { S.stepsDay = todayKey(); S.stepsToday = 0; S.goalDone = false; }
  S.stepsToday++; S.stepsTotal++; STEP.walkSteps++;
  S.fitness = clamp(S.fitness + 0.06);
  S.hunger = clamp(S.hunger - 0.01);
  S.energy = clamp(S.energy - 0.006);
  S.happy = clamp(S.happy + 0.01);
  S.xp += 0.05;
  A.walkUntil = performance.now() + 1300;
  if (S.stepsToday % 50 === 0) { checkLevel(false); save(); }
  if (S.stepsToday % 500 === 0) { burst('heart', 3); toast(`¡${S.stepsToday} pasos hoy!`); }
  if (!S.goalDone && S.stepsToday >= STEP_GOAL) {
    S.goalDone = true; addXP(40); S.happy = clamp(S.happy + 20);
    burst('star', 10); sfx('evolve');
    toast(`¡Objetivo diario de ${STEP_GOAL} pasos cumplido! +40 EXP`, 3500);
  }
  if (panel === 'walk') updateWalkUI();
}

async function enableMotion() {
  // iOS exige permiso explícito; Android no
  if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function' && !STEP.permAsked) {
    STEP.permAsked = true;
    try { await DeviceMotionEvent.requestPermission(); } catch (e) { /* denegado */ }
  }
}

async function startWalk() {
  if (!canAct()) return;
  if (S.energy < 10) { toast('Está demasiado cansado para pasear.'); sadFor(1200); return; }
  await enableMotion();
  STEP.walkSteps = 0;
  showPanel('walk');
  updateWalkUI();
  try { if (navigator.wakeLock) STEP.wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { /* sin wake lock */ }
  setTimeout(() => {
    if (panel === 'walk' && !STEP.sensor) $('#walkText').textContent = 'No se detecta sensor de movimiento en este dispositivo.';
  }, 2500);
}
function endWalk() {
  if (STEP.wakeLock) { STEP.wakeLock.release().catch(() => {}); STEP.wakeLock = null; }
  const n = STEP.walkSteps;
  if (n > 0) { happyFor(1500); toast(`Paseo terminado: ${n} pasos. ¡Qué bien le ha sentado!`); }
  showPanel('actions'); updateUI();
}
function updateWalkUI() {
  $('#walkSteps').textContent = STEP.walkSteps;
  $('#todaySteps').textContent = S.stepsToday;
  $('#goalFill').style.width = Math.min(100, S.stepsToday / STEP_GOAL * 100) + '%';
  $('#walkText').textContent = performance.now() < A.walkUntil
    ? `¡${displayName()} camina contigo!`
    : 'Lleva el móvil contigo y camina…';
}

function normalize() {
  for (const k of ['hunger', 'happy', 'energy', 'hygiene', 'health', 'fitness']) S[k] = clamp(S[k]);
}

/* =========================================================
   Escena
   ========================================================= */
const cv = document.getElementById('scene');
g = cv.getContext('2d');
let scale = 1;

/* ---------- Fondo ---------- */
function isNight() { return nightAt(Date.now()); }
let bgCache = null, bgNight = null;
// pseudoaleatorio determinista para las texturas pintadas
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

function paintedBlob(x, y, r, base, dark, light, rnd) {
  E(x, y, r, r * 0.9, base, 0, INK, 1.6);
  g.save(); g.beginPath(); g.ellipse(x, y, r, r * 0.9, 0, 0, TAU); g.clip();
  E(x + r * 0.4, y + r * 0.5, r * 1.05, r * 0.85, dark);
  for (let i = 0; i < 7; i++) E(x - r * 0.3 + (rnd() - 0.5) * r * 0.9, y - r * 0.3 + (rnd() - 0.5) * r * 0.7, r * 0.16, r * 0.11, light, rnd() * 3);
  g.restore();
}

function buildBackground(night) {
  const c = document.createElement('canvas');
  c.width = cv.width; c.height = cv.height;
  const cx = c.getContext('2d'); cx.setTransform(scale, 0, 0, scale, 0, 0);
  const rnd = rng(7);
  withCtx(cx, () => {
    // cielo
    g.fillStyle = night ? linear(0, 0, 0, H, [[0, '#0d1633'], [0.55, '#28356a'], [1, '#56507e']])
                        : linear(0, 0, 0, H, [[0, '#7fb6dd'], [0.5, '#cfe5ea'], [0.8, '#fbe3bd'], [1, '#f6d29a']]);
    g.fillRect(0, 0, W, H);
    // sol / luna con halo
    const halo = g.createRadialGradient(258, 42, 4, 258, 42, 70);
    halo.addColorStop(0, night ? 'rgba(255,245,210,0.45)' : 'rgba(255,240,190,0.85)'); halo.addColorStop(1, 'rgba(255,240,190,0)');
    g.fillStyle = halo; g.fillRect(0, 0, W, H);
    E(258, 42, night ? 15 : 18, night ? 15 : 18, night ? '#fff6d8' : '#fff1c2');
    if (night) { E(253, 38, 3, 3, 'rgba(210,195,150,0.6)'); E(264, 48, 2.5, 2.5, 'rgba(210,195,150,0.6)'); }
    // colinas lejanas (perspectiva atmosférica)
    g.fillStyle = night ? '#2c3a62' : '#a9c7c6';
    path(() => { g.moveTo(0, 150); g.bezierCurveTo(50, 112, 110, 118, 160, 140); g.bezierCurveTo(210, 112, 270, 110, 320, 132); g.lineTo(320, 200); g.lineTo(0, 200); });
    g.fillStyle = night ? '#2a4a50' : '#8dbb8a';
    path(() => { g.moveTo(0, 168); g.bezierCurveTo(70, 140, 150, 150, 210, 165); g.bezierCurveTo(260, 150, 300, 148, 320, 156); g.lineTo(320, 200); g.lineTo(0, 200); });
    // casita de campo
    const wall = night ? '#7c7690' : '#f4e2bf', roof = night ? '#6a3440' : '#b5452f';
    path(() => { g.rect(236, 128, 62, 48); }, wall, INK, 1.6);
    path(() => { g.moveTo(228, 132); g.lineTo(267, 98); g.lineTo(306, 132); g.closePath(); }, roof, INK, 1.8);
    for (let i = 0; i < 4; i++) line(236 + i * 6, 126 - i * 5, 298 - i * 6, 126 - i * 5, 'rgba(0,0,0,0.15)', 1);
    path(() => { g.rect(282, 104, 8, 16); }, night ? '#5a4a52' : '#a0674a', INK, 1.3);
    for (const wx of [244, 278]) {
      path(() => { g.rect(wx, 140, 13, 13); }, night ? '#ffd56a' : '#bfe3f2', INK, 1.4);
      line(wx + 6.5, 140, wx + 6.5, 153, INK, 1); line(wx, 146.5, wx + 13, 146.5, INK, 1);
      if (night) { const gl = g.createRadialGradient(wx + 6.5, 146, 2, wx + 6.5, 146, 26); gl.addColorStop(0, 'rgba(255,210,110,0.45)'); gl.addColorStop(1, 'rgba(255,210,110,0)'); g.fillStyle = gl; g.fillRect(wx - 25, 120, 64, 60); }
    }
    path(() => { g.moveTo(262, 176); g.lineTo(262, 160); g.arc(266, 160, 4, Math.PI, 0); g.lineTo(270, 176); }, night ? '#4a3038' : '#7a4a2e', INK, 1.3);
    // árbol pintado
    path(() => { g.moveTo(52, 196); g.quadraticCurveTo(58, 160, 54, 120); g.lineTo(66, 120); g.quadraticCurveTo(64, 160, 72, 196); g.closePath(); }, night ? '#3b2c30' : '#7a5236', INK, 1.6);
    const leaf = night ? ['#1f3f3a', '#16302c', '#2c5550'] : ['#6aa84f', '#3f7d3a', '#9fd27a'];
    for (const [x, y, r] of [[36, 112, 22], [82, 110, 22], [58, 92, 26], [30, 132, 16], [88, 132, 16]]) paintedBlob(x, y, r, leaf[0], leaf[1], leaf[2], rnd);
    // valla blanca
    const fence = night ? '#b9b8cc' : '#fbf7ee';
    path(() => { g.rect(0, 172, 320, 4); g.rect(0, 184, 320, 4); }, fence, INK, 1.2);
    for (let x = 4; x < 320; x += 15) path(() => { g.moveTo(x, 196); g.lineTo(x, 168); g.lineTo(x + 4, 163); g.lineTo(x + 8, 168); g.lineTo(x + 8, 196); g.closePath(); }, fence, INK, 1.2);
    // caseta del perro
    path(() => { g.moveTo(6, 205); g.lineTo(6, 168); g.lineTo(58, 168); g.lineTo(58, 205); g.closePath(); }, night ? '#7a4a3a' : '#c0703f', INK, 1.8);
    for (let y = 176; y < 205; y += 8) line(6, y, 58, y, 'rgba(0,0,0,0.18)', 1);
    path(() => { g.moveTo(0, 172); g.lineTo(32, 146); g.lineTo(64, 172); g.closePath(); }, night ? '#4a3a5a' : '#3f6ea8', INK, 1.8);
    path(() => { g.moveTo(20, 205); g.lineTo(20, 188); g.arc(32, 188, 12, Math.PI, 0); g.lineTo(44, 205); g.closePath(); }, '#2a1a12', INK, 1.4);
    // suelo
    g.fillStyle = night ? linear(0, GROUND - 16, 0, H, [[0, '#2f5a46'], [1, '#1d3a2e']])
                        : linear(0, GROUND - 16, 0, H, [[0, '#9ccd6e'], [1, '#5f9e48']]);
    path(() => { g.moveTo(0, GROUND - 4); g.quadraticCurveTo(W / 2, GROUND - 16, W, GROUND - 4); g.lineTo(W, H); g.lineTo(0, H); });
    path(() => { g.moveTo(0, GROUND - 4); g.quadraticCurveTo(W / 2, GROUND - 16, W, GROUND - 4); }, null, INK, 1.4);
    for (let i = 0; i < 60; i++) E(rnd() * W, GROUND + rnd() * 36, 3 + rnd() * 4, 1 + rnd(), night ? 'rgba(120,180,140,0.18)' : 'rgba(220,245,170,0.35)', rnd());
    if (!night) for (const [x, y, col] of [[96, 226, '#ffffff'], [140, 234, '#ffd23f'], [214, 228, '#f28aa0'], [306, 232, '#ffffff'], [24, 230, '#ffd23f']]) {
      line(x, y + 2, x, y + 8, '#3f7d3a', 1.3);
      for (let i = 0; i < 5; i++) E(x + Math.cos(i * TAU / 5) * 3, y + Math.sin(i * TAU / 5) * 3, 2.3, 2.3, col, 0, 'rgba(43,26,16,0.6)', 0.6);
      E(x, y, 1.6, 1.6, '#e8a317');
    }
    // textura de papel + viñeteado
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,250,235' : '90,60,30'},${0.04 + rnd() * 0.05})`; g.fillRect(rnd() * W, rnd() * H, 1, 1); }
    const vig = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
    vig.addColorStop(0, 'rgba(60,30,10,0)'); vig.addColorStop(1, night ? 'rgba(5,5,20,0.55)' : 'rgba(90,50,20,0.35)');
    g.fillStyle = vig; g.fillRect(0, 0, W, H);
  });
  return c;
}
function drawBackground(t) {
  const night = isNight();
  if (!bgCache || bgNight !== night) { bgCache = buildBackground(night); bgNight = night; }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bgCache, 0, 0); g.restore();
  if (night) {
    for (let i = 0; i < 22; i++) {
      const sx = (i * 73 + 17) % W, sy = (i * 41 + 9) % 95;
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + i));
      E(sx, sy, 1.1, 1.1, `rgba(255,250,220,${a})`);
      if (i % 5 === 0) { line(sx - 3 * a, sy, sx + 3 * a, sy, `rgba(255,250,220,${a * 0.7})`, 0.6); line(sx, sy - 3 * a, sx, sy + 3 * a, `rgba(255,250,220,${a * 0.7})`, 0.6); }
    }
  } else {
    cloud(((t * 5) % (W + 140)) - 70, 36, 1);
    cloud(((t * 3 + 190) % (W + 140)) - 70, 70, 0.7);
  }
}
function cloud(x, y, s) {
  for (const [dx, dy, rx, ry] of [[0, 0, 28, 11], [-14, -6, 14, 11], [9, -11, 16, 13], [22, -3, 12, 9]]) E(x + dx * s, y + dy * s, rx * s, ry * s, 'rgba(255,252,245,0.95)');
  E(x + 4 * s, y + 5 * s, 26 * s, 5 * s, 'rgba(180,170,200,0.35)');
}

/* ---------- Caquitas y partículas ---------- */
function drawPoops(n, t) {
  const slots = [[282, GROUND + 6], [252, GROUND + 16], [300, GROUND + 22], [228, GROUND + 26]];
  for (let i = 0; i < n; i++) {
    const [x, y] = slots[i];
    E(x, y + 4, 13, 3, 'rgba(0,0,0,0.12)');
    E(x, y, 12, 5, radial(x, y, 12, '#a97142', '#6e4423'));
    E(x, y - 6, 9, 4.5, radial(x, y - 6, 9, '#b07a4a', '#6e4423'));
    E(x + 1, y - 11, 5, 3.5, radial(x, y - 11, 5, '#b98455', '#7a4c2a'));
    E(x - 3, y - 7, 2, 1.2, 'rgba(255,255,255,0.4)');
    const a = 0.35 + 0.25 * Math.sin(t * 3 + i);
    for (const dx of [-6, 6]) path(() => {
      const yy = y - 18 - ((t * 8 + i * 3) % 6);
      g.moveTo(x + dx, yy + 8); g.quadraticCurveTo(x + dx + 3, yy + 4, x + dx, yy); g.quadraticCurveTo(x + dx - 3, yy - 4, x + dx, yy - 7);
    }, null, `rgba(110,140,80,${a})`, 1.6);
  }
}

function heartPath(x, y, s) {
  g.moveTo(x, y + s * 0.35);
  g.bezierCurveTo(x - s * 1.1, y - s * 0.4, x - s * 0.45, y - s * 1.15, x, y - s * 0.45);
  g.bezierCurveTo(x + s * 0.45, y - s * 1.15, x + s * 1.1, y - s * 0.4, x, y + s * 0.35);
}
function starPath(x, y, r) {
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    i ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
}
function drawParticle(p) {
  const a = Math.min(1, p.life);
  g.globalAlpha = a;
  if (p.type === 'heart') path(() => heartPath(p.x, p.y, 7), '#ff5a7a', INK, 1.2);
  else if (p.type === 'star') path(() => starPath(p.x, p.y, 6), '#ffe27a', '#c98a00', 1.2);
  else if (p.type === 'bubble') { E(p.x, p.y, 5, 5, 'rgba(200,235,255,0.35)', 0, 'rgba(255,255,255,0.9)', 1.3); E(p.x - 1.5, p.y - 1.5, 1.3, 1.3, '#fff'); }
  else { g.fillStyle = p.type === 'z' ? '#ffffff' : '#7b4ce0'; g.font = `italic bold ${p.type === 'z' ? 16 : 17}px Georgia, serif`; g.fillText(p.type === 'z' ? 'Z' : '♪', p.x, p.y); }
  g.globalAlpha = 1;
}
function burst(type, n) {
  for (let i = 0; i < n; i++) A.particles.push({
    type, x: A.x + (Math.random() * 60 - 30), y: GROUND - 60 - Math.random() * 30,
    vx: Math.random() * 40 - 20, vy: -35 - Math.random() * 35, life: 1.2 + Math.random() * 0.6,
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
function resize() {
  const r = cv.getBoundingClientRect();
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  cv.width = Math.max(1, Math.round(r.width * dpr));
  cv.height = Math.round(cv.width * H / W);
  scale = cv.width / W;
  bgCache = null;
}

function drawGroundDetails(night) {
  // matas y piedras que se desplazan cuando pasea
  for (let i = 0; i < 9; i++) {
    const x = ((i * 47 - A.scroll) % (W + 40) + W + 40) % (W + 40) - 20;
    const y = GROUND + 4 + (i * 13) % 26;
    if (i % 3 === 0) E(x, y, 5, 3, night ? '#47505a' : '#b7b0a3');
    else for (const dx of [-3, 0, 3]) line(x + dx * 0.6, y + 3, x + dx, y - 4 - Math.abs(dx) * -0.3, night ? '#2a5240' : '#4fa857', 1.6);
  }
}

let lastFrame = performance.now(), zTimer = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  const t = now / 1000;
  trainLoop(now);
  g.setTransform(scale, 0, 0, scale, 0, 0);
  drawBackground(t);
  const walking = S && S.stage > 0 && !S.sleeping && now < A.walkUntil;
  if (walking) A.scroll += (S.stage === 4 ? 26 : 40) * dt;
  drawGroundDetails(isNight());
  if (S) {
    if (!walking) drawPoops(S.poops, t);
    if (S.stage === 0) {
      A.wobble = Math.max(0, A.wobble - dt);
      drawBasket(S.species, 160, GROUND + 6, S.hatch, t, A.wobble);
      zTimer -= dt;
      if (zTimer <= 0) { zTimer = 1.5; A.particles.push({ type: 'z', x: 172, y: GROUND - 70, vx: 12, vy: -16, life: 2 }); }
    } else {
      const speed = S.stage === 4 ? 22 : 38;
      if (walking || panel === 'walk') {
        A.targetX = 150;
        if (Math.abs(A.x - 150) < 2) A.facing = 1;
      }
      const active = !S.sleeping && S.alive && panel === 'actions' && !A.eating && S.health > 15;
      if (active && now > A.nextWander) { A.targetX = 70 + Math.random() * 140; A.nextWander = now + 2500 + Math.random() * 4500; }
      if (!active && panel !== 'actions' && panel !== 'walk') A.targetX = 150;
      const dx = A.targetX - A.x;
      A.moving = (Math.abs(dx) > 1 && !S.sleeping) || walking;
      if (Math.abs(dx) > 1 && !S.sleeping) {
        A.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
        if (now > A.forcedFacingUntil) A.facing = Math.sign(dx);
      } else if (walking) A.facing = 1;
      else if (now > A.forcedFacingUntil && panel !== 'walk') A.facing = 0;

      const info = drawDog(S.species, S.stage, A.x, GROUND + 8, {
        t, facing: A.facing, mood: currentMood(now), eating: !!A.eating, moving: A.moving, sadness: S.happy < 20,
      });
      if (now < A.flashUntil) {
        const k = (A.flashUntil - now) / 2000;
        const gr = g.createRadialGradient(A.x, GROUND - 50, 5, A.x, GROUND - 50, 110);
        gr.addColorStop(0, `rgba(255,255,255,${0.9 * k})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
      }
      if (A.eating) {
        const p = (now - A.eating.t0) / 1600;
        if (p >= 1) A.eating = null;
        else drawFood(A.eating.kind, info.mouthX, info.mouthY, 1.3 * (1 - p * 0.9));
      }
      if (S.sleeping) {
        zTimer -= dt;
        if (zTimer <= 0) { zTimer = 1.4; A.particles.push({ type: 'z', x: A.x + 26, y: GROUND - 90, vx: 12, vy: -16, life: 2 }); }
      }
    }
  }
  for (const p of A.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 14 * dt; }
  A.particles = A.particles.filter(p => p.life > 0);
  const dim = S && S.sleeping;
  for (const p of A.particles) if (!(dim && p.type === 'z')) drawParticle(p);
  if (dim) {
    g.fillStyle = 'rgba(10,12,45,0.5)'; g.fillRect(0, 0, W, H);
    for (const p of A.particles) if (p.type === 'z') drawParticle(p);
  }
  if (panel === 'walk' && Math.floor(now / 500) !== Math.floor((now - dt * 1000) / 500)) updateWalkUI();
  requestAnimationFrame(frame);
}

/* ---------------- Sonido ---------------- */
let audio = null;
function tone(freq, dur, when = 0, type = 'sine', vol = 0.09) {
  if (!soundOn) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), gn = audio.createGain();
    o.type = type; o.frequency.value = freq;
    const t0 = audio.currentTime + when;
    gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(gn); gn.connect(audio.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  } catch (e) { /* sin audio */ }
}
function sfx(n) {
  const seq = {
    click: [[660, .07]], eat: [[420, .09], [520, .09, .11], [420, .09, .22]],
    win: [[660, .1], [880, .16, .1]], no: [[260, .16], [200, .2, .13]],
    level: [[523, .1], [659, .1, .09], [784, .18, .18]], clean: [[900, .06], [1200, .06, .07], [1500, .07, .14]],
    evolve: [[392, .12], [523, .12, .11], [659, .12, .22], [784, .12, .33], [1047, .35, .44]], tap: [[340, .06]],
  }[n] || [];
  for (const [f, d, w] of seq) tone(f, d, w || 0);
}

/* ---------------- UI ---------------- */
const $ = s => document.querySelector(s);
const STATS = [
  ['hunger', '🍖 Hambre'], ['happy', '😊 Felicidad'], ['energy', '⚡ Energía'],
  ['hygiene', '🛁 Higiene'], ['health', '❤️ Salud'], ['fitness', '🏃 Forma'],
];
function buildStats() {
  $('#stats').innerHTML = STATS.map(([k, l]) =>
    `<div class="stat"><span class="lbl">${l}</span><div class="bar"><div id="bar-${k}"></div></div></div>`).join('');
}
function barColor(v) { return v > 60 ? 'linear-gradient(90deg,#4cd480,#7be495)' : v > 30 ? 'linear-gradient(90deg,#ffb703,#ffd166)' : 'linear-gradient(90deg,#ef476f,#ff7b8f)'; }
function fmtAge() {
  const m = Math.floor((Date.now() - S.born) / 60000);
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m % 60}min` : `${m}min`;
}
function updateUI() {
  if (!S) return;
  const P = BREEDS[S.species];
  $('#petName').textContent = displayName();
  $('#petInfo').textContent = S.stage === 0
    ? `${P.label} · ¡toca la cesta para despertarlo!`
    : `${S.name ? stageName() + ' · ' : ''}Edad ${fmtAge()} · 👣 ${S.stepsToday}${S.sick ? ' · 🤒' : ''}`;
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
  for (const p of ['actions', 'food', 'game', 'train', 'walk']) $('#p-' + p).classList.toggle('hidden', p !== name);
}
let toastTimer = 0;
function toast(msg, ms = 2200) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}
function showGameOver() {
  T.running = false; showPanel('actions');
  $('#goText').textContent = `${displayName()} no se encontraba bien y se ha ido a vivir a una granja muy tranquila, tras ${fmtAge()} juntos y llegando al nivel ${S.level}. ¡Seguro que te recuerda con cariño!`;
  $('#gameOver').classList.remove('hidden');
}

/* --- Pantalla inicial --- */
let chosen = null;
function buildStart() {
  const wrap = $('#breedChoices'); wrap.innerHTML = '';
  const px = 72 * Math.min(3, window.devicePixelRatio || 1);
  for (const id of Object.keys(BREEDS)) {
    const b = document.createElement('button');
    b.className = 'breed-opt';
    const c = document.createElement('canvas');
    c.width = px; c.height = px;
    const cx = c.getContext('2d'); cx.scale(px / 72, px / 72);
    withCtx(cx, () => drawHead(id, 1, 36, 44, 21, { t: 0, mood: 'happy', facing: 0 }));
    b.appendChild(c);
    b.appendChild(document.createTextNode(BREEDS[id].label));
    b.onclick = () => {
      chosen = id;
      wrap.querySelectorAll('.breed-opt').forEach(e => e.classList.remove('sel'));
      b.classList.add('sel'); $('#btnStart').disabled = false; sfx('click');
    };
    wrap.appendChild(b);
  }
}
function startGame() {
  if (!chosen) return;
  S = newState(chosen, $('#nameInput').value.trim());
  Object.assign(A, { x: 160, targetX: 160, particles: [] });
  save();
  $('#startScreen').classList.add('hidden');
  showPanel('actions'); updateUI();
  toast('¡Toca la cesta para despertarlo!', 3000);
}

/* --- Eventos --- */
function bind() {
  $('#p-actions').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    sfx('click');
    ({
      food: () => { if (canAct()) showPanel('food'); },
      play: startPlay, train: startTrain, walk: startWalk, clean, medicine, lights,
    })[b.dataset.act]();
  });
  $('#p-food').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.back !== undefined) { sfx('click'); showPanel('actions'); return; }
    feed(b.dataset.food);
  });
  $('#p-game').addEventListener('click', e => { const b = e.target.closest('[data-dir]'); if (b) guess(+b.dataset.dir); });
  $('#trainHit').addEventListener('click', trainHit);
  $('#walkEnd').addEventListener('click', () => { sfx('click'); endWalk(); });

  cv.addEventListener('pointerdown', e => {
    if (!S || !S.alive) return;
    enableMotion();
    if (S.stage === 0) {
      S.hatch = Math.min(1, S.hatch + 0.07); A.wobble = 0.3; sfx('tap');
      if (S.hatch >= 1) hatch();
      save(); updateUI();
    } else if (!S.sleeping && panel === 'actions') {
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * W;
      if (Math.abs(x - A.x) < 45) {
        A.petCount++;
        if (A.petCount % 3 === 0) { S.happy = clamp(S.happy + 2); updateUI(); }
        happyFor(900); burst('heart', 1); tone(880, .06);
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
    soundOn = !soundOn; localStorage.setItem('huellitas-sound', soundOn ? 'on' : 'off');
    $('#btnSound').textContent = soundOn ? '🔊' : '🔇'; sfx('click');
  };
  $('#btnMenu').onclick = () => {
    const next = S && S.stage > 0 && S.stage < 4 ? `Siguiente fase (${STAGE_WORDS[S.stage + 1]}) en el nivel ${GROW_LEVEL[S.stage + 1]}` : '';
    $('#menuInfo').innerHTML = S && S.stage > 0
      ? `<b>${displayName()}</b> (${stageName()})<br>Nivel ${S.level} · Edad: ${fmtAge()}<br>` +
        `Pasos hoy: ${S.stepsToday} / ${STEP_GOAL} · Total: ${S.stepsTotal}<br>${next}`
      : 'Aún está dormido en su cesta.';
    $('#menu').classList.remove('hidden');
  };
  $('#btnCloseMenu').onclick = () => $('#menu').classList.add('hidden');
  $('#btnHelp').onclick = () => $('#help').classList.remove('hidden');
  $('#btnCloseHelp').onclick = () => $('#help').classList.add('hidden');
  $('#btnReset').onclick = () => {
    if (!confirm('¿Seguro que quieres empezar de cero? Perderás a tu perro.')) return;
    $('#menu').classList.add('hidden');
    $('#btnRestart').onclick();
  };

  window.addEventListener('devicemotion', onMotion);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else tick(); });
  window.addEventListener('pagehide', save);
  window.addEventListener('resize', resize);
}

/* ---------------- Inicio ---------------- */
function init() {
  resize();
  buildStats();
  bind();
  $('#btnSound').textContent = soundOn ? '🔊' : '🔇';
  S = load();
  if (S) {
    $('#startScreen').classList.add('hidden');
    tick(); updateUI();
    if (!S.alive) showGameOver();
  } else buildStart();
  setInterval(tick, 1000);
  requestAnimationFrame(frame);
}
init();
