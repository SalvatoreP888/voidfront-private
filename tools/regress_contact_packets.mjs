// Independent frozen VF-056 WASM packet oracle. Compare every live actor word,
// every resumable header word and ordered grids, not just final positions. The
// candidate is the kernel bytes the standalone core actually ships.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const require=createRequire(import.meta.url),temp=fs.mkdtempSync(path.join(os.tmpdir(),'vf-contact-packet-'));
// The reference stays the frozen vf056 AssemblyScript module; the candidate is the
// kernel that actually ships, read out of the standalone core rather than a build
// directory, so this suite cannot pass on bytes nobody downloads.
const reference=new URL('./fixtures/vf056-steering-kernel.ts',import.meta.url),candidate=new URL('../modular/js/09-performance-core.js',import.meta.url);
assert.equal(crypto.createHash('sha256').update(fs.readFileSync(reference)).digest('hex'),'c478ae55594451a3a20980754d8d8e1be570614694f08b553e981dc160bc7e8e','Frozen oracle source changed');
// Both modules get one import object: the reference asks for the browser hypot as
// `hypot`, the Rust kernel as `exactHypot` (so LLVM cannot substitute its own
// expansion), and only the Rust kernel declares the host trap. Undeclared
// properties are ignored by instantiation.
const imports={vf:{hypot:Math.hypot,exactHypot:Math.hypot},env:{abort(){throw Error('Rust kernel rejected its input');}}};
let checks=0,resumes=0,values=0,seed=79321;
const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
try{
 const modules=[];
 const referenceOut=path.join(temp,'reference.wasm');
 execFileSync(process.execPath,[require.resolve('assemblyscript/bin/asc.js'),fileURLToPath(reference),'--runtime','stub','--optimize','--noAssert','--outFile',referenceOut],{stdio:'pipe'});
 modules.push(new WebAssembly.Module(fs.readFileSync(referenceOut)));
 const embedded=/const STEERING_WASM=new Uint8Array\(\[([\d,]+)\]\)/.exec(fs.readFileSync(candidate,'utf8'));
 if(!embedded)throw Error('Shipped Rust kernel bytes not found in modular/js/09-performance-core.js');
 modules.push(new WebAssembly.Module(Uint8Array.from(embedded[1].split(',').map(Number))));
 const capacity=512,hashCapacity=capacity*4,base=65792,indices=base+capacity*128,nextN=indices+capacity*4,nextS=nextN+capacity*4,gridN=nextS+capacity*4,gridS=gridN+hashCapacity*12,statics=gridS+hashCapacity*12,local=statics+64*8,output=65536;
 const create=()=>{const instance=new WebAssembly.Instance(modules.shift(),imports),memory=instance.exports.memory;memory.grow(Math.ceil((local+capacity*4)/65536)-memory.buffer.byteLength/65536);return{instance,memory,actors:new Float64Array(memory.buffer,base,capacity*16),header:new Float64Array(memory.buffer,output,24),list:new Int32Array(memory.buffer,indices,capacity),grid:new Int32Array(memory.buffer,nextN,(statics-nextN)/4)};};
 const a=create(),b=create();
 const equal=(scene,phase)=>{for(const [field,left,right]of [['actors',a.actors,b.actors],['header',a.header,b.header],['grid',a.grid,b.grid]])for(let i=0;i<left.length;i++){values++;assert.ok(Object.is(left[i],right[i]),JSON.stringify({scene,phase,field,i,reference:left[i],candidate:right[i]}));}};
 const call=(packet,count,resume)=>packet.instance.exports.contacts(base,indices,count,nextN,nextS,gridN,gridS,hashCapacity,144000,84000,420,output,resume,statics);
 // Sparse/dense mixes, dead/transit actors, reversed IDs, duplicate actor
 // aliases, singular vectors, rectangle exits and static obstruction returns.
 for(let scene=0;scene<30;scene++){
  const count=scene===0?0:scene===1?1:scene%3===0?512:64;
  a.actors.fill(0);a.header.fill(0);a.list.fill(0);a.grid.fill(0);
  const staticWords=new Float64Array(a.memory.buffer,statics,64);staticWords.fill(0);
  staticWords.set([72000,42000,30,199,200,116,116,0]);
  for(let i=0;i<count;i++){
   const k=i*16,r=[6,19.99,20,32,75,180,420][(i+scene)%7],x=72000+(scene===4?0:Math.floor(rnd()*12)*64+(rnd()-.5)*20),y=42000+(scene===4?0:Math.floor(rnd()*10)*64+(rnd()-.5)*20);
   a.list[i]=scene%5===0&&i%11===10?i-1:i;
   a.actors.set([x,y,(rnd()-.5)*80,(rnd()-.5)*80,r,scene%2?count-i:i+1,1/(.5+rnd()*180),i%37===36?0:1,i%53===52?1:0,x-1024,x+1024,y-1024,y+1024,1,0,0],k);
   if(scene%7===0){a.actors[k+9]=x;a.actors[k+10]=x;a.actors[k+11]=y;a.actors[k+12]=y;}
   if(scene%11===0){a.actors[k+14]=local+i*4;a.actors[k+15]=1;new Int32Array(a.memory.buffer,local,capacity)[i]=0;}
  }
  // Copy only data memory, never the independent compiled functions.
  new Uint8Array(b.memory.buffer,output).set(new Uint8Array(a.memory.buffer,output));
  call(a,count,false);call(b,count,false);equal(scene,'first');
  let iteration=0;
  while(a.header[11]===0){
   assert.ok(iteration++<count*count*3+1,'Contact resumptions did not finish');
   const owner=a.header[9],other=a.header[10];assert.ok(owner>=0&&other>=0,'Native returned without a blocked pair');
   // Emulate an authoritative host fallback mutation before re-entering the
   // native stage. Identical external changes must preserve resume state.
   for(const packet of [a,b])for(const index of [owner,other]){const k=index*16;packet.actors[k]+=index===owner?-460:460;packet.actors[k+1]+=index===owner?-410:410;packet.actors[k+9]=0;packet.actors[k+10]=144000;packet.actors[k+11]=0;packet.actors[k+12]=84000;packet.actors[k+14]=0;packet.actors[k+15]=0;}
   // Stress caller-retained diagnostic counters at the Float64 precision
   // cliff and fractional/negative inputs. Optimized grouping must either be
   // provably exact or keep the original increment path.
   if(iteration===1&&scene>=10){const value=[2**53-2,2**53,2**53+2,-.5,.5,Infinity][scene%6];for(const packet of [a,b]){packet.header[14]=value;packet.header[18]=value;packet.header[19]=value;packet.header[20]=value;}}
   call(a,count,true);call(b,count,true);equal(scene,'resume '+iteration);resumes++;
  }
  checks++;
 }
 console.log(`PASS ${checks} independent frozen contact packets, ${resumes} host resumptions, ${values} exact actor/header/grid values; aliases, boundaries, statics, singular pairs and counters near 2^53`);
}finally{fs.rmSync(temp,{recursive:true,force:true});}
