# Huellitas 🐾

Mascota virtual estilo *tamagotchi* de perros, con gráficos vectoriales y **25 razas** (más todos sus
**mestizos**). Estilo visual «oscuro adorable» inspirado en *Cult of the Lamb*: tinta negra gruesa, colores
planos, ojos grandes y brillantes, paleta de hueso, carmesí y noches violetas, velas y setas en el jardín.

Labrador, Golden Retriever, Pastor Alemán, Bulldog Francés, Bulldog Inglés, Beagle, Caniche,
Chihuahua, Teckel, Husky Siberiano, Corgi, Carlino, Dálmata, Border Collie, Shiba Inu, Pomerania,
Yorkshire, Schnauzer, Bóxer, Rottweiler, Dóberman, Cocker Spaniel, Galgo, San Bernardo y Shih Tzu.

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

Si pasa hambre, se aburre, está sucio o no lo visitas en más de 10 horas, la afinidad baja. Si llega a 0
(o su salud a 0) **se va**, y entre **12 y 24 horas después** llega otro perro de otra raza. Las monedas y
los objetos de la tienda se conservan.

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
con afinidad 40 o más, uno lo propone y el otro acepta. Nacen de 2 a 4 cachorros **mestizos** (la silueta de una
raza con el pelaje de la otra) y cada jugador se lleva uno a su **familia** (una camada al día, hasta 4 perros
más en la familia). Los perros de la familia pasean por el jardín; desde el menú ⚙️ eliges a cuál cuidas, y si
tu perro se va, otro de la familia toma el relevo.

La conexión usa servidores MQTT públicos y gratuitos (EMQX, HiveMQ y shiftr.io, todos a la vez): no hace falta
cuenta ni servidor propio. Solo se envían el nombre, la raza, el sexo, la fase y el estado del perro, con el código
de la quedada como canal; cualquiera que conozca el código podría verlo.

## Minijuegos
- **¡Al vuelo!**: arrastra el dedo para mover al perro y atrapar pelotas, huesos y frisbis. El chocolate
  quita una vida (es tóxico para los perros). Combos de hasta x4.
- **Agility**: toca para saltar vallas, conos, troncos y charcos mientras corre por el parque. Más afinidad = más vidas.
- **¿Dónde está el hueso?**: sigue la maceta que esconde el hueso mientras se barajan. El botón *¡Busca!*
  hace que tu perro lo olfatee… acierta más cuanto más te quiere.
- **Entrenar**: pulsa en el momento justo; con más afinidad la marca va más lenta.

## Tienda 🪙
Las monedas se ganan en los minijuegos, entrenando, caminando (1 por cada 100 pasos), con el objetivo
diario de pasos, al subir de nivel y con la visita diaria (con racha).

- **Comida**: galletas, pienso premium, comida casera y pastel (más afinidad cuanto mejor).
- **Ropa**: collares, abrigo, plumífero, chubasquero, jersey navideño, gorros, pañuelo, gafas de sol.
- **Juguetes**: frisbi (vale doble en *¡Al vuelo!*), cuerda, patito, hueso de goma (se aburre menos).
- **Hogar**: cama mullida, comedero automático, caseta de lujo y piscina hinchable.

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
paseo. La primera vez pide el permiso de *Actividad física*. Si lo deniegas, o en el navegador, se usa el
acelerómetro y solo cuenta con la app abierta.

## Descargar el APK
Cada push a `main` compila el APK con GitHub Actions y lo publica en la release **`latest`**
(pestaña *Releases*). Descarga `Huellitas.apk` desde el móvil e instálalo.

Para una versión con número: `git tag v1.0.0 && git push origin v1.0.0`.

> El APK se firma con `keystore/debug.keystore` (clave de depuración, contraseña `android`), así que las
> actualizaciones se instalan encima sin perder la partida. **No sirve para publicar en Google Play.**

## Desarrollo
HTML/CSS/JS puro en `www/`, sin dependencias: abre `www/index.html` o ejecuta `npm run serve`.

```
www/dogs.js        catálogo de razas, dibujo vectorial de perros y accesorios
www/scene.js       escenario: hora y clima de Madrid, estaciones, casa, árbol, caseta, efectos
www/shop.js        catálogo de la tienda
www/minigames.js   minijuegos (¡Al vuelo!, Agility, ¿Dónde está el hueso?)
www/game.js        lógica, afinidad, simulación, sueño, limpieza, podómetro, tienda e interfaz
www/social.js      multijugador: cliente MQTT, quedadas, ¡A por la pelota!, cachorros y familia
```

`native/android/` contiene lo que el workflow añade al proyecto Android generado: el plugin
`StepCounterPlugin.java` y los iconos de la app (`res/mipmap-*`).

Los mestizos tienen id `mix~FORMA~COLOR` (`ensureBreed` en `www/dogs.js` los construye al vuelo).
Para añadir una raza, crea una entrada en `BREEDS` (`www/dogs.js`) combinando orejas
(`erect`, `bat`, `fold`, `rose`, `floppy`, `long`, `fluffy`, `curly`), hocico (`normal`, `long`,
`short`, `flat`), cola, complexión y marcas.
