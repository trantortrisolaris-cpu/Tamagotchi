'use strict';
/* =========================================================
   Pupkin — catálogo de razas y dibujo vectorial de perros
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

for (const k in BREEDS) BREEDS[k].label = tx(BREEDS[k].label);
const STAGE_WORDS = ['cachorro', 'cachorro', 'joven', 'adulto', 'abuelito'].map(w => tx(w));
function breedStageName(id, stage) {
  const P = ensureBreed(id);
  if (P.hyb) return stage <= 1 ? tx('Cachorro híbrido') + (stage === 0 ? ' ' + tx('(dormido)') : '') : tx('Híbrido {stage}', { stage: STAGE_WORDS[stage] });
  if (P.mix) return stage <= 1 ? tx('Cachorro mestizo') + (stage === 0 ? ' ' + tx('(dormido)') : '') : tx('Mestizo {stage}', { stage: STAGE_WORDS[stage] });
  if (stage <= 1) return tx('Cachorro de {breed}', { breed: P.label }) + (stage === 0 ? ' ' + tx('(dormido)') : '');
  return tx('{breed} {stage}', { breed: P.label, stage: STAGE_WORDS[stage] });
}

/* ---------- Mestizos (cachorros de dos razas) ----------
   id = 'mix~FORMA~COLOR': la silueta (orejas, hocico, cola, cuerpo) sale de una raza
   y el pelaje (colores y manchas) de la otra. */
const PURE_IDS = Object.keys(BREEDS);
const SHAPE_KEYS = ['ears', 'earSize', 'earWide', 'muzzle', 'tail', 'tailFluffy', 'body', 'size', 'headW', 'headH', 'eyeScale', 'underbite', 'barrel'];
const COLOR_KEYS = ['base', 'dark', 'light', 'hi', 'inner', 'earColor', 'snout', 'tailColor', 'tailTip', 'iris', 'mask', 'patch', 'spot', 'tan', 'paws', 'ruff', 'earSpots', 'bow', 'collar', 'blazeColor'];
const SHAPE_MARKS = ['ruff', 'topknot', 'curls', 'beard', 'eyebrows', 'wrinkles', 'fluffbody'];
function ensureBreed(id) {
  if (BREEDS[id]) return BREEDS[id];
  const hy = parseHybrid(id);
  if (hy) return (BREEDS[id] = buildHybrid(hy.parts, hy.seed));
  const m = /^mix~(\w+)~(\w+)$/.exec(id || '');
  if (!m || !BREEDS[m[1]] || !BREEDS[m[2]]) return null;
  const A = BREEDS[m[1]], B = BREEDS[m[2]];
  const P = { label: tx('Mestizo ({a} × {b})', { a: A.label, b: B.label }), mix: [m[1], m[2]], line: INK, smooth: A.smooth };
  for (const k of SHAPE_KEYS) if (A[k] !== undefined) P[k] = A[k];
  for (const k of COLOR_KEYS) if (B[k] !== undefined) P[k] = B[k];
  P.marks = (B.marks || []).filter(x => !SHAPE_MARKS.includes(x)).concat((A.marks || []).filter(x => SHAPE_MARKS.includes(x)));
  if (P.marks.includes('topknot') && !P.patch) P.patch = P.base;
  BREEDS[id] = P;
  return P;
}
const isPure = id => PURE_IDS.includes(id);

/* ---------- Híbridos (cruces con % de cada raza) ----------
   id = 'hyb~labrador60-husky40~SEMILLA': los porcentajes dicen cuánto tiene de cada raza
   (hasta HYB_MAX, si los padres ya eran cruces) y la semilla decide qué rasgos hereda de
   cada una, así el mismo id se dibuja igual en todos los móviles. */
const HYB_MAX = 4;
function parseHybrid(id) {
  if (typeof id !== 'string' || id.length > 90 || !id.startsWith('hyb~')) return null;
  const [, list, seed] = id.split('~');
  if (!list || !/^\d{1,9}$/.test(seed || '')) return null;
  const parts = list.split('-').map(s => { const m = /^([a-z]+)(\d{1,2})$/.exec(s); return m && isPure(m[1]) && +m[2] > 0 ? [m[1], +m[2]] : null; });
  if (parts.length < 2 || parts.length > HYB_MAX || parts.includes(null)) return null;
  if (new Set(parts.map(p => p[0])).size !== parts.length || parts.reduce((a, p) => a + p[1], 0) !== 100) return null;
  return { parts, seed: +seed };
}
// razas puras de las que viene un perro: [[raza, %], …]
function breedParts(id) {
  const hy = parseHybrid(id);
  if (hy) return hy.parts;
  const P = ensureBreed(id);
  return P && P.mix && P.mix[0] !== P.mix[1] ? [[P.mix[0], 50], [P.mix[1], 50]] : [[P && P.mix ? P.mix[0] : id, 100]];
}
function blendColors(list) { // [[#rrggbb, peso], …]
  const c = [1, 3, 5].map(i => Math.round(list.reduce((a, [h, w]) => a + parseInt(h.slice(i, i + 2), 16) * w, 0) / list.reduce((a, [, w]) => a + w, 0)));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}
function buildHybrid(parts, seed) {
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const all = parts.map(([id, w]) => [BREEDS[id], w / 100]);
  // cada rasgo se hereda de una raza, con más probabilidad cuanto mayor es su %
  const pick = () => { let r = rnd(); for (const [B, w] of all) if ((r -= w) < 0) return B; return all[0][0]; };
  const P = { label: tx('Híbrido: {mix}', { mix: parts.map(([id, w]) => `${w}% ${BREEDS[id].label}`).join(' · ') }), hyb: parts, line: INK };
  const take = (B, keys) => { for (const k of keys) if (B[k] !== undefined) P[k] = B[k]; };
  take(pick(), ['ears', 'earSize', 'earWide', 'inner']);
  take(pick(), ['muzzle', 'underbite']);
  take(pick(), ['tail', 'tailFluffy', 'tailTip']);
  take(pick(), ['body']);
  take(pick(), ['iris']);
  P.smooth = pick().smooth;
  // el tamaño y los colores se mezclan en proporción
  for (const [k, def] of [['size', 1], ['headW', 1.03], ['headH', 0.95], ['eyeScale', 1]]) P[k] = all.reduce((a, [B, w]) => a + (B[k] || def) * w, 0);
  for (const [k, def] of [['base', 'base'], ['dark', 'dark'], ['light', 'light'], ['earColor', 'base'], ['snout', 'light'], ['tailColor', 'base']]) P[k] = blendColors(all.map(([B, w]) => [B[k] || B[def], w]));
  // las manchas salen de una raza, y a veces se suma alguna de las otras
  const C = pick();
  take(C, ['hi', 'mask', 'patch', 'spot', 'earSpots', 'tan', 'paws', 'blazeColor', 'ruff', 'bow', 'collar']);
  const marks = new Set((C.marks || []).filter(m => !SHAPE_MARKS.includes(m)));
  for (const [B, w] of all) for (const m of B.marks || []) {
    if (!(SHAPE_MARKS.includes(m) || ['chest', 'blaze', 'saddle', 'spots'].includes(m)) || rnd() >= w) continue;
    marks.add(m);
    if (m === 'spots' && !P.spot) P.spot = B.spot;
  }
  P.marks = [...marks];
  if (P.marks.includes('topknot') && !P.patch) P.patch = P.base;
  return P;
}
// Cachorro de los padres a y b: x % del padre y 100-x % de la madre, con x al azar.
// A veces sale idéntico a uno de los dos.
const TWIN_CHANCE = 0.12;
function hybridOf(a, b) {
  if (a === b) return a;
  const r = Math.random();
  if (r < TWIN_CHANCE) return a;
  if (r < TWIN_CHANCE * 2) return b;
  const x = 10 + Math.floor(Math.random() * 81), sum = {};
  for (const [id, w] of breedParts(a)) sum[id] = (sum[id] || 0) + w * x / 100;
  for (const [id, w] of breedParts(b)) sum[id] = (sum[id] || 0) + w * (100 - x) / 100;
  const top = Object.entries(sum).sort((p, q) => q[1] - p[1]).slice(0, HYB_MAX);
  const total = top.reduce((t, p) => t + p[1], 0);
  const parts = top.map(([id, w]) => [id, Math.round(w / total * 100)]).filter(p => p[1] > 0);
  parts[0][1] += 100 - parts.reduce((t, p) => t + p[1], 0); // que sumen 100
  if (parts.length < 2) return parts[0][0];
  return `hyb~${parts.map(p => p.join('')).join('-')}~${Math.floor(Math.random() * 1e9)}`;
}
// lo más parecido que entienden las versiones anteriores de la app (para las quedadas)
function legacyBreed(id) {
  const hy = parseHybrid(id);
  if (!hy) return id;
  return hy.parts[0][1] >= 85 ? hy.parts[0][0] : `mix~${hy.parts[0][0]}~${hy.parts[1][0]}`;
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
// fill: color/gradiente; sin indicar (undefined) usa el fillStyle actual; null = sin relleno
function path(fn, fill, stroke, lw = 2) {
  g.beginPath(); fn();
  if (fill === undefined) g.fill();
  else if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}
function line(x0, y0, x1, y1, c, lw) { path(() => { g.moveTo(x0, y0); g.lineTo(x1, y1); }, null, c, lw); }
function clipEllipse(x, y, rx, ry, fn) { g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.clip(); fn(); g.restore(); }
const has = (P, m) => !!(P.marks && P.marks.includes(m));

/* ---------- Estilo «oscuro adorable»: tinta gruesa casi negra, colores planos ---------- */
const INK = '#160e14';
const SMOOTH = ['frances', 'bulldog', 'carlino', 'dalmata', 'boxer', 'doberman', 'galgo', 'rottweiler'];
for (const [id, P] of Object.entries(BREEDS)) { P.line = INK; P.smooth = SMOOTH.includes(id); }
function rgbOf(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function shadeColor(hex, k) { const [r, gg, b] = rgbOf(hex); return `rgb(${Math.round(r * k)},${Math.round(gg * k)},${Math.round(b * k)})`; }
function isDark(hex) { const [r, gg, b] = rgbOf(hex); return 0.3 * r + 0.59 * gg + 0.11 * b < 90; }
// sombra de borde nítido abajo-derecha + brillo arriba-izquierda, recortado a la elipse
function celShade(x, y, rx, ry, rot = 0, k = 0.22) {
  g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.clip();
  E(x + rx * 0.42, y + ry * 0.52, rx * 1.05, ry * 0.9, `rgba(50,16,46,${k})`, rot);
  E(x - rx * 0.38, y - ry * 0.48, rx * 0.32, ry * 0.17, 'rgba(255,250,235,0.38)', rot - 0.6);
  g.restore();
}
function cel(x, y, rx, ry, base, lw, rot = 0) {
  E(x, y, rx, ry, base, rot);
  celShade(x, y, rx, ry, rot);
  if (lw) E(x, y, rx, ry, null, rot, INK, lw);
}
/* ---------- Formas orgánicas (curvas suaves por puntos de control) ---------- */
// Catmull-Rom → Bézier. Cada punto [x, y, tensión]; tensión 0 = pico, 1 = curva suave.
function crPath(pts, closed = true) {
  const n = pts.length;
  const at = i => pts[closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i))];
  g.moveTo(pts[0][0], pts[0][1]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const t1 = (p1[2] == null ? 1 : p1[2]) / 6, t2 = (p2[2] == null ? 1 : p2[2]) / 6;
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * t1, p1[1] + (p2[1] - p0[1]) * t1,
                    p2[0] - (p3[0] - p1[0]) * t2, p2[1] - (p3[1] - p1[1]) * t2, p2[0], p2[1]);
  }
  if (closed) g.closePath();
}
// medio contorno derecho (de arriba en el eje a abajo en el eje) → contorno cerrado simétrico
function mirrorClose(right, cx) {
  return right.concat(right.slice(1, -1).reverse().map(([x, y, k]) => [2 * cx - x, y, k]));
}
function rotPts(pts, cx, cy, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return pts.map(([x, y, k]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c, k]);
}
// añade mechones/ondas hacia fuera en los tramos [from, to)
function furrify(pts, amp, tension, from = 0, to = pts.length) {
  const n = pts.length;
  let cx = 0, cy = 0; for (const p of pts) { cx += p[0]; cy += p[1]; } cx /= n; cy /= n;
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    out.push(a);
    if (i >= from && i < to) {
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      let nx = -(b[1] - a[1]), ny = b[0] - a[0];
      const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
      if ((mx - cx) * nx + (my - cy) * ny < 0) { nx = -nx; ny = -ny; }
      out.push([mx + nx * amp, my + ny * amp, tension]);
    }
  }
  return out;
}
// relleno + marcas recortadas + sombra de celuloide que sigue la silueta + luz de borde + tinta
function shape(pts, fill, R, lw, inner, shade = 1) {
  const ox = R * 0.09 * shade, oy = R * 0.075 * shade;
  g.beginPath(); crPath(pts); g.fillStyle = fill; g.fill();
  g.save(); g.beginPath(); crPath(pts); g.clip();
  if (inner) inner();
  if (shade) {
    g.beginPath(); g.rect(-1e4, -1e4, 2e4, 2e4);
    g.translate(-ox, -oy); crPath(pts); g.translate(ox, oy);
    g.fillStyle = 'rgba(50,16,46,0.27)'; g.fill('evenodd');
    g.translate(ox * 0.6, oy * 0.6); g.beginPath(); crPath(pts); g.translate(-ox * 0.6, -oy * 0.6);
    g.strokeStyle = 'rgba(255,246,230,0.16)'; g.lineWidth = R * 0.05; g.stroke();
  }
  g.restore();
  if (lw) { g.beginPath(); crPath(pts); g.strokeStyle = INK; g.lineWidth = lw * 1.45; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}
function blobPts(x, y, rx, ry, seed, n = 7) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + seed, k = 0.8 + 0.2 * Math.sin(seed * 7.3 + i * 2.1);
    pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]);
  }
  return pts;
}
function blob(x, y, rx, ry, seed, fill) { g.beginPath(); crPath(blobPts(x, y, rx, ry, seed)); g.fillStyle = fill; g.fill(); }
// trazo que se afina a lo largo de una curva fn(t) con anchura wfn(t)
function taperAlong(fn, n, wfn) {
  const L = [], Rr = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, [x, y] = fn(t);
    const [x2, y2] = fn(Math.min(1, t + 0.02)), [x0, y0] = fn(Math.max(0, t - 0.02));
    let nx = -(y2 - y0), ny = x2 - x0; const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
    const w = wfn(t) / 2;
    L.push([x + nx * w, y + ny * w]); Rr.push([x - nx * w, y - ny * w]);
  }
  return L.concat(Rr.reverse());
}
const quadFn = (p0, p1, p2) => t => { const u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; };

const SPOTS_HEAD = [[-0.55, -0.45, 0.1], [0.5, -0.6, 0.08], [0.7, 0.05, 0.07], [-0.75, 0.2, 0.06], [0.05, -0.75, 0.07], [-0.2, 0.62, 0.05]];
const SPOTS_BODY = [[-0.6, -0.3, 0.1], [0.55, -0.1, 0.09], [-0.2, 0.4, 0.07], [0.35, 0.55, 0.08], [0.8, 0.4, 0.06], [-0.75, 0.35, 0.07], [0.1, -0.55, 0.06]];

/* ---------- Orejas ---------- */
const BACK_EARS = ['erect', 'bat', 'fold', 'rose'];
function drawEars(P, hx, hy, R, hw, hh, mood, t, front) {
  if (front === BACK_EARS.includes(P.ears)) return;
  const sad = mood === 'sad' || mood === 'sick';
  const ec = P.earColor || P.base, inner = P.inner || '#f4b6b6';
  const lw = R * 0.05, sz = P.earSize || 1, wd = P.earWide || 1;
  const flap = mood === 'happy' ? Math.sin(t * 14) * 0.14 : Math.sin(t * 1.7) * 0.02;
  for (const s of [-1, 1]) {
    const X = (kx) => hx + s * hw * kx, Y = (ky) => hy + hh * ky;
    let pts, innerPts = null;
    switch (P.ears) {
      case 'erect': case 'bat': {
        const bat = P.ears === 'bat';
        const b1 = [X(0.48 + 0.42 * wd), Y(-0.38)], b2 = [X(0.18), Y(-0.86)];
        const tipX = X(0.78 + 0.1 * sz), tipY = Y(-0.95 - 0.55 * sz);
        pts = [
          b2, [X(0.32), Y(-1.0 - 0.3 * sz)],
          bat ? [tipX - s * R * 0.12, tipY + R * 0.02] : [tipX, tipY, 0.15],
          bat ? [tipX + s * R * 0.1, tipY + R * 0.1] : [X(0.97 + 0.12 * wd), Y(-0.75 - 0.2 * sz)],
          b1, [X(0.5), Y(-0.6)],
        ];
        innerPts = [[X(0.3), Y(-0.85)], [X(0.4), Y(-0.95 - 0.25 * sz)], bat ? [tipX, tipY + R * 0.14] : [tipX - s * R * 0.04, tipY + R * 0.12, 0.2], [X(0.75 + 0.15 * wd), Y(-0.6)], [X(0.52), Y(-0.62)]];
        if (sad) { pts = rotPts(pts, b1[0], b1[1], s * 0.5); innerPts = rotPts(innerPts, b1[0], b1[1], s * 0.5); }
        break;
      }
      case 'fold':
        pts = [[X(0.2), Y(-0.86)], [X(0.5), Y(-1.12 - 0.1 * sz), 0.3], [X(0.85), Y(-1.0), 0.6], [X(sad ? 1.05 : 0.95), Y(sad ? -0.35 : -0.55), 0.2], [X(0.9), Y(-0.5)], [X(0.55), Y(-0.62)]];
        break;
      case 'rose':
        pts = [[X(0.5), Y(-0.82)], [X(0.85), Y(-0.95), 0.6], [X(1.08), Y(-0.72), 0.3], [X(0.95), Y(-0.55)], [X(0.65), Y(-0.6)]];
        if (sad) pts = rotPts(pts, X(0.6), Y(-0.7), s * 0.35);
        break;
      default: { // caídas: floppy, long, fluffy, curly
        const len = { floppy: 0.42, long: 0.85, fluffy: 0.82, curly: 0.72 }[P.ears] * sz;
        const A = [X(0.42), Y(-0.85)];
        pts = [A, [X(0.92), Y(-0.82)], [X(1.2), Y(-0.15)], [X(1.18), Y(len - 0.12)], [X(1.0), Y(len + 0.08)], [X(0.8), Y(len - 0.05)], [X(0.76), Y(-0.25)]];
        if (P.ears === 'fluffy') pts = furrify(pts, R * 0.07, 0.15, 1, 6);
        if (P.ears === 'curly') pts = furrify(furrify(pts, R * 0.06, 1, 1, 6), R * 0.03, 1, 2, 12);
        const rot = s * (flap + (sad ? 0.12 : 0) + (P.ears === 'floppy' ? 0.08 : 0));
        pts = rotPts(pts, A[0], A[1], rot);
      }
    }
    shape(pts, ec, R, lw, P.earSpots ? () => { blob(X(1.0), Y(0.0), R * 0.09, R * 0.08, 1, P.spot); blob(X(0.95), Y(0.35), R * 0.07, R * 0.07, 2, P.spot); } : null);
    if (innerPts) { g.beginPath(); crPath(innerPts); g.fillStyle = inner; g.fill(); }
  }
}

/* ---------- Colas ---------- */
function drawTail(P, x, baseY, bw, bh, bodyCy, R, side, mood, t) {
  const tc = P.tailColor || P.base;
  const happy = mood === 'happy';
  const wag = Math.sin(t * (happy ? 22 : 5)) * (happy ? 0.55 : 0.18);
  const x0 = x + side * bw * 0.7, y0 = bodyCy + bh * 0.35;
  switch (P.tail) {
    case 'wag': case 'otter': case 'plume': case 'whip': {
      const len = R * (P.tail === 'whip' ? 1.05 : 0.9);
      const ang = -Math.PI / 2 + side * ((P.tail === 'whip' ? 1.0 : 0.55) + wag);
      const p2 = [x0 + side * R * 0.35 + Math.cos(ang) * len, y0 + Math.sin(ang) * len];
      const p1 = [x0 + side * R * 0.55, y0 - R * 0.05];
      const w0 = R * { wag: 0.22, otter: 0.3, plume: 0.3, whip: 0.12 }[P.tail];
      let pts = taperAlong(quadFn([x0, y0], p1, p2), 12, P.tail === 'plume'
        ? (u => R * 0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.12)), 0.7) + R * 0.02)
        : (u => w0 * (1 - u) + R * 0.04));
      if (P.tail === 'plume') pts = furrify(pts, R * 0.06, 0.1, 2, 11).concat([]);
      shape(pts, tc, R, R * 0.05, P.tailTip ? () => { const [tx, ty] = p2; blob(tx, ty, R * 0.22, R * 0.22, 3, P.tailTip); } : null, 0.6);
      break;
    }
    case 'curl': {
      const cx = x + side * bw * 0.78, cy = bodyCy - bh * 0.4;
      const fn = u => { const a = (side === 1 ? Math.PI * 0.75 : Math.PI * 0.25) - side * u * Math.PI * 1.55; const r = R * (0.32 - 0.12 * u); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
      let pts = taperAlong(fn, 14, u => R * (P.tailFluffy ? 0.36 : 0.22) * (1 - 0.6 * u));
      if (P.tailFluffy) pts = furrify(pts, R * 0.06, 0.1, 0, 14);
      shape(pts, tc, R, R * 0.05, null, 0.6);
      break;
    }
    case 'stub': {
      const wig = Math.sin(t * (happy ? 25 : 4)) * R * 0.04;
      const sx = x + side * bw * 0.92, sy = bodyCy + bh * 0.05;
      shape([[sx - side * R * 0.08, sy + R * 0.08], [sx - side * R * 0.05, sy - R * 0.1], [sx + side * R * 0.12 + wig, sy - R * 0.14], [sx + side * R * 0.16 + wig, sy - R * 0.02]], tc, R, R * 0.045, null, 0.5);
      break;
    }
    case 'pompom': {
      const p2 = [x0 + side * R * 0.3, y0 - R * 0.65 - (happy ? Math.abs(wag) * R * 0.2 : 0)];
      shape(taperAlong(quadFn([x0, y0], [x0 + side * R * 0.3, y0 - R * 0.2], p2), 8, u => R * 0.12 * (1 - u * 0.5)), tc, R, R * 0.04, null, 0.4);
      shape(furrify(furrify(blobPts(p2[0], p2[1], R * 0.22, R * 0.22, 0, 6), R * 0.06, 1), R * 0.03, 1), tc, R, R * 0.04);
      break;
    }
  }
}

/* ---------- Ojos: grandes, negros y brillantes ---------- */
function drawEyes(P, hx, hy, R, mood, t, stage, fo, sadness) {
  const big = (stage <= 1 ? 1.18 : 1) * (P.eyeScale || 1);
  const ew = R * 0.135 * big, eh = R * 0.175 * big;
  const blink = mood === 'normal' && (t % 4.2) < 0.13;
  const faceDark = isDark(P.base) && !has(P, 'blaze');
  const ink = faceDark || has(P, 'mask') ? '#000000' : INK;
  const lidC = faceDark ? (P.tan || '#e8d8c0') : ink;
  for (const s of [-1, 1]) {
    const ex = hx + fo + s * R * 0.36, ey = hy + R * 0.02;
    const outer = ex + s * ew * 1.05;
    if (stage === 4) path(() => { g.moveTo(ex + s * ew * 1.2, ey - eh * 1.45); g.quadraticCurveTo(ex, ey - eh * 1.9, ex - s * ew * 1.1, ey - eh * 1.35); }, null, '#f4f1ea', R * 0.1);
    else if (mood === 'sad' || mood === 'sick') path(() => { g.moveTo(ex + s * ew * 1.1, ey - eh * 1.25); g.quadraticCurveTo(ex, ey - eh * 1.6, ex - s * ew * 0.9, ey - eh * 1.75); }, null, lidC, R * 0.05);
    if (mood === 'sleep' || blink) {
      path(() => g.ellipse(ex, ey, ew, eh * 0.5, 0, 0.1 * Math.PI, 0.9 * Math.PI), null, lidC, R * 0.065);
    } else if (mood === 'happy') {
      path(() => g.ellipse(ex, ey + eh * 0.4, ew * 1.05, eh * 0.8, 0, 1.08 * Math.PI, 1.92 * Math.PI), null, lidC, R * 0.075);
    } else {
      E(ex, ey, ew, eh, ink);
      if (P.iris) { g.save(); g.beginPath(); g.ellipse(ex, ey, ew, eh, 0, 0, TAU); g.clip(); E(ex, ey + eh * 0.55, ew * 0.85, eh * 0.55, P.iris); g.restore(); }
      if (mood === 'sick') { g.save(); g.beginPath(); g.ellipse(ex, ey, ew * 1.1, eh * 1.1, 0, 0, TAU); g.clip(); g.fillStyle = P.base; g.fillRect(ex - ew * 1.3, ey - eh * 1.3, ew * 2.6, eh * 1.25); g.restore(); line(ex - ew, ey - eh * 0.05, ex + ew, ey - eh * 0.05, lidC, R * 0.05); }
      // brillos: uno grande y otro pequeño
      E(ex - ew * 0.32, ey - eh * (mood === 'sick' ? -0.2 : 0.38), ew * 0.4, ew * 0.4, '#ffffff');
      E(ex + ew * 0.35, ey + eh * 0.4, ew * 0.17, ew * 0.17, 'rgba(255,255,255,0.85)');
      if (faceDark) E(ex, ey, ew, eh, null, 0, lidC, R * 0.03);
      if (mood === 'sad' && sadness) E(outer - s * ew * 0.4, ey + eh * 1.3 + ((t * 30) % 8), ew * 0.24, ew * 0.34, '#9fd6ff', 0, INK, R * 0.02);
    }
    if (stage === 4) E(ex, ey, R * 0.22, R * 0.22, 'rgba(255,255,255,0.12)', 0, INK, R * 0.04);
  }
  if (stage === 4) line(hx + fo - R * 0.14, hy, hx + fo + R * 0.14, hy, INK, R * 0.04);
  for (const s of [-1, 1]) E(hx + fo + s * R * 0.62, hy + R * 0.3, R * 0.13, R * 0.075, 'rgba(232,80,110,0.32)');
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
  shape(mirrorClose([[mx, sy - R * sry], [mx + R * srx * 0.72, sy - R * sry * 0.78], [mx + R * srx, sy + R * sry * 0.1], [mx + R * srx * 0.7, sy + R * sry * 0.85], [mx, sy + R * sry]], mx), snoutC, R * 0.5, 0);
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

/* ---------- Marcas de la cabeza (se dibujan recortadas a la silueta) ---------- */
function drawHeadMarks(P, hx, hy, R, hw, hh, fo) {
  const B = (x, y, rx, ry, seed, c) => blob(x, y, rx, ry, seed, c);
  if (has(P, 'gsdface')) {
    B(hx, hy - R * 0.8, R * 0.7, R * 0.45, 0.5, 'rgba(43,33,28,0.6)');
    for (const s of [-1, 1]) B(hx + fo + s * R * 0.38, hy + R * 0.02, R * 0.26, R * 0.27, s + 2, 'rgba(43,33,28,0.4)');
  }
  if (has(P, 'husky')) {
    g.beginPath(); crPath(mirrorClose([[hx + fo, hy - R * 0.45], [hx + fo + R * 0.1, hy - R * 0.05], [hx + fo + R * 0.5, hy - R * 0.12], [hx + fo + R * 0.72, hy + R * 0.25], [hx + fo + R * 0.6, hy + R * 0.75], [hx + fo, hy + R * 1.0]], hx + fo)); g.fillStyle = '#ffffff'; g.fill();
    for (const s of [-1, 1]) B(hx + fo + s * R * 0.37, hy - R * 0.32, R * 0.1, R * 0.06, s, '#ffffff');
  }
  if (has(P, 'urajiro')) {
    for (const s of [-1, 1]) B(hx + fo + s * R * 0.48, hy + R * 0.52, R * 0.42, R * 0.3, s + 1, P.light);
    for (const s of [-1, 1]) B(hx + fo + s * R * 0.37, hy - R * 0.3, R * 0.08, R * 0.05, s, P.light);
  }
  if (has(P, 'blaze')) {
    g.beginPath(); crPath(mirrorClose([[hx + fo, hy - R * 1.05], [hx + fo + R * 0.07, hy - R * 0.7, 0.6], [hx + fo + R * 0.09, hy - R * 0.2], [hx + fo + R * 0.3, hy + R * 0.35], [hx + fo + R * 0.35, hy + R * 0.9], [hx + fo, hy + R * 1.0]], hx + fo)); g.fillStyle = P.blazeColor || '#ffffff'; g.fill();
  }
  if (has(P, 'mask')) {
    B(hx + fo, hy + R * 0.35, R * 0.45, R * 0.34, 0.3, P.mask);
    for (const s of [-1, 1]) B(hx + fo + s * R * 0.37, hy + R * 0.02, R * 0.24, R * 0.26, s * 2, P.mask);
  }
  if (has(P, 'stbernard')) {
    for (const s of [-1, 1]) B(hx + s * R * 0.58, hy - R * 0.25, R * 0.5, R * 0.58, s * 3, P.patch);
    for (const s of [-1, 1]) B(hx + fo + s * R * 0.37, hy + R * 0.03, R * 0.21, R * 0.23, s, P.mask);
  }
  if (has(P, 'patch')) B(hx + fo - R * 0.42, hy - R * 0.08, R * 0.36, R * 0.42, 1.7, P.patch);
  if (has(P, 'shihface')) for (const s of [-1, 1]) B(hx + s * R * 0.55, hy - R * 0.12, R * 0.4, R * 0.48, s * 4, P.patch);
  if (has(P, 'spots')) SPOTS_HEAD.forEach(([a, b, r], i) => B(hx + a * R, hy + b * R, r * R, r * R * 0.9, i, P.spot));
  if (has(P, 'tanpoints')) {
    for (const s of [-1, 1]) B(hx + fo + s * R * 0.36, hy - R * 0.28, R * 0.09, R * 0.065, s, P.tan);
    for (const s of [-1, 1]) B(hx + fo + s * R * 0.34, hy + R * 0.5, R * 0.26, R * 0.22, s + 3, P.tan);
  }
  if (has(P, 'wrinkles')) for (let i = 0; i < 3; i++) path(() => g.arc(hx + fo, hy - R * 0.3 + i * R * 0.1, R * (0.22 - i * 0.04), 1.2 * Math.PI, 1.8 * Math.PI), null, 'rgba(60,40,30,0.3)', R * 0.03);
}
function drawHeadExtras(P, hx, hy, R, fo) {
  if (has(P, 'beard')) {
    const pts = furrify([[hx + fo - R * 0.4, hy + R * 0.28], [hx + fo + R * 0.4, hy + R * 0.28], [hx + fo + R * 0.38, hy + R * 0.75], [hx + fo + R * 0.12, hy + R * 1.02], [hx + fo - R * 0.12, hy + R * 1.02], [hx + fo - R * 0.38, hy + R * 0.75]], R * 0.06, 0.1, 1, 6);
    shape(pts, P.light, R, R * 0.035, null, 0.6);
  }
  if (has(P, 'eyebrows')) for (const s of [-1, 1]) shape([[hx + fo + s * R * 0.14, hy - R * 0.16], [hx + fo + s * R * 0.4, hy - R * 0.34], [hx + fo + s * R * 0.66, hy - R * 0.26, 0], [hx + fo + s * R * 0.4, hy - R * 0.24]], P.light, R, R * 0.025, null, 0);
  if (has(P, 'topknot')) {
    const c = has(P, 'curls') ? P.base : (P.patch || P.base);
    let pts = [[hx - R * 0.45, hy - R * 0.7], [hx - R * 0.42, hy - R * 1.05], [hx, hy - R * 1.28], [hx + R * 0.42, hy - R * 1.05], [hx + R * 0.45, hy - R * 0.7], [hx, hy - R * 0.62]];
    pts = has(P, 'curls') ? furrify(furrify(pts, R * 0.07, 1, 0, 4), R * 0.03, 1, 0, 8) : furrify(pts, R * 0.07, 0.1, 0, 4);
    shape(pts, c, R, R * 0.04, null, 0.6);
    if (P.bow) {
      const bx = hx, by = hy - R * 1.15;
      for (const s of [-1, 1]) shape([[bx, by], [bx + s * R * 0.12, by - R * 0.15], [bx + s * R * 0.28, by - R * 0.12, 0.6], [bx + s * R * 0.26, by + R * 0.12, 0.6], [bx + s * R * 0.12, by + R * 0.13]], P.bow, R, R * 0.025, null, 0.4);
      E(bx, by, R * 0.06, R * 0.07, P.bow, 0, INK, R * 0.025);
    }
  }
}
// gorguera de pelo detrás de la cabeza (sin círculos: contorno con mechones)
function drawRuff(P, hx, hy, R, hw, hh) {
  if (!has(P, 'ruff')) return;
  const outer = [], innerArc = [];
  for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.15 + 0.7 * i / 8); outer.push([hx + Math.cos(a) * hw * 1.08, hy + Math.sin(a) * hh * 1.16]); }
  for (let i = 8; i >= 0; i--) { const a = Math.PI * (0.15 + 0.7 * i / 8); innerArc.push([hx + Math.cos(a) * hw * 0.6, hy + Math.sin(a) * hh * 0.6]); }
  const pts = furrify(outer.concat(innerArc), R * 0.09, 0.05, 0, 8);
  shape(pts, P.ruff || P.light, R, R * 0.045, null, 0.7);
}

/* ---------- Cabeza ---------- */
function headPts(id, P, hx, hy, hw, hh) {
  const r = [[hx, hy - hh], [hx + hw * 0.62, hy - hh * 0.9], [hx + hw * 0.96, hy - hh * 0.32], [hx + hw * 1.02, hy + hh * 0.18]];
  if (!P.smooth) r.push([hx + hw * 1.17, hy + hh * 0.4, 0.05], [hx + hw * 0.96, hy + hh * 0.47, 0.6], [hx + hw * 1.08, hy + hh * 0.66, 0.05], [hx + hw * 0.8, hy + hh * 0.72, 0.7]);
  else r.push([hx + hw * 0.9, hy + hh * 0.66]);
  r.push([hx + hw * 0.45, hy + hh * 0.96], [hx, hy + hh * 1.0]);
  return mirrorClose(r, hx);
}
function drawHead(id, stage, hx, hy, R, o) {
  const P = ensureBreed(id);
  const hw = R * (P.headW || 1.03), hh = R * (P.headH || 0.95);
  const fo = (o.facing || 0) * R * 0.14;
  drawRuff(P, hx, hy, R, hw, hh);
  drawEars(P, hx, hy, R, hw, hh, o.mood, o.t, false);
  if (stage <= 2 && !has(P, 'topknot')) // remolino de cachorro
    shape(taperAlong(quadFn([hx - R * 0.12, hy - hh * 0.8], [hx - R * 0.08, hy - hh * 1.22], [hx + R * 0.2, hy - hh * 1.22]), 8, u => R * 0.22 * (1 - u) + R * 0.02), P.base, R, R * 0.05, null, 0);
  shape(headPts(id, P, hx, hy, hw, hh), P.base, R, R * 0.06, () => drawHeadMarks(P, hx, hy, R, hw, hh, fo));
  drawHeadExtras(P, hx, hy, R, fo);
  drawEars(P, hx, hy, R, hw, hh, o.mood, o.t, true);
  drawEyes(P, hx, hy, R, o.mood, o.t, stage, fo, o.sadness);
  drawMuzzle(P, hx + fo, hy + R * 0.33, R, o.mood, o.eating, o.t, stage);
  if (o.mood === 'sick') {
    g.save(); g.beginPath(); crPath(headPts(id, P, hx, hy, hw, hh)); g.clip();
    g.fillStyle = 'rgba(120,200,120,0.2)'; g.fillRect(hx - 2 * R, hy - 2 * R, 4 * R, 4 * R); g.restore();
  }
}

/* ---------- Perro completo ---------- */
// Al crecer aumenta algo de tamaño, sin llenar la escena: el adulto es ~1/4 más alto que el cachorro.
const STAGE_R = [28, 28, 30, 32, 31.5];
const STAGE_BW = [0.8, 0.8, 0.86, 0.94, 0.94], STAGE_BH = [0.72, 0.72, 0.78, 0.86, 0.85];
// radio de la cabeza (unidad de medida del dibujo); la raza influye menos en los cachorros
function dogR(id, stage) {
  return STAGE_R[stage] * (1 + ((ensureBreed(id).size || 1) - 1) * (stage <= 1 ? 0.4 : 0.75));
}
const BODY = { normal: [1, 1, 1], long: [1.3, 0.82, 0.6], slim: [0.85, 1.08, 1.2], stocky: [1.2, 0.92, 0.8] };

function bodyPts(x, bodyCy, bw, bh, baseY, R) {
  return mirrorClose([
    [x, bodyCy - bh * 0.98], [x + bw * 0.42, bodyCy - bh * 0.88], [x + bw * 0.74, bodyCy - bh * 0.35],
    [x + bw * 1.02, bodyCy + bh * 0.35], [x + bw * 0.94, baseY - R * 0.12], [x + bw * 0.45, baseY - R * 0.02], [x, baseY - R * 0.02],
  ], x);
}

function drawLeg(P, lx, top, bot, R, paws) {
  const w = R * 0.15;
  const pts = [[lx - w, top], [lx + w, top], [lx + w * 0.95, bot - R * 0.2], [lx + w * 1.4, bot - R * 0.07], [lx + w * 1.05, bot, 0.6], [lx - w * 1.05, bot, 0.6], [lx - w * 1.4, bot - R * 0.07], [lx - w * 0.95, bot - R * 0.2]];
  // relleno (sin contorno arriba, para que la pata salga del pecho)
  g.beginPath(); crPath(pts); g.fillStyle = P.base; g.fill();
  g.save(); g.beginPath(); crPath(pts); g.clip();
  if (paws !== P.base) { g.fillStyle = paws; g.fillRect(lx - R, bot - R * 0.24, 2 * R, R); }
  g.fillStyle = 'rgba(50,16,46,0.24)'; g.fillRect(lx + w * 0.35, top, R, bot - top);
  g.restore();
  g.beginPath(); crPath(pts.slice(1).concat([pts[0]]), false); g.strokeStyle = INK; g.lineWidth = R * 0.072; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke();
  for (const d of [-0.3, 0.3]) line(lx + w * d * 1.4, bot - R * 0.01, lx + w * d * 1.4, bot - R * 0.09, 'rgba(43,26,16,0.55)', R * 0.025);
}

function drawDog(id, stage, x, baseY, o) {
  const P = ensureBreed(id);
  const R = dogR(id, stage);
  const t = o.t, f = o.facing || 0;
  const side = f === 0 ? 1 : -f;
  const [kw, kh, kl] = BODY[P.body || 'normal'];
  let bob;
  if (o.mood === 'sleep') bob = Math.sin(t * 1.6) * R * 0.03;
  else if (o.moving) bob = -Math.abs(Math.sin(t * (stage === 4 ? 6 : 9))) * R * 0.12;
  else if (o.mood === 'happy') bob = -Math.abs(Math.sin(t * 7)) * R * 0.15;
  else bob = Math.sin(t * 2.4) * R * 0.025;

  const lying = !!o.lying, sit = lying ? 0 : (o.sit || 0);
  const bw = R * STAGE_BW[stage] * kw * (lying ? 1.12 : 1 + 0.1 * sit), bh = R * STAGE_BH[stage] * kh * (lying ? 0.62 : 1 - 0.14 * sit);
  const leg = lying ? 0 : R * 0.16 * kl * (1 - 0.9 * sit);
  const bodyCy = baseY - leg - bh * 0.85 + bob * 0.4;
  const hx = x + f * R * 0.08, hy = lying ? baseY - R * 0.78 + bob : bodyCy - bh * 0.62 - R * 0.62 + bob + (stage === 4 ? R * 0.06 : 0);
  const paws = P.paws || P.base;

  if (!o.noShadow) E(x, baseY, bw * 1.25, R * 0.13, 'rgba(40,20,10,0.16)');
  const cape = o.gear && o.gear.coat && o.gear.coat.kind === 'cape' ? o.gear.coat : null;
  if (cape) { // capa por detrás del cuerpo, ondeando
    const wv = Math.sin(t * (o.moving ? 9 : 2.5)) * R * 0.12, ty = bodyCy - bh * 0.9;
    shape([[x - bw * 0.6, ty], [x + bw * 0.6, ty], [x + bw * 1.25 + wv, baseY - R * 0.15, 0.5], [x + bw * 0.4 + wv * 0.5, baseY - R * 0.02], [x - bw * 0.4 - wv * 0.5, baseY - R * 0.02], [x - bw * 1.25 - wv, baseY - R * 0.15, 0.5]], cape.color, R, R * 0.06, () => {
      E(x, baseY, bw * 0.9, R * 0.35, cape.color2);
      if (cape.stars) for (const [a, b] of [[-0.8, 0.5], [0.7, 0.35], [-0.3, 0.75], [0.9, 0.8], [0.15, 0.55]]) path(() => starPath6(x + a * bw, bodyCy + b * bh, R * 0.06), null, '#f2c14e', R * 0.025);
    }, 0.6);
  }
  const wings = o.gear && o.gear.coat && o.gear.coat.kind === 'wings' ? o.gear.coat : null;
  if (wings) { // alas por detrás del cuerpo, aletean al moverse
    const flap = Math.sin(t * (o.moving ? 10 : 2.2)) * R * (o.moving ? 0.16 : 0.06), wy = bodyCy - bh * 0.45;
    for (const s of [-1, 1]) for (let i = 2; i >= 0; i--) shape([[x + s * bw * 0.5, wy], [x + s * (bw + R * (0.55 - i * 0.12)), wy - R * (0.62 - i * 0.3) - flap], [x + s * (bw + R * (0.85 - i * 0.16)), wy - R * (0.42 - i * 0.34) - flap, 0.6], [x + s * (bw + R * 0.3), wy + R * (0.05 + i * 0.16)]], i ? wings.color2 : wings.color, R, R * 0.045, null, 0.5);
  }
  drawTail(P, x, baseY, bw, bh, bodyCy, R, side, o.mood, t);

  // patas traseras (asoman bajo los cuartos traseros)
  for (const s of [-1, 1]) {
    const px = x + s * bw * 0.72;
    shape([[px - s * R * 0.1, baseY - R * 0.16], [px + s * R * 0.25, baseY - R * 0.16], [px + s * R * 0.4, baseY - R * 0.05, 0.6], [px + s * R * 0.3, baseY], [px - s * R * 0.15, baseY]], paws, R, R * 0.05, null, 0.5);
  }

  // cuerpo
  let bpts = bodyPts(x, bodyCy, bw, bh, baseY, R);
  if (has(P, 'curls')) bpts = furrify(bpts, R * 0.07, 1, 1, 11);
  else if (has(P, 'fluffbody')) bpts = furrify(bpts, R * 0.1, 0.05, 1, 11);
  shape(bpts, P.base, R, R * 0.06, () => {
    if (has(P, 'yorkbody')) blob(x, bodyCy - bh * 0.3, bw * 1.1, bh * 0.85, 0.4, P.dark);
    if (has(P, 'saddle')) blob(x, bodyCy - bh * 1.0, bw * 1.2, bh * 0.75, 1.2, P.dark);
    if (has(P, 'stbernard')) { blob(x - bw * 0.75, bodyCy - bh * 0.3, bw * 0.5, bh * 0.6, 2, P.patch); blob(x + bw * 0.8, bodyCy - bh * 0.2, bw * 0.45, bh * 0.55, 3, P.patch); }
    const bibC = has(P, 'chest') || has(P, 'husky') || has(P, 'urajiro') ? '#ffffff' : has(P, 'tanpoints') ? P.tan : P.light;
    const bibH = has(P, 'tanpoints') ? 0.3 : 1;
    g.beginPath();
    crPath(mirrorClose([[x + f * R * 0.06, bodyCy - bh * 0.92], [x + f * R * 0.06 + bw * 0.3, bodyCy - bh * 0.6], [x + f * R * 0.06 + bw * 0.42, bodyCy - bh * (0.6 - 1.2 * bibH)], [x + f * R * 0.06 + bw * 0.22, bodyCy + bh * (bibH * 1.1 - 0.15)], [x + f * R * 0.06, bodyCy + bh * (bibH * 1.2 - 0.1)]], x + f * R * 0.06));
    g.fillStyle = bibC; g.fill();
    if (has(P, 'spots')) SPOTS_BODY.forEach(([a, b, r], i) => blob(x + a * bw, bodyCy + b * bh, r * R * 1.1, r * R, i + 5, P.spot));
  });

  const gear = o.gear || {};
  if (gear.coat && !cape && !wings) drawCoat(gear.coat, x, bodyCy, bw, bh, bpts, R);

  // patas delanteras (tumbado: solo asoman las manos)
  if (lying) for (const s of [-1, 1]) shape(blobPts(x + s * R * 0.42, baseY - R * 0.08, R * 0.2, R * 0.12, s + 1, 6), P.paws || (has(P, 'chest') ? '#ffffff' : P.base), R, R * 0.05, null, 0.4);
  const step = o.moving ? Math.sin(t * (stage === 4 ? 6 : 9)) * R * 0.06 : 0;
  const lift = o.paw ? o.paw * R * 0.45 : o.mood === 'happy' && !o.moving ? Math.max(0, Math.sin(t * 10)) * R * 0.12 : 0;
  if (!lying) for (const s of [-1, 1]) {
    const lx = x + s * bw * 0.34 + f * R * 0.05;
    const bot = baseY - R * 0.01 - (s === 1 ? lift : 0) - (o.moving ? Math.max(0, s * step) : 0);
    drawLeg(P, lx, bodyCy - bh * 0.1, bot, R, P.paws || (has(P, 'chest') ? '#ffffff' : P.base));
  }

  drawHead(id, stage, hx, hy, R, o);

  // collar y accesorios
  const cy = hy + R * 0.85;
  if (gear.head && gear.head.kind === 'bandana') drawBandana(gear.head, hx, cy, R);
  const collar = gear.collar || (stage >= 2 ? { color: P.collar, kind: 'plain' } : null);
  if (collar) drawCollar(collar, P, hx, cy, R, stage);
  if (cape) { E(hx - R * 0.42, cy - R * 0.12, R * 0.1, R * 0.1, '#e3b450', 0, INK, R * 0.035); E(hx + R * 0.42, cy - R * 0.12, R * 0.1, R * 0.1, '#e3b450', 0, INK, R * 0.035); }
  if (gear.head && gear.head.kind !== 'bandana') drawHeadGear(gear.head, hx, hy, R, P, f * R * 0.14);
  if (stage === 4 && !lying) {
    const cx = x - side * bw * 1.15;
    const cane = () => { g.moveTo(cx, baseY); g.lineTo(cx, bodyCy - bh * 0.35); g.arc(cx + side * R * 0.12, bodyCy - bh * 0.35, R * 0.12, Math.PI, 0, side === -1); };
    path(cane, null, INK, R * 0.12); path(cane, null, '#a0703f', R * 0.065);
  }
  if (o.mood === 'sick') E(hx + R * 0.9, hy - R * 0.8, R * 0.08, R * 0.12, '#8fd0ff', 0, '#4a90c2', R * 0.015);
  return { mouthX: hx + f * R * 0.14 + (f || 1) * R * 0.45, mouthY: hy + R * 0.45, headX: hx, headY: hy, R };
}

/* ---------- Accesorios de la tienda ---------- */
function drawCollar(c, P, hx, cy, R, stage) {
  const arc = () => g.ellipse(hx, cy - R * 0.2, R * 0.6, R * 0.28, 0, 0.12 * Math.PI, 0.88 * Math.PI);
  path(arc, null, INK, R * 0.16);
  path(arc, null, c.color, R * 0.11);
  path(() => g.ellipse(hx, cy - R * 0.23, R * 0.6, R * 0.28, 0, 0.2 * Math.PI, 0.8 * Math.PI), null, 'rgba(255,255,255,0.35)', R * 0.025);
  if (c.kind === 'bowtie') {
    const by = cy - R * 0.02;
    for (const s of [-1, 1]) shape([[hx, by], [hx + s * R * 0.3, by - R * 0.17], [hx + s * R * 0.34, by + R * 0.02, 0.5], [hx + s * R * 0.3, by + R * 0.19]], c.color, R, R * 0.04, () => line(hx + s * R * 0.08, by, hx + s * R * 0.26, by - R * 0.06, 'rgba(255,255,255,0.3)', R * 0.03), 0.5);
    E(hx, by, R * 0.08, R * 0.1, shadeColor(c.color, 0.8), 0, INK, R * 0.035);
    return;
  }
  if (c.kind === 'flowers') for (let i = 0; i < 5; i++) {
    const a = (0.22 + i * 0.56 / 4) * Math.PI, fx = hx + Math.cos(a) * R * 0.6, fy = cy - R * 0.2 + Math.sin(a) * R * 0.28;
    const col = ['#f2c14e', '#e0446a', '#efe3cc', '#5b8fd8', '#e0446a'][i];
    for (let k = 0; k < 5; k++) E(fx + Math.cos(k * TAU / 5) * R * 0.06, fy + Math.sin(k * TAU / 5) * R * 0.06, R * 0.055, R * 0.055, col, 0, INK, R * 0.012);
    E(fx, fy, R * 0.035, R * 0.035, '#f2c14e');
  }
  if (c.kind === 'gems') for (let i = 0; i < 5; i++) {
    const a = (0.2 + i * 0.6 / 4) * Math.PI, x = hx + Math.cos(a) * R * 0.6, y = cy - R * 0.2 + Math.sin(a) * R * 0.28, s = R * (i === 2 ? 0.13 : 0.085);
    path(() => { g.moveTo(x - s, y - s * 0.4); g.lineTo(x - s * 0.5, y - s); g.lineTo(x + s * 0.5, y - s); g.lineTo(x + s, y - s * 0.4); g.lineTo(x, y + s); g.closePath(); }, '#bfefff', INK, R * 0.025);
    line(x - s * 0.5, y - s * 0.4, x, y + s * 0.6, 'rgba(255,255,255,0.9)', R * 0.02);
  }
  if (c.kind === 'medal') {
    const y = cy + R * 0.22;
    for (const s of [-1, 1]) line(hx + s * R * 0.2, cy - R * 0.02, hx, y, '#c0283e', R * 0.08);
    E(hx, y, R * 0.17, R * 0.17, radial(hx, y, R * 0.17, '#fff3b0', '#e0a91c'), 0, INK, R * 0.035);
    path(() => starPath6(hx, y, R * 0.09), null, '#8a5a10', R * 0.03);
    return;
  }
  if (c.kind === 'studs') for (let i = 0; i < 7; i++) {
    const a = (0.18 + i * 0.64 / 6) * Math.PI;
    E(hx + Math.cos(a) * R * 0.6, cy - R * 0.2 + Math.sin(a) * R * 0.28, R * 0.045, R * 0.045, '#e8ecf2', 0, INK, R * 0.015);
  }
  if (c.kind === 'bell') {
    const by = cy + R * 0.12;
    E(hx, by, R * 0.13, R * 0.13, radial(hx, by, R * 0.13, '#fff3b0', '#e0a91c'), 0, INK, R * 0.03);
    line(hx - R * 0.1, by, hx + R * 0.1, by, 'rgba(90,60,10,0.7)', R * 0.02);
    E(hx, by + R * 0.06, R * 0.025, R * 0.025, INK);
  } else if (c.kind === 'tag' || (c.kind === 'plain' && stage >= 3)) {
    if (P.barrel && stage >= 3 && c.kind === 'plain') {
      shape([[hx - R * 0.22, cy + R * 0.04], [hx + R * 0.22, cy + R * 0.04], [hx + R * 0.24, cy + R * 0.17], [hx + R * 0.22, cy + R * 0.3], [hx - R * 0.22, cy + R * 0.3], [hx - R * 0.24, cy + R * 0.17]], '#a0703f', R, R * 0.035, () => {
        line(hx - R * 0.3, cy + R * 0.1, hx + R * 0.3, cy + R * 0.1, '#5a3a22', R * 0.03); line(hx - R * 0.3, cy + R * 0.24, hx + R * 0.3, cy + R * 0.24, '#5a3a22', R * 0.03);
      }, 0.5);
    } else if (c.kind === 'tag') {
      path(() => heartTag(hx, cy + R * 0.16, R * 0.15), '#f2c94c', INK, R * 0.03);
    } else E(hx, cy + R * 0.13, R * 0.09, R * 0.11, '#f2c94c', 0, INK, R * 0.03);
  }
}
function heartTag(x, y, s) {
  g.moveTo(x, y + s * 0.8);
  g.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35);
  g.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.8);
}
function drawCoat(c, x, bodyCy, bw, bh, bpts, R) {
  const top = bodyCy - bh * 1.3, hem = bodyCy + bh * 0.3;
  const coat = () => {
    g.moveTo(x - bw * 1.4, top); g.lineTo(x + bw * 1.4, top); g.lineTo(x + bw * 1.4, hem - bh * 0.12);
    g.quadraticCurveTo(x, hem + bh * 0.38, x - bw * 1.4, hem - bh * 0.12); g.closePath();
  };
  g.save(); g.beginPath(); crPath(bpts); g.clip();
  path(coat, c.color);
  g.save(); g.beginPath(); coat(); g.clip();
  if (c.kind === 'plaid') {
    for (let i = -6; i <= 6; i++) {
      g.fillStyle = 'rgba(30,10,10,0.28)'; g.fillRect(x + i * R * 0.28 - R * 0.05, top, R * 0.1, bh * 3);
      g.fillRect(x - bw * 1.5, top + (i + 6) * R * 0.28, bw * 3, R * 0.1);
      line(x + i * R * 0.28 + R * 0.12, top, x + i * R * 0.28 + R * 0.12, hem + bh, 'rgba(255,215,90,0.65)', R * 0.025);
      line(x - bw * 1.5, top + (i + 6) * R * 0.28 + R * 0.12, x + bw * 1.5, top + (i + 6) * R * 0.28 + R * 0.12, 'rgba(255,215,90,0.65)', R * 0.025);
    }
  } else if (c.kind === 'rain') {
    E(x - bw * 0.45, bodyCy - bh * 0.6, bw * 0.18, bh * 0.45, 'rgba(255,255,255,0.45)', 0.5);
    for (const yy of [-0.5, -0.1]) E(x, bodyCy + bh * yy, R * 0.06, R * 0.06, '#3a2a10', 0, null);
    path(() => { g.moveTo(x, top); g.lineTo(x, hem + bh); }, null, 'rgba(90,60,0,0.35)', R * 0.03);
  } else if (c.kind === 'xmas') {
    const by = bodyCy - bh * 0.25;
    g.fillStyle = '#fdf6ea'; g.fillRect(x - bw * 1.5, by - R * 0.12, bw * 3, R * 0.24);
    for (let i = -5; i <= 5; i++) path(() => starPath6(x + i * R * 0.3, by, R * 0.07), null, '#c0392b', R * 0.03);
    g.fillStyle = '#fdf6ea'; g.fillRect(x - bw * 1.5, hem - bh * 0.05, bw * 3, R * 0.5);
    for (let i = -6; i <= 6; i++) E(x + i * R * 0.22, hem + bh * 0.02, R * 0.05, R * 0.05, '#c0392b');
  } else if (c.kind === 'stripes') {
    g.fillStyle = c.color2;
    for (let i = 0; i < 9; i++) g.fillRect(x - bw * 1.5, top + R * 0.12 + i * R * 0.24, bw * 3, R * 0.12);
  } else if (c.kind === 'tux') {
    path(() => { g.moveTo(x - bw * 0.42, top); g.lineTo(x + bw * 0.42, top); g.lineTo(x, bodyCy + bh * 0.25); g.closePath(); }, '#fbf6ea', INK, R * 0.035);
    for (const s of [-1, 1]) path(() => { g.moveTo(x + s * bw * 0.42, top); g.lineTo(x + s * bw * 0.72, bodyCy - bh * 0.5); g.lineTo(x, bodyCy + bh * 0.28); g.closePath(); }, '#3a3244', INK, R * 0.03);
    for (const yy of [-0.35, -0.1]) E(x, bodyCy + bh * yy, R * 0.035, R * 0.035, INK);
  } else if (c.kind === 'armor') {
    for (let i = 0; i < 4; i++) path(() => { const yy = bodyCy - bh * 0.45 + i * bh * 0.27; g.moveTo(x - bw * 1.5, yy); g.quadraticCurveTo(x, yy + bh * 0.16, x + bw * 1.5, yy); }, null, INK, R * 0.03);
    line(x, top, x, hem + bh, 'rgba(255,255,255,0.65)', R * 0.05);
    E(x - bw * 0.45, bodyCy - bh * 0.5, bw * 0.14, bh * 0.4, 'rgba(255,255,255,0.6)', 0.4);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) E(x + s * bw * 0.7, bodyCy - bh * 0.3 + i * bh * 0.27, R * 0.035, R * 0.035, '#e3b450', 0, INK, R * 0.015);
  } else if (c.kind === 'puffer') {
    for (let i = 0; i < 6; i++) path(() => { const yy = top + bh * 0.35 + i * bh * 0.32; g.moveTo(x - bw * 1.5, yy); g.quadraticCurveTo(x, yy + bh * 0.12, x + bw * 1.5, yy); }, null, 'rgba(0,0,0,0.22)', R * 0.035);
    E(x - bw * 0.4, bodyCy - bh * 0.5, bw * 0.2, bh * 0.3, 'rgba(255,255,255,0.3)', 0.4);
  }
  g.fillStyle = 'rgba(60,30,10,0.18)'; g.fillRect(x + bw * 0.45, top, bw, bh * 3);
  g.restore();
  path(() => { g.moveTo(x + bw * 1.4, hem - bh * 0.12); g.quadraticCurveTo(x, hem + bh * 0.38, x - bw * 1.4, hem - bh * 0.12); }, null, INK, R * 0.045);
  g.restore();
}
function starPath6(x, y, r) {
  for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; g.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
}
function drawBandana(c, hx, cy, R) {
  const y = cy - R * 0.12;
  shape([[hx - R * 0.62, y - R * 0.06, 0.4], [hx + R * 0.62, y - R * 0.06, 0.4], [hx + R * 0.2, y + R * 0.3], [hx, y + R * 0.55, 0], [hx - R * 0.2, y + R * 0.3]], c.color, R, R * 0.04, () => {
    for (const [a, b] of [[-0.3, 0.05], [0.25, 0.08], [0, 0.28], [-0.12, 0.15], [0.12, 0.3]]) E(hx + a * R, y + b * R, R * 0.035, R * 0.035, 'rgba(255,255,255,0.85)');
  }, 0.5);
}
function drawHeadGear(c, hx, hy, R, P, fo) {
  const hh = R * (P.headH || 0.95), hw = R * (P.headW || 1.03);
  if (c.kind === 'santa') {
    const by = hy - hh * 0.72;
    shape([[hx - hw * 0.62, by], [hx - hw * 0.3, by - R * 0.5], [hx + R * 0.2, by - R * 0.85], [hx + R * 0.75, by - R * 0.55, 0.3], [hx + R * 0.5, by - R * 0.45], [hx + hw * 0.62, by]], '#d62828', R, R * 0.05, null, 0.8);
    E(hx + R * 0.82, by - R * 0.5, R * 0.14, R * 0.14, '#fffaf0', 0, INK, R * 0.035);
    shape(furrify([[hx - hw * 0.72, by - R * 0.06], [hx + hw * 0.72, by - R * 0.06], [hx + hw * 0.74, by + R * 0.14], [hx - hw * 0.74, by + R * 0.14]], R * 0.04, 1), '#fffaf0', R, R * 0.04, null, 0.5);
  } else if (c.kind === 'beanie') {
    const by = hy - hh * 0.68;
    shape([[hx - hw * 0.66, by], [hx - hw * 0.55, by - R * 0.42], [hx, by - R * 0.6], [hx + hw * 0.55, by - R * 0.42], [hx + hw * 0.66, by]], c.color, R, R * 0.05, () => {
      for (let i = -4; i <= 4; i++) line(hx + i * R * 0.13, by - R * 0.55, hx + i * R * 0.15, by, 'rgba(0,0,0,0.15)', R * 0.03);
    }, 0.8);
    shape([[hx - hw * 0.7, by - R * 0.06], [hx + hw * 0.7, by - R * 0.06], [hx + hw * 0.72, by + R * 0.12], [hx - hw * 0.72, by + R * 0.12]], shadeColor(c.color, 0.78), R, R * 0.04, () => {
      for (let i = -6; i <= 6; i++) line(hx + i * R * 0.11, by - R * 0.06, hx + i * R * 0.11, by + R * 0.12, 'rgba(0,0,0,0.18)', R * 0.025);
    }, 0);
    shape(furrify(blobPts(hx, by - R * 0.66, R * 0.15, R * 0.14, 1, 6), R * 0.04, 1), '#fffaf0', R, R * 0.035, null, 0.5);
  } else if (c.kind === 'sunglasses') {
    const ey = hy;
    for (const s of [-1, 1]) path(() => { const ex = hx + fo + s * R * 0.36; g.moveTo(ex - R * 0.2, ey - R * 0.12); g.lineTo(ex + R * 0.2, ey - R * 0.12); g.quadraticCurveTo(ex + R * 0.22, ey + R * 0.2, ex, ey + R * 0.16); g.quadraticCurveTo(ex - R * 0.22, ey + R * 0.2, ex - R * 0.2, ey - R * 0.12); }, '#1d1a24', INK, R * 0.04);
    for (const s of [-1, 1]) line(hx + fo + s * R * 0.36 - R * 0.12, hy - R * 0.06, hx + fo + s * R * 0.36 - R * 0.02, hy - R * 0.06, 'rgba(255,255,255,0.6)', R * 0.035);
    line(hx + fo - R * 0.16, hy - R * 0.1, hx + fo + R * 0.16, hy - R * 0.1, INK, R * 0.05);
  } else if (c.kind === 'heartglasses') {
    for (const s of [-1, 1]) { const ex = hx + fo + s * R * 0.36; path(() => heartTag(ex, hy + R * 0.02, R * 0.17), c.color, INK, R * 0.045); line(ex - R * 0.1, hy - R * 0.06, ex - R * 0.03, hy - R * 0.08, 'rgba(255,255,255,0.7)', R * 0.035); }
    line(hx + fo - R * 0.16, hy - R * 0.06, hx + fo + R * 0.16, hy - R * 0.06, INK, R * 0.05);
  } else if (c.kind === 'bow') {
    const bx = hx + hw * 0.5, by = hy - hh * 0.78;
    for (const s of [-1, 1]) shape([[bx, by], [bx + s * R * 0.18, by - R * 0.22], [bx + s * R * 0.4, by - R * 0.16, 0.6], [bx + s * R * 0.38, by + R * 0.16, 0.6], [bx + s * R * 0.18, by + R * 0.18]], c.color, R, R * 0.045, null, 0.5);
    E(bx, by, R * 0.09, R * 0.1, shadeColor(c.color, 0.8), 0, INK, R * 0.04);
  } else if (c.kind === 'party') {
    const by = hy - hh * 0.72, tip = [hx + R * 0.12, by - R * 1.0];
    const cone = [[hx - R * 0.36, by + R * 0.02, 0.4], tip.concat([0]), [hx + R * 0.36, by + R * 0.02, 0.4], [hx, by + R * 0.1]];
    shape(cone, c.color, R, R * 0.05, () => { g.fillStyle = c.color2; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(hx + R * 0.03 * i, by - R * 0.2 - i * R * 0.24, R * 0.5, R * 0.06, -0.12, 0, TAU); g.fill(); } }, 0.6);
    shape(furrify(blobPts(tip[0], tip[1], R * 0.12, R * 0.12, 2, 6), R * 0.04, 1), '#efe3cc', R, R * 0.035, null, 0.4);
  } else if (c.kind === 'tophat') {
    const by = hy - hh * 0.74;
    E(hx, by, R * 0.62, R * 0.14, c.color, 0, INK, R * 0.05);
    shape([[hx - R * 0.34, by], [hx - R * 0.36, by - R * 0.7, 0.2], [hx + R * 0.36, by - R * 0.7, 0.2], [hx + R * 0.34, by]], c.color, R, R * 0.05, () => { g.fillStyle = c.color2; g.fillRect(hx - R, by - R * 0.24, 2 * R, R * 0.16); }, 0.8);
    E(hx, by - R * 0.7, R * 0.36, R * 0.08, shadeColor(c.color, 1.6), 0, INK, R * 0.04);
  } else if (c.kind === 'witch') {
    const by = hy - hh * 0.7;
    E(hx, by, R * 0.95, R * 0.2, c.color, 0, INK, R * 0.05);
    shape([[hx - R * 0.42, by - R * 0.02], [hx - R * 0.2, by - R * 0.7], [hx + R * 0.05, by - R * 1.05], [hx + R * 0.48, by - R * 1.2, 0], [hx + R * 0.22, by - R * 0.85], [hx + R * 0.42, by - R * 0.02]], c.color, R, R * 0.05, () => { g.fillStyle = c.color2; g.fillRect(hx - R, by - R * 0.2, 2 * R, R * 0.16); }, 0.8);
    path(() => g.rect(hx - R * 0.08, by - R * 0.21, R * 0.16, R * 0.17), null, '#e3b450', R * 0.04);
  } else if (c.kind === 'crown') {
    const by = hy - hh * 0.72, w = R * 0.42, top = by - R * 0.42;
    shape([[hx - w, by], [hx - w, top, 0], [hx - w * 0.5, by - R * 0.2, 0], [hx, top - R * 0.08, 0], [hx + w * 0.5, by - R * 0.2, 0], [hx + w, top, 0], [hx + w, by]], c.color, R, R * 0.05, () => { g.fillStyle = 'rgba(120,70,0,0.3)'; g.fillRect(hx - w, by - R * 0.1, w * 2, R * 0.1); }, 0.6);
    for (const [dx, col] of [[-0.5, '#c0283e'], [0, '#5b8fd8'], [0.5, '#4f9a8e']]) E(hx + dx * w * 1.6, by - R * 0.1, R * 0.055, R * 0.055, col, 0, INK, R * 0.02);
    for (const dx of [-1, 0, 1]) E(hx + dx * w, (dx ? top : top - R * 0.08), R * 0.05, R * 0.05, '#fff6d0', 0, INK, R * 0.02);
  } else if (c.kind === 'pirate') {
    const by = hy - hh * 0.66;
    shape([[hx - R * 0.95, by - R * 0.12, 0.3], [hx - R * 0.5, by - R * 0.52], [hx, by - R * 0.72], [hx + R * 0.5, by - R * 0.52], [hx + R * 0.95, by - R * 0.12, 0.3], [hx + R * 0.4, by + R * 0.08], [hx, by + R * 0.12], [hx - R * 0.4, by + R * 0.08]], c.color, R, R * 0.05, null, 0.8);
    path(() => { g.moveTo(hx - R * 0.88, by - R * 0.12); g.quadraticCurveTo(hx, by + R * 0.16, hx + R * 0.88, by - R * 0.12); }, null, c.color2, R * 0.05);
    for (const s of [-1, 1]) line(hx - s * R * 0.17, by - R * 0.12, hx + s * R * 0.17, by - R * 0.3, '#fbf6ea', R * 0.05);
    E(hx, by - R * 0.33, R * 0.14, R * 0.13, '#fbf6ea', 0, INK, R * 0.025);
    for (const s of [-1, 1]) E(hx + s * R * 0.05, by - R * 0.33, R * 0.03, R * 0.035, INK);
  } else if (c.kind === 'laurel') {
    const by = hy - hh * 0.62;
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = i / 6; E(hx + s * (R * 0.1 + a * hw * 0.62), by - R * 0.24 + a * a * R * 0.3, R * 0.15, R * 0.075, i % 2 ? c.color : c.color2, s * (-0.7 + a), INK, R * 0.03); }
  } else if (c.kind === 'astro') {
    const r = Math.max(hw, hh) * 1.22;
    E(hx, hy, r, r, 'rgba(170,215,240,0.22)', 0, INK, R * 0.1); E(hx, hy, r, r, null, 0, '#e9edf3', R * 0.055);
    path(() => g.arc(hx, hy, r * 0.82, Math.PI * 1.08, Math.PI * 1.36), null, 'rgba(255,255,255,0.85)', R * 0.08);
    line(hx + r * 0.7, hy - r * 0.72, hx + r * 0.88, hy - r * 1.05, INK, R * 0.06); E(hx + r * 0.88, hy - r * 1.08, R * 0.07, R * 0.07, '#e0344e', 0, INK, R * 0.03);
  } else if (c.kind === 'horns') {
    for (const s of [-1, 1]) { const bx = hx + s * hw * 0.42, by = hy - hh * 0.8; shape([[bx - s * R * 0.12, by + R * 0.05], [bx + s * R * 0.1, by + R * 0.03], [bx + s * R * 0.2, by - R * 0.28, 0.6], [bx + s * R * 0.05, by - R * 0.45, 0]], c.color, R, R * 0.04, null, 0.6); }
  } else if (c.kind === 'halo') {
    const by = hy - hh * 1.25 + Math.sin(performance.now() / 400) * R * 0.04;
    E(hx, by, R * 0.5, R * 0.13, null, 0, 'rgba(255,225,120,0.35)', R * 0.22);
    E(hx, by, R * 0.5, R * 0.13, null, 0, INK, R * 0.13);
    E(hx, by, R * 0.5, R * 0.13, null, 0, c.color, R * 0.07);
  } else if (c.kind === 'flower') {
    const fx = hx + hw * 0.55, fy = hy - hh * 0.6;
    for (let i = 0; i < 5; i++) E(fx + Math.cos(i * TAU / 5) * R * 0.12, fy + Math.sin(i * TAU / 5) * R * 0.12, R * 0.1, R * 0.1, c.color, 0, INK, R * 0.025);
    E(fx, fy, R * 0.08, R * 0.08, '#ffd23f', 0, INK, R * 0.025);
  }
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
  } else if (kind === 'carrot') {
    path(() => { g.moveTo(-12, -2); g.quadraticCurveTo(6, -6, 12, 0); g.quadraticCurveTo(6, 6, -12, 2); g.closePath(); }, '#e8812a', INK, 1.2);
    for (const a of [-0.5, 0, 0.5]) path(() => { g.moveTo(-12, 0); g.quadraticCurveTo(-17, a * 8, -20, a * 10); }, null, '#4f8a3a', 2);
  } else if (kind === 'fish') {
    path(() => { g.moveTo(-12, 0); g.quadraticCurveTo(-2, -8, 8, 0); g.quadraticCurveTo(-2, 8, -12, 0); }, '#e98a6a', INK, 1.2);
    path(() => { g.moveTo(7, 0); g.lineTo(13, -5); g.lineTo(13, 5); g.closePath(); }, '#e98a6a', INK, 1.2);
    E(-7, -1.5, 1.2, 1.2, INK);
  } else if (kind === 'bone') {
    if (typeof drawBoneItem === 'function') drawBoneItem(0, 0, 0.9, 0.2);
  } else if (kind === 'ice') {
    path(() => { g.moveTo(-6, -2); g.lineTo(6, -2); g.lineTo(0, 12); g.closePath(); }, '#d9a35a', INK, 1.2);
    E(0, -5, 7, 6, '#f4c6d2', 0, INK, 1.2); E(-2, -7, 2, 1.4, 'rgba(255,255,255,0.7)');
  } else {
    path(() => { g.moveTo(-10, 6); g.lineTo(10, 6); g.lineTo(10, -4); g.lineTo(-10, 2); g.closePath(); }, '#fff2d9', '#c58b52', 1.2);
    path(() => { g.moveTo(-10, 2); g.lineTo(10, -4); g.lineTo(10, -7); g.lineTo(-10, -1); g.closePath(); }, '#ff8fab');
    E(6, -10, 2.8, 2.8, '#e63946');
  }
  g.restore();
}
