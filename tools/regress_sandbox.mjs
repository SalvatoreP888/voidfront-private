// VF-041: sandbox behavior, both allegiances and strict save continuation.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter,readBackendStatus} from './harness.mjs';
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),r=createReporter(),rows=[];
try{
 await gotoApp(page,resolveBaseUrl());await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 await page.evaluate(fs.readFileSync(new URL('../modular/js/05-save-codec.js',import.meta.url),'utf8'));await page.evaluate(()=>vf().__test.pause(true));
 const report=await page.evaluate(async()=>{
  const t=vf().__test,tri=vf().__triad,checks=[];
  const check=(name,ok,detail)=>checks.push({name,ok:!!ok,detail});
  function clear(){for(const s of t.state().ships)s.alive=false;t.state().rounds.length=0;t.state().pending.length=0;t.__save.syncRoster(t.state().ships);t.refreshSpatialIndex();}
  function pair(a='aegis',b='xenohive'){t.setFaction(0,a,true);t.setFaction(1,b,true);t.pause(true);t.state().options.production=false;t.state().options.reinforce=true;clear();}
  pair();
  // Retain one real, undamaged human assembly for detached guard fixtures.
  // It remains outside the later live world after the ordinary resets below.
  const guardTemplate=t.state().ships.find(s=>s.type==='cruiser'&&s.arsenal?.mounts.length&&s.extraArsenal?.mounts.length);
  if(!guardTemplate)throw Error('Missing real dual-arsenal generation-guard fixture');
  for(const disabled of [0,1]){
   const st=t.state();st.options.reinforceDefender=disabled!==0;st.options.reinforceAttacker=disabled!==1;st.homeTimer[0]=st.homeTimer[1]=0;
   for(const n of st.sites)n.build=0;
   const before=st.ships.length;t.campaignProduction();const born=st.ships.slice(before);
   check('Side '+disabled+' receives no home or shipyard reinforcement',born.length>0&&born.every(s=>s.team!==disabled),{born:born.length,teams:[...new Set(born.map(s=>s.team))]});
   const timer=st.homeTimer[disabled];for(let i=0;i<100;i++)t.campaignProduction();check('Disabled wave timer stays frozen',st.homeTimer[disabled]===timer);
   clear();
  }
  t.state().options.reinforceDefender=t.state().options.reinforceAttacker=true;t.state().options.reinforce=false;t.state().homeTimer[0]=t.state().homeTimer[1]=0;
  const n=t.state().ships.length;t.campaignProduction();check('Master reinforcement switch still gates both sides',n===t.state().ships.length);
  for(const team of [0,1]){
   pair();const st=t.state(),home=st.sites[team?16:0],c=st.sites[6];st.options.reinforce=false;
   t.setSandboxOption('concordWarp',true);c.owner=team;c.supply[team]=true;c.contested=false;
   const s=t.spawn(team,'frigate',home.x+(team?-1:1)*2200,home.y+1700,false);s.homeStart=false;s.lastDanger=-100;s.jumpCooldown=0;s.objective=6;
   check('Side '+team+' can warp to controlled Concord',tri.begin(s,{x:c.x,y:c.y})&&s.transit?.arrivalSite===6,{arrival:s.transit&&[s.transit.x1,s.transit.y1],gate:tri.entries[(team?2:0)+':1']});
   const committed=[s.transit.x1,s.transit.y1],ordinary=tri.entries[s.transit.from+':'+s.transit.to],arrival=t.battlePacing?.()?[ordinary.x,ordinary.y]:committed;c.owner=1-team;c.supply[team]=false;
   for(let i=0;i<2400&&s.transit;i++)t.step(1);
   check('Ownership change completes the jump through a legal arrival lane',!s.transit&&tri.systemOf(s)===1&&Math.hypot(s.x-arrival[0],s.y-arrival[1])<1500&&Number.isFinite(s.x),{x:s.x,y:s.y,system:tri.systemOf(s),expected:arrival});
   clear();const deny=t.spawn(team,'frigate',home.x+(team?-1:1)*2200,home.y+1700,false);deny.homeStart=false;deny.lastDanger=-100;deny.jumpCooldown=0;
   check('Enemy control keeps ordinary gate arrival',tri.begin(deny,{x:c.x,y:c.y})&&deny.transit.arrivalSite===null);
   deny.transit=null;c.owner=team;c.supply[team]=true;c.contested=true;deny.jumpCooldown=0;
   check('Contested Concord closes forward arrivals',tri.begin(deny,{x:c.x,y:c.y})&&deny.transit.arrivalSite===null);
   deny.transit=null;c.contested=false;c.supply[team]=false;deny.jumpCooldown=0;
   check('Unsupplied Concord closes forward arrivals',tri.begin(deny,{x:c.x,y:c.y})&&deny.transit.arrivalSite===null);
  }
  const flights=[];
  for(const agile of [false,true]){
   pair();t.setSandboxOption('agileFighters',agile);t.setSandboxOption('squadrons',false);t.state().options.reinforce=false;
   const s=t.spawn(0,'fighter',68000,39500,false);s.homeStart=false;s.vx=s.d.v;s.angle=0;s.order={kind:'move',x:s.x-1500,y:s.y};s.scan=999;
   const start=s.x;let maxDisplacement=0,maxTurn=0;
   for(let i=0;i<60;i++){const x=s.x,y=s.y,a=s.angle;t.step(1);maxDisplacement=Math.max(maxDisplacement,Math.hypot(s.x-x,s.y-y));maxTurn=Math.max(maxTurn,Math.abs(Math.atan2(Math.sin(s.angle-a),Math.cos(s.angle-a))));}
   const packed=t.packComputeRecords([t.prepareComputeRecord(s)]);
   flights.push({agile,xTravel:s.x-start,vx:s.vx,maxDisplacement,maxTurn,speed:s.d.v,accel:t.flightAcceleration(s),turn:t.flightTurn(s),hostAccel:packed[8],hostTurn:packed[9]});
  }
  check('Agile fighter changes direction faster in real integration',flights[1].vx<flights[0].vx&&flights[1].xTravel<flights[0].xTravel,flights);
  check('Agile fighters retain finite sublight movement',flights.every(f=>f.maxDisplacement<=f.speed*1.1/60&&Number.isFinite(f.vx)),flights);
  check('Host compute packing preserves agile and original drive values',flights.every(f=>Math.abs(f.accel-f.hostAccel)<0.001&&Math.abs(f.turn-f.hostTurn)<0.001),flights);
  pair();t.setSandboxOption('squadrons',true);t.setSandboxOption('agileFighters',true);
  const group={id:900001,team:0,type:'bomber',members:[],x:69000,y:39000,commandSite:6};t.state().groups.push(group);
  const b1=t.spawn(0,'bomber',69000,39000,false,group),b2=t.spawn(0,'bomber',69200,39100,false,group),f=t.spawn(0,'fighter',68900,39000,false),enemy=t.spawn(1,'cruiser',70100,39000,false);
  for(const s of [b1,b2,f]){s.objective=6;s.target=enemy;s.scan=999;s.homeStart=false;s.aiNext=999;}
  const target=t.pilotTarget(b2),g1=t.pilotCombatGoal(b1,enemy,b1.d),g2=t.pilotCombatGoal(b2,enemy,b2.d);
  check('Bombers share an actual target and launch window',target===enemy&&group.strike.targetId===enemy.id&&b1.pilot.phase==='Rally strike'&&b2.pilot.phase==='Rally strike',{plan:group.strike,g1,g2});
  t.pilotCombatGoal(f,enemy,f.d);check('Frontline fighter attacks instead of waiting beside its bomber',!['Cover strike','Cover withdrawal'].includes(f.pilot.phase));
  // VF-055 intentionally replaces passive cover in new battles. Keep the
  // original coordination contract independently exercised for old archives.
  t.setFrontlineCommitment(false);t.pilotCombatGoal(f,enemy,f.d);check('Archived fighter covers the strike wing',f.pilot.phase==='Cover strike');
  f.order={kind:'move',x:f.x+500,y:f.y};check('Manual order bypasses coordination',t.squadronGoal(f,enemy)===null);f.order=null;f.retreating=true;check('Withdrawal bypasses coordination',t.squadronGoal(f,enemy)===null);f.retreating=false;
  b1.retreating=true;t.step(1);t.pilotCombatGoal(f,enemy,f.d);check('Archived fighter covers a withdrawing wing',f.pilot.phase==='Cover withdrawal');
  t.setFrontlineCommitment(true);t.pilotCombatGoal(f,enemy,f.d);check('Frontline fighter keeps its attack commitment while a bomber withdraws',!['Cover strike','Cover withdrawal'].includes(f.pilot.phase));b1.retreating=false;
  const carrier=t.spawn(0,'carrier',67700,39000,false);f.escortId=carrier.id;carrier.alive=false;t.__save.syncRoster(t.state().ships);t.pilotCombatGoal(f,enemy,f.d);check('Carrier loss creates a committed regroup',f.pilot.phase==='Regroup'&&f.pilot.regroupUntil>t.state().sim);
  pair('xenohive','xenohive');vf().__biters.options.enabled=true;
  for(const team of [0,1]){const host=vf().__biters.spawnBroodship(team,68000+team*1400,39000,false),foe=t.spawn(1-team,'fighter',host.x+(team?-1:1)*500,host.y,false);const p=vf().__biters.hatch(host,foe);check('Broodship hatch allegiance on side '+team,!!p&&p.team===team&&p.source===host.id&&p.biter.target.team!==team);}
  pair('aegis','aegis');
  for(const team of [0,1]){const host=vf().__wingSupport.spawnTender(team,68000+team*1400,39000,false),foe=t.spawn(1-team,'frigate',host.x+(team?-1:1)*600,host.y,false);const p=vf().__wingSupport.launchDrone(host,foe);check('Tender launch allegiance on side '+team,!!p&&p.team===team&&p.ramDrone.target.team!==team);}
  for(const team of [0,1]){
   pair(team?'xenohive':'aegis',team?'aegis':'xenohive');document.querySelector('[data-team="'+team+'"]').click();
   document.getElementById('placeTender').click();check('Tender placement arms the eligible side '+team,document.querySelector('[data-team="'+team+'"]').getAttribute('aria-pressed')==='true'&&document.getElementById('shiptype').value==='dronetender');
   vf().__wingSupport.trial();t.pause(true);const host=t.state().ships.find(s=>s.alive&&s.droneTender);
   check('Tender trial honors chosen allegiance and hostile targets on side '+team,host?.team===team&&t.state().ships.filter(s=>s.alive&&s.target).every(s=>s.target.team!==s.team));
   let sawHostile=false;for(let i=0;i<300;i++){t.step(1);if(vf().__wingSupport.state().some(p=>p.team===team&&p.ramDrone.target?.team!==team))sawHostile=true;}
   check('Tender trial physically launches hostile drones on side '+team,sawHostile&&vf().__wingSupport.stats.dronesLaunched>0,{launched:vf().__wingSupport.stats.dronesLaunched,sawHostile,live:vf().__wingSupport.state().length,hostAlive:host?.alive,enabled:vf().__wingSupport.options.drones});
  }
  pair('militia','aegis');document.querySelector('[data-team="0"]').click();document.getElementById('placeRamDrones').click();
  check('Militia defender can place eligible attacker drones',document.querySelector('[data-team="1"]').getAttribute('aria-pressed')==='true'&&document.getElementById('shiptype').value==='ramdrone');
  pair('machine','xenohive');check('Fleets without human specialist kits disable those controls',document.getElementById('placeTender').disabled&&document.getElementById('placeRamDrones').disabled&&document.getElementById('droneTrial').disabled);
  pair('machine','machine');t.setSandboxOption('squadrons',false);
  const circuits=[];
  for(const team of [0,1]){
   const x=66500+team*5000,foundry=t.spawn(team,'carrier',x,38500,false),screen=t.spawn(team,'fighter',x+150,38500,false),siege=t.spawn(team,'battleship',x+300,38800,false),foe=t.spawn(1-team,'cruiser',x+850,38500,false);
   foundry.target=foe;for(const s of [foundry,screen,siege,foe]){s.homeStart=false;s.scan=999;s.aiNext=999;}circuits.push({team,foundry,screen,siege,foe});
  }
  t.refreshSpatialIndex();t.step(1);
  for(const {team,foundry,screen,siege,foe} of circuits){
   check('Machine siege shares a detected hostile focus on side '+team,t.pilotTarget(siege)===foe);
   t.pilotCombatGoal(screen,foe,screen.d);check('Machine frontline fighter attacks a capital instead of parking at its foundry on side '+team,screen.pilot.phase==='Intercept'&&foundry.team===screen.team);
   t.setFrontlineCommitment(false);t.pilotCombatGoal(screen,foe,screen.d);check('Archived Machine interceptor screens its own foundry on side '+team,screen.pilot.phase==='Lattice screen'&&foundry.team===screen.team);t.setFrontlineCommitment(true);
   siege.d.sensor=1;check('Machine shared focus respects each hull sensor on side '+team,t.pilotTarget(siege)===null);
   screen.order={kind:'move',x:screen.x+500,y:screen.y};screen.pilot.phase='Manual';t.pilotCombatGoal(screen,foe,screen.d);check('Machine manual order bypasses lattice screen on side '+team,screen.pilot.phase!=='Lattice screen');screen.order=null;
   screen.retreating=true;screen.pilot.phase='Withdraw';t.pilotCombatGoal(screen,foe,screen.d);check('Machine withdrawal bypasses lattice screen on side '+team,screen.pilot.phase!=='Lattice screen');
  }
  pair('machine','machine');t.setSandboxOption('squadrons',true);const stats=[];
  for(const team of [0,1]){const s=t.spawn(team,'battleship',68000+team*1900,39000,false),foe=t.spawn(1-team,'cruiser',s.x+(team?-1:1)*900,s.y,false);s.target=foe;s.order={kind:'hold',x:s.x,y:s.y};s.angle=s.turret=team?Math.PI:0;s.scan=999;s.aiNext=999;for(const m of s.extraArsenal.mounts)m.cooldown=0;stats.push(s);}
  t.refreshSpatialIndex();const weapons=new Set();for(let i=0;i<600;i++){t.step(1);for(const p of t.state().rounds)if(p.factionKey==='machine')weapons.add(p.weapon?.label);}
  check('Machine rebuild fires its physical Axiom/Breach kits',weapons.has('Axiom gauss slug')&&weapons.has('Breach induction pod'),[...weapons]);
  check('Machine targets stay hostile in mirror battles',stats.every(s=>(s.extraArsenal?.mounts||[]).every(m=>!m.target||m.target.team!==s.team)));
  const chron=t.chronicle();check('Chronicle records actual enemy hull damage',chron.damage.some(d=>d>0)&&Object.values(chron.heroes).some(h=>h.damage>0),{damage:chron.damage,heroes:Object.keys(chron.heroes).length});
  // Use the player's portable save API: dead gun targets and pooled rounds
  // must remain in the complete graph during an actual component battle.
  const generationGuards=()=>t.state().ships.flatMap(s=>['arsenal','extraArsenal'].flatMap(kind=>(s[kind]?.mounts||[]).flatMap((m,index)=>m.targetType==='round'&&m.target?[{ship:s.id,kind,index,targetGen:m.targetGen,generation:m.target._gen||0,gone:!!m.target._gone,intercepted:!!m.target._intercepted,active:t.state().rounds.includes(m.target)}]:[])));
  const capture=async()=>VFSaveCodec.encode(await vf().__v3.capture());
  const bytes=await capture(),apply=()=>vf().__v3.load(bytes),guardsBefore=generationGuards();
  t.step(1);const firstControl=await capture(),guardsFirstControl=generationGuards();t.step(119);const control=await capture(),guardsControl=generationGuards();await apply();const restored=await capture(),guardsRestored=generationGuards();t.step(1);const firstLoaded=await capture(),guardsFirstLoaded=generationGuards();t.step(119);const loaded=await capture(),guardsLoaded=generationGuards();
  const differences=[];function diff(a,b,path=''){if(differences.length>=12)return;if(typeof a!==typeof b||a===null||b===null){if(a!==b)differences.push({path,a,b});return;}if(typeof a!=='object'){if(a!==b)differences.push({path,a,b});return;}for(const k of [...new Set([...Object.keys(a),...Object.keys(b)])].sort((a,b)=>(['savedAt','rng','globals','ships','rounds','chips'].indexOf(a)+100)%100-(['savedAt','rng','globals','ships','rounds','chips'].indexOf(b)+100)%100)){if(['_staticMark'].includes(k))continue;diff(a[k],b[k],path+'.'+k);}}diff(JSON.parse(control),JSON.parse(loaded));
  check('Machine battle and chronicle exact portable continuation including pooled ordnance',differences.length===0,{controlBytes:control.length,loadedBytes:loaded.length,differences,initial:(()=>{const a=JSON.parse(bytes),b=JSON.parse(restored);const before=differences.splice(0);diff(a,b);const immediate=differences.splice(0);diff(JSON.parse(firstControl),JSON.parse(firstLoaded));const first=differences.splice(0);differences.push(...before);return{immediate,first,rng:[a.rng,b.rng],missing:JSON.parse(loaded).globals.combat,targets:a.ships.map((s,i)=>({id:s.id,before:s.extraArsenal?.mounts.map(m=>m.targetId),after:b.ships[i]?.extraArsenal?.mounts.map(m=>m.targetId)}))};})()});
  check('Saved projectile generation guards match immediate, first-tick and full continuation',JSON.stringify(guardsBefore)===JSON.stringify(guardsRestored)&&JSON.stringify(guardsFirstControl)===JSON.stringify(guardsFirstLoaded)&&JSON.stringify(guardsControl)===JSON.stringify(guardsLoaded),{before:guardsBefore,restored:guardsRestored,control:guardsControl,loaded:guardsLoaded});
  t.__save.setExtra({pilotMode:'tactical',factionTactics:true});check('Legacy saves preserve original handling and waves',!t.experience.agileFighters&&!t.experience.squadrons&&!t.experience.concordWarp&&t.state().options.reinforceDefender&&t.state().options.reinforceAttacker);
  // A severed/cooling mount may keep an old pooled pointer. Exact saves retain
  // that graph; actual firing must reject its generation rather than erase it.
  const staleRejects=[];
  for(const s of t.state().ships)for(const kind of ['arsenal','extraArsenal'])for(const m of s[kind]?.mounts||[]){
   if(m.targetType!=='round'||!m.target||m.targetGen===(m.target._gen||0))continue;
   const before=await capture(),result=kind==='arsenal'?t.fireTerranBattery(s,m):t.launchEscalation(s,m);
   staleRejects.push({ship:s.id,kind,result,unchanged:before===await capture(),disabled:m.disabled,health:m.healthNow});
  }
  check('Naturally stale pooled targets cannot fire or change the saved world',staleRejects.every(r=>r.result===false&&r.unchanged),staleRejects);
  const round=t.state().rounds.find(p=>!p._gone&&!p._intercepted&&[p.x,p.y,p.vx,p.vy].every(Number.isFinite)),forcedRejects=[];
  if(round)for(const kind of ['arsenal','extraArsenal']){
   const original=guardTemplate,host={...original,alive:true,team:1-round.team,x:round.x-100,y:round.y,vx:0,vy:0,vox:null,
    componentState:original.componentState?{...original.componentState,health:original.componentState.health.slice().fill(1),output:{...original.componentState.output,power:1,bridge:1,ammo:100}}:null};
   const mount={...original[kind].mounts[0],healthNow:1,disabled:false,state:'ready',timer:0,cooldown:0,target:round,targetType:'round',targetGen:(round._gen||0)+1};
   host[kind]={...original[kind],mounts:[mount]};
   const integrity=t.mountIntegrity(host,mount),before=await capture(),result=kind==='arsenal'?t.fireTerranBattery(host,mount):t.launchEscalation(host,mount);
   forcedRejects.push({kind,integrity,hostile:round.team!==host.team,inRange:Math.hypot(round.x-host.x,round.y-host.y)<(kind==='arsenal'?host.d.range:t.escalationRange(host,mount)),result,unchanged:before===await capture()});
  }
  check('Both healthy arsenal firing paths reject a recycled generation without mutation',forcedRejects.length===2&&forcedRejects.every(r=>r.integrity>=.99&&r.hostile&&r.inRange&&r.result===false&&r.unchanged),forcedRejects);
  check('Live invariants and roster remain valid',t.invariants().finite&&t.rosterAudit().mismatches.length===0);
  return checks;
 });
 rows.push(...report);for(const row of rows)r.check(row.name,row.ok,JSON.stringify(row.detail));r.check('No page or console errors',errors.length===0,errors.join(' | '));r.summary('sandbox regress');
 const main=await(await fetch(new URL('js/03-main.js',resolveBaseUrl()))).text();
 fs.writeFileSync(new URL('./perf_evidence/'+(process.env.VF_EVIDENCE_NAME||'vf041-sandbox.json'),import.meta.url),JSON.stringify({label:'software CPU/Canvas functional coverage',mainSHA256:crypto.createHash('sha256').update(main).digest('hex'),browser:await browser.version(),args,backends:await readBackendStatus(page),rows,errors,fails:r.fails,skips:r.skips},null,2)+'\n');
}finally{await browser.close();}r.applyExit();
