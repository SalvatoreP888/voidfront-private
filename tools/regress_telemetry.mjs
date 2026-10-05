// VF-037: UI-only telemetry must preserve gameplay and independent test capture.
import fs from 'node:fs';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,createReporter,resolveBaseUrl} from './harness.mjs';
import {setupSwarmBattle} from './swarm_fixture.mjs';
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),{check,summary,applyExit}=createReporter();
try{
 await page.setViewport({width:1280,height:800});await gotoApp(page,resolveBaseUrl());await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 await page.evaluate(fs.readFileSync(new URL('../modular/js/05-save-codec.js',import.meta.url),'utf8'));
 await page.evaluate(()=>vf().__test.pause(true));
 check('Overlay is opt-in',await page.$eval('#performancePanel',el=>el.hidden)&&await page.$eval('#performanceToggle',el=>el.getAttribute('aria-pressed')==='false'));
 await page.evaluate(setupSwarmBattle,{ships:500});
 const parity=await page.evaluate(async()=>{
  const t=vf().__test;t.state().options.shakes=false;
  const capture=()=>VFSaveCodec.encode(VFSaveCodec.capture(t.state(),{rng:t.rngState(),extras:t.__save.getExtra(),wing:vf().__wingSupport.stats}));
  const before=capture();t.render();const pixelsBefore=document.getElementById('space').toDataURL();
  t.perf(true);t.step(1);const count=t.perf().stages.step.count;
  const tickState=capture();t.setPerformanceOverlay(true);t.render();
  const pixelsOn=document.getElementById('space').toDataURL();
  const enabledState=capture();t.setPerformanceOverlay(false);t.render();
  return{state:tickState===enabledState&&tickState===capture(),pixels:pixelsOn===document.getElementById('space').toDataURL(),independent:t.perf().enabled&&t.perf().stages.step.count===count,overlayDisabled:!t.performanceSnapshot().enabled,beforeBytes:before.length,pixelsBeforeBytes:pixelsBefore.length};
 });
 check('Toggling telemetry preserves complete gameplay state',parity.state,JSON.stringify(parity));
 check('Overlay leaves battlefield canvas pixels unchanged',parity.pixels);
 check('Closing overlay preserves independent harness recording',parity.independent&&parity.overlayDisabled);
 let reference=null;
 // Fresh pages give both arms the same impact-ID serial; reset intentionally
 // does not rewind that existing process-local projectile serial.
 for(const on of [false,true]){
  await gotoApp(page,resolveBaseUrl());await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
  await page.evaluate(()=>vf().__test.pause(true));await page.evaluate(fs.readFileSync(new URL('../modular/js/05-save-codec.js',import.meta.url),'utf8'));
  await page.evaluate(setupSwarmBattle,{ships:500});
  const fingerprint=await page.evaluate(async on=>{
   const t=vf().__test;t.setPerformanceOverlay(on);t.step(180);
   const doc=VFSaveCodec.capture(t.state(),{rng:t.rngState(),extras:t.__save.getExtra(),wing:vf().__wingSupport.stats});
   const normalize=v=>Array.isArray(v)?v.map(normalize):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>k!=='_staticMark').map(k=>[k,normalize(v[k])])):v;
   const state=normalize(doc),fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(state))))).map(n=>n.toString(16).padStart(2,'0')).join('');
   return fingerprint;
  },on);
  reference??=fingerprint;check('180 combat ticks with overlay '+(on?'on':'off')+' preserve full state',fingerprint===reference,fingerprint);
 }
 await page.evaluate(()=>vf().__test.setPerformanceOverlay(false));
 await page.click('#performanceToggle');
 check('Perf button opens accessible panel',await page.$eval('#performancePanel',el=>!el.hidden)&&await page.$eval('#performanceToggle',el=>el.getAttribute('aria-pressed')==='true'));
 // Let genuine frames collect, then force one known main-thread stall. The
 // diagnostic must expose its full interval instead of the physics wall clamp.
 await page.waitForFunction(()=>vf().__test.performanceSnapshot().stages.frameInterval?.n>12);
 await page.evaluate(()=>{const end=performance.now()+250;while(performance.now()<end){/* test-only frame stall */}});
 await page.waitForFunction(()=>vf().__test.performanceSnapshot().stages.frameInterval?.max>=200);
 const timing=await page.evaluate(()=>vf().__test.performanceSnapshot());
 check('Frame spikes retain uncapped wall time',timing.stages.frameInterval.max>=200,JSON.stringify(timing.stages.frameInterval));
 check('Telemetry buffers are bounded',Object.values(timing.stages).every(s=>s.n<=240));
 await page.waitForFunction(()=>document.getElementById('performanceSim').textContent==='Paused'&&document.getElementById('performanceSpeed').textContent.startsWith('Paused')&&/^\d+$/.test(document.getElementById('performanceFPS').textContent));
 check('Paused display distinguishes speed from frame rate',await page.$eval('#performanceFPS',el=>/^\d+$/.test(el.textContent)));
 await page.click('#performanceClose');
 check('Close returns focus to Perf and stops recording',await page.evaluate(()=>document.activeElement.id==='performanceToggle'&&document.getElementById('performancePanel').hidden&&!vf().__test.performanceSnapshot().enabled));
 await page.evaluate(()=>{vf().__test.setUXV2(false);});await page.click('#performanceToggle');
 check('Classic layout opens the same telemetry',await page.$eval('#performancePanel',el=>!el.hidden));
 await page.evaluate(()=>{vf().__test.setUXV2(true);});
 check('UX v2 switch retains telemetry visibility',await page.$eval('#performancePanel',el=>!el.hidden));
 const cleared=await page.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'));return !vf().__test.performanceSnapshot().stages.frameInterval;});
 check('Visibility change clears old frame samples',cleared);
 check('No page/console errors',errors.length===0,errors.join(' | '));summary('battle telemetry');
}finally{await browser.close();}
applyExit();
