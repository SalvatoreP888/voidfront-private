/** Ordered, generation-checked handles. Stable compaction never changes the
 * relative order of surviving actors, projectiles or contact candidates. */
export interface Handle {id:number;generation:number}
export class OrderedStore<T extends object>{
 private readonly slots:(T|undefined)[]=[];
 private readonly generations:number[]=[];
 private readonly free:number[]=[];
 private readonly order:Handle[]=[];
 private serial=0;
 private readonly ids=new WeakMap<T,Handle>();
 add(value:T):Handle{
  const existing=this.ids.get(value);if(existing&&this.get(existing)===value)return existing;
  const id=this.free.pop()??this.slots.length,generation=++this.serial;
  const handle={id,generation};this.slots[id]=value;this.generations[id]=generation;this.order.push(handle);this.ids.set(value,handle);return handle;
 }
 get(handle:Handle):T|undefined{return this.generations[handle.id]===handle.generation?this.slots[handle.id]:undefined;}
 remove(handle:Handle){if(!this.get(handle))return false;this.slots[handle.id]=undefined;this.free.push(handle.id);return true;}
 compact(){let n=0;for(const handle of this.order)if(this.get(handle)!==undefined)this.order[n++]=handle;this.order.length=n;}
 forEach(fn:(value:T,handle:Handle)=>void){for(const handle of this.order){const value=this.get(handle);if(value!==undefined)fn(value,handle);}}
 clear(){this.slots.length=0;this.generations.length=0;this.free.length=0;this.order.length=0;}
}
