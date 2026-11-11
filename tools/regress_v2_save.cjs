// Exact compact data reconstruction and invalid-document rejection, DOM-free.
const assert=require('node:assert/strict'),codec=require('../modular/js/05-save-codec.js'),core=require('../modular/js/06-v2-core.js');
const nx=8,ny=8,nz=3,n=nx*ny*nz,base={nx,ny,nz,cs:2,plane:nx*ny,count:n,totalHP:n*255,dirty:false,version:0,team:0,type:'cruiser',mat:new Uint8Array(n).fill(1),hp:new Uint8Array(n).fill(255),top:new Int8Array(nx*ny).fill(nz-1),role:new Uint8Array(n),roles:Uint32Array.of(n,0,0,0,0,0,0,0),compartments:{roomAt:new Int8Array(nx*ny).fill(2),areas:[]},guns:[],massProps:{raw:n,cx:0,cy:0,polar:1000}};
const ship=(id,vox=null)=>({id,type:'cruiser',team:0,model:base,vox,alive:true,x:id*100,y:200,vx:Math.PI,vy:-Math.PI,angle:.1,hp:1000,group:null,target:null,order:null,pilot:{flightBearing:Math.PI,turnUntil:10,wingId:2},d:{hp:1000,mass:10}});
const hpOnly=core.forkHull(base);hpOnly.hp[19]=241;
const broken=core.forkHull(base);core.writableMaterial(broken)[120]=0;broken.hp[120]=0;broken.top[56]=0;broken.count--;broken.version=1;broken.dirty=false;
const world={ships:[ship(1),ship(2),ship(3,hpOnly),ship(4,broken)],rounds:[],wrecks:[{id:1,type:'cruiser',team:0,x:10,y:20,vx:1,vy:1,angle:0,hp:NaN,alive:true,isWreck:true,model:base,vox:base,d:{hp:121.72}}],chips:[],groups:[],sites:[],bodies:[],rocks:[],statics:[],pending:[],selected:[],options:{production:false},warWave:7,sim:10,tick:600,factionChoice:{0:'aegis',1:'machine'}};
world.wrecks[0].model=world.wrecks[0].vox={...base,version:NaN};world.wrecks[0].proxyVersion=NaN;
const document=codec.captureCompact(world,{rng:12345,idNext:5}),encoded=codec.encode(document);
assert.equal(document.schema,2);assert.equal(document.ships[2].vox.__hullDelta,1);assert.equal(document.ships[3].vox.__hullDelta,1);assert.equal(document.ships[2].vox.chunks.mat,undefined);assert.ok(document.ships[3].vox.chunks.mat.length);
assert.equal(codec.encode(codec.decode(encoded)),encoded);
const live={...world,ships:[],rounds:[],wrecks:[],chips:[],groups:[],sites:[],bodies:[],rocks:[],statics:[],pending:[],factionChoice:{0:'aegis',1:'machine'}};
codec.apply(codec.decode(encoded),live,{def:()=>({hp:1000,mass:10})});
assert.equal(live.ships[0].model,live.ships[1].model);assert.equal(live.ships[2].vox.mat,live.ships[0].model.mat);assert.notEqual(live.ships[2].vox.hp,live.ships[0].model.hp);assert.notEqual(live.ships[2].vox.top,live.ships[0].model.top);assert.equal(live.ships[2].vox.hp[19],241);assert.equal(live.ships[3].vox.mat[120],0);assert.equal(live.ships[0].model.mat[120],1);assert.equal(live.ships[3].vox.sprite,null);assert.equal(live.ships[3].pilot.flightBearing,Math.PI);assert.equal(live.wrecks[0].d.hp,121.72);
const recaptured=codec.captureCompact(live,{rng:12345,idNext:5});assert.equal(codec.encode(recaptured),encoded);
assert.deepEqual(document.wrecks[0].hp,{__number:'NaN'});assert.ok(Number.isNaN(live.wrecks[0].hp));
assert.ok(Number.isNaN(live.wrecks[0].vox.version));assert.ok(Number.isNaN(live.wrecks[0].proxyVersion));
console.log('PASS Compact pages, shared models, exact precision and fragment damage definition');
const mutations=[d=>d.ships[1].id=d.ships[0].id,d=>d.savedAt.tick=-1,d=>d.ships[0].x=Infinity,d=>d.ships[0].x={__number:'NaN'},d=>d.wrecks[0].hp=NaN,d=>d.ships[3].vox.chunks.mat[0][0]=10000,d=>d.ships[3].vox.fields.nx=9,d=>d.ships[3].vox.chunks.mat[0][1].base64='???=',d=>d.templates['0:cruiser'].hp.length=1,d=>d.encoding='unknown'];
for(const mutate of mutations){const damaged=JSON.parse(encoded);mutate(damaged);assert.throws(()=>codec.decode(damaged));}
console.log('PASS Invalid compact shapes, byte counts, ranges, coordinates, identities and versions');
// A gun can retain a removed vessel and a pooled round with an older generation.
// They must stay reachable without being revived into active actor arrays.
const removed=ship(99);removed.alive=false;
const pooled={x:10,y:20,vx:30,vy:40,damage:15,team:1,_gen:7,_impactId:14,_gone:true,fuse:Infinity};
const active=ship(1);active.arsenal={scan:.2,nearby:[removed],cfg:{},mounts:[{target:removed,targetType:'ship'},{target:pooled,targetType:'round',targetGen:6}]};
const graph={...world,ships:[active],groups:[{id:1,team:0,type:'cruiser',members:[active,removed]}]};active.group=graph.groups[0];removed.group=graph.groups[0];
const runtime={version:1,pool:[[7,14]],retired:[],created:1,reused:0,cap:100,nextImpactProjId:15};
const retainedDoc=codec.captureCompact(graph,{rng:1,idNext:100,runtime,roundObjects:{pool:[pooled],retired:[]}}),fresh={...live,ships:[],groups:[],rounds:[],wrecks:[]};
let retainedRound;
codec.apply(codec.decode(codec.encode(retainedDoc)),fresh,{def:()=>({hp:1000,mass:10}),access:{setScalars(){},setRuntime(rt,rounds){assert.deepEqual(rt.poolReferences,[[0,0]]);retainedRound=rounds[0];},setExtra(){},syncShips(){},syncRoster(){},setSelected(){},clearClaims(){}}});
assert.equal(fresh.ships.length,1);assert.equal(fresh.rounds.length,0);assert.equal(fresh.ships[0].arsenal.mounts[0].target.id,99);assert.equal(fresh.ships[0].arsenal.mounts[0].target.alive,false);assert.equal(fresh.ships[0].arsenal.nearby[0],fresh.groups[0].members[1]);assert.equal(fresh.ships[0].arsenal.mounts[1].target,retainedRound);assert.equal(fresh.ships[0].arsenal.mounts[1].targetGen,6);assert.equal(retainedRound._gen,7);
for(const mutate of [d=>d.retainedShips[0].alive=true,d=>d.retainedShips[0].id=d.ships[0].id,d=>d.runtime.poolReferences=[[0,99]]]){const bad=JSON.parse(codec.encode(retainedDoc));mutate(bad);assert.throws(()=>codec.decode(bad));}
console.log('PASS Removed targets and recycled rounds retain identity without respawning');
const unlistedGroup=graph.groups[0],unlisted={...graph,groups:[],pending:[{team:0,type:'fighter',x:1,y:2,gr:unlistedGroup}]};
const unlistedDoc=codec.captureCompact(unlisted,{rng:1,idNext:100}),restored={...fresh,ships:[],groups:[],rounds:[],wrecks:[],pending:[]};
codec.apply(codec.decode(codec.encode(unlistedDoc)),restored,{def:()=>({hp:1000,mass:10})});
assert.equal(restored.groups.length,0);assert.equal(restored.ships[0].group.id,1);assert.equal(restored.pending[0].gr,restored.ships[0].group);assert.equal(restored.ships[0].group.members[0],restored.ships[0]);
console.log('PASS Delayed wings keep removed group references outside active groups');
// A completed launch can leave a retired wing only in a carrier's hangar.
// Preserve that graph even when no live ship or pending request points at it.
const carrier=ship(70),retiredWing={id:41,team:0,type:'fighter',members:[]};
carrier.hangar=[retiredWing,retiredWing];
const hangarWorld={...world,ships:[carrier],groups:[],pending:[]},hangarDoc=codec.captureCompact(hangarWorld,{rng:1,idNext:71}),hangarLive={...live,ships:[],groups:[],rounds:[],wrecks:[],pending:[]};
assert.equal(hangarDoc.retainedGroups.length,1);
codec.apply(codec.decode(codec.encode(hangarDoc)),hangarLive,{def:()=>({hp:1000,mass:10})});
assert.equal(hangarLive.groups.length,0);assert.equal(hangarLive.ships[0].hangar.length,2);assert.equal(hangarLive.ships[0].hangar[0].id,41);assert.equal(hangarLive.ships[0].hangar[0],hangarLive.ships[0].hangar[1]);
assert.equal(codec.encode(codec.captureCompact(hangarLive,{rng:1,idNext:71})),codec.encode(hangarDoc));
console.log('PASS Retired wings referenced only by hangars retain identity');
// All active ships of a class can be gone while a gun still retains a dead
// target and one of its smaller fragments. The fragment is not its base hull.
const lastCruiser=ship(199,hpOnly);lastCruiser.alive=false;
const observer=ship(12);observer.type='fighter';observer.model={...base,type:'fighter'};observer.target=lastCruiser;
const fragment={...base,nx:4,ny:4,nz:1,plane:16,count:16,totalHP:4080,mat:new Uint8Array(16).fill(1),hp:new Uint8Array(16).fill(255),role:new Uint8Array(16),top:new Int8Array(16).fill(0)};
const extinction={...world,ships:[observer],groups:[],pending:[],wrecks:[{...world.wrecks[0],model:fragment,vox:fragment}]},extinctionDoc=codec.captureCompact(extinction,{rng:1,idNext:200}),extinctionLive={...live,ships:[],groups:[],rounds:[],wrecks:[],pending:[]};
assert.equal(extinctionDoc.templates['0:cruiser'].nx,base.nx);
codec.apply(codec.decode(codec.encode(extinctionDoc)),extinctionLive,{def:()=>({hp:1000,mass:10})});
assert.equal(extinctionLive.ships.length,1);assert.equal(extinctionLive.ships[0].target.model.nx,base.nx);assert.equal(extinctionLive.ships[0].target.vox.hp[19],241);assert.equal(extinctionLive.wrecks[0].vox.nx,4);
assert.equal(codec.encode(codec.captureCompact(extinctionLive,{rng:1,idNext:200})),codec.encode(extinctionDoc));
console.log('PASS A wiped-out class retains its pristine base separately from fragments');
const cachedVox=core.forkHull(base),staleVox=core.forkHull(base);cachedVox.hp[19]=241;staleVox.hp[20]=227;
staleVox.sprite={canvas:{},width:100};cachedVox.sprite={canvas:{},width:200};
const cached=ship(30,cachedVox);cached.arsenal={scan:.2,mounts:[],integrityRef:cachedVox,integrityVersion:0};cached.extraArsenal={scan:.3,mounts:[],integrityRef:staleVox,integrityVersion:0};
const cacheWorld={...world,ships:[cached],groups:[],wrecks:[],pending:[]},cacheDoc=codec.captureCompact(cacheWorld,{rng:1,idNext:31}),cacheJSON=codec.encode(cacheDoc),cacheLive={...live,ships:[],groups:[],rounds:[],wrecks:[],pending:[]};
assert.deepEqual(cacheDoc.ships[0].arsenal.integrityRef,{__hullRef:'vox'});assert.equal(cacheDoc.ships[0].extraArsenal.integrityRef.sprite,undefined);
cachedVox.hp[19]=0;staleVox.hp[20]=0;assert.equal(codec.encode(cacheDoc),cacheJSON);
codec.apply(codec.decode(cacheJSON),cacheLive,{def:()=>({hp:1000,mass:10})});
assert.equal(cacheLive.ships[0].arsenal.integrityRef,cacheLive.ships[0].vox);assert.notEqual(cacheLive.ships[0].extraArsenal.integrityRef,cacheLive.ships[0].vox);assert.equal(cacheLive.ships[0].extraArsenal.integrityRef.hp[20],227);
assert.equal(codec.encode(codec.captureCompact(cacheLive,{rng:1,idNext:31})),cacheJSON);
for(const mutate of [d=>d.ships[0].arsenal.integrityRef.__hullRef='sprite',d=>d.ships[0].vox=null]){const bad=JSON.parse(cacheJSON);mutate(bad);assert.throws(()=>codec.decode(bad));}
console.log('PASS Weapon integrity caches preserve aliases and immutable snapshots without rendered images');
// Cache eviction/recreation can leave two pristine models of one class with
// different redraw metadata. Damage pages must reference the base actually
// stored in the document, not another instance owned by this ship.
const recreatedBase={...base,dirty:true},recreatedVox=core.forkHull(recreatedBase);recreatedVox.hp[21]=219;
const recreated=ship(82,recreatedVox);recreated.model=recreatedBase;
const recreatedWorld={...world,ships:[ship(81),recreated],wrecks:[],groups:[],pending:[]};
const recreatedDoc=codec.captureCompact(recreatedWorld,{rng:1,idNext:83}),recreatedLive={...live,ships:[],groups:[],rounds:[],wrecks:[],pending:[]};
codec.apply(codec.decode(codec.encode(recreatedDoc)),recreatedLive,{def:()=>({hp:1000,mass:10})});
assert.equal(recreatedLive.ships[1].vox.sprite,null);
assert.equal(recreatedLive.ships[1].vox.hp[21],219);
assert.equal(codec.encode(codec.captureCompact(recreatedLive,{rng:1,idNext:83})),codec.encode(recreatedDoc));
// Drawing can warm either the base or its damaged copy independently. This
// changes no physical state and must not change a portable battle snapshot.
recreatedLive.ships[0].model.dirty=false;recreatedLive.ships[1].vox.dirty=true;
assert.equal(codec.encode(codec.captureCompact(recreatedLive,{rng:1,idNext:83})),codec.encode(recreatedDoc));
recreatedLive.ships[1].vox.dirty=false;
assert.equal(codec.encode(codec.captureCompact(recreatedLive,{rng:1,idNext:83})),codec.encode(recreatedDoc));
console.log('PASS Recreated models retain exact damage independently of drawing-cache warmth');
// Production after a portable load can recreate the same component model.
// Its nested metadata and typed arrays are equal but have different identities.
const richBase={...base,blueprint:{name:'Component cruiser',parts:[{kind:'reactor',x:2,y:2,rotation:0}]},componentDensity:new Float64Array(n).fill(.65),partAt:new Int32Array(nx*ny).fill(0),gunX:[.5,0,0],escalationMounts:{xenohive:[]}};
const richCopy=structuredClone(richBase),richVox=core.forkHull(richCopy);richVox.hp[21]=219;
const firstRich=ship(90),secondRich=ship(91,richVox);firstRich.model=richBase;secondRich.model=richCopy;
const richWorld={...world,ships:[firstRich,secondRich],groups:[],pending:[],wrecks:[]};
const richDoc=codec.captureCompact(richWorld,{rng:1,idNext:92});
for(const key of ['blueprint','componentDensity','partAt','gunX','escalationMounts','compartments','roles','massProps'])assert.equal(richDoc.ships[1].vox.fields[key],undefined,key+' duplicated identical template metadata');
const richLive={...live,ships:[],groups:[],rounds:[],wrecks:[],pending:[]};
codec.apply(codec.decode(codec.encode(richDoc)),richLive,{def:()=>({hp:1000,mass:10})});
assert.equal(richLive.ships[1].vox.hp[21],219);
assert.equal(richLive.ships[1].vox.blueprint,richLive.ships[1].model.blueprint);
assert.equal(codec.encode(codec.captureCompact(richLive,{rng:1,idNext:92})),codec.encode(richDoc));
// Value comparison must preserve genuinely changed nested data and one-bit
// typed-array changes, rather than dropping whole categories of hull metadata.
richVox.blueprint=structuredClone(richCopy.blueprint);richVox.blueprint.parts[0].x=3;
richVox.componentDensity=richCopy.componentDensity.slice();new Uint8Array(richVox.componentDensity.buffer)[5*8]^=1;
richVox.partAt=richCopy.partAt.slice();richVox.partAt[7]=1;
const changedRich=codec.captureCompact(richWorld,{rng:1,idNext:92}),changedLive={...richLive,ships:[]};
assert.ok(changedRich.ships[1].vox.fields.blueprint);assert.ok(changedRich.ships[1].vox.fields.componentDensity);assert.ok(changedRich.ships[1].vox.fields.partAt);
codec.apply(codec.decode(codec.encode(changedRich)),changedLive,{def:()=>({hp:1000,mass:10})});
assert.equal(changedLive.ships[1].vox.blueprint.parts[0].x,3);assert.equal(changedLive.ships[1].vox.componentDensity[5],richVox.componentDensity[5]);assert.equal(changedLive.ships[1].vox.partAt[7],1);
assert.equal(codec.encode(codec.captureCompact(changedLive,{rng:1,idNext:92})),codec.encode(changedRich));
console.log('PASS Recreated component metadata stays canonical while exact changed values survive');
// VF065: pooled objects retain identity, but signature payloads and powered
// guidance belong to one projectile generation. Exercise the actual production
// helpers, not a duplicate scrubber, for every physical signature and both
// directions of cross-family reuse. The optional source override records a
// genuine failing historical candidate without editing its archived bytes.
const poolFS=require('node:fs'),poolVM=require('node:vm'),poolPath=require('node:path');
const poolSource=poolFS.readFileSync(process.env.VF_POOL_SOURCE_FILE||poolPath.join(__dirname,'../modular/js/03-main.js'),'utf8'),poolStart=poolSource.indexOf('const roundPool=[];'),poolEnd=poolSource.indexOf('function changeFlight(',poolStart);
assert.ok(poolStart>=0&&poolEnd>poolStart,'Actual production pool/init helpers must remain extractable');
const poolContext={Math,WEAPONS:{},nextImpactProjId:100,rigidEnabled:false,fleetWarfareEnabled:false};poolVM.createContext(poolContext);
poolVM.runInContext(poolSource.slice(poolStart,poolEnd)+'\nglobalThis.poolAPI={objects:roundPool,make:pooledRound,init:initRound,stats:()=>({created:roundPoolCreated,reused:roundPoolReused})};',poolContext);
const poolAPI=poolContext.poolAPI,signatureFleets=require('../modular/js/33-sci-fi-fleets.js'),signatureFields=['sciFi','sciFiPayload','sciFiGuide','sporehost','conclave'];
const signatures=Object.entries(signatureFleets.weapons).filter(([,kit])=>!kit.beam&&!kit.noRound&&kit.kind!=='drone').map(([kind,kit])=>({kind,kit}));assert.equal(signatures.length,17,'All actual projectile-emitting signature parts stay covered');
const ordinary=[['conventional',{kind:'shell'}],['refit',{kind:'rail',extraWeapon:'component-refit'}],['site',{kind:'fort',siteSource:3,source:-103}],['fragment',{kind:'fragment',fragment:true}],['exotic',{kind:'rocket',exotic:{kind:'loom-hook'}}],['disc',{kind:'veyra-disc',veyraDisc:true,guided:true,targetId:22}],['seeker',{kind:'seeker',guided:true,targetId:22}]];
function projectile(fields={}){return{x:10,y:20,px:10,py:20,vx:300,vy:0,ivx:300,ivy:0,team:0,source:17,factionKey:'aegis',kind:'shell',damage:12,r:1,age:0,fuse:Infinity,maxAge:5,weapon:{shield:1,penetration:.2,ricochet:false,shards:0},...fields};}
function signatureFixture(spec,owner=17,target=22){const{kind,kit}=spec,budget=kit.energyOnly?0:(kit.ammoCost||1)/(kit.pellets||1),meta={version:signatureFleets.VERSION,fleet:kit.fleet,kind,ownerId:owner,ownerGen:4,mountPart:2,budget},fields=projectile({kind:kit.kind,source:owner,factionKey:kit.fleet,mass:kit.mass||.002,sciFi:meta,sciFiPayload:kit.payload||kit.mechanic||kind});if(kit.fleet==='sporehost')fields.sporehost={kind,ownerId:owner,ownerGen:4,mountPart:2,budget};if(kit.fleet==='conclave')fields.conclave={kind,ownerId:owner,ownerGen:4,mountPart:2,budget};if(kit.guidance)fields.sciFiGuide={targetId:target,turn:kit.guideTurn||1,speed:kit.speed,remainingRange:kit.range};return fields;}
function reuseRound(prior,next,label){const old=projectile({...prior,_gen:9,_impactId:88,physical:true,_gone:true,_intercepted:true,mass:.5,bounces:2,velocityEvents:3,hitIds:[101]});poolAPI.objects.push(old);const actual=poolAPI.make(next);poolAPI.init(actual);assert.equal(actual,old,label+' keeps recycled identity');assert.equal(actual._gen,10,label+' invalidates old generation targets');assert.equal(actual._impactId,88,label+' keeps stable pooled identity');assert.equal(actual.physical,true);assert.equal(actual._gone,undefined);assert.equal(actual._intercepted,undefined);assert.equal(actual.bounces,0);assert.equal(actual.velocityEvents,0);assert.equal(actual.hitIds.length,0);assert.ok(actual.mass>0&&Number.isFinite(actual.mass));for(const key of signatureFields)assert.equal(actual[key],next[key],label+' leaked '+key);assert.equal(actual.source,next.source);assert.equal(actual.kind,next.kind);assert.equal(actual.vx,next.vx);return actual;}
let ordinaryCases=0,crossCases=0,reverseCases=0,portableCases=0;
const poolWorker=poolVM.runInNewContext(codec.workerSource());
for(const signature of signatures)for(const[name,fields]of ordinary){const fresh=projectile(fields),actual=reuseRound(signatureFixture(signature),fresh,signature.kind+' → '+name);ordinaryCases++;if(['conventional','refit','site','fragment'].includes(name)){const poolWorld={...world,ships:[],rounds:[actual],wrecks:[],groups:[],pending:[]},captured=codec.captureCompact(poolWorld,{rng:123,idNext:18}),text=codec.encode(captured);for(const reader of [codec,poolWorker]){const decoded=reader.decode(text);assert.equal(decoded.globals.extras?.sciFi,undefined);for(const key of signatureFields)assert.equal(decoded.rounds[0][key],undefined,'Ordinary saved round inherited '+key);assert.equal(codec.encode(decoded),text);}portableCases++;}}
console.log('PASS All '+ordinaryCases+' signature-to-ordinary pool transitions erase prior payload, owner and powered guidance; '+portableCases+' marker-free saves preserve exact host/worker data');
for(const prior of signatures)for(const next of signatures){reuseRound(signatureFixture(prior,17,22),signatureFixture(next,18,23),prior.kind+' → '+next.kind);crossCases++;}
console.log('PASS All '+crossCases+' ordered signature pool transitions retain only newly paid family metadata and current guidance target');
for(const[name,fields]of ordinary)for(const signature of signatures){reuseRound(projectile(fields),signatureFixture(signature,18,23),name+' → '+signature.kind);reverseCases++;}
assert.equal(poolAPI.stats().reused,ordinaryCases+crossCases+reverseCases);assert.equal(poolAPI.stats().created,0);assert.equal(poolAPI.objects.length,0);
console.log('PASS All '+reverseCases+' ordinary-to-signature pool transitions keep current payloads and generation-safe target invalidation without allocating new objects');

console.log('V2 save data tests passed');
