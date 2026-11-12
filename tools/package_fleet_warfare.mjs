// Assemble measured evidence and the portable release without adding scratch
// data or recordings to Git. Does not turn software measurements into a pass.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {profileSteps} from './test-manifest.mjs';
const output=path.resolve(process.env.VF_ARTIFACT_DIR||'/workspace/artifacts'),stage=path.join(output,'Voidfront_Fleet_Warfare_Verification');
fs.mkdirSync(stage,{recursive:true});
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const root='_scratch/fleet-warfare',calibration=read(root+'/calibration-final/calibration.json'),stability=read(root+'/stability-2048/benchmark.json'),presented=read(root+'/presented-final/benchmark.json'),late=read(root+'/presented-late/benchmark.json');
if(!calibration.complete||calibration.trials.length!==calibration.expectedTrials)throw Error('Finish the complete paid calibration first.');
assert.equal(calibration.trials.length,904);assert.equal(calibration.audit.length,226);assert.equal(calibration.filter,null);assert.deepEqual(calibration.seeds,[54054,79321]);assert(calibration.trials.every(t=>t.invariants?.finite));assert.equal(new Set(calibration.trials.map(t=>[t.faction,t.type,t.seed,t.mirror].join(':'))).size,904);
if(stability.size!==2048||stability.cases.length!==2||stability.cases.some(c=>!c.complete||!c.qualifyingStabilityDuration||c.wallSeconds<900||c.errors.length))throw Error('Two complete 15-minute 2,048-ship runs are required.');
assert.equal(stability.warmupTicks,0);assert(stability.cases.every(c=>c.setup.ships===2048&&c.initial.alive===2048));assert.equal(presented.size,1024);assert.equal(presented.cases.length,1);assert.equal(late.size,1024);assert.equal(late.warmupTicks,600);assert.equal(late.cases.length,1);assert(late.cases[0].initial.damaged>0,'The late fixture must start with actual damaged ships.');
const releaseFile=process.env.VF_RELEASE_REPORT;if(!releaseFile)throw Error('Set VF_RELEASE_REPORT to the completed release runner run.json.');
const release=read(releaseFile);if(release.result==='running')throw Error('Wait for the release runner to finish.');
const manifest=read('tools/build_manifest.json');if(hash('modular/js/03-main.js')!==manifest.inputs['modular/js/03-main.js'])throw Error('Build manifest is stale.');
for(const [file,expected]of Object.entries(manifest.inputs))assert.equal(hash(file),expected,'Stale release input: '+file);
assert.equal(calibration.sourceHash,manifest.inputs['modular/js/03-main.js']);assert.deepEqual(calibration.buildManifest,manifest,'Calibration must use the released build inputs.');
const clockParity=read(root+'/calibration-final/clock-parity.json');assert(clockParity.exact&&clockParity.cases===904&&clockParity.afterSource===calibration.sourceHash);assert.deepEqual(calibration.clock,{missionSecondsPerModelSecond:30,cinematicSpeed:30});
const roles=read(root+'/task-forces/task-forces.json');assert(roles.complete);assert.equal(roles.sourceHash,calibration.sourceHash);assert.deepEqual(roles.buildManifest,manifest);
for(const measurement of [presented,late,stability]){assert.deepEqual(measurement.buildManifest,manifest,'Frame and stability measurements must use the released build.');assert(!measurement.failure);assert(measurement.cases.every(c=>c.complete&&c.final.finite&&c.errors.length===0));}
for(const measurement of [presented,late,stability])for(const c of measurement.cases){assert.equal(c.initial.clock.viewingSpeed,30);assert.equal(c.initial.clock.modelRate,1);assert.equal(c.initial.clock.missionSecondsPerModelSecond,30);assert(Number.isFinite(c.physicalTicksPerWallSecond));assert.equal(c.performancePass,c.frames.intervalMs.p95<=1000/60&&Math.abs(c.simulationRate-1)<=.01&&Math.abs(c.physicalTicksPerWallSecond/60-1)<=.01,'Do not qualify a slowed physical simulation with a faster mission clock.');}
for(const [file,expected]of Object.entries(release.sourceHashes))assert.equal(hash(file),expected,'Release runner used a different input: '+file);
assert.equal(release.sourceHashes[manifest.output.path],hash(manifest.output.path),'Release runner used a different standalone.');
const footage=read(root+'/footage/footage.json');assert.deepEqual(footage.cases.map(c=>c.name),['before','after']);assert(footage.cases.every(c=>c.bytes>0&&c.errors.length===0&&c.final.tick>c.initial.tick));
assert.equal(footage.cases[1].sourceHash,calibration.sourceHash);assert.equal(footage.cases[1].initial.requestedSpeed,30);assert.equal(footage.cases[1].initial.clock.modelRate,1);assert.equal(footage.cases[0].initial.requestedSpeed,1);
assert.deepEqual(release.steps.map(s=>s.id),profileSteps('release').map(s=>s.id),'Finish every release step before packaging.');
const repairs=read(root+'/fixture-repairs/repairs.json');assert(repairs.complete&&!repairs.assertionsChanged&&!repairs.runtimeChanged);assert.equal(repairs.releaseFile,path.resolve(releaseFile));assert.deepEqual(repairs.originalSourceHashes,release.sourceHashes);assert.deepEqual(repairs.buildManifest,manifest);assert.equal(repairs.dependencyChanges.length,1);assert.equal(repairs.dependencyChanges[0].file,'tools/performance_reference.mjs');assert.equal(repairs.dependencyChanges[0].after,hash('tools/performance_reference.mjs'));assert.equal(repairs.dependencyChanges[0].before,hash(root+'/release-final/performance_reference-original.mjs'));assert(repairs.contract.baselineDerivedIdentical&&repairs.contract.baselineCases.every(c=>c.identical));
assert.deepEqual(repairs.cases.map(c=>c.id),['pure-catastrophe_presentation','render_parity','standalone-render_parity']);assert(repairs.cases.every(c=>c.passed&&c.code===0&&c.failedAssertions.length===0));
for(const row of repairs.cases){const step=release.steps.find(s=>s.id===row.id);assert.equal(row.assertionSHA256,release.sourceHashes[step.args[0]]);if(row.evidenceFile){const evidence=read(row.evidenceFile);assert.equal(evidence.result.fails,0);assert.equal(evidence.result.fatal,null);assert.deepEqual(evidence.errors,[]);}}
assert.equal(repairs.provenance.runner,hash('tools/verify_fleet_fixture_repairs.mjs'));assert.equal(repairs.provenance.contract,hash('tools/regress_performance_reference.mjs'));assert.equal(repairs.provenance.helper,hash('tools/performance_reference.mjs'));assert.equal(repairs.provenance.swarmFixture,hash('tools/swarm_fixture.mjs'));
const repairedIds=new Set(repairs.passedIds),inherited=read(root+'/inherited/inherited.json');assert(inherited.complete&&inherited.requiresRepair.every(id=>repairedIds.has(id)));assert.equal(inherited.baseline,'905b6428ceda46454863c5248bd9f7496f490353');assert.equal(inherited.candidateReport,path.resolve(releaseFile));assert.deepEqual(inherited.candidateSourceHashes,release.sourceHashes);assert(inherited.cases.every(c=>c.matched?Number.isInteger(c.baselineCode)&&c.baselineCode!==0:repairedIds.has(c.id)));
const inheritedIds=new Set(inherited.inherited),unexpected=release.steps.filter(s=>s.result==='failed'&&s.id!=='rust-kernel-build'&&!inheritedIds.has(s.id)&&!repairedIds.has(s.id));if(unexpected.length)throw Error('Resolve release failures before packaging: '+unexpected.map(s=>s.id).join(', '));
const sourceCommit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),files=[];
function copy(source,target){const destination=path.join(stage,target);fs.mkdirSync(path.dirname(destination),{recursive:true});fs.copyFileSync(source,destination);files.push({path:target,bytes:fs.statSync(destination).size,sha256:hash(destination)});}
for(const name of ['engine-milestone/milestone.json','presented-1024/benchmark.json','presented-1024-optimized/benchmark.json','presented-final/benchmark.json','stability-2048/benchmark.json','calibration-final/audit.json','calibration-final/calibration.json','calibration-final/summary.json','calibration-final/summary.md','calibration-final/clock-parity.json','task-forces/task-forces.json','calibration-pre-anchor-fix/calibration.json','calibration-pre-anchor-fix.log','calibration-pre-cinematic/calibration.json','calibration-pre-cinematic/audit.json','calibration-pre-cinematic/summary.json','calibration-pre-naval-clock/calibration.json','calibration-pre-naval-clock/summary.json','cinematic-calibration-canary/calibration.json','cinematic-calibration-concentrated/calibration.json','cinematic-calibration-heavy/calibration.json','cinematic-calibration-defense/calibration.json','footage/footage.json'])copy(root+'/'+name,name);
for(const name of ['before.webm','after.webm','before.png','after.png'])copy(root+'/footage/'+name,'footage/'+name);
copy(root+'/presented-late/benchmark.json','presented-late/benchmark.json');
for(const name of ['inherited-kernel.json','calibration-sequential-segment.log','calibration-before-concurrent-resume.json','calibration-concurrency-check/calibration.json','calibration-concurrency-check/parity.json'])copy(root+'/'+name,name);
for(const name of ['calibration-batched-protocol-timeout.log','calibration-before-pool-resume.json','calibration-pool-check/calibration.json','calibration-pool-check/parity.json','calibration-pool-diverse/calibration.json','calibration-pool-diverse/parity.json'])copy(root+'/'+name,name);
for(const name of ['inherited-art.json','inherited-art-baseline.log','fixture-art.log','extraction-fixtures/results.json','release-fixture-diagnostic/run.json'])copy(root+'/'+name,name);
copy(root+'/inherited/inherited.json','inherited/inherited.json');for(const row of inherited.cases)copy(row.baselineLog,'inherited/'+row.id+'/baseline.log');
copy(root+'/release-final/performance_reference-original.mjs','release/original-fixture/performance_reference.mjs');
copy(root+'/release-final/reference-fixture-provenance.json','release/original-fixture/provenance.json');
for(const name of ['performance_reference.mjs','regress_performance_reference.mjs','verify_fleet_fixture_repairs.mjs'])copy('tools/'+name,'tools/'+name);
for(const row of repairs.cases)copy(row.logFile,'fixture-repairs/'+path.relative(path.resolve(root+'/fixture-repairs'),row.logFile));
copy(path.join(repairs.directory,'reference-contract.log'),'fixture-repairs/'+path.basename(repairs.directory)+'/reference-contract.log');
for(const [folder,file]of [['modular','archives.json'],['standalone','archives-standalone.json']]){const source=root+'/format2-archives/'+folder+'/'+file,archive=read(source);assert.equal(archive.reference,'905b6428ceda46454863c5248bd9f7496f490353');assert.equal(archive.cases.length,2);assert(archive.cases.every(c=>c.fullLoad&&c.fullContinuation&&c.rng&&c.pixels));assert.deepEqual(archive.errors,[]);copy(source,'format2-archives/'+folder+'/'+file);}
const interrupted=read(root+'/release-fixture-diagnostic/run.json');for(const step of interrupted.steps)copy(root+'/release-fixture-diagnostic/'+path.basename(step.logFile),'release-fixture-diagnostic/'+path.basename(step.logFile));
for(const name of ['worker/worker-parity.json','failures/failures.json','gameplay/gameplay.json','cinematics/cinematics.json','naval-clock/naval-clock.json','frontend/frontend.json','portable/portable.json']){
 const current=path.join(path.dirname(releaseFile),path.basename(name));if(!fs.existsSync(current))throw Error('Missing final release evidence: '+current);copy(current,name);
}
for(const name of ['fleet-battle.png','ship-systems.png','fleet-orders.png','fleet-orders-mobile.png','encounter-setup.png','offline-worker.png','offline-blocked.png']){const current=path.join(path.dirname(releaseFile),name);if(fs.existsSync(current))copy(current,'screenshots/'+name);}
for(const name of ['docs/FLEET_WARFARE.md','docs/FLEET_WARFARE_VERIFICATION.md','docs/FIDELITY.md','tools/build_manifest.json','tools/benchmark_fleet_warfare.mjs','tools/calibrate_fleet_warfare.mjs','tools/report_fleet_calibration.mjs','tools/profile_fleet_roles.mjs','tools/fleet_warfare_fixture.mjs','tools/regress_fleet_cinematics.mjs','tools/regress_naval_clock.mjs','tools/compare_fleet_clock_calibration.mjs','tools/compare_inherited_fleet.mjs','tools/legacy_presentation_fixture.cjs','tools/record_fleet_warfare.mjs','tools/package_fleet_warfare.mjs'])copy(name,name);
for(const name of ['tools/run_tests.mjs','tools/test-manifest.mjs','tools/harness.mjs','tools/evidence.mjs','tools/package.json','tools/package-lock.json'])copy(name,name);
copy(releaseFile,'release/summary.json');
for(const step of release.steps||[])if(step.logFile&&fs.existsSync(step.logFile))copy(step.logFile,'release/'+path.basename(step.logFile));
// Keep the underlying reports and failure checkpoints as well as console logs.
// Frozen source archives are reproducible from Git and are deliberately excluded.
function copyReports(directory,prefix,relative=''){
 for(const entry of fs.readdirSync(path.join(directory,relative),{withFileTypes:true})){
  if(entry.name==='references')continue;const name=path.join(relative,entry.name);
  if(entry.isDirectory())copyReports(directory,prefix,name);
  else if(entry.isFile()&&entry.name.endsWith('.json'))copy(path.join(directory,name),path.join(prefix,name));
 }
}
copyReports(path.dirname(releaseFile),'release/reports');
copyReports(root+'/inherited','inherited/reports');
copyReports(root+'/fixture-repairs','fixture-repairs');
copy(root+'/release-final/resident-step9-recovery-modular.json','release/reports/resident-step9-recovery-modular.json');
const result={title:'Voidfront — Fleet Warfare',createdAt:new Date().toISOString(),baseline:'905b6428ceda46454863c5248bd9f7496f490353',sourceCommit,canonicalSourceSHA256:hash('modular/js/03-main.js'),standaloneSHA256:hash('Voidfront_Ancients_Ascendant.html'),referenceHardwareQualified:false,calibration:{complete:calibration.complete,trials:calibration.trials.length,summary:'calibration-final/summary.json'},presented:[presented,late].flatMap(report=>report.cases.map(c=>({warmupTicks:report.warmupTicks||0,wallSeconds:c.wallSeconds,simulationRate:c.simulationRate,p95FrameMs:c.frames.intervalMs.p95,performancePass:c.performancePass}))),stability:stability.cases.map(c=>({run:c.run,wallSeconds:c.wallSeconds,simulationSeconds:c.simulationSeconds,simulationRate:c.simulationRate,finite:c.final.finite,complete:c.complete})),release:{result:release.result,summary:'release/summary.json'},files};
fs.writeFileSync(path.join(stage,'verification.json'),JSON.stringify(result,null,2)+'\n');
fs.writeFileSync(path.join(stage,'README.md'),`# Voidfront — Fleet Warfare verification\n\nBaseline: 905b642. Candidate: ${sourceCommit}.\n\nCloud software evidence does not qualify the named i5/Iris Xe laptop. Read docs/FLEET_WARFARE_VERIFICATION.md for measured failures, inherited failures and untested combinations. Raw frame intervals, simulation progress, resource-paid calibration and test logs are included.\n\nClone the private repository at the candidate commit, install tools with npm ci --prefix tools, and use the exact commands in docs/FLEET_WARFARE.md. tools/build_manifest.json identifies every standalone input. verification.json hashes this package's files.\n`);
fs.copyFileSync('Voidfront_Ancients_Ascendant.html',path.join(output,'Voidfront_Fleet_Warfare.html'));
fs.copyFileSync(path.join(stage,'verification.json'),path.join(output,'Voidfront_Fleet_Warfare_Verification.json'));
execFileSync('tar',['-czf',path.join(output,'Voidfront_Fleet_Warfare_Verification.tar.gz'),'-C',output,path.basename(stage)]);
console.log(JSON.stringify({stage,files:files.length,sourceCommit,referenceHardwareQualified:false},null,2));
