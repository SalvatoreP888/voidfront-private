// Sampled CPU diagnosis; use uninstrumented paired runs for throughput claims.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,readBackendStatus} from './harness.mjs';
import {setupSwarmBattle} from './swarm_fixture.mjs';
import {setupSustainedBattle} from './sustained_fixture.mjs';
const base=resolveBaseUrl(),kind=process.env.VF_KIND||'swarm';
const ships=Number(process.env.VF_PROFILE_SHIPS||2000),warm=Number(process.env.VF_WARM||180),ticks=Number(process.env.VF_TICKS||180),frames=Number(process.env.VF_FRAMES||10);
const filename=process.env.VF_PROFILE_NAME;
if(!filename||!/^[\w-]+\.json$/.test(filename))throw Error('New VF_PROFILE_NAME required');
if(!['swarm','mixed','militia','capital','machine'].includes(kind))throw Error('Unknown fixture');
const autonomous=process.env.VF_AUTONOMOUS==='1',doctrineOff=process.env.VF_DOCTRINE_OFF==='1';
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser);
try{
 await page.setViewport({width:1280,height:800});await gotoApp(page,base);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 await page.evaluate(async doctrineOff=>{const v=vf().__v3;await v.start({...v.configuration(),rules:{...v.configuration().rules,...(doctrineOff?{doctrine:'classic'}:{})},seed:79321,defender:'aegis',attacker:'xenohive',production:false,reinforceDefender:false,reinforceAttacker:false});vf().__test.pause(true);},doctrineOff);
 const fixture=()=>page.evaluate(kind==='swarm'?setupSwarmBattle:setupSustainedBattle,kind==='swarm'?{ships}:{kind,ships});
 await fixture();await page.evaluate(()=>vf().__test.step(60));const setup=await fixture();
 await page.evaluate(({warm,autonomous,doctrineOff})=>{const t=vf().__test;t.state().options.shakes=false;if(doctrineOff)t.setDoctrineCommitment?.(false);if(autonomous)for(const s of t.state().ships)if(s.alive){s.order=null;s.scan=0;}t.refreshSpatialIndex();t.step(warm);t.perf(true);},{warm,autonomous,doctrineOff});
 const session=await page.createCDPSession();await session.send('Profiler.enable');await session.send('Profiler.setSamplingInterval',{interval:1000});await session.send('Profiler.start');
 const measured=await page.evaluate(({ticks,frames})=>{const t=vf().__test,start=performance.now();t.step(ticks);const simMs=performance.now()-start;t.render();const draw=performance.now();for(let i=0;i<frames;i++)t.render();return{simMsPerTick:simMs/ticks,renderMsPerFrame:(performance.now()-draw)/frames,status:vf().__v3.status(),stages:t.perf(),kernel:t.steeringKernelStats(),contactKernel:vf().__spatial.contactKernel?.stats()||null,pool:t.poolStats(),threatField:t.threatField?.()||null};},{ticks,frames});
 const {profile}=await session.send('Profiler.stop');await session.detach();
 const parents=new Map();for(const n of profile.nodes)for(const c of n.children||[])parents.set(c,n.id);
 const self=new Map(),inclusive=new Map();for(let i=0;i<profile.samples.length;i++){let id=profile.samples[i],ms=profile.timeDeltas[i]/1000;self.set(id,(self.get(id)||0)+ms);while(id){inclusive.set(id,(inclusive.get(id)||0)+ms);id=parents.get(id);}}
 const top=profile.nodes.map(n=>({name:n.callFrame.functionName||'(anonymous)',url:n.callFrame.url,line:n.callFrame.lineNumber+1,selfMs:self.get(n.id)||0,inclusiveMs:inclusive.get(n.id)||0,positions:n.positionTicks||[]})).sort((a,b)=>b.selfMs-a.selfMs).slice(0,70);
 const hash=s=>crypto.createHash('sha256').update(s).digest('hex'),modules={};for(const name of ['03-main.js','09-performance-core.js','10-component-core.js'])modules[name]=hash(await(await fetch(new URL('js/'+name,base))).text());
 const result={capturedAt:new Date().toISOString(),sourceParent:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),label:'Sampled software CPU/Canvas diagnosis; instrumented timings are not throughput evidence',base,browser:await browser.version(),args,viewport:{width:1280,height:800,dpr:1},kind,ships,warm,ticks,frames,autonomous,doctrineOff,setup,measured,top,modules,backends:await readBackendStatus(page),errors,profile};
 const directory=path.resolve(process.env.VF_EVIDENCE_DIR||fileURLToPath(new URL('./perf_evidence/',import.meta.url)));fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(path.join(directory,filename),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({kind,measured,top:top.slice(0,25).map(({positions,url,...v})=>v),errors}));if(errors.length)process.exitCode=1;
}finally{await browser.close();}
