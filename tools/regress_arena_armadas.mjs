// VF068: real opening fleets, manual warp arrivals, old arenas and ordered saves.
import fs from 'node:fs';
import crypto from 'node:crypto';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter,evidencePath} from './harness.mjs';
const codec=createRequire(import.meta.url)('../modular/js/05-save-codec.js'),worker=vm.runInNewContext(codec.workerSource());
const normalize=v=>Array.isArray(v)?v.map(normalize):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>k!=='_staticMark').map(k=>[k,normalize(v[k])])):v;
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(normalize(v))).digest('hex');
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),evidence={checks:[],errors};
const name=process.env.VF_EVIDENCE_NAME||'vf068-armadas.json',url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
const check=(name,pass,detail)=>{reporter.check(name,pass,JSON.stringify(detail));evidence.checks.push({name,pass,detail});};
const ready=async()=>{await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));};
try{
 await page.setViewport({width:1440,height:1000});await gotoApp(page,url);await ready();
 const opening=await page.evaluate(async()=>{
  const v=vf().__v3,t=vf().__test;await v.start({...v.configuration(),map:'open-space',scene:undefined,defender:'aegis',attacker:'dominion',seed:79321});t.pause(true);t.render();
  const st=t.state(),b=v.status().arena.bounds,live=st.ships.filter(s=>s.alive),counts=[0,1].map(team=>Object.fromEntries(VFComponents.classes.map(type=>[type,live.filter(s=>s.team===team&&s.type===type).length])));
  const overlap=live.some((s,i)=>live.slice(i+1).some(q=>Math.hypot(s.x-q.x,s.y-q.y)<s.r+q.r));
  return{arena:v.status().arena,counts,actors:live.length,overlap,ends:[0,1].map(team=>live.filter(s=>s.team===team).every(s=>team?s.x>b.x+b.w*.62:s.x<b.x+b.w*.38)),within:live.every(s=>s.x-s.r>=b.x&&s.x+s.r<=b.x+b.w&&s.y-s.r>=b.y&&s.y+s.r<=b.y+b.h),arriving:live.every(s=>s.warp>0&&s.arrivalFx&&s.componentState.shots===0),separation:Math.min(...live.filter(s=>s.team===1).map(s=>s.x-s.r))-Math.max(...live.filter(s=>s.team===0).map(s=>s.x+s.r)),physical:live.every(s=>s.componentState&&s.model.componentVersion===1&&s.bodyMass>0),tiny:Math.max(...live.filter(s=>s.type==='fighter').map(s=>s.r))<Math.min(...live.filter(s=>s.type==='frigate').map(s=>s.r))/8};
 });evidence.opening=opening;
 check('New battle uses the explicit arena-v3 contract',opening.arena.version===3);
 check('Both sides field full strike wings and repeated capital classes',opening.counts.every(c=>c.fighter===96&&c.bomber===24&&c.frigate===12&&c.destroyer===10&&c.cruiser===8&&c.battleship===6&&c.carrier===4&&c.flagship===2),opening.counts);
 check('Both armadas start on opposite ends, clear of each other and bounds',opening.ends.every(Boolean)&&opening.within&&!opening.overlap,opening);
 check('Every opening actor is a real physical component ship; fighters stay tiny',opening.physical&&opening.tiny);
 check('Both full armadas begin warping in across a 6400-unit approach corridor',opening.arriving&&opening.separation>=6400,opening);
 await page.evaluate(()=>{vf().__test.step(30);vf().__test.render();});
 await page.screenshot({path:evidencePath(name.replace(/\.json$/,'-opening.png'))});
 const reinforcement=await page.evaluate(async()=>{
  const g=vf(),v=g.__v3,t=g.__test,st=t.state(),b=v.status().arena.bounds,old=new Set(st.ships.map(s=>s.id)),rng=t.rngState();t.deployAt(0,'battleship',1,b.x-500,b.y+500);const outside=st.ships.length===old.size&&t.rngState()===rng;
  t.deployAt(0,'battleship',2,b.x+550,b.y+800);t.deployAt(1,'fighter',1,b.x+b.w-550,b.y+800);
  const arrivals=st.ships.filter(s=>!old.has(s.id)),before=arrivals.map(s=>({id:s.id,x:s.x,y:s.y,shots:s.componentState.shots}));
  t.step(30);t.render();const waiting=arrivals.every(s=>s.warp>0&&s.arrivalFx&&s.componentState.shots===0&&Math.hypot(s.vx,s.vy)===0),saved=await v.capture();
  return{outside,before,waiting,ids:arrivals.map(s=>s.id),counts:{battleship:arrivals.filter(s=>s.type==='battleship').length,fighter:arrivals.filter(s=>s.type==='fighter').length},within:arrivals.every(s=>s.x-s.r>=b.x&&s.x+s.r<=b.x+b.w&&s.y-s.r>=b.y&&s.y+s.r<=b.y+b.h),reserves:arrivals.every(s=>s.catastrophe.magazines.some(m=>m.reserve>0)&&s.componentState.energy>=0),saved};
 });
 check('Outside-arena placement creates no ship and consumes no RNG',reinforcement.outside);
 check('Manual placement adds two capital ships and a real twelve-fighter wing',reinforcement.counts.battleship===2&&reinforcement.counts.fighter===12,reinforcement.counts);
 check('Arrivals reserve clear physical poses and carry real component ammunition',reinforcement.within&&reinforcement.reserves);
 check('Warp stabilization persists through fixed ticks and gates propulsion/fire',reinforcement.waiting);
 await page.screenshot({path:evidencePath(name.replace(/\.json$/,'-arrival.png'))});
 const saved=reinforcement.saved,encoded=codec.encode(saved);
 check('Mid-arrival capture decodes identically on host and import worker',hash(codec.decode(encoded))===hash(saved)&&hash(worker.decode(encoded))===hash(saved));
 await page.evaluate(()=>vf().__test.step(150));const control=await page.evaluate(()=>vf().__v3.capture());
 await page.evaluate(d=>vf().__v3.load(d),saved);await page.evaluate(()=>vf().__test.step(150));const replay=await page.evaluate(()=>vf().__v3.capture());
 check('Mid-warp restore reproduces complete ordered state and RNG for 150 ticks',hash(control)===hash(replay),{control:hash(control),replay:hash(replay)});
 check('Every arrival completes and becomes available to ordinary physical AI',await page.evaluate(ids=>ids.every(id=>{const s=vf().__test.state().ships.find(s=>s.id===id);return s?.alive&&s.warp===0&&!s.transit&&s.target?.alive;}),reinforcement.ids));
 for(const [label,mutate] of [['missing arrival',s=>delete s.arrivalFx],['unbounded warp',s=>s.warp=20],['impossible phase',s=>s.arrivalFx.at+=10],['negative duration',s=>s.arrivalFx.duration=-1]]){
  const bad=structuredClone(saved);mutate(bad.ships.find(s=>s.warp>0));let host=false,importer=false;try{codec.decode(codec.encode(bad));}catch{host=true;}try{worker.decode(codec.encode(bad));}catch{importer=true;}
  const before=await page.evaluate(()=>vf().__v3.capture()),rejected=await page.evaluate(async d=>{try{await vf().__v3.load(d);return false;}catch{return true;}},bad);
  check(label+': malformed warp rejects atomically on host and worker',host&&importer&&rejected&&hash(before)===hash(await page.evaluate(()=>vf().__v3.capture())));
 }
 // Exercise the visible placement flow, including team/class/quantity choices.
 await page.evaluate(()=>vf().__living.tab('command'));check('Command panel exposes enabled manual reinforcements',await page.$eval('#deploy',n=>!n.disabled));
 await page.select('#shiptype','frigate');await page.$eval('#quantity',n=>n.value='1');await page.click('[data-team="1"]');await page.locator('#deploy').click();
 const pointer=await page.evaluate(()=>{const st=vf().__test.state(),b=vf().__v3.status().arena.bounds,r=document.getElementById('space').getBoundingClientRect(),scale=Math.min(r.width/144000,r.height/84000)*st.camera.z,x=b.x+b.w*.7,y=b.y+b.h*.82;return{x:r.left+r.width/2+(x-st.camera.x)*scale,y:r.top+r.height/2+(y-st.camera.y)*scale,ids:st.ships.map(s=>s.id)};});
 await page.mouse.click(pointer.x,pointer.y);
 check('Visible reinforcement button and canvas click produce a selected-side warp arrival',await page.evaluate(ids=>vf().__test.state().ships.some(s=>!ids.includes(s.id)&&s.team===1&&s.type==='frigate'&&s.warp>0),pointer.ids));
 // The real powered hangar keeps its queued group identities and launch clock.
 const originalBattle=await page.evaluate(()=>vf().__v3.capture());
 const carriers=await page.evaluate(async()=>{
  const g=vf(),v=g.__v3,t=g.__test;await v.start({...v.configuration(),map:'open-space',defender:'aegis',attacker:'frontier',production:true,scene:{version:1,formation:'line',distance:6000,teams:[[{blueprint:g.__shipyard.preset('aegis','carrier'),count:1}],[{blueprint:g.__shipyard.preset('frontier','carrier'),count:1}]]}});t.pause(true);
  const parents=t.state().ships.slice();for(const s of parents){s.order={kind:'hold',x:s.x,y:s.y};s.launch=0;s.reload=9999;for(const m of s.componentState.mounts)if(m)m.cooldown=9999;for(const m of [...(s.arsenal?.mounts||[]),...(s.extraArsenal?.mounts||[])]){m.scan=9999;m.target=null;m.cooldown=9999;}}
  t.step(1);return{ids:parents.map(s=>s.id),saved:await v.capture(),queued:parents.map(s=>s.hangar.length),production:t.state().options.production};
 });
 check('New arenas retain powered carrier production and real queued strike wings',carriers.production&&carriers.queued.every(n=>n>0),carriers.queued);
 const queued=codec.encode(carriers.saved);check('Queued hangar groups validate on host and worker',hash(codec.decode(queued))===hash(carriers.saved)&&hash(worker.decode(queued))===hash(carriers.saved));
 await page.evaluate(()=>vf().__test.step(120));const carrierControl=await page.evaluate(()=>vf().__v3.capture());await page.evaluate(d=>vf().__v3.load(d),carriers.saved);await page.evaluate(()=>vf().__test.step(120));check('Queued carrier launch resumes exactly through 120 physical ticks',hash(carrierControl)===hash(await page.evaluate(()=>vf().__v3.capture())));
 const waves=await page.evaluate(ids=>{
  const t=vf().__test,parents=ids.map(id=>t.state().ships.find(s=>s.id===id)),initial=parents.map(s=>t.state().ships.filter(f=>f.escortId===s.id).length);t.step(Math.ceil(t.state().options.interval*2.5*60));
  return{initial,after:parents.map(s=>t.state().ships.filter(f=>f.escortId===s.id).length),correct:parents.every(s=>t.state().ships.filter(f=>f.escortId===s.id).every(f=>f.type==='fighter'&&f.factionKey===s.factionKey&&f.model.componentVersion===1)),finite:t.invariants().finite};
 },carriers.ids);
 check('Surviving carriers naturally send a second fighter wave on both sides',waves.after.every((n,i)=>n>waves.initial[i]),waves);
 check('Carrier-launched craft use their parent faction and real tiny fighter assemblies',waves.correct&&waves.finite,waves);
 const hangarLoss=await page.evaluate(ids=>{
  const g=vf(),t=g.__test,C=VFComponents,s=t.state().ships.find(s=>s.id===ids[0]),before=new Set(t.state().ships.map(s=>s.id));
  for(const p of s.model.blueprint.parts.filter(p=>p.kind==='hangar')){const size=C.size(p),cs=s.model.cs,ca=Math.cos(s.angle),sa=Math.sin(s.angle);for(let y=p.y;y<p.y+size.h;y++)for(let x=p.x;x<p.x+size.w;x++){const lx=(x+.5-s.model.nx/2)*cs,ly=(y+.5-s.model.ny/2)*cs;t.damageHull(s,s.x+lx*ca-ly*sa,s.y+lx*sa+ly*ca,cs*.7,1,0,'cut',1-s.team,{bypassShield:true,defer:true});}}
  t.flushDamage();t.refreshComponentShip(s,true);s.launch=0;t.step(240);return{alive:s.alive,power:s.componentState.output.power,hangar:s.componentState.output.hangar,newChildren:t.state().ships.filter(f=>!before.has(f.id)&&f.escortId===s.id).length,finite:t.invariants().finite};
 },carriers.ids);
 check('Destroying actual hangar material stops further fighter launches',hangarLoss.alive&&hangarLoss.power>0&&hangarLoss.hangar===0&&hangarLoss.newChildren===0&&hangarLoss.finite,hangarLoss);
 await page.evaluate(d=>vf().__v3.load(d),originalBattle);
 // Observe the real stock armadas closing and firing, without changing speed,
 // weapons, target geometry or hull resources to manufacture a spectacle.
 const activity=[];for(let i=0;i<40;i++){
  const row=await page.evaluate(()=>{const t=vf().__test;t.step(600);const st=t.state();return{sim:st.sim,finite:t.invariants().finite,actors:st.ships.filter(s=>s.alive).length,roles:[0,1].map(team=>({fighters:st.ships.filter(s=>s.team===team&&s.type==='fighter').reduce((n,s)=>n+(s.componentState?.shots||0),0),capitals:st.ships.filter(s=>s.team===team&&s.r>=20).reduce((n,s)=>n+(s.componentState?.shots||0)+((s.arsenal?.mounts||[]).some(m=>m.lastFired>=0||m.state==='firing')?1:0)+((s.extraArsenal?.mounts||[]).some(m=>m.lastFired>=0||m.state==='firing')?1:0),0)})),rounds:st.rounds.length,damaged:st.ships.filter(s=>s.vox).length};});activity.push(row);if(row.roles.every(r=>r.fighters>0&&r.capitals>0))break;
 }evidence.activity=activity;const last=activity.at(-1);
 check('Both fighter wings and both capital lines fire actual paid weapons',last.roles.every(r=>r.fighters>0&&r.capitals>0),activity);
 check('Armada contact stays finite and damages real hull material',activity.every(r=>r.finite)&&last.damaged>0,last);
 await page.evaluate(()=>{vf().__test.render();vf().__living.tab('watch');});await page.screenshot({path:evidencePath(name.replace(/\.json$/,'-engagement.png'))});
 if(process.env.VF_ARMADA_REFERENCE_URL){
  await gotoApp(page,process.env.VF_ARMADA_REFERENCE_URL);await ready();const legacy=await page.evaluate(async()=>{const v=vf().__v3,t=vf().__test;await v.start({...v.configuration(),map:'open-space',scene:undefined,defender:'aegis',attacker:'dominion',seed:79321});t.pause(true);t.step(30);const saved=await v.capture();t.step(120);return{saved,control:await v.capture()};});
  await gotoApp(page,url);await ready();await page.evaluate(d=>vf().__v3.load(d),legacy.saved);await page.evaluate(()=>vf().__test.step(120));
  const archivedFuture=await page.evaluate(()=>vf().__v3.capture()),frozenOk=hash(legacy.control)===hash(archivedFuture);
  if(!frozenOk){
   const differences=[];const compare=(a,b,p)=>{
    if(differences.length>=40)return;
    if(a===b)return;
    if(a===null||b===null||typeof a!==typeof b||typeof a!=='object'){differences.push({path:p,original:a,loaded:b});return;}
    for(const key of new Set([...Object.keys(a),...Object.keys(b)])){if(key==='_staticMark')continue;compare(a[key],b[key],p+'/'+key);if(differences.length>=40)break;}
   };
   compare(normalize(legacy.control),normalize(archivedFuture),'');
   const diagnostics={originalDigest:hash(legacy.control),loadedDigest:hash(archivedFuture),differences};
   evidence.archivedFutureDifference=diagnostics;
   fs.writeFileSync(evidencePath(name.replace(/\.json$/,'-archived-diff.json')),JSON.stringify(diagnostics,null,2)+'\n');
  }
  check('Frozen arena-v2 archive retains its complete ordered 120-tick future',frozenOk,evidence.archivedFutureDifference||null);
  check('Loaded historical arena keeps its old version and blocked reinforcements',await page.evaluate(()=>{const g=vf().__v3,t=vf().__test,n=t.state().ships.length;t.deployAt(0,'frigate',1,71000,42000);return g.status().arena.version===2&&t.state().ships.length===n&&document.getElementById('deploy').disabled;}));
 }else reporter.skip('Actual arena-v2 reference','Set VF_ARMADA_REFERENCE_URL');
 const completed=await page.evaluate(async()=>{const v=vf().__v3,t=vf().__test,bp=vf().__shipyard.preset('aegis','frigate');await v.start({...v.configuration(),map:'open-space',defender:'aegis',attacker:'aegis',scene:{version:1,formation:'line',distance:1000,teams:[[{blueprint:bp,count:1}],[{blueprint:bp,count:1}]]}});t.pause(true);for(const s of t.state().ships)if(s.team===1)s.alive=false;t.__save.syncRoster(t.state().ships);t.step(1);const before=await v.capture();t.deployAt(1,'fighter',1,71000,42000);return{before,after:await v.capture(),disabled:document.getElementById('deploy').disabled};});
 check('Completed arena remains immutable and disables reinforcement placement',completed.before.globals.extras.arena.winner===0&&completed.disabled&&hash(completed.before)===hash(completed.after));
 check('No browser or console errors',errors.length===0,errors);reporter.summary('VF068 armadas and warp reinforcements');
}finally{fs.writeFileSync(evidencePath(name),JSON.stringify(evidence,null,2)+'\n');await browser.close();}reporter.applyExit();
