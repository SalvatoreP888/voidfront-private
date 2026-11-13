'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const predecessor='900811ea7ab61a03f8c95dc90bccb68bbadf9437';
const original=new Function('module',execFileSync('git',['show',predecessor+':modular/js/54-frame-wire.js'],{encoding:'utf8'})+';return module.exports;')({exports:{}}),current=require('../modular/js/54-frame-wire.js');
const encoders=[original.encoder({omitUndefined:true}),current.encoder({omitUndefined:true,compactBuffers:true})],decoders=[original.decoder(),current.decoder()];
const material={top:new Int16Array([0,0]),hp:new Uint16Array([100,200]),mat:new Uint8Array([1,2]),version:0},owner={id:1,model:material},world={rows:[],owner};owner.self=owner;
const big=Array.from({length:4096},(_,id)=>{const row={id,owner};for(let i=0;i<24;i++)row['v'+i]=(id+i)/7;return row;});
const samples=[];
function send(phase,hold=false){
 const packets=encoders.map(e=>{const f=e.encode(world),p=structuredClone(f.packet,{transfer:f.transfer});assert.equal(f.packet.numbers.byteLength,0);return p;});
 const active=packets.map(p=>({...p,numbers:Buffer.from(p.numbers,0,p.count*8)}));
 assert.deepEqual(active[1],active[0],'Every active numeric byte and ordered graph operation matches the actual predecessor.');
 const views=packets.map((p,i)=>decoders[i].apply(p));assert.deepEqual(views[1],views[0]);assert.equal(views[1].owner.self,views[1].owner);assert.equal(material.hp.byteLength,4,'Transfer never detaches authoritative material.');
 samples.push({phase,capacityBytes:packets.map(p=>p.numbers.byteLength),activeBytes:packets[0].count*8});
 if(!hold)packets.forEach((p,i)=>encoders[i].recycle(p.numbers));
 assert(encoders.every(e=>e.status().buffers<=3));return packets;
}
for(let cycle=0;cycle<6;cycle++){
 world.rows=big;send('grow');
 for(let n=0;n<3;n++){for(const row of big)row.v0+=1/60;send('large-delta');}
 world.rows=[big[0],big[1],big[2]];world.rows[0].v1=-0;world.rows[1].v1=NaN;world.rows[2].v1=Infinity;material.hp[0]=cycle;material.version++;send('shrink');
 send('settle');send('small-delta');
 const tail=samples.at(-1);assert(tail.capacityBytes[0]>=1024*1024);assert(tail.capacityBytes[1]<=131072,'Small deltas release registration-sized buffers.');assert(tail.capacityBytes[1]<tail.capacityBytes[0]/8);
 encoders.forEach(e=>e.reset());decoders.forEach(d=>d.reset());
}
world.rows=big;const late=send('hold-before-world-reset',true);encoders.forEach(e=>e.reset());decoders.forEach(d=>d.reset());late.forEach((p,i)=>encoders[i].recycle(p.numbers));assert.equal(encoders[1].status().buffers,0,'A late oversized return from the previous world cannot repopulate the new pool.');world.rows=[big[0],big[1],big[2]];send('after-late-return');
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf083/buffer-ownership';fs.mkdirSync(out,{recursive:true});const report={complete:true,predecessor,frames:samples.length,cycles:6,activeWireBytesExact:true,decodedGraphsExact:true,authoritativeMemoryAttached:true,samples};fs.writeFileSync(path.join(out,'publication-buffers.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS '+samples.length+' frozen-payload comparisons across buffer growth, shrink, transfer, material and reset; '+JSON.stringify(samples.filter(s=>s.phase==='small-delta').map(s=>s.capacityBytes)));
