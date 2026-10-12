'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const E=require('../modular/js/24-faction-expansion.js'),C=require('../modular/js/10-component-core.js'),A=require('../modular/js/07-v2-assets.js');
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');let checks=0;
const base={fighter:{damage:16,range:620},bomber:{damage:170,range:1250},frigate:{damage:36,range:1250},destroyer:{damage:78,range:1700},cruiser:{damage:170,range:2200},battleship:{damage:360,range:2800},carrier:{damage:52,range:1600},flagship:{damage:540,range:3400}};
for(const faction of Object.keys(E.factions))for(const type of E.classes){
 const ship={factionKey:faction,type,d:base[type]},bp=C.preset(faction,type),before=JSON.stringify([ship,bp,E.weapons,E.loadouts]),range=E.nativeEngagementRange(faction,type,ship.d.range),scale=E.nativeDamageScale(ship);
 const weapons=bp.parts.filter(p=>C.weapons[p.kind]&&p.kind!=='periapsis').map(p=>C.weapons[p.kind]);assert.ok(weapons.length>0);assert.equal(range,Math.min(ship.d.range,Math.max(...weapons.map(w=>w.range))));assert.ok(Number.isFinite(range)&&range>0&&range<=ship.d.range);
 assert.equal(scale,E.classes.indexOf(type)<2?1:Math.max(1,3*ship.d.damage/96));assert.ok(scale>=1&&scale<=18);
 assert.equal(E.nativeDamageScale({...ship,componentCustom:true}),1,'Custom full-catalogue blueprints keep catalogue damage');assert.equal(JSON.stringify([ship,bp,E.weapons,E.loadouts]),before,'Balance lookup cannot mutate construction, kits or source actor');checks++;
}
for(const key of Object.keys(A.designs).filter(k=>!E.factions[k]))for(const type of A.designs[key].allowed){const ship={factionKey:key,type,d:{damage:999,range:2317}};assert.equal(E.nativeDamageScale(ship),1);assert.equal(E.nativeEngagementRange(key,type,2317),2317);checks++;}
// The inactive wreck-cradle radius must not put native carriers out of reach.
assert.equal(E.nativeEngagementRange('inertial','carrier',1600),1300);assert.equal(E.nativeEngagementRange('stormglass','cruiser',2200),1600);assert.equal(E.nativeEngagementRange('loom','cruiser',2200),1400);checks++;
// The confirmed native doctrine goals now enter the actual opening battery.
for(const [f,type,bias,opener] of [['stormglass','cruiser',.70,'arcFork'],['stormglass','battleship',.70,'arcFork'],['inertial','cruiser',.67,'vectorBrake'],['inertial','carrier',.67,'vectorBrake']]){const r=E.nativeEngagementRange(f,type,base[type].range);assert.ok(r*bias<=E.weapons[opener].range+95,'Native preferred standoff must not strand its opening contact weapon');checks++;}
for(const damage of [NaN,Infinity,-1,0])assert.equal(E.nativeDamageScale({factionKey:'stormglass',type:'cruiser',d:{damage}}),1);
assert.equal(E.nativeDamageScale({factionKey:'stormglass',type:'flagship',d:{damage:1e9}}),18);assert.equal(E.nativeDamageScale(null),1);checks++;
for(const factionKey of ['constructor','toString','__proto__','hasOwnProperty','missing']){assert.equal(E.nativeDamageScale({factionKey,type:'cruiser',d:{damage:999}}),1);assert.equal(E.nativeEngagementRange(factionKey,'cruiser',2317),2317);checks++;}
// Preserve the original catalogue and all 146 historical stock assemblies.
const references={};for(const[f,d]of Object.entries(A.designs))if(['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra'].includes(f))for(const t of d.allowed){const b=C.preset(f,t,A),m=C.compile(b);references[f+':'+t]={id:b.id,bp:b,counts:Array.from(m.roles),mass:C.massGeometry(m),outputs:C.outputs(b)};}
assert.equal(hash(references),'d84aff90674ee398d658ca9fc4bb4c4fa0dfd7ceb356c2a01bc325ba5b29f68c');checks++;
console.log('PASS '+checks+' native balance range/calibration, custom catalogue independence, immutable19-faction inventory and146 exact historical assemblies');
