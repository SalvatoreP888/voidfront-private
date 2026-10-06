// Physical threat forecasts must include every collision-course shot. No RNG,
// projectile cap, camera dependency or mutation of the projectile is allowed.
const assert=require('node:assert/strict'),C=require('../modular/js/13-combat-refinement.js');
let seed=79321;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const shots=Array.from({length:10000},(_,i)=>({x:rng()*8000,y:rng()*8000,vx:(rng()-.5)*3600,vy:(rng()-.5)*3600,r:1+rng()*5,damage:10+rng()*600,team:i%2,source:i,age:rng(),maxAge:2+rng()*5}));
shots.push({x:4000,y:1500,vx:0,vy:1750,r:2,team:1,damage:300,source:-1,age:0,maxAge:3});
const before=JSON.stringify(shots),field=new C.ThreatField();field.build(shots);let queries=0;
for(let i=0;i<500;i++){
 const s={id:20000+i,x:rng()*8000,y:rng()*8000,vx:(rng()-.5)*220,vy:(rng()-.5)*220,r:6,team:i%2,d:{hp:90}};
 let best=null,score=Infinity;
 for(const p of shots){const h=C.threatTime(s,p);if(!h)continue;const value=h.time/(1+Math.min(3,p.damage/s.d.hp)*.15);if(value<score){score=value;best=p;}}
 assert.equal(field.nearest(s,130)?.p||null,best);queries++;
}
assert.equal(JSON.stringify(shots),before);
const s={id:1,x:4000,y:3500,vx:0,vy:0,r:6,team:0,d:{hp:90}},p=shots.at(-1),pilot={};
const incoming=C.threatTime(s,p);assert.ok(incoming);const avoid=C.evade(s,pilot,{p,...incoming},100,0,130,0);
assert.ok(avoid.active&&avoid.vx<0);assert.equal(pilot.evasions,1);
assert.ok(C.evade(s,pilot,null,100,0,130,.2).active);assert.equal(C.evade(s,pilot,null,100,0,130,.4).active,false);
assert.equal(C.threatTime({...s,team:1},p),null);assert.equal(C.threatTime(s,{...p,vy:-1750}),null);assert.equal(C.threatTime(s,{...p,maxAge:.1}),null);
field.build([]);assert.equal(field.nearest(s,130),null);
assert.ok(field.candidates<shots.length*queries*.10);
console.log(`PASS ${queries} exhaustive threat oracles over ${shots.length} rounds; immutable shots, finite lifetime, friendly/receding exclusion, committed turns, no caps`);

const A=require('../modular/js/07-v2-assets.js'),P=require('../modular/js/10-component-core.js');let designs=0;
for(const [faction,design]of Object.entries(A.designs))for(const type of design.allowed){
 const original=P.preset(faction,type,A),reinforced=C.reinforceBlueprint(original,P),old=P.analyze(original),current=P.analyze(reinforced);
 assert.ok(current.valid);assert.deepEqual(Array.from(current.cells,v=>v>=0),Array.from(old.cells,v=>v>=0));
 const functional=bp=>bp.parts.filter(p=>!['frame','armor','heavyArmor','corridor','bridge'].includes(p.kind));
 assert.deepEqual(functional(reinforced),functional(original));
 if((C.hullFactors[type]||1)>=3)assert.ok(reinforced.parts.filter(p=>p.kind==='bridge').length>=2,faction+':'+type);
 else assert.equal(reinforced,original);
 designs++;
}
console.log(`PASS ${designs} faction/component designs retain their outline and all weapon/propulsion/shield/hangar placements; capital bridges are physically redundant`);
