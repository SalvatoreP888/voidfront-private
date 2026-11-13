// Isolated render worlds; simultaneous pages are correctness-only, never timing.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl} from './harness.mjs';
import {prepareFleetBattle} from './fleet_warfare_fixture.mjs';import {sourceManifest,sha256} from './engine_evidence.mjs';
const transports=process.env.VF_PIXEL_TRANSPORTS?.split(',')||['lanes-v1','packed-v1'],publications=process.env.VF_PIXEL_PUBLICATIONS?.split(',')||['default','default'];assert.equal(transports.length,2);assert.equal(publications.length,2);assert(publications.every(v=>['default','fresh'].includes(v)));
const views=process.env.VF_PIXEL_VIEWS?.split(',')||['generic','generic'];assert.equal(views.length,2);assert(views.every(v=>['generic','schema-v1'].includes(v)));
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf078/trajectory-pixels';fs.mkdirSync(out,{recursive:true});
const {browser}=await launchBrowser([],{protocolTimeout:600000}),report={provenance:sourceManifest(),transports,publications,views,label:'Isolated native Canvas worlds at identical live projectile ticks; correctness only',cases:[],complete:false};
async function open(transport='legacy',publication='default',view='generic'){
 const {page,errors}=await openAppPage(browser);await page.setViewport({width:1280,height:800});await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});const url=new URL(resolveBaseUrl());url.searchParams.set('execution','sync');url.searchParams.set('transport',transport);if(publication==='fresh')url.searchParams.set('publication','fresh');if(view==='schema-v1')url.searchParams.set('view',view);await gotoApp(page,url.href);await waitAppReady(page);return{page,errors};
}
try{
 for(const kind of ['mixed','ordnance']){
  const setup=await open(),fixture=await setup.page.evaluate(prepareFleetBattle,{size:256,kind}),save=await setup.page.evaluate(async()=>{vf().__test.step(20);return vf().__v3.capture();});assert.deepEqual(setup.errors,[]);await setup.page.close();
  const worlds=[];
  for(let i=0;i<transports.length;i++){
   const transport=transports[i],publication=publications[i],view=views[i],world=await open(transport,publication,view);world.transport=transport;world.label=(publication==='default'?transport:transport+'-'+publication)+'-'+view;await world.page.evaluate(async save=>{
    // Observe the acknowledged publication without reconstructing authority on
    // render-side actors or sharing one renderer's caches between two worlds.
    const create=VFSimulationWorker.create;VFSimulationWorker.create=async options=>{const client=await create(options),snapshot=client.snapshot;client.snapshot=async(...args)=>{const frame=await snapshot(...args);globalThis.__trajectoryFrame=frame;globalThis.__trajectoryPrograms=client.metadata.viewPrograms;globalThis.__trajectoryTransport=client.metadata.transport;return frame;};return client;};
    const g=vf();await g.__v3.load(save);g.__studio.pause(true);await g.__execution.activate();await g.__execution.barrier();
   },save);worlds.push(world);
  }
  for(const ticks of [1,39,60]){
   for(const world of worlds)await world.page.evaluate(n=>vf().__execution.advance(n),ticks);
   const bookmark=await worlds[0].page.evaluate(()=>{const traces=__trajectoryFrame.presentation.projectiles,t=traces.terminal[0];let p;if(t){if(traces.format==='trace-f64-v1'){if(!Number.isSafeInteger(t.row.count)||t.row.count<1)throw Error('Require an actual packed terminal point.');const index=(t.row.count-1)*5;p={x:t.row.points[index+1],y:t.row.points[index+2]};}else p=t.row.points.at(-1);}else p=(traces.rows.find(([p])=>!p.fighterRound)||traces.rows[0])?.[0];if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))throw Error('Require an actual trajectory.');return{x:p.x,y:p.y,z:180};});
   const arms=[];
   for(const world of worlds){
    const row=await world.page.evaluate(async bookmark=>{
     const g=vf(),frame=__trajectoryFrame,traces=frame.presentation.projectiles;g.__v3.visitCamera(bookmark);if(!g.__render.refVisible(bookmark.x,bookmark.y,0))throw Error('Trajectory camera misses its subject.');
     const before=JSON.stringify(await g.__v3.capture()),images=[],draws=[],round=VFCinematicEngine.round,terminal=VFCinematicEngine.terminal;let active=0,gone=0;
     VFCinematicEngine.round=function(...args){const result=Reflect.apply(round,this,args);if(result)active++;return result;};VFCinematicEngine.terminal=function(...args){const result=Reflect.apply(terminal,this,args);if(result)gone++;return result;};
     try{for(const fraction of [0,.125,.5,.875,1]){active=gone=0;g.__render.benchmarkBackend(null,fraction);draws.push({active,terminal:gone});const c=document.getElementById('space'),pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;images.push([...new Uint8Array(await crypto.subtle.digest('SHA-256',pixels))].map(n=>n.toString(16).padStart(2,'0')).join(''));}}
     finally{VFCinematicEngine.round=round;VFCinematicEngine.terminal=terminal;}
     return{tick:frame.tick,rounds:frame.rounds.length,activeSamples:traces.rows.length,terminals:traces.terminal.length,draws,images,before,viewPrograms:globalThis.__trajectoryPrograms,transport:globalThis.__trajectoryTransport,unchanged:JSON.stringify(await g.__v3.capture())===before};
    },bookmark);
    const {before,...result}=row;result.stateSHA256=sha256(before);arms.push(result);assert(row.unchanged,'Rendering never changes an authoritative field.');if(world.transport==='assets-v1'){assert.equal(row.transport.version,5);assert(row.transport.assets.publications>0&&row.transport.assets.roots>0);}if(views[worlds.indexOf(world)]==='schema-v1'){assert.equal(row.viewPrograms.backend,'schema-v1');assert(row.viewPrograms.shaped>0&&row.viewPrograms.writes>0);}assert(result.draws.some(draw=>draw.active+draw.terminal>0),'Full-image equality must include visible drawn projectiles.');
    const data=await world.page.$eval('#space',canvas=>canvas.toDataURL());fs.writeFileSync(path.join(out,kind+'-'+row.tick+'-'+world.label+'.png'),Buffer.from(data.split(',')[1],'base64'));
   }
   report.cases.push({kind,ticks,bookmark,arms});assert.equal(arms[1].stateSHA256,arms[0].stateSHA256,'Matched full saves include RNG and solver state.');assert.deepEqual(arms[1].draws,arms[0].draws);assert.deepEqual(arms[1].images,arms[0].images,kind+' full live trajectory pixels differ');console.log('PASS '+kind+' tick '+arms[0].tick+': '+arms[0].activeSamples+' active, '+arms[0].terminals+' consumed traces; identical full images in isolated render worlds');
  }
  for(const world of worlds){assert.deepEqual(world.errors,[]);await world.page.close();}
 }
 assert(report.cases.some(row=>new Set(row.arms[0].images).size>1),'Fractional presentation visibly moves.');assert(report.cases.some(row=>row.arms[0].draws.some(draw=>draw.terminal>0)),'Consumed traces are visibly drawn.');report.complete=true;
}catch(error){report.failure=error.stack;throw error;}
finally{fs.writeFileSync(path.join(out,'trajectory-pixels.json'),JSON.stringify(report,null,2)+'\n');await browser.close();}
