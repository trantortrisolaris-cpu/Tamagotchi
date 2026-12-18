'use strict';
/* =========================================================
   Huellitas — catálogo de la tienda
   ========================================================= */

const SHOP = {
  food: [
    { id: 'galletas', icon: '🍪', name: 'Galletas', price: 4, desc: 'Un capricho: alegra y suma algo de afinidad.',
      fx: { hunger: 6, happy: 12, aff: 1, health: -1, xp: 2 } },
    { id: 'premium', icon: '🥫', name: 'Pienso premium', price: 10, desc: 'Más nutritivo y sabroso. +Salud, más afinidad.',
      fx: { hunger: 35, happy: 8, aff: 2.5, health: 3, xp: 6 } },
    { id: 'casera', icon: '🍲', name: 'Comida casera', price: 20, desc: 'Pollo con arroz hecho por ti. ¡Lo que más le gusta!',
      fx: { hunger: 45, happy: 18, aff: 5, health: 5, xp: 8 } },
    { id: 'pastel', icon: '🎂', name: 'Pastel para perros', price: 12, desc: 'Para ocasiones especiales. No abuses.',
      fx: { hunger: 35, happy: 22, aff: 2, health: -8, hygiene: -5, fitness: -4, xp: 3 } },
  ],
  wear: [
    { id: 'collar_rojo', slot: 'collar', icon: '🔴', name: 'Collar rojo', price: 25, gear: { kind: 'plain', color: '#e63946' } },
    { id: 'collar_azul', slot: 'collar', icon: '🔵', name: 'Collar azul', price: 25, gear: { kind: 'plain', color: '#3a86ff' } },
    { id: 'collar_chapa', slot: 'collar', icon: '💚', name: 'Collar con chapa', price: 50, gear: { kind: 'tag', color: '#2a9d8f' } },
    { id: 'collar_cuero', slot: 'collar', icon: '🟤', name: 'Collar de cuero con tachuelas', price: 60, gear: { kind: 'studs', color: '#6b3f22' } },
    { id: 'collar_oro', slot: 'collar', icon: '🔔', name: 'Collar dorado con cascabel', price: 120, gear: { kind: 'bell', color: '#c9a227' } },
    { id: 'abrigo', slot: 'coat', icon: '🧥', name: 'Abrigo de cuadros', price: 90, warm: true, desc: 'Abriga cuando hace frío en Madrid.', gear: { kind: 'plaid', color: '#b02a2a' } },
    { id: 'plumas', slot: 'coat', icon: '🥶', name: 'Plumífero', price: 130, warm: true, rain: true, desc: 'Abriga y protege de la lluvia.', gear: { kind: 'puffer', color: '#3a6fb0' } },
    { id: 'chubasquero', slot: 'coat', icon: '🌂', name: 'Chubasquero', price: 70, rain: true, desc: 'No se pone perdido de barro cuando llueve.', gear: { kind: 'rain', color: '#f4c430' } },
    { id: 'jersey', slot: 'coat', icon: '🎄', name: 'Jersey navideño', price: 70, warm: true, desc: 'Calentito y muy festivo.', gear: { kind: 'xmas', color: '#2f7a3f' } },
    { id: 'gorro_navidad', slot: 'head', icon: '🎅', name: 'Gorro de Papá Noel', price: 45, gear: { kind: 'santa' } },
    { id: 'gorro_lana', slot: 'head', icon: '🧶', name: 'Gorro de lana', price: 40, gear: { kind: 'beanie', color: '#e07a2a' } },
    { id: 'bandana', slot: 'head', icon: '🧣', name: 'Pañuelo', price: 30, gear: { kind: 'bandana', color: '#d62828' } },
    { id: 'gafas', slot: 'head', icon: '🕶️', name: 'Gafas de sol', price: 50, gear: { kind: 'sunglasses' } },
    { id: 'flor', slot: 'head', icon: '🌸', name: 'Flor para la oreja', price: 20, gear: { kind: 'flower', color: '#ff7aa2' } },
  ],
  toys: [
    { id: 'pelota', icon: '🎾', name: 'Pelota de tenis', price: 0, desc: 'Su primer juguete.' },
    { id: 'frisbee', icon: '🥏', name: 'Frisbi', price: 60, desc: 'En «¡Al vuelo!» caen frisbis que valen el doble.' },
    { id: 'cuerda', icon: '🪢', name: 'Cuerda para morder', price: 40, desc: 'Se entretiene solo: se aburre menos.' },
    { id: 'patito', icon: '🦆', name: 'Patito que pita', price: 55, desc: 'Su favorito. Se aburre menos.' },
    { id: 'hueso_goma', icon: '🦴', name: 'Hueso de goma', price: 35, desc: 'Para mordisquear. Se aburre menos.' },
  ],
  home: [
    { id: 'cama', icon: '🛏️', name: 'Cama mullida', price: 120, desc: 'Recupera energía un 35 % más rápido al dormir.' },
    { id: 'comedero', icon: '🍽️', name: 'Comedero automático', price: 150, desc: 'Le da de comer un poco cuando no estás: el hambre baja más lento.' },
    { id: 'caseta', icon: '🏠', name: 'Caseta de lujo', price: 200, desc: 'Más bonita y limpia: se ensucia menos.' },
    { id: 'piscina', icon: '🏊', name: 'Piscina hinchable', price: 90, desc: 'Para los veranos de Madrid: el calor no le afecta.' },
  ],
};
const SHOP_TABS = [['food', 'Comida'], ['wear', 'Ropa'], ['toys', 'Juguetes'], ['home', 'Hogar']];
const ITEM = {};
for (const [tab] of SHOP_TABS) for (const it of SHOP[tab]) ITEM[it.id] = Object.assign({ tab }, it);
const TOY_IDS = SHOP.toys.map(t => t.id);
