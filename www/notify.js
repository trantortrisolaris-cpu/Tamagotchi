'use strict';
/* =========================================================
   Pupkin — avisos en el móvil (solo en la app de Android).
   Al salir de la app se simulan los próximos días con stepSim() sobre una
   copia de la partida y se programan notificaciones locales para cuando el
   perro tenga hambre, enferme, se aburra… Al volver se cancelan todas.
   ========================================================= */
const NOTIF_KEY = 'huellitas-notif'; // 'on' | 'off' | sin decidir
const NOTIF_CHANNEL = 'cuidados';
const NATIVE_NOTIF = !!(window.Capacitor && typeof window.Capacitor.nativePromise === 'function' &&
  (window.Capacitor.PluginHeaders || []).some(h => h.name === 'LocalNotifications'));
const notifCall = (method, args = {}) => window.Capacitor.nativePromise('LocalNotifications', method, args);
let notifGranted = false;

const HOUR = 3600e3;
const NOTIF_DAYS = 7;                    // hasta dónde se mira
const NOTIF_GAP = 4 * HOUR;              // separación mínima entre avisos
const QUIET_FROM = 22, QUIET_TO = 8;     // horas de silencio (hora del móvil)

// de más a menos importante: si coinciden varios, manda el título del primero
const NOTICES = {
  gone:     ['🐾', '{name} se ha ido…', 'Pasó demasiado tiempo sin que nadie lo cuidara.'],
  last:     ['💔', '¡{name} está a punto de irse!', 'Es tu última oportunidad: se irá en unas horas.'],
  leaving:  ['⚠️', '{name} está pensando en irse', 'Siente que no le haces caso. Aún estás a tiempo: ¡cuídalo!'],
  weak:     ['❤️‍🩹', '{name} está muy débil', 'Le queda poca salud. ¡Necesita que lo cuides!'],
  sick:     ['🤒', '{name} está enfermo', 'Necesita su medicina 💊 para curarse.'],
  starving: ['🍖', '{name} está muerto de hambre', 'Lleva horas sin comer y empieza a perder salud.'],
  hungry:   ['🍖', '{name} tiene hambre', 'Su cuenco está vacío. ¿Le pones algo de comer?'],
  sad:      ['😢', '{name} está triste', 'Se aburre. ¡Le encantaría jugar contigo!'],
  dirty:    ['🛁', '{name} necesita un baño', 'Está todo sucio: si no lo limpias, enfermará.'],
  miss:     ['💞', '{name} te echa de menos', 'Hace días que no os veis. ¿Vienes a verlo?'],
};
const NOTICE_ORDER = Object.keys(NOTICES);

/* --- Previsión: cuándo empezará cada problema si nadie abre la app --- */
function forecast(now = Date.now()) {
  const events = [];
  if (!hasDog() || S.stage === 0) return events;
  const real = S;
  S = JSON.parse(JSON.stringify(real));
  try {
    const found = {};
    const mark = (kind, ts) => { if (!found[kind]) { found[kind] = true; events.push({ kind, at: ts }); } };
    const check = ts => {
      if (S.hunger <= 0) mark('starving', ts); else if (S.hunger < 30) mark('hungry', ts);
      if (S.sick) mark('sick', ts);
      if (S.happy < 25) mark('sad', ts);
      if (S.hygiene < 20 || S.poops >= 3) mark('dirty', ts);
      if (S.health < 30) mark('weak', ts);
    };
    check(now + 3 * HOUR); // lo que ya le pasa al salir se recuerda al cabo de un rato
    const step = 5, end = now + NOTIF_DAYS * 24 * HOUR;
    for (let ts = now + step * 60e3; ts <= end; ts += step * 60e3) {
      stepSim(step, ts, now, false);
      if (wantsToLeave(ts)) {
        const late = events.findIndex(e => e.kind === 'weak' && e.at > ts - 24 * HOUR);
        if (late >= 0) events.splice(late, 1); // ya se avisa de que se va
        events.push({ kind: 'leaving', at: Math.max(now, ts - 24 * HOUR), limit: ts }, { kind: 'last', at: Math.max(now, ts - 8 * HOUR), limit: ts }, { kind: 'gone', at: ts });
        break;
      }
      check(ts);
    }
    mark('miss', now + 48 * HOUR);
  } finally { S = real; }
  return events;
}

/* --- Agenda: respeta el silencio nocturno, separa los avisos y agrupa los que coinciden --- */
function atHour(ts, h, mi, addDays = 0) { const d = new Date(ts); d.setDate(d.getDate() + addDays); d.setHours(h, mi, 0, 0); return d.getTime(); }
function outOfQuiet(ts, limit) {
  const h = new Date(ts).getHours();
  if (h < QUIET_FROM && h >= QUIET_TO) return ts;
  const morning = atHour(ts, QUIET_TO, 5, h >= QUIET_FROM ? 1 : 0);
  // si por la mañana ya sería tarde, se avisa la noche anterior
  return limit && morning > limit - 2 * HOUR ? atHour(ts, QUIET_FROM - 1, 30, h >= QUIET_FROM ? 0 : -1) : morning;
}
function planNotices(events, now = Date.now()) {
  const soonest = now + 0.5 * HOUR;
  const list = events.map(e => ({ kind: e.kind, at: outOfQuiet(Math.max(e.at, soonest), e.limit) }))
    .filter(e => e.at > now).sort((a, b) => a.at - b.at);
  const plan = [];
  for (const e of list) {
    const last = plan[plan.length - 1];
    if (last && e.at <= last.at) { last.kinds.push(e.kind); continue; }
    const at = last ? outOfQuiet(Math.max(e.at, last.at + NOTIF_GAP)) : e.at;
    plan.push({ at, kinds: [e.kind] });
  }
  for (const n of plan) {
    n.kinds.sort((a, b) => NOTICE_ORDER.indexOf(a) - NOTICE_ORDER.indexOf(b));
    if (n.kinds[0] === 'gone') n.kinds = ['gone'];
    if (n.kinds.includes('last')) n.kinds = n.kinds.filter(k => k !== 'leaving');
    if (n.kinds.includes('starving')) n.kinds = n.kinds.filter(k => k !== 'hungry');
  }
  return plan;
}
function noticeText(kinds) {
  const p = { name: displayName() };
  const title = k => `${NOTICES[k][0]} ${tx(NOTICES[k][1], p)}`;
  // el resto de problemas, en líneas aparte
  return { title: title(kinds[0]), body: [tx(NOTICES[kinds[0]][2], p)].concat(kinds.slice(1, 4).map(title)).join('\n') };
}

/* --- Android --- */
const notifOn = () => NATIVE_NOTIF && notifGranted && localStorage.getItem(NOTIF_KEY) === 'on';
const quietly = p => p.catch(() => {});
function clearNotices() {
  if (!NATIVE_NOTIF) return;
  quietly(notifCall('cancelAll'));
  quietly(notifCall('removeAllDeliveredNotifications'));
}
// Sin await: al ir a segundo plano Android puede congelar la página en cualquier momento.
function scheduleNotices() {
  if (!notifOn() || !S) return;
  const plan = planNotices(forecast());
  quietly(notifCall('cancelAll'));
  if (!plan.length) return;
  quietly(notifCall('schedule', {
    notifications: plan.map((n, i) => {
      const { title, body } = noticeText(n.kinds);
      return {
        id: 100 + i, title, body, largeBody: body, channelId: NOTIF_CHANNEL,
        // hora aproximada: así no hace falta el permiso especial de «alarmas exactas»
        isExactNotification: false,
        schedule: { at: new Date(n.at).toISOString(), allowWhileIdle: true },
      };
    }),
  }));
}
function createNotifChannel() {
  return quietly(notifCall('createChannel', { id: NOTIF_CHANNEL, name: tx('Avisos'), importance: 3, visibility: 1 }));
}
async function enableNotices() {
  let ok = false;
  try { ok = (await notifCall('requestPermissions')).display === 'granted'; } catch (e) { /* sin permiso */ }
  notifGranted = ok;
  localStorage.setItem(NOTIF_KEY, ok ? 'on' : 'off');
  if (ok) createNotifChannel();
  else toast(tx('Android no permite los avisos. Actívalos en Ajustes → Aplicaciones → Pupkin → Notificaciones.'), 5000);
  updateNotifButton();
}
function updateNotifButton() {
  $('#btnNotif').textContent = notifOn() ? '🔔 ' + tx('Avisos en el móvil: activados') : '🔕 ' + tx('Avisos en el móvil: desactivados');
}
async function checkNotifPermission() {
  try { notifGranted = (await notifCall('checkPermissions')).display === 'granted'; } catch (e) { notifGranted = false; }
  updateNotifButton();
}
// se pregunta una sola vez, con el perro ya despierto y sin interrumpir nada
function offerNotices() {
  if (localStorage.getItem(NOTIF_KEY) || !hasDog() || S.stage === 0 || panel !== 'actions' || MG || document.hidden) return;
  if (document.querySelector('.overlay:not(.hidden)')) return;
  $('#notifText').textContent = tx('¿Quieres que {name} te avise en el móvil cuando tenga hambre, esté enfermo o se sienta solo? Por la noche no te molestará.', { name: displayName() });
  $('#notifAsk').classList.remove('hidden');
}

if (NATIVE_NOTIF) {
  $('#btnNotif').classList.remove('hidden');
  $('#btnNotif').onclick = () => {
    if (notifOn()) { localStorage.setItem(NOTIF_KEY, 'off'); clearNotices(); updateNotifButton(); } else enableNotices();
  };
  $('#btnNotifYes').onclick = () => { $('#notifAsk').classList.add('hidden'); enableNotices(); };
  $('#btnNotifNo').onclick = () => { $('#notifAsk').classList.add('hidden'); localStorage.setItem(NOTIF_KEY, 'off'); updateNotifButton(); };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) scheduleNotices(); else { clearNotices(); checkNotifPermission(); }
  });
  clearNotices();
  checkNotifPermission().then(() => { if (notifOn()) createNotifChannel(); });
  setInterval(offerNotices, 5000);
}
