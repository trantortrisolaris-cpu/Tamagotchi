'use strict';
/* =========================================================
   Catálogo de animales y su dibujo vectorial paramétrico
   ========================================================= */

const ANIMALS = {
  gato:     { label: 'Gato', base: '#f4a259', dark: '#d97f2e', light: '#fff0dc', line: '#9a5221', inner: '#f7a8b8', ears: 'cat', tail: 'cat', muzzle: 'cat', whiskers: true, marks: ['tabby'], food: ['Pescado', '🐟'], collar: '#e63946' },
  perro:    { label: 'Perro', base: '#d6a66e', dark: '#8b5a33', light: '#fbecd6', line: '#6b4122', inner: '#7a4a28', ears: 'dog', tail: 'dog', muzzle: 'snout', marks: ['eyepatch'], food: ['Hueso', '🦴'], collar: '#3a86ff' },
  conejo:   { label: 'Conejo', base: '#ece7f2', dark: '#c4bad3', light: '#ffffff', line: '#7d7290', inner: '#f8b4c8', ears: 'bunny', tail: 'pom', tailColor: '#ffffff', muzzle: 'cat', whiskers: true, teeth: true, marks: ['forehead'], food: ['Zanahoria', '🥕'], collar: '#ff70a6' },
  zorro:    { label: 'Zorro', base: '#f07c32', dark: '#c4561a', light: '#fff4e6', line: '#8a3a10', inner: '#fff4e6', ears: 'cat', earTip: '#3b2a22', tail: 'bushy', tailTip: '#ffffff', muzzle: 'snout', snout: '#fff4e6', noseSize: 0.8, marks: ['whitecheeks'], food: ['Bayas', '🫐'], collar: '#2a9d8f' },
  oso:      { label: 'Oso', base: '#9c6b43', dark: '#6f4526', light: '#e8cfae', line: '#4f2f18', inner: '#e8cfae', ears: 'round', tail: 'pom', muzzle: 'snout', food: ['Miel', '🍯'], collar: '#e63946' },
  panda:    { label: 'Panda', base: '#fbfbf8', dark: '#d9d9d2', light: '#ffffff', line: '#555555', inner: '#555555', earColor: '#2b2b2b', ears: 'round', limb: '#2b2b2b', tail: 'pom', tailColor: '#2b2b2b', muzzle: 'snout', snout: '#ffffff', marks: ['panda'], food: ['Bambú', '🎋'], collar: '#52b788' },
  cerdo:    { label: 'Cerdo', base: '#ffb3c6', dark: '#f28aa8', light: '#ffe5ec', line: '#b85a78', inner: '#f28aa8', ears: 'pig', tail: 'curly', muzzle: 'pig', food: ['Manzana', '🍎'], collar: '#3a86ff' },
  vaca:     { label: 'Vaca', fem: true, base: '#fbfbf8', dark: '#d9d6cf', light: '#ffffff', line: '#5a5048', inner: '#f4a6b8', ears: 'cow', horns: true, tail: 'tuft', tuft: '#3b302a', muzzle: 'cow', marks: ['spots'], spot: '#3b302a', food: ['Hierba', '🌾'], collar: '#ffb703' },
  oveja:    { label: 'Oveja', fem: true, base: '#f6e3d3', dark: '#d8bfa8', light: '#fff7ef', line: '#8a6f5a', inner: '#f4a6b8', bodyBase: '#fffdf8', ears: 'sheep', tail: 'pom', tailColor: '#ffffff', muzzle: 'cat', marks: ['wool'], food: ['Trébol', '🍀'], collar: '#8ecae6' },
  mono:     { label: 'Mono', base: '#8d5a3b', dark: '#6a3f26', light: '#f2d4b5', line: '#4a2915', inner: '#f2d4b5', ears: 'side', tail: 'monkey', muzzle: 'snout', snout: false, noseSize: 0.5, marks: ['monkeyface'], food: ['Plátano', '🍌'], collar: '#ffb703' },
  raton:    { label: 'Ratón', base: '#b8b8c6', dark: '#8f8fa3', light: '#ececf3', line: '#5d5d70', inner: '#f8b4c8', ears: 'mouse', tail: 'thin', tailColor: '#f8b4c8', muzzle: 'cat', whiskers: true, teeth: true, food: ['Queso', '🧀'], collar: '#e63946' },
  hamster:  { label: 'Hámster', base: '#f2b866', dark: '#d4923c', light: '#fff6e6', line: '#8f5a1c', inner: '#f8b4c8', ears: 'small', tail: 'none', muzzle: 'cat', whiskers: true, teeth: true, marks: ['puffcheeks'], food: ['Pipas', '🌻'], collar: '#8338ec' },
  koala:    { label: 'Koala', base: '#a7a9b4', dark: '#7d808c', light: '#e6e7ec', line: '#4d4f5a', inner: '#ffffff', ears: 'koala', tail: 'none', muzzle: 'snout', snout: false, noseSize: 1.8, food: ['Eucalipto', '🌿'], collar: '#52b788' },
  leon:     { label: 'León', base: '#f0c060', dark: '#d49a2e', light: '#fff3d6', line: '#8a5a12', inner: '#d49a2e', ears: 'round', tail: 'tuft', tuft: '#a0521c', muzzle: 'cat', whiskers: true, marks: ['mane', 'whitecheeks'], mane: '#c0661f', food: ['Carne', '🍖'], collar: '#e63946' },
  tigre:    { label: 'Tigre', base: '#f6923a', dark: '#2b211c', light: '#fff4e6', line: '#8a3f10', inner: '#f7a8b8', ears: 'round', tail: 'cat', tailStripes: true, muzzle: 'cat', whiskers: true, marks: ['tiger', 'whitecheeks'], food: ['Carne', '🍖'], collar: '#3a86ff' },
  elefante: { label: 'Elefante', base: '#a9b8cc', dark: '#8597b0', light: '#dfe7f1', line: '#55657d', inner: '#f4b6c6', ears: 'elephant', tail: 'tuft', tuft: '#55657d', muzzle: 'trunk', food: ['Cacahuetes', '🥜'], collar: '#ff70a6' },
  pinguino: { label: 'Pingüino', base: '#2f3e56', dark: '#1d283a', light: '#ffffff', hi: '#51698f', line: '#141b28', inner: '#ffffff', ears: 'none', body: 'bird', tail: 'none', muzzle: 'beak', beak: '#ffa62b', marks: ['penguin'], food: ['Pescado', '🐟'], collar: '#e63946' },
  buho:     { label: 'Búho', base: '#9a7552', dark: '#6e5036', light: '#f1dfc4', hi: '#b8936c', line: '#4a3420', inner: '#f1dfc4', ears: 'tufts', body: 'bird', tail: 'none', muzzle: 'beak', beak: '#f2a93b', marks: ['owl'], eyeScale: 1.2, food: ['Insectos', '🐛'], collar: '#2a9d8f' },
  rana:     { label: 'Rana', fem: true, base: '#6cc24a', dark: '#4c9a30', light: '#e6f8c8', line: '#2f6b1c', inner: '#ffffff', ears: 'frog', tail: 'none', muzzle: 'frog', eyeY: -0.66, eyeSpread: 0.45, headW: 1.15, headH: 0.85, food: ['Moscas', '🪰'], collar: '#ff70a6' },
  mapache:  { label: 'Mapache', base: '#9a9aa6', dark: '#3a3a44', light: '#f1f1f4', line: '#45454f', inner: '#3a3a44', ears: 'cat', tail: 'bushy', tailRings: true, muzzle: 'snout', snout: '#f1f1f4', noseSize: 0.8, marks: ['mask'], food: ['Uvas', '🍇'], collar: '#ffb703' },
  ardilla:  { label: 'Ardilla', fem: true, base: '#c8743a', dark: '#9a5122', light: '#fbe3c8', line: '#6e3612', inner: '#f8b4c8', ears: 'cat', earTuft: true, tail: 'squirrel', muzzle: 'cat', teeth: true, whiskers: true, food: ['Bellotas', '🌰'], collar: '#52b788' },
};

const STAGE_WORDS = ['bebé', 'bebé', 'adolescente', 'adulto', 'anciano'];
function animalStageName(id, stage) {
  const P = ANIMALS[id];
  let w = STAGE_WORDS[stage];
  if (P.fem) w = w.replace(/o$/, 'a');
  return stage === 0 ? `${P.label} bebé (${P.fem ? 'dormida' : 'dormido'})` : `${P.label} ${w}`;
}

/* ---------- Primitivas (usan el contexto global g) ---------- */
const TAU = Math.PI * 2;
let g = null;
function withCtx(c, fn) { const o = g; g = c; fn(); g = o; }

function E(x, y, rx, ry, fill, rot = 0, stroke = null, lw = 2) {
  g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
function radial(x, y, r, c1, c2) {
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.05, x, y, r * 1.1);
  gr.addColorStop(0, c1); gr.addColorStop(0.55, c2); gr.addColorStop(1, c2); return gr;
}
function linear(x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr;
}
function path(fn, fill, stroke, lw = 2) {
  g.beginPath(); fn();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}
function line(x0, y0, x1, y1, c, lw) { path(() => { g.moveTo(x0, y0); g.lineTo(x1, y1); }, null, c, lw); }
function clipEllipse(x, y, rx, ry, fn) { g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.clip(); fn(); g.restore(); }
function bz(p0, p1, p2, p3, t) { const u = 1 - t; return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3; }
const has = (P, m) => !!(P.marks && P.marks.includes(m));

/* ---------- Orejas ---------- */
function drawEars(P, hx, hy, R, mood, t, front) {
  const sad = mood === 'sad' || mood === 'sick';
  const ec = P.earColor || P.base;
  const lw = R * 0.05;
  const type = P.ears;
  const backTypes = ['cat', 'round', 'small', 'side', 'mouse', 'koala', 'bunny', 'cow', 'sheep', 'elephant', 'tufts'];
  if (front !== !backTypes.includes(type)) return;
  for (const s of [-1, 1]) {
    switch (type) {
      case 'cat': {
        const droop = sad ? 0.12 : 0;
        const b1x = hx + s * R * 0.92, b1y = hy - R * 0.28, b2x = hx + s * R * 0.22, b2y = hy - R * 0.92;
        const tx = hx + s * (R * 0.88 + droop * R * 2), ty = hy - R * (1.38 - droop * 1.5);
        const earPath = () => { g.moveTo(b1x, b1y); g.quadraticCurveTo(tx + s * R * 0.04, ty - R * 0.05, tx, ty); g.quadraticCurveTo(tx - s * R * 0.1, ty, b2x, b2y); g.closePath(); };
        path(earPath, ec, P.line, lw);
        const ix = (b1x + b2x + tx) / 3, iy = (b1y + b2y + ty) / 3, k = 0.55;
        path(() => { g.moveTo(ix + (b1x - ix) * k, iy + (b1y - iy) * k); g.lineTo(ix + (tx - ix) * k, iy + (ty - iy) * k); g.lineTo(ix + (b2x - ix) * k, iy + (b2y - iy) * k); g.closePath(); }, P.inner);
        if (P.earTip) { g.save(); path(earPath); g.clip(); E(tx, ty, R * 0.22, R * 0.2, P.earTip); g.restore(); }
        if (P.earTuft) { line(tx, ty, tx + s * R * 0.05, ty - R * 0.2, P.dark, R * 0.07); line(tx, ty, tx - s * R * 0.08, ty - R * 0.16, P.dark, R * 0.05); }
        break;
      }
      case 'round': case 'small': {
        const sz = type === 'small' ? 0.2 : 0.3, px = type === 'small' ? 0.62 : 0.72;
        E(hx + s * R * px, hy - R * (type === 'small' ? 0.78 : 0.7), R * sz, R * sz, ec, 0, P.line, lw);
        E(hx + s * R * px, hy - R * (type === 'small' ? 0.78 : 0.7), R * sz * 0.55, R * sz * 0.55, P.inner);
        break;
      }
      case 'side':
        E(hx + s * R * 1.02, hy, R * 0.27, R * 0.3, ec, 0, P.line, lw);
        E(hx + s * R * 1.02, hy, R * 0.15, R * 0.18, P.light);
        break;
      case 'mouse':
        E(hx + s * R * 0.8, hy - R * 0.72, R * 0.48, R * 0.46, ec, 0, P.line, lw);
        E(hx + s * R * 0.8, hy - R * 0.72, R * 0.3, R * 0.28, P.inner);
        break;
      case 'koala': {
        const ex = hx + s * R * 0.92, ey = hy - R * 0.5;
        E(ex, ey, R * 0.48, R * 0.45, ec, 0, P.line, lw);
        for (let i = 0; i < 5; i++) E(ex + s * R * 0.08 + Math.cos(i * 1.25) * R * 0.17, ey + Math.sin(i * 1.25) * R * 0.17, R * 0.12, R * 0.12, '#f7f7fa');
        break;
      }
      case 'bunny': {
        const sway = Math.sin(t * 2) * 0.05;
        const rot = sad ? s * 1.25 : s * (0.16 + sway);
        const ex = hx + s * R * (sad ? 0.9 : 0.36), ey = hy - R * (sad ? 0.5 : 1.25);
        E(ex, ey, R * 0.24, R * 0.66, ec, rot, P.line, lw);
        E(ex, ey + R * 0.04, R * 0.12, R * 0.5, P.inner, rot);
        break;
      }
      case 'cow': case 'sheep': {
        const k = type === 'cow' ? 1 : 0.8;
        if (P.horns) {
          path(() => { g.moveTo(hx + s * R * 0.38, hy - R * 0.78); g.quadraticCurveTo(hx + s * R * 0.6, hy - R * 0.95, hx + s * R * 0.55, hy - R * 1.2); }, null, P.line, R * 0.17);
          path(() => { g.moveTo(hx + s * R * 0.38, hy - R * 0.78); g.quadraticCurveTo(hx + s * R * 0.6, hy - R * 0.95, hx + s * R * 0.55, hy - R * 1.2); }, null, '#f3e7c9', R * 0.11);
        }
        const rot = s * (sad ? 0.5 : -0.3);
        E(hx + s * R * 1.02, hy - R * 0.32, R * 0.34 * k, R * 0.15 * k, ec, rot, P.line, lw);
        E(hx + s * R * 1.04, hy - R * 0.32, R * 0.2 * k, R * 0.07 * k, P.inner, rot);
        break;
      }
      case 'elephant': {
        const flap = mood === 'happy' ? Math.sin(t * 9) * 0.15 : Math.sin(t * 1.5) * 0.04;
        E(hx + s * R * 0.98, hy + R * 0.05, R * 0.6, R * 0.74, ec, s * (0.15 + flap), P.line, lw);
        E(hx + s * R * 1.02, hy + R * 0.06, R * 0.4, R * 0.54, P.inner, s * (0.15 + flap));
        break;
      }
      case 'tufts':
        path(() => { g.moveTo(hx + s * R * 0.4, hy - R * 0.78); g.lineTo(hx + s * R * 0.95, hy - R * 1.2); g.lineTo(hx + s * R * 0.92, hy - R * 0.42); g.closePath(); }, P.dark, P.line, lw);
        break;
      case 'dog': {
        const flap = mood === 'happy' ? Math.sin(t * 14) * 0.12 : 0;
        const rot = s * (sad ? 0.15 : 0.38) + s * flap;
        E(hx + s * R * 0.86, hy + R * 0.08, R * 0.3, R * 0.6, radial(hx + s * R * 0.86, hy, R * 0.6, P.dark, '#5e3a1f'), rot, P.line, R * 0.04);
        break;
      }
      case 'pig':
        path(() => { g.moveTo(hx + s * R * 0.3, hy - R * 0.84); g.lineTo(hx + s * R * 0.88, hy - R * 0.66); g.lineTo(hx + s * R * 0.74, hy - R * (sad ? 0.1 : 0.25)); g.closePath(); }, P.dark, P.line, lw);
        break;
      case 'frog':
        E(hx + s * R * 0.45, hy - R * 0.62, R * 0.3, R * 0.29, radial(hx + s * R * 0.45, hy - R * 0.62, R * 0.3, P.light, P.base), 0, P.line, lw);
        break;
    }
  }
}

/* ---------- Colas ---------- */
function drawTail(P, x, baseY, bw, bh, bodyCy, R, side, mood, t) {
  const B = P.bodyBase || P.base;
  const tc = P.tailColor || B;
  switch (P.tail) {
    case 'cat': case 'thin': case 'tuft': case 'monkey': {
      const w = P.tail === 'cat' ? 0.21 : P.tail === 'monkey' ? 0.14 : 0.08;
      const sw = Math.sin(t * 2.2) * R * 0.25;
      const x0 = x + side * bw * 0.7, y0 = baseY - R * 0.15;
      const x1 = x0 + side * R * 0.9, y1 = y0;
      const x3 = x + side * bw * 1.35 + sw * 0.6, y3 = bodyCy - bh * (P.tail === 'tuft' ? 0.6 : 1.15);
      const x2 = x + side * bw * 1.35 + sw, y2 = y3 + R * 0.6;
      const tp = () => { g.moveTo(x0, y0); g.bezierCurveTo(x1, y1, x2, y2, x3, y3); };
      path(tp, null, P.line, R * (w + 0.08));
      path(tp, null, tc, R * w);
      if (P.tailStripes) for (const k of [0.35, 0.55, 0.75, 0.92]) E(bz(x0, x1, x2, x3, k), bz(y0, y1, y2, y3, k), R * 0.1, R * 0.05, P.dark, 0.6 * side);
      if (P.tail === 'tuft') E(x3, y3, R * 0.13, R * 0.17, P.tuft || P.dark);
      else if (P.tail === 'monkey') path(() => g.arc(x3 - side * R * 0.14, y3, R * 0.14, 0, TAU * 0.8), null, tc, R * w);
      else if (P.tail === 'cat') E(x3, y3, R * 0.1, R * 0.1, P.dark);
      break;
    }
    case 'dog': {
      const wag = Math.sin(t * (mood === 'happy' ? 22 : 5)) * (mood === 'happy' ? 0.6 : 0.2);
      const x0 = x + side * bw * 0.75, y0 = bodyCy + bh * 0.25;
      const ang = -Math.PI / 2 + side * (0.6 + wag);
      const x1 = x0 + Math.cos(ang) * R * 0.75, y1 = y0 + Math.sin(ang) * R * 0.75;
      const tp = () => { g.moveTo(x0, y0); g.quadraticCurveTo(x0 + side * R * 0.5, y0, x1, y1); };
      path(tp, null, P.line, R * 0.26); path(tp, null, tc, R * 0.17);
      E(x1, y1, R * 0.08, R * 0.08, P.light);
      break;
    }
    case 'pom':
      E(x + side * bw * 0.92, baseY - R * 0.35, R * 0.24, R * 0.22, tc, 0, P.line, R * 0.04);
      break;
    case 'bushy': {
      const sway = Math.sin(t * 2.5) * 0.12;
      const rx = R * 0.6, ry = R * 0.27;
      const rot = side === 1 ? -0.55 + sway : Math.PI + 0.55 - sway;
      g.save(); g.translate(x + side * bw * 1.1, baseY - R * 0.5); g.rotate(rot);
      E(0, 0, rx, ry, tc, 0, P.line, R * 0.05);
      g.save(); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.clip();
      if (P.tailTip) E(rx * 0.85, 0, rx * 0.35, ry * 1.2, P.tailTip);
      if (P.tailRings) { g.fillStyle = P.dark; for (let i = -2; i <= 2; i++) g.fillRect(i * rx * 0.38 - rx * 0.08, -ry, rx * 0.16, ry * 2); }
      g.restore(); g.restore();
      break;
    }
    case 'squirrel': {
      const sway = Math.sin(t * 2) * 0.08;
      const cx = x + side * bw * 0.9, cy = bodyCy - bh * 0.7;
      const rot = side * (0.3 + sway);
      E(cx, cy, R * 0.48, R * 1.0, tc, rot, P.line, R * 0.05);
      E(cx + side * R * 0.08, cy - R * 0.1, R * 0.22, R * 0.7, 'rgba(255,230,200,0.35)', rot);
      E(cx + side * R * 0.25, cy - R * 0.95, R * 0.3, R * 0.25, tc, rot);
      break;
    }
    case 'curly': {
      const cx = x + side * bw * 1.05, cy = bodyCy + bh * 0.05;
      const sp = () => { for (let a = 0; a <= TAU * 1.4; a += 0.2) { const r = R * (0.18 - a * 0.012); const px = cx + side * Math.cos(a) * r, py = cy + Math.sin(a) * r; a ? g.lineTo(px, py) : g.moveTo(px, py); } };
      path(sp, null, P.line, R * 0.13); path(sp, null, tc, R * 0.07);
      break;
    }
  }
}

/* ---------- Ojos ---------- */
function drawEyes(P, hx, hy, R, mood, t, stage, fo, sadness) {
  const big = (stage <= 1 ? 1.18 : 1) * (P.eyeScale || 1);
  const erx = R * 0.13 * big, ery = R * 0.17 * big;
  const blink = mood === 'normal' && (t % 4.2) < 0.13;
  const dark = '#2b1d1a';
  const spread = P.eyeSpread || 0.37, eyY = P.eyeY != null ? P.eyeY : 0.02;
  for (const s of [-1, 1]) {
    const ex = hx + fo + s * R * spread, ey = hy + R * eyY;
    if (has(P, 'owl')) E(ex, ey, R * 0.3, R * 0.3, P.light, 0, P.line, R * 0.03);
    if (mood === 'sleep' || blink) {
      path(() => g.arc(ex, ey - ery * 0.3, erx, 0.15 * Math.PI, 0.85 * Math.PI), null, dark, R * 0.055);
    } else if (mood === 'happy') {
      path(() => g.arc(ex, ey + ery * 0.35, erx * 1.05, 1.15 * Math.PI, 1.85 * Math.PI), null, has(P, 'panda') || has(P, 'mask') ? '#ffffff' : dark, R * 0.065);
    } else if (mood === 'sick') {
      path(() => g.arc(ex, ey, erx * 0.9, 0, TAU * 0.75), null, dark, R * 0.045);
      E(ex, ey, erx * 0.25, erx * 0.25, dark);
    } else {
      E(ex, ey, erx, ery, dark);
      E(ex - erx * 0.32, ey - ery * 0.38, erx * 0.38, erx * 0.38, '#ffffff');
      E(ex + erx * 0.35, ey + ery * 0.35, erx * 0.17, erx * 0.17, '#ffffff');
      if (mood === 'sad') {
        line(ex - s * erx * 1.1, ey - ery * 1.25, ex + s * erx * 0.9, ey - ery * 1.7, dark, R * 0.045);
        if (sadness) E(ex + s * erx * 0.2, ey + ery * 1.5 + ((t * 30) % 8), erx * 0.28, erx * 0.4, '#7cc6fb');
      }
    }
    if (stage === 4) {
      line(ex - R * 0.14, ey - R * 0.3, ex + R * 0.14, ey - R * 0.27 - s * R * 0.02, '#ffffff', R * 0.07);
      E(ex, ey, R * 0.21, R * 0.21, 'rgba(255,255,255,0.12)', 0, '#3b3b3b', R * 0.035);
    }
  }
  if (stage === 4) line(hx + fo - R * spread + R * 0.21, hy + R * eyY, hx + fo + R * spread - R * 0.21, hy + R * eyY, '#3b3b3b', R * 0.035);
  if (P.muzzle !== 'beak') for (const s of [-1, 1]) E(hx + fo + s * R * 0.6, hy + R * 0.3, R * 0.14, R * 0.08, 'rgba(255,110,140,0.35)');
}

/* ---------- Boca / hocico ---------- */
function mouthGeneric(mx, my, R, mood, open, teeth) {
  const dark = '#4a2a22', lw = R * 0.045;
  if (open) {
    path(() => { g.moveTo(mx - R * 0.13, my); g.quadraticCurveTo(mx, my + R * 0.25, mx + R * 0.13, my); g.closePath(); }, '#8a2b36');
    E(mx, my + R * 0.11, R * 0.07, R * 0.045, '#ff8fa0');
    if (teeth) { g.fillStyle = '#fff'; g.fillRect(mx - R * 0.06, my, R * 0.055, R * 0.07); g.fillRect(mx + R * 0.005, my, R * 0.055, R * 0.07); }
  } else if (mood === 'sad' || mood === 'sick') {
    path(() => g.arc(mx, my + R * 0.13, R * 0.1, 1.15 * Math.PI, 1.85 * Math.PI), null, dark, lw);
  } else {
    path(() => g.arc(mx - R * 0.07, my - R * 0.01, R * 0.07, 0.1 * Math.PI, 0.9 * Math.PI), null, dark, lw);
    path(() => g.arc(mx + R * 0.07, my - R * 0.01, R * 0.07, 0.1 * Math.PI, 0.9 * Math.PI), null, dark, lw);
  }
}
function whiskers(mx, my, R) {
  for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) line(mx + s * R * 0.22, my + i * R * 0.06, mx + s * R * 0.62, my + i * R * 0.13 - R * 0.03, 'rgba(90,60,50,0.45)', R * 0.022);
}
function drawMuzzle(P, mx, my, R, mood, eating, t, stage) {
  const open = eating ? Math.sin(t * 18) > 0 : mood === 'happy';
  const dark = '#4a2a22';
  if (stage === 4 && P.muzzle !== 'beak' && P.muzzle !== 'trunk') E(mx, my + R * 0.12, R * 0.3, R * 0.18, 'rgba(255,255,255,0.35)');
  switch (P.muzzle) {
    case 'cat':
      path(() => { g.moveTo(mx - R * 0.07, my - R * 0.08); g.lineTo(mx + R * 0.07, my - R * 0.08); g.quadraticCurveTo(mx, my + R * 0.03, mx - R * 0.07, my - R * 0.08); }, '#f28da0');
      line(mx, my - R * 0.02, mx, my + R * 0.06, dark, R * 0.045);
      mouthGeneric(mx, my + R * 0.07, R, mood, open, P.teeth);
      if (P.whiskers) whiskers(mx, my, R);
      break;
    case 'snout': {
      const ns = P.noseSize || 1;
      if (P.snout !== false) E(mx, my + R * 0.04, R * 0.33, R * 0.24, P.snout || P.light);
      E(mx, my - R * 0.08, R * 0.13 * ns, R * 0.09 * ns, radial(mx, my - R * 0.08, R * 0.13 * ns, '#5a4040', '#1d1414'));
      E(mx - R * 0.04 * ns, my - R * 0.11 - R * 0.02 * (ns - 1), R * 0.04 * ns, R * 0.025 * ns, 'rgba(255,255,255,0.7)');
      line(mx, my - R * 0.02 + R * 0.06 * (ns - 1), mx, my + R * 0.06 + R * 0.06 * Math.max(0, ns - 1), dark, R * 0.045);
      mouthGeneric(mx, my + R * 0.07 + R * 0.06 * Math.max(0, ns - 1), R, mood, open, false);
      if (P.whiskers) whiskers(mx, my, R);
      break;
    }
    case 'pig':
      E(mx, my - R * 0.02, R * 0.25, R * 0.17, P.dark, 0, P.line, R * 0.035);
      for (const s of [-1, 1]) E(mx + s * R * 0.08, my - R * 0.02, R * 0.035, R * 0.065, '#8a3550');
      mouthGeneric(mx, my + R * 0.2, R, mood, open, false);
      break;
    case 'cow':
      E(mx, my + R * 0.1, R * 0.5, R * 0.3, '#f9c6d0', 0, P.line, R * 0.035);
      for (const s of [-1, 1]) E(mx + s * R * 0.2, my + R * 0.03, R * 0.05, R * 0.07, '#a8566a');
      mouthGeneric(mx, my + R * 0.24, R, mood, open, false);
      break;
    case 'beak':
      if (open) {
        path(() => { g.moveTo(mx - R * 0.13, my - R * 0.08); g.lineTo(mx + R * 0.13, my - R * 0.08); g.lineTo(mx, my + R * 0.05); g.closePath(); }, P.beak, P.line, R * 0.03);
        path(() => { g.moveTo(mx - R * 0.1, my + R * 0.08); g.lineTo(mx + R * 0.1, my + R * 0.08); g.lineTo(mx, my + R * 0.2); g.closePath(); }, P.beak, P.line, R * 0.03);
      } else {
        path(() => { g.moveTo(mx - R * 0.13, my - R * 0.08); g.lineTo(mx + R * 0.13, my - R * 0.08); g.lineTo(mx, my + R * 0.16); g.closePath(); }, P.beak, P.line, R * 0.03);
      }
      break;
    case 'frog': {
      for (const s of [-1, 1]) E(mx + s * R * 0.08, my - R * 0.12, R * 0.025, R * 0.02, P.line);
      if (open) {
        path(() => { g.moveTo(mx - R * 0.42, my); g.quadraticCurveTo(mx, my + R * 0.4, mx + R * 0.42, my); g.closePath(); }, '#8a2b36');
        E(mx, my + R * 0.14, R * 0.12, R * 0.06, '#ff8fa0');
      } else if (mood === 'sad' || mood === 'sick') {
        path(() => { g.moveTo(mx - R * 0.3, my + R * 0.12); g.quadraticCurveTo(mx, my - R * 0.02, mx + R * 0.3, my + R * 0.12); }, null, P.line, R * 0.045);
      } else {
        path(() => { g.moveTo(mx - R * 0.45, my - R * 0.02); g.quadraticCurveTo(mx, my + R * 0.22, mx + R * 0.45, my - R * 0.02); }, null, P.line, R * 0.045);
      }
      break;
    }
    case 'trunk': {
      const up = mood === 'happy' || eating;
      const tp = () => {
        g.moveTo(mx, my - R * 0.3);
        if (up) g.bezierCurveTo(mx, my + R * 0.25, mx + R * 0.45, my + R * 0.3, mx + R * 0.58, my - R * 0.05);
        else g.bezierCurveTo(mx, my + R * 0.3, mx - R * 0.05, my + R * 0.5, mx + R * 0.15, my + R * 0.62);
      };
      mouthGeneric(mx - R * 0.24, my + R * 0.16, R, mood, open, false);
      path(tp, null, P.line, R * 0.3); path(tp, null, P.base, R * 0.22);
      for (const k of [0.3, 0.5, 0.7]) {
        const yy = up ? bz(my - R * 0.3, my + R * 0.25, my + R * 0.3, my - R * 0.05, k) : bz(my - R * 0.3, my + R * 0.3, my + R * 0.5, my + R * 0.62, k);
        const xx = up ? bz(mx, mx, mx + R * 0.45, mx + R * 0.58, k) : bz(mx, mx, mx - R * 0.05, mx + R * 0.15, k);
        line(xx - R * 0.08, yy, xx + R * 0.08, yy, 'rgba(85,101,125,0.5)', R * 0.025);
      }
      break;
    }
  }
}

/* ---------- Marcas ---------- */
function drawHeadMarks(P, hx, hy, R, hw, hh, fo, stage) {
  clipEllipse(hx, hy, hw, hh, () => {
    if (has(P, 'tabby')) {
      for (const dx of [-0.18, 0, 0.18]) line(hx + dx * R + fo * 0.5, hy - R * 0.95, hx + dx * R * 0.7 + fo * 0.5, hy - R * 0.62, P.dark, R * 0.07);
      for (const s of [-1, 1]) line(hx + s * R * 1.0, hy + R * 0.12, hx + s * R * 0.7, hy + R * 0.1, P.dark, R * 0.06);
    }
    if (has(P, 'tiger')) {
      for (const dx of [-0.2, 0, 0.2]) line(hx + dx * R + fo * 0.5, hy - R * 0.95, hx + dx * R * 0.6 + fo * 0.5, hy - R * 0.55, P.dark, R * 0.09);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(hx + s * R * 1.05, hy - R * 0.25 + i * R * 0.22, hx + s * R * 0.72, hy - R * 0.2 + i * R * 0.2, P.dark, R * 0.08);
    }
    if (has(P, 'spots')) { E(hx - R * 0.55, hy - R * 0.55, R * 0.35, R * 0.25, P.spot, -0.4); E(hx + R * 0.75, hy + R * 0.1, R * 0.2, R * 0.28, P.spot, 0.3); }
    if (has(P, 'eyepatch')) E(hx + fo - R * 0.37, hy, R * 0.27, R * 0.3, 'rgba(139,90,51,0.55)');
    if (has(P, 'forehead')) E(hx + fo, hy - R * 0.55, R * 0.22, R * 0.13, 'rgba(255,255,255,0.9)');
    if (has(P, 'whitecheeks')) for (const s of [-1, 1]) E(hx + fo + s * R * 0.42, hy + R * 0.5, R * 0.42, R * 0.32, P.light);
    if (has(P, 'monkeyface')) { for (const s of [-1, 1]) E(hx + fo + s * R * 0.3, hy - R * 0.02, R * 0.31, R * 0.34, P.light); E(hx + fo, hy + R * 0.38, R * 0.56, R * 0.38, P.light); }
    if (has(P, 'penguin')) { for (const s of [-1, 1]) E(hx + fo + s * R * 0.32, hy + R * 0.02, R * 0.36, R * 0.42, '#ffffff'); E(hx + fo, hy + R * 0.42, R * 0.6, R * 0.42, '#ffffff'); }
    if (has(P, 'owl')) E(hx + fo, hy + R * 0.2, R * 0.8, R * 0.6, 'rgba(241,223,196,0.45)');
  });
  if (has(P, 'panda')) for (const s of [-1, 1]) E(hx + fo + s * R * 0.37, hy + R * 0.04, R * 0.2, R * 0.27, '#2b2b2b', s * 0.5);
  if (has(P, 'mask')) { E(hx + fo, hy + R * 0.03, R * 0.78, R * 0.21, P.dark); for (const s of [-1, 1]) E(hx + fo + s * R * 0.35, hy - R * 0.3, R * 0.2, R * 0.07, '#ffffff'); }
  if (has(P, 'puffcheeks')) for (const s of [-1, 1]) E(hx + s * R * 0.72, hy + R * 0.38, R * 0.36, R * 0.3, P.light, 0, P.line, R * 0.035);
  if (has(P, 'wool')) for (let i = -2; i <= 2; i++) E(hx + i * R * 0.22, hy - R * 0.8 + Math.abs(i) * R * 0.09, R * 0.21, R * 0.19, '#fffdf8', 0, P.line, R * 0.03);
}

function drawMane(P, hx, hy, R, stage) {
  if (!has(P, 'mane') || stage < 2) return;
  const k = stage === 2 ? 0.75 : 1;
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU;
    E(hx + Math.cos(a) * R * 1.0, hy + Math.sin(a) * R * 0.95, R * 0.34 * k, R * 0.34 * k, P.mane, 0, P.line, R * 0.035);
  }
}

/* ---------- Cabeza ---------- */
function drawHead(id, stage, hx, hy, R, o) {
  const P = ANIMALS[id];
  const hw = R * (P.headW || 1.03), hh = R * (P.headH || 0.95);
  const fo = (o.facing || 0) * R * 0.14;
  drawMane(P, hx, hy, R, stage);
  drawEars(P, hx, hy, R, o.mood, o.t, false);
  E(hx, hy, hw, hh, radial(hx, hy, R, P.hi || P.light, P.base), 0, P.line, R * 0.055);
  drawHeadMarks(P, hx, hy, R, hw, hh, fo, stage);
  drawEars(P, hx, hy, R, o.mood, o.t, true);
  drawEyes(P, hx, hy, R, o.mood, o.t, stage, fo, o.sadness);
  drawMuzzle(P, hx + fo, hy + R * 0.33, R, o.mood, o.eating, o.t, stage);
  if (id === 'conejo' && stage >= 2) drawFlower(hx + R * 0.55, hy - R * 0.72, R * 0.16);
}
function drawFlower(x, y, r) {
  for (let i = 0; i < 5; i++) E(x + Math.cos(i * TAU / 5) * r, y + Math.sin(i * TAU / 5) * r, r * 0.75, r * 0.75, '#ff70a6');
  E(x, y, r * 0.55, r * 0.55, '#ffd23f');
}

/* ---------- Animal completo ---------- */
const STAGE_R = [28, 28, 33, 39, 38];

function drawAnimal(id, stage, x, baseY, o) {
  const P = ANIMALS[id];
  const R = STAGE_R[stage];
  const t = o.t, f = o.facing || 0;
  const side = f === 0 ? 1 : -f;
  const bird = P.body === 'bird';
  const B = P.bodyBase || P.base, limb = P.limb || B;
  let bob;
  if (o.mood === 'sleep') bob = Math.sin(t * 1.6) * R * 0.03;
  else if (o.moving) bob = -Math.abs(Math.sin(t * (stage === 4 ? 6 : 9))) * R * 0.12;
  else if (o.mood === 'happy') bob = -Math.abs(Math.sin(t * 7)) * R * 0.15;
  else bob = Math.sin(t * 2.4) * R * 0.025;

  const bw = R * [0.8, 0.8, 0.9, 1.02, 1.02][stage], bh = R * [0.72, 0.72, 0.8, 0.92, 0.9][stage];
  const bodyCy = baseY - R * 0.16 - bh * 0.85 + bob * 0.4;
  const hx = x + f * R * 0.08, hy = bodyCy - bh * 0.62 - R * 0.62 + bob + (stage === 4 ? R * 0.06 : 0);

  E(x, baseY, bw * 1.25, R * 0.14, 'rgba(0,0,0,0.13)');
  drawTail(P, x, baseY, bw, bh, bodyCy, R, side, o.mood, t);

  const step = o.moving ? Math.sin(t * (stage === 4 ? 6 : 9)) * R * 0.06 : 0;
  if (bird) for (const s of [-1, 1]) E(x + s * bw * 0.38, baseY - R * 0.04 - (s === 1 ? Math.max(0, step) : Math.max(0, -step)), R * 0.2, R * 0.08, P.beak);
  else for (const s of [-1, 1]) E(x + s * bw * 0.72, baseY - R * 0.2, R * 0.32, R * 0.22, limb, 0, P.line, R * 0.05);

  if (has(P, 'wool')) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; E(x + Math.cos(a) * bw * 0.95, bodyCy + Math.sin(a) * bh * 0.92, R * 0.24, R * 0.22, '#fffdf8', 0, P.line, R * 0.035); }
  E(x, bodyCy, bw, bh, radial(x, bodyCy, bw, P.hi || P.light, B), 0, has(P, 'wool') ? null : P.line, R * 0.055);
  clipEllipse(x, bodyCy, bw, bh, () => {
    if (has(P, 'penguin')) E(x + f * R * 0.05, bodyCy + bh * 0.15, bw * 0.72, bh * 0.9, '#ffffff');
    else if (!has(P, 'wool')) E(x + f * R * 0.06, bodyCy + bh * 0.25, bw * 0.55, bh * 0.6, P.light);
    if (has(P, 'tiger')) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(x + s * bw, bodyCy - bh * 0.4 + i * bh * 0.35, x + s * bw * 0.65, bodyCy - bh * 0.3 + i * bh * 0.35, P.dark, R * 0.09);
    if (has(P, 'tabby')) for (const s of [-1, 1]) line(x + s * bw * 0.98, bodyCy - bh * 0.1, x + s * bw * 0.7, bodyCy - bh * 0.05, P.dark, R * 0.07);
    if (has(P, 'spots')) { E(x - bw * 0.7, bodyCy - bh * 0.2, R * 0.35, R * 0.28, P.spot, 0.3); E(x + bw * 0.75, bodyCy + bh * 0.35, R * 0.3, R * 0.25, P.spot); }
    if (has(P, 'owl')) for (let i = 0; i < 3; i++) for (let j = -1; j <= 1; j++) path(() => { const cx = x + j * R * 0.25 + (i % 2) * R * 0.12, cy = bodyCy + i * bh * 0.25; g.moveTo(cx - R * 0.07, cy); g.lineTo(cx, cy + R * 0.06); g.lineTo(cx + R * 0.07, cy); }, null, P.dark, R * 0.035);
  });

  if (bird) {
    const flap = o.mood === 'happy' ? Math.sin(t * 16) * 0.35 : (o.moving ? Math.sin(t * 9) * 0.12 : 0);
    for (const s of [-1, 1]) E(x + s * bw * 0.95, bodyCy - bh * 0.05, R * 0.2, bh * 0.62, P.dark, s * (0.25 + flap), P.line, R * 0.04);
  } else {
    const lift = o.mood === 'happy' && !o.moving ? Math.max(0, Math.sin(t * 10)) * R * 0.12 : 0;
    for (const s of [-1, 1]) {
      const px = x + s * bw * 0.36 + f * R * 0.06;
      const py = baseY - R * 0.1 - (s === 1 ? lift : 0) - (o.moving ? Math.max(0, s * step) : 0);
      E(px, py, R * 0.2, R * 0.14, P.limb || P.light, 0, P.line, R * 0.05);
      line(px - R * 0.05, py + R * 0.02, px - R * 0.05, py + R * 0.11, 'rgba(80,50,40,0.4)', R * 0.025);
      line(px + R * 0.05, py + R * 0.02, px + R * 0.05, py + R * 0.11, 'rgba(80,50,40,0.4)', R * 0.025);
    }
  }

  drawHead(id, stage, hx, hy, R, o);

  if (stage >= 2) {
    const cy = hy + R * 0.85;
    path(() => g.ellipse(hx, cy - R * 0.2, R * 0.6, R * 0.28, 0, 0.12 * Math.PI, 0.88 * Math.PI), null, P.collar, R * 0.11);
    if (stage >= 3) E(hx, cy + R * 0.12, R * 0.1, R * 0.1, radial(hx, cy + R * 0.12, R * 0.1, '#fff3b0', '#e0a800'), 0, '#9a7300', R * 0.025);
  }
  if (stage === 4) {
    const cx = x - side * bw * 1.15;
    path(() => { g.moveTo(cx, baseY); g.lineTo(cx, bodyCy - bh * 0.35); g.arc(cx + side * R * 0.12, bodyCy - bh * 0.35, R * 0.12, Math.PI, 0, side === -1); }, null, '#5a3a22', R * 0.11);
    path(() => { g.moveTo(cx, baseY); g.lineTo(cx, bodyCy - bh * 0.35); g.arc(cx + side * R * 0.12, bodyCy - bh * 0.35, R * 0.12, Math.PI, 0, side === -1); }, null, '#a0703f', R * 0.06);
  }
  if (o.mood === 'sick') {
    E(hx + R * 0.9, hy - R * 0.8, R * 0.08, R * 0.12, '#7cc6fb');
    clipEllipse(hx, hy, R * (P.headW || 1.03), R * (P.headH || 0.95), () => { g.fillStyle = 'rgba(120,200,120,0.2)'; g.fillRect(hx - 2 * R, hy - 2 * R, 4 * R, 4 * R); });
  }
  const mouthX = hx + f * R * 0.14 + (f || 1) * R * 0.45;
  return { mouthX, mouthY: hy + R * 0.45, headX: hx, headY: hy, R };
}

/* ---------- Cesta (antes de despertar) ---------- */
function drawBasket(id, x, baseY, prog, t, wob) {
  const shake = wob > 0 ? Math.sin(t * 50) * 3 * wob / 0.3 : 0;
  g.save(); g.translate(x + shake, baseY);
  E(0, 0, 66, 10, 'rgba(0,0,0,0.13)');
  E(0, -34, 60, 14, '#a8743f');
  g.save(); g.translate(0, Math.sin(t * 1.6) * 1.2);
  drawHead(id, 1, -6, -46, 26, { t, mood: prog > 0.85 && Math.sin(t * 3) > 0.6 ? 'normal' : 'sleep', facing: 0 });
  g.restore();
  path(() => { g.moveTo(-58, -34); g.quadraticCurveTo(-20, -48, 10, -36); g.quadraticCurveTo(40, -46, 58, -34); g.lineTo(54, -22); g.lineTo(-54, -22); g.closePath(); }, linear(0, -48, 0, -22, [[0, '#ff9fb8'], [1, '#e86a8a']]));
  for (let i = -3; i <= 3; i++) E(i * 14, -30, 3, 3, 'rgba(255,255,255,0.6)');
  path(() => { g.moveTo(-62, -30); g.quadraticCurveTo(-58, 0, -40, 0); g.lineTo(40, 0); g.quadraticCurveTo(58, 0, 62, -30); g.closePath(); }, linear(0, -30, 0, 0, [[0, '#d9a066'], [1, '#a8743f']]), '#7a5028', 2.5);
  for (let i = -5; i <= 5; i++) line(i * 11, -28, i * 10, -2, 'rgba(122,80,40,0.45)', 1.5);
  for (const y of [-20, -10]) path(() => { g.moveTo(-58, y); g.quadraticCurveTo(0, y + 4, 58, y); }, null, 'rgba(122,80,40,0.45)', 1.5);
  E(0, -30, 63, 5, null, 0, '#c58b52', 5);
  g.restore();
}

/* ---------- Comida ---------- */
function drawFood(kind, id, x, y, s) {
  if (s <= 0.02) return;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (kind === 'main') drawMainFood(ANIMALS[id].food[0]);
  else if (kind === 'treat') {
    E(0, 0, 9, 9, radial(0, 0, 9, '#f6d28b', '#c98a3c'), 0, '#8a5a24', 1.3);
    for (const [a, b] of [[-3, -3], [3, -1], [-1, 4], [4, 4]]) E(a, b, 1.6, 1.6, '#5a3318');
  } else {
    path(() => { g.moveTo(-10, 6); g.lineTo(10, 6); g.lineTo(10, -4); g.lineTo(-10, 2); g.closePath(); }, '#fff2d9', '#c58b52', 1.2);
    path(() => { g.moveTo(-10, 2); g.lineTo(10, -4); g.lineTo(10, -7); g.lineTo(-10, -1); g.closePath(); }, '#ff8fab');
    E(6, -10, 2.8, 2.8, '#e63946');
  }
  g.restore();
}
function drawMainFood(name) {
  switch (name) {
    case 'Pescado':
      path(() => { g.moveTo(8, 0); g.lineTo(16, -7); g.lineTo(16, 7); g.closePath(); }, '#5f8fb4', '#35607f', 1.5);
      E(0, 0, 11, 6.5, linear(0, -6, 0, 6, [[0, '#9cc7e6'], [1, '#5f8fb4']]), 0, '#35607f', 1.5);
      E(-6, -1.5, 1.6, 1.6, '#1d2a35'); break;
    case 'Hueso':
      for (const [a, b] of [[-10, -4], [-10, 4], [10, -4], [10, 4]]) E(a, b, 4.5, 4.5, '#fff6e0', 0, '#c9b48a', 1.2);
      g.fillStyle = '#fff6e0'; g.fillRect(-10, -3, 20, 6); break;
    case 'Zanahoria':
      path(() => { g.moveTo(-4, -8); g.lineTo(4, -8); g.lineTo(0, 12); g.closePath(); }, linear(0, -8, 0, 12, [[0, '#ff9f43'], [1, '#e8590c']]), '#b84a0c', 1.3);
      for (const r of [-0.4, 0, 0.4]) E(Math.sin(r) * 5, -11, 2, 5, '#40a83f', r); break;
    case 'Bayas': case 'Uvas': {
      const c = name === 'Uvas' ? '#8e44ad' : '#3d5af1';
      for (const [a, b] of [[-4, -3], [4, -3], [0, 3], [-6, 4], [6, 4], [0, -8]]) E(a, b, 4, 4, radial(a, b, 4, '#c9b6ff', c));
      E(0, -12, 2, 3, '#40a83f', 0.5); break;
    }
    case 'Miel':
      E(0, 2, 10, 9, radial(0, 2, 10, '#ffe08a', '#e09b1a'), 0, '#a8650c', 1.3);
      g.fillStyle = '#c0844a'; g.fillRect(-8, -9, 16, 4); break;
    case 'Bambú':
      g.fillStyle = '#7cc26a'; g.fillRect(-3, -12, 6, 24); line(-3, -2, 3, -2, '#4f8f3d', 1.5); line(-3, 6, 3, 6, '#4f8f3d', 1.5);
      E(6, -9, 6, 2.5, '#52b788', -0.5); break;
    case 'Manzana':
      E(0, 2, 10, 9, radial(0, 2, 10, '#ff8a8a', '#d62828'), 0, '#8f1d1d', 1.2);
      line(0, -6, 1, -11, '#6b4122', 1.6); E(5, -9, 4, 2, '#40a83f', -0.4); break;
    case 'Hierba': case 'Trébol': case 'Eucalipto':
      for (let i = -2; i <= 2; i++) E(i * 4, -2, 2.5, 9, name === 'Eucalipto' ? '#8fb9a8' : '#52b788', i * 0.25);
      if (name === 'Trébol') for (const [a, b] of [[-3, -8], [3, -8], [0, -12]]) E(a, b, 3, 3, '#40a83f');
      break;
    case 'Plátano':
      path(() => { g.moveTo(-10, -6); g.quadraticCurveTo(-6, 10, 12, 4); g.quadraticCurveTo(-2, 4, -6, -8); g.closePath(); }, '#ffd23f', '#c99a00', 1.3); break;
    case 'Queso':
      path(() => { g.moveTo(-10, 6); g.lineTo(10, 6); g.lineTo(10, -4); g.closePath(); }, '#ffd23f', '#d4a000', 1.3);
      E(4, 2, 1.8, 1.8, '#e6b800'); E(7, -1, 1.2, 1.2, '#e6b800'); break;
    case 'Pipas':
      for (const [a, b, r] of [[-5, 0, 0.5], [3, -3, -0.4], [2, 5, 0.2]]) { E(a, b, 2.6, 5, '#2b2b2b', r); E(a, b, 1, 4, '#f5f5f5', r); } break;
    case 'Carne':
      E(-2, 0, 10, 7, radial(-2, 0, 10, '#ff8a80', '#c0392b'), 0, '#7b241c', 1.3);
      E(9, 4, 3, 3, '#fff6e0'); g.fillStyle = '#fff6e0'; g.fillRect(5, 2, 5, 3); break;
    case 'Cacahuetes':
      for (const [a, b] of [[-4, 0], [4, 0]]) E(a, b, 5, 4, '#d4a373', 0, '#8a5a24', 1.2); break;
    case 'Insectos': case 'Moscas':
      E(0, 0, 6, 4, name === 'Moscas' ? '#3b3b3b' : '#6ab04c'); E(-2, -4, 3, 2, 'rgba(220,240,255,0.8)', -0.4); E(2, -4, 3, 2, 'rgba(220,240,255,0.8)', 0.4); break;
    case 'Bellotas':
      E(0, 3, 6, 7, radial(0, 3, 7, '#e0a96d', '#9c5b25'), 0, '#6e3612', 1.2);
      E(0, -3, 7, 3.5, '#7a4a28'); line(0, -6, 1, -9, '#5a3a22', 1.5); break;
    default: E(0, 0, 8, 8, '#ccc');
  }
}
