import {INPUT as K} from './games/support.js';

// Each input source owns a bit until release. A second source can hold the same bit.
export function connect(surface, machine, enabled, leave, sync=()=>{}){
 const held=new Map();
 const map={ArrowLeft:K.LEFT,KeyA:K.LEFT,ArrowRight:K.RIGHT,KeyD:K.RIGHT,ArrowUp:K.UP,KeyW:K.UP,ArrowDown:K.DOWN,KeyS:K.DOWN,Space:K.A,KeyZ:K.A,KeyX:K.B,KeyB:K.B,Enter:K.START,NumpadEnter:K.START,Escape:K.SELECT};
 function set(id,bit){
  const prev=held.get(id);
  if(prev===bit)return;
  held.delete(id);
  const used=new Set(held.values());
  if(prev&&!used.has(prev))machine.hold(prev,false);
  if(bit){held.set(id,bit);if(!used.has(bit))machine.hold(bit,true)}
  sync();
 }
 let shift;
 function reset(){held.clear();shift=null;machine.release();sync()}
 surface.addEventListener('keydown',event=>{
  if(!enabled()||event.isComposing||event.ctrlKey||event.altKey||event.metaKey)return;
  const code=event.code;
  if(!event.repeat)shift=event.key==='Shift'?code:null;
  if(!map[code])return;
  event.preventDefault();
  if(event.repeat)return;
  if(code==='Escape'&&machine.mode==='menu'&&machine.selected<7){reset();machine.os.stop();leave();return}
  set(code,map[code]);
 });
 surface.addEventListener('keyup',e=>{
  if(shift===e.code&&enabled()){set(shift,K.SELECT);shift=null}
  set(e.code,0);
 });
 surface.addEventListener('blur',reset);
 window.addEventListener('blur',reset);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){reset();machine.cartridge?.pause?.(true)}});
 window.addEventListener('pagehide',()=>{reset();machine.exit()});
 return {set,reset};
}
export function direction(x,y){
 if(Math.hypot(x,y)<1.9)return 0;
 return Math.abs(y)>Math.abs(x)?(y>0?K.UP:K.DOWN):(x>0?K.RIGHT:K.LEFT);
}
