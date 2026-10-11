// VF058: refits change ordnance, never stock geometry/propulsion/casing.
const assert=require('node:assert/strict'),vm=require('node:vm'),{execFileSync}=require('node:child_process');
const C=require('../modular/js/10-component-core.js'),A=require('../modular/js/07-v2-assets.js'),E=require('../modular/js/24-faction-expansion.js');
const frozen='0a89311e9e668993c1f09c8869b42c3568de55e2',box={module:{exports:{}}};
vm.runInNewContext(execFileSync('git',['show',frozen+':modular/js/10-component-core.js'],{encoding:'utf8'}),box);
const old=box.module.exports,plain=v=>JSON.parse(JSON.stringify(v,(_,x)=>ArrayBuffer.isView(x)?Array.from(x):x));
let checks=0,ships=0;const check=(name,fn)=>{fn();checks++;};
for(const[f,d]of Object.entries(A.designs))if(!E.factions[f])for(const type of d.allowed){
 const archived=old.preset(f,type,A),base=C.preset(f,type,A),bp=C.refit(base),a=C.analyze(base),b=C.analyze(bp),m=C.compile(base),n=C.compile(bp);ships++;
 check(f+'/'+type+' old generator remains exact',()=>assert.deepEqual(plain(base),plain(archived)));
 check(f+'/'+type+' real new loadout is valid/idempotent',()=>{assert.ok(b.valid);assert.ok(bp.parts.some(p=>C.weapons[p.kind]?.refit));assert.notEqual(bp.id,base.id);assert.deepEqual(C.refit(bp),bp);});
 check(f+'/'+type+' full-power component outputs retained',()=>{assert.deepEqual(C.outputs(bp),C.outputs(base));assert.equal(C.outputs(bp).power,1);});
 check(f+'/'+type+' every footprint/rotation/hp/mass retained',()=>{assert.equal(bp.parts.length,base.parts.length);for(let i=0;i<base.parts.length;i++){const p=base.parts[i],q=bp.parts[i];assert.deepEqual([p.x,p.y,p.rotation,C.size(p)],[q.x,q.y,q.rotation,C.size(q)]);for(const k of ['hp','mass','power','generation'])assert.equal(C.catalog[p.kind][k],C.catalog[q.kind][k]);}});
 check(f+'/'+type+' physical voxel/role/mass grids retained',()=>{for(const k of ['mat','hp','role','top','partAt','componentDensity','roles','guns','count','totalHP','boundingRadius','partRoles'])assert.deepEqual(plain(n[k]),plain(m[k]),k);assert.deepEqual(Array.from(a.cells),Array.from(b.cells));});
 check(f+'/'+type+' nonweapon rooms and engines retained',()=>assert.deepEqual(bp.parts.filter(p=>!C.weapons[p.kind]),base.parts.filter(p=>!C.weapons[p.kind])));
 check(f+'/'+type+' mount can fail independently of reactor',()=>{const health=bp.parts.map(()=>1),i=bp.parts.findIndex(p=>C.weapons[p.kind]);health[i]=0;assert.equal(C.outputs(bp,health).weaponsAlive,C.outputs(bp).weaponsAlive-1);assert.equal(C.outputs(bp,health).core,C.outputs(bp).core);});
}
check('All 146 stock designs updated; twelve editable components',()=>{assert.equal(ships,146);assert.equal(C.refitSpecs.length,12);for(const[id,base]of C.refitSpecs){assert.equal(C.catalog[id].group,'Weapons');assert.ok(C.weapons[id].refit);assert.ok(C.catalog[base]);assert.match(C.catalog[id].color,/^#[0-9a-f]{6}$/i);assert.equal(C.catalog[id].detail,C.refitSpecs.find(p=>p[0]===id)[3]);}});
check('All 24 original exotic designs retain their authored loadouts through native refit setup',()=>{
 let expanded=0;for(const[f,d]of Object.entries(A.designs))if(E.factions[f])for(const type of d.allowed){const base=C.preset(f,type,A),bp=C.refit(base),out=C.outputs(bp);assert.deepEqual(bp,base);assert.deepEqual(C.refit(bp),bp);assert.ok(C.analyze(bp).valid);assert.equal(out.power,1);assert.ok(bp.parts.filter(p=>C.weapons[p.kind]).every(p=>C.weapons[p.kind].exotic));const m=C.compile(base),n=C.compile(bp);for(const k of ['mat','hp','role','top','partAt','componentDensity','roles','guns','count','totalHP','boundingRadius','partRoles'])assert.deepEqual(plain(n[k]),plain(m[k]),f+'/'+type+' '+k);expanded++;}assert.equal(expanded,24);assert.equal(ships+expanded,170);
});
check('Native salvo energy splits instead of multiplying fighter damage',()=>{const base={damage:1,speed:1,shield:1,pellets:1};for(const faction of ['aegis','militia']){const bp=C.refit(C.preset(faction,'fighter',A)),kit=C.nativeWeapon(bp,base);assert.ok(kit.pellets>=2&&kit.pellets<=3);assert.equal(kit.damage,1);assert.equal(C.nativeWeapon(bp,base),kit);assert.ok(Object.isFrozen(kit));}});
check('Energy weapons need no ammo; kinetics retain supply requirements',()=>{for(const id of ['ion','plasma','shard','cutter','phaseLens','phaseConvergence','screenPulse'])assert.ok(C.weapons[id].energyOnly);for(const id of ['burstCannon','flechette','siegeRail','torpedo','corrosive'])assert.ok(!C.weapons[id].energyOnly);});
check('Ion, heat, corrosion, penetration and physical scatter are distinct',()=>{assert.ok(C.weapons.ion.shield>1&&C.weapons.ion.jam>0);assert.ok(C.weapons.plasma.burn>0&&C.weapons.corrosive.corrode>0);assert.ok(C.weapons.siegeRail.penetration>C.weapons.railgun.penetration);assert.ok(C.weapons.torpedo.speed<C.weapons.missile.speed&&C.weapons.torpedo.splash>0);assert.equal(C.weapons.flechette.pellets,3);assert.ok(C.weapons.cutter.beam);});
console.log('Arsenal refits: '+checks+' passed, 0 failed; '+ships+' preserved stock grids; frozen '+frozen);
