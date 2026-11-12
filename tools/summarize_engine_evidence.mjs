// Derive the release record from raw results, including rejected experiments.
// This script never promotes an experimental backend or qualifies hardware.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ENGINE_ORACLE,sourceManifest,sha256,summary} from './engine_evidence.mjs';
import {profiles} from './test-manifest.mjs';
const root=process.env.VF_EVIDENCE_ROOT||'_scratch/vf074';
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const proof=file=>({file,sha256:sha256(fs.readFileSync(file))});
const distribution=values=>{const {missedBudgets,total,...rest}=summary(values);return rest;};
function latest(profile){
 const runs='_scratch/vf059/test-runs';
 for(const entry of fs.readdirSync(runs).sort().reverse()){
  const file=path.join(runs,entry,'run.json');if(!fs.existsSync(file))continue;
  const data=read(file);if(data.profile===profile&&(profile!=='engine'||data.result==='passed'))return{file,data};
 }
 throw Error('Missing completed '+profile+' profile.');
}
const engine=latest('engine'),core=latest('core'),build=sourceManifest();
assert.deepEqual(engine.data.steps.map(s=>s.id),profiles.engine);
for(const [file,hash]of Object.entries(build.source))assert.equal(engine.data.sourceHashes[file],hash,'Verification must cover the current product: '+file);
const stepFile=(id,name)=>path.join(engine.data.steps.find(s=>s.id===id).settings.VF_EVIDENCE_DIR,name);
const oracleFile=stepFile('engine-oracle','oracle-parity.json'),oracle=read(oracleFile);
assert.equal(oracle.complete,true);assert.equal(oracle.designs,226);assert.equal(oracle.customDesigns,2);
const pairsFile=path.join(root,'pairs-final/paired.json'),pairs=read(pairsFile);
assert.equal(pairs.complete,true);assert.ok(pairs.runs>=5);assert.equal(pairs.cases.length,pairs.runs*3);
const profileFile=path.join(root,'profile-final/milestone.json'),profile=read(profileFile);
assert.equal(profile.fullStateExact,true);
const materialFile=stepFile('material-transport','material-transport.json'),material=read(materialFile);
const materialStats=name=>{const rows=material.rows.filter(r=>r.name===name);return{pairs:rows.length,bindings:distribution(rows.map(r=>r.bindings)),retainedHeapBytes:distribution(rows.map(r=>r.retainedHeapBytes)),retainedArrayBufferBytes:distribution(rows.map(r=>r.retainedArrayBufferBytes))};};
const legacy=[1,2].map(format=>{const file=path.join(root,'oracle-format'+format+'-complete/oracle-parity.json'),r=read(file);assert.equal(r.complete,true);return{...proof(file),format,designs:r.designs,exactAgainstRespectiveFrozenRuntime:r.cases.every(c=>c.exact&&c.restoreExact),inheritedFreshRestoreDifferences:r.cases.filter(c=>c.inheritedFreshRestoreDifference).map(c=>c.factions)};});
const lifecycle=['lifecycle-main-final','lifecycle-worker-fixed','lifecycle-worker-final'].filter(name=>fs.existsSync(path.join(root,name,'lifecycle.json'))).map(name=>{
 const file=path.join(root,name,'lifecycle.json'),r=read(file);return{...proof(file),complete:r.complete,execution:r.execution,cycles:r.cycles.length,commit:r.provenance.commit,memlab:r.memlab,finalHeap:r.finalHeap,retainedMainHeapBytes:distribution(r.cycles.map(c=>c.main?.usedSize)),retainedWorkerHeapBytes:distribution(r.cycles.map(c=>c.worker?.usedSize))};
});
const stability=['stability-legacy','stability-packet','stability-packet-v3','stability-final'].map(name=>{
 const file=path.join(root,name,'benchmark.json'),r=read(file);return{...proof(file),commit:r.commit,instrumented:r.instrumented,size:r.size,failure:r.failure??null,cases:r.cases.map(c=>{
  const last=c.final||c.samples.at(-1)||c.initial,seconds=c.wallSeconds??last.elapsedWallSeconds;
  return{complete:c.complete,seconds,initialTick:c.initial.tick,finalTick:last.tick,finite:last.finite,transport:last.transport?.version??'legacy',physicalTicksPerWallSecond:c.physicalTicksPerWallSecond??(last.tick-c.initial.tick)/seconds,simulationRate:c.simulationRate??null,frames:c.frames?.intervalMs??null,memory:c.memory??null,performancePass:c.performancePass===true,qualifyingStabilityDuration:c.qualifyingStabilityDuration===true,reportedWorkerError:last.execution?.lastError??null};
 })};
});
const performanceFile=path.join(root,'performance-final/runs.json'),performance=read(performanceFile);
const recoveryFile=path.join(root,'performance-recovery/runs.json'),recovery=fs.existsSync(recoveryFile)?read(recoveryFile):null;
const workloads=[...performance.runs,...(recovery?.runs||[])].map(row=>{const file=path.join(row.directory,'benchmark.json'),r=read(file);return{...proof(file),name:row.name,status:row.status,instrumented:r.instrumented,commit:r.commit,failure:r.failure??null,cases:r.cases.map(c=>({complete:c.complete,setup:c.setup,backends:c.backends,workloadFinal:c.workloadFinal,seconds:c.wallSeconds,physicalTicksPerWallSecond:c.physicalTicksPerWallSecond,simulationRate:c.simulationRate,frames:c.frames?.intervalMs,mainCallback:c.frames?.mainCallbackMs,memory:c.memory,simulationBudgetPass:c.simulationBudgetPass,presentedBudgetPass:c.presentedBudgetPass,performancePass:c.performancePass,trace:c.trace?{file:c.trace.file,eventCount:c.trace.eventCount,presentationSupported:c.trace.presentationSupported,presentedIntervalsMs:c.trace.presentedIntervalsMs}:null}))};});
const completedNames=new Set(workloads.filter(w=>w.status?.code===0&&w.cases.length&&w.cases.every(c=>c.complete)).map(w=>w.name));
assert.deepEqual([...completedNames].sort(),[...[64,128,256,512,1024,2048].map(n=>'scale-'+n),...['capital','ordnance','terrain','damaged','trace'].map(n=>n+'-1024')].sort(),'Every diagnostic workload must have a complete raw run.');
const renderers=['pixi','pixi-shared'].map(name=>{const file=path.join(root,name,'renderer.json'),r=read(file);return{...proof(file),adopted:false,reason:r.reason,cases:r.cases.map(c=>({name:c.name,cpu:c.cpu,cpuGain:c.cpuGain,gpu:c.gpu,gpuTimingSupported:c.gpuTimingSupported,stats:c.stats})),probeSHA256:r.probeSHA256};});
const footageFile=path.join(root,'footage-final/footage.json'),footage=read(footageFile);
assert.equal(footage.baseline,ENGINE_ORACLE);assert.equal(footage.cases.length,2);assert.equal(footage.cases[0].combatDigest,footage.cases[1].combatDigest);
const completionFile=path.join(root,'completion-diagnostic/completion.json');
const result={
 schema:1,createdAt:new Date().toISOString(),oracle:ENGINE_ORACLE,
 status:'Verified engine foundations; full overhaul and performance contract remain incomplete',
 fullPerformanceContractMet:false,hardwareQualified:false,defaultTransport:'legacy',experimentalTransport:'packet-v3',pixiAdopted:false,historicalGoldensChanged:false,
 verifiedProduct:{buildManifestSHA256:sha256(fs.readFileSync('tools/build_manifest.json')),kernelSHA256:sha256(fs.readFileSync('engine/simulation/kernel.js')),sourceHashes:build.source},
 correctness:{engine:{...proof(engine.file),result:engine.data.result,steps:engine.data.steps.map(s=>({id:s.id,result:s.result}))},core:{...proof(core.file),result:core.data.result,passed:core.data.steps.filter(s=>s.result==='passed').length,failures:core.data.steps.filter(s=>s.result!=='passed').map(s=>({id:s.id,result:s.result}))},oracle:{...proof(oracleFile),factions:26,stockDesigns:oracle.designs,customDesigns:oracle.customDesigns,complete:oracle.complete},legacy},
 pairs:{...proof(pairsFile),commit:pairs.provenance.commit,browser:pairs.browser,unprofiled:!pairs.instrumented,runs:pairs.runs,aggregate:pairs.aggregate,perPair:pairs.cases.map(c=>({pair:c.pair,name:c.name,identity:c.identity,stepMs:c.stepMs,publicationMs:c.publicationMs,combinedMs:c.combinedMs,workerHeapBefore:c.workerHeapBefore,workerHeapAfter:c.workerHeapAfter,sha256:c.sha256}))},
 isolatedSimulation:{...proof(profileFile),instrumented:true,fullStateExact:profile.fullStateExact,workerIdentity:profile.workerIdentity,stepMs:profile.worker.stepMs,shipsThatFired:profile.worker.shipsThatFired,peakRounds:profile.worker.peakRounds,physicsPhases:Object.fromEntries(Object.entries(profile.worker.physicsPhases).map(([k,v])=>[k,summary(v)]))},
 materialStorage:{...proof(materialFile),label:material.label,prior:materialStats('prior'),candidate:materialStats('candidate')},
 lifecycle,stability,workloads,renderers,
 diagnosticReports:{initial:{...proof(performanceFile),complete:performance.complete,failure:performance.failure??null},recovery:recovery?{...proof(recoveryFile),complete:recovery.complete,note:'Retain the invalid arena/terrain fixture attempt. Run corrected seeded campaign terrain and the two skipped workloads separately.'}:null},
 footage:{...proof(footageFile),seconds:footage.seconds,cases:footage.cases.map(c=>({name:c.name,sourceHash:c.sourceHash,combatDigest:c.combatDigest,matchedTick:c.matchedTick,initial:{tick:c.initial.tick,sim:c.initial.sim,requestedSpeed:c.initial.requestedSpeed,clock:c.initial.clock,ships:c.initial.ships,roster:c.initial.roster},final:c.final,bytes:c.bytes,errors:c.errors}))},
 completionDiagnostic:fs.existsSync(completionFile)?{...proof(completionFile),complete:read(completionFile).complete,commit:read(completionFile).provenance.commit,final:read(completionFile).final,lastStatus:read(completionFile).samples.at(-1),note:'Paid replay passed the live-publication stop with both fleets still fighting; normal victory does not explain it.'}:null,
 remaining:[
  'Complete the minimal presentation projection and migrate all rich-mirror consumers.',
  'Convert retained JavaScript kernel/orchestration internals and legacy dependencies into strict typed modules.',
  'Replace compatibility control IDs with configuration-only system dependencies.',
  'Migrate measured authoritative hot data to ordered reusable stores; the ordered-store utility alone is not that migration.',
  'Resolve publication/simulation costs and investigate regressions above five percent before selecting a new default.',
  'Pass renderer presentation, CPU and GPU adoption gates; Pixi experiments were rejected.',
  'Complete two sustained runs of the final backend without early termination.',
  'Qualify all presented-frame, real-time-progress, CPU, GPU and retained-memory budgets on the named reference hardware.',
  'Preserve and separately resolve inherited legacy fresh/restore and Rust WASM name-metadata failures.'
 ]
};
const output='docs/evidence/VF074_ENGINE_RESULTS.json';fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({output,engineSteps:result.correctness.engine.steps.length,pairedRuns:pairs.runs,workloads:workloads.length,fullPerformanceContractMet:false,hardwareQualified:false}));
