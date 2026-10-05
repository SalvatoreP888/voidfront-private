// Paired sustained fidelity / throughput. Software CPU, real production,
// reinforcements, manual movement, off-screen fights, and increasing wreckage.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter,readBackendStatus} from './harness.mjs';
import {setupSustainedBattle} from './sustained_fixture.mjs';
const baseline=process.env.VF_BASELINE_URL;if(!baseline)throw new Error('VF_BASELINE_URL required');
const ticks=Number(process.env.VF_SUSTAINED_TICKS||7200),kinds=(process.env.VF_SUSTAINED_KINDS||'mixed,militia,capital').split(',');
if(!Number.isInteger(ticks)||ticks<600||ticks%600||!kinds.every(k=>['mixed','militia','capital','machine'].includes(k)))throw new Error('Invalid sustained fixture settings');
const filename=process.env.VF_EVIDENCE_NAME||'vf038-sustained.json';if(!/^[\w-]+\.json$/.test(filename))throw new Error('Invalid evidence filename');
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),{check,summary,applyExit}=createReporter();
const codec=fs.readFileSync(new URL('../modular/js/05-save-codec.js',import.meta.url),'utf8');
const evidence={capturedAt:new Date().toISOString(),baselineCommit:process.env.VF_BASELINE_COMMIT||'unspecified',candidateCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirtyWorktree:!!execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),browser:await browser.version(),software:true,args,viewport:{width:1280,height:800,dpr:1},ticks,chunkTicks:600,cases:[],errors};
try{
 await page.setViewport({width:1280,height:800});
 for(const kind of kinds){const scenario={kind,variants:{}};const references=[];let referencePixel;
  // Alternate which variant runs first across scenarios.
  for(const key of (kind==='militia'?['candidate','baseline']:['baseline','candidate'])){
   const url=key==='baseline'?baseline:resolveBaseUrl();await gotoApp(page,url);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
   await page.evaluate(()=>{vf().__test.pause(true);vf().__test.setPilotMode('tactical');});await page.evaluate(codec);
   const setup=await page.evaluate(setupSustainedBattle,{kind});check(`${kind} ${key}: complete legal fleet in three systems with growth enabled`,setup.ships===(kind==='capital'?180:kind==='militia'?600:1000)&&setup.perSystem.every(n=>n>0)&&setup.production&&setup.reinforce,JSON.stringify(setup));
   const samples=[];
   for(let offset=0;offset<ticks;offset+=600){
    const sample=await page.evaluate(async({offset,maxInitialId})=>{
     const t=vf().__test,st=t.state();
     if(offset===600)for(const s of st.ships)if(s.alive)s.order=null; // autonomous pilots after opening engagement
     if(offset===1200||offset===3600){const s=st.ships.find(s=>s.alive&&!s.transit&&s.r>=20);if(s){const target=st.systems[(s.systemId+1)%3];t.select(s.id);t.orderAt(target.x+3000,target.y+2500);}}
     if(offset===2400){Object.assign(st.camera,{x:24000,tx:24000,y:42000,ty:42000});}
     const start=performance.now();t.step(600);const wallMs=performance.now()-start;
     const state=t.state(),doc=VFSaveCodec.capture(state,{rng:t.rngState(),extras:t.__save.getExtra(),wing:vf().__wingSupport.stats});
     const normalize=v=>Array.isArray(v)?v.map(normalize):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>k!=='_staticMark').map(k=>[k,normalize(v[k])])):v;
     const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(normalize(doc)))))).map(n=>n.toString(16).padStart(2,'0')).join('');

     return{tick:state.tick,wallMs,msPerTick:wallMs/600,fingerprint,ships:state.ships.filter(s=>s.alive).length,rounds:state.rounds.length,wrecks:state.wrecks.length,chips:state.chips.length,launched:state.launched.slice(),warWave:state.warWave,transfers:{started:state.interstellar.started,completed:state.interstellar.completed},newShips:state.ships.filter(s=>s.id>maxInitialId).length,finite:t.invariants().finite,roster:t.rosterAudit().mismatches};
    },{offset,maxInitialId:setup.maxInitialId});
    // Save roundtrip is performed separately at end (without adding codec work to tick timing).
    samples.push(sample);const i=offset/600;if(!references[i])references[i]=sample.fingerprint;
    check(`${kind} ${key} tick ${sample.tick}: full state parity / finite / roster`,sample.fingerprint===references[i]&&sample.finite&&sample.roster.length===0,JSON.stringify(sample));
   }
   const saved=await page.evaluate(()=>{const t=vf().__test,doc=VFSaveCodec.capture(t.state(),{rng:t.rngState(),extras:t.__save.getExtra(),wing:vf().__wingSupport.stats}),bytes=VFSaveCodec.encode(doc);return{stable:bytes===VFSaveCodec.encode(VFSaveCodec.decode(bytes)),bytes:bytes.length};});
   check(`${kind} ${key}: end save roundtrip`,saved.stable,JSON.stringify(saved));
   const grew=samples.some(s=>s.newShips>0&&s.launched.some((n,i)=>n>setup.launched[i]));check(`${kind} ${key}: real new ships and reinforcement wave`,grew&&samples.at(-1).warWave>1,JSON.stringify(samples.at(-1)));
   await page.evaluate(()=>vf().__test.render());const pixel=await page.$eval('#space',canvas=>canvas.toDataURL());const pixelHash=crypto.createHash('sha256').update(pixel).digest('hex');referencePixel??=pixelHash;
   check(`${kind} ${key}: same end battlefield pixels`,pixelHash===referencePixel,pixelHash);
   const load=await page.evaluate(()=>{
    const t=vf().__test,doc=VFSaveCodec.capture(t.state(),{rng:t.rngState(),extras:t.__save.getExtra(),wing:vf().__wingSupport.stats});const counts={ships:doc.ships.length,rounds:doc.rounds.length,wrecks:doc.wrecks.length};document.getElementById('reset').click();t.pause(true);
    const rep=VFSaveCodec.apply(VFSaveCodec.decode(VFSaveCodec.encode(doc)),t.state(),{def:(team,type)=>vf().__triad.definition(team,type),updateMass:s=>t.updateMassProperties(s),refreshSpatial:()=>t.refreshSpatialIndex(),access:t.__save,stores:{wing:vf().__wingSupport.stats}});t.step(120);return{counts,rep,finite:t.invariants().finite,roster:t.rosterAudit().mismatches};
   });
   check(`${kind} ${key}: load counts and 120 continuation ticks`,load.finite&&load.roster.length===0&&['ships','rounds','wrecks'].every(k=>load.counts[k]===load.rep[k]),JSON.stringify(load));
   scenario.variants[key]={url,setup,samples,saved,pixelHash,load,backends:await readBackendStatus(page),mainSHA256:crypto.createHash('sha256').update(await(await fetch(new URL('js/03-main.js',url))).text()).digest('hex')};
  }evidence.cases.push(scenario);
 }
 check('No console/page errors',errors.length===0,errors.join(' | '));summary('sustained battle / fidelity');
}finally{fs.writeFileSync(new URL('./perf_evidence/'+filename,import.meta.url),JSON.stringify(evidence,null,2)+'\n');await browser.close();}
applyExit();
