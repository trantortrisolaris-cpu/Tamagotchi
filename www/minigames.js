'use strict';
/* =========================================================
   Huellitas — minijuegos con el perro
   La afinidad cuenta: cuanto más te quiere, mejor obedece.
   ========================================================= */

let MG = null;
const MG_INFO = {
  catch: { icon: '🎾', name: '¡Al vuelo!', desc: 'Arrastra el dedo para moverlo y atrapa lo que cae. ¡El chocolate no!' },
  agility: { icon: '🏁', name: 'Agility', desc: 'Toca la pantalla para saltar vallas y charcos. Recoge huesos.' },
  hide: { icon: '🪴', name: '¿Dónde está el hueso?', desc: 'Sigue la maceta del hueso. Tu perro puede olfatearlo… si te hace caso.' },
};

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
  if (S.energy < 15) { toast('Está demasiado cansado para jugar.'); sadFor(1200); return; }
  $('#mgAction').disabled = false;
  MG = MG_MAKERS[id]();
  MG.id = id; MG.floats = MG.floats || [];
  showPanel('mg');
  $('#mgAction').classList.toggle('hidden', !MG.actionLabel);
  if (MG.actionLabel) $('#mgAction').textContent = MG.actionLabel;
  setMgText(MG.intro || MG_INFO[id].desc);
  sfx('click');
}
function setMgText(txt) { $('#mgText').textContent = txt; }
function finishMinigame(r, msg) {
  MG = null;
  const coins = Math.max(0, Math.round(r.coins || 0));
  S.coins += coins;
  S.happy += r.happy || 0; S.energy -= r.energy || 0; S.hunger -= r.hunger || 0; S.fitness += r.fitness || 0;
  S.hygiene -= r.dirt || 0;
  addAffinity(r.aff || 0);
  normalize(); addXP(Math.round(r.xp || 0));
  happyFor(2000); burst('heart', 4);
  toast(`${msg} +${coins} 🪙${r.aff >= 0.5 ? ` · +${r.aff.toFixed(1)} 💞` : ''}`, 3200);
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
      intro: 'Arrastra el dedo por la pantalla: tu perro te seguirá.',
      pointer(type, x) { if (type !== 'up') this.target = Math.max(30, Math.min(W - 30, x)); },
      update(dt) {
        this.elapsed += dt; this.time -= dt;
        // distracciones si aún no te tiene mucha confianza
        if (this.elapsed > this.nextDistract) {
          this.nextDistract = this.elapsed + 5 + Math.random() * 4;
          if (aff < 55 && Math.random() < (55 - aff) / 55) {
            this.distractUntil = this.elapsed + 1.4;
            floatText(this, this.x, 120, ['¡Una mariposa!', 'Snif, snif…', '¿Y eso?'][Math.floor(Math.random() * 3)], '#ffe27a');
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
              floatText(this, it.x, it.y - 10, '¡Chocolate no! Es malo para él', '#ff8f8f');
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
            if (it.k !== 'choc') { if (this.combo >= 5) floatText(this, it.x, GROUND - 10, 'Combo perdido', '#ffd0a0'); this.combo = 0; }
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
          quit ? `Has dejado el juego con ${s} puntos.` : s >= 40 ? `¡Increíble! ${s} puntos.` : `¡Fin! ${s} puntos.`);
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
      actionLabel: '⤴ ¡Salta!',
      intro: `Toca la pantalla para saltar. Vidas: ${lives} (más afinidad = más vidas).`,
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
            floatText(this, DX, GROUND - 70, o.k === 'charco' ? '¡Chof!' : '¡Ay!', '#ff9f9f');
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
          quit ? `Carrera abandonada: ${d} m.` : `¡Carrera terminada! ${d} metros.`);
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
      actionLabel: '👃 ¡Busca!',
      intro: 'Fíjate bien en la maceta que esconde el hueso…',
      setupRound() {
        this.phase = 'show'; this.pt = 0; this.pick = -1; this.hintUsed = false; this.sniffPot = -1; this.dogTarget = 285;
        const b = Math.floor(Math.random() * 3);
        this.pots.forEach((p, i) => { p.bone = i === b; p.lift = 0; p.slot = i; p.x = XS[i]; p.y = 0; });
        const n = 3 + this.round;
        this.dur = Math.max(0.2, 0.6 * Math.pow(0.86, this.round - 1));
        this.swaps = [];
        for (let i = 0; i < n; i++) { const a = Math.floor(Math.random() * 3); this.swaps.push([a, (a + 1 + Math.floor(Math.random() * 2)) % 3]); }
        this.swapIdx = 0;
        setMgText(`Ronda ${this.round}: ¡fíjate dónde está el hueso!`);
        $('#mgAction').disabled = true;
      },
      action() {
        if (this.phase !== 'pick' || this.hintUsed) return;
        this.hintUsed = true; $('#mgAction').disabled = true;
        const p = 0.3 + 0.7 * aff / 100;
        const right = this.pots.findIndex(q => q.bone);
        this.sniffPot = Math.random() < p ? right : Math.floor(Math.random() * 3);
        this.dogTarget = this.pots[this.sniffPot].x + 2;
        setMgText(aff >= 70 ? '¡Confía en su olfato!' : aff >= 35 ? 'Está olfateando… ¿te hará caso?' : 'Olfatea un poco… no parece muy convencido.');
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
          floatText(this, this.pots[i].x, GROUND - 60, `¡Bien! +${c} 🪙`, '#ffe27a');
          setMgText(`¡Lo encontraste! Ronda ${this.round} superada.`);
        } else { sfx('no'); sadFor(1200); setMgText('¡Ahí no estaba!'); }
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
          if (this.pt > 1.8) { this.phase = 'shuffle'; this.pt = 0; setMgText('Barajando…'); }
        } else if (this.phase === 'shuffle') {
          const [a, b] = this.swaps[this.swapIdx];
          const pa = this.pots.find(p => p.slot === a), pb = this.pots.find(p => p.slot === b);
          const k = Math.min(1, this.pt / this.dur), e = k * k * (3 - 2 * k);
          pa.x = XS[a] + (XS[b] - XS[a]) * e; pa.y = -Math.sin(Math.PI * e) * 16;
          pb.x = XS[b] + (XS[a] - XS[b]) * e; pb.y = Math.sin(Math.PI * e) * 10;
          if (k >= 1) {
            pa.slot = b; pb.slot = a; pa.y = pb.y = 0; tone(300 + this.swapIdx * 20, 0.04, 0, 'triangle');
            this.swapIdx++; this.pt = 0;
            if (this.swapIdx >= this.swaps.length) { this.phase = 'pick'; setMgText('¿Dónde está el hueso? Toca una maceta.'); $('#mgAction').disabled = false; }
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
        hudText(`Ronda ${this.round}/8`, 8, 18);
        hudText(`🪙 ${this.coins}`, W - 8, 18, 'right');
        drawFloats(this, dt);
      },
      finish(quit, all) {
        const w = this.won;
        finishMinigame({ coins: this.coins, aff: quit ? 0.5 : Math.min(6, 1 + w * 1.2), happy: 8 + w * 3, energy: 6, hunger: 3, fitness: 1, xp: w * 5 },
          all ? '¡Campeón! Has superado las 8 rondas.' : quit ? 'Has dejado el juego.' : `Has superado ${w} ronda${w === 1 ? '' : 's'}.`);
      },
    };
    m.setupRound();
    return m;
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
