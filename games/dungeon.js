// Clearcore handheld port of Dungeon Engine. Upstream MIT release: https://github.com/sumankayal247/Dungeon-engine
// Pinned revision 05471756cc3e27b2f1bdb0d04863b78f06ca1dfe. Original copyright and licence: see ../licenses/.
// Adapted to isolated game cartridge lifecycle and console inputs; no upstream music.

import { makeCanvas, INPUT } from './support.js';
export function createDungeon(){
const WORLD = 4000;                    // huge world — the camera follows the player across it
const VIEWPORT = 700;                 // world units visible across the canvas (canvas is 1000px square)
const WALL_THICK = 14;                 // visual + collision thickness of wall segments
const HEAL_RATE = 22;                  // HP per second regenerated while inside the start safe zone
const SAFE_RADIUS = 200;              // radius of the healing safe zone around the player's start
const cv = makeCanvas(1000,1000);
const ctx = cv.getContext('2d');

/* ---------- Catalogs: the FIXED vocabulary the engine recognises ---------- */
const WEAPONS = {
  pistol:  {name:'PISTOL',  dmg:18, rate:.30, speed:620, pellets:1, spread:0,    ammo:Infinity, color:'#cfe9ff', r:4},
  smg:     {name:'SMG',     dmg:10, rate:.08, speed:720, pellets:1, spread:.10,  ammo:140,      color:'#9affc4', r:3},
  shotgun: {name:'SHOTGUN', dmg:9,  rate:.70, speed:560, pellets:8, spread:.34,  ammo:28,       color:'#ffd24a', r:4},
  sniper:  {name:'SNIPER',  dmg:75, rate:1.1, speed:1150,pellets:1, spread:0,    ammo:10, pierce:true, color:'#ff5a7a', r:5},
};
// sight = how close (with line of sight) the player must get before the enemy reacts
const ENEMY_DEFS = {
  grunt:  {hp:40,  speed:90,  behavior:'chase', dmg:10, ranged:false, sight:420, color:'#ff5a7a', r:15},
  runner: {hp:20,  speed:165, behavior:'chase', dmg:8,  ranged:false, sight:560, color:'#ff8a5a', r:12},
  brute:  {hp:120, speed:55,  behavior:'chase', dmg:26, ranged:false, sight:360, color:'#c45aff', r:22},
  sentry: {hp:30,  speed:0,   behavior:'static',dmg:9,  ranged:true,  sight:560, color:'#ffce5a', r:15},
  turret: {hp:60,  speed:0,   behavior:'static',dmg:14, ranged:true,  sight:640, color:'#ff5a7a', r:18},
  mage:   {hp:35,  speed:70,  behavior:'patrol',dmg:12, ranged:true,  sight:520, color:'#5affd2', r:15},
  // ---- special-behaviour enemies (flagged by `kind`) ----
  bomber:  {hp:24, speed:135, behavior:'chase', dmg:12, ranged:false, sight:520, color:'#ff8a3a', r:14, kind:'bomber'},   // rushes in, then explodes
  splitter:{hp:80, speed:70,  behavior:'chase', dmg:12, ranged:false, sight:460, color:'#7bd86a', r:20, kind:'splitter'}, // bursts into 5 babies on death
  dasher:  {hp:34, speed:60,  behavior:'chase', dmg:16, ranged:false, sight:660, color:'#a9ecff', r:14, kind:'dasher'},   // lunges at random intervals
  boss:    {hp:600,speed:42,  behavior:'chase', dmg:18, ranged:true,  sight:780, color:'#c45aff', r:34, kind:'boss'},     // spray-fires; place near the exit
};
const POWERUPS = {
  health: {color:'#54e08a', sym:'+',  defVal:30},
  shield: {color:'#5ad1ff', sym:'◇',  defVal:50},
  speed:  {color:'#ffd24a', sym:'»',  defVal:6},   // value = seconds of boost
  damage: {color:'#ff5a7a', sym:'★',  defVal:8},   // value = seconds of boost
  ammo:   {color:'#9affc4', sym:'▣',  defVal:1},   // refills current weapon
};

/* ---------- PIXEL SPRITES (pure code — 16×16 grids, no image files) ----------
   Each grid is drawn facing UP (north); the renderer rotates it to face the
   entity's aim/heading. '.' = transparent; other chars index PAL below.        */
const PAL = {
  K:'#1a1e30',                                  // outline / shadow
  B:'#3aa0d8', b:'#1f5f86', C:'#a9ecff', G:'#9aa3b2', g:'#2b2f3a', // player
  R:'#ff5a7a', r:'#b23a55',                      // grunt
  O:'#ff8a5a', o:'#bf5a30',                      // runner
  P:'#c45aff', p:'#7d2fb8',                      // brute
  W:'#eef3ff', Y:'#ffce5a',                      // sentry eye
  M:'#9aa3b2', m:'#4a4f5e', T:'#ff5a7a',         // turret
  A:'#5affd2', a:'#2fae8a',                       // mage
  N:'#33384a', F:'#ff8a3a',                       // bomber (dark body, fuse)
  J:'#7bd86a', j:'#4e9e44',                       // splitter
  E:'#fff3b0', X:'#1a0e14',                       // eyes / pupils (shared)
};
const SPR_DATA = {
  player: [
    "................",".......GG.......",".......GG.......","......KGGK......",
    "......KBBK......",".....KBCCBK.....",".....KBBBBK.....","....KBBBBBBK....",
    "....KBbBBbBK....","....KBBBBBBK....",".....KBbbBK.....",".....KBBBBK.....",
    ".....KbBBbK.....","......KbbK......","......KGGK......","......KKKK......",
  ],
  grunt: [
    "......KKKK......","....KRRRRRRK....","...KRRRRRRRRK...","..KRRRRRRRRRRK..",
    "..KREERRRREERK..",".KRRRXRRRRXRRRK.",".KRRRRRRRRRRRRK.",".KRRRRRRRRRRRRK.",
    ".KRRRRrrrrRRRRK.",".KRRRRRRRRRRRRK.","..KRRRRRRRRRRK..","..KRRRRRRRRRRK..",
    "...KRRRRRRRRK...","....KRRRRRRK....","......KKKK......","................",
  ],
  runner: [
    ".......KK.......","......KOOK......","......KOOK......",".....KOOOOK.....",
    ".....KOEEOK.....",".....KOXXOK.....","....KOOOOOOK....","....KOOOOOOK....",
    "....KOooooOK....","...KOOOOOOOOK...","...KOOOOOOOOK...","...KOoOOOOoOK...",
    "..KOOK....KOOK..","..KOK......KOK..","..KK........KK..","................",
  ],
  brute: [
    "...K........K...","...KK......KK...","..KPPK....KPPK..","..KPPKKKKKKPPK..",
    ".KPPPPPPPPPPPPK.",".KPPPPPPPPPPPPK.",".KPPEEPPPPEEPPK.",".KPPXXPPPPXXPPK.",
    ".KPPPPPPPPPPPPK.",".KPKKKKKKKKKKPK.",".KPPPPPPPPPPPPK.","..KPPPPPPPPPPK..",
    "..KPPPPPPPPPPK..","...KPPKKKKPPK...","...KKK..KKK.....","................",
  ],
  sentry: [
    "......KKKK......","....KKWWWWKK....","...KWWWWWWWWK...","..KWWWWWWWWWWK..",
    "..KWWWYYYYWWWK..",".KWWWYYYYYYWWWK.",".KWWWYYXXYYWWWK.",".KWWWYYXXYYWWWK.",
    ".KWWWYYYYYYWWWK.",".KWWWWYYYYWWWWK.","..KWWWWWWWWWWK..","..KWWWWWWWWWWK..",
    "...KWWWWWWWWK...","....KKWWWWKK....","......KKKK......","................",
  ],
  turret: [
    ".......KK.......","......KMMK......","......KMMK......","......KMMK......",
    "....KKMMMMKK....","...KMMMMMMMMK...","..KMMMTTTTMMMK..","..KMMTXXXXTMMK..",
    "..KMMTTXXTTMMK..","..KMMMTTTTMMMK..","...KMMMMMMMMK...","..KMmMMMMMMmMK..",
    ".KMMMMMMMMMMMMK.",".KMmmMMMMMMmmMK.",".KKKKKKKKKKKKKK.","................",
  ],
  mage: [
    ".......KK.......","......KAAK......",".....KAAAAK.....",".....KAAAAK.....",
    "....KAAAAAAK....","...KAAXXXXAAK...","...KAXEEEEXAK...","...KAXEEEEXAK...",
    "...KAAXXXXAAK...","..KAAAAAAAAAAK..","..KAAAAAAAAAAK..",".KAAAAAAAAAAAAK.",
    ".KAAAaaaaaaAAAK.",".KAAAAAAAAAAAAK.","..KKKKKKKKKKKK..","................",
  ],
  bomber: [
    "................",".......FF.......",".......NF.......","......KKKK......",
    "....KKNNNNKK....","...KNNNNNNNNK...","..KNNEENNEENNK..","..KNNXXNNXXNNK..",
    "..KNNNNNNNNNNK..",".KNNNNNNNNNNNNK.",".KNNNNMMMMNNNNK.",".KNNNNNNNNNNNNK.",
    "..KNNNNNNNNNNK..","...KNNNNNNNNK...","....KKKKKKKK....","................",
  ],
  splitter: [
    "................","....J..J..J.....","...KKKKKKKKK....","..KJJJJJJJJJJK..",
    ".KJJJJJJJJJJJJK.",".KJEJJJEJJJEJJK.",".KJXJJJXJJJXJJK.",".KJJJJJJJJJJJJK.",
    ".KJJJjjjjjjJJJK.",".KJJJJJJJJJJJJK.","..KJJJJJJJJJJK..","..KJJJJJJJJJJK..",
    "...KJJJJJJJJK...","....KJJJJJJK....","......KKKK......","................",
  ],
  dasher: [
    ".......KK.......","......KBBK......","......KBBK......",".....KBCCBK.....",
    ".....KBCCBK.....","....KBBBBBBK....","....KBBBBBBK....","...KBBBBBBBBK...",
    "...KBBBBBBBBK...","..KBBBBBBBBBBK..","..KBBKBBBBKBBK..",".KBBK.KBBK.KBBK.",
    ".KBK...KK...KBK.",".KK.........KK..","................","................",
  ],
  boss: [
    "..K..........K..","..KK........KK..",".KPPK......KPPK.",".KPPPKKKKKKPPPK.",
    "KPPPPPPPPPPPPPPK","KPPPPPPPPPPPPPPK","KPTTPPPPPPPPTTPK","KPTXTPPPPPPTXTPK",
    "KPTTPPPPPPPPTTPK","KPPPPPPPPPPPPPPK","KPPPKKKKKKKKPPPK","KPPKWKWKWKWKKPPK",
    "KPPPKKKKKKKKPPPK",".KPPPPPPPPPPPPK.","..KPPPPPPPPPPK..","...KKKKKKKKKK...",
  ],
};
// Bake each grid into an offscreen canvas (texture + a white silhouette for hit-flash).
function buildSprite(rows){
  const n=16, mk=()=>{ const c=document.createElement('canvas'); c.width=c.height=n; return c; };
  const tex=mk(), white=mk(), tx=tex.getContext('2d'), wx=white.getContext('2d');
  for(let r=0;r<rows.length;r++) for(let col=0;col<rows[r].length;col++){
    const ch=rows[r][col]; if(ch==='.') continue;
    tx.fillStyle=PAL[ch]||'#ff00ff'; tx.fillRect(col,r,1,1);
    wx.fillStyle='#ffffff'; wx.fillRect(col,r,1,1);
  }
  return {tex, white};
}
const SPRITES={}; for(const k in SPR_DATA) SPRITES[k]=buildSprite(SPR_DATA[k]);
// Draw a sprite centred at (x,y), rotated so its "up" points along ang, scaled to size.
function drawSprite(s, x, y, ang, size, flash){
  ctx.save(); ctx.translate(x,y); ctx.rotate(ang+Math.PI/2);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(s.tex, -size/2, -size/2, size, size);
  if(flash>0){ ctx.globalAlpha=Math.min(0.85,flash*4);
    ctx.drawImage(s.white, -size/2, -size/2, size, size); ctx.globalAlpha=1; }
  ctx.restore();
}

/* ---------- A built-in sample level (also the default on load) ---------- */
const SAMPLE = {
  name: "Sample Dungeon",
  world: 4000,
  player: { start:[260,260], hp:100, speed:300, radius:18 },
  goal:   { pos:[3650,3650], radius:46 },
  walls: [
    // ---- arena border ----
    [[0,0],[4000,0]],[[4000,0],[4000,4000]],[[4000,4000],[0,4000]],[[0,4000],[0,0]],
    // ---- safe start room (top-left): 3 walls + one opening on the right (gap y 320-480) ----
    [[80,80],[560,80]],
    [[80,80],[80,560]],
    [[80,560],[560,560]],
    [[560,80],[560,320]],
    [[560,480],[560,560]],
    // ---- vertical street x=1300 (doors at y 550-800 and y 3100-3350) ----
    [[1300,0],[1300,550]],
    [[1300,800],[1300,3100]],
    [[1300,3350],[1300,4000]],
    // ---- vertical street x=2700 (doors at y 1900-2150 and y 3300-3550) ----
    [[2700,0],[2700,1900]],
    [[2700,2150],[2700,3300]],
    [[2700,3550],[2700,4000]],
    // ---- horizontal street y=1300 (doors at x 400-650 and x 3000-3250) ----
    [[0,1300],[400,1300]],
    [[650,1300],[3000,1300]],
    [[3250,1300],[4000,1300]],
    // ---- horizontal street y=2700 (doors at x 950-1200 and x 2900-3150) ----
    [[0,2700],[950,2700]],
    [[1200,2700],[2900,2700]],
    [[3150,2700],[4000,2700]]
  ],
  weapons: { starting:"pistol", pickups:[
    {type:"shotgun",pos:[1750,420]},   // col1 row0
    {type:"smg",    pos:[620,3500]},   // col0 row2
    {type:"sniper", pos:[3700,420]}    // far top-right — detour rewards you before the boss
  ]},
  powerups: [
    {type:"health",pos:[270,470],value:40},  // in the safe room
    {type:"ammo",  pos:[1750,1000]},
    {type:"shield",pos:[620,2200]},
    {type:"speed", pos:[820,3500]},
    {type:"health",pos:[2000,3500],value:45},
    {type:"damage",pos:[3500,2000]},
    {type:"shield",pos:[3700,820]},
    {type:"health",pos:[2000,2000],value:45}
  ],
  enemies: [
    // --- lighter enemies spread across the map (explore to clear / grab loot) ---
    {type:"grunt",   pos:[820,820]},
    {type:"runner",  pos:[1750,620]},
    {type:"bomber",  pos:[1000,360]},                       // surprise exploder
    {type:"grunt",   pos:[620,2000]},
    {type:"turret",  pos:[2000,2000]},
    {type:"splitter",pos:[1100,1500]},                      // bursts into babies
    {type:"runner",  pos:[820,3200]},
    {type:"mage",    pos:[2000,3400], behavior:"patrol", path:[[2000,3400],[1500,3400],[1500,3800],[2000,3800]]},
    {type:"dasher",  pos:[3500,820]},                       // lunges from the side room
    {type:"runner",  pos:[3600,2000]},
    // --- PORTAL GUARDIANS: dense + powerful, blocking the bottom-right exit ---
    {type:"brute",   pos:[3030,2860]},                      // guards the north door
    {type:"dasher",  pos:[2860,3430]},                      // guards the west door
    {type:"turret",  pos:[3000,3000]},
    {type:"bomber",  pos:[3850,3000]},
    {type:"sentry",  pos:[3650,3250]},
    {type:"splitter",pos:[3350,3650]},
    {type:"boss",    pos:[3700,3820]}                       // THE WARDEN — spray-firing boss by the portal
  ]
};

/* ============================ VALIDATION ============================ */
function num(v, d){ return (typeof v === 'number' && isFinite(v)) ? v : d; }
function clamp(v, lo, hi){ return v < lo ? lo : v > hi ? hi : v; }
function pt(p, d){                                   // sanitise an [x,y] pair
  if(!Array.isArray(p)) return d.slice();
  return [ clamp(num(p[0], d[0]), 0, WORLD), clamp(num(p[1], d[1]), 0, WORLD) ];
}

// Turn arbitrary parsed JSON into a guaranteed-safe level. Never throws on
// content; collects warnings for unknown types but keeps going.
function clampLevel(raw){
  const warn = [];
  if(typeof raw !== 'object' || raw === null) throw new Error('Top level must be a JSON object { ... }');
  const L = {};
  L.name = (typeof raw.name === 'string') ? raw.name.slice(0,60) : 'Untitled Dungeon';

  const p = raw.player || {};
  L.player = {
    start: pt(p.start, [100,100]),
    hp:    clamp(num(p.hp, 100), 1, 9999),
    speed: clamp(num(p.speed, 230), 40, 600),
    radius:clamp(num(p.radius, 14), 6, 40),
  };
  const g = raw.goal || {};
  L.goal = { pos: pt(g.pos, [WORLD-100,WORLD-100]), radius: clamp(num(g.radius,32),12,120) };

  // walls: array of [[x1,y1],[x2,y2]]
  L.walls = [];
  if(Array.isArray(raw.walls)){
    raw.walls.forEach(seg=>{
      if(Array.isArray(seg) && seg.length>=2){
        L.walls.push([ pt(seg[0],[0,0]), pt(seg[1],[0,0]) ]);
      }
    });
  }

  // weapons
  const w = raw.weapons || {};
  L.startingWeapon = WEAPONS[w.starting] ? w.starting : 'pistol';
  if(w.starting && !WEAPONS[w.starting]) warn.push('unknown starting weapon "'+w.starting+'" → pistol');
  L.weaponPickups = [];
  if(Array.isArray(w.pickups)){
    w.pickups.forEach(it=>{
      if(it && WEAPONS[it.type]) L.weaponPickups.push({ type:it.type, pos:pt(it.pos,[500,500]) });
      else if(it) warn.push('unknown weapon pickup "'+(it.type)+'" skipped');
    });
  }

  // powerups
  L.powerups = [];
  if(Array.isArray(raw.powerups)){
    raw.powerups.forEach(it=>{
      if(it && POWERUPS[it.type]){
        L.powerups.push({ type:it.type, pos:pt(it.pos,[500,500]),
          value: clamp(num(it.value, POWERUPS[it.type].defVal), 1, 999) });
      } else if(it) warn.push('unknown powerup "'+(it.type)+'" skipped');
    });
  }

  // enemies
  L.enemies = [];
  if(Array.isArray(raw.enemies)){
    raw.enemies.forEach(it=>{
      if(!it) return;
      const def = ENEMY_DEFS[it.type];
      if(!def){ warn.push('unknown enemy "'+(it.type)+'" skipped'); return; }
      const beh = ['chase','patrol','static'].includes(it.behavior) ? it.behavior : def.behavior;
      let path = null;
      if(Array.isArray(it.path) && it.path.length>0) path = it.path.map(q=>pt(q,[500,500]));
      L.enemies.push({
        type:it.type, def,
        pos: pt(it.pos,[500,500]),
        hp:  clamp(num(it.hp, def.hp), 1, 99999),
        speed: clamp(num(it.speed, def.speed), 0, 400),
        behavior: beh,
        ranged: (typeof it.ranged === 'boolean') ? it.ranged : def.ranged,
        sight: clamp(num(it.sight, def.sight), 80, 1400),
        dmg: clamp(num(it.damage, def.dmg), 1, 999),
        path,
      });
    });
  }

  if(!isReachable(L)) warn.push('the GOAL looks walled off from the start — add an opening (a gap in a wall) so the player can reach it.');
  return { level:L, warn };
}

// Coarse flood-fill: rasterise walls onto a grid and BFS from start to goal.
// Advisory only (never blocks play) — catches dungeons with no opening into a room.
function isReachable(L){
  const CELL=40, N=Math.ceil(WORLD/CELL);
  const blocked=new Uint8Array(N*N);
  for(let gy=0;gy<N;gy++) for(let gx=0;gx<N;gx++){
    const cx=gx*CELL+CELL/2, cy=gy*CELL+CELL/2;
    for(const s of L.walls){
      if(distToSeg(cx,cy, s[0][0],s[0][1], s[1][0],s[1][1]) < WALL_THICK/2+6){ blocked[gy*N+gx]=1; break; }
    }
  }
  const idx=(x,y)=>Math.floor(y/CELL)*N+Math.floor(x/CELL);
  const start=idx(L.player.start[0],L.player.start[1]);
  const goal=idx(L.goal.pos[0],L.goal.pos[1]);
  if(blocked[start]||blocked[goal]) return true;   // start/goal on a wall — don't false-alarm
  const seen=new Uint8Array(N*N), q=[start]; seen[start]=1;
  const D=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  while(q.length){
    const c=q.pop(); if(c===goal) return true;
    const gx=c%N, gy=(c-gx)/N;
    for(const [dx,dy] of D){
      const nx=gx+dx, ny=gy+dy; if(nx<0||ny<0||nx>=N||ny>=N) continue;
      const ni=ny*N+nx; if(seen[ni]||blocked[ni]) continue; seen[ni]=1; q.push(ni);
    }
  }
  return false;
}

/* ============================ GAME STATE ============================ */
let G = null;          // active game object
let raf = null;
let lastT = 0;
let fps = 0;
let mode = 'play';                 // 'play' | 'edit'
const keys = {};
const settings = { minimap:true, grid:true, floats:true, fps:false, god:false, sound:false, shake:true };
const moveVec = { x:0, y:0, active:false };   // left touch stick → movement
const aimVec  = { x:0, y:0, active:false };   // right touch stick → aim + fire

const SFX = new Proxy({}, {get(){return ()=>{}}}); function blip(){}
function setText(){} function showTitleCard(){} function hideOverlay(){} function toast(){}
function win(){G.state='win'} function lose(){G.state='lose'}
// floating, fading, colored pickup label above the player
function floatText(txt, color){
  if(!G) return;
  G.floats.push({ txt, color, x:G.player.x, y:G.player.y - G.player.r - 16, life:1.2, max:1.2 });
}
const PU_LABEL = { health:'Health +', shield:'Shield +', speed:'Speed +', damage:'Damage +', ammo:'Ammo +' };

function newGame(L){
  const sw = L.startingWeapon;
  const owned = sw==='pistol' ? ['pistol'] : ['pistol', sw];
  const ammoBy = { pistol: Infinity };
  if(sw!=='pistol') ammoBy[sw] = WEAPONS[sw].ammo;
  G = {
    L,
    state:'play',                 // play | win | lose | pause
    player:{ x:L.player.start[0], y:L.player.start[1], r:L.player.radius,
             hp:L.player.hp, maxhp:L.player.hp, shield:0,
             speed:L.player.speed, baseSpeed:L.player.speed,
             weapon:sw, owned, ammoBy, cd:0,
             dmgBoost:0, spdBoost:0, hitFlash:0,
             aim:0, aiming:false },
    bullets:[],
    enemies:L.enemies.map((e,i)=>({
      x:e.pos[0], y:e.pos[1], r:e.def.r, hp:e.hp, maxhp:e.hp, speed:e.speed,
      behavior:e.behavior, ranged:e.ranged, dmg:e.dmg, sight:e.sight, def:e.def, type:e.type,
      path:e.path, wp:0, cd:(i*0.37)%1.3, aggro:false, lastSeen:[e.pos[0],e.pos[1]],
      face:Math.PI/2, touchCd:0, hitFlash:0, dead:false,
      kind:e.def.kind||null, dashCd:1.2+Math.random()*2, dashing:0, windup:0, dashDir:0
    })),
    powerups:L.powerups.map(p=>({ ...p, taken:false })),
    weaponPickups:L.weaponPickups.map(p=>({ ...p, taken:false })),
    particles:[],
    floats:[],
    spawns:[],          // enemies queued to add after the update loop (splitter babies)
    shake:0,
    time:0,
    cam:{ x:clamp(L.player.start[0]-VIEWPORT/2,0,WORLD-VIEWPORT),
          y:clamp(L.player.start[1]-VIEWPORT/2,0,WORLD-VIEWPORT) },
    safe:{ x:L.player.start[0], y:L.player.start[1], r:SAFE_RADIUS },
  };
  setText('levelTitle', L.name);
  showTitleCard(L.name);          // cinematic intro
  hideOverlay();
}

/* ============================ GEOMETRY ============================ */
function distToSeg(px,py, ax,ay, bx,by){
  const dx=bx-ax, dy=by-ay;
  const len2 = dx*dx+dy*dy;
  let t = len2 ? ((px-ax)*dx+(py-ay)*dy)/len2 : 0;
  t = clamp(t,0,1);
  const cx=ax+t*dx, cy=ay+t*dy;
  return Math.hypot(px-cx, py-cy);
}
function circleHitsWalls(x,y,r){
  const lim = r + WALL_THICK/2;
  for(const s of G.L.walls){
    if(distToSeg(x,y, s[0][0],s[0][1], s[1][0],s[1][1]) < lim) return true;
  }
  return false;
}
function segIntersect(a,b,c,d){      // do segments ab & cd cross? (for line-of-sight)
  const ccw=(p,q,r)=>(r[1]-p[1])*(q[0]-p[0]) - (q[1]-p[1])*(r[0]-p[0]);
  return (ccw(a,c,d) * ccw(b,c,d) < 0) && (ccw(a,b,c) * ccw(a,b,d) < 0);
}
function lineOfSight(ax,ay,bx,by){
  const A=[ax,ay], B=[bx,by];
  for(const s of G.L.walls){ if(segIntersect(A,B,s[0],s[1])) return false; }
  return true;
}
// move with wall sliding (axis-separated)
function moveEntity(e, dx, dy){
  if(dx){ const nx=clamp(e.x+dx,0,WORLD); if(!circleHitsWalls(nx,e.y,e.r)) e.x=nx; }
  if(dy){ const ny=clamp(e.y+dy,0,WORLD); if(!circleHitsWalls(e.x,ny,e.r)) e.y=ny; }
}
function chaseToward(e, tx, ty, dt){
  const a=Math.atan2(ty-e.y, tx-e.x);
  moveEntity(e, Math.cos(a)*e.speed*dt, Math.sin(a)*e.speed*dt);
}

/* ============================ UPDATE ============================ */
function update(dt){
  if(G.state!=='play') return;
  G.time += dt;
  const P = G.player;

  // ---- movement: WASD (8-way; press two for diagonals) ----
  let mx=0,my=0;
  if(keys['w']) my-=1;
  if(keys['s']) my+=1;
  if(keys['a']) mx-=1;
  if(keys['d']) mx+=1;
  if(mx||my){ const m=Math.hypot(mx,my); mx/=m; my/=m; }
  if(moveVec.active){ mx=moveVec.x; my=moveVec.y; }   // touch stick (analog) overrides keys
  const spd = P.speed * (P.spdBoost>0 ? 1.7 : 1);
  moveEntity(P, mx*spd*dt, my*spd*dt);

  // boost timers
  if(P.spdBoost>0) P.spdBoost-=dt;
  if(P.dmgBoost>0) P.dmgBoost-=dt;
  if(P.hitFlash>0) P.hitFlash-=dt;

  // Handheld single D-pad: movement sets facing; hold A to shoot at nearby line-of-sight enemies or along facing.
  P.cd -= dt;
  if(mx||my)P.aim=Math.atan2(my,mx);
  P.aiming=!!keys[' '];
  if(P.aiming){
    let best=null,bestD=500;
    for(const e of G.enemies){if(e.dead)continue;const n=Math.hypot(P.x-e.x,P.y-e.y);if(n<bestD&&lineOfSight(P.x,P.y,e.x,e.y)){best=e;bestD=n}}
    if(best)P.aim=Math.atan2(best.y-P.y,best.x-P.x);
    if(P.cd<=0)fire();
  }

  // ---- pickups ----
  for(const w of G.weaponPickups){
    if(!w.taken && Math.hypot(P.x-w.pos[0],P.y-w.pos[1]) < P.r+16){
      w.taken=true; burst(w.pos[0],w.pos[1],'#ffd24a');
      const isNew = !P.owned.includes(w.type);
      if(isNew) P.owned.push(w.type);
      P.ammoBy[w.type] = WEAPONS[w.type].ammo;   // (re)fill that weapon
      P.weapon = w.type;                          // switch to it
      floatText(WEAPONS[w.type].name, WEAPONS[w.type].color); SFX.weapon();
      if(isNew && P.owned.length>=2) tabTip();    // first multi-weapon tip
    }
  }
  for(const p of G.powerups){
    if(p.taken || Math.hypot(P.x-p.pos[0],P.y-p.pos[1]) >= P.r+16) continue;
    p.taken=true; burst(p.pos[0],p.pos[1],POWERUPS[p.type].color);
    floatText(PU_LABEL[p.type], POWERUPS[p.type].color); SFX.pickup();
    if(p.type==='health') P.hp=Math.min(P.maxhp,P.hp+p.value);
    else if(p.type==='shield') P.shield=Math.min(150,P.shield+p.value);
    else if(p.type==='speed') P.spdBoost=p.value;
    else if(p.type==='damage') P.dmgBoost=p.value;
    else if(p.type==='ammo' && P.ammoBy[P.weapon]!==Infinity) P.ammoBy[P.weapon]=WEAPONS[P.weapon].ammo;
  }

  // ---- enemies (proximity-driven: idle until they spot the player) ----
  for(const e of G.enemies){
    if(e.dead) continue;
    if(e.hitFlash>0) e.hitFlash-=dt;
    if(e.touchCd>0) e.touchCd-=dt;
    const toP = Math.hypot(P.x-e.x, P.y-e.y);

    // detection: must be within sight range AND have line of sight
    const canSee = toP < e.sight && lineOfSight(e.x,e.y,P.x,P.y);
    if(canSee){ e.aggro=true; e.lastSeen[0]=P.x; e.lastSeen[1]=P.y; }

    // BOMBER: detonate the instant it reaches the player
    if(e.kind==='bomber' && toP < e.r+P.r+18){ detonate(e); continue; }

    if(e.kind==='dasher'){
      // creep slowly, then LUNGE at the player at random intervals
      if(e.dashing>0){ e.dashing-=dt; moveEntity(e, Math.cos(e.dashDir)*560*dt, Math.sin(e.dashDir)*560*dt); }
      else if(e.windup>0){ e.windup-=dt; e.hitFlash=0.08; if(e.windup<=0) e.dashing=0.32; }   // wind-up flash
      else if(e.aggro){
        e.dashCd-=dt;
        if(canSee && e.dashCd<=0){ e.windup=0.28; e.dashDir=Math.atan2(P.y-e.y,P.x-e.x); e.dashCd=1.4+Math.random()*1.8; }
        else chaseToward(e, e.lastSeen[0], e.lastSeen[1], dt);   // e.speed is low → slow creep
      }
    } else if(e.aggro && e.speed>0){
      // chase the last place the player was seen; give up once we get there blind
      const dl=Math.hypot(e.lastSeen[0]-e.x, e.lastSeen[1]-e.y);
      if(dl>6) chaseToward(e, e.lastSeen[0], e.lastSeen[1], dt);
      else if(!canSee) e.aggro=false;
    } else if(e.behavior==='patrol' && e.path && e.speed>0){
      // unaware patroller walks its route
      const tgt=e.path[e.wp];
      if(Math.hypot(tgt[0]-e.x, tgt[1]-e.y) < 8) e.wp=(e.wp+1)%e.path.length;
      else chaseToward(e, tgt[0], tgt[1], dt);
    }
    // chase-type enemies that are unaware simply hold position (proximity behaviour)

    // ranged attack only when it actually sees the player
    if(e.ranged){
      e.cd-=dt;
      if(e.cd<=0 && canSee){
        const a0=Math.atan2(P.y-e.y,P.x-e.x);
        if(e.kind==='boss'){               // BOSS: spray a fan of bullets
          e.cd=1.9;
          for(let kk=-4;kk<=4;kk++){ const a=a0+kk*0.16;
            G.bullets.push({x:e.x,y:e.y,vx:Math.cos(a)*340,vy:Math.sin(a)*340,dmg:e.dmg,team:'enemy',r:7,life:3.6,color:e.def.color}); }
          SFX.shoot('smg');
        } else {
          e.cd=1.3;
          G.bullets.push({x:e.x,y:e.y,vx:Math.cos(a0)*360,vy:Math.sin(a0)*360,dmg:e.dmg,team:'enemy',r:6,life:3,color:e.def.color});
        }
      }
    }
    // contact damage
    if(toP < e.r+P.r && e.touchCd<=0){ e.touchCd=0.6; hurtPlayer(e.dmg); }

    // facing (for sprite rotation): look at the player if seen, else toward goal of movement
    if(canSee) e.face = Math.atan2(P.y-e.y, P.x-e.x);
    else if(e.aggro) e.face = Math.atan2(e.lastSeen[1]-e.y, e.lastSeen[0]-e.x);
    else if(e.behavior==='patrol' && e.path) e.face = Math.atan2(e.path[e.wp][1]-e.y, e.path[e.wp][0]-e.x);
  }

  // ---- safe zone: regenerate HP while standing in the start room ----
  if(Math.hypot(P.x-G.safe.x, P.y-G.safe.y) < G.safe.r){
    P.hp = Math.min(P.maxhp, P.hp + HEAL_RATE*dt);
  }

  // ---- bullets ----
  for(const b of G.bullets){
    b.x += b.vx*dt; b.y += b.vy*dt; b.life-=dt;
    if(b.life<=0 || b.x<0||b.y<0||b.x>WORLD||b.y>WORLD){ b.dead=true; continue; }
    // walls
    for(const s of G.L.walls){
      if(distToSeg(b.x,b.y, s[0][0],s[0][1], s[1][0],s[1][1]) < WALL_THICK/2+b.r){
        b.dead=true; burst(b.x,b.y,'#666'); break;
      }
    }
    if(b.dead) continue;
    if(b.team==='player'){
      for(const e of G.enemies){
        if(e.dead) continue;
        if(Math.hypot(b.x-e.x,b.y-e.y) < e.r+b.r){
          e.hp-=b.dmg; e.hitFlash=0.1; burst(b.x,b.y,e.def.color); SFX.hit();
          if(!b.pierce) b.dead=true;
          if(e.hp<=0){
            if(e.kind==='bomber'){ detonate(e); }            // shooting a bomber still sets off its blast
            else {
              e.dead=true; const big=e.r>18;
              explode(e.x,e.y,e.def.color, big?28:16, 260); addShake(big?10:5); SFX.death();
              if(e.kind==='splitter') spawnBabies(e);          // burst into 5 babies
              if(e.kind==='boss'){ addShake(24); toast('⚔ Boss defeated!','ok',3000); }
            }
          }
          if(!b.pierce) break;
        }
      }
    } else { // enemy bullet
      if(Math.hypot(b.x-P.x,b.y-P.y) < P.r+b.r){ b.dead=true; hurtPlayer(b.dmg); }
    }
  }
  G.bullets = G.bullets.filter(b=>!b.dead);

  // ---- add any queued spawns (splitter babies) ----
  if(G.spawns.length){ G.enemies.push(...G.spawns); G.spawns.length=0; }

  // ---- particles ----
  for(const pp of G.particles){ pp.x+=pp.vx*dt; pp.y+=pp.vy*dt; pp.life-=dt; }
  G.particles = G.particles.filter(p=>p.life>0);

  // ---- floating pickup text (drifts up, fades) ----
  for(const f of G.floats){ f.y -= 26*dt; f.life -= dt; }
  G.floats = G.floats.filter(f=>f.life>0);

  // ---- camera follows the player, smoothed, clamped to world bounds ----
  const ctx_=clamp(P.x-VIEWPORT/2,0,WORLD-VIEWPORT), cty=clamp(P.y-VIEWPORT/2,0,WORLD-VIEWPORT);
  const k=Math.min(1,dt*8);
  G.cam.x += (ctx_-G.cam.x)*k; G.cam.y += (cty-G.cam.y)*k;
  if(G.shake>0){ G.shake*=0.86; if(G.shake<0.25) G.shake=0; }   // screen-shake decay

  // ---- win / lose ----
  if(Math.hypot(P.x-G.L.goal.pos[0], P.y-G.L.goal.pos[1]) < G.L.goal.radius+P.r) win();
  if(P.hp<=0) lose();
}

function fire(){
  const P=G.player, W=WEAPONS[P.weapon];
  if(P.ammoBy[P.weapon]<=0){                       // current weapon empty → drop it, fall back to pistol
    P.owned=P.owned.filter(w=>w==='pistol'||P.ammoBy[w]>0);
    P.weapon='pistol'; floatText('Pistol', WEAPONS.pistol.color); return;
  }
  P.cd = W.rate;
  if(P.ammoBy[P.weapon]!==Infinity) P.ammoBy[P.weapon]--;
  const base = P.aim;
  const dmg = W.dmg * (P.dmgBoost>0 ? 2 : 1);
  const mx=P.x+Math.cos(base)*(P.r+8), my=P.y+Math.sin(base)*(P.r+8);
  for(let i=0;i<W.pellets;i++){
    const a = base + (Math.random()-0.5)*W.spread;
    G.bullets.push({ x:P.x+Math.cos(base)*(P.r+6), y:P.y+Math.sin(base)*(P.r+6),
      vx:Math.cos(a)*W.speed, vy:Math.sin(a)*W.speed,
      dmg, team:'player', r:W.r, life:2, pierce:!!W.pierce, color:W.color });
  }
  // muzzle flash sparks + recoil shake + sound
  for(let i=0;i<3;i++){ const a=base+(Math.random()-0.5)*0.6, s=120+Math.random()*180;
    G.particles.push({x:mx,y:my,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.08+Math.random()*.06,color:W.color,size:2+Math.random()*3}); }
  if(P.weapon==='sniper') addShake(4); else if(P.weapon==='shotgun') addShake(3);
  SFX.shoot(P.weapon);
}
function hurtPlayer(d){
  if(settings.god) return;
  const P=G.player; P.hitFlash=0.18;
  if(P.shield>0){ const a=Math.min(P.shield,d); P.shield-=a; d-=a; }
  P.hp-=d;
  addShake(6+Math.min(14,d*0.3)); SFX.hurt();
}
function burst(x,y,color){
  for(let i=0;i<7;i++){ const a=Math.random()*6.28, s=40+Math.random()*120;
    G.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.3+Math.random()*.3,color}); }
}
function explode(x,y,color,n,spd){
  for(let i=0;i<(n||16);i++){ const a=Math.random()*6.28, s=(spd||240)*(0.3+Math.random());
    G.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.35+Math.random()*.45,color,size:2+Math.random()*5}); }
}
function addShake(amt){ if(settings.shake) G.shake=Math.min(34, G.shake+amt); }
function cycleWeapon(){
  const P=G.player; if(!P||P.owned.length<2) return;
  const i=P.owned.indexOf(P.weapon), next=P.owned[(i+1)%P.owned.length];
  P.weapon=next; floatText(WEAPONS[next].name, WEAPONS[next].color); blip(700,0.05,'square',0.12,420);
}
function tabTip(){}
// bomber: AOE blast that hurts the player within radius (with falloff)
function detonate(e){
  if(e.dead) return; e.dead=true;
  explode(e.x,e.y,'#ff8a3a',32,400); addShake(15); SFX.death();
  const R=150, d=Math.hypot(G.player.x-e.x, G.player.y-e.y);
  if(d<R) hurtPlayer(Math.round(42*(1-d/R)));
}
// splitter: queue 5 small fast "babies" (added after the update loop)
function spawnBabies(e){
  for(let i=0;i<5;i++){
    const a=(i/5)*6.283+Math.random();
    G.spawns.push({ x:e.x+Math.cos(a)*e.r, y:e.y+Math.sin(a)*e.r, r:9, hp:10, maxhp:10, speed:150,
      behavior:'chase', ranged:false, dmg:6, sight:560, type:'splitter',
      def:{ ...ENEMY_DEFS.splitter, r:9 }, path:null, wp:0, cd:0, aggro:true,
      lastSeen:[G.player.x,G.player.y], face:a, touchCd:0, hitFlash:0, dead:false,
      kind:null, dashCd:0, dashing:0, windup:0, dashDir:0 });   // kind:null → babies don't split again
  }
}

/* ============================ RENDER ============================ */
function render(){
  ctx.fillStyle='#0c0e16';ctx.fillRect(0,0,cv.width,cv.height);            // clear in screen space
  ctx.save();
  const shx=G.shake?(Math.random()*2-1)*G.shake:0, shy=G.shake?(Math.random()*2-1)*G.shake:0;
  ctx.scale(1000/VIEWPORT,1000/VIEWPORT); ctx.translate(-Math.round(G.cam.x-shx), -Math.round(G.cam.y-shy));  // camera (+ screen shake)

  // grid (only the visible window, so a big world stays cheap to draw)
  if(settings.grid){
    const x0=Math.floor(G.cam.x/50)*50, y0=Math.floor(G.cam.y/50)*50;
    ctx.strokeStyle='#2b3345'; ctx.lineWidth=1;
    for(let x=x0;x<=G.cam.x+VIEWPORT;x+=50){ ctx.beginPath();ctx.moveTo(x,G.cam.y);ctx.lineTo(x,G.cam.y+VIEWPORT);ctx.stroke(); }
    for(let y=y0;y<=G.cam.y+VIEWPORT;y+=50){ ctx.beginPath();ctx.moveTo(G.cam.x,y);ctx.lineTo(G.cam.x+VIEWPORT,y);ctx.stroke(); }
  }

  // safe zone (healing) around the start
  const sz=G.safe, sp=1+0.05*Math.sin(G.time*2);
  ctx.save(); ctx.translate(sz.x,sz.y);
  const sg=ctx.createRadialGradient(0,0,sz.r*0.3,0,0,sz.r*sp);
  sg.addColorStop(0,'#54e08a22'); sg.addColorStop(.8,'#54e08a10'); sg.addColorStop(1,'#54e08a00');
  ctx.fillStyle=sg; ctx.beginPath(); ctx.arc(0,0,sz.r*sp,0,6.29); ctx.fill();
  ctx.setLineDash([10,12]); ctx.strokeStyle='#54e08a66'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.arc(0,0,sz.r,0,6.29); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle='#54e08a99'; ctx.font='bold 22px monospace'; ctx.textAlign='center';
  ctx.fillText('SAFE · HEAL', 0, -sz.r+26); ctx.restore();

  // goal — ethereal portal (the exit). Touching it = victory.
  const gp=G.L.goal, pulse=1+0.14*Math.sin(G.time*4);
  ctx.save(); ctx.translate(gp.pos[0],gp.pos[1]);
  for(let ring=3;ring>=1;ring--){                   // layered glow for an ethereal feel
    const rr=gp.radius*pulse*(0.6+ring*0.5);
    const grad=ctx.createRadialGradient(0,0,2,0,0,rr);
    grad.addColorStop(0,'#e9fff4'); grad.addColorStop(.45,'#7af0c8'); grad.addColorStop(1,'#54e08a00');
    ctx.globalAlpha=ring===1?0.9:0.3;
    ctx.fillStyle=grad; ctx.beginPath(); ctx.arc(0,0,rr,0,6.29); ctx.fill();
  }
  ctx.globalAlpha=1; ctx.rotate(G.time*0.6);         // slow swirl
  ctx.strokeStyle='#eafff5'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.arc(0,0,gp.radius*0.55,0.4,3.6); ctx.stroke();
  ctx.restore();

  // walls
  ctx.strokeStyle='#7d8597'; ctx.lineWidth=WALL_THICK; ctx.lineCap='round';
  ctx.shadowColor='#5ad1ff55'; ctx.shadowBlur=8;
  for(const s of G.L.walls){ ctx.beginPath(); ctx.moveTo(s[0][0],s[0][1]); ctx.lineTo(s[1][0],s[1][1]); ctx.stroke(); }
  ctx.shadowBlur=0;

  // pickups
  for(const w of G.weaponPickups){ if(w.taken) continue;
    drawIcon(w.pos[0],w.pos[1],'#ffd24a','▸'); }
  for(const p of G.powerups){ if(p.taken) continue;
    drawIcon(p.pos[0],p.pos[1],POWERUPS[p.type].color,POWERUPS[p.type].sym); }

  // particles
  for(const pp of G.particles){ ctx.globalAlpha=Math.max(0,pp.life*2); ctx.fillStyle=pp.color;
    const s=pp.size||4; ctx.fillRect(pp.x-s/2,pp.y-s/2,s,s); } ctx.globalAlpha=1;

  // bullets
  for(const b of G.bullets){ ctx.fillStyle=b.color; ctx.beginPath();
    ctx.arc(b.x,b.y,b.r,0,6.29); ctx.fill(); }

  // enemies (pixel sprites, rotated to face)
  for(const e of G.enemies){ if(e.dead) continue;
    const spr=SPRITES[e.type]||SPRITES.grunt;
    drawSprite(spr, e.x, e.y, e.face, e.r*3.2, e.hitFlash);
    // hp bar
    if(e.hp<e.maxhp){ ctx.fillStyle='#000a'; ctx.fillRect(e.x-e.r,e.y-e.r-12,e.r*2,4);
      ctx.fillStyle='#54e08a'; ctx.fillRect(e.x-e.r,e.y-e.r-12,e.r*2*(e.hp/e.maxhp),4); }
  }

  // aim indicator — a dashed ray in the direction the arrow keys are pointing
  const P=G.player;
  if(P.aiming){
    ctx.save(); ctx.globalAlpha=.5; ctx.strokeStyle='#ffd24a'; ctx.lineWidth=2;
    ctx.setLineDash([6,10]);
    ctx.beginPath(); ctx.moveTo(P.x,P.y);
    ctx.lineTo(P.x+Math.cos(P.aim)*260, P.y+Math.sin(P.aim)*260); ctx.stroke();
    ctx.restore();
  }

  // player (pixel sprite, faces aim direction)
  if(P.shield>0){ ctx.save(); ctx.strokeStyle='#5ad1ff'; ctx.lineWidth=2; ctx.globalAlpha=.7;
    ctx.beginPath();ctx.arc(P.x,P.y,P.r+7,0,6.29);ctx.stroke(); ctx.restore(); }
  drawSprite(SPRITES.player, P.x, P.y, P.aim, P.r*3.3, P.hitFlash);

  // floating, fading, colored pickup text
  if(settings.floats && G.floats.length){
    ctx.save(); ctx.textAlign='center'; ctx.font='bold 24px ui-monospace,monospace';
    ctx.shadowColor='#000'; ctx.shadowBlur=5;
    for(const f of G.floats){ ctx.globalAlpha=clamp(f.life/f.max,0,1); ctx.fillStyle=f.color;
      ctx.fillText(f.txt, f.x, f.y); }
    ctx.restore();
  }

  ctx.restore();        // end camera transform
  if(settings.minimap) drawMinimap();
  if(settings.fps){ ctx.save(); ctx.fillStyle='#8a8fa3'; ctx.font='12px ui-monospace,monospace';
    ctx.textAlign='left'; ctx.fillText('FPS '+Math.round(fps), 14, cv.height-14); ctx.restore(); }
  drawHUD();
}

// small minimap so the whole big dungeon is still legible at a glance
function drawMinimap(){
  const S=150, pad=14, ox=cv.width-S-pad, oy=cv.height-S-pad, sc=S/WORLD;
  ctx.save();
  ctx.globalAlpha=.85; ctx.fillStyle='#1a1e30'; ctx.strokeStyle='#232636'; ctx.lineWidth=1;
  ctx.fillRect(ox,oy,S,S); ctx.strokeRect(ox,oy,S,S);
  ctx.strokeStyle='#7d8597'; ctx.lineWidth=1;
  for(const s of G.L.walls){ ctx.beginPath();
    ctx.moveTo(ox+s[0][0]*sc, oy+s[0][1]*sc); ctx.lineTo(ox+s[1][0]*sc, oy+s[1][1]*sc); ctx.stroke(); }
  // goal, enemies, player
  const gp=G.L.goal; ctx.fillStyle='#54e08a';
  ctx.beginPath(); ctx.arc(ox+gp.pos[0]*sc, oy+gp.pos[1]*sc, 3, 0, 6.29); ctx.fill();
  ctx.fillStyle='#ff5a7a';
  for(const e of G.enemies){ if(e.dead) continue;
    ctx.fillRect(ox+e.x*sc-1.5, oy+e.y*sc-1.5, 3, 3); }
  const P=G.player; ctx.fillStyle='#5ad1ff';
  ctx.beginPath(); ctx.arc(ox+P.x*sc, oy+P.y*sc, 3, 0, 6.29); ctx.fill();
  // current viewport box
  ctx.strokeStyle='#5ad1ff88';
  ctx.strokeRect(ox+G.cam.x*sc, oy+G.cam.y*sc, VIEWPORT*sc, VIEWPORT*sc);
  ctx.restore();
}
function drawIcon(x,y,color,sym){
  ctx.save(); ctx.translate(x,y);
  ctx.globalAlpha=.18; ctx.fillStyle=color; ctx.beginPath(); ctx.arc(0,0,16,0,6.29); ctx.fill();
  ctx.globalAlpha=1; ctx.strokeStyle=color; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(0,0,12,0,6.29); ctx.stroke();
  ctx.fillStyle=color; ctx.font='bold 16px monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(sym,0,1); ctx.restore();
}
function drawHUD(){
 const P=G.player;const w=WEAPONS[P.weapon],alive=G.enemies.filter(e=>!e.dead).length;
 ctx.fillStyle='#101424';ctx.fillRect(0,0,1000,88);ctx.font='bold 30px monospace';ctx.textAlign='left';ctx.fillStyle='#e4e8e8';
 ctx.fillText('HP '+Math.max(0,Math.ceil(P.hp))+'/'+P.maxhp,20,34);ctx.fillStyle='#35484a';ctx.fillRect(20,48,320,22);
 ctx.fillStyle='#63cc8a';ctx.fillRect(20,48,320*clamp(P.hp/P.maxhp,0,1),22);
 ctx.fillStyle='#ffe4a0';ctx.fillText(w.name+' '+(P.ammoBy[P.weapon]===Infinity?'∞':P.ammoBy[P.weapon]),375,35);
 ctx.font='bold 24px monospace';ctx.fillStyle='#91cdcf';ctx.fillText('HOSTILES '+alive,375,68);
 ctx.textAlign='right';ctx.fillStyle='#b9cbd9';ctx.fillText('A FIRE  B SWAP',980,67);
}

newGame(clampLevel(SAMPLE).level);let acc=0;
return {canvas:cv,step(dt,mask,edges){
  keys.w=!!(mask&INPUT.UP);keys.s=!!(mask&INPUT.DOWN);keys.a=!!(mask&INPUT.LEFT);keys.d=!!(mask&INPUT.RIGHT);keys[' ']=!!(mask&INPUT.A);
  if(edges&INPUT.B)cycleWeapon();
  acc+=Math.min(dt,.1);let count=0;while(acc>=1/60&&count++<7){update(1/60);acc-=1/60}
  render();
},get status(){return G.state==='win'?'win':G.state==='lose'?'lose':null},inspect(){return {state:G.state,x:G.player.x,y:G.player.y,hp:G.player.hp,weapon:G.player.weapon,bullets:G.bullets.length,enemies:G.enemies.length}},release(){for(const k in keys)keys[k]=false;},dispose(){this.release()}};
}
