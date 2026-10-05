// VF-038: sampled CPU profile, separate from uninstrumented throughput tests.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl} from './harness.mjs';
import {setupSwarmBattle} from './swarm_fixture.mjs';
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser);
const base=resolveBaseUrl();
try{
 await page.setViewport({width:1280,height:800});await gotoApp(page,base);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 await page.evaluate(()=>{vf().__test.pause(true);vf().__test.setPilotMode('tactical');});
 const setup=await page.evaluate(setupSwarmBattle,{ships:Number(process.env.VF_PROFILE_SHIPS||2000)});
 if(process.env.VF_AUTONOMOUS==='1')await page.evaluate(()=>{for(const s of vf().__test.state().ships)s.order=null;});
 await page.evaluate(()=>vf().__test.bench(60,2));
 const session=await page.createCDPSession();await session.send('Profiler.enable');await session.send('Profiler.setSamplingInterval',{interval:1000});await session.send('Profiler.start');
 const bench=await page.evaluate(()=>vf().__test.bench(300,0));const {profile}=await session.send('Profiler.stop');
 const nodes=new Map(profile.nodes.map(n=>[n.id,n]));const parents=new Map();for(const n of profile.nodes)for(const c of n.children||[])parents.set(c,n.id);
 const self=new Map(),inclusive=new Map();for(let i=0;i<profile.samples.length;i++){let id=profile.samples[i],ms=profile.timeDeltas[i]/1000;self.set(id,(self.get(id)||0)+ms);while(id){inclusive.set(id,(inclusive.get(id)||0)+ms);id=parents.get(id);}}
 const top=profile.nodes.map(n=>({name:n.callFrame.functionName||'(anonymous)',url:n.callFrame.url,line:n.callFrame.lineNumber+1,selfMs:self.get(n.id)||0,inclusiveMs:inclusive.get(n.id)||0,positions:n.positionTicks||[]})).sort((a,b)=>b.selfMs-a.selfMs).slice(0,35);
 const cache=await page.evaluate(()=>vf().__test.steeringCacheStats?.()||null);
 const result={capturedAt:new Date().toISOString(),base,browser:await browser.version(),software:true,args,viewport:{width:1280,height:800,dpr:1},setup,bench,cache,autonomous:process.env.VF_AUTONOMOUS==='1',mainSHA256:crypto.createHash('sha256').update(await(await fetch(new URL('js/03-main.js',base))).text()).digest('hex'),top,errors,profile};
 const filename=process.env.VF_PROFILE_NAME||'vf038-baseline-profile.json';if(!/^[\w-]+\.json$/.test(filename))throw new Error('Invalid profile filename');fs.writeFileSync(new URL('./perf_evidence/'+filename,import.meta.url),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({bench,top:top.slice(0,18).map(({positions,url,...v})=>v),errors}));if(errors.length)process.exitCode=1;
}finally{await browser.close();}
