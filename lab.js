import * as T from 'three';
import {makeHardware} from './hardware.js';
import {connect,direction} from './inputs.js';
import {FirmwareDisplay} from './emulator-display.js';

const $=q=>document.querySelector(q);
const list=[
 ['bench','Workbench','Everything on the bench'],
 ['shells','Enclosure','Start with the shell','Smoked teal on the back, clear on the front. Four corner posts keep the two halves aligned.','72 × 138 mm concept'],
 ['buttons','Switches','Under the buttons','The directional rocker and the amber buttons sit above a separate input circuit.','Three switch positions'],
 ['display','Display','A window in color','Seat the screen behind the raised lip. Each game keeps the proportions of its original picture.','360 × 270 pixels'],
 ['power','Power','Fit the regulator','The small board sits above the charging port at the bottom of the case.','Power module · P-24'],
 ['battery','Battery','Fill the lower bay','The battery slips into the back. Its flat shape leaves space for the switches in front.','Foil pouch'],
 ['logic','Logic','Follow the traces','Gold contacts line both edges of the logic board. Look for the small square processor at the center.','Logic module · CC-81'],
 ['wiring','Wiring','Connect the screen','The amber ribbon links the display to the electronics on the opposite side.','Flexible ribbon'],
 ['test','Screen test','First light','The cartridge selector wakes up. Check the four corners of the picture before the halves meet.','4:3 color display'],
 ['seal','Finish','A finishing touch','The halves meet along the outer seam. Scroll a little further to reveal the GAME OVER sticker on the back.','GAME OVER'],
 ['finished','Console','Made of parts. Full of life.','Select Play, then use the D-pad and Start. Press Up from the first row for music and settings.']
];
const stage=$('.stage'),canvas=$('canvas'),dialog=$('dialog');
const pages=list.map(([id,label,title,copy,spec],i)=>{
 const section=document.createElement('section');section.id=id;
 section.innerHTML='<article>'+(i?'<span class="eyebrow">'+String(i).padStart(2,'0')+' / '+label.toUpperCase()+'</span>':'')+'<h2>'+title+'</h2>'+(copy?'<p>'+copy+'</p>':'')+(spec?'<small>'+spec+'</small>':'')+'</article>';
 $('main').append(section);
 const link=document.createElement('a');link.href='#'+id;link.textContent=String(i).padStart(2,'0')+' / '+label;link.onclick=()=>dialog.close();$('dialog nav').append(link);
 return section;
});
$('#finished article').insertAdjacentHTML('beforeend','<div><button class="key" id="play">PLAY</button><a href="#bench">Build again</a><a href="arcade.html">Arcade</a></div>');
let index=-1,phase=0,playing=false;
const jump=i=>pages[Math.max(0,Math.min(10,i))].scrollIntoView();
$('#steps').onclick=()=>dialog.showModal();
$('#prev').onclick=()=>jump(index-1);
$('#next').onclick=()=>jump(index+1);
function start(){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(1.75,devicePixelRatio));
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,1500);
 camera.position.z=600;
 const sun=new T.DirectionalLight(0xffefd4,2.45);sun.position.set(-50,90,110);
 const edge=new T.DirectionalLight(0xa9f3ff,1.55);edge.position.set(120,65,30);
 scene.add(sun,edge,new T.HemisphereLight(0xfff5f2,0xadaed4,1.92));
 const lcd=document.createElement('canvas');lcd.width=360;lcd.height=270;
 const map=new T.CanvasTexture(lcd);map.colorSpace=T.SRGBColorSpace;map.minFilter=map.magFilter=T.NearestFilter;map.generateMipmaps=false;
 const display=new FirmwareDisplay(lcd.getContext('2d'),map);
 const kit=makeHardware(scene,map);
 let yaw=0,pitch=0,dirty=true,last=0,stamp=0;
 const focus=()=>canvas.focus({preventScroll:true});
 const input=connect(canvas,display,()=>phase>9.95,()=>play(false));
 function play(on){
  playing=on;document.body.classList.toggle('play',on);$('#help').open=false;
  yaw=pitch=0;input.reset();dirty=true;
  if(on)focus();else if(index===10)$('#play').focus({preventScroll:true});
 }
 $('#play').onclick=()=>play(true);$('#close').onclick=()=>play(false);
 $('#tidy').onclick=()=>{kit.pieces.forEach(p=>p.slide=[0,0]);$('output').hidden=true;dirty=true};
 function scroll(){
  const value=(scrollY-pages[0].offsetTop)/pages[0].offsetHeight;
  phase=T.MathUtils.clamp(value,0,10);
  const next=value<-.47?-1:Math.round(phase);
  dirty=true;
  if(playing&&phase<9.95)play(false);
  if(next===index)return;
  index=next;input.reset();
  document.body.classList.toggle('lab',index>=0);
  document.body.classList.toggle('bench',index===0);
  document.body.classList.toggle('final',index===10);
  $('#help').open=false;$('output').hidden=true;yaw=pitch=0;
  if(index<0)return;
  $('#steps').textContent=list[index][1].toUpperCase()+' ☰';
  $('footer span').textContent=String(index).padStart(2,'0')+' / 10';
  $('progress').value=index;
 }
 addEventListener('scroll',scroll,{passive:true});addEventListener('resize',scroll);scroll();
 if(location.hash&&list.some(r=>'#'+r[0]===location.hash))$(location.hash).scrollIntoView({behavior:'instant'});
 scroll();
 const ray=new T.Raycaster(),pos=new T.Vector2(),drags=new Map();
 const trace=e=>{
  const r=canvas.getBoundingClientRect();
  pos.x=2*(e.clientX-r.x)/r.width-1;pos.y=1-2*(e.clientY-r.y)/r.height;
  ray.setFromCamera(pos,camera);
 };
 const pick=objects=>ray.intersectObjects(objects,true).find(hit=>hit.object.parent.visible);
 canvas.onpointerdown=e=>{
  if(phase>.1&&phase<9.95)return;
  trace(e);canvas.setPointerCapture(e.pointerId);
  const drag={x:e.clientX,y:e.clientY,a:yaw,b:pitch};
  if(index===0){
   const hit=pick(kit.pieces.map(p=>p.o));if(!hit)return;
   const part=hit.object.parent.userData.part;
   $('output').textContent=part.label;$('output').hidden=false;
   drag.part=part;drag.origin=part.slide;
  }else{
   focus();
   const hit=pick(kit.keys);
   if(hit&&Math.cos(yaw)>.1){
    const cap=hit.object.parent;
    const local=cap.worldToLocal(hit.point.clone());
    input.set(e.pointerId,cap.userData.bit||direction(local.x,local.y));dirty=true;return;
   }
   drag.uv=pick([kit.glass])?.uv;
  }
  drags.set(e.pointerId,drag);
 };
 canvas.onpointermove=e=>{
  const d=drags.get(e.pointerId);if(!d)return;
  const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(d.part){
   const scale=(camera.right-camera.left)/canvas.clientWidth;
   d.part.slide=[d.origin[0]+dx*scale,d.origin[1]-dy*scale];
  }else{
   yaw=d.a+dx*.013;pitch=T.MathUtils.clamp(d.b+dy*.009,-1.25,1.25);
  }
  dirty=true;
 };
 function end(e){
  const d=drags.get(e.pointerId);
  if(d?.uv&&e.type==='pointerup'&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)display.openMusic(d.uv.x*360,(1-d.uv.y)*270);
  drags.delete(e.pointerId);input.set(e.pointerId,0);dirty=true;
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=end;
 new ResizeObserver(()=>{dirty=true}).observe(stage);
 function loop(now){
  requestAnimationFrame(loop);
  if(index<0||document.hidden)return;
  const power=phase>7.68;
  if(!dirty&&!power&&now-stamp<600)return;
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
  if(dirty)renderer.setSize(w,h,false);
  const mobile=innerWidth<=760,open=1-T.MathUtils.smoothstep(phase,8.1,9.1);
  const bench=1-T.MathUtils.smoothstep(phase,0,1);
  const needW=T.MathUtils.lerp(playing?95:118,208,open);
  const height=Math.max(T.MathUtils.lerp(playing?156:170,mobile?355:252,bench),T.MathUtils.lerp(needW,mobile?266:417,bench)*h/w);
  camera.top=height/2;camera.bottom=-camera.top;camera.right=height*w/h/2;camera.left=-camera.right;camera.updateProjectionMatrix();
  if(phase<9.95&&display.mode==='game'){input.reset();display.exit()}
  display.tick(Math.min(.05,(now-last)/1000),power);
  kit.layout(phase,mobile,display.mask);
  kit.frame.rotation.y+=yaw;kit.frame.rotation.x+=pitch;
  renderer.render(scene,camera);last=stamp=now;dirty=false;
 }
 document.fonts.ready.then(()=>dirty=true);
 requestAnimationFrame(loop);
}
try{start()}catch(error){console.error(error);$('aside').hidden=false}
