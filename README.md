# PixiPet 🥚

Mascota virtual estilo *tamagotchi* con criaturas elementales originales que nacen de un huevo y evolucionan.

| Tipo | Fase 1 | Fase 2 (nv. 5) | Fase 3 (nv. 12) |
|---|---|---|---|
| 🔥 Fuego | Chispín | Llamarón | Volcanix |
| 💧 Agua | Burbu | Marejo | Abismar |
| 🌿 Planta | Brotín | Hojardo | Selvasauro |

## Cómo se juega
- **Comer** (baya, golosina, pastel), **Jugar** (adivina hacia dónde mira), **Entrenar** (pulsa en el momento justo), **Limpiar**, **Medicina** y **Dormir**.
- Toca a la criatura para acariciarla.
- El tiempo sigue pasando con la app cerrada. De noche (22:00–7:00) se duerme sola.
- Si pasa más o menos un día sin cuidados, se debilita y toca empezar con un huevo nuevo.

## Descargar el APK
Cada push a `main` compila el APK con GitHub Actions y lo publica en la release **`latest`**
(pestaña *Releases* del repo). Ábrela desde el móvil, descarga `PixiPet.apk` e instálalo
(Android te pedirá permitir instalar apps de origen desconocido).

Para una versión con número: `git tag v1.0.0 && git push origin v1.0.0`.

> El APK se firma con `keystore/debug.keystore` (clave de depuración, contraseña `android`).
> Gracias a eso las nuevas versiones se instalan encima sin perder la partida. **No sirve para publicar en Google Play**:
> para eso necesitarás una clave de release propia, guardada en los *secrets* del repo.

## Desarrollo local
El juego es HTML/CSS/JS puro en `www/`, sin dependencias. Basta con abrir `www/index.html` en el navegador
o con ejecutar `npm run serve`.

Para generar el proyecto Android en local (Node 24+, JDK 21 y Android SDK):
```bash
npm ci
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```

## Estructura
```
www/            juego (index.html, style.css, game.js)
capacitor.config.json
keystore/       clave de firma de depuración fija
.github/workflows/android.yml   compilación del APK
```
