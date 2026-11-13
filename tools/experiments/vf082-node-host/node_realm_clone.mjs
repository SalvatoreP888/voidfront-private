// Native structuredClone owns/copies the input first. Rebuild containers in the
// target VM so its Object/Map/Set checks observe the same realm as a real worker.
import vm from 'node:vm';
const nativeClone=globalThis.structuredClone;
function rebuild(value){
 const seen=new Map();
 function copy(v){
  if(v===null||typeof v!=='object')return v;
  if(seen.has(v))return seen.get(v);
  const tag=Object.prototype.toString.call(v);
  if(tag==='[object SharedArrayBuffer]'||ArrayBuffer.isView(v)&&Object.prototype.toString.call(v.buffer)==='[object SharedArrayBuffer]')throw TypeError('The diagnostic host uses copied buffers, not shared memory.');
  // These constructors are explicitly shared with the target VM. Native clone
  // already copied their storage and preserved aliases between views/buffers.
  if(ArrayBuffer.isView(v)||tag==='[object ArrayBuffer]'){seen.set(v,v);return v;}
  let target;
  if(Array.isArray(v))target=new Array(v.length);
  else if(tag==='[object Map]')target=new Map();
  else if(tag==='[object Set]')target=new Set();
  else if(tag==='[object Date]')target=new Date(v.getTime());
  else if(tag==='[object RegExp]')target=new RegExp(v.source,v.flags);
  else if(tag==='[object Object]')target={};
  else throw TypeError('Unsupported diagnostic input object: '+tag);
  seen.set(v,target);
  if(tag==='[object Map]')for(const [k,x]of v)target.set(copy(k),copy(x));
  else if(tag==='[object Set]')for(const x of v)target.add(copy(x));
  else if(Array.isArray(v)||tag==='[object Object]')for(const [k,x]of Object.entries(v))Object.defineProperty(target,k,{value:copy(x),enumerable:true,configurable:true,writable:true});
  return target;
 }
 return copy(value);
}
export function createRealmClone(context){
 const restore=vm.runInContext('('+rebuild.toString()+')',context);
 return(value,options)=>restore(nativeClone(value,options));
}
