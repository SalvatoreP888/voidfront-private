// Ordered specialist references, including retired aliases; independent codec gate.
const assert=require('node:assert/strict'),codec=require('../modular/js/05-save-codec.js');
const model={nx:2,ny:2,nz:1,cs:2,plane:4,count:4,totalHP:1020,version:0,team:0,type:'cruiser',mat:new Uint8Array(4).fill(1),hp:new Uint8Array(4).fill(255),role:new Uint8Array(4),top:new Int8Array(4),guns:[]};
const ship={id:1,type:'cruiser',team:0,alive:true,model,d:{hp:100,mass:10},x:1,y:2,vx:0,vy:0,hp:100};
const round=(id,field)=>({x:id,y:id,vx:Math.PI,vy:-Math.PI,damage:15,team:1,_gen:3,_impactId:id,kind:field==='biter'?'biter':'ramdrone',fuse:Infinity,[field]:{id,angle:.1,target:ship}});
const b1=round(10,'biter'),b2=round(11,'biter'),b3=round(12,'biter'),drone=round(13,'ramDrone'),removed=round(14,'biter'),retired=round(15,'ramDrone');
removed._gone=true;removed.biter.ended=true;retired._intercepted=true;retired._goneTick=.5;
ship.arsenal={scan:0,nearby:[],mounts:[{target:removed,targetType:'round',targetGen:3}]};
const world={ships:[ship],rounds:[b1,b2,b3,drone],groups:[],wrecks:[],chips:[],sites:[],bodies:[],rocks:[],statics:[],pending:[],sim:1,tick:60};
const runtime={version:1,pool:[[3,14]],retired:[[3,15,.5]],created:6,reused:0,cap:100,nextImpactProjId:16};
const registries={biters:[b1,removed,b3,b2],ramDrones:[drone,retired]};
const aux={rng:1,idNext:2,runtime,roundObjects:{pool:[removed],retired:[retired],...registries}};
const doc=codec.captureCompact(world,aux),encoded=codec.encode(doc);
assert.deepEqual(doc.runtime.specialists,{version:1,biters:[[0,0],[1,0],[0,2],[0,1]],ramDrones:[[0,3],[1,1]]});
assert.equal(doc.retainedRounds.length,2);assert.deepEqual(doc.runtime.poolReferences,[[0,0]]);assert.deepEqual(doc.runtime.retiredReferences,[[0,1]]);
const restored={...world,ships:[],rounds:[],groups:[],wrecks:[]};let ordered,pooled,retiredRound;
codec.apply(codec.decode(encoded),restored,{def:()=>({hp:100,mass:10}),access:{setScalars(){},setRuntime(rt,retained,active){ordered=Object.fromEntries(['biters','ramDrones'].map(name=>[name,rt.specialists[name].map(ref=>(ref[0]===0?active:retained)[ref[1]])]));pooled=retained[rt.poolReferences[0][1]];retiredRound=retained[rt.retiredReferences[0][1]];},setExtra(){},syncShips(){},syncRoster(){},setSelected(){},clearClaims(){}}});
assert.deepEqual(ordered.biters.map(p=>p.biter.id),[10,14,12,11]);assert.equal(ordered.biters[1],pooled);assert.equal(ordered.ramDrones[1],retiredRound);assert.equal(restored.ships[0].arsenal.mounts[0].target,pooled);
assert.equal(ordered.biters[0],restored.rounds[0]);assert.equal(ordered.biters[2],restored.rounds[2]);assert.equal(restored.rounds.length,4);assert.ok(!restored.rounds.includes(pooled));assert.ok(!restored.rounds.includes(retiredRound));
const recaptured=codec.captureCompact(restored,{...aux,roundObjects:{pool:[pooled],retired:[retiredRound],...ordered}});
assert.equal(codec.encode(recaptured),encoded);
const canonical={...world,ships:[],rounds:[b1,b2,b3,drone]};
const baseAux={rng:1,idNext:2,runtime,roundObjects:{pool:[],retired:[]}};
assert.equal(codec.encode(codec.captureCompact(canonical,{...baseAux,roundObjects:{...baseAux.roundObjects,biters:[b1,b2,b3],ramDrones:[drone]}})),codec.encode(codec.captureCompact(canonical,baseAux)));
// A markerless old archive follows the existing canonical reconstruction.
const legacy=JSON.parse(encoded);delete legacy.runtime.specialists;assert.doesNotThrow(()=>codec.decode(legacy));
let checks=12;
for(const mutate of [
 d=>d.runtime.specialists.version=2,d=>d.runtime.specialists.biters=null,d=>d.runtime.specialists.extra=[],
 d=>d.runtime.specialists.biters[0]=[2,0],d=>d.runtime.specialists.biters[0]=[0,-1],d=>d.runtime.specialists.biters[0]=[0,.5],
 d=>d.runtime.specialists.biters[0]=[0,999],d=>d.runtime.specialists.biters[0]=[1,999],d=>d.runtime.specialists.biters[0]=[0,3],
 d=>d.runtime.specialists.biters.push(d.runtime.specialists.biters[0]),d=>d.runtime.specialists.biters.splice(0,1),
 d=>d.runtime.specialists.ramDrones[0]=[0,0],d=>d.schema=1,d=>d.rounds[0].biter=[],d=>d.rounds[0].kind='shell',d=>d.rounds[0].biter.id=0,
]){const bad=JSON.parse(encoded);mutate(bad);const before=codec.encode(codec.captureCompact(restored,{rng:1,idNext:2}));let mutations=0;assert.throws(()=>codec.apply(bad,restored,{access:{setScalars(){mutations++;}}}));assert.equal(mutations,0);assert.equal(codec.encode(codec.captureCompact(restored,{rng:1,idNext:2})),before);checks++;}
console.log('PASS '+checks+' specialist registry checks: exact order, retained aliases, markerless compatibility, conditional bytes, atomic corruption rejection');
