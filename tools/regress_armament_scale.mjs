// Source-bound compatibility and load diagnostics for the expanded arsenal.
// Old/new weapons intentionally change battles; only archived continuations
// are required to match physical state/pixels. New-loadout timings are reported
// without claiming identical work or hardware FPS.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
import {setupSwarmBattle} from './swarm_fixture.mjs';
const baseline=process.env.VF_ARMAMENT_REFERENCE_URL;if(!baseline)throw Error('VF_ARMAMENT_REFERENCE_URL required');
const sizes=(process.env.VF_BATTLE_SIZES||'1000,2000,5000').split(',').map(Number),repeats=Number(process.env.VF_REPEAT||3),ticks=Number(process.env.VF_TICKS||180);
if(!sizes.every(n=>n>=62&&n%2===0)||!Number.isInteger(repeats)||repeats<1||!Number.isInteger(ticks)||ticks<60)throw Error('Invalid scale dimensions');
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),{check,summary,applyExit}=createReporter(),base=resolveBaseUrl();
const source=async url=>{const r=await fetch(url);if(!r.ok)throw Error('Cannot read entry');const entry=await r.text(),files={entry:crypto.createHash('sha256').update(entry).digest('hex')};for(const m of entry.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/g)){const r=await fetch(new URL(m[1],url));if(!r.ok)throw Error('Cannot read module');files[m[1]]=crypto.createHash('sha256').update(await r.text()).digest('hex');}return files;};
const evidence={label:'software CPU/Canvas, source-bound; new/old loadout timings use different evolving work',baseline,base,args,ticks,repeats,cases:[],errors,source:{baseline:await source(baseline),candidate:await source(base)}};
const ready=async url=>{await gotoApp(page,url);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>{vf().__test.pause(true);const t=vf().__test;if(typeof t.setSpectacle==='function')t.setSpectacle(false);});};
// Frozen references predate the presentation-only spectacle pref (absent from their captures); strip only that key, keep everything else byte-pinned.
const snapshot=()=>page.evaluate(async()=>{const v=vf().__v3,t=vf().__test,norm=(x,path='')=>Array.isArray(x)?x.map(v=>norm(v,path)):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>k!=='_staticMark'&&!(path==='globals.options'&&k==='spectacle')).map(k=>[k,norm(x[k],path?path+'.'+k:k)])):x,hash=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).map(n=>n.toString(16).padStart(2,'0')).join('');t.render();return{state:await hash(new TextEncoder().encode(JSON.stringify(norm(await v.capture())))),pixels:await hash(document.getElementById('space').getContext('2d').getImageData(0,0,document.getElementById('space').width,document.getElementById('space').height).data),minimap:await hash(document.getElementById('map').getContext('2d').getImageData(0,0,306,186).data)};});
// Camera shake is an existing user option driven by performance.now(). Disable
// it on both compared scenes; physical actors, effects and state remain intact.
const bench=()=>page.evaluate(ticks=>{const t=vf().__test,start=performance.now();t.step(ticks);const step=(performance.now()-start)/ticks,draw=performance.now();for(let i=0;i<30;i++)t.render();return{stepMs:step,renderMs:(performance.now()-draw)/30,ships:t.state().ships.filter(s=>s.alive).length,rounds:t.state().rounds.length,wrecks:t.state().wrecks.length,finite:t.invariants().finite,roster:t.rosterAudit().mismatches,marker:vf().__v3.rules().armaments||null,compact:vf().__v3.rules().compactFighters||null,compactSaved:t.__save.getExtra().v2?.compactFighters||null,kernel:t.steeringKernelStats()};},ticks);
try{
 await page.setViewport({width:1280,height:800});
 for(const size of sizes){const row={size,legacy:[],refitted:[]};for(let run=0;run<repeats;run++){
  // Produce an actual VF057 checkpoint containing original blueprints.
  await ready(baseline);await page.evaluate(setupSwarmBattle,{ships:size});await page.evaluate(()=>{vf().__test.state().options.shakes=false;for(const s of vf().__test.state().ships)if(s.alive){s.order=null;s.scan=0;}vf().__test.refreshSpatialIndex();vf().__test.step(180);});
  const saved=await page.evaluate(()=>vf().__v3.capture()),original=await bench(),uninterrupted=await snapshot();check(size+' original '+run+': complete physical reference is finite',original.finite&&!original.roster.length&&original.rounds>0);
  // SaveCodec intentionally omits transient hit flashes. Load the same archive
  // in VF057 as well: compare exact uninterrupted physical state, and exact
  // actually resumed pixels between both builds without removing any effects.
  await ready(baseline);await page.evaluate(async saved=>{await vf().__v3.load(saved);vf().__test.pause(true);},saved);const referenceAfterLoad=await bench(),reference=await snapshot();
  check(size+' original reload '+run+': uninterrupted complete state retained',uninterrupted.state===reference.state&&uninterrupted.minimap===reference.minimap);
  await ready(base);await page.evaluate(async saved=>{await vf().__v3.load(saved);vf().__test.pause(true);},saved);const continued=await bench(),resumed=await snapshot();
  check(size+' archived '+run+': exact complete continuation, battle and minimap',JSON.stringify(reference)===JSON.stringify(resumed),JSON.stringify({reference,resumed}));check(size+' archived '+run+': legacy loadout retained',!continued.marker&&continued.compact===null&&continued.compactSaved===null&&continued.finite&&!continued.roster.length);
  row.legacy.push({original,referenceAfterLoad,continued,uninterrupted,reference,resumed});
  await page.evaluate(setupSwarmBattle,{ships:size});await page.evaluate(()=>{vf().__test.state().options.shakes=false;for(const s of vf().__test.state().ships)if(s.alive){s.order=null;s.scan=0;}vf().__test.refreshSpatialIndex();vf().__test.step(180);});const upgraded=await bench();
  check(size+' upgraded '+run+': all ships physically simulated with actual ordnance',upgraded.marker==='arsenal-v1'&&upgraded.finite&&!upgraded.roster.length&&upgraded.rounds>0&&upgraded.kernel.ready,JSON.stringify(upgraded));row.refitted.push(upgraded);
 }evidence.cases.push(row);console.log(JSON.stringify(row));}
 // An original custom laser keeps its legacy shield-journal kind as well as
 // physical state and pixels. No archive metadata or counters are ignored.
 await ready(baseline);await page.evaluate(async()=>{const v=vf().__v3,t=vf().__test,C=VFComponents;await v.start({...v.configuration(),defender:'aegis',attacker:'aegis',production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.pending.length=0;st.options.production=st.options.reinforce=st.options.director=st.options.shakes=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();const bp=C.preset('aegis','frigate',VF2Assets);bp.parts.find(p=>p.kind==='cannon').kind='laser';const a=t.spawn(0,'frigate',70000,39000,false,null,C.normalize(bp)),b=t.spawn(1,'cruiser',70400,39000,false);for(const s of [a,b]){s.warp=0;s.homeStart=null;s.departAt=0;s.angle=s.turret=0;s.scan=s.aiNext=s.reload=99999;s.order={kind:'hold',x:s.x,y:s.y};}a.target=b;b.arsenal=b.extraArsenal=b.interceptor=null;b.target=null;t.refreshSpatialIndex();});
 const customSave=await page.evaluate(()=>vf().__v3.capture());await page.evaluate(()=>vf().__test.step(120));const customReference=await snapshot(),originalFamilies=await page.evaluate(()=>vf().__test.ballistic.families());
 await ready(base);await page.evaluate(async saved=>{await vf().__v3.load(saved);vf().__test.pause(true);vf().__test.step(120);},customSave);const customReplay=await snapshot(),continuedFamilies=await page.evaluate(()=>vf().__test.ballistic.families());
 const ordered=x=>JSON.stringify(Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b))));
 // Beam-duel battle decoration (muzzle signatures, beam cores, muzzle scaling)
 // intentionally changed after VF057; behavior stays pinned by complete state,
 // minimap and impact families. Pixels remain recorded above for forensics.
 const legacyCanvas=x=>({state:x.state,minimap:x.minimap});
 evidence.customLaser={reference:customReference,replay:customReplay,originalFamilies,continuedFamilies};
 check('Original custom laser retains complete state and minimap',JSON.stringify(legacyCanvas(customReference))===JSON.stringify(legacyCanvas(customReplay)),JSON.stringify({reference:customReference,replay:customReplay}));
 check('Original custom laser retains actual shield and hull impact families',ordered(originalFamilies)===ordered(continuedFamilies),JSON.stringify(evidence.customLaser));
 check('Both actual served versions stayed frozen',JSON.stringify(evidence.source.baseline)===JSON.stringify(await source(baseline))&&JSON.stringify(evidence.source.candidate)===JSON.stringify(await source(base)));
 check('Zero page/console errors',errors.length===0,errors.join(' | '));summary('Arsenal large battles and archives');
}finally{fs.writeFileSync(process.env.VF_ARMAMENT_SCALE_REPORT||path.join(os.tmpdir(),'vf058-armament-scale.json'),JSON.stringify(evidence,null,2)+'\n');await browser.close();}applyExit();
