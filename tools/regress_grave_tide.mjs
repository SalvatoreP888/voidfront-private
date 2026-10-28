// Grave Tide necromancer faction: identity, authored hulls, catalog, selection.
// Mechanics suites extend this file in later tasks (puppets, flare, tether, bell, saves).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const classes=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship'];
const hullNames=['Grave Wisp','Caustic','Censer','Revenant','Sepulchre','Ossuary','Boneyard','Requiem Throne'];
const mountKinds=['requiemLash','graveflare','censerTether','soulthiefBell'];
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),{check,summary,applyExit}=reporter;
const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
const output=process.env.VF_GRAVE_TIDE_REPORT||path.join(os.tmpdir(),'grave-tide.json');
const evidence={label:'software CPU/Canvas; no hardware GPU qualification',url,args,checks:[],errors};
const record=(name,pass,detail)=>{check(name,pass,detail?JSON.stringify(detail).slice(0,400):'');evidence.checks.push({name,pass,detail});};
try{
 await page.setViewport({width:1280,height:800});await gotoApp(page,url);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));
 const identity=await page.evaluate(({classes,hullNames,mountKinds})=>{
  const M=globalThis.VFGraveTide,F=globalThis.VFSciFiFleets,v=vf();
  const factions=v.__v3.factions();
  const presets=classes.map(type=>{const bp=F.modules.gravetide.preset(type,{VERSION:VFComponents.VERSION,widths:VFComponents.widths,catalog:VFComponents.catalog,size:VFComponents.size,normalize:VFComponents.normalize,analyze:VFComponents.analyze});const a=VFComponents.analyze(bp);return{type,name:bp.name,valid:a.valid,components:a.components,generation:a.generation,power:a.power,errors:a.errors};});
  return{module:!!M&&M.faction.key==='gravetide'&&M.classes.join('|')===classes.join('|'),factionCount:factions.length,
   gravetide:factions.find(f=>f.key==='gravetide')||null,
   selectors:['humanFaction','enemyFaction'].map(id=>[...document.getElementById(id).options].some(o=>o.value==='gravetide')),
   registered:F.factionKeys.includes('gravetide')&&F.moduleForFaction('gravetide')===F.modules.gravetide,
   presets,names:presets.map(p=>p.name),
   mounts:mountKinds.map(kind=>({kind,cataloged:!!VFComponents.catalog[kind]&&/^#[0-9a-f]{6}$/i.test(VFComponents.catalog[kind].color),fleet:VFComponents.weapons[kind]?.fleet,expansion:VFComponents.weapons[kind]?.expansion===true})),
   scaleNormal:F.nativeScale({factionKey:'gravetide',type:'frigate',d:{damage:120}}),scalePuppet:F.nativeScale({factionKey:'gravetide',type:'frigate',gravetidePuppet:true,d:{damage:120}})};
 },{classes,hullNames,mountKinds});
 record('Grave Tide module exists with its eight classes',identity.module,identity.module);
 record('Registry lists gravetide and faction selection reaches 26 playable identities',identity.registered&&identity.factionCount===26&&!!identity.gravetide&&identity.gravetide.classes.length===8,{count:identity.factionCount,gravetide:identity.gravetide&&identity.gravetide.classes.length});
 record('Gravetide appears as a selectable faction on both fleet selectors',identity.selectors.every(Boolean),identity.selectors);
 record('All eight authored hulls are valid single-component designs at or under power',identity.presets.every(p=>p.valid&&p.components===1&&p.generation>=p.power),identity.presets);
 record('Hulls carry the authored names Grave Wisp through Requiem Throne',JSON.stringify(identity.names)===JSON.stringify(hullNames),identity.names);
 record('Four signature mounts are cataloged with colors and a gravetide fleet marker',identity.mounts.length===4&&identity.mounts.every(m=>m.cataloged&&m.fleet==='gravetide'&&m.expansion),identity.mounts);
 record('nativeScale keeps ordinary ships whole and marks ghosts at sixty percent',identity.scaleNormal===1&&identity.scalePuppet===0.6,identity);
 const combat=await page.evaluate(async()=>{
  const g=vf(),t=g.__test,v=g.__v3;
  await v.start({...v.configuration(),defender:'aegis',attacker:'gravetide',seed:260026,production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:v.defaultRules()});t.pause(true);
  const st=t.state();for(const s of st.ships)s.alive=false;for(const k of ['rounds','wrecks','chips','pending','rocks','statics'])st[k].length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  const actors=[];
  for(const [i,type]of VFSciFiFleets.classes.entries()){
   const source=t.spawn(1,type,71000,31000+i*2800,false),target=t.spawn(0,'battleship',71500,31000+i*2800,false);
   for(const s of [source,target]){s.systemId=1;s.px=s.x;s.py=s.y;s.angle=s.turret=0;s.vx=s.vy=s.omega=s.driveOmega=s.impactSpin=0;s.warp=0;s.homeStart=null;s.departAt=0;s.scan=s.reload=s.aiNext=s.launch=9999;s.order={kind:'hold',x:s.x,y:s.y};}
   target.target=null;target.arsenal=target.extraArsenal=target.interceptor=null;target.shield=target.shieldCap=target.shieldRegen=0;target.shieldBanks=null;source.target=target;for(const m of source.componentState.mounts)if(m)m.angle=0;
   actors.push({source,target,hp:target.hp});
  }
  t.refreshSpatialIndex();t.step(540);
  return{finite:t.invariants().finite,roster:t.rosterAudit().mismatches,weapons:actors.map(({source,target,hp})=>({type:source.type,faction:source.factionKey,shots:source.componentState.shots,damage:hp-target.hp}))};
 });
 record('Every grave tide hull fires its installed weapons in actual fixed-step combat',combat.finite&&!combat.roster.length&&combat.weapons.every(w=>w.faction==='gravetide'&&w.shots>0&&w.damage>0),combat.weapons);
 const rite=await page.evaluate(async()=>{
  const g=vf(),t=g.__test,v=g.__v3,host=g.__sciFi.host();
  await v.start({...v.configuration(),defender:'aegis',attacker:'gravetide',seed:260027,production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:v.defaultRules()});t.pause(true);
  const st=t.state();for(const s of st.ships)s.alive=false;for(const k of ['rounds','wrecks','chips','pending','rocks','statics'])st[k].length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  const rig=(type,x,y,team)=>{const s=t.spawn(team,type,x,y,false);s.systemId=1;s.px=s.x;s.py=s.y;s.vx=s.vy=s.omega=s.driveOmega=s.impactSpin=0;s.warp=0;s.scan=s.reload=s.aiNext=s.launch=9999;s.order={kind:'hold',x:s.x,y:s.y};return s;};
  const allCells=b=>{const h=b.model,indices=[];for(let i=0;i<h.mat.length;i++)if(h.mat[i])indices.push(i);return indices;};
  const cool=w=>{if(w&&w.catastrophe)for(const r of w.catastrophe.engines){r.charge=0;r.status='spent';}return w;};
  const canRaise=typeof host.spawnPuppet==='function';
  const caster=rig('frigate',68000,42000,1),prey=rig('cruiser',74000,38000,0),bystander=rig('destroyer',74000,42000,0),prey2=rig('battleship',74000,45000,0),prey3=rig('battleship',74000,48000,0);
  t.refreshSpatialIndex();
  const wreck=cool(t.makeFragment(prey,allCells(prey),prey.x,prey.y,1));
  prey.x+=900;prey.px=prey.x;prey.y-=400;prey.py=prey.y;
  const lashIndex=caster.model.blueprint.parts.findIndex(p=>p.kind==='requiemLash');
  const puppet=wreck&&canRaise?host.spawnPuppet(wreck,caster,lashIndex,{paid:true}):null;
  const plain=puppet?rig(puppet.type,64000,36000,1):null;
  const r1={canRaise,wreckFound:!!wreck&&wreck.isWreck===true&&wreck.type==='cruiser',hauled:puppet?.alive===true,pflags:!!puppet&&puppet.gravetidePuppet===true&&puppet.factionKey==='gravetide'&&puppet.team===caster.team&&puppet.sciFiSourceId===caster.id&&Math.abs(puppet.sciFiExpires-(st.sim+15))<1e-6,wreckGone:!!wreck&&wreck.alive===false,clsOrder:!!puppet&&['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship'].indexOf(puppet.type)<=4,
   motion:!!puppet&&!!wreck&&Math.abs(puppet.vx-wreck.vx)<1e-9&&Math.abs(puppet.vy-wreck.vy)<1e-9,
   drive:!!puppet&&!!plain&&Math.abs(puppet.d.v-plain.d.v*.85)<1e-9&&VFSciFiFleets.nativeScale(puppet)===.6,cls:puppet&&puppet.type};
  const wreck2=cool(t.makeFragment(prey2,allCells(prey2),prey2.x,prey2.y,1));prey2.x+=900;prey2.px=prey2.x;prey2.y-=400;prey2.py=prey2.y;
  const control=canRaise&&wreck2?host.spawnPuppet(wreck2,caster,lashIndex,{paid:true}):null;
  const wreck3=cool(t.makeFragment(prey3,allCells(prey3),prey3.x,prey3.y,1));prey3.x+=900;prey3.px=prey3.x;prey3.y-=400;prey3.py=prey3.y;
  let held=false,refused='nowreck';
  if(wreck3){wreck3.debrisHoldUntil=st.sim+99;refused=canRaise?host.spawnPuppet(wreck3,caster,lashIndex,{paid:true}):'unwired';held=refused===null&&wreck3.alive!==false;wreck3.debrisHoldUntil=0;}
  const refusedShip=canRaise?host.spawnPuppet(bystander,caster,lashIndex,{paid:true}):'unwired';
  const shipSafe=refusedShip===null&&bystander.alive===true&&!bystander.gravetidePuppet;
  return{r1,control:!!control&&control.alive===true&&control.sciFiSourceId===caster.id,held,refused,shipSafe};
 });
 record('A fresh wreck rises as a ghost puppet with true flags, a consumed corpse, inherited motion and slowed drive',rite.r1.canRaise&&rite.r1.wreckFound&&rite.r1.hauled&&rite.r1.pflags&&rite.r1.wreckGone&&rite.r1.clsOrder&&rite.r1.motion&&rite.r1.drive,rite.r1);
 record('A cooled battleship wreck of another class also rises (control)',rite.control,rite.control);
 record('A claimed wreck resists the rite and survives',rite.held,{held:rite.held,refused:rite.refused});
 record('Living hulls are not raisable and remain untouched',rite.shipSafe,rite.shipSafe);
 const lash=await page.evaluate(async()=>{
  const g=vf(),t=g.__test,v=g.__v3,host=g.__sciFi.host();
  const rig=(st,type,x,y,team)=>{const s=t.spawn(team,type,x,y,false);s.systemId=1;s.px=s.x;s.py=s.y;s.vx=s.vy=s.omega=s.driveOmega=s.impactSpin=0;s.warp=0;s.scan=s.reload=s.aiNext=s.launch=9999;s.angle=s.turret=0;for(const m of s.componentState.mounts)if(m)m.angle=0;s.order={kind:'hold',x:s.x,y:s.y};return s;};
  const allCells=b=>{const h=b.model,indices=[];for(let i=0;i<h.mat.length;i++)if(h.mat[i])indices.push(i);return indices;};
  const cool=w=>{if(w&&w.catastrophe)for(const r of w.catastrophe.engines){r.charge=0;r.status='spent';}return w;};
  const disarm=s=>{for(const m of s.componentState.mounts)if(m)m.cooldown=1e9;s.arsenal=null;s.extraArsenal=null;return s;};
  const scene=async seed=>{await v.start({...v.configuration(),defender:'aegis',attacker:'gravetide',seed,production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:v.defaultRules()});t.pause(true);const st=t.state();st.debrisCleanup.seconds=30;for(const s of st.ships)s.alive=false;for(const k of ['rounds','wrecks','chips','pending','rocks','statics'])st[k].length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();return st;};
  const gt=()=>g.__sciFi.state().gravetide;
  // (a) raise end to end
  let st=await scene(260031);
  const casterA=rig(st,'cruiser',70000,42000,1),prey=disarm(rig(st,'cruiser',71200,42000,0));
  t.refreshSpatialIndex();
  let wreck=cool(t.makeFragment(prey,allCells(prey),prey.x,prey.y,1));prey.x+=1400;prey.px=prey.x;prey.y-=500;prey.py=prey.y;
  let sawChannel=false,puppet=null;
  for(let i=0;i<600&&!sawChannel;i++){t.step(1);if(gt().channels.length)sawChannel=true;}
  for(let i=0;i<1100&&!puppet;i++){t.step(1);puppet=t.state().ships.find(s=>s.gravetidePuppet===true)||null;}
  let gs=gt();
  const raised={sawChannel,hauled:!!puppet&&puppet.alive===true,flags:!!puppet&&puppet.factionKey==='gravetide'&&puppet.sciFiSourceId===casterA.id&&puppet.team===1,row:!!puppet&&gs.puppets.length===1&&gs.puppets[0].bodyId===puppet.id,counter:gs.counters.raised===1,channelClean:gs.channels.length===0,wreckGone:wreck.alive===false};
  // (b) wreck lost mid-channel cancels cleanly
  st=await scene(260032);
  rig(st,'cruiser',70000,42000,1);const preyB=disarm(rig(st,'cruiser',71200,42000,0));
  t.refreshSpatialIndex();
  let wreckB=cool(t.makeFragment(preyB,allCells(preyB),preyB.x,preyB.y,1));preyB.x+=1400;preyB.px=preyB.x;preyB.y-=500;preyB.py=preyB.y;
  let ch=false;for(let i=0;i<600&&!ch;i++){t.step(1);ch=gt().channels.length>0;}
  if(ch){wreckB.alive=false;t.step(2);}
  gs=gt();
  const cancel={ch,gone:gs.channels.length===0,cancelled:gs.counters.cancelled===1,raised:gs.counters.raised===0};
  for(let i=0;i<320;i++)t.step(1);
  cancel.noLatePuppet=!t.state().ships.some(s=>s.gravetidePuppet===true)&&gt().counters.raised===0;
  // (c) one wreck accepts one channel; the second cast is blocked
  st=await scene(260033);
  rig(st,'cruiser',70000,41900,1);rig(st,'cruiser',70000,42400,1);const preyC=disarm(rig(st,'cruiser',71200,42000,0));
  t.refreshSpatialIndex();
  let wreckC=cool(t.makeFragment(preyC,allCells(preyC),preyC.x,preyC.y,1));preyC.x+=1400;preyC.px=preyC.x;preyC.y-=500;preyC.py=preyC.y;
  for(let i=0;i<1300&&!(gt().counters.raised>=1&&gt().counters.blocked>=1);i++)t.step(1);
  gs=gt();
  const contested={raised:gs.counters.raised===1,blocked:gs.counters.blocked>=1,puppets:gs.puppets.length<=1,rows:gs.puppets.length===1};
  // (d) caster killed mid-channel prunes; no late puppet
  st=await scene(260034);
  const casterD=rig(st,'cruiser',70000,42000,1);const preyD=disarm(rig(st,'cruiser',71200,42000,0));
  t.refreshSpatialIndex();
  let wreckD=cool(t.makeFragment(preyD,allCells(preyD),preyD.x,preyD.y,1));preyD.x+=1400;preyD.px=preyD.x;preyD.y-=500;preyD.py=preyD.y;
  let chD=false;for(let i=0;i<600&&!chD;i++){t.step(1);chD=gt().channels.length>0;}
  if(chD){casterD.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();t.step(2);}
  gs=gt();
  const death={chD,gone:gs.channels.length===0,cancelled:gs.counters.cancelled===1,raised:gs.counters.raised===0};
  for(let i=0;i<320;i++)t.step(1);
  death.noLatePuppet=!t.state().ships.some(s=>s.gravetidePuppet===true)&&gt().counters.raised===0;
  // (e) the risen puppet fights
  st=await scene(260035);
  rig(st,'cruiser',70000,42000,1);const preyE=disarm(rig(st,'cruiser',71200,42000,0));const foe=rig(st,'destroyer',72100,42000,0);
  t.refreshSpatialIndex();
  let wreckE=cool(t.makeFragment(preyE,allCells(preyE),preyE.x,preyE.y,1));preyE.x+=600;preyE.px=preyE.x;preyE.y+=1400;preyE.py=preyE.y;
  let shooter=null;for(let i=0;i<1100&&!shooter;i++){t.step(1);shooter=t.state().ships.find(s=>s.gravetidePuppet===true&&s.alive)||null;}
  let fired=false;
  if(shooter){shooter.order={kind:'attack',id:foe.id};shooter.target=foe;for(let i=0;i<1200;i++){t.step(1);if(shooter.componentState.shots>0){fired=true;break;}}}
  const fighting={ok:!!shooter&&fired,shots:shooter?shooter.componentState.shots:-1,foeAlive:foe.alive};
  return{raised,cancel,contested,death,fighting};
 });
  const linger=await page.evaluate(async()=>{
   const g=vf(),t=g.__test,v=g.__v3;
   const rig=(st,type,x,y,team)=>{const s=t.spawn(team,type,x,y,false);s.systemId=1;s.px=s.x;s.py=s.y;s.vx=s.vy=s.omega=s.driveOmega=s.impactSpin=0;s.warp=0;s.scan=s.reload=s.aiNext=s.launch=9999;s.angle=s.turret=0;for(const m of s.componentState.mounts)if(m)m.angle=0;s.order={kind:'hold',x:s.x,y:s.y};return s;};
   const allCells=b=>{const h=b.model,indices=[];for(let i=0;i<h.mat.length;i++)if(h.mat[i])indices.push(i);return indices;};
   const cool=w=>{if(w&&w.catastrophe)for(const r of w.catastrophe.engines){r.charge=0;r.status='spent';}return w;};
   const scene=async(faction,seed)=>{await v.start({...v.configuration(),defender:'aegis',attacker:faction,seed,production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:v.defaultRules()});t.pause(true);const st=t.state();st.debrisCleanup.seconds=3;for(const s of st.ships)s.alive=false;for(const k of ['rounds','wrecks','chips','pending','rocks','statics'])st[k].length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();return st;};
   // A living Grave Tide and a corpse far beyond lash range: no channel can open, so the
   // only thing keeping the wreck on the field is the tide itself. It must outlive the
   // configured 3 s fade (lash flight + 4 s rite), yet still depart after the 9 s floor.
   let st=await scene('gravetide',260051);
   rig(st,'cruiser',70000,42000,1);const preyL=rig(st,'frigate',73600,42000,0);
   t.refreshSpatialIndex();
   const wreckL=cool(t.makeFragment(preyL,allCells(preyL),preyL.x,preyL.y,1));preyL.x+=900;preyL.px=preyL.x;preyL.y+=900;preyL.py=preyL.y;
   t.step(330);const lingered=wreckL.alive===true;
   for(let i=0;i<900&&wreckL.alive;i++)t.step(10);
   const gone=wreckL.alive===false;
   // The same default battlefield without any tide present honours the exact 3 s setting.
   st=await scene('aegis',260052);
   const preyM=rig(st,'frigate',73600,42000,0);
   t.refreshSpatialIndex();
   const wreckM=cool(t.makeFragment(preyM,allCells(preyM),preyM.x,preyM.y,1));preyM.x+=900;preyM.px=preyM.x;preyM.y+=900;preyM.py=preyM.y;
   t.step(330);const tidelessCleaned=wreckM.alive===false;
   return{lingered,gone,tidelessCleaned};
  });
  const sig=await page.evaluate(async()=>{
   const g=vf(),t=g.__test,v=g.__v3;
   const rig=(st,type,x,y,team)=>{const s=t.spawn(team,type,x,y,false);s.systemId=1;s.px=s.x;s.py=s.y;s.vx=s.vy=s.omega=s.driveOmega=s.impactSpin=0;s.warp=0;s.scan=s.reload=s.aiNext=s.launch=9999;s.angle=s.turret=0;for(const m of s.componentState.mounts)if(m)m.angle=0;s.order={kind:'hold',x:s.x,y:s.y};return s;};
   const allCells=b=>{const h=b.model,indices=[];for(let i=0;i<h.mat.length;i++)if(h.mat[i])indices.push(i);return indices;};
   const cool=w=>{if(w&&w.catastrophe)for(const r of w.catastrophe.engines){r.charge=0;r.status='spent';}return w;};
   const disarm=s=>{for(const m of s.componentState.mounts)if(m)m.cooldown=1e9;s.arsenal=null;s.extraArsenal=null;return s;};
   const hullSum=s=>{const h=t.hullData(s);let n=0;for(let i=0;i<h.mat.length;i++)if(h.mat[i])n+=h.hp[i];return n;};
   const shieldSum=s=>s.shieldBanks?s.shieldBanks.reduce((n,b)=>n+b.energy,0):0;
   const gt=()=>g.__sciFi.state().gravetide;
   const scene=async seed=>{await v.start({...v.configuration(),defender:'aegis',attacker:'gravetide',seed,production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:v.defaultRules()});t.pause(true);const st=t.state();st.debrisCleanup.seconds=30;for(const s of st.ships)s.alive=false;for(const k of ['rounds','wrecks','chips','pending','rocks','statics'])st[k].length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();return st;};
   // (a) graveflare detonates a wreck near an enemy; allies and nothing else burn
   let st=await scene(260041);
   const bomber=rig(st,'bomber',70900,42000,1),foeA=disarm(rig(st,'destroyer',71350,42150,0)),allyA=disarm(rig(st,'frigate',71150,41860,1));
   const preyA=disarm(rig(st,'cruiser',71250,42300,0));
   t.refreshSpatialIndex();
   const wreckA=cool(t.makeFragment(preyA,allCells(preyA),preyA.x,preyA.y,1));
   preyA.alive=false;t.__save.syncRoster(t.state().ships);t.refreshSpatialIndex();
   let sawFlare=false,foeBase=0,allyBase=0;
   for(let i=0;i<900;i++){t.step(1);
    if(!sawFlare){const f=t.state().rounds.find(p=>p.sciFiPayload==='graveflare'&&p.sciFi&&p.sciFi.fleet==='gravetide'&&Math.hypot(p.x-wreckA.x,p.y-wreckA.y)<300);
     if(f){sawFlare=true;foeBase=hullSum(foeA);allyBase=hullSum(allyA);}}
    else if(wreckA.alive===false)break;
   }
   const flare={sawFlare,wreckGone:wreckA.alive===false,foeDrop:sawFlare?foeBase-hullSum(foeA):-1,allyDrop:sawFlare?allyBase-hullSum(allyA):-1};
   // (b) censer tether bleeds shields into hull repair
   st=await scene(260042);
   const casterB=rig(st,'cruiser',71000,42000,1),foeB=disarm(rig(st,'cruiser',71900,42000,0));
   t.refreshSpatialIndex();
   for(const q of [[0,-20],[-50,0],[50,0]])t.damageHull(casterB,casterB.x+q[0],casterB.y+q[1],60,0,-1,'internal',-1,{bypassShield:true,defer:true});t.flushDamage();t.refreshComponentShip(casterB,true);
   const hullB0=hullSum(casterB),shieldB0=shieldSum(foeB);let maxHull=hullB0,minShield=shieldB0;
   for(let i=0;i<600;i++){t.step(1);minShield=Math.min(minShield,shieldSum(foeB));maxHull=Math.max(maxHull,hullSum(casterB));}
   const drainedB=gt().counters.drained;const creditB=gt().tethers.length?gt().tethers[0].repairCredit:0;
   const tether={started:drainedB>0,shieldDrop:shieldB0-minShield,heal:maxHull-hullB0,within:drainedB>0&&maxHull-hullB0>0&&creditB>=0&&drainedB*0.6+1e-9>=creditB};
   foeB.shieldBanks.forEach(bk=>{bk.energy=0;bk.online=false;});
   const hullB1=hullSum(casterB),drainedB1=gt().counters.drained;
   for(let i=0;i<90;i++)t.step(1);
   tether.shieldDeadNoHull=gt().counters.drained<=drainedB1+1e-9&&hullSum(casterB)<=hullB1+1e-9&&foeB.alive===true;
   // (c) soulthief bell drinks a nearby death; distant death and bell rounds: none
   st=await scene(260043);
   const bell=rig(st,'battleship',71000,42000,1);bell.shieldBanks.forEach(bk=>{bk.energy=0;});
   const victim1=rig(st,'cruiser',71700,42000,0);
   t.refreshSpatialIndex();
   let bellRound=false;
   for(let i=0;i<300;i++){t.step(1);if(t.state().rounds.some(p=>p.sciFiPayload==='soulthiefBell'))bellRound=true;}
   t.damageHull(bell,bell.x-140,bell.y-60,100,0,1,'internal',-1,{bypassShield:true});
   const h0=hullSum(bell),s0=shieldSum(bell),heal0=gt().counters.healed;
   g.__living.destroyShip(victim1,1);t.step(2);
   const heal1=gt().counters.healed,h1=hullSum(bell),s1=shieldSum(bell);
   const victim2=rig(st,'cruiser',72200,42000,0);t.refreshSpatialIndex();t.step(2);
   g.__living.destroyShip(victim2,1);t.step(2);
   const bellR={heard:heal1>heal0&&h1>h0&&s1>s0,farIgnored:gt().counters.healed===heal1,noRound:!bellRound};
   // (d) a slain puppet bursts in a soulsurge, credits the killer, costs zero crew
   st=await scene(260044);
   rig(st,'cruiser',70000,42000,1);const preyD=disarm(rig(st,'cruiser',71200,42000,0)),foeD=disarm(rig(st,'destroyer',71400,42000,0));
   t.refreshSpatialIndex();
   const wreckD=cool(t.makeFragment(preyD,allCells(preyD),preyD.x,preyD.y,1));preyD.x+=1400;preyD.px=preyD.x;preyD.y-=600;preyD.py=preyD.y;
   let puppetD=null;for(let i=0;i<1100&&!puppetD;i++){t.step(1);puppetD=t.state().ships.find(s=>s.gravetidePuppet===true&&s.alive)||null;}
   const surge={found:!!puppetD};
   if(puppetD){
    const led=vf().__living.ledger(),lost0=led.teams[1].lost,ships0=led.teams[1].ships,ev0=led.events.length;
    const kills0=t.state().kills[0],foeH0=hullSum(foeD);
    g.__living.destroyShip(puppetD,0);t.step(2);
    const gs=gt();surge.counter=gs.counters.surge===1&&gs.puppets.length===0;
    surge.foeDrop=foeH0-hullSum(foeD);
    surge.ledgerClean=led.teams[1].lost===lost0&&led.teams[1].ships===ships0&&led.events.length===ev0;
    surge.killCredit=t.state().kills[0]>kills0;
    for(let i=0;i<120;i++)t.step(1);
    surge.audit=(t.rosterAudit().mismatches||[]).length===0;
   }
   // (e) a TTL-faded puppet never detonates
   st=await scene(260045);
   rig(st,'cruiser',70000,42000,1);const preyF=disarm(rig(st,'cruiser',71200,42000,0));
   t.refreshSpatialIndex();
   const wreckF=cool(t.makeFragment(preyF,allCells(preyF),preyF.x,preyF.y,1));preyF.x+=1400;preyF.px=preyF.x;preyF.y-=600;preyF.py=preyF.y;
   let puppetF=null;for(let i=0;i<1100&&!puppetF;i++){t.step(1);puppetF=t.state().ships.find(s=>s.gravetidePuppet===true&&s.alive)||null;}
   const fade={found:!!puppetF};
   for(let i=0;i<1400&&gt().counters.faded<1;i++)t.step(1);
   fade.faded=gt().counters.faded>=1&&gt().counters.surge===0&&!t.state().ships.some(s=>s.gravetidePuppet===true&&s.alive);
   return{flare,tether,bell:bellR,surge,fade};
  });
  const saves=await page.evaluate(async()=>{
   const g=vf(),t=g.__test,v=g.__v3;
   const norm=x=>Array.isArray(x)?x.map(norm):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>k!=='_staticMark').map(k=>[k,norm(x[k])])):x;
   const hash=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(norm(x)))))).map(n=>n.toString(16).padStart(2,'0')).join('');
   const rig=(st,type,x,y,team)=>{const s=t.spawn(team,type,x,y,false);s.systemId=1;s.px=s.x;s.py=s.y;s.vx=s.vy=s.omega=s.driveOmega=s.impactSpin=0;s.warp=0;s.scan=s.reload=s.aiNext=s.launch=9999;s.angle=s.turret=0;for(const m of s.componentState.mounts)if(m)m.angle=0;s.order={kind:'hold',x:s.x,y:s.y};return s;};
   const allCells=b=>{const h=b.model,indices=[];for(let i=0;i<h.mat.length;i++)if(h.mat[i])indices.push(i);return indices;};
   const cool=w=>{if(w){if(w.componentState)for(const m of w.componentState.mounts)if(m)m.cooldown=1e9;if(w.catastrophe)for(const r of w.catastrophe.engines){r.charge=0;r.status='spent';}}return w;};
   const disarm=s=>{for(const m of s.componentState.mounts)if(m)m.cooldown=1e9;s.arsenal=null;s.extraArsenal=null;return s;};
   const scene=async seed=>{await v.start({...v.configuration(),defender:'aegis',attacker:'gravetide',seed,production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:v.defaultRules()});t.pause(true);const st=t.state();st.debrisCleanup.seconds=30;for(const s of st.ships)s.alive=false;for(const k of ['rounds','wrecks','chips','pending','rocks','statics'])st[k].length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();return st;};
   const gt=()=>g.__sciFi.state().gravetide;
   // (a) capture/restore with live puppet + channel + tether and a bell in the world
   const st=await scene(260051);
   const casterH=rig(st,'cruiser',70400,42000,1),casterT=rig(st,'cruiser',71000,42600,1),casterG=rig(st,'cruiser',71000,40800,1),bell=rig(st,'battleship',70000,43800,1);
   const foeG=disarm(rig(st,'cruiser',71850,42400,0)),preyH=disarm(rig(st,'cruiser',71300,42000,0)),preyG=disarm(rig(st,'frigate',71800,40800,1));
   t.refreshSpatialIndex();
   const wreckH=cool(t.makeFragment(preyH,allCells(preyH),preyH.x,preyH.y,1));preyH.x+=1400;preyH.px=preyH.x;preyH.y-=600;preyH.py=preyH.y;
   const wreckG=cool(t.makeFragment(preyG,allCells(preyG),preyG.x,preyG.y,1));preyG.x+=600;preyG.px=preyG.x;preyG.y+=1400;preyG.py=preyG.y;
   wreckH.vx=wreckH.vy=0;wreckG.vx=wreckG.vy=0;
   let rows=false;for(let i=0;i<1800&&!rows;i++){t.step(1);const s=gt();rows=s.puppets.length>0&&s.channels.length>0&&s.tethers.length>0;}
   for(const s of t.state().ships)if(s.gravetidePuppet===true&&s.alive)for(const m of s.componentState.mounts)if(m)m.cooldown=1e9;
   const live=()=>{const s=gt();return{puppets:s.puppets.length,channels:s.channels.length,tethers:s.tethers.length,flares:s.flares.length};};
   const save=await v.capture();const liveRows=live();
   t.step(120);const control=await hash(await v.capture());
   const expires=save.ships.find(s=>s.gravetidePuppet===true)?.sciFiExpires;
   await scene(260051);await v.load(save);t.step(120);const replay=await hash(await v.capture());
   const expiresAfter=(await v.capture()).ships.find(s=>s.gravetidePuppet===true)?.sciFiExpires;
   // (b) legacy document without the gravetide key loads with the empty-state default
   let quiet=null;for(let i=0;i<3600&&!quiet;i++){t.step(1);const s=gt();if(!s.puppets.length&&!s.channels.length&&!s.tethers.length&&!s.flares.length&&!t.state().ships.some(x=>x.gravetidePuppet===true&&x.alive))quiet=await v.capture();}
   const legacy={loadOk:false,defaultEmpty:false,replays:false};
   if(quiet){
    const bad=JSON.parse(JSON.stringify(quiet));delete bad.globals.extras.sciFiState.gravetide;
    try{
     await v.load(bad);legacy.loadOk=true;
     const s=gt();legacy.defaultEmpty=s.counters.raised===0&&s.serial===0&&s.puppets.length===0;
     await scene(260051);await v.load(bad);t.step(60);legacy.replays=t.state().ships.length>0&&t.invariants().finite;
    }catch(e){legacy.error=String(e&&e.message).slice(0,160);}
   }
   // (c) tamper matrix on the live document: every mutation rejects and the pre-load digest survives
   const before=await hash(await v.capture());const rejects=[];
   const mutators=[
    doc=>{const s=doc.ships.find(x=>x.gravetidePuppet===true);delete s.gravetidePuppet;},
    doc=>{doc.globals.extras.sciFiState.gravetide.puppets.length=0;},
    doc=>{doc.globals.extras.sciFiState.gravetide.channels[0].bodyKind='ship';},
    doc=>{const s=doc.globals.extras.sciFiState.gravetide;s.channels.push({...s.tethers[0]});},
    doc=>{doc.globals.extras.sciFiState.gravetide.counters.raised=-1;}
   ];
   for(const f of mutators){const bad=JSON.parse(JSON.stringify(save));try{f(bad);}catch{rejects.push(true);continue;}let rejected=false;try{await v.load(bad);}catch{rejected=true;}rejects.push(rejected&&before===await hash(await v.capture()));}
   return{rows,liveRows,roundTrip:{ok:!!rows&&control===replay&&expires!==undefined&&expires===expiresAfter,expires,preserved:expires===expiresAfter,control:control.slice(0,12),replay:replay.slice(0,12)},legacy,rejects};
  });
 record('A requiem lash channels a real wreck and raises its puppet with clean rows and counters',lash.raised.sawChannel&&lash.raised.hauled&&lash.raised.flags&&lash.raised.row&&lash.raised.counter&&lash.raised.channelClean&&lash.raised.wreckGone,lash.raised);
 record('A wreck removed mid-channel cancels the rite cleanly and raises nothing later',lash.cancel.ch&&lash.cancel.gone&&lash.cancel.cancelled&&lash.cancel.raised&&lash.cancel.noLatePuppet,lash.cancel);
 record('One wreck accepts exactly one channel; a rival cast is blocked',lash.contested.raised&&lash.contested.blocked&&lash.contested.puppets&&lash.contested.rows,lash.contested);
 record('A caster killed mid-channel leaves no dangling channel and no late puppet',lash.death.chD&&lash.death.gone&&lash.death.cancelled&&lash.death.raised&&lash.death.noLatePuppet,lash.death);
 record('The risen puppet fights with its own weapons',lash.fighting.ok,lash.fighting);
 record('Where the Grave Tide fights the dead linger: wrecks outlive the default fade near the tide, still depart after the rite window, and tideless battles keep their exact setting',linger.lingered&&linger.gone&&linger.tidelessCleaned,linger);
 record('A graveflare detonates a wreck: nearby enemies burn, allies and the blast point stay honest',sig.flare.sawFlare&&sig.flare.wreckGone&&sig.flare.foeDrop>=60&&sig.flare.allyDrop===0,sig.flare);
 record('A censer tether bleeds shields into hull repair, and stops when the shields die',sig.tether.started&&sig.tether.shieldDrop>=50&&sig.tether.heal>0&&sig.tether.within&&sig.tether.shieldDeadNoHull,sig.tether);
 record('A soulthief bell drinks a nearby death for hull and shields; distant deaths and bell rounds: none',sig.bell.heard&&sig.bell.farIgnored&&sig.bell.noRound,sig.bell);
 record('A slain puppet bursts in a soulsurge, credits the killer, and costs zero crew',sig.surge.found&&sig.surge.counter&&sig.surge.foeDrop>0&&sig.surge.ledgerClean&&sig.surge.killCredit&&sig.surge.audit,sig.surge);
 record('A TTL-faded puppet fades quietly without a soulsurge',sig.fade.found&&sig.fade.faded,sig.fade);
record('A live grave tide battle captures and restores bit-identical with puppet, channel and tether rows',saves.rows&&saves.roundTrip.ok&&saves.roundTrip.preserved,{rows:saves.liveRows,...saves.roundTrip});
record('A legacy save without the gravetide key loads with the empty-state default and replays',saves.legacy.loadOk&&saves.legacy.defaultEmpty&&saves.legacy.replays,saves.legacy);
record('Tampered grave tide rows are rejected and leave the archive untouched',saves.rejects.length===5&&saves.rejects.every(Boolean),saves.rejects);
 const present=await page.evaluate(async()=>{
  const g=vf(),t=g.__test,v=g.__v3;
  const norm=x=>Array.isArray(x)?x.map(norm):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>k!=='_staticMark').map(k=>[k,norm(x[k])])):x;
  const hash=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(norm(x)))))).map(n=>n.toString(16).padStart(2,'0')).join('');
  const rig=(st,type,x,y,team)=>{const s=t.spawn(team,type,x,y,false);s.systemId=1;s.px=s.x;s.py=s.y;s.vx=s.vy=s.omega=s.driveOmega=s.impactSpin=0;s.warp=0;s.scan=s.reload=s.aiNext=s.launch=9999;s.angle=s.turret=0;for(const m of s.componentState.mounts)if(m)m.angle=0;s.order={kind:'hold',x:s.x,y:s.y};return s;};
  const allCells=b=>{const h=b.model,indices=[];for(let i=0;i<h.mat.length;i++)if(h.mat[i])indices.push(i);return indices;};
  const cool=w=>{if(w&&w.catastrophe)for(const r of w.catastrophe.engines){r.charge=0;r.status='spent';}return w;};
  const disarm=s=>{for(const m of s.componentState.mounts)if(m)m.cooldown=1e9;s.arsenal=null;s.extraArsenal=null;return s;};
  const scene=async seed=>{await v.start({...v.configuration(),defender:'aegis',attacker:'gravetide',seed,production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:v.defaultRules()});t.pause(true);const st=t.state();st.debrisCleanup.seconds=30;for(const s of st.ships)s.alive=false;for(const k of ['rounds','wrecks','chips','pending','rocks','statics'])st[k].length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();return st;};
  const gt=()=>g.__sciFi.state().gravetide;
  const simDigest=async()=>{const st=t.state();return hash({ships:st.ships.map(s=>[s.id,s.type,s.x,s.y,s.vx,s.vy,s.angle,s.hp,s.componentState?.shots??0]),rounds:st.rounds.length,gravetide:gt()});};
  // (a) presentation module: gravetide colors, kind routing, state strokes
  const P=globalThis.VFSciFiPresentation;
  const palette=P.colors.gravetide==='#5fe6a6'&&P.colors.gravetide===VFGraveTide.colors[4];
  const recorder=()=>{const target={globalAlpha:1,strokeStyle:'#000000',fillStyle:'#000000',lineWidth:1,globalCompositeOperation:'source-over'},calls=[];const ctx=new Proxy(target,{get:(o,k)=>k in o?o[k]:(...a)=>calls.push({op:k,alpha:o.globalAlpha,style:o.strokeStyle}),set:(o,k,val)=>{o[k]=val;return true;}});return{g:ctx,calls};};
  const kinds=['requiemLash','graveflare','censerTether','soulthiefBell','soulsurge','requiemLash-raise'];
  const states={gravetide:{channels:[{x0:-120,y0:0,x1:110,y1:40,progress:.5}],tethers:[{x0:-90,y0:10,x1:95,y1:-25}],flares:[{x:12,y:6}],puppets:[{x:0,y:0,r:60}]}};
  const bright=recorder(),dimmed=recorder(),art=P.create({enabled:true,time:()=>0}),calmArt=P.create({enabled:true,reducedFlash:true,time:()=>0});
  const routed=kinds.map(kind=>art.note({kind,x:0,y:0,time:0,radius:6,phase:'hit'}));
  const shot=recorder();for(const kind of kinds){shot.calls.length=0;art.draw(shot.g,{time:.05,scale:1,states:{}});}
  const drawnShot=routed.every(Boolean)&&shot.calls.some(c=>c.style==='#5fe6a6'&&c.op==='stroke');
  const painted=recorder();art.draw(painted.g,{time:.1,scale:1,states});
  const green=painted.calls.filter(c=>c.style==='#5fe6a6');
  const drawn=green.length>0&&painted.calls.filter(c=>c.op==='lineTo').length>=4&&green.some(c=>c.op==='stroke');
  for(const kind of kinds)calmArt.note({kind,x:0,y:0,time:0,radius:6,phase:'hit'});
  calmArt.draw(dimmed.g,{time:.1,scale:1,states});
  const peak=calls=>Math.max(...calls.filter(c=>c.op==='stroke').map(c=>c.alpha));
  const quieter=peak(dimmed.calls)<peak(painted.calls)&&peak(dimmed.calls)>0;
  const unit={palette,routed:routed.every(Boolean),drawnShot,drawn,quieter};
  // (b) render-only guarantee: the same battle captures identically with presentation on and off
  const runDigest=async(effects,seed)=>{await scene(seed);t.setEffectsPresentation(effects);for(let i=0;i<900;i+=45){t.step(45);t.render();}const digest=await simDigest();t.setEffectsPresentation(true);return digest;};
  const parity={on:await runDigest(true,260061),off:await runDigest(false,260061)};
  parity.equal=parity.on===parity.off;
  // (c) a full 30 s canvas battle with live drawing ends finite and clean
  const st=await scene(260062);Object.assign(st.options,{director:false,shakes:false,speed:2});
  rig(st,'cruiser',70400,42000,1);const preyC=disarm(rig(st,'cruiser',71300,42000,0));t.refreshSpatialIndex();
  const wreckC=cool(t.makeFragment(preyC,allCells(preyC),preyC.x,preyC.y,1));preyC.x+=1400;preyC.px=preyC.x;preyC.y-=500;preyC.py=preyC.y;
  let sawChannel=false;
  for(let i=0;i<1800;i+=60){t.step(60);t.render();if(!sawChannel&&gt().channels.length)sawChannel=true;}
  const fight={finite:t.invariants().finite,roster:(t.rosterAudit().mismatches||[]).length,raised:gt().counters.raised,faded:gt().counters.faded};
  // (d) reduced-flash toggled mid-channel renders cleanly and never touches sim state
  let channelArt={saw:false};
  if(sawChannel){
   let stable=true;let probe=await simDigest();t.render();stable=probe===await simDigest();
   g.__catastrophe.configure({reducedFlash:true});
   for(let i=0;i<120;i++){t.step(1);if(i%30===0){probe=await simDigest();t.render();if(probe!==await simDigest())stable=false;}}
   g.__catastrophe.configure({reducedFlash:false});probe=await simDigest();t.render();if(probe!==await simDigest())stable=false;
   channelArt={saw:true,untouched:stable};
  }
  return{unit,parity,fight,channelArt};
 });
 record('The presentation module routes every grave tide kind in soulfire green and dims under reduced flash',present.unit.palette&&present.unit.routed&&present.unit.drawnShot&&present.unit.drawn&&present.unit.quieter,present.unit);
 record('Captures are identical with presentation enabled and disabled across the same battle',present.parity.equal,{on:present.parity.on.slice(0,12),off:present.parity.off.slice(0,12)});
 record('Thirty seconds of canvas-drawn grave tide battle stay finite with a clean roster',present.fight.finite&&!present.fight.roster,present.fight);
 record('Reduced flash toggled over a live channel renders cleanly and never touches the sim',present.channelArt.saw&&present.channelArt.untouched,present.channelArt);
 const studio=await page.evaluate(()=>{
  const ui=vf().__studioUI;
  const keys=ui.showcases();
  const cfg=ui.prepareShowcase('graveyard');
  return{has:keys.includes('graveyard'),option:[...document.getElementById('studioShowcase').options].some(o=>o.value==='graveyard'),hint:document.getElementById('studioShowcaseHint').textContent,defender:cfg.defender,attacker:cfg.attacker,rows:cfg.scene.teams.map(rows=>rows.reduce((n,r)=>n+r.count,0))};
 });
 record('The fleet studio offers the Graveyard Rite showcase pairing Grave Tide with the Conclave',studio.has&&studio.option&&studio.defender==='gravetide'&&studio.attacker==='conclave'&&studio.rows.every(n=>n>0)&&/Grave Tide/.test(studio.hint),studio);
 record('Zero browser/console errors',errors.length===0,errors);
 summary('Grave Tide faction');
}finally{evidence.result={fails:reporter.fails,skips:reporter.skips};fs.writeFileSync(output,JSON.stringify(evidence,null,2)+'\n');await browser.close();}
applyExit();
