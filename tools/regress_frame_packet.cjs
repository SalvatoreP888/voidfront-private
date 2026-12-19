'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
vm.runInThisContext(fs.readFileSync(require.resolve('../modular/js/60-engine.js'),'utf8'));
const W=globalThis.VFEngine.FramePacket;
// The unchanged historical transport contract is independently exercised
// against the new implementation; no historical expected values are repinned.
const original=fs.readFileSync(require.resolve('./regress_frame_wire.cjs'),'utf8');
new Function('require','console',original.replace("W=require('../modular/js/54-frame-wire.js')",'W=globalThis.VFEngine.FramePacket'))(require,console);
const e=W.encoder(),d=W.decoder(),v={ships:[{id:1,x:1,model:{nx:1,ny:1,nz:1,mat:new Uint8Array([1]),hp:new Uint8Array([80]),top:new Int8Array([0]),version:0}}]};
const send=()=>{const f=e.encode(v),p=structuredClone(f.packet,{transfer:f.transfer}),r=d.apply(p);e.recycle(p.numbers);return r;};
let frame=send();const model=frame.ships[0].model;for(let i=0;i<100;i++){v.ships[0].x++;frame=send();assert.equal(frame.ships[0].model,model);assert.equal(model.hp[0],80);}
assert(e.status().fieldsRead<20,'Unchanged material/asset graphs are not scanned.');
v.ships[0].model.hp[0]=20;v.ships[0].model.version++;frame=send();assert.equal(model.hp[0],20);
const packet=e.encode(v).packet;assert.throws(()=>d.apply({...packet,frame:packet.frame+1}),/order/);
e.reset();frame=send();assert.equal(frame.ships[0].x,101);
const generation=d.status().generation;assert(generation>1);
for(let i=0;i<200;i++){v.ships=[{id:i,x:i,model:{blueprint:{parts:[{kind:'armor'}]}}}];send();}
assert(e.status().nodes<20,'Replaced assets retire with their last owner.');assert(d.status().nodes<20);
const churnEncoder=W.encoder(),churnDecoder=W.decoder(),record={x:0};
for(let i=0;i<1000;i++)for(const present of [true,false]){if(present)record.transient=i;else delete record.transient;const f=churnEncoder.encode(record),packet=structuredClone(f.packet,{transfer:f.transfer}),view=churnDecoder.apply(packet);churnEncoder.recycle(packet.numbers);assert.equal(Object.hasOwn(view,'transient'),present);}
assert(churnEncoder.status().scalarColumns<8,'A deleted/readded scalar reuses its original binding.');
const equipment={initial:{power:1},health:[1,1],mounts:[null,{angle:0}],revision:0,routes:{energy:[1,1]}},healthEncoder=W.encoder(),healthDecoder=W.decoder();
const publishHealth=()=>{const frame=healthEncoder.encode({equipment}),packet=structuredClone(frame.packet,{transfer:frame.transfer}),view=healthDecoder.apply(packet);healthEncoder.recycle(packet.numbers);return view.equipment.health;};
const health=publishHealth();equipment.health[1]=.2;equipment.revision++;assert.equal(publishHealth(),health);assert.deepEqual(health,[1,.2],'Equipment damage revisions update the existing published array.');
equipment.health[1]=.8;equipment.revision++;publishHealth();assert.deepEqual(health,[1,.8],'Repair revisions update health without replacing its visible identity.');
const failureEncoder=W.encoder(),failureDecoder=W.decoder(),failures={reactors:[{state:{charge:10,status:'operational'}}]},failureRoot={failures};
const publishFailure=()=>{const f=failureEncoder.encode(failureRoot),p=structuredClone(f.packet,{transfer:f.transfer}),r=failureDecoder.apply(p);failureEncoder.recycle(p.numbers);return r;};
failureEncoder.stamp(failures,0);publishFailure();failures.reactors[0].state.charge=3;failures.reactors[0].state.status='failing';failureEncoder.stamp(failures,1);
assert.deepEqual(publishFailure().failures.reactors[0].state,{charge:3,status:'failing'},'A changed parent revision refreshes nested failure records.');
const cyclic={child:{value:1}};cyclic.child.parent=cyclic;failureRoot.failures=cyclic;failureEncoder.stamp(cyclic,0);publishFailure();cyclic.child.value=2;failureEncoder.stamp(cyclic,1);const cycleView=publishFailure().failures;
assert.equal(cycleView.child.parent,cycleView);assert.equal(cycleView.child.value,2);assert(failureEncoder.status().fieldsRead<30,'A cyclic refresh scans each record a bounded number of times.');
const sharedAsset={values:Array.from({length:10000},(_,i)=>i)},sharedEncoder=W.encoder(),sharedDecoder=W.decoder();sharedEncoder.stamp(sharedAsset,0);
for(let i=0;i<3;i++){const frame=sharedEncoder.encode({newContainer:[sharedAsset]}),packet=structuredClone(frame.packet,{transfer:frame.transfer});sharedDecoder.apply(packet);sharedEncoder.recycle(packet.numbers);if(i)assert(sharedEncoder.status().fieldsRead<10,'A fresh container does not refresh unchanged shared descendants.');}
{
  const be=W.encoder(),bd=W.decoder();
  assert.throws(()=>be.encode({payload:new DataView(new ArrayBuffer(8))}),/Unsupported typed array view: DataView/);
  be.reset();
  const big=be.encode({values:new BigInt64Array([1n,-2n])});
  const decodedBig=bd.apply(structuredClone(big.packet,{transfer:big.transfer}));
  be.recycle(big.packet.numbers);
  assert.deepEqual(Array.from(decodedBig.values),[1n,-2n]);
}
{
  const re=W.encoder({presentationOnly:true});
  assert.throws(()=>re.encode({ships:[],rounds:[{kind:'rail',damage:1,vx:0,team:0,unknownField:99}]}),/Unknown round field: unknownField/);
  re.reset();
  const ok=re.encode({ships:[],rounds:[{kind:'rail',damage:1,vx:0,team:0,x:1,y:2}]});
  re.recycle(ok.packet.numbers);
}
{
  const ee=W.encoder(),dd=W.decoder();
  const f=ee.encode({ships:[],rounds:[{kind:'rail',damage:1,vx:0,team:0,x:3,y:4,_pdTick:7,bounces:2}]});
  const p=structuredClone(f.packet,{transfer:f.transfer}),view=dd.apply(p);ee.recycle(p.numbers);
  assert.equal(view.rounds[0]._pdTick,7);assert.equal(view.rounds[0].bounces,2);
}
console.log('PASS packet-v3 generation, ordering, immutable scan, material revision and asset lifetime');
