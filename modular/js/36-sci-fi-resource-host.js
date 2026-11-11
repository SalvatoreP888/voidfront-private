/* VF065 finite physical resource bridge. All operations change existing world
 * bodies through the authoritative host; no visual proxy or virtual salvage
 * balance is used. Component-density units price both salvage and repair. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFSciFiResourceHost=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='sci-fi-resources-v1';
 const finite=(n,min=0)=>Number.isFinite(n)&&n>=min;
 function decoyDefinition(base){return{...base,hp:12,mass:.08,r:4,damage:0,v:0,a:0,turn:0};}
 function puppetDefinition(base){return{...base,v:(base?.v||0)*.85,a:(base?.a||0)*.85,turn:(base?.turn||0)*.85};}
 function create(h){
  if(!h||typeof h.world!=='function'||!h.components||typeof h.hull!=='function')throw Error('Sci-fi resources require a physical authoritative host.');
  const C=h.components,world=()=>h.world(),now=()=>world().sim||0,live=b=>!!b&&b.alive===true&&!b.transit&&!(b.warp>0);
  function supported(b,part){return live(b)&&Number.isSafeInteger(part)&&part>=0&&!!h.supported?.(b,part);}
  function power(b,part,cost){
   if(!finite(cost)||!supported(b,part))return false;h.refresh?.(b);
   const state=b.componentState;if(!state||!finite(state.energy)||state.energy<cost||!(state.output?.power>0)||!(state.output?.core>0)||!(state.output?.bridge>0))return false;
   state.energy-=cost;return true;
  }
  function ammo(b,cost){if(!live(b)||!finite(cost))return false;if(cost===0)return true;return typeof h.consumeAmmo==='function'&&h.consumeAmmo(b,'sci-fi-material',cost)===true;}
  function maximum(b,i){const original=typeof h.pristineHP==='function'?h.pristineHP(b,i):b.model?.hp;return ArrayBuffer.isView(original)||Array.isArray(original)?original[i]:finite(original)?original:b.model?.hp?.[i];}
  function integrity(b){const v=h.hull(b);if(!v?.mat||!v.hp)return 0;let actual=0,total=0;for(let i=0;i<v.mat.length;i++){const max=maximum(b,i);if(finite(max))total+=max;if(v.mat[i])actual+=Math.max(0,v.hp[i]||0);}return total>0?Math.max(0,Math.min(1,actual/total)):0;}
  function drainShield(b,pointOrAmount,amountOrBank,opts={}){
   if(!live(b)||!Array.isArray(b.shieldBanks))return 0;
   const point=pointOrAmount&&typeof pointOrAmount==='object'?pointOrAmount:null,amount=point?amountOrBank:pointOrAmount;
   if(!finite(amount)||amount===0)return 0;
   let chosen=point?(typeof h.shieldSector==='function'?h.shieldSector(b,point):null):amountOrBank;
   if(point&&chosen===null){const ca=Math.cos(b.angle||0),sa=Math.sin(b.angle||0),dx=point.x-b.x,dy=point.y-b.y,u=(dx*ca+dy*sa)/Math.max(1e-9,b.shieldRx||b.r||1),v=(-dx*sa+dy*ca)/Math.max(1e-9,b.shieldRy||b.r||1);if(!Number.isFinite(u)||!Number.isFinite(v))return 0;chosen=Math.floor((Math.atan2(v,u)+Math.PI/4+Math.PI*2)/(Math.PI/2))%4;}
   const indices=chosen===undefined||chosen===null?b.shieldBanks.map((_,i)=>i):Array.isArray(chosen)?chosen:[chosen];
   if(indices.some(i=>!Number.isSafeInteger(i)||i<0||i>=b.shieldBanks.length)||new Set(indices).size!==indices.length)return 0;
   let remaining=amount,spent=0;const time=now(),duration=finite(opts.duration)?Math.min(30,opts.duration):0;
   for(const i of indices){const bank=b.shieldBanks[i];if(!bank.online||!finite(bank.energy))continue;const use=Math.min(remaining,bank.energy);if(use<=0)continue;bank.energy-=use;spent+=use;remaining-=use;bank.lastHit=Math.max(bank.lastHit||0,time+duration);bank.pulse=time;if(bank.energy<=1e-9){bank.energy=0;bank.online=false;bank.rebootUntil=Math.max(bank.rebootUntil||0,time+Math.max(8,b.shieldDelay||0));}if(remaining<=0)break;}
   if(spent>0){b.shield=b.shieldBanks.reduce((sum,bank)=>sum+bank.energy,0);b.lastShieldHit=Math.max(...b.shieldBanks.map(bank=>bank.lastHit||0));b.shieldPulse=time;b.shieldRev=(b.shieldRev||0)+1;h.effect?.({kind:'sci-fi-shield-drain',bodyId:b.id,x:point?.x??b.x,y:point?.y??b.y,amount:spent});}return spent;
  }
  function convert(b,team,source){
   if(!live(b)||b.isWreck||![0,1].includes(team)||b.team===team||!live(source)||source.team!==team)return false;
   const oldTeam=b.team,oldGroup=b.group;if(b.sciFiHullTeam===undefined){const prefix=/^([01]):/.exec(b.modelKey||b.model?.key||'');b.sciFiHullTeam=prefix?Number(prefix[1]):oldTeam;}b.team=team;b.target=null;b.order=null;b.route=null;b.routeTimer=0;b.group=null;b.aiNext=0;
   if(oldGroup?.members)for(let i=oldGroup.members.length-1;i>=0;i--)if(oldGroup.members[i]===b)oldGroup.members.splice(i,1);
   if(oldGroup?.leader===b)oldGroup.leader=null;
   // Existing contacts remain ordinary local contacts; only newly friendly
   // explicit target references are cleared, never damage or component state.
   for(const actor of world().ships||[])if(actor!==b&&actor.team===team){if(actor.target===b)actor.target=null;if(actor.order?.kind==='attack'&&actor.order.id===b.id)actor.order=null;}
   h.syncRoster?.();h.notifyOwnership?.(b,oldTeam,source);return true;
  }
  function retire(b,kind,options){if(!b||!b.alive)return false;if(typeof h.retire==='function')h.retire(b,kind,options);else b.alive=false;h.syncRoster?.();return true;}
  function launchPoint(s,part,options,radius){
   const q=h.pose?.(s,part)||s,origin={x:finite(options.x,-1e7)?options.x:q.x,y:finite(options.y,-1e7)?options.y:q.y};
   if(!Number.isFinite(origin.x)||!Number.isFinite(origin.y)||!finite(radius))return null;
   const evx=Number.isFinite(options.vx)?options.vx-(s.vx||0):0,evy=Number.isFinite(options.vy)?options.vy-(s.vy||0):0,ejection=Math.hypot(evx,evy),mount=s.componentState?.mounts?.[part],rotation=s.model?.blueprint?.parts?.[part]?.rotation||0;
   // Authored decoy scatter uses its actual velocity relative to the parent.
   // Factory launches follow the live mount bearing, then its physical facing.
   const angle=Number.isFinite(options.angle)?options.angle:ejection>1e-9?Math.atan2(evy,evx):Number.isFinite(mount?.angle)?mount.angle:(s.angle||0)+rotation*Math.PI/2,dx=Math.cos(angle),dy=Math.sin(angle);
   const parentRadius=Math.max(s.r||0,s.model?.boundingRadius||0),reach=parentRadius+radius+11,ox=origin.x-s.x,oy=origin.y-s.y,dot=ox*dx+oy*dy,inside=ox*ox+oy*oy<reach*reach;
   let distance=0;
   if(inside||dot<0){const discriminant=dot*dot+reach*reach-ox*ox-oy*oy;if(discriminant>=0)distance=Math.max(0,-dot+Math.sqrt(discriminant));}
   // A single analytic hull exit is used. Obstacles or system boundaries can
   // veto it; there is no random search, collision bypass or distant fallback.
   const point={x:origin.x+dx*distance,y:origin.y+dy*distance};
   if(h.insideSystem&&h.insideSystem(s,point.x,point.y,radius)!==true)return null;return point;
  }
  function launchRadius(bp,team,minimum){const actual=typeof h.radius==='function'?h.radius(bp,team):minimum;return finite(actual)&&actual>0?Math.max(minimum,actual):null;}
  function decoyBlueprint(){
   // The component format requires both dimensions >=6. The occupied material
   // fits inside five rows; the sixth is empty padding, not extra hull mass.
   return C.normalize({magic:'VF-SHIP',version:C.VERSION,name:'Scatter chaff body',faction:'freeworlds',shipClass:'fighter',width:6,height:6,parts:[{kind:'reactor',x:1,y:1,rotation:0},{kind:'bridge',x:3,y:1,rotation:0},{kind:'thruster',x:1,y:3,rotation:0},...[[2,3],[3,3],[4,3],[2,4],[3,4],[4,4]].map(([x,y])=>({kind:'frame',x,y,rotation:0}))]});
  }
  function capPayload(b,ammoBudget,energyBudget,disablePower=false){
   let remaining=ammoBudget;for(const row of b.catastrophe?.magazines||[]){const reserve=Math.max(0,Math.min(row.reserve||0,remaining));row.reserve=reserve;remaining-=reserve;}
   for(const row of [...(b.catastrophe?.reactors||[]),...(b.catastrophe?.engines||[])]){row.charge=0;if(disablePower)row.status='safe';}
   if(b.componentState)b.componentState.energy=Math.min(b.componentState.energy||0,energyBudget);
   if(disablePower){if(b.componentState){b.componentState.energy=0;b.componentState.shieldRegen=0;}b.shieldBanks=null;b.shieldCap=0;b.shield=0;b.shieldRegen=0;}
  }
  function launchRecoil(source,body){
   const mass=body.bodyMass||body.d?.mass,angle=body.angle||0,ca=Math.cos(angle),sa=Math.sin(angle),x=body.x+ca*(body.comX||0)-sa*(body.comY||0),y=body.y+sa*(body.comX||0)+ca*(body.comY||0);
   // React once to the finalized physical body's full world momentum at its
   // actual world center of mass. Failed/unpaid production never reaches here.
   if(typeof h.impulse==='function'&&finite(mass)&&mass>0&&[x,y,body.vx,body.vy].every(Number.isFinite))h.impulse(source,{x,y,jx:-mass*body.vx,jy:-mass*body.vy});
  }
  function spawnDecoy(s,part,options={}){
   if(!supported(s,part)||typeof h.spawn!=='function')return null;
   const paid=options.paid!==false,cost=2,energy=12;
   if(!paid&&(!(h.ammoReserve?.(s)>=cost)||!(s.componentState?.energy>=energy)))return null;
   const bp=decoyBlueprint(),report=C.analyze(bp);if(!report.valid||report.components!==1)throw Error('A physical decoy blueprint is invalid.');
   const radius=launchRadius(bp,s.team,4);if(radius===null)return null;const position=launchPoint(s,part,options,radius);if(!position||!h.clearAt?.(position.x,position.y,radius))return null;
   const b=h.spawn(s.team,'fighter',position.x,position.y,false,null,bp);if(!b?.alive)return null;
   if(!paid&&(!ammo(s,cost)||!power(s,part,energy))){retire(b,'decoy-unpaid');return null;}
   b.sciFiDecoy=true;b.sciFiSourceId=s.id;b.sciFiExpires=now()+6;b.d=decoyDefinition(b.d);b.r=4;b.hp=12;b.target=null;b.order=null;b.group=null;
   b.vx=finite(options.vx,-1e7)?options.vx:s.vx||0;b.vy=finite(options.vy,-1e7)?options.vy:s.vy||0;b.pvx=b.vx;b.pvy=b.vy;capPayload(b,0,0,true);h.mass?.(b);h.refresh?.(b,true);launchRecoil(s,b);return b;
  }
  function spawnDrone(s,part,options={}){
   if(!supported(s,part)||typeof h.spawn!=='function'||h.productionEnabled?.()!==true||options.production===false||options.role!==undefined&&!['intercept','repair'].includes(options.role))return null;
   const kind=s.model?.blueprint?.parts?.[part]?.kind;if(kind!=='latticeDroneLauncher'&&kind!=='hangar')return null;
   const count=h.fighterCount?.(s.team);if(!Number.isSafeInteger(count)||count<0||count>=(s.team===0?500:1000))return null;
   // The launcher is itself the real 2x2 fabrication component. It need not
   // invent an invisible hangar on the battleship's independently authored hull.
   const ammoCost=6,energyCost=10;if(options.ammoCost!==undefined&&options.ammoCost!==ammoCost||options.energyCost!==undefined&&options.energyCost!==energyCost)return null;
   const paid=options.paid===true;if(!paid&&(!(h.ammoReserve?.(s)>=ammoCost)||!(s.componentState?.energy>=energyCost)))return null;
   const bp=C.preset('conclave','fighter'),radius=launchRadius(bp,s.team,4);if(radius===null)return null;const position=launchPoint(s,part,options,radius);if(!position||!h.clearAt?.(position.x,position.y,radius))return null;
   const b=h.spawn(s.team,'fighter',position.x,position.y,false,null,bp);if(!b?.alive)return null;
   if(!paid&&(!ammo(s,ammoCost)||!power(s,part,energyCost))){retire(b,'drone-unpaid');return null;}
   const mountedPose=h.pose?.(s,part)||{x:s.x,y:s.y},motion=typeof h.pointVelocity==='function'?h.pointVelocity(s,mountedPose):null;
   b.sciFiDrone=true;b.sciFiSourceId=s.id;b.sciFiExpires=now()+30;b.factionKey='conclave';b.vx=Number.isFinite(motion?.x)?motion.x:s.vx||0;b.vy=Number.isFinite(motion?.y)?motion.y:s.vy||0;b.pvx=b.vx;b.pvy=b.vy;
   capPayload(b,ammoCost,energyCost);h.mass?.(b);h.refresh?.(b,true);launchRecoil(s,b);return b;
  }
  const puppetClasses=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship'],presetMassCache=new Map();
  // Raised crews wear the faction's current hull, the same cached blueprint
  // the live fleet flies (deluxe redesign included), never a stale authored copy.
  function presetHull(cls){return typeof h.presetHull==='function'?h.presetHull('gravetide',cls):C.preset('gravetide',cls);}
  function presetRawMass(cls){const bp=presetHull(cls);if(!presetMassCache.has(bp.id))presetMassCache.set(bp.id,bp.parts.reduce((n,p)=>n+(Number.isFinite(C.catalog[p.kind]?.mass)?C.catalog[p.kind].mass:0),0));return presetMassCache.get(bp.id);}
  function spawnPuppet(wreck,source,mountPart,options={}){
   if(!supported(source,mountPart)||typeof h.spawn!=='function')return null;
   if(!wreck||wreck.isWreck!==true||wreck.alive===false||typeof h.wreckEligible!=='function'||!h.wreckEligible(wreck))return null;
   let idx=puppetClasses.indexOf(wreck.type);if(idx<0)return null;
   const raw=wreck.model&&wreck.model.componentRawMass;
   while(idx>0&&finite(raw)&&raw<.35*presetRawMass(puppetClasses[idx]))idx--;
   const cls=puppetClasses[idx];
   if(cls==='fighter'){const count=h.fighterCount?.(source.team);if(!Number.isSafeInteger(count)||count<0||count>=(source.team===0?500:1000))return null;}
   // The rite claims the wreck's own ground; payment belongs to the casting channel.
   const bp=presetHull(cls),radius=launchRadius(bp,source.team,4);
   if(radius===null||!h.clearAt?.(wreck.x,wreck.y,radius)||h.insideSystem&&h.insideSystem(source,wreck.x,wreck.y,radius)!==true)return null;
   const b=h.spawn(source.team,cls,wreck.x,wreck.y,false,null,bp);if(!b?.alive)return null;
   b.gravetidePuppet=true;b.factionKey='gravetide';b.sciFiSourceId=source.id;b.sciFiExpires=now()+15;
   b.vx=finite(wreck.vx,-1e7)?wreck.vx:0;b.vy=finite(wreck.vy,-1e7)?wreck.vy:0;b.pvx=b.vx;b.pvy=b.vy;
   if(finite(wreck.angle))b.angle=wreck.angle;b.w=0;b.target=null;b.order=null;b.group=null;
   b.d=puppetDefinition(b.d);
   if(!retire(wreck,'consumed by the rite')){retire(b,'puppet-rite-failed');return null;}
   h.mass?.(b);h.refresh?.(b,true);return b;
  }
  function editable(b){if(h.editable)return h.editable(b);if(b.vox)return b.vox;const original=h.hull(b);if(!original)return null;return b.vox={...original,mat:original.mat.slice(),hp:original.hp.slice(),top:original.top?.slice(),sprite:null,dirty:true,version:original.version||0};}
  function density(b,v,i){const n=v.componentDensity?.[i]??b.model?.componentDensity?.[i];return finite(n)&&n>0?n:0;}
  function writableDensity(b,v){if(!v.componentDensity||v.componentDensity===b.model?.componentDensity)v.componentDensity=Float64Array.from(v.componentDensity||b.model.componentDensity);}
  function localScope(options){
   if(!options||options.point===undefined&&options.radius===undefined)return null;
   const point=options.point,radius=options.radius;
   if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||!finite(radius)||radius>10000)return false;
   return{point,radiusSquared:radius*radius};
  }
  function localCell(b,v,i,scope){
   if(!scope)return scope!==false;
   let q;if(typeof h.point==='function'){q=h.point(b,i);if(!q)return false;}
   else{const plane=v.plane||v.nx*v.ny,xy=i%plane,x=xy%v.nx,y=Math.floor(xy/v.nx),lx=(x+.5-v.nx/2)*(v.cs||1),ly=(y+.5-v.ny/2)*(v.cs||1),angle=b.angle||0;q={x:b.x+lx*Math.cos(angle)-ly*Math.sin(angle),y:b.y+lx*Math.sin(angle)+ly*Math.cos(angle)};}
   return Number.isFinite(q.x)&&Number.isFinite(q.y)&&(q.x-scope.point.x)**2+(q.y-scope.point.y)**2<=scope.radiusSquared;
  }
  function changed(b,v,removed,lostHP){
   v.version=(v.version||0)+1;v.dirty=true;delete v.massProps;
   if(v.top&&v.plane)for(let p=0;p<v.plane;p++){let z=(v.nz||1)-1;while(z>=0&&!v.mat[p+z*v.plane])z--;v.top[p]=z;}
   let count=0,totalHP=0;for(let i=0;i<v.mat.length;i++)if(v.mat[i]){count++;totalHP+=v.hp[i];}v.count=count;v.totalHP=totalHP;
   if(b.d?.hp&&b.model?.totalHP){b.hp=Math.max(0,Math.min(b.d.hp,totalHP/b.model.totalHP*b.d.hp));b.structure=count/Math.max(1,b.model.count);}
   if(h.materialChanged)h.materialChanged(b,{removed,lostHP});
   else{h.mass?.(b);h.refresh?.(b,true);h.changed?.(b,{removed,lostHP});}
  }
  function salvage(w,amount,options){
   if(!w?.alive||!w.isWreck||!finite(amount)||amount===0)return 0;const source=h.hull(w);if(!source?.mat||!source.hp)return 0;
   const scope=localScope(options);if(scope===false)return 0;
   let v=null,used=0,lostHP=0,removed=0;
   for(let i=0;i<source.mat.length&&used<amount;i++){
    const current=v||source;if(!current.mat[i]||!(current.hp[i]>0)||!localCell(w,current,i,scope))continue;const max=maximum(w,i),mass=density(w,current,i);if(!(max>0)||!(mass>0))continue;
    // Return only material physically removed by the byte-valued HP delta.
    // Smaller requests leave material untouched, with no unsaved credit cache.
    const units=mass/current.hp[i],loss=Math.min(current.hp[i],Math.floor((amount-used)/units));if(loss<=0)continue;
    if(!v)v=editable(w);const old=v.hp[i];if(h.damageCell)h.damageCell(w,i,loss);else{v.hp[i]=old-loss;if(!v.hp[i]){h.writableMaterial?.(v);if(v.mat===w.model?.mat){v.mat=v.mat.slice();v.materialShared=false;}v.mat[i]=0;}}
    v=h.hull(w);const actual=Math.max(0,old-(v.mat[i]?v.hp[i]:0));if(actual>loss+1e-8)throw Error('Salvage damage exceeded its finite cell budget.');
    if(actual>0){writableDensity(w,v);const consumed=actual*units;v.componentDensity[i]=Math.max(0,mass-consumed);used+=consumed;lostHP+=actual;if(!v.mat[i])removed++;}
   }
   if(v&&lostHP)changed(w,v,removed,lostHP);return Math.min(amount,used);
  }
  function repairSurviving(b,budget,options){
   if(!live(b)||b.isWreck||!finite(budget)||budget===0)return 0;const source=h.hull(b);if(!source?.mat||!source.hp)return 0;
   const scope=localScope(options);if(scope===false)return 0;
   let v=null,used=0,gain=0;
   for(let i=0;i<source.mat.length&&used<budget;i++){
    const current=v||source;if(!current.mat[i]||!(current.hp[i]>0)||!localCell(b,current,i,scope))continue;const max=maximum(b,i),mass=b.model?.componentDensity?.[i];if(!(max>current.hp[i])||!(mass>0))continue;
    const units=mass/max,restore=Math.min(max-current.hp[i],Math.floor((budget-used)/units));if(restore<=0)continue;if(!v)v=editable(b);
    const old=v.hp[i];if(h.repairCell)h.repairCell(b,i,restore);else v.hp[i]=Math.min(max,old+restore);v=h.hull(b);
    if(!v.mat[i])throw Error('A repair callback removed supported material.');const actual=Math.max(0,v.hp[i]-old);if(v.hp[i]>max||actual>restore+1e-8)throw Error('Repair exceeded its finite surviving-cell budget.');writableDensity(b,v);v.componentDensity[i]=Math.min(mass,Math.max(0,v.componentDensity[i])+actual*units);used+=actual*units;gain+=actual;
   }
   if(v&&gain)changed(b,v,0,-gain);return Math.min(budget,used);
  }
  return Object.freeze({VERSION,power,ammo,drainShield,integrity,convert,spawnDecoy,removeDecoy:b=>retire(b,'decoy-expired'),spawnDrone,spawnPuppet,retireBody:(b,reason)=>retire(b,reason),removeDrone:(b,opts)=>retire(b,'drone-expired',opts),salvage,repairSurviving});
 }
 return Object.freeze({VERSION,create,decoyDefinition,puppetDefinition});
});
