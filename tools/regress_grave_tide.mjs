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
  const disarm=s=>{for(const m of s.componentState.mounts)if(m)m.cooldown=1e9;return s;};
  const scene=async seed=>{await v.start({...v.configuration(),defender:'aegis',attacker:'gravetide',seed,production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:v.defaultRules()});t.pause(true);const st=t.state();st.debrisCleanup.seconds=30;for(const s of st.ships)s.alive=false;for(const k of ['rounds','wrecks','chips','pending','rocks','statics'])st[k].length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();return st;};
  const gt=()=>g.__sciFi.state().gravetide;
  // (a) raise end to end
  let st=await scene(260031);
  const casterA=rig(st,'frigate',70000,42000,1),prey=disarm(rig(st,'cruiser',71200,42000,0));
  t.refreshSpatialIndex();
  let wreck=cool(t.makeFragment(prey,allCells(prey),prey.x,prey.y,1));prey.x+=1400;prey.px=prey.x;prey.y-=500;prey.py=prey.y;
  let sawChannel=false,puppet=null;
  for(let i=0;i<600&&!sawChannel;i++){t.step(1);if(gt().channels.length)sawChannel=true;}
  for(let i=0;i<1100&&!puppet;i++){t.step(1);puppet=t.state().ships.find(s=>s.gravetidePuppet===true)||null;}
  let gs=gt();
  const raised={sawChannel,hauled:!!puppet&&puppet.alive===true,flags:!!puppet&&puppet.factionKey==='gravetide'&&puppet.sciFiSourceId===casterA.id&&puppet.team===1,row:!!puppet&&gs.puppets.length===1&&gs.puppets[0].bodyId===puppet.id,counter:gs.counters.raised===1,channelClean:gs.channels.length===0,wreckGone:wreck.alive===false};
  // (b) wreck lost mid-channel cancels cleanly
  st=await scene(260032);
  rig(st,'frigate',70000,42000,1);const preyB=disarm(rig(st,'cruiser',71200,42000,0));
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
  rig(st,'frigate',70000,41900,1);rig(st,'frigate',70000,42400,1);const preyC=disarm(rig(st,'cruiser',71200,42000,0));
  t.refreshSpatialIndex();
  let wreckC=cool(t.makeFragment(preyC,allCells(preyC),preyC.x,preyC.y,1));preyC.x+=1400;preyC.px=preyC.x;preyC.y-=500;preyC.py=preyC.y;
  for(let i=0;i<1300&&!(gt().counters.raised>=1&&gt().counters.blocked>=1);i++)t.step(1);
  gs=gt();
  const contested={raised:gs.counters.raised===1,blocked:gs.counters.blocked>=1,puppets:gs.puppets.length<=1,rows:gs.puppets.length===1};
  // (d) caster killed mid-channel prunes; no late puppet
  st=await scene(260034);
  const casterD=rig(st,'frigate',70000,42000,1);const preyD=disarm(rig(st,'cruiser',71200,42000,0));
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
  rig(st,'frigate',70000,42000,1);const preyE=disarm(rig(st,'cruiser',71200,42000,0));const foe=rig(st,'destroyer',72100,42000,0);
  t.refreshSpatialIndex();
  let wreckE=cool(t.makeFragment(preyE,allCells(preyE),preyE.x,preyE.y,1));preyE.x+=600;preyE.px=preyE.x;preyE.y+=1400;preyE.py=preyE.y;
  let shooter=null;for(let i=0;i<1100&&!shooter;i++){t.step(1);shooter=t.state().ships.find(s=>s.gravetidePuppet===true&&s.alive)||null;}
  let fired=false;
  if(shooter){shooter.order={kind:'attack',id:foe.id};shooter.target=foe;for(let i=0;i<1200;i++){t.step(1);if(shooter.componentState.shots>0){fired=true;break;}}}
  const fighting={ok:!!shooter&&fired,shots:shooter?shooter.componentState.shots:-1,foeAlive:foe.alive};
  return{raised,cancel,contested,death,fighting};
 });
 record('A requiem lash channels a real wreck and raises its puppet with clean rows and counters',lash.raised.sawChannel&&lash.raised.hauled&&lash.raised.flags&&lash.raised.row&&lash.raised.counter&&lash.raised.channelClean&&lash.raised.wreckGone,lash.raised);
 record('A wreck removed mid-channel cancels the rite cleanly and raises nothing later',lash.cancel.ch&&lash.cancel.gone&&lash.cancel.cancelled&&lash.cancel.raised&&lash.cancel.noLatePuppet,lash.cancel);
 record('One wreck accepts exactly one channel; a rival cast is blocked',lash.contested.raised&&lash.contested.blocked&&lash.contested.puppets&&lash.contested.rows,lash.contested);
 record('A caster killed mid-channel leaves no dangling channel and no late puppet',lash.death.chD&&lash.death.gone&&lash.death.cancelled&&lash.death.raised&&lash.death.noLatePuppet,lash.death);
 record('The risen puppet fights with its own weapons',lash.fighting.ok,lash.fighting);
 record('Zero browser/console errors',errors.length===0,errors);
 summary('Grave Tide faction');
}finally{evidence.result={fails:reporter.fails,skips:reporter.skips};fs.writeFileSync(output,JSON.stringify(evidence,null,2)+'\n');await browser.close();}
applyExit();
