// Grave Tide necromancer faction: identity, authored hulls, catalog, selection.
// Mechanics suites extend this file in later tasks (puppets, flare, tether, bell, saves).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const classes=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship'];
const hullNames=['Grave Wisp','Caustic','Censer','Revenant','Sepulchre','Ossuary','Boneyard','Requiem Throne'];
const mountKinds=['requiemLash','graveflare','censerTether','soulthiefBell'];
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),{check,summary,applyExit}=reporter;
const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
const output=process.env.VF_GRAVE_TIDE_REPORT||path.join(os.tmpdir(),'grave-tide.json');
const evidence={label:'software CPU/Canvas; no hardware GPU qualification',url,args,checks:[],errors};
const record=(name,pass,detail)=>{check(name,pass,detail?JSON.stringify(detail).slice(0,400):'');evidence.checks.push({name,pass,detail});};
try{
 await page.setViewport({width:1280,height:800});await gotoApp(page,url);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));
 const identity=await page.evaluate(({classes,hullNames,mountKinds})=>{
  const M=globalThis.VFGraveTide,F=globalThis.VFSciFiFleets,v=vf();
  const factions=v.__v3.factions();
  const presets=classes.map(type=>{const bp=F.modules.gravetide.preset(type,{VERSION:VFComponents.VERSION,widths:VFComponents.widths,catalog:VFComponents.catalog,size:VFComponents.size,normalize:VFComponents.normalize,analyze:VFComponents.analyze});const a=VFComponents.analyze(bp);return{type,name:bp.name,valid:a.valid,components:a.components,generation:a.generation,power:a.power,errors:a.errors};});
  return{module:!!M&&M.faction.key==='gravetide'&&M.classes.join('|')===classes.join('|'),factionCount:factions.length,
   gravetide:factions.find(f=>f.key==='gravetide')||null,
   selectors:['humanFaction','enemyFaction'].map(id=>[...document.getElementById(id).options].some(o=>o.value==='gravetide')),
   registered:F.factionKeys.includes('gravetide')&&F.moduleForFaction('gravetide')===F.modules.gravetide,
   presets,names:presets.map(p=>p.name),
   mounts:mountKinds.map(kind=>({kind,cataloged:!!VFComponents.catalog[kind]&&/^#[0-9a-f]{6}$/i.test(VFComponents.catalog[kind].color),fleet:VFComponents.weapons[kind]?.fleet,expansion:VFComponents.weapons[kind]?.expansion===true})),
   scaleNormal:F.nativeScale({factionKey:'gravetide',type:'frigate',d:{damage:120}}),scalePuppet:F.nativeScale({factionKey:'gravetide',type:'frigate',gravetidePuppet:true,d:{damage:120}})};
 },{classes,hullNames,mountKinds});
 record('Grave Tide module exists with its eight classes',identity.module,identity.module);
 record('Registry lists gravetide and faction selection reaches 26 playable identities',identity.registered&&identity.factionCount===26&&!!identity.gravetide&&identity.gravetide.classes.length===8,{count:identity.factionCount,gravetide:identity.gravetide&&identity.gravetide.classes.length});
 record('Gravetide appears as a selectable faction on both fleet selectors',identity.selectors.every(Boolean),identity.selectors);
 record('All eight authored hulls are valid single-component designs at or under power',identity.presets.every(p=>p.valid&&p.components===1&&p.generation>=p.power),identity.presets);
 record('Hulls carry the authored names Grave Wisp through Requiem Throne',JSON.stringify(identity.names)===JSON.stringify(hullNames),identity.names);
 record('Four signature mounts are cataloged with colors and a gravetide fleet marker',identity.mounts.length===4&&identity.mounts.every(m=>m.cataloged&&m.fleet==='gravetide'&&m.expansion),identity.mounts);
 record('nativeScale keeps ordinary ships whole and marks ghosts at sixty percent',identity.scaleNormal===1&&identity.scalePuppet===0.6,identity);
 const combat=await page.evaluate(async()=>{
  const g=vf(),t=g.__test,v=g.__v3;
  await v.start({...v.configuration(),defender:'aegis',attacker:'gravetide',seed:260026,production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:v.defaultRules()});t.pause(true);
  const st=t.state();for(const s of st.ships)s.alive=false;for(const k of ['rounds','wrecks','chips','pending','rocks','statics'])st[k].length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  const actors=[];
  for(const [i,type]of VFSciFiFleets.classes.entries()){
   const source=t.spawn(1,type,71000,31000+i*2800,false),target=t.spawn(0,'battleship',71500,31000+i*2800,false);
   for(const s of [source,target]){s.systemId=1;s.px=s.x;s.py=s.y;s.angle=s.turret=0;s.vx=s.vy=s.omega=s.driveOmega=s.impactSpin=0;s.warp=0;s.homeStart=null;s.departAt=0;s.scan=s.reload=s.aiNext=s.launch=9999;s.order={kind:'hold',x:s.x,y:s.y};}
   target.target=null;target.arsenal=target.extraArsenal=target.interceptor=null;target.shield=target.shieldCap=target.shieldRegen=0;target.shieldBanks=null;source.target=target;for(const m of source.componentState.mounts)if(m)m.angle=0;
   actors.push({source,target,hp:target.hp});
  }
  t.refreshSpatialIndex();t.step(540);
  return{finite:t.invariants().finite,roster:t.rosterAudit().mismatches,weapons:actors.map(({source,target,hp})=>({type:source.type,faction:source.factionKey,shots:source.componentState.shots,damage:hp-target.hp}))};
 });
 record('Every grave tide hull fires its installed weapons in actual fixed-step combat',combat.finite&&!combat.roster.length&&combat.weapons.every(w=>w.faction==='gravetide'&&w.shots>0&&w.damage>0),combat.weapons);
 record('Zero browser/console errors',errors.length===0,errors);
 summary('Grave Tide faction');
}finally{evidence.result={fails:reporter.fails,skips:reporter.skips};fs.writeFileSync(output,JSON.stringify(evidence,null,2)+'\n');await browser.close();}
applyExit();
