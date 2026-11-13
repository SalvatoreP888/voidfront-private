// Fresh-page unprofiled comparisons. Exactly one game page and one worker are
// alive per arm. RPC/transfer/decode are included; no presented-FPS claim.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createStaticServer} from './serve.mjs';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl} from './harness.mjs';
import {prepareFleetBattle} from './fleet_warfare_fixture.mjs';
import {ENGINE_ORACLE,sourceManifest,summary,sha256,verifyOracle,verifyRevision,browserRuntimeIdentity} from './engine_evidence.mjs';
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf074/paired',size=Number(process.env.VF_FLEET_SHIPS||1024),runs=Number(process.env.VF_PAIR_RUNS||5),ticks=Number(process.env.VF_PAIR_TICKS||60),tolerance=Number(process.env.VF_CALIB_TOLERANCE||.18);
const method=process.env.VF_PAIR_METHOD||'steady-v2';if(!['backlog-v1','steady-v2'].includes(method))throw Error('Choose backlog-v1 or steady-v2 publication measurement.');
if(!Number.isInteger(runs)||runs<5||!Number.isInteger(ticks)||ticks<30||!Number.isFinite(tolerance)||tolerance<0||tolerance>1)throw Error('At least five pairs and thirty paid ticks are required; calibration tolerance must be in [0,1].');
fs.mkdirSync(out,{recursive:true});
// Verify the current build before any browser/server owner is created.
const provenance=sourceManifest();
const parentTransport=process.env.VF_PAIR_PREDECESSOR_TRANSPORT||'legacy';assert(['legacy','legacy-eager','packet-v3','projection-v1','numeric-v1','retained-v1','lanes-v1','packed-v1','assets-v1'].includes(parentTransport),'Choose a canonical predecessor transport.');
const parentCommit=process.env.VF_PAIR_PREDECESSOR,parentRoot=path.join(out,'predecessor-source');let predecessor=null,parentServer=null;
if(parentCommit){
 assert(/^[a-f0-9]{40}$/.test(parentCommit),'Use an exact predecessor commit.');
 if(!fs.existsSync(parentRoot)){fs.mkdirSync(parentRoot,{recursive:true});const archive=execFileSync('git',['archive',parentCommit],{maxBuffer:128*1024*1024});execFileSync('tar',['-xf','-','-C',parentRoot],{input:archive});}
 predecessor={...verifyRevision(parentCommit,parentRoot),transport:parentTransport};
}
const frozen=verifyOracle(path.resolve('_scratch/vf074/oracle'));
const server=createStaticServer({root:path.resolve('_scratch/vf074/oracle/modular')});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser,args,browserVersion,browserRuntime;
async function dispose(){try{await browser?.close();}finally{for(const current of [parentServer,server])if(current?.listening)await new Promise(resolve=>current.close(resolve));}}
try{
 if(predecessor){parentServer=createStaticServer({root:path.join(parentRoot,'modular')});await new Promise(resolve=>parentServer.listen(0,'127.0.0.1',resolve));}
 ({browser,args}=await launchBrowser([],{protocolTimeout:600000}));browserVersion=await browser.version();browserRuntime=await browserRuntimeIdentity(browser);
}catch(error){await dispose();throw error;}
const report={schema:3,predecessor,oracle:ENGINE_ORACLE,provenance,size,runs,ticks,browser:browserVersion,browserRuntime,args,instrumented:false,publicationMethod:method,method:'One fresh game page and one worker per arm; rotated order with direction reversed after each complete rotation; bracketing fixed arithmetic calibration; steady-v2 records catch-up publication separately before continuous publication',label:'Fixed paid combat, includes ordered RPC/transfer/decode; no CPU profiler or display-FPS qualification',cases:[],orders:[],complete:false};
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const hash=v=>sha256(JSON.stringify(canonical(v))),persist=()=>fs.writeFileSync(path.join(out,'paired.json'),JSON.stringify(report,null,2)+'\n');
const baselineURL=`http://127.0.0.1:${server.address().port}/`;
const freshURL=new URL(resolveBaseUrl());freshURL.searchParams.set('publication','fresh');
const schemaURL=new URL(resolveBaseUrl());schemaURL.searchParams.set('view','schema-v1');
const available=[['fresh',freshURL.href,'legacy'],['baseline',baselineURL,'legacy'],['packet',resolveBaseUrl(),'packet-v3'],['legacy',resolveBaseUrl(),'legacy'],['eager',resolveBaseUrl(),'legacy-eager'],['control',resolveBaseUrl(),'legacy'],['projection',resolveBaseUrl(),'projection-v1'],['numeric',resolveBaseUrl(),'numeric-v1'],['retained',resolveBaseUrl(),'retained-v1'],['lanes',resolveBaseUrl(),'lanes-v1'],['packed',resolveBaseUrl(),'packed-v1']];
available.push(['schema',schemaURL.href,'packed-v1']);
available.push(['assets',resolveBaseUrl(),'assets-v1']);
if(predecessor)available.push(['predecessor',`http://127.0.0.1:${parentServer.address().port}/`,parentTransport]);
const requested=(process.env.VF_PAIR_CASES||'baseline,packet').split(',');
try{assert(requested.length>=2&&new Set(requested).size===requested.length&&requested.every(name=>available.some(row=>row[0]===name)),'Choose at least two unique known comparison arms.');}catch(error){await dispose();throw error;}
const arms=available.filter(([name])=>requested.includes(name));
async function open(base,transport){
 const {page,errors}=await openAppPage(browser);
 await page.setViewport({width:1280,height:800});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 const url=new URL(base);url.searchParams.set('execution','sync');url.searchParams.set('transport',transport);
 await gotoApp(page,url.href);await waitAppReady(page);return{page,errors};
}
try{
 const seedPage=await open(baselineURL,'legacy');let checkpoint;
 try{
  report.fixture={...await seedPage.page.evaluate(prepareFleetBattle,size),sha256:sha256(fs.readFileSync(new URL('./fleet_warfare_fixture.mjs',import.meta.url)))};
  checkpoint=await seedPage.page.evaluate(async()=>{vf().__test.step(20);return vf().__v3.capture();});
  assert.deepEqual(seedPage.errors,[]);
 }finally{await seedPage.page.close();}
 report.checkpointSHA256=hash(checkpoint);fs.writeFileSync(path.join(out,'checkpoint.json'),JSON.stringify(checkpoint));
 let expected=null;
 for(let pair=0;pair<runs;pair++){
  const offset=pair%arms.length,rotated=[...arms.slice(offset),...arms.slice(0,offset)],order=Math.floor(pair/arms.length)%2?rotated.reverse():rotated;
  report.orders.push(order.map(row=>row[0]));
  for(const [name,base,transport]of order){
   const {page,errors}=await open(base,transport);
   try{
    await page.bringToFront();
    await page.evaluate(async save=>{
     await vf().__v3.load(save);vf().__studio.pause(true);
     const r=document.getElementById('space').getBoundingClientRect(),controls=Object.fromEntries([...document.querySelectorAll('[id]')].map(e=>[e.id,{value:e.value||'',checked:e.checked||false,options:e.options?[...e.options].map(o=>({value:o.value,textContent:o.textContent})):[]}]));
     globalThis.__pairedWorker=await VFSimulationWorker.create({controls,viewport:{width:r.width,height:r.height},search:location.search});
     await __pairedWorker.load(save);await __pairedWorker.advance(10);await __pairedWorker.snapshot();await __pairedWorker.snapshot();
    },checkpoint);
    assert.equal(page.workers().length,1,'Exactly one authoritative worker per measurement.');
    const gamePages=(await browser.pages()).filter(p=>p.url().startsWith('http'));
    assert.equal(gamePages.length,1,'Comparison worlds must not share a browser.');
    const identity=await page.evaluate(()=>__pairedWorker.ready);
    // The frozen worker predates backend metadata and always uses legacy wire.
    // Its complete source manifest and worker source hash are independently pinned.
    if(name!=='baseline')assert.equal(identity.transport,transport);
    assert.equal(identity.sourceHash,name==='baseline'?frozen.inputs['modular/js/03-main.js']:name==='predecessor'?predecessor.inputs['modular/js/03-main.js']:report.provenance.source['modular/js/03-main.js']);
    const workerClient=page.workers()[0].client,mainClient=await page.createCDPSession();
    await mainClient.send('HeapProfiler.collectGarbage');await workerClient.send('HeapProfiler.collectGarbage');
    const workerHeapBefore=await workerClient.send('Runtime.getHeapUsage');
    const result=await page.evaluate(async({ticks,method})=>{
     const w=__pairedWorker,step=[],publication=[],combined=[],encodes=[],transportSamples=[],decodes=[],viewSamples=[];
     const calibrate=()=>{let a=1;const at=performance.now();for(let i=0;i<3e6;i++)a=a*1.0000001+1e-9;return{ms:performance.now()-at,sink:a};};
     calibrate();const before=calibrate();
     for(let i=0;i<ticks;i++){const at=performance.now();await w.advance(1);step.push(performance.now()-at);}
     // A simulation-only window leaves the publisher behind by `ticks`.
     // Preserve its catch-up cost, rather than silently treating that first
     // large graph replacement as a steady per-tick publication sample.
     let catchup=null;if(method==='steady-v2'){const at=performance.now();await w.snapshot();catchup={roundTripMs:performance.now()-at,publication:w.metadata?.publication,transport:w.metadata?.transport};}
     for(let i=0;i<16;i++){const at=performance.now();await w.advance(1);const publishedAt=performance.now();await w.snapshot();publication.push(performance.now()-publishedAt);combined.push(performance.now()-at);if(w.metadata?.publication)encodes.push(w.metadata.publication);if(w.metadata?.transport)transportSamples.push(w.metadata.transport);decodes.push(w.metadata.decodeMs);if(w.metadata.viewPrograms)viewSamples.push(w.metadata.viewPrograms);}
     const after=calibrate();return{step,publication,combined,encodes,transportSamples,decodes,viewSamples,catchup,calibration:{before,after},save:await w.capture()};
    },{ticks,method});
    await workerClient.send('HeapProfiler.collectGarbage');const workerHeapAfter=await workerClient.send('Runtime.getHeapUsage');await mainClient.send('HeapProfiler.collectGarbage');const mainHeapAfter=await mainClient.send('Runtime.getHeapUsage');
    if(name==='fresh')assert(result.transportSamples.every(row=>row.containerStorage==='fresh'&&row.bufferPolicy==='legacy'),'The fresh control must retain its original container and buffer policies.');
    if(name==='legacy')assert(result.transportSamples.every(row=>row.containerStorage==='retained'&&row.bufferPolicy==='bounded'),'The default candidate must use both publication ownership improvements.');
    if(name==='schema')assert(result.viewSamples.length===16&&result.viewSamples.every(row=>row.backend==='schema-v1'&&row.shaped>0&&row.writes>0),'The schema arm must actually use compiled presentation programs.');
    if(name==='assets')assert(result.transportSamples.length===16&&result.transportSamples.every(row=>row.version===5&&row.assets.publications>0&&row.assets.roots>0)&&result.transportSamples.some(row=>row.assets.skipped>0),'The asset arm must actually use its separate definition channel and skip unchanged definitions.');
    const digest=hash(result.save);expected??=digest;assert.equal(digest,expected,'Every saved field, solver and RNG agree across all arms and replicates.');delete result.save;assert.deepEqual(errors,[]);
    const row={pair,name,identity,workerHeapBefore,workerHeapAfter,mainHeapAfter,memoryScope:'Main VM retains the paused source world and decoded view; not a whole-game presented memory qualification',sha256:digest,...result,stepMs:summary(result.step),publicationMs:summary(result.publication),combinedMs:summary(result.combined)};
    report.cases.push(row);persist();console.log(JSON.stringify({pair,name,stepMs:row.stepMs.median,publicationMs:row.publicationMs.median,combinedMs:row.combinedMs.median,calibration:row.calibration}));
    await page.evaluate(()=>__pairedWorker.close());
   }finally{await page.close();}
  }
 }
 report.aggregate=Object.fromEntries(arms.map(([name])=>{const rows=report.cases.filter(r=>r.name===name);return[name,{stepMs:summary(rows.flatMap(r=>r.step)),publicationMs:summary(rows.flatMap(r=>r.publication)),combinedMs:summary(rows.flatMap(r=>r.combined))}];}));
 const calibration=report.cases.flatMap(r=>[r.calibration.before.ms,r.calibration.after.ms]),middle=summary(calibration).median,spread=(Math.max(...calibration)-Math.min(...calibration))/middle;
 report.calibration={values:calibration,median:middle,spreadFraction:spread,toleranceFraction:tolerance};
 report.timingUsable=spread<=tolerance;
 report.timingUnusableReason=report.timingUsable?null:'CPU calibration drift exceeds tolerance; retain correctness and raw data, make no speedup claim.';
 report.complete=true;persist();
}catch(error){report.failure=error.stack;persist();throw error;}
finally{await dispose();}
