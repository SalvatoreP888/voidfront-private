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
 // VF-056 adds a separately saved rule. The VF-055 helpers above deliberately
 // remain unchanged: old live archives continue their original decisions.
 const DOCTRINE_VERSION='doctrine-v1';
 const profiles={
  generic:{name:'Distributed front',width:1100,angle:.35,kind:'line'},
  stormglass:{name:'Spaced capacitor screen',width:1650,angle:.36,kind:'pair'},
  loom:{name:'Crossing anchor flanks',width:2150,angle:.82,kind:'flank'},
  inertial:{name:'Stable counterweight line',width:1300,angle:.28,kind:'focus'},
  aegis:{name:'Layered firing line',width:1100,angle:.32,kind:'line'},
  martian:{name:'Assault line',width:700,angle:.20,kind:'line'},
  helios:{name:'Thermal siege line',width:1000,angle:.28,kind:'line'},
  nomad:{name:'Flanking screen',width:1800,angle:.72,kind:'flank'},
  imperium:{name:'Cathedral broadside',width:1200,angle:.5,kind:'broadside'},
  aurora:{name:'Ion escort screen',width:1400,angle:.40,kind:'line'},
  militia:{name:'Volunteer encirclement',width:2000,angle:.85,kind:'flank'},
  federation:{name:'Concord shield line',width:1000,angle:.26,kind:'line'},
  xenohive:{name:'Brood pressure',width:750,angle:.25,kind:'swarm'},
  machine:{name:'Distributed focus cells',width:950,angle:.18,kind:'focus'},
  reavers:{name:'Raiding flanks',width:2100,angle:.95,kind:'flank'},
  choir:{name:'Chorus advance',width:1000,angle:.28,kind:'line'},
  crystal:{name:'Fractal siege',width:1300,angle:.36,kind:'line'},
  pirates:{name:'Freebooter broadside',width:1850,angle:.78,kind:'broadside'},
  ancients:{name:'Relic siege',width:900,angle:.22,kind:'line'},
  veyra:{name:'Paired lens convergence',width:1700,angle:.65,kind:'pair'}
 };
 for(const key of Object.keys(profiles))Object.freeze(profiles[key]);Object.freeze(profiles);
 function doctrine(key){return Object.prototype.hasOwnProperty.call(profiles,key)?profiles[key]:profiles.generic;}
 function wing(s){return Number.isSafeInteger(s.group?.id)?s.group.id:Math.floor(s.id/12);}
 function cell(s,key){const w=wing(s),kind=doctrine(key).kind;return kind==='focus'?Math.floor(w/3):kind==='pair'?Math.floor(w/2):w;}
 function plan(candidates,team,system,anchor){
  const contacts=[];
  for(const s of candidates){
   if(!s.alive||s.team===team||s.transit||s.warp>0||s.systemId!==system)continue;
   const dx=s.x-anchor.x,dy=s.y-anchor.y,d2=dx*dx+dy*dy;
   if(d2<=SEARCH_RADIUS*SEARCH_RADIUS)contacts.push({id:s.id,score:d2*(s.r>=20?.55:1)});
  }
  contacts.sort((a,b)=>a.score-b.score||a.id-b.id);
  return contacts.map(s=>s.id);
 }
 function assignment(s,ids,key){
  if(!ids.length)return 0;
  return ids[Math.floor(hash(cell(s,key))*ids.length)];
 }
 function wingLane(s,key){
  const p=doctrine(key),w=wing(s),h=hash(w+71),side=w%2?1:-1;
  if(p.kind==='pair')return side*(.65+.25*hash(Math.floor(w/2)+71));
  if(p.kind==='flank')return side*(.35+.65*h);
  if(p.kind==='focus')return(Math.floor(h*6)/5-.5)*2;
  return(h-.5)*2;
 }
 function approach(s,target,anchor,key){
  const dx=target.x-s.x,dy=target.y-s.y,distance=Math.hypot(dx,dy),p=doctrine(key);
  // Fade before close engagement; a wide lane never becomes a waiting slot.
  const fade=Math.max(0,Math.min(1,(distance-600)/3600));
  const lane=(wingLane(s,key)*p.width+(hash(s.id+113)-.5)*240)*fade;
  const inverse=distance>0?1/distance:0;
  return{x:target.x-dy*inverse*lane,y:target.y+dx*inverse*lane,stop:false};
 }
 function combatPosition(s,target,range,key){
  const p=doctrine(key);if(p.kind==='broadside')return null;
  // Use the same requested weapon-range circle. Human lines face the enemy
  // from their own side instead of adopting each hull's initial random bearing.
  const bearing=(s.team?0:Math.PI)+wingLane(s,key)*p.angle;
  return{x:target.x+Math.cos(bearing)*range,y:target.y+Math.sin(bearing)*range,stop:true};
 }
 function targetContext(s,key){return{cell:cell(s,key),focus:doctrine(key).kind==='focus'};}
 function contactWeight(context,target){
  // A soft local preference leaves threat, reservation and class weights in
  // charge. No target lock, sensor eligibility or physical weapon is bypassed.
  const h=hash(context.cell^Math.imul(target.id,2246822519));
  return context.focus?.80+h*.28:.92+h*.16;
 }
 function targetWeight(s,target,key){return contactWeight(targetContext(s,key),target);}
 function validPlans(state,tick,siteIds){
  if(state===null)return true;
  if(!state||!Number.isSafeInteger(state.frame)||state.frame<0||state.frame>Math.floor(tick/12)||!Array.isArray(state.plans))return false;
  const keys=new Set(),sites=new Set(siteIds);
  for(const entry of state.plans){
   if(!Array.isArray(entry)||entry.length!==2||typeof entry[0]!=='string'||!Array.isArray(entry[1]))return false;
   const match=/^([01]):(0|[1-9]\d*)$/.exec(entry[0]);
   if(!match||!sites.has(Number(match[2]))||keys.has(entry[0]))return false;
   keys.add(entry[0]);const ids=new Set();
   for(const id of entry[1]){if(!Number.isSafeInteger(id)||id<=0||ids.has(id))return false;ids.add(id);}
  }
  return true;
 }
 const api=Object.freeze({VERSION,SEARCH_RADIUS,select,advance,patrol,capture,validOrders,DOCTRINE_VERSION,doctrine,plan,assignment,approach,combatPosition,targetWeight,targetContext,contactWeight,validPlans});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.VFFrontline=api;
})(typeof globalThis==='object'?globalThis:this);
