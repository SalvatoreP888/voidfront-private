'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process'),{buildSync}=require('esbuild');
const {legacyGrid}=require('./spatial_source_contract.cjs'),V2=require('../modular/js/06-v2-core.js'),baseline='d8e182864d99eb4d346e026bb36c24e2f09bba41';
const legacy=execFileSync('git',['show',baseline+':engine/simulation/kernel.js'],{encoding:'utf8',maxBuffer:4*1024*1024}),body=legacyGrid(legacy).source,moduleRecord={exports:{}};
const compiled=buildSync({entryPoints:['engine/spatial/ordered-grid.ts'],bundle:true,write:false,format:'cjs',platform:'node',target:'es2022'}).outputFiles[0].text;new Function('module','exports',compiled)(moduleRecord,moduleRecord.exports);
const flag={queryCache:false},calls=[0,0],ports=calls.map((_,i)=>({gridNear(...args){calls[i]++;return V2.gridNear(...args);}}));
const Old=new Function('v2Engine','V2Core',body+';return Grid;')(flag,ports[0]),Next=moduleRecord.exports.createOrderedGridClass(flag,ports[1]),a=new Old(220),b=new Next(220);
assert.equal(Next.name,Old.name);assert.deepEqual(Object.keys(b),Object.keys(a));assert.deepEqual(Object.getOwnPropertyNames(Next.prototype),Object.getOwnPropertyNames(Old.prototype));
let seed=93093,queries=0,prunes=0,cacheClears=0;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),hash=crypto.createHash('sha256');
const actors=Array.from({length:1024},(_,id)=>({id,x:0,y:0,r:id%19===0?Infinity:id%23===0?NaN:(id%17)*3.125,alive:id%29!==0,transit:id%31===0?{}:null}));
const list=items=>items.map(q=>q.id),fingerprint=g=>({keys:Object.keys(g),builds:g.builds,inserts:g.inserts,maxOccupancy:g.maxOccupancy,lastCandidates:g.lastCandidates,totalCandidates:g.totalCandidates,cells:[...g.cells].map(([key,bucket])=>[key,bucket.maxHull,list(bucket)]),active:g.active.map(bucket=>[bucket.maxHull,list(bucket)]),cache:g.v2Cache?{sameCells:g.v2Cache.cells===g.cells,records:[...g.v2Cache.records].map(([key,r])=>[key,r.x0,r.x1,r.y0,r.y1,r.build,r.insert,r.buckets.map(list)])}:null});
const equal=()=>assert.deepEqual(fingerprint(b),fingerprint(a));
function query(method,args,out){const left=[],right=[];if(out){left.push(out);right.push(out);}const x=a[method](...args,left),y=b[method](...args,right);assert.equal(x,left);assert.equal(y,right);if(method==='nearBuckets'){assert.deepEqual(y.map(list),x.map(list));for(const bucket of y)assert([...b.cells.values()].includes(bucket)||flag.queryCache&&args[2]>=440,'Bucket views must retain the original ownership.');hash.update(JSON.stringify(y.map(list)));}else{assert.deepEqual(y,x);hash.update(JSON.stringify(list(y)));}equal();queries++;}
for(let frame=0;frame<160;frame++){
 flag.queryCache=frame%3!==0;const origin=frame*100000;
 for(const q of actors){q.x=origin+((q.id%32)-16)*31.25+(frame%5)*.125;q.y=((q.id/32|0)-16)*27.5;}
 const oldCells=a.cells;a.build(actors);b.build(actors);if(a.cells!==oldCells)prunes++;equal();
 // Duplicate insertion, dead/transit exclusion and changed membership order remain observable.
 for(const index of [3,29,31,7]){a.insert(actors[index]);b.insert(actors[index]);}equal();
 for(let i=0;i<8;i++){
  const x=origin+(random()-.5)*1400,y=(random()-.5)*1400,r=[0,219.999,220,439.999,440,660,-1,100][i];
  query('near',[x,y,r],actors[0]);query('near',[x,y,r]);query('nearHull',[x,y,Math.max(0,r),[0,8,1.25,-2][i%4]]);query('nearBuckets',[x,y,r]);
 }
}
assert(prunes>0,'The differential must cross abandoned-bucket pruning.');assert(calls[0]>0);assert.equal(calls[1],calls[0]);
// Unknown/invalid bucket radius metadata retains conservative behavior.
flag.queryCache=false;const extra={id:2000,x:0,y:0,r:30};a.cells.set(0,[extra]);b.cells.set(0,[extra]);query('nearHull',[0,0,220,8]);a.cells.get(0).maxHull=NaN;b.cells.get(0).maxHull=NaN;query('nearHull',[0,0,220,8]);
// A direct cached query cannot return data from colliding bounds or an older build/insert.
a.build([extra]);b.build([extra]);flag.queryCache=true;const far={id:2001,x:2**32*220,y:0,r:1};a.insert(far);b.insert(far);
for(let i=0;i<4;i++){query('near',[0,0,440]);query('near',[far.x,0,440]);}
for(let i=0;i<4100;i++){const before=a.v2Cache?.records.size||0;query('near',[i*440,0,440]);if((a.v2Cache?.records.size||0)<before)cacheClears++;}
assert(cacheClears>0&&a.v2Cache.records.size<=4096);a.build([]);b.build([]);query('near',[0,0,440]);a.insert(extra);b.insert(extra);query('near',[0,0,440]);
const report={complete:true,baseline,sourceSHA256:crypto.createHash('sha256').update(fs.readFileSync('engine/spatial/ordered-grid.ts')).digest('hex'),actors:actors.length,frames:160,queries,prunes,cacheClears,cachedQueryCalls:calls[0],candidateOrderSHA256:hash.digest('hex'),scope:'Exact ordered candidates/identities, counters, bucket ownership and cache invalidation; not performance or FPS evidence'};
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf093/grid-unit';fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/ordered-grid.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
