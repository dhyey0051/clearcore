// Clearcore handheld port of Embervale — A Fox Tale. Upstream MIT release: https://github.com/NicholasAryelFerreira/embervale
// Pinned revision 4f6f53f4f847118ba58e478e5edb0ba930d048ec. Original copyright and licence: see ../licenses/.
// Adapted to isolated game cartridge lifecycle and console inputs; no upstream music.

import { makeCanvas, INPUT, safeStorage } from './support.js';
export function createEmbervale(){
const saveStorage=safeStorage('clearcore-embervale:');
let silentTrack='';
const AudioSys={unlock(){},toggleMute(){return true},sfx(){},stopMusic(){silentTrack=''},currentSong(){return silentTrack},playSong(name,cb){silentTrack=name;if(cb)cb();}};
// ============================================================
// EMBERVALE — sprites.js
// Pixel art: palette, sprite builder, bitmap font, tile atlas
// ============================================================
'use strict';

// ---- master palette (char -> color) ----
const PAL = {
  '.': null,
  K: '#10121a', k: '#2e3038', g: '#6e7280', l: '#b8bcc8', W: '#f4f4f0',
  O: '#e8843c', o: '#b3571f', Q: '#f4a45c',           // fox fur
  n: '#f7ddb0', N: '#e0b888',                          // cream
  G: '#3e9e4f', d: '#2a6e36', e: '#54bd62',            // tunic green
  R: '#d83838', r: '#8c1f1f', X: '#f47070',            // red
  B: '#3b6ee8', b: '#24449a', c: '#7aa8f4',            // blue
  Y: '#f2cf4a', y: '#b8902a',                          // gold
  P: '#8a4ad8', p: '#552c8e', q: '#b07ae8',            // purple
  C: '#5ad8e8', M: '#8a5a2c', m: '#5c3a1a',            // cyan, brown
  S: '#9aa4b8', s: '#5a6478',                          // steel
  T: '#384050', U: '#cdd4e0',
  V: '#7ee87e', v: '#3ca83c',                          // slime green
  Z: '#e85a9c', z: '#a82c64',                          // pink
  F: '#ffb838', f: '#e85820',                          // flame
  H: '#caa46a', h: '#8a6a3a',                          // bone/wood light
  A: '#404a5e', a: '#262c3a', t: '#7a86a0'             // dungeon stone
};

function makeSprite(rows, opts = {}) {
  const h = rows.length, w = rows[0].length;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const x = cv.getContext('2d');
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const col = PAL[rows[j][i]];
      if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); }
    }
  }
  if (opts.outline) outlineSprite(cv);
  return cv;
}

// add a dark 1px outline around opaque pixels
function outlineSprite(cv) {
  const x = cv.getContext('2d');
  const img = x.getImageData(0, 0, cv.width, cv.height);
  const d = img.data, w = cv.width, h = cv.height;
  const solid = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 0;
  const out = [];
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++)
      if (!solid(i, j) && (solid(i - 1, j) || solid(i + 1, j) || solid(i, j - 1) || solid(i, j + 1)))
        out.push([i, j]);
  x.fillStyle = '#10121a';
  for (const [i, j] of out) x.fillRect(i, j, 1, 1);
}

function mirrorSprite(cv) {
  const m = document.createElement('canvas');
  m.width = cv.width; m.height = cv.height;
  const x = m.getContext('2d');
  x.translate(cv.width, 0); x.scale(-1, 1);
  x.drawImage(cv, 0, 0);
  return m;
}

// recolor a sprite by mapping (for variants / flash effects)
function tintSprite(cv, color, alpha = 1) {
  const m = document.createElement('canvas');
  m.width = cv.width; m.height = cv.height;
  const x = m.getContext('2d');
  x.drawImage(cv, 0, 0);
  x.globalCompositeOperation = 'source-atop';
  x.globalAlpha = alpha;
  x.fillStyle = color;
  x.fillRect(0, 0, m.width, m.height);
  return m;
}

// ============================================================
// SPRITE DATA
// ============================================================
const SPR = {};

(function buildSprites() {
  const S = (name, rows, opts = { outline: true }) => { SPR[name] = makeSprite(rows, opts); };

  // ---------------- FOX HERO (16x16) ----------------
  // facing DOWN, frame 0
  S('fox_d0', [
    '....O......O....',
    '...OO......OO...',
    '...OnO....OnO...',
    '...OOOOOOOOOO...',
    '..OOOOOOOOOOOO..',
    '..OOWKOOOOWKOO..',
    '..OOnnnOOnnnOO..',
    '...OnnnKKnnnO...',
    '....nnnnnnnn....',
    '....GGGGGGGG....',
    '...GGGGGGGGGG...',
    '...GGGyyyyGGG...',
    '....dddddddd....',
    '....oo....oo....',
    '....oo....oo....',
    '....KK....KK....'
  ]);
  S('fox_d1', [
    '....O......O....',
    '...OO......OO...',
    '...OnO....OnO...',
    '...OOOOOOOOOO...',
    '..OOOOOOOOOOOO..',
    '..OOWKOOOOWKOO..',
    '..OOnnnOOnnnOO..',
    '...OnnnKKnnnO...',
    '....nnnnnnnn....',
    '....GGGGGGGG....',
    '...GGGGGGGGGG...',
    '...GGGyyyyGGG...',
    '....dddddddd....',
    '...oo......oo...',
    '....oo....oo....',
    '....KK.....KK...'
  ]);
  // facing UP
  S('fox_u0', [
    '....O......O....',
    '...OO......OO...',
    '...OnO....OnO...',
    '...OOOOOOOOOO...',
    '..OOOOOOOOOOOO..',
    '..OOOOOOOOOOOO..',
    '..OOOOOOOOOOOO..',
    '...OOOOOOOOOO...',
    '....OOOOOOOO....',
    '....GGGGGGGG....',
    '...GGGGGGGGGG...',
    '...GGGyyyyGGG...',
    '..nOdddddddd....',
    '..nnOoo...oo....',
    '...nOoo...oo....',
    '....KK....KK....'
  ]);
  S('fox_u1', [
    '....O......O....',
    '...OO......OO...',
    '...OnO....OnO...',
    '...OOOOOOOOOO...',
    '..OOOOOOOOOOOO..',
    '..OOOOOOOOOOOO..',
    '..OOOOOOOOOOOO..',
    '...OOOOOOOOOO...',
    '....OOOOOOOO....',
    '....GGGGGGGG....',
    '...GGGGGGGGGG...',
    '...GGGyyyyGGG...',
    '....ddddddddOn..',
    '...oo...ooOnn...',
    '...oo...ooOn....',
    '...KK.....KK....'
  ]);
  // facing LEFT
  S('fox_l0', [
    '....O....O......',
    '....OO..OO......',
    '....OnO.OnO.....',
    '....OOOOOOO.....',
    '...OOOOOOOOO....',
    '..nKWOOOOOOO....',
    '..nnnOOOOOOO....',
    '..Knnn.OOOO.....',
    '....GGGGGGG.....',
    '...GGGGGGGGGnn..',
    '...GGyyyGGGOnnn.',
    '...GGGGGGGGOOn..',
    '....ddddddd.....',
    '....oo..oo......',
    '....oo..oo......',
    '....KK..KK......'
  ]);
  S('fox_l1', [
    '....O....O......',
    '....OO..OO......',
    '....OnO.OnO.....',
    '....OOOOOOO.....',
    '...OOOOOOOOO....',
    '..nKWOOOOOOO....',
    '..nnnOOOOOOO....',
    '..Knnn.OOOO.....',
    '....GGGGGGG.....',
    '...GGGGGGGGGnn..',
    '...GGyyyGGGOnnn.',
    '...GGGGGGGGOOn..',
    '....ddddddd.....',
    '...oo....oo.....',
    '...oo.....oo....',
    '...KK.....KK....'
  ]);
  SPR.fox_r0 = mirrorSprite(SPR.fox_l0);
  SPR.fox_r1 = mirrorSprite(SPR.fox_l1);

  // hurt flash versions
  for (const k of ['fox_d0', 'fox_u0', 'fox_l0', 'fox_r0']) {
    SPR[k + '_flash'] = tintSprite(SPR[k], '#ffffff', 0.85);
  }

  // ---------------- ENEMIES ----------------
  // Slime (green) — 2 frames
  S('slime0', [
    '................',
    '................',
    '................',
    '.....VVVVVV.....',
    '....VVVVVVVV....',
    '...VVWKVVKWVV...',
    '...VVVVVVVVVV...',
    '..VVVVVVVVVVVV..',
    '..VvVVVVVVVVvV..',
    '..vvvVVVVVVvvv..',
    '...vvvvvvvvvv...',
    '................',
    '................',
    '................',
    '................',
    '................'
  ]);
  S('slime1', [
    '................',
    '................',
    '................',
    '................',
    '................',
    '....VVVVVVVV....',
    '...VVWKVVKWVV...',
    '..VVVVVVVVVVVV..',
    '.VVVVVVVVVVVVVV.',
    '.VvVVVVVVVVVVvV.',
    '.vvvvVVVVVVvvvv.',
    '..vvvvvvvvvvvv..',
    '................',
    '................',
    '................',
    '................'
  ]);
  SPR.slimeR0 = tintSprite(SPR.slime0, '#d84848', 0.45);
  SPR.slimeR1 = tintSprite(SPR.slime1, '#d84848', 0.45);

  // Spitter (octopus-ish shooter)
  S('spit0', [
    '................',
    '................',
    '....RRRRRRRR....',
    '...RRRRRRRRRR...',
    '..RRWKRRRRKWRR..',
    '..RRRRRRRRRRRR..',
    '..RRRRrrrrRRRR..',
    '..RRRrXXXXrRRR..',
    '...RRrXKKXrRR...',
    '...RRRrrrrRRR...',
    '..rRRrRRRRrRRr..',
    '..rRr.rRRr.rRr..',
    '..r.r..rr...rr..',
    '................',
    '................',
    '................'
  ]);
  S('spit1', [
    '................',
    '................',
    '....RRRRRRRR....',
    '...RRRRRRRRRR...',
    '..RRWKRRRRKWRR..',
    '..RRRRRRRRRRRR..',
    '..RRRRrrrrRRRR..',
    '..RRRrXXXXrRRR..',
    '...RRrXKKXrRR...',
    '...RRRrrrrRRR...',
    '..rRrRRRRRRrRr..',
    '..rr.rRRRRr.rr..',
    '......rrrr......',
    '................',
    '................',
    '................'
  ]);

  // Bat
  S('bat0', [
    '................',
    '................',
    '................',
    '.PP..........PP.',
    '.PPP........PPP.',
    '.PPPP.PPPP.PPPP.',
    '..PPPPPPPPPPPP..',
    '...PPWKPPKWPP...',
    '....PPPPPPPP....',
    '.....P.PP.P.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................'
  ]);
  S('bat1', [
    '................',
    '................',
    '................',
    '................',
    '................',
    '......PPPP......',
    '..PPPPPPPPPPPP..',
    '.PPPPPWKPPKWPPP.',
    '.PP..PPPPPPP.PP.',
    '......P.PP.P....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................'
  ]);

  // Skeleton soldier
  S('skel0', [
    '................',
    '....WWWWWWWW....',
    '...WWWWWWWWWW...',
    '...WKKWWWWKKW...',
    '...WWWWWWWWWW...',
    '....WKWKWKWW....',
    '.....WWWWWW.....',
    '....llllllll....',
    '...lWlWWWWlWl...',
    '...lWlWWWWlWl...',
    '....lWWWWWWl....',
    '.....WWWWWW.....',
    '....WW....WW....',
    '....WW....WW....',
    '...WW......WW...',
    '................'
  ]);
  S('skel1', [
    '................',
    '....WWWWWWWW....',
    '...WWWWWWWWWW...',
    '...WKKWWWWKKW...',
    '...WWWWWWWWWW...',
    '....WKWKWKWW....',
    '.....WWWWWW.....',
    '....llllllll....',
    '...lWlWWWWlWl...',
    '...lWlWWWWlWl...',
    '....lWWWWWWl....',
    '.....WWWWWW.....',
    '....WW....WW....',
    '...WW......WW...',
    '....WW....WW....',
    '................'
  ]);

  // Ghost (graveyard)
  S('ghost0', [
    '................',
    '....UUUUUUUU....',
    '...UUUUUUUUUU...',
    '..UUUUUUUUUUUU..',
    '..UUKKUUUUKKUU..',
    '..UUKKUUUUKKUU..',
    '..UUUUUUUUUUUU..',
    '..UUUUUKKUUUUU..',
    '..UUUUUUUUUUUU..',
    '..UUUUUUUUUUUU..',
    '..UUUUUUUUUUUU..',
    '..UU.UUU.UUU.U..',
    '..U...UU..UU....',
    '................',
    '................',
    '................'
  ], { outline: false });
  S('ghost1', [
    '................',
    '....UUUUUUUU....',
    '...UUUUUUUUUU...',
    '..UUUUUUUUUUUU..',
    '..UUKKUUUUKKUU..',
    '..UUKKUUUUKKUU..',
    '..UUUUUUUUUUUU..',
    '..UUUUUKKUUUUU..',
    '..UUUUUUUUUUUU..',
    '..UUUUUUUUUUUU..',
    '..UUUUUUUUUUUU..',
    '..U.UUU.UUU.UU..',
    '....UU..UU...U..',
    '................',
    '................',
    '................'
  ], { outline: false });

  // Royal Slime (miniboss, 24x24)
  S('bigslime0', [
    '..........YY............',
    '......Y...YY...Y........',
    '......YY..YY..YY........',
    '......YYYYYYYYYY........',
    '......YYYYYYYYYY........',
    '.......VVVVVVVV.........',
    '.....VVVVVVVVVVVV.......',
    '....VVVVVVVVVVVVVV......',
    '...VVVWWKVVVVKWWVVV.....',
    '...VVVWKKVVVVKKWVVV.....',
    '..VVVVVVVVVVVVVVVVVV....',
    '..VVVVVVVVVVVVVVVVVV....',
    '..VVVVVVVKKKKVVVVVVV....',
    '.VVVVVVVVKKKKVVVVVVVV...',
    '.VVvVVVVVVVVVVVVVVvVV...',
    '.VvvvVVVVVVVVVVVVvvvV...',
    '.vvvvvVVVVVVVVVVvvvvv...',
    '..vvvvvvvvvvvvvvvvvv....',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................'
  ]);
  S('bigslime1', [
    '........................',
    '..........YY............',
    '......Y...YY...Y........',
    '......YY..YY..YY........',
    '......YYYYYYYYYY........',
    '......YYYYYYYYYY........',
    '.......VVVVVVVV.........',
    '.....VVVVVVVVVVVV.......',
    '....VVVVVVVVVVVVVV......',
    '...VVVWWKVVVVKWWVVV.....',
    '...VVVWKKVVVVKKWVVV.....',
    '..VVVVVVVVVVVVVVVVVV....',
    '.VVVVVVVVVVVVVVVVVVVV...',
    'VVVVVVVVVKKKKVVVVVVVVV..',
    'VVvVVVVVVKKKKVVVVVVvVV..',
    'VvvvVVVVVVVVVVVVVVvvvV..',
    'vvvvvVVVVVVVVVVVVvvvvv..',
    '.vvvvvvvvvvvvvvvvvvvv...',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................'
  ]);

  // Gloom Knight (boss, 24x24) — frame 0/1 walk, shield held front
  S('boss0', [
    '........TTTTTTTT........',
    '.......TTTTTTTTTT.......',
    '.......TTRRTTTTRR.......',
    '.......TTRRTTTTRR.......',
    '.......TTTTTTTTTT.......',
    '........TTTTTTTT........',
    '......PPTTTTTTTTPP......',
    '....PPPPPPPPPPPPPPPP....',
    '...PPPPPPPPPPPPPPPPPP...',
    '...PPpPPPPPPPPPPPPpPP...',
    '..SSPpPPPPppppPPPPpPSS..',
    '..SSPpPPPppppppPPPpPSS..',
    '..SSPpPPPpPPPPpPPPpPSS..',
    '..SSPpPPPppppppPPPpPSS..',
    '..SSPpPPPPppppPPPPpPSS..',
    '..SSPPPPPPPPPPPPPPPPSS..',
    '..SS.PPPPPPPPPPPPPP.SS..',
    '......PPPP....PPPP......',
    '......TTTT....TTTT......',
    '......TTTT....TTTT......',
    '.....TTTT......TTTT.....',
    '........................',
    '........................',
    '........................'
  ]);
  S('boss1', [
    '........TTTTTTTT........',
    '.......TTTTTTTTTT.......',
    '.......TTRRTTTTRR.......',
    '.......TTRRTTTTRR.......',
    '.......TTTTTTTTTT.......',
    '........TTTTTTTT........',
    '......PPTTTTTTTTPP......',
    '....PPPPPPPPPPPPPPPP....',
    '...PPPPPPPPPPPPPPPPPP...',
    '...PPpPPPPPPPPPPPPpPP...',
    '..SSPpPPPPppppPPPPpPSS..',
    '..SSPpPPPppppppPPPpPSS..',
    '..SSPpPPPpPPPPpPPPpPSS..',
    '..SSPpPPPppppppPPPpPSS..',
    '..SSPpPPPPppppPPPPpPSS..',
    '..SSPPPPPPPPPPPPPPPPSS..',
    '..SS.PPPPPPPPPPPPPP.SS..',
    '......PPPP....PPPP......',
    '......TTTT....TTTT......',
    '.....TTTT......TTTT.....',
    '......TTTT....TTTT......',
    '........................',
    '........................',
    '........................'
  ]);
  SPR.boss_stun = tintSprite(SPR.boss0, '#f2cf4a', 0.5);
  SPR.boss_rage0 = tintSprite(SPR.boss0, '#d83838', 0.35);
  SPR.boss_rage1 = tintSprite(SPR.boss1, '#d83838', 0.35);

  // boss shield (drawn in front, 12x16)
  S('shield', [
    '.llllllllll.',
    'llSSSSSSSSll',
    'lSSSUUUUSSSl',
    'lSSUUUUUUSSl',
    'lSSUSSSSUSSl',
    'lSSUSYYSUSSl',
    'lSSUSYYSUSSl',
    'lSSUSSSSUSSl',
    'lSSUUUUUUSSl',
    'lSSSUUUUSSSl',
    'llSSSSSSSSll',
    '.lSSSSSSSSl.',
    '.llSSSSSSll.',
    '..llSSSSll..',
    '...llSSll...',
    '....llll....'
  ]);

  // ---------------- NPCs ----------------
  S('elder', [
    '................',
    '....llllllll....',
    '...llllllllll...',
    '...lWWWWWWWWl...',
    '...lWKWWWWKWl...',
    '...lWWWWWWWWl...',
    '....WWlWWlWW....',
    '....WWWWWWWW....',
    '.....WWWWWW.....',
    '....RRRRRRRR....',
    '...RRRRRRRRRR...',
    '...RRRyyyyRRR...',
    '...RRRRRRRRRR...',
    '....rrrrrrrr....',
    '....rr....rr....',
    '....KK....KK....'
  ]);
  S('shopkeep', [
    '................',
    '....mmmmmmmm....',
    '...mmmmmmmmmm...',
    '...mnnnnnnnnm...',
    '...mnKnnnnKnm...',
    '...mnnnnnnnnm...',
    '....nnmnnmnn....',
    '....nnnnnnnn....',
    '.....nnnnnn.....',
    '....BBBBBBBB....',
    '...BBBBBBBBBB...',
    '...BBByyyyBBB...',
    '...BBBBBBBBBB...',
    '....bbbbbbbb....',
    '....bb....bb....',
    '....KK....KK....'
  ]);
  S('granny', [
    '................',
    '....llllllll....',
    '...llllllllll...',
    '...lnnnnnnnnl...',
    '...lnKnnnnKnl...',
    '...lnnnnnnnnl...',
    '....nnnnnnnn....',
    '.....nnnnnn.....',
    '....PPPPPPPP....',
    '...PPPPPPPPPP...',
    '...PPPPPPPPPP...',
    '...PPPPPPPPPP...',
    '...PPPPPPPPPP...',
    '....pppppppp....',
    '....pp....pp....',
    '....KK....KK....'
  ]);
  S('kid', [
    '................',
    '................',
    '................',
    '.....mmmmmm.....',
    '....mmmmmmmm....',
    '....nKnnnnKn....',
    '....nnnnnnnn....',
    '.....nnnnnn.....',
    '....YYYYYYYY....',
    '....YYYYYYYY....',
    '....YYYYYYYY....',
    '.....yyyyyy.....',
    '.....nn..nn.....',
    '.....KK..KK.....',
    '................',
    '................'
  ]);
  S('fairy_npc', [
    '................',
    '................',
    '....C......C....',
    '...CCC....CCC...',
    '..CCCCC..CCCCC..',
    '..CCCWWWWWWCCC..',
    '...CCWWKKWWCC...',
    '...CCWWWWWWCC...',
    '..CCCCWWWWCCCC..',
    '..CCCC.WW.CCCC..',
    '...CC..WW..CC...',
    '........W.......',
    '................',
    '................',
    '................',
    '................'
  ], { outline: false });

  // ---------------- ITEMS (16x16) ----------------
  S('it_sword', [
    '................',
    '.......WW.......',
    '......WWcW......',
    '......WWcW......',
    '......WWcW......',
    '......WWcW......',
    '......WWcW......',
    '......WWcW......',
    '......WWcW......',
    '....yYYYYYYy....',
    '....yYYYYYYy....',
    '......YYYY......',
    '......yYYy......',
    '......yYYy......',
    '.......yy.......',
    '................'
  ]);
  S('it_bow', [
    '................',
    '....MM..........',
    '...MMHM.........',
    '...MHM..........',
    '..MMH...........',
    '..MH......W.....',
    '..MH.....WW.....',
    '..MHWWWWWWWW....',
    '..MH.....WW.....',
    '..MH......W.....',
    '..MMH...........',
    '...MHM..........',
    '...MMHM.........',
    '....MM..........',
    '................',
    '................'
  ]);
  S('it_lantern', [
    '................',
    '......yyyy......',
    '.....y....y.....',
    '.....y....y.....',
    '....yyyyyyyy....',
    '....y.FFFF.y....',
    '....y.FFFF.y....',
    '....yFFWWFFy....',
    '....yFFWWFFy....',
    '....y.FFFF.y....',
    '....y.ffff.y....',
    '....yyyyyyyy....',
    '.....yyyyyy.....',
    '................',
    '................',
    '................'
  ]);
  S('it_crown', [
    '................',
    '................',
    '...G.........G..',
    '..YGY..Y...YGY..',
    '..YY..YYY...YY..',
    '..YY.YYYYY..YY..',
    '..YYYYYYYYYYYY..',
    '..YYYYYYYYYYYY..',
    '..YYGYYYYYYGYY..',
    '..YYGYYRRYYGYY..',
    '..YYYYYRRYYYYY..',
    '..YYYYYYYYYYYY..',
    '..yyyyyyyyyyyy..',
    '................',
    '................',
    '................'
  ]);
  S('it_heartcont', [
    '................',
    '................',
    '...RRR....RRR...',
    '..RRXRR..RRXRR..',
    '..RXXRR..RRRRR..',
    '.RRXRRRRRRRRRRR.',
    '.RRRRRRRRRRRRRR.',
    '.RRRRRRRRRRRRRR.',
    '..RRRRRRRRRRRR..',
    '...RRRRRRRRRR...',
    '....RRRRRRRR....',
    '.....RRRRRR.....',
    '......RRRR......',
    '.......RR.......',
    '................',
    '................'
  ]);
  S('it_bosskey', [
    '................',
    '................',
    '....PPPP........',
    '...PP..PP.......',
    '...PP..PP.......',
    '....PPPP........',
    '.....PP.........',
    '.....PP.........',
    '.....PPPPPPPPP..',
    '.....PP..P..P...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................'
  ]);

  // ---------------- PICKUPS (8x8 drawn in 16 grid for ease) ----------------
  S('heart', [
    '........',
    '.RR..RR.',
    'RXXRRRRR',
    'RXXRRRRR',
    'RRRRRRRR',
    '.RRRRRR.',
    '..RRRR..',
    '...RR...'
  ]);
  S('gem', [
    '........',
    '...CC...',
    '..CWCC..',
    '.CWCCCC.',
    '.CCCCCC.',
    '..CCCC..',
    '...CC...',
    '........'
  ]);
  S('gem_big', [
    '........',
    '...YY...',
    '..YWYY..',
    '.YWYYYY.',
    '.YYYYYY.',
    '..YYYY..',
    '...YY...',
    '........'
  ]);
  S('key', [
    '..YY....',
    '.Y..Y...',
    '.Y..Y...',
    '..YY....',
    '..Y.....',
    '..Y.....',
    '..YYY...',
    '..Y.....'
  ]);
  S('bomb_pickup', [
    '....l...',
    '...l....',
    '..KKK...',
    '.KKkKK..',
    '.KkKKK..',
    '.KKKKK..',
    '..KKK...',
    '........'
  ]);
  S('arrow_pickup', [
    '...W....',
    '..WWW...',
    '...M....',
    '...M....',
    '...M....',
    '...M....',
    '..HMH...',
    '...M....'
  ]);

  // ---------------- OBJECTS ----------------
  S('chest', [
    '................',
    '..mmmmmmmmmmmm..',
    '.mMMMMMMMMMMMm..',
    '.mMMMMMMMMMMMm..',
    '.mMMMMMMMMMMMm..',
    '.mmmmmmmmmmmmm..',
    '.mMMMMyYyMMMMm..',
    '.mMMMMyyyMMMMm..',
    '.mMMMMMyMMMMMm..',
    '.mMMMMMMMMMMMm..',
    '.mmmmmmmmmmmmm..',
    '................',
    '................',
    '................',
    '................',
    '................'
  ]);
  S('chest_open', [
    '................',
    '..mmmmmmmmmmmm..',
    '.mKKKKKKKKKKKm..',
    '.mKKKKKKKKKKKm..',
    '.mKKKKKKKKKKKm..',
    '.mmmmmmmmmmmmm..',
    '.mMMMMMMMMMMMm..',
    '.mMMMMMMMMMMMm..',
    '.mMMMMMMMMMMMm..',
    '.mMMMMMMMMMMMm..',
    '.mmmmmmmmmmmmm..',
    '................',
    '................',
    '................',
    '................',
    '................'
  ]);
  S('bomb', [
    '................',
    '......l.........',
    '.....l..........',
    '....KKKK........',
    '...KKkKKK.......',
    '...KkKKKK.......',
    '...KKKKKK.......',
    '....KKKK........',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................'
  ]);
  S('rock_proj', [
    '........',
    '..ggg...',
    '.glggg..',
    '.ggggg..',
    '.gkgkg..',
    '..ggg...',
    '........',
    '........'
  ]);
  S('gloom_proj', [
    '........',
    '...PP...',
    '..PqqP..',
    '.PqWWqP.',
    '.PqWWqP.',
    '..PqqP..',
    '...PP...',
    '........'
  ], { outline: false });

  // sword beam
  S('beam', [
    '...CC...',
    '..CWWC..',
    '.CWWWWC.',
    '..CWWC..',
    '...CC...',
    '........',
    '........',
    '........'
  ], { outline: false });
})();

// ============================================================
// BITMAP FONT (3x5)
// ============================================================
const FONT = (() => {
  const G = {
    A: [2,5,7,5,5], B: [6,5,6,5,6], C: [3,4,4,4,3], D: [6,5,5,5,6], E: [7,4,6,4,7],
    F: [7,4,6,4,4], G: [3,4,5,5,3], H: [5,5,7,5,5], I: [7,2,2,2,7], J: [1,1,1,5,2],
    K: [5,5,6,5,5], L: [4,4,4,4,7], M: [5,7,7,5,5], N: [5,7,7,7,5], O: [2,5,5,5,2],
    P: [6,5,6,4,4], Q: [2,5,5,7,3], R: [6,5,6,5,5], S: [3,4,2,1,6], T: [7,2,2,2,2],
    U: [5,5,5,5,7], V: [5,5,5,5,2], W: [5,5,7,7,5], X: [5,5,2,5,5], Y: [5,5,2,2,2],
    Z: [7,1,2,4,7],
    '0': [2,5,5,5,2], '1': [2,6,2,2,7], '2': [6,1,2,4,7], '3': [6,1,2,1,6], '4': [5,5,7,1,1],
    '5': [7,4,6,1,6], '6': [3,4,6,5,2], '7': [7,1,2,2,2], '8': [2,5,2,5,2], '9': [2,5,3,1,6],
    ' ': [0,0,0,0,0], '.': [0,0,0,0,2], ',': [0,0,0,2,4], '!': [2,2,2,0,2], '?': [6,1,2,0,2],
    "'": [2,2,0,0,0], '-': [0,0,7,0,0], ':': [0,2,0,2,0], '/': [1,1,2,4,4], '<': [1,2,4,2,1],
    '>': [4,2,1,2,4], '*': [5,2,7,2,5], '+': [0,2,7,2,0], '(': [1,2,2,2,1], ')': [4,2,2,2,4]
  };
  const cache = {};
  function glyph(ch, color) {
    const key = ch + color;
    if (cache[key]) return cache[key];
    const rows = G[ch] || G['?'];
    const cv = document.createElement('canvas');
    cv.width = 3; cv.height = 5;
    const x = cv.getContext('2d');
    x.fillStyle = color;
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 3; i++)
        if (rows[j] & (4 >> i)) x.fillRect(i, j, 1, 1);
    cache[key] = cv;
    return cv;
  }
  function draw(ctx, text, x, y, color = '#f4f4f0') {
    text = String(text).toUpperCase();
    let cx = x;
    for (const ch of text) {
      if (ch === '\n') { y += 7; cx = x; continue; }
      ctx.drawImage(glyph(ch, color), cx, y);
      cx += 4;
    }
  }
  function width(text) { return String(text).length * 4 - 1; }
  return { draw, width };
})();

// ============================================================
// BITMAP FONT (5x7) — larger, readable font for dialog & UI
// ============================================================
const FONT5 = (() => {
  const G = {
    A: [14,17,17,31,17,17,17], B: [30,17,17,30,17,17,30], C: [14,17,16,16,16,17,14],
    D: [30,17,17,17,17,17,30], E: [31,16,16,30,16,16,31], F: [31,16,16,30,16,16,16],
    G: [14,17,16,23,17,17,14], H: [17,17,17,31,17,17,17], I: [14,4,4,4,4,4,14],
    J: [7,2,2,2,2,18,12],      K: [17,18,20,24,20,18,17], L: [16,16,16,16,16,16,31],
    M: [17,27,21,21,17,17,17], N: [17,17,25,21,19,17,17], O: [14,17,17,17,17,17,14],
    P: [30,17,17,30,16,16,16], Q: [14,17,17,17,21,18,13], R: [30,17,17,30,20,18,17],
    S: [14,17,16,14,1,17,14],  T: [31,4,4,4,4,4,4],       U: [17,17,17,17,17,17,14],
    V: [17,17,17,17,17,10,4],  W: [17,17,17,21,21,27,17], X: [17,17,10,4,10,17,17],
    Y: [17,17,17,10,4,4,4],    Z: [31,1,2,4,8,16,31],
    '0': [14,17,19,21,25,17,14], '1': [4,12,4,4,4,4,14],  '2': [14,17,1,2,4,8,31],
    '3': [31,2,4,2,1,17,14],   '4': [2,6,10,18,31,2,2],   '5': [31,16,30,1,1,17,14],
    '6': [6,8,16,30,17,17,14], '7': [31,1,2,4,8,8,8],     '8': [14,17,17,14,17,17,14],
    '9': [14,17,17,15,1,2,12],
    ' ': [0,0,0,0,0,0,0], '.': [0,0,0,0,0,12,12], ',': [0,0,0,0,12,4,8],
    '!': [4,4,4,4,4,0,4], '?': [14,17,1,2,4,0,4], "'": [4,4,8,0,0,0,0],
    '-': [0,0,0,31,0,0,0], ':': [0,12,12,0,12,12,0], '/': [1,1,2,4,8,16,16],
    '<': [2,4,8,16,8,4,2], '>': [8,4,2,1,2,4,8], '*': [0,4,21,14,21,4,0],
    '+': [0,4,4,31,4,4,0], '(': [2,4,8,8,8,4,2], ')': [8,4,2,2,2,4,8]
  };
  const cache = {};
  function glyph(ch, color) {
    const key = ch + color;
    if (cache[key]) return cache[key];
    const rows = G[ch] || G['?'];
    const cv = document.createElement('canvas');
    cv.width = 5; cv.height = 7;
    const x = cv.getContext('2d');
    x.fillStyle = color;
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 5; i++)
        if (rows[j] & (16 >> i)) x.fillRect(i, j, 1, 1);
    cache[key] = cv;
    return cv;
  }
  function draw(ctx, text, x, y, color = '#f4f4f0') {
    text = String(text).toUpperCase();
    let cx = x;
    for (const ch of text) {
      if (ch === '\n') { y += 9; cx = x; continue; }
      ctx.drawImage(glyph(ch, color), cx, y);
      cx += 6;
    }
  }
  function width(text) { return String(text).length * 6 - 1; }
  return { draw, width };
})();

// ============================================================
// TILE ATLAS — procedural tile art
// ============================================================
const T = {
  GRASS: 0, FLOWERS: 1, TREE: 2, WATER: 3, SAND: 4, ROCK: 5, BUSH: 6, PATH: 7,
  CRACK: 8, BRIDGE: 9, FENCE: 10, HWALL: 11, HDOOR: 12, CAVE: 13, STUMP: 14,
  DWALL: 20, DFLOOR: 21, DOOR_LOCK: 22, DOOR_BOSS: 23, DOOR_SHUT: 24, STAIRS: 25,
  DCRACK: 26, TORCH: 27, STATUE: 28, DOOR_OPEN: 29,
  WFLOOR: 30, WWALL: 31, RUG: 32, COUNTER: 33, GRAVE: 34, POND: 35, ROOF: 36,
  SIGN: 37, WATERFALL: 38
};

const SOLID_TILES = new Set([
  T.TREE, T.WATER, T.ROCK, T.BUSH, T.FENCE, T.HWALL, T.CRACK, T.STUMP,
  T.DWALL, T.DOOR_LOCK, T.DOOR_BOSS, T.DOOR_SHUT, T.DCRACK, T.TORCH, T.STATUE,
  T.WWALL, T.COUNTER, T.GRAVE, T.POND, T.ROOF, T.SIGN, T.WATERFALL
]);

// seeded PRNG for consistent texture
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const TileArt = (() => {
  const FRAMES = 2;
  const COLS = 40;
  const atlas = document.createElement('canvas');
  atlas.width = COLS * 16;
  atlas.height = FRAMES * 16;
  const x = atlas.getContext('2d');

  function px(i, j, c) { x.fillStyle = c; x.fillRect(i, j, 1, 1); }

  function drawGrassBase(ox, oy, seed) {
    x.fillStyle = '#4f9e52';
    x.fillRect(ox, oy, 16, 16);
    const r = makeRng(seed);
    for (let n = 0; n < 13; n++) {
      const i = (r() * 16) | 0, j = (r() * 16) | 0;
      px(ox + i, oy + j, r() < 0.5 ? '#3e8948' : '#63b45e');
    }
  }
  function drawDirtBase(ox, oy, seed) {
    x.fillStyle = '#d9bd7c';
    x.fillRect(ox, oy, 16, 16);
    const r = makeRng(seed);
    for (let n = 0; n < 10; n++) {
      const i = (r() * 16) | 0, j = (r() * 16) | 0;
      px(ox + i, oy + j, r() < 0.5 ? '#c4a868' : '#e6cf94');
    }
  }
  function drawStoneBase(ox, oy, seed, base, dark, light) {
    x.fillStyle = base; x.fillRect(ox, oy, 16, 16);
    const r = makeRng(seed);
    for (let n = 0; n < 12; n++) {
      const i = (r() * 16) | 0, j = (r() * 16) | 0;
      px(ox + i, oy + j, r() < 0.5 ? dark : light);
    }
  }

  function draw(id, frame, fn) {
    const ox = id * 16, oy = frame * 16;
    x.save();
    x.beginPath(); x.rect(ox, oy, 16, 16); x.clip();
    fn(ox, oy);
    x.restore();
  }

  for (let f = 0; f < FRAMES; f++) {
    // GRASS
    draw(T.GRASS, f, (ox, oy) => drawGrassBase(ox, oy, 7));
    // FLOWERS (sway between frames)
    draw(T.FLOWERS, f, (ox, oy) => {
      drawGrassBase(ox, oy, 21);
      const fy = f === 0 ? 0 : 1;
      px(ox + 3, oy + 4 + fy, '#f4f4f0'); px(ox + 4, oy + 4 + fy, '#f2cf4a');
      px(ox + 11, oy + 9 - fy, '#f47070'); px(ox + 12, oy + 9 - fy, '#f4f4f0');
      px(ox + 7, oy + 12 + fy, '#f2cf4a');
    });
    // TREE
    draw(T.TREE, f, (ox, oy) => {
      drawGrassBase(ox, oy, 33);
      x.fillStyle = '#1d5c2a'; x.fillRect(ox + 1, oy + 1, 14, 12);
      x.fillStyle = '#2e7d3a'; x.fillRect(ox + 2, oy + 2, 12, 10);
      x.fillStyle = '#3f9e4a';
      x.fillRect(ox + 3, oy + 3, 5, 3); x.fillRect(ox + 9, oy + 5, 4, 2);
      x.fillRect(ox + 4, oy + 8, 3, 2);
      x.fillStyle = '#1d5c2a';
      x.fillRect(ox + 7, oy + 6, 2, 2); x.fillRect(ox + 11, oy + 9, 2, 2);
      x.fillStyle = '#5c3a1a'; x.fillRect(ox + 6, oy + 13, 4, 3);
      x.fillStyle = '#8a5a2c'; x.fillRect(ox + 7, oy + 13, 2, 3);
    });
    // WATER (animated)
    draw(T.WATER, f, (ox, oy) => {
      x.fillStyle = '#2a64c8'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#3c80e0';
      const off = f === 0 ? 0 : 2;
      for (let j = 0; j < 16; j += 4) {
        x.fillRect(ox + ((j + off) % 8), oy + j + 1, 5, 1);
        x.fillRect(ox + ((j + off + 8) % 12) + 2, oy + j + 3, 3, 1);
      }
      x.fillStyle = '#9cc8f8';
      px(ox + (f === 0 ? 4 : 10), oy + 2, '#9cc8f8');
      px(ox + (f === 0 ? 12 : 6), oy + 10, '#9cc8f8');
    });
    // WATERFALL
    draw(T.WATERFALL, f, (ox, oy) => {
      x.fillStyle = '#3c80e0'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#9cc8f8';
      for (let i = 1; i < 16; i += 3) {
        const off = (f === 0 ? 0 : 8);
        x.fillRect(ox + i, oy + ((i * 5 + off) % 16), 1, 4);
      }
      x.fillStyle = '#dceeff';
      x.fillRect(ox, oy + 14 + (f === 0 ? 0 : 1) - 1, 16, 1);
    });
    // SAND
    draw(T.SAND, f, (ox, oy) => {
      x.fillStyle = '#e8d8a0'; x.fillRect(ox, oy, 16, 16);
      const r = makeRng(91);
      for (let n = 0; n < 9; n++) px(ox + (r() * 16 | 0), oy + (r() * 16 | 0), '#d0bc84');
    });
    // ROCK (mountain)
    draw(T.ROCK, f, (ox, oy) => {
      x.fillStyle = '#6e6254'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#9a8a78'; x.fillRect(ox + 1, oy + 1, 14, 14);
      x.fillStyle = '#c0b4a4';
      x.fillRect(ox + 2, oy + 2, 6, 2); x.fillRect(ox + 10, oy + 6, 4, 2);
      x.fillStyle = '#6e6254';
      x.fillRect(ox + 8, oy + 4, 2, 6); x.fillRect(ox + 3, oy + 9, 5, 2);
      x.fillRect(ox + 11, oy + 11, 3, 3);
      x.fillStyle = '#52483c'; x.fillRect(ox, oy + 15, 16, 1);
    });
    // BUSH
    draw(T.BUSH, f, (ox, oy) => {
      drawGrassBase(ox, oy, 55);
      x.fillStyle = '#1d5c2a';
      x.beginPath(); x.arc(ox + 8, oy + 9, 6.5, 0, 7); x.fill();
      x.fillStyle = '#2e8d3a';
      x.beginPath(); x.arc(ox + 8, oy + 8, 5.5, 0, 7); x.fill();
      x.fillStyle = '#4fae54';
      x.fillRect(ox + 5, oy + 5, 3, 2); x.fillRect(ox + 9, oy + 8, 3, 2);
      x.fillStyle = '#1d5c2a';
      x.fillRect(ox + 8, oy + 6, 2, 1); x.fillRect(ox + 5, oy + 10, 2, 1);
    });
    // PATH
    draw(T.PATH, f, (ox, oy) => drawDirtBase(ox, oy, 17));
    // CRACK (bombable rock)
    draw(T.CRACK, f, (ox, oy) => {
      x.fillStyle = '#6e6254'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#9a8a78'; x.fillRect(ox + 1, oy + 1, 14, 14);
      x.fillStyle = '#52483c';
      x.fillRect(ox + 7, oy + 2, 1, 4); x.fillRect(ox + 8, oy + 5, 1, 3);
      x.fillRect(ox + 6, oy + 8, 1, 3); x.fillRect(ox + 8, oy + 10, 1, 4);
      x.fillRect(ox + 5, oy + 5, 2, 1); x.fillRect(ox + 9, oy + 8, 2, 1);
    });
    // BRIDGE
    draw(T.BRIDGE, f, (ox, oy) => {
      x.fillStyle = '#8a5a2c'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#a8742c';
      for (let j = 1; j < 16; j += 4) x.fillRect(ox, oy + j, 16, 2);
      x.fillStyle = '#5c3a1a';
      x.fillRect(ox, oy, 1, 16); x.fillRect(ox + 15, oy, 1, 16);
    });
    // FENCE
    draw(T.FENCE, f, (ox, oy) => {
      drawGrassBase(ox, oy, 73);
      x.fillStyle = '#8a5a2c';
      x.fillRect(ox + 2, oy + 4, 3, 10); x.fillRect(ox + 11, oy + 4, 3, 10);
      x.fillStyle = '#a8742c';
      x.fillRect(ox, oy + 6, 16, 2); x.fillRect(ox, oy + 10, 16, 2);
      x.fillStyle = '#5c3a1a';
      x.fillRect(ox + 2, oy + 13, 3, 1); x.fillRect(ox + 11, oy + 13, 3, 1);
    });
    // HOUSE WALL
    draw(T.HWALL, f, (ox, oy) => {
      x.fillStyle = '#b06a48'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#8a4a30';
      for (let j = 0; j < 16; j += 4) {
        x.fillRect(ox, oy + j + 3, 16, 1);
        const off = (j / 4) % 2 === 0 ? 4 : 10;
        x.fillRect(ox + off, oy + j, 1, 3);
      }
      x.fillStyle = '#c87f5a'; x.fillRect(ox + 1, oy + 1, 2, 1);
    });
    // ROOF
    draw(T.ROOF, f, (ox, oy) => {
      x.fillStyle = '#a83838'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#8c2424';
      for (let j = 2; j < 16; j += 4) x.fillRect(ox, oy + j, 16, 1);
      x.fillStyle = '#c85050';
      for (let j = 0; j < 16; j += 4) x.fillRect(ox + (j % 8 ? 3 : 9), oy + j, 4, 1);
    });
    // HOUSE DOOR
    draw(T.HDOOR, f, (ox, oy) => {
      x.fillStyle = '#b06a48'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#2a1a10'; x.fillRect(ox + 3, oy + 2, 10, 14);
      x.fillStyle = '#5c3a1a'; x.fillRect(ox + 4, oy + 3, 8, 13);
      x.fillStyle = '#8a5a2c'; x.fillRect(ox + 5, oy + 4, 6, 12);
      x.fillStyle = '#f2cf4a'; x.fillRect(ox + 10, oy + 9, 1, 2);
    });
    // CAVE
    draw(T.CAVE, f, (ox, oy) => {
      x.fillStyle = '#6e6254'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#9a8a78'; x.fillRect(ox + 1, oy + 1, 14, 14);
      x.fillStyle = '#10121a';
      x.fillRect(ox + 4, oy + 5, 8, 11);
      x.fillRect(ox + 5, oy + 3, 6, 2);
    });
    // STUMP
    draw(T.STUMP, f, (ox, oy) => {
      drawGrassBase(ox, oy, 99);
      x.fillStyle = '#5c3a1a';
      x.beginPath(); x.arc(ox + 8, oy + 8, 5.5, 0, 7); x.fill();
      x.fillStyle = '#8a5a2c';
      x.beginPath(); x.arc(ox + 8, oy + 8, 4, 0, 7); x.fill();
      x.fillStyle = '#a8742c';
      x.beginPath(); x.arc(ox + 8, oy + 8, 2, 0, 7); x.fill();
    });
    // DUNGEON WALL
    draw(T.DWALL, f, (ox, oy) => {
      x.fillStyle = '#404a5e'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#2c3344';
      for (let j = 0; j < 16; j += 4) {
        x.fillRect(ox, oy + j + 3, 16, 1);
        const off = (j / 4) % 2 === 0 ? 5 : 11;
        x.fillRect(ox + off, oy + j, 1, 3);
      }
      x.fillStyle = '#525e76'; x.fillRect(ox + 1, oy + 1, 3, 1); x.fillRect(ox + 8, oy + 9, 3, 1);
    });
    // DUNGEON FLOOR
    draw(T.DFLOOR, f, (ox, oy) => {
      x.fillStyle = '#2e3444'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#262c3a';
      x.fillRect(ox, oy, 16, 1); x.fillRect(ox, oy, 1, 16);
      const r = makeRng(140);
      for (let n = 0; n < 4; n++) px(ox + (r() * 14 | 0) + 1, oy + (r() * 14 | 0) + 1, '#363e52');
    });
    // LOCKED DOOR
    draw(T.DOOR_LOCK, f, (ox, oy) => {
      x.fillStyle = '#404a5e'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#8a5a2c'; x.fillRect(ox + 2, oy + 2, 12, 14);
      x.fillStyle = '#a8742c'; x.fillRect(ox + 3, oy + 3, 10, 13);
      x.fillStyle = '#f2cf4a';
      x.fillRect(ox + 7, oy + 7, 2, 2); x.fillRect(ox + 7, oy + 9, 2, 3);
      x.fillStyle = '#5c3a1a'; x.fillRect(ox + 3, oy + 8, 10, 1);
    });
    // BOSS DOOR
    draw(T.DOOR_BOSS, f, (ox, oy) => {
      x.fillStyle = '#404a5e'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#552c8e'; x.fillRect(ox + 2, oy + 2, 12, 14);
      x.fillStyle = '#8a4ad8'; x.fillRect(ox + 3, oy + 3, 10, 13);
      x.fillStyle = '#f2cf4a';
      x.fillRect(ox + 6, oy + 6, 4, 2); x.fillRect(ox + 7, oy + 8, 2, 4);
      x.fillStyle = '#10121a'; px(ox + 7, oy + 6, '#10121a'); px(ox + 8, oy + 6, '#10121a');
    });
    // SHUTTER DOOR
    draw(T.DOOR_SHUT, f, (ox, oy) => {
      x.fillStyle = '#404a5e'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#5a6478';
      for (let j = 1; j < 16; j += 3) x.fillRect(ox + 1, oy + j, 14, 2);
      x.fillStyle = '#2c3344';
      for (let j = 0; j < 16; j += 3) x.fillRect(ox + 1, oy + j, 14, 1);
    });
    // OPEN DOOR (dungeon doorway floor)
    draw(T.DOOR_OPEN, f, (ox, oy) => {
      x.fillStyle = '#2e3444'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#1c2230'; x.fillRect(ox, oy, 2, 16); x.fillRect(ox + 14, oy, 2, 16);
    });
    // STAIRS
    draw(T.STAIRS, f, (ox, oy) => {
      x.fillStyle = '#10121a'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#5a6478';
      for (let j = 0; j < 16; j += 4) x.fillRect(ox + 2 + j / 4, oy + j, 12 - j / 2, 2);
    });
    // DUNGEON CRACK
    draw(T.DCRACK, f, (ox, oy) => {
      x.fillStyle = '#404a5e'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#2c3344';
      for (let j = 0; j < 16; j += 4) x.fillRect(ox, oy + j + 3, 16, 1);
      x.fillStyle = '#171c28';
      x.fillRect(ox + 7, oy + 2, 1, 4); x.fillRect(ox + 8, oy + 5, 1, 3);
      x.fillRect(ox + 6, oy + 8, 1, 3); x.fillRect(ox + 8, oy + 10, 1, 4);
      x.fillRect(ox + 5, oy + 5, 2, 1); x.fillRect(ox + 9, oy + 9, 2, 1);
    });
    // TORCH (animated flame)
    draw(T.TORCH, f, (ox, oy) => {
      x.fillStyle = '#404a5e'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#2c3344';
      for (let j = 0; j < 16; j += 4) x.fillRect(ox, oy + j + 3, 16, 1);
      x.fillStyle = '#8a5a2c'; x.fillRect(ox + 7, oy + 8, 2, 6);
      x.fillStyle = '#f47020';
      if (f === 0) { x.fillRect(ox + 6, oy + 4, 4, 4); x.fillRect(ox + 7, oy + 2, 2, 2); }
      else { x.fillRect(ox + 6, oy + 3, 4, 5); x.fillRect(ox + 7, oy + 1, 2, 2); }
      x.fillStyle = '#ffb838';
      x.fillRect(ox + 7, oy + 5, 2, 3);
      x.fillStyle = '#fff0a0'; px(ox + (f === 0 ? 7 : 8), oy + 6, '#fff0a0');
    });
    // STATUE
    draw(T.STATUE, f, (ox, oy) => {
      x.fillStyle = '#2e3444'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#5a6478';
      x.fillRect(ox + 4, oy + 12, 8, 3);
      x.fillRect(ox + 5, oy + 5, 6, 7);
      x.fillRect(ox + 5, oy + 1, 6, 4);
      x.fillStyle = '#7a86a0';
      x.fillRect(ox + 6, oy + 2, 2, 2); x.fillRect(ox + 6, oy + 6, 1, 5);
      x.fillStyle = '#10121a';
      x.fillRect(ox + 6, oy + 3, 1, 1); x.fillRect(ox + 9, oy + 3, 1, 1);
    });
    // WOOD FLOOR
    draw(T.WFLOOR, f, (ox, oy) => {
      x.fillStyle = '#b08850'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#98744c';
      for (let j = 3; j < 16; j += 4) x.fillRect(ox, oy + j, 16, 1);
      x.fillStyle = '#8a6a3a';
      px(ox + 4, oy + 1, '#8a6a3a'); px(ox + 12, oy + 9, '#8a6a3a');
    });
    // WOOD WALL
    draw(T.WWALL, f, (ox, oy) => {
      x.fillStyle = '#8a5a2c'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#6a4420';
      for (let i = 3; i < 16; i += 4) x.fillRect(ox + i, oy, 1, 16);
      x.fillStyle = '#a8742c'; x.fillRect(ox, oy + 14, 16, 1);
      x.fillStyle = '#5c3a1a'; x.fillRect(ox, oy + 15, 16, 1);
    });
    // RUG
    draw(T.RUG, f, (ox, oy) => {
      x.fillStyle = '#a83838'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#c85050'; x.fillRect(ox + 2, oy + 2, 12, 12);
      x.fillStyle = '#f2cf4a';
      x.fillRect(ox + 4, oy + 4, 8, 1); x.fillRect(ox + 4, oy + 11, 8, 1);
      x.fillRect(ox + 4, oy + 4, 1, 8); x.fillRect(ox + 11, oy + 4, 1, 8);
    });
    // COUNTER
    draw(T.COUNTER, f, (ox, oy) => {
      x.fillStyle = '#b08850'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#caa46a'; x.fillRect(ox, oy, 16, 6);
      x.fillStyle = '#8a6a3a'; x.fillRect(ox, oy + 6, 16, 2);
      x.fillStyle = '#6a4420';
      for (let i = 3; i < 16; i += 5) x.fillRect(ox + i, oy + 8, 1, 8);
    });
    // GRAVE
    draw(T.GRAVE, f, (ox, oy) => {
      drawGrassBase(ox, oy, 113);
      x.fillStyle = '#5a6478';
      x.fillRect(ox + 4, oy + 4, 8, 10);
      x.fillRect(ox + 5, oy + 2, 6, 2);
      x.fillStyle = '#7a86a0';
      x.fillRect(ox + 5, oy + 3, 2, 9);
      x.fillStyle = '#404a5e';
      x.fillRect(ox + 6, oy + 6, 4, 1); x.fillRect(ox + 7, oy + 5, 2, 3);
      x.fillStyle = '#3e8948'; x.fillRect(ox + 3, oy + 13, 3, 2);
    });
    // POND (fairy water)
    draw(T.POND, f, (ox, oy) => {
      x.fillStyle = '#3c80e0'; x.fillRect(ox, oy, 16, 16);
      x.fillStyle = '#7ab4f4';
      const off = f === 0 ? 0 : 2;
      for (let j = 1; j < 16; j += 5) x.fillRect(ox + ((j + off) % 9), oy + j, 6, 1);
      x.fillStyle = '#dceeff';
      px(ox + (f === 0 ? 3 : 11), oy + 4, '#dceeff');
      px(ox + (f === 0 ? 12 : 5), oy + 11, '#dceeff');
    });
    // SIGN
    draw(T.SIGN, f, (ox, oy) => {
      drawGrassBase(ox, oy, 127);
      x.fillStyle = '#5c3a1a'; x.fillRect(ox + 7, oy + 8, 2, 7);
      x.fillStyle = '#8a5a2c'; x.fillRect(ox + 2, oy + 2, 12, 7);
      x.fillStyle = '#a8742c'; x.fillRect(ox + 3, oy + 3, 10, 5);
      x.fillStyle = '#5c3a1a';
      x.fillRect(ox + 4, oy + 4, 7, 1); x.fillRect(ox + 4, oy + 6, 5, 1);
    });
  }

  function drawTile(ctx, id, dx, dy, frame = 0) {
    ctx.drawImage(atlas, id * 16, (frame % FRAMES) * 16, 16, 16, dx, dy, 16, 16);
  }

  return { drawTile, atlas };
})();

// ============================================================
// EMBERVALE — world.js
// Maps, screens, warps, NPCs, dialog, spawn tables
// ============================================================
'use strict';

// char -> tile id
const CHAR_TILE = {
  '.': T.GRASS, ',': T.FLOWERS, 'T': T.TREE, 'W': T.WATER, 'S': T.SAND,
  'R': T.ROCK, 'B': T.BUSH, 'P': T.PATH, 'C': T.CRACK, '=': T.BRIDGE,
  'F': T.FENCE, 'H': T.HWALL, 'D': T.HDOOR, 'O': T.CAVE, 'U': T.STUMP,
  'V': T.ROOF, 's': T.SIGN, 'f': T.WATERFALL, 'p': T.POND, 'g': T.GRAVE,
  '#': T.DWALL, '_': T.DFLOOR, 'L': T.DOOR_LOCK, 'X': T.DOOR_BOSS,
  'G': T.DOOR_SHUT, '>': T.STAIRS, 'c': T.DCRACK, 't': T.TORCH, 'A': T.STATUE,
  'o': T.DOOR_OPEN, 'w': T.WFLOOR, 'h': T.WWALL, 'r': T.RUG, 'n': T.COUNTER
};

// ============================================================
// DIALOG
// ============================================================
// Text is word-wrapped automatically by the dialog renderer;
// '\n' forces a hard line break (used for signs and lists).
const DIALOG = {
  elder_pre: "AH... RUA OF THE EMBER TAIL. THE GLOOM KNIGHT STOLE THE VERDANT CROWN. OUR FORESTS WITHER.",
  elder_sword: "TAKE MY OLD BLADE. IT'S DANGEROUS TO WALK THE WILD UNARMED.",
  elder_post: "THE RUINS LIE NORTH OF THE CROSSROADS. LIGHT YOUR WAY, AND TRUST YOUR TAIL.",
  granny1: "MY KNEES ACHE WHEN GHOSTS ARE ABOUT. THE CRYPT IN THE GRAVEYARD HIDES MORE THAN BONES... IF ONLY YOU HAD A BOMB.",
  granny2: "BUSHES HIDE GEMS, DEARIE. SWING THAT SWORD AT EVERYTHING.",
  kid: "I SAW A FAIRY BY THE EAST SHORE! SHE FIXED MY SCRAPED KNEE WITH ONE WINK!",
  farmer: "THE RUINS' HALLS ARE DARK AS A BADGER'S DEN. BRING A LANTERN... OR FIND ONE INSIDE.",
  shopkeep: "FINEST WARES IN BROOKHOLLOW! WALK INTO WHAT YOU FANCY, IF YOUR POUCH JINGLES.",
  fairy: "REST, LITTLE EMBER. YOUR WOUNDS ARE MENDED.",
  sign_crossroads: "NORTH: THE HOLLOW RUINS\nWEST: BROOKHOLLOW",
  sign_meadow: "RUA'S MEADOW.\nEAST: THE GREAT BRIDGE\nNORTH: OLD RUINS",
  sign_village: "BROOKHOLLOW VILLAGE\nPOP: 4 AND A HALF",
  sign_river: "RIVER RUNS DEEP.\nBRIDGE TO THE SOUTH.",
  sign_cape: "THE SEA SHIMMERS.\nSOMEWHERE BEYOND,\nANOTHER ADVENTURE.",
  get_sword: "YOU GOT THE ELDER'S BLADE! PRESS Z TO SWING.",
  get_lantern: "YOU FOUND THE LANTERN! DARK HALLS NOW GLOW AROUND YOU.",
  get_bow: "YOU GOT THE FERN BOW! FIRE ARROWS WITH X. THE GLOOM KNIGHT'S SHIELD FEARS THEM.",
  get_bosskey: "THE GLOOM KEY... IT HUMS WITH SORROW.",
  get_key: "A SMALL KEY!",
  get_heartcont: "A HEART VESSEL! YOUR LIFE GROWS.",
  get_bombs: "BOMBS! SET THEM WITH X. CRACKED ROCK CRUMBLES.",
  get_gems: "A STASH OF GEMS!",
  get_crown: "THE VERDANT CROWN IS YOURS!"
};

// ============================================================
// SCREEN DEFINITIONS
// tiles: 11 strings of 16 chars
// enemies: [type, tx, ty]
// npcs: [{sprite, tx, ty, dialog | dialogFn, wander}]
// chests: [{tx, ty, item, n, flag, requiresClear}]
// pickups: [{tx, ty, item, n, flag}]  (persistent placed pickups)
// warps: [{tx, ty, map, sx, sy, px, py}]  (px,py in tiles)
// ============================================================

const OVERWORLD = {};
function OW(sx, sy, def) { OVERWORLD[sx + ',' + sy] = def; }

OW(0, 0, { // Lost Woods
  name: 'LOST WOODS',
  tiles: [
    'RRRRRRRRRRRRRRRR',
    'TTTT.TTTTRRRRRTT',
    'TT...,...RRORRTT',
    'TT.TT.TT..,..TTT',
    'T..TT.TTT.TT....',
    'T.,...B...TT....',
    'T.TT.TTTB.TT....',
    'TT.....TT..TTTTT',
    'TTTT.B.TTB...TTT',
    'TTTT.....TT..TTT',
    'TTTT...TTTTTTTTT'
  ],
  enemies: [['bat', 5, 8], ['slime', 2, 5]],
  warps: [{ tx: 11, ty: 2, map: 'cave_heart', px: 7, py: 8 }]
});

OW(1, 0, { // Mountainside
  name: 'MOUNTAINSIDE',
  tiles: [
    'RRRRRRRRRRRRRRRR',
    'RRRR....RRRRRRRR',
    'RR...,....RRRRRR',
    'RR.RRR...,...RRR',
    '....RR.........R',
    '......,.........',
    '..RR......RR....',
    'RRR....,..RRRRRR',
    'RRRRR...,..RRRRR',
    'RRRRRR..,..RRRRR',
    'RRRRRRR...RRRRRR'
  ],
  enemies: [['spit', 6, 5], ['spit', 9, 8], ['bat', 12, 5]]
});

OW(2, 0, { // Ruins Gate
  name: 'RUINS GATE',
  tiles: [
    'RRRRRRRRRRRRRRRR',
    'RRRRRRROORRRRRRR',
    'RR.A........A.RR',
    'RR....RRRR....RR',
    '......RRRR....RR',
    '....,......,..RR',
    '..RR........RRRR',
    'RR....,.....RRRR',
    'RRRR...,....RRRR',
    'RRRRR......RRRRR',
    'RRRRRR....RRRRRR'
  ],
  enemies: [['spit', 4, 7], ['spit', 11, 5]],
  warps: [
    { tx: 7, ty: 1, map: 'dungeon', sx: 1, sy: 2, px: 7, py: 8 },
    { tx: 8, ty: 1, map: 'dungeon', sx: 1, sy: 2, px: 8, py: 8 }
  ]
});

OW(3, 0, { // The Falls
  name: 'THE FALLS',
  tiles: [
    'RRRRRRRffRRRRRRR',
    'RRRRRRRffRRRRRRR',
    'RR....RWWR.....R',
    'R..,...WW...,..R',
    'R......WW.......',
    'R..,...WW.......',
    'R......WW.......',
    'RR.....WW.....RR',
    'RRR....WW....RRR',
    'RR..,..WW..,..RR',
    'RR...RRWWRR...RR'
  ],
  enemies: [['bat', 4, 4], ['bat', 11, 7]]
});

OW(4, 0, { // NE Cliffs
  name: 'NORTHEAST CLIFFS',
  tiles: [
    'RRRRRRRRRRRRRRRR',
    'RRRR......RRRRRR',
    'RR...RRRR...CRRR',
    'RR.,.......,...R',
    '......RR.......R',
    '....RR....RR...R',
    '......RR.......R',
    'RR...........RRR',
    'RRRR..,..,..RRRR',
    'RRRRR.......RRRR',
    'RRRRRR...RRRRRRR'
  ],
  enemies: [['bat', 5, 7], ['bat', 10, 4], ['spit', 7, 8]],
  warps: [{ tx: 12, ty: 2, map: 'cave_gems', px: 7, py: 8, needsOpen: true }]
});

OW(0, 1, { // Western Woods
  name: 'WESTERN WOODS',
  tiles: [
    'TTTT...TTTTTTTTT',
    'TT.........TTTTT',
    'T...B...B......T',
    'T..TT......TT..T',
    'T....,..........',
    'T...............',
    'T....B....B.....',
    'TT.......TT....T',
    'TTT..B......,..T',
    'TTT.........TTTT',
    'TTTTTT...TTTTTTT'
  ],
  enemies: [['slime', 5, 3], ['slime', 9, 6], ['slime', 3, 7]]
});

OW(1, 1, { // Crossroads
  name: 'CROSSROADS',
  tiles: [
    'RRRRRRR...RRRRRR',
    'TT.....PPP....TT',
    'T...,..PPP..,..T',
    'T..B...PPP.....T',
    '.......PPP......',
    'PPPPPPPPPPPPPPPP',
    '.......PPP......',
    'T.s....PPP..B..T',
    'T..,...PPP.....T',
    'TT.....PPP....TT',
    'TTTTTTTPPPTTTTTT'
  ],
  enemies: [['slime', 3, 3], ['spit', 12, 8], ['slime', 12, 2]],
  signs: [{ tx: 2, ty: 7, text: DIALOG.sign_crossroads }]
});

OW(2, 1, { // North Field
  name: 'NORTH FIELD',
  tiles: [
    'RRRRRR....RRRRRR',
    'TT.....PP.....TT',
    'T..,......,....T',
    'T.....B........T',
    '......B.B.......',
    '.......PP.......',
    '................',
    'T...B......B...T',
    'T....,.....,...T',
    'TT.....PP.....TT',
    'TTTTTT.PP.TTTTTT'
  ],
  enemies: [['spit', 4, 3], ['spit', 11, 7], ['slime', 8, 3], ['bat', 12, 4]]
});

OW(3, 1, { // Riverside
  name: 'RIVERSIDE',
  tiles: [
    'RR...RRWWRR...RR',
    'TT.....WW.....TT',
    'T...s..WW..,...T',
    'T......WW......T',
    '.......WW.......',
    '.......WW.......',
    '.......WW.......',
    'T..,...WW...,..T',
    'T......WW......T',
    'TT.....WW.....TT',
    'TT...RRWWRR...TT'
  ],
  enemies: [['spit', 3, 5], ['slime', 12, 7]],
  signs: [{ tx: 4, ty: 2, text: DIALOG.sign_river }]
});

OW(4, 1, { // Lakeside
  name: 'LAKESIDE',
  tiles: [
    'RRRRRR...RRRRRRR',
    'TT............WW',
    'T....,....WWWWWW',
    'T........WWWWWWW',
    '.........WWWWWWW',
    '........WWWWWWWW',
    '.........WWWWWWW',
    'T....B....WWWWWW',
    'T..,.......WWWWW',
    'TT...........WWW',
    'TTTTTT...TTTTTWW'
  ],
  enemies: [['bat', 4, 6], ['bat', 12, 1], ['spit', 3, 8]]
});

OW(0, 2, { // Sword Cave Hollow
  name: 'QUIET HOLLOW',
  tiles: [
    'TTTTTT...TTTTTTT',
    'TRRRRR....,...TT',
    'TRRORR.........T',
    'T..,.......RR..T',
    'T...............',
    'T...,...........',
    'T.....B.........',
    'TT........B....T',
    'TT.....,.......T',
    'TTT..........TTT',
    'TTTT...TTTTTTTTT'
  ],
  enemies: [['slime', 9, 7]],
  warps: [{ tx: 3, ty: 2, map: 'cave_elder', px: 7, py: 8 }]
});

OW(1, 2, { // Brookhollow Village
  name: 'BROOKHOLLOW',
  tiles: [
    'TTTTTTTPPPTTTTTT',
    'T......PPP.....T',
    'T.VVVV.PPPVVVV.T',
    'T.VVVV.PPPVVVV.T',
    '..HHDH.PPPHDHH..',
    '..F....PPP....F.',
    '..s....PPP....,.',
    'T.F.F..PPP.F.F.T',
    'T..,...PPP..,..T',
    'TT.....PPP....TT',
    'TTTTTTTPPPTTTTTT'
  ],
  npcs: [{ sprite: 'kid', tx: 12, ty: 7, dialog: 'kid', wander: true }],
  signs: [{ tx: 2, ty: 6, text: DIALOG.sign_village }],
  warps: [
    { tx: 4, ty: 4, map: 'shop', px: 7, py: 8 },
    { tx: 11, ty: 4, map: 'house_granny', px: 7, py: 8 }
  ]
});

OW(2, 2, { // START — Rua's Meadow
  name: "RUA'S MEADOW",
  tiles: [
    'TTTTTT.PP.TTTTTT',
    'TT.....PP.....TT',
    'T..,...PP...,..T',
    'T......PP..B...T',
    '.......PP.......',
    'PPPPPPPPPPPPPPPP',
    '......s.........',
    'T...B......B...T',
    'T..............T',
    'TT....,..,....TT',
    'TTTTTT...TTTTTTT'
  ],
  enemies: [['slime', 3, 8], ['slime', 12, 3]],
  signs: [{ tx: 6, ty: 6, text: DIALOG.sign_meadow }]
});

OW(3, 2, { // Great Bridge
  name: 'THE GREAT BRIDGE',
  tiles: [
    'TT...RRWWRR...TT',
    'T......WW......T',
    'T..,...WW...,..T',
    'T......WW......T',
    'PPPPPPP==PPPPPPP',
    'PPPPPPP==PPPPPPP',
    'PPPPPPP==PPPPPPP',
    'T......WW......T',
    'T..,...WW......T',
    'TT.....WW.....TT',
    'TT...RRWWRR...TT'
  ],
  enemies: [['spit', 12, 2], ['spit', 3, 8], ['bat', 12, 8]]
});

OW(4, 2, { // Glimmer Shore (fairy pond)
  name: 'GLIMMER SHORE',
  music: 'fairy',
  tiles: [
    'TTTTTT...TTTTTWW',
    'T.....,......WWW',
    'T...pppp....WWWW',
    'T...pppp....WWWW',
    '....pppp....WWWW',
    '............WWWW',
    '....,.......WWWW',
    'T..........WWWWW',
    'T.SSS.....WWWWWW',
    'TTSSS....WWWWWWW',
    'TTTTTT...TTTWWWW'
  ],
  npcs: [{ sprite: 'fairy_npc', tx: 5, ty: 5, dialog: 'fairy', fairy: true, float: true }]
});

OW(0, 3, { // South Thicket
  name: 'SOUTH THICKET',
  tiles: [
    'TTTT...TTTTTTTTT',
    'TT....,.....TTTT',
    'T..B...B...B...T',
    'T....B.....B...T',
    'T...B...B.......',
    'T.,....B....,...',
    'T..B...B...B....',
    'TT....B....B...T',
    'T...,......,...T',
    'TSS..........SST',
    'WWWWWWWWWWWWWWWW'
  ],
  enemies: [['slime', 5, 5], ['slime', 10, 3], ['slimeR', 8, 7]]
});

OW(1, 3, { // Farm
  name: 'FERNWICK FARM',
  tiles: [
    'TTTTTTTPPPTTTTTT',
    'T......PPP.....T',
    'T.FFFF.PPPFFFF.T',
    'T.,,,,.PPP,,,,.T',
    '..,,,,.PPP,,,,..',
    '................',
    '..,,,,....,,,,..',
    'T.FFFF....FFFF.T',
    'T..............T',
    'TSS..........SST',
    'WWWWWWWWWWWWWWWW'
  ],
  npcs: [{ sprite: 'shopkeep', tx: 10, ty: 5, dialog: 'farmer', wander: true }],
  enemies: [['slime', 4, 8]]
});

OW(2, 3, { // Graveyard
  name: 'WHISPER GRAVES',
  tiles: [
    'TTTTTT...TTTTTTT',
    'T..............T',
    'T.FF.g.g.g.FF..T',
    'T..............T',
    '....g.g.C.g.....',
    '................',
    '....g.g...g.....',
    'T..............T',
    'T.,.g.g.g.g..,.T',
    'TSS..........SST',
    'WWWWWWWWWWWWWWWW'
  ],
  enemies: [['ghost', 4, 3], ['ghost', 11, 6], ['ghost', 7, 7]],
  warps: [{ tx: 8, ty: 4, map: 'cave_crypt', px: 7, py: 8, needsOpen: true }]
});

OW(3, 3, { // River Mouth
  name: 'RIVER MOUTH',
  tiles: [
    'TT...RRWWRR...TT',
    'T......WW......T',
    'T..,...WW....,.T',
    'T......WW......T',
    'S......WW......S',
    'PPPPPPP==PPPPPPP',
    'S......WW......S',
    'SS.....WW.....SS',
    'SSS....WW....SSS',
    'SSSS...WW...SSSS',
    'WWWWWWWWWWWWWWWW'
  ],
  enemies: [['spit', 4, 7], ['spit', 11, 7]]
});

OW(4, 3, { // Cape
  name: 'SALTWHISKER CAPE',
  tiles: [
    'TTTTTT...TTTWWWW',
    'T...........WWWW',
    'T..,......,.WWWW',
    'T..........WWWWW',
    '...........WWWWW',
    '..........WWWWWW',
    '.....s....WWWWWW',
    'TSSS......WWWWWW',
    'TSSSSS...WWWWWWW',
    'TSSSSSSSWWWWWWWW',
    'WWWWWWWWWWWWWWWW'
  ],
  enemies: [['spit', 4, 4], ['spit', 8, 7]],
  signs: [{ tx: 5, ty: 6, text: DIALOG.sign_cape }]
});

// ============================================================
// DUNGEON — THE HOLLOW RUINS (4 x 3 rooms)
// ============================================================
const DUNGEON = {};
function DG(sx, sy, def) { DUNGEON[sx + ',' + sy] = def; }

DG(1, 2, { // Entrance
  name: 'THE HOLLOW RUINS',
  tiles: [
    '#######LL#######',
    '#t____________t#',
    '#______________#',
    '#__A________A__#',
    'o______________o',
    'o______________o',
    'o______________o',
    '#__A________A__#',
    '#t____________t#',
    '#______________#',
    '#######>>#######'
  ],
  warps: [
    { tx: 7, ty: 10, map: 'overworld', sx: 2, sy: 0, px: 7, py: 2 },
    { tx: 8, ty: 10, map: 'overworld', sx: 2, sy: 0, px: 8, py: 2 }
  ]
});

DG(0, 2, { // Skeleton Gate
  tiles: [
    '#######GG#######',
    '#t____________t#',
    '#___##____##___#',
    '#______________#',
    '#______________G',
    '#______________G',
    '#______________G',
    '#___##____##___#',
    '#t____________t#',
    '#______________#',
    '################'
  ],
  enemies: [['skel', 4, 3], ['skel', 8, 6], ['skel', 11, 3]],
  chests: [{ tx: 2, ty: 5, item: 'key', flag: 'chest_d02' }]
});

DG(0, 1, { // Dark Maze
  dark: true,
  tiles: [
    '#######oo#######',
    '#__#________#__#',
    '#______________#',
    '#__A__#__A__#__#',
    '#______________#',
    '#___#_____#____#',
    '#______________#',
    '#__#__A__#__A__#',
    '#______________#',
    '#t____________t#',
    '#######oo#######'
  ],
  enemies: [['bat', 4, 2], ['bat', 11, 6], ['ghost', 8, 4]]
});

DG(0, 0, { // Key Room
  dark: true,
  tiles: [
    '################',
    '#t____________t#',
    '#_____####_____#',
    '#______________#',
    '#___A______A___#',
    '#______________#',
    '#______________#',
    '#___A______A___#',
    '#t____________t#',
    '#______________#',
    '#######oo#######'
  ],
  enemies: [['skel', 3, 6], ['skel', 12, 6]],
  chests: [{ tx: 7, ty: 5, item: 'key', flag: 'chest_d00' }]
});

DG(1, 1, { // Locked Hall
  tiles: [
    '#######XX#######',
    '#t____________t#',
    '#__A________A__#',
    '#______________#',
    '#______________o',
    '#______________o',
    '#______________o',
    '#______________#',
    '#__A________A__#',
    '#t____________t#',
    '#######LL#######'
  ],
  enemies: [['spit', 4, 4], ['spit', 11, 7], ['skel', 8, 3]]
});

DG(2, 1, { // Miniboss — Royal Slime
  tiles: [
    '#######oo#######',
    '#t____________t#',
    '#______________#',
    '#______________#',
    'G______________#',
    'G______________L',
    'G______________#',
    '#______________#',
    '#______________#',
    '#t____________t#',
    '################'
  ],
  enemies: [['bigslime', 8, 5]],
  chests: [{ tx: 7, ty: 3, item: 'bow', flag: 'chest_bow', requiresClear: true }]
});

DG(3, 1, { // Boss Key Room
  tiles: [
    '#######oo#######',
    '#t____________t#',
    '#__#________#__#',
    '#______________#',
    '#______________#',
    'L______________#',
    '#______________#',
    '#______________#',
    '#__#________#__#',
    '#t____________t#',
    '#######cc#######'
  ],
  enemies: [['ghost', 4, 3], ['ghost', 11, 7], ['skel', 8, 2]],
  chests: [{ tx: 12, ty: 5, item: 'bosskey', flag: 'chest_bosskey' }]
});

DG(3, 2, { // Gem Vault
  tiles: [
    '#######cc#######',
    '#t____________t#',
    '#______________#',
    '#___#______#___#',
    'o______________#',
    'o______________#',
    'o______________#',
    '#___#______#___#',
    '#______________#',
    '#t____________t#',
    '################'
  ],
  enemies: [['skel', 4, 2], ['skel', 11, 8], ['bat', 8, 5]],
  chests: [{ tx: 11, ty: 5, item: 'gems', n: 30, flag: 'chest_d32' }]
});

DG(2, 2, { // Bat Hall — lantern
  tiles: [
    '################',
    '#t____________t#',
    '#__#________#__#',
    '#______________#',
    'G______________G',
    'G______________G',
    'G______________G',
    '#______________#',
    '#__#________#__#',
    '#t____________t#',
    '################'
  ],
  enemies: [['bat', 3, 3], ['bat', 12, 3], ['bat', 4, 7], ['bat', 11, 7]],
  chests: [{ tx: 7, ty: 5, item: 'lantern', flag: 'chest_lantern', requiresClear: true }]
});

DG(1, 0, { // BOSS — Gloom Knight
  boss: true,
  tiles: [
    '################',
    '#t____________t#',
    '#______________#',
    '#t____________t#',
    '#______________#',
    '#______________#',
    '#______________#',
    '#t____________t#',
    '#______________#',
    '#______________#',
    '#######XX#######'
  ],
  enemies: [['boss', 8, 3]]
});

DG(2, 0, { // Gloom Hall
  dark: true,
  tiles: [
    '################',
    '#t____________t#',
    '#__A________A__#',
    '#______________#',
    '#______________o',
    '#______________o',
    '#______________o',
    '#______________#',
    '#__A________A__#',
    '#t____________t#',
    '#######oo#######'
  ],
  enemies: [['ghost', 5, 3], ['ghost', 10, 7], ['bat', 8, 5]],
  chests: [{ tx: 3, ty: 5, item: 'gems', n: 20, flag: 'chest_d20' }]
});

DG(3, 0, { // Heart Room
  dark: true,
  tiles: [
    '################',
    '#t____________t#',
    '#_____####_____#',
    '#______________#',
    'o______________#',
    'o______________#',
    'o______________#',
    '#______________#',
    '#t____________t#',
    '#______________#',
    '#######oo#######'
  ],
  enemies: [['skel', 4, 6], ['skel', 11, 6]],
  chests: [{ tx: 7, ty: 3, item: 'heartcont', flag: 'chest_d30' }]
});

// ============================================================
// INTERIORS (single-screen maps)
// ============================================================
const INTERIORS = {
  cave_elder: {
    music: 'house',
    tiles: [
      '################',
      '#t____________t#',
      '#______________#',
      '#______________#',
      '#______________#',
      '#______________#',
      '#______________#',
      '#t____________t#',
      '#______________#',
      '#______________#',
      '#######>>#######'
    ],
    npcs: [{ sprite: 'elder', tx: 7, ty: 3, dialog: 'elder' }],
    warps: [
      { tx: 7, ty: 10, map: 'overworld', sx: 0, sy: 2, px: 3, py: 3 },
      { tx: 8, ty: 10, map: 'overworld', sx: 0, sy: 2, px: 3, py: 3 }
    ]
  },
  cave_heart: {
    music: 'dungeon',
    tiles: [
      '################',
      '#t____________t#',
      '#______________#',
      '#___#______#___#',
      '#______________#',
      '#______________#',
      '#___#______#___#',
      '#t____________t#',
      '#______________#',
      '#______________#',
      '#######>>#######'
    ],
    enemies: [['slimeR', 4, 4], ['slimeR', 11, 4]],
    chests: [{ tx: 7, ty: 2, item: 'heartcont', flag: 'chest_woods' }],
    warps: [
      { tx: 7, ty: 10, map: 'overworld', sx: 0, sy: 0, px: 11, py: 3 },
      { tx: 8, ty: 10, map: 'overworld', sx: 0, sy: 0, px: 11, py: 3 }
    ]
  },
  cave_gems: {
    music: 'dungeon',
    tiles: [
      '################',
      '#t____________t#',
      '#______________#',
      '#______________#',
      '#______________#',
      '#______________#',
      '#______________#',
      '#t____________t#',
      '#______________#',
      '#______________#',
      '#######>>#######'
    ],
    pickups: [
      { tx: 4, ty: 3, item: 'gem_big', flag: 'gg1' }, { tx: 7, ty: 2, item: 'gem_big', flag: 'gg2' },
      { tx: 11, ty: 3, item: 'gem_big', flag: 'gg3' }, { tx: 5, ty: 5, item: 'gem', flag: 'gg4' },
      { tx: 8, ty: 5, item: 'gem', flag: 'gg5' }, { tx: 10, ty: 5, item: 'gem', flag: 'gg6' }
    ],
    warps: [
      { tx: 7, ty: 10, map: 'overworld', sx: 4, sy: 0, px: 12, py: 3 },
      { tx: 8, ty: 10, map: 'overworld', sx: 4, sy: 0, px: 12, py: 3 }
    ]
  },
  cave_crypt: {
    music: 'dungeon',
    dark: true,
    tiles: [
      '################',
      '#t____________t#',
      '#______________#',
      '#___#______#___#',
      '#______________#',
      '#______________#',
      '#___#______#___#',
      '#t____________t#',
      '#______________#',
      '#______________#',
      '#######>>#######'
    ],
    enemies: [['ghost', 5, 3], ['ghost', 10, 3]],
    chests: [{ tx: 7, ty: 2, item: 'gems', n: 25, flag: 'chest_crypt' }],
    pickups: [{ tx: 4, ty: 5, item: 'gem_big', flag: 'cg1' }, { tx: 11, ty: 5, item: 'gem_big', flag: 'cg2' }],
    warps: [
      { tx: 7, ty: 10, map: 'overworld', sx: 2, sy: 3, px: 8, py: 5 },
      { tx: 8, ty: 10, map: 'overworld', sx: 2, sy: 3, px: 8, py: 5 }
    ]
  },
  shop: {
    music: 'house',
    tiles: [
      'hhhhhhhhhhhhhhhh',
      'hwwwwwwwwwwwwwwh',
      'hwwnnnnnnnnnnwwh',
      'hwwwwwwwwwwwwwwh',
      'hwwwwwwwwwwwwwwh',
      'hwwwwwwwwwwwwwwh',
      'hwwwwwwwwwwwwwwh',
      'hwwwwwwwwwwwwwwh',
      'hwwwwwwwwwwwwwwh',
      'hwwwwwwrrwwwwwwh',
      'hhhhhhhrrhhhhhhh'
    ],
    npcs: [{ sprite: 'shopkeep', tx: 7, ty: 1, dialog: 'shopkeep' }],
    shopItems: [
      { tx: 4, ty: 4, item: 'bombs', n: 4, price: 20, label: 'BOMBS' },
      { tx: 7, ty: 4, item: 'heartcont', price: 80, label: 'LIFE', flag: 'shop_heart' },
      { tx: 11, ty: 4, item: 'arrows', n: 10, price: 15, label: 'ARROWS' }
    ],
    warps: [
      { tx: 7, ty: 10, map: 'overworld', sx: 1, sy: 2, px: 4, py: 5 },
      { tx: 8, ty: 10, map: 'overworld', sx: 1, sy: 2, px: 4, py: 5 }
    ]
  },
  house_granny: {
    music: 'house',
    tiles: [
      'hhhhhhhhhhhhhhhh',
      'hwwwwwwwwwwwwwwh',
      'hwwwwwwwwwwwwwwh',
      'hwwwrrrrrrrrwwwh',
      'hwwwrrrrrrrrwwwh',
      'hwwwrrrrrrrrwwwh',
      'hwwwwwwwwwwwwwwh',
      'hwwwwwwwwwwwwwwh',
      'hwwwwwwwwwwwwwwh',
      'hwwwwwwwwwwwwwwh',
      'hhhhhhhrrhhhhhhh'
    ],
    npcs: [{ sprite: 'granny', tx: 5, ty: 4, dialog: 'granny' }],
    warps: [
      { tx: 7, ty: 10, map: 'overworld', sx: 1, sy: 2, px: 11, py: 5 },
      { tx: 8, ty: 10, map: 'overworld', sx: 1, sy: 2, px: 11, py: 5 }
    ]
  }
};

// ============================================================
// WORLD ACCESS
// ============================================================
const MAPS = {
  overworld: { grid: OVERWORLD, w: 5, h: 4, music: 'overworld', outdoor: true },
  dungeon: { grid: DUNGEON, w: 4, h: 3, music: 'dungeon' }
};

function getScreenDef(map, sx, sy) {
  if (map === 'overworld' || map === 'dungeon') return MAPS[map].grid[sx + ',' + sy] || null;
  return INTERIORS[map] || null;
}

function mapMusic(map, screenDef) {
  if (screenDef && screenDef.music) return screenDef.music;
  if (MAPS[map]) return MAPS[map].music;
  return 'dungeon';
}

// validate maps at boot (console only)
(function validateMaps() {
  const all = [];
  for (const k in OVERWORLD) all.push(['overworld ' + k, OVERWORLD[k]]);
  for (const k in DUNGEON) all.push(['dungeon ' + k, DUNGEON[k]]);
  for (const k in INTERIORS) all.push(['interior ' + k, INTERIORS[k]]);
  let bad = 0;
  for (const [name, def] of all) {
    if (def.tiles.length !== 11) { console.error('MAP ' + name + ': has ' + def.tiles.length + ' rows'); bad++; }
    def.tiles.forEach((row, j) => {
      if (row.length !== 16) { console.error('MAP ' + name + ' row ' + j + ': len ' + row.length + ' "' + row + '"'); bad++; }
      for (const ch of row) if (!(ch in CHAR_TILE)) { console.error('MAP ' + name + ' row ' + j + ': bad char "' + ch + '"'); bad++; }
    });
  }
  if (!bad) console.log('[world] all maps valid');
})();

// ============================================================
// EMBERVALE — entities.js
// Player, enemies, boss, projectiles, pickups, particles
// ============================================================
'use strict';

const TILE = 16, PF_W = 256, PF_H = 176;

// ---- physics helpers (G is defined in game.js) ----
function tileIdAt(px, py) {
  const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= 16 || ty >= 11) return T.DWALL;
  return G.roomTiles[ty][tx];
}
function solidAt(px, py) {
  return SOLID_TILES.has(tileIdAt(px, py));
}
function rectSolid(x, y, w, h) {
  return solidAt(x, y) || solidAt(x + w - 1, y) || solidAt(x, y + h - 1) || solidAt(x + w - 1, y + h - 1) ||
    solidAt(x + w / 2, y) || solidAt(x + w / 2, y + h - 1);
}
// move hitbox (hx,hy,hw,hh are offsets within entity) — returns moved deltas
function moveCollide(e, dx, dy) {
  const hx = e.x + e.hx, hy = e.y + e.hy;
  let nx = hx + dx;
  if (!rectSolid(nx, hy, e.hw, e.hh)) e.x += dx;
  else {
    // slide to wall
    const step = Math.sign(dx);
    while (step !== 0 && !rectSolid(e.x + e.hx + step, hy, e.hw, e.hh)) e.x += step;
  }
  const hy2 = e.y + e.hy;
  let ny = hy2 + dy;
  if (!rectSolid(e.x + e.hx, ny, e.hw, e.hh)) e.y += dy;
  else {
    const step = Math.sign(dy);
    while (step !== 0 && !rectSolid(e.x + e.hx, e.y + e.hy + step, e.hw, e.hh)) e.y += step;
  }
}
function clampRoom(e) {
  e.x = Math.max(-e.hx, Math.min(PF_W - e.hx - e.hw, e.x));
  e.y = Math.max(-e.hy, Math.min(PF_H - e.hy - e.hh, e.y));
}
function overlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}
function entOverlap(a, b) {
  return overlap(a.x + a.hx, a.y + a.hy, a.hw, a.hh, b.x + b.hx, b.y + b.hy, b.hw, b.hh);
}
function distEnt(a, b) {
  const dx = (a.x + a.hx + a.hw / 2) - (b.x + b.hx + b.hw / 2);
  const dy = (a.y + a.hy + a.hh / 2) - (b.y + b.hy + b.hh / 2);
  return Math.hypot(dx, dy);
}

// ============================================================
// PARTICLES
// ============================================================
const Particles = {
  list: [],
  spawn(x, y, n, opts = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (opts.speed || 1) * (0.4 + Math.random() * 0.9);
      this.list.push({
        x, y,
        vx: Math.cos(a) * sp + (opts.vx || 0),
        vy: Math.sin(a) * sp + (opts.vy || 0),
        life: (opts.life || 24) * (0.6 + Math.random() * 0.7),
        maxLife: opts.life || 24,
        color: Array.isArray(opts.color) ? opts.color[(Math.random() * opts.color.length) | 0] : (opts.color || '#fff'),
        size: opts.size || 2,
        grav: opts.grav || 0
      });
    }
  },
  update() {
    for (const p of this.list) {
      p.x += p.vx; p.y += p.vy; p.vy += p.grav;
      p.vx *= 0.93; p.vy *= 0.93;
      p.life--;
    }
    this.list = this.list.filter(p => p.life > 0);
  },
  draw(ctx) {
    for (const p of this.list) {
      ctx.globalAlpha = Math.min(1, p.life / (p.maxLife * 0.4));
      ctx.fillStyle = p.color;
      const s = p.life < p.maxLife * 0.3 ? 1 : p.size;
      ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  },
  clear() { this.list = []; }
};

function leafBurst(x, y) { Particles.spawn(x, y, 8, { color: ['#3e8948', '#5ab552', '#2a6e36'], speed: 1.4, life: 22 }); }
function deathPuff(x, y) { Particles.spawn(x, y, 12, { color: ['#b8bcc8', '#6e7280', '#f4f4f0'], speed: 1.6, life: 24 }); }
function hitSpark(x, y) { Particles.spawn(x, y, 5, { color: ['#fff', '#f2cf4a'], speed: 2, life: 12 }); }

// ============================================================
// PLAYER — Rua the fox
// ============================================================
class Player {
  constructor() {
    this.x = 120; this.y = 112;
    this.hx = 3; this.hy = 6; this.hw = 10; this.hh = 9;
    this.facing = 'd';
    this.walkT = 0;
    this.moving = false;
    this.attackT = 0;       // frames remaining of sword swing
    this.iframes = 0;
    this.kx = 0; this.ky = 0; // knockback velocity
    this.speed = 1.15;
  }
  get cx() { return this.x + 8; }
  get cy() { return this.y + 8; }

  update(input) {
    if (this.iframes > 0) this.iframes--;
    // knockback
    if (Math.abs(this.kx) > 0.1 || Math.abs(this.ky) > 0.1) {
      moveCollide(this, this.kx, this.ky);
      this.kx *= 0.82; this.ky *= 0.82;
    }
    if (this.attackT > 0) {
      this.attackT--;
      return; // rooted while swinging
    }
    let dx = 0, dy = 0;
    if (input.left) dx -= 1;
    if (input.right) dx += 1;
    if (input.up) dy -= 1;
    if (input.down) dy += 1;
    this.moving = dx !== 0 || dy !== 0;
    if (this.moving) {
      if (dx !== 0 && dy !== 0) { dx *= 0.7071; dy *= 0.7071; }
      // facing: prefer horizontal change
      if (Math.abs(dx) > Math.abs(dy)) this.facing = dx < 0 ? 'l' : 'r';
      else if (dy !== 0) this.facing = dy < 0 ? 'u' : 'd';
      moveCollide(this, dx * this.speed, dy * this.speed);
      this.walkT += 0.16;
    }
  }

  startAttack() {
    if (!G.inv.sword || this.attackT > 0) return;
    this.attackT = 14;
    AudioSys.sfx('sword');
    // full hearts -> sword beam
    if (G.hp >= G.maxHp && G.inv.sword) {
      const v = DIR_VEC[this.facing];
      G.projectiles.push(new SwordBeam(this.cx - 4, this.cy - 4, v[0] * 2.4, v[1] * 2.4));
      AudioSys.sfx('swordBeam');
    }
  }

  swordHitbox() {
    if (this.attackT <= 0 || this.attackT > 12) return null;
    const ext = this.attackT > 4 ? 14 : 8;
    switch (this.facing) {
      case 'd': return { x: this.x + 1, y: this.y + 10, w: 14, h: ext };
      case 'u': return { x: this.x + 1, y: this.y + 6 - ext, w: 14, h: ext };
      case 'l': return { x: this.x + 6 - ext, y: this.y + 3, w: ext, h: 13 };
      case 'r': return { x: this.x + 10, y: this.y + 3, w: ext, h: 13 };
    }
  }

  hurt(dmg, fx, fy) {
    if (this.iframes > 0 || G.state !== 'play') return;
    G.hp -= dmg;
    this.iframes = 60;
    const d = Math.hypot(this.cx - fx, this.cy - fy) || 1;
    this.kx = (this.cx - fx) / d * 2.6;
    this.ky = (this.cy - fy) / d * 2.6;
    AudioSys.sfx('hitPlayer');
    G.shake = 6;
    Particles.spawn(this.cx, this.cy, 6, { color: ['#d83838', '#f47070'], speed: 1.5, life: 18 });
    if (G.hp <= 0) G.die();
  }

  draw(ctx) {
    if (this.iframes > 0 && (this.iframes >> 2) % 2 === 0 && G.state === 'play') return; // blink
    const f = this.moving || this.attackT > 0 ? ((this.walkT | 0) % 2) : 0;
    const key = 'fox_' + this.facing + (this.attackT > 0 ? '0' : f);
    // draw sword first if facing up (behind body)
    if (this.attackT > 0 && this.facing === 'u') this.drawSword(ctx);
    ctx.drawImage(SPR[key], Math.round(this.x), Math.round(this.y));
    if (this.attackT > 0 && this.facing !== 'u') this.drawSword(ctx);
  }

  drawSword(ctx) {
    const t = this.attackT;
    const ext = t > 12 ? 4 : (t > 4 ? 13 : 7);
    const px = Math.round(this.x), py = Math.round(this.y);
    ctx.fillStyle = '#e8eef4';
    const hilt = '#b8902a';
    switch (this.facing) {
      case 'd':
        ctx.fillRect(px + 7, py + 13, 2, ext); ctx.fillStyle = hilt; ctx.fillRect(px + 5, py + 13, 6, 2); break;
      case 'u':
        ctx.fillRect(px + 7, py + 3 - ext, 2, ext); ctx.fillStyle = hilt; ctx.fillRect(px + 5, py + 1, 6, 2); break;
      case 'l':
        ctx.fillRect(px + 3 - ext, py + 8, ext, 2); ctx.fillStyle = hilt; ctx.fillRect(px + 1, py + 6, 2, 6); break;
      case 'r':
        ctx.fillRect(px + 13, py + 8, ext, 2); ctx.fillStyle = hilt; ctx.fillRect(px + 13, py + 6, 2, 6); break;
    }
  }
}

const DIR_VEC = { d: [0, 1], u: [0, -1], l: [-1, 0], r: [1, 0] };

// ============================================================
// ENEMY BASE
// ============================================================
class Enemy {
  constructor(tx, ty) {
    this.x = tx * TILE; this.y = ty * TILE;
    this.hx = 3; this.hy = 3; this.hw = 10; this.hh = 10;
    this.hp = 1; this.touchDmg = 0.5;
    this.dead = false;
    this.flash = 0;
    this.kx = 0; this.ky = 0;
    this.t = Math.random() * 100;
    this.noCollide = false;   // flies over tiles
    this.dropTable = true;
  }
  get cx() { return this.x + this.hx + this.hw / 2; }
  get cy() { return this.y + this.hy + this.hh / 2; }

  baseUpdate() {
    this.t++;
    if (this.flash > 0) this.flash--;
    if (Math.abs(this.kx) > 0.1 || Math.abs(this.ky) > 0.1) {
      if (this.noCollide) { this.x += this.kx; this.y += this.ky; clampRoom(this); }
      else moveCollide(this, this.kx, this.ky);
      this.kx *= 0.8; this.ky *= 0.8;
      return true; // in knockback
    }
    return false;
  }

  move(dx, dy) {
    if (this.noCollide) { this.x += dx; this.y += dy; clampRoom(this); }
    else moveCollide(this, dx, dy);
  }

  hurt(dmg, fx, fy) {
    if (this.flash > 0 || this.dead) return false;
    this.hp -= dmg;
    this.flash = 14;
    const d = Math.hypot(this.cx - fx, this.cy - fy) || 1;
    this.kx = (this.cx - fx) / d * 2.8;
    this.ky = (this.cy - fy) / d * 2.8;
    hitSpark(this.cx, this.cy);
    if (this.hp <= 0) this.die();
    else AudioSys.sfx('hitEnemy');
    return true;
  }

  die() {
    this.dead = true;
    deathPuff(this.cx, this.cy);
    AudioSys.sfx('enemyDie');
    if (this.dropTable) spawnDrop(this.cx, this.cy);
  }

  touchPlayer() {
    if (entOverlap(this, G.player)) G.player.hurt(this.touchDmg, this.cx, this.cy);
  }

  drawSprite(ctx, key) {
    const spr = this.flash > 0 && (this.flash >> 1) % 2 === 0 ? tintSprite(SPR[key], '#fff', 0.8) : SPR[key];
    ctx.drawImage(spr, Math.round(this.x), Math.round(this.y));
  }
}

function spawnDrop(x, y) {
  const r = Math.random();
  // hearts drop more often when the player is nearly dead
  const heartChance = G.hp <= 1 ? 0.40 : 0.18;
  let type = null, n = 1;
  if (r < heartChance) type = 'heart';
  else if (r < heartChance + 0.30) type = 'gem';
  else if (r < heartChance + 0.38 && G.inv.maxBombs > 0) { type = 'bombs'; n = 1; }
  else if (r < heartChance + 0.50 && G.inv.bow) { type = 'arrows'; n = 3; }
  if (type) G.pickups.push(new Pickup(x - 4, y - 4, type, n));
}

// ============================================================
// ENEMY TYPES
// ============================================================
class Slime extends Enemy {
  constructor(tx, ty, red = false) {
    super(tx, ty);
    this.red = red;
    this.hp = red ? 2 : 1;
    this.touchDmg = 0.5;
    this.dir = [0, 0];
    this.wait = 30 + Math.random() * 60;
  }
  update() {
    if (this.baseUpdate()) return;
    if (this.wait > 0) {
      this.wait--;
      if (this.wait <= 0) {
        if (this.red && distEnt(this, G.player) < 70) {
          const d = distEnt(this, G.player) || 1;
          this.dir = [(G.player.cx - this.cx) / d, (G.player.cy - this.cy) / d];
        } else {
          const a = Math.random() * Math.PI * 2;
          this.dir = [Math.cos(a), Math.sin(a)];
        }
        this.moveT = 40 + Math.random() * 30;
      }
    } else {
      const sp = this.red ? 0.6 : 0.42;
      this.move(this.dir[0] * sp, this.dir[1] * sp);
      this.moveT--;
      if (this.moveT <= 0) this.wait = 25 + Math.random() * 50;
    }
    this.touchPlayer();
  }
  draw(ctx) {
    const f = (this.t / 14 | 0) % 2;
    this.drawSprite(ctx, (this.red ? 'slimeR' : 'slime') + f);
  }
}

class Spitter extends Enemy {
  constructor(tx, ty) {
    super(tx, ty);
    this.hp = 2; this.touchDmg = 0.5;
    this.dir = [0, 1];
    this.state = 'walk';
    this.timer = 60 + Math.random() * 60;
  }
  update() {
    if (this.baseUpdate()) return;
    this.timer--;
    if (this.state === 'walk') {
      this.move(this.dir[0] * 0.4, this.dir[1] * 0.4);
      if (this.timer <= 0) {
        if (Math.random() < 0.55 && distEnt(this, G.player) < 130) {
          this.state = 'aim'; this.timer = 26;
        } else {
          const a = (Math.random() * 4 | 0) * Math.PI / 2;
          this.dir = [Math.round(Math.cos(a)), Math.round(Math.sin(a))];
          this.timer = 50 + Math.random() * 60;
        }
      }
    } else if (this.state === 'aim') {
      if (this.timer <= 0) {
        const d = distEnt(this, G.player) || 1;
        const vx = (G.player.cx - this.cx) / d, vy = (G.player.cy - this.cy) / d;
        G.projectiles.push(new RockProj(this.cx - 4, this.cy - 4, vx * 1.7, vy * 1.7));
        AudioSys.sfx('arrow');
        this.state = 'walk';
        this.timer = 70 + Math.random() * 50;
      }
    }
    this.touchPlayer();
  }
  draw(ctx) {
    const f = this.state === 'aim' ? 1 : (this.t / 16 | 0) % 2;
    this.drawSprite(ctx, 'spit' + f);
  }
}

class Bat extends Enemy {
  constructor(tx, ty) {
    super(tx, ty);
    this.hp = 1; this.touchDmg = 0.5;
    this.noCollide = true;
    this.homeX = this.x; this.homeY = this.y;
    this.state = 'hover';
    this.timer = 90 + Math.random() * 120;
    this.vx = 0; this.vy = 0;
  }
  update() {
    if (this.baseUpdate()) return;
    if (this.state === 'hover') {
      this.x = this.homeX + Math.sin(this.t / 19) * 14;
      this.y = this.homeY + Math.sin(this.t / 13) * 8;
      clampRoom(this);
      this.timer--;
      if (this.timer <= 0 && distEnt(this, G.player) < 140) {
        this.state = 'swoop';
        const d = distEnt(this, G.player) || 1;
        this.vx = (G.player.cx - this.cx) / d * 1.7;
        this.vy = (G.player.cy - this.cy) / d * 1.7;
        this.timer = 50;
      } else if (this.timer <= 0) this.timer = 60;
    } else {
      this.x += this.vx; this.y += this.vy;
      clampRoom(this);
      this.timer--;
      if (this.timer <= 0) {
        this.state = 'hover';
        this.homeX = this.x; this.homeY = this.y;
        this.timer = 100 + Math.random() * 80;
      }
    }
    this.touchPlayer();
  }
  draw(ctx) {
    const f = (this.t / (this.state === 'swoop' ? 5 : 10) | 0) % 2;
    this.drawSprite(ctx, 'bat' + f);
  }
}

class Skeleton extends Enemy {
  constructor(tx, ty) {
    super(tx, ty);
    this.hp = 2; this.touchDmg = 1;
    this.pauseT = 0;
  }
  update() {
    if (this.baseUpdate()) return;
    if (this.pauseT > 0) { this.pauseT--; this.touchPlayer(); return; }
    const d = distEnt(this, G.player) || 1;
    if (d < 150) {
      const sp = 0.52;
      this.move((G.player.cx - this.cx) / d * sp, (G.player.cy - this.cy) / d * sp);
    } else {
      this.move(Math.sin(this.t / 40) * 0.3, Math.cos(this.t / 53) * 0.3);
    }
    if (Math.random() < 0.005) this.pauseT = 30;
    this.touchPlayer();
  }
  draw(ctx) {
    const f = (this.t / 12 | 0) % 2;
    this.drawSprite(ctx, 'skel' + f);
  }
}

class Ghost extends Enemy {
  constructor(tx, ty) {
    super(tx, ty);
    this.hp = 2; this.touchDmg = 0.5;
    this.noCollide = true;
  }
  update() {
    if (this.baseUpdate()) return;
    const d = distEnt(this, G.player) || 1;
    const sp = 0.38 + Math.sin(this.t / 30) * 0.1;
    this.x += (G.player.cx - this.cx) / d * sp;
    this.y += (G.player.cy - this.cy) / d * sp;
    clampRoom(this);
    this.touchPlayer();
  }
  draw(ctx) {
    ctx.globalAlpha = 0.55 + Math.sin(this.t / 16) * 0.25;
    const f = (this.t / 18 | 0) % 2;
    this.drawSprite(ctx, 'ghost' + f);
    ctx.globalAlpha = 1;
  }
}

// ---- Royal Slime (miniboss) ----
class BigSlime extends Enemy {
  constructor(tx, ty) {
    super(tx, ty);
    this.x = tx * TILE - 4; this.y = ty * TILE - 4;
    this.hx = 2; this.hy = 6; this.hw = 20; this.hh = 12;
    this.hp = 8; this.touchDmg = 1;
    this.state = 'idle'; this.timer = 50;
    this.vx = 0; this.vy = 0;
    this.hops = 0;
    this.dropTable = false;
    this.isMini = true;
  }
  update() {
    if (this.baseUpdate()) return;
    this.timer--;
    if (this.state === 'idle') {
      if (this.timer <= 0) {
        this.state = 'hop'; this.timer = 34;
        const d = distEnt(this, G.player) || 1;
        this.vx = (G.player.cx - this.cx) / d * 1.7;
        this.vy = (G.player.cy - this.cy) / d * 1.7;
        AudioSys.sfx('hop');
        this.hops++;
      }
    } else {
      this.move(this.vx, this.vy);
      if (this.timer <= 0) {
        this.state = 'idle'; this.timer = 46;
        G.shake = 3;
        if (this.hops % 3 === 0 && G.enemies.filter(e => e instanceof Slime && !e.dead).length < 3) {
          const s = new Slime(Math.round(this.cx / 16), Math.round(this.cy / 16));
          s.x = this.cx - 8; s.y = this.cy - 8;
          G.enemies.push(s);
        }
      }
    }
    this.touchPlayer();
  }
  die() {
    this.dead = true;
    G.shake = 8;
    for (let i = 0; i < 3; i++)
      setTimeout(() => deathPuff(this.cx + (Math.random() - 0.5) * 24, this.cy + (Math.random() - 0.5) * 16), i * 120);
    Particles.spawn(this.cx, this.cy, 22, { color: ['#7ee87e', '#3ca83c', '#f2cf4a'], speed: 2.2, life: 30 });
    AudioSys.sfx('secret');
  }
  draw(ctx) {
    const f = this.state === 'hop' ? 1 : (this.t / 20 | 0) % 2;
    this.drawSprite(ctx, 'bigslime' + f);
  }
}

// ---- Gloom Knight (boss) ----
class Boss extends Enemy {
  constructor(tx, ty) {
    super(tx, ty);
    this.x = tx * TILE - 4; this.y = ty * TILE - 4;
    this.hx = 3; this.hy = 6; this.hw = 18; this.hh = 14;
    this.hp = 14; this.maxHp = 14;
    this.touchDmg = 1;
    this.state = 'walk';   // walk | windup | charge | stun
    this.timer = 120;
    this.vx = 0; this.vy = 0;
    this.dropTable = false;
    this.isBoss = true;
    this.introT = 60;
  }
  get phase2() { return this.hp <= 7; }
  update() {
    if (this.introT > 0) {
      this.introT--;
      if (this.introT === 30) AudioSys.sfx('bossRoar');
      return;
    }
    if (this.flash > 0) this.flash--;
    if (Math.abs(this.kx) > 0.1 || Math.abs(this.ky) > 0.1) {
      moveCollide(this, this.kx, this.ky);
      this.kx *= 0.8; this.ky *= 0.8;
    }
    this.t++;
    this.timer--;
    const d = distEnt(this, G.player) || 1;
    switch (this.state) {
      case 'walk': {
        const sp = this.phase2 ? 0.62 : 0.42;
        this.move((G.player.cx - this.cx) / d * sp, (G.player.cy - this.cy) / d * sp);
        if (this.timer <= 0) { this.state = 'windup'; this.timer = 36; AudioSys.sfx('charge'); }
        break;
      }
      case 'windup':
        if (this.timer <= 0) {
          this.state = 'charge'; this.timer = 90;
          this.vx = (G.player.cx - this.cx) / d * 2.5;
          this.vy = (G.player.cy - this.cy) / d * 2.5;
        }
        break;
      case 'charge': {
        const ox = this.x, oy = this.y;
        moveCollide(this, this.vx, this.vy);
        const blocked = (Math.abs(this.x - ox) < 0.4 && Math.abs(this.vx) > 0.5) ||
                        (Math.abs(this.y - oy) < 0.4 && Math.abs(this.vy) > 0.5);
        if (blocked || this.timer <= 0) {
          if (blocked) {
            this.state = 'stun'; this.timer = 110;
            G.shake = 8;
            AudioSys.sfx('shutter');
            Particles.spawn(this.cx, this.cy, 10, { color: ['#8a4ad8', '#b07ae8'], speed: 2, life: 20 });
            if (this.phase2) this.gloomBurst();
          } else {
            this.state = 'walk'; this.timer = this.phase2 ? 90 : 150;
          }
        }
        break;
      }
      case 'stun':
        if (this.timer <= 0) {
          this.state = 'walk'; this.timer = this.phase2 ? 80 : 140;
          if (this.phase2) this.gloomBurst();
        }
        break;
    }
    this.touchPlayer();
  }
  gloomBurst() {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      G.projectiles.push(new GloomBolt(this.cx - 4, this.cy - 4, Math.cos(a) * 1.3, Math.sin(a) * 1.3));
    }
    AudioSys.sfx('bossRoar');
  }
  get vulnerable() { return this.state === 'stun'; }
  hurt(dmg, fx, fy, src = 'sword') {
    if (this.dead || this.introT > 0) return false;
    if (src === 'arrow') {
      // arrows pierce the gloom — stagger him
      if (this.flash > 0) return false;
      this.hp -= dmg;
      this.flash = 14;
      this.state = 'stun'; this.timer = Math.max(this.timer, 90);
      AudioSys.sfx('bossHit');
      hitSpark(this.cx, this.cy);
      G.shake = 4;
      if (this.hp <= 0) this.die();
      return true;
    }
    if (src === 'bomb' || this.vulnerable) {
      if (this.flash > 0) return false;
      this.hp -= dmg;
      this.flash = 14;
      const dd = Math.hypot(this.cx - fx, this.cy - fy) || 1;
      this.kx = (this.cx - fx) / dd * 1.6;
      this.ky = (this.cy - fy) / dd * 1.6;
      AudioSys.sfx('bossHit');
      hitSpark(this.cx, this.cy);
      G.shake = 4;
      if (this.hp <= 0) this.die();
      return true;
    }
    // blocked by shield
    AudioSys.sfx('clang');
    Particles.spawn(fx, fy, 4, { color: ['#fff', '#9aa4b8'], speed: 1.8, life: 10 });
    G.player.kx = (G.player.cx - this.cx) / d1(this) * 2.2;
    G.player.ky = (G.player.cy - this.cy) / d1(this) * 2.2;
    return false;
  }
  die() {
    this.dead = true;
    G.bossDying = 150;
    G.bossDeathPos = [this.cx, this.cy];
    AudioSys.stopMusic();
    AudioSys.sfx('bossRoar');
    G.shake = 12;
  }
  draw(ctx) {
    if (this.introT > 0 && (this.introT >> 2) % 2 === 0) return;
    let key;
    const f = (this.t / 14 | 0) % 2;
    if (this.state === 'stun') key = 'boss_stun';
    else if (this.phase2) key = 'boss_rage' + f;
    else key = 'boss' + f;
    const spr = this.flash > 0 && (this.flash >> 1) % 2 === 0 ? tintSprite(SPR[key], '#fff', 0.8) : SPR[key];
    if (this.state === 'windup') {
      ctx.globalAlpha = 0.6 + Math.sin(this.t) * 0.3;
      ctx.drawImage(spr, Math.round(this.x), Math.round(this.y));
      ctx.globalAlpha = 1;
    } else {
      ctx.drawImage(spr, Math.round(this.x), Math.round(this.y));
    }
    // shield floats toward the player side
    if (this.state !== 'stun') {
      const dx = G.player.cx - this.cx, dy = G.player.cy - this.cy;
      let sx = this.x + 6, sy = this.y + 8;
      if (Math.abs(dx) > Math.abs(dy)) sx += dx > 0 ? 12 : -12;
      else sy += dy > 0 ? 10 : -8;
      ctx.drawImage(SPR.shield, Math.round(sx), Math.round(sy));
    }
  }
}
function d1(e) { return Math.hypot(G.player.cx - e.cx, G.player.cy - e.cy) || 1; }

function makeEnemy(type, tx, ty) {
  switch (type) {
    case 'slime': return new Slime(tx, ty);
    case 'slimeR': return new Slime(tx, ty, true);
    case 'spit': return new Spitter(tx, ty);
    case 'bat': return new Bat(tx, ty);
    case 'skel': return new Skeleton(tx, ty);
    case 'ghost': return new Ghost(tx, ty);
    case 'bigslime': return new BigSlime(tx, ty);
    case 'boss': return new Boss(tx, ty);
  }
  return null;
}

// ============================================================
// PROJECTILES
// ============================================================
class Projectile {
  constructor(x, y, vx, vy) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.dead = false;
    this.t = 0;
  }
  tileBlocked() {
    const cx = this.x + 4, cy = this.y + 4;
    return solidAt(cx, cy);
  }
  offscreen() {
    return this.x < -8 || this.y < -8 || this.x > PF_W || this.y > PF_H;
  }
}

class RockProj extends Projectile {
  update() {
    this.x += this.vx; this.y += this.vy; this.t++;
    if (this.tileBlocked() || this.offscreen()) { this.dead = true; return; }
    const p = G.player;
    if (overlap(this.x + 1, this.y + 1, 6, 6, p.x + p.hx, p.y + p.hy, p.hw, p.hh)) {
      p.hurt(0.5, this.x, this.y);
      this.dead = true;
    }
  }
  draw(ctx) { ctx.drawImage(SPR.rock_proj, Math.round(this.x), Math.round(this.y)); }
}

class GloomBolt extends Projectile {
  update() {
    this.x += this.vx; this.y += this.vy; this.t++;
    if (this.tileBlocked() || this.offscreen()) { this.dead = true; return; }
    const p = G.player;
    if (overlap(this.x + 1, this.y + 1, 6, 6, p.x + p.hx, p.y + p.hy, p.hw, p.hh)) {
      p.hurt(0.5, this.x, this.y);
      this.dead = true;
    }
    if (this.t % 3 === 0) Particles.spawn(this.x + 4, this.y + 4, 1, { color: '#8a4ad8', speed: 0.3, life: 10, size: 1 });
  }
  draw(ctx) { ctx.drawImage(SPR.gloom_proj, Math.round(this.x), Math.round(this.y)); }
}

class Arrow extends Projectile {
  update() {
    this.x += this.vx; this.y += this.vy; this.t++;
    if (this.tileBlocked() || this.offscreen()) { this.dead = true; return; }
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (overlap(this.x + 2, this.y + 2, 4, 4, e.x + e.hx, e.y + e.hy, e.hw, e.hh)) {
        const hit = e instanceof Boss ? e.hurt(1, this.x, this.y, 'arrow') : e.hurt(1, this.x, this.y);
        if (hit !== false) { this.dead = true; return; }
      }
    }
  }
  draw(ctx) {
    ctx.save();
    ctx.translate(Math.round(this.x) + 4, Math.round(this.y) + 4);
    ctx.rotate(Math.atan2(this.vy, this.vx));
    ctx.fillStyle = '#caa46a'; ctx.fillRect(-4, -0.5, 7, 1);
    ctx.fillStyle = '#f4f4f0'; ctx.fillRect(3, -1, 2, 2);
    ctx.restore();
  }
}

class SwordBeam extends Projectile {
  update() {
    this.x += this.vx; this.y += this.vy; this.t++;
    if (this.tileBlocked() || this.offscreen()) {
      if (!this.dead) Particles.spawn(this.x + 4, this.y + 4, 4, { color: '#5ad8e8', speed: 1.5, life: 10 });
      this.dead = true; return;
    }
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (overlap(this.x + 1, this.y + 1, 6, 6, e.x + e.hx, e.y + e.hy, e.hw, e.hh)) {
        if (e instanceof Boss) e.hurt(1, this.x, this.y, 'sword');
        else e.hurt(1, this.x, this.y);
        this.dead = true; return;
      }
    }
  }
  draw(ctx) {
    if (this.t % 2 === 0) ctx.drawImage(SPR.beam, Math.round(this.x), Math.round(this.y));
    else {
      ctx.save();
      ctx.translate(Math.round(this.x) + 4, Math.round(this.y) + 4);
      ctx.rotate(Math.PI / 4);
      ctx.drawImage(SPR.beam, -4, -4);
      ctx.restore();
    }
  }
}

class Bomb {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.timer = 100;
    this.dead = false;
    this.exploded = false;
  }
  update() {
    this.timer--;
    if (this.timer % 18 === 0) AudioSys.sfx('fuse');
    if (this.timer % 12 === 0) Particles.spawn(this.x + 6, this.y - 1, 1, { color: '#f2cf4a', speed: 0.5, life: 8, size: 1 });
    if (this.timer <= 0 && !this.exploded) this.explode();
    if (this.timer <= -12) this.dead = true;
  }
  explode() {
    this.exploded = true;
    AudioSys.sfx('boom');
    G.shake = 9;
    const cx = this.x + 4, cy = this.y + 4, R = 26;
    Particles.spawn(cx, cy, 26, { color: ['#f2cf4a', '#f47020', '#fff', '#6e7280'], speed: 2.6, life: 28, size: 3 });
    // damage enemies
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.cx - cx, e.cy - cy) < R + 6) {
        if (e instanceof Boss) e.hurt(2, cx, cy, 'bomb');
        else e.hurt(2, cx, cy);
      }
    }
    // hurt player if close
    if (Math.hypot(G.player.cx - cx, G.player.cy - cy) < R) G.player.hurt(0.5, cx, cy);
    // break cracked tiles
    for (let ty = 0; ty < 11; ty++) {
      for (let tx = 0; tx < 16; tx++) {
        const id = G.roomTiles[ty][tx];
        if (id === T.CRACK || id === T.DCRACK) {
          const tcx = tx * 16 + 8, tcy = ty * 16 + 8;
          if (Math.hypot(tcx - cx, tcy - cy) < R + 10) G.breakCrack(tx, ty);
        }
      }
    }
  }
  draw(ctx) {
    if (this.exploded) {
      const r = 14 + (0 - this.timer) * 1.4;
      ctx.globalAlpha = Math.max(0, this.timer + 12) / 12;
      ctx.fillStyle = '#f47020';
      ctx.beginPath(); ctx.arc(this.x + 4, this.y + 4, r, 0, 7); ctx.fill();
      ctx.fillStyle = '#f2cf4a';
      ctx.beginPath(); ctx.arc(this.x + 4, this.y + 4, r * 0.6, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    const blink = this.timer < 40 && (this.timer >> 2) % 2 === 0;
    if (blink) {
      ctx.drawImage(tintSprite(SPR.bomb_pickup, '#fff', 0.7), Math.round(this.x), Math.round(this.y));
    } else {
      ctx.drawImage(SPR.bomb_pickup, Math.round(this.x), Math.round(this.y));
    }
  }
}

// ============================================================
// PICKUPS
// ============================================================
class Pickup {
  constructor(x, y, type, n = 1, flag = null) {
    this.x = x; this.y = y;
    this.type = type; this.n = n;
    this.flag = flag;
    this.t = 0;
    this.dead = false;
    this.life = flag ? Infinity : 480;
  }
  update() {
    this.t++;
    if (this.life !== Infinity) { this.life--; if (this.life <= 0) { this.dead = true; return; } }
    const p = G.player;
    if (overlap(this.x, this.y, 8, 8, p.x + p.hx, p.y + p.hy, p.hw, p.hh)) {
      this.collect();
    }
  }
  collect() {
    this.dead = true;
    if (this.flag) G.flags.add(this.flag);
    switch (this.type) {
      case 'gem': G.gems = Math.min(999, G.gems + 1); AudioSys.sfx('gem'); break;
      case 'gem_big': G.gems = Math.min(999, G.gems + 5); AudioSys.sfx('gem'); break;
      case 'heart': G.hp = Math.min(G.maxHp, G.hp + 1); AudioSys.sfx('heart'); break;
      case 'key': G.keys++; AudioSys.sfx('key'); break;
      case 'bombs': G.inv.bombs = Math.min(G.inv.maxBombs, G.inv.bombs + this.n); AudioSys.sfx('gem'); break;
      case 'arrows': G.inv.arrows = Math.min(30, G.inv.arrows + this.n); AudioSys.sfx('gem'); break;
      case 'crown': G.getCrown(); break;
    }
    Particles.spawn(this.x + 4, this.y + 4, 4, { color: '#fff', speed: 1, life: 12 });
  }
  draw(ctx) {
    if (this.life < 120 && (this.t >> 2) % 2 === 0) return;
    const bob = this.flag || this.type === 'crown' ? Math.sin(this.t / 16) * 1.5 : 0;
    const key = this.type === 'crown' ? 'it_crown' : (this.type === 'bombs' ? 'bomb_pickup' : (this.type === 'arrows' ? 'arrow_pickup' : this.type));
    const spr = SPR[key];
    if (this.type === 'crown') {
      // glow
      ctx.globalAlpha = 0.25 + Math.sin(this.t / 8) * 0.1;
      ctx.fillStyle = '#f2cf4a';
      ctx.beginPath(); ctx.arc(this.x + 8, this.y + 8, 12, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(spr, Math.round(this.x), Math.round(this.y + bob));
  }
}

// ============================================================
// CHEST
// ============================================================
class Chest {
  constructor(def) {
    this.tx = def.tx; this.ty = def.ty;
    this.x = def.tx * TILE; this.y = def.ty * TILE;
    this.item = def.item; this.n = def.n || 1;
    this.flag = def.flag;
    this.requiresClear = !!def.requiresClear;
    this.opened = G.flags.has(def.flag);
    this.visible = !this.requiresClear || this.opened;
    this.dead = false;
  }
  update() {
    if (!this.visible) {
      if (G.enemies.filter(e => !e.dead).length === 0) {
        this.visible = true;
        AudioSys.sfx('secret');
        Particles.spawn(this.x + 8, this.y + 8, 12, { color: ['#f2cf4a', '#fff'], speed: 1.6, life: 20 });
      }
      return;
    }
    if (this.opened) return;
    const p = G.player;
    if (overlap(this.x - 1, this.y - 1, 18, 18, p.x + p.hx, p.y + p.hy, p.hw, p.hh)) {
      this.opened = true;
      G.flags.add(this.flag);
      G.itemGet(this.item, this.n);
    }
  }
  draw(ctx) {
    if (!this.visible) return;
    ctx.drawImage(this.opened ? SPR.chest_open : SPR.chest, this.x, this.y);
  }
}

// ============================================================
// NPC
// ============================================================
class NPC {
  constructor(def) {
    this.def = def;
    this.x = def.tx * TILE; this.y = def.ty * TILE;
    this.homeX = this.x; this.homeY = this.y;
    this.hx = 2; this.hy = 2; this.hw = 12; this.hh = 13;
    this.t = Math.random() * 100;
    this.dir = [0, 0];
    this.moveT = 0;
    this.dead = false;
  }
  get cx() { return this.x + 8; }
  get cy() { return this.y + 8; }
  update() {
    this.t++;
    if (this.def.wander) {
      if (this.moveT > 0) {
        this.moveT--;
        moveCollide(this, this.dir[0] * 0.3, this.dir[1] * 0.3);
        // stay near home
        if (Math.abs(this.x - this.homeX) > 24 || Math.abs(this.y - this.homeY) > 24) {
          const d = Math.hypot(this.homeX - this.x, this.homeY - this.y) || 1;
          this.dir = [(this.homeX - this.x) / d, (this.homeY - this.y) / d];
        }
      } else if (Math.random() < 0.008) {
        const a = Math.random() * Math.PI * 2;
        this.dir = [Math.cos(a), Math.sin(a)];
        this.moveT = 40;
      }
    }
    if (this.def.fairy) {
      if (this.t % 5 === 0)
        Particles.spawn(this.cx + (Math.random() - 0.5) * 12, this.cy + (Math.random() - 0.5) * 12, 1,
          { color: ['#5ad8e8', '#fff'], speed: 0.3, life: 18, size: 1 });
      // heal aura
      if (distEnt2(this, G.player) < 26 && G.hp < G.maxHp && this.t % 30 === 0) {
        G.hp = Math.min(G.maxHp, G.hp + 0.5);
        AudioSys.sfx('heart');
        Particles.spawn(G.player.cx, G.player.cy - 6, 3, { color: '#f47070', speed: 0.8, life: 16 });
      }
    }
    // block player (gentle push) — skip for floaty fairy
    if (!this.def.float && entOverlap(this, G.player)) {
      const p = G.player;
      const dx = p.cx - this.cx, dy = p.cy - this.cy;
      const dd = Math.hypot(dx, dy) || 1;
      p.x += dx / dd * 0.8; p.y += dy / dd * 0.8;
    }
  }
  draw(ctx) {
    const bob = this.def.float ? Math.sin(this.t / 14) * 2 : 0;
    ctx.drawImage(SPR[this.def.sprite], Math.round(this.x), Math.round(this.y + bob));
  }
}
function distEnt2(a, b) { return Math.hypot(a.cx - b.cx, a.cy - b.cy); }

// ============================================================
// SHOP ITEM (walk-into-buy)
// ============================================================
class ShopItem {
  constructor(def) {
    this.def = def;
    this.x = def.tx * TILE; this.y = def.ty * TILE;
    this.dead = false;
    this.cool = 0;
    if (def.flag && G.flags.has(def.flag)) this.dead = true;
  }
  update() {
    if (this.cool > 0) { this.cool--; return; }
    const p = G.player;
    if (overlap(this.x + 2, this.y + 2, 12, 12, p.x + p.hx, p.y + p.hy, p.hw, p.hh)) {
      const d = this.def;
      if (G.gems >= d.price) {
        G.gems -= d.price;
        AudioSys.sfx('buy');
        if (d.flag) { G.flags.add(d.flag); this.dead = true; }
        if (d.item === 'bombs') {
          if (G.inv.maxBombs === 0) { G.inv.maxBombs = 8; G.itemGet('bombs', d.n); this.cool = 90; return; }
          G.inv.bombs = Math.min(G.inv.maxBombs, G.inv.bombs + d.n);
        } else if (d.item === 'arrows') {
          G.inv.arrows = Math.min(30, G.inv.arrows + d.n);
        } else if (d.item === 'heartcont') {
          G.itemGet('heartcont', 1);
        }
        this.cool = 90;
      } else {
        AudioSys.sfx('denied');
        G.toast("NOT ENOUGH GEMS!");
        this.cool = 60;
        // push player back
        p.y += 4;
      }
    }
  }
  draw(ctx) {
    const d = this.def;
    const spr = d.item === 'bombs' ? SPR.bomb_pickup : (d.item === 'arrows' ? SPR.arrow_pickup : SPR.it_heartcont);
    if (d.item === 'heartcont') ctx.drawImage(spr, this.x, this.y - 4);
    else ctx.drawImage(spr, this.x + 4, this.y);
    FONT5.draw(ctx, String(d.price), this.x + 8 - FONT5.width(String(d.price)) / 2, this.y + 12, '#f2cf4a');
  }
}

// ============================================================
// EMBERVALE — game.js
// Main loop, states, room management, HUD, rendering
// ============================================================
'use strict';

const HUD_H = 48;
const canvas = makeCanvas(256,224);
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

// offscreen playfield (for scroll transitions)
const pfSnap = document.createElement('canvas');
pfSnap.width = PF_W; pfSnap.height = PF_H;
const pfSnap2 = document.createElement('canvas');
pfSnap2.width = PF_W; pfSnap2.height = PF_H;

// ============================================================
// INPUT
// ============================================================
const Input = {
  keys: {}, pressed: {},
  init() {},
  get left() { return this.keys['ArrowLeft'] || this.keys['KeyA']; },
  get right() { return this.keys['ArrowRight'] || this.keys['KeyD']; },
  get up() { return this.keys['ArrowUp'] || this.keys['KeyW']; },
  get down() { return this.keys['ArrowDown'] || this.keys['KeyS']; },
  get attack() { return this.pressed['KeyZ'] || this.pressed['Space']; },
  get item() { return this.pressed['KeyX']; },
  get start() { return this.pressed['Enter']; },
  flush() { this.pressed = {}; }
};

// ============================================================
// GAME STATE
// ============================================================
const G = {
  state: 'title',
  map: 'overworld', sx: 2, sy: 2,
  roomTiles: [], roomDef: null, dark: false,
  player: null,
  enemies: [], pickups: [], projectiles: [], bombs: [], chests: [], npcs: [], shopItems: [],
  hp: 3, maxHp: 3, gems: 0, keys: 0,
  inv: { sword: false, bow: false, lantern: false, bosskey: false, crown: false, bombs: 0, maxBombs: 0, arrows: 0 },
  equipped: null,            // 'bow' | 'bombs'
  flags: new Set(),
  visited: new Set(),
  shake: 0,
  animT: 0,
  scroll: null,
  fade: 0, fadeDir: 0, fadeCb: null,
  dialog: null,
  itemGetData: null,
  pauseCursor: 0,
  toastMsg: '', toastT: 0,
  titleT: 0, winT: 0, gameoverT: 0,
  bossDying: 0, bossDeathPos: null,
  gates: [], gatesClosed: false,
  stats: { time: 0, deaths: 0, kills: 0 },
  lowHpT: 0,
  lastPos: { map: 'overworld', sx: 2, sy: 2, px: 7, py: 7 },

  toast(msg) { this.toastMsg = msg; this.toastT = 130; },

  // ---------- persistence ----------
  save() {
    try {
      saveStorage.setItem('embervale_save', JSON.stringify({
        flags: [...this.flags], inv: this.inv, hp: this.hp, maxHp: this.maxHp,
        gems: this.gems, keys: this.keys, equipped: this.equipped,
        visited: [...this.visited], stats: this.stats, lastPos: this.lastPos
      }));
    } catch (e) { /* private mode */ }
  },
  loadSave() {
    try {
      const s = JSON.parse(saveStorage.getItem('embervale_save'));
      if (!s) return false;
      this.flags = new Set(s.flags); this.inv = s.inv;
      this.hp = s.hp; this.maxHp = s.maxHp; this.gems = s.gems; this.keys = s.keys;
      this.equipped = s.equipped;
      this.visited = new Set(s.visited || []);
      this.stats = s.stats || { time: 0, deaths: 0, kills: 0 };
      if (s.lastPos) this.lastPos = s.lastPos;
      return true;
    } catch (e) { return false; }
  },
  hasSave() { try { return !!saveStorage.getItem('embervale_save'); } catch (e) { return false; } },
  clearSave() { try { saveStorage.removeItem('embervale_save'); } catch (e) { } },

  // ---------- flag helpers ----------
  doorFlag(side) {
    return `dopen:${this.map}:${this.sx},${this.sy}:${side}`;
  },
  neighborOf(side) {
    const d = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[side];
    return [this.sx + d[0], this.sy + d[1]];
  },
  openDoorPair(side) {
    const opp = { n: 's', s: 'n', w: 'e', e: 'w' }[side];
    const [nx, ny] = this.neighborOf(side);
    this.flags.add(this.doorFlag(side));
    this.flags.add(`dopen:${this.map}:${nx},${ny}:${opp}`);
  },

  // ---------- room loading ----------
  loadRoom(map, sx, sy, px, py) {
    this.map = map; this.sx = sx; this.sy = sy;
    const def = getScreenDef(map, sx, sy);
    this.roomDef = def;
    this.dark = !!def.dark;
    this.visited.add(map + ':' + sx + ',' + sy);

    // tiles
    this.roomTiles = def.tiles.map(row => [...row].map(ch => CHAR_TILE[ch]));
    // apply opened doors / cracks
    const sides = { n: [], s: [], w: [], e: [] };
    for (let ty = 0; ty < 11; ty++) {
      for (let tx = 0; tx < 16; tx++) {
        const id = this.roomTiles[ty][tx];
        if (id === T.DOOR_LOCK || id === T.DOOR_BOSS || id === T.DCRACK) {
          const side = ty === 0 ? 'n' : ty === 10 ? 's' : tx === 0 ? 'w' : 'e';
          sides[side].push([tx, ty, id]);
        }
        if (id === T.CRACK && this.flags.has(`crack:${map}:${sx},${sy}:${tx},${ty}`)) {
          this.roomTiles[ty][tx] = T.CAVE;
        }
      }
    }
    for (const side of ['n', 's', 'w', 'e']) {
      for (const [tx, ty, id] of sides[side]) {
        const flagKey = id === T.DCRACK ? `dcrk:${map}:${sx},${sy}:${side}` : this.doorFlag(side);
        if (this.flags.has(flagKey)) this.roomTiles[ty][tx] = T.DOOR_OPEN;
      }
    }

    // entities
    this.enemies = []; this.pickups = []; this.projectiles = []; this.bombs = [];
    this.chests = []; this.npcs = []; this.shopItems = [];
    Particles.clear();

    const cleared = this.flags.has(`clear:${map}:${sx},${sy}`);
    const hasGates = def.tiles.some(r => r.includes('G'));
    if (def.enemies && !(cleared && (hasGates || (def.chests || []).some(c => c.requiresClear)))) {
      for (const [type, tx, ty] of def.enemies) {
        if (type === 'boss' && this.flags.has('boss_dead')) continue;
        if (type === 'bigslime' && this.flags.has('clear:dungeon:2,1')) continue;
        const e = makeEnemy(type, tx, ty);
        if (e) this.enemies.push(e);
      }
    }
    if (def.chests) for (const c of def.chests) this.chests.push(new Chest(c));
    if (def.npcs) for (const n of def.npcs) this.npcs.push(new NPC(n));
    if (def.shopItems) for (const s of def.shopItems) this.shopItems.push(new ShopItem(s));
    if (def.pickups) for (const p of def.pickups) {
      if (!this.flags.has(p.flag)) {
        const pk = new Pickup(p.tx * TILE + 4, p.ty * TILE + 4, p.item, p.n || 1, p.flag);
        this.pickups.push(pk);
      }
    }

    // shutter gates
    this.gates = [];
    this.gatesClosed = false;
    for (let ty = 0; ty < 11; ty++)
      for (let tx = 0; tx < 16; tx++)
        if (def.tiles[ty][tx] === 'G') {
          this.gates.push([tx, ty]);
          // start open
          this.roomTiles[ty][tx] = T.DOOR_OPEN;
        }
    if (this.gates.length && (cleared || this.enemies.length === 0)) {
      // stays open
      this.gates = [];
    }

    // player placement
    if (px !== undefined) {
      this.player.x = px * TILE; this.player.y = py * TILE;
      this.lastPos = { map, sx, sy, px, py };
    }
    this.player.kx = 0; this.player.ky = 0;

    // music
    const want = mapMusic(map, def);
    const boss = this.enemies.find(e => e.isBoss);
    if (boss) AudioSys.playSong('boss');
    else if (AudioSys.currentSong() !== want) AudioSys.playSong(want);

    // location toast
    if (def.name) this.toast(def.name);
    this.save();
  },

  breakCrack(tx, ty) {
    const id = this.roomTiles[ty][tx];
    if (id === T.CRACK) {
      this.roomTiles[ty][tx] = T.CAVE;
      this.flags.add(`crack:${this.map}:${this.sx},${this.sy}:${tx},${ty}`);
      AudioSys.sfx('secret');
    } else if (id === T.DCRACK) {
      const side = ty === 0 ? 'n' : ty === 10 ? 's' : tx === 0 ? 'w' : 'e';
      // open both tiles on this side + neighbor's matching side
      for (let j = 0; j < 11; j++)
        for (let i = 0; i < 16; i++)
          if (this.roomTiles[j][i] === T.DCRACK) {
            const s2 = j === 0 ? 'n' : j === 10 ? 's' : i === 0 ? 'w' : 'e';
            if (s2 === side) this.roomTiles[j][i] = T.DOOR_OPEN;
          }
      const opp = { n: 's', s: 'n', w: 'e', e: 'w' }[side];
      const [nx, ny] = this.neighborOf(side);
      this.flags.add(`dcrk:${this.map}:${this.sx},${this.sy}:${side}`);
      this.flags.add(`dcrk:${this.map}:${nx},${ny}:${opp}`);
      AudioSys.sfx('secret');
    }
    Particles.spawn(tx * 16 + 8, ty * 16 + 8, 14, { color: ['#9a8a78', '#6e6254', '#52483c'], speed: 2, life: 24 });
  },

  // ---------- dialog ----------
  openDialog(text, cb) {
    const lines = wrapText(text);
    this.dialog = {
      lines, shown: 0, done: false, cb: cb || null,
      total: lines.reduce((n, l) => n + l.length, 0)
    };
    this.state = 'dialog';
  },

  // ---------- item get ----------
  itemGet(item, n = 1) {
    const apply = () => {
      switch (item) {
        case 'sword': this.inv.sword = true; break;
        case 'bow': this.inv.bow = true; this.inv.arrows = Math.min(30, this.inv.arrows + 10); this.equipped = 'bow'; break;
        case 'lantern': this.inv.lantern = true; break;
        case 'bosskey': this.inv.bosskey = true; break;
        case 'key': this.keys++; break;
        case 'heartcont': this.maxHp = Math.min(8, this.maxHp + 1); this.hp = this.maxHp; break;
        case 'gems': this.gems = Math.min(999, this.gems + n); break;
        case 'bombs': this.inv.maxBombs = Math.max(this.inv.maxBombs, 8); this.inv.bombs = Math.min(this.inv.maxBombs, this.inv.bombs + n); if (!this.equipped || !this.inv.bow) this.equipped = 'bombs'; break;
      }
      this.save();
    };
    const textKey = 'get_' + item;
    const big = ['sword', 'bow', 'lantern', 'bosskey', 'heartcont'].includes(item);
    const sprKey = {
      sword: 'it_sword', bow: 'it_bow', lantern: 'it_lantern', bosskey: 'it_bosskey',
      heartcont: 'it_heartcont', key: 'key', gems: 'gem_big', bombs: 'bomb_pickup', crown: 'it_crown'
    }[item];
    this.itemGetData = { item, spr: sprKey, t: 0, textKey, applied: false, apply, big };
    this.state = 'itemget';
    const songWas = mapMusic(this.map, this.roomDef);
    AudioSys.playSong(big ? 'bigitem' : 'item', () => {
      const bossAlive = this.enemies.find(e => e.isBoss && !e.dead);
      AudioSys.playSong(bossAlive ? 'boss' : songWas);
    });
  },

  getCrown() {
    this.inv.crown = true;
    this.state = 'win';
    this.winT = 0;
    AudioSys.stopMusic();
    setTimeout(() => AudioSys.playSong('victory', () => AudioSys.playSong('title')), 600);
    this.save();
  },

  die() {
    this.hp = 0;
    this.state = 'gameover';
    this.gameoverT = 0;
    this.stats.deaths++;
    AudioSys.stopMusic();
    AudioSys.playSong('gameover');
  },

  newGame() {
    this.flags = new Set();
    this.visited = new Set();
    this.hp = 3; this.maxHp = 3; this.gems = 0; this.keys = 0;
    this.inv = { sword: false, bow: false, lantern: false, bosskey: false, crown: false, bombs: 0, maxBombs: 0, arrows: 0 };
    this.equipped = null;
    this.stats = { time: 0, deaths: 0, kills: 0 };
    this.player = new Player();
    this.clearSave();
    this.loadRoom('overworld', 2, 2, 7, 7);
    this.state = 'play';
    this.openDialog("EMBERVALE WITHERS... THE ELDER OF THE WESTERN HOLLOW CALLS FOR YOU, RUA.");
  },

  continueGame() {
    if (!this.loadSave()) { this.newGame(); return; }
    this.player = new Player();
    // resume where the player last was; fall back to the meadow if the
    // saved spot is somehow blocked
    const lp = this.lastPos;
    this.loadRoom(lp.map, lp.sx, lp.sy, lp.px, lp.py);
    const p = this.player;
    if (rectSolid(p.x + p.hx, p.y + p.hy, p.hw, p.hh)) {
      this.loadRoom('overworld', 2, 2, 7, 7);
    }
    this.state = 'play';
  },

  respawn() {
    this.hp = this.maxHp;
    this.player = new Player();
    this.loadRoom('overworld', 2, 2, 7, 7);
    this.state = 'play';
  }
};

// ============================================================
// UPDATE — PLAY
// ============================================================
function updatePlay() {
  G.stats.time++;
  G.animT++;
  const p = G.player;

  p.update(Input);

  // attack
  if (Input.attack) {
    // try interactions first: NPC / sign / door in facing dir
    if (!tryInteract()) p.startAttack();
  }
  if (Input.item) useItem();
  if (Input.start) { G.state = 'pause'; G.pauseCursor = 0; AudioSys.sfx('cursor'); return; }

  // sword collisions
  const hb = p.swordHitbox();
  if (hb) {
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (overlap(hb.x, hb.y, hb.w, hb.h, e.x + e.hx, e.y + e.hy, e.hw, e.hh)) {
        if (e instanceof Boss) e.hurt(1, p.cx, p.cy, 'sword');
        else { if (e.hurt(1, p.cx, p.cy)) G.stats.kills++; }
      }
    }
    // cut bushes
    for (const [dx, dy] of [[hb.x + 2, hb.y + 2], [hb.x + hb.w - 2, hb.y + 2], [hb.x + 2, hb.y + hb.h - 2], [hb.x + hb.w - 2, hb.y + hb.h - 2], [hb.x + hb.w / 2, hb.y + hb.h / 2]]) {
      const tx = Math.floor(dx / 16), ty = Math.floor(dy / 16);
      if (tx >= 0 && ty >= 0 && tx < 16 && ty < 11 && G.roomTiles[ty][tx] === T.BUSH) {
        G.roomTiles[ty][tx] = T.GRASS;
        leafBurst(tx * 16 + 8, ty * 16 + 8);
        AudioSys.sfx('cut');
        if (Math.random() < 0.4) spawnDrop(tx * 16 + 8, ty * 16 + 8);
      }
    }
  }

  // entities
  for (const e of G.enemies) if (!e.dead) e.update();
  const hadEnemies = G.enemies.length > 0;
  G.enemies = G.enemies.filter(e => !e.dead || e.isBoss && G.bossDying > 0);
  for (const pr of G.projectiles) pr.update();
  G.projectiles = G.projectiles.filter(x => !x.dead);
  for (const b of G.bombs) b.update();
  G.bombs = G.bombs.filter(x => !x.dead);
  for (const pk of G.pickups) pk.update();
  G.pickups = G.pickups.filter(x => !x.dead);
  for (const c of G.chests) c.update();
  for (const n of G.npcs) n.update();
  for (const s of G.shopItems) s.update();
  G.shopItems = G.shopItems.filter(x => !x.dead);
  Particles.update();

  // gates
  updateGates(hadEnemies);

  // boss death cinematic
  if (G.bossDying > 0) {
    G.bossDying--;
    if (G.bossDying % 14 === 0) {
      const [bx, by] = G.bossDeathPos;
      Particles.spawn(bx + (Math.random() - 0.5) * 30, by + (Math.random() - 0.5) * 24, 10,
        { color: ['#8a4ad8', '#f2cf4a', '#fff', '#d83838'], speed: 2.2, life: 26, size: 3 });
      AudioSys.sfx('boom');
      G.shake = 6;
    }
    if (G.bossDying === 0) {
      G.flags.add('boss_dead');
      G.flags.add('clear:dungeon:1,0');
      G.enemies = G.enemies.filter(e => !e.isBoss);
      G.pickups.push(new Pickup(G.bossDeathPos[0] - 8, G.bossDeathPos[1] - 8, 'crown', 1, 'crown_drop'));
      AudioSys.sfx('secret');
    }
  }

  // low hp beep
  if (G.hp > 0 && G.hp <= 1) {
    G.lowHpT++;
    if (G.lowHpT % 60 === 0) AudioSys.sfx('lowHp');
  }

  // warps (stand on warp tile)
  const wtx = Math.floor(p.cx / 16), wty = Math.floor((p.y + p.hy + p.hh - 2) / 16);
  const warp = (G.roomDef.warps || []).find(w => w.tx === wtx && w.ty === wty);
  if (warp) {
    const id = G.roomTiles[wty][wtx];
    if (id === T.CAVE || id === T.HDOOR || id === T.STAIRS || id === T.RUG || id === T.WWALL || id === T.DFLOOR || id === T.WFLOOR) {
      AudioSys.sfx('stairs');
      startFade(() => {
        if (warp.map === 'overworld' || warp.map === 'dungeon') G.loadRoom(warp.map, warp.sx, warp.sy, warp.px, warp.py);
        else G.loadRoom(warp.map, 0, 0, warp.px, warp.py);
        G.player.facing = warp.map === 'overworld' ? 'd' : 'u';
        if (G.map !== 'overworld') G.player.facing = 'd';
      });
      return;
    }
  }
  // interior bottom-exit rug (walk onto bottom row)
  // (handled via warp tiles at row 10)

  // screen edge transitions
  if (G.map === 'overworld' || G.map === 'dungeon') {
    const M = MAPS[G.map];
    let dir = null;
    if (p.x + p.hx < 1 && Input.left) dir = 'w';
    else if (p.x + p.hx + p.hw > PF_W - 1 && Input.right) dir = 'e';
    else if (p.y + p.hy < 1 && Input.up) dir = 'n';
    else if (p.y + p.hy + p.hh > PF_H - 1 && Input.down) dir = 's';
    if (dir) {
      const [nx, ny] = G.neighborOf(dir);
      if (nx >= 0 && ny >= 0 && nx < M.w && ny < M.h && getScreenDef(G.map, nx, ny)) {
        startScroll(dir, nx, ny);
        return;
      } else {
        // clamp at world edge
        clampRoom(p);
      }
    }
  } else {
    clampRoom(p);
  }

  if (G.toastT > 0) G.toastT--;
  if (G.shake > 0) G.shake--;
}

function updateGates(hadEnemies) {
  if (!G.gates.length) return;
  const alive = G.enemies.filter(e => !e.dead).length > 0;
  const p = G.player;
  if (!G.gatesClosed && alive) {
    // close once player clear of all gate tiles
    const clear = G.gates.every(([tx, ty]) =>
      Math.hypot(p.cx - (tx * 16 + 8), p.cy - (ty * 16 + 8)) > 22);
    if (clear) {
      for (const [tx, ty] of G.gates) G.roomTiles[ty][tx] = T.DOOR_SHUT;
      G.gatesClosed = true;
      AudioSys.sfx('shutter');
      G.shake = 4;
    }
  } else if (G.gatesClosed && !alive && G.bossDying <= 0) {
    for (const [tx, ty] of G.gates) G.roomTiles[ty][tx] = T.DOOR_OPEN;
    G.gatesClosed = false;
    G.gates = [];
    G.flags.add(`clear:${G.map}:${G.sx},${G.sy}`);
    AudioSys.sfx('secret');
    G.save();
  } else if (!alive && !G.gatesClosed) {
    G.gates = [];
    G.flags.add(`clear:${G.map}:${G.sx},${G.sy}`);
    G.save();
  }
}

// interact with NPC / sign / locked door in front of player
function tryInteract() {
  const p = G.player;
  const v = DIR_VEC[p.facing];
  const fx = p.cx + v[0] * 14, fy = p.cy + v[1] * 14;
  // NPC
  for (const n of G.npcs) {
    if (Math.hypot(n.cx - p.cx, n.cy - p.cy) < 22) {
      npcTalk(n);
      return true;
    }
  }
  // sign
  const tx = Math.floor(fx / 16), ty = Math.floor(fy / 16);
  if (tx >= 0 && ty >= 0 && tx < 16 && ty < 11) {
    const id = G.roomTiles[ty][tx];
    if (id === T.SIGN) {
      const s = (G.roomDef.signs || []).find(s => s.tx === tx && s.ty === ty);
      G.openDialog(s ? s.text : 'THE WRITING HAS FADED.');
      return true;
    }
  }
  return false;
}

function npcTalk(n) {
  const d = n.def.dialog;
  AudioSys.sfx('cursor');
  if (d === 'elder') {
    if (!G.inv.sword) {
      G.openDialog(DIALOG.elder_pre, () => {
        G.openDialog(DIALOG.elder_sword, () => G.itemGet('sword'));
      });
    } else G.openDialog(DIALOG.elder_post);
  } else if (d === 'granny') {
    G._grannyAlt = !G._grannyAlt;
    G.openDialog(G._grannyAlt ? DIALOG.granny1 : DIALOG.granny2);
  } else if (d === 'fairy') {
    G.hp = G.maxHp;
    AudioSys.sfx('fairy');
    Particles.spawn(G.player.cx, G.player.cy, 14, { color: ['#5ad8e8', '#fff', '#f47070'], speed: 1.5, life: 26 });
    G.openDialog(DIALOG.fairy);
  } else {
    G.openDialog(DIALOG[d] || '...');
  }
}

// try opening locked doors by walking into them
function checkDoorPush() {
  const p = G.player;
  if (!(Input.left || Input.right || Input.up || Input.down)) return;
  const v = DIR_VEC[p.facing];
  const fx = p.cx + v[0] * 10, fy = p.cy + v[1] * 10;
  const tx = Math.floor(fx / 16), ty = Math.floor(fy / 16);
  if (tx < 0 || ty < 0 || tx > 15 || ty > 10) return;
  const id = G.roomTiles[ty][tx];
  if (id === T.DOOR_LOCK) {
    if (G.keys > 0) {
      G.keys--;
      openDoorTiles(tx, ty, T.DOOR_LOCK);
      AudioSys.sfx('door');
    } else if (!G._lockToastCd || G.stats.time - G._lockToastCd > 90) {
      G.toast('LOCKED. A SMALL KEY WOULD FIT.');
      G._lockToastCd = G.stats.time;
    }
  } else if (id === T.DOOR_BOSS) {
    if (G.inv.bosskey) {
      openDoorTiles(tx, ty, T.DOOR_BOSS);
      AudioSys.sfx('door');
      AudioSys.sfx('bossRoar');
    } else if (!G._lockToastCd || G.stats.time - G._lockToastCd > 90) {
      G.toast('SEALED BY GLOOM. A DARK KEY TURNS IT.');
      G._lockToastCd = G.stats.time;
    }
  }
}

function openDoorTiles(tx, ty, doorType) {
  const side = ty === 0 ? 'n' : ty === 10 ? 's' : tx === 0 ? 'w' : 'e';
  for (let j = 0; j < 11; j++)
    for (let i = 0; i < 16; i++)
      if (G.roomTiles[j][i] === doorType) {
        const s2 = j === 0 ? 'n' : j === 10 ? 's' : i === 0 ? 'w' : 'e';
        if (s2 === side) G.roomTiles[j][i] = T.DOOR_OPEN;
      }
  G.openDoorPair(side);
  G.save();
}

function useItem() {
  const p = G.player;
  if (G.equipped === 'bow' && G.inv.bow) {
    if (G.inv.arrows > 0) {
      G.inv.arrows--;
      const v = DIR_VEC[p.facing];
      G.projectiles.push(new Arrow(p.cx - 4 + v[0] * 6, p.cy - 4 + v[1] * 6, v[0] * 2.6, v[1] * 2.6));
      AudioSys.sfx('arrow');
    } else { AudioSys.sfx('denied'); G.toast('OUT OF ARROWS!'); }
  } else if (G.equipped === 'bombs' && G.inv.maxBombs > 0) {
    if (G.inv.bombs > 0) {
      G.inv.bombs--;
      const v = DIR_VEC[p.facing];
      G.bombs.push(new Bomb(p.cx - 4 + v[0] * 14, p.cy - 4 + v[1] * 14));
      AudioSys.sfx('bombSet');
    } else { AudioSys.sfx('denied'); G.toast('OUT OF BOMBS!'); }
  }
}

// ============================================================
// TRANSITIONS
// ============================================================
function startFade(cb) {
  G.state = 'fade';
  G.fade = 0; G.fadeDir = 1; G.fadeCb = cb;
}
function updateFade() {
  G.fade += G.fadeDir * 0.07;
  if (G.fadeDir > 0 && G.fade >= 1) {
    G.fade = 1;
    if (G.fadeCb) { G.fadeCb(); G.fadeCb = null; }
    G.fadeDir = -1;
  } else if (G.fadeDir < 0 && G.fade <= 0) {
    G.fade = 0;
    G.state = 'play';
  }
}

function startScroll(dir, nx, ny) {
  // snapshot old room
  const sctx = pfSnap.getContext('2d');
  renderPlayfield(sctx);
  const p = G.player;
  const oldPP = { x: p.x, y: p.y };
  G.loadRoom(G.map, nx, ny);
  // place player at opposite edge
  if (dir === 'w') p.x = PF_W - 17;
  if (dir === 'e') p.x = 1 - p.hx + 0;
  if (dir === 'n') p.y = PF_H - 17;
  if (dir === 's') p.y = 1 - p.hy;
  if (dir === 'w' || dir === 'e') p.y = Math.max(0, Math.min(PF_H - 16, oldPP.y));
  else p.x = Math.max(0, Math.min(PF_W - 16, oldPP.x));
  // snapshot new room
  const sctx2 = pfSnap2.getContext('2d');
  renderPlayfield(sctx2, true);
  G.scroll = { dir, t: 0, dur: dir === 'w' || dir === 'e' ? 30 : 24 };
  G.state = 'scroll';
}
function updateScroll() {
  const s = G.scroll;
  s.t++;
  if (s.t >= s.dur) {
    G.scroll = null;
    G.state = 'play';
    // remember where we entered this screen so Continue resumes here
    const p = G.player;
    G.lastPos = {
      map: G.map, sx: G.sx, sy: G.sy,
      px: Math.max(0, Math.min(15, Math.floor(p.cx / TILE))),
      py: Math.max(0, Math.min(10, Math.floor(p.cy / TILE)))
    };
    G.save();
  }
}

// ============================================================
// RENDER
// ============================================================
function renderPlayfield(c, skipPlayer = false) {
  // tiles
  const frame = (G.animT / 30 | 0) % 2;
  for (let ty = 0; ty < 11; ty++)
    for (let tx = 0; tx < 16; tx++)
      TileArt.drawTile(c, G.roomTiles[ty][tx], tx * 16, ty * 16, frame);
  // entities
  for (const ch of G.chests) ch.draw(c);
  for (const s of G.shopItems) s.draw(c);
  for (const pk of G.pickups) pk.draw(c);
  for (const n of G.npcs) n.draw(c);
  for (const b of G.bombs) if (!b.exploded) b.draw(c);
  for (const e of G.enemies) if (!e.dead) e.draw(c);
  G.player.draw(c);
  for (const b of G.bombs) if (b.exploded) b.draw(c);
  for (const pr of G.projectiles) pr.draw(c);
  Particles.draw(c);
  // darkness
  if (G.dark) renderDarkness(c);
}

const darkCv = document.createElement('canvas');
darkCv.width = PF_W; darkCv.height = PF_H;
function renderDarkness(c) {
  const d = darkCv.getContext('2d');
  d.clearRect(0, 0, PF_W, PF_H);
  d.fillStyle = 'rgba(4,5,12,0.94)';
  d.fillRect(0, 0, PF_W, PF_H);
  d.globalCompositeOperation = 'destination-out';
  const lights = [[G.player.cx, G.player.cy, G.inv.lantern ? 64 : 34]];
  // torches glow
  for (let ty = 0; ty < 11; ty++)
    for (let tx = 0; tx < 16; tx++)
      if (G.roomTiles[ty][tx] === T.TORCH) lights.push([tx * 16 + 8, ty * 16 + 8, 26]);
  for (const b of G.bombs) if (b.exploded) lights.push([b.x + 4, b.y + 4, 60]);
  for (const [lx, ly, r0] of lights) {
    const r = r0 + Math.sin(G.animT / 7) * 2;
    const g = d.createRadialGradient(lx, ly, r * 0.25, lx, ly, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = g;
    d.beginPath(); d.arc(lx, ly, r, 0, 7); d.fill();
  }
  d.globalCompositeOperation = 'source-over';
  c.drawImage(darkCv, 0, 0);
}

function renderHUD() {
  ctx.fillStyle = '#10121a';
  ctx.fillRect(0, 0, 256, HUD_H);
  ctx.fillStyle = '#2a3040';
  ctx.fillRect(0, HUD_H - 2, 256, 1);

  // hearts
  FONT5.draw(ctx, 'LIFE', 8, 4, '#f47070');
  for (let i = 0; i < G.maxHp; i++) {
    const hx = 8 + (i % 4) * 9, hy = 13 + Math.floor(i / 4) * 9;
    const fill = G.hp - i;
    drawHeart(ctx, hx, hy, fill >= 1 ? 'full' : fill >= 0.5 ? 'half' : 'empty');
  }

  // counters
  ctx.drawImage(SPR.gem, 52, 12);
  FONT5.draw(ctx, String(G.gems).padStart(3, '0'), 62, 13, '#fff');
  ctx.drawImage(SPR.key, 52, 22);
  FONT5.draw(ctx, 'X' + G.keys, 62, 23, '#fff');
  if (G.inv.maxBombs > 0) {
    ctx.drawImage(SPR.bomb_pickup, 52, 32);
    FONT5.draw(ctx, 'X' + G.inv.bombs, 62, 33, '#fff');
  }
  if (G.inv.bow) {
    ctx.drawImage(SPR.arrow_pickup, 80, 32);
    FONT5.draw(ctx, 'X' + G.inv.arrows, 89, 33, '#fff');
  }
  if (G.inv.bosskey) ctx.drawImage(SPR.it_bosskey, 162, 14);

  // weapon boxes
  drawSlot(ctx, 108, 8, 'Z', G.inv.sword ? 'it_sword' : null);
  const itemSpr = G.equipped === 'bow' ? 'it_bow' : G.equipped === 'bombs' ? 'bomb_pickup' : null;
  drawSlot(ctx, 134, 8, 'X', itemSpr);

  // minimap
  renderMinimap();

  // crown indicator
  if (G.inv.crown) ctx.drawImage(SPR.it_crown, 86, 2);
}

function drawSlot(c, x, y, label, sprKey) {
  c.fillStyle = '#2a3040';
  c.fillRect(x, y, 22, 26);
  c.fillStyle = '#10121a';
  c.fillRect(x + 1, y + 1, 20, 24);
  c.strokeStyle = '#3e4a66';
  if (sprKey) {
    const s = SPR[sprKey];
    c.drawImage(s, x + 11 - s.width / 2, y + 13 - s.height / 2);
  }
  FONT.draw(c, label, x + 9, y + 27 - 7, '#8a96b0');
}

function drawHeart(c, x, y, kind) {
  c.fillStyle = kind === 'empty' ? '#3a2030' : '#d83838';
  // 7x6 heart
  if (kind === 'empty') {
    heartShape(c, x, y, '#3a2030');
  } else if (kind === 'half') {
    heartShape(c, x, y, '#3a2030');
    c.save();
    c.beginPath(); c.rect(x, y, 4, 8); c.clip();
    heartShape(c, x, y, '#d83838');
    c.restore();
  } else {
    heartShape(c, x, y, '#d83838');
    c.fillStyle = '#f47070';
    c.fillRect(x + 1, y + 1, 2, 1);
  }
}
function heartShape(c, x, y, col) {
  c.fillStyle = col;
  c.fillRect(x + 1, y, 2, 1); c.fillRect(x + 4, y, 2, 1);
  c.fillRect(x, y + 1, 7, 2);
  c.fillRect(x + 1, y + 3, 5, 1);
  c.fillRect(x + 2, y + 4, 3, 1);
  c.fillRect(x + 3, y + 5, 1, 1);
}

function renderMinimap() {
  const M = MAPS[G.map === 'dungeon' ? 'dungeon' : 'overworld'];
  const mapName = G.map === 'dungeon' ? 'dungeon' : 'overworld';
  const cw = G.map === 'dungeon' ? 8 : 7, chh = G.map === 'dungeon' ? 7 : 6;
  const ox = 256 - M.w * cw - 8, oy = 10;
  FONT.draw(ctx, G.map === 'dungeon' ? 'RUINS' : 'EMBERVALE', ox + (M.w * cw) / 2 - FONT.width(G.map === 'dungeon' ? 'RUINS' : 'EMBERVALE') / 2, 3, '#8a96b0');
  for (let j = 0; j < M.h; j++) {
    for (let i = 0; i < M.w; i++) {
      if (!getScreenDef(mapName, i, j)) continue;
      const vis = G.visited.has(mapName + ':' + i + ',' + j);
      ctx.fillStyle = vis ? '#3e4a66' : '#1c2230';
      ctx.fillRect(ox + i * cw, oy + j * chh, cw - 1, chh - 1);
    }
  }
  if (G.map === mapName || (G.map !== 'dungeon' && mapName === 'overworld')) {
    // blink player position (interiors show overworld pos)
    let px = G.sx, py = G.sy;
    if (G.map !== 'overworld' && G.map !== 'dungeon') { px = 1; py = 2; }
    if ((G.animT >> 4) % 2 === 0) {
      ctx.fillStyle = '#f2cf4a';
      ctx.fillRect(ox + px * cw + 2, oy + py * chh + 1, cw - 5, chh - 3);
    }
  }
}

// wrap text to fit the dialog box; '\n' forces a hard break
const DIALOG_TEXT_W = 224;
function wrapText(text) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const t = line ? line + ' ' + word : word;
      if (line && FONT5.width(t) > DIALOG_TEXT_W) { out.push(line); line = word; }
      else line = t;
    }
    out.push(line);
  }
  return out;
}

// shared dialog/item text box: dark panel, roomy padding, 5x7 font
function drawTextBox(lines, shownChars, borderColor) {
  const bh = 13 + lines.length * 9;
  const by = 224 - bh - 6;
  ctx.fillStyle = 'rgba(8,10,18,0.95)';
  ctx.fillRect(6, by, 244, bh);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1;
  ctx.strokeRect(6.5, by + 0.5, 243, bh - 1);
  let shown = 0;
  for (let li = 0; li < lines.length; li++) {
    if (shownChars !== null && shown >= shownChars) break;
    const line = shownChars === null ? lines[li]
      : lines[li].slice(0, Math.max(0, shownChars - shown));
    FONT5.draw(ctx, line, 14, by + 7 + li * 9, '#f4f4f0');
    shown += lines[li].length;
  }
  return { by, bh };
}

function renderDialogBox() {
  const d = G.dialog;
  if (!d) return;
  const { by, bh } = drawTextBox(d.lines, d.shown, '#5a6a8a');
  if (d.done && (G.animT >> 4) % 2 === 0) {
    FONT5.draw(ctx, '>', 238, by + bh - 10, '#f2cf4a');
  }
}

function renderToast() {
  if (G.toastT <= 0 || G.state === 'dialog' || G.state === 'itemget') return;
  const a = Math.min(1, G.toastT / 30);
  ctx.globalAlpha = a;
  const w = FONT5.width(G.toastMsg) + 12;
  ctx.fillStyle = 'rgba(8,10,18,0.85)';
  ctx.fillRect(128 - w / 2, 202, w, 13);
  FONT5.draw(ctx, G.toastMsg, 128 - FONT5.width(G.toastMsg) / 2 + 1, 205, '#f2cf4a');
  ctx.globalAlpha = 1;
}

// ============================================================
// TITLE / PAUSE / ITEMGET / GAMEOVER / WIN
// ============================================================
function updateTitle() {
  G.titleT++;
  if (G.titleT === 2) AudioSys.playSong('title');
  if (G.hasSave()) {
    if (Input.pressed['KeyZ'] || Input.start) { G.continueGame(); return; }
    if (Input.pressed['KeyX']) G.newGame();
  } else if (Input.start || Input.pressed['KeyX'] || Input.pressed['KeyZ']) {
    G.newGame();
  }
}

function renderTitle() {
  // sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 224);
  grad.addColorStop(0, '#1a1f33');
  grad.addColorStop(0.55, '#33304f');
  grad.addColorStop(0.75, '#6e4a63');
  grad.addColorStop(1, '#2a4434');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 224);
  // stars
  const r = makeRng(7);
  for (let i = 0; i < 40; i++) {
    const x = r() * 256, y = r() * 120;
    const tw = Math.sin(G.titleT / 20 + i * 1.7) * 0.5 + 0.5;
    ctx.globalAlpha = 0.25 + tw * 0.5;
    ctx.fillStyle = '#f4f4f0';
    ctx.fillRect(x, y, 1, 1);
  }
  ctx.globalAlpha = 1;
  // ground
  ctx.fillStyle = '#21381f';
  ctx.fillRect(0, 184, 256, 40);
  for (let i = 0; i < 32; i++) {
    const x = (i * 8 + 3);
    ctx.fillStyle = i % 2 ? '#2a4527' : '#1c3019';
    ctx.fillRect(x, 182 + Math.sin(i * 2.4) * 2, 2, 4);
  }
  // fox on hill
  ctx.drawImage(SPR.fox_r0, 60, 166);
  // floating embers
  for (let i = 0; i < 12; i++) {
    const t = (G.titleT + i * 67) % 260;
    const x = (i * 47 + Math.sin((G.titleT + i * 40) / 35) * 14 + 256) % 256;
    const y = 200 - t * 0.6;
    if (y > 0 && y < 224) {
      ctx.globalAlpha = Math.max(0, 1 - t / 240) * 0.8;
      ctx.fillStyle = i % 3 === 0 ? '#f2cf4a' : '#e8843c';
      ctx.fillRect(x, y, i % 2 + 1, i % 2 + 1);
    }
  }
  ctx.globalAlpha = 1;

  // LOGO — big scaled bitmap text
  drawBigText('EMBERVALE', 128, 52, 3, '#f2cf4a', '#8c5a1f');
  drawBigText('A FOX TALE', 128, 86, 1, '#cdd4e0', null);
  // crown above logo
  ctx.drawImage(SPR.it_crown, 120, 26);

  if ((G.titleT >> 5) % 2 === 0) {
    if (G.hasSave()) {
      FONT5.draw(ctx, 'Z: CONTINUE', 128 - FONT5.width('Z: CONTINUE') / 2, 138, '#f4f4f0');
      FONT5.draw(ctx, 'X: NEW GAME', 128 - FONT5.width('X: NEW GAME') / 2, 152, '#8a96b0');
    } else {
      FONT5.draw(ctx, 'PRESS ENTER', 128 - FONT5.width('PRESS ENTER') / 2, 144, '#f4f4f0');
    }
  }
  FONT5.draw(ctx, 'ARROWS MOVE - Z SWORD - X ITEM', 128 - FONT5.width('ARROWS MOVE - Z SWORD - X ITEM') / 2, 204, '#5a6a8a');
}

const bigTextCache = {};
function drawBigText(text, cx, y, scale, color, shadow) {
  const key = text + scale + color;
  let cv = bigTextCache[key];
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = FONT5.width(text) + 2; cv.height = 8;
    FONT5.draw(cv.getContext('2d'), text, 0, 0, color);
    bigTextCache[key] = cv;
  }
  const w = cv.width * scale, h = cv.height * scale;
  if (shadow) {
    const sk = text + scale + 'sh';
    let sv = bigTextCache[sk];
    if (!sv) {
      sv = document.createElement('canvas');
      sv.width = cv.width; sv.height = 8;
      FONT5.draw(sv.getContext('2d'), text, 0, 0, shadow);
      bigTextCache[sk] = sv;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sv, cx - w / 2 + scale, y + scale, w, h);
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(cv, cx - w / 2, y, w, h);
}

function updateDialog() {
  const d = G.dialog;
  G.animT++;
  const total = d.total;
  if (!d.done) {
    d.shown += 2;
    if (d.shown % 6 < 2) AudioSys.sfx('text');
    if (d.shown >= total) { d.shown = total; d.done = true; }
    if (Input.attack || Input.start) { d.shown = total; d.done = true; }
  } else if (Input.attack || Input.start) {
    const cb = d.cb;
    G.dialog = null;
    G.state = 'play';
    if (cb) cb();
  }
}

function updateItemGet() {
  const ig = G.itemGetData;
  G.animT++;
  ig.t++;
  if (ig.t === 1 && !ig.applied) { ig.applied = true; ig.apply(); }
  if (ig.t === 20) {
    // none
  }
  if (ig.t > 30 && (Input.attack || Input.start)) {
    G.itemGetData = null;
    G.state = 'play';
    if (ig.item === 'sword') G.toast('Z TO SWING!');
  }
}

function renderItemGet() {
  const ig = G.itemGetData;
  // player holds item overhead
  const p = G.player;
  const spr = SPR[ig.spr];
  const ix = Math.round(p.x + 8 - spr.width / 2);
  const iy = Math.round(p.y - spr.height + 2 - Math.min(6, ig.t / 3));
  ctx.save();
  ctx.translate(0, HUD_H);
  // sparkle ring
  if (ig.big) {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + ig.t / 18;
      const rr = 16 + Math.sin(ig.t / 9) * 3;
      ctx.fillStyle = i % 2 ? '#f2cf4a' : '#fff';
      ctx.globalAlpha = 0.7;
      ctx.fillRect(ix + spr.width / 2 + Math.cos(a) * rr, iy + spr.height / 2 + Math.sin(a) * rr, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  ctx.drawImage(spr, ix, iy);
  ctx.restore();
  // text box
  if (ig.t > 14) {
    drawTextBox(wrapText(DIALOG[ig.textKey] || ''), null, '#f2cf4a');
  }
}

function updatePause() {
  G.animT++;
  if (Input.start) { G.state = 'play'; AudioSys.sfx('cursor'); return; }
  const items = pauseItems();
  if (items.length > 0) {
    if (Input.pressed['ArrowLeft'] || Input.pressed['KeyA']) { G.pauseCursor = (G.pauseCursor + items.length - 1) % items.length; AudioSys.sfx('cursor'); }
    if (Input.pressed['ArrowRight'] || Input.pressed['KeyD']) { G.pauseCursor = (G.pauseCursor + 1) % items.length; AudioSys.sfx('cursor'); }
    if (Input.attack || Input.item) {
      const it = items[G.pauseCursor];
      if (it.equip) { G.equipped = it.equip; AudioSys.sfx('key'); G.state = 'play'; }
    }
  }
}

function pauseItems() {
  const list = [];
  if (G.inv.bow) list.push({ spr: 'it_bow', label: 'FERN BOW', equip: 'bow' });
  if (G.inv.maxBombs > 0) list.push({ spr: 'bomb_pickup', label: 'BOMBS', equip: 'bombs' });
  if (G.inv.lantern) list.push({ spr: 'it_lantern', label: 'LANTERN', equip: null });
  if (G.inv.bosskey) list.push({ spr: 'it_bosskey', label: 'GLOOM KEY', equip: null });
  return list;
}

function renderPause() {
  ctx.fillStyle = 'rgba(6,8,14,0.88)';
  ctx.fillRect(12, 30, 232, 164);
  ctx.strokeStyle = '#5a6a8a';
  ctx.strokeRect(12.5, 30.5, 231, 163);
  FONT5.draw(ctx, '- INVENTORY -', 128 - FONT5.width('- INVENTORY -') / 2, 38, '#f2cf4a');

  const items = pauseItems();
  if (items.length === 0) {
    FONT5.draw(ctx, 'NOTHING YET...', 128 - FONT5.width('NOTHING YET...') / 2, 80, '#8a96b0');
  }
  items.forEach((it, i) => {
    const x = 40 + i * 48, y = 60;
    ctx.fillStyle = i === G.pauseCursor ? '#3e4a66' : '#1c2230';
    ctx.fillRect(x - 4, y - 4, 26, 26);
    if (i === G.pauseCursor && (G.animT >> 3) % 2 === 0) {
      ctx.strokeStyle = '#f2cf4a';
      ctx.strokeRect(x - 4.5, y - 4.5, 27, 27);
    }
    ctx.drawImage(SPR[it.spr], x + 1, y + 1);
    if (it.equip && G.equipped === it.equip) FONT5.draw(ctx, 'X', x + 16, y + 15, '#f2cf4a');
  });
  if (items[G.pauseCursor]) {
    const it = items[G.pauseCursor];
    FONT5.draw(ctx, it.label, 128 - FONT5.width(it.label) / 2, 94, '#fff');
    if (it.equip) FONT5.draw(ctx, 'Z: SET TO X BUTTON', 128 - FONT5.width('Z: SET TO X BUTTON') / 2, 106, '#8a96b0');
  }

  // quest hint
  let hint;
  if (!G.inv.sword) hint = 'FIND THE ELDER IN THE WEST CAVE';
  else if (!G.inv.lantern && !G.inv.bow) hint = 'SEEK THE HOLLOW RUINS UP NORTH';
  else if (!G.inv.bow) hint = 'A ROYAL BEAST GUARDS THE BOW';
  else if (!G.inv.bosskey) hint = 'FIND THE GLOOM KEY IN THE EAST WING';
  else if (!G.inv.crown) hint = 'FACE THE GLOOM KNIGHT';
  else hint = 'EMBERVALE IS SAVED!';
  FONT5.draw(ctx, hint, 128 - FONT5.width(hint) / 2, 128, '#5ad8e8');

  // stats
  const mins = Math.floor(G.stats.time / 3600);
  FONT5.draw(ctx, 'TIME ' + mins + 'M', 24, 158, '#8a96b0');
  FONT5.draw(ctx, 'KILLS ' + G.stats.kills, 98, 158, '#8a96b0');
  FONT5.draw(ctx, 'DEATHS ' + G.stats.deaths, 168, 158, '#8a96b0');
  FONT5.draw(ctx, 'ENTER: RESUME', 128 - FONT5.width('ENTER: RESUME') / 2, 178, '#f4f4f0');
}

function updateGameover() {
  G.gameoverT++;
  if (G.gameoverT > 60 && (Input.start || Input.attack)) {
    G.respawn();
  }
}
function renderGameover() {
  ctx.fillStyle = '#0a0508';
  ctx.fillRect(0, 0, 256, 224);
  drawBigText('YOU FELL...', 128, 70, 2, '#d83838', '#3a0a0a');
  if (G.gameoverT > 60 && (G.gameoverT >> 5) % 2 === 0) {
    FONT5.draw(ctx, 'PRESS ENTER TO RISE AGAIN', 128 - FONT5.width('PRESS ENTER TO RISE AGAIN') / 2, 128, '#f4f4f0');
  }
  FONT5.draw(ctx, 'YOUR GEAR REMAINS YOURS', 128 - FONT5.width('YOUR GEAR REMAINS YOURS') / 2, 150, '#5a6a8a');
}

function updateWin() {
  G.winT++;
}
function renderWin() {
  const t = G.winT;
  const grad = ctx.createLinearGradient(0, 0, 0, 224);
  grad.addColorStop(0, '#2a4434');
  grad.addColorStop(0.5, '#33304f');
  grad.addColorStop(1, '#1a1f33');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 224);
  // rising sparkles
  for (let i = 0; i < 24; i++) {
    const yy = (224 - ((t * 0.7 + i * 31) % 260));
    const xx = (i * 37 + Math.sin((t + i * 30) / 25) * 10 + 256) % 256;
    ctx.globalAlpha = 0.5 + Math.sin(t / 10 + i) * 0.3;
    ctx.fillStyle = i % 3 === 0 ? '#f2cf4a' : i % 3 === 1 ? '#5ad8e8' : '#fff';
    ctx.fillRect(xx, yy, 1, 1);
  }
  ctx.globalAlpha = 1;
  // crown + fox
  const fl = Math.min(1, t / 90);
  ctx.drawImage(SPR.it_crown, 120, 50 - Math.sin(t / 30) * 3);
  ctx.drawImage(SPR.fox_d0, 120, 80);
  ctx.globalAlpha = 0.3 + Math.sin(t / 16) * 0.15;
  ctx.fillStyle = '#f2cf4a';
  ctx.beginPath(); ctx.arc(128, 60, 22 + Math.sin(t / 12) * 3, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;

  if (t > 60) drawBigText('THE CROWN RETURNS', 128, 108, 2, '#f2cf4a', '#8c5a1f');
  if (t > 120) {
    FONT5.draw(ctx, 'GLOOM LIFTS FROM EMBERVALE.', 128 - FONT5.width('GLOOM LIFTS FROM EMBERVALE.') / 2, 132, '#f4f4f0');
    FONT5.draw(ctx, 'THE FORESTS BREATHE AGAIN.', 128 - FONT5.width('THE FORESTS BREATHE AGAIN.') / 2, 143, '#f4f4f0');
  }
  if (t > 180) {
    const mins = Math.floor(G.stats.time / 3600);
    const statLine = 'TIME ' + mins + 'M  DEATHS ' + G.stats.deaths + '  KILLS ' + G.stats.kills;
    FONT5.draw(ctx, statLine, 128 - FONT5.width(statLine) / 2, 162, '#8a96b0');
  }
  if (t > 240 && (t >> 5) % 2 === 0) {
    FONT5.draw(ctx, 'THANK YOU FOR PLAYING', 128 - FONT5.width('THANK YOU FOR PLAYING') / 2, 184, '#5ad8e8');
  }
}

// ============================================================
// MAIN LOOP
// ============================================================
function update() {
  switch (G.state) {
    case 'title': updateTitle(); break;
    case 'play': updatePlay(); if (G.state === 'play') checkDoorPush(); break;
    case 'scroll': updateScroll(); break;
    case 'fade': updateFade(); break;
    case 'dialog': updateDialog(); break;
    case 'itemget': updateItemGet(); break;
    case 'pause': updatePause(); break;
    case 'gameover': updateGameover(); break;
    case 'win': updateWin(); break;
  }
}

function render() {
  ctx.clearRect(0, 0, 256, 224);
  if (G.state === 'title') { renderTitle(); return; }
  if (G.state === 'gameover') { renderGameover(); return; }
  if (G.state === 'win') { renderWin(); return; }

  // playfield
  ctx.save();
  let shx = 0, shy = 0;
  if (G.shake > 0) {
    shx = (Math.random() - 0.5) * Math.min(6, G.shake);
    shy = (Math.random() - 0.5) * Math.min(6, G.shake);
  }
  ctx.translate(shx, HUD_H + shy);
  ctx.beginPath(); ctx.rect(0, 0, PF_W, PF_H); ctx.clip();

  if (G.state === 'scroll' && G.scroll) {
    const s = G.scroll;
    const prog = s.t / s.dur;
    let ox = 0, oy = 0;
    if (s.dir === 'e') ox = -PF_W * prog;
    if (s.dir === 'w') ox = PF_W * prog;
    if (s.dir === 's') oy = -PF_H * prog;
    if (s.dir === 'n') oy = PF_H * prog;
    ctx.drawImage(pfSnap, ox, oy);
    let nx = ox, ny = oy;
    if (s.dir === 'e') nx = ox + PF_W;
    if (s.dir === 'w') nx = ox - PF_W;
    if (s.dir === 's') ny = oy + PF_H;
    if (s.dir === 'n') ny = oy - PF_H;
    ctx.drawImage(pfSnap2, nx, ny);
  } else {
    renderPlayfield(ctx);
  }
  ctx.restore();

  // HUD
  renderHUD();

  // overlays
  if (G.state === 'dialog') renderDialogBox();
  if (G.state === 'itemget') renderItemGet();
  if (G.state === 'pause') renderPause();
  renderToast();

  // fade
  if (G.fade > 0) {
    ctx.fillStyle = 'rgba(4,5,10,' + G.fade + ')';
    ctx.fillRect(0, 0, 256, 224);
  }
}

// ============================================================

G.player=new Player();
let accumulator=0,queued=0;
const mapping=[[INPUT.UP,'ArrowUp'],[INPUT.DOWN,'ArrowDown'],[INPUT.LEFT,'ArrowLeft'],[INPUT.RIGHT,'ArrowRight'],[INPUT.A,'KeyZ'],[INPUT.B,'KeyX'],[INPUT.START,'Enter']];
return {
 canvas,
 ownPause:true,
 step(dt,mask,pressed){
  queued|=pressed;accumulator+=Math.max(0,Math.min(dt,.12));
  let count=0;
  while(accumulator>=1/60&&count++<8){
   Input.keys={};Input.pressed={};
   for(const [bit,code] of mapping){Input.keys[code]=!!(mask&bit);if(queued&bit)Input.pressed[code]=true;}
   queued=0;update();Input.flush();accumulator-=1/60;
  }
  render();
 },
 get status(){return G.state==='win'?'win':null},
 inspect(){return {state:G.state,map:G.map,sx:G.sx,sy:G.sy,player:G.player&&[G.player.x,G.player.y],hp:G.hp,gems:G.gems,roomTiles:G.roomTiles.length}},
 release(){Input.keys={};Input.pressed={};queued=0;},
 dispose(){this.release();}
};
}
