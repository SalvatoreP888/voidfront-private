// VF-038: investigate sustained timing variability at one fixed busy checkpoint.
// Restore identical accepted saved input on fresh pages; measure five alternating
// unprofiled pairs. Loaded-arm parity is not uninterrupted-vs-loaded equivalence.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
import {setupSustainedBattle} from './sustained_fixture.mjs';
const baseline=process.env.VF_BASELINE_URL;if(!baseline)throw new Error('VF_BASELINE_URL required');
const evidenceName=process.env.VF_EVIDENCE_NAME||'vf038-busy-checkpoint.json';if(!/^[\w-]+\.json$/.test(evidenceName))throw Error('Invalid evidence filename');
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),{check,summary,applyExit}=createReporter();
const codec=fs.readFileSync(new URL('../modular/js/05-save-codec.js',import.meta.url),'utf8');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const variants={baseline:{url:baseline,samples:[]},candidate:{url:resolveBaseUrl(),samples:[]}};
async function open(url){await gotoApp(page,url);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));await page.evaluate(codec);}
let result;
try{
 await page.setViewport({width:1280,height:800});await open(baseline);await page.evaluate(()=>vf().__test.setPilotMode('tactical'));await page.evaluate(setupSustainedBattle,{kind:'mixed'});
 const snapshot=await page.evaluate(()=>{
  const t=vf().__test;t.step(600);for(const s of t.state().ships)if(s.alive)s.order=null;t.step(600);
  const st=t.state(),ship=st.ships.find(s=>s.alive&&!s.transit&&s.r>=20);if(ship){const target=st.systems[(ship.systemId+1)%3];t.select(ship.id);t.orderAt(target.x+3000,target.y+2500);}t.step(600);
  const doc=VFSaveCodec.capture(t.state(),{rng:t.rngState(),extras:t.__save.getExtra(),wing:vf().__wingSupport.stats});return{bytes:VFSaveCodec.encode(doc),tick:doc.savedAt.tick,ships:doc.ships.length,rounds:doc.rounds.length,wrecks:doc.wrecks.length};
 });
 check('Busy checkpoint includes substantial live combat / wreckage',snapshot.tick===1800&&snapshot.rounds>500&&snapshot.wrecks>1000,JSON.stringify({...snapshot,bytes:snapshot.bytes.length}));
 let reference;
 for(let run=0;run<5;run++)for(const key of run%2?['candidate','baseline']:['baseline','candidate']){
  const v=variants[key];await open(v.url);
  const load=await page.evaluate(bytes=>{const t=vf().__test;document.getElementById('reset').click();t.pause(true);return VFSaveCodec.apply(VFSaveCodec.decode(bytes),t.state(),{def:(team,type)=>vf().__triad.definition(team,type),updateMass:s=>t.updateMassProperties(s),refreshSpatial:()=>t.refreshSpatialIndex(),access:t.__save,stores:{wing:vf().__wingSupport.stats}});},snapshot.bytes);
  check(`${key} ${run+1}: restored identical input counts`,load.ships===snapshot.ships&&load.rounds===snapshot.rounds&&load.wrecks===snapshot.wrecks,JSON.stringify(load));
  const bench=await page.evaluate(()=>vf().__test.bench(180,60));
  const state=await page.evaluate(async()=>{
   const t=vf().__test,doc=VFSaveCodec.capture(t.state(),{rng:t.rngState(),extras:t.__save.getExtra(),wing:vf().__wingSupport.stats});
   const normalize=v=>Array.isArray(v)?v.map(normalize):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>k!=='_staticMark').map(k=>[k,normalize(v[k])])):v;
   return{fingerprint:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(normalize(doc)))))).map(n=>n.toString(16).padStart(2,'0')).join(''),finite:t.invariants().finite,roster:t.rosterAudit().mismatches};
  });reference??=state.fingerprint;
  check(`${key} ${run+1}: exact full-state parity / finite / roster`,state.fingerprint===reference&&state.finite&&state.roster.length===0,JSON.stringify({...bench,...state}));
  v.samples.push({...bench,fingerprint:state.fingerprint});v.mainSHA256=hash(await(await fetch(new URL('js/03-main.js',v.url))).text());
 }
 const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];for(const v of Object.values(variants))v.median=Object.fromEntries(['simMsPerTick','renderMsPerFrame','hudMsPerCall'].map(k=>[k,median(v.samples.map(s=>s[k]))]));
 result={capturedAt:new Date().toISOString(),baselineCommit:process.env.VF_BASELINE_COMMIT||'unspecified',candidateCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirtyWorktree:!!execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),browser:await browser.version(),software:true,args,viewport:{width:1280,height:800,dpr:1},fixture:'loaded mixed battle at tick 1800',snapshot:{...snapshot,bytes:snapshot.bytes.length,SHA256:hash(snapshot.bytes)},warmupTicks:120,timedTicks:180,repeats:5,variants,errors};
 check('No console/page errors',errors.length===0,errors.join(' | '));console.log(JSON.stringify({baseline:variants.baseline.median,candidate:variants.candidate.median}));summary('busy checkpoint / fidelity');
}finally{if(result)fs.writeFileSync(new URL('./perf_evidence/'+evidenceName,import.meta.url),JSON.stringify(result,null,2)+'\n');await browser.close();}
applyExit();
