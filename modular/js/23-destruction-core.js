/* Authoritative component failures. The host owns material, damage and kills.
 * No renderer state or random source enters this versioned fixed-tick module. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFDestruction=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='catastrophe-v1',FIGHTER_SAFETY_VERSION='fighter-safety-v1',STATES=new Set(['stable','compromised','failing','safe','spent']);
 const finite=(v,f=0)=>Number.isFinite(v)?v:f,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),clone=v=>JSON.parse(JSON.stringify(v));
 const ref=b=>(b.isWreck?'w:':'s:')+String(b.id),rows=s=>[...s.reactors,...s.magazines,...s.engines,...s.supports];
 const spin=b=>finite(b.isWreck?b.w:b.omega);
 const center=b=>{const c=Math.cos(finite(b.angle)),s=Math.sin(finite(b.angle)),x=finite(b.comX),y=finite(b.comY);return{x:finite(b.x)+x*c-y*s,y:finite(b.y)+x*s+y*c};};
 function validateBody(s){
  if(!s||s.version!==VERSION||typeof s.origin!=='string'||!['auto','manual'].includes(s.safety)||typeof s.deathCommitted!=='boolean')throw Error('Invalid catastrophe body.');
  const ids=new Set();for(const key of ['reactors','magazines','engines','supports']){if(!Array.isArray(s[key])||s[key].length>4096)throw Error('Invalid catastrophe components.');
   for(const r of s[key]){if(!r||typeof r.uid!=='string'||!r.uid||ids.has(r.uid)||!Number.isInteger(r.part)||r.part<0||typeof r.kind!=='string'||!STATES.has(r.status)||!Array.isArray(r.indices)||r.indices.some(i=>!Number.isSafeInteger(i)||i<0)||new Set(r.indices).size!==r.indices.length)throw Error('Invalid catastrophe component identity.');ids.add(r.uid);
    if(!(key==='reactors'?['reactor']:key==='magazines'?['ammo']:key==='engines'?['thruster','maneuver']:['isolationBus','blastBulkhead','ventPanel']).includes(r.kind)||key==='supports'&&(r.capacity!==0||r.reserve!==0||r.charge!==0))throw Error('Invalid catastrophe component type.');
    for(const k of ['x','y','rotation','capacity','reserve','charge','fuse','due','bursts','health','by','sourceId','initialCells','initialHP'])if(!Number.isFinite(r[k]))throw Error('Nonfinite catastrophe component.');
    if(r.capacity<0||r.reserve<0||r.reserve>r.capacity+1e-8||r.charge<0||r.fuse<0||r.bursts<0||r.health<0||r.health>1||r.initialCells<1||r.initialHP<=0||typeof r.cause!=='string')throw Error('Invalid catastrophe reserves.');
   }
  }
  if(!Array.isArray(s.timeline)||s.timeline.length>512||s.timeline.some(e=>!e||typeof e.id!=='string'||typeof e.kind!=='string'||!Number.isFinite(e.at)||typeof e.component!=='string'||!Number.isFinite(e.by)||typeof e.cause!=='string'))throw Error('Invalid catastrophe timeline.');
  return s;
 }
 function validate(data){
  if(!data||data.version!==VERSION||!Number.isSafeInteger(data.serial)||data.serial<0||!Array.isArray(data.queue)||!Array.isArray(data.contacts)||!Array.isArray(data.completed))throw Error('Invalid catastrophe save.');
  const ids=new Set();for(const e of data.queue){if(!e||typeof e.id!=='string'||ids.has(e.id)||typeof e.body!=='string'||typeof e.component!=='string'||!['reactor','magazine'].includes(e.kind))throw Error('Invalid pending catastrophe.');ids.add(e.id);for(const k of ['at','energy','radius','by','sourceId'])if(!Number.isFinite(e[k]))throw Error('Nonfinite pending catastrophe.');if(e.energy<0||e.radius<=0||typeof e.cause!=='string')throw Error('Invalid pending catastrophe energy.');}
  for(const e of data.contacts)if(!Array.isArray(e)||e.length!==2||typeof e[0]!=='string'||!Number.isFinite(e[1]))throw Error('Invalid catastrophe contacts.');
  if(data.completed.some(e=>typeof e!=='string')||new Set(data.completed).size!==data.completed.length)throw Error('Invalid committed catastrophes.');
  return data;
 }
 function create(host={}){
  const mass=b=>Math.max(host.physicalFloor?.(b,.08)??.08,finite(b.bodyMass,finite(b.massReference,finite(b.d?.mass,10)))),inertia=b=>Math.max(host.physicalFloor?.(b,.01)??.01,finite(b.inertia,finite(b.bodyInertia,mass(b)*Math.max(1,finite(b.r,1))**2*.5)));
  let serial=0,queue=[],contacts=new Map(),completed=new Set(),healthCache=new WeakMap(),observedRevision=new WeakMap(),originBodies=new WeakMap(),relinkOrigins=false;const components=host.components||{},catalog=components.catalog||{};
  const world=()=>host.world?.()||{ships:[],wrecks:[],rounds:[],sim:0,tick:0},now=()=>finite(world().sim),all=()=>[...(world().ships||[]),...(world().wrecks||[])];
  let bodyOrder={source:[],keys:[],sorted:[]};
  function orderedBodies(){
   let count=0,changed=false;const source=bodyOrder.source,keys=bodyOrder.keys,w=world();
   for(const list of [w.ships||[],w.wrecks||[]])for(const b of list)if(b.catastrophe){const key=ref(b);if(source[count]!==b||keys[count]!==key){source[count]=b;keys[count]=key;changed=true;}count++;}
   if(source.length!==count){source.length=keys.length=count;changed=true;}
   // Check identities on every fixed tick; sort only when membership/order or
   // a live identity changes. Equal reference keys retain source encounter order.
   if(changed)bodyOrder.sorted=source.map((body,index)=>({body,key:keys[index]})).sort((a,b)=>a.key.localeCompare(b.key)).map(row=>row.body);
   return bodyOrder.sorted;
  }
  const hull=b=>host.hull?.(b)||b.vox||b.model;
  const smallReactor=b=>host.smallReactor?.(b)===true,smallMagazine=b=>host.smallMagazine?.(b)===true,reactorRadius=b=>Math.max(.5,Math.min(32,finite(b.r)*.8));
  // A host can identify its immutable shared templates with a finite sentinel.
  // Mutable or unversioned material retains volume/revision invalidation.
  const materialRevision=(b,v)=>typeof host.revision==='function'?host.revision(b,v):v?.version;
  const health=(b,r)=>{if(host.health){const h=host.health(b,r.part,r);if(Number.isFinite(h))return clamp(h,0,1);}const v=hull(b);if(!v?.mat)return clamp(finite(b.componentState?.health?.[r.part],r.health),0,1);const revision=materialRevision(b,v),cacheable=Number.isFinite(revision);let cached=cacheable?healthCache.get(b):null;if(cacheable&&(!cached||cached.volume!==v||cached.revision!==revision)){cached={volume:v,revision,values:new Map()};healthCache.set(b,cached);}if(cached?.values.has(r.uid))return cached.values.get(r.uid);let hp=0;for(const i of r.indices)if(v.mat[i])hp+=finite(v.hp?.[i],255);const value=clamp(hp/Math.max(1,r.initialHP),0,1);cached?.values.set(r.uid,value);return value;};
  function point(b,r){const c=Math.cos(finite(b.angle)),s=Math.sin(finite(b.angle));return{x:finite(b.x)+r.x*c-r.y*s,y:finite(b.y)+r.x*s+r.y*c};}
  // Decoded ancestors can remain reachable through saved references after
  // leaving the physical fleet. Rebuild their causal links without retaining
  // a registry or adding those actors to simulation arrays.
  function linkOrigins(importedBodies=[]){
   if(!Array.isArray(importedBodies))throw Error('Invalid catastrophe origin bodies.');const bodies=[...all(),...importedBodies],originals=new Map();for(const actor of bodies)if(actor?.catastrophe?.origin===ref(actor))originals.set(actor.catastrophe.origin,actor);for(const actor of bodies)if(actor?.catastrophe){const original=originals.get(actor.catastrophe.origin)||originBodies.get(actor);originBodies.set(actor,original&&ref(original)===actor.catastrophe.origin&&original.catastrophe?.origin===actor.catastrophe.origin?original:null);}relinkOrigins=false;
  }
  function originalBody(b){if(relinkOrigins)linkOrigins();const original=originBodies.get(b),origin=b.catastrophe?.origin;return original&&ref(original)===origin&&original.catastrophe?.origin===origin?original:ref(b)===origin?b:null;}
  function appendTimeline(b,e){if(!b?.catastrophe||b.catastrophe.timeline.some(row=>row.id===e.id))return;b.catastrophe.timeline.push({...e});if(b.catastrophe.timeline.length>512)b.catastrophe.timeline.splice(0,b.catastrophe.timeline.length-512);}
  function event(b,r,kind,extra={}){const e={id:VERSION+':'+(++serial),kind,at:now(),body:ref(b),component:r?.uid||'',part:r?.part??-1,by:r?.by??-1,sourceId:r?.sourceId??-1,cause:r?.cause||'collision',...point(b,r||{x:0,y:0}),...extra};if((r?.kind==='reactor'||['hull-loss','section-detached','debris-impact','engine-exhausted'].includes(kind))&&smallReactor(b)||r?.kind==='ammo'&&smallMagazine(b)){e.compact=true;e.radius=reactorRadius(b);if(r?.kind==='ammo')e.fighterSafety=FIGHTER_SAFETY_VERSION;if(!/warning/.test(kind))e.duration=.3;}const record={id:e.id,kind:e.kind,at:e.at,component:e.component,by:e.by,cause:e.cause,part:e.part,x:e.x,y:e.y};appendTimeline(b,record);const original=originalBody(b);if(original&&original!==b&&original.catastrophe?.origin===b.catastrophe?.origin)appendTimeline(original,record);host.effect?.(e);return e;}
  function initShip(b){
   if(b.catastrophe?.version===VERSION)return b.catastrophe;const bp=b.model?.blueprint;if(!bp)return null;const v=hull(b),origin=ref(b),state={version:VERSION,origin,safety:'auto',deathCommitted:false,reactors:[],magazines:[],engines:[],supports:[],timeline:[]};
   for(let part=0;part<bp.parts.length;part++){const p=bp.parts[part];let key=p.kind==='reactor'?'reactors':p.kind==='ammo'?'magazines':['thruster','maneuver'].includes(p.kind)?'engines':['isolationBus','blastBulkhead','ventPanel'].includes(p.kind)?'supports':null;if(!key)continue;
    const spec=catalog[p.kind]||{},size=components.size?.(p)||{w:spec.w||1,h:spec.h||1},indices=[];let initialHP=0;
    if(v?.mat)for(let z=0;z<(v.nz||1);z++)for(let y=p.y;y<p.y+size.h;y++)for(let x=p.x;x<p.x+size.w;x++){const i=x+y*v.nx+z*(v.plane||v.nx*v.ny);if(v.mat[i]){indices.push(i);initialHP+=finite(v.hp?.[i],255);}}
    if(!indices.length)continue;const capacity=key==='supports'?0:key==='magazines'?480:key==='reactors'?Math.max(40,finite(spec.generation,80)*2):Math.max(1,finite(spec.power,8)*3);
    state[key].push({uid:origin+':'+part,part,kind:p.kind,x:(p.x+size.w/2-v.nx/2)*v.cs,y:(p.y+size.h/2-v.ny/2)*v.cs,rotation:finite(p.rotation),indices,initialCells:indices.length,initialHP,capacity,reserve:key==='magazines'?capacity:0,charge:key==='reactors'?capacity:0,status:'stable',fuse:0,due:0,bursts:0,health:1,by:-1,sourceId:-1,cause:'component damage'});
   }
   b.catastrophe=state;originBodies.set(b,b);return state;
  }
  function nearbyParts(b,r,kind,radius=2.6){const cs=Math.max(.001,finite(hull(b)?.cs,1));return(b.catastrophe?.supports||[]).filter(p=>p.kind===kind&&health(b,p)>.25&&Math.hypot(p.x-r.x,p.y-r.y)<=radius*cs).sort((a,c)=>a.part-c.part);}
  function protectedBy(b,r){return{isolation:nearbyParts(b,r,'isolationBus').length>0,bulkhead:nearbyParts(b,r,'blastBulkhead').length>0,cooling:Math.max(0,finite(b.componentState?.output?.cooling))};}
  function scram(b,index,manual=true){const state=b.catastrophe||initShip(b);if(!state)return false;let done=false;for(const r of state.reactors){if(index!==undefined&&index!==null&&r.part!==index)continue;if(r.status==='spent'||r.status==='safe')continue;r.status='safe';r.charge=0;r.fuse=0;r.due=0;event(b,r,'reactor-scram',{manual});done=true;}return done;}
  function onDamage(b,info={}){
   const state=b.catastrophe||initShip(b);if(!state)return;const at=now(),volume=hull(b);observedRevision.set(b,{volume,revision:finite(materialRevision(b,volume),-1)});
   for(const r of rows(state)){const h=health(b,r),old=r.health;r.health=h;if((r.kind==='thruster'||r.kind==='maneuver')&&h<.25&&r.charge>0){r.charge=0;r.status='spent';event(b,r,'engine-exhausted');}if(h>=old-1e-10||r.status==='safe'||r.status==='spent'||!['reactor','ammo'].includes(r.kind))continue;
    if(info.partIndices&&!info.partIndices.includes(r.part))continue;r.by=Number.isInteger(info.by)?info.by:r.by;r.sourceId=Number.isInteger(info.sourceId)?info.sourceId:r.sourceId;r.cause=String(info.cause||'component hit');
    const protection=protectedBy(b,r),threshold=r.kind==='reactor'?.36:.42;
    if(h<.72&&r.status==='stable'){r.status='compromised';event(b,r,r.kind==='reactor'?'reactor-compromised':'magazine-compromised');}
    if(h<=threshold&&r.status!=='failing'&&(r.kind==='reactor'?r.charge>0:r.reserve>0)){
     if(r.kind==='reactor'&&state.safety==='auto'&&h>.12&&(protection.isolation||protection.cooling>=2)){scram(b,r.part,false);continue;}
     r.status='failing';r.fuse=r.kind==='reactor'?clamp(1.5+h*3+protection.cooling*.08,1.5,3):.55+(protection.bulkhead?.35:0);r.due=at+r.fuse;event(b,r,r.kind==='reactor'?'reactor-warning':'magazine-warning',{duration:r.fuse});
    }else if(r.status==='failing'&&h<old&&r.kind==='reactor'){r.due=Math.max(at+.2,r.due-(old-h)*.6);r.fuse=Math.max(0,r.due-at);}
   }
  }
  function consumeAmmo(b,family,amount=1){
   if(!Number.isFinite(amount)||amount<0)return false;if(amount===0)return true;const state=b.catastrophe||initShip(b);if(!state)return false;const stores=state.magazines.filter(r=>r.status!=='spent'&&r.status!=='failing'&&health(b,r)>=.25);if(stores.reduce((n,r)=>n+r.reserve,0)+1e-9<amount)return false;let left=amount;for(const r of stores){const use=Math.min(left,r.reserve);r.reserve-=use;left-=use;if(left<=1e-9)break;}return true;
  }
  function repair(b,opts={}){
   if(!opts.supplied)return false;const state=b.catastrophe||initShip(b);if(!state)return false;
   // A supplied dock refit restores the pristine physical model. Recreate its
   // restored component geometry; detached stores stay with their own bodies.
   if(!b.isWreck&&!b.vox&&b.model?.blueprint&&hull(b)===b.model){let rebuilt;delete b.catastrophe;try{rebuilt=initShip(b);}finally{b.catastrophe=state;}
    if(rebuilt)for(const key of ['reactors','magazines','engines','supports']){const old=new Map(state[key].map(r=>[r.part,r]));state[key]=rebuilt[key].map(r=>{const prior=old.get(r.part);if(!prior||!queue.some(e=>e.body===ref(b)&&e.component===prior.uid))return r;return{...r,uid:prior.uid,status:prior.status,fuse:prior.fuse,due:prior.due,bursts:prior.bursts,reserve:Math.min(prior.reserve,r.capacity),charge:prior.charge,by:prior.by,sourceId:prior.sourceId,cause:prior.cause};});}
   }
   healthCache.delete(b);observedRevision.delete(b);for(const r of rows(state)){r.health=health(b,r);if(r.health<.75||queue.some(e=>e.body===ref(b)&&e.component===r.uid))continue;r.status='stable';r.fuse=r.due=r.bursts=0;r.by=r.sourceId=-1;r.cause='supplied refit';if(r.kind==='ammo')r.reserve=r.capacity;if(r.kind==='reactor')r.charge=r.capacity;}event(b,null,'supplied-refit');return true;
  }
  function vent(b,r){
   let rotation=r.rotation;const selected=nearbyParts(b,r,'ventPanel',3.5)[0];if(selected)rotation=finite(selected.rotation);const a=finite(b.angle)+rotation*Math.PI/2,origin=point(b,r),dx=Math.cos(a),dy=Math.sin(a),v=hull(b);let p=selected?point(b,selected):origin,blocked=false;
   if(selected&&v?.mat){const distance=Math.hypot(p.x-origin.x,p.y-origin.y),allowed=new Set([...r.indices,...selected.indices].map(i=>i%(v.plane||v.nx*v.ny))),c=Math.cos(b.angle||0),s=Math.sin(b.angle||0);for(let d=v.cs*.5;d<distance;d+=v.cs*.5){const wx=origin.x+(p.x-origin.x)*d/distance,wy=origin.y+(p.y-origin.y)*d/distance,x=Math.floor(((wx-b.x)*c+(wy-b.y)*s)/v.cs+v.nx/2),y=Math.floor((-(wx-b.x)*s+(wy-b.y)*c)/v.cs+v.ny/2),i=x+y*v.nx;if(x>=0&&y>=0&&x<v.nx&&y<v.ny&&!allowed.has(i)&&(v.top?v.top[i]>=0:v.mat[i])){blocked=true;break;}}}
   if(v?.mat){const step=Math.max(.1,v.cs*.5),start=Math.max(v.cs*1.1,step);for(let d=start;d<Math.max(v.nx,v.ny)*v.cs;d+=step){const wx=p.x+dx*d,wy=p.y+dy*d,c=Math.cos(b.angle||0),s=Math.sin(b.angle||0),x=Math.floor(((wx-b.x)*c+(wy-b.y)*s)/v.cs+v.nx/2),y=Math.floor((-(wx-b.x)*s+(wy-b.y)*c)/v.cs+v.ny/2);if(x<0||y<0||x>=v.nx||y>=v.ny)break;if(v.top? v.top[x+y*v.nx]>=0: v.mat[x+y*v.nx]){blocked=true;break;}}}
   return{...(blocked?origin:p),dx,dy,blocked,rotation};
  }
  function enqueue(b,r,kind,energy,radius){const id=VERSION+':hazard:'+(++serial)+':'+r.uid+':'+kind+':'+r.bursts;queue.push({id,body:ref(b),component:r.uid,kind,at:now(),energy,radius,by:r.by,sourceId:r.sourceId,cause:r.cause});return id;}
  function nearby(x,y,r){if(host.query)return host.query(x,y,r)||[];return all().filter(b=>b.alive!==false&&Math.hypot(finite(b.x)-x,finite(b.y)-y)<=r+finite(b.r));}
  function blast(b,r,e){
   const p=point(b,r);event(b,r,'reactor-'+(r.health>.1?'breach':'meltdown'),{energy:e.energy,radius:e.radius,eventId:e.id});
   // Compact fighter cores vent into their own cells. The host keeps ordinary
   // damage accounting/topology while excluding adjacent magazines and ships.
   // Fragment type survives refracture and saves, so this needs no ancestor.
   if(smallReactor(b)){host.localReactorFailure?.(b,r,{...e,x:p.x,y:p.y});return;}
   const targets=nearby(p.x,p.y,e.radius).slice().sort((a,c)=>ref(a).localeCompare(ref(c)));
   for(const t of targets){if(t.alive===false)continue;let dx=t.x-p.x,dy=t.y-p.y,d=Math.hypot(dx,dy);if(d>e.radius+finite(t.r))continue;const n=d||1;dx/=n;dy/=n;const hit=host.surface?.(t,p.x,p.y,t.x,t.y)||{x:t.x-dx*Math.min(finite(t.r),d),y:t.y-dy*Math.min(finite(t.r),d)};
    if(t!==b&&host.obstruction?.(p.x,p.y,hit.x,hit.y,{source:b,target:t,catastrophe:true}))continue;const attenuation=clamp(1-Math.max(0,d-finite(t.r))/e.radius,.03,1);const protector=t===b&&protectedBy(t,r).bulkhead?.3:1,energy=e.energy*attenuation*protector;
    host.damage?.(t,hit.x,hit.y,energy,dx||1,dy,t===b?'internal':'catastrophe',e.by,{bypassShield:t===b,sourceId:e.sourceId,catastrophe:e.id,cause:e.cause,defer:true});if(t!==b)host.impulse?.(t,hit.x,hit.y,dx*energy*.05,dy*energy*.05);
   }
  }
  function cookoff(b,r,e){
   // Fresh marked fighter battles burn only the remaining physical store.
   // Detached stores retain the fighter type and finite reserve; neither a
   // clear vent nor a destroyed core turns them into additional weapon salvos.
   if(smallMagazine(b)){const p=point(b,r);event(b,r,'magazine-burst',{energy:e.energy,eventId:e.id});host.localMagazineFailure?.(b,r,{...e,x:p.x,y:p.y});return;}
   const p=vent(b,r),protection=protectedBy(b,r);event(b,r,'magazine-burst',{...p,energy:e.energy,eventId:e.id});
   if(p.blocked){host.damage?.(b,p.x,p.y,e.energy*(protection.bulkhead?.35:1),p.dx,p.dy,'internal',e.by,{bypassShield:true,sourceId:e.sourceId,catastrophe:e.id,cause:'blocked magazine vent',defer:true});event(b,r,'vent-blocked');}
   else{const count=Math.max(1,Math.min(6,Math.ceil(e.energy/30)));for(let i=0;i<count;i++){const a=Math.atan2(p.dy,p.dx)+(i-(count-1)/2)*.075,speed=300+i*17;host.projectile?.({x:p.x+p.dx*Math.max(1,hull(b)?.cs||1),y:p.y+p.dy*Math.max(1,hull(b)?.cs||1),vx:finite(b.vx)+Math.cos(a)*speed,vy:finite(b.vy)+Math.sin(a)*speed,damage:e.energy/count,energy:e.energy/count,team:b.team,by:e.by,sourceId:e.sourceId,source:b.id,sourceKind:b.isWreck?'wreck':'ship',kind:'catastrophe-shrapnel',friendlyFire:true,life:1.8,r:.5,cause:e.cause,eventId:e.id});}host.impulse?.(b,p.x,p.y,-p.dx*e.energy*.06,-p.dy*e.energy*.06);}
  }
  function processQueue(){
   if(!queue.length)return 0;
   const bodies=new Map(all().map(b=>[ref(b),b]));queue.sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id));let count=0;while(queue.length&&count<64){const e=queue.shift();if(completed.has(e.id))continue;const b=bodies.get(e.body),r=b?.catastrophe&&rows(b.catastrophe).find(r=>r.uid===e.component);if(!b||!r){completed.add(e.id);continue;}completed.add(e.id);count++;if(e.kind==='reactor')blast(b,r,e);else cookoff(b,r,e);}
   return count;
  }
  function remapIndex(i,v,f,offset){const z=Math.floor(i/(v.plane||v.nx*v.ny)),rest=i-z*(v.plane||v.nx*v.ny),y=Math.floor(rest/v.nx),x=rest-y*v.nx;return x-offset.xmin+(y-offset.ymin)*f.nx+(z-offset.zmin)*(f.plane||f.nx*f.ny);}
  function transferFragment(parent,fragment,indices,offset={}){
   const state=parent.catastrophe;if(!state)return null;const taken=new Set(indices),pv=hull(parent),fv=hull(fragment);if(!pv||!fv)return null;
   if(!Number.isFinite(offset.xmin)){let xmin=pv.nx,ymin=pv.ny,zmin=pv.nz||1;for(const i of indices){const z=Math.floor(i/pv.plane),p=i-z*pv.plane,y=Math.floor(p/pv.nx),x=p-y*pv.nx;xmin=Math.min(xmin,x);ymin=Math.min(ymin,y);zmin=Math.min(zmin,z);}offset={xmin,ymin,zmin};}
   const next={version:VERSION,origin:state.origin,safety:state.safety,deathCommitted:true,reactors:[],magazines:[],engines:[],supports:[],timeline:clone(state.timeline)};
   for(const key of ['reactors','magazines','engines','supports'])for(const r of state[key]){const kept=r.indices.filter(i=>taken.has(i));if(!kept.length)continue;const fraction=kept.length/r.indices.length,p=point(parent,r),ca=Math.cos(fragment.angle||0),sa=Math.sin(fragment.angle||0),dx=p.x-fragment.x,dy=p.y-fragment.y,child={...r,uid:r.uid+'@'+ref(fragment),x:dx*ca+dy*sa,y:-dx*sa+dy*ca,indices:kept.map(i=>remapIndex(i,pv,fv,offset)),initialCells:Math.max(1,r.initialCells*fraction),initialHP:r.initialHP*fraction,capacity:r.capacity*fraction,reserve:r.reserve*fraction,charge:r.charge*fraction};
    r.capacity=Math.max(0,r.capacity-child.capacity);r.reserve=Math.max(0,r.reserve-child.reserve);r.charge=Math.max(0,r.charge-child.charge);r.initialHP-=child.initialHP;r.initialCells=Math.max(1,r.initialCells-child.initialCells);r.indices=r.indices.filter(i=>!taken.has(i));
    child.by=r.by>=0?r.by:finite(parent.damageBy,-1);if(key==='engines'&&child.status!=='spent'&&health(fragment,child)>.25){const charge=Math.min(Math.max(0,finite(parent.componentState?.energy)),child.capacity);child.charge+=charge;if(parent.componentState)parent.componentState.energy-=charge;}
    next[key].push(child);if(!r.indices.length){r.status='spent';r.health=0;r.initialHP=1;r.fuse=0;}
    for(const e of queue.filter(e=>e.body===ref(parent)&&e.component===r.uid)){const energy=e.energy*fraction;e.energy=Math.max(0,e.energy-energy);queue.push({...e,id:e.id+'@'+ref(fragment),body:ref(fragment),component:child.uid,energy});}if(!r.indices.length)queue=queue.filter(e=>!(e.body===ref(parent)&&e.component===r.uid));
   }
   fragment.catastrophe=next;originBodies.set(fragment,originalBody(parent));healthCache.delete(parent);healthCache.delete(fragment);observedRevision.delete(parent);observedRevision.delete(fragment);onDamage(fragment,{by:parent.damageBy,cause:'section damage'});event(fragment,null,'section-detached',{source:ref(parent),mass:mass(fragment)});return next;
  }
  function activeHazard(b){const s=b.catastrophe;return!!s&&(s.reactors.some(r=>r.status==='failing'&&r.charge>0)||s.magazines.some(r=>r.status==='failing'&&r.reserve>0)||s.engines.some(r=>r.charge>0&&(host.spentHulks?.()!==true||b.isWreck&&r.status!=='spent'&&health(b,r)>=.25))||queue.some(e=>e.body===ref(b)));}
  function hasHazardCells(b,indices){
   const s=b.catastrophe,v=hull(b);if(!s||!v?.mat||!Array.isArray(indices)&&!ArrayBuffer.isView(indices))return false;const selected=new Set(indices),overlap=r=>r.indices.some(i=>selected.has(i)&&v.mat[i]);
   return s.reactors.some(r=>r.charge>0&&r.status!=='safe'&&r.status!=='spent'&&overlap(r))||s.magazines.some(r=>r.reserve>0&&r.status!=='spent'&&overlap(r))||s.engines.some(r=>r.status!=='spent'&&(r.charge>0||!b.isWreck&&finite(b.componentState?.energy)>0&&health(b,r)>=.25)&&overlap(r));
  }
  function retireBody(b){
   if(!b)return 0;const key=ref(b),before=queue.length;queue=queue.filter(e=>e.body!==key);for(const [pair]of contacts)if(pair.split('|').includes(key))contacts.delete(pair);
   if(b.catastrophe)for(const r of rows(b.catastrophe)){r.status='spent';r.reserve=r.charge=r.fuse=r.due=0;}
   healthCache.delete(b);observedRevision.delete(b);return before-queue.length;
  }
  function timeline(b,opts={}){
   if(!opts.descendants)return clone(b?.catastrophe?.timeline||[]);const origin=b?.catastrophe?.origin;if(!origin)return[];const events=new Map();for(const actor of [b,...all()])if(actor?.catastrophe?.origin===origin)for(const e of actor.catastrophe.timeline)if(!events.has(e.id))events.set(e.id,e);
   const sequence=e=>{const n=Number(e.id.split(':')[1]);return Number.isSafeInteger(n)?n:0;};return clone([...events.values()].sort((a,c)=>a.at-c.at||sequence(a)-sequence(c)||a.id.localeCompare(c.id)));
  }
  function powerScale(b){const s=b.catastrophe;if(!s||!s.reactors.length)return 1;let total=0,active=0;for(const r of s.reactors){const h=health(b,r);total+=h;if(r.status!=='safe'&&r.status!=='spent')active+=h;}return total>0?active/total:0;}
  function driveDetached(b,r,dt){if(!b.isWreck||r.charge<=0||r.status==='spent'||health(b,r)<.25)return;const spend=Math.min(r.charge,Math.max(.1,r.capacity/3)*dt);r.charge-=spend;const a=(b.angle||0)+r.rotation*Math.PI/2,p=point(b,r),force=spend*2;host.impulse?.(b,p.x,p.y,Math.cos(a)*force,Math.sin(a)*force);if(r.charge<=1e-9){r.charge=0;r.status='spent';event(b,r,'engine-exhausted');}}
  function impulseFallback(b,x,y,jx,jy){b.vx=finite(b.vx)+jx/mass(b);b.vy=finite(b.vy)+jy/mass(b);const c=center(b),dw=((x-c.x)*jy-(y-c.y)*jx)/inertia(b);if(b.isWreck)b.w=spin(b)+dw;else b.omega=spin(b)+dw;}
  function collision(a,b){
   if(!a.isWreck&&!b.isWreck)return false;const dx=b.x-a.x,dy=b.y-a.y,rr=finite(a.r)+finite(b.r),dist=Math.hypot(dx,dy),dx0=finite(b.px,b.x)-finite(a.px,a.x),dy0=finite(b.py,b.y)-finite(a.py,a.y),rx=dx-dx0,ry=dy-dy0,travel=rx*rx+ry*ry,t=travel>1e-12?clamp(-(dx0*rx+dy0*ry)/travel,0,1):1,nearest=Math.hypot(dx0+rx*t,dy0+ry*t);if(nearest>rr||rr<=0)return false;
   const custom=host.contact?.(a,b);if(host.contact&&!custom)return false;const nx=custom?.nx??(dist>1e-9?dx/dist:1),ny=custom?.ny??(dist>1e-9?dy/dist:0),x=custom?.x??(a.x+nx*finite(a.r)),y=custom?.y??(a.y+ny*finite(a.r)),ap=custom?.aPoint||{x,y},bp=custom?.bPoint||{x,y};
   if(![nx,ny,x,y,ap.x,ap.y,bp.x,bp.y].every(Number.isFinite))return false;
   const ac=center(a),bc=center(b),av=host.pointVelocity?.(a,ap)||{vx:finite(a.vx)-spin(a)*(ap.y-ac.y),vy:finite(a.vy)+spin(a)*(ap.x-ac.x)},bv=host.pointVelocity?.(b,bp)||{vx:finite(b.vx)-spin(b)*(bp.y-bc.y),vy:finite(b.vy)+spin(b)*(bp.x-bc.x)},avx=av.vx??av.x,avy=av.vy??av.y,bvx=bv.vx??bv.x,bvy=bv.vy??bv.y,closing=(avx-bvx)*nx+(avy-bvy)*ny;
   if(!Number.isFinite(closing))return false;
   if(closing<=.2)return false;const ra=(ap.x-ac.x)*ny-(ap.y-ac.y)*nx,rb=(bp.x-bc.x)*ny-(bp.y-bc.y)*nx,den=1/mass(a)+1/mass(b)+ra*ra/inertia(a)+rb*rb/inertia(b),j=clamp(closing*1.15/Math.max(.00001,den),0,Math.min(mass(a),mass(b))*250),apply=host.impulse||impulseFallback;
   apply(a,ap.x,ap.y,-nx*j,-ny*j);apply(b,bp.x,bp.y,nx*j,ny*j);const key=[ref(a),ref(b)].sort().join('|'),at=now(),last=contacts.get(key);contacts.set(key,at);
   if(closing>8&&(last===undefined||at-last>.4)){const energy=.5*(mass(a)*mass(b)/(mass(a)+mass(b)))*closing*closing*.008,byA=a.catastrophe?.reactors.find(r=>r.by>=0)?.by??a.team,byB=b.catastrophe?.reactors.find(r=>r.by>=0)?.by??b.team;host.damage?.(a,ap.x,ap.y,energy,nx,ny,'collision',byB,{sourceId:b.source||b.id,defer:true,catastrophe:'contact'});host.damage?.(b,bp.x,bp.y,energy,-nx,-ny,'collision',byA,{sourceId:a.source||a.id,defer:true,catastrophe:'contact'});event(a,null,'debris-impact',{other:ref(b),energy,x,y});}return true;
  }
  function collide(){
   const at=now();for(const [key,t]of contacts)if(at-t>2)contacts.delete(key);
   if(!(world().wrecks||[]).some(b=>b.alive!==false))return;
   const bodies=all().filter(b=>b.alive!==false&&!b.transit&&!(b.warp>0)).sort((a,b)=>ref(a).localeCompare(ref(b))),grid=new Map(),cell=160,pairs=new Set();
   // Each list retains the original insertion order. Ships only need prior
   // wrecks; wrecks still visit every prior body, including other wrecks.
   for(const b of bodies){const r=Math.max(0,finite(b.r)),left=Math.min(b.x,finite(b.px,b.x))-r,right=Math.max(b.x,finite(b.px,b.x))+r,top=Math.min(b.y,finite(b.py,b.y))-r,bottom=Math.max(b.y,finite(b.py,b.y))+r;for(let y=Math.floor(top/cell);y<=Math.floor(bottom/cell);y++)for(let x=Math.floor(left/cell);x<=Math.floor(right/cell);x++){const key=x+','+y,lists=grid.get(key)||{all:[],wrecks:[]};for(const a of b.isWreck?lists.all:lists.wrecks){const pair=ref(a)+'|'+ref(b);if(pairs.has(pair))continue;pairs.add(pair);collision(a,b);}lists.all.push(b);if(b.isWreck)lists.wrecks.push(b);grid.set(key,lists);}}
  }
  function avoidance(b,wanted={x:0,y:0}){
   if(!b.alive||b.order)return{x:finite(wanted.x),y:finite(wanted.y)};const speed=Math.hypot(finite(b.vx),finite(b.vy)),range=Math.max(40,finite(b.r)*2+speed*.65),items=(host.wreckQuery?host.wreckQuery(b.x,b.y,range)||[]:nearby(b.x,b.y,range)).filter(w=>w.isWreck&&w.alive!==false&&finite(w.r)>5).sort((a,c)=>ref(a).localeCompare(ref(c)));let x=finite(wanted.x),y=finite(wanted.y);
   for(const w of items){const dx=b.x-w.x,dy=b.y-w.y,d=Math.hypot(dx,dy),limit=finite(b.r)+finite(w.r)+20;if(d>limit||d<1e-9)continue;const strength=clamp((limit-d)/limit,0,1)*Math.min(12,speed*.2+3);x+=dx/d*strength;y+=dy/d*strength;}return{x,y};
  }
  function step(dt=1/60){
   if(!Number.isFinite(dt)||dt<=0||dt>1)throw Error('Use a finite catastrophe step.');const at=now(),bodies=orderedBodies();
   for(const b of bodies){const s=b.catastrophe,v=hull(b),revision=materialRevision(b,v),seen=observedRevision.get(b);if(b.alive!==false&&(!Number.isFinite(revision)||!seen||seen.volume!==v||seen.revision!==revision))onDamage(b,{by:b.damageBy,cause:'component hit'});
    for(const r of s.reactors){if(r.status==='failing'){r.fuse=Math.max(0,r.due-at);if(at+1e-9>=r.due){const energy=r.charge*(r.health>.1?.85:1.35);r.charge=0;r.status='spent';r.fuse=0;enqueue(b,r,'reactor',energy,smallReactor(b)?reactorRadius(b):Math.max(14,Math.sqrt(energy)*4));}}}
    for(const r of s.magazines){if(r.status!=='failing')continue;r.fuse=Math.max(0,r.due-at);if(at+1e-9<r.due)continue;if(r.reserve<=0){r.status='spent';continue;}const use=smallMagazine(b)?r.reserve:Math.min(r.reserve,Math.max(12,r.capacity/4));r.reserve-=use;r.bursts++;enqueue(b,r,'magazine',use*.6,Math.max(6,Math.sqrt(use)));if(r.reserve<=1e-9){r.reserve=0;r.status='spent';r.fuse=0;}else{r.fuse=.55;r.due=at+r.fuse;}}
    for(const r of s.engines)driveDetached(b,r,dt);
   }
   const resolved=processQueue();collide();const possible=new Set(queue.map(e=>e.id));for(const id of completed)if(!possible.has(id))completed.delete(id);return{resolved,pending:queue.length,hazards:bodies.filter(activeHazard).length};
  }
  function status(b){const s=b.catastrophe;if(!s)return null;const active=rows(s).filter(r=>r.status==='failing'),ammo=s.magazines.reduce((n,r)=>n+r.reserve,0);return{version:VERSION,label:active.length?active.some(r=>r.kind==='reactor')?'REACTOR FAILURE':'MAGAZINE COOKOFF':powerScale(b)<=0?'SAFE BLACKOUT':'',active:active.map(r=>({part:r.part,uid:r.uid,kind:r.kind,status:r.status,fuse:Math.max(0,r.due-now()),...point(b,r)})),ammo,capacity:s.magazines.reduce((n,r)=>n+r.capacity,0),power:powerScale(b),timeline:clone(s.timeline)};}
  function capture(){return{version:VERSION,serial,queue:clone(queue),contacts:[...contacts].sort((a,b)=>a[0].localeCompare(b[0])),completed:[...completed].sort()};}
  function restore(data){validate(data);const next=clone(data);serial=next.serial;queue=next.queue;contacts=new Map(next.contacts);completed=new Set(next.completed);healthCache=new WeakMap();observedRevision=new WeakMap();originBodies=new WeakMap();bodyOrder={source:[],keys:[],sorted:[]};relinkOrigins=true;}
  function reset(){serial=0;queue=[];contacts.clear();completed.clear();healthCache=new WeakMap();observedRevision=new WeakMap();originBodies=new WeakMap();bodyOrder={source:[],keys:[],sorted:[]};relinkOrigins=false;}
  function commitDeath(b,info={}){const s=b.catastrophe||initShip(b);if(!s||s.deathCommitted)return false;s.deathCommitted=true;event(b,null,'hull-loss',{by:info.by??b.damageBy??-1,cause:info.cause||'structural loss'});return true;}
  return Object.freeze({VERSION,initShip,linkOrigins,onDamage,step,transferFragment,consumeAmmo,scram,repair,capture,restore,validate,validateBody,status,timeline,activeHazard,hasHazardCells,retireBody,powerScale,avoidance,collision,commitDeath,point,vent,reset});
 }
 return Object.freeze({VERSION,FIGHTER_SAFETY_VERSION,create,validate,validateBody});
});
