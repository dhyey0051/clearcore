import * as T from 'three';
import {RoundedBoxGeometry} from './vendor/addons/geometries/RoundedBoxGeometry.js';
import {clearcoreKit} from './clearcore-geometry.js';
import {INPUT} from './games/support.js';

const ink=0x11262d, brass=0xefbc69, steel=0xb0bbc3, pcb=0x135046;
const paint=(color,metalness=0)=>new T.MeshStandardMaterial({color,metalness,roughness:.39});
function put(group,geometry,material,x=0,y=0,z=0){
 const mesh=new T.Mesh(geometry,material.isMaterial?material:paint(material));
 mesh.position.set(x,y,z);group.add(mesh);return mesh;
}
function bar(g,x,y,z,w,h,d,c){
 const radius=Math.min(w,h,d)*.18;
 return put(g,radius>.17?new RoundedBoxGeometry(w,h,d,2,Math.min(1,radius)):new T.BoxGeometry(w,h,d),c,x,y,z);
}
function disc(g,x,y,z,r,d,c){
 return put(g,new T.CylinderGeometry(r,r,d,28).rotateX(Math.PI/2),c,x,y,z);
}
function print(g,title,x,y,z,w,h,back=false){
 const cv=document.createElement('canvas');cv.width=512;cv.height=112;
 const pen=cv.getContext('2d');pen.font='bold 82px monospace';pen.fillStyle='#ffedc9';pen.textAlign='center';pen.fillText(title,256,85,494);
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
 const tag=put(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z);
 tag.rotation.y=back?Math.PI:0;tag.renderOrder=5;
}
function board(g,w,h,code){
 bar(g,0,0,0,w,h,1.3,pcb);
 for(let side of [-1,1]){
  for(let i=0;i<Math.floor((h-3)/3);i++){
   const x=side*(w/2-1.6),y=h/2-2.5-3*i;
   disc(g,x,y,.77,.79,.2,brass);disc(g,x,y,.9,.39,.12,ink);
   bar(g,x*.68,y,.72,Math.abs(x)*.56,.18,.11,0x92ac72);
  }
 }
 const chip=Math.min(13,w*.55,h*.5);
 bar(g,0,0,1.5,chip,chip,1.6,ink);print(g,code,0,0,2.36,chip*.85,2.2);
 for(let side of [-1,1])for(let i=0;i<7;i++)bar(g,side*(chip/2+.66),(i-3)*chip/8,1,1.4,.43,.61,steel);
 if(h>30){
  bar(g,0,18,1.6,17,15,2,paint(steel,.6));
  print(g,'CC  08',0,18,2.7,14,3);
  for(let i=0;i<6;i++){
   bar(g,(i-2.5)*2.6,28,1,1,4,.5,brass);
   bar(g,(i%3-1)*6,-13-6*Math.floor(i/3),1.25,4,3,1.2,i%2?ink:steel);
  }
  for(const x of [-6,6]){
   bar(g,x,-27,1.8,8,6,2.6,steel);bar(g,x,-30,1.8,6,.4,1.6,ink);
  }
 }
}

export function makeHardware(world,screenMap){
 const kit=clearcoreKit(),pieces=[],keys=[],frame=new T.Group();
 world.add(frame);
 function part(label,step,home,bench,phone){
  const o=new T.Group();frame.add(o);
  const p={o,label,step,home:new T.Vector3(...home),bench,phone,slide:[0,0]};
  pieces.push(p);o.userData.part=p;return o;
 }
 const base=part('Rear housing',1,[0,0,-16],[-50,14],[-45,-76]);
 const lid=part('Clear faceplate',1,[0,0,0],[48,14],[45,-76]);
 const resin=new T.MeshPhysicalMaterial({color:0x096a64,roughness:.24,metalness:.02,clearcoat:.83,transparent:true,opacity:.68,depthWrite:false});
 put(lid,kit.geos[0],resin);
 put(base,kit.geos[1],paint(0x155650));
 for(let x of [-26,26])for(let y of [-60,60]){
  for(const [g,z] of [[lid,.22],[base,-.57]]){
   disc(g,x,y,z,2.6,.55,paint(steel,.5));
   for(let k=0;k<2;k++)bar(g,x,y,z+(g===lid?.31:-.31),2.9,.42,.18,ink).rotation.z=k*Math.PI/2+.2;
  }
 }
 for(let i=0;i<5;i++)bar(lid,18,-62+i*1.5,.24,9,.85,.3,ink);
 print(lid,'CLEARCORE',0,49,.4,29,6);
 print(base,'CLEARCORE',0,46,-.51,32,7,true);
 print(base,'CC-01 / REV 04',0,-40,-.51,39,6,true);
 for(const sign of [-1,1])for(let i=0;i<6;i++)bar(base,sign*27,-15-i*4,-.5,7,.85,.34,0x093e41);
 bar(base,0,-69.22,3.6,10,.6,4,steel);bar(base,0,-69.58,3.6,8,.3,2.6,ink);
 const screen=part('Color LCD',3,[0,18,-2],[-146,48],[-63,118]);
 bar(screen,0,0,1.25,62,47.1,2.85,ink);
 const glass=put(screen,new T.PlaneGeometry(60,45),new T.MeshBasicMaterial({map:screenMap,toneMapped:false}),0,0,2.8);
 for(let i=0;i<12;i++)bar(screen,i*1.5-8,-25,.4,.88,4,.25,brass);
 const cpu=part('Logic board',6,[0,26,-11],[130,38],[80,98]);
 board(cpu,29,63,'CC-81');
 const power=part('Power circuit',4,[2,-54,-5.8],[130,-25],[32,50]);
 board(power,22,16,'P-24');
 const cell=part('Battery pack',5,[0,-31,-11],[-145,-26],[-57,49]);
 bar(cell,0,0,0,60,48,4.7,paint(0xadb6b3,.39));
 for(let side of [-1,1])bar(cell,0,side*23,0,60,3,5,brass);
 bar(cell,0,0,2.4,43,22,.3,0x394d51);print(cell,'POWER CELL',0,3,2.6,34,6);print(cell,'CC-01',0,-5,2.6,16,4);
 const pad=part('Input circuit',2,[0,-32,-5.9],[46,-85],[-5,0]);
 bar(pad,0,0,0,60,25,1.28,pcb);
 for(let i=0;i<18;i++){
  const x=-26+i*3;
  bar(pad,x,2,.7,.21,17,.13,0x7ca884);disc(pad,x,10,.82,.49,.21,brass);
 }
 for(const [x,y] of kit.buttons){bar(pad,x,y+32,1.4,6,6,1.46,steel);disc(pad,x,y+32,2.5,1.8,1,ink)}
 bar(pad,0,0,1.1,10,9,.86,ink);print(pad,'IN-8',0,0,1.6,9,2);
 const leads=part('Display ribbon',7,[0,0,-7.4],[-116,-83],[-110,-74]);
 for(let i=0;i<7;i++)bar(leads,i-3,-8,0,.83,37,.33,i%2?0xe49039:0xffbc51);
 const sticker=part('GAME OVER sticker',9,[0,8,-16.42],[142,-75],[24,116]);
 // Mask only the white paper connected to the corner, preserving interior highlights.
 const paper=new T.MeshBasicMaterial({transparent:false,alphaTest:.42,side:T.DoubleSide,visible:false,toneMapped:false});
 put(sticker,new T.PlaneGeometry(47,47),paper);
 new T.ImageLoader().load('./game-over.jpg',source=>{
  const surface=document.createElement('canvas');
  const w=surface.width=source.width,h=surface.height=source.height;
  const ctx=surface.getContext('2d');
  ctx.drawImage(source,0,0);
  const pixels=ctx.getImageData(0,0,w,h),rgba=pixels.data;
  const pending=[0];
  for(let cursor=0;cursor<pending.length;cursor++){
   const p=pending[cursor],i=p*4;
   if(!rgba[i+3]||Math.min(rgba[i],rgba[i+1],rgba[i+2])<202)continue;
   rgba[i+3]=0;
   if(p>=w)pending.push(p-w);
   if(p+w<w*h)pending.push(p+w);
   if(p%w!==0)pending.push(p-1);
   if(p%w!==w-1)pending.push(p+1);
  }
  ctx.putImageData(pixels,0,0);
  paper.map=new T.CanvasTexture(surface);
  paper.map.colorSpace=T.SRGBColorSpace;
  paper.map.anisotropy=4;
  paper.visible=paper.needsUpdate=true;
 });
 const caps=[kit.dpad,kit.a,kit.b,...kit.auxiliaries];
 const coords=[...kit.buttons,...kit.auxPositions];
 for(let i=0;i<caps.length;i++){
  const [x,y]=coords[i],id=['D-pad','A','B','SELECT','START'][i];
  const key=part(id,9.85,[x,y,i>2?.55:1.35],[-84+i*17,-90],[93-i*21,19]);
  key.userData.bit=INPUT[id]||0;keys.push(key);
  for(const layer of caps[i])put(key,layer.geometry,layer.material);
  if(i>2)print(lid,id,x,y-4,.51,12,2.45);
 }
 const mat=new T.Group();frame.add(mat);
 const slab=bar(mat,0,0,-13,.9,.9,2,0x0b534e);
 const lines=[];
 for(let i=-18;i<=18;i++)for(let axis=0;axis<2;axis++){
  const m=bar(mat,axis?0:i*10,axis?i*10:0,-11.92,axis?1:.22,axis?.22:1,.07,i%5===0?0x6ea49a:0x276f69);
  lines.push({m,i,axis});
 }
 const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
 function layout(t,mobile,mask){
  const lift=smooth(t,.05,1),seal=smooth(t,8.05,9);
  const split=lift*(1-seal),turn=smooth(t,8.9,9.28)*(1-smooth(t,9.52,9.94));
  mat.visible=t<1;
  if(mat.visible){
   const w=mobile?248:388,h=mobile?330:228;
   slab.scale.set(w/.9,h/.9,1);
   for(const {m,i,axis} of lines){
    m.visible=Math.abs(i*10)<(axis?h:w)/2;
    m.scale.set(axis?w:1,axis?1:h,1);
   }
   mat.position.y=-lift*370;
  }
  for(const p of pieces){
   const {o,step,home,bench,phone,slide}=p;
   const [u,v]=mobile?phone:bench;
   const key=keys.indexOf(o);
   const f=step===1?lift:smooth(t,step-(key>=0?.28:.82),step);
   const wait=step===1?0:smooth(t,.04,.92)*(1-f);
   const side=o===base||o===cpu||o===cell||o===leads?-1:1;
   const open=side*46*split;
   const z0=o===lid?1:o===base?-9:-6;
   o.position.set(u+slide[0],v+slide[1]-wait*280,z0);
   o.position.lerp(home,f);
   o.position.x+=open*f;
   o.position.z+=Math.sin(f*Math.PI)*(key>=0?27:43);
   o.rotation.set(0,-.14*side*split*f,0);
   const size=1-.998*wait;
   o.scale.setScalar(size);o.visible=size>.015;
   if(o===sticker){
    // Carry the loose decal around the outer edge. Approach the back from behind.
    const take=smooth(t,.02,.65),flip=smooth(t,.6,1.02),land=smooth(t,1.02,1.42);
    o.visible=true;o.scale.setScalar(1);
    o.position.set(u+slide[0],v+slide[1],-11.7).lerp(new T.Vector3(-106,15,39),take);
    o.position.z-=87*flip;
    const sealPoint=new T.Vector3(0,8,-.42).applyQuaternion(base.quaternion).add(base.position);
    o.position.lerp(sealPoint,land);
    o.rotation.set(0,Math.PI*flip+base.rotation.y*land,-.18*(1-flip));
   }
   if(key>=0){
    if(key===0){o.rotation.x+=.12*((mask&2?1:0)-(mask&1?1:0));o.rotation.y+=.12*((mask&16?1:0)-(mask&8?1:0))}
    else if(o.userData.bit&mask)o.position.z-=key>2?.34:.91;
   }
  }
  frame.rotation.set(-.34*(1-lift)-.065*lift,-.13*lift+Math.PI*turn,-.035*lift);
 }
 return {frame,pieces,keys,layout,glass};
}
