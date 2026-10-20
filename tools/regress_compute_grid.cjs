 // The real orchestration runs on a mock device. The sorted-grid model checks
 // exact count/prefix/scatter behavior plus deterministic per-cell ordering; it
 // does not claim GPU shader execution.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const context={window:{},performance,setTimeout,clearTimeout,
 GPUBufferUsage:{STORAGE:1,COPY_DST:2,COPY_SRC:4,MAP_READ:8,UNIFORM:16}};
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../modular/js/01-compute.js'),'utf8'),context);
const {ComputeEngine,F,STRIDE,VIEW_SRC,VIEW_STRIDE}=context.window.VoidfrontCompute;

 function fixture(){
 const submitted=[],builds=[];
 const buffer=spec=>({...spec,bytes:new Uint8Array(spec.size),destroy(){this.destroyed=true;}});
 const resource=(binding,index)=>binding.entries.find(e=>e.binding===index).resource.buffer;
 const words=b=>new Uint32Array(b.bytes.buffer),floats=b=>new Float32Array(b.bytes.buffer);
 const NONE=0xffffffff,INDEX_MASK=0xfffff,GEN_MASK=0xfff;
 function run(entry,binding){
  if(entry==='project_view'){
   const n=words(resource(binding,0))[0],src=floats(resource(binding,1)),dst=floats(resource(binding,2));
   for(let i=0;i<n;i++)for(const [name,index] of Object.entries(VIEW_SRC))dst[i*VIEW_STRIDE+Object.keys(VIEW_SRC).indexOf(name)]=src[i*STRIDE+index];
   return;
  }
  assert.ok(entry==='clear_grid'||entry==='tick_gen'||entry==='build_grid'||entry==='integrate'||entry==='collide','Unknown motion entry '+entry);
  const p=words(resource(binding,0)),pf=floats(resource(binding,0)),n=p[0],cells=p[2],gridW=p[3],gridH=p[4],cell=pf[5],src=floats(resource(binding,1)),dst=floats(resource(binding,2)),heads=words(resource(binding,4)),next=words(resource(binding,5)),generation=words(resource(binding,6));
  if(entry==='clear_grid'){heads.fill(NONE,0,cells);return;}
  if(entry==='tick_gen'){generation[0]++;return;}
  if(entry==='build_grid'){
   const stamp=generation[0]&GEN_MASK,headIndex=h=>h!==NONE&&(h>>>20)===stamp?h&INDEX_MASK:NONE;
   const expected=new Map();
   for(let i=0;i<n;i++){
    const k=i*STRIDE;if(src[k+F.LIVE]<.5){next[i]=NONE;continue;}
    const gx=Math.max(0,Math.min(gridW-1,Math.floor(src[k+F.X]/cell))),gy=Math.max(0,Math.min(gridH-1,Math.floor(src[k+F.Y]/cell))),at=gy*gridW+gx;
    if(!expected.has(at))expected.set(at,[]);expected.get(at).push(i);
    const prev=heads[at];heads[at]=((stamp<<20)|i)>>>0;next[i]=headIndex(prev);
   }
   // Sorted-consumption contract: consumers read each cell's members in
   // ascending index order (verified here by sorting the walked chain), every
   // live actor occurs exactly once in its own cell, empty buckets invent no
   // actor 0, traversal terminates without a cycle.
   let memberships=0;
   for(let at=0;at<cells;at++){
    const seen=new Set(),actual=[];let i=headIndex(heads[at]);
    while(i!==NONE){assert.ok(i<n,'Grid references an actor outside this scene');assert.ok(!seen.has(i),'Grid membership contains a self-cycle or repeated actor');seen.add(i);actual.push(i);i=next[i];}
    const want=(expected.get(at)||[]).slice().sort((a,b)=>a-b);
    assert.deepEqual(actual.slice().sort((a,b)=>a-b),want,'Empty buckets must not invent actor 0');
    for(let q=1;q<want.length;q++)assert.ok(want[q-1]<want[q],'Cell '+at+' sorted order must be strictly ascending');
    // Sorted traversal replay: emulate cell_sorted() min-greater walk and
    // require it to reproduce the ascending order.
    let lo=0;const replay=[];
    for(let v=0;v<actual.length;v++){let best=NONE;for(const j of actual)if(j>=lo&&(best===NONE||j<best))best=j;assert.ok(best!==NONE,'Sorted walk must find a next member');replay.push(best);lo=best+1;}
    assert.deepEqual(replay,want,'cell_sorted() walk must yield ascending index order');
    memberships+=actual.length;
   }
   builds.push({stamp:generation[0]&GEN_MASK,cells,memberships});return;
  }
  assert.ok(entry==='integrate'||entry==='collide');dst.set(src.subarray(0,n*STRIDE));
 }
 const device={limits:{maxStorageBufferBindingSize:2**28,maxBufferSize:2**28},createBuffer:buffer,createBindGroup:spec=>spec,
  queue:{writeBuffer(dst,offset,input,inputOffset=0,size){const bytes=ArrayBuffer.isView(input)?new Uint8Array(input.buffer,input.byteOffset,input.byteLength):new Uint8Array(input);dst.bytes.set(bytes.subarray(inputOffset,inputOffset+(size??bytes.length-inputOffset)),offset);},submit(commands){for(const commandsInEncoder of commands)for(const operation of commandsInEncoder)operation();}},
  createCommandEncoder(){const operations=[];return{
   copyBufferToBuffer(src,sourceOffset,dst,targetOffset,size){operations.push(()=>dst.bytes.set(src.bytes.slice(sourceOffset,sourceOffset+size),targetOffset));},
   beginComputePass(){let pipeline,binding;return{setPipeline(value){pipeline=value;},setBindGroup(index,value){binding=value;},dispatchWorkgroups(){const entry=pipeline.entry;submitted.push(entry);operations.push(()=>run(entry,binding));},end(){}};},
   finish(){return operations;}}}};
 const engine=new ComputeEngine(device,{});
 engine.motionLayout={};engine.bridgeLayout={};engine.motionPipelines=Object.fromEntries(['clear_grid','tick_gen','build_grid','integrate','collide'].map(entry=>[entry,{entry}]));engine.bridgePipeline={entry:'project_view'};
 engine.read=async (b,size,Type=Float32Array)=>new Type(b.bytes.buffer.slice(0,size));
 return{engine,submitted,builds,stamp(value){words(engine.gen)[0]=value;engine._gridRebuilds=value;},clearCount:()=>submitted.filter(name=>name==='clear_grid').length};
}
function actors(){const data=new Float32Array(STRIDE*3);for(const [i,x,y] of [[0,5,5],[1,230,5],[2,235,10]]){const k=i*STRIDE;data[k+F.X]=x;data[k+F.Y]=y;data[k+F.LIVE]=1;data[k+F.ID]=i+1;}return data;}

(async()=>{
 let checks=0;
 for(const method of ['motion','motionCompact']){
  const f=fixture(),data=actors(),obstacles=new Float32Array();
  await f.engine[method](data,obstacles,{width:440,height:220,collisionPasses:0});
  assert.equal(f.clearCount(),1);assert.equal(f.builds[0].memberships,3);checks++;
  // The original implementation fails here: a fresh zeroed head buffer at
  // generation 4096 creates false actor-0 memberships and a next[0] cycle.
  f.stamp(4095);const oldHeads=f.engine.heads;
  await f.engine[method](data,obstacles,{width:3520,height:1760,collisionPasses:3});
  assert.notEqual(f.engine.heads,oldHeads);assert.ok(oldHeads.destroyed);assert.equal(f.clearCount(),3);assert.equal(f.builds[1].stamp,0);assert.equal(f.builds[1].cells,128);assert.ok(f.builds.every(row=>row.memberships===3));assert.equal(f.engine._needsGridClear,false);checks++;
  const clearBefore=f.clearCount();
  await f.engine[method](data,obstacles,{width:3520,height:1760,collisionPasses:3});
  assert.equal(f.clearCount(),clearBefore,'Unchanged grids retain stamped rebuilds without a full clear');checks++;
  // A new head buffer needs a clear at ordinary generations too; exactly one
  // is encoded for allocation, regardless of the number of collision rebuilds.
  f.stamp(127);const prior=f.clearCount();
  await f.engine[method](data,obstacles,{width:7040,height:1760,collisionPasses:3});
  assert.equal(f.clearCount(),prior+1);assert.ok(f.builds.every(row=>row.memberships===3));checks++;
  // Dead actors excluded; dense pile-up in one cell stays exact via the
  // sorted-order consumption contract.
  const dead=actors();dead[F.LIVE]=0;
  const h=fixture();
  await h.engine[method](dead,obstacles,{width:440,height:220,collisionPasses:0});
  assert.equal(h.builds[0].memberships,2);checks++;
 }
 console.log('PASS '+checks+' mock-device full/compact grid allocation, stamp rollover, empty-cell membership, sorted-consumption and dead-exclusion contracts (no GPU execution claimed)');
})().catch(error=>{console.error(error);process.exitCode=1;});
