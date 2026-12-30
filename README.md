# Clearcore · Assembly Lab

A pocket console you build by scrolling. Arrange the loose parts on the bench, follow the board into its translucent teal shell and flip the finished handheld over to play.

**[Experience Clearcore live — Field Manual](https://clearcore-field-manual.festivegnome64.chatgpt.site/)**

[Standalone GitHub Pages edition](https://dhyey0051.github.io/clearcore/) · [Standalone arcade](https://dhyey0051.github.io/clearcore/arcade.html)

The Field Manual is the original approved interactive experience. This repository contains a separate standalone implementation; the gallery below shows that edition. Both feature the original GAME OVER sticker.

![Exploded parts on the assembly bench](docs/bench.png)

## Run locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1` and open [the lab](http://127.0.0.1:8000/). The static files include Three.js and all cartridge data. Use HTTP so browser modules and WebAssembly can load. A WebGL 2 browser is recommended. The [screen-only arcade](http://127.0.0.1:8000/arcade.html) skips the 3D scene.

## From bench to game

Choose **Build console**. Scroll in either direction, or choose **Console** to jump to the end. Enter play mode and use the physical buttons or keyboard. Click the console to return keyboard focus.

| Control | Keyboard |
| --- | --- |
| D-pad | Arrows or WASD |
| A / B | Z or Space / X |
| Start / Select | Enter / tap Shift |
| Back | Escape |

The seven cartridges are Embervale, Apex Run, Snake, Nebula 9, Dungeon, Breakout and Circuit Lab. Press up from the first icon for settings, then right for music. Settings live in your browser. Starting a cartridge pauses playback. Use **Exit play** to resume assembly.

![The assembled handheld with its pixel launcher](docs/console.png)

## Inside

- `lab.js` maps scroll position to the assembly sequence and projects pointer hits onto the controls. `hardware.js` builds the console from procedural geometry.
- `inputs.js` tracks held buttons across keyboard and pointers. Both entry points use the same firmware and cartridge adapters.
- Circuit Lab runs a separate Chocolate Doom WebAssembly runtime with three custom maps. Its [source and build notes](doom/CREDITS.md) travel with the binary.

See [implementation and licenses](NOTICES.md) and [cartridge credits](GAME-CREDITS.md) for authors, exact revisions and adaptations.

[Mobile play view](docs/mobile.png)
