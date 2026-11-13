'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
function load(file){
 let trace=null,linear;const native=WebAssembly;
 class Instance {constructor(module,imports){const instance=new native.Instance(module,imports),exports={...instance.exports},scan=exports.ct_scan;linear=exports.memory;exports.ct_scan=(...args)=>{const [at,n,,,,,out]=args;const input=Buffer.from(exports.memory.buffer,at,n*56).slice(),parameters=Buffer.from(new Float64Array(args).buffer);const winner=scan(...args);trace={parameters,input,winner,output:Buffer.from(exports.memory.buffer,out,24).slice()};return winner;};return{exports};}}
 const wasm=Object.assign(Object.create(native),{Instance}),C=new Function('module','WebAssembly',fs.readFileSync(file,'utf8')+';return module.exports;')({exports:{}},wasm);
 assert.equal(C.kernels().engine,'rust-wasm');return{C,clear:()=>{trace=null;},trace:()=>trace,grow:()=>linear.grow(1)};
}
const modules=['baseline','element-index'].map(n=>load('_scratch/vf085/prototype/'+n+'.cjs')),fields=modules.map(m=>new m.C.ThreatField());
let seed=85085;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),reads=[];
const rounds=Array.from({length:4096},(_,i)=>({x:4000+(random()-.5)*2200,y:4000+(random()-.5)*2200,vx:(random()-.5)*1200,vy:(random()-.5)*1200,r:1+random()*4,blastRadius:random()*50,damage:random()*400,team:i%2,source:i,age:random(),maxAge:2+random()*3}));
let gx=rounds[0].x;Object.defineProperty(rounds[0],'x',{enumerable:true,get(){reads.push('p.x');return gx;}});
const ship={id:90000,x:4000,y:4000,vx:0,vy:0,r:6,team:0,d:{hp:90}};
let radius=6;Object.defineProperty(ship,'r',{enumerable:true,get(){reads.push('s.r');return radius;}});
const rebuild=()=>fields.forEach(f=>f.build(rounds));rebuild();let cases=0,scans=0,bytes=0;
function compare(){const results=modules.map((m,i)=>{m.clear();reads.length=0;const result=fields[i].nearest(ship,130);return{result,trace:m.trace(),reads:[...reads]};});assert.deepEqual(results[1].trace,results[0].trace,'Pinned WASM arguments, every input byte, winner and output bytes match.');assert.deepEqual(results[1].reads,results[0].reads,'All source getter reads stay in order.');assert.deepEqual(results[1].result,results[0].result);for(const k of ['serial','candidates','queryHits','queryMisses','builds','radius'])assert.equal(fields[1][k],fields[0][k]);cases++;if(results[0].trace){scans++;bytes+=results[0].trace.input.length;}}
for(let i=0;i<1400;i++){
 ship.x=4000+i%24;ship.y=4000+(i>>4)%24;ship.team=i%2;ship.vx=(i%7-3)*5;ship.vy=(i%11-5)*3;radius=6+i%3;gx=4000+i%100;
 const p=rounds[1+i%4095];p.vx=(i%400)-200;p.vy=(i%300)-150;p.age=(i%20)/10;p.damage=[0,-0,NaN,Infinity,1/3,500][i%6];p._gone=i%17===0;p._intercepted=i%19===0;p.team=i%3;
 if(i%37===0)rebuild();compare();
 if(i===700){fields.forEach(f=>f.clear());rebuild();}
}
ship.team=0;ship.x=ship.y=4000;ship.vx=ship.vy=0;radius=6;
const growth=Array.from({length:12000},(_,i)=>({x:4000,y:3600,vx:0,vy:500,r:2,damage:300,team:1,source:i,age:0,maxAge:3}));fields.forEach(f=>f.build(growth));compare();assert(modules.every(m=>m.C.kernels().arenaGrows>0));modules.forEach(m=>m.grow());compare();
assert(scans>1000);assert(modules.every(m=>m.C.kernels().fallbacks===0));assert.deepEqual(modules[1].C.kernels(),modules[0].C.kernels());
const report={complete:true,cases,scans,inputBytesCompared:bytes,inputAndOutputBytesExact:true,getterReadOrderExact:true,arenaGrowth:true,explicitMemoryGrowth:true,kernelCounters:modules.map(m=>m.C.kernels())};fs.writeFileSync('_scratch/vf085/prototype/differential.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
