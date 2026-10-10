const assert=require('node:assert/strict');
const F=require('../modular/js/20-custom-factions.js');
const C=require('../modular/js/10-component-core.js');
const A=require('../modular/js/07-v2-assets.js');
const V=require('../modular/js/21-combat-presentation.js');
let checks=0;
function check(name,fn){fn();checks++;console.log('PASS '+name);}
const faction=F.blank('Original fleet');
function entry(id,type,count=1){return{id,blueprint:C.preset('aegis',type,A),count,production:true,role:'test'};}
check('Empty factions have independent legal identities and no inherited ships',()=>{
 assert.deepEqual(F.validate(faction,C).roster,[]);assert.match(faction.id,F.idPattern);
 assert.equal(new Set(Array.from({length:1000},()=>F.newId())).size,1000);
});
faction.roster=[entry('escort','frigate',2),entry('variant','frigate',0),entry('launch','fighter',0)];faction.launch='launch';
check('Portable packages retain multiple variants, counts, roles and assigned launch craft',()=>{
 const decoded=F.decode(JSON.stringify(faction),C);assert.equal(decoded.roster.length,3);
 assert.ok(decoded.roster.every(r=>r.blueprint.faction===faction.id));
 assert.equal(F.resolve(decoded,'fighter').id,'launch');assert.equal(F.resolve(decoded,'frigate').id,'escort');
 assert.equal(F.resolve(decoded,'battleship'),null);assert.equal(F.metadata(decoded).fighterWave,0);
});
check('Malformed identities, duplicate entries, missing launch designs and unsupported versions reject',()=>{
 for(const patch of [{id:'aegis'},{version:99},{launch:'absent'},{launch:'escort'},{period:0},{roster:[entry('same','fighter'),entry('same','fighter')]}])assert.throws(()=>F.validate({...faction,...patch},C));
 assert.throws(()=>F.decode(' '.repeat(F.MAX_BYTES+1),C));
});
check('Historical blueprints survive package export and validate independently',()=>{
 const withHistory=F.clone(faction);withHistory.roster[0].history=[{revision:1,blueprint:C.preset('aegis','frigate',A)}];
 const restored=F.decode(JSON.stringify(withHistory),C);assert.equal(restored.roster[0].history.length,1);
 assert.equal(restored.roster[0].history[0].blueprint.faction,faction.id);
 withHistory.roster[0].history[0].blueprint.parts=[];assert.throws(()=>F.validate(withHistory,C));
});
check('Invalid or unavailable storage preserves original library bytes',()=>{
 let raw='broken original',writes=0;const storage={getItem:()=>raw,setItem(){writes++;throw Error('quota');}};
 assert.throws(()=>F.read(storage,C));assert.equal(raw,'broken original');
 assert.throws(()=>F.write(storage,[faction],C));assert.equal(raw,'broken original');assert.equal(writes,1);
});
check('Bounded decorative effects never consume RNG or mutate source actors',()=>{
 const old=Math.random;Math.random=()=>{throw Error('decorative RNG');};
 const ship={x:20,y:30,px:19,py:29,angle:.2,omega:.5,r:10},before=JSON.stringify(ship);
 try{for(let i=0;i<1500;i++)V.shot(i,0,0,5,'rail',i/100);assert.equal(V.eventCount(),800);V.pose(ship,.5,1/60);assert.equal(JSON.stringify(ship),before);}finally{Math.random=old;V.clear();}
});
check('Inertial controller respects available torque and brakes before a heading crossing',()=>{
 for(let i=0;i<500;i++){const torque=V.flight(i*.013,1.5,-.4,.5,100,80,i%2===0);assert.ok(Number.isFinite(torque)&&Math.abs(torque)<=80);}
 assert.ok(V.flight(0,.001,.4,.5,100,80,true)<0);
 assert.equal(V.flight(0,0,0,.5,100,80,true),0);
});
check('Interpolation handles angle wrapping and excludes warp/teleport travel',()=>{
 const ship={x:20,y:30,px:10,py:20,angle:Math.PI+.01,omega:1,r:10};
 assert.deepEqual(V.pose(ship,.5,1/60),{x:15,y:25,angle:ship.angle-1/120});
 assert.equal(V.pose({...ship,transit:{}},.5,1/60).x,20);
 assert.equal(V.pose({...ship,px:-10000},.5,1/60).x,20);
});
function paintContext(){const g={calls:[],globalAlpha:1,globalCompositeOperation:'source-over'};for(const name of ['save','restore','beginPath','closePath','fill','translate','rotate','moveTo','lineTo'])g[name]=(...args)=>g.calls.push([name,...args]);return g;}
check('Exhaust follows installed engines and stays dark after loss of power or modules',()=>{
 const model=C.compile(C.preset('aegis','fighter',A),{radius:6}),health=model.blueprint.parts.map(()=>1),initial=C.outputs(model.blueprint,health),ship={id:22,model,componentState:{health,output:initial}},drive=C.propulsion(model,health,{mass:1,acceleration:3,turn:.5});
 C.solvePropulsion(drive,drive.forceScale,0,0,1);V.rememberDrive(ship,drive);const before=JSON.stringify(ship),g=paintContext();V.engine(g,ship,5,1,C);assert.ok(g.calls.some(c=>c[0]==='translate'));assert.equal(JSON.stringify(ship),before);
 const tiny=paintContext();V.engine(tiny,ship,.01,1,C);assert.equal(tiny.calls.length,0);assert.equal(JSON.stringify(ship),before);
 ship.componentState.output={...initial,power:0};const dark=paintContext();V.engine(dark,ship,5,1,C);assert.equal(dark.calls.length,0);
 ship.componentState.output=initial;for(const axis of drive.axes)health[axis.part]=0;const broken=paintContext();V.engine(broken,ship,5,1,C);assert.ok(!broken.calls.some(c=>c[0]==='translate'));
});
check('Shared propulsion templates cannot overwrite another ship’s exhaust throttles',()=>{
 const model=C.compile(C.preset('aegis','fighter',A),{radius:6}),health=model.blueprint.parts.map(()=>1),output=C.outputs(model.blueprint,health),ship={id:23,model,componentState:{health,output}},other={...ship,id:24},drive=C.propulsion(model,health,{mass:1,acceleration:3,turn:.5});
 C.solvePropulsion(drive,drive.forceScale,0,0,1);V.rememberDrive(ship,drive);const a=paintContext();V.engine(a,ship,5,1,C);
 C.solvePropulsion(drive,0,drive.forceScale,drive.torqueScale,1);V.rememberDrive(other,drive);const b=paintContext();V.engine(b,ship,5,1,C);assert.deepEqual(a.calls,b.calls);
});
console.log(`Fleet Studio and combat presentation: ${checks} contracts passed.`);
