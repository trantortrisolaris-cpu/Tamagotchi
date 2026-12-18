# Huellitas 🐾

Mascota virtual estilo *tamagotchi* de perros, con gráficos vectoriales y **25 razas**:

Labrador, Golden Retriever, Pastor Alemán, Bulldog Francés, Bulldog Inglés, Beagle, Caniche,
Chihuahua, Teckel, Husky Siberiano, Corgi, Carlino, Dálmata, Border Collie, Shiba Inu, Pomerania,
Yorkshire, Schnauzer, Bóxer, Rottweiler, Dóberman, Cocker Spaniel, Galgo, San Bernardo y Shih Tzu.

## Adopción
La raza del cachorro es **aleatoria**: primero ves qué perro te ha tocado y después le pones nombre.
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
www/game.js        lógica, afinidad, simulación, podómetro, tienda e interfaz
```

`native/android/` contiene lo que el workflow añade al proyecto Android generado: el plugin
`StepCounterPlugin.java` y los iconos de la app (`res/mipmap-*`).

Para añadir una raza, crea una entrada en `BREEDS` (`www/dogs.js`) combinando orejas
(`erect`, `bat`, `fold`, `rose`, `floppy`, `long`, `fluffy`, `curly`), hocico (`normal`, `long`,
`short`, `flat`), cola, complexión y marcas.
