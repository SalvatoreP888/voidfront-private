// Candidate-only diagnosis. CDP samples and instrumented stage timings are
// kept separate from the uninstrumented A/B performance qualification.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,
 selectRenderBackend,resolveBaseUrl,readBackendStatus,createReporter} from './harness.mjs';
import {setupSwarmBattle} from './swarm_fixture.mjs';

const specs={
 'combat-2000':{ships:2000,defender:'aegis',attacker:'xenohive'},
 'exotic-1000':{ships:1000,defender:'stormglass',attacker:'loom'},
 // VF-070 P0: the large tier needs a per-stage/function profile, not only the
 // Step 10 aggregate. Same fixture, same rules, five times the ships.
 'massive-5000':{ships:5000,defender:'aegis',attacker:'xenohive'},
};
const names=(process.env.VF_PROFILE_CASES||Object.keys(specs).join(',')).split(',');
if(names.some(name=>!Object.hasOwn(specs,name)))throw Error('Unknown massive battle profile fixture');
const ticks=Number(process.env.VF_PROFILE_TICKS||120),frames=Number(process.env.VF_PROFILE_FRAMES||120),liveMs=Number(process.env.VF_PROFILE_LIVE_MS||5000);
if([ticks,frames,liveMs].some(n=>!Number.isInteger(n)||n<1)||liveMs>30000)throw Error('Use positive integer workloads and live observation <=30000ms');
const modularDir=fileURLToPath(new URL('../modular/',import.meta.url)),base=resolveBaseUrl(),sources=new Map();
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
for(const directory of ['js','css'])for(const name of fs.readdirSync(path.join(modularDir,directory))){
 if(name.endsWith(directory==='js'?'.js':'.css'))sources.set(directory+'/'+name,fs.readFileSync(path.join(modularDir,directory,name)));
}
sources.set('',fs.readFileSync(path.join(modularDir,'index.html')));
const reporter=createReporter(),{browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser);
await page.setRequestInterception(true);
page.on('request',request=>{const url=new URL(request.url()),baseURL=new URL(base),relative=url.pathname.startsWith(baseURL.pathname)?url.pathname.slice(baseURL.pathname.length):null;
 if(url.origin===baseURL.origin&&sources.has(relative))request.respond({status:200,contentType:relative.endsWith('.js')?'text/javascript':relative.endsWith('.css')?'text/css':'text/html',body:sources.get(relative)});
 else request.continue();
});
const evidence={capturedAt:new Date().toISOString(),label:'Software CPU/Canvas candidate diagnosis; all actors and simulation rules retained',
 browser:await browser.version(),args,viewport:{width:1280,height:800,dpr:1},host:{platform:os.platform(),arch:os.arch(),cpu:os.cpus()[0]?.model,logicalCpus:os.cpus().length},
 workloads:{ticks,renderFrames:frames,warmupTicks:120,cachePrimingTicks:150,independentNavigations:true,liveMs,requestedSimulationSpeed:1},
 reproductionCommand:'CHROME_BIN=/usr/bin/chromium node tools/profile_massive_battle.mjs',
 notes:['CDP sampling is a separate diagnostic and never enters the timing measurements.',
  'Paused render timing draws the minimap each frame; normal running frames use the existing minimap cadence.',
  'Live frame intervals come from headless software rendering and do not establish hardware FPS.',
  'Only the existing derived _staticMark is excluded from complete state fingerprints.'],
 sourceHashes:Object.fromEntries([...sources].map(([key,bytes])=>[key||'index.html',hash(bytes)])),fixtures:{},errors};

async function prepare(spec){
 await page.evaluate(async spec=>{const g=vf(),v=g.__v3,t=g.__test;
  await v.start({...v.configuration(),defender:spec.defender,attacker:spec.attacker,seed:79321,production:false,
   reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,
   rules:{...v.defaultRules(),catastrophe:'catastrophe-v1',exotics:'exotic-v1'}});
  t.pause(true);
 },spec);
 const setup=await page.evaluate(setupSwarmBattle,{ships:spec.ships});
 await page.evaluate(()=>{const t=vf().__test;t.pause(true);Object.assign(t.state().options,{director:false,shakes:false,speed:1});t.step(120);});
 return setup;
}
async function loadPrepared(spec){
 await gotoApp(page,base);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 // Independent navigations give each sample the same real ledger/biter
 // epochs. Prime disposable caches, then reset before the measured battle.
 await prepare(spec);await page.evaluate(()=>{vf().__test.step(30);vf().__test.render();vf().__test.render();});
 return prepare(spec);
}
async function fingerprint(){return page.evaluate(async()=>{const g=vf(),t=g.__test,
 value=VFSaveCodec.capture(t.state(),{rng:t.rngState(),extras:t.__save.getExtra(),wing:g.__wingSupport.stats});
 const normalize=v=>Array.isArray(v)?v.map(normalize):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>k!=='_staticMark').map(k=>[k,normalize(v[k])])):v;
 const text=JSON.stringify(normalize(value)),digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 return{sha256:[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join(''),bytes:text.length,rng:t.rngState()};
});}
async function pixels(){return page.evaluate(async()=>{const out={};for(const id of ['space','map']){const canvas=document.getElementById(id),bytes=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data,digest=await crypto.subtle.digest('SHA-256',bytes);
 out[id]={width:canvas.width,height:canvas.height,sha256:[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('')};}return out;
});}
function summarizeProfile(profile){
 const parents=new Map();for(const n of profile.nodes)for(const child of n.children||[])parents.set(child,n.id);
 const self=new Map(),inclusive=new Map();for(let i=0;i<(profile.samples||[]).length;i++){let id=profile.samples[i],ms=profile.timeDeltas[i]/1000;self.set(id,(self.get(id)||0)+ms);while(id){inclusive.set(id,(inclusive.get(id)||0)+ms);id=parents.get(id);}}
 const rows=profile.nodes.map(n=>({name:n.callFrame.functionName||'(anonymous)',url:n.callFrame.url,line:n.callFrame.lineNumber+1,selfMs:self.get(n.id)||0,inclusiveMs:inclusive.get(n.id)||0}));
 return{sampledDurationMs:(profile.endTime-profile.startTime)/1000,topSelf:rows.toSorted((a,b)=>b.selfMs-a.selfMs).slice(0,35),
  topInclusive:rows.filter(r=>r.url.includes('/js/')).toSorted((a,b)=>b.inclusiveMs-a.inclusiveMs).slice(0,35)};
}
async function sampled(operation){const session=await page.createCDPSession();try{await session.send('Profiler.enable');await session.send('Profiler.setSamplingInterval',{interval:1000});await session.send('Profiler.start');await operation();const {profile}=await session.send('Profiler.stop');return summarizeProfile(profile);}finally{await session.detach();}}
try{
 await page.setViewport({width:1280,height:800});
 for(const name of names){const spec=specs[name],result={spec};evidence.fixtures[name]=result;
  result.setup=await loadPrepared(spec);result.backends=await readBackendStatus(page);
  reporter.check(name+': full requested native ship workload placed',result.setup.ships===spec.ships,JSON.stringify(result.setup));
  result.uninstrumentedTick=await page.evaluate(ticks=>{const t=vf().__test;t.perf(false);const at=performance.now();t.step(ticks);return{ticks,msPerTick:(performance.now()-at)/ticks};},ticks);
  result.tickState=await fingerprint();
  await loadPrepared(spec);await page.evaluate(()=>vf().__test.perf(true));
  result.tickProfile=await sampled(()=>page.evaluate(ticks=>vf().__test.step(ticks),ticks));
  result.tickStages=await page.evaluate(()=>vf().__test.perf());const sampledState=await fingerprint();
  reporter.check(name+': profiling preserves complete material/controller/ordnance/RNG state',sampledState.sha256===result.tickState.sha256,JSON.stringify({reference:result.tickState,sampled:sampledState}));
  await page.evaluate(()=>{vf().__test.perf(false);vf().__test.render();});
  result.renderStateBefore=await fingerprint();result.pixelsBefore=await pixels();
  result.uninstrumentedRender=await page.evaluate(frames=>{const t=vf().__test,at=performance.now();for(let i=0;i<frames;i++)t.render();return{frames,msPerFrame:(performance.now()-at)/frames};},frames);
  result.renderStateAfter=await fingerprint();result.pixelsAfter=await pixels();
  reporter.check(name+': repeated rendering preserves complete state and RNG',result.renderStateBefore.sha256===result.renderStateAfter.sha256);
  reporter.check(name+': repeated rendering preserves battle and minimap pixels',JSON.stringify(result.pixelsBefore)===JSON.stringify(result.pixelsAfter));
  await page.evaluate(()=>vf().__test.perf(true));result.renderProfile=await sampled(()=>page.evaluate(frames=>{for(let i=0;i<frames;i++)vf().__test.render();},frames));
  result.renderStages=await page.evaluate(()=>vf().__test.perf());await page.evaluate(()=>vf().__test.perf(false));
  await loadPrepared(spec);result.liveStartState=await fingerprint();
  result.live=await page.evaluate(async duration=>{const t=vf().__test,intervals=[];t.perf(true);const start=performance.now(),startSim=t.state().sim,startTick=t.state().tick;let previous=null;
   t.pause(false);await new Promise(resolve=>{function observe(now){if(previous!==null)intervals.push(now-previous);previous=now;if(performance.now()-start>=duration){resolve();return;}requestAnimationFrame(observe);}requestAnimationFrame(observe);});
   const wallMs=performance.now()-start,end=t.state();t.pause(true);const stages=t.perf();t.perf(false);
   const sorted=intervals.toSorted((a,b)=>a-b),quantile=p=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*p))]??0;
   return{wallMs,advancedSeconds:end.sim-startSim,advancedTicks:end.tick-startTick,requestedSpeed:end.options.speed,actualSpeed:(end.sim-startSim)/(wallMs/1000),
    intervalCount:intervals.length,intervalsMs:intervals,p50FrameMs:quantile(.5),p95FrameMs:quantile(.95),p99FrameMs:quantile(.99),maxFrameMs:sorted.at(-1)||0,
    averageFrameHz:intervals.length/(intervals.reduce((a,b)=>a+b,0)/1000),framesAbove16_7ms:intervals.filter(n=>n>16.7).length,
    actors:{ships:end.ships.filter(s=>s.alive).length,wrecks:end.wrecks.filter(w=>w.alive).length,rounds:end.rounds.length},stages};
  },liveMs);
  result.liveEndState=await fingerprint();result.invariants=await page.evaluate(()=>vf().__test.invariants());result.roster=await page.evaluate(()=>vf().__test.rosterAudit());
  reporter.check(name+': normal1x simulation advances full fixed ticks',result.live.requestedSpeed===1&&result.live.advancedTicks>0&&Math.abs(result.live.advancedSeconds-result.live.advancedTicks/60)<1e-8,JSON.stringify({wallMs:result.live.wallMs,actualSpeed:result.live.actualSpeed,ticks:result.live.advancedTicks}));
  reporter.check(name+': finite physics, exact roster, live ordnance',result.invariants.finite&&result.roster.mismatches.length===0&&result.live.actors.rounds>0);
  console.log(JSON.stringify({fixture:name,uninstrumentedTick:result.uninstrumentedTick,uninstrumentedRender:result.uninstrumentedRender,tickStages:result.tickStages,
   live:{actualSpeed:result.live.actualSpeed,p50FrameMs:result.live.p50FrameMs,p95FrameMs:result.live.p95FrameMs,actors:result.live.actors},
   tickHotspots:result.tickProfile.topSelf.slice(0,12),renderHotspots:result.renderProfile.topSelf.slice(0,12)}));
 }
 reporter.check('No console or browser errors',errors.length===0,errors.join(' | '));
 reporter.check('Application sources remain identical to immutable profile snapshot',[...sources].every(([key,bytes])=>bytes.equals(fs.readFileSync(path.join(modularDir,key||'index.html')))));
 evidence.result={fails:reporter.fails,skips:reporter.skips};const directory=process.env.VF_EVIDENCE_DIR||'_scratch/vf061/profiling',filename=process.env.VF_EVIDENCE_NAME||'massive-battle-profile.json';
 if(!/^[\w-]+\.json$/.test(filename))throw Error('Use a simple evidence filename');fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(path.join(directory,filename),JSON.stringify(evidence,null,2)+'\n');
 reporter.summary('Massive battle candidate diagnosis');
}finally{await browser.close();}
reporter.applyExit();
