'use strict';
// Exercise the actual death partition, fragment builder, rigid motion, mass
// properties, impulses, contact controller, and portable wreck save codec.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../modular/js/10-component-core.js'),A=require('../modular/js/07-v2-assets.js'),D=require('../modular/js/23-destruction-core.js'),E=require('../modular/js/25-exotic-arsenal.js'),Codec=require('../modular/js/05-save-codec.js');
const main=fs.readFileSync(require.resolve('../modular/js/03-main.js'),'utf8');
function extract(name){
 const start=main.indexOf('function '+name+'(');assert.ok(start>=0,name+' exists');let depth=0,quote=null,line=false,block=false;
 for(let i=main.indexOf('{',start);i<main.length;i++){const c=main[i],n=main[i+1];if(line){if(c==='\n')line=false;continue;}if(block){if(c==='*'&&n==='/'){block=false;i++;}continue;}if(quote){if(c==='\\')i++;else if(c===quote)quote=null;continue;}if(c==='/'&&n==='/'){line=true;i++;continue;}if(c==='/'&&n==='*'){block=true;i++;continue;}if(c==='\''||c==='"'||c==='`'){quote=c;continue;}if(c==='{')depth++;else if(c==='}'&&--depth===0)return main.slice(start,i+1);}
 throw Error('Unterminated '+name);
}
const functions=['arenaActive','wreckSafetyEnabled','hullData','editableHull','topHeights','localCenter','gridComponents','expansionAngularVelocity','expansionPointVelocity','expansionMotion','inheritExpansionMotion','physicalFloor','updateMassProperties','makeFragment','stageCapitalDeath','explodeWreck','impactImpulse'];
function fixture(faction='aegis',{compact=true,type='fighter'}={}){
 const radius=type==='fighter'?(compact?3.025:5.5):39,mass=type==='fighter'?(compact?.72*.55*.55:.72):30,bp=C.refit(C.preset(faction,type,A)),model=C.compile(bp,{radius});
 const ctx={Components:C,rigidEnabled:false,Uint8Array,Uint32Array,Int8Array,Int32Array,Float64Array,compactFighters:compact,gameEdition:'v3',sciFiEnabled:false,catastropheEnabled:true,exoticsEnabled:false,thrusterPhysics:true,v2Engine:{lazyMaterial:false,topology:false},simulation:{topology:new WeakMap()},MAT_DENSITY:[0,1.4,.85,.6,1.1,1.5,.6,.55,1.6,.8],
  fractureSerial:100,sim:0,tick:0,DT:1/60,unitRoster:{fighters:[1,0],bastions:[new Set(),new Set()]},selected:new Set(),interstellar:{arrivalsWaiting:0},collateralCounts:[0,0],kills:[0,0],wrecks:[],chips:[],destruction:{detached:0},debrisCleanup:{seconds:3},combatStats:{impulses:0},
  steeringKernel:{observe(){}},blast(){},recordCasualty(){},log(){},hullName:()=>faction,FACTIONS:['Defender','Attacker'],expansionEffect(){},catastropheArt:{note(){}},inheritedDebrisAge:s=>s.debrisAge||0,debrisLifeSeconds:()=>ctx.debrisCleanup.seconds,prand:()=>.4,clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),chipAt(){throw Error('This complete physical partition must retain every material cell.');}};
 ctx.spentHulksEnabled=false;ctx.arenaState=null;
 require('./legacy_presentation_fixture.cjs')(ctx);
 vm.createContext(ctx);vm.runInContext(functions.map(extract).join('\n'),ctx);
 const s={id:1,type,team:0,model,r:Math.max(radius,model.boundingRadius),alive:true,x:125,y:240,px:125,py:240,vx:18,vy:-12,angle:.43,omega:.49,driveOmega:.42,impactSpin:.07,d:{mass,hp:72},hp:72,structure:1,damageBy:1,damageSites:[],componentState:{health:bp.parts.map(()=>1),energy:0,output:C.outputs(bp)}};
 ctx.updateMassProperties(s);ctx.ships=[s];const world=()=>({ships:ctx.ships,wrecks:ctx.wrecks,rounds:[],sim:ctx.sim,tick:ctx.tick});
 ctx.catastrophe=D.create({components:C,world,hull:ctx.hullData,physicalFloor:ctx.physicalFloor,pointVelocity:ctx.expansionPointVelocity,impulse:ctx.impactImpulse,effect(){}});ctx.catastrophe.initShip(s);
 return{ctx,s,world};
}
let checks=0;function close(a,b,name){assert.ok(Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b)),name+': '+a+' vs '+b);}
function check(name,run){run();checks++;console.log('PASS '+name);}
function center(b){const c=Math.cos(b.angle),s=Math.sin(b.angle);return{x:b.x+c*(b.comX||0)-s*(b.comY||0),y:b.y+s*(b.comX||0)+c*(b.comY||0)};}
function totals(bodies){const out={mass:0,cx:0,cy:0,px:0,py:0,L:0,K:0};for(const b of bodies){const m=b.bodyMass,p=center(b),w=b.isWreck?b.w:(b.driveOmega||0)+(b.impactSpin||0);out.mass+=m;out.cx+=m*p.x;out.cy+=m*p.y;out.px+=m*b.vx;out.py+=m*b.vy;out.L+=m*(p.x*b.vy-p.y*b.vx)+b.bodyInertia*w;out.K+=.5*m*(b.vx*b.vx+b.vy*b.vy)+.5*b.bodyInertia*w*w;}return out;}
function conserve(before,after,label){for(const key of Object.keys(before))close(after[key],before[key],label+' '+key);}
const metrics=[];
for(const[faction,design]of Object.entries(A.designs))if(design.allowed.includes('fighter')){
 check(faction+' actual intact fighter death conserves mass, weighted COM, linear/angular momentum and rigid kinetic energy',()=>{
  const f=fixture(faction),before=totals([f.s]);f.ctx.explodeWreck(f.s,1);assert.equal(f.s.alive,false);assert.equal(f.ctx.wrecks.length,3);conserve(before,totals(f.ctx.wrecks),faction);
  assert.ok(f.ctx.wrecks.every(b=>b.bodyMass<.08&&b.bodyMass>0&&b.bodyInertia>0));metrics.push({faction,parentMass:before.mass,fragmentMass:f.ctx.wrecks.reduce((n,b)=>n+b.bodyMass,0)});
 });
}
check('an actual fragment can refracture without gaining mass, momentum or energy',()=>{
 const f=fixture();f.ctx.explodeWreck(f.s);const parent=f.ctx.wrecks[0],before=totals([parent]),indices=[];for(let i=0;i<parent.vox.mat.length;i++)if(parent.vox.mat[i])indices.push(i);
 const count=f.ctx.wrecks.length;for(const cells of [indices.slice(0,20),indices.slice(20)])assert.ok(f.ctx.makeFragment(parent,cells,parent.x,parent.y,1,f.ctx.expansionMotion(parent)));conserve(before,totals(f.ctx.wrecks.slice(count)),'refracture');
});
check('actual compact fragment properties and exact conservation survive portable save reconstruction from the opposite active rule',()=>{
 const f=fixture();f.ctx.explodeWreck(f.s);const before=totals(f.ctx.wrecks),state={...f.world(),groups:[],sites:[],bodies:[],rocks:[],statics:[],chips:[],pending:[],factionChoice:{0:'aegis',1:'machine'},options:{},kills:[0,1],launched:[0,0]},doc=Codec.captureCompact(state,{rng:7,idNext:200,extras:{catastrophe:D.VERSION,catastropheState:f.ctx.catastrophe.capture(),v2:{edition:'v3',compactFighters:'compact-fighters-v1'},player:{rules:{components:true,catastrophe:D.VERSION,compactFighters:'compact-fighters-v1'}}}});
 const restored={ships:[],rounds:[],wrecks:[],chips:[],groups:[],sites:[],bodies:[],rocks:[],statics:[],pending:[],factionChoice:{0:'aegis',1:'machine'},options:{}};f.ctx.compactFighters=false;
 Codec.apply(Codec.decode(Codec.encode(doc)),restored,{def:()=>f.s.d,updateMass:b=>f.ctx.updateMassProperties(b,true)});conserve(before,totals(restored.wrecks),'compact save');
 for(let i=0;i<restored.wrecks.length;i++){close(restored.wrecks[i].bodyMass,f.ctx.wrecks[i].bodyMass,'saved mass');close(restored.wrecks[i].bodyInertia,f.ctx.wrecks[i].bodyInertia,'saved inertia');assert.equal(restored.wrecks[i].type,'fighter');}
});
check('legacy fragment import retains historical floors while the active battle uses compact rules',()=>{
 const f=fixture('aegis',{compact:false}),fragment={type:'fighter',isWreck:true,model:{nx:1,ny:1,nz:1,plane:1,cs:.1,mat:new Uint8Array([1]),componentDensity:new Float64Array([.1]),componentRawMass:.1},massReference:.08};fragment.vox=fragment.model;
 f.ctx.compactFighters=true;f.ctx.updateMassProperties(fragment,false);assert.equal(fragment.bodyMass,.08);assert.equal(fragment.bodyInertia,.04);
 f.ctx.updateMassProperties(fragment,true);assert.equal(fragment.bodyMass,.08);assert.ok(fragment.bodyInertia<.04);assert.equal(f.ctx.physicalFloor({...fragment,type:'frigate'},.08),.08);
});
check('actual impulses use compact fragment mass and inertia without the former mass gain',()=>{
 const f=fixture();f.ctx.explodeWreck(f.s);const b=f.ctx.wrecks[0],p=center(b),vx=b.vx,vy=b.vy,w=b.w,jx=1e-5,jy=-3e-5;
 f.ctx.impactImpulse(b,p.x+.01,p.y-.02,jx,jy);close(b.bodyMass*(b.vx-vx),jx,'linear impulse x');close(b.bodyMass*(b.vy-vy),jy,'linear impulse y');close(b.bodyInertia*(b.w-w),.01*jy+.02*jx,'angular impulse');
});
check('actual debris contacts use matching compact masses in the restitution denominator',()=>{
 const f=fixture();f.ctx.explodeWreck(f.s);const [a,b]=f.ctx.wrecks;a.vx=2;a.vy=0;b.vx=-1;b.vy=0;a.w=b.w=0;a.angle=b.angle=0;a.x=10-a.comX;a.y=10-a.comY;b.x=10.5-b.comX;b.y=10-b.comY;a.px=a.x;a.py=a.y;b.px=b.x;b.py=b.y;
 const point={x:10.25,y:10.03},before=totals([a,b]),controller=D.create({world:f.world,physicalFloor:f.ctx.physicalFloor,pointVelocity:f.ctx.expansionPointVelocity,impulse:f.ctx.impactImpulse,contact:()=>({nx:1,ny:0,...point,aPoint:point,bPoint:point})});
 assert.equal(controller.collision(a,b),true);const after=totals([a,b]);close(after.px,before.px,'contact momentum');close(after.L,before.L,'contact angular momentum');close(f.ctx.expansionPointVelocity(a,point).x-f.ctx.expansionPointVelocity(b,point).x,-.45,'15 percent relative restitution');assert.ok(a.w!==0&&b.w!==0);
});
check('the actual vector brake resolves a compact wreck using its true effective mass and equal reaction',()=>{
 const f=fixture();f.ctx.explodeWreck(f.s);const b=f.ctx.wrecks[0],p=center(b);b.vx=10;b.vy=0;b.w=0;b.team=1;
 const emitter={id:50,team:0,type:'frigate',alive:true,x:p.x-10,y:p.y,angle:0,vx:0,vy:0,bodyMass:30,bodyInertia:100,r:2,d:{mass:30}},world=()=>({ships:[emitter],wrecks:[b],rounds:[],tick:0,sim:0});
 const controller=E.create({world,dt:1/60,physicalFloor:f.ctx.physicalFloor,supported:()=>true,power:()=>true,pose:()=>({x:emitter.x,y:emitter.y}),firstContact:()=>({body:b,kind:'wreck',...p}),pointVelocity:f.ctx.expansionPointVelocity,impulse:(body,h)=>f.ctx.impactImpulse(body,h.x,h.y,h.jx,h.jy)});
 const before=totals([b,emitter]);assert.equal(controller.fire({ship:emitter,mount:{partIndex:0},partIndex:0,pose:{x:emitter.x,y:emitter.y},target:b,weapon:{kind:'vectorBrake'}}),true);close(b.vx,4.5,'55 percent point-speed braking');close(totals([b,emitter]).px,before.px,'brake reaction momentum');
});
check('markerless fighters and capital bodies retain the historical mass and inertia floors',()=>{
 const old=fixture('aegis',{compact:false});const original=totals([old.s]);old.ctx.explodeWreck(old.s);conserve(original,totals(old.ctx.wrecks),'legacy fighter');
 assert.ok(old.ctx.wrecks.every(b=>b.bodyMass>=.08));for(const b of old.ctx.wrecks){assert.equal(old.ctx.physicalFloor(b,.08),.08);assert.equal(old.ctx.physicalFloor(b,.04),.04);}
 const capital=fixture('aegis',{type:'frigate'});assert.equal(capital.ctx.physicalFloor(capital.s,.08),.08);assert.equal(capital.ctx.physicalFloor(capital.s,.04),.04);
});
console.log(JSON.stringify({checks,fails:0,metrics}));
