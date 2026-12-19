// Full canonical saves, including solver state and RNG, cross the actual Blob worker.
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl} from './harness.mjs';
const serial=v=>JSON.stringify(canonical(v)),canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const directory=process.env.VF_EVIDENCE_DIR||'_scratch/fleet-warfare/worker';fs.mkdirSync(directory,{recursive:true});
const hash=v=>crypto.createHash('sha256').update(typeof v==='string'?v:serial(v)).digest('hex');
const {browser}=await launchBrowser();const report={label:'CPU/WASM Blob-worker parity, not hardware FPS qualification',cases:[],checks:[]};
function check(name){report.checks.push(name);console.log('PASS '+name);}
try{
 const {page,errors}=await openAppPage(browser);await page.setViewport({width:1280,height:800});await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});const appUrl=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl());appUrl.searchParams.set('execution','sync');appUrl.searchParams.set('clean','1');await gotoApp(page,appUrl.href);await waitAppReady(page);
 const ready=await page.evaluate(async transport=>{const rect=document.getElementById('space').getBoundingClientRect(),controls=Object.fromEntries([...document.querySelectorAll('[id]')].map(e=>[e.id,{value:e.value||'',checked:e.checked||false,options:e.options?[...e.options].map(o=>({value:o.value,textContent:o.textContent})):[]} ]));window.__parityWorker=await VFSimulationWorker.create({controls,viewport:{width:rect.width,height:rect.height},search:'?transport='+transport});return __parityWorker.ready;},process.env.VF_FLEET_TRANSPORT||'legacy');
 const requestedTransport=process.env.VF_FLEET_TRANSPORT||'legacy',expectedTransport=requestedTransport.startsWith('packet')?'packet-v3':['legacy-eager','projection-v1','numeric-v1','retained-v1','lanes-v1','packed-v1','assets-v1','projectile-visual-v1'].includes(requestedTransport)?requestedTransport:'legacy';
 assert.equal(ready.transport,expectedTransport);assert.equal(ready.documentAvailable,false);assert.equal(ready.sourceHash,hash(fs.readFileSync('modular/js/03-main.js','utf8')));check('The canonical engine initializes in a real worker without a document');report.sourceHash=ready.sourceHash;report.transport=ready.transport;
 const cases=[['aegis','machine',['frigate','destroyer','cruiser']],['ancients','xenohive',['cruiser','battleship']],['stormglass','loom',['frigate','destroyer','cruiser']],['synod','dominion',['frigate','destroyer','cruiser']],['aegis','machine',['frigate','destroyer','cruiser'],true],['sporehost','conclave',['frigate','destroyer','cruiser'],true],['stormglass','loom',['frigate','destroyer','cruiser'],true]];
 for(const [defender,attacker,types,warfare=false]of cases){
  const initial=await page.evaluate(async({defender,attacker,types,warfare})=>{const g=vf(),config={...g.__v3.configuration(),map:'open-space',seed:54054,defender,attacker,production:false,reinforceDefender:false,reinforceAttacker:false,scene:{version:1,formation:'line',distance:1100,teams:[defender,attacker].map(f=>types.map(type=>({blueprint:g.__shipyard.preset(f,type),count:1})))}};if(warfare){config.rules={...config.rules,format:3,fleetWarfare:'fleet-warfare-v1',effects:'effects-v4',stances:['balanced','defensive']};delete config.rules.hullEndurance;}await g.__v3.start(config);g.__studio.pause(true);await __parityWorker.call('__v3.start',config);await __parityWorker.call('__studio.pause',true);return{main:await g.__v3.capture(),worker:await __parityWorker.capture()};},{defender,attacker,types,warfare});
  assert.equal(serial(initial.main),serial(initial.worker),defender+' initial full save');
  const future=await page.evaluate(async()=>{const g=vf(),advance=await __parityWorker.advance(240);g.__test.step(240);return{main:await g.__v3.capture(),worker:await __parityWorker.capture(),rng:g.__test.rngState(),workerRng:advance.rng};});
  assert.equal(serial(future.main),serial(future.worker),defender+' future full save');assert.equal(future.rng,future.workerRng);check(defender+'/'+attacker+' full save and RNG match through 240 live ticks');report.cases.push({defender,attacker,warfare,ticks:240,sha256:hash(future.main),rng:future.rng});
  const continuation=await page.evaluate(async save=>{await __parityWorker.load(save);await __parityWorker.advance(120);vf().__test.step(120);return{main:await vf().__v3.capture(),worker:await __parityWorker.capture()};},future.main);if(serial(continuation.main)!==serial(continuation.worker)){fs.writeFileSync(path.join(directory,'continuation-main.json'),JSON.stringify(continuation.main));fs.writeFileSync(path.join(directory,'continuation-worker.json'),JSON.stringify(continuation.worker));fs.writeFileSync(path.join(directory,'continuation-checkpoint.json'),JSON.stringify(future.main));assert.fail(defender+'/'+attacker+' restored continuation differs; complete saves retained in '+directory);}assert.equal(serial(continuation.main),serial(continuation.worker),defender+' restored continuation');check(defender+'/'+attacker+' solver and resource restore continue exactly');
 }
 const published=await page.evaluate(async()=>{const before=await __parityWorker.capture(),frame=await __parityWorker.snapshot(),again=await __parityWorker.snapshot();return{before,after:await __parityWorker.capture(),ships:frame.ships.length,stable:frame===again&&frame.ships[0]===again.ships[0],rounds:frame.projectileVisuals?frame.projectileVisuals.count():frame.rounds.length};});assert.equal(serial(published.before),serial(published.after));assert(published.stable&&published.ships>0);check('Transferable presentation snapshots preserve identity and every authoritative field');
 const ordered=await page.evaluate(async()=>{const results=await Promise.all(Array.from({length:12},()=>__parityWorker.advance(1)));vf().__test.step(12);return{ticks:results.map(r=>r.tick),main:await vf().__v3.capture(),worker:await __parityWorker.capture()};});assert(ordered.ticks.every((t,i)=>!i||t===ordered.ticks[i-1]+1));assert.equal(serial(ordered.main),serial(ordered.worker));check('Concurrent commands commit in FIFO order and a capture acts as a barrier');
 const committed=await page.evaluate(async()=>{const w=__parityWorker,before=await w.capture(),[a,barrier,b]=await Promise.all([w.advance(1),w.barrier(),w.advance(1)]);vf().__test.step(2);return{before,a,barrier,b,status:await w.committed(),main:await vf().__v3.capture(),worker:await w.capture()};});
 assert.equal(committed.barrier.tick,committed.a.tick);assert.equal(committed.b.tick,committed.a.tick+1);assert.equal(committed.status.tick,committed.b.tick);assert.equal(committed.status.rng,committed.b.rng);assert.equal(committed.status.paused,true);assert.equal(serial(committed.main),serial(committed.worker));check('Lightweight barriers and committed queries acknowledge exact FIFO tick and RNG state');
 const rejected=await page.evaluate(async()=>{const before=await __parityWorker.capture(),invalid=structuredClone(before);invalid.globals.extras.player.rules.format=999;let rejected=false;try{await __parityWorker.load(invalid);}catch{rejected=true;}return{rejected,before,after:await __parityWorker.capture()};});assert(rejected.rejected);assert.equal(serial(rejected.before),serial(rejected.after));check('Invalid restore rejects atomically without poisoning the command queue');
 const resumeScheduling=await page.evaluate(async()=>{
  const w=__parityWorker;
  await w.call('__studio.pause', false);
  await w.call('play', true);
  await new Promise(r=>setTimeout(r,180));
  const runningTick=(await w.committed()).tick;
  await w.call('__studio.pause', true);
  await new Promise(r=>setTimeout(r,120));
  const pausedTick=(await w.committed()).tick;
  await w.call('__studio.pause', false);
  await new Promise(r=>setTimeout(r,220));
  const resumedTick=(await w.committed()).tick;
  await w.call('play', false);
  return{runningTick,pausedTick,resumedTick};
 });
 assert(resumeScheduling.resumedTick>resumeScheduling.pausedTick,'Generic pause/resume must reschedule the publication pump');
 report.resumeScheduling=resumeScheduling;
 assert.equal(errors.length,0,JSON.stringify(errors));check('No browser errors');report.errors=errors;fs.writeFileSync(path.join(directory,'worker-parity.json'),JSON.stringify(report,null,2)+'\n');
}finally{await browser.close();}
