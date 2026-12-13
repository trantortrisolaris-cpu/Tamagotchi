# Huellitas 🐾

Mascota virtual estilo *tamagotchi* de perros, con gráficos vectoriales y **25 razas**:

Labrador, Golden Retriever, Pastor Alemán, Bulldog Francés, Bulldog Inglés, Beagle, Caniche,
Chihuahua, Teckel, Husky Siberiano, Corgi, Carlino, Dálmata, Border Collie, Shiba Inu, Pomerania,
Yorkshire, Schnauzer, Bóxer, Rottweiler, Dóberman, Cocker Spaniel, Galgo, San Bernardo y Shih Tzu.

## Fases de vida
El cachorro empieza dormido en su cesta (tócala para despertarlo) y luego pasa por:

| Fase | Cuándo |
|---|---|
| Cachorro | al despertar |
| Joven | nivel 5 (collar) |
| Adulto | nivel 12 (chapa o barril, según la raza) |
| Abuelito | nivel 25 (gafas, bastón, anda más despacio) |

## Cómo se juega
- **Comer**: pienso (hambre), hueso (felicidad) o pastel (¡con moderación!).
- **Jugar**: adivina hacia dónde mirará.
- **Entrenar**: pulsa en el momento justo.
- **Pasear**: usa el **acelerómetro** del móvil como podómetro. Camina con la app abierta y tu
  perro andará contigo. Los pasos suben su estadística de **Forma**. La meta diaria es 3000 pasos.
- **Limpiar**, **Medicina** y **Dormir**. Tócalo para acariciarlo.
- El tiempo sigue pasando con la app cerrada. De noche (22:00–7:00) se duerme solo. Si pasa
  más o menos un día sin cuidados, se va a vivir a una granja y toca adoptar otro cachorro.

> Los pasos solo se cuentan con la app abierta en primer plano.

## Descargar el APK
Cada push a `main` compila el APK con GitHub Actions y lo publica en la release **`latest`**
(pestaña *Releases*). Descarga `Huellitas.apk` desde el móvil e instálalo.

Para una versión con número: `git tag v1.0.0 && git push origin v1.0.0`.

> El APK se firma con `keystore/debug.keystore` (clave de depuración, contraseña `android`), así que las
> actualizaciones se instalan encima sin perder la partida. **No sirve para publicar en Google Play.**

## Desarrollo
HTML/CSS/JS puro en `www/`, sin dependencias: abre `www/index.html` o ejecuta `npm run serve`.

```
www/dogs.js   catálogo de razas y dibujo vectorial paramétrico de perros
www/game.js   lógica, simulación, podómetro, escena e interfaz
```

Para añadir una raza, crea una entrada en `BREEDS` (`www/dogs.js`) combinando orejas
(`erect`, `bat`, `fold`, `rose`, `floppy`, `long`, `fluffy`, `curly`), hocico (`normal`, `long`,
`short`, `flat`), cola, complexión y marcas.
