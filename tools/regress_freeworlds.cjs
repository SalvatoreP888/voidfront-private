// VF065 slice checks: physical assembly integrity, finite mount decisions,
// contact-gated reactor disruption and saved references to real decoy bodies.
const assert=require('node:assert/strict'),vm=require('node:vm');
const F=require('../modular/js/30-free-worlds.js');
let checks=0;const check=(name,fn)=>{fn();checks++;console.log('PASS '+name);},plain=v=>JSON.parse(JSON.stringify(v));
check('Four original mounted systems expose distinct finite physical mechanics',()=>{
 assert.equal(F.VERSION,'freeworlds-v1');assert.equal(F.classes.length,8);assert.equal(F.specs.length,4);assert.equal(Object.keys(F.weapons).length,4);
 for(const [kind,kit]of Object.entries(F.weapons)){assert.equal(kit.fleet,'freeworlds');assert.equal(kit.expansion,true);assert.ok(kit.energy>0&&kit.ammoCost>0);assert.ok(F.assemblies.some(s=>s.guns.some(([k])=>k===kind)));}
 assert.equal(F.weapons.ionBreachTorpedo.payload,'freeworlds-ion');assert.ok(F.weapons.ionBreachTorpedo.speed>0);assert.ok(F.weapons.stingDartCannon.cd<.25);assert.equal(F.weapons.ambushRocketPod.attackPassOnly,true);assert.equal(F.weapons.decoyScatterEmitter.activeDefense,true);
});
function mountRunner(kind,options={}){
 const kit=F.weapons[kind],m={angle:0,cooldown:0,heat:0,beam:null,...F.initMount(kind)},fired=[];let frame=0,power=options.power??1000,ammo=options.ammo??1000,online=true,target=9,pass=options.pass??true;
 const host={dt:1/60,cycle:1,cooling:1,get online(){return online;},get attackPass(){return pass;},ready:()=>power>=kit.energy&&ammo>=kit.ammoCost,solution:()=>target?{id:target}:null,fire(solution,extra){if(power<kit.energy||ammo<kit.ammoCost)return false;power-=kit.energy;ammo-=kit.ammoCost;fired.push({frame,id:solution.id,extra});return true;}};
 return{m,fired,step(n){for(let i=0;i<n;i++){frame++;F.updateMount(m,kit,host);F.validateMount(m,kit);}},pass(v){pass=v;},online(v){online=v;},target(v){target=v;},resources:()=>({power,ammo})};
}
check('Rapid darts stop at the actual finite ammunition and energy gates',()=>{
 const ammo=mountRunner('stingDartCannon',{ammo:3});ammo.step(300);assert.equal(ammo.fired.length,3);assert.equal(ammo.resources().ammo,0);
 const energy=mountRunner('stingDartCannon',{power:2});energy.step(300);assert.equal(energy.fired.length,2);assert.equal(energy.resources().power,0);assert.ok(energy.fired[1].frame-energy.fired[0].frame>=13);
});
check('Ambush salvos require a pass, fire four individually paid shots and cancel on pass/support/target loss',()=>{
 const r=mountRunner('ambushRocketPod',{pass:false});r.step(60);assert.equal(r.fired.length,0);r.pass(true);r.step(25);assert.equal(r.fired.length,4);assert.ok(r.fired.slice(1).every((s,i)=>s.frame-r.fired[i].frame>=6));assert.equal(r.resources().ammo,996);r.step(100);assert.equal(r.fired.length,4);
 for(const stop of [r=>r.pass(false),r=>r.online(false),r=>r.target(0),r=>r.target(11)]){const a=mountRunner('ambushRocketPod');a.step(1);stop(a);a.step(60);assert.equal(a.fired.length,1);assert.equal(a.m.burstLeft,0);assert.ok(a.m.cooldown>2);}
});
check('Recovering mounts advance saved timers without unnecessary contact work',()=>{
 const kit=F.weapons.decoyScatterEmitter,m={angle:0,cooldown:5,heat:.5,beam:null,...F.initMount()};let queries=0;
 for(let i=0;i<60;i++)F.updateMount(m,kit,{dt:1/60,cycle:1,cooling:1,online:true,ready:()=>true,solution(){queries++;return{id:1};},fire:()=>true});assert.equal(queries,0);assert.ok(m.cooldown<5&&m.heat<.5);
});
function fixture(){
 const reactor={kind:'reactor'},cannon={kind:'stingDartCannon'},decoyPart={kind:'decoyScatterEmitter'};
 const source={id:1,_gen:2,team:0,type:'fighter',alive:true,x:0,y:0,r:5,angle:.2,vx:30,vy:4,warp:0,model:{blueprint:{parts:[decoyPart,cannon]}},componentState:{health:[1,1],output:{power:1}}};
 const target={id:2,_gen:3,team:1,type:'cruiser',alive:true,x:200,y:0,r:40,angle:0,warp:0,model:{nx:2,ny:1,plane:2,mat:new Uint8Array([1,1]),partAt:new Int16Array([0,1]),blueprint:{parts:[reactor,cannon]}},componentState:{health:[1,1],output:{power:1}}};
 let sim=0,tick=0,shield=null,nextId=3;const ships=[source,target],removed=[],effects=[],drains=[],spawned=[];
 const host={world:()=>({ships,wrecks:[],rounds:[],sim,tick}),hull:b=>b.model,pose:b=>({x:b.x,y:b.y}),supported:(b,p)=>b.alive&&!b.transit&&!(b.warp>0)&&b.componentState.health[p]>=.25&&b.componentState.output.power>0,shieldAt:()=>shield,effect:e=>effects.push(e),drainShield:(...v)=>drains.push(v),spawnDecoy(b,part,spec){const body={id:nextId++,_gen:0,alive:true,x:spec.x,y:spec.y,r:spec.radius,vx:spec.vx,vy:spec.vy,team:b.team,mass:spec.mass,health:spec.health,model:{mat:new Uint8Array([1]),blueprint:{parts:[{kind:'frame'}]}}};ships.push(body);spawned.push({body,spec});return body;},removeDecoy:b=>{b.alive=false;removed.push(b.id);}};
 const owner=F.create(host);return{owner,host,source,target,ships,removed,drains,spawned,effects,shield(v){shield=v;},time(v){sim=v;tick++;},hit(patch={}){return owner.onHit({kind:'freeworlds-ion',source,target,body:target,point:{x:target.x,y:target.y},cell:0,partIndex:0,mountPart:1,shieldBlocked:false,...patch});}};
}
check('A decoy references a real finite body and expires without destroying its source',()=>{
 const x=fixture();assert.equal(x.owner.activate('decoyScatterEmitter',x.source,0,{id:2},{paid:false}),false);assert.equal(x.spawned.length,0);
 assert.equal(x.owner.activate('decoyScatterEmitter',x.source,0,{id:2},{paid:true}),true);assert.equal(x.spawned.length,1);const row=x.owner.snapshot().decoys[0];assert.equal(row.bodyId,x.spawned[0].body.id);assert.equal(row.ownerGen,2);assert.equal(x.spawned[0].spec.duration,6);assert.ok(x.spawned[0].body.mass>0&&x.spawned[0].body.health>0);assert.notEqual(x.spawned[0].body.vx,x.source.vx);
 x.time(5.99);x.owner.update();assert.equal(x.owner.snapshot().decoys.length,1);x.time(6.01);x.owner.update();assert.equal(x.owner.snapshot().decoys.length,0);assert.equal(x.spawned[0].body.alive,false);assert.equal(x.source.alive,true);
});
check('A decoy inherits its rotating physical mount velocity and delegates launch recoil to the resource host',()=>{
 const x=fixture(),q={x:6,y:4},omega=.5;let requested=0,impulses=0;x.host.pose=()=>q;x.host.pointVelocity=(b,p)=>{assert.equal(b,x.source);assert.equal(p,q);requested++;return{x:b.vx-omega*(p.y-b.y),y:b.vy+omega*(p.x-b.x)};};x.host.impulse=()=>impulses++;
 assert.equal(x.owner.activate('decoyScatterEmitter',x.source,0,{id:2},{paid:true}),true);assert.equal(requested,1);assert.equal(impulses,0);const spec=x.spawned[0].spec;assert.ok(Math.abs(spec.vx-(28-Math.cos(.2)*12-Math.sin(.2)*24))<1e-12);assert.ok(Math.abs(spec.vy-(7-Math.sin(.2)*12+Math.cos(.2)*24))<1e-12);
 const fallback=fixture();fallback.owner.activate('decoyScatterEmitter',fallback.source,0,{id:2},{paid:true});assert.ok(Math.abs(fallback.spawned[0].spec.vx-(30-Math.cos(.2)*12-Math.sin(.2)*24))<1e-12);
});
check('Decoys disappear on severed emitter, owner death/warp or destroyed decoy and do not respawn on restore',()=>{
 for(const stop of [x=>x.source.componentState.health[0]=0,x=>x.source.alive=false,x=>x.source.warp=1,x=>x.spawned[0].body.alive=false]){const x=fixture();x.owner.activate('decoyScatterEmitter',x.source,0,{id:2},{paid:true});const saved=x.owner.snapshot(),other=F.create(x.host);other.restore(saved);assert.equal(x.spawned.length,1);assert.deepEqual(other.snapshot(),saved);stop(x);x.time(.1);other.update();assert.equal(other.snapshot().decoys.length,0);assert.equal(x.source.id,1);}
});
check('Ion contacts cannot disrupt through shields, empty material or non-reactor plating',()=>{
 const x=fixture();x.hit({shieldBlocked:true});assert.equal(x.owner.snapshot().disruptions.length,0);assert.equal(x.drains.length,1);assert.equal(x.drains[0][2],30);x.shield(0);x.hit();assert.equal(x.owner.powerScale(x.target,0),1);x.shield(null);x.hit({cell:1,partIndex:1});assert.equal(x.owner.powerScale(x.target,0),1);x.target.model.mat[0]=0;x.hit();assert.equal(x.owner.powerScale(x.target,0),1);
});
check('Exposed surviving reactor loses at most 35% generation, expires in 2.4 seconds and never stacks immunity',()=>{
 const x=fixture();x.hit();assert.equal(x.owner.powerScale(x.target,0),.65);assert.equal(x.owner.powerScale(x.target,1),1);for(let i=0;i<100;i++)x.hit();assert.equal(x.owner.snapshot().disruptions.length,1);assert.equal(x.owner.powerScale(x.target,0),.65);assert.equal(x.owner.status(x.target).reactors[0].partIndex,0);x.time(2.39);x.owner.update();assert.equal(x.owner.powerScale(x.target,0),.65);x.time(2.41);x.owner.update();assert.equal(x.owner.powerScale(x.target,0),1);assert.equal(x.owner.snapshot().disruptions.length,0);
});
check('Already launched ion torpedoes retain physical disruption after their source is destroyed and pruned',()=>{
 const x=fixture();x.source.alive=false;x.ships.splice(0,1);assert.equal(x.owner.onHit({kind:'freeworlds-ion',body:x.target,sourceId:1,sourceGen:2,point:{x:200,y:0},cell:0,partIndex:0,mountPart:1,shieldBlocked:false}),true);assert.equal(x.owner.powerScale(x.target,0),.65);assert.equal(x.owner.snapshot().disruptions[0].ownerId,1);assert.equal(x.owner.snapshot().disruptions[0].ownerGen,2);
});
check('Mid-decoy/mid-ion snapshots resume identical future state with no new resources or RNG',()=>{
 const x=fixture();x.owner.activate('decoyScatterEmitter',x.source,0,{id:2},{paid:true});x.hit();x.time(1);const saved=x.owner.capture(),copy=F.create(x.host);copy.restore(saved);assert.deepEqual(copy.capture(),saved);assert.equal(x.spawned.length,1);for(const time of [1.2,2.5,5.5,6.1]){x.time(time);x.owner.update();copy.update();assert.deepEqual(copy.capture(),x.owner.capture());}assert.equal(x.spawned.length,1);
});
check('Corrupt timers, future markers, duplicate bodies and excessive mitigation reject before replacing state',()=>{
 const x=fixture();x.owner.activate('decoyScatterEmitter',x.source,0,{id:2},{paid:true});x.hit();const state=x.owner.snapshot();
 for(const mutate of [v=>v.version='freeworlds-v2',v=>v.serial=-1,v=>v.decoys[0].expires=Infinity,v=>v.decoys.push({...v.decoys[0],id:3}),v=>v.disruptions[0].strength=.36,v=>v.disruptions[0].partIndex=-1,v=>v.disruptions[0].unknown=1,v=>v.decoys[0].bodyGen=.5]){const bad=plain(state);mutate(bad);assert.throws(()=>x.owner.restore(bad));assert.deepEqual(x.owner.snapshot(),state);}
 const kit=F.weapons.ambushRocketPod,base={angle:0,cooldown:0,heat:0,beam:null,...F.initMount()};for(const patch of [{charge:Infinity},{charging:true},{burstLeft:4},{burstLeft:.5},{burstTimer:2},{targetId:-1},{cooldown:Infinity},{heat:9}])assert.throws(()=>F.validateMount({...base,...patch},kit));
});
check('Worker executes the same self-contained canonical state validator',()=>{
 const source=F.workerSource(),worker=vm.runInNewContext(source);const x=fixture();x.owner.activate('decoyScatterEmitter',x.source,0,{id:2},{paid:true});x.hit();assert.deepEqual(plain(worker.validate(x.owner.snapshot())),x.owner.snapshot());assert.throws(()=>worker.validate({...x.owner.snapshot(),version:'future'}));
});
check('Doctrine completes flank/strike/evade/regroup and honors manual orders and observed allies',()=>{
 const s={id:7,alive:true,type:'bomber',x:0,y:0,r:7,team:0,warp:0},t={id:90,alive:true,x:2000,y:0,r:80,team:1},ally={id:2,alive:true,type:'frigate',x:-100,y:200,r:25,team:0,warp:0},p={side:1,phase:'Transit',phaseUntil:0,targetId:null},d={range:1600};
 const a=F.goal(s,t,d,p,[ally],0);assert.equal(p.phase,'Coalition flank');assert.ok(Math.abs(a.y)>200);F.goal(s,t,d,p,[ally],3);assert.equal(p.phase,'Coalition strike');const until=p.phaseUntil;F.goal(s,t,d,p,[ally],until+.01);assert.equal(p.phase,'Coalition evade');F.goal(s,t,d,p,[ally],p.phaseUntil+.01);assert.equal(p.phase,'Coalition regroup');assert.ok(Math.abs(p.anchorY-ally.y)<200);F.goal(s,t,d,p,[ally],p.phaseUntil+.01);assert.equal(p.phase,'Coalition flank');assert.equal(p.side,-1);
 const before=plain(p);assert.equal(F.goal({...s,order:{kind:'move'}},t,d,p,[ally],20),null);assert.equal(F.goal({...s,retreating:true},t,d,p,[ally],20),null);assert.deepEqual(p,before);const q={...p};F.goal(s,{...t,id:91},d,q,[],30);assert.equal(q.targetId,91);assert.equal(q.phase,'Coalition flank');
});
// Use production component registration, rather than an isolated fake catalogue.
// Missing registration is an integration failure, not a skipped hull check.
const C=require('../modular/js/10-component-core.js'),A=require('../modular/js/07-v2-assets.js');
check('Eight real ships have connected geometry, full generation, finite ammo, mounted drives and correct carriers',()=>{
 const seen=new Set(),names=new Set();for(const type of F.classes){const bp=C.preset('freeworlds',type,A),a=C.analyze(bp),m=C.compile(bp),o=C.outputs(bp),drive=C.propulsion(m,bp.parts.map(()=>1),{mass:a.mass,acceleration:10,turn:.5});assert.equal(bp.faction,'freeworlds');assert.ok(a.valid&&a.connected);assert.ok(a.generation>=a.power);assert.equal(o.power,1);for(const k of ['core','bridge','warp','ammo','thrust','turn','battery'])assert.ok(o[k]>0,type+'/'+k);assert.ok(drive.axes.length>=6);assert.ok(C.solvePropulsion(drive,drive.forceScale,0,0,1).x>0);assert.ok(!seen.has(JSON.stringify([bp.width,bp.height,Array.from(a.cells,i=>+(i>=0))])));seen.add(JSON.stringify([bp.width,bp.height,Array.from(a.cells,i=>+(i>=0))]));assert.ok(!names.has(bp.name));names.add(bp.name);assert.deepEqual(C.normalize(plain(bp)),bp);assert.deepEqual(C.refit(bp),bp);assert.equal(m.count,a.occupied*3);}
 assert.equal(C.outputs(C.preset('freeworlds','carrier',A)).hangar,2);assert.equal(C.outputs(C.preset('freeworlds','flagship',A)).hangar,1);assert.ok(C.preset('freeworlds','fighter',A).parts.some(p=>p.kind==='stingDartCannon'));assert.throws(()=>F.preset('bastion',C));
 for(const [kind,kit]of Object.entries(F.weapons)){assert.equal(C.weapons[kind],kit);assert.equal(C.catalog[kind].group,'Weapons');}
});
console.log(`Free Worlds: ${checks} contracts passed; eight original ships, finite mounted systems and bounded saved mechanics.`);
