// Strict pre-optimization substitutions. Legacy and interpolated-health loops
// are reversed separately; occurrence counts and full-image equality stay exact.
export const referenceBlocks={
  "js/03-main.js": [
    {
      "optimized": "const radius=Math.min(1800,sensorRange(s)),buckets=componentTargetBuckets(s,radius+MAX_R);",
      "reference": "const radius=Math.min(1800,sensorRange(s)),buckets=[tactical.near(s.x,s.y,radius+MAX_R,[])];",
      "count": 1
    },
    {
      "optimized": "function clearSteeringQueries(){steeringQueries.clear();steeringKernel.clear();contactKernel.clear();contactRegions=new WeakMap();contactRegionScratch.length=0;fighterCollisionList.length=0;fighterCollisions.build([]);steeringQueryHits=steeringQueryMisses=0;componentTargetQueries.clear();componentTargetBuild=componentTargetInsert=-1;componentTargetCells=null;componentTargetCell=0;}",
      "reference": "function clearSteeringQueries(){steeringQueries.clear();steeringKernel.clear();contactKernel.clear();contactRegions=new WeakMap();contactRegionScratch.length=0;fighterCollisionList.length=0;fighterCollisions.build([]);steeringQueryHits=steeringQueryMisses=0;}",
      "count": 1
    },
    {
      "optimized": "for(const bucket of componentTargetBuckets(s,range+MAX_R))for(const t of bucket){const d=t===preferred?preferredDistance:distance(t);",
      "reference": "for(const t of tactical.near(s.x,s.y,range+MAX_R,[])){const d=t===preferred?preferredDistance:distance(t);",
      "count": 1
    },
    {
      "optimized": "// These private ordered bucket views are consumed synchronously, never mutated\n// or handed to flat-query callers. Rebuild/insert/cell changes clear membership;\n// positions and target eligibility remain live on every mount scan.\nconst componentTargetQueries=new Map();let componentTargetBuild=-1,componentTargetInsert=-1,componentTargetCells=null,componentTargetCell=0;\nfunction componentTargetBuckets(s,r){\n // Keep optional V2 grid cache metrics and collision/rebuild behavior intact.\n if(v2Engine.queryCache&&r>=tactical.cell*2)return tactical.nearBuckets(s.x,s.y,r,[]);\n if(componentTargetBuild!==tactical.builds||componentTargetInsert!==tactical.inserts||componentTargetCells!==tactical.cells||componentTargetCell!==tactical.cell){componentTargetQueries.clear();componentTargetBuild=tactical.builds;componentTargetInsert=tactical.inserts;componentTargetCells=tactical.cells;componentTargetCell=tactical.cell;}\n const c=tactical.cell,x0=Math.floor((s.x-r)/c),x1=Math.floor((s.x+r)/c),y0=Math.floor((s.y-r)/c),y1=Math.floor((s.y+r)/c),w=x1-x0,h=y1-y0;\n const key=x0>=-8192&&x0<8192&&y0>=-8192&&y0<8192&&w>=0&&w<256&&h>=0&&h<256?(((y0+8192)*16384+x0+8192)*256+w)*256+h:[x0,x1,y0,y1].join(':');\n let entry=componentTargetQueries.get(key);if(entry){tactical.lastCandidates=entry.count;tactical.totalCandidates+=entry.count;return entry.buckets;}\n if(componentTargetQueries.size>=512)componentTargetQueries.clear();const buckets=tactical.nearBuckets(s.x,s.y,r,[]);entry={buckets,count:tactical.lastCandidates};componentTargetQueries.set(key,entry);return buckets;\n}\nfunction saucerMountTarget(s,m,kit){",
      "reference": "function saucerMountTarget(s,m,kit){",
      "count": 1
    },
    {
      "optimized": "let d;\n  if(distances&&row<distances.count){const sx=s.x,sy=s.y,x=t.x,y=t.y,k=row*5;\n   if(known[row]&&coordinates[k]===sx&&coordinates[k+1]===sy&&coordinates[k+2]===x&&coordinates[k+3]===y)d=coordinates[k+4];\n   else{d=Math.hypot(x-sx,y-sy);coordinates[k]=sx;coordinates[k+1]=sy;coordinates[k+2]=x;coordinates[k+3]=y;coordinates[k+4]=d;known[row]=1;}\n  }else d=Math.hypot(t.x-s.x,t.y-s.y);\n  if(d>range+t.r)continue;",
      "reference": "const d=Math.hypot(t.x-s.x,t.y-s.y);if(d>range+t.r)continue;",
      "count": 1
    },
    {
      "optimized": "let candidateIndex=0;for(const t of s.extraArsenal.nearby){const row=candidateIndex++;",
      "reference": "for(const t of s.extraArsenal.nearby){",
      "count": 1
    },
    {
      "optimized": "const g=ESC_GUNS[m.weapon],range=escalationRange(s,m),distances=escalationDistances(s),coordinates=distances?.coordinates,known=distances?.valid;let best=null,score=Infinity,kind='ship';",
      "reference": "const g=ESC_GUNS[m.weapon],range=escalationRange(s,m);let best=null,score=Infinity,kind='ship';",
      "count": 1
    },
    {
      "optimized": "const escalationClaims=new Map(),escalationDistanceCache=new WeakMap();\n// At most128 numeric rows memoize repeated multi-mount ship distances.\n// The complete ordered view still runs live eligibility/range/claims/HP checks;\n// uncached candidates use the original hypot. No bodies are retained in rows.\nfunction escalationDistances(s){\n const count=Math.min(128,s.extraArsenal.nearby.length);if(s.extraArsenal.mounts.length<2||!count)return null;let cache=escalationDistanceCache.get(s);\n if(!cache||cache.valid.length<count){cache={coordinates:new Float64Array(count*5),valid:new Uint8Array(count),count};escalationDistanceCache.set(s,cache);}else cache.count=count;return cache;\n}",
      "reference": "const escalationClaims=new Map();",
      "count": 1
    },
    {
      "optimized": " // Refined flight has its own angular controller. The legacy demand and\n // pacing controller are pure and unused in that branch.\n const heading=Number.isFinite(facing)?facing:Math.hypot(velocity.vx,velocity.vy)>.3?Math.atan2(velocity.vy,velocity.vx):s.angle,driveOmega=s.driveOmega||0;\n let torque;\n if(refinedFlight)torque=Visual.flight(s.angle,heading,driveOmega,turn,inertia,cached.drive.torqueScale,s.r>=20);\n else{const control=battlePacing&&Pacing.profiles[s.type]?.hull>=1.8?Pacing.angularControl(s.angle,velocity.vx,velocity.vy,facing,s.d.v,turn,s.type,agile):null,\n  wantedOmega=control?control.omega:clamp(angdiff(heading,s.angle)*(agile?5:3),-turn,turn);torque=(wantedOmega-driveOmega)*(control?control.damping:4)*inertia;}\n const power=state.output.bridge>0?state.output.power:0,\n  force=Components.solvePropulsion(cached.drive,(ax*ca+ay*sa)*mass,(-ax*sa+ay*ca)*mass,torque,power),oldAngle=s.angle;\n",
      "reference": " const speed=Math.hypot(velocity.vx,velocity.vy),heading=Number.isFinite(facing)?facing:speed>.3?Math.atan2(velocity.vy,velocity.vx):s.angle,\n  control=battlePacing&&Pacing.profiles[s.type]?.hull>=1.8?Pacing.angularControl(s.angle,velocity.vx,velocity.vy,facing,s.d.v,turn,s.type,agile):null,\n  wantedOmega=control?control.omega:clamp(angdiff(heading,s.angle)*(agile?5:3),-turn,turn),driveOmega=s.driveOmega||0,\n  torque=refinedFlight?Visual.flight(s.angle,heading,driveOmega,turn,inertia,cached.drive.torqueScale,s.r>=20):(wantedOmega-driveOmega)*(control?control.damping:4)*inertia,power=state.output.bridge>0?state.output.power:0,\n  force=Components.solvePropulsion(cached.drive,(ax*ca+ay*sa)*mass,(-ax*sa+ay*ca)*mass,torque,power),oldAngle=s.angle;\n"
    },
    {
      "optimized": "function shipArt(s,sc){if(s.transit||!visible(s.x,s.y,s.r+70))return;const pose=Visual.pose(s,renderFraction,DT);ctx.save();if(pose.x===s.x&&pose.y===s.y&&pose.angle===s.angle){shipArtCurrent(s,sc);ctx.restore();return;}ctx.translate(pose.x,pose.y);ctx.rotate(pose.angle-s.angle);ctx.translate(-s.x,-s.y);shipArtCurrent(s,sc);ctx.restore();}\n",
      "reference": "function shipArt(s,sc){if(s.transit||!visible(s.x,s.y,s.r+70))return;const pose=Visual.pose(s,renderFraction,DT);ctx.save();ctx.translate(pose.x,pose.y);ctx.rotate(pose.angle-s.angle);ctx.translate(-s.x,-s.y);shipArtCurrent(s,sc);ctx.restore();}\n"
    },
    {
      "optimized": "for(const i of componentWeaponIndices(s)){const mount=s.componentState.mounts[i];if(!mount||s.componentState.health[i]<.25)continue;const kit=Components.weapons[bp.parts[i].kind],angle=s.componentCustom||s.factionKey==='veyra'||kit.exotic||kit.frontier||kit.expansion?mount.angle:s.turret,pose=kit.saucer||s.model.cs*sc>1.8?componentMountPose(s,bp.parts[i]):null;",
      "reference": "for(let i=0;i<bp.parts.length;i++){const mount=s.componentState.mounts[i];if(!mount||s.componentState.health[i]<.25)continue;const pose=componentMountPose(s,bp.parts[i]),kit=Components.weapons[bp.parts[i].kind],angle=s.componentCustom||s.factionKey==='veyra'||kit.exotic||kit.frontier||kit.expansion?mount.angle:s.turret;",
      "count": 1
    },
    {
      "optimized": "for(const i of componentWeaponIndices(s)){const mount=s.componentState.mounts[i];if(!mount||displayHealth[i]<(cleanVisuals&&s.model.cs*sc>=3.5?1e-9:.25))continue;const kit=Components.weapons[bp.parts[i].kind],angle=s.componentCustom||s.factionKey==='veyra'||kit.exotic||kit.frontier||kit.expansion?mount.angle:s.turret,pose=kit.saucer||s.model.cs*sc>1.8?componentMountPose(s,bp.parts[i]):null;",
      "reference": "for(let i=0;i<bp.parts.length;i++){const mount=s.componentState.mounts[i];if(!mount||displayHealth[i]<(cleanVisuals&&s.model.cs*sc>=3.5?1e-9:.25))continue;const pose=componentMountPose(s,bp.parts[i]),kit=Components.weapons[bp.parts[i].kind],angle=s.componentCustom||s.factionKey==='veyra'||kit.exotic||kit.frontier||kit.expansion?mount.angle:s.turret;",
      "count": 1
    },
    {
      "optimized": "  for(const i of componentWeaponIndices(s)){if(routedEnabled)routed.withMount(s,i,()=>updateLivingMount(s,i,state,out,target,bp));else updateLivingMount(s,i,state,out,target,bp);}",
      "reference": "  for(let i=0;i<bp.parts.length;i++){if(routedEnabled)routed.withMount(s,i,()=>updateLivingMount(s,i,state,out,target,bp));else updateLivingMount(s,i,state,out,target,bp);}"
    },
    {
      "optimized": "function saucerMountTarget(s,m,kit){\n const sourceSystem=systemOf(s),range=kit.range+s.r;\n // Each candidate is read only during this call. A negative distance denotes\n // ineligible/out-of-range contacts; hypot and strict thresholds stay unchanged.\n const distance=t=>{if(!t||!t.alive||t.team===s.team||t.transit||!(t.warp<=0)||systemOf(t)!==sourceSystem||kit.capital&&!(t.r>=20))return -1;const d=dist(s,t);return d<range+t.r?d:-1;};\n let target=shipsById.get(m.targetId),targetDistance;\n const scanDue=tick>=(m.scanTick||0);\n if(scanDue||m.targetId&&(targetDistance=distance(target))<0){\n  const preferred=s.target,preferredDistance=distance(preferred);let best=preferredDistance>=0?preferred:null,score=best?preferredDistance*(kit.screen&&best.r<20?.15:1):Infinity;\n  for(const t of tactical.near(s.x,s.y,range+MAX_R,[])){const d=t===preferred?preferredDistance:distance(t);if(d<0)continue;const value=d*(kit.screen&&t.r<20?.15:1)*(t===preferred?.85:1);if(value<score){score=value;best=t;}}\n  if(m.targetId!==best?.id){m.charging=false;m.charge=0;}m.targetId=best?.id||0;m.scanTick=tick+12;return best;\n }return (targetDistance===undefined?distance(target):targetDistance)>=0?target:null;\n}",
      "reference": "function saucerMountTarget(s,m,kit){\n const valid=t=>t&&t.alive&&t.team!==s.team&&!t.transit&&t.warp<=0&&systemOf(t)===systemOf(s)&&(!kit.capital||t.r>=20)&&dist(s,t)<kit.range+s.r+t.r;\n let target=shipsById.get(m.targetId);\n if(tick>=(m.scanTick||0)||m.targetId&&!valid(target)){\n  let best=valid(s.target)?s.target:null,score=best?dist(s,best)*(kit.screen&&best.r<20?.15:1):Infinity;\n  for(const t of tactical.near(s.x,s.y,kit.range+s.r+MAX_R,[])){if(!valid(t))continue;const value=dist(s,t)*(kit.screen&&t.r<20?.15:1)*(t===s.target?.85:1);if(value<score){score=value;best=t;}}\n  if(m.targetId!==best?.id){m.charging=false;m.charge=0;}m.targetId=best?.id||0;m.scanTick=tick+12;target=best;\n }return valid(target)?target:null;\n}"
    },
    {
      "optimized": "for(const i of componentWeaponIndices(s)){const role=s.model.partRoles[i],part=s.model.blueprint.parts[i];",
      "reference": "for(let i=0;i<s.model.blueprint.parts.length;i++){const role=s.model.partRoles[i],part=s.model.blueprint.parts[i];"
    },
    {
      "optimized": "// Compiled blueprint part kinds are immutable. Keep all catalogue weapon slots,\n// including temporarily empty mounts, in their original update/render order.\n// Actor and storage identities invalidate derived data across rebuilds/restores.\nfunction componentWeaponIndices(s){\n const model=s.model,bp=model.blueprint,parts=bp.parts,state=s.componentState,mounts=state.mounts;let cached=componentWeaponIndexCache.get(s);\n if(!cached||cached.model!==model||cached.bp!==bp||cached.parts!==parts||cached.state!==state||cached.mounts!==mounts||cached.partCount!==parts.length||cached.mountCount!==mounts.length){\n  const indices=[];for(let i=0;i<parts.length;i++)if(Components.weapons[parts[i].kind])indices.push(i);\n  cached={model,bp,parts,state,mounts,partCount:parts.length,mountCount:mounts.length,indices};componentWeaponIndexCache.set(s,cached);\n }return cached.indices;\n}\nfunction pristineComponents(model){",
      "reference": "function pristineComponents(model){"
    },
    {
      "optimized": "const componentPristine=new WeakMap(),componentHealthCache=new WeakMap(),componentDriveTemplates=new WeakMap(),componentWeaponIndexCache=new WeakMap();",
      "reference": "const componentPristine=new WeakMap(),componentHealthCache=new WeakMap(),componentDriveTemplates=new WeakMap();"
    },
    {
      "reference": "function shipArt(s,sc){const pose=Visual.pose(s,renderFraction,DT);ctx.save();ctx.translate(pose.x,pose.y);ctx.rotate(pose.angle-s.angle);ctx.translate(-s.x,-s.y);shipArtCurrent(s,sc);ctx.restore();}\n",
      "optimized": "function shipArt(s,sc){if(s.transit||!visible(s.x,s.y,s.r+70))return;const pose=Visual.pose(s,renderFraction,DT);ctx.save();ctx.translate(pose.x,pose.y);ctx.rotate(pose.angle-s.angle);ctx.translate(-s.x,-s.y);shipArtCurrent(s,sc);ctx.restore();}\n"
    },
    {
      "reference": "function expansionBodies(x,y,r){return[...sg.near(x,y,r+MAX_R,[]),...debrisGrid.near(x,y,r+MAX_R+80,[])].filter(b=>b.alive&&!b.transit&&!(b.warp>0)&&Math.hypot(b.x-x,b.y-y)<=r+b.r);}\n",
      "optimized": "function expansionBodies(x,y,r){return[...sg.near(x,y,r+MAX_R,[]),...debrisGrid.near(x,y,r+MAX_R+80,[])].filter(b=>b.alive&&!b.transit&&!(b.warp>0)&&Math.hypot(b.x-x,b.y-y)<=r+b.r);}\nfunction expansionWrecks(x,y,r){return debrisGrid.near(x,y,r+MAX_R+80,[]).filter(b=>b.alive&&!b.transit&&!(b.warp>0)&&Math.hypot(b.x-x,b.y-y)<=r+b.r);}\n"
    },
    {
      "reference": "effect:expansionEffect,query:expansionBodies,contact:expansionSolidContact,",
      "optimized": "effect:expansionEffect,query:expansionBodies,wreckQuery:expansionWrecks,contact:expansionSolidContact,"
    },
    {
      "optimized": " catastrophe=Destruction.create({magazineCapacity:b=>WeaponFeel.magazine(b.type,enduranceEnabled),world:expansionWorld,components:Components,hull:hullData,revision(b,v){return b.vox?v.version:-1;},damage:damageHull,impulse:impactImpulse,destroy,projectile:expansionProjectile,effect:expansionEffect,query:expansionBodies,contact:expansionSolidContact,pointVelocity:expansionPointVelocity,\n",
      "reference": " catastrophe=Destruction.create({magazineCapacity:b=>WeaponFeel.magazine(b.type,enduranceEnabled),world:expansionWorld,components:Components,hull:hullData,damage:damageHull,impulse:impactImpulse,destroy,projectile:expansionProjectile,effect:expansionEffect,query:expansionBodies,contact:expansionSolidContact,pointVelocity:expansionPointVelocity,\n"
    },
    {
      "optimized": " if(catastropheEnabled)for(const b of componentActors)if(b.alive&&b.componentState&&b.catastrophe?.reactors.some(r=>r.status==='safe'||r.status==='spent'||r.status==='failing')){\n  const state=b.componentState,volume=hullData(b),revision=b.vox?b.vox.version:-1,power=catastrophe.powerScale(b),old=expansionRefreshCache.get(b);\n  if(!old||old.state!==state||old.volume!==volume||old.revision!==revision||old.power!==power||!Number.isFinite(revision)){\n   refreshComponentShip(b,true);expansionRefreshCache.set(b,{state,volume,revision,power});\n  }\n }\n",
      "reference": " if(catastropheEnabled)for(const b of componentActors)if(b.alive&&b.componentState&&b.catastrophe?.reactors.some(r=>r.status==='safe'||r.status==='spent'||r.status==='failing'))refreshComponentShip(b,true);\n"
    },
    {
      "optimized": "const expansionRefreshCache=new WeakMap();\n",
      "reference": ""
    }
  ],
  "js/23-destruction-core.js": [
    {
      "optimized": "  // A host can identify its immutable shared templates with a finite sentinel.\n  // Mutable or unversioned material retains volume/revision invalidation.\n  const materialRevision=(b,v)=>typeof host.revision==='function'?host.revision(b,v):v?.version;\n  const health=(b,r)=>{if(host.health){const h=host.health(b,r.part,r);if(Number.isFinite(h))return clamp(h,0,1);}const v=hull(b);if(!v?.mat)return clamp(finite(b.componentState?.health?.[r.part],r.health),0,1);const revision=materialRevision(b,v),cacheable=Number.isFinite(revision);let cached=cacheable?healthCache.get(b):null;if(cacheable&&(!cached||cached.volume!==v||cached.revision!==revision)){cached={volume:v,revision,values:new Map()};healthCache.set(b,cached);}if(cached?.values.has(r.uid))return cached.values.get(r.uid);let hp=0;for(const i of r.indices)if(v.mat[i])hp+=finite(v.hp?.[i],255);const value=clamp(hp/Math.max(1,r.initialHP),0,1);cached?.values.set(r.uid,value);return value;};\n",
      "reference": "  const health=(b,r)=>{if(host.health){const h=host.health(b,r.part,r);if(Number.isFinite(h))return clamp(h,0,1);}const v=hull(b);if(!v?.mat)return clamp(finite(b.componentState?.health?.[r.part],r.health),0,1);const revision=v.version,cacheable=Number.isFinite(revision);let cached=cacheable?healthCache.get(b):null;if(cacheable&&(!cached||cached.volume!==v||cached.revision!==revision)){cached={volume:v,revision,values:new Map()};healthCache.set(b,cached);}if(cached?.values.has(r.uid))return cached.values.get(r.uid);let hp=0;for(const i of r.indices)if(v.mat[i])hp+=finite(v.hp?.[i],255);const value=clamp(hp/Math.max(1,r.initialHP),0,1);cached?.values.set(r.uid,value);return value;};\n"
    },
    {
      "optimized": "   const state=b.catastrophe||initShip(b);if(!state)return;const at=now(),volume=hull(b);observedRevision.set(b,{volume,revision:finite(materialRevision(b,volume),-1)});\n",
      "reference": "   const state=b.catastrophe||initShip(b);if(!state)return;const at=now();observedRevision.set(b,{volume:hull(b),revision:finite(hull(b)?.version,-1)});\n"
    },
    {
      "optimized": "   for(const b of bodies){const s=b.catastrophe,v=hull(b),revision=materialRevision(b,v),seen=observedRevision.get(b);if(b.alive!==false&&(!Number.isFinite(revision)||!seen||seen.volume!==v||seen.revision!==revision))onDamage(b,{by:b.damageBy,cause:'component hit'});\n",
      "reference": "   for(const b of bodies){const s=b.catastrophe,v=hull(b),seen=observedRevision.get(b);if(b.alive!==false&&(!Number.isFinite(v?.version)||!seen||seen.volume!==v||seen.revision!==v.version))onDamage(b,{by:b.damageBy,cause:'component hit'});\n"
    },
    {
      "optimized": "  function processQueue(){\n   if(!queue.length)return 0;\n",
      "reference": "  function processQueue(){\n"
    },
    {
      "optimized": "   // Each list retains the original insertion order. Ships only need prior\n   // wrecks; wrecks still visit every prior body, including other wrecks.\n   for(const b of bodies){const r=Math.max(0,finite(b.r)),left=Math.min(b.x,finite(b.px,b.x))-r,right=Math.max(b.x,finite(b.px,b.x))+r,top=Math.min(b.y,finite(b.py,b.y))-r,bottom=Math.max(b.y,finite(b.py,b.y))+r;for(let y=Math.floor(top/cell);y<=Math.floor(bottom/cell);y++)for(let x=Math.floor(left/cell);x<=Math.floor(right/cell);x++){const key=x+','+y,lists=grid.get(key)||{all:[],wrecks:[]};for(const a of b.isWreck?lists.all:lists.wrecks){const pair=ref(a)+'|'+ref(b);if(pairs.has(pair))continue;pairs.add(pair);collision(a,b);}lists.all.push(b);if(b.isWreck)lists.wrecks.push(b);grid.set(key,lists);}}\n",
      "reference": "   for(const b of bodies){const r=Math.max(0,finite(b.r)),left=Math.min(b.x,finite(b.px,b.x))-r,right=Math.max(b.x,finite(b.px,b.x))+r,top=Math.min(b.y,finite(b.py,b.y))-r,bottom=Math.max(b.y,finite(b.py,b.y))+r;for(let y=Math.floor(top/cell);y<=Math.floor(bottom/cell);y++)for(let x=Math.floor(left/cell);x<=Math.floor(right/cell);x++){const key=x+','+y,list=grid.get(key)||[];for(const a of list){if(!a.isWreck&&!b.isWreck)continue;const pair=ref(a)+'|'+ref(b);if(pairs.has(pair))continue;pairs.add(pair);collision(a,b);}list.push(b);grid.set(key,list);}}\n"
    },
    {
      "optimized": "items=(host.wreckQuery?host.wreckQuery(b.x,b.y,range)||[]:nearby(b.x,b.y,range)).filter",
      "reference": "items=nearby(b.x,b.y,range).filter"
    }
  ],
  "js/25-exotic-arsenal.js": [
    {
      "optimized": "   // The game supplies its authoritative nearby index. Only active stitch\n   // links consume swept cells, after update's forced refresh includes darts\n   // that attached earlier in this tick. Identity maps remain unconditional.\n   const nearGrid=!host.nearby,sweepGrid=state.links.some(l=>l.kind==='stitch');\n   for(const b of [...(w.ships||[]),...(w.wrecks||[])]){if(!b||b.alive===false||!integer(b.id,1))continue;bodyIndex.set(bodyKey(b),b);if(!b.isWreck)shipIndex.set(b.id+':'+gen(b),b);const r=Math.max(1,b.r||1);if(nearGrid)insert(grid,b,b.x-r,b.y-r,b.x+r,b.y+r);if(sweepGrid&&!b.transit&&!(b.warp>0))insert(sweptGrid,b,Math.min(b.x,b.px??b.x)-r,Math.min(b.y,b.py??b.y)-r,Math.max(b.x,b.px??b.x)+r,Math.max(b.y,b.py??b.y)+r);}\n",
      "reference": "   for(const b of [...(w.ships||[]),...(w.wrecks||[])]){if(!b||b.alive===false||!integer(b.id,1))continue;bodyIndex.set(bodyKey(b),b);if(!b.isWreck)shipIndex.set(b.id+':'+gen(b),b);const r=Math.max(1,b.r||1);insert(grid,b,b.x-r,b.y-r,b.x+r,b.y+r);if(!b.transit&&!(b.warp>0))insert(sweptGrid,b,Math.min(b.x,b.px??b.x)-r,Math.min(b.y,b.py??b.y)-r,Math.max(b.x,b.px??b.x)+r,Math.max(b.y,b.py??b.y)+r);}\n"
    },
    {
      "optimized": "  function renderData(){if(!state.anchors.length&&!state.links.length&&!state.claims.length)return{anchors:[],links:[],claims:[]};refresh();const anchors=[],links=[],claims=[],byId=new Map(state.anchors.map(a=>[a.id,a]));for(const a of state.anchors){const q=anchorPoint(a);if(q)anchors.push({id:a.id,kind:a.kind,...q,health:a.health,expires:a.expires});}for(const l of state.links){const aa=byId.get(l.a),bb=l.b?byId.get(l.b):null,s=owner(l),a=aa&&anchorPoint(aa),b=bb?anchorPoint(bb):s&&pose(s,l.mountPart);if(a&&b)links.push({id:l.id,kind:l.kind,points:[a,b],charge:l.charge});}for(const c of state.claims){const s=owner(c),b=body(c);if(s&&b){const q=pose(s,c.mountPart);claims.push({id:c.id,kind:c.kind,x:b.x,y:b.y,ownerX:q.x,ownerY:q.y,charge:c.charge,angle:c.angle,radius:b.r||5});}}return{anchors,links,claims};}\n",
      "reference": "  function renderData(){refresh();const anchors=[],links=[],claims=[],byId=new Map(state.anchors.map(a=>[a.id,a]));for(const a of state.anchors){const q=anchorPoint(a);if(q)anchors.push({id:a.id,kind:a.kind,...q,health:a.health,expires:a.expires});}for(const l of state.links){const aa=byId.get(l.a),bb=l.b?byId.get(l.b):null,s=owner(l),a=aa&&anchorPoint(aa),b=bb?anchorPoint(bb):s&&pose(s,l.mountPart);if(a&&b)links.push({id:l.id,kind:l.kind,points:[a,b],charge:l.charge});}for(const c of state.claims){const s=owner(c),b=body(c);if(s&&b){const q=pose(s,c.mountPart);claims.push({id:c.id,kind:c.kind,x:b.x,y:b.y,ownerX:q.x,ownerY:q.y,charge:c.charge,angle:c.angle,radius:b.r||5});}}return{anchors,links,claims};}\n"
    }
  ],
  "js/26-catastrophe-presentation.js": [
    {
      "optimized": " const hashMemo=new Map();\n function hash(value){const key=String(value),cached=hashMemo.get(key);if(cached!==undefined)return cached;let result=2166136261;for(const char of key){result^=char.charCodeAt(0);result=Math.imul(result,16777619);}const seed=result>>>0;if(hashMemo.size===CAPACITY)hashMemo.delete(hashMemo.keys().next().value);hashMemo.set(key,seed);return seed;}\n",
      "reference": " function hash(value){let result=2166136261;for(const char of String(value)){result^=char.charCodeAt(0);result=Math.imul(result,16777619);}return result>>>0;}\n"
    },
    {
      "optimized": "   let extent=radius*1.5;for(const p of points)extent=Math.max(extent,Math.hypot(p.x-x,p.y-y));event.extent=extent;\n",
      "reference": ""
    },
    {
      "optimized": "   if(points.length<2)return;g.beginPath();g.moveTo(points[0].x,points[0].y);const seed=electric?hash(event.id):0,phase=Math.floor(age*9);\n   for(let i=1;i<points.length;i++){const from=points[i-1],to=points[i],dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy);if(electric&&length>.001){const n=clamp(Math.ceil(length/24),2,12),offset=Math.min(10/scale,length*.09);for(let k=1;k<n;k++){const q=k/n,noise=Math.sin(seed+i*21+k*13+phase)*offset*Math.sin(q*Math.PI);g.lineTo(from.x+dx*q-dy/length*noise,from.y+dy*q+dx/length*noise);}}g.lineTo(to.x,to.y);}g.stroke();\n",
      "reference": "   if(points.length<2)return;g.beginPath();g.moveTo(points[0].x,points[0].y);\n   for(let i=1;i<points.length;i++){const from=points[i-1],to=points[i],dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy);if(electric&&length>.001){const n=clamp(Math.ceil(length/24),2,12),offset=Math.min(10/scale,length*.09);for(let k=1;k<n;k++){const q=k/n,noise=Math.sin(hash(event.id)+i*21+k*13+Math.floor(age*9))*offset*Math.sin(q*Math.PI);g.lineTo(from.x+dx*q-dy/length*noise,from.y+dy*q+dx/length*noise);}}g.lineTo(to.x,to.y);}g.stroke();\n"
    },
    {
      "optimized": "    const e=ring[(head+i)%CAPACITY],age=time-e.time;if(age<0||age>e.life)continue;if(!visible(e.x,e.y,e.extent))continue;drawn++;const q=1-age/e.life,color=colors[e.family],warning=/warning|charge|fuse|tension|armed/.test(e.kind),gain=prefs.reducedFlash?.38:1;\n",
      "reference": "    const e=ring[(head+i)%CAPACITY],age=time-e.time;if(age<0||age>e.life)continue;let extent=e.radius*1.5;for(const p of e.points)extent=Math.max(extent,Math.hypot(p.x-e.x,p.y-e.y));if(!visible(e.x,e.y,extent))continue;drawn++;const q=1-age/e.life,color=colors[e.family],warning=/warning|charge|fuse|tension|armed/.test(e.kind),gain=prefs.reducedFlash?.38:1;\n"
    }
  ]
};
// The expansion keeps the same optimizations behind additional rule branches.
// Reverse those exact forms too, retaining every new mechanic in the oracle.
// A version selects one complete set of strict counts; there is no fuzzy match.
export const referenceFixtureVersion='fleet-warfare-reference-v1';
const oldMain=referenceBlocks['js/03-main.js'];
const fleetMain=oldMain.map(block=>({...block}));
for(const index of [10,11])for(const field of ['optimized','reference']){
 const text=fleetMain[index][field],needle='angle=s.componentCustom';
 if(text.split(needle).length!==2)throw Error('Invalid fleet mount reference fixture');
 fleetMain[index][field]=text.replace(needle,'angle=fleetWarfareEnabled||s.componentCustom');
}
fleetMain[12]={
 optimized:'  for(const i of componentWeaponIndices(s)){const update=()=>fleetWarfareEnabled?updateFleetMount(s,i,state,out,target,bp):updateLivingMount(s,i,state,out,target,bp);if(routedEnabled)routed.withMount(s,i,update);else update();}',
 reference:'  for(let i=0;i<bp.parts.length;i++){const update=()=>fleetWarfareEnabled?updateFleetMount(s,i,state,out,target,bp):updateLivingMount(s,i,state,out,target,bp);if(routedEnabled)routed.withMount(s,i,update);else update();}'
};
fleetMain[14].count=2;
// New condition queries also use this interface. Keep an uncached implementation
// when removing the cache so the reference retains their actual behavior.
fleetMain[15].reference="function componentWeaponIndices(s){const parts=s.model.blueprint.parts,indices=[];for(let i=0;i<parts.length;i++)if(Components.weapons[parts[i].kind])indices.push(i);return indices;}\nfunction pristineComponents(model){";
for(const field of ['optimized','reference'])fleetMain[20][field]=fleetMain[20][field]
 .replace('Destruction.create({magazineCapacity:','Destruction.create({internalBlast:fleetFailureBlast,magazineCapacity:')
 .replace('b=>WeaponFeel.magazine(b.type,enduranceEnabled)','b=>fleetWarfareEnabled?FleetBalance.magazine(b.type):WeaponFeel.magazine(b.type,enduranceEnabled)');
export function deriveReference(key,bytes){
 let source=bytes.toString('utf8');
 const fleet=key==='js/03-main.js'&&source.includes('function updateFleetMount(s,i,state,out,target,bp){');
 for(const {optimized,reference,count=1} of (fleet?fleetMain:referenceBlocks[key])||[]){
  if(!optimized||!Number.isInteger(count)||count<1)throw Error('Invalid strict reference block in '+key);
  const parts=source.split(optimized),actual=parts.length-1;
  if(actual!==count)throw Error('Expected '+count+' optimized reference block occurrence(s) in '+key+'; found '+actual);
  source=parts.join(reference);
 }
 return Buffer.from(source);
}
