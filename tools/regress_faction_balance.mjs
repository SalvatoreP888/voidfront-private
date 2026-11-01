// Actual CPU combat evidence, using equal physical-tonnage caps. The sandbox
// has no credit/purchase-price system. Outcomes describe these fixtures only.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const phase=process.env.VF_BALANCE_PHASE||'new',seconds=Number(process.env.VF_BALANCE_SECONDS||30),overrideFactions=process.env.VF_BALANCE_FACTIONS?.split(',').map(k=>k.trim());
if(overrideFactions&&(!overrideFactions.length||overrideFactions.some(k=>!/^[-a-z0-9]+$/.test(k))||new Set(overrideFactions).size!==overrideFactions.length))throw Error('Invalid balance faction list');
const seeds=(process.env.VF_BALANCE_SEEDS||'61103,61117').split(',').map(Number);
if(!seeds.length||seeds.some(s=>!Number.isSafeInteger(s)||s<0))throw Error('Invalid balance seed');
if(!['inventory','new','all'].includes(phase)||!Number.isFinite(seconds)||seconds<5||seconds>120)throw Error('Invalid balance phase or duration');
const directory=process.env.VF_EVIDENCE_DIR||'_scratch/vf061/balance',name=process.env.VF_EVIDENCE_NAME||'balance-'+phase+'.json';
if(!/^[\w-]+\.json$/.test(name))throw Error('Invalid evidence name');fs.mkdirSync(directory,{recursive:true});
function freezeSources(){const manifest=JSON.parse(fs.readFileSync('tools/build_manifest.json','utf8')),files=[...Object.keys(manifest.inputs),manifest.output.path,'tools/build_manifest.json','tools/build_monolith.py','tools/regress_faction_balance.mjs'];return{manifest,hashes:Object.fromEntries(files.map(file=>[file,crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')]))};}
const initialSources=freezeSources(),sourceHashes=initialSources.hashes;
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter();
const evidence={label:'Software Chromium CPU/Canvas actual native fleets; equal physical-tonnage caps, no purchase prices',sourceHashes,initialSources,phase,selectedFactions:overrideFactions||null,seconds,seeds,args,inventory:[],matches:[],screens:[],checks:[],errors};
const check=(name,pass,detail)=>{reporter.check(name,pass,JSON.stringify(detail));evidence.checks.push({name,pass,detail});};
try{
 await page.setViewport({width:1280,height:800});await gotoApp(page,new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));
 const factions=await page.evaluate(()=>vf().__v3.factions().map(f=>({key:f.key,name:f.name,classes:f.classes})));
 if(overrideFactions?.some(key=>!factions.some(f=>f.key===key)))throw Error('Unknown balance faction: '+overrideFactions.filter(key=>!factions.some(f=>f.key===key)).join(','));
 check('All rendered and controller sources match the generated build manifest',Object.entries(initialSources.manifest.inputs).every(([file,sha])=>initialSources.hashes[file]===sha)&&initialSources.hashes[initialSources.manifest.output.path]===initialSources.manifest.output.sha256,{files:Object.keys(initialSources.hashes).length});
 check('All twenty-six authored factions including Grave Tide are present',factions.length===26&&factions.some(f=>f.key==='gravetide'),factions.map(f=>f.key));
 for(const faction of factions){
  const row=await page.evaluate(async faction=>{
   const g=vf(),t=g.__test,v=g.__v3,C=VFComponents;
   await v.start({...v.configuration(),defender:faction.key,attacker:faction.key,seed:61101,production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:{...v.defaultRules(),catastrophe:'catastrophe-v1',exotics:'exotic-v1'}});t.pause(true);
   const st=t.state();st.ships.length=st.rounds.length=st.wrecks.length=st.chips.length=st.pending.length=0;st.statics.length=st.rocks.length=0;t.__save.syncShips(st.ships);t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
   const designs=[];
   for(const type of faction.classes){const s=t.spawn(0,type,71000,42000,false);if(!s)throw Error('Missing native '+faction.key+'/'+type);s.warp=0;const bp=s.model.blueprint,a=C.analyze(bp),o=C.outputs(bp);
    designs.push({type,name:bp.name,id:bp.id,tonnage:s.bodyMass,materialMass:a.mass,materialHealth:a.hull,hp:s.hp,shield:s.shield,shieldCap:s.shieldCap,shieldRegen:s.shieldRegen,radius:s.r,power:o.power,generation:o.generation,idleDraw:o.demand,burstStore:o.battery+40,ammo:o.ammo,hangars:o.hangar,crew:o.crew,speed:s.d.v,range:s.d.range,classDamage:s.d.damage,classCycle:s.d.cd,
     weapons:bp.parts.filter(p=>C.weapons[p.kind]).map(p=>({componentKind:p.kind,...C.weapons[p.kind]})),nativeMounts:s.arsenal?.mounts.length||0,specialistMounts:s.extraArsenal?.mounts.length||0,ancientMounts:s.ancient?.mounts.length||0,interceptor:!!s.interceptor});s.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();}
   return{...faction,designs};
  },faction);evidence.inventory.push(row);
  check(faction.key+': native roster has finite real costs, powered mounts and class calibration',row.designs.length===faction.classes.length&&row.designs.every(d=>Number.isFinite(d.tonnage)&&d.tonnage>0&&d.materialMass>0&&d.materialHealth>0&&d.hp>0&&d.power>0&&d.weapons.length>0),row.designs.map(d=>({type:d.type,tonnage:d.tonnage,materialMass:d.materialMass,hp:d.hp,shield:d.shield,classDamage:d.classDamage,weapons:d.weapons.map(w=>w.kind)})));
 }
 const keys=overrideFactions||(phase==='all'?factions.map(f=>f.key).filter(k=>k!=='aegis'):phase==='new'?['stormglass','loom','inertial']:[]);
 const cases=(process.env.VF_BALANCE_CASES||(phase==='new'?'cruiser,autonomous,fighter-swarm,fighter-spread,carrier,carrier-debris':'cruiser')).split(',');
 if(cases.some(c=>!['cruiser','autonomous','autonomous-close','fighter-swarm','fighter-spread','carrier','carrier-debris'].includes(c)))throw Error('Invalid balance case');
 for(const key of keys)for(const scenario of cases)for(const seed of seeds)for(const mirrored of [false,true]){
  if(scenario.startsWith('fighter-')&&!factions.find(f=>f.key===key).classes.includes('fighter'))continue;
  const row=await page.evaluate(async({key,scenario,mirrored,seconds,seed})=>{
   const g=vf(),t=g.__test,v=g.__v3;
   await v.start({...v.configuration(),defender:mirrored?'aegis':key,attacker:mirrored?key:'aegis',seed,production:scenario.startsWith('carrier'),reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:{...v.defaultRules(),catastrophe:'catastrophe-v1',exotics:'exotic-v1'}});t.pause(true);
   const st=t.state();st.ships.length=st.rounds.length=st.wrecks.length=st.chips.length=st.pending.length=0;st.statics.length=st.rocks.length=0;t.__save.syncShips(st.ships);t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
   for(const site of st.sites||[]){site.owner=-1;site.force=[0,0];site.timer=site.gunTimer=99999;}
   const fighter=scenario.startsWith('fighter-'),carrier=scenario.startsWith('carrier'),autonomous=scenario.startsWith('autonomous'),spread=scenario==='fighter-spread',type=fighter?'fighter':carrier?'carrier':'cruiser',left=t.spawn(0,type,70000,42000,false),right=t.spawn(1,type,71000,42000,false);if(!left||!right)throw Error('Cannot spawn balance fleet');
   const costs=[left.bodyMass,right.bodyMass],budget=Math.max(...costs)*(fighter?12:carrier?1:2),counts=costs.map(c=>Math.max(1,Math.floor(budget/c+1e-8))),groups=[[left],[right]];
   for(let team=0;team<2;team++)for(let i=1;i<counts[team];i++){const s=t.spawn(team,type,70000+team*1000,42000+i*(fighter?spread?220:32:550),false);if(!s)throw Error('Budgeted native spawn was blocked');groups[team].push(s);}
   const initial=groups.map(rows=>rows.reduce((a,s)=>({tonnage:a.tonnage+s.bodyMass,hp:a.hp+s.hp,shield:a.shield+s.shield,materialHealth:a.materialHealth+s.model.hp.reduce((n,h)=>n+h,0),cells:a.cells+s.model.count}),{tonnage:0,hp:0,shield:0,materialHealth:0,cells:0}));
   for(let team=0;team<2;team++)for(let i=0;i<groups[team].length;i++){
    const s=groups[team][i];s.x=s.px=70000+team*(fighter?500:carrier?850:scenario==='autonomous'?2100:scenario==='autonomous-close'?1100:700);s.y=s.py=42000+(i-(groups[team].length-1)/2)*(fighter?spread?220:32:550);s.systemId=1;s.angle=s.turret=team?Math.PI:0;s.vx=s.vy=s.omega=s.impactSpin=s.driveOmega=0;s.warp=0;s.homeStart=null;s.departAt=0;s.scan=autonomous?0:9999;s.aiNext=autonomous?0:9999;s.launch=carrier?0:9999;s.order=autonomous?null:{kind:'hold',x:s.x,y:s.y};s.target=groups[1-team][i%groups[1-team].length];s.reload=0;
    if(s.arsenal)for(const m of s.arsenal.mounts){m.angle=s.angle;m.scan=0;}if(s.extraArsenal)for(const m of s.extraArsenal.mounts){m.angle=s.angle;m.scan=0;}for(const m of s.componentState.mounts)if(m)m.angle=s.angle;
   }
   let environment=null;
   if(scenario==='carrier-debris'){
    const bp=g.__shipyard.preset('aegis','frigate'),created=await g.__shipyard.deploy(bp,0,1),donor=t.state().ships.find(s=>s.id===created.ids[0]);donor.x=donor.px=74000;donor.y=donor.py=45000;donor.angle=0;donor.warp=0;donor.homeStart=null;donor.launch=donor.scan=donor.reload=donor.aiNext=99999;donor.target=null;donor.order={kind:'hold',x:donor.x,y:donor.y};
    const h=donor.vox||donor.model,x=Math.floor(h.nx*.28);for(let y=0;y<h.ny;y++){const q=t.hullWorld(donor,x+.5,y+.5);t.damageHull(donor,q.x,q.y,h.cs*.72,1,0,'cut',0,{bypassShield:true,defer:true});}t.flushDamage();
    const debris=t.state().wrecks.filter(w=>w.source===donor.id&&w.alive&&w.bodyMass<=250);if(!debris.length)throw Error('Carrier salvage fixture failed to sever actual material');donor.alive=false;
    const source=groups[mirrored?1:0][0],mount=source.model.blueprint.parts.findIndex(p=>p.kind==='periapsis'),point=mount>=0?t.partPose(source,mount):source;
    for(let i=0;i<debris.length;i++){const w=debris[i];w.x=w.px=point.x+source.r+w.r+18;w.y=w.py=point.y+i*(w.r*2+8);w.vx=w.vy=w.w=0;}
    environment={label:'Common environment salvage, excluded from starting fleet cap',donorTonnage:donor.bodyMass,physicalWrecks:debris.map(w=>({id:w.id,mass:w.bodyMass,cells:w.model.count}))};t.__save.syncRoster(t.state().ships);
   }
   t.refreshSpatialIndex();const start=t.state().sim,minShield=initial.map(i=>i.shield),minHP=initial.map(i=>i.hp),maxShots=[0,0],distances=[];
   for(let i=0;i<seconds;i++){t.step(60);for(let team=0;team<2;team++){minShield[team]=Math.min(minShield[team],groups[team].reduce((n,s)=>n+(s.alive?s.shield:0),0));minHP[team]=Math.min(minHP[team],groups[team].reduce((n,s)=>n+(s.alive?s.hp:0),0));maxShots[team]=Math.max(maxShots[team],groups[team].reduce((n,s)=>n+s.componentState.shots,0));}if(autonomous)distances.push(groups.map(rows=>rows.filter(s=>s.alive&&s.target?.alive).map(s=>({range:s.d.range,installedRange:Math.max(0,...s.model.blueprint.parts.map(p=>VFComponents.weapons[p.kind]?.range||0)),clearance:s.r+s.target.r,distance:Math.hypot(s.x-s.target.x,s.y-s.target.y),shots:s.componentState.shots}))));}
   const end=t.state(),final=groups.map((rows,team)=>{const survivors=rows.filter(s=>s.alive),children=end.ships.filter(s=>s.alive&&s.team===team&&!rows.includes(s));return{alive:survivors.length,tonnage:survivors.reduce((n,s)=>n+s.bodyMass,0),hp:survivors.reduce((n,s)=>n+s.hp,0),shield:survivors.reduce((n,s)=>n+s.shield,0),materialHealth:survivors.reduce((n,s)=>n+(s.vox||s.model).hp.reduce((a,h)=>a+h,0),0),cells:survivors.reduce((n,s)=>n+(s.vox||s.model).count,0),shots:rows.reduce((n,s)=>n+s.componentState.shots,0),children:children.map(s=>({faction:s.factionKey,type:s.type,tonnage:s.bodyMass})),minimumPower:Math.min(...rows.map(s=>s.componentState.output.power))};});
   return{key,scenario,mirrored,seed,seconds:end.sim-start,budget,costs,counts,unused:initial.map(a=>budget-a.tonnage),initial,final,minShield,minHP,maxShots,distances,environment,diagnostic:g.__exotic.diagnostic(),finite:t.invariants().finite,roster:t.rosterAudit().mismatches};
  },{key,scenario,mirrored,seconds,seed});
  const prior=evidence.matches.find(r=>r.key===key&&r.scenario===scenario&&r.mirrored===mirrored&&r.seed===seed);
  if(prior)check(`${key}/${scenario}: repeated fixed seed has identical raw outcome`,JSON.stringify(prior)===JSON.stringify(row),{seed,mirrored});
  evidence.matches.push(row);
  check(`${key}/${scenario}/${mirrored?'mirrored':'normal'}: finite actual combat fits equal tonnage caps`,row.finite&&row.roster.length===0&&row.initial.every(a=>a.tonnage<=row.budget+1e-7)&&row.seconds>=seconds-.01,row);
  if(scenario==='autonomous-close'){const expansion=['synod','dominion','freeworlds','sporehost','conclave'].includes(key),ownTeam=mirrored?1:0;check(`${key}: autonomous powered mounts actually engage within installed range`,expansion?row.maxShots[ownTeam]>0&&row.distances.some(groups=>groups[ownTeam].some(s=>s.shots>0&&s.installedRange>0&&s.distance<=s.installedRange+s.clearance)):row.diagnostic.shots>0&&row.distances.some(groups=>groups[ownTeam].some(s=>s.shots>0&&s.distance<=s.range+150)),{shots:expansion?row.maxShots[ownTeam]:row.diagnostic.shots,distances:row.distances});}
  console.log('MEASURE '+key+' '+scenario+' '+(mirrored?'mirror':'normal')+' HP fractions '+row.final.map((f,i)=>(f.hp/row.initial[i].hp).toFixed(3)).join('/'));
 }
 await page.evaluate(()=>{vf().__test.pause(true);vf().__v3.visitCamera({x:70500,y:42000,z:40});vf().__test.render();});const shot=path.join(directory,name.replace(/\.json$/,'')+'.png');await page.screenshot({path:shot});evidence.screens.push(shot);
 check('Balance browser has no uncaught runtime errors',errors.length===0,errors);
}finally{
 evidence.finalSources=freezeSources();check('Every rendered/controller input and generated output remained frozen throughout balance measurements',JSON.stringify(initialSources)===JSON.stringify(evidence.finalSources),{files:Object.keys(initialSources.hashes).length});evidence.summary={fails:reporter.fails,skips:reporter.skips};
 fs.writeFileSync(path.join(directory,name),JSON.stringify(evidence,null,2));await browser.close();
}
reporter.summary('Faction balance evidence');reporter.applyExit();
