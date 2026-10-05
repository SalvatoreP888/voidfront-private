// Same V2 hulls, pilots, seed, weapons and viewport in both variants. Only the
// disposable query/topology/material kernels change. CPU/Canvas software test.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter,readBackendStatus} from './harness.mjs';
import {setupSwarmBattle} from './swarm_fixture.mjs';
const repeats=Number(process.env.VF_REPEAT||3),ships=Number(process.env.VF_SHIPS||1000),ticks=Number(process.env.VF_TICKS||180);
const candidateFlags=process.env.VF_V2_KERNELS?JSON.parse(process.env.VF_V2_KERNELS):{queryCache:true,topology:true,lazyMaterial:true};
const evidenceName=process.env.VF_EVIDENCE_NAME||'vf043-v2-paired.json';if(!/^[\w-]+\.json$/.test(evidenceName))throw Error('Invalid evidence filename');
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),{check,summary,applyExit}=reporter;
const variants={reference:{flags:{queryCache:false,topology:false,lazyMaterial:false},samples:[]},candidate:{flags:candidateFlags,samples:[]}};
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const normalize=(v,path='')=>Array.isArray(v)?v.map((n,i)=>normalize(n,path+'.'+i)):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>k!=='_staticMark'&&!(path==='.globals.extras.v2'&&k==='engine')).map(k=>[k,normalize(v[k],path+'.'+k)])):v;
const diff=(a,b,path='')=>{if(JSON.stringify(a)===JSON.stringify(b))return null;if(a&&b&&typeof a==='object'&&typeof b==='object')for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const d=diff(a[k],b[k],path+'.'+k);if(d)return d;}return{path,a,b};};
let reference;
try{
 await page.setViewport({width:1280,height:800});
 for(let run=0;run<repeats;run++)for(const name of run%2?['candidate','reference']:['reference','candidate']){
  const variant=variants[name];await gotoApp(page,resolveBaseUrl());await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
  const prepare=async()=>{await page.evaluate(async flags=>{const t=vf().__test,v=vf().__v2;t.pause(true);await v.start({...v.configuration(),edition:'v2',defender:'aegis',attacker:'xenohive',seed:79321,production:false,reinforceDefender:false,reinforceAttacker:false});v.kernels(flags);t.pause(true);},variant.flags);await page.evaluate(setupSwarmBattle,{ships});
   if(process.env.VF_AUTONOMOUS==='1')await page.evaluate(()=>{for(const s of vf().__test.state().ships)if(s.alive){s.order=null;s.scan=0;}vf().__test.refreshSpatialIndex();});};
  await prepare();await page.evaluate(()=>vf().__test.bench(60,2));await prepare();await page.evaluate(()=>vf().__test.perf(true));
  const bench=await page.evaluate(ticks=>vf().__test.bench(ticks,60),ticks),state=normalize(await page.evaluate(()=>vf().__v2.capture()));
  if(!reference)reference=state;const mismatch=diff(reference,state);
  check(name+' sample '+(run+1)+' retains the complete V2 battle',!mismatch,mismatch?JSON.stringify(mismatch).slice(0,600):hash(JSON.stringify(state)));
  const status=await page.evaluate(()=>vf().__v2.status());
  check(name+' sample '+(run+1)+' has finite active combat',await page.evaluate(()=>vf().__test.invariants().finite)&&status.engaged>0&&status.rounds>0,JSON.stringify({ships:status.ships,engaged:status.engaged,visible:status.visible,damaged:status.damaged,rounds:status.rounds}));
  variant.samples.push({...bench,status,stages:await page.evaluate(()=>vf().__test.perf())});variant.fingerprint=hash(JSON.stringify(state));variant.backends=await readBackendStatus(page);
 }
 check('Zero console and page errors',errors.length===0,errors.join(' | '));
 const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];for(const v of Object.values(variants))v.median=Object.fromEntries(['simMsPerTick','renderMsPerFrame','hudMsPerCall'].map(key=>[key,median(v.samples.map(s=>s[key]))]));
 const result={capturedAt:new Date().toISOString(),label:'software CPU/Canvas; no hardware GPU or sustained FPS qualification',browser:await browser.version(),args,viewport:{width:1280,height:800,dpr:1},base:resolveBaseUrl(),fixture:'swarm-battle',ships,seed:79321,autonomous:process.env.VF_AUTONOMOUS==='1',repeats,measuredTicks:ticks,warmupTicks:120,excluded:['derived _staticMark','implementation selector globals.extras.v2.engine'],collidingActors:null,modules:Object.fromEntries(['03-main.js','05-save-codec.js','06-v2-core.js','07-v2-assets.js','08-v2-ui.js'].map(name=>[name,hash(fs.readFileSync(new URL('../modular/js/'+name,import.meta.url)))])),variants,errors,result:{fails:reporter.fails,skips:reporter.skips}};
 fs.writeFileSync(new URL('./perf_evidence/'+evidenceName,import.meta.url),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({reference:variants.reference.median,candidate:variants.candidate.median,simulationGainPercent:(1-variants.candidate.median.simMsPerTick/variants.reference.median.simMsPerTick)*100,evidence:evidenceName}));summary('V2 performance / fidelity');
}finally{await browser.close();}
applyExit();
