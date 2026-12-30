import {Pocket,utility} from './pocket-os.js';
// Clearcore Arcade OS — isolated, direct CanvasTexture game launcher.
// Assembly contract: constructor(ctx, texture), hold(bit,on), release(), tick(dt,on), mask.
import { INPUT, text } from './games/support.js';
import { createEmbervale } from './games/embervale.js';
import { createMoto } from './games/moto.js';
import { createSnake } from './games/snake.js';
import { createNebula } from './games/nebula.js';
import { createDungeon } from './games/dungeon.js';
import { createBreakout } from './games/breakout.js';
import { createDoom } from './doom-cartridge.js';
const W=360,H=270,P={bg:'#10212d',panel:'#172f3c',line:'#385967',muted:'#91b6b3',soft:'#c8ddc6',ink:'#f8e7bc',mint:'#77cfb6',gold:'#efc078',orange:'#e8875b'};
export const CARTRIDGES=Object.freeze([
 {id:'embervale',title:'EMBERVALE',genre:'ADVENTURE',credit:'N. A. FERREIRA',color:'#ace083',create:createEmbervale,controls:'A TALK/HIT  B ITEM',hint:'FIND THE VERDANT CROWN'},
 {id:'moto',title:'APEX RUN',genre:'RACING',credit:'JAKE GORDON / CLEARCORE',color:'#e9af6e',create:createMoto,controls:'A GAS  B BRAKE  D-PAD',hint:'RACE TWO LAPS'},
 {id:'snake',title:'SNAKE',genre:'ARCADE',credit:'ADRIANOV',color:'#92ce72',create:createSnake,controls:'D-PAD TURN',hint:'GROW WITHOUT CRASHING'},
 {id:'nebula',title:'NEBULA 9',genre:'SHOOTER',credit:'CODERIZZER',color:'#91b6ef',create:createNebula,controls:'D-PAD MOVE  A FIRE',hint:'SURVIVE SEVEN WAVES'},
 {id:'dungeon',title:'DUNGEON',genre:'ACTION',credit:'SUMAN KAYAL',color:'#dd9ace',create:createDungeon,controls:'D-PAD MOVE  A FIRE  B SWAP',hint:'FIND THE EXIT PORTAL'},
 {id:'breakout',title:'BREAKOUT',genre:'BRICK ARCADE',credit:'TOIVJON',color:'#f1c16f',create:createBreakout,controls:'LEFT/RIGHT  A LAUNCH',hint:'CLEAR THE BRICKS'},
 {id:'doom',title:'CIRCUIT LAB',genre:'DOOM ENGINE',credit:'ID SOFTWARE / CHOCOLATE DOOM',color:'#e9966c',create:createDoom,controls:'D-PAD MOVE  A FIRE  B USE',hint:'BONUS / EXPLORE 3 LAB MAPS'},
]);
const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.max(0,Math.round(w)),Math.max(0,Math.round(h)))};
function frame(g,x,y,w,h,col){rect(g,x,y,w,1,col);rect(g,x,y+h-1,w,1,col);rect(g,x,y,1,h,col);rect(g,x+w-1,y,1,h,col)}
// Original cartridge artwork on a 24 x 17 logical grid.
function tileIcon(g,id,x,y,s=2){
 const p=(a,b,w,h,c)=>rect(g,x+a*s,y+b*s,w*s,h*s,c);
 const ink='#141529',ivory='#fff5c9',gold='#ffbc42',red='#ff534a',ice='#68efff';
 function sprite(X,Y,rows,colors){rows.forEach((row,j)=>[...row].forEach((k,i)=>{if(colors[k])p(X+i,Y+j,1,1,colors[k])}))}
 p(0,0,24,17,ink);
 if(id==='embervale'){
  p(0,0,24,17,'#157064');p(0,0,24,8,'#54bec0');p(0,12,24,5,'#97bd56');
  for(const i of [0,4,17,21]){p(i,3,3,10,'#114344');p(i+1,1,1,9,'#176253')}
  sprite(6,1,['.....gggg....','....gggggg...','...gggggggg..','..gGGGGGGGG..','...kffffkf..w','...kfkkfkf..w','...kffffff..w','....rrrrr..ww','..rrggggg..ww','.rrkggGgg.yyy','..fkkykkk..y.','...gggggg..f.','...kk..kk....','..kkk..kkk...'],{g:'#308e54',G:'#c2ed52',f:'#ffca87',k:ink,r:red,y:gold,w:ivory});
 }else if(id==='moto'){
  p(0,0,24,12,'#dc6856');p(0,7,24,5,'#ffa351');p(17,1,5,5,ivory);p(0,12,24,5,'#51506b');
  for(const i of [2,16])sprite(i,9,['.kkkk.','kkwwkk','kwkkwk','kwkkwk','kkwwkk','.kkkk.'],{k:ink,w:ivory});
  sprite(3,2,['.........www.....','........wwwww....','........wkkkk....','......kkkw.......','.....kbbkkk..rr..','rrr.kkbbb..krwwr.','.rrrrrrrrrrrrrrr.','...kkkkkrrr..k...','..k..kgggr....k..','.k...kkkk......k.','..wwwwwww........'],{k:ink,r:'#d72242',w:ivory,b:'#117893',g:gold});
  p(0,16,7,1,ivory);p(12,16,7,1,ivory);
 }else if(id==='snake'){
  p(0,0,24,17,'#0c4541');for(let j=0;j<17;j+=4)for(let i=0;i<24;i+=4)p(i,j,2,2,'#18554b');
  for(const [a,b,w,h] of [[2,3,3,11],[4,11,10,3],[11,5,3,7],[12,4,5,3]])p(a,b,w,h,'#86da47');
  p(14,3,5,5,'#d7f758');p(17,4,1,2,ink);p(19,6,2,1,red);p(20,11,3,3,red);p(21,10,1,1,ivory);
 }else if(id==='nebula'){
  p(0,0,24,17,'#231e56');for(let i=0;i<19;i++)p(i*7%24,i*11%17,1,1,'#a4a5ff');
  sprite(5,1,['......w......','.....www.....','.....wcw.....','....wcccw....','....wcbcW....','..r.wwwww.r..','..rwwrrrwwr..','.wwwwrrrwwww.','wwwbbwwwbbwww','wrb..bbb..brw','r...r...r...r','....y.r.y....','......y......','......r......'],{w:ivory,W:ivory,c:ice,b:'#477aea',r:'#ff527d',y:gold});
 }else if(id==='dungeon'){
  p(0,0,24,17,'#574778');for(let j=0;j<16;j+=4)for(let i=(j%8?3:0);i<20;i+=6)p(i,j,5,3,'#8773a2');
  p(6,6,12,11,ink);p(8,4,8,2,ink);p(10,3,4,1,ink);
  for(const i of [2,19]){p(i,7,2,5,ink);p(i-1,5,4,3,red);p(i,4,2,3,gold);p(i,6,2,1,ivory)}
  p(9,9,6,6,'#b5363d');p(9,11,6,1,gold);p(11,11,2,2,ivory);p(10,8,4,1,gold);
 }else if(id==='doom'){
  p(0,0,24,17,'#481e38');for(let i=0;i<12;i++){p(i*2,0,1,2+i%4,'#a53c39');p(i*2,14-i%3,1,3+i%3,'#ff6031')}
  sprite(5,2,['r...........r','rr..wwwww..rr','.rrwwwwwwwrr.','.ywwwwwwwwwy.','..wwwwwwwww..','..wkkwwwkkw..','..wrrrtrrrw..','..wwwwkwwww..','...wwkkkww...','....wwwww....','....wkwkw....'],{r:red,w:'#ffd385',t:gold,k:ink,y:gold});
 }else{
  p(0,0,24,17,'#142856');for(let i=0;i<5;i++)for(let j=0;j<4;j++)if(!(i===3&&j>=2))p(2+i*4,2+j*2,3,1,[red,gold,'#5ee293',ice][j]);
  p(14,10,2,2,ivory);p(11,13,2,1,'#6990bc');p(6,14,9,2,ice);p(6,14,2,2,red);p(13,14,2,2,red);
 }
}
function fitCanvas(dst,src){
 if(!src)return;const g=dst;g.imageSmoothingEnabled=false;
 const ratio=Math.min(W/src.width,H/src.height),dw=Math.round(src.width*ratio),dh=Math.round(src.height*ratio),x=Math.floor((W-dw)/2),y=Math.floor((H-dh)/2);
 rect(g,0,0,W,H,'#0a161f');g.drawImage(src,x,y,dw,dh);
}
export class FirmwareDisplay {
 constructor(ctx,texture){this.os=new Pocket();this.ctx=ctx;this.texture=texture;this.mask=0;this.edges=0;this.on=false;this.ready=true;this.selected=0;this.mode='menu';this.cartridge=null;this.age=0;this.pauseChoice=0;this.error=null;this.clear();}
 clear(){rect(this.ctx,0,0,W,H,'#10212a');this.texture.needsUpdate=true;}
 hold(bit,on){if(on&&this.mode!=='game'&&!(this.mask&bit))this.os.click(bit);const old=this.mask;if(on){this.mask|=bit;this.edges|=bit&~old}else this.mask&=~bit;}
 release(){this.mask=0;this.edges=0;this.cartridge?.release?.();}
 exit(){this.os.stop();this.cartridge?.dispose?.();this.cartridge=null;this.mode='menu';this.error=null;this.pauseChoice=0;}
 start(){this.exit();try{this.cartridge=CARTRIDGES[this.selected].create();this.mode='game';this.cartridge.step(0,0,0);}catch(e){this.mode='error';this.error=String(e?.message||e).slice(0,80);console.warn('Clearcore cartridge failed',CARTRIDGES[this.selected].id,this.error);}}
 move(e){
  let i=this.selected;
  if(i>=7){
   if(e&(INPUT.LEFT|INPUT.RIGHT))i=i===7?8:7;
   if(e&INPUT.UP)i=6;
   if(e&INPUT.DOWN)i=i-7;
  }else{
   if(e&(INPUT.LEFT|INPUT.RIGHT))i=i===6?6:i^1;
   if(e&INPUT.UP)i=i===6?4:i>=2?i-2:i+7;
   if(e&INPUT.DOWN)i=i===6?7:Math.min(6,i+2);
  }
  this.selected=i;
 }
 openMusic(x,y){
  if(this.mode!=='menu'||this.selected<7||x<194||x>=334||y<44||y>=180)return false;
  this.selected=8;this.mode='music';this.os.click(INPUT.A);return true;
 }
 drawMenu(){
  const c=this.ctx, page=this.selected>=7?2:this.selected>=4?1:0,[,bg,gold,mint]=this.os.colors;
  rect(c,0,0,W,H,bg);
  if(page===2){utility(c,26,44,true,this.selected===7,this.os.colors);utility(c,194,44,false,this.selected===8,this.os.colors,this.os.playing);text(c,'A OPEN   B GAMES',180,199,2,mint,'center')}
  for(let i=page*4;i<Math.min(7,page*4+4);i++){
   const active=i===this.selected,x=i===6?108:24+i%2*168,y=12+Math.floor((i%4)/2)*116;
   rect(c,x-5,y-5,154,112,active?gold:'#345062');
   rect(c,x-2,y-2,148,106,'#0c1121');
   tileIcon(c,CARTRIDGES[i].id,x,y,6);
   if(active)for(const dx of [-1,1])for(const dy of [-1,1]){
    const a=x+72+dx*78,b=y+51+dy*57;
    rect(c,a-(dx>0?17:0),b-2,18,5,'#fff8d5');rect(c,a-2,b-(dy>0?15:0),5,16,'#fff8d5');
   }
  }
  for(let i=0;i<2;i++)rect(c,136+i*22,249,17,9,i===page?gold:'#567084');
  const util=page===2?gold:mint;
  for(let i=0;i<8;i++){let a=i*Math.PI/4;rect(c,190+Math.cos(a)*7,252+Math.sin(a)*7,4,4,util)}
  rect(c,186,248,12,12,util);rect(c,189,251,6,6,bg);
  rect(c,214,244,4,15,util);rect(c,207,255,9,7,util);rect(c,218,244,6,4,util);
  for(let j=0;j<3;j++){rect(c,115+j*3,255-j*3,18-j*6,3,mint);rect(c,228+j*3,248+j*3,18-j*6,3,mint)}
  text(c,'D-PAD',14,246,2,mint);text(c,page===2?'OPEN':'START',346,246,2,gold,'right');
  const label=CARTRIDGES[this.selected]?.title||['Settings','Music'][this.selected-7];
  if(c.canvas?.setAttribute)c.canvas.setAttribute('aria-label',label+'. D-pad to choose. Up from first row for settings and music. Start to open.');
 }
 drawDetails(){const c=this.ctx,m=CARTRIDGES[this.selected];this.drawMenu();rect(c,18,47,324,182,'#122c39');frame(c,18,47,324,182,P.gold);tileIcon(c,m.id,37,69,4);
 text(c,m.title,151,75,2,P.ink);text(c,m.genre,151,94,1,m.color);text(c,m.hint,35,151,1,P.soft);text(c,m.controls,35,169,1,P.gold);text(c,'START PAUSE / SELECT MENU',35,185,1,P.muted);text(c,'A OR START PLAY  /  B BACK',35,204,1,P.mint);
 }
 overlay(title,lines,options=[]){const g=this.ctx;rect(g,0,0,W,H,'rgba(8,18,28,.8)');rect(g,18,42,324,186,P.panel);frame(g,18,42,324,186,P.gold);text(g,title,180,57,2,P.gold,'center');
 lines.forEach((line,i)=>text(g,line,180,88+i*14,1,P.soft,'center'));
 options.forEach((o,i)=>{const y=126+i*25;if(i===this.pauseChoice){rect(g,55,y-5,250,20,'#3f635e');text(g,'>',67,y,1,P.gold)}text(g,o,180,y,1,i===this.pauseChoice?P.ink:P.muted,'center')});
 }
 tick(dt,on){
  dt=Math.max(0,Math.min(Number(dt)||0,.1));
  if(on!==this.on){this.on=on;this.release();this.exit();this.selected=0;this.age=0;if(!on){this.clear();return;}}
  if(!on)return;
  const e=this.edges;this.edges=0;this.age+=dt;
  try{
   if(this.mode==='menu'){
    this.move(e);
    if(this.selected>=7){if(e&(INPUT.B|INPUT.SELECT))this.selected=0;else if(e&(INPUT.START|INPUT.A))this.mode=this.selected===7?'settings':'music'}
    else if(e&INPUT.START)this.start();else if(e&INPUT.A)this.mode='details';
   }else if(this.mode==='settings'||this.mode==='music'){this.os.handle(this,e);
   }else if(this.mode==='details'){if(e&(INPUT.A|INPUT.START))this.start();else if(e&(INPUT.B|INPUT.SELECT))this.mode='menu';else if(e&(INPUT.UP|INPUT.DOWN|INPUT.LEFT|INPUT.RIGHT)){this.move(e);if(this.selected>=7)this.mode='menu';}}
   else if(this.mode==='game'){
    if(e&INPUT.SELECT){this.exit();}
    else if((e&INPUT.START)&&!this.cartridge?.ownPause){this.mode='pause';this.pauseChoice=0;this.cartridge?.release?.();this.cartridge?.pause?.(true);}
    else{this.cartridge.pause?.(typeof document!=='undefined'&&document.visibilityState==='hidden');this.cartridge.step(dt,this.mask,e);if(this.cartridge.status){this.mode='end';this.pauseChoice=0;this.result=this.cartridge.status;}}
   }else if(this.mode==='pause'){
    if(e&INPUT.UP)this.pauseChoice=(this.pauseChoice+2)%3;if(e&INPUT.DOWN)this.pauseChoice=(this.pauseChoice+1)%3;
    if(e&INPUT.SELECT)this.exit();else if(e&INPUT.B){this.mode='game';this.cartridge?.release?.();this.cartridge?.pause?.(false);}
    else if(e&(INPUT.A|INPUT.START)){if(this.pauseChoice===0){this.mode='game';this.cartridge?.release?.();this.cartridge?.pause?.(false)}else if(this.pauseChoice===1)this.start();else this.exit();}
   }else if(this.mode==='end'){if(e&(INPUT.A|INPUT.START))this.start();else if(e&(INPUT.SELECT|INPUT.B))this.exit();}
   else if(this.mode==='error'&&(e&(INPUT.B|INPUT.SELECT)))this.exit();
  }catch(err){this.mode='error';this.error=String(err?.message||err).slice(0,80);console.warn('Clearcore cartridge runtime',this.error);}
  if(this.mode==='menu')this.drawMenu();
  else if(this.mode==='settings'||this.mode==='music')this.os.draw(this.ctx,this.mode);
  else if(this.mode==='details')this.drawDetails();
  else if(this.mode==='error'){this.drawMenu();this.overlay('CARTRIDGE ERROR',['RETURN TO THE LIBRARY','B OR SELECT TO RETURN']);}
  else {fitCanvas(this.ctx,this.cartridge?.canvas);if(this.mode==='pause')this.overlay('PAUSED',['D-PAD / A TO CHOOSE'],['RESUME','RESTART','CARTRIDGE MENU']);
   if(this.mode==='end')this.overlay(this.result==='win'?'MISSION COMPLETE':'GAME OVER',['A / START TO RETRY','B / SELECT TO RETURN']);}
  if(this.os.cfg[3])for(let y=2;y<H;y+=3)rect(this.ctx,0,y,W,1,'rgba(0,0,12,.17)');
  this.texture.needsUpdate=true;
 }
 inspect(){return {on:this.on,mode:this.mode,selected:this.selected,id:CARTRIDGES[this.selected]?.id,error:this.error,game:this.cartridge?.inspect?.()};}
}
