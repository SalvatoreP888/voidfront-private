// VF-055: navigation eligibility, two-sided approaches and saved AI decisions.
const assert=require('node:assert/strict'),F=require('../modular/js/15-frontline.js');
const anchor={id:7,x:0,y:0,r:155},ship=(id,team,x,y,extra={})=>({id,team,x,y,r:10,alive:true,systemId:1,...extra});
const own=ship(1,0,0,0),foe=ship(2,1,8000,0),fleet=[own,foe];
for(const extra of [{alive:false},{transit:{}},{warp:1},{systemId:2}])assert.equal(F.select([ship(3,1,10,0,extra),...fleet],0,1,anchor),foe);
assert.equal(F.select([own,ship(3,1,12001,0)],0,1,anchor),null);
assert.equal(F.select([ship(5,1,50,0),ship(4,1,50,0)],0,1,anchor).id,4);
assert.equal(F.select([ship(5,1,50,0),ship(4,1,60,0,{r:50})],0,1,anchor).id,4);
console.log('PASS Strategic contacts exclude dead, friendly, jumping, distant and other-system ships; capital bias and stable ties');
for(const team of [0,1]){
 const points=[],target=ship(999,1-team,team?-8000:8000,0),before=JSON.stringify(target);
 for(let id=1;id<=1000;id++){
  const s=ship(id,team,0,0),g=F.advance(s,target);points.push(g);
  assert.equal(g.stop,false);assert.ok((g.x-s.x)*(target.x-s.x)+(g.y-s.y)*(target.y-s.y)>0);
  assert.ok(Math.abs(g.y)<421);assert.deepEqual(g,F.advance(s,target));
  const near=F.advance(s,{...target,x:team?-100:100});assert.ok(Math.abs(near.y)<18);
  const a=F.patrol(s,anchor,0),b=F.patrol(s,anchor,30);assert.equal(a.stop,false);assert.notDeepEqual(a,b);
 }
 assert.equal(new Set(points.map(p=>p.x+','+p.y)).size,1000);assert.equal(JSON.stringify(target),before);
 for(const r of [10,40,100,200,420]){
  const g=F.capture(ship(3,team,0,0,{r}),anchor);assert.ok(Math.hypot(g.x,g.y)<1000);assert.ok(Math.hypot(g.x,g.y)>r+anchor.r);assert.ok(g.stop);
 }
}
console.log('PASS 2000 distinct forward lanes on both sides fade into sensor range; individual moving patrols and physical capture clearance');
const state={frame:17,targets:[['0:7',99],['1:8',0]]};
assert.ok(F.validOrders(state,209,[7,8]));assert.ok(F.validOrders(null,209,[7,8]));
for(const bad of [{...state,frame:18},{...state,frame:-1},{...state,targets:[['0:7',99],['0:7',0]]},{...state,targets:[['2:7',9]]},{...state,targets:[['0:9',9]]},{...state,targets:[['0:7',-1]]},{...state,targets:[['0:7',.5]]},{...state,targets:[]}]){
 if(bad.targets?.length===0){assert.ok(F.validOrders(bad,209,[7,8]));continue;}
 assert.equal(F.validOrders(bad,209,[7,8]),false);
}
console.log('PASS Committed navigation memory accepts empty contacts and rejects future frames, duplicates, invalid sites, sides and IDs');

// VF-056 remains additive: its new plans cannot change the legacy API above.
assert.equal(F.VERSION,'frontline-v1');assert.equal(F.DOCTRINE_VERSION,'doctrine-v1');
const contacts=Array.from({length:10017},(_,i)=>ship(i+10,1,8000+(i%20),i%100,{r:i%7===0?60:10}));
const candidates=[...contacts,own,ship(20000,1,1,1,{alive:false}),ship(20001,1,1,1,{transit:{}}),ship(20002,1,1,1,{warp:1}),ship(20003,1,1,1,{systemId:2}),ship(20004,1,12001,0)];
const beforePlan=JSON.stringify(candidates),random=Math.random;Math.random=()=>{throw Error('Navigation must not consume RNG');};
try{
 const ids=F.plan(candidates,0,1,anchor);
 assert.equal(ids.length,10017);assert.equal(new Set(ids).size,10017);
 assert.deepEqual(ids,F.plan(candidates.slice().reverse(),0,1,anchor));assert.equal(JSON.stringify(candidates),beforePlan);
 assert.deepEqual(F.plan([ship(5,1,50,0),ship(4,1,50,0)],0,1,anchor),[4,5]);
 assert.equal(F.plan([ship(5,1,50,0),ship(4,1,60,0,{r:50})],0,1,anchor)[0],4);
 assert.deepEqual(F.plan([own],0,1,anchor),[]);
 const keys=['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra',null];
 for(const key of keys){
  const picked=new Set(),lanes=[new Set(),new Set()],target=ship(50000,1,8000,0,{r:80});
  assert.ok(Object.isFrozen(F.doctrine(key)));
  for(let w=0;w<160;w++){
   const s=ship(w*12+1,0,0,0,{group:{id:w}}),g=F.approach(s,target,anchor,key),id=F.assignment(s,ids,key);
   assert.ok(ids.includes(id));picked.add(id);assert.equal(g.stop,false);
   assert.ok(g.x>0);assert.ok([g.x,g.y].every(Number.isFinite));lanes[g.y>0?1:0].add(g.y);
   assert.deepEqual(g,F.approach(s,target,anchor,key));
   assert.equal(id,F.assignment({...s,id:s.id+5},ids,key));
   assert.equal(F.assignment(s,[],key),0);
   assert.deepEqual(F.approach(s,{...target,x:600,y:0},anchor,key),{x:600,y:0,stop:false});
   assert.deepEqual(F.approach(s,{...target,x:0,y:0},anchor,key),{x:0,y:0,stop:false});
   const weight=F.targetWeight(s,target,key);assert.ok(weight>=.8&&weight<=1.08);
   assert.equal(weight,F.targetWeight({...s,id:s.id+5},target,key));
   for(const team of [0,1]){
    const c=F.combatPosition({...s,team},target,900,key);
    if(F.doctrine(key).kind==='broadside'){assert.equal(c,null);continue;}
    assert.ok(c.stop);assert.ok(Math.abs(Math.hypot(c.x-target.x,c.y-target.y)-900)<1e-9);
    assert.ok(team?c.x>target.x:c.x<target.x);
    assert.deepEqual(c,F.combatPosition({...s,team},target,900,key));
   }
  }
  assert.ok(picked.size>40,'Many independent contacts '+key);
  assert.ok(lanes[0].size>20&&lanes[1].size>20,'Approaches use both flanks '+key);
 }
 for(const key of ['unrecognized','__proto__','toString'])assert.equal(F.doctrine(key),F.doctrine(null));
 for(let w=0;w<50;w++){
  const a=ship(1000+w*36,0,0,0,{group:{id:w*3}}),b={...a,id:a.id+12,group:{id:w*3+1}},c={...a,id:a.id+24,group:{id:w*3+2}};
  assert.equal(F.assignment(a,ids,'machine'),F.assignment(b,ids,'machine'));assert.equal(F.assignment(a,ids,'machine'),F.assignment(c,ids,'machine'));
  assert.equal(F.targetWeight(a,foe,'machine'),F.targetWeight(b,foe,'machine'));
 }
 for(let w=0;w<50;w++){
  const a=ship(2000+w*24,0,0,0,{group:{id:w*2}}),b={...a,id:a.id+12,group:{id:w*2+1}},target=ship(99999,1,8000,0);
  assert.equal(F.assignment(a,ids,'veyra'),F.assignment(b,ids,'veyra'));
  assert.ok(F.approach(a,target,anchor,'veyra').y<0);assert.ok(F.approach(b,target,anchor,'veyra').y>0);
 }
 assert.ok(F.approach(ship(1,0,0,0,{group:{id:1}}),foe,anchor,'militia').y>600);
 assert.ok(F.approach(ship(2,0,0,0,{group:{id:2}}),foe,anchor,'militia').y< -600);
}finally{Math.random=random;}
console.log('PASS Uncapped permutation-independent plans preserve every eligible contact; 17 profiles use deterministic wing targets, bilateral forward lanes, close convergence and real range circles without RNG');
console.log('PASS Machine three-wing cells focus independently, Veyra paired wings converge from opposite flanks, Militia disperses and broadside factions retain original battery geometry');

const plans={frame:17,plans:[['0:7',contacts.map(s=>s.id)],['1:8',[]]]};
assert.ok(F.validPlans(null,209,[7,8]));assert.ok(F.validPlans(plans,209,[7,8]));assert.ok(F.validPlans({frame:0,plans:[]},0,[7,8]));
for(const bad of [undefined,{}, {...plans,frame:18},{...plans,frame:-1},{...plans,plans:[['0:7',[1]],['0:7',[2]]]},{...plans,plans:[['0:7',[1,1]]]},{...plans,plans:[['0:7',[0]]]},{...plans,plans:[['0:7',[-1]]]},{...plans,plans:[['0:7',[.5]]]},{...plans,plans:[['0:7',[Number.MAX_SAFE_INTEGER+1]]]},{...plans,plans:[['2:7',[1]]]},{...plans,plans:[['0:9',[1]]]},{...plans,plans:[['0:07',[1]]]},{...plans,plans:[['0:7',1]]}])assert.equal(F.validPlans(bad,209,[7,8]),false);
console.log('PASS Doctrine memory preserves 10017 chosen contacts and empty plans, rejects future/duplicate/malformed orders without a count cap');

// Captured from the complete pre-hoist implementation: preserve every Float64
// preference, including focus cells and paired wings, rather than only bounds.
const weightKeys=['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra',null];
const weightDigest=require('node:crypto').createHash('sha256'),weightBytes=Buffer.allocUnsafe(8);
for(const key of weightKeys)for(let w=0;w<160;w++){
 const s=ship(w*12+1,0,0,0,{group:{id:w}}),context=F.targetContext(s,key),before=JSON.stringify(context);
 for(let t=1;t<=100;t++){
  const target=ship(t*37,1,100,0),weight=F.contactWeight(context,target);
  assert.equal(weight,F.targetWeight(s,target,key));weightBytes.writeDoubleLE(weight,0);weightDigest.update(weightBytes);
 }
 assert.equal(JSON.stringify(context),before);
}
assert.equal(weightDigest.digest('hex'),'4ae98d9fb9a257569924b785face8eb2733ef50d3c3d2db9400ac7d430fda5d3');
for(const key of weightKeys)for(let id=1;id<49;id++){
 const s=ship(id,0,0,0),target=ship(id*19,1,100,0);
 assert.equal(F.contactWeight(F.targetContext(s,key),target),F.targetWeight(s,target,key));
}
console.log('PASS One-context targeting preserves 272000 pre-hoist Float64 weights exactly across every faction and wing, plus solo cohorts');
