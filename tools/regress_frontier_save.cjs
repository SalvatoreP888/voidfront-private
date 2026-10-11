// The same portable contract runs in the host codec and its import worker.
const assert=require('node:assert/strict'),vm=require('node:vm');
const codec=require('../modular/js/05-save-codec.js'),worker=vm.runInNewContext(codec.workerSource()),C=require('../modular/js/10-component-core.js'),A=require('../modular/js/07-v2-assets.js'),F=require('../modular/js/27-frontier-fleet.js'),D=require('../modular/js/23-destruction-core.js');
const sections=['ships','rounds','wrecks','chips','groups','sites','bodies','rocks','statics','pending'];let checks=0;const check=(name,fn)=>{fn();checks++;console.log('PASS '+name);};
function fixture(){
 const bp=C.preset('frontier','destroyer',A),model=C.compile(bp),state={initial:C.outputs(bp),output:C.outputs(bp),health:bp.parts.map(()=>1),energy:90,shots:1,mounts:bp.parts.map(p=>C.weapons[p.kind]?{angle:0,cooldown:0,heat:0,beam:null,...F.initMount()}:null)},ship={id:1,team:0,type:'destroyer',alive:true,x:71000,y:42000,vx:0,vy:0,model,modelKey:model.key,componentState:state};
 const world={...Object.fromEntries(sections.map(k=>[k,[]])),sim:2,tick:120,factionChoice:{0:'frontier',1:'aegis'}};world.ships=[ship];const runtime=D.create({components:C,world:()=>world});runtime.initShip(ship);
 const rail=bp.parts.findIndex(p=>p.kind==='spinalMassDriver'),burst=bp.parts.findIndex(p=>p.kind==='burstGaussBattery');Object.assign(state.mounts[rail],{charging:true,charge:.7,targetId:9});Object.assign(state.mounts[burst],{burstLeft:2,burstTimer:.08,targetId:9});
 return codec.captureCompact(world,{rng:7,idNext:2,extras:{frontier:F.VERSION,catastrophe:D.VERSION,catastropheState:runtime.capture(),player:{rules:{frontier:F.VERSION,catastrophe:D.VERSION,components:true}}}});
}
check('Powered charge, pending burst and real magazine inventories round-trip identically through host and worker',()=>{const doc=fixture(),text=codec.encode(doc);assert.equal(codec.encode(codec.decode(text)),text);assert.equal(JSON.stringify(worker.decode(text)),JSON.stringify(codec.decode(text)));});
check('Future, mismatched, missing and unpowered Frontier markers reject in both import paths',()=>{
 for(const mutate of [d=>d.globals.extras.frontier='frontier-v2',d=>d.globals.extras.player.rules.frontier='frontier-v2',d=>delete d.globals.extras.frontier,d=>delete d.globals.extras.player.rules.frontier,d=>d.globals.extras.player.rules.components=false,d=>{delete d.globals.extras.catastrophe;delete d.globals.extras.player.rules.catastrophe;delete d.globals.extras.catastropheState;}]){const doc=fixture();mutate(doc);for(const c of [codec,worker])assert.throws(()=>c.decode(codec.encode(doc)),e=>e.code==='VF_SAVE_DRAMATIC');}
});
check('Corrupt physical mount timers, identities and phase combinations reject atomically',()=>{
 for(const patch of [{charge:2},{charge:Infinity},{charge:-1},{charging:'yes'},{burstLeft:1},{targetId:0},{targetId:.5},{cooldown:-1},{heat:-1}]){const doc=fixture(),model=doc.templates[doc.ships[0].modelKey],i=model.blueprint.parts.findIndex(p=>p.kind==='spinalMassDriver');Object.assign(doc.ships[0].componentState.mounts[i],patch);for(const c of [codec,worker])assert.throws(()=>c.decode(codec.encode(doc)),e=>['VF_SAVE_DRAMATIC','VF_SAVE_FINITE'].includes(e.code));const world=Object.fromEntries(sections.map(k=>[k,[{sentinel:k}]])),before=JSON.stringify(world);let calls=0;assert.throws(()=>codec.apply(doc,world,{access:{setScalars(){calls++;}}}));assert.equal(JSON.stringify(world),before);assert.equal(calls,0);}
});
check('Fractional, excessive and nonfinite pending burst data cannot be imported',()=>{
 for(const patch of [{burstLeft:3},{burstLeft:.1},{burstTimer:.13},{burstTimer:Infinity},{charging:true},{targetId:-1}]){const doc=fixture(),i=doc.templates[doc.ships[0].modelKey].blueprint.parts.findIndex(p=>p.kind==='burstGaussBattery');Object.assign(doc.ships[0].componentState.mounts[i],patch);for(const c of [codec,worker])assert.throws(()=>c.decode(codec.encode(doc)),e=>['VF_SAVE_DRAMATIC','VF_SAVE_FINITE'].includes(e.code));}
});
console.log(`Frontier save compatibility: ${checks} contracts passed in host and worker.`);
