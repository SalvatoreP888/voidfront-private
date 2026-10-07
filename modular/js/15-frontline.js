/* VF-055: strategic navigation only. Sensor locks, firing, physical thrust,
 * collision, shields and individual attack passes remain in the engine. */
(function(root){'use strict';
 const VERSION='frontline-v1',SEARCH_RADIUS=12000;
 const hash=id=>(Math.imul(id,2654435761)>>>0)/4294967296;
 function select(candidates,team,system,anchor){
  let best=null,score=Infinity;
  for(const s of candidates){
   if(!s.alive||s.team===team||s.transit||s.warp>0||s.systemId!==system)continue;
   const dx=s.x-anchor.x,dy=s.y-anchor.y,d2=dx*dx+dy*dy;if(d2>SEARCH_RADIUS*SEARCH_RADIUS)continue;
   const value=d2*(s.r>=20?.55:1);
   if(value<score||value===score&&s.id<(best?.id??Infinity)){score=value;best=s;}
  }
  return best;
 }
 function advance(s,target){
  const dx=target.x-s.x,dy=target.y-s.y,distance=Math.hypot(dx,dy)||1,small=s.r<20;
  // Distinct approach lanes spread the fleet before its own sensors engage.
  // The offset fades on approach so a lane cannot keep a fighter out of range.
  const lane=(hash(s.id)-.5)*2*(small?420:260)*Math.min(1,distance/2400);
  return{x:target.x-dy/distance*lane,y:target.y+dx/distance*lane,stop:false};
 }
 function patrol(s,anchor,time){
  const phase=hash(s.id)*Math.PI*2,direction=s.id%2?1:-1;
  const radius=anchor.r+180+hash(s.id+17)*380,angle=phase+time*.045*direction;
  return{x:anchor.x+Math.cos(angle)*radius,y:anchor.y+Math.sin(angle)*radius,stop:false};
 }
 function capture(s,anchor){
  const sign=s.team?-1:1,lane=(hash(s.id)-.5)*340;
  return{x:anchor.x-sign*(anchor.r+s.r+90),y:anchor.y+lane,stop:true};
 }
 function validOrders(state,tick,siteIds){
  if(state===null)return true;
  if(!state||!Number.isSafeInteger(state.frame)||state.frame<0||state.frame>Math.floor(tick/12)||!Array.isArray(state.targets))return false;
  const keys=new Set(),sites=new Set(siteIds);
  for(const entry of state.targets){
   if(!Array.isArray(entry)||entry.length!==2||typeof entry[0]!=='string'||!Number.isSafeInteger(entry[1])||entry[1]<0)return false;
   const match=/^([01]):(0|[1-9]\d*)$/.exec(entry[0]);
   if(!match||!sites.has(Number(match[2]))||keys.has(entry[0]))return false;
   keys.add(entry[0]);
  }
  return true;
 }
 const api=Object.freeze({VERSION,SEARCH_RADIUS,select,advance,patrol,capture,validOrders});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.VFFrontline=api;
})(typeof globalThis==='object'?globalThis:this);
