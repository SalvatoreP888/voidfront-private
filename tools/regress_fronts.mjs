// Historical fleet invariants cover the 19 prior factions; added Frontier
// mechanics and doctrine are verified separately by regress_frontier.
// VF-056: real component fleets, broad fronts, tactical identity and archives.
import fs from 'node:fs';
import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter,readBackendStatus} from './harness.mjs';
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter();
const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
const evidence={label:'VF-056 fixed-tick CPU/Canvas broad-front qualification; software Chromium, hardware FPS unqualified',url,args,checks:[],errors};
const check=(name,pass,detail)=>{reporter.check(name,pass,JSON.stringify(detail));evidence.checks.push({name,pass,detail});};
const ready=async()=>{await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));};
const snapshot=()=>page.evaluate(async()=>{
 // Frozen references predate the presentation-only spectacle pref (absent from their captures); strip only that key, keep everything else byte-pinned.
 for(let i=0;i<60;i++)vf().__test.render();
 const norm=(o,path='')=>Array.isArray(o)?o.map(v=>norm(v,path)):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().filter(k=>k!=='_staticMark'&&!(path==='globals.options'&&k==='spectacle')).map(k=>[k,norm(o[k],path?path+'.'+k:k)])):o;
 const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n=>n.toString(16).padStart(2,'0')).join('');
 const pixels=id=>{const c=document.getElementById(id);return hash(c.getContext('2d').getImageData(0,0,c.width,c.height).data);};
 return{state:await hash(new TextEncoder().encode(JSON.stringify(norm(await vf().__v3.capture())))),canvas:await pixels('space'),map:await pixels('map')};
});
let completed=false,fatalError=null;
try{
 await page.setViewport({width:1280,height:800});await gotoApp(page,url);await ready();
 check('Fresh V3 battles enable saved faction fronts by default',await page.evaluate(()=>vf().__test.doctrineMode()&&vf().__v3.configuration().rules.doctrine===VFFrontline.DOCTRINE_VERSION));
 // New tests are kept separate from the VF-055 gate: old continuation remains
 // an independent oracle, while default tactical outcomes intentionally change.
 evidence.fronts=await page.evaluate(async()=>{
  const t=vf().__test,v=vf().__v3;await v.start({...v.configuration(),defender:'militia',attacker:'veyra',seed:56056,rules:{...v.defaultRules(),teamwork:'classic'},production:false,reinforceDefender:false,reinforceAttacker:false,squadrons:true});t.pause(true);
  const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.pending.length=0;st.options.production=st.options.reinforce=st.options.director=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  const fleet=[],capitals=[];
  for(let team=0;team<2;team++){
   for(let wingIndex=0;wingIndex<20;wingIndex++){
    const wing={id:560000+team*100+wingIndex,team,type:'fighter',members:[],commandSite:team?8:7,x:team?75000:69000,y:42000,vx:0,vy:0,alert:0,phase:wingIndex*.71,lane:0};st.groups.push(wing);
    for(let i=0;i<8;i++){
     const s=t.spawn(team,'fighter',team?75000:69000,42000+(i-3.5)*80,false);if(!s)throw Error('Wide-front fixture truncated');
     s.objective=wing.commandSite;s.systemId=1;s.homeStart=null;s.departAt=0;s.order=s.target=s.escortId=null;s.aiNext=9999;s.scan=0;s.angle=s.turret=team?Math.PI:0;s.group=wing;wing.members.push(s);fleet.push(s);
    }
   }
   for(let i=0;i<8;i++){
    const s=t.spawn(team,'cruiser',team?75200:68800,42000+(i-3.5)*700,false);s.objective=team?8:7;s.systemId=1;s.homeStart=null;s.departAt=0;s.order=s.target=s.escortId=null;s.aiNext=9999;s.scan=0;capitals.push(s);
   }
  }
  t.refreshSpatialIndex();t.setDoctrineCommitment(false);
  const old=fleet.map(s=>t.frontlineTransitGoal(s,{x:st.sites[s.objective].x,y:st.sites[s.objective].y}));
  t.setDoctrineCommitment(true);
  const rng=t.rngState(),goals=fleet.map(s=>t.doctrineTransitGoal(s,{x:st.sites[s.objective].x,y:st.sites[s.objective].y})),stats=t.doctrineStats();
  const span=arr=>Math.max(...arr)-Math.min(...arr);
  const sides=[0,1].map(team=>{
   const own=fleet.map((s,i)=>({s,g:goals[i],old:old[i]})).filter(r=>r.s.team===team);
   return{team,ships:own.length,forward:own.every(r=>r.g&&!r.g.stop&&(r.g.x-r.s.x)*(team?-1:1)>0),newSpan:span(own.map(r=>r.g.y)),oldSpan:span(own.map(r=>r.old.y)),distinctGoals:new Set(own.map(r=>Math.round(r.g.y/150))).size};
  });
  const memory=t.__save.getExtra().v2.doctrineOrders,rngUnchanged=rng===t.rngState(),fired=[new Set(),new Set()],trace=[];
  for(let second=1;second<=60;second++){
   t.step(60);for(const s of fleet)if(s.lastShot>0||s.componentState.shots>0)fired[s.team].add(s.id);
   if(second%10===0)trace.push({second,alive:[0,1].map(team=>fleet.filter(s=>s.alive&&s.team===team).length),engaged:[0,1].map(team=>fleet.filter(s=>s.alive&&s.team===team&&s.target?.alive).length),fired:fired.map(x=>x.size),impacts:st.destruction.impacts,rounds:st.rounds.length,wrecks:st.wrecks.length});
  }
  v.visitCamera({x:72000,y:42000,z:3});t.render();
  return{ships:fleet.length+capitals.length,sides,stats,memory,rngUnchanged,trace,fired:fired.map(x=>x.size),finite:t.invariants().finite,velocityEvents:t.invariants().validVelocityEvents,invalid:fleet.filter(s=>s.alive&&![s.x,s.y,s.vx,s.vy,s.hp,s.angle].every(Number.isFinite)).map(s=>({id:s.id,team:s.team,x:s.x,y:s.y,vx:s.vx,vy:s.vy,hp:s.hp,angle:s.angle,phase:s.pilot?.phase})),roster:t.rosterAudit().mismatches};
 });
 const f=evidence.fronts;
 check('Both fleets keep all 336 physical ships and share complete local contact plans',f.ships===336&&f.stats.cohorts===2&&f.stats.contacts>=16&&f.memory.plans.length===2&&f.memory.plans.every(p=>p[1].length>=8),f.stats);
 check('Wings receive wider moving approaches rather than one crowded contact lane',f.sides.every(s=>s.forward&&s.newSpan>s.oldSpan+600&&s.distinctGoals>8)&&f.rngUnchanged,f.sides);
 check('Both wider fighter fronts still close, shoot and cause physical impacts',f.fired.every(n=>n>=20)&&f.trace.at(-1).impacts>0,{fired:f.fired,trace:f.trace});
 check('Distributed fronts retain finite hull physics, legal projectile events and the complete roster',f.finite&&f.velocityEvents&&f.roster.length===0,f.roster);
 await page.screenshot({path:path.join(os.tmpdir(),'vf056-fronts-combat.png')});
 evidence.priority=await page.evaluate(async()=>{
  const t=vf().__test,v=vf().__v3;await v.start({...v.configuration(),defender:'helios',attacker:'veyra',seed:56056,rules:{...v.defaultRules(),teamwork:'classic'},production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);
  const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.pending.length=0;st.options.production=st.options.reinforce=st.options.director=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  const fleet=[];for(let team=0;team<2;team++)for(const type of ['fighter','bomber','frigate','cruiser','battleship','carrier']){
   const s=t.spawn(team,type,team?75000:69000,39000+fleet.length*280,false);s.objective=team?8:7;s.systemId=1;s.homeStart=null;s.departAt=0;s.order=s.target=s.escortId=null;s.aiNext=9999;s.scan=0;fleet.push(s);
  }t.refreshSpatialIndex();
  const rows=fleet.map(s=>{
   const n=st.sites[s.objective],g={x:n.x,y:n.y,stop:true},forward=t.doctrineTransitGoal(s,g);
   let manual=true;for(const kind of ['hold','move','attack']){s.order={kind,x:s.x+100,y:s.y,id:fleet.at(-1).id};manual=manual&&t.pilotTransitGoal(s,g)===g&&t.doctrineTransitGoal(s,g)===null;s.order=null;}
   s.retreating=true;const retreat=t.pilotTransitGoal(s,g)===g&&t.doctrineTransitGoal(s,g)===null;s.retreating=false;
   const warp={...g,warpDestination:{x:120000,y:42000}},transfer=t.pilotTransitGoal(s,warp)===warp&&t.doctrineTransitGoal(s,warp)===null;
   s.homeStart={x:s.x,y:s.y};s.departAt=st.sim+30;const staging=t.doctrineTransitGoal(s,g)===null;s.homeStart=null;
   s.transit={left:12};const transit=t.doctrineTransitGoal(s,g)===null;s.transit=null;
   s.warp=1;const warpOut=t.doctrineTransitGoal(s,g)===null;s.warp=0;
   s.target=fleet.find(e=>e.team!==s.team);const target=t.doctrineTransitGoal(s,g)===null;s.target=null;
   return{team:s.team,type:s.type,forward:!!forward&&!forward.stop,manual,retreat,transfer,staging,transit,warpOut,target};
  });
  const fighter=fleet[0],bomber=fleet[1],foe=fleet.find(s=>s.team===1&&s.type==='cruiser'),wing={id:999999,team:0,type:'bomber',members:[bomber],commandSite:7,x:bomber.x,y:bomber.y};
  st.groups.push(wing);bomber.group=wing;bomber.target=foe;fighter.target=foe;foe.x=bomber.x+650;foe.y=bomber.y;t.refreshSpatialIndex();t.setSandboxOption('squadrons',true);
  const fighterCover=t.squadronGoal(fighter,foe),bomberRally=t.squadronGoal(bomber,foe);
  fighter.escortId=999998;const regroup=t.squadronGoal(fighter,foe),regroupPhase=fighter.pilot.phase;
  return{rows,fighterOwnPass:fighterCover===null,bomberRally:!!bomberRally&&bomber.pilot.phase==='Rally strike',regroup:!!regroup&&regroupPhase==='Regroup'};
 });
 for(const r of evidence.priority.rows)check(`${r.team}/${r.type}: orders, withdrawal, transfer, staging and real firing locks retain priority`,r.forward&&r.manual&&r.retreat&&r.transfer&&r.staging&&r.transit&&r.warpOut&&r.target,r);
 check('Wide fronts retain independent fighter attacks, bomber windows and carrier-loss regroup',evidence.priority.fighterOwnPass&&evidence.priority.bomberRally&&evidence.priority.regroup,evidence.priority);
 evidence.factions=await page.evaluate(async()=>{
  const v=vf().__v3,t=vf().__test,rows=[];
  for(const faction of v.factions().filter(f=>['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra','stormglass','loom','inertial'].includes(f.key))){
   await v.start({...v.configuration(),defender:faction.key,attacker:faction.key,seed:56056,rules:{...v.defaultRules(),teamwork:'classic'},production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);
   const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.pending.length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
   const sides=[];
   for(let team=0;team<2;team++){
    const sign=team?-1:1,n=st.sites[team?8:7],type=faction.classes.includes('fighter')?'fighter':'cruiser';
    const s=t.spawn(team,type,team?75000:69000,40000,false),enemy=t.spawn(1-team,'cruiser',s.x+sign*900,s.y,false),host=t.spawn(team,faction.classes.includes('carrier')?'carrier':'cruiser',s.x-sign*150,s.y-150,false);
    for(const o of [s,enemy,host]){o.objective=n.id;o.systemId=1;o.homeStart=null;o.departAt=0;o.order=o.target=o.escortId=null;o.aiNext=9999;}
    s.group={id:560000,team,type,members:[s],commandSite:n.id};t.__save.syncShips(st.ships);t.refreshSpatialIndex();
    const nav=t.doctrineTransitGoal(s,{x:n.x,y:n.y});s.target=enemy;
    const attack=t.pilotCombatGoal(s,enemy,s.d),activePass=type!=='fighter'||s.pilot.phase==='Intercept'&&(attack.x-s.x)*sign>0;
    const cruiser=t.spawn(team,'cruiser',s.x-sign*1600,s.y+1200,false);cruiser.objective=n.id;cruiser.systemId=1;cruiser.homeStart=null;cruiser.order=null;cruiser.target=enemy;
    const positions=[];for(let i=0;i<12;i++){
     cruiser.group={id:560000+i,team,type:'cruiser',members:[cruiser],commandSite:n.id};const g=t.doctrineCombatGoal(cruiser,enemy,800);
     if(g)positions.push({x:g.x-enemy.x,y:g.y-enemy.y,r:Math.hypot(g.x-enemy.x,g.y-enemy.y),rear:(g.x-enemy.x)*sign<0});
    }
    const name=VFFrontline.doctrine(faction.key).name;
    sides.push({team,type,ownDesign:s.model.blueprint.faction===faction.key,forward:!!nav&&!nav.stop&&(nav.x-s.x)*sign>0,activePass,positions,name});
   }rows.push({faction:faction.key,sides});
  }return rows;
 });
 for(const row of evidence.factions)check(row.faction+': both sides retain unique component hulls and committed fighter attacks',row.sides.every(s=>s.ownDesign&&s.forward&&s.activePass),row);
 const expectedFactionKeys=['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra','stormglass','loom','inertial'];
 check('All sixteen legacy and three expansion factions expose distinct broad-front tactical identities',evidence.factions.length===19&&expectedFactionKeys.every(key=>evidence.factions.some(r=>r.faction===key))&&new Set(evidence.factions.map(r=>r.sides[0].name)).size===19);
 const by=Object.fromEntries(evidence.factions.map(r=>[r.faction,r.sides]));
 check('Firing-line and flank positions retain exact requested range on their own side',evidence.factions.every(r=>r.sides.every(s=>s.positions.every(p=>Math.abs(p.r-800)<1e-8&&p.rear))),evidence.factions.map(r=>({faction:r.faction,count:r.sides.map(s=>s.positions.length)})));
 check('Militia uses wider bilateral capital flanks than Aegis firing lines',by.militia.every((s,i)=>Math.max(...s.positions.map(p=>Math.abs(p.y)))>Math.max(...by.aegis[i].positions.map(p=>Math.abs(p.y)))+150&&s.positions.some(p=>p.y>0)&&s.positions.some(p=>p.y<0)),{militia:by.militia,aegis:by.aegis});
 check('Veyra paired wings converge from opposite sides at the same range',by.veyra.every(s=>s.positions.every((p,i)=>i%2===0||Math.abs(p.x-s.positions[i-1].x)<1e-8&&Math.abs(p.y+s.positions[i-1].y)<1e-8)),by.veyra);
 check('Imperial and Pirate broadside hulls retain their existing combat maneuver',by.imperium.every(s=>s.positions.length===0)&&by.pirates.every(s=>s.positions.length===0));
 evidence.focus=await page.evaluate(async()=>{
  const t=vf().__test,v=vf().__v3,rows=[];
  await v.start({...v.configuration(),defender:'machine',attacker:'machine',seed:56056,rules:{...v.defaultRules(),teamwork:'classic'},production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);t.setFactionTactics(true);
  for(let team=0;team<2;team++){
   const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.pending.length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
   const sign=team?-1:1,foes=[-1,1].map(side=>{const s=t.spawn(1-team,'cruiser',69000+sign*800,40000+side*180,false);s.x=s.px=69000+sign*800;s.y=s.py=40000+side*180;s.systemId=1;s.homeStart=null;s.order=s.target=null;return s;});
   const cells=[];for(let cell=0;cell<12;cell++){
    const members=[];for(let wing=0;wing<3;wing++){
     const s=t.spawn(team,'fighter',69000,40000,false);s.x=s.px=69000;s.y=s.py=40000;s.systemId=1;s.homeStart=null;s.order=s.target=s.escortId=null;s.group={id:560001+cell*3+wing,team,type:'fighter',members:[s],x:s.x,y:s.y,vx:0,vy:0,alert:0,phase:0,lane:0};members.push(s);
    }cells.push(members);
   }t.refreshSpatialIndex();
   const pick=s=>{t.__save.clearClaims();return t.scanTarget(s)?.id||0;};
   t.setDoctrineCommitment(false);const original=cells.flat().map(pick);t.setDoctrineCommitment(true);const selections=cells.map(m=>m.map(pick));
   const manual=cells[0].map(s=>{s.order={kind:'hold',x:s.x,y:s.y};const chosen=pick(s);s.order=null;return chosen;});
   const distant=cells[0][0];distant.x=foes[0].x-sign*20000;const sensorBounded=pick(distant)===0;
   rows.push({team,foeIds:foes.map(s=>s.id),original,selections,manual,sensorBounded});
  }return rows;
 });
 check('Machine three-wing cells share local target preferences while separate cells distribute fire',evidence.focus.every(r=>r.selections.every(ids=>new Set(ids).size===1&&r.foeIds.includes(ids[0]))&&new Set(r.selections.map(ids=>ids[0])).size===2),evidence.focus);
 check('Machine focus honors explicit orders, sensor range and the original disabled rule',evidence.focus.every(r=>new Set(r.original).size===1&&r.manual.every(id=>id===r.original[0])&&r.sensorBounded),evidence.focus);
 evidence.save=await page.evaluate(async()=>{
  const v=vf().__v3,t=vf().__test;await v.start({...v.configuration(),defender:'militia',attacker:'machine',seed:56056,rules:{...v.defaultRules(),teamwork:'classic'},production:true,reinforceDefender:true,reinforceAttacker:true});t.pause(true);
  for(let team=0;team<2;team++)for(let i=0;i<16;i++){
   const n=t.state().sites[team?8:7],s=t.spawn(team,'fighter',n.x+(team?1:-1)*1200,n.y-900+i*100,false);
   s.objective=n.id;s.systemId=1;s.homeStart=null;s.departAt=0;s.order=s.target=s.escortId=null;s.aiNext=9999;s.scan=0;s.angle=team?Math.PI:0;
  }t.refreshSpatialIndex();t.step(125);
  const norm=o=>Array.isArray(o)?o.map(norm):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().filter(k=>k!=='_staticMark').map(k=>[k,norm(o[k])])):o;
  const hash=async o=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(norm(o)))))).map(n=>n.toString(16).padStart(2,'0')).join('');
  const saved=await v.capture(),memory=saved.globals.extras.v2.doctrineOrders,before=await hash(saved);t.step(120);const uninterrupted=await hash(await v.capture());
  await v.load(saved);t.pause(true);const roundtrip=await hash(await v.capture());t.step(120);const resumed=await hash(await v.capture());
  const atomicBefore=await hash(await v.capture()),rejects=[];
  for(const corrupt of ['version','mismatch','future','duplicate','site','target','classic']){
   const bad=JSON.parse(JSON.stringify(saved));
   if(corrupt==='version')bad.globals.extras.v2.doctrine='doctrine-unknown';
   if(corrupt==='mismatch')delete bad.globals.extras.player.rules.doctrine;
   if(corrupt==='future')bad.globals.extras.v2.doctrineOrders={frame:999999,plans:[]};
   if(corrupt==='duplicate')bad.globals.extras.v2.doctrineOrders={frame:0,plans:[['0:7',[1]],['0:7',[2]]]};
   if(corrupt==='site')bad.globals.extras.v2.doctrineOrders={frame:0,plans:[['0:9999',[1]]]};
   if(corrupt==='target')bad.globals.extras.v2.doctrineOrders={frame:0,plans:[['0:7',[-1]]]};
   if(corrupt==='classic')bad.globals.extras.player.rules.doctrine='classic';
   let rejected=false;try{await v.load(bad);}catch{rejected=true;}rejects.push({corrupt,rejected,atomic:atomicBefore===await hash(await v.capture())});
  }
  return{tick:saved.savedAt.tick,memory,before,roundtrip,uninterrupted,resumed,rejects,finite:t.invariants().finite,roster:t.rosterAudit().mismatches};
 });
 const s=evidence.save;check('Mid-frame save preserves committed doctrine plans and exact portable continuation',s.tick%12!==0&&s.memory?.plans.length>0&&s.before===s.roundtrip&&s.uninterrupted===s.resumed&&s.finite&&s.roster.length===0,s);
 check('Invalid doctrine versions and decision plans reject atomically',s.rejects.every(r=>r.rejected&&r.atomic),s.rejects);
 if(process.env.VF_FRONTS_REFERENCE_URL){
  const scene=async base=>{await gotoApp(page,base);await ready();const start=async()=>{const v=vf().__v3;await v.start({...v.configuration(),defender:'helios',attacker:'veyra',seed:56056,rules:{...v.defaultRules(),teamwork:'classic'},production:true,reinforceDefender:true,reinforceAttacker:true});vf().__test.pause(true);if(typeof vf().__test.setSpectacle==='function')vf().__test.setSpectacle(false);};await page.evaluate(start);await page.reload({waitUntil:'load'});await ready();await page.evaluate(start);};
  await scene(process.env.VF_FRONTS_REFERENCE_URL);await page.evaluate(()=>vf().__test.step(605));const archive=await page.evaluate(()=>vf().__v3.capture());await page.evaluate(()=>vf().__test.step(120));const before=await snapshot();
  await scene(url);await page.evaluate(async archive=>{await vf().__v3.load(archive);vf().__test.pause(true);vf().__test.step(120);},archive);const after=await snapshot();
  evidence.archive={reference:process.env.VF_FRONTS_REFERENCE_URL,before,after,legacyMode:await page.evaluate(()=>!vf().__test.doctrineMode()&&vf().__test.frontlineMode())};
  check('Frozen VF-055 frontline battles resume with exact full state and both painted canvases',evidence.archive.legacyMode&&Object.keys(before).every(k=>before[k]===after[k]),evidence.archive);
 }
 await page.screenshot({path:path.join(os.tmpdir(),'vf056-fronts-desktop.png')});
 await page.setViewport({width:390,height:844});await page.click('#v2Workspace');await page.screenshot({path:path.join(os.tmpdir(),'vf056-fronts-mobile.png')});
 check('Broad-front battles retain usable responsive faction controls',await page.evaluate(()=>{const d=document.getElementById('v2Dialog');return d.scrollWidth<=d.clientWidth+1&&document.getElementById('v2Defender')&&document.getElementById('v2Attacker');}));
 evidence.backends=await readBackendStatus(page);check('No page or console errors',errors.length===0,errors);reporter.summary('broad battle fronts');completed=true;
}catch(error){fatalError=String(error);throw error;
}finally{
 evidence.browser=await browser.version();evidence.modules=Object.fromEntries(['03-main.js','15-frontline.js'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(new URL('../modular/js/'+name,import.meta.url))).digest('hex')]));
 evidence.result={fails:reporter.fails,skips:reporter.skips,completed,fatalError};if(process.env.VF_FRONTS_REPORT)fs.writeFileSync(process.env.VF_FRONTS_REPORT,JSON.stringify(evidence,null,2)+'\n');await browser.close();
}reporter.applyExit();
