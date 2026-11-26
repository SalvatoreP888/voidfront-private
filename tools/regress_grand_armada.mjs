// Compare the same authored save and three interpolation fractions with a prior
// checkout. Browser clocks stay paused between paid, fixed simulation steps.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createStaticServer} from './serve.mjs';
import {launchBrowser,openAppPage,gotoApp,waitAppReady} from './harness.mjs';
import {prepareFleetBattle} from './fleet_warfare_fixture.mjs';
import {prepareGrandArmada,expandNativeCanvas,nativeCanvasReady} from './grand_armada_fixture.mjs';

const original=path.resolve(process.argv[2]||'');
if(!process.argv[2]||original===process.cwd())throw Error('Supply a separate predecessor checkout.');
const out=process.env.VF_EVIDENCE_DIR||'_scratch/armada/parity';
fs.mkdirSync(out,{recursive:true});
const {browser}=await launchBrowser([],{protocolTimeout:300000}),servers=[];
async function open(directory,transport,ships=1024){
 const server=createStaticServer({root:path.join(directory,'modular')});servers.push(server);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const {page,errors}=await openAppPage(browser);
 await page.setViewport({width:1920,height:1080,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await gotoApp(page,'http://127.0.0.1:'+server.address().port+'/?execution=sync'+(transport?'&transport='+transport:''));
 await waitAppReady(page);
 if(ships===1024)await page.evaluate(prepareGrandArmada);
 else await page.evaluate(prepareFleetBattle,{size:ships,kind:'mixed'});
 await page.evaluate(expandNativeCanvas);await page.waitForFunction(nativeCanvasReady,{polling:50,timeout:30000});
 return {page,errors};
}
async function checkpoint(){
 const g=vf(),state=g.__test.state(),save=await g.__v3.capture();
 const hex=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
 const digest=v=>hex(new TextEncoder().encode(JSON.stringify(canonical(v))));
 const models=new Map();
 for(const ship of state.ships){
  if(!ship.modelKey)continue;
  if(!models.has(ship.modelKey))models.set(ship.modelKey,new Set());
  models.get(ship.modelKey).add(ship.model);
 }
 const pixels=[];
 for(const f of [0,.5,1]){
  g.__test.render(f);const c=document.getElementById('space'),ctx=c.getContext('2d');pixels.push(await hex(ctx.getImageData(0,0,c.width,c.height).data));
 }
 return {resolution:[document.getElementById('space').width,document.getElementById('space').height,devicePixelRatio],tick:state.tick,save:await digest(save),rng:(await g.__execution.committed()).rng,
  designs:[...models].map(([key,instances])=>[key,instances.size]),rounds:g.__v3.status().rounds,wrecks:state.wrecks.length,damaged:state.ships.filter(s=>s.vox).length,pixels};
}
const report={checkpoints:[]};
try{
 const a=await open(original,'legacy'),b=await open(process.cwd(),'fleet-view-v1');
 const initial=await a.page.evaluate(()=>vf().__v3.capture());
 for(const {page} of [a,b])await page.evaluate(async save=>{
  const g=vf();await g.__v3.load(save);g.__studio.pause(true);g.__presentationQuality.set('high');
  await g.__execution.activate();
 },initial);
 assert.equal(await b.page.evaluate(()=>vf().__execution.transport().fleetChannels),true);
 for(const tick of [0,60,120,600]){
  const rows=[];
  for(const {page} of [a,b]){
   await page.evaluate(async target=>{const g=vf(),n=target-g.__test.state().tick;if(n)await g.__execution.advance(n);},tick);
   rows.push(await page.evaluate(checkpoint));
  }
  report.checkpoints.push({tick,original:rows[0],candidate:rows[1]});
  assert.deepEqual(rows[1].resolution,[1920,1080,1]);
  assert(rows[1].designs.length>0&&rows[1].designs.every(([,instances])=>instances===1),'Shared blueprint identity');
  assert.deepEqual(rows[1],rows[0],'Authored continuation and Canvas at tick '+tick);
  if(tick===60)assert(rows[0].rounds>0);
  if(tick>=120)assert(rows[0].damaged>0||rows[0].wrecks>0);
 }
 await a.page.close();await b.page.close();
 const normal=await openAppPage(browser),page=normal.page;
 await gotoApp(page,'http://127.0.0.1:'+servers[1].address().port+'/');
 await waitAppReady(page);
 await page.waitForFunction(()=>vf().__execution.status().active);
 await page.evaluate(prepareGrandArmada);
 await page.evaluate(()=>vf().__execution.barrier());
 assert.equal(await page.evaluate(()=>vf().__execution.transport().fleetChannels),true,'Stage a battle selects the fleet transport on the active worker.');
 await page.evaluate(async()=>{
  const g=vf();await g.__execution.command('setBattleOption','pointDefense',false);
  g.__studio.pause(false);await g.__execution.barrier();
 });
 await page.waitForFunction(()=>vf().__test.state().tick>=4);
 const paused=await page.evaluate(async()=>{const g=vf();g.__studio.pause(true);return g.__execution.barrier();});
 const stepped=await page.evaluate(async()=>{const g=vf();await g.__execution.advance(1);return g.__execution.barrier();});
 assert(paused.paused&&stepped.paused);assert.equal(stepped.tick,paused.tick+1);
 await page.close();
 const controls=[];
 const smallOriginal=await open(original,'legacy',256),smallCandidate=await open(process.cwd(),undefined,256);
 const smallSave=await smallOriginal.page.evaluate(()=>vf().__v3.capture());
 for(const arm of [smallOriginal,smallCandidate]){
  await arm.page.evaluate(async save=>{const g=vf();await g.__v3.load(save);g.__studio.pause(true);g.__presentationQuality.set('high');await g.__execution.activate();await g.__execution.advance(120);},smallSave);
  assert.equal(await arm.page.evaluate(()=>!!vf().__execution.transport().fleetChannels),false);
  controls.push(await arm.page.evaluate(checkpoint));
  await arm.page.close();
 }
 report.smaller={size:256,original:controls[0],candidate:controls[1]};
 assert.deepEqual(controls[1],controls[0],'256-ship continuation and presentation');
 assert.deepEqual([...a.errors,...b.errors,...normal.errors,...smallOriginal.errors,...smallCandidate.errors],[]);
 report.normalLaunch={worker:true,pausedTick:paused.tick,steppedTick:stepped.tick};report.complete=true;
 console.log('PASS native 1080p saves and pixels for the 1,024-ship opening, active ordnance, damaged hulls and 256-ship control');
}finally{
 fs.writeFileSync(path.join(out,'parity.json'),JSON.stringify(report,null,2)+'\n');
 await browser.close();await Promise.all(servers.map(server=>new Promise(resolve=>server.close(resolve))));
}
