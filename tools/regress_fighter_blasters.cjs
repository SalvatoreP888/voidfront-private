'use strict';
const assert=require('node:assert/strict'),C=require('../modular/js/10-component-core.js'),A=require('../modular/js/07-v2-assets.js'),F=require('../modular/js/30-free-worlds.js');
const Codec=require('../modular/js/05-save-codec.js'),vm=require('node:vm');
let count=0;const cells=bp=>{const result=[];for(const p of bp.parts){const size=C.size(p);for(let y=p.y;y<p.y+size.h;y++)for(let x=p.x;x<p.x+size.w;x++)result.push(x+y*bp.width);}return result.sort((a,b)=>a-b);};
for(const[key,faction]of Object.entries(A.designs))for(const type of faction.allowed){
 const original=C.refit(C.preset(key,type,A)),input=C.copy(original),bp=C.fighterRefit(original);
 assert.deepEqual(original,input,key+'/'+type+' input mutation');
 if(type!=='fighter'){assert.deepEqual(bp,original,key+'/'+type+' unchanged');continue;}
 assert.deepEqual(cells(bp),cells(original),key+' actual occupied hull geometry');
 assert.deepEqual(C.fighterRefit(bp),bp,key+' idempotence');
 const guns=bp.parts.filter(p=>C.weapons[p.kind]);assert.equal(guns.length,1,key);assert.equal(guns[0].kind,'fighterBlaster');
 assert(C.analyze(bp).valid&&C.outputs(bp).power===1&&C.outputs(bp).ammo>0,key+' physically connected and supplied');
 const model=C.compile(bp);assert(model.componentDensity.every((d,i)=>model.mat[i]?d>0:d===0));count++;
}
const kit=C.weapons.fighterBlaster,reference=F.weapons.stingDartCannon;
assert.equal(kit.kind,reference.kind);assert.equal(kit.speed,reference.speed);assert.equal(C.catalog.fighterBlaster.color,F.specs.find(p=>p[0]==='stingDartCannon')[10]);
assert(kit.cd>reference.cd&&kit.damage<reference.damage&&kit.damage/kit.cd<reference.damage/reference.cd*.25);
assert(!kit.beam&&!kit.splash&&!kit.tracking&&!kit.energyOnly&&kit.ammoCost===1&&kit.mass>0&&kit.boundedRange===true);
assert.equal(C.fighterRefit(C.blank('aegis','fighter')).parts.length,0,'unarmed designs remain unarmed');
console.log('PASS '+count+' fighter hulls retain occupied geometry, one real blaster and finite supply; all other classes unchanged; Coalition firing-rate/damage reduction verified');

const sections=['ships','rounds','wrecks','chips','groups','sites','bodies','rocks','statics','pending'];
const document=()=>Object.assign({magic:'VF-SAVE',schema:2,encoding:'le-base64-chunks-1',game:'Voidfront',rng:7,idNext:2,savedAt:{tick:120,sim:2},templates:{},globals:{factionChoice:{0:'aegis',1:'aegis'},extras:{v2:{edition:'v3',fighterBlasters:C.FIGHTER_BLASTERS_VERSION},player:{rules:{components:true,fighterBlasters:C.FIGHTER_BLASTERS_VERSION}}}}},Object.fromEntries(sections.map(k=>[k,[]])));
const worker=vm.runInNewContext(Codec.workerSource());
for(const codec of [Codec,worker]){
 for(const marked of [true,false]){const doc=document();if(!marked){delete doc.globals.extras.v2.fighterBlasters;delete doc.globals.extras.player.rules.fighterBlasters;}const encoded=codec.encode(doc);assert.equal(codec.encode(codec.decode(encoded)),encoded);}
 for(const mutate of [d=>delete d.globals.extras.v2.fighterBlasters,d=>delete d.globals.extras.player.rules.fighterBlasters,d=>{d.globals.extras.v2.fighterBlasters='unknown';d.globals.extras.player.rules.fighterBlasters='unknown';},d=>d.globals.extras.v2.edition='v2',d=>delete d.globals.extras.player.rules.components]){const doc=document();mutate(doc);assert.throws(()=>codec.decode(doc),e=>e.code==='VF_SAVE_FIGHTER_BLASTERS');}
}
console.log('PASS host/import-worker marked and historical saves; unknown, mismatched and incompatible markers reject');
