'use strict';
/* =========================================================
   Pupkin — cámara y álbum de fotos.
   El botón 📷 de la escena saca una foto (estilo polaroid, con un pie
   que cuenta qué estaba pasando: en casa, jugando, en el parque con
   amigos…). Las fotos se guardan en el móvil (IndexedDB) y se ven en
   el álbum 🖼️.
   ========================================================= */

const ALBUM_MAX = 150;

/* ---------------- Almacén (IndexedDB) ---------------- */
const PHOTO_DB = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((ok, ko) => {
      const rq = indexedDB.open('pupkin-album', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true });
      rq.onsuccess = () => { this.db = rq.result; ok(this.db); };
      rq.onerror = () => ko(rq.error);
    });
  },
  async run(mode, fn) {
    const db = await this.open();
    return new Promise((ok, ko) => {
      const tr = db.transaction('photos', mode);
      const r = fn(tr.objectStore('photos'));
      tr.oncomplete = () => ok(r && 'result' in r ? r.result : undefined);
      tr.onerror = () => ko(tr.error);
    });
  },
  add(p) { return this.run('readwrite', st => st.add(p)); },
  all() { return this.run('readonly', st => st.getAll()); },
  del(id) { return this.run('readwrite', st => st.delete(id)); },
  keys() { return this.run('readonly', st => st.getAllKeys()); },
};

/* ---------------- ¿Qué está pasando? (pie de foto) ---------------- */
function photoContext() {
  const name = displayName();
  if (MG && MG.duo) {
    const others = MG.players.filter(p => !p.mine).map(p => p.P.n);
    return { kind: 'park', icon: '⚽', text: tx('{name} jugando a la pelota en el parque con {friends}', { name, friends: namesList(others) }) };
  }
  if (MG) {
    const gm = typeof GAME !== 'undefined' && GAME[MG.id];
    return { kind: 'game', icon: '🎾', text: gm ? tx('{name} jugando a «{game}»', { name, game: tx(gm.name) }) : tx('{name} jugando', { name }) };
  }
  if (typeof together === 'function' && together()) {
    return { kind: 'park', icon: '🐾', text: tx('{name} en el parque con {friends}', { name, friends: namesList(peerList().map(p => p.P.n)) }) };
  }
  if (A.trick && TRICK[A.trick.id]) return { kind: 'trick', icon: '🎪', text: tx('{name} haciendo «{trick}»', { name, trick: tx(TRICK[A.trick.id].name) }) };
  if (S.walk || panel === 'walk') return { kind: 'walk', icon: '🚶', text: tx('{name} de paseo', { name }) };
  if (S.sleeping) return { kind: 'home', icon: '💤', text: tx('{name} durmiendo', { name }) };
  return { kind: 'home', icon: '🏡', text: tx('{name} en casa', { name }) };
}
function photoDate(ts) {
  const loc = { es: 'es-ES', en: 'en-GB', fr: 'fr-FR', it: 'it-IT', pt: 'pt-PT', de: 'de-DE' }[LANG] || 'es-ES';
  try { return new Date(ts).toLocaleString(loc, { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  catch (e) { return new Date(ts).toLocaleString(); }
}

/* ---------------- Sacar la foto ---------------- */
let shooting = false;
function takePhoto() {
  if (shooting) return;
  if (!hasDog() || S.stage === 0) { toast(tx('Primero despierta a tu cachorro.')); return; }
  shooting = true;
  // el disparo: destello y «clic» de cámara
  const fl = $('#camFlash');
  fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
  tone(2200, 0.025, 0, 'square', 0.05); tone(1100, 0.05, 0.05, 'square', 0.05);
  const ctx = photoContext(), ts = Date.now();
  // polaroid: la escena tal cual se ve, con marco y pie de foto
  const PW = 640, PH = 480, M = 22, CAP = 74;
  const c = document.createElement('canvas');
  c.width = PW + M * 2; c.height = PH + M + CAP;
  const x = c.getContext('2d');
  x.fillStyle = '#f4ead6'; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(cv, 0, 0, cv.width, cv.height, M, M, PW, PH);
  x.strokeStyle = '#160e14'; x.lineWidth = 3; x.strokeRect(M, M, PW, PH);
  x.fillStyle = '#160e14'; x.textAlign = 'center';
  x.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  let line = `${ctx.icon} ${ctx.text}`;
  while (x.measureText(line).width > PW && line.length > 10) line = line.slice(0, -2);
  if (line !== `${ctx.icon} ${ctx.text}`) line += '…';
  x.fillText(line, c.width / 2, PH + M + 32);
  x.font = '16px "Trebuchet MS", Verdana, sans-serif'; x.fillStyle = '#6b5a58';
  const wx = typeof WX !== 'undefined' && WX.ok ? ` · ${Math.round(WX.temp)}°` : '';
  x.fillText(`${photoDate(ts)} · Madrid${wx}`, c.width / 2, PH + M + 58);
  c.toBlob(async blob => {
    try {
      if (!blob) throw new Error('sin imagen');
      await PHOTO_DB.add({ ts, kind: ctx.kind, text: ctx.text, blob });
      const keys = await PHOTO_DB.keys();
      for (const k of keys.slice(0, Math.max(0, keys.length - ALBUM_MAX))) await PHOTO_DB.del(k); // las más antiguas
      S.photos = (S.photos || 0) + 1;
      if (S.photos === 1) { S.coins += 5; toast('📸 ' + tx('¡Primera foto para el álbum! +5 🪙'), 3000); }
      else toast('📸 ' + tx('Foto guardada en el álbum'), 1800);
      happyFor(1200);
      save(); updateUI();
    } catch (e) {
      toast(tx('No se ha podido guardar la foto.'), 2500);
    }
    shooting = false;
  }, 'image/jpeg', 0.86);
}

/* ---------------- El álbum ---------------- */
let albumPhotos = [], albumUrls = [], viewIdx = -1;
function freeUrls() { for (const u of albumUrls) URL.revokeObjectURL(u); albumUrls = []; }
async function openAlbum() {
  for (const id of ['#menu']) $(id).classList.add('hidden');
  $('#album').classList.remove('hidden');
  $('#photoView').classList.add('hidden');
  await renderAlbum();
}
async function renderAlbum() {
  freeUrls();
  try { albumPhotos = (await PHOTO_DB.all()).sort((a, b) => b.ts - a.ts); }
  catch (e) { albumPhotos = []; }
  const grid = $('#albumGrid');
  grid.textContent = '';
  $('#albumCount').textContent = albumPhotos.length
    ? tx('{n} fotos', { n: albumPhotos.length })
    : tx('Aún no hay fotos. Pulsa 📷 en la pantalla para sacar una: en casa, jugando o en el parque con tus amigos.');
  albumPhotos.forEach((p, i) => {
    const u = URL.createObjectURL(p.blob); albumUrls.push(u);
    const b = document.createElement('button');
    b.className = 'thumb'; b.dataset.i = i;
    const img = document.createElement('img'); img.src = u; img.alt = p.text; img.loading = 'lazy';
    b.appendChild(img);
    grid.appendChild(b);
  });
}
function showPhoto(i) {
  if (i < 0 || i >= albumPhotos.length) return;
  viewIdx = i;
  const p = albumPhotos[i];
  $('#photoImg').src = albumUrls[i];
  $('#photoCap').textContent = `${p.text} · ${photoDate(p.ts)}`;
  $('#photoPrev').disabled = i === 0;
  $('#photoNext').disabled = i === albumPhotos.length - 1;
  $('#photoView').classList.remove('hidden');
}
async function deletePhoto() {
  const p = albumPhotos[viewIdx];
  if (!p || !confirm(tx('¿Borrar esta foto?'))) return;
  await PHOTO_DB.del(p.id);
  $('#photoView').classList.add('hidden');
  await renderAlbum();
}
// En el APK se comparte con el plugin nativo SharePhoto: el WebView de Android
// no tiene navigator.share ni descarga enlaces blob:
const NATIVE_SHARE = !!(window.Capacitor && typeof window.Capacitor.nativePromise === 'function' &&
  (window.Capacitor.PluginHeaders || []).some(h => h.name === 'SharePhoto'));
const blobToBase64 = blob => new Promise((ok, ko) => {
  const r = new FileReader();
  r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1));
  r.onerror = () => ko(r.error);
  r.readAsDataURL(blob);
});
async function sharePhoto() {
  const p = albumPhotos[viewIdx];
  if (!p) return;
  if (NATIVE_SHARE) {
    try { await window.Capacitor.nativePromise('SharePhoto', 'share', { data: await blobToBase64(p.blob), text: p.text }); }
    catch (e) { toast(tx('No se ha podido compartir la foto.'), 2500); }
    return;
  }
  const file = new File([p.blob], `pupkin-${p.ts}.jpg`, { type: 'image/jpeg' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Pupkin', text: p.text }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  // si no se puede compartir, se descarga
  const a = document.createElement('a');
  a.href = albumUrls[viewIdx]; a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
}

function bindAlbum() {
  $('#camBtn').onclick = e => { e.stopPropagation(); takePhoto(); };
  $('#albumBtn').onclick = e => { e.stopPropagation(); sfx('click'); openAlbum(); };
  $('#btnAlbum').onclick = () => { sfx('click'); openAlbum(); };
  $('#albumGrid').onclick = e => { const b = e.target.closest('.thumb'); if (b) showPhoto(+b.dataset.i); };
  $('#btnCloseAlbum').onclick = () => { $('#album').classList.add('hidden'); freeUrls(); };
  $('#photoClose').onclick = () => $('#photoView').classList.add('hidden');
  $('#photoPrev').onclick = () => showPhoto(viewIdx - 1);
  $('#photoNext').onclick = () => showPhoto(viewIdx + 1);
  $('#photoDel').onclick = deletePhoto;
  $('#photoShare').onclick = sharePhoto;
  // deslizar el dedo en la foto para pasar a la siguiente
  let sx = null;
  $('#photoImg').addEventListener('pointerdown', e => { sx = e.clientX; });
  $('#photoImg').addEventListener('pointerup', e => {
    if (sx === null) return;
    const d = e.clientX - sx; sx = null;
    if (Math.abs(d) > 40) showPhoto(viewIdx + (d < 0 ? 1 : -1));
  });
}
bindAlbum();
