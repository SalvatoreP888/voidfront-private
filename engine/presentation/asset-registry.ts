import {encoder,type FramePacket} from '../transport/frame-packet';

type Source=Record<string,unknown>;
interface HotGraph {lookup(value:object):number|undefined;externalReferences():ReadonlyMap<number,number>}
const record=(v:unknown):v is Source=>!!v&&typeof v==='object';
const ignored=new Set(['sprite','__packed','canvas','pic','pristineSprite','view','spare','contactProxy']);

/** Owns a cold definition namespace. Only roots already immutable in the old
 * presentation contract are admitted. A source already owned by the hot graph
 * stays there, including every alias of its descendants. No source is changed. */
export class AssetRegistry {
 private readonly wire=encoder({omitUndefined:true,retained:true,numericCache:true,scalarLanes:true});
 private readonly root:{assets:object[]}={assets:[]};
 private rejected=new WeakSet<object>();
 private readonly seen=new Set<object>();
 private readonly probeSeen=new Set<object>();
 private readonly probe:object[]=[];
 private readonly next:object[]=[];
 private initialized=false;
 private publications=0;
 private skipped=0;
 private fallbacks=0;
 lookup(value:object){return this.wire.lookup(value);}
 recycle(buffer:ArrayBuffer){this.wire.recycle(buffer);}
 private admissible(value:object,hot:HotGraph):boolean {
  if(this.wire.lookup(value)!==undefined)return true;
  if(this.rejected.has(value))return false;
  this.probe.length=0;this.probeSeen.clear();this.probe.push(value);
  const reject=()=>{this.rejected.add(value);this.fallbacks++;this.probe.length=0;this.probeSeen.clear();return false;};
  for(let i=0;i<this.probe.length;i++){
   const item=this.probe[i] as object;if(this.probeSeen.has(item))continue;this.probeSeen.add(item);
   if(this.wire.lookup(item)!==undefined)continue;
   if(hot.lookup(item)!==undefined)return reject();
   if(ArrayBuffer.isView(item))continue;
   const proto=Object.getPrototypeOf(item);if(!Array.isArray(item)&&proto!==Object.prototype&&proto!==null)return reject();
   const properties=Object.getOwnPropertyDescriptors(item);
   if(typeof properties.alive?.value==='boolean'&&Number.isSafeInteger(properties.id?.value)&&properties.model?.value&&properties.d?.value)return reject();
   for(const key of Object.keys(properties)){if(ignored.has(key))continue;const property=properties[key];if(!property||!('value'in property))return reject();const child=property.value;if(record(child))this.probe.push(child);}
  }
  this.probe.length=0;this.probeSeen.clear();return true;
 }
 /** Rebuild the active root list from installed definitions and the preceding
  * committed hot references. The latter retain shared children and one-frame
  * interpolation ownership after their original definition stops being used. */
 prepare(state:Source,presentation:Source,hot:HotGraph):{packet:FramePacket;transfer:ArrayBuffer[]}|undefined {
  this.next.length=0;this.seen.clear();
  const add=(value:unknown)=>{if(!record(value)||this.seen.has(value))return;this.seen.add(value);if(!this.admissible(value,hot))return;if(this.wire.lookup(value)===undefined)this.wire.stamp(value,0);this.next.push(value);};
  for(const list of [state.ships,state.wrecks])if(Array.isArray(list))for(const body of list){
   if(!record(body))continue;add(body.d);
   if(record(body.model))add(body.model.blueprint);
   if(record(body.componentState))add(body.componentState.initial);
   const visual=body.driveVisual;if(record(visual)&&record(visual.drive))add(visual.drive.axes);
  }
  if(Array.isArray(presentation.drives))for(const pair of presentation.drives){const visual=Array.isArray(pair)?pair[1]:null;if(record(visual)&&record(visual.drive))add(visual.drive.axes);}
  for(const id of hot.externalReferences().keys())add(this.wire.source(id));
  const current=this.root.assets,changed=current.length!==this.next.length||current.some((v,i)=>v!==this.next[i]);
  if(!this.initialized||changed){current.length=this.next.length;for(let i=0;i<this.next.length;i++)current[i]=this.next[i] as object;this.next.length=0;this.seen.clear();this.initialized=true;this.publications++;return this.wire.encode(this.root);}
  this.next.length=0;this.seen.clear();this.skipped++;return;
 }
 reset(){this.wire.reset();this.root.assets.length=0;this.rejected=new WeakSet();this.seen.clear();this.probeSeen.clear();this.probe.length=0;this.next.length=0;this.initialized=false;this.publications=this.skipped=this.fallbacks=0;}
 status(){return{publications:this.publications,skipped:this.skipped,fallbacks:this.fallbacks,roots:this.root.assets.length,...this.wire.status()};}
}
