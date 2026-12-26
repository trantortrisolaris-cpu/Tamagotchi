# Pupkin 🐾

*Tu perrito virtual.* Mascota virtual estilo *tamagotchi* de perros, con gráficos vectoriales y **25 razas** (más todos sus
**mestizos**). Estilo visual «oscuro adorable» inspirado en *Cult of the Lamb*: tinta negra gruesa, colores
planos, ojos grandes y brillantes, paleta de hueso, carmesí y noches violetas, velas y setas en el jardín.

Labrador, Golden Retriever, Pastor Alemán, Bulldog Francés, Bulldog Inglés, Beagle, Caniche,
Chihuahua, Teckel, Husky Siberiano, Corgi, Carlino, Dálmata, Border Collie, Shiba Inu, Pomerania,
Yorkshire, Schnauzer, Bóxer, Rottweiler, Dóberman, Cocker Spaniel, Galgo, San Bernardo y Shih Tzu.

## Idiomas 🌐
Español, English, Français, Italiano, Português y Deutsch. Al abrirla por primera vez usa el idioma
del móvil (si no está disponible, inglés); se cambia en **⚙️ → Idioma · Language**.

## Adopción
La raza y el sexo (♂/♀) del cachorro son **aleatorios**: primero ves qué perro te ha tocado y después le pones nombre.
Empieza dormido en su cesta (tócala para despertarlo).

## Fases de vida
| Fase | Cuándo |
|---|---|
| Cachorro | al despertar |
| Joven | nivel 5 |
| Adulto | nivel 12 |
| Abuelito | nivel 25 (gafas, bastón, anda más despacio) |

## Afinidad 💞
Un perro nuevo no te conoce. La afinidad sube dándole de comer (más con la comida buena de la tienda),
jugando, paseando, bañándolo, curándolo y acariciándolo. Por debajo de 40 **no siempre obedece**: puede
negarse a bañarse, a dormir, a pasear o a entrenar, y en los minijuegos se distrae más.

Si pasa hambre, se aburre, está sucio o no lo visitas en más de 10 horas, la afinidad y la salud bajan **poco a
poco** (de noche, la mitad de rápido). Tras **4 o 5 días sin ningún cuidado** la afinidad o la salud llegan a 0 y
**se va**; nunca antes de 4 días desde el último cuidado (abrir la app sin atenderlo no cuenta). Entre **12 y 24 horas después** llega otro perro de otra raza. Las monedas y
los objetos de la tienda se conservan.

## Avisos en el móvil 🔔
En la app de Android, el perro avisa con una notificación si tiene hambre, está enfermo, triste, sucio o débil, y
cuando piensa en irse, aunque la app esté cerrada. La app pregunta la primera vez y se cambia en **⚙️ → Avisos en
el móvil**. No hay avisos entre las 22:00 y las 8:00 (hora del móvil), y los que coinciden se agrupan.

No hace falta servidor: al salir de la app, `www/notify.js` simula los próximos días y deja programadas las
notificaciones; al volver a abrirla se cancelan. En el navegador no hay avisos.

## Logros secretos 🏆
Hay 49 logros ocultos (**⚙️ → Logros**): caricias, pasos en un día y en total, rachas de cuidados de 7 días a un año,
comidas, trucos, compras, fotos y unos cuantos momentos especiales. Dan monedas y tres regalan ropa que no se vende.
Los que faltan salen como «Logro secreto»; una **pista** (100 🪙) descubre qué pide uno al azar.

La **racha** cuenta los días seguidos (hora de Madrid) en que cuidas al perro; abrir la app sin atenderlo no suma.
Los contadores son del jugador: se conservan aunque cambies de perro. Se definen en `ACHIEVEMENTS`
(`www/achievements.js`); los contadores se suman con `bump()` y se guardan en `S.stats`.

## Limpiar 🧽
El botón **Limpiar** abre dos opciones: **bañar al perro** (higiene al 100 %, con barreño y espuma) o
**recoger las cacas** del jardín (el botón muestra cuántas hay; si se acumulan se ensucia antes y enferma).
Las cacas se pueden recoger aunque esté dormido; para bañarlo tiene que estar despierto.

## Dormir 🌙
Al llegar la noche (22:00–7:00, hora de Madrid) o si se queda **sin energía**, el perro se va a su cojín
(o a la cama mullida de la tienda) y se tumba a dormir. Por la mañana se despierta solo si ha descansado. Si lo
despiertas de noche aguanta media hora despierto y vuelve a la cama. Nunca se duerme en mitad de un minijuego o un paseo.

## Amigos y cachorros 🐾
Dos jugadores, cada uno con su móvil y conexión a internet, pueden juntar a sus perros:

1. Uno pulsa **Amigos → Crear quedada** y le dice al otro el **código de 4 letras**.
2. El otro pulsa **Amigos → Unirme** y escribe el código.

El perro del amigo aparece en tu jardín: juegan juntos solos, puedes acariciarlo y estar acompañado los hace
más felices. **Jugar juntos** abre *¡A por la pelota!*: cada uno mueve a su perro con el dedo y gana el punto
el primero que coge la pelota (45 s).

**Cachorros 💕**: si los dos perros son **adultos**, uno **macho** y otro **hembra**, están despiertos, sanos y
con afinidad 40 o más, uno lo propone y el otro acepta. Nacen de 2 a 4 cachorros **híbridos** (un porcentaje al
azar de cada padre, y a veces idénticos a uno de ellos) y cada jugador se lleva uno a su **familia** (una camada al día, hasta 4 perros
más en la familia). Los perros de la familia pasean por el jardín y también comen, se cansan, enferman y crecen.
**Tócalos para controlarlos** (o elígelos en el menú ⚙️): cada uno tiene su nivel, sus trucos y su ropa. Los que no
controlas se resguardan del mal tiempo y no se van de casa. Si tu perro se va, otro de la familia toma el relevo.

La conexión usa servidores MQTT públicos y gratuitos (EMQX, HiveMQ y shiftr.io, todos a la vez): no hace falta
cuenta ni servidor propio. Solo se envían el nombre, la raza, el sexo, la fase y el estado del perro, con el código
de la quedada como canal; cualquiera que conozca el código podría verlo.

## Minijuegos
Tres están abiertos desde el principio; el resto se desbloquean con el **nivel** del perro, con **monedas** o
aprendiendo **trucos**:

| Juego | Cómo se desbloquea |
|---|---|
| **¡Al vuelo!**: arrastra el dedo para atrapar pelotas, huesos y frisbis; el chocolate quita una vida. Combos de hasta x4. | libre |
| **Agility**: toca para saltar vallas, conos, troncos y charcos. Más afinidad = más vidas. | libre |
| **¿Dónde está el hueso?**: sigue la maceta; *¡Busca!* hace que tu perro lo olfatee (acierta más cuanto más te quiere). | libre |
| **Excava el tesoro**: elige montículos; el olfato del perro da pistas (cofres, monedas, huesos… o un zapato viejo). | nivel 4 |
| **Pompas**: toca las pompas para que el perro salte a explotarlas; las doradas valen más y las moradas restan. | 80 🪙 |
| **Copia los trucos**: el perro hace una secuencia de trucos y tienes que repetirla. | 3 trucos aprendidos |
| **Baile perruno**: juego de ritmo de 3 columnas; el perro baila al compás. | nivel 8 + 150 🪙 |

## Trucos 🐕
**Entrenar** abre la lista de trucos. Cada uno se desbloquea en un nivel y se aprende entrenando (pulsa cuando la
marca esté en el centro; con más afinidad va más lenta y con **chuches de adiestramiento** progresa un 60 % más).
Una vez aprendido se le puede pedir cuando quieras (con una pequeña recompensa cada media hora).

| Truco | Nivel |
|---|---|
| Sentarse | 1 |
| Hablar | 2 |
| Dar la pata | 3 |
| Tumbarse | 5 |
| Dar una vuelta | 7 |
| Hacerse el muerto | 10 |
| Saltar por el aro | 13 |
| Bailar | 16 |
| Voltereta hacia atrás (backflip) | 20 |

Los abuelitos ya no hacen acrobacias (aro y voltereta).

## Tienda 🪙
Las monedas se ganan en los minijuegos, entrenando, caminando (1 por cada 100 pasos), con el objetivo
diario de pasos, al subir de nivel y con la visita diaria (con racha).

- **Comida**: galletas, pienso premium, comida casera, pastel, zanahoria, chuches de adiestramiento, yogur,
  hueso de jamón, salmón (energía), caldo reconstituyente y helado.
- **Ropa**: collares (de colores, con chapa, tachuelas, pinchos, cascabel, flores), pajaritas, abrigos de cuadros,
  plumífero, chubasqueros, jerséis (navideño y de rayas), capas (de superhéroe y de la noche), gorros, pañuelos,
  gafas de sol y de corazón, flores, lazo, gorro de fiesta, chistera, sombrero de brujo, cuernecitos, aureola y corona.
- **Juguetes**: pelota, frisbi (vale doble en *¡Al vuelo!*), cuerda, patito, hueso de goma, palo, calcetín viejo
  (+afinidad), pelota de pinchos, juguete rellenable (el hambre baja más lento) y ovejita de peluche (duerme mejor).
- **Lujo** (en dorado, de 400 a 10 000 🪙, con confirmación al comprar): sombrero pirata, collar de diamantes, esmoquin,
  armadura, casco de astronauta, alas, corona imperial, balón de oro (+15 % de monedas en minijuegos), cama real,
  robot limpiador, arcoíris, estatua dorada (+15 monedas al día), globo y castillo.
- **Hogar**: cama mullida, comedero automático, caseta de lujo, piscina hinchable y decoración que se ve en el
  jardín y lo alegra: banderines, farolillos (brillan de noche), gnomo, calabazas con velas, fuente de piedra (menos
  cansancio con calor), huerto (una zanahoria al día) y círculo de velas.

## Hora y clima reales de Madrid
La hora del juego es la de Madrid (`Europe/Madrid`): el sol, la luna, el amanecer y el atardecer siguen
las horas reales, y de 22:00 a 7:00 se duerme solo. El clima se consulta en
[Open-Meteo](https://open-meteo.com/) (sin clave) cada 15 minutos: nubes, lluvia, nieve, niebla o tormenta
aparecen en el jardín y afectan al perro (con frío necesita abrigo; con lluvia, chubasquero; con calor se cansa).

El jardín cambia con las **estaciones**: cerezo en flor en primavera, manzanas y girasoles en verano, hojas
que caen en otoño y ramas desnudas en invierno; en Navidad hay luces en la casa.

Para probar escenarios: `index.html?hour=21.5&weather=snow&season=winter&temp=-2&date=1-15`.

## Pasear
Pulsa **Pasear** y camina con el móvil: tu perro andará contigo y los pasos suben su **Forma**. La meta
diaria es 3000 pasos.

En el **APK de Android** se usa el contador de pasos del propio móvil (plugin nativo `StepCounter`), que
sigue contando con la **pantalla bloqueada** o la app cerrada: al volver a abrirla se suman los pasos del
paseo. Mientras dura el paseo hay una notificación fija con los pasos: es el servicio en primer plano (`WalkService`)
que Android exige para leer el sensor en segundo plano; se quita al terminar el paseo. La primera vez pide el permiso de *Actividad física*. Si lo deniegas, o en el navegador, se usa el
acelerómetro y solo cuenta con la app abierta.

## Descargar el APK
Cada push a `main` compila el APK con GitHub Actions y lo publica en la release **`latest`**
(pestaña *Releases*). Descarga `Pupkin.apk` desde el móvil e instálalo.

Para una versión con número: `git tag v1.0.0 && git push origin v1.0.0`.

> El APK se firma con `keystore/debug.keystore` (clave de depuración, contraseña `android`), así que las
> actualizaciones se instalan encima sin perder la partida. **No sirve para publicar en Google Play.**

## Desarrollo
HTML/CSS/JS puro en `www/`, sin dependencias: abre `www/index.html` o ejecuta `npm run serve`.

```
www/dogs.js        catálogo de razas, dibujo vectorial de perros y accesorios
www/scene.js       escenario: hora y clima de Madrid, estaciones, casa, árbol, caseta, efectos
www/shop.js        catálogo de la tienda
www/i18n.js        idiomas: tx(), diccionario (es → en/fr/it/pt/de) y menú de idioma
www/minigames.js   minijuegos y desbloqueos
www/tricks.js      trucos: entrenamiento, desbloqueo por nivel y animaciones
www/game.js        lógica, afinidad, simulación, sueño, limpieza, podómetro, tienda e interfaz
www/achievements.js logros secretos y pistas
www/notify.js      avisos en el móvil: previsión y notificaciones locales
www/social.js      multijugador: cliente MQTT, quedadas, ¡A por la pelota!, cachorros y familia
```

`native/android/` contiene lo que el workflow añade al proyecto Android generado: el plugin
`StepCounterPlugin.java`, `WalkService.java`, `SharePhotoPlugin.java` (compartir fotos del álbum), los iconos de la app (`res/mipmap-*`) y el de las notificaciones (`res/drawable`).

Los híbridos tienen id `hyb~labrador60-husky40~SEMILLA` y los mestizos antiguos `mix~FORMA~COLOR` (`ensureBreed`
en `www/dogs.js` los construye al vuelo).
Para añadir una raza, crea una entrada en `BREEDS` (`www/dogs.js`) combinando orejas
(`erect`, `bat`, `fold`, `rose`, `floppy`, `long`, `fluffy`, `curly`), hocico (`normal`, `long`,
`short`, `flat`), cola, complexión y marcas.

Para traducir un texto nuevo: escríbelo en español dentro de `tx('…', { param })` y añade su fila en
`I18N_ROWS` (`www/i18n.js`). Si falta la traducción se muestra en español. Las claves de `localStorage`
siguen empezando por `huellitas-` para conservar las partidas guardadas.
