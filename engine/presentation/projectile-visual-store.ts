import {bindNumericArena} from './numeric-arena';
import {visualNumbers,visualFlags,type VisualPacket,type VisualRow} from './projectile-visual-schema';
type Row=VisualRow&{visualKey:number;pathCount:number};
interface Entry {data:Row;view:Readonly<Row>;interpolated:Row;sample:Readonly<Row>;index:number}
const DT=1/60,clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const visibleNumbers=visualNumbers.slice(0,10);
const keys=new Set<string>([...visibleNumbers,...visualFlags.filter(k=>k!=='droneManual'),'kind','color','ramDrone','biter','visualKey','pathCount']);
/** Publication-only writes. Checked mode makes unported consumer reads fail. */
export class ProjectileVisualStore {
 private entries=new Map<number,Entry>();private packet:VisualPacket|undefined;private generation=0;private frame=0;
 private active:readonly Readonly<Row>[]=[];private terminal:readonly Readonly<Row>[]=[];private droneRows:readonly Readonly<Row>[]=[];private biterRows:readonly Readonly<Row>[]=[];
 readonly consumer=Object.freeze({live:()=>this.live(),count:()=>this.count(),drones:()=>this.drones(),biters:()=>this.biters(),path:(key:number)=>this.path(key),sample:(key:number,fraction:number)=>this.sample(key,fraction),linear:(key:number,fraction:number)=>this.linear(key,fraction),terminals:(fraction:number)=>this.terminals(fraction),status:()=>this.status()});
 constructor(private checked=true){}
 private readonly(data:Row):Readonly<Row>{if(!this.checked)return data;return new Proxy(data,{get:(target,key,receiver)=>{if(this.checked&&typeof key==='string'&&!keys.has(key)&&!['toJSON','constructor','toString'].includes(key))throw Error('Unmigrated projectile visual read: '+key);return Reflect.get(target,key,receiver);},set(){throw Error('Projectile views are readonly.');},deleteProperty(){throw Error('Projectile views are readonly.');},defineProperty(){throw Error('Projectile views are readonly.');}});}
 begin(packet:VisualPacket){
  if(packet.version!=='projectile-visual-v1')throw Error('Unknown projectile visual packet.');
  if(packet.generation!==this.generation){if(packet.frame!==1)throw Error('Missing first projectile visual frame.');this.reset();this.generation=packet.generation;}
  if(packet.frame!==this.frame+1)throw Error('Out-of-order projectile visual frame.');
  const required=new Map<string,string>(['keys','active','terminal','drones','biters','numbers','traces','points','paths','pathPoints'].map(name=>[name,'f64']));required.set('present','u32');required.set('flags','u32');
  if(packet.arena.layout.lanes.length!==required.size||packet.arena.layout.lanes.some(lane=>required.get(lane.name)!==lane.kind))throw Error('Projectile visual arena lane set differs.');
  const lanes=bindNumericArena(packet.arena.buffer,packet.arena.layout);for(const [name,lane]of lanes){const actual=(packet as unknown as Record<string,unknown>)[name];if(!(required.get(name)==='f64'?actual instanceof Float64Array:actual instanceof Uint32Array)||!ArrayBuffer.isView(actual)||actual.buffer!==packet.arena.buffer||actual.byteOffset!==lane.byteOffset||actual.byteLength!==lane.byteLength)throw Error('Projectile visual arena aliases differ.');}
  const n=packet.keys.length;
  if(packet.numbers.length!==n*visualNumbers.length||packet.present.length!==n||packet.flags.length!==n||packet.kinds.length!==n||packet.colors.length!==n||packet.traces.length!==n*4||packet.paths.length!==n*2||packet.points.length%5||packet.pathPoints.length%2)throw Error('Invalid projectile visual columns.');
  const seen=new Set<number>();
  for(let index=0;index<n;index++){
   const key=packet.keys[index]!;if(!Number.isSafeInteger(key)||key<1||seen.has(key))throw Error('Invalid projectile visual identity.');seen.add(key);
   const offset=packet.traces[index*4]!,count=packet.traces[index*4+1]!,pathOffset=packet.paths[index*2]!,pathCount=packet.paths[index*2+1]!;
   if(![offset,count,pathOffset,pathCount].every(v=>Number.isSafeInteger(v)&&v>=0)||(offset+count)*5>packet.points.length||(pathOffset+pathCount)*2>packet.pathPoints.length)throw Error('Invalid projectile visual span.');
   let entry=this.entries.get(key);if(!entry){const data={visualKey:key,pathCount:0},interpolated={visualKey:key,pathCount:0};entry={data,view:this.readonly(data),interpolated,sample:this.readonly(interpolated),index};this.entries.set(key,entry);}entry.index=index;
   const data=entry.data as Row&Record<string,unknown>,present=packet.present[index]!,flags=packet.flags[index]!;
   for(let slot=0;slot<visibleNumbers.length;slot++)data[visibleNumbers[slot]!]=present&(1<<slot)?packet.numbers[index*visualNumbers.length+slot]:undefined;
   for(let slot=0;slot<visualFlags.length;slot++){const name=visualFlags[slot]!;if(name!=='ramDrone'&&name!=='biter'&&name!=='droneManual')data[name]=!!(flags&(1<<slot));}
   const number=(slot:number)=>present&(1<<slot)?packet.numbers[index*visualNumbers.length+slot]:undefined;
   data.ramDrone=flags&(1<<9)?Object.freeze({angle:number(10),blocks:Object.freeze([number(11),number(12)]) as unknown as (number|undefined)[],id:number(13),manual:!!(flags&(1<<11))}):undefined;
   data.biter=flags&(1<<10)?Object.freeze({angle:number(14),id:number(15)}):undefined;
   data.kind=packet.kinds[index];data.color=packet.colors[index];data.pathCount=pathCount;
   Object.assign(entry.interpolated,data);
  }
  this.packet=packet;this.frame=packet.frame;
  const resolve=(key:number)=>{const row=this.entries.get(key);if(!row||!seen.has(key))throw Error('Unresolved projectile visual order key.');return row.view;};
  this.active=Object.freeze(Array.from(packet.active,resolve));this.terminal=Object.freeze(Array.from(packet.terminal,resolve));this.droneRows=Object.freeze(Array.from(packet.drones,resolve));this.biterRows=Object.freeze(Array.from(packet.biters,resolve));
 }
 finish(){const keep=new Set(this.packet?.keys);for(const key of this.entries.keys())if(!keep.has(key))this.entries.delete(key);}
 lookup(key:number){return this.entries.get(key)?.view;}
 live(){return this.active;}
 count(){return this.active.length;}
 drones(){return this.droneRows;}
 biters(){return this.biterRows;}
 path(key:number){const p=this.packet,e=this.entries.get(key);if(!p||!e)throw Error('Missing projectile path owner.');const offset=p.paths[e.index*2]!*2,count=p.paths[e.index*2+1]!;const read=(index:number,axis:number)=>{if(this.packet!==p)throw Error('Expired projectile path view.');if(!Number.isInteger(index)||index<0||index>=count)throw Error('Projectile path index.');return p.pathPoints[offset+index*2+axis]!;};return Object.freeze({count,x:(index:number)=>read(index,0),y:(index:number)=>read(index,1)});}
 sample(key:number,fraction:number):Readonly<Row>|null {
  const p=this.packet,e=this.entries.get(key);if(!p||!e)throw Error('Missing projectile sample owner.');const row=e.data,index=e.index*4,count=p.traces[index+1]!;
  if(!count||p.traces[index+2]!==p.time)return e.view;
  const t=clamp(fraction,0,1)*DT;if(t>p.traces[index+3]!+1e-9)return null;
  const points=p.points,offset=p.traces[index]!*5;let a=offset,b=offset+(count-1)*5;
  for(let i=1;i<count;i++){b=offset+i*5;if(points[b]!>=t)break;a=b;}
  const f=points[b]!>points[a]!?clamp((t-points[a]!)/(points[b]!-points[a]!),0,1):1,view=e.interpolated;
  view.x=points[a+1]!+(points[b+1]!-points[a+1]!)*f;view.y=points[a+2]!+(points[b+2]!-points[a+2]!)*f;
  view.vx=points[a+3]!+(points[b+3]!-points[a+3]!)*f;view.vy=points[a+4]!+(points[b+4]!-points[a+4]!)*f;
  view.age=Math.max(0,(row.age||0)-(1-fraction)*DT);return e.sample;
 }
 linear(key:number,fraction:number):Readonly<Row>{const e=this.entries.get(key);if(!e)throw Error('Missing projectile linear pose.');const p=e.data;if(!Number.isFinite((p.px as number)+(p.py as number)))return e.view;e.interpolated.vx=p.vx;e.interpolated.vy=p.vy;e.interpolated.age=p.age;e.interpolated.x=(p.px as number)+((p.x as number)-(p.px as number))*fraction;e.interpolated.y=(p.py as number)+((p.y as number)-(p.py as number))*fraction;return e.sample;}
 terminals(fraction:number){const out:Readonly<Row>[]=[];for(const row of this.terminal){const p=this.sample(row.visualKey,fraction);if(p)out.push(p);}return out;}
 reset(){this.entries.clear();this.packet=undefined;this.generation=this.frame=0;this.active=[];this.terminal=[];this.droneRows=[];this.biterRows=[];}
 status(){return{generation:this.generation,frame:this.frame,active:this.active.length,terminal:this.terminal.length,rows:this.entries.size,checked:this.checked};}
}
