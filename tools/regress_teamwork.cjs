// VF-057: shared observed contacts, physical interventions and saved decisions.
const assert=require('node:assert/strict'),T=require('../modular/js/17-fleet-teamwork.js'),F=require('../modular/js/15-frontline.js');
const anchor={id:7,x:8000,y:42000,system:1},sites=[anchor,{id:8,x:12000,y:42000,system:1}],ship=(id,team,x,y,extra={})=>({id,team,x,y,r:10,type:'fighter',alive:true,systemId:1,structure:1,systems:{weapons:1},d:{mass:1,sensor:1000},...extra}),sensor=s=>s.d.sensor;
const friendly=ship(1,0,8000,42000),enemy=ship(2,1,8500,42000),unseen=ship(3,1,8100,42000);friendly.target=enemy;
const empty=T.plan([friendly,unseen],0,1,anchor,sensor);assert.deepEqual(empty.contacts,[]);
const initial=T.plan([friendly,enemy,unseen],0,1,anchor,sensor);assert.deepEqual(initial.contacts,[2]);assert.equal(initial.pressure.reduce((a,b)=>a+b,0),1);
for(const extra of [{alive:false},{transit:{}},{warp:1},{systemId:2}]){
 const t=ship(4,1,8100,42000,extra),s={...friendly,target:t};assert.deepEqual(T.plan([s,t],0,1,anchor,sensor).contacts,[]);
}
friendly.d.sensor=499;assert.deepEqual(T.plan([friendly,enemy],0,1,anchor,sensor).contacts,[]);friendly.d.sensor=500;
assert.deepEqual(T.plan([friendly,enemy],0,1,anchor,sensor).contacts,[2]);friendly.d.sensor=1000;
assert.deepEqual(T.plan([{...friendly,target:ship(9,1,21000,42000)},{...ship(9,1,21000,42000)}],0,1,anchor,()=>50000).contacts,[]);
console.log('PASS Coarse proximity does not reveal enemies: only live local allied locks inside current sensors contribute, with inclusive boundary and no distant/jumping contacts');

const injured=ship(10,0,8000,42000,{r:60,type:'cruiser',structure:.45,d:{mass:240,sensor:1000}}),pursuer=ship(11,1,8500,42000,{r:50,type:'destroyer',d:{mass:144,sensor:1000}});injured.target=pursuer;pursuer.target=injured;
const healthy=ship(12,0,7900,42000),watch=ship(13,0,8100,42700),other=ship(14,1,8400,42700);watch.target=other;other.target=healthy;
const support=T.plan([injured,pursuer,healthy,watch,other],0,1,anchor,sensor);assert.deepEqual(support.supports[4],[10,11]);assert.equal(support.supports.filter(Boolean).length,1);
const context=T.targetContext(support);assert.equal(T.targetWeight(context,pursuer),.70);assert.equal(T.targetWeight(context,other),1);
assert.equal(T.targetWeight(context,{...pursuer,target:healthy}),1);assert.equal(T.targetWeight(context,{...pursuer,target:{...injured,alive:false}}),1);
assert.equal(T.targetWeight(context,{...pursuer,target:{...injured,structure:.9}}),1);assert.equal(T.targetWeight(context,{...pursuer,target:{...injured,structure:.9,retreating:true}}),.70);
assert.deepEqual(support,T.plan([other,watch,healthy,pursuer,injured],0,1,anchor,sensor));
console.log('PASS Damaged capitals request intervention against an observed actual pursuer; soft target preference expires for healthy, dead or different allies and never changes hull state');

const keys=['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra',null],expandedKeys=['stormglass','loom','inertial'],allKeys=keys.concat(expandedKeys),originalRandom=Math.random;
Math.random=()=>{throw Error('Teamwork must not consume RNG');};
try{
 for(const key of allKeys)for(const team of [0,1]){
  const sign=team?-1:1,own=ship(101,team,8000,42000,{r:60,type:'cruiser',structure:.45,d:{mass:240,sensor:1000}}),foe=ship(102,1-team,8000+sign*500,42000,{r:60,type:'cruiser',d:{mass:240,sensor:1000}});
  own.target=foe;foe.target=own;const plan=T.plan([own,foe],team,1,anchor,sensor),seen=new Set(),supportCount=[0,0],before=JSON.stringify(plan);
  for(let w=0;w<300;w++){
   const s=ship(1000+w*12,team,8000-sign*4000,42000,{group:{id:w}}),d=T.decision(s,plan,key,anchor);
   assert.ok(d&&d.targetId===foe.id);assert.ok(['support','reserve'].includes(d.kind));assert.equal(d.kind==='support',d.allyId===own.id);seen.add(d.lane);supportCount[0]+=d.kind==='support';
   assert.deepEqual(d,T.decision({...s,id:s.id+4},plan,key,anchor));
   const base=F.approach(s,foe,anchor,key),g=T.approach(s,foe,base,d);assert.equal(g.stop,false);assert.ok((g.x-s.x)*sign>0);assert.ok([g.x,g.y].every(Number.isFinite));
   const close=ship(s.id,team,foe.x-sign*500,foe.y,{group:s.group}),closeBase=F.approach(close,foe,anchor,key);assert.deepEqual(T.approach(close,foe,closeBase,d),closeBase);
   const zero={...s,x:foe.x,y:foe.y};assert.deepEqual(T.approach(zero,foe,{x:foe.x,y:foe.y,stop:false},d),{x:foe.x,y:foe.y,stop:false});
   const capital={...s,r:60,type:'cruiser'};supportCount[1]+=T.decision(capital,plan,key,anchor).kind==='support';
   const atFront={...s,x:anchor.x};assert.ok(['support','breach'].includes(T.decision(atFront,plan,key,anchor).kind));
  }
  assert.ok(seen.size>1);assert.ok(supportCount[0]>0&&supportCount[1]>supportCount[0]);assert.equal(JSON.stringify(plan),before);assert.equal(T.decision(own,empty,key,anchor),null);
 }
}finally{Math.random=originalRandom;}
assert.equal(T.profile('__proto__'),T.profile(null));assert.ok(allKeys.every(key=>Object.isFrozen(T.profile(key))));
console.log('PASS All nineteen factions and generic fleets dispatch rear wings, exploit multiple lanes and intervene physically on both sides without parking fighters, mutation, RNG or close-range detours');

// A crowded center leaves neighboring approach gaps. Breach decisions exploit
// them; reserve decisions preferentially reinforce the pressured center.
const crowd=[];for(let i=0;i<100;i++){const a=ship(10000+i,0,8000,42000),e=ship(20000+i,1,8500,42000);a.target=e;crowd.push(a,e);}
const gapPlan=T.plan(crowd,0,1,anchor,sensor),gapCounts=[0,0];
for(let w=0;w<1000;w++){
 const front=ship(30000+w*12,0,8000,42000,{group:{id:w}}),rear={...front,x:4000};
 gapCounts[0]+=T.decision(front,gapPlan,'militia',anchor).lane!==4;gapCounts[1]+=T.decision(rear,gapPlan,'militia',anchor).lane===4;
}
assert.ok(gapCounts[0]>850);assert.ok(gapCounts[1]>300);
for(let w=0;w<100;w++){
 const a=ship(w*36+1,0,4000,42000,{group:{id:w*3}}),b={...a,group:{id:w*3+1}},c={...a,group:{id:w*3+2}};assert.deepEqual(T.decision(a,gapPlan,'machine',anchor),T.decision(b,gapPlan,'machine',anchor));assert.deepEqual(T.decision(a,gapPlan,'machine',anchor),T.decision(c,gapPlan,'machine',anchor));
 const v={...a,group:{id:w*2}},pair={...a,group:{id:w*2+1}};assert.deepEqual(T.decision(v,gapPlan,'veyra',anchor),T.decision(pair,gapPlan,'veyra',anchor));
}
console.log('PASS Pressured fronts receive reserves while committed wings exploit adjacent gaps; Machine cells and Veyra pairs retain coordinated decisions');

// The expansion has its own actual fleet decisions, rather than a renamed
// generic profile: isolated relays, cutter flank crossings and stable trios.
const newCounts={};for(const key of expandedKeys){assert.notEqual(T.profile(key),T.profile(null));const count={left:0,right:0,center:0,support:0,different:0};
 for(let w=0;w<1200;w++){const front=ship(31000+w*12,0,8000,42000,{group:{id:w}}),d=T.decision(front,gapPlan,key,anchor),generic=T.decision(front,gapPlan,null,anchor);count.left+=d.lane<4;count.right+=d.lane>4;count.center+=d.lane===4;count.different+=JSON.stringify(d)!==JSON.stringify(generic);count.support+=T.decision({...front,r:60,type:'cruiser'},support,key,anchor).kind==='support';
  assert.ok(gapPlan.contacts.includes(d.targetId));const base=F.approach(front,crowd.find(s=>s.id===d.targetId),anchor,key),approach=T.approach(front,crowd.find(s=>s.id===d.targetId),base,d);assert.ok([approach.x,approach.y].every(Number.isFinite));assert.equal(approach.stop,false);
 }
 assert.ok(count.left>350&&count.right>350,key+' must exploit both observable flanks');assert.ok(count.different>0,key+' must not fall back to generic decisions');newCounts[key]=count;
}
assert.ok(newCounts.loom.center<newCounts.stormglass.center);assert.ok(newCounts.inertial.center>newCounts.stormglass.center);
assert.ok(newCounts.inertial.support>newCounts.stormglass.support&&newCounts.stormglass.support>newCounts.loom.support);
for(let w=0;w<100;w++){const a=ship(w*36+1,0,8000,42000,{group:{id:w*3}}),b={...a,group:{id:w*3+1}},c={...a,group:{id:w*3+2}};assert.deepEqual(T.decision(a,gapPlan,'inertial',anchor),T.decision(b,gapPlan,'inertial',anchor));assert.deepEqual(T.decision(a,gapPlan,'inertial',anchor),T.decision(c,gapPlan,'inertial',anchor));}
assert.notDeepEqual(T.profile('stormglass'),T.profile('loom'));assert.notDeepEqual(T.profile('loom'),T.profile('inertial'));
console.log('PASS New factions use distinct observed-contact decisions: capacitor gaps, cutter crossing flanks and stable counterweight relief trios');

const many=[];for(let i=0;i<10017;i++){const a=ship(40000+i,0,8000,42000),e=ship(80000+i,1,8500,42000);a.target=e;many.push(a,e);}
const full=T.plan(many,0,1,anchor,sensor),saved={frame:17,plans:[['0:7',full],['1:8',{...empty,team:1,site:8}]]};
assert.equal(full.contacts.length,10017);assert.ok(T.validOrders(saved,209,sites));assert.ok(T.validOrders(null,209,sites));assert.ok(T.validOrders({frame:0,plans:[]},0,sites));
const clone=()=>JSON.parse(JSON.stringify(saved));
for(const mutate of [s=>s.frame=18,s=>s.frame=-1,s=>s.plans.push(s.plans[0]),s=>s.plans[0][0]='2:7',s=>s.plans[0][1].team=1,s=>s.plans[0][1].system=2,s=>s.plans[0][1].site=8,s=>s.plans[0][1].contacts.push(s.plans[0][1].contacts[0]),s=>s.plans[0][1].contacts[0]=-1,s=>s.plans[0][1].lanes[4].pop(),s=>s.plans[0][1].lanes[4].push(s.plans[0][1].lanes[4][0]),s=>s.plans[0][1].pressure[4]=Infinity,s=>s.plans[0][1].pressure[4]=1e308,s=>s.plans[0][1].friendly[0]=-1,s=>s.plans[0][1].supports[4]=[1,9999999],s=>s.plans[0][1].supports[4]=[s.plans[0][1].contacts[0],s.plans[0][1].contacts[1]]]){const bad=clone();mutate(bad);assert.equal(T.validOrders(bad,209,sites),false);}
const supportSave={frame:17,plans:[['0:7',support]]};assert.ok(T.validOrders(supportSave,209,sites));const restored=JSON.parse(JSON.stringify(supportSave));
for(const key of allKeys)for(let w=0;w<100;w++){const s=ship(w*12+1,0,4000,42000,{group:{id:w}});assert.deepEqual(T.decision(s,support,key,anchor),T.decision(s,restored.plans[0][1],key,anchor));}
console.log('PASS Portable teamwork memory retains 10017 contacts, all pressure and empty plans, validates team/site/system context and reproduces decisions after roundtrip');

// Freeze decisions from the pre-cache implementation. Derived caches must
// reduce repeated work without changing a single selected lane or contact.
const decisionDigest=require('node:crypto').createHash('sha256');
for(const key of keys)for(let w=0;w<2000;w++)for(const r of [10,60])for(const x of [4000,8000]){
 const s=ship(w*12+1,0,x,42000,{r,group:{id:w}});
 decisionDigest.update(JSON.stringify(T.decision(s,T.plan([injured,pursuer],0,1,anchor,sensor),key,anchor))+'\n');
}
assert.equal(decisionDigest.digest('hex'),'1fb6d23208a73ead7d70f6e26e7da57a60383132809d4ab1e9c1ed7ce6a60578');
assert.equal(T.targetContext(support),T.targetContext(support));assert.notEqual(T.targetContext(support),T.targetContext(restored.plans[0][1]));
console.log('PASS Recreated derived contexts preserve 136000 pre-cache decisions exactly without serializing Map state or rescanning contacts per ship');
