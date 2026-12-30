// Clearcore handheld port of JavaScript Racer. Upstream MIT release: https://github.com/jakesgordon/javascript-racer
// Pinned revision 3e8a060b5900755db27f899612a74a77427c853e. Original copyright and licence: see ../licenses/.
// Adapted to isolated game cartridge lifecycle and console inputs; no upstream music.

import { makeCanvas, INPUT, safeStorage, text } from './support.js';
var Util = {

  timestamp:        function()                  { return new Date().getTime();                                    },
  toInt:            function(obj, def)          { if (obj !== null) { var x = parseInt(obj, 10); if (!isNaN(x)) return x; } return Util.toInt(def, 0); },
  toFloat:          function(obj, def)          { if (obj !== null) { var x = parseFloat(obj);   if (!isNaN(x)) return x; } return Util.toFloat(def, 0.0); },
  limit:            function(value, min, max)   { return Math.max(min, Math.min(value, max));                     },
  randomInt:        function(min, max)          { return Math.round(Util.interpolate(min, max, Math.random()));   },
  randomChoice:     function(options)           { return options[Util.randomInt(0, options.length-1)];            },
  percentRemaining: function(n, total)          { return (n%total)/total;                                         },
  accelerate:       function(v, accel, dt)      { return v + (accel * dt);                                        },
  interpolate:      function(a,b,percent)       { return a + (b-a)*percent                                        },
  easeIn:           function(a,b,percent)       { return a + (b-a)*Math.pow(percent,2);                           },
  easeOut:          function(a,b,percent)       { return a + (b-a)*(1-Math.pow(1-percent,2));                     },
  easeInOut:        function(a,b,percent)       { return a + (b-a)*((-Math.cos(percent*Math.PI)/2) + 0.5);        },
  exponentialFog:   function(distance, density) { return 1 / (Math.pow(Math.E, (distance * distance * density))); },

  increase:  function(start, increment, max) { // with looping
    var result = start + increment;
    while (result >= max)
      result -= max;
    while (result < 0)
      result += max;
    return result;
  },

  project: function(p, cameraX, cameraY, cameraZ, cameraDepth, width, height, roadWidth) {
    p.camera.x     = (p.world.x || 0) - cameraX;
    p.camera.y     = (p.world.y || 0) - cameraY;
    p.camera.z     = (p.world.z || 0) - cameraZ;
    p.screen.scale = cameraDepth/p.camera.z;
    p.screen.x     = Math.round((width/2)  + (p.screen.scale * p.camera.x  * width/2));
    p.screen.y     = Math.round((height/2) - (p.screen.scale * p.camera.y  * height/2));
    p.screen.w     = Math.round(             (p.screen.scale * roadWidth   * width/2));
  },

  overlap: function(x1, w1, x2, w2, percent) {
    var half = (percent || 1)/2;
    var min1 = x1 - (w1*half);
    var max1 = x1 + (w1*half);
    var min2 = x2 - (w2*half);
    var max2 = x2 + (w2*half);
    return ! ((max1 < min2) || (min1 > max2));
  }

}
export function createMoto(){
 const canvas=makeCanvas(360,270),ctx=canvas.getContext('2d');
 let width=360,height=270,roadWidth=1700,segmentLength=180,rumbleLength=3,segments=[],trackLength=0;
 let COLORS={LIGHT:{road:'#64646d',grass:'#256c57',rumble:'#f4d6a4',lane:'#ece9cc'},DARK:{road:'#51535c',grass:'#2e795e',rumble:'#b65c55'},START:{road:'#f3dab0',grass:'#4d9c72',rumble:'#fff'},FINISH:{road:'#1f3b41',grass:'#4d9c72',rumble:'#1f3b41'}};
    function findSegment(z) {
      return segments[Math.floor(z/segmentLength) % segments.length]; 
    }

    //=========================================================================
    // BUILD ROAD GEOMETRY
    //=========================================================================

    function lastY() { return (segments.length == 0) ? 0 : segments[segments.length-1].p2.world.y; }

    function addSegment(curve, y) {
      var n = segments.length;
      segments.push({
          index: n,
             p1: { world: { y: lastY(), z:  n   *segmentLength }, camera: {}, screen: {} },
             p2: { world: { y: y,       z: (n+1)*segmentLength }, camera: {}, screen: {} },
          curve: curve,
        sprites: [],
           cars: [],
          color: Math.floor(n/rumbleLength)%2 ? COLORS.DARK : COLORS.LIGHT
      });
    }

    function addSprite(n, sprite, offset) {
      segments[n].sprites.push({ source: sprite, offset: offset });
    }

    function addRoad(enter, hold, leave, curve, y) {
      var startY   = lastY();
      var endY     = startY + (Util.toInt(y, 0) * segmentLength);
      var n, total = enter + hold + leave;
      for(n = 0 ; n < enter ; n++)
        addSegment(Util.easeIn(0, curve, n/enter), Util.easeInOut(startY, endY, n/total));
      for(n = 0 ; n < hold  ; n++)
        addSegment(curve, Util.easeInOut(startY, endY, (enter+n)/total));
      for(n = 0 ; n < leave ; n++)
        addSegment(Util.easeInOut(curve, 0, n/leave), Util.easeInOut(startY, endY, (enter+hold+n)/total));
    }

    var ROAD = {
      LENGTH: { NONE: 0, SHORT:  25, MEDIUM:   50, LONG:  100 },
      HILL:   { NONE: 0, LOW:    20, MEDIUM:   40, HIGH:   60 },
      CURVE:  { NONE: 0, EASY:    2, MEDIUM:    4, HARD:    6 }
    };


 addRoad(25,40,25,0,0);addRoad(20,55,20,4,0);addRoad(20,45,20,-4,14);addRoad(25,60,25,0,-14);addRoad(18,40,18,-6,0);addRoad(15,35,15,5,8);addRoad(16,46,16,0,-8);addRoad(10,40,10,2,0);
 trackLength=segments.length*segmentLength;
 const cameraHeight=1000,cameraDepth=.84,playerZ=cameraHeight*cameraDepth,drawDistance=170,MAX=12000;
 let position=0,speed=0,playerX=0,t=0,lap=0,best=0,dist=0,status=null,flash=0,positionRank=0;
 const rivals=Array.from({length:13},(_,i)=>({z:2600+i*trackLength/14,offset:[-.6,0,.62][i%3],speed:MAX*(.36+(i%4)*.06),color:['#f9d36e','#e86f68','#85d7bf','#9c9ee8'][i%4]}));
 const p=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))};
 function poly(col,x1,y1,x2,y2,x3,y3,x4,y4){ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineTo(x3,y3);ctx.lineTo(x4,y4);ctx.closePath();ctx.fill();}
 function mountain(points,col,shift){ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(0,112);for(const [x,y] of points)ctx.lineTo(x+shift,y);ctx.lineTo(360,112);ctx.closePath();ctx.fill()}
 function bike(x,y,k,color,lean=0){
  let u=Math.max(.8,k),X=n=>x+Math.round((n+lean*(n===0?0:1))*u),Y=n=>y+Math.round(n*u);
  const b=(xx,yy,ww,hh,col)=>p(X(xx),Y(yy),ww*u,hh*u,col);
  b(-4,-12,8,12,'#14202b');b(-3,-10,6,8,'#354350');b(-4,-5,8,4,'#0e1822');
  b(-6,-19,12,11,color);b(-5,-21,10,5,'#f4cc82');b(-3,-26,6,6,'#eadec3');
  b(-2,-25,4,3,'#1d3549');b(-8,-16,3,5,color);b(5,-16,3,5,color);
  b(-2,-8,4,4,'#ef6960');b(-5,-12,10,2,'#16232d');
 }
 function tree(x,y,k){
  if(k<.3)return;p(x-2*k,y-18*k,4*k,18*k,'#664c3b');p(x-9*k,y-31*k,18*k,10*k,'#204b49');p(x-6*k,y-39*k,12*k,12*k,'#396e56');p(x-3*k,y-44*k,6*k,8*k,'#61956c');
 }
 function draw(){
  ctx.imageSmoothingEnabled=false;
  // handmade 16-bit sunset backdrop
  p(0,0,width,height,'#256c57');
  for(let y=0;y<112;y+=4)p(0,y,width,4,['#24496c','#2e5d7c','#427d96','#66a2a1','#a6c4ad','#f3cc95'][Math.min(5,Math.floor(y/19))]);
  p(255,26,38,38,'#fbe4ae');p(250,34,48,22,'#fbe4ae');p(260,20,28,49,'#fbe4ae');
  const shift=Math.sin(position/13000)*20;
  mountain([[0,106],[42,62],[76,82],[122,53],[170,94],[208,71],[250,92],[310,50],[360,88]],'#49747d',shift);
  mountain([[0,110],[55,87],[95,104],[150,77],[210,100],[275,80],[360,104]],'#355e66',-shift);
  const base=findSegment(position),basePercent=Util.percentRemaining(position,segmentLength),pl=findSegment(position+playerZ);
  let py=Util.interpolate(pl.p1.world.y,pl.p2.world.y,Util.percentRemaining(position+playerZ,segmentLength)),x=0,dx=-(base.curve*basePercent),maxY=height,visible=[];
  for(let n=0;n<drawDistance;n++){
   const s=segments[(base.index+n)%segments.length], loop=s.index<base.index;
   Util.project(s.p1,(playerX*roadWidth)-x,py+cameraHeight,position-(loop?trackLength:0),cameraDepth,width,height,roadWidth);
   Util.project(s.p2,(playerX*roadWidth)-x-dx,py+cameraHeight,position-(loop?trackLength:0),cameraDepth,width,height,roadWidth);
   x+=dx;dx+=s.curve;
   if(s.p1.camera.z<=cameraDepth||s.p2.screen.y>=maxY||s.p2.screen.y>=s.p1.screen.y)continue;
   const a=s.p1.screen,b=s.p2.screen,c=s.color;
   p(0,b.y,width,a.y-b.y+1,c.grass);
   poly(c.rumble||'#e7b48c',a.x-a.w*1.18,a.y,a.x+a.w*1.18,a.y,b.x+b.w*1.18,b.y,b.x-b.w*1.18,b.y);
   poly(c.road,a.x-a.w,a.y,a.x+a.w,a.y,b.x+b.w,b.y,b.x-b.w,b.y);
   if(c.lane)for(const l of [-.333,.333])poly(c.lane,a.x+a.w*l-1.5,a.y,a.x+a.w*l+1.5,a.y,b.x+b.w*l+1,b.y,b.x+b.w*l-1,b.y);
   maxY=b.y;visible.push(s);
  }
  for(let i=visible.length-1;i>=0;i--){
   const s=visible[i],a=s.p1.screen,k=Math.min(2.7,a.w/96);
   if(s.index%11===0){tree(a.x-a.w*1.42,a.y,k);if(s.index%22===0)tree(a.x+a.w*1.55,a.y,k)}
   for(const r of rivals)if(findSegment(r.z).index===s.index)bike(a.x+a.w*r.offset,a.y,Math.max(.25,Math.min(2.2,a.w/105)),r.color);
  }
  bike(180,249,2.35,'#ef8058',playerX>0?2:playerX<0?-2:0);
  if(flash>0){ctx.fillStyle='rgba(248,113,84,.19)';ctx.fillRect(0,0,360,270)}
  p(0,0,360,33,'#0d2331');text(ctx,'MOTO '+Math.round(speed/MAX*239).toString().padStart(3,'0'),8,9,2,'#f3d7a5');text(ctx,'LAP '+Math.min(2,lap+1)+'/2',352,9,2,'#b3e7d1','right');
  p(0,263,360,7,'#193b45');p(0,263,360*(dist/(trackLength*2)),7,'#f5ce76');
 }
 return {canvas,step(dt,mask,edges){
  dt=Math.min(.06,Math.max(0,dt));if(!status){
   const ps=findSegment(position+playerZ),ratio=speed/MAX,dx=dt*2.0*ratio;
   if(mask&INPUT.LEFT)playerX-=dx;else if(mask&INPUT.RIGHT)playerX+=dx;playerX-=dx*ratio*ps.curve*.28;
   if(mask&(INPUT.A|INPUT.UP))speed=Util.accelerate(speed,MAX/3,dt);
   else if(mask&(INPUT.B|INPUT.DOWN))speed=Util.accelerate(speed,-MAX,dt);
   else speed=Util.accelerate(speed,-MAX/5,dt);
   if(Math.abs(playerX)>1&&speed>MAX/4)speed=Util.accelerate(speed,-MAX/2,dt);
   speed=Util.limit(speed,0,MAX);playerX=Util.limit(playerX,-1.65,1.65);const step=speed*dt;
   position=Util.increase(position,step,trackLength);dist+=step;t+=dt;lap=Math.floor(dist/trackLength);
   for(const r of rivals){
     r.z=Util.increase(r.z,r.speed*dt,trackLength);
     const rel=Util.increase(r.z,-(position+playerZ),trackLength);
     if(rel<segmentLength*.9&&Util.overlap(playerX,.26,r.offset,.23,.85)&&speed>r.speed){speed=r.speed*.65;flash=.35;}
   }
   flash=Math.max(0,flash-dt);if(lap>=2)status='win';
  }draw();
 },get status(){return status},inspect(){return{position,speed,playerX,lap,dist,time:t,rivals:rivals.length,trackLength}},release(){},dispose(){}};
}
