import type {PublicationSource} from '../simulation/facade';
type RecordView=Record<string,unknown>;
const record=(value:unknown):value is RecordView=>!!value&&typeof value==='object'&&!Array.isArray(value)&&!ArrayBuffer.isView(value);
function assign(target:RecordView,source:RecordView){
 for(const key of Object.keys(target))if(!Object.hasOwn(source,key))delete target[key];
 for(const key of Object.keys(source))target[key]=source[key];
 return target;
}
function list(target:unknown[],source:unknown[]){target.length=source.length;for(let i=0;i<source.length;i++)target[i]=source[i];return target;}
/** Owns only publication containers. Actor, material and event references stay
 * authoritative inputs until encoding copies them into transport storage. No
 * captured source container is changed, retained as scratch, or transferred. */
export class PublicationCache {
 private root:RecordView={};
 private records=new Map<string,RecordView>();
 private arrays=new Map<string,unknown[]>();
 private pairs=new Map<string,WeakMap<object,{frame:number;value:unknown[]}>>();
 private pairFrame=0;
 record(name:string,source:RecordView):RecordView {
  let target=this.records.get(name);if(!target){target={};this.records.set(name,target);}
  return assign(target,source);
 }
 private array(name:string,source:unknown[]):unknown[]{
  let target=this.arrays.get(name);if(!target){target=[];this.arrays.set(name,target);}
  return list(target,source);
 }
 private pairList(name:string,source:unknown[]):unknown[]{
  let pairs=this.pairs.get(name);if(!pairs){pairs=new WeakMap();this.pairs.set(name,pairs);}
  const target=this.array(name,source),frame=++this.pairFrame;
  for(let i=0;i<source.length;i++){
   const row=source[i];if(!Array.isArray(row)||!row[0]||typeof row[0]!=='object')continue;
   const owner=row[0] as object;let entry=pairs.get(owner);
   if(!entry){entry={frame:0,value:[]};pairs.set(owner,entry);}
   // One mount can appear more than once in a source list. A second sample
   // must not overwrite the first cached pair within this publication.
   if(entry.frame===frame)target[i]=list([],row);
   else{entry.frame=frame;target[i]=list(entry.value,row);}
  }
  return target;
 }
 publish(source:PublicationSource):PublicationSource {
  assign(this.root,source);
  for(const name of ['networks','drives','events','committed'])if(Array.isArray(source[name]))this.root[name]=this.array(name,source[name]);
  for(const name of ['mounts','beams'])if(Array.isArray(source[name]))this.root[name]=this.pairList(name,source[name]);
  for(const name of ['studio','fleetWarfare'])if(record(source[name]))this.root[name]=this.record(name,source[name]);
  const runtime=this.record('runtime',source.runtime as RecordView);this.root.runtime=runtime;
  if(record(runtime.battleView)){
   const view=this.record('battleView',runtime.battleView);runtime.battleView=view;
   if(Array.isArray(view.selected))view.selected=this.array('selected',view.selected);
  }
  if(record(runtime.rules)){
   const rules=this.record('rules',runtime.rules);runtime.rules=rules;
   for(const key of Object.keys(rules)){
    if(Array.isArray(rules[key]))rules[key]=this.array('rules.'+key,rules[key]);
    else if(record(rules[key]))rules[key]=this.record('rules.'+key,rules[key]);
   }
  }
  return this.root as PublicationSource;
 }
 reset():void {this.root={};this.records.clear();this.arrays.clear();this.pairs.clear();this.pairFrame=0;}
}
