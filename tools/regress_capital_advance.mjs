// VF067: real capital approach/physical combat and exact portable continuation.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const repo=path.resolve(process.env.VF_REPO_ROOT||process.cwd());
const {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter,readBackendStatus}=await import(pathToFileURL(path.join(repo,'tools/harness.mjs')));
const require=createRequire(import.meta.url),codec=require(path.join(repo,'modular/js/05-save-codec.js')),worker=vm.runInNewContext(codec.workerSource());
const norm=v=>Array.isArray(v)?v.map(norm):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>k!=='_staticMark').map(k=>[k,norm(v[k])])):v;
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(norm(v))).digest('hex');
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),r=createReporter();
const evidence={label:'VF067 capital real fixed-tick CPU/Canvas regression; software only, no hardware FPS claim',checks:[],errors,args};
const check=(name,ok,detail)=>{r.check(name,ok,JSON.stringify(detail));evidence.checks.push({name,ok:!!ok,detail});};
const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
const ready=async()=>{await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));};
let completed=false,fatalError=null;
try{
 await page.setViewport({width:1280,height:800});await gotoApp(page,url);await ready();
 check('Fresh battles enable the explicit capital-line-v1 rule',await page.evaluate(()=>vf().__v3.configuration().rules.capitalAdvance==='capital-line-v1'));
 evidence.combat=[];
 for(const type of ['cruiser','battleship']){
  const result=await page.evaluate(async type=>{
   const v=vf().__v3,t=vf().__test;await v.start({...v.configuration(),map:undefined,scene:undefined,defender:'aegis',attacker:'aegis',seed:67039,production:false,reinforceDefender:false,reinforceAttacker:false,rules:v.defaultRules()});t.pause(true);
   const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.pending.length=0;st.options.production=st.options.reinforce=st.options.reinforceDefender=st.options.reinforceAttacker=st.options.director=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
   const a=t.spawn(0,type,70000,41000,false),b=t.spawn(1,type,72000,41240,false);if(!a||!b)throw Error('Capital fixture deployment failed');
   const effectiveRange=Math.max(a.d.range,b.d.range)+a.r+b.r,gap=effectiveRange+120;b.x=b.px=a.x+gap;const duration=Math.max(60,Math.ceil(Math.PI/Math.min(a.d.turn,b.d.turn)+40));
   for(const s of [a,b]){s.systemId=1;s.objective=s.team?8:7;s.homeStart=null;s.departAt=0;s.order=s.target=null;s.scan=s.aiNext=s.reload=0;s.launch=99999;s.angle=s.turret=s.team?0:Math.PI;s.driveOmega=s.impactSpin=0;s.vx=s.vy=s.pvx=s.pvy=0;}t.__save.syncShips(st.ships);t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
   const initial=[a,b].map(s=>({id:s.id,x:s.x,y:s.y,angle:s.angle,hp:s.hp,range:s.d.range,speed:s.d.v,turn:s.d.turn,acceleration:s.d.a,ammo:s.catastrophe?.magazines.reduce((n,m)=>n+m.reserve,0)}));
   const trace=[];let maxSpeedRatio=0,maxTurnRatio=0,firstSecondMovement=0,firstSecondTurn=0,minRangeRatio=Infinity;const fireSeconds=[new Set(),new Set()],roundIds=new WeakMap(),physicalRounds=[new Set(),new Set()];let roundSerial=0,lastShots=[-1000,-1000];
   for(let second=1;second<=duration;second++){
    for(let k=0;k<10;k++){t.step(6);for(const p of st.rounds){const source=[a,b].find(s=>s.id===p.source);if(source&&p.damage>0&&p.mass>0){if(!roundIds.has(p))roundIds.set(p,++roundSerial);physicalRounds[source.team].add(roundIds.get(p)+':'+(p._gen||0));}}for(const s of [a,b])if(s.alive){maxSpeedRatio=Math.max(maxSpeedRatio,Math.hypot(s.vx,s.vy)/s.d.v);maxTurnRatio=Math.max(maxTurnRatio,Math.abs(s.driveOmega||0)/s.d.turn);}}
    const distance=Math.hypot(a.x-b.x,a.y-b.y);minRangeRatio=Math.min(minRangeRatio,distance/Math.max(a.d.range,b.d.range));
    if(second===1){firstSecondMovement=Math.max(...[a,b].map((s,i)=>Math.hypot(s.x-initial[i].x,s.y-initial[i].y)));firstSecondTurn=Math.max(...[a,b].map((s,i)=>Math.abs(Math.atan2(Math.sin(s.angle-initial[i].angle),Math.cos(s.angle-initial[i].angle)))));}
    for(const s of [a,b]){const stamp=s.lastShot??-1000;if(stamp>lastShots[s.team])fireSeconds[s.team].add(second);lastShots[s.team]=stamp;}
    if(second%5===0)trace.push({second,distance,ships:[a,b].map(s=>({id:s.id,alive:s.alive,x:s.x,y:s.y,angle:s.angle,target:s.target?.id,shots:s.componentState?.shots||0,hp:s.hp,ammo:s.catastrophe?.magazines.reduce((n,m)=>n+m.reserve,0)})),impacts:st.destruction.impacts});
   }
   const final=[a,b].map(s=>({id:s.id,alive:s.alive,hp:s.hp,vox:!!s.vox,shots:s.componentState?.shots||0,ammo:s.catastrophe?.magazines.reduce((n,m)=>n+m.reserve,0)}));
   return{type,initial,effectiveRange,gap,duration,physicalRounds:physicalRounds.map(s=>s.size),trace,final,maxSpeedRatio,maxTurnRatio,firstSecondMovement,firstSecondTurn,minRangeRatio,fireSeconds:fireSeconds.map(s=>s.size),finite:t.invariants().finite,roster:t.rosterAudit().mismatches};
  },type);evidence.combat.push(result);
  check(type+': initial opposed-row hulls face away beyond gun range',result.gap>result.effectiveRange,result.initial);
  check(type+': autonomous physical advance enters gun range within its rated turn/travel budget',result.minRangeRatio<1&&result.trace.some(row=>row.distance<result.gap*.8),result.trace);
  check(type+': repeated autonomous shots consume actual finite magazines',result.fireSeconds.every(n=>n>=2)&&result.physicalRounds.every(n=>n>=2)&&result.final.every((s,i)=>s.ammo<result.initial[i].ammo),{initial:result.initial,final:result.final,fireSeconds:result.fireSeconds,physicalRounds:result.physicalRounds,duration:result.duration});
  check(type+': real contacts damage both surviving hulls',result.final.every((s,i)=>s.hp<result.initial[i].hp&&s.vox),result.final);
  check(type+': slow capital turn and momentum remain physically bounded',result.maxTurnRatio<=1.05&&result.maxSpeedRatio<=1.15&&result.firstSecondMovement<Math.max(...result.initial.map(s=>s.speed))&&result.firstSecondTurn<=Math.max(...result.initial.map(s=>s.turn))*1.05,{maxTurnRatio:result.maxTurnRatio,maxSpeedRatio:result.maxSpeedRatio,firstSecondMovement:result.firstSecondMovement,firstSecondTurn:result.firstSecondTurn});
  check(type+': all fixed ticks retain finite state and exact roster accounting',result.finite&&result.roster.length===0,result.roster);
 }
 // Matched real movement against the same held, EMP-suppressed heavy target in empty space proves
 // the new station closes beyond the original autonomous standoff distance.
 evidence.heldTargets=[];
 for(const type of ['cruiser','battleship']){
  const pair=await page.evaluate(async type=>{
   const v=vf().__v3,t=vf().__test;await v.start({...v.configuration(),map:'open-space',scene:undefined,defender:'aegis',attacker:'aegis',seed:67040,production:false,reinforceDefender:false,reinforceAttacker:false,rules:v.defaultRules()});t.pause(true);const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.pending.length=0;st.options.production=st.options.reinforce=st.options.reinforceDefender=st.options.reinforceAttacker=st.options.director=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
   const s=t.spawn(0,type,70000,40000,false),e=t.spawn(1,'battleship',70000+s.d.range*.85,40200,false);for(const a of [s,e]){a.systemId=1;a.homeStart=null;a.departAt=0;a.transit=null;a.warp=0;a.vx=a.vy=a.pvx=a.pvy=0;a.launch=999999;a.godJammedUntil=100000;}s.order=null;s.target=e;s.scan=s.aiNext=s.reload=0;s.angle=Math.PI;s.driveOmega=s.impactSpin=0;e.order={kind:'hold',x:e.x,y:e.y};e.target=null;e.scan=e.aiNext=e.reload=999999;e.arsenal=e.extraArsenal=e.interceptor=null;for(const m of e.componentState.mounts)if(m)m.cooldown=999999;t.__save.syncShips(st.ships);t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
   const reach=VFCapitalTactics.spacing(s,e,s.d,t.pilotDoctrine(s)),initialDistance=Math.hypot(s.x-e.x,s.y-e.y),duration=Math.ceil((initialDistance-reach)/s.d.v+Math.PI/s.d.turn+s.d.v/s.d.a+30),saved=await v.capture(),id=s.id,targetId=e.id;
   const run=async enabled=>{await v.load(saved);t.pause(true);t.setCapitalAdvance(enabled);const a=t.state().ships.find(s=>s.id===id),b=t.state().ships.find(s=>s.id===targetId),trace=[];for(let second=1;second<=duration;second++){t.step(60);if(second%10===0||second===duration)trace.push({second,distance:Math.hypot(a.x-b.x,a.y-b.y),alive:a.alive&&b.alive,phase:a.pilot?.phase,ammo:a.catastrophe.magazines.reduce((n,m)=>n+m.reserve,0)});}return{trace,finalDistance:Math.hypot(a.x-b.x,a.y-b.y),targetStayed:Math.hypot(b.x-e.x,b.y-e.y)<2,alive:a.alive&&b.alive,finite:t.invariants().finite,shooterMoved:Math.hypot(a.x-s.x,a.y-s.y),hp:b.hp};};
   return{type,initialDistance,reach,duration,off:await run(false),on:await run(true)};
  },type);evidence.heldTargets.push(pair);
  check(type+': matched autonomous advance closes substantially beyond old standoff',pair.off.alive&&pair.on.alive&&pair.off.finite&&pair.on.finite&&pair.off.targetStayed&&pair.on.targetStayed&&pair.on.finalDistance+100<pair.off.finalDistance&&pair.on.finalDistance<pair.initialDistance*.8,{initialDistance:pair.initialDistance,reach:pair.reach,duration:pair.duration,off:pair.off,on:pair.on});
 }
 evidence.priority=await page.evaluate(async()=>{
  const v=vf().__v3,t=vf().__test;await v.start({...v.configuration(),map:undefined,scene:undefined,defender:'aegis',attacker:'aegis',seed:67039,production:false,reinforceDefender:false,reinforceAttacker:false,rules:v.defaultRules()});t.pause(true);
  const st=t.state();for(const s of st.ships)s.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  const capital=t.spawn(0,'battleship',70000,40000,false),carrier=t.spawn(0,'carrier',69700,40300,false),fighter=t.spawn(0,'fighter',70300,40500,false),foe=t.spawn(1,'battleship',71800,40000,false);
  for(const s of [capital,carrier,fighter,foe]){s.systemId=1;s.homeStart=null;s.departAt=0;s.order=null;s.target=s.team===0?foe:capital;s.warp=0;s.transit=null;}t.__save.syncShips(st.ships);t.refreshSpatialIndex();
  const priorities=[];for(const kind of ['hold','move','attack']){capital.order={kind,x:capital.x-300,y:capital.y,id:foe.id};const before=JSON.stringify(capital.order),goal=t.capitalCombatGoal(capital,foe,capital.d),facing=t.capitalLineFacing(capital);priorities.push({kind,nullGoal:goal===null,nullFacing:facing===null,commandRetained:before===JSON.stringify(capital.order)});capital.order=null;}
  const exclusions=[];for(const state of ['retreating','transit','warp','staging']){capital.retreating=state==='retreating';capital.transit=state==='transit'?{}:null;capital.warp=state==='warp'?1:0;capital.homeStart=state==='staging'?{x:capital.x,y:capital.y}:null;capital.departAt=st.sim+20;exclusions.push({state,nullGoal:t.capitalCombatGoal(capital,foe,capital.d)===null});}capital.retreating=false;capital.transit=null;capital.warp=0;capital.homeStart=null;
  capital.x=71200;capital.y=40000;carrier.escortId=capital.id;const g1=t.capitalCombatGoal(carrier,foe,carrier.d),behind=(g1.x-capital.x)*(foe.x-capital.x)+(g1.y-capital.y)*(foe.y-capital.y)<0;capital.x+=100;const g2=t.capitalCombatGoal(carrier,foe,carrier.d);
  t.shipPilot(fighter);const originalPilot=JSON.stringify(fighter.pilot);t.setCapitalAdvance(false);const old=t.pilotCombatGoal(fighter,foe,fighter.d);fighter.pilot=JSON.parse(originalPilot);t.setCapitalAdvance(true);const current=t.pilotCombatGoal(fighter,foe,fighter.d);
  const fighterWeapons=fighter.model.blueprint.parts.map(p=>p.kind).filter(k=>VFComponents.weapons[k]);
  return{priorities,exclusions,carrier:{behind,liveFollow:g1.x!==g2.x||g1.y!==g2.y,phase:carrier.pilot.phase},fighter:{nullCapital:t.capitalCombatGoal(fighter,foe,fighter.d)===null,sameGoal:JSON.stringify(old)===JSON.stringify(current),weapons:fighterWeapons,blasters:t.fighterBlasters()}};
 });
 check('Player Hold/Move/Attack commands retain complete priority over capital goal and heading',evidence.priority.priorities.every(p=>p.nullGoal&&p.nullFacing&&p.commandRetained),evidence.priority.priorities);
 check('Retreat/transit/warp/home staging preserve existing capital behavior',evidence.priority.exclusions.every(p=>p.nullGoal),evidence.priority.exclusions);
 check('A carrier remains behind and actively follows its real moving frontline escort',evidence.priority.carrier.behind&&evidence.priority.carrier.liveFollow&&typeof evidence.priority.carrier.phase==='string',evidence.priority.carrier);
 check('Tiny fighter combat goals and real blaster mounts are unchanged by capital tactics',evidence.priority.fighter.nullCapital&&evidence.priority.fighter.sameGoal&&evidence.priority.fighter.blasters&&evidence.priority.fighter.weapons.includes('fighterBlaster'),evidence.priority.fighter);
 evidence.doctrines=await page.evaluate(async()=>{
  const v=vf().__v3,t=vf().__test,rows=[];
  for(const faction of ['aegis','crystal','frontier']){await v.start({...v.configuration(),map:undefined,scene:undefined,defender:faction,attacker:'aegis',seed:67039,production:false,reinforceDefender:false,reinforceAttacker:false,rules:v.defaultRules()});t.pause(true);const st=t.state();for(const s of st.ships)s.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();const s=t.spawn(0,'cruiser',70000,40000,false),e=t.spawn(1,'cruiser',74000,40200,false);for(const a of [s,e]){a.systemId=1;a.homeStart=null;a.departAt=0;a.order=null;a.target=a===s?e:s;a.transit=null;a.warp=0;}t.__save.syncShips(st.ships);t.refreshSpatialIndex();const doctrine=t.pilotDoctrine(s),goal=t.capitalCombatGoal(s,e,s.d);rows.push({faction,doctrine,goal,range:s.d.range,reach:VFCapitalTactics.spacing(s,e,s.d,doctrine),ownDesign:s.model.blueprint.faction===faction});}
  return rows;
 });
 check('Different factions preserve their live doctrines and distinct capital spacing',evidence.doctrines.every(r=>r.ownDesign&&r.goal&&r.doctrine)&&new Set(evidence.doctrines.map(r=>r.reach)).size>1,evidence.doctrines);
 evidence.phaseMemory=[];
 for(const faction of ['frontier','synod','dominion','freeworlds','sporehost','conclave'])for(const scenario of ['far','near','depleted']){
  const result=await page.evaluate(async({faction,scenario})=>{
   const v=vf().__v3,t=vf().__test;await v.start({...v.configuration(),map:undefined,scene:undefined,defender:faction,attacker:'aegis',seed:67039,production:false,reinforceDefender:false,reinforceAttacker:false,rules:v.defaultRules()});t.pause(true);const st=t.state();for(const a of st.ships)a.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
   const s=t.spawn(0,'cruiser',70000,40000,false),e=t.spawn(1,'cruiser',scenario==='far'?74000:71000,40200,false);for(const a of [s,e]){a.systemId=1;a.homeStart=null;a.departAt=0;a.order=null;a.target=a===s?e:s;a.transit=null;a.warp=0;}t.__save.syncShips(st.ships);t.refreshSpatialIndex();t.shipPilot(s);
   if(scenario==='depleted'){s.shield=0;if(s.shieldBanks)for(const bank of s.shieldBanks.banks||s.shieldBanks)if(bank&&typeof bank==='object')bank.energy=0;}
   const saved=await v.capture(),id=s.id,targetId=e.id;
   const exercise=async enabled=>{await v.load(saved);t.pause(true);t.setCapitalAdvance(enabled);const a=t.state().ships.find(s=>s.id===id),b=t.state().ships.find(s=>s.id===targetId),goal=t.pilotCombatGoal(a,b,a.d),facing=t.capitalLineFacing(a),doc=await v.capture();return{goal,facing,pilot:a.pilot,actor:doc.ships.find(s=>s.id===id),rng:doc.rng,protected:!VFCapitalTactics.adjustable(a.pilot.phase)};};
   return{faction,scenario,off:await exercise(false),on:await exercise(true)};
  },{faction,scenario});evidence.phaseMemory.push(result);
  check(`${faction}/${scenario}: original full pilot and faction state and RNG survive radial postprocessing`,hash(result.off.actor)===hash(result.on.actor)&&hash(result.off.pilot)===hash(result.on.pilot)&&result.off.rng===result.on.rng,{phase:result.on.pilot.phase,off:result.off.goal,on:result.on.goal});
  if(result.on.protected)check(`${faction}/${scenario}: committed support/escape goal remains exact`,hash(result.off.goal)===hash(result.on.goal)&&result.on.facing===null,{phase:result.on.pilot.phase,goal:result.on.goal});
 }
 check('Six-faction phase matrix includes a live protected tactical phase',evidence.phaseMemory.some(row=>row.on.protected),evidence.phaseMemory.map(row=>({faction:row.faction,scenario:row.scenario,phase:row.on.pilot.phase,protected:row.on.protected})));
 // Exact complete ordered state and RNG across a real current save/load future.
 await page.evaluate(()=>vf().__test.step(125));const saved=await page.evaluate(()=>vf().__v3.capture());check('Current portable save retains matching explicit rule markers',saved.globals.extras.v2.capitalAdvance==='capital-line-v1'&&saved.globals.extras.player.rules.capitalAdvance==='capital-line-v1');
 check('Host and canonical worker decode all current ordered records identically',hash(codec.decode(codec.encode(saved)))===hash(worker.decode(codec.encode(saved))));
 await page.evaluate(()=>vf().__test.step(120));const uninterrupted=await page.evaluate(()=>vf().__v3.capture());await page.evaluate(async d=>{await vf().__v3.load(d);vf().__test.pause(true);},saved);check('Current capital save restores every ordered record exactly',hash(saved)===hash(await page.evaluate(()=>vf().__v3.capture())));await page.evaluate(()=>vf().__test.step(120));check('Current capital save resumes the exact120tick complete future',hash(uninterrupted)===hash(await page.evaluate(()=>vf().__v3.capture())));
 const invalid=[['unknown host marker',d=>d.globals.extras.v2.capitalAdvance='capital-line-unknown'],['unknown player marker',d=>d.globals.extras.player.rules.capitalAdvance='capital-line-unknown'],['host/player mismatch',d=>delete d.globals.extras.player.rules.capitalAdvance],['player/host mismatch',d=>delete d.globals.extras.v2.capitalAdvance]];
 for(const [name,mutate] of invalid){const bad=structuredClone(saved);mutate(bad);let host=false,workerRejected=false,applyRejected=false;try{codec.decode(codec.encode(bad));}catch{host=true;}try{worker.decode(codec.encode(bad));}catch{workerRejected=true;}
  const live=Object.fromEntries(['ships','rounds','wrecks','chips','groups','sites','bodies','rocks','statics','pending'].map(k=>[k,[{sentinel:k}]])),original=JSON.stringify(live);let hooks=0;try{codec.apply(bad,live,{access:{setScalars(){hooks++;},setExtra(){hooks++;}}});}catch{applyRejected=true;}
  const before=await page.evaluate(()=>vf().__v3.capture()),rejected=await page.evaluate(async d=>{try{await vf().__v3.load(d);return false;}catch{return true;}},bad);check(name+': host/worker/apply reject before state mutation',host&&workerRejected&&applyRejected&&hooks===0&&JSON.stringify(live)===original&&rejected&&hash(before)===hash(await page.evaluate(()=>vf().__v3.capture())));
 }
 if(process.env.VF_REFERENCE_URL){await gotoApp(page,process.env.VF_REFERENCE_URL);await ready();const historical=await page.evaluate(async()=>{const v=vf().__v3,t=vf().__test,c={...v.configuration(),defender:'aegis',attacker:'machine',seed:67039,production:true,reinforceDefender:true,reinforceAttacker:true};delete c.map;delete c.scene;await v.start(c);t.pause(true);t.step(30);const saved=await v.capture();t.step(120);return{saved,future:await v.capture()};});
  check('Real frozen8ba562c archive has no capital marker',historical.saved.globals.extras.v2.capitalAdvance===undefined&&historical.saved.globals.extras.player.rules.capitalAdvance===undefined);
  await gotoApp(page,url);await ready();await page.evaluate(async d=>{await vf().__v3.load(d);vf().__test.pause(true);},historical.saved);check('Frozen8ba562c complete archive restores without adding capital markers',hash(historical.saved)===hash(await page.evaluate(()=>vf().__v3.capture())));await page.evaluate(()=>vf().__test.step(120));check('Frozen8ba562c campaign retains exact complete ordered120tick future',hash(historical.future)===hash(await page.evaluate(()=>vf().__v3.capture())));
 }else throw Error('VF_REFERENCE_URL required: real frozen archive coverage cannot be skipped');
 evidence.backends=await readBackendStatus(page);check('No browser page or console errors',errors.length===0,errors);completed=true;r.summary('VF067 capital advance');
}catch(error){fatalError=String(error);throw error;}finally{evidence.result={completed,fatalError,fails:r.fails,skips:r.skips};fs.writeFileSync(process.env.VF_CAPITAL_REPORT||path.join(repo,'_scratch/vf067/agents/capital_tests/capital-report.json'),JSON.stringify(evidence,null,2)+'\n');await browser.close();}r.applyExit();
