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
