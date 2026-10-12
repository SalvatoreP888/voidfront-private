// Real wall-clock soak through the player's requestAnimationFrame simulation.
// No actor caps or accelerated steps during the soak. Continuation steps occur
// afterwards, paused, and are explicitly excluded from its elapsed duration.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,readBackendStatus,createReporter} from './harness.mjs';
import {setupSustainedBattle} from './sustained_fixture.mjs';

const seconds=Number(process.env.VF_SOAK_SECONDS||900),windowSeconds=Number(process.env.VF_SOAK_WINDOW_SECONDS||30);
const ships=Number(process.env.VF_SOAK_SHIPS||2000),kind=process.env.VF_SOAK_KIND||'mixed';
const defender=process.env.VF_SOAK_DEFENDER,attacker=process.env.VF_SOAK_ATTACKER,explicitFactions=defender!==undefined||attacker!==undefined;
if([defender,attacker].some(k=>k!==undefined&&!/^[a-z][a-z0-9-]*$/.test(k)))throw Error('Invalid soak faction key');
const output=path.resolve(process.env.VF_SOAK_OUTPUT||path.join(process.env.VF_EVIDENCE_DIR||os.tmpdir(),'vf057-battle-soak.json'));
const source=process.env.VF_SOURCE_COMMIT||null,base=resolveBaseUrl();
if(!Number.isInteger(seconds)||seconds<30||seconds>1800||!Number.isInteger(windowSeconds)||windowSeconds<5||windowSeconds>30||seconds%windowSeconds||!Number.isInteger(ships)||ships<62||ships%2||!['mixed','militia','capital','machine','veyra'].includes(kind)||source&&!/^[a-f0-9]{40}$/.test(source))throw Error('Invalid soak configuration');
if(fs.existsSync(output))throw Error('Refusing to overwrite an existing soak report: '+output);
// The served freeze can contain fewer modules than this working tree. Discover
// its actual script list instead of accidentally hashing candidate-only files.
const entry=await fetch(base);if(!entry.ok)throw Error('Cannot read served application');
const entryText=await entry.text(),entryHash=crypto.createHash('sha256').update(entryText).digest('hex');
const names=[...new Set([...entryText.matchAll(/<script\b[^>]*\bsrc=["']js\/([^"']+\.js)["']/g)].map(m=>m[1]))].sort();
if(!names.includes('03-main.js'))throw Error('Expected a served modular application');
const moduleHashes=async()=>Object.fromEntries(await Promise.all(names.map(async name=>{const response=await fetch(new URL('js/'+name,base));if(!response.ok)throw Error('Cannot hash served module '+name);return[name,crypto.createHash('sha256').update(await response.text()).digest('hex')];})));
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser);
const reporter=createReporter(),{check,summary,applyExit}=reporter;
const evidence={capturedAt:new Date().toISOString(),label:'Software CPU/Canvas, real wall-clock RAF soak; instrumented windows are diagnostic, not paired throughput or hardware FPS evidence',sourceCommit:source,base,entrySHA256:entryHash,browser:await browser.version(),args,viewport:{width:1280,height:800,dpr:1},kind,requestedFactions:{defender:defender??null,attacker:attacker??null},initialShips:ships,requestedWallSeconds:seconds,windowSeconds,qualifyingWallDuration:seconds>=900,samples:[],errors,result:{completed:false}};
const persist=()=>{fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(evidence,null,2)+'\n');};
let soakStart=0,fatal=null;
try{
 evidence.modules=await moduleHashes();
 await page.setViewport({width:1280,height:800});await gotoApp(page,base);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 await page.evaluate(async()=>{const v=vf().__v3;await v.start({...v.configuration(),seed:79321,production:true,reinforceDefender:true,reinforceAttacker:true});vf().__test.pause(true);});
 evidence.setup=await page.evaluate(setupSustainedBattle,{kind,ships,...(defender===undefined?{}:{defender}),...(attacker===undefined?{}:{attacker})});
 evidence.configuration=await page.evaluate(()=>vf().__v3.configuration());
 await page.evaluate(()=>{const t=vf().__test;for(const s of t.state().ships)if(s.alive){s.order=null;s.scan=0;}t.refreshSpatialIndex();t.perf(true);});
 evidence.backends=await readBackendStatus(page);
 check('Requested legal ships fight in all three systems with unchanged production and relief',evidence.setup.ships===ships&&evidence.setup.perSystem.every(n=>n>0)&&evidence.setup.production&&evidence.setup.reinforce);
 check('Requested software CPU and Canvas backends are active',evidence.backends.compute?.active==='cpu'&&evidence.backends.graphics?.active==='canvas',JSON.stringify(evidence.backends));
 if(explicitFactions)check('Explicit soak factions use actual native fleets, saved new rules and unchanged independent reinforcement switches',(!defender||evidence.setup.factions[0]===defender)&&(!attacker||evidence.setup.factions[1]===attacker)&&evidence.setup.native&&evidence.setup.reinforcements.every(Boolean)&&(['synod','dominion','freeworlds','sporehost','conclave'].some(k=>evidence.setup.factions.includes(k))?evidence.setup.rules.sciFi==='sci-fi-v1':true),JSON.stringify({factions:evidence.setup.factions,rules:evidence.setup.rules,reinforcements:evidence.setup.reinforcements,native:evidence.setup.native}));
 // Each sample retains only bounded numeric summaries. The recorder itself
 // has a 512-value ring per stage; reset it at the start of every window.
 const sample=()=>page.evaluate(maxInitialId=>{
  const started=performance.now(),t=vf().__test,st=t.state(),status=vf().__v3.status();
  let finite=true,newShips=0,maxId=maxInitialId,active=0;
  const perSystem=st.systems.map(()=>({ships:0,engaged:0,damaged:0,capitals:0})),teams=[0,0];
  for(const s of st.ships){if(!s.alive)continue;active++;maxId=Math.max(maxId,s.id);if(s.id>maxInitialId)newShips++;teams[s.team]++;finite=finite&&['x','y','vx','vy','angle','hp'].every(k=>Number.isFinite(s[k]));const sys=perSystem[s.systemId];if(sys){sys.ships++;if(s.target)sys.engaged++;if(s.vox)sys.damaged++;if(s.r>=20)sys.capitals++;}}
  for(const p of st.rounds)finite=finite&&['x','y','vx','vy'].every(k=>Number.isFinite(p[k]));
  for(const w of st.wrecks)finite=finite&&['x','y','vx','vy'].every(k=>Number.isFinite(w[k]));
  const roster=t.rosterAudit(),stages=t.perf(),kernel=t.steeringKernelStats(),contactKernel=vf().__spatial.contactKernel.stats();
  let sciFi=null;if(vf().__sciFi?.enabled()){const state=vf().__sciFi.state(),groups={freeworlds:['decoys','disruptions'],sporehost:['colonies','residues','tendons'],conclave:['links','boarding','adaptations','drones','launchers']},active=Object.fromEntries(Object.entries(groups).map(([key,names])=>[key,Object.fromEntries(names.map(name=>[name,state[key][name].length]))]));sciFi={version:state.version,active,counters:{sporehost:{...state.sporehost.counters},conclave:{...state.conclave.counters}},droneRoles:state.conclave.drones.reduce((n,d)=>{n[d.role]=(n[d.role]||0)+1;return n;},{}),physicalAuxiliaryCount:st.ships.filter(s=>s.alive&&(s.sciFiDrone||s.sciFiDecoy)).length,physicalAuxiliary:st.ships.filter(s=>s.alive&&(s.sciFiDrone||s.sciFiDecoy)).slice(0,8).map(s=>({id:s.id,type:s.type,faction:s.factionKey,drone:s.sciFiDrone===true,decoy:s.sciFiDecoy===true})),signatureRounds:st.rounds.filter(p=>p.sciFi).reduce((n,p)=>{n[p.sciFi.kind]=(n[p.sciFi.kind]||0)+1;return n;},{})};}
  t.perf(true);
  return{...(sciFi?{sciFi}:{}),browserWallMs:performance.now(),simSeconds:st.sim,tick:st.tick,paused:st.paused,ships:active,teams,perSystem,rounds:status.rounds,wrecks:status.wrecks,chips:st.chips.length,damaged:status.damaged,engaged:status.engaged,newShips,maxId,launched:st.launched.slice(),warWave:st.warWave,kills:st.kills.slice(),finite,rosterMismatches:roster.mismatches,heapBytes:performance.memory?.usedJSHeapSize??null,stages,kernel,contactKernel,pool:t.poolStats(),threatField:t.threatField(),samplingMs:performance.now()-started};
 },evidence.setup.maxInitialId);
 evidence.initial=await sample();
 await page.evaluate(()=>vf().__test.pause(false));
 soakStart=performance.now();let previous=evidence.initial,noProgress=0;
 for(let index=0;index<seconds/windowSeconds;index++){
  const target=soakStart+(index+1)*windowSeconds*1000;
  await new Promise(resolve=>setTimeout(resolve,Math.max(0,target-performance.now())));
  const current=await sample(),wallSeconds=(performance.now()-soakStart)/1000;
  current.window=index+1;current.wallSeconds=wallSeconds;current.deltaTicks=current.tick-previous.tick;current.deltaSimSeconds=current.simSeconds-previous.simSeconds;
  current.windowWallSeconds=index?wallSeconds-evidence.samples.at(-1).wallSeconds:wallSeconds;
  current.simulationRate=current.deltaSimSeconds/current.windowWallSeconds;
  current.stageMeanMs=Object.fromEntries(Object.entries(current.stages.stages||{}).filter(([,s])=>s.count>0).map(([name,s])=>[name,s.totalMs/s.count]));
  evidence.samples.push(current);previous=current;
  noProgress=current.deltaTicks>0?0:noProgress+1;
  check('Window '+current.window+': live finite simulation and exact roster',!current.paused&&current.finite&&!current.rosterMismatches.length,JSON.stringify({tick:current.tick,finite:current.finite,paused:current.paused,roster:current.rosterMismatches}));
  check('Window '+current.window+': native kernels have no unexplained fallback',current.kernel.ready&&current.kernel.invalidations===0&&current.contactKernel.ready&&current.contactKernel.invalidations===0&&current.contactKernel.stageFallbacks===0,JSON.stringify({steering:current.kernel.reason,contacts:current.contactKernel.reason}));
  if(errors.length||noProgress>=2||!current.finite||current.rosterMismatches.length||current.paused)throw Error('Soak stopped: console error, frozen simulation, non-finite actor, roster mismatch, or unexpected pause');
  persist();console.log(JSON.stringify({window:current.window,wallSeconds:+wallSeconds.toFixed(1),simulationSeconds:+current.simSeconds.toFixed(2),ships:current.ships,rounds:current.rounds,wrecks:current.wrecks,heapBytes:current.heapBytes,rate:+current.simulationRate.toFixed(3)}));
 }
 await page.evaluate(()=>vf().__test.pause(true));
 evidence.actualWallSeconds=(performance.now()-soakStart)/1000;evidence.actualSimulationSeconds=evidence.samples.at(-1).simSeconds-evidence.initial.simSeconds;
 const median=values=>{const sorted=values.filter(Number.isFinite).sort((a,b)=>a-b);return sorted.length?sorted[Math.floor(sorted.length/2)]:null;};
 const part=Math.max(1,Math.floor(evidence.samples.length/3)),early=evidence.samples.slice(0,part),late=evidence.samples.slice(-part);
 const describe=samples=>({windows:samples.length,stepMeanMedianMs:median(samples.map(s=>s.stageMeanMs.step)),movementMeanMedianMs:median(samples.map(s=>s.stageMeanMs.movement)),simulationRateMedian:median(samples.map(s=>s.simulationRate)),shipsMedian:median(samples.map(s=>s.ships)),roundsMedian:median(samples.map(s=>s.rounds)),wrecksMedian:median(samples.map(s=>s.wrecks)),damagedMedian:median(samples.map(s=>s.damaged)),heapMedianBytes:median(samples.map(s=>s.heapBytes))});
 const first=describe(early),last=describe(late);
 evidence.timeWindowAnalysis={label:'Early/late instrumented diagnostics under evolving live workloads; neither a paired performance regression verdict nor a heap leak proof',firstThird:first,lastThird:last,stepMeanChangePercent:first.stepMeanMedianMs?100*(last.stepMeanMedianMs/first.stepMeanMedianMs-1):null,heapMedianChangeBytes:first.heapMedianBytes!==null&&last.heapMedianBytes!==null?last.heapMedianBytes-first.heapMedianBytes:null,workloadChange:{ships:last.shipsMedian-first.shipsMedian,rounds:last.roundsMedian-first.roundsMedian,wrecks:last.wrecksMedian-first.wrecksMedian,damaged:last.damagedMedian-first.damagedMedian},slowestWindows:evidence.samples.slice().sort((a,b)=>(b.stageMeanMs.step||0)-(a.stageMeanMs.step||0)).slice(0,3).map(s=>({window:s.window,wallSeconds:s.wallSeconds,stepMeanMs:s.stageMeanMs.step,ships:s.ships,rounds:s.rounds,wrecks:s.wrecks,damaged:s.damaged,heapBytes:s.heapBytes,simulationRate:s.simulationRate}))};
 check('Soak completed its requested real wall-clock duration',evidence.actualWallSeconds>=seconds);
 check('Autonomous combat caused real weapons, damage, and wrecks',evidence.samples.some(s=>s.rounds>0&&s.damaged>0&&s.wrecks>0));
 check('Real carrier production created new ships',evidence.samples.some(s=>s.newShips>0&&s.launched.some((n,i)=>n>evidence.setup.launched[i])));
 evidence.reliefWaveObserved=evidence.samples.at(-1).warWave>1;
 check(seconds>=900?'Qualifying soak exercised capital relief waves':'Short smoke is explicitly nonqualifying for capital relief',seconds<900||evidence.reliefWaveObserved);
 check('Combat progressed in each system',evidence.samples.some(s=>s.perSystem.every(p=>p.engaged>0)));
 if(explicitFactions&&evidence.setup.rules.sciFi==='sci-fi-v1'){
  const rows=evidence.samples.flatMap(s=>s.sciFi?[s.sciFi]:[]),mechanics={infection:rows.some(s=>s.active.sporehost.colonies>0),corrosion:rows.some(s=>s.active.sporehost.residues>0||s.counters.sporehost.corrosion>0),tendons:rows.some(s=>s.active.sporehost.tendons>0||s.counters.sporehost.tensions>0),tractors:rows.some(s=>s.active.conclave.links>0||s.counters.conclave.impulses>0),boarding:rows.some(s=>s.active.conclave.boarding>0||s.counters.conclave.boarded>0),adaptation:rows.some(s=>s.active.conclave.adaptations>0||s.counters.conclave.learned>0),interceptorDrones:rows.some(s=>s.droneRoles.intercept>0),repairDrones:rows.some(s=>s.droneRoles.repair>0),salvage:rows.some(s=>s.counters.conclave.salvaged>0),repair:rows.some(s=>s.counters.conclave.repaired>0),conversion:rows.some(s=>s.counters.conclave.converted>0||s.counters.sporehost.converted>0)};
  evidence.observedSciFiMechanics={...mechanics,note:'Observed natural contacts only; absent infection, conversion or repair is not fabricated through intact shields or production governors.'};
  check('Long-running new-faction battles retain explicit versions and populate actual finite physical controller effects',rows.length===evidence.samples.length&&rows.every(s=>s.version==='sci-fi-v1')&&rows.some(s=>s.active.sporehost.colonies+s.active.sporehost.residues+s.active.sporehost.tendons+s.active.conclave.links+s.active.conclave.boarding+s.active.conclave.adaptations+s.active.conclave.drones>0),JSON.stringify(evidence.observedSciFiMechanics));
 }

 // Keep only the final boundary's portable checkpoint and comparison states,
 // never per-window archives. A failure exports one checkpoint and bounded
 // differing paths so the complete-state oracle remains diagnosable.
 evidence.continuation=await page.evaluate(async()=>{
  const v=vf().__v3,t=vf().__test;
  const normalize=value=>Array.isArray(value)?value.map(normalize):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().filter(k=>k!=='_staticMark').map(k=>[k,normalize(value[k])])):value;
  const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(normalize(value)))))).map(n=>n.toString(16).padStart(2,'0')).join('');
  const pixels=async()=>{const out={};for(const id of ['space','map']){const canvas=document.getElementById(id);if(!canvas)throw Error('Missing battle canvas '+id);out[id]=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data))).map(n=>n.toString(16).padStart(2,'0')).join('');}return out;};
  t.render();const config=v.configuration(),saved=JSON.parse(JSON.stringify(await v.capture())),savedHash=await hash(saved),bytes=JSON.stringify(saved).length;
  t.step(120);t.render();const controlState=JSON.parse(JSON.stringify(await v.capture())),controlHash=await hash(controlState),controlPixels=await pixels();
  await v.start({...config,defender:'pirates',attacker:'aurora'});t.pause(true);const afterReset=t.steeringKernelStats();
  await v.load(JSON.parse(JSON.stringify(saved)));t.pause(true);const afterLoad=t.steeringKernelStats(),restored=v.configuration(),atLoadState=JSON.parse(JSON.stringify(await v.capture())),atLoadHash=await hash(atLoadState);
  t.step(120);t.render();const replayState=JSON.parse(JSON.stringify(await v.capture())),replayHash=await hash(replayState),replayPixels=await pixels(),finite=t.invariants().finite,roster=t.rosterAudit().mismatches;
  const differences=(a,b)=>{const out=[],preview=x=>x===undefined?{type:'undefined'}:Array.isArray(x)?{type:'array',length:x.length}:x&&typeof x==='object'?{type:'object',keys:Object.keys(x).slice(0,8)}:typeof x==='string'&&x.length>160?x.slice(0,160)+'…':x;function visit(x,y,path){if(out.length>=20||Object.is(x,y))return;if(!x||!y||typeof x!=='object'||typeof y!=='object'||Array.isArray(x)!==Array.isArray(y)){out.push({path,control:preview(x),replay:preview(y)});return;}for(const key of [...new Set([...Object.keys(x),...Object.keys(y)])].sort()){if(key==='_staticMark')continue;visit(x[key],y[key],path+'.'+key);if(out.length>=20)break;}}visit(a,b,'$');return out;};
  const firstDifferences={atLoad:savedHash===atLoadHash?[]:differences(saved,atLoadState),continuation:controlHash===replayHash?[]:differences(controlState,replayState)};
  if(savedHash!==atLoadHash||controlHash!==replayHash)window.__vfSoakFailureCheckpoint=saved;
  return{ticks:120,excludedDerivedFields:['_staticMark'],bytes,savedHash,atLoadHash,controlHash,replayHash,firstDifferences,controlPixels,replayPixels,finite,roster,edition:restored.edition,defender:restored.defender,attacker:restored.attacker,expectedDefender:config.defender,expectedAttacker:config.attacker,afterReset,afterLoad};
 });
 const c=evidence.continuation;
 if(c.savedHash!==c.atLoadHash||c.controlHash!==c.replayHash){
  const checkpoint=output.replace(/\.json$/,'')+'.checkpoint.json';
  if(fs.existsSync(checkpoint))throw Error('Refusing to overwrite a failure checkpoint: '+checkpoint);
  fs.writeFileSync(checkpoint,await page.evaluate(()=>JSON.stringify(window.__vfSoakFailureCheckpoint)));
  c.failureCheckpoint=checkpoint;
 }
 check('Portable save restores both factions and V3',c.edition==='v3'&&c.defender===c.expectedDefender&&c.attacker===c.expectedAttacker);
 check('Portable save restores complete state exactly',c.savedHash===c.atLoadHash);
 // Existing archives do not serialize every transient visual particle or
 // presentation clock. Record battle pixels, while gating the complete saved
 // simulation and tactical minimap, as well as the established state oracle.
 evidence.portableBattlePixelsEqual=c.controlPixels.space===c.replayPixels.space;
 check('120-tick continuation preserves complete ordered state and tactical minimap',c.controlHash===c.replayHash&&c.controlPixels.map===c.replayPixels.map&&c.finite&&!c.roster.length,JSON.stringify(c));
 check('Reset and load release peak native steering storage',[c.afterReset,c.afterLoad].every(k=>k.capacity===0&&k.memoryBytes<131072&&!k.active));
 evidence.finalModules=await moduleHashes();
 evidence.finalEntrySHA256=crypto.createHash('sha256').update(await(await fetch(base)).text()).digest('hex');
 check('Application modules and entrypoint remained frozen for the entire soak',JSON.stringify(evidence.modules)===JSON.stringify(evidence.finalModules)&&entryHash===evidence.finalEntrySHA256);
 check('No browser or console errors',!errors.length,errors.join(' | '));
 evidence.result.completed=true;summary('real wall-clock battle soak');
}catch(error){fatal=String(error);console.error(fatal);process.exitCode=1;
}finally{
 evidence.result={...evidence.result,fails:reporter.fails,skips:reporter.skips,fatalError:fatal};
 if(soakStart&&!evidence.actualWallSeconds)evidence.abortedWallSeconds=(performance.now()-soakStart)/1000;
 persist();await browser.close();
}
applyExit();
if(fatal)process.exitCode=1;
