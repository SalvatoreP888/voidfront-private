import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter();
const evidence={label:'VF-053 fully armed capital duels and physical fighter evasion',checks:[],duels:[],errors};
const record=(name,pass,detail)=>{reporter.check(name,pass,JSON.stringify(detail));evidence.checks.push({name,pass,detail});};
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>k!=='_staticMark').map(k=>[k,canonical(v[k])])):v;
const digest=v=>crypto.createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
async function duel({a,b=a,type='battleship',angle=0,distance=1000,seconds=150}){
 const v=vf().__v3,t=vf().__test;
 await v.start({...v.configuration(),defender:a,attacker:b,seed:79321,rules:v.defaultRules(),reinforceDefender:false,reinforceAttacker:false,production:false,squadrons:false});t.pause(true);
 const st=t.state();st.options.production=st.options.reinforce=st.options.director=false;for(const s of st.ships)s.alive=false;t.__save.syncRoster(st.ships);st.rounds.length=0;t.refreshSpatialIndex();
 const s=t.spawn(0,type,70000,38500,false),e=t.spawn(1,type,70000+distance,38500,false);
 if(!s||!e)throw Error('Cannot place duel '+a+'/'+b+'/'+type);
 for(const [ship,enemy]of [[s,e],[e,s]]){ship.angle=ship.turret=(ship.team?Math.PI:0)+angle;ship.target=enemy;ship.order={kind:'attack',id:enemy.id};ship.scan=ship.aiNext=9999;ship.jumpCooldown=9999;}
 t.refreshSpatialIndex();const read=s=>({alive:s.alive,hull:s.hp/s.d.hp,structure:s.structure,core:s.systems.core,engine:s.systems.engine,weapons:s.systems.weapons,bridge:s.systems.bridge,lastShot:s.lastShot??null});
 let death=null,disabled=null;const trace=[{second:0,a:read(s),b:read(e)}];
 for(let second=1;second<=seconds;second++){
  t.step(60);if(disabled===null&&[s,e].some(q=>q.systems.engine<=.01||q.systems.weapons<=.01))disabled=second;
  if(second%10===0||!s.alive||!e.alive)trace.push({second,a:read(s),b:read(e)});
  if(!s.alive||!e.alive){death=second;break;}
 }
 return{a,b,type,angle,distance,death,disabled,trace,impacts:t.state().destruction.impacts,protocol:t.impact.check()};
}
async function fighterScenario({mode,kind,historical=false}){
 const v=vf().__v3,t=vf().__test;
 // This single-volley oracle isolates the original VF-053 cannon. Refit
 // rounds deliberately fly more slowly and can miss without forcing a dodge.
 // Full-fleet, movement, point-defense and capital tests retain new defaults.
 const rules={...v.defaultRules(),...(mode==='classic'?{combat:'classic'}:{})};if(kind==='cannon')delete rules.armaments;
 // The VF-053 volley/evasion A/B comparisons keep their original fighter
 // geometry and pilot on both sides. Compact attack passes have their own
 // actual new-mode coverage below and in fighter_cinematics.
 if(historical||['cannon','flak','fleet'].includes(kind)){delete rules.compactFighters;delete rules.hullDesigns;delete rules.capitalAdvance;delete rules.spentHulks;}
 // The original minimum-speed/path-ratio oracle predates projectile recoil.
 // Match that rule version on both sides; the armed new-mode flight is also
 // exercised below with sustained movement and physical attack-pass checks.
 if(historical){delete rules.catastrophe;delete rules.exotics;delete rules.fighterBlasters;}
 await v.start({...v.configuration(),defender:'aegis',attacker:'imperium',seed:79321,rules,reinforceDefender:false,reinforceAttacker:false,production:false,squadrons:false});t.pause(true);
 const st=t.state();st.options.production=st.options.reinforce=st.options.director=false;for(const a of st.ships)a.alive=false;t.__save.syncRoster(st.ships);st.rounds.length=0;t.refreshSpatialIndex();
 const c=t.spawn(1,'battleship',70500,38000,false),fighters=[],count=kind==='fleet'?24:1;
 for(let i=0;i<count;i++){const f=t.spawn(0,'fighter',kind==='fleet'?69700-(i%4)*35:70000,38000+(i-(count-1)/2)*35,false);f.angle=0;f.order=kind==='movementAuto'?null:{kind:'attack',id:c.id};f.target=c;f.scan=f.aiNext=9999;fighters.push(f);}
 c.order={kind:'hold',x:c.x,y:c.y};c.angle=Math.PI;c.scan=c.aiNext=9999;c.target=kind==='fleet'?fighters[0]:null;t.refreshSpatialIndex();
 let launch=null;
 if(['cannon','flak','held'].includes(kind)){
  const f=fighters[0],m=c.arsenal.mounts.find(m=>m.kind===(kind==='flak'?'pd':'main'));m.target=f;m.targetType='ship';
  const x=c.x+Math.cos(c.angle)*m.x-Math.sin(c.angle)*m.y,y=c.y+Math.sin(c.angle)*m.x+Math.cos(c.angle)*m.y;
  const speed=kind==='flak'?t.pacedShotSpeed(2500,'pd'):t.shellSpeed(c)*1.08;m.angle=t.aimVector(c,f,speed,x,y).angle;
  const before=st.rounds.length;launch=t.fireTerranBattery(c,m);if(!launch)throw Error('Actual gun did not launch');
  launch={rounds:st.rounds.length-before,speed,damage:st.rounds.at(-1).damage};
  if(kind==='held')f.order={kind:'hold',x:f.x,y:f.y};
 }
 // Single-battery / flight fixtures isolate the launched physical rounds.
 // The fleet case retains every real weapon and all default hit rules.
 if(kind!=='fleet'){c.arsenal=null;c.extraArsenal=null;c.reload=c.scan=9999;c.target=null;}
 const f=fighters[0],trace=[],shots=[],passes=[],lowSpeedWindows=[],seenRounds=new Set(),initialRng=t.rngState(),effectiveRules={...v.rules()},effectiveExtras={...t.__save.getExtra()};
 const nearRange=c.r+220,farRange=nearRange+120,compactPasses=effectiveRules.compactFighters==='compact-fighters-v1',passClearance=Math.max(30,f.r*4);
 let approaching=true,finite=true,slowStart=null,closest=null,breakWitness=null,recoveryPeak=0,approachStartDistance=Math.hypot(f.x-c.x,f.y-c.y);
 let path=0,x=f.x,y=f.y,minSpeed=Infinity,death=null,snapshot=null,slowTicks=0,maxSlowTicks=0,speedSum=0,speedTicks=0;
 for(let i=0;i<(kind==='fleet'?120:kind.startsWith('movement')?60:6)*60;i++){
  t.step(1);
  if(kind.startsWith('movement')){
   finite&&=[f.x,f.y,f.vx,f.vy,f.angle,f.hp].every(Number.isFinite);
   for(const p of st.rounds)if(p.source===f.id&&p.age<=1/60+1e-9&&!seenRounds.has(p._impactId)){seenRounds.add(p._impactId);shots.push({tick:i+1,id:p._impactId,kind:p.kind,mass:p.mass,vx:p.vx,vy:p.vy,damage:p.damage});}
   const distance=Math.hypot(f.x-c.x,f.y-c.y);
   if(compactPasses){
    // Compact craft can reform inside the old 470-unit envelope. Count an
    // observed close approach plus a real outward leg, then require another
    // inward leg before rearming. Phase labels alone cannot create a pass.
    if(!approaching){recoveryPeak=Math.max(recoveryPeak,distance);if(distance<=recoveryPeak-passClearance){approaching=true;closest=null;breakWitness=null;approachStartDistance=recoveryPeak;}}
    if(approaching){
     if(!closest||distance<closest.distance)closest={tick:i+1,distance,x:f.x,y:f.y,targetX:c.x,targetY:c.y};
     if(distance<nearRange&&f.pilot?.phase==='Break'&&!breakWitness)breakWitness={tick:i+1,distance,x:f.x,y:f.y};
     if(breakWitness&&closest.distance<nearRange&&closest.distance<=approachStartDistance-passClearance&&distance>=closest.distance+passClearance){passes.push({...closest,phase:'Break',breakWitness,approachStartDistance,outward:{tick:i+1,distance,x:f.x,y:f.y},clearance:passClearance});approaching=false;recoveryPeak=distance;}
    }
   }else{
    if(distance>farRange)approaching=true;
    if(approaching&&distance<nearRange&&f.pilot?.phase==='Break'){passes.push({tick:i+1,distance,x:f.x,y:f.y,targetX:c.x,targetY:c.y,phase:f.pilot.phase});approaching=false;}
   }
  }
  if(!snapshot&&mode==='new'&&kind==='cannon'&&f.pilot?.evadeUntil>t.state().sim)snapshot=await v.capture();path+=Math.hypot(f.x-x,f.y-y);x=f.x;y=f.y;if(i>=600&&f.alive){const speed=Math.hypot(f.vx,f.vy);minSpeed=Math.min(minSpeed,speed);speedSum+=speed;speedTicks++;slowTicks=speed<10?slowTicks+1:0;maxSlowTicks=Math.max(maxSlowTicks,slowTicks);if(speed<10&&slowStart===null)slowStart=i+1;if(speed>=10&&slowStart!==null){lowSpeedWindows.push({startTick:slowStart,endTick:i,duration:(i+1-slowStart)/60});slowStart=null;}}if(!f.alive&&death===null)death=(i+1)/60;
  if(i%60===0)trace.push({second:(i+1)/60,alive:f.alive,hull:f.hp/f.d.hp,speed:Math.hypot(f.vx,f.vy),x,y,mode:f.aiMode});
 }
 if(slowStart!==null)lowSpeedWindows.push({startTick:slowStart,endTick:st.tick,duration:slowTicks/60});
 return{snapshot,mode,kind,historical,rules:effectiveRules,extras:effectiveExtras,rng:{initial:initialRng,final:t.rngState()},shots,passes,lowSpeedWindows,finite,order:f.order,poweredWeapon:f.systems.weapons>0&&f.systems.core>0&&(effectiveRules.fighterBlasters===VFComponents.FIGHTER_BLASTERS_VERSION?f.model.blueprint.parts.some((p,i)=>p.kind==='fighterBlaster'&&f.componentState.health[i]>=.25)&&f.catastrophe.magazines.some(m=>m.reserve>0):!!f.interceptor&&!f.interceptor.disabled),rosterCount:st.ships.filter(s=>s.id===f.id).length,lastShot:f.lastShot??null,launch,path,meanSpeed:speedTicks?speedSum/speedTicks:null,longestSlowSeconds:maxSlowTicks/60,minSpeed:Number.isFinite(minSpeed)?minSpeed:null,death,alive:fighters.filter(f=>f.alive).length,hits:t.state().destruction.impacts,evasions:fighters.reduce((n,f)=>n+(f.pilot?.evasions||0),0),trace};
}
let completed=false,fatalError=null;
try{
 await page.setViewport({width:1440,height:900});
 const open=async url=>{await gotoApp(page,url);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');};
 const cases=['aegis','machine','imperium','federation','aurora','xenohive','martian','helios'].map(a=>({a}));
 cases.push({a:'aegis',b:'imperium'},{a:'machine',angle:Math.PI/2},{a:'aegis',type:'cruiser'},{a:'ancients',type:'flagship',distance:1600});
 if(process.env.VF_COMBAT_REFERENCE_URL){await open(process.env.VF_COMBAT_REFERENCE_URL);evidence.reference=[];for(const c of cases)evidence.reference.push(await page.evaluate(duel,c));}
 await open(new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href);
 record('New battles enable saved warship combat refinement',await page.evaluate(()=>vf().__v3.rules().combat===VFCombatRefinement.VERSION&&vf().__test.combatRefinement()));
 for(const c of cases){
  const row=await page.evaluate(duel,c);evidence.duels.push(row);const index=evidence.duels.length-1,old=evidence.reference?.[index];
  const minTime=c.type==='cruiser'?15:c.type==='flagship'?30:30,thirty=row.trace.find(q=>q.second===minTime);
  record(`Fully armed ${row.a} vs ${row.b} ${row.type}${row.angle?' flank':''} withstands sustained combat`,(row.death===null||row.death>=minTime)&&row.impacts>0&&row.trace.some(q=>q.a.lastShot!==null&&q.b.lastShot!==null),{death:row.death,disabled:row.disabled,impacts:row.impacts,referenceDeath:old?.death??null,atThirty:thirty});
  if(['aegis','machine','imperium','federation','aurora'].includes(row.a)&&row.a===row.b&&row.type==='battleship'&&!row.angle)record(`${row.a} keeps functioning through the first 30 seconds`,thirty&&[thirty.a,thirty.b].every(s=>s.alive&&s.engine>.1&&s.weapons>.1&&s.core>.1),thirty);
 }
 evidence.fighters=[];let evasiveSave=null;
 for(const mode of ['classic','new'])for(const kind of ['movement','movementAuto','cannon','flak','fleet']){const row=await page.evaluate(fighterScenario,{mode,kind});if(row.snapshot)evasiveSave=row.snapshot;delete row.snapshot;evidence.fighters.push(row);}
 evidence.historicalFighters=[];for(const mode of ['classic','new']){const row=await page.evaluate(fighterScenario,{mode,kind:'movement',historical:true});delete row.snapshot;evidence.historicalFighters.push(row);}
 record('Original ordered-flight comparison uses matching markerless physics rules',evidence.historicalFighters.every(r=>r.rules.catastrophe===undefined&&r.rules.exotics===undefined&&r.rules.compactFighters===undefined&&r.extras.catastrophe===undefined&&r.extras.exotics===undefined&&r.extras.v2?.compactFighters===undefined),evidence.historicalFighters.map(r=>({mode:r.mode,rules:r.rules,extras:r.extras,rng:r.rng})));
 record('Original cannon, flak and fleet comparisons retain their saved fighter geometry on both sides',evidence.fighters.filter(r=>['cannon','flak','fleet'].includes(r.kind)).every(r=>r.rules.compactFighters===undefined&&r.extras.v2?.compactFighters===undefined),evidence.fighters.filter(r=>['cannon','flak','fleet'].includes(r.kind)).map(r=>({mode:r.mode,kind:r.kind,rules:r.rules,compact:r.extras.v2?.compactFighters??null})));
 const result=(mode,kind)=>kind==='movement'?evidence.historicalFighters.find(r=>r.mode===mode):evidence.fighters.find(r=>r.mode===mode&&r.kind===kind),flight=result('new','movement'),cannon=result('new','cannon'),flak=result('new','flak'),fleet=result('new','fleet');
 record('Ordered fighters keep making attack passes instead of hovering at the avoidance boundary',flight.death===null&&flight.minSpeed>25&&flight.path>result('classic','movement').path*4,{newPath:flight.path,oldPath:result('classic','movement').path,minSpeed:flight.minSpeed});
 const armedFlight=evidence.fighters.find(r=>r.mode==='new'&&r.kind==='movement');
 record('New physics ordered fighters fire real mounted weapons and sustain repeated attack passes',armedFlight.rules.compactFighters==='compact-fighters-v1'&&armedFlight.extras.v2?.compactFighters==='compact-fighters-v1'&&armedFlight.rules.catastrophe==='catastrophe-v1'&&armedFlight.rules.exotics==='exotic-v1'&&armedFlight.extras.catastrophe==='catastrophe-v1'&&armedFlight.extras.exotics==='exotic-v1'&&armedFlight.order?.kind==='attack'&&armedFlight.death===null&&armedFlight.alive===1&&armedFlight.rosterCount===1&&armedFlight.finite&&armedFlight.poweredWeapon&&armedFlight.lastShot!==null&&armedFlight.shots.length>0&&armedFlight.shots.every(p=>p.mass>0&&[p.mass,p.vx,p.vy,p.damage].every(Number.isFinite))&&armedFlight.passes.length>=3&&armedFlight.meanSpeed>55&&armedFlight.longestSlowSeconds<1&&armedFlight.path>2000,{path:armedFlight.path,meanSpeed:armedFlight.meanSpeed,longestSlowSeconds:armedFlight.longestSlowSeconds,shots:armedFlight.shots.length,passes:armedFlight.passes,rules:armedFlight.rules,extras:armedFlight.extras,order:armedFlight.order,rosterCount:armedFlight.rosterCount,poweredWeapon:armedFlight.poweredWeapon,rng:armedFlight.rng,lowSpeedWindows:armedFlight.lowSpeedWindows});
 const auto=result('new','movementAuto');record('Autonomous fighters keep maneuvering through repeated attack passes',auto.death===null&&auto.meanSpeed>55&&auto.longestSlowSeconds<1&&auto.path>2000,{path:auto.path,meanSpeed:auto.meanSpeed,longestSlowSeconds:auto.longestSlowSeconds});
 record('Fighter physically evades a real capital volley that killed the previous pilot',cannon.alive===1&&cannon.hits===0&&cannon.evasions>0&&result('classic','cannon').alive===0,{newHits:cannon.hits,previousHits:result('classic','cannon').hits,evasions:cannon.evasions,survived:!!cannon.alive});
 record('Rapid point defense still hits but evasive steering reduces exposure',flak.hits>0&&flak.hits<result('classic','flak').hits&&flak.evasions>0,{newHits:flak.hits,previousHits:result('classic','flak').hits,evasions:flak.evasions,survived:!!flak.alive});
 record('Full-arsenal fighter attack produces actual dodges, fewer impacts and real casualties',fleet.evasions>20&&fleet.hits<result('classic','fleet').hits&&fleet.alive<24,{evasions:fleet.evasions,hits:fleet.hits,previousHits:result('classic','fleet').hits,survivors:fleet.alive});
 const held=await page.evaluate(fighterScenario,{mode:'new',kind:'held'});evidence.held=held;record('Explicit hold orders remain stationary and heavy hits remain lethal',held.alive===0&&held.evasions===0,held);
 const wear=await page.evaluate(()=>{
  const t=vf().__test,st=t.state();for(const s of st.ships)s.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  function setup(x){const s=t.spawn(0,'battleship',x,38500,false);s.shield=s.shieldCap=0;s.shieldBanks=null;const h=t.rayHull(s,s.x+s.r*2,s.y,s.x-s.r*2,s.y),p=t.hullWorld(s,h.x+.5,h.y+.5);return{s,p};}
  const a=setup(69000),b=setup(71000);t.damageHull(a.s,a.p.x,a.p.y,100,-1,0,'beam',1,{bypassShield:true});for(let i=0;i<1000;i++)t.damageHull(b.s,b.p.x,b.p.y,.1,-1,0,'beam',1,{bypassShield:true});
  const lossA=1-a.s.hp/a.s.d.hp,lossB=1-b.s.hp/b.s.d.hp;return{lossA,lossB,alive:a.s.alive&&b.s.alive,credit:!!b.s.hullDamageRemainder};
 });evidence.wear=wear;record('Splitting beam energy into tiny ticks cannot amplify damage',wear.alive&&wear.credit&&wear.lossA>0&&Math.abs(wear.lossA-wear.lossB)<.001,wear);
 if(!evasiveSave)throw Error('Original cannon fixture did not produce an active-evasion checkpoint');
 const save=await page.evaluate(async snapshot=>{const v=vf().__v3,t=vf().__test;await v.load(snapshot);const a=t.state().ships.find(s=>s.alive&&s.type==='battleship'),h=t.rayHull(a,a.x+a.r*2,a.y,a.x-a.r*2,a.y),p=t.hullWorld(a,h.x+.5,h.y+.5);t.damageHull(a,p.x,p.y,.01,-1,0,'beam',1,{bypassShield:true});const saved=await v.capture();t.step(120);const control=await v.capture();await v.load(saved);t.step(120);return{saved,control,resumed:await v.capture(),hasWear:saved.ships.some(s=>s.hullDamageRemainder),hasPilot:saved.ships.some(s=>s.pilot?.evadeUntil>saved.savedAt.sim)};},evasiveSave);
 record('New combat saves continue with exact complete state',save.hasWear&&save.hasPilot&&digest(save.control)===digest(save.resumed),{control:digest(save.control),resumed:digest(save.resumed),hasWear:save.hasWear,hasPilot:save.hasPilot});
 const invalid=structuredClone(save.saved);invalid.globals.extras.v2.combat='unknown';const before=await page.evaluate(()=>vf().__v3.capture());let rejected=false;try{await page.evaluate(d=>vf().__v3.load(d),invalid);}catch{rejected=true;}record('Unknown combat versions reject without changing the battle',rejected&&digest(before)===digest(await page.evaluate(()=>vf().__v3.capture())));
 const badWear=structuredClone(save.saved),damaged=badWear.ships.find(s=>s.hullDamageRemainder);damaged.hullDamageRemainder={__typed:'f64',data:[2]};let badRejected=false;try{await page.evaluate(d=>vf().__v3.load(d),badWear);}catch{badRejected=true;}record('Malformed fractional damage rejects atomically',badRejected&&digest(before)===digest(await page.evaluate(()=>vf().__v3.capture())));
 if(process.env.VF_COMBAT_REFERENCE_URL){
  await open(process.env.VF_COMBAT_REFERENCE_URL);await page.evaluate(duel,{a:'imperium',seconds:5});const archive=await page.evaluate(async()=>{const t=vf().__test,v=vf().__v3;t.pause(true);const saved=await v.capture();t.step(120);return{saved,control:await v.capture()};});
  await open(new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href);await page.evaluate(d=>vf().__v3.load(d),archive.saved);await page.evaluate(()=>vf().__test.step(120));const resumed=await page.evaluate(()=>vf().__v3.capture());
  record('Frozen VF-052 heavy-v1 saves retain their original combat exactly',digest(resumed)===digest(archive.control)&&await page.evaluate(()=>!vf().__test.combatRefinement()&&vf().__test.battlePacing()),{reference:digest(archive.control),resumed:digest(resumed)});
 }
 record('No browser errors',errors.length===0,errors);reporter.summary('warship combat');completed=true;
}catch(error){fatalError=String(error);throw error;}finally{
 evidence.modules=Object.fromEntries(['03-main.js','13-combat-refinement.js'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(new URL('../modular/js/'+name,import.meta.url))).digest('hex')]));
 evidence.result={fails:reporter.fails,skips:reporter.skips,completed,fatalError};fs.writeFileSync(process.env.VF_COMBAT_REPORT||path.join(os.tmpdir(),'vf053-combat.json'),JSON.stringify(evidence,null,2)+'\n');await browser.close();
}reporter.applyExit();
