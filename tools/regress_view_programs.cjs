'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
vm.runInThisContext(fs.readFileSync(require.resolve('../modular/js/60-engine.js'),'utf8'));
const W=VFEngine.FramePacket;
let compared=0,shaped=0,writes=0;
function equivalent(a,b){
 assert.deepEqual(b,a,'Every published value and alias must agree.');
 const work=[[a,b]],seen=new WeakSet();
 while(work.length){const [x,y]=work.pop();if(!x||typeof x!=='object'||seen.has(x))continue;seen.add(x);
  assert.equal(Object.getPrototypeOf(y),Object.getPrototypeOf(x));
  assert.deepEqual(Reflect.ownKeys(y),Reflect.ownKeys(x),'Preallocation preserves observable property order.');
  if(ArrayBuffer.isView(x))continue;
  if(x instanceof Map||x instanceof Set){const left=[...x],right=[...y];for(let i=0;i<left.length;i++)work.push([left[i],right[i]]);continue;}
  for(const key of Reflect.ownKeys(x)){const p=Object.getOwnPropertyDescriptor(x,key),q=Object.getOwnPropertyDescriptor(y,key);for(const attr of ['writable','configurable','enumerable','get','set'])assert.equal(q[attr],p[attr]);work.push([x[key],y[key]]);}
 }
 compared++;
}
const encoder=W.encoder({retained:true,numericCache:true,scalarLanes:true}),generic=W.decoder(),compiled=W.decoder({programs:true});
const actor=id=>{const row={id,kind:'ship',label:'unit'+id};for(let i=0;i<35;i++)row['meta'+i]='m'+i;for(let i=0;i<67;i++)row['value'+i]=id/17+i/13;return row;};
const root={actors:Array.from({length:32},(_,id)=>actor(id)),material:{version:0,top:new Int8Array([0]),hp:new Float64Array([100]),mat:new Uint8Array([1])}};
root.self=root;root.alias=root.actors[0];root.map=new Map([[root.actors[0],root]]);root.set=new Set([root,root.alias]);
function publish(){const {packet}=encoder.encode(root),a=generic.apply(structuredClone(packet)),b=compiled.apply(structuredClone(packet));equivalent(a,b);encoder.recycle(packet.numbers);return b;}
publish();
for(let tick=1;tick<=320;tick++){
 for(let i=0;i<root.actors.length;i++){const row=root.actors[i];row.value0=tick/60+i/17;row.value31=tick%3?-0:NaN;row.value32=tick%7?Infinity:-Infinity;row.value66=-tick/13;
  if(tick%9===0)delete row.value12;else row.value12=tick/17;
  row.value30=tick%5===0?{nested:tick}:tick%5===1?undefined:tick/7;
 }
 if(tick%13===0){root.actors[5]=actor(tick);root.alias=root.actors[5];root.map=new Map([[root.alias,root]]);root.set=new Set([root,root.alias]);}
 if(tick%7===0){root.material.hp[0]-=.25;root.material.version++;}
 publish();
 if(tick%64===0){const status=compiled.status().programs;shaped+=status.shaped;writes+=status.writes;encoder.reset();generic.reset();compiled.reset();assert.equal(compiled.status().programs.factories,0);assert.equal(compiled.status().programs.writers,0);publish();}
}
shaped+=compiled.status().programs.shaped;writes+=compiled.status().programs.writes;assert(shaped>100&&writes>10000);
// Older packet formats and small or special records keep their ordinary path.
for(const scalarLanes of [false,true]){
 const e=W.encoder({scalarLanes}),a=W.decoder(),b=W.decoder({programs:true}),record={numeric:{},odd:{},small:{x:-0}};
 for(let i=0;i<40;i++){record.numeric[String(i)]=i/7;record.odd['field'+i]=i/11;}record.odd.version=0;record.odd.top=[1];record.odd.dirty=false;
 for(let i=0;i<4;i++){record.odd.version++;const f=e.encode(record);equivalent(a.apply(structuredClone(f.packet)),b.apply(structuredClone(f.packet)));e.recycle(f.packet.numbers);}
}
// A real CSP-style Function rejection must be recoverable, with honest status.
const cspEncoder=W.encoder({scalarLanes:true}),cspGeneric=W.decoder(),cspDecoder=W.decoder({programs:true}),NativeFunction=globalThis.Function;
for(let i=0;i<3;i++){
 const f=cspEncoder.encode({row:actor(i)}),expected=cspGeneric.apply(structuredClone(f.packet));let result;
 try{globalThis.Function=function(){throw new EvalError('Refused by CSP');};result=cspDecoder.apply(structuredClone(f.packet));}finally{globalThis.Function=NativeFunction;}
 equivalent(expected,result);assert.equal(cspDecoder.status().programs.backend,'generic-csp-fallback');assert.equal(cspDecoder.status().programs.writers,0);cspEncoder.recycle(f.packet.numbers);
}
// Generated functions must retain strict assignment/deletion errors if a
// consumer freezes a published object; silent failure would hide a stale view.
for(const action of ['write','delete']){
 const e=W.encoder({scalarLanes:true}),source=actor(7),first=e.encode(source),decoders=[W.decoder(),W.decoder({programs:true})];
 for(const d of decoders)Object.freeze(d.apply(structuredClone(first.packet)));
 if(action==='write')source.value0++;else delete source.value31;
 const next=e.encode(source),errors=[];
 for(const d of decoders)try{d.apply(structuredClone(next.packet));errors.push(null);}catch(error){errors.push({name:error.name,message:error.message});}
 assert.equal(errors[0]?.name,'TypeError');assert.deepEqual(errors[1],errors[0]);
}
// Unbounded shape churn must not create an unbounded executable-code cache.
const churn=W.encoder({scalarLanes:true}),left=W.decoder(),right=W.decoder({programs:true}),churnRoot={rows:[]};
for(let i=0;i<330;i++){const row={};for(let j=0;j<26;j++)row['shape'+i+'_'+j]=j/13;churnRoot.rows.push(row);}
const churnFrame=churn.encode(churnRoot);equivalent(left.apply(structuredClone(churnFrame.packet)),right.apply(structuredClone(churnFrame.packet)));
assert(right.status().programs.factories<=128);assert(right.status().programs.writers<=256);right.reset();assert.equal(right.status().programs.factories,0);assert.equal(right.status().programs.writers,0);
// Malformed numeric blocks retain the same validation failures as the generic
// decoder, including the signed 32nd mask bit and truncated payload boundaries.
for(const mutate of [p=>{p.count--;},p=>{p.numbers=new Float64Array([-1,-1,0x80000000,0]).buffer;p.count=4;},p=>{p.numbers=new Float64Array([-1,-1,1,1,2]).buffer;p.count=5;}]){
 const e=W.encoder({scalarLanes:true}),f=e.encode(actor(1)).packet;mutate(f);const messages=[];
 for(const programs of [false,true])try{W.decoder({programs}).apply(structuredClone(f));messages.push(null);}catch(error){messages.push(error.message);}
 assert(messages[0]);assert.equal(messages[1],messages[0]);
}
console.log(JSON.stringify({passed:true,compared,shaped,writes,cases:['mixed values, descriptors, key order and aliases','32-bit masks and deletions','material dirty semantics','world reset and reuse','old formats and special records','CSP fallback','bounded code caches','malformed payload parity']}));
