/* Reusable, identity-preserving presentation deltas. Never transfers or mutates
 * the simulation's own arrays. Snapshot capacity grows with the physical world. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFFrameWire=api;})(globalThis,function(){'use strict';
 const typed={Uint8Array,Uint8ClampedArray,Int8Array,Uint16Array,Int16Array,Uint32Array,Int32Array,Float32Array,Float64Array};
 // Component health is mutable and follows the owning component revision.
 const stableKeys=new Set(['model','d','weapon','blueprint','initial','axes']);
 const ignored=new Set(['sprite','__packed','canvas','pic','pristineSprite','view','spare']);
 function encoder({omitUndefined=false,lazyRecords=true,compactBuffers=false}={}){
  let identities=new WeakMap(),nodes=new Map(),next=1,frame=0,keySerial=0,lastBytes=32768;const keys=new Map(),pool=[];
  function recycle(buffer){if(buffer instanceof ArrayBuffer&&buffer.byteLength&&pool.length<3&&(!compactBuffers||buffer.byteLength<=Math.max(131072,lastBytes*2)))pool.push(buffer);}
  function reset(){identities=new WeakMap();nodes=new Map();next=1;frame=0;keys.clear();keySerial=0;lastBytes=32768;pool.length=0;}
  function encode(value){
   frame++;const created=[],sets=[],deleted=[],removed=[],dictionary=[],buffers=[];let buffer=pool.pop()||new ArrayBuffer(compactBuffers?lastBytes:32768);
   // A registration frame can be much larger than steady numeric deltas.
   // Bound recycled transport capacity without touching authoritative arrays.
   if(compactBuffers&&buffer.byteLength>Math.max(131072,lastBytes*2))buffer=new ArrayBuffer(lastBytes);
   let numbers=new Float64Array(buffer),count=0;
   const key=k=>{if(/^(0|[1-9]\d*)$/.test(k))return-Number(k)-1;let id=keys.get(k);if(id===undefined){id=++keySerial;keys.set(k,id);dictionary.push([id,k]);}return id;};
   function number(id,k,v){if(count+3>numbers.length){const larger=new Float64Array(numbers.length*2);larger.set(numbers);buffer=larger.buffer;numbers=larger;}numbers[count++]=id;numbers[count++]=key(k);numbers[count++]=v;}
   function touch(row){const stack=[row];while(stack.length){const r=stack.pop();if(r.seen===frame)continue;r.seen=frame;if(r.children)for(const id of r.children){const child=nodes.get(id);if(child&&child.seen!==frame)stack.push(child);}}}
   function scalar(v,permanent,parent){if(v===undefined)return['u'];if(v===null||typeof v!=='object')return v;const id=visit(v,permanent);if(parent)(parent.children??=new Set()).add(id);return['r',id];}
   function visit(object,permanent=false){
    let row=identities.get(object);if(row&&!row.live)row=null;
    if(!row){const id=next++,kind=ArrayBuffer.isView(object)?object.constructor.name:Array.isArray(object)?'array':object instanceof Map?'map':object instanceof Set?'set':'object';row={id,kind,live:true,seen:0,last:lazyRecords?null:new Map(),children:lazyRecords?null:new Set(),permanent,revision:undefined};identities.set(object,row);nodes.set(id,row);
     if(Object.hasOwn(typed,kind)){const copy=object.slice();row.bytes=object.slice();created.push([id,kind,object.length,copy.buffer]);buffers.push(copy.buffer);row.seen=frame;row.permanent=permanent;return id;}
     created.push([id,kind]);
    }
    if(row.seen===frame)return row.id;
    // A wreck owns a mutable model/vox volume. Its property name must not
    // turn live material into an immutable asset after the first snapshot.
    const volume=object.top&&object.hp&&object.mat&&Number.isFinite(object.version);
    if(volume){if(row.revision===object.version){touch(row);return row.id;}row.revision=object.version;row.permanent=false;permanent=false;}
    if(row.permanent&&row.seen){touch(row);return row.id;}row.permanent||=permanent;
    if(Object.hasOwn(typed,row.kind)){row.seen=frame;
     for(let i=0;i<object.length;i++)if(!Object.is(object[i],row.bytes[i])){number(row.id,String(i),object[i]);row.bytes[i]=object[i];}return row.id;
    }
    if(row.kind==='map'||row.kind==='set'){row.seen=frame;row.children?.clear();
     const entries=row.kind==='map'?[...object].map(([k,v])=>[scalar(k,permanent,row),scalar(v,permanent,row)]):[...object].map(v=>scalar(v,permanent,row)),signature=JSON.stringify(entries);
     if(signature!==row.entries){sets.push([row.id,0,entries]);row.entries=signature;}return row.id;
    }
    if(object.version==='fleet-ai-v2'){if(row.planFrame===object.frame){touch(row);return row.id;}row.planFrame=object.frame;}
    // Hull volumes are immutable between their committed material revisions.
    row.seen=frame;
    const properties=Object.keys(object);if(Array.isArray(object))properties.push('length');let shapeChanged=!row.properties||row.properties.length!==properties.length,childrenChanged=false,last=row.last;
    // Compare actual values/references. Building string signatures and fresh
    // sets for every unchanged field dominated complete fleet publications.
    for(let i=0;i<properties.length;i++){const k=properties[i];if(row.properties?.[i]!==k)shapeChanged=true;if(ignored.has(k))continue;const v=object[k],previous=last?.get(k);
     if(omitUndefined&&v===undefined||typeof v==='function'||typeof v==='symbol'||v&&typeof v.getContext==='function'){if(last?.has(k)){deleted.push([row.id,key(k)]);last.delete(k);if(previous&&typeof previous==='object')childrenChanged=true;}continue;}
     if(typeof v==='number'){if(!Object.is(previous,v)){number(row.id,k,v);(last??=new Map()).set(k,v);if(previous&&typeof previous==='object')childrenChanged=true;}}
     else if(v&&typeof v==='object'){const health=k==='health'&&Array.isArray(object.mounts)&&!!object.initial&&Number.isInteger(object.revision),healthRow=health&&identities.get(v);if(healthRow?.live&&healthRow.healthRevision!==object.revision){healthRow.permanent=false;healthRow.seen=0;}const id=visit(v,permanent||stableKeys.has(k)||health);if(health)identities.get(v).healthRevision=object.revision;if(previous!==v){sets.push([row.id,key(k),['r',id]]);(last??=new Map()).set(k,v);childrenChanged=true;}}
     else if(!Object.is(previous,v)||v===undefined&&!last?.has(k)){sets.push([row.id,key(k),v===undefined?['u']:v]);(last??=new Map()).set(k,v);if(previous&&typeof previous==='object')childrenChanged=true;}
    }
    if(shapeChanged&&last)for(const [k,previous]of last)if(!Object.hasOwn(object,k)){deleted.push([row.id,key(k)]);last.delete(k);if(previous&&typeof previous==='object')childrenChanged=true;}
    row.last=last;row.properties=properties;if(childrenChanged){row.children?.clear();if(last)for(const v of last.values())if(v&&typeof v==='object'){const child=identities.get(v);if(child?.live)(row.children??=new Set()).add(child.id);}}
    return row.id;
   }
   const rootId=visit(value);
   for(const [id,row]of nodes)if(row.seen!==frame){removed.push(id);row.live=false;nodes.delete(id);}
   if(compactBuffers)lastBytes=Math.max(32768,2**Math.ceil(Math.log2(Math.max(1,count*8))));
   const packet={frame,root:rootId,created,sets,deleted,removed,dictionary,numbers:buffer,count};return{packet,transfer:[buffer,...buffers]};
  }
  return{encode,recycle,reset,status:()=>({nodes:nodes.size,keys:keys.size,buffers:pool.length,storage:lazyRecords?'lazy':'eager',bufferPolicy:compactBuffers?'bounded':'legacy'})};
 }
 function decoder(){
  let nodes=new Map(),keys=new Map();
  function reset(){nodes=new Map();keys=new Map();}
  const key=k=>k<0?String(-k-1):keys.get(k);
  function value(v){if(Array.isArray(v)&&v[0]==='r'){if(!nodes.has(v[1]))throw Error('Unknown frame reference.');return nodes.get(v[1]);}return Array.isArray(v)&&v[0]==='u'?undefined:v;}
  function apply(packet){
   for(const [id,name]of packet.dictionary)keys.set(id,name);
   for(const [id,kind,length,buffer]of packet.created){if(nodes.has(id))throw Error('Duplicate frame identity.');nodes.set(id,Object.hasOwn(typed,kind)?new typed[kind](buffer,0,length):kind==='array'?[]:kind==='map'?new Map():kind==='set'?new Set():{});}
   for(const [id,k,v]of packet.sets){const object=nodes.get(id);if(k===0){object.clear();for(const entry of v)if(object instanceof Map)object.set(value(entry[0]),value(entry[1]));else object.add(value(entry));}else object[key(k)]=value(v);}
   const numbers=new Float64Array(packet.numbers);if(packet.count%3||packet.count>numbers.length)throw Error('Invalid frame numeric payload.');
   for(let i=0;i<packet.count;i+=3){const object=nodes.get(numbers[i]),k=key(numbers[i+1]);object[k]=numbers[i+2];if(k==='version'&&object.top)object.dirty=true;}
   for(const [id,k]of packet.deleted)delete nodes.get(id)[key(k)];for(const id of packet.removed)nodes.delete(id);
   return nodes.get(packet.root);
  }
  return{apply,reset,status:()=>({nodes:nodes.size,keys:keys.size})};
 }
 return{encoder,decoder};
});
