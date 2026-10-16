// Paired source builds: identical content, complete compact state and pixels.
// Timings use CPU/Canvas on the same browser; they do not qualify hardware FPS.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter,readBackendStatus} from './harness.mjs';
import {setupSwarmBattle} from './swarm_fixture.mjs';
import {setupSustainedBattle} from './sustained_fixture.mjs';
const baseline=process.env.VF_BASELINE_URL;
if(!baseline)throw Error('VF_BASELINE_URL is required');
const sizes=(process.env.VF_BATTLE_SIZES||'1000,2000,5000').split(',').map(Number);
const repeats=Number(process.env.VF_REPEAT||3),ticks=Number(process.env.VF_TICKS||180),warm=Number(process.env.VF_WARM||180),frames=Number(process.env.VF_FRAMES||60);
const kind=process.env.VF_KIND||'swarm',autonomous=process.env.VF_AUTONOMOUS==='1',profile=process.env.VF_PROFILE==='1';
const edition=process.env.VF_EDITION||'v3',wasmOff=process.env.VF_WASM_OFF==='1',doctrineOff=process.env.VF_DOCTRINE_OFF==='1';
const effectsOff=process.env.VF_EFFECTS_OFF==='1';
const armamentsOff=process.env.VF_ARMAMENTS_OFF==='1';
const expansionOff=process.env.VF_EXPANSION_OFF==='1';
const teamworkOff=process.env.VF_TEAMWORK_OFF==='1'||doctrineOff,damageOff=process.env.VF_DAMAGE_OFF==='1';
const components=process.env.VF_COMPONENTS==='1',baselineWasmOff=process.env.VF_BASELINE_WASM_OFF==='1',thrustersOff=process.env.VF_THRUSTERS_OFF==='1',compactOff=process.env.VF_COMPACT_OFF==='1';
const filename=process.env.VF_EVIDENCE_NAME;
if(!filename||!/^[\w-]+\.json$/.test(filename))throw Error('A new VF_EVIDENCE_NAME is required');
if(!sizes.every(n=>Number.isInteger(n)&&n>=62&&n%2===0)||![repeats,ticks,frames].every(n=>Number.isInteger(n)&&n>0)||!Number.isInteger(warm)||warm<0)throw Error('Invalid benchmark dimensions');
if(!['swarm','mixed','militia','capital','machine'].includes(kind))throw Error('Invalid battle kind');
if(!['v1','v2','v3'].includes(edition))throw Error('Invalid game edition');
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),{check,summary,applyExit}=reporter;
if(wasmOff)await page.evaluateOnNewDocument(()=>{window.WebAssembly=undefined;});
if(baselineWasmOff)await page.evaluateOnNewDocument(url=>{if(location.href===url)window.WebAssembly=undefined;},new URL(baseline).href);
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
async function servedSource(url){const response=await fetch(url);if(!response.ok)throw Error('Cannot hash served entrypoint');const entry=await response.text(),names=[...new Set([...entry.matchAll(/<script\b[^>]*\bsrc=["']js\/([^"']+\.js)["']/g)].map(m=>m[1]))].sort(),modules={};for(const name of names){const module=await fetch(new URL('js/'+name,url));if(!module.ok)throw Error('Cannot hash served module '+name);modules[name]=hash(await module.text());}return{entrySHA256:hash(entry),modules};}
const evidence={capturedAt:new Date().toISOString(),label:'software CPU/Canvas; hardware FPS unqualified',baselineCommit:process.env.VF_BASELINE_COMMIT||'unspecified',candidateParent:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),browser:await browser.version(),args,viewport:{width:1280,height:800,dpr:1},seed:79321,kind,edition,wasmOff,baselineWasmOff,thrustersOff,compactOff,components,autonomous,doctrineOff,teamworkOff,damageOff,effectsOff,armamentsOff,expansionOff,repeats,measuredTicks:ticks,warmupTicks:warm,renderFrames:frames,stageProfiling:profile,excluded:['derived _staticMark'],battles:[],errors};
let completed=false,fatalError=null;
async function prepare(url,ships,initial=null){
 await gotoApp(page,url);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 await page.evaluate(async({edition,components,doctrineOff,teamworkOff,damageOff})=>{const t=vf().__test,v=vf().__v2;t.pause(true);await v.start({...v.configuration(),edition,defender:'aegis',attacker:'xenohive',seed:79321,production:false,reinforceDefender:false,reinforceAttacker:false,...((components||doctrineOff||teamworkOff||damageOff)?{rules:{...v.defaultRules(),...(components?{components:true}:{}),...(doctrineOff?{doctrine:'classic'}:{}),...(teamworkOff?{teamwork:'classic'}:{}),...(damageOff?{damage:'classic'}:{})}}:{})});t.pause(true);},{edition,components,doctrineOff,teamworkOff,damageOff});
 const placed=await fixture(ships);
 await page.evaluate(()=>vf().__test.bench(60,2)); // JIT warmup, then a fresh battle.
 await fixture(ships);
 if(initial)await page.evaluate(d=>vf().__v2.load(d),initial);
 else{
  await page.evaluate(warm=>vf().__test.step(warm),warm);
  return{placed,initial:await page.evaluate(()=>vf().__v2.capture())};
 }
 const restored=await page.evaluate(()=>vf().__v2.capture());
 const normalize=value=>Array.isArray(value)?value.map(normalize):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().filter(k=>k!=='_staticMark').map(k=>[k,normalize(value[k])])):value;
 check(`${ships}: actual archived initial checkpoint restores completely`,hash(JSON.stringify(normalize(restored)))===hash(JSON.stringify(normalize(initial))));
 check(`${ships}: archived fixture retains every surviving actor`,await page.evaluate(n=>vf().__test.state().ships.filter(s=>s.alive).length===n,initial.ships.filter(s=>s.alive).length));
 await page.evaluate(profile=>vf().__test.perf(profile),profile);
 return placed;
}
async function fixture(ships){
 const placed=await page.evaluate(kind==='swarm'?setupSwarmBattle:setupSustainedBattle,kind==='swarm'?{ships,expansionOff,compactOff,...(armamentsOff?{armaments:false}:{})}:{kind,ships,expansionOff,compactOff,...(armamentsOff?{armaments:false}:{})});
 await page.evaluate(flags=>{if(flags.thrustersOff)vf().__test.setThrusterPhysics?.(false);if(flags.doctrineOff)vf().__test.setDoctrineCommitment?.(false);if(flags.teamworkOff)vf().__test.setTeamworkCommitment?.(false);if(flags.damageOff)vf().__test.setDamagePresentation?.(false);if(flags.effectsOff)vf().__test.setEffectsPresentation?.(false);},{thrustersOff,doctrineOff,teamworkOff,damageOff,effectsOff});
 await page.evaluate(autonomous=>{const t=vf().__test;t.state().options.shakes=false;if(autonomous)for(const s of t.state().ships)if(s.alive){s.order=null;s.scan=0;}t.refreshSpatialIndex();},autonomous);
 if(placed.ships!==ships)throw Error('Fixture truncated ships');
 placed.expansion=await page.evaluate(()=>{
  const root=vf(),t=root.__test,rules=root.__v2.configuration().rules,extras=t.__save.getExtra(),actors=t.state().ships.filter(s=>s.alive),componentActors=actors.filter(s=>s.componentState),tagged=actors.filter(s=>s.catastrophe);
  return{modernRuntime:!!root.__catastrophe&&!!root.__exotic,compactRuntime:typeof t.compactFighters==='function',edition:extras.v2?.edition??null,rules:{catastrophe:rules.catastrophe??null,exotics:rules.exotics??null,compactFighters:rules.compactFighters??null},markers:{catastrophe:extras.catastrophe??null,exotics:extras.exotics??null,compactFighters:extras.v2?.compactFighters??null},actors:actors.length,componentActors:componentActors.length,taggedActors:tagged.length,versions:[...new Set(tagged.map(s=>s.catastrophe.version))]};
 });
 const proof=placed.expansion,newMode=proof.modernRuntime&&!expansionOff;
 check(`${ships}: fixture expansion rules and actor metadata match requested mode`,newMode?
  proof.rules.catastrophe==='catastrophe-v1'&&proof.rules.exotics==='exotic-v1'&&proof.markers.catastrophe==='catastrophe-v1'&&proof.markers.exotics==='exotic-v1'&&proof.componentActors>0&&proof.taggedActors===proof.componentActors&&proof.versions.length===1&&proof.versions[0]==='catastrophe-v1':
  proof.rules.catastrophe===null&&proof.rules.exotics===null&&proof.markers.catastrophe===null&&proof.markers.exotics===null&&proof.taggedActors===0,JSON.stringify(proof));
 const compactMode=proof.compactRuntime&&proof.edition==='v3'&&!compactOff,compactMarker=compactMode?'compact-fighters-v1':null;
 check(`${ships}: fixture fighter rules match the requested historical or current mode`,proof.rules.compactFighters===compactMarker&&proof.markers.compactFighters===compactMarker,JSON.stringify({compactOff,...proof}));
 return placed;
}
async function capture(){return page.evaluate(async()=>{
 const norm=v=>Array.isArray(v)?v.map(norm):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>k!=='_staticMark').map(k=>[k,norm(v[k])])):v;
 const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n=>n.toString(16).padStart(2,'0')).join('');
 const text=JSON.stringify(norm(await vf().__v2.capture()));
 // The hidden WebGPU overlay precedes #space in the DOM. Read the selected
 // Canvas battle surface explicitly; a blank spare canvas is not a pixel gate.
 const gameCanvas=document.getElementById('space'),minimap=document.getElementById('map');
 const pixels=gameCanvas.getContext('2d').getImageData(0,0,gameCanvas.width,gameCanvas.height).data;
 const miniPixels=minimap.getContext('2d').getImageData(0,0,minimap.width,minimap.height).data;
 let opaque=0;const colors=new Set();for(let i=0;i<pixels.length;i+=4){if(pixels[i+3])opaque++;if(colors.size<32)colors.add((pixels[i]<<24)|(pixels[i+1]<<16)|(pixels[i+2]<<8)|pixels[i+3]);}
 return{state:await digest(new TextEncoder().encode(text)),bytes:text.length,pixels:await digest(pixels),minimap:await digest(miniPixels),surface:{width:gameCanvas.width,height:gameCanvas.height,opaque,colors:colors.size}};
});}
try{
 await page.setViewport({width:1280,height:800});
 for(const size of sizes){
  // A fresh current allocator has an intentionally newer save format. Use a
  // real checkpoint authored by the pinned source for both complete-state
  // comparisons, rather than deleting new fields from the state oracle.
  const authored=await prepare(baseline,size);
  const initial=authored.initial;
  const initialFile=path.join(path.resolve(process.env.VF_EVIDENCE_DIR),filename.replace(/\.json$/,`-${size}-initial.json`));
  fs.writeFileSync(initialFile,JSON.stringify(initial)+'\n');
  const battle={ships:size,variants:{baseline:{url:baseline,samples:[]},candidate:{url:resolveBaseUrl(),samples:[]}}};let reference;
  for(let run=0;run<repeats;run++)for(const name of run%2?['candidate','baseline']:['baseline','candidate']){
   const variant=battle.variants[name];variant.source??=await servedSource(variant.url);variant.setup=await prepare(variant.url,size,initial);
   const bench=await page.evaluate(({ticks,frames})=>{const t=vf().__test,start=performance.now();t.step(ticks);const simMs=performance.now()-start;t.render();const drawStart=performance.now();for(let i=0;i<frames;i++)t.render();return{simMsPerTick:simMs/ticks,renderMsPerFrame:(performance.now()-drawStart)/frames,status:vf().__v2.status(),stages:t.perf(),steering:t.steeringCacheStats(),steeringKernel:t.steeringKernelStats?.()||null,contactKernel:vf().__spatial.contactKernel?.stats()||null,pool:t.poolStats(),heap:performance.memory?.usedJSHeapSize};},{ticks,frames});
   const state=await capture();reference??=state;
   check(`${size} ${name} ${run+1}: complete state matches baseline`,state.state===reference.state,state.state);
   check(`${size} ${name} ${run+1}: painted battle surface`,state.surface.opaque>10000&&state.surface.colors>8,JSON.stringify(state.surface));
   const iv=await page.evaluate(()=>vf().__test.invariants()),roster=await page.evaluate(()=>vf().__test.rosterAudit());
   check(`${size} ${name} ${run+1}: finite combat and complete roster`,iv.finite&&bench.status.engaged>0&&bench.status.rounds>0&&roster.mismatches.length===0,JSON.stringify({ships:bench.status.ships,engaged:bench.status.engaged,rounds:bench.status.rounds,wrecks:bench.status.wrecks}));
   variant.samples.push({...bench,fingerprint:state});variant.backends=await readBackendStatus(page);
   variant.mainSHA256=hash(await(await fetch(new URL('js/03-main.js',variant.url))).text());
   variant.codecSHA256=hash(await(await fetch(new URL('js/05-save-codec.js',variant.url))).text());
   variant.componentSHA256=hash(await(await fetch(new URL('js/10-component-core.js',variant.url))).text());
   variant.kernelSHA256=hash(await(await fetch(new URL('js/09-performance-core.js',variant.url))).text());
   variant.finalSource=await servedSource(variant.url);check(`${size} ${name} ${run+1}: served source stayed frozen`,JSON.stringify(variant.source)===JSON.stringify(variant.finalSource));
  }
  // Compare pixels within each A/B pair. Canvas raster warmup can change the
  // baseline itself between repeat 1 and later repeats; complete simulation
  // state still matches the first independent baseline across every repeat.
  for(let run=0;run<repeats;run++){const a=battle.variants.baseline.samples[run].fingerprint,b=battle.variants.candidate.samples[run].fingerprint;check(`${size} pair ${run+1}: exact battle and minimap pixels`,a.pixels===b.pixels&&a.minimap===b.minimap,JSON.stringify({baseline:a.pixels,candidate:b.pixels}));}
  for(const variant of Object.values(battle.variants))variant.median=Object.fromEntries(['simMsPerTick','renderMsPerFrame'].map(k=>[k,median(variant.samples.map(s=>s[k]))]));
  battle.gainPercent=Object.fromEntries(['simMsPerTick','renderMsPerFrame'].map(k=>[k,100*(1-battle.variants.candidate.median[k]/battle.variants.baseline.median[k])]));
  evidence.battles.push(battle);console.log(JSON.stringify({size,baseline:battle.variants.baseline.median,candidate:battle.variants.candidate.median,gainPercent:battle.gainPercent}));
 }
 check('Zero page and console errors',errors.length===0,errors.join(' | '));summary('paired '+edition+' large battles');completed=true;
}catch(error){fatalError=String(error);throw error;
}finally{
 evidence.result={fails:reporter.fails,skips:reporter.skips,completed,fatalError};const directory=path.resolve(process.env.VF_EVIDENCE_DIR||fileURLToPath(new URL('./perf_evidence/',import.meta.url)));fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(path.join(directory,filename),JSON.stringify(evidence,null,2)+'\n');await browser.close();
}
applyExit();
