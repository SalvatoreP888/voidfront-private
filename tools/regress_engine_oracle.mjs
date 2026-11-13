// Independent frozen implementation, not merely candidate main/worker parity.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createStaticServer} from './serve.mjs';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl} from './harness.mjs';
import {ENGINE_ORACLE,sha256,sourceManifest,verifyOracle} from './engine_evidence.mjs';
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf074/oracle-parity',root=path.resolve('_scratch/vf074/oracle'),format=Number(process.env.VF_ORACLE_FORMAT||3);if(![1,2,3].includes(format))throw Error('Unknown oracle rules format.');
fs.mkdirSync(out,{recursive:true});
if(!fs.existsSync(path.join(root,'modular/index.html'))){fs.mkdirSync(root,{recursive:true});const archive=execFileSync('git',['archive',ENGINE_ORACLE],{maxBuffer:100*1024*1024});execFileSync('tar',['-x','-C',root],{input:archive});}
assert.equal(sha256(fs.readFileSync(path.join(root,'modular/js/03-main.js'))),JSON.parse(fs.readFileSync('tools/engine_baseline.json')).coreSHA256);
verifyOracle(root);
const server=createStaticServer({root:path.join(root,'modular')});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const {browser}=await launchBrowser([],{protocolTimeout:300000}),report={oracle:ENGINE_ORACLE,format,provenance:sourceManifest(),cases:[],errors:[],complete:false};
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const serial=v=>JSON.stringify(canonical(v));
const persist=()=>fs.writeFileSync(path.join(out,'oracle-parity.json'),JSON.stringify(report,null,2)+'\n');
function compare(expected,actual,label){if(serial(expected)!==serial(actual)){fs.writeFileSync(path.join(out,'expected.json'),JSON.stringify(expected));fs.writeFileSync(path.join(out,'actual.json'),JSON.stringify(actual));throw Error(label+' differs from frozen full state; saves retained in '+out);} }
try{
 const pages=[];
 for(const base of [`http://127.0.0.1:${server.address().port}/`,new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href]){
  const {page,errors}=await openAppPage(browser);await page.setViewport({width:1280,height:800});await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});const url=new URL(base);url.searchParams.set('execution','sync');if(process.env.VF_FLEET_TRANSPORT)url.searchParams.set('transport',process.env.VF_FLEET_TRANSPORT);await gotoApp(page,url.href);await waitAppReady(page);pages.push({page,errors});
 }
 const [baseline,candidate]=pages.map(p=>p.page);
 const catalog=await baseline.evaluate(()=>vf().__v3.factions().map(f=>({key:f.key,classes:f.classes})));
 const selected=process.env.VF_ORACLE_FACTIONS?.split(',');const factions=selected?catalog.filter(f=>selected.includes(f.key)):catalog;
 report.workerIdentities=[];
 for(const page of [baseline,candidate])report.workerIdentities.push(await page.evaluate(async()=>{const r=document.getElementById('space').getBoundingClientRect(),controls=Object.fromEntries([...document.querySelectorAll('[id]')].map(e=>[e.id,{value:e.value||'',checked:e.checked||false,options:e.options?[...e.options].map(o=>({value:o.value,textContent:o.textContent})):[]}]));globalThis.__engineOracleWorker=await VFSimulationWorker.create({controls,viewport:{width:r.width,height:r.height},search:location.search});return __engineOracleWorker.ready;}));
 const requestedTransport=process.env.VF_FLEET_TRANSPORT;
 if(requestedTransport)assert.equal(report.workerIdentities[1].transport,requestedTransport.startsWith('packet')?'packet-v3':requestedTransport,'The oracle must exercise the requested worker transport.');
 for(let index=0;index<factions.length;index+=2){
  const a=factions[index],b=factions[index+1]||a;
  const config=await baseline.evaluate(({a,b,format})=>{const g=vf(),rules={...g.__v3.defaultRules(),format};if(format===3){Object.assign(rules,{physics:VFLivingPhysics.VERSION,systems:VFShipSystems.VERSION,components:true,catastrophe:VFDestruction.VERSION,weaponFeel:VFWeaponFeel.VERSION,fleetWarfare:VFFleetBalance.VERSION,effects:'effects-v4',stances:['balanced','balanced']});delete rules.hullEndurance;}if(format<3){delete rules.fleetWarfare;delete rules.stances;rules.effects=format===2?'effects-v3':'effects-v2';if(format===1){delete rules.weaponFeel;delete rules.hullEndurance;}else{rules.weaponFeel='weapon-feel-v1';rules.hullEndurance='progressive-hull-v1';}}return{...g.__v3.configuration(),rules,map:'open-space',defender:a.key,attacker:b.key,seed:74074,production:false,reinforceDefender:false,reinforceAttacker:false,scene:{version:1,formation:'line',distance:1000,teams:[a,b].map(f=>f.classes.map(type=>({blueprint:g.__shipyard.presetForRules(f.key,type,rules),count:1})))}};},{a,b,format});
  const playerDesigns=format===3&&index===0?await baseline.evaluate(config=>config.scene.teams.map(team=>{
   const blueprint=structuredClone(team.find(row=>row.blueprint.shipClass==='frigate').blueprint),weapon=blueprint.parts.find(part=>VFComponents.weapons[part.kind]);
   if(!weapon)throw Error('Player fixture requires an installed weapon.');blueprint.name='Custom oracle '+blueprint.faction;weapon.rotation=((weapon.rotation||0)+2)%4;
   const valid=vf().__shipyard.validate(blueprint);if(!valid.valid)throw Error(valid.errors.join(' '));return blueprint;
  }),config):[];
  for(let team=0;team<playerDesigns.length;team++)config.scene.teams[team].push({blueprint:playerDesigns[team],count:1});
  const initial=[];for(const page of [baseline,candidate])initial.push(await page.evaluate(async config=>{await vf().__v3.start(config);vf().__studio.pause(true);return vf().__v3.capture();},config));
  compare(initial[0],initial[1],a.key+'/'+b.key+' initialization');
  for(const page of [baseline,candidate])await page.evaluate(save=>__engineOracleWorker.load(save),initial[0]);
  const row={factions:[a.key,b.key],designs:config.scene.teams.map(t=>t.length),playerDesigns,checkpoints:[]};report.cases.push(row);
  for(const ticks of [60,180]){
   const expected=await baseline.evaluate(async ticks=>{vf().__test.step(ticks);await __engineOracleWorker.advance(ticks);await __engineOracleWorker.snapshot();return{main:await vf().__v3.capture(),worker:await __engineOracleWorker.capture()};},ticks);
   const actual=await candidate.evaluate(async ticks=>{vf().__test.step(ticks);await __engineOracleWorker.advance(ticks);await __engineOracleWorker.snapshot();return{main:await vf().__v3.capture(),worker:await __engineOracleWorker.capture()};},ticks);
   compare(expected.main,actual.main,a.key+'/'+b.key+' main');compare(expected.worker,actual.worker,a.key+'/'+b.key+' worker');
   const mainHash=sha256(serial(expected.main)),workerHash=sha256(serial(expected.worker));if(mainHash!==workerHash){assert(format<3,'Format-3 main/worker must match the same complete future.');row.inheritedFreshRestoreDifference=true;}
   row.checkpoints.push({tick:expected.main.savedAt.tick,sha256:mainHash,workerSHA256:workerHash});persist();
   if(ticks===60&&playerDesigns.length){
    const action=await baseline.evaluate(()=>{const b=vf().__test.state().ships.find(b=>b.alive&&b.team===0&&b.type==='frigate');return{id:b.id,x:b.x,y:b.y,radius:b.r*.42};});
    for(const page of [baseline,candidate])await page.evaluate(async a=>{const g=vf();g.__test.select(a.id);g.__test.orderAt(a.x+250,a.y+150);g.__test.cutAt(a.x,a.y,a.radius);await __engineOracleWorker.call('command','orderAt',[a.x+250,a.y+150],[a.id]);await __engineOracleWorker.call('command','cutAt',[a.x,a.y,a.radius],[a.id]);},action);
    row.controlledDamage=action;
   }
  }
  const save=await baseline.evaluate(()=>vf().__v3.capture());
  const restored=[];for(const page of [baseline,candidate])restored.push(await page.evaluate(async save=>{try{await vf().__v3.load(save);return{ok:true};}catch(e){return{ok:false,message:e.message};}},save));
  const frozenWorkerRestore=await baseline.evaluate(async save=>{try{await __engineOracleWorker.load(save);return{ok:true};}catch(e){return{ok:false,message:e.message};}},save);
  const workerRestore=await candidate.evaluate(async save=>{try{await __engineOracleWorker.load(save);return{ok:true};}catch(e){return{ok:false,message:e.message};}},save);
  if(restored[0].ok){assert.deepEqual(restored[1],restored[0]);assert.deepEqual(workerRestore,frozenWorkerRestore);}
  else{assert.match(restored[0].message,/VF_SAVE_SCI_FI.*stingDartCannon.*Free Worlds mount/);assert(restored[1].ok&&workerRestore.ok,'The diagnosed inherited salvo-validation rejection is repaired.');row.inheritedRestoreFailure=restored[0].message;row.fixedInheritedRestore=true;fs.writeFileSync(path.join(out,'inherited-'+a.key+'-'+b.key+'.json'),JSON.stringify(save));console.log('FIXED inherited frozen restore rejection: '+row.inheritedRestoreFailure);}
  const resumed=await baseline.evaluate(async()=>{vf().__test.step(60);await __engineOracleWorker.advance(60);await __engineOracleWorker.snapshot();return{main:await vf().__v3.capture(),worker:await __engineOracleWorker.capture()};});
  const continued=await candidate.evaluate(async()=>{vf().__test.step(60);await __engineOracleWorker.advance(60);await __engineOracleWorker.snapshot();return{main:await vf().__v3.capture(),worker:await __engineOracleWorker.capture()};});
  compare(resumed.main,continued.main,a.key+'/'+b.key+' restored main');compare(resumed.worker,continued.worker,a.key+'/'+b.key+' restored worker');
  row.continuationSHA256=sha256(serial(resumed.main));row.workerContinuationSHA256=sha256(serial(resumed.worker));row.exact=true;row.restoreExact=true;if(row.inheritedFreshRestoreDifference)console.log('INHERITED legacy fresh/restore difference: '+a.key+'/'+b.key+'; each candidate runtime matches its frozen counterpart.');persist();console.log('PASS frozen oracle '+a.key+'/'+b.key+' ('+row.designs.join('+')+' designs): main, worker, publication and restore'+(row.fixedInheritedRestore?' (fixed inherited validator; compared to uninterrupted oracle)':''));
 }
 for(const p of pages)report.errors.push(...p.errors);assert.deepEqual(report.errors,[]);report.designs=factions.reduce((n,f)=>n+f.classes.length,0);report.customDesigns=report.cases.reduce((n,row)=>n+row.playerDesigns.length,0);report.complete=true;persist();
}catch(error){report.failure=error.stack;persist();throw error;}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
