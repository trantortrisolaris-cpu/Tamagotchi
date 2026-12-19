'use strict';
/* =========================================================
   Trucos de adiestramiento: se desbloquean con el nivel del perro,
   se aprenden entrenando (barra de precisión) y luego se pueden pedir.
   ========================================================= */

const TRICKS = [
  { id: 'sit', icon: '🐕', name: 'Sentarse', lvl: 1, diff: 1, dur: 1.8 },
  { id: 'bark', icon: '🗣️', name: 'Hablar', lvl: 2, diff: 1, dur: 1.5 },
  { id: 'paw', icon: '🐾', name: 'Dar la pata', lvl: 3, diff: 1.2, dur: 2.1 },
  { id: 'down', icon: '🛌', name: 'Tumbarse', lvl: 5, diff: 1.3, dur: 2.2 },
  { id: 'spin', icon: '🌀', name: 'Dar una vuelta', lvl: 7, diff: 1.5, dur: 1.4 },
  { id: 'dead', icon: '😵', name: 'Hacerse el muerto', lvl: 10, diff: 1.8, dur: 3.2 },
  { id: 'hoop', icon: '⭕', name: 'Saltar por el aro', lvl: 13, diff: 2, dur: 1.8, acro: true },
  { id: 'dance', icon: '💃', name: 'Bailar', lvl: 16, diff: 2.2, dur: 3 },
  { id: 'backflip', icon: '🤸', name: 'Voltereta hacia atrás', lvl: 20, diff: 2.6, dur: 1.6, acro: true },
];
const TRICK = Object.fromEntries(TRICKS.map(x => [x.id, x]));
const trickProgress = id => (S && S.tricks && S.tricks[id]) || 0;
const learned = id => trickProgress(id) >= 100;
const learnedTricks = () => TRICKS.filter(x => learned(x.id));
let trickReturn = 'actions'; // panel al que vuelve «Volver» (acciones o la quedada)

/* ---------------- Panel de trucos ---------------- */
function renderTricks() {
  const rows = TRICKS.map(tr => {
    const p = Math.min(100, Math.round(trickProgress(tr.id)));
    const locked = S.level < tr.lvl;
    let right, sub;
    if (locked) { sub = tx('Se desbloquea en el nivel {n}', { n: tr.lvl }); right = `<span class="lock">🔒 ${tx('Nv.')} ${tr.lvl}</span>`; }
    else if (p >= 100) { sub = '✔ ' + tx('¡Aprendido!'); right = `<button data-do="${tr.id}">${tx('¡Hazlo!')}</button>`; }
    else { sub = `<span class="bar mini"><span style="width:${p}%"></span></span>`; right = `<button data-train="${tr.id}">${tx('Entrenar')}</button>`; }
    return `<div class="trick${locked ? ' locked' : ''}"><span class="ic">${tr.icon}</span><span class="txt"><b>${tx(tr.name)}</b><small>${sub}</small></span>${right}</div>`;
  });
  $('#trickList').innerHTML = rows.join('');
  $('#tricksText').textContent = tx('Trucos aprendidos: {n} de {m}', { n: learnedTricks().length, m: TRICKS.length }) +
    ((S.inv.chuches || 0) > 0 ? ` · 🍬 x${S.inv.chuches}` : '');
}

/* ---------------- Entrenar un truco (cuanto más te quiere, más fácil) ---------------- */
function startTrain(id) {
  const tr = TRICK[id];
  if (!tr || !canAct()) return;
  if (S.level < tr.lvl) { toast(tx('Necesita nivel {n} para aprender este truco.', { n: tr.lvl })); return; }
  if (tr.acro && S.stage === 4) { toast(tx('A su edad, mejor nada de acrobacias…')); return; }
  if (S.energy < 20) { toast(tx('Está demasiado cansado para entrenar.')); sadFor(1200); return; }
  if (S.hunger < 15) { toast(tx('Tiene demasiada hambre para entrenar.')); sadFor(1200); return; }
  if (!obeys(tx('entrene contigo'))) return;
  const ease = 1.25 - 0.5 * S.affinity / 100;
  Object.assign(T, { trick: id, tries: 0, xp: 0, pos: 0, dir: 1, speed: (0.9 + S.level * 0.02) * (0.8 + 0.22 * tr.diff) * ease, running: true, last: performance.now() });
  $('#trainText').textContent = tx('{trick}: intento 1/3. ¡Pulsa en el centro!', { trick: tx(tr.name) });
  showPanel('train');
}
function trainHit() {
  if (!T.running) return;
  const tr = TRICK[T.trick];
  const d = Math.abs(T.pos - 50);
  let gain, msg;
  if (d < 8) { gain = 15; msg = tx('¡PERFECTO!'); burst('star', 4); sfx('win'); playTrick(tr.id, 1.6); }
  else if (d < 20) { gain = 8; msg = tx('¡Bien!'); sfx('level'); playTrick(tr.id, 2); }
  else { gain = 2; msg = tx('Casi…'); sfx('no'); sadFor(800); }
  T.xp += gain; T.tries++; T.speed += 0.22;
  if (T.tries < 3) { $('#trainText').textContent = `${msg} ${tx('Intento {n}/3', { n: T.tries + 1 })}`; return; }
  T.running = false;
  S.energy -= 12; S.hunger -= 6; S.happy += 2; S.fitness += 3;
  let prog = T.xp * 2.2 / tr.diff * (0.7 + 0.6 * S.affinity / 100);
  let treat = '';
  if ((S.inv.chuches || 0) > 0) { S.inv.chuches--; prog *= 1.6; treat = ' 🍬'; }
  S.tricks = S.tricks || {};
  const before = trickProgress(tr.id);
  S.tricks[tr.id] = Math.min(100, before + prog);
  const coins = Math.floor(T.xp / 9);
  S.coins += coins; addAffinity(T.xp >= 30 ? 1.5 : 0.7);
  normalize(); addXP(T.xp);
  if (S.tricks[tr.id] >= 100 && before < 100) {
    const bonus = 10 + tr.lvl * 2;
    S.coins += bonus;
    burst('star', 12); sfx('evolve'); setTimeout(() => playTrick(tr.id), 600);
    toast(tx('¡{name} ha aprendido a {trick}! +{c} 🪙', { name: displayName(), trick: tx(tr.name).toLowerCase(), c: bonus + coins }), 4200);
  } else toast(`${msg} ${tx('{trick}: {p} % aprendido', { trick: tx(tr.name), p: Math.round(S.tricks[tr.id]) })}${treat} · +${coins} 🪙`, 3200);
  save(); showPanel('tricks'); updateUI();
}

/* ---------------- Pedirle un truco aprendido ---------------- */
function doTrick(id) {
  const tr = TRICK[id];
  if (!tr || !learned(id) || !canAct()) return;
  if (tr.acro && S.stage === 4) { toast(tx('A su edad, mejor nada de acrobacias…')); return; }
  if (S.energy < 8) { toast(tx('Está demasiado cansado.')); sadFor(1000); return; }
  if (A.trick) return;
  if (!obeys(tx('haga trucos'))) return;
  playTrick(id);
  S.energy -= 2; S.happy += 4; addAffinity(0.3); addXP(2);
  S.trickT = S.trickT || {};
  if (Date.now() - (S.trickT[id] || 0) > 30 * 60e3) { S.trickT[id] = Date.now(); S.coins += 2; toast(tx('¡Muy bien, {name}! +2 🪙', { name: displayName() })); }
  else toast(tx('¡Muy bien, {name}!', { name: displayName() }));
  if (typeof friendsTrick === 'function') friendsTrick(id); // tus amigos de la quedada lo ven
  normalize(); save(); updateUI();
}
function playTrick(id, speed = 1) {
  A.trick = { id, t0: performance.now(), dur: TRICK[id].dur / speed };
  A.targetX = A.x;
  if (id === 'bark') sfx('bark');
  if (id === 'dance') for (let i = 0; i < 4; i++) setTimeout(() => A.particles.push({ type: 'note', x: A.x + Math.random() * 50 - 25, y: GROUND - 90, vx: Math.random() * 30 - 15, vy: -30, life: 1.4 }), i * 500 / speed);
}

/* ---------------- Animaciones ---------------- */
function dogR(sp, stage) {
  const P = ensureBreed(sp);
  const size = stage <= 1 ? 1 + ((P.size || 1) - 1) * 0.4 : (P.size || 1);
  return STAGE_R[stage] * size;
}
const easeIO = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
function speechBubble(x, y, txt) {
  g.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif'; g.textAlign = 'center';
  const w = g.measureText(txt).width + 14;
  path(() => { g.rect(x - w / 2, y - 12, w, 17); g.moveTo(x - 4, y + 5); g.lineTo(x - 9, y + 12); g.lineTo(x + 3, y + 5); }, '#efe3cc', INK, 1.8);
  g.fillStyle = INK; g.fillText(txt, x, y + 1); g.textAlign = 'left';
}
// dibuja al perro haciendo el truco id; p = progreso 0..1
function drawTrickDog(sp, stage, id, p, x, baseY, o) {
  const R = dogR(sp, stage);
  const D = (xx, yy, extra) => drawDog(sp, stage, xx, yy, Object.assign({}, o, { moving: false }, extra));
  const hold = easeIO(Math.min(p * 4, (1 - p) * 4, 1));
  const shadow = k => E(x, baseY, R * 1.1 * k, R * 0.13 * k, 'rgba(22,14,20,0.2)');
  let info;
  g.save();
  switch (id) {
    case 'sit': info = D(x, baseY, { sit: hold, mood: p > 0.4 ? 'happy' : 'normal' }); break;
    case 'bark':
      info = D(x, baseY, { sit: hold, mood: 'happy' });
      if (p > 0.15 && p < 0.9) speechBubble(x + R * 0.9, info.headY - R * 1.1, tx('¡Guau!'));
      break;
    case 'paw': {
      info = D(x, baseY, { sit: hold, paw: easeIO(Math.min((p - 0.2) * 4, (0.95 - p) * 4, 1)), mood: p > 0.35 ? 'happy' : 'normal' });
      const k = easeIO(Math.min((p - 0.3) * 4, (0.9 - p) * 4, 1));
      if (k > 0) { // tu mano
        const hx = x + R * 0.55 + (1 - k) * 60, hy = baseY - R * 0.62;
        E(hx + 6, hy, 9, 6, '#f0c8a8', 0, INK, 1.4);
        for (let i = 0; i < 4; i++) E(hx - 2, hy - 4.5 + i * 3, 4, 1.7, '#f0c8a8', 0, INK, 1);
        path(() => g.rect(hx + 12, hy - 6, 30, 12), '#5a3a72', INK, 1.4);
      }
      break;
    }
    case 'down': info = D(x, baseY, { lying: p > 0.12 && p < 0.9, mood: 'happy' }); break;
    case 'spin': {
      const a = TAU * easeIO(p), c = Math.cos(a);
      shadow(1);
      g.translate(x, 0); g.scale(Math.max(0.12, Math.abs(c)) * (c < 0 ? -1 : 1), 1);
      info = D(0, baseY, { facing: Math.sin(a) >= 0 ? 1 : -1, moving: true, noShadow: true, mood: 'happy' });
      break;
    }
    case 'dead': {
      const k = p < 0.2 ? easeIO(p / 0.2) : p > 0.82 ? easeIO(1 - (p - 0.82) / 0.18) : 1;
      shadow(1 + 0.4 * k);
      g.translate(x + R * 0.4 * k, baseY - R * 0.9 * k); g.rotate(-Math.PI / 2 * k);
      info = D(0, 0, { mood: k > 0.8 ? 'sleep' : p > 0.82 ? 'happy' : 'sad', noShadow: true });
      g.restore(); g.save();
      if (k > 0.9) { g.globalAlpha = 0.85; speechBubble(x - R * 0.3, baseY - R * 1.6, '✖_✖'); }
      break;
    }
    case 'hoop': {
      const hx = x, hy = baseY - R * 1.55, rx = R * 0.32, ry = R * 0.95;
      line(hx, hy + ry, hx, baseY + 2, INK, 4); line(hx, hy + ry, hx, baseY + 2, '#7a4c3c', 2);
      E(hx, hy, rx, ry, null, 0, INK, 5.5); E(hx, hy, rx, ry, null, 0, '#c0283e', 3);
      const jx = x - R * 1.6 + R * 3.2 * easeIO(p), jy = Math.sin(Math.PI * p) * R * 1.35;
      E(jx, baseY, R * 1.1 * (1 - jy / (R * 3)), R * 0.12, 'rgba(22,14,20,0.2)');
      info = D(jx, baseY - jy, { facing: 1, moving: true, noShadow: true, mood: 'happy' });
      path(() => g.ellipse(hx, hy, rx, ry, 0, -Math.PI / 2, Math.PI / 2), null, INK, 5.5);
      path(() => g.ellipse(hx, hy, rx, ry, 0, -Math.PI / 2, Math.PI / 2), null, '#c0283e', 3);
      for (let i = -2; i <= 2; i++) E(hx + rx * Math.cos(i * 0.6) * 0.98, hy + ry * Math.sin(i * 0.6), 1.6, 3, '#efe3cc');
      break;
    }
    case 'dance': {
      const b = Math.sin(p * TAU * 4);
      shadow(1);
      g.translate(x, baseY); g.rotate(b * 0.15);
      info = D(0, -Math.abs(b) * R * 0.18, { facing: Math.sin(p * TAU * 2) > 0 ? 1 : -1, mood: 'happy', moving: true, noShadow: true, paw: Math.max(0, b) });
      break;
    }
    case 'backflip': {
      const jy = Math.sin(Math.PI * p) * R * 2.3;
      shadow(Math.max(0.4, 1 - jy / (R * 3)));
      g.translate(x, baseY - R * 1.1 - jy); g.rotate(-TAU * easeIO(p));
      info = D(0, R * 1.1, { noShadow: true, mood: 'happy' });
      break;
    }
    default: info = D(x, baseY, {});
  }
  g.restore();
  return info;
}
