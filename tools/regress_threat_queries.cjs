// Compare the derived query cache with VF-055's independent ordered traversal.
// Cached membership may be shared; every threat decision must remain live.
const assert=require('node:assert/strict'),Combat=require('../modular/js/13-combat-refinement.js');
function oldNearest(s,cruise){
 if(++this.serial===4294967296){this.seen.fill(0);this.serial=1;}
 const r=s.r+6+this.radius+Math.max(cruise,Math.hypot(s.vx,s.vy))*Combat.HORIZON,c=this.cell;
 let best=null,score=Infinity;
 for(let y=Math.floor((s.y-r)/c);y<=Math.floor((s.y+r)/c);y++)for(let x=Math.floor((s.x-r)/c);x<=Math.floor((s.x+r)/c);x++){
  const bucket=this.cells.get(this.key(x,y));if(!bucket)continue;
  for(const i of bucket){if(this.seen[i]===this.serial)continue;this.seen[i]=this.serial;this.candidates++;
   const p=this.rounds[i],hit=Combat.threatTime(s,p);if(!hit)continue;
   const value=hit.time/(1+Math.min(3,(p.damage||0)/Math.max(1,s.d.hp))*.15);
   if(value<score){score=value;best={p,...hit};}
  }
 }return best;
}
let seed=79321,checks=0;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const field=new Combat.ThreatField(),reference=new Combat.ThreatField();reference.nearest=oldNearest;
const rounds=Array.from({length:1600},(_,i)=>({x:4000+(random()-.5)*5000,y:4000+(random()-.5)*5000,vx:(random()-.5)*3600,vy:(random()-.5)*3600,r:1+random()*4,blastRadius:random()*100,damage:random()*600,team:i%2,source:i,age:random(),maxAge:2+random()*4}));
function rebuild(shots){field.build(shots);reference.build(shots);assert.ok([...field.queries.values()].every(q=>q.build!==field.builds),'Every build invalidates cached membership');checks++;}
function compare(ship,cruise=130){assert.deepEqual(field.nearest(ship,cruise),reference.nearest(ship,cruise));assert.equal(field.candidates,reference.candidates);assert.equal(field.serial,reference.serial);checks++;}
rebuild(rounds);
for(let i=0;i<1600;i++)compare({id:20000+i,x:4000+(i%16)*2,y:4000+Math.floor(i/16)%16*2,vx:(i%7-3)*5,vy:(i%5-2)*5,r:6,team:i%2,d:{hp:90}},130+(i%3));
assert.ok(field.queryHits>1500,'Dense fighters reuse rectangles without caching target decisions');
const s={id:30000,x:4000,y:4000,vx:0,vy:0,r:6,team:0,d:{hp:90}},incoming={x:4000,y:3600,vx:0,vy:500,r:2,damage:300,team:1,source:1,age:0,maxAge:3};
rebuild([incoming,{...incoming,source:2},...Array.from({length:62},()=>({...incoming,_gone:true}))]);compare(s);assert.equal(field.nearest(s,130).p,incoming,'Exact ties preserve first swept-cell encounter');reference.nearest(s,130);checks++;
incoming._intercepted=true;compare(s);assert.equal(field.nearest(s,130).p.source,2);reference.nearest(s,130);checks++;
field.rounds[1].vx=900;field.rounds[1].vy=-500;compare(s);
incoming._intercepted=false;incoming.age=2.9;compare(s);
incoming.age=0;incoming.team=0;compare(s);
incoming.team=1;field.serial=reference.serial=4294967295;compare(s);assert.equal(field.serial,1);
// A capped derived cache always replays the complete traversal, without caps
// on rounds, query rectangles or decision candidates.
for(let i=0;i<4096;i++)field.queries.set(i,{x0:Infinity,x1:Infinity,y0:Infinity,y1:Infinity,indices:[]});
compare({...s,x:4150});assert.ok(field.queries.size<=4096);checks++;
compare(s);const oldRecord=[...field.queries.values()].at(-1),oldStorage=oldRecord.indices;
rebuild([{...incoming,source:99,age:0}, {...incoming,source:98,age:0},...Array.from({length:62},()=>({...incoming,_gone:true}))]);compare(s);
assert.equal(field.nearest(s,130).p.source,99);reference.nearest(s,130);checks++;
assert.ok([...field.queries.values()].includes(oldRecord),'Build changes retain the existing query record');
assert.equal(oldRecord.build,field.builds,'Retained storage contains membership recomputed for the new build');
assert.equal(oldRecord.indices,oldStorage,'Membership storage is reused, then rebuilt in the new round order');checks++;
for(const count of [1,2,8,32,63]){
 const sparse=Array.from({length:count},(_,i)=>({...incoming,source:400+i,age:0,_gone:false,x:4000+(i%4)*2}));
 rebuild(sparse);const hits=field.queryHits,misses=field.queryMisses;
 for(let i=0;i<30;i++)compare({...s,x:4000+i%4,y:4000+i%3,team:i%2});
 assert.equal(field.queryHits,hits);assert.equal(field.queryMisses,misses);checks++;
}
rebuild([]);compare(s);assert.equal(field.nearest(s,130),null);reference.nearest(s,130);checks++;
field.clear();assert.equal(field.queries.size,0);assert.equal(field.queryHits,0);assert.equal(field.queryMisses,0);checks++;
console.log(`PASS ${checks} exact ordered threat queries: dense shared rectangles, live shot mutations, equal-score order, serial overflow, bounded-cache fallback, build/clear reset`);
