// Actual frozen Chrome worker versus the maintained numerical Node host.
// Node timing cannot qualify a presented-frame or reference-hardware budget.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createNodeSimulation} from './node_simulation.mjs';
import {ENGINE_ORACLE,verifyOracle,sourceManifest,sha256} from '../../engine_evidence.mjs';
import {createStaticServer} from '../../serve.mjs';
import {launchBrowser,openAppPage,gotoApp,waitAppReady} from '../../harness.mjs';
const out=path.resolve(process.env.VF_EVIDENCE_DIR||'_scratch/vf082/node-oracle'),root=path.resolve('_scratch/vf074/oracle');fs.mkdirSync(out,{recursive:true});
if(!fs.existsSync(path.join(root,'modular/index.html'))){fs.mkdirSync(root,{recursive:true});execFileSync('tar',['-x','-C',root],{input:execFileSync('git',['archive',ENGINE_ORACLE],{maxBuffer:100*1024*1024})});}verifyOracle(root);
const server=createStaticServer({root:path.join(root,'modular')});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const report={oracle:ENGINE_ORACLE,provenance:sourceManifest(),cases:[],complete:false,hardwareQualified:false};let browser,node;
const persist=()=>fs.writeFileSync(path.join(out,'node-oracle.json'),JSON.stringify(report,null,2)+'\n');
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const serial=v=>JSON.stringify(canonical(v));
function compare(expected,actual,label){const a=serial(expected),b=serial(actual);if(a!==b){fs.writeFileSync(path.join(out,'expected.json'),a);fs.writeFileSync(path.join(out,'actual.json'),b);throw Error(label+' differs from the complete frozen worker state; both saves retained.');}return sha256(a);}
try{
 ({browser}=await launchBrowser([],{protocolTimeout:300000}));const {page,errors}=await openAppPage(browser);await page.setViewport({width:1280,height:800});await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});await gotoApp(page,`http://127.0.0.1:${server.address().port}/?execution=sync`);await waitAppReady(page);
 const host=await page.evaluate(async()=>{const r=document.getElementById('space').getBoundingClientRect(),controls=Object.fromEntries([...document.querySelectorAll('[id]')].map(e=>[e.id,{value:e.value||'',checked:e.checked||false,options:e.options?[...e.options].map(o=>({value:o.value,textContent:o.textContent})):[]}]));globalThis.__nodeOracleWorker=await VFSimulationWorker.create({controls,viewport:{width:r.width,height:r.height},search:location.search});return{controls,viewport:{width:r.width,height:r.height},search:location.search,worker:__nodeOracleWorker.ready};});
 report.frozenWorker=host.worker;node=await createNodeSimulation(host);report.node=node.identity;persist();
 const catalog=await page.evaluate(()=>vf().__v3.factions().map(f=>({key:f.key,classes:f.classes}))),selected=process.env.VF_NODE_FACTIONS?.split(','),factions=selected?catalog.filter(f=>selected.includes(f.key)):catalog;
 for(let index=0;index<factions.length;index+=2){
  const a=factions[index],b=factions[index+1]||a;
  const config=await page.evaluate(({a,b})=>{const g=vf(),rules={...g.__v3.defaultRules(),format:3,physics:VFLivingPhysics.VERSION,systems:VFShipSystems.VERSION,components:true,catastrophe:VFDestruction.VERSION,weaponFeel:VFWeaponFeel.VERSION,fleetWarfare:VFFleetBalance.VERSION,effects:'effects-v4',stances:['balanced','balanced']};delete rules.hullEndurance;return{...g.__v3.configuration(),rules,map:'open-space',defender:a.key,attacker:b.key,seed:74074,production:false,reinforceDefender:false,reinforceAttacker:false,scene:{version:1,formation:'line',distance:1000,teams:[a,b].map(f=>f.classes.map(type=>({blueprint:g.__shipyard.presetForRules(f.key,type,rules),count:1})))}};},{a,b});
  const custom=index===0?await page.evaluate(config=>config.scene.teams.map(team=>{const bp=structuredClone(team.find(row=>row.blueprint.shipClass==='frigate').blueprint),weapon=bp.parts.find(p=>VFComponents.weapons[p.kind]);if(!weapon)throw Error('Custom fixture needs a weapon.');bp.name='Custom oracle '+bp.faction;weapon.rotation=((weapon.rotation||0)+2)%4;const valid=vf().__shipyard.validate(bp);if(!valid.valid)throw Error(valid.errors.join(' '));return bp;}),config):[];
  for(let team=0;team<custom.length;team++)config.scene.teams[team].push({blueprint:custom[team],count:1});
  const initial=await page.evaluate(async config=>{await vf().__v3.start(config);vf().__studio.pause(true);const save=await vf().__v3.capture();await __nodeOracleWorker.load(save);return{save,worker:await __nodeOracleWorker.capture()};},config);
  await node.load(initial.save);const row={factions:[a.key,b.key],designs:config.scene.teams.map(t=>t.length),customDesigns:custom.length,initialSHA256:compare(initial.worker,await node.capture(),a.key+'/'+b.key+' load'),checkpoints:[]};report.cases.push(row);persist();
  for(const ticks of [60,180]){
   const expected=await page.evaluate(async ticks=>{vf().__test.step(ticks);await __nodeOracleWorker.advance(ticks);await __nodeOracleWorker.snapshot();return __nodeOracleWorker.capture();},ticks);
   await node.advance(ticks);row.checkpoints.push({tick:expected.savedAt.tick,sha256:compare(expected,await node.capture(),a.key+'/'+b.key+' tick '+expected.savedAt.tick)});persist();
   if(ticks===60&&custom.length){
    const action=await page.evaluate(async()=>{const g=vf(),b=g.__test.state().ships.find(s=>s.alive&&s.team===0&&s.type==='frigate'),a={id:b.id,x:b.x,y:b.y,radius:b.r*.42};g.__test.select(a.id);g.__test.orderAt(a.x+250,a.y+150);g.__test.cutAt(a.x,a.y,a.radius);await __nodeOracleWorker.call('command','orderAt',[a.x+250,a.y+150],[a.id]);await __nodeOracleWorker.call('command','cutAt',[a.x,a.y,a.radius],[a.id]);return a;});
    await node.command('orderAt',[action.x+250,action.y+150],[action.id]);await node.command('cutAt',[action.x,action.y,action.radius],[action.id]);row.controlledDamage=action;
   }
  }
  const saved=await page.evaluate(()=>__nodeOracleWorker.capture());await node.load(saved);
  const restore=await page.evaluate(async saved=>{try{await __nodeOracleWorker.load(saved);return{ok:true};}catch(error){return{ok:false,message:error.message};}},saved);
  if(!restore.ok){assert.match(restore.message,/VF_SAVE_SCI_FI.*stingDartCannon.*Free Worlds mount/);row.inheritedFrozenRestoreFailure=restore.message;}
  const expected=await page.evaluate(async()=>{await __nodeOracleWorker.advance(60);await __nodeOracleWorker.snapshot();return __nodeOracleWorker.capture();});await node.advance(60);row.continuationSHA256=compare(expected,await node.capture(),a.key+'/'+b.key+' restore');row.status=await node.status();assert.equal(row.status.graphics.contextRequests,0);assert.deepEqual(row.status.graphics.operations,[]);row.exact=true;persist();console.log('PASS frozen Chrome/Node '+a.key+'/'+b.key+': complete load, firing, solver/RNG and restore'+(row.controlledDamage?', manual orders and splitting':'')+'.');
 }
 assert.deepEqual(errors,[]);report.errors=errors;report.designs=factions.reduce((n,f)=>n+f.classes.length,0);report.customDesigns=report.cases.reduce((n,c)=>n+c.customDesigns,0);report.complete=true;persist();
}catch(error){report.failure=error.stack;persist();throw error;}finally{await node?.close();await browser?.close();await new Promise(resolve=>server.close(resolve));}
