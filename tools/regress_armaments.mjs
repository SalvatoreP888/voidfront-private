// Preserve the original faction/refit weapon contracts under their saved armament rules; current fighter blasters have a separate both-build suite.
// Historical fleet invariants cover the 19 prior factions; added Frontier
// mechanics and doctrine are verified separately by regress_frontier.
// Physical refit combat, stock coverage, UI, atomic saves, source guards.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),{check,summary,applyExit}=reporter;
const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
const output=process.env.VF_ARMAMENT_REPORT||path.join(os.tmpdir(),'vf058-armaments.json');
const source=async()=>{const r=await fetch(url);if(!r.ok)throw Error('Application source unavailable');const entry=await r.text(),files={entry:crypto.createHash('sha256').update(entry).digest('hex')};for(const m of entry.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/g)){const r=await fetch(new URL(m[1],url));if(!r.ok)throw Error('Module unavailable');files[m[1]]=crypto.createHash('sha256').update(await r.text()).digest('hex');}return files;};
const evidence={label:'software CPU/Canvas; no hardware GPU qualification',url,args,checks:[],errors,source:await source()};
const record=(name,pass,detail)=>{check(name,pass,detail?JSON.stringify(detail):'');evidence.checks.push({name,pass,detail});};
try{
 await page.setViewport({width:1280,height:800});await gotoApp(page,url);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));
 record('V3 defaults enable the versioned stock arsenal',await page.evaluate(()=>vf().__v3.rules().armaments===VFComponents.REFIT_VERSION));
 const result=await page.evaluate(async()=>{
  const v=vf().__v3,t=vf().__test,C=VFComponents;
  const start=async(defender='aegis',attacker='aegis')=>{await v.start({...v.configuration(),defender,attacker,seed:58058,rules:{...v.defaultRules(),fighterBlasters:undefined},production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);};
  const clear=()=>{const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.pending.length=0;Object.assign(st.options,{production:false,reinforce:false,director:false});t.__save.syncRoster(st.ships);t.refreshSpatialIndex();return st;};
  const hold=s=>{s.warp=0;s.homeStart=null;s.departAt=0;s.angle=s.turret=s.team?Math.PI:0;s.scan=s.aiNext=99999;s.order={kind:'hold',x:s.x,y:s.y};};
  const mute=s=>{s.arsenal=s.extraArsenal=s.interceptor=null;if(s.ancient){s.ancient.nextSpear=99999;for(const m of s.ancient.mounts){m.phase='cooling';m.timer=99999;m.target=null;}}s.scan=s.aiNext=s.reload=99999;s.target=null;for(const m of s.componentState.mounts)if(m)m.cooldown=99999;};
  const cut=(s,kind)=>{const part=s.model.blueprint.parts.find(p=>p.kind===kind),size=C.size(part);for(let y=part.y;y<part.y+size.h;y++)for(let x=part.x;x<part.x+size.w;x++){const point=t.hullWorld(s,x+.5,y+.5);t.damageHull(s,point.x,point.y,s.model.cs*.7,1,0,'cut',1-s.team,{bypassShield:true,defer:true});}t.flushDamage();};
  const single=kind=>{const bp=C.preset('aegis','frigate',VF2Assets),at=bp.parts.findIndex(p=>p.kind==='cannon'),old=bp.parts[at],part={...old,kind},size=C.size(part),report=C.analyze(bp),erase=new Set();for(let y=part.y;y<part.y+size.h;y++)for(let x=part.x;x<part.x+size.w;x++)erase.add(report.cells[x+y*bp.width]);const parts=[];
   for(let i=0;i<bp.parts.length;i++){const p=bp.parts[i];if(erase.has(i))continue;if(C.weapons[p.kind]){const size=C.size(p);for(let y=p.y;y<p.y+size.h;y++)for(let x=p.x;x<p.x+size.w;x++)parts.push({kind:'frame',x,y,rotation:0});}else parts.push(p);}return C.normalize({...bp,name:'QA '+kind,parts:parts.concat(part)});
  };
  const place=(kind,shield=false,distance=450)=>{clear();const bp=single(kind),s=t.spawn(0,'frigate',70000,39000,false,null,bp),e=t.spawn(1,'battleship',70000+distance,39000,false);hold(s);hold(e);mute(e);s.target=e;s.reload=99999;if(!shield){e.shieldCap=e.shield=e.shieldRegen=0;e.shieldBanks=null;}t.refreshSpatialIndex();return{s,e,index:bp.parts.findIndex(p=>p.kind===kind)};};
  await start();const weapons=[];
  for(const[kind]of C.refitSpecs){const{s,e,index}=place(kind,kind==='ion'),hp=e.hp,shield=e.shield;let salvo=null,dot=false,beam=false,penetration=false,jam=false;
   for(let k=0;k<600;k++){t.step(1);const shots=t.state().rounds.filter(p=>p.source===s.id&&!p.fragment);if(!salvo&&shots.length)salvo=shots.map(p=>({damage:p.damage,kind:p.kind,shield:p.weapon.shield,jam:p.weapon.jam||0,burn:p.weapon.burn||0,corrode:p.weapon.corrode||0,guided:!!p.guided}));dot||=e.dotHits?.some(d=>d.kind===(kind==='corrosive'?'corrode':'burn'));beam||=s.componentState.mounts[index].beam?.left>0;penetration||=t.state().combatStats.penetrations>0;jam||=e.shieldBanks?.some(b=>b.lastHit>0);}
   weapons.push({kind,shots:s.componentState.shots,damage:hp-e.hp,shieldDamage:shield-e.shield,salvo,dot,beam,penetration,jam,finite:t.invariants().finite});
  }
  const supplies=[];
  for(const kind of ['ion','plasma','shard','cutter','burstCannon','torpedo']){const{s,e,index}=place(kind);cut(s,'ammo');t.step(180);supplies.push({kind,ammo:s.componentState.output.ammo,shots:s.componentState.shots,alive:s.alive,energyOnly:!!C.weapons[kind].energyOnly});}
  const disabled=[];
  for(const kind of ['burstCannon','ion','cutter','phaseLens']){const{s,e,index}=place(kind);cut(s,kind);t.step(180);const stopped=s.componentState.shots===0,health=s.componentState.health[index];t.repairHull(s);t.step(180);disabled.push({kind,stopped,health,resumed:s.componentState.shots>0});}
  const blockers=[];for(const kind of ['burstCannon','cutter','phaseLens']){const{s,e,index}=place(kind,false,700),p=s.model.blueprint.parts[index],size=C.size(p),pose=t.hullWorld(s,p.x+size.w/2,p.y+size.h/2);const ally=t.spawn(0,'cruiser',70350,(pose.y+e.y)/2,false);hold(ally);mute(ally);t.refreshSpatialIndex();t.step(180);blockers.push({kind,shots:s.componentState.shots,allyHP:ally.hp,originalHP:ally.d.hp});}
  const stock=[],expansionKeys=new Set(['stormglass','loom','inertial']),expansion=[];
  // These 146 legacy grids own the versioned conventional refit banks. Keep
  // every original firing assertion; new native exotic grids must stay intact
  // and their nine physical firing contracts run in regress_new_factions.mjs.
  for(const f of v.factions().filter(f=>['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra'].includes(f.key))){await start(f.key,f.key);for(const type of f.classes)for(const team of [0,1]){clear();const sign=team?-1:1,s=t.spawn(team,type,70000,39000,false),e=t.spawn(1-team,'cruiser',70000+sign*(type==='fighter'?300:450),39000,false,null,C.preset('aegis','cruiser',VF2Assets));hold(s);hold(e);mute(e);e.shieldCap=e.shield=e.shieldRegen=0;e.shieldBanks=null;s.target=e;s.reload=0;s.lastShot=-99;t.refreshSpatialIndex();
    const direct=!['ancients','veyra'].includes(f.key)&&t.fire(s,e),native=t.armamentFor(s),salvo=t.state().rounds.filter(p=>p.source===s.id);const expected=direct&&salvo.every(p=>p.weapon.refit&&p.kind===native.kind);t.step(360);t.render();stock.push({faction:f.key,type,team,refitted:s.model.blueprint.parts.some(p=>C.weapons[p.kind]?.refit),newPrimary:native.refit||f.key==='ancients'||f.key==='veyra',emitted:!!direct||s.lastShot>=0,naturalFire:s.lastShot>0,physical:!!direct?expected:s.componentState.shots>0||s.lastShot>=0,finite:t.invariants().finite,roster:t.rosterAudit().mismatches.length});}}
  for(const f of v.factions().filter(f=>expansionKeys.has(f.key)))for(const type of f.classes){const bp=C.preset(f.key,type,VF2Assets),before=JSON.stringify(bp),refitted=C.refit(bp,VF2Assets);expansion.push({faction:f.key,type,valid:C.analyze(bp).valid,unchanged:JSON.stringify(refitted)===before,weapons:bp.parts.filter(p=>C.weapons[p.kind]).map(p=>({kind:p.kind,exotic:C.weapons[p.kind].exotic===true,refit:!!C.weapons[p.kind].refit}))});}
  const interceptors=[];
  for(const faction of ['aegis','martian','helios','nomad','imperium','aurora']){await start(faction,'aegis');clear();const s=t.spawn(0,'fighter',70000,39000,false),e=t.spawn(1,'cruiser',70300,39000,false);hold(s);hold(e);mute(e);s.target=e;s.reload=0;t.refreshSpatialIndex();let refitted=0,beam=false,seeker=false,maxBudget=0;
   for(let i=0;i<2400;i++){t.step(1);refitted=Math.max(refitted,s.componentState.shots);beam||=!!s.interceptor?.visual;seeker||=t.state().rounds.some(p=>p.source===s.id&&p.guided&&!p.veyraDisc);maxBudget=Math.max(maxBudget,s.interceptor?.refitBudget||0);}
   const normalize=x=>Array.isArray(x)?x.map(normalize):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>k!=='_staticMark').map(k=>[k,normalize(x[k])])):x;
   const digest=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(normalize(x)))))).map(n=>n.toString(16).padStart(2,'0')).join('');
   const checkpoint=await v.capture();t.step(120);const control=await digest(await v.capture());await v.load(checkpoint);t.step(120);const replay=await digest(await v.capture()),before=await digest(await v.capture()),rejects=[];
   for(const [key,value]of [['refitBudget',-1],['refitBudget',1000],['refitAt',-1]]){const bad=JSON.parse(JSON.stringify(checkpoint));bad.ships.find(s=>s.interceptor).interceptor[key]=value;let rejected=false;try{await v.load(bad);}catch{rejected=true;}rejects.push(rejected&&before===await digest(await v.capture()));}
   interceptors.push({faction,refitted,beam,seeker,maxBudget,cap:s.componentState.output.battery+40,finite:t.invariants().finite,control,replay,rejects});}
  await start('militia','veyra');clear();const a=t.spawn(0,'cruiser',70000,39000,false),b=t.spawn(1,'cruiser',70650,39000,false);for(const s of [a,b]){hold(s);s.target=s===a?b:a;s.order={kind:'attack',id:s.target.id};}t.refreshSpatialIndex();t.step(121);
  const norm=x=>Array.isArray(x)?x.map(norm):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>k!=='_staticMark').map(k=>[k,norm(x[k])])):x;
  const hash=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(norm(x)))))).map(n=>n.toString(16).padStart(2,'0')).join('');
  const save=await v.capture();t.step(120);const control=await hash(await v.capture());await start('machine','ancients');await v.load(save);t.step(120);const replay=await hash(await v.capture()),before=await hash(await v.capture()),rejects=[];
  for(const mutate of [doc=>doc.globals.extras.v2.armaments='future',doc=>doc.globals.extras.player.rules.armaments='classic',doc=>doc.ships.find(s=>s.componentState).componentState.mounts=[],doc=>doc.templates[doc.ships[0].modelKey].blueprint.parts[0].kind='unknown']){const bad=JSON.parse(JSON.stringify(save));mutate(bad);let rejected=false;try{await v.load(bad);}catch{rejected=true;}rejects.push(rejected&&before===await hash(await v.capture()));}
  return{weapons,supplies,disabled,blockers,stock,expansion,interceptors,save:{control,replay,rejects,marker:save.globals.extras.v2.armaments}};
 });evidence.combat=result;
 for(const row of result.weapons)record(row.kind+': physical fire reaches hull or shields',row.shots>0&&(row.damage>0||row.shieldDamage>0)&&row.finite,row);
 for(const kind of ['plasma','corrosive'])record(kind+': impact creates real localized ongoing damage',result.weapons.find(r=>r.kind===kind).dot);
 record('Cutting beam produces a real occluded ray',result.weapons.find(r=>r.kind==='cutter').beam);
 record('Ion volley carries actual shield overload and recharge jam',result.weapons.find(r=>r.kind==='ion').salvo?.every(p=>p.shield===2&&p.jam===3));
 for(const row of result.supplies)record(row.kind+': physical ammo cut obeys power/projectile supply',row.ammo===0&&row.alive&&(row.energyOnly?row.shots>0:row.shots===0),row);
 for(const row of result.disabled)record(row.kind+': destroyed mount stops; real refit restores fire',row.stopped&&row.health<.25&&row.resumed,row);
 for(const row of result.blockers)record(row.kind+': friendly hull blocks launch without friendly damage',row.shots===0&&row.allyHP===row.originalHP,row);
 record('All 146 stock designs fight with their refits on both sides',result.stock.length===292&&result.stock.every(r=>r.refitted&&r.newPrimary&&r.emitted&&r.naturalFire&&r.physical&&r.finite&&!r.roster),result.stock.filter(r=>!r.refitted||!r.newPrimary||!r.emitted||!r.naturalFire||!r.physical||!r.finite||r.roster));
 record('All 24 expansion designs retain their authored exotic arsenal through conventional refit',result.expansion.length===24&&new Set(result.expansion.map(r=>r.faction)).size===3&&result.expansion.every(r=>r.valid&&r.unchanged&&r.weapons.length>0&&r.weapons.every(w=>w.exotic&&!w.refit)),result.expansion);
 for(const row of result.interceptors){record(row.faction+': native fighter firing retains the beam and guided seekers alongside its physical refit',row.refitted>0&&row.beam&&row.seeker&&row.maxBudget<=row.cap&&row.finite,row);record(row.faction+': interceptor reserve and physical rounds resume exactly; malformed reserves reject atomically',row.control===row.replay&&row.rejects.every(Boolean),row);}
 record('Full saved battle resumes exactly after 120 ticks',result.save.control===result.save.replay,result.save);
 record('Unknown versions, mismatches and malformed physical mounts reject atomically',result.save.rejects.every(Boolean),result.save.rejects);
 // Visible weapon selection, details and responsive controls.
 await page.click('#shipyardOpen');await page.click('#yardCategories button:nth-child(4)');
 record('All twelve new components appear as usable Shipyard choices',await page.evaluate(()=>VFComponents.refitSpecs.every(([id])=>!!document.getElementById('yardPart-'+id))));
 await page.click('#yardPart-ion');record('Selecting an ion part shows its actual behavior',await page.evaluate(()=>document.getElementById('yardPartName').textContent==='Ion disruptor'&&document.getElementById('yardPartDetail').textContent.includes('shield')));
 await page.screenshot({path:path.join(os.tmpdir(),'vf058-shipyard-desktop.png')});await page.setViewport({width:390,height:844});
 record('Mobile editor keeps deploy and canvas visible without horizontal overflow',await page.evaluate(()=>{const d=document.getElementById('shipyardDialog'),b=document.getElementById('yardDeploy').getBoundingClientRect();return d.scrollWidth<=innerWidth&&b.right<=innerWidth&&b.bottom<=innerHeight;}));await page.screenshot({path:path.join(os.tmpdir(),'vf058-shipyard-mobile.png')});await page.click('#yardClose');
 record('Page is the populated V3 game',await page.evaluate(()=>document.title.includes('VOIDFRONT V3')&&document.getElementById('v2Workspace').textContent==='V3 Battle'&&document.body.innerText.includes('VOIDFRONT')));
 record('Zero browser/console errors',errors.length===0,errors);
 record('Actual served code stayed frozen throughout testing',JSON.stringify(evidence.source)===JSON.stringify(await source()));
 summary('Arsenal expansion');
}finally{evidence.result={fails:reporter.fails,skips:reporter.skips};fs.writeFileSync(output,JSON.stringify(evidence,null,2)+'\n');await browser.close();}
applyExit();
