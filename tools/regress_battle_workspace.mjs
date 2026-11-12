// Reproduce player-facing launch paths and distinguish live turret art from
// stationary hull caches. This suite uses real ships, supply and worker ticks.
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl} from './harness.mjs';

const baseline='cfe4f792fb3f8ddff49c522afdb1343c853cdcbf',out=process.env.VF_EVIDENCE_DIR||'_scratch/vf073/workspace';
fs.mkdirSync(out,{recursive:true});
const hash=b=>crypto.createHash('sha256').update(b).digest('hex'),base=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl());
const reference=execFileSync('git',['show',baseline+':modular/js/43-cinematic-art.js']).toString();
const report={baseline,distribution:process.env.VF_APP_PATH||'modular',checks:[],launches:[],turrets:[],sourceHashes:Object.fromEntries(['modular/js/03-main.js','modular/js/08-v2-ui.js','modular/js/43-cinematic-art.js','modular/js/54-frame-wire.js','modular/js/59-worker-execution.js'].map(f=>[f,hash(fs.readFileSync(f))])),referenceSHA256:hash(reference),complete:false};
const persist=()=>fs.writeFileSync(path.join(out,'workspace.json'),JSON.stringify(report,null,2)+'\n');
const check=name=>{report.checks.push(name);console.log('PASS '+name);persist();};
const {browser}=await launchBrowser([],{protocolTimeout:180000});let currentPage;
try{
 const {page,errors}=await openAppPage(browser);currentPage=page;await page.setViewport({width:1440,height:900});await gotoApp(page,base.href);await waitAppReady(page);
 await page.evaluate(async()=>{await vf().__execution.barrier();vf().__studio.pause(true);await vf().__execution.barrier();});
 async function launch({format,arena,mobile=false,preset=false}){
  await page.setViewport(mobile?{width:390,height:844}:{width:1440,height:900});
  await page.click('#v2Workspace');await page.click('#v2TabSetup');
  await page.select('#v2Defender','aegis');await page.select('#v2Attacker','veyra');
  await page.$eval('#v2Seed',e=>e.value='54054');await page.$eval('#v2OpenSpace',(e,value)=>{e.checked=value;e.dispatchEvent(new Event('change',{bubbles:true}));},arena);
  for(const id of ['v2Production','v2Wave0','v2Wave1'])await page.$eval('#'+id,e=>e.checked=false);
  if(preset){
   if(!await page.$eval('.v2-preset-details',e=>e.open))await page.click('.v2-preset-details > summary');
   await page.$eval('#v2PresetName',(e,name)=>e.value=name,'VF073 format '+format);await page.click('#v2SavePreset');
   await page.waitForFunction(()=>document.getElementById('v2WorkStatus').textContent.length>0,{timeout:10000});
   assert.equal(await page.$eval('#v2WorkStatus',e=>e.dataset.error),'false');assert.match(await page.$eval('#v2WorkStatus',e=>e.textContent),/saved/i);
   await page.click('#v2Swap');await page.click('#v2UsePreset');assert.equal(await page.$eval('#v2Defender',e=>e.value),'aegis');assert.equal(await page.$eval('#v2Attacker',e=>e.value),'veyra');
  }
  await page.screenshot({path:path.join(out,`setup-${format}-${mobile?'mobile':'desktop'}.png`)});
  await page.click(mobile?'#v2StartMobile':'#v2Start');
  await page.waitForFunction(()=>!document.getElementById('v2Dialog').hasAttribute('aria-busy'),{timeout:180000});
  const message=await page.$eval('#v2WorkStatus',e=>({text:e.textContent,error:e.dataset.error,open:document.getElementById('v2Dialog').open}));
  assert.equal(message.error,'false',JSON.stringify(message));assert.equal(message.open,false,JSON.stringify(message));assert.match(message.text,/New battle started/);
  await page.evaluate(async()=>{vf().__studio.pause(true);await vf().__execution.barrier();});
  const result=await page.evaluate(()=>({rules:vf().__v3.rules(),config:vf().__v3.configuration(),status:vf().__v3.status(),execution:vf().__execution.status(),clock:vf().__battleTime.status(),brand:document.querySelector('.brand small').textContent}));
  assert.equal(result.rules.format,format);assert.equal(result.rules.effects,format===3?'effects-v4':format===2?'effects-v3':'effects-v2');assert(result.status.ships>0);
  assert.equal(result.config.map==='open-space',arena);assert.equal(result.config.defender,'aegis');assert.equal(result.config.attacker,'veyra');
  if(format===3){assert.equal(result.rules.fleetWarfare,'fleet-warfare-v1');assert.equal(result.execution.execution,'worker');assert.equal(result.clock.missionSecondsPerModelSecond,30);assert.match(result.brand,/FLEET WARFARE/);}
  else{assert.equal(result.rules.fleetWarfare,undefined);assert.equal(result.clock.missionSecondsPerModelSecond,1);assert.equal(result.execution.active,false);}
  report.launches.push({format,arena,mobile,preset,rules:result.rules,ships:result.status.ships,execution:result.execution.execution});
  check(`Actual ${mobile?'mobile':'desktop'} Custom battle launch preserves format ${format}${preset?' through saved-preset round trip':''}`);
 }
 await launch({format:3,arena:true,preset:true});await launch({format:3,arena:false,mobile:true});
 const invalidRejected=await page.evaluate(()=>{const g=vf(),config=g.__v3.configuration();try{g.__v3.validateConfiguration({...config,rules:{...config.rules,effects:'effects-v3'}});return false;}catch{return true;}});assert(invalidRejected);check('Incompatible expansion settings still reject; the setup fix does not weaken validation');
 for(const format of [2,1]){
  await page.evaluate(async format=>{const g=vf(),rules={...g.__v3.rules(),format,effects:format===2?'effects-v3':'effects-v2'};delete rules.fleetWarfare;delete rules.stances;if(format===1){delete rules.weaponFeel;delete rules.hullEndurance;}else rules.hullEndurance=VFWeaponFeel.ENDURANCE;
   await g.__v3.start({...g.__v3.configuration(),rules,map:'open-space',production:false,reinforceDefender:false,reinforceAttacker:false,scene:{version:1,formation:'line',distance:2500,teams:['aegis','veyra'].map(f=>[{blueprint:g.__shipyard.presetForRules(f,'battleship',rules),count:1}])}});g.__studio.pause(true);g.__test.state().options.speed=1;
  },format);await launch({format,arena:true,preset:true});
 }
 assert.deepEqual(errors,[]);await page.close();

 const opened=await openAppPage(browser),p=opened.page;currentPage=p;await p.setViewport({width:1440,height:900});await p.evaluateOnNewDocument(()=>requestAnimationFrame=()=>0);
 const url=new URL(base);url.searchParams.set('execution','sync');await gotoApp(p,url.href);await waitAppReady(p);
 for(const faction of ['aegis','martian','imperium','machine','veyra','ancients']){
  const result=await p.evaluate(async({faction,reference,first})=>{
   const g=vf();await g.__execution.deactivate();const rules=g.__v3.defaultRules();await g.__v3.start({...g.__v3.configuration(),rules,map:'open-space',defender:faction,attacker:'machine',seed:54054,production:false,reinforceDefender:false,reinforceAttacker:false,scene:{version:1,formation:'line',distance:2500,teams:[faction,'machine'].map(f=>[{blueprint:g.__shipyard.presetForRules(f,'battleship',rules),count:1}])}});g.__studio.pause(true);
   const t=g.__test,[ship,target]=t.state().ships;for(const s of [ship,target]){s.x=s.px=70000;s.y=s.py=s===ship?42000:42800;s.angle=0;s.vx=s.vy=s.driveOmega=s.impactSpin=0;s.warp=0;s.transit=null;s.homeStart=null;s.scan=10000;s.target=s===ship?target:ship;s.order={kind:'hold',x:s.x,y:s.y};}for(const m of target.componentState.mounts)if(m)m.cooldown=9999;t.refreshSpatialIndex();t.step(120);
   let art=null;
   if(first){
    const oldModule={exports:{}};new Function('module','exports',reference)(oldModule,oldModule.exports);const old=oldModule.exports;
    const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;},changed={...VFComponents,weapons:Object.fromEntries(Object.entries(VFComponents.weapons).map(([k,v])=>[k,{...v,beam:!v.beam,energyOnly:!v.energyOnly}]))},v=ship.vox||ship.model;
    const pixels=(api,C,warfare)=>{const {canvas}=api.bake(v,C,make,ship.componentState.health,null,warfare);return canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;},difference=(a,b)=>{let n=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])n++;return n;};
    art={predecessorStaticWeaponChannels:difference(pixels(old,VFComponents,true),pixels(old,changed,true)),currentStaticWeaponChannels:difference(pixels(VFCinematicArt,VFComponents,true),pixels(VFCinematicArt,changed,true)),legacyPixelsChanged:difference(pixels(old,VFComponents,false),pixels(VFCinematicArt,VFComponents,false)),legacyWeaponChannels:difference(pixels(VFCinematicArt,VFComponents,false),pixels(VFCinematicArt,changed,false))};
   }
   const start=ship.componentState.mounts.flatMap((m,i)=>m?[{index:i,angle:m.angle}]:[]);await g.__execution.activate();await g.__execution.advance(120);await g.__execution.barrier();g.__presentationQuality.set('high');
   const visible=t.state().ships.find(s=>s.id===ship.id);g.__v3.visitCamera({x:visible.x,y:visible.y,z:240});const saved=VFSaveCodec.decode(await g.__v3.capture()).ships.find(s=>s.id===ship.id);
   const states=start.map(({index,angle})=>({index,part:visible.model.blueprint.parts[index].kind,before:angle,published:visible.componentState.mounts[index].angle,saved:saved.componentState.mounts[index].angle}));
   const frames=[];for(const view of ['exterior','interior']){g.__living.setRoomView(view);const before=JSON.stringify(await g.__v3.capture());for(const fraction of [0,.5,1]){
    const frame=g.__frameSource.read(),samples=new Map(frame.mounts),rows=[],original=VFRoomArt.weapon;
    VFRoomArt.weapon=(context,s,part,m,...args)=>{if(s.id===visible.id){const index=s.model.blueprint.parts.indexOf(part),actual=s.componentState.mounts[index],sample=samples.get(actual);rows.push({index,drawn:m.angle,expected:sample?.time===t.state().sim?VFWeaponFeel.angle(sample.angle,actual.angle,fraction):actual.angle,pose:args[0],physicalPose:fraction===1?t.partPose(s,index):null,last:m.lastShot??m.lastFired,actualLast:actual.lastShot??actual.lastFired});}return original(context,s,part,m,...args);};try{t.render(fraction);}finally{VFRoomArt.weapon=original;}frames.push({view,fraction,rows});
   }if(before!==JSON.stringify(await g.__v3.capture()))throw Error('Rendering changed the complete battle save.');}
   return{faction,art,states,frames,shots:visible.componentState.shots,alive:visible.alive,targetAlive:t.state().ships.find(s=>s.id===target.id).alive};
  },{faction,reference,first:report.turrets.length===0});
  if(result.art){assert(result.art.predecessorStaticWeaponChannels>0,'The predecessor fixture must actually reproduce a frozen weapon layer.');assert.equal(result.art.currentStaticWeaponChannels,0,'A hull cache must not contain the live barrel/beam appearance.');assert.equal(result.art.legacyPixelsChanged,0);assert(result.art.legacyWeaponChannels>0);check('Exterior cache contains mount wells; historical exterior pixels remain exact');}
  assert(result.alive&&result.targetAlive&&result.states.length>0);assert(result.states.some(s=>Math.abs(s.published-s.before)>.5));assert(result.states.every(s=>s.published===s.saved));
  for(const frame of result.frames){if(faction!=='veyra')assert(frame.rows.length>0);for(const row of frame.rows){assert(Math.abs(row.drawn-row.expected)<1e-10);assert.equal(row.last,row.actualLast);if(row.physicalPose)assert(Math.hypot(row.pose.x-row.physicalPose.x,row.pose.y-row.physicalPose.y)<1e-8);}}
  report.turrets.push(result);await p.screenshot({path:path.join(out,'turrets-'+faction+'.png')});check(faction==='veyra'?'Veyra worker lens angles continue exactly; both rendered views preserve the complete save':`${faction}: live turret angles match worker saves and both close-up views interpolate actual mounts without save changes`);
 }
 assert.deepEqual(opened.errors,[]);report.errors=[...errors,...opened.errors];report.complete=true;check('No browser errors across real launches, presets, legacy rules and turret tracking');
}catch(error){report.failure=error.stack;try{await currentPage?.screenshot({path:path.join(out,'failure.png')});}catch{}throw error;}finally{persist();await browser.close();}
