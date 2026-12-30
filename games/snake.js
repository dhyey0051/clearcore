// Clearcore handheld port of Snake. Upstream MIT release: https://github.com/adrianov/snake
// Pinned revision 7a6aa02fbaf206d36e9ec68b0ce52f576940aebe. Original copyright and licence: see ../licenses/.
// Adapted to isolated game cartridge lifecycle and console inputs; no upstream music.

import { makeCanvas, INPUT, int, safeStorage } from './support.js';
/**
 * Manages the snake entity's state and behavior.
 * - Maintains an ordered collection of body segments with the head at index 0
 * - Implements movement by adding a new head and optionally removing the tail
 * - Controls growth by suppressing tail removal for one movement cycle
 * - Provides collision detection by checking if a position overlaps with body segments
 * - Implements safety mechanisms to find valid movement directions to avoid collisions
 * - Supports damage mechanics through the tail cutting functionality
 */
class Snake {
    constructor(startX, startY) {
        // Initialize snake with 3 segments
        this.segments = [
            { x: startX, y: startY },
            { x: startX - 1, y: startY },
            { x: startX - 2, y: startY }
        ];
        this.growing = false;
    }

    getSegments() {
        return this.segments;
    }

    head() {
        return this.segments[0];
    }

    move(x, y) {
        this.segments.unshift({ x, y });

        if (!this.growing) {
            this.segments.pop();
        } else {
            this.growing = false;
        }
    }

    grow() {
        this.growing = true;
    }

    isOccupyingPosition(x, y, skipHead = false) {
        const startIndex = skipHead ? 1 : 0;
        return this.segments.slice(startIndex).some(segment =>
            segment.x === x && segment.y === y
        );
    }

    findSafeDirection(currentDirection, isPositionSafeCallback) {
        const oppositeDirections = {
            'up': 'down',
            'down': 'up',
            'left': 'right',
            'right': 'left'
        };

        // Get all directions except the opposite of current
        const possibleDirections = ['up', 'down', 'left', 'right'].filter(d =>
            d !== oppositeDirections[currentDirection]
        );

        // Check each direction
        for (const direction of possibleDirections) {
            const newHead = { x: this.head().x, y: this.head().y };

            const directionOffsets = {
                'up': { x: 0, y: -1 },
                'down': { x: 0, y: 1 },
                'left': { x: -1, y: 0 },
                'right': { x: 1, y: 0 }
            };

            const offset = directionOffsets[direction];
            newHead.x += offset.x;
            newHead.y += offset.y;

            if (isPositionSafeCallback(newHead.x, newHead.y)) {
                return direction;
            }
        }

        return null;
    }

    cutTailAt(index) {
        // Ensure the index is valid
        if (index > 0 && index < this.segments.length) {
            // Keep only segments from 0 to index (inclusive)
            this.segments = this.segments.slice(0, index);
        }
    }
}


const STORE=safeStorage('clearcore-snake:');
export function createSnake(){
 const canvas=makeCanvas(360,270),g=canvas.getContext('2d'),cols=30,rows=19,size=11,ox=15,oy=42;
 let snake=new Snake(9,9),dir=[1,0],next=dir,score=0,t=0,interval=.2,dead=false,food,best=+STORE.getItem('best')||0;
 const fruits=[['APPLE','#e45865',10],['BERRY','#a67bd9',20],['PEAR','#dbd86e',15],['ORANGE','#ffaf59',15]];
 let n=0;
 function spawn(){const free=[];for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(!snake.isOccupyingPosition(x,y))free.push([x,y]);if(!free.length){dead=true;return null;}const [x,y]=free[Math.floor(Math.random()*free.length)];return {x,y,fruit:fruits[n++%4]};}
 food=spawn();let won=false;
 function draw(){
  g.fillStyle='#0c242b';g.fillRect(0,0,360,270);g.fillStyle='#143b42';g.fillRect(ox-5,oy-5,cols*size+10,rows*size+10);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){g.fillStyle=(x+y)%2?'#17383c':'#153337';g.fillRect(ox+x*size,oy+y*size,size,size)}
  if(food){const x=ox+food.x*size,y=oy+food.y*size;g.fillStyle=food.fruit[1];g.fillRect(x+1,y+4,9,6);g.fillRect(x+3,y+2,5,9);g.fillStyle='#93bd70';g.fillRect(x+6,y,4,3);}
  const seg=snake.getSegments();seg.forEach((p,i)=>{const x=ox+p.x*size,y=oy+p.y*size;g.fillStyle=i?'#74b56d':'#ccf59a';g.fillRect(x+1,y+1,size-2,size-2);if(i===0){g.fillStyle='#19352e';let ex=dir[0]===1?7:dir[0]===-1?2:3,ey=dir[1]===1?7:dir[1]===-1?2:3;g.fillRect(x+ex,y+ey,2,2);g.fillRect(x+(dir[0]?ex:7),y+(dir[1]?ey:7),2,2);}});
  g.font='bold 17px monospace';g.fillStyle='#c7e997';g.textAlign='left';g.fillText('SNAKE',15,26);g.textAlign='right';g.fillStyle='#f4cc83';g.fillText(String(score).padStart(4,'0'),345,26);
  g.font='10px monospace';g.fillStyle='#b0cfb0';g.textAlign='left';g.fillText('HIGH '+best+'  //  D-PAD TO TURN',15,265);
 }
 return {canvas,step(dt,mask,pressed){
   const keys=pressed||mask;
   for(const [bit,d] of [[INPUT.UP,[0,-1]],[INPUT.DOWN,[0,1]],[INPUT.LEFT,[-1,0]],[INPUT.RIGHT,[1,0]]]){
    if(keys&bit&&!(d[0]+dir[0]===0&&d[1]+dir[1]===0)){next=d;break;}
   }
   t+=Math.min(dt,.1);
   while(!dead&&t>=interval){t-=interval;dir=next;let h=snake.head(),x=h.x+dir[0],y=h.y+dir[1];const ate=food&&x===food.x&&y===food.y;
    const body=snake.getSegments(),tail=body.at(-1),tailVacates=!ate&&x===tail.x&&y===tail.y;
    if(x<0||x>=cols||y<0||y>=rows||(snake.isOccupyingPosition(x,y)&&!tailVacates)){dead=true;break;}
    if(ate)snake.grow();snake.move(x,y);
    if(ate){score+=food.fruit[2];if(score>best){best=score;STORE.setItem('best',String(best))}interval=Math.max(.07,interval*.98);food=spawn();if(!food){won=true;dead=true;}}
   }
   draw();
 },get status(){return dead?(won?'win':'lose'):null},inspect(){return {segments:snake.getSegments().map(p=>({...p})),score,food,interval,dead,won}},release(){},dispose(){}};
}
