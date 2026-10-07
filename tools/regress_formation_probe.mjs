// Host-only mock engine: no shaders, GPU physics or physical-device claims.
// Exercise the real probe prepare/restore path and subsequent slot allocation.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {evidencePath,launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,
  selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser);
const reporter=createReporter(),{check,summary,applyExit}=reporter,runs=[];
const name=process.env.VF_EVIDENCE_NAME||'vf039-probe.json';
if(!/^[\w-]+\.json$/.test(name))throw new Error('Invalid evidence name');
try{
 for(const [frontline,doctrine,teamwork] of [[false,false,false],[true,false,false],[true,true,false],[true,true,true]])for(const probe of [false,true]){
  await gotoApp(page,resolveBaseUrl());await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
  const result=await page.evaluate(async({probe,frontline,doctrine,teamwork})=>{
   const root=document.getElementById('vf'),t=root.__test;t.pause(true);t.fractureLab();t.pause(true);t.setPilotMode('tactical');t.setFrontlineCommitment(frontline);t.setDoctrineCommitment(doctrine);t.setTeamworkCommitment(teamwork);
   for(const s of t.state().ships)s.alive=false;t.__save.syncRoster(t.state().ships);t.refreshSpatialIndex();
   const n=t.state().sites.find(n=>n.system===1),fleet=[],wing={id:900001,team:0,type:'bomber',members:[],x:66000,y:39000,vx:0,vy:0,alert:0,phase:0,lane:0,commandSite:n.id};t.state().groups.push(wing);
   for(let i=0;i<800;i++){
    const s=t.spawn(0,i<16?'bomber':'fighter',66000+(i%40)*70,39000+Math.floor(i/40)*70,false,i<16?wing:null);
    if(!s)throw Error('Probe fixture spawn '+i);
    s.objective=n.id;s.systemId=1;s.homeStart=null;s.order=null;s.escortId=null;s.target=null;s.scan=s.aiNext=9999;fleet.push(s);
   }
   const enemies=[];for(let i=0;i<2;i++){const enemy=t.spawn(1,'cruiser',n.x+4000,n.y+i*700,false);enemy.objective=n.id;enemy.systemId=1;enemy.homeStart=null;enemy.order=null;enemies.push(enemy);}
   let observedContact=null;
   if(teamwork){
    // Only the new fourth pair places a real observer inside this cohort.
    // The first three historical physical fixtures remain unchanged.
    const ally=fleet[40],enemy=enemies[0];ally.x=ally.px=n.x-2000;ally.y=ally.py=n.y+300;
    enemy.x=enemy.px=ally.x+Math.min(300,t.sensorRange(ally)*.5);enemy.y=enemy.py=ally.y;ally.target=enemy;
    observedContact={allyId:ally.id,targetId:enemy.id,withinSensor:Math.hypot(enemy.x-ally.x,enemy.y-ally.y)<=t.sensorRange(ally)};
   }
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
   const snapshot=()=>JSON.stringify({sim:t.state().sim,tick:t.state().tick,rng:t.rngState(),frontline:t.__save.getExtra().v2?.frontlineOrders,doctrine:t.__save.getExtra().v2?.doctrineOrders,teamwork:t.__save.getExtra().v2?.teamworkOrders,wing:wing.strike,ships:fleet.map(s=>({id:s.id,x:s.x,y:s.y,vx:s.vx,vy:s.vy,angle:s.angle,driveOmega:s.driveOmega,scan:s.scan,target:s.target?.id||null,pilot:s.pilot||null,shield:s.shield,banks:s.shieldBanks})),counters:t.state().warCounters,rounds:t.state().rounds.length});
   const before=snapshot();if(probe)await t.runReprobe();const same=before===snapshot();
   const goals=fleet.map(s=>({id:s.id,goal:t.pilotTransitGoal(s,{x:n.x,y:n.y,stop:true}),pilot:s.pilot}));
   await root.__compute.select('cpu');
   return{probe,frontline,doctrine,teamwork,observedContact,teamworkMode:t.teamworkMode(),teamworkStats:t.teamworkStats(),teamworkOrders:t.__save.getExtra().v2?.teamworkOrders,motionCalls,armed,same,goals,finite:t.invariants().finite};
  },{probe,frontline,doctrine,teamwork});
  check(`${probe?'probe':'control'}: mock engine armed through real CPU selection`,result.armed.ready&&result.armed.active==='cpu'&&result.armed.preference==='auto');
  check(`${probe?'probe':'control'}: expected host probe execution`,result.motionCalls===(probe?1:0),String(result.motionCalls));
  check(`${probe?'probe':'control'}: live world restored synchronously`,result.same&&result.finite);
  check(`${probe?'probe':'control'}: explicit teamwork mode and saved plans`,result.teamworkMode===teamwork&&(teamwork?result.observedContact?.withinSensor&&result.teamworkStats.cohorts>0&&Array.isArray(result.teamworkOrders?.plans)&&result.teamworkOrders.plans.some(([,p])=>p.contacts.includes(result.observedContact.targetId)):result.teamworkOrders===undefined));
  runs.push(result);
 }
 const equal=[0,2,4,6].every(i=>JSON.stringify(runs[i].goals)===JSON.stringify(runs[i+1].goals));
 check('Probe cannot change subsequent 800-ship legacy formations, frontline patrols, faction fronts or fleet teamwork',equal);
 check('No console/page errors',errors.length===0,errors.join(' | '));summary('formation probe isolation');
 const main=await(await fetch(new URL('js/03-main.js',resolveBaseUrl()))).text();
 fs.writeFileSync(evidencePath(name),JSON.stringify({label:'mock-engine host isolation only; no shaders or hardware GPU exercised',sourceSHA256:crypto.createHash('sha256').update(main).digest('hex'),browser:await browser.version(),runs:runs.map(r=>({...r,goalsSHA256:crypto.createHash('sha256').update(JSON.stringify(r.goals)).digest('hex'),goals:undefined})),equal,errors,result:{fails:reporter.fails,skips:reporter.skips}},null,2)+'\n');
}finally{await browser.close();}
applyExit();
