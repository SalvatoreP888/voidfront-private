// VF-054: physical saucer contracts and frozen VF-053 ship fidelity.
const assert=require('node:assert/strict'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const C=require('../modular/js/10-component-core.js'),A=require('../modular/js/07-v2-assets.js'),V=require('../modular/js/14-veyra.js');
const reference='708066d6b377f99e7ce08312dbcd62a113902bcb';
function frozen(file){const box={module:{exports:{}}};vm.runInNewContext(execFileSync('git',['show',reference+':modular/js/'+file],{encoding:'utf8'}),box);return box.module.exports;}
const oldC=frozen('10-component-core.js'),oldA=frozen('07-v2-assets.js');
const plain=value=>JSON.parse(JSON.stringify(value,(_,v)=>ArrayBuffer.isView(v)?Array.from(v):v));
let checks=0,retained=0;function check(name,fn){fn();checks++;console.log('PASS '+name);}
for(const [f,design]of Object.entries(oldA.designs))for(const type of design.allowed){
 const old=oldC.preset(f,type,oldA),bp=C.preset(f,type,A);retained++;
 check('Frozen '+f+'/'+type+' blueprint, outputs and physical grid unchanged',()=>{
  assert.deepEqual(plain(bp),plain(old));assert.deepEqual(plain(C.outputs(bp)),plain(oldC.outputs(old)));
  assert.deepEqual(plain(C.compile(bp)),plain(oldC.compile(old)));
  assert.deepEqual(bp.parts.map(p=>C.appearance(p,f,false,bp)),plain(old.parts.map(p=>oldC.appearance(p,f,false,old))));
 });
}
check('All 138 existing faction/class designs retained',()=>assert.equal(retained,138));
check('Three new physical, power-fed editable weapon families',()=>{
 for(const kind of ['lens','convergence','pulse']){assert.equal(C.catalog[kind].group,'Weapons');assert.ok(C.catalog[kind].power>0&&C.weapons[kind].energy>0&&C.weapons[kind].energyOnly);}
 assert.equal(C.weapons.lens.pellets,2);assert.equal(C.weapons.convergence.pellets,3);assert.ok(C.weapons.convergence.charge>C.weapons.lens.charge);assert.ok(C.weapons.convergence.capital&&C.weapons.pulse.screen);
});
C.setPalette('veyra',V.profile.palette,V.art,V.names);
for(const type of V.classes){const bp=C.preset('veyra',type,A),out=C.outputs(bp),report=C.analyze(bp);
 check('Veyra '+type+' is a connected, powered, painted V3 disc',()=>{
  assert.ok(report.valid&&report.components===1&&bp.width===bp.height);assert.equal(bp.name,V.names[type]);assert.equal(out.power,1);
  assert.ok(out.bridge>0&&out.core>0&&out.warp>0&&out.thrust>0);assert.equal(bp.parts.filter(p=>p.kind==='maneuver').length,4);
  assert.ok(bp.parts.some(p=>C.weapons[p.kind]?.saucer));assert.ok(!bp.parts.some(p=>['cannon','railgun','missile','flak','laser'].includes(p.kind)));
  const paint=bp.parts.map(p=>C.appearance(p,'veyra',false,bp).cover);assert.ok(paint.includes(V.art.trim)&&paint.includes(V.art.accent));
  if(type==='carrier')assert.equal(bp.parts.filter(p=>p.kind==='hangar').length,2);
  if(['battleship','flagship'].includes(type))assert.ok(bp.parts.some(p=>p.kind==='convergence'));
 });
}
check('Paired discs fan apart and both converge on a physical target lane',()=>{
 const target={x:1100,y:0,vx:0,vy:0,alive:true,team:1,warp:0};let widest=0;
 const distances=[-1,1].map(side=>{const p={x:0,y:0,vx:Math.cos(side*.32)*450,vy:Math.sin(side*.32)*450,team:0,age:0,orbitSide:side,discTurn:1,discFanLife:2.1,discGuideLife:8};let closest=Infinity;
  for(let i=0;i<360;i++){const before={...p},change=V.guide(p,target,1/60);assert.deepEqual(p,before);if(change){assert.ok(Math.abs(Math.hypot(change.vx,change.vy)-450)<1e-9);const delta=Math.atan2(Math.sin(change.angle-Math.atan2(p.vy,p.vx)),Math.cos(change.angle-Math.atan2(p.vy,p.vx)));assert.ok(Math.abs(delta)<=p.discTurn/60+1e-12);p.vx=change.vx;p.vy=change.vy;}p.x+=p.vx/60;p.y+=p.vy/60;p.age+=1/60;closest=Math.min(closest,Math.hypot(p.x-target.x,p.y-target.y));widest=Math.max(widest,Math.abs(p.y));}return closest;
 });assert.ok(widest>15,JSON.stringify({widest,distances}));assert.ok(distances.every(d=>d<12),JSON.stringify(distances));
});
check('Guidance drops friendly, destroyed, warping and expired locks without retargeting',()=>{
 const p={x:0,y:0,vx:450,vy:0,team:0,age:1,orbitSide:1,discTurn:1,discFanLife:2,discGuideLife:8},t={x:1000,y:100,vx:20,vy:0,alive:true,team:1,warp:0};
 assert.ok(V.guide(p,t,1/60));for(const change of [{team:0},{alive:false},{warp:1},{transit:{}}])assert.equal(V.guide(p,{...t,...change},1/60),null);assert.equal(V.guide({...p,age:9},t,1/60),null);assert.equal(V.guide(p,null,1/60),null);
});
check('Distance-aware lens fans converge on narrow close-range hulls',()=>{
 for(const range of [150,350,650,1100])for(const side of [-1,1]){const speed=330,pattern=V.launchPattern(C.weapons.lens,range,speed),target={x:range,y:0,vx:0,vy:0,alive:true,team:1,warp:0},p={x:0,y:0,vx:Math.cos(side*pattern.fan)*speed,vy:Math.sin(side*pattern.fan)*speed,team:0,age:0,orbitSide:side,discTurn:pattern.turn,discFanLife:pattern.fanLife,discGuideLife:pattern.guideLife};let closest=Infinity;
  for(let i=0;i<360;i++){const change=V.guide(p,target,1/60);if(change){p.vx=change.vx;p.vy=change.vy;}p.x+=p.vx/60;p.y+=p.vy/60;p.age+=1/60;closest=Math.min(closest,Math.hypot(p.x-range,p.y));}assert.ok(closest<6,JSON.stringify({range,side,closest}));
 }
});
check('Saucer definitions are cached immutable clones',()=>{const base={label:'old',hp:100,v:50,a:20,turn:1,sensor:500},before={...base},d=V.definition(base,'fighter');assert.deepEqual(base,before);assert.ok(Object.isFrozen(d));assert.equal(d,V.definition(base,'fighter'));assert.equal(d.label,V.names.fighter);});
console.log('Veyra pure contracts: '+checks+' passed, 0 failed; frozen reference '+reference);
