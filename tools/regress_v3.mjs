// Historical fleet invariants cover the 19 prior factions; added Frontier
// mechanics and doctrine are verified separately by regress_frontier.
// V3 default migration, faction identity, real component fleets and historical
// physical-save continuation. Legacy generators are intentionally removed.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {evidencePath,launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),{check,summary,applyExit}=reporter;
const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
const filename=process.env.VF_EVIDENCE_NAME||'vf049-v3.json';if(!/^[\w-]+\.json$/.test(filename))throw Error('Invalid evidence filename');
const evidence={label:'software CPU/Canvas; V3 component fleets',url,args,checks:[],errors};
const norm=v=>Array.isArray(v)?v.map(norm):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>!['_staticMark','componentBasis'].includes(k)).map(k=>[k,norm(v[k])])):v;
const digest=v=>crypto.createHash('sha256').update(JSON.stringify(norm(v))).digest('hex');
const ready=async()=>{await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));};
try{
 await page.setViewport({width:1440,height:1000});await gotoApp(page,url);await ready();
 check('A fresh game immediately runs V3 with physical component ships',await page.evaluate(()=>{const g=vf().__v3,c=g.configuration(),s=vf().__test.state().ships;return c.edition==='v3'&&c.rules.components&&c.rules.art==='components'&&s.length>100&&s.every(s=>s.model.componentVersion===1&&s.componentState);}));
 check('Old design selectors and optional component mode are removed',await page.evaluate(()=>!document.getElementById('hullStyle')&&!document.getElementById('v2Edition')&&!document.getElementById('v2Components')&&document.getElementById('v2Workspace').textContent==='V3 Battle'&&typeof VF2Assets.cell==='undefined'));
 for(const edition of ['v1','v2']){
  await page.evaluate(edition=>localStorage.setItem('voidfront.prefs.v1',JSON.stringify({version:1,v2:{edition,seed:91823,components:false},livingOptions:{art:'legacy'},experience:{uxV2:false},factionChoice:{0:'militia',1:'aurora'},options:{reinforceDefender:false,reinforceAttacker:true,production:false}})),edition);
  await page.reload({waitUntil:'load'});await ready();
  check(edition+' preferences migrate to V3 and preserve faction, seed and wave choices',await page.evaluate(()=>{const c=vf().__v3.configuration(),p=JSON.parse(localStorage.getItem('voidfront.prefs.v1'));return c.edition==='v3'&&c.rules.components&&c.defender==='militia'&&c.attacker==='aurora'&&c.seed===91823&&!c.reinforceDefender&&c.reinforceAttacker&&!c.production&&p.gameVersion===3&&p.v2.components&&vf().__test.state().ships.every(s=>s.model.componentVersion);}));
 }
 await page.evaluate(async()=>{const v=vf().__v3;await v.start({...v.configuration(),edition:'v1',rules:{...v.defaultRules(),components:false,art:'legacy'}});vf().__test.pause(true);});
 check('Historical setup requests normalize to V3 component fleets',await page.evaluate(()=>vf().__v3.configuration().edition==='v3'&&vf().__v3.rules().components&&vf().__v3.rules().art==='components'));
 const beforeInvalid=await page.evaluate(()=>vf().__v3.capture());
 const rejectedComponentType=await page.evaluate(async()=>{const v=vf().__v3;try{await v.start({...v.configuration(),rules:{...v.defaultRules(),components:'invalid'}});return false;}catch{return true;}});
 check('Component setup normalization retains invalid-type rejection without changing the battle',rejectedComponentType&&digest(beforeInvalid)===digest(await page.evaluate(()=>vf().__v3.capture())));
 const initial=await page.evaluate(()=>vf().__v3.capture());await page.click('#v2Workspace');await page.select('#v2Defender','machine');await page.select('#v2Attacker','ancients');await page.click('#v2Close');
 check('Previewing and canceling a new matchup leaves the full battle intact',digest(initial)===digest(await page.evaluate(()=>vf().__v3.capture())));
 const fleet=await page.evaluate(async()=>{
  const g=vf().__v3,t=vf().__test,C=VFComponents,y=vf().__shipyard,issues=[],outlines=new Set(),expansionKeys=new Set(['stormglass','loom','inertial']);let spawned=0,legacySpawned=0,expansionSpawned=0,legacyUnique=0,expansionUnique=0;
  for(const f of g.factions().filter(f=>['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra','stormglass','loom','inertial'].includes(f.key))){
   await g.start({...g.configuration(),defender:f.key,attacker:f.key,seed:79321,production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);
   for(const type of f.classes){const bp=y.preset(f.key,type),a=C.analyze(bp),outline=JSON.stringify([bp.width,bp.height,Array.from(a.cells,k=>+(k>=0))]);if(outlines.has(outline))issues.push(f.key+'/'+type+': duplicate outline');outlines.add(outline);if(expansionKeys.has(f.key))expansionUnique++;else legacyUnique++;
    for(const team of [0,1]){const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.pending.length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();const s=t.spawn(team,type,70000,39000,false);spawned++;if(expansionKeys.has(f.key))expansionSpawned++;else legacySpawned++;if(!s||!s.componentState||s.model.blueprint.id!==bp.id||!s.model.compartments||s.componentState.output.core<=0||s.componentState.output.thrust<=0)issues.push(f.key+'/'+type+'/'+team+': incomplete assembly');if(s){const banks=[...(s.arsenal?.mounts||[]),...(s.extraArsenal?.mounts||[]),...(s.ancient?.mounts||[])];if(banks.some(m=>!m.cells?.length||!C.weapons[bp.parts[m.componentPart]?.kind]))issues.push(f.key+'/'+type+'/'+team+': unsupported weapon');}}
   }
  }
  return{spawned,unique:outlines.size,legacySpawned,expansionSpawned,legacyUnique,expansionUnique,issues};
 });evidence.fleet=fleet;check('All 146 legacy and 24 expansion designs spawn on both sides with functional components and supported native arsenals',fleet.spawned===340&&fleet.unique===170&&fleet.legacySpawned===292&&fleet.expansionSpawned===48&&fleet.legacyUnique===146&&fleet.expansionUnique===24&&fleet.issues.length===0,JSON.stringify(fleet));
 const paints=await page.evaluate(()=>{
  const expected={aegis:'#aab8c1',martian:'#b0a69b',helios:'#c4b78e',nomad:'#8daaa5',imperium:'#8a6f3c',aurora:'#e1dce8',militia:'#b2a48a',federation:'#8fa8c8',xenohive:'#9b7794',machine:'#779793',reavers:'#9c8776',choir:'#a69ac1',crystal:'#8bbeb8',pirates:'#8a8474',ancients:'#c9c5b1'};
  return Object.entries(expected).map(([f,color])=>{const p={kind:'reactor',x:1,y:1,rotation:0},C=VFComponents;return{f,color,actual:C.appearance(p,f).cover,cutaway:C.appearance(p,f,true).cover,expectedSystem:C.catalog.reactor.color};});
 });evidence.paints=paints;check('Every faction retains its original hull paint and Systems reveals functional parts',paints.every(p=>p.color===p.actual&&p.cutaway===p.expectedSystem),JSON.stringify(paints));
 await page.click('#shipyardOpen');const beforeView=await page.evaluate(()=>vf().__v3.capture());await page.click('#yardHull');await page.evaluate(()=>new Promise(requestAnimationFrame));const hull=await page.$eval('#yardCanvas',c=>c.toDataURL());await page.click('#yardSystems');await page.evaluate(()=>new Promise(requestAnimationFrame));const systems=await page.$eval('#yardCanvas',c=>c.toDataURL());
 check('Hull and Systems change the visible grid without changing battle state',hull!==systems&&digest(beforeView)===digest(await page.evaluate(()=>vf().__v3.capture())));await page.click('#yardClose');
 await page.setViewport({width:390,height:844});await page.click('#v2Workspace');
 check('V3 setup remains usable on a narrow screen',await page.evaluate(()=>{const d=document.getElementById('v2Dialog');return d.scrollWidth<=d.clientWidth+1&&d.getBoundingClientRect().right<=innerWidth&&!!document.getElementById('v3Edition');}));await page.click('#v2Close');
 await page.setViewport({width:1440,height:1000});
 // Replay archived battle graphs, not regenerated old designs. Only the new
 // explicit custom-stat basis metadata and derived cache mark are omitted.
 if(process.env.VF_REFERENCE_URL){
  evidence.reference=process.env.VF_REFERENCE_URL;evidence.archives=[];
  for(const scenario of ['v1-native','v2-native','v2-components','v1-custom']){
   await gotoApp(page,process.env.VF_REFERENCE_URL);await ready();
   const fixture=await page.evaluate(async scenario=>{
    const g=vf().__v2,t=vf().__test;await g.start({...g.configuration(),edition:scenario.startsWith('v1')?'v1':'v2',defender:'aegis',attacker:'machine',seed:79321,production:false,reinforceDefender:false,reinforceAttacker:false,rules:{...g.defaultRules(),...(scenario==='v2-components'?{components:true}:{})}});t.pause(true);const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.pending.length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
    const a=t.spawn(0,'cruiser',70000,39000,false),b=t.spawn(1,'frigate',71000,39000,false);for(const s of [a,b]){s.angle=s.turret=0;s.scan=s.reload=s.aiNext=999;s.order={kind:'hold',x:s.x,y:s.y};}
    t.damageHull(a,a.x+a.r*.3,a.y,90,1,0,'shell',1,{bypassShield:true});
    if(scenario==='v1-custom'){const bp=vf().__shipyard.preset('militia','frigate');bp.name='Archived custom frigate';const placed=await vf().__shipyard.deploy(bp,0,1),s=t.state().ships.find(s=>s.id===placed.ids[0]);s.warp=0;s.scan=s.aiNext=999;s.x=69000;s.y=39000;s.order={kind:'hold',x:s.x,y:s.y};}
    t.refreshSpatialIndex();const saved=await g.capture();t.step(120);return{saved,control:await g.capture()};
   },scenario);
   await gotoApp(page,url);await ready();await page.evaluate(doc=>vf().__v3.load(doc),fixture.saved);await page.evaluate(()=>vf().__test.step(120));const restored=await page.evaluate(()=>vf().__v3.capture()),control=digest(fixture.control),resumed=digest(restored);evidence.archives.push({scenario,control,resumed});check(scenario+': archived hulls, custom stats and complete battle continue exactly for 120 ticks',control===resumed,JSON.stringify({control,resumed}));
   await page.evaluate(()=>{document.getElementById('reset').click();vf().__test.pause(true);});check(scenario+': resetting an archive creates only new V3 component ships',await page.evaluate(()=>vf().__v3.configuration().edition==='v3'&&vf().__test.state().ships.every(s=>s.model.componentVersion===1)));
  }
 }
 check('No browser or console errors',errors.length===0,errors.join(' | '));summary('V3 default and faction identity');
}finally{evidence.result={fails:reporter.fails,skips:reporter.skips};evidence.modules=Object.fromEntries(['03-main.js','07-v2-assets.js','08-v2-ui.js','10-component-core.js','11-shipyard-ui.js'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(new URL('../modular/js/'+name,import.meta.url))).digest('hex')]));fs.writeFileSync(evidencePath(filename),JSON.stringify(evidence,null,2)+'\n');await browser.close();}
applyExit();
