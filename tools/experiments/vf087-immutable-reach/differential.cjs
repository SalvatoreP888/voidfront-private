'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const baseline='5b8cfc3fffa0a6a6986096ba429df0273468df4d',load=source=>new Function(source+';return VFEngine.FramePacket;')();
const before=load(execFileSync('git',['show',baseline+':modular/js/60-engine.js'],{encoding:'utf8',maxBuffer:16*1024*1024})),after=load(execFileSync('git',['show','cd119772d63f79fec74c4467a9e0e6dbdc11fed8:modular/js/60-engine.js'],{encoding:'utf8',maxBuffer:16*1024*1024}));
const reads=[],originalGet=Map.prototype.get,cases=[];let frames=0;
function measure(encoder,root){reads.length=0;let mapGets=0;Map.prototype.get=function(...args){mapGets++;return Reflect.apply(originalGet,this,args);};let result;try{result=encoder.encode(root);}finally{Map.prototype.get=originalGet;}return{result,mapGets,reads:[...reads]};}
for(const options of [{},{retained:true},{retained:true,numericCache:true},{retained:true,numericCache:true,scalarLanes:true,omitUndefined:true}]){
 const encoders=[before.encoder(options),after.encoder({...options,immutableReach:true})],decoders=[before.decoder(),after.decoder()];let value=0;
 const shared={parts:Array.from({length:24},(_,id)=>({id,label:'part'+id})),health:[1,1]},a={id:1,x:0,_gen:1,initial:shared},b={id:2,x:1,_gen:1,initial:shared};a.target=b;b.target=a;
 const root={initial:shared,bodies:[a,b],fanout:Array.from({length:256},()=>shared),material:{top:new Int16Array(256),hp:new Uint8Array(256).fill(100),mat:new Uint8Array(256).fill(1),version:0},mounts:[a,null],map:new Map([[a,b],[b,a]]),set:new Set([a,b])};root.self=root;
 Object.defineProperty(a,'readOrder',{enumerable:true,configurable:true,get(){reads.push('a');return value;}});Object.defineProperty(b,'readOrder',{enumerable:true,configurable:true,get(){reads.push('b');return -value;}});
 for(const encoder of encoders)encoder.mounts(root.mounts,[0,1]);
 let oldGets=0,newGets=0;
 function send(){
  const rows=encoders.map(e=>measure(e,root)),packets=rows.map(row=>structuredClone(row.result.packet,{transfer:row.result.transfer}));
  assert.deepEqual(packets[1],packets[0],'Every active/capacity byte, dictionary, binding, schema, identity and removal must match.');assert.deepEqual(rows[1].reads,rows[0].reads,'Graph ownership cannot reorder authoritative getter reads.');
  const views=packets.map((p,i)=>decoders[i].apply(p));assert.deepEqual(views[1],views[0]);assert.equal(views[1].bodies[0].target,views[1].bodies[1]);
  for(let i=0;i<2;i++)encoders[i].recycle(packets[i].numbers);oldGets+=rows[0].mapGets;newGets+=rows[1].mapGets;frames++;
 }
 const values=[0,-0,NaN,Infinity,-Infinity,null,undefined,'text',{},()=>0];send();let revision=0;
 for(let tick=0;tick<600;tick++){
  value=tick/13;a.x=tick/7;b.x=-tick/17;root.temporary={tick,owner:root};
  a.optional=values[tick%values.length];if(tick%3)delete b.optional;else b.optional={target:a};
  if(tick%7===0){a._gen++;root.mounts[1]=tick%14?a:{x:tick};}
  if(tick%11===0){root.material.hp[tick%256]=tick%100;root.material.version++;}
  if(tick%41===0){shared.parts[0].owner=a;shared.parts[1].link={parent:shared};revision++;for(const e of encoders)e.stamp(shared,revision);}else if(tick%41===1){delete shared.parts[0].owner;delete shared.parts[1].link;revision++;for(const e of encoders)e.stamp(shared,revision);}
  if(tick%17===0){const asset={child:{value:tick}};asset.child.parent=asset;root.asset=asset;for(const e of encoders)e.stamp(asset,tick);}
  else if(tick%17===1)delete root.asset;
  if(tick%23===0)root.map.set(tick,{parent:root});else if(tick%23===1)root.map.delete(tick-1);
  if(tick===300){for(const e of encoders)e.reset();for(const d of decoders)d.reset();for(const e of encoders)e.mounts(root.mounts,[0,1]);}
  send();
 }
 root.fanout=[];delete root.asset;delete root.temporary;delete a.optional;delete b.optional;root.mounts=[];root.map.clear();root.set.clear();send();
 if(options.retained){assert(newGets<oldGets,'Immutable reachability must remove actual ID lookups.');assert(encoders[1].status().immutableReach.hits>0);}cases.push({options,frames:602,mapGets:{baseline:oldGets,candidate:newGets},retainedNodes:encoders.map(e=>e.status().nodes),cache:encoders[1].status().immutableReach});
}
const report={complete:true,baseline,candidate:'cd119772d63f79fec74c4467a9e0e6dbdc11fed8',frames,byteExact:true,getterReadOrderExact:true,cases,scope:'Synthetic operation counts and exact packets; no timing or hardware qualification'};
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf087/immutable-differential';fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'immutable-reach.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
