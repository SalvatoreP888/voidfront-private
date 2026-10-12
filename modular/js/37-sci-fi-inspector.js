/* Read-only selected-ship arsenal presentation. No world queries, targeting,
 * simulation timers, controller updates or RNG belong in this helper. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFSciFiInspector=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='sci-fi-inspector-v1',num=(v,fallback=0)=>Number.isFinite(v)?Math.max(0,v):fallback,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 // All five fleet updateMount implementations and the generic component
 // controller currently block at heat > 1.4. Keep the HUD boundary paired
 // with the real controllers; callers may supply their own live threshold.
 const MOUNT_HEAT_LIMIT=1.4;
 const format=v=>Number.isFinite(v)?v===0?'0':v<.1?v.toFixed(2):v<10?v.toFixed(1).replace(/\.0$/,''):Math.floor(v).toLocaleString('en-US'):'—';
 const percent=v=>Math.round(clamp(num(v),0,1)*100)+'%';
 const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const counters=Object.freeze({
  plasmaCascade:'Intercept the guided bolts or use armor and cover; power loss stops the cascade.',
  haloLance:'Break the narrow firing arc or use real cover; only the contacted shield bank is pressured.',
  needleBloom:'Armor, shields and cover stop the physical darts; force its finite magazines dry.',
  sacrificialOvercharger:'Pressure its shield reserve before the charge completes, or sever the emitter.',
  solarTurbolance:'Evade the tracked bolt or attack from outside its live firing arc.',
  siegeColumnEmitter:'Flank its forward arc or use cover during the long powered wind-up.',
  needleInterceptorLaser:'Keep heavy hulls at range and cut the exposed screen mounts.',
  orderBarrageRack:'Intercept the physical missile wave, use cover or exhaust its magazine.',
  ionBreachTorpedo:'Intercept the torpedo or shield the exposed reactor; disruption cannot stack to total shutdown.',
  stingDartCannon:'Armor absorbs the small darts; force the finite magazine dry.',
  ambushRocketPod:'Break the attack pass or intercept the separately paid rockets.',
  decoyScatterEmitter:'Destroy the real decoy or retain the warship lock; decoys grant no immunity.',
  breachSporePod:'Shields stop delivery; cut the anchor, repair the breach or scram to stop progress.',
  causticBloom:'Restore local shields, repair the contact or remove its finite residue.',
  tendonHarpoon:'Cut either physical support or obstruct the powered tether.',
  broodShrapnel:'Keep distance, use armor and shields, or exhaust its finite stores.',
  tractorConduit:'Cut the anchor or emitter, break its range or put real cover across the tether.',
  frequencyShearBeam:'Vary weapon classes, exhaust power or heat the emitter; adaptation has a finite cap.',
  naniteBreachPod:'Intercept the pod, restore shields, repair the damaged hull or scram.',
  latticeDroneLauncher:'Destroy the launcher and deny ammunition and wreck material.'
 });
 function shieldReserve(ship){const banks=Array.isArray(ship?.shieldBanks)?ship.shieldBanks:[],current=banks.reduce((n,b)=>n+(b.online?num(b.energy):0),0);return{current,max:num(ship?.shieldCap),banks};}
 function statuses(ship,status={},sim=0){
  const rows=[],add=(key,label,value,detail)=>rows.push({key,label,value,detail});
  const free=status?.freeworlds,spore=status?.sporehost,conclave=status?.conclave;
  const reactors=Array.isArray(free?.reactors)?free.reactors:[];
  if(reactors.length){const loss=Math.max(...reactors.map(r=>1-clamp(num(r.powerScale,1),0,1))),remaining=Math.max(0,Math.min(...reactors.map(r=>num(r.expires)))-sim);add('ion','REACTOR ION',reactors.length+' reactor'+(reactors.length===1?'':'s'),percent(loss)+' generation loss on contacted reactors · '+format(remaining)+'s remaining');}
  if(num(free?.decoys)>0)add('decoys','PHYSICAL DECOYS',format(free.decoys)+' active','Targetable and destructible; no ship immunity.');
  const colonies=Array.isArray(spore?.colonies)?spore.colonies:[],residues=Array.isArray(spore?.residues)?spore.residues:[],tendons=Array.isArray(spore?.tendons)?spore.tendons:[];
  if(colonies.length){const incoming=colonies.filter(r=>r.bodyId===ship.id),progress=Math.max(...colonies.map(r=>clamp(num(r.progress),0,1))),spent=colonies.reduce((n,r)=>n+num(r.spent),0),required=colonies.reduce((n,r)=>n+num(r.required),0),budget=colonies.reduce((n,r)=>n+num(r.budget),0),anchors=colonies.reduce((n,r)=>n+num(r.anchors),0);add('infection',incoming.length?'CONTESTED HULL':'INFECTION CONTACTS',colonies.length+' · '+percent(progress),format(anchors)+' anchors · '+format(spent)+'/'+format(required)+' material spent · '+format(budget)+' available. Shields, repair and scram counter progress.');}
  if(residues.length)add('corrosion','LOCAL CORROSION',residues.length+' contact'+(residues.length===1?'':'s'),format(residues.reduce((n,r)=>n+num(r.remaining),0))+' damage remaining in finite residue.');
  if(tendons.length)add('tendons','PHYSICAL TENDONS',tendons.length+' link'+(tendons.length===1?'':'s'),'Sever supports or break powered contact; '+format(tendons.reduce((n,r)=>n+num(r.budget),0))+' material remaining.');
  const memory=Array.isArray(conclave?.memory)?conclave.memory.filter(r=>r.expires===undefined||num(r.expires)>sim):[],heat=num(conclave?.adaptationHeat),boarding=Array.isArray(conclave?.boarding)?conclave.boarding:[];
  if(memory.length)add('adaptation','ADAPTIVE MEMORY',heat>=1.2?'OVERHEATED':memory.map(r=>String(r.category)+' '+percent(Math.min(.45,num(r.strength)))).join(' · '),'Heat '+format(heat)+' · mitigation needs live power and caps at 45%. Vary weapon classes or cut the emitter.');
  if(boarding.length)add('boarding',boarding.some(r=>r.targetId===ship.id)?'CONTESTED BOARDING':'BOARDING CONTACTS',boarding.length+' · '+percent(Math.max(...boarding.map(r=>num(r.progress)))),format(boarding.reduce((n,r)=>n+num(r.payload),0))+' finite payload remaining. Shields, repair and scram counter boarding.');
  if(num(conclave?.tractorLinks)>0)add('tractors','PHYSICAL TRACTORS',format(conclave.tractorLinks)+' active','Both supports, power, range and clear line of sight must survive.');
  if(num(conclave?.drones)>0){const total=num(conclave.drones),repair=Math.min(total,num(conclave.repairDrones));add('drones','RESOURCE-FED DRONES',format(total-repair)+' intercept · '+format(repair)+' repair','Real faction craft; ammunition, power and launch capacity are finite. Repairs spend recovered material.');}
  if(num(conclave?.material)>0)add('material','RECOVERED MATERIAL',format(conclave.material),'Only actual wreck material funds surviving-cell repairs.');
  return rows;
 }
 function inspect(ship,options={}){
  const C=options.components,F=options.fleets,state=ship?.componentState,bp=ship?.model?.blueprint;
  const result={version:VERSION,visible:false,heading:'SIGNATURE ARSENAL',rows:[],statusRows:[],doctrine:'',notes:'',summary:''};
  if(!ship?.alive||!state||!bp||!C?.weapons||!C?.catalog)return result;
  const statusRows=statuses(ship,options.status,num(options.sim)),hasExpansion=bp.parts.some(p=>C.weapons[p.kind]?.expansion===true);result.visible=hasExpansion||statusRows.length>0;if(!result.visible)return result;
  result.statusRows=statusRows;const identity=F?.moduleForFaction?.(ship.factionKey||bp.faction),reserve=shieldReserve(ship),ammo=Number.isFinite(options.ammo)?Math.max(0,options.ammo):null,energy=Number.isFinite(state.energy)?Math.max(0,state.energy):null;
  result.heading=hasExpansion?(identity?identity.faction.name.toUpperCase()+' ARSENAL':'MIXED SIGNATURE ARSENAL'):'ACTIVE HULL EFFECTS';
  result.doctrine=identity?.doctrine?.name||'PHYSICAL MOUNTED SYSTEMS';result.notes=identity?.doctrine?.detail||'Mounted systems require surviving support, live power and their fitted finite supply.';
  result.summary='ENERGY '+format(energy)+'/'+format(num(state.output?.battery)+40)+(ammo===null?' · AMMO —':' · AMMO '+format(ammo))+(reserve.max>0?' · SHIELDS '+format(reserve.current)+'/'+format(reserve.max):'');
  const groups=new Map(),out=state.output||{},enabled=options.enabled!==false;
  if(hasExpansion)for(let i=0;i<bp.parts.length;i++){
   const part=bp.parts[i],kit=C.weapons[part.kind],mount=state.mounts?.[i];if(!kit||!kit.expansion&&(!ship.componentCustom||!mount))continue;
   let row=groups.get(part.kind);if(!row){row={key:part.kind,name:C.catalog[part.kind]?.name||part.kind,total:0,online:0,ready:0,state:'OFFLINE',detail:'',active:false,states:new Map(),charging:0,chargeRemaining:Infinity,burstLeft:0,cooling:Infinity,energyCost:num(kit.energy),ammoCost:kit.energyOnly||part.kind==='laser'?0:num(kit.ammoCost??kit.pellets,1),shieldCost:kit.shieldFraction?reserve.max*kit.shieldFraction:0,counterplay:counters[part.kind]||C.catalog[part.kind]?.detail||''};groups.set(part.kind,row);}
   row.total++;const physical=!!mount&&num(state.health?.[i])>=.25&&num(out.core)>0&&num(out.bridge)>0&&num(out.power)>0,heatLimit=num(typeof options.heatLimit==='function'?options.heatLimit(kit,part.kind):options.heatLimit,MOUNT_HEAT_LIMIT);let mode='OFFLINE';
   if(physical){row.online++;
    if(!enabled)mode='DISABLED';else if(ship.transit||ship.warp>0)mode='TRANSIT';else if(ship.retreating&&!kit.activeDefense)mode='WITHDRAWING';
    else if(row.ammoCost>0&&(ammo===null||ammo<row.ammoCost))mode=ammo===null?'AMMO UNKNOWN':'NO AMMO';else if(energy===null||energy<row.energyCost)mode='LOW ENERGY';
    else if(kit.shieldFraction&&(reserve.max<=0||reserve.current<reserve.max*kit.shieldMinimum))mode='LOW SHIELDS';
    else if(kit.attackPassOnly&&ship.pilot?.phase!=='Coalition strike'&&ship.order?.kind!=='attack')mode='WAIT STRIKE';
    else if(num(mount.heat)>heatLimit)mode='HOT';else if(mount.charging){mode='CHARGING';row.charging++;row.chargeRemaining=Math.min(row.chargeRemaining,num(mount.charge));}
    else if(num(mount.burstLeft)>0){mode='BURST';row.burstLeft+=num(mount.burstLeft);}
    else if((kit.beam||part.kind==='laser')&&num(mount.beam?.left)>0&&(mount.beam.at===undefined||num(options.sim)-mount.beam.at<.25))mode='FIRING';
    else if(num(mount.cooldown)>0){mode='COOL';row.cooling=Math.min(row.cooling,num(mount.cooldown));}
    else{row.ready++;mode=mount.targetId?'READY / AIMING':'READY / ACQUIRING';}
   }
   row.states.set(mode,(row.states.get(mode)||0)+1);
  }
  for(const row of groups.values()){
   const modes=['FIRING','BURST','CHARGING','READY / AIMING','READY / ACQUIRING','LOW SHIELDS','WAIT STRIKE','NO AMMO','AMMO UNKNOWN','LOW ENERGY','COOL','HOT','WITHDRAWING','TRANSIT','DISABLED','OFFLINE'];row.state=modes.find(mode=>row.states.has(mode))||'OFFLINE';row.active=row.states.has('FIRING')||row.states.has('BURST')||row.states.has('CHARGING');
   const details=[row.state];if(row.charging)details.push(row.charging+' charging · '+format(row.chargeRemaining)+'s');if(row.burstLeft)details.push(format(row.burstLeft)+' pending');if(row.ready&&row.ready!==row.online)details.push(row.ready+' ready');if(Number.isFinite(row.cooling))details.push('cool '+format(row.cooling)+'s');details.push(format(row.energyCost)+' energy'+(row.ammoCost?' + '+format(row.ammoCost)+' ammo':'')+(row.shieldCost?' + '+format(row.shieldCost)+' shield':''));row.detail=details.join(' · ');delete row.states;if(!Number.isFinite(row.chargeRemaining))row.chargeRemaining=null;if(!Number.isFinite(row.cooling))row.cooling=null;result.rows.push(row);
  }
  if(reserve.banks.length&&reserve.max>0)result.statusRows.unshift({key:'shield-banks',label:'DIRECTIONAL SHIELDS',value:percent(reserve.current/reserve.max),detail:reserve.banks.map((b,i)=>(['FRONT','RIGHT','REAR','LEFT'][i]||'BANK '+(i+1))+' '+(b.online?percent(num(b.energy)/Math.max(1e-12,num(b.cap))):'OFFLINE')).join(' · ')});
  return result;
 }
 function renderRows(info){return(info?.rows||[]).map(row=>'<div class="escalation-row" data-active="'+String(row.active===true)+'" title="'+escape(row.counterplay)+'"><span>'+escape(row.name)+'</span><b>'+escape(row.online+'/'+row.total)+'</b><small>'+escape(row.detail)+'</small></div>').join('')+(info?.statusRows||[]).map(row=>'<div class="escalation-row"><span>'+escape(row.label)+'</span><b></b><small>'+escape(row.value)+' · '+escape(row.detail)+'</small></div>').join('');}
 return Object.freeze({VERSION,inspect,statuses,renderRows,escape});
});
