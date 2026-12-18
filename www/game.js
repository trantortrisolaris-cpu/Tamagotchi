'use strict';
/* =========================================================
   Huellitas — mascota virtual de perros
   dogs.js: razas y dibujo · scene.js: escenario, hora y clima de Madrid
   shop.js: tienda · minigames.js: minijuegos
   ========================================================= */

const SAVE_KEY = 'huellitas-save-v2';
const OLD_SAVE_KEY = 'huellitas-save-v1';
const MAX_OFFLINE_MIN = 10 * 24 * 60;
const GROW_LEVEL = { 2: 5, 3: 12, 4: 25 };
const STEP_GOAL = 3000;
const LONELY_AFTER_H = 10;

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

function newOwner() {
  return {
    v: 2, coins: 60, owned: { pelota: true }, equip: { collar: null, coat: null, head: null }, inv: { galletas: 3 },
    history: [], away: null, lastVisitDay: '', lastVisitTs: 0, streak: 0, stepCoin: 0,
  };
}
function dogFields(species, name) {
  const now = Date.now();
  return {
    species, name: name || '', stage: 0, hatch: 0, born: now, lastUpdate: now, lastSeen: now,
    hunger: 80, happy: 80, energy: 90, hygiene: 100, health: 100, fitness: 70, affinity: 25,
    level: 1, xp: 0, poops: 0, digest: 0, petAff: 0, petDay: '',
    sleeping: false, sick: false, awakeOverride: false, warnedAt: 0,
    stepsToday: 0, stepsDay: todayKey(), stepsTotal: 0, goalDone: false,
  };
}
function randomBreed(except) {
  const ids = Object.keys(BREEDS).filter(id => id !== except);
  return ids[Math.floor(Math.random() * ids.length)];
}
const todayKey = () => madrid().key;
const hasDog = () => !!(S && !S.away && S.species);
function save() { if (S) localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (d && d.v === 2) {
      const s = Object.assign(newOwner(), d);
      if (s.species && !BREEDS[s.species]) s.species = null;
      if (!s.species && !s.away) return null;
      return s;
    }
    // migración desde la versión anterior
    const o = JSON.parse(localStorage.getItem(OLD_SAVE_KEY));
    if (o && o.v === 1 && BREEDS[o.species]) {
      const s = Object.assign(newOwner(), dogFields(o.species, o.name), o, { v: 2, affinity: 50, lastSeen: Date.now() });
      if (o.alive === false) toAway(s, 'health');
      delete s.alive;
      localStorage.removeItem(OLD_SAVE_KEY);
      return s;
    }
  } catch (e) { /* partida corrupta: se empieza de nuevo */ }
  return null;
}
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const stageName = () => breedStageName(S.species, S.stage);
const displayName = () => S.name || stageName();
function gearFor() {
  const o = {};
  for (const slot of ['collar', 'coat', 'head']) { const id = S && S.equip[slot]; if (id && ITEM[id]) o[slot] = ITEM[id].gear; }
  return o;
}
const coatItem = () => S && S.equip.coat ? ITEM[S.equip.coat] : null;
const toyCount = () => TOY_IDS.filter(id => S.owned[id]).length;

/* ---------------- Afinidad ---------------- */
const AFF_LEVELS = [[80, 'Inseparable'], [60, 'Compañero'], [40, 'Amigo'], [20, 'Tímido'], [0, 'Desconfiado']];
const affLabel = a => AFF_LEVELS.find(([min]) => a >= min)[1];
function addAffinity(n) {
  if (!hasDog()) return;
  S.affinity = clamp(S.affinity + n);
}
// probabilidad de que obedezca: total a partir de 40 de afinidad
const obeyChance = () => S.affinity >= 40 ? 1 : 0.35 + 0.65 * S.affinity / 40;
function obeys(what) {
  if (Math.random() < obeyChance()) return true;
  const msgs = [`${displayName()} te ignora y se pone a olfatear.`, `${displayName()} no te hace caso…`, `${displayName()} se hace el despistado.`];
  toast(`${msgs[Math.floor(Math.random() * msgs.length)]} Gana afinidad para que ${what}.`, 3000);
  sadFor(1400); sfx('no');
  return false;
}

/* ---------------- Clima ---------------- */
function wxEffects() {
  const coat = coatItem();
  const warm = coat && coat.warm, rainproof = coat && coat.rain;
  const e = { happy: 1, hygiene: 1, energy: 1, sick: 0, aff: 0 };
  const t = WX.temp, k = WX.kind;
  if (t < 8 && !warm) { e.happy *= 1.35; e.sick += 1; if (t < 4) e.aff -= 0.004; }
  if ((k === 'rain' || k === 'storm' || k === 'drizzle') && !rainproof && !S.sleeping) e.hygiene *= k === 'drizzle' ? 1.3 : 1.7;
  if (k === 'storm') e.happy *= 1.3;
  if (k === 'snow') e.happy *= 0.8;
  if (t > 30 && !S.owned.piscina) { e.energy *= 1.3; e.happy *= 1.15; }
  return e;
}
function weatherAdvice() {
  if (!hasDog() || S.stage === 0) return '';
  const coat = coatItem();
  if (WX.temp < 8 && !(coat && coat.warm)) return `🥶 Hace ${Math.round(WX.temp)}° en Madrid: ¡ponle un abrigo!`;
  if (['rain', 'storm', 'drizzle'].includes(WX.kind) && !(coat && coat.rain)) return '🌧️ Llueve: con chubasquero no se pondrá perdido.';
  if (WX.kind === 'storm') return '⛈️ Hay tormenta y le dan miedo los truenos. ¡Acarícialo!';
  if (WX.temp > 30 && !S.owned.piscina) return '🥵 Hace mucho calor: se cansa antes.';
  return '';
}

/* ---------------- Simulación ---------------- */
function nightAt(ts) { const h = madrid(ts).h; return h < 7 || h >= 22; }

function stepSim(m, ts, seenAt, live) {
  if (!hasDog() || S.stage === 0) return;
  const night = nightAt(ts);
  const old = S.stage === 4;
  const wx = wxEffects();
  const toys = 1 - 0.06 * Math.max(0, toyCount() - 1);
  const feeder = S.owned.comedero ? 0.75 : 1;
  const house = S.owned.caseta ? 0.85 : 1;
  if (night && !S.sleeping && S.energy < 85 && !S.awakeOverride) S.sleeping = true;
  if (!night) S.awakeOverride = false;
  if (S.sleeping) {
    S.hunger -= 0.07 * m * feeder; S.happy -= 0.04 * m; S.hygiene -= 0.05 * m * house; S.fitness -= 0.01 * m;
    S.energy += (old ? 0.7 : 0.9) * (S.owned.cama ? 1.35 : 1) * m;
    if (S.energy >= 100) { S.energy = 100; if (!night) S.sleeping = false; }
  } else {
    S.hunger -= 0.18 * m * feeder; S.happy -= 0.15 * m * toys * wx.happy;
    S.energy -= (old ? 0.17 : 0.14) * m * wx.energy;
    S.hygiene -= (0.14 * wx.hygiene + 0.2 * S.poops) * m * house;
    S.fitness -= (old ? 0.045 : 0.035) * m;
    S.xp += 0.12 * m;
    if (S.energy <= 0) { S.energy = 0; S.sleeping = true; }
  }
  if (S.poops >= 2) S.happy -= 0.1 * m;
  if (S.fitness < 20) S.happy -= 0.05 * m;

  if (S.digest > 0 && !S.sleeping && Math.random() < m / 45) { S.digest--; S.poops = Math.min(4, S.poops + 1); }
  if (!S.sick && (S.poops >= 3 || S.hygiene < 20 || S.hunger < 10 || S.fitness < 8 || wx.sick) && Math.random() < m / (wx.sick && S.poops < 3 && S.hygiene >= 20 ? 600 : 90)) S.sick = true;
  normalize();

  // salud
  let dh = 0;
  if (S.hunger <= 0) dh -= 0.12;
  if (S.happy <= 0) dh -= 0.05;
  if (S.hygiene <= 0) dh -= 0.05;
  if (S.sick) dh -= 0.06;
  if (dh === 0 && S.hunger > 40 && S.happy > 40 && S.hygiene > 30 && S.fitness >= 20) dh = S.fitness > 70 ? 0.4 : 0.3;
  S.health = clamp(S.health + dh * m);

  // afinidad: se pierde si lo descuidas o no lo visitas
  let da = wx.aff;
  if (S.hunger < 20) da -= 0.015;
  if (S.happy < 20) da -= 0.015;
  if (S.hygiene < 15) da -= 0.008;
  if (S.sick) da -= 0.01;
  if (!live && ts - seenAt > LONELY_AFTER_H * 3600e3) da -= 0.02;
  if (da === 0 && !S.sleeping && S.hunger > 60 && S.happy > 60 && S.hygiene > 50) da = 0.002;
  S.affinity = clamp(S.affinity + da * m);
}

function simulate(mins, endTs, live) {
  let ts = endTs - mins * 60000;
  const seenAt = S.lastSeen;
  while (mins > 0 && hasDog()) {
    const st = Math.min(1, mins);
    ts += st * 60000;
    stepSim(st, ts, seenAt, live);
    if (S.affinity <= 0 || S.health <= 0) { toAway(S, S.health <= 0 ? 'health' : 'affinity', ts); break; }
    mins -= st;
  }
  if (hasDog()) checkLevel(true);
}

function toAway(s, reason, ts = Date.now()) {
  const hours = 12 + Math.random() * 12;
  s.history = (s.history || []).concat([{ name: s.name, species: s.species, level: s.level, born: s.born, left: ts, reason }]).slice(-12);
  s.away = { name: s.name, species: s.species, reason, since: ts, nextAt: ts + hours * 3600e3, shown: false };
  s.species = null; s.sleeping = false; s.sick = false; s.poops = 0; s.walk = null;
}

function tick() {
  if (!S) return;
  pollNativeSteps();
  const now = Date.now();
  dailyVisit(now);
  if (S.away) {
    if (!S.away.shown) showGone();
    else if (now >= S.away.nextAt && $('#arrival').classList.contains('hidden')) showArrival();
    if (panel !== 'away') showPanel('away');
    updateAwayUI();
    return;
  }
  const mins = (now - S.lastUpdate) / 60000;
  S.lastUpdate = now;
  if (S.stepsDay !== todayKey()) { S.stepsDay = todayKey(); S.stepsToday = 0; S.goalDone = false; }
  if (mins <= 0) return;
  const offline = mins > 5;
  const before = offline ? { poops: S.poops, sick: S.sick, aff: S.affinity } : null;
  simulate(Math.min(mins, MAX_OFFLINE_MIN), now, !offline);
  if (S.stage === 0 && !S.away) { S.hatch += mins * 60 / 90; if (S.hatch >= 1) hatch(); }
  if (!document.hidden) S.lastSeen = now;
  if (S.away) { save(); tick(); return; }
  if (offline && S.stage > 0) {
    const notes = [];
    if (S.poops > before.poops) notes.push('ha hecho caquita');
    if (S.sick && !before.sick) notes.push('se ha puesto malito');
    if (S.hunger < 30) notes.push('tiene hambre');
    if (S.happy < 30) notes.push('se siente solo');
    if (S.affinity < before.aff - 2) notes.push('está algo dolido contigo');
    toast(`Mientras no estabas, ${displayName()} ${notes.length ? notes.join(', ') : 'te ha echado de menos'}.`, 4000);
  }
  if (S.stage > 0 && S.affinity < 15 && now - S.warnedAt > 20 * 60e3) {
    S.warnedAt = now;
    setTimeout(() => toast(`⚠️ ${displayName()} está pensando en irse. ¡Cuídalo y juega con él!`, 4000), offline ? 4200 : 0);
  }
  save();
  updateUI();
}

function dailyVisit(now) {
  const key = todayKey();
  if (S.lastVisitDay === key) return;
  const consecutive = S.lastVisitTs && now - S.lastVisitTs < 48 * 3600e3;
  S.streak = consecutive ? S.streak + 1 : 1;
  const coins = 10 + Math.min(5, S.streak - 1) * 2;
  S.coins += coins;
  S.lastVisitDay = key; S.lastVisitTs = now;
  if (hasDog() && S.stage > 0) addAffinity(1.5);
  setTimeout(() => toast(`🎁 Visita diaria: +${coins} 🪙${S.streak > 1 ? ` (racha de ${S.streak} días)` : ''}`, 3000), 4500);
}

/* ---------------- Nivel y crecimiento ---------------- */
const xpNeeded = lvl => 40 + lvl * 25;
function addXP(n) { S.xp += n; checkLevel(false); }
function checkLevel(silent) {
  if (!hasDog() || S.stage === 0) return;
  let up = false;
  while (S.xp >= xpNeeded(S.level)) { S.xp -= xpNeeded(S.level); S.level++; S.coins += 5 + S.level; up = true; }
  if (!up) return;
  const target = S.level >= GROW_LEVEL[4] ? 4 : S.level >= GROW_LEVEL[3] ? 3 : S.level >= GROW_LEVEL[2] ? 2 : 1;
  if (target > S.stage) {
    S.stage = target;
    A.flashUntil = performance.now() + 2000;
    sfx('evolve'); burst('star', 12);
    toast(target === 4
      ? `${S.name || 'Tu perro'} ya es un abuelito. ¡Toda una vida de cuidados!`
      : `¡${S.name || 'Tu perro'} ha crecido! Ahora es ${STAGE_WORDS[S.stage]}.`, 4000);
  } else if (!silent) {
    sfx('level'); burst('star', 6);
    toast(`¡Sube a nivel ${S.level}! +${5 + S.level} 🪙`);
  }
}

function hatch() {
  S.stage = 1; S.hatch = 1;
  S.born = Date.now(); S.lastUpdate = Date.now();
  A.flashUntil = performance.now() + 900;
  A.happyUntil = performance.now() + 3000;
  burst('heart', 8); sfx('evolve');
  toast(`¡${S.name} se ha despertado! Aún no te conoce: gánate su confianza.`, 4500);
  updateUI();
}

/* ---------------- Acciones ---------------- */
function canAct(needAwake = true) {
  if (!hasDog()) return false;
  if (S.stage === 0) { toast('¡Toca la cesta para despertarlo!'); return false; }
  if (needAwake && S.sleeping) { toast('Shhh… está durmiendo.'); return false; }
  return true;
}
const happyFor = ms => { A.happyUntil = performance.now() + ms; };
const sadFor = ms => { A.sadUntil = performance.now() + ms; };

const FOOD_MAIN = { hunger: 25, happy: 3, aff: 0.5, xp: 4 };
function feed(id) {
  if (!canAct()) return;
  const fx = id === 'main' ? FOOD_MAIN : ITEM[id].fx;
  if (id !== 'main' && !(S.inv[id] > 0)) { toast('No te quedan. ¡Cómpralo en la tienda!'); openShop('food'); return; }
  if (fx.hunger > 10 && S.hunger >= 95) { toast('¡No tiene hambre!'); sadFor(1200); sfx('no'); return; }
  if (id !== 'main') S.inv[id]--;
  S.hunger += fx.hunger || 0; S.happy += fx.happy || 0; S.health += fx.health || 0;
  S.hygiene += fx.hygiene || 0; S.fitness += fx.fitness || 0;
  addAffinity(S.hunger < 60 ? fx.aff : fx.aff * 0.5);
  addXP(fx.xp || 0);
  S.digest += 1;
  normalize();
  A.eating = { kind: { galletas: 'treat', pastel: 'cake' }[id] || 'main', t0: performance.now() };
  A.targetX = A.x;
  happyFor(2200); sfx('eat');
  if (fx.aff >= 2) burst('heart', Math.round(fx.aff));
  showPanel('actions'); updateUI();
}

function clean() {
  if (!canAct(false)) return;
  if (S.poops === 0 && S.hygiene > 90) { toast('¡Ya está limpio!'); return; }
  if (S.hygiene <= 90 && !S.sleeping && !obeys('se deje bañar')) return;
  const bathed = S.hygiene <= 90;
  S.poops = 0; S.hygiene = 100; addXP(3); if (bathed) addAffinity(0.5);
  burst('bubble', 14); happyFor(1500); sfx('clean');
  toast(bathed ? '¡Bañado y oliendo a limpio!' : '¡Todo recogido!');
  updateUI();
}

function medicine() {
  if (!canAct(false)) return;
  if (!S.sick) { toast('No está enfermo… ¡y no le gusta la medicina!'); S.happy = clamp(S.happy - 5); sadFor(1500); sfx('no'); updateUI(); return; }
  S.sick = false; S.health = clamp(S.health + 20); addAffinity(1);
  burst('star', 5); sfx('level');
  toast('¡Se siente mucho mejor!');
  updateUI();
}

function lights() {
  if (!canAct(false)) return;
  if (!S.sleeping && S.energy > 60 && !obeys('se vaya a dormir cuando se lo pides')) return;
  S.sleeping = !S.sleeping;
  if (S.sleeping) { toast('Buenas noches…'); if (panel === 'walk') endWalk(); }
  else {
    if (nightAt(Date.now())) S.awakeOverride = true;
    if (S.energy < 40) { S.happy = clamp(S.happy - 5); toast('Se ha despertado con sueño…'); sadFor(1500); }
    else toast('¡Buenos días!');
  }
  sfx('click'); updateUI();
}

/* --- Entrenamiento (cuanto más te quiere, más fácil) --- */
const T = { tries: 0, xp: 0, pos: 0, dir: 1, speed: 1.4, running: false, last: 0 };
function startTrain() {
  if (!canAct()) return;
  if (S.energy < 20) { toast('Está demasiado cansado para entrenar.'); sadFor(1200); return; }
  if (S.hunger < 15) { toast('Tiene demasiada hambre para entrenar.'); sadFor(1200); return; }
  if (!obeys('entrene contigo')) return;
  const ease = 1.25 - 0.5 * S.affinity / 100;
  Object.assign(T, { tries: 0, xp: 0, pos: 0, dir: 1, speed: (1.0 + S.level * 0.04) * ease, running: true, last: performance.now() });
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
    const coins = Math.floor(T.xp / 9);
    S.coins += coins; addAffinity(T.xp >= 30 ? 1.5 : 0.7);
    normalize(); addXP(T.xp);
    toast(`${msg} Entrenamiento terminado: +${T.xp} EXP, +${coins} 🪙`);
    showPanel('actions'); updateUI();
  } else $('#trainText').textContent = `${msg} Intento ${T.tries + 1}/3`;
}

/* ---------------- Podómetro ----------------
   En el APK de Android se usa el contador de pasos por hardware (plugin nativo
   StepCounter): sigue contando con la pantalla bloqueada o la app cerrada, y al
   volver se suman los pasos del paseo. En el navegador se usa el acelerómetro,
   que solo cuenta con la app abierta. */
const STEP = { avg: 9.8, last: 0, above: false, sensor: false, wakeLock: null, permAsked: false, native: false };
const NATIVE_STEPS = !!(window.Capacitor && typeof window.Capacitor.nativePromise === 'function' &&
  (window.Capacitor.PluginHeaders || []).some(h => h.name === 'StepCounter'));
const stepPlugin = (method) => window.Capacitor.nativePromise('StepCounter', method, {});

function onMotion(e) {
  const a = e.accelerationIncludingGravity;
  if (!a || a.x == null) return;
  STEP.sensor = true;
  if (STEP.native) return;
  const m = Math.hypot(a.x, a.y, a.z);
  STEP.avg = STEP.avg * 0.97 + m * 0.03;
  const d = m - STEP.avg;
  const now = performance.now();
  if (!STEP.above && d > 1.4 && now - STEP.last > 300) { STEP.above = true; STEP.last = now; if (!S || !S.sleeping) addSteps(1); }
  else if (STEP.above && d < 0.2) STEP.above = false;
}

function addSteps(n) {
  if (!hasDog() || S.stage === 0 || !(n > 0)) return;
  if (S.stepsDay !== todayKey()) { S.stepsDay = todayKey(); S.stepsToday = 0; S.goalDone = false; }
  const before = S.stepsToday;
  S.stepsToday += n; S.stepsTotal += n;
  if (S.walk) S.walk.steps += n;
  S.fitness = clamp(S.fitness + 0.06 * n);
  S.hunger = clamp(S.hunger - 0.01 * n);
  S.energy = clamp(S.energy - 0.006 * n);
  S.happy = clamp(S.happy + 0.01 * n);
  S.affinity = clamp(S.affinity + 0.005 * n);
  S.xp += 0.05 * n;
  S.stepCoin += n;
  while (S.stepCoin >= 100) { S.stepCoin -= 100; S.coins++; }
  A.walkUntil = performance.now() + 1300;
  if (Math.floor(before / 50) !== Math.floor(S.stepsToday / 50)) { checkLevel(false); save(); }
  if (Math.floor(before / 500) !== Math.floor(S.stepsToday / 500)) { burst('heart', 3); toast(`¡${Math.floor(S.stepsToday / 500) * 500} pasos hoy!`); }
  if (!S.goalDone && S.stepsToday >= STEP_GOAL) {
    S.goalDone = true; addXP(40); S.happy = clamp(S.happy + 20); S.coins += 30; addAffinity(4);
    burst('star', 10); sfx('evolve');
    toast(`¡Objetivo diario de ${STEP_GOAL} pasos cumplido! +40 EXP, +30 🪙`, 3500);
  }
  if (panel === 'walk') updateWalkUI();
}

// lee el total del contador de hardware y suma la diferencia desde la última lectura
let pollingSteps = false;
async function pollNativeSteps() {
  if (!STEP.native || !S || !S.walk || pollingSteps) return;
  pollingSteps = true;
  try {
    const r = await stepPlugin('getSteps');
    const total = r && typeof r.steps === 'number' ? r.steps : -1;
    if (total >= 0 && S.walk) {
      if (S.walk.last == null || total < S.walk.last) S.walk.last = total; // primera lectura o móvil reiniciado
      else if (total > S.walk.last) {
        const d = Math.round(total - S.walk.last);
        S.walk.last = total;
        addSteps(d);
        if (d >= 30) toast(`👣 +${d} pasos mientras tenías el móvil bloqueado. ¡Buen paseo!`, 3500);
        save();
      }
    }
  } catch (e) { /* sin lectura */ }
  pollingSteps = false;
}

async function enableMotion() {
  if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function' && !STEP.permAsked) {
    STEP.permAsked = true;
    try { await DeviceMotionEvent.requestPermission(); } catch (e) { /* denegado */ }
  }
}

async function startWalk() {
  if (!canAct()) return;
  if (S.energy < 10) { toast('Está demasiado cansado para pasear.'); sadFor(1200); return; }
  if (!obeys('se deje poner la correa')) return;
  S.walk = { steps: 0, last: null, since: Date.now() };
  STEP.native = false;
  if (NATIVE_STEPS) {
    try {
      const r = await stepPlugin('start');
      if (r && r.available && r.granted) { STEP.native = true; if (r.steps >= 0) S.walk.last = r.steps; }
      else if (r && r.available) toast('Sin permiso de «Actividad física» solo contará pasos con la pantalla encendida.', 4000);
    } catch (e) { /* sin plugin */ }
  }
  if (!STEP.native) await enableMotion();
  save();
  showPanel('walk');
  updateWalkUI();
  if (!STEP.native) {
    try { if (navigator.wakeLock) STEP.wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { /* sin wake lock */ }
    setTimeout(() => {
      if (panel === 'walk' && !STEP.sensor) $('#walkText').textContent = 'No se detecta sensor de movimiento en este dispositivo.';
    }, 2500);
  }
}
async function endWalk() {
  if (STEP.wakeLock) { STEP.wakeLock.release().catch(() => {}); STEP.wakeLock = null; }
  await pollNativeSteps();
  const n = S.walk ? S.walk.steps : 0;
  S.walk = null; STEP.native = false;
  if (n > 0) { happyFor(1500); addAffinity(Math.min(5, n / 200)); toast(`Paseo terminado: ${n} pasos. ¡Qué bien le ha sentado!`); }
  save(); showPanel('actions'); updateUI();
}
// al abrir la app con un paseo a medias, se retoma
async function resumeWalk() {
  if (!S || !S.walk || !hasDog()) return;
  if (NATIVE_STEPS) {
    try { const r = await stepPlugin('start'); STEP.native = !!(r && r.available && r.granted); } catch (e) { STEP.native = false; }
  }
  showPanel('walk'); updateWalkUI();
  pollNativeSteps();
}
function updateWalkUI() {
  $('#walkSteps').textContent = S.walk ? S.walk.steps : 0;
  $('#todaySteps').textContent = S.stepsToday;
  $('#goalFill').style.width = Math.min(100, S.stepsToday / STEP_GOAL * 100) + '%';
  $('#walkText').textContent = performance.now() < A.walkUntil
    ? `¡${displayName()} camina contigo!`
    : STEP.native ? 'Puedes bloquear el móvil: los pasos se sumarán al volver.' : 'Lleva el móvil contigo y camina…';
}

function normalize() {
  for (const k of ['hunger', 'happy', 'energy', 'hygiene', 'health', 'fitness', 'affinity']) S[k] = clamp(S[k]);
}

/* =========================================================
   Escena
   ========================================================= */
const cv = document.getElementById('scene');
g = cv.getContext('2d');
let scale = 1;

/* ---------- Caquitas, cuenco, juguetes y partículas ---------- */
const POOP_SLOTS = [[104, GROUND + 24], [206, GROUND + 28], [136, GROUND + 32], [178, GROUND + 14]];
function drawPoops(n, t) {
  for (let i = 0; i < n; i++) {
    const [x, y] = POOP_SLOTS[i];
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
function drawYardItems(t) {
  // cuenco (o comedero automático)
  const bx = 78, by = GROUND + 10;
  E(bx, by + 4, 15, 3, 'rgba(0,0,0,0.15)');
  if (S.owned.comedero) {
    path(() => g.rect(bx - 6, by - 20, 12, 16), 'rgba(200,230,245,0.8)', INK, 1.1);
    for (let i = 0; i < 5; i++) E(bx - 3 + (i % 3) * 3, by - 8 - Math.floor(i / 3) * 3, 1.8, 1.4, '#a0612b');
  }
  path(() => { g.moveTo(bx - 13, by - 4); g.lineTo(bx + 13, by - 4); g.lineTo(bx + 10, by + 4); g.lineTo(bx - 10, by + 4); g.closePath(); }, linear(0, by - 4, 0, by + 4, [[0, '#4c9fd0'], [1, '#2c6f9e']]), INK, 1.2);
  E(bx, by - 4, 13, 2.6, '#8a5a2a', 0, INK, 1);
  if (hasDog() && S.hunger > 50) for (const [a, b] of [[-5, -5], [0, -6], [5, -5], [-2, -4.5]]) E(bx + a, by + b, 2.4, 1.6, '#a0612b');
  // juguetes que tiene
  const spots = { pelota: [124, GROUND + 30], cuerda: [212, GROUND + 34], patito: [250, GROUND + 26], hueso_goma: [160, GROUND + 36], frisbee: [292, GROUND + 32] };
  for (const [id, [x, y]] of Object.entries(spots)) {
    if (!S.owned[id]) continue;
    E(x, y + 3, 7, 2, 'rgba(0,0,0,0.13)');
    if (id === 'pelota') { E(x, y, 5, 5, radial(x, y, 5, '#efff7a', '#c5d82a'), 0, INK, 1); path(() => g.arc(x - 5, y, 4, -1, 1), null, '#fff', 1); }
    else if (id === 'frisbee') { E(x, y, 9, 3, '#e63946', 0, INK, 1); E(x, y - 0.8, 5, 1.4, 'rgba(255,255,255,0.35)'); }
    else if (id === 'hueso_goma') drawBoneItem(x, y, 0.6, 0.3);
    else if (id === 'cuerda') { for (let i = 0; i < 4; i++) E(x - 6 + i * 4, y - Math.sin(i) * 1.5, 2.6, 2, i % 2 ? '#e63946' : '#f2f0e6', i, INK, 0.6); E(x - 9, y, 2, 2.6, '#f2f0e6', 0, INK, 0.6); E(x + 9, y - 1, 2, 2.6, '#f2f0e6', 0, INK, 0.6); }
    else if (id === 'patito') { E(x, y, 6, 4, '#ffd23f', 0, INK, 1); E(x + 4, y - 4, 3.4, 3.4, '#ffd23f', 0, INK, 1); path(() => { g.moveTo(x + 7, y - 4); g.lineTo(x + 10, y - 3); g.lineTo(x + 7, y - 2.5); }, '#ff8a2a', INK, 0.6); E(x + 5, y - 5, 0.7, 0.7, INK); }
  }
  // piscina en verano
  if (S.owned.piscina && seasonOf(sceneClock()) === 'summer') {
    const px = 250, py = GROUND + 20;
    E(px, py, 30, 9, '#4cc0e8', 0, INK, 1.4); E(px, py + 1, 24, 6, '#7ad8f5');
    path(() => g.ellipse(px, py, 30, 9, 0, 0, Math.PI), null, '#ff7aa2', 3);
    E(px - 8, py - 1, 8, 1.4, 'rgba(255,255,255,0.6)');
  }
  // placa con el nombre en la caseta
  const nm = (S.away ? '' : S.name || '').slice(0, 10);
  if (nm) {
    path(() => g.rect(17, 173, 32, 9), '#f6ead0', INK, 0.9);
    g.font = 'bold 6.5px Georgia, serif'; g.fillStyle = INK; g.textAlign = 'center'; g.fillText(nm, 33, 180); g.textAlign = 'left';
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
  if (S.hunger < 25 || S.happy < 25 || S.health < 30 || S.affinity < 12) return 'sad';
  return 'normal';
}

/* ---------------- Bucle de render ---------------- */
function resize() {
  const r = cv.getBoundingClientRect();
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  cv.width = Math.max(1, Math.round(r.width * dpr));
  cv.height = Math.round(cv.width * H / W);
  scale = cv.width / W;
  bgKey = ''; runKey = '';
}

function drawGroundDetails() {
  for (let i = 0; i < 9; i++) {
    const x = ((i * 47 - A.scroll) % (W + 40) + W + 40) % (W + 40) - 20;
    const y = GROUND + 4 + (i * 13) % 26;
    if (i % 3 === 0) E(x, y, 5, 3, '#b7b0a3', 0, 'rgba(43,26,16,0.4)', 0.6);
    else for (const dx of [-3, 0, 3]) line(x + dx * 0.6, y + 3, x + dx, y - 4, '#4fa857', 1.6);
  }
}

function drawGardenLife(t, now, dt, walking) {
  if (!S) return;
  drawYardItems(t);
  if (!hasDog()) return;
  if (walking) drawGroundDetails();
  else drawPoops(S.poops, t);
  if (S.stage === 0) {
    A.wobble = Math.max(0, A.wobble - dt);
    drawBasket(S.species, 160, GROUND + 6, S.hatch, t, A.wobble);
    zTimer -= dt;
    if (zTimer <= 0) { zTimer = 1.5; A.particles.push({ type: 'z', x: 172, y: GROUND - 70, vx: 12, vy: -16, life: 2 }); }
    return;
  }
  const speed = S.stage === 4 ? 22 : 38;
  if (walking || panel === 'walk') { A.targetX = 150; if (Math.abs(A.x - 150) < 2) A.facing = 1; }
  const active = !S.sleeping && panel === 'actions' && !A.eating && S.health > 15;
  if (active && now > A.nextWander) { A.targetX = 90 + Math.random() * 130; A.nextWander = now + 2500 + Math.random() * 4500; }
  if (!active && panel !== 'actions' && panel !== 'walk') A.targetX = 150;
  if (S.sleeping) A.targetX = A.x;
  const dx = A.targetX - A.x;
  A.moving = (Math.abs(dx) > 1 && !S.sleeping) || walking;
  if (Math.abs(dx) > 1 && !S.sleeping) {
    A.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
    if (now > A.forcedFacingUntil) A.facing = Math.sign(dx);
  } else if (walking) A.facing = 1;
  else if (now > A.forcedFacingUntil && panel !== 'walk') A.facing = 0;

  const info = drawDog(S.species, S.stage, A.x, GROUND + 8, {
    t, facing: A.facing, mood: currentMood(now), eating: !!A.eating, moving: A.moving, sadness: S.happy < 20 || S.affinity < 12, gear: gearFor(),
  });
  A.info = info;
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

let lastFrame = performance.now(), zTimer = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  const t = now / 1000;
  trainLoop(now);
  g.setTransform(scale, 0, 0, scale, 0, 0);
  const lt = sceneLight();
  let st;
  if (MG && MG.update) MG.update(dt, now);
  if (MG && MG.runner) {
    drawRunnerScene(lt, t, MG.scroll);
    st = sceneState();
  } else {
    drawSky(lt, t);
    const sc = getScenery(lt);
    st = sc.st;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sc.img, 0, 0); g.restore();
    drawLights(lt, st, t);
  }
  const walking = hasDog() && S.stage > 0 && !S.sleeping && now < A.walkUntil;
  if (walking) A.scroll += (S.stage === 4 ? 26 : 40) * dt;
  if (MG) drawLitLayer(lt, () => MG.draw(t, now, dt));
  else drawLitLayer(lt, () => drawGardenLife(t, now, dt, walking));
  if (!MG && hasDog() && now < A.flashUntil) {
    const k = (A.flashUntil - now) / 2000;
    const gr = g.createRadialGradient(A.x, GROUND - 50, 5, A.x, GROUND - 50, 110);
    gr.addColorStop(0, `rgba(255,255,255,${0.9 * k})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  drawWeather(lt, st, dt, t, now, !(MG && MG.runner));
  for (const p of A.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 14 * dt; }
  A.particles = A.particles.filter(p => p.life > 0);
  const dim = hasDog() && S.sleeping && !MG;
  for (const p of A.particles) if (!(dim && p.type === 'z')) drawParticle(p);
  if (dim) {
    g.fillStyle = 'rgba(10,12,45,0.45)'; g.fillRect(0, 0, W, H);
    for (const p of A.particles) if (p.type === 'z') drawParticle(p);
  }
  drawVignette(lt);
  if (MG && MG.hud) MG.hud(dt);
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
    coin: [[988, .06], [1319, .12, .06]],
  }[n] || [];
  for (const [f, d, w] of seq) tone(f, d, w || 0);
}
function onThunder() {
  if (hasDog() && S.stage > 0 && !MG) { sadFor(1500); A.forcedFacingUntil = performance.now() + 800; }
  tone(70, 0.8, 0.3, 'sawtooth', 0.05);
}
function onWeatherUpdate() { updateUI(); }

/* ---------------- UI ---------------- */
const $ = s => document.querySelector(s);
const STATS = [
  ['hunger', '🍖 Hambre'], ['happy', '😊 Felicidad'], ['energy', '⚡ Energía'],
  ['hygiene', '🛁 Higiene'], ['health', '❤️ Salud'], ['fitness', '🏃 Forma'],
];
function buildStats() {
  $('#stats').innerHTML =
    `<div class="stat aff"><span class="lbl">💞 Afinidad</span><div class="bar"><div id="bar-affinity"></div></div><span id="affLbl"></span></div>` +
    STATS.map(([k, l]) => `<div class="stat"><span class="lbl">${l}</span><div class="bar"><div id="bar-${k}"></div></div></div>`).join('');
}
function barColor(v) { return v > 60 ? 'linear-gradient(90deg,#4cd480,#7be495)' : v > 30 ? 'linear-gradient(90deg,#ffb703,#ffd166)' : 'linear-gradient(90deg,#ef476f,#ff7b8f)'; }
function fmtAge(from = S.born, to = Date.now()) {
  const m = Math.floor((to - from) / 60000);
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m % 60}min` : `${m}min`;
}
function updateWxChip() {
  const m = madrid();
  const [ic, lbl] = WX_LABEL[WX.kind] || WX_LABEL.clear;
  $('#wxChip').innerHTML = `${ic} ${Math.round(WX.temp)}° · ${String(m.h).padStart(2, '0')}:${String(m.mi).padStart(2, '0')}`;
  $('#wxChip').title = `Madrid: ${lbl}`;
}
function updateUI() {
  if (!S) return;
  $('#coins').textContent = `🪙 ${S.coins}`;
  updateWxChip();
  if (!hasDog()) {
    $('#petName').textContent = 'Jardín vacío';
    $('#petInfo').textContent = S.away ? `${S.away.name || 'Tu perro'} se ha ido…` : '';
    $('#lvl').textContent = '—'; $('#xpFill').style.width = '0%';
    $('#stats').classList.add('dim'); $('#advice').classList.add('hidden');
    return;
  }
  $('#stats').classList.remove('dim');
  const P = BREEDS[S.species];
  $('#petName').textContent = displayName();
  $('#petInfo').textContent = S.stage === 0
    ? `${P.label} · ¡toca la cesta para despertarlo!`
    : `${stageName()} · Edad ${fmtAge()} · 👣 ${S.stepsToday}${S.sick ? ' · 🤒' : ''}`;
  $('#lvl').textContent = `Nv. ${S.level}`;
  $('#xpFill').style.width = (S.stage === 0 ? S.hatch * 100 : (S.xp / xpNeeded(S.level)) * 100) + '%';
  for (const [k] of STATS) { const el = $('#bar-' + k); el.style.width = S[k] + '%'; el.style.background = barColor(S[k]); }
  const af = $('#bar-affinity'); af.style.width = S.affinity + '%';
  af.style.background = S.affinity >= 40 ? 'linear-gradient(90deg,#ff7aa2,#ff4d8d)' : S.affinity >= 15 ? 'linear-gradient(90deg,#ffb703,#ff9f6b)' : 'linear-gradient(90deg,#9a3b4a,#ef476f)';
  $('#affLbl').textContent = `${affLabel(S.affinity)}${S.affinity < 40 ? ` · obedece ${Math.round(obeyChance() * 100)}%` : ''}`;
  $('#lightIcon').textContent = S.sleeping ? '☀️' : '🌙';
  $('#lightLbl').textContent = S.sleeping ? 'Despertar' : 'Dormir';
  document.querySelectorAll('#p-actions .act').forEach(b => {
    b.disabled = b.dataset.act !== 'shop' && (S.stage === 0 || (S.sleeping && !['lights', 'clean', 'medicine'].includes(b.dataset.act)));
  });
  const adv = weatherAdvice();
  $('#advice').textContent = adv;
  $('#advice').classList.toggle('hidden', !adv);
}
function updateAwayUI() {
  if (!S.away) return;
  const left = Math.max(0, S.away.nextAt - Date.now());
  const h = Math.floor(left / 3600e3), mi = Math.floor((left % 3600e3) / 60e3);
  $('#awayText').innerHTML = left > 0
    ? `${S.away.name || 'Tu perro'} se ha ido. Un nuevo perro llegará al jardín en <b>${h} h ${mi} min</b>.`
    : '¡Hay alguien esperando en la puerta!';
}
function showPanel(name) {
  panel = name;
  for (const p of ['actions', 'food', 'games', 'mg', 'train', 'walk', 'away']) $('#p-' + p).classList.toggle('hidden', p !== name);
  if (name === 'food') buildFoodPanel();
}
let toastTimer = 0;
function toast(msg, ms = 2200) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

function buildFoodPanel() {
  const items = [['main', '🥣', 'Pienso', '∞']].concat(SHOP.food.map(f => [f.id, f.icon, f.name, S.inv[f.id] || 0]));
  $('#p-food').innerHTML = items.map(([id, ic, nm, n]) =>
    `<button class="act" data-food="${id}" ${n === 0 ? 'data-empty' : ''}><span>${ic}</span><b>${nm}</b><small>${n === '∞' ? 'gratis' : n === 0 ? 'comprar' : 'x' + n}</small></button>`).join('') +
    '<button class="act back" data-back>↩ Volver</button>';
}

/* --- El perro se va / llega uno nuevo --- */
function showGone() {
  T.running = false; if (MG) MG = null;
  if (panel === 'walk') endWalk();
  const a = S.away;
  const why = a.reason === 'health'
    ? `no estaba bien cuidado y se lo han llevado a una protectora donde lo atenderán.`
    : `sentía que no le hacías caso: sin comida, sin juegos y sin visitas… y se ha escapado a buscar otra familia.`;
  $('#goText').textContent = `${a.name || 'Tu perro'} ${why} Dentro de unas horas llegará otro perro que necesitará un hogar. Tus monedas y tus cosas se quedan contigo.`;
  $('#gameOver').classList.remove('hidden');
  a.shown = true; save();
}
function drawPortrait(c, breed) {
  const px = 110 * Math.min(3, window.devicePixelRatio || 1);
  c.width = px; c.height = px;
  const cx = c.getContext('2d'); cx.setTransform(px / 110, 0, 0, px / 110, 0, 0);
  withCtx(cx, () => drawHead(breed, 1, 55, 64, 32, { t: 0, mood: 'happy', facing: 0 }));
}
let arrivalBreed = null;
function showArrival() {
  arrivalBreed = randomBreed(S.away && S.away.species);
  drawPortrait($('#arrivalCanvas'), arrivalBreed);
  $('#arrivalBreed').textContent = `Es un cachorro de ${BREEDS[arrivalBreed].label}`;
  $('#arrivalName').value = '';
  $('#btnWelcome').disabled = true;
  $('#arrival').classList.remove('hidden');
}
function welcomeDog() {
  const name = $('#arrivalName').value.trim();
  if (!name || !arrivalBreed) return;
  Object.assign(S, dogFields(arrivalBreed, name));
  S.away = null;
  Object.assign(A, { x: 160, targetX: 160, particles: [] });
  $('#arrival').classList.add('hidden');
  save(); showPanel('actions'); updateUI();
  toast('¡Toca la cesta para despertarlo!', 3000);
}

/* --- Tienda --- */
let shopTab = 'food';
function openShop(tab) {
  if (tab) shopTab = tab;
  $('#shop').classList.remove('hidden');
  renderShop();
}
function renderShop() {
  $('#shopCoins').textContent = S.coins;
  document.querySelectorAll('#shopTabs button').forEach(b => b.classList.toggle('sel', b.dataset.tab === shopTab));
  const pv = $('#shopPreview');
  pv.classList.toggle('hidden', !(shopTab === 'wear' && hasDog() && S.stage > 0));
  if (!pv.classList.contains('hidden')) drawPreview();
  const rows = SHOP[shopTab].map(it => {
    let btn;
    if (it.tab === 'food') btn = `<button data-buy="${it.id}" ${S.coins < it.price ? 'disabled' : ''}>🪙 ${it.price}</button><small>Tienes ${S.inv[it.id] || 0}</small>`;
    else if (!S.owned[it.id]) btn = `<button data-buy="${it.id}" ${S.coins < it.price ? 'disabled' : ''}>🪙 ${it.price}</button>`;
    else if (it.slot) btn = S.equip[it.slot] === it.id ? `<button data-unequip="${it.slot}" class="on">Quitar</button>` : `<button data-equip="${it.id}">Ponérselo</button>`;
    else btn = '<span class="owned">✔ Lo tienes</span>';
    const desc = it.desc || (it.slot === 'collar' ? 'Collar' : it.slot === 'head' ? 'Complemento' : '');
    return `<div class="shop-item"><span class="ic">${it.icon}</span><div class="txt"><b>${it.name}</b><small>${desc}</small></div><div class="buy">${btn}</div></div>`;
  });
  $('#shopList').innerHTML = rows.join('');
}
function drawPreview() {
  const c = $('#shopPreview');
  const px = Math.round(c.clientWidth * Math.min(3, window.devicePixelRatio || 1)) || 300;
  c.width = px; c.height = Math.round(px * 0.5);
  const k = px / 200;
  const cx = c.getContext('2d'); cx.setTransform(k, 0, 0, k, 0, 0);
  cx.fillStyle = '#f3e3bf'; cx.fillRect(0, 0, 200, 100);
  withCtx(cx, () => { g.save(); g.translate(100, 97); g.scale(0.72, 0.72); drawDog(S.species, S.stage, 0, 0, { t: 0, facing: 0, mood: 'happy', gear: gearFor() }); g.restore(); });
}
function buy(id) {
  const it = ITEM[id];
  if (S.coins < it.price) { toast('No tienes monedas suficientes.'); sfx('no'); return; }
  S.coins -= it.price;
  sfx('coin');
  if (it.tab === 'food') { S.inv[id] = (S.inv[id] || 0) + 1; }
  else {
    S.owned[id] = true;
    if (it.slot && hasDog()) S.equip[it.slot] = id;
    if (it.tab === 'toys' && hasDog() && S.stage > 0) { addAffinity(4); S.happy = clamp(S.happy + 15); happyFor(2500); burst('heart', 5); toast(`¡A ${displayName()} le encanta su ${it.name.toLowerCase()}!`); }
    if (it.id === 'caseta') bgKey = '';
  }
  save(); renderShop(); updateUI();
}

/* --- Pantalla inicial: primero ves qué perro te ha tocado y luego le pones nombre --- */
const PENDING_KEY = 'huellitas-pending-breed';
function meetDog() {
  let breed = localStorage.getItem(PENDING_KEY);
  if (!BREEDS[breed]) { breed = randomBreed(); localStorage.setItem(PENDING_KEY, breed); }
  drawPortrait($('#startCanvas'), breed);
  $('#startBreed').textContent = `¡Te ha tocado un cachorro de ${BREEDS[breed].label}!`;
  $('#startIntro').classList.add('hidden'); $('#startMeet').classList.remove('hidden');
  sfx('evolve');
  setTimeout(() => $('#nameInput').focus(), 300);
}
function resetStartScreen() {
  $('#nameInput').value = ''; $('#btnStart').disabled = true;
  $('#startIntro').classList.remove('hidden'); $('#startMeet').classList.add('hidden');
  $('#startScreen').classList.remove('hidden');
}
function startGame() {
  const name = $('#nameInput').value.trim();
  const breed = localStorage.getItem(PENDING_KEY);
  if (!name || !BREEDS[breed]) return;
  localStorage.removeItem(PENDING_KEY);
  S = Object.assign(newOwner(), dogFields(breed, name));
  S.lastVisitDay = todayKey(); S.lastVisitTs = Date.now();
  Object.assign(A, { x: 160, targetX: 160, particles: [] });
  save();
  $('#startScreen').classList.add('hidden');
  showPanel('actions'); updateUI();
  toast(`¡${name} te espera en su cesta! Tócala para despertarlo.`, 3500);
}

/* --- Eventos --- */
function scenePoint(e) {
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
}
function bind() {
  $('#p-actions').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    sfx('click');
    ({
      food: () => { if (canAct()) showPanel('food'); },
      play: () => { if (canAct()) showPanel('games'); },
      train: startTrain, walk: startWalk, clean, medicine, lights,
      shop: () => openShop(),
    })[b.dataset.act]();
  });
  $('#p-food').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.back !== undefined) { sfx('click'); showPanel('actions'); return; }
    feed(b.dataset.food);
  });
  $('#p-games').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.back !== undefined) { sfx('click'); showPanel('actions'); return; }
    startMinigame(b.dataset.game);
  });
  $('#mgAction').addEventListener('click', () => { if (MG && MG.action) MG.action(); });
  $('#mgQuit').addEventListener('click', () => { if (MG) MG.finish(true); });
  $('#trainHit').addEventListener('click', trainHit);
  $('#walkEnd').addEventListener('click', () => { sfx('click'); endWalk(); });
  $('#awayShop').addEventListener('click', () => openShop());

  let dragging = false;
  cv.addEventListener('pointerdown', e => {
    if (!hasDog()) return;
    enableMotion();
    const [x, y] = scenePoint(e);
    if (MG) { dragging = true; cv.setPointerCapture(e.pointerId); if (MG.pointer) MG.pointer('down', x, y); return; }
    if (S.stage === 0) {
      S.hatch = Math.min(1, S.hatch + 0.07); A.wobble = 0.3; sfx('tap');
      if (S.hatch >= 1) hatch();
      save(); updateUI();
    } else if (!S.sleeping && panel === 'actions') {
      if (Math.abs(x - A.x) < 45 && y > GROUND - 110) {
        A.petCount++;
        if (S.petDay !== todayKey()) { S.petDay = todayKey(); S.petAff = 0; }
        if (A.petCount % 3 === 0) {
          S.happy = clamp(S.happy + 2);
          if (S.petAff < 4) { S.petAff += 0.3; addAffinity(0.3); }
          updateUI();
        }
        happyFor(900); burst('heart', 1); tone(880, .06);
      }
    }
  });
  cv.addEventListener('pointermove', e => { if (MG && MG.pointer && (dragging || e.pointerType === 'mouse')) { const [x, y] = scenePoint(e); MG.pointer('move', x, y); } });
  cv.addEventListener('pointerup', e => { dragging = false; if (MG && MG.pointer) { const [x, y] = scenePoint(e); MG.pointer('up', x, y); } });

  $('#nameInput').addEventListener('input', () => { $('#btnStart').disabled = !$('#nameInput').value.trim(); });
  $('#btnStart').onclick = startGame;
  $('#btnMeet').onclick = meetDog;
  $('#nameInput').addEventListener('keydown', e => { if (e.key === 'Enter') startGame(); });
  $('#btnRestart').onclick = () => { $('#gameOver').classList.add('hidden'); showPanel('away'); updateUI(); };
  $('#arrivalName').addEventListener('input', () => { $('#btnWelcome').disabled = !$('#arrivalName').value.trim(); });
  $('#btnWelcome').onclick = welcomeDog;

  $('#shopTabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { shopTab = b.dataset.tab; sfx('click'); renderShop(); } });
  $('#shopList').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.buy) buy(b.dataset.buy);
    else if (b.dataset.equip) { const it = ITEM[b.dataset.equip]; if (!hasDog()) { toast('Primero necesitas un perro.'); return; } S.equip[it.slot] = it.id; sfx('click'); save(); renderShop(); updateUI(); }
    else if (b.dataset.unequip) { S.equip[b.dataset.unequip] = null; sfx('click'); save(); renderShop(); updateUI(); }
  });
  $('#btnCloseShop').onclick = () => $('#shop').classList.add('hidden');

  $('#btnSound').onclick = () => {
    soundOn = !soundOn; localStorage.setItem('huellitas-sound', soundOn ? 'on' : 'off');
    $('#btnSound').textContent = soundOn ? '🔊' : '🔇'; sfx('click');
  };
  $('#wxChip').onclick = () => {
    const [ic, lbl] = WX_LABEL[WX.kind] || WX_LABEL.clear;
    const st = { spring: 'primavera', summer: 'verano', autumn: 'otoño', winter: 'invierno' }[seasonOf(madrid())];
    toast(`${ic} Madrid: ${lbl.toLowerCase()}, ${Math.round(WX.temp)} °C. Estamos en ${st}.${WX.ok ? '' : ' (sin conexión: clima aproximado)'}`, 3500);
  };
  $('#btnMenu').onclick = () => {
    let html = '';
    if (hasDog() && S.stage > 0) {
      const next = S.stage < 4 ? `<br>Siguiente fase (${STAGE_WORDS[S.stage + 1]}) en el nivel ${GROW_LEVEL[S.stage + 1]}` : '';
      html = `<b>${displayName()}</b> (${stageName()})<br>Nivel ${S.level} · Edad: ${fmtAge()}<br>Afinidad: ${Math.round(S.affinity)} (${affLabel(S.affinity)})<br>` +
        `Pasos hoy: ${S.stepsToday} / ${STEP_GOAL} · Total: ${S.stepsTotal}${next}`;
    } else html = hasDog() ? 'Aún está dormido en su cesta.' : 'No hay ningún perro en casa ahora mismo.';
    if (S.history.length) html += '<h3>Perros que vivieron contigo</h3><ul class="hist">' + S.history.slice().reverse().map(h =>
      `<li><b>${h.name || '—'}</b> · ${BREEDS[h.species] ? BREEDS[h.species].label : ''} · Nv. ${h.level} · ${fmtAge(h.born, h.left)}</li>`).join('') + '</ul>';
    $('#menuInfo').innerHTML = html;
    $('#menu').classList.remove('hidden');
  };
  $('#btnCloseMenu').onclick = () => $('#menu').classList.add('hidden');
  $('#btnHelp').onclick = () => $('#help').classList.remove('hidden');
  $('#btnCloseHelp').onclick = () => $('#help').classList.add('hidden');
  $('#btnReset').onclick = () => {
    if (!confirm('¿Seguro que quieres empezar de cero? Perderás a tu perro, tus monedas y tus cosas.')) return;
    localStorage.removeItem(SAVE_KEY); S = null; MG = null;
    $('#menu').classList.add('hidden'); resetStartScreen();
  };

  window.addEventListener('devicemotion', onMotion);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (S && hasDog()) S.lastSeen = Date.now(); save(); }
    else { tick(); fetchWeather(); }
  });
  window.addEventListener('pagehide', save);
  window.addEventListener('resize', resize);
}

/* ---------------- Inicio ---------------- */
function init() {
  resize();
  buildStats();
  bind();
  $('#btnSound').textContent = soundOn ? '🔊' : '🔇';
  loadWxCache();
  fetchWeather();
  setInterval(fetchWeather, 15 * 60e3);
  S = load();
  if (S) {
    $('#startScreen').classList.add('hidden');
    tick(); updateUI();
    resumeWalk();
  }
  setInterval(tick, 1000);
  requestAnimationFrame(frame);
}
init();
