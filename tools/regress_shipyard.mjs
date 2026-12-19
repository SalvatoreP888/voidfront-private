// Functional component-grid/editor/physical-damage/portable-save gates.
// Uses the repository's existing browser harness; no browser dependencies added.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),{check,summary,applyExit}=reporter;
const evidence={label:'software CPU/Canvas; component assemblies',checks:[],errors};
const record=(name,pass,detail)=>{check(name,pass,JSON.stringify(detail));evidence.checks.push({name,pass,detail});};
try{
 await page.setViewport({width:1440,height:900});await gotoApp(page,new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 await page.evaluate(()=>vf().__test.pause(false));
 const openSafety=await page.evaluate(()=>{
  const g=vf(),ui=g.__shipyardUI,dialog=document.getElementById('shipyardDialog');
  if(dialog.open)ui.close();
  const pausedBefore=g.__test.state().paused;
  let threw=false;
  try{
   ui.open({blueprint:{magic:'VF-SHIP',version:1,name:'Invalid test',faction:'aegis',shipClass:'frigate',width:4,height:4,parts:[]}});
  }catch(error){threw=true;}
  return{threw,pausedBefore,pausedAfter:g.__test.state().paused,open:dialog.open};
 });
 assert.equal(openSafety.threw,false,'Shipyard open handles an invalid blueprint without throwing');
 assert.equal(openSafety.open,false,'Invalid blueprint must not open the dialog');
 assert.equal(openSafety.pausedAfter,openSafety.pausedBefore,'Failed open must not leave the simulation paused');
 await page.click('#shipyardOpen');await page.waitForFunction('document.getElementById("shipyardDialog").open');
 record('Editor pauses a running battle and presents a valid real assembly',await page.evaluate(()=>vf().__test.state().paused&&!document.getElementById('yardDeploy').disabled));
 await page.focus('#yardCanvas');await page.keyboard.press('ArrowRight');await page.keyboard.press('Space');
 record('Grid keyboard controls do not resume the paused battle',await page.evaluate(()=>vf().__test.state().paused));
 await page.click('#yardUndo');
 const original=await page.evaluate(()=>vf().__shipyardUI.draft());
 const point=await page.evaluate(()=>{const r=document.getElementById('yardCanvas').getBoundingClientRect(),f=vf().__shipyardUI.transform();return{x:r.x+f.x+2.5*f.cell,y:r.y+f.y+3.5*f.cell};});
 await page.mouse.click(point.x,point.y);const paint=await page.evaluate(()=>vf().__shipyardUI.draft().parts.length);await page.click('#yardUndo');
 record('Paint with mirror creates both parts; undo restores the entire design',paint===original.parts.length+2&&await page.evaluate(id=>vf().__shipyardUI.draft().id===id,original.id));
 await page.click('#yardRedo');record('Redo restores the mirrored edit',await page.evaluate(n=>vf().__shipyardUI.draft().parts.length===n,paint));await page.click('#yardUndo');
 const beforePan=await page.evaluate(()=>vf().__shipyardUI.transform()),panPoint=await page.$eval('#yardCanvas',e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};});await page.click('#yardInspect');await page.mouse.move(panPoint.x,panPoint.y);await page.mouse.down();await page.mouse.move(panPoint.x+40,panPoint.y+25);await page.mouse.up();await page.waitForFunction(({x,y})=>Math.abs(vf().__shipyardUI.transform().x-x-40)<1&&Math.abs(vf().__shipyardUI.transform().y-y-25)<1,{},beforePan);
 record('Inspect drag pans a zoomed grid without changing any parts',await page.evaluate(id=>vf().__shipyardUI.draft().id===id,original.id));await page.evaluate(bp=>vf().__shipyardUI.load(bp),original);await page.click('#yardPaint');
 await page.click('#yardGridSize');await page.$eval('#yardWidth',e=>e.value='52');await page.$eval('#yardHeight',e=>e.value='36');await page.click('#yardGridApply');
 record('Grid resize preserves every part and its connectivity',await page.evaluate(n=>{const bp=vf().__shipyardUI.draft();return bp.width===52&&bp.height===36&&bp.parts.length===n&&vf().__shipyard.validate(bp).valid;},original.parts.length));await page.click('#yardUndo');
 await page.click('#yardGridSize');await page.$eval('#yardWidth',e=>e.value='6');await page.$eval('#yardHeight',e=>e.value='6');await page.click('#yardGridApply');
 record('A resize cannot crop or silently delete parts',await page.evaluate(id=>!!document.getElementById('yardGridError').textContent&&vf().__shipyardUI.draft().id===id,original.id));await page.click('#yardGridCancel');
 await page.click('#yardSave');record('Blueprint saves through the visible control',await page.evaluate(()=>JSON.parse(localStorage.getItem('voidfront.shipyard.blueprints.v1')).length===1&&document.getElementById('yardNotice').textContent.includes('saved')));
 // Exercise the real file import control, including rejected import transactionality.
 const validImport={...original,name:'QA imported interceptor'},invalidImport={...original,parts:original.parts.concat(original.parts[0])};
 for(const [bp,valid]of [[validImport,true],[invalidImport,false]]){
  const before=await page.evaluate(()=>vf().__shipyardUI.draft().id);
  await page.evaluate(bp=>{document.getElementById('yardNotice').textContent='';const input=document.getElementById('yardImportFile'),transfer=new DataTransfer();transfer.items.add(new File([JSON.stringify(bp)],'qa.vfship',{type:'application/json'}));input.files=transfer.files;input.dispatchEvent(new Event('change'));},bp);
  await page.waitForFunction('document.getElementById("yardNotice").textContent.match(/imported|rejected/i)');
  record(valid?'JSON blueprint imports as an editable design':'Overlapping import is rejected without changing the draft',await page.evaluate(({before,valid})=>valid?vf().__shipyardUI.draft().name==='QA imported interceptor':vf().__shipyardUI.draft().id===before,{before,valid}));
 }
 await page.evaluate(()=>{const capture=URL.createObjectURL;window.__yardExports=[];URL.createObjectURL=blob=>{window.__yardExports.push(blob);return capture(blob);};});await page.click('#yardExport');
 record('Export produces a normalized portable component blueprint',await page.evaluate(async()=>{const bp=JSON.parse(await window.__yardExports[0].text());return bp.magic==='VF-SHIP'&&vf().__shipyard.validate(bp).valid;}));
 // The first side's notice must not satisfy the second asynchronous deployment.
 // Wait for its actual completion before clicking a control affected by reflow.
 for(const side of ['0','1']){await page.select('#yardSide',side);await page.locator('#yardDeploy').click();await page.waitForFunction(side=>!document.getElementById('yardDeploy').disabled&&document.getElementById('yardNotice').textContent.includes('ships deployed on the '+(side==='0'?'defender':'attacker')+' side'),{},side);record('Visible deploy adds a custom ship on side '+side,await page.evaluate(side=>vf().__test.state().ships.some(s=>s.alive&&s.componentCustom&&s.team===Number(side)),side));}
 await page.locator('#yardStartFleet').click();await page.waitForFunction('document.getElementById("v2Dialog").open');record('Component fleet button opens the existing seeded battle setup',await page.evaluate(()=>!!document.getElementById('v3Edition')&&!document.getElementById('v2Components')&&vf().__v3.configuration().edition==='v3'));record('Closing the editor restores the previous playback state',await page.evaluate(()=>!vf().__test.state().paused));await page.click('#v2Close');
 await page.setViewport({width:390,height:844});await page.click('#shipyardOpen');
 record('Mobile editor has visible deploy controls and no horizontal page overflow',await page.evaluate(()=>{const dialog=document.getElementById('shipyardDialog'),button=document.getElementById('yardDeploy').getBoundingClientRect(),canvas=document.getElementById('yardCanvas').getBoundingClientRect();return dialog.scrollWidth<=innerWidth&&button.right<=innerWidth&&button.bottom<=innerHeight&&canvas.height>=180;}));
 await page.click('#yardDetails');record('Mobile part inspector opens from the toolbar',await page.evaluate(()=>getComputedStyle(document.querySelector('.yard-inspector')).display!=='none'));await page.click('#yardClose');await page.setViewport({width:1280,height:800});
 const result=await page.evaluate(async()=>{
  const t=vf().__test,v=vf().__v2,y=vf().__shipyard,C=VFComponents;
  const historicalFactions=new Set(['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','veyra','stormglass','loom','inertial','ancients']);
  const clear=()=>{const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=0;st.wrecks.length=0;st.pending.length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();return st;};
  // Markerless fixtures preserve the original reactor and arsenal behavior.
  // Expanded stock/custom rosters explicitly enable the new physical rules.
  const start=async(components=false)=>{await v.start({...v.configuration(),edition:'v2',defender:'aegis',attacker:'aegis',seed:79321,production:false,reinforceDefender:false,reinforceAttacker:false,rules:{...v.defaultRules(),catastrophe:components?'catastrophe-v1':undefined,exotics:components?'exotic-v1':undefined,...(components?{components:true}:{})}});t.pause(true);clear();v.visitCamera({x:70000,y:39000,z:2,tx:70000,ty:39000,tz:2});};
  const create=async(bp,team=0)=>{const placed=await y.deploy(bp,team,1),s=t.state().ships.find(s=>s.id===placed.ids[0]);s.warp=0;s.angle=s.turret=0;s.x=70000;s.y=39000;s.systemId=1;s.px=s.x;s.py=s.y;s.scan=s.aiNext=s.reload=999;s.order={kind:'hold',x:s.x,y:s.y};t.refreshSpatialIndex();return s;};
  const removePart=(s,kind)=>{const p=s.model.blueprint.parts.find(p=>p.kind===kind),size=C.size(p),cs=s.model.cs,ca=Math.cos(s.angle),sa=Math.sin(s.angle);for(let y=p.y;y<p.y+size.h;y++)for(let x=p.x;x<p.x+size.w;x++){const lx=(x+.5-s.model.nx/2)*cs,ly=(y+.5-s.model.ny/2)*cs;t.damageHull(s,s.x+lx*ca-ly*sa,s.y+lx*sa+ly*ca,cs*.7,1,0,'cut',1-s.team,{bypassShield:true,defer:true});}t.flushDamage();return s.componentState;};
  const weaponDesign=kind=>{const bp=C.preset('aegis','frigate',VF2Assets),old=bp.parts.find(p=>p.kind==='cannon'),newPart={...old,kind},size=C.size(newPart),r=C.analyze(bp),erase=new Set();for(let y=old.y;y<old.y+size.h;y++)for(let x=old.x;x<old.x+size.w;x++){const k=r.cells[x+y*bp.width];if(k>=0)erase.add(k);}bp.parts=bp.parts.filter((_,i)=>!erase.has(i)&&!C.weapons[bp.parts[i].kind]).concat(newPart);bp.name='QA '+kind;return C.normalize(bp);};
  await start();const weapons=[];
  // Keep every original damage assertion. The nine exotic mounts require real
  // anchors, cables, wrecks or momentum; regress_new_factions.mjs exercises
  // those physical prerequisites and each weapon's counterplay independently.
  // Frontier's interceptor targets strike craft/ordnance; regress_frontier.mjs
  // checks its physical contacts under the independently versioned ammo rules.
  // This fixture retains the original arsenal and markerless reactor contract.
  // The twenty VF065 systems include defenses, contact tethers and paid craft
  // launchers. Their real prerequisites have dedicated sci-fi fleet/counterplay
  // gates; every original generic damage assertion remains here.
  for(const kind of Object.keys(C.weapons).filter(kind=>!C.weapons[kind].exotic&&!C.weapons[kind].frontier&&!C.weapons[kind].expansion)){
   clear();const s=await create(weaponDesign(kind)),target=t.spawn(1,'frigate',s.x+350,s.y,false);target.angle=target.turret=0;target.order={kind:'hold',x:target.x,y:target.y};target.scan=target.reload=target.aiNext=999;target.arsenal=target.extraArsenal=target.interceptor=null;target.shieldCap=target.shield=target.shieldRegen=0;target.shieldBanks=null;const originalHP=target.hp;s.target=target;target.target=null;t.refreshSpatialIndex();t.step(360);weapons.push({kind,shots:s.componentState.shots,targetHP:target.hp,originalHP,alive:target.alive,finite:t.invariants().finite});
  }
  const functions={};
  // A small two-block body with unequal masses has an analytic center and
  // inertia. Fragment mass must not shrink again merely because it is < 1.
  const fragmentModel={nx:2,ny:1,nz:1,plane:2,cs:1,mat:new Uint8Array([1,1]),componentDensity:new Float64Array([.2,.6]),count:2},fragment={model:fragmentModel,vox:fragmentModel,isWreck:true,massReference:.8};
  t.updateMassProperties(fragment);functions.smallBody={mass:fragment.bodyMass,x:fragment.comX,y:fragment.comY,inertia:fragment.bodyInertia};
  clear();let s=await create(y.preset('aegis','frigate')),before=t.flightAcceleration(s);removePart(s,'thruster');functions.engine={alive:s.alive,before,after:t.flightAcceleration(s),remaining:s.componentState.output.thrust};t.repairHull(s);functions.repair={acceleration:t.flightAcceleration(s),health:s.componentState.health.every(h=>h===1),before};
  clear();s=await create(y.preset('aegis','frigate'));before=t.sensorRange(s);removePart(s,'sensor');functions.sensor={alive:s.alive,before,after:t.sensorRange(s)};
  clear();s=await create(y.preset('aegis','frigate'));removePart(s,'shield');functions.shield={alive:s.alive,energy:s.shield,regen:s.shieldRegen,banks:s.shieldBanks?.every(b=>!b.online&&b.energy===0)};
  clear();s=await create(y.preset('aegis','frigate'));removePart(s,'ammo');functions.ammo={alive:s.alive,ammo:s.componentState.output.ammo,weapons:s.systems.weapons};
  clear();s=await create(y.preset('aegis','frigate'));const node=t.state().sites.find(n=>n.type==='shipyard');node.owner=0;node.supply[0]=true;node.force[1]=0;s.x=node.x;s.y=node.y;s.order=null;s.retreating=true;s.objective=node.id;s.target=null;s.refit=0;t.dockRefit(s);const withWorkshop=s.refit;removePart(s,'repair');s.refit=0;s.retreating=true;t.dockRefit(s);functions.workshop={withWorkshop,withoutWorkshop:s.refit};
  clear();s=await create(y.preset('aegis','frigate'));removePart(s,'warp');functions.warp={alive:s.alive,output:s.componentState.output.warp,canJump:t.beginTransfer(s,{x:26000,y:25500,stop:false}),transit:s.transit};
  const safetyBeforeLegacyDestruction=t.fighterSafety();t.setFighterSafety(false);try{clear();s=await create(y.preset('aegis','frigate'));removePart(s,'reactor');functions.reactor={alive:s.alive,power:s.componentState.output.power,core:s.systems.core,wrecks:t.state().wrecks.length};}finally{t.setFighterSafety(safetyBeforeLegacyDestruction);}
  clear();s=await create(y.preset('aegis','frigate'));const column=Math.floor(s.model.nx*.68),cs=s.model.cs;for(let row=0;row<s.model.ny;row++)t.damageHull(s,s.x+(column+.5-s.model.nx/2)*cs,s.y+(row+.5-s.model.ny/2)*cs,cs*.7,1,0,'cut',1,{bypassShield:true,defer:true});t.flushDamage();const pieces=t.state().wrecks.filter(w=>w.alive&&w.isWreck);functions.fracture={detached:t.state().destruction.detached,wrecks:pieces.length,finite:t.invariants().finite,massPreserved:pieces.every(w=>Math.abs(w.bodyMass-w.massReference)<1e-10)};
  // Native banks must be bound to component cells, including energy shields.
  await start(true);s=t.spawn(0,'frigate',70000,39000,false);s.angle=s.turret=0;s.scan=s.aiNext=s.reload=999;s.order={kind:'hold',x:s.x,y:s.y};const bound=[...(s.arsenal?.mounts||[]),...(s.extraArsenal?.mounts||[])],validBindings=bound.every(m=>m.cells.length&&m.cells.every(i=>s.model.partAt[i%s.model.plane]===m.componentPart));removePart(s,'ammo');const foe=t.spawn(1,'frigate',s.x+450,s.y,false);foe.arsenal=foe.extraArsenal=null;foe.reload=foe.scan=foe.aiNext=999;foe.order={kind:'hold',x:foe.x,y:foe.y};s.target=foe;t.refreshSpatialIndex();t.step(30);functions.stockBanks={validBindings,projectileBanks:bound.filter(m=>m.componentSupply==='projectile').length,offline:bound.filter(m=>m.componentSupply==='projectile').every(m=>m.disabled&&t.mountIntegrity(s,m)===0),rounds:t.state().rounds.filter(p=>p.source===s.id).length};
  t.setFaction(0,'ancients');t.pause(true);clear();s=t.spawn(0,'cruiser',70000,39000,false);s.angle=0;s.scan=s.reload=s.aiNext=999;s.order={kind:'hold',x:s.x,y:s.y};removePart(s,'shield');t.step(90);functions.ancientGenerator={alive:s.alive,shield:s.shield,regen:s.shieldRegen,offline:s.shieldBanks.every(b=>!b.online&&b.energy===0)};
  await v.start({...v.configuration(),edition:'v2',defender:'federation',attacker:'machine',rules:v.defaultRules(),production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);clear();v.visitCamera({x:70000,y:39000,z:2,tx:70000,ty:39000,tz:2});const carrier=weaponDesign('hangar');carrier.faction='militia';s=await create(C.normalize(carrier));s.launch=0;t.state().options.production=true;t.step(90);functions.hangar={parentType:s.type,parentFaction:s.factionKey,startingFaction:t.state().factionChoice[0],children:t.state().ships.filter(f=>f.alive&&f.escortId===s.id).map(f=>({faction:f.factionKey,type:f.type,component:!!f.componentState}))};
  // Distinct custom hulls of the same class and allegiance must not share a base.
  await start();const a=await create(weaponDesign('cannon')),b=await create(weaponDesign('laser'));b.x+=500;b.px=b.x;b.order={kind:'hold',x:b.x,y:b.y};const mixed=await create(y.preset('militia','fighter'));mixed.x-=700;mixed.px=mixed.x;mixed.order={kind:'hold',x:mixed.x,y:mixed.y};const native=t.spawn(1,'fighter',70500,39500,false);native.scan=native.reload=native.aiNext=999;native.order={kind:'hold',x:native.x,y:native.y};removePart(a,'sensor');t.refreshSpatialIndex();t.step(60);
  const checkpoint=await v.capture(),keys=[a.modelKey,b.modelKey],health=[a.componentState.health.slice(),b.componentState.health.slice(),mixed.componentState.health.slice()];
  const normalize=x=>Array.isArray(x)?x.map(normalize):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>k!=='_staticMark').map(k=>[k,normalize(x[k])])):x;
  const digest=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(normalize(x)))))).map(n=>n.toString(16).padStart(2,'0')).join('');
  t.step(120);const reference=await digest(await v.capture());await v.start({...v.configuration(),edition:'v1',rules:v.defaultRules()});t.pause(true);await v.load(checkpoint);t.pause(true);const restored=t.state().ships.filter(s=>s.componentCustom),retainedHealth=restored.map(s=>s.componentState.health.slice());t.step(120);const resumed=await digest(await v.capture());
  const bad=JSON.parse(JSON.stringify(checkpoint));bad.ships.find(s=>s.componentCustom).componentState.mounts=[];const beforeBad=await digest(await v.capture());let rejected=false;try{await v.load(bad);}catch{rejected=true;}const afterBad=await digest(await v.capture());
  const save={namesRestored:restored.every(s=>s.vesselName.startsWith(s.model.blueprint.name)),mixedFaction:restored.some(s=>s.factionKey==='militia'&&s.team===0)&&t.state().ships.some(s=>s.alive&&!s.componentCustom&&s.componentState&&s.team===1),keys,distinct:keys[0]!==keys[1],templates:keys.every(k=>!!checkpoint.templates[k]),healthRestored:JSON.stringify(health)===JSON.stringify(retainedHealth),exactContinuation:reference===resumed,reference,resumed,rejected,rejectionAtomic:beforeBad===afterBad,finite:t.invariants().finite,roster:t.rosterAudit().mismatches};
  const expansionKeys=new Set(['stormglass','loom','inertial']);
  await start(true);let stockCount=0,legacyStockCount=0,expansionStockCount=0,stockErrors=[];
  // Exercise every faction/class through the real spawn path, not just the compiler.
  for(const f of v.factions().filter(f=>historicalFactions.has(f.key))){t.setFaction(0,f.key);for(const type of f.classes){clear();const ship=t.spawn(0,type,70000,39000,false);if(!ship?.model?.componentVersion||ship.componentState.health.some(h=>h!==1)||!ship.model.compartments)stockErrors.push(f.key+'/'+type);else{stockCount++;if(expansionKeys.has(f.key))expansionStockCount++;else legacyStockCount++;}}}
  const stockSave=await v.capture();v.validateBattle(stockSave);
  await start(true);let customCount=0,legacyCustomCount=0,expansionCustomCount=0;const customErrors=[];
  // Test each side independently. In a mirror duel, the first real beam can
  // destroy the opposing gun before that ship has an opportunity to fire.
  for(const f of v.factions().filter(f=>historicalFactions.has(f.key)))for(const type of f.classes){const bp=y.preset(f.key,type);let passed=true;
   for(const team of [0,1]){clear();const s=t.spawn(team,type,70000,39000,false,null,bp),target=s&&t.spawn(1-team,'cruiser',70000+(team?-1:1)*(s.r+240),39000,false);if(!s||!target){customErrors.push({faction:f.key,type,team,reason:'spawn'});passed=false;continue;}
    for(const actor of [s,target]){actor.warp=0;actor.scan=actor.reload=actor.aiNext=999;actor.order={kind:'hold',x:actor.x,y:actor.y};}target.arsenal=target.extraArsenal=target.interceptor=null;target.target=null;s.target=target;t.refreshSpatialIndex();t.step(120);t.render();
    if(!t.invariants().finite||!s.componentCustom||s.factionKey!==f.key||s.componentState.shots<=0||!Number.isFinite(s.bodyMass)){customErrors.push({faction:f.key,type,team,reason:'combat',shots:s.componentState.shots});passed=false;}
   }if(passed){customCount++;if(expansionKeys.has(f.key))expansionCustomCount++;else legacyCustomCount++;}
  }
  v.validateBattle(await v.capture());const configuration=y.configuration(),rules=v.rules();
  return{weapons,functions,save,stockCount,legacyStockCount,expansionStockCount,stockErrors,customCount,legacyCustomCount,expansionCustomCount,customErrors,configuration,rules,stockSaveValidated:true};
 });evidence.combat=result;
 for(const row of result.weapons)record('Independent '+row.kind+' mount fires and physically damages a target',row.shots>0&&row.targetHP<row.originalHP&&row.finite,row);
 const f=result.functions;record('Small fragments retain analytic block mass, center and rotational inertia',Math.abs(f.smallBody.mass-.8)<1e-12&&Math.abs(f.smallBody.x-.25)<1e-12&&f.smallBody.y===0&&Math.abs(f.smallBody.inertia-17/60)<1e-12,f.smallBody);record('Cutting one main engine reduces actual acceleration',f.engine.alive&&f.engine.after<f.engine.before&&f.engine.remaining===1,f.engine);record('Repair restores the physical assembly and its drive output',f.repair.health&&f.repair.acceleration===f.repair.before,f.repair);
 record('A destroyed sensor shrinks actual target acquisition range',f.sensor.alive&&f.sensor.after===500&&f.sensor.after<f.sensor.before,f.sensor);record('Destroyed shield generator disables banks and regeneration',f.shield.alive&&f.shield.energy===0&&f.shield.regen===0&&f.shield.banks,f.shield);record('Destroyed ammo store stops projectile components',f.ammo.alive&&f.ammo.ammo===0&&f.ammo.weapons===0,f.ammo);
 record('A working workshop speeds real supplied refit progress',f.workshop.withWorkshop>f.workshop.withoutWorkshop&&f.workshop.withoutWorkshop>0,f.workshop);record('A ship without its warp drive cannot transfer',f.warp.alive&&f.warp.output===0&&!f.warp.canJump&&!f.warp.transit,f.warp);record('Destroyed reactor ends the powerless hull under the existing destruction rule',!f.reactor.alive&&f.reactor.power===0&&f.reactor.core===0&&f.reactor.wrecks>0,f.reactor);record('Severed real block connections produce physical wrecks with their full inherited mass',f.fracture.detached>0&&f.fracture.wrecks>0&&f.fracture.finite&&f.fracture.massPreserved,f.fracture);
 record('Native faction banks lose their actual projectile support when ammo is cut',f.stockBanks.validBindings&&f.stockBanks.projectileBanks>0&&f.stockBanks.offline&&f.stockBanks.rounds===0,f.stockBanks);record('Ancient wards cannot bypass a destroyed shield generator',f.ancientGenerator.alive&&f.ancientGenerator.shield===0&&f.ancientGenerator.regen===0&&f.ancientGenerator.offline,f.ancientGenerator);record('A custom pocket carrier launches its own faction even on a capital-only side',f.hangar.parentType==='frigate'&&f.hangar.startingFaction==='federation'&&f.hangar.children.length>0&&f.hangar.children.every(c=>c.type==='fighter'&&c.faction==='militia'&&c.component),f.hangar);
 const s=result.save;record('Custom names appear on the real ships and survive restore',s.namesRestored);record('Native and custom ships of different factions coexist and restore on either side',s.mixedFaction);record('Different custom ships of one class preserve distinct shared bases',s.distinct&&s.templates,s.keys);record('Portable restore preserves per-component damage',s.healthRestored);record('Portable restore resumes the complete battle graph exactly after 120 ticks',s.exactContinuation,{reference:s.reference,resumed:s.resumed});record('Malformed component runtime rejects before changing the battle',s.rejected&&s.rejectionAtomic);record('Restored component battle has finite physics and an exact roster',s.finite&&s.roster.length===0,s.roster);
 record('All 146 legacy and 24 expansion presets spawn with physical parts and compartments',result.stockCount===170&&result.legacyStockCount===146&&result.expansionStockCount===24&&result.stockErrors.length===0,{legacy:result.legacyStockCount,expansion:result.expansionStockCount,errors:result.stockErrors});record('Stock component saves pass canonical part/grid validation',result.stockSaveValidated);record('Every legal legacy and expansion custom design fires and renders on both sides',result.customCount===170&&result.legacyCustomCount===146&&result.expansionCustomCount===24&&result.customErrors.length===0,{legacy:result.legacyCustomCount,expansion:result.expansionCustomCount,errors:result.customErrors});record('Component fleet choice lives in the portable battle rules',result.configuration.componentFleet&&result.rules.components===true);await page.reload({waitUntil:'load'});await waitAppReady(page);await selectComputeBackend(page,'cpu');await page.evaluate(()=>vf().__test.pause(true));
 record('Component fleet preference survives browser reload',await page.evaluate(()=>vf().__shipyard.configuration().componentFleet&&vf().__test.state().ships.some(s=>s.alive&&s.model.componentVersion)));
 record('No browser or console errors',errors.length===0,errors);
 summary('Component shipyard');
}finally{if(process.env.VF_SHIPYARD_REPORT)fs.writeFileSync(process.env.VF_SHIPYARD_REPORT,JSON.stringify(evidence,null,2)+'\n');await browser.close();}
applyExit();
