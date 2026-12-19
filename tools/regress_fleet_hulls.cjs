'use strict';
const assert=require('node:assert/strict'),C=require('../modular/js/10-component-core.js'),A=require('../modular/js/07-v2-assets.js'),H=require('../modular/js/38-fleet-hulls.js');
const Codec=require('../modular/js/05-save-codec.js'),vm=require('node:vm');
let checks=0,ships=0;const shapes=new Set(),systems=bp=>bp.parts.filter(p=>!['frame','armor','corridor','heavyArmor'].includes(p.kind)).map(p=>[p.kind,p.rotation]);
for(const[key,f]of Object.entries(A.designs))for(const type of f.allowed){
 const original=C.preset(key,type,A),copy=C.copy(original),bp=C.redesign(original),report=C.analyze(bp),model=C.compile(bp);
 assert.deepEqual(original,copy,'Historical input mutated');assert.notEqual(bp.id,original.id,key+'/'+type+' still uses the old hull');
 assert.deepEqual(systems(bp),systems(original),'Actual fitted systems and update order changed');
 assert(report.valid&&report.connected&&report.generation>=report.power,key+'/'+type);
 assert.equal(model.mat.length,C.compile(original).mat.length,'Stock grid memory increased');
 assert.equal(model.count,report.occupied*3);assert(model.componentDensity.every((v,i)=>model.mat[i]?v>0:v===0));
 assert.deepEqual(C.normalize(JSON.parse(JSON.stringify(bp))),bp,'Blueprint roundtrip');assert.deepEqual(C.redesign(original),bp,'Layout nondeterminism');
 const signature=JSON.stringify([bp.width,bp.height,Array.from(report.cells,v=>+(v>=0))]);assert(!shapes.has(signature),key+'/'+type+' duplicate physical silhouette');shapes.add(signature);
 const armed=C.fighterRefit(C.refit(bp));if(type==='fighter'){assert.deepEqual(armed.parts.filter(p=>C.weapons[p.kind]).map(p=>p.kind),['fighterBlaster']);assert(C.outputs(armed).ammo>0&&C.outputs(armed).power===1);}
 checks+=10;ships++;
}
assert.equal(ships,226);assert.equal(Object.keys(H.descriptions).length,26);assert.equal(C.MAX_GRID,128);assert.equal(C.blank().width,48);assert.equal(C.blank().height,32);
const huge=C.normalize({magic:'VF-SHIP',version:1,name:'Maximum grid index',faction:'aegis',shipClass:'fighter',width:128,height:128,parts:[{kind:'armor',x:127,y:127,rotation:0},{kind:'armor',x:126,y:127,rotation:0},{kind:'bridge',x:125,y:125,rotation:0},{kind:'reactor',x:123,y:125,rotation:0},{kind:'thruster',x:122,y:126,rotation:0}]});
const volume=C.compile(huge);assert.equal(volume.mat.length,49152);assert.equal(volume.partAt[16383],0);assert(volume.mat[49151]>0);
assert.throws(()=>C.normalize({...huge,width:129}),/128/);assert.throws(()=>C.normalize({...huge,parts:[{kind:'reactor',x:127,y:127,rotation:0}]}),/outside/);
const player=C.normalize({...C.preset('aegis','frigate',A),faction:'customnavy'});assert.deepEqual(C.redesign(player),player,'Player faction was rebuilt');
const balanced=C.fighterRefit(C.refit(C.redesign(C.preset('aegis','fighter',A))));
assert(Math.abs(C.propulsionCheck(balanced).offset)<.1,'Fighter drive packing causes a sustained yaw moment');
checks+=11;
const sections=['ships','rounds','wrecks','chips','groups','sites','bodies','rocks','statics','pending'];
const document=()=>Object.assign({magic:'VF-SAVE',schema:2,encoding:'le-base64-chunks-1',game:'Voidfront',rng:7,idNext:2,savedAt:{tick:120,sim:2},templates:{},globals:{factionChoice:{0:'aegis',1:'aegis'},extras:{v2:{edition:'v3',hullDesigns:C.HULL_DESIGNS_VERSION},player:{rules:{components:true,hullDesigns:C.HULL_DESIGNS_VERSION}}}}},Object.fromEntries(sections.map(k=>[k,[]])));
for(const codec of [Codec,vm.runInNewContext(Codec.workerSource())]){
 for(const modern of [true,false]){const doc=document();if(!modern){delete doc.globals.extras.v2.hullDesigns;delete doc.globals.extras.player.rules.hullDesigns;}const encoded=codec.encode(doc);assert.equal(codec.encode(codec.decode(encoded)),encoded);checks++;}
 for(const mutate of [d=>delete d.globals.extras.v2.hullDesigns,d=>delete d.globals.extras.player.rules.hullDesigns,d=>{d.globals.extras.v2.hullDesigns='future';d.globals.extras.player.rules.hullDesigns='future';},d=>d.globals.extras.v2.edition='v2',d=>delete d.globals.extras.player.rules.components]){const doc=document();mutate(doc);assert.throws(()=>codec.decode(doc),e=>e.code==='VF_SAVE_HULL_DESIGNS');checks++;}
}
for (const type of ['dronetender', 'biterbroodship']) {
  assert.doesNotThrow(() => H.geometry('aegis', type, 0, 0), 'described faction geometry for ' + type);
  assert.equal(typeof H.geometry('aegis', type, 0, 0), 'boolean');
}
console.log(JSON.stringify({checks,ships,factions:26,grid:C.MAX_GRID,stockVoxelAllocation:'unchanged',result:'PASS'}));
