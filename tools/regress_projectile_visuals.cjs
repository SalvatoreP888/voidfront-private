'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {buildSync}=require('esbuild');
const base=path.resolve('.');const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf091/visual-unit';fs.mkdirSync(out,{recursive:true});
function moduleAt(file){const module={exports:{}};new Function('module','exports',buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node',target:'es2022'}).outputFiles[0].text)(module,module.exports);return module.exports;}
const {ProjectileVisualProducer}=moduleAt(path.join(base,'engine/presentation/projectile-visual-producer.ts'));
const {ProjectileVisualStore}=moduleAt(path.join(base,'engine/presentation/projectile-visual-store.ts'));
const feel=require(path.join(base,'modular/js/50-weapon-feel.js'));
const sourceFile=path.join(base,'modular/js/50-weapon-feel.js'),sourceSHA256=crypto.createHash('sha256').update(fs.readFileSync(sourceFile)).digest('hex');
const producer=new ProjectileVisualProducer(),view=new ProjectileVisualStore(),trusted=new ProjectileVisualStore(false),oracle=feel.presentation();let frames=0,comparisons=0,trustedComparisons=0;const held=[];
const round={_gen:1,_impactId:7,kind:'shell',damage:5,x:0,y:-0,px:0,py:-0,vx:123.25,vy:-7,r:1,age:1,maxAge:Infinity,color:'#aabbcc',guided:true,path:[{x:-0,y:0},{x:3.125,y:9.25}],ramDrone:{angle:.125,blocks:[1,2],id:7,manual:true}},retired={...round,_impactId:8,ramDrone:undefined,biter:{angle:-.25,id:8},guided:false,path:undefined,_gone:true};
const authority=new Float64Array([1,-0,NaN,Infinity]);round.authority=authority;
let oldKey,oldX;
for(let frame=0;frame<120;frame++){
 round.x=frame/7;round.y=frame%3?-0:0;round.age=frame/60;round.path[1].x=frame/11;
 const time=frame/60,row={time,end:1/60,points:[{t:0,x:round.x-1,y:-0,vx:1,vy:2},{t:1/120,x:round.x-.25,y:1/3,vx:4,vy:5},{t:1/60,x:round.x,y:round.y,vx:round.vx,vy:round.vy}]};
 const terminalRound={kind:'shell',color:'#fedcba',r:1,age:round.age,vx:4,vy:5},terminal={round:terminalRound,row:{time,end:1/120,points:row.points.slice(0,2)}};
 const trace={time,rows:[[round,row]],terminal:[terminal]};oracle.importFrame(trace);
 producer.begin([round],trace,{drones:[retired,round],biters:[retired],pool:[],retired:[retired]});
 const key=producer.reference(round);assert.equal(typeof key,'number');const external=new Map();if(frame===1)external.set(oldKey,1);
 const result=producer.finish(external),packet=structuredClone(result.packet,{transfer:result.transfer});view.begin(packet);view.finish();trusted.begin(packet);trusted.finish();frames++;assert(require('node:util').types.isProxy(view.live()[0]));assert(!require('node:util').types.isProxy(trusted.live()[0]));
 assert.equal(view.count(),1);assert.equal(view.drones().length,2);assert.equal(view.biters().length,1);assert(view.drones()[0]._gone);assert.equal(view.live()[0],view.drones()[1]);
 assert.equal(authority.byteLength,32);assert(Object.is(authority[1],-0));assert(Number.isNaN(authority[2]));assert.equal(authority[3],Infinity);
 for(const fraction of [-.5,0,.125,.5,.875,1,1.5]){
  const expected=oracle.view(round,fraction),actual=view.sample(key,fraction),fast=trusted.sample(key,fraction);assert.equal(fast===null,actual===null);if(fast)for(const field of ['x','y','vx','vy','age']){assert(Object.is(fast[field],actual[field]));trustedComparisons++;}assert.equal(actual===null,expected===null);
  if(actual)for(const field of ['x','y','vx','vy','age']){assert(Object.is(actual[field],expected[field]),`${frame}/${fraction}/${field}`);comparisons++;}
  const expectedTerminal=oracle.terminals(fraction),actualTerminal=view.terminals(fraction);assert.equal(actualTerminal.length,expectedTerminal.length);for(let i=0;i<actualTerminal.length;i++)for(const field of ['x','y','vx','vy','age'])assert(Object.is(actualTerminal[i][field],expectedTerminal[i][field]));
 }
 view.sample(key,.125);const linear=view.linear(key,.5);for(const field of ['vx','vy','age'])assert(Object.is(linear[field],round[field]),'mixed clean/linear '+field);const sampled=view.sample(key,.125),expectedMixed=oracle.view(round,.125);for(const field of ['x','y','vx','vy','age'])assert(Object.is(sampled[field],expectedMixed[field]));
 const pathView=view.path(key);assert.equal(pathView.count,2);for(let i=0;i<2;i++){assert(Object.is(pathView.x(i),round.path[i].x));assert(Object.is(pathView.y(i),round.path[i].y));}
 assert.throws(()=>{view.live()[0].x=9;},/readonly/);assert.throws(()=>view.live()[0].damage,/Unmigrated/);assert.throws(()=>producer.assertGeneric(round),/generic graph/);
 held.push(packet);if(held.length>2){const old=held.shift(),release=old.arena.release,buffer=structuredClone(old.arena.buffer,{transfer:[old.arena.buffer]});assert(producer.recycle(buffer,release));}
 if(frame===0){oldKey=key;oldX=view.lookup(key).x;round._gen++;}if(frame===1){assert.notEqual(key,oldKey);assert(Object.is(view.lookup(oldKey).x,oldX));}
}
for(const old of held){const release=old.arena.release,buffer=structuredClone(old.arena.buffer,{transfer:[old.arena.buffer]});assert(producer.recycle(buffer,release));}assert.equal(producer.status().storage.outstandingBuffers,0);assert(producer.status().storage.reused>100);
producer.reset();view.reset();producer.begin([],{time:10,rows:[],terminal:[]});const reset=producer.finish(new Map());view.begin(reset.packet);view.finish();assert.equal(view.count(),0);
const malformed=structuredClone(reset.packet);malformed.arena.layout={byteLength:0,lanes:[]};assert.throws(()=>new ProjectileVisualStore().begin(malformed),/lane set/);
const wrongView=structuredClone(reset.packet);wrongView.present=new Float32Array(wrongView.arena.buffer,wrongView.present.byteOffset,wrongView.present.length);assert.throws(()=>new ProjectileVisualStore().begin(wrongView),/aliases/);
const discs=new ProjectileVisualProducer(),discView=new ProjectileVisualStore();discs.begin([{kind:'disc',guided:true,veyraDisc:true,x:1,y:2,vx:3,vy:4}],{time:0,rows:[],terminal:[]});discView.begin(discs.finish(new Map()).packet);assert.equal(discView.live()[0].guided,true);assert.equal(discView.live()[0].veyraDisc,true);assert.equal(discView.live()[0].pathCount,0);
const {projectileVisualEncoder}=moduleAt(path.join(base,'engine/presentation/projectile-visual-frame.ts')),{ViewStore}=moduleAt(path.join(base,'engine/view-store.ts'));
const frameEncoder=projectileVisualEncoder(),frameView=new ViewStore();frameEncoder.prepare([],{time:0,rows:[],terminal:[]},{drones:[],biters:[],pool:[],retired:[]},[]);
const publication={ships:[],sim:0,tick:0,presentation:{}},envelope=frameEncoder.encode(publication).packet,published=frameView.apply(envelope);assert.equal(published.projectileVisuals.count(),0);assert.equal(published.rounds,undefined);
let rejectedEnvelopes=0;
for(const corrupt of [p=>{p.generation=p.graph.generation=p.visuals.generation='1';},p=>{p.frame=p.graph.frame=p.visuals.frame=0;},p=>{p.count=-1;},p=>{p.visuals.arena.release.ticket=0;},p=>{p.visuals.arena.release.generation++;},p=>{p.visuals.arena.release.capacity++;},p=>{p.frame++;}]){const bad=structuredClone(envelope);corrupt(bad);assert.throws(()=>frameView.apply(bad),/Invalid projectile/);assert.equal(frameView.read(),published,'Rejected envelope must retain its preceding published state.');rejectedEnvelopes++;}
frameEncoder.prepare([],{time:1,rows:[],terminal:[]},{drones:[],biters:[],pool:[],retired:[]},[]);assert.equal(frameView.apply(frameEncoder.encode(publication).packet),published,'No-op publications retain their decoded root identity.');assert(!Object.hasOwn(publication,'projectileVisuals'),'Derived consumer metadata must stay off authority.');
frameEncoder.reset();frameView.reset();
const report={passed:true,frames,comparisons,trustedComparisons,trustedRowsAreProxies:false,rejectedEnvelopes,oracleSourceSHA256:sourceSHA256,harnessSHA256:crypto.createHash('sha256').update(fs.readFileSync(__filename)).digest('hex'),scope:'Node same-host consumer interpolation differential, not canonical browser simulation or pixels; actual-game gates remain pending'};
fs.writeFileSync(path.join(out,'visual-store.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
