// Clearcore handheld port of NEBULA//9. Upstream MIT release: https://github.com/coderizzer/nebula-9
// Pinned revision 4d86d7746e961fe7beac2679c6e8756cddbed0e6. Original copyright and licence: see ../licenses/.
// Adapted to isolated game cartridge lifecycle and console inputs; no upstream music.

import { makeCanvas, INPUT } from './support.js';
export function createNebula(){
'use strict';
/*
 * NEBULA//9 — a vertical arcade space shooter.
 * Single file, no dependencies. Canvas 2D rendering, Web Audio synthesis.
 *
 * Sections (in order): palette · config · waves · utils · input · audio · effects ·
 * bullets · power-ups · player · enemies · world (rules, scoring, HUD) · UI · game
 * (state machine) · bootstrap (canvas sizing, touch controls, main loop).
 * Logical resolution is fixed at 480x720; the canvas is scaled to fit any screen.
 */

/* ─── palette ─────────────────────────────────────────────────────────── */
const P = {
  void:   '#06070f',
  cold:   '#e8f0f7',
  steel:  '#8fa8c4',
  blue:   '#3a7bd5',
  blueGl: '#6fa3ff', pink:'#e0559a', pinkGl:'#ff8cc6',
  ember:  '#c84b31',
  emberGl:'#f07050',
  gold:   '#c9a84c',
  goldGl: '#f0d080',
  // enemy palette
  scoutCol:  '#3ecfb2', scoutGl:  '#7ffce5',  // teal  — fast, glass
  fightCol:  '#c0623a', fightGl:  '#f0825a',  // amber — balanced
  tankCol:   '#6a72c0', tankGl:   '#9aa4ff',  // indigo — armored
  eliteCol:  '#b044c8', eliteGl:  '#e066ff',  // violet — dangerous
  white: '#ffffff',
};

/* ─── config ──────────────────────────────────────────────────────────── */
const W = 480, H = 360;
const CFG = {
  speed:218, fireDelay:0.17, bulletSpeed:470,
  lives:3, invuln:2,
};

/* ─── enemy archetypes ────────────────────────────────────────────────── */
const EDEF = {
  scout: {
    hp:1, r:11, score:150,
    col:P.scoutCol, glowCol:P.scoutGl,
    // movement & fire handled in updateMovement
    fireRate:0, bulletType:'none',
    warmCol:'#3ecfb2',
  },
  fighter: {
    hp:3, r:15, score:300,
    col:P.fightCol, glowCol:P.fightGl,
    fireRate:2.1, bulletType:'aimed',
    warmCol:'#c0623a',
  },
  tank: {
    hp:7, r:22, score:600,
    col:P.tankCol, glowCol:P.tankGl,
    fireRate:1.9, bulletType:'spread',
    warmCol:'#6a72c0',
  },
  elite: {
    hp:5, r:18, score:1200,
    col:P.eliteCol, glowCol:P.eliteGl,
    fireRate:1.5, bulletType:'burst',
    warmCol:'#b044c8',
  },
};

/* ─── wave composition ────────────────────────────────────────────────── */
// preset waves 1-5 for a taught difficulty ramp; 6+ uses budget system
const PRESET_WAVES = [
  null, // 1-indexed
  [{type:'scout',n:6}],                                            // W1 learn move+shoot
  [{type:'scout',n:5},{type:'fighter',n:2}],                       // W2 first return fire
  [{type:'scout',n:4},{type:'fighter',n:5}],                       // W3 volume
  [{type:'scout',n:3},{type:'fighter',n:4},{type:'tank',n:2}],     // W4 first tanks
  [{type:'scout',n:2},{type:'fighter',n:5},{type:'tank',n:3}],     // W5 attrition (milestone)
  [{type:'scout',n:3},{type:'fighter',n:4},{type:'tank',n:2},{type:'elite',n:1}], // W6 first elite
];
const WAVE_TAG={1:'WARM UP  -  MOVE & SHOOT',2:'FIGHTERS RETURN FIRE',3:'HOLD THE LINE',4:'ARMORED TANKS INBOUND',
  5:'MILESTONE WAVE  -  BONUS LIFE AT CLEAR',6:'ELITE DETECTED'};
const COMBO_WIN=2.6, MAX_MULT=8;
const MILESTONES=[5000,10000,25000,50000,100000,250000];

const COST = {scout:1, fighter:2, tank:3, elite:5};

function buildWaveQueue(wave){
  if(wave<=6){
    const q=[];
    for(const {type,n} of PRESET_WAVES[wave])
      for(let i=0;i<n;i++) q.push(type);
    // shuffle
    for(let i=q.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [q[i],q[j]]=[q[j],q[i]];
    }
    return q;
  }
  // budget system W6+
  let budget = Math.min(40, 10 + wave*3);
  const q=[];
  const types=['elite','tank','fighter','scout'];
  while(budget>0){
    // pick highest affordable type with weighted probability
    const affordable=types.filter(t=>COST[t]<=budget);
    if(!affordable.length) break;
    const r=Math.random();
    let pick;
    if(wave>=8 && r<0.18 && COST.elite<=budget) pick='elite';
    else if(r<0.30 && COST.tank<=budget)         pick='tank';
    else if(r<0.65 && COST.fighter<=budget)       pick='fighter';
    else                                           pick='scout';
    if(!affordable.includes(pick)) pick=affordable[affordable.length-1];
    q.push(pick);
    budget-=COST[pick];
  }
  // shuffle
  for(let i=q.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [q[i],q[j]]=[q[j],q[i]];
  }
  return q;
}

const FONT = '"SF Mono","Fira Mono","Consolas",ui-monospace,monospace';

/* ─── utils ───────────────────────────────────────────────────────────── */
const FX={q:2,glow:0,dpr:1,pCap:300,sCap:200,
  set(q){ this.q=q; Object.assign(this,[{glow:0,dpr:1,pCap:160,sCap:100},{glow:0.5,dpr:1.5,pCap:300,sCap:200},{glow:0,dpr:1,pCap:300,sCap:200}][q]); }};
const POOL={p:[],s:[]};
function compact(a,pool){            // in-place removal of dead objects; recycles pooled ones
  let j=0; for(let i=0;i<a.length;i++){ const o=a[i]; if(!o.dead) a[j++]=o; else if(pool&&pool.length<600) pool.push(o); }
  a.length=j;
}
const announce=()=>{}; const COARSE=false; const RM=true;
const rand     = (a,b) => a+Math.random()*(b-a);
const clamp    = (v,a,b) => Math.min(b,Math.max(a,v));
const hit      = (a,b) => { const dx=a.x-b.x,dy=a.y-b.y,r=a.r+b.r; return dx*dx+dy*dy<r*r; };
const lerp     = (a,b,t) => a+(b-a)*t;
const expDecay = (a,b,d,dt) => b+(a-b)*Math.exp(-d*dt);

function txt(g,s,x,y,sz,col=P.cold,align='center',weight='600'){
  g.font=`${weight} ${sz}px ${FONT}`;
  g.textAlign=align; g.textBaseline='alphabetic';
  g.fillStyle=col; g.fillText(s,x,y);
}
function withGlow(g,glowCol,blur,fn){
  if(!FX.glow){ fn(); return; }
  g.save(); g.shadowColor=glowCol; g.shadowBlur=blur*FX.glow; fn(); g.shadowBlur=0; g.restore();
}

const Input=(()=>{let mask=0;const map={ArrowUp:1,ArrowDown:2,ArrowLeft:8,ArrowRight:16,Space:4,KeyW:1,KeyS:2,KeyA:8,KeyD:16};const has=(...codes)=>codes.some(k=>mask&(map[k]||0));return {held:has,key:has,touch:{x:0,y:0,fire:false},pad:{x:0,y:0,fire:false},set(m){mask=m}}})();
const Sfx=new Proxy({}, {get(){return ()=>{}}});
/* ─── parallax starfield ──────────────────────────────────────────────── */
class Starfield{
  constructor(){
    this.layers=[
      {stars:Array.from({length:80},()=>this.mk()),speed:28, size:0.9,alpha:0.22},
      {stars:Array.from({length:45},()=>this.mk()),speed:70, size:1.5,alpha:0.45},
      {stars:Array.from({length:18},()=>this.mk()),speed:160,size:2.2,alpha:0.75},
    ];
  }
  mk(){return{x:rand(0,W),y:rand(0,H),b:rand(0.5,1.0)};}
  update(dt,mul=1){
    for(const l of this.layers)
      for(const s of l.stars){
        s.y+=l.speed*mul*dt;
        if(s.y>H+4){s.y=-4;s.x=rand(0,W);s.b=rand(0.5,1.0);}
      }
  }
  draw(g){
    for(const l of this.layers){
      const streak=l.speed>100;
      for(const s of l.stars){
        g.globalAlpha=l.alpha*s.b; g.fillStyle=P.cold;
        if(streak)g.fillRect(s.x-l.size*0.3,s.y-l.size*3,l.size*0.6,l.size*6);
        else      g.fillRect(s.x,s.y,l.size*s.b,l.size*s.b);
      }
    }
    g.globalAlpha=1;
  }
}

/* ─── muzzle flash ────────────────────────────────────────────────────── */
class MuzzleFlash{
  constructor(x,y){Object.assign(this,{x,y,life:0.07,dead:false});}
  update(dt){this.life-=dt;if(this.life<=0)this.dead=true;}
  draw(g){
    const a=this.life/0.07,r=7*a;
    withGlow(g,P.blueGl,16*a,()=>{
      g.globalAlpha=a*0.9; g.fillStyle=P.white;
      g.beginPath();g.arc(this.x,this.y,r*0.45,0,7);g.fill();
    });
    g.globalAlpha=a*0.6; g.strokeStyle=P.blueGl; g.lineWidth=1.2;
    g.beginPath();g.moveTo(this.x,this.y-r);g.lineTo(this.x,this.y+r);g.stroke();
    g.beginPath();g.moveTo(this.x-r*0.6,this.y);g.lineTo(this.x+r*0.6,this.y);g.stroke();
    g.globalAlpha=1;
  }
}

/* ─── bullet ──────────────────────────────────────────────────────────── */
const TRAIL_LEN=8;
// btype: 'player' | 'aimed' | 'spread' | 'burst'
class Bullet{
  constructor(x,y,vx,vy,btype){
    const friendly=btype==='player';
    const r=friendly?3:btype==='spread'?5:btype==='burst'?3.5:4;
    Object.assign(this,{x,y,vx,vy,friendly,btype,r,dead:false});
    this.trail=[];
    for(let i=0;i<TRAIL_LEN;i++)this.trail.push({x,y});
    this._ti=0;
  }
  update(dt){
    const tr=this.trail[this._ti]; tr.x=this.x; tr.y=this.y;
    this._ti=(this._ti+1)%TRAIL_LEN;
    this.x+=this.vx*dt; this.y+=this.vy*dt;
    if(this.y<-30||this.y>H+30||this.x<-20||this.x>W+20)this.dead=true;
  }
  draw(g){
    const glowCol=this.friendly?P.blueGl:
                  this.btype==='spread'?P.tankGl:
                  this.btype==='burst' ?P.eliteGl:P.emberGl;
    const bodyCol=this.friendly?P.blueGl:
                  this.btype==='spread'?'#8090e8':
                  this.btype==='burst' ?'#cc77ff':P.emberGl;
    // trail
    for(let i=0;i<TRAIL_LEN;i++){
      const age=((this._ti-i-1+TRAIL_LEN)%TRAIL_LEN)/TRAIL_LEN;
      const idx=(this._ti-1-i+TRAIL_LEN)%TRAIL_LEN;
      const tp=this.trail[idx];
      const a=(1-age)*0.32; if(a<0.01)continue;
      g.globalAlpha=a; g.fillStyle=glowCol;
      const sr=this.friendly?lerp(1.4,0.3,age):lerp(2.2,0.4,age);
      g.beginPath();g.arc(tp.x,tp.y,sr,0,7);g.fill();
    }
    g.globalAlpha=1;
    // body
    if(this.friendly){
      withGlow(g,P.blueGl,8,()=>{
        g.fillStyle=P.blueGl; g.beginPath(); g.ellipse(this.x,this.y,1.8,8,0,0,7); g.fill();
      });
      g.fillStyle=P.white; g.beginPath(); g.ellipse(this.x,this.y,0.8,4,0,0,7); g.fill();
    } else {
      withGlow(g,glowCol,7,()=>{
        g.fillStyle=bodyCol;
        const rx=this.btype==='spread'?3.5:this.btype==='burst'?2.8:3;
        const ry=this.btype==='spread'?4  :this.btype==='burst'?4.5:5;
        const angle=Math.atan2(this.vy,this.vx)+Math.PI/2;
        g.beginPath();g.ellipse(this.x,this.y,rx,ry,angle,0,7);g.fill();
      });
      g.fillStyle=P.white; g.beginPath(); g.ellipse(this.x,this.y,1.2,2,0,0,7); g.fill();
    }
  }
}

/* ─── particle ────────────────────────────────────────────────────────── */
class Particle{
  constructor(x,y,col){this.init(x,y,col);}
  init(x,y,col){const a=rand(0,6.2832),s=rand(50,280);this.x=x;this.y=y;this.vx=Math.cos(a)*s;this.vy=Math.sin(a)*s;this.life=rand(0.25,0.65);this.col=col;this.sz=rand(1.2,2.8);}
  get dead(){return this.life<=0;}
  update(dt){this.x+=this.vx*dt;this.y+=this.vy*dt;this.vx*=0.97;this.vy*=0.97;this.life-=dt;}
  draw(g){g.globalAlpha=Math.max(0,this.life*2.2);g.fillStyle=this.col;g.fillRect(this.x-this.sz/2,this.y-this.sz/2,this.sz,this.sz);}
}

/* ─── spark ───────────────────────────────────────────────────────────── */
class Spark{
  constructor(x,y,col){this.init(x,y,col);}
  init(x,y,col){const a=rand(0,6.2832),s=rand(120,360);this.x=x;this.y=y;this.vx=Math.cos(a)*s;this.vy=Math.sin(a)*s;this.life=rand(0.08,0.22);this.col=col;this.sz=rand(0.8,1.8);}
  get dead(){return this.life<=0;}
  update(dt){this.x+=this.vx*dt;this.y+=this.vy*dt;this.vx*=0.93;this.vy*=0.93;this.life-=dt;}
  draw(g){g.globalAlpha=Math.max(0,this.life*6);g.fillStyle=this.col;g.fillRect(this.x-this.sz/2,this.y-this.sz/2,this.sz,this.sz);}
}

/* ─── score pop ───────────────────────────────────────────────────────── */
class ScorePop{
  constructor(x,y,v){Object.assign(this,{x,y,v,life:0.9,dead:false});}
  update(dt){this.y-=28*dt;this.life-=dt;if(this.life<=0)this.dead=true;}
  draw(g){
    g.globalAlpha=Math.min(1,this.life*3);
    txt(g,'+'+this.v,this.x,this.y,11,P.goldGl);
    g.globalAlpha=1;
  }
}

/* ─── power-ups ───────────────────────────────────────────────────────── */
const PW={
  rapid: {name:'RAPID FIRE', col:'#f0d080', dur:8},
  triple:{name:'TRIPLE SHOT',col:'#7ffce5', dur:10},
  shield:{name:'SHIELD',     col:'#6fa3ff', dur:12},
  health:{name:'+1 LIFE',    col:'#6fe0a0', dur:0},
};
const MAX_LIVES=5;
function glyph(g,k,col,s){           // unit-sized icons, drawn at scale s
  g.save(); g.scale(s,s); g.strokeStyle=col; g.fillStyle=col; g.lineWidth=1.6/s*s*0.6; g.lineJoin='round';
  g.beginPath();
  if(k==='rapid'){ g.moveTo(.25,-1); g.lineTo(-.5,.15); g.lineTo(0,.15); g.lineTo(-.25,1); g.lineTo(.5,-.15); g.lineTo(0,-.15); g.closePath(); g.fill(); }
  else if(k==='triple'){ for(const a of[-.5,0,.5]){ g.moveTo(0,.8); g.lineTo(Math.sin(a)*1.1,.8-Math.cos(a)*1.7); } g.lineWidth=.3; g.stroke(); }
  else if(k==='shield'){ g.moveTo(0,-.95); g.lineTo(.8,-.6); g.lineTo(.7,.3); g.lineTo(0,.95); g.lineTo(-.7,.3); g.lineTo(-.8,-.6); g.closePath(); g.lineWidth=.26; g.stroke(); }
  else { g.rect(-.22,-.8,.44,1.6); g.rect(-.8,-.22,1.6,.44); g.fill(); }
  g.restore();
}
class Ring{
  constructor(x,y,col,max=34){Object.assign(this,{x,y,col,max,t:0,dead:false});}
  update(dt){this.t+=dt; if(this.t>0.45)this.dead=true;}
  draw(g){const k=this.t/0.45; g.globalAlpha=1-k; g.strokeStyle=this.col; g.lineWidth=2.5*(1-k)+0.5;
    g.beginPath(); g.arc(this.x,this.y,6+this.max*k,0,6.283); g.stroke(); g.globalAlpha=1;}
}
class Powerup{
  constructor(kind,x,y){Object.assign(this,{kind,x,y,r:16,t:0,dead:false,col:PW[kind].col});}
  update(dt,world){
    this.t+=dt; this.y+=72*dt;
    if(this.y>H+24){this.dead=true;return;}
    for(const p of world.players) if(!p.dead&&hit(this,p)){ world.collect(this,p); break; }
  }
  draw(g){
    const by=this.y+Math.sin(this.t*4)*3, pulse=0.5+0.5*Math.sin(this.t*6);
    g.save(); g.translate(this.x,by);
    g.globalAlpha=0.15+0.2*pulse; g.strokeStyle=this.col; g.lineWidth=1.5;
    g.beginPath(); g.arc(0,0,17+pulse*4,0,6.283); g.stroke(); g.globalAlpha=1;
    withGlow(g,this.col,12,()=>{
      g.fillStyle='rgba(6,7,15,0.85)'; g.strokeStyle=this.col; g.lineWidth=2; g.beginPath();
      if(this.kind==='health') g.arc(0,0,12,0,6.283);
      else{ g.rotate(this.t*1.6+0.785); g.rect(-9,-9,18,18); }
      g.fill(); g.stroke();
    });
    g.rotate(this.kind==='health'?0:-(this.t*1.6+0.785));
    glyph(g,this.kind,this.col,7); g.restore();
  }
}

/* ─── player ──────────────────────────────────────────────────────────── */
class Player{
  constructor(id=0,coop=false){
    Object.assign(this,{
      id, coop, score:0, lives:CFG.lives, combo:0, comboT:0, mult:1, bestCombo:0, flawless:true,   // per-pilot stats (VS mode)
      col:id?P.pink:P.blue, glow:id?P.pinkGl:P.blueGl, canopy:id?'rgba(255,215,235,0.55)':'rgba(200,230,255,0.55)',
      x:coop?W/2+(id?60:-60):W/2, y:H-90, vx:0, vy:0, r:12,
      cool:0, inv:CFG.invuln, dead:false,
      tilt:0, recoilY:0, recoilV:0,
      _ax:0, _ay:0, _firing:false, pw:{rapid:0,triple:0,shield:0},
    });
  }
  update(dt,world){
    const k=(...c)=>Input.key(...c)?1:0;
    let ax,ay,firing;
    if(!this.coop){            // single player: every input source drives the one ship
      ax=clamp(k('ArrowRight','KeyD')-k('ArrowLeft','KeyA')+Input.touch.x+Input.pad.x,-1,1);
      ay=clamp(k('ArrowDown','KeyS')-k('ArrowUp','KeyW')+Input.touch.y+Input.pad.y,-1,1);
      firing=Input.held('Space');
    } else if(this.id===0){    // co-op player 1 (blue): WASD + Space
      ax=k('KeyD')-k('KeyA'); ay=k('KeyS')-k('KeyW'); firing=Input.key('Space');
    } else {                   // co-op player 2 (pink): arrows + Enter, and the gamepad
      ax=clamp(k('ArrowRight')-k('ArrowLeft')+Input.pad.x,-1,1); ay=clamp(k('ArrowDown')-k('ArrowUp')+Input.pad.y,-1,1);
      firing=Input.key('Enter','NumpadEnter','ShiftRight','Slash')||Input.pad.fire;
    }
    this.vx=expDecay(this.vx,ax*CFG.speed,18,dt);
    this.vy=expDecay(this.vy,ay*CFG.speed,18,dt);
    this.x=clamp(this.x+this.vx*dt,22,W-22);
    this.y=clamp(this.y+this.vy*dt,H*0.38,H-28);
    this.tilt=expDecay(this.tilt,(this.vx/CFG.speed)*0.38,14,dt);
    const om=28,ze=0.6;
    this.recoilV+=(-om*om*this.recoilY-2*ze*om*this.recoilV)*dt;
    this.recoilY+=this.recoilV*dt;
    this.recoilY=clamp(this.recoilY,-8,2);
    this.cool-=dt; this.inv=Math.max(0,this.inv-dt);
    if(firing&&this.cool<=0){
      this.cool=CFG.fireDelay*(this.pw.rapid>0?0.55:1);
      const lx=this.x-10,rx=this.x+10,fy=this.y-6,S=CFG.bulletSpeed;
      const mk=(x,y,vx,vy)=>{ const b=new Bullet(x,y,vx,vy,'player'); b.owner=this.id; return b; };   // owner = who gets the kill
      if(this.pw.triple>0){   // 3-way fan from the nose
        const ny=this.y-20;
        world.bullets.push(mk(this.x,ny,0,-S),mk(this.x,ny,-S*0.17,-S*0.985),mk(this.x,ny,S*0.17,-S*0.985));
        world.flashes.push(new MuzzleFlash(this.x,ny));
      } else {
        world.bullets.push(mk(lx,fy,0,-S),mk(rx,fy,0,-S));
        world.flashes.push(new MuzzleFlash(lx,fy),new MuzzleFlash(rx,fy));
      }
      this.recoilV+=10; Sfx.shoot();
    }
    this._ax=ax; this._ay=ay; this._firing=firing;
  }
  draw(g,t){
    if(this.inv>0&&Math.floor(t*10)%2)return;
    const flicker=0.7+Math.sin(t*55)*0.3;
    const thrustBoost=this._ay<0?1.4:1.0;
    g.save(); g.translate(this.x,this.y+this.recoilY); g.rotate(this.tilt);
    const fl=(14+flicker*8)*thrustBoost;
    const grad=g.createLinearGradient(0,8,0,8+fl);
    grad.addColorStop(0,'rgba(200,110,40,0.85)');
    grad.addColorStop(0.5,'rgba(200,80,20,0.4)');
    grad.addColorStop(1,'rgba(160,50,10,0)');
    g.fillStyle=grad; g.beginPath(); g.moveTo(-5,10); g.lineTo(0,8+fl); g.lineTo(5,10); g.fill();
    g.fillStyle='rgba(255,220,140,0.9)'; g.beginPath(); g.moveTo(-2.5,10); g.lineTo(0,10+fl*0.45); g.lineTo(2.5,10); g.fill();
    withGlow(g,this.glow,12,()=>{
      g.fillStyle=this.col; g.beginPath();
      g.moveTo(0,-22); g.lineTo(13,10); g.lineTo(6,6); g.lineTo(0,9); g.lineTo(-6,6); g.lineTo(-13,10);
      g.closePath(); g.fill();
    });
    g.fillStyle=this.canopy; g.beginPath(); g.moveTo(0,-12); g.lineTo(3,0); g.lineTo(-3,0); g.closePath(); g.fill();
    g.strokeStyle=this.glow; g.lineWidth=0.8; g.globalAlpha=0.6;
    g.beginPath(); g.moveTo(6,6); g.lineTo(12,9); g.stroke();
    g.beginPath(); g.moveTo(-6,6); g.lineTo(-12,9); g.stroke();
    g.globalAlpha=1; g.restore();
  }
}

/* ─── enemy ───────────────────────────────────────────────────────────── */
class Enemy{
  constructor(type,x,wave){
    const d=EDEF[type];
    Object.assign(this,d,{
      type,x,y:-38,t:rand(0,6.2832),
      cool:d.fireRate?rand(0.4,d.fireRate):99,
      burstLeft:0, burstCool:0,
      flash:0, dead:false, hp:d.hp, maxHp:d.hp,
      scaleX:1, scaleY:1,
      wave,
      // movement state
      phase:'enter',  // enter | main | retreat (elite only)
      dashDir:1,      // scout dash direction
      dashCool:rand(0.5,1.5),
      strafeDir:1,    // elite strafe
    });
    // wave scaling — modest to keep fairness
    this.hp   = Math.ceil(d.hp   * (1 + (wave-1)*0.08));
    this.maxHp= this.hp;
    this.baseSpeed = d.speed ? d.speed : (type==='scout'?145:type==='fighter'?80:type==='tank'?50:100);
    this.baseSpeed *= Math.min(1.8, 1 + (wave-1)*0.04);
  }

  get speed(){ return this.baseSpeed; }

  updateMovement(dt){
    const t=this.t;
    switch(this.type){
      case 'scout': {
        // fast entry, then lateral dash sweep
        if(this.phase==='enter'){
          this.y+=this.speed*1.6*dt;
          if(this.y>H*0.25) this.phase='main';
        } else {
          this.y+=this.speed*0.35*dt; // slow drift down
          this.dashCool-=dt;
          if(this.dashCool<=0){
            this.dashDir*=-1;
            this.dashCool=rand(0.4,1.0);
          }
          this.x+=this.dashDir*this.speed*1.9*dt;
          this.x=clamp(this.x,18,W-18);
          // exit if too low
          if(this.y>H*0.78) this.y+=this.speed*2*dt;
        }
        break;
      }
      case 'fighter': {
        // slow sinusoidal weave, steady descent
        this.y+=this.speed*dt;
        this.x+=Math.sin(t*1.6)*this.speed*0.65*dt;
        this.x=clamp(this.x,20,W-20);
        break;
      }
      case 'tank': {
        // straight deliberate march, tiny wobble
        this.y+=this.speed*dt;
        this.x+=Math.sin(t*0.8)*18*dt;
        this.x=clamp(this.x,28,W-28);
        break;
      }
      case 'elite': {
        if(this.phase==='enter'){
          // diagonal entry from top edge
          this.y+=this.speed*1.1*dt;
          this.x+=this.strafeDir*this.speed*0.7*dt;
          this.x=clamp(this.x,28,W-28);
          if(this.y>H*0.22){ this.phase='main'; this.strafeDir*=-1; }
        } else {
          // strafe across screen horizontally, slow descent
          this.y+=this.speed*0.18*dt;
          this.x+=this.strafeDir*this.speed*1.05*dt;
          if(this.x<28||this.x>W-28){ this.strafeDir*=-1; this.x=clamp(this.x,28,W-28); }
          // retreat if too low
          if(this.y>H*0.52){
            this.y-=this.speed*0.9*dt;
          }
        }
        break;
      }
    }
    if(this.y>H+60) this.dead=true;
  }

  fireBullets(world){
    const ebs=world.enemyBullets;
    const pl=world.nearest(this.x,this.y);
    const dx=pl.x-this.x, dy=pl.y-this.y, l=Math.hypot(dx,dy)||1;
    const spd=220+(this.wave-1)*4;

    switch(this.bulletType){
      case 'aimed':
        ebs.push(new Bullet(this.x,this.y+this.r, dx/l*spd, dy/l*spd,'aimed'));
        break;
      case 'spread': {
        // fan of 3 bullets
        const base=Math.atan2(dy,dx);
        for(const ang of [-0.28,0,0.28])
          ebs.push(new Bullet(this.x,this.y+this.r, Math.cos(base+ang)*(spd*0.85), Math.sin(base+ang)*(spd*0.85),'spread'));
        break;
      }
      case 'burst': {
        // schedule 2 rapid shots
        this.burstLeft=2; this.burstCool=0;
        break;
      }
    }
  }

  updateFire(dt,world){
    if(this.bulletType==='none') return;
    if(this.y<0||this.y>H*0.7||world.allDead()) return;

    // burst shots
    if(this.burstLeft>0){
      this.burstCool-=dt;
      if(this.burstCool<=0){
        const pl=world.nearest(this.x,this.y);
        const dx=pl.x-this.x,dy=pl.y-this.y,l=Math.hypot(dx,dy)||1;
        const spd=260+(this.wave-1)*5;
        world.enemyBullets.push(new Bullet(this.x,this.y+this.r,dx/l*spd,dy/l*spd,'burst'));
        this.burstLeft--;
        this.burstCool=0.14;
        if(this.burstLeft===0) Sfx.elite();
      }
      return;
    }

    this.cool-=dt;
    if(this.cool<=0){
      this.cool=this.fireRate*(0.85+Math.random()*0.3)*Math.max(1,1.6-this.wave*0.15); // calmer fire early // ±15% jitter
      this.fireBullets(world);
    }
  }

  hitReaction(){ this.scaleX=1.35; this.scaleY=0.75; }

  update(dt,world){
    this.t+=dt;
    this.flash=Math.max(0,this.flash-dt);
    this.scaleX=expDecay(this.scaleX,1,22,dt);
    this.scaleY=expDecay(this.scaleY,1,22,dt);
    this.updateMovement(dt);
    this.updateFire(dt,world);
  }

  draw(g){
    g.save(); g.translate(this.x,this.y); g.scale(this.scaleX,this.scaleY);
    const fl=this.flash>0;
    const col=fl?P.white:this.col;
    const gc =fl?P.white:this.glowCol;

    withGlow(g,gc,fl?26:11,()=>{
      g.fillStyle=col;
      this._drawSilhouette(g,fl);
    });

    // hp bar for enemies with hp>1 (shown when not flashing and hp<max)
    if(!fl&&this.maxHp>1&&this.hp<this.maxHp){
      const bw=this.r*2.2, bh=2.5, bx=-bw/2, by=this.r+7;
      g.fillStyle='rgba(0,0,0,0.5)'; g.fillRect(bx,by,bw,bh);
      g.fillStyle=this.glowCol;
      g.fillRect(bx,by,bw*(this.hp/this.maxHp),bh);
    }

    g.restore();
  }

  _drawSilhouette(g,fl){
    const r=this.r;
    switch(this.type){
      case 'scout': {
        // sleek dart: needle-thin fuselage, two swept fins
        g.beginPath();
        g.moveTo(0,-r);          // nose
        g.lineTo(r*0.22,r*0.2);  // right fuselage
        g.lineTo(r*0.9,r*0.85);  // right fin tip
        g.lineTo(r*0.3,r*0.55);  // right fin root
        g.lineTo(0,r*0.6);       // tail center
        g.lineTo(-r*0.3,r*0.55);
        g.lineTo(-r*0.9,r*0.85);
        g.lineTo(-r*0.22,r*0.2);
        g.closePath(); g.fill();
        if(!fl){
          // cockpit slit
          g.fillStyle='rgba(0,0,0,0.5)';
          g.beginPath(); g.ellipse(0,-r*0.28,r*0.1,r*0.22,0,0,7); g.fill();
        }
        break;
      }
      case 'fighter': {
        // X-cross: 4-pointed star with a solid center disc
        const arm=r*0.55;
        for(let i=0;i<4;i++){
          const a=i*Math.PI/2-Math.PI/4;
          const ax=Math.cos(a), ay=Math.sin(a);
          const bx=Math.cos(a+Math.PI/4)*r, by=Math.sin(a+Math.PI/4)*r;
          const cx=Math.cos(a-Math.PI/4)*r, cy=Math.sin(a-Math.PI/4)*r;
          g.beginPath();
          g.moveTo(ax*arm*0.5, ay*arm*0.5);
          g.lineTo(bx*0.52,by*0.52);
          g.lineTo(ax*r,ay*r);
          g.lineTo(cx*0.52,cy*0.52);
          g.closePath(); g.fill();
        }
        // center cap
        g.beginPath(); g.arc(0,0,r*0.38,0,7); g.fill();
        if(!fl){
          g.fillStyle='rgba(0,0,0,0.4)';
          g.beginPath(); g.arc(0,0,r*0.18,0,7); g.fill();
        }
        break;
      }
      case 'tank': {
        // wide armored wedge with two outboard engine pods
        g.beginPath();
        g.moveTo(0,-r*0.5);        // top center
        g.lineTo(r*0.9,-r*0.15);   // top-right shoulder
        g.lineTo(r,r*0.35);        // right side
        g.lineTo(r*0.55,r*0.75);   // right-bottom
        g.lineTo(0,r*0.55);        // bottom center
        g.lineTo(-r*0.55,r*0.75);
        g.lineTo(-r,r*0.35);
        g.lineTo(-r*0.9,-r*0.15);
        g.closePath(); g.fill();
        // left pod
        g.beginPath(); g.ellipse(-r*0.78,r*0.1,r*0.22,r*0.42,0,0,7); g.fill();
        // right pod
        g.beginPath(); g.ellipse(r*0.78,r*0.1,r*0.22,r*0.42,0,0,7); g.fill();
        if(!fl){
          g.fillStyle='rgba(0,0,0,0.38)';
          // armored plate inset
          g.beginPath();
          g.moveTo(0,-r*0.22); g.lineTo(r*0.5,r*0.1); g.lineTo(r*0.35,r*0.5);
          g.lineTo(0,r*0.32); g.lineTo(-r*0.35,r*0.5); g.lineTo(-r*0.5,r*0.1);
          g.closePath(); g.fill();
        }
        break;
      }
      case 'elite': {
        // asymmetric predator: swept forward-angled wing, trailing spike
        g.beginPath();
        g.moveTo(0,-r);            // nose
        g.lineTo(r*0.55,-r*0.3);   // right shoulder
        g.lineTo(r*1.0,r*0.25);    // right wingtip (wide)
        g.lineTo(r*0.4,r*0.55);    // right rear
        g.lineTo(r*0.15,r);        // trailing spike right
        g.lineTo(0,r*0.65);        // center tail
        g.lineTo(-r*0.15,r);       // trailing spike left (subtle asymmetry)
        g.lineTo(-r*0.5,r*0.45);
        g.lineTo(-r*0.85,r*0.15);  // left wingtip (slightly shorter)
        g.lineTo(-r*0.45,-r*0.38);
        g.closePath(); g.fill();
        if(!fl){
          // cockpit shard
          g.fillStyle='rgba(200,100,255,0.35)';
          g.beginPath();
          g.moveTo(0,-r*0.55); g.lineTo(r*0.22,-r*0.1); g.lineTo(0,r*0.08); g.lineTo(-r*0.18,-r*0.12);
          g.closePath(); g.fill();
          // spine accent
          g.strokeStyle=this.glowCol; g.lineWidth=0.9; g.globalAlpha=0.5;
          g.beginPath(); g.moveTo(0,-r*0.85); g.lineTo(0,r*0.55); g.stroke();
          g.globalAlpha=1;
        }
        break;
      }
    }
  }
}

/* ─── world ───────────────────────────────────────────────────────────── */
class World{
  constructor(mode='solo'){          // 'solo' | 'coop' (team) | 'vs'
    const two=mode!=='solo';
    Object.assign(this,{
      mode, two, coop:mode==='coop', vs:mode==='vs', players:two?[new Player(0,true),new Player(1,true)]:[new Player(0,false)],
      bullets:[], enemyBullets:[], enemies:[], particles:[], sparks:[], flashes:[], pops:[],
      score:0, lives:mode==='coop'?4:CFG.lives,         // co-op shares one pool of lives
      wave:0, queue:[], spawnT:0, gap:1.5,
      banner:0, bannerWave:0,
      shake:0,
      hurtAlpha:0,
      overT:0, time:0, powerups:[], sinceDrop:0, lastDrop:-99,
      combo:0, comboT:0, mult:1, bestCombo:0, flawless:true, cleared:false, ms:0, toasts:[], bannerSub:'',
    });
  }

  startWave(){
    this.wave++;
    this.queue=buildWaveQueue(this.wave);
    this.spawnT=0.8;
    this.banner=2.4; this.bannerWave=this.wave;
    this.bannerSub=WAVE_TAG[this.wave]||(this.wave%5===0?'MILESTONE WAVE  -  BONUS LIFE AT CLEAR':'HOSTILES: '+this.queue.length);
    this.cleared=false; this.flawless=true; for(const p of this.players) p.flawless=true; announce('Wave '+this.wave+'. '+this.bannerSub);
    Sfx.wave(); Sfx.mode('play',this.wave);
  }

  toast(s,col=P.goldGl){
    announce(s);
    this.toasts.push({s,col,life:2.0}); if(this.toasts.length>3) this.toasts.shift();
  }

  waveCleared(){
    this.cleared=true;
    if(this.vs){
      const fl=this.players.filter(p=>p.flawless&&!p.dead);
      for(const p of fl) p.score+=500;
      this.toast(fl.length?'FLAWLESS  '+fl.map(p=>'P'+(p.id+1)).join(' + ')+'  +500':'WAVE CLEARED');
    } else {
      let b=200*this.wave, msg='WAVE CLEARED  +'+b;
      if(this.flawless){ b+=500; msg='FLAWLESS  +'+b; }
      this.score+=b; this.toast(msg);
    }
    if(this.wave%5===0){
      let any=false; for(const S of this.vs?this.players:[this]) if(S.lives<5){ S.lives++; any=true; }
      if(any){ this.toast('BONUS LIFE',P.blueGl); Sfx.heal(); }
    }
    Sfx.clear();
  }

  updateWaves(dt){
    if(this.queue.length){
      this.spawnT-=dt;
      if(this.spawnT<=0){
        // spawn interval tightens with waves, floor at 0.28s
        this.spawnT=Math.max(0.3, 1.25-this.wave*0.07);
        const type=this.queue.pop();
        { const e=new Enemy(type,rand(38,W-38),this.wave); if(this.two){ const f=this.coop?1.5:1.25; e.hp=e.maxHp=Math.ceil(e.hp*f); } this.enemies.push(e); }
      }
    } else if(!this.enemies.length){
      if(this.wave>0&&!this.cleared) this.waveCleared();
      this.gap+=dt;
      if(this.gap>1.8){ this.gap=0; this.startWave(); }
    }
  }

  burst(x,y,col,n){
    for(let i=0;i<n&&this.particles.length<FX.pCap;i++){ const o=POOL.p.pop(); if(o){o.init(x,y,col);this.particles.push(o);} else this.particles.push(new Particle(x,y,col)); }
  }
  sparkAt(x,y,col,n){
    for(let i=0;i<n&&this.sparks.length<FX.sCap;i++){ const o=POOL.s.pop(); if(o){o.init(x,y,col);this.sparks.push(o);} else this.sparks.push(new Spark(x,y,col)); }
  }

  kill(e,p){
    e.dead=true;
    const S=(this.vs&&p)?p:this;       // VS: each pilot has their own score and combo
    S.combo++; S.comboT=COMBO_WIN; S.bestCombo=Math.max(S.bestCombo,S.combo);
    const nm=Math.min(MAX_MULT,1+Math.floor(S.combo/5));
    if(nm>S.mult) this.toast((this.vs?this.tag(p):'')+'x'+nm+' MULTIPLIER',this.vs?p.glow:P.goldGl);
    S.mult=nm;
    const pts=e.score*S.mult; S.score+=pts;
    this.pops.push(new ScorePop(e.x,e.y-e.r-8,pts));
    this.maybeDrop(e);
    while(!this.vs&&this.ms<MILESTONES.length&&this.score>=MILESTONES[this.ms]){
      this.toast(MILESTONES[this.ms].toLocaleString()+' POINTS',P.cold); this.shake=Math.max(this.shake,5); Sfx.milestone(); this.ms++;
    }
    // explosion size / warmth by type
    const n=e.type==='tank'?28:e.type==='elite'?24:e.type==='fighter'?18:12;
    this.burst(e.x,e.y,e.warmCol,n);
    this.sparkAt(e.x,e.y,e.glowCol,e.type==='tank'?18:e.type==='elite'?16:10);
    this.shake=Math.max(this.shake,e.type==='tank'?8:e.type==='elite'?6:3.5);
    e.type==='tank'?Sfx.boomBig():Sfx.boom();
  }

  nearest(x,y){ let best=this.players[0],bd=1e9; for(const p of this.players){ if(p.dead) continue; const d=(p.x-x)**2+(p.y-y)**2; if(d<bd){ bd=d; best=p; } } return best; }
  allDead(){ return this.players.every(p=>p.dead); }
  tag(p){ return this.two?'P'+(p.id+1)+' ':''; }
  maybeDrop(e){
    this.sinceDrop++;
    if(this.time-this.lastDrop<7||this.powerups.length>=2) return;     // spacing cap
    const base={scout:.03,fighter:.07,tank:.18,elite:.3}[e.type]||.05;
    if(Math.random()>=base+Math.max(0,this.sinceDrop-12)*0.04) return; // pity ramp after 12 dry kills
    const act=k=>this.players.some(p=>p.pw[k]>0), lv=this.vs?Math.min(...this.players.map(p=>p.lives)):this.lives;
    const w={rapid:act('rapid')?.8:3, triple:act('triple')?.8:3, shield:act('shield')?0:2.5,
             health:lv>=MAX_LIVES?0:({1:5,2:3,3:1.2,4:.6})[lv]||1};
    let r=Math.random()*Object.values(w).reduce((a,b)=>a+b,0),kind='rapid';
    for(const k in w){ if((r-=w[k])<=0){kind=k;break;} }
    this.powerups.push(new Powerup(kind,clamp(e.x,30,W-30),e.y));
    this.sinceDrop=0; this.lastDrop=this.time;
  }
  collect(pu,p){
    pu.dead=true; const d=PW[pu.kind];
    this.flashes.push(new Ring(pu.x,pu.y,d.col,46));
    this.burst(pu.x,pu.y,d.col,10); this.toast(this.tag(p)+d.name,d.col);
    if(pu.kind==='health'){ const S=this.vs?p:this; S.lives=Math.min(MAX_LIVES,S.lives+1); Sfx.heal(); }
    else{ p.pw[pu.kind]=d.dur; pu.kind==='shield'?Sfx.shieldUp():Sfx.pick(); }   // refreshes, never stacks past one timer
  }
  expire(k,p){
    this.toast(this.tag(p)+PW[k].name+' ENDED',P.steel); Sfx.expire();
    this.flashes.push(new Ring(p.x,p.y,PW[k].col,40));
  }

  hurt(p){
    if(p.inv>0||p.dead)return;
    if(p.pw.shield>0){   // shield absorbs one hit, keeps combo
      p.pw.shield=0; p.inv=0.9; this.shake=7;
      this.flashes.push(new Ring(p.x,p.y,PW.shield.col,56));
      this.sparkAt(p.x,p.y,PW.shield.col,16); this.toast(this.tag(p)+'SHIELD BROKEN',PW.shield.col); Sfx.shieldBreak(); return;
    }
    const S=this.vs?p:this;
    S.lives--; this.shake=14; S.combo=0; S.comboT=0; S.mult=1; S.flawless=false; this.hurtAlpha=0.58;
    this.burst(p.x,p.y,p.glow,22);
    this.sparkAt(p.x,p.y,p.glow,18);
    Sfx.hurt(); try{ /* handheld port: no device vibration side effects */ }catch(e){}
    if(S.lives<=0){ for(const q of this.players) q.dead=true; Sfx.gameOver(); } else p.inv=CFG.invuln;
  }

  collide(){
    for(const b of this.bullets)
      for(const e of this.enemies){
        if(b.dead||e.dead||!hit(b,e))continue;
        b.dead=true; e.hp--; e.flash=0.1; e.hitReaction();
        if(e.hp<=0) this.kill(e,this.players[b.owner]);
        else{ this.sparkAt(b.x,b.y,e.glowCol,5); Sfx.hitEnemy(); }
      }
    for(const p of this.players){
      if(p.dead||p.inv>0) continue;
      // graze: near-miss refreshes combo and pays a small bonus (risk/reward)
      for(const b of this.enemyBullets) if(!b.grazed&&!hit(b,p)){
        const dx=b.x-p.x,dy=b.y-p.y,gr=p.r+b.r+14;
        if(dx*dx+dy*dy<gr*gr){
          const S=this.vs?p:this; b.grazed=true; if(S.combo>0) S.comboT=COMBO_WIN;
          const pts=25*S.mult; S.score+=pts;
          this.sparkAt(p.x,p.y,P.goldGl,4); this.pops.push(new ScorePop(p.x,p.y-24,pts));
        }
      }
      let struck=false;
      for(const b of this.enemyBullets) if(!b.dead&&hit(b,p)){ b.dead=true; this.hurt(p); struck=true; break; }
      if(struck) continue;
      for(const e of this.enemies) if(!e.dead&&hit(e,p)){      // ramming hurts both sides; it is not a free kill
        e.hp-=3; e.flash=0.1; if(e.hp<=0) this.kill(e,p); this.hurt(p); break;
      }
    }
  }

  update(dt){
    this.time+=dt;
    this.banner=Math.max(0,this.banner-dt);
    this.shake=Math.max(0,this.shake-dt*35);
    this.hurtAlpha=Math.max(0,this.hurtAlpha-dt*2.8);
    for(const S of this.vs?this.players:[this]) if(S.combo>0){ S.comboT-=dt; if(S.comboT<=0){ S.combo=0; S.mult=1; } }
    for(const t of this.toasts) t.life-=dt;
    this.toasts=this.toasts.filter(t=>t.life>0);
    let alive=0;
    for(const p of this.players){
      if(p.dead) continue; alive++;
      for(const k in p.pw) if(p.pw[k]>0){ p.pw[k]-=dt; if(p.pw[k]<=0){ p.pw[k]=0; this.expire(k,p); } }
      p.update(dt,this);
    }
    if(!alive) this.overT+=dt;
    this.updateWaves(dt);
    for(const list of [this.bullets,this.enemyBullets,this.enemies,this.particles,this.sparks,this.flashes,this.pops,this.powerups])
      for(const o of list) o.update(dt,this);
    if(alive) this.collide();
    for(const k of ['bullets','enemyBullets','enemies','particles','sparks','flashes','pops','powerups'])
      compact(this[k],k==='particles'?POOL.p:k==='sparks'?POOL.s:null);
  }

  draw(g){
    g.save();
    if(this.shake>0.3){
      const s=this.shake;
      g.translate(rand(-1,1)*s*(RM?0.25:1),rand(-1,1)*s*0.6*(RM?0.25:1));
    }
    for(const e of this.enemies)      e.draw(g);
    for(const u of this.powerups)     u.draw(g);
    for(const b of this.bullets)      b.draw(g);
    for(const b of this.enemyBullets) b.draw(g);
    for(const p of this.players) if(!p.dead){
      p.draw(g,this.time);
      const blink=k=>p.pw[k]>2||Math.floor(this.time*10)%2;
      if(p.pw.shield>0&&blink('shield')){
        g.globalAlpha=0.55+0.25*Math.sin(this.time*8);
        withGlow(g,PW.shield.col,14,()=>{g.strokeStyle=PW.shield.col;g.lineWidth=2;g.beginPath();g.arc(p.x,p.y-2,25,0,6.283);g.stroke();});
        g.globalAlpha=1;
      }
      const dot=(x,y,c)=>withGlow(g,c,10,()=>{g.fillStyle=c;g.beginPath();g.arc(x,y,2.6,0,6.283);g.fill();});
      if(p.pw.rapid>0&&blink('rapid')){dot(p.x-10,p.y-6,PW.rapid.col);dot(p.x+10,p.y-6,PW.rapid.col);}
      if(p.pw.triple>0&&blink('triple')) dot(p.x,p.y-21,PW.triple.col);
    }
    for(const f of this.flashes) f.draw(g);
    g.globalCompositeOperation='lighter';
    for(const p of this.particles) p.draw(g);
    for(const s of this.sparks)    s.draw(g);
    g.globalCompositeOperation='source-over';
    g.globalAlpha=1;
    for(const p of this.pops) p.draw(g);
    g.restore();

    if(this.hurtAlpha>0.01){
      const vg=g.createRadialGradient(W/2,H/2,H*0.18,W/2,H/2,H*0.72);
      vg.addColorStop(0,'rgba(0,0,0,0)');
      vg.addColorStop(1,`rgba(180,40,20,${this.hurtAlpha})`);
      g.fillStyle=vg; g.fillRect(0,0,W,H);
    }
    this._drawHud(g);
  }

  _drawHud(g){
    g.fillStyle='rgba(138,168,196,0.18)'; g.fillRect(0,44,W,1);
    if(this.vs){
      txt(g,String(this.players[0].score).padStart(7,'0'),16,33,18,P.blueGl,'left','600');
      txt(g,String(this.players[1].score).padStart(7,'0'),W-16,33,18,P.pinkGl,'right','600');
    } else txt(g,String(this.score).padStart(7,'0'),16,33,18,P.cold,'left','500');
    if(this.wave>0) txt(g,`WAVE  ${this.wave}`,W/2,33,12,P.steel,'center','500');
    if(this.vs) this.players.forEach((p,j)=>{ for(let i=0;i<p.lives;i++){
      const cx=j?W-22-i*14:22+i*14;
      withGlow(g,p.glow,6,()=>{ g.fillStyle=p.col; g.beginPath(); g.moveTo(cx,50); g.lineTo(cx+5,62); g.lineTo(cx,59); g.lineTo(cx-5,62); g.closePath(); g.fill(); });
    } });
    else for(let i=0;i<this.lives;i++){
      const cx=W-18-i*22;
      withGlow(g,P.blueGl,8,()=>{
        g.fillStyle=P.blue; g.beginPath();
        g.moveTo(cx,14); g.lineTo(cx+8,36); g.lineTo(cx,30); g.lineTo(cx-8,36);
        g.closePath(); g.fill();
      });
    }
    for(const [S,x,al,y] of this.vs?[[this.players[0],16,'left',84],[this.players[1],W-16,'right',84]]:[[this,16,'left',62]]){
      if(S.combo<=0) continue;
      txt(g,`COMBO ${S.combo}   x${S.mult}`,x,y,12,S.mult>1?P.goldGl:P.steel,al,'600');
      const bx=al==='left'?x:x-90; g.fillStyle='rgba(138,168,196,0.2)'; g.fillRect(bx,y+6,90,3);
      g.fillStyle=P.gold; g.fillRect(bx,y+6,90*clamp(S.comboT/COMBO_WIN,0,1),3);
    }
    let rowL=0,rowR=0;
    for(const p of this.players) for(const k of ['shield','rapid','triple']){
      const t=p.pw[k]; if(!(t>0)) continue;
      const left=this.vs&&p.id===0, y=(this.vs?108:66)+(left?rowL++:rowR++)*26, d=PW[k];
      g.globalAlpha=(t<2&&Math.floor(this.time*8)%2)?0.35:1;
      g.save(); g.translate(left?22:W-22,y); glyph(g,k,d.col,7); g.restore();
      if(this.coop) txt(g,'P'+(p.id+1),W-96,y+4,11,p.glow,'right','700');
      txt(g,t.toFixed(1)+'s',left?38:W-38,y+4,11,d.col,left?'left':'right','600');
      g.fillStyle='rgba(138,168,196,0.2)'; g.fillRect(left?40:W-90,y+9,52,2);
      g.fillStyle=d.col; g.fillRect(left?40:W-90,y+9,52*clamp(t/d.dur,0,1),2);
      g.globalAlpha=1;
    }
    this.toasts.forEach((t,i)=>{
      g.globalAlpha=clamp(t.life*2,0,1);
      txt(g,t.s,W/2,H*0.22+i*22,14,t.col,'center','700');
    });
    g.globalAlpha=1;
    if(this.banner>0&&!this.allDead()){
      const fade=Math.min(1,this.banner)*Math.min(1,(2.4-this.banner)*3);
      g.globalAlpha=Math.max(0,fade);
      txt(g,`WAVE  ${this.bannerWave}`,W/2,H/2-10,38,P.cold,'center','700');
      txt(g,'─────────────────',W/2,H/2+10,11,P.steel);
      txt(g,this.bannerSub,W/2,H/2+34,12,P.goldGl,'center','500');
      g.globalAlpha=1;
    }
  }
}


const canvas=makeCanvas(W,H),ctx=canvas.getContext('2d');let world=new World('solo'),stars=new Starfield(),acc=0, status=null;
world.startWave();
return {canvas,step(dt,mask,edges){
 Input.set(mask);
 acc+=Math.min(dt,.1);let n=0;while(acc>=1/60&&n++<7){if(!status){world.update(1/60);stars.update(1/60,1);if(world.allDead())status='lose';if(world.wave>=7&&world.cleared)status='win';}acc-=1/60;}
 ctx.fillStyle=P.void;ctx.fillRect(0,0,W,H);stars.draw(ctx);
 world.draw(ctx);
 ctx.fillStyle='rgba(6,7,15,.6)';ctx.fillRect(0,H-18,W,18);
 txt(ctx,'D-PAD MOVE  ·  A FIRE  ·  CLEAR 7 WAVES',W/2,H-5,12,P.cold);
},get status(){return status},inspect(){return {score:world.score,wave:world.wave,lives:world.lives,player:[world.players[0].x,world.players[0].y],bullets:world.bullets.length,enemies:world.enemies.length}},release(){Input.set(0)},dispose(){this.release()}};
}
