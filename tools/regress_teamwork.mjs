// Historical fleet invariants cover the 19 prior factions; added Frontier
// mechanics and doctrine are verified separately by regress_frontier.
// VF-057: observed fleet decisions, intervention, reserves and portable memory.
import fs from 'node:fs';
import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter,readBackendStatus} from './harness.mjs';
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter();
const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
const evidence={label:'VF-057 physical fleet teamwork; fixed-tick CPU/Canvas software Chromium, hardware FPS unqualified',url,args,checks:[],errors};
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
 check('Fresh V3 battles enable versioned fleet teamwork',await page.evaluate(()=>vf().__test.teamworkMode()&&vf().__v3.configuration().rules.teamwork===VFTeamwork.VERSION));
 evidence.intervention=await page.evaluate(async()=>{
  const t=vf().__test,v=vf().__v3;await v.start({...v.configuration(),defender:'militia',attacker:'veyra',seed:57057,rules:v.defaultRules(),production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);
  const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.pending.length=0;st.options.production=st.options.reinforce=st.options.director=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  const helpers=[],injured=[],pursuers=[];
  const init=(s,team)=>{const n=st.sites[team?8:7];s.objective=n.id;s.systemId=1;s.homeStart=null;s.departAt=0;s.order=s.target=s.escortId=null;s.aiNext=9999;s.scan=9999;s.angle=s.turret=team?Math.PI:0;return s;};
  for(let team=0;team<2;team++){
   const n=st.sites[team?8:7],sign=team?-1:1,ally=init(t.spawn(team,'cruiser',n.x+sign*500,n.y-1600,false),team),foe=init(t.spawn(1-team,'cruiser',ally.x+sign*600,ally.y,false),1-team);
   // Deliberate strategic-state fixture: no synthetic repair/damage is counted.
   // Physical firing and hull events are exercised separately below.
   ally.structure=.55;ally.target=foe;foe.target=ally;injured.push(ally);pursuers.push(foe);
   for(let wing=0;wing<30;wing++)for(const type of ['fighter','frigate']){
    const s=init(t.spawn(team,type,n.x-sign*3200,n.y-2300+wing*45,false),team);
    s.group={id:570000+team*100+wing,team,type,members:[s],commandSite:n.id,x:s.x,y:s.y,vx:0,vy:0,alert:0,phase:wing*.71,lane:0};st.groups.push(s.group);helpers.push(s);
   }
  }
  t.refreshSpatialIndex();t.setTeamworkCommitment(true);
  const rng=t.rngState(),physical=JSON.stringify(st.ships.filter(s=>s.alive).map(s=>[s.id,s.hp,s.structure,s.componentState.health,s.shield]));
  const rows=helpers.map(s=>{const n=st.sites[s.objective],g=t.teamworkTransitGoal(s,{x:n.x,y:n.y}),memory=t.__save.getExtra().v2.teamworkOrders,plan=memory.plans.find(([key])=>key===s.team+':'+n.id)[1],decision=VFTeamwork.decision(s,plan,s.factionKey,n);return{id:s.id,team:s.team,type:s.type,decision,goal:g,phase:s.pilot?.phase,forward:!!g&&!g.stop&&(g.x-s.x)*(s.team?-1:1)>0};});
  const memory=t.__save.getExtra().v2.teamworkOrders,stats=t.teamworkStats(),rngUnchanged=rng===t.rngState(),unchanged=physical===JSON.stringify(st.ships.filter(s=>s.alive).map(s=>[s.id,s.hp,s.structure,s.componentState.health,s.shield]));
  // Unseen contacts are in the spatial query, but cannot enter the teamwork
  // portfolio. Shrinking actual sensor power also removes an existing lock.
  const hidden=init(t.spawn(1,'fighter',st.sites[7].x+900,st.sites[7].y-1600,false),1);hidden.target=null;t.refreshSpatialIndex();
  const observed=VFTeamwork.plan(st.ships.filter(s=>s.alive),0,1,st.sites[7],t.sensorRange),observedOnly=observed.contacts.includes(pursuers[0].id)&&!observed.contacts.includes(hidden.id);
  const ally=injured[0],oldOutput=ally.componentState.output,oldSensor=ally.d.sensor;ally.componentState.output={...oldOutput,sensor:0};ally.d={...ally.d,sensor:100};
  const bounded=VFTeamwork.plan(st.ships.filter(s=>s.alive),0,1,st.sites[7],t.sensorRange).contacts.includes(pursuers[0].id)===false;ally.componentState.output=oldOutput;ally.d={...ally.d,sensor:oldSensor};
  // These preference checks use real engine-created hulls and current pursuers.
  const p=memory.plans.find(([key])=>key==='0:7')[1],context=VFTeamwork.targetContext(p),first=VFTeamwork.targetWeight(context,pursuers[0]);pursuers[0].target=helpers[0];const stale=VFTeamwork.targetWeight(context,pursuers[0]);pursuers[0].target=injured[0];
  return{rows,memory,stats,rngUnchanged,physicalUnchanged:unchanged,observedOnly,sensorBounded:bounded,softPursuer:first<1&&stale===1};
 });
 const i=evidence.intervention;
 check('Shared fleet plans retain observed pursuers and both-side decisions',i.memory.plans.length===2&&i.stats.cohorts===2&&i.memory.plans.every(([,p])=>p.contacts.length>0),i.stats);
 check('Both fleets send larger escorts to intervene and commit rear reserves', [0,1].every(team=>i.rows.some(r=>r.team===team&&r.type==='frigate'&&r.decision.kind==='support'&&r.forward)&&i.rows.some(r=>r.team===team&&r.decision.kind==='reserve'&&r.forward)),i.rows);
 check('Fighter relief decisions remain moving attacks rather than escort parking',i.rows.filter(r=>r.type==='fighter').every(r=>r.forward),i.rows.filter(r=>r.type==='fighter'));
 check('Fleet knowledge respects actual sensors and excludes merely nearby unseen contacts',i.observedOnly&&i.sensorBounded,{observedOnly:i.observedOnly,sensorBounded:i.sensorBounded});
 check('Support preferences follow current pursuers without healing, buffs or RNG changes',i.softPursuer&&i.physicalUnchanged&&i.rngUnchanged,{softPursuer:i.softPursuer,physicalUnchanged:i.physicalUnchanged,rngUnchanged:i.rngUnchanged});

 evidence.priority=await page.evaluate(()=>{
  const t=vf().__test,st=t.state(),rows=[];
  for(const s of st.ships.filter(s=>s.alive&&['fighter','frigate','cruiser'].includes(s.type))){
   const n=st.sites[s.objective],goal={x:n.x,y:n.y,stop:true},oldTarget=s.target;s.target=null;
   let orders=true;for(const kind of ['hold','move','attack']){s.order={kind,x:s.x+100,y:s.y,id:st.ships.find(q=>q.alive&&q.team!==s.team).id};orders=orders&&t.teamworkTransitGoal(s,goal)===null&&t.pilotTransitGoal(s,goal)===goal;s.order=null;}
   s.retreating=true;const retreat=t.teamworkTransitGoal(s,goal)===null&&t.pilotTransitGoal(s,goal)===goal;s.retreating=false;
   s.homeStart={x:s.x,y:s.y};s.departAt=st.sim+30;const staging=t.teamworkTransitGoal(s,goal)===null;s.homeStart=null;s.departAt=0;
   s.transit={left:12};const transit=t.teamworkTransitGoal(s,goal)===null;s.transit=null;s.warp=1;const warp=t.teamworkTransitGoal(s,goal)===null;s.warp=0;
   const jump={...goal,warpDestination:{x:120000,y:42000}},transfer=t.teamworkTransitGoal(s,jump)===null;
   s.target=st.ships.find(q=>q.alive&&q.team!==s.team);const active=t.teamworkTransitGoal(s,goal)===null;s.target=oldTarget;
   rows.push({team:s.team,type:s.type,orders,retreat,staging,transit,warp,transfer,active});
  }
  return rows;
 });
 check('Teamwork retains manual commands, repairs, staging, transit and active sensor-lock priorities',evidence.priority.every(r=>r.orders&&r.retreat&&r.staging&&r.transit&&r.warp&&r.transfer&&r.active),evidence.priority);

 evidence.factions=await page.evaluate(async()=>{
  const t=vf().__test,v=vf().__v3,rows=[];
  for(const faction of v.factions().filter(f=>['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra','stormglass','loom','inertial'].includes(f.key))){
   await v.start({...v.configuration(),defender:faction.key,attacker:faction.key,seed:57057,rules:v.defaultRules(),production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);
   const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.pending.length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
   const sides=[];for(let team=0;team<2;team++){
    const n=st.sites[team?8:7],sign=team?-1:1,type=faction.classes.includes('fighter')?'fighter':'cruiser';
    const ally=t.spawn(team,'cruiser',n.x+sign*400,n.y-2000,false),foe=t.spawn(1-team,'cruiser',n.x+sign*1000,n.y-2000,false),s=t.spawn(team,type,n.x-sign*3200,n.y-2200,false);
    for(const q of [ally,foe,s]){q.objective=n.id;q.systemId=1;q.homeStart=null;q.departAt=0;q.order=q.escortId=null;q.aiNext=9999;}
    ally.structure=.55;ally.target=foe;foe.target=ally;s.target=null;s.group={id:570000,team,type,members:[s],commandSite:n.id,x:s.x,y:s.y};t.refreshSpatialIndex();t.setTeamworkCommitment(true);
    const nav=t.teamworkTransitGoal(s,{x:n.x,y:n.y});s.target=foe;foe.x=s.x+sign*900;foe.y=s.y;t.refreshSpatialIndex();
    const combat=t.pilotCombatGoal(s,foe,s.d),active=type!=='fighter'||s.pilot.phase==='Intercept'&&combat&&!combat.stop&&(combat.x-s.x)*sign>0;
    sides.push({team,type,ownDesign:s.model.blueprint.faction===faction.key,forward:!!nav&&!nav.stop&&(nav.x-s.x)*sign>0,active,name:VFTeamwork.profile(faction.key).name});
   }
   rows.push({faction:faction.key,sides});
  }
  return rows;
 });
 for(const row of evidence.factions)check(row.faction+': physical faction hulls commit and fighters retain their own passes',row.sides.every(s=>s.ownDesign&&s.forward&&s.active),row);
 const expectedFactionKeys=['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra','stormglass','loom','inertial'];
 check('Sixteen legacy and three expansion factions retain distinct teamwork profiles',evidence.factions.length===19&&expectedFactionKeys.every(key=>evidence.factions.some(row=>row.faction===key))&&new Set(evidence.factions.map(row=>row.sides[0].name)).size===19);

 evidence.physical=await page.evaluate(async()=>{
  const t=vf().__test,v=vf().__v3;await v.start({...v.configuration(),defender:'militia',attacker:'veyra',seed:57057,rules:v.defaultRules(),production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);
  const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.pending.length=0;st.options.production=st.options.reinforce=st.options.director=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  const fleet=[];for(let team=0;team<2;team++)for(let k=0;k<32;k++){
   const s=t.spawn(team,'fighter',team?72400:71600,39900+k*55,false);s.objective=6;s.systemId=1;s.homeStart=null;s.departAt=0;s.target=s.order=s.escortId=null;s.aiNext=9999;s.scan=0;s.angle=s.turret=team?Math.PI:0;fleet.push(s);
  }t.refreshSpatialIndex();const fired=[new Set(),new Set()];
  for(let second=0;second<20;second++){t.step(60);for(const s of fleet)if(s.lastShot>0||s.componentState.shots>0)fired[s.team].add(s.id);}
  v.visitCamera({x:72000,y:41000,z:5});t.render();
  return{fired:fired.map(s=>s.size),impacts:st.destruction.impacts,finite:t.invariants().finite,velocityEvents:t.invariants().validVelocityEvents,roster:t.rosterAudit().mismatches};
 });
 check('Both teamwork fleets keep real fighter shots, physical impacts and finite component physics',evidence.physical.fired.every(n=>n>0)&&evidence.physical.impacts>0&&evidence.physical.finite&&evidence.physical.velocityEvents&&evidence.physical.roster.length===0,evidence.physical);
 await page.screenshot({path:path.join(os.tmpdir(),'vf057-teamwork-combat.png')});

 evidence.save=await page.evaluate(async()=>{
  const t=vf().__test,v=vf().__v3;await v.start({...v.configuration(),defender:'militia',attacker:'machine',seed:57057,rules:v.defaultRules(),production:true,reinforceDefender:true,reinforceAttacker:true});t.pause(true);
  for(let team=0;team<2;team++)for(let k=0;k<12;k++){const n=t.state().sites[team?8:7],s=t.spawn(team,'fighter',n.x+(team?1:-1)*900,n.y-1600+k*100,false);s.objective=n.id;s.systemId=1;s.homeStart=null;s.departAt=0;s.order=s.target=s.escortId=null;s.aiNext=9999;s.scan=0;}
  for(let team=0;team<2;team++){
   const n=t.state().sites[team?8:7],sign=team?-1:1,ally=t.spawn(team,'cruiser',n.x+sign*500,n.y-2000,false),foe=t.spawn(1-team,'cruiser',n.x+sign*1100,n.y-2000,false);
   for(const s of [ally,foe]){s.objective=n.id;s.systemId=1;s.homeStart=null;s.departAt=0;s.order=s.escortId=null;s.aiNext=s.scan=9999;}ally.target=foe;foe.target=ally;
  }
  t.refreshSpatialIndex();t.step(125);
  // A separate unobserved home cohort explicitly commits an empty portfolio.
  // Save both emptiness and full observed portfolios within this same frame.
  const home=t.state().sites[1],idle=t.spawn(0,'fighter',home.x-900,home.y-2000,false);idle.objective=home.id;idle.systemId=home.system;idle.homeStart=null;idle.departAt=0;idle.order=idle.target=idle.escortId=null;idle.aiNext=idle.scan=9999;t.refreshSpatialIndex();t.teamworkTransitGoal(idle,{x:home.x,y:home.y});
  const norm=o=>Array.isArray(o)?o.map(norm):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().filter(k=>k!=='_staticMark').map(k=>[k,norm(o[k])])):o;
  const hash=async o=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(norm(o)))))).map(n=>n.toString(16).padStart(2,'0')).join('');
  const saved=await v.capture(),memory=saved.globals.extras.v2.teamworkOrders,before=await hash(saved);t.step(120);const uninterrupted=await hash(await v.capture());
  await v.load(saved);t.pause(true);const roundtrip=await hash(await v.capture());t.step(120);const resumed=await hash(await v.capture()),atomicBefore=await hash(await v.capture()),rejects=[];
  for(const corrupt of ['version','mismatch','future','duplicate','site','team','system','target','pressure','classic']){
   const bad=JSON.parse(JSON.stringify(saved)),p=bad.globals.extras.v2.teamworkOrders;
   if(corrupt==='version')bad.globals.extras.v2.teamwork='teamwork-unknown';
   if(corrupt==='mismatch')delete bad.globals.extras.player.rules.teamwork;
   if(corrupt==='future')p.frame=999999;
   if(corrupt==='duplicate')p.plans.push(p.plans[0]);
   if(corrupt==='site')p.plans[0][0]='0:99999';
   if(corrupt==='team')p.plans[0][1].team=1-p.plans[0][1].team;
   if(corrupt==='system')p.plans[0][1].system=99;
   if(corrupt==='target')p.plans[0][1].contacts.push(-1);
   if(corrupt==='pressure')p.plans[0][1].pressure[0]=-1;
   if(corrupt==='classic')bad.globals.extras.player.rules.teamwork='classic';
   let rejected=false;try{await v.load(bad);}catch{rejected=true;}rejects.push({corrupt,rejected,atomic:atomicBefore===await hash(await v.capture())});
  }
  return{tick:saved.savedAt.tick,memory,before,roundtrip,uninterrupted,resumed,rejects,finite:t.invariants().finite,roster:t.rosterAudit().mismatches};
 });
 const s=evidence.save;
 check('Mid-frame portable saves preserve observed and empty teamwork decisions and exact continuation',s.tick%12!==0&&s.memory?.plans.some(([,p])=>p.contacts.length>0)&&s.memory.plans.some(([,p])=>p.contacts.length===0)&&s.before===s.roundtrip&&s.uninterrupted===s.resumed&&s.finite&&s.roster.length===0,s);
 check('Malformed teamwork rules and site/side decision plans reject atomically',s.rejects.every(r=>r.rejected&&r.atomic),s.rejects);
 if(process.env.VF_TEAMWORK_REFERENCE_URL){
  const scene=async base=>{await gotoApp(page,base);await ready();const start=async()=>{const v=vf().__v3;await v.start({...v.configuration(),defender:'helios',attacker:'veyra',seed:57057,rules:v.defaultRules(),production:true,reinforceDefender:true,reinforceAttacker:true});vf().__test.pause(true);if(typeof vf().__test.setSpectacle==='function')vf().__test.setSpectacle(false);};await page.evaluate(start);await page.reload({waitUntil:'load'});await ready();await page.evaluate(start);};
  await scene(process.env.VF_TEAMWORK_REFERENCE_URL);await page.evaluate(()=>vf().__test.step(605));const archive=await page.evaluate(()=>vf().__v3.capture());await page.evaluate(()=>vf().__test.step(120));const before=await snapshot();
  await scene(url);await page.evaluate(async archive=>{await vf().__v3.load(archive);vf().__test.pause(true);vf().__test.step(120);},archive);const after=await snapshot();
  evidence.archive={reference:process.env.VF_TEAMWORK_REFERENCE_URL,before,after,legacyMode:await page.evaluate(()=>!vf().__test.teamworkMode()&&vf().__test.doctrineMode())};
  check('Frozen VF-056 battles retain exact full state and both canvases without the new teamwork marker',evidence.archive.legacyMode&&Object.keys(before).every(k=>before[k]===after[k]),evidence.archive);
 }
 await page.screenshot({path:path.join(os.tmpdir(),'vf057-teamwork-desktop.png')});
 evidence.backends=await readBackendStatus(page);check('No page or console errors',errors.length===0,errors);reporter.summary('physical fleet teamwork');completed=true;
}catch(error){fatalError=String(error);throw error;
}finally{
 evidence.browser=await browser.version();evidence.modules=Object.fromEntries(['03-main.js','15-frontline.js','17-fleet-teamwork.js'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(new URL('../modular/js/'+name,import.meta.url))).digest('hex')]));
 evidence.result={fails:reporter.fails,skips:reporter.skips,completed,fatalError};if(process.env.VF_TEAMWORK_REPORT)fs.writeFileSync(process.env.VF_TEAMWORK_REPORT,JSON.stringify(evidence,null,2)+'\n');await browser.close();
}reporter.applyExit();
