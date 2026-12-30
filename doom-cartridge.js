/* Clearcore Doom cartridge. A separate sandboxed same-origin frame keeps GPL engine state isolated
   from the original console and the other six games. Only original/nonmusic game data. */
export function createDoom(){
  const canvas=document.createElement('canvas');canvas.width=360;canvas.height=270;
  const ctx=canvas.getContext('2d',{alpha:false});
  const frame=document.createElement('iframe');
  frame.title='Circuit Lab Doom runtime';
  frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;
  frame.style.cssText='position:fixed;left:0;top:0;width:360px;height:270px;border:0;pointer-events:none;opacity:0.0001;z-index:-2147483647;';
  frame.src=new URL('./doom/runtime.html',import.meta.url).href;document.body.appendChild(frame);
  let disposed=false, time=0, error=null, firstFrame=false, lastMask=0, paused=false;
  function runtime(){ try{return frame.contentWindow?.clearcoreDoomRuntime;}catch{return null;} }
  function text(s,x,y,color='#a2e2bc',size=15){ctx.fillStyle=color;ctx.font='bold '+size+'px monospace';ctx.fillText(s,x,y);}
  function boot(msg){
    ctx.fillStyle='#071b1d';ctx.fillRect(0,0,360,270);
    ctx.fillStyle='#15474c';ctx.fillRect(7,7,346,256);
    ctx.fillStyle='#0d2425';ctx.fillRect(10,10,340,250);
    text('CIRCUIT LAB',27,60,'#ffe893',28);text('Powered by the DOOM engine',27,90,'#8cddb5',11);
    text(msg,27,148,'#f3d2a0',12);text('D-PAD  MOVE  /  A  FIRE',27,206,'#96b9bd',12);
    text('B  USE  /  SELECT  EXIT',27,229,'#96b9bd',12);
    if(!error){ctx.fillStyle='#bad476';ctx.fillRect(28,166,Math.min(290,18+Math.floor(time*45)%275),5);}
  }
  frame.addEventListener('load',()=>{runtime()?.pause(paused)});
  boot('INITIALIZING CARTRIDGE...');
  return {
    canvas,
    get status(){return error?'lose':null;},
    step(dt,mask,edges){
      if(disposed)return;time+=dt||0;
      const rt=runtime();
      if(rt?.error){error=String(rt.error);boot('ENGINE ERROR — RESTART');return;}
      if(!rt?.running){boot('LOADING 1993-ERA ENGINE...');return;}
      // Send bitfield, no duplicated event propagation, true button holds maintained.
      if(!paused&&mask!==lastMask){rt.updateMask(mask & 127);lastMask=mask;} // SELECT is owned by launcher.
      if(!rt.canvas || !rt.canvas.width){boot('PREPARING LEVEL...');return;}
      ctx.imageSmoothingEnabled=false;
      try{ctx.fillStyle='#000';ctx.fillRect(0,0,360,270);ctx.drawImage(rt.canvas,0,0,360,270);firstFrame=true;}catch(e){error=String(e?.message||e);boot('FRAME ERROR — RESTART');}
    },
    release(){lastMask=0;runtime()?.updateMask(0);},
    pause(next){next=!!next;if(next&&!paused)this.release();paused=next;runtime()?.pause(paused);},
    inspect(){const rt=runtime();return{engine:'Chocolate Doom GPLv2',ready:!!rt?.ready,running:!!rt?.running,firstFrame,error:error||rt?.error||null,mask:rt?.mask||0,logs:rt?.logs?.slice(-20)||[]};},
    dispose(){if(disposed)return;this.release();runtime()?.pause(true);disposed=true;frame.remove();}
  };
}
