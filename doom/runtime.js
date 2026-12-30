/* Clearcore standalone runtime bridge; original adapter for GPL Chocolate Doom. */
(() => {
  'use strict';
  const canvas = document.getElementById('canvas');
  const originalContext = canvas.getContext.bind(canvas);
  canvas.getContext = (type, attrs) => {
    if (/webgl/i.test(type)) attrs = {...attrs,preserveDrawingBuffer:true};
    return originalContext(type,attrs);
  };
  const log = [];
  const KEYS = {
    1:['ArrowUp','ArrowUp',38],2:['ArrowDown','ArrowDown',40],
    4:['Control','ControlLeft',17],8:['ArrowLeft','ArrowLeft',37],
    16:['ArrowRight','ArrowRight',39],32:[' ','Space',32],
    64:['Escape','Escape',27],128:['Enter','Enter',13]
  };
  const state = window.clearcoreDoomRuntime = {
    ready:false, running:false, error:null, logs:log, canvas, mask:0, paused:false, requestedPause:false,
    updateMask(mask) {
      if (!state.running) return;
      for(const [bit, key] of Object.entries(KEYS)){
        const prev=!!(state.mask & bit),curr=!!(mask & bit);
        if(prev===curr) continue;
        const ev=new KeyboardEvent(curr?'keydown':'keyup',{key:key[0],code:key[1],keyCode:key[2],which:key[2],bubbles:true,cancelable:true});
        try{Object.defineProperty(ev,'keyCode',{get:()=>key[2]});Object.defineProperty(ev,'which',{get:()=>key[2]});}catch{}
        canvas.dispatchEvent(ev);
      }
      state.mask=mask;
    },
    pause(paused) {
      state.requestedPause=!!paused;
      if (!state.running || state.paused===paused)return;
      if(paused)state.updateMask(0);
      state.paused=paused;
      try{ paused ? Module.pauseMainLoop() : Module.resumeMainLoop(); }catch(e){ state.error=String(e); }
    }
  };
  function store(s) { const str=String(s);log.push(str);if(log.length>150)log.shift(); }
  window.addEventListener('error',e=>{state.error=String(e.message||e.error||'engine error');});
  window.addEventListener('unhandledrejection',e=>{state.error=String(e.reason?.message||e.reason||'engine error');});
  window.Module={
    canvas,
    noInitialRun:true,
    noExitRuntime:true,
    print:store,
    printErr:store,
    locateFile(name){return new URL(name,location.href).href;},
    preRun() {
      try{Module.FS.mkdir('/savefiles');}catch{}
      for (const file of ['clearcore.wad','default.cfg']) Module.FS.createPreloadedFile('',file,file,true,true);
    },
    onRuntimeInitialized() {
      state.ready=true;store('engine initialized');
      // Real native Doom loop: no external navigation, no commercial/game music.
      try {
        callMain(['-iwad','clearcore.wad','-window','-nogui','-nomusic','-nosound','-nosfx',
          '-config','default.cfg','-savedir','/savefiles','-warp','1','-skill','2']);
        state.running=true;store('clearcore main running');state.pause(state.requestedPause);
      } catch(e) { if(String(e)!=='unwind'){state.error=String(e?.message||e);}else {state.running=true;state.pause(state.requestedPause);} }
    },
    onAbort(reason){state.error=String(reason);},
    onExit(status){ state.running=false; if(status!==0)state.error='Engine exit '+status; }
  };
})();
