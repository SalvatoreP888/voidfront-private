/* One expansion policy, applied to immutable faction definitions. Archived
 * pacing/warship/endurance multipliers are not stacked onto these profiles. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFFleetBalance=api;})(globalThis,function(){'use strict';
 const VERSION='fleet-warfare-v1';
 const profiles=Object.freeze(Object.fromEntries(Object.entries({
  fighter:[1,.70,.78,1.10,3.2,.92,480],bomber:[1.12,.74,.68,.76,6,1.04,480],
  frigate:[1.7,.78,.62,.72,.85,.94,720],destroyer:[3.4,.70,.52,.60,1.5,1.04,840],
  cruiser:[6.5,.62,.43,.48,4,1.12,960],battleship:[15.2,.55,.36,.40,18,1.20,1200],
  carrier:[12,.48,.32,.36,16,1.12,960],flagship:[15,.48,.31,.34,30,1.18,1200],
  bastion:[17,.42,.27,.29,40,1.16,1440],spear:[8,.51,.36,.40,4,1.16,960]
 }).map(([type,p])=>[type,Object.freeze({hull:p[0],speed:p[1],acceleration:p[2],turn:p[3],damage:p[4],cycle:p[5],magazine:p[6],energyGeneration:1,energyCapacity:1,shieldCapacity:type==='fighter'||type==='bomber'?1:.92,shieldRecovery:type==='fighter'||type==='bomber'?1:.88})])));
 const families=Object.freeze({kinetic:.90,rapid:.88,rail:1.05,missile:1.02,beam:.92,plasma:.96,exotic:1});
 const yieldHull=Object.freeze({fighter:1,bomber:1,frigate:1.5,destroyer:3,cruiser:5.4,battleship:13.2,carrier:12,flagship:13.5,bastion:13.8,spear:8});
 const redundancy=Object.freeze({fighter:1,bomber:1,frigate:2,destroyer:2,cruiser:3,battleship:4,carrier:3,flagship:4,bastion:4,spear:3});
 const cache=new WeakMap();
 function family(kind=''){return /rail|gauss|siege/i.test(kind)?'rail':/rocket|missile|torpedo|seeker/i.test(kind)?'missile':/beam|laser|lens/i.test(kind)?'beam':/plasma|bio|corros|disc|pulse|disrupt|crystal/i.test(kind)?'plasma':/autocannon|burst|flak|blaster|pd|screen/i.test(kind)?'rapid':/shell|round|kinetic|fort|canister/i.test(kind)?'kinetic':'exotic';}
 function definition(base,type){const p=profiles[type];if(!p)return base;let rows=cache.get(base);if(!rows){rows=new Map();cache.set(base,rows);}if(!rows.has(type))rows.set(type,Object.freeze({...base,hp:Math.round(base.hp*p.hull),combatHP:Math.round(base.hp*(yieldHull[type]||1)),v:base.v*p.speed,a:base.a*p.acceleration,turn:base.turn*p.turn,damage:base.damage,cd:base.cd*p.cycle,...(base.shield?{shield:base.shield*p.shieldCapacity}:{}),...(base.shieldRegen?{shieldRegen:base.shieldRegen*p.shieldRecovery}:{})}));return rows.get(type);}
 function magazine(type){return profiles[type]?.magazine||480;}
 function damageScale(kind,type){return families[family(kind)]*(profiles[type]?.damage||1);}
 function cycle(type,kind){return /^(pd|screen)$/.test(kind||'')?1:profiles[type]?.cycle||1;}
 function shotSpeed(speed,kind){return speed*(/pd|screen/.test(kind||'')?.8:/rail|gauss/.test(kind||'')?.72:/seeker|ramdrone/.test(kind||'')?.70:.62);}
 function targetBand(type){return type==='fighter'||type==='bomber'?[5,15]:type==='frigate'||type==='destroyer'?[15,45]:[45,120];}
 function refitStock(input,C){
  const bp=C.copy(input),analysis=C.analyze(bp),w=bp.width,h=bp.height,depth=new Int16Array(w*h),queue=[];let cells=analysis.cells;depth.fill(32767);let head=0,tail=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=x+y*w;if(cells[i]<0){depth[i]=0;queue[tail++]=i;}else if(!x||!y||x===w-1||y===h-1){depth[i]=1;queue[tail++]=i;}}
  while(head<tail){const i=queue[head++],x=i%w,y=(i/w)|0;for(const j of [x?i-1:-1,x+1<w?i+1:-1,y?i-w:-1,y+1<h?i+w:-1])if(j>=0&&depth[j]>depth[i]+1){depth[j]=depth[i]+1;queue[tail++]=j;}}
  const structure=new Set(['frame','armor','heavyArmor']),reactors=bp.parts.filter(p=>p.kind==='reactor'),vents=bp.parts.filter(p=>p.kind==='ventPanel');
  function rectangle(p,x=p.x,y=p.y){const size=C.size(p),indices=[];for(let yy=y;yy<y+size.h;yy++)for(let xx=x;xx<x+size.w;xx++)indices.push(xx+yy*w);return indices;}
  function available(p,x,y){const indices=rectangle(p,x,y),parts=[];for(const i of indices){const at=cells[i],part=bp.parts[at];if(at<0||!structure.has(part.kind))return null;const size=C.size(part);if(size.w!==1||size.h!==1)return null;parts.push(at);}return new Set(parts).size===indices.length?parts:null;}
  function swap(p,index,x,y,indices){const old=rectangle(p);for(let k=0;k<indices.length;k++){const part=bp.parts[indices[k]];part.x=old[k]%w;part.y=(old[k]/w)|0;cells[old[k]]=indices[k];}p.x=x;p.y=y;for(const at of rectangle(p))cells[at]=index;}
  function install(kind,separation=3){
   const p={kind,x:0,y:0,rotation:0},size=C.size(p),existing=bp.parts.filter(q=>q.kind===kind),hazards=bp.parts.filter(q=>q.kind==='ammo'||q.kind==='reactor');let best=-Infinity,chosen=null;
   for(let y=1;y+size.h<h;y++)for(let x=1;x+size.w<w;x++){
    const indices=available(p,x,y);if(!indices)continue;const clearance=Math.min(...rectangle(p,x,y).map(i=>depth[i]));if(clearance<2)continue;const distance=Math.min(20,...existing.map(q=>Math.hypot(x-q.x,y-q.y))),hazard=Math.min(20,...hazards.map(q=>Math.hypot(x-q.x,y-q.y)));if(distance<separation||hazard<3)continue;
    const score=clearance*2+distance*.85+hazard*.20-x*.025;if(score>best){best=score;chosen={x,y,indices};}
   }
   if(!chosen)return false;p.x=chosen.x;p.y=chosen.y;const removed=new Set(chosen.indices);bp.parts=bp.parts.filter((q,i)=>!removed.has(i));bp.parts.push(p);cells=C.analyze(bp).cells;if(kind==='reactor')reactors.push(p);return true;
  }
  const target=redundancy[bp.shipClass]||1;while(reactors.length<target&&install('reactor',3.5)){}
  if(target>=3&&bp.parts.filter(p=>p.kind==='bridge').length<2)install('bridge',4);
  if(bp.shipClass!=='fighter'&&bp.parts.filter(p=>p.kind==='ammo').length===1)install('ammo',4);
  for(let index=0;index<bp.parts.length;index++){
   const p=bp.parts[index],kit=C.weapons[p.kind],size=C.size(p),magazine=p.kind==='ammo',fixed=kit&&kit.arc!==undefined&&kit.arc<=.25&&!kit.exotic&&!kit.saucer;
   if(!magazine&&!fixed)continue;if(magazine&&vents.some(v=>Math.hypot(v.x-p.x,v.y-p.y)<=2.5))continue;
   const nx=Math.round(Math.cos(p.rotation*Math.PI/2)),ny=Math.round(Math.sin(p.rotation*Math.PI/2));
   function score(x,y){const indices=rectangle(p,x,y),inside=Math.min(...indices.map(i=>depth[i])),rx=x+size.w/2,ry=y+size.h/2,reactorDistance=Math.min(12,...reactors.map(r=>{const z=C.size(r);return Math.hypot(rx-r.x-z.w/2,ry-r.y-z.h/2);}));
    if(magazine)return reactorDistance<3?-Infinity:inside*4+reactorDistance*.2-Math.hypot(x-p.x,y-p.y)*.15;
    return inside>2?-Infinity:(x*nx+y*ny)*3-Math.abs((x-p.x)*ny-(y-p.y)*nx)*.8;
   }
   let best=score(p.x,p.y),chosen=null;
   for(let y=0;y+size.h<=h;y++)for(let x=0;x+size.w<=w;x++){const rating=score(x,y);if(rating<=best+2)continue;const candidates=available(p,x,y);if(candidates){best=rating;chosen={x,y,candidates};}}
   if(chosen)swap(p,index,chosen.x,chosen.y,chosen.candidates);
  }
  return C.normalize(bp);
 }
 return{VERSION,profiles,redundancy,families,family,definition,magazine,damageScale,cycle,shotSpeed,targetBand,refitStock};
});
