/* Fast, DOM-free checks for the opt-in Next Graphics painter.
 * node tools/regress_graphics_next.cjs
 */
'use strict';
const assert=require('node:assert/strict');
const Graphics=require('../modular/js/42-graphics-next.js');
let rects=0,images=0,generated=0;
function makeSurface(width,height){
 generated++;
 const ctx={
  clearRect(){},fillRect(){rects++;},strokeRect(){},beginPath(){},
  moveTo(){},lineTo(){},quadraticCurveTo(){},closePath(){},fill(){},stroke(){},
  save(){},restore(){},drawImage(){images++;},
  createLinearGradient(){return{addColorStop(){}};},
  createRadialGradient(){return{addColorStop(){}};},
  createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)};},
  putImageData(image){assert.equal(image.data.length,width*height*4);}
 };
 return{width,height,getContext(type){assert.equal(type,'2d');return ctx;}};
}
assert.match(Graphics.VERSION,/graphics-next/);
assert.equal(Graphics.hash(12,3,7),Graphics.hash(12,3,7));
assert.notEqual(Graphics.hash(12,3,7),Graphics.hash(12,3,8));
assert.equal(Graphics.tint('#aabbcc',1),'rgb(170,187,204)');
const v={
 nx:4,ny:3,nz:2,cs:3,componentVersion:3,
 top:Int8Array.from([0,0,-1,-1,0,1,1,-1,0,0,-1,0]),
 mat:new Uint8Array(24),hp:new Uint8Array(24),version:1,
 blueprint:{faction:'aegis',parts:[{x:0,y:0,kind:'armor'},{x:1,y:1,kind:'reactor'}]}
};
const cols=[0,1,4,5,6,8,9,11];
for(const p of cols){const z=p===5||p===6?1:0;v.mat[p+z*12]=p===5?5:p===6?4:1;v.hp[p+z*12]=p===5?70:240;}
const components={size:p=>p.kind==='armor'?{w:2,h:1}:{w:1,h:1}};
assert.equal(Graphics.surfaceCells(v).length,cols.length);
assert.equal(Graphics.surfaceCells(v,true).length,cols.length);
assert.equal(Graphics.partKindMap(v,components)[5],'reactor');
const before=[...v.top,...v.mat,...v.hp];
const a=Graphics.paintHull(v,0,false,undefined,makeSurface,components);
const b=Graphics.paintHull(v,0,false,undefined,makeSurface,components);
assert.equal(a.w,b.w);
assert.equal(a.h,b.h);
assert.equal(a.cutaway,false);
assert.equal(a.vfStyle,'next');
assert.ok(Number.isFinite(a.ox)&&Number.isFinite(a.oy));
assert.deepEqual([...v.top,...v.mat,...v.hp],before,'Painting must not modify the world');
assert.ok(rects>0);
v.mat[5+12]=0;v.top[5]=0; // actual fracture: upper material is gone
assert.equal(Graphics.surfaceCells(v).length,cols.length-1);
v.mat[5]=1; // lower surviving material, visible after fracture
assert.equal(Graphics.surfaceCells(v).length,cols.length);
const cut=Graphics.paintHull(v,1,true,undefined,makeSurface,components);
assert.equal(cut.cutaway,true);
assert.ok(cut.canvas.width>0&&cut.canvas.height>0);
Graphics.resetCache();
const layer=makeSurface(800,450).getContext('2d');
Graphics.drawBackdrop(layer,{width:800,height:450,cameraX:4000,cameraY:5000,createSurface:makeSurface});
const ships=Array.from({length:2000},(_,i)=>({
 alive:true,transit:false,warp:0,r:25,x:i%10,y:(i%7),flame:1,angle:0,lastShot:0,systems:{engine:1}
}));
const rounds=Array.from({length:3000},(_,i)=>({x:i%7,y:i%11,r:2}));
const world={ships,rounds};
const r=Graphics.drawEnergy(layer,{enabled:true,...world,scale:1,sim:.01,cameraX:0,cameraY:0,viewWidth:800,viewHeight:450,createSurface:makeSurface});
assert.ok(r.ships<=120&&r.rounds<=180,'Decorative effects must stay bounded');
assert.equal(ships.length,2000,'Rendering must not cull simulation state');
assert.equal(rounds.length,3000,'Rendering must not cull ordnance state');
assert.ok(images>0&&generated>0);
console.log('Next Graphics: DOM-free hull, destruction, deterministic palette, background, effect budget PASS');
