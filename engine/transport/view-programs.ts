import type {FramePacket} from './frame-packet';

type Source=Record<string,unknown>;
type Writer=(object:Source,numbers:Float64Array,cursor:number,limit:number,dirty:number,missing:number)=>number;

/** Optional presentation-only programs. These own neither simulation values nor
 * packet storage. CSP rejection leaves the ordinary decoder available. Caches
 * are bounded and belong to one decoder/world generation. */
export class ViewPrograms {
 private readonly factories=new Map<string,()=>Source>();
 private readonly writers=new Map<number,Writer>();
 private blocked=false;
 private shaped=0;
 private writes=0;
 reset(){this.factories.clear();this.writers.clear();this.blocked=false;this.shaped=0;this.writes=0;}
 layout(id:number,names:readonly string[]){
  if(this.blocked||this.writers.size>=256)return;
  const body=names.map((name,slot)=>{
   const bit=1<<slot,key=JSON.stringify(name);
   return `if(dirty&${bit}){if(cursor>=limit)throw Error('Truncated numeric record block.');object[${key}]=numbers[cursor++];${name==='version'?'if(object.top)object.dirty=true;':''}}else if(missing&${bit})delete object[${key}];`;
  }).join('');
  try{this.writers.set(id,new Function('object','numbers','cursor','limit','dirty','missing','"use strict";'+body+'return cursor;') as Writer);}
  catch{this.blocked=true;this.factories.clear();this.writers.clear();}
 }
 write(id:number,object:Source,numbers:Float64Array,cursor:number,limit:number,dirty:number,missing:number){
  const write=this.writers.get(id);if(!write)return;
  this.writes++;return write(object,numbers,cursor,limit,dirty,missing);
 }
 /** Match first property insertion order: graph sets precede numeric writes.
  * Only large ordinary objects without deletion/derived dirty writes qualify.
  * An unsupported/malformed prepass simply uses ordinary object allocation;
  * validation and application remain the decoder's responsibility. */
 shapes(packet:FramePacket,key:(code:number)=>string,schemas:ReadonlyMap<number,string[]>):Map<number,()=>Source>|undefined {
  if(this.blocked||packet.version!==4||!packet.created.length)return;
  try{
   const rows=new Map<number,Set<string>>(),skip=new Set<number>();
   for(const [id,kind]of packet.created)if(kind==='object')rows.set(id as number,new Set());
   if(!rows.size)return;
   const add=(id:number,name:string)=>{rows.get(id)?.add(name);};
   for(const [id,code]of packet.sets as [number,number,unknown][])if(code)add(id,key(code));
   for(const [id]of packet.deleted)skip.add(id as number);
   const columns=new Map<number,[number,string]>();
   for(const [column,id,code]of packet.bindings)if(rows.has(id))columns.set(column,[id,key(code)]);
   const numbers=new Float64Array(packet.numbers);
   if(!Number.isSafeInteger(packet.count)||packet.count<0||packet.count>numbers.length)return;
   for(let i=0;i<packet.count;){
    const token=numbers[i] as number,changed=numbers[i+1] as number;
    if(i+1>=packet.count)return;
    if(token>=0){const column=columns.get(token);if(column)add(...column);i+=2;continue;}
    if(changed>=0){if(!Number.isSafeInteger(changed)||i+2+changed*2>packet.count)return;i+=2+changed*2;continue;}
    const names=schemas.get(-changed),dirty=numbers[i+2] as number,missing=numbers[i+3] as number;
    if(!names||i+4>packet.count)return;
    const fields=rows.get(-token);
    if(fields){if(missing)skip.add(-token);for(let slot=0;slot<names.length;slot++)if(dirty&(1<<slot))fields.add(names[slot] as string);}
    // Existing records need only a block length, not another property walk.
    // All arithmetic here is on a presentation mask; no combat value changes.
    let bits=dirty>>>0;bits-=bits>>>1&0x55555555;bits=(bits&0x33333333)+(bits>>>2&0x33333333);
    const count=Math.imul((bits+(bits>>>4))&0x0f0f0f0f,0x01010101)>>>24;
    i+=4+count;if(i>packet.count)return;
   }
   const planned=new Map<number,()=>Source>();
   for(const [id,fields]of rows){
    if(skip.has(id)||fields.size<24||fields.size>128||[...fields].some(name=>!name||name==='__proto__'||name==='version'||name==='top'||name==='dirty'||/^(0|[1-9]\d*)$/.test(name)))continue;
    const names=[...fields],signature=JSON.stringify(names);let create=this.factories.get(signature);
    if(!create&&this.factories.size<128){
     try{create=new Function('"use strict";return {'+names.map(name=>JSON.stringify(name)+':0').join(',')+'};') as ()=>Source;this.factories.set(signature,create);}
     catch{this.blocked=true;this.factories.clear();this.writers.clear();return;}
    }
    if(create)planned.set(id,create);
   }
   return planned;
  }catch{return;}
 }
 create(factory:()=>Source){this.shaped++;return factory();}
 status(){return{backend:this.blocked?'generic-csp-fallback':'schema-v1',factories:this.factories.size,writers:this.writers.size,shaped:this.shaped,writes:this.writes};}
}
