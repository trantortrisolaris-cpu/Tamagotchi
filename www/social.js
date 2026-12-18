'use strict';
/* =========================================================
   Pupkin — modo multijugador: «quedadas» con un amigo
   Dos móviles se encuentran con un código de 4 letras. Los mensajes
   viajan por servidores MQTT públicos (sin cuenta ni servidor propio):
   se usan varios a la vez y se descartan los duplicados, así basta con
   que uno funcione en las dos redes.
   ========================================================= */

/* ---------------- MQTT 3.1.1 mínimo sobre WebSocket ---------------- */
const BROKERS = [
  { url: 'wss://broker.emqx.io:8084/mqtt' },
  { url: 'wss://broker.hivemq.com:8884/mqtt' },
  { url: 'wss://public.cloud.shiftr.io', user: 'public', pass: 'public' },
];
const TXT_ENC = new TextEncoder(), TXT_DEC = new TextDecoder();
function mqStr(s) { const b = TXT_ENC.encode(s); return [b.length >> 8, b.length & 255, ...b]; }
function mqPacket(head, body) {
  const len = []; let n = body.length;
  do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; len.push(d); } while (n > 0);
  const out = new Uint8Array(1 + len.length + body.length);
  out[0] = head; out.set(len, 1); out.set(body, 1 + len.length);
  return out;
}
class MqttLink {
  constructor(broker, topic, onMsg, onUp) {
    Object.assign(this, { broker, topic, onMsg, onUp, up: false, closed: false, buf: new Uint8Array(0), cid: 'hl' + Math.random().toString(36).slice(2, 12) });
    this.open();
  }
  open() {
    if (this.closed) return;
    let ws;
    try { ws = this.ws = new WebSocket(this.broker.url, ['mqtt']); } catch (e) { return; }
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => {
      let flags = 0x02; // sesión limpia
      const pay = mqStr(this.cid);
      if (this.broker.user) { flags |= 0xC0; pay.push(...mqStr(this.broker.user), ...mqStr(this.broker.pass)); }
      ws.send(mqPacket(0x10, [...mqStr('MQTT'), 4, flags, 0, 45, ...pay]));
    };
    ws.onmessage = e => { if (e.data instanceof ArrayBuffer) this.feed(new Uint8Array(e.data)); };
    ws.onerror = () => {};
    ws.onclose = () => {
      this.up = false; clearInterval(this.ping);
      if (!this.closed) this.retry = setTimeout(() => this.open(), 4000);
    };
  }
  feed(chunk) {
    const b = new Uint8Array(this.buf.length + chunk.length);
    b.set(this.buf); b.set(chunk, this.buf.length);
    let i = 0;
    while (b.length - i >= 2) {
      let mult = 1, len = 0, j = i + 1, byte;
      do {
        if (j >= b.length) { this.buf = b.slice(i); return; }
        byte = b[j++]; len += (byte & 127) * mult; mult *= 128;
      } while (byte & 128);
      if (j + len > b.length) break;
      this.packet(b[i], b.subarray(j, j + len));
      i = j + len;
    }
    this.buf = b.slice(i);
  }
  packet(h, body) {
    const type = h >> 4;
    if (type === 2) { // CONNACK
      if (body[1] !== 0) return;
      this.ws.send(mqPacket(0x82, [0, 1, ...mqStr(this.topic), 0]));
      this.up = true;
      this.ping = setInterval(() => { try { this.ws.send(new Uint8Array([0xC0, 0])); } catch (e) { /* nada */ } }, 20000);
      this.onUp();
    } else if (type === 3) { // PUBLISH
      const tl = (body[0] << 8) | body[1];
      let k = 2 + tl;
      if ((h >> 1) & 3) k += 2;
      this.onMsg(TXT_DEC.decode(body.subarray(k)));
    }
  }
  send(str) {
    if (!this.up) return;
    try { this.ws.send(mqPacket(0x30, [...mqStr(this.topic), ...TXT_ENC.encode(str)])); } catch (e) { /* nada */ }
  }
  close() {
    this.closed = true; this.up = false;
    clearTimeout(this.retry); clearInterval(this.ping);
    try { if (this.ws.readyState === 1) this.ws.send(new Uint8Array([0xE0, 0])); this.ws.close(); } catch (e) { /* nada */ }
  }
}

const NET = {
  id: Math.random().toString(36).slice(2, 10), links: [], seq: 0, seen: new Set(), seenQ: [], onMsg: null, onUp: null,
  join(code, onMsg) {
    this.leave();
    this.onMsg = onMsg;
    const topic = 'huellitas/v1/q/' + code;
    this.links = BROKERS.map(b => new MqttLink(b, topic, s => this.recv(s), () => { if (this.onUp) this.onUp(); }));
  },
  get up() { return this.links.some(l => l.up); },
  send(t, d) {
    const s = JSON.stringify({ f: this.id, s: ++this.seq, t, d });
    for (const l of this.links) l.send(s);
  },
  recv(str) {
    let m;
    try { m = JSON.parse(str); } catch (e) { return; }
    if (!m || typeof m !== 'object' || m.f === this.id || typeof m.t !== 'string') return;
    const k = m.f + ':' + m.s;
    if (this.seen.has(k)) return; // llegó también por otro servidor
    this.seen.add(k); this.seenQ.push(k);
    if (this.seenQ.length > 800) this.seen.delete(this.seenQ.shift());
    if (this.onMsg) this.onMsg(m);
  },
  leave() { for (const l of this.links) l.close(); this.links = []; },
};

/* ---------------- Estado de la quedada ---------------- */
const FR = {
  state: 'off', code: '', joiner: false, peer: null, peerId: '', lastHeard: 0, lastSent: 0, pending: '', pendingAt: 0,
  x: 250, targetX: 250, facing: 0, nextWander: 0, happyUntil: 0, moving: false, info: null, pets: 0,
};
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const r1 = v => Math.round(v * 10) / 10;

function myProfile() {
  return {
    n: S.name, sp: S.species, sx: S.sex, st: S.stage, lv: S.level, gear: gearFor(), sl: !!S.sleeping,
    en: Math.round(S.energy), af: Math.round(S.affinity), sick: !!S.sick, lit: S.lastLitter || 0, fam: (S.family || []).length,
  };
}
function validProfile(d) {
  return d && typeof d.n === 'string' && ensureBreed(d.sp) && [1, 2, 3, 4].includes(d.st) && (d.sx === 'm' || d.sx === 'f');
}

function friendsCreate() {
  let c = '';
  for (let i = 0; i < 4; i++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  friendsConnect(c, false);
}
function friendsConnect(code, joiner) {
  Object.assign(FR, { state: 'wait', code, joiner, peer: null, peerId: '', lastHeard: 0, pending: '' });
  NET.onUp = () => { NET.send('p', myProfile()); FR.lastSent = Date.now(); renderFriends(); };
  NET.join(code, onNetMsg);
  sfx('click'); renderFriends();
  setTimeout(() => {
    if (FR.state === 'wait' && FR.code === code && !NET.up) { toast(tx('No se puede conectar con la quedada. ¿Tienes internet?'), 3500); renderFriends(); }
  }, 10000);
}
function peerGone() {
  if (MG && MG.duo) MG.finish(true, true);
  Object.assign(FR, { state: 'wait', peer: null, peerId: '', pending: '' });
  renderFriends();
}
function friendsLeave(silent) {
  if (FR.state === 'off') return;
  if (NET.up) NET.send('bye', {});
  if (MG && MG.duo) MG.finish(true, true);
  NET.leave();
  Object.assign(FR, { state: 'off', code: '', peer: null, peerId: '', pending: '' });
  if (!silent) toast(tx('Os habéis despedido. ¡Hasta la próxima quedada!'));
  renderFriends();
}

function friendsTick() {
  if (FR.state === 'off') return;
  if (!S || !hasDog() || S.stage === 0) { friendsLeave(true); return; }
  const now = Date.now();
  if (NET.up && now - FR.lastSent > 2500) { FR.lastSent = now; NET.send('p', myProfile()); }
  if (FR.state === 'on' && now - FR.lastHeard > 15000) {
    toast(tx('Se ha perdido la conexión con {name}. Seguís en la quedada {code}…', { name: FR.peer.n, code: FR.code }), 3500);
    peerGone();
  }
  if (FR.pending && now - FR.pendingAt > (FR.pending === 'breed' ? 40000 : 9000)) {
    FR.pending = ''; toast(tx('Tu amigo no responde.'));
  }
  if (panel === 'friends') renderFriends();
}

function onNetMsg(m) {
  if (!S || !hasDog() || S.stage === 0) return;
  if (FR.peerId && m.f !== FR.peerId) return; // la quedada ya tiene dos jugadores
  const d = m.d || {};
  if (m.t === 'p') {
    if (!validProfile(d)) return;
    const first = !FR.peerId;
    FR.peerId = m.f; FR.peer = d; FR.lastHeard = Date.now();
    if (first) {
      FR.state = 'on';
      FR.x = FR.targetX = A.x < 160 ? 250 : 80;
      FR.happyUntil = performance.now() + 3000;
      NET.send('p', myProfile()); FR.lastSent = Date.now();
      sfx('bark'); burst('heart', 4, FR.x);
      toast('🐾 ' + tx('¡{name} ha venido a jugar a tu jardín!', { name: d.n }), 3500);
      if (panel !== 'friends' && panel === 'actions') showPanel('friends'); else renderFriends();
    }
    return;
  }
  if (!FR.peerId) return;
  FR.lastHeard = Date.now();
  switch (m.t) {
    case 'bye': toast(tx('{name} se ha ido a casa. ¡Hasta pronto!', { name: FR.peer.n }), 3000); peerGone(); break;
    case 'pet':
      toast('💞 ' + tx('Tu amigo acaricia a {name}.', { name: displayName() }), 1800);
      happyFor(1200); burst('heart', 2); S.happy = clamp(S.happy + 1); break;
    case 'greq': onGameRequest(); break;
    case 'gok': if (FR.pending === 'game') { FR.pending = ''; startDuo(true); } break;
    case 'gno': FR.pending = ''; toast(d.why || tx('Ahora no puede jugar.'), 3000); break;
    case 'gs': case 'gi': case 'gend': case 'gquit': if (MG && MG.duo) MG.net(m); break;
    case 'breq': onBreedRequest(); break;
    case 'byes': if (FR.pending === 'breed') { FR.pending = ''; makeLitter(); } break;
    case 'bno': FR.pending = ''; toast(d.why || tx('{name} prefiere esperar.', { name: FR.peer.n }), 3500); break;
    case 'litter': receiveLitter(d); break;
  }
}

/* ---------------- El perro del amigo en tu jardín ---------------- */
function drawFriendDog(t, now, dt) {
  if (!together() || MG) return;
  const P = FR.peer;
  const awake = !P.sl;
  if (awake && now > FR.nextWander) {
    FR.targetX = Math.random() < 0.6 ? clamp(A.x + (Math.random() < 0.5 ? -80 : 80), 60, 270) : 90 + Math.random() * 160;
    FR.nextWander = now + 2000 + Math.random() * 4000;
    if (Math.random() < 0.3) { FR.happyUntil = now + 1500; if (!S.sleeping) happyFor(1500); } // se ponen a jugar
  }
  const dx = FR.targetX - FR.x;
  FR.moving = awake && Math.abs(dx) > 1;
  if (FR.moving) { FR.x += Math.sign(dx) * Math.min(Math.abs(dx), 40 * dt); FR.facing = Math.sign(dx); }
  else FR.facing = 0;
  const mood = !awake ? 'sleep' : now < FR.happyUntil ? 'happy' : P.sick ? 'sick' : 'normal';
  FR.info = drawDog(P.sp, P.st, FR.x, GROUND + 5, { t: t + 0.7, facing: FR.facing, mood, moving: FR.moving, gear: P.gear || {}, lying: !awake });
  nameTag(`${P.n} ${sexIcon(P.sx)}`, FR.x, FR.info.headY - FR.info.R * 1.55);
}
function nameTag(txt, x, y) {
  g.font = 'bold 9px "Trebuchet MS", Verdana, sans-serif'; g.textAlign = 'center';
  const w = g.measureText(txt).width + 10;
  path(() => g.roundRect ? g.roundRect(x - w / 2, y - 9, w, 13, 4) : g.rect(x - w / 2, y - 9, w, 13), '#efe3cc', INK, 1.5);
  g.fillStyle = INK; g.fillText(txt, x, y + 1); g.textAlign = 'left';
}
// tocar al perro del amigo para acariciarlo
function petFriendAt(x, y) {
  if (!together() || MG || FR.peer.sl) return false;
  if (Math.abs(x - FR.x) > 40 || y < GROUND - 110) return false;
  if (hasDog() && !S.sleeping && Math.abs(x - A.x) < Math.abs(x - FR.x)) return false;
  FR.happyUntil = performance.now() + 900;
  burst('heart', 1, FR.x); tone(880, .06);
  if (++FR.pets % 3 === 0) NET.send('pet', {});
  return true;
}

/* ---------------- Los otros perros de tu familia ---------------- */
const FAM_POS = [];
function famReset() { FAM_POS.length = 0; }
function drawFamily(t, now, dt) {
  if (!S.family || !S.family.length || S.stage === 0) return;
  const sleepy = S.sleeping;
  S.family.slice(0, 3).forEach((f, i) => {
    const p = FAM_POS[i] || (FAM_POS[i] = { x: 190 + i * 36, tx: 190 + i * 36, next: 0, facing: 0 });
    if (sleepy) p.tx = BED_X + 40 + i * 26;
    else if (now > p.next) { p.tx = 150 + Math.random() * 140; p.next = now + 3000 + Math.random() * 5000; }
    const dx = p.tx - p.x, mv = Math.abs(dx) > 1;
    if (mv) { p.x += Math.sign(dx) * Math.min(Math.abs(dx), 30 * dt); p.facing = Math.sign(dx); } else p.facing = 0;
    const asleep = sleepy && !mv;
    g.save(); g.translate(p.x, GROUND + 1); g.scale(0.78, 0.78);
    drawDog(f.species, Math.max(1, f.stage), 0, 0, { t: t + i * 1.3, facing: p.facing, mood: asleep ? 'sleep' : 'normal', moving: mv, lying: asleep });
    g.restore();
  });
}

/* ---------------- Jugar juntos: ¡a por la pelota! ---------------- */
function gameBlock() {
  if (!hasDog() || S.stage === 0) return tx('tu perro aún no se ha despertado');
  if (S.sleeping) return tx('{name} está durmiendo', { name: displayName() });
  if (S.energy < 15) return tx('{name} está demasiado cansado', { name: displayName() });
  if (MG || T.running || S.walk) return tx('{name} está ocupado', { name: displayName() });
  return '';
}
function friendsPlay() {
  if (FR.state !== 'on') return;
  const b = gameBlock();
  if (b) { toast(cap(b) + '.'); sfx('no'); return; }
  if (FR.peer.sl) { toast(tx('{name} está durmiendo.', { name: FR.peer.n })); return; }
  FR.pending = 'game'; FR.pendingAt = Date.now();
  NET.send('greq', {}); sfx('click');
  toast(tx('Llamando a {name}…', { name: FR.peer.n }));
}
function onGameRequest() {
  // si los dos pulsan a la vez, organiza el de id menor
  if (FR.pending === 'game' && NET.id < FR.peerId) return;
  FR.pending = '';
  const b = gameBlock();
  if (b) { NET.send('gno', { why: tx('No puede jugar ahora: {why}.', { why: b }) }); return; }
  NET.send('gok', {});
  startDuo(false);
}
function startDuo(auth) {
  for (const id of ['#shop', '#menu', '#help']) $(id).classList.add('hidden');
  MG = makeDuo(auth); MG.id = 'duo';
  showPanel('mg');
  $('#mgAction').classList.add('hidden');
  setMgText(MG.intro);
  sfx('evolve');
}
function drawBall(x, y) {
  E(x, y, 5.5, 5.5, '#d9e64a', 0, INK, 1.6);
  path(() => g.arc(x - 6, y, 5, -0.9, 0.9), null, '#fffbe8', 1.1);
}
function makeDuo(auth) {
  const slow = S.stage === 4 ? 0.8 : 1;
  const ball = { x: 160, y: 60, vx: 0, vy: 0, held: 1.3, by: '' };
  const FLOOR = GROUND + 8;
  return {
    duo: true, auth, time: 45, floats: [], ball, me: 0, them: 0, sendT: 0, done: false, lastS: 0,
    x: auth ? 100 : 220, target: auth ? 100 : 220, ox: auth ? 220 : 100, oxs: auth ? 220 : 100, facing: 0, ofacing: 0, peer: FR.peer,
    intro: tx('Arrastra el dedo para mover a {name}. ¡Coge la pelota antes que {peer}!', { name: displayName(), peer: FR.peer.n }),
    pointer(type, x) { if (type !== 'up') this.target = clamp(x, 24, W - 24); },
    throwBall() {
      const left = Math.random() < 0.5;
      Object.assign(ball, { x: left ? 24 : W - 24, y: 80, vx: (left ? 1 : -1) * (70 + Math.random() * 120), vy: -110 - Math.random() * 90, held: 0, by: '' });
    },
    update(dt) {
      if (this.done) return;
      const dx = this.target - this.x;
      if (Math.abs(dx) > 1) { this.x += Math.sign(dx) * Math.min(Math.abs(dx), 165 * slow * dt); this.facing = Math.sign(dx); }
      else this.facing = 0;
      const odx = this.ox - this.oxs;
      this.oxs += odx * Math.min(1, dt * 10);
      this.ofacing = Math.abs(odx) > 2 ? Math.sign(odx) : 0;
      this.time -= dt; this.sendT -= dt;
      if (ball.held > 0) {
        ball.held -= dt;
        if (this.auth && ball.held <= 0) this.throwBall();
      } else {
        ball.vy += 300 * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        if (ball.x < 10) { ball.x = 10; ball.vx = Math.abs(ball.vx); }
        if (ball.x > W - 10) { ball.x = W - 10; ball.vx = -Math.abs(ball.vx); }
        if (ball.y > FLOOR) { ball.y = FLOOR; ball.vy = -Math.abs(ball.vy) * 0.68; ball.vx *= 0.86; if (Math.abs(ball.vy) < 30) ball.vy = 0; }
        if (this.auth && ball.y > FLOOR - 42) {
          const dm = Math.abs(ball.x - this.x), dt2 = Math.abs(ball.x - this.ox);
          if (Math.min(dm, dt2) < 22) this.score(dm <= dt2 ? 'me' : 'them');
        }
      }
      if (this.auth) {
        if (this.sendT <= 0) {
          this.sendT = 0.08;
          NET.send('gs', { bx: r1(ball.x), by: r1(ball.y), vx: r1(ball.vx), vy: r1(ball.vy), h: ball.held > 0 ? r1(ball.held) : 0, w: ball.by === 'me' ? 'a' : ball.by === 'them' ? 'b' : '', a: this.me, b: this.them, t: r1(this.time), x: r1(this.x) });
        }
        if (this.time <= 0) { NET.send('gend', { a: this.me, b: this.them }); this.end(); }
      } else if (this.sendT <= 0) { this.sendT = 0.08; NET.send('gi', { x: r1(this.x) }); }
    },
    score(who) {
      Object.assign(ball, { held: 1.1, by: who, vx: 0, vy: 0 });
      if (who === 'me') this.me++; else this.them++;
      this.celebrate(who === 'me');
    },
    celebrate(mine) {
      floatText(this, mine ? this.x : this.oxs, GROUND - 92, mine ? tx('¡Mía!') : tx('¡De {name}!', { name: FR.peer ? FR.peer.n : tx('tu amigo') }), mine ? '#f2c14e' : '#efe3cc');
      if (mine) { sfx('win'); burst('star', 3, this.x); } else sfx('tap');
    },
    net(m) {
      const d = m.d || {};
      if (m.t === 'gi' && this.auth) { if (typeof d.x === 'number') this.ox = d.x; }
      else if (m.t === 'gs' && !this.auth) {
        if (m.s < this.lastS) return; // llegó tarde por otro servidor
        this.lastS = m.s;
        Object.assign(ball, { x: d.bx, y: d.by, vx: d.vx, vy: d.vy, held: d.h || 0, by: d.w === 'a' ? 'them' : d.w === 'b' ? 'me' : '' });
        if (d.b > this.me) this.celebrate(true);
        if (d.a > this.them) this.celebrate(false);
        this.me = d.b; this.them = d.a; this.time = d.t; this.ox = d.x;
      } else if (m.t === 'gend' && !this.auth) { this.me = d.b; this.them = d.a; this.end(); }
      else if (m.t === 'gquit') { toast(tx('{name} ha dejado el juego.', { name: FR.peer ? FR.peer.n : tx('Tu amigo') })); this.end(); }
    },
    draw(t, now, dt) {
      const P = FR.peer || this.peer;
      const oi = drawDog(P.sp, P.st, this.oxs, GROUND + 8, { t: t + 0.7, facing: this.ofacing, mood: ball.by === 'them' ? 'happy' : 'normal', moving: Math.abs(this.ox - this.oxs) > 2, gear: P.gear || {} });
      const mi = drawDog(S.species, S.stage, this.x, GROUND + 8, { t, facing: this.facing, mood: ball.by === 'me' ? 'happy' : 'normal', moving: Math.abs(this.target - this.x) > 1, gear: gearFor() });
      if (ball.held > 0 && ball.by) { const inf = ball.by === 'me' ? mi : oi; drawBall(inf.mouthX, inf.mouthY); }
      else if (ball.held <= 0) {
        const k = Math.max(0.3, 1 - (FLOOR - ball.y) / 160);
        E(ball.x, FLOOR + 2, 7 * k, 2 * k, 'rgba(22,14,20,0.3)');
        drawBall(ball.x, ball.y - 5);
      }
      nameTag(`${P.n} ${sexIcon(P.sx)}`, this.oxs, oi.headY - oi.R * 1.55);
      nameTag(tx('Tú'), this.x, mi.headY - mi.R * 1.55);
      drawFloats(this, dt);
    },
    hud() {
      const P = FR.peer || this.peer;
      hudText(`${displayName()}: ${this.me}`, 8, 18);
      hudText(`${P.n}: ${this.them}`, W - 8, 18, 'right');
      hudText(`${Math.max(0, Math.ceil(this.time))}`, W / 2, 18, 'center', 15);
    },
    end() {
      if (this.done) return;
      this.done = true;
      const P = FR.peer || this.peer;
      const win = this.me > this.them, tie = this.me === this.them;
      finishMinigame({ coins: 6 + this.me * 3 + (win ? 6 : 0), happy: 22, energy: 12, hunger: 6, fitness: 5, aff: win ? 2.5 : 2, xp: 14 + this.me * 3 },
        tie ? tx('¡Empate a {n}! Qué bien se lo han pasado.', { n: this.me }) : win ? tx('¡{name} gana {a} a {b}!', { name: displayName(), a: this.me, b: this.them }) : tx('{name} gana {a} a {b}. ¡La próxima!', { name: P.n, a: this.them, b: this.me }));
      if (FR.state !== 'off') showPanel('friends');
    },
    finish(quit, silent) { if (quit && !silent && NET.up) NET.send('gquit', {}); this.end(); },
  };
}

/* ---------------- Cachorros ---------------- */
function breedBlock() {
  const P = FR.peer;
  if (!P) return tx('no hay ningún amigo en la quedada');
  if (S.stage !== 3 || P.st !== 3) return tx('los dos tienen que ser adultos (ni cachorros, ni jóvenes, ni abuelitos)');
  if (S.sex === P.sx) return S.sex === 'f' ? tx('hace falta un macho y una hembra, y los dos son hembras') : tx('hace falta un macho y una hembra, y los dos son machos');
  if (S.sleeping || P.sl) return tx('los dos tienen que estar despiertos');
  if (S.sick || P.sick) return tx('los dos tienen que estar sanos');
  if (S.affinity < 40) return tx('{name} necesita afinidad 40 o más contigo', { name: displayName() });
  if (P.af < 40) return tx('{name} necesita más afinidad con su dueño', { name: P.n });
  const day = 24 * 3600e3, now = Date.now();
  if (now - (S.lastLitter || 0) < day || now - (P.lit || 0) < day) return tx('ya han tenido una camada hace poco (una al día)');
  if (S.family.length >= FAMILY_MAX || P.fam >= FAMILY_MAX) return tx('la familia ya está completa (máximo {n} perros más)', { n: FAMILY_MAX });
  return '';
}
function friendsBreed() {
  if (FR.state !== 'on') return;
  const b = breedBlock();
  if (b) { toast(tx('No pueden tener cachorros: {why}.', { why: b }), 3800); sfx('no'); return; }
  FR.pending = 'breed'; FR.pendingAt = Date.now();
  NET.send('breq', {}); sfx('click');
  toast(tx('Preguntando al dueño de {name}…', { name: FR.peer.n }), 3000);
}
function onBreedRequest() {
  const b = breedBlock();
  if (b) { NET.send('bno', { why: tx('No puede ser: {why}.', { why: b }) }); return; }
  const c = $('#breedAskCanvas');
  const k = Math.min(3, window.devicePixelRatio || 1);
  c.width = 220 * k; c.height = 110 * k;
  const cx = c.getContext('2d'); cx.setTransform(k, 0, 0, k, 0, 0);
  withCtx(cx, () => {
    drawHead(FR.peer.sp, 3, 58, 62, 30, { t: 0, mood: 'happy', facing: 1 });
    drawHead(S.species, 3, 162, 62, 30, { t: 0, mood: 'happy', facing: -1 });
    path(() => heartPath(110, 50, 13), '#e0344e', INK, 2);
  });
  $('#breedAskText').textContent = tx('{peer} y {name} se llevan de maravilla. ¿Quieres que tengan cachorros? Cada uno os llevaréis uno a casa.', { peer: FR.peer.n, name: displayName() });
  $('#breedAsk').classList.remove('hidden');
}
function makeLitter() {
  if (!FR.peer) return;
  const n = 2 + Math.floor(Math.random() * 3);
  const pups = [];
  for (let i = 0; i < n; i++) pups.push({ sp: mixOf(S.species, FR.peer.sp), sx: randomSex() });
  NET.send('litter', { pups, mine: 1 });
  showLitter(pups, 0);
}
function receiveLitter(d) {
  if (!d || !Array.isArray(d.pups) || !d.pups.length || d.pups.length > 6) return;
  if (!d.pups.every(p => p && ensureBreed(p.sp) && (p.sx === 'm' || p.sx === 'f'))) return;
  showLitter(d.pups, Math.min(d.pups.length - 1, d.mine | 0));
}
let litterPick = null;
function showLitter(pups, idx) {
  litterPick = pups[idx];
  S.lastLitter = Date.now();
  happyFor(4000); burst('heart', 10); sfx('evolve');
  save();
  const box = $('#litterPups');
  box.innerHTML = '';
  pups.forEach((p, i) => {
    const c = document.createElement('canvas');
    c.className = i === idx ? 'mine' : '';
    box.appendChild(c);
    drawPortrait(c, p.sp);
  });
  const P = ensureBreed(litterPick.sp);
  const f = litterPick.sx === 'f';
  $('#litterText').textContent = tx(f ? '¡{n} cachorros! El tuyo (marcado) es una hembra {icon}: {breed}. Los demás se van con familias que los cuidarán muy bien.' : '¡{n} cachorros! El tuyo (marcado) es un macho {icon}: {breed}. Los demás se van con familias que los cuidarán muy bien.', { n: pups.length, icon: sexIcon(litterPick.sx), breed: P.mix ? P.label.toLowerCase() : tx('de raza {b}', { b: P.label }) });
  $('#litterName').value = '';
  $('#litterOk').disabled = true;
  $('#litter').classList.remove('hidden');
}
function adoptPup() {
  const name = $('#litterName').value.trim();
  if (!name || !litterPick) return;
  const pup = Object.assign(dogFields(litterPick.sp, name, litterPick.sx), { stage: 1, hatch: 1, affinity: 50 });
  S.family.push(pup);
  litterPick = null;
  $('#litter').classList.add('hidden');
  save(); updateUI();
  toast(tx('¡{name} ya es de la familia! Desde el menú ⚙️ puedes elegir a quién cuidar.', { name }), 4000);
}

/* ---------------- Interfaz ---------------- */
function updateFriendBadge() { $('#friendBadge').classList.toggle('hidden', FR.state !== 'on'); }
function renderFriends() {
  const st = FR.state;
  $('#frIdle').classList.toggle('hidden', st !== 'off');
  $('#frWait').classList.toggle('hidden', st !== 'wait');
  $('#frOn').classList.toggle('hidden', st !== 'on');
  $('#frLeave').classList.toggle('hidden', st === 'off');
  if (st === 'off') {
    $('#frText').textContent = tx('Juntad a vuestros perros: uno crea la quedada y el otro escribe su código (hace falta internet).');
  } else if (st === 'wait') {
    $('#frCodeShow').textContent = FR.code;
    $('#frText').textContent = !NET.up ? tx('Conectando…')
      : FR.joiner ? tx('Buscando la quedada {code}… Tu amigo tiene que tenerla abierta.', { code: FR.code })
        : tx('Esperando a tu amigo: dile que pulse «Unirme» y escriba este código.');
  } else {
    const P = FR.peer;
    $('#frText').textContent = tx(P.sl ? '{name} ({info}, nivel {lv}) está en tu jardín, durmiendo. ¡Tócalo para acariciarlo!' : '{name} ({info}, nivel {lv}) está en tu jardín. ¡Tócalo para acariciarlo!', { name: P.n, info: sexIcon(P.sx) + ' ' + breedStageName(P.sp, P.st).toLowerCase(), lv: P.lv });
    const b = breedBlock();
    $('#frBreedInfo').textContent = b ? tx('Ahora no pueden') : tx('¡Pueden tener!');
    $('#frBreed').classList.toggle('off', !!b);
  }
  updateFriendBadge();
}
function bindFriends() {
  $('#frCreate').onclick = friendsCreate;
  $('#frJoinShow').onclick = () => { $('#frJoinRow').classList.toggle('hidden'); $('#frCode').focus(); };
  const join = () => {
    const c = $('#frCode').value.trim().toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(c)) { toast(tx('El código tiene 4 letras o números.')); return; }
    $('#frJoinRow').classList.add('hidden');
    friendsConnect(c, true);
  };
  $('#frJoin').onclick = join;
  $('#frCode').addEventListener('keydown', e => { if (e.key === 'Enter') join(); });
  $('#frCode').addEventListener('input', () => { $('#frCode').value = $('#frCode').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
  $('#frPlay').onclick = friendsPlay;
  $('#frBreed').onclick = friendsBreed;
  $('#frLeave').onclick = () => { sfx('click'); friendsLeave(false); };
  $('#frBack').onclick = () => { sfx('click'); showPanel('actions'); };
  $('#breedYes').onclick = () => {
    $('#breedAsk').classList.add('hidden');
    const b = FR.peer ? breedBlock() : tx('tu amigo se ha ido');
    if (b) { toast(tx('Ya no puede ser: {why}.', { why: b })); NET.send('bno', { why: tx('No puede ser: {why}.', { why: b }) }); return; }
    NET.send('byes', {}); toast(tx('¡Qué ilusión! 💕'), 2500);
  };
  $('#breedNo').onclick = () => { $('#breedAsk').classList.add('hidden'); NET.send('bno', { why: tx('El dueño de {name} prefiere esperar.', { name: displayName() }) }); };
  $('#litterName').addEventListener('input', () => { $('#litterOk').disabled = !$('#litterName').value.trim(); });
  $('#litterName').addEventListener('keydown', e => { if (e.key === 'Enter') adoptPup(); });
  $('#litterOk').onclick = adoptPup;
  window.addEventListener('pagehide', () => { if (FR.state !== 'off' && NET.up) NET.send('bye', {}); });
  setInterval(friendsTick, 1000);
}
bindFriends();
