// Host-only mock engine: no shaders, GPU physics or physical-device claims.
// Exercise the real probe prepare/restore path and subsequent slot allocation.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,
  selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser);
const reporter=createReporter(),{check,summary,applyExit}=reporter,runs=[];
const name=process.env.VF_EVIDENCE_NAME||'vf039-probe.json';
if(!/^[\w-]+\.json$/.test(name))throw new Error('Invalid evidence name');
try{
 for(const [frontline,doctrine] of [[false,false],[true,false],[true,true]])for(const probe of [false,true]){
  await gotoApp(page,resolveBaseUrl());await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
  const result=await page.evaluate(async({probe,frontline,doctrine})=>{
   const root=document.getElementById('vf'),t=root.__test;t.pause(true);t.fractureLab();t.pause(true);t.setPilotMode('tactical');t.setFrontlineCommitment(frontline);t.setDoctrineCommitment(doctrine);
   for(const s of t.state().ships)s.alive=false;t.__save.syncRoster(t.state().ships);t.refreshSpatialIndex();
   const n=t.state().sites.find(n=>n.system===1),fleet=[],wing={id:900001,team:0,type:'bomber',members:[],x:66000,y:39000,vx:0,vy:0,alert:0,phase:0,lane:0,commandSite:n.id};t.state().groups.push(wing);
   for(let i=0;i<800;i++){
    const s=t.spawn(0,i<16?'bomber':'fighter',66000+(i%40)*70,39000+Math.floor(i/40)*70,false,i<16?wing:null);
    if(!s)throw Error('Probe fixture spawn '+i);
    s.objective=n.id;s.systemId=1;s.homeStart=null;s.order=null;s.escortId=null;s.target=null;s.scan=s.aiNext=9999;fleet.push(s);
   }
   for(let i=0;i<2;i++){const enemy=t.spawn(1,'cruiser',n.x+4000,n.y+i*700,false);enemy.objective=n.id;enemy.systemId=1;enemy.homeStart=null;enemy.order=null;}
   t.__save.setScalars({...t.state(),seed:t.rngState(),id:Math.max(...t.state().ships.map(s=>s.id))+1,labMode:false});t.refreshSpatialIndex();
   t.pilotTransitGoal(fleet[0],{x:n.x,y:n.y,stop:true});
   let motionCalls=0;
   const engine={ready:true,metrics:{actors:800,bufferMiB:0},selfTests:[],status(){return{ready:true,mock:true};},dispose(){},async motion(data){motionCalls++;await new Promise(r=>setTimeout(r,5));return data;}};
   const CE=window.VoidfrontCompute.ComputeEngine,create=CE.create,descriptor=Object.getOwnPropertyDescriptor(navigator,'gpu');
   if(!navigator.gpu)Object.defineProperty(navigator,'gpu',{configurable:true,value:{}});
   CE.create=async()=>engine;
   try{await root.__compute.select('auto',true,{});}finally{CE.create=create;if(!descriptor)delete navigator.gpu;else Object.defineProperty(navigator,'gpu',descriptor);}
   // Use the actual backend-selection policy to keep a warm mock engine while
   // selecting CPU, exactly as a slower GPU leaves the real device warm.
   for(let i=0;i<3;i++)t.finishAutoTrial(.01,100,1);
   const armed=t.autoTrial();
   wing.strike.reviewAt=-1; // A probe must not consume the live wing's next decision.
   const snapshot=()=>JSON.stringify({sim:t.state().sim,tick:t.state().tick,rng:t.rngState(),frontline:t.__save.getExtra().v2?.frontlineOrders,doctrine:t.__save.getExtra().v2?.doctrineOrders,wing:wing.strike,ships:fleet.map(s=>({id:s.id,x:s.x,y:s.y,vx:s.vx,vy:s.vy,angle:s.angle,driveOmega:s.driveOmega,scan:s.scan,target:s.target?.id||null,pilot:s.pilot||null,shield:s.shield,banks:s.shieldBanks})),counters:t.state().warCounters,rounds:t.state().rounds.length});
   const before=snapshot();if(probe)await t.runReprobe();const same=before===snapshot();
   const goals=fleet.map(s=>({id:s.id,goal:t.pilotTransitGoal(s,{x:n.x,y:n.y,stop:true}),pilot:s.pilot}));
   await root.__compute.select('cpu');
   return{probe,frontline,doctrine,motionCalls,armed,same,goals,finite:t.invariants().finite};
  },{probe,frontline,doctrine});
  check(`${probe?'probe':'control'}: mock engine armed through real CPU selection`,result.armed.ready&&result.armed.active==='cpu'&&result.armed.preference==='auto');
  check(`${probe?'probe':'control'}: expected host probe execution`,result.motionCalls===(probe?1:0),String(result.motionCalls));
  check(`${probe?'probe':'control'}: live world restored synchronously`,result.same&&result.finite);
  runs.push(result);
 }
 const equal=[0,2,4].every(i=>JSON.stringify(runs[i].goals)===JSON.stringify(runs[i+1].goals));
 check('Probe cannot change subsequent 800-ship legacy formations, frontline patrols or faction fronts',equal);
 check('No console/page errors',errors.length===0,errors.join(' | '));summary('formation probe isolation');
 const main=await(await fetch(new URL('js/03-main.js',resolveBaseUrl()))).text();
 fs.writeFileSync(new URL(`./perf_evidence/${name}`,import.meta.url),JSON.stringify({label:'mock-engine host isolation only; no shaders or hardware GPU exercised',sourceSHA256:crypto.createHash('sha256').update(main).digest('hex'),browser:await browser.version(),runs:runs.map(r=>({...r,goalsSHA256:crypto.createHash('sha256').update(JSON.stringify(r.goals)).digest('hex'),goals:undefined})),equal,errors,result:{fails:reporter.fails,skips:reporter.skips}},null,2)+'\n');
}finally{await browser.close();}
applyExit();
