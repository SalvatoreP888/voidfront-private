'use strict';
// Execute the real ship launch functions and real initRound/impactImpulse.
// An optional candidate and baseline allow an unapplied main-file patch to be
// qualified without writing the main file or replacing any gameplay function.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(process.argv[2]||path.join(__dirname,'../modular/js/03-main.js'),'utf8');
const baseline=process.argv[3]?fs.readFileSync(process.argv[3],'utf8'):null;
const launches=['fire','updateComponentWeapons','updateSaucerMount','fireTerranBattery','launchEscalation','refitInterceptorEnergy','priorLaunchSeeker','launchSeeker','launchRamDrone','hatchBiter','launchAncientSpear','updateCombatRange'];
const helpers=['fireTerranBatteryLegacy','launchEscalationLegacy','launchAncientSpearLegacy','consumePhysicalAmmo','updateLivingMount','blasterFighter','physicalFloor','projectileLaunchFrame','recordProjectileRecoil','applyProjectileRecoil','expansionAngularVelocity','expansionPointVelocity','componentMountPose','fighterMuzzle','initRound','impactImpulse'];
function extract(text,name,optional=false){
 const start=text.indexOf('function '+name+'(');if(optional&&start<0)return '';assert.ok(start>=0,'Missing real function '+name);
 let depth=0,quote=null,line=false,block=false;
 for(let i=text.indexOf('{',start);i<text.length;i++){
  const ch=text[i],next=text[i+1];
  if(line){if(ch==='\n')line=false;continue;}if(block){if(ch==='*'&&next==='/'){block=false;i++;}continue;}
  if(quote){if(ch==='\\')i++;else if(ch===quote)quote=null;continue;}
  if(ch==='/'&&next==='/'){line=true;i++;continue;}if(ch==='/'&&next==='*'){block=true;i++;continue;}
  if(ch==='\''||ch==='"'||ch==='`'){quote=ch;continue;}if(ch==='{')depth++;else if(ch==='}'&&--depth===0)return text.slice(start,i+1);
 }
 throw Error('Unterminated real function '+name);
}
let checks=0;
function near(actual,expected,message){assert.ok(Math.abs(actual-expected)<=1e-8*Math.max(1,Math.abs(expected)),message+': '+actual+' != '+expected);}
function fixture(text,{enabled=true,exoticOnly=false,thrusters=false,pd=false,beam=false,ammo=true}={}){
 const weapon={kind:'shell',color:'#abc',damage:1,speed:1,pellets:3,shield:1,penetration:.2,spread:.04,refit:true,beam};
 const kit={kind:'shell',damage:100,speed:100,energy:2,cd:1,pellets:3,range:1000,arc:Math.PI,spread:.04,fan:.1,shield:1,penetration:.2,refit:true,beam};
 const part={kind:'cannon',x:2,y:2,rotation:0};
 const target={id:2,alive:true,transit:null,warp:0,x:400,y:0,vx:0,vy:0,r:20,team:1};
 const mount={cooldown:0,heat:0,angle:0,index:0,componentPart:0,target,kind:pd?'pd':'main',weapon:pd?'screen':'cannon',left:1};
 const out={core:1,bridge:1,power:1,cooling:1,battery:100,generation:0,demand:0,ammo:1};
 const ship={id:1,alive:true,team:0,x:0,y:0,vx:3,vy:-2,angle:0,omega:thrusters?0:.08,driveOmega:thrusters?.08:0,impactSpin:0,omegaImpactSpin:0,comX:4,comY:-3,bodyMass:100,bodyInertia:5000,r:30,gun:0,turret:0,type:'frigate',factionKey:'aegis',transit:null,warp:0,
  d:{damage:100,shot:100,range:1000,mass:100},model:{nx:3,ny:3,cs:10,guns:[{x:10,y:5,n:1},{x:10,y:-5,n:1},{x:5,y:0,n:1}],blueprint:{parts:[part]}},systems:{turrets:[1,1,1],core:1,weapons:1,bridge:1},
  target,componentState:{output:out,energy:100,health:[1],mounts:[mount],shots:0},arsenal:{cfg:{barrels:3,damage:100,pdRange:1000,cycle:1}},interceptor:{salvo:0,refitBudget:100},brood:{wave:0,live:0,hatched:0}};
 let rng=0,ammoCalls=0;
 const ctx={Math,Number,Map,Set,Infinity,rigidEnabled:false,routedEnabled:false,fighterBlastersEnabled:false,sciFiEnabled:false,SciFi:require('../modular/js/33-sci-fi-fleets.js'),sciFi:null,sciFiPowerCache:new WeakMap(),compactFighters:false,gameEdition:'v3',componentWeaponIndexCache:new WeakMap(),catastropheEnabled:enabled&&!exoticOnly,exoticsEnabled:enabled&&exoticOnly,thrusterPhysics:thrusters,
  rounds:[],nextImpactProjId:1,hasComponentShips:false,Expansion:{factions:{}},isAncient:()=>false,sim:10,tick:7,DT:1/60,labMode:false,combatRange:false,probeIsolation:false,componentActors:new Set([ship]),MAX_R:100,
  WEAPONS:{aegis:weapon},armamentFor:()=>weapon,shellSpeed:()=>100,aimVector:()=>({angle:0,time:1}),angdiff:(a,b)=>a-b,clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),lineBlocked:()=>false,
  tactical:{near:()=>[]},sg:{near:()=>[]},segCircle:()=>Infinity,rand:(a,b)=>{rng++;return a+(b-a)*.63;},pooledRound:p=>p,Visual:{shot(){}},flash(){},audioGun(){},combatStats:{impulses:0},steeringKernel:{observe(){}},warCounters:{blockedShots:0},
  catastrophe:{consumeAmmo(){ammoCalls++;return ammo;}},Components:{catalog:{cannon:{name:'Cannon',color:'#abc',group:'Weapons'}},weapons:{cannon:kit},size:()=>({w:1,h:1}),primaryWeapon:()=>({kit,part})},
  pacedShotSpeed:x=>x,pacedCycle:()=>1,refreshComponentShip(){},refreshHullReach(){},traceComponentBeam:()=>({x0:0,y0:0,x1:100,y1:0,left:.16}),updateExoticMount(){throw Error('Exotic paths must not get ordinary recoil');},
  saucerMountTarget:()=>target,Veyra:{launchPattern:()=>null},terranMountPose:()=>({x:10,y:5}),terranClearLane:()=>true,mountTargetValid:()=>true,terranHash:()=>.63,
  PD_AMMO:{...weapon,kind:'pd'},IMPERIUM_PD_AMMO:{...weapon,kind:'pd'},terranStats:{pdRounds:0,mainRounds:0},
  ESC_GUNS:{cannon:{speed:100,role:'main',shape:'gun',ammo:'shell',damage:100,burst:1,pellets:3,spread:.04},screen:{speed:100,role:'screen',shape:'gun',ammo:'shell',damage:20,burst:1,pellets:3,spread:.08}},
  ESC_AMMO:{shell:weapon},ESC_SIZE:{frigate:1},escalationValid:()=>true,mountIntegrity:()=>1,escalationRange:()=>1000,escalationStats:{shots:0,byWeapon:{},byFaction:{},railShots:0,bioShots:0},
  fighterBalance:{enabled:true},AERO_KIT:{range:1000,missileDamage:100,missileLife:5},FLIGHT_KIT:{range:1000,missileDamage:100,missileLife:5},SEEKER_AMMO:weapon,battlePacing:false,flightStats:{missiles:0},wingUpgradeStats:{seekerLaunches:0,dronesLaunched:0},humanFaction:()=>true,predictivePoint:()=>({x:400,y:0}),staticHit:()=>false,systemOf:()=>0,
  shouldDeferGameAction:()=>false,validDroneHost:()=>true,ramDrones:[],RAM_DRONE:{range:1000,damage:100,lifetime:5,coreHP:20,driveHP:10},RAM_AMMO:weapon,droneSerial:0,clearAt:()=>true,blastLineClear:()=>true,
  hatchOnline:()=>true,biterTargetValid:()=>true,biterSerial:0,insideDroneSystem:()=>true,BITER:{block:2,damage:100,life:5},BITER_AMMO:weapon,biters:[],biterEpoch:0,biterStats:{hatched:0},biterClaims:new Map(),ANCIENT_AMMO:weapon,ancientStats:{energyPackets:0},
  rangeShooter:ship,rangeTarget:target,rangeTimer:0,$:()=>({value:'aegis'})};
 require('./legacy_presentation_fixture.cjs')(ctx);vm.createContext(ctx);vm.runInContext([extract(text,'componentWeaponIndices',true),...helpers.map(name=>extract(text,name,!!baseline&&text===baseline)),...launches.map(name=>extract(text,name,!!baseline&&text===baseline))].join('\n'),ctx);
 return{ctx,ship,target,mount,part,kit,weapon,rng:()=>rng,ammoCalls:()=>ammoCalls};
}
function invoke(f,name){const {ctx,ship,mount,part,kit,target}=f;
 if(name==='updateComponentWeapons'){ship.componentCustom=true;ctx.hasComponentShips=true;ctx.updateComponentWeapons();}
 else if(name==='updateSaucerMount')ctx.updateSaucerMount(ship,mount,part,0,kit);
 else if(name==='fireTerranBattery'||name==='launchEscalation')ctx[name](ship,mount);
 else if(name==='refitInterceptorEnergy')ctx.refitInterceptorEnergy(ship,0);
 else if(name==='hatchBiter'||name==='launchRamDrone')ctx[name](ship,target);
 else if(name==='updateCombatRange'){ctx.combatRange=true;ctx.updateCombatRange();}
 else ctx[name](ship,target);
}
function conservation(f,before,label){const {ctx,ship}=f;assert.ok(ctx.rounds.length,label+' emits real rounds');
 const c=Math.cos(before.angle),s=Math.sin(before.angle),center={x:before.x+c*before.comX-s*before.comY,y:before.y+s*before.comX+c*before.comY};
 const prior=ctx.expansionPointVelocity(before,center),after=ctx.expansionPointVelocity(ship,center);let jx=0,jy=0,torque=0;
 for(const p of ctx.rounds){assert.ok(p.physical&&Number.isFinite(p.mass)&&p.mass>0,label+' uses initialized round mass');const px=p.mass*p.vx,py=p.mass*p.vy;jx+=px;jy+=py;torque+=(p.x-center.x)*py-(p.y-center.y)*px;}
 near(ship.bodyMass*(after.x-prior.x),-jx,label+' linear x reaction');near(ship.bodyMass*(after.y-prior.y),-jy,label+' linear y reaction');near(ship.bodyInertia*(ctx.expansionAngularVelocity(ship)-ctx.expansionAngularVelocity(before)),-torque,label+' real muzzle angular reaction');
 checks++;
}

for(const name of launches)for(const thrusters of [false,true]){
 const f=fixture(source,{thrusters}),before=structuredClone(f.ship);invoke(f,name);conservation(f,before,name+(thrusters?' COM':' origin'));
 if(baseline){const old=fixture(baseline,{enabled:false,thrusters}),current=fixture(source,{enabled:false,thrusters});invoke(old,name);invoke(current,name);
  const shape=x=>JSON.stringify({ship:x.ship,rounds:x.ctx.rounds,rng:x.rng(),stats:{combat:x.ctx.combatStats,terran:x.ctx.terranStats,escalation:x.ctx.escalationStats,flight:x.ctx.flightStats,wing:x.ctx.wingUpgradeStats},mount:x.mount});
  assert.equal(shape(current),shape(old),name+' legacy arithmetic, RNG and firing state parity');checks++;
 }
}

// A moving, rotating ordinary gun must inherit current point velocity; removing
// the callback or using the origin velocity breaks this concrete launch check.
for(const exoticOnly of [false,true]){
 const f=fixture(source,{exoticOnly}),before=structuredClone(f.ship);invoke(f,'fire');const p=f.ctx.rounds[0],v=f.ctx.expansionPointVelocity(before,p),a=-.04+.0026;
 near(p.vx-v.x,Math.cos(a)*100,'Ordinary muzzle tangential x');near(p.vy-v.y,Math.sin(a)*100,'Ordinary muzzle tangential y');assert.equal(f.rng(),3);checks++;
}
// A denied resource transaction emits no round and exerts no reaction.
for(const name of ['fire','updateComponentWeapons','fireTerranBattery','launchEscalation']){
 const f=fixture(source,{ammo:false}),before=JSON.stringify(f.ship);invoke(f,name);assert.equal(f.ctx.rounds.length,0);assert.equal(f.ctx.combatStats.impulses,0);assert.equal(f.ship.vx,3);assert.equal(f.ship.vy,-2);assert.ok(f.ammoCalls()>0);checks++;
}
// Actual PD rounds now react, while historical PD remains exactly reaction-free.
for(const name of ['fireTerranBattery','launchEscalation']){
 const f=fixture(source,{pd:true}),before=structuredClone(f.ship);invoke(f,name);conservation(f,before,name+' PD/screen');
 const old=fixture(source,{enabled:false,pd:true});invoke(old,name);assert.equal(old.ctx.combatStats.impulses,0);checks++;
}
// Terran beam recoil retains the existing energy factor and never invents mass.
{
 const f=fixture(source,{beam:true}),center={x:4,y:-3},prior=f.ctx.expansionPointVelocity(f.ship,center);invoke(f,'fireTerranBattery');assert.equal(f.ctx.rounds.length,0);near(f.ctx.expansionPointVelocity(f.ship,center).x,prior.x-54/100,'Terran beam existing linear recoil');assert.equal(f.ctx.combatStats.impulses,1);checks++;
}
// The rare zero-resultant pair still has a physical couple at its actual points.
{
 const f=fixture(source),before=structuredClone(f.ship),frame=f.ctx.projectileLaunchFrame(f.ship,0,0);
 for(const [x,y,vx,vy] of [[0,1,1,0],[0,-1,-1,0]])f.ctx.recordProjectileRecoil(frame,{x,y,vx,vy,mass:1});
 f.ctx.applyProjectileRecoil(f.ship,frame);near(f.ctx.expansionPointVelocity(f.ship,{x:4,y:-3}).x,f.ctx.expansionPointVelocity(before,{x:4,y:-3}).x,'Pure couple has no net COM momentum');near(f.ship.impactSpin,2/5000,'Pure couple preserves actual point torque');assert.equal(f.ctx.combatStats.impulses,2);checks++;
}
// Empty volleys do not get a diagnostic or physical fake recoil.
{
 const f=fixture(source),before=JSON.stringify(f.ship),frame=f.ctx.projectileLaunchFrame(f.ship,0,0);assert.equal(f.ctx.applyProjectileRecoil(f.ship,frame),true);assert.equal(JSON.stringify(f.ship),before);assert.equal(f.ctx.combatStats.impulses,0);checks++;
}
// One explicit historical gun oracle remains useful when no baseline is passed.
{
 const f=fixture(source,{enabled:false});invoke(f,'fire');near(f.ship.vx,3-30/100,'Historical ordinary recoil');assert.equal(f.rng(),3);for(const p of f.ctx.rounds)assert.ok(p.physical);checks++;
}
console.log('PASS '+checks+' actual launch mass, live muzzle velocity, linear/angular reaction, blocked ammo, beam and legacy recoil contracts');
