// Exact host packets and full saved state against an ordered reference path.
// No GPU shader, device physics or hardware throughput claim.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {evidencePath,launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
import {setupSwarmBattle} from './swarm_fixture.mjs';
const baseline=process.env.VF_BASELINE_URL,filename=process.env.VF_EVIDENCE_NAME;
if(!baseline||!filename||!/^[\w-]+\.json$/.test(filename))throw Error('Baseline URL and new evidence name required');
const editions=(process.env.VF_EDITIONS||'v3').split(',');
const compactOff=process.env.VF_COMPACT_OFF==='1';
if(!editions.every(e=>['v1','v2','v3'].includes(e)))throw Error('Invalid host packet editions');
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),{check,summary,applyExit}=reporter;
if(process.env.VF_BASELINE_WASM_OFF==='1')await page.evaluateOnNewDocument(url=>{if(location.href===url)window.WebAssembly=undefined;},new URL(baseline).href);
const evidence={capturedAt:new Date().toISOString(),label:'Software host packet fidelity; GPU shaders/devices unqualified',reference:process.env.VF_BASELINE_COMMIT||'unspecified',editions,compactOff,baselineWasmOff:process.env.VF_BASELINE_WASM_OFF==='1',browser:await browser.version(),args,cases:[],errors};
let completed=false,fatalError=null;
try{
 for(const edition of editions)for(const count of [1000,2000]){
  const variants={};
  for(const [name,url] of [['baseline',baseline],['candidate',resolveBaseUrl()]]){
   await gotoApp(page,url);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
   await page.evaluate(async edition=>{const v=vf().__v2;await v.start({...v.configuration(),edition,defender:'aegis',attacker:'xenohive',seed:79321,production:false});vf().__test.pause(true);},edition);
   await page.evaluate(setupSwarmBattle,{ships:count,compactOff});
   const fighterRules=await page.evaluate(()=>{const r=vf(),t=r.__test,e=t.__save.getExtra();return{runtime:typeof t.compactFighters==='function',edition:e.v2?.edition??null,rule:r.__v2.rules().compactFighters??null,marker:e.v2?.compactFighters??null};});
   const fighterMarker=fighterRules.runtime&&fighterRules.edition==='v3'&&!compactOff?'compact-fighters-v1':null;
   check(`${edition}/${count} ${name}: effective fighter rules match the packet fixture`,fighterRules.rule===fighterMarker&&fighterRules.marker===fighterMarker,JSON.stringify({compactOff,...fighterRules}));
   variants[name]=await page.evaluate(async()=>{
    const t=vf().__test;t.step(120);t.setPilotMode('tactical');
    // Force each live host steering record to be computed in this packet so
    // the test cannot pass using only retained AI velocities.
    for(const s of t.state().ships)if(s.alive)s.aiVel=null;
    const jobs=t.state().ships.filter(s=>s.alive).map(s=>t.prepareComputeRecord(s));
    const packed=t.packComputeRecords(jobs);
    const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',value))).map(x=>x.toString(16).padStart(2,'0')).join('');
    const normalize=v=>Array.isArray(v)?v.map(normalize):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>k!=='_staticMark').map(k=>[k,normalize(v[k])])):v;
    return{actors:jobs.length,bytes:packed.byteLength,packet:await hash(new Uint8Array(packed.buffer,packed.byteOffset,packed.byteLength)),state:await hash(new TextEncoder().encode(JSON.stringify(normalize(await vf().__v2.capture())))),kernel:t.steeringKernelStats?.()||null};
   });
  }
  const a=variants.baseline,b=variants.candidate;
  check(`${edition}/${count}: every host input byte matches the ordered reference`,a.bytes===b.bytes&&a.packet===b.packet,JSON.stringify({actors:b.actors,bytes:b.bytes,packet:b.packet}));
  check(`${edition}/${count}: packet preparation preserves full reference state`,a.state===b.state);
  check(`${edition}/${count}: compiled host steering actually exercised`,b.kernel?.ready&&b.kernel.calls>100&&b.kernel.invalidations===0,JSON.stringify(b.kernel));
  evidence.cases.push({edition,count,variants});
 }
 check('Zero page and console errors',errors.length===0,errors.join(' | '));summary('exact CPU/GPU host bridge');completed=true;
}catch(error){fatalError=error.stack||String(error);throw error;
}finally{
 evidence.modules=Object.fromEntries(['03-main.js','09-performance-core.js','10-component-core.js'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(new URL('../modular/js/'+name,import.meta.url))).digest('hex')]));
 evidence.result={fails:reporter.fails,skips:reporter.skips,completed,fatalError};fs.writeFileSync(evidencePath(filename),JSON.stringify(evidence,null,2)+'\n');await browser.close();
}
applyExit();
