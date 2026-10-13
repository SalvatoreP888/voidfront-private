import fs from 'node:fs';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,readBackendStatus} from './harness.mjs';
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),checks=[];
const check=(name,pass,detail)=>{checks.push({name,pass:!!pass,detail});console.log((pass?'PASS ':'FAIL ')+name);};
const directory=process.env.VF_EVIDENCE_DIR||'_scratch/vf065';fs.mkdirSync(directory,{recursive:true});
const sources=()=>{const manifest=JSON.parse(fs.readFileSync('tools/build_manifest.json','utf8'));return Object.fromEntries([...Object.keys(manifest.inputs),manifest.output.path].map(p=>[p,crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')]));};
const initialSources=sources(),url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
try{
 await gotoApp(page,url);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 const keys=await page.evaluate(()=>vf().__v3.factions().filter(f=>f.classes.includes('fighter')).map(f=>f.key));
 for(const key of keys){
  const result=await page.evaluate(async key=>{
   const g=vf(),v=g.__v3,t=g.__test,C=VFComponents;
   await v.start({...v.configuration(),defender:key,attacker:'aegis',seed:66001,production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:v.defaultRules()});t.pause(true);
   const st=t.state();for(const s of st.ships)s.alive=false;for(const k of ['rounds','wrecks','chips','pending','rocks','statics'])st[k].length=0;t.__save.syncRoster(st.ships);
   const s=t.spawn(0,'fighter',71000,31000,false),target=t.spawn(1,'bomber',71240,31000,false);
   for(const b of [s,target]){b.warp=0;b.homeStart=null;b.departAt=0;b.systemId=1;b.angle=b.turret=0;b.scan=b.reload=b.aiNext=b.launch=9999;b.order={kind:'hold',x:b.x,y:b.y};b.vx=b.vy=b.driveOmega=b.impactSpin=0;}
   target.target=null;target.arsenal=target.extraArsenal=target.interceptor=null;target.shield=target.shieldCap=target.shieldRegen=0;target.shieldBanks=null;for(const m of target.componentState.mounts)if(m)m.cooldown=9999;s.target=target;
   const before=target.hp,reserve=s.catastrophe.magazines.reduce((n,m)=>n+m.reserve,0),rounds=[],times=[];let shots=0;t.refreshSpatialIndex();const beforeMomentum={x:s.bodyMass*s.vx,y:s.bodyMass*s.vy};t.updateComponentWeapons();const emitted=st.rounds.filter(p=>p.source===s.id),momentumError=Math.hypot(s.bodyMass*s.vx+emitted.reduce((n,p)=>n+p.mass*p.vx,0)-beforeMomentum.x,s.bodyMass*s.vy+emitted.reduce((n,p)=>n+p.mass*p.vy,0)-beforeMomentum.y);shots=s.componentState.shots;if(shots)times.push(t.state().sim);
   for(let i=0;i<180;i++){t.step(1);if(s.componentState.shots>shots){shots=s.componentState.shots;times.push(t.state().sim);}for(const p of st.rounds)if(p.source===s.id)rounds.push({kind:p.kind,damage:p.damage,mass:p.mass,blast:p.blastRadius,guide:!!(p.sciFiGuide||p.seeker),beam:!!p.weapon?.beam});}
   return{key,momentumError,rules:v.rules(),parts:s.model.blueprint.parts.filter(p=>C.weapons[p.kind]).map(p=>p.kind),implicit:!!(s.arsenal||s.extraArsenal||s.interceptor),beam:s.componentState.mounts.some(m=>m?.beam),shots,times,rounds,hpBefore:before,hpAfter:target.hp,ammoSpent:reserve-s.catastrophe.magazines.reduce((n,m)=>n+m.reserve,0),finite:t.invariants().finite};
  },key);
  check(key+': exactly one physical blaster and no native beam/missile arsenal',result.parts.length===1&&result.parts[0]==='fighterBlaster'&&!result.implicit&&!result.beam,result);
  check(key+': actual low-damage, unguided, finite-ammo shots hit physical targets',result.shots>0&&result.shots<=6&&result.hpAfter<result.hpBefore&&result.ammoSpent===result.shots&&result.rounds.length>0&&result.rounds.every(p=>p.kind==='autocannon'&&p.damage<=4&&p.mass===.005&&!p.blast&&!p.guide&&!p.beam)&&result.finite,result);
  check(key+': real physical launch conserves linear momentum',result.momentumError<1e-8,result.momentumError);
  check(key+': slower real cadence and saved rule marker',result.times.every((t,i)=>!i||t-result.times[i-1]>=.59)&&result.rules.fighterBlasters==='fighter-blasters-v1',result.times);
 }
 for(const key of keys){
  const row=await page.evaluate(async key=>{
   const g=vf(),v=g.__v3,t=g.__test;const faction=v.factions().find(f=>f.key===key);if(!faction.classes.includes('carrier'))return{skip:true};
   await v.start({...v.configuration(),defender:key,attacker:key,seed:66002,production:true,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:v.defaultRules()});t.pause(true);
   const st=t.state();for(const b of st.ships)b.alive=false;for(const k of ['rounds','wrecks','chips','pending','rocks','statics'])st[k].length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
   const carrier=t.spawn(0,'carrier',68000,42000,false);carrier.warp=0;carrier.homeStart=null;carrier.departAt=0;carrier.launch=0;carrier.scan=carrier.reload=carrier.aiNext=9999;carrier.order={kind:'hold',x:carrier.x,y:carrier.y};t.refreshSpatialIndex();t.step(120);
   return{children:st.ships.filter(b=>b.escortId===carrier.id).map(b=>({type:b.type,parts:b.model.blueprint.parts.filter(p=>VFComponents.weapons[p.kind]).map(p=>p.kind),implicit:!!(b.interceptor||b.arsenal||b.extraArsenal)})),finite:t.invariants().finite};
  },key);
  if(!row.skip)check(key+': real carrier production launches blaster-only fighters',row.children.length>0&&row.children.every(b=>b.type==='fighter'&&b.parts.length===1&&b.parts[0]==='fighterBlaster'&&!b.implicit)&&row.finite,row);
 }
 for(const key of keys){
  const row=await page.evaluate(async key=>{
   const g=vf(),v=g.__v3,t=g.__test;await v.start({...v.configuration(),defender:key,attacker:'aegis',seed:66004,production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:v.defaultRules()});t.pause(true);
   const st=t.state();for(const b of st.ships)b.alive=false;for(const k of ['rounds','wrecks','chips','pending','rocks','statics'])st[k].length=0;t.__save.syncRoster(st.ships);
   const s=t.spawn(0,'fighter',71000,31000,false),enemy=t.spawn(1,'frigate',71800,31000,false);
   for(const b of [s,enemy]){b.warp=0;b.homeStart=null;b.departAt=0;b.systemId=1;b.angle=b.turret=0;b.vx=b.vy=0;b.launch=9999;}
   enemy.scan=enemy.reload=enemy.aiNext=9999;enemy.target=null;enemy.arsenal=enemy.extraArsenal=enemy.interceptor=null;enemy.order={kind:'hold',x:enemy.x,y:enemy.y};for(const m of enemy.componentState.mounts)if(m)m.cooldown=9999;s.target=enemy;s.order=null;t.refreshSpatialIndex();t.step(600);
   return{shots:s.componentState.shots,distance:Math.hypot(s.x-enemy.x,s.y-enemy.y),configuredRange:s.d.range,actualRange:VFComponents.weapons.fighterBlaster.range,finite:t.invariants().finite};
  },key);
  check(key+': autonomous fighter closes and fires its shorter-ranged blaster',row.shots>0&&row.finite,row);
 }
 const custom=await page.evaluate(async()=>{
  const g=vf(),v=g.__v3,t=g.__test,C=VFComponents;await v.start({...v.configuration(),defender:'aegis',attacker:'aegis',seed:66003,production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:v.defaultRules()});t.pause(true);
  const forbidden=C.preset('aegis','bomber',VF2Assets);forbidden.shipClass='fighter';const deployed=await g.__shipyard.deploy(forbidden,0,1),s=t.state().ships.find(s=>s.id===deployed.ids[0]);
  return{parts:s.model.blueprint.parts.filter(p=>C.weapons[p.kind]).map(p=>p.kind),implicit:!!(s.interceptor||s.arsenal||s.extraArsenal),originalKinds:forbidden.parts.filter(p=>C.weapons[p.kind]).map(p=>p.kind)};
 });
 check('Imported/custom fighter weapons are physically refitted before deployment',custom.parts.length===1&&custom.parts[0]==='fighterBlaster'&&!custom.implicit,custom);
 const saved=await page.evaluate(async()=>{const g=vf(),v=g.__v3,t=g.__test;const checkpoint=await v.capture();const first=JSON.stringify(checkpoint);t.step(120);const control=await v.capture();await v.load(JSON.parse(first));t.pause(true);const atLoad=await v.capture();t.step(120);const replay=await v.capture();const ordered=x=>Array.isArray(x)?x.map(ordered):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>k!=='_staticMark').map(k=>[k,ordered(x[k])])):x;const canon=x=>JSON.stringify(ordered(x));return{rules:v.rules(),atLoad:canon(checkpoint)===canon(atLoad),future:canon(control)===canon(replay),checkpoint:first,atLoadDocument:JSON.stringify(atLoad),control:JSON.stringify(control),replay:JSON.stringify(replay)};});
 check('Marked complete saved state and 120-tick future restore exactly',saved.atLoad&&saved.future&&saved.rules.fighterBlasters==='fighter-blasters-v1',saved);
 const rejection=await page.evaluate(async()=>{
  const g=vf(),v=g.__v3,t=g.__test;const before=JSON.stringify(await v.capture()),bad=JSON.parse(before);bad.globals.extras.v2.fighterBlasters='fighter-blasters-v2';bad.globals.extras.player.rules.fighterBlasters='fighter-blasters-v2';let rejected=false,reason='';
  try{await v.load(bad);}catch(e){rejected=true;reason=String(e);}
  const ordered=x=>Array.isArray(x)?x.map(ordered):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>k!=='_staticMark').map(k=>[k,ordered(x[k])])):x;
  return{rejected,reason,unchanged:JSON.stringify(ordered(JSON.parse(before)))===JSON.stringify(ordered(await v.capture()))};
 });
 check('Unknown blaster save markers are rejected without replacing the active world',rejection.rejected&&rejection.unchanged,rejection);
 await page.evaluate(()=>{vf().__shipyardUI.open({blueprint:vf().__shipyard.preset('freeworlds','fighter')});[...document.querySelectorAll('#yardCategories button')].find(b=>b.textContent==='Weapons').click();});
 const parts=await page.evaluate(()=>[...document.querySelectorAll('#yardParts button')].map(b=>b.dataset.kind));check('Fighter editor offers only the actual permitted blaster',parts.length===1&&parts[0]==='fighterBlaster',parts);
 check('No browser or console errors',errors.length===0,errors);
 const finalSources=sources();check('Application stayed frozen throughout targeted browser checks',JSON.stringify(initialSources)===JSON.stringify(finalSources),finalSources);
 const report={url,args,browser:await browser.version(),backend:await readBackendStatus(page),checks,errors,initialSources,finalSources};fs.writeFileSync(directory+'/'+(process.env.VF_EVIDENCE_NAME||'fighter-blasters.json'),JSON.stringify(report,null,2)+'\n');
 if(checks.some(c=>!c.pass))process.exitCode=1;
}finally{await browser.close();}
