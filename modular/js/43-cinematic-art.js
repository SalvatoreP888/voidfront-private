/* Exterior finishes for the actual voxel silhouette. Nothing in this module
 * writes to a hull, projectile, component, RNG, or simulation clock. */
(function(host, factory) {
 const api = factory();
 if (typeof module === 'object' && module.exports) module.exports = api;
 else host.VFCinematicArt = api;
})(typeof globalThis === 'object' ? globalThis : this, function() {
 'use strict';
 const VERSION = 'cinematic-finish-v1', FLEET_VERSION='fleet-finish-v2', TAU = Math.PI * 2;
 let enabled = true, scenery = null, sceneryKey = '';
 const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
 function noise(n) {n = Math.imul(n | 0, 1597334677); n ^= n >>> 16; n = Math.imul(n, 2246822519); return (n >>> 0) / 4294967296;}
 function tint(hex, other, amount) {
  const rgb = s => {const n = parseInt(s.slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255];};
  const a = rgb(hex), b = rgb(other);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * amount).toString(16).padStart(2, '0')).join('');
 }
 function polygon(g, points, fill, stroke = null, width = 1) {
  g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
  if (fill) {g.fillStyle = fill; g.fill();}
  if (stroke) {g.strokeStyle = stroke; g.lineWidth = width; g.stroke();}
 }
 function plate(g, x, y, w, h, color, bevel = 2) {
  const b = Math.min(bevel, w / 4, h / 4);
  polygon(g, [[x+b,y],[x+w-b,y],[x+w,y+b],[x+w,y+h-b],[x+w-b,y+h],[x+b,y+h],[x,y+h-b],[x,y+b]], color);
  g.strokeStyle = tint(color, '#ffffff', .31); g.lineWidth = .8;
  g.beginPath(); g.moveTo(x+b,y+.7); g.lineTo(x+w-b,y+.7); g.lineTo(x+w-.6,y+b); g.stroke();
  g.strokeStyle = tint(color, '#01060b', .65);
  g.beginPath(); g.moveTo(x+.7,y+b); g.lineTo(x+.7,y+h-b); g.lineTo(x+b,y+h-.5); g.lineTo(x+w-b,y+h-.5); g.stroke();
 }
 function hullPath(g, v, cell, pad) {
  g.beginPath();
  for (let y = 0; y < v.ny; y++) {
   let start = -1;
   for (let x = 0; x <= v.nx; x++) {
    const alive = x < v.nx && v.top[x + y * v.nx] >= 0;
    if (alive && start < 0) start = x;
    if (!alive && start >= 0) {g.rect(pad + start * cell, pad + y * cell, (x - start) * cell, cell); start = -1;}
   }
  }
 }
 function boundsOf(v) {
  let x0 = v.nx, y0 = v.ny, x1 = 0, y1 = 0;
  for (let y=0;y<v.ny;y++) for(let x=0;x<v.nx;x++) if(v.top[x+y*v.nx]>=0){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);}
  return {x0,y0,x1,y1};
 }
 function naval(g, v, C, cell, pad, palette, faction, liveWeapons=false) {
  const dark = tint(palette.hull, '#07121b', .72), base = tint(palette.hull, '#263742', .18);
  g.fillStyle = base; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  // Larger plates join the construction cells into a ship, with coherent
  // lighting and seams instead of repeating the editor's module pictograms.
  for(let y=0;y<v.ny;y+=3) for(let x=0;x<v.nx;x+=4) {
   const seed=x*193+y*71+faction.length*37, variation=noise(seed);
   const col=tint(base, variation>.5?'#eaf0ed':'#07121b', Math.abs(variation-.5)*.20);
   plate(g,pad+x*cell+.7,pad+y*cell+.7,cell*4-1.4,cell*3-1.4,col,4);
   if(variation>.58){g.fillStyle=dark;g.fillRect(pad+x*cell+6,pad+y*cell+cell*3-5,cell*1.7,1.2);}
   if(variation>.82){g.strokeStyle=tint(col,'#111820',.65);g.lineWidth=.7;g.beginPath();g.moveTo(pad+x*cell+4,pad+y*cell+8);g.lineTo(pad+x*cell+19,pad+y*cell+12);g.stroke();}
  }
  const b=boundsOf(v),x=pad+b.x0*cell,y=pad+b.y0*cell,w=(b.x1-b.x0)*cell,h=(b.y1-b.y0)*cell;
  // Faction markings span real hull material and disappear with that material.
  g.fillStyle=palette.trim;g.globalAlpha=.72;
  if(faction==='machine'||faction==='conclave') {
   for(let k=0;k<4;k++){g.fillRect(x+w*(.18+k*.17),y+h*.12,2,h*.76);g.fillRect(x+w*.13,y+h*(.25+k*.15),w*.74,1);}
  } else if(faction==='militia'||faction==='pirates') {
   g.fillStyle=palette.accent;g.fillRect(x+w*.13,y+h*.16,w*.12,h*.68);g.fillStyle='#b96543';g.fillRect(x+w*.57,y+h*.57,w*.14,h*.14);
   g.fillStyle=tint(base,'#ffffff',.2);g.fillRect(x+w*.48,y+h*.2,w*.19,h*.15);
  } else if(faction==='ancients'||faction==='aurora'||faction==='synod') {
   g.fillStyle=palette.accent;g.fillRect(x+w*.13,y+h*.18,w*.78,2);g.fillRect(x+w*.13,y+h*.82,w*.78,2);
   for(let k=0;k<6;k++){g.strokeStyle=palette.trim;g.lineWidth=1.3;g.strokeRect(x+w*(.19+k*.11),y+h*.36,w*.07,h*.28);}
  } else {
   g.fillRect(x+w*.15,y+h*.44,w*.72,h*.12);
   g.fillStyle=dark;g.fillRect(x+w*.15,y+h*.48,w*.72,h*.035);
   if(faction==='frontier'||faction==='dominion')g.fillRect(x+w*.33,y+h*.12,w*.075,h*.76);
  }
  g.globalAlpha=1;
  // Windows and dorsal ridges use authored positions, not an invented outline.
  for(let i=0;i<v.blueprint.parts.length;i++) {
   const p=v.blueprint.parts[i],s=C.size(p),px=pad+p.x*cell,py=pad+p.y*cell,pw=s.w*cell,ph=s.h*cell;
   if(p.kind==='frame'||p.kind==='armor'||p.kind==='heavyArmor'||p.kind==='corridor')continue;
   const isWeapon=!!C.weapons[p.kind];
   if(isWeapon||p.kind==='thruster'||p.kind==='maneuver') {
    g.save();g.translate(px+pw/2,py+ph/2);g.rotate(p.rotation*Math.PI/2);
    const dims=C.catalog[p.kind],a=dims.w*cell,bh=dims.h*cell;
    plate(g,-a*.44,-bh*.41,a*.88,bh*.82,dark,3);
    if(isWeapon&&liveWeapons) {
     // Only the stationary mounting well belongs in the cached hull. The
     // mounted weapon renderer owns the barrel, its aim, charge and recoil.
     const radius=Math.min(a,bh)*.30;
     g.fillStyle=dark;g.beginPath();g.arc(0,0,radius,0,TAU);g.fill();
     g.strokeStyle=tint(palette.weapon,palette.hull,.42);g.lineWidth=1.2;g.stroke();
    } else if(isWeapon) {
     const beam=C.weapons[p.kind].energyOnly||C.weapons[p.kind].beam;
     plate(g,-a*.24,-bh*.3,a*.6,bh*.6,tint(palette.weapon,palette.hull,.42),2);
     g.fillStyle=beam?palette.trim:'#c2c9c9';g.fillRect(a*.10,-bh*.11,a*.40,bh*.22);
     g.fillStyle='#0b141b';g.fillRect(a*.41,-bh*.13,Math.max(2,a*.08),bh*.26);
     if(beam){g.fillStyle=palette.engine;g.fillRect(a*.39,-bh*.075,2.5,bh*.15);}
     else {g.fillStyle='#1a272e';g.fillRect(-a*.2,-bh*.07,a*.3,1.1);}
    } else {
     const nozzle=palette.engine;
     g.fillStyle='#03090e';g.fillRect(-a*.4,-bh*.32,a*.47,bh*.64);
     for(let k=0;k<3;k++){g.fillStyle=tint(nozzle,'#0b1724',.35);g.fillRect(-a*.38,-bh*.26+k*bh*.19,a*.18,bh*.13);g.fillStyle='#d4f2ef';g.fillRect(-a*.39,-bh*.24+k*bh*.19,1.2,bh*.08);}
     g.fillStyle=tint(base,'#ffffff',.25);g.fillRect(a*.05,-bh*.30,a*.22,1);g.fillRect(a*.05,bh*.30,a*.22,1);
    }
    g.restore();
   } else if(p.kind==='bridge') {
    plate(g,px+pw*.10,py+ph*.12,pw*.8,ph*.76,tint(base,'#ffffff',.12),3);
    polygon(g,[[px+pw*.22,py+ph*.23],[px+pw*.72,py+ph*.23],[px+pw*.87,py+ph*.5],[px+pw*.72,py+ph*.6],[px+pw*.22,py+ph*.6]],'#12262d',palette.shadow,.7);
    g.fillStyle=palette.window;for(let k=0;k<4;k++)g.fillRect(px+pw*(.25+k*.115),py+ph*.30,pw*.065,1.7);
   } else if(p.kind==='hangar') {
    plate(g,px+1,py+1,pw-2,ph-2,dark,2);g.fillStyle='#060b10';g.fillRect(px+pw*.12,py+ph*.22,pw*.76,ph*.58);
    g.fillStyle=palette.accent;for(let k=0;k<4;k++)g.fillRect(px+pw*(.2+k*.16),py+ph*.8,pw*.08,1.8);
   } else {
    plate(g,px+pw*.13,py+ph*.15,pw*.74,ph*.70,tint(base,'#07131c',.22),3);
    g.fillStyle=dark;for(let k=0;k<3;k++)g.fillRect(px+pw*.28,py+ph*(.32+k*.14),pw*.44,Math.max(1,cell*.07));
    if(p.kind==='shield'||p.kind==='reactor'||p.kind==='warp'){g.fillStyle=palette.trim;g.fillRect(px+pw*.7,py+ph*.26,1.8,ph*.46);}
   }
  }
 }
 function organic(g,v,C,cell,pad,palette) {
  g.fillStyle=tint(palette.hull,'#0f1420',.22);g.fillRect(0,0,g.canvas.width,g.canvas.height);
  const b=boundsOf(v),cx=pad+(b.x0+b.x1)*cell/2,cy=pad+(b.y0+b.y1)*cell/2,w=(b.x1-b.x0)*cell,h=(b.y1-b.y0)*cell;
  for(let k=0;k<9;k++) {
   const x=cx+(k-4)*w*.103;
   g.strokeStyle=k%2?palette.shadow:tint(palette.hull,palette.bright,.17);g.lineWidth=w*.027;
   g.beginPath();g.moveTo(x-w*.08,cy-h*.5);g.bezierCurveTo(x+w*.09,cy-h*.2,x+w*.09,cy+h*.2,x-w*.08,cy+h*.5);g.stroke();
   g.strokeStyle=palette.dark;g.lineWidth=1.4;g.stroke();
  }
  g.strokeStyle=palette.accent;g.globalAlpha=.45;g.lineWidth=2;
  for(let k=0;k<6;k++){const y=cy+(k-2.5)*h*.12;g.beginPath();g.moveTo(cx-w*.35,y);g.bezierCurveTo(cx-w*.1,y+h*.12,cx+w*.1,y-h*.12,cx+w*.43,y);g.stroke();}
  g.globalAlpha=1;
  for(const p of v.blueprint.parts) {
   if(!C.weapons[p.kind]&&!['reactor','bridge','thruster','maneuver'].includes(p.kind))continue;
   const s=C.size(p),x=pad+(p.x+s.w/2)*cell,y=pad+(p.y+s.h/2)*cell,r=Math.min(s.w,s.h)*cell*.4;
   g.fillStyle=palette.dark;g.beginPath();g.ellipse(x,y,r*1.3,r*.75,0,0,TAU);g.fill();
   g.strokeStyle=palette.shadow;g.lineWidth=2;g.stroke();
   g.fillStyle=p.kind==='bridge'?palette.window:palette.accent;g.beginPath();g.ellipse(x+r*.2,y,r*.43,r*.23,0,0,TAU);g.fill();
  }
 }
 function saucer(g,v,C,cell,pad,palette) {
  const b=boundsOf(v),cx=pad+(b.x0+b.x1)*cell/2,cy=pad+(b.y0+b.y1)*cell/2,rx=(b.x1-b.x0)*cell*.5,ry=(b.y1-b.y0)*cell*.5;
  const grad=g.createRadialGradient(cx-rx*.3,cy-ry*.35,1,cx,cy,Math.max(rx,ry));
  grad.addColorStop(0,tint(palette.hull,'#ffffff',.5));grad.addColorStop(.4,palette.hull);grad.addColorStop(.74,palette.shadow);grad.addColorStop(.86,palette.hull);grad.addColorStop(1,palette.dark);
  g.fillStyle=grad;g.fillRect(0,0,g.canvas.width,g.canvas.height);
  for(const r of [.32,.53,.74,.89]){g.strokeStyle=r===.74?palette.engine:palette.shadow;g.lineWidth=r===.74?2:1.2;g.beginPath();g.ellipse(cx,cy,rx*r,ry*r,0,0,TAU);g.stroke();}
  for(let i=0;i<20;i++){const a=i/20*TAU;g.strokeStyle=palette.dark;g.lineWidth=.8;g.beginPath();g.moveTo(cx+Math.cos(a)*rx*.56,cy+Math.sin(a)*ry*.56);g.lineTo(cx+Math.cos(a)*rx*.94,cy+Math.sin(a)*ry*.94);g.stroke();}
  g.fillStyle=palette.accent;g.beginPath();g.ellipse(cx,cy,rx*.20,ry*.20,0,0,TAU);g.fill();g.strokeStyle=palette.bright;g.lineWidth=1.2;g.stroke();
  for(const p of v.blueprint.parts)if(C.weapons[p.kind]){const s=C.size(p),x=pad+(p.x+s.w/2)*cell,y=pad+(p.y+s.h/2)*cell;g.fillStyle=palette.dark;g.beginPath();g.arc(x,y,cell*.25,0,TAU);g.fill();g.fillStyle=palette.engine;g.beginPath();g.arc(x,y,cell*.12,0,TAU);g.fill();}
 }
 function bake(v,C,makeSurface,health,patch=null,warfare=false) {
  const cell=12,pad=10,w=v.nx*cell+pad*2,h=v.ny*cell+pad*2,c=patch?.canvas||makeSurface(w,h),g=c.getContext('2d'),bp=v.blueprint,palette=C.paletteFor(bp.faction);
  g.save();if(patch){const r=patch.rect;g.beginPath();g.rect(pad+r.x*cell-2,pad+r.y*cell-2,r.w*cell+4,r.h*cell+4);g.clip();}
  g.clearRect(0,0,w,h);g.save();hullPath(g,v,cell,pad);g.clip();
  if(['xenohive','sporehost'].includes(bp.faction))organic(g,v,C,cell,pad,palette);
  else if(bp.faction==='veyra')saucer(g,v,C,cell,pad,palette);
  else naval(g,v,C,cell,pad,palette,bp.faction,warfare);
  // Skin wear follows the actual component health; the union clip above
  // prevents paint crossing any deleted cell or reconnecting a severed hull.
  for(let i=0;i<bp.parts.length;i++)if((health[i]??1)<.85) {
   const p=bp.parts[i],s=C.size(p),damage=1-(health[i]??1);
   g.fillStyle=`rgba(15,10,8,${Math.min(.8,damage*.8)})`;g.fillRect(pad+p.x*cell,pad+p.y*cell,s.w*cell,s.h*cell);
   g.strokeStyle='#9b684a';g.globalAlpha=damage*.8;g.lineWidth=1;
   for(let k=0;k<4;k++){const x=pad+(p.x+noise(i*13+k)*s.w)*cell,y=pad+(p.y+noise(i*17+k)*s.h)*cell;g.beginPath();g.moveTo(x,y);g.lineTo(x+cell*.6,y-cell*.22);g.stroke();}g.globalAlpha=1;
  }
  const sheen=g.createLinearGradient(0,0,w*.4,h);sheen.addColorStop(0,'#f2f2d72c');sheen.addColorStop(.48,'#dae5e100');sheen.addColorStop(1,'#010a1480');g.fillStyle=sheen;g.fillRect(0,0,w,h);
  if(warfare){
   // Actual armor plates and surviving decks remain readable through damage.
   for(let i=0;i<bp.parts.length;i++){
    const part=bp.parts[i],size=C.size(part),hp=health[i]??1,x=pad+part.x*cell,y=pad+part.y*cell;
    if(part.kind==='armor'||part.kind==='heavyArmor'){
     const heavy=part.kind==='heavyArmor';g.fillStyle=tint(palette.hull,'#c8d3d0',heavy?.19:.09);g.globalAlpha=.42*hp;g.fillRect(x+1,y+1,size.w*cell-2,size.h*cell-2);g.globalAlpha=1;g.strokeStyle=heavy?'#101c22b0':'#17242a70';g.lineWidth=heavy?1.3:.7;g.strokeRect(x+.7,y+.7,size.w*cell-1.4,size.h*cell-1.4);
     if(heavy){g.fillStyle='#c7d4d078';g.fillRect(x+2,y+2,Math.max(1,size.w*cell-4),.8);}
    }else if(hp<.65&&hp>0){g.fillStyle='#16242b';g.globalAlpha=(1-hp)*.55;g.fillRect(x+2,y+2,size.w*cell-4,size.h*cell-4);g.globalAlpha=1;}
   }
   // Breach rims expose dark structural webs where construction was removed.
   for(let y=0;y<v.ny;y++)for(let x=0;x<v.nx;x++)if(v.top[x+y*v.nx]>=0){
    const index=v.partAt?.[x+y*v.nx],p=bp.parts[index];if(!p||(health[index]??1)>.94)continue;
    for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=v.nx||yy>=v.ny||v.top[xx+yy*v.nx]>=0)continue;
     const px=pad+x*cell,py=pad+y*cell;g.strokeStyle='#0b1013';g.lineWidth=3;g.beginPath();if(dx){const ex=px+(dx>0?cell-1:1);g.moveTo(ex,py);g.lineTo(ex,py+cell);}else{const ey=py+(dy>0?cell-1:1);g.moveTo(px,ey);g.lineTo(px+cell,ey);}g.stroke();g.strokeStyle='#a08160';g.lineWidth=.7;g.stroke();
    }
   }
  }
  // Top/left rim light and bottom/right contact shade, only on exposed edges.
  for(let y=0;y<v.ny;y++)for(let x=0;x<v.nx;x++)if(v.top[x+y*v.nx]>=0){const px=pad+x*cell,py=pad+y*cell;
   if(y===0||v.top[x+(y-1)*v.nx]<0){g.fillStyle='#e0ece78c';g.fillRect(px,py,cell,1.2);}
   if(x===0||v.top[x-1+y*v.nx]<0){g.fillStyle='#c4d9da65';g.fillRect(px,py,1,cell);}
   if(y===v.ny-1||v.top[x+(y+1)*v.nx]<0){g.fillStyle='#030a10b8';g.fillRect(px,py+cell-2,cell,2);}
   if(x===v.nx-1||v.top[x+1+y*v.nx]<0){g.fillStyle='#030a10a8';g.fillRect(px+cell-1.5,py,1.5,cell);}
  }
  g.restore();g.restore();c.__vfAtlasVersion=(c.__vfAtlasVersion||0)+1;
  return {canvas:c,ox:-(pad+v.nx*cell/2)*v.cs/cell,oy:-(pad+v.ny*cell/2)*v.cs/cell,w:w*v.cs/cell,h:h*v.cs/cell,cutaway:false,finish:warfare?FLEET_VERSION:VERSION,cinematic:true};
 }
 function background(g,width,height,x,y,makeSurface) {
  const key=Math.round(width/64)+':'+Math.round(height/64);
  if(!scenery||key!==sceneryKey){
   sceneryKey=key;const w=Math.min(1600,Math.ceil(width)+160),h=Math.min(1100,Math.ceil(height)+120),c=makeSurface(w,h),b=c.getContext('2d');
   b.fillStyle='#03070b';b.fillRect(0,0,w,h);
   for(let k=0;k<18;k++){const cx=w*(.08+k*.055),cy=h*(.76-.38*k/18+Math.sin(k*.8)*.09),r=w*(.08+noise(k+31)*.14),grad=b.createRadialGradient(cx,cy,0,cx,cy,r);grad.addColorStop(0,k%3?'#18384719':'#51493316');grad.addColorStop(.45,'#152b3510');grad.addColorStop(1,'#06101900');b.fillStyle=grad;b.fillRect(cx-r,cy-r,r*2,r*2);}
   for(let k=0;k<800;k++){const px=noise(k*11+89)*w,py=noise(k*17+42)*h,bright=noise(k*31+7);b.fillStyle=bright>.98?'#f5e1ba':bright>.91?'#b8d5dc':'#556977';b.globalAlpha=.15+bright*.45;const size=bright>.98?1.3:.65;b.fillRect(px,py,size,size);if(bright>.995){b.globalAlpha=.18;b.fillRect(px-2,py+.3,5,.5);b.fillRect(px+.3,py-2,.5,5);}}
   b.globalAlpha=1;scenery=c;
  }
  g.drawImage(scenery,-50-(x-.5)*28,-35-(y-.5)*20,width+100,height+70);
 }
 function configure(p={}){if(typeof p.enabled==='boolean')enabled=p.enabled;return{enabled};}
 return {VERSION,FLEET_VERSION,bake,background,configure,noise,get enabled(){return enabled;}};
});
