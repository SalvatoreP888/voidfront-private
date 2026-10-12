// VF065 Dominion contracts. Only this faction's pure data/timing is exercised;
// the browser integration gate separately proves actual contacts and saves.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{createRequire}=require('node:module');
const D=require('../modular/js/29-obsidian-dominion.js');
let C=require('../modular/js/10-component-core.js'),isolatedFixture=!C.catalog.solarTurbolance;
// Permit this owned slice to be qualified while parallel registry integration
// is still in flight. The exact real component engine is evaluated with only
// the new catalogue rows and weapon data injected, never an emulated engine.
if(isolatedFixture){
 const filename=path.resolve(__dirname,'../modular/js/10-component-core.js');let source=fs.readFileSync(filename,'utf8');
 for(const marker of ['const catalog=Object.freeze(','const weapons=Object.freeze({'])assert.equal(source.split(marker).length,2,'Unique fixture injection point');
 source=source.replace('const catalog=Object.freeze(','specs.push(...__dominion.specs); const catalog=Object.freeze(').replace('const weapons=Object.freeze({','const weapons=Object.freeze({...__dominion.weapons,');
 const box={module:{exports:{}},require:createRequire(filename),__dominion:D};vm.runInNewContext(source,box,{filename});C=box.module.exports;
}
const plain=value=>JSON.parse(JSON.stringify(value,(_,x)=>ArrayBuffer.isView(x)?Array.from(x):x));
let checks=0;function check(name,run){run();checks++;console.log('PASS '+name);}
const api={VERSION:C.VERSION,widths:C.widths,catalog:C.catalog,size:C.size,normalize:C.normalize,analyze:C.analyze},designs=D.classes.map(type=>D.preset(type,api));
check('Eight independently authored, connected outlines are unique and deterministic',()=>{
 assert.equal(D.classes.length,8);assert.equal(D.assemblies.length,8);const shapes=new Set(),identities=new Set();
 for(const bp of designs){const a=C.analyze(bp),shape=JSON.stringify([bp.width,bp.height,Array.from(a.cells,v=>+(v>=0))]);assert.ok(!shapes.has(shape),bp.shipClass);shapes.add(shape);identities.add(bp.id);assert.equal(a.components,1);assert.ok(a.valid);assert.deepEqual(plain(D.preset(bp.shipClass,api)),plain(bp));assert.deepEqual(plain(C.normalize(plain(bp))),plain(bp));}
 assert.equal(identities.size,8);assert.equal(new Set(designs.map(bp=>bp.name)).size,8);assert.throws(()=>D.preset('bastion',api));
});
check('Authored Dominion silhouettes differ from existing stock geometry, including Frontier',()=>{
 const A=require('../modular/js/07-v2-assets.js'),prior=new Set();
 for(const[faction,entry]of Object.entries(A.designs))if(faction!=='dominion')for(const type of entry.allowed){const bp=C.preset(faction,type,A),report=C.analyze(bp);prior.add(JSON.stringify([bp.width,bp.height,Array.from(report.cells,v=>+(v>=0))]));}
 for(const bp of designs){const report=C.analyze(bp);assert.ok(!prior.has(JSON.stringify([bp.width,bp.height,Array.from(report.cells,v=>+(v>=0))])),bp.shipClass);}
});
check('Real reactors cover installed draw, mounted propulsion works, and carrier bays are material',()=>{
 for(const bp of designs){const a=C.analyze(bp),model=C.compile(bp),out=C.outputs(bp),drive=C.propulsion(model,bp.parts.map(()=>1),{mass:a.mass,acceleration:10,turn:.5});assert.ok(a.generation>=a.power,bp.shipClass);assert.equal(out.power,1);for(const key of ['core','bridge','warp','thrust','turn','battery'])assert.ok(out[key]>0,bp.shipClass+'/'+key);assert.ok(C.solvePropulsion(drive,drive.forceScale,0,0,1).x>0);assert.equal(model.count,a.occupied*3);assert.ok(model.componentDensity.every((density,i)=>model.mat[i]?density>0:density===0));if(bp.shipClass!=='fighter')assert.ok(out.ammo>0);}
 assert.equal(C.outputs(designs[6]).hangar,3);assert.equal(C.outputs(designs[7]).hangar,1);assert.ok(designs[6].parts.filter(part=>part.kind==='hangar').every(part=>C.catalog[part.kind].w===3));
});
check('Broad capitals use actual heavy edge armor; custom editing and mount loss retain real support',()=>{
 for(const bp of designs.slice(3)){assert.ok(bp.parts.some(part=>part.kind==='heavyArmor'));assert.ok(bp.parts.some(part=>part.kind==='blastBulkhead'));assert.ok(bp.parts.some(part=>part.kind==='isolationBus'));for(const part of bp.parts.filter(part=>D.weapons[part.kind])){const health=bp.parts.map(()=>1);health[bp.parts.indexOf(part)]=0;assert.equal(C.outputs(bp,health).weaponsAlive,C.outputs(bp).weaponsAlive-1);assert.equal(C.outputs(bp,health).core,C.outputs(bp).core);}}
});
check('Four catalogue components express distinct finite physical systems',()=>{
 assert.equal(Object.keys(D.weapons).length,4);assert.equal(new Set(D.specs.map(row=>row[0])).size,4);
 for(const[id,kit]of Object.entries(D.weapons)){assert.equal(kit.fleet,'dominion');assert.equal(kit.expansion,true);assert.equal(C.catalog[id].group,'Weapons');assert.ok(designs.some(bp=>bp.parts.some(part=>part.kind===id)));assert.ok(kit.energy>0&&kit.cd>0);}
 assert.ok(D.weapons.solarTurbolance.speed>0&&D.weapons.solarTurbolance.tracking<2);assert.ok(D.weapons.siegeColumnEmitter.beam&&D.weapons.siegeColumnEmitter.arc<.2&&D.weapons.siegeColumnEmitter.charge>2);
 assert.ok(D.weapons.needleInterceptorLaser.pointDefense&&D.weapons.needleInterceptorLaser.beam&&D.weapons.needleInterceptorLaser.range<800);assert.equal(D.weapons.orderBarrageRack.pellets,4);assert.equal(D.weapons.orderBarrageRack.ammoCost,4);assert.ok(D.weapons.orderBarrageRack.spread>.1);
});
function runner(kind,initial){const kit=D.weapons[kind],m=initial?plain(initial):{angle:0,cooldown:0,heat:0,...D.initMount(kind)},events=[];let tick=0,online=true,energy=300,ammo=12,target=10,queries=0;
 const host={dt:1/60,cycle:1,cooling:1,get online(){return online;},ready:()=>energy>=kit.energy&&ammo>=(kit.ammoCost||0),solution(){queries++;return target?{id:target}:null;},fire(solution,options){if(energy<kit.energy||ammo<(kit.ammoCost||0))return false;energy-=kit.energy;ammo-=kit.ammoCost||0;events.push({tick,target:solution.id,...options});return true;}};
 return{m,events,step(n){for(let i=0;i<n;i++){tick++;D.updateMount(m,kit,host);D.validateMount(m,kit);}},offline(){online=false;},energy(value){energy=value;},ammo(value){ammo=value;},target(value){target=value;},remaining(){return{energy,ammo};},queries(){return queries;}};
}
check('Siege wind-up requires uninterrupted live alignment, target, support and power',()=>{
 const normal=runner('siegeColumnEmitter');normal.step(131);assert.equal(normal.events.length,0);normal.step(3);assert.equal(normal.events.length,1);assert.equal(normal.remaining().energy,240);
 for(const interruption of ['offline','energy','target']){const r=runner('siegeColumnEmitter');r.step(80);if(interruption==='offline')r.offline();else r[interruption](0);r.step(80);assert.equal(r.events.length,0);assert.equal(r.m.charging,false);assert.equal(r.m.charge,0);}
 const swapped=runner('siegeColumnEmitter');swapped.step(100);swapped.target(11);swapped.step(100);assert.equal(swapped.events.length,0);swapped.step(35);assert.equal(swapped.events.length,1);assert.equal(swapped.events[0].target,11);
});
check('Barrage is one simultaneous four-missile purchase and cannot launch partial free salvos',()=>{
 const volley=runner('orderBarrageRack');volley.step(1);assert.deepEqual(volley.events,[{tick:1,target:10,pellets:4,spread:.16}]);assert.deepEqual(volley.remaining(),{energy:288,ammo:8});volley.step(500);assert.equal(volley.events.length,1);
 const dry=runner('orderBarrageRack');dry.ammo(3);dry.step(600);assert.equal(dry.events.length,0);assert.equal(dry.remaining().ammo,3);const dark=runner('orderBarrageRack');dark.energy(11);dark.step(60);assert.equal(dark.events.length,0);
});
check('Energy defenses require power but never magazines; idle recovery avoids contact queries',()=>{
 const laser=runner('needleInterceptorLaser');laser.ammo(0);laser.step(1);assert.equal(laser.events.length,1);assert.deepEqual(laser.remaining(),{energy:295,ammo:0});const q=laser.queries();laser.step(20);assert.equal(laser.queries(),q);assert.equal(laser.events.length,1);laser.offline();laser.step(90);assert.equal(laser.events.length,1);
});
check('Charged mount save/resume produces exactly the same future sequence and bounded state',()=>{
 for(const kind of Object.keys(D.weapons)){const first=runner(kind);first.step(kind==='siegeColumnEmitter'?73:1);const saved=plain(first.m),next=runner(kind,saved);const resources=first.remaining();next.energy(resources.energy);next.ammo(resources.ammo);const offset=first.events.length;first.step(900);next.step(900);assert.deepEqual(plain(first.m),plain(next.m));assert.deepEqual(first.remaining(),next.remaining());assert.deepEqual(first.events.slice(offset).map(({tick,...event})=>event),next.events.map(({tick,...event})=>event));}
});
check('Malformed and foreign mount timers reject without accepting invented fields',()=>{
 for(const kind of Object.keys(D.weapons)){const kit=D.weapons[kind],base={angle:0,cooldown:0,heat:0,...D.initMount(kind)};for(const change of [{charging:'yes'},{charge:Infinity},{charge:3},{charge:-1},{targetId:.5},{targetId:-1},{targetId:Infinity},{scanTick:-1},{fake:1},{charging:true,charge:0,targetId:10},{charging:false,charge:.1}])assert.throws(()=>D.validateMount({...base,...change},kit));}
});
check('Worker source is self-contained and validates precisely the same saved timers',()=>{
 const worker=vm.runInNewContext(D.workerSource(),{});assert.equal(worker.VERSION,D.VERSION);assert.deepEqual(plain(worker.weapons),plain(D.weapons));
 for(const kind of Object.keys(D.weapons)){const state=runner(kind);state.step(40);assert.deepEqual(plain(worker.validateMount(plain(state.m),worker.weapons[kind])),plain(D.validateMount(state.m,D.weapons[kind])));assert.throws(()=>worker.validateMount({...plain(state.m),charge:Infinity},worker.weapons[kind]));}
});
check('Local naval doctrine forms a slow wall, nearby flank screen and finite bomber pass; orders prevail',()=>{
 const target={id:90,x:2000,y:0,r:100,team:1},capital={id:3,x:0,y:0,r:130,team:0,type:'battleship',alive:true,warp:0},escort={id:5,x:100,y:20,r:35,team:0,type:'frigate',alive:true,warp:0},p={side:1},d={range:2600};
 const flank=D.goal(escort,target,d,p,[capital],0);assert.equal(p.phase,'Casemate flank screen');assert.ok(Math.abs(flank.y)>capital.r);assert.equal(D.goal({...escort,order:{kind:'move'}},target,d,p,[capital],0),null);assert.equal(D.goal({...capital,retreating:true},target,d,p,[],0),null);
 const wall=D.goal(capital,target,{range:3300},p,[],0);assert.match(p.phase,/siege wall/);assert.ok(wall.stop);const elsewhere=D.goal({...capital,id:4},target,{range:3300},{side:1},[],0);assert.notEqual(wall.y,elsewhere.y);
 D.goal({...capital,type:'bomber',x:1950},target,d,p,[],0);assert.equal(p.phase,'Break');const anchor=[p.anchorX,p.anchorY];D.goal({...capital,type:'bomber',x:1800},target,d,p,[],1);assert.deepEqual([p.anchorX,p.anchorY],anchor);
 const fighter={...escort,type:'fighter',r:5,x:-1200};assert.equal(D.goal(fighter,target,{range:780},{side:-1},[],0),null);assert.ok(D.goal(fighter,target,{range:780},{side:1},[capital],0));
 const base={v:100,a:20,turn:1,range:1000,sensor:1000};assert.equal(D.definition(base,'fighter').v,100);assert.ok(D.definition(base,'battleship').v<80&&D.definition(base,'battleship').turn<.7);assert.equal(D.nativeScale({componentCustom:true,type:'battleship',d:{damage:1000}}),1);
});
console.log(`Dominion: ${checks} contracts passed; 8 physical ships, 4 mounted systems; ${isolatedFixture?'isolated real-engine catalogue fixture':'integrated component catalogue'}.`);
