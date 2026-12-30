# Circuit Lab — genuine Doom-engine cartridge

- Original engine: id Software, DOOM, GNU General Public License version 2.
- Chocolate Doom: https://github.com/chocolate-doom/chocolate-doom — GPL version 2.
- WebAssembly port: Cloudflare doom-wasm https://github.com/cloudflare/doom-wasm ; Saketh-Chandra doom-wasm-pwa at source commit a77edfd8bbc7e66b119a49c954f69a8b24e59206. Unmodified compiled binaries from danborden1/doom-web (e0ba81004e27e7d66141925dfebb091a558e2fe8), whose README traces them to deployment commit 5b1e1fe7385b6f0b19d60dece6adbf88f6842e20. Exact corresponding source archive `engine-source-a77edfd8.tar.gz` provided with binary; `GPL-2.0.txt` included.
- Base assets: Simon Howard et al., MiniWAD (https://github.com/fragglet/miniwad, https://soulsphere.org/random/miniwad.zip), derived from the Freedoom project, BSD 3-clause license, `MINIWAD-BSD.txt`.
- Clearcore additions: original map layouts MAP01–MAP03, original textures and diagnostic game cartridge adapter. No proprietary Doom or Doom II WAD, no original id Software soundtrack, no network backend. All music slots contain newly generated silent MIDI. Runtime launched with audio disabled.
- Non-affiliation: not endorsed by id Software, Freedoom or Chocolate Doom contributors.

`build_cartridge.py` regenerates the adapted WAD using the music-free MiniWAD asset package. Source assets are available from upstream URL above.
