// Real V3 production, three-system fighting, capital destruction and portable
// continuation after switching factions. Software CPU/Canvas.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {evidencePath,launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter,readBackendStatus} from './harness.mjs';
import {setupSustainedBattle} from './sustained_fixture.mjs';

const ticks=Number(process.env.VF_SUSTAINED_TICKS||3600);
const kinds=(process.env.VF_SUSTAINED_KINDS||'mixed,militia,capital,machine').split(',');
const filename=process.env.VF_EVIDENCE_NAME||'vf043-v2-sustained.json';
if(!Number.isInteger(ticks)||ticks<600||ticks%600||!kinds.every(k=>['mixed','militia','capital','machine','veyra'].includes(k))||!/^[\w-]+\.json$/.test(filename))throw Error('Invalid sustained settings');
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser);
const reporter=createReporter(),{check,summary,applyExit}=reporter;
const evidence={capturedAt:new Date().toISOString(),label:'software CPU/Canvas functional coverage; no hardware FPS qualification',browser:await browser.version(),args,base:resolveBaseUrl(),components:process.env.VF_COMPONENTS==='1',ticks,chunkTicks:600,cases:[],errors};
let completed=false,fatalError=null;
try{
 await page.setViewport({width:1280,height:800});
 for(const kind of kinds){
  await gotoApp(page,resolveBaseUrl());await waitAppReady(page);
  await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
  await page.evaluate(async components=>{const v=vf().__v2;await v.start({...v.configuration(),edition:'v2',rules:{...v.defaultRules(),...(components?{components:true}:{})},seed:79321,production:true,reinforceDefender:true,reinforceAttacker:true});vf().__test.pause(true);},process.env.VF_COMPONENTS==='1');
  const setup=await page.evaluate(setupSustainedBattle,{kind});
  const scenario={kind,setup,samples:[]};evidence.cases.push(scenario);
  check(kind+': full legal fleet fights across all three systems',setup.ships===(kind==='capital'?180:kind==='militia'?600:1000)&&setup.perSystem.every(n=>n>0),JSON.stringify(setup));
  check(kind+': player defaults use established kernels',await page.evaluate(()=>Object.values(vf().__v2.status().engine).every(v=>v===false)));
  for(let offset=0;offset<ticks;offset+=600){
   const sample=await page.evaluate(({offset,maxInitialId})=>{
    const t=vf().__test,st=t.state();
    if(offset===600)for(const s of st.ships)if(s.alive)s.order=null;
    if(offset===1200){const s=st.ships.find(s=>s.alive&&!s.transit&&s.r>=20);if(s){const target=st.systems[(s.systemId+1)%3];t.select(s.id);t.orderAt(target.x+3000,target.y+2500);}}
    const start=performance.now();t.step(600);const wallMs=performance.now()-start;
    const current=t.state(),status=vf().__v2.status();
    return{tick:current.tick,wallMs,ships:status.ships,rounds:status.rounds,wrecks:status.wrecks,damaged:status.damaged,engaged:status.engaged,visible:status.visible,launched:current.launched.slice(),warWave:current.warWave,newShips:current.ships.filter(s=>s.alive&&s.id>maxInitialId).length,finite:t.invariants().finite,roster:t.rosterAudit().mismatches,kernel:t.steeringKernelStats?.()||null,heap:performance.memory?.usedJSHeapSize};
   },{offset,maxInitialId:setup.maxInitialId});
   scenario.samples.push(sample);
   check(kind+' tick '+sample.tick+': finite physical battle and correct roster',sample.finite&&sample.roster.length===0,JSON.stringify(sample));
  }
  check(kind+': actual weapons and destructible damage',scenario.samples.some(s=>s.rounds>0&&s.damaged>0&&s.wrecks>0));
  check(kind+': production and relief grow the fleet',scenario.samples.some(s=>s.newShips>0&&s.launched.some((n,i)=>n>setup.launched[i]))&&scenario.samples.at(-1).warWave>1);
  // Hash inside the browser so large hull documents do not pass through CDP.
  // The sole excluded value is the existing derived static-query stamp.
  const continuation=await page.evaluate(async()=>{
   const v=vf().__v2,t=vf().__test;
   const normalize=value=>Array.isArray(value)?value.map(normalize):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().filter(k=>k!=='_staticMark').map(k=>[k,normalize(value[k])])):value;
   const fingerprint=async doc=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(normalize(doc)))))).map(n=>n.toString(16).padStart(2,'0')).join('');
   const difference=(a,b,path='$')=>{if(Object.is(a,b))return null;if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const result=difference(a[k],b[k],path+'.'+k);if(result)return result;}return null;}const brief=value=>typeof value==='string'&&value.length>150?value.slice(0,150)+'… ('+value.length+' chars)':value;return{path,a:brief(a),b:brief(b)};};
   const differences=(a,b)=>{const out=[];const visit=(a,b,path)=>{if(out.length>=20||Object.is(a,b))return;if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))visit(a[k],b[k],path+'.'+k);}else out.push(difference(a,b,path));};visit(a,b,'$');return out;};
   t.render();const saved=await v.capture(),config=v.configuration();
   t.step(120);t.render();const control=normalize(await v.capture()),uninterrupted=await fingerprint(control);
   await v.start({...config,edition:'v1',defender:'pirates',attacker:'aurora'});t.pause(true);
   const afterReset=t.steeringKernelStats?.()||null;
   await v.load(saved);const restored=v.configuration(),atLoad=normalize(await v.capture()),loadDifference=difference(normalize(saved),atLoad),loadDifferences=differences(normalize(saved),atLoad);
   const afterLoad=t.steeringKernelStats?.()||null;
   t.step(120);t.render();const replay=normalize(await v.capture()),resumed=await fingerprint(replay);
   const firstPhysical=control.ships.findIndex((s,i)=>s.x!==replay.ships[i]?.x||s.y!==replay.ships[i]?.y),actorInfo=s=>s&&({id:s.id,type:s.type,targetId:s.targetId,groupId:s.groupId,order:s.order,pilot:s.pilot,objective:s.objective,escortId:s.escortId});
   return{uninterrupted,resumed,loadDifference,loadDifferences,difference:difference(control,replay),shipDifferences:differences(control.ships,replay.ships),firstPhysical:{index:firstPhysical,control:actorInfo(control.ships[firstPhysical]),replay:actorInfo(replay.ships[firstPhysical])},edition:restored.edition,defender:restored.defender,attacker:restored.attacker,expectedDefender:config.defender,expectedAttacker:config.attacker,bytes:JSON.stringify(saved).length,finite:t.invariants().finite,roster:t.rosterAudit().mismatches,afterReset,afterLoad};
  });
  scenario.continuation=continuation;
  check(kind+': portable save restores edition and both factions',continuation.edition===(process.env.VF_EDITION||'v3')&&continuation.defender===continuation.expectedDefender&&continuation.attacker===continuation.expectedAttacker);
  check(kind+': complete continuation matches uninterrupted combat',continuation.uninterrupted===continuation.resumed&&continuation.finite&&continuation.roster.length===0,JSON.stringify(continuation));
  if(continuation.afterReset)check(kind+': reset and load release peak packed memory',[continuation.afterReset,continuation.afterLoad].every(s=>s.capacity===0&&s.memoryBytes<131072&&!s.active),JSON.stringify({reset:continuation.afterReset,load:continuation.afterLoad}));
  scenario.backends=await readBackendStatus(page);
  await page.screenshot({path:path.join(os.tmpdir(),filename.replace(/\.json$/,'')+'-'+kind+'.png')});
 }
 check('No page or console errors',errors.length===0,errors.join(' | '));summary('V3 sustained combat');completed=true;
}catch(error){fatalError=String(error);throw error;
}finally{
 evidence.modules=Object.fromEntries(['03-main.js','05-save-codec.js','06-v2-core.js','07-v2-assets.js','09-performance-core.js','10-component-core.js'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(new URL('../modular/js/'+name,import.meta.url))).digest('hex')]));
 evidence.result={fails:reporter.fails,skips:reporter.skips,completed,fatalError};
 fs.writeFileSync(evidencePath(filename),JSON.stringify(evidence,null,2)+'\n');await browser.close();
}
applyExit();
