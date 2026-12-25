'use strict';
/* =========================================================
   Pupkin — minijuegos con el perro
   La afinidad cuenta: cuanto más te quiere, mejor obedece.
   ========================================================= */

let MG = null;
/* Catálogo: algunos se desbloquean con el nivel del perro, con monedas o aprendiendo trucos */
const GAMES = [
  { id: 'catch', icon: '🎾', name: '¡Al vuelo!', desc: 'Atrapa lo que cae, sin chocolate' },
  { id: 'agility', icon: '🏁', name: 'Agility', desc: 'Salta vallas y charcos' },
  { id: 'hide', icon: '🪴', name: '¿Dónde está el hueso?', desc: 'Sigue la maceta' },
  { id: 'dig', icon: '⛏️', name: 'Excava el tesoro', desc: 'Busca bajo los montículos', lvl: 4 },
  { id: 'bubbles', icon: '🫧', name: 'Pompas', desc: 'Explótalas, pero no las moradas', price: 80 },
  { id: 'simon', icon: '🧠', name: 'Copia los trucos', desc: 'Memoriza lo que hace', tricks: 3 },
  { id: 'rhythm', icon: '🎵', name: 'Baile perruno', desc: 'Toca al ritmo de la música', lvl: 8, price: 150 },
];
const GAME = Object.fromEntries(GAMES.map(x => [x.id, x]));
// motivo por el que está bloqueado ('' si se puede jugar); buy = solo falta pagar
function gameLock(gm) {
  if (gm.lvl && S.level < gm.lvl) return { why: tx('Nivel {n}', { n: gm.lvl }) };
  if (gm.tricks && learnedTricks().length < gm.tricks) return { why: tx('Aprende {n} trucos', { n: gm.tricks }) };
  if (gm.price && !(S.unlocked || {})[gm.id]) return { why: `🪙 ${gm.price}`, buy: true };
  return null;
}
function renderGames() {
  $('#p-games').innerHTML = GAMES.map(gm => {
    const lock = gameLock(gm);
    return `<button class="act game${lock ? ' locked' : ''}" data-game="${gm.id}"><span>${lock && !lock.buy ? '🔒' : gm.icon}</span><b>${tx(gm.name)}</b><small>${lock ? lock.why : tx(gm.desc)}</small></button>`;
  }).join('') + `<button class="act back" data-back>↩ ${tx('Volver')}</button>`;
}
function tryGame(id) {
  const gm = GAME[id], lock = gameLock(gm);
  if (!lock) { startMinigame(id); return; }
  if (!lock.buy) { toast(tx('Bloqueado: {why}.', { why: lock.why })); sfx('no'); return; }
  if (S.coins < gm.price) { toast(tx('Necesitas {n} 🪙 para desbloquear «{g}».', { n: gm.price, g: tx(gm.name) })); sfx('no'); return; }
  if (!confirm(tx('¿Desbloquear «{g}» por {n} monedas?', { g: tx(gm.name), n: gm.price }))) return;
  S.coins -= gm.price; bump('spent', gm.price); S.unlocked = S.unlocked || {}; S.unlocked[id] = true;
  sfx('coin'); toast(tx('¡Nuevo juego desbloqueado: {g}!', { g: tx(gm.name) }));
  save(); renderGames(); updateUI();
}

function dogOpts(t, extra) { return Object.assign({ t, facing: 0, mood: 'normal', gear: gearFor() }, extra); }
function floatText(m, x, y, txt, color = '#fff3dc') { m.floats.push({ x, y, txt, color, life: 1.1 }); }
function drawFloats(m, dt) {
  for (const f of m.floats) { f.life -= dt; f.y -= 22 * dt; }
  m.floats = m.floats.filter(f => f.life > 0);
  g.textAlign = 'center'; g.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  for (const f of m.floats) {
    g.globalAlpha = Math.min(1, f.life * 1.5);
    g.lineWidth = 3; g.strokeStyle = INK; g.strokeText(f.txt, f.x, f.y);
    g.fillStyle = f.color; g.fillText(f.txt, f.x, f.y);
  }
  g.globalAlpha = 1; g.textAlign = 'left';
}
function hudText(txt, x, y, align = 'left', size = 13) {
  g.font = `bold ${size}px "Trebuchet MS", Verdana, sans-serif`; g.textAlign = align;
  g.lineWidth = 3.5; g.strokeStyle = INK; g.strokeText(txt, x, y);
  g.fillStyle = '#fff3dc'; g.fillText(txt, x, y); g.textAlign = 'left';
}
const hearts = n => '❤'.repeat(Math.max(0, n));

function startMinigame(id) {
  if (!canAct()) return;
  if (S.energy < 15) { toast(tx('Está demasiado cansado para jugar.')); sadFor(1200); return; }
  $('#mgAction').disabled = false;
  MG = MG_MAKERS[id]();
  MG.id = id; MG.floats = MG.floats || [];
  showPanel('mg');
  $('#mgAction').classList.toggle('hidden', !MG.actionLabel);
  if (MG.actionLabel) $('#mgAction').textContent = MG.actionLabel;
  setMgButtons(MG.buttons);
  setMgText(MG.intro || tx(GAME[id].desc));
  sfx('click');
}
function setMgText(txt) { $('#mgText').textContent = txt; }
function setMgButtons(list) {
  const box = $('#mgBtns');
  box.classList.toggle('hidden', !list);
  box.innerHTML = (list || []).map(b => `<button class="act" data-mgb="${b.id}"><span>${b.icon}</span><b>${b.label}</b></button>`).join('');
}
function finishMinigame(r, msg) {
  MG = null;
  setMgButtons(null);
  const coins = Math.max(0, Math.round((r.coins || 0) * (S.owned.balon_oro ? 1.15 : 1)));
  S.coins += coins;
  S.happy += r.happy || 0; S.energy -= r.energy || 0; S.hunger -= r.hunger || 0; S.fitness += r.fitness || 0;
  S.hygiene -= r.dirt || 0;
  addAffinity(r.aff || 0);
  normalize(); addXP(Math.round(r.xp || 0));
  happyFor(2000); burst('heart', 4);
  toast(`${msg} +${coins} 🪙${r.aff >= 0.5 ? ` · +${r.aff.toFixed(1)} 💞` : ''}`, 3200);
  S.games = (S.games || 0) + 1;
  showPanel('actions'); updateUI(); save();
}

const MG_MAKERS = {
  /* ---------- ¡Al vuelo!: atrapa lo que cae ---------- */
  catch() {
    const aff = S.affinity;
    const items = [];
    const hasFrisbee = !!S.owned.frisbee;
    return {
      time: 45, elapsed: 0, score: 0, combo: 0, lives: 3, coins: 0, x: 160, target: 160, facing: 0,
      spawnT: 0.6, distractUntil: 0, nextDistract: 5, info: null, items,
      speed: 200 * (0.5 + 0.5 * aff / 100) * (S.stage === 4 ? 0.8 : 1),
      intro: tx('Arrastra el dedo por la pantalla: tu perro te seguirá.'),
      pointer(type, x) { if (type !== 'up') this.target = Math.max(30, Math.min(W - 30, x)); },
      update(dt) {
        this.elapsed += dt; this.time -= dt;
        // distracciones si aún no te tiene mucha confianza
        if (this.elapsed > this.nextDistract) {
          this.nextDistract = this.elapsed + 5 + Math.random() * 4;
          if (aff < 55 && Math.random() < (55 - aff) / 55) {
            this.distractUntil = this.elapsed + 1.4;
            floatText(this, this.x, 120, [tx('¡Una mariposa!'), tx('Snif, snif…'), tx('¿Y eso?')][Math.floor(Math.random() * 3)], '#ffe27a');
          }
        }
        const distracted = this.elapsed < this.distractUntil;
        const dx = this.target - this.x;
        if (!distracted && Math.abs(dx) > 2) { this.x += Math.sign(dx) * Math.min(Math.abs(dx), this.speed * dt); this.facing = Math.sign(dx); }
        else this.facing = distracted ? (Math.sin(this.elapsed * 5) > 0 ? 1 : -1) : 0;
        this.moving = !distracted && Math.abs(dx) > 2;
        // generar objetos
        this.spawnT -= dt;
        if (this.spawnT <= 0 && this.time > 1) {
          this.spawnT = Math.max(0.42, 1.05 - this.elapsed * 0.014) * (0.7 + Math.random() * 0.6);
          const r = Math.random();
          let k = 'ball';
          if (this.elapsed > 4 && r < 0.17) k = 'choc';
          else if (r < 0.37) k = 'bone';
          else if (r < 0.41 && this.elapsed > 8) k = 'gold';
          else if (hasFrisbee && r < 0.58) k = 'frisbee';
          items.push({ k, x: 20 + Math.random() * (W - 40), y: -12, vy: (k === 'frisbee' ? 38 : 55) + this.elapsed * 1.8 + Math.random() * 30, vx: (Math.random() - 0.5) * 40, ph: Math.random() * 6, rot: 0 });
        }
        for (const it of items) {
          it.y += it.vy * dt; it.rot += dt * 4;
          it.x += (it.k === 'frisbee' ? Math.sin(this.elapsed * 2 + it.ph) * 60 : it.vx) * dt;
          if (it.x < 14 || it.x > W - 14) it.vx = -it.vx;
          const inf = this.info;
          if (inf && !it.done && Math.abs(it.x - inf.headX) < inf.R * 0.95 && Math.abs(it.y - (inf.headY + inf.R * 0.2)) < inf.R * 0.8) {
            it.done = true;
            if (it.k === 'choc') {
              this.lives--; this.combo = 0; sadFor(1000); sfx('no');
              floatText(this, it.x, it.y - 10, tx('¡Chocolate no! Es malo para él'), '#ff8f8f');
            } else {
              this.combo++;
              const mult = Math.min(4, 1 + Math.floor(this.combo / 5));
              const pts = { ball: 1, frisbee: 2, bone: 2, gold: 5 }[it.k] * mult;
              this.score += pts;
              if (it.k === 'bone') this.coins += 1;
              if (it.k === 'gold') this.coins += 4;
              happyFor(500); tone(700 + Math.min(10, this.combo) * 40, 0.07);
              floatText(this, it.x, it.y - 10, `+${pts}${mult > 1 ? ` x${mult}` : ''}`, it.k === 'gold' ? '#ffe27a' : '#fff3dc');
            }
          } else if (it.y > GROUND + 14 && !it.done) {
            it.done = true;
            if (it.k !== 'choc') { if (this.combo >= 5) floatText(this, it.x, GROUND - 10, tx('Combo perdido'), '#ffd0a0'); this.combo = 0; }
          }
        }
        for (let i = items.length - 1; i >= 0; i--) if (items[i].done) items.splice(i, 1);
        setMgText(`⏱ ${Math.ceil(Math.max(0, this.time))} s · ⭐ ${this.score}${this.combo >= 5 ? ` · combo x${Math.min(4, 1 + Math.floor(this.combo / 5))}` : ''}`);
        if (this.time <= 0 || this.lives <= 0) this.finish(false);
      },
      draw(t) {
        for (const it of items) E(it.x, GROUND + 10, 6 * (0.4 + it.y / GROUND * 0.6), 2, 'rgba(0,0,0,0.13)');
        const distracted = this.elapsed < this.distractUntil;
        this.info = drawDog(S.species, S.stage, this.x, GROUND + 8, dogOpts(t, { facing: this.facing, moving: this.moving, mood: currentMood(performance.now()) === 'sad' ? 'sad' : (distracted ? 'normal' : 'happy') }));
        for (const it of items) drawCatchItem(it, t);
      },
      hud(dt) {
        hudText(hearts(this.lives), 8, 18);
        hudText(`⭐ ${this.score}`, W - 8, 18, 'right');
        hudText(`${Math.ceil(Math.max(0, this.time))}`, W / 2, 20, 'center', 16);
        drawFloats(this, dt);
      },
      finish(quit) {
        const s = this.score;
        finishMinigame({ coins: this.coins + s / 3, aff: quit ? 0.5 : Math.min(6, 1.5 + s / 12), happy: 10 + Math.min(25, s / 2), energy: 12, hunger: 6, fitness: 4, xp: s },
          quit ? tx('Has dejado el juego con {n} puntos.', { n: s }) : s >= 40 ? tx('¡Increíble! {n} puntos.', { n: s }) : tx('¡Fin! {n} puntos.', { n: s }));
      },
    };
  },

  /* ---------- Agility: corre y salta ---------- */
  agility() {
    const aff = S.affinity;
    const lives = 1 + (aff >= 35 ? 1 : 0) + (aff >= 70 ? 1 : 0);
    const DX = 84;
    return {
      runner: true, scroll: 0, speed: 125, dist: 0, y: 0, vy: 0, lives, inv: 0, obs: [], bones: [], next: 1.2, coins: 0, info: null,
      actionLabel: '⤴ ' + tx('¡Salta!'),
      intro: tx('Toca la pantalla para saltar. Vidas: {n} (más afinidad = más vidas).', { n: lives }),
      jump() { if (this.y <= 0.5) { this.vy = 340; tone(520, 0.06); } },
      pointer(type) { if (type === 'down') this.jump(); },
      action() { this.jump(); },
      update(dt) {
        this.speed = Math.min(290, this.speed + dt * 4.5);
        this.scroll += this.speed * dt; this.dist += this.speed * dt / 22;
        this.y += this.vy * dt; this.vy -= 950 * dt;
        if (this.y <= 0) { this.y = 0; this.vy = 0; }
        this.inv -= dt;
        this.next -= dt;
        if (this.next <= 0) {
          const kinds = ['valla', 'valla', 'cono', 'charco', 'tronco'];
          const k = kinds[Math.floor(Math.random() * kinds.length)];
          this.obs.push({ k, x: W + 30 });
          if (Math.random() < 0.6) for (let i = 0; i < 3; i++) this.bones.push({ x: W + 30 + (i - 1) * 22, y: 52 + Math.sin((i / 2) * Math.PI) * 26 });
          else if (Math.random() < 0.5) this.bones.push({ x: W + 130, y: 18 });
          this.next = (190 + Math.random() * 170) / this.speed;
        }
        for (const o of this.obs) o.x -= this.speed * dt;
        for (const b of this.bones) b.x -= this.speed * dt;
        this.obs = this.obs.filter(o => o.x > -40);
        this.bones = this.bones.filter(b => b.x > -20 && !b.got);
        // colisiones
        const inf = this.info, R = inf ? inf.R : 30;
        const x0 = DX - R * 0.55, x1 = DX + R * 0.75;
        for (const o of this.obs) {
          const [w, h] = OBST[o.k];
          if (o.hit || o.x + w / 2 < x0 || o.x - w / 2 > x1) continue;
          if (this.y < h - 2) {
            o.hit = true;
            if (this.inv > 0) continue;
            this.lives--; this.inv = 1.3; sadFor(900); sfx('no');
            floatText(this, DX, GROUND - 70, o.k === 'charco' ? tx('¡Chof!') : tx('¡Ay!'), '#ff9f9f');
            if (o.k === 'charco') this.dirt = (this.dirt || 0) + 6;
          }
        }
        for (const b of this.bones) {
          const by = GROUND - b.y;
          if (!b.got && b.x > x0 - 6 && b.x < x1 + 6 && by > GROUND - this.y - R * 2.3 && by < GROUND - this.y + 4) {
            b.got = true; this.coins++; tone(990, 0.05); floatText(this, b.x, by - 8, '+1 🪙', '#ffe27a');
          }
        }
        setMgText(`🏁 ${Math.floor(this.dist)} m · 🦴 ${this.coins} · ${hearts(this.lives)}`);
        if (this.lives <= 0) this.finish(false);
      },
      draw(t) {
        for (const o of this.obs) drawObstacle(o, t);
        for (const b of this.bones) drawBoneItem(b.x, GROUND - b.y, 0.9, Math.sin(t * 4 + b.x * 0.05) * 0.3);
        E(DX, GROUND + 8, 26 * Math.max(0.4, 1 - this.y / 140), 4, 'rgba(0,0,0,0.15)');
        if (this.inv > 0 && Math.floor(this.inv * 10) % 2) return;
        this.info = drawDog(S.species, S.stage, DX, GROUND + 8 - this.y, dogOpts(t, { facing: 1, moving: this.y <= 0, mood: this.inv > 0 ? 'sad' : 'happy' }));
      },
      hud(dt) {
        hudText(hearts(this.lives), 8, 18);
        hudText(`${Math.floor(this.dist)} m`, W / 2, 20, 'center', 16);
        hudText(`🦴 ${this.coins}`, W - 8, 18, 'right');
        drawFloats(this, dt);
      },
      finish(quit) {
        const d = Math.floor(this.dist);
        finishMinigame({ coins: this.coins + d / 30, aff: quit ? 0.5 : Math.min(6, 1 + d / 60), happy: 12, energy: 18, hunger: 8, fitness: 8, xp: d / 5 + this.coins * 2, dirt: this.dirt || 0 },
          quit ? tx('Carrera abandonada: {n} m.', { n: d }) : tx('¡Carrera terminada! {n} metros.', { n: d }));
      },
    };
  },

  /* ---------- ¿Dónde está el hueso? ---------- */
  hide() {
    const aff = S.affinity;
    const XS = [78, 150, 222];
    const m = {
      round: 1, won: 0, coins: 0, pots: [0, 1, 2].map(i => ({ slot: i, x: XS[i], y: 0, lift: 0, bone: i === 1 })),
      phase: 'show', pt: 0, swaps: [], swapIdx: 0, pick: -1, hintUsed: false, dogX: 285, dogTarget: 285, sniffPot: -1, info: null,
      actionLabel: '👃 ' + tx('¡Busca!'),
      intro: tx('Fíjate bien en la maceta que esconde el hueso…'),
      setupRound() {
        this.phase = 'show'; this.pt = 0; this.pick = -1; this.hintUsed = false; this.sniffPot = -1; this.dogTarget = 285;
        const b = Math.floor(Math.random() * 3);
        this.pots.forEach((p, i) => { p.bone = i === b; p.lift = 0; p.slot = i; p.x = XS[i]; p.y = 0; });
        const n = 3 + this.round;
        this.dur = Math.max(0.2, 0.6 * Math.pow(0.86, this.round - 1));
        this.swaps = [];
        for (let i = 0; i < n; i++) { const a = Math.floor(Math.random() * 3); this.swaps.push([a, (a + 1 + Math.floor(Math.random() * 2)) % 3]); }
        this.swapIdx = 0;
        setMgText(tx('Ronda {n}: ¡fíjate dónde está el hueso!', { n: this.round }));
        $('#mgAction').disabled = true;
      },
      action() {
        if (this.phase !== 'pick' || this.hintUsed) return;
        this.hintUsed = true; $('#mgAction').disabled = true;
        const p = 0.3 + 0.7 * aff / 100;
        const right = this.pots.findIndex(q => q.bone);
        this.sniffPot = Math.random() < p ? right : Math.floor(Math.random() * 3);
        this.dogTarget = this.pots[this.sniffPot].x + 2;
        setMgText(aff >= 70 ? tx('¡Confía en su olfato!') : aff >= 35 ? tx('Está olfateando… ¿te hará caso?') : tx('Olfatea un poco… no parece muy convencido.'));
      },
      pointer(type, x, y) {
        if (type !== 'down' || this.phase !== 'pick') return;
        const i = this.pots.findIndex(p => Math.abs(x - p.x) < 26 && y > GROUND - 50 && y < GROUND + 20);
        if (i < 0) return;
        this.pick = i; this.phase = 'reveal'; this.pt = 0; $('#mgAction').disabled = true;
        const ok = this.pots[i].bone;
        if (ok) {
          const c = Math.round((2 + this.round) * (this.hintUsed ? 0.5 : 1));
          this.coins += c; this.won++; sfx('win'); happyFor(1200);
          floatText(this, this.pots[i].x, GROUND - 60, tx('¡Bien! +{n} 🪙', { n: c }), '#ffe27a');
          setMgText(tx('¡Lo encontraste! Ronda {n} superada.', { n: this.round }));
        } else { sfx('no'); sadFor(1200); setMgText(tx('¡Ahí no estaba!')); }
      },
      update(dt) {
        this.pt += dt;
        const dx = this.dogTarget - this.dogX;
        this.dogMoving = Math.abs(dx) > 1.5;
        if (this.dogMoving) this.dogX += Math.sign(dx) * Math.min(Math.abs(dx), 110 * dt);
        if (this.sniffPot >= 0 && !this.dogMoving && this.phase === 'pick') this.sniffing = true;
        if (this.phase === 'show') {
          const b = this.pots.find(p => p.bone);
          b.lift = this.pt < 0.3 ? this.pt / 0.3 : this.pt < 1.3 ? 1 : Math.max(0, 1 - (this.pt - 1.3) / 0.3);
          if (this.pt > 1.8) { this.phase = 'shuffle'; this.pt = 0; setMgText(tx('Barajando…')); }
        } else if (this.phase === 'shuffle') {
          const [a, b] = this.swaps[this.swapIdx];
          const pa = this.pots.find(p => p.slot === a), pb = this.pots.find(p => p.slot === b);
          const k = Math.min(1, this.pt / this.dur), e = k * k * (3 - 2 * k);
          pa.x = XS[a] + (XS[b] - XS[a]) * e; pa.y = -Math.sin(Math.PI * e) * 16;
          pb.x = XS[b] + (XS[a] - XS[b]) * e; pb.y = Math.sin(Math.PI * e) * 10;
          if (k >= 1) {
            pa.slot = b; pb.slot = a; pa.y = pb.y = 0; tone(300 + this.swapIdx * 20, 0.04, 0, 'triangle');
            this.swapIdx++; this.pt = 0;
            if (this.swapIdx >= this.swaps.length) { this.phase = 'pick'; setMgText(tx('¿Dónde está el hueso? Toca una maceta.')); $('#mgAction').disabled = false; }
          }
        } else if (this.phase === 'reveal') {
          const ok = this.pots[this.pick].bone;
          this.pots[this.pick].lift = Math.min(1, this.pt / 0.3);
          if (!ok && this.pt > 0.6) this.pots.find(p => p.bone).lift = Math.min(1, (this.pt - 0.6) / 0.3);
          if (this.pt > (ok ? 1.5 : 2.2)) {
            if (ok && this.round < 8) { this.round++; this.dogTarget = 285; this.sniffPot = -1; this.sniffing = false; this.setupRound(); }
            else this.finish(false, ok);
          }
        }
        if (this.phase !== 'pick') this.sniffing = false;
      },
      draw(t) {
        const order = [...this.pots].sort((a, b) => a.y - b.y);
        for (const p of order) drawPot(p, t);
        if (this.sniffPot >= 0 && this.phase === 'pick' && !this.dogMoving) hudPaw(this.pots[this.sniffPot].x, GROUND - 64 + Math.sin(t * 6) * 2);
        const facing = this.dogMoving ? Math.sign(this.dogTarget - this.dogX) : 0;
        this.info = drawDog(S.species, S.stage, this.dogX, GROUND + 32, dogOpts(t, { facing, moving: this.dogMoving, mood: this.sniffing ? 'normal' : currentMood(performance.now()) }));
      },
      hud(dt) {
        hudText(`${tx('Ronda')} ${this.round}/8`, 8, 18);
        hudText(`🪙 ${this.coins}`, W - 8, 18, 'right');
        drawFloats(this, dt);
      },
      finish(quit, all) {
        const w = this.won;
        finishMinigame({ coins: this.coins, aff: quit ? 0.5 : Math.min(6, 1 + w * 1.2), happy: 8 + w * 3, energy: 6, hunger: 3, fitness: 1, xp: w * 5 },
          all ? tx('¡Campeón! Has superado las 8 rondas.') : quit ? tx('Has dejado el juego.') : w === 1 ? tx('Has superado 1 ronda.') : tx('Has superado {n} rondas.', { n: w }));
      },
    };
    m.setupRound();
    return m;
  },
  /* ---------- Excava el tesoro ---------- */
  dig() {
    const aff = S.affinity;
    const loot = ['gold', 'bag', 'bag', 'bag', 'bone', 'bone', 'bone', 'bone', 'shoe', 'worm', 'none', 'none'].sort(() => Math.random() - 0.5);
    const mounds = loot.map((k, i) => { const r = Math.floor(i / 4), c = i % 4; return { k, x: 58 + c * 68 + (r % 2) * 14, y: GROUND - 8 + r * 13, s: 0.8 + r * 0.12, dug: 0 }; });
    const good = mounds.filter(m => m.k === 'gold' || m.k === 'bag').sort(() => Math.random() - 0.5);
    const hints = aff >= 75 ? 2 : aff >= 40 ? 1 : 0;
    good.slice(0, hints).forEach(m => { m.hint = true; });
    return {
      digs: 6 + (aff >= 60 ? 1 : 0), coins: 0, found: 0, x: 160, target: 160, busy: null, endT: 0, mounds,
      intro: tx('Toca un montículo para que excave. ¡Tienes {n} intentos!', { n: 6 + (aff >= 60 ? 1 : 0) }) + (hints ? ' ' + tx('El olfato de tu perro te da pistas 👃') : ''),
      pointer(type, x, y) {
        if (type !== 'down' || this.busy || this.digs <= 0) return;
        let best = null, bd = 1e9;
        for (const m of mounds) { const d = Math.hypot(x - m.x, (y - m.y) * 1.6); if (!m.dug && d < 34 && d < bd) { bd = d; best = m; } }
        if (!best) return;
        this.busy = best; this.target = best.x; this.digs--;
      },
      update(dt) {
        const dx = this.target - this.x;
        this.moving = Math.abs(dx) > 1.5;
        if (this.moving) { this.x += Math.sign(dx) * Math.min(Math.abs(dx), 140 * dt); this.facing = Math.sign(dx); } else this.facing = 0;
        const m = this.busy;
        if (m && !this.moving) {
          m.dug += dt / 0.9;
          if (Math.random() < dt * 25) A.particles.push({ type: 'dirt', x: m.x + Math.random() * 16 - 8, y: m.y - 4, vx: Math.random() * 80 - 40, vy: -60 - Math.random() * 40, life: 0.6 });
          if (Math.random() < dt * 6) tone(140 + Math.random() * 60, 0.04, 0, 'triangle', 0.05);
          if (m.dug >= 1) {
            m.dug = 1; this.busy = null;
            const val = { gold: 15, bag: 5, bone: 2, shoe: 0, worm: 0, none: 0 }[m.k];
            this.coins += val; if (val) this.found++;
            const msg = { gold: tx('¡Un cofre del tesoro!'), bag: tx('¡Una bolsa de monedas!'), bone: tx('¡Un hueso!'), shoe: tx('Un zapato viejo…'), worm: tx('Una lombriz…'), none: tx('Nada…') }[m.k];
            floatText(this, m.x, m.y - 30, val ? `${msg} +${val} 🪙` : msg, val ? '#f2c14e' : '#efe3cc');
            if (val) { sfx(m.k === 'gold' ? 'evolve' : 'coin'); happyFor(1200); } else { sfx('no'); }
            if (this.digs <= 0) this.endT = 1.6;
          }
        }
        if (this.endT > 0) { this.endT -= dt; if (this.endT <= 0) this.finish(false); }
        setMgText(tx('⛏️ Intentos: {n} · 🪙 {c}', { n: this.digs, c: this.coins }));
      },
      draw(t2) {
        for (const m of mounds) drawMound(m, t2);
        this.info = drawDog(S.species, S.stage, this.x, GROUND + 32, dogOpts(t2, { facing: this.facing, moving: this.moving, mood: this.busy && !this.moving ? 'happy' : 'normal' }));
      },
      hud(dt) { hudText(`⛏️ ${this.digs}`, 8, 18); hudText(`🪙 ${this.coins}`, W - 8, 18, 'right'); drawFloats(this, dt); },
      finish(quit) {
        finishMinigame({ coins: this.coins, aff: quit ? 0.4 : 1 + this.found * 0.5, happy: 10 + this.found * 2, energy: 10, hunger: 5, fitness: 3, xp: 6 + this.coins, dirt: 12 },
          quit ? tx('Has dejado de excavar.') : tx('¡Excavación terminada! Has encontrado {n} cosas de valor.', { n: this.found }));
      },
    };
  },

  /* ---------- Pompas ---------- */
  bubbles() {
    const aff = S.affinity;
    const bubs = [];
    return {
      time: 40, score: 0, lives: 3, coins: 0, x: 160, jx: 160, jump: 0, jumpH: 0, spawnT: 0.4, el: 0,
      intro: tx('Toca las pompas para que tu perro salte a explotarlas. ¡Las moradas no!'),
      pointer(type, x, y) {
        if (type !== 'down') return;
        let best = null, bd = 1e9;
        for (const b of bubs) { const d = Math.hypot(x - b.x, y - b.y); if (!b.pop && d < b.r + 10 && d < bd) { bd = d; best = b; } }
        if (!best) return;
        best.pop = 0.25; this.jx = best.x; this.jump = 0.45; this.jumpH = Math.min(110, Math.max(20, GROUND - best.y - 40));
        if (best.k === 'cursed') { this.lives--; sadFor(1000); sfx('no'); floatText(this, best.x, best.y, tx('¡Puaj!'), '#c58ae8'); }
        else {
          const pts = best.k === 'gold' ? 5 : best.r > 15 ? 1 : 2;
          this.score += pts; if (best.k === 'gold') this.coins += 2;
          tone(600 + Math.random() * 500, 0.06); floatText(this, best.x, best.y, `+${pts}`, best.k === 'gold' ? '#f2c14e' : '#efe3cc');
        }
      },
      update(dt) {
        this.el += dt; this.time -= dt; this.spawnT -= dt;
        if (this.spawnT <= 0 && this.time > 1) {
          this.spawnT = Math.max(0.3, 0.8 - this.el * 0.012) * (0.6 + Math.random() * 0.8);
          const r = Math.random();
          const k = r < 0.12 + this.el * 0.004 ? 'cursed' : r < 0.2 + this.el * 0.004 ? 'gold' : 'normal';
          bubs.push({ k, x: 20 + Math.random() * (W - 40), y: GROUND + 20, r: k === 'gold' ? 8 : 9 + Math.random() * 9, vy: 32 + Math.random() * 30 + this.el, ph: Math.random() * 6 });
        }
        for (const b of bubs) {
          if (b.pop) { b.pop -= dt; if (b.pop <= 0) b.dead = true; continue; }
          b.y -= b.vy * dt; b.x += Math.sin(this.el * 2 + b.ph) * 20 * dt;
          if (b.y < -20) b.dead = true;
        }
        for (let i = bubs.length - 1; i >= 0; i--) if (bubs[i].dead) bubs.splice(i, 1);
        const dx = this.jx - this.x;
        this.x += Math.sign(dx) * Math.min(Math.abs(dx), 260 * (0.6 + 0.4 * aff / 100) * dt);
        if (this.jump > 0) this.jump -= dt;
        setMgText(`⏱ ${Math.ceil(Math.max(0, this.time))} s · ⭐ ${this.score}`);
        if (this.time <= 0 || this.lives <= 0) this.finish(false);
      },
      draw(t2) {
        const jy = this.jump > 0 ? Math.sin(Math.PI * (1 - this.jump / 0.45)) * this.jumpH : 0;
        E(this.x, GROUND + 8, 30, 4, 'rgba(22,14,20,0.18)');
        drawDog(S.species, S.stage, this.x, GROUND + 8 - jy, dogOpts(t2, { mood: 'happy', moving: Math.abs(this.jx - this.x) > 2, facing: Math.abs(this.jx - this.x) > 2 ? Math.sign(this.jx - this.x) : 0, noShadow: true }));
        for (const b of bubs) drawBubble(b, t2);
      },
      hud(dt) { hudText(hearts(this.lives), 8, 18); hudText(`⭐ ${this.score}`, W - 8, 18, 'right'); hudText(`${Math.ceil(Math.max(0, this.time))}`, W / 2, 20, 'center', 16); drawFloats(this, dt); },
      finish(quit) {
        const s2 = this.score;
        finishMinigame({ coins: this.coins + s2 / 4, aff: quit ? 0.4 : Math.min(5, 1 + s2 / 15), happy: 10 + Math.min(20, s2 / 2), energy: 12, hunger: 5, fitness: 5, xp: s2 },
          quit ? tx('Has dejado las pompas con {n} puntos.', { n: s2 }) : tx('¡Fin! {n} puntos.', { n: s2 }));
      },
    };
  },

  /* ---------- Copia los trucos (memoria) ---------- */
  simon() {
    const pool = learnedTricks().sort(() => Math.random() - 0.5).slice(0, 4);
    const pick = () => pool[Math.floor(Math.random() * pool.length)].id;
    const m = {
      seq: [pick(), pick()], idx: 0, phase: 'show', pt: -0.8, round: 1, cur: null, curT: 0, curDur: 1,
      buttons: pool.map(tr => ({ id: tr.id, icon: tr.icon, label: tx(tr.name) })),
      intro: tx('Mira los trucos que hace tu perro y repítelos en el mismo orden.'),
      play(id, dur) { this.cur = id; this.curT = 0; this.curDur = dur; if (id === 'bark') sfx('bark'); else tone(440 + pool.findIndex(x => x.id === id) * 110, 0.12); },
      press(id) {
        if (this.phase !== 'input') return;
        this.play(id, 0.8);
        if (id !== this.seq[this.idx]) {
          this.phase = 'over'; this.pt = 0; sfx('no'); sadFor(1500);
          floatText(this, 160, 90, tx('¡Era «{trick}»!', { trick: tx(TRICK[this.seq[this.idx]].name) }), '#ff9f9f');
          return;
        }
        this.idx++;
        if (this.idx >= this.seq.length) {
          floatText(this, 160, 80, tx('¡Ronda {n} superada!', { n: this.round }), '#f2c14e'); sfx('win'); happyFor(900);
          this.round++; this.seq.push(pick()); this.idx = 0; this.phase = 'show'; this.pt = -1.2;
          if (this.round > 12) { this.phase = 'over'; this.pt = 0; }
        }
      },
      update(dt) {
        this.pt += dt; this.curT += dt;
        if (this.cur && this.curT >= this.curDur) this.cur = null;
        const step = 1.25;
        if (this.phase === 'show') {
          setMgText(tx('Ronda {n}: ¡fíjate bien!', { n: this.round }));
          if (this.pt >= 0) {
            const i = Math.floor(this.pt / step);
            if (i < this.seq.length && this.idx === i) { this.play(this.seq[i], 1.0); this.idx++; }
            if (i >= this.seq.length) { this.phase = 'input'; this.idx = 0; }
          }
        } else if (this.phase === 'input') setMgText(tx('Tu turno: {a} de {b}', { a: this.idx + 1, b: this.seq.length }));
        else if (this.phase === 'over' && this.pt > 1.8) this.finish(false);
        $('#mgBtns').classList.toggle('dis', this.phase !== 'input');
      },
      draw(t2) {
        const o = dogOpts(t2, {});
        if (this.cur) drawTrickDog(S.species, S.stage, this.cur, Math.min(1, this.curT / this.curDur), 160, GROUND + 8, o);
        else drawDog(S.species, S.stage, 160, GROUND + 8, Object.assign(o, { mood: this.phase === 'over' ? 'sad' : 'normal' }));
      },
      hud(dt) { hudText(tx('Ronda {n}', { n: this.round }), 8, 18); drawFloats(this, dt); },
      finish(quit) {
        const r = this.round - 1;
        finishMinigame({ coins: r * 2.5, aff: quit ? 0.4 : Math.min(6, 1 + r * 0.6), happy: 8 + r * 2, energy: 8, hunger: 3, fitness: 1, xp: 5 + r * 5 },
          quit ? tx('Has dejado el juego.') : tx('¡Has memorizado {n} rondas!', { n: r }));
      },
    };
    return m;
  },

  /* ---------- Baile perruno (ritmo) ---------- */
  rhythm() {
    const beat = 0.5, travel = 1.6, LANES = [70, 160, 250], HIT = 132;
    const notes = [];
    let tt = 2;
    for (let i = 0; i < 48; i++) {
      const r = Math.random();
      if (r < 0.75 || i < 4) notes.push({ at: tt, lane: Math.floor(Math.random() * 3) });
      if (r > 0.88 && i > 8) notes.push({ at: tt + beat / 2, lane: Math.floor(Math.random() * 3) });
      tt += beat;
    }
    const MEL = [392, 440, 523, 587, 659];
    return {
      el: 0, score: 0, combo: 0, best: 0, hits: 0, misses: 0, notes, end: tt + 1.5, lastBeat: -1, pulse: 0, flash: [0, 0, 0],
      intro: tx('Toca la columna cuando la huella llegue a la línea. ¡Tu perro bailará al ritmo!'),
      pointer(type, x) {
        if (type !== 'down') return;
        const lane = x < 115 ? 0 : x < 205 ? 1 : 2;
        this.flash[lane] = 0.15;
        let best = null, bd = 1e9;
        for (const n of notes) if (!n.done && n.lane === lane) { const d = Math.abs(n.at - this.el); if (d < bd) { bd = d; best = n; } }
        if (!best || bd > 0.25) return;
        best.done = true;
        if (bd < 0.09) { this.combo++; this.score += 3 * Math.min(4, 1 + Math.floor(this.combo / 8)); best.res = 'p'; floatText(this, LANES[lane], HIT - 16, tx('¡Perfecto!'), '#f2c14e'); }
        else if (bd < 0.18) { this.combo++; this.score += 1; best.res = 'g'; floatText(this, LANES[lane], HIT - 16, tx('¡Bien!'), '#efe3cc'); }
        else { this.combo = 0; best.res = 'm'; this.misses++; }
        if (best.res !== 'm') { this.hits++; tone(MEL[(lane * 2 + this.combo) % 5], 0.12, 0, 'triangle', 0.08); happyFor(400); }
        this.best = Math.max(this.best, this.combo);
      },
      update(dt) {
        this.el += dt; this.pulse = Math.max(0, this.pulse - dt * 4);
        for (let i = 0; i < 3; i++) this.flash[i] = Math.max(0, this.flash[i] - dt);
        const b = Math.floor(this.el / beat);
        if (b !== this.lastBeat && this.el < this.end - 1.5) { this.lastBeat = b; this.pulse = 1; tone(b % 4 === 0 ? 98 : 147, 0.07, 0, 'triangle', 0.06); }
        for (const n of notes) if (!n.done && this.el - n.at > 0.25) { n.done = true; n.res = 'm'; this.combo = 0; this.misses++; }
        setMgText(tx('⭐ {s} · combo {c}', { s: this.score, c: this.combo }));
        if (this.el >= this.end) this.finish(false);
      },
      draw(t2) {
        g.save(); g.translate(160, GROUND + 8); g.scale(0.72, 0.72);
        const ph = (this.el / (beat * 8)) % 1;
        drawTrickDog(S.species, S.stage, 'dance', ph, 0, 0, dogOpts(t2, {}));
        g.restore();
        for (let i = 0; i < 3; i++) {
          g.fillStyle = `rgba(22,14,20,${0.25 + this.flash[i] * 2})`; g.fillRect(LANES[i] - 28, 0, 56, HIT + 14);
          line(LANES[i] - 28, 0, LANES[i] - 28, HIT + 14, 'rgba(239,227,204,0.25)', 1);
        }
        line(30, HIT, 290, HIT, '#efe3cc', 2 + this.pulse * 2);
        for (let i = 0; i < 3; i++) E(LANES[i], HIT, 15, 6, null, 0, '#efe3cc', 1.5);
        for (const n of notes) {
          if (n.done && n.res !== 'm') continue;
          const y = HIT - (n.at - this.el) / travel * HIT;
          if (y < -12 || y > HIT + 30) continue;
          g.globalAlpha = n.res === 'm' ? 0.35 : 1;
          hudPaw(LANES[n.lane], y);
          g.globalAlpha = 1;
        }
      },
      hud(dt) { hudText(`⭐ ${this.score}`, W - 8, 18, 'right'); hudText(`x${this.combo}`, 8, 18); drawFloats(this, dt); },
      finish(quit) {
        const acc = this.hits / Math.max(1, this.hits + this.misses);
        finishMinigame({ coins: this.score / 5, aff: quit ? 0.4 : Math.min(6, 1 + acc * 4), happy: 12 + acc * 15, energy: 10, hunger: 4, fitness: 4, xp: this.score / 2 },
          quit ? tx('Has dejado el baile.') : tx('¡Baile terminado! Precisión {p} %, mejor combo {c}.', { p: Math.round(acc * 100), c: this.best }));
      },
    };
  },

};

/* ---------- Dibujos de los minijuegos ---------- */
function drawBoneItem(x, y, s, rot = 0, gold = false) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  const c = gold ? '#ffd23f' : '#fff6e0', st = gold ? '#a87a00' : INK;
  if (gold) { const gr = g.createRadialGradient(0, 0, 2, 0, 0, 20); gr.addColorStop(0, 'rgba(255,230,120,0.6)'); gr.addColorStop(1, 'rgba(255,230,120,0)'); g.fillStyle = gr; g.fillRect(-20, -20, 40, 40); }
  const parts = () => { g.rect(-9, -3, 18, 6); for (const [cx, cy] of [[-10, -3.2], [-10, 3.2], [10, -3.2], [10, 3.2]]) { g.moveTo(cx + 3.6, cy); g.arc(cx, cy, 3.6, 0, TAU); } };
  path(parts, null, st, 2.6); path(parts, c);
  line(-6, -1, 6, -1, 'rgba(255,255,255,0.7)', 1);
  g.restore();
}
function drawCatchItem(it, t) {
  const { x, y } = it;
  if (it.k === 'ball') {
    E(x, y, 6.5, 6.5, radial(x, y, 6.5, '#efff7a', '#c5d82a'), 0, INK, 1.2);
    path(() => g.arc(x - 6, y, 5, -1, 1), null, '#fff', 1.2); path(() => g.arc(x + 6, y, 5, Math.PI - 1, Math.PI + 1), null, '#fff', 1.2);
  } else if (it.k === 'frisbee') {
    E(x, y, 11, 4, '#e63946', Math.sin(t * 3 + it.ph) * 0.3, INK, 1.2);
    E(x, y - 1, 6, 1.8, 'rgba(255,255,255,0.35)', Math.sin(t * 3 + it.ph) * 0.3);
  } else if (it.k === 'bone' || it.k === 'gold') drawBoneItem(x, y, 0.75, it.rot, it.k === 'gold');
  else if (it.k === 'choc') {
    g.save(); g.translate(x, y); g.rotate(Math.sin(it.rot) * 0.4);
    path(() => g.rect(-8, -5, 16, 10), '#5a3014', INK, 1.2);
    for (const gx of [-4, 0, 4]) line(gx, -5, gx, 5, '#3a1c08', 0.8);
    path(() => { g.moveTo(-8, -5); g.lineTo(-1, -5); g.lineTo(-3, 5); g.lineTo(-8, 5); g.closePath(); }, '#c9c9d2', INK, 1);
    line(-12, -10, 12, 10, '#e63946', 2.2);
    g.restore();
  }
}
const OBST = { valla: [12, 26], cono: [14, 20], charco: [36, 4], tronco: [28, 15] };
function drawObstacle(o, t) {
  const x = o.x, y = GROUND + 6;
  if (o.k === 'valla') {
    const tilt = o.hit ? 0.5 : 0;
    g.save(); g.translate(x, y); g.rotate(tilt);
    for (const s of [-1, 1]) path(() => g.rect(s * 7 - 1.5, -26, 3, 26), '#f7f1e3', INK, 1);
    path(() => g.rect(-10, -26, 20, 5), '#e63946', INK, 1);
    g.fillStyle = '#fff'; for (let i = -6; i < 10; i += 8) g.fillRect(i, -25.5, 4, 4);
    path(() => g.rect(-10, -14, 20, 3), '#f7f1e3', INK, 0.8);
    g.restore();
  } else if (o.k === 'cono') {
    path(() => { g.moveTo(x - 8, y); g.lineTo(x - 2, y - 20); g.lineTo(x + 2, y - 20); g.lineTo(x + 8, y); g.closePath(); }, '#ff7b2a', INK, 1.2);
    path(() => { g.moveTo(x - 5, y - 9); g.lineTo(x + 5, y - 9); g.lineTo(x + 4, y - 13); g.lineTo(x - 4, y - 13); g.closePath(); }, '#fff');
    path(() => g.rect(x - 10, y - 2, 20, 3), '#ff7b2a', INK, 1);
  } else if (o.k === 'charco') {
    E(x, y - 1, 18, 4, 'rgba(110,140,185,0.75)', 0, INK, 1);
    E(x - 5, y - 2, 6, 1.2, 'rgba(255,255,255,0.5)');
    if (o.hit) for (let i = 0; i < 4; i++) E(x - 8 + i * 5, y - 8 - (i % 2) * 4, 1.6, 1.6, 'rgba(140,170,210,0.8)');
  } else if (o.k === 'tronco') {
    path(() => g.rect(x - 14, y - 15, 28, 15), '#8a5a36', INK, 1.2);
    for (let i = 0; i < 3; i++) line(x - 12, y - 12 + i * 4, x + 10, y - 12 + i * 4, 'rgba(40,20,5,0.4)', 0.8);
    E(x + 14, y - 7.5, 4, 7.5, '#d9b27a', 0, INK, 1.2);
    E(x + 14, y - 7.5, 2, 4, null, 0, 'rgba(120,70,30,0.6)', 0.7);
  }
}
function drawPot(p, t) {
  const x = p.x, base = GROUND + 4 + p.y, lift = p.lift * 30;
  E(x, GROUND + 6, 22, 4, 'rgba(0,0,0,0.15)');
  if (p.bone && p.lift > 0.05) drawBoneItem(x, GROUND, 0.9);
  const y = base - lift;
  // maceta boca abajo
  path(() => { g.moveTo(x - 17, y); g.lineTo(x - 13, y - 30); g.lineTo(x + 13, y - 30); g.lineTo(x + 17, y); g.closePath(); }, linear(x - 17, 0, x + 17, 0, [[0, '#d9804a'], [0.6, '#c2683a'], [1, '#9a4a24']]), INK, 1.5);
  path(() => g.rect(x - 19, y - 8, 38, 8), '#c96f3e', INK, 1.4);
  E(x, y - 30, 13, 2.6, '#9a4a24', 0, INK, 1.1);
  line(x - 9, y - 26, x - 12, y - 10, 'rgba(255,230,200,0.4)', 2);
}
function hudPaw(x, y) {
  E(x, y + 3, 5, 4, '#ffe27a', 0, INK, 1);
  for (const [dx, dy] of [[-5, -3], [-2, -6], [2, -6], [5, -3]]) E(x + dx, y + dy, 1.8, 2.2, '#ffe27a', 0, INK, 0.8);
}

function drawMound(m, t) {
  const { x, y, s: k } = m;
  if (m.dug > 0) {
    E(x, y, 20 * k, 6 * k, '#2a1a1e', 0, INK, 1.4);
    if (m.dug >= 1) {
      const up = Math.min(1, m.dug) * 10;
      if (m.k === 'gold') { path(() => g.rect(x - 9 * k, y - 10 - up, 18 * k, 11 * k), '#8a5a36', INK, 1.4); path(() => g.rect(x - 9 * k, y - 13 - up, 18 * k, 4 * k), '#e3b450', INK, 1.2); E(x, y - 6 - up, 2, 2, '#e3b450', 0, INK, 0.8); }
      else if (m.k === 'bag') { E(x, y - 6 - up * 0.5, 8 * k, 7 * k, '#b58a4a', 0, INK, 1.4); line(x - 3, y - 13 - up * 0.5, x + 3, y - 13 - up * 0.5, INK, 2); E(x, y - 6 - up * 0.5, 2.5, 2.5, '#e3b450'); }
      else if (m.k === 'bone') drawBoneItem(x, y - 5, 0.65 * k, 0.3);
      else if (m.k === 'shoe') path(() => { g.moveTo(x - 9, y - 2); g.lineTo(x - 9, y - 11); g.lineTo(x - 2, y - 11); g.quadraticCurveTo(x + 2, y - 5, x + 10, y - 4); g.lineTo(x + 10, y - 1); g.closePath(); }, '#5a3a32', INK, 1.3);
      else if (m.k === 'worm') path(() => { g.moveTo(x - 8, y - 3); g.quadraticCurveTo(x - 4, y - 10 + Math.sin(t * 6) * 2, x, y - 4); g.quadraticCurveTo(x + 4, y + 1, x + 8, y - 6); }, null, '#e889a8', 3);
    }
  }
  if (m.dug < 1) {
    const h = 1 - m.dug * 0.7;
    path(() => { g.moveTo(x - 22 * k, y + 3); g.quadraticCurveTo(x - 14 * k, y - 14 * k * h, x, y - 15 * k * h); g.quadraticCurveTo(x + 14 * k, y - 14 * k * h, x + 22 * k, y + 3); g.closePath(); }, '#6e4a36', INK, 1.6);
    for (const [a, b] of [[-8, -5], [5, -8], [10, -2]]) E(x + a * k, y + b * k * h, 1.6, 1.2, 'rgba(239,227,204,0.35)');
    if (m.hint) { hudPaw(x, y - 26 + Math.sin(t * 5) * 2); }
  }
}
function drawBubble(b, t) {
  const r = b.pop ? b.r * (1 + (0.25 - b.pop) * 5) : b.r;
  g.globalAlpha = b.pop ? b.pop * 4 : 1;
  const fill = b.k === 'cursed' ? 'rgba(123,63,160,0.55)' : b.k === 'gold' ? 'rgba(242,193,78,0.55)' : 'rgba(190,230,240,0.3)';
  E(b.x, b.y, r, r, fill, 0, b.k === 'cursed' ? '#3a1a4e' : INK, 1.5);
  E(b.x - r * 0.35, b.y - r * 0.35, r * 0.25, r * 0.16, 'rgba(255,255,255,0.8)', -0.6);
  if (b.k === 'cursed' && !b.pop) { // carita enfadada
    line(b.x - r * 0.45, b.y - r * 0.2, b.x - r * 0.15, b.y - r * 0.05, INK, 1.3);
    line(b.x + r * 0.45, b.y - r * 0.2, b.x + r * 0.15, b.y - r * 0.05, INK, 1.3);
    E(b.x, b.y + r * 0.35, r * 0.2, r * 0.1, INK);
  }
  g.globalAlpha = 1;
}
