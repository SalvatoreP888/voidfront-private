/* Voidfront Next Graphics — independent, opt-in visual pipeline.
 * Consumes current physical hull grids and read-only battle state.
 * Does not touch simulation, random number streams, weapons, or saves.
 * Plain Canvas2D sprite baking; output sprites render through both existing
 * WebGPU atlas backend and Canvas2D. No network/dependencies.
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.VFNextGraphics=api;
})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const VERSION='graphics-next-0.1',TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const colorCache=new Map();
const DEFAULT_PALETTES=[
 {hull:'#9baeba',shadow:'#344657',dark:'#172633',trim:'#70cce8',bright:'#e7faff',accent:'#efb775'},
 {hull:'#9287a1',shadow:'#382b48',dark:'#241c35',trim:'#bb9be5',bright:'#fff0ff',accent:'#b9f48f'}
];
function hash(x,y=0,z=0){
 let n=Math.imul((x|0)^0x51e7,374761393)^Math.imul((y|0)^0x6d2b,668265263)^Math.imul((z|0)^0x7f19,1274126177);
 n=Math.imul(n^(n>>>13),1274126177);return(n^(n>>>16))>>>0;
}
function unit(x,y=0,z=0){return hash(x,y,z)/4294967296;}
function tint(hex,light){
 const k=String(hex||'#889baa')+':'+Math.round(light*40),hit=colorCache.get(k);if(hit)return hit;
 const v=/^#([a-f0-9]{6})$/i.exec(hex||'')?.[1]||'889baa',q=parseInt(v,16),l=Math.round(light*40)/40;
 const c=[(q>>>16)&255,(q>>>8)&255,q&255].map(t=>Math.round(clamp(t*l,0,255)));
 const result='rgb('+c.join(',')+')';if(colorCache.size>1800)colorCache.clear();colorCache.set(k,result);return result;
}
function partKindMap(v,components){
 const bp=v.blueprint,plane=v.nx*v.ny,map=new Array(plane);
 if(!bp||!Array.isArray(bp.parts)||!components||typeof components.size!=='function')return map;
 for(let k=0;k<bp.parts.length;k++){
  const part=bp.parts[k];if(!part||!Number.isFinite(part.x)||!Number.isFinite(part.y))continue;
  const size=components.size(part);if(!size)continue;
  for(let y=Math.max(0,part.y);y<Math.min(v.ny,part.y+size.h);y++)
   for(let x=Math.max(0,part.x);x<Math.min(v.nx,part.x+size.w);x++)map[x+y*v.nx]=part.kind;
 }
 return map;
}
function surfaceCells(v,cutaway=false){
 const nx=v.nx|0,ny=v.ny|0,nz=v.nz|0,plane=nx*ny,top=v.top,mat=v.mat;
 if(!top||!mat||nx<=0||ny<=0||nz<=0||plane>16384)return[];
 const cells=[];
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const p=x+y*nx;let z=Math.min(nz-1,top[p]|0);
  if(z<0)continue;if(cutaway)z=Math.min(z,1);
  while(z>=0&&!mat[p+z*plane])z--;
  if(z<0)continue;
  const i=p+z*plane;
  cells.push({x,y,z,material:mat[i],health:v.hp?Number(v.hp[i]):240});
 }
 return cells;
}
function paintHull(v,team,cutaway,palette,makeSurface,components){
 if(typeof makeSurface!=='function')throw Error('Next Graphics requires the existing surface provider');
 const nx=v.nx|0,ny=v.ny|0,nz=v.nz|0;
 if(nx<=0||ny<=0||nx*ny>16384)throw Error('Invalid hull dimensions');
 const cell=v.componentVersion?10:nx<32?9:7,pad=18,bx=pad+nz*.65,by=pad+nz*.85;
 const width=Math.ceil(nx*cell+pad*2+nz*2),height=Math.ceil(ny*cell+pad*2+nz*2);
 const previous=v.sprite?.canvas,c=previous&&previous.width===width&&previous.height===height?previous:makeSurface(width,height),g=c.getContext('2d');
 if(!g)throw Error('No Canvas2D context for hull sprite');
 g.clearRect(0,0,width,height);
 c.__vfAtlasVersion=((c.__vfAtlasVersion|0)+1)&0x7fffffff;
 const pal={...DEFAULT_PALETTES[team===1?1:0],...(palette||{})},kinds=partKindMap(v,components);
 const cells=surfaceCells(v,cutaway),organic=v.factionStyle==='xenohive'||v.blueprint?.faction==='xenohive';
 const crystal=v.factionStyle==='crystal'||v.blueprint?.faction==='crystal';
 const occupied=new Int16Array(nx*ny);occupied.fill(-1);
 for(const p of cells)occupied[p.x+p.y*nx]=p.z;
 const at=(x,y)=>x<0||x>=nx||y<0||y>=ny?-1:occupied[x+y*nx];
 g.imageSmoothingEnabled=false;
 // Underpainting is strictly occupancy-based. Missing physical cells stay holes.
 for(const p of cells){
  const {x,y,z,material,health}=p,px=bx+x*cell,py=by+y*cell-(z+1)*1.55;
  const below=at(x,y+1),right=at(x+1,y),above=at(x,y-1),left=at(x-1,y);
  const variation=unit(x>>2,y>>2,nx+ny),charring=health>0&&health<110;
  const kind=kinds[x+y*nx]||'';
  let base=material===2?pal.hull:material===3?pal.shadow:material===4?pal.trim:material===5?pal.accent:material===6?pal.dark:material===7?pal.dark:material===8?pal.trim:material===9?pal.accent:pal.hull;
  if(kind==='armor'||kind==='heavyArmor')base=pal.hull;
  if(kind==='corridor'||kind==='crew'||kind==='cargo')base=pal.shadow;
  if(kind==='reactor'||kind==='battery'||kind==='warp'||kind==='shield')base=pal.dark;
  if(kind==='sensor'||kind==='bridge')base=pal.hull;
  if(kind==='thruster'||kind==='maneuver')base=pal.shadow;
  if(cutaway)base=(material===5||kind==='reactor')?pal.accent:kind==='thruster'?pal.trim:pal.shadow;
  if(charring)base=pal.shadow;
  // Height faces, occlusion and bevels communicate volume from a fixed light.
  if(below<z){g.fillStyle=tint(pal.dark,.65);g.fillRect(px,py+cell-.3,cell,(z-below)*1.55+1.5);}
  if(right<z){g.fillStyle=tint(pal.shadow,.72);g.fillRect(px+cell-.85,py+.4,1.7,cell+(z-right)*1.05);}
  if(left<z){g.fillStyle=tint(pal.bright,.50);g.fillRect(px-.4,py+.8,.95,cell+(z-left)*.45);}
  const light=clamp(.72+z*.043+variation*.19+(above<z?.10:0)-(below<z?.075:0),.48,1.22);
  g.fillStyle=tint(base,light);g.fillRect(px,py,cell-.12,cell-.12);
  g.fillStyle=tint(pal.bright,.95);g.globalAlpha=above<z?.34:.12;g.fillRect(px+.6,py+.5,cell-1.2,Math.max(.65,cell*.12));g.globalAlpha=1;
  g.fillStyle=tint(pal.dark,.78);g.globalAlpha=.42;g.fillRect(px+.5,py+cell-1.2,cell-1,Math.max(.6,cell*.16));g.globalAlpha=1;
  if(x%3===0||y%4===0){g.fillStyle=tint(pal.dark,.8);g.globalAlpha=.27;if(x%3===0)g.fillRect(px,py,.7,cell);if(y%4===0)g.fillRect(px,py,cell,.7);g.globalAlpha=1;}
  // Each part has a recognizable visual language, without painting empty cells.
  if(charring){g.fillStyle='#151017';g.globalAlpha=.78;g.fillRect(px+1,py+1,cell-2,cell-2);g.fillStyle='#fa8249';g.globalAlpha=.45+unit(x,y,1)*.3;g.fillRect(px+1,py+cell-2.4,cell*.33,1);g.globalAlpha=1;}
  else if(kind==='reactor'||kind==='battery'||material===5){g.fillStyle=pal.trim;g.fillRect(px+cell*.23,py+cell*.20,cell*.54,cell*.60);g.fillStyle=pal.bright;g.fillRect(px+cell*.42,py+cell*.34,cell*.16,cell*.32);}
  else if(kind==='thruster'||kind==='maneuver'||material===4){g.fillStyle=pal.dark;g.fillRect(px+1,py+cell*.27,cell-2,cell*.44);g.fillStyle=pal.trim;g.fillRect(px+cell*.3,py+cell*.36,cell*.4,cell*.24);}
  else if(kind==='hangar'||material===6){g.fillStyle=pal.dark;g.fillRect(px+1,py+1.2,cell-2,cell-2.4);g.fillStyle=pal.accent;g.globalAlpha=.7;g.fillRect(px+1.4,py+cell*.55,cell-2.8,.8);g.globalAlpha=1;}
  else if(kind==='bridge'||kind==='sensor'||material===7){g.fillStyle=pal.bright;g.globalAlpha=.7;g.fillRect(px+cell*.18,py+cell*.27,cell*.20,cell*.24);g.fillRect(px+cell*.62,py+cell*.27,cell*.20,cell*.24);g.globalAlpha=1;}
  else if(/cannon|gun|laser|rail|flak|missile|torpedo|pulse|lens|convergence|blaster/i.test(kind)||material===8){g.fillStyle=pal.dark;g.fillRect(px+1,py+cell*.34,cell-2,cell*.32);g.fillStyle=pal.trim;g.fillRect(px+cell*.48,py+cell*.4,cell*.47,cell*.15);}
  else if(material===9){g.fillStyle=pal.accent;g.globalAlpha=.75;g.fillRect(px+.7,py+cell*.46,cell-1.4,1.1);g.globalAlpha=1;}
  else if(organic){g.strokeStyle=pal.trim;g.globalAlpha=.34;g.lineWidth=.8;g.beginPath();g.moveTo(px+1,py+cell-1);g.quadraticCurveTo(px+cell*.35,py+1,px+cell-1,py+1);g.stroke();g.globalAlpha=1;}
  else if(crystal){g.fillStyle=pal.bright;g.globalAlpha=.23;g.beginPath();g.moveTo(px,py);g.lineTo(px+cell,py);g.lineTo(px+cell*.27,py+cell);g.closePath();g.fill();g.globalAlpha=1;}
  else if(unit(x,y,nz)>.77&&cell>=7){g.fillStyle=pal.dark;g.globalAlpha=.52;g.fillRect(px+2,py+cell*.30,cell-4,.7);g.fillRect(px+2,py+cell*.53,cell-4,.7);g.globalAlpha=1;}
 }
 // Whole-hull light and wear are alpha-clipped: fractures remain physically open.
 g.save();g.globalCompositeOperation='source-atop';
 const gradient=g.createLinearGradient(0,0,width,height);
 gradient.addColorStop(0,'#f0f9ff28');gradient.addColorStop(.45,'#ffffff00');gradient.addColorStop(1,'#02081278');
 g.fillStyle=gradient;g.fillRect(0,0,width,height);
 g.restore();g.globalAlpha=1;g.globalCompositeOperation='source-over';
 return{canvas:c,ox:-(bx+nx*cell/2)*v.cs/cell,oy:-(by+ny*cell/2)*v.cs/cell,w:width*v.cs/cell,h:height*v.cs/cell,cutaway,vfStyle:'next'};
}
function smooth(t){return t*t*(3-2*t);}
function noise(x,y){
 const ix=Math.floor(x),iy=Math.floor(y),a=smooth(x-ix),b=smooth(y-iy);
 const ab=unit(ix,iy),bb=unit(ix+1,iy),cb=unit(ix,iy+1),db=unit(ix+1,iy+1);
 return(ab+(bb-ab)*a)*(1-b)+(cb+(db-cb)*a)*b;
}
let nebula=null,energy=null;
function createNebula(createSurface){
 const w=640,h=400,c=createSurface(w,h),g=c.getContext('2d'),img=g.createImageData(w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h;let t=0,amp=.60,scale=3.1;
  for(let i=0;i<4;i++){t+=noise(u*scale+14,v*scale+37)*amp;scale*=2.08;amp*=.48;}
  const ribbon=Math.exp(-Math.pow((v-.63+u*.27+Math.sin(u*6.2)*.085)*4.2,2));
  const layer=clamp((t-.30)*ribbon*2.0,0,1),dust=noise(u*12.7+3,v*12.7+9);
  const cloud=Math.pow(layer,1.28)*(.36+dust*.78),i=(y*w+x)*4;
  const edge=Math.pow(Math.abs(u-.5)*1.45,2)+Math.pow(Math.abs(v-.5)*1.4,2);
  img.data[i]=clamp(3+cloud*41-edge*3,0,255);
  img.data[i+1]=clamp(6+cloud*50-edge*6,0,255);
  img.data[i+2]=clamp(15+cloud*77-edge*8,0,255);
  img.data[i+3]=255;
 }
 g.putImageData(img,0,0);
 // Seeded star clusters are baked once, not regenerated each frame.
 for(let i=0;i<540;i++){
  const x=unit(i,11)*w,y=unit(i,29)*h,r=.4+unit(i,45)*1.25;
  const l=unit(i,13),alpha=.12+l*.52;
  g.globalAlpha=alpha;g.fillStyle=i%7===0?'#a5c7ff':'#e5f1ff';
  g.fillRect(x,y,r,r);
  if(i%67===0){g.globalAlpha=.10;g.fillRect(x-6,y,12,.7);g.fillRect(x,y-6,.7,12);}
 }
 g.globalAlpha=1;return c;
}
function drawBackdrop(g,opt){
 if(!g||!opt||!(opt.width>0)||!(opt.height>0))return;
 const createSurface=opt.createSurface||((w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;});
 if(!nebula)nebula=createNebula(createSurface);
 const x=clamp(((opt.cameraX||0)-(opt.centerX||0))*.00023,-32,32),
       y=clamp(((opt.cameraY||0)-(opt.centerY||0))*.00023,-24,24);
 g.save();g.fillStyle='#02050c';g.fillRect(0,0,opt.width,opt.height);
 g.globalAlpha=1;g.imageSmoothingEnabled=true;
 g.drawImage(nebula,-48-x,-34-y,opt.width+96,opt.height+68);
 g.restore();
}
function energyTexture(createSurface){
 if(energy)return energy;
 const c=createSurface(96,96),g=c.getContext('2d'),gr=g.createRadialGradient(48,48,0,48,48,48);
 gr.addColorStop(0,'#ffffffd5');gr.addColorStop(.13,'#dff4ffb0');gr.addColorStop(.35,'#72c4f86b');gr.addColorStop(.65,'#3764dd22');gr.addColorStop(1,'#08092b00');
 g.fillStyle=gr;g.fillRect(0,0,96,96);energy=c;return c;
}
function drawEnergy(g,opt){
 if(!g||!opt||!opt.enabled)return{ships:0,rounds:0};
 const {ships=[],rounds=[],scale=0,sim=0,cameraX=0,cameraY=0,viewWidth=0,viewHeight=0}=opt;
 if(!(scale>0))return{ships:0,rounds:0};
 const tex=energyTexture(opt.createSurface||((w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;}));
 const halfW=viewWidth/scale/2,halfH=viewHeight/scale/2;
 const visible=(x,y,r)=>Math.abs(x-cameraX)<=halfW+r&&Math.abs(y-cameraY)<=halfH+r;
 let nShips=0,nRounds=0;
 g.save();g.globalCompositeOperation='screen';
 // Bounded cosmetic pass. No actor is skipped in physics or original draw pass.
 for(const s of ships){
  if(nShips>=120)break;
  if(!s||!s.alive||s.transit||s.warp>0||!visible(s.x,s.y,s.r*2)||s.r*scale<5)continue;
  const throttle=clamp(s.flame||0,0,1),shotAge=sim-(s.lastShot??-100);
  if(throttle>.03&&(s.systems?.engine??1)>.08){
   const radius=Math.max(s.r*.3,4/scale),dx=Math.cos(s.angle||0),dy=Math.sin(s.angle||0);
   const x=s.x-dx*s.r*.75,y=s.y-dy*s.r*.75;
   g.globalAlpha=.11+.20*throttle;
   g.drawImage(tex,x-radius,y-radius,radius*2,radius*2);nShips++;
  }
  if(shotAge>=0&&shotAge<.13&&nShips<120){
   const radius=Math.max(5/scale,s.r*.29),x=s.x+Math.cos(s.angle||0)*s.r*.65,y=s.y+Math.sin(s.angle||0)*s.r*.65;
   g.globalAlpha=(1-shotAge/.13)*.28;g.drawImage(tex,x-radius,y-radius,radius*2,radius*2);nShips++;
  }
 }
 for(const p of rounds){
  if(nRounds>=180)break;
  if(!p||!visible(p.x,p.y,18/scale))continue;
  if(p.r*scale<.3)continue;
  const radius=Math.max(p.r*2.2,2.8/scale);
  g.globalAlpha=.17+Math.min(.24,(p.r||0)*.04);
  g.drawImage(tex,p.x-radius,p.y-radius,radius*2,radius*2);nRounds++;
 }
 g.restore();return{ships:nShips,rounds:nRounds};
}
function resetCache(){nebula=null;energy=null;colorCache.clear();}
return{VERSION,hash,unit,tint,surfaceCells,partKindMap,paintHull,drawBackdrop,drawEnergy,resetCache};
});
