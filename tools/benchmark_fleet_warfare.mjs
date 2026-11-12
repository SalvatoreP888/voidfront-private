// Complete live presentation + real worker progress. No accelerated steps are
// included in the timed window. A fast renderer with a slow worker fails.
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import crypto from 'node:crypto';import {performance} from 'node:perf_hooks';
import {execFileSync} from 'node:child_process';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl,readBackendStatus,probeAdapter} from './harness.mjs';
import {prepareFleetBattle,fleetBenchmarkFixtureVersion} from './fleet_warfare_fixture.mjs';
import {sourceManifest,BrowserTrace,summary as summarize} from './engine_evidence.mjs';
const size=Number(process.env.VF_FLEET_SHIPS||1024),seconds=Number(process.env.VF_FLEET_SECONDS||60),runs=Number(process.env.VF_FLEET_RUNS||1),warmupTicks=Number(process.env.VF_FLEET_WARMUP_TICKS||0),out=process.env.VF_EVIDENCE_DIR||'_scratch/fleet-warfare/presented';
if(![64,128,256,512,1024,2048,4096].includes(size)||!Number.isFinite(seconds)||seconds<10||seconds>1800||!Number.isInteger(runs)||runs<1||runs>20||!Number.isInteger(warmupTicks)||warmupTicks<0||warmupTicks>3600)throw Error('Invalid fleet benchmark settings');
fs.mkdirSync(out,{recursive:true});const protocolTimeoutMs=Math.max(180000,warmupTicks*1000),{browser,args}=await launchBrowser([],{protocolTimeout:protocolTimeoutMs});
function browserMemory(){
 if(os.platform()!=='linux'||!browser.process()?.pid)return null;const parents=new Map(),owned=new Set([browser.process().pid]);
 for(const entry of fs.readdirSync('/proc'))if(/^\d+$/.test(entry))try{const fields=fs.readFileSync('/proc/'+entry+'/stat','utf8').split(')').at(-1).trim().split(/\s+/);parents.set(Number(entry),Number(fields[1]));}catch{}
 for(let changed=true;changed;){changed=false;for(const [pid,parent]of parents)if(owned.has(parent)&&!owned.has(pid)){owned.add(pid);changed=true;}}
 let rssBytes=0,pssBytes=0,processes=0;for(const pid of owned)try{const row=fs.readFileSync('/proc/'+pid+'/smaps_rollup','utf8'),rss=/^Rss:\s+(\d+) kB/m.exec(row),pss=/^Pss:\s+(\d+) kB/m.exec(row);if(rss&&pss){rssBytes+=Number(rss[1])*1024;pssBytes+=Number(pss[1])*1024;processes++;}}catch{}
 return processes?{scope:'Owned browser process tree; RSS double-counts shared pages, PSS apportions them',processes,rssBytes,pssBytes}:null;
}
const report={label:'Full live frames and authoritative worker progress; cloud software cannot qualify the reference laptop',createdAt:new Date().toISOString(),host:{cpu:os.cpus()[0]?.model,platform:os.platform(),arch:os.arch(),memory:os.totalmem()},browser:await browser.version(),args,viewport:{width:1920,height:1080,deviceScaleFactor:1},protocolTimeoutMs,size,seconds,warmupTicks,warmup:'Optional paid fixed ticks outside the timing window; the measured window always uses normal cinematic playback with 60 complete physical ticks per wall second',referenceHardwareQualified:false,cases:[]};
if(os.platform()==='linux'){
 const readLimit=file=>{try{return fs.readFileSync('/sys/fs/cgroup/'+file,'utf8').trim();}catch{return null;}};
 const cpuMax=readLimit('cpu.max'),memoryMax=readLimit('memory.max'),cpuParts=cpuMax?.split(/\s+/);
 report.host.cgroup={cpuMax,memoryMax,cpuQuotaCores:cpuParts?.[0]!=='max'&&Number(cpuParts?.[1])>0?Number(cpuParts[0])/Number(cpuParts[1]):null,memoryLimitBytes:memoryMax&&memoryMax!=='max'?Number(memoryMax):null};
}
report.sampling='Schedule each next sample from actual elapsed wall time; never replay missed sampling deadlines after a blocked callback. The final boundary can be shorter. Frame stalls and all elapsed wall time remain in the measured results.';
report.buildManifest=JSON.parse(fs.readFileSync('tools/build_manifest.json','utf8'));
report.provenance=sourceManifest();report.instrumented=process.env.VF_FLEET_PROFILE==='1'||process.env.VF_FLEET_TRACE==='1';report.fixtureKind=process.env.VF_FLEET_FIXTURE||'mixed';report.quality=process.env.VF_FLEET_QUALITY||'high';
report.fixture={version:fleetBenchmarkFixtureVersion,file:'tools/fleet_warfare_fixture.mjs',sha256:crypto.createHash('sha256').update(fs.readFileSync(new URL('./fleet_warfare_fixture.mjs',import.meta.url))).digest('hex'),layout:'All actors retained; adjacent identical blueprint entries split at the existing 100-ship scene limit. Stock composition, ordered spawning and interleaved firing lanes are unchanged.'};
report.harnessSHA256=crypto.createHash('sha256').update(fs.readFileSync(new URL(import.meta.url))).digest('hex');try{report.commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();report.dirtyWorktree=!!execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim();}catch{report.commit=null;}
const persist=()=>fs.writeFileSync(path.join(out,'benchmark.json'),JSON.stringify(report,null,2)+'\n');
try{for(let run=1;run<=runs;run++){
 const {page,errors}=await openAppPage(browser);await page.setViewport(report.viewport);
 const frameSamples={interval:[],work:[],truncated:false};
 const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl());url.searchParams.set('execution','sync');if(process.env.VF_FLEET_TRANSPORT)url.searchParams.set('transport',process.env.VF_FLEET_TRANSPORT);await gotoApp(page,url.href);await waitAppReady(page);
 const sourceHash=await page.evaluate(()=>VFSimulationCore.sourceHash);if(sourceHash!==report.buildManifest.inputs['modular/js/03-main.js'])throw Error('Rebuild before benchmarking: served engine and manifest disagree.');
 const setup=await page.evaluate(prepareFleetBattle,{size,kind:report.fixtureKind});
 if(setup.ships!==size)throw Error('Benchmark did not deploy the requested physical fleet: '+setup.ships+'/'+size);
 await page.evaluate(quality=>{const g=vf(),s=g.__test.state();for(const b of s.ships){b.order=null;b.scan=0;}s.options.speed=g.__battleTime.recommendedSpeed();g.__presentationQuality.set(quality);const a=g.__v3.status().arena.bounds;g.__v3.visitCamera({x:a.x+a.w/2,y:a.y+a.h/2,z:3});g.__test.refreshSpatialIndex();},report.quality);
 await page.evaluate(()=>vf().__execution.activate());if(warmupTicks)await page.evaluate(async ticks=>{await vf().__execution.advance(ticks);await vf().__execution.barrier();},warmupTicks);const backends=await readBackendStatus(page),adapter=await probeAdapter(page);
 const worker=page.workers()[0],workerMemory=async()=>{try{return worker?await worker.client.send('Runtime.getHeapUsage'):null;}catch{return null;}};
 const trace=process.env.VF_FLEET_TRACE==='1'?new BrowserTrace(await page.createCDPSession(),path.join(out,'run-'+run+'.trace.json')):null;if(trace)await trace.start();
 const drainFrames=async()=>{const values=await page.evaluate(()=>vf().__frameMetrics.drain());for(const k of ['interval','work']){frameSamples[k].push(...values[k]?.values||[]);frameSamples.truncated||=values[k]?.truncated===true;}};
 if(process.env.VF_FLEET_PROFILE==='1'){await worker.client.send('Profiler.enable');await worker.client.send('Profiler.start');report.cpuProfiling=true;}
 const sample=()=>page.evaluate(()=>{const g=vf(),s=g.__test.state(),all=s.ships.concat(s.wrecks),finite=all.every(b=>['x','y','vx','vy','angle'].every(k=>Number.isFinite(b[k])))&&s.rounds.every(p=>['x','y','vx','vy','damage'].every(k=>Number.isFinite(p[k])));return{wall:performance.now(),tick:s.tick,sim:s.sim,clock:g.__battleTime.status(),paused:s.paused,alive:s.ships.filter(s=>s.alive).length,damaged:s.ships.filter(s=>s.alive&&s.vox).length,rounds:s.rounds.length,wrecks:s.wrecks.length,shots:s.ships.reduce((n,s)=>n+(s.componentState?.shots||0),0),finite,heap:performance.memory?.usedJSHeapSize??null,execution:g.__execution.status(),transport:g.__execution.transport(),quality:g.__presentationQuality.status(),physics:g.__physics.status()};});
 const current={run,sourceHash,setup,backends,adapter,errors,samples:[],initial:await sample(),workerHeapInitial:await workerMemory(),browserMemoryInitial:browserMemory(),complete:false};if(!warmupTicks&&current.initial.alive!==size)throw Error('Fresh benchmark must start with every requested ship alive.');report.cases.push(current);persist();
 await page.evaluate(()=>{vf().__frameMetrics.enable(true);vf().__studio.pause(false);});const start=performance.now();
 for(let at=10;at<=seconds;at=Math.min(seconds,Math.max(at+10,(performance.now()-start)/1000+10))){
  await new Promise(resolve=>setTimeout(resolve,Math.max(0,start+at*1000-performance.now())));const s=await sample();s.workerHeap=await workerMemory();s.browserMemory=browserMemory();s.elapsedWallSeconds=(performance.now()-start)/1000;current.samples.push(s);persist();
  console.log(JSON.stringify({run,wall:s.elapsedWallSeconds,tick:s.tick,sim:s.sim,alive:s.alive,rounds:s.rounds,wrecks:s.wrecks,finite:s.finite}));
  await drainFrames();
  if(!s.finite||errors.length||s.execution.lastError||s.paused||s.tick<=(current.samples.length>1?current.samples.at(-2).tick:current.initial.tick))throw Error('Live fleet stopped or became invalid');
  if(at===seconds||(performance.now()-start)/1000>=seconds)break;
 }
 current.wallSeconds=(performance.now()-start)/1000;await page.evaluate(async()=>{vf().__frameMetrics.enable(false);vf().__studio.pause(true);await vf().__execution.barrier();});await drainFrames();current.final=await sample();current.workerHeapFinal=await workerMemory();if(trace)current.trace=await trace.stop();
 if(process.env.VF_FLEET_PROFILE==='1'){const profile=await worker.client.send('Profiler.stop');fs.writeFileSync(path.join(out,'run-'+run+'.cpuprofile'),JSON.stringify(profile.profile));}
 current.frames={label:'Explicit complete game callback intervals; display presentation requires trace feedback',intervalMs:summarize(frameSamples.interval),mainCallbackMs:summarize(frameSamples.work),intervals:frameSamples.interval,truncated:frameSamples.truncated};if(frameSamples.truncated)throw Error('Frame sampling overflow; the run cannot qualify.');
 if(!current.frames.intervalMs.count||!Number.isFinite(current.frames.intervalMs.p95))throw Error('No complete game callback intervals were recorded.');
 current.browserMemoryFinal=browserMemory();const peak=rows=>{const measured=rows.filter(Number.isFinite);return measured.length?Math.max(...measured):null;};current.memory={label:'Sampled JS heaps and browser process tree; sampling does not establish a continuous memory peak',mainPeakSampledBytes:peak([current.initial,...current.samples,current.final].map(s=>s.heap)),workerPeakSampledBytes:peak([current.workerHeapInitial,...current.samples.map(s=>s.workerHeap),current.workerHeapFinal].map(s=>s?.usedSize)),workerBackingPeakSampledBytes:peak([current.workerHeapInitial,...current.samples.map(s=>s.workerHeap),current.workerHeapFinal].map(s=>s?.backingStorageSize)),browserPeakSampledPSSBytes:peak([current.browserMemoryInitial,...current.samples.map(s=>s.browserMemory),current.browserMemoryFinal].map(s=>s?.pssBytes)),browserPeakSampledRSSBytes:peak([current.browserMemoryInitial,...current.samples.map(s=>s.browserMemory),current.browserMemoryFinal].map(s=>s?.rssBytes))};
 current.simulationSeconds=current.final.sim-current.initial.sim;current.simulationRate=current.simulationSeconds/current.wallSeconds;current.missionSeconds=current.simulationSeconds*current.initial.clock.missionSecondsPerModelSecond;current.missionRate=current.missionSeconds/current.wallSeconds;current.physicalTicksPerWallSecond=(current.final.tick-current.initial.tick)/current.wallSeconds;
 current.simulationBudgetPass=current.initial.clock.modelRate===1&&Math.abs(current.physicalTicksPerWallSecond/60-1)<=.01&&Math.abs(current.simulationRate-1)<=.01;
 current.callbackBudgetPass=current.frames.intervalMs.p95<=1000/60;
 current.presentedBudgetPass=current.trace?.presentationSupported===true&&current.trace.presentedIntervalsMs.p95<=1000/60;
 current.performancePass=current.simulationBudgetPass&&current.presentedBudgetPass;current.complete=true;current.qualifyingStabilityDuration=size===2048&&current.wallSeconds>=900;
 await page.screenshot({path:path.join(out,'run-'+run+'-late.png')});current.backendsAfter=await readBackendStatus(page);persist();await page.close();
 }}catch(error){report.failure=error.stack;persist();throw error;}finally{await browser.close();persist();}
