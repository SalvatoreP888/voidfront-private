export interface TracePoint {t:number;x:number;y:number;vx:number;vy:number}
export interface TraceSample {time:number;end:number;points:readonly TracePoint[]}
export interface TraceTerminal {round:object;row:TraceSample}
export interface TraceFrame {time:number;rows:readonly (readonly [object,TraceSample])[];terminal:readonly TraceTerminal[]}
export interface PackedSample {time:number;end:number;count:number;points:Float64Array}
export interface PackedFrame {format:'trace-f64-v1';time:number;rows:[object,PackedSample][];terminal:{round:object;row:PackedSample}[]}
interface Active {row:PackedSample;pair:[object,PackedSample];seen:number}
interface Terminal {row:PackedSample;view:{round:object;row:PackedSample};seen:number}
/** Owns copies of presentation samples only. Storage is never authoritative
 * and never transferred directly. Unused scratch is quarantined for one encode
 * before reuse; pool limits evict scratch, never physical samples or actors. */
export class TrajectoryFrameWriter {
 private active=new Map<object,Active>();
 private terminals=new Map<TraceTerminal,Terminal>();
 private readonly bins=new Map<number,Float64Array[]>();
 private retired:Float64Array[]=[];
 private pooledBytes=0;
 private serial=0;
 private readonly output:PackedFrame={format:'trace-f64-v1',time:-1,rows:[],terminal:[]};
 private take(count:number):Float64Array {
  const size=2**Math.ceil(Math.log2(Math.max(1,count*5))),bin=this.bins.get(size),array=bin?.pop();
  if(array){this.pooledBytes-=array.byteLength;return array;}return new Float64Array(size);
 }
 private promote():void {
  for(const array of this.retired){if(this.pooledBytes+array.byteLength>4*1024*1024)continue;let bin=this.bins.get(array.length);if(!bin){bin=[];this.bins.set(array.length,bin);}bin.push(array);this.pooledBytes+=array.byteLength;}
  this.retired.length=0;
 }
 private create(source:TraceSample):PackedSample {return{time:source.time,end:source.end,count:0,points:this.take(source.points.length)};}
 private copy(source:TraceSample,target:PackedSample):void {
  if(target.points.length<source.points.length*5){this.retired.push(target.points);target.points=this.take(source.points.length);}
  target.time=source.time;target.end=source.end;target.count=source.points.length;
  for(let i=0;i<source.points.length;i++){const p=source.points[i] as TracePoint,offset=i*5;target.points[offset]=p.t;target.points[offset+1]=p.x;target.points[offset+2]=p.y;target.points[offset+3]=p.vx;target.points[offset+4]=p.vy;}
 }
 write(source:TraceFrame):PackedFrame {
  this.promote();const serial=++this.serial,out=this.output;out.time=source.time;out.rows.length=source.rows.length;
  for(let i=0;i<source.rows.length;i++){
   const [owner,sample]=source.rows[i] as readonly [object,TraceSample];let entry=this.active.get(owner);
   if(!entry){const row=this.create(sample);entry={row,pair:[owner,row],seen:serial};this.active.set(owner,entry);}
   entry.seen=serial;this.copy(sample,entry.row);out.rows[i]=entry.pair;
  }
  out.terminal.length=source.terminal.length;
  for(let i=0;i<source.terminal.length;i++){
   const terminal=source.terminal[i] as TraceTerminal;let entry=this.terminals.get(terminal);
   if(!entry){const row=this.create(terminal.row);entry={row,view:{round:terminal.round,row},seen:serial};this.terminals.set(terminal,entry);}
   entry.seen=serial;this.copy(terminal.row,entry.row);out.terminal[i]=entry.view;
  }
  for(const [owner,entry]of this.active)if(entry.seen!==serial){this.active.delete(owner);this.retired.push(entry.row.points);}
  for(const [source,entry]of this.terminals)if(entry.seen!==serial){this.terminals.delete(source);this.retired.push(entry.row.points);}
  return out;
 }
 reset():void {this.active.clear();this.terminals.clear();this.bins.clear();this.retired=[];this.pooledBytes=0;this.serial=0;this.output.time=-1;this.output.rows.length=0;this.output.terminal.length=0;}
 status(){return{active:this.active.size,terminal:this.terminals.size,pooledBytes:this.pooledBytes,quarantined:this.retired.length};}
}
