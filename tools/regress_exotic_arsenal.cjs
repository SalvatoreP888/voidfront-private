'use strict';
// Geometry, material, impulse and exact-continuation contracts, independent of art.
const assert=require('node:assert/strict');
const Arsenal=require('../modular/js/25-exotic-arsenal.js');
const tests=[];
function test(name,fn){fn();tests.push(name);}
const copy=o=>JSON.parse(JSON.stringify(o));
function ship(id,x,y,team=1,mass=20,nx=7,ny=7){const plane=nx*ny,mat=Array(plane).fill(1),hp=Array(plane).fill(200),model={nx,ny,nz:1,plane,cs:2,mat,hp,top:Array(plane).fill(0),version:0,partAt:Array(plane).fill(0),blueprint:{parts:[{kind:'stormseed'},{kind:'keelhook'},{kind:'coronaCage'},{kind:'ripcord'},{kind:'crossStitch'},{kind:'vectorBrake'},{kind:'tidalYoke'},{kind:'periapsis'},{kind:'arcFork'}]}};return{id,_gen:0,x,y,px:x,py:y,vx:0,vy:0,angle:0,omega:0,r:Math.hypot(nx,ny),team,alive:true,bodyMass:mass,bodyInertia:mass*10,model,vox:model,componentState:{health:Array(9).fill(1),output:{core:1,power:1,bridge:1,ammo:1},energy:10000},ammo:100};}
function wreck(id,x,y,mass=10){const b=ship(id,x,y,1,mass,3,3);b.isWreck=true;delete b.componentState;return b;}
function key(b){return(b.isWreck?'wreck':'ship')+':'+b.id+':'+(b._gen||0);}
function cellPoint(b,i){const v=b.vox,xy=i%v.plane,y=Math.floor(xy/v.nx),x=xy-y*v.nx,c=Math.cos(b.angle),s=Math.sin(b.angle),lx=(x+.5-v.nx/2)*v.cs,ly=(y+.5-v.ny/2)*v.cs;return{x:b.x+lx*c-ly*s,y:b.y+lx*s+ly*c};}
function slab(a,b,low,high){let lo=0,hi=1;for(const k of ['x','y']){const d=b[k]-a[k];if(Math.abs(d)<1e-12){if(a[k]<low[k]||a[k]>high[k])return null;}else{let x=(low[k]-a[k])/d,y=(high[k]-a[k])/d;if(x>y)[x,y]=[y,x];lo=Math.max(lo,x);hi=Math.min(hi,y);if(lo>hi)return null;}}return lo;}
function circle(a,b,c,r){const dx=b.x-a.x,dy=b.y-a.y,px=a.x-c.x,py=a.y-c.y,A=dx*dx+dy*dy,B=2*(px*dx+py*dy),C=px*px+py*py-r*r,D=B*B-4*A*C;if(C<=0)return 0;if(D<0||!A)return null;const t=(-B-Math.sqrt(D))/(2*A);return t>=0&&t<=1?t:null;}
function fixture(actors,physical=[]){let w={ships:actors,wrecks:physical,rounds:[],sim:0,tick:0},terrain=[],damage=[],impulses=[],effects=[],nextRound=0;
 const host={world:()=>w,dt:1/60,hull:b=>b.vox,pose:(b,p)=>({x:b.x,y:b.y+(p===1?3:0)}),supported:(b,p)=>!!b?.alive&&!b.isWreck&&b.componentState.health[p]>=.25&&b.componentState.output.power>0&&b.componentState.output.core>0&&b.componentState.output.bridge>0,
  power(b,p,cost){if(!host.supported(b,p)||b.componentState.energy<cost)return false;b.componentState.energy-=cost;return true;},canAmmo:(b,k,n)=>b.ammo>=n,consumeAmmo(b,k,n){if(b.ammo<n)return false;b.ammo-=n;return true;},refundPower(b,p,n){b.componentState.energy+=n;},
  firstContact(x0,y0,x1,y1,opts={}){const a={x:x0,y:y0},z={x:x1,y:y1};let closest=null,tbest=Infinity;for(const box of terrain){const t=slab(a,z,box.low,box.high);if(t!==null&&t<tbest){tbest=t;closest={kind:'terrain',x:x0+(x1-x0)*t,y:y0+(y1-y0)*t};}}
   for(const b of [...w.ships,...w.wrecks]){if(opts.terrainOnly||!b.alive||opts.ignoreIds?.includes(key(b))||opts.ignoreId===b.id&&opts.ignoreKind===(b.isWreck?'wreck':'ship'))continue;if(b.shield>0){const t=circle(a,z,b,b.r+3);if(t!==null&&t<tbest){tbest=t;closest={body:b,kind:'shield',x:x0+(x1-x0)*t,y:y0+(y1-y0)*t,shieldIndex:0};}}
    const v=b.vox,c=Math.cos(b.angle),s=Math.sin(b.angle),local=q=>({x:(q.x-b.x)*c+(q.y-b.y)*s,y:-(q.x-b.x)*s+(q.y-b.y)*c}),la=local(a),lz=local(z);for(let i=0;i<v.mat.length;i++)if(v.mat[i]){const xy=i%v.plane,y=Math.floor(xy/v.nx),x=xy-y*v.nx,low={x:(x-v.nx/2)*v.cs,y:(y-v.ny/2)*v.cs},high={x:low.x+v.cs,y:low.y+v.cs},t=slab(la,lz,low,high);if(t!==null&&t<tbest){tbest=t;closest={body:b,kind:b.isWreck?'wreck':'hull',cell:i,partIndex:v.partAt[xy]??-1,x:x0+(x1-x0)*t,y:y0+(y1-y0)*t};}}
   }return closest;},
  projectile(spec){const p={...copy(spec),id:++nextRound};w.rounds.push(p);return p;},
  damage(b,d){damage.push({bodyId:b.id,...copy(d)});if(d.contactKind==='shield'&&b.shield>0){b.shield=Math.max(0,b.shield-d.amount);return;}if(Number.isInteger(d.cell)&&b.vox.mat[d.cell]){b.vox.hp[d.cell]=Math.max(0,b.vox.hp[d.cell]-d.amount);if(b.vox.hp[d.cell]===0){b.vox.mat[d.cell]=0;b.vox.top[d.cell%b.vox.plane]=-1;b.vox.version++;}}},
  impulse(b,j){impulses.push({bodyId:b.id,...copy(j)});b.vx+=j.jx/b.bodyMass;b.vy+=j.jy/b.bodyMass;b.omega+=((j.x-b.x)*j.jy-(j.y-b.y)*j.jx)/b.bodyInertia;},effect:e=>effects.push(copy(e))};
 let controller=Arsenal.create(host);
 return{host,get world(){return w;},get controller(){return controller;},terrain,damage,impulses,effects,fire(kind,source=actors[0],target=actors[1],p=Arsenal.KEYS.indexOf(kind)){return controller.fire({ship:source,partIndex:p,pose:host.pose(source,p),target,weapon:kind});},
  attach(kind,target,cell,source=actors[0],mountPart=0,pair=0){const q=cellPoint(target,cell),saved=controller.snapshot();saved.serial=Math.max(saved.serial+1,pair);controller.restore(saved);return controller.onProjectileHit({kind:kind==='seed'?'stormseed':kind==='hook'?'keelhook':kind==='stitch'?'crossStitch':'tidalYoke',exotic:{kind,ownerId:source.id,ownerGen:0,mountPart,serial:saved.serial,pair}},{body:target,kind:target.isWreck?'wreck':'hull',cell,partIndex:0,...q});},
  step(n=1,move=false){for(let k=0;k<n;k++){w.tick++;w.sim=w.tick/60;controller.update();if(move)for(const b of [...w.ships,...w.wrecks]){b.px=b.x;b.py=b.y;b.x+=b.vx/60;b.y+=b.vy/60;b.angle+=b.omega/60;}}},
  checkpoint(){return{w:copy(w),state:controller.snapshot()};},load(checkpoint){w=copy(checkpoint.w);for(const b of [...w.ships,...w.wrecks])b.vox=b.model;controller=Arsenal.create(host);controller.restore(checkpoint.state);},all(){return{world:copy(w),state:controller.snapshot()};}};
}
test('Arc-Fork checks the first physical surface and spends a finite three-hop discharge',()=>{const a=ship(1,-40,0,0),targets=[ship(2,0,0),ship(3,80,0),ship(4,160,0),ship(5,240,0),ship(6,320,0)],f=fixture([a,...targets]);assert.equal(f.fire('arcFork'),true);assert.equal(f.controller.diagnostic().arcContacts,4);assert.equal(new Set(f.damage.map(d=>d.bodyId)).size,4);assert.ok(f.damage.reduce((n,d)=>n+d.amount,0)<=22);assert.equal(f.damage.some(d=>d.bodyId===6),false);const q=fixture([ship(1,-40,0,0),ship(2,0,0),ship(3,80,0)]);q.terrain.push({low:{x:-20,y:-10},high:{x:-18,y:10}});q.fire('arcFork');assert.equal(q.damage.length,0);q.terrain.length=0;q.world.ships[1].shield=40;q.step(120);q.fire('arcFork');assert.equal(q.damage.length,1);assert.equal(q.damage[0].contactKind,'shield');});
test('Stormseeds are finite physical interceptable darts and attach to the actual unshielded cell',()=>{const f=fixture([ship(1,-40,0,0),ship(2,0,0)]);f.fire('stormseed');const p=f.world.rounds[0];assert.equal(p.kind,'stormseed');assert.ok(Number.isFinite(p.vx)&&p.maxAge>0);assert.equal(f.controller.state().anchors.length,0);const target=f.world.ships[1];assert.equal(f.controller.onProjectileHit(p,{body:target,kind:'shield',x:-13,y:0,shieldIndex:0}),true);assert.equal(f.controller.state().anchors.length,0);f.attach('seed',target,21);assert.equal(f.controller.state().anchors[0].cell,21);assert.equal(f.controller.renderData().anchors[0].x,cellPoint(target,21).x);f.step(541);assert.equal(f.controller.state().anchors.length,0);});
test('Corona Cage requires two surviving conducting anchors, charges, then damages only their finite path',()=>{const f=fixture([ship(1,-40,0,0),ship(2,0,0)]),b=f.world.ships[1];assert.equal(f.fire('coronaCage'),false);f.attach('seed',b,21);assert.equal(f.fire('coronaCage'),false);f.attach('seed',b,27);assert.equal(f.fire('coronaCage'),true);f.step(65);assert.equal(f.damage.length,0);f.step(2);assert.equal(f.controller.diagnostic().circuits,1);assert.equal(f.damage.length,7);assert.ok(Math.abs(f.damage.reduce((n,d)=>n+d.amount,0)-62)<1e-9);assert.equal(f.damage.every(d=>d.cell>=21&&d.cell<=27),true);});
test('Broken paths and insulation cancel Corona rather than reaching disconnected material',()=>{for(const insulated of [false,true]){const f=fixture([ship(1,-40,0,0),ship(2,0,0)]),b=f.world.ships[1];f.attach('seed',b,21);f.attach('seed',b,27);f.fire('coronaCage');for(let y=0;y<7;y++){const i=3+y*7;if(insulated){b.model.blueprint.parts[0].kind='isolationBus';b.vox.partAt[i]=0;}else{b.vox.mat[i]=0;b.vox.top[i]=-1;}}b.vox.version++;f.step(120);assert.equal(f.controller.diagnostic().circuits,0);assert.equal(f.damage.length,0);}});
test('Detached isolation material keeps its saved conductivity and invalid wreck revisions never reuse stale paths',()=>{const s=ship(1,-40,0,0),fragment=wreck(1,0,0),f=fixture([s],[fragment]);fragment.catastrophe={supports:[{kind:'isolationBus',indices:[1,4,7],initialHP:600}]};f.attach('seed',fragment,3,s,0);f.attach('seed',fragment,5,s,0);assert.equal(f.fire('coronaCage',s,fragment,2),false);for(const revision of [undefined,NaN,0]){const q=fixture([ship(1,-40,0,0),ship(2,0,0)]),b=q.world.ships[1];b.vox.version=revision;q.attach('seed',b,21);q.attach('seed',b,27);assert.equal(q.fire('coronaCage'),true);for(let y=0;y<7;y++){b.vox.mat[3+y*7]=0;b.vox.top[3+y*7]=-1;}q.step(120);assert.equal(q.controller.diagnostic().circuits,0);assert.equal(q.damage.length,0);}});
test('Keelhook exerts equal opposite contact-point tension and ends on lost supports',()=>{const f=fixture([ship(1,-100,0,0),ship(2,0,0)]),s=f.world.ships[0],t=f.world.ships[1];f.attach('hook',t,0,s,1);f.step();assert.ok(t.vx<0&&s.vx>0);assert.ok(Math.abs(t.vx*t.bodyMass+s.vx*s.bodyMass)<1e-10);assert.ok(Math.abs(t.omega)>0);assert.equal(f.impulses.length,2);s.componentState.health[1]=0;f.step();assert.equal(f.controller.state().links.length,0);const n=f.impulses.length;f.step(120);assert.equal(f.impulses.length,n);});
test('Cross-Stitch catches a fast swept crossing of surviving hull cells, with shield counterplay',()=>{for(const shield of [0,100]){const s=ship(1,-100,-100,0),left=ship(2,-50,0),right=ship(3,50,0),fast=ship(4,0,20,1,10,3,3);fast.py=-20;fast.shield=shield;const f=fixture([s,left,right,fast]);f.attach('stitch',left,24,s,4,80);f.attach('stitch',right,24,s,4,80);f.step();assert.ok(f.damage.some(d=>d.bodyId===4));const hit=f.damage.find(d=>d.bodyId===4);assert.equal(hit.contactKind,shield?'shield':'hull');assert.ok(f.controller.diagnostic().cuts>0);if(shield)assert.equal(fast.vox.hp[hit.cell],200);}});
test('Cross-Stitch does not cut stationary noncrossing hulls and breaks against terrain',()=>{const s=ship(1,-100,-100,0),left=ship(2,-50,0),right=ship(3,50,0),far=ship(4,0,40);const f=fixture([s,left,right,far]);f.attach('stitch',left,24,s,4,80);f.attach('stitch',right,24,s,4,80);f.step(20);assert.equal(f.damage.length,0);f.terrain.push({low:{x:-2,y:-2},high:{x:2,y:2}});f.step();assert.equal(f.controller.state().links.length,0);});
test('Cross-Stitch breaks against terrain hidden behind a nearer crossing hull before either hull is cut',()=>{const s=ship(1,-100,-100,0),left=ship(2,-50,0),right=ship(3,50,0),front=ship(4,-20,0),behind=ship(5,20,0),f=fixture([s,left,right,front,behind]);f.attach('stitch',left,24,s,4,80);f.attach('stitch',right,24,s,4,80);f.terrain.push({low:{x:0,y:-10},high:{x:2,y:10}});assert.equal(f.host.firstContact(-50,0,50,0,{ignoreIds:[key(left),key(right)]}).body,front);assert.equal(f.host.firstContact(-50,0,50,0,{ignoreIds:[key(left),key(right)],terrainOnly:true}).kind,'terrain');f.step();assert.equal(f.controller.state().links.length,0);assert.equal(f.damage.length,0);});
test('Immediate material removal cancels paired loads when the first dart loses support before its partner arrives',()=>{
 for(const kind of ['stitch','tag'])for(const detached of [false,true]){const s=ship(1,-100,0,0),b=detached?wreck(3,0,0):ship(2,0,0),f=fixture(detached?[s]:[s,b],detached?[b]:[]),part=kind==='stitch'?4:6;f.host.immediateMaterial=()=>true;f.attach(kind,b,0,s,part,80);b.vox.mat[0]=0;b.vox.top[0]=-1;b.vox.version++;assert.equal(f.attach(kind,b,1,s,part,80),true);assert.equal(f.controller.state().links.length,0);f.step();assert.equal(f.controller.state().anchors.length,1);assert.equal(f.damage.length,0);assert.equal(f.impulses.length,0);}
 const s=ship(1,-100,0,0),old=ship(2,0,0),next=ship(3,50,0),f=fixture([s,old,next]);f.host.immediateMaterial=()=>true;f.attach('stitch',old,0,s,4,80);old.alive=false;assert.equal(f.attach('stitch',next,0,s,4,80),true);assert.equal(f.controller.state().links.length,0);
});
test('Ripcord stresses a real weak connection, and has no attack without an established hook',()=>{const s=ship(1,-200,0,0),b=ship(2,0,0,1,30,9,3),f=fixture([s,b]);assert.equal(f.fire('ripcord',s,b,3),false);b.vox.mat.fill(0);b.vox.top.fill(-1);for(const i of [9,10,11,12,13,14,15,16,17,0,1,2,6,7,8,18,19,20,24,25,26]){b.vox.mat[i]=1;b.vox.top[i]=0;}b.vox.hp[12]=.5;b.vox.version++;f.attach('hook',b,9,s,1);assert.equal(f.fire('ripcord',s,b,3),true);f.step(100);assert.equal(b.vox.mat[12],0);assert.ok(f.damage.some(d=>d.kind==='ripcord'&&d.cell===12));assert.equal(b.vox.mat[0],1);});
test('Vector Brake changes momentum at a real hit and heavy targets resist the same capped impulse',()=>{const deltas=[];for(const mass of [10,1000]){const a=ship(1,-40,0,0),b=ship(2,0,0,1,mass),f=fixture([a,b]);b.vx=100;f.fire('vectorBrake');deltas.push(100-b.vx);assert.ok(Math.abs((b.vx-100)*mass+a.vx*a.bodyMass)<1e-9);assert.equal(f.controller.diagnostic().brakes,1);}assert.ok(deltas[0]>deltas[1]*5);const f=fixture([ship(1,-40,0,0),ship(2,0,0)]);f.world.ships[1].shield=100;f.fire('vectorBrake');assert.equal(f.impulses.length,0);assert.equal(f.damage[0].contactKind,'shield');});
test('Vector Brake opposes actual rotating contact velocity without reversing it or inventing stationary motion',()=>{const a=ship(1,-40,0,0),b=ship(2,0,0),f=fixture([a,b]);b.omega=2;f.fire('vectorBrake',a,b,5);assert.ok(b.omega>0&&b.omega<2);const j=f.impulses.find(i=>i.bodyId===2),before=2*(j.x-b.x),after=b.vy+b.omega*(j.x-b.x);assert.ok(Math.abs(after)<Math.abs(before));assert.equal(Math.sign(after),Math.sign(before));const q=fixture([ship(1,-40,0,0),ship(2,0,0)]);q.fire('vectorBrake');assert.equal(q.world.ships[1].vx,0);assert.equal(q.world.ships[1].vy,0);});
test('Repeated Vector Brakes read live host contact velocity after impulses update impactSpin rather than sampled omega',()=>{const a=ship(1,-40,0,0),b=ship(2,0,0),f=fixture([a,b]);b.omega=b.driveOmega=.5;b.impactSpin=0;f.host.pointVelocity=(body,p)=>({x:body.vx-(body.driveOmega+body.impactSpin)*(p.y-body.y),y:body.vy+(body.driveOmega+body.impactSpin)*(p.x-body.x)});f.host.impulse=(body,j)=>{body.vx+=j.jx/body.bodyMass;body.vy+=j.jy/body.bodyMass;body.impactSpin=clampSpin((body.impactSpin||0)+((j.x-body.x)*j.jy-(j.y-body.y)*j.jx)/body.bodyInertia);};function clampSpin(v){return Math.max(-1.4,Math.min(1.4,v));}let speed=3.5;for(const part of [0,2,3,4]){a.model.blueprint.parts[part].kind='vectorBrake';assert.equal(f.fire('vectorBrake',a,b,part),true);const contactVy=b.vy+(b.driveOmega+b.impactSpin)*-7;assert.ok(contactVy<0);assert.ok(Math.abs(contactVy)<speed);speed=Math.abs(contactVy);}assert.equal(b.omega,.5);assert.ok(b.driveOmega+b.impactSpin>0);});
test('Tidal Yoke needs two real tags on one connected body and applies opposed loads to their real path',()=>{const s=ship(1,-40,0,0),b=ship(2,0,0),f=fixture([s,b]);f.attach('tag',b,21,s,6,80);f.step();assert.equal(f.impulses.length,0);f.attach('tag',b,27,s,6,80);f.step(30);assert.ok(f.controller.diagnostic().yokes>0);assert.ok(Math.abs(b.vx*b.bodyMass)<1e-8);assert.ok(f.damage.some(d=>d.kind==='tidalYoke'&&d.cell===24));b.vox.mat[21]=0;b.vox.top[21]=-1;f.step();assert.equal(f.controller.state().links.length,0);});
test('Periapsis captures and releases one original physical wreck with equal opposite powered reaction',()=>{const s=ship(1,0,0,0,100),t=ship(2,150,0),payload=wreck(1,35,0,8),f=fixture([s,t],[payload]);assert.equal(f.fire('periapsis',s,t,7),true);assert.equal(f.controller.state().claims.length,1);assert.equal(f.world.wrecks[0],payload);f.step(90);assert.equal(f.controller.diagnostic().releases,1);assert.equal(f.controller.state().claims.length,0);assert.equal(f.world.wrecks.length,1);assert.equal(f.world.wrecks[0],payload);assert.ok(payload.vx>0);assert.ok(Math.abs(payload.vx*payload.bodyMass+s.vx*s.bodyMass)<1e-8);const q=fixture([ship(1,0,0,0,100),ship(2,150,0)],[wreck(1,35,0,1000)]);assert.equal(q.fire('periapsis',q.world.ships[0],q.world.ships[1],7),false);});
test('Cradle claims cannot duplicate wreck ownership and release safely on mount loss or refracture',()=>{const s=ship(1,0,0,0,100),t=ship(2,150,0),payload=wreck(1,35,0),f=fixture([s,t],[payload]);f.fire('periapsis',s,t,7);assert.equal(f.fire('periapsis',s,t,8),false);s.componentState.health[7]=0;f.step();assert.equal(f.controller.state().claims.length,0);assert.equal(f.world.wrecks.length,1);s.componentState.health[7]=1;f.step(400);f.fire('periapsis',s,t,7);f.controller.remapBody(payload,wreck(2,35,0),new Map([[0,0]]));assert.equal(f.controller.state().claims.length,0);});
test('Attachment transfer preserves exact cell, expiry and identity when actual material detaches',()=>{const s=ship(1,-40,0,0),b=ship(2,0,0),f=fixture([s,b]);f.attach('seed',b,24);const before=f.controller.state().anchors[0],fragment=wreck(8,0,0);f.world.wrecks.push(fragment);f.controller.remapBody(b,fragment,new Map([[24,4]]));const after=f.controller.state().anchors[0];assert.equal(after.id,before.id);assert.equal(after.expires,before.expires);assert.equal(after.cell,4);assert.equal(after.bodyKind,'wreck');assert.equal(after.bodyId,8);f.step();assert.equal(f.controller.state().anchors.length,1);});
test('Weapon activation obeys actual power, ammo, cooldown and support; renderer never advances state',()=>{const f=fixture([ship(1,-40,0,0),ship(2,0,0)]),s=f.world.ships[0];s.componentState.output.power=0;assert.equal(f.fire('arcFork'),false);s.componentState.output.power=1;s.ammo=0;const energy=s.componentState.energy;assert.equal(f.fire('stormseed'),false);assert.equal(s.componentState.energy,energy);s.ammo=2;assert.equal(f.fire('crossStitch'),true);assert.equal(s.ammo,0);assert.equal(f.world.rounds.length,2);assert.equal(f.fire('crossStitch'),false);const before=f.controller.snapshot();for(let i=0;i<20;i++)f.controller.renderData();assert.deepEqual(f.controller.snapshot(),before);});
test('Anchor darts lead moving contacts while retaining the firing hull momentum',()=>{const s=ship(1,0,0,0),t=ship(2,100,0),f=fixture([s,t]);s.vx=40;t.vy=100;f.fire('stormseed',s,t,0);const p=f.world.rounds[0],time=100/p.vx;assert.ok(time>0&&time<p.maxAge);assert.ok(Math.abs(p.y+p.vy*time-(t.y+t.vy*time))<1e-10);assert.ok(Math.abs(Math.hypot(p.vx-s.vx,p.vy-s.vy)-420)<1e-10);});
test('Single and paired exotic volleys inherit live muzzle motion and conserve initialized world linear and angular momentum',()=>{
 for(const kind of ['stormseed','keelhook','crossStitch','tidalYoke']){
  const s=ship(1,17,-23,0,200),t=ship(2,250,20),second=ship(3,270,70),f=fixture([s,t,second]);
  Object.assign(s,{vx:37,vy:-19,angle:.4,comX:3,comY:-2,bodyInertia:4000,driveOmega:.3,impactSpin:.12,omega:-1.1});t.vx=-12;t.vy=26;second.vx=8;second.vy=-14;
  const cx=s.x+Math.cos(s.angle)*s.comX-Math.sin(s.angle)*s.comY,cy=s.y+Math.sin(s.angle)*s.comX+Math.cos(s.angle)*s.comY;
  f.host.pose=b=>({x:b.x+8,y:b.y+7});const start=f.host.pose(s),spin=s.driveOmega+s.impactSpin,muzzle={x:s.vx-spin*(start.y-cy),y:s.vy+spin*(start.x-cx)};
  const before={x:s.bodyMass*s.vx,y:s.bodyMass*s.vy,angular:s.bodyMass*(cx*s.vy-cy*s.vx)+s.bodyInertia*spin,mass:s.bodyMass,ammo:s.ammo,energy:s.componentState.energy};
  let velocityReads=0;f.host.pointVelocity=(body,q)=>{velocityReads++;const w=body.driveOmega+body.impactSpin;return{x:body.vx-w*(q.y-cy),y:body.vy+w*(q.x-cx)};};
  const initialize=f.host.projectile;f.host.projectile=spec=>{const p=initialize(spec);p.mass=f.world.rounds.length===1?.75:1.25;return p;};
  f.host.impulse=(body,j)=>{f.impulses.push({bodyId:body.id,...copy(j)});body.vx+=j.jx/body.bodyMass;body.vy+=j.jy/body.bodyMass;body.impactSpin+=((j.x-cx)*j.jy-(j.y-cy)*j.jx)/body.bodyInertia;};
  assert.equal(f.fire(kind,s,t,Arsenal.KEYS.indexOf(kind)),true);const rounds=f.world.rounds,paired=['crossStitch','tidalYoke'].includes(kind);
  assert.equal(rounds.length,paired?2:1);assert.equal(velocityReads,1);assert.equal(f.impulses.length,1);assert.equal(s.bodyMass,before.mass);assert.equal(s.omega,-1.1);
  for(const p of rounds){assert.equal(p.x,start.x);assert.equal(p.y,start.y);assert.ok(Math.abs(Math.hypot(p.vx-muzzle.x,p.vy-muzzle.y)-Arsenal.SETTINGS[kind].speed)<1e-10,kind+' pre-volley launch frame');}
  const momentum=rounds.reduce((sum,p)=>({x:sum.x+p.mass*p.vx,y:sum.y+p.mass*p.vy,angular:sum.angular+p.mass*(p.x*p.vy-p.y*p.vx)}),{x:0,y:0,angular:0}),reaction=f.impulses[0];
  assert.equal(reaction.x,start.x);assert.equal(reaction.y,start.y);assert.ok(Math.abs(reaction.jx+momentum.x)<1e-10);assert.ok(Math.abs(reaction.jy+momentum.y)<1e-10);
  assert.ok(Math.abs(s.bodyMass*s.vx+momentum.x-before.x)<1e-9,kind+' absolute x momentum');assert.ok(Math.abs(s.bodyMass*s.vy+momentum.y-before.y)<1e-9,kind+' absolute y momentum');
  assert.ok(Math.abs(s.bodyMass*(cx*s.vy-cy*s.vx)+s.bodyInertia*(s.driveOmega+s.impactSpin)+momentum.angular-before.angular)<1e-8,kind+' absolute angular momentum');
  assert.equal(s.ammo,before.ammo-rounds.length);assert.equal(s.componentState.energy,before.energy-Arsenal.SETTINGS[kind].energy);assert.equal(f.controller.state().mounts[0].cooldown,Arsenal.SETTINGS[kind].cd);
 }
});
test('Generic projectile hosts retain their COM launch fallback and react only to returned initialized positive mass',()=>{
 for(const result of ['undefined','missing-mass','initialized']){
  const s=ship(1,0,0,0),t=ship(2,200,0),f=fixture([s,t]);s.vx=31;s.vy=-7;s.omega=.8;const before={vx:s.vx,vy:s.vy};
  const create=f.host.projectile;f.host.projectile=spec=>{const p=create(spec);if(result==='undefined')return undefined;if(result==='initialized')p.mass=.4;return p;};
  assert.equal(f.fire('keelhook',s,t,1),true);const p=f.world.rounds[0];assert.ok(Math.abs(Math.hypot(p.vx-before.vx,p.vy-before.vy)-Arsenal.SETTINGS.keelhook.speed)<1e-10);
  if(result==='initialized'){assert.equal(f.impulses.length,1);assert.ok(Math.abs(s.bodyMass*(s.vx-before.vx)+p.mass*p.vx)<1e-10);assert.ok(Math.abs(s.bodyMass*(s.vy-before.vy)+p.mass*p.vy)<1e-10);}
  else{assert.equal(f.impulses.length,0);assert.equal(s.vx,before.vx);assert.equal(s.vy,before.vy);}
 }
});
test('Snapshots continue charged circuit, tension, paired tags and controlled wreck exactly for 120 ticks',()=>{const s=ship(1,-100,0,0,100),b=ship(2,0,0,1,60),payload=wreck(1,-70,30,5),f=fixture([s,b],[payload]);f.attach('seed',b,21,s,0);f.attach('seed',b,27,s,0);f.attach('hook',b,0,s,1);f.attach('tag',b,21,s,6,80);f.attach('tag',b,27,s,6,80);f.fire('coronaCage',s,b,2);f.fire('ripcord',s,b,3);f.fire('periapsis',s,b,7);f.step(20);const checkpoint=f.checkpoint();assert.ok(checkpoint.state.links.some(l=>l.kind==='corona'));assert.ok(checkpoint.state.links.some(l=>l.kind==='tidal'));assert.equal(checkpoint.state.claims.length,1);f.step(120,true);const expected=f.all();const resumed=fixture([]);resumed.load(checkpoint);resumed.step(120,true);assert.deepEqual(resumed.all(),expected);});
test('Validation rejects corrupt gameplay transactionally and stale generations clean up safely',()=>{const f=fixture([ship(1,-40,0,0),ship(2,0,0)]);f.attach('hook',f.world.ships[1],21,f.world.ships[0],1);const original=f.controller.snapshot();for(const change of [s=>s.links[0].energy=Infinity,s=>s.anchors[0].cell=-1,s=>s.version='unknown-v1',s=>s.links[0].a=999,s=>s.anchors.push(copy(s.anchors[0])),s=>s.anchors[0].pair=s.serial+1]){const bad=copy(original);change(bad);assert.throws(()=>f.controller.restore(bad));assert.deepEqual(f.controller.snapshot(),original);}f.world.ships[1]._gen=1;f.step();assert.equal(f.controller.state().anchors.length,0);assert.equal(f.controller.state().links.length,0);});
test('Metadata and controller publish matching range, cycle, power, charge and payload rules',()=>{const expansion=require('../modular/js/24-faction-expansion.js');for(const kind of Arsenal.KEYS){const kit=expansion.weapons[kind],settings=Arsenal.SETTINGS[kind];for(const field of ['range','energy','cd','speed','jumps','jumpRange','duration','charge','pathLimit','maxPayloadMass'])if(settings[field]!==undefined)assert.equal(kit[field],settings[field],kind+' '+field);}assert.equal(Arsenal.VERSION,expansion.VERSION);});
test('Host nearby indices and fallback grids preserve lightning order and newly attached swept stitch loads',()=>{
 const exercise=nearby=>{const s=ship(1,-100,-100,0),left=ship(2,-50,0),right=ship(3,50,0),fast=ship(4,0,20,1,10,3,3),f=fixture([s,left,right,fast]);
  if(nearby)f.host.nearby=()=>[...f.world.wrecks,...f.world.ships].reverse();
  fast.py=-20;
  // Initial fire builds identity/nearby state before any stitch links exist.
  assert.equal(f.fire('arcFork',s,left,8),true);
  f.attach('stitch',left,24,s,4,80);f.attach('stitch',right,24,s,4,80);f.step();
  assert.ok(f.damage.some(d=>d.bodyId===fast.id&&d.kind==='crossStitch'));
  return{all:f.all(),damage:f.damage,impulses:f.impulses,diagnostic:f.controller.diagnostic()};
 };
 assert.deepEqual(exercise(true),exercise(false));
});
test('Empty and cooldown-only arsenal presentation reads no world and never advances authoritative state',()=>{
 const f=fixture([ship(1,-40,0,0),ship(2,0,0)]),original=f.host.world;
 const empty=f.controller.snapshot();f.host.world=()=>{throw Error('Empty presentation queried the world');};assert.deepEqual(f.controller.renderData(),{anchors:[],links:[],claims:[]});assert.deepEqual(f.controller.snapshot(),empty);
 f.host.world=original;assert.equal(f.fire('arcFork'),true);const cooldown=f.controller.snapshot();assert.ok(cooldown.mounts[0].cooldown>0);f.host.world=()=>{throw Error('Cooldown-only presentation queried the world');};
 for(let i=0;i<20;i++)assert.deepEqual(f.controller.renderData(),{anchors:[],links:[],claims:[]});assert.deepEqual(f.controller.snapshot(),cooldown);
});
test('Clear and successful restore release prior battle actors even when disabled presentation never queries the world',()=>{
 // Reachability is the contract: an empty renderer and disabled controller
 // cannot rely on a future query to release a previously indexed fleet.
 // A child with explicit GC keeps this suite's normal invocation unchanged.
 const script=`
  const assert=require('node:assert/strict'),Arsenal=require(${JSON.stringify(require.resolve('../modular/js/25-exotic-arsenal.js'))});
  const empty=()=>({version:Arsenal.VERSION,serial:0,anchors:[],links:[],claims:[],mounts:[]});
  const boundary=()=>new Promise(resolve=>setImmediate(resolve));
  function scenario(mode){
   let world={ships:[],wrecks:[],tick:1,sim:0},disabled=false;
   const controller=Arsenal.create({world(){if(disabled)throw Error('Disabled battle queried the world');return world;}});
   const source={id:1,_gen:0,x:0,y:0,r:2,alive:true},wreck={id:2,_gen:0,x:10,y:0,r:5000,alive:true,isWreck:true};
   world.ships.push(source);world.wrecks.push(wreck);
   const anchors=[1,2].map(id=>({id,kind:'stitch',ownerId:1,ownerGen:0,mountPart:0,bodyId:2,bodyGen:0,bodyKind:'wreck',cell:id-1,partIndex:-1,pair:3,expires:5,health:1}));
   controller.restore({...empty(),serial:3,anchors,links:[{id:3,kind:'stitch',ownerId:1,ownerGen:0,mountPart:0,a:1,b:2,expires:5,length:0,charge:0,energy:10}]});
   // Public contact handling hydrates identity, normal and swept indices.
   // The oversized wreck also occupies the swept overflow list.
   assert.equal(controller.onProjectileHit({exotic:{kind:'invalid'}},null),true);
   const victims=[new WeakRef(source),new WeakRef(wreck)];world={ships:[],wrecks:[],tick:2,sim:0};disabled=true;
   if(mode==='clear')controller.clear();
   else{
    if(mode==='restore-after-invalid'){
     const before=controller.snapshot();assert.throws(()=>controller.restore({...empty(),version:'invalid'}));assert.deepEqual(controller.snapshot(),before);
     assert.equal(victims.every(ref=>ref.deref()!==undefined),true);
    }
    const next=empty();if(mode==='restore-cooldown')next.mounts.push({ownerId:99,ownerGen:0,mountPart:0,kind:'arcFork',cooldown:1,charge:0});controller.restore(next);
   }
   const before=controller.snapshot();for(let i=0;i<20;i++)assert.deepEqual(controller.renderData(),{anchors:[],links:[],claims:[]});assert.deepEqual(controller.snapshot(),before);
   return{controller,victims};
  }
  (async()=>{
   for(const mode of ['clear','restore-empty','restore-cooldown','restore-after-invalid']){
    const row=scenario(mode);let released=false;
    for(let i=0;i<32;i++){
     // WeakRef dereference retains a victim until the current job ends.
     // Cross a macrotask before each GC and never retain the referent.
     await boundary();global.gc();released=row.victims.every(ref=>ref.deref()===undefined);if(released)break;
    }
    assert.equal(released,true,mode+' retained actors from the previous battle');
    assert.deepEqual(row.controller.renderData(),{anchors:[],links:[],claims:[]});
   }
   console.log('Four prior-world clear/restore lifecycles release both actor kinds');
  })().catch(error=>{console.error(error);process.exitCode=1;});
 `;
 const output=require('node:child_process').execFileSync(process.execPath,['--expose-gc','-e',script],{encoding:'utf8',timeout:15000});
 assert.match(output,/Four prior-world clear\/restore lifecycles release both actor kinds/);
});
console.log(JSON.stringify({ok:true,version:Arsenal.VERSION,contracts:tests.length,tests},null,2));
