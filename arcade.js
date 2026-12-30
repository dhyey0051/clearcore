import {connect} from './inputs.js';
import {FirmwareDisplay} from './emulator-display.js';
const view=document.querySelector('#game');
const fw=new FirmwareDisplay(view.getContext('2d'),{});
const keys=[...document.querySelectorAll('[data-bit]')];
const route=connect(view,fw,()=>fw.on,()=>document.querySelector('header a').focus(),()=>{
 for(const key of keys)key.setAttribute('aria-pressed',String(Boolean(fw.mask&+key.dataset.bit)));
});
for(const k of keys){
 k.onpointerdown=e=>{e.preventDefault();view.focus({preventScroll:true});k.setPointerCapture(e.pointerId);route.set(e.pointerId,+k.dataset.bit)};
 k.onlostpointercapture=k.onpointercancel=k.onpointerup=e=>route.set(e.pointerId,0);
 k.onclick=e=>{if(!e.detail){route.set('assist',+k.dataset.bit);route.set('assist',0)}};
}
view.onclick=e=>{
 view.focus({preventScroll:true});
 const r=view.getBoundingClientRect();
 fw.openMusic(360*(e.clientX-r.x)/r.width,270*(e.clientY-r.y)/r.height);
};
view.focus({preventScroll:true});
let last=performance.now();
function paint(t){
 fw.tick(Math.min(.05,(t-last)/1000),true);last=t;
 requestAnimationFrame(paint);
}
requestAnimationFrame(paint);
