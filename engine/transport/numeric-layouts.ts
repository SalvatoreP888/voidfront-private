/** Numeric record layouts belong to the transport generation. Values and
 * presence stay per record; names/codes are shared by records of one shape. */
export interface NumericLayout {
 readonly id:number;
 readonly keys:readonly string[];
 readonly codes:readonly number[];
 readonly fields:ReadonlySet<string>;
}
export interface NumericLane {
 readonly layout:NumericLayout;
 readonly values:Float64Array;
 readonly kinds:Uint8Array;
 other?:unknown[];
}
export interface NumericRecord {readonly blocks:readonly NumericLane[];readonly fields:ReadonlySet<string>}
export class NumericLayouts {
 private readonly layouts=new Map<string,NumericLayout>();
 private readonly records=new Map<string,{layouts:NumericLayout[];fields:ReadonlySet<string>}>();
 private definitions:[number,number[]][]=[];
 create(source:Record<string,unknown>,properties:readonly string[],code:(key:string)=>number,ignored:ReadonlySet<string>):NumericRecord|undefined {
  const keys:string[]=[];
  for(const key of properties)if(!ignored.has(key)&&Object.hasOwn(source,key)&&typeof source[key]==='number')keys.push(key);
  if(!keys.length)return;
  const signature=JSON.stringify(keys);let record=this.records.get(signature);
  if(!record){
   const layouts:NumericLayout[]=[];
   for(let offset=0;offset<keys.length;offset+=32){const block=keys.slice(offset,offset+32),shape=JSON.stringify(block);let layout=this.layouts.get(shape);if(!layout){const codes=block.map(code);layout={id:this.layouts.size+1,keys:block,codes,fields:new Set(block)};this.layouts.set(shape,layout);this.definitions.push([layout.id,[...codes]]);}layouts.push(layout);}
   record={layouts,fields:new Set(keys)};this.records.set(signature,record);
  }
  return{blocks:record.layouts.map(layout=>({layout,values:new Float64Array(layout.keys.length),kinds:new Uint8Array(layout.keys.length)})),fields:record.fields};
 }
 take():[number,number[]][]{const definitions=this.definitions;this.definitions=[];return definitions;}
 reset():void {this.layouts.clear();this.records.clear();this.definitions=[];}
 get size():number {return this.layouts.size;}
}
