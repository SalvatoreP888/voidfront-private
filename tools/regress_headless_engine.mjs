// Native worker correctness, not a browser/FPS or cross-V8 equivalence claim.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';
import {createHeadlessEngine} from './headless_engine.mjs';import {prepareFleetBattle} from './fleet_warfare_fixture.mjs';import {sourceManifest,verifyRevision,sha256} from './engine_evidence.mjs';
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf094/native-regression',baseline='e3a7d43d4a4d47ebe5c1c900ce222573e3b512dd',reference=path.resolve('_scratch/vf094/reference');fs.mkdirSync(out,{recursive:true});
if(!fs.existsSync(reference)){fs.mkdirSync(reference,{recursive:true});const manifest=JSON.parse(execFileSync('git',['show',baseline+':tools/build_manifest.json'],{encoding:'utf8',maxBuffer:8*1024*1024}));const archive=execFileSync('git',['archive',baseline,...Object.keys(manifest.inputs),manifest.output.path,'tools/build_manifest.json'],{maxBuffer:128*1024*1024});execFileSync('tar',['-xf','-','-C',reference],{input:archive});}
const control=verifyRevision(baseline,reference),report={baseline,control,provenance:sourceManifest(),harnessSHA256:sha256(fs.readFileSync(new URL(import.meta.url))),helperSHA256:sha256(fs.readFileSync('tools/headless_engine.mjs')),cases:[],roster:[],complete:false,qualification:{browser:false,referenceHardware:false,fps:false,note:'Each source runs on the same Node/V8 runtime. This does not replace browser oracle checks.'}};
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v,serial=v=>JSON.stringify(canonical(v)),digest=v=>sha256(serial(v)),persist=()=>fs.writeFileSync(path.join(out,'headless.json'),JSON.stringify(report,null,2)+'\n');
async function compare(a,b,label){const [x,y]=await Promise.all([a.capture(),b.capture()]);if(serial(x)!==serial(y)){fs.writeFileSync(path.join(out,'expected.json'),JSON.stringify(x));fs.writeFileSync(path.join(out,'actual.json'),JSON.stringify(y));throw Error(label+' full save/RNG/solver mismatch');}return{save:x,sha256:digest(x)};}
async function pair(search){const a=await createHeadlessEngine({root:reference,referenceSurface:true,search});try{const b=await createHeadlessEngine({search});return[a,b];}catch(error){await a.dispose();throw error;}}
let engines=[];
try{
 for(const transport of ['legacy','projectile-visual-v1']){
  engines=await pair('?execution=sync&transport='+transport+'&projectileView=trusted-v1');const [a,b]=engines,row={transport,identities:engines.map(e=>e.identity),checkpoints:[]};report.cases.push(row);persist();
  for(const e of engines){assert.deepEqual(await e.evaluate(()=>({document:typeof document,canvas:typeof OffscreenCanvas})),{document:'undefined',canvas:'undefined'});assert.equal(e.ready.documentAvailable,false);const fixture=await e.evaluate(prepareFleetBattle,1024);assert.equal(fixture.ships,1024);row.fixture=fixture;}
  await compare(a,b,'initial '+transport);
  for(const n of [30,30,60]){
   for(const e of engines)await e.advance(n);const {save,sha256:hash}=await compare(a,b,transport+' tick '+(await a.barrier()).tick);
   const views=[];for(const e of engines){const state=await e.snapshot(),invariants=await e.call('invariants');assert(invariants.finite&&invariants.projectileDrift<1e-9);views.push({tick:state.tick,ships:state.ships.map(s=>[s.id,s.x,s.y,s.vx,s.vy,s.angle]),rounds:state.projectileVisuals?state.projectileVisuals.count():state.rounds.length});}
   assert.deepEqual(views[1],views[0]);assert(views[0].rounds>200);row.checkpoints.push({tick:views[0].tick,rounds:views[0].rounds,sha256:hash});if(views[0].tick===60)await b.load(save);persist();
  }
  const state=await b.snapshot(),id=state.ships.find(s=>s.alive).id;for(const e of engines)await e.call('command','issueHold',[[id]]);await compare(a,b,'manual order');assert.deepEqual(await b.inspect(id),await a.inspect(id));
  const before=await b.capture();await assert.rejects(b.load({...before,schema:999}));assert.equal(serial(await b.capture()),serial(before),'Rejected load is atomic.');
  for(const e of engines){const start=(await e.barrier()).tick;const [first,second,barrier]=await Promise.all([e.advance(1),e.advance(2),e.barrier()]);assert.equal(first.tick,start+1);assert.equal(second.tick,start+3);assert.equal(barrier.tick,start+3);assert.deepEqual(e.errors,[]);}await compare(a,b,'ordered steps and barrier');row.commandsAndRejectionExact=true;
  for(const e of engines){await e.dispose();assert.equal(e.activeWorkers(),0);}engines=[];persist();console.log('PASS native '+transport+' paid1024, save/load, views, commands, inspector and worker disposal');
 }
 engines=await pair('?execution=sync');const [a,b]=engines;
 const factions=await a.evaluate(()=>vf().__v3.factions().map(f=>({key:f.key,classes:f.classes})));
 for(const format of [3,1,2]){
  const selected=format===3?factions:factions.filter(f=>['aegis','machine'].includes(f.key));
  for(let i=0;i<selected.length;i+=2){const left=selected[i],right=selected[i+1]||left;
   const config=await a.evaluate(({left,right,format})=>{const g=vf(),rules={...g.__v3.defaultRules(),format};if(format===3){Object.assign(rules,{physics:VFLivingPhysics.VERSION,systems:VFShipSystems.VERSION,components:true,catastrophe:VFDestruction.VERSION,weaponFeel:VFWeaponFeel.VERSION,fleetWarfare:VFFleetBalance.VERSION,effects:'effects-v4',stances:['balanced','balanced']});delete rules.hullEndurance;}else{delete rules.fleetWarfare;delete rules.stances;rules.effects=format===2?'effects-v3':'effects-v2';if(format===1){delete rules.weaponFeel;delete rules.hullEndurance;}else{rules.weaponFeel='weapon-feel-v1';rules.hullEndurance='progressive-hull-v1';}}return{...g.__v3.configuration(),rules,map:'open-space',defender:left.key,attacker:right.key,seed:74074,production:false,reinforceDefender:false,reinforceAttacker:false,scene:{version:1,formation:'line',distance:1000,teams:[left,right].map(f=>f.classes.map(type=>({blueprint:g.__shipyard.presetForRules(f.key,type,rules),count:1})))}};},{left,right,format});
   let playerDesigns=0;
   if(format===3&&i===0){
    const players=await a.evaluate(config=>config.scene.teams.map(team=>{const bp=structuredClone(team.find(row=>row.blueprint.shipClass==='frigate').blueprint),weapon=bp.parts.find(p=>VFComponents.weapons[p.kind]);bp.name='Native player '+bp.faction;weapon.rotation=((weapon.rotation||0)+2)%4;const report=vf().__shipyard.validate(bp);if(!report.valid)throw Error(report.errors.join(' '));return bp;}),config);
    for(let side=0;side<players.length;side++)config.scene.teams[side].push({blueprint:players[side],count:1});playerDesigns=players.length;
   }
   for(const e of engines)await e.start(config);await compare(a,b,'roster initial');for(const e of engines)await e.advance(120);const middle=await compare(a,b,'roster middle');await b.load(middle.save);if(format===2)await a.load(middle.save);for(const e of engines)await e.advance(120);const final=await compare(a,b,'roster continued');report.roster.push({format,factions:[left.key,right.key],designs:config.scene.teams.map(t=>t.length),playerDesigns,baselineAlsoRestored:format===2,inheritedLegacyRestoreScope:format===2?'Compare matched restored frozen/candidate hosts; frozen engine also diverges from its uninterrupted future.':null,ticks:240,sha256:final.sha256});persist();console.log('PASS native format'+format+' '+left.key+'/'+right.key);
  }
 }
 for(const e of engines){await e.dispose();assert.equal(e.activeWorkers(),0);}engines=[];report.complete=true;persist();
}catch(error){report.failure=error.stack;persist();throw error;}finally{for(const e of engines)await e.dispose();}
