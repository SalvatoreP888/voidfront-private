// Same complete new arena, compared through actual native WASM and ordered JS.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter,evidencePath} from './harness.mjs';
const norm=v=>Array.isArray(v)?v.map(norm):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>k!=='_staticMark').map(k=>[k,norm(v[k])])):v;
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(norm(v))).digest('hex');
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),r=createReporter(),evidence={label:'Software CPU/Canvas; complete arena native/ordered-JS state',variants:{},errors};
const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href,js=new URL(url);js.searchParams.set('vf068-ordered-js','1');
await page.evaluateOnNewDocument(target=>{if(location.href===target)window.WebAssembly=undefined;},js.href);
try{
 for(const [name,target] of [['native',url],['orderedJS',js.href]]){
  await gotoApp(page,target);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
  const result=await page.evaluate(async()=>{const v=vf().__v3,t=vf().__test;await v.start({format:1,edition:'v3',map:'open-space',defender:'aegis',attacker:'dominion',seed:79321,production:true,reinforceDefender:false,reinforceAttacker:false,agileFighters:true,squadrons:true,concordWarp:false,rules:v.defaultRules()});t.pause(true);const initial=await v.capture();t.step(1200);return{initial,future:await v.capture(),kernel:t.steeringKernelStats(),finite:t.invariants().finite};});
  evidence.variants[name]={initial:hash(result.initial),future:hash(result.future),kernel:result.kernel,finite:result.finite,actors:result.future.ships.filter(s=>s.alive).length};
  fs.writeFileSync(evidencePath((process.env.VF_EVIDENCE_NAME||'vf068-arena-backends.json').replace(/\.json$/,`-${name}-checkpoints.json`)),JSON.stringify({initial:result.initial,future:result.future})+'\n');
 }
 const a=evidence.variants.native,b=evidence.variants.orderedJS;
 r.check('Both implementations begin with identical complete armada state and RNG',a.initial===b.initial);
 r.check('Warp arrivals, carrier launches and combat retain exact complete state after 1200 ticks',a.future===b.future,JSON.stringify({native:a.future,orderedJS:b.future}));
 r.check('Native host steering really executes compiled arithmetic',a.kernel.ready&&a.kernel.calls>100,JSON.stringify(a.kernel));
 r.check('Reference really executes the ordered JavaScript path',!b.kernel.ready&&b.kernel.jsCalls>100,JSON.stringify(b.kernel));
 r.check('Both complete new arenas remain finite',a.finite&&b.finite);
 r.check('No page or console errors',errors.length===0,JSON.stringify(errors));
 r.summary('VF068 complete arena backend fidelity');
}finally{evidence.result={fails:r.fails,skips:r.skips};fs.writeFileSync(evidencePath(process.env.VF_EVIDENCE_NAME||'vf068-arena-backends.json'),JSON.stringify(evidence,null,2)+'\n');await browser.close();}r.applyExit();
