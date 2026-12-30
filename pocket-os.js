import {INPUT as K,text} from './games/support.js';
const themes=[['DUSK','#14162e','#ffba42','#95e5ce'],['JADE','#072f2d','#c7fc68','#a7ead2'],['BERRY','#361936','#ff95b2','#ffdfa9'],['ICE','#0a2743','#67eeff','#e3dbff']];
const tracks=['NEON SWITCH','MOON ROUTE','TURBO DAWN','STAR WALTZ','PIXEL FUNK'],key='cc-pocket-v1';
const files=['cc32','cc40','night40','night32','night34.3'];
const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const fill=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
export class Pocket {
 constructor(){
  this.cfg=[0,5,4,0,0,0,0];this.row=0;this.playing=false;
  try{const saved=JSON.parse(localStorage.getItem(key));this.cfg=this.cfg.map((v,i)=>Number.isInteger(saved?.[i])&&saved[i]>=0&&saved[i]<[4,11,11,2,2,2,tracks.length][i]?saved[i]:v)}catch{}
  if(typeof document!=='undefined'&&document.addEventListener){
   document.addEventListener('visibilitychange',()=>{if(document.hidden)this.stop()});
   addEventListener('pagehide',()=>this.stop());
  }
 }
 get colors(){return themes[this.cfg[0]]}
 save(){try{localStorage.setItem(key,JSON.stringify(this.cfg))}catch{}this.sync()}
 sync(){if(this.player){this.player.muted=!!this.cfg[4];this.player.volume=this.cfg[1]/10}}
 stop(){this.playing=false;this.player?.pause()}
 play(){
  if(typeof Audio==='undefined')return;
  if(!this.player){this.player=new Audio();this.player.loop=true}
  if(this.loaded!==this.cfg[6]){this.loaded=this.cfg[6];this.player.src=new URL(files[this.loaded]+'.ogg',import.meta.url).href}
  this.sync();this.playing=true;this.failed=false;
  this.player.play().catch(e=>{if(e.name!=='AbortError'){this.failed=true;this.stop()}});
 }
 click(bit){
  if(typeof AudioContext==='undefined'||this.cfg[5]||!this.cfg[2])return;
  const ac=this.ac??=new AudioContext();if(ac.state==='suspended')ac.resume();
  const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=bit&(K.A|K.START)?810:460;
  o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.006*this.cfg[2],ac.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+.047);o.start();o.stop(ac.currentTime+.05);
 }
 handle(f,e){
  if(!e)return;
  if(e&(K.B|K.SELECT)){f.mode='menu';return}
  const c=this.cfg,d=e&K.LEFT?-1:1,action=e&(K.A|K.START);
  if(f.mode==='music'){
   if(action)this.playing?this.stop():this.play();
   if(e&(K.LEFT|K.RIGHT)){c[6]=(c[6]+d+tracks.length)%tracks.length;if(this.playing)this.play()}
   if(e&(K.UP|K.DOWN)){c[1]=Math.max(0,Math.min(10,c[1]+(e&K.UP?1:-1)));c[4]=0}
  }else{
   if(e&(K.UP|K.DOWN))this.row=(this.row+(e&K.UP?3:1))%4;
   const r=this.row;
   if(action||e&(K.LEFT|K.RIGHT)){
    if(r===0)c[0]=(c[0]+4+d)%4;
    else if(r===3)c[3]^=1;
    else if(action)c[r+3]^=1;
    else{c[r]=Math.max(0,Math.min(10,c[r]+d));c[r+3]=0}
   }
  }
  this.save();
 }
 draw(g,mode){
  const [name,bg,accent,fg]=this.colors,c=this.cfg;
  fill(g,0,0,360,270,bg);
  const line=(s,y,col=fg,n=2)=>text(g,s,180,y,n,col,'center');
  if(mode==='music'){
   line('MUSIC  0'+(c[6]+1)+'/05',14,accent,3);
   for(let i=0;i<17;i++){let h=this.playing&&!c[4]&&c[1]?12+Math.round(13*(1+Math.sin(i*2+(calm?.matches?0:performance.now()/150)))):6;fill(g,81+12*i,92-h,7,h,i%2?fg:accent)}
   line(tracks[c[6]],108,fg,3);line(this.failed?'RETRY':this.playing?'A  PAUSE':'A  PLAY',147,accent);
   line('L/R TRACK   U/D VOL '+(c[4]?'OFF':c[1]),186);line('B  BACK',236);
  }else{
   line('SETTINGS',14,accent,3);
   ['THEME','MUSIC','SFX','CRT'].forEach((s,i)=>{
    let y=57+i*39,active=i===this.row;
    if(active)fill(g,14,y-9,332,32,accent);
    text(g,s,25,y,2,active?bg:fg);text(g,[name,c[4]?'MUTED':c[1]+'/10',c[5]?'MUTED':c[2]+'/10',c[3]?'ON':'OFF'][i],330,y,2,active?bg:fg,'right')
   });
   line('L/R CHANGE   B BACK',220);line(this.row===1||this.row===2?'A MUTE / UNMUTE':'A CHANGE',245,accent);
  }
 }
}
export function utility(g,x,y,gear,active,colors,playing=false){
 const [,bg,accent,fg]=colors;
 fill(g,x,y,140,136,active?accent:'#355463');fill(g,x+5,y+5,130,126,bg);
 if(!gear){
  const edge=active?'#ffbe57':'#79dccb',shell=active?'#db6549':'#357482';
  fill(g,x+8,y+8,124,120,shell);fill(g,x+8,y+8,124,4,edge);
  fill(g,x+16,y+17,108,79,bg);
  // Stepped vinyl silhouette and a contrasting, offset pair of eighth notes.
  for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++){
   const r=i*i+j*j;if(r>88)continue;
   fill(g,x+57+4*i,y+54+4*j,4,4,r<=3?bg:r<=17?'#ff7958':r>73?edge:r>48&&r<56?'#516187':'#242641');
  }
  for(const [u,v] of [[55,63],[83,55]]){
   fill(g,x+u,y+v,16,12,'#ffda77');fill(g,x+u-4,y+v+4,16,8,'#ffda77');
   fill(g,x+u+10,y+v-29,6,33,'#fff4ce');
  }
  for(let j=0;j<4;j++)fill(g,x+65+j*8,y+33-j*2,8,9,'#fff4ce');
  if(playing){for(let i=0;i<4;i++){const h=calm?.matches?10+i*3:8+4*((i+Math.floor(performance.now()/180))%4);fill(g,x+94+6*i,y+90-h,4,h,'#a7ffbb')}}
  else for(let j=0;j<5;j++)fill(g,x+101+3*j,y+70+2*j,3,18-4*j,edge);
  text(g,'MUSIC',x+70,y+105,2,'#fff5d2','center');return;
 }
 const rows=['.....###.....','.....###.....','.##.#####.##.','.###########.','..###...###..','####.....####','####.....####','####.....####','..###...###..','.###########.','.##.#####.##.','.....###.....','.....###.....'];
 rows.forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='#')fill(g,x+31+i*6,y+15+j*6,6,6,active?accent:fg)}));
 text(g,gear?'SETTINGS':'MUSIC',x+70,y+105,2,active?accent:fg,'center')
}
