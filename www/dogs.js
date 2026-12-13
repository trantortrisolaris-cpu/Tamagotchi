'use strict';
/* =========================================================
   Huellitas — catálogo de razas y dibujo vectorial de perros
   ========================================================= */

const BREEDS = {
  labrador:   { label: 'Labrador', base: '#f2c97d', dark: '#d9a650', light: '#fff3da', line: '#9a6a28', ears: 'floppy', tail: 'otter', collar: '#e63946' },
  golden:     { label: 'Golden Retriever', base: '#e9a54b', dark: '#c47f28', light: '#fde6c0', line: '#8a5214', ears: 'fluffy', tail: 'plume', marks: ['ruff'], collar: '#2a9d8f' },
  pastor:     { label: 'Pastor Alemán', base: '#c98b4a', dark: '#2b211c', light: '#f0d2a8', line: '#5a3415', ears: 'erect', earSize: 1.15, earColor: '#3a2c24', muzzle: 'long', snout: '#2b211c', marks: ['saddle', 'gsdface'], tail: 'plume', tailColor: '#3a2c24', collar: '#ffb703' },
  frances:    { label: 'Bulldog Francés', base: '#d9b48a', dark: '#b28a5e', light: '#f6e6d2', line: '#7a5534', ears: 'bat', muzzle: 'flat', mask: '#3b302a', marks: ['mask'], tail: 'stub', body: 'stocky', size: 0.9, headW: 1.1, collar: '#ff70a6' },
  bulldog:    { label: 'Bulldog Inglés', base: '#ffffff', dark: '#e0d6cc', light: '#ffffff', line: '#7a6a5c', earColor: '#c98b4a', ears: 'rose', muzzle: 'flat', underbite: true, marks: ['patch', 'wrinkles'], patch: '#c98b4a', tail: 'stub', tailColor: '#ffffff', body: 'stocky', headW: 1.18, headH: 0.9, collar: '#e63946' },
  beagle:     { label: 'Beagle', base: '#c98447', dark: '#2b211c', light: '#ffffff', line: '#6b3e18', ears: 'long', earColor: '#a8652d', snout: '#ffffff', marks: ['blaze', 'saddle', 'chest'], tail: 'wag', tailTip: '#ffffff', collar: '#3a86ff' },
  caniche:    { label: 'Caniche', base: '#f3c7a1', dark: '#d9a176', light: '#fbe3cc', line: '#9a6440', ears: 'curly', marks: ['topknot', 'curls'], muzzle: 'long', snout: '#f3c7a1', tail: 'pompom', collar: '#8338ec' },
  chihuahua:  { label: 'Chihuahua', base: '#e8c08a', dark: '#c99a5a', light: '#fbeedc', line: '#8a6230', inner: '#f7b0b8', ears: 'erect', earSize: 1.5, earWide: 1.3, muzzle: 'short', eyeScale: 1.25, tail: 'whip', size: 0.82, headH: 1.0, collar: '#ff70a6' },
  teckel:     { label: 'Teckel', base: '#b5582a', dark: '#8a3c18', light: '#e89a6a', line: '#5a2508', ears: 'long', muzzle: 'long', snout: '#b5582a', tail: 'whip', body: 'long', size: 0.9, collar: '#ffb703' },
  husky:      { label: 'Husky Siberiano', base: '#6e7684', dark: '#3f4652', light: '#ffffff', line: '#2f3540', inner: '#f7f7f7', ears: 'erect', earSize: 1.1, snout: '#ffffff', iris: '#4fb3ff', marks: ['husky', 'chest'], tail: 'curl', tailColor: '#6e7684', collar: '#e63946' },
  corgi:      { label: 'Corgi', base: '#f08a3c', dark: '#c4621c', light: '#ffffff', line: '#8a3e10', inner: '#ffd6c0', ears: 'bat', earSize: 1.15, snout: '#ffffff', marks: ['blaze', 'chest'], tail: 'stub', body: 'long', size: 0.92, collar: '#3a86ff' },
  carlino:    { label: 'Carlino', base: '#e8cfa6', dark: '#c4a67a', light: '#f6e8d2', line: '#7a6040', earColor: '#2b2420', ears: 'rose', muzzle: 'flat', mask: '#2b2420', marks: ['mask', 'wrinkles'], eyeScale: 1.2, tail: 'curl', body: 'stocky', size: 0.88, headW: 1.1, collar: '#ffb703' },
  dalmata:    { label: 'Dálmata', base: '#ffffff', dark: '#e2e2e2', light: '#ffffff', line: '#5a5a5a', ears: 'floppy', earSpots: true, marks: ['spots'], spot: '#222222', muzzle: 'long', snout: '#ffffff', tail: 'whip', tailColor: '#ffffff', body: 'slim', collar: '#e63946' },
  collie:     { label: 'Border Collie', base: '#2b2b30', dark: '#18181c', light: '#ffffff', hi: '#55555e', line: '#101014', inner: '#ffffff', ears: 'fold', snout: '#ffffff', muzzle: 'long', marks: ['blaze', 'chest', 'ruff'], ruff: '#ffffff', tail: 'plume', tailTip: '#ffffff', collar: '#e63946' },
  shiba:      { label: 'Shiba Inu', base: '#e8863a', dark: '#c4621c', light: '#fff3e6', line: '#8a3e10', inner: '#fff3e6', ears: 'erect', earSize: 0.95, snout: '#fff3e6', marks: ['urajiro', 'chest'], tail: 'curl', collar: '#2a9d8f' },
  pomerania:  { label: 'Pomerania', base: '#f4a24a', dark: '#d77f22', light: '#ffe2bd', line: '#8f4e10', ears: 'erect', earSize: 0.7, muzzle: 'short', marks: ['ruff', 'fluffbody'], ruff: '#f8b766', tail: 'curl', tailFluffy: true, size: 0.82, collar: '#ff70a6' },
  yorkshire:  { label: 'Yorkshire', base: '#d8a256', dark: '#4f5a6b', light: '#f0cf96', line: '#6b4a1c', ears: 'erect', earSize: 0.85, muzzle: 'short', marks: ['topknot', 'yorkbody', 'beard'], bow: '#ff3d8b', tail: 'stub', tailColor: '#4f5a6b', size: 0.8, collar: '#ff3d8b' },
  schnauzer:  { label: 'Schnauzer', base: '#8a8f98', dark: '#5e636c', light: '#e6e8ec', line: '#3c4048', ears: 'fold', muzzle: 'long', snout: '#8a8f98', marks: ['eyebrows', 'beard'], tail: 'stub', collar: '#e63946' },
  boxer:      { label: 'Bóxer', base: '#d48a45', dark: '#a8652d', light: '#ffffff', line: '#6b3e18', ears: 'fold', muzzle: 'flat', mask: '#2b211c', marks: ['mask', 'blaze', 'chest', 'wrinkles'], tail: 'stub', body: 'slim', collar: '#3a86ff' },
  rottweiler: { label: 'Rottweiler', base: '#2a2423', dark: '#151111', light: '#c47a3a', hi: '#4a403e', line: '#0e0a0a', ears: 'fold', earSize: 0.85, snout: '#c47a3a', marks: ['tanpoints'], tan: '#c47a3a', paws: '#c47a3a', tail: 'stub', body: 'stocky', size: 1.08, collar: '#ffb703' },
  doberman:   { label: 'Dóberman', base: '#2a2423', dark: '#151111', light: '#c47a3a', hi: '#4a403e', line: '#0e0a0a', inner: '#c47a3a', ears: 'erect', earSize: 1.35, earWide: 0.8, muzzle: 'long', snout: '#c47a3a', marks: ['tanpoints'], tan: '#c47a3a', paws: '#c47a3a', tail: 'stub', body: 'slim', headW: 0.95, collar: '#e63946' },
  cocker:     { label: 'Cocker Spaniel', base: '#d9973f', dark: '#b2741f', light: '#f6d6a2', line: '#7a4a10', ears: 'fluffy', earSize: 1.2, tail: 'wag', collar: '#52b788' },
  galgo:      { label: 'Galgo', base: '#a7a9b4', dark: '#7d808c', light: '#e6e7ec', line: '#4d4f5a', inner: '#f2c4cc', ears: 'rose', muzzle: 'long', snout: '#b8bac4', tail: 'whip', body: 'slim', headW: 0.9, headH: 1.0, collar: '#ff70a6' },
  sanbernardo:{ label: 'San Bernardo', base: '#ffffff', dark: '#e6dcd2', light: '#ffffff', line: '#7a5534', earColor: '#a8562a', ears: 'floppy', earSize: 1.1, marks: ['stbernard', 'blaze'], patch: '#a8562a', mask: '#5a3420', tail: 'plume', tailColor: '#a8562a', tailTip: '#ffffff', size: 1.1, barrel: true, collar: '#e63946' },
  shihtzu:    { label: 'Shih Tzu', base: '#ffffff', dark: '#e9dccb', light: '#ffffff', line: '#8a7458', earColor: '#d4a46a', ears: 'fluffy', earSize: 1.1, muzzle: 'flat', marks: ['topknot', 'beard', 'shihface'], patch: '#d4a46a', bow: '#e63946', tail: 'curl', tailFluffy: true, tailColor: '#d4a46a', size: 0.86, collar: '#e63946' },
};

const STAGE_WORDS = ['cachorro', 'cachorro', 'joven', 'adulto', 'abuelito'];
function breedStageName(id, stage) {
  const P = BREEDS[id];
  if (stage <= 1) return `Cachorro de ${P.label}${stage === 0 ? ' (dormido)' : ''}`;
  return `${P.label} ${STAGE_WORDS[stage]}`;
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
const has = (P, m) => !!(P.marks && P.marks.includes(m));

/* ---------- Estilo animación clásica: tinta + sombreado de celuloide ---------- */
const INK = '#2b1a10';
const SMOOTH = ['frances', 'bulldog', 'carlino', 'dalmata', 'boxer', 'doberman', 'galgo', 'rottweiler'];
for (const P of Object.values(BREEDS)) P.line = INK;
function rgbOf(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function shadeColor(hex, k) { const [r, gg, b] = rgbOf(hex); return `rgb(${Math.round(r * k)},${Math.round(gg * k)},${Math.round(b * k)})`; }
function isDark(hex) { const [r, gg, b] = rgbOf(hex); return 0.3 * r + 0.59 * gg + 0.11 * b < 90; }
// sombra de borde nítido abajo-derecha + brillo arriba-izquierda, recortado a la elipse
function celShade(x, y, rx, ry, rot = 0, k = 0.22) {
  g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.clip();
  E(x + rx * 0.42, y + ry * 0.52, rx * 1.05, ry * 0.9, `rgba(70,35,15,${k})`, rot);
  E(x - rx * 0.38, y - ry * 0.48, rx * 0.32, ry * 0.17, 'rgba(255,250,235,0.38)', rot - 0.6);
  g.restore();
}
function cel(x, y, rx, ry, base, lw, rot = 0) {
  E(x, y, rx, ry, base, rot);
  celShade(x, y, rx, ry, rot);
  if (lw) E(x, y, rx, ry, null, rot, INK, lw);
}
// mechones de pelo (detrás de la cabeza: sólo asoman las puntas)
function drawTufts(id, P, hx, hy, R, hw, hh, stage) {
  const c = P.base, lw = R * 0.05;
  const tuft = (a1, a2, out, s) => {
    const p1x = hx + s * Math.cos(a1) * hw * 0.92, p1y = hy + Math.sin(a1) * hh * 0.92;
    const p2x = hx + s * Math.cos(a2) * hw * 0.92, p2y = hy + Math.sin(a2) * hh * 0.92;
    const am = (a1 + a2) / 2 + 0.12;
    const tx = hx + s * Math.cos(am) * hw * out, ty = hy + Math.sin(am) * hh * out;
    path(() => { g.moveTo(p1x, p1y); g.quadraticCurveTo((p1x + tx) / 2 + s * R * 0.02, (p1y + ty) / 2 - R * 0.04, tx, ty); g.quadraticCurveTo((p2x + tx) / 2, (p2y + ty) / 2, p2x, p2y); g.closePath(); }, c, INK, lw);
  };
  if (!SMOOTH.includes(id)) for (const s of [-1, 1]) { tuft(0.05 * Math.PI, 0.2 * Math.PI, 1.2, s); tuft(0.18 * Math.PI, 0.33 * Math.PI, 1.16, s); }
  if (stage <= 2 && !has(P, 'topknot')) {
    path(() => { g.moveTo(hx - R * 0.16, hy - hh * 0.9); g.quadraticCurveTo(hx - R * 0.05, hy - hh * 1.25, hx + R * 0.12, hy - hh * 1.3); g.quadraticCurveTo(hx + R * 0.02, hy - hh * 1.12, hx + R * 0.14, hy - hh * 0.92); g.closePath(); }, c, INK, lw);
  }
}

// manchas fijas para el dálmata (coordenadas relativas)
const SPOTS_HEAD = [[-0.55, -0.45, 0.1], [0.5, -0.6, 0.08], [0.7, 0.05, 0.07], [-0.75, 0.2, 0.06], [0.05, -0.75, 0.07], [-0.2, 0.62, 0.05]];
const SPOTS_BODY = [[-0.6, -0.3, 0.1], [0.55, -0.1, 0.09], [-0.2, 0.4, 0.07], [0.35, 0.55, 0.08], [0.8, 0.4, 0.06], [-0.75, 0.35, 0.07], [0.1, -0.55, 0.06]];

/* ---------- Orejas ---------- */
const BACK_EARS = ['erect', 'bat', 'fold', 'rose'];
function drawEars(P, hx, hy, R, mood, t, front) {
  if (front === BACK_EARS.includes(P.ears)) return;
  const sad = mood === 'sad' || mood === 'sick';
  const ec = P.earColor || P.base, inner = P.inner || '#f4b6b6';
  const lw = R * 0.05, sz = P.earSize || 1, wd = P.earWide || 1;
  const flap = mood === 'happy' ? Math.sin(t * 14) * 0.12 : 0;
  for (const s of [-1, 1]) {
    switch (P.ears) {
      case 'erect': {
        const droop = sad ? 0.18 : 0;
        const b1x = hx + s * R * (0.55 + 0.38 * wd), b1y = hy - R * 0.3;
        const b2x = hx + s * R * 0.22, b2y = hy - R * 0.85;
        const tx = hx + s * R * (0.8 + 0.12 * sz + droop * 2), ty = hy - R * (0.9 + 0.45 * sz - droop * 1.5);
        path(() => { g.moveTo(b1x, b1y); g.quadraticCurveTo(tx + s * R * 0.06, ty, tx, ty); g.quadraticCurveTo(tx - s * R * 0.12, ty + R * 0.02, b2x, b2y); g.closePath(); }, ec, P.line, lw);
        const ix = (b1x + b2x + tx) / 3, iy = (b1y + b2y + ty) / 3, k = 0.55;
        path(() => { g.moveTo(ix + (b1x - ix) * k, iy + (b1y - iy) * k); g.lineTo(ix + (tx - ix) * k, iy + (ty - iy) * k); g.lineTo(ix + (b2x - ix) * k, iy + (b2y - iy) * k); g.closePath(); }, inner);
        break;
      }
      case 'bat': {
        const rot = s * (sad ? 0.75 : 0.38);
        const ex = hx + s * R * 0.62, ey = hy - R * 0.92 * Math.min(1.1, sz);
        E(ex, ey, R * 0.3 * sz, R * 0.46 * sz, ec, rot, P.line, lw);
        E(ex, ey + R * 0.05, R * 0.17 * sz, R * 0.3 * sz, inner, rot);
        break;
      }
      case 'fold': {
        const px = hx + s * R * 0.66, py = hy - R * (0.98 + 0.12 * sz);
        const fx = hx + s * R * (sad ? 0.98 : 0.86), fy = hy - R * (sad ? 0.3 : 0.55);
        path(() => { g.moveTo(hx + s * R * 0.25, hy - R * 0.84); g.quadraticCurveTo(px - s * R * 0.1, py, px, py); g.quadraticCurveTo(px + s * R * 0.2, py + R * 0.05, fx, fy); g.lineTo(hx + s * R * 0.92, hy - R * 0.32); g.closePath(); }, ec, P.line, lw);
        line(hx + s * R * 0.42, hy - R * 0.86, hx + s * R * 0.88, hy - R * 0.74, 'rgba(0,0,0,0.18)', R * 0.04);
        break;
      }
      case 'rose':
        E(hx + s * R * 0.84, hy - R * 0.62, R * 0.24 * sz, R * 0.14 * sz, ec, s * (sad ? 0.2 : -0.55), P.line, lw);
        E(hx + s * R * 0.86, hy - R * 0.64, R * 0.12 * sz, R * 0.06 * sz, P.inner || '#c98b8b', s * (sad ? 0.2 : -0.55));
        break;
      case 'floppy': case 'long': {
        const long = P.ears === 'long';
        const rot = s * (sad ? 0.12 : long ? 0.18 : 0.38) + s * flap;
        const ex = hx + s * R * (long ? 0.9 : 0.86), ey = hy + R * (long ? 0.28 : 0.08);
        cel(ex, ey, R * 0.3, R * (long ? 0.78 : 0.6) * sz, ec, R * 0.05, rot);
        if (P.earSpots) { E(ex, ey - R * 0.15, R * 0.08, R * 0.08, P.spot); E(ex - s * R * 0.05, ey + R * 0.25, R * 0.06, R * 0.06, P.spot); }
        break;
      }
      case 'fluffy': case 'curly': {
        const curly = P.ears === 'curly';
        const n = curly ? 4 : 5;
        for (let i = 0; i < n; i++) {
          const k = i / (n - 1);
          const ex = hx + s * R * (0.86 + (curly ? 0.04 : 0.08) * Math.sin(k * 3) + flap * 0.3), ey = hy - R * 0.25 + k * R * 0.95 * sz;
          const r = R * (curly ? 0.24 : 0.22 + 0.06 * Math.sin(k * Math.PI));
          E(ex, ey, r, r, ec, 0, P.line, R * 0.035);
        }
        for (let i = 0; i < n; i++) {
          const k = i / (n - 1);
          E(hx + s * R * (0.86 + (curly ? 0.04 : 0.08) * Math.sin(k * 3) + flap * 0.3), hy - R * 0.25 + k * R * 0.95 * sz, R * (curly ? 0.2 : 0.19), R * (curly ? 0.2 : 0.19), ec);
        }
        break;
      }
    }
  }
}

/* ---------- Colas ---------- */
function drawTail(P, x, baseY, bw, bh, bodyCy, R, side, mood, t) {
  const tc = P.tailColor || P.base;
  const happy = mood === 'happy';
  const wag = Math.sin(t * (happy ? 22 : 5)) * (happy ? 0.6 : 0.2);
  switch (P.tail) {
    case 'wag': case 'otter': case 'plume': case 'whip': {
      const x0 = x + side * bw * 0.75, y0 = bodyCy + bh * 0.25;
      const len = P.tail === 'whip' ? 0.95 : 0.8;
      const ang = -Math.PI / 2 + side * ((P.tail === 'whip' ? 1.0 : 0.6) + wag);
      const x1 = x0 + Math.cos(ang) * R * len, y1 = y0 + Math.sin(ang) * R * len;
      const w = P.tail === 'otter' ? 0.22 : P.tail === 'whip' ? 0.09 : 0.17;
      const tp = () => { g.moveTo(x0, y0); g.quadraticCurveTo(x0 + side * R * 0.5, y0, x1, y1); };
      if (P.tail === 'plume') {
        const mx = (x0 + x1) / 2 + side * R * 0.15, my = (y0 + y1) / 2;
        E(mx, my, R * 0.2, R * 0.5, tc, ang + Math.PI / 2, P.line, R * 0.04);
        if (P.tailTip) E(x1, y1 + R * 0.05, R * 0.13, R * 0.14, P.tailTip);
      } else {
        path(tp, null, P.line, R * (w + 0.09)); path(tp, null, tc, R * w);
        if (P.tailTip) E(x1, y1, R * 0.09, R * 0.09, P.tailTip);
      }
      break;
    }
    case 'curl': {
      const cx = x + side * bw * 0.8, cy = bodyCy - bh * 0.45;
      const r = R * 0.26;
      const sp = () => g.arc(cx, cy, r, side === 1 ? Math.PI * 0.6 : Math.PI * 0.4, side === 1 ? Math.PI * 2.2 : -Math.PI * 1.2, side !== 1);
      if (P.tailFluffy) { E(cx, cy, r * 1.4, r * 1.25, tc, 0, P.line, R * 0.04); E(cx - r * 0.3, cy - r * 0.3, r * 0.5, r * 0.4, 'rgba(255,255,255,0.25)'); }
      else { path(sp, null, P.line, R * 0.24); path(sp, null, tc, R * 0.16); }
      break;
    }
    case 'stub':
      E(x + side * bw * 0.9, bodyCy + bh * 0.05 + Math.sin(t * (happy ? 25 : 4)) * R * 0.03, R * 0.14, R * 0.12, tc, 0, P.line, R * 0.04);
      break;
    case 'pompom': {
      const x0 = x + side * bw * 0.78, y0 = bodyCy;
      const x1 = x0 + side * R * 0.25, y1 = y0 - R * 0.5 - (happy ? Math.abs(wag) * R * 0.2 : 0);
      line(x0, y0, x1, y1, P.line, R * 0.15); line(x0, y0, x1, y1, tc, R * 0.08);
      E(x1, y1, R * 0.22, R * 0.22, tc, 0, P.line, R * 0.035);
      break;
    }
  }
}

/* ---------- Ojos (estilo clásico: iris, brillo, párpado y cejas) ---------- */
function drawEyes(P, hx, hy, R, mood, t, stage, fo, sadness) {
  const big = (stage <= 1 ? 1.15 : 1) * (P.eyeScale || 1);
  const ew = R * 0.14 * big, eh = R * 0.19 * big;
  const blink = mood === 'normal' && (t % 4.2) < 0.13;
  const iris = P.iris || '#7a4a1e';
  const faceDark = isDark(P.base) && !has(P, 'blaze');
  const ink = has(P, 'mask') || faceDark ? '#120a05' : INK;
  const browC = stage === 4 ? '#f4f1ea' : (faceDark ? (P.tan || '#d9c3a5') : shadeColor(P.base, 0.5));
  for (const s of [-1, 1]) {
    const ex = hx + fo + s * R * 0.36, ey = hy + R * 0.0;
    const inner = ex - s * ew * 1.05, outer = ex + s * ew * 1.05;
    // cejas
    let bi = ey - eh * 1.55, bo = ey - eh * 1.45, bm = -R * 0.07;
    if (mood === 'happy') { bi -= R * 0.07; bo -= R * 0.05; bm = -R * 0.09; }
    else if (mood === 'sad' || mood === 'sick') { bi -= R * 0.08; bo += R * 0.05; bm = -R * 0.02; }
    path(() => { g.moveTo(outer, bo); g.quadraticCurveTo(ex, (bi + bo) / 2 + bm, inner, bi); }, null, browC, R * (stage === 4 ? 0.085 : 0.065));
    if (mood === 'sleep' || blink) {
      path(() => g.ellipse(ex, ey, ew, eh * 0.55, 0, 0.1 * Math.PI, 0.9 * Math.PI), null, ink, R * 0.055);
      line(outer, ey + eh * 0.12, outer + s * R * 0.06, ey + eh * 0.05, ink, R * 0.04);
    } else if (mood === 'happy') {
      path(() => g.ellipse(ex, ey + eh * 0.35, ew * 1.05, eh * 0.75, 0, 1.08 * Math.PI, 1.92 * Math.PI), null, ink, R * 0.065);
      line(outer, ey + eh * 0.1, outer + s * R * 0.07, ey - eh * 0.2, ink, R * 0.04);
    } else {
      E(ex, ey, ew, eh, '#fffdf7', 0, ink, R * 0.03);
      const ix = ex - s * ew * 0.12 + fo * 0.25, iy = ey + eh * 0.12;
      g.save(); g.beginPath(); g.ellipse(ex, ey, ew, eh, 0, 0, TAU); g.clip();
      E(ix, iy, ew * 0.74, eh * 0.74, iris);
      E(ix, iy + eh * 0.2, ew * 0.74, eh * 0.4, 'rgba(0,0,0,0.18)');
      E(ix, iy, ew * 0.44, eh * 0.46, '#120a05');
      if (mood === 'sick') { g.fillStyle = shadeColor(P.base, 0.9); g.fillRect(ex - ew * 1.2, ey - eh * 1.2, ew * 2.4, eh * 1.15); }
      g.restore();
      E(ix - ew * 0.28, iy - eh * 0.3, ew * 0.24, ew * 0.24, '#ffffff');
      E(ix + ew * 0.22, iy + eh * 0.25, ew * 0.1, ew * 0.1, '#ffffff');
      // párpado superior marcado + pestaña exterior
      path(() => g.ellipse(ex, ey + (mood === 'sick' ? eh * 0.05 : 0), ew * 1.03, eh * (mood === 'sick' ? 0.1 : 1.03), 0, 1.08 * Math.PI, 1.92 * Math.PI), null, ink, R * 0.065);
      line(outer - s * R * 0.01, ey - eh * 0.55, outer + s * R * 0.07, ey - eh * 0.85, ink, R * 0.04);
      if (mood === 'sad' && sadness) E(ex + s * ew * 0.2, ey + eh * 1.4 + ((t * 30) % 8), ew * 0.22, ew * 0.32, '#8fd0ff', 0, '#4a90c2', R * 0.015);
    }
    if (stage === 4) E(ex, ey, R * 0.22, R * 0.22, 'rgba(255,255,255,0.12)', 0, '#3b2a1c', R * 0.035);
  }
  if (stage === 4) line(hx + fo - R * 0.14, hy, hx + fo + R * 0.14, hy, '#3b2a1c', R * 0.035);
  for (const s of [-1, 1]) E(hx + fo + s * R * 0.6, hy + R * 0.32, R * 0.13, R * 0.07, 'rgba(225,95,95,0.22)');
}

/* ---------- Hocico (nariz brillante y sonrisa curvada) ---------- */
function drawMuzzle(P, mx, my, R, mood, eating, t, stage) {
  const open = eating ? Math.sin(t * 18) > 0 : mood === 'happy';
  const snoutC = P.snout || P.light;
  const lineC = isDark(snoutC) ? '#f2e6d8' : INK;
  const type = P.muzzle || 'normal';
  let sy, srx, sry, noseY, mouthY, nw, nh;
  if (type === 'long') { sy = my + R * 0.1; srx = 0.3; sry = 0.32; noseY = my - R * 0.06; mouthY = my + R * 0.22; nw = 0.14; nh = 0.09; }
  else if (type === 'flat') { sy = my + R * 0.02; srx = 0.38; sry = 0.22; noseY = my - R * 0.1; mouthY = my + R * 0.07; nw = 0.17; nh = 0.09; }
  else if (type === 'short') { sy = my + R * 0.02; srx = 0.25; sry = 0.18; noseY = my - R * 0.07; mouthY = my + R * 0.05; nw = 0.11; nh = 0.07; }
  else { sy = my + R * 0.04; srx = 0.33; sry = 0.24; noseY = my - R * 0.08; mouthY = my + R * 0.07; nw = 0.14; nh = 0.09; }
  E(mx, sy, R * srx, R * sry, snoutC);
  celShade(mx, sy, R * srx, R * sry, 0, 0.14);
  if (stage === 4) E(mx, my + R * 0.1, R * 0.3, R * 0.18, 'rgba(255,255,255,0.35)');
  if (type === 'flat') for (const s of [-1, 1]) path(() => g.arc(mx + s * R * 0.14, noseY - R * 0.06, R * 0.12, 1.2 * Math.PI, 1.8 * Math.PI), null, 'rgba(60,30,15,0.4)', R * 0.03);
  // boca
  if (open) {
    const w = R * 0.2, d = R * 0.3;
    path(() => { g.moveTo(mx - w, mouthY - R * 0.02); g.quadraticCurveTo(mx, mouthY + R * 0.04, mx + w, mouthY - R * 0.02); g.quadraticCurveTo(mx + w * 0.8, mouthY + d, mx, mouthY + d); g.quadraticCurveTo(mx - w * 0.8, mouthY + d, mx - w, mouthY - R * 0.02); g.closePath(); }, '#5a1620', INK, R * 0.04);
    g.save(); path(() => { g.moveTo(mx - w, mouthY - R * 0.02); g.quadraticCurveTo(mx, mouthY + R * 0.04, mx + w, mouthY - R * 0.02); g.quadraticCurveTo(mx + w * 0.8, mouthY + d, mx, mouthY + d); g.quadraticCurveTo(mx - w * 0.8, mouthY + d, mx - w, mouthY - R * 0.02); g.closePath(); }); g.clip();
    E(mx, mouthY + d * 0.95, w * 0.75, d * 0.5, '#ff8a9a'); line(mx, mouthY + d * 0.6, mx, mouthY + d, '#d9536a', R * 0.025);
    g.restore();
    for (const s of [-1, 1]) path(() => g.arc(mx + s * (w + R * 0.02), mouthY - R * 0.05, R * 0.04, s > 0 ? 0.6 * Math.PI : 0.4 * Math.PI, s > 0 ? 1.3 * Math.PI : -0.3 * Math.PI, s < 0), null, lineC, R * 0.035);
  } else if (mood === 'sad' || mood === 'sick') {
    line(mx, noseY + R * nh, mx, mouthY, lineC, R * 0.04);
    path(() => { g.moveTo(mx - R * 0.17, mouthY + R * 0.08); g.quadraticCurveTo(mx, mouthY - R * 0.03, mx + R * 0.17, mouthY + R * 0.08); }, null, lineC, R * 0.045);
  } else {
    line(mx, noseY + R * nh, mx, mouthY, lineC, R * 0.04);
    path(() => { g.moveTo(mx - R * 0.22, mouthY - R * 0.05); g.quadraticCurveTo(mx - R * 0.11, mouthY + R * 0.1, mx, mouthY); g.quadraticCurveTo(mx + R * 0.11, mouthY + R * 0.1, mx + R * 0.22, mouthY - R * 0.05); }, null, lineC, R * 0.045);
    if (P.underbite) { g.fillStyle = '#fff'; g.fillRect(mx - R * 0.1, mouthY + R * 0.03, R * 0.05, R * 0.06); g.fillRect(mx + R * 0.05, mouthY + R * 0.03, R * 0.05, R * 0.06); }
  }
  // nariz
  const NW = R * nw, NH = R * nh;
  path(() => { g.moveTo(mx - NW, noseY - NH * 0.35); g.quadraticCurveTo(mx, noseY - NH * 1.35, mx + NW, noseY - NH * 0.35); g.quadraticCurveTo(mx + NW * 0.95, noseY + NH, mx, noseY + NH); g.quadraticCurveTo(mx - NW * 0.95, noseY + NH, mx - NW, noseY - NH * 0.35); g.closePath(); }, '#1d1210', INK, R * 0.025);
  E(mx - NW * 0.35, noseY - NH * 0.45, NW * 0.35, NH * 0.22, 'rgba(255,255,255,0.75)', -0.2);
}

/* ---------- Marcas de la cabeza ---------- */
function drawHeadMarks(P, hx, hy, R, hw, hh, fo) {
  clipEllipse(hx, hy, hw, hh, () => {
    if (has(P, 'gsdface')) { E(hx, hy - R * 0.75, R * 0.6, R * 0.4, 'rgba(43,33,28,0.55)'); for (const s of [-1, 1]) E(hx + fo + s * R * 0.37, hy + R * 0.05, R * 0.24, R * 0.26, 'rgba(43,33,28,0.4)'); }
    if (has(P, 'husky')) {
      for (const s of [-1, 1]) E(hx + fo + s * R * 0.33, hy + R * 0.12, R * 0.33, R * 0.3, '#ffffff');
      E(hx + fo, hy + R * 0.5, R * 0.62, R * 0.42, '#ffffff');
      path(() => { g.moveTo(hx + fo - R * 0.08, hy + R * 0.2); g.lineTo(hx + fo, hy - R * 0.4); g.lineTo(hx + fo + R * 0.08, hy + R * 0.2); g.closePath(); }, '#ffffff');
      for (const s of [-1, 1]) E(hx + fo + s * R * 0.37, hy - R * 0.3, R * 0.1, R * 0.06, '#ffffff');
    }
    if (has(P, 'urajiro')) { for (const s of [-1, 1]) E(hx + fo + s * R * 0.45, hy + R * 0.5, R * 0.42, R * 0.32, P.light); for (const s of [-1, 1]) E(hx + fo + s * R * 0.37, hy - R * 0.3, R * 0.08, R * 0.05, P.light); }
    if (has(P, 'blaze')) { path(() => { g.moveTo(hx + fo - R * 0.06, hy - R * 1.0); g.lineTo(hx + fo + R * 0.06, hy - R * 1.0); g.lineTo(hx + fo + R * 0.16, hy + R * 0.1); g.lineTo(hx + fo - R * 0.16, hy + R * 0.1); g.closePath(); }, P.blazeColor || '#ffffff'); }
    if (has(P, 'mask')) { E(hx + fo, hy + R * 0.35, R * 0.42, R * 0.32, P.mask); for (const s of [-1, 1]) E(hx + fo + s * R * 0.36, hy + R * 0.03, R * 0.22, R * 0.25, P.mask); }
    if (has(P, 'stbernard')) { for (const s of [-1, 1]) E(hx + s * R * 0.55, hy - R * 0.25, R * 0.48, R * 0.55, P.patch); for (const s of [-1, 1]) E(hx + fo + s * R * 0.37, hy + R * 0.03, R * 0.2, R * 0.23, P.mask); }
    if (has(P, 'patch')) E(hx + fo - R * 0.4, hy - R * 0.05, R * 0.35, R * 0.4, P.patch);
    if (has(P, 'shihface')) { for (const s of [-1, 1]) E(hx + s * R * 0.5, hy - R * 0.1, R * 0.38, R * 0.45, P.patch); }
    if (has(P, 'spots')) for (const [a, b, r] of SPOTS_HEAD) E(hx + a * R, hy + b * R, r * R, r * R * 0.9, P.spot);
    if (has(P, 'tanpoints')) {
      for (const s of [-1, 1]) E(hx + fo + s * R * 0.36, hy - R * 0.28, R * 0.09, R * 0.065, P.tan);
      for (const s of [-1, 1]) E(hx + fo + s * R * 0.32, hy + R * 0.48, R * 0.24, R * 0.2, P.tan);
    }
    if (has(P, 'wrinkles')) for (let i = 0; i < 3; i++) path(() => g.arc(hx + fo, hy - R * 0.3 + i * R * 0.1, R * (0.22 - i * 0.04), 1.2 * Math.PI, 1.8 * Math.PI), null, 'rgba(60,40,30,0.3)', R * 0.03);
  });
}
function drawHeadExtras(P, hx, hy, R, fo) {
  if (has(P, 'beard')) path(() => { g.moveTo(hx + fo - R * 0.42, hy + R * 0.3); g.quadraticCurveTo(hx + fo - R * 0.4, hy + R * 0.95, hx + fo, hy + R * 0.98); g.quadraticCurveTo(hx + fo + R * 0.4, hy + R * 0.95, hx + fo + R * 0.42, hy + R * 0.3); g.closePath(); }, P.light, P.line, R * 0.03);
  if (has(P, 'eyebrows')) for (const s of [-1, 1]) path(() => { g.moveTo(hx + fo + s * R * 0.15, hy - R * 0.14); g.lineTo(hx + fo + s * R * 0.62, hy - R * 0.26); g.lineTo(hx + fo + s * R * 0.2, hy - R * 0.3); g.closePath(); }, P.light, P.line, R * 0.025);
  if (has(P, 'topknot')) {
    for (const [a, b, r] of [[-0.25, -0.88, 0.22], [0.25, -0.88, 0.22], [0, -1.02, 0.25]]) E(hx + a * R, hy + b * R, r * R, r * R, has(P, 'curls') ? P.base : (P.patch || P.base), 0, P.line, R * 0.03);
    if (P.bow) { const bx = hx, by = hy - R * 1.12; for (const s of [-1, 1]) path(() => { g.moveTo(bx, by); g.lineTo(bx + s * R * 0.24, by - R * 0.13); g.lineTo(bx + s * R * 0.24, by + R * 0.13); g.closePath(); }, P.bow, P.line, R * 0.025); E(bx, by, R * 0.07, R * 0.07, P.bow); }
  }
}

function drawRuff(P, hx, hy, R) {
  if (!has(P, 'ruff')) return;
  const c = P.ruff || P.light;
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * 0.1 + i / 11 * Math.PI * 0.8;
    E(hx + Math.cos(a) * R * 0.85, hy + Math.sin(a) * R * 0.85, R * 0.3, R * 0.3, c, 0, P.line, R * 0.03);
  }
}

/* ---------- Cabeza ---------- */
function drawHead(id, stage, hx, hy, R, o) {
  const P = BREEDS[id];
  const hw = R * (P.headW || 1.03), hh = R * (P.headH || 0.95);
  const fo = (o.facing || 0) * R * 0.14;
  drawRuff(P, hx, hy, R);
  drawEars(P, hx, hy, R, o.mood, o.t, false);
  drawTufts(id, P, hx, hy, R, hw, hh, stage);
  E(hx, hy, hw, hh, P.base);
  drawHeadMarks(P, hx, hy, R, hw, hh, fo);
  celShade(hx, hy, hw, hh);
  E(hx, hy, hw, hh, null, 0, INK, R * 0.06);
  drawHeadExtras(P, hx, hy, R, fo);
  drawEars(P, hx, hy, R, o.mood, o.t, true);
  drawEyes(P, hx, hy, R, o.mood, o.t, stage, fo, o.sadness);
  drawMuzzle(P, hx + fo, hy + R * 0.33, R, o.mood, o.eating, o.t, stage);
}

/* ---------- Perro completo ---------- */
const STAGE_R = [28, 28, 33, 39, 38];
const BODY = { normal: [1, 1, 1], long: [1.3, 0.82, 0.6], slim: [0.85, 1.08, 1.2], stocky: [1.2, 0.92, 0.8] };

function drawDog(id, stage, x, baseY, o) {
  const P = BREEDS[id];
  const size = stage <= 1 ? 1 + ((P.size || 1) - 1) * 0.4 : (P.size || 1);
  const R = STAGE_R[stage] * size;
  const t = o.t, f = o.facing || 0;
  const side = f === 0 ? 1 : -f;
  const [kw, kh, kl] = BODY[P.body || 'normal'];
  let bob;
  if (o.mood === 'sleep') bob = Math.sin(t * 1.6) * R * 0.03;
  else if (o.moving) bob = -Math.abs(Math.sin(t * (stage === 4 ? 6 : 9))) * R * 0.12;
  else if (o.mood === 'happy') bob = -Math.abs(Math.sin(t * 7)) * R * 0.15;
  else bob = Math.sin(t * 2.4) * R * 0.025;

  const bw = R * [0.8, 0.8, 0.9, 1.02, 1.02][stage] * kw, bh = R * [0.72, 0.72, 0.8, 0.92, 0.9][stage] * kh;
  const leg = R * 0.16 * kl;
  const bodyCy = baseY - leg - bh * 0.85 + bob * 0.4;
  const hx = x + f * R * 0.08, hy = bodyCy - bh * 0.62 - R * 0.62 + bob + (stage === 4 ? R * 0.06 : 0);
  const paws = P.paws || P.light;

  E(x, baseY, bw * 1.25, R * 0.14, 'rgba(0,0,0,0.13)');
  drawTail(P, x, baseY, bw, bh, bodyCy, R, side, o.mood, t);

  // patas traseras
  for (const s of [-1, 1]) cel(x + s * bw * 0.72, baseY - R * 0.2, R * 0.32, R * 0.22, P.base, R * 0.055);
  if (P.body === 'slim') for (const s of [-1, 1]) { g.fillStyle = P.base; g.fillRect(x + s * bw * 0.36 - R * 0.1, bodyCy + bh * 0.5, R * 0.2, baseY - bodyCy - bh * 0.5 - R * 0.1); }

  // cuerpo
  if (has(P, 'curls') || has(P, 'fluffbody')) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; E(x + Math.cos(a) * bw * 0.95, bodyCy + Math.sin(a) * bh * 0.92, R * 0.24, R * 0.22, P.base, 0, P.line, R * 0.035); }
  E(x, bodyCy, bw, bh, P.base);
  clipEllipse(x, bodyCy, bw, bh, () => {
    if (has(P, 'yorkbody')) E(x, bodyCy - bh * 0.2, bw * 1.1, bh * 0.9, P.dark);
    if (has(P, 'saddle')) E(x, bodyCy - bh * 0.95, bw * 1.15, bh * 0.75, P.dark);
    if (has(P, 'stbernard')) { E(x - bw * 0.7, bodyCy - bh * 0.4, bw * 0.5, bh * 0.6, P.patch); E(x + bw * 0.75, bodyCy - bh * 0.3, bw * 0.45, bh * 0.55, P.patch); }
    if (has(P, 'chest') || has(P, 'husky') || has(P, 'urajiro')) E(x + f * R * 0.06, bodyCy + bh * 0.15, bw * 0.5, bh * 0.75, '#ffffff');
    else if (has(P, 'tanpoints')) E(x + f * R * 0.06, bodyCy - bh * 0.35, bw * 0.35, bh * 0.3, P.tan);
    else E(x + f * R * 0.06, bodyCy + bh * 0.25, bw * 0.55, bh * 0.6, P.light);
    if (has(P, 'spots')) for (const [a, b, r] of SPOTS_BODY) E(x + a * bw, bodyCy + b * bh, r * R * 1.1, r * R, P.spot);
  });
  celShade(x, bodyCy, bw, bh);
  if (!(has(P, 'curls') || has(P, 'fluffbody'))) E(x, bodyCy, bw, bh, null, 0, INK, R * 0.06);

  // patas delanteras
  const step = o.moving ? Math.sin(t * (stage === 4 ? 6 : 9)) * R * 0.06 : 0;
  const lift = o.mood === 'happy' && !o.moving ? Math.max(0, Math.sin(t * 10)) * R * 0.12 : 0;
  for (const s of [-1, 1]) {
    const px = x + s * bw * 0.36 + f * R * 0.06;
    const py = baseY - R * 0.1 - (s === 1 ? lift : 0) - (o.moving ? Math.max(0, s * step) : 0);
    if (kl < 1) { g.fillStyle = P.base; g.fillRect(px - R * 0.12, bodyCy + bh * 0.4, R * 0.24, py - bodyCy - bh * 0.4); }
    cel(px, py, R * 0.2, R * 0.14, paws, R * 0.05);
    line(px - R * 0.05, py + R * 0.02, px - R * 0.05, py + R * 0.11, 'rgba(80,50,40,0.4)', R * 0.025);
    line(px + R * 0.05, py + R * 0.02, px + R * 0.05, py + R * 0.11, 'rgba(80,50,40,0.4)', R * 0.025);
  }

  drawHead(id, stage, hx, hy, R, o);

  // collar y accesorios
  if (stage >= 2) {
    const cy = hy + R * 0.85;
    path(() => g.ellipse(hx, cy - R * 0.2, R * 0.6, R * 0.28, 0, 0.12 * Math.PI, 0.88 * Math.PI), null, P.collar, R * 0.11);
    if (P.barrel && stage >= 3) {
      g.fillStyle = '#a0703f'; g.fillRect(hx - R * 0.2, cy + R * 0.05, R * 0.4, R * 0.24);
      line(hx - R * 0.2, cy + R * 0.11, hx + R * 0.2, cy + R * 0.11, '#5a3a22', R * 0.03); line(hx - R * 0.2, cy + R * 0.23, hx + R * 0.2, cy + R * 0.23, '#5a3a22', R * 0.03);
    } else if (stage >= 3) E(hx, cy + R * 0.13, R * 0.09, R * 0.11, radial(hx, cy + R * 0.13, R * 0.1, '#fff3b0', '#e0a800'), 0, '#9a7300', R * 0.025);
  }
  if (stage === 4) {
    const cx = x - side * bw * 1.15;
    const cane = () => { g.moveTo(cx, baseY); g.lineTo(cx, bodyCy - bh * 0.35); g.arc(cx + side * R * 0.12, bodyCy - bh * 0.35, R * 0.12, Math.PI, 0, side === -1); };
    path(cane, null, '#5a3a22', R * 0.11); path(cane, null, '#a0703f', R * 0.06);
  }
  if (o.mood === 'sick') {
    E(hx + R * 0.9, hy - R * 0.8, R * 0.08, R * 0.12, '#7cc6fb');
    clipEllipse(hx, hy, R * (P.headW || 1.03), R * (P.headH || 0.95), () => { g.fillStyle = 'rgba(120,200,120,0.2)'; g.fillRect(hx - 2 * R, hy - 2 * R, 4 * R, 4 * R); });
  }
  return { mouthX: hx + f * R * 0.14 + (f || 1) * R * 0.45, mouthY: hy + R * 0.45, headX: hx, headY: hy, R };
}

/* ---------- Cesta (cachorro dormido) ---------- */
function drawBasket(id, x, baseY, prog, t, wob) {
  const shake = wob > 0 ? Math.sin(t * 50) * 3 * wob / 0.3 : 0;
  g.save(); g.translate(x + shake, baseY);
  E(0, 0, 66, 10, 'rgba(0,0,0,0.13)');
  E(0, -34, 60, 14, '#a8743f');
  g.save(); g.translate(0, Math.sin(t * 1.6) * 1.2);
  drawHead(id, 1, -6, -46, 26, { t, mood: prog > 0.85 && Math.sin(t * 3) > 0.6 ? 'normal' : 'sleep', facing: 0 });
  g.restore();
  path(() => { g.moveTo(-58, -34); g.quadraticCurveTo(-20, -48, 10, -36); g.quadraticCurveTo(40, -46, 58, -34); g.lineTo(54, -22); g.lineTo(-54, -22); g.closePath(); }, linear(0, -48, 0, -22, [[0, '#8ecae6'], [1, '#4c9fd0']]));
  for (let i = -3; i <= 3; i++) E(i * 14, -30, 3, 3, 'rgba(255,255,255,0.6)');
  path(() => { g.moveTo(-62, -30); g.quadraticCurveTo(-58, 0, -40, 0); g.lineTo(40, 0); g.quadraticCurveTo(58, 0, 62, -30); g.closePath(); }, linear(0, -30, 0, 0, [[0, '#d9a066'], [1, '#a8743f']]), '#7a5028', 2.5);
  for (let i = -5; i <= 5; i++) line(i * 11, -28, i * 10, -2, 'rgba(122,80,40,0.45)', 1.5);
  for (const y of [-20, -10]) path(() => { g.moveTo(-58, y); g.quadraticCurveTo(0, y + 4, 58, y); }, null, 'rgba(122,80,40,0.45)', 1.5);
  E(0, -30, 63, 5, null, 0, '#c58b52', 5);
  g.restore();
}

/* ---------- Comida ---------- */
function drawFood(kind, x, y, s) {
  if (s <= 0.02) return;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (kind === 'main') {
    for (const [a, b] of [[-5, -4], [0, -6], [5, -4], [-2, -2], [3, -2]]) E(a, b, 3, 2.4, '#a0612b', 0, '#6b3e18', 0.8);
    path(() => { g.moveTo(-12, -3); g.lineTo(12, -3); g.lineTo(9, 7); g.lineTo(-9, 7); g.closePath(); }, linear(0, -3, 0, 7, [[0, '#ff6b6b'], [1, '#c92a2a']]), '#8f1d1d', 1.2);
  } else if (kind === 'treat') {
    for (const [a, b] of [[-10, -4], [-10, 4], [10, -4], [10, 4]]) E(a, b, 4.5, 4.5, '#fff6e0', 0, '#c9b48a', 1.2);
    g.fillStyle = '#fff6e0'; g.fillRect(-10, -3, 20, 6);
  } else {
    path(() => { g.moveTo(-10, 6); g.lineTo(10, 6); g.lineTo(10, -4); g.lineTo(-10, 2); g.closePath(); }, '#fff2d9', '#c58b52', 1.2);
    path(() => { g.moveTo(-10, 2); g.lineTo(10, -4); g.lineTo(10, -7); g.lineTo(-10, -1); g.closePath(); }, '#ff8fab');
    E(6, -10, 2.8, 2.8, '#e63946');
  }
  g.restore();
}
