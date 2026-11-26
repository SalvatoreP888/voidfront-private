'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const path=require('node:path'),{execFileSync}=require('node:child_process');
const baselineCommit='2c11f73bfc8de65064ed5896644734f7b401a859';
const C=require('../modular/js/10-component-core.js'),A=require('../modular/js/07-v2-assets.js');
const baselineSource=execFileSync('git',['show',baselineCommit+':modular/js/47-routed-systems.js'],{encoding:'utf8'}),baseModule={exports:{}};
new Function('module','exports',baselineSource)(baseModule,baseModule.exports);
const old=baseModule.exports,next=require('../modular/js/47-routed-systems.js'),text=fs.readFileSync('engine/simulation/routed-systems.ts','utf8');
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf092/drive-unit';fs.mkdirSync(out,{recursive:true});
function fixture(type,api){
 const bp=C.preset('aegis',type,A),model=C.compile(bp),health=bp.parts.map(()=>1),output=C.outputs(bp,health),state={health,initial:output,output,energy:output.battery+40,revision:0};
 const b={id:1,alive:true,model,componentState:state},scales={value:1,calls:0};
 const system=api.create(C,{livePower:()=>true,refreshPowerOnDamage:()=>true,reactorScale(){scales.calls++;return scales.value;}});
 system.state(b);system.tick(b,1/60,1);
 const drive=C.propulsion(model,health,{mass:100,acceleration:10,turn:.4});
 return{b,bp,drive,system,scales};
}
function reference(f,x,y,torque,tolerance){let calls=0;const solve=q=>{calls++;return f.system.solveDrive(f.b,f.drive,x*q,y*q,torque);};let force=solve(1);const errorTorque=Math.abs(force.torque-torque);if(errorTorque>tolerance){const zero=solve(0);if(Math.abs(zero.torque-torque)<errorTorque){let lo=0,hi=1;for(let n=0;n<4;n++){const mid=(lo+hi)/2,attempt=solve(mid);if(Math.abs(attempt.torque-torque)<=tolerance)lo=mid;else hi=mid;}force=solve(lo);}else force=solve(1);}return{force,calls};}
let seed=57192;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);let checks=0,referenceScales=0,candidateScales=0;const distribution={};
for(const type of ['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship','bastion','spear']){
 const a=fixture(type,old),b=fixture(type,next);
 for(let i=0;i<180;i++){
  if(i%20===0)for(const f of [a,b]){f.scales.value=(i%60)/40;f.b.componentState.energy=Math.max(0,20-i/4);f.system.tick(f.b,1/60,i+2);}
  if(i===65)for(const f of [a,b]){for(let j=0;j<f.bp.parts.length;j++)if(f.bp.parts[j].kind==='thruster')f.b.componentState.health[j]=.26;f.b.componentState.output=C.outputs(f.bp,f.b.componentState.health);f.b.componentState.revision++;}
  if(i===125)for(const f of [a,b]){f.b.vox={...f.b.model,top:new f.b.model.top.constructor(f.b.model.top),version:1};for(let j=0;j<f.b.vox.plane;j++)if(j%f.b.vox.nx===Math.floor(f.b.vox.nx/2))f.b.vox.top[j]=-1;}
  if(i===150)for(const f of [a,b]){const saved=JSON.parse(JSON.stringify(f.b.componentState));f.b.componentState=saved;f.system.reset();}
  const x=(random()*4-2)*a.drive.forceScale,y=(random()*4-2)*a.drive.forceScale,t=(random()*4-2)*a.drive.torqueScale,tolerance=i%3?Math.abs(t)*.25:0;
  a.scales.calls=b.scales.calls=0;
  const expected=reference(a,x,y,t,tolerance),actual=b.system.solvePriorityDrive(b.b,b.drive,x,y,t,tolerance);
  assert.deepEqual(actual,expected.force,`${type}/${i}/result`);assert.deepEqual(b.drive.throttles,a.drive.throttles,`${type}/${i}/throttles`);
  referenceScales+=a.scales.calls;candidateScales+=b.scales.calls;distribution[expected.calls]=(distribution[expected.calls]||0)+1;
  assert.equal(JSON.stringify(b.b.componentState),JSON.stringify(a.b.componentState),`${type}/${i}/resource state`);checks++;
 }
}
// A read scope can nest and unwind through an exception. Reactor changes
// immediately after it closes must be observed by the next ordinary read.
{
 const {system,b,scales}=fixture('cruiser',next);
 const read=()=>[b.componentState.output.bridge,b.componentState.output.power,system.systemPower(b,'shield'),system.systemPower(b,'hangar')];
 const expected=read();scales.calls=0;read();const ordinary=scales.calls;
 scales.calls=0;
 assert.throws(()=>system.withPowerRead(b,()=>{assert.deepEqual(read(),expected);system.withPowerRead(b,()=>assert.deepEqual(read(),expected));throw Error('scope test');}),/scope test/);
 assert(scales.calls<ordinary);
 scales.calls=0;scales.value=0;read();assert(scales.calls>0);
}
const result={complete:true,baselineCommit,baselineSHA256:crypto.createHash('sha256').update(baselineSource).digest('hex'),scope:'Isolated exact priority maneuver and resource continuation; not a full battle or FPS qualification',cases:checks,referenceReactorScaleCalls:referenceScales,candidateReactorScaleCalls:candidateScales,trialSolveDistribution:distribution,sourceSHA256:crypto.createHash('sha256').update(text).digest('hex')};
fs.writeFileSync(path.join(out,'drive-parity.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
module.exports={fixture,reference,next,old};
