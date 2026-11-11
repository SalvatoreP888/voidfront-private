// Complete live presentation + real worker progress. No accelerated steps are
// included in the timed window. A fast renderer with a slow worker fails.
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import crypto from 'node:crypto';import {performance} from 'node:perf_hooks';
import {execFileSync} from 'node:child_process';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl,readBackendStatus,probeAdapter} from './harness.mjs';
import {prepareFleetBattle} from './fleet_warfare_fixture.mjs';
const size=Number(process.env.VF_FLEET_SHIPS||1024),seconds=Number(process.env.VF_FLEET_SECONDS||60),runs=Number(process.env.VF_FLEET_RUNS||1),warmupTicks=Number(process.env.VF_FLEET_WARMUP_TICKS||0),out=process.env.VF_EVIDENCE_DIR||'_scratch/fleet-warfare/presented';
if(![1024,2048].includes(size)||!Number.isFinite(seconds)||seconds<10||seconds>1800||!Number.isInteger(runs)||runs<1||runs>2||!Number.isInteger(warmupTicks)||warmupTicks<0||warmupTicks>3600)throw Error('Invalid fleet benchmark settings');
fs.mkdirSync(out,{recursive:true});const {browser,args}=await launchBrowser();
function browserMemory(){
 if(os.platform()!=='linux'||!browser.process()?.pid)return null;const parents=new Map(),owned=new Set([browser.process().pid]);
 for(const entry of fs.readdirSync('/proc'))if(/^\d+$/.test(entry))try{const fields=fs.readFileSync('/proc/'+entry+'/stat','utf8').split(')').at(-1).trim().split(/\s+/);parents.set(Number(entry),Number(fields[1]));}catch{}
 for(let changed=true;changed;){changed=false;for(const [pid,parent]of parents)if(owned.has(parent)&&!owned.has(pid)){owned.add(pid);changed=true;}}
 let rssBytes=0,pssBytes=0,processes=0;for(const pid of owned)try{const row=fs.readFileSync('/proc/'+pid+'/smaps_rollup','utf8'),rss=/^Rss:\s+(\d+) kB/m.exec(row),pss=/^Pss:\s+(\d+) kB/m.exec(row);if(rss&&pss){rssBytes+=Number(rss[1])*1024;pssBytes+=Number(pss[1])*1024;processes++;}}catch{}
 return processes?{scope:'Owned browser process tree; RSS double-counts shared pages, PSS apportions them',processes,rssBytes,pssBytes}:null;
}
const report={label:'Full live frames and authoritative worker progress; cloud software cannot qualify the reference laptop',createdAt:new Date().toISOString(),host:{cpu:os.cpus()[0]?.model,platform:os.platform(),arch:os.arch(),memory:os.totalmem()},browser:await browser.version(),args,viewport:{width:1920,height:1080,deviceScaleFactor:1},size,seconds,warmupTicks,warmup:'Optional paid fixed ticks outside the timing window; the measured window always uses normal live 1x execution',referenceHardwareQualified:false,cases:[]};
report.buildManifest=JSON.parse(fs.readFileSync('tools/build_manifest.json','utf8'));
report.harnessSHA256=crypto.createHash('sha256').update(fs.readFileSync(new URL(import.meta.url))).digest('hex');try{report.commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();report.dirtyWorktree=!!execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim();}catch{report.commit=null;}
const persist=()=>fs.writeFileSync(path.join(out,'benchmark.json'),JSON.stringify(report,null,2)+'\n');
try{for(let run=1;run<=runs;run++){
 const {page,errors}=await openAppPage(browser);await page.setViewport(report.viewport);
 await page.evaluateOnNewDocument(()=>{const original=requestAnimationFrame;globalThis.__fleetFrameProbe={enabled:false,last:null,intervals:[],work:[]};globalThis.requestAnimationFrame=callback=>original.call(globalThis,time=>{if(callback.name!=='frame')return callback(time);const p=__fleetFrameProbe,at=performance.now();if(p.enabled&&p.last!==null)p.intervals.push(time-p.last);if(p.enabled)p.last=time;try{return callback(time);}finally{if(p.enabled)p.work.push(performance.now()-at);}});});
 const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl());url.searchParams.set('execution','sync');await gotoApp(page,url.href);await waitAppReady(page);
 const setup=await page.evaluate(prepareFleetBattle,size);
 await page.evaluate(()=>{const g=vf(),s=g.__test.state();for(const b of s.ships){b.order=null;b.scan=0;}s.options.speed=1;g.__presentationQuality.set('auto');const a=g.__v3.status().arena.bounds;g.__v3.visitCamera({x:a.x+a.w/2,y:a.y+a.h/2,z:3});g.__test.refreshSpatialIndex();});
 await page.evaluate(()=>vf().__execution.activate());if(warmupTicks)await page.evaluate(async ticks=>{await vf().__execution.advance(ticks);await vf().__execution.barrier();},warmupTicks);const backends=await readBackendStatus(page),adapter=await probeAdapter(page);
 const worker=page.workers()[0],workerMemory=async()=>{try{return worker?await worker.client.send('Runtime.getHeapUsage'):null;}catch{return null;}};
 if(process.env.VF_FLEET_PROFILE==='1'){await worker.client.send('Profiler.enable');await worker.client.send('Profiler.start');report.cpuProfiling=true;}
 const sample=()=>page.evaluate(()=>{const g=vf(),s=g.__test.state(),all=s.ships.concat(s.wrecks),finite=all.every(b=>!b.alive||['x','y','vx','vy','angle'].every(k=>Number.isFinite(b[k])))&&s.rounds.every(p=>['x','y','vx','vy','damage'].every(k=>Number.isFinite(p[k])));return{wall:performance.now(),tick:s.tick,sim:s.sim,paused:s.paused,alive:s.ships.filter(s=>s.alive).length,damaged:s.ships.filter(s=>s.alive&&s.vox).length,rounds:s.rounds.length,wrecks:s.wrecks.length,shots:s.ships.reduce((n,s)=>n+(s.componentState?.shots||0),0),finite,heap:performance.memory?.usedJSHeapSize??null,execution:g.__execution.status(),transport:g.__execution.transport(),quality:g.__presentationQuality.status(),physics:g.__physics.status()};});
 const current={run,setup,backends,adapter,errors,samples:[],initial:await sample(),workerHeapInitial:await workerMemory(),browserMemoryInitial:browserMemory(),complete:false};report.cases.push(current);persist();
 await page.evaluate(()=>{__fleetFrameProbe.enabled=true;vf().__studio.pause(false);});const start=performance.now();
 for(let at=10;at<=seconds;at=Math.min(seconds,at+10)){
  await new Promise(resolve=>setTimeout(resolve,Math.max(0,start+at*1000-performance.now())));const s=await sample();s.workerHeap=await workerMemory();s.browserMemory=browserMemory();s.elapsedWallSeconds=(performance.now()-start)/1000;current.samples.push(s);persist();
  console.log(JSON.stringify({run,wall:s.elapsedWallSeconds,tick:s.tick,sim:s.sim,alive:s.alive,rounds:s.rounds,wrecks:s.wrecks,finite:s.finite}));
  if(!s.finite||errors.length||s.execution.lastError||s.paused||s.tick<=(current.samples.length>1?current.samples.at(-2).tick:current.initial.tick))throw Error('Live fleet stopped or became invalid');
  if(at===seconds)break;
 }
 current.wallSeconds=(performance.now()-start)/1000;await page.evaluate(async()=>{__fleetFrameProbe.enabled=false;vf().__studio.pause(true);await vf().__execution.barrier();});current.final=await sample();current.workerHeapFinal=await workerMemory();
 if(process.env.VF_FLEET_PROFILE==='1'){const profile=await worker.client.send('Profiler.stop');fs.writeFileSync(path.join(out,'run-'+run+'.cpuprofile'),JSON.stringify(profile.profile));}
 current.frames=await page.evaluate(()=>{const p=__fleetFrameProbe,summary=a=>{const b=a.slice().sort((a,b)=>a-b);return{count:b.length,median:b[Math.floor(b.length*.5)]??null,p95:b[Math.floor(b.length*.95)]??null,max:b.at(-1)??null,missedBudgets:b.filter(n=>n>1000/60+.05).length};};return{intervalMs:summary(p.intervals),mainCallbackMs:summary(p.work),intervals:p.intervals};});
 current.browserMemoryFinal=browserMemory();const peak=rows=>{const measured=rows.filter(Number.isFinite);return measured.length?Math.max(...measured):null;};current.memory={label:'Sampled JS heaps and browser process tree; sampling does not establish a continuous memory peak',mainPeakSampledBytes:peak([current.initial,...current.samples,current.final].map(s=>s.heap)),workerPeakSampledBytes:peak([current.workerHeapInitial,...current.samples.map(s=>s.workerHeap),current.workerHeapFinal].map(s=>s?.usedSize)),workerBackingPeakSampledBytes:peak([current.workerHeapInitial,...current.samples.map(s=>s.workerHeap),current.workerHeapFinal].map(s=>s?.backingStorageSize)),browserPeakSampledPSSBytes:peak([current.browserMemoryInitial,...current.samples.map(s=>s.browserMemory),current.browserMemoryFinal].map(s=>s?.pssBytes)),browserPeakSampledRSSBytes:peak([current.browserMemoryInitial,...current.samples.map(s=>s.browserMemory),current.browserMemoryFinal].map(s=>s?.rssBytes))};
 current.simulationSeconds=current.final.sim-current.initial.sim;current.simulationRate=current.simulationSeconds/current.wallSeconds;current.performancePass=current.frames.intervalMs.p95<=1000/60&&Math.abs(current.simulationRate-1)<=.01;current.complete=true;current.qualifyingStabilityDuration=size===2048&&current.wallSeconds>=900;
 await page.screenshot({path:path.join(out,'run-'+run+'-late.png')});current.backendsAfter=await readBackendStatus(page);persist();await page.close();
 }}catch(error){report.failure=error.stack;persist();throw error;}finally{await browser.close();persist();}
