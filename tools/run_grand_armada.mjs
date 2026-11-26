// Run from the repository root. The HTTP server and Chromium belong to this run.
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createStaticServer} from './serve.mjs';
import {grandArmadaQualification} from './frame_targets.mjs';
import {DEFAULT_CHROME} from './harness.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const [mode='diagnostic',option]=process.argv.slice(2);
const qualify=mode==='qualify',compare=mode==='compare';
if(!['qualify','compare','diagnostic'].includes(mode)||compare&&!option||option&&!compare&&!(qualify&&option==='--reference-verified')){
 throw Error('Use diagnostic, compare <predecessor checkout>, or qualify --reference-verified.');
}
const out=path.resolve(process.env.VF_EVIDENCE_DIR||path.join(root,'_scratch','armada',mode+'-'+Date.now()));
fs.mkdirSync(out,{recursive:true});
const chrome=process.env.CHROME_BIN||[DEFAULT_CHROME,'/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>fs.existsSync(p));
if(!chrome)throw Error('Set CHROME_BIN to an installed Chrome executable.');
const servers=new Map();
async function serve(directory){
 if(servers.has(directory))return servers.get(directory).url;
 const server=createStaticServer({root:path.join(directory,'modular')});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const url='http://127.0.0.1:'+server.address().port+'/';servers.set(directory,{server,url});return url;
}
async function measure(directory,label,{runs=1,seconds=10,fixture='armada',size=1024,transport}={}){
 const evidence=path.join(out,label),env={...process.env,CHROME_BIN:chrome,VF_BASE_URL:await serve(directory),
  VF_APP_PATH:'',VF_TEST_EXECUTION:'',VF_RULES_FORMAT:'3',VF_EVIDENCE_DIR:evidence,VF_FLEET_FIXTURE:fixture,
  VF_FLEET_SHIPS:String(size),VF_FLEET_SECONDS:String(seconds),VF_FLEET_RUNS:String(runs),VF_FLEET_WARMUP_TICKS:'0',
  VF_FLEET_QUALITY:'high',VF_FLEET_NATIVE_CANVAS:'1',VF_FLEET_TRANSPORT:transport||'',VF_FLEET_PROFILE:'0',
  VF_EXPECT_FLEET_VIEW:fixture==='armada'&&directory===root&&(!transport||transport==='fleet-view-v1')?'1':'0',
  VF_FLEET_TRACE:compare?'0':'1',VF_HARDWARE:qualify?'1':'0',VF_HEADED:qualify?'1':'0'};
 await new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,[path.join(root,'tools/benchmark_fleet_warfare.mjs')],{cwd:directory,env,stdio:'inherit'});
  child.once('error',reject);child.once('exit',code=>code===0?resolve():reject(Error('Benchmark failed in '+evidence)));
 });
 return JSON.parse(fs.readFileSync(path.join(evidence,'benchmark.json'),'utf8'));
}
const save=data=>{fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(data,null,2)+'\n');console.log(JSON.stringify(data,null,2));};
const median=values=>values.slice().sort((a,b)=>a-b)[Math.floor(values.length/2)];
try{
 if(compare){
  const predecessor=path.resolve(option),pairs=[];
  if(fs.realpathSync(predecessor)===fs.realpathSync(root))throw Error('Select a separate predecessor checkout.');
  for(let pair=0;pair<5;pair++){
   const row={};pairs.push(row);
   for(const arm of pair%2?['candidate','original']:['original','candidate']){
    const label='pair-'+(pair+1)+'-'+arm;
    const report=await measure(arm==='original'?predecessor:root,label,{transport:arm==='candidate'?process.env.VF_FLEET_TRANSPORT:undefined});
    const run=report.cases[0];
    row[arm]={label,source:run.sourceHash,fixture:report.fixture.sha256,setup:run.setup,ticksPerSecond:run.physicalTicksPerWallSecond,
     callbackP95Ms:run.frames.intervalMs.p95,lagTicks:run.samples.map(s=>s.progress.publicationLagUpperBoundTicks),
     calibration:[run.calibration.before.medianMs,run.calibration.after.medianMs]};
   }
   if(JSON.stringify(row.candidate.setup)!==JSON.stringify(row.original.setup)||row.candidate.fixture!==row.original.fixture)throw Error('The paired openings differ.');
  }
  const values=pairs.flatMap(p=>[...p.original.calibration,...p.candidate.calibration]),spread=(Math.max(...values)-Math.min(...values))/median(values);
  const smaller=[];
  for(let pair=0;pair<3;pair++){
   const row={};smaller.push(row);
   for(const arm of pair%2?['candidate','original']:['original','candidate']){
    const r=await measure(arm==='original'?predecessor:root,'256-'+(pair+1)+'-'+arm,{fixture:'mixed',size:256});
    const c=r.cases[0];row[arm]={actors:c.setup.ships,ticksPerSecond:c.physicalTicksPerWallSecond,callbackP95Ms:c.frames.intervalMs.p95,finite:c.final.finite};
   }
  }
  save({mode,pairs,smaller,calibrationSpread:spread,timingUsable:spread<=.18,originalMedianTicks:median(pairs.map(p=>p.original.ticksPerSecond)),candidateMedianTicks:median(pairs.map(p=>p.candidate.ticksPerSecond))});
 }else{
  const report=await measure(root,'grand-armada',{runs:qualify?3:1,seconds:qualify?300:10,transport:qualify?undefined:process.env.VF_FLEET_TRANSPORT});
  const checks=grandArmadaQualification(report,qualify&&option==='--reference-verified');
  const referenceHardwareQualified=qualify&&Object.values(checks).every(Boolean);
  if(qualify){
   report.referenceHardwareQualified=referenceHardwareQualified;
   report.qualificationChecks=checks;
   fs.writeFileSync(path.join(out,'grand-armada/benchmark.json'),JSON.stringify(report,null,2)+'\n');
  }
  save({mode,referenceHardwareQualified,checks,runs:report.cases.map(r=>({tickRate:r.physicalTicksPerWallSecond,simulationRate:r.simulationRate,callbackP95Ms:r.frames.intervalMs.p95,presentedP95Ms:r.trace?.presentedIntervalsMs?.p95??null,frameTargets:r.frameTargets.fps30})),report:path.join(out,'grand-armada/benchmark.json')});
  if(qualify&&!referenceHardwareQualified)process.exitCode=1;
 }
}finally{await Promise.all([...servers.values()].map(({server})=>new Promise(resolve=>server.close(resolve))));}
