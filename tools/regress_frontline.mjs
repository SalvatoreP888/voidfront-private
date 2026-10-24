// VF-055: real frontline flight, both-side combat, command priority and archives.
import fs from 'node:fs';
import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter,readBackendStatus} from './harness.mjs';
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter();
const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
const evidence={label:'VF-055 real fixed-tick CPU/Canvas frontline flight; software Chromium, hardware FPS unqualified',url,args,checks:[],errors};
const check=(name,pass,detail)=>{reporter.check(name,pass,JSON.stringify(detail));evidence.checks.push({name,pass,detail});};
const ready=async()=>{await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));};
const screenshot=name=>path.join(os.tmpdir(),'vf055-'+name+'.png');
let completed=false,fatalError=null;
try{
 await page.setViewport({width:1280,height:800});await gotoApp(page,url);await ready();
 check('Fresh V3 battles enable frontline commitment by default',await page.evaluate(()=>vf().__test.frontlineMode()&&vf().__v3.configuration().rules.frontline===VFFrontline.VERSION));
 await page.click('#v2Workspace');await page.select('#v2Defender','helios');await page.select('#v2Attacker','veyra');await page.click('#v2Start');
 await page.waitForFunction(()=>!document.getElementById('v2Dialog').open&&vf().__v3.configuration().defender==='helios');await page.evaluate(()=>vf().__test.pause(true));
 check('Visible Start commits both selected factions to the new front',await page.evaluate(()=>vf().__test.frontlineMode()&&[0,1].every(team=>vf().__test.state().ships.some(s=>s.alive&&s.team===team))));
 // This historical VF-055 gate pins its own frontline rule; VF-056 doctrine
 // behavior is qualified separately by regress_fronts.mjs.
 await page.evaluate(()=>{vf().__test.setTeamworkCommitment?.(false);vf().__test.setDoctrineCommitment?.(false);});
 evidence.battle=await page.evaluate(async()=>{
  const t=vf().__test,v=vf().__v3;await v.start({...v.configuration(),seed:55055,rules:{...v.defaultRules(),doctrine:'classic',teamwork:'classic'},production:false,reinforceDefender:false,reinforceAttacker:false,squadrons:true});t.pause(true);
  const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.pending.length=0;st.options.production=st.options.reinforce=st.options.director=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  const fleet=[],anchors=[st.sites[7],st.sites[8]];t.setFrontlineCommitment(false);
  for(let team=0;team<2;team++)for(let i=0;i<160;i++){
   const n=anchors[team],s=t.spawn(team,'fighter',n.x+(team?1:-1)*1200+(i%16)*80,n.y+(Math.floor(i/16)-5)*80,false);
   if(!s)throw Error('Frontline fixture truncated');s.objective=n.id;s.systemId=n.system;s.homeStart=null;s.departAt=0;s.order=s.target=s.escortId=null;s.aiNext=9999;s.scan=0;s.angle=s.turret=team?Math.PI:0;fleet.push(s);
  }
  t.refreshSpatialIndex();const old=fleet.map(s=>t.pilotTransitGoal(s,{x:anchors[s.team].x,y:anchors[s.team].y}));
  for(let i=0;i<fleet.length;i++){const s=fleet[i],g=old[i];s.x=s.px=g.x;s.y=s.py=g.y;s.vx=s.vy=s.pvx=s.pvy=0;s.aiVel=null;}
  const positions=fleet.map(s=>({x:s.x,y:s.y}));t.setFrontlineCommitment(true);t.refreshSpatialIndex();
  const goals=fleet.map(s=>t.pilotTransitGoal(s,{x:anchors[s.team].x,y:anchors[s.team].y})),cache=t.frontlineStats();
  const fired=[new Set(),new Set()],damage=[false,false],trace=[];
  for(let second=1;second<=120;second++){
   t.step(60);
   for(const s of fleet){if(s.lastShot>0||s.componentState.shots>0)fired[s.team].add(s.id);if(s.hp<s.d.hp||!s.alive)damage[s.team]=true;}
   if(second%10===0)trace.push({second,alive:[0,1].map(team=>fleet.filter(s=>s.alive&&s.team===team).length),engaged:[0,1].map(team=>fleet.filter(s=>s.alive&&s.team===team&&s.target?.alive).length),fired:fired.map(set=>set.size),advance:[0,1].map(team=>fleet.reduce((sum,s,i)=>sum+(s.team===team?(s.x-positions[i].x)*(team?-1:1):0),0)/160),impacts:st.destruction.impacts});
  }
  v.visitCamera({x:72000,y:42000,z:3});t.render();
  return{rosterSize:fleet.length,oldParking:old.every(g=>g.stop),forward:goals.every((g,i)=>!g.stop&&(g.x-positions[i].x)*(fleet[i].team?-1:1)>0),cache,trace,damage,fired:fired.map(set=>set.size),finite:t.invariants().finite,velocityEvents:t.invariants().validVelocityEvents,roster:t.rosterAudit().mismatches};
 });
 const b=evidence.battle;check('All 320 previously parked fighters receive moving forward goals',b.rosterSize===320&&b.oldParking&&b.forward,b.cache);
 check('Frontline search is shared across two team/objective cohorts',b.cache.cohorts===2,b.cache);
 check('Both fleets physically close the distance within 20 seconds',b.trace.find(r=>r.second===20).advance.every(n=>n>600),b.trace);
 check('Both fighter fleets independently fire and take real damage',b.fired.every(n=>n>=40)&&b.damage.every(Boolean)&&b.trace.at(-1).impacts>0,{fired:b.fired,damage:b.damage,trace:b.trace});
 check('The battle retains finite physics, valid projectile events and the complete roster',b.finite&&b.velocityEvents&&b.roster.length===0,b.roster);
 await page.screenshot({path:screenshot('frontline-combat')});
 evidence.priority=await page.evaluate(async()=>{
  const t=vf().__test,v=vf().__v3;await v.start({...v.configuration(),defender:'helios',attacker:'veyra',seed:55055,rules:{...v.defaultRules(),doctrine:'classic',teamwork:'classic'},production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);
  const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=0;st.options.production=st.options.reinforce=st.options.director=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  const fleet=[];for(let team=0;team<2;team++)for(const type of ['fighter','bomber','frigate','cruiser','battleship','carrier']){
   const s=t.spawn(team,type,team?75000:69000,39000+fleet.length*280,false);s.objective=team?8:7;s.systemId=1;s.homeStart=null;s.target=null;s.order=null;s.aiNext=9999;s.scan=0;fleet.push(s);
  }t.refreshSpatialIndex();
  const rows=fleet.map(s=>{
   const n=st.sites[s.objective],g={x:n.x,y:n.y,stop:true},forward=t.frontlineTransitGoal(s,g);
   let manual=true;for(const kind of ['hold','move','attack']){s.order={kind,x:s.x+100,y:s.y,id:fleet.at(-1).id};manual=manual&&t.pilotTransitGoal(s,g)===g;s.order=null;}
   s.retreating=true;const retreat=t.pilotTransitGoal(s,g)===g;s.retreating=false;
   const warp={...g,warpDestination:{x:120000,y:42000}},transfer=t.pilotTransitGoal(s,warp)===warp;
   s.homeStart={x:s.x,y:s.y};s.departAt=st.sim+30;const staging=t.frontlineTransitGoal(s,g)===null;s.homeStart=null;
   s.target=fleet.find(e=>e.team!==s.team);const target=t.frontlineTransitGoal(s,g)===null;s.target=null;
   return{team:s.team,type:s.type,forward:!!forward&&!forward.stop,manual,retreat,transfer,staging,target,maxSpeed:s.d.v};
  });
  const fighter=fleet[0],bomber=fleet[1],foe=fleet.find(s=>s.team===1&&s.type==='cruiser'),wing={id:999999,team:0,type:'bomber',members:[bomber],commandSite:7,x:bomber.x,y:bomber.y};
  st.groups.push(wing);bomber.group=wing;bomber.target=foe;fighter.target=foe;foe.x=bomber.x+650;foe.y=bomber.y;t.refreshSpatialIndex();t.setSandboxOption('squadrons',true);
  const fighterCover=t.squadronGoal(fighter,foe),bomberRally=t.squadronGoal(bomber,foe);
  fighter.escortId=999998;const regroup=t.squadronGoal(fighter,foe),regroupPhase=fighter.pilot.phase;
  fighter.escortId=null;fighter.target=null;fighter.pilot.regroupUntil=0;for(const s of fleet)if(s.team===1)s.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();t.setFrontlineCommitment(true);
  const first=t.frontlineTransitGoal(fighter,{x:st.sites[7].x,y:st.sites[7].y}),oldTime=st.sim;t.__save.setScalars({...st,sim:oldTime+30,seed:t.rngState()});
  const next=t.frontlineTransitGoal(fighter,{x:st.sites[7].x,y:st.sites[7].y});
  return{rows,fighterOwnPass:fighterCover===null,bomberRally:!!bomberRally&&bomber.pilot.phase==='Rally strike',regroup:!!regroup&&regroupPhase==='Regroup',movingPatrol:!first.stop&&!next.stop&&(first.x!==next.x||first.y!==next.y)};
 });
 for(const row of evidence.priority.rows)check(`${row.team}/${row.type}: advances without overriding commands, retreat, transfers, staging or firing locks`,row.forward&&row.manual&&row.retreat&&row.transfer&&row.staging&&row.target,row);
 check('Fighters attack independently; bomber rally windows and carrier-loss regroup remain',evidence.priority.fighterOwnPass&&evidence.priority.bomberRally&&evidence.priority.regroup,evidence.priority);
 check('A clear front produces a moving fighter patrol instead of a parking grid',evidence.priority.movingPatrol);
 evidence.factions=await page.evaluate(async()=>{
  const v=vf().__v3,t=vf().__test,rows=[];
  for(const faction of v.factions().filter(f=>['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra','stormglass','loom','inertial','frontier'].includes(f.key))){
   await v.start({...v.configuration(),defender:faction.key,attacker:faction.key,seed:55055,rules:{...v.defaultRules(),doctrine:'classic',teamwork:'classic'},production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);
   const st=t.state();for(const s of st.ships)s.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
   const fleet=[];for(let team=0;team<2;team++){
    const n=st.sites[team?8:7],type=faction.classes.includes('fighter')?'fighter':'cruiser',s=t.spawn(team,type,n.x+(team?1:-1)*800,n.y-1500,false);
    s.objective=n.id;s.systemId=1;s.homeStart=null;s.departAt=0;s.order=s.target=s.escortId=null;s.aiNext=9999;fleet.push(s);
   }
   const engagements=fleet.map(s=>{
    if(s.type!=='fighter')return null;
    const sign=s.team?-1:1,host=t.spawn(s.team,faction.classes.includes('carrier')?'carrier':'cruiser',s.x-sign*150,s.y-150,false),enemy=t.spawn(1-s.team,'cruiser',s.x+sign*900,s.y,false);
    for(const o of [host,enemy]){o.objective=s.objective;o.systemId=1;o.homeStart=null;o.order=null;o.target=null;}
    return enemy;
   });t.__save.syncShips(st.ships);t.refreshSpatialIndex();
   rows.push({faction:faction.key,sides:fleet.map((s,i)=>{const n=st.sites[s.objective],g=t.frontlineTransitGoal(s,{x:n.x,y:n.y});let activePass=true;
    if(engagements[i]){s.target=engagements[i];const combat=t.pilotCombatGoal(s,s.target,s.d);activePass=s.pilot.phase==='Intercept'&&(combat.x-s.x)*(s.team?-1:1)>0;}
    return{team:s.team,type:s.type,ownDesign:s.model.blueprint.faction===faction.key,forward:!!g&&!g.stop&&(g.x-s.x)*(s.team?-1:1)>0,activePass};})});
  }return rows;
 });
 for(const row of evidence.factions)check(row.faction+': both fleets advance and fighters commit their own attack passes',row.sides.every(s=>s.forward&&s.ownDesign&&s.activePass),row);
 evidence.save=await page.evaluate(async()=>{
  const v=vf().__v3,t=vf().__test;await v.start({...v.configuration(),defender:'helios',attacker:'veyra',seed:55055,rules:{...v.defaultRules(),doctrine:'classic',teamwork:'classic'},production:true,reinforceDefender:true,reinforceAttacker:true});t.pause(true);
  // Opening home ships are still staging. Add real front patrols to exercise
  // a positive cached contact halfway through its 12-tick decision frame.
  for(let team=0;team<2;team++)for(let i=0;i<4;i++){
   const n=t.state().sites[team?8:7],s=t.spawn(team,'fighter',n.x+(team?1:-1)*1200,n.y-900+i*100,false);
   s.objective=n.id;s.systemId=1;s.homeStart=null;s.departAt=0;s.order=s.target=s.escortId=null;s.aiNext=9999;s.scan=0;s.angle=team?Math.PI:0;
  }t.refreshSpatialIndex();t.step(1205);
  const norm=o=>Array.isArray(o)?o.map(norm):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().filter(k=>k!=='_staticMark').map(k=>[k,norm(o[k])])):o;
  const hash=async o=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(norm(o)))))).map(n=>n.toString(16).padStart(2,'0')).join('');
  const saved=await v.capture(),memory=saved.globals.extras.v2.frontlineOrders,before=await hash(saved);t.step(120);const uninterrupted=await hash(await v.capture());
  await v.load(saved);t.pause(true);const roundtrip=await hash(await v.capture());t.step(120);const resumed=await hash(await v.capture());
  const atomicBefore=await hash(await v.capture()),rejects=[];
  for(const corrupt of ['version','mismatch','future','duplicate','site']){
   const bad=JSON.parse(JSON.stringify(saved));
   if(corrupt==='version')bad.globals.extras.v2.frontline='frontline-unknown';
   if(corrupt==='mismatch')delete bad.globals.extras.player.rules.frontline;
   if(corrupt==='future')bad.globals.extras.v2.frontlineOrders={frame:999999,targets:[]};
   if(corrupt==='duplicate')bad.globals.extras.v2.frontlineOrders={frame:0,targets:[['0:7',0],['0:7',0]]};
   if(corrupt==='site')bad.globals.extras.v2.frontlineOrders={frame:0,targets:[['0:9999',0]]};
   let rejected=false;try{await v.load(bad);}catch{rejected=true;}rejects.push({corrupt,rejected,atomic:atomicBefore===await hash(await v.capture())});
  }
  return{tick:saved.savedAt.tick,memory,before,roundtrip,uninterrupted,resumed,rejects,finite:t.invariants().finite,roster:t.rosterAudit().mismatches};
 });
 const s=evidence.save;check('A mid-frame save retains committed contact decisions and every battle record',s.tick%12!==0&&s.memory?.targets.length>0&&s.before===s.roundtrip&&s.uninterrupted===s.resumed&&s.finite&&s.roster.length===0,s);
 check('Invalid navigation versions and decisions reject atomically',s.rejects.every(r=>r.rejected&&r.atomic),s.rejects);
 const snapshot=async()=>page.evaluate(async()=>{
  // Frozen references predate the presentation-only spectacle pref (absent from their captures); strip only that key, keep everything else byte-pinned.
  for(let i=0;i<60;i++)vf().__test.render();const norm=(o,path='')=>Array.isArray(o)?o.map(v=>norm(v,path)):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().filter(k=>k!=='_staticMark'&&!(path==='globals.options'&&k==='spectacle')).map(k=>[k,norm(o[k],path?path+'.'+k:k)])):o;
  const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n=>n.toString(16).padStart(2,'0')).join('');
  const pixels=id=>{const c=document.getElementById(id);return hash(c.getContext('2d').getImageData(0,0,c.width,c.height).data);};
  return{state:await hash(new TextEncoder().encode(JSON.stringify(norm(await vf().__v3.capture())))),canvas:await pixels('space'),map:await pixels('map')};
 });
 if(process.env.VF_FRONTLINE_REFERENCE_URL){
  const scene=async base=>{await gotoApp(page,base);await ready();const start=async()=>{const v=vf().__v3;await v.start({...v.configuration(),defender:'helios',attacker:'veyra',seed:55055,rules:{...v.defaultRules(),doctrine:'classic',teamwork:'classic'},production:true,reinforceDefender:true,reinforceAttacker:true});vf().__test.pause(true);if(typeof vf().__test.setSpectacle==='function')vf().__test.setSpectacle(false);};await page.evaluate(start);await page.reload({waitUntil:'load'});await ready();await page.evaluate(start);};
  await scene(process.env.VF_FRONTLINE_REFERENCE_URL);await page.evaluate(()=>vf().__test.step(600));const archive=await page.evaluate(()=>vf().__v3.capture());await page.evaluate(()=>vf().__test.step(120));const before=await snapshot();
  await scene(url);await page.evaluate(async archive=>{await vf().__v3.load(archive);vf().__test.pause(true);vf().__test.step(120);},archive);const after=await snapshot();
  evidence.archive={reference:process.env.VF_FRONTLINE_REFERENCE_URL,before,after,legacyMode:await page.evaluate(()=>!vf().__test.frontlineMode())};
  check('Frozen VF-054 Helios/Veyra battle resumes with exact complete state and both painted canvases',evidence.archive.legacyMode&&Object.keys(before).every(k=>before[k]===after[k]),evidence.archive);
 }
 await page.setViewport({width:390,height:844});await page.click('#v2Workspace');await page.screenshot({path:screenshot('mobile-setup')});
 check('Battle setup keeps both faction controls usable on mobile',await page.evaluate(()=>{const d=document.getElementById('v2Dialog');return d.scrollWidth<=d.clientWidth+1&&document.getElementById('v2Defender')&&document.getElementById('v2Attacker');}));
 evidence.backends=await readBackendStatus(page);check('No page or console errors',errors.length===0,errors);reporter.summary('frontline commitment');completed=true;
}catch(error){fatalError=String(error);throw error;
}finally{
 evidence.browser=await browser.version();evidence.modules=Object.fromEntries(['03-main.js','15-frontline.js'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(new URL('../modular/js/'+name,import.meta.url))).digest('hex')]));
 evidence.result={fails:reporter.fails,skips:reporter.skips,completed,fatalError};if(process.env.VF_FRONTLINE_REPORT)fs.writeFileSync(process.env.VF_FRONTLINE_REPORT,JSON.stringify(evidence,null,2)+'\n');await browser.close();
}reporter.applyExit();
