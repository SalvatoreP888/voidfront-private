import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {makeNeighborReference} from './fixtures/vf045-kernels.mjs';
const require=createRequire(import.meta.url),{SteeringKernel}=require('../modular/js/09-performance-core.js');
const systemOf=s=>s.systemId,kernel=new SteeringKernel(systemOf),ref=makeNeighborReference(systemOf);
assert.equal(kernel.ready,true,kernel.reason);let seed=7913,comparisons=0;
const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),groups=Array.from({length:5},()=>({}));
const actors=Array.from({length:1600},(_,id)=>({id,x:72000+(rnd()-.5)*1200,y:42000+(rnd()-.5)*1200,vx:(rnd()-.5)*200,vy:(rnd()-.5)*200,r:id%11?5.5:80+rnd()*200,px:72000+(rnd()-.5)*1200,py:42000+(rnd()-.5)*1200,pvx:(rnd()-.5)*200,pvy:(rnd()-.5)*200,group:id%7?groups[id%5]:null,systemId:id%3,team:id%2,alive:id%17!==0,transit:null,warp:id%13?0:1,battle:true,factionKey:'aegis'}));
const grid={builds:1,inserts:0,active:Array.from({length:16},(_,i)=>actors.slice(i*100,(i+1)*100))};
for(let frame=0;frame<12;frame++){
 grid.builds++;kernel.begin(grid);
 for(let i=0;i<1000;i++){
  const s=actors[i%actors.length],q=actors[(i*7)%actors.length];
  q.x+=(rnd()-.5)*10;q.y+=(rnd()-.5)*10;q.vx+=(rnd()-.5)*10;q.vy+=(rnd()-.5)*10;q.transit=i%29?null:{};kernel.observe(q);
  if(i%23===0){q.group=i%2?groups[(i+frame)%groups.length]:null;q.systemId=(i+frame)%3;q.alive=i%46!==0;q.team=(i+frame)%2;q.warp=i%69?0:1;q.r=i%5?5.5:60;kernel.observe(q);}
  if(i%31===0){q.x=s.x;q.y=s.y;q.warp=0;kernel.observe(q);}
  s.factionKey=i%2?'aegis':'imperium';const small=s.r<20,fighter=i%3!==0,tactical=i%5!==0,pad=small?70:24,dx=(rnd()-.5)*100,dy=(rnd()-.5)*100,dd=Math.hypot(dx,dy)||1;
  const buckets=i%2?grid.active:grid.active.slice().reverse(),expected=ref(s,buckets.flat(),small,fighter,tactical,pad,dx,dy,dd),actual=kernel.calculate(s,buckets,pad,small,fighter,tactical,dx,dy,dd);
  assert.ok(actual,'Unexpected JS fallback');for(let k=0;k<8;k++)assert.ok(Object.is(expected[k],actual[k]),JSON.stringify({frame,i,k,expected,actual:[...actual]}));comparisons++;
 }
 kernel.end();
}
const final=kernel.stats();assert.equal(final.invalidations,0);assert.ok(final.candidates>19000000);
// Dense/aliased candidate coverage cannot silently truncate its packet.
kernel.begin(grid);assert.equal(kernel.calculate(actors[0],[actors,actors,actors],70,true,true,true,1,1,1),null);kernel.end();
// Spatial changes and unavailable WASM retain the full JS reference path.
kernel.begin(grid);grid.inserts++;assert.equal(kernel.calculate(actors[0],grid.active,70,true,true,true,1,1,1),null);kernel.end();
const disabled=new SteeringKernel(systemOf,{disabled:true});disabled.begin(grid);assert.equal(disabled.calculate(actors[0],grid.active,70,true,true,true,1,1,1),null);assert.equal(disabled.ready,false);
kernel.clear();assert.equal(kernel.stats().capacity,0);assert.ok(kernel.stats().memoryBytes<131072);
// Repeated growth/shrink/reset cycles release peak-size numeric storage, and
// the bridge has no strong actor-list cache to retain destroyed ships.
for(let i=0;i<4;i++){kernel.begin(grid);assert.equal(kernel.stats().capacity,2048);kernel.end();assert.equal(kernel.grid,null);assert.equal(kernel.actorList,undefined);kernel.clear();assert.equal(kernel.stats().capacity,0);assert.ok(kernel.stats().memoryBytes<131072);}
const result={comparisons,values:comparisons*8,stats:final,fallbackPassed:true,resetPassed:true};console.log(JSON.stringify(result));
if(process.env.VF_EVIDENCE_NAME){if(!/^[\w-]+\.json$/.test(process.env.VF_EVIDENCE_NAME))throw Error('Invalid evidence name');fs.writeFileSync(new URL('./perf_evidence/'+process.env.VF_EVIDENCE_NAME,import.meta.url),JSON.stringify(result,null,2)+'\n');}
