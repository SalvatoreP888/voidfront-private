// Compare complete continuations with the real merged predecessor. No repinned
// golden and no reconstructed copy of its simulation functions.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createStaticServer} from './serve.mjs';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl} from './harness.mjs';
const ref=process.env.VF_ARCHIVE_REF||'0e22aa847a38ed4ccca22cbe9963f7033fdfe2f2',directory=fs.mkdtempSync(path.join(os.tmpdir(),'vf071-archives-')),archive=spawnSync('git',['archive',ref,'modular'],{maxBuffer:32*1024*1024});
assert.equal(archive.status,0,String(archive.stderr));const unpack=spawnSync('tar',['-x','-C',directory],{input:archive.stdout});assert.equal(unpack.status,0,String(unpack.stderr));
const server=createStaticServer({root:directory});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const {browser}=await launchBrowser();let report={reference:ref,cases:[]};
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v,serial=v=>JSON.stringify(canonical(v));
try{
 const {page:baseline,errors:baselineErrors}=await openAppPage(browser),{page:candidate,errors}=await openAppPage(browser);
 for(const [page,url]of [[baseline,`http://127.0.0.1:${server.address().port}/modular/index.html`],[candidate,new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href]]){await page.setViewport({width:1280,height:800});await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});await gotoApp(page,url);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');}
 await candidate.evaluate(()=>{if(typeof VFCinematicEngine!=='undefined'&&VFCinematicEngine.configure)VFCinematicEngine.configure({motionFx:false});});
 for(const legacy of [false,true]){
  if(legacy){await gotoApp(baseline,`http://127.0.0.1:${server.address().port}/modular/index.html?legacy=1`);await waitAppReady(baseline);await selectComputeBackend(baseline,'cpu');await selectRenderBackend(baseline,'canvas');}
  const checkpoint=await baseline.evaluate(async()=>{const g=vf(),c=g.__v3.configuration();await g.__v3.start({...c,map:'open-space',defender:'aegis',attacker:'machine',seed:54054,production:false,reinforceDefender:false,reinforceAttacker:false,scene:{version:1,formation:'line',distance:1100,teams:['aegis','machine'].map(f=>['frigate','destroyer','cruiser'].map(type=>({blueprint:g.__shipyard.preset(f,type),count:1})))}});g.__studio.pause(true);g.__test.step(600);return g.__v3.capture();});
  // Stars are seeded session scenery, not saved actors; initialize both
  // sessions with the same archived setup before comparing complete images.
  const archivedSetup=await baseline.evaluate(()=>vf().__v3.configuration());await candidate.evaluate(c=>vf().__v3.start(c),archivedSetup);
  const expected=await baseline.evaluate(async()=>{vf().__test.step(240);return{save:await vf().__v3.capture(),rng:vf().__test.rngState()};});
  const actual=await candidate.evaluate(async checkpoint=>{const g=vf();await g.__v3.load(checkpoint);const immediate=await g.__v3.capture();g.__test.render(.5);g.__test.render(1);g.__test.step(240);return{immediate,save:await g.__v3.capture(),rng:g.__test.rngState(),clean:g.__cleanCombat.enabled(),stats:g.__render.cinematicStats()};},checkpoint);
  assert.equal(serial(actual.immediate),serial(checkpoint),'Archive load preserves every player field');assert.equal(serial(actual.save),serial(expected.save),'Every saved field continues identically to merged main');assert.equal(actual.rng,expected.rng,'Archive RNG matches merged main');const cleanArchive=checkpoint.globals.extras.player.rules.weaponFeel==='weapon-feel-v1';assert.equal(actual.clean,cleanArchive);assert.equal(actual.stats.clean,cleanArchive);
  for(const p of [baseline,candidate])await p.evaluate(async save=>{await vf().__v3.load(save);vf().__studio.pause(true);},expected.save);
  const imageHashes=async p=>p.evaluate(async()=>{const output=[];for(const f of [0,.5,1]){vf().__test.render(f);const canvas=document.getElementById('space'),data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;output.push([...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(n=>n.toString(16).padStart(2,'0')).join(''));}return output;});
  const actualImages=await imageHashes(candidate),expectedImages=await imageHashes(baseline);if(serial(actualImages)!==serial(expectedImages)){fs.mkdirSync('_scratch/clean-combat/archive-pixels',{recursive:true});for(const [label,p]of [['candidate',candidate],['baseline',baseline]]){const data=await p.evaluate(()=>document.getElementById('space').toDataURL('image/png').split(',')[1]);fs.writeFileSync('_scratch/clean-combat/archive-pixels/'+label+'.png',Buffer.from(data,'base64'));console.log(label,await p.evaluate(()=>({stats:vf().__render.cinematicStats(),options:vf().__living.options,camera:vf().__test.state().camera,canvas:[document.getElementById('space').width,document.getElementById('space').height]})));}}assert.deepEqual(actualImages,expectedImages,'Archived renderer pixels match merged main at every fraction');
  const result={schema:checkpoint.schema,physics:legacy?'legacy':'rigid-v2',fullLoad:true,fullContinuation:true,rng:true,originalPresentation:true,pixels:true};report.cases.push(result);console.log('PASS '+JSON.stringify(result));
 }
 assert.equal(errors.length+baselineErrors.length,0,JSON.stringify({errors,baselineErrors}));report.errors=[];const out=process.env.VF_EVIDENCE_DIR||'_scratch/clean-combat/verified';fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'archives'+(process.env.VF_APP_PATH?'-standalone':'')+'.json'),JSON.stringify(report,null,2)+'\n');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));fs.rmSync(directory,{recursive:true,force:true});}
