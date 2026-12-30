// Original Clearcore enclosure and caps, modeled procedurally for the inherited
// millimetre-scale assembly slots. No reference STL, GLB or CAD data is used.
import * as THREE from 'three';
const material=(c,r=.35)=>new THREE.MeshPhysicalMaterial({color:c,roughness:r,metalness:.04,clearcoat:.7,clearcoatRoughness:.29});
function outline(w,h,r,dx=0,dy=0){
 const s=new THREE.Shape(),l=-w/2+dx,b=-h/2+dy,R=w/2+dx,T=h/2+dy;
 s.moveTo(l+r,b);s.lineTo(R-r,b);s.quadraticCurveTo(R,b,R,b+r);s.lineTo(R,T-r);s.quadraticCurveTo(R,T,R-r,T);s.lineTo(l+r,T);s.quadraticCurveTo(l,T,l,T-r);s.lineTo(l,b+r);s.quadraticCurveTo(l,b,l+r,b);return s;
}
function hole(s,w,h,r,x=0,y=0){const p=outline(w,h,r,x,y);s.holes.push(new THREE.Path(p.getPoints(16).reverse()));}
function circularHole(s,x,y,r){const p=new THREE.Path();p.absarc(x,y,r,0,Math.PI*2,true);s.holes.push(p)}
function extrude(s,d,z,r=.45){const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:r>0,bevelSegments:3,bevelThickness:r,bevelSize:r,curveSegments:14,steps:1});g.translate(0,0,z);return g}
function join(geometries){const p=[],n=[],uv=[];for(let g of geometries){if(g.index)g=g.toNonIndexed();if(!g.attributes.normal)g.computeVertexNormals();p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);if(g.attributes.uv)uv.push(...g.attributes.uv.array);else uv.push(...Array.from({length:g.attributes.position.count*2},()=>0));}const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.Float32BufferAttribute(p,3));out.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));out.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));out.computeBoundingSphere();return out}
const BUTTONS=[[-19,-38],[14,-35],[24,-49]];
export const AUX_POS=[[-7,-55],[7,-55]];
function frontShell(){
 // Slightly taller rounded silhouette, large actual rectangular bezel opening.
 const s=outline(72,138,8);
 hole(s,62.4,47.6,2.2,0,18);
 // Two amber controls. Cream D-pad is carried by a broad cruciform cap.
 for(const [i,[x,y]] of BUTTONS.entries())circularHole(s,x,y,i===0?5.2:4.9);
 for(const [x,y] of AUX_POS)hole(s,9.6,4.2,1.5,x,y);
 for(const x of [-26,26])for(const y of [-60,60])circularHole(s,x,y,2.9);
 const face=extrude(s,2.7,-2.9,.35);
 const ring=outline(72,138,8);hole(ring,66.2,132.1,6);
 const rim=extrude(ring,5.8,-8.5,.2);
 const lcdRim=outline(65.6,51,3.8,0,18);hole(lcdRim,62.4,47.6,2.2,0,18);const bezel=extrude(lcdRim,.7,.0,.35);
 const g=[face,rim,bezel];
 for(const x of [-26,26])for(const y of [-60,60]){
  const boss=outline(7.4,7.4,3.65,x,y);circularHole(boss,x,y,2.2);g.push(extrude(boss,5.1,-8.15,.12));
 }
 const lip=outline(71.8,137.8,8);hole(lip,70.7,136.7,7.55);g.push(extrude(lip,.32,-8.43,.07));
 for(const side of [-1,1])for(let i=0;i<5;i++){const rail=outline(2.2,5.2,.9,side*36,-31-i*5);g.push(extrude(rail,5.4,-7.2,.20))}
 return join(g);
}
function rearShell(){
 const base=extrude(outline(72,138,8),2.4,0,.35);
 const ring=outline(72,138,8);hole(ring,66,132,6);
 const rim=extrude(ring,4.96,2.0,.28);
 const g=[base,rim];
 for(const x of [-26,26])for(const y of [-60,60]){const pr=outline(8,8,2.5,x,y);circularHole(pr,x,y,1.75);g.push(extrude(pr,4.1,2,.2))}
 for(let side of [-1,1])for(let i=0;i<5;i++){const rail=outline(2.5,5.3,.9,side*36,-31-i*5);g.push(extrude(rail,5,2,.18))}
 return join(g);
}
function disc(r,d=3,z=0){const g=new THREE.CylinderGeometry(r,r,d,64);g.rotateX(Math.PI/2);g.translate(0,0,z+d/2);return g}
function cross(){const s=new THREE.Shape();const q=[[-4,10],[4,10],[3.6,3.6],[10,3.6],[10,-3.6],[3.6,-3.6],[4,-10],[-4,-10],[-3.6,-3.6],[-10,-3.6],[-10,3.6],[-3.6,3.6]];s.moveTo(...q[0]);for(const v of q.slice(1))s.lineTo(...v);s.closePath();return extrude(s,3.12,.8,.58)}
function crown(){
 const curve=[[0,0],[6.45,0],[6.86,.18],[7,.55],[7,2.15],[6.9,2.55],[6.58,2.95],[6.1,3.21],[5.4,3.42],[4.5,3.54],[4.25,3.49],[4.1,3.32],[0,3.32]];
 return new THREE.LatheGeometry(curve.map(v=>new THREE.Vector2(...v)),64).rotateX(Math.PI/2);
}
function mark(letter){
 const size=128,canvas=document.createElement('canvas');canvas.width=canvas.height=size;const c=canvas.getContext('2d');c.clearRect(0,0,size,size);c.fillStyle='#594522';c.font='bold 65px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff1a1';c.fillText(letter,64,68);c.fillStyle='#633317';c.fillText(letter,size/2,size/2);
 const tx=new THREE.CanvasTexture(canvas);tx.colorSpace=THREE.SRGBColorSpace;return {geometry:new THREE.PlaneGeometry(10,10).translate(0,0,3.34),material:new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,toneMapped:false})}
}
export function clearcoreKit(){
 const geos=[frontShell(),rearShell(),disc(2.6,1),disc(2.6,1),disc(2.6,1),disc(2.8,.6,-.15),disc(2.6,1),disc(2.6,1),disc(2.6,1)];
 const cream=material('#ffedbf',.42),amber=material('#ff9c16',.25),black=material('#333e36',.6);
 const dpad=[{geometry:cross(),material:cream}];
 // Four shallow, molded direction marks on the single rocker (not extra caps).
 for(let i=0;i<4;i++){const t=new THREE.Shape();t.moveTo(-1.5,-.9);t.lineTo(1.5,-.9);t.lineTo(0,1.6);t.closePath();const g=new THREE.ShapeGeometry(t);g.translate(0,6.65,4.52);g.rotateZ(i*Math.PI/2);dpad.push({geometry:g,material:black});}
 const auxMaterial=material('#e6ca8f',.44);
 const auxiliaries=AUX_POS.map(()=>[{geometry:extrude(outline(7.9,2.7,1.33),1.85,-.08,.32),material:auxMaterial}]);
 // A and B have separately authored face labels.
 const a=[{geometry:crown(),material:amber},mark('A')],b=[{geometry:crown(),material:amber},mark('B')];
 return {geos,dpad,a,b,buttons:BUTTONS,auxiliaries,auxPositions:AUX_POS};
}
