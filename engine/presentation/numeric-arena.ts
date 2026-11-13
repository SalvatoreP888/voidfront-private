/** PRIVATE transport storage. Every byte is owned by publication, never the
 * simulation. Recycling requires the matching world and lease acknowledgement. */
export type NumericLaneKind='f64'|'u32';
export interface NumericLaneSpec {readonly name:string;readonly kind:NumericLaneKind;readonly length:number}
export interface NumericLaneLayout extends NumericLaneSpec {readonly byteOffset:number}
export interface NumericArenaLayout {readonly byteLength:number;readonly lanes:readonly NumericLaneLayout[]}
export interface ArenaRelease {readonly generation:number;readonly ticket:number;readonly capacity:number}
export type NumericLane=Float64Array|Uint32Array;
export interface NumericArenaLease {
 readonly buffer:ArrayBuffer;
 readonly layout:NumericArenaLayout;
 readonly release:ArenaRelease;
 readonly views:ReadonlyMap<string,NumericLane>;
}
const integer=(value:number,label:string)=>{if(!Number.isSafeInteger(value)||value<0)throw RangeError('Invalid numeric arena '+label);return value;};
const aligned=(offset:number)=>integer(Math.ceil(offset/8)*8,'aligned offset');
/** Eight-byte alignment also covers a Float64 lane after an odd Uint32 lane. */
export function layoutNumericArena(specs:readonly NumericLaneSpec[]):NumericArenaLayout {
 const names=new Set<string>(),lanes:NumericLaneLayout[]=[];let byteLength=0;
 for(const spec of specs){
  if(typeof spec.name!=='string'||!spec.name||names.has(spec.name))throw Error('Invalid or duplicate numeric lane name.');
  if(spec.kind!=='f64'&&spec.kind!=='u32')throw Error('Unsupported numeric lane.');
  names.add(spec.name);const length=integer(spec.length,'lane length'),byteOffset=aligned(byteLength);
  byteLength=integer(byteOffset+integer(length*(spec.kind==='f64'?8:4),'lane bytes'),'layout bytes');
  lanes.push({name:spec.name,kind:spec.kind,length,byteOffset});
 }
 return{byteLength:aligned(byteLength),lanes};
}
/** Decoder views reference only the received transport buffer. Callers must
 * finish using these views before acknowledging that buffer for reuse. */
export function bindNumericArena(buffer:ArrayBuffer,layout:NumericArenaLayout):ReadonlyMap<string,NumericLane> {
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<layout.byteLength)throw Error('Numeric arena buffer is too small.');
 const canonical=layoutNumericArena(layout.lanes);
 if(canonical.byteLength!==layout.byteLength||canonical.lanes.some((lane,i)=>lane.byteOffset!==layout.lanes[i]?.byteOffset))throw Error('Invalid numeric arena layout.');
 const views=new Map<string,NumericLane>();
 for(const lane of canonical.lanes)views.set(lane.name,lane.kind==='f64'?new Float64Array(buffer,lane.byteOffset,lane.length):new Uint32Array(buffer,lane.byteOffset,lane.length));
 return views;
}
export class NumericArenaPool {
 private generation=1;private ticket=0;
 private readonly available:ArrayBuffer[]=[];
 private readonly outstanding=new Map<number,number>();
 private allocated=0;private reused=0;private grown=0;
 /** Three returned buffers cover the normal previous/current/in-flight path.
  * Extra explicit captures may allocate; this never limits actors or samples. */
 constructor(private readonly retainedLimit=3,private readonly minimumCapacity=32768){
  integer(retainedLimit,'retained limit');integer(minimumCapacity,'minimum capacity');
  if(retainedLimit<1||minimumCapacity<8)throw Error('Invalid numeric arena pool configuration.');
 }
 acquire(specs:readonly NumericLaneSpec[]):NumericArenaLease {
  const layout=layoutNumericArena(specs);let index=-1;
  for(let i=0;i<this.available.length;i++){const buffer=this.available[i]!;if(buffer.byteLength>=layout.byteLength&&(index<0||buffer.byteLength<this.available[index]!.byteLength))index=i;}
  let buffer:ArrayBuffer;
  if(index>=0){buffer=this.available.splice(index,1)[0]!;this.reused++;}
  else{
   // Grow a returned slot instead of retaining its superseded backing store.
   if(this.available.length){this.available.pop();this.grown++;}
   const requested=Math.max(this.minimumCapacity,layout.byteLength),capacity=integer(2**Math.ceil(Math.log2(requested)),'capacity');
   buffer=new ArrayBuffer(capacity);this.allocated++;
  }
  if(!Number.isSafeInteger(this.ticket+1))throw Error('Numeric arena lease identity overflow.');
  const ticket=++this.ticket;this.outstanding.set(ticket,buffer.byteLength);
  const release={generation:this.generation,ticket,capacity:buffer.byteLength};
  return{buffer,layout,release,views:bindNumericArena(buffer,layout)};
 }
 recycle(buffer:ArrayBuffer,release:ArenaRelease):boolean {
  if(release.generation!==this.generation)return false;
  const capacity=this.outstanding.get(release.ticket);
  if(capacity===undefined)return false;
  if(!(buffer instanceof ArrayBuffer)||buffer.byteLength!==capacity||release.capacity!==capacity)throw Error('Invalid numeric arena release.');
  this.outstanding.delete(release.ticket);
  if(this.available.length<this.retainedLimit)this.available.push(buffer);
  return true;
 }
 reset():void {
  if(!Number.isSafeInteger(this.generation+1))throw Error('Numeric arena world identity overflow.');
  this.available.length=0;this.outstanding.clear();this.generation++;this.ticket=0;
  this.allocated=this.reused=this.grown=0;
 }
 status(){let retainedBytes=0,outstandingBytes=0;for(const buffer of this.available)retainedBytes+=buffer.byteLength;for(const bytes of this.outstanding.values())outstandingBytes+=bytes;
  return{generation:this.generation,retainedBuffers:this.available.length,outstandingBuffers:this.outstanding.size,retainedBytes,outstandingBytes,allocated:this.allocated,reused:this.reused,grown:this.grown};
 }
}
