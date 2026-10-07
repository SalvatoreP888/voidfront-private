// VF-057 presentation uses real component hits/cuts/refits. Software Chromium;
// WebGPU, when available, is a rendering-path check, not hardware performance.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,readBackendStatus,resolveBaseUrl,createReporter} from './harness.mjs';
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter();
const evidence={label:'VF-057 actual component damage presentation; software Chromium; no hardware performance claim',url:new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href,args,checks:[],screens:[],errors};
const check=(name,pass,detail)=>{reporter.check(name,pass,JSON.stringify(detail));evidence.checks.push({name,pass,detail});};
const screenshot=async name=>{const file=path.join(os.tmpdir(),'vf057-damage-'+name+'.png');await page.screenshot({path:file});evidence.screens.push(file);};
let completed=false,fatalError=null;
try{
 await page.setViewport({width:1280,height:800});await gotoApp(page,evidence.url);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));
 check('Fresh V3 battles enable the saved component damage presentation',await page.evaluate(()=>vf().__test.damageMode()&&vf().__v3.configuration().rules.damage===VFDamagePresentation.VERSION));
 evidence.scene=await page.evaluate(async()=>{
  const t=vf().__test,v=vf().__v3;
  await v.start({...v.configuration(),seed:57057,defender:'aegis',attacker:'machine',rules:v.defaultRules(),production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);
  const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.chips.length=st.pending.length=0;st.options.production=st.options.reinforce=st.options.director=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  const capital=t.spawn(0,'battleship',71000,42000,false),fighter=t.spawn(0,'fighter',71180,42065,false),foe=t.spawn(1,'battleship',71560,42000,false);
  if(!capital||!fighter||!foe)throw Error('Damage scene could not deploy complete fixture');
  for(const s of [capital,fighter,foe]){s.order={kind:'hold',x:s.x,y:s.y};s.homeStart=null;s.departAt=0;s.angle=s.turret=s.team?Math.PI:0;s.systemId=1;}
  const hit=(s,k,scale=80)=>{
   const p=s.model.blueprint.parts[k],size=VFComponents.size(p),volume=s.vox||s.model;let x=p.x,y=p.y,best=-1;
   // Spread physical impacts across remaining cells of the selected component.
   // Repeated hits into an already empty first cell do not prove engine damage.
   for(let yy=p.y;yy<p.y+size.h;yy++)for(let xx=p.x;xx<p.x+size.w;xx++)for(let z=0;z<volume.nz;z++){
    const i=xx+yy*volume.nx+z*volume.plane;if(volume.mat[i]&&volume.hp[i]>best){best=volume.hp[i];x=xx;y=yy;}
   }
   const q=t.hullWorld(s,x+.5,y+.5),energy=Math.max(.001,s.d.hp/s.model.totalHP)*scale;
   t.damageHull(s,q.x,q.y,energy,1,0,'internal',1-s.team,{bypassShield:true,defer:true});t.flushDamage();t.refreshComponentShip(s,true);
  };
  const healthyDrive={thrust:capital.componentState.output.thrust,engine:capital.systems.engine,power:capital.componentState.output.power};
  for(const s of [capital,fighter]){
   const drives=s.model.blueprint.parts.map((p,k)=>p.kind==='thruster'?k:-1).filter(k=>k>=0);
   for(const drive of drives)for(let i=0;i<60&&s.alive&&s.componentState.health[drive]>.58;i++)hit(s,drive,55);
   const bridge=s.model.blueprint.parts.findIndex(p=>p.kind==='bridge');for(let i=0;i<60&&s.alive&&s.componentState.health[bridge]>.7;i++)hit(s,bridge,55);
  }
  const armor=capital.model.blueprint.parts.findIndex(p=>p.kind==='armor'&&p.x>capital.model.nx*.7);
  const p=capital.model.blueprint.parts[armor],q=t.hullWorld(capital,p.x+.5,p.y+.5);t.damageHull(capital,q.x,q.y,.01,1,0,'cut',1,{bypassShield:true,defer:true});t.flushDamage();t.refreshComponentShip(capital,true);
  for(let k=0;k<capital.model.blueprint.parts.length;k++)if(capital.model.blueprint.parts[k].kind==='reactor')for(let i=0;i<60&&capital.alive&&capital.componentState.output.power>.82;i++)hit(capital,k,45);
  t.refreshSpatialIndex();t.select(capital.id);v.visitCamera({x:71280,y:42000,z:95});for(let i=0;i<10;i++)t.render();
  window.__damageScene={capital,fighter,foe};
  const describe=s=>{const info=VFDamagePresentation.inspect(s,VFComponents);return{id:s.id,alive:s.alive,r:s.r,health:s.componentState.health,status:t.damagePresentationStatus(s),anchors:{scars:info.scars,edges:info.edges,systems:info.systems,vents:info.vents},engine:s.systems.engine,voxelRevision:s.vox?.version};};
  return{capital:describe(capital),fighter:describe(fighter),foe:describe(foe),healthyDrive,ships:[capital,fighter,foe].length};
 });
 check('A wounded capital stays alive with real breaches, damaged drives and surviving systems',evidence.scene.capital.alive&&evidence.scene.capital.anchors.edges.length>0&&evidence.scene.capital.anchors.vents.length>0&&evidence.scene.capital.anchors.systems.length>0&&evidence.scene.capital.engine<1,evidence.scene.capital);
 check('Actual damaged drive and power output fall substantially from their healthy ratings',evidence.scene.healthyDrive.engine===1&&evidence.scene.healthyDrive.power===1&&evidence.scene.capital.engine<.6&&evidence.scene.capital.status.thrust<.65&&evidence.scene.capital.status.power>0&&evidence.scene.capital.status.power<.9,evidence.scene.capital.status);
 check('Fighter and capital cues come from surviving damaged components',evidence.scene.fighter.alive&&evidence.scene.fighter.anchors.vents.length>0&&evidence.scene.fighter.status.thrust<1&&evidence.scene.foe.anchors.scars.length===0,evidence.scene.fighter);
 evidence.readOnly=await page.evaluate(async()=>{
  const t=vf().__test,v=vf().__v3,hash=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x))))).map(n=>n.toString(16).padStart(2,'0')).join('');
  const before=await hash(await v.capture()),rng=t.rngState();for(let i=0;i<100;i++)t.render();return{before,after:await hash(await v.capture()),rng,rngAfter:t.rngState()};
 });
 check('Rendering damage cues preserves complete portable simulation state and RNG',evidence.readOnly.before===evidence.readOnly.after&&evidence.readOnly.rng===evidence.readOnly.rngAfter,evidence.readOnly);
 evidence.canvas=await page.evaluate(async()=>{
  const t=vf().__test,hash=async()=>{const c=document.getElementById('space');return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',c.getContext('2d').getImageData(0,0,c.width,c.height).data))).map(n=>n.toString(16).padStart(2,'0')).join('');};
  const rows=[];for(const instancing of [false,true]){
   vf().__render.setInstancing(instancing);t.setDamagePresentation(false);t.render();const off=await hash();t.setDamagePresentation(true);t.render();const on=await hash();rows.push({instancing,off,on});
  }vf().__render.setInstancing(false);return rows;
 });
 check('Canvas reference and instanced fleets both display the damage layer',evidence.canvas.every(row=>row.off!==row.on),evidence.canvas);
 check('Canvas instancing preserves the same real component damage pixels',evidence.canvas[0].on===evidence.canvas[1].on,evidence.canvas);
 await screenshot('desktop');
 // The existing interior/cutaway retains its real room/component indicators.
 await page.click('#filmInterior');await page.waitForFunction(()=>!document.getElementById('interiorDialog').hidden);
 check('The selected wounded ship retains its accessible interior and room health view',await page.evaluate(()=>!document.getElementById('interiorDialog').hidden&&document.querySelectorAll('#roomStatusRows .room-row').length>0));
 await page.click('#interiorCutaway');await screenshot('interior');await page.click('#interiorClose');
 await page.setViewport({width:390,height:844});await page.evaluate(()=>{vf().__v3.visitCamera({x:71120,y:42000,z:60});vf().__test.render();});await screenshot('mobile');
 check('Mobile damage scene retains the battlefield and finite physical ships',await page.evaluate(()=>{const c=document.getElementById('space');return c.width>0&&c.height>0&&vf().__test.invariants().finite;}));await page.setViewport({width:1280,height:800});
 const gpu=await selectRenderBackend(page,'webgpu');evidence.webgpu=gpu;
 if(gpu.graphics?.active==='webgpu'){
  const images=[];for(const instancing of [false,true]){
   await page.evaluate(on=>{vf().__render.setInstancing(on);vf().__test.setDamagePresentation(false);vf().__test.render();},instancing);const off=crypto.createHash('sha256').update(await (await page.$('#webgpuSpace')).screenshot()).digest('hex');
   await page.evaluate(()=>{vf().__test.setDamagePresentation(true);vf().__test.render();});const on=crypto.createHash('sha256').update(await (await page.$('#webgpuSpace')).screenshot()).digest('hex');images.push({instancing,off,on});
  }evidence.gpuPixels=images;check('Actual software WebGPU reference and instanced paths both show the damage layer',images.every(row=>row.off!==row.on),images);await screenshot('software-webgpu');
 }else reporter.skip('WebGPU damage rendering path',gpu.graphics?.reason||'actual renderer stayed Canvas');
 await selectRenderBackend(page,'canvas');await page.evaluate(()=>{vf().__render.setInstancing(false);vf().__test.setDamagePresentation(true);});
 evidence.continuation=await page.evaluate(async()=>{
  const t=vf().__test,v=vf().__v3,{capital,foe}=window.__damageScene;
  capital.order={kind:'move',x:capital.x+1600,y:capital.y};capital.target=foe;capital.reload=0;capital.scan=0;
  let first=null;const differences=[];
  // Exercise a portable archive, as file save/load does. Runtime capture extras
  // include the live chronicle; loading the same in-memory object twice would
  // alias that ledger and accumulate damage in the second control fixture.
  const archive=JSON.parse(JSON.stringify(await v.capture())),hash=async doc=>{
   // The only deliberately different fields are presentation-rule markers.
   delete doc.globals.extras.v2.damage;delete doc.globals.extras.player.rules.damage;
   const norm=x=>Array.isArray(x)?x.map(norm):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>k!=='_staticMark').map(k=>[k,norm(x[k])])):x;
   const normalized=norm(doc);if(!first)first=normalized;else{
    const compare=(a,b,p)=>{if(a===b||differences.length>=20)return;if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))compare(a[k],b[k],p+'.'+k);}else differences.push({path:p,a,b});};compare(first,normalized,'save');
   }
   return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(normalized))))).map(n=>n.toString(16).padStart(2,'0')).join('');
  },rows=[];
  for(const cues of [true,false]){
   await v.load(JSON.parse(JSON.stringify(archive)));t.pause(true);t.setDamagePresentation(cues);const live=t.state().ships.find(s=>s.id===capital.id),x=live.x,y=live.y;
   for(let i=0;i<240;i++){t.step(1);if(i%4===0)t.render();}
   rows.push({cues,hash:await hash(await v.capture()),alive:live.alive,moved:Math.hypot(live.x-x,live.y-y),rounds:t.state().rounds.length,impacts:t.state().destruction.impacts});
  }
  await v.load(JSON.parse(JSON.stringify(archive)));t.pause(true);t.setDamagePresentation(true);window.__damageScene={capital:t.state().ships.find(s=>s.id===capital.id),fighter:t.state().ships.find(s=>s.id===window.__damageScene.fighter.id),foe:t.state().ships.find(s=>s.id===foe.id)};
  return{rows,differences};
 });
 check('A wounded capital keeps moving and fighting with identical physics when cues are disabled',evidence.continuation.rows[0].hash===evidence.continuation.rows[1].hash&&evidence.continuation.rows.every(r=>r.alive&&r.moved>0&&(r.rounds>0||r.impacts>0)),evidence.continuation);
 evidence.power=await page.evaluate(()=>{
  const t=vf().__test,s=window.__damageScene.capital;
  for(let k=0;k<s.model.blueprint.parts.length;k++)if(s.model.blueprint.parts[k].kind==='reactor'){
   const p=s.model.blueprint.parts[k],q=t.hullWorld(s,p.x+.5,p.y+.5);
   for(let i=0;i<30&&s.alive&&s.componentState.output.power>.7;i++){t.damageHull(s,q.x,q.y,Math.max(.001,s.d.hp/s.model.totalHP)*70,1,0,'internal',1,{bypassShield:true,defer:true});t.flushDamage();t.refreshComponentShip(s,true);}
  }
  const status=t.damagePresentationStatus(s),available=s.componentState.output.bridge>0?s.componentState.output.power:0;
  return{alive:s.alive,status,available,energy:s.componentState.energy,initial:s.componentState.initial.power};
 });
 check('Emergency power describes reduced actual available power without adding energy',evidence.power.alive&&evidence.power.available>0&&evidence.power.available<1&&evidence.power.status.power===evidence.power.available&&evidence.power.status.label==='EMERGENCY POWER',evidence.power);
 evidence.refit=await page.evaluate(()=>{const t=vf().__test,s=window.__damageScene.capital;t.repairHull(s);const info=VFDamagePresentation.inspect(s,VFComponents);return{active:info.active,status:t.damagePresentationStatus(s),engine:s.systems.engine,vox:s.vox};});
 check('A real refit clears breaches, vents and emergency power rather than leaving stale effects',!evidence.refit.active&&evidence.refit.status.damagedParts===0&&evidence.refit.status.label===''&&evidence.refit.engine===1&&evidence.refit.vox===null,evidence.refit);
 check('No page or console errors',errors.length===0,errors);evidence.backends=await readBackendStatus(page);reporter.summary('component damage presentation');completed=true;
}catch(error){fatalError=String(error);throw error;
}finally{
 evidence.browser=await browser.version();evidence.modules=Object.fromEntries(['03-main.js','16-damage-presentation.js'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(new URL('../modular/js/'+name,import.meta.url))).digest('hex')]));evidence.result={completed,fatalError,fails:reporter.fails,skips:reporter.skips};
 if(process.env.VF_DAMAGE_REPORT)fs.writeFileSync(process.env.VF_DAMAGE_REPORT,JSON.stringify(evidence,null,2)+'\n');await browser.close();
}reporter.applyExit();
