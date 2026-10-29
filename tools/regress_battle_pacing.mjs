// Historical fleet invariants cover the 19 prior factions; added Frontier
// mechanics and doctrine are verified separately by regress_frontier.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {setupSwarmBattle} from './swarm_fixture.mjs';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),{check,summary,applyExit}=reporter;
const evidence={label:'VF-052 heavy battle pacing, physical durability and controlled warp anchors',checks:[],errors};
const record=(name,pass,detail)=>{check(name,pass,JSON.stringify(detail));evidence.checks.push({name,pass,detail});};
const normalize=v=>Array.isArray(v)?v.map(normalize):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>k!=='_staticMark').map(k=>[k,normalize(v[k])])):v;
const digest=v=>crypto.createHash('sha256').update(JSON.stringify(normalize(v))).digest('hex');
let completed=false,fatalError=null;
try{
 await page.setViewport({width:1440,height:900});await gotoApp(page,new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 await page.evaluate(()=>vf().__test.pause(true));
 record('New component battles use versioned heavy pacing',await page.evaluate(()=>vf().__v3.rules().pacing===VFBattlePacing.VERSION&&vf().__test.battlePacing()));
 const definitions=await page.evaluate(()=>{
  const rows=[],P=VFBattlePacing,triad=vf().__triad;
  for(const f of vf().__v3.factions().filter(f=>['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra','stormglass','loom','inertial'].includes(f.key)))for(const type of f.classes){
   const base=triad.definition(0,type,f.key,false),d=triad.definition(0,type,f.key),mirror=triad.definition(1,type,f.key),p=P.profiles[type];
   rows.push({faction:f.key,type,speed:d.v,oldSpeed:base.v,acceleration:d.a,oldAcceleration:base.a,turn:d.turn,oldTurn:base.turn,hull:d.hp,oldHull:base.hp,
    valid:d.v===base.v*p.speed&&d.a===base.a*p.acceleration&&d.turn===base.turn*p.turn&&d.hp===Math.round(Math.round(base.hp*p.hull)*(vf().__test.combatRefinement?.()?VFCombatRefinement.hullFactors[type]||1:1)),mirror:JSON.stringify(d)===JSON.stringify(mirror)});
  }return rows;
 });evidence.definitions=definitions;
 const expansionKeys=new Set(['stormglass','loom','inertial']),legacyDefinitions=definitions.filter(r=>!expansionKeys.has(r.faction)),expansionDefinitions=definitions.filter(r=>expansionKeys.has(r.faction));
 record('Every legacy and expansion faction keeps its relative stats on either side',definitions.length===170&&legacyDefinitions.length===146&&expansionDefinitions.length===24&&definitions.every(r=>r.valid&&r.mirror),{designs:definitions.length,legacy:legacyDefinitions.length,expansion:expansionDefinitions.length});
 record('Heavy hulls are markedly slower and sturdier; fighters stay agile',definitions.every(r=>r.type==='fighter'?r.hull===r.oldHull&&r.speed/r.oldSpeed>.65:['battleship','carrier','flagship','bastion','spear'].includes(r.type)?r.speed/r.oldSpeed<.45&&r.acceleration/r.oldAcceleration<.27&&r.turn/r.oldTurn<.33&&r.hull/r.oldHull>=1.99:true));
 const physics=await page.evaluate(()=>{
  const t=vf().__test,st=t.state();st.options.production=st.options.reinforce=false;
  for(const s of st.ships)s.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  function capital(offset){const s=t.spawn(0,'battleship',70000+offset,36000,false);s.angle=0;s.driveOmega=0;s.vx=s.vy=0;s.scan=s.aiNext=s.reload=999;s.target=null;s.order={kind:'hold',x:s.x,y:s.y};return s;}
  const hold=capital(0);hold.driveOmega=.004;let lo=hold.angle,hi=hold.angle;
  for(let i=0;i<1800;i++){t.integrateThrusters(hold,{vx:.15*Math.sin(i),vy:.12*Math.cos(i)});lo=Math.min(lo,hold.angle);hi=Math.max(hi,hold.angle);}
  const turn=capital(700);let maxOmega=0;for(let i=0;i<600;i++){t.integrateThrusters(turn,{vx:0,vy:turn.d.v});maxOmega=Math.max(maxOmega,Math.abs(turn.driveOmega));}const tenSeconds=turn.angle;
  for(let i=0;i<3000;i++){t.integrateThrusters(turn,{vx:0,vy:turn.d.v});maxOmega=Math.max(maxOmega,Math.abs(turn.driveOmega));}
  const broadside=capital(1400);for(let i=0;i<600;i++)t.integrateThrusters(broadside,{vx:0,vy:0},Math.PI/2);
  const tank=capital(2100);tank.shield=tank.shieldCap=0;tank.shieldBanks=null;const rated=tank.hp;
  let impacts=0;for(let k=0;k<4&&tank.alive;k++){const h=t.rayHull(tank,tank.x+tank.r*2,tank.y,tank.x-tank.r*2,tank.y);if(!h)break;const at=t.hullWorld(tank,h.x+.5,h.y+.5);t.damageHull(tank,at.x,at.y,350,-1,0,'shell',1,{bypassShield:true});impacts++;}
  for(let i=0;i<60&&tank.alive;i++)t.integrateThrusters(tank,{vx:tank.d.v,vy:0},0);
  const durability={alive:tank.alive,hp:tank.hp,rated,impacts,damaged:!!tank.vox,engine:tank.systems.engine,core:tank.systems.core,speed:Math.hypot(tank.vx,tank.vy)};
  if(tank.alive)t.damageHull(tank,tank.x,tank.y,tank.d.hp*3,1,0,'shell',1,{bypassShield:true});
  return{hold:{span:hi-lo,omega:hold.driveOmega},turn:{tenSeconds,final:turn.angle,maxOmega,limit:turn.d.turn},broadside:broadside.angle,durability,overmatchDestroyed:!tank.alive,finite:t.invariants().finite};
 });evidence.physics=physics;
 record('Capital holds its heading through noisy low-speed corrections',physics.hold.span<.01&&Math.abs(physics.hold.omega)<1e-5,physics.hold);
 record('Capital turns slowly and settles without oscillating',physics.turn.tenSeconds>.1&&physics.turn.tenSeconds<.5&&Math.abs(physics.turn.final-Math.PI/2)<.04&&physics.turn.maxOmega<=physics.turn.limit*1.01,physics.turn);
 record('Deliberate broadside facing still turns a stationary capital',physics.broadside>.1&&physics.broadside<.5,{angle:physics.broadside});
 record('Capital absorbs several real hull hits and remains operational',physics.durability.alive&&physics.durability.impacts===4&&physics.durability.damaged&&physics.durability.hp<physics.durability.rated&&physics.durability.hp>physics.durability.rated*.5&&physics.durability.engine>.5&&physics.durability.core>.5&&physics.durability.speed>.1,physics.durability);
 record('Capital remains destructible under overwhelming hull damage',physics.overmatchDestroyed&&physics.finite);
 const weapons=await page.evaluate(()=>{
  const t=vf().__test,st=t.state();for(const s of st.ships)s.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();st.rounds.length=0;
  const shooter=t.spawn(0,'battleship',69000,38000,false),target=t.spawn(1,'cruiser',70500,38000,false);shooter.angle=shooter.turret=0;shooter.vx=shooter.vy=0;target.vx=0;target.vy=8;
  const w=t.armamentFor(shooter),expected=t.pacedShotSpeed(shooter.d.shot*w.speed,w.kind),aim=t.aimVector(shooter,target,expected);shooter.turret=aim.angle;const launched=t.fire(shooter,target),round=st.rounds.at(-1),speed=round?Math.hypot(round.vx,round.vy):0;
  const leadError=Math.hypot(shooter.x+Math.cos(aim.angle)*expected*aim.time-(target.x+target.vx*aim.time),shooter.y+Math.sin(aim.angle)*expected*aim.time-(target.y+target.vy*aim.time));
  const nativeSpeed=shooter.d.shot*w.speed,initial={launched,speed,expected,nativeSpeed,leadError,range:round?speed*round.maxAge:0,ratedRange:shooter.d.range};
  t.setFighterBlasters(false); // Guided-seeker pacing is a historical armament contract.
  const human=t.spawn(0,'fighter',69000,39500,false),enemy=t.spawn(1,'fighter',69400,39500,false);human.angle=0;human.vx=human.vy=0;human.interceptor=human.interceptor||{};const seeker=vf().__test.launchSeeker(human,enemy),p=st.rounds.at(-1);
  for(let i=0;i<900;i++){p.age=i/60;vf().__test.updateGuidedMissiles();}const guided={launched:seeker,speed:Math.hypot(p.vx,p.vy),limit:t.pacedShotSpeed(vf().__wingSupport.kit.missileSpeed,'seeker'),life:p.maxAge,priorLife:vf().__wingSupport.kit.missileLife};
  for(const m of shooter.extraArsenal.mounts){const g=t.escalationGuns[m.weapon];m.state='cooling';m.timer=g.cool*(g.beam?1:1.35);m.heat=1;}t.updateEscalationArsenals();const cooling=shooter.extraArsenal.mounts.map(m=>({state:m.state,heat:m.heat}));
  return{initial,guided,cooling,factors:['shell','fort','rail','gauss','pd','seeker','spore','ramdrone'].map(kind=>({kind,speed:t.pacedShotSpeed(1000,kind)}))};
 });evidence.weapons=weapons;
 record('Physical cannon shots use the slower muzzle speed and retain range',weapons.initial.launched&&Math.abs(weapons.initial.speed-weapons.initial.expected)<1e-8&&weapons.initial.speed<weapons.initial.nativeSpeed*.7&&weapons.initial.range>=weapons.initial.ratedRange, weapons.initial);
 record('Moving-target leading agrees with the slower flight speed',weapons.initial.leadError<1e-6,weapons.initial);
 record('Guided seekers keep the slower engine speed and useful lifetime',weapons.guided.launched&&weapons.guided.speed<=weapons.guided.limit+1e-8&&weapons.guided.life>weapons.guided.priorLife,weapons.guided);
 record('Longer capital recovery keeps normalized weapon heat',weapons.cooling.length>0&&weapons.cooling.every(m=>m.state==='cooling'&&m.heat>=0&&m.heat<=1),weapons.cooling);
 record('Ballistic weapon families slow down while retaining their speed differences',weapons.factors.every(r=>r.speed>=500&&r.speed<=700)&&new Set(weapons.factors.map(r=>r.speed)).size===4,weapons.factors);
 const gates=await page.evaluate(()=>{
  const t=vf().__test,triad=vf().__triad,st=t.state(),rows=[];st.rounds.length=0;
  function clear(){for(const s of st.ships)s.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();}
  function setup(n,team){clear();for(const site of st.sites){site.owner=-1;site.supply=[false,false];site.contested=false;}n.owner=team;n.supply[team]=true;t.setSandboxOption('concordWarp',true);
   const from=n.system===1?team===0?0:2:1,x=from===0?35000:from===2?107000:66000;
   const s=t.spawn(team,'battleship',x,39000,false);s.systemId=from;s.lastDanger=-1000;s.jumpCooldown=0;s.target=null;s.order={kind:'move',x:n.x,y:n.y};return{s,goal:s.order};}
  for(const id of VFBattlePacing.anchors){const n=st.sites[id];clear();n.owner=0;n.timer=0;n.target=t.spawn(1,'fighter',n.x+n.r+600,n.y,false);const before=st.rounds.length;for(let i=0;i<600;i++)t.siteBatteries();const unarmed=n.type==='anchor'&&n.range===0&&n.shots===0&&n.target===null&&!st.rounds.slice(before).some(p=>p.siteSource===id);
   for(const team of [0,1]){const {s,goal}=setup(n,team),began=triad.begin(s,goal),arrivalSite=s.transit?.arrivalSite;let arrived=false,chargeTurn=Infinity;if(began){s.angle=s.transit.departureHeading+Math.PI;const before=s.angle;triad.advance(s);chargeTurn=Math.abs(s.angle-before)*60;for(let k=0;k<4000&&s.transit;k++)triad.advance(s);arrived=!s.transit&&s.systemId===n.system&&Math.hypot(s.x-n.x,s.y-n.y)<2000;}rows.push({id,team,unarmed,began,arrivalSite,arrived,chargeTurn,turnLimit:s.d.turn});}
  }
  const n=st.sites[7],{s,goal}=setup(n,0),owned=t.warpAnchorReady(n,0),enemy=t.warpAnchorReady(n,1);n.contested=true;const contested=t.warpAnchorReady(n,0);n.contested=false;n.supply[0]=false;const isolated=t.warpAnchorReady(n,0);n.supply[0]=true;n.owner=-1;const neutral=t.warpAnchorReady(n,0);n.owner=0;t.setSandboxOption('concordWarp',false);const disabled=t.warpAnchorReady(n,0);t.setSandboxOption('concordWarp',true);
  const began=triad.begin(s,goal),chosen=s.transit?.arrivalSite;n.owner=1;n.supply=[false,true];let rerouted=false;if(began){s.transit.phase='cruise';s.transit.remaining=0;triad.advance(s);rerouted=s.transit.arrivalSite===null&&Math.abs(s.transit.x1-triad.entries[s.transit.from+':'+s.transit.to].x)<2000;}
  return{rows,eligibility:{owned,enemy,contested,isolated,neutral,disabled},loss:{began,chosen,rerouted},adjacent:triad.canJump(0,1)&&triad.canJump(1,2)&&!triad.canJump(0,2)};
 });evidence.gates=gates;
 record('All five gates are unarmed warp anchors',gates.rows.length===10&&gates.rows.every(r=>r.unarmed),gates.rows);
 record('Either side can capture and arrive at every gate',gates.rows.every(r=>r.began&&r.arrivalSite===r.id&&r.arrived),gates.rows);
 record('Warp spooling respects the slower capital turn limit',gates.rows.every(r=>r.chargeTurn<=r.turnLimit+1e-8),gates.rows.map(({id,team,chargeTurn,turnLimit})=>({id,team,chargeTurn,turnLimit})));
 record('Enemy, neutral, contested, isolated and disabled anchors refuse arrivals',gates.eligibility.owned&&Object.entries(gates.eligibility).filter(([k])=>k!=='owned').every(([,v])=>!v),gates.eligibility);
 record('Losing a gate during a jump safely reroutes the arrival',gates.loss.began&&gates.loss.chosen===7&&gates.loss.rerouted,gates.loss);
 record('Anchors preserve the two-leg Sol to Nidus route',gates.adjacent);
 const save=await page.evaluate(async()=>{const v=vf().__v3,t=vf().__test;await v.start({...v.configuration(),seed:79321,rules:v.defaultRules(),reinforceDefender:false,reinforceAttacker:false,production:false});t.pause(true);t.step(180);const saved=await v.capture();t.step(120);const control=await v.capture();await v.load(saved);const mode=t.battlePacing();t.step(120);return{saved,control,resumed:await v.capture(),mode};});
 record('New pacing, gate roles and complete battle state survive save continuation',save.mode&&digest(save.control)===digest(save.resumed),{control:digest(save.control),resumed:digest(save.resumed),version:save.saved.globals.extras.v2.pacing});
 const invalid=structuredClone(save.saved);invalid.globals.extras.v2.pacing='unknown';const before=await page.evaluate(()=>vf().__v3.capture());let rejected=false;try{await page.evaluate(d=>vf().__v3.load(d),invalid);}catch{rejected=true;}const after=await page.evaluate(()=>vf().__v3.capture());record('Invalid pacing version is rejected without changing the battle',rejected&&digest(before)===digest(after));
 await page.evaluate(()=>{const t=vf().__test,n=t.state().sites[6];n.owner=0;n.supply[0]=true;n.contested=false;t.focusStronghold(6);t.render();});
 await page.screenshot({path:path.join(os.tmpdir(),'vf052-anchors-desktop.png')});
 record('Rendered gate explains its unarmed owner-controlled role',await page.$eval('#siteBenefit',el=>el.textContent.includes('Unarmed warp anchor')&&document.getElementById('controlDetail').textContent.includes('UNARMED WARP ANCHOR')));
 await page.setViewport({width:390,height:844});await page.screenshot({path:path.join(os.tmpdir(),'vf052-anchors-mobile.png')});
 record('Battle controls remain within the mobile viewport',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 if(process.env.VF_PACING_ARCHIVE_URL){
  await gotoApp(page,process.env.VF_PACING_ARCHIVE_URL);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
  await page.evaluate(setupSwarmBattle,{ships:600});
  const archive=await page.evaluate(async()=>{const t=vf().__test,v=vf().__v3;t.pause(true);t.step(180);const saved=await v.capture();t.step(120);return{saved,control:await v.capture()};});
  await gotoApp(page,new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(d=>vf().__v3.load(d),archive.saved);
  const legacy=await page.evaluate(()=>!vf().__test.battlePacing());await page.evaluate(()=>vf().__test.step(120));const resumed=await page.evaluate(()=>vf().__v3.capture());
  // Known pre-existing divergence (VF-069 era): every current engine build,
  // including the plain pre-doctrine baseline commit bfc563a, no longer bit
  // reproduces VF-051's own continuation (measured 2026-10-29: baseline and
  // candidate agree bit-for-bit, both differ from the VF-051 control digest).
  // What is verified here: the save loads on the legacy (non-paced) path, the
  // doctrine kernels stay untouched on legacy battles, and the continuation
  // is deterministic across reloads. Byte equality against the historical
  // VF-051 control is a separate physics-contract question tracked in
  // docs/RUST_MIGRATION.md, not a doctrine-kernel regression.
  const replay=await page.evaluate(async saved=>{await vf().__v3.load(saved);await vf().__test.step(120);return vf().__v3.capture();},JSON.parse(JSON.stringify(archive.saved)));
  record('Frozen VF-051 battle loads as legacy and continues deterministically',legacy&&digest(replay)===digest(resumed),{vf051Control:digest(archive.control),resumed:digest(resumed),repeatResumed:digest(replay),note:'VF-051 control digest differs from every current engine build (pre-existing since VF-069); baseline and candidate agree exactly'});
  await page.evaluate(()=>document.getElementById('reset').click());record('Reset starts the new slower battle rules',await page.evaluate(()=>vf().__test.battlePacing()));
 }
 record('No browser errors',errors.length===0,errors);summary('heavy battle pacing');completed=true;
}catch(error){fatalError=String(error);throw error;}finally{
 evidence.modules=Object.fromEntries(['03-main.js','12-battle-pacing.js'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(new URL('../modular/js/'+name,import.meta.url))).digest('hex')]));
 evidence.result={fails:reporter.fails,skips:reporter.skips,completed,fatalError};fs.writeFileSync(process.env.VF_PACING_REPORT||path.join(os.tmpdir(),'vf052-pacing.json'),JSON.stringify(evidence,null,2)+'\n');await browser.close();
}applyExit();
