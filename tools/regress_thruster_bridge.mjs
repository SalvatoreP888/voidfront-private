// Mock host transaction coverage: no shaders or hardware performance claims.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),{check,summary,applyExit}=reporter,runs=[];
let completed=false,fatalError=null;
try{
 for(const variant of ['cpu','full','compact','failed-full','failed-compact']){
  await gotoApp(page,resolveBaseUrl());await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
  const result=await page.evaluate(async variant=>{
   const root=vf(),t=root.__test,st=t.state();t.pause(true);st.options.production=st.options.reinforce=false;for(const s of st.ships)s.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
   const s=t.spawn(0,'frigate',70000,39000,false);s.warp=0;s.aiVel={vx:100,vy:30};s.order={kind:'hold',x:s.x+2000,y:s.y+600};s.scan=s.aiNext=s.reload=999;s.target=null;s.angle=.2;s.driveOmega=.3;t.refreshSpatialIndex();let calls=0,hostOnly=true;
   if(variant!=='cpu'){
    const C=VoidfrontCompute,engine={ready:true,metrics:{actors:1,bufferMiB:0},selfTests:[],status(){return{ready:true,mock:true};},dispose(){},async motion(data){calls++;hostOnly=hostOnly&&data[C.F.MOVE]===0;if(variant==='failed-full')throw Error('Intentional lost readback');return data;}};
    if(variant.includes('compact'))engine.motionCompact=async data=>{calls++;hostOnly=hostOnly&&data[C.F.MOVE]===0;if(variant==='failed-compact')throw Error('Intentional compact failure');const out=new Float32Array(data.length/C.STRIDE*C.VIEW_STRIDE),source={X:0,Y:1,VX:2,VY:3,ANGLE:6,SPIN:7,FLAME:26,ROUTEUNTIL:27,ROUTEX:28,ROUTEY:29,HASROUTE:30,SIDE:31,AIVX:33,AIVY:34,OMEGA:39,E0:48,E1:52,E2:56,E3:60,ON0:64,ON1:65,ON2:66,ON3:67,SHIELDSUM:70,ID:18};for(let i=0;i<data.length/C.STRIDE;i++)for(const [name,at]of Object.entries(C.VIEW))out[i*C.VIEW_STRIDE+at]=data[i*C.STRIDE+source[name]];return out;};
    const CE=C.ComputeEngine,create=CE.create,descriptor=Object.getOwnPropertyDescriptor(navigator,'gpu');if(!navigator.gpu)Object.defineProperty(navigator,'gpu',{configurable:true,value:{}});CE.create=async()=>engine;try{await root.__compute.select('webgpu',true,{});}finally{CE.create=create;if(!descriptor)delete navigator.gpu;else Object.defineProperty(navigator,'gpu',descriptor);}
    if(variant==='failed-compact')t.forceComputeRecovery();await root.__compute.step(1);
   }else t.step(1);
   return{variant,calls,hostOnly,pose:{x:s.x,y:s.y,vx:s.vx,vy:s.vy,angle:s.angle,driveOmega:s.driveOmega,omega:s.omega},compute:root.__compute.status(),finite:t.invariants().finite};
  },variant);runs.push(result);
 }
 const reference=runs[0].pose;
 for(const run of runs.slice(1)){
  check(run.variant+': device packet skips duplicate hull integration',run.calls>0&&run.hostOnly&&run.finite,JSON.stringify(run));
  check(run.variant+': angular force integrates exactly once',run.pose.driveOmega===reference.driveOmega&&run.pose.angle===reference.angle&&run.pose.omega===reference.omega,JSON.stringify({reference,result:run.pose}));
  check(run.variant+': translation matches CPU within packet precision',Object.keys(reference).filter(k=>['x','y','vx','vy'].includes(k)).every(k=>Math.abs(reference[k]-run.pose[k])<.01));
  if(run.variant.startsWith('failed'))check(run.variant+': full CPU recovery completes the same tick',run.compute.stats.cpuRecoveryTicks===1&&run.compute.active==='cpu');
 }
 check('No page or console errors',errors.length===0,errors.join(' | '));summary('mounted thruster host bridge');completed=true;
}catch(error){fatalError=String(error);throw error;}finally{const evidence={label:'Mock engine host integration/recovery only; no device/shader qualification',runs,errors,result:{fails:reporter.fails,skips:reporter.skips,completed,fatalError},modules:Object.fromEntries(['03-main.js','09-performance-core.js','10-component-core.js'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(new URL('../modular/js/'+name,import.meta.url))).digest('hex')]))};fs.writeFileSync(process.env.VF_THRUSTER_BRIDGE_REPORT||path.join(os.tmpdir(),'vf050-thruster-bridge.json'),JSON.stringify(evidence,null,2)+'\n');await browser.close();}
applyExit();
