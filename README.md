# Sudo Render · CI4321 · Fase 02

Campo de tiro en TypeScript y WebGL2 con FixedFunction 1.2.

## Integrantes

- Baudilio Velasquez
- Luis Isea

## Ejecución

Requiere Node.js 20.19 o posterior en la rama 20, o Node.js 22.12 o posterior, npm y un navegador con WebGL2.

```bash
git clone https://github.com/baudiliovm/sudo_render_fase02_ci4321.git
cd sudo_render_fase02_ci4321
npm ci
npm run dev
```

Abre la dirección local que muestra Vite. Para compilar, ejecuta `npm run build`. Para revisar el resultado compilado, usa `npm run preview`.

## Controles

| Tecla | Acción |
| --- | --- |
| `W` / `S` | Avanzar y retroceder |
| `A` / `D` | Girar el chasis |
| `←` / `→` | Girar la torreta |
| `↑` / `↓` | Cambiar la elevación del cañón |
| `1` / `2` / `3` | Seleccionar el nivel de fuerza |
| `Espacio` | Disparar cuando la bala está disponible |
| `R` | Reiniciar la partida |
| `C` | Alternar cámara de tercera persona, cenital y primera persona |
| `V` | Cambiar el color del metal del tanque |
| `7` / `8` / `9` | Elegir dificultad Normal, Difícil o Extremo |

El objetivo es acertar a los tres blancos. La cámara inicial sigue al tanque y la interfaz muestra la cámara, los aciertos y la fuerza. La bala vuelve a estar disponible después de tocar un blanco o el suelo. En las dificultades Difícil y Extremo los blancos se desplazan mientras se juega. Los arbustos se orientan hacia la cámara y el tanque y la bala pueden atravesarlos. Las cajas y muros son sólidos para el chasis; los proyectiles no se bloquean con ellos. Si el centro del tanque sale del terreno, comienza una caída por gravedad y la partida se reinicia al descender 12 unidades.

## Verificación

```bash
npm run test:fps
```

La prueba simula 30 y 144 FPS para comprobar la física en las tres dificultades. También verifica el reinicio y el rumbo de un disparo mientras se mueve el tanque.

## Referencias

- FixedFunction 1.2 y sus shaders provienen del [laboratorio de Jorge Palacios](https://github.com/jorge-codes/computer-graphics-usb/tree/main/ci4321-computer-graphics-i/lab/ff/v1.2).
- El sprite del arbusto proviene de los recursos de prueba del [laboratorio de texturas](https://github.com/jorge-codes/computer-graphics-usb/blob/main/ci4321-computer-graphics-i/lab/06_texture_webgl/src/textures/bush.png).
- El atlas de glifos y los iconos del HUD son recursos del proyecto.
- Obstáculos: `Synth-Wood_13-256x256.png` y `Synth-Stone_14-256x256.png`, del paquete Synthetic Texture Pack (CC0 1.0).
- Metal del tanque: `Synth-Metal_13-256x256.png`, del mismo paquete de Screaming Brain Studios (CC0 1.0); adaptado a una textura gris neutral para modular el color.
- Terreno: `Synth-Ground_08-256x256.png`, [Synthetic Texture Pack de Screaming Brain Studios](https://screamingbrainstudios.itch.io/synthetic-texture-pack), CC0 1.0.
- Cielo diurno: `skybox-day.png`, [Skyboxes de Kenney](https://kenney.nl/assets/skyboxes), CC0 1.0; reducido a 2048 × 1024 y convertido a JPEG para el proyecto.
