import {NumericArenaPool,type ArenaRelease} from './numeric-arena';
import {visualNumbers,visualFlags,isRoundShape,sourceRecord,type VisualPacket,type TraceSource,type TraceFrameSource,type SpecialistSource} from './projectile-visual-schema';
type Source=Record<string,unknown>;
interface Snapshot {values:Float64Array;present:number;flags:number;kind:string|undefined;color:string|undefined;path:number[];points:number[];time:number;end:number}
interface Entry {key:number;source:Source;sourceGeneration:unknown;snapshot?:Snapshot}
/** Publication owns all output storage. No authoritative arrays are detached. */
export class ProjectileVisualProducer {
 private arena=new NumericArenaPool();
 recycle(buffer:ArrayBuffer,release:ArenaRelease){return this.arena.recycle(buffer,release);}
 status(){return{rows:this.entries.size,active:this.active.length,terminal:this.terminal.length,storage:this.arena.status()};}
 private identities=new WeakMap<object,Entry>();private entries=new Map<number,Entry>();private next=1;private frame=0;private generation=1;
 private active:number[]=[];private terminal:number[]=[];private traces=new Map<number,TraceSource>();private time=-1;
 private known=new WeakSet<object>();private drones:number[]=[];private biters:number[]=[];
 private register(source:object){const p=source as Source,generation=p._gen??p._impactId;let entry=this.identities.get(source);if(!entry||!this.entries.has(entry.key)||entry.sourceGeneration!==generation){if(!Number.isSafeInteger(this.next))throw Error('Projectile visual identity overflow.');entry={key:this.next++,source:p,sourceGeneration:generation};this.identities.set(source,entry);this.entries.set(entry.key,entry);}return entry.key;}
 begin(rounds:readonly object[],trace:TraceFrameSource,specialists:SpecialistSource={drones:[],biters:[],pool:[],retired:[]}){
  this.frame++;for(const list of [rounds,specialists.drones,specialists.biters,specialists.pool,specialists.retired])for(const p of list)this.known.add(p);this.drones=specialists.drones.map(p=>this.register(p));this.biters=specialists.biters.map(p=>this.register(p));this.active=rounds.map(p=>this.register(p));this.traces.clear();this.terminal=[];this.time=trace.time;
  for(const [owner,row]of trace.rows)this.traces.set(this.register(owner),row);
  for(const terminal of trace.terminal){const key=this.register(terminal.round);this.terminal.push(key);this.traces.set(key,terminal.row);}
 }
 /** Explicit semantic admission for pooled/minimal mount targets. */
 target(source:object){this.known.add(source);return this.register(source);}
 isSource(source:object){return this.known.has(source);}
 assertGeneric(source:object){if(this.isSource(source)||isRoundShape(source))throw Error('Authoritative or unclassified round reached the generic graph.');}
 reference(source:object):number|undefined {
  if(this.known.has(source))return this.register(source);
  return undefined;
 }
 private numeric(value:unknown,label:string){if(value===undefined)return undefined;if(typeof value!=='number')throw Error('Unmapped projectile visual numeric read: '+label);return value;}
 private string(value:unknown,label:string){if(value===undefined)return undefined;if(typeof value!=='string')throw Error('Unmapped projectile visual string read: '+label);return value;}
 private capture(p:Source,trace:TraceSource|undefined,previous?:Snapshot):Snapshot {
  const drone=sourceRecord(p.ramDrone)?p.ramDrone:undefined,biter=sourceRecord(p.biter)?p.biter:undefined,values=previous?.values??new Float64Array(visualNumbers.length);let flags=0,present=0,slot=0;
  for(const field of visualNumbers){let value:unknown;
   if(field==='droneAngle')value=drone?.angle;else if(field==='droneBlock0')value=Array.isArray(drone?.blocks)?drone.blocks[0]:undefined;else if(field==='droneBlock1')value=Array.isArray(drone?.blocks)?drone.blocks[1]:undefined;else if(field==='droneId')value=drone?.id;else if(field==='biterAngle')value=biter?.angle;else if(field==='biterId')value=biter?.id;else value=p[field];
   const number=this.numeric(value,field);if(number!==undefined){values[slot]=number;present|=1<<slot;}slot++;
  }
  for(let slot=0;slot<visualFlags.length;slot++){const field=visualFlags[slot]!;if(field==='droneManual'?drone?.manual:p[field])flags|=1<<slot;}
  const path=previous?.path??[],points=previous?.points??[];path.length=points.length=0;
  if(p.guided&&!p.veyraDisc&&!Array.isArray(p.path))throw Error('Unmapped guided projectile path.');
  if(p.path!==undefined){if(!Array.isArray(p.path))throw Error('Unmapped projectile path.');for(const q of p.path){if(!sourceRecord(q)||typeof q.x!=='number'||typeof q.y!=='number')throw Error('Unmapped projectile path point.');path.push(q.x,q.y);}}
  if(trace)for(const q of trace.points)points.push(q.t,q.x,q.y,q.vx,q.vy);
  const kind=this.string(p.kind,'kind'),color=this.string(p.color,'color'),time=trace?.time??-1,end=trace?.end??0;
  if(previous){previous.present=present;previous.flags=flags;previous.kind=kind;previous.color=color;previous.time=time;previous.end=end;return previous;}
  return{values,present,flags,kind,color,path,points,time,end};
 }
 finish(externalReferences:ReadonlyMap<number,number>){
  const needed=new Set([...this.active,...this.terminal,...this.drones,...this.biters,...externalReferences.keys()]),keys=[...needed],count=keys.length;let pointValues=0,pathValues=0;
  for(const key of keys){const entry=this.entries.get(key);if(!entry)throw Error('Missing projectile visual key.');const p=entry.source;
   if(entry.sourceGeneration===(p._gen??p._impactId))entry.snapshot=this.capture(p,this.traces.get(entry.key),entry.snapshot);
   if(!entry.snapshot)throw Error('Missing retained projectile visual generation.');pointValues+=entry.snapshot.points.length;pathValues+=entry.snapshot.path.length;
  }
  const specs=[['keys',count],['active',this.active.length],['terminal',this.terminal.length],['drones',this.drones.length],['biters',this.biters.length],['numbers',count*visualNumbers.length],['traces',count*4],['points',pointValues],['paths',count*2],['pathPoints',pathValues]].map(([name,length])=>({name:name as string,kind:'f64' as const,length:length as number}));
  const lease=this.arena.acquire([...specs,{name:'present',kind:'u32',length:count},{name:'flags',kind:'u32',length:count}]);
  const f64=(name:string)=>lease.views.get(name) as Float64Array,numbers=f64('numbers'),present=lease.views.get('present') as Uint32Array,flags=lease.views.get('flags') as Uint32Array,traces=f64('traces'),paths=f64('paths'),points=f64('points'),pathPoints=f64('pathPoints');
  const kinds:(string|undefined)[]=[],colors:(string|undefined)[]=[];let pointOffset=0,pathOffset=0;present.fill(0);flags.fill(0);
  for(let i=0;i<count;i++){
   const row=this.entries.get(keys[i]!)!.snapshot!;
   for(let slot=0;slot<visualNumbers.length;slot++)if(row.present&(1<<slot)){present[i]=(present[i]||0)|(1<<slot);numbers[i*visualNumbers.length+slot]=row.values[slot]!;}
   flags[i]=row.flags;kinds.push(row.kind);colors.push(row.color);
   paths[i*2]=pathOffset/2;paths[i*2+1]=row.path.length/2;pathPoints.set(row.path,pathOffset);pathOffset+=row.path.length;
   traces[i*4]=pointOffset/5;traces[i*4+1]=row.points.length/5;traces[i*4+2]=row.time;traces[i*4+3]=row.end;points.set(row.points,pointOffset);pointOffset+=row.points.length;
  }
  for(const key of this.entries.keys())if(!needed.has(key))this.entries.delete(key);
  f64('keys').set(keys);f64('active').set(this.active);f64('terminal').set(this.terminal);f64('drones').set(this.drones);f64('biters').set(this.biters);
  const packet:VisualPacket={version:'projectile-visual-v1',generation:this.generation,frame:this.frame,time:this.time,arena:{buffer:lease.buffer,release:lease.release,layout:lease.layout},keys:f64('keys'),active:f64('active'),terminal:f64('terminal'),drones:f64('drones'),biters:f64('biters'),numbers,present,flags,kinds,colors,traces,points,paths,pathPoints};
  return{packet,transfer:[lease.buffer]};
 }
 reset(){this.arena.reset();this.identities=new WeakMap();this.entries.clear();this.next=1;this.frame=0;this.generation++;this.active=[];this.terminal=[];this.traces.clear();this.known=new WeakSet();this.drones=[];this.biters=[];}
}
