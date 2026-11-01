'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{performance}=require('node:perf_hooks');
// Full runtime-function contracts. The reference reverses only the reviewed
// dead-work optimization in memory; no duplicate implementation or browser.
const repo=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(repo,'modular/js/03-main.js'),'utf8');
const C=require(path.join(repo,'modular/js/10-component-core.js')),Pacing=require(path.join(repo,'modular/js/12-battle-pacing.js')),Visual=require(path.join(repo,'modular/js/21-combat-presentation.js')),assets=require(path.join(repo,'modular/js/07-v2-assets.js'));
const start=source.indexOf('function integrateThrusters('),end=source.indexOf('function packComputeRecords(',start);assert.ok(start>=0&&end>start,'Extract the actual runtime integration function');
const floorSource=source.match(/^function physicalFloor\([^\n]+/m)?.[0]||'';
// The integration wrapper asks the tick bridge whether the wasm kernels are
// live; extract the actual predicate so the sandbox resolves it exactly like
// the page does, and let the module-state stub below keep it false (below).
const readySource=source.match(/^function tickEngineReady\([^\n]+/m)?.[0]||'';assert.ok(readySource.length>20,'Extract the actual kernel-readiness predicate');
const after=floorSource+'\n'+readySource+'\n'+source.slice(start,end);
function deriveReference(candidate){
 const optimized=" // Refined flight has its own angular controller. The legacy demand and\n // pacing controller are pure and unused in that branch.\n const heading=Number.isFinite(facing)?facing:Math.hypot(velocity.vx,velocity.vy)>.3?Math.atan2(velocity.vy,velocity.vx):s.angle,driveOmega=s.driveOmega||0;\n let torque;\n if(simulationNextEnabled)torque=SimulationNext.torque(s.angle,heading,driveOmega+(s.impactSpin||0),turn,inertia,cached.drive.torqueScale,DT,s.r>=20);\n else if(refinedFlight)torque=Visual.flight(s.angle,heading,driveOmega,turn,inertia,cached.drive.torqueScale,s.r>=20);\n else{const control=battlePacing&&Pacing.profiles[s.type]?.hull>=1.8?Pacing.angularControl(s.angle,velocity.vx,velocity.vy,facing,s.d.v,turn,s.type,agile):null,\n  wantedOmega=control?control.omega:clamp(angdiff(heading,s.angle)*(agile?5:3),-turn,turn);torque=(wantedOmega-driveOmega)*(control?control.damping:4)*inertia;}\n const power=state.output.bridge>0?state.output.power:0,\n  force=Components.solvePropulsion(cached.drive,(ax*ca+ay*sa)*mass,(-ax*sa+ay*ca)*mass,torque,power),oldAngle=s.angle;\n",original=" const speed=Math.hypot(velocity.vx,velocity.vy),heading=Number.isFinite(facing)?facing:speed>.3?Math.atan2(velocity.vy,velocity.vx):s.angle,\n  control=battlePacing&&Pacing.profiles[s.type]?.hull>=1.8?Pacing.angularControl(s.angle,velocity.vx,velocity.vy,facing,s.d.v,turn,s.type,agile):null,\n  wantedOmega=control?control.omega:clamp(angdiff(heading,s.angle)*(agile?5:3),-turn,turn),driveOmega=s.driveOmega||0,\n  torque=refinedFlight?Visual.flight(s.angle,heading,driveOmega,turn,inertia,cached.drive.torqueScale,s.r>=20):(wantedOmega-driveOmega)*(control?control.damping:4)*inertia,power=state.output.bridge>0?state.output.power:0,\n  force=Components.solvePropulsion(cached.drive,(ax*ca+ay*sa)*mass,(-ax*sa+ay*ca)*mass,torque,power),oldAngle=s.angle;\n";
 assert.equal(candidate.split(optimized).length-1,1,'Reviewed optimization must occur exactly once; review reference derivation when implementation changes');
 return candidate.replace(optimized,original);
}
const before=deriveReference(after);
const moveSafe=source.slice(source.indexOf('function moveSafe('),source.indexOf('// Optional presentation-only telemetry.'));
const defs=source.slice(source.indexOf('const DEF='),source.indexOf('\n',source.indexOf('const DEF=')));assert.ok(defs.length>200);const DEF=Function(defs+'; return DEF')();
const DT=1/60,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),angdiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
let checks=0,comparedSteps=0;function check(name,run){run();checks++;console.log('PASS '+name);}
function runtime(code,settings,record=true){
 const counts={pacing:0,hypot:0,propulsion:0,move:0},moves=[],flames=[],componentDrives=new WeakMap(),math=Object.create(Math);math.hypot=(...a)=>{counts.hypot++;return Math.hypot(...a);};
 const env={simulationNextEnabled:false,DT,W:144000,H:84000,clamp,angdiff,compactFighters:false,gameEdition:'v3',FULL_ENGINE_SPIN_DAMPING:Math.exp(-DT*.8),...settings,componentDrives,componentDriveTemplates:new WeakMap(),
 fighterAgility:s=>settings.agile&&s.type==='fighter',Components:{...C,propulsion(...a){counts.propulsion++;return C.propulsion(...a);}},
 Pacing:{...Pacing,angularControl(...a){counts.pacing++;return Pacing.angularControl(...a);}},Math:math,contactRegions:new WeakMap(),rg:{revision:0},
 // The tick bridge's module state before any wasm loads: the extracted
 // predicate reads exactly these two fields, and false selects the verbatim
 // JavaScript numerics the page itself uses until instantiate() completes.
 tickKernel:{engine:'js-reference',enabled:false,exports:null},
 staticHit(){return null;},Visual:{...Visual,rememberDrive(s,d){Visual.rememberDrive(s,d);if(record)flames.push(Array.from(d.throttles));}}};
 // Keep optional timing free of instrumentation wrappers.
 if(!record)Object.assign(env,{Components:C,Pacing,Math,Visual});
 const safe=Function(...Object.keys(env),'"use strict";'+moveSafe+'; return moveSafe')(...Object.values(env));
 env.moveSafe=record?(s,dx,dy,v)=>{counts.move++;moves.push({dx,dy,v});safe(s,dx,dy,v);}:safe;
 const integrate=Function(...Object.keys(env),'"use strict";'+code+'; return integrateThrusters')(...Object.values(env));
 return{integrate,counts,moves,flames,drive:s=>componentDrives.get(s)?.drive};
}
function actor(model,type,n=0){const geometry=C.massGeometry(model),d={...DEF[type]},health=model.blueprint.parts.map(()=>1);return{id:n+1,type,model,d,x:10000+n*7,y:20000+n*3,vx:n%5-2,vy:1-n%7,angle:n*.231,driveOmega:(n%3-1)*.15,impactSpin:(n%9-4)*.08,systems:{engine:n%2?1:.7},r:d.r,comX:geometry.cx,comY:geometry.cy,bodyMass:d.mass,bodyInertia:geometry.polar*d.mass/geometry.mass,componentState:{revision:0,health,output:C.outputs(model.blueprint,health)}};}
function cloneActor(a){return{...a,d:{...a.d},systems:{...a.systems},componentState:{...a.componentState,health:a.componentState.health.slice(),output:{...a.componentState.output}}};}
function fingerprint(s,r){const {model,...plain}=s,drive=r.drive(s);return{...plain,modelSignature:C.signature(model.blueprint),throttle:Array.from(drive.throttles),force:{...drive.result}};}
const models=[];for(const [faction,design]of Object.entries(assets.designs))for(const type of design.allowed)models.push({faction,type,model:C.compile(C.preset(faction,type,assets),{radius:DEF[type].r})});
check('Actual thruster integration preserves every actor field, COM sweep, thrust allocation and visual throttle across all stock designs and both flight modes',()=>{
 for(let n=0;n<models.length;n++)for(const refinedFlight of [false,true])for(const battlePacing of [false,true]){
  const {model,type}=models[n],settings={refinedFlight,battlePacing,agile:n%2===0,catastropheEnabled:n%3===0,exoticsEnabled:n%3===1},a=actor(model,type,n),b=cloneActor(a),old=runtime(before,settings),candidate=runtime(after,settings);
  for(let tick=0;tick<24;tick++){
   const velocity=tick%6===0?{vx:0,vy:0}:tick%6===1?{vx:.3,vy:0}:{vx:Math.cos(tick*.23)*a.d.v*1.8,vy:Math.sin(tick*.17)*a.d.v};
   const facing=[null,0,.21,NaN,Infinity,-3.14][tick%6];
   old.integrate(a,velocity,facing);candidate.integrate(b,velocity,facing);
   assert.deepEqual(fingerprint(b,candidate),fingerprint(a,old),models[n].faction+'/'+type+' tick '+tick+' refined '+refinedFlight+' pacing '+battlePacing);
   assert.deepEqual(candidate.moves,old.moves);assert.deepEqual(candidate.flames,old.flames);comparedSteps++;
  }
  assert.equal(candidate.counts.propulsion,old.counts.propulsion);
 }
});
check('Damage, repair, shifted surviving COM, mass changes and model replacement invalidate drive geometry identically',()=>{
 const {model,type}=models.find(x=>x.type==='cruiser'),a=actor(model,type,2),b=cloneActor(a),settings={refinedFlight:true,battlePacing:true,agile:false,catastropheEnabled:true,exoticsEnabled:true},old=runtime(before,settings),candidate=runtime(after,settings);
 for(let tick=0;tick<50;tick++){
  if(tick===5||tick===16||tick===31){for(const ship of [a,b]){ship.vox={version:tick};ship.componentState.revision++;ship.componentState.health=ship.model.blueprint.parts.map((p,i)=>tick===16?1:i%3===0?.1:.65);ship.componentState.output=C.outputs(ship.model.blueprint,ship.componentState.health);ship.comX+=(tick===16?-1:1)*2;ship.comY+=(tick===16?-1:1)*3;ship.bodyMass*=.91;ship.bodyInertia*=.86;}}
  if(tick===40){for(const ship of [a,b]){ship.model=models.find(x=>x.type==='cruiser'&&x.model!==model).model;ship.componentState.health=ship.model.blueprint.parts.map(()=>1);ship.componentState.output=C.outputs(ship.model.blueprint);ship.componentState.revision++;ship.vox=null;}}
  const velocity={vx:Math.sin(tick)*35,vy:Math.cos(tick)*22};old.integrate(a,velocity,null);candidate.integrate(b,velocity,null);
  assert.deepEqual(fingerprint(b,candidate),fingerprint(a,old));assert.deepEqual(candidate.moves,old.moves);assert.deepEqual(candidate.flames,old.flames);comparedSteps++;
 }assert.equal(candidate.counts.propulsion,old.counts.propulsion);assert.ok(candidate.counts.propulsion>=5);
});
check('Refined flight eliminates the unused legacy controller without changing force, legacy flight still calls it, and finite facing skips only unused hypot',()=>{
 for(const refinedFlight of [true,false]){
  const {model,type}=models.find(x=>x.type==='cruiser'),a=actor(model,type,5),b=cloneActor(a),settings={refinedFlight,battlePacing:true,agile:false,catastropheEnabled:true,exoticsEnabled:false},old=runtime(before,settings),candidate=runtime(after,settings);
  for(let i=0;i<10;i++){old.integrate(a,{vx:3,vy:2},.37);candidate.integrate(b,{vx:3,vy:2},.37);assert.deepEqual(fingerprint(b,candidate),fingerprint(a,old));}
  assert.equal(old.counts.pacing,10);assert.equal(candidate.counts.pacing,refinedFlight?0:10);assert.equal(old.counts.hypot-candidate.counts.hypot,10);assert.equal(candidate.counts.move,old.counts.move);
 }
});
function median(a){return a.toSorted((x,y)=>x-y)[Math.floor(a.length/2)];}
if(process.env.VF_MOVEMENT_BENCH==='1'){
 const selected=models.filter(x=>x.faction==='aegis'),settings={refinedFlight:true,battlePacing:true,agile:true,catastropheEnabled:true,exoticsEnabled:true};
 const run=code=>{const rt=runtime(code,settings,false),actors=Array.from({length:2000},(_,i)=>actor(selected[i%selected.length].model,selected[i%selected.length].type,i));for(let k=0;k<15;k++)for(const s of actors)rt.integrate(s,{vx:4,vy:3},null);const at=performance.now();for(let k=0;k<120;k++)for(const s of actors)rt.integrate(s,{vx:4,vy:3},null);return(performance.now()-at)/120;};
 const pairs=[];for(let n=0;n<5;n++)pairs.push(n%2?{after:run(after),before:run(before)}:{before:run(before),after:run(after)});
 console.log(JSON.stringify({isolatedNodeBenchmark:'Actual integrateThrusters only, 2000 stock actors, 120 calls per actor; excludes AI/contact/rendering and is not a frame-rate claim',beforeMedianMs:median(pairs.map(p=>p.before)),afterMedianMs:median(pairs.map(p=>p.after)),pairs}));
}
console.log(JSON.stringify({checks,comparedSteps,stockDesigns:models.length,fails:0}));
