const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const E=require('../modular/js/24-faction-expansion.js');
const C=require('../modular/js/10-component-core.js');
const A=require('../modular/js/07-v2-assets.js');
let checks=0;
function check(name,fn){fn();checks++;console.log('PASS '+name);}
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
const blueprints=[];
for(const faction of Object.keys(E.factions))for(const type of E.classes)blueprints.push(C.preset(faction,type,A));
check('All 146 previous stock blueprints, role counts, mass geometry and supplied outputs remain exact',()=>{
 const references={};for(const [f,d]of Object.entries(A.designs))if(['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra'].includes(f))for(const t of d.allowed){const b=C.preset(f,t,A),m=C.compile(b);references[f+':'+t]={id:b.id,bp:b,counts:Array.from(m.roles),mass:C.massGeometry(m),outputs:C.outputs(b)};}
 assert.equal(Object.keys(references).length,146);
 // Captured from 4bbac6c before the catalogue/faction expansion was applied.
 assert.equal(hash(references),'d84aff90674ee398d658ca9fc4bb4c4fa0dfd7ceb356c2a01bc325ba5b29f68c');
});
check('Three original identities expose exactly eight classes and the 24 planned ship names',()=>{
 assert.deepEqual(Object.keys(E.factions),['stormglass','loom','inertial']);assert.equal(blueprints.length,24);
 assert.equal(new Set(blueprints.map(b=>b.name)).size,24);assert.equal(new Set(blueprints.map(b=>b.id)).size,24);
 for(const f of Object.values(E.factions)){assert.equal(f.colors.length,10);assert.ok(f.colors.every(c=>/^#[0-9a-f]{6}$/i.test(c)));assert.deepEqual(f.allowed,E.classes);assert.ok(Object.isFrozen(f));assert.ok(f.doctrine.length>20);}
 assert.equal(C.preset('stormglass','flagship').name,'Tempest Crown');assert.equal(C.preset('loom','flagship').name,'Grand Loom');assert.equal(C.preset('inertial','flagship').name,'Stillpoint');
 assert.throws(()=>C.preset('stormglass','bastion',A));assert.throws(()=>E.preset('missing','fighter',C));
});
check('Every blueprint is a distinct connected occupied shape, with real component and voxel material',()=>{
 const shapes=new Set();for(const b of blueprints){const r=C.analyze(b),m=C.compile(b),shape=[b.width,b.height,Array.from(r.cells,p=>p>=0?1:0)];
  assert.equal(r.valid,true,b.faction+'/'+b.shipClass);assert.equal(r.components,1);assert.ok(r.occupied>35);assert.equal(m.count,r.occupied*3);assert.equal(m.partRoles.length,b.parts.length);assert.equal(m.componentDensity.length,m.mat.length);
  assert.ok(Array.from(m.mat).some(v=>v===5));assert.ok(Array.from(m.mat).some(v=>v===8));assert.ok(C.massGeometry(m).mass>0);shapes.add(hash(shape));
  for(const[f,d]of Object.entries(A.designs))if(!E.factions[f]&&d.allowed.includes(b.shipClass)){const old=C.preset(f,b.shipClass,A),o=C.analyze(old);assert.notEqual(hash(shape),hash([old.width,old.height,Array.from(o.cells,p=>p>=0?1:0)]));}
 }assert.equal(shapes.size,24);
});
check('Family silhouettes have quantifiable forks, open loom gaps and actual offset counterweight mass',()=>{
 for(const b of blueprints){const r=C.analyze(b);if(b.faction==='stormglass'){let leading=-1;for(let i=0;i<r.cells.length;i++)if(r.cells[i]>=0)leading=Math.max(leading,i%b.width);let runs=0,on=false;for(let y=0;y<b.height;y++){const hit=r.cells[leading+y*b.width]>=0;if(hit&&!on)runs++;on=hit;}assert.equal(runs,2,b.name+' must have two physical fork tips');}
  if(b.faction==='loom'){let gaps=0;for(let y=0;y<b.height;y++){const row=Array.from(r.cells.subarray(y*b.width,(y+1)*b.width)),first=row.findIndex(v=>v>=0),last=row.findLastIndex(v=>v>=0);for(let x=first;x<last;x++)if(row[x]<0)gaps++;}assert.ok(gaps>0,b.name+' must retain open trestle channels');}
  if(b.faction==='inertial')assert.ok(C.massGeometry(C.compile(b)).cy>0,b.name+' must carry an actual offset counterweight');
 }
});
check('Every mounted arsenal has full generation, stored energy, cooling and required physical ammunition support',()=>{
 for(const b of blueprints){const r=C.analyze(b),o=C.outputs(b),mounts=b.parts.filter(p=>C.weapons[p.kind]);assert.ok(r.generation>=r.power,b.name);assert.equal(o.power,1,b.name);assert.ok(o.bridge>0&&o.core>0&&o.warp>0&&o.sensor>0&&o.thrust===2&&o.turn===2,b.name);assert.ok(o.battery>=120&&o.cooling>=1,b.name);
  assert.ok(mounts.length>0);assert.ok(mounts.every(p=>C.weapons[p.kind].exotic),b.name+' cannot conceal stock fallback mounts');
  for(const p of mounts){const k=C.weapons[p.kind];assert.ok(o.battery+40>=k.energy);if(!k.energyOnly)assert.ok(o.ammo>0,b.name+' needs a physical ammo store');}
  if(mounts.some(p=>p.kind==='coronaCage'))assert.ok(mounts.some(p=>p.kind==='stormseed'));if(mounts.some(p=>p.kind==='ripcord'))assert.ok(mounts.some(p=>p.kind==='keelhook'));
  const lost=b.parts.map(p=>p.kind==='reactor'?0:1);assert.equal(C.outputs(b,lost).power,0,b.name+' cannot receive phantom generation');
 }
});
check('Carriers have two real hangars and an editable same-faction fighter; command hulls have a launch bay',()=>{
 for(const f of Object.keys(E.factions)){assert.equal(C.analyze(C.preset(f,'carrier')).counts.hangar,2);assert.equal(C.analyze(C.preset(f,'flagship')).counts.hangar,1);const fighter=C.preset(f,'fighter');assert.equal(fighter.faction,f);assert.equal(fighter.shipClass,'fighter');assert.equal(C.analyze(fighter).valid,true);}
});
check('All nine mechanics and safety parts work in mixed custom-faction blueprints',()=>{
 const parts=Object.keys(E.weapons),base=C.preset('inertial','flagship'),source=base.parts.findIndex(p=>p.kind==='periapsis'),space=base.parts[source];
 for(const kind of parts){const changed=C.normalize({...base,faction:'customfleet',parts:base.parts.map((p,i)=>i===source?{...p,kind}:p)});assert.equal(C.analyze(changed).valid,true,kind);assert.equal(C.primaryWeapon(changed).kit.mechanic,kind);assert.equal(C.compile(changed).factionStyle,'customfleet');assert.deepEqual(C.refit(changed).parts,changed.parts);}
 assert.equal(parts.length,9);assert.equal(new Set(parts.map(k=>C.weapons[k].mechanic)).size,9);assert.equal(C.weapons.crossStitch.ammoCost,2);assert.equal(C.weapons.tidalYoke.ammoCost,2);
 for(const kind of ['isolationBus','blastBulkhead','ventPanel']){assert.ok(C.catalog[kind]);assert.ok(!C.weapons[kind]);for(let rotation=0;rotation<4;rotation++){const s=C.size({kind,rotation});assert.ok(s.w*s.h>0);}}
 assert.equal(space.kind,'periapsis');
});
check('Building all new presets does not consume randomness, mutate metadata or change previous presets',()=>{
 const before=hash([E.factions,E.specs,E.weapons,E.assemblies]),original=Math.random;Math.random=()=>{throw Error('Blueprint construction cannot consume random state');};
 try{for(const b of blueprints){assert.deepEqual(C.preset(b.faction,b.shipClass),b);assert.deepEqual(C.normalize(JSON.parse(JSON.stringify(b))),b);}}finally{Math.random=original;}
 assert.equal(hash([E.factions,E.specs,E.weapons,E.assemblies]),before);
});
check('UMD browser construction matches Node geometry and catalogue exactly',()=>{
 const context=vm.createContext({});for(const file of ['24-faction-expansion.js','27-frontier-fleet.js','28-prismatic-synod.js','29-obsidian-dominion.js','30-free-worlds.js','31-sporehost-communion.js','32-assimilation-conclave.js','41-grave-tide.js','33-sci-fi-fleets.js','38-fleet-hulls.js','10-component-core.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../modular/js',file),'utf8'),context);
 const B=context.VFComponents;assert.deepEqual(JSON.parse(JSON.stringify(B.catalog)),C.catalog);for(const b of blueprints)assert.deepEqual(JSON.parse(JSON.stringify(B.preset(b.faction,b.shipClass))),b);
});
console.log(`Faction expansion: ${checks} contracts passed; 24 authored designs and 146 preserved baselines.`);
