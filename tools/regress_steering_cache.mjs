// Compare cached broadphase to the original ordered Grid.near contract through
// movement, flags, insertion, rebuild, eviction, reset and disposal.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl,selectComputeBackend,selectRenderBackend,createReporter} from './harness.mjs';
const evidenceName=process.env.VF_EVIDENCE_NAME||'vf040-steering-cache-lifecycle.json';if(!/^[\w-]+\.json$/.test(evidenceName))throw new Error('Invalid evidence filename');
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser);
const reporter=createReporter(),{check,summary,applyExit}=reporter;
try{
 await gotoApp(page,resolveBaseUrl());await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 const r=await page.evaluate(()=>{
  const t=vf().__test;t.pause(true);t.fractureLab();t.pause(true);
  for(const s of t.state().ships)s.alive=false;t.__save.syncRoster(t.state().ships);t.refreshSpatialIndex();
  const fleet=[];for(let i=0;i<80;i++){const s=t.spawn(i%2,i%7?'fighter':'cruiser',66000+(i%10)*90,40000+Math.floor(i/10)*100,false);if(!s)throw Error('Cache fixture spawn');fleet.push(s);}
  const g=vf().__spatial.grids.sg(),out=[];let comparisons=0,ok=true,seed=9473;
  const compare=q=>{const small=q.r<20,fighter=q.type==='fighter';
   const r=small?(fighter?220:265):q.r+vf().__spatial.world().MAX_R+190;
   const a=t.steeringNeighbors(q,small,fighter),b=g.near(q.x,q.y,r,out);
   comparisons++;if(a.length!==b.length||a.some((o,i)=>o!==b[i]))ok=false;
  };
  for(let i=0;i<1200;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const q={x:65500+seed%2400,y:39500+(seed>>>12)%2300,r:i%3?5.5:95,type:i%3?'fighter':'cruiser'};compare(q);compare(q);}
  const q={x:fleet[0].x,y:fleet[0].y,r:5.5,type:'fighter'};compare(q);
  const a=t.steeringNeighbors(q,true,true);fleet[0].x+=2000;fleet[1].alive=false;fleet[2].transit={left:1};compare(q);
  const liveReferences=a.includes(fleet[0])&&a.find(s=>s===fleet[0]).x===fleet[0].x;
  const added=t.spawn(0,'fighter',q.x+30,q.y+30,false);compare(q);const inserted=t.steeringNeighbors(q,true,true).includes(added);
  g.build(t.state().ships.slice().reverse());compare(q);const rebuilt=!t.steeringNeighbors(q,true,true).includes(fleet[2]);
  for(let i=0;i<2400;i++)compare({x:100+i*300,y:90000,r:5.5,type:'fighter'});
  for(const x of [-4000000,0,4000000])for(const r of [5.5,100000]){compare({x,y:0,r,type:r<20?'fighter':'cruiser'});compare({x,y:0,r,type:r<20?'fighter':'cruiser'});}
  const stats=t.steeringCacheStats();document.getElementById('reset').click();t.pause(true);const reset=t.steeringCacheStats().entries===0;
  compare(t.state().ships[0]);t.dispose();const disposed=t.steeringCacheStats().entries===0;
  return{ok,comparisons,liveReferences,inserted,rebuilt,stats,reset,disposed};
 });
 check('Cached candidates preserve exact ordered broadphase through all lifecycle changes',r.ok&&r.comparisons>4000,JSON.stringify(r));
 check('Cache retains live positions and invalidates inserted/rebuilt membership',r.liveReferences&&r.inserted&&r.rebuilt);
 check('Eviction bounds cache storage, reset/disposal release retained ships',r.stats.entries<=2048&&r.stats.hits>0&&r.reset&&r.disposed);
 check('No console/page errors',errors.length===0,errors.join(' | '));summary('steering query cache');
 const source=await(await fetch(new URL('js/03-main.js',resolveBaseUrl()))).text();
 fs.writeFileSync(new URL('./perf_evidence/'+evidenceName,import.meta.url),JSON.stringify({label:'CPU cached ordered broadphase lifecycle',sourceSHA256:crypto.createHash('sha256').update(source).digest('hex'),browser:await browser.version(),report:r,errors,result:{fails:reporter.fails,skips:reporter.skips}},null,2)+'\n');
}finally{await browser.close();}
applyExit();
