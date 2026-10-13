// Historical fleet invariants cover the 19 prior factions; added Frontier
// mechanics and doctrine are verified separately by regress_frontier.
// VF-045/047: direct heavy hits, graduated strike-craft damage and obstruction.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {evidencePath,launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter,readBackendStatus} from './harness.mjs';
const filename=process.env.VF_EVIDENCE_NAME||'vf047-v2-impacts.json';
if(!/^[\w-]+\.json$/.test(filename))throw Error('Invalid evidence filename');
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),{check,summary,applyExit}=reporter;
const evidence={capturedAt:new Date().toISOString(),label:'software CPU/Canvas physical combat',args,base:resolveBaseUrl(),components:process.env.VF_COMPONENTS==='1',errors};
let completed=false,fatalError=null;
try{
 await gotoApp(page,new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 const result=await page.evaluate(async components=>{
  const t=vf().__test,v=vf().__v2,expansionKeys=new Set(['stormglass','loom','inertial']),ruleChecks=[];
  const inventory=v.factions().filter(f=>['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra','stormglass','loom','inertial'].includes(f.key)).map(f=>({key:f.key,designs:f.classes.map(type=>{const bp=vf().__shipyard.preset(f.key,type);return{type,id:bp.id,faction:bp.faction};})}));
  const clear=()=>{const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=0;st.wrecks.length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();return st;};
  // Preserve VF-045/047 instantaneous core-loss physics. Expansion defaults
  // deliberately stage failures over committed ticks and are tested separately
  // by regress_dramatic_destruction.mjs. New-faction start requests force the
  // exotic marker, so select their real native allegiance without resetting
  // this explicitly markerless historical battle before stock hull spawning.
  const start=async(defender='aegis',attacker='machine')=>{const rules=v.defaultRules();delete rules.catastrophe;delete rules.exotics;delete rules.hullDesigns;if(components)rules.components=true;
   const expansion=expansionKeys.has(defender)||expansionKeys.has(attacker);
   await v.start({...v.configuration(),edition:'v2',seed:79321,defender:expansion?'aegis':defender,attacker:expansion?'machine':attacker,production:false,reinforceDefender:false,reinforceAttacker:false,rules});t.pause(true);
   if(expansion){t.setFaction(0,defender,false);t.setFaction(1,attacker,false);}
   const effective=v.rules(),extras=t.__save.getExtra(),choice=t.state().factionChoice;ruleChecks.push({defender,attacker,actual:[choice[0],choice[1]],catastrophe:Object.hasOwn(effective,'catastrophe'),exotics:Object.hasOwn(effective,'exotics'),savedCatastrophe:Object.hasOwn(extras,'catastrophe'),savedExotics:Object.hasOwn(extras,'exotics')});
  };
  const spawn=(team,type,x=70000,y=39000)=>{const s=t.spawn(team,type,x,y,false);if(!s)throw Error('Cannot spawn '+team+'/'+type);s.angle=s.turret=0;return s;};
  const round=(s,{kind='shell',damage=540,r=4,dy=0,team=1-s.team,penetration=0,speed=1000,fuse=Infinity}={})=>t.initRound({x:s.x-400,y:s.y+dy,px:s.x-400,py:s.y+dy,vx:speed,vy:0,ivx:speed,ivy:0,team,source:-999,factionKey:'aegis',damage,r,kind,fuse,age:0,maxAge:5,weapon:{shield:1,penetration,ricochet:false,shards:0}});
  const run=p=>{const st=t.state();st.rounds.push(p);t.refreshSpatialIndex();for(let i=0;i<100&&st.rounds.length;i++)t.updateRounds();t.flushDamage();};
  const info=s=>({id:s.id,alive:s.alive,hp:s.hp,ratedHP:s.d.hp,structure:s.structure,shield:s.shield,shieldCap:s.shieldCap,core:s.systems.core});
  const heavy=[],light=[],rotated=[],graduated=[],localized=[],splash=[],repeated=[];
  // Preserve the exact original destructive matrix. New stock hulls use the
  // staged failure contract; their real combat and hazards are required in the
  // expansion suites rather than assigned old instantaneous-core-loss ratings.
  const physicalFactions=v.factions().filter(f=>['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra'].includes(f.key)&&f.classes.includes('fighter'));
  for(const f of physicalFactions){
   await start(f.key,f.key);
   for(const team of [0,1])for(const type of ['fighter','bomber']){
    for(const shot of [{kind:'fort',damage:350,r:5},{kind:'fort',damage:730,r:5},{kind:'shell',damage:540,r:4},{kind:'rail',damage:850,r:2.1,penetration:4}]){
     clear();const s=spawn(team,type);run(round(s,shot));heavy.push({faction:f.key,team,type,...shot,...info(s)});
    }
    for(const damage of [16,24,32]){clear();const s=spawn(team,type);run(round(s,{kind:'round',damage,r:1}));light.push({faction:f.key,team,type,damage,...info(s)});}
    const band=[];
    for(const fraction of [.49,.50,.51,.65]){clear();const s=spawn(team,type);run(round(s,{kind:'round',damage:s.d.hp*fraction,r:1}));band.push({fraction,...info(s)});}
    graduated.push({faction:f.key,team,type,band});
    for(const kind of ['glance','internal']){clear();const s=spawn(team,type),p=round(s,{damage:s.d.hp*.75,r:1}),h=t.traceHullWide(s,p,s.x+100,s.y);
     if(!h)throw Error('Missing physical contact');const v=t.hullData(s),x=s.x+(h.x+.5-v.nx/2)*v.cs,y=s.y+(h.y+.5-v.ny/2)*v.cs;
     t.damageHull(s,x,y,p.damage,1,0,kind,1-team,{defer:true,bypassShield:true});t.flushDamage();localized.push({faction:f.key,team,type,kind,...info(s)});
    }
   }
   for(const distance of [30,100,200]){clear();const s=spawn(0,'fighter'),p=round(s,{kind:'fort',damage:730,r:5});p.x=s.x-distance;p.y=s.y;p.directHit=-999;
    t.refreshSpatialIndex();t.detonate(p);t.flushDamage();splash.push({faction:f.key,distance,...info(s)});
   }
   clear();const s=spawn(0,'fighter'),sequence=[];
   for(let i=0;i<60&&s.alive;i++){run(round(s,{kind:'round',damage:32,r:1}));sequence.push(info(s));}
   repeated.push({faction:f.key,sequence});
   for(const angle of [Math.PI/2,Math.PI,Math.PI*1.5]){clear();const s=spawn(1,'fighter');s.angle=angle;run(round(s,{kind:'fort',damage:350,r:5}));rotated.push({faction:f.key,angle,...info(s)});}
  }
  const expansionProbes=[];for(const key of expansionKeys){await start(key,key);clear();const actors=[spawn(0,'fighter'),spawn(1,'bomber',71000,39000)];expansionProbes.push({key,actors:actors.map(s=>({team:s.team,faction:s.factionKey,blueprintFaction:s.model.blueprint.faction,physical:!!s.model.componentVersion,catastrophe:!!s.catastrophe})),rules:v.rules()});}
  await start();const constraints={};
  clear();let s=spawn(1,'fighter');run(round(s,{kind:'fort',damage:730,r:5,dy:40}));constraints.miss=info(s);
  clear();s=spawn(1,'fighter');const blocker=spawn(0,'fighter',s.x-45,s.y);run(round(s,{kind:'fort',damage:730,r:5}));constraints.friendly={target:info(s),blocker:info(blocker)};
  clear();s=spawn(1,'fighter');s.warp=2;run(round(s));constraints.warp=info(s);
  clear();s=spawn(1,'fighter');s.transit={test:true};run(round(s));constraints.transit=info(s);
  clear();s=spawn(1,'fighter');const base=s.model;
  s.vox={...base,mat:base.mat.slice(),hp:base.hp.slice(),top:base.top.slice(),sprite:null,dirty:true,version:0};
  for(let y=0;y<base.ny;y++)if(Math.abs((y+.5-base.ny/2)*base.cs)<2)for(let x=0;x<base.nx;x++){
   s.vox.top[x+y*base.nx]=-1;for(let z=0;z<base.nz;z++){const i=x+y*base.nx+z*base.plane;s.vox.mat[i]=s.vox.hp[i]=0;}}
  run(round(s,{r:.5}));constraints.hole=info(s);
  clear();s=spawn(0,'cruiser');run(round(s,{kind:'shell',damage:350}));constraints.shield=info(s);
  clear();s=spawn(0,'cruiser');run(round(s,{kind:'shell',damage:730}));constraints.shieldOverflow=info(s);
  // An armored version of the physical contour isolates incidence response
  // from the art grammar's engine/paint material at the outermost cells.
  for(let dy=30;dy<85&&!constraints.graze;dy+=.5){clear();s=spawn(0,'cruiser');s.shield=0;for(const bank of s.shieldBanks){bank.energy=0;bank.online=false;}
   const base=s.model;s.vox={...base,mat:base.mat.slice(),hp:base.hp.slice(),top:base.top.slice(),sprite:null,dirty:true,version:0};
   for(let col=0;col<base.top.length;col++)if(base.top[col]>=0)s.vox.mat[col+base.top[col]*base.plane]=1;
   const p=round(s,{damage:160,r:.5});p.x=p.px=s.x-100;p.y=p.py=s.y-dy;p.vy=p.ivy=160;p.weapon.ricochet=true;run(p);if(p.bounces)constraints.graze={target:info(s),bounces:p.bounces,reason:p.lastVelocityReason};}
  clear();s=spawn(1,'fighter');s.px=s.x+20;run(round(s,{speed:30000}));constraints.moving=info(s);
  // Actual shallow physical contact through the ricochet path, with the same
  // armored-contour isolation used above. Only top material changes; HP,
  // support roles and the connected physical hull remain the original asset.
  for(let dy=0;dy<24&&!constraints.fighterGraze;dy+=.1){clear();s=spawn(0,'fighter');const base=s.model;
   s.vox={...base,mat:base.mat.slice(),hp:base.hp.slice(),top:base.top.slice(),sprite:null,dirty:true,version:0};
   for(let col=0;col<base.top.length;col++)if(base.top[col]>=0)s.vox.mat[col+base.top[col]*base.plane]=1;
   const p=round(s,{damage:730,r:.5});p.x=p.px=s.x-100;p.y=p.py=s.y-dy;p.vy=p.ivy=160;p.weapon.ricochet=true;
   const ex=s.x+100,ey=p.y+32,h=t.traceHullWide(s,p,ex,ey);if(!h)continue;
   p.x+=(ex-p.x)*h.t;p.y+=(ey-p.y)*h.t;t.impactProjectile(p,s,h);t.flushDamage();
   if(p.bounces)constraints.fighterGraze={target:info(s),bounces:p.bounces,reason:p.lastVelocityReason};
  }
  clear();s=spawn(1,'fighter');run(round(s,{kind:'fort',damage:350,r:5}));constraints.offscreen={target:info(s),cameraDistance:Math.hypot(t.state().camera.x-s.x,t.state().camera.y-s.y),roster:t.rosterAudit().mismatches};
  // Genuine ship fire: main battery alignment, launch and swept impacts.
  const fired=[];
  for(const shooterType of ['flagship','battleship','spear']){
   clear();const target=spawn(1,'fighter'),shooter=spawn(0,shooterType,target.x-700,target.y);t.refreshSpatialIndex();
   const launched=t.fire(shooter,target),packets=t.state().rounds.map(p=>({kind:p.kind,damage:p.damage,r:p.r}));
   for(let i=0;i<240&&t.state().rounds.length;i++)t.updateRounds();t.flushDamage();fired.push({shooterType,launched,packets,target:info(target)});
  }
  // Genuine site fire: normal battery phase creates fort rounds, no damage API.
  const sites=[];
  for(const siteType of ['relay','fortress']){
   await start();clear();const st=t.state(),n=st.sites.find(n=>n.type===siteType);if(!n)throw Error('No '+siteType+' site');
   for(const site of st.sites)site.owner=-1;n.owner=0;n.timer=0;n.scan=999;n.angle=0;
   const target=spawn(1,'fighter',n.x+n.r+240,n.y);target.order={kind:'hold',x:target.x,y:target.y};target.scan=target.reload=target.aiNext=999;n.target=target;n.angle=Math.atan2(target.y-n.y,target.x-n.x);t.refreshSpatialIndex();
   t.step(1);const packets=t.state().rounds.filter(p=>p.siteSource===n.id).map(p=>({kind:p.kind,damage:p.damage,r:p.r}));
   for(let i=0;i<120&&target.alive;i++)t.step(1);sites.push({siteType,packets,target:info(target),finite:t.invariants().finite});
  }
  // The authored VF061 hull is allowed to lose its exposed reactor without inheriting the
  // historical immediate-death rule. Exercise the same real 32-damage contact
  // on both teams with the explicitly versioned, committed-time failure rules.
  const staged=[];for(const team of [0,1]){await v.start({...v.configuration(),edition:'v3',seed:79321,defender:team?'aegis':'stormglass',attacker:team?'stormglass':'aegis',production:false,reinforceDefender:false,reinforceAttacker:false,
    rules:{...v.defaultRules(),hullDesigns:undefined,catastrophe:'catastrophe-v1',exotics:'exotic-v1'}});t.pause(true);clear();const s=spawn(team,'bomber'),before={hp:s.hp,cells:(s.vox||s.model).count,tick:t.state().tick,sim:t.state().sim};
   run(round(s,{kind:'round',damage:32,r:1}));const h=s.vox||s.model;
   staged.push({team,before,...info(s),faction:s.factionKey,cells:h.count,power:s.componentState.output.power,tick:t.state().tick,sim:t.state().sim,rules:v.rules(),status:vf().__catastrophe.status(s),timeline:vf().__catastrophe.timeline(s),
    reactors:s.catastrophe.reactors.map(r=>({part:r.part,health:r.health,status:r.status,charge:r.charge,fuse:r.fuse,removedCells:r.indices.filter(i=>!h.mat[i]).length})),finite:t.invariants().finite});
  }
  return{inventory,ruleChecks,physicalFactions:physicalFactions.map(f=>f.key),expansionProbes,heavy,light,rotated,graduated,localized,splash,repeated,constraints,fired,sites,staged};
 },process.env.VF_COMPONENTS==='1');evidence.rows=result;
 const expectedFactionKeys=['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra','stormglass','loom','inertial'],expansionKeys=new Set(['stormglass','loom','inertial']);
 check('Historical impact fixtures preserve all sixteen legacy and three expansion native hull inventories',result.inventory.length===19&&new Set(result.inventory.map(f=>f.key)).size===19&&expectedFactionKeys.every(key=>result.inventory.some(f=>f.key===key))&&result.inventory.filter(f=>!expansionKeys.has(f.key)).reduce((n,f)=>n+f.designs.length,0)===146&&result.inventory.filter(f=>expansionKeys.has(f.key)).reduce((n,f)=>n+f.designs.length,0)===24&&result.inventory.every(f=>f.designs.every(d=>d.faction===f.key)),JSON.stringify(result.inventory.map(f=>({key:f.key,designs:f.designs.length}))));
 check('Every historical impact fixture explicitly preserves markerless catastrophe and exotic rules',result.ruleChecks.length>0&&result.ruleChecks.every(r=>!r.catastrophe&&!r.exotics&&!r.savedCatastrophe&&!r.savedExotics&&r.actual[0]===r.defender&&r.actual[1]===r.attacker),JSON.stringify(result.ruleChecks));
 const expectedStrikeKeys=expectedFactionKeys.filter(key=>!expansionKeys.has(key)&&!['federation','ancients'].includes(key));
 check('Every original legacy strike-craft damage and collision case remains in the physical matrix',result.physicalFactions.length===14&&new Set(result.physicalFactions).size===14&&expectedStrikeKeys.every(key=>result.physicalFactions.includes(key))&&result.heavy.length===224&&result.light.length===168&&result.graduated.length===56&&result.localized.length===112&&result.splash.length===42&&result.repeated.length===14&&result.rotated.length===42,JSON.stringify({factions:result.physicalFactions,heavy:result.heavy.length,light:result.light.length,graduated:result.graduated.length,localized:result.localized.length,splash:result.splash.length,repeated:result.repeated.length,rotated:result.rotated.length}));
 check('New native hulls can be inspected under verified historical rules without forcing a battle reset',result.expansionProbes.length===3&&result.expansionProbes.every(p=>p.actors.length===2&&p.actors.every(s=>s.physical&&s.faction===p.key&&s.blueprintFaction===p.key&&!s.catastrophe)&&!Object.hasOwn(p.rules,'catastrophe')&&!Object.hasOwn(p.rules,'exotics')),JSON.stringify(result.expansionProbes));
 for(const row of result.heavy)check(`${row.faction}/${row.team}/${row.type}: ${row.kind} ${row.damage} direct hit is lethal`,!row.alive&&row.hp<row.ratedHP,JSON.stringify(row));
 for(const row of result.light)check(`${row.faction}/${row.team}/${row.type}: ${row.damage} light fire chips without one-shot destruction`,row.alive&&row.hp>0&&row.hp<row.ratedHP,JSON.stringify(row));
 for(const row of result.graduated){
  check(`${row.faction}/${row.team}/${row.type}: medium hits damage without the old half-HP death cliff`,row.band.every(s=>s.alive&&s.hp>0&&s.hp<s.ratedHP),JSON.stringify(row));
  const edge=row.band.slice(0,3);check(`${row.faction}/${row.team}/${row.type}: adjacent half-HP hits retain comparable hull strength`,Math.max(...edge.map(s=>s.hp/s.ratedHP))-Math.min(...edge.map(s=>s.hp/s.ratedHP))<.05,JSON.stringify(edge));
 }
 for(const row of result.localized)check(`${row.faction}/${row.team}/${row.type}: ${row.kind} damages a local patch`,row.alive&&row.hp>row.ratedHP*.75&&row.hp<row.ratedHP,JSON.stringify(row));
 for(const row of result.splash)check(`${row.faction}: fort blast at ${row.distance} respects distance falloff`,row.distance===30?!row.alive:row.distance===100?row.alive&&row.hp>0&&row.hp<row.ratedHP:row.alive&&row.hp===row.ratedHP,JSON.stringify(row));
 for(const row of result.repeated)check(`${row.faction}: repeated light fire still wears down and destroys fighters`,row.sequence[0].alive&&!row.sequence.at(-1).alive&&row.sequence.at(-1).hp<row.sequence[0].hp,JSON.stringify(row));
 for(const row of result.rotated)check(`${row.faction}: rotated direct outpost hit is lethal (${row.angle})`,!row.alive,JSON.stringify(row));
 const c=result.constraints,untouched=s=>s.alive&&s.hp===s.ratedHP;
 check('Physical miss leaves fighter unharmed',untouched(c.miss));
 check('Friendly hull obstructs fire without friendly damage',untouched(c.friendly.target)&&untouched(c.friendly.blocker));
 check('Warp and transit immunity remains intact',untouched(c.warp)&&untouched(c.transit));
 check('A real empty channel remains traversable',untouched(c.hole));
 check('Charged cruiser bank absorbs a sub-capacity hit',untouched(c.shield)&&c.shield.shield<c.shield.shieldCap,JSON.stringify(c.shield));
 check('Bank collapse passes remaining energy into hull',c.shieldOverflow.alive&&c.shieldOverflow.hp<c.shieldOverflow.ratedHP&&c.shieldOverflow.shield<c.shield.shield,JSON.stringify(c.shieldOverflow));
 check('Shallow armor impact still ricochets with limited hull damage',!!c.graze&&c.graze.target.alive&&c.graze.target.hp<c.graze.target.ratedHP&&c.graze.reason==='armor ricochet',JSON.stringify(c.graze));
 check('Heavy fighter ricochet chips its edge instead of causing hull-wide shock',!!c.fighterGraze&&c.fighterGraze.target.alive&&c.fighterGraze.target.hp<c.fighterGraze.target.ratedHP&&c.fighterGraze.reason==='armor ricochet',JSON.stringify(c.fighterGraze));
 check('Moving swept hull takes fast impact',!c.moving.alive,JSON.stringify(c.moving));
 check('Offscreen impact is lethal with a correct live roster',!c.offscreen.target.alive&&c.offscreen.cameraDistance>1000&&c.offscreen.roster.length===0,JSON.stringify(c.offscreen));
 for(const row of result.fired)check(`${row.shooterType}: actual main battery kills a fighter`,row.launched&&row.packets.length>0&&!row.target.alive,JSON.stringify(row));
 for(const row of result.sites)check(`${row.siteType}: actual site shot kills a fighter`,row.packets.some(p=>p.kind==='fort')&&!row.target.alive&&row.finite,JSON.stringify(row));
 for(const row of result.staged)check(`Stormglass bomber team ${row.team}: a real light hit removes its reactor and opens a live failure window`,row.rules.catastrophe==='catastrophe-v1'&&row.rules.exotics==='exotic-v1'&&row.faction==='stormglass'&&row.alive&&row.hp>row.ratedHP*.75&&row.hp<row.before.hp&&row.core===0&&row.power===0&&row.cells<row.before.cells&&row.tick===row.before.tick&&row.sim===row.before.sim&&row.reactors.some(r=>r.health<.06&&r.removedCells>0&&r.status==='failing'&&r.charge>0&&r.fuse>0)&&row.status.active.some(r=>r.kind==='reactor'&&r.fuse>0)&&row.timeline.some(e=>e.kind==='reactor-warning')&&!row.timeline.some(e=>/reactor-(breach|meltdown)/.test(e.kind))&&row.finite,JSON.stringify(row));
 check('No page or console errors',errors.length===0,errors.join(' | '));
 evidence.backends=await readBackendStatus(page);summary('V2 physical impacts');completed=true;
}catch(error){fatalError=String(error);throw error;
}finally{
 evidence.sourceSHA256=crypto.createHash('sha256').update(fs.readFileSync(new URL('../modular/js/03-main.js',import.meta.url))).digest('hex');
 evidence.result={fails:reporter.fails,skips:reporter.skips,completed,fatalError};
 fs.writeFileSync(evidencePath(filename),JSON.stringify(evidence,null,2)+'\n');await browser.close();
}applyExit();
