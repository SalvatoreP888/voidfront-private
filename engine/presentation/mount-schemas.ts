/** Immutable blueprint structure determines which component mount slots may
 * change. Include inactive weapon slots; they can acquire state after firing,
 * repair or refitting. No authoritative arrays or designs are modified. */
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object';
interface MountWire {mounts?(source:unknown[],slots:readonly number[]|null):void}
interface Schema {parts:unknown[];count:number;slots:readonly number[]}
export class MountSchemas {
 private models=new WeakMap<object,Schema>();
 private registered=new WeakMap<object,readonly number[]>();
 private readonly weapons:Set<string>;
 constructor(weapons:Record<string,unknown>){this.weapons=new Set(Object.keys(weapons));}
 prepare(state:Record<string,unknown>,wire:MountWire):void {
  if(!wire.mounts)return;
  for(const list of [state.ships,state.wrecks]){
   if(!Array.isArray(list))continue;
   for(const body of list){
    if(!record(body)||!record(body.componentState)||!Array.isArray(body.componentState.mounts))continue;
    const mounts=body.componentState.mounts,model=body.model,blueprint=record(model)?model.blueprint:null;
    if(!record(model)||!record(blueprint)||!Array.isArray(blueprint.parts)){this.forget(mounts,wire);continue;}
    const parts=blueprint.parts;
    // Mismatched/incomplete state has no sparse-layout promise. The codec
    // keeps its general array path rather than hiding an unexpected slot.
    if(mounts.length!==parts.length){this.forget(mounts,wire);continue;}
    let schema=this.models.get(model);
    if(!schema||schema.parts!==parts||schema.count!==parts.length){
     const slots:number[]=[];
     for(let index=0;index<parts.length;index++){const part=parts[index];if(record(part)&&typeof part.kind==='string'&&this.weapons.has(part.kind))slots.push(index);}
     schema={parts,count:parts.length,slots};this.models.set(model,schema);
    }
    if(this.registered.get(mounts)!==schema.slots){wire.mounts(mounts,schema.slots);this.registered.set(mounts,schema.slots);}
   }
  }
 }
 private forget(mounts:unknown[],wire:MountWire){if(this.registered.delete(mounts))wire.mounts?.(mounts,null);}
 reset():void {this.models=new WeakMap();this.registered=new WeakMap();}
}
