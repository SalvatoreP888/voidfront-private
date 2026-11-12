'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
vm.runInThisContext(fs.readFileSync(require.resolve('../modular/js/60-engine.js'),'utf8'));
const W=VFEngine.FramePacket,encoders=[W.encoder(),W.encoder({numericCache:true})],decoders=[W.decoder(),W.decoder()];
const child={x:0,y:0},root={a:1,b:child,items:[child],bytes:new Float64Array([0,-0,NaN,Infinity])};
const values=[0,-0,NaN,Infinity,-Infinity,1/3,Number.MIN_VALUE,Number.MAX_VALUE,null,undefined,false,'number',child];
for(let tick=0;tick<1600;tick++){
 root.a=values[tick%values.length];child.x=tick/7;child.y=-tick/13;
 if(tick%3===0)delete root.transient;else root.transient=values[(tick+3)%values.length];
 if(tick%7===0)root.items.reverse();if(tick%11===0)root.items.push({x:tick+.25});if(root.items.length>8)root.items.shift();
 if(tick%19===0){delete root.a;root.a=values[tick%values.length];}
 root.bytes[tick%4]=tick%2?-0:tick/11;
 const packets=encoders.map(e=>{const f=e.encode(root),p=structuredClone(f.packet,{transfer:f.transfer});return p;});
 assert.deepEqual(packets[1].created,packets[0].created);assert.deepEqual(packets[1].sets,packets[0].sets);assert.deepEqual(packets[1].deleted,packets[0].deleted);assert.deepEqual(packets[1].removed,packets[0].removed);assert.deepEqual(packets[1].dictionary,packets[0].dictionary);assert.deepEqual(packets[1].bindings,packets[0].bindings);
 assert.deepEqual(new Float64Array(packets[1].numbers,0,packets[1].count),new Float64Array(packets[0].numbers,0,packets[0].count));
 assert.deepEqual(decoders[1].apply(packets[1]),decoders[0].apply(packets[0]));
 encoders.forEach((e,i)=>e.recycle(packets[i].numbers));
}
assert(encoders[1].status().scalarColumns<64,'Scalar churn reuses bindings with typed caches.');
encoders.forEach(e=>e.reset());assert.equal(encoders[1].status().nodes,0);assert.equal(encoders[1].status().numericBytes,0);
console.log('PASS 1600 exact numeric-cache packets, mixed-type transitions, signed zero, NaN, sparse material, property churn and disposal');
