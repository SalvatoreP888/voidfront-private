// Preserve the original faction/refit weapon contracts under their saved armament rules; current fighter blasters have a separate both-build suite.
// VF-054: real controls, physical emitters, pooled flight and portable graphs.
import fs from 'node:fs';
import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter,readBackendStatus} from './harness.mjs';
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter();
const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
const screenshot=name=>path.join(os.tmpdir(),'vf054-'+name+'.png');
const evidence={label:'VF-054 software CPU/Canvas; saucer combat and frozen VF-053 compatibility',url,args,checks:[],errors};
const record=(name,pass,detail)=>{reporter.check(name,pass,JSON.stringify(detail));evidence.checks.push({name,pass,detail});};
const ready=async()=>{await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));};
let completed=false,fatalError=null;
try{
 await page.setViewport({width:1440,height:1000});await gotoApp(page,url);await ready();
 await page.click('#v2Workspace');await page.select('#v2Defender','veyra');await page.select('#v2Attacker','veyra');
 record('Veyra is selectable on either side, including mirror battles',await page.evaluate(()=>document.getElementById('v2Defender').value==='veyra'&&document.getElementById('v2Attacker').value==='veyra'));
 await page.click('#v2Start');await page.waitForFunction(()=>!document.getElementById('v2Dialog').open&&vf().__v3.configuration().defender==='veyra');await page.evaluate(()=>vf().__test.pause(true));
 record('Visible Start creates two live V3 saucer fleets',await page.evaluate(()=>[0,1].every(team=>vf().__test.state().ships.some(s=>s.alive&&s.team===team&&s.factionKey==='veyra'&&s.componentState))));
 await page.click('#v2Workspace');await page.click('.v2-preset-details > summary');await page.select('#v2Preset','veyra');await page.click('#v2UsePreset');
 record('First contact preset configures Aegis versus Veyra',await page.evaluate(()=>document.getElementById('v2Defender').value==='aegis'&&document.getElementById('v2Attacker').value==='veyra'));await page.click('#v2Close');
 await page.click('#shipyardOpen');await page.click('#yardLoad');
 const library=await page.evaluate(()=>{const g=[...document.getElementById('yardLibrarySelect').children].find(g=>g.label==='Veyra Visitors');return g&&{names:[...g.children].map(o=>o.textContent),value:[...g.children].find(o=>o.textContent==='Syzygy battlesaucer')?.value};});
 record('Shipyard library exposes all eight original saucer designs',library?.names.length===8,library);
 await page.select('#yardLibrarySelect',library.value);await page.click('#yardLibraryUse');
 record('Shipyard loads a connected saucer with all three physical weapon systems',await page.evaluate(()=>{const bp=vf().__shipyardUI.draft();return bp.faction==='veyra'&&vf().__shipyard.validate(bp).valid&&['phaseLens','phaseConvergence','screenPulse'].every(k=>bp.parts.some(p=>p.kind===k));}));
 await page.click('#yardHull');await page.screenshot({path:screenshot('shipyard-desktop')});
 await page.select('#yardSide','0');await page.click('#yardDeploy');await page.waitForFunction(()=>document.getElementById('yardNotice').textContent.includes('deployed'));
 record('Visible Shipyard deploy creates a real custom Veyra ship',await page.evaluate(()=>vf().__test.state().ships.some(s=>s.alive&&s.componentCustom&&s.factionKey==='veyra')));
 await page.setViewport({width:390,height:844});await page.screenshot({path:screenshot('shipyard-mobile')});
 record('Mobile saucer editor keeps its grid and deploy control within the screen',await page.evaluate(()=>{const d=document.getElementById('shipyardDialog'),b=document.getElementById('yardDeploy').getBoundingClientRect();return d.scrollWidth<=innerWidth&&b.right<=innerWidth&&b.bottom<=innerHeight;}));await page.click('#yardClose');await page.setViewport({width:1440,height:1000});
 const combat=await page.evaluate(async()=>{
  const v=vf().__v3,t=vf().__test,C=VFComponents,y=vf().__shipyard;
  await v.start({...v.configuration(),defender:'veyra',attacker:'aegis',seed:54054,rules:{...v.defaultRules(),fighterBlasters:undefined},production:false,reinforceDefender:false,reinforceAttacker:false,squadrons:false});t.pause(true);
  const clear=()=>{const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.pending.length=0;st.options.production=st.options.reinforce=st.options.director=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();return st;};
  const mute=s=>{s.arsenal=s.extraArsenal=s.interceptor=null;s.target=null;s.scan=s.aiNext=s.reload=9999;for(const m of s.componentState?.mounts||[])if(m)m.cooldown=9999;};
  const hold=s=>{s.warp=0;s.angle=s.turret=s.team?Math.PI:0;s.scan=s.aiNext=s.reload=9999;s.order={kind:'hold',x:s.x,y:s.y};};
  const single=kind=>{const bp=C.preset('veyra',kind==='convergence'?'bomber':kind==='pulse'?'fighter':'frigate',VF2Assets);let kept=false;
   bp.parts=bp.parts.flatMap(p=>{if(!C.weapons[p.kind])return[p];if(p.kind===kind&&!kept){kept=true;return[p];}const size=C.size(p),cells=[];for(let yy=p.y;yy<p.y+size.h;yy++)for(let xx=p.x;xx<p.x+size.w;xx++)cells.push({kind:'frame',x:xx,y:yy,rotation:0});return cells;});bp.name='QA single '+kind;return C.normalize(bp);
  };
  const place=(kind,distance=450)=>{clear();const bp=single(kind),s=t.spawn(0,bp.shipClass,70000,39000,false,null,bp),e=t.spawn(1,'frigate',70000+distance,39000,false);hold(s);hold(e);mute(e);s.target=e;t.refreshSpatialIndex();return{s,e,i:bp.parts.findIndex(p=>p.kind===kind)};};
  const cut=(s,kind)=>{const p=s.model.blueprint.parts.find(p=>p.kind===kind),size=C.size(p),cs=s.model.cs,ca=Math.cos(s.angle),sa=Math.sin(s.angle);for(let yy=p.y;yy<p.y+size.h;yy++)for(let xx=p.x;xx<p.x+size.w;xx++){const lx=(xx+.5-s.model.nx/2)*cs,ly=(yy+.5-s.model.ny/2)*cs;t.damageHull(s,s.x+lx*ca-ly*sa,s.y+lx*sa+ly*ca,cs*.7,1,0,'cut',1-s.team,{bypassShield:true,defer:true});}t.flushDamage();};
  const rows=[];
  for(const kind of ['lens','convergence','pulse']){
   const {s,e,i}=place(kind);e.shieldCap=e.shield=e.shieldRegen=0;e.shieldBanks=null;const hp=e.hp;let charged=false,volley=null;
   for(let tick=0;tick<480;tick++){t.step(1);charged=charged||!!s.componentState.mounts[i].charging;if(!volley&&s.componentState.shots){const p=t.state().rounds.filter(p=>p.source===s.id);volley={count:p.length,damage:p.reduce((n,p)=>n+p.damage,0),speeds:p.map(p=>Math.hypot(p.vx,p.vy)),guided:p.every(p=>p.guided===true),events:p.reduce((n,p)=>n+(p.velocityEvents||0),0)};}}
   rows.push({kind,charged,volley,shots:s.componentState.shots,damage:hp-e.hp,impacts:t.state().destruction.impacts,finite:t.invariants().finite,velocityProtocol:t.invariants().validVelocityEvents});
  }
  let {s,e,i}=place('lens',650);e.alive=false;t.__save.syncRoster(t.state().ships);e=t.spawn(1,'cruiser',70650,39000,false);hold(e);mute(e);t.restoreShield(e);s.target=e;t.refreshSpatialIndex();const beforeShield=e.shield;t.step(240);const shields={before:beforeShield,after:e.shield,shots:s.componentState.shots};
  ({s,e,i}=place('pulse',500));const fighter=t.spawn(1,'fighter',70650,39100,false);hold(fighter);mute(fighter);t.refreshSpatialIndex();t.step(30);const screening={target:s.componentState.mounts[i].targetId,fighter:fighter.id,capital:e.id,shots:s.componentState.shots};
  ({s,e,i}=place('lens',650));cut(s,'ammo');const ammo=s.componentState.output.ammo;t.step(60);const energyOnly={alive:s.alive,ammo,shots:s.componentState.shots};
  ({s,e,i}=place('lens',650));for(let tick=0;tick<120&&!s.componentState.mounts[i].charging;tick++)t.step(1);const wasCharging=s.componentState.mounts[i].charging;cut(s,'lens');t.step(120);const damaged={wasCharging,health:s.componentState.health[i],shots:s.componentState.shots,charging:s.componentState.mounts[i].charging,alive:s.alive};t.repairHull(s);t.step(120);damaged.repairedShots=s.componentState.shots;
  ({s,e,i}=place('lens',650));const ally=t.spawn(0,'battleship',70280,39000,false);hold(ally);mute(ally);t.refreshSpatialIndex();t.step(120);const blocked={shots:s.componentState.shots,alive:s.alive};
  // Save a damaged powered assembly while a fresh charge and two real discs coexist.
  ({s,e,i}=place('lens',900));cut(s,'ammo');for(let tick=0;tick<120&&!s.componentState.shots;tick++)t.step(1);s.componentState.mounts[i].cooldown=0;t.step(1);
  const checkpoint=await v.capture(),activeDiscs=t.state().rounds.filter(p=>p.veyraDisc).length,activeCharge=s.componentState.mounts[i].charging;
  const norm=o=>Array.isArray(o)?o.map(norm):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().filter(k=>k!=='_staticMark').map(k=>[k,norm(o[k])])):o;
  const hash=async o=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(norm(o)))))).map(b=>b.toString(16).padStart(2,'0')).join('');
  t.step(120);const uninterrupted=await hash(await v.capture());await v.start({...v.configuration(),defender:'machine',attacker:'militia'});t.pause(true);await v.load(checkpoint);t.pause(true);t.step(120);const resumed=await hash(await v.capture());
  const beforeBad=await hash(await v.capture()),bad=JSON.parse(JSON.stringify(checkpoint));bad.rounds.find(p=>p.veyraDisc).discTurn=-1;let rejected=false;try{await v.load(bad);}catch{rejected=true;}const atomic=beforeBad===await hash(await v.capture());
  const badMount=JSON.parse(JSON.stringify(checkpoint));badMount.ships.find(s=>s.componentCustom).componentState.mounts[i].charge=100;let mountRejected=false;try{await v.load(badMount);}catch{mountRejected=true;}
  const save={activeDiscs,activeCharge,uninterrupted,resumed,rejected,mountRejected,atomic:atomic&&beforeBad===await hash(await v.capture())};
  // Reuse the actual disc objects for an ordinary native gun in the same battle.
  ({s,e,i}=place('lens',900));for(let tick=0;tick<120&&!s.componentState.shots;tick++)t.step(1);const discs=t.state().rounds.filter(p=>p.veyraDisc);mute(s);for(const p of discs)p.age=p.maxAge;t.step(70);const poolBefore=t.poolStats();e.alive=false;t.__save.syncRoster(t.state().ships);t.refreshSpatialIndex();
  const old=t.spawn(1,'frigate',71000,39000,false);hold(old);old.target=s;const m=old.arsenal.mounts.find(m=>m.kind==='main');m.target=s;m.targetType='ship';const pose=t.terranMountPose(old,m);m.angle=t.aimVector(old,s,t.pacedShotSpeed(old.d.shot*t.armamentFor(old).speed*1.2,t.armamentFor(old).kind),pose.x,pose.y).angle;t.refreshSpatialIndex();const n=t.state().rounds.length;t.fireTerranBattery(old,m);const ordinary=t.state().rounds.slice(n);
  const pool={before:poolBefore,after:t.poolStats(),count:ordinary.length,actualReuse:ordinary.some(p=>discs.includes(p)),clean:ordinary.every(p=>!p.guided&&!p.veyraDisc&&['orbitSide','discTurn','discFanLife','discGuideLife'].every(k=>p[k]===undefined))};
  return{rows,shields,screening,energyOnly,damaged,blocked,save,pool};
 });evidence.combat=combat;
 for(const row of combat.rows){const count={lens:2,convergence:3,pulse:1}[row.kind],damage={lens:96,convergence:250,pulse:18}[row.kind];record(row.kind+': real physical volley preserves its total energy and damages a hull',row.volley?.count===count&&Math.abs(row.volley.damage-damage)<1e-8&&row.damage>0&&row.finite&&row.velocityProtocol,row);if(row.kind!=='pulse')record(row.kind+': actual mounted charge precedes guided flight',row.charged&&row.volley.guided,row);}
 record('Disc contacts drain real directional shields',combat.shields.shots>0&&combat.shields.after<combat.shields.before,combat.shields);
 record('Pulse screen chooses a fighter ahead of a closer capital',combat.screening.shots>0&&combat.screening.target===combat.screening.fighter,combat.screening);
 record('Energy-fed emitters still fire after the physical ammo store is cut',combat.energyOnly.alive&&combat.energyOnly.ammo===0&&combat.energyOnly.shots>0,combat.energyOnly);
 record('Cutting a charging emitter cancels launch; repair restores it',combat.damaged.wasCharging&&combat.damaged.health<.25&&combat.damaged.shots===0&&!combat.damaged.charging&&combat.damaged.repairedShots>0,combat.damaged);
 record('Friendly capital hulls obstruct a saucer firing lane',combat.blocked.shots===0,combat.blocked);
 record('Damaged ship, charging emitter and in-flight discs resume the entire saved graph exactly',combat.save.activeDiscs===2&&combat.save.activeCharge&&combat.save.uninterrupted===combat.save.resumed,combat.save);
 record('Invalid disc guidance and emitter charge reject without changing the battle',combat.save.rejected&&combat.save.mountRejected&&combat.save.atomic,combat.save);
 record('Reused disc objects cannot give ordinary shells alien guidance',combat.pool.count>0&&combat.pool.actualReuse&&combat.pool.clean&&combat.pool.after.reused>combat.pool.before.reused,combat.pool);
 // Fully armed capitals retain all default physical hit and shield rules.
 evidence.duels=[];
 for(const enemy of ['aegis','imperium','veyra']){
  const duel=await page.evaluate(async enemy=>{const v=vf().__v3,t=vf().__test;await v.start({...v.configuration(),defender:'veyra',attacker:enemy,seed:54054,rules:{...v.defaultRules(),fighterBlasters:undefined},production:false,reinforceDefender:false,reinforceAttacker:false,squadrons:false});t.pause(true);const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=0;t.__save.syncRoster(st.ships);st.options.production=st.options.reinforce=st.options.director=false;t.refreshSpatialIndex();const a=t.spawn(0,'battleship',70000,39000,false),b=t.spawn(1,'battleship',71000,39000,false);for(const[s,e]of [[a,b],[b,a]]){s.angle=s.turret=s.team?Math.PI:0;s.target=e;s.order={kind:'attack',id:e.id};s.scan=s.aiNext=s.jumpCooldown=9999;}t.refreshSpatialIndex();let death=null;const trace=[];for(let second=1;second<=120;second++){t.step(60);if(second%15===0)trace.push({second,a:a.hp/a.d.hp,b:b.hp/b.d.hp,aShots:a.componentState.shots,bShot:b.lastShot});if(!a.alive||!b.alive){death=second;break;}}return{enemy,death,trace,shots:a.componentState.shots,bShot:b.lastShot,impacts:st.destruction.impacts,finite:t.invariants().finite,roster:t.rosterAudit().mismatches};},enemy);
  evidence.duels.push(duel);record('Fully armed Veyra / '+enemy+' capital duel survives the opening and exchanges real hits',(!duel.death||duel.death>=30)&&duel.shots>0&&duel.bShot>0&&duel.impacts>0&&duel.finite&&duel.roster.length===0,duel);
 }
 // Frozen references predate the presentation-only spectacle pref (absent from their captures); strip only that key, keep everything else byte-pinned.
 const snapshot=async()=>page.evaluate(async()=>{const v=vf().__v3,t=vf().__test;for(let i=0;i<60;i++)t.render();const norm=(o,path='')=>Array.isArray(o)?o.map(v=>norm(v,path)):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().filter(k=>k!=='_staticMark'&&!(path==='globals.options'&&k==='spectacle')).map(k=>[k,norm(o[k],path?path+'.'+k:k)])):o;const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n=>n.toString(16).padStart(2,'0')).join('');const pixels=async id=>{const c=document.getElementById(id);return hash(c.getContext('2d').getImageData(0,0,c.width,c.height).data);};return{state:await hash(new TextEncoder().encode(JSON.stringify(norm(await v.capture())))),canvas:await pixels('space'),map:await pixels('map')};});
 if(process.env.VF_VEYRA_REFERENCE_URL){
  evidence.reference=process.env.VF_VEYRA_REFERENCE_URL;evidence.archives=[];
  const scene=async(url,defender,attacker)=>{await gotoApp(page,url);await ready();const config={defender,attacker,seed:54054,production:true,reinforceDefender:true,reinforceAttacker:true};const start=async config=>{const v=vf().__v3;await v.start({...v.configuration(),...config,rules:{...v.defaultRules(),fighterBlasters:undefined}});vf().__test.pause(true);if(typeof vf().__test.setSpectacle==='function')vf().__test.setSpectacle(false);};await page.evaluate(start,config);await page.reload({waitUntil:'load'});await ready();await page.evaluate(start,config);};
  for(const [defender,attacker]of [['aegis','xenohive'],['machine','militia']]){
   await scene(evidence.reference,defender,attacker);await page.evaluate(()=>vf().__test.step(600));const saved=await page.evaluate(()=>vf().__v3.capture());await page.evaluate(()=>vf().__test.step(120));const before=await snapshot();
   // Background stars are an existing unsaved presentation cache. Construct
   // the same seeded scene on both builds before comparing archive pixels.
   await scene(url,defender,attacker);await page.evaluate(async saved=>{await vf().__v3.load(saved);vf().__test.pause(true);vf().__test.step(120);},saved);const after=await snapshot(),row={defender,attacker,before,after};evidence.archives.push(row);
   record('Frozen VF-053 '+defender+' / '+attacker+' retains complete state and both painted canvases',Object.keys(before).every(k=>before[k]===after[k]),row);
  }
 }
 await page.evaluate(async()=>{const v=vf().__v3,t=vf().__test;await v.start({...v.configuration(),defender:'veyra',attacker:'aegis',seed:54054,rules:{...v.defaultRules(),fighterBlasters:undefined},production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);for(const s of t.state().ships)s.alive=false;t.__save.syncRoster(t.state().ships);t.refreshSpatialIndex();let selected;for(let i=0;i<VFVeyra.classes.length;i++){const s=t.spawn(0,VFVeyra.classes[i],69000+(i%4)*480,38000+Math.floor(i/4)*520,false);s.angle=s.turret=0;s.order={kind:'hold',x:s.x,y:s.y};s.scan=s.aiNext=s.reload=9999;if(s.type==='battleship')selected=s;}t.refreshSpatialIndex();t.select(selected.id);v.visitCamera({x:69700,y:38250,z:80,tx:69700,ty:38250,tz:80});t.render();});
 record('Selected saucer displays all three actual mounted weapon readouts',await page.evaluate(()=>!document.getElementById('escalationInspector').hidden&&['Phase-shear lens','Phase convergence chamber','Split-pulse projector'].every(name=>document.getElementById('escalationRows').textContent.includes(name))));
 await page.screenshot({path:screenshot('saucers-desktop')});await page.setViewport({width:390,height:844});await page.click('#v2Workspace');await page.select('#v2Defender','veyra');await page.screenshot({path:screenshot('faction-mobile')});
 record('Mobile battle setup exposes the saucer faction without horizontal overflow',await page.evaluate(()=>{const d=document.getElementById('v2Dialog');return d.scrollWidth<=d.clientWidth+1&&document.getElementById('v2Defender').value==='veyra';}));
 evidence.backends=await readBackendStatus(page);record('No browser or console errors',errors.length===0,errors);reporter.summary('Veyra visitors');completed=true;
}catch(error){fatalError=String(error);throw error;
}finally{
 evidence.modules=Object.fromEntries(['03-main.js','07-v2-assets.js','08-v2-ui.js','10-component-core.js','14-veyra.js'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(new URL('../modular/js/'+name,import.meta.url))).digest('hex')]));
 evidence.result={fails:reporter.fails,skips:reporter.skips,completed,fatalError};if(process.env.VF_VEYRA_REPORT)fs.writeFileSync(process.env.VF_VEYRA_REPORT,JSON.stringify(evidence,null,2)+'\n');await browser.close();
}reporter.applyExit();
