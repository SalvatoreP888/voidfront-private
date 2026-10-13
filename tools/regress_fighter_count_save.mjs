// A real carrier reaches the fighter governor between its 10-tick count polls.
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter,evidencePath} from './harness.mjs';
const codec=createRequire(import.meta.url)('../modular/js/05-save-codec.js'),worker=vm.runInNewContext(codec.workerSource());
const norm=v=>Array.isArray(v)?v.map(norm):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>k!=='_staticMark').map(k=>[k,norm(v[k])])):v;
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(norm(v))).digest('hex');
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),r=createReporter(),e={checks:[],errors};
const check=(name,pass,detail)=>{r.check(name,pass,JSON.stringify(detail));e.checks.push({name,pass,detail});};
try{
 await gotoApp(page,new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 const fixture=await page.evaluate(async()=>{
  const v=vf().__v3,t=vf().__test,y=vf().__shipyard,carrier=y.preset('aegis','carrier'),fighter=y.preset('aegis','fighter');
  await v.start({...v.configuration(),map:'open-space',defender:'aegis',attacker:'aegis',production:true,scene:{version:1,formation:'line',distance:6000,teams:[[{blueprint:carrier,count:1},...[100,100,100,100,99].map(count=>({blueprint:fighter,count}))],[{blueprint:carrier,count:1}]]}});t.pause(true);
  const parent=t.state().ships.find(s=>s.team===0&&s.type==='carrier');parent.launch=0;
  for(const s of t.state().ships){s.order={kind:'hold',x:s.x,y:s.y};s.reload=9999;for(const m of s.componentState.mounts)if(m)m.cooldown=9999;for(const m of [...(s.arsenal?.mounts||[]),...(s.extraArsenal?.mounts||[])]){m.scan=9999;m.target=null;m.cooldown=9999;}}
  const count=()=>t.state().ships.filter(s=>s.alive&&s.team===0&&s.type==='fighter').length;
  for(let i=0;i<9&&count()<500;i++)t.step(1);
  return{saved:await v.capture(),parent:parent.id,count:count(),cached:t.fighterProductionCount(),tick:t.state().tick};
 });e.fixture={parent:fixture.parent,count:fixture.count,cached:fixture.cached,tick:fixture.tick};
 check('Actual carrier crosses the governor before the next scheduled count poll',fixture.count===500&&fixture.cached[0]===499&&fixture.tick<10,e.fixture);
 check('Fresh captures version the cached production count instead of recomputing it',fixture.saved.runtime.version===2&&fixture.saved.runtime.fighterCount[0]===499,fixture.saved.runtime.fighterCount);
 const encoded=codec.encode(fixture.saved);check('Host and worker decode the exact cached-count checkpoint',hash(codec.decode(encoded))===hash(fixture.saved)&&hash(worker.decode(encoded))===hash(fixture.saved));
 await page.evaluate(()=>vf().__test.step(120));const control=await page.evaluate(()=>vf().__v3.capture());
 await page.evaluate(d=>vf().__v3.load(d),fixture.saved);
 check('Import restores the actual roster and the earlier production poll independently',await page.evaluate(()=>{const t=vf().__test;return t.state().ships.filter(s=>s.alive&&s.team===0&&s.type==='fighter').length===500&&t.fighterProductionCount()[0]===499;}));
 await page.evaluate(()=>vf().__test.step(120));const replay=await page.evaluate(()=>vf().__v3.capture());
 check('Governor-boundary reload preserves complete 120-tick state and RNG',hash(control)===hash(replay),{control:hash(control),replay:hash(replay)});
 const legacy=structuredClone(fixture.saved);legacy.runtime.version=1;delete legacy.runtime.fighterCount;
 await page.evaluate(d=>vf().__v3.load(d),legacy);check('Older allocator checkpoints retain their original recomputed-count behavior',await page.evaluate(async()=>{const t=vf().__test,d=await vf().__v3.capture();return t.fighterProductionCount()[0]===500&&d.runtime.version===1&&d.runtime.fighterCount===undefined;}));
 await page.evaluate(()=>vf().__test.step(120));const older=await page.evaluate(()=>vf().__v3.capture());
 const children=d=>d.ships.filter(s=>s.escortId===fixture.parent).length;
 check('The regression observes a real missed carrier launch, rather than a metadata-only difference',children(control)>children(older),{uninterrupted:children(control),legacy:children(older)});
 for(const [label,change] of [['missing',d=>delete d.runtime.fighterCount],['negative',d=>d.runtime.fighterCount[0]=-1],['fractional',d=>d.runtime.fighterCount[0]=.5],['wrong length',d=>d.runtime.fighterCount.pop()],['unsafe integer',d=>d.runtime.fighterCount[0]=Number.MAX_SAFE_INTEGER+1],['unmarked count',d=>d.runtime.version=1]]){
  const d=structuredClone(fixture.saved);change(d);let host=false,importer=false;try{codec.decode(codec.encode(d));}catch{host=true;}try{worker.decode(codec.encode(d));}catch{importer=true;}
  const before=await page.evaluate(()=>vf().__v3.capture()),rejected=await page.evaluate(async d=>{try{await vf().__v3.load(d);return false;}catch{return true;}},d);
  check(label+': malformed cached count rejects atomically on host and worker',host&&importer&&rejected&&hash(before)===hash(await page.evaluate(()=>vf().__v3.capture())));
 }
 check('No browser or console errors',!errors.length,errors);r.summary('Versioned fighter production count');
}finally{fs.writeFileSync(evidencePath(process.env.VF_EVIDENCE_NAME||'fighter-count-save.json'),JSON.stringify(e,null,2)+'\n');await browser.close();}r.applyExit();
