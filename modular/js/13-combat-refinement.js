/* VF-053: saved warship durability and physical, collision-course evasion.
 * The threat field indexes swept flight lanes once per tick. It never alters
 * projectiles, contact tests, damage, RNG, or the fixed simulation cadence. */
(function(root){'use strict';
 const VERSION='warship-v1',HORIZON=1.4;
 // Independent from warship-v1: archived fleets keep their original geometry
 // unless they explicitly opt into the compact strike-craft rule.
 const COMPACT_FIGHTERS_VERSION='compact-fighters-v1',COMPACT_FIGHTER_SCALE=.55;
 const compactDefinitions=new WeakMap();
 function compactDefinition(base,type,enabled){
  if(!enabled||type!=='fighter')return base;
  let d=compactDefinitions.get(base);
  if(!d){d={...base,r:base.r*COMPACT_FIGHTER_SCALE,mass:base.mass*COMPACT_FIGHTER_SCALE*COMPACT_FIGHTER_SCALE};compactDefinitions.set(base,d);}
  return d;
 }
 const hullFactors=Object.freeze({frigate:1.2,destroyer:2,cruiser:3,battleship:6,carrier:6,flagship:6,bastion:6,spear:4});
 const cache=new WeakMap();
 function definition(base,type){
  const factor=hullFactors[type];if(!factor)return base;
  let d=cache.get(base);if(!d){d={...base,hp:Math.round(base.hp*factor)};cache.set(base,d);}return d;
 }
 function casing(type,role){
  const factor=Math.min(3,hullFactors[type]||1);return role===5?factor*2:role===7?factor*4:role>=2&&role<=4?factor:role===1?1.5:role===0?3:1;
 }
 function reinforceBlueprint(bp,C){
  if((hullFactors[bp.shipClass]||1)<3)return bp;
  const cells=C.analyze(bp).cells,bridges=bp.parts.filter(p=>p.kind==='bridge');
  if(bridges.length>1)return bp;
  const structure=new Set(['frame','armor','heavyArmor','corridor']);let best=null,score=Infinity;
  for(let y=1;y<bp.height-2;y++)for(let x=1;x<bp.width-2;x++){
   const indices=[cells[x+y*bp.width],cells[x+1+y*bp.width],cells[x+(y+1)*bp.width],cells[x+1+(y+1)*bp.width]];
   if(indices.some(i=>i<0||!structure.has(bp.parts[i].kind)||C.size(bp.parts[i]).w!==1||C.size(bp.parts[i]).h!==1)||new Set(indices).size!==4)continue;
   const separation=Math.min(...bridges.map(p=>Math.hypot(x-p.x,y-p.y)));if(separation<5)continue;
   let neighbours=0;for(let yy=y-1;yy<=y+2;yy++)for(let xx=x-1;xx<=x+2;xx++)if(cells[xx+yy*bp.width]>=0)neighbours++;
   const cost=Math.abs(x+1-bp.width*.34)+Math.abs(y+1-bp.height*.5)*2+(16-neighbours)*3;
   if(cost<score){score=cost;best={x,y,indices};}
  }
  if(!best)return bp;
  // Replace four existing structural blocks: no new outline, weapon, engine,
  // shield or hangar. Both bridges have real, independently damageable cells.
  return C.normalize({...bp,parts:bp.parts.filter((_,i)=>!best.indices.includes(i)).concat({kind:'bridge',x:best.x,y:best.y,rotation:0})});
 }
 function threatTime(s,p){
  if(p.team===s.team||p.source===s.id||p._gone||p._intercepted)return null;
  const rx=p.x-s.x,ry=p.y-s.y,vx=p.vx-s.vx,vy=p.vy-s.vy,v2=vx*vx+vy*vy;
  if(v2<1)return null;const time=-(rx*vx+ry*vy)/v2,life=(p.maxAge??Infinity)-(p.age||0);
  if(time<.03||time>HORIZON||time>life)return null;
  const x=rx+vx*time,y=ry+vy*time,r=s.r+(p.r||0)+6+(p.blastRadius||0)*.25;
  return x*x+y*y<=r*r?{time,x,y}:null;
 }
 class ThreatField{
  constructor(cell=256){this.cell=cell;this.clear();}
  clear(){this.cells=new Map();this.active=[];this.seen=new Uint32Array(0);this.serial=0;this.radius=0;this.rounds=[];this.builds=0;this.candidates=0;this.queries=new Map();this.queryHits=0;this.queryMisses=0;}
  key(x,y){return y*16384+x;}
  build(rounds){
   this.builds++;this.rounds=rounds;this.radius=0;for(const bucket of this.active)bucket.length=0;this.active.length=0;
   if(this.seen.length<rounds.length)this.seen=new Uint32Array(Math.max(256,2**Math.ceil(Math.log2(rounds.length))));
   const c=this.cell;
   for(let i=0;i<rounds.length;i++){
    const p=rounds[i];if(p._gone||p._intercepted||!Number.isFinite(p.x+p.y+p.vx+p.vy))continue;
    const life=Math.min(HORIZON,(p.maxAge??Infinity)-(p.age||0));if(life<=0)continue;
    this.radius=Math.max(this.radius,(p.r||0)+(p.blastRadius||0)*.25);
    const ex=p.x+p.vx*life,ey=p.y+p.vy*life,dx=ex-p.x,dy=ey-p.y;
    let x=Math.floor(p.x/c),y=Math.floor(p.y/c);const endX=Math.floor(ex/c),endY=Math.floor(ey/c),sx=Math.sign(dx),sy=Math.sign(dy);
    let tx=sx?((sx>0?x+1:x)*c-p.x)/dx:Infinity,ty=sy?((sy>0?y+1:y)*c-p.y)/dy:Infinity;
    const dtx=sx?Math.abs(c/dx):Infinity,dty=sy?Math.abs(c/dy):Infinity;
    for(;;){
     const key=this.key(x,y);let bucket=this.cells.get(key);if(!bucket){bucket=[];this.cells.set(key,bucket);}if(!bucket.length)this.active.push(bucket);bucket.push(i);
     if(x===endX&&y===endY)break;if(tx<ty){x+=sx;tx+=dtx;}else{y+=sy;ty+=dty;}
    }
   }
   if(this.cells.size>Math.max(256,this.active.length*4)){const live=new Map();for(const [key,bucket]of this.cells)if(bucket.length)live.set(key,bucket);this.cells=live;}
  }
  nearest(s,cruise){
   if(++this.serial===4294967296){this.seen.fill(0);this.serial=1;}
   const r=s.r+6+this.radius+Math.max(cruise,Math.hypot(s.vx,s.vy))*HORIZON,c=this.cell;
   const x0=Math.floor((s.x-r)/c),x1=Math.floor((s.x+r)/c),y0=Math.floor((s.y-r)/c),y1=Math.floor((s.y+r)/c);
   if(!this.active.length)return null;
   // Sparse shot fields use the original ordered traversal. The threshold
   // selects a cheaper representation; every ordinal still receives the same
   // live physical forecast, with identical counters, serials and tie order.
   if(this.rounds.length<64){
    let best=null,score=Infinity;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
     const bucket=this.cells.get(this.key(x,y));if(!bucket)continue;
     for(const i of bucket){if(this.seen[i]===this.serial)continue;this.seen[i]=this.serial;this.candidates++;
      const p=this.rounds[i],hit=threatTime(s,p);if(!hit)continue;
      const value=hit.time/(1+Math.min(3,(p.damage||0)/Math.max(1,s.d.hp))*.15);
      if(value<score){score=value;best={p,...hit};}
     }
    }return best;
   }
   const key=(Math.imul(x0,73856093)^Math.imul(x1,19349663)^Math.imul(y0,83492791)^Math.imul(y1,15485863))>>>0;
   let query=this.queries.get(key);
   if(!query||query.build!==this.builds||query.x0!==x0||query.x1!==x1||query.y0!==y0||query.y1!==y1){
    this.queryMisses++;if(this.queries.size>=4096)this.queries.clear();
    // Reuse only numeric storage between builds. The stamp always rebuilds
    // membership before use, including reordered/replaced round arrays.
    if(!query)query={indices:[]};
    query.build=this.builds;query.x0=x0;query.x1=x1;query.y0=y0;query.y1=y1;query.indices.length=0;
    // Membership is immutable until build(), while shot positions, velocity,
    // lifetime and interception flags remain live. Keep first encounter order
    // across row/cell/round traversal, including ties, and only deduplicate the
    // same ordinal visited in multiple swept cells. Never cache a chosen threat.
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
     const bucket=this.cells.get(this.key(x,y));if(!bucket)continue;
     for(const i of bucket){if(this.seen[i]===this.serial)continue;this.seen[i]=this.serial;query.indices.push(i);}
    }
    this.queries.set(key,query);
   }else this.queryHits++;
   let best=null,score=Infinity;this.candidates+=query.indices.length;
   for(const i of query.indices){
    const p=this.rounds[i],hit=threatTime(s,p);if(!hit)continue;
    const value=hit.time/(1+Math.min(3,(p.damage||0)/Math.max(1,s.d.hp))*.15);
    if(value<score){score=value;best={p,...hit};}
   }return best;
  }
 }
 function evade(s,pilot,threat,vx,vy,cruise,now){
  if(threat){
   const p=threat.p,speed=Math.hypot(p.vx,p.vy)||1,nx=-p.vy/speed,ny=p.vx/speed;
   let side;
   if(now<(pilot.evadeUntil||0))side=nx*pilot.evadeX+ny*pilot.evadeY>=0?1:-1;
   else{const offset=threat.x*nx+threat.y*ny,drift=s.vx*nx+s.vy*ny;side=Math.abs(offset)>1?-Math.sign(offset):Math.abs(drift)>2?Math.sign(drift):s.id%2?1:-1;pilot.evasions=(pilot.evasions||0)+1;}
   pilot.evadeX=nx*side;pilot.evadeY=ny*side;pilot.evadeUntil=now+.35;
   pilot.reason='Evading an incoming shot, then returning to the attack pass.';
  }
  if(now>=(pilot.evadeUntil||0))return{vx,vy,active:false};
  // Bypass command smoothing, not physical acceleration or mounted jets.
  return{vx:vx*.45+pilot.evadeX*cruise,vy:vy*.45+pilot.evadeY*cruise,active:true};
 }
 const api=Object.freeze({VERSION,HORIZON,COMPACT_FIGHTERS_VERSION,COMPACT_FIGHTER_SCALE,compactDefinition,hullFactors,definition,casing,reinforceBlueprint,threatTime,ThreatField,evade});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.VFCombatRefinement=api;
})(typeof globalThis==='object'?globalThis:this);
