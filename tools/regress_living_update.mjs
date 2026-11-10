// Real battles, full-save continuation, read-only interiors and targeting.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl,readBackendStatus,selectComputeBackend,selectRenderBackend} from './harness.mjs';
const directory=path.resolve(process.env.VF_EVIDENCE_DIR||'_scratch/living/verified',process.env.VF_APP_PATH?'standalone':'modular');fs.mkdirSync(directory,{recursive:true});
fs.rmSync(path.join(directory,'failure.json'),{force:true});
const {browser}=await launchBrowser(),checks=[];let report={};
const check=(name,value)=>{assert.ok(value,name);checks.push(name);console.log('PASS '+name);};
try{
 const {page,errors}=await openAppPage(browser);await page.setViewport({width:1440,height:960});
 await gotoApp(page,new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 check('New battles use rigid physics and routed ship systems',await page.evaluate(()=>vf().__v3.rules().physics==='rigid-v2'&&vf().__v3.rules().systems==='routed-v1'&&vf().__physics.ready()));
 const stock=await page.evaluate(()=>{
  const C=VFComponents,g=vf(),failures=[];let count=0,preserved=true;
  for(const f of g.__v3.factions().filter(f=>!f.custom))for(const type of f.classes||[])if(C.classes.includes(type)){
   const bp=g.__shipyard.preset(f.key,type),v=C.compile(bp),graph=VFShipSystems.topology(v,v,C),reactor=bp.parts.findIndex(p=>p.kind==='reactor');
   bp.parts.forEach((p,i)=>{if(!['frame','corridor','armor','heavyArmor'].includes(p.kind)&&graph.partNet[i]!==graph.partNet[reactor])failures.push({faction:f.key,type,part:i});});
   const raw=C.preset(f.key,type,VF2Assets),before=JSON.stringify(raw),refit=VFShipSystems.serviceRefit(raw,C),a=C.compile(raw),b=C.compile(refit);preserved&&=JSON.stringify(raw)===before&&a.top.every((n,i)=>(n>=0)===(b.top[i]>=0));count++;
  }return{count,failures,preserved};
 });
 check('Every stock equipment room has a real service path',stock.count>=218&&stock.failures.length===0);
 check('Stock service refits preserve the hull mask and input blueprint',stock.preserved);report.stock=stock;
 const masks=await page.evaluate(()=>{
  const C=VFComponents,rows=[],surface=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  for(const faction of ['aegis','veyra','xenohive','machine']){
   const v=C.compile(vf().__shipyard.preset(faction,'cruiser')),i=v.top.findIndex((n,i)=>n>=0&&i%v.nx>v.nx*.4);v.top[i]=-1;for(let z=0;z<v.nz;z++)v.mat[i+z*v.plane]=v.hp[i+z*v.plane]=0;
   for(const [kind,pic,cell,pad]of [['rooms',VFRoomArt.bake(v,C,surface,v.blueprint.parts.map(()=>1)),24,10],['fleet',VFRoomArt.fleetHull(v,C,surface),1,2]]){
    const image=pic.canvas.getContext('2d').getImageData(0,0,pic.canvas.width,pic.canvas.height);let mismatches=0;
    for(let y=0;y<v.ny;y++)for(let x=0;x<v.nx;x++){const alpha=image.data[((pad+y*cell+Math.floor(cell/2))*image.width+pad+x*cell+Math.floor(cell/2))*4+3];if((alpha>0)!==(v.top[x+y*v.nx]>=0))mismatches++;}
    rows.push({faction,kind,mismatches});
   }
  }return rows;
 });
 check('Interior and distant artwork preserve real hull holes and occupied cells',masks.every(r=>r.mismatches===0));report.masks=masks;
 await page.click('#observatoryOpen');await page.click('[data-scene="contact"]');await page.click('#observerLaunch');await page.waitForFunction(()=>!document.getElementById('observatoryDialog').open);
 await page.evaluate(()=>{const g=vf();g.__studio.pause(true);g.__living.watch(false);g.__living.options.directorFraming='context';g.__test.step(240);const ship=g.__test.state().ships.find(s=>s.alive&&s.r>=20);g.__v3.visitCamera({x:ship.x,y:ship.y,z:450});g.__test.render(1);});
 const deployed=await page.evaluate(()=>({state:vf().__v3.status(),physics:vf().__physics.status(),invariants:vf().__test.invariants(),rooms:VFRoomArt.status()}));
 check('The real encounter advances every physical actor without invalid state',deployed.state.ships===48&&deployed.physics.bodies===48&&deployed.physics.steps>=240&&deployed.invariants.finite);
 check('Actual paid weapon fire is present',deployed.state.rounds>0);
 check('Close views exercise working rooms and bounded sampled crew',deployed.rooms.roomLights>0&&deployed.rooms.crewDrawn<=deployed.rooms.crewBudget);
 check('The crew preference hides sampled crew while keeping system lights',await page.evaluate(()=>{const g=vf(),before=g.__living.options.crew;g.__living.options.crew=false;g.__test.render(1);const status=VFRoomArt.status();g.__living.options.crew=before;g.__test.render(1);return status.crewDrawn===0&&status.roomLights>0;}));
 report.smallEncounter=deployed;await page.screenshot({path:path.join(directory,'working-interiors.png')});
 const recoil=await page.evaluate(async()=>{
  const g=vf(),t=g.__test,checkpoint=await g.__v3.capture();let result=null;
  // A clear launch lane isolates recoil while using real ships, stores,
  // native guns and the live rigid body; no projectile is injected.
  const enemy=t.state().ships.find(s=>s.alive&&s.team===1);
  const native=t.spawn(0,'cruiser',66000,41000,false);native.vx=9;native.vy=-4;native.driveOmega=.25;t.updateMassProperties(native);
  for(const s of t.state().ships){if(!s.alive||s.team!==0||!s.arsenal)continue;s.x=s.px=66000;s.y=s.py=41000;s.angle=0;enemy.x=enemy.px=66500;enemy.y=enemy.py=41000;t.refreshSpatialIndex();for(const m of s.arsenal.mounts){if(m.kind==='pd')continue;m.target=enemy;m.targetType='ship';
   const weapon=t.armamentFor(s,s.model.blueprint.parts[m.componentPart]);if(weapon.beam)continue;const pose=t.terranMountPose(s,m),speed=t.pacedShotSpeed(s.d.shot*weapon.speed*(s.type==='frigate'?1.2:1.08),weapon.kind);m.angle=t.aimVector(s,m.target,speed,pose.x,pose.y).angle;
   const start=t.state().rounds.length,before={vx:s.vx,vy:s.vy,w:s.driveOmega,mass:s.bodyMass,inertia:s.bodyInertia},c=Math.cos(s.angle),a=Math.sin(s.angle),cx=s.x+c*s.comX-a*s.comY,cy=s.y+a*s.comX+c*s.comY;
   if(!t.fireTerranBattery(s,m))continue;const rounds=t.state().rounds.slice(start);let jx=0,jy=0,torque=0;for(const p of rounds){const x=p.mass*(p.vx-p.launchVx),y=p.mass*(p.vy-p.launchVy);jx+=x;jy+=y;torque+=(p.x-cx)*y-(p.y-cy)*x;}
   const close=(actual,wanted)=>Math.abs(actual-wanted)<1e-4*Math.max(1,Math.abs(wanted));result={rounds:rounds.length,linear:close(before.mass*(s.vx-before.vx),-jx)&&close(before.mass*(s.vy-before.vy),-jy),angular:close(before.inertia*(s.driveOmega-before.w),-torque)};break;
  }if(result)break;}await g.__v3.load(checkpoint);g.__test.render(1);if(result)result.restoredLights=VFRoomArt.status().roomLights;return result;
 });
 report.recoil=recoil;console.log('Native recoil',JSON.stringify(recoil));check('A real paid native volley reacts with its launch-relative linear and angular momentum',recoil?.rounds>0&&recoil.linear&&recoil.angular);
 check('Restored service networks light their rooms immediately while paused',recoil.restoredLights>0);
 const readOnly=await page.evaluate(async()=>{
  const g=vf(),canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
  const before=JSON.stringify(canonical(await g.__v3.capture())),rng=g.__test.rngState();
  for(let i=0;i<3;i++){g.__test.render(.5);const s=g.__test.state().ships.find(s=>s.alive);g.__shipSystems.inspect(s.id);}
  const after=JSON.stringify(canonical(await g.__v3.capture()));return{same:before===after,rngSame:rng===g.__test.rngState(),bytes:before.length,schema:(await g.__v3.capture()).schema};
 });
 check('Interior rendering and inspection preserve the complete save and RNG',readOnly.same&&readOnly.rngSame);
 check('New physical worlds use forward-incompatible save schema 3',readOnly.schema===3);report.readOnly=readOnly;
 const continuation=await page.evaluate(async()=>{
  const g=vf(),canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
  const checkpoint=await g.__v3.capture();g.__test.step(120);const expected=canonical(await g.__v3.capture()),expectedRng=g.__test.rngState();
  await g.__v3.load(checkpoint);g.__studio.pause(true);g.__test.step(120);const actual=canonical(await g.__v3.capture()),diffs=[];
  function diff(a,b,p=''){if(JSON.stringify(a)===JSON.stringify(b))return;if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)])){if(diffs.length>12)break;diff(a[k],b[k],p+'.'+k);}}else diffs.push({path:p,a:typeof a==='string'&&a.length>200?a.slice(0,70)+'…':a,b:typeof b==='string'&&b.length>200?b.slice(0,70)+'…':b});}
  diff(expected,actual);return{same:JSON.stringify(expected)===JSON.stringify(actual),rngSame:expectedRng===g.__test.rngState(),diffs};
 });report.continuation=continuation;console.log('Continuation',JSON.stringify(continuation));
 check('The full battle continues identically after solver and system restoration',continuation.same&&continuation.rngSame);
 const atomic=await page.evaluate(async()=>{
  const g=vf(),save=await g.__v3.capture(),before=JSON.stringify(save),results=[];
  for(const [name,change]of [
   ['Unknown runtime',d=>{d.globals.extras.rigid.runtime='unknown';}],
   ['Schema downgrade',d=>{d.schema=2;}],
   ['Negative energy',d=>{d.ships[0].componentState.routes.energy[0]=-1;}],
   ['Duplicate collider mapping',d=>{const row=d.globals.extras.rigid.bodies[0];row.handles.push(row.handles[0]);}],
   ['Invalid component order',d=>{const t=d.ships.find(s=>s.team!==d.ships[0].team);d.ships[0].order={kind:'attack',id:t.id,partIndex:1000000};}]
  ]){const bad=JSON.parse(before);change(bad);let rejected=false;try{await g.__v3.load(bad);}catch{rejected=true;}results.push({name,rejected,unchanged:before===JSON.stringify(await g.__v3.capture())});}
  return results;
 });
 for(const result of atomic)check(result.name+' is rejected before changing the battle',result.rejected&&result.unchanged);report.invalidImports=atomic;
 const legacy=await page.evaluate(async()=>{
  const g=vf(),checkpoint=await g.__v3.capture(),config=g.__v3.configuration(),rules={...config.rules};delete rules.physics;delete rules.systems;delete rules.weaponFeel;delete rules.hullEndurance;rules.format=1;rules.effects='effects-v2';
  await g.__v3.start({...config,rules});g.__test.step(60);const archive=await g.__v3.capture();await g.__v3.load(checkpoint);await g.__v3.load(archive);g.__test.step(60);
  const result={schema:archive.schema,physics:g.__physics.enabled(),systems:g.__shipSystems.enabled(),finite:g.__test.invariants().finite};await g.__v3.load(checkpoint);return result;
 });
 check('A schema-2 archive switches a new physical session back to legacy rules',legacy.schema===2&&!legacy.physics&&!legacy.systems&&legacy.finite);report.legacy=legacy;
 const militia=await page.evaluate(async()=>{
  const g=vf(),checkpoint=await g.__v3.capture(),config=g.__v3.configuration(),rows=[];
  await g.__v3.start({...config,defender:'militia',attacker:'machine',scene:undefined});g.__studio.pause(true);
  for(let i=0;i<VFMilitiaFighters.SHIPS.length;i++){
   const s=g.__test.spawn(0,'fighter',66000+i*35,40000,false),bp=s.model.blueprint,graph=g.__shipSystems.graph(s),reactor=bp.parts.findIndex(p=>p.kind==='reactor'),blaster=bp.parts.findIndex(p=>p.kind==='fighterBlaster');
   rows.push({name:bp.name,blaster,powered:blaster>=0&&graph.partNet[blaster]===graph.partNet[reactor]&&g.__shipSystems.power(s,blaster)>0});
  }await g.__v3.load(checkpoint);return rows;
 });
 check('All 14 actual Militia fighter conversions retain powered gun service',militia.length===14&&new Set(militia.map(r=>r.name)).size===14&&militia.every(r=>r.powered));report.militia=militia;

 await page.evaluate(()=>{const g=vf(),ship=g.__test.state().ships.find(s=>s.alive&&s.team===0);g.__test.select(ship.id);g.__living.tab('watch');});
 await page.$eval('#livingInspect',el=>el.click());await page.waitForSelector('#livingSystemsDialog[open]');
 check('The system inspector is a named modal with focus inside',await page.evaluate(()=>{const d=document.getElementById('livingSystemsDialog');return !!document.getElementById(d.getAttribute('aria-labelledby'))&&d.contains(document.activeElement);}));
 const enemyId=await page.evaluate(()=>vf().__test.state().ships.find(s=>s.alive&&s.team===1).id);await page.select('#livingShipSelect',String(enemyId));
 check('Enemy module targeting is available for the selected opposing ships',await page.$eval('#livingTargetPart',el=>!el.disabled));
 const pick=await page.evaluate(()=>{
  const s=vf().__test.state().ships.find(s=>s.id===Number(document.getElementById('livingShipSelect').value)),bp=s.model.blueprint,index=bp.parts.map((p,i)=>({p,i})).filter(r=>r.p.kind==='thruster').sort((a,b)=>a.p.x-b.p.x)[0].i;
  document.querySelector('#livingPartList [data-part="'+index+'"]').click();const c=document.getElementById('livingBlueprint'),image=c.getContext('2d').getImageData(0,0,c.width,c.height);let x0=c.width,x1=0,y0=c.height,y1=0;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(x+y*c.width)*4;if(image.data[i]===243&&image.data[i+1]===210&&image.data[i+2]===148){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}}
  const r=c.getBoundingClientRect(),scale=Math.min(r.width/c.width,r.height/c.height),x=r.left+(r.width-c.width*scale)/2+(x0+x1)/2*scale,y=r.top+(r.height-c.height*scale)/2+(y0+y1)/2*scale;
  document.querySelector('#livingPartList button:not([data-part="'+index+'"])').click();return{index,x,y,found:x0<x1&&y0<y1};
 });
 assert.ok(pick.found,'The actual selected component outline is visible');await page.mouse.click(pick.x,pick.y);
 check('Clicking the visible component selects it despite canvas letterboxing',await page.$eval('#livingPartList [aria-pressed=true]',(el,index)=>Number(el.dataset.part)===index,pick.index));
 await page.screenshot({path:path.join(directory,'system-targeting.png')});
 await page.click('[data-priority="propulsion"]');await page.waitForFunction(()=>!document.getElementById('livingSystemsDialog').open);
 check('Subsystem orders survive export with their targeting intent',await page.evaluate(async target=>{const d=await vf().__v3.capture();return d.ships.some(s=>s.order?.id===target&&s.order.systemPriority==='propulsion');},enemyId));
 await page.setViewport({width:390,height:844});await page.$eval('#livingDockSystems',el=>el.click());await page.waitForSelector('#livingSystemsDialog[open]');
 check('The inspector fits the mobile viewport without horizontal scrolling',await page.$eval('#livingSystemsDialog',d=>d.getBoundingClientRect().left>=0&&d.getBoundingClientRect().right<=innerWidth&&d.scrollWidth<=d.clientWidth+1));
 await page.keyboard.press('Escape');check('Escape closes the inspector and preserves the prior pause state',await page.evaluate(()=>!document.getElementById('livingSystemsDialog').open&&vf().__studio.paused()));
 await page.setViewport({width:1440,height:960});
 await page.evaluate(()=>vf().__shipyardUI.open());await page.select('#yardLivingView','routes');
 check('The Shipyard exposes routes, rooms and mass/thrust overlays',await page.$eval('#yardLivingView',el=>['routes','rooms','mass'].every(value=>[...el.options].some(o=>o.value===value))));
 await page.select('#yardLivingView','rooms');await page.screenshot({path:path.join(directory,'shipyard-rooms.png')});await page.click('#yardClose');
 if(process.env.VF_LIVING_SKIP_SCALE!=='1'){
  await page.$eval('#observatoryOpen',el=>el.click());await page.click('[data-scene="armada"]');await page.click('#observerLaunch');await page.waitForFunction(()=>!document.getElementById('observatoryDialog').open,{timeout:90000});await page.evaluate(()=>{vf().__studio.pause(true);vf().__test.step(2);});
  const scale=await page.evaluate(()=>({status:vf().__v3.status(),physics:vf().__physics.status(),invariants:vf().__test.invariants()}));
  check('Grand armada deploys and simulates all 1,024 physical ships',scale.status.ships===1024&&scale.physics.bodies===1024&&scale.invariants.finite);report.armada=scale;
  await page.screenshot({path:path.join(directory,'grand-armada.png')});
 }
 check('No application page or console errors',errors.length===0);report={...report,checks,errors,backend:await readBackendStatus(page),passed:true};fs.writeFileSync(path.join(directory,'living-update.json'),JSON.stringify(report,null,2)+'\n');console.log('Living fleets: '+checks.length+' checks passed.');
}catch(error){fs.writeFileSync(path.join(directory,'failure.json'),JSON.stringify({...report,error:String(error)},null,2)+'\n');throw error;}finally{await browser.close();}
