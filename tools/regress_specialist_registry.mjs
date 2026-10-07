// Real Biter cleanup must retain its sequential registry order across saves.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {evidencePath,launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const base=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href,{browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter();
try{
 await gotoApp(page,base);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 const sources=async()=>{const urls=[base,...await page.evaluate(()=>Array.from(document.scripts,s=>s.src).filter(Boolean))],out={};for(const url of [...new Set(urls)]){const response=await fetch(url);if(!response.ok)throw Error('Cannot hash actual served source '+url+': '+response.status);out[url]=crypto.createHash('sha256').update(await response.text()).digest('hex');}return out;};
 const beforeSources=await sources();
 const rows=await page.evaluate(async()=>{
  const v=vf().__v3,t=vf().__test,checks=[],check=(name,ok,detail)=>checks.push({name,ok:!!ok,detail});
  const clone=x=>JSON.parse(JSON.stringify(x));
  const normalize=x=>Array.isArray(x)?x.map(normalize):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>k!=='_staticMark').map(k=>[k,normalize(x[k])])):x;
  const bytes=x=>JSON.stringify(normalize(x)),snapshot=async()=>clone(await v.capture());
  await v.start({...v.configuration(),defender:'aegis',attacker:'xenohive',seed:79321,production:false,reinforceDefender:false,reinforceAttacker:false});t.pause(true);
  for(const s of t.state().ships)s.alive=false;t.state().rounds.length=0;t.__save.syncRoster(t.state().ships);t.refreshSpatialIndex();
  const host=vf().__biters.spawnBroodship(1,67000,39000,false),foe=t.spawn(0,'frigate',host.x+2200,host.y+300,false);
  for(const s of [host,foe]){s.order={kind:'hold',x:s.x,y:s.y};s.scan=999;s.aiNext=999;s.target=null;if(s.arsenal)s.arsenal.scan=999;}
  t.refreshSpatialIndex();const hatched=[];for(let i=0;i<24;i++){const p=vf().__biters.hatch(host,foe);if(p)hatched.push(p);}
  check('Fixture launches real factory Biters with connected ship targets',hatched.length===24&&hatched.every(p=>p.biter.target===foe));
  const canonical=await snapshot();check('Canonical registry adds no new archive metadata',canonical.runtime.specialists===undefined);
  await v.load(clone(canonical));t.pause(true);check('Markerless archive retains exact complete capture',bytes(canonical)===bytes(await snapshot()));
  const live=vf().__biters.state();vf().__biters.end(live[2],'expired');t.step(1);
  const ordered=vf().__biters.state().map(p=>p.biter.id),reconstructed=t.state().rounds.filter(p=>p.biter&&!p._gone&&!p._intercepted).map(p=>p.biter.id);
  check('Real reverse cleanup produces noncanonical survivor order',JSON.stringify(ordered)!==JSON.stringify(reconstructed),{ordered,reconstructed});
  // Projectile cleanup can remove a round while its registry still owns it
  // until the next update. Preserve that exact retained-reference boundary.
  const pending=vf().__biters.state()[5];vf().__biters.end(pending,'expired');t.state().rounds.splice(t.state().rounds.indexOf(pending),1);
  const expectedRegistry=vf().__biters.state().map(p=>({id:p.biter.id,gone:!!p._gone})),saved=await snapshot();
  check('Portable archive records ordered active and retained specialist references',saved.runtime.specialists?.version===1&&saved.runtime.specialists.biters.some(ref=>ref[0]===1)&&saved.retainedRounds.some(p=>p.biter?.id===pending.biter.id));
  t.step(120);t.render();const control=await snapshot();
  await v.start({...v.configuration(),defender:'pirates',attacker:'aurora'});t.pause(true);await v.load(clone(saved));t.pause(true);
  check('Load restores complete ordered state exactly',bytes(saved)===bytes(await snapshot()));
  check('Load restores all registry entries in exact order',JSON.stringify(vf().__biters.state().map(p=>({id:p.biter.id,gone:!!p._gone})))===JSON.stringify(expectedRegistry));
  const loadedPending=vf().__biters.state().find(p=>p.biter.id===pending.biter.id);check('Removed registry reference stays outside active rounds',!!loadedPending&&loadedPending._gone&&!t.state().rounds.includes(loadedPending));
  check('Every live specialist retains active round identity and target alias',vf().__biters.state().filter(p=>!p._gone&&!p._intercepted).every(p=>t.state().rounds.includes(p)&&t.state().ships.includes(p.biter.target)));
  t.step(120);t.render();const replay=await snapshot();check('120-tick physical continuation preserves full Float64 state and order',bytes(control)===bytes(replay));
  check('Restored Biter combat keeps finite physics and exact roster',t.invariants().finite&&!t.rosterAudit().mismatches.length);
  let rejected=0;for(const mutate of [d=>d.runtime.specialists.version=999,d=>d.runtime.specialists.biters[0]=[0,999999],d=>d.runtime.specialists.biters.push(d.runtime.specialists.biters[0]),d=>d.runtime.specialists.biters.splice(0,1)]){
   const bad=clone(saved),before=bytes(await snapshot());mutate(bad);let failed=false;try{await v.load(bad);}catch{failed=true;}if(failed&&bytes(await snapshot())===before)rejected++;
  }
  check('Player load rejects malformed registries before mutating the battle',rejected===4,{rejected});
  await v.start({...v.configuration(),defender:'aegis',attacker:'xenohive'});t.pause(true);check('A new battle clears staged registry state',vf().__biters.state().length===0&&(await snapshot()).runtime.specialists===undefined);
  return checks;
 });
 for(const row of rows)reporter.check(row.name,row.ok,JSON.stringify(row.detail));reporter.check('No app errors',!errors.length,errors.join(' | '));
 const afterSources=await sources();reporter.check('Actual served entrypoint and scripts remain frozen',JSON.stringify(beforeSources)===JSON.stringify(afterSources));reporter.summary('ordered specialist registry regression');
 fs.writeFileSync(evidencePath(process.env.VF_EVIDENCE_NAME||'vf057-specialist-registry.json'),JSON.stringify({label:'Software CPU/Canvas actual factory cleanup, portable ordered references and complete physical continuation',url:base,beforeSources,afterSources,rows,errors,fails:reporter.fails,skips:reporter.skips},null,2)+'\n');
}finally{await browser.close();}reporter.applyExit();
