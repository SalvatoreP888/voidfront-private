// Real material failures in a tiny fighter must not become extra gun salvos.
// Compare against an actual published VF064 checkpoint, then exercise the
// new explicitly saved rule and its historical continuation in both builds.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,readBackendStatus,createReporter} from './harness.mjs';
const referenceURL=process.env.VF_FIGHTER_SAFETY_REFERENCE_URL;
if(!referenceURL)throw Error('VF_FIGHTER_SAFETY_REFERENCE_URL must name the actual published VF064 application');
const legacyURL=process.env.VF_FIGHTER_SAFETY_LEGACY_REFERENCE_URL||process.env.VF_REFERENCE_URL;
if(!legacyURL)throw Error('VF_FIGHTER_SAFETY_LEGACY_REFERENCE_URL must name the actual published VF048 application');
const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
const reportPath=process.env.VF_FIGHTER_SAFETY_REPORT||path.join(process.env.VF_EVIDENCE_DIR||'_scratch/vf065',process.env.VF_EVIDENCE_NAME||'fighter-combat-safety.json');
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>k!=='_staticMark').map(k=>[k,canonical(x[k])])):x;
const digest=x=>crypto.createHash('sha256').update(JSON.stringify(canonical(x))).digest('hex');
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter();
const evidence={url,referenceURL,legacyURL,args,checks:[],errors};
const record=(name,pass,detail)=>{reporter.check(name,pass,JSON.stringify(detail));evidence.checks.push({name,pass:!!pass,detail});};
async function identity(app){const r=await fetch(app);if(!r.ok)throw Error('Cannot read application '+app);const body=await r.text(),sha=body=>crypto.createHash('sha256').update(body).digest('hex'),files={entry:sha(body)};for(const m of body.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)=["']([^"']+\.(?:js|css))["']/g)){const f=await fetch(new URL(m[1],app));if(!f.ok)throw Error('Cannot read '+m[1]);files[m[1]]=sha(await f.text());}return {url:app,files};}
async function open(app){await gotoApp(page,app);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));}
async function install(){await page.evaluate(()=>{
 const g=vf(),t=g.__test,v=g.__v3;
 const hold=s=>{Object.assign(s,{warp:0,homeStart:null,departAt:0,jumpCooldown:9999,vx:0,vy:0,driveOmega:0,omega:0,impactSpin:0,target:null,reload:9999,scan:9999,aiNext:9999,launch:9999,arsenal:null,extraArsenal:null,interceptor:null,angle:0,turret:0});s.order={kind:'hold',x:s.x,y:s.y};return s;};
 const start=async()=>{await v.start({...v.configuration(),defender:'aegis',attacker:'aegis',seed:79321,production:false,reinforceDefender:false,reinforceAttacker:false,squadrons:false,customFactions:[],scene:undefined,rules:v.defaultRules()});t.pause(true);const s=t.state();for(const b of s.ships)b.alive=false;s.rounds.length=s.wrecks.length=s.chips.length=s.pending.length=0;Object.assign(s.options,{production:false,reinforce:false,director:false,shakes:false});t.__save.syncRoster(s.ships);t.refreshSpatialIndex();};
 const hurt=(s,r,target,cause,energy=15)=>{let hits=0;while(s.alive&&r.health>target&&hits++<300){const h=s.vox||s.model;let index=-1,best=-1;for(const i of r.indices)if(h.mat[i]&&h.hp[i]>best){index=i;best=h.hp[i];}if(index<0)break;const p=index%h.plane,q=t.hullWorld(s,p%h.nx+.5,Math.floor(p/h.nx)+.5);t.damageHull(s,q.x,q.y,s.d.hp/s.model.totalHP*energy,1,0,'internal',1,{bypassShield:true,defer:true,reactorCells:new Set(r.indices),sourceId:999,cause});t.flushDamage();t.refreshComponentShip(s,true);}return hits;};
 const fixture=async()=>{await start();const source=hold(t.spawn(0,'fighter',70000,38000,false)),ally=hold(t.spawn(0,'fighter',70060,38000,false));t.refreshSpatialIndex();const ammo=source.catastrophe.magazines[0],ammoHP=ally.hp;hurt(source,ammo,.35,'incoming ammunition hit');const warning=structuredClone(ammo);hurt(source,source.catastrophe.reactors[0],.01,'incoming core hit',30);t.refreshSpatialIndex();return {source,ally,warning,ammoHP};};
 const run=async(n=180)=>{const shots=[],seen=new Set();for(let k=0;k<n;k++){t.step(1);for(const p of t.state().rounds)if(!seen.has(p._impactId)){seen.add(p._impactId);shots.push({tick:k,id:p._impactId,kind:p.kind,source:p.source,sourceKind:p.sourceKind,by:p.by,sourceId:p.sourceId,damage:p.damage,friendlyFire:p.friendlyFire,x:p.x,y:p.y,vx:p.vx,vy:p.vy});}}return {shots,state:structuredClone(await v.capture()),invariants:t.invariants()};};
 window.__fs={start,fixture,run};
});}
let fatal=null;
try{
 evidence.sourceBefore={reference:await identity(referenceURL),legacy:await identity(legacyURL),candidate:await identity(url)};
 await open(referenceURL);await install();
 const published=await page.evaluate(async()=>{const g=vf(),f=await __fs.fixture(),saved=structuredClone(await g.__v3.capture()),result=await __fs.run(180);return {saved,result,warning:f.warning,alive:f.source.alive,events:g.__catastrophe.timeline(f.source),rules:g.__v3.rules()};});
 evidence.published=published;
 record('Actual published dead fighter fragments emit physical friendly-fire cookoff rounds with all weapons disabled',published.rules.fighterSafety===undefined&&!published.alive&&published.warning.status==='failing'&&published.result.shots.some(p=>p.kind==='catastrophe-shrapnel'&&p.sourceKind==='wreck'&&p.friendlyFire&&p.damage>0),{rules:published.rules,warning:published.warning,shots:published.result.shots,events:published.events});
 await open(url);await install();evidence.backend=await readBackendStatus(page);
 record('Fighter safety candidate executes real CPU and Canvas',evidence.backend.compute.active==='cpu'&&evidence.backend.graphics.active==='canvas',evidence.backend);
 await page.evaluate(async saved=>{await vf().__v3.load(structuredClone(saved));vf().__test.pause(true);},published.saved);
 const oldLoad=await page.evaluate(()=>vf().__v3.capture()),oldFuture=await page.evaluate(()=>__fs.run(180));
 record('Actual VF064 checkpoint keeps its complete graph and exact unmarked 180-tick physical cookoff future',digest(oldLoad)===digest(published.saved)&&digest(oldFuture.state)===digest(published.result.state)&&digest(oldFuture.shots)===digest(published.result.shots),{load:[digest(oldLoad),digest(published.saved)],future:[digest(oldFuture.state),digest(published.result.state)],shots:[digest(oldFuture.shots),digest(published.result.shots)]});
 const fresh=await page.evaluate(async()=>{const g=vf(),f=await __fs.fixture(),saved=structuredClone(await g.__v3.capture()),result=await __fs.run(180);return {saved,result,warning:f.warning,alive:f.source.alive,events:g.__catastrophe.timeline(f.source),rules:g.__v3.rules()};});
 evidence.fresh=fresh;
 record('Fresh V3 records the explicit safety rule in both authoritative save contracts',fresh.rules.fighterSafety==='fighter-safety-v1'&&fresh.saved.globals.extras.v2.fighterSafety==='fighter-safety-v1'&&fresh.saved.globals.extras.player.rules.fighterSafety==='fighter-safety-v1',{rules:fresh.rules,extras:fresh.saved.globals.extras.v2});
 record('Real dead fighter stores burn locally once per surviving store; no wreck gun salvos remain',!fresh.alive&&fresh.warning.status==='failing'&&fresh.events.some(e=>e.kind==='magazine-burst')&&!fresh.result.shots.some(p=>p.kind==='catastrophe-shrapnel')&&fresh.result.invariants.finite,{shots:fresh.result.shots,events:fresh.events,invariants:fresh.result.invariants});
 await page.evaluate(async saved=>{await vf().__v3.load(structuredClone(saved));vf().__test.pause(true);},fresh.saved);
 const newLoad=await page.evaluate(()=>vf().__v3.capture()),newFuture=await page.evaluate(()=>__fs.run(180));
 record('A marked live-fuse fighter checkpoint resumes its exact complete 180-tick future',digest(newLoad)===digest(fresh.saved)&&digest(newFuture.state)===digest(fresh.result.state)&&digest(newFuture.shots)===digest(fresh.result.shots),{load:[digest(newLoad),digest(fresh.saved)],future:[digest(newFuture.state),digest(fresh.result.state)]});
 evidence.legacyTransitions=[];
 for(const edition of ['v1','v2']){
  await open(legacyURL);
  const saved=await page.evaluate(async edition=>{const g=vf(),v=g.__v2,t=g.__test;await v.start({...v.configuration(),edition,defender:'aegis',attacker:'machine',seed:79321,production:false,reinforceDefender:false,reinforceAttacker:false,rules:v.defaultRules()});t.pause(true);const state=t.state();for(const b of state.ships)b.alive=false;state.rounds.length=state.wrecks.length=state.pending.length=state.groups.length=0;t.__save.syncRoster(state.ships);t.refreshSpatialIndex();return v.capture();},edition);
  await open(url);await page.evaluate(async saved=>{await vf().__v3.load(saved);vf().__test.pause(true);},saved);
  const restored=await page.evaluate(()=>{const g=vf(),v=g.__v3;return{edition:v.configuration().edition,safety:g.__test.fighterSafety(),marker:v.rules().fighterSafety};});
  record(`Actual VF048 ${edition} checkpoint loads with its unmarked historical fighter safety`,saved.globals.extras?.v2?.fighterSafety===undefined&&restored.edition===edition&&restored.safety===false&&restored.marker===undefined,{edition,restored,checkpoint:digest(saved)});
  // Reset lives in the collapsible command panel. Invoke its installed DOM
  // control handler without depending on the player's panel visibility.
  await page.$eval('#reset',button=>button.click());await page.evaluate(()=>vf().__test.pause(true));
  const reset=await page.evaluate(async()=>{const g=vf(),v=g.__v3,saved=await v.capture();return{edition:v.configuration().edition,safety:g.__test.fighterSafety(),rules:v.rules(),extras:saved.globals.extras.v2,components:g.__test.state().ships.every(s=>s.model.componentVersion===1),ships:g.__test.state().ships.length};});
  record(`Resetting an actual ${edition} archive starts a marked V3 compact fighter battle`,reset.edition==='v3'&&reset.safety&&reset.rules.fighterSafety==='fighter-safety-v1'&&reset.extras.fighterSafety==='fighter-safety-v1'&&reset.rules.compactFighters==='compact-fighters-v1'&&reset.components&&reset.ships>0,{edition,reset});
  evidence.legacyTransitions.push({edition,saved,restored,reset});
 }
 record('Fighter safety produces no browser runtime errors',errors.length===0,errors);
 evidence.sourceAfter={reference:await identity(referenceURL),legacy:await identity(legacyURL),candidate:await identity(url)};
 record('Served sources remain unchanged during the before/after comparison',digest(evidence.sourceBefore)===digest(evidence.sourceAfter),evidence.sourceAfter);
}catch(error){fatal=error;evidence.fatal=String(error.stack||error);}
finally{fs.mkdirSync(path.dirname(reportPath),{recursive:true});fs.writeFileSync(reportPath,JSON.stringify(evidence,null,2)+'\n');await browser.close();}
if(fatal)throw fatal;reporter.summary('Fighter ammunition safety');reporter.applyExit();
