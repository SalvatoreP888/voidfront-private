'use strict';
// Pure equivalence checks against an independent pre-pushdown iterator. All
// consumers and optimized helpers come from shipping sources, without snapshots.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../modular/js'),source=fs.readFileSync(path.join(root,'03-main.js'),'utf8');
const factions=[['frontier','27-frontier-fleet.js'],['synod','28-prismatic-synod.js'],['dominion','29-obsidian-dominion.js'],['freeworlds','30-free-worlds.js'],['sporehost','31-sporehost-communion.js'],['conclave','32-assimilation-conclave.js']];
const modules=Object.fromEntries(factions.map(([key,file])=>[key,require(path.join(root,file))]));
const capitals=Object.freeze(['cruiser','battleship','carrier','flagship']),boarding=Object.freeze(['carrier','battleship','flagship']);
const classes=['fighter','bomber','frigate','destroyer',...capitals,'bastion','spear'];
const original=`function* frontierLocalEscorts(s){
 const radius=Math.min(1800,sensorRange(s));
 for(const bucket of componentTargetBuckets(s,radius+MAX_R))for(const ally of bucket)if(ally!==s&&ally.team===s.team&&ally.alive&&!ally.transit&&ally.warp<=0&&systemOf(ally)===systemOf(s)&&dist(s,ally)<=radius)yield ally;
}`;
const helperStart=source.indexOf('const localCapitalEscortTypes='),generatorStart=source.indexOf('function* frontierLocalEscorts('),helperEnd=source.indexOf('\n}',generatorStart)+2;
assert.ok(helperStart>=0&&generatorStart>helperStart&&helperEnd>generatorStart,'Shipping escort helper boundaries');
// Include actual faction dispatch, stopping before unrelated generic movement.
const dispatchStart=source.indexOf('function legacyPilotCombatGoal(')>=0?source.indexOf('function legacyPilotCombatGoal('):source.indexOf('function pilotCombatGoal(');
const dispatchEnd=source.indexOf(' const coordinated=squadronGoal(',dispatchStart);
assert.ok(dispatchStart>=0&&dispatchEnd>dispatchStart,'Shipping faction dispatch boundaries');
const dispatch=source.slice(dispatchStart,dispatchEnd).replace(/function (?:legacy)?[pP]ilotCombatGoal\(/,'function dispatch(')+' return null;\n}';
function context(optimized){
 const c={V2Core:require('../modular/js/06-v2-core.js'),tactical:{builds:0,inserts:0,cells:new Map(),cell:900},MAX_R:100,distances:0,queries:[],candidates:0,lastCandidates:0,buckets:[],sim:3,sciFiEnabled:true,frontierEnabled:true,
  sensorRange:s=>s.sensor,systemOf:s=>Number.isInteger(s.systemId)?s.systemId:s.x<0?0:1,
  shipPilot:s=>s.pilot,pilotDoctrine:()=>({}),Frontier:modules.frontier,
  SciFi:{moduleForFaction:key=>key==='frontier'?null:modules[key],goal:(s,t,d,p,nearby,time)=>modules[s.factionKey].goal(s,t,d,p,nearby,time)}};
 c.dist=(s,t)=>{c.distances++;return Math.hypot(t.x-s.x,t.y-s.y);};
 c.componentTargetBuckets=(s,r)=>{c.queries.push([s.x,s.y,r]);c.lastCandidates=c.buckets.reduce((n,b)=>n+b.length,0);c.candidates+=c.lastCandidates;return c.buckets;};
 vm.createContext(c);
 vm.runInContext(optimized?source.slice(helperStart,helperEnd):original,c);
 if(optimized)vm.runInContext(dispatch,c);
 c.iterator=(s,key)=>optimized?c.frontierLocalEscorts(s,key==='frontier'?capitals:c.sciFiEscortTypes(key)):c.frontierLocalEscorts(s);
 return c;
}
const old=context(false),next=context(true);
function reset(c,rows){c.tactical.builds++;c.buckets=[[],rows.slice(0,57),[],rows.slice(57)];c.queries=[];c.candidates=c.lastCandidates=0;c.distances=0;}
function counters(label){
 assert.deepEqual(next.queries,old.queries,label+' broadphase calls/radii');
 assert.equal(next.candidates,old.candidates,label+' total candidates');
 assert.equal(next.lastCandidates,old.lastCandidates,label+' last candidates');
 assert.ok(next.distances<=old.distances,label+' distance work never increases');
}
function fixture(key,type,shield,phase,distance){
 const s={id:777,type,factionKey:key,x:10,y:20,r:type==='fighter'?5:80,team:0,systemId:1,sensor:3000,alive:true,transit:false,warp:0,shield,shieldCap:100,structure:.8,
  pilot:{side:1,targetId:778,phase,phaseUntil:5,bearing:.3,anchorX:-300,anchorY:70,holding:false,fleetTactic:{step:2,serial:3}}};
 const t={id:778,type:'battleship',x:10+distance,y:40,r:80,team:1,systemId:1,alive:true,transit:false,warp:0,vx:0,vy:0,shield:30,structure:.6,systems:{engine:.6}};
 const allies=Array.from({length:160},(_,i)=>({id:i+1,type:classes[i%classes.length],x:10+(i%20-10)*210,y:20+(Math.floor(i/20)-4)*190,r:i%classes.length<2?5:80,team:i%11?0:1,systemId:i%13?1:0,alive:i%17!==0,transit:i%19===0,warp:i%23===0?1:0,shield:i%3?50:0,structure:.8}));
 return{s,t,d:{range:3500,v:100},allies};
}
let goals=0,dispatches=0,oldDistances=0,newDistances=0;
function compareGoal(input,time=3,throughDispatch=false){
 const a=structuredClone(input),b=structuredClone(input),key=a.s.factionKey,label=key+'/'+a.s.type+'/'+a.s.pilot.phase+'/'+time;
 reset(old,a.allies);reset(next,b.allies);old.sim=next.sim=time;
 let ga,gb;
 if(throughDispatch){
  // The pre-pushdown dispatcher had exactly these two faction branches.
  old.dist(a.s,a.t);
  ga=null;
  if(key!=='frontier')ga=modules[key].goal(a.s,a.t,a.d,a.s.pilot,old.frontierLocalEscorts(a.s),time);
  else if(a.s.type!=='fighter')ga=modules[key].goal(a.s,a.t,a.d,a.s.pilot,['frigate','destroyer'].includes(a.s.type)?old.frontierLocalEscorts(a.s):[],time);
  if(ga)a.s.aiMode=(key==='frontier'?'FRONTIER':modules[key].faction.name.toUpperCase())+' / '+a.s.pilot.phase.toUpperCase();
  gb=next.dispatch(b.s,b.t,b.d);dispatches++;
 }else{
  ga=modules[key].goal(a.s,a.t,a.d,a.s.pilot,old.iterator(a.s,key),time);
  gb=modules[key].goal(b.s,b.t,b.d,b.s.pilot,next.iterator(b.s,key),time);goals++;
 }
 assert.deepEqual(gb,ga,label+' complete goal');
 assert.deepEqual(b,a,label+' complete pilot/source/target/allies/definitions');
 counters(label);oldDistances+=old.distances;newDistances+=next.distances;
}
for(const [key] of factions)for(const type of classes)for(const shield of [0,45,100])for(const phase of ['Approach','Shield regeneration','Coalition flank','Coalition strike','Coalition evade','Coalition regroup','Break'])for(const distance of [50,1700,5000]){
 const input=fixture(key,type,shield,phase,distance);
 compareGoal(input);compareGoal(input,3,true);
}
assert.equal(goals,3780);
// Exercise expired coalition phases and equal-distance/lower-id leader selection,
// as well as each faction's order/retreat/transit/warp early exits.
for(const [key] of factions)for(const type of ['frigate','destroyer','fighter']){
 const input=fixture(key,type,0,'Coalition evade',1700);
 input.allies=[{...input.allies[4],id:90,type:'carrier',x:110,y:20,alive:true,transit:false,warp:0,team:0,systemId:1,shield:50},
  {...input.allies[4],id:2,type:'battleship',x:-90,y:20,alive:true,transit:false,warp:0,team:0,systemId:1,shield:50}];
 // Free Worlds may regroup on a light hull; its query must stay unfiltered.
 input.allies.unshift({...input.allies[0],id:50,type:'fighter',x:20,r:5});
 compareGoal(input,6);compareGoal(input,6,true);
 for(const overrides of [{order:{kind:'move',x:2,y:3}},{retreating:true},{transit:true},{warp:1}]){
  const changed=structuredClone(input);Object.assign(changed.s,overrides);compareGoal(changed,6);compareGoal(changed,6,true);
 }
}
assert.ok(newDistances<oldDistances,'Pushdown reduces aggregate distance work');
// Explicit eligibility and order oracle: rejected fields, unknown/NaN warp,
// exact inclusive radius, smaller sensor reach, capped reach, self identity,
// no class filter, empty class filter, and both class sets.
const body=(id,extra={})=>({id,factionKey:'dominion',type:'carrier',x:0,y:0,team:0,systemId:1,alive:true,transit:false,warp:0,...extra});
let iteratorCases=0;
function accepted(iterator,allowed){let q;do{q=iterator.next();}while(!q.done&&allowed&&!allowed.includes(q.value.type));return q;}
for(const key of [...factions.map(([key])=>key),'unknown']){
 const s=body(500,{sensor:3000}),rows=classes.map((type,i)=>body(i+1,{type}));
 reset(next,rows);
 const allowed=['frontier','synod','dominion'].includes(key)?capitals:key==='conclave'?boarding:null;
 assert.deepEqual(Array.from(next.iterator(s,key),row=>row.id),rows.filter(row=>!allowed||allowed.includes(row.type)).map(row=>row.id),key+' class routing');
 iteratorCases++;
}
{
 const s=body(500,{sensor:3000}),rows=classes.map((type,i)=>body(i+1,{type}));reset(next,rows);
 assert.deepEqual(Array.from(next.frontierLocalEscorts(s),row=>row.id),rows.map(row=>row.id),'Omitted filter preserves all classes');iteratorCases++;
}
for(const sensor of [0,700,1800,3000])for(const allowed of [null,[],capitals,boarding]){
 const radius=Math.min(sensor,1800),a=body(500,{sensor}),b=structuredClone(a);
 const rows=[body(1,{x:radius}),body(2,{x:radius+.0001}),body(3,{x:-radius}),body(4,{team:1}),body(5,{alive:false}),body(6,{transit:true}),body(7,{warp:1}),body(8,{warp:NaN}),body(9,{warp:undefined}),body(10,{systemId:2}),body(11,{type:'fighter'}),body(12,{type:'cruiser'}),body(13,{warp:-1})];
 reset(old,[a,...rows]);reset(next,[b,...structuredClone(rows)]);
 const expected=[1,3,11,12,13].filter(id=>!allowed||allowed.includes(rows.find(row=>row.id===id).type));
 const actual=Array.from(next.frontierLocalEscorts(b,allowed),row=>row.id),reference=[];
 const iterator=old.frontierLocalEscorts(a);for(let q=accepted(iterator,allowed);!q.done;q=accepted(iterator,allowed))reference.push(q.value.id);
 assert.deepEqual(reference,expected);assert.deepEqual(actual,expected);counters('eligibility');iteratorCases++;
}
// Generator state must remain lazy; all future candidate fields and the source
// position/team/system remain live after a yield. Sensor radius is captured at
// the first next(), just as it was before pushdown.
for(const allowed of [null,capitals,boarding])for(const mutation of ['alive','transit','warp','team','systemId','type','position','sourcePosition','sourceTeam','sourceSystem','sensor']){
 const a=body(500,{sensor:700}),b=structuredClone(a),rows=Array.from({length:20},(_,i)=>body(i+1,{type:i%2?'carrier':'fighter',x:10+i}));
 reset(old,rows);reset(next,structuredClone(rows));
 const ia=old.frontierLocalEscorts(a),ib=next.frontierLocalEscorts(b,allowed);
 assert.equal(old.queries.length,0);assert.equal(next.queries.length,0);
 let index=0,ids=[];
 while(true){
  const qa=accepted(ia,allowed),qb=ib.next();assert.equal(qb.done,qa.done,mutation+' done');assert.equal(qb.value?.id,qa.value?.id,mutation+' ordered id');
  if(qa.done)break;ids.push(qa.value.id);
  for(const [s,c] of [[a,old],[b,next]]){
   const future=c.buckets.flat().find(row=>row.id===qa.value.id+1);if(!future)continue;
   if(mutation==='position')future.x=index%2?0:5000;
   else if(mutation==='sourcePosition')s.x=index%2?0:5000;
   else if(mutation==='sourceTeam')s.team=1;
   else if(mutation==='sourceSystem')s.systemId=2;
   else if(mutation==='sensor')s.sensor=0;
   else Object.assign(future,{[mutation]:{alive:false,transit:true,warp:1,team:1,systemId:2,type:index%2?'fighter':'flagship'}[mutation]});
  }
  index++;
 }
 assert.ok(ids.length>0,mutation+' fixture consumed');assert.deepEqual(b,a,mutation+' source state');assert.deepEqual(next.buckets,old.buckets,mutation+' body state');counters(mutation);assert.equal(next.queries.length,1);iteratorCases++;
}
console.log(`Escort pushdown: ${goals} complete six-faction goal/state comparisons, ${dispatches} shipping dispatch comparisons, ${iteratorCases} ordered eligibility/live-mutation cases passed. Broadphase calls/radii/candidates match; distance calls ${oldDistances} -> ${newDistances} (operation counts only).`);
