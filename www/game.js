'use strict';
/* =========================================================
   Pupkin — mascota virtual de perros
   dogs.js: razas y dibujo · scene.js: escenario, hora y clima de Madrid
   shop.js: tienda · minigames.js: minijuegos
   ========================================================= */

const SAVE_KEY = 'huellitas-save-v2';
const OLD_SAVE_KEY = 'huellitas-save-v1';
const MAX_OFFLINE_MIN = 10 * 24 * 60;
const GROW_LEVEL = { 2: 5, 3: 12, 4: 25 };
const STEP_GOAL = 3000;
const LONELY_AFTER_H = 10;
// pase lo que pase, no se va hasta llevar estos días sin que le hagas ningún caso
const LEAVE_AFTER_MS = 4 * 24 * 3600e3;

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
    history: [], away: null, lastVisitDay: '', lastVisitTs: 0, streak: 0, stepCoin: 0, family: [], unlocked: {}, games: 0,
    famLive: 1, // la familia también vive (en partidas anteriores estaba congelada)
    stats: {}, ach: {}, hints: {}, // contadores y logros del jugador: no se pierden aunque cambie el perro
  };
}
const FAMILY_MAX = 4;
const randomSex = () => Math.random() < 0.5 ? 'm' : 'f';
function dogFields(species, name, sex) {
  const now = Date.now();
  return {
    species, name: name || '', sex: sex || randomSex(), stage: 0, hatch: 0, born: now, lastUpdate: now, lastSeen: now, lastCare: now,
    rng: Math.floor(Math.random() * 2 ** 32), poopAt: 0, sickAt: 0,
    sleepWhy: '', awakeUntil: 0, lastLitter: 0, tricks: {}, trickT: {},
    hunger: 80, happy: 80, energy: 90, hygiene: 100, health: 100, fitness: 70, affinity: 25,
    level: 1, xp: 0, poops: 0, digest: 0, petAff: 0, petDay: '',
    sleeping: false, sick: false, awakeOverride: false, warnedAt: 0,
    stepsToday: 0, stepsDay: todayKey(), stepsTotal: 0, goalDone: false,
  };
}
// saca los datos del perro activo (para guardarlo en la familia)
function dogData(s = S) { const o = {}; for (const k of Object.keys(dogFields('labrador', ''))) o[k] = s[k]; o.equip = Object.assign(noEquip(), s.equip); return o; }
const noEquip = () => ({ collar: null, coat: null, head: null });
const sexIcon = sx => sx === 'f' ? '♀' : '♂';
const sexWord = sx => sx === 'f' ? tx('hembra') : tx('macho');
function randomBreed(except) {
  const ids = PURE_IDS.filter(id => id !== except);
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
      if (s.species && !ensureBreed(s.species)) s.species = null;
      if (s.species && !s.sex) s.sex = randomSex();
      if (!s.lastCare) s.lastCare = s.lastSeen || Date.now();
      s.family = (s.family || []).filter(f => ensureBreed(f.species))
        .map(f => Object.assign(dogFields(f.species, f.name, f.sex), { equip: noEquip() }, f, d.famLive ? {} : { lastUpdate: Date.now() }));
      seedStats(s);
      s.tricks = s.tricks || {}; s.trickT = s.trickT || {}; s.unlocked = s.unlocked || {};
      for (const h of s.history) ensureBreed(h.species);
      if (s.away && s.away.species) ensureBreed(s.away.species);
      if (!s.species && !s.away) return null;
      return s;
    }
    // migración desde la versión anterior
    const o = JSON.parse(localStorage.getItem(OLD_SAVE_KEY));
    if (o && o.v === 1 && BREEDS[o.species]) {
      const s = Object.assign(newOwner(), dogFields(o.species, o.name), o, { v: 2, affinity: 50, lastSeen: Date.now(), lastCare: Date.now() });
      if (o.alive === false) toAway(s, 'health');
      delete s.alive;
      localStorage.removeItem(OLD_SAVE_KEY);
      return s;
    }
  } catch (e) { /* partida corrupta: se empieza de nuevo */ }
  return null;
}
/* --- Contadores para los logros (achievements.js) --- */
const bump = (k, n = 1) => { S.stats[k] = (S.stats[k] || 0) + n; };
// número de día (de Madrid) para contar rachas
const dayNum = (ts = Date.now()) => { const m = madrid(ts); return Math.round(Date.UTC(m.y, m.mo - 1, m.d) / 864e5); };
// partidas anteriores a los logros: se aprovecha lo que ya estaba guardado
function seedStats(s) {
  if (s.stats.seeded) return;
  Object.assign(s.stats, { seeded: 1, steps: s.stepsTotal || 0, bestDay: s.stepsToday || 0 });
  if (s.streak && s.lastVisitTs) Object.assign(s.stats, { streak: s.streak, careDay: dayNum(s.lastVisitTs) });
}
// el jugador ha cuidado a su perro: cuenta para que no se vaya y para la racha de días
function cared() {
  S.lastCare = Date.now();
  const d = dayNum(), last = S.stats.careDay || 0;
  if (d <= last) return;
  S.stats.streak = d === last + 1 ? (S.stats.streak || 0) + 1 : 1;
  S.stats.careDay = d;
}
const careStreak = () => dayNum() - (S.stats.careDay || 0) <= 1 ? S.stats.streak || 0 : 0;
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const stageName = () => breedStageName(S.species, S.stage);
const displayName = () => S.name || stageName();
function gearFor(eq = S && S.equip) {
  const o = {};
  for (const slot of ['collar', 'coat', 'head']) { const id = eq && eq[slot]; if (id && ITEM[id]) o[slot] = ITEM[id].gear; }
  return o;
}
const coatItem = () => S && S.equip.coat ? ITEM[S.equip.coat] : null;
const toyCount = () => TOY_IDS.filter(id => S.owned[id]).length;
const decorCount = () => DECOR_IDS.filter(id => S.owned[id]).length;

/* ---------------- Afinidad ---------------- */
const AFF_LEVELS = [[80, 'Inseparable'], [60, 'Compañero'], [40, 'Amigo'], [20, 'Tímido'], [0, 'Desconfiado']].map(([a, b]) => [a, tx(b)]);
const affLabel = a => AFF_LEVELS.find(([min]) => a >= min)[1];
function addAffinity(n) {
  if (!hasDog()) return;
  cared(); // solo la llaman los cuidados del jugador
  S.affinity = clamp(S.affinity + n);
}
// probabilidad de que obedezca: total a partir de 40 de afinidad
const obeyChance = () => S.affinity >= 40 ? 1 : 0.35 + 0.65 * S.affinity / 40;
function obeys(what) {
  if (Math.random() < obeyChance()) return true;
  const msgs = [tx('{name} te ignora y se pone a olfatear.', { name: displayName() }), tx('{name} no te hace caso…', { name: displayName() }), tx('{name} se hace el despistado.', { name: displayName() })];
  toast(`${msgs[Math.floor(Math.random() * msgs.length)]} ${tx('Gana afinidad para que {what}.', { what: tx(what) })}`, 3000);
  sadFor(1400); sfx('no');
  return false;
}

/* ---------------- Clima ---------------- */
function wxEffects() {
  const coat = coatItem();
  const warm = coat && coat.warm, rainproof = coat && coat.rain;
  const e = { happy: 1, hygiene: 1, energy: 1, sick: 0, aff: 0 };
  const t = WX.temp, k = WX.kind;
  if (t < 8 && !warm) { e.happy *= 1.35; e.sick += 1; if (t < 4) e.aff -= 0.001; }
  if ((k === 'rain' || k === 'storm' || k === 'drizzle') && !rainproof && !S.sleeping) e.hygiene *= k === 'drizzle' ? 1.3 : 1.7;
  if (k === 'storm') e.happy *= 1.3;
  if (k === 'snow') e.happy *= 0.8;
  if (t > 30 && !S.owned.piscina) { e.energy *= S.owned.fuente ? 1.12 : 1.3; e.happy *= 1.15; }
  return e;
}
function weatherAdvice() {
  if (!hasDog() || S.stage === 0) return '';
  const coat = coatItem();
  if (WX.temp < 8 && !(coat && coat.warm)) return '🥶 ' + tx('Hace {n}° en Madrid: ¡ponle un abrigo!', { n: Math.round(WX.temp) });
  if (['rain', 'storm', 'drizzle'].includes(WX.kind) && !(coat && coat.rain)) return '🌧️ ' + tx('Llueve: con chubasquero no se pondrá perdido.');
  if (WX.kind === 'storm') return '⛈️ ' + tx('Hay tormenta y le dan miedo los truenos. ¡Acarícialo!');
  if (WX.temp > 30 && !S.owned.piscina) return '🥵 ' + tx('Hace mucho calor: se cansa antes.');
  return '';
}

/* ---------------- Simulación ---------------- */
function nightAt(ts) { const h = madrid(ts).h; return h < 7 || h >= 22; }
// no se duerme en mitad de un minijuego, un entrenamiento o un paseo
const busyNow = () => !!((typeof MG !== 'undefined' && MG) || T.running || (S && S.walk));
const together = () => typeof FR !== 'undefined' && FR.state === 'on' && FR.peers.size > 0;

// Azar de la partida (mulberry32): la semilla se guarda, así la previsión de los avisos
// (notify.js) y lo que pasa de verdad con la app cerrada coinciden.
function rnd() {
  S.rng = ((S.rng || 1) + 0x6D2B79F5) >>> 0;
  let t = S.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// suceso al azar que ocurre de media cada `mean` minutos, sin depender del tamaño del paso:
// S[key] es la cuenta atrás (0 = sin sortear)
function chance(key, m, mean) {
  if (!(S[key] > 0)) S[key] = -Math.log(1 - rnd()) + 1e-9;
  S[key] -= m / mean;
  if (S[key] > 0) return false;
  S[key] = 0;
  return true;
}

function stepSim(m, ts, seenAt, live) {
  if (!hasDog() || S.stage === 0) return;
  const night = nightAt(ts);
  const old = S.stage === 4;
  const wx = S.resting ? { happy: 1, hygiene: 1, energy: 1, sick: 0, aff: 0 } : wxEffects(); // los que no controlas se resguardan del tiempo
  // juguetes y un jardín decorado hacen que se aburra menos
  const toys = (1 - Math.min(0.36, 0.05 * Math.max(0, toyCount() - 1))) * (1 - Math.min(0.15, 0.025 * decorCount()));
  const feeder = (S.owned.comedero ? 0.75 : 1) * (S.owned.kong ? 0.92 : 1);
  const house = S.owned.caseta ? 0.85 : 1;
  // al llegar la noche se va a dormir (si lo despiertas, aguanta un rato y vuelve a la cama)
  if (S.awakeUntil && (ts > S.awakeUntil || !night)) S.awakeUntil = 0;
  if (night && !S.sleeping && !S.awakeUntil && !(live && busyNow())) { S.sleeping = true; S.sleepWhy = 'night'; }
  if (S.sleeping) {
    S.hunger -= 0.07 * m * feeder; S.happy -= 0.04 * m; S.hygiene -= 0.05 * m * house; S.fitness -= 0.01 * m;
    S.energy += (old ? 0.7 : 0.9) * (S.owned.cama_real ? 1.6 : S.owned.cama ? 1.35 : 1) * (S.owned.peluche ? 1.12 : 1) * m;
    if (S.energy >= 100) S.energy = 100;
    // se despierta por la mañana (si ha descansado) o cuando recupera toda la energía
    if (!night && (S.energy >= 100 || (S.sleepWhy === 'night' && S.energy >= 45))) { S.sleeping = false; S.sleepWhy = ''; }
  } else {
    S.hunger -= 0.18 * m * feeder; S.happy -= 0.15 * m * toys * wx.happy;
    S.energy -= (old ? 0.17 : 0.14) * m * wx.energy;
    S.hygiene -= (0.14 * wx.hygiene + 0.2 * S.poops) * m * house;
    S.fitness -= (old ? 0.045 : 0.035) * m;
    S.xp += 0.12 * m;
    if (S.energy <= 0) { S.energy = 0; if (!(live && busyNow())) { S.sleeping = true; S.sleepWhy = 'tired'; } }
    // con un amigo de visita se lo pasa en grande (y se cansa un poco más)
    if (live && together()) { S.happy += 0.35 * m; S.energy -= 0.05 * m; S.affinity += 0.01 * m; }
  }
  if (S.poops >= 2) S.happy -= 0.1 * m;
  if (S.fitness < 20) S.happy -= 0.05 * m;
  if (S.owned.robot && S.poops >= 2) S.poops = 0; // el robot limpiador no deja que se acumulen

  if (S.digest > 0 && !S.sleeping && chance('poopAt', m, 45)) { S.digest--; S.poops = Math.min(4, S.poops + 1); }
  if (!S.sick && (S.poops >= 3 || S.hygiene < 20 || S.hunger < 10 || S.fitness < 8 || wx.sick) && chance('sickAt', m, wx.sick && S.poops < 3 && S.hygiene >= 20 ? 600 : 90)) S.sick = true;
  normalize();

  // El descuido se nota poco a poco, en días y no en horas; de noche, la mitad.
  const slow = night ? 0.5 : 1;

  // salud
  let dh = 0;
  if (S.hunger <= 0) dh -= 0.008 * slow;
  if (S.happy <= 0) dh -= 0.003 * slow;
  if (S.hygiene <= 0) dh -= 0.003 * slow;
  if (S.sick) dh -= 0.004 * slow;
  if (dh === 0 && S.hunger > 40 && S.happy > 40 && S.hygiene > 30 && S.fitness >= 20) dh = S.fitness > 70 ? 0.4 : 0.3;
  S.health = clamp(S.health + dh * m);

  // afinidad: se pierde si lo descuidas o no lo visitas
  let da = wx.aff * slow;
  if (S.hunger < 20) da -= 0.004 * slow;
  if (S.happy < 20) da -= 0.004 * slow;
  if (S.hygiene < 15) da -= 0.002 * slow;
  if (S.sick) da -= 0.002 * slow;
  if ((!live || document.hidden) && ts - seenAt > LONELY_AFTER_H * 3600e3) da -= 0.009 * slow;
  if (da === 0 && !S.sleeping && S.hunger > 60 && S.happy > 60 && S.hygiene > 50) da = 0.002;
  S.affinity = clamp(S.affinity + da * m);
}

// se va si ha perdido toda la afinidad o la salud, pero nunca antes de LEAVE_AFTER_MS sin cuidados
const wantsToLeave = ts => (S.affinity <= 0 || S.health <= 0) && ts - (S.lastCare || S.lastSeen || 0) >= LEAVE_AFTER_MS;

function simulate(mins, endTs, live) {
  let ts = endTs - mins * 60000;
  const seenAt = S.lastSeen;
  while (mins > 0 && hasDog()) {
    const st = Math.min(1, mins);
    ts += st * 60000;
    stepSim(st, ts, seenAt, live);
    if (wantsToLeave(ts)) { toAway(S, S.health <= 0 ? 'health' : 'affinity', ts); break; }
    mins -= st;
  }
  if (hasDog()) checkLevel(true);
}

// Los demás perros de la familia también viven: comen, se cansan, enferman y crecen como
// el que controlas. Comparten el jardín (y sus cacas). No se van mientras no los controles.
function asFamilyDog(f, fn) {
  const real = S, flash = A.flashUntil, parts = A.particles.slice();
  S = Object.assign({}, real, f, { poops: real.poops, away: null, walk: null, resting: true });
  try {
    fn();
    Object.assign(f, dogData());
    real.poops = S.poops; real.coins = S.coins;
  } finally { S = real; A.flashUntil = flash; A.particles = parts; }
}
function simFamily(now, seenAt, live) {
  for (const f of S.family) {
    const mins = Math.min(MAX_OFFLINE_MIN, (now - f.lastUpdate) / 60000);
    f.lastUpdate = now;
    if (!(mins > 0) || f.stage === 0) continue;
    const wasSick = f.sick, step = mins > 120 ? 5 : 1;
    asFamilyDog(f, () => {
      let left = mins, ts = now - mins * 60000;
      while (left > 0) { const st = Math.min(step, left); ts += st * 60000; stepSim(st, ts, seenAt, live); left -= st; }
      checkLevel(true);
    });
    if (live && f.sick && !wasSick) toast('🤒 ' + tx('{name} se ha puesto malito. ¡Tócalo para cuidarlo!', { name: f.name }), 4000);
  }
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
  const wasAsleep = S.sleeping;
  simFamily(now, S.lastSeen, !offline);
  simulate(Math.min(mins, MAX_OFFLINE_MIN), now, !offline);
  if (!offline && hasDog() && S.stage > 0 && wasAsleep !== S.sleeping) {
    if (S.sleeping) {
      toast(S.sleepWhy === 'night' ? '🌙 ' + tx('Es de noche: {name} se va a su cojín a dormir.', { name: displayName() }) : '💤 ' + tx('{name} se ha quedado sin energía y se ha dormido.', { name: displayName() }), 3500);
      if (panel === 'walk') endWalk(); else if (panel !== 'actions' && panel !== 'friends') showPanel('actions');
    } else toast('☀️ ' + tx('¡{name} se ha despertado con energía!', { name: displayName() }), 3000);
    updateUI();
  }
  if (S.stage === 0 && !S.away) { S.hatch += mins * 60 / 90; if (S.hatch >= 1) hatch(); }
  if (!document.hidden) S.lastSeen = now;
  if (S.away) { save(); tick(); return; }
  if (offline && S.stage > 0) {
    const notes = [];
    if (S.poops > before.poops) notes.push(tx('ha hecho caquita'));
    if (S.sick && !before.sick) notes.push(tx('se ha puesto malito'));
    if (S.hunger < 30) notes.push(tx('tiene hambre'));
    if (S.happy < 30) notes.push(tx('se siente solo'));
    if (S.affinity < before.aff - 2) notes.push(tx('está algo dolido contigo'));
    toast(tx('Mientras no estabas, {name} {what}.', { name: displayName(), what: notes.length ? notes.join(', ') : tx('te ha echado de menos') }), 4000);
  }
  if (S.stage > 0 && S.affinity < 15 && now - S.warnedAt > 20 * 60e3) {
    S.warnedAt = now;
    setTimeout(() => toast('⚠️ ' + tx('{name} está pensando en irse. ¡Cuídalo y juega con él!', { name: displayName() }), 4000), offline ? 4200 : 0);
  }
  save();
  updateUI();
}

function dailyVisit(now) {
  const key = todayKey();
  if (S.lastVisitDay === key) return;
  const consecutive = S.lastVisitTs && now - S.lastVisitTs < 48 * 3600e3;
  S.streak = consecutive ? S.streak + 1 : 1;
  const coins = 10 + Math.min(5, S.streak - 1) * 2 + (S.owned.estatua ? 15 : 0);
  S.coins += coins;
  S.lastVisitDay = key; S.lastVisitTs = now;
  if (hasDog() && S.stage > 0) S.affinity = clamp(S.affinity + 1.5); // abrir la app no cuenta como cuidarlo
  if (S.owned.huerto) { S.inv.zanahoria = (S.inv.zanahoria || 0) + 1; setTimeout(() => toast(tx('🥕 ¡El huerto te da una zanahoria!')), 8000); }
  setTimeout(() => toast('🎁 ' + tx('Visita diaria: +{n} 🪙', { n: coins }) + (S.streak > 1 ? ' ' + tx('(racha de {n} días)', { n: S.streak }) : ''), 3000), 4500);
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
      ? tx('{name} ya es un abuelito. ¡Toda una vida de cuidados!', { name: S.name || tx('Tu perro') })
      : tx('¡{name} ha crecido! Ahora es {stage}.', { name: S.name || tx('Tu perro'), stage: STAGE_WORDS[S.stage] }), 4000);
  } else if (!silent) {
    sfx('level'); burst('star', 6);
    toast(tx('¡Sube a nivel {n}! +{c} 🪙', { n: S.level, c: 5 + S.level }));
  }
}

function hatch() {
  S.stage = 1; S.hatch = 1;
  S.born = Date.now(); S.lastUpdate = Date.now();
  A.flashUntil = performance.now() + 900;
  A.happyUntil = performance.now() + 3000;
  burst('heart', 8); sfx('evolve');
  toast(tx('¡{name} se ha despertado! Aún no te conoce: gánate su confianza.', { name: S.name }), 4500);
  updateUI();
}

/* ---------------- Acciones ---------------- */
function canAct(needAwake = true) {
  if (!hasDog()) return false;
  if (S.stage === 0) { toast(tx('¡Toca la cesta para despertarlo!')); return false; }
  if (needAwake && S.sleeping) { toast(tx('Shhh… está durmiendo.')); return false; }
  return true;
}
const happyFor = ms => { A.happyUntil = performance.now() + ms; };
const sadFor = ms => { A.sadUntil = performance.now() + ms; };

const FOOD_MAIN = { hunger: 25, happy: 3, aff: 0.5, xp: 4 };
function feed(id) {
  if (!canAct()) return;
  const fx = id === 'main' ? FOOD_MAIN : ITEM[id].fx;
  if (id !== 'main' && !(S.inv[id] > 0)) { toast(tx('No te quedan. ¡Cómpralo en la tienda!')); openShop('food'); return; }
  if (fx.hunger > 10 && S.hunger >= 95) { toast(tx('¡No tiene hambre!')); sadFor(1200); sfx('no'); return; }
  if (id !== 'main') S.inv[id]--;
  S.hunger += fx.hunger || 0; S.happy += fx.happy || 0; S.health += fx.health || 0;
  S.hygiene += fx.hygiene || 0; S.fitness += fx.fitness || 0; S.energy += fx.energy || 0;
  addAffinity(S.hunger < 60 ? fx.aff : fx.aff * 0.5);
  addXP(fx.xp || 0);
  S.digest += 1; bump('meals');
  normalize();
  A.eating = { kind: id === 'main' ? 'main' : ITEM[id].draw || { galletas: 'treat', pastel: 'cake' }[id] || 'main', t0: performance.now() };
  A.targetX = A.x;
  happyFor(2200); sfx('eat');
  if (fx.aff >= 2) burst('heart', Math.round(fx.aff));
  showPanel('actions'); updateUI();
}

/* --- Limpieza: bañarlo o recoger sus cacas --- */
function bathe() {
  if (!canAct(false)) return;
  if (S.sleeping) { toast(tx('Está durmiendo. Báñalo cuando se despierte.')); return; }
  if (S.hygiene > 90) { toast(tx('¡Ya está limpio y oliendo bien!')); return; }
  if (!obeys('se deje bañar')) return;
  S.hygiene = 100; S.happy = clamp(S.happy + 4); addXP(3); addAffinity(0.6); bump('baths');
  A.bathUntil = performance.now() + 3200; A.targetX = A.x;
  burst('bubble', 16); happyFor(3200); sfx('clean');
  toast(S.poops ? tx('¡Bañado! Pero aún quedan cacas en el jardín…') : tx('¡Bañado y oliendo a limpio!'));
  showPanel('actions'); updateUI();
}
function scoop() {
  if (!canAct(false)) return;
  if (!S.poops) { toast(tx('No hay ninguna caca que recoger. ¡Jardín impecable!')); return; }
  const n = S.poops;
  for (let i = 0; i < n; i++) { const [x, y] = POOP_SLOTS[i]; for (let k = 0; k < 4; k++) A.particles.push({ type: 'star', x: x + Math.random() * 16 - 8, y: y - 8, vx: Math.random() * 30 - 15, vy: -30 - Math.random() * 20, life: 0.9 }); }
  A.scoop = { t0: performance.now(), slots: POOP_SLOTS.slice(0, n) };
  S.poops = 0; S.happy = clamp(S.happy + 3); cared(); bump('poops', n); addXP(2);
  sfx('clean');
  toast(n === 1 ? tx('¡Caca recogida!') + ' 🧹' : tx('¡{n} cacas recogidas!', { n }) + ' 🧹');
  showPanel('actions'); updateUI();
}

const MED_PRICE = 15; // la medicina del veterinario no es gratis
function medicine() {
  if (!canAct(false)) return;
  if (!S.sick) { toast(tx('No está enfermo… ¡y no le gusta la medicina!')); S.happy = clamp(S.happy - 5); sadFor(1500); sfx('no'); updateUI(); return; }
  if (S.coins < MED_PRICE) {
    toast(tx('La medicina cuesta {p} 🪙 y tienes {n}. Gana monedas con los minijuegos, entrenando o paseando.', { p: MED_PRICE, n: S.coins }), 4000);
    sfx('no'); return;
  }
  S.coins -= MED_PRICE;
  S.sick = false; S.health = clamp(S.health + 20); addAffinity(1); bump('cures');
  burst('star', 5); sfx('level');
  toast(tx('¡Se siente mucho mejor!') + ` −${MED_PRICE} 🪙`);
  save(); updateUI();
}

function lights() {
  if (!canAct(false)) return;
  if (!S.sleeping && S.energy > 60 && !obeys('se vaya a dormir cuando se lo pides')) return;
  S.sleeping = !S.sleeping;
  if (S.sleeping) { S.sleepWhy = 'manual'; S.awakeUntil = 0; toast(tx('Buenas noches… se va a su cojín.')); if (panel === 'walk') endWalk(); }
  else {
    S.sleepWhy = '';
    if (nightAt(Date.now())) { S.awakeUntil = Date.now() + 30 * 60e3; toast(tx('Se ha despertado, pero es de noche: en un rato volverá a dormirse.'), 3200); }
    else if (S.energy < 40) toast(tx('Se ha despertado con sueño…'));
    if (S.energy < 40) { S.happy = clamp(S.happy - 5); sadFor(1500); }
    else if (!nightAt(Date.now())) toast(tx('¡Buenos días!'));
  }
  sfx('click'); updateUI();
}

/* --- Entrenamiento de trucos: ver tricks.js --- */
const T = { trick: null, tries: 0, xp: 0, pos: 0, dir: 1, speed: 1.4, running: false, last: 0 };
function trainLoop(now) {
  if (!T.running) return;
  const dt = Math.min(50, now - T.last); T.last = now;
  T.pos += T.dir * T.speed * dt / 10;
  if (T.pos >= 100) { T.pos = 100; T.dir = -1; }
  if (T.pos <= 0) { T.pos = 0; T.dir = 1; }
  $('#trainMark').style.left = T.pos + '%';
}
/* ---------------- Podómetro ----------------
   En el APK de Android se usa el contador de pasos por hardware (plugin nativo
   StepCounter y su servicio WalkService): sigue contando con la pantalla bloqueada
   o la app cerrada, y al volver se suman los pasos del paseo. En el navegador se usa el acelerómetro,
   que solo cuenta con la app abierta. */
const STEP = { avg: 9.8, last: 0, above: false, sensor: false, wakeLock: null, permAsked: false, native: false };
const NATIVE_STEPS = !!(window.Capacitor && typeof window.Capacitor.nativePromise === 'function' &&
  (window.Capacitor.PluginHeaders || []).some(h => h.name === 'StepCounter'));
const stepPlugin = (method, args = {}) => window.Capacitor.nativePromise('StepCounter', method, args);
// arranca el servicio que cuenta con el móvil bloqueado (fresh: paseo nuevo, desde 0)
const startStepService = fresh => stepPlugin('start', {
  fresh, title: '🐾 ' + tx('Paseando con {name}', { name: displayName() }), text: tx('{n} pasos'), channel: tx('Pasear'),
});
function stopStepService() { if (NATIVE_STEPS) stepPlugin('stop').catch(() => {}); }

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
  S.affinity = clamp(S.affinity + 0.005 * n); S.lastCare = Date.now();
  if (S.stepsToday >= 100) cared(); // unos pasos sueltos no cuentan para la racha
  bump('steps', n); S.stats.bestDay = Math.max(S.stats.bestDay || 0, S.stepsToday);
  if (['rain', 'storm', 'drizzle'].includes(WX.kind)) bump('rainSteps', n);
  S.xp += 0.05 * n;
  S.stepCoin += n;
  while (S.stepCoin >= 100) { S.stepCoin -= 100; S.coins++; }
  A.walkUntil = performance.now() + 1300;
  if (Math.floor(before / 50) !== Math.floor(S.stepsToday / 50)) { checkLevel(false); save(); }
  if (Math.floor(before / 500) !== Math.floor(S.stepsToday / 500)) { burst('heart', 3); toast(tx('¡{n} pasos hoy!', { n: Math.floor(S.stepsToday / 500) * 500 })); }
  if (!S.goalDone && S.stepsToday >= STEP_GOAL) {
    S.goalDone = true; addXP(40); S.happy = clamp(S.happy + 20); S.coins += 30; addAffinity(4);
    burst('star', 10); sfx('evolve');
    toast(tx('¡Objetivo diario de {n} pasos cumplido! +40 EXP, +30 🪙', { n: STEP_GOAL }), 3500);
  }
  if (panel === 'walk') updateWalkUI();
}

// lee el total del contador de hardware y suma la diferencia desde la última lectura
let pollingSteps = false;
async function pollNativeSteps() {
  if (STEP.native && !(S && S.walk)) { STEP.native = false; stopStepService(); } // el perro se ha ido o se ha reiniciado
  if (!STEP.native || pollingSteps) return;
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
        if (d >= 30) toast('👣 ' + tx('+{n} pasos mientras tenías el móvil bloqueado. ¡Buen paseo!', { n: d }), 3500);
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
  if (S.energy < 10) { toast(tx('Está demasiado cansado para pasear.')); sadFor(1200); return; }
  if (!obeys('se deje poner la correa')) return;
  S.walk = { steps: 0, last: null, since: Date.now() };
  STEP.native = false;
  if (NATIVE_STEPS) {
    try {
      const r = await startStepService(true);
      if (r && r.available && r.granted) { STEP.native = true; S.walk.last = 0; }
      else if (r && r.available) toast(tx('Sin permiso de «Actividad física» solo contará pasos con la pantalla encendida.'), 4000);
    } catch (e) { /* sin plugin */ }
  }
  if (!STEP.native) await enableMotion();
  save();
  showPanel('walk');
  updateWalkUI();
  if (!STEP.native) {
    try { if (navigator.wakeLock) STEP.wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { /* sin wake lock */ }
    setTimeout(() => {
      if (panel === 'walk' && !STEP.sensor) $('#walkText').textContent = tx('No se detecta sensor de movimiento en este dispositivo.');
    }, 2500);
  }
}
async function endWalk() {
  if (STEP.wakeLock) { STEP.wakeLock.release().catch(() => {}); STEP.wakeLock = null; }
  await pollNativeSteps();
  const n = S.walk ? S.walk.steps : 0;
  S.walk = null; STEP.native = false; stopStepService();
  if (n > 0) { happyFor(1500); addAffinity(Math.min(5, n / 200)); toast(tx('Paseo terminado: {n} pasos. ¡Qué bien le ha sentado!', { n })); }
  save(); showPanel('actions'); updateUI();
}
// al abrir la app con un paseo a medias, se retoma
async function resumeWalk() {
  if (!S || !S.walk || !hasDog()) { stopStepService(); return; }
  if (NATIVE_STEPS) {
    try { const r = await startStepService(false); STEP.native = !!(r && r.available && r.granted); } catch (e) { STEP.native = false; }
  }
  showPanel('walk'); updateWalkUI();
  pollNativeSteps();
}
function updateWalkUI() {
  $('#walkSteps').textContent = S.walk ? S.walk.steps : 0;
  $('#todaySteps').textContent = S.stepsToday;
  $('#goalFill').style.width = Math.min(100, S.stepsToday / STEP_GOAL * 100) + '%';
  $('#walkText').textContent = performance.now() < A.walkUntil
    ? tx('¡{name} camina contigo!', { name: displayName() })
    : STEP.native ? tx('Puedes bloquear el móvil: los pasos se sumarán al volver.') : tx('Lleva el móvil contigo y camina…');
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
const POOP_SLOTS = [[172, GROUND + 30], [214, GROUND + 26], [146, GROUND + 34], [190, GROUND + 14]];
const BED_X = 116; // cojín donde duerme
function drawPoops(n, t, slots = POOP_SLOTS) {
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
function drawYardItems(t) {
  // cuenco (o comedero automático)
  const bx = 78, by = GROUND + 10;
  E(bx, by + 4, 15, 3, 'rgba(0,0,0,0.15)');
  if (S.owned.comedero) {
    path(() => g.rect(bx - 6, by - 20, 12, 16), 'rgba(200,230,245,0.8)', INK, 1.1);
    for (let i = 0; i < 5; i++) E(bx - 3 + (i % 3) * 3, by - 8 - Math.floor(i / 3) * 3, 1.8, 1.4, '#a0612b');
  }
  path(() => { g.moveTo(bx - 13, by - 4); g.lineTo(bx + 13, by - 4); g.lineTo(bx + 10, by + 4); g.lineTo(bx - 10, by + 4); g.closePath(); }, '#a82c3c', INK, 1.6);
  g.fillStyle = 'rgba(50,10,30,0.3)'; g.fillRect(bx + 2, by - 3, 8, 7);
  E(bx, by - 4, 13, 2.6, '#8a5a2a', 0, INK, 1);
  if (hasDog() && S.hunger > 50) for (const [a, b] of [[-5, -5], [0, -6], [5, -5], [-2, -4.5]]) E(bx + a, by + b, 2.4, 1.6, '#a0612b');
  // juguetes que tiene
  drawDecor(t);
  drawLuxury(t);
  drawBed(t);
  const spots = { pelota: [88, GROUND + 32], cuerda: [236, GROUND + 36], patito: [258, GROUND + 26], hueso_goma: [118, GROUND + 34], frisbee: [292, GROUND + 32],
    palo: [36, GROUND + 30], calcetin: [204, GROUND + 35], pelota_pinchos: [62, GROUND + 34], kong: [176, GROUND + 36], peluche: [152, GROUND + 9] };
  for (const [id, [x, y]] of Object.entries(spots)) {
    if (!S.owned[id]) continue;
    E(x, y + 3, 7, 2, 'rgba(0,0,0,0.13)');
    if (id === 'pelota') { E(x, y, 5, 5, radial(x, y, 5, '#efff7a', '#c5d82a'), 0, INK, 1); path(() => g.arc(x - 5, y, 4, -1, 1), null, '#fff', 1); }
    else if (id === 'frisbee') { E(x, y, 9, 3, '#e63946', 0, INK, 1); E(x, y - 0.8, 5, 1.4, 'rgba(255,255,255,0.35)'); }
    else if (id === 'hueso_goma') drawBoneItem(x, y, 0.6, 0.3);
    else if (id === 'cuerda') { for (let i = 0; i < 4; i++) E(x - 6 + i * 4, y - Math.sin(i) * 1.5, 2.6, 2, i % 2 ? '#e63946' : '#f2f0e6', i, INK, 0.6); E(x - 9, y, 2, 2.6, '#f2f0e6', 0, INK, 0.6); E(x + 9, y - 1, 2, 2.6, '#f2f0e6', 0, INK, 0.6); }
    else if (id === 'palo') { path(() => { g.moveTo(x - 12, y + 1); g.lineTo(x + 12, y - 2); }, null, INK, 4.4); path(() => { g.moveTo(x - 12, y + 1); g.lineTo(x + 12, y - 2); g.moveTo(x + 3, y - 1); g.lineTo(x + 7, y - 6); }, null, '#8a5a36', 2.4); }
    else if (id === 'calcetin') path(() => { g.moveTo(x - 9, y - 6); g.lineTo(x - 1, y - 6); g.lineTo(x - 1, y - 1); g.quadraticCurveTo(x + 9, y - 2, x + 9, y + 2); g.quadraticCurveTo(x + 7, y + 4, x - 4, y + 4); g.quadraticCurveTo(x - 9, y + 3, x - 9, y - 1); g.closePath(); }, '#efe3cc', INK, 1.2);
    else if (id === 'pelota_pinchos') { for (let k = 0; k < 10; k++) { const a = k * TAU / 10; line(x, y - 4, x + Math.cos(a) * 7.5, y - 4 + Math.sin(a) * 7.5, INK, 2.6); line(x, y - 4, x + Math.cos(a) * 7, y - 4 + Math.sin(a) * 7, '#7fbf5a', 1.5); } E(x, y - 4, 5, 5, '#7fbf5a', 0, INK, 1); }
    else if (id === 'kong') { path(() => { g.moveTo(x - 6, y + 2); g.quadraticCurveTo(x - 9, y - 4, x - 5, y - 6); g.quadraticCurveTo(x - 7, y - 11, x, y - 13); g.quadraticCurveTo(x + 7, y - 11, x + 5, y - 6); g.quadraticCurveTo(x + 9, y - 4, x + 6, y + 2); g.closePath(); }, '#c0283e', INK, 1.3); E(x, y - 13, 2.4, 1.2, '#2a1a1e'); }
    else if (id === 'peluche') { E(x, y, 10, 7, '#f4f0ff', 0, INK, 1.3); for (let k = 0; k < 6; k++) E(x - 7 + k * 3, y - 6 + (k % 2), 3, 3, '#f4f0ff', 0, INK, 0.8); E(x + 9, y - 4, 4, 4.5, '#2a1c2c', 0, INK, 1); E(x + 10, y - 5, 0.8, 0.8, '#fff'); line(x - 5, y + 6, x - 5, y + 9, INK, 2); line(x + 4, y + 6, x + 4, y + 9, INK, 2); }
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
    g.font = 'bold 6.5px "Trebuchet MS", Verdana, sans-serif'; g.fillStyle = INK; g.textAlign = 'center'; g.fillText(nm, 33, 180); g.textAlign = 'left';
  }
}

/* --- Decoración del jardín (tienda > Hogar) --- */
function drawDecor(t) {
  const o = S.owned;
  if (o.banderines) {
    const cols = ['#c0283e', '#e3b450', '#4f9a8e', '#efe3cc', '#5a3a72'];
    const pt = k => [96 + k * 118, 118 + Math.sin(k * Math.PI) * 14 + k * 8];
    path(() => { g.moveTo(96, 118); g.quadraticCurveTo(155, 140, 214, 126); }, null, INK, 1);
    for (let i = 0; i < 9; i++) { const [x, y] = pt((i + 0.5) / 9); path(() => { g.moveTo(x - 5, y); g.lineTo(x + 5, y); g.lineTo(x, y + 9); g.closePath(); }, cols[i % 5], INK, 1); }
  }
  if (o.farolillos) {
    path(() => { g.moveTo(72, 158); g.quadraticCurveTo(140, 172, 206, 156); }, null, INK, 1);
    for (let i = 0; i < 6; i++) { const k = (i + 0.5) / 6, x = 72 + k * 134, y = 158 + Math.sin(k * Math.PI) * 10 + 2; E(x, y + 4, 4.5, 5.5, ['#c0283e', '#e3b450', '#e8812a'][i % 3], 0, INK, 1.1); line(x - 3, y + 4, x + 3, y + 4, 'rgba(22,14,20,0.4)', 0.8); }
  }
  if (o.huerto) {
    path(() => g.rect(160, 190, 40, 9), '#4a2e26', INK, 1.2);
    for (let i = 0; i < 5; i++) { const x = 165 + i * 7.5; E(x, 189, 3, 4, i % 2 ? '#4f8a3a' : '#7fb05a', 0, INK, 0.7); if (i % 2) E(x, 192, 1.6, 2, '#e8812a'); }
  }
  if (o.altar) for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU, x = 300 + Math.cos(a) * 14, y = 220 + Math.sin(a) * 5, h = 5 + (i % 3) * 2;
    path(() => g.rect(x - 1.8, y - h, 3.6, h), '#efe3cc', INK, 0.9);
  }
  if (o.calabazas) for (const [x, y, k] of [[16, 224, 1], [30, 228, 0.75]]) {
    E(x, y, 9 * k, 7 * k, '#e8812a', 0, INK, 1.3);
    for (const d of [-4, 0, 4]) E(x + d * k, y, 2.6 * k, 7 * k, null, 0, 'rgba(120,40,0,0.45)', 0.8);
    line(x, y - 7 * k, x + 1.5, y - 10 * k, '#4f6a2e', 2);
    E(x - 3 * k, y - 1 * k, 1.4 * k, 1.6 * k, '#ffd36a'); E(x + 3 * k, y - 1 * k, 1.4 * k, 1.6 * k, '#ffd36a'); E(x, y + 3 * k, 3 * k, 1 * k, '#ffd36a');
  }
  if (o.gnomo) {
    const x = 132, y = 199;
    E(x, y + 1, 7, 2, 'rgba(22,14,20,0.25)');
    path(() => g.rect(x - 5, y - 9, 10, 9), '#3d5f8a', INK, 1.1);
    E(x, y - 12, 4.5, 4, '#f0c8a8', 0, INK, 1);
    path(() => { g.moveTo(x - 4, y - 10); g.quadraticCurveTo(x, y - 2, x + 4, y - 10); }, '#efe3cc', INK, 0.9);
    path(() => { g.moveTo(x - 5.5, y - 14); g.lineTo(x + 1, y - 27); g.lineTo(x + 5.5, y - 14); g.closePath(); }, '#c0283e', INK, 1.1);
  }
  if (o.fuente) {
    const x = 304, y = 206;
    E(x, y + 2, 16, 3, 'rgba(22,14,20,0.25)');
    path(() => g.rect(x - 3.5, y - 16, 7, 17), '#9a92a0', INK, 1.2);
    E(x, y - 17, 14, 4.5, '#9a92a0', 0, INK, 1.3); E(x, y - 17.5, 11, 2.8, '#6fb3c8');
    const ph = (t * 1.2) % 1; E(x, y - 17.5, 10 * ph, 2.5 * ph, null, 0, `rgba(255,255,255,${0.7 * (1 - ph)})`, 0.7);
  }
}
/* --- Caprichos de lujo del jardín --- */
function drawLuxury(t) {
  const o = S.owned;
  if (o.arcoiris) [[224, 52, 78], [232, 129, 42], [242, 193, 78], [95, 168, 90], [76, 143, 208], [123, 76, 168]].forEach((c, i) => {
    const fade = linear(66, 0, 240, 0, [[0, `rgba(${c},0)`], [0.25, `rgba(${c},0.5)`], [0.75, `rgba(${c},0.5)`], [1, `rgba(${c},0)`]]); // los extremos se difuminan
    path(() => g.arc(153, 170, 122 - i * 4, Math.PI * 1.2, Math.PI * 1.8), null, fade, 4.2);
  });
  if (o.castillo) { // castillo en la colina, detrás de la valla
    const x = 168, y = 172, st = '#b9aec4', sh = '#8f84a0';
    const tower = (tx0, w, h, roof) => {
      path(() => g.rect(tx0 - w / 2, y - h, w, h), st, INK, 1.2);
      g.fillStyle = sh; g.fillRect(tx0 + w * 0.12, y - h + 1, w * 0.32, h - 1);
      path(() => { g.moveTo(tx0 - w * 0.7, y - h); g.lineTo(tx0, y - h - w * 1.4); g.lineTo(tx0 + w * 0.7, y - h); g.closePath(); }, roof, INK, 1.2);
      E(tx0, y - h + 7, 1.6, 2.6, '#ffd36a', 0, INK, 0.7);
    };
    path(() => g.rect(x - 20, y - 24, 40, 24), st, INK, 1.2);
    for (let i = 0; i < 5; i++) path(() => g.rect(x - 20 + i * 9, y - 28, 5, 5), st, INK, 0.9);
    tower(x - 21, 11, 36, '#7c1527'); tower(x + 21, 11, 36, '#7c1527'); tower(x, 14, 46, '#4a2468');
    path(() => { g.moveTo(x - 5, y); g.lineTo(x - 5, y - 8); g.arc(x, y - 8, 5, Math.PI, 0); g.lineTo(x + 5, y); g.closePath(); }, '#4a2e26', INK, 1);
    const w = Math.sin(t * 3) * 1.5;
    line(x, y - 65, x, y - 76, INK, 1.2); path(() => { g.moveTo(x, y - 76); g.lineTo(x + 10, y - 73 + w); g.lineTo(x, y - 70); g.closePath(); }, '#e3b450', INK, 0.8);
  }
  if (o.globo) {
    const x = 160 + Math.sin(t * 0.05) * 110, y = 44 + Math.sin(t * 0.6) * 4;
    for (const s of [-1, 1]) line(x + s * 9, y + 12, x + s * 4, y + 26, INK, 0.9);
    E(x, y, 17, 19, '#c0283e', 0, INK, 1.5);
    E(x, y, 10.5, 19, '#efe3cc', 0, INK, 0.8); E(x, y, 4, 19, '#c0283e', 0, INK, 0.8);
    path(() => g.rect(x - 5, y + 25, 10, 7), '#8a5a36', INK, 1.1);
  }
  if (o.estatua) { // perro dorado sobre un pedestal
    const x = 222, y = 204;
    E(x, y + 1, 13, 3, 'rgba(22,14,20,0.25)');
    path(() => g.rect(x - 11, y - 9, 22, 9), '#9a92a0', INK, 1.2); path(() => g.rect(x - 8.5, y - 13, 17, 4), '#b9b2c0', INK, 1);
    E(x, y - 20, 6, 7.5, '#e3b450', 0, INK, 1.2); E(x, y - 30, 6, 5.5, '#e3b450', 0, INK, 1.2);
    for (const s of [-1, 1]) { E(x + s * 6, y - 29, 2, 4.2, '#b98a24', s * 0.3, INK, 0.9); E(x + s * 3, y - 14, 2.2, 1.6, '#e3b450', 0, INK, 0.8); E(x + s * 2.2, y - 31, 0.8, 0.8, INK); }
    E(x, y - 28, 1.2, 0.9, INK);
    const k = Math.max(0, Math.sin(t * 1.7)); if (k > 0.6) { g.globalAlpha = (k - 0.6) * 2.4; path(() => starPath6(x + 5, y - 34, 4), null, '#fffbe0', 1.1); g.globalAlpha = 1; }
  }
  if (o.balon_oro) { const x = 22, y = GROUND + 33; E(x, y + 5, 7, 2, 'rgba(0,0,0,0.13)'); E(x, y, 6.5, 6.5, radial(x, y, 6.5, '#fff3b0', '#d79a1c'), 0, INK, 1.2); path(() => starPath(x, y, 3.4), '#fff8d8', INK, 0.7); }
  if (o.robot) { // robot limpiador, patrulla el jardín
    const x = 160 + Math.sin(t * 0.18) * 90, y = GROUND + 25, d = Math.cos(t * 0.18) > 0 ? 1 : -1;
    E(x, y + 3, 12, 2.6, 'rgba(0,0,0,0.18)');
    E(x, y, 11, 4.5, '#5a5566', 0, INK, 1.3); E(x, y - 2.4, 11, 4.2, '#dfe5ee', 0, INK, 1.3);
    E(x + d * 4, y - 3, 2.6, 1.5, '#26384a', 0, INK, 0.7); E(x + d * 4.6, y - 3.3, 0.8, 0.6, Math.sin(t * 4) > 0 ? '#7df0c0' : '#3f9a78');
    line(x - d * 4, y - 5, x - d * 5, y - 12, INK, 1.2); E(x - d * 5, y - 13, 1.6, 1.6, '#c0283e', 0, INK, 0.7);
  }
}
// brillos que no se oscurecen de noche (farolillos, calabazas, círculo de velas)
function drawDecorGlow(lt, t) {
  if (!hasDog() && !(S && S.away)) return;
  const night = 1 - lt.L, o = S.owned;
  const glow = (x, y, r, a, c = '255,190,100') => { const gr = g.createRadialGradient(x, y, 0.5, x, y, r); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  if (o.farolillos && night > 0.2) for (let i = 0; i < 6; i++) { const k = (i + 0.5) / 6; glow(72 + k * 134, 166 + Math.sin(k * Math.PI) * 10, 14, 0.5 * night); }
  if (o.calabazas && night > 0.2) { glow(16, 224, 14, 0.5 * night); glow(30, 228, 10, 0.4 * night); }
  if (o.altar) for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU, x = 300 + Math.cos(a) * 14, y = 220 + Math.sin(a) * 5 - 5 - (i % 3) * 2 - 2;
    glow(x, y, 8 + night * 6, 0.2 + night * 0.35);
    path(() => { g.moveTo(x, y - 3.5); g.quadraticCurveTo(x + 1.8, y, x, y + 1); g.quadraticCurveTo(x - 1.8, y, x, y - 3.5); }, '#ffb347');
  }
}

// cojín para dormir (cama mullida si la has comprado)
function drawBed() {
  const x = BED_X, y = GROUND + 8;
  if (S.owned.cama_real) { // cama con cabecero dorado y cojín de terciopelo
    E(x, y + 2, 44, 9, 'rgba(22,14,20,0.25)');
    path(() => { g.moveTo(x - 36, y); g.lineTo(x - 36, y - 26); g.quadraticCurveTo(x, y - 50, x + 36, y - 26); g.lineTo(x + 36, y); g.closePath(); }, '#e3b450', INK, 2);
    path(() => { g.moveTo(x - 29, y); g.lineTo(x - 29, y - 22); g.quadraticCurveTo(x, y - 41, x + 29, y - 22); g.lineTo(x + 29, y); g.closePath(); }, '#7c1527', INK, 1.2);
    for (const s of [-1, 1]) E(x + s * 36, y - 28, 3.6, 3.6, '#fff0b8', 0, INK, 1.2);
    E(x, y - 2, 41, 11, '#4a2468', 0, INK, 2);
    E(x, y - 4, 33, 7, '#7a45a0', 0, INK, 1.4);
    for (let i = -2; i <= 2; i++) E(x + i * 12, y - 4, 1.5, 1.5, '#e3b450');
  } else if (S.owned.cama) {
    E(x, y + 2, 40, 9, 'rgba(22,14,20,0.25)');
    E(x, y - 2, 38, 11, '#6a2f4e', 0, INK, 2);
    E(x, y - 4, 30, 7, '#8e4468', 0, INK, 1.4);
    for (let i = -2; i <= 2; i++) E(x + i * 11, y - 4, 1.4, 1.4, '#e0b252');
  } else {
    E(x, y + 1, 34, 7, 'rgba(22,14,20,0.25)');
    path(() => crPath(blobPts(x, y - 1, 32, 8, 2.2, 8)), '#3f5e6e', INK, 1.8);
    for (let i = -3; i <= 3; i++) line(x + i * 8, y - 6, x + i * 8 + 2, y + 4, 'rgba(240,230,210,0.35)', 1);
  }
}
// barreño con espuma durante el baño
function drawTub(x, y, t, k) {
  g.save(); g.globalAlpha = Math.min(1, k * 3);
  path(() => { g.moveTo(x - 40, y - 26); g.lineTo(x + 40, y - 26); g.lineTo(x + 33, y + 4); g.quadraticCurveTo(x, y + 9, x - 33, y + 4); g.closePath(); }, '#7a4c3c', INK, 2.2);
  for (const dx of [-20, 0, 20]) line(x + dx, y - 25, x + dx * 0.85, y + 5, 'rgba(22,14,20,0.4)', 1.2);
  for (const yy of [-17, -5]) path(() => { g.moveTo(x - 39, y + yy); g.quadraticCurveTo(x, y + yy + 3, x + 39, y + yy); }, null, '#3a3a44', 3);
  for (let i = 0; i < 9; i++) E(x - 36 + i * 9, y - 27 + Math.sin(t * 5 + i) * 1.5, 7, 5, '#f4f0ff', 0, 'rgba(22,14,20,0.6)', 1);
  g.restore();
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
  if (p.type === 'heart') path(() => heartPath(p.x, p.y, 7), '#e0344e', INK, 1.6);
  else if (p.type === 'star') path(() => starPath(p.x, p.y, 6), '#f2c14e', INK, 1.3);
  else if (p.type === 'dirt') E(p.x, p.y, 2.4, 2, '#6e4a36', 0, INK, 0.6);
  else if (p.type === 'bubble') { E(p.x, p.y, 5, 5, 'rgba(200,235,255,0.35)', 0, 'rgba(255,255,255,0.9)', 1.3); E(p.x - 1.5, p.y - 1.5, 1.3, 1.3, '#fff'); }
  else { g.fillStyle = p.type === 'z' ? '#ffffff' : '#7b4ce0'; g.font = `italic bold ${p.type === 'z' ? 16 : 17}px "Trebuchet MS", Verdana, sans-serif`; g.fillText(p.type === 'z' ? 'Z' : '♪', p.x, p.y); }
  g.globalAlpha = 1;
}
function burst(type, n, cx = A.x) {
  for (let i = 0; i < n; i++) A.particles.push({
    type, x: cx + (Math.random() * 60 - 30), y: GROUND - 60 - Math.random() * 30,
    vx: Math.random() * 40 - 20, vy: -35 - Math.random() * 35, life: 1.2 + Math.random() * 0.6,
  });
}

const atBed = () => Math.abs(A.x - BED_X) < 2;
function currentMood(now) {
  if (S.sleeping) return atBed() ? 'sleep' : 'normal';
  if (now < A.happyUntil) return 'happy';
  if (now < A.sadUntil) return 'sad';
  if (S.sick) return 'sick';
  if (S.hunger < 25 || S.happy < 25 || S.health < 30 || S.affinity < 12) return 'sad';
  return 'normal';
}

// bocadillo con un termómetro sobre la cabeza: así se ve de un vistazo que está malito
function drawSickBubble(info, t) {
  const x = info.mouthX + (A.x < W / 2 ? 30 : -30), y = info.headY - info.R * 1.1 + Math.sin(t * 3) * 2;
  const r = 13;
  path(() => { g.arc(x, y, r, 0, TAU); g.moveTo(x - 4, y + r - 1); g.lineTo(x - (x > A.x ? 12 : -12), y + r + 8); g.lineTo(x + 4, y + r - 1); }, '#efe3cc', INK, 2);
  g.save(); g.translate(x, y); g.rotate(0.6);
  path(() => g.roundRect ? g.roundRect(-2.6, -9, 5.2, 13, 2.6) : g.rect(-2.6, -9, 5.2, 13), '#ffffff', INK, 1.4);
  E(0, 6, 4.2, 4.2, '#e0344e', 0, INK, 1.4);
  const lvl = 0.5 + 0.35 * Math.abs(Math.sin(t * 2));
  path(() => g.rect(-1.2, 4 - 11 * lvl, 2.4, 11 * lvl), '#e0344e');
  g.restore();
}

/* ---------------- Bucle de render ---------------- */
// Todo en una pantalla, sin scroll: la escena se encoge lo justo para que
// quepan las barras y el menú de abajo (con su botón «Volver»).
function fitLayout() {
  const app = $('#app'), wrap = $('#screenWrap');
  const cs = getComputedStyle(app);
  const gap = parseFloat(cs.rowGap) || 0;
  let used = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), n = 0;
  for (const el of app.children) {
    if (el === wrap || el.offsetParent === null) continue;
    used += el.id === 'panels' ? el.scrollHeight : el.offsetHeight; n++;
  }
  used += gap * n + 6; // + borde del marco
  const maxW = app.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const avail = window.innerHeight - used - 12; // 12 = relleno del marco
  const cw = Math.max(Math.min(maxW - 12, 184), Math.min(maxW - 12, Math.floor(avail * W / H)));
  const w = cw + 12 + 'px';
  if (wrap.style.width !== w) { wrap.style.width = w; resize(); }
}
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
  const park = together(); // de quedada en el parque: sin caseta, cuenco ni juguetes de casa
  if (!park) drawYardItems(t);
  if (!hasDog()) return;
  if (walking) drawGroundDetails();
  else if (!park) {
    drawPoops(S.poops, t);
    if (A.scoop) { // recogedor que pasa por donde estaban las cacas
      const p = (now - A.scoop.t0) / 900;
      if (p >= 1) A.scoop = null;
      else for (const [x, y] of A.scoop.slots) { g.globalAlpha = 1 - p; drawPoops(1, t, [[x, y + p * 6]]); g.globalAlpha = 1; }
    }
    if (typeof drawFamily === 'function') drawFamily(t, now, dt);
  }
  if (S.stage === 0) {
    A.wobble = Math.max(0, A.wobble - dt);
    drawBasket(S.species, 160, GROUND + 6, S.hatch, t, A.wobble);
    zTimer -= dt;
    if (zTimer <= 0) { zTimer = 1.5; A.particles.push({ type: 'z', x: 172, y: GROUND - 70, vx: 12, vy: -16, life: 2 }); }
    return;
  }
  const speed = S.stage === 4 ? 22 : 38;
  if (walking || panel === 'walk') { A.targetX = 150; if (Math.abs(A.x - 150) < 2) A.facing = 1; }
  const bathing = now < (A.bathUntil || 0);
  const active = !S.sleeping && (panel === 'actions' || panel === 'friends') && !A.eating && !bathing && S.health > 15;
  if (active && now > A.nextWander) {
    // con un amigo de visita, se queda cerca de él para jugar
    A.targetX = together() ? (Math.random() < 0.5 ? nearFriendX() : 30 + Math.random() * 260) : 90 + Math.random() * 130;
    A.nextWander = now + 2500 + Math.random() * 4500;
  }
  if (!active && panel !== 'actions' && panel !== 'walk' && panel !== 'friends') A.targetX = 150;
  if (S.sleeping) A.targetX = BED_X;
  if (bathing || A.trick) A.targetX = A.x;
  if (A.trick && (S.sleeping || performance.now() - A.trick.t0 > A.trick.dur * 1000)) A.trick = null;
  const dx = A.targetX - A.x;
  A.moving = Math.abs(dx) > 1 || walking;
  if (Math.abs(dx) > 1) {
    A.x += Math.sign(dx) * Math.min(Math.abs(dx), (S.sleeping ? speed * 0.6 : speed) * dt);
    if (now > A.forcedFacingUntil) A.facing = Math.sign(dx);
  } else if (walking) A.facing = 1;
  else if (now > A.forcedFacingUntil && panel !== 'walk') A.facing = 0;

  if (typeof drawFriendDog === 'function') drawFriendDog(t, now, dt);
  const lying = S.sleeping && atBed();
  const dogO = {
    t, facing: lying ? 0 : A.facing, mood: bathing ? 'happy' : currentMood(now), eating: !!A.eating, moving: A.moving, sadness: S.happy < 20 || S.affinity < 12, gear: lying || bathing ? Object.assign(gearFor(), { coat: null }) : gearFor(), lying,
  };
  // con muchos amigos de visita, todos los perros se dibujan algo más pequeños para caber
  const k = together() ? crowdScale(FR.peers.size + 1) : 1;
  const draw = (x, y) => A.trick ? drawTrickDog(S.species, S.stage, A.trick.id, (now - A.trick.t0) / 1000 / A.trick.dur, x, y, Object.assign(dogO, { facing: 0 }))
    : drawDog(S.species, S.stage, x, y, dogO);
  const info = k === 1 ? draw(A.x, GROUND + 8) : drawScaled(k, A.x, GROUND + 8, draw);
  A.info = info;
  if (S.sick) drawSickBubble(info, t);
  if (bathing) {
    const k = (A.bathUntil - now) / 3200;
    drawTub(A.x, GROUND + 8, t, k);
    if (Math.random() < dt * 6) A.particles.push({ type: 'bubble', x: A.x + Math.random() * 60 - 30, y: GROUND - 20, vx: Math.random() * 20 - 10, vy: -30 - Math.random() * 20, life: 1.2 });
  }
  if (A.eating) {
    const p = (now - A.eating.t0) / 1600;
    if (p >= 1) A.eating = null;
    else drawFood(A.eating.kind, info.mouthX, info.mouthY, 1.3 * (1 - p * 0.9));
  }
  if (S.sleeping && atBed()) {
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
  else { drawLitLayer(lt, () => drawGardenLife(t, now, dt, walking)); if (S && !walking && !together()) drawDecorGlow(lt, t); }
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
    coin: [[988, .06], [1319, .12, .06]], bark: [[520, .07], [390, .1, .08]],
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
  ['hunger', '🍖 ' + tx('Hambre')], ['happy', '😊 ' + tx('Felicidad')], ['energy', '⚡ ' + tx('Energía')],
  ['hygiene', '🛁 ' + tx('Higiene')], ['health', '❤️ ' + tx('Salud')], ['fitness', '🏃 ' + tx('Forma')],
];
function buildStats() {
  $('#stats').innerHTML =
    `<div class="stat aff"><span class="lbl">💞 ${tx('Afinidad')}</span><div class="bar"><div id="bar-affinity"></div></div><span id="affLbl"></span></div>` +
    STATS.map(([k, l]) => `<div class="stat"><span class="lbl">${l}</span><div class="bar"><div id="bar-${k}"></div></div></div>`).join('');
}
function barColor(v) { return v > 60 ? '#4f9a8e' : v > 30 ? '#e3b450' : '#c0283e'; }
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
    $('#petName').textContent = tx('Jardín vacío');
    $('#petInfo').textContent = S.away ? tx('{name} se ha ido…', { name: S.away.name || tx('Tu perro') }) : '';
    $('#lvl').textContent = '—'; $('#xpFill').style.width = '0%';
    $('#stats').classList.add('dim'); $('#advice').classList.add('hidden');
    return;
  }
  $('#stats').classList.remove('dim');
  const P = BREEDS[S.species];
  $('#petName').textContent = displayName();
  $('#petInfo').textContent = S.stage === 0
    ? `${P.label} · ${tx('¡toca la cesta para despertarlo!')}`
    : `${sexIcon(S.sex)} ${stageName()} · ${tx('Edad')} ${fmtAge()} · 👣 ${S.stepsToday}${S.sick ? ' · 🤒' : ''}`;
  $('#lvl').textContent = `${tx('Nv.')} ${S.level}`;
  $('#xpFill').style.width = (S.stage === 0 ? S.hatch * 100 : (S.xp / xpNeeded(S.level)) * 100) + '%';
  for (const [k] of STATS) { const el = $('#bar-' + k); el.style.width = S[k] + '%'; el.style.background = barColor(S[k]); }
  const af = $('#bar-affinity'); af.style.width = S.affinity + '%';
  af.style.background = S.affinity >= 40 ? '#e0446a' : S.affinity >= 15 ? '#e3874a' : '#7c1527';
  $('#affLbl').textContent = `${affLabel(S.affinity)}${S.affinity < 40 ? ' · ' + tx('obedece {n}%', { n: Math.round(obeyChance() * 100) }) : ''}`;
  $('#lightIcon').textContent = S.sleeping ? '☀️' : '🌙';
  $('#lightLbl').textContent = S.sleeping ? tx('Despertar') : tx('Dormir');
  $('#cleanBadge').textContent = S.poops ? S.poops : '';
  $('#cleanBadge').classList.toggle('hidden', !S.poops);
  document.querySelectorAll('#p-actions .act').forEach(b => {
    b.disabled = !['shop', 'friends'].includes(b.dataset.act) && (S.stage === 0 || (S.sleeping && !['lights', 'clean', 'medicine'].includes(b.dataset.act)));
  });
  // estar enfermo pasa por delante de los consejos del tiempo, y en rojo
  const sickAdv = S.sick && S.stage > 0 ? '🤒 ' + tx('¡{name} está enfermo! Dale la medicina 💊 ({p} 🪙) para que se cure.', { name: displayName(), p: MED_PRICE }) : '';
  const adv = sickAdv || weatherAdvice();
  $('#advice').textContent = adv;
  $('#advice').classList.toggle('hidden', !adv);
  $('#advice').classList.toggle('alert', !!sickAdv);
  $('#medBadge').classList.toggle('hidden', !(S.sick && S.stage > 0));
  document.querySelector('#p-actions [data-act="medicine"]').classList.toggle('urgent', !!(S.sick && S.stage > 0));
}
function updateAwayUI() {
  if (!S.away) return;
  const left = Math.max(0, S.away.nextAt - Date.now());
  const h = Math.floor(left / 3600e3), mi = Math.floor((left % 3600e3) / 60e3);
  $('#awayText').innerHTML = left > 0
    ? tx('{name} se ha ido. Un nuevo perro llegará al jardín en <b>{h} h {m} min</b>.', { name: S.away.name || tx('Tu perro'), h, m: mi })
    : tx('¡Hay alguien esperando en la puerta!');
}
function showPanel(name) {
  panel = name;
  for (const p of ['actions', 'food', 'games', 'mg', 'train', 'walk', 'away', 'clean', 'friends', 'tricks']) $('#p-' + p).classList.toggle('hidden', p !== name);
  if (name === 'food') buildFoodPanel();
  if (name === 'games') renderGames();
  if (name === 'tricks') renderTricks();
  if (name === 'clean') $('#scoopInfo').textContent = S.poops ? tx('{n} en el jardín', { n: S.poops }) : tx('no hay ninguna');
  if (name === 'friends' && typeof renderFriends === 'function') renderFriends();
}
let toastTimer = 0;
function toast(msg, ms = 2200) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

function buildFoodPanel() {
  const items = [['main', '🥣', tx('Pienso'), '∞']].concat(SHOP.food.map(f => [f.id, f.icon, f.name, S.inv[f.id] || 0]));
  $('#p-food').innerHTML = items.map(([id, ic, nm, n]) =>
    `<button class="act" data-food="${id}" ${n === 0 ? 'data-empty' : ''}><span>${ic}</span><b>${nm}</b><small>${n === '∞' ? tx('gratis') : n === 0 ? tx('comprar') : 'x' + n}</small></button>`).join('') +
    '<button class="act back" data-back>↩ ' + tx('Volver') + '</button>';
}

/* --- El perro se va / llega uno nuevo --- */
function showGone() {
  T.running = false; if (MG) MG = null;
  if (panel === 'walk') endWalk();
  const a = S.away;
  const why = a.reason === 'health'
    ? tx('no estaba bien cuidado y se lo han llevado a una protectora donde lo atenderán.')
    : tx('sentía que no le hacías caso: sin comida, sin juegos y sin visitas… y se ha escapado a buscar otra familia.');
  const heir = S.family && S.family[0];
  $('#goText').textContent = heir
    ? tx('{name} {why} Por suerte no estás solo: {heir} sigue en casa contigo y ahora te necesita más que nunca.', { name: a.name || tx('Tu perro'), why, heir: heir.name })
    : tx('{name} {why} Dentro de unas horas llegará otro perro que necesitará un hogar. Tus monedas y tus cosas se quedan contigo.', { name: a.name || tx('Tu perro'), why });
  $('#btnRestart').textContent = heir ? tx('Cuidar a {name}', { name: heir.name }) : tx('Entendido');
  $('#gameOver').classList.remove('hidden');
  a.shown = true; save();
}
// otro perro de la familia pasa a ser el que cuidas
function promoteFamily(i) {
  const d = S.family[i];
  if (!d) return;
  const swap = hasDog();
  if (swap) {
    if (S.walk) { toast(tx('Termina antes el paseo.')); return; }
    if (MG || T.running || FR.pending || FR.breedFrom || LIT) { toast(tx('Termina antes lo que estáis haciendo.')); return; }
    S.family[i] = dogData();
  } else S.family.splice(i, 1);
  // el jardín es de todos: las cacas no cambian al cambiar de perro
  Object.assign(S, d, { poops: S.poops, away: null, lastUpdate: Date.now(), lastSeen: Date.now(), lastCare: Date.now() });
  const x = famSwap(i, swap); // cada uno se queda donde estaba
  Object.assign(A, { x, targetX: x, particles: [], scoop: null, bathUntil: 0, eating: null, trick: null, sadUntil: 0, nextWander: performance.now() + 2500 });
  burst('heart', 5); happyFor(2000);
  save(); showPanel('actions'); updateUI();
  toast(tx('Ahora cuidas a {name}. ¡Mímalo!', { name: S.name }), 3000);
}
function drawPortrait(c, breed) {
  const px = 110 * Math.min(3, window.devicePixelRatio || 1);
  c.width = px; c.height = px;
  const cx = c.getContext('2d'); cx.setTransform(px / 110, 0, 0, px / 110, 0, 0);
  withCtx(cx, () => drawHead(breed, 1, 55, 64, 32, { t: 0, mood: 'happy', facing: 0 }));
}
let arrivalBreed = null, arrivalSex = 'm';
function showArrival() {
  arrivalBreed = randomBreed(S.away && S.away.species);
  arrivalSex = randomSex();
  drawPortrait($('#arrivalCanvas'), arrivalBreed);
  $('#arrivalBreed').textContent = tx(arrivalSex === 'f' ? 'Es una cachorra de {breed}' : 'Es un cachorro de {breed}', { breed: BREEDS[arrivalBreed].label }) + ` (${sexIcon(arrivalSex)} ${sexWord(arrivalSex)})`;
  $('#arrivalName').value = '';
  $('#btnWelcome').disabled = true;
  $('#arrival').classList.remove('hidden');
}
function welcomeDog() {
  const name = $('#arrivalName').value.trim();
  if (!name || !arrivalBreed) return;
  Object.assign(S, dogFields(arrivalBreed, name, arrivalSex));
  S.away = null;
  Object.assign(A, { x: 160, targetX: 160, particles: [] });
  $('#arrival').classList.add('hidden');
  save(); showPanel('actions'); updateUI();
  toast(tx('¡Toca la cesta para despertarlo!'), 3000);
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
    if (it.tab === 'food') btn = `<button data-buy="${it.id}" ${S.coins < it.price ? 'disabled' : ''}>🪙 ${it.price}</button><small>${tx('Tienes {n}', { n: S.inv[it.id] || 0 })}</small>`;
    else if (it.ach && !S.owned[it.id]) btn = '<span class="owned">🔒</span>';
    else if (!S.owned[it.id]) btn = `<button data-buy="${it.id}" ${S.coins < it.price ? 'disabled' : ''}>🪙 ${it.price}</button>`;
    else if (it.slot) btn = S.equip[it.slot] === it.id ? `<button data-unequip="${it.slot}" class="on">${tx('Quitar')}</button>` : `<button data-equip="${it.id}">${tx('Ponérselo')}</button>`;
    else btn = '<span class="owned">✔ ' + tx('Lo tienes') + '</span>';
    const desc = it.ach && !S.owned[it.id] ? tx('No se vende: se consigue con un logro secreto.') : it.desc || (it.slot === 'collar' ? tx('Collar') : it.slot === 'head' ? tx('Complemento') : '');
    return `<div class="shop-item${it.price >= LUXURY || it.ach ? ' lux' : ''}"><span class="ic">${it.icon}</span><div class="txt"><b>${it.name}</b><small>${desc}</small></div><div class="buy">${btn}</div></div>`;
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
  withCtx(cx, () => { g.save(); g.translate(100, 97); g.scale(0.66, 0.66); drawDog(S.species, S.stage, 0, 0, { t: 0, facing: 0, mood: 'happy', gear: gearFor() }); g.restore(); });
}
function buy(id) {
  const it = ITEM[id];
  if (S.coins < it.price) { toast(tx('No tienes monedas suficientes.')); sfx('no'); return; }
  if (it.ach) return;
  if (it.price >= LUXURY && !confirm(tx('¿Comprar «{item}» por {n} monedas?', { item: it.name, n: it.price }))) return;
  S.coins -= it.price; bump('spent', it.price);
  sfx('coin');
  if (it.tab === 'food') { S.inv[id] = (S.inv[id] || 0) + 1; }
  else {
    S.owned[id] = true;
    if (it.slot && hasDog()) S.equip[it.slot] = id;
    if (it.tab === 'toys' && hasDog() && S.stage > 0) { addAffinity(it.id === 'calcetin' ? 7 : 4); S.happy = clamp(S.happy + 15); happyFor(2500); burst('heart', 5); toast(tx('¡A {name} le encanta su {item}!', { name: displayName(), item: it.name.toLowerCase() })); }
    if (it.id === 'caseta') bgKey = '';
  }
  save(); renderShop(); updateUI();
}

/* --- Pantalla inicial: primero ves qué perro te ha tocado y luego le pones nombre --- */
const PENDING_KEY = 'huellitas-pending-breed';
function meetDog() {
  let breed = localStorage.getItem(PENDING_KEY);
  if (!isPure(breed)) { breed = randomBreed(); localStorage.setItem(PENDING_KEY, breed); }
  let sex = localStorage.getItem(PENDING_KEY + '-sex');
  if (sex !== 'm' && sex !== 'f') { sex = randomSex(); localStorage.setItem(PENDING_KEY + '-sex', sex); }
  drawPortrait($('#startCanvas'), breed);
  $('#startBreed').textContent = tx(sex === 'f' ? '¡Te ha tocado una cachorra de {breed}!' : '¡Te ha tocado un cachorro de {breed}!', { breed: BREEDS[breed].label }) + ' ' + tx('Es {sex}', { sex: sexWord(sex) }) + ' ' + sexIcon(sex);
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
  if (!name || !isPure(breed)) return;
  const sex = localStorage.getItem(PENDING_KEY + '-sex') || randomSex();
  localStorage.removeItem(PENDING_KEY); localStorage.removeItem(PENDING_KEY + '-sex');
  S = Object.assign(newOwner(), dogFields(breed, name, sex));
  S.lastVisitDay = todayKey(); S.lastVisitTs = Date.now();
  Object.assign(A, { x: 160, targetX: 160, particles: [] });
  save();
  $('#startScreen').classList.add('hidden');
  showPanel('actions'); updateUI();
  toast(tx('¡{name} te espera en su cesta! Tócala para despertarlo.', { name }), 3500);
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
      train: () => { if (canAct()) { trickReturn = 'actions'; showPanel('tricks'); } }, walk: startWalk, medicine, lights,
      clean: () => { if (canAct(false)) showPanel('clean'); },
      friends: () => { if (hasDog() && S.stage > 0) showPanel('friends'); else toast(tx('Primero despierta a tu cachorro.')); },
      shop: () => openShop(),
    })[b.dataset.act]();
  });
  $('#p-clean').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.back !== undefined) { sfx('click'); showPanel('actions'); return; }
    if (b.dataset.clean === 'bath') bathe(); else scoop();
  });
  $('#p-food').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.back !== undefined) { sfx('click'); showPanel('actions'); return; }
    feed(b.dataset.food);
  });
  $('#p-games').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.back !== undefined) { sfx('click'); showPanel('actions'); return; }
    tryGame(b.dataset.game);
  });
  $('#p-tricks').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.back !== undefined) {
      sfx('click');
      const to = trickReturn === 'friends' && typeof FR !== 'undefined' && FR.state !== 'off' ? 'friends' : 'actions';
      trickReturn = 'actions'; showPanel(to); return;
    }
    if (b.dataset.train) startTrain(b.dataset.train);
    else if (b.dataset.do) { doTrick(b.dataset.do); renderTricks(); }
  });
  $('#mgBtns').addEventListener('click', e => { const b = e.target.closest('[data-mgb]'); if (b && MG && MG.press) MG.press(b.dataset.mgb); });
  $('#trainQuit').addEventListener('click', () => { T.running = false; sfx('click'); showPanel('tricks'); });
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
    } else if (typeof petFriendAt === 'function' && petFriendAt(x, y)) {
      // has acariciado al perro de tu amigo
    } else if (panel === 'actions' && familyAt(x, y) >= 0) {
      sfx('bark'); promoteFamily(familyAt(x, y));
    } else if (!S.sleeping && (panel === 'actions' || panel === 'friends')) {
      if (Math.abs(x - A.x) < 45 && y > GROUND - 110) {
        A.petCount++; A.lastPet = performance.now(); bump('pets');
        if (madrid().h >= 3 && madrid().h < 5) bump('nightPets');
        if (WX.kind === 'storm') bump('stormPets');
        if (S.petDay !== todayKey()) { S.petDay = todayKey(); S.petAff = 0; }
        if (A.petCount % 3 === 0) {
          S.happy = clamp(S.happy + 2); cared();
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
  $('#btnRestart').onclick = () => {
    $('#gameOver').classList.add('hidden');
    if (S.family && S.family.length) promoteFamily(0);
    else { showPanel('away'); updateUI(); }
  };
  $('#arrivalName').addEventListener('input', () => { $('#btnWelcome').disabled = !$('#arrivalName').value.trim(); });
  $('#btnWelcome').onclick = welcomeDog;

  $('#shopTabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { shopTab = b.dataset.tab; sfx('click'); renderShop(); } });
  $('#shopList').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.buy) buy(b.dataset.buy);
    else if (b.dataset.equip) { const it = ITEM[b.dataset.equip]; if (!hasDog()) { toast(tx('Primero necesitas un perro.')); return; } S.equip[it.slot] = it.id; sfx('click'); save(); renderShop(); updateUI(); }
    else if (b.dataset.unequip) { S.equip[b.dataset.unequip] = null; sfx('click'); save(); renderShop(); updateUI(); }
  });
  $('#btnCloseShop').onclick = () => $('#shop').classList.add('hidden');

  $('#btnSound').onclick = () => {
    soundOn = !soundOn; localStorage.setItem('huellitas-sound', soundOn ? 'on' : 'off');
    $('#btnSound').textContent = soundOn ? '🔊' : '🔇'; sfx('click');
  };
  $('#wxChip').onclick = () => {
    const [ic, lbl] = WX_LABEL[WX.kind] || WX_LABEL.clear;
    const st = { spring: tx('primavera'), summer: tx('verano'), autumn: tx('otoño'), winter: tx('invierno') }[seasonOf(madrid())];
    toast(`${ic} ${tx('Madrid: {w}, {t} °C. Estamos en {s}.', { w: lbl.toLowerCase(), t: Math.round(WX.temp), s: st })}${WX.ok ? '' : ' ' + tx('(sin conexión: clima aproximado)')}`, 3500);
  };
  $('#btnMenu').onclick = () => {
    let html = '';
    if (hasDog() && S.stage > 0) {
      const next = S.stage < 4 ? '<br>' + tx('Siguiente fase ({stage}) en el nivel {n}', { stage: STAGE_WORDS[S.stage + 1], n: GROW_LEVEL[S.stage + 1] }) : '';
      html = `<b>${displayName()}</b> (${stageName()})<br>${ensureBreed(S.species).hyb ? ensureBreed(S.species).label + '<br>' : ''}${tx('Nivel')} ${S.level} · ${tx('Edad')}: ${fmtAge()}<br>${tx('Afinidad')}: ${Math.round(S.affinity)} (${affLabel(S.affinity)})<br>` +
        `${tx('Pasos hoy')}: ${S.stepsToday} / ${STEP_GOAL} · ${tx('Total')}: ${S.stepsTotal}${next}`;
    } else html = hasDog() ? tx('Aún está dormido en su cesta.') : tx('No hay ningún perro en casa ahora mismo.');
    if (S.family.length) html += '<h3>' + tx('Tu familia') + '</h3><div class="fam">' + S.family.map((f, i) =>
      `<div class="fam-row"><span><b>${f.name}</b> ${sexIcon(f.sex)}<small>${breedStageName(f.species, f.stage)} · ${tx('Nv.')} ${f.level}</small>${ensureBreed(f.species).hyb ? `<small>${ensureBreed(f.species).label}</small>` : ''}<small>${f.sick ? '🤒 ' : ''}${f.sleeping ? '💤 ' : ''}🍖 ${Math.round(f.hunger)} · 😊 ${Math.round(f.happy)} · ⚡ ${Math.round(f.energy)} · ❤️ ${Math.round(f.health)}</small></span><button data-swap="${i}">${tx('Cuidar')}</button></div>`).join('') +
      '<small class="fam-note">' + tx('Toca a un perro en el jardín para controlarlo. Todos comen, se cansan y pueden enfermar: ¡cuídalos a todos!') + '</small></div>';
    if (S.history.length) html += '<h3>' + tx('Perros que vivieron contigo') + '</h3><ul class="hist">' + S.history.slice().reverse().map(h =>
      `<li><b>${h.name || '—'}</b> · ${ensureBreed(h.species) ? ensureBreed(h.species).label : ''} · ${tx('Nv.')} ${h.level} · ${fmtAge(h.born, h.left)}</li>`).join('') + '</ul>';
    $('#menuInfo').innerHTML = html;
    $('#menu').classList.remove('hidden');
  };
  $('#btnCloseMenu').onclick = () => $('#menu').classList.add('hidden');
  $('#menuInfo').addEventListener('click', e => {
    const b = e.target.closest('[data-swap]'); if (!b) return;
    $('#menu').classList.add('hidden'); promoteFamily(+b.dataset.swap);
  });
  $('#btnHelp').onclick = () => $('#help').classList.remove('hidden');
  $('#btnCloseHelp').onclick = () => $('#help').classList.add('hidden');
  $('#btnReset').onclick = () => {
    if (!confirm(tx('¿Seguro que quieres empezar de cero? Perderás a tu perro, tus monedas y tus cosas.'))) return;
    if (typeof friendsLeave === 'function') friendsLeave(true);
    stopStepService(); STEP.native = false;
    localStorage.removeItem(SAVE_KEY); S = null; MG = null;
    $('#menu').classList.add('hidden'); resetStartScreen();
  };

  window.addEventListener('devicemotion', onMotion);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (S && hasDog()) S.lastSeen = Date.now(); save(); }
    else { tick(); fetchWeather(); }
  });
  window.addEventListener('pagehide', save);
  window.addEventListener('resize', () => { resize(); fitLayout(); });
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => requestAnimationFrame(fitLayout));
    for (const id of ['#panels', '#stats', '#advice', '#xpRow', 'header']) ro.observe($(id));
  }
}

/* ---------------- Inicio ---------------- */
function init() {
  resize();
  requestAnimationFrame(fitLayout);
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
