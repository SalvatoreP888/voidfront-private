const assert=require('node:assert/strict');
const D=require('../modular/js/23-destruction-core.js');
const C=require('../modular/js/10-component-core.js');
let passed=0;
function check(name,fn){fn();passed++;console.log('PASS '+name);}
function fixture(parts=[{kind:'reactor',x:4,y:3,rotation:0},{kind:'ammo',x:10,y:4,rotation:0},{kind:'thruster',x:2,y:4,rotation:0}],opts={}){
 const v={nx:16,ny:12,nz:1,plane:192,cs:2,version:0,mat:new Uint8Array(192),hp:new Uint8Array(192),top:new Int16Array(192).fill(-1)};
 for(const p of parts){const size=C.size(p);for(let y=p.y;y<p.y+size.h;y++)for(let x=p.x;x<p.x+size.w;x++){const i=x+y*v.nx;v.mat[i]=1;v.hp[i]=255;v.top[i]=0;}}
 const bp={width:16,height:12,parts},model={...v,blueprint:bp};const b={id:1,type:'cruiser',team:0,x:0,y:0,vx:0,vy:0,angle:0,omega:0,r:16,bodyMass:10,bodyInertia:300,model,vox:v,alive:true,componentState:{health:parts.map(()=>1),energy:40,output:{cooling:0,power:1,generation:80}}};
 const w={ships:[b],wrecks:[],rounds:[],sim:0,tick:0},events=[],damage=[],impulses=[],projectiles=[];let controller;
 const host={components:C,world:()=>w,hull:a=>a.vox||a.model,effect:e=>events.push(e),damage:(...args)=>{damage.push(args);if(opts.damage)opts.damage(...args);},impulse:(a,x,y,jx,jy)=>{impulses.push({id:a.id,x,y,jx,jy});a.vx+=jx/a.bodyMass;a.vy+=jy/a.bodyMass;const dw=((x-a.x)*jy-(y-a.y)*jx)/a.bodyInertia;if(a.isWreck)a.w=(a.w||0)+dw;else a.omega=(a.omega||0)+dw;},projectile:p=>projectiles.push(p),...opts.host};
 controller=D.create(host);controller.initShip(b);
 const hurt=(part,h,info={})=>{for(const r of [...b.catastrophe.reactors,...b.catastrophe.magazines,...b.catastrophe.engines])if(r.part===part)for(const i of r.indices)v.hp[i]=Math.floor(255*h);v.version++;b.componentState.health[part]=h;controller.onDamage(b,{by:1,sourceId:99,cause:'test impact',...info});};
 const advance=(seconds,dt=1/60)=>{for(let i=0;i<Math.ceil(seconds/dt);i++){w.sim+=dt;w.tick++;controller.step(dt);}};
 return{b,w,v,events,damage,impulses,projectiles,controller,hurt,advance};
}
check('Rule and body snapshots are versioned, finite and independently validated',()=>{
 const f=fixture();assert.equal(D.VERSION,'catastrophe-v1');assert.equal(f.b.catastrophe.magazines[0].reserve,480);assert.equal(f.b.catastrophe.reactors[0].charge,160);D.validateBody(f.b.catastrophe);D.validate(f.controller.capture());
 for(const bad of [{version:'unknown'},{serial:-1},{queue:[{id:'bad',body:'s:1',component:'s:1:0',kind:'reactor',at:0,energy:Infinity,radius:1,by:0,sourceId:0,cause:''}]}])assert.throws(()=>D.validate({...f.controller.capture(),...bad}));
 for(const bad of [{status:'invented'},{reserve:-1},{reserve:481},{indices:[0,0]},{charge:Infinity},{fuse:-1}]){const s=structuredClone(f.b.catastrophe);Object.assign(s.magazines[0],bad);assert.throws(()=>D.validateBody(s));}
});
check('Ammo consumption is finite and atomic across stores and empty magazines cannot erupt',()=>{
 const f=fixture();assert.equal(f.controller.consumeAmmo(f.b,'shell',479),true);assert.equal(f.controller.consumeAmmo(f.b,'shell',2),false);assert.equal(f.b.catastrophe.magazines[0].reserve,1);assert.equal(f.controller.consumeAmmo(f.b,'shell',1),true);f.hurt(1,0);f.advance(4);assert.equal(f.projectiles.length,0);assert.equal(f.events.filter(e=>e.kind==='magazine-burst').length,0);
 assert.equal(f.controller.consumeAmmo(f.b,'shell',NaN),false);assert.equal(f.controller.consumeAmmo(f.b,'shell',-1),false);
});
check('A manual scram produces a safe blackout without a blast',()=>{
 const f=fixture();f.hurt(0,.2);assert.equal(f.b.catastrophe.reactors[0].status,'failing');assert.equal(f.controller.scram(f.b,0),true);f.advance(5);assert.equal(f.b.catastrophe.reactors[0].status,'safe');assert.equal(f.controller.powerScale(f.b),0);assert.equal(f.damage.length,0);assert.equal(f.controller.status(f.b).label,'SAFE BLACKOUT');
});
check('Scramming one core preserves a healthy second reactor',()=>{
 const f=fixture([{kind:'reactor',x:3,y:3,rotation:0},{kind:'reactor',x:9,y:3,rotation:0}]);f.hurt(0,.3);f.controller.scram(f.b,0);assert.ok(f.controller.powerScale(f.b)>.7);assert.equal(f.b.catastrophe.reactors[1].status,'stable');f.advance(5);assert.equal(f.damage.length,0);
});
check('Powered cooling permits automatic shutdown instead of mandatory micromanagement',()=>{
 const f=fixture();f.b.componentState.output.cooling=2;f.hurt(0,.2);assert.equal(f.b.catastrophe.reactors[0].status,'safe');f.advance(5);assert.equal(f.damage.length,0);assert.equal(f.events.find(e=>e.kind==='reactor-scram').manual,false);
});
check('Healthy adjacent isolation shuts down a damaged reactor and destroyed isolation does not',()=>{
 const parts=[{kind:'reactor',x:4,y:3,rotation:0},{kind:'isolationBus',x:6,y:3,rotation:0}],a=fixture(parts),b=fixture(parts);a.hurt(0,.2);assert.equal(a.b.catastrophe.reactors[0].status,'safe');for(const i of b.b.catastrophe.supports[0].indices)b.v.hp[i]=0;b.v.version++;b.hurt(0,.2);assert.equal(b.b.catastrophe.reactors[0].status,'failing');
});
check('Repeated hits shorten one fuse and commit exactly one energized meltdown',()=>{
 const f=fixture();f.hurt(0,.25);const due=f.b.catastrophe.reactors[0].due;f.w.sim=.1;f.hurt(0,.01);assert.ok(f.b.catastrophe.reactors[0].due<due);f.advance(5);assert.equal(f.events.filter(e=>e.kind==='reactor-meltdown').length,1);assert.equal(f.b.catastrophe.reactors[0].charge,0);assert.equal(f.controller.activeHazard(f.b),false);f.hurt(0,0);f.advance(5);assert.equal(f.events.filter(e=>e.kind==='reactor-meltdown').length,1);assert.equal(f.damage[0][7],1);assert.equal(f.damage[0][8].sourceId,99);
});
check('Moderate failing containment produces a localized breach',()=>{
 const f=fixture();f.hurt(0,.3);f.advance(5);assert.equal(f.events.filter(e=>e.kind==='reactor-breach').length,1);assert.equal(f.events.filter(e=>e.kind==='reactor-meltdown').length,0);
});
check('Catastrophes apply collateral to both teams while intervening cover blocks exposure',()=>{
 const f=fixture(undefined,{host:{obstruction:(x0,y0,x1,y1,{target})=>target.id===4}});for(let id=2;id<=4;id++)f.w.ships.push({id,team:id===2?0:1,alive:true,x:12+(id-2)*4,y:0,r:3,bodyMass:1,bodyInertia:4,vx:0,vy:0,angle:0});f.hurt(0,.01);f.advance(4);const targets=new Set(f.damage.map(d=>d[0].id));assert.ok(targets.has(2)&&targets.has(3));assert.equal(targets.has(4),false);assert.ok(f.damage.every(d=>d[8].catastrophe));
});
check('Open vent sends a finite physical burst, spent inventory cannot duplicate',()=>{
 const f=fixture();f.hurt(1,.2);f.advance(4);assert.equal(f.b.catastrophe.magazines[0].reserve,0);assert.equal(f.events.filter(e=>e.kind==='magazine-burst').length,4);assert.ok(f.projectiles.length>0);assert.ok(f.projectiles.every(p=>p.friendlyFire&&p.by===1&&p.sourceId===99));assert.equal(f.damage.length,0);assert.ok(Math.abs(f.projectiles.reduce((n,p)=>n+p.damage,0)-480*.6)<1e-9);const count=f.projectiles.length;f.advance(4);assert.equal(f.projectiles.length,count);
});
check('Actual hull material blocks a vent and turns its burst inward',()=>{
 const f=fixture();for(let y=4;y<=5;y++){const i=12+y*f.v.nx;f.v.mat[i]=1;f.v.hp[i]=255;f.v.top[i]=0;}f.v.version++;f.hurt(1,.2);f.advance(4);assert.equal(f.projectiles.length,0);assert.equal(f.damage.length,4);assert.equal(f.events.filter(e=>e.kind==='vent-blocked').length,4);
});
check('Cookoff emitter identity remains distinct from attacker credit for ships and wrecks',()=>{
 const a=fixture();a.hurt(1,.2);a.advance(1);assert.ok(a.projectiles.length);assert.ok(a.projectiles.every(p=>p.source===a.b.id&&p.sourceKind==='ship'&&p.sourceId===99&&p.by===1));const b=fixture();b.hurt(1,.2);const w=fragment(b,120,b.b.catastrophe.magazines[0].indices.slice());b.advance(1);assert.ok(b.projectiles.length);assert.ok(b.projectiles.every(p=>p.source===w.id&&p.sourceKind==='wreck'&&p.sourceId===99&&p.by===1));
});
check('Rotating the ammo component rotates its clear exhaust direction',()=>{
 const f=fixture([{kind:'ammo',x:10,y:4,rotation:1}]);f.hurt(0,.2);f.advance(1);assert.ok(f.projectiles.length>0);assert.ok(f.projectiles.every(p=>p.vy>Math.abs(p.vx)*3));
});
check('A rotated physical vent panel redirects the outgoing burst without treating itself as blockage',()=>{
 const f=fixture([{kind:'ammo',x:10,y:4,rotation:0},{kind:'ventPanel',x:12,y:4,rotation:1}]);f.hurt(0,.2);f.advance(1);assert.ok(f.projectiles.length>0);assert.ok(f.projectiles.every(p=>p.vy>Math.abs(p.vx)*3));assert.equal(f.events.filter(e=>e.kind==='vent-blocked').length,0);
});
check('Blast bulkheads reduce the actual internal pressure of a blocked magazine',()=>{
 const a=fixture([{kind:'ammo',x:10,y:4,rotation:0}]),b=fixture([{kind:'ammo',x:10,y:4,rotation:0},{kind:'blastBulkhead',x:9,y:4,rotation:0}]);for(const f of [a,b]){for(let y=4;y<=5;y++){const i=12+y*f.v.nx;f.v.mat[i]=1;f.v.hp[i]=255;f.v.top[i]=0;}f.v.version++;f.hurt(0,.2);f.advance(1.2);}assert.ok(a.damage.length&&b.damage.length);assert.equal(b.damage[0][3],a.damage[0][3]*.35);
});
function fragment(f,id,indices){const nx=f.v.nx,ny=f.v.ny,mat=new Uint8Array(nx*ny),hp=new Uint8Array(nx*ny),top=new Int16Array(nx*ny).fill(-1);for(const i of indices){mat[i]=f.v.mat[i];hp[i]=f.v.hp[i];top[i]=0;}const v={...f.v,mat,hp,top,version:0},b={id,isWreck:true,type:'cruiser',source:1,team:0,alive:true,x:0,y:0,vx:0,vy:0,angle:0,w:0,r:1,bodyMass:1,bodyInertia:10,model:v,vox:v};f.w.wrecks.push(b);f.controller.transferFragment(f.b,b,indices,{xmin:0,ymin:0,zmin:0});return b;}
check('Fracture partitions reserves, charge and due dates without duplication',()=>{
 const f=fixture();f.hurt(1,.2);const magazine=f.b.catastrophe.magazines[0],due=magazine.due,indices=magazine.indices.slice(),a=fragment(f,101,indices.slice(0,1)),b=fragment(f,102,indices.slice(1));assert.equal(a.catastrophe.magazines[0].reserve+b.catastrophe.magazines[0].reserve+magazine.reserve,480);assert.equal(a.catastrophe.magazines[0].due,due);assert.equal(b.catastrophe.magazines[0].due,due);assert.equal(magazine.status,'spent');D.validateBody(f.b.catastrophe);D.validateBody(a.catastrophe);D.validateBody(b.catastrophe);f.advance(4);assert.ok(Math.abs(f.projectiles.reduce((n,p)=>n+p.damage,0)-480*.6)<1e-9);
});
check('Failure follows its detached core after hull death and death is committed once',()=>{
 const f=fixture();f.hurt(0,.01);const indices=f.b.catastrophe.reactors[0].indices.slice(),w=fragment(f,103,indices);f.b.alive=false;assert.equal(f.controller.commitDeath(f.b,{by:1}),true);assert.equal(f.controller.commitDeath(f.b,{by:1}),false);f.advance(4);assert.equal(f.events.filter(e=>e.kind==='reactor-meltdown').length,1);assert.equal(w.catastrophe.reactors[0].charge,0);assert.equal(f.events.filter(e=>e.kind==='hull-loss').length,1);
});
check('Detached engines spend a deducted finite parent battery budget',()=>{
 const f=fixture(),energy=f.b.componentState.energy,w=fragment(f,104,f.b.catastrophe.engines[0].indices.slice()),charge=w.catastrophe.engines[0].charge;assert.ok(charge>0&&charge<=energy);assert.equal(f.b.componentState.energy+charge,energy);f.advance(5);assert.equal(w.catastrophe.engines[0].charge,0);const speed=Math.hypot(w.vx,w.vy);assert.ok(speed>0);f.advance(5);assert.equal(Math.hypot(w.vx,w.vy),speed);
});
check('Isolation and vent support remain physical and functional after detachment',()=>{
 const f=fixture([{kind:'reactor',x:4,y:3,rotation:0},{kind:'isolationBus',x:6,y:3,rotation:0}]);const ids=[...f.b.catastrophe.reactors[0].indices,...f.b.catastrophe.supports[0].indices],w=fragment(f,105,ids);assert.equal(w.catastrophe.supports.length,1);for(const i of w.catastrophe.reactors[0].indices)w.vox.hp[i]=51;w.vox.version++;f.controller.onDamage(w,{by:1});assert.equal(w.catastrophe.reactors[0].status,'safe');D.validateBody(w.catastrophe);
});
check('Destroying a powered detached engine terminates its finite hazard lifetime',()=>{
 const f=fixture(),w=fragment(f,106,f.b.catastrophe.engines[0].indices.slice());assert.equal(f.controller.activeHazard(w),true);for(const i of w.catastrophe.engines[0].indices)w.vox.hp[i]=0;w.vox.version++;f.advance(.1);assert.equal(w.catastrophe.engines[0].charge,0);assert.equal(f.controller.activeHazard(w),false);
});
check('Unversioned and NaN-version wreck damage invalidates health and resumes exactly after restore',()=>{
 for(const version of [undefined,NaN]){const a=fixture(),wa=fragment(a,108,a.b.catastrophe.engines[0].indices.slice());wa.vox.version=version;a.advance(1/60);assert.ok(wa.catastrophe.engines[0].charge>0);for(const i of wa.catastrophe.engines[0].indices){wa.vox.hp[i]=0;wa.vox.mat[i]=0;}const saved=a.controller.capture(),state=structuredClone(wa.catastrophe),b=fixture(),wb=fragment(b,108,b.b.catastrophe.engines[0].indices.slice());wb.catastrophe=state;wb.vox.version=version;for(const i of wb.catastrophe.engines[0].indices){wb.vox.hp[i]=0;wb.vox.mat[i]=0;}b.w.sim=a.w.sim;b.w.tick=a.w.tick;wb.vx=wa.vx;wb.vy=wa.vy;wb.w=wa.w;b.controller.restore(saved);a.advance(2);b.advance(2);assert.equal(wa.catastrophe.engines[0].charge,0);assert.equal(wb.catastrophe.engines[0].charge,0);assert.deepEqual(wa.catastrophe,wb.catastrophe);assert.deepEqual(a.controller.capture(),b.controller.capture());}
});
check('Immutable host templates avoid repeated health reads while retaining exact generic failure state',()=>{
 const revision=(b,v)=>b.vox?v.version:-1,fast=fixture(undefined,{host:{revision}}),reference=fixture();let reads=0;
 for(const f of [fast,reference]){f.b.vox=null;delete f.b.model.version;}
 const hp=fast.b.model.hp;fast.b.model.hp=new Proxy(hp,{get(target,key){if(typeof key==='string'&&/^\d+$/.test(key))reads++;const value=Reflect.get(target,key,target);return typeof value==='function'?value.bind(target):value;}});
 fast.advance(1/60);reference.advance(1/60);const first=reads;assert.ok(first>0);
 fast.advance(2);reference.advance(2);assert.equal(reads,first);assert.deepEqual(fast.b.catastrophe,reference.b.catastrophe);assert.deepEqual(fast.controller.capture(),reference.controller.capture());
 for(const f of [fast,reference]){const model=f.b.model;f.b.vox={...model,mat:model.mat.slice(),hp:model.hp.slice(),top:model.top.slice(),version:0};for(const i of f.b.catastrophe.reactors[0].indices)f.b.vox.hp[i]=51;}
 fast.advance(1/60);reference.advance(1/60);assert.equal(fast.b.catastrophe.reactors[0].status,'failing');assert.deepEqual(fast.b.catastrophe,reference.b.catastrophe);
 for(const f of [fast,reference]){for(const i of f.b.catastrophe.reactors[0].indices)f.b.vox.hp[i]=5;f.b.vox.version++;}
 fast.advance(3);reference.advance(3);assert.deepEqual(fast.b.catastrophe,reference.b.catastrophe);assert.deepEqual(fast.controller.capture(),reference.controller.capture());assert.deepEqual(fast.events,reference.events);assert.deepEqual(fast.damage.map(([body,...args])=>[body.id,...args]),reference.damage.map(([body,...args])=>[body.id,...args]));assert.deepEqual(fast.b.vox,reference.b.vox);
});
check('Host revision caching follows material identity and never caches invalid mutable revisions',()=>{
 const f=fixture(undefined,{host:{revision:(b,v)=>b.vox?v.version:-1}}),r=f.b.catastrophe.reactors[0],m=f.b.catastrophe.magazines[0];
 f.advance(1/60);assert.equal(r.health,1);
 f.b.vox={...f.v,mat:f.v.mat.slice(),hp:f.v.hp.slice(),top:f.v.top.slice()};for(const i of r.indices)f.b.vox.hp[i]=204;
 f.advance(1/60);assert.equal(r.health,.8);assert.equal(r.status,'stable');
 for(const version of [undefined,NaN]){f.b.vox.version=version;for(const i of m.indices)f.b.vox.hp[i]=0;assert.equal(f.controller.consumeAmmo(f.b,'shell',1),false);for(const i of m.indices)f.b.vox.hp[i]=255;assert.equal(f.controller.consumeAmmo(f.b,'shell',1),true);}
 f.b.vox.version=1;for(const i of r.indices)f.b.vox.hp[i]=51;f.advance(1/60);assert.equal(r.status,'failing');assert.equal(r.health,.2);
});
check('Contacts conserve linear momentum and impart contact-point torque',()=>{
 const f=fixture();f.b.x=-3;f.b.r=5;f.b.bodyMass=4;f.b.bodyInertia=20;f.b.vx=20;const b={id:20,isWreck:true,alive:true,x:3,y:1,r:5,vx:-5,vy:0,w:0,bodyMass:2,bodyInertia:12};const before=f.b.vx*f.b.bodyMass+b.vx*b.bodyMass;assert.equal(f.controller.collision(f.b,b),true);assert.ok(Math.abs(f.b.vx*f.b.bodyMass+b.vx*b.bodyMass-before)<1e-9);assert.ok(Math.abs(f.b.vy*f.b.bodyMass+b.vy*b.bodyMass)<1e-9);assert.ok(Math.abs(b.w)+Math.abs(f.b.omega)>0);assert.equal(f.damage.length,2);assert.ok(f.damage.every(a=>Number.isFinite(a[3])&&a[3]>0));
});
check('Separating or resting overlaps generate no damage and continuous contact does not repeatedly explode',()=>{
 const f=fixture();f.b.r=5;const b={id:21,isWreck:true,alive:true,x:2,y:0,r:5,vx:0,vy:0,w:0,bodyMass:2,bodyInertia:12};assert.equal(f.controller.collision(f.b,b),false);assert.equal(f.damage.length,0);f.b.vx=30;f.controller.collision(f.b,b);assert.equal(f.damage.length,2);f.b.vx=30;b.vx=0;f.w.sim=.1;f.controller.collision(f.b,b);assert.equal(f.damage.length,2);
});
check('Narrowphase rejects bounding-circle contacts across real hull holes',()=>{
 const f=fixture(undefined,{host:{contact:()=>null}});f.b.r=5;f.b.vx=10;const b={id:22,isWreck:true,alive:true,x:2,y:0,r:5,vx:0,vy:0,w:0,bodyMass:2,bodyInertia:12};assert.equal(f.controller.collision(f.b,b),false);assert.equal(f.impulses.length,0);
});
check('Live point velocity prevents a stale sampled omega from treating a separating contact as an impact',()=>{
 const f=fixture(undefined,{host:{contact:()=>({x:0,y:5,nx:1,ny:0}),pointVelocity:(b,p)=>{const omega=b.isWreck?(b.w||0):(b.driveOmega||0)+(b.impactSpin||0);return{vx:b.vx-omega*(p.y-b.y),vy:b.vy+omega*(p.x-b.x)};}}});f.b.r=6;f.b.vx=3;f.b.omega=0;f.b.impactSpin=1;const w={id:121,isWreck:true,alive:true,x:3,y:0,r:6,vx:0,vy:0,w:0,bodyMass:2,bodyInertia:12};assert.equal(f.controller.collision(f.b,w),false);assert.equal(f.impulses.length,0);assert.equal(f.damage.length,0);
});
check('Contact history expires after the last wreck leaves the world',()=>{
 const f=fixture(),q=f.controller.capture();q.contacts=[['s:1|w:122',0]];f.controller.restore(q);assert.equal(f.w.wrecks.length,0);f.w.sim=3;f.controller.step();assert.deepEqual(f.controller.capture().contacts,[]);
});
check('Swept broadphase sends a fast crossing to physical narrowphase even after current bounds separate',()=>{
 let tested=0;const f=fixture(undefined,{host:{contact:()=>{tested++;return{x:-1,y:0,nx:-1,ny:0};}}});f.b.r=1;f.b.px=f.b.x=0;f.b.py=f.b.y=0;const w={id:24,isWreck:true,alive:true,x:20,y:0,px:-20,py:0,r:1,vx:2400,vy:0,w:0,bodyMass:1,bodyInertia:1};f.w.wrecks.push(w);f.controller.step();assert.equal(tested,1);assert.equal(f.impulses.length,2);assert.equal(f.damage.length,2);assert.ok(w.vx<2400);
});
check('Fast swept impulses and local damage use each surviving material point, preserving linear momentum',()=>{
 const ap={x:0,y:1},bp={x:20,y:-1},f=fixture(undefined,{host:{contact:()=>({x:-2,y:0,nx:-1,ny:0,aPoint:ap,bPoint:bp})}});f.b.r=1;f.b.px=f.b.x=0;f.b.py=f.b.y=0;f.b.bodyMass=3;f.b.bodyInertia=12;const w={id:25,isWreck:true,alive:true,x:20,y:0,px:-20,py:0,r:1,vx:120,vy:0,w:0,bodyMass:2,bodyInertia:4};f.w.wrecks.push(w);const px=f.b.vx*f.b.bodyMass+w.vx*w.bodyMass,py=f.b.vy*f.b.bodyMass+w.vy*w.bodyMass;f.controller.step();assert.deepEqual(f.impulses.map(i=>[i.x,i.y]),[[ap.x,ap.y],[bp.x,bp.y]]);assert.deepEqual(f.damage.map(d=>[d[1],d[2]]),[[ap.x,ap.y],[bp.x,bp.y]]);assert.ok(Math.abs(f.b.vx*f.b.bodyMass+w.vx*w.bodyMass-px)<1e-9);assert.ok(Math.abs(f.b.vy*f.b.bodyMass+w.vy*w.bodyMass-py)<1e-9);assert.ok(Math.abs(f.b.omega)>0&&Math.abs(w.w)>0);const e=f.events.find(e=>e.kind==='debris-impact');assert.equal(e.x,-2);assert.equal(e.y,0);
});
check('Debris avoidance is modest and respects a player order',()=>{
 const f=fixture();f.b.vx=20;f.w.wrecks.push({id:23,isWreck:true,alive:true,x:20,y:0,r:10});const wanted={x:15,y:2},out=f.controller.avoidance(f.b,wanted);assert.ok(out.x<wanted.x&&wanted.x-out.x<12);assert.equal(out.y,2);f.b.order={kind:'move'};assert.deepEqual(f.controller.avoidance(f.b,wanted),wanted);
});
check('Supplied repair is the only operation that replenishes spent magazines',()=>{
 const f=fixture();f.controller.consumeAmmo(f.b,'shell',480);assert.equal(f.controller.repair(f.b,{supplied:false}),false);assert.equal(f.b.catastrophe.magazines[0].reserve,0);assert.equal(f.controller.repair(f.b,{supplied:true}),true);assert.equal(f.b.catastrophe.magazines[0].reserve,480);
});
check('A supplied pristine-model refit rebuilds fractured component geometry without merging fragment stores',()=>{
 const f=fixture(),pristine={...f.b.model,mat:f.v.mat.slice(),hp:f.v.hp.slice(),top:f.v.top.slice(),version:0};f.controller.consumeAmmo(f.b,'shell',123);const taken=[...f.b.catastrophe.reactors[0].indices,...f.b.catastrophe.magazines[0].indices,...f.b.catastrophe.engines[0].indices],w=fragment(f,109,taken),detached=structuredClone(w.catastrophe),history=structuredClone(f.b.catastrophe.timeline),death=f.b.catastrophe.deathCommitted;for(const i of taken){f.v.mat[i]=0;f.v.hp[i]=0;f.v.top[i]=-1;}f.v.version++;assert.equal(f.b.catastrophe.magazines[0].indices.length,0);f.b.model=pristine;f.b.vox=null;assert.equal(f.controller.repair(f.b,{supplied:false}),false);assert.equal(f.b.catastrophe.magazines[0].reserve,0);assert.equal(f.controller.repair(f.b,{supplied:true}),true);const s=f.b.catastrophe;assert.deepEqual(s.timeline.slice(0,history.length),history);assert.equal(s.deathCommitted,death);assert.equal(s.reactors[0].indices.length,4);assert.equal(s.reactors[0].initialCells,4);assert.equal(s.reactors[0].initialHP,4*255);assert.equal(s.reactors[0].capacity,160);assert.equal(s.reactors[0].charge,160);assert.equal(s.reactors[0].status,'stable');assert.equal(s.magazines[0].indices.length,2);assert.equal(s.magazines[0].capacity,480);assert.equal(s.magazines[0].reserve,480);assert.equal(s.engines[0].indices.length,2);assert.deepEqual(w.catastrophe,detached);assert.equal(w.catastrophe.magazines[0].reserve,357);D.validateBody(s);assert.equal(f.controller.consumeAmmo(f.b,'shell',480),true);assert.equal(f.controller.consumeAmmo(f.b,'shell',1),false);
});
check('A supplied pristine-model refit preserves already committed pending failure energy',()=>{
 const f=fixture(),r=f.b.catastrophe.reactors[0],saved=f.controller.capture();r.status='spent';r.charge=0;saved.serial=1;saved.queue.push({id:'catastrophe-v1:hazard:1:s:1:0:reactor:0',body:'s:1',component:r.uid,kind:'reactor',at:0,energy:33,radius:14,by:1,sourceId:99,cause:'committed failure'});f.controller.restore(saved);f.b.vox=null;const queue=f.controller.capture().queue;f.controller.repair(f.b,{supplied:true});assert.deepEqual(f.controller.capture().queue,queue);assert.equal(f.b.catastrophe.reactors[0].charge,0);assert.equal(f.b.catastrophe.reactors[0].status,'spent');f.controller.step();assert.equal(f.controller.capture().queue.length,0);assert.equal(f.events.filter(e=>e.kind==='reactor-breach').length,1);assert.equal(f.events.find(e=>e.kind==='reactor-breach').energy,33);
});
check('Pending hazards never drop when more than one tick budget is queued',()=>{
 const f=fixture();const q=f.controller.capture(),r=f.b.catastrophe.reactors[0];r.status='spent';r.charge=0;for(let i=0;i<150;i++)q.queue.push({id:'budget:'+i,body:'s:1',component:r.uid,kind:'reactor',at:0,energy:1,radius:5,by:1,sourceId:99,cause:'stress'});f.controller.restore(q);assert.equal(f.controller.step().pending,86);assert.equal(f.controller.step().pending,22);assert.equal(f.controller.step().pending,0);assert.equal(f.events.filter(e=>e.kind==='reactor-breach').length,150);
});
check('Queued failure transfers its original finite energy to a fragment without retaining an orphan',()=>{
 const f=fixture(),r=f.b.catastrophe.reactors[0],q=f.controller.capture();r.status='spent';r.charge=0;q.queue.push({id:'catastrophe-v1:hazard:1:s:1:0:reactor:0',body:'s:1',component:r.uid,kind:'reactor',at:0,energy:30,radius:14,by:1,sourceId:99,cause:'failure'});q.serial=1;f.controller.restore(q);const w=fragment(f,107,r.indices.slice()),next=f.controller.capture();assert.equal(next.queue.length,1);assert.equal(next.queue[0].body,'w:107');assert.equal(next.queue[0].energy,30);assert.equal(f.controller.activeHazard(w),true);f.controller.step();assert.equal(f.controller.capture().queue.length,0);
});
check('Explicit body retirement removes its pending hazards and contacts while preserving unrelated work',()=>{
 const f=fixture(),r=f.b.catastrophe.reactors[0],w=fragment(f,110,r.indices.slice()),q=f.controller.capture(),core=w.catastrophe.reactors[0];core.status='spent';core.charge=0;q.serial=2;q.queue.push({id:'catastrophe-v1:hazard:1:'+core.uid+':reactor:0',body:'w:110',component:core.uid,kind:'reactor',at:0,energy:40,radius:14,by:1,sourceId:99,cause:'retired failure'},{id:'catastrophe-v1:hazard:2:s:1:1:magazine:1',body:'s:1',component:f.b.catastrophe.magazines[0].uid,kind:'magazine',at:0,energy:2,radius:4,by:1,sourceId:99,cause:'unrelated'});q.contacts.push(['s:1|w:110',0],['s:10|w:111',0]);f.controller.restore(q);assert.equal(f.controller.activeHazard(w),true);const childTimeline=structuredClone(w.catastrophe.timeline);assert.equal(f.controller.retireBody(w),1);f.w.wrecks=[];const saved=f.controller.capture();D.validate(saved);D.validateBody(w.catastrophe);assert.equal(saved.queue.length,1);assert.equal(saved.queue[0].body,'s:1');assert.deepEqual(saved.contacts,[['s:10|w:111',0]]);assert.equal(f.controller.activeHazard(w),false);assert.equal(w.catastrophe.deathCommitted,true);assert.deepEqual(w.catastrophe.timeline,childTimeline);f.advance(2);assert.equal(f.events.filter(e=>e.cause==='retired failure').length,0);assert.equal(f.controller.retireBody(w),0);
});
check('Micro-fragment detection uses actual loaded hazard cells and finite detach power',()=>{
 const f=fixture(),reactor=f.b.catastrophe.reactors[0],magazine=f.b.catastrophe.magazines[0],engine=f.b.catastrophe.engines[0];assert.equal(f.controller.hasHazardCells(f.b,[reactor.indices[0]]),true);assert.equal(f.controller.hasHazardCells(f.b,new Uint32Array([magazine.indices[0]])),true);assert.equal(f.controller.hasHazardCells(f.b,[engine.indices[0]]),true);f.b.componentState.energy=0;assert.equal(f.controller.hasHazardCells(f.b,[engine.indices[0]]),false);f.controller.scram(f.b,reactor.part);assert.equal(f.controller.hasHazardCells(f.b,[reactor.indices[0]]),false);f.controller.consumeAmmo(f.b,'shell',480);assert.equal(f.controller.hasHazardCells(f.b,[magazine.indices[0]]),false);magazine.reserve=1;const cell=magazine.indices[0];f.v.mat[cell]=0;f.v.version++;assert.equal(f.controller.hasHazardCells(f.b,[cell]),false);assert.equal(f.controller.hasHazardCells(f.b,[0]),false);
});
check('Descendant timelines deduplicate inherited events and retain deterministic causal order',()=>{
 const f=fixture();f.hurt(0,.01);const baseline=f.controller.timeline(f.b),w=fragment(f,111,f.b.catastrophe.reactors[0].indices.slice());f.advance(2);const perBody=f.controller.timeline(f.b),combined=f.controller.timeline(f.b,{descendants:true});assert.deepEqual(perBody.slice(0,baseline.length),baseline);assert.ok(combined.some(e=>e.kind==='section-detached'));assert.ok(combined.some(e=>e.kind==='reactor-meltdown'));assert.equal(new Set(combined.map(e=>e.id)).size,combined.length);assert.equal(combined.filter(e=>e.id===baseline[0].id).length,1);assert.ok(combined.every((e,i)=>i===0||e.at>=combined[i-1].at));assert.deepEqual(f.controller.timeline(w,{descendants:true}),combined);combined[0].cause='changed externally';assert.notEqual(f.controller.timeline(f.b,{descendants:true})[0].cause,'changed externally');const other=fixture();other.b.catastrophe.origin='s:unrelated';f.w.ships.push(other.b);assert.equal(f.controller.timeline(f.b,{descendants:true}).length,combined.length);
});
check('Descendant failure history survives wreck cleanup and save/restore with one causal identity',()=>{
 const a=fixture();a.hurt(0,.01);const wa=fragment(a,123,a.b.catastrophe.reactors[0].indices.slice());a.advance(.4);const saved=a.controller.capture(),parent=structuredClone(a.b.catastrophe),child=structuredClone(wa.catastrophe),b=fixture(),wb=fragment(b,123,b.b.catastrophe.reactors[0].indices.slice());b.b.catastrophe=parent;wb.catastrophe=child;b.v.hp.set(a.v.hp);wb.vox.hp.set(wa.vox.hp);b.v.version=a.v.version;wb.vox.version=wa.vox.version;b.w.sim=a.w.sim;b.w.tick=a.w.tick;b.controller.restore(saved);a.advance(2);b.advance(2);assert.deepEqual(a.b.catastrophe,b.b.catastrophe);assert.deepEqual(wa.catastrophe,wb.catastrophe);assert.deepEqual(a.controller.capture(),b.controller.capture());const id=a.controller.timeline(wa).find(e=>e.kind==='reactor-meltdown').id;a.controller.retireBody(wa);b.controller.retireBody(wb);a.w.wrecks=[];b.w.wrecks=[];const history=a.controller.timeline(a.b,{descendants:true});assert.equal(history.filter(e=>e.id===id).length,1);assert.equal(a.controller.timeline(a.b).filter(e=>e.id===id).length,1);assert.deepEqual(history,b.controller.timeline(b.b,{descendants:true}));a.controller.restore(a.controller.capture());assert.equal(a.controller.timeline(a.b,{descendants:true}).filter(e=>e.id===id).length,1);
});
check('Imported retained ancestors receive identical future child and grandchild outcomes across reset and restore',()=>{
 for(const grandchild of [false,true]){
  const parts=[{kind:'ammo',x:10,y:4,rotation:0}],a=fixture(parts);a.hurt(0,.2);
  let child=fragment(a,361,a.b.catastrophe.magazines[0].indices.slice());
  a.controller.commitDeath(a.b,{by:1});a.b.alive=false;a.w.ships=[];
  if(grandchild){const previous=child;child=fragment({...a,b:previous,v:previous.vox},362,previous.catastrophe.magazines[0].indices.slice());a.controller.retireBody(previous);a.w.wrecks=[child];}
  a.advance(.2);
  const b=fixture(parts),retained=structuredClone(a.b),wreck=structuredClone(child),snapshot=a.controller.capture();
  b.w.ships=[];b.w.wrecks=[wreck];b.w.sim=a.w.sim;b.w.tick=a.w.tick;
  b.controller.restore(snapshot);b.controller.linkOrigins([retained]);
  assert.deepEqual(retained.catastrophe,a.b.catastrophe);assert.deepEqual(wreck.catastrophe,child.catastrophe);
  // The import bridge is derived and must not affect the authoritative save.
  assert.deepEqual(b.controller.capture(),snapshot);assert.equal(b.w.ships.length,0);
  a.events.length=b.events.length=a.projectiles.length=b.projectiles.length=0;
  for(const reset of [false,true]){
   if(reset){const saved=b.controller.capture();b.controller.reset();b.controller.restore(saved);b.controller.linkOrigins([retained]);}
   a.advance(1);b.advance(1);
   assert.deepEqual(retained.catastrophe,a.b.catastrophe);assert.deepEqual(wreck.catastrophe,child.catastrophe);assert.deepEqual(b.controller.capture(),a.controller.capture());
   assert.deepEqual(b.events,a.events);assert.deepEqual(b.projectiles,a.projectiles);assert.equal(b.w.ships.length,0);
  }
  const bursts=retained.catastrophe.timeline.filter(e=>e.kind==='magazine-burst');assert.ok(bursts.length>=3);assert.equal(new Set(bursts.map(e=>e.id)).size,bursts.length);
  b.controller.retireBody(wreck);b.w.wrecks=[];
  assert.deepEqual(b.controller.timeline(retained),a.controller.timeline(a.b));
  assert.deepEqual(b.controller.timeline(retained,{descendants:true}),a.controller.timeline(a.b,{descendants:true}));
 }
});
check('An unavailable original never promotes intermediate wrecks into causal ancestors after restore',()=>{
 const parts=[{kind:'ammo',x:10,y:4,rotation:0}],a=fixture(parts);a.hurt(0,.2);
 let parent=fragment(a,361,a.b.catastrophe.magazines[0].indices.slice());
 a.controller.commitDeath(a.b,{by:1});a.b.alive=false;a.w.ships=[];a.advance(.2);
 // The original is absent from the saved reachable graph. Only its active
 // physical section and the authoritative controller can be reconstructed.
 const b=fixture(parts);let loaded=structuredClone(parent);
 b.w.ships=[];b.w.wrecks=[loaded];b.w.sim=a.w.sim;b.w.tick=a.w.tick;
 b.controller.restore(a.controller.capture());b.controller.linkOrigins([]);
 assert.deepEqual(b.w,a.w);
 a.events.length=b.events.length=a.projectiles.length=b.projectiles.length=0;
 for(let i=0;i<2;i++){
  const before=structuredClone(parent.catastrophe.timeline),next=fragment({...a,b:parent,v:parent.vox},362+i,parent.catastrophe.magazines[0].indices.slice()),resumed=fragment({...b,b:loaded,v:loaded.vox},362+i,loaded.catastrophe.magazines[0].indices.slice());
  assert.deepEqual(parent.catastrophe.timeline,before);assert.deepEqual(loaded.catastrophe,parent.catastrophe);assert.deepEqual(resumed.catastrophe,next.catastrophe);
  parent=next;loaded=resumed;a.advance(.3);b.advance(.3);
  assert.deepEqual(b.w,a.w);assert.deepEqual(b.controller.capture(),a.controller.capture());
 }
 a.advance(1.6);b.advance(1.6);
 assert.deepEqual(b.w,a.w);assert.deepEqual(b.controller.capture(),a.controller.capture());assert.deepEqual(b.events,a.events);assert.deepEqual(b.projectiles,a.projectiles);
 assert.ok(a.events.some(e=>e.kind==='magazine-burst'));assert.equal(loaded.catastrophe.magazines[0].reserve,0);
});
check('Invalid restore rejects transactionally without mutating the running controller',()=>{
 const f=fixture();f.hurt(0,.2);const before=f.controller.capture();assert.throws(()=>f.controller.restore({...before,serial:NaN}));assert.deepEqual(f.controller.capture(),before);assert.throws(()=>f.controller.step(Infinity));assert.throws(()=>f.controller.step(-1));
});
check('Saving during a fuse resumes exactly for 120 ordered steps',()=>{
 const a=fixture();a.hurt(0,.01);a.hurt(1,.2);a.advance(.4);const snapshot=a.controller.capture(),body=structuredClone(a.b.catastrophe),sim=a.w.sim,tick=a.w.tick;const b=fixture();b.b.catastrophe=body;b.w.sim=sim;b.w.tick=tick;for(let i=0;i<a.v.hp.length;i++){b.v.hp[i]=a.v.hp[i];b.v.mat[i]=a.v.mat[i];}b.v.version=a.v.version;b.controller.restore(snapshot);a.events.length=b.events.length=0;a.advance(2);b.advance(2);assert.deepEqual(b.b.catastrophe,a.b.catastrophe);assert.deepEqual(b.controller.capture(),a.controller.capture());assert.deepEqual(b.events,a.events);assert.deepEqual(b.projectiles,a.projectiles);
});
check('Presentation ring behavior and random sources cannot affect authoritative hazards',()=>{
 const old=Math.random;Math.random=()=>{throw Error('world random is forbidden');};try{const f=fixture();f.hurt(0,.01);f.hurt(1,.2);f.advance(5);assert.ok(f.events.some(e=>e.kind==='reactor-meltdown'));}finally{Math.random=old;}
});
check('Empty hazard queues avoid rebuilding the fleet index while contact expiry still runs',()=>{
 let shipReads=0;const w={sim:3,tick:180,wrecks:[],get ships(){shipReads++;return[];}},c=D.create({world:()=>w});
 const saved=c.capture();saved.contacts=[['s:1|w:2',0]];c.restore(saved);
 assert.deepEqual(c.step(),{resolved:0,pending:0,hazards:0});assert.equal(shipReads,1);
 assert.deepEqual(c.capture(),{version:D.VERSION,serial:0,queue:[],contacts:[],completed:[]});
});
check('Mixed collision buckets preserve independent swept pair order, impulses, damage and events',()=>{
 const key=b=>(b.isWreck?'w:':'s:')+b.id;
 const make=()=>{
  const actors=[];for(let i=0;i<15;i++){const isWreck=i>=10;actors.push({id:[2,10,1,21,3,100,11,8,31,6,2,10,1,21,3][i],isWreck,
   alive:i!==6,transit:i===7,warp:i===8?1:0,x:130+(i%5)*19,y:145+Math.floor(i/5)*12,px:i===13?-210:130+(i%5)*19,py:145+Math.floor(i/5)*12,
   vx:(i%3-1)*90,vy:(i%4-2)*20,r:i===13?12:70,angle:i*.07,omega:0,w:0,bodyMass:2+i*.3,bodyInertia:40+i*3,team:i%2});}
  const w={ships:actors.filter(b=>!b.isWreck).reverse(),wrecks:actors.filter(b=>b.isWreck).reverse(),sim:0,tick:0},log=[];
  const c=D.create({world:()=>w,contact(a,b){log.push(['contact',key(a),key(b)]);if(a.id===100||b.id===100)return null;
   const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;return{x:(a.x+b.x)/2,y:(a.y+b.y)/2+3,nx:dx/d,ny:dy/d};},
   impulse(b,x,y,jx,jy){log.push(['impulse',key(b),x,y,jx,jy]);b.vx+=jx/b.bodyMass;b.vy+=jy/b.bodyMass;const dw=((x-b.x)*jy-(y-b.y)*jx)/b.bodyInertia;if(b.isWreck)b.w+=dw;else b.omega+=dw;},
   damage(b,...args){log.push(['damage',key(b),...args]);},effect(e){log.push(['event',e]);}});
  return{w,c,log};
 };
 const actual=make(),expected=make();
 function independentPairs(w){
  // Enumerate prior actors directly at each swept cell; this oracle does not
  // use the production bucket implementation or its partitioned lists.
  const bodies=[...w.ships,...w.wrecks].filter(b=>b.alive!==false&&!b.transit&&!(b.warp>0)).sort((a,b)=>key(a).localeCompare(key(b))),seen=new Set(),out=[];
  const bounds=b=>({x0:Math.floor((Math.min(b.x,b.px)-b.r)/160),x1:Math.floor((Math.max(b.x,b.px)+b.r)/160),y0:Math.floor((Math.min(b.y,b.py)-b.r)/160),y1:Math.floor((Math.max(b.y,b.py)+b.r)/160)});
  for(let i=0;i<bodies.length;i++){const b=bodies[i],box=bounds(b);for(let y=box.y0;y<=box.y1;y++)for(let x=box.x0;x<=box.x1;x++)for(const a of bodies.slice(0,i)){
   if(!a.isWreck&&!b.isWreck)continue;const prior=bounds(a);if(x<prior.x0||x>prior.x1||y<prior.y0||y>prior.y1)continue;const pair=key(a)+'|'+key(b);if(seen.has(pair))continue;seen.add(pair);out.push([a,b]);
  }}return out;
 }
 let meaningful=0;for(const time of [0,.1,.6,3.1]){
  actual.w.sim=expected.w.sim=time;actual.w.tick++;expected.w.tick++;
  actual.c.step();const wrecks=expected.w.wrecks;expected.w.wrecks=[];expected.c.step();expected.w.wrecks=wrecks;
  for(const [a,b]of independentPairs(expected.w))expected.c.collision(a,b);
  assert.deepEqual(actual.log,expected.log);assert.deepEqual(actual.w,expected.w);assert.deepEqual(actual.c.capture(),expected.c.capture());
  meaningful+=actual.log.filter(e=>e[0]==='impulse').length;actual.log.length=expected.log.length=0;
 }
 assert.ok(meaningful>20);assert.ok(actual.c.capture().serial>0);
});
check('A wreck-only avoidance query retains exact generic ordering and player control',()=>{
 const wrecks=[{id:2,isWreck:true,alive:true,x:20,y:0,r:12},{id:10,isWreck:true,alive:true,x:-18,y:5,r:9},{id:1,isWreck:true,alive:false,x:1,y:0,r:20},{id:3,isWreck:true,alive:true,x:1,y:0,r:4}],ships=[{id:44,alive:true,x:2,y:0,r:30}];
 let genericReads=0,fastReads=0;const slow=D.create({query(){genericReads++;return[...wrecks,...ships];}}),fast=D.create({query(){throw Error('The full ship query is unnecessary');},wreckQuery(){fastReads++;return wrecks.toReversed();}});
 const b={id:22,alive:true,x:0,y:0,vx:28,vy:-4,r:14},wanted={x:15,y:2};
 assert.deepEqual(fast.avoidance(b,wanted),slow.avoidance(b,wanted));assert.equal(genericReads,1);assert.equal(fastReads,1);
 b.order={kind:'move'};assert.deepEqual(fast.avoidance(b,wanted),wanted);assert.equal(fastReads,1);b.order=null;b.alive=false;assert.deepEqual(fast.avoidance(b,wanted),wanted);assert.equal(fastReads,1);
 const empty=D.create({wreckQuery:()=>null,query(){throw Error('An empty wreck index remains authoritative');}});b.alive=true;assert.deepEqual(empty.avoidance(b,wanted),wanted);
});
console.log(`Dramatic destruction: ${passed} contracts passed.`);
