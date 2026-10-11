/* VF-057: shared fleet decisions. This module never acquires a sensor lock,
 * changes a weapon, heals a hull, or integrates movement. */
(function(root){'use strict';
 const VERSION='teamwork-v1',SEARCH_RADIUS=12000,LANES=9,LANE_STEP=700;
 const hash=id=>(Math.imul(id,2654435761)>>>0)/4294967296;
 const profiles={
  generic:{name:'Fleet relief',gap:1,support:.42,cell:1},
  aegis:{name:'Layered relief',gap:.85,support:.62,cell:1},
  martian:{name:'Assault reinforcement',gap:1.15,support:.34,cell:1},
  helios:{name:'Siege relief',gap:.8,support:.58,cell:1},
  nomad:{name:'Flanking relief',gap:1.6,support:.42,cell:1},
  imperium:{name:'Broadside relief',gap:1.05,support:.40,cell:1},
  aurora:{name:'Ion escort relief',gap:.9,support:.66,cell:1},
  militia:{name:'Volunteer rescue',gap:1.85,support:.68,cell:1},
  federation:{name:'Shield line relief',gap:.75,support:.72,cell:1},
  xenohive:{name:'Brood reinforcement',gap:1.05,support:.20,cell:1},
  machine:{name:'Lattice relief cells',gap:1.1,support:.52,cell:3},
  reavers:{name:'Raiding reinforcement',gap:1.9,support:.24,cell:1},
  choir:{name:'Chorus relief',gap:.9,support:.56,cell:1},
  crystal:{name:'Fractal relief',gap:1.2,support:.44,cell:1},
  pirates:{name:'Freebooter rescue',gap:1.65,support:.32,cell:1},
  ancients:{name:'Relic relief',gap:.8,support:.66,cell:1},
  veyra:{name:'Paired relief',gap:1.4,support:.46,cell:2},
  // Capacitor escorts seek lower-pressure gaps independently, cutters favor
  // both crossing flanks, and counterweight trios commit a stable relief line.
  // These use the same observed-contact contract as the existing factions.
  stormglass:{name:'Spaced capacitor relays',gap:1.75,support:.48,cell:1},
  loom:{name:'Crossing cutter flanks',gap:2.4,support:.30,cell:1},
  inertial:{name:'Counterweight relief line',gap:.65,support:.74,cell:3}
 };
 for(const key of Object.keys(profiles))Object.freeze(profiles[key]);Object.freeze(profiles);
 function profile(key){return Object.prototype.hasOwnProperty.call(profiles,key)?profiles[key]:profiles.generic;}
 function cell(s,key){const wing=Number.isSafeInteger(s.group?.id)?s.group.id:Math.floor(s.id/12);return Math.floor(wing/profile(key).cell);}
 function lane(y,anchor){return Math.max(0,Math.min(LANES-1,Math.round((y-anchor.y)/LANE_STEP)+(LANES-1)/2));}
 function available(s,system,anchor){return s?.alive&&!s.transit&&!(s.warp>0)&&s.systemId===system&&Number.isFinite(s.x)&&Number.isFinite(s.y)&&Math.hypot(s.x-anchor.x,s.y-anchor.y)<=SEARCH_RADIUS;}
 function strength(s){const base=s.r<20?(s.type==='bomber'?1.8:1):Math.min(20,Math.max(3,(s.d?.mass||72)/24));return base*(.25+.75*(s.structure??1))*(.45+.55*(s.systems?.weapons??1));}
 function damaged(s){return s.r>=20&&((s.structure??1)<.7||s.retreating===true);}
 function plan(candidates,team,system,anchor,sensorRange){
  const allies=[],byId=new Map(),observed=new Set();
  for(const s of candidates)if(available(s,system,anchor)){byId.set(s.id,s);if(s.team===team)allies.push(s);}
  allies.sort((a,b)=>a.id-b.id);
  // Fleet knowledge comes from an actual ally lock inside its actual current
  // sensors. Merely appearing in the coarse strategic query is insufficient.
  for(const s of allies){const t=s.target;if(t?.team!==team&&available(t,system,anchor)&&Math.hypot(t.x-s.x,t.y-s.y)<=sensorRange(s))observed.add(t.id);}
  const enemies=[];for(const id of observed){const s=byId.get(id);if(s&&s.team!==team)enemies.push(s);}
  enemies.sort((a,b)=>a.id-b.id);
  const out={team,system,site:anchor.id,contacts:enemies.map(s=>s.id),pressure:Array(LANES).fill(0),friendly:Array(LANES).fill(0),lanes:Array.from({length:LANES},()=>[]),supports:Array(LANES).fill(null)};
  const urgency=Array(LANES).fill(-Infinity);
  for(const s of allies)out.friendly[lane(s.y,anchor)]+=strength(s)*(s.retreating?.5:1);
  for(const s of enemies){const i=lane(s.y,anchor);out.pressure[i]+=strength(s);out.lanes[i].push(s.id);
   const ally=byId.get(s.target?.id);if(!ally||ally.team!==team||!damaged(ally))continue;
   const j=lane(ally.y,anchor),score=(1-(ally.structure??1))*strength(s)+(ally.retreating?2:0),old=out.supports[j];
   if(score>urgency[j]||score===urgency[j]&&(!old||ally.id<old[0]||ally.id===old[0]&&s.id<old[1])){urgency[j]=score;out.supports[j]=[ally.id,s.id];}
  }
  return out;
 }
 function occupied(plan,i){return i>=0&&i<LANES&&plan.lanes[i].length>0;}
 function laneWeight(plan,i,key,reserve){
  if(!occupied(plan,i)&&!occupied(plan,i-1)&&!occupied(plan,i+1))return 0;
  if(reserve)return (1+plan.pressure[i])/(1+plan.friendly[i]);
  const pressure=plan.pressure[i]+.3*((plan.pressure[i-1]||0)+(plan.pressure[i+1]||0));
  return 1/(1+pressure*profile(key).gap);
 }
 // Plans are immutable committed snapshots. These weights/maps contain no AI
 // decisions and can be recreated after load or a compute probe. A new shared
 // plan object naturally invalidates them; never rescan contacts per pilot.
 const derivedPlans=new WeakMap();
 function derived(plan){
  let context=derivedPlans.get(plan);if(context)return context;
  const requests=[],threats=new Map();for(let i=0;i<LANES;i++){const pair=plan.supports[i];if(pair){requests.push({lane:i,allyId:pair[0],targetId:pair[1]});threats.set(pair[1],pair[0]);}}
  context={requests,target:{threats},profiles:new Map()};derivedPlans.set(plan,context);return context;
 }
 function weights(plan,key){
  const context=derived(plan),p=profile(key);let cached=context.profiles.get(p);if(cached)return cached;
  cached={breach:[],reserve:[],breachTotal:0,reserveTotal:0};
  for(let i=0;i<LANES;i++){const b=laneWeight(plan,i,key,false),r=laneWeight(plan,i,key,true);cached.breach.push(b);cached.reserve.push(r);cached.breachTotal+=b;cached.reserveTotal+=r;}
  context.profiles.set(p,cached);return cached;
 }
 function decision(s,plan,key,anchor){
  if(!plan.contacts.length)return null;
  const c=cell(s,key),p=profile(key),reserve=(anchor.x-s.x)*(s.team?-1:1)>2500,requests=derived(plan).requests;
  // Fighters may attack an actual pursuer, but never receive a passive escort
  // station. Only idle transit consumes this decision; active passes stay ahead.
  if(requests.length&&hash(c+1723)<p.support*(s.r<20?.45:1)){
   const request=requests[Math.floor(hash(c+2719)*requests.length)];
   return{kind:'support',targetId:request.targetId,allyId:request.allyId,lane:request.lane,sourceLane:request.lane};
  }
  const cached=weights(plan,key),laneWeights=reserve?cached.reserve:cached.breach,total=reserve?cached.reserveTotal:cached.breachTotal;
  if(!(total>0))return null;
  let pick=hash(c+plan.site*97+383)*total,index=LANES-1;
  for(let i=0;i<LANES;i++){pick-=laneWeights[i];if(pick<0){index=i;break;}}
  let source=index;
  if(!occupied(plan,source)){
   const left=occupied(plan,index-1),right=occupied(plan,index+1);
   source=left&&right?(hash(c+4099)<.5?index-1:index+1):left?index-1:index+1;
  }
  const ids=plan.lanes[source];
  return{kind:reserve?'reserve':'breach',targetId:ids[Math.floor(hash(c+6113)*ids.length)],allyId:0,lane:index,sourceLane:source};
 }
 function approach(s,target,base,decision){
  const dx=target.x-s.x,dy=target.y-s.y,distance=Math.hypot(dx,dy),fade=Math.max(0,Math.min(1,(distance-600)/3600)),offset=(decision.lane-decision.sourceLane)*LANE_STEP*fade,inverse=distance>0?1/distance:0;
  return{x:base.x-dy*inverse*offset,y:base.y+dx*inverse*offset,stop:false};
 }
 function targetContext(plan){return derived(plan).target;}
 function targetWeight(context,target){const ally=target.target;return ally?.alive&&damaged(ally)&&context.threats.get(target.id)===ally.id ? .70 : 1;}
 function validOrders(state,tick,sites){
  if(state===null)return true;
  if(!state||!Number.isSafeInteger(state.frame)||state.frame<0||state.frame>Math.floor(tick/12)||!Array.isArray(state.plans))return false;
  const known=new Map(sites.map(s=>[s.id,s.system])),keys=new Set();
  for(const entry of state.plans){
   if(!Array.isArray(entry)||entry.length!==2||typeof entry[0]!=='string')return false;
   const m=/^([01]):(0|[1-9]\d*)$/.exec(entry[0]),p=entry[1];
   if(!m||keys.has(entry[0])||!known.has(Number(m[2]))||!p||p.team!==Number(m[1])||p.site!==Number(m[2])||p.system!==known.get(p.site))return false;
   keys.add(entry[0]);if(!Array.isArray(p.contacts)||!['pressure','friendly','lanes','supports'].every(k=>Array.isArray(p[k])&&p[k].length===LANES))return false;
   const ids=new Set();for(const id of p.contacts){if(!Number.isSafeInteger(id)||id<=0||ids.has(id))return false;ids.add(id);}
   const assigned=new Set(),allies=new Set();
   for(let i=0;i<LANES;i++){
    if(!Number.isFinite(p.pressure[i])||p.pressure[i]<0||!Number.isFinite(p.friendly[i])||p.friendly[i]<0||!Array.isArray(p.lanes[i]))return false;
    for(const id of p.lanes[i]){if(!ids.has(id)||assigned.has(id))return false;assigned.add(id);}
    if((p.lanes[i].length>0)!==(p.pressure[i]>0)||p.pressure[i]>p.lanes[i].length*20)return false;
    const pair=p.supports[i];if(pair===null)continue;
    if(!Array.isArray(pair)||pair.length!==2||!Number.isSafeInteger(pair[0])||pair[0]<=0||ids.has(pair[0])||allies.has(pair[0])||!ids.has(pair[1]))return false;allies.add(pair[0]);
   }
   if(assigned.size!==ids.size)return false;
  }
  return true;
 }
 const api=Object.freeze({VERSION,SEARCH_RADIUS,LANES,LANE_STEP,profile,plan,decision,approach,targetContext,targetWeight,validOrders});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.VFTeamwork=api;
})(typeof globalThis==='object'?globalThis:this);
