'use strict';
// Exact wire differential against the previous production bundle, including
// schema transitions and authoritatively observable getter read order.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const baseline='b4220b092f98324a2b71aee7599a9164a7b9c586',load=source=>new Function(source+';return VFEngine.FramePacket;')();
const before=load(execFileSync('git',['show',baseline+':modular/js/60-engine.js'],{encoding:'utf8',maxBuffer:16*1024*1024})),after=load(fs.readFileSync('modular/js/60-engine.js','utf8'));
const settings={retained:true,numericCache:true,scalarLanes:true,omitUndefined:true},encoders=[before.encoder(settings),after.encoder(settings)],decoders=[before.decoder(),after.decoder()];
const getterReads=[],rounds=Array.from({length:512},(_,i)=>({kind:'shell',damage:10,vx:i/3,vy:-i,x:i,y:-i,age:0,color:'#abc',_gen:1})),generic=Array.from({length:64},(_,i)=>({n:i,a:[i,0,-0],child:{value:i},p0:i,p1:i+1})),array=Object.assign([1,2,3],{kind:'shell',damage:3,vx:7,vy:0,x:4,y:5}),root={rounds,generic,array,map:new Map(),set:new Set(),material:{top:new Int16Array(256),hp:new Uint8Array(256),mat:new Uint8Array(256),version:0}};
let gx=1;Object.defineProperty(rounds[0],'x',{enumerable:true,configurable:true,get(){getterReads.push('x');return gx;}});root.self=root;root.map.set(root,rounds[0]);root.set.add(root);
const originalFilter=Array.prototype.filter;let counted=0;
function measure(encoder){getterReads.length=0;counted=0;Array.prototype.filter=function(...args){counted++;return Reflect.apply(originalFilter,this,args);};let result;try{result=encoder.encode(root);}finally{Array.prototype.filter=originalFilter;}return{result,filterCalls:counted,reads:[...getterReads]};}
let frames=0,oldFilters=0,newFilters=0;const values=[0,-0,NaN,Infinity,-Infinity,Number.MIN_VALUE,1/3,null,undefined,'object',{},()=>0];
function send(count=false){const rows=encoders.map(measure),packets=rows.map(({result})=>structuredClone(result.packet,{transfer:result.transfer}));assert.deepEqual(packets[1],packets[0],'Every packet byte, dictionary, binding, schema and removal matches.');assert.deepEqual(rows[1].reads,rows[0].reads,'Read order of authoritative getters is unchanged.');const views=packets.map((packet,i)=>decoders[i].apply(packet));assert.deepEqual(views[1],views[0]);for(let i=0;i<2;i++)encoders[i].recycle(packets[i].numbers);if(count){oldFilters+=rows[0].filterCalls;newFilters+=rows[1].filterCalls;}frames++;}
send();for(let i=0;i<80;i++){gx=i/11;for(const p of rounds)p.age+=1/60;send(true);}assert(newFilters<oldFilters,'A fixed workload must remove actual filter allocations.');
for(let frame=0;frame<1200;frame++){
 gx=frame/13;const p=rounds[frame%rounds.length],g=generic[frame%generic.length],value=values[frame%values.length];p.vy=frame%3?-frame/17:-0;p.age+=1/60;
 // Crossing the round predicate must revoke fixed-layout reuse, then recover.
 if(frame%9===0){p.kind=12;p.extra={frame};}else if(frame%9===1){p.kind='shell';delete p.extra;}
 if(frame%17===0)delete p.color;else p.color=frame%3?'#abc':undefined;
 if(frame%7===0)p.warp=value;
 g.p0=value;if(frame%5===0)delete g.p1;else g.p1=frame;g.a.length=frame%4;g.a[0]=frame;g.child=frame%11?g.child:{value:frame};
 if(frame%31===0){root.array.kind=0;root.array.push({owner:root});}else if(frame%31===1){root.array.kind='shell';root.array.length=3;}
 if(frame%13===0){root.material.hp[frame%256]=frame%255;root.material.version++;}
 if(frame%23===0)root.map.set('item'+frame,{root,frame});else if(frame%23===1)root.map.delete('item'+(frame-1));
 if(frame%67===0)rounds.push({kind:'rail',damage:3,vx:1,vy:0,x:frame,y:0,_gen:frame});else if(frame%67===1)rounds.pop();
 send();if(frame===600){for(const e of encoders)e.reset();for(const d of decoders)d.reset();send();}
}
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf080/wire-differential';fs.mkdirSync(out,{recursive:true});const report={complete:true,baseline,frames,byteExact:true,getterReadOrderExact:true,filterCalls:{baseline:oldFilters,candidate:newFilters,windowFrames:80}};fs.writeFileSync(path.join(out,'publication-scratch.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
