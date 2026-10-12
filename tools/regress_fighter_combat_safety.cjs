const assert=require('node:assert/strict');
const D=require('../modular/js/23-destruction-core.js');
const C=require('../modular/js/10-component-core.js');
const P=require('../modular/js/26-catastrophe-presentation.js');
const Codec=require('../modular/js/05-save-codec.js'),vm=require('node:vm');
let passed=0;
const check=(name,fn)=>{fn();passed++;console.log('PASS '+name);};
function fixture({marked=true,type='fighter',rotation=0,blocked=false,reserve=480}={}){
 const nx=12,ny=8,plane=nx*ny,v={nx,ny,nz:1,plane,cs:.4,version:0,mat:new Uint8Array(plane),hp:new Uint8Array(plane),top:new Int16Array(plane).fill(-1)};
 const parts=[{kind:'ammo',x:5,y:3,rotation},{kind:'reactor',x:2,y:3,rotation:0}];
 if(blocked)parts.push({kind:'frame',x:7,y:3,rotation:0});
 for(const p of parts){const size=C.size(p);for(let y=p.y;y<p.y+size.h;y++)for(let x=p.x;x<p.x+size.w;x++){const i=x+y*nx;v.mat[i]=1;v.hp[i]=255;v.top[i]=0;}}
 const b={id:1,type,team:0,x:0,y:0,vx:0,vy:0,angle:0,r:3,bodyMass:.22,bodyInertia:1,model:{...v,blueprint:{width:nx,height:ny,parts}},vox:v,alive:true,componentState:{energy:40,output:{cooling:0}}};
 const ally={id:2,type:'fighter',team:0,x:3,y:0,r:3,alive:true,vx:0,vy:0},enemy={...ally,id:3,team:1,x:4};
 const world={ships:[b,ally,enemy],wrecks:[],rounds:[],sim:0,tick:0},events=[],projectiles=[],damage=[],impulses=[],local=[];
 const controller=D.create({components:C,world:()=>world,hull:s=>s.vox||s.model,
  smallMagazine:s=>marked&&s.type==='fighter',
  localMagazineFailure:(s,r,e)=>{local.push({s,r,e});for(const i of r.indices){s.vox.hp[i]=0;s.vox.mat[i]=0;s.vox.top[i]=-1;}s.vox.version++;},
  damage:(...args)=>damage.push(args),impulse:(...args)=>impulses.push(args),projectile:p=>projectiles.push(p),effect:e=>events.push(e)});
 controller.initShip(b);const store=b.catastrophe.magazines[0];store.reserve=reserve;
 const hurt=()=>{for(const i of store.indices)v.hp[i]=64;v.version++;controller.onDamage(b,{by:1,sourceId:77,cause:'incoming ammunition impact'});};
 const advance=seconds=>{for(let n=0;n<Math.ceil(seconds*60);n++){world.sim+=1/60;world.tick++;controller.step();}};
 return {b,ally,enemy,v,store,world,events,projectiles,damage,impulses,local,controller,hurt,advance};
}
check('Fresh fighter magazine failures consume finite stores and physically remove only ammunition cells',()=>{
 const f=fixture(),before=Uint8Array.from(f.v.mat),ammo=new Set(f.store.indices);f.hurt();f.advance(4);
 assert.equal(f.store.capacity,480);assert.equal(f.store.reserve,0);assert.equal(f.store.status,'spent');assert.equal(f.store.bursts,1);assert.equal(f.local.length,1);
 assert.equal(f.local[0].e.energy,288);assert.equal(f.local[0].e.sourceId,77);assert.equal(f.local[0].e.by,1);
 for(let i=0;i<before.length;i++)assert.equal(f.v.mat[i],ammo.has(i)?0:before[i]);
 assert.equal(f.projectiles.length,0);assert.equal(f.damage.length,0);assert.equal(f.impulses.length,0);D.validateBody(f.b.catastrophe);D.validate(f.controller.capture());
});
check('Clear and blocked vents both stay local; no friendly or enemy collateral volley is created',()=>{
 for(const blocked of [false,true])for(const rotation of [0,1,2,3]){const f=fixture({blocked,rotation}),neighbors=JSON.stringify([f.ally,f.enemy]);f.hurt();f.advance(4);assert.equal(f.local.length,1);assert.equal(f.projectiles.length,0);assert.equal(f.damage.length,0);assert.equal(f.impulses.length,0);assert.equal(JSON.stringify([f.ally,f.enemy]),neighbors);assert.equal(f.events.some(e=>e.kind==='vent-blocked'),false);}
});
check('Partially expended stores burn only the remaining inventory; empty stores do not explode',()=>{
 const a=fixture({reserve:7});a.hurt();a.advance(3);assert.equal(a.store.reserve,0);assert.equal(a.local[0].e.energy,4.2);
 const b=fixture({reserve:0});b.hurt();b.advance(3);assert.equal(b.local.length,0);assert.equal(b.projectiles.length,0);assert.equal(b.events.some(e=>e.kind==='magazine-burst'),false);
 const c=fixture();assert.equal(c.controller.consumeAmmo(c.b,'shell',479),true);assert.equal(c.controller.consumeAmmo(c.b,'shell',2),false);assert.equal(c.store.reserve,1);c.hurt();c.advance(3);assert.equal(c.local[0].e.energy,.6);
});
check('Marked fighter fragments inherit bounded failures and conserve ammunition across fracture',()=>{
 const f=fixture();f.hurt();const indices=f.store.indices.slice(0,1),fragment={id:9,type:'fighter',isWreck:true,team:0,x:0,y:0,r:1,alive:true,angle:0,vx:0,vy:0,vox:{nx:1,ny:1,nz:1,plane:1,cs:.4,version:0,mat:new Uint8Array([1]),hp:new Uint8Array([64]),top:new Int16Array([0])}};
 f.controller.transferFragment(f.b,fragment,indices,{xmin:indices[0]%f.v.nx,ymin:Math.floor(indices[0]/f.v.nx),zmin:0});f.world.wrecks.push(fragment);
 assert.equal(f.store.reserve+fragment.catastrophe.magazines[0].reserve,480);f.advance(4);
 assert.equal(f.local.length,2);assert.equal(f.local.reduce((n,x)=>n+x.e.energy,0),288);assert.equal(f.store.reserve+fragment.catastrophe.magazines[0].reserve,0);assert.equal(f.projectiles.length,0);assert.equal(f.impulses.length,0);assert.equal(f.events.filter(e=>e.kind==='magazine-burst').length,2);
});
check('A live failing-store checkpoint resumes exact finite events and state',()=>{
 const a=fixture();a.hurt();a.advance(.25);const saved={body:structuredClone(a.b.catastrophe),state:a.controller.capture(),sim:a.world.sim,tick:a.world.tick,hp:Uint8Array.from(a.v.hp),mat:Uint8Array.from(a.v.mat),version:a.v.version};
 const b=fixture();b.b.catastrophe=structuredClone(saved.body);b.v.hp.set(saved.hp);b.v.mat.set(saved.mat);b.v.version=saved.version;b.world.sim=saved.sim;b.world.tick=saved.tick;b.controller.restore(saved.state);
 const cutoff=a.events.length;a.advance(4);b.advance(4);assert.deepEqual(b.b.catastrophe,a.b.catastrophe);assert.deepEqual(b.controller.capture(),a.controller.capture());assert.deepEqual(b.events,a.events.slice(cutoff));assert.deepEqual(b.v.hp,a.v.hp);assert.deepEqual(b.v.mat,a.v.mat);assert.equal(b.projectiles.length,0);
});
check('Unmarked historical fighter saves retain repeated physical cookoff salvos',()=>{
 const f=fixture({marked:false});f.hurt();f.advance(4);assert.equal(f.local.length,0);assert.equal(f.store.bursts,4);assert.equal(f.store.reserve,0);assert.equal(f.projectiles.length,12);assert.ok(f.projectiles.every(p=>p.friendlyFire===true&&p.kind==='catastrophe-shrapnel'&&p.damage===24));assert.equal(f.impulses.length,4);assert.ok(f.events.filter(e=>e.kind==='magazine-burst').every(e=>!e.compact));
});
check('Bomber and capital magazines retain original physical blasts and finite salvos',()=>{
 for(const type of ['bomber','frigate','battleship']){const f=fixture({marked:true,type});f.hurt();f.advance(4);assert.equal(f.local.length,0);assert.equal(f.store.bursts,4);assert.equal(f.projectiles.length,12);assert.equal(f.impulses.length,4);}
});
check('Contained fighter warnings and bursts expose only a short hull-sized cue',()=>{
 const f=fixture();f.hurt();f.advance(4);const e=f.events.filter(e=>e.kind==='magazine-burst');assert.equal(e.length,1);assert.equal(e[0].compact,true);assert.equal(e[0].duration,.3);assert.ok(e[0].radius<=f.b.r);assert.ok(f.events.filter(e=>e.kind==='magazine-warning').every(e=>e.compact));
 assert.equal(e[0].fighterSafety,D.FIGHTER_SAFETY_VERSION);
});
check('Actual fighter ammunition art stays inside the supplied physical footprint and expires without a salvo fan',()=>{
 for(const kind of ['magazine-compromised','magazine-warning','magazine-burst'])for(const scale of [.02,1,8]){
  const calls=[],g=new Proxy({},{get:(_,name)=>(...args)=>calls.push([name,...args]),set:(_,name,value)=>{calls.push([name,value]);return true;}}),p=P.create(),event={kind,x:0,y:0,time:0,radius:3,duration:.3,fighterSafety:D.FIGHTER_SAFETY_VERSION},before=JSON.stringify(event),random=Math.random;
  Math.random=()=>{throw Error('Decoration cannot consume the simulation RNG');};try{p.note(event);assert.equal(p.draw(g,{time:.1,scale}),1);assert.equal(calls.filter(r=>r[0]==='arc').length,0);for(const row of calls.filter(r=>['strokeRect','moveTo','lineTo'].includes(r[0])))for(const number of row.slice(1))assert.ok(Number.isFinite(number)&&Math.abs(number)<=event.radius);assert.equal(p.draw(g,{time:.31,scale}),0);assert.equal(JSON.stringify(event),before);}finally{Math.random=random;}
 }
});
const sections=['ships','rounds','wrecks','chips','groups','sites','bodies','rocks','statics','pending'];
function markedDocument(){return Object.assign({magic:'VF-SAVE',schema:2,encoding:'le-base64-chunks-1',game:'Voidfront',rng:7,idNext:2,savedAt:{tick:120,sim:2},templates:{},globals:{factionChoice:{0:'aegis',1:'aegis'},extras:{v2:{edition:'v3',compactFighters:'compact-fighters-v1',fighterSafety:D.FIGHTER_SAFETY_VERSION},player:{rules:{components:true,compactFighters:'compact-fighters-v1',catastrophe:D.VERSION,fighterSafety:D.FIGHTER_SAFETY_VERSION}},catastrophe:D.VERSION,catastropheState:{version:D.VERSION,serial:0,queue:[],contacts:[],completed:[]}}}},Object.fromEntries(sections.map(k=>[k,[]])));}
const worker=vm.runInNewContext(Codec.workerSource());
check('Host and canonical import worker preserve marked and historical unmarked documents exactly',()=>{
 for(const marked of [false,true]){const doc=markedDocument();if(!marked){delete doc.globals.extras.v2.fighterSafety;delete doc.globals.extras.player.rules.fighterSafety;}const bytes=Codec.encode(doc);assert.equal(Codec.encode(Codec.decode(bytes)),bytes);assert.equal(worker.encode(worker.decode(bytes)),bytes);}
});
check('Malformed, disagreeing and incompatible safety markers reject atomically in the host and import worker',()=>{
 const mutations=[d=>{d.globals.extras.v2.fighterSafety='fighter-safety-v2';d.globals.extras.player.rules.fighterSafety='fighter-safety-v2';},d=>delete d.globals.extras.v2.fighterSafety,d=>delete d.globals.extras.player.rules.fighterSafety,d=>d.globals.extras.v2.edition='v2',d=>delete d.globals.extras.v2.compactFighters,d=>delete d.globals.extras.player.rules.compactFighters,d=>d.globals.extras.player.rules.components=false,d=>delete d.globals.extras.catastrophe,d=>delete d.globals.extras.player.rules.catastrophe];
 for(const mutate of mutations){const doc=markedDocument();mutate(doc);for(const codec of [Codec,worker])assert.throws(()=>codec.decode(doc),e=>e.code==='VF_SAVE_FIGHTER_SAFETY');const world=Object.fromEntries(sections.map(k=>[k,[{sentinel:k}]]));world.factionChoice={0:'aegis',1:'machine'};const before=JSON.stringify(world);let hooks=0;assert.throws(()=>Codec.apply(doc,world,{access:{setScalars(){hooks++;}}}),e=>e.code==='VF_SAVE_FIGHTER_SAFETY');assert.equal(hooks,0);assert.equal(JSON.stringify(world),before);}
});
console.log(JSON.stringify({suite:'fighter-combat-safety',passed}));
