/* Original weapon presentation. Cached authored procedural sprites, one textured
 * quad per physical round. Uses the actual projectile/mount transform; never
 * touches trajectories, hit radii, damage, clocks, saves or simulation RNG. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFWeaponArt=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const VERSION='weapon-art-v1',TAU=Math.PI*2,cache=new Map(),MAX_TEXTURES=128;
let factory=null,enabled=true;const stats={rounds:0,mounts:0,muzzles:0,beams:0,textures:0};
const colors={kinetic:'#ffc783',rail:'#8bd6ff',plasma:'#ffad70',missile:'#ffc178',crystal:'#95f3de',ion:'#b4a3ff',flak:'#ffdd99',corrosive:'#b9df6b',disc:'#b9adff',bolt:'#ffb463',beam:'#9edfff'};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function family(kind='',p={}){if(p.fragment)return'kinetic';if(p.seeker||/missile|rocket|torpedo|siegeKinetic|ambush/i.test(kind))return'missile';if(/rail|gauss|coil|massDriver|spinal/i.test(kind))return'rail';if(/crystal|prism|needleBloom/i.test(kind))return'crystal';if(/corros|caustic|spore|bio/i.test(kind))return'corrosive';if(/disc|lens|convergence|phase/i.test(kind))return'disc';if(/ion|disrupt|shear/i.test(kind))return'ion';if(/plasma|thermal|solar|turbo/i.test(kind))return'plasma';if(p.pd||/flak|intercept/i.test(kind))return'flak';if(/laser|beam|lance/i.test(kind))return'beam';if(/cannon|round|shell|kinetic|canister|fort/i.test(kind))return'kinetic';return'bolt';}
function setSurface(fn){factory=fn;cache.clear();stats.textures=0;}
function polygon(g,points,fill){g.fillStyle=fill;g.beginPath();g.moveTo(...points[0]);for(let i=1;i<points.length;i++)g.lineTo(...points[i]);g.closePath();g.fill();}
function glow(g,x,y,rx,ry,color,alpha=1){g.save();g.translate(x,y);g.scale(rx,ry);const a=g.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,'#fffaf3');a.addColorStop(.12,color+'dc');a.addColorStop(.42,color+'60');a.addColorStop(1,color+'00');g.globalAlpha=alpha;g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore();}
function texture(type,fam,color){
 if(!['round','mount','muzzle','beam'].includes(type))throw new TypeError('Unknown weapon sprite type');
 if(!Object.hasOwn(colors,fam))fam='bolt';
 const tint=/^#[0-9a-f]{6}$/i.test(color||'')?color:colors[fam];let key=type+':'+fam+':'+tint;
 if(cache.has(key))return cache.get(key);
 if(cache.size>=MAX_TEXTURES-44){key=type+':'+fam+':'+colors[fam];if(cache.has(key))return cache.get(key);}
 if(!factory)return null;
 const c=factory(160,64),g=c.getContext('2d');if(!g)return null;const col=cache.size>=MAX_TEXTURES-44?colors[fam]:tint;
 // All projectile tips are at (128,32); muzzle origins at (32,32).
 if(type==='round'){
  const grad=g.createLinearGradient(10,0,127,0);grad.addColorStop(0,col+'00');grad.addColorStop(.6,col+'50');grad.addColorStop(1,col+'e0');
  polygon(g,[[8,31],[115,27],[129,32],[115,37],[8,33]],grad);
  glow(g,116,32,30,fam==='plasma'?15:8,col,.55);
  if(fam==='missile'){
   polygon(g,[[16,32],[80,24],[94,32],[80,40]],grad);glow(g,80,32,31,10,col,.8);
   polygon(g,[[82,27],[113,27],[130,32],[113,37],[82,37]],'#728391');
   polygon(g,[[85,27],[116,29],[124,32],[86,32]],'#d7e0e3');
   polygon(g,[[94,27],[82,19],[88,31]],'#455a70');polygon(g,[[94,37],[82,45],[88,33]],'#455a70');
   g.fillStyle=col;g.fillRect(103,28,3,8);g.fillStyle='#fff1d0';g.fillRect(78,30,10,4);
  }else if(fam==='crystal'){
   polygon(g,[[82,32],[104,20],[130,32],[104,44]],'#246d76');polygon(g,[[84,32],[105,22],[127,32]],col);polygon(g,[[105,22],[114,32],[104,43]],'#e5fff3');
  }else if(fam==='corrosive'){
   glow(g,111,32,19,15,col,.65);g.fillStyle='#42552d';g.beginPath();g.ellipse(111,32,16,10,0,0,TAU);g.fill();
   g.fillStyle=col;g.beginPath();g.ellipse(116,30,11,6,-.15,0,TAU);g.fill();g.fillStyle='#f0ffd4';g.beginPath();g.ellipse(121,29,4,2,0,0,TAU);g.fill();
  }else if(fam==='disc'){
   g.strokeStyle=col;g.lineWidth=3;g.beginPath();g.ellipse(110,32,18,12,0,0,TAU);g.stroke();g.strokeStyle='#f2efff';g.lineWidth=1;g.beginPath();g.ellipse(111,32,16,8,0,0,TAU);g.stroke();glow(g,111,32,12,6,col,.9);
  }else if(fam==='plasma'||fam==='ion'||fam==='bolt'||fam==='beam'){
   glow(g,114,32,24,fam==='plasma'?11:7,col,.8);polygon(g,[[68,32],[111,28],[130,32],[111,36]],col);polygon(g,[[92,32],[116,30.5],[130,32],[116,33.5]],'#fffaf2');
  }else{
   polygon(g,[[56,30],[118,29],[130,32],[118,35],[56,34]],col);polygon(g,[[88,31],[122,30.8],[130,32],[122,33.2],[88,33]],'#fff8e6');
   if(fam==='rail'){g.strokeStyle=col+'66';g.lineWidth=1;for(const x of [60,80,100]){g.beginPath();g.ellipse(x,32,2,6,0,0,TAU);g.stroke();}}
  }
 }else if(type==='mount'){
  // Low-profile armored turret: fixed mount footprint, beveled yoke, actual barrel.
  const twin=fam==='kinetic'||fam==='flak';
  polygon(g,[[30,17],[50,12],[75,18],[82,32],[75,46],[50,52],[30,47],[22,32]],'#101b29');
  polygon(g,[[30,19],[50,15],[72,20],[77,32],[70,44],[50,48],[29,44],[26,32]],'#596c80');
  polygon(g,[[30,19],[50,15],[71,20],[66,27],[34,27]],'#b2c0c8');
  polygon(g,[[34,29],[69,25],[78,32],[69,39],[34,36]],'#2b3d50');
  for(const y of twin?[25,39]:[32]){g.fillStyle='#0d1420';g.fillRect(58,y-4,73,8);g.fillStyle='#8d9caa';g.fillRect(62,y-3,59,3);g.fillStyle='#364c60';g.fillRect(62,y,61,3);g.fillStyle=col;g.fillRect(119,y-2,6,4);g.fillStyle='#0b111a';g.fillRect(128,y-3,4,6);}
  if(fam==='rail'||fam==='ion')for(let x=71;x<117;x+=9){g.fillStyle=col+'b0';g.fillRect(x,23,3,18);}
  g.fillStyle=col;g.fillRect(35,21,3,4);g.fillRect(35,39,3,4);g.fillStyle='#152432';g.fillRect(45,24,8,16);
 }else if(type==='muzzle'){
  glow(g,43,32,31,16,col,.75);polygon(g,[[31,29],[104,32],[31,35],[49,32]],'#fff4cf');
  polygon(g,[[32,31],[79,20],[55,31],[107,32],[55,33],[79,44],[32,33]],col+'b0');glow(g,34,32,8,5,'#fff2d7',.85);
 }else if(type==='beam'){
  const a=g.createLinearGradient(0,0,160,0);a.addColorStop(0,col+'70');a.addColorStop(.12,col+'c0');a.addColorStop(.8,col+'a0');a.addColorStop(1,col+'10');
  polygon(g,[[0,29],[151,27],[160,32],[151,37],[0,35]],a);polygon(g,[[0,31],[153,30.8],[160,32],[153,33.2],[0,33]],'#fff9ec');
 }
 const result={canvas:c};cache.set(key,result);stats.textures=cache.size;return result;
}
function round(g,p,scale){
 if(!enabled||p._gone||p._intercepted||!Number.isFinite(p.x+p.y+p.vx+p.vy)||!(scale>0))return false;
 const fam=family(p.kind,p),tex=texture('round',fam,p.color);if(!tex)return false;
 const tiny=!!p.fighterRound||!!p.fragment,missile=fam==='missile';
 // Atlas padding must not shrink luminous cores into unreadable subpixels.
 const weight=tiny?1:clamp(.85+Math.log2(1+Math.max(0,p.damage||0))/12,.9,1.6);
 const length=clamp((tiny?9:missile?26:fam==='rail'?36:24)*weight,5/scale,72/scale),height=clamp((tiny?12:missile?24:fam==='plasma'||fam==='disc'?30:20)*weight,8/scale,48/scale);
 g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(p.vy,p.vx));g.imageSmoothingEnabled=true;g.drawImage(tex.canvas,-length*.8,-height*.5,length,height);g.restore();stats.rounds++;return true;
}
function mount(g,pose,angle,cell,kit,cooldown,color){
 if(!enabled)return false;const fam=family(kit.kind||'',kit),tex=texture('mount',fam,color);if(!tex)return false;
 const cd=Math.max(.05,kit.cd||1),recoil=Math.pow(clamp(cooldown/cd,0,1),6)*cell*.15;
 g.save();g.translate(pose.x,pose.y);g.rotate(angle);g.imageSmoothingEnabled=true;g.drawImage(tex.canvas,-cell*.57-recoil,-cell*.42,cell*2.05,cell*.84);g.restore();stats.mounts++;return true;
}
function muzzle(g,e,q,scale,reduced){
 if(!enabled||q<=0)return false;const tex=texture('muzzle',family(e.weapon),e.color);if(!tex)return false;
 const size=clamp(e.size,1.5/scale,14/scale),length=size*(2.6+(1-q)*.8),height=size*3.2;
 g.save();g.translate(e.x,e.y);g.rotate(e.angle);g.globalAlpha=q*q*(reduced?.25:.85);g.drawImage(tex.canvas,-length*.2,-height*.5,length,height);g.restore();stats.muzzles++;return true;
}
function beam(g,b,life,scale){
 if(!enabled||!(scale>0)||!Number.isFinite(b.x0+b.x1+b.y0+b.y1+life))return false;
 const dx=b.x1-b.x0,dy=b.y1-b.y0,length=Math.hypot(dx,dy),tex=texture('beam','beam',b.color);if(!tex||length===0)return false;
 g.save();g.translate(b.x0,b.y0);g.rotate(Math.atan2(dy,dx));g.globalAlpha=clamp(life,0,1);g.drawImage(tex.canvas,0,-24/scale,length,48/scale);g.restore();stats.beams++;return true;
}
function resetFrame(){stats.rounds=stats.mounts=stats.muzzles=stats.beams=0;}
return{VERSION,family,setSurface,texture,round,mount,muzzle,beam,resetFrame,stats:()=>({...stats}),get enabled(){return enabled;},set enabled(v){enabled=!!v;}};
});
