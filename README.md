# Mascotín 🐾

Mascota virtual estilo *tamagotchi* con **21 animales reales** dibujados con gráficos vectoriales:
gato, perro, conejo, zorro, oso, panda, cerdo, vaca, oveja, mono, ratón, hámster, koala,
león, tigre, elefante, pingüino, búho, rana, mapache y ardilla.

## Fases de vida
Empieza dormido en una cesta (tócala para despertarlo) y luego pasa por:

| Fase | Cuándo |
|---|---|
| Bebé | al despertar |
| Adolescente | nivel 5 |
| Adulto | nivel 12 |
| Anciano | nivel 25 (gafas, bastón, anda más despacio) |

## Cómo se juega
- **Comer**: cada animal tiene su comida favorita (pescado, hueso, zanahoria, bambú…). También hay galleta y pastel.
- **Jugar**: adivina hacia dónde mirará.
- **Entrenar**: pulsa en el momento justo.
- **Pasear**: usa el **acelerómetro** del móvil como podómetro. Camina con la app abierta y tu
  mascota andará contigo. Los pasos suben su estadística de **Forma**. La meta diaria es 3000 pasos.
- **Limpiar**, **Medicina** y **Dormir**. Toca a la mascota para acariciarla.
- El tiempo sigue pasando con la app cerrada. De noche (22:00–7:00) se duerme sola. Si pasa
  más o menos un día sin cuidados, se va a vivir a una granja y toca adoptar otra.

> Los pasos solo se cuentan con la app abierta en primer plano. Contarlos en segundo plano
> requeriría un plugin nativo de podómetro.

## Descargar el APK
Cada push a `main` compila el APK con GitHub Actions y lo publica en la release **`latest`**
(pestaña *Releases*). Ábrela desde el móvil, descarga `Mascotin.apk` e instálalo
(Android te pedirá permitir instalar apps de origen desconocido).

Para una versión con número: `git tag v1.0.0 && git push origin v1.0.0`.

> El APK se firma con `keystore/debug.keystore` (clave de depuración, contraseña `android`).
> Gracias a eso las nuevas versiones se instalan encima sin perder la partida. **No sirve para publicar en Google Play.**

## Desarrollo local
El juego es HTML/CSS/JS puro en `www/`, sin dependencias. Basta con abrir `www/index.html`
o con ejecutar `npm run serve`.

```
www/index.html, style.css
www/animals.js   catálogo de animales y dibujo vectorial paramétrico
www/game.js      lógica, simulación, podómetro, escena e interfaz
.github/workflows/android.yml   compilación del APK (Capacitor)
```

Para añadir un animal nuevo, añade una entrada en `ANIMALS` (`www/animals.js`) combinando
tipos de orejas, cola, hocico y marcas.
