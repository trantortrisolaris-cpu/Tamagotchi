'use strict';
/* =========================================================
   Pupkin — escenario: hora y clima reales de Madrid,
   estaciones del año y decorado ilustrado
   ========================================================= */

const W = 320, H = 240, GROUND = 204;
const TZ = 'Europe/Madrid';
const MADRID = { lat: 40.4168, lon: -3.7038 };
const QS = new URLSearchParams(location.search); // depuración: ?hour=21&weather=snow&season=winter&temp=2

/* ---------------- Reloj de Madrid ---------------- */
const madridFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
function madrid(ts = Date.now()) {
  const p = {};
  for (const x of madridFmt.formatToParts(ts)) p[x.type] = x.value;
  const m = { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute };
  m.hf = m.h + m.mi / 60;
  m.key = `${m.y}-${m.mo}-${m.d}`;
  return m;
}
function dayOfYear(m) { return Math.round((Date.UTC(m.y, m.mo - 1, m.d) - Date.UTC(m.y, 0, 1)) / 864e5) + 1; }
// hora de la escena (con posibilidad de forzarla para pruebas)
function sceneClock() {
  const m = madrid();
  if (QS.has('hour')) { m.hf = +QS.get('hour'); m.h = Math.floor(m.hf); m.mi = Math.round((m.hf % 1) * 60); }
  if (QS.has('date')) { const [mo, d] = QS.get('date').split('-').map(Number); m.mo = mo; m.d = d; }
  return m;
}

function seasonOf(m) {
  if (QS.has('season')) return QS.get('season');
  const md = m.mo * 100 + m.d;
  if (md >= 320 && md < 621) return 'spring';
  if (md >= 621 && md < 923) return 'summer';
  if (md >= 923 && md < 1221) return 'autumn';
  return 'winter';
}
// cantidad de hojas del árbol (va cayendo en otoño y brota en primavera)
function foliageOf(m, season) {
  const doy = dayOfYear(m);
  if (season === 'autumn') return Math.max(0.3, 1 - Math.max(0, doy - 280) / 75 * 0.7);
  if (season === 'winter') return 0;
  if (season === 'spring') return Math.min(1, 0.45 + Math.max(0, (doy - 79)) / 30 * 0.55);
  return 1;
}
const isXmas = m => (m.mo === 12 && m.d >= 1) || (m.mo === 1 && m.d <= 6);

/* ---------------- Clima real (Open-Meteo, sin clave) ---------------- */
const WX_KEY = 'huellitas-wx';
const WX = { kind: 'clear', code: 0, temp: 15, wind: 6, cloud: 10, sunrise: null, sunset: null, day: '', fetched: 0, ok: false };
const WX_LABEL = {
  clear: ['☀️', 'Despejado'], partly: ['⛅', 'Algunas nubes'], cloudy: ['☁️', 'Nublado'], fog: ['🌫️', 'Niebla'],
  drizzle: ['🌦️', 'Llovizna'], rain: ['🌧️', 'Lluvia'], snow: ['🌨️', 'Nieve'], storm: ['⛈️', 'Tormenta'],
};
for (const k in WX_LABEL) WX_LABEL[k][1] = tx(WX_LABEL[k][1]);
function wxKind(code) {
  if (code <= 1) return 'clear';
  if (code === 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'partly';
}
function applyWxOverrides() {
  if (QS.has('weather')) WX.kind = QS.get('weather');
  if (QS.has('temp')) WX.temp = +QS.get('temp');
}
function loadWxCache() {
  try { const d = JSON.parse(localStorage.getItem(WX_KEY)); if (d && Date.now() - d.fetched < 6 * 3600e3) Object.assign(WX, d); } catch (e) { /* nada */ }
  applyWxOverrides();
}
async function fetchWeather() {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${MADRID.lat}&longitude=${MADRID.lon}` +
      '&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m&daily=sunrise,sunset&timezone=Europe%2FMadrid&forecast_days=1';
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const d = await r.json();
    const hrs = s => { const [hh, mm] = s.slice(11, 16).split(':').map(Number); return hh + mm / 60; };
    Object.assign(WX, {
      code: d.current.weather_code, kind: wxKind(d.current.weather_code),
      temp: d.current.temperature_2m, wind: d.current.wind_speed_10m, cloud: d.current.cloud_cover,
      sunrise: hrs(d.daily.sunrise[0]), sunset: hrs(d.daily.sunset[0]), day: d.daily.sunrise[0].slice(0, 10),
      fetched: Date.now(), ok: true,
    });
    localStorage.setItem(WX_KEY, JSON.stringify(WX));
  } catch (e) { /* sin conexión: se mantiene lo último conocido */ }
  applyWxOverrides();
  bgKey = '';
  if (typeof onWeatherUpdate === 'function') onWeatherUpdate();
}

/* ---------------- Luz del día ---------------- */
function sunTimes(m) {
  const todayIso = `${m.y}-${String(m.mo).padStart(2, '0')}-${String(m.d).padStart(2, '0')}`;
  if (WX.sunrise != null && WX.day === todayIso && !QS.has('date')) return [WX.sunrise, WX.sunset];
  const c = Math.cos(TAU * (dayOfYear(m) - 172) / 365);
  return [7.65 - 0.9 * c, 19.8 + 2.0 * c]; // aproximación para Madrid (hora local)
}
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mixRgb = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const rgbStr = (c, a = 1) => `rgba(${c.map(v => Math.round(v)).join(',')},${a})`;
const OVERCAST = { clear: 0, partly: 0.15, cloudy: 0.55, fog: 0.5, drizzle: 0.65, rain: 0.75, snow: 0.6, storm: 0.9 };

function sceneLight() {
  const m = sceneClock();
  const [sr, ss] = sunTimes(m);
  const hf = m.hf, tw = 0.8;
  let L;
  if (hf < sr - tw || hf > ss + tw) L = 0;
  else if (hf < sr + tw) L = (hf - (sr - tw)) / (2 * tw);
  else if (hf > ss - tw) L = ((ss + tw) - hf) / (2 * tw);
  else L = 1;
  const twi = Math.max(0, 1 - Math.abs(L - 0.5) * 2.2) * (L > 0 && L < 1 ? 1 : 0);
  const over = OVERCAST[WX.kind] || 0;
  let mul = mixRgb(hexRgb('#4a3c7c'), [255, 250, 245], L);
  mul = mixRgb(mul, hexRgb('#ff8466'), twi * 0.5);
  mul = mixRgb(mul, hexRgb('#a4acbd'), over * 0.45 * L);
  return { m, sr, ss, L, twi, over, mul, night: L < 0.25 };
}

/* ---------------- Cielo ---------------- */
const SKY = {
  day: [hexRgb('#7fb0ab'), hexRgb('#f2dcb2')], night: [hexRgb('#0d0717'), hexRgb('#33204a')],
  twi: [hexRgb('#5b3570'), hexRgb('#ec7656')], gray: [hexRgb('#7c7d8e'), hexRgb('#bcb6bf')], storm: [hexRgb('#3a3546'), hexRgb('#6c6576')],
};
function drawSky(lt, t) {
  const { L, twi, over } = lt;
  let top = mixRgb(SKY.night[0], SKY.day[0], L), bot = mixRgb(SKY.night[1], SKY.day[1], L);
  top = mixRgb(top, SKY.twi[0], twi * 0.6); bot = mixRgb(bot, SKY.twi[1], twi * 0.8);
  const grey = WX.kind === 'storm' ? SKY.storm : SKY.gray;
  top = mixRgb(top, mixRgb(SKY.night[0], grey[0], L), over * 0.85);
  bot = mixRgb(bot, mixRgb(SKY.night[1], grey[1], L), over * 0.85);
  g.fillStyle = linear(0, 0, 0, 170, [[0, rgbStr(top)], [1, rgbStr(bot)]]);
  g.fillRect(0, 0, W, H);

  // estrellas
  const starA = (1 - L) * (1 - over);
  if (starA > 0.05) for (let i = 0; i < 34; i++) {
    const sx = (i * 73 + 17) % W, sy = (i * 41 + 9) % 110;
    const a = starA * (0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + i)));
    E(sx, sy, 1.1, 1.1, `rgba(255,250,220,${a})`);
    if (i % 6 === 0) { line(sx - 3 * a, sy, sx + 3 * a, sy, `rgba(255,250,220,${a * 0.7})`, 0.6); line(sx, sy - 3 * a, sx, sy + 3 * a, `rgba(255,250,220,${a * 0.7})`, 0.6); }
  }
  // sol y luna recorren el cielo según la hora real
  const hf = lt.m.hf, { sr, ss } = lt;
  const vis = 1 - over * 0.9;
  if (hf > sr - 0.6 && hf < ss + 0.6) {
    const k = (hf - sr) / (ss - sr);
    const sx = 30 + k * 260, sy = 128 - Math.sin(Math.PI * Math.min(1, Math.max(0, k))) * 98;
    const halo = g.createRadialGradient(sx, sy, 4, sx, sy, 70);
    halo.addColorStop(0, `rgba(255,236,180,${0.85 * vis})`); halo.addColorStop(1, 'rgba(255,236,180,0)');
    g.fillStyle = halo; g.fillRect(0, 0, W, H);
    E(sx, sy, 17, 17, rgbStr(mixRgb([255, 241, 194], [255, 170, 110], twi), vis));
  } else {
    let k = hf >= ss ? (hf - ss) / (24 - ss + sr) : (hf + 24 - ss) / (24 - ss + sr);
    const mx = 30 + k * 260, my = 128 - Math.sin(Math.PI * k) * 96;
    const halo = g.createRadialGradient(mx, my, 3, mx, my, 50);
    halo.addColorStop(0, `rgba(255,245,210,${0.4 * vis})`); halo.addColorStop(1, 'rgba(255,245,210,0)');
    g.fillStyle = halo; g.fillRect(0, 0, W, H);
    E(mx, my, 13, 13, `rgba(255,246,216,${vis})`);
    E(mx - 4, my - 3, 2.6, 2.6, `rgba(210,195,150,${0.55 * vis})`); E(mx + 4, my + 4, 2.2, 2.2, `rgba(210,195,150,${0.55 * vis})`);
  }
  // nubes
  const nC = { clear: 1, partly: 4, cloudy: 8, fog: 5, drizzle: 7, rain: 9, snow: 8, storm: 10 }[WX.kind] || 2;
  const dark = over * 0.6 + (WX.kind === 'storm' ? 0.2 : 0);
  const speed = 3 + Math.min(30, WX.wind) * 0.4;
  for (let i = 0; i < nC; i++) {
    const span = W + 160;
    const x = ((t * speed * (0.6 + (i % 3) * 0.25) + i * 97) % span) - 80;
    const y = 18 + ((i * 37) % 70);
    cloud(x, y, 0.65 + ((i * 13) % 7) / 10, dark, L);
  }
}
function cloud(x, y, s, dark, L) {
  const top = mixRgb(mixRgb([250, 240, 226], [124, 120, 140], dark), [64, 50, 96], 1 - Math.max(0.25, L));
  const bot = mixRgb(top, [60, 60, 80], 0.3);
  const puffs = [[0, 0, 30, 12], [-18, -6, 15, 12], [8, -13, 18, 15], [26, -4, 13, 10], [-30, 2, 12, 8]];
  for (const [dx, dy, rx, ry] of puffs) E(x + dx * s, y + dy * s + 2 * s, rx * s, ry * s, null, 0, 'rgba(22,14,20,0.55)', 2.4);
  for (const [dx, dy, rx, ry] of puffs) E(x + dx * s, y + dy * s + 2 * s, rx * s, ry * s, rgbStr(bot, 0.95));
  for (const [dx, dy, rx, ry] of puffs) E(x + dx * s - 1.5 * s, y + dy * s - 1 * s, rx * s * 0.92, ry * s * 0.85, rgbStr(top, 0.97));
}

/* ---------------- Decorado (se cachea) ---------------- */
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
const PAL = {
  spring: { grass: ['#86a85e', '#4c6a3c'], hills: ['#8aa37a', '#647f5e'], leaf: ['#2c4436', '#456a45', '#6c9455', '#a3c07a'], blossom: ['#e89ab0', '#f4c6d2', '#fff0f0'], tuft: ['#3e6234', '#9cc06a'] },
  summer: { grass: ['#a8ad58', '#6c7634'], hills: ['#bba468', '#97834e'], leaf: ['#243c2a', '#36583a', '#527a40', '#7fa05a'], tuft: ['#68782c', '#cfcf7a'] },
  autumn: { grass: ['#958f52', '#625a34'], hills: ['#a08458', '#7a6648'], leaf: ['#6e1f1a', '#a8381e', '#cf6a26', '#e8a840'], tuft: ['#62632e', '#c4a860'] },
  winter: { grass: ['#7f8c78', '#525d50'], hills: ['#8a9090', '#68706e'], leaf: [], tuft: ['#4a5a48', '#b8c0b4'] },
};

let bgKey = '', bgBase = null, bgLit = null, bgLitKey = '';
// En una quedada (y en su juego de pelota) estamos en un parque, no en casa.
// Cuantos más perros, más se aleja la cámara: zoom < 1.
function parkView() {
  const duo = typeof MG !== 'undefined' && MG && MG.duo;
  const on = duo || (typeof together === 'function' && together());
  if (!on) return null;
  const n = duo ? MG.players.length : FR.peers.size + 1;
  return { zoom: typeof crowdScale === 'function' ? crowdScale(n) : 1 };
}
function sceneState() {
  const m = sceneClock();
  const season = seasonOf(m);
  const pk = parkView();
  return {
    m, season, foliage: QS.has('foliage') ? +QS.get('foliage') : foliageOf(m, season),
    snow: WX.kind === 'snow' || (QS.get('snow') === '1'), xmas: isXmas(m),
    deluxe: typeof S !== 'undefined' && S && S.owned && S.owned.caseta,
    park: !!pk, zoom: pk ? pk.zoom : 1,
  };
}

function buildScenery(st) {
  const c = document.createElement('canvas');
  c.width = cv.width; c.height = cv.height;
  const cx = c.getContext('2d'); cx.setTransform(scale, 0, 0, scale, 0, 0);
  const P = PAL[st.season];
  withCtx(cx, () => {
    drawMountains(st);
    drawHills(st, P);
    if (st.park) {
      parkCam(st, () => drawParkBack(st, P));
      drawGround(st, P);
      parkCam(st, () => drawParkFront(st));
      const rnd = rng(99);
      for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,250,235' : '60,30,50'},${0.03 + rnd() * 0.05})`; g.fillRect(rnd() * W, 60 + rnd() * (H - 60), 1, 1); }
      return;
    }
    drawHouse(st);
    drawTree(st, P);
    drawFence(st);
    drawGround(st, P);
    drawMushrooms(st);
    drawCandles();
    drawDoghouse(st);
    const rnd = rng(99);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,250,235' : '60,30,50'},${0.03 + rnd() * 0.05})`; g.fillRect(rnd() * W, 60 + rnd() * (H - 60), 1, 1); }
  });
  // gradación de color: algo menos saturado y más contraste
  const out = document.createElement('canvas'); out.width = c.width; out.height = c.height;
  const ox = out.getContext('2d'); ox.filter = 'saturate(0.85) contrast(1.06)'; ox.drawImage(c, 0, 0);
  return out;
}

function drawMountains(st) {
  // Sierra de Guadarrama al fondo
  const snowy = st.season === 'winter' || (st.season === 'autumn' && st.m.mo === 12) || (st.season === 'spring' && st.m.mo <= 4);
  const ridge = [[0, 132], [22, 118], [40, 124], [62, 104], [80, 112], [104, 96], [126, 110], [150, 100], [172, 114], [196, 106], [222, 120], [248, 108], [276, 122], [300, 114], [320, 124]];
  g.fillStyle = linear(0, 96, 0, 150, [[0, '#6c6690'], [1, '#a59cb8']]);
  path(() => { g.moveTo(0, 160); ridge.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(320, 160); g.closePath(); });
  // cara en sombra
  g.fillStyle = 'rgba(46,24,66,0.32)';
  for (let i = 1; i < ridge.length - 1; i++) if (ridge[i][1] < ridge[i - 1][1] && ridge[i][1] < ridge[i + 1][1]) {
    const [x, y] = ridge[i];
    path(() => { g.moveTo(x, y); g.lineTo(ridge[i + 1][0], ridge[i + 1][1]); g.lineTo(x + 14, 160); g.lineTo(x + 2, 160); g.closePath(); });
  }
  if (snowy) {
    g.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 1; i < ridge.length - 1; i++) if (ridge[i][1] < ridge[i - 1][1] && ridge[i][1] < ridge[i + 1][1]) {
      const [x, y] = ridge[i];
      path(() => { g.moveTo(x, y); g.lineTo(x + 10, y + 8); g.lineTo(x + 5, y + 7); g.lineTo(x + 1, y + 10); g.lineTo(x - 4, y + 7); g.lineTo(x - 9, y + 8); g.closePath(); });
    }
  }
  path(() => { g.moveTo(0, 132); ridge.forEach(([x, y]) => g.lineTo(x, y)); }, null, 'rgba(43,26,16,0.35)', 1);
}

function drawHills(st, P) {
  const rnd = rng(31);
  path(() => { g.moveTo(0, 152); g.bezierCurveTo(60, 128, 120, 140, 170, 148); g.bezierCurveTo(220, 132, 280, 134, 320, 144); g.lineTo(320, 200); g.lineTo(0, 200); g.closePath(); }, P.hills[0]);
  path(() => { g.moveTo(0, 152); g.bezierCurveTo(60, 128, 120, 140, 170, 148); g.bezierCurveTo(220, 132, 280, 134, 320, 144); }, null, 'rgba(43,26,16,0.6)', 1);
  // campos de cultivo / hileras
  for (let i = 0; i < 6; i++) path(() => { const y = 150 + i * 4; g.moveTo(110, y + 4); g.quadraticCurveTo(200, y - 6, 300, y); }, null, 'rgba(90,70,30,0.12)', 1.2);
  g.fillStyle = P.hills[1];
  path(() => { g.moveTo(0, 166); g.bezierCurveTo(70, 146, 150, 156, 210, 164); g.bezierCurveTo(260, 152, 300, 150, 320, 158); g.lineTo(320, 200); g.lineTo(0, 200); g.closePath(); }, P.hills[1], 'rgba(43,26,16,0.5)', 1);
  // olivos y cipreses lejanos
  for (let i = 0; i < 14; i++) {
    const x = 90 + rnd() * 140, y = 152 + rnd() * 8;
    if (rnd() < 0.3) path(() => { g.moveTo(x, y); g.quadraticCurveTo(x - 3, y - 8, x, y - 14); g.quadraticCurveTo(x + 3, y - 8, x, y); }, st.season === 'winter' ? '#4f6650' : '#3f6440');
    else { const lc = st.season === 'winter' ? '#7e8e72' : st.season === 'autumn' ? '#8f8f52' : '#6b8f55'; E(x, y - 3, 4, 3, lc); E(x, y - 2, 4, 2, 'rgba(0,0,0,0.12)'); }
  }
}

/* --- Casita de pueblo: paredes encaladas y tejas árabes --- */
function drawHouse(st) {
  const x0 = 212, x1 = 312, top = 124, base = 184, peak = 82, mid = (x0 + x1) / 2;
  const rnd = rng(5);
  // chimenea
  path(() => g.rect(284, 88, 13, 26), '#7a5a5e', INK, 1.4);
  for (let y = 92; y < 114; y += 4) line(284, y, 297, y, 'rgba(60,20,10,0.25)', 0.8);
  path(() => g.rect(282, 85, 17, 5), '#4e3640', INK, 1.3);
  // pared
  path(() => g.rect(x0, top, x1 - x0, base - top), linear(0, top, 0, base, [[0, '#efe3cc'], [1, '#d4c09e']]));
  // piedras vistas y desconchones
  for (let i = 0; i < 9; i++) { const sx = x0 + 4 + rnd() * 90, sy = top + 6 + rnd() * 40; path(() => { crPath(blobPts(sx, sy, 3 + rnd() * 3, 2 + rnd() * 1.5, rnd() * 6, 6)); }, 'rgba(200,180,150,0.45)', 'rgba(120,90,60,0.35)', 0.6); }
  // esquinas de sillería
  for (let y = top + 2; y < base - 10; y += 7) for (const xx of [x0, x1 - 7]) path(() => g.rect(xx + ((y / 7) % 2 ? 0 : 1), y, 6, 6), 'rgba(210,190,160,0.6)', 'rgba(120,90,60,0.4)', 0.6);
  // zócalo
  path(() => g.rect(x0, base - 10, x1 - x0, 10), '#5e3e3a', INK, 1.4);
  for (let x = x0 + 8; x < x1; x += 10) line(x, base - 10, x, base, 'rgba(90,50,20,0.25)', 0.8);
  g.fillStyle = 'rgba(80,50,20,0.18)'; g.fillRect(x0, top, x1 - x0, 6);
  path(() => g.rect(x0, top, x1 - x0, base - top), null, INK, 1.6);
  // tejado
  const roof = () => { g.moveTo(x0 - 10, top + 4); g.lineTo(mid, peak); g.lineTo(x1 + 10, top + 4); g.closePath(); };
  path(roof, '#962a36', INK, 2.2);
  g.save(); g.beginPath(); roof(); g.clip();
  for (let r = 0; r < 8; r++) {
    const y = peak + 6 + r * 5.2;
    for (let x = x0 - 12 + (r % 2) * 4; x < x1 + 12; x += 8) {
      path(() => { g.moveTo(x, y); g.quadraticCurveTo(x + 4, y + 6.5, x + 8, y); }, r % 3 === 0 ? '#7e2230' : '#a8323f', 'rgba(30,6,14,0.6)', 0.7);
      E(x + 3, y + 1.5, 1.6, 0.7, 'rgba(255,190,190,0.25)');
    }
  }
  g.fillStyle = 'rgba(60,20,5,0.18)'; path(() => { g.moveTo(mid, peak); g.lineTo(x1 + 10, top + 4); g.lineTo(mid, top + 4); g.closePath(); });
  g.restore();
  path(roof, null, INK, 1.8);
  line(x0 - 10, top + 4, x1 + 10, top + 4, INK, 2.2);
  // nieve en el tejado
  if (st.snow) {
    path(() => {
      g.moveTo(x0 - 11, top + 3); g.lineTo(mid, peak - 2); g.lineTo(x1 + 11, top + 3);
      for (let x = x1 + 11; x > x0 - 11; x -= 7) g.quadraticCurveTo(x - 3.5, top + 7 + ((x * 7) % 5), x - 7, top + 3);
      g.closePath();
    }, '#fbfdff', 'rgba(120,140,170,0.6)', 1);
    path(() => g.rect(283, 84, 15, 3), '#fbfdff');
  }
  // ventana con contraventanas verdes
  const win = (wx, wy, ww, wh) => {
    path(() => g.rect(wx - 9, wy, 8, wh), '#2f5a5a', INK, 1.2);
    path(() => g.rect(wx + ww + 1, wy, 8, wh), '#2f5a5a', INK, 1.2);
    for (const sx of [wx - 9, wx + ww + 1]) for (let y = wy + 3; y < wy + wh; y += 3) line(sx + 1, y, sx + 7, y, 'rgba(0,0,0,0.25)', 0.7);
    path(() => g.rect(wx, wy, ww, wh), linear(0, wy, 0, wy + wh, [[0, '#cfe9f5'], [1, '#86b7d3']]), INK, 1.5);
    path(() => { g.moveTo(wx + 1, wy + 1); g.quadraticCurveTo(wx + ww * 0.35, wy + wh * 0.5, wx + 2, wy + wh - 1); g.lineTo(wx + 1, wy + wh - 1); g.closePath(); }, '#f4d9d0');
    path(() => { g.moveTo(wx + ww - 1, wy + 1); g.quadraticCurveTo(wx + ww * 0.65, wy + wh * 0.5, wx + ww - 2, wy + wh - 1); g.lineTo(wx + ww - 1, wy + wh - 1); g.closePath(); }, '#f4d9d0');
    line(wx + ww / 2, wy, wx + ww / 2, wy + wh, INK, 1); line(wx, wy + wh / 2, wx + ww, wy + wh / 2, INK, 1);
    line(wx + 3, wy + 3, wx + 7, wy + 7, 'rgba(255,255,255,0.7)', 1);
    // jardinera
    path(() => g.rect(wx - 3, wy + wh, ww + 6, 5), '#a0603a', INK, 1.1);
    const flowers = st.season === 'spring' || st.season === 'summer';
    for (let i = 0; i < 6; i++) {
      const fx = wx - 1 + i * (ww + 2) / 5, fy = wy + wh - 1;
      E(fx, fy, 2.6, 2, st.season === 'winter' ? '#6b7a5a' : '#4f8a3a');
      if (flowers) E(fx + 0.5, fy - 1.8, 1.8, 1.8, i % 2 ? '#e63946' : '#ff7aa2', 0, 'rgba(60,10,10,0.5)', 0.5);
    }
  };
  win(230, 136, 18, 18);
  // puerta de madera en arco
  const door = () => { g.moveTo(262, base - 1); g.lineTo(262, 156); g.arc(271, 156, 9, Math.PI, 0); g.lineTo(280, base - 1); g.closePath(); };
  path(() => { g.moveTo(259, base); g.lineTo(259, 156); g.arc(271, 156, 12, Math.PI, 0); g.lineTo(283, base); g.closePath(); }, '#dcc7a0', INK, 1.2);
  path(door, '#4a2a2c', INK, 1.5);
  g.save(); g.beginPath(); door(); g.clip();
  for (let x = 265; x < 280; x += 4.5) line(x, 144, x, base, 'rgba(40,20,5,0.4)', 0.8);
  g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(274, 144, 8, 40);
  g.restore();
  E(277, 168, 1.4, 1.4, '#e8c060', 0, INK, 0.6);
  if (st.xmas) { // corona navideña
    E(271, 158, 5.5, 5.5, null, 0, '#2f6b3a', 3.2);
    for (let i = 0; i < 6; i++) E(271 + Math.cos(i) * 5.5, 158 + Math.sin(i) * 5.5, 1, 1, '#e63946');
    path(() => { g.moveTo(271, 163); g.lineTo(268.5, 167); g.moveTo(271, 163); g.lineTo(273.5, 167); }, null, '#e63946', 1.3);
  }
  // farolillo
  line(289, 148, 289, 152, INK, 1);
  path(() => { g.moveTo(286, 152); g.lineTo(292, 152); g.lineTo(291, 160); g.lineTo(287, 160); g.closePath(); }, '#2b2b30', INK, 1);
  path(() => g.rect(287.2, 153.5, 3.6, 5), '#f6e2a0');
  // ventanuco redondo
  E(300, 146, 5, 5, linear(0, 141, 0, 151, [[0, '#cfe9f5'], [1, '#86b7d3']]), 0, INK, 1.3);
  line(295, 146, 305, 146, INK, 0.8); line(300, 141, 300, 151, INK, 0.8);
  // tiesto con planta junto a la puerta
  path(() => { g.moveTo(248, 184); g.lineTo(256, 184); g.lineTo(255, 176); g.lineTo(249, 176); g.closePath(); }, '#c2683a', INK, 1);
  for (let i = 0; i < 5; i++) E(252 + (i - 2) * 2, 172 - Math.abs(i - 2) * 1.5, 2.2, 4, st.season === 'winter' ? '#6b7a5a' : '#4f9a3a', (i - 2) * 0.4);
}

/* --- Árbol con ramas, corteza y copa por estación --- */
function drawTree(st, P) {
  const rnd = rng(11);
  const bx = 56, by = 192;
  const bark = '#4a3238', barkD = '#2a1820';
  const segs = [], tips = [];
  const grow = (x, y, a, len, w, d) => {
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    segs.push([x, y, x2, y2, w]);
    if (d <= 2) tips.push([x2, y2, d]);
    if (d === 0) return;
    const n = d >= 3 ? 2 : 2 + (rnd() < 0.4 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const spread = 0.42 + rnd() * 0.3;
      const na = a + (i - (n - 1) / 2) * spread * 1.4 + (rnd() - 0.5) * 0.25;
      grow(x2, y2, na, len * (0.68 + rnd() * 0.12), w * 0.66, d - 1);
    }
  };
  // tronco
  const trunk = [[bx - 13, by + 2], [bx - 8, by - 6], [bx - 6, by - 34], [bx - 5, by - 66], [bx + 5, by - 66], [bx + 6, by - 34], [bx + 8, by - 6], [bx + 15, by + 2]];
  grow(bx, by - 62, -Math.PI / 2 - 0.42, 30, 7.5, 5);
  grow(bx, by - 62, -Math.PI / 2 + 0.45, 28, 7, 5);
  grow(bx, by - 64, -Math.PI / 2 + 0.02, 24, 6, 4);
  const drawBranches = () => {
    for (const [x, y, x2, y2, w] of segs) line(x, y, x2, y2, INK, w + 2.4);
    for (const [x, y, x2, y2, w] of segs) line(x, y, x2, y2, bark, w);
    for (const [x, y, x2, y2, w] of segs) if (w > 2.5) line(x + w * 0.2, y, x2 + w * 0.2, y2, barkD, w * 0.3);
  };
  const clusters = [];
  if (st.foliage > 0) {
    for (const [x, y, d] of tips) if (d >= 1 || rnd() < 0.5) clusters.push([x, y, 11 + d * 3 + rnd() * 4]);
  }
  // hojas de detrás (más oscuras) → ramas → tronco → hojas de delante
  const nLeaves = Math.round(st.foliage * 1500);
  const leaves = [];
  for (let i = 0; i < nLeaves && clusters.length; i++) {
    const [cx, cy, r] = clusters[Math.floor(rnd() * clusters.length)];
    const a = rnd() * TAU, d = Math.sqrt(rnd()) * r;
    const lx = cx + Math.cos(a) * d, ly = cy + Math.sin(a) * d * 0.85;
    const lit = (-(lx - cx) * 0.6 - (ly - cy)) / r + (rnd() - 0.5) * 0.9;
    leaves.push([lx, ly, lit, rnd() * TAU, rnd()]);
  }
  leaves.sort((a, b) => a[2] - b[2]);
  if (clusters.length) {
    // masa de la copa con contorno de tinta
    const dense = st.foliage > 0.6;
    if (dense) {
      for (const [cx, cy, r] of clusters) { g.beginPath(); crPath(blobPts(cx, cy, r * 1.05, r * 0.92, cx * 0.1, 8)); g.strokeStyle = INK; g.lineWidth = 3.2; g.stroke(); }
      for (const [cx, cy, r] of clusters) blob(cx, cy, r * 1.05, r * 0.92, cx * 0.1, P.leaf[0]);
    }
  }
  drawBranches();
  path(() => crPath(trunk), bark, INK, 1.8);
  g.save(); g.beginPath(); crPath(trunk); g.clip();
  g.fillStyle = 'rgba(30,15,5,0.28)'; g.fillRect(bx + 1, by - 80, 20, 90);
  for (let i = 0; i < 9; i++) { const x = bx - 6 + i * 1.6 + rnd(); path(() => { g.moveTo(x, by); g.quadraticCurveTo(x + (rnd() - 0.5) * 4, by - 34, x + (rnd() - 0.5) * 2, by - 66); }, null, 'rgba(40,20,8,0.45)', 0.8); }
  g.restore();
  E(bx + 1, by - 40, 2.4, 3.2, '#2a170c', 0, INK, 0.8); // agujero del tronco
  // hojas
  const pal = P.leaf;
  for (const [lx, ly, lit, rot, rr] of leaves) {
    if (st.season === 'spring' && rr < 0.33) { // flores de cerezo
      const c = P.blossom[Math.floor(rr * 9) % 3];
      for (let k = 0; k < 5; k++) E(lx + Math.cos(k * 1.256) * 1.4, ly + Math.sin(k * 1.256) * 1.4, 1.3, 1.3, c);
      E(lx, ly, 0.7, 0.7, '#e8a317');
      continue;
    }
    const idx = Math.max(0, Math.min(pal.length - 1, Math.floor((lit + 1) / 2 * pal.length)));
    let col = pal[idx];
    if (st.season === 'autumn') col = pal[Math.floor(rr * 977) % pal.length];
    E(lx, ly, 3.4, 1.9, col, rot);
    if (lit > 0.6) E(lx - 0.6, ly - 0.5, 1.2, 0.6, 'rgba(255,255,220,0.35)', rot);
  }
  if (st.season === 'summer') for (let i = 0; i < 9; i++) { // manzanas
    const [cx, cy, r] = clusters[i % clusters.length] || [0, 0, 0];
    if (!r) break;
    const ax = cx + (rnd() - 0.5) * r, ay = cy + rnd() * r * 0.6;
    E(ax, ay, 2.6, 2.6, '#d63a2a', 0, INK, 0.7); E(ax - 0.8, ay - 0.9, 0.8, 0.6, 'rgba(255,255,255,0.6)');
  }
  // nieve o escarcha sobre las ramas
  if (st.snow || st.season === 'winter') {
    const c = st.snow ? '#fbfdff' : 'rgba(235,245,255,0.55)';
    for (const [x, y, x2, y2, w] of segs) if (Math.abs(x2 - x) > Math.abs(y2 - y) * 0.4) line(x, y - w * 0.45, x2, y2 - w * 0.45, c, Math.max(1, w * 0.45));
  }
  // nido en invierno (se ve al no tener hojas)
  if (st.foliage < 0.2 && tips.length > 3) {
    const [nx, ny] = tips[3];
    path(() => g.ellipse(nx, ny + 2, 6, 3, 0, 0, Math.PI), '#7a5230', INK, 1);
    for (let i = 0; i < 6; i++) line(nx - 6 + i * 2.2, ny + 1, nx - 4 + i * 2.2, ny + 4, 'rgba(40,20,5,0.5)', 0.7);
  }
}

function drawFence(st) {
  // valla de madera oscura y torcida
  const rnd = rng(23);
  const wood = '#5e3f38', woodL = '#7a5548';
  path(() => { g.moveTo(68, 171); g.lineTo(194, 173); g.lineTo(320, 170); g.lineTo(320, 174); g.lineTo(194, 177); g.lineTo(68, 175); g.closePath(); }, wood, INK, 1.3);
  path(() => { g.moveTo(68, 183); g.lineTo(150, 185); g.lineTo(320, 182); g.lineTo(320, 186); g.lineTo(150, 189); g.lineTo(68, 187); g.closePath(); }, wood, INK, 1.3);
  for (let x = 70; x < 320; x += 13) {
    const tilt = (rnd() - 0.5) * 4, h = 28 + rnd() * 8, w = 6 + rnd() * 2;
    path(() => { g.moveTo(x, 196); g.lineTo(x + tilt, 196 - h + 5); g.lineTo(x + tilt + w / 2, 196 - h); g.lineTo(x + tilt + w, 196 - h + 5); g.lineTo(x + w, 196); g.closePath(); }, rnd() < 0.3 ? woodL : wood, INK, 1.3);
    g.fillStyle = 'rgba(20,8,16,0.3)'; path(() => { g.moveTo(x + w * 0.62, 196); g.lineTo(x + tilt + w * 0.62, 196 - h + 4); g.lineTo(x + tilt + w, 196 - h + 5); g.lineTo(x + w, 196); g.closePath(); });
    line(x + tilt * 0.5 + 2, 196 - h * 0.6, x + tilt * 0.5 + 2.5, 196 - h * 0.4, 'rgba(20,8,16,0.45)', 0.7);
    if (st.snow) path(() => { g.moveTo(x + tilt - 0.5, 196 - h + 5); g.lineTo(x + tilt + w / 2, 196 - h - 0.5); g.lineTo(x + tilt + w + 0.5, 196 - h + 5); g.quadraticCurveTo(x + tilt + w / 2, 196 - h + 7, x + tilt - 0.5, 196 - h + 5); }, '#fbfdff');
  }
  if (st.season !== 'winter') for (let x = 76; x < 320; x += 37) { // enredadera
    for (let i = 0; i < 5; i++) E(x + i * 3, 172 + Math.sin(i) * 3, 2.6, 1.6, st.season === 'autumn' ? '#8e3a1c' : '#3a5e36', i, 'rgba(22,14,20,0.5)', 0.4);
  }
}

/* --- Setas y velas (el toque misterioso del jardín) --- */
const CANDLES = [[146, 191, 9], [153, 193, 13], [140, 194, 7], [300, 197, 10], [307, 199, 6]];
function drawMushrooms(st) {
  const shroom = (x, y, s, cap) => {
    path(() => { g.moveTo(x - 2.2 * s, y); g.quadraticCurveTo(x - 2.6 * s, y - 5 * s, x - 1.6 * s, y - 7 * s); g.lineTo(x + 1.6 * s, y - 7 * s); g.quadraticCurveTo(x + 2.6 * s, y - 5 * s, x + 2.2 * s, y); g.closePath(); }, '#efe3cc', INK, 1);
    path(() => { g.moveTo(x - 6 * s, y - 6 * s); g.quadraticCurveTo(x - 5.5 * s, y - 13 * s, x, y - 13.5 * s); g.quadraticCurveTo(x + 5.5 * s, y - 13 * s, x + 6 * s, y - 6 * s); g.quadraticCurveTo(x, y - 4.5 * s, x - 6 * s, y - 6 * s); }, cap, INK, 1.2);
    for (const [a, b, r] of [[-2.8, -9.5, 1.1], [1.5, -11, 1.3], [3.4, -8, 0.9]]) E(x + a * s, y + b * s, r * s, r * s * 0.85, '#f6ecd8');
  };
  const cap = st.season === 'winter' ? '#7a3a44' : '#b8283c';
  for (const [x, y, s] of [[86, 197, 1], [93, 199, 0.7], [232, 194, 0.8], [124, 196, 0.6]]) shroom(x, y, s, cap);
}
function drawCandles() {
  for (const [x, y, h] of CANDLES) {
    E(x, y + 1, 4.5, 1.4, 'rgba(22,14,20,0.25)');
    path(() => { g.moveTo(x - 2.6, y); g.lineTo(x - 2.6, y - h); g.quadraticCurveTo(x, y - h - 1.2, x + 2.6, y - h); g.lineTo(x + 2.6, y); g.quadraticCurveTo(x, y + 1, x - 2.6, y); }, '#efe3cc', INK, 1.1);
    path(() => { g.moveTo(x - 2.6, y - h + 0.5); g.quadraticCurveTo(x - 2.8, y - h + 4, x - 1.6, y - h + 4.5); g.quadraticCurveTo(x - 1.2, y - h + 2, x - 0.6, y - h + 1); }, '#f8f0de');
    g.fillStyle = 'rgba(80,40,60,0.18)'; g.fillRect(x + 0.6, y - h, 2, h);
    line(x, y - h - 0.5, x, y - h - 2.2, INK, 0.8);
  }
}

function drawGround(st, P) {
  const rnd = rng(77);
  const snow = st.snow;
  const top = snow ? ['#f6f9fd', '#d5e1ee'] : P.grass;
  g.fillStyle = linear(0, GROUND - 16, 0, H, [[0, top[0]], [1, top[1]]]);
  const edge = () => { g.moveTo(0, GROUND - 6); g.quadraticCurveTo(W / 2, GROUND - 16, W, GROUND - 6); };
  path(() => { edge(); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); });
  path(edge, null, INK, 1.4);
  // franjas de césped segado
  if (!snow) for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,220,0.07)' : 'rgba(0,40,0,0.05)'; g.fillRect(0, GROUND - 4 + i * 8, W, 8); }
  // sendero de losas hasta la puerta
  if (!st.park) for (let i = 0; i < 6; i++) {
    const k = i / 5, x = 271 - k * 30 + Math.sin(i) * 3, y = GROUND - 9 + k * 40;
    const s = 0.55 + k * 0.6;
    path(() => crPath(blobPts(x, y, 9 * s, 3.6 * s, i * 1.7, 7)), snow ? '#e2e8f0' : '#c9bfae', 'rgba(43,26,16,0.6)', 0.9);
    E(x - 2 * s, y - 1 * s, 4 * s, 1.2 * s, 'rgba(255,255,255,0.3)');
  }
  // matas de hierba
  for (let i = 0; i < 170; i++) {
    const x = rnd() * W, y = GROUND - 6 + rnd() * (H - GROUND + 6);
    if (snow && rnd() < 0.8) continue;
    const c = rnd() < 0.5 ? P.tuft[0] : P.tuft[1];
    const s = 0.7 + (y - GROUND) / 50;
    for (const dx of [-2, 0, 2]) path(() => { g.moveTo(x + dx * 0.4 * s, y); g.quadraticCurveTo(x + dx * s, y - 3 * s, x + dx * 1.4 * s, y - (4 + rnd() * 3) * s); }, null, c, 0.9);
  }
  // flores y detalles de temporada
  const S2 = st.season;
  const flowerAt = (x, y, col, s = 1) => {
    line(x, y + 2, x, y + 8 * s, '#3f7d3a', 1.1);
    for (let i = 0; i < 5; i++) E(x + Math.cos(i * TAU / 5) * 2.6 * s, y + Math.sin(i * TAU / 5) * 2.6 * s, 2 * s, 2 * s, col, 0, 'rgba(43,26,16,0.55)', 0.5);
    E(x, y, 1.4 * s, 1.4 * s, '#e8a317');
  };
  if (!snow && (S2 === 'spring' || S2 === 'summer')) {
    const cols = S2 === 'spring' ? ['#ffffff', '#ffd23f', '#f28aa0', '#c9a0ff', '#e63946'] : ['#ffd23f', '#ffffff', '#ff9f43'];
    for (let i = 0; i < (S2 === 'spring' ? 22 : 10); i++) flowerAt(8 + rnd() * 304, GROUND + 8 + rnd() * 28, cols[i % cols.length], 0.8 + rnd() * 0.4);
  }
  if (!snow && S2 === 'summer' && !st.park) for (const sx of [196, 208]) { // girasoles junto a la valla
    path(() => { g.moveTo(sx, GROUND - 2); g.quadraticCurveTo(sx + 2, 176, sx, 160); }, null, '#3f7d3a', 2);
    E(sx + 4, 176, 4, 2, '#4f9a3a', 0.4);
    for (let i = 0; i < 12; i++) E(sx + Math.cos(i * TAU / 12) * 5, 158 + Math.sin(i * TAU / 12) * 5, 3, 1.6, '#f6c21c', i * TAU / 12, 'rgba(120,70,0,0.5)', 0.5);
    E(sx, 158, 3.6, 3.6, '#6b3e18', 0, INK, 0.8);
  }
  if (S2 === 'autumn') {
    const cols = ['#c4561c', '#e08a2a', '#f2c04a', '#8a3212'];
    const n = Math.round(30 + (1 - st.foliage) * 60);
    for (let i = 0; i < n; i++) { const a = rnd(); const x = a < 0.6 ? 14 + rnd() * 110 : rnd() * W; E(x, GROUND - 2 + rnd() * 38, 2.6, 1.4, cols[i % 4], rnd() * 3, 'rgba(43,26,16,0.35)', 0.4); }
    for (const [mx, my] of [[110, GROUND + 4], [118, GROUND + 7]]) { line(mx, my, mx, my - 4, '#f3ead8', 1.6); path(() => g.ellipse(mx, my - 4, 3.4, 2.6, 0, Math.PI, 0), '#b5402a', INK, 0.7); E(mx - 1, my - 5.5, 0.6, 0.6, '#fff'); }
  }
  if (S2 === 'winter' && !snow) for (let i = 0; i < 120; i++) E(rnd() * W, GROUND - 4 + rnd() * 40, 0.8, 0.5, 'rgba(240,248,255,0.55)');
  if (snow) for (let i = 0; i < 60; i++) E(rnd() * W, GROUND + rnd() * 36, 6 + rnd() * 10, 1.2, 'rgba(150,175,210,0.25)');
}

/* --- Caseta del perro (normal o de lujo) --- */
function drawDoghouse(st) {
  const deluxe = st.deluxe;
  const x0 = 4, x1 = 62, top = 170, base = 208;
  const wall = deluxe ? '#9e2b38' : '#7a4c3c', roofC = deluxe ? '#2c2244' : '#3a2430';
  E((x0 + x1) / 2, base, 34, 4, 'rgba(40,20,10,0.2)');
  path(() => g.rect(x0, top, x1 - x0, base - top), wall, INK, 1.8);
  for (let y = top + 6; y < base; y += 6) line(x0, y, x1, y, 'rgba(40,15,5,0.25)', 0.9);
  for (let y = top + 6; y < base; y += 12) for (let x = x0 + 9; x < x1; x += 18) line(x, y, x, y + 6, 'rgba(40,15,5,0.2)', 0.7);
  g.fillStyle = 'rgba(40,15,5,0.18)'; g.fillRect(x1 - 12, top, 12, base - top);
  if (deluxe) { path(() => g.rect(x0, top, 4, base - top), '#fdf6ea', INK, 1); path(() => g.rect(x1 - 4, top, 4, base - top), '#fdf6ea', INK, 1); }
  // tejado de tablillas
  const roof = () => { g.moveTo(x0 - 7, top + 3); g.lineTo((x0 + x1) / 2, top - 30); g.lineTo(x1 + 7, top + 3); g.closePath(); };
  path(roof, roofC, INK, 1.8);
  g.save(); g.beginPath(); roof(); g.clip();
  for (let r = 0; r < 7; r++) { const y = top - 26 + r * 5; for (let x = x0 - 8 + (r % 2) * 4; x < x1 + 8; x += 8) path(() => { g.moveTo(x, y); g.lineTo(x, y + 5); g.quadraticCurveTo(x + 4, y + 7, x + 8, y + 5); }, null, 'rgba(0,0,0,0.25)', 0.7); }
  g.restore();
  if (st.snow) path(() => { g.moveTo(x0 - 8, top + 2); g.lineTo((x0 + x1) / 2, top - 32); g.lineTo(x1 + 8, top + 2); g.quadraticCurveTo((x0 + x1) / 2, top - 22, x0 - 8, top + 2); }, '#fbfdff', 'rgba(120,140,170,0.6)', 1);
  // entrada en arco
  const door = () => { g.moveTo(19, base); g.lineTo(19, 192); g.arc(33, 192, 14, Math.PI, 0); g.lineTo(47, base); g.closePath(); };
  path(door, '#24150c', INK, 1.5);
  g.save(); g.beginPath(); door(); g.clip();
  if (deluxe) { E(33, base - 2, 14, 6, '#e9b949'); E(33, base - 3, 10, 3, '#f7d77a'); }
  g.restore();
  if (deluxe) { // banderín
    line(33, top - 30, 33, top - 44, INK, 1.2);
    path(() => { g.moveTo(33, top - 44); g.lineTo(44, top - 40); g.lineTo(33, top - 36); g.closePath(); }, '#ffd23f', INK, 0.9);
  }
  if (st.xmas) path(() => { g.moveTo(x0 - 6, top + 4); for (let x = x0 - 6; x <= x1 + 6; x += 8) g.quadraticCurveTo(x + 4, top + 8, x + 8, top + 4); }, null, '#2f6b3a', 1.3);
}

/* --- El parque de las quedadas --- */
// «cámara»: escala el parque alrededor del suelo; con zoom < 1 se ve más trozo de parque
function parkCam(st, fn) {
  const z = st.zoom;
  g.save(); g.translate(W / 2, GROUND); g.scale(z, z); g.translate(-W / 2, -GROUND);
  fn();
  g.restore();
}
const parkToScreen = (x, y, z) => [W / 2 + (x - W / 2) * z, GROUND + (y - GROUND) * z];
const PARK_LAMPS = [[-150, 198], [26, 198], [204, 198], [384, 198], [560, 198]];
function drawParkBack(st, P) {
  const tree = (x, base, s, flip) => {
    g.save(); g.translate(x, base); g.scale(flip ? -s : s, s); g.translate(-56, -192);
    drawTree(st, P); g.restore();
  };
  // árboles lejanos y luego los de delante
  for (const [x, s, f] of [[-210, 0.34, 0], [-90, 0.3, 1], [40, 0.32, 0], [150, 0.28, 1], [262, 0.33, 0], [380, 0.3, 1], [500, 0.34, 0]]) tree(x, 182, s, f);
  // setos
  const hedge = st.snow ? '#6f8a72' : st.season === 'autumn' ? '#5c6a32' : '#35603a';
  for (let x = -260; x < 600; x += 15) E(x, 187 + Math.sin(x) * 1.5, 11, 8, hedge, 0, 'rgba(22,14,20,0.55)', 1);
  if (st.snow) for (let x = -260; x < 600; x += 15) E(x, 181, 9, 2.4, '#fbfdff');
  for (const [x, s, f] of [[-160, 0.5, 1], [-20, 0.55, 0], [300, 0.52, 1], [440, 0.56, 0]]) tree(x, 192, s, f);
}
function drawParkFront(st) {
  // camino de tierra que cruza el parque
  const sand = st.snow ? '#e4e8ee' : '#cdb48c';
  path(() => { g.moveTo(-300, GROUND + 6); g.bezierCurveTo(0, GROUND - 2, 320, GROUND + 4, 620, GROUND - 2); g.lineTo(620, GROUND + 16); g.bezierCurveTo(320, GROUND + 18, 0, GROUND + 10, -300, GROUND + 22); g.closePath(); }, sand, 'rgba(43,26,16,0.5)', 1);
  const rnd = rng(41);
  for (let i = 0; i < 60; i++) E(-280 + rnd() * 880, GROUND + 6 + rnd() * 12, 1.2, 0.8, 'rgba(90,60,30,0.35)');
  // fuente
  const fx = 300, fy = 196;
  E(fx, fy, 30, 7, '#b8b0a6', 0, INK, 1.5);
  E(fx, fy - 2, 25, 4.5, st.snow ? '#dfe9f3' : '#5fa8c8');
  path(() => g.rect(fx - 3.5, fy - 24, 7, 22), '#b8b0a6', INK, 1.2);
  E(fx, fy - 24, 11, 3, '#b8b0a6', 0, INK, 1.2);
  if (!st.snow) for (const d of [-1, 1]) path(() => { g.moveTo(fx, fy - 30); g.quadraticCurveTo(fx + d * 14, fy - 40, fx + d * 20, fy - 4); }, null, 'rgba(200,235,255,0.8)', 1.6);
  // bancos
  for (const bx of [-80, 120, 470]) {
    const by = 194;
    for (const lx of [-14, 14]) line(bx + lx, by - 8, bx + lx, by, INK, 2.2);
    path(() => g.rect(bx - 20, by - 11, 40, 4), '#7a4c3c', INK, 1.2);
    path(() => g.rect(bx - 20, by - 22, 40, 3.5), '#7a4c3c', INK, 1.2);
    path(() => g.rect(bx - 20, by - 17, 40, 3.5), '#7a4c3c', INK, 1.2);
    for (const lx of [-16, 16]) line(bx + lx, by - 22, bx + lx, by - 11, INK, 1.6);
    if (st.snow) E(bx, by - 11.5, 19, 1.6, '#fbfdff');
  }
  // farolas
  for (const [lx, ly] of PARK_LAMPS) {
    line(lx, ly, lx, ly - 46, INK, 3); line(lx, ly, lx, ly - 46, '#3a3040', 1.6);
    E(lx, ly, 5, 1.5, INK);
    path(() => { g.moveTo(lx - 5, ly - 46); g.lineTo(lx + 5, ly - 46); g.lineTo(lx + 3.5, ly - 56); g.lineTo(lx - 3.5, ly - 56); g.closePath(); }, '#f3dfa0', INK, 1.2);
    path(() => { g.moveTo(lx - 6, ly - 56); g.lineTo(lx, ly - 61); g.lineTo(lx + 6, ly - 56); g.closePath(); }, '#2a2030', INK, 1.1);
  }
}

/* ---------------- Capas dinámicas ---------------- */
function getScenery(lt) {
  const st = sceneState();
  const key = [st.season, st.foliage.toFixed(2), st.snow, st.xmas, st.deluxe, cv.width, st.park, st.zoom].join('|');
  if (key !== bgKey || !bgBase) { bgBase = buildScenery(st); bgKey = key; bgLitKey = ''; }
  const q = lt.mul.map(v => Math.round(v / 6) * 6);
  const lk = q.join(',');
  if (lk !== bgLitKey) {
    bgLit = document.createElement('canvas'); bgLit.width = bgBase.width; bgLit.height = bgBase.height;
    const c = bgLit.getContext('2d');
    c.drawImage(bgBase, 0, 0);
    if (lk !== '252,252,252' && lk !== '258,258,258' && lk !== '258,258,252') {
      c.globalCompositeOperation = 'multiply'; c.fillStyle = rgbStr(q); c.fillRect(0, 0, bgLit.width, bgLit.height);
      c.globalCompositeOperation = 'destination-in'; c.drawImage(bgBase, 0, 0);
    }
    bgLitKey = lk;
  }
  return { st, img: bgLit };
}

const FX = { parts: [], flash: 0, nextBolt: 0, bolt: null, smoke: [], lastSpawn: 0 };

function drawLights(lt, st, t) {
  const night = 1 - lt.L;
  if (st.park) { // farolas del parque
    if (night > 0.15) {
      const k = Math.min(1, (night - 0.15) * 1.6);
      for (const [lx, ly] of PARK_LAMPS) {
        const [x, y] = parkToScreen(lx, ly - 51, st.zoom);
        const r = 34 * st.zoom;
        const gr = g.createRadialGradient(x, y, 1, x, y, r);
        gr.addColorStop(0, `rgba(255,214,120,${0.55 * k})`); gr.addColorStop(1, 'rgba(255,214,120,0)');
        g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    return;
  }
  // llamas de las velas (siempre encendidas; de noche iluminan el jardín)
  CANDLES.forEach(([x, y, h], i) => {
    const fy = y - h - 2.5, fl = 1 + 0.18 * Math.sin(t * 11 + i * 2) * Math.sin(t * 4.3 + i);
    const gr = g.createRadialGradient(x, fy, 0.5, x, fy, 14 + night * 12);
    gr.addColorStop(0, `rgba(255,190,100,${0.25 + night * 0.4})`); gr.addColorStop(1, 'rgba(255,190,100,0)');
    g.fillStyle = gr; g.fillRect(x - 28, fy - 28, 56, 56);
    path(() => { g.moveTo(x, fy - 4.6 * fl); g.quadraticCurveTo(x + 2.4, fy - 0.5, x, fy + 1.3); g.quadraticCurveTo(x - 2.4, fy - 0.5, x, fy - 4.6 * fl); }, '#ffb347', 'rgba(120,40,0,0.6)', 0.5);
    E(x, fy - 0.3, 0.9, 1.5, '#fff4c2');
  });
  if (night > 0.15) {
    const k = Math.min(1, (night - 0.15) * 1.6);
    const glow = (x, y, r, a) => { const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, `rgba(255,205,110,${a})`); gr.addColorStop(1, 'rgba(255,205,110,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
    g.fillStyle = `rgba(255,214,120,${0.85 * k})`; g.fillRect(230.8, 136.8, 16.4, 16.4);
    g.fillStyle = `rgba(255,232,170,${0.6 * k})`; g.fillRect(234, 139, 10, 12);
    line(239, 136, 239, 154, `rgba(43,26,16,${0.8 * k})`, 1); line(230, 145, 248, 145, `rgba(43,26,16,${0.8 * k})`, 1);
    E(300, 146, 4.3, 4.3, `rgba(255,214,120,${0.8 * k})`);
    glow(239, 145, 30, 0.35 * k); glow(300, 146, 16, 0.3 * k);
    const flick = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 3.3);
    g.fillStyle = `rgba(255,230,150,${k})`; g.fillRect(287.2, 153.5, 3.6, 5);
    glow(289, 156, 26 * flick, 0.5 * k);
  }
  if (st.xmas) { // guirnalda de luces en el alero
    const cols = ['#ff4d4d', '#ffd23f', '#4dd2ff', '#7dff7a', '#ff8cf0'];
    const pts = [];
    for (let i = 0; i <= 14; i++) { const k = i / 14; pts.push([202 + k * 120, 129 + Math.sin(k * Math.PI * 7) * 2.5 + 2]); }
    path(() => { g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); }, null, 'rgba(30,40,30,0.8)', 0.8);
    pts.forEach(([x, y], i) => {
      const on = Math.sin(t * 2.2 + i * 1.7) > -0.3;
      const c = cols[i % cols.length];
      E(x, y + 1.6, 1.5, 2, on ? c : 'rgba(80,80,80,0.8)', 0, INK, 0.4);
      if (on && night > 0.2) { const gr = g.createRadialGradient(x, y + 2, 0.5, x, y + 2, 7); gr.addColorStop(0, c + 'aa'); gr.addColorStop(1, c + '00'); g.fillStyle = gr; g.fillRect(x - 7, y - 5, 14, 14); }
    });
  }
}

function drawWeather(lt, st, dt, t, now, garden = true) {
  const kind = WX.kind;
  const wind = Math.min(40, WX.wind) / 40;
  const spawn = (n, f) => { for (let i = 0; i < n; i++) FX.parts.push(f()); };
  // humo de la chimenea con frío
  if (garden && !st.park && (WX.temp < 14 || st.season === 'winter')) {
    if (Math.random() < dt * 2.2) FX.smoke.push({ x: 290, y: 84, r: 3, life: 3.5 });
    for (const p of FX.smoke) { p.life -= dt; p.y -= 9 * dt; p.x += (4 + wind * 22) * dt; p.r += 3 * dt; }
    FX.smoke = FX.smoke.filter(p => p.life > 0);
    for (const p of FX.smoke) E(p.x, p.y, p.r, p.r * 0.85, `rgba(225,225,232,${0.4 * Math.min(1, p.life / 2)})`);
  }
  const want = { rain: 140, drizzle: 50, storm: 190, snow: 90 }[kind] || 0;
  const cnt = FX.parts.filter(p => p.k === 'r' || p.k === 's').length;
  if (want && cnt < want) spawn(Math.min(12, want - cnt), () => kind === 'snow'
    ? { k: 's', x: Math.random() * (W + 60) - 30, y: -5 - Math.random() * 40, vy: 18 + Math.random() * 16, r: 1 + Math.random() * 1.8, ph: Math.random() * 6 }
    : { k: 'r', x: Math.random() * (W + 80) - 40, y: -10 - Math.random() * 60, vy: 300 + Math.random() * 120, l: 7 + Math.random() * 6 });
  // hojas y pétalos que caen; luciérnagas y mariposas
  if (st.season === 'autumn' && !want && Math.random() < dt * 0.9) FX.parts.push({ k: 'l', x: 20 + Math.random() * 80, y: 70 + Math.random() * 40, vy: 14, ph: Math.random() * 6, c: ['#c4561c', '#e08a2a', '#f2c04a'][Math.floor(Math.random() * 3)], life: 9 });
  if (st.season === 'spring' && !want && Math.random() < dt * 0.6) FX.parts.push({ k: 'l', x: 20 + Math.random() * 80, y: 60 + Math.random() * 40, vy: 10, ph: Math.random() * 6, c: '#fbd3df', life: 10 });
  if (lt.L > 0.6 && !want && (st.season === 'spring' || st.season === 'summer') && FX.parts.filter(p => p.k === 'b').length < 2 && Math.random() < dt * 0.1)
    FX.parts.push({ k: 'b', x: -10, y: 140 + Math.random() * 40, ph: Math.random() * 6, c: ['#ffd23f', '#ff9fd0', '#9fd8ff'][Math.floor(Math.random() * 3)], life: 30 });
  if (lt.L < 0.3 && !want && st.season === 'summer' && FX.parts.filter(p => p.k === 'f').length < 10) FX.parts.push({ k: 'f', x: Math.random() * W, y: 150 + Math.random() * 70, ph: Math.random() * 6, life: 20 });

  for (const p of FX.parts) {
    if (p.k === 'r') { p.y += p.vy * dt; p.x -= (40 + wind * 120) * dt; if (p.y > GROUND + 10 + (p.x % 30)) { p.dead = true; if (Math.random() < 0.3) FX.parts.push({ k: 'sp', x: p.x, y: p.y, life: 0.25 }); } }
    else if (p.k === 's') { p.y += p.vy * dt; p.x += Math.sin(t * 1.5 + p.ph) * 12 * dt - wind * 30 * dt; if (p.y > GROUND + 30 + (p.ph * 5)) p.dead = true; }
    else if (p.k === 'l') { p.life -= dt; p.y += p.vy * dt; p.x += (Math.sin(t * 2 + p.ph) * 22 + wind * 30) * dt; if (p.y > GROUND + 20 || p.life <= 0) p.dead = true; }
    else if (p.k === 'b') { p.life -= dt; p.x += 18 * dt; p.y += Math.sin(t * 2 + p.ph) * 14 * dt; if (p.x > W + 10 || p.life <= 0) p.dead = true; }
    else if (p.k === 'f') { p.life -= dt; p.x += Math.sin(t * 0.7 + p.ph) * 8 * dt; p.y += Math.cos(t * 0.9 + p.ph) * 6 * dt; if (p.life <= 0) p.dead = true; }
    else { p.life -= dt; if (p.life <= 0) p.dead = true; }
  }
  FX.parts = FX.parts.filter(p => !p.dead);
  const rainC = `rgba(200,215,240,${0.35 + 0.3 * lt.L})`;
  for (const p of FX.parts) {
    if (p.k === 'r') line(p.x, p.y, p.x + 2 + wind * 5, p.y - p.l, rainC, 1);
    else if (p.k === 'sp') path(() => g.ellipse(p.x, p.y, 4 * (1.2 - p.life * 4), 1.2, 0, Math.PI, 0), null, rainC, 0.8);
    else if (p.k === 's') E(p.x, p.y, p.r, p.r, 'rgba(255,255,255,0.92)');
    else if (p.k === 'l') E(p.x, p.y, 2.6, 1.3, p.c, t * 3 + p.ph, 'rgba(43,26,16,0.4)', 0.4);
    else if (p.k === 'b') { const fl = Math.abs(Math.sin(t * 14 + p.ph)); E(p.x - 2 * fl, p.y, 2.6 * fl, 3, p.c, 0, INK, 0.5); E(p.x + 2 * fl, p.y, 2.6 * fl, 3, p.c, 0, INK, 0.5); line(p.x, p.y - 2, p.x, p.y + 2, INK, 0.8); }
    else if (p.k === 'f') { const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 3 + p.ph)); const gr = g.createRadialGradient(p.x, p.y, 0.3, p.x, p.y, 5); gr.addColorStop(0, `rgba(230,255,140,${a})`); gr.addColorStop(1, 'rgba(230,255,140,0)'); g.fillStyle = gr; g.fillRect(p.x - 5, p.y - 5, 10, 10); }
  }
  // charcos al llover
  if (garden && (kind === 'rain' || kind === 'storm' || kind === 'drizzle')) for (const [x, y, r] of [[120, GROUND + 22, 16], [214, GROUND + 30, 12], [70, GROUND + 32, 10]]) {
    E(x, y, r, r * 0.22, 'rgba(120,150,190,0.45)', 0, 'rgba(60,80,110,0.35)', 0.8);
    const ph = (t * 1.3 + x) % 1;
    E(x + Math.sin(x) * r * 0.3, y, r * 0.5 * ph, r * 0.11 * ph, null, 0, `rgba(230,240,255,${0.6 * (1 - ph)})`, 0.7);
  }
  // niebla
  if (kind === 'fog') for (let i = 0; i < 4; i++) {
    const y = 120 + i * 28, x = ((t * (6 + i * 2)) % 160) - 80;
    g.fillStyle = linear(0, y - 20, 0, y + 20, [[0, 'rgba(230,232,238,0)'], [0.5, 'rgba(230,232,238,0.45)'], [1, 'rgba(230,232,238,0)']]);
    g.fillRect(x - 100, y - 20, W + 200, 40);
  }
  // tormenta: relámpagos
  if (kind === 'storm') {
    if (now > FX.nextBolt) {
      FX.nextBolt = now + 5000 + Math.random() * 9000; FX.flash = 1;
      const bx = 60 + Math.random() * 200; const pts = [[bx, 0]];
      for (let y = 0; y < 120; y += 15) pts.push([pts[pts.length - 1][0] + (Math.random() - 0.5) * 24, y + 15]);
      FX.bolt = pts;
      if (typeof onThunder === 'function') onThunder();
    }
    if (FX.flash > 0) {
      FX.flash -= dt * 2.5;
      g.fillStyle = `rgba(240,245,255,${Math.max(0, FX.flash) * 0.55})`; g.fillRect(0, 0, W, H);
      if (FX.bolt && FX.flash > 0.5) path(() => { g.moveTo(FX.bolt[0][0], 0); FX.bolt.forEach(([x, y]) => g.lineTo(x, y)); }, null, '#fffbe0', 2);
    }
  }
}

let vignette = null, vignetteN = -1;
function drawVignette(lt) {
  const n = Math.round((1 - lt.L) * 10);
  if (!vignette || vignetteN !== n) {
    vignette = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
    vignette.addColorStop(0, 'rgba(40,10,40,0)'); vignette.addColorStop(1, `rgba(${n > 5 ? '8,3,16' : '40,14,40'},${0.4 + n * 0.03})`);
    vignetteN = n;
  }
  g.fillStyle = vignette; g.fillRect(0, 0, W, H);
}

/* Capa iluminada: dibuja algo (el perro…) y lo tiñe según la luz del momento */
let litCanvas = null;
function drawLitLayer(lt, fn) {
  const night = 1 - lt.L;
  const amt = Math.max(night * 0.55, lt.over * 0.12 * lt.L + lt.twi * 0.15);
  if (amt < 0.03) { fn(); return; }
  if (!litCanvas || litCanvas.width !== cv.width || litCanvas.height !== cv.height) { litCanvas = document.createElement('canvas'); litCanvas.width = cv.width; litCanvas.height = cv.height; }
  const c = litCanvas.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, litCanvas.width, litCanvas.height);
  c.setTransform(scale, 0, 0, scale, 0, 0);
  withCtx(c, fn);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-atop';
  const tint = lt.L < 0.5 ? [30, 18, 62] : lt.twi > 0.3 ? [190, 70, 70] : [104, 100, 128];
  c.fillStyle = rgbStr(tint, amt); c.fillRect(0, 0, litCanvas.width, litCanvas.height);
  c.globalCompositeOperation = 'source-over';
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(litCanvas, 0, 0); g.restore();
}

/* Escenario de carrera (para el minijuego de agility): fondo con desplazamiento */
let runCache = null, runKey = '';
function drawRunnerScene(lt, t, scroll) {
  const st = sceneState();
  const key = st.season + st.snow + cv.width + lt.mul.map(v => Math.round(v / 10)).join(',');
  if (key !== runKey) {
    runKey = key;
    const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = Math.round(w * scale); c.height = Math.round(h * scale); const cx = c.getContext('2d'); cx.setTransform(scale, 0, 0, scale, 0, 0); withCtx(cx, fn); return c; };
    const P = PAL[st.season];
    const far = mk(W, H, () => { drawMountains(st); drawHills(st, P); });
    const tree = mk(120, 170, () => { g.translate(4, -28); drawTree(st, P); });
    const lit = c => {
      const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const x = o.getContext('2d');
      x.drawImage(c, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = rgbStr(lt.mul); x.fillRect(0, 0, o.width, o.height);
      x.globalCompositeOperation = 'destination-in'; x.drawImage(c, 0, 0); return o;
    };
    runCache = { far: lit(far), tree: lit(tree), P, st };
  }
  drawSky(lt, t);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(runCache.far, -(((scroll * 0.08) % 40)) * scale, 0);
  g.restore();
  // árboles en plano medio (parallax)
  const span = 150;
  for (let i = -1; i < 4; i++) {
    const x = i * span - ((scroll * 0.45) % span) + 20;
    g.drawImage(runCache.tree, x, 104, 66, 94);
  }
  // valla
  const fence = rgbStr(mixRgb([94, 63, 56], lt.mul, 0.3));
  path(() => { g.rect(0, 176, W, 3); g.rect(0, 186, W, 3); }, fence, INK, 1);
  for (let i = 0; i < 30; i++) { const x = i * 14 - ((scroll * 0.8) % 14); path(() => { g.moveTo(x, 196); g.lineTo(x, 172); g.lineTo(x + 3, 168); g.lineTo(x + 6, 172); g.lineTo(x + 6, 196); g.closePath(); }, fence, INK, 1); }
  // suelo
  const gr = runCache.st.snow ? ['#f6f9fd', '#d5e1ee'] : runCache.P.grass;
  g.fillStyle = linear(0, GROUND - 8, 0, H, [[0, rgbStr(mixRgb(hexRgb(gr[0]), [0, 0, 0], (1 - lt.L) * 0.6))], [1, rgbStr(mixRgb(hexRgb(gr[1]), [0, 0, 0], (1 - lt.L) * 0.6))]]);
  g.fillRect(0, GROUND - 6, W, H);
  line(0, GROUND - 6, W, GROUND - 6, INK, 1.4);
  for (let i = 0; i < 26; i++) {
    const x = ((i * 53 - scroll) % (W + 40) + W + 40) % (W + 40) - 20, y = GROUND + (i * 17) % 30;
    for (const dx of [-2, 0, 2]) line(x + dx * 0.5, y, x + dx * 1.3, y - 5, rgbStr(mixRgb(hexRgb(runCache.P.tuft[i % 2]), [0, 0, 0], (1 - lt.L) * 0.6)), 1);
  }
}
