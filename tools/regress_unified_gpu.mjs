import {launchUnifiedGpuBrowser} from './unified-gpu-harness.mjs';
// Requires an actual WebGPU device. SwiftShader execution is software-GPU
// correctness evidence, NEVER a hardware/FPS claim. No skip may pass this gate.
import fs from 'node:fs';import assert from 'node:assert/strict';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl} from './harness.mjs';
const dir='_scratch/unified';fs.mkdirSync(dir,{recursive:true});const result={kind:'WebGPU execution on software adapter',checks:[]};
const {browser}=await launchUnifiedGpuBrowser();
let gpuStderr='';browser.process()?.stderr?.on('data',b=>gpuStderr+=b.toString());
function check(name,ok,detail){result.checks.push({name,pass:!!ok,detail});console.log(ok?'PASS':'FAIL',name,JSON.stringify(detail));assert.ok(ok,name);}
try{
 const {page,errors}=await openAppPage(browser);await page.setViewport({width:1280,height:800});await page.evaluateOnNewDocument(()=>{globalThis.requestAnimationFrame=()=>0;});await gotoApp(page,resolveBaseUrl());await waitAppReady(page);await page.waitForFunction(()=>!vf().__compute.status().checking&&!vf().__graphics.status().checking,{timeout:60000,polling:100});
 const initial=await page.evaluate(async()=>{const g=vf();g.__test.pause(true);const a=await navigator.gpu.requestAdapter();return{compute:g.__compute.status(),render:g.__graphics.status(),next:g.__simulationNext.status(),adapter:a?{vendor:a.info.vendor,architecture:a.info.architecture,device:a.info.device,description:a.info.description}:null,art:document.getElementById('artStyleSelect').value,rules:g.__v3.defaultRules()};});
 result.adapter=initial.adapter;check('Default unified rules, real WebGPU compute and WebGPU rendering are active',initial.compute.active==='webgpu'&&initial.render.active==='webgpu'&&initial.next.enabled&&initial.art==='next',initial);
 const oracle=await page.evaluate(async()=>{
  const adapter=await navigator.gpu.requestAdapter(),device=await adapter.requestDevice(),S=VFSimulationNext,C=VFComponents,U=VFUnifiedCompute;
  const jobs=[];
  for(let i=0;i<48;i++){
   const bp=C.preset(i%2?'machine':'aegis',['fighter','frigate','cruiser','battleship'][i%4],VF2Assets),v=C.compile(bp),health=Array(bp.parts.length).fill(1);for(let j=0;j<health.length;j++)if(i%3===0&&j%4===0)health[j]=0;
   const geometry=C.massGeometry(v),mass=10+i,inertia=Math.max(.1,geometry.polar*mass/geometry.mass),acceleration=20+i,turn=.2+i*.01,drive=C.propulsion(v,health,{mass,acceleration,turn,cx:geometry.cx,cy:geometry.cy});
   const s={id:i+1,vx:i-20,vy:9-i*.1,angle:i*.17,driveOmega:.1,impactSpin:-.03,aiVel:{vx:30-i,vy:i*.3},bodyMass:mass,bodyInertia:inertia,comX:geometry.cx,comY:geometry.cy,r:i%2?30:10,componentState:{output:{power:.8,bridge:1}}};
   const shield={eligible:true,power:.8,regen:24,delay:1,focus:i%2?'forward':null,fedSurge:1,banks:Array.from({length:4},(_,j)=>({energy:20,cap:40,lastHit:-10,rebootUntil:-1,online:j%2===0}))};jobs.push({s,nextDrive:{drive,acceleration,turn},facing:.5,moving:true,shield});
  }
  const got=await U.run(device,jobs,1/60,10);let max=0,bad=[];
  for(let i=0;i<jobs.length;i++){const {s,nextDrive:d}=jobs[i],dt=1/60,ca=Math.cos(s.angle),sa=Math.sin(s.angle),acc=S.acceleration(s.vx,s.vy,s.aiVel.vx,s.aiVel.vy,d.acceleration,dt,s.r>=20),torque=S.torque(s.angle,.5,s.driveOmega+s.impactSpin,d.turn,s.bodyInertia,d.drive.torqueScale,dt,s.r>=20),f=C.solvePropulsion(d.drive,(acc.x*ca+acc.y*sa)*s.bodyMass,(-acc.x*sa+acc.y*ca)*s.bodyMass,torque,.8),vx=s.vx+(f.x*ca-f.y*sa)/s.bodyMass*dt,vy=s.vy+(f.x*sa+f.y*ca)/s.bodyMass*dt,spin=s.driveOmega+f.torque/s.bodyInertia*dt,angle=s.angle+(spin+s.impactSpin)*dt,nc=Math.cos(angle),ns=Math.sin(angle),r=[vx,vy,spin,s.impactSpin,angle,Math.atan2(Math.sin(angle-s.angle),Math.cos(angle-s.angle))/dt,(ca-nc)*s.comX-(sa-ns)*s.comY,(sa-ns)*s.comX+(ca-nc)*s.comY,f.effort,vx*dt,vy*dt,s.id];
   for(let j=0;j<r.length;j++){const error=Math.abs(r[j]-got[i*20+j]);max=Math.max(max,error);if(error>0.002*Math.max(1,Math.abs(r[j])))bad.push({i,j,expected:r[j],actual:got[i*20+j],error});}
   for(let j=0;j<4;j++){const expected=20+6*.8*(i%2?(j===0?2.2:.6):1)/60;if(Math.abs(got[i*20+12+j]-expected)>1e-4)bad.push({i,j,shield:true});}
  }
  const metrics=await U.metrics(device);device.destroy();return{actors:jobs.length,maxAbsoluteDifference:max,bad,metrics};
 });
 check('GPU allocation/integration agrees with CPU oracle for healthy and damaged asymmetric drives',oracle.bad.length===0&&oracle.metrics.ticks===1,oracle);
 const live=await page.evaluate(async()=>{const g=vf(),v=g.__v3,t=g.__test;await v.start({...v.configuration(),defender:'aegis',attacker:'machine',seed:79321,production:false,reinforceDefender:false,reinforceAttacker:false,rules:v.defaultRules()});t.pause(true);await g.__compute.select('webgpu');const start=g.__simulationNext.status().gpuTicks;await g.__compute.step(90);const snapshot=await v.capture();await g.__compute.step(30);const after=JSON.stringify(await v.capture());await v.load(snapshot);t.pause(true);await g.__compute.select('webgpu');await g.__compute.step(30);t.render();return{gpuTicks:g.__simulationNext.status().gpuTicks-start,status:g.__compute.status(),finite:t.invariants().finite,futureEqual:after===JSON.stringify(await v.capture()),rule:v.configuration().rules.simulationNext};});
 check('Game uses GPU results for live fixed ticks without errors or nonfinite state',live.gpuTicks>=120&&live.status.active==='webgpu'&&live.finite&&live.status.errors.length===0,live);
 check('GPU save/reload reproduces the subsequent GPU timeline',live.futureEqual,live);
 await page.screenshot({path:dir+'/unified-webgpu.png'});
 const loss=await page.evaluate(async()=>{const g=vf(),t=g.__test;const tick=t.state().tick;g.__compute.loseDevice();await new Promise(r=>setTimeout(r,100));await g.__compute.step(1);return{tickBefore:tick,tickAfter:t.state().tick,finite:t.invariants().finite,state:g.__compute.status()};});
 check('Device loss retains the world and advances once on the full fallback',loss.tickAfter===loss.tickBefore+1&&loss.finite&&loss.state.active==='cpu',loss);
 check('No unexpected browser errors',errors.length===0,errors);result.passed=true;
}finally{result.gpuStderr=gpuStderr;fs.writeFileSync(dir+'/gpu-validation.json',JSON.stringify(result,null,2));await browser.close();}
