// Produce a release record from raw evidence. Never promote a transport or
// infer reference-device qualification from a cloud run.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ENGINE_ORACLE,sourceManifest,sha256,summary} from './engine_evidence.mjs';
import {profiles} from './test-manifest.mjs';

const root=process.env.VF_EVIDENCE_ROOT||'_scratch/vf075';
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const proof=file=>({file,sha256:sha256(fs.readFileSync(file))});
function latest(profile){
 const directory='_scratch/vf059/test-runs';
 for(const name of fs.readdirSync(directory).sort().reverse()){
  const file=path.join(directory,name,'run.json');
  if(!fs.existsSync(file))continue;
  const data=read(file);
  if(data.profile===profile&&data.result!=='running')return{file,data};
 }
 throw Error('Missing completed '+profile+' profile.');
}
const product=sourceManifest(),engine=latest('engine'),core=latest('core'),performanceTools=latest('performanceTools');
assert.equal(engine.data.result,'passed');
assert.equal(performanceTools.data.result,'passed');
assert.deepEqual(engine.data.steps.map(s=>s.id),profiles.engine);
for(const [file,hash]of Object.entries(product.source))assert.equal(engine.data.sourceHashes[file],hash,'Engine checks predate '+file);
const oracleFile=path.join(engine.data.steps.find(s=>s.id==='engine-oracle').settings.VF_EVIDENCE_DIR,'oracle-parity.json');
const oracle=read(oracleFile);
assert(oracle.complete&&oracle.designs===226&&oracle.customDesigns===2);
const legacy=[1,2].map(format=>{
 const file=path.join(root,'oracle-format'+format,'oracle-parity.json'),data=read(file);
 assert(data.complete&&data.designs===226&&data.errors.length===0);
 return{...proof(file),format,designs:data.designs,exact:data.cases.every(c=>c.exact&&c.restoreExact),inheritedFreshRestoreDifferences:data.cases.filter(c=>c.inheritedFreshRestoreDifference).map(c=>c.factions)};
});
const paired=['paired-projection','paired-numeric','paired-final-verified','paired-null'].map(name=>{
 const file=path.join(root,name,'paired.json'),data=read(file);
 assert(data.complete&&data.runs>=5&&!data.instrumented);
 assert.equal(new Set(data.cases.map(c=>c.sha256)).size,1);
 return{...proof(file),commit:data.provenance.commit,dirtyWorktree:data.provenance.dirtyWorktree,runs:data.runs,size:data.size,ticks:data.ticks,orders:data.orders,method:data.method||'Rejected cohabiting-world timing attempt',timingUsable:data.timingUsable===true,timingUnusableReason:data.timingUnusableReason??(name==='paired-projection'||name==='paired-numeric'?'Comparison worlds cohabited the browser; excluded from optimization decisions.':null),calibration:data.calibration,aggregate:data.aggregate,futureSHA256:data.cases[0].sha256};
});
const lifecycle=['main','worker'].map(execution=>{
 const file=path.join(root,'lifecycle-'+execution,'lifecycle.json'),data=read(file);
 assert(data.complete&&data.cycles.length===20&&data.execution===execution);
 assert.deepEqual(data.errors,[]);
 return{...proof(file),execution,cycles:data.cycles.length,memlab:data.memlab,mainRetainedBytes:summary(data.cycles.map(c=>c.main.usedSize)),workerRetainedBytes:summary(data.cycles.map(c=>c.worker?.usedSize)),finalHeap:data.finalHeap};
});
function samplingGaps(c){
 const rows=[{...c.initial,elapsedWallSeconds:0},...c.samples],gaps=[];
 for(let i=1;i<rows.length;i++){
  const previous=rows[i-1],current=rows[i],elapsed=current.elapsedWallSeconds-previous.elapsedWallSeconds;
  if(elapsed>20)gaps.push({fromSeconds:previous.elapsedWallSeconds,toSeconds:current.elapsedWallSeconds,elapsed,publishedTicks:current.tick-previous.tick,committedTicks:current.committed&&previous.committed?current.committed.tick-previous.committed.tick:null});
 }
 return gaps;
}
function performance(directory){
 const index=path.join(root,directory,'runs.json'),data=read(index);
 return{...proof(index),complete:data.complete,failure:data.failure??null,runs:data.runs.map(row=>{
  const file=path.join(row.directory,'benchmark.json'),r=read(file);
  return{...proof(file),name:row.name,complete:row.complete,status:row.status,commit:r.commit,instrumented:r.instrumented,viewport:r.viewport,nativeCanvasRequested:r.nativeCanvasRequested===true,harnessDependencies:r.harnessDependencies,failure:r.failure??null,cases:r.cases.map(c=>({complete:c.complete,seconds:c.wallSeconds,initialTick:c.initial.tick,finalTick:c.final?.tick,lastSample:c.samples.at(-1),initialResolution:c.initial.resolution,finalResolution:c.final?.resolution,nativeCanvasPass:c.nativeCanvasPass===true,physicalTicksPerWallSecond:c.physicalTicksPerWallSecond,publishedPhysicalTicksPerWallSecond:c.publishedPhysicalTicksPerWallSecond,simulationRate:c.simulationRate,progressSource:c.progressSource,frames:c.frames?{intervalMs:c.frames.intervalMs,mainCallbackMs:c.frames.mainCallbackMs}:null,workload:c.workloadFinal,memory:c.memory,stalls:c.stalls||[],samplingGaps:samplingGaps(c),performancePass:c.performancePass===true,stabilityDuration:c.qualifyingStabilityDuration===true,errors:c.errors,backends:c.backends,trace:c.trace?{file:c.trace.file,presentationSupported:c.trace.presentationSupported,presentedIntervalsMs:c.trace.presentedIntervalsMs}:null}))};
 })};
}
const measured=performance('performance-final'),stability=performance('stability-final');
const native=performance('native-verified');
assert(native.complete&&native.runs.length===3&&native.runs.every(r=>r.cases.length===1&&r.cases.every(c=>c.complete&&c.nativeCanvasPass&&c.errors.length===0)));
const footageFile=path.join(root,'footage-final/footage.json'),footage=read(footageFile);
assert.equal(footage.baseline,ENGINE_ORACLE);
assert.equal(footage.cases.length,2);
assert.equal(footage.cases[0].combatDigest,footage.cases[1].combatDigest);
const researchFile=path.join(root,'research/sources.json');
const isolatedFile=path.join(root,'profile-final/milestone.json'),isolated=read(isolatedFile);
assert(isolated.fullStateExact&&isolated.errors.length===0);
const rustFile=path.join(root,'rust-metadata.json'),rust=read(rustFile);
assert(rust.complete&&rust.rustTreeUnchanged&&rust.rows.length===9&&rust.rows.every(row=>row.nonCustomSectionsIdentical));
const result={
 schema:1,createdAt:new Date().toISOString(),oracle:ENGINE_ORACLE,candidateCommit:product.commit,
 status:'Verified engine continuation; the complete performance contract remains unmet',
 fullPerformanceContractMet:false,referenceHardwareQualified:false,defaultTransport:'legacy',experimentalTransports:['packet-v3','projection-v1','numeric-v1'],pixiAdopted:false,historicalGoldensChanged:false,
 product:{buildManifestSHA256:sha256(fs.readFileSync('tools/build_manifest.json')),kernelSHA256:sha256(fs.readFileSync('engine/simulation/kernel.js')),sourceHashes:product.source},
 correctness:{engine:{...proof(engine.file),result:engine.data.result,steps:engine.data.steps.map(s=>({id:s.id,result:s.result}))},core:{...proof(core.file),result:core.data.result,passed:core.data.steps.filter(s=>s.result==='passed').length,failures:core.data.steps.filter(s=>s.result!=='passed').map(s=>({id:s.id,result:s.result}))},performanceTools:{...proof(performanceTools.file),result:performanceTools.data.result,steps:performanceTools.data.steps.map(s=>({id:s.id,result:s.result}))},oracle:{...proof(oracleFile),stockDesigns:oracle.designs,customDesigns:oracle.customDesigns,factions:26},legacy},
 paired,lifecycle,performance:measured,stability,nativeCanvasPerformance:native,
 nativeCanvasSetupAttempt:{...proof(path.join(root,'native-final/runs.json')),stop:proof(path.join(root,'native-initial-stop.json')),qualified:false},
 isolatedSimulation:{...proof(isolatedFile),instrumented:true,ticks:isolated.ticks,fullStateExact:isolated.fullStateExact,workerIdentity:isolated.workerIdentity,workerStepMs:isolated.worker.stepMs,shipsThatFired:isolated.worker.shipsThatFired,peakRounds:isolated.worker.peakRounds,physicsPhases:Object.fromEntries(Object.entries(isolated.worker.physicsPhases).map(([name,values])=>[name,summary(values)]))},
 inheritedRustMetadata:{...proof(rustFile),rustTreeUnchanged:rust.rustTreeUnchanged,embeds:rust.rows.length,executableSectionsIdentical:true},
 failedHostOwnershipBeforeFix:proof(path.join(root,'worker-failure-before.log')),
 footage:{...proof(footageFile),seconds:footage.seconds,cases:footage.cases.map(c=>({name:c.name,combatDigest:c.combatDigest,matchedTick:c.matchedTick,initial:c.initial,final:c.final,bytes:c.bytes,errors:c.errors}))},
 research:{...proof(researchFile),...read(researchFile)},
 remaining:[
  'Complete the minimal presentation migration; experimental paths still traverse a substantial rich graph.',
  'Replace remaining compatibility control IDs and retained numerical JS internals with typed system modules while preserving exact arithmetic.',
  'Migrate measured authoritative hot data into ordered reusable storage; no general ECS replacement or numeric change is authorized.',
  'Meet publication, simulation, render, GPU and retained-memory budgets before enabling a new default.',
  'Run native 1080p qualification and stability on the named Core i5/Iris Xe machine; cloud diagnostics cannot qualify it.',
  'Keep inherited archived fresh/restore differences and Rust WASM metadata failures separate from new regressions.'
 ]
};
const output='docs/evidence/VF075_ENGINE_RESULTS.json';
fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({output,engineSteps:result.correctness.engine.steps.length,pairedRuns:paired.reduce((n,p)=>n+p.runs,0),referenceHardwareQualified:false}));
