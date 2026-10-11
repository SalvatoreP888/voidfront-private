// Authoritative hazard and exotic state reject before mutation, including the
// exact same codec instantiated in an import worker. Legacy fixtures stay in
// their existing suites and retain their exact recorded field semantics.
const assert=require('node:assert/strict'),vm=require('node:vm');
const codec=require('../modular/js/05-save-codec.js');
const worker=vm.runInNewContext(codec.workerSource());
let checks=0;
function check(name,fn){fn();checks++;console.log('PASS '+name);}
const sections=['ships','rounds','wrecks','chips','groups','sites','bodies','rocks','statics','pending'];
function fixture(){return Object.assign({magic:'VF-SAVE',schema:2,encoding:'le-base64-chunks-1',game:'Voidfront',rng:7,idNext:200,savedAt:{tick:120,sim:2},globals:{factionChoice:{0:'stormglass',1:'inertial'}},templates:{}},Object.fromEntries(sections.map(k=>[k,[]])));}
function exotic(){
 const owner={ownerId:12,ownerGen:0,mountPart:3};
 const anchor=(id,kind,bodyKind='ship')=>({id,kind,...owner,bodyId:30+id,bodyGen:0,bodyKind,cell:id,partIndex:0,pair:0,expires:5,health:1});
 return {version:'exotic-v1',serial:9,anchors:[anchor(1,'seed'),anchor(2,'seed'),anchor(3,'hook'),anchor(4,'stitch'),anchor(5,'stitch')],
  links:[{id:6,kind:'corona',...owner,a:1,b:2,expires:5,length:100,charge:.7,energy:20},{id:7,kind:'tether',...owner,a:3,b:0,expires:5,length:100,charge:0,energy:20},{id:8,kind:'stitch',...owner,a:4,b:5,expires:5,length:100,charge:0,energy:20,previous:{ax:1,ay:2,bx:3,by:4}}],
  claims:[{id:9,kind:'periapsis',...owner,bodyId:90,bodyGen:1,bodyKind:'wreck',expires:5,charge:.5,angle:1,aimAngle:2,phase:0,energy:20}],
  mounts:[{...owner,kind:'arcFork',cooldown:.5,charge:.1}]};
}
function exoticDoc(){const d=fixture();d.globals.extras={exotics:'exotic-v1',player:{rules:{exotics:'exotic-v1'}},exoticState:exotic()};return d;}
function catastrophe(){
 const row=(uid,part,kind,index)=>({uid,part,kind,x:part-1,y:0,rotation:0,indices:[index],initialCells:1,initialHP:255,capacity:100,reserve:kind==='ammo'?43:0,charge:kind==='reactor'?27:0,status:'failing',fuse:.4,due:2.4,bursts:1,health:.2,by:1,sourceId:12,cause:'arc fork'});
 return{version:'catastrophe-v1',origin:'s:1',safety:'manual',deathCommitted:false,reactors:[row('s:1:0',0,'reactor',0)],magazines:[row('s:1:1',1,'ammo',1)],engines:[{...row('s:1:2',2,'thruster',2),status:'stable',health:1}],supports:[],timeline:[{id:'catastrophe-v1:1',kind:'reactor-warning',at:2,component:'s:1:0',by:1,cause:'arc fork',part:0,x:10,y:20}]};
}
function catastropheState(){return{version:'catastrophe-v1',serial:1,queue:[{id:'catastrophe-v1:hazard:s:1:1:magazine:1',body:'s:1',component:'s:1:1',kind:'magazine',at:2,energy:27,radius:20,by:1,sourceId:12,cause:'arc fork'}],contacts:[['s:1|w:1',1.8]],completed:['catastrophe-v1:hazard:s:0:0:magazine:1']};}
function catastropheDoc(){const d=fixture();d.ships=[{id:1,type:'cruiser',team:0,x:0,y:0,vx:1,vy:2,catastrophe:catastrophe()}];d.globals.extras={catastrophe:'catastrophe-v1',player:{rules:{catastrophe:'catastrophe-v1'}},catastropheState:catastropheState()};return d;}
function both(d){assert.equal(JSON.stringify(codec.decode(d)),JSON.stringify(worker.decode(JSON.stringify(d))));}
function rejects(d){assert.throws(()=>codec.decode(d),e=>e.code==='VF_SAVE_DRAMATIC');assert.throws(()=>worker.decode(d),e=>e.code==='VF_SAVE_DRAMATIC');}
check('Markerless historical documents retain their exact representation',()=>{const d=fixture();assert.equal(codec.encode(codec.decode(d)),codec.encode(d));both(d);});
check('The ship allocator cannot reuse active or retained vessel identities',()=>{
 const ship={id:1,type:'cruiser',team:0,alive:true,x:0,y:0,vx:1,vy:2};
 for(const schema of [1,2]){
  const valid=fixture();valid.schema=schema;valid.ships=[ship];valid.idNext=2;both(valid);
  const collisions=[d=>d.idNext=1];
  if(schema===2)collisions.push(d=>{d.retainedShips=[{...ship,id:2,alive:false}];});
  for(const mutate of collisions){
   const bad=structuredClone(valid);mutate(bad);
   for(const c of [codec,worker])assert.throws(()=>c.decode(bad),e=>e.code==='VF_SAVE_ENTITY');
   const world=Object.fromEntries(sections.map(k=>[k,[{sentinel:k}]]));world.factionChoice={0:'aegis',1:'machine'};
   const before=JSON.stringify(world);let hooks=0;
   assert.throws(()=>codec.apply(bad,world,{access:{setScalars(){hooks++;}}}),e=>e.code==='VF_SAVE_ENTITY');assert.equal(JSON.stringify(world),before);assert.equal(hooks,0);
  }
 }
});
check('Definition failures restore temporary faction bindings before any world commit',()=>{
 const doc=fixture();doc.ships=[{id:1,type:'unavailable',team:0,x:0,y:0,vx:1,vy:2}];
 for(const savedFactionDefinitions of [false,true]){
  const world=Object.fromEntries(sections.map(k=>[k,[{sentinel:k}]]));world.factionChoice={0:'aegis',1:'machine'};
  const factionIdentity=world.factionChoice,before=JSON.stringify(world);let hooks=0;
  assert.throws(()=>codec.apply(doc,world,{savedFactionDefinitions,def(team,type,key){assert.equal(key,'stormglass');assert.equal(world.factionChoice[0],savedFactionDefinitions?'aegis':'stormglass');throw Error('Unavailable vessel definition');},access:{setScalars(){hooks++;}}}),/Unavailable vessel definition/);
  assert.equal(world.factionChoice,factionIdentity);assert.equal(JSON.stringify(world),before);assert.equal(hooks,0);
 }
});
check('Exotic controllers retain their charge, generations, filament sweep and single wreck claim in worker imports',()=>both(exoticDoc()));
check('Unknown or conflicting rule markers and unmarked states reject',()=>{
 const mutations=[d=>d.globals.extras.exotics='exotic-v2',d=>d.globals.extras.player.rules.exotics='exotic-v2',d=>delete d.globals.extras.player.rules.exotics,d=>delete d.globals.extras.exotics,d=>delete d.globals.extras.exoticState,d=>d.globals.extras.catastrophe='catastrophe-v2',d=>d.globals.extras.catastropheState={}];
 for(const mutate of mutations){const d=exoticDoc();mutate(d);rejects(d);}
});
check('Exotic finite stores, supported fields, stable identities and real anchor endpoints are enforced',()=>{
 const mutations=[s=>s.serial=-1,s=>s.version='future',s=>s.serial=1,s=>s.anchors[0].health=2,s=>s.anchors[0].expires={__number:'Infinity'},s=>s.anchors[0].ownerGen=-1,s=>s.anchors[0].cell=.5,s=>s.anchors[0].pair=-1,s=>s.anchors[0].ghost=1,s=>s.anchors[1].id=1,s=>s.links[0].a=999,s=>s.links[0].b=0,s=>s.links[0].b=s.links[0].a,s=>s.links[2].previous.bx=1e8,s=>s.links[0].energy=-1,s=>s.claims.push({...s.claims[0],id:10}),s=>s.claims[0].bodyKind='ship',s=>s.claims[0].charge=4,s=>s.claims[0].aimAngle=-1,s=>s.claims[0].phase=1,s=>s.mounts.push({...s.mounts[0]}),s=>s.mounts[0].kind='laser',s=>s.mounts[0].cooldown=-.1];
 for(const mutate of mutations){const d=exoticDoc();mutate(d.globals.extras.exoticState);rejects(d);}
});
check('Malformed states cannot replace any live array, faction choice or scalar hook',()=>{
 const d=exoticDoc();d.globals.extras.exoticState.links[0].b=999;
 const world=Object.fromEntries(sections.map(k=>[k,[{sentinel:k}]]));world.factionChoice={0:'aegis',1:'machine'};
 const before=JSON.stringify(world);let hooks=0;
 assert.throws(()=>codec.apply(d,world,{access:{setScalars(){hooks++;}}}));assert.equal(JSON.stringify(world),before);assert.equal(hooks,0);
});
check('Exotic projectile payloads carry numeric owner identity without live references',()=>{
 const d=exoticDoc();d.rounds=[{x:0,y:0,vx:1,vy:2,exotic:{kind:'seed',ownerId:12,ownerGen:0,mountPart:3,serial:1,pair:0}}];both(d);
 for(const patch of [{kind:'beam'},{ownerGen:-1},{pair:-1},{serial:.5},{serial:0},{mountPart:{__number:'Infinity'}},{target:{__ref:'ship',id:1}}]){const bad=structuredClone(d);Object.assign(bad.rounds[0].exotic,patch);rejects(bad);}
});
check('Exotic pair and pending projectile identities cannot outrun their allocator or mutate live state',()=>{
 const pending={x:0,y:0,vx:1,vy:2,exotic:{kind:'stitch',ownerId:12,ownerGen:0,mountPart:3,serial:9,pair:8}};
 const valid=exoticDoc();valid.globals.extras.exoticState.anchors[0].pair=9;valid.rounds=[structuredClone(pending)];valid.retainedRounds=[structuredClone(pending)];both(valid);
 const mutations=[d=>d.globals.extras.exoticState.anchors[0].pair=10,d=>d.rounds[0].exotic.serial=10,d=>d.rounds[0].exotic.pair=10,d=>d.retainedRounds[0].exotic.serial=10,d=>d.retainedRounds[0].exotic.pair=10,d=>{const s=d.globals.extras.exoticState;s.serial=0;for(const key of ['anchors','links','claims','mounts'])s[key]=[];}];
 for(const mutate of mutations){
  const bad=structuredClone(valid);mutate(bad);rejects(bad);
  const world=Object.fromEntries(sections.map(k=>[k,[{sentinel:k}]]));world.factionChoice={0:'aegis',1:'machine'};
  const before=JSON.stringify(world);let hooks=0;
  assert.throws(()=>codec.apply(bad,world,{access:{setScalars(){hooks++;}}}),e=>e.code==='VF_SAVE_DRAMATIC');assert.equal(JSON.stringify(world),before);assert.equal(hooks,0);
 }
});
check('Finite failure stores, inherited attribution, pending fuses and contact guards survive both decoders',()=>both(catastropheDoc()));
check('Station and manually launched drone attribution remains signed through body and pending failure imports',()=>{
 const targets=d=>[...d.ships,...d.wrecks,...d.retainedShips].flatMap(b=>['reactors','magazines','engines','supports'].flatMap(k=>b.catastrophe[k])).concat(d.globals.extras.catastropheState.queue);
 const valid=catastropheDoc();
 valid.wrecks=[{...structuredClone(valid.ships[0]),isWreck:true,alive:true}];
 valid.retainedShips=[{...structuredClone(valid.ships[0]),id:2,alive:false}];
 for(const sourceId of [-100,-101,-1000000,-2000001,Number.MIN_SAFE_INTEGER,Number.MAX_SAFE_INTEGER]){
  const doc=structuredClone(valid);for(const record of targets(doc))record.sourceId=sourceId;
  both(doc);assert.equal(codec.encode(codec.decode(doc)),codec.encode(doc));
 }
 const malformed=[-100.5,.5,Number.MIN_SAFE_INTEGER-1,Number.MAX_SAFE_INTEGER+1,NaN,Infinity,-Infinity,null,'-100',{}, {__number:'NaN'},{__number:'Infinity'},{__number:'-Infinity'}];
 for(let i=0;i<targets(valid).length;i++)for(const sourceId of malformed){
  const bad=structuredClone(valid);targets(bad)[i].sourceId=sourceId;
  const validationError=e=>['VF_SAVE_DRAMATIC','VF_SAVE_FINITE'].includes(e.code);
  assert.throws(()=>codec.decode(bad),validationError);assert.throws(()=>worker.decode(bad),validationError);
  const world=Object.fromEntries(sections.map(k=>[k,[{sentinel:k}]]));world.factionChoice={0:'aegis',1:'machine'};
  const before=JSON.stringify(world);let hooks=0;
  assert.throws(()=>codec.apply(bad,world,{access:{setScalars(){hooks++;}}}),validationError);
  assert.equal(JSON.stringify(world),before);assert.equal(hooks,0);
 }
});
check('Optional collateral counts retain both teams and reject malformed totals before mutation',()=>{
 const valid=catastropheDoc();valid.globals.extras.collateralCounts=[0,Number.MAX_SAFE_INTEGER];both(valid);
 const exoticOnly=exoticDoc();exoticOnly.globals.extras.collateralCounts=[1,2];both(exoticOnly);
 const malformed=[null,{},[],[0],[0,1,2],[-1,0],[.5,0],[Number.MAX_SAFE_INTEGER+1,0],[0,{__number:'Infinity'}]];
 for(const counts of malformed){
  const bad=structuredClone(valid);bad.globals.extras.collateralCounts=counts;rejects(bad);
  const world=Object.fromEntries(sections.map(k=>[k,[{sentinel:k}]])),before=JSON.stringify(world);let hooks=0;
  assert.throws(()=>codec.apply(bad,world,{access:{setScalars(){hooks++;}}}),e=>e.code==='VF_SAVE_DRAMATIC');assert.equal(JSON.stringify(world),before);assert.equal(hooks,0);
 }
 const unmarked=fixture();unmarked.globals.extras={collateralCounts:[0,0]};rejects(unmarked);
});
check('Optional cinematic slowdown preserves exact return speed and committed expiry',()=>{
 const d=catastropheDoc();d.globals.extras.cinematicState={speed:2,due:2.6};d.globals.extras.catastrophePreferences={enabled:true,reducedFlash:true,cinematicSlowdown:true};both(d);
 for(const patch of [{speed:0},{speed:{__number:'Infinity'}},{due:1.9},{due:{__number:'Infinity'}},{clock:'frame'}]){const bad=structuredClone(d);Object.assign(bad.globals.extras.cinematicState,patch);rejects(bad);}
 const disabled=exoticDoc();disabled.globals.extras.cinematicState={speed:1,due:3};rejects(disabled);
 for(const patch of [{enabled:1},{reducedFlash:'false'},{cinematicSlowdown:null},{unsupported:true}]){const bad=structuredClone(d);Object.assign(bad.globals.extras.catastrophePreferences,patch);rejects(bad);}
 const legacy=fixture();legacy.globals.extras={catastrophePreferences:{enabled:false,reducedFlash:true,cinematicSlowdown:false}};both(legacy);
});
check('Failure identities, geometry, reserve bounds and bounded timelines reject malformed records',()=>{
 const mutations=[s=>s.version='future',s=>s.origin='wrong:1',s=>s.safety='unsafe',s=>s.deathCommitted=1,s=>s.reactors[0].reserve=101,s=>s.reactors[0].charge=-1,s=>s.reactors[0].due={__number:'Infinity'},s=>s.reactors[0].indices=[0,0],s=>s.magazines[0].indices=[0],s=>s.magazines[0].kind='reactor',s=>s.reactors[0].part=-1,s=>s.reactors[0].health=1.1,s=>s.reactors[0].initialHP=0,s=>s.reactors[0].uid=s.magazines[0].uid,s=>s.timeline[0].at=-1,s=>s.timeline[0].x={__number:'Infinity'},s=>s.timeline.push({...s.timeline[0]}),s=>s.timeline=Array.from({length:513},(_,i)=>({...s.timeline[0],id:'event:'+i}))];
 for(const mutate of mutations){const d=catastropheDoc();mutate(d.ships[0].catastrophe);rejects(d);}
 for(const mutate of [d=>delete d.globals.extras.catastropheState,d=>delete d.globals.extras.catastrophe,d=>delete d.globals.extras.player.rules.catastrophe,d=>d.ships[0]._gen=-1,d=>d.ships[0]._gen=.5,d=>d.wrecks=[{id:1,catastrophe:catastrophe()},{id:1,catastrophe:catastrophe()}]]){const d=catastropheDoc();mutate(d);rejects(d);}
});
check('Pending hazards cannot duplicate, spend negative energy or bypass committed event identities',()=>{
 const mutations=[s=>s.serial=-1,s=>s.serial=0,s=>s.queue[0].radius=0,s=>s.queue[0].energy=-1,s=>s.queue[0].sourceId=.5,s=>s.queue[0].at=3,s=>s.queue[0].kind='engine',s=>s.queue[0].body='1',s=>s.queue[0].body='s:999',s=>s.queue[0].component='missing',s=>s.queue[0].kind='reactor',s=>{s.queue[0].kind='reactor';s.queue[0].component='s:1:0';},s=>s.queue.push({...s.queue[0]}),s=>s.completed.push(s.queue[0].id),s=>s.completed.push(s.completed[0]),s=>s.contacts.push([...s.contacts[0]]),s=>s.contacts[0][0]='s:1|s:1',s=>s.contacts[0][1]=-.1,s=>s.contacts[0][1]=3,s=>s.queue[0].source={__ref:'ship',id:12}];
 for(const mutate of mutations){const d=catastropheDoc();mutate(d.globals.extras.catastropheState);rejects(d);}
});
check('Compact capture/apply preserves exact body hazards, fragment reserves and controller futures',()=>{
 const model={nx:4,ny:1,nz:1,plane:4,cs:1,count:4,totalHP:1020,version:0,mat:new Uint8Array(4).fill(1),hp:new Uint8Array(4).fill(255),role:new Uint8Array(4),top:new Int8Array(4)};
 const world=Object.fromEntries(sections.map(k=>[k,[]]));Object.assign(world,{sim:2,tick:120,factionChoice:{0:'stormglass',1:'inertial'},selected:[]});
 world.ships=[{id:1,_gen:2,type:'cruiser',team:0,alive:true,x:10,y:20,vx:1,vy:2,angle:.4,model,vox:null,d:{mass:4,hp:100},catastrophe:catastrophe()}];
 const fragment=structuredClone(catastrophe());fragment.deathCommitted=true;fragment.reactors[0].uid+='@w:1';fragment.reactors[0].capacity=50;fragment.reactors[0].charge=13.5;fragment.reactors[0].initialCells=1.5;
 world.wrecks=[{id:1,type:'cruiser',team:0,alive:true,isWreck:true,x:30,y:40,vx:3,vy:4,angle:.5,w:.2,model,vox:model,d:{mass:4,hp:100},catastrophe:fragment}];
 const extras={catastrophe:'catastrophe-v1',exotics:'exotic-v1',player:{rules:{catastrophe:'catastrophe-v1',exotics:'exotic-v1'}},catastropheState:catastropheState(),exoticState:exotic()},aux={rng:7,idNext:200,extras};
 const document=codec.captureCompact(world,aux),encoded=codec.encode(document),fresh={...world,...Object.fromEntries(sections.map(k=>[k,[]])),factionChoice:{0:'aegis',1:'machine'}};
 let restored;codec.apply(codec.decode(encoded),fresh,{def:()=>({mass:4,hp:100}),access:{setScalars(){},setExtra(v){restored=v;},syncShips(){},syncRoster(){},setSelected(){},clearClaims(){}}});
 assert.deepEqual(fresh.ships[0].catastrophe,world.ships[0].catastrophe);assert.deepEqual(fresh.wrecks[0].catastrophe,fragment);assert.equal(fresh.ships[0]._gen,2);assert.deepEqual(restored,extras);
 assert.equal(codec.encode(codec.captureCompact(fresh,{...aux,extras:restored})),encoded);
 const bad=JSON.parse(encoded);bad.ships[0].catastrophe.reactors[0].indices=[4];rejects(bad);
});
check('Causal origin restoration receives retained identity records after physical ship synchronization',()=>{
 const model={nx:4,ny:1,nz:1,plane:4,cs:1,count:4,totalHP:1020,version:0,mat:new Uint8Array(4).fill(1),hp:new Uint8Array(4).fill(255),role:new Uint8Array(4),top:new Int8Array(4)};
 const origin={id:1,type:'cruiser',team:0,alive:false,x:10,y:20,vx:1,vy:2,model,vox:null,d:{mass:4,hp:100},catastrophe:catastrophe()};
 origin.catastrophe.deathCommitted=true;for(const key of ['reactors','magazines','engines','supports'])for(const row of origin.catastrophe[key]){row.status='spent';row.charge=row.reserve=row.fuse=0;}
 const observer={id:2,type:'cruiser',team:0,alive:true,x:30,y:40,vx:3,vy:4,model,vox:null,d:{mass:4,hp:100},target:origin};
 const world=Object.fromEntries(sections.map(k=>[k,[]]));Object.assign(world,{ships:[observer],sim:2,tick:120,factionChoice:{0:'stormglass',1:'inertial'}});
 const extras={catastrophe:'catastrophe-v1',player:{rules:{catastrophe:'catastrophe-v1'}},catastropheState:{version:'catastrophe-v1',serial:1,queue:[],contacts:[],completed:[]}};
 const saved=codec.captureCompact(world,{rng:7,idNext:3,extras});assert.deepEqual(saved.retainedShips.map(s=>s.id),[1]);both(saved);
 const fresh=Object.fromEntries(sections.map(k=>[k,[]]));fresh.factionChoice={0:'aegis',1:'machine'};
 const events=[];let decodedOrigin;
 codec.apply(codec.decode(codec.encode(saved)),fresh,{def:()=>({mass:4,hp:100}),access:{
  setScalars(value){fresh.sim=value.sim;fresh.tick=value.tick;},setExtra(value){assert.deepEqual(value,extras);events.push('extras');},
  syncShips(active){assert.equal(active,fresh.ships);assert.deepEqual(active.map(s=>s.id),[2]);events.push('ships');},
  linkOrigins(decoded){assert.deepEqual(events,['extras','ships']);assert.deepEqual(decoded.map(s=>s.id),[1,2]);decodedOrigin=decoded.find(s=>s.id===1);assert.equal(fresh.ships[0].target,decodedOrigin);assert.equal(decodedOrigin.alive,false);events.push('origins');},
  syncRoster(active){assert.equal(active,fresh.ships);assert.deepEqual(events,['extras','ships','origins']);events.push('roster');},setSelected(){},clearClaims(){}
 }});
 assert.deepEqual(fresh.ships.map(s=>s.id),[2]);assert.deepEqual(decodedOrigin.catastrophe,origin.catastrophe);
 assert.equal(codec.encode(codec.captureCompact(fresh,{rng:7,idNext:3,extras})),codec.encode(saved));
});
check('Restored live controllers reproduce the complete next 120 fixed ticks of pending failures',()=>{
 for(const sourceId of [12,-100,-2000001]){
 const D=require('../modular/js/23-destruction-core.js'),E=require('../modular/js/25-exotic-arsenal.js');
 const world=Object.fromEntries(sections.map(k=>[k,[]]));Object.assign(world,{sim:2,tick:120,factionChoice:{0:'stormglass',1:'inertial'},selected:[]});
 const model={nx:4,ny:1,nz:1,plane:4,cs:1,count:4,totalHP:1020,version:0,mat:new Uint8Array(4).fill(1),hp:new Uint8Array(4).fill(255),role:new Uint8Array(4),top:new Int8Array(4)};
 world.ships=[{id:1,type:'cruiser',team:0,alive:true,x:10,y:20,vx:1,vy:2,angle:0,model,vox:null,d:{mass:4,hp:100},catastrophe:catastrophe()}];
 for(const key of ['reactors','magazines','engines','supports'])for(const row of world.ships[0].catastrophe[key])row.sourceId=sourceId;
 const host=w=>({world:()=>w,hull:b=>b.vox||b.model,health:(b,part,row)=>row.health,damage(b,x,y,energy,dx,dy,kind,by,opts){b.damageLoad=(b.damageLoad||0)+energy;b.lastFailureSource=opts.sourceId;},impulse(b,x,y,jx,jy){b.vx+=jx/4;b.vy+=jy/4;},projectile(p){w.rounds.push(p);}});
 const controlD=D.create(host(world)),controlE=E.create({world:()=>world});controlD.restore({version:'catastrophe-v1',serial:1,queue:[],contacts:[],completed:[]});controlE.restore(exotic());
 const extras=()=>({catastrophe:'catastrophe-v1',exotics:'exotic-v1',player:{rules:{catastrophe:'catastrophe-v1',exotics:'exotic-v1'}},catastropheState:controlD.capture(),exoticState:controlE.snapshot()});
 const document=codec.captureCompact(world,{rng:7,idNext:200,extras:extras()}),fresh={...world,...Object.fromEntries(sections.map(k=>[k,[]])),factionChoice:{0:'aegis',1:'machine'}};
 let loaded;codec.apply(codec.decode(codec.encode(document)),fresh,{def:()=>({mass:4,hp:100}),access:{setScalars(){},setExtra(v){loaded=v;},syncShips(){},syncRoster(){},setSelected(){},clearClaims(){}}});
 const replayD=D.create(host(fresh)),replayE=E.create({world:()=>fresh});replayD.restore(loaded.catastropheState);replayE.restore(loaded.exoticState);
 for(let i=0;i<120;i++){world.sim+=1/60;fresh.sim+=1/60;world.tick++;fresh.tick++;controlD.step(1/60);replayD.step(1/60);controlE.update();replayE.update();}
 assert.ok(world.ships[0].damageLoad>0);assert.equal(world.ships[0].lastFailureSource,sourceId);assert.equal(world.ships[0].catastrophe.reactors[0].charge,0);assert.ok(world.ships[0].catastrophe.magazines[0].reserve<43);
 const control=codec.captureCompact(world,{rng:7,idNext:200,extras:extras()}),replay=codec.captureCompact(fresh,{rng:7,idNext:200,extras:{...loaded,catastropheState:replayD.capture(),exoticState:replayE.snapshot()}});
 assert.equal(codec.encode(control),codec.encode(replay));
 }
});
console.log(`Dramatic destruction and exotic portability: ${checks} contracts passed.`);
