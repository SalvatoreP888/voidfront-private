// VF-037: exact-size real battles, paired CPU fidelity and rolling telemetry.
// Software timings only. No pass/fail FPS threshold or silent fixture caps.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,readBackendStatus,createReporter,resolveBaseUrl} from './harness.mjs';
import {setupSwarmBattle} from './swarm_fixture.mjs';
const baseline=process.env.VF_BASELINE_URL;
if(!baseline)throw new Error('VF_BASELINE_URL is required');
const sizes=(process.env.VF_BATTLE_SIZES||'500,1000,2000').split(',').map(Number);
const repeats=Number(process.env.VF_REPEAT||3),profile=process.env.VF_PROFILE!=='0';
const tacticsOff=process.env.VF_TACTICS_OFF==='1',sandboxOff=process.env.VF_SANDBOX_OFF==='1';
const autonomous=process.env.VF_AUTONOMOUS==='1';
const evidenceName=process.env.VF_EVIDENCE_NAME||'vf037-battle-scale.json';
if(!/^[a-zA-Z0-9_-]+\.json$/.test(evidenceName))throw new Error('Invalid evidence filename');
if(!sizes.every(n=>Number.isInteger(n)&&n>=62&&n%2===0)||!Number.isInteger(repeats)||repeats<1)throw new Error('Invalid size / repeat count');
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),{check,summary,applyExit}=createReporter();
const codec=fs.readFileSync(new URL('../modular/js/05-save-codec.js',import.meta.url),'utf8');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
const evidence={capturedAt:new Date().toISOString(),baselineCommit:process.env.VF_BASELINE_COMMIT||'unspecified',candidateCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirtyWorktree:!!execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),browser:await browser.version(),args,software:true,viewport:{width:1280,height:800,dpr:1},fixture:'exact-size swarm battle',autonomous,tacticsOff,sandboxOff,metadataExclusion:sandboxOff?'New sandbox preferences, chronicle accounting, and null arrivalSite metadata only; all authoritative gameplay retained':tacticsOff?'globals.extras.factionTactics=false only (new persisted choice); all gameplay fields retained':null,seed:79321,warmupSteps:120,simSteps:180,renderFrames:60,repeats,stageProfiling:profile,battles:[],errors};
async function setup(size){
 const placed=await page.evaluate(setupSwarmBattle,{ships:size});
 if(autonomous)await page.evaluate(()=>{for(const s of vf().__test.state().ships)s.order=null;});
 return placed;
}
async function prepare(url,size){
 await gotoApp(page,url);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 await page.evaluate(()=>{vf().__test.pause(true);vf().__test.setPilotMode('tactical');});await page.evaluate(codec);
 if(tacticsOff)await page.evaluate(()=>{const t=vf().__test;t.setFactionTactics?.(false);if(t.experience.factionTactics===true)throw Error('Failed to disable faction tactics');});
 if(sandboxOff)await page.evaluate(()=>{const t=vf().__test;for(const key of ['agileFighters','squadrons','concordWarp','combatGuides','factionCues'])t.setSandboxOption?.(key,false);});
 const placed=await setup(size);
 check(`${size}: placed every requested ship`,placed.ships===size&&await page.evaluate(()=>vf().__test.state().ships.filter(s=>s.alive).length)===size,JSON.stringify(placed));
 return placed;
}
// Hash canonical SaveCodec state in the browser to avoid shipping huge hull
// documents across CDP. Only the codec's transient static query stamp is omitted.
async function capture(roundtrip){return page.evaluate(async ({roundtrip,tacticsOff,sandboxOff})=>{
 const t=vf().__test,st=t.state();
 const doc=VFSaveCodec.capture(st,{rng:t.rngState(),extras:t.__save.getExtra(),wing:vf().__wingSupport.stats});
 if(tacticsOff){if(t.experience.factionTactics===true)throw Error('Tactics unexpectedly enabled');if(doc.globals.extras?.factionTactics===false)delete doc.globals.extras.factionTactics;}
 if(sandboxOff){delete doc.globals.extras.sandbox;delete doc.globals.extras.chronicle;delete doc.globals.options.reinforceDefender;delete doc.globals.options.reinforceAttacker;for(const s of doc.ships){delete s.chronicleSource;if(s.transit?.arrivalSite===null)delete s.transit.arrivalSite;}}
 const normalize=v=>Array.isArray(v)?v.map(normalize):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>k!=='_staticMark').map(k=>[k,normalize(v[k])])):v;
 const text=JSON.stringify(normalize(doc));
 const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))).map(n=>n.toString(16).padStart(2,'0')).join('');
 let save=null;if(roundtrip){const bytes=VFSaveCodec.encode(doc);save={stable:bytes===VFSaveCodec.encode(VFSaveCodec.decode(bytes)),bytes:bytes.length};}
 return{fingerprint,save};
},{roundtrip,tacticsOff,sandboxOff});}
try{
 await page.setViewport({width:1280,height:800});
 for(const size of sizes){
  const battle={ships:size,variants:{baseline:{url:baseline,samples:[]},candidate:{url:resolveBaseUrl(),samples:[]}}};let reference=null;
  for(let run=0;run<repeats;run++)for(const key of run%2?['candidate','baseline']:['baseline','candidate']){
   const v=battle.variants[key];v.setup=await prepare(v.url,size);
   await page.evaluate(()=>vf().__test.bench(30,2));await setup(size);
   await page.evaluate(profile=>vf().__test.perf(profile),profile);
   const bench=await page.evaluate(()=>vf().__test.bench(180,60));
   const state=await capture(run===0);reference??=state.fingerprint;
   check(`${size} ${key} ${run+1}: full state matches baseline`,state.fingerprint===reference,state.fingerprint);
   if(state.save)check(`${size} ${key}: save codec byte-stable`,state.save.stable,`${state.save.bytes} bytes`);
   const iv=await page.evaluate(()=>vf().__test.invariants()),roster=await page.evaluate(()=>vf().__test.rosterAudit());
   check(`${size} ${key} ${run+1}: finite live combat and clean roster`,iv.finite&&bench.rounds>100&&roster.mismatches.length===0,JSON.stringify(bench));
   const stages=await page.evaluate(()=>vf().__test.perf());v.samples.push({...bench,stages,fingerprint:state.fingerprint,save:state.save});
   v.backends=await readBackendStatus(page);v.mainSHA256=hash(await(await fetch(new URL('js/03-main.js',v.url))).text());
  }
  for(const v of Object.values(battle.variants))v.median=Object.fromEntries(['simMsPerTick','renderMsPerFrame','hudMsPerCall'].map(k=>[k,median(v.samples.map(s=>s[k]))]));
  // Genuine rAF playback is separate from the synchronous tick benchmark.
  // Its wall-clock outcome is diagnostic, never a deterministic parity oracle.
  await prepare(resolveBaseUrl(),size);
  battle.playback=await page.evaluate(async()=>{
   const t=vf().__test;t.state().options.speed=1;t.setPerformanceOverlay(true);
   const start=performance.now(),simStart=t.state().sim;t.pause(false);
   await new Promise(resolve=>setTimeout(resolve,5000));t.pause(true);
   return{wallMs:performance.now()-start,advancedSeconds:t.state().sim-simStart,telemetry:t.performanceSnapshot(),text:document.getElementById('performancePanel').innerText,ships:t.state().ships.filter(s=>s.alive).length};
  });
  check(`${size}: real playback captured frame intervals and sim work`,battle.playback.telemetry.stages.frameInterval?.n>10&&battle.playback.telemetry.stages.step?.n>0&&battle.playback.advancedSeconds>0,JSON.stringify({wallMs:battle.playback.wallMs,advancedSeconds:battle.playback.advancedSeconds}));
  // Large-battle load smoke uses the supported reset/apply path, then ticks.
  battle.load=await page.evaluate(()=>{
   const t=vf().__test,st=t.state();let max=0;for(const a of [st.ships,st.groups,st.wrecks])for(const x of a)max=Math.max(max,x.id||0);
   const doc=VFSaveCodec.capture(st,{rng:t.rngState(),idNext:max+1,extras:t.__save.getExtra(),wing:vf().__wingSupport.stats});
   const counts={ships:doc.ships.length,rounds:doc.rounds.length,wrecks:doc.wrecks.length};
   document.getElementById('reset').click();t.pause(true);
   const rep=VFSaveCodec.apply(VFSaveCodec.decode(VFSaveCodec.encode(doc)),t.state(),{def:(team,type)=>vf().__triad.definition(team,type),updateMass:s=>t.updateMassProperties(s),refreshSpatial:()=>t.refreshSpatialIndex(),access:t.__save,stores:{wing:vf().__wingSupport.stats}});
   t.step(60);return{counts,rep,finite:t.invariants().finite,roster:t.rosterAudit().mismatches};
  });
  check(`${size}: restored battle counts and 60 post-load ticks`,battle.load.finite&&battle.load.roster.length===0&&['ships','rounds','wrecks'].every(k=>battle.load.counts[k]===battle.load.rep[k]),JSON.stringify(battle.load));
  evidence.battles.push(battle);
  console.log(JSON.stringify({size,baseline:battle.variants.baseline.median,candidate:battle.variants.candidate.median}));
 }
 check('No console/page errors',errors.length===0,errors.join(' | '));summary('large battle scale / telemetry');
}finally{
 fs.mkdirSync(new URL('./perf_evidence/',import.meta.url),{recursive:true});
 fs.writeFileSync(new URL('./perf_evidence/'+evidenceName,import.meta.url),JSON.stringify(evidence,null,2)+'\n');await browser.close();
}
applyExit();
