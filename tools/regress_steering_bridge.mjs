// Exact host packets and full saved state, against the independently served
// accepted reference build. No GPU shader, device physics or hardware throughput claim.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
import {setupSwarmBattle} from './swarm_fixture.mjs';
const baseline=process.env.VF_BASELINE_URL,filename=process.env.VF_EVIDENCE_NAME;
if(!baseline||!filename||!/^[\w-]+\.json$/.test(filename))throw Error('Baseline URL and new evidence name required');
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),{check,summary,applyExit}=reporter;
const evidence={capturedAt:new Date().toISOString(),label:'Software host packet fidelity; GPU shaders/devices unqualified',reference:process.env.VF_BASELINE_COMMIT||'unspecified',browser:await browser.version(),args,cases:[],errors};
let completed=false,fatalError=null;
try{
 for(const edition of ['v1','v2'])for(const count of [1000,2000]){
  const variants={};
  for(const [name,url] of [['baseline',baseline],['candidate',resolveBaseUrl()]]){
   await gotoApp(page,url);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
   await page.evaluate(async edition=>{const v=vf().__v2;await v.start({...v.configuration(),edition,defender:'aegis',attacker:'xenohive',seed:79321,production:false});vf().__test.pause(true);},edition);
   await page.evaluate(setupSwarmBattle,{ships:count});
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
  check(`${edition}/${count}: every host input byte matches the accepted reference`,a.bytes===b.bytes&&a.packet===b.packet,JSON.stringify({actors:b.actors,bytes:b.bytes,packet:b.packet}));
  check(`${edition}/${count}: packet preparation preserves full reference state`,a.state===b.state);
  check(`${edition}/${count}: compiled host steering actually exercised`,b.kernel?.ready&&b.kernel.calls>100&&b.kernel.invalidations===0,JSON.stringify(b.kernel));
  evidence.cases.push({edition,count,variants});
 }
 check('Zero page and console errors',errors.length===0,errors.join(' | '));summary('exact CPU/GPU host bridge');completed=true;
}catch(error){fatalError=String(error);throw error;
}finally{
 evidence.modules=Object.fromEntries(['03-main.js','09-performance-core.js'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(new URL('../modular/js/'+name,import.meta.url))).digest('hex')]));
 evidence.result={fails:reporter.fails,skips:reporter.skips,completed,fatalError};fs.writeFileSync(new URL('./perf_evidence/'+filename,import.meta.url),JSON.stringify(evidence,null,2)+'\n');await browser.close();
}
applyExit();
