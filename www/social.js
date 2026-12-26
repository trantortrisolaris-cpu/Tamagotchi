'use strict';
/* =========================================================
   Pupkin — modo multijugador: «quedadas» con amigos
   Varios móviles (hasta 6) se encuentran con un código de 4 letras. Los mensajes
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
  // to: id de un jugador concreto; sin él, el mensaje es para toda la quedada
  send(t, d, to) {
    const m = { f: this.id, s: ++this.seq, t, d };
    if (to) m.o = to;
    const s = JSON.stringify(m);
    for (const l of this.links) l.send(s);
  },
  recv(str) {
    let m;
    try { m = JSON.parse(str); } catch (e) { return; }
    if (!m || typeof m !== 'object' || m.f === this.id || typeof m.f !== 'string' || typeof m.t !== 'string') return;
    if (m.o && m.o !== this.id) return; // era para otro jugador
    const k = m.f + ':' + m.s;
    if (this.seen.has(k)) return; // llegó también por otro servidor
    this.seen.add(k); this.seenQ.push(k);
    if (this.seenQ.length > 800) this.seen.delete(this.seenQ.shift());
    if (this.onMsg) this.onMsg(m);
  },
  leave() { for (const l of this.links) l.close(); this.links = []; },
};

/* ---------------- Estado de la quedada ---------------- */
// En una quedada caben varios perros: cada móvil escucha a todos los demás.
const MAX_PEERS = 5;
const FR = {
  state: 'off', code: '', joiner: false, peers: new Map(), sel: '', lastSent: 0,
  pending: '', pendingAt: 0, pendingTo: '', breedFrom: '',
  game: null, joins: {}, lastTrick: null, syncAt: 0,
};
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const r1 = v => Math.round(v * 10) / 10;
const peerList = () => [...FR.peers.values()];
const peerName = id => { const p = FR.peers.get(id); return p ? p.P.n : tx('tu amigo'); };
// el amigo elegido para tener cachorros (el último que has acariciado o tocado en la lista)
function selPeer() {
  let p = FR.peers.get(FR.sel);
  if (!p) { p = peerList()[0] || null; FR.sel = p ? p.id : ''; }
  return p;
}
// un sitio junto a algún amigo, para que tu perro vaya a jugar con él
function nearFriendX() {
  const l = peerList();
  if (!l.length) return null;
  const p = l[Math.floor(Math.random() * l.length)];
  return Math.max(60, Math.min(260, p.x + (Math.random() < 0.5 ? -70 : 70)));
}
function namesList(names) {
  if (names.length < 2) return names.join('');
  return names.slice(0, -1).join(', ') + ' & ' + names[names.length - 1];
}

function myProfile() {
  return {
    n: S.name, sp: legacyBreed(S.species), h: S.species, sx: S.sex, st: S.stage, lv: S.level, gear: gearFor(), sl: !!S.sleeping,
    en: Math.round(S.energy), af: Math.round(S.affinity), sick: !!S.sick, lit: S.lastLitter || 0, fam: (S.family || []).length,
  };
}
function validProfile(d) {
  return d && typeof d.n === 'string' && d.n.length <= 40 && ensureBreed(d.sp) && [1, 2, 3, 4].includes(d.st) && (d.sx === 'm' || d.sx === 'f');
}

// los híbridos viajan en `h`; en `sp` va lo más parecido, para versiones anteriores
function realBreed(x) { if (parseHybrid(x.h)) x.sp = x.h; return x; }

function friendsCreate() {
  let c = '';
  for (let i = 0; i < 4; i++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  friendsConnect(c, false);
}
function resetRoom() {
  FR.peers.clear();
  Object.assign(FR, { sel: '', pending: '', pendingTo: '', breedFrom: '', game: null, joins: {}, lastTrick: null });
  $('#breedAsk').classList.add('hidden');
  if (LIT) { LIT.gone = true; renderLitter(); }
}
function friendsConnect(code, joiner) {
  resetRoom();
  Object.assign(FR, { state: 'wait', code, joiner });
  NET.onUp = () => { NET.send('p', myProfile()); FR.lastSent = Date.now(); renderFriends(); };
  NET.join(code, onNetMsg);
  sfx('click'); renderFriends();
  setTimeout(() => {
    if (FR.state === 'wait' && FR.code === code && !NET.up) { toast(tx('No se puede conectar con la quedada. ¿Tienes internet?'), 3500); renderFriends(); }
  }, 10000);
}
function newPeer(id, P) {
  // busca un hueco del jardín lejos de los demás perros
  const taken = [A.x, ...peerList().map(p => p.x)];
  let x = 160, best = -1;
  for (let i = 0; i < 8; i++) {
    const c = 60 + Math.random() * 200, d = Math.min(...taken.map(v => Math.abs(v - c)));
    if (d > best) { best = d; x = c; }
  }
  return { id, P, lastHeard: Date.now(), x, targetX: x, facing: 0, nextWander: 0, happyUntil: performance.now() + 3000, moving: false, info: null, pets: 0, trick: null };
}
function dropPeer(id) {
  if (!FR.peers.has(id)) return;
  FR.peers.delete(id);
  if (MG && MG.duo) MG.lost(id);
  if (FR.pendingTo === id) { FR.pending = ''; FR.pendingTo = ''; }
  if (FR.breedFrom === id) { FR.breedFrom = ''; $('#breedAsk').classList.add('hidden'); }
  if (LIT && LIT.peerId === id) { LIT.gone = true; renderLitter(); } // se fue: eliges tú
  if (FR.game) { FR.game.asked.delete(id); FR.game.acc.delete(id); }
  if (FR.sel === id) FR.sel = '';
  if (!FR.peers.size) FR.state = 'wait';
  renderFriends();
}
function friendsLeave(silent) {
  if (FR.state === 'off') return;
  if (NET.up) NET.send('bye', {});
  if (MG && MG.duo) MG.finish(true, true);
  NET.leave();
  resetRoom();
  Object.assign(FR, { state: 'off', code: '' });
  if (!silent) toast(tx('Os habéis despedido. ¡Hasta la próxima quedada!'));
  renderFriends();
}

function friendsTick() {
  if (FR.state === 'off') return;
  if (!S || !hasDog() || S.stage === 0) { friendsLeave(true); return; }
  const now = Date.now();
  if (NET.up && now - FR.lastSent > 2500) { FR.lastSent = now; NET.send('p', myProfile()); }
  for (const p of peerList()) {
    if (now - p.lastHeard > 15000) {
      toast(tx('Se ha perdido la conexión con {name}. Seguís en la quedada {code}…', { name: p.P.n, code: FR.code }), 3500);
      dropPeer(p.id);
    }
  }
  if (FR.pending === 'breed' && now - FR.pendingAt > 40000) { FR.pending = ''; FR.pendingTo = ''; toast(tx('Tu amigo no responde.')); }
  if (FR.game && (!FR.game.asked.size || now - FR.game.at > 8000)) launchGame();
  for (const g in FR.joins) if (now - FR.joins[g].at > 15000) delete FR.joins[g];
  if (panel === 'friends') renderFriends();
}

function onNetMsg(m) {
  if (!S || !hasDog() || S.stage === 0) return;
  const d = m.d && typeof m.d === 'object' ? m.d : {};
  let p = FR.peers.get(m.f);
  if (m.t === 'p') {
    if (!validProfile(d)) return;
    realBreed(d);
    if (p) { p.P = d; p.lastHeard = Date.now(); return; }
    if (FR.peers.size >= MAX_PEERS) return; // el jardín está lleno
    p = newPeer(m.f, d);
    FR.peers.set(m.f, p);
    FR.state = 'on';
    NET.send('p', myProfile()); FR.lastSent = Date.now();
    sfx('bark'); burst('heart', 4, p.x);
    toast('🐾 ' + tx('¡{name} ha llegado al parque!', { name: d.n }), 3500);
    if (panel === 'actions') showPanel('friends'); else renderFriends();
    return;
  }
  if (!p) return;
  p.lastHeard = Date.now();
  switch (m.t) {
    case 'bye': toast(tx('{name} se ha ido a casa. ¡Hasta pronto!', { name: p.P.n }), 3000); dropPeer(p.id); break;
    case 'pet':
      toast('💞 ' + tx('{peer} acaricia a {name}.', { peer: p.P.n, name: displayName() }), 1800);
      happyFor(1200); burst('heart', 2); S.happy = clamp(S.happy + 1); break;
    case 'tr': peerTrick(p, d.id); break;
    case 'trs': trickSync(p, d.id, false); break;
    case 'greq': onGameRequest(p, d.g); break;
    case 'gok': if (FR.game && d.g === FR.game.g) { FR.game.asked.delete(p.id); FR.game.acc.add(p.id); } break;
    case 'gno':
      if (FR.game && d.g === FR.game.g) {
        FR.game.asked.delete(p.id);
        if (typeof d.why === 'string') toast(`${p.P.n}: ${d.why}`, 3000);
      }
      break;
    case 'gstart':
      if (FR.joins[d.g] && FR.joins[d.g].host === p.id && Array.isArray(d.ids) && d.ids.includes(NET.id) && !MG && !gameBlock()) startDuo(false, d.g, d.ids, p.id);
      break;
    case 'gs': case 'gi': case 'gend': case 'gquit': if (MG && MG.duo && d.g === MG.g) MG.net(m); break;
    case 'breq': onBreedRequest(p); break;
    case 'byes': if (FR.pending === 'breed' && FR.pendingTo === p.id) { FR.pending = ''; FR.pendingTo = ''; makeLitter(p); } break;
    case 'bno':
      if (FR.pendingTo === p.id) { FR.pending = ''; FR.pendingTo = ''; toast(typeof d.why === 'string' ? d.why : tx('{name} prefiere esperar.', { name: p.P.n }), 3500); }
      break;
    case 'litter': receiveLitter(d, p); break;
    case 'lpick': onPeerPick(p, d); break;
  }
}

/* ---------------- Los perros de tus amigos, en el parque ---------------- */
function drawFriendDog(t, now, dt) {
  if (!together() || MG) return;
  const list = peerList();
  const many = list.length > 1;
  list.forEach((p, i) => {
    const P = p.P;
    const awake = !P.sl;
    if (p.trick && now - p.trick.t0 > p.trick.dur * 1000) p.trick = null;
    if (awake && !p.trick && now > p.nextWander) {
      // se acercan a tu perro o a otro amigo para jugar
      const others = [A.x, ...list.filter(o => o !== p).map(o => o.x)];
      const near = others[Math.floor(Math.random() * others.length)];
      p.targetX = Math.random() < 0.4 ? clamp(near + (Math.random() < 0.5 ? -60 : 60), 30, 290) : 30 + Math.random() * 260;
      p.nextWander = now + 2000 + Math.random() * 4000;
      if (Math.random() < 0.3) { p.happyUntil = now + 1500; if (!S.sleeping) happyFor(1500); } // se ponen a jugar
    }
    const dx = p.targetX - p.x;
    p.moving = awake && !p.trick && Math.abs(dx) > 1;
    if (p.moving) { p.x += Math.sign(dx) * Math.min(Math.abs(dx), 40 * dt); p.facing = Math.sign(dx); }
    else p.facing = 0;
    const mood = !awake ? 'sleep' : now < p.happyUntil ? 'happy' : P.sick ? 'sick' : 'normal';
    const o = { t: t + 0.7 + i * 1.1, facing: p.facing, mood, moving: p.moving, gear: P.gear || {}, lying: !awake };
    const k = crowdScale(list.length + 1);
    p.info = drawScaled(k, p.x, GROUND + 5, (x, y) => p.trick && typeof drawTrickDog === 'function'
      ? drawTrickDog(P.sp, P.st, p.trick.id, (now - p.trick.t0) / 1000 / p.trick.dur, x, y, Object.assign(o, { facing: 0 }))
      : drawDog(P.sp, P.st, x, y, o));
    nameTag(`${P.n} ${sexIcon(P.sx)}`, p.x, p.info.headY - p.info.R * 1.55, many && p.id === FR.sel);
  });
}
// dibuja un perro a escala k (con muchos perros en el jardín, más pequeños) y
// devuelve sus puntos (boca, cabeza) ya en coordenadas de la escena
function drawScaled(k, x, baseY, draw) {
  if (k === 1) return draw(x, baseY);
  g.save(); g.translate(x, baseY); g.scale(k, k);
  const i = draw(0, 0);
  g.restore();
  return Object.assign({}, i, { mouthX: x + i.mouthX * k, mouthY: baseY + i.mouthY * k, headY: baseY + i.headY * k, R: i.R * k });
}
// zoom de la «cámara» del parque según cuántos perros hay
const crowdScale = n => (n >= 5 ? 0.6 : n === 4 ? 0.66 : n === 3 ? 0.76 : n === 2 ? 0.88 : 1);
function nameTag(txt, x, y, hi) {
  g.font = 'bold 9px "Trebuchet MS", Verdana, sans-serif'; g.textAlign = 'center';
  const w = g.measureText(txt).width + 10;
  path(() => g.roundRect ? g.roundRect(x - w / 2, y - 9, w, 13, 4) : g.rect(x - w / 2, y - 9, w, 13), hi ? '#f2c14e' : '#efe3cc', INK, 1.5);
  g.fillStyle = INK; g.fillText(txt, x, y + 1); g.textAlign = 'left';
}
// tocar al perro de un amigo para acariciarlo (y elegirlo)
function petFriendAt(x, y) {
  if (!together() || MG || y < GROUND - 110) return false;
  let best = null, bd = 40;
  for (const p of FR.peers.values()) { const d = Math.abs(x - p.x); if (d < bd) { bd = d; best = p; } }
  if (!best) return false;
  if (hasDog() && !S.sleeping && Math.abs(x - A.x) < bd) return false;
  if (FR.sel !== best.id) { FR.sel = best.id; if (panel === 'friends') renderFriends(); }
  if (best.P.sl) { tone(520, .05); return true; }
  best.happyUntil = performance.now() + 900;
  burst('heart', 1, best.x); tone(880, .06);
  if (++best.pets % 3 === 0) NET.send('pet', {}, best.id);
  return true;
}

/* ---------------- Trucos en la quedada ---------------- */
// Cuando tu perro hace un truco, tus amigos lo ven en su jardín. Si uno hace
// el mismo truco poco después, ¡sincronizados!: premio para los dos.
const SYNC_WINDOW = 10000, SYNC_COOLDOWN = 45000;
function friendsTrick(id) {
  if (!together()) return;
  NET.send('tr', { id });
  const lt = FR.lastTrick;
  if (lt && lt.id === id && Date.now() - lt.at < SYNC_WINDOW && FR.peers.has(lt.from)) {
    FR.lastTrick = null;
    if (trickSync(FR.peers.get(lt.from), id, true)) NET.send('trs', { id }, lt.from);
  }
}
function peerTrick(p, id) {
  if (!TRICK[id] || p.P.sl) return;
  p.trick = { id, t0: performance.now(), dur: TRICK[id].dur };
  p.targetX = p.x;
  FR.lastTrick = { id, at: Date.now(), from: p.id };
  if (id === 'bark') sfx('bark');
  if (id === 'dance') for (let i = 0; i < 4; i++) setTimeout(() => A.particles.push({ type: 'note', x: p.x + Math.random() * 50 - 25, y: GROUND - 90, vx: Math.random() * 30 - 15, vy: -30, life: 1.4 }), i * 500);
  const trick = tx(TRICK[id].name);
  if (learned(id) && !S.sleeping) toast('🎪 ' + tx('{peer} hace «{trick}». ¡Pide a {name} el mismo truco para hacerlo a la vez!', { peer: p.P.n, trick, name: displayName() }), 3500);
  else toast('🎪 ' + tx('{peer} hace «{trick}».', { peer: p.P.n, trick }), 2500);
}
function trickSync(p, id, mine) {
  if (!TRICK[id] || Date.now() - FR.syncAt < SYNC_COOLDOWN) return false;
  FR.syncAt = Date.now();
  S.coins += 5; S.happy = clamp(S.happy + 5); addAffinity(0.5); addXP(4);
  p.happyUntil = performance.now() + 2500; happyFor(2500);
  burst('star', 6); burst('heart', 3, p.x); sfx('win');
  toast('✨ ' + tx('¡{name} y {peer} han hecho «{trick}» a la vez! +5 🪙', { name: displayName(), peer: p.P.n, trick: tx(TRICK[id].name) }), 3500);
  if (!mine) { normalize(); save(); updateUI(); }
  return true;
}
function friendsTricks() {
  if (FR.state !== 'on' || !canAct()) return;
  trickReturn = 'friends';
  sfx('click'); showPanel('tricks');
}

/* ---------------- Los otros perros de tu familia ---------------- */
const FAM_POS = [];
const famPos = i => FAM_POS[i] || (FAM_POS[i] = { x: 190 + i * 30, tx: 190 + i * 30, next: 0, facing: 0 });
// al cambiar de perro intercambian el sitio; devuelve dónde estaba el elegido
function famSwap(i, swap) {
  const x = famPos(i).x;
  if (swap) FAM_POS[i] = { x: A.x, tx: A.x, next: performance.now() + 2500, facing: 0 };
  else FAM_POS.splice(i, 1);
  return x;
}
// qué perro de la familia hay en ese punto del jardín (-1: ninguno, o está más cerca el tuyo)
function familyAt(x, y) {
  const now = performance.now();
  if (together() || MG || y < GROUND - 85 || y > GROUND + 25 || now < A.walkUntil) return -1;
  if (now - (A.lastPet || -1e4) < 900) return -1; // estás acariciando al tuyo
  let best = -1, bd = Math.min(32, Math.abs(x - A.x));
  S.family.forEach((f, i) => { const d = Math.abs(x - famPos(i).x); if (d < bd) { bd = d; best = i; } });
  return best;
}
const famIcon = f => f.sick ? '🤒 ' : f.sleeping ? '' : f.hunger < 25 ? '🍖 ' : f.energy < 15 ? '💤 ' : f.hygiene < 20 ? '🛁 ' : f.happy < 25 ? '😢 ' : '';
function drawFamily(t, now, dt) {
  if (!S.family || !S.family.length || S.stage === 0) return;
  S.family.forEach((f, i) => {
    const p = famPos(i), sleepy = f.sleeping;
    if (sleepy) p.tx = BED_X + 40 + i * 26;
    else if (now > p.next) { p.tx = 40 + Math.random() * 250; p.next = now + 3000 + Math.random() * 5000; }
    const dx = p.tx - p.x, mv = Math.abs(dx) > 1;
    if (mv) { p.x += Math.sign(dx) * Math.min(Math.abs(dx), 30 * dt); p.facing = Math.sign(dx); } else p.facing = 0;
    const asleep = sleepy && !mv;
    const mood = asleep ? 'sleep' : f.sick ? 'sick' : f.hunger < 25 || f.happy < 25 || f.health < 30 ? 'sad' : 'normal';
    const gear = gearFor(f.equip);
    if (asleep) gear.coat = null;
    const info = drawScaled(0.78, p.x, GROUND + 1, (x, y) => drawDog(f.species, Math.max(1, f.stage), x, y, { t: t + i * 1.3, facing: p.facing, mood, moving: mv, gear, lying: asleep }));
    nameTag(famIcon(f) + f.name, p.x, info.headY - info.R * 1.55, f.sick);
  });
}


/* ---------------- Jugar juntos: ¡a por la pelota! (todos los de la quedada) ---------------- */
// Quien invita hace de «anfitrión»: simula la pelota y reparte el estado.
// Los demás solo le mandan dónde está su perro.
let gameSeq = 0;
function gameBlock() {
  if (!hasDog() || S.stage === 0) return tx('tu perro aún no se ha despertado');
  if (S.sleeping) return tx('{name} está durmiendo', { name: displayName() });
  if (S.energy < 15) return tx('{name} está demasiado cansado', { name: displayName() });
  if (MG || T.running || S.walk) return tx('{name} está ocupado', { name: displayName() });
  return '';
}
function friendsPlay() {
  if (FR.state !== 'on') return;
  if (FR.game) { toast(tx('Esperando a que respondan tus amigos…')); return; }
  const b = gameBlock();
  if (b) { toast(cap(b) + '.'); sfx('no'); return; }
  const awake = peerList().filter(p => !p.P.sl);
  if (!awake.length) {
    toast(FR.peers.size === 1 ? tx('{name} está durmiendo.', { name: peerList()[0].P.n }) : tx('Tus amigos están durmiendo.'));
    return;
  }
  FR.game = { g: NET.id + (++gameSeq), at: Date.now(), asked: new Set(awake.map(p => p.id)), acc: new Set() };
  NET.send('greq', { g: FR.game.g }); sfx('click');
  toast(awake.length === 1 ? tx('Llamando a {name}…', { name: awake[0].P.n }) : tx('Llamando a tus amigos…'), 3000);
}
function launchGame() {
  const G = FR.game;
  FR.game = null;
  const ids = [NET.id, ...[...G.acc].filter(id => FR.peers.has(id))];
  if (ids.length < 2) { toast(tx('Ahora nadie puede jugar.'), 3000); return; }
  if (gameBlock()) return;
  NET.send('gstart', { g: G.g, ids });
  startDuo(true, G.g, ids, NET.id);
}
function onGameRequest(p, g) {
  if (typeof g !== 'string') return;
  if (FR.game) {
    if (NET.id < p.id) return; // los dos invitan a la vez: organiza el de id menor
    FR.game = null;
  }
  const b = gameBlock();
  if (b) { NET.send('gno', { g, why: tx('No puede jugar ahora: {why}.', { why: b }) }, p.id); return; }
  FR.joins[g] = { host: p.id, at: Date.now() };
  NET.send('gok', { g }, p.id);
  toast(tx('{name} os invita a jugar a la pelota…', { name: p.P.n }), 2500);
}
function startDuo(auth, gid, ids, host) {
  FR.joins = {};
  for (const id of ['#shop', '#menu', '#help']) $(id).classList.add('hidden');
  MG = makeDuo(auth, gid, ids, host); MG.id = 'duo';
  showPanel('mg');
  $('#mgAction').classList.add('hidden');
  setMgText(MG.intro);
  sfx('evolve');
}
function drawBall(x, y) {
  E(x, y, 5.5, 5.5, '#d9e64a', 0, INK, 1.6);
  path(() => g.arc(x - 6, y, 5, -0.9, 0.9), null, '#fffbe8', 1.1);
}
function makeDuo(auth, gid, ids, host) {
  const slow = S.stage === 4 ? 0.8 : 1;
  const ball = { x: 160, y: 60, vx: 0, vy: 0, held: 1.3, by: '' };
  const FLOOR = GROUND + 8;
  const players = [];
  ids.forEach(id => {
    const mine = id === NET.id, peer = FR.peers.get(id);
    if (!mine && !peer) return;
    players.push({ id, mine, P: mine ? null : Object.assign({}, peer.P), x: 0, xs: 0, target: 0, facing: 0, score: 0, info: null });
  });
  const n = players.length;
  players.forEach((pl, i) => { pl.x = pl.xs = pl.target = n === 1 ? 160 : 34 + i * (W - 68) / (n - 1); });
  const me = players.find(pl => pl.mine);
  const byId = id => players.find(pl => pl.id === id);
  const nameOf = pl => (pl.mine ? displayName() : pl.P.n);
  const others = players.filter(pl => !pl.mine);
  return {
    duo: true, auth, g: gid, host, time: 45, floats: [], ball, players, me, sendT: 0, done: false, lastS: 0,
    intro: tx('Arrastra el dedo para mover a {name}. ¡Coge la pelota antes que {peer}!', { name: displayName(), peer: namesList(others.map(nameOf)) }),
    pointer(type, x) { if (type !== 'up') me.target = clamp(x, 24, W - 24); },
    throwBall() {
      const left = Math.random() < 0.5;
      Object.assign(ball, { x: left ? 24 : W - 24, y: 80, vx: (left ? 1 : -1) * (70 + Math.random() * 120), vy: -110 - Math.random() * 90, held: 0, by: '' });
    },
    update(dt) {
      if (this.done) return;
      const dx = me.target - me.x;
      if (Math.abs(dx) > 1) { me.x += Math.sign(dx) * Math.min(Math.abs(dx), 165 * slow * dt); me.facing = Math.sign(dx); }
      else me.facing = 0;
      me.xs = me.x;
      for (const pl of others) {
        const odx = pl.x - pl.xs;
        pl.xs += odx * Math.min(1, dt * 10);
        pl.facing = Math.abs(odx) > 2 ? Math.sign(odx) : 0;
      }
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
          let best = null, bd = 22;
          for (const pl of players) { const d = Math.abs(ball.x - pl.x); if (d < bd) { bd = d; best = pl; } }
          if (best) this.score(best);
        }
      }
      if (this.auth) {
        if (this.sendT <= 0) {
          this.sendT = 0.08;
          const p = {};
          for (const pl of players) p[pl.id] = [r1(pl.x), pl.score];
          NET.send('gs', { g: gid, bx: r1(ball.x), by: r1(ball.y), vx: r1(ball.vx), vy: r1(ball.vy), h: ball.held > 0 ? r1(ball.held) : 0, w: ball.by, p, t: r1(this.time) });
        }
        if (this.time <= 0) {
          const p = {};
          for (const pl of players) p[pl.id] = pl.score;
          NET.send('gend', { g: gid, p }); this.end();
        }
      } else if (this.sendT <= 0) { this.sendT = 0.08; NET.send('gi', { g: gid, x: r1(me.x) }, host); }
    },
    score(pl) {
      Object.assign(ball, { held: 1.1, by: pl.id, vx: 0, vy: 0 });
      pl.score++;
      this.celebrate(pl);
    },
    celebrate(pl) {
      floatText(this, pl.xs, GROUND - 92, pl.mine ? tx('¡Mía!') : tx('¡De {name}!', { name: pl.P.n }), pl.mine ? '#f2c14e' : '#efe3cc');
      if (pl.mine) { sfx('win'); burst('star', 3, me.x); } else sfx('tap');
    },
    // un jugador se va del juego (o de la quedada)
    lost(id) {
      if (this.done) return;
      const pl = byId(id);
      if (!pl || pl.mine) return;
      if (id === host) { toast(tx('{name} ha dejado el juego.', { name: pl.P.n })); this.end(); return; }
      players.splice(players.indexOf(pl), 1);
      others.splice(others.indexOf(pl), 1);
      if (ball.by === id) ball.by = '';
      if (players.length < 2) { toast(tx('{name} ha dejado el juego.', { name: pl.P.n })); this.end(); }
    },
    net(m) {
      const d = m.d || {};
      if (m.t === 'gi' && this.auth) { const pl = byId(m.f); if (pl && typeof d.x === 'number') pl.x = clamp(d.x, 0, W); }
      else if (m.t === 'gs' && !this.auth && m.f === host) {
        if (m.s < this.lastS) return; // llegó tarde por otro servidor
        this.lastS = m.s;
        Object.assign(ball, { x: +d.bx || 0, y: +d.by || 0, vx: +d.vx || 0, vy: +d.vy || 0, held: +d.h || 0, by: typeof d.w === 'string' ? d.w : '' });
        if (d.p && typeof d.p === 'object') {
          for (const pl of players) {
            const v = d.p[pl.id];
            if (!Array.isArray(v)) continue;
            if (!pl.mine) pl.x = +v[0] || pl.x;
            if (v[1] > pl.score) this.celebrate(pl);
            pl.score = v[1] | 0;
          }
        }
        if (typeof d.t === 'number') this.time = d.t;
      } else if (m.t === 'gend' && !this.auth && m.f === host) {
        if (d.p && typeof d.p === 'object') for (const pl of players) if (typeof d.p[pl.id] === 'number') pl.score = d.p[pl.id];
        this.end();
      } else if (m.t === 'gquit') this.lost(m.f);
    },
    draw(t, now, dt) {
      const k = crowdScale(players.length);
      others.forEach((pl, i) => {
        pl.info = drawScaled(k, pl.xs, GROUND + 8, (x, y) => drawDog(pl.P.sp, pl.P.st, x, y, { t: t + 0.7 + i, facing: pl.facing, mood: ball.by === pl.id ? 'happy' : 'normal', moving: Math.abs(pl.x - pl.xs) > 2, gear: pl.P.gear || {} }));
      });
      me.info = drawScaled(k, me.x, GROUND + 8, (x, y) => drawDog(S.species, S.stage, x, y, { t, facing: me.facing, mood: ball.by === me.id ? 'happy' : 'normal', moving: Math.abs(me.target - me.x) > 1, gear: gearFor() }));
      const holder = ball.held > 0 && ball.by ? byId(ball.by) : null;
      if (holder && holder.info) drawBall(holder.info.mouthX, holder.info.mouthY);
      else if (ball.held <= 0) {
        const k = Math.max(0.3, 1 - (FLOOR - ball.y) / 160);
        E(ball.x, FLOOR + 2, 7 * k, 2 * k, 'rgba(22,14,20,0.3)');
        drawBall(ball.x, ball.y - 5);
      }
      for (const pl of others) nameTag(`${pl.P.n} ${sexIcon(pl.P.sx)}`, pl.xs, pl.info.headY - pl.info.R * 1.55);
      nameTag(tx('Tú'), me.x, me.info.headY - me.info.R * 1.55, players.length > 2);
      drawFloats(this, dt);
    },
    hud() {
      const secs = `${Math.max(0, Math.ceil(this.time))}`;
      if (players.length === 2) {
        hudText(`${displayName()}: ${me.score}`, 8, 18);
        hudText(`${others[0].P.n}: ${others[0].score}`, W - 8, 18, 'right');
        hudText(secs, W / 2, 18, 'center', 15);
        return;
      }
      hudText(secs, W - 8, 18, 'right', 15);
      [...players].sort((a, b) => b.score - a.score).forEach((pl, i) => {
        const nm = nameOf(pl);
        hudText(`${pl.mine ? '▸ ' : ''}${nm.length > 10 ? nm.slice(0, 9) + '…' : nm}: ${pl.score}`, 8, 16 + i * 14, 'left', 11);
      });
    },
    end() {
      if (this.done) return;
      this.done = true;
      const rivals = players.filter(pl => !pl.mine);
      const top = rivals.reduce((a, b) => (b.score > a.score ? b : a), rivals[0] || { score: -1, P: { n: tx('tu amigo') } });
      const win = me.score > top.score, tie = me.score === top.score;
      let msg;
      if (tie) msg = tx('¡Empate a {n}! Qué bien se lo han pasado.', { n: me.score });
      else if (players.length === 2) msg = win ? tx('¡{name} gana {a} a {b}!', { name: displayName(), a: me.score, b: top.score }) : tx('{name} gana {a} a {b}. ¡La próxima!', { name: top.P.n, a: top.score, b: me.score });
      else msg = win ? tx('¡{name} gana con {a} pelotas!', { name: displayName(), a: me.score }) : tx('{name} gana con {a} pelotas. ¡La próxima!', { name: top.P.n, a: top.score });
      const extra = Math.max(0, players.length - 2) * 2; // más amigos, más diversión
      finishMinigame({ coins: 6 + me.score * 3 + (win ? 6 : 0) + extra, happy: 22 + extra, energy: 12, hunger: 6, fitness: 5, aff: win ? 2.5 : 2, xp: 14 + me.score * 3 + extra }, msg);
      if (FR.state !== 'off') showPanel('friends');
    },
    finish(quit, silent) { if (quit && !silent && NET.up) NET.send('gquit', { g: gid }); this.end(); },
  };
}

/* ---------------- Cachorros ---------------- */
function breedBlock(peer) {
  const P = peer && peer.P;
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
  const p = selPeer();
  const b = breedBlock(p);
  if (b) { toast(tx('No pueden tener cachorros: {why}.', { why: b }), 3800); sfx('no'); return; }
  FR.pending = 'breed'; FR.pendingTo = p.id; FR.pendingAt = Date.now();
  NET.send('breq', {}, p.id); sfx('click');
  toast(tx('Preguntando al dueño de {name}…', { name: p.P.n }), 3000);
}
function onBreedRequest(p) {
  if (FR.breedFrom && FR.breedFrom !== p.id) { NET.send('bno', { why: tx('{name} prefiere esperar.', { name: displayName() }) }, p.id); return; }
  const b = breedBlock(p);
  if (b) { NET.send('bno', { why: tx('No puede ser: {why}.', { why: b }) }, p.id); return; }
  FR.breedFrom = p.id;
  const c = $('#breedAskCanvas');
  const k = Math.min(3, window.devicePixelRatio || 1);
  c.width = 220 * k; c.height = 110 * k;
  const cx = c.getContext('2d'); cx.setTransform(k, 0, 0, k, 0, 0);
  withCtx(cx, () => {
    drawHead(p.P.sp, 3, 58, 62, 30, { t: 0, mood: 'happy', facing: 1 });
    drawHead(S.species, 3, 162, 62, 30, { t: 0, mood: 'happy', facing: -1 });
    path(() => heartPath(110, 50, 13), '#e0344e', INK, 2);
  });
  $('#breedAskText').textContent = tx('{peer} y {name} se llevan de maravilla. ¿Quieres que tengan cachorros? Cada uno os llevaréis uno a casa.', { peer: p.P.n, name: displayName() });
  $('#breedAsk').classList.remove('hidden');
}
// Cada cachorro es un híbrido con un % al azar de cada padre (hybridOf, en dogs.js). Después se reparten
// por turnos: el dueño de la mamá elige primero y el del papá, entre los que quedan.
// El resto se va con familias que los cuidarán muy bien.
function makeLitter(p) {
  const n = 2 + Math.floor(Math.random() * 3);
  const pups = [];
  for (let i = 0; i < n; i++) pups.push({ sp: hybridOf(S.species, p.P.sp), sx: randomSex() });
  const first = S.sex === 'f' ? NET.id : p.id; // elige primero la mamá
  NET.send('litter', { pups: pups.map(x => ({ sp: legacyBreed(x.sp), h: x.sp, sx: x.sx })), first }, p.id);
  showLitter(pups, first, p);
}
function receiveLitter(d, p) {
  if (!d || !Array.isArray(d.pups) || !d.pups.length || d.pups.length > 6) return;
  if (!d.pups.every(x => x && ensureBreed(x.sp) && (x.sx === 'm' || x.sx === 'f'))) return;
  d.pups.forEach(realBreed);
  if (d.first !== NET.id && d.first !== p.id) { // versión antigua: el cachorro ya venía asignado
    showLitter(d.pups, NET.id, p, Math.min(d.pups.length - 1, d.mine | 0));
    return;
  }
  showLitter(d.pups, d.first, p);
}
let LIT = null;
function showLitter(pups, first, p, fixed) {
  LIT = { pups, first, peerId: p.id, peerName: p.P.n, mum: S.sex === 'f' ? displayName() : p.P.n, picks: {}, gone: false, at: Date.now() };
  if (fixed !== undefined) LIT.picks[NET.id] = fixed;
  S.lastLitter = Date.now();
  happyFor(4000); burst('heart', 10); sfx('evolve');
  save();
  const box = $('#litterPups');
  box.textContent = '';
  pups.forEach((x, i) => {
    const b = document.createElement('button');
    b.className = 'pup'; b.dataset.i = i;
    const c = document.createElement('canvas');
    b.appendChild(c);
    const lb = document.createElement('small');
    lb.textContent = `${sexIcon(x.sx)} ${ensureBreed(x.sp).label}`;
    b.appendChild(lb);
    const tag = document.createElement('i');
    b.appendChild(tag);
    box.appendChild(b);
    drawPortrait(c, x.sp);
  });
  $('#litterName').value = '';
  $('#litter').classList.remove('hidden');
  renderLitter();
}
const myPick = () => (LIT ? LIT.picks[NET.id] : undefined);
function litterTurn() {
  if (!LIT || myPick() !== undefined) return false;
  return LIT.first === NET.id || LIT.picks[LIT.peerId] !== undefined || LIT.gone;
}
function renderLitter() {
  if (!LIT) return;
  const mine = myPick(), theirs = LIT.picks[LIT.peerId];
  document.querySelectorAll('#litterPups .pup').forEach(b => {
    const i = +b.dataset.i;
    b.classList.toggle('mine', i === mine);
    b.classList.toggle('theirs', i === theirs);
    b.disabled = !litterTurn() || i === theirs;
    b.querySelector('i').textContent = i === mine ? tx('Tuyo') : i === theirs ? LIT.peerName : '';
  });
  const n = LIT.pups.length;
  let msg;
  if (mine !== undefined) {
    const x = LIT.pups[mine], P = ensureBreed(x.sp);
    msg = tx(x.sx === 'f' ? 'Te llevas una hembra {icon} de raza {breed}. ¡Ponle nombre!' : 'Te llevas un macho {icon} de raza {breed}. ¡Ponle nombre!', { icon: sexIcon(x.sx), breed: P.label });
    if (theirs === undefined && !LIT.gone) msg += ' ' + tx('{name} está eligiendo el suyo…', { name: LIT.peerName });
    else msg += ' ' + tx('Los demás se van con familias que los cuidarán muy bien.');
  } else if (litterTurn()) {
    msg = LIT.first === NET.id
      ? tx('¡{n} cachorros! Como {mum} es la mamá, eliges tú primero. Toca el que quieras llevarte.', { n, mum: LIT.mum })
      : tx('¡Te toca elegir! Toca el cachorro que quieras llevarte.');
  } else {
    msg = tx('¡{n} cachorros! Como {mum} es la mamá, su dueño elige primero. Espera un momento…', { n, mum: LIT.mum });
  }
  $('#litterText').textContent = msg;
  $('#litterName').disabled = mine === undefined;
  $('#litterOk').disabled = mine === undefined || !$('#litterName').value.trim();
}
function pickPup(i) {
  if (!litterTurn() || i === LIT.picks[LIT.peerId] || !LIT.pups[i]) return;
  LIT.picks[NET.id] = i;
  sfx('click'); burst('heart', 3);
  if (!LIT.gone) NET.send('lpick', { i }, LIT.peerId);
  renderLitter();
  $('#litterName').focus();
}
function onPeerPick(p, d) {
  if (!LIT || p.id !== LIT.peerId || LIT.picks[p.id] !== undefined) return;
  const i = d.i | 0;
  if (!LIT.pups[i] || i === myPick()) return;
  LIT.picks[p.id] = i;
  // si solo queda uno, es para ti
  const left = LIT.pups.map((_, k) => k).filter(k => k !== i);
  if (myPick() === undefined && left.length === 1) LIT.picks[NET.id] = left[0];
  renderLitter();
}
function adoptPup() {
  const name = $('#litterName').value.trim();
  const i = myPick();
  if (!name || i === undefined) return;
  const x = LIT.pups[i];
  const pup = Object.assign(dogFields(x.sp, name, x.sx), { stage: 1, hatch: 1, affinity: 50, equip: noEquip() });
  S.family.push(pup); bump('litters');
  LIT = null;
  $('#litter').classList.add('hidden');
  save(); updateUI();
  toast(tx('¡{name} ya es de la familia! Tócalo en el jardín para controlarlo.', { name }), 4000);
}

/* ---------------- Interfaz ---------------- */
function updateFriendBadge() { $('#friendBadge').classList.toggle('hidden', FR.state !== 'on'); }
let peersSig = '';
function renderPeerChips() {
  const box = $('#frPeers');
  const list = peerList();
  const sel = selPeer();
  const sig = list.length > 1 ? list.map(p => `${p.id}:${p.P.n}:${p.P.sx}:${p.P.sl ? 1 : 0}`).join('|') + '#' + (sel ? sel.id : '') : '';
  box.classList.toggle('hidden', list.length < 2);
  if (sig === peersSig) return;
  peersSig = sig;
  box.textContent = '';
  if (list.length < 2) return;
  for (const p of list) {
    const b = document.createElement('button');
    b.dataset.peer = p.id;
    b.className = 'chip' + (sel && sel.id === p.id ? ' sel' : '');
    b.textContent = `${p.P.sl ? '💤 ' : ''}${p.P.n} ${sexIcon(p.P.sx)}`; // nombres ajenos: siempre como texto
    box.appendChild(b);
  }
}
function renderFriends() {
  const st = FR.state;
  $('#frIdle').classList.toggle('hidden', st !== 'off');
  $('#frWait').classList.toggle('hidden', st !== 'wait');
  $('#frOn').classList.toggle('hidden', st !== 'on');
  $('#frLeave').classList.toggle('hidden', st === 'off');
  if (st === 'off') {
    $('#frText').textContent = tx('Juntad a vuestros perros: uno crea la quedada y los demás escriben su código (hace falta internet).');
  } else if (st === 'wait') {
    $('#frCodeShow').textContent = FR.code;
    $('#frText').textContent = !NET.up ? tx('Conectando…')
      : FR.joiner ? tx('Buscando la quedada {code}… Tu amigo tiene que tenerla abierta.', { code: FR.code })
        : tx('Esperando a tus amigos: diles que pulsen «Unirme» y escriban este código.');
  } else {
    const list = peerList();
    if (list.length === 1) {
      const P = list[0].P;
      $('#frText').textContent = tx(P.sl ? '{name} ({info}, nivel {lv}) está en el parque, durmiendo. ¡Tócalo para acariciarlo!' : '{name} ({info}, nivel {lv}) está en el parque. ¡Tócalo para acariciarlo!', { name: P.n, info: sexIcon(P.sx) + ' ' + breedStageName(P.sp, P.st).toLowerCase(), lv: P.lv });
    } else {
      $('#frText').textContent = tx('En el parque: {names}. ¡Tócalos para acariciarlos!', { names: namesList(list.map(p => p.P.n)) });
    }
    $('#frCodeOn').textContent = tx('Código {code} · {n} de {max} amigos', { code: FR.code, n: list.length, max: MAX_PEERS });
    renderPeerChips();
    const p = selPeer();
    const b = breedBlock(p);
    $('#frBreedInfo').textContent = (list.length > 1 && p ? p.P.n + ': ' : '') + (b ? tx('Ahora no pueden') : tx('¡Pueden tener!'));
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
  $('#frPeers').onclick = e => {
    const b = e.target.closest('[data-peer]');
    if (!b || !FR.peers.has(b.dataset.peer)) return;
    FR.sel = b.dataset.peer; sfx('click'); renderFriends();
  };
  $('#frPlay').onclick = friendsPlay;
  $('#frTricks').onclick = friendsTricks;
  $('#frBreed').onclick = friendsBreed;
  $('#frLeave').onclick = () => { sfx('click'); friendsLeave(false); };
  $('#frBack').onclick = () => { sfx('click'); showPanel('actions'); };
  $('#breedYes').onclick = () => {
    $('#breedAsk').classList.add('hidden');
    const from = FR.breedFrom; FR.breedFrom = '';
    const p = FR.peers.get(from);
    const b = p ? breedBlock(p) : tx('tu amigo se ha ido');
    if (b) { toast(tx('Ya no puede ser: {why}.', { why: b })); if (p) NET.send('bno', { why: tx('No puede ser: {why}.', { why: b }) }, from); return; }
    NET.send('byes', {}, from); toast(tx('¡Qué ilusión! 💕'), 2500);
  };
  $('#breedNo').onclick = () => {
    $('#breedAsk').classList.add('hidden');
    const from = FR.breedFrom; FR.breedFrom = '';
    if (from) NET.send('bno', { why: tx('El dueño de {name} prefiere esperar.', { name: displayName() }) }, from);
  };
  $('#litterName').addEventListener('input', () => { $('#litterOk').disabled = myPick() === undefined || !$('#litterName').value.trim(); });
  $('#litterPups').onclick = e => { const b = e.target.closest('.pup'); if (b) pickPup(+b.dataset.i); };
  $('#litterName').addEventListener('keydown', e => { if (e.key === 'Enter') adoptPup(); });
  $('#litterOk').onclick = adoptPup;
  window.addEventListener('pagehide', () => { if (FR.state !== 'off' && NET.up) NET.send('bye', {}); });
  setInterval(friendsTick, 1000);
}
bindFriends();
