// Shared local-only handheld display helpers. No network, no audio, no DOM events.
export const INPUT=Object.freeze({UP:1,DOWN:2,A:4,LEFT:8,RIGHT:16,B:32,START:64,SELECT:128});
export function makeCanvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
 if(g)g.imageSmoothingEnabled=false;return c;
}
export const int=n=>Math.round(n);
const memory=new Map();
export function safeStorage(prefix){
 return {
 getItem(key){const k=prefix+key;try{return globalThis.localStorage?.getItem(k)??memory.get(k)??null}catch{return memory.get(k)??null}},
 setItem(key,value){const k=prefix+key,v=String(value);memory.set(k,v);try{globalThis.localStorage?.setItem(k,v)}catch{}},
 removeItem(key){const k=prefix+key;memory.delete(k);try{globalThis.localStorage?.removeItem(k)}catch{}}
 };
}
// 5 × 7 original dot-matrix glyphs; integer pixel rendering.
const GLYPHS={
'A':[14,17,17,31,17,17,17],'B':[30,17,17,30,17,17,30],'C':[14,17,16,16,16,17,14],'D':[30,17,17,17,17,17,30],'E':[31,16,16,30,16,16,31],'F':[31,16,16,30,16,16,16],'G':[14,17,16,23,17,17,14],'H':[17,17,17,31,17,17,17],'I':[31,4,4,4,4,4,31],'J':[7,2,2,2,2,18,12],'K':[17,18,20,24,20,18,17],'L':[16,16,16,16,16,16,31],'M':[17,27,21,21,17,17,17],'N':[17,25,21,19,17,17,17],'O':[14,17,17,17,17,17,14],'P':[30,17,17,30,16,16,16],'Q':[14,17,17,17,21,18,13],'R':[30,17,17,30,20,18,17],'S':[15,16,16,14,1,1,30],'T':[31,4,4,4,4,4,4],'U':[17,17,17,17,17,17,14],'V':[17,17,17,17,17,10,4],'W':[17,17,17,21,21,27,17],'X':[17,17,10,4,10,17,17],'Y':[17,17,10,4,4,4,4],'Z':[31,1,2,4,8,16,31],
'0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],'3':[30,1,1,6,1,1,30],'4':[2,6,10,18,31,2,2],'5':[31,16,16,30,1,1,30],'6':[14,16,16,30,17,17,14],'7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],'9':[14,17,17,15,1,1,14],'-':[0,0,0,31,0,0,0],'/':[1,2,2,4,8,8,16],':':[0,0,4,0,4,0,0],'.':[0,0,0,0,0,0,4],'!':[4,4,4,4,4,0,4],'?':[14,17,2,4,4,0,4],'+':[0,4,4,31,4,4,0],'>':[16,8,4,2,4,8,16],'<':[1,2,4,8,4,2,1],' ': [0,0,0,0,0,0,0]
};
export function text(g,s,x,y,scale=1,color='#f1e9cb',align='left'){
 s=String(s).toUpperCase();const w=s.length*6*scale-scale;
 if(align==='center')x-=Math.round(w/2);else if(align==='right')x-=w;
 g.fillStyle=color;let px=Math.round(x),py=Math.round(y);
 for(const char of s){const pattern=GLYPHS[char]||GLYPHS['?'];for(let yy=0;yy<7;yy++)for(let xx=0;xx<5;xx++)if(pattern[yy]&(16>>xx))g.fillRect(px+xx*scale,py+yy*scale,scale,scale);px+=6*scale}
}
