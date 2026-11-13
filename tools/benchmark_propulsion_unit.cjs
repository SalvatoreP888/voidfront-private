'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{performance}=require('node:perf_hooks');
async function main(){
const {fixture,next,old}=require('./regress_prepared_propulsion.cjs');
const {sourceManifest,sha256}=await import('./engine_evidence.mjs');
const helper=fs.readFileSync('tools/regress_prepared_propulsion.cjs','utf8'),baseline=helper.match(/baselineCommit='([a-f0-9]{40})'/)[1];
const {execFileSync}=require('node:child_process');
const controlSource=execFileSync('git',['show',baseline+':modular/js/47-routed-systems.js'],{encoding:'utf8'});
for(const file of ['modular/js/10-component-core.js','modular/js/07-v2-assets.js'])assert.equal(sha256(fs.readFileSync(file)),sha256(execFileSync('git',['show',baseline+':'+file])),'Blueprint and component inputs must match the frozen control.');
const provenance=sourceManifest(),out=process.env.VF_PROPULSION_BENCH_DIR||'_scratch/vf092/isolated-release';fs.mkdirSync(out,{recursive:true});
const protocol={pairs:5,order:['AB','BA','AB','BA','AB'],fixtures:['fighter','frigate','destroyer','cruiser','battleship','flagship','bastion','spear'],requestsPerFixture:32,warmupPasses:256,measuredPasses:256,calibrationIterations:20000000,calibrationWallSpreadGate:.18,label:'Unprofiled isolated synchronous priority maneuvers; CPU time separate from wall time; no whole-game or hardware qualification'};
fs.writeFileSync(out+'/protocol.json',JSON.stringify(protocol,null,2)+'\n');
function original(f,x,y,torque,tolerance){const solve=fraction=>f.system.solveDrive(f.b,f.drive,x*fraction,y*fraction,torque);let force=solve(1);const errorTorque=Math.abs(force.torque-torque);if(errorTorque>tolerance){const zero=solve(0);if(Math.abs(zero.torque-torque)<errorTorque){let lo=0,hi=1;for(let n=0;n<4;n++){const mid=(lo+hi)/2,attempt=solve(mid);if(Math.abs(attempt.torque-torque)<=tolerance)lo=mid;else hi=mid;}force=solve(lo);}else force=solve(1);}return force;}
let seed=815144;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const units=protocol.fixtures.map(type=>{const control=fixture(type,old),candidate=fixture(type,next),requests=Array.from({length:protocol.requestsPerFixture},()=>{const d=control.drive,t=(random()*4-2)*d.torqueScale;return[(random()*4-2)*d.forceScale,(random()*4-2)*d.forceScale,t,Math.abs(t)*.25];});return{type,control,candidate,requests};});
function run(mode,passes){let checksum=0;for(let i=0;i<passes;i++)for(const unit of units){const f=mode==='A'?unit.control:unit.candidate;for(const q of unit.requests){const r=mode==='A'?original(f,...q):f.system.solvePriorityDrive(f.b,f.drive,...q);checksum+=r.x+r.y+r.torque+r.effort;}}return checksum;}
function leaf(n){let sum=0;for(let i=0;i<n;i++)sum=(sum+Math.imul(i^sum,1664525))|0;return sum;}
function measured(body){const cpu=process.cpuUsage(),start=performance.now(),checksum=body(),wallMs=performance.now()-start,used=process.cpuUsage(cpu);return{wallMs,cpuMs:(used.user+used.system)/1000,checksum};}
run('A',protocol.warmupPasses);run('B',protocol.warmupPasses);leaf(protocol.calibrationIterations);
const report={protocol,provenance,baseline:{commit:baseline,moduleSHA256:sha256(controlSource)},helperSHA256:sha256(helper),browser:null,renderer:'none; isolated Node component workload',physics:'No Rapier stepping in this isolated workload',harnessSHA256:crypto.createHash('sha256').update(fs.readFileSync(__filename)).digest('hex'),node:process.version,pairs:[],complete:false};
for(const order of protocol.order){const before=measured(()=>leaf(protocol.calibrationIterations)),arms={};for(const mode of order)arms[mode]=measured(()=>run(mode,protocol.measuredPasses));assert(Object.is(arms.A.checksum,arms.B.checksum));const after=measured(()=>leaf(protocol.calibrationIterations));report.pairs.push({order,before,arms,after,wallChangeFraction:arms.B.wallMs/arms.A.wallMs-1,cpuChangeFraction:arms.B.cpuMs/arms.A.cpuMs-1});fs.writeFileSync(out+'/comparison.json',JSON.stringify(report,null,2)+'\n');}
const probes=report.pairs.flatMap(p=>[p.before.wallMs,p.after.wallMs]).sort((a,b)=>a-b),spread=(probes.at(-1)-probes[0])/probes[Math.floor(probes.length/2)];report.calibration={wallSpread:spread,pass:spread<=protocol.calibrationWallSpreadGate};report.complete=true;fs.writeFileSync(out+'/comparison.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({complete:report.complete,calibration:report.calibration,pairs:report.pairs.map(p=>({wall:p.wallChangeFraction,cpu:p.cpuChangeFraction})),wholeGameSpeedupClaim:false}));

}
main().catch(error=>{console.error(error);process.exitCode=1;});
