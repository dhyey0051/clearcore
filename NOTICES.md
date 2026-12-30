# Implementation and licenses

Clearcore uses a mix of licenses. No blanket license is granted here for the original project artwork, recordings or code. Upstream licenses continue to apply to their respective components.

## Assembly and sound

[Badge Factory](https://github.com/hervestudio/badge-factory) inspired the scroll-to-assemble concept. This edition uses a separately written scene, page, positioning and input system. The GAME OVER sticker was supplied by the project owner for use in Clearcore. No separate redistribution license for the artwork is granted here. The Clearcore hardware geometry, pixel font, night artwork and launcher were made for this project.

Neon Switch, Moon Route, Turbo Dawn, Star Waltz and Pixel Funk were generated for Clearcore using OpenAI Sound with original instrumental prompts and no reference recording. The player uses Ogg Vorbis files. Button tones are synthesized in the browser.

## Dependencies and games

- [Three.js 0.180.0](https://www.npmjs.com/package/three/v/0.180.0), including RoundedBoxGeometry, is distributed under the [MIT license](vendor/THREE-LICENSE.txt).
- [Six adapted games](GAME-CREDITS.md) retain their upstream MIT notices in [licenses](licenses/).
- [Circuit Lab](doom/CREDITS.md) includes [GPLv2](doom/GPL-2.0.txt) engine code, [corresponding source with build scripts](doom/engine-source-a77edfd8.tar.gz) and [BSD-licensed MiniWAD assets](doom/MINIWAD-BSD.txt). Preserve those files with distributions. The browser runtime loads locally in a separate document.
- To regenerate the cartridge data, copy [build_cartridge.py](doom/build_cartridge.py) into a scratch directory next to the MiniWAD input archive identified in the cartridge credits. Input SHA-256 is `b4c9804343be34e485fddab802c18ecf836168d733c2f03441d8a9dff80b2393`. Run `python3 build_cartridge.py` there and compare the resulting `dist/doom/clearcore.wad` with the bundled file.
