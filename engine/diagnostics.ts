/** Bounded optional instrumentation; disabled production path is one branch. */
export class Diagnostics {
 enabled=false;
 private readonly rings=new Map<string,{data:Float64Array;cursor:number;count:number;total:number}>();
 readonly capacity:number;
 constructor(capacity=4096){
  if(!Number.isSafeInteger(capacity)||capacity<1)throw Error('Diagnostics capacity must be a positive integer.');
  this.capacity=capacity;
 }
 enable(on=true){this.enabled=on;if(on)this.rings.clear();return on;}
 record(name:string,value:number){
  if(!this.enabled||!Number.isFinite(value))return;
  let ring=this.rings.get(name);if(!ring){ring={data:new Float64Array(this.capacity),cursor:0,count:0,total:0};this.rings.set(name,ring);}
  ring.data[ring.cursor]=value;ring.cursor=(ring.cursor+1)%this.capacity;ring.count++;ring.total+=value;
 }
 snapshot(){return Object.fromEntries([...this.rings].map(([name,r])=>{const count=Math.min(r.count,this.capacity),values=Array.from(r.data.subarray(0,count)).sort((a,b)=>a-b),at=(p:number)=>values[Math.min(count-1,Math.ceil(count*p)-1)]??null;return[name,{count:r.count,retained:count,mean:r.total/r.count,p50:at(.5),p95:at(.95),p99:at(.99),max:values.at(-1)??null}];}));}
 drain(){const result=Object.fromEntries([...this.rings].map(([name,r])=>{const count=Math.min(r.count,this.capacity),values:number[]=[];for(let i=0;i<count;i++)values.push(r.data[(r.cursor-count+i+this.capacity)%this.capacity] as number);return[name,{values,count:r.count,truncated:r.count>this.capacity}];}));this.rings.clear();return result;}
}
