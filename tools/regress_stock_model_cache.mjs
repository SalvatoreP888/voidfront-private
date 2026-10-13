// Stock models must follow the requested combat/arsenal rules across resets.
// Keep all reset transitions ahead of load checks so loading cannot clear the
// cache and conceal reuse of a model from the previous rule configuration.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';

const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter();
const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
const output=process.env.VF_STOCK_MODEL_CACHE_REPORT||path.join(process.env.VF_EVIDENCE_DIR||os.tmpdir(),process.env.VF_EVIDENCE_NAME||'vf059-stock-model-cache.json');
const evidence={label:'software CPU/Canvas stock model rule transitions',url,args,checks:[],cases:[],errors};
const check=(name,pass,detail)=>{reporter.check(name,pass,detail?JSON.stringify(detail):'');evidence.checks.push({name,pass,detail});};
let completed=false,fatalError=null;
try{
 await page.setViewport({width:1280,height:800});await gotoApp(page,url);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 const result=await page.evaluate(async()=>{
  const t=vf().__test,v=vf().__v3,C=VFComponents,Combat=VFCombatRefinement;
  const norm=x=>Array.isArray(x)?x.map(norm):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>k!=='_staticMark').map(k=>[k,norm(x[k])])):x;
  const digest=async doc=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(norm(doc)))))).map(n=>n.toString(16).padStart(2,'0')).join('');
  const start=async classic=>{await v.start({...v.configuration(),edition:'v3',defender:'aegis',attacker:'xenohive',seed:59059,production:false,reinforceDefender:false,reinforceAttacker:false,rules:{...v.defaultRules(),...(classic?{armaments:'classic',combat:'classic'}:{})}});t.pause(true);};
  const initialModels=new Map(),cases=[],saves=[];
  const inspect=(armaments,combat)=>{
   const rules=v.rules(),models=new Map(),issues=[];
   for(const s of t.state().ships)if(s.alive){
    const key=s.team+':'+s.type;if(models.has(key))continue;models.set(key,s.model);
    let expected=C.preset(s.factionKey,s.type,VF2Assets);if(v.rules().hullDesigns===C.HULL_DESIGNS_VERSION)expected=C.redesign(expected);if(armaments)expected=C.refit(expected);if(combat)expected=Combat.reinforceBlueprint(expected,C);if(v.rules().fighterBlasters===C.FIGHTER_BLASTERS_VERSION)expected=C.fighterRefit(expected);
    const actual=s.model.blueprint,weaponKinds=actual.parts.filter(p=>C.weapons[p.kind]).map(p=>p.kind),expectedWeapons=expected.parts.filter(p=>C.weapons[p.kind]).map(p=>p.kind);
    if(actual.id!==expected.id||s.modelKey!==s.team+':'+expected.id||JSON.stringify(actual.parts)!==JSON.stringify(expected.parts)||JSON.stringify(weaponKinds)!==JSON.stringify(expectedWeapons))issues.push({team:s.team,faction:s.factionKey,type:s.type,model:s.modelKey,expectedModel:s.team+':'+expected.id,weaponKinds,expectedWeapons});
   }
   return{models,summary:{modelCount:models.size,teams:[0,1].map(team=>t.state().ships.filter(s=>s.alive&&s.team===team).length),marker:rules.armaments||null,combatMarker:rules.combat||null,requestedArmaments:armaments,requestedCombat:combat,markerMatches:(rules.armaments===C.REFIT_VERSION)===armaments&&(rules.combat===Combat.VERSION)===combat,issues}};
  };
  const sample=async(label,armaments,combat,remember=false,expectReuse=false)=>{
   t.pause(true);const {models,summary}=inspect(armaments,combat);
   if(remember)for(const[key,model]of models)initialModels.set(key,model);
   const reused=expectReuse?[...models].every(([key,model])=>initialModels.get(key)===model):null;
   t.state().options.shakes=false;t.step(60);const saved=await v.capture();t.step(60);
   const row={label,...summary,reused,control:await digest(await v.capture()),finite:t.invariants().finite,roster:t.rosterAudit().mismatches};cases.push(row);saves.push(saved);
  };
  await start(false);await sample('Refitted new battle',true,true,true);
  t.resetWithArmaments(false);await sample('Refitted to classic reset',false,true);
  t.resetWithArmaments(true);await sample('Classic to refitted reset',true,true,false,true);
  await start(true);await sample('Classic arsenal and combat new battle',false,false);
  document.getElementById('reset').click();await sample('Classic new battle to ordinary reset',true,true);
  // Compare every authoritative captured field, including ordered actors,
  // projectiles, damage and reuse state; only derived _staticMark is excluded.
  for(let i=0;i<cases.length;i++){await v.load(saves[i]);t.pause(true);t.step(60);cases[i].replay=await digest(await v.capture());}
  return{cases};
 });
 evidence.cases=result.cases;
 for(const row of result.cases){
  check(row.label+': actual stock models and weapon kinds match requested rules',row.markerMatches&&row.modelCount>=10&&row.teams.every(n=>n>0)&&row.issues.length===0,{marker:row.marker,combatMarker:row.combatMarker,modelCount:row.modelCount,issues:row.issues});
  if(row.reused!==null)check(row.label+': returning to the same rules reuses the correct stock models',row.reused);
  check(row.label+': exact complete save continuation',row.control===row.replay,{control:row.control,replay:row.replay});
  check(row.label+': finite physics and complete roster',row.finite&&row.roster.length===0,row.roster);
 }
 const editions=await page.evaluate(async()=>{
  const v=vf().__v3,t=vf().__test,C=VFComponents,seen=[];
  for(const edition of ['v3','v2','v3']){await v.start({...v.configuration(),edition,defender:'aegis',attacker:'machine',seed:79321,production:false,reinforceDefender:false,reinforceAttacker:false,rules:v.defaultRules()});t.pause(true);
   const actual=t.state().ships.find(s=>s.alive&&s.type==='fighter'&&s.team===0);let expected=C.preset('aegis','fighter',VF2Assets);if(v.rules().hullDesigns===C.HULL_DESIGNS_VERSION)expected=C.redesign(expected);expected=C.refit(expected);expected=VFCombatRefinement.reinforceBlueprint(expected,C);if(v.rules().fighterBlasters===C.FIGHTER_BLASTERS_VERSION)expected=C.fighterRefit(expected);seen.push({requested:edition,effective:v.configuration().edition,id:actual.model.blueprint.id,expected:expected.id});}
  return seen;
 });check('Normalized edition requests reuse only the effective edition’s correct physical templates',editions.every(r=>r.id===r.expected),editions);
 check('No browser or console errors',errors.length===0,errors);reporter.summary('Stock model cache rule transitions (software CPU/Canvas)');completed=true;
}catch(error){fatalError=String(error);throw error;
}finally{
 evidence.result={completed,fatalError,fails:reporter.fails,skips:reporter.skips};fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(evidence,null,2)+'\n');await browser.close();
}
reporter.applyExit();
