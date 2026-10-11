// VF-061: failures are exercised through real component-cell damage and
// committed host ticks. Rendering alone can never satisfy a physics assertion.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,
  selectRenderBackend,readBackendStatus,resolveBaseUrl,createReporter} from './harness.mjs';
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter();
const directory=process.env.VF_EVIDENCE_DIR||'_scratch/vf061';fs.mkdirSync(directory,{recursive:true});
const name=process.env.VF_EVIDENCE_NAME||'dramatic-destruction.json';if(!/^[\w-]+\.json$/.test(name))throw Error('Invalid evidence name');
const evidence={label:'Software Chromium CPU/Canvas, physical catastrophes and exact committed saves',args,
 url:new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href,checks:[],screens:[],errors};
const record=(name,pass,detail)=>{pass=!!pass;reporter.check(name,pass,JSON.stringify(detail));evidence.checks.push({name,pass,detail});};
const screenshot=async label=>{const file=path.join(directory,name.replace(/\.json$/,'')+'-'+label+'.png');await page.screenshot({path:file});evidence.screens.push(file);};
let fatalError=null,completed=false;
try{
 await page.setViewport({width:1440,height:900});await gotoApp(page,evidence.url);await waitAppReady(page);
 await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));
 const rows=await page.evaluate(async()=>{
  const g=vf(),t=g.__test,v=g.__v3,C=VFComponents,out=[],add=(name,pass,detail)=>out.push({name,pass:!!pass,detail});
  const copy=value=>JSON.parse(JSON.stringify(value));
  const start=async()=>{await v.start({...v.configuration(),defender:'aegis',attacker:'aegis',seed:61061,
   production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,
   rules:{...v.defaultRules(),catastrophe:'catastrophe-v1',exotics:'exotic-v1'}});t.pause(true);
   const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.chips.length=st.pending.length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();};
  const blueprint=(twoReactors=false,openVent=false)=>{
   const parts=[{kind:'reactor',x:5,y:6,rotation:0},{kind:'bridge',x:11,y:6,rotation:0},
    {kind:'thruster',x:1,y:6,rotation:0},{kind:'battery',x:3,y:3,rotation:0},
    {kind:'ammo',x:13,y:2,rotation:openVent?3:0},{kind:'ventPanel',x:15,y:2,rotation:openVent?3:0},
    {kind:'maneuver',x:2,y:2,rotation:0},{kind:'sensor',x:10,y:3,rotation:0}];
   if(twoReactors)parts.push({kind:'reactor',x:5,y:10,rotation:0});
   const used=new Set();for(const p of parts){const size=C.size(p);for(let y=p.y;y<p.y+size.h;y++)for(let x=p.x;x<p.x+size.w;x++)used.add(x+':'+y);}
   for(let y=2;y<14;y++)for(let x=1;x<17;x++)if(!used.has(x+':'+y))parts.push({kind:'frame',x,y,rotation:0});
   return C.normalize({magic:'VF-SHIP',version:1,faction:'aegis',shipClass:'cruiser',name:'Physical failure fixture',width:20,height:16,parts});
  };
  const deploy=async(bp,x=71000,y=42000,team=0)=>{const placed=await g.__shipyard.deploy(bp,team,1),s=t.state().ships.find(s=>s.id===placed.ids[0]);if(!s)throw Error('Failure fixture did not deploy');
   s.x=s.px=x;s.y=s.py=y;s.systemId=1;s.angle=s.turret=0;s.vx=s.vy=s.omega=s.impactSpin=0;s.warp=0;s.homeStart=null;s.departAt=0;s.target=null;s.reload=s.scan=s.aiNext=s.launch=9999;s.order={kind:'hold',x,y};s.catastrophe.safety='manual';t.refreshSpatialIndex();return s;};
  const wound=(s,index,remaining)=>{
   const p=s.model.blueprint.parts[index],size=C.size(p);let attempts=0;
   while(s.alive&&s.componentState.health[index]>remaining&&attempts++<700){
    const h=s.vox||s.model;let best=-1,x=p.x,y=p.y;
    for(let yy=p.y;yy<p.y+size.h;yy++)for(let xx=p.x;xx<p.x+size.w;xx++)for(let z=0;z<h.nz;z++){const i=xx+yy*h.nx+z*h.plane;if(h.mat[i]&&h.hp[i]>best){best=h.hp[i];x=xx;y=yy;}}
    if(best<0)break;const q=t.hullWorld(s,x+.5,y+.5);t.damageHull(s,q.x,q.y,Math.max(.001,s.d.hp/s.model.totalHP)*20,1,0,'internal',1-s.team,{bypassShield:true,defer:true,sourceId:999,cause:'qualification component hit'});t.flushDamage();t.refreshComponentShip(s,true);
   }return{attempts,health:s.componentState.health[index],alive:s.alive};
  };
  await start();let s=await deploy(blueprint(true)),reactor=s.model.blueprint.parts.findIndex(p=>p.kind==='reactor'),beforePower=s.componentState.output.power;
  const woundSecondary=wound(s,reactor,.30),active=g.__catastrophe.status(s);
  add('Physical reactor damage opens a finite intervention window',woundSecondary.health<=.36&&active.active.some(r=>r.part===reactor&&r.kind==='reactor'&&r.fuse>0),{woundSecondary,active});
  g.__catastrophe.scram(s,reactor);t.refreshComponentShip(s,true);t.step(180);
  add('Scramming one damaged reactor keeps the healthy secondary online',s.alive&&s.componentState.output.power>0&&s.catastrophe.reactors.some(r=>r.part!==reactor&&r.status==='stable')&&!g.__catastrophe.timeline(s).some(e=>/breach|meltdown/.test(e.kind)),{beforePower,power:s.componentState.output.power,timeline:g.__catastrophe.timeline(s)});
  await start();s=await deploy(blueprint());g.__catastrophe.scram(s);t.refreshComponentShip(s,true);t.step(180);
  add('A safe blackout does not manufacture an explosion or immediate hull loss',s.alive&&s.componentState.output.power===0&&g.__catastrophe.status(s).label==='SAFE BLACKOUT'&&!g.__catastrophe.timeline(s).some(e=>/breach|meltdown|hull-loss/.test(e.kind)),{alive:s.alive,power:s.componentState.output.power,status:g.__catastrophe.status(s)});
  await start();s=await deploy(blueprint(true));reactor=s.model.blueprint.parts.findIndex(p=>p.kind==='reactor');wound(s,reactor,.28);
  const archive=copy(await v.capture()),rng=t.rngState(),before=JSON.stringify(archive);window.__vf061WarningArchive=copy(archive);for(let i=0;i<40;i++)t.render();
  add('Warnings and cinematic rendering preserve committed battle state and RNG',JSON.stringify(await v.capture())===before&&t.rngState()===rng);
  t.step(120);const control=JSON.stringify(await v.capture());await v.load(copy(archive));t.pause(true);t.step(120);const resumed=JSON.stringify(await v.capture());
  add('An active reactor failure continues exactly through a portable save for 120 ticks',control===resumed,{controlBytes:control.length,resumedBytes:resumed.length});
  const bad=copy(archive),savedBody=bad.ships.find(q=>q.catastrophe?.reactors?.length);if(!savedBody)throw Error('Hazard stores are absent from portable actors');savedBody.catastrophe.reactors[0].charge=-1;
  const checkpoint=JSON.stringify(await v.capture());let rejected=false;try{await v.load(bad);}catch{rejected=true;}
  add('Invalid catastrophe inventory rejects before any battle mutation',rejected&&JSON.stringify(await v.capture())===checkpoint);
  await start();s=await deploy(blueprint(true));reactor=s.model.blueprint.parts.findIndex(p=>p.kind==='reactor');wound(s,reactor,.08);
  const doomed=s.catastrophe.reactors.find(r=>r.part===reactor),chargeBefore=doomed.charge,cellsBefore=(s.vox||s.model).count,
   healthBefore=(s.vox||s.model).hp.reduce((n,h)=>n+h,0);t.step(240);
  const meltdownTimeline=g.__catastrophe.timeline(s),healthAfter=(s.vox||s.model).hp.reduce((n,h)=>n+h,0);
  add('An untreated physical reactor meltdown spends its stored energy and damages material',chargeBefore>0&&doomed.charge===0&&doomed.status==='spent'&&meltdownTimeline.some(e=>e.kind==='reactor-meltdown')&&healthAfter<healthBefore&&t.invariants().finite,
   {chargeBefore,chargeAfter:doomed.charge,cellsBefore,cellsAfter:(s.vox||s.model).count,healthBefore,healthAfter,timeline:meltdownTimeline});
  await start();s=await deploy(blueprint(true));const secondary=s.model.blueprint.parts.findIndex(p=>p.kind==='reactor'&&p.y===10);wound(s,secondary,.28);
  const secondaryStore=s.catastrophe.reactors.find(r=>r.part===secondary),storedCharge=secondaryStore.charge,sourceCells=(s.vox||s.model).count;
  for(let x=0;x<s.model.nx;x++){const q=t.hullWorld(s,x+.5,9.5);t.damageHull(s,q.x,q.y,s.model.cs*.72,1,0,'cut',1,{bypassShield:true,defer:true});}t.flushDamage();t.refreshComponentShip(s,true);
  const section=t.state().wrecks.find(w=>w.source===s.id&&w.catastrophe?.reactors.some(r=>r.part===secondary&&r.charge>0)),sectionStore=section?.catastrophe.reactors.find(r=>r.part===secondary),sectionId=section?.id;
  add('A physically severed reactor section retains its finite live failure state',!!section&&sectionStore.status==='failing'&&sectionStore.charge>0&&sectionStore.charge+secondaryStore.charge<=storedCharge+1e-8&&(s.vox||s.model).count+section.model.count<=sourceCells,
   {sectionId,storedCharge,parentCharge:secondaryStore.charge,sectionCharge:sectionStore?.charge,parentCells:(s.vox||s.model).count,sectionCells:section?.model.count});
  if(section){const sectionHealth=section.model.hp.reduce((n,h)=>n+h,0);t.step(240);const afterSection=section.model.hp.reduce((n,h)=>n+h,0),timeline=g.__catastrophe.timeline(section);
   add('The detached reactor remains a real finite hazard and commits its breach once',timeline.filter(e=>/reactor-(breach|meltdown)/.test(e.kind)&&e.component===sectionStore.uid).length===1&&sectionStore.charge===0&&afterSection<sectionHealth&&t.invariants().finite,
    {sectionId,sectionHealth,afterSection,charge:sectionStore.charge,timeline});
   const parentTimeline=g.__catastrophe.timeline(s),ids=parentTimeline.map(e=>e.id);
   add('The tested ship timeline includes detached-section failures once in causal order',parentTimeline.some(e=>/reactor-(breach|meltdown)/.test(e.kind)&&e.component===sectionStore.uid)&&new Set(ids).size===ids.length&&parentTimeline.every((e,i)=>!i||e.at>=parentTimeline[i-1].at),{sectionId,component:sectionStore.uid,events:parentTimeline.length,timeline:parentTimeline});
   // Normal main cleanup must retire the spent section without erasing the
   // player's observed failure. Do not remove entries from the world here.
   const breach=timeline.find(e=>/reactor-(breach|meltdown)/.test(e.kind)&&e.component===sectionStore.uid),safe=!g.__catastrophe.controller().activeHazard(section);
   g.__debris.setLifetime(3);t.step(2);
   const cleaned=!t.state().wrecks.some(w=>w.id===sectionId),retained=g.__catastrophe.timeline(s),matches=retained.filter(e=>e.id===breach?.id);
   add('Main debris expiry preserves the tested ship’s detached failure history',safe&&cleaned&&!!breach&&matches.length===1&&matches[0].component===sectionStore.uid&&new Set(retained.map(e=>e.id)).size===retained.length,{sectionId,safe,cleaned,eventId:breach?.id,matches:matches.length,events:retained.length});}
  const magazineResults=[];
  for(const mode of ['empty','blocked','open']){
   await start();s=await deploy(blueprint(true,mode==='open'));const ammo=s.model.blueprint.parts.findIndex(p=>p.kind==='ammo'),initial=s.catastrophe.magazines.reduce((n,r)=>n+r.reserve,0);
   if(mode==='empty')g.__catastrophe.consumeAmmo(s,'qualification',initial);
   const damage=wound(s,ammo,.30);t.step(240);const timeline=g.__catastrophe.timeline(s),reserve=[s,...t.state().wrecks].reduce((n,b)=>n+(b.catastrophe?.magazines||[]).reduce((q,r)=>q+r.reserve,0),0);
   magazineResults.push({mode,initial,reserve,damage,alive:s.alive,timeline,bursts:timeline.filter(e=>e.kind==='magazine-burst').length,blocked:timeline.some(e=>e.kind==='vent-blocked'),shrapnel:t.state().rounds.filter(p=>p.kind==='catastrophe-shrapnel').length});
  }
  const [empty,blocked,open]=magazineResults;
  add('An exhausted store cannot cook off or regenerate ammunition after damage',empty.reserve===0&&empty.bursts===0,empty);
  add('A blocked magazine spends finite ammunition in local cookoff bursts',blocked.bursts>0&&blocked.blocked&&blocked.reserve<blocked.initial&&blocked.reserve>=0,blocked);
  add('An outward vent produces directional cookoff without blocked-vent damage',open.bursts>0&&!open.blocked&&open.reserve<open.initial&&open.reserve>=0,open);
  add('Magazine bursts have bounded count determined by physical inventory',magazineResults.every(r=>r.bursts<=4),magazineResults.map(r=>({mode:r.mode,bursts:r.bursts,reserve:r.reserve})));
  await start();const shieldDesign=blueprint(true);shieldDesign.parts=shieldDesign.parts.filter(p=>{const size=C.size(p);return p.x+size.w<=10||p.x>=12||p.y+size.h<=10||p.y>=12;});shieldDesign.parts.push({kind:'shield',x:10,y:10,rotation:0});s=await deploy(C.normalize(shieldDesign));
  g.__catastrophe.configure({enabled:true,reducedFlash:false,cinematicSlowdown:false});const bank=s.shieldBanks[0],beforeBanks=s.shieldBanks.map(b=>b.energy),point={x:s.x+s.shieldRx,y:s.y};t.damageHull(s,point.x,point.y,bank.cap*.5,1,0,'shell',1);t.flushDamage();t.select(s.id);v.visitCamera({x:s.x,y:s.y,z:85});t.render();
  const contact=VFCatastrophePresentation.shieldStatus(s,t.state().sim);
  add('A real shield contact depletes only the hit directional bank and reports its delay',s.alive&&bank.online&&Math.abs(bank.energy-bank.cap*.5)<1e-7&&s.shieldBanks.slice(1).every((b,i)=>b.energy===beforeBanks[i+1])&&contact.banks[0].phase==='hit-delay'&&document.querySelector('#shieldBank0 b').textContent.includes('HIT DELAY'),{beforeBanks,banks:s.shieldBanks.map(b=>({energy:b.energy,cap:b.cap,online:b.online})),phase:contact.banks[0].phase,text:document.querySelector('#shieldBank0 b').textContent});
  window.__vf061ShieldFixture={ship:s,point};
  window.__vf061FailureFixture={blueprint,start,deploy,wound};return out;
 });for(const row of rows)record(row.name,row.pass,row.detail);
 await page.click('[data-command-tab="fleet"]');await screenshot('shield-contact');
 const shieldReading=await page.evaluate(async()=>{const g=vf(),t=g.__test,ship=window.__vf061ShieldFixture.ship,banks=JSON.stringify(ship.shieldBanks),rng=t.rngState(),before=JSON.stringify(await g.__v3.capture());for(let i=0;i<20;i++)t.render();const normal=document.getElementById('space').toDataURL(),same=JSON.stringify(await g.__v3.capture())===before;g.__catastrophe.configure({reducedFlash:true});t.render();const reduced=document.getElementById('space').toDataURL();g.__catastrophe.configure({reducedFlash:false});t.render();const reason=document.getElementById('aiReason').textContent,system=t.state().systems[ship.systemId].name;return{same,rng:t.rngState()===rng,banks:JSON.stringify(ship.shieldBanks)===banks,distinct:normal!==reduced,reason,system,systemReferences:reason.split(system).length-1};});
 record('Integrated shield ripples preserve committed state and reduced flashes change only presentation',shieldReading.same&&shieldReading.rng&&shieldReading.banks&&shieldReading.distinct,shieldReading);
 record('Selected ship explanation names its system once after repeated UI refreshes',shieldReading.systemReferences===1,{reason:shieldReading.reason,system:shieldReading.system,references:shieldReading.systemReferences});
 const collapse=await page.evaluate(()=>{const g=vf(),t=g.__test,{ship,point}=window.__vf061ShieldFixture;const others=ship.shieldBanks.slice(1).map(b=>b.energy);t.damageHull(ship,point.x,point.y,ship.shieldBanks[0].energy+1,1,0,'shell',1);t.flushDamage();t.select(ship.id);t.render();const bank=VFCatastrophePresentation.shieldStatus(ship,t.state().sim).banks[0];return{alive:ship.alive,energy:ship.shieldBanks[0].energy,online:ship.shieldBanks[0].online,otherBanks:ship.shieldBanks.slice(1).every((b,i)=>b.energy===others[i]),phase:bank.phase,text:document.querySelector('#shieldBank0 b').textContent};});
 record('A physically collapsed bank exposes a single gap and an actual reboot countdown',collapse.alive&&collapse.energy===0&&!collapse.online&&collapse.otherBanks&&collapse.phase==='reboot'&&collapse.text.includes('REBOOT'),collapse);await screenshot('shield-gap');
 for(const [label,width,height]of [['desktop',1440,900],['mobile',390,844]]){await page.setViewport({width,height});await page.$eval('#shieldStatus',n=>n.scrollIntoView({block:'center'}));const fit=await page.evaluate(()=>{const panel=document.getElementById('shieldStatus'),r=panel.getBoundingClientRect();return{width:r.width,left:r.left,right:r.right,viewport:innerWidth,labels:[...panel.querySelectorAll('.shield-bank b')].every(n=>n.scrollWidth<=n.clientWidth+1),overflow:document.documentElement.scrollWidth<=innerWidth+1};});record('Shield phase labels fit the '+label+' inspector',fit.width>0&&fit.left>=0&&fit.right<=fit.viewport+1&&fit.labels&&fit.overflow,fit);await screenshot('shield-'+label);}
 await page.setViewport({width:1440,height:900});await page.evaluate(()=>scrollTo(0,0));
 const shieldRecovery=await page.evaluate(()=>{const g=vf(),t=g.__test,ship=window.__vf061ShieldFixture.ship;t.step(600);t.select(ship.id);const charging=VFCatastrophePresentation.shieldStatus(ship,t.state().sim).banks[0],text=document.querySelector('#shieldBank0 b').textContent;t.repairHull(ship);t.select(ship.id);t.render();return{charging:charging.phase,reserve:charging.q,text,restored:ship.shieldBanks.every(b=>b.online&&b.energy===b.cap),phase:VFCatastrophePresentation.shieldStatus(ship,t.state().sim).banks[0].phase,restoredText:document.querySelector('#shieldBank0 b').textContent};});
 record('Shield feedback follows finite recharge and a real supplied hull refit',shieldRecovery.charging==='charging'&&shieldRecovery.reserve>0&&shieldRecovery.text.includes('CHARGING')&&shieldRecovery.restored&&shieldRecovery.phase==='ready'&&shieldRecovery.restoredText.includes('100%'),shieldRecovery);await screenshot('shield-refit');
 await page.evaluate(async()=>{await vf().__v3.load(window.__vf061WarningArchive);vf().__studio.pause(true);vf().__v3.visitCamera({x:71000,y:42000,z:85});vf().__test.render();});
 await screenshot('battle-desktop');await page.setViewport({width:390,height:844});await page.evaluate(()=>vf().__test.render());await screenshot('battle-mobile');
 // The UI suite uses real controls and retains the prior battle pause state.
 await page.setViewport({width:1440,height:900});await page.evaluate(()=>vf().__studio.pause(true));await page.click('#studioOpen');
 await page.click('[data-studio-tab="battle"]');
 record('All planned showcase scenes are present in the battle builder',await page.$eval('#studioShowcase',n=>n.options.length>=5));
 await page.select('#studioShowcase','magazines');await page.click('#studioLoadShowcase');
 record('Loading the magazine showcase produces two authored comparison fleets',await page.evaluate(()=>document.getElementById('studioTray0').textContent.trim().length>0&&document.getElementById('studioTray1').textContent.trim().length>0));
 await screenshot('showcase-desktop');await page.click('#studioClose');
 await page.click('#shipyardOpen');await page.click('#yardInspect');
 record('Destruction editor keeps its front marker and geometry risk preview visible',await page.evaluate(()=>{const front=document.getElementById('yardFront').getBoundingClientRect();return front.width>0&&document.getElementById('yardFront').textContent.includes('FRONT')&&document.getElementById('yardHazards')&&document.getElementById('yardPartOrientation');}));
 await screenshot('editor-desktop');await page.setViewport({width:390,height:844});await screenshot('editor-mobile');
 record('Mobile editor keeps FRONT inside the viewport without horizontal overflow',await page.evaluate(()=>{const n=document.getElementById('yardFront').getBoundingClientRect(),d=document.getElementById('shipyardDialog');return n.left>=0&&n.right<=innerWidth&&n.top>=0&&n.bottom<=innerHeight&&d.scrollWidth<=d.clientWidth+1;}));
 await page.click('#yardClose');record('Editor handoff preserves the original paused battle',await page.evaluate(()=>vf().__studio.paused()));
 // A real trial's controller events populate the report; polling must not
 // close a player's expanded timeline or move their reading position.
 await page.setViewport({width:1440,height:900});
 await page.evaluate(()=>{vf().__shipyardUI.load(window.__vf061FailureFixture.blueprint(true));vf().__studioUI.open('trials');});
 await page.click('#studioTrialStart');await page.waitForFunction(()=>!!vf().__studio.status()&&!document.getElementById('studioDialog').open);
 const reportEvents=await page.evaluate(()=>{const g=vf();g.__studio.pause(true);const ship=g.__test.state().ships.find(s=>s.team===0);let scrams=0,refits=0;for(let i=0;i<20;i++){if(g.__catastrophe.scram(ship))scrams++;if(g.__catastrophe.repair(ship,{supplied:true}))refits++;}return{scrams,refits,events:g.__catastrophe.timeline(ship).length};});
 record('Trial report uses observed scram and supplied-refit events',reportEvents.scrams===20&&reportEvents.refits===20&&reportEvents.events>=40,reportEvents);
 await page.click('#studioOpen');await page.click('[data-studio-tab="trials"]');
 record('Actor-wide refit events do not invent a component-zero reference',await page.$eval('#studioResults .studio-causal-timeline',n=>!n.textContent.includes('component 0')));
 // Results replace their DOM during live polling. Reacquire the disclosure
 // if it refreshes during Puppeteer's scroll/visibility checks.
 await page.locator('#studioResults .studio-causal-timeline summary').setTimeout(5000).click();
 const reading=await page.evaluate(()=>{const timeline=document.querySelector('#studioResults .studio-causal-timeline'),list=timeline.querySelector('ol'),content=document.querySelector('#studioDialog .studio-content');list.scrollTop=Math.min(120,list.scrollHeight-list.clientHeight);window.__vf061TimelineProbe={node:timeline,at:performance.now(),scroll:list.scrollTop,content:content.scrollTop};return{open:timeline.open,scroll:list.scrollTop};});
 record('The real timeline disclosure opens and exposes scrollable events',reading.open&&reading.scroll>0,reading);
 await page.waitForFunction(()=>{const old=window.__vf061TimelineProbe,node=document.querySelector('#studioResults .studio-causal-timeline');return node!==old.node&&performance.now()-old.at>=650;},{timeout:5000,polling:50});
 const afterPoll=await page.evaluate(()=>{const timeline=document.querySelector('#studioResults .studio-causal-timeline'),old=window.__vf061TimelineProbe;return{open:timeline.open,scroll:timeline.querySelector('ol').scrollTop,expected:old.scroll,content:document.querySelector('#studioDialog .studio-content').scrollTop,expectedContent:old.content,elapsed:performance.now()-old.at};});
 record('Expanded failure timeline and reading position survive actual periodic UI refreshes',afterPoll.open&&Math.abs(afterPoll.scroll-afterPoll.expected)<=1&&Math.abs(afterPoll.content-afterPoll.expectedContent)<=1&&afterPoll.elapsed>=650,afterPoll);
 await screenshot('trial-timeline');
 const prunedTrial=await page.evaluate(()=>{const g=vf(),t=g.__test,ship=t.state().ships.find(s=>s.team===0),id=ship.id,first=g.__catastrophe.timeline(id)[0]?.id,bp=ship.model.blueprint;for(let y=0;y<bp.height&&ship.alive;y+=2)for(let x=0;x<bp.width&&ship.alive;x+=2){const p=t.hullWorld(ship,x+.5,y+.5);t.damageHull(ship,p.x,p.y,1e8,1,0,'internal',1,{bypassShield:true,defer:true});t.flushDamage();}const retained=()=>({inWorld:t.state().ships.some(s=>s.id===id),activeHazard:g.__catastrophe.controller().activeHazard(ship),time:t.state().sim,stores:JSON.parse(JSON.stringify({reactors:ship.catastrophe.reactors,magazines:ship.catastrophe.magazines,engines:ship.catastrophe.engines})),queue:g.__catastrophe.controller().capture().queue.filter(e=>e.body==='s:'+id)});t.step(120);const after120=retained();t.step(360);const after480=retained(),timeline=g.__catastrophe.timeline(id);return{id,dead:!ship.alive,pruned:!after480.inWorld,after120,after480,firstRetained:timeline.filter(e=>e.id===first).length===1,loss:timeline.some(e=>e.kind==='hull-loss'),unique:new Set(timeline.map(e=>e.id)).size===timeline.length,events:timeline.length};});
 record('A destroyed trial ship retains its numeric-ID failure report after normal actor pruning',prunedTrial.dead&&prunedTrial.pruned&&prunedTrial.firstRetained&&prunedTrial.loss&&prunedTrial.unique,prunedTrial);
 await page.waitForFunction(()=>document.getElementById('studioDialog').open&&[...document.querySelectorAll('#studioResults .studio-causal-timeline')].some(n=>n.dataset.ship===String(window.vf().__studio.status().rows.find(r=>r.team===0).id)&&n.textContent.includes('hull loss')));
 record('The final trial report displays the observed hull loss after actor cleanup',await page.$eval('#studioResults',n=>n.textContent.includes('hull loss')));
 await page.click('#studioReturn');await page.waitForFunction(()=>!document.getElementById('studioDialog').open);
 record('Returning after reading a failure report restores the prior paused battle',await page.evaluate(()=>vf().__studio.paused()&&!vf().__studio.status()));
 // Saving the remembered edited design must preserve later roster choices.
 await page.click('#studioOpen');await page.click('[data-studio-tab="factions"]');await page.click('#studioNew');await page.click('#studioCopy');const rosterFaction=await page.$eval('#studioFaction',n=>n.value);
 await page.click('#studioRoster .studio-card button');await page.waitForFunction(()=>document.getElementById('shipyardDialog').open);await page.click('#yardSave');await page.click('#yardClose');await page.click('#studioOpen');
 await page.$eval('#studioRoster input[type=number]',n=>{n.value='7';n.dispatchEvent(new Event('change',{bubbles:true}));});await page.$eval('#studioRoster input[type=checkbox]',n=>{n.checked=false;n.dispatchEvent(new Event('change',{bubbles:true}));});await page.$eval('#studioRoster input[placeholder="Role tag"]',n=>{n.value='Reserve escort';n.dispatchEvent(new Event('change',{bubbles:true}));});await page.click('#studioClose');
 await page.click('#shipyardOpen');await page.$eval('#yardName',n=>{n.value+=' refit';n.dispatchEvent(new Event('change',{bubbles:true}));});await page.click('#yardSave');await page.click('#yardClose');
 const rosterRefit=await page.evaluate(id=>vf().__factions.get(id).roster[0],rosterFaction);record('Saving an edited roster blueprint preserves newer starting count, production and role choices',rosterRefit.count===7&&rosterRefit.production===false&&rosterRefit.role==='Reserve escort'&&rosterRefit.blueprint.name.endsWith(' refit'),{count:rosterRefit.count,production:rosterRefit.production,role:rosterRefit.role,name:rosterRefit.blueprint.name});
 await page.click('#studioOpen');await page.evaluate(()=>[...document.querySelectorAll('#studioRoster .studio-card button')].find(n=>n.textContent==='Remove').click());await page.click('#studioClose');await page.click('#shipyardOpen');await page.click('#yardSave');await page.click('#yardClose');
 record('Saving a remembered blueprint does not resurrect a removed faction roster entry',await page.evaluate(id=>vf().__factions.get(id).roster.length===0,rosterFaction));
 evidence.backends=await readBackendStatus(page);record('No browser or console errors',errors.length===0,errors);completed=true;reporter.summary('VF-061 dramatic destruction');
}catch(error){fatalError=String(error);throw error;
}finally{
 evidence.browser=await browser.version();evidence.sourceHashes=Object.fromEntries(['modular/js/03-main.js','tools/regress_dramatic_destruction.mjs'].map(file=>[file,crypto.createHash('sha256').update(fs.readFileSync(new URL('../'+file,import.meta.url))).digest('hex')]));
 evidence.result={completed,fatalError,fails:reporter.fails,skips:reporter.skips};fs.writeFileSync(path.join(directory,name),JSON.stringify(evidence,null,2)+'\n');await browser.close();
}reporter.applyExit();
