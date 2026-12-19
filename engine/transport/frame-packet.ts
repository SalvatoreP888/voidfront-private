/** Presentation protocols v3/v4. Material/assets are registered once, numeric
 * updates use recycled Float64 storage, and live records are walked by a flat
 * field program. Unlike the old recursive world encoder, references to an
 * existing record never rescan that record or its immutable descendants.
 * Optional v4 layouts batch changed numeric slots into masked record blocks. */
import actorContract from '../presentation/actor-fields.json';
import type {FleetChannels} from '../presentation/fleet-channels';
import {NumericLayouts,type NumericRecord,type NumericLane} from './numeric-layouts';
import {ViewPrograms} from './view-programs';
type Source = Record<string, unknown>;
type Encoded = unknown;
type Kind = 'object' | 'array' | 'map' | 'set' | string;
interface Row {
 parent?:Row;parentKey?:string;
 id:number; source:Source; kind:Kind; stable:boolean; volume:boolean;
 live:boolean;marked?:number;scannedFrame?:number;
 fixed?:readonly string[];
 shape?:string[];residual?:readonly string[];projection?:number;
 lanes?:NumericRecord;fleet?:boolean;lanesInitialized?:boolean;
 revision:unknown; seen:number; refs:number;
 entriesSignature?:string;edges:Map<string,number>;bytes?:ArrayLike<number|bigint>;
 layout?:{keys:readonly string[];codes:number[];values:unknown[];present:boolean[];columns:number[];numeric?:Float64Array;types?:Uint8Array;children?:(Row|undefined)[]};
 bindings:number[];
 spareColumns?:Map<string,number>;
 shell?:boolean; shellLength?:number;
 shellSlots?:readonly number[];shellValues?:unknown[];shellPresent?:boolean[];shellChanged?:boolean;
 sourceGeneration?:unknown;
 stamped?:boolean; stamp?:unknown; nextStamp?:unknown; refresh?:boolean;
 queuedFrame?:number; refreshedFrame?:number;
}
export interface FramePacket {
 version:2|3|4; generation:number; frame:number; root:number;
 created:unknown[][]; sets:unknown[][]; deleted:number[][]; removed:number[];
 dictionary:[number,string][]; numbers:ArrayBuffer; count:number;
 bindings:[number,number,number][];
 schemas?:[number,number[]][];
 fleet?:true;
}
const typed: Record<string, {new(buffer:ArrayBuffer,offset?:number,length?:number):ArrayLike<number|bigint>}> = {
 Uint8Array,Uint8ClampedArray,Int8Array,Uint16Array,Int16Array,Uint32Array,Int32Array,Float32Array,Float64Array,BigInt64Array,BigUint64Array
};
const stableKeys=new Set(['d','weapon','blueprint','initial','axes','indices','cells']);
const ignored=new Set(['sprite','__packed','canvas','pic','pristineSprite','view','spare','contactProxy']);
// These records are deliberately presentation contracts, not save records.
// Selected network/store inspection has its own acknowledged cold RPC.
const roundFieldNames=('x y px py vx vy ivx ivy team source damage kind age fuse maxAge color weapon r blastRadius fragment fighterRound trail guided path pd extraWeapon ramDrone biter ancientSpear veyraDisc orbitSide exotic sciFi sporehost conclave physical mass warp transit _impactId _gen _gone _intercepted velocityEvents lastVelocityReason').split(' ');
const roundFields=new Set(roundFieldNames);
// Additional legitimate round fields introduced by later mechanics; kept
// separate so baseline wire ordering/dictionary for classic rounds is exact.
const extraRoundFieldNames=('_pdTick launchVx launchVy hardpoint bioPrimer bioRupture cluster children bomblet improvedSeeker seekerTarget targetId seekerAngle systemId pathTick thrustSpeed relocks relockAt siteSource noWarp complement originSystemId directHit factionKey fuzed released ruptureTriggered shardCount hitIds penLeft initialVx initialVy baseDamage _goneTick _pdHP _pdX _pdY _pdVx _pdVy _ramTick _ramX _ramY _ramVx _ramVy _biterTick _biterX _biterY _biterVx _biterVy _biterCos _biterSin _biterOrder _biterCellX _biterCellY discTurn discFanLife discGuideLife friendlyFire by sourceId sourceKind cause eventId energy life sciFiPayload sciFiGuide bounces gravetide').split(' ');
const knownRoundFields=new Set([...roundFieldNames,...extraRoundFieldNames]);
const actorFields=new Set(actorContract.fields);
function assertRoundFields(object:Source){
 const extra:string[]=[];
 for(const key of Object.keys(object)){
  if(roundFields.has(key))continue;
  if(/^(0|[1-9]\d*)$/.test(key))continue;
  if(!knownRoundFields.has(key))throw Error('Unknown round field: '+key);
  extra.push(key);
 }
 return extra;
}
function fields(object:Source,presentationOnly:boolean,all?:string[]){
 if(presentationOnly&&object.model&&object.d&&Number.isSafeInteger(object.id)&&typeof object.alive==='boolean')return (all??Object.keys(object)).filter(k=>actorFields.has(k));
 if(typeof object.kind==='string'&&typeof object.damage==='number'&&typeof object.vx==='number'){
  const extra=assertRoundFields(object);
  return [...roundFields].filter(k=>own(object,k)).concat(extra);
 }
 if(object.initial&&Array.isArray(object.health)&&Array.isArray(object.mounts)&&object.routes)return (all??Object.keys(object)).filter(k=>k!=='routes');
 return all??Object.keys(object);
}
const own=(object:object,key:string)=>Object.prototype.hasOwnProperty.call(object,key);
export function encoder({omitUndefined=false,generation=1,presentationOnly=false,numericCache=false,retained=false,scalarLanes=false,fleetChannels,external,assertGeneric}: {omitUndefined?:boolean;generation?:number;presentationOnly?:boolean;numericCache?:boolean;retained?:boolean;scalarLanes?:boolean;fleetChannels?:FleetChannels;external?:(value:object)=>number|undefined;assertGeneric?:(value:object)=>void}={}){
 let identities=new WeakMap<object,Row>(),nodes=new Map<number,Row>(),next=1,frame=0,keySerial=0,rootId=0,nextColumn=1,lastBytes=32768;
 const keys=new Map<string,number>(),pool:ArrayBuffer[]=[],work:Row[]=[];
 const noEdges=new Map<string,number>(),noBindings:number[]=[];
 const numericLayouts=new NumericLayouts();
 const dynamic:Row[]=[],pendingStamps=new Set<Row>(),reach:Row[]=[];let graphChanged=true;
 const detached=new Set<Row>(),unreferenced:Row[]=[];let rootChanged=true;
 const assetRefs=new Map<number,number>();
 let stamps=new WeakMap<object,unknown>();
 let mountPrograms=new WeakMap<object,{input:readonly number[];slots:readonly number[]}>();
 let created:unknown[][]=[],sets:unknown[][]=[],deleted:number[][]=[],removed:number[]=[],dictionary:[number,string][]=[],transfers:ArrayBuffer[]=[],bindings:[number,number,number][]=[];
 const freeColumns:number[]=[],retiredColumns:number[]=[];
 let buffer=new ArrayBuffer(32768),numbers=new Float64Array(buffer),count=0,fieldsRead=0;
 function recycle(value:ArrayBuffer){if(value instanceof ArrayBuffer&&value.byteLength&&pool.length<3)pool.push(value);}
 function reset(){identities=new WeakMap();nodes=new Map();stamps=new WeakMap();mountPrograms=new WeakMap();numericLayouts.reset();assetRefs.clear();next=1;frame=0;keySerial=0;rootId=0;nextColumn=1;lastBytes=32768;freeColumns.length=0;retiredColumns.length=0;keys.clear();pool.length=0;work.length=0;dynamic.length=0;reach.length=0;pendingStamps.clear();graphChanged=true;rootChanged=true;detached.clear();unreferenced.length=0;created=[];sets=[];deleted=[];removed=[];dictionary=[];transfers=[];bindings=[];buffer=new ArrayBuffer(0);numbers=new Float64Array(buffer);count=0;fieldsRead=0;generation++;}
 function mounts(source:unknown[],slots:readonly number[]|null){
  if(slots===null){mountPrograms.delete(source);const row=identities.get(source);if(row){row.shell=false;row.shellSlots=undefined;row.shellValues=undefined;row.shellPresent=undefined;row.shellChanged=true;}return;}
  if(!Array.isArray(source)||slots.some((index,i)=>!Number.isSafeInteger(index)||index<0||index>=source.length||i>0&&index<=(slots[i-1] as number)))throw Error('Invalid presentation mount schema.');
  if(mountPrograms.get(source)?.input===slots)return;
  const program={input:slots,slots:[...slots]};mountPrograms.set(source,program);
  const row=identities.get(source);if(row){row.shell=true;row.shellSlots=program.slots;row.shellChanged=true;}
 }
 function stamp(object:object,revision:unknown){stamps.set(object,revision);const row=identities.get(object);if(row){row.stamped=true;row.stable=retained?!row.volume:true;row.nextStamp=revision;if(retained&&!Object.is(row.stamp,revision))pendingStamps.add(row);}}
 function key(k:string){if(/^(0|[1-9]\d*)$/.test(k))return-Number(k)-1;let id=keys.get(k);if(id===undefined){id=++keySerial;keys.set(k,id);dictionary.push([id,k]);}return id;}
 function numeric(row:Row,k:string|number,value:number,column=0){
  if(!column){column=freeColumns.pop()??nextColumn++;bindings.push([column,row.id,typeof k==='number'?k:key(k)]);if(row.bindings===noBindings)row.bindings=[];row.bindings.push(column);}
  reserve(2);
  numbers[count++]=column;numbers[count++]=value;return column;
 }
 function reserve(size:number){if(count+size>numbers.length){const larger=new Float64Array(Math.max(count+size,4096,numbers.length*2));larger.set(numbers.subarray(0,count));buffer=larger.buffer;numbers=larger;}}
 function releaseAsset(id:number){const count=assetRefs.get(-id);if(count===undefined)throw Error('Unknown presentation asset owner.');if(count===1)assetRefs.delete(-id);else assetRefs.set(-id,count-1);}
 function detach(owner:Row,k:string,id:number){
  if(!fleetChannels||id<0)return;
  const child=nodes.get(id);
  if(child?.parent===owner&&child.parentKey===k){child.parent=undefined;detached.add(child);}
 }
 function release(id:number){if(id<0){releaseAsset(id);return;}const row=nodes.get(id);if(!row)return;row.refs--;graphChanged=true;if(fleetChannels&&!row.refs)unreferenced.push(row);if(!retained&&row.stable&&row.refs===0){row.live=false;nodes.delete(id);removed.push(id);for(const column of row.bindings)retiredColumns.push(column);for(const child of row.edges.values())release(child);}}
 function edge(row:Row,k:string,id:number){const old=row.edges.get(k);if(old===id)return;graphChanged=true;if(id<0)assetRefs.set(-id,(assetRefs.get(-id)||0)+1);else{const child=nodes.get(id);if(child){if(fleetChannels&&!child.refs&&child.id!==rootId&&!detached.has(child)){child.parent=row;child.parentKey=k;}child.refs++;}}if(row.edges===noEdges)row.edges=new Map();row.edges.set(k,id);if(old!==undefined){detach(row,k,old);release(old);}}
 function clearEdge(row:Row,k:string){const old=row.edges.get(k);if(old!==undefined){graphChanged=true;row.edges.delete(k);detach(row,k,old);release(old);}}
 function reference(value:object,stable=false,refresh=false):number{
  if(external){const id=external(value);if(id!==undefined){if(!Number.isSafeInteger(id)||id<1)throw Error('Invalid presentation asset identity.');return-id;}}
  assertGeneric?.(value);
  const refreshDescendants=refresh;
  const sourceGeneration=(value as Source)._gen??(value as Source)._impactId;
  let row=identities.get(value);if(row&&(!row.live||row.sourceGeneration!==sourceGeneration))row=undefined;
  if(!row){
   const source=value as Source,view=ArrayBuffer.isView(value),kind=view?value.constructor.name:Array.isArray(value)?'array':value instanceof Map?'map':value instanceof Set?'set':'object';
   if(view&&!typed[kind])throw Error('Unsupported typed array view: '+kind);
   const volume=!!source.top&&!!source.hp&&!!source.mat&&Number.isFinite(source.version);
   const program=mountPrograms.get(value);
   const stamped=stamps.has(value);row={id:next++,source,kind,live:true,stable:(stable||stamped)&&!volume,volume,revision:undefined,seen:0,refs:0,edges:noEdges,shell:kind==='array'&&!!program,shellSlots:program?.slots,shellLength:source.length as number,sourceGeneration,stamped,nextStamp:stamps.get(value),bindings:noBindings};
   identities.set(value,row);nodes.set(row.id,row);graphChanged=true;if(retained&&!row.stable)dynamic.push(row);
   if(typed[kind]){
    const array=value as unknown as {slice():ArrayLike<number|bigint>&{buffer:ArrayBuffer};length:number};
    const copy=array.slice();row.bytes=array.slice();created.push([row.id,kind,array.length,copy.buffer]);transfers.push(copy.buffer);row.seen=frame;row.refreshedFrame=frame;return row.id;
   }
   created.push([row.id,kind]);refresh=true;
  }
  return visit(row,refresh,refreshDescendants);
 }
 function shellUnchanged(row:Row){
  if(!row.shell||!row.seen||row.shellChanged||row.source.length!==row.shellLength)return false;
  const slots=row.shellSlots as readonly number[];
  for(let i=0;i<slots.length;i++){const k=String(slots[i]),value=row.source[k],child=nodes.get(row.edges.get(k) as number);if(!Object.is(value,row.shellValues?.[i])||own(row.source,k)!==row.shellPresent?.[i]||value&&typeof value==='object'&&child?.sourceGeneration!==((value as Source)._gen??(value as Source)._impactId))return false;}
  return true;
 }
 function visit(row:Row,refresh=false,refreshDescendants=refresh):number {
  if(row.stamped&&!Object.is(row.stamp,row.nextStamp)){refresh=true;refreshDescendants=true;row.stamp=row.nextStamp;}
  if(row.seen===frame&&(!refresh||row.refreshedFrame===frame))return row.id;
  // The blueprint lists every writable weapon slot, including inactive ones.
  // Unregistered arrays use the general path: occupancy is not a schema.
  if(!refresh&&shellUnchanged(row)){row.seen=frame;if(!retained)for(const id of row.edges.values()){const child=nodes.get(id);if(child)reference(child.source);}return row.id;}
  // Static graph edges own their descendants. No per-frame immutable walk.
  if(row.stable&&row.seen&&!refresh)return row.id;
  if(row.volume&&row.revision===row.source.version){row.seen=frame;return row.id;}
  if(row.seen!==frame||refresh){row.seen=frame;if(refreshDescendants)row.refresh=true;if((!retained||row.stable||row.scannedFrame===frame&&refresh)&&row.queuedFrame!==frame){row.queuedFrame=frame;work.push(row);}}
  return row.id;
 }
 function value(v:unknown,row:Row,k:string,stable=false,refresh=false):Encoded{
  if(v===undefined){clearEdge(row,k);return['u'];}
  if(v===null||typeof v!=='object'){clearEdge(row,k);return v;}
  const id=reference(v,stable,refresh);edge(row,k,id);return id<0?['a',-id]:['r',id];
 }
 // Ship poses, shield banks, mount movement and drive throttles usually
 // contain only doubles. Write their ordered slots directly into the recycled
 // packet. A missing or retyped property uses the ordinary presence/edge path.
 function fleetBlock(row:Row,lane:NumericLane):boolean {
  const {layout,values,kinds}=lane,keys=layout.keys;
  reserve(4+keys.length);
  let cursor=count+4,dirty=0;
  for(let i=0;i<keys.length;i++){
   const k=keys[i]!,v=row.source[k];
   if(typeof v!=='number'||kinds[i]===2||!own(row.source,k))return false;
   if(kinds[i]!==1||!Object.is(v,values[i])){numbers[cursor++]=v;dirty|=1<<i;}
  }
  fieldsRead+=keys.length;
  if(dirty){
   numbers[count]=-row.id;numbers[count+1]=-layout.id;numbers[count+2]=dirty;numbers[count+3]=0;
   let index=count+4;
   for(let bits=dirty;bits;bits&=bits-1){const i=31-Math.clz32(bits&-bits);values[i]=numbers[index++]!;kinds[i]=1;}
   count=cursor;
  }
  return true;
 }
 function scanLanes(row:Row,refresh:boolean){
  const object=row.source;
  for(const lane of (row.lanes as NumericRecord).blocks){if(row.fleet&&fleetBlock(row,lane))continue;const {layout,values,kinds}=lane;let changed=0,absent=0,block=-1;
  for(let i=0;i<layout.keys.length;i++){
   const k=layout.keys[i] as string,v=object[k],previous=kinds[i],bit=1<<i;fieldsRead++;
   if(own(object,k)&&typeof v==='number'){
    if(previous!==1||!Object.is(values[i],v)){
     if(previous===2)clearEdge(row,k);
     if(block<0){reserve(4+layout.keys.length);block=count;count+=4;}
     changed|=bit;numbers[count++]=v;values[i]=v;kinds[i]=1;if(lane.other)lane.other[i]=undefined;
    }
   }else if(!own(object,k)||omitUndefined&&v===undefined||typeof v==='function'||typeof v==='symbol'||v&&typeof(v as {getContext?:unknown}).getContext==='function'){
    if(previous){if(block<0){reserve(4+layout.keys.length);block=count;count+=4;}absent|=bit;clearEdge(row,k);kinds[i]=0;if(lane.other)lane.other[i]=undefined;}
   }else{
    if(k==='health'&&v&&typeof v==='object'&&Array.isArray(object.mounts)&&object.initial&&Number.isInteger(object.revision))stamp(v,object.revision);
    const stable=row.stable||row.volume||stableKeys.has(k)||k==='health'&&(Array.isArray(object.mounts)&&!!object.initial&&Number.isInteger(object.revision)||Array.isArray(object.cells));
    const previousId=row.edges.get(k),encoded=value(v,row,k,stable,refresh&&!stableKeys.has(k)),id=row.edges.get(k);
    if(previous!==2||!Object.is(lane.other?.[i],v)||previousId!==id){sets.push([row.id,layout.codes[i] as number,encoded]);(lane.other??=new Array(layout.keys.length))[i]=v;kinds[i]=2;}
   }
  }
  // A negative layout ID distinguishes this record delta from a material
  // block. Only changed numeric slots occupy storage, in layout order.
  if(block>=0){numbers[block]=-row.id;numbers[block+1]=-layout.id;numbers[block+2]=changed;numbers[block+3]=absent;}
  }
 }
 function scan(row:Row){
  const object=row.source,wasFixed=row.fixed,refresh=row.refresh||row.volume&&row.revision!==object.version;row.refresh=false;
  if(retained){const round=typeof object.kind==='string'&&typeof object.damage==='number'&&typeof object.vx==='number';const extra=round?assertRoundFields(object):[];row.fixed=round?(extra.length?[...roundFieldNames,...extra]:roundFieldNames):undefined;}
  row.seen=frame;row.scannedFrame=frame;
  row.queuedFrame=0;if(refresh)row.refreshedFrame=frame;
  if(row.volume)row.revision=object.version;
  if(row.shell){row.shellLength=object.length as number;row.shellChanged=false;row.shellValues=(row.shellSlots as readonly number[]).map(index=>object[String(index)]);row.shellPresent=(row.shellSlots as readonly number[]).map(index=>own(object,String(index)));}
  if(fleetChannels&&!row.lanesInitialized&&!row.stable&&typed[row.kind]){
   const program=fleetChannels.fields(object);
   if(program){row.lanes=numericLayouts.create(object,program,key,ignored);row.fleet=!!row.lanes;row.lanesInitialized=true;}
  }
  if(typed[row.kind]&&row.fleet){scanLanes(row,false);return;}
  if(typed[row.kind]){
   const array=object as unknown as ArrayLike<number|bigint>,bytes=row.bytes as unknown as {[index:number]:number|bigint};
   // A damaged voxel must not create a persistent decoder column. Negative
   // record IDs introduce one sparse block: [-node, count, index, value, ...].
   let block=-1,changed=0;
   for(let i=0;i<array.length;i++){const v=array[i] as number|bigint;if(!Object.is(v,bytes[i])){if(block<0){reserve(2);block=count;numbers[count++]=-row.id;numbers[count++]=0;}reserve(2);numbers[count++]=i;numbers[count++]=typeof v==='bigint'?Number(v):v;bytes[i]=v;changed++;}}
   if(block>=0)numbers[block+1]=changed;return;
  }
  if(row.kind==='map'||row.kind==='set'){
   const entries:unknown[]=[];let index=0;
   if(row.kind==='map')for(const [k,v]of object as unknown as Map<unknown,unknown>){entries.push([value(k,row,'k'+index,row.stable,refresh),value(v,row,'v'+index,row.stable,refresh)]);index++;}
   else for(const v of object as unknown as Set<unknown>){entries.push(value(v,row,'v'+index,row.stable,refresh));index++;}
   for(const k of row.edges.keys())if(Number(k.slice(1))>=index)clearEdge(row,k);
   const signature=JSON.stringify(entries);if(row.entriesSignature!==signature){sets.push([row.id,0,entries]);row.entriesSignature=signature;}return;
  }
  const shape=fleetChannels&&!row.fixed?Object.keys(object):undefined;
  const projection=shape?(object.model&&object.d&&Number.isSafeInteger(object.id)&&typeof object.alive==='boolean'?1:object.initial&&Array.isArray(object.health)&&Array.isArray(object.mounts)&&object.routes?2:0):0;
  let cached=!!shape&&!!row.residual&&row.projection===projection&&shape.length===row.shape?.length;
  if(cached)for(let i=0;i<shape!.length;i++){if(shape![i]!==row.shape![i]){cached=false;break;}}
  let properties=cached?row.residual!:row.fixed||fields(object,presentationOnly,shape?.slice());
  if(!cached&&row.kind==='array'){if(row.fixed)properties=[...properties];(properties as string[]).push('length');}
  if(scalarLanes&&!row.lanesInitialized){
   row.lanesInitialized=true;
   if(!row.stable){const program=fleetChannels?.fields(object);row.fleet=!!program;
    const ordered=program?[...program.filter(k=>properties.includes(k)),...properties.filter(k=>!program.includes(k))]:properties;
    row.lanes=numericLayouts.create(object,ordered,key,ignored);}
  }
  if(row.lanes){
   scanLanes(row,!!refresh);
   if(!cached){
    if(row.fixed&&wasFixed===row.fixed&&row.layout)properties=row.layout.keys;
    else if(row.fixed)properties=properties.filter(k=>!row.lanes?.fields.has(k));
    else{const owned=properties as string[];let size=0;for(let i=0;i<owned.length;i++){const k=owned[i]!;if(!row.lanes.fields.has(k))owned[size++]=k;}owned.length=size;}
   }
  }
  if(shape&&!cached){row.shape=shape;row.projection=projection;row.residual=properties;}
  if(row.lanes&&!properties.length&&(!row.layout||!row.layout.keys.length))return;
  let layout=row.layout;
  if(!layout||properties!==layout.keys&&(layout.keys.length!==properties.length||properties.some((k,i)=>k!==layout?.keys[i]))){
   const previous=layout,old=new Map(previous?.keys.map((k,i)=>[k,i]));
   const hot=numericCache&&(!retained||!row.stable)&&!row.lanes;
   layout={keys:properties,codes:properties.map(key),values:new Array(properties.length),present:new Array(properties.length).fill(false),columns:row.stable?[]:new Array(properties.length).fill(0),numeric:hot?new Float64Array(properties.length):undefined,types:hot?new Uint8Array(properties.length):undefined,children:retained?new Array(properties.length):undefined};
   for(let i=0;i<properties.length;i++){const k=properties[i] as string,prior=old.get(k);if(prior!==undefined&&previous){layout.values[i]=previous.values[prior];layout.present[i]=previous.present[prior] as boolean;if(layout.children)layout.children[i]=previous.children?.[prior];if(layout.numeric&&layout.types&&previous.numeric&&previous.types){layout.numeric[i]=previous.numeric[prior] as number;layout.types[i]=previous.types[prior] as number;}else if(previous.types?.[prior]===1)layout.values[i]=previous.numeric?.[prior];if(!row.stable)layout.columns[i]=previous.columns[prior]||0;}else if(!row.stable)layout.columns[i]=row.spareColumns?.get(k)||0;}
   if(previous)for(let i=0;i<previous.keys.length;i++){const k=previous.keys[i] as string;if(k!=='length'&&!own(object,k)){deleted.push([row.id,key(k)]);clearEdge(row,k);const column=previous.columns[i];if(column)(row.spareColumns??=new Map()).set(k,column);}}
   row.layout=layout;
  }
  for(let slot=0;slot<properties.length;slot++){
   const k=layout.keys[slot] as string;if(ignored.has(k))continue;const v=object[k],wasNumeric=layout.types?.[slot]===1,previous=wasNumeric?layout.numeric?.[slot]:layout.values[slot],present=layout.present[slot],code=layout.codes[slot] as number;fieldsRead++;
   if(row.fixed&&!own(object,k)){
    if(present){deleted.push([row.id,code]);clearEdge(row,k);layout.present[slot]=false;layout.values[slot]=undefined;if(layout.types)layout.types[slot]=0;}
    if(layout.children)layout.children[slot]=undefined;continue;
   }
   if(layout.children&&(!v||typeof v!=='object'))layout.children[slot]=undefined;
   // Keep changing doubles out of a mixed reference array. Assigning each new
   // double into that array otherwise creates a retained HeapNumber per update.
   if(layout.numeric&&layout.types&&typeof v==='number'){
    if(!wasNumeric||!Object.is(layout.numeric[slot],v)||!present){if(!wasNumeric&&previous&&typeof previous==='object')clearEdge(row,k);if(!row.stable)layout.columns[slot]=numeric(row,code,v,layout.columns[slot]);else sets.push([row.id,code,v]);layout.numeric[slot]=v;layout.values[slot]=undefined;layout.types[slot]=1;layout.present[slot]=true;}
    continue;
   }
   if(wasNumeric){layout.types![slot]=0;layout.values[slot]=previous;}
   if(omitUndefined&&v===undefined||typeof v==='function'||typeof v==='symbol'||v&&typeof(v as {getContext?:unknown}).getContext==='function'){
    if(layout.children)layout.children[slot]=undefined;
    if(present){deleted.push([row.id,code]);layout.present[slot]=false;layout.values[slot]=undefined;clearEdge(row,k);}continue;
   }
   if(v&&typeof v==='object'){
    // Equipment health is mutable when its owning component revision changes.
    // It must not inherit an unversioned immutable-array lifetime.
    if(k==='health'&&Array.isArray(object.mounts)&&object.initial&&Number.isInteger(object.revision))stamp(v,object.revision);
    const stable=row.stable||row.volume||stableKeys.has(k)||k==='health'&&(Array.isArray(object.mounts)&&!!object.initial&&Number.isInteger(object.revision)||Array.isArray(object.cells));
    const cached=layout.children?.[slot],same=cached?.live&&previous===v&&(fleetChannels&&(cached.fleet||cached.stable||cached.volume||cached.kind!=='object')||cached.sourceGeneration===((v as Source)._gen??(v as Source)._impactId));
    // The ordered active list owns mutable scanning. Unchanged edges need
    // neither another identity lookup nor a second visit of their child.
    if(retained&&same&&!refresh)continue;
    const id=same?visit(cached as Row,refresh&&!stableKeys.has(k)):reference(v,stable,refresh&&!stableKeys.has(k)),previousId=row.edges.get(k);edge(row,k,id);if(layout.children)layout.children[slot]=nodes.get(id);
    if(previous!==v||!present||previousId!==id){sets.push([row.id,code,id<0?['a',-id]:['r',id]]);layout.values[slot]=v;layout.present[slot]=true;}
   }else{
    if(!Object.is(previous,v)||!present){if(previous&&typeof previous==='object')clearEdge(row,k);if(typeof v==='number'&&!row.stable)layout.columns[slot]=numeric(row,code,v,layout.columns[slot]);else sets.push([row.id,code,v===undefined?['u']:v]);layout.values[slot]=v;layout.present[slot]=true;}
   }
  }
 }
 function discard(row:Row){
  row.live=false;nodes.delete(row.id);
  if(identities.get(row.source)===row)identities.delete(row.source);
  removed.push(row.id);for(const column of row.bindings)retiredColumns.push(column);
 }
 function collect(){
  if(!graphChanged)return;
  // The parent links are a reachability witness from the published root.
  // Most retired pairs and samples lose their last owner. Only a severed
  // tree edge with remaining aliases can hide an unreachable cycle.
  if(fleetChannels){
   while(unreferenced.length){
    const row=unreferenced.pop()!;
    if(!row.live||row.refs||row.id===rootId)continue;
    discard(row);detached.delete(row);
    for(const [k,id] of row.edges){detach(row,k,id);release(id);}
   }
   if(!rootChanged&&!detached.size){graphChanged=false;return;}
   detached.clear();rootChanged=false;
  }
  reach.length=0;const root=nodes.get(rootId);
  if(root){root.marked=frame;root.parent=undefined;reach.push(root);}
  for(let index=0;index<reach.length;index++){
   const row=reach[index]!;
   for(const [k,id] of row.edges){
    const child=nodes.get(id);if(!child||child.marked===frame)continue;
    child.marked=frame;if(fleetChannels){child.parent=row;child.parentKey=k;}reach.push(child);
   }
  }
  const dead:Row[]=[];for(const row of nodes.values())if(row.marked!==frame)dead.push(row);
  for(const row of dead)discard(row);
  for(const row of dead)for(const id of row.edges.values())if(id<0)releaseAsset(id);else{const child=nodes.get(id);if(child)child.refs--;}
  reach.length=0;graphChanged=false;
 }
 function encode(object:object){
  frame++;created=[];sets=[];deleted=[];removed=[];dictionary=[];transfers=[];bindings=[];count=0;fieldsRead=0;work.length=0;
  buffer=pool.pop()??new ArrayBuffer(lastBytes);if(buffer.byteLength>Math.max(131072,lastBytes*4))buffer=new ArrayBuffer(lastBytes);numbers=new Float64Array(buffer);
  const id=reference(object);if(id<0)throw Error('Presentation root cannot be an external asset.');if(rootId!==id){rootChanged=true;graphChanged=true;(nodes.get(id) as Row).refs++;if(rootId)release(rootId);rootId=id;}
  // Index traversal also sees records discovered by a preceding scan. There
  // is no recursion on the steady-state publication path.
  if(retained){
   let cursor=0,queued=0;
   while(cursor<dynamic.length||queued<work.length||pendingStamps.size){
    if(pendingStamps.size){const changed=[...pendingStamps];pendingStamps.clear();for(const row of changed)if(row.live)visit(row);}
    while(cursor<dynamic.length){const row=dynamic[cursor++] as Row;if(!row.live||row.stable||(!fleetChannels||!row.fleet&&!row.volume&&row.kind==='object')&&row.sourceGeneration!==(row.source._gen??row.source._impactId))continue;if(!row.refresh&&(row.volume&&row.revision===row.source.version||shellUnchanged(row))){row.seen=frame;continue;}scan(row);}
    while(queued<work.length){const row=work[queued++] as Row;if(row.live)scan(row);}
   }
   collect();let count=0;for(const row of dynamic)if(row.live&&!row.stable)dynamic[count++]=row;dynamic.length=count;
  }else{
   for(let i=0;i<work.length;i++)scan(work[i] as Row);
   const dead:Row[]=[];for(const row of nodes.values())if(!row.stable&&row.seen!==frame)dead.push(row);
   for(const row of dead){if(!nodes.delete(row.id))continue;row.live=false;removed.push(row.id);for(const column of row.bindings)retiredColumns.push(column);for(const child of row.edges.values())release(child);}
  }
  for(const column of retiredColumns)freeColumns.push(column);retiredColumns.length=0;lastBytes=Math.max(32768,2**Math.ceil(Math.log2(Math.max(1,count*8))));
  const packet:FramePacket={version:scalarLanes?4:3,generation,frame,root:rootId,created,sets,deleted,removed,dictionary,bindings,numbers:buffer,count,...(scalarLanes?{schemas:numericLayouts.take(),...(fleetChannels?{fleet:true as const}:{})}:{})};
  return{packet,transfer:[buffer,...transfers]};
 }
 function diagnostic(){const groups=new Map<string,{count:number;fields:number;example:string[]}>();for(const row of retained?[...nodes.values()].filter(row=>row.scannedFrame===frame):work){const keys=row.layout?.keys||[],shape=row.kind+':'+keys.slice(0,8).join(','),g=groups.get(shape)||{count:0,fields:0,example:keys.slice(0,30)};g.count++;g.fields+=keys.length;groups.set(shape,g);}return [...groups].map(([shape,row])=>({shape,...row})).sort((a,b)=>b.fields-a.fields).slice(0,30);}
 return{encode,recycle,reset,stamp,mounts,diagnostic,lookup:(value:object)=>{const row=identities.get(value);return row?.live?row.id:undefined;},source:(id:number)=>nodes.get(id)?.source,externalReferences:():ReadonlyMap<number,number>=>assetRefs,status:()=>({version:scalarLanes?4:3,projection:presentationOnly?'presentation-v1':'compatibility',numericCache,retained,scalarLanes,numericLayouts:numericLayouts.size,generation,nodes:nodes.size,keys:keys.size,buffers:pool.length,fieldsRead,scalarColumns:nextColumn-1,freeColumns:freeColumns.length,numericBytes:count*8,...(external?{externalAssets:assetRefs.size}:{})})};
}
export function decoder({programs=false,resolveAsset}:{programs?:boolean;resolveAsset?:(id:number)=>object|undefined}={}){
 const programsCache=programs?new ViewPrograms():undefined;
 let nodes=new Map<number,Source>(),keys=new Map<number,string>(),generation=0,frame=0,version=3;
 const schemas=new Map<number,string[]>();
 const targets:(Source|undefined)[]=[],properties:(string|number|undefined)[]=[],owners=new Map<number,number[]>();
 function reset(){nodes.clear();keys.clear();schemas.clear();targets.length=0;properties.length=0;owners.clear();generation=0;frame=0;version=3;programsCache?.reset();}
 const key=(k:number)=>k<0?String(-k-1):keys.get(k) as string;
 function value(v:unknown):unknown{
  if(Array.isArray(v)&&v[0]==='a'){if(!Number.isSafeInteger(v[1])||v[1]<1)throw Error('Invalid presentation asset reference.');const asset=resolveAsset?.(v[1]);if(!asset)throw Error('Unknown presentation asset reference.');return asset;}
  if(Array.isArray(v)&&v[0]==='r'){if(!nodes.has(v[1]))throw Error('Unknown presentation reference.');return nodes.get(v[1]);}
  return Array.isArray(v)&&v[0]==='u'?undefined:v;
 }
 function apply(packet:FramePacket){
  if(packet.version!==2&&packet.version!==3&&packet.version!==4)throw Error('Unsupported presentation packet.');
  if(packet.generation!==generation){if(packet.frame!==1)throw Error('Missing first presentation packet.');reset();generation=packet.generation;}
  if(packet.frame!==frame+1)throw Error('Presentation packets must be applied in order.');frame=packet.frame;version=packet.version;
  for(const [id,name]of packet.dictionary)keys.set(id,name);
  if(packet.version===4){
   if(!Array.isArray(packet.schemas))throw Error('Missing numeric layouts.');
   for(const [id,codes]of packet.schemas){if(!Number.isSafeInteger(id)||id<1||schemas.has(id)||!Array.isArray(codes)||!codes.length||codes.length>32||new Set(codes).size!==codes.length||codes.some(k=>!Number.isSafeInteger(k)||k===0||k>0&&!keys.has(k)))throw Error('Invalid numeric layout.');const names=codes.map(key);schemas.set(id,names);programsCache?.layout(id,names);}
  }
  const shapes=programsCache?.shapes(packet,key,schemas);
  for(const row of packet.created){const [id,kind,length,buffer]=row as [number,string,number,ArrayBuffer];if(nodes.has(id))throw Error('Duplicate presentation identity.');const type=typed[kind],create=shapes?.get(id);nodes.set(id,(type?new type(buffer,0,length):kind==='array'?[]:kind==='map'?new Map():kind==='set'?new Set():create?programsCache!.create(create):{}) as Source);}
  for(const [id,k,v]of packet.sets as [number,number,unknown][]){const object=nodes.get(id) as Source;if(k===0){(object as unknown as Map<unknown,unknown>).clear();for(const entry of v as unknown[])if(object instanceof Map){const pair=entry as unknown[];object.set(value(pair[0]),value(pair[1]));}else(object as unknown as Set<unknown>).add(value(entry));}else object[key(k)]=value(v);}
  for(const [column,id,k]of packet.bindings){targets[column]=nodes.get(id);properties[column]=k<0?-k-1:keys.get(k);let list=owners.get(id);if(!list){list=[];owners.set(id,list);}list.push(column);}
  const numbers=new Float64Array(packet.numbers);if(!Number.isSafeInteger(packet.count)||packet.count<0||packet.version!==4&&packet.count%2||packet.count>numbers.length)throw Error('Invalid presentation numeric payload.');
  for(let i=0;i<packet.count;i+=2){const token=numbers[i] as number;
   if(i+1>=packet.count)throw Error('Invalid presentation numeric payload.');
   if(token<0){const object=nodes.get(-token),changed=numbers[i+1] as number;
    if(changed<0&&packet.version===4){
     const names=schemas.get(-changed),dirty=numbers[i+2] as number,missing=numbers[i+3] as number;
     if(!object||!names||i+4>packet.count||!Number.isInteger(dirty)||dirty< -2147483648||dirty>4294967295||!Number.isInteger(missing)||missing< -2147483648||missing>4294967295||((dirty|missing)>>>0)>(names.length===32?4294967295:2**names.length-1)||(dirty&missing)!==0)throw Error('Invalid numeric record block.');
     if(ArrayBuffer.isView(object)&&(!packet.fleet||missing||!(object instanceof Float64Array)||names.some(k=>!/^(0|[1-9]\d*)$/.test(k)||Number(k)>=object.length)))throw Error('Invalid drive throttle layout.');
     let cursor=i+4;
     const written=programsCache?.write(-changed,object,numbers,cursor,packet.count,dirty,missing);
     if(written!==undefined){i=written-2;continue;}
     for(let slot=0;slot<names.length;slot++){const k=names[slot] as string,bit=1<<slot;if(dirty&bit){if(cursor>=packet.count)throw Error('Truncated numeric record block.');object[k]=numbers[cursor++];if(k==='version'&&object.top)object.dirty=true;}else if(missing&bit)delete object[k];}
     i=cursor-2;continue;
    }
    if(packet.version!==3&&packet.version!==4||!object||!ArrayBuffer.isView(object)||!Number.isSafeInteger(changed)||changed<0||i+2+changed*2>packet.count)throw Error('Invalid sparse material block.');const array=object as unknown as {[index:number]:number;length:number};for(let n=0;n<changed;n++){const index=numbers[i+2+n*2] as number;if(!Number.isSafeInteger(index)||index<0||index>=array.length)throw Error('Invalid sparse material index.');array[index]=numbers[i+3+n*2] as number;}i+=changed*2;continue;}
   const object=targets[token],k=properties[token];if(!object||k===undefined)throw Error('Unknown numeric column.');object[k]=numbers[i+1];if(k==='version'&&object.top)object.dirty=true;
  }
  for(const [id,k]of packet.deleted){const object=nodes.get(id as number);if(object)delete object[key(k as number)];}for(const id of packet.removed){nodes.delete(id);for(const column of owners.get(id)||[]){targets[column]=undefined;properties[column]=undefined;}owners.delete(id);}
  return nodes.get(packet.root);
 }
 return{apply,reset,lookup:(id:number)=>nodes.get(id),status:()=>({version,generation,frame,nodes:nodes.size,keys:keys.size,numericLayouts:schemas.size,scalarColumns:targets.length,...(programsCache?{programs:programsCache.status()}:{})})};
}
