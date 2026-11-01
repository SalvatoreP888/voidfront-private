// Ordered sensing must preserve target IDs, exact target reservations and
// interceptor accounting against frozen flat-query implementations.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const old=require('./fixtures/vf055-scan-target.cjs'),flat=require('./fixtures/vf056-flat-scan-target.cjs'),V2Core=require('../modular/js/06-v2-core.js'),Frontline=require('../modular/js/15-frontline.js');
const source=fs.readFileSync('modular/js/03-main.js','utf8'),start=source.indexOf('function scanTarget('),end=source.indexOf('function obstacleGoal(',start);
let candidate=source.slice(start,end);
if(process.env.VF_PREVIEW_HUNK)for(const h of JSON.parse(fs.readFileSync(process.env.VF_PREVIEW_HUNK,'utf8')))candidate=candidate.replace(h.old,h.new);
assert.ok(candidate.includes('for(const bucket of buckets)for(const o of bucket)'),'Ordered bucket optimization required for this gate');
const gridSource=source.slice(source.indexOf('class Grid{'),source.indexOf('// Radius-aware static broadphase:'));
function context(code){
 // This oracle pins classic teamwork; new support priorities have their own gates.
 const ctx={simulationNextEnabled:false,V2Core,Frontline,teamworkTargetContext:()=>null,labMode:false,doctrineCommitment:false,frontlineCommitment:true,gameEdition:'v3',experience:{squadrons:true,pilots:'tactical'},factionChoice:['aegis','xenohive'],claims:new Map(),warCounters:{intercepts:0},scanScratch:[],scanBucketScratch:[],v2Engine:{queryCache:false},CARRIER_CLASSES:new Set(['carrier','flagship','bastion']),sensorRange:s=>s.d.sensor,pilotDoctrine:s=>s.noDoctrine?null:{bomberBias:.65,screenBias:.75},doctrineKey:s=>s.factionKey};
 vm.createContext(ctx);vm.runInContext(gridSource+'\nthis.tactical=new Grid(900);\n'+code,ctx);return ctx;
}
const a=context(candidate),b=context(flat),c=context(old),contexts=[a,b,c];
let checks=0,seed=79321;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const classes=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship','bastion'],factions=['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra'];
const contacts=Array.from({length:512},(_,i)=>({id:10000+i,type:classes[i%classes.length],team:i%2,x:72000+(random()-.5)*4000,y:42000+(random()-.5)*4000,r:i%3?6:80,alive:i%17!==0,transit:i%19===0?{}:null,warp:i%23===0?1:0,hp:80+random()*12000,structure:.1+random()*.9,target:null}));
for(const t of contacts)t.target=t.id%3?contacts[(t.id*7)%contacts.length]:null;
const build=()=>{for(const ctx of contexts)ctx.tactical.build(contacts);};build();
function equal(s,newDoctrine){
 for(const ctx of contexts)ctx.doctrineCommitment=newDoctrine;
 const expected=b.scanTarget(s),actual=a.scanTarget(s);assert.equal(actual?.id,expected?.id);assert.deepEqual([...a.claims],[...b.claims]);assert.equal(a.warCounters.intercepts,b.warCounters.intercepts);assert.equal(a.tactical.lastCandidates,b.tactical.lastCandidates);assert.equal(a.tactical.totalCandidates,b.tactical.totalCandidates);
 if(!newDoctrine){const prior=c.scanTarget(s);assert.equal(actual?.id,prior?.id);assert.deepEqual([...a.claims],[...c.claims]);assert.equal(a.warCounters.intercepts,c.warCounters.intercepts);}checks++;
}
for(const queryCache of [false,true])for(const newDoctrine of [false,true]){
 for(const ctx of contexts){ctx.v2Engine.queryCache=queryCache;ctx.claims.clear();ctx.warCounters.intercepts=0;ctx.tactical.totalCandidates=0;}
 for(let i=0;i<480;i++){
  const s={id:20000+i,type:classes[i%classes.length],team:i%2,factionKey:factions[i%factions.length],objective:6,group:i%3?{id:i%12}:null,x:72000+(random()-.5)*1200,y:42000+(random()-.5)*1200,r:i%3?6:80,alive:true,transit:i%53===0?{}:null,retreating:i%61===0,d:{damage:10+random()*500,sensor:[800,1350,2200][i%3]},target:i%4?contacts[i%contacts.length]:null,order:i%7?null:{kind:'attack',id:contacts[0].id},noDoctrine:i%5===0};
  for(const ctx of contexts){ctx.experience.pilots=i%11?'tactical':'classic';ctx.experience.squadrons=i%13!==0;ctx.labMode=i%71===0;ctx.factionChoice[s.team]=s.factionKey;}
  // Old archive comparisons restart reservations around new-rule intervals.
  if(newDoctrine){c.claims=new Map(a.claims);c.warCounters.intercepts=a.warCounters.intercepts;}
  equal(s,newDoctrine);
  if(i%37===0){const q=contacts[i%contacts.length];q.x+=100;q.alive=!q.alive;q.team=1-q.team;}
  if(i%80===0){contacts.push({...contacts[0],id:30000+i});for(const ctx of contexts)ctx.tactical.insert(contacts.at(-1));}
  if(i%160===0)build();
 }
}
// Equal-score candidates keep the first row/cell/insertion encounter rather
// than ID order. Sensor boundaries, manual selection and coarse false positives
// retain the same rules. A large reservation exercises overflow-target weighting.
const tied=[{...contacts[0],id:9,x:72010,y:42000,team:1,type:'bomber',alive:true,transit:null,warp:0,hp:100,structure:1,target:null},{...contacts[0],id:2,x:71990,y:42000,team:1,type:'bomber',alive:true,transit:null,warp:0,hp:100,structure:1,target:null}];
for(const ctx of contexts){ctx.labMode=false;ctx.claims.clear();ctx.warCounters.intercepts=0;ctx.tactical.totalCandidates=0;ctx.tactical.build(tied);ctx.experience.pilots='tactical';ctx.experience.squadrons=true;}
const s={id:7,type:'fighter',team:0,factionKey:'aegis',x:72000,y:42000,r:6,d:{sensor:1350,damage:80},noDoctrine:true};equal(s,false);assert.equal(a.scanTarget({...s,target:tied[0]}).id,9);b.scanTarget({...s,target:tied[0]});c.scanTarget({...s,target:tied[0]});checks++;
for(const ctx of contexts)ctx.claims.set(9,1e8);equal(s,false);
console.log(`PASS ${checks} exact ordered sensing cases: both teams, all classes/factions, old/new doctrine, sensor/cache/manual branches, live state edits, births/rebuilds, target reservations and intercept accounting`);
