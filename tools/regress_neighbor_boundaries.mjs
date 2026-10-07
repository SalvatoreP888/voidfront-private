// Exact physical steering decisions at the conservative circle's boundaries,
// checked against the independent pre-optimization VF-045 neighbor oracle.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {makeNeighborReference} from './fixtures/vf045-kernels.mjs';
const require=createRequire(import.meta.url),{SteeringKernel}=require('../modular/js/09-performance-core.js');
const systemOf=s=>s.systemId,reference=makeNeighborReference(systemOf),kernel=new SteeringKernel(systemOf),group={};
const padding=Array.from({length:510},(_,id)=>({id:id+10,x:0,y:0,r:6,alive:false,transit:null,warp:0}));
const grid={builds:1,inserts:0,active:[[]]};let checks=0;
const ulp=(x,direction)=>{const bytes=new ArrayBuffer(8),f=new Float64Array(bytes),u=new BigUint64Array(bytes);f[0]=x;if(x===0)return direction>0?Number.MIN_VALUE:-Number.MIN_VALUE;u[0]+=BigInt((x>0?1:-1)*direction);return f[0];};
for(const origin of [0,72000])for(const sr of [0,5.5,19.9,20,80,420])for(const radius of [0,5.5,19.9,20,80,420])for(const tactical of [false,true])for(const fighter of [false,true])for(const battle of [false,true]){
 const small=sr<20,pad=fighter?(battle?70:26):small&&battle?50:24;
 const safe=sr+radius+pad,reach=Math.max(small?240:0,safe+180)+1;
 const s={id:1,x:origin,y:origin?42000:0,vx:180,vy:-20,r:sr,px:origin,py:origin?42000:0,pvx:180,pvy:-20,alive:true,transit:null,warp:0,battle,group,systemId:1,team:0,factionKey:'imperium'};
 const peer={...s,id:2,r:radius,team:1,vx:-180,vy:20,px:72400,py:42100,pvx:-180,pvy:20};
 for(const boundary of [safe,safe+180,240,sr+radius+22,radius+170,reach])for(const radial of [ulp(boundary,-1),boundary,ulp(boundary,1)])for(const angle of [0,Math.PI/4,Math.PI/2,Math.PI*.73]){
  peer.x=s.x+Math.cos(angle)*radial;peer.y=s.y+Math.sin(angle)*radial;
  grid.active[0]=[s,peer,...padding];grid.builds++;kernel.begin(grid);
  const expected=reference(s,grid.active[0],small,fighter,tactical,pad,100,-70,Math.hypot(100,-70)),actual=kernel.calculate(s,grid.active,pad,small,fighter,tactical,100,-70,Math.hypot(100,-70));
  assert.ok(actual,'Boundary fixture unexpectedly fell back');for(let i=0;i<8;i++)assert.ok(Object.is(expected[i],actual[i]),JSON.stringify({sr,radius,tactical,fighter,battle,boundary,radial,angle,i,expected,actual:[...actual]}));
  kernel.end();checks++;
 }
}
assert.equal(kernel.stats().invalidations,0);
console.log(`PASS ${checks} ordered steering cases at separation/prediction/cohesion/hostile avoidance/hypot/culling boundaries ± one Float64 ULP`);
