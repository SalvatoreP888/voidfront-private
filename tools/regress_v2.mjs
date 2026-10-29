// Player V2 controls, real compact continuation, local taskforces, ownership,
// invalid-import isolation, roster focus and responsive UI. One browser suite.
import fs from 'node:fs';
import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {evidencePath,launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter,readBackendStatus} from './harness.mjs';
import {setupSwarmBattle} from './swarm_fixture.mjs';
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),rows=[];
const {check,summary,applyExit}=reporter;
const downloadDir=fs.mkdtempSync(path.join(os.tmpdir(),'vf043-v2-export-'));
const evidenceName=process.env.VF_EVIDENCE_NAME||'vf043-v2.json';if(!/^[\w-]+\.json$/.test(evidenceName))throw Error('Invalid evidence filename');
const appUrl=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const normalize=value=>Array.isArray(value)?value.map(normalize):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().filter(k=>k!=='_staticMark').map(k=>[k,normalize(value[k])])):value;
const diff=(a,b,path='')=>{if(JSON.stringify(a)===JSON.stringify(b))return null;if(a&&b&&typeof a==='object'&&typeof b==='object')for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const d=diff(a[k],b[k],path+'.'+k);if(d)return d;}return{path,a,b};};
const capture=async()=>normalize(await page.evaluate(()=>vf().__v2.capture()));
try{
 await page.setViewport({width:1440,height:1000});await gotoApp(page,appUrl);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));
 const choices=await page.evaluate(()=>['v2Defender','v2Attacker'].map(id=>[...document.getElementById(id).options].map(o=>o.value)));
 const expectedFactions=['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra','stormglass','loom','inertial','frontier','synod','dominion','freeworlds','sporehost','conclave','gravetide'];
 check('Every legacy and expansion faction is selectable on either side',choices.every(a=>a.length===26&&new Set(a).size===26&&expectedFactions.every(key=>a.includes(key)))&&JSON.stringify(choices[0])===JSON.stringify(choices[1]));
 await page.click('#v2Workspace');await page.waitForFunction(()=>document.getElementById('v2Dialog').open);await page.click('.v2-preset-details summary');await page.select('#v2Preset','militia');await page.click('#v2UsePreset');await page.screenshot({path:path.join(os.tmpdir(),'vf043-workspace-desktop.png')});
 const untouched=await page.evaluate(()=>({edition:vf().__v2.configuration().edition,dialog:document.getElementById('v2Dialog').open,live:vf().__test.state().factionChoice,form:[document.getElementById('v2Defender').value,document.getElementById('v2Attacker').value]}));
 check('Previewing a setup leaves the running fight intact',untouched.edition==='v3'&&untouched.dialog&&untouched.form[0]==='militia'&&untouched.live[0]==='aegis');
 await page.click('#v2Start');await page.waitForFunction(()=>!document.getElementById('v2Dialog').open);
 check('Start applies edition and both factions atomically',await page.evaluate(()=>{const c=vf().__v2.configuration();return c.edition==='v3'&&c.defender==='militia'&&c.attacker==='machine';}));
 await page.evaluate(()=>vf().__test.pause(true));
 const spriteSizes=await page.evaluate(async()=>{
  const t=vf().__test,v=vf().__v3;await v.start({...v.configuration(),defender:'aegis',attacker:'xenohive',production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);return ['fighter','destroyer','cruiser','carrier','flagship'].map(type=>{const s=t.spawn(0,type,68000,39000,false);vf().__living.viewShip(s);t.render();const c=s.model.sprite.canvas;return{type,width:c.width,height:c.height,bytes:c.width*c.height*4,grid:!!s.model.componentVersion};});
 });rows.push({spriteSizes});check('Every sampled V3 class paints a bounded real component texture',spriteSizes.every(s=>s.grid&&s.width<=800&&s.height<=800),JSON.stringify(spriteSizes));
 const ownership=await page.evaluate(async()=>{
  const t=vf().__test,v=vf().__v2;await v.start({...v.configuration(),defender:'aegis',attacker:'xenohive',production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);
  v.kernels({lazyMaterial:true});
  for(const s of t.state().ships)s.alive=false;t.state().rounds.length=0;t.__save.syncRoster(t.state().ships);
  const a=t.spawn(0,'cruiser',69000,39000,false),b=t.spawn(0,'cruiser',71000,39000,false),material=a.model.mat.slice(),top=a.model.top.slice();
  const frame=a.model.blueprint.parts.find(p=>p.kind==='frame'),cs=a.model.cs,dx=(frame.x+.5-a.model.nx/2)*cs,dy=(frame.y+.5-a.model.ny/2)*cs,x=a.x+dx*Math.cos(a.angle)-dy*Math.sin(a.angle),y=a.y+dx*Math.sin(a.angle)+dy*Math.cos(a.angle);
  t.damageHull(a,x,y,1,1,0,'internal',1,{bypassShield:true});const shared=a.vox.mat===a.model.mat&&a.vox.top!==a.model.top;
  t.damageHull(a,x,y,1,1,0,'cut',1,{bypassShield:true});
  return{shared,changed:!!a.vox&&a.vox.mat!==a.model.mat,baseIntact:material.every((n,i)=>n===a.model.mat[i])&&top.every((n,i)=>n===a.model.top[i]),siblings:a.model===b.model&&!b.vox};
 });
 check('HP-only damage keeps owned heights and shared material',ownership.shared,JSON.stringify(ownership));check('Destruction copies material without damaging siblings',ownership.changed&&ownership.baseIntact&&ownership.siblings,JSON.stringify(ownership));
 const taskforces=await page.evaluate(async()=>{
  const t=vf().__test,v=vf().__v2;const clear=()=>{for(const s of t.state().ships)s.alive=false;t.state().rounds.length=0;t.__save.syncRoster(t.state().ships);t.refreshSpatialIndex();};
  await v.start({...v.configuration(),defender:'aegis',attacker:'machine',production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);clear();
  const groups=[],wings=[],cover=[],targets=[];
  for(let i=0;i<2;i++){const x=65000+i*5000,y=39000,g={id:90000+i,team:0,type:'bomber',members:[],x,y,commandSite:6};groups.push(g);t.state().groups.push(g);const b=t.spawn(0,'bomber',x,y,false,g),f=t.spawn(0,'fighter',x+90,y+80,false),enemy=t.spawn(1,'cruiser',x+500,y,false);b.objective=f.objective=6;b.target=enemy;wings.push(b);cover.push(f);targets.push(enemy);}
  t.refreshSpatialIndex();const plans=cover.map(f=>t.squadronPlan(f)),strikeLocal=plans.every((p,i)=>p?.wing.id===wings[i].id&&p.plan.targetId===targets[i].id)&&plans[0].plan!==plans[1].plan;
  cover[0].order={kind:'move',x:68000,y:39500};const manual=t.squadronPlan(cover[0])===null;cover[1].retreating=true;const withdrawal=t.squadronPlan(cover[1])===null;
  await v.start({...v.configuration(),defender:'machine',attacker:'aegis',production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);clear();
  const foundries=[],escorts=[],foes=[];for(let i=0;i<2;i++){const x=65000+i*6000,y=39000,f=t.spawn(0,'carrier',x,y,false),escort=t.spawn(0,'destroyer',x+150,y,false),foe=t.spawn(1,'cruiser',x+450,y,false);escort.escortId=f.id;escort.target=foe;foundries.push(f);escorts.push(escort);foes.push(foe);}
  t.refreshSpatialIndex();const circuits=escorts.map(s=>v.taskforces(s).circuit),circuitLocal=circuits.every((c,i)=>c?.foundry.id===foundries[i].id&&c.focus?.id===foes[i].id)&&circuits[0]!==circuits[1];escorts[0].order={kind:'move',x:69000,y:39000};
  return{strikeLocal,manual,withdrawal,circuitLocal,machineManual:v.taskforces(escorts[0]).circuit===null,leaders:plans.map(p=>p?.wing.id),foundries:circuits.map(c=>c?.foundry.id)};
 });
 check('Distant bomber groups retain independent leaders and launch plans',taskforces.strikeLocal,JSON.stringify(taskforces));check('Local foundries coordinate their own escorts and targets',taskforces.circuitLocal,JSON.stringify(taskforces));check('Manual orders and withdrawal override V2 coordination',taskforces.manual&&taskforces.withdrawal&&taskforces.machineManual);
 await page.evaluate(async()=>{const v=vf().__v2;await v.start({...v.configuration(),defender:'aegis',attacker:'xenohive',seed:79321,production:false,reinforceDefender:false,reinforceAttacker:false});vf().__test.pause(true);});// Keep enough survivors for the pagination gate after a real damaged battle.
 await page.evaluate(setupSwarmBattle,{ships:200});
 await page.evaluate(()=>{const t=vf().__test;t.step(600);t.__save.setScalars({...t.state(),seed:t.rngState(),id:Math.max(...t.state().ships.map(s=>s.id))+1,warWave:7});t.render();});
 const saved=await capture(),legacy=await page.evaluate(()=>{const t=vf().__test;return VFSaveCodec.encode(VFSaveCodec.capture(t.state(),{rng:t.rngState(),extras:t.__save.getExtra()}));});
 rows.push({save:{compactJSONBytes:JSON.stringify(saved).length,legacyJSONBytes:legacy.length,ships:saved.ships.length,rounds:saved.rounds.length,wrecks:saved.wrecks.length,damagePages:saved.ships.filter(s=>s.vox?.__hullDelta).length}});
 check('Compact format records real damage pages and live ordnance',saved.schema===2&&saved.ships.some(s=>s.vox?.__hullDelta)&&saved.rounds.length>0,JSON.stringify(rows.at(-1)));
 check('Compact JSON is smaller than legacy JSON on the same fight',JSON.stringify(saved).length<legacy.length,JSON.stringify(rows.at(-1)));
 await page.evaluate(()=>{vf().__test.step(180);vf().__test.render();});const control=await capture();
 await page.evaluate(()=>{document.getElementById('humanBeams').checked=false;document.getElementById('humanBeams').dispatchEvent(new Event('change'));});
 await page.evaluate(doc=>vf().__v2.load(doc),saved);check('Saved combat settings override later UI edits',await page.evaluate(()=>document.getElementById('humanBeams').checked));
 const scalar=await page.evaluate(()=>vf().__test.state().warWave);check('The live reinforcement wave resumes at the saved wave',scalar===7,'wave '+scalar);
 const sharing=await page.evaluate(()=>{const groups=new Map();for(const s of vf().__test.state().ships){const key=s.team+':'+s.type;const model=groups.get(key);if(model&&model!==s.model)return false;groups.set(key,s.model);}return true;});check('Loaded base hulls remain shared by faction and class',sharing);
 await page.evaluate(()=>{vf().__test.step(180);vf().__test.render();});const resumed=await capture(),mismatch=diff(control,resumed);
 rows.push({continuation:{control:hash(JSON.stringify(control)),resumed:hash(JSON.stringify(resumed)),difference:mismatch}});
 check('Compact load continues the complete committed battle identically',!mismatch,mismatch?JSON.stringify(mismatch).slice(0,700):hash(JSON.stringify(control)));
 const malformed=await page.evaluate(async()=>{
  const v=vf().__v2,doc=await v.capture(),checks=[];const before=VFSaveCodec.encode(doc);
  const mutations=[d=>d.schema=999,d=>d.ships[1].id=d.ships[0].id,d=>d.templates[Object.keys(d.templates)[0]].boundingRadius=-1,d=>{const sh=d.ships.find(s=>s.vox?.__hullDelta);sh.vox.chunks.mat=[[999999999,{__typed:'u8',base64:'AQ==',length:1}]];}];
  for(const mutate of mutations){const bad=JSON.parse(before);mutate(bad);let rejected=false;try{await v.load(bad);}catch{rejected=true;}checks.push({rejected,intact:VFSaveCodec.encode(await v.capture())===before});}return checks;
 });check('Invalid schemas, duplicate IDs, component geometry and damage ranges preserve the current battle',malformed.every(c=>c.rejected&&c.intact),JSON.stringify(malformed));
 await page.evaluate(()=>vf().__living.tab('fleet'));const roster=await page.evaluate(()=>{const v=vf().__v2;v.refreshRoster();const first=document.querySelector('#fleetRoster .vessel-row');first.focus();v.refreshRoster();const stable=first===document.activeElement;let pages=1;while(!document.getElementById('fleetNext').disabled){document.getElementById('fleetNext').click();pages++;}return{stable,pages,count:document.getElementById('fleetListCount').textContent,last:document.querySelector('#fleetRoster .vessel-row')?.dataset.shipId};});
 check('Fleet refresh preserves the focused vessel',roster.stable,JSON.stringify(roster));check('Registry pagination reaches ships beyond the old first-70 limit',roster.pages>2&&!!roster.last,JSON.stringify(roster));
 // Use real buttons, browser storage and the gzip worker, then resume the slot.
 await page.click('#v2Workspace');await page.click('#v2TabSaves');await page.type('#v2SaveName','Regression battle');await page.click('#v2SaveBattle');await page.waitForFunction(()=>!document.getElementById('v2Dialog').hasAttribute('aria-busy')&&document.getElementById('v2WorkStatus').textContent.includes('Battle saved'),{timeout:60000});
 check('Player save uses a compression worker and durable slot',await page.evaluate(()=>vf().__v2UI.compression().worker&&document.querySelectorAll('#v2SavedList .v2-save-card').length===1));
 await page.screenshot({path:path.join(os.tmpdir(),'vf043-saves-desktop.png')});
 // Exercise the actual downloaded file and file input, including a different
 // edition in between. The file's captured state is the round-trip reference.
 const downloads=await browser.target().createCDPSession();await downloads.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:downloadDir});
 await page.click('#v2Export');await page.waitForFunction(()=>!document.getElementById('v2Dialog').hasAttribute('aria-busy')&&document.getElementById('v2WorkStatus').textContent==='Battle exported.',{timeout:60000});
 let downloaded;const downloadDeadline=Date.now()+60000;while(!downloaded&&Date.now()<downloadDeadline){downloaded=fs.readdirSync(downloadDir).find(name=>name.endsWith('.vfb'));if(!downloaded)await new Promise(resolve=>setTimeout(resolve,100));}if(!downloaded)throw Error('Battle export did not download');
 const exportedFile=path.join(downloadDir,downloaded),exportBytes=fs.readFileSync(exportedFile),exportDocument=normalize(JSON.parse(gunzipSync(exportBytes).toString('utf8')));
 check('Export downloads a real gzip battle document',exportBytes[0]===31&&exportBytes[1]===139&&exportDocument.magic==='VF-SAVE'&&exportDocument.schema===2);
 await page.evaluate(async()=>{const v=vf().__v2;await v.start({...v.configuration(),edition:'v1',defender:'pirates',attacker:'aurora',seed:21});vf().__test.pause(true);});
 await (await page.$('#v2Import')).uploadFile(exportedFile);await page.waitForFunction(()=>!document.getElementById('v2Dialog').open,{timeout:60000});
 const imported=await capture(),importDifference=diff(exportDocument,imported);rows.push({exportImport:{gzipBytes:exportBytes.length,documentBytes:JSON.stringify(exportDocument).length,exported:hash(JSON.stringify(exportDocument)),imported:hash(JSON.stringify(imported)),difference:importDifference}});
 check('Import restores the entire exported battle after a different faction setup',!importDifference&&await page.evaluate(()=>vf().__test.state().paused),importDifference?JSON.stringify(importDifference).slice(0,700):hash(JSON.stringify(imported)));
 await page.click('#v2Workspace');await page.click('#v2TabSaves');const intactImport=await capture(),badFile=path.join(downloadDir,'corrupt.vfb');fs.writeFileSync(badFile,Buffer.from([31,139,8,0,42]));await (await page.$('#v2Import')).uploadFile(badFile);
 await page.waitForFunction(()=>!document.getElementById('v2Dialog').hasAttribute('aria-busy')&&document.getElementById('v2WorkStatus').dataset.error==='true',{timeout:60000});
 check('A corrupt file import leaves the full battle intact and reports the error',!diff(intactImport,await capture())&&await page.evaluate(()=>document.getElementById('v2Dialog').open&&document.getElementById('v2Import').value===''));
 await page.waitForSelector('#v2SavedList button');await page.click('#v2SavedList button');await page.waitForFunction(()=>!document.getElementById('v2Dialog').open);check('Resuming a saved slot restores a paused battle',await page.evaluate(()=>vf().__test.state().paused));
 await page.click('#v2Workspace');await page.click('#v2TabSetup');await page.type('#v2PresetName','Persistent V2 setup');await page.click('#v2SavePreset');await page.click('#v2TabWatch');await page.type('#v2BookmarkName','Concord view');await page.click('#v2Bookmark');check('Camera bookmarks are available without altering the simulation',await page.evaluate(()=>document.querySelectorAll('#v2Bookmarks .v2-bookmark').length===1));
 await page.click('#v2Close');await page.reload({waitUntil:'load'});await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));
 check('Edition and both selected factions persist on reload',await page.evaluate(()=>{const c=vf().__v2.configuration();return c.edition==='v3'&&c.defender==='aegis'&&c.attacker==='xenohive';}));
 await page.click('#v2Workspace');check('Named battle setups persist on reload',await page.evaluate(()=>[...document.getElementById('v2Preset').options].some(o=>o.textContent==='Persistent V2 setup')));
 await page.click('#v2TabSaves');await page.waitForSelector('#v2SavedList .v2-save-card');check('Saved battles persist across page reload',await page.evaluate(()=>document.querySelectorAll('#v2SavedList .v2-save-card').length===1));
 await page.click('#v2TabSetup');await page.setViewport({width:390,height:844});await page.screenshot({path:path.join(os.tmpdir(),'vf043-workspace-mobile.png')});
 const mobile=await page.evaluate(()=>{const d=document.getElementById('v2Dialog'),r=d.getBoundingClientRect(),body=d.querySelector('.v2-work-body');return{width:r.width,left:r.left,right:r.right,innerWidth,overflow:d.scrollWidth>d.clientWidth+1,dialog:d.open,scrollable:d.scrollHeight>d.clientHeight||!!body&&body.scrollHeight>body.clientHeight};});check('Mobile workspace fits horizontally and remains scrollable',mobile.left>=0&&mobile.right<=mobile.innerWidth&&!mobile.overflow&&mobile.scrollable,JSON.stringify(mobile));
 await page.keyboard.press('Escape');check('Escape closes the dialog and returns focus to its opener',await page.evaluate(()=>!document.getElementById('v2Dialog').open&&document.activeElement.id==='v2Workspace'));
 check('Zero page and console errors',errors.length===0,errors.join(' | '));summary('V2 player regress');
 const modules=Object.fromEntries(['03-main.js','05-save-codec.js','06-v2-core.js','07-v2-assets.js','08-v2-ui.js'].map(name=>[name,hash(fs.readFileSync(new URL('../modular/js/'+name,import.meta.url)))]));
 const bundleSHA256=process.env.VF_APP_PATH==='Voidfront_Ancients_Ascendant.html'?hash(fs.readFileSync(new URL('../Voidfront_Ancients_Ascendant.html',import.meta.url))):null;
 fs.writeFileSync(evidencePath(evidenceName),JSON.stringify({capturedAt:new Date().toISOString(),label:'software CPU/Canvas functional coverage; not hardware GPU',base:appUrl,bundleSHA256,browser:await browser.version(),args,modules,backends:await readBackendStatus(page),ownership,taskforces,malformed,roster,mobile,rows,errors,result:{fails:reporter.fails,skips:reporter.skips}},null,2)+'\n');
}finally{await browser.close();fs.rmSync(downloadDir,{recursive:true,force:true});}
applyExit();
