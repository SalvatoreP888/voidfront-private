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
console.log('PASS packet-v3 generation, ordering, immutable scan, material revision and asset lifetime');
