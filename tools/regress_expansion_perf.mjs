// VF-061 performance oracle: compare the same candidate with and without the
// disposable caches and ordered query/render reductions. Requests use immutable
// snapshots; this harness never rewrites app files. CPU/Canvas software only.
// A clean checkout derives the pre-optimization modules in memory by reversing
// exact optimization edits. VF_PERF_REFERENCE_DIR optionally supplies explicit
// pre-optimization modules. VF_PERF_CASES selects comma-separated
// blackout-1000, combat-2000, exotic-1000 (default: all three).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,
 selectRenderBackend,resolveBaseUrl,readBackendStatus,createReporter} from './harness.mjs';
import {setupSwarmBattle} from './swarm_fixture.mjs';
import {deriveReference} from './performance_reference.mjs';

const referenceDir=process.env.VF_PERF_REFERENCE_DIR;
const repeats=Number(process.env.VF_REPEAT||3),ticks=Number(process.env.VF_TICKS||120),frames=Number(process.env.VF_FRAMES||30);
if(!Number.isInteger(repeats)||repeats<1||!Number.isInteger(ticks)||ticks<1)throw Error('Use positive integer repeats and ticks');
const specs={
 'blackout-1000':{kind:'blackout',ships:1000,defender:'aegis',attacker:'aegis'},
 'combat-2000':{kind:'combat',ships:2000,defender:'aegis',attacker:'xenohive'},
 'exotic-1000':{kind:'combat',ships:1000,defender:'stormglass',attacker:'loom'},
};
const names=(process.env.VF_PERF_CASES||Object.keys(specs).join(',')).split(',');
if(names.some(name=>!Object.hasOwn(specs,name)))throw Error('Unknown performance fixture');
const base=resolveBaseUrl(),modularDir=fileURLPath('../modular/'),candidate=new Map(),reference=new Map();
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
// Strict source edits recreate only the pre-cache implementation; physics,
// balance, timing, serialization and every other candidate module stay shared.
function fileURLPath(relative){return fileURLToPath(new URL(relative,import.meta.url));}
for(const name of fs.readdirSync(path.join(modularDir,'js'))){if(!name.endsWith('.js'))continue;
 const urlPath='js/'+name,source=fs.readFileSync(path.join(modularDir,urlPath));candidate.set(urlPath,source);
 if(referenceDir){const oldFile=path.join(referenceDir,name);reference.set(urlPath,fs.existsSync(oldFile)?fs.readFileSync(oldFile):source);}
 else reference.set(urlPath,deriveReference(urlPath,source));
}
for(const name of fs.readdirSync(path.join(modularDir,'css'))){if(name.endsWith('.css')){
 const urlPath='css/'+name,source=fs.readFileSync(path.join(modularDir,urlPath));candidate.set(urlPath,source);reference.set(urlPath,source);
}}
const html=fs.readFileSync(path.join(modularDir,'index.html'));candidate.set('',html);reference.set('',html);
const changed=[...candidate.keys()].filter(key=>!candidate.get(key).equals(reference.get(key)));
if(!changed.length)throw Error('The reference must differ in at least one optimized module');
const reporter=createReporter(),{browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser);
let active=candidate;
await page.setRequestInterception(true);
page.on('request',request=>{
 const url=new URL(request.url()),baseURL=new URL(base),relative=url.pathname.startsWith(baseURL.pathname)?url.pathname.slice(baseURL.pathname.length):null;
 if(url.origin===baseURL.origin&&active.has(relative))request.respond({status:200,
  contentType:relative.endsWith('.js')?'text/javascript':relative.endsWith('.css')?'text/css':'text/html',body:active.get(relative)});
 else request.continue();
});
const evidence={capturedAt:new Date().toISOString(),label:'Uninstrumented paired software CPU/Canvas; same mechanics and no simulation omissions',
 base,browser:await browser.version(),args,viewport:{width:1280,height:800,dpr:1},repeats,ticks,frames,
 referenceMode:referenceDir?'Explicit mechanically aligned pre-optimization modules':'Strict in-memory reversal of only the optimization blocks',
 reproductionCommand:'CHROME_BIN=/usr/bin/chromium VF_EVIDENCE_DIR=tools/perf_evidence VF_EVIDENCE_NAME=vf061-expansion-performance.json node tools/regress_expansion_perf.mjs',
 warmupTicks:120,excluded:['derived _staticMark'],changedModules:changed,
 sourceHashes:Object.fromEntries([...candidate.keys()].filter(k=>k.endsWith('.js')).map(k=>[k,{reference:hash(reference.get(k)),candidate:hash(candidate.get(k))}])),fixtures:{},profiles:[],errors};

async function prepare(spec){
 await page.evaluate(async spec=>{const v=vf().__v3,t=vf().__test;
  await v.start({...v.configuration(),defender:spec.defender,attacker:spec.attacker,seed:79321,
   production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,
   rules:{...v.defaultRules(),catastrophe:'catastrophe-v1',exotics:'exotic-v1'}});t.pause(true);
  Object.assign(t.state().options,{director:false,shakes:false,speed:1});
 },spec);
 if(spec.kind==='combat')return page.evaluate(setupSwarmBattle,{ships:spec.ships});
 return page.evaluate(({ships})=>{const g=vf(),t=g.__test,st=t.state();t.pause(true);
  for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.chips.length=st.pending.length=0;
  t.__save.syncRoster(st.ships);t.refreshSpatialIndex();let damaged=0,scrammed=0;
  for(let i=0;i<ships;i++){const s=t.spawn(i%2,'fighter',65000+(i%50)*260,39000+Math.floor(i/50)*260,false);
   if(!s)throw Error('Failed to spawn real blackout fixture ship '+i);
   s.systemId=1;s.warp=0;s.homeStart=null;s.departAt=0;
   if(i%2===0){const m=s.model,part=m.blueprint.parts.findIndex(p=>p.kind==='frame'||p.kind==='armor');
    let cell=-1;for(let j=0;j<m.plane;j++)if(m.partAt[j]===part&&m.top[j]>=0){cell=j;break;}
    if(cell>=0){const q=t.hullWorld(s,cell%m.nx+.5,Math.floor(cell/m.nx)+.5);
     t.damageHull(s,q.x,q.y,.01,1,0,'internal',1-s.team,{bypassShield:true,defer:true});damaged++;
    }
   }
   t.flushDamage();if(g.__catastrophe.scram(s))scrammed++;
   s.aiNext=9999;s.scan=9999;s.reload=9999;s.launch=9999;s.target=null;s.order={kind:'hold',x:s.x,y:s.y};
  }
  t.refreshSpatialIndex();Object.assign(st.camera,{x:72000,tx:72000,y:42000,ty:42000,z:6,tz:6});
  return{ships,scrammed,damaged,damagedVolumes:st.ships.filter(s=>s.alive&&s.vox).length};
 },spec);
}
async function fingerprint(){return page.evaluate(async()=>{
 const t=vf().__test,value=VFSaveCodec.capture(t.state(),{rng:t.rngState(),extras:t.__save.getExtra(),wing:vf().__wingSupport.stats});
 const normalize=v=>Array.isArray(v)?v.map(normalize):v&&typeof v==='object'?
  Object.fromEntries(Object.keys(v).sort().filter(k=>k!=='_staticMark').map(k=>[k,normalize(v[k])])):v;
 const text=JSON.stringify(normalize(value)),digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 return{sha256:[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join(''),bytes:text.length,rng:t.rngState(),
  rules:value.globals.extras.player.rules,catastrophe:value.globals.extras.catastropheState,
  exoticRows:Object.fromEntries(['anchors','links','claims','mounts'].map(k=>[k,value.globals.extras.exoticState[k].length]))};
});}
try{
 await page.setViewport({width:1280,height:800});
 for(const name of names){const spec=specs[name],fixture={spec,reference:[],candidate:[]};evidence.fixtures[name]=fixture;
  let expected=null;
  for(let run=0;run<repeats;run++)for(const variant of run%2?['candidate','reference']:['reference','candidate']){
   active=variant==='candidate'?candidate:reference;await gotoApp(page,base);await waitAppReady(page);
   await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));
   await prepare(spec);await page.evaluate(()=>vf().__test.bench(30,2));const setup=await prepare(spec);
   const measurement=await page.evaluate(({ticks,frames})=>vf().__test.bench(ticks,frames),{ticks,frames});
   const state=await fingerprint(),invariants=await page.evaluate(()=>vf().__test.invariants()),roster=await page.evaluate(()=>vf().__test.rosterAudit());
   expected??=state.sha256;reporter.check(`${name} ${variant} ${run+1}: entire material, component, controller, ordnance and RNG state matches`,state.sha256===expected,state.sha256);
   reporter.check(`${name} ${variant} ${run+1}: finite physics and exact roster`,invariants.finite&&roster.mismatches.length===0,JSON.stringify({finite:invariants.finite,mismatches:roster.mismatches}));
   if(spec.kind==='blackout')reporter.check(`${name} ${variant} ${run+1}: all real reactors scrammed and material damage exercised`,setup.scrammed===spec.ships&&setup.damagedVolumes>0,JSON.stringify(setup));
   else reporter.check(`${name} ${variant} ${run+1}: real combat retains live ordnance`,measurement.rounds>0,JSON.stringify(measurement));
   fixture[variant].push({setup,measurement,state,invariants,backends:await readBackendStatus(page)});
   console.log(JSON.stringify({fixture:name,variant,run:run+1,simMsPerTick:measurement.simMsPerTick,renderMsPerFrame:measurement.renderMsPerFrame,sha256:state.sha256}));
  }
  const median=rows=>{const a=rows.map(r=>r.measurement.simMsPerTick).sort((a,b)=>a-b);return a[Math.floor(a.length/2)];};
  fixture.summary={referenceSimMs:median(fixture.reference),candidateSimMs:median(fixture.candidate)};
  fixture.summary.changePercent=(fixture.summary.candidateSimMs/fixture.summary.referenceSimMs-1)*100;
  console.log(JSON.stringify({fixture:name,summary:fixture.summary}));
 }
 // Sampling is a separate diagnosis after the uninstrumented paired samples.
 // These instrumented timings never enter performance percentage claims.
 if(process.env.VF_PERF_PROFILE!=='0')for(const name of names.filter(n=>n!=='combat-2000')){
  active=reference;await gotoApp(page,base);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
  await prepare(specs[name]);await page.evaluate(()=>vf().__test.step(120));
  const session=await page.createCDPSession();await session.send('Profiler.enable');await session.send('Profiler.setSamplingInterval',{interval:1000});await session.send('Profiler.start');
  await page.evaluate(ticks=>vf().__test.step(ticks),ticks);const {profile}=await session.send('Profiler.stop');await session.detach();
  const parents=new Map();for(const node of profile.nodes)for(const child of node.children||[])parents.set(child,node.id);
  const self=new Map(),inclusive=new Map();for(let i=0;i<(profile.samples||[]).length;i++){
   let id=profile.samples[i],ms=profile.timeDeltas[i]/1000;self.set(id,(self.get(id)||0)+ms);
   while(id){inclusive.set(id,(inclusive.get(id)||0)+ms);id=parents.get(id);}
  }
  const rows=profile.nodes.map(n=>({name:n.callFrame.functionName||'(anonymous)',url:n.callFrame.url,line:n.callFrame.lineNumber+1,
   selfMs:self.get(n.id)||0,inclusiveMs:inclusive.get(n.id)||0}));
  const top=rows.sort((a,b)=>b.selfMs-a.selfMs).slice(0,25),hotspots=rows.filter(r=>/refreshComponentShip|finishExpansionTick|^(health|outputs|refresh|insert)$/.test(r.name)&&r.inclusiveMs>0);
  evidence.profiles.push({fixture:name,label:'Sampled reference diagnosis, excluded from throughput statistics',top,hotspots});
  console.log(JSON.stringify({profileFixture:name,hotspots}));
 }
 reporter.check('No browser console or page errors',errors.length===0,errors.join(' | '));
 evidence.result={fails:reporter.fails,skips:reporter.skips};
 const directory=process.env.VF_EVIDENCE_DIR||'_scratch/vf061/perf',filename=process.env.VF_EVIDENCE_NAME||'expansion-performance.json';
 if(!/^[\w-]+\.json$/.test(filename))throw Error('Use a simple evidence filename');
 fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(path.join(directory,filename),JSON.stringify(evidence,null,2)+'\n');
 reporter.summary('Expansion performance / complete-state fidelity');
}finally{await browser.close();}
reporter.applyExit();
