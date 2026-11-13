'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
vm.runInThisContext(fs.readFileSync(require.resolve('../modular/js/60-engine.js'),'utf8'));
const packet=VFEngine.FramePacket,W={...packet,encoder:options=>packet.encoder({...options,numericCache:true,retained:true,scalarLanes:true})};
for(const name of ['regress_frame_wire.cjs','regress_frame_packet.cjs']){
 let code=fs.readFileSync(require.resolve('./'+name),'utf8');
 code=code.replace("W=require('../modular/js/54-frame-wire.js')",'W=lanesWire').replace('const W=globalThis.VFEngine.FramePacket;','const W=lanesWire;');
 if(name==='regress_frame_packet.cjs')code=code.replace("new Function('require','console',original.replace(\"W=require('../modular/js/54-frame-wire.js')\",'W=globalThis.VFEngine.FramePacket'))(require,console);",'');
 new Function('require','console','lanesWire',code)(require,console,W);
}
new Function('require','console',fs.readFileSync(require.resolve('./regress_mount_schemas.cjs'),'utf8').replace('encoder=Engine.FramePacket.encoder()','encoder=Engine.FramePacket.encoder(Engine===W?{scalarLanes:true,retained:true,numericCache:true}:{})'))(require,console);
const encoders=[packet.encoder({retained:true,numericCache:true}),W.encoder()],decoders=[packet.decoder(),W.decoder()];
const values=[0,-0,NaN,Infinity,-Infinity,1/3,Number.MIN_VALUE,Number.MAX_VALUE,null,undefined,false,'numeric',{},()=>1,{getContext(){}}];
const record=Object.fromEntries(Array.from({length:33},(_,i)=>['p'+i,i])),root={record,items:[],material:{top:new Int16Array(1024),hp:new Uint8Array(1024).fill(100),mat:new Uint8Array(1024).fill(1),version:0}};
let odd=false,sharedLayout=0;
function send(){
 const packets=encoders.map(e=>{const f=e.encode(root);return structuredClone(f.packet,{transfer:f.transfer});});
 const views=packets.map((p,i)=>decoders[i].apply(p));assert.deepEqual(views[1],views[0]);
 assert.equal(packets[1].version,4);odd||=packets[1].count%2===1;sharedLayout+=packets[1].schemas.length;
 encoders.forEach((e,i)=>e.recycle(packets[i].numbers));return views[1];
}
send();record.p31=-31;assert.equal(send().record.p31,-31,'The sign bit is a real numeric slot.');
delete record.p31;assert(!Object.hasOwn(send().record,'p31'));
record.p31=31;send();
delete record.p3;Object.setPrototypeOf(record,{p3:99});assert(!Object.hasOwn(send().record,'p3'),'Inherited numeric fields remain absent.');Object.setPrototypeOf(record,Object.prototype);record.p3=3;
for(let tick=0;tick<1600;tick++){
 record.p0=values[tick%values.length];record.p1=tick/7;record.p31=values[(tick+3)%values.length];record.p32=tick/13;
 if(tick%3)record.transient=tick;else delete record.transient;
 if(tick%5)record.p4=undefined;else delete record.p4;
 root.items=Array.from({length:tick%8},(_,i)=>[tick,i]);
 root.material.hp[tick%1024]=tick%255;root.material.version++;
 send();
}
assert(odd,'Single changed slots exercise odd-length numeric payloads.');assert(sharedLayout<20,'Equivalent shapes share layout definitions.');
assert(encoders[1].status().scalarColumns<32,'Batched records do not retain a binding for every numeric field.');
const bad=(edit)=>{const e=W.encoder(),d=W.decoder(),f=e.encode({a:1,b:2}),p=structuredClone(f.packet,{transfer:f.transfer});edit(p);assert.throws(()=>d.apply(p));};
bad(p=>p.schemas=[]);bad(p=>p.schemas[0][0]=0);bad(p=>p.schemas[0][1].push(p.schemas[0][1][0]));
bad(p=>{new Float64Array(p.numbers)[2]=8;});bad(p=>{new Float64Array(p.numbers)[3]=1;});bad(p=>p.count=4);
const owned=W.encoder(),ownedDecoder=W.decoder(),source={a:1},first=owned.encode(source),copy=structuredClone(first.packet,{transfer:first.transfer});ownedDecoder.apply(copy);first.packet.schemas[0][1][0]=999999;source.a='text';const second=owned.encode(source);assert.equal(ownedDecoder.apply(structuredClone(second.packet,{transfer:second.transfer})).a,'text','A returned schema never aliases the encoder private program.');
encoders.forEach(e=>e.reset());decoders.forEach(d=>d.reset());send();assert.equal(decoders[1].status().version,4);
console.log('PASS numeric lanes: historical contracts, 1600 differential views, 32-bit masks, type/presence changes, material, churn, reset and invalid packets');
