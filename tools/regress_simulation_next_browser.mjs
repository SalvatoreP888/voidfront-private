// Explicitly CPU/Canvas. Qualification of saved rules, integration and finite state.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {launchBrowser,openAppPage,waitAppReady} from './harness.mjs';
const dir=process.env.VF_EVIDENCE_DIR||'_scratch/simulation-next';fs.mkdirSync(dir,{recursive:true});
const report={scope:'CPU/Canvas functional checks; not a performance qualification',checks:[]};
function check(name,ok,detail){report.checks.push({name,pass:!!ok,detail});console.log(`${ok?'PASS':'FAIL'} ${name}`,JSON.stringify(detail));assert.ok(ok,name);}
const {browser}=await launchBrowser();
try{
 const {page,errors}=await openAppPage(browser);await page.setViewport({width:1440,height:900});
 await page.evaluate(()=>{globalThis.vf=()=>document.getElementById('vf');globalThis.requestAnimationFrame=()=>0;});
 await page.setContent(fs.readFileSync('Voidfront_Ancients_Ascendant.html','utf8'),{waitUntil:'load',timeout:90000});await waitAppReady(page);
 const rows=await page.evaluate(async()=>{
  const g=vf(),v=g.__v3,t=g.__test,rows=[];
  for(const faction of v.factions()){
   await v.start({...v.configuration(),defender:faction.key,attacker:'aegis',seed:43631,production:false,reinforceDefender:false,reinforceAttacker:false,rules:{...v.defaultRules(),simulationNext:VFSimulationNext.VERSION,thrusters:true,pilots:'tactical'}});t.pause(true);t.step(120);
   rows.push({faction:faction.key,finite:t.invariants().finite,tick:t.state().tick,mode:g.__simulationNext.status()});
  }
  return rows;
 });
 check('Every faction advances 120 fixed ticks with the new rules',rows.length===26&&rows.every(r=>r.finite&&r.tick===120&&r.mode.enabled&&r.mode.backend==='cpu'),rows.map(r=>({faction:r.faction,flight:r.mode.calls.flight})));
 const combat=await page.evaluate(async()=>{
  const g=vf(),v=g.__v3,t=g.__test;
  await v.start({...v.configuration(),defender:'aegis',attacker:'machine',seed:43103,production:false,reinforceDefender:false,reinforceAttacker:false,rules:{...v.defaultRules(),simulationNext:VFSimulationNext.VERSION,thrusters:true,pilots:'tactical'}});t.pause(true);
  const st=t.state();for(const s of st.ships)s.alive=false;for(const k of ['rounds','wrecks','chips','pending','statics','rocks'])st[k].length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  const a=t.spawn(0,'cruiser',71000,42000,false),b=t.spawn(1,'cruiser',71500,42000,false);
  for(const [s,target,angle]of [[a,b,0],[b,a,Math.PI]]){s.px=s.x;s.py=s.y;s.angle=s.turret=angle;s.vx=s.vy=s.omega=s.impactSpin=s.driveOmega=0;s.warp=0;s.homeStart=null;s.departAt=0;s.order=null;s.target=target;s.scan=s.aiNext=s.launch=9999;}
  t.refreshSpatialIndex();t.step(240);
  const physical={rounds:t.state().rounds.length,hits:t.state().combatStats.shieldHits+t.state().combatStats.penetrations,damage:t.state().destruction.impacts};
  const snapshot=await v.capture(),saved=JSON.stringify(snapshot),calls=g.__simulationNext.status();
  t.step(180);const future=JSON.stringify(await v.capture());await v.load(snapshot);t.pause(true);
  const exact=saved===JSON.stringify(await v.capture());t.step(180);const continued=future===JSON.stringify(await v.capture());
  const stable=JSON.stringify(await v.capture()),bad=JSON.parse(stable);bad.globals.extras.v2.simulationNext='simulation-next-v99';bad.globals.extras.player.rules.simulationNext='simulation-next-v99';let rejected=false;try{await v.load(bad);}catch{rejected=true;}
  await g.__compute.select('webgpu');
  return{calls,physical,exact,continued,rejected,atomic:stable===JSON.stringify(await v.capture()),finite:t.invariants().finite,backend:g.__compute.status().active,reason:g.__compute.status().reason,shots:[a.componentState?.shots,b.componentState?.shots]};
 });
 check('Aiming, flight and tactical decisions execute in live combat',combat.calls.calls.aims>0&&combat.calls.calls.flight>0&&combat.calls.calls.decisions>0&&(combat.physical.rounds>0||combat.physical.hits>0||combat.physical.damage>0),combat);
 check('Next save/load and 180-tick continuation are exact',combat.exact&&combat.continued,combat);
 check('Unknown rule versions reject atomically; insecure browser context falls back explicitly',combat.rejected&&combat.atomic&&combat.backend==='cpu'&&/trusted origin|WebGPU|GPU/.test(combat.reason),combat);
 const contact=await page.evaluate(async()=>{
  const g=vf(),v=g.__v3,t=g.__test,st=t.state();
  for(const s of st.ships)s.alive=false;for(const k of ['rounds','wrecks','chips','pending','statics','rocks'])st[k].length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  const a=t.spawn(0,'cruiser',71000,42000,false),b=t.spawn(1,'cruiser',71500,42003,false);a.x=71000;a.y=42000;b.x=71005;b.y=42003;
  for(const s of [a,b]){s.px=s.x;s.py=s.y;s.warp=0;s.homeStart=null;s.departAt=0;s.angle=0;s.vx=s===a?10:-10;s.vy=0;s.driveOmega=s.impactSpin=s.omega=0;s.target=null;s.order={kind:'hold',x:s.x,y:s.y};s.scan=s.aiNext=s.launch=s.reload=9999;}
  t.refreshSpatialIndex();const before=g.__simulationNext.status().calls.contacts;t.step(1);
  const count=g.__simulationNext.status().calls.contacts-before,separation=Math.hypot(a.x-b.x,a.y-b.y);
  t.step(600);
  return{count,separation,finite:t.invariants().finite,tick:t.state().tick};
 });
 check('New convex contact solver resolves live overlapping hulls and remains finite',contact.count>0&&contact.separation>6&&contact.finite,contact);
 const legacy=await page.evaluate(async()=>{
  const v=vf().__v3,t=vf().__test;await v.start({...v.configuration(),defender:'aegis',attacker:'aegis',seed:43113,production:false,reinforceDefender:false,reinforceAttacker:false,rules:{...v.defaultRules(),simulationNext:undefined}});t.pause(true);t.step(120);const snap=await v.capture();
  return{mode:vf().__simulationNext.status(),marker:snap.globals.extras.v2.simulationNext,rules:snap.globals.extras.player.rules.simulationNext,finite:t.invariants().finite};
 });
 check('Explicit legacy battles stay on the original rules',!legacy.mode.enabled&&legacy.marker===undefined&&legacy.rules===undefined&&legacy.finite,legacy);
 check('No browser runtime errors',errors.length===0,errors);
 report.passed=true;
}finally{fs.writeFileSync(path.join(dir,'simulation-next-browser.json'),JSON.stringify(report,null,2));await browser.close();}
