import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),R=require('@dimforge/rapier2d-compat'),P=require('../modular/js/46-living-physics.js'),S=require('../modular/js/47-routed-systems.js'),C=require('../modular/js/10-component-core.js');
await P.ready(R);let checks=0;const check=(label,ok)=>{assert.ok(ok,label);checks++;console.log('PASS '+label);};
function model(nx=2,ny=2){return{nx,ny,nz:1,cs:1,plane:nx*ny,top:new Int8Array(nx*ny),version:1};}
function body(id,x,y,vx=0,vy=0,mass=1,m=model()){return{id,alive:true,x:72000+x,y:42000+y,px:72000+x,py:42000+y,vx,vy,angle:0,driveOmega:0,impactSpin:0,r:Math.hypot(m.nx,m.ny)/2,model:m,d:{mass},bodyMass:mass,bodyInertia:mass*(m.nx*m.nx+m.ny*m.ny)/12};}
function run(bodies,n,host={}){const world=P.create(R,host);for(let i=0;i<n;i++){world.begin(bodies);world.step();}return world;}
{
 const m=model(5,5);m.top[12]=-1;const geometry=P.geometry(m),pixels=new Uint8Array(25);for(const r of geometry.rects)for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)pixels[x+y*5]++;
 check('Merged collision rectangles preserve every occupied cell and the actual hole',pixels.every((n,i)=>n===(i===12?0:1)));
 m.top[1]=-1;m.version++;check('Damage invalidates the physical geometry',P.geometry(m)!==geometry);
}
{
 const a=body(1,-4,0,8,0,2),b=body(2,4,0,-4,0,4),before=2*8-4*4,energy=2*64/2+4*16/2,hits=[];
 const world=run([a,b],90,{damage:(...args)=>hits.push(args)});
 check('A head-on collision conserves linear momentum',Math.abs(a.vx*2+b.vx*4-before)<1e-4);
 check('Passive collision response does not add kinetic energy',2*a.vx*a.vx/2+4*b.vx*b.vx/2<=energy*1.001);
 check('A hard impact produces localized hull damage',hits.length===2&&hits.every(h=>h[2]>0&&Number.isFinite(h[1].x+h[1].y)));
 world.dispose();
}
{
 const a=body(1,-4,.7,8),b=body(2,4,0,-4),world=run([a,b],80);
 check('A glancing contact rotates the actual bodies',Math.abs(a.driveOmega)+Math.abs(b.driveOmega)>.05);
 world.dispose();
}
{
 const a=body(1,-2,0,.5),b=body(2,2,0,-.5),hits=[],world=run([a,b],180,{damage:(...args)=>hits.push(args)});
 check('Gentle contact exchanges motion without collision damage',hits.length===0&&a.vx<.5&&b.vx>-.5);world.dispose();
}
{
 const a=body(1,-20,0,2000,0,1,model(1,1)),wall=body(2,0,0,0,0,1000,model(1,8)),world=run([a,wall],1);
 check('Continuous collision detection stops a fast hull crossing a thin body',a.x<wall.x+1);world.dispose();
}
{
 const a=body(1,0,0),world=P.create(R);world.begin([a]);world.impulse(a,a.x,a.y+1,2,0);check('An off-center impulse produces torque',a.driveOmega<0);
 for(let i=0;i<20;i++){world.begin([a]);world.step();}const snapshot=world.capture(),saved=JSON.parse(JSON.stringify(a));
 for(let i=0;i<40;i++){world.begin([a]);world.step();}const expected=[a.x,a.y,a.vx,a.vy,a.angle,a.driveOmega];
 const restored=P.create(R),copy=JSON.parse(JSON.stringify(saved));restored.restore(snapshot,[copy]);for(let i=0;i<40;i++){restored.begin([copy]);restored.step();}
 check('Solver snapshot restores exact continued position, velocity and rotation',JSON.stringify(expected)===JSON.stringify([copy.x,copy.y,copy.vx,copy.vy,copy.angle,copy.driveOmega]));
 copy.alive=false;restored.prune([copy]);check('Dead bodies are removed from the solver before capture',restored.capture().bodies.length===0);world.dispose();restored.dispose();
}
{
 const a=body(1,-4,0,8,0,2),b=body(2,4,0,-4,0,4),hits=[],world=run([b,a],90,{damage:(...args)=>hits.push(args)});
 check('Hard contact damage is independent of body insertion order',hits.length===2&&hits.every(h=>h[2]>0));world.dispose();
}
{
 const a=body(1,0,0,3,2,4,model(4,4));a.comX=.7;a.comY=-.5;a.driveOmega=1.2;const world=run([a],90),c=Math.cos(a.angle),s=Math.sin(a.angle);
 check('An asymmetric rotating hull keeps its center of mass on the inertial path',Math.abs(a.x+c*a.comX-s*a.comY-(72000+.7+3*1.5))<.001&&Math.abs(a.y+s*a.comX+c*a.comY-(42000-.5+2*1.5))<.001);world.dispose();
}
function routedFixture(){
 const parts=[{kind:'reactor',x:1,y:1,rotation:0},{kind:'bridge',x:1,y:3,rotation:0},{kind:'ammo',x:2,y:5,rotation:1},{kind:'battery',x:7,y:4,rotation:0},{kind:'cannon',x:6,y:2,rotation:0},{kind:'thruster',x:1,y:5,rotation:0}],used=new Set();
 for(const p of parts){const d=C.size(p);for(let y=p.y;y<p.y+d.h;y++)for(let x=p.x;x<p.x+d.w;x++)used.add(x+':'+y);}
 for(let y=0;y<8;y++)for(let x=0;x<10;x++)if(!used.has(x+':'+y))parts.push({kind:x===4?(y===3?'corridor':'armor'):x===0||x===9||y===0||y===7?'armor':'frame',x,y,rotation:0});
 const bp=C.normalize({magic:'VF-SHIP',version:1,id:'route-oracle',name:'Service isolation oracle',faction:'aegis',shipClass:'cruiser',width:10,height:8,parts}),model=C.compile(bp),out=C.outputs(bp),health=parts.map(()=>1),b={id:1,alive:true,model,componentState:{health,initial:out,output:out,energy:out.battery+40},catastrophe:{magazines:[{part:2,reserve:100,status:'stable'}]}};
 return{b,model,bp};
}
{
 const {b,model}=routedFixture(),systems=S.create(C);systems.state(b);systems.tick(b,1/60,0);
 check('An intact floor route supplies the weapon',systems.powerFor(b,4)>0&&systems.ammoAvailable(b,4)===100);
 const volume={...model,top:model.top.slice(),version:1};volume.top[4+3*10]=-1;b.vox=volume;systems.tick(b,1/60,1);
 check('A severed corridor disconnects ammunition through an otherwise connected armored hull',systems.ammoAvailable(b,4)===0&&systems.graph(b).networks.length===2);
 check('A battery keeps an isolated room powered from its own finite charge',systems.powerFor(b,4)>0&&systems.withMount(b,4,()=>b.componentState.energy)>0);
 const before=systems.withMount(b,4,()=>b.componentState.energy);systems.withMount(b,4,()=>{b.componentState.energy-=10;});
 check('Weapon energy is debited only from its own service network',Math.abs(systems.withMount(b,4,()=>b.componentState.energy)-(before-10))<1e-8);
 for(let i=2;i<2500;i++)systems.tick(b,1/60,i);
 check('An isolated battery eventually empties and cannot recharge from a disconnected reactor',systems.powerFor(b,4)===0&&systems.withMount(b,4,()=>b.componentState.energy)===0);
 volume.top[4+3*10]=2;volume.version++;systems.tick(b,1/60,2500);
 check('Repairing a real route reconnects both power and ammunition',systems.graph(b).networks.length===1&&systems.powerFor(b,4)>0&&systems.ammoAvailable(b,4)===100);
 const beforeRead=JSON.stringify(b.componentState);systems.inspect(b);systems.inspect(b);check('Inspection preserves every persistent system value',JSON.stringify(b.componentState)===beforeRead);
 const saved=JSON.parse(JSON.stringify(b.componentState)),copy={...b,componentState:saved},other=S.create(C);other.state(copy);systems.tick(b,1/60,2501);other.tick(copy,1/60,2501);
 check('Routed energy continues identically after serialization',JSON.stringify(b.componentState.routes)===JSON.stringify(copy.componentState.routes));
}
{
 const {b}=routedFixture();let scale=0;const host={hull:b=>b.vox||b.model,livePower:b=>b.alive,refreshPowerOnDamage:()=>true,reactorScale:()=>scale},systems=S.create(C,host);systems.state(b);b.componentState.energy=.1;
 const partial=systems.powerFor(b,4),saved=JSON.parse(JSON.stringify(b.componentState)),copy={...b,componentState:saved},restored=S.create(C,host);restored.state(copy);
 check('Live power publishes the same last partial battery charge before and after restore',partial>0&&partial<1&&partial===restored.powerFor(copy,4)&&JSON.stringify(b.componentState)===JSON.stringify(copy.componentState));
 systems.tick(b,1/60,1);restored.tick(copy,1/60,1);
 check('A spent battery provides no stale output and continues exactly after restore',systems.powerFor(b,4)===0&&b.componentState.output.power===0&&JSON.stringify(b.componentState)===JSON.stringify(copy.componentState));
 scale=1;check('Reactor intervention updates live network output without a material revision',systems.powerFor(b,4)>0);const before=JSON.stringify(b.componentState),clock=b.componentState.routes.lastTick;systems.inspect(b);systems.inspect(b);
 check('Live power inspection advances neither stores nor the resource clock',before===JSON.stringify(b.componentState)&&clock===b.componentState.routes.lastTick);
 scale=0;check('Reactor shutdown cannot leave phantom generation in the published output',systems.powerFor(b,4)===0&&b.componentState.output.power===0);
}
{
 const {b,model}=routedFixture(),host={hull:b=>b.vox||b.model,livePower:b=>b.alive,refreshPowerOnDamage:()=>true,reactorScale:()=>0},systems=S.create(C,host);
 systems.state(b);const volume={...model,top:model.top.slice(),version:1};volume.top[4+3*10]=-1;b.vox=volume;systems.state(b);systems.withMount(b,1,()=>{b.componentState.energy=0;});
 check('A healthy but isolated bridge cannot command a separately powered gun',systems.powerFor(b,4)>0&&systems.powerFor(b,1)===0&&b.componentState.output.bridge===0);
 const saved=JSON.parse(JSON.stringify(b.componentState)),copy={...b,componentState:saved},restored=S.create(C,host);restored.state(copy);
 check('An unpowered command room remains disabled through exact restore',copy.componentState.output.bridge===0&&JSON.stringify(b.componentState)===JSON.stringify(copy.componentState));
 volume.top[4+3*10]=2;volume.version++;systems.state(b);
 check('Restoring a floor route restores bridge command from the surviving battery',b.componentState.output.bridge>0);
}
console.log('Living physics and systems: '+checks+' checks passed.');
