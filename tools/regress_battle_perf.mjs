// Paired real combat benchmark and full SaveCodec parity against a served
// baseline. One browser, sequential variants, identical seed/settings/viewport.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {evidencePath,launchBrowser,openIsolatedSample,gotoApp,waitAppReady,selectComputeBackend,readBackendStatus,createReporter,resolveBaseUrl} from './harness.mjs';
import {setupSwarmBattle} from './swarm_fixture.mjs';
const baseline=process.env.VF_BASELINE_URL;
if(!baseline)throw new Error('VF_BASELINE_URL must point to the unmodified baseline app');
const repeats=Number(process.env.VF_REPEAT||5), candidate=resolveBaseUrl();
const kernelFlags=process.env.VF_V2_KERNELS?(process.env.VF_V2_KERNELS==='1'?{queryCache:true,topology:true,lazyMaterial:true}:JSON.parse(process.env.VF_V2_KERNELS)):null;
const evidenceName=process.env.VF_EVIDENCE_NAME||'vf036-swarm-paired.json';
if(!/^[\w-]+\.json$/.test(evidenceName))throw Error('Invalid evidence filename');
const {browser,args}=await launchBrowser(),errors=[],{check,summary,applyExit}=createReporter();
const codec=fs.readFileSync(new URL('../modular/js/05-save-codec.js',import.meta.url),'utf8');
const variants={baseline:{url:baseline,samples:[]},candidate:{url:candidate,samples:[]}};
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const normalize=value=>{
  if(Array.isArray(value))return value.map(normalize);
  if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().filter(k=>k!=='_staticMark').map(k=>[k,normalize(value[k])]));
  return value;
};
const diff=(a,b,path='')=>{
  if(JSON.stringify(a)===JSON.stringify(b))return null;
  if(a&&b&&typeof a==='object'&&typeof b==='object')for(const key of new Set([...Object.keys(a),...Object.keys(b)])){const d=diff(a[key],b[key],path+'.'+key);if(d)return d;}
  return {path,baseline:a,candidate:b};
};
let reference,referenceFingerprint;
try {
  for(let run=0;run<repeats;run++)for(const key of run%2?['candidate','baseline']:['baseline','candidate']){
    // One isolated renderer per sample: identical seed, settings and viewport, and no
    // carry-over of the previous battle's GPU or network handles. Reusing one page for
    // every sample made Chrome run out of renderer resources part-way through the
    // sweep, which surfaced as a readiness timeout rather than a measurement.
    const v=variants[key];const {context,page}=await openIsolatedSample(browser,errors);
    try{
      await gotoApp(page,v.url);await waitAppReady(page);await selectComputeBackend(page,'cpu');
      await page.evaluate(()=>{const t=vf().__test;t.pause(true);t.setPilotMode('tactical');});
      // The kernel-experiment flags are part of the comparison settings, so both
      // variants must carry them: they select which engines answer, and each
      // variant has its own answer implementation (baseline JavaScript, candidate
      // Rust WebAssembly). Recorded state includes these flags, so applying them
      // to the candidate only would report the saved flag itself as a divergence.
      if(kernelFlags)await page.evaluate(flags=>vf().__v2.kernels({queryCache:false,topology:false,lazyMaterial:false,...flags}),kernelFlags);
      await page.evaluate(codec);
      v.setup=await page.evaluate(setupSwarmBattle);
      // Same independent warm-up, followed by a fresh fixture in every sample.
      await page.evaluate(()=>vf().__test.bench(60,2));await page.evaluate(setupSwarmBattle);
      await page.evaluate(()=>vf().__test.perf(true));
      const bench=await page.evaluate(()=>vf().__test.bench(300,120));
      v.samples.push(bench);v.stages=await page.evaluate(()=>vf().__test.perf());
      // The captured state crosses the CDP boundary as one JSON string, not as
      // an object graph: puppeteer's recursive deserializer turned a ~4.5 MB
      // live-battle state into a graph big enough to intermittently fast-fail
      // the host Node process (exit 0xC0000409) after a sample or two. The save
      // codec already defines a JSON representation, so the string is exactly
      // the artifact the fingerprint is taken over; `normalize` then parses it
      // back for the structural diff. Key-normalized hashing is unchanged.
      const stateText=await page.evaluate(()=>{const t=vf().__test;return JSON.stringify(VFSaveCodec.capture(t.state(),{rng:t.rngState(),extras:t.__save.getExtra(),wing:vf().__wingSupport.stats}));});
      const state=normalize(JSON.parse(stateText));
      const fingerprint=hash(JSON.stringify(state));v.fingerprint=fingerprint;
      if(!reference){reference=state;referenceFingerprint=fingerprint;}
      // Compare the pinned fingerprint first: identical normalized save text
      // means an identical battle, so walking two multi-megabyte graphs just to
      // confirm it buys nothing and (as the sixth pairing found) re-serializing
      // both inside the recursive differ is enough to intermittently fast-fail
      // the host process. A differing fingerprint still gets the structural
      // diff, because that is where its diagnostic value is.
      const mismatch=fingerprint===referenceFingerprint?null:diff(reference,state);
      check(`${key} sample ${run+1} preserves the complete baseline battle state`,!mismatch,mismatch?JSON.stringify(mismatch).slice(0,500):fingerprint);
      const iv=await page.evaluate(()=>vf().__test.invariants());
      check(`${key} sample ${run+1} has live ordnance and finite physics`,bench.rounds>100&&iv.finite,JSON.stringify(bench));
      v.backends=await readBackendStatus(page);
      v.mainSHA256=hash(await(await fetch(new URL('js/03-main.js',v.url))).text());
      if(key==='candidate'&&kernelFlags)v.kernelExperiment=await page.evaluate(()=>({flags:vf().__v2.status().engine,counters:{...VF2Core.metrics}}));
    }finally{await context.close();}
  }
  check('No console or page errors',errors.length===0,errors.join(' | '));
  const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
  for(const v of Object.values(variants))v.median=Object.fromEntries(['simMsPerTick','renderMsPerFrame','hudMsPerCall'].map(k=>[k,median(v.samples.map(s=>s[k]))]));
  const result={capturedAt:new Date().toISOString(),candidateCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirtyWorktree:!!execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),browser:await browser.version(),args,software:true,viewport:{width:1280,height:800,dpr:1},fixture:'swarm-battle',seed:79321,simSteps:300,warmupSteps:120,renderFrames:120,repeats,modules:Object.fromEntries(['06-v2-core.js','07-v2-assets.js','08-v2-ui.js','05-save-codec.js'].map(name=>[name,hash(fs.readFileSync(new URL('../modular/js/'+name,import.meta.url)))])),variants,errors};

  const path=evidencePath(evidenceName);fs.writeFileSync(path,JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({baseline:variants.baseline.median,candidate:variants.candidate.median,simulationGainPercent:(1-variants.candidate.median.simMsPerTick/variants.baseline.median.simMsPerTick)*100,evidence:path.pathname}));
  summary('battle performance / fidelity');
} finally {await browser.close();}
applyExit();
