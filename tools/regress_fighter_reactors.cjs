'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),D=require('../modular/js/23-destruction-core.js'),C=require('../modular/js/10-component-core.js'),assets=require('../modular/js/07-v2-assets.js'),Combat=require('../modular/js/13-combat-refinement.js');
const main=fs.readFileSync(path.join(__dirname,'../modular/js/03-main.js'),'utf8');
const damageSource=main.slice(main.indexOf('function damageHull('),main.indexOf('function nearestSolidPatch(')),finishSource=main.slice(main.indexOf('function finishDamage('),main.indexOf('function flushDamage('));
assert.ok(damageSource.includes('opts.reactorCells')&&finishSource.includes('compactFighters'),'Exercise actual masked damage and compact core-loss branches');
let checks=0;const check=(name,fn)=>{fn();checks++;console.log('PASS '+name);};
function fixture({compact=true,type='fighter',callback=true}={}){
 const model=C.compile(C.refit(C.preset('aegis',type,assets)),{radius:type==='fighter'?3.025:40}),v={...model,mat:model.mat.slice(),hp:model.hp.slice(),top:model.top.slice(),version:0};
 const b={id:1,type,team:0,model,vox:v,alive:true,x:100,y:100,angle:0,vx:0,vy:0,r:model.boundingRadius,bodyMass:1,bodyInertia:5,d:{hp:type==='fighter'?95:1000},hp:type==='fighter'?95:1000,warp:0,transit:null,systems:{core:1,engine:1},damageSites:[],damageBy:-1,componentState:{health:model.blueprint.parts.map(()=>1),energy:30,output:C.outputs(model.blueprint)}};
 const neighbors=[0,1].map((team,i)=>{const q=structuredClone(b);q.id=i+2;q.team=team;q.x+=12+i*8;return q;});
 const w={ships:[b,...neighbors],wrecks:[],rounds:[],sim:0,tick:0},events=[],damage=[],impulses=[],projectiles=[],deaths=[],batch=new Map();let controller;
 const env={cleanVisuals:false,sciFiEnabled:false,DT:1/60,gameEdition:'v3',compactFighters:compact,catastropheEnabled:true,exoticsEnabled:false,warshipCombat:true,Components:C,Combat,V2Assets:assets,V2Core:{writableMaterial(){}},damageBatch:batch,destruction:{removed:0,impacts:0},combatStats:{fracturePasses:0},ARMOR_RESIST:[0,1.25,.72,.42,.7,.45,.35,.35,1.3,.85],simulation:{deferTopology:false},shouldDeferGameAction:()=>false,
  clamp:(v,a,z)=>Math.max(a,Math.min(z,v)),hullData:q=>q.vox||q.model,editableHull:q=>q.vox||q.model,toHull:(q,x,y)=>{const h=q.vox||q.model,c=Math.cos(q.angle),s=Math.sin(q.angle),dx=x-q.x,dy=y-q.y;return{x:(dx*c+dy*s)/h.cs+h.nx/2,y:(-dx*s+dy*c)/h.cs+h.ny/2};},
  absorbShield:(q,e)=>e,chipAt(){},chronicleDamage(){},markDamagePending(){},recordImpactCommit(){},resolveDamageBake(){},splitHull(){},expansionMotion:()=>null,updateMassProperties(){},inheritExpansionMotion(){},
  refreshSystems(q){const volume=q.vox||q.model;volume.version++;volume.count=volume.mat.reduce((n,m)=>n+(m!==0),0);const normal=C.outputs(q.model.blueprint),out=C.outputs(q.model.blueprint,C.health(q.model,volume));q.systems.core=out.core/Math.max(1,normal.core);},destroy(q,by){if(q.alive){q.alive=false;deaths.push({id:q.id,by});}},get sim(){return w.sim;},get catastrophe(){return controller;}};
 require('./legacy_presentation_fixture.cjs')(env);
 // Keep time/controller live inside the extracted actual functions.
 const keys=Object.keys(env).filter(k=>!['sim','catastrophe'].includes(k)),runtime=Function(...keys,'world','cat','"use strict";'+damageSource.replace(/\bsim\b/g,'world().sim')+finishSource.replaceAll('catastrophe.onDamage','cat().onDamage')+'; return{damageHull,finishDamage};')(...keys.map(k=>env[k]),()=>w,()=>controller);
 const host={components:C,world:()=>w,hull:q=>q.vox||q.model,effect:e=>events.push(e),impulse:(...a)=>impulses.push(a),projectile:p=>projectiles.push(p),
  damage(q,...a){damage.push([q.id,...a]);return runtime.damageHull(q,...a);},
  localReactorFailure(q,r,e){damage.push([q.id,e.x,e.y,e.energy,'own reactor']);runtime.damageHull(q,e.x,e.y,e.energy,1,0,'internal',e.by,{bypassShield:true,sourceId:e.sourceId,catastrophe:e.id,cause:'fighter reactor failure',defer:true,reactorCells:new Set(r.indices)});}};
 if(callback)host.smallReactor=q=>compact&&q.type==='fighter';controller=D.create(host);for(const q of w.ships)controller.initShip(q);
 const hurt=(q,h)=>{const r=q.catastrophe.reactors[0],volume=q.vox||q.model;for(const i of r.indices)volume.hp[i]=Math.floor(volume.hp[i]*h);volume.version++;controller.onDamage(q,{by:1,sourceId:99,cause:'test reactor hit'});};
 const advance=seconds=>{for(let k=0;k<Math.ceil(seconds*60);k++){w.sim+=1/60;w.tick++;controller.step(1/60);for(const q of [...batch.keys()])runtime.finishDamage(q);}};
 return{b,v,w,neighbors,controller,events,damage,impulses,projectiles,deaths,batch,runtime,hurt,advance};
}
check('Actual stock compact fighter reactor failure destroys only core material; touching magazine and adjacent allies/enemies stay unchanged',()=>{
 const f=fixture(),b=f.b,r=b.catastrophe.reactors[0],magazines=b.catastrophe.magazines.map(m=>({uid:m.uid,cells:m.indices.map(i=>[i,f.v.mat[i],f.v.hp[i]]),reserve:m.reserve})),neighbors=structuredClone(f.neighbors);
 f.hurt(b,.3);f.advance(4);
 assert.equal(r.charge,0);assert.equal(r.status,'spent');assert.equal(b.alive,false);assert.equal(f.deaths.length,1);
 for(const m of magazines){const current=b.catastrophe.magazines.find(q=>q.uid===m.uid);assert.equal(current.reserve,m.reserve);assert.equal(current.status,'stable');for(const [i,mat,hp]of m.cells){assert.equal(f.v.mat[i],mat);assert.equal(f.v.hp[i],hp);}}
 assert.deepEqual(f.neighbors,neighbors);assert.ok(f.damage.length);assert.ok(f.damage.every(row=>row[0]===b.id));assert.equal(f.impulses.length,0);assert.equal(f.projectiles.length,0);assert.equal(f.events.filter(e=>e.kind==='magazine-burst').length,0);
 const failures=f.events.filter(e=>/reactor-(breach|meltdown)/.test(e.kind));assert.equal(failures.length,1);assert.equal(failures[0].compact,true);assert.equal(failures[0].duration,.3);assert.ok(failures[0].radius<=b.r*.8);assert.equal(f.batch.size,0);D.validate(f.controller.capture());
});
check('Physically removing a compact fighter core kills it, while archived coreless remnant behavior stays unchanged',()=>{
 for(const compact of [true,false]){const f=fixture({compact});f.hurt(f.b,0);f.batch.set(f.b,{removed:0,x:100,y:100,by:1,sourceId:99,cause:'actual core hit'});f.runtime.finishDamage(f.b);assert.equal(f.b.alive,!compact);assert.equal(f.deaths.length,compact?1:0);}
});
function fragment(f,id,indices){const parent=f.b,v=f.v,volume={...v,mat:new Uint8Array(v.mat.length),hp:new Uint8Array(v.hp.length),top:new Int16Array(v.top.length).fill(-1),version:0};for(const i of indices){volume.mat[i]=v.mat[i];volume.hp[i]=v.hp[i];volume.top[i%v.plane]=Math.floor(i/v.plane);}const b={...parent,id,type:parent.type,isWreck:true,source:parent.id,model:volume,vox:volume,r:1.5,w:0,componentState:undefined,damageSites:[],d:{hp:95},alive:true};delete b.catastrophe;f.w.wrecks.push(b);f.controller.transferFragment(parent,b,indices,{xmin:0,ymin:0,zmin:0});return b;}
check('Charged detached fighter cores remain local after their original actor disappears, including an exact120-step save continuation',()=>{
 const a=fixture();a.hurt(a.b,.05);const child=fragment(a,10,a.b.catastrophe.reactors[0].indices.slice());a.w.ships=a.neighbors;a.advance(.2);
 const state=structuredClone(a.w),snapshot=a.controller.capture(),b=fixture();Object.assign(b.w,state);b.controller.restore(snapshot);b.controller.linkOrigins([]);a.events.length=b.events.length=0;a.damage.length=b.damage.length=0;
 const neighbors=structuredClone(a.neighbors);a.advance(2);b.advance(2);
 assert.deepEqual(b.w,a.w);assert.deepEqual(b.controller.capture(),a.controller.capture());assert.deepEqual(b.events,a.events);assert.deepEqual(b.damage,a.damage);assert.deepEqual(a.neighbors,neighbors);
 assert.ok(a.damage.length&&a.damage.every(row=>row[0]===child.id));assert.equal(child.catastrophe.reactors[0].charge,0);assert.equal(child.catastrophe.reactors[0].status,'spent');assert.equal(a.events.filter(e=>/reactor-(breach|meltdown)/.test(e.kind)).length,1);
});
check('Absent/disabled compact callbacks preserve full legacy fighter reactor blast behavior exactly; capitals keep collateral',()=>{
 const a=fixture({compact:false}),b=fixture({compact:false,callback:false});for(const f of [a,b]){f.hurt(f.b,.05);f.advance(4);}assert.deepEqual(a.w,b.w);assert.deepEqual(a.events,b.events);assert.deepEqual(a.damage,b.damage);assert.deepEqual(a.impulses,b.impulses);assert.deepEqual(a.controller.capture(),b.controller.capture());assert.ok(a.damage.some(row=>row[0]!==a.b.id));assert.ok(a.events.some(e=>e.kind==='reactor-meltdown'&&!e.compact&&e.radius>40));
 for(const type of ['cruiser','bomber']){const f=fixture({type});f.hurt(f.b,.05);f.advance(4);assert.ok(f.damage.some(row=>row[0]!==f.b.id));assert.ok(f.events.some(e=>e.kind==='reactor-meltdown'&&!e.compact&&e.radius>40));}
});
check('Compact zero-radius diagnostic actors emit finite small core indicators; warning/scram never advertise a blast area',()=>{
 const f=fixture();f.b.r=0;f.hurt(f.b,.5);f.controller.scram(f.b);const events=f.events.filter(e=>e.kind.startsWith('reactor-'));assert.ok(events.length>=2);for(const e of events){assert.equal(e.compact,true);assert.equal(e.radius,.5);assert.ok(Number.isFinite(e.duration));}assert.equal(f.damage.length,0);
});
check('Fighter hull loss, detachment, debris impacts and engine exhaustion copy small transient art metadata without changing physical state or saved timelines',()=>{
 const run=compact=>{const f=fixture({compact});f.controller.commitDeath(f.b,{by:1});const child=fragment(f,20,f.b.catastrophe.engines[0].indices.slice());child.x=f.b.x+3;f.b.vx=30;assert.equal(f.controller.collision(f.b,child),true);const engine=child.catastrophe.engines[0];for(const i of engine.indices)child.vox.hp[i]=0;child.vox.version++;f.controller.onDamage(child,{by:1});return f;};
 const compact=run(true),legacy=run(false),kinds=['hull-loss','section-detached','debris-impact','engine-exhausted'];
 for(const kind of kinds){const events=compact.events.filter(e=>e.kind===kind);assert.ok(events.length,kind+' must use a real controller event');for(const e of events){const body=e.body==='s:1'?compact.b:compact.w.wrecks.find(b=>'w:'+b.id===e.body);assert.equal(e.compact,true);assert.equal(e.duration,.3);assert.equal(e.radius,Math.max(.5,Math.min(32,body.r*.8)));}}
 assert.ok(legacy.events.every(e=>e.compact===undefined));assert.deepEqual(compact.w,legacy.w);assert.deepEqual(compact.controller.capture(),legacy.controller.capture());
 assert.deepEqual(compact.events.map(({compact:tag,radius,duration,...e})=>e),legacy.events.map(({compact:tag,radius,duration,...e})=>e));
 for(const b of [compact.b,...compact.w.wrecks])assert.ok(b.catastrophe.timeline.every(e=>!('compact'in e)&&!('radius'in e)&&!('duration'in e)));
});
console.log(JSON.stringify({checks,fails:0}));
