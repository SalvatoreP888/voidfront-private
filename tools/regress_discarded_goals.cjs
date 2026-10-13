// Prove that navigation goals discarded by engaged tactical combat carry no
// persistent writes, while preserving the real transit formation cleanup.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('modular/js/03-main.js','utf8');
function extract(name){const start=source.indexOf('function '+name+'(');assert.ok(start>=0);const end=source.indexOf('\nfunction ',start+1);return source.slice(start,end<0?source.length:end);}
const names=['arenaActive','legacyGoalFor','goalFor','interstellarGoal','ancientObjectiveGoal','desiredSystem','systemOf','nearestSystem','pilotTransitGoal'];
const code=names.map(extract).join('\n');
const predicate="experience.pilots==='tactical'&&s.target&&!s.order&&!s.retreating&&!(s.homeStart&&sim<s.departAt)";
// The physical repair-drone goal has priority; the retained navigation-skip
// predicate beneath it must remain identical in both authoritative paths.
const assignmentPrefix='let goal=serviceGoal||(';
const assignments=source.match(/let goal=serviceGoal\|\|\((.*?)\?null:goalFor\(s\)\),cruise=d\.v\*cripple;/g)||[];
assert.equal(assignments.length,2,'CPU and staged compute paths must both include the candidate');
for(const assignment of assignments)assert.equal(assignment,`${assignmentPrefix}${predicate}?null:goalFor(s)),cruise=d.v*cripple;`);
const actualPredicate=assignments[0].slice(assignmentPrefix.length,assignments[0].indexOf('?null:'));
let checks=0;
const sites=[{id:0,x:2000,y:3000,r:300,zone:1000,system:0,owner:0,force:[10,8]},...Array.from({length:6},(_,i)=>({id:i+1,x:10000+i*15000,y:3000,r:300,zone:1000,system:i%3,owner:i%2,force:[0,0]}))];
const types=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship','bastion','spear'];
const factions=['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra'];
for(const factionKey of factions)for(const type of types)for(const team of [0,1])for(const labMode of [false,true])for(const systemId of [0,1,2])for(const home of ['none','finished','boundary','pending']){
 const s={id:31,x:2400+systemId*30000,y:3800,r:['fighter','bomber'].includes(type)?9:70,type,team,factionKey,systemId,objective:6,target:{id:90,alive:true,x:2900,y:3300,vx:0,vy:0,r:8},order:null,retreating:false,aiMode:'LAST MODE',group:{phase:1.8},escortId:90,homeStart:home==='none'?null:{x:2100,y:3100},departAt:home==='pending'?12:home==='boundary'?10:9,pilot:{formationKey:'old'}};
 const ctx={experience:{pilots:'tactical'},sites,sim:10,labMode,SYSTEMS:[{id:0,x:2000,y:3000},{id:1,x:32000,y:3000},{id:2,x:62000,y:3000}],factionChoice:[factionKey,factionKey],TAU:Math.PI*2,SOLAR:{doctrine:'attack'},LINE_SHIPS:new Set(types),shipsById:new Map([[90,s.target]]),isAncient:q=>q.factionKey==='ancients',gameEdition:'v3',pilotFormationCache:{old:true},shipPilot:q=>q.pilot,pilotFormationKey:()=> 'new'};
 ctx.arenaState=null; // Exercise the actual dispatch with campaign state.
 vm.createContext(ctx);vm.runInContext(code+`\nfunction shouldSkip(s){return !!(${actualPredicate});}`,ctx);
 const eligible=ctx.shouldSkip(s);assert.equal(eligible,home!=='pending');
 const before=JSON.stringify(s),goal=ctx.goalFor(s);
 if(eligible)assert.equal(JSON.stringify(s),before,'Eligible navigation wrappers must not write persistent state');
 // The exact transit function must perform its original reservation cleanup
 // for both a real discarded goal and the candidate null sentinel.
 const oldShip=JSON.parse(JSON.stringify(s)),newShip=JSON.parse(JSON.stringify(s));
 ctx.pilotTransitGoal(oldShip,goal);const oldCache=ctx.pilotFormationCache;
 ctx.pilotFormationCache={old:true};ctx.pilotTransitGoal(newShip,eligible?null:goal);
 assert.deepEqual(newShip,oldShip);assert.equal(ctx.pilotFormationCache,oldCache);
 // Next transfer guard bypasses beginTransfer under this exact eligibility;
 // tactical combat replaces the goal before either backend consumes it.
 assert.ok(oldShip.target&&!oldShip.order&&!oldShip.retreating);
 checks++;
}
const guardContext={experience:{pilots:'tactical'},sim:10};vm.createContext(guardContext);vm.runInContext(`function shouldSkip(s){return !!(${actualPredicate});}`,guardContext);
const base={target:{id:1},order:null,retreating:false,homeStart:null,departAt:10};
for(const order of [null,{kind:'move'},{kind:'hold'},{kind:'attack',id:1}])for(const retreating of [true,false])for(const target of [null,{id:1}])for(const pilots of ['classic','tactical'])for(const home of [false,true])for(const departAt of [9.999999999999998,10,10.000000000000002]){
 guardContext.experience.pilots=pilots;
 const s={...base,order,retreating,target,homeStart:home?{x:1,y:2}:null,departAt};
 assert.equal(guardContext.shouldSkip(s),pilots==='tactical'&&!!target&&!order&&!retreating&&!(home&&departAt>10));checks++;
} 
console.log(`PASS ${checks} extracted navigation/transit scenarios: all factions/classes, both sides, three systems, lab and home-assembly boundaries`);
