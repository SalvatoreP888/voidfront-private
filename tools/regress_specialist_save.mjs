// Loaded specialist registries must point at the restored physical actors.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),r=createReporter();
try{
 await gotoApp(page,resolveBaseUrl());await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 await page.evaluate(fs.readFileSync(new URL('../modular/js/05-save-codec.js',import.meta.url),'utf8'));
 const rows=await page.evaluate(()=>{
  const t=vf().__test,checks=[],check=(name,ok,detail)=>checks.push({name,ok:!!ok,detail});
  const snapshot=()=>VFSaveCodec.encode(VFSaveCodec.capture(t.state(),{rng:t.rngState(),extras:t.__save.getExtra(),wing:vf().__wingSupport.stats}));
  function load(bytes){document.getElementById('reset').click();t.pause(true);VFSaveCodec.apply(VFSaveCodec.decode(bytes),t.state(),{def:vf().__triad.definition,updateMass:t.updateMassProperties,refreshSpatial:t.refreshSpatialIndex,access:t.__save,stores:{wing:vf().__wingSupport.stats}});}
  function pair(key){t.setFaction(0,key,true);t.setFaction(1,key,true);t.pause(true);t.state().options.production=t.state().options.reinforce=false;for(const s of t.state().ships)s.alive=false;t.state().rounds.length=0;t.__save.syncRoster(t.state().ships);t.refreshSpatialIndex();}
  for(const kind of ['xenohive','aegis']){
   pair(kind);
   for(const team of [0,1]){
    const host=kind==='xenohive'?vf().__biters.spawnBroodship(team,67000+team*5000,39000,false):vf().__wingSupport.spawnTender(team,67000+team*5000,39000,false);
    const foe=t.spawn(1-team,'frigate',host.x+600,host.y+300,false);host.order={kind:'hold',x:host.x,y:host.y};foe.order={kind:'hold',x:foe.x,y:foe.y};t.refreshSpatialIndex();
    const p=kind==='xenohive'?vf().__biters.hatch(host,foe):vf().__wingSupport.launchDrone(host,foe);check(kind+' physical specialist exists on side '+team,!!p);
   }
   const bytes=snapshot();load(bytes);
   const saved=VFSaveCodec.decode(bytes).globals.extras.sandbox.specialists,restoredState=t.__save.getExtra().sandbox.specialists;
   check(kind+' saved specialist serials and cadence survive load',['droneSerial','biterSerial','biterEpoch','biterTrial','ancientTrial','ancientNetworkClock'].every(k=>saved[k]===restoredState[k]));
   const field=kind==='xenohive'?'biter':'ramDrone',registry=kind==='xenohive'?vf().__biters.state():vf().__wingSupport.state(),ordered=t.state().rounds.filter(p=>p[field]);
   check(kind+' restored registry holds every restored actor in order',registry.length===2&&registry.length===ordered.length&&registry.every((p,i)=>p===ordered[i]),{registry:registry.length,rounds:ordered.length});
   const before=ordered.map(p=>p[field].angle);for(const s of t.state().ships)if(s.alive&&s.type==='frigate')s.y+=1000;t.refreshSpatialIndex();t.step(30);
   check(kind+' loaded specialists resume actual guided steering',ordered.some((p,i)=>Math.abs(p[field].angle-before[i])>0.001),{before,after:ordered.map(p=>p[field].angle)});
   check(kind+' load retains finite physics and allegiance',t.invariants().finite&&ordered.every(p=>p[field].target?.team!==p.team));
  }
  pair('ancients');const hulls=[];
  for(const team of [0,1]){const s=t.spawn(team,'flagship',67000+team*3000,39000,false);s.order={kind:'hold',x:s.x,y:s.y};s.scan=999;s.aiNext=999;s.angle=s.turret=team?Math.PI:0;hulls.push(s);}for(const s of hulls)s.target=hulls[1-s.team];t.refreshSpatialIndex();t.step(60);
  const bytes=snapshot();load(bytes);const nodes=vf().__ancients.state().nodes,restored=t.state().ships.filter(s=>s.alive&&s.ancient);
  check('Ancient registry points at restored relic hulls',restored.length===2&&restored.every(s=>nodes.includes(s))&&nodes.every(s=>t.state().ships.includes(s)),{nodes:nodes.length,restored:restored.length});
  const cycles=vf().__ancients.stats.beamCycles;t.step(600);check('Loaded Ancients resume real emitter cycles',vf().__ancients.stats.beamCycles>cycles,{before:cycles,after:vf().__ancients.stats.beamCycles});
  check('Loaded relics preserve finite physics and roster',t.invariants().finite&&t.rosterAudit().mismatches.length===0);return checks;
 });
 for(const row of rows)r.check(row.name,row.ok,JSON.stringify(row.detail));r.check('No app errors',errors.length===0,errors.join(' | '));r.summary('specialist save regression');
 const main=await(await fetch(new URL('js/03-main.js',resolveBaseUrl()))).text();fs.writeFileSync(new URL('./perf_evidence/'+(process.env.VF_EVIDENCE_NAME||'vf041-specialist-save.json'),import.meta.url),JSON.stringify({label:'CPU/Canvas restored specialist registry and physical continuation',mainSHA256:crypto.createHash('sha256').update(main).digest('hex'),rows,errors,fails:r.fails,skips:r.skips},null,2)+'\n');
}finally{await browser.close();}r.applyExit();
