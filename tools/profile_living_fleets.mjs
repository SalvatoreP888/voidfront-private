// Real, interleaved armed fleets. Every shot is paid for by the game.
// Software harness results never qualify hardware frame-rate targets.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl,selectComputeBackend,selectRenderBackend,readBackendStatus} from './harness.mjs';
const sizes=(process.env.VF_LIVING_SIZES||'1024,2048').split(',').map(Number),ticks=Number(process.env.VF_LIVING_TICKS||300),out=path.resolve(process.env.VF_EVIDENCE_DIR||'_scratch/living/scale');fs.mkdirSync(out,{recursive:true});
const {browser}=await launchBrowser(),report={label:'CPU/Canvas software; actual firing and physical contacts',cases:[]};
try{
 for(const size of sizes){
  assert.ok([1024,2048].includes(size));const {page,errors}=await openAppPage(browser);await page.setViewport({width:1440,height:900,deviceScaleFactor:1});if(process.env.VF_LIVING_FROZEN==='1')await page.evaluateOnNewDocument(()=>{window.__vfNativeRAF=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;});await gotoApp(page,new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
  await page.evaluate(()=>document.getElementById('observatoryOpen').click());await page.evaluate(()=>document.querySelector('[data-scene="armada"]').click());await page.evaluate(()=>document.getElementById('observerLaunch').click());await page.waitForFunction(()=>!document.getElementById('observatoryDialog').open,{timeout:90000,polling:50});if(process.env.VF_LIVING_FROZEN==='1'){await page.bringToFront();await page.evaluate(()=>new Promise(resolve=>window.__vfNativeRAF(()=>window.__vfNativeRAF(resolve))));}
  const setup=await page.evaluate(async size=>{
   const g=vf();g.__studio.pause(true);g.__living.watch(false);
   if(size===2048){const config=g.__v3.configuration();config.scene.teams=config.scene.teams.map(rows=>rows.concat(rows.map(r=>({...r,id:r.id+'-second'}))));await g.__studio.scene(config);g.__studio.pause(true);g.__living.watch(false);}
   const st=g.__test.state(),bounds=g.__v3.status().arena.bounds,teams=[0,1].map(t=>st.ships.filter(s=>s.alive&&s.team===t)),padding=350,columns=Math.ceil(Math.sqrt(size*bounds.w/bounds.h)),rows=Math.ceil(size/columns),grid=[],indices=[0,0];
   for(let y=0;y<rows;y++)for(let x=0;x<columns&&grid.length<size;x++){let team=(x+y)%2;if(indices[team]>=teams[team].length)team=1-team;const s=teams[team][indices[team]++];s.x=s.px=bounds.x+padding+x*(bounds.w-padding*2)/Math.max(1,columns-1);s.y=s.py=bounds.y+padding+y*(bounds.h-padding*2)/Math.max(1,rows-1);s.vx=s.vy=s.driveOmega=s.impactSpin=0;s.warp=0;s.transit=null;s.homeStart=null;s.departAt=0;s.systemId=1;grid.push(s);}
   for(let i=0;i<grid.length;i++){const s=grid[i],x=i%columns,y=(i/columns)|0;let target=null,dd=Infinity;for(const j of [x?i-1:-1,x<columns-1?i+1:-1,y?i-columns:-1,i+columns<grid.length?i+columns:-1]){const t=grid[j];if(t&&t.team!==s.team){const d=Math.hypot(t.x-s.x,t.y-s.y);if(d<dd){dd=d;target=t;}}}target??=teams[1-s.team][0];s.target=target;s.order={kind:'attack',id:target.id};s.angle=s.turret=Math.atan2(target.y-s.y,target.x-s.x);s.aiVel=null;s.scan=0;s.aiNext=0;for(const m of [...(s.arsenal?.mounts||[]),...(s.extraArsenal?.mounts||[]),...(s.ancient?.mounts||[]),...(s.componentState?.mounts||[])])if(m){m.angle=s.angle;m.cooldown=0;} }
   g.__test.refreshSpatialIndex();g.__v3.visitCamera({x:bounds.x+bounds.w/2,y:bounds.y+bounds.h/2,z:Math.min(144000/bounds.w,84000/bounds.h)*.85});st.options.shakes=false;g.__test.render(1);return{count:st.ships.filter(s=>s.alive).length,bounds,columns,rows,seed:g.__v3.configuration().seed};
  },size);
  assert.equal(setup.count,size);console.log('PROFILE '+size+' real ships, '+ticks+' fixed ticks.');
  let profiler=null;if(process.env.VF_LIVING_PROFILE==='1'){await page.evaluate(()=>{vf().__test.step(120);vf().__test.perf(true);});profiler=await page.createCDPSession();await profiler.send('Profiler.enable');await profiler.send('Profiler.start');}
  const samples=await page.evaluate(async ticks=>{
   const g=vf(),t=g.__test,st=t.state(),timings=[],start=st.sim;let maxRounds=0,maxWrecks=0,maxContacts=0,shapeBuilds=0;const fired=new Set();
   for(let i=0;i<ticks;i++){const at=performance.now();t.step(1);timings.push(performance.now()-at);maxRounds=Math.max(maxRounds,st.rounds.length);maxWrecks=Math.max(maxWrecks,st.wrecks.length);const p=g.__physics.status();maxContacts=Math.max(maxContacts,p.contacts);shapeBuilds=p.shapeBuilds;for(const s of st.ships)if(s.lastShot>=start)fired.add(s.id);}
   const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v,save=JSON.stringify(canonical(await g.__v3.capture())),saveSHA256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(save)))].map(b=>b.toString(16).padStart(2,'0')).join('');
   timings.sort((a,b)=>a-b);const inv=t.invariants(),physics=g.__physics.status();return{ticks,simulatedSeconds:t.state().sim-start,saveSHA256,alive:st.ships.filter(s=>s.alive).length,paidRoundsPeak:maxRounds,wrecksPeak:maxWrecks,shipsThatFired:fired.size,contactStartsPeak:maxContacts,shapeBuilds,physics,finite:inv.finite,projectileDrift:inv.projectileDrift,rosterMismatches:t.rosterAudit().mismatches.length,stepPlusHudMs:{median:timings[Math.floor(timings.length*.5)],p95:timings[Math.floor(timings.length*.95)],max:timings.at(-1)}};
  },ticks);
  await page.evaluate(()=>vf().__test.render(1));await page.screenshot({path:path.join(out,'battle-'+size+'.png')});
  const renderSamples=process.env.VF_LIVING_FROZEN==='1'?await page.evaluate(()=>{const g=vf();g.__test.render(1);const values=[];for(let i=0;i<24;i++){const at=performance.now();g.__test.render(1);values.push(performance.now()-at);}values.sort((a,b)=>a-b);return{frames:values.length,median:values[12],p95:values[22],max:values.at(-1)};}):null;
  const backend=await readBackendStatus(page),stages=await page.evaluate(()=>vf().__test.perf()),entry={size,setup,...samples,renderMs:renderSamples,stages,backend,errors};if(profiler){const result=await profiler.send('Profiler.stop');fs.writeFileSync(path.join(out,'cpu-'+size+'.json'),JSON.stringify(result.profile));await profiler.detach();}report.cases.push(entry);fs.writeFileSync(path.join(out,'scale.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({size,...samples,renderMs:renderSamples,errors},null,2));
  assert.ok(samples.finite&&samples.projectileDrift<1e-9&&samples.rosterMismatches===0&&errors.length===0,'Finite full roster, physical projectiles and no errors');
  assert.ok(samples.paidRoundsPeak>=200&&samples.shipsThatFired>=size*.5,'Substantial paid ordnance and real engaged ships, not an idle fleet census');await page.close();
 }
}finally{await browser.close();}
