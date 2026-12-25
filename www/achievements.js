'use strict';
/* =========================================================
   Pupkin — logros secretos.
   Los contadores viven en S.stats (bump() y cared() en game.js); aquí se
   comprueba qué se ha cumplido, se dan los premios y se pinta la lista.
   ========================================================= */
const HINT_PRICE = 100;
const st = k => S.stats[k] || 0;
const ownedCount = tab => SHOP[tab].filter(i => S.owned[i.id]).length;

// [id, icono, nombre, descripción, objetivo, valor actual, monedas, regalo]
const ACHIEVEMENTS = [
  ['pets1', '🤚', 'Mano suave', 'Acaricia a tu perro {n} veces.', 100, () => st('pets'), 20],
  ['pets2', '💗', 'Manos de seda', 'Acaricia a tu perro {n} veces.', 1000, () => st('pets'), 100],
  ['pets3', '💖', 'Caricias infinitas', 'Acaricia a tu perro {n} veces.', 10000, () => st('pets'), 500],
  ['day1', '🚶', 'Buen paseo', 'Camina {n} pasos en un solo día.', 3000, () => st('bestDay'), 30],
  ['day2', '🥾', 'Patas incansables', 'Camina {n} pasos en un solo día.', 10000, () => st('bestDay'), 100],
  ['day3', '🏃', 'Maratón perruno', 'Camina {n} pasos en un solo día.', 20000, () => st('bestDay'), 250],
  ['steps1', '🗺️', 'Trotamundos', 'Camina {n} pasos en total.', 50000, () => st('steps'), 100],
  ['steps2', '🐚', 'Camino de Santiago', 'Camina {n} pasos en total.', 250000, () => st('steps'), 300],
  ['steps3', '🌍', 'Un millón de pasos', 'Camina {n} pasos en total.', 1000000, () => st('steps'), 1000, 'laurel'],
  ['care1', '📅', 'Una semana juntos', 'Cuida a tu perro {n} días seguidos.', 7, careStreak, 50],
  ['care2', '🌟', 'Quincena de oro', 'Cuida a tu perro {n} días seguidos.', 15, careStreak, 100],
  ['care3', '🏅', 'Un mes sin fallar', 'Cuida a tu perro {n} días seguidos.', 30, careStreak, 250, 'medalla'],
  ['care4', '🎖️', 'Medio año a tu lado', 'Cuida a tu perro {n} días seguidos.', 182, careStreak, 1000],
  ['care5', '👑', 'Un año de amor', 'Cuida a tu perro {n} días seguidos.', 365, careStreak, 3000, 'capa_leyenda'],
  ['meals1', '🍳', 'Chef canino', 'Dale de comer {n} veces.', 100, () => st('meals'), 40],
  ['meals2', '👨‍🍳', 'Tres estrellas Guau', 'Dale de comer {n} veces.', 1000, () => st('meals'), 250],
  ['baths', '🛁', 'Limpio como una patena', 'Báñalo {n} veces.', 50, () => st('baths'), 80],
  ['poops1', '🧹', 'Servicio de limpieza', 'Recoge {n} cacas.', 100, () => st('poops'), 60],
  ['poops2', '💩', 'Leyenda de la pala', 'Recoge {n} cacas.', 1000, () => st('poops'), 400],
  ['cures', '🩺', 'Veterinario de guardia', 'Cúralo {n} veces.', 10, () => st('cures'), 60],
  ['games1', '🎮', 'Jugón', 'Juega {n} minijuegos.', 50, () => S.games || 0, 60],
  ['games2', '🕹️', 'Leyenda del recreo', 'Juega {n} minijuegos.', 500, () => S.games || 0, 400],
  ['learn', '🎓', 'Matrícula de honor', 'Enséñale todos los trucos.', TRICKS.length, () => learnedTricks().length, 300],
  ['tricks', '🎪', 'Artista de circo', 'Pídele {n} trucos.', 300, () => st('tricks'), 150],
  ['lvl1', '🐕', 'Perro mayor de edad', 'Llega al nivel {n}.', 12, () => S.level || 0, 50],
  ['lvl2', '👓', 'Sabio de cuatro patas', 'Llega al nivel {n}.', 25, () => S.level || 0, 150],
  ['lvl3', '🐉', 'Leyenda viva', 'Llega al nivel {n}.', 50, () => S.level || 0, 500],
  ['rich1', '🐖', 'Hucha llena', 'Ten {n} monedas a la vez.', 1000, () => S.coins, 50],
  ['rich2', '💰', 'Magnate del hueso', 'Ten {n} monedas a la vez.', 10000, () => S.coins, 500],
  ['spent1', '🛍️', 'Mejor cliente', 'Gasta {n} monedas.', 2000, () => st('spent'), 100],
  ['spent2', '💸', 'Tirar la casa por la ventana', 'Gasta {n} monedas.', 25000, () => st('spent'), 1000],
  ['wear1', '👕', 'Fondo de armario', 'Reúne {n} prendas de ropa.', 10, () => ownedCount('wear'), 60],
  ['wear2', '🕴️', 'Icono de la moda', 'Reúne {n} prendas de ropa.', 30, () => ownedCount('wear'), 400],
  ['toys', '🧸', 'Rey de los juguetes', 'Ten todos los juguetes.', TOY_IDS.length, () => ownedCount('toys'), 200],
  ['castle', '🏰', 'Su castillo, sus reglas', 'Compra el castillo.', 1, () => +!!S.owned.castillo, 1000],
  ['photo1', '📷', 'Fotógrafo aficionado', 'Haz {n} fotos.', 10, () => S.photos || 0, 40],
  ['photo2', '📸', 'Paparazzi', 'Haz {n} fotos.', 100, () => S.photos || 0, 200],
  ['friend', '🐾', 'Amigos del parque', 'Queda con un amigo en el parque.', 1, () => +together(), 60],
  ['litter', '🍼', 'Familia numerosa', 'Ten una camada de cachorros.', 1, () => st('litters'), 100],
  ['soul', '💞', 'Almas gemelas', 'Consigue el 100 de afinidad.', 100, () => Math.floor(S.affinity || 0), 100],
  ['rescue', '❤️‍🩹', 'Segunda oportunidad', 'Recupera hasta 60 la afinidad de un perro que pensaba en irse.', 1, () => +(S.stats.lowDog === S.born && S.affinity >= 60), 150],
  ['night', '🦉', 'Insomnio', 'Acarícialo entre las 3 y las 5 de la madrugada.', 1, () => st('nightPets'), 50],
  ['storm', '⛈️', 'Valientes bajo el trueno', 'Acarícialo {n} veces durante una tormenta.', 10, () => st('stormPets'), 80],
  ['rain', '☔', 'Cantando bajo la lluvia', 'Camina {n} pasos bajo la lluvia.', 1000, () => st('rainSteps'), 100],
  ['xmas', '🎅', 'Noche de paz', 'Cuídalo el día de Navidad con un gorro de Papá Noel.', 1, () => +(caredOn(12, 25) && S.equip.head === 'gorro_navidad'), 100],
  ['newyear', '🎆', 'Año nuevo, perro feliz', 'Cuídalo el día de Año Nuevo.', 1, () => +caredOn(1, 1), 100],
  ['outfit', '🎩', 'De punta en blanco', 'Vístelo de los pies a la cabeza: collar, abrigo y complemento.', 3, () => ['collar', 'coat', 'head'].filter(s => S.equip[s]).length, 50],
  ['age', '🎂', 'Cien días contigo', 'Vive {n} días con el mismo perro.', 100, () => Math.floor((Date.now() - S.born) / 864e5), 300],
  ['all', '🏆', 'Leyenda de Pupkin', 'Consigue todos los demás logros.', 48, () => ACHIEVEMENTS.filter(a => a.id !== 'all' && S.ach[a.id]).length, 5000],
].map(([id, icon, name, desc, goal, value, coins, gift]) => ({ id, icon, name, desc, goal, value, coins, gift }));

// ¿es hoy ese día y ya lo has cuidado?
function caredOn(mo, d) { const m = madrid(); return m.mo === mo && m.d === d && S.stats.careDay === dayNum(); }
const fmtN = n => n.toLocaleString(LANG);
const achDesc = a => tx(a.desc, { n: fmtN(a.goal) });

/* --- Comprobación --- */
const achQueue = [];
let achShowing = false;
function checkAchievements() {
  if (!S || !hasDog() || S.stage === 0 || document.hidden) return;
  if (S.affinity < 15 && S.level > 1) S.stats.lowDog = S.born; // pensaba en irse
  let any = false;
  for (const a of ACHIEVEMENTS) {
    if (S.ach[a.id] || !(a.value() >= a.goal)) continue;
    S.ach[a.id] = Date.now(); any = true;
    S.coins += a.coins;
    if (a.gift) S.owned[a.gift] = true;
    achQueue.push(a);
  }
  if (any) { save(); updateUI(); if (!$('#trophies').classList.contains('hidden')) renderTrophies(); }
  if (!MG && !T.running) showNextAch(); // sin tapar un minijuego
}
function showNextAch() {
  if (achShowing || !achQueue.length) return;
  achShowing = true;
  const a = achQueue.shift(), el = $('#achPop');
  el.querySelector('.ic').textContent = a.icon;
  el.querySelector('b').textContent = tx('¡Logro descubierto: {name}!', { name: tx(a.name) });
  el.querySelector('small').textContent = `${achDesc(a)} +${fmtN(a.coins)} 🪙${a.gift ? ' · 🎁 ' + tx('Regalo: {item}', { item: ITEM[a.gift].name }) : ''}`;
  el.classList.add('show');
  sfx('evolve'); burst('star', 14);
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => { achShowing = false; }, 600); }, 4200);
}

/* --- Lista --- */
function renderTrophies() {
  const got = ACHIEVEMENTS.filter(a => S.ach[a.id]);
  $('#trophyInfo').textContent = tx('Has descubierto {n} de {m} logros · 🔥 Racha: {d} días', { n: got.length, m: ACHIEVEMENTS.length, d: careStreak() });
  const card = (cls, icon, name, desc, right) => `<div class="trophy${cls}"><span class="ic">${icon}</span><span class="txt"><b>${name}</b><small>${desc}</small></span><span class="rw">${right}</span></div>`;
  const hinted = ACHIEVEMENTS.filter(a => !S.ach[a.id] && S.hints[a.id]);
  const secret = ACHIEVEMENTS.filter(a => !S.ach[a.id] && !S.hints[a.id]);
  $('#trophyList').innerHTML =
    got.sort((a, b) => S.ach[b.id] - S.ach[a.id]).map(a => card('', a.icon, tx(a.name), achDesc(a), `+${fmtN(a.coins)} 🪙`)).join('') +
    hinted.map(a => card(' locked', '🔍', tx('Pista'), achDesc(a), `${fmtN(Math.min(a.goal, Math.max(0, a.value() || 0)))} / ${fmtN(a.goal)}`)).join('') +
    secret.map(() => card(' locked', '🔒', tx('Logro secreto'), tx('Sigue cuidando a tu perro para descubrirlo.'), '???')).join('');
  $('#btnHint').textContent = `🔍 ${tx('Comprar una pista')} · ${HINT_PRICE} 🪙`;
  $('#btnHint').disabled = !secret.length || S.coins < HINT_PRICE;
}
function buyHint() {
  const secret = ACHIEVEMENTS.filter(a => !S.ach[a.id] && !S.hints[a.id] && a.id !== 'all');
  const a = secret[Math.floor(Math.random() * secret.length)] || ACHIEVEMENTS.find(x => x.id === 'all' && !S.ach.all && !S.hints.all);
  if (!a || S.coins < HINT_PRICE) return;
  S.coins -= HINT_PRICE; bump('spent', HINT_PRICE);
  S.hints[a.id] = true;
  sfx('coin'); save(); updateUI(); renderTrophies();
  const el = $('#trophyList .trophy.locked'); if (el) el.scrollIntoView({ block: 'nearest' });
}

$('#btnTrophies').onclick = () => { if (!S) return; sfx('click'); $('#menu').classList.add('hidden'); $('#trophies').classList.remove('hidden'); renderTrophies(); };
$('#btnCloseTrophies').onclick = () => $('#trophies').classList.add('hidden');
$('#btnHint').onclick = buyHint;
setInterval(checkAchievements, 1000);
