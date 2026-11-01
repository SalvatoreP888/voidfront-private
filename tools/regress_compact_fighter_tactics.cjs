// Exercise the actual maneuver helper and prove markerless pilot dispatch stays
// exact. Full-browser qualification separately checks real thrust and weapons.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const V2Core=require('../modular/js/06-v2-core.js');
const CapitalTactics=require('../modular/js/39-capital-tactics.js');
const current=fs.readFileSync('modular/js/03-main.js','utf8'),legacy=fs.readFileSync('tools/fixtures/vf061-fighter-goals.js','utf8');
assert.equal(crypto.createHash('sha256').update(legacy).digest('hex'),'4ae0fb74073884b66133ddf40161d18c4a38ed671eaee5bb188d24fb3d21ee17','The qualified legacy fighter oracle must remain unchanged');
function extract(source,name){
 const start=source.indexOf('function '+name+'(');assert.ok(start>=0,name);let depth=0;
 for(let i=source.indexOf('{',start);i<source.length;i++){if(source[i]==='{')depth++;else if(source[i]==='}'&&--depth===0)return source.slice(start,i+1);}
 throw Error('Unterminated function '+name);
}
function context(source,compactFighters=false){
 const ctx={simulationNextEnabled:false,sciFiEnabled:false,compactFighters,capitalAdvanceEnabled:false,arenaState:null,componentFleet:true,labMode:false,gameEdition:'v3',experience:{agileFighters:true,pilots:'tactical'},sim:0,warshipCombat:true,warCounters:{formationRegroups:0},V2Core,CapitalTactics,
  dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),angdiff:(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),
  shipPilot:s=>s.pilot,pilotDoctrine:s=>s.doctrine,squadronGoal:()=>null,machineCombatGoal:()=>null,doctrineCombatGoal:()=>null};
 vm.createContext(ctx);vm.runInContext(['arenaActive','compactFighterGoal','humanCombatGoal','legacyPilotCombatGoal','capitalLineEligible','capitalCombatGoal','pilotCombatGoal','fighterAttackGoal'].filter(n=>source.includes('function '+n+'(')).map(n=>extract(source,n)).join('\n'),ctx);return ctx;
}
const plain=v=>JSON.parse(JSON.stringify(v));
function fighter(overrides={}){return{id:31,type:'fighter',factionKey:'aegis',team:0,x:-380,y:0,vx:130,vy:0,r:3,angle:0,side:1,d:{v:130,range:620},pilot:{role:'Interceptor',side:1,rangeBias:1,targetId:null,phase:'Transit',phaseUntil:0,holding:false,bearing:0,anchorX:-380,anchorY:0},...overrides};}
const target={id:90,type:'cruiser',r:100,x:0,y:0,vx:0,vy:0};let checks=0;
// Exercise the real enabled wrapper as well: even oversized custom fighters
// retain their exact fighter goals and phase mutations instead of capital lines.
for(const compact of [false,true])for(const radius of [3,70]){
 const off=context(current,compact),on=context(current,compact);on.capitalAdvanceEnabled=true;
 const a=fighter({r:radius,warp:0}),b=plain(a),enemy={...target,alive:true,team:1,warp:0};
 assert.equal(on.capitalLineEligible(b),false,'Fighters are excluded with capital advance enabled');
 assert.deepEqual(plain(on.pilotCombatGoal(b,enemy,b.d)),plain(off.pilotCombatGoal(a,enemy,a.d)));
 assert.deepEqual(b,a,'Capital advance preserves all fighter phase mutations');checks++;
}
const ctx=context(current,true),s=fighter();
const positionBefore=[s.x,s.y,s.vx,s.vy,s.angle],first=plain(ctx.pilotCombatGoal(s,target,s.d));
assert.equal(s.pilot.phase,'Attack run');assert.equal(first.x,s.pilot.anchorX);assert.ok(first.x>target.x);assert.deepEqual([s.x,s.y,s.vx,s.vy,s.angle],positionBefore);checks++;
ctx.sim=.2;s.x=-360;const shifted={...target,x:40,y:10};assert.deepEqual(plain(ctx.pilotCombatGoal(s,shifted,s.d)),first,'A moving lead point must not rewrite the committed pass');checks++;
const checkpoint=plain(s);ctx.sim=.3;s.x=-220;const outgoing=plain(ctx.pilotCombatGoal(s,target,s.d));
assert.equal(s.pilot.phase,'Break');assert.ok((outgoing.x-s.x)*s.vx+(outgoing.y-s.y)*s.vy>0,'Break must carry existing velocity forward');assert.ok(outgoing.x>s.x);const outgoingPilot=plain(s.pilot);checks++;
ctx.sim=.5;s.x=-205;assert.deepEqual(plain(ctx.pilotCombatGoal(s,{...target,y:20},s.d)),outgoing,'Break anchor survives target motion');checks++;
const resumed=context(current,true);resumed.sim=.3;const saved=plain(checkpoint);saved.x=-220;
assert.deepEqual(plain(resumed.pilotCombatGoal(saved,target,saved.d)),outgoing);assert.deepEqual(saved.pilot,outgoingPilot);checks++;
ctx.sim=.6;const next={...target,id:91,x:800};ctx.pilotCombatGoal(s,next,s.d);assert.equal(s.pilot.targetId,91);assert.equal(s.pilot.phase,'Intercept');assert.equal(s.pilot.phaseUntil,0);checks++;
const passed=fighter({x:200,pilot:{...fighter().pilot,targetId:90,phase:'Attack run',phaseUntil:5,bearing:0,anchorX:150,anchorY:0}});ctx.sim=1;ctx.pilotCombatGoal(passed,target,passed.d);assert.equal(passed.pilot.phase,'Break','Crossing the committed endpoint ends the pass even before its deadline');checks++;
const dogfighter=fighter({x:-250}),small={...target,r:3,type:'fighter',vx:90};ctx.sim=0;ctx.pilotCombatGoal(dogfighter,small,dogfighter.d);assert.equal(dogfighter.pilot.phase,'Attack run');assert.ok(dogfighter.pilot.anchorX>small.x);checks++;
const wall=fighter({doctrine:{name:'Shield line',wall:true}});ctx.pilotCombatGoal(wall,target,wall.d);const heading=wall.pilot.bearing;ctx.sim=.1;ctx.pilotCombatGoal(wall,target,wall.d);assert.equal(wall.pilot.bearing,heading,'Capital-wall doctrine cannot rewrite a committed fighter bearing');checks++;
const ordered=context(current,true),wingGoal={x:20,y:30,stop:true};ordered.squadronGoal=()=>wingGoal;
const cover=fighter();assert.deepEqual(plain(ordered.pilotCombatGoal(cover,target,cover.d)),wingGoal);assert.equal(cover.pilot.phase,'Transit','Squadron withdrawal/regroup priority remains intact');checks++;

// Run the actual transit/combat sequence that explicit orders execute every
// tick. Direct helper calls alone cannot detect transit erasing a commitment.
const attackContext=context(current,true);Object.assign(attackContext,{experience:{pilots:'tactical',agileFighters:true},labMode:false,frontlineCommitment:true,pilotFormationKey:()=> 'new',frontlineTransitGoal:()=>null,pilotFormationCache:null,shipsById:new Map()});
vm.runInContext(extract(current,'pilotTransitGoal'),attackContext);
const enemy={...target,alive:true},attacker=fighter({warp:0,order:{kind:'attack',id:target.id},target:enemy});
for(const phase of ['Attack run','Break']){
 attackContext.sim=0;attacker.x=phase==='Break'?-220:-380;attacker.pilot.phase='Intercept';attackContext.pilotCombatGoal(attacker,enemy,attacker.d);assert.equal(attacker.pilot.phase,phase);
 const commitment=plain(attacker.pilot),goal={x:enemy.x,y:enemy.y,attack:true};
 for(let tick=1;tick<=10;tick++){attackContext.sim=tick/60;assert.deepEqual(plain(attackContext.pilotTransitGoal(attacker,goal)),goal);attackContext.pilotCombatGoal(attacker,enemy,attacker.d);
  for(const key of ['phase','phaseUntil','anchorX','anchorY','bearing'])assert.equal(attacker.pilot[key],commitment[key],`Explicit attack transit retains ${phase} ${key} at tick ${tick}`);checks++;
 }
}
const excluded=[{type:'bomber'},{type:'cruiser'},{order:{kind:'hold',x:0,y:0}},{order:{kind:'move',x:0,y:0}},{order:{kind:'attack',id:999}},{target:{...enemy,alive:false}},{retreating:true},{warp:1},{transit:{phase:'charging'}}];
for(const overrides of excluded){const actor=fighter({warp:0,order:{kind:'attack',id:enemy.id},target:enemy,...overrides});actor.pilot.phase='Attack run';attackContext.pilotTransitGoal(actor,{x:0,y:0});assert.equal(actor.pilot.phase,'Manual order');checks++;}
for(const changes of [{compactFighters:false},{gameEdition:'v2'},{warshipCombat:false},{labMode:true}]){const c=context(current,true);Object.assign(c,{experience:{pilots:'tactical',agileFighters:true},labMode:false,frontlineCommitment:true,pilotFormationKey:()=> 'new',frontlineTransitGoal:()=>null,pilotFormationCache:null,shipsById:new Map()},changes);vm.runInContext(extract(current,'pilotTransitGoal'),c);const actor=fighter({warp:0,order:{kind:'attack',id:enemy.id},target:enemy});actor.pilot.phase='Attack run';c.pilotTransitGoal(actor,{x:0,y:0});assert.equal(actor.pilot.phase,'Manual order');checks++;}

// Every retained branch is compared against the qualified release source,
// including deterministic committed Break state and broadside/wall doctrines.
const old=context(legacy),modern=context(current),types=['fighter','bomber','frigate','carrier','spear'];
const doctrines=[null,{name:'Flank',escape:35,breakScale:1.25,passScale:1.4,leadScale:1.55,range:.63,band:.13,flank:.62},{name:'Wall',wall:true,range:.66,band:.16},{name:'Broadside',broadside:true,range:.4,flank:.22,band:.12}];
for(const type of types)for(const r of [3,16,70])for(const tr of [3,16,100])for(const x of [-35,-180,-500,-1500])for(const doctrine of doctrines)for(const phase of ['Intercept','Break','Hold range']){
 const base=fighter({type,r,x,doctrine,pilot:{...fighter().pilot,targetId:90,phase,phaseUntil:2,anchorX:1000,anchorY:500,holding:phase==='Hold range',role:type==='carrier'?'Fleet guardian':type==='spear'?'Artillery':'Interceptor'}}),enemy={...target,r:tr,vx:15,vy:-8};
 const a=plain(base),b=plain(base);old.sim=modern.sim=1;
 assert.deepEqual(plain(modern.pilotCombatGoal(a,enemy,a.d)),plain(old.pilotCombatGoal(b,enemy,b.d)));assert.deepEqual(a,b);checks++;
 if(type==='fighter'){const c=plain(base),d=plain(base);c.passUntil=d.passUntil=0;assert.deepEqual(plain(modern.fighterAttackGoal(c,enemy,c.d)),plain(old.fighterAttackGoal(d,enemy,d.d)));assert.deepEqual(c,d);checks++;}
}
for(const enabled of [true,false])for(const edition of ['v1','v2','v3']){
 const modernMode=context(current,enabled);modernMode.gameEdition=edition;modernMode.experience.agileFighters=false;
 const a=fighter(),b=plain(a);assert.deepEqual(plain(modernMode.pilotCombatGoal(a,target,a.d)),plain(old.pilotCombatGoal(b,target,b.d)));checks++;
}
console.log(`PASS ${checks} compact-fighter maneuver/continuation/priority checks and exact retained-release pilot branches`);
