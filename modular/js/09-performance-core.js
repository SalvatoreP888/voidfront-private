/* Ordered Float64 CPU steering kernel; all caches are disposable. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFPerformanceCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 // BEGIN GENERATED STEERING WASM
 // Source SHA-256: 10b8cbe3f495d56eec873d2e1a9cf823db222224e3c8fe0eef5f4a2e6826f6c0; AssemblyScript 0.28.20; fastMath disabled.
 const STEERING_WASM=new Uint8Array([0,97,115,109,1,0,0,0,1,24,2,96,14,127,127,127,127,124,127,127,127,127,127,124,124,124,127,0,96,2,124,124,1,124,2,12,1,2,118,102,5,104,121,112,111,116,0,1,3,2,1,0,5,3,1,0,0,7,22,2,9,110,101,105,103,104,98,111,114,115,0,1,6,109,101,109,111,114,121,2,0,10,201,8,1,198,8,2,23,124,5,127,32,0,32,3,65,7,116,106,34,38,43,3,0,33,28,32,38,43,3,8,33,27,32,38,43,3,16,33,26,32,38,43,3,24,33,25,32,38,43,3,32,33,24,32,38,43,3,72,33,33,32,38,43,3,80,33,23,32,38,43,3,88,33,22,3,64,32,2,32,41,74,4,64,32,0,32,1,32,41,65,2,116,106,40,2,0,34,38,65,7,116,106,33,39,2,64,32,3,32,38,70,4,127,65,1,5,32,39,43,3,96,68,0,0,0,0,0,0,0,0,97,11,4,127,65,1,5,32,39,43,3,104,68,0,0,0,0,0,0,0,0,98,11,13,0,32,24,32,39,43,3,32,34,21,160,34,16,32,4,160,34,20,68,0,0,0,0,0,128,102,64,160,68,0,0,0,0,0,0,110,64,68,0,0,0,0,0,0,0,0,32,5,27,165,68,0,0,0,0,0,0,240,63,160,34,15,32,27,32,39,43,3,8,161,34,35,153,34,18,99,32,28,32,39,43,3,0,161,34,34,153,34,17,32,15,100,114,13,0,65,1,32,40,32,16,68,0,0,0,0,0,0,54,64,160,34,16,68,0,0,0,0,0,0,240,63,160,34,15,32,18,102,65,0,65,0,32,15,32,17,102,32,40,65,1,32,8,27,27,27,4,127,32,34,32,35,16,0,32,16,99,5,65,0,11,27,33,40,32,39,43,3,112,68,0,0,0,0,0,0,0,0,100,13,0,32,34,32,34,162,32,35,32,35,162,160,34,19,32,20,32,20,162,99,4,64,32,20,68,154,153,153,153,153,153,185,63,32,19,159,34,15,32,15,68,0,0,0,0,0,0,0,0,97,27,34,16,161,32,20,163,33,15,32,36,32,34,32,16,163,32,15,162,160,33,36,32,14,32,35,32,16,163,32,15,162,160,33,14,11,32,19,32,20,68,0,0,0,0,0,128,102,64,160,34,15,32,15,162,99,4,64,32,26,32,39,43,3,16,161,34,17,32,17,162,32,25,32,39,43,3,24,161,34,16,32,16,162,160,34,15,68,0,0,0,0,0,0,240,63,100,4,64,32,34,32,17,32,34,32,17,162,32,35,32,16,162,160,154,32,15,163,68,102,102,102,102,102,102,2,64,164,68,0,0,0,0,0,0,0,0,165,34,15,162,160,34,18,32,18,162,32,35,32,16,32,15,162,160,34,17,32,17,162,160,34,16,32,20,32,20,162,99,32,15,68,123,20,174,71,225,122,180,63,100,113,4,64,68,0,0,0,0,0,0,240,63,68,0,0,0,0,0,0,240,63,32,16,159,34,15,32,15,68,0,0,0,0,0,0,0,0,97,27,34,16,32,20,163,68,0,0,0,0,0,0,240,63,164,161,68,51,51,51,51,51,51,227,63,68,205,204,204,204,204,204,220,63,32,6,27,162,33,15,32,36,32,18,32,16,163,32,11,154,32,12,163,32,16,68,0,0,0,0,0,0,240,63,100,34,38,27,32,15,162,160,33,36,32,14,32,17,32,16,163,32,10,32,12,163,32,38,27,32,15,162,160,33,14,11,11,11,32,21,68,0,0,0,0,0,0,52,64,102,33,38,32,7,65,0,32,6,27,4,127,32,39,43,3,88,32,22,98,5,65,0,11,32,38,113,4,127,32,19,32,21,68,0,0,0,0,0,64,101,64,160,34,15,32,15,162,99,5,65,0,11,4,64,68,0,0,0,0,0,0,240,63,68,0,0,0,0,0,0,240,63,32,19,159,34,15,32,15,68,0,0,0,0,0,0,0,0,97,27,34,16,32,21,161,68,0,0,0,0,0,64,101,64,163,68,0,0,0,0,0,0,240,63,164,161,68,154,153,153,153,153,153,225,63,162,68,102,102,102,102,102,102,214,63,68,0,0,0,0,0,0,240,63,32,9,27,162,33,15,32,36,32,34,32,16,163,32,15,162,160,33,36,32,14,32,35,32,16,163,32,15,162,160,33,14,11,32,37,65,20,72,32,19,68,0,0,0,0,0,32,236,64,99,65,0,32,33,68,0,0,0,0,0,0,0,0,98,65,0,32,5,27,4,127,32,39,43,3,72,32,33,97,5,65,0,11,4,127,32,39,43,3,80,32,23,97,5,65,0,11,27,113,4,64,32,32,32,39,43,3,40,160,33,32,32,31,32,39,43,3,48,160,33,31,32,30,32,39,43,3,56,160,33,30,32,29,32,39,65,64,107,43,3,0,160,33,29,32,37,65,1,106,33,37,11,11,32,41,65,1,106,33,41,12,1,11,11,32,13,32,36,57,3,0,32,13,32,14,57,3,8,32,13,32,32,57,3,16,32,13,32,31,57,3,24,32,13,32,30,57,3,32,32,13,32,29,57,3,40,32,13,32,37,183,57,3,48,32,13,68,0,0,0,0,0,0,240,63,68,0,0,0,0,0,0,0,0,32,40,27,57,3,56,11]);
 // END GENERATED STEERING WASM
 let compiled=null;
 class SteeringKernel{
  constructor(systemOf,options={}){this.systemOf=systemOf;this.disabled=!!options.disabled;this.clear();}
  clear(){
   this.active=false;this.grid=null;this.actors=new WeakMap();this.groups=new WeakMap();this.buckets=new WeakMap();this.used=[];this.nextGroup=1;this.frame=0;this.capacity=0;this.count=0;
   this.counters={calls:0,candidates:0,jsCalls:0,invalidations:0,packed:0,appended:0,rebuilds:0};this.ready=false;this.reason='';this.instance=null;this.memory=null;this.records=this.indices=this.output=null;
   try{
    if(this.disabled||typeof WebAssembly==='undefined')throw Error('WebAssembly unavailable or disabled');
    if(!compiled)compiled=new WebAssembly.Module(STEERING_WASM);
    this.instance=new WebAssembly.Instance(compiled,{vf:{hypot:Math.hypot},env:{abort(){throw Error('Steering kernel rejected its input');}}});
    this.memory=this.instance.exports.memory;this.ready=true;
   }catch(error){this.reason=String(error.message||error);}
  }
  reserve(count){
   if(count<=this.capacity)return;const retained=this.active?this.records.slice(0,this.count*16):null;this.capacity=Math.max(512,2**Math.ceil(Math.log2(count)));
   this.recordBase=65600;this.indexBase=this.recordBase+this.capacity*128;
   const bytes=this.indexBase+this.capacity*4,pages=Math.ceil(bytes/65536);
   const current=this.memory.buffer.byteLength/65536;if(pages>current)this.memory.grow(pages-current);
   this.records=new Float64Array(this.memory.buffer,this.recordBase,this.capacity*16);
   this.indices=new Uint32Array(this.memory.buffer,this.indexBase,this.capacity);
   this.output=new Float64Array(this.memory.buffer,65536,8);
   if(retained)this.records.set(retained);
  }
  groupTag(group){if(!group)return 0;let tag=this.groups.get(group);if(tag===undefined){tag=this.nextGroup++;this.groups.set(group,tag);}return tag;}
  write(q,index){
   const a=this.records,k=index*16;
   a[k]=q.x;a[k+1]=q.y;a[k+2]=q.vx;a[k+3]=q.vy;a[k+4]=q.r;
   a[k+5]=q.px;a[k+6]=q.py;a[k+7]=q.pvx;a[k+8]=q.pvy;a[k+9]=this.groupTag(q.group);a[k+10]=this.systemOf(q);a[k+11]=q.team;
   a[k+12]=q.alive?1:0;a[k+13]=q.transit?1:0;a[k+14]=q.warp;
  }
  begin(grid){
   // Actor/group/bucket keys are weak. Reused typed ordinals and records never
   // hold actors, never enter saves, and reset releases peak-size allocations.
   this.used.length=0;
   this.active=false;this.grid=grid;this.build=grid.builds;this.insert=grid.inserts;this.frame++;
   let count=0;for(const bucket of grid.active)count+=bucket.length;
   if(!this.ready||count<512)return;
   try{
    this.reserve(count);this.count=0;
    // Sparse neighborhoods never use the native loop. Pack actors on their
    // first dense query, then observe only those records already in use.
    this.active=true;
   }catch(error){this.reason=String(error.message||error);this.counters.invalidations++;}
  }
  observe(q){
   if(!this.active||!this.count)return;const slot=this.actors.get(q);if(slot?.frame!==this.frame)return;
   try{this.write(q,slot.index);}catch(error){this.reason=String(error.message||error);this.active=false;this.counters.invalidations++;}
  }
  end(){this.active=false;this.grid=null;}
  ordinal(q){
   let slot=this.actors.get(q);if(slot?.frame===this.frame)return slot.index;
   // Births append to the live grid during movement. Register them lazily,
   // after their caller has finished setting launch velocity/group/system.
   this.reserve(this.count+1);if(!slot){slot={frame:0,index:0};this.actors.set(q,slot);}
   slot.frame=this.frame;slot.index=this.count++;this.write(q,slot.index);this.counters.packed++;this.counters.appended++;return slot.index;
  }
  prepare(s,buckets,countHint){
   if(!this.active){this.counters.jsCalls++;return -1;}
   if(this.grid.builds!==this.build){const grid=this.grid;this.counters.rebuilds++;this.begin(grid);if(!this.active){this.counters.jsCalls++;return -1;}}
   let count=countHint;if(count===undefined){count=0;for(const bucket of buckets)count+=bucket.length;}
   // Tiny neighborhoods run the unchanged JS loop; this is a cost threshold,
   // not a cap. A large neighborhood always includes every ordered candidate.
   if(count<48){this.counters.jsCalls++;return -1;}
   try{
    this.reserve(Math.max(count,this.count+1));
    const owner=this.ordinal(s);this.write(s,owner);let at=0;
    for(const bucket of buckets){
     let row=this.buckets.get(bucket);
     if(!row||row.frame!==this.frame||row.view.length!==bucket.length){
      if(!row){row={frame:0,indices:new Uint32Array(0),view:null};this.buckets.set(bucket,row);}
      if(row.indices.length<bucket.length||row.indices.length>Math.max(64,bucket.length*4))row.indices=new Uint32Array(Math.max(32,2**Math.ceil(Math.log2(bucket.length))));
      for(let i=0;i<bucket.length;i++)row.indices[i]=this.ordinal(bucket[i]);
      if(row.frame!==this.frame)this.used.push(row);row.frame=this.frame;row.view=row.indices.subarray(0,bucket.length);
     }
     this.indices.set(row.view,at);at+=row.view.length;
    }
    this.queryCount=count;return owner;
   }catch(error){this.reason=String(error.message||error);this.counters.invalidations++;this.active=false;return -1;}
  }
  calculate(s,buckets,pad,small,fighter,tactical,goalX,goalY,goalDistance,countHint){
   const owner=this.prepare(s,buckets,countHint);if(owner<0)return null;
   this.instance.exports.neighbors(this.recordBase,this.indexBase,this.queryCount,owner,pad,small,fighter,!!s.battle,tactical,s.factionKey==='imperium',goalX,goalY,goalDistance,65536);
   this.counters.calls++;this.counters.candidates+=this.queryCount;return this.output;
  }
  stats(){return{...this.counters,ready:this.ready,active:this.active,reason:this.reason,capacity:this.capacity,packedActors:this.count,memoryBytes:this.memory?.buffer.byteLength||0,rows:this.used.length};}
 }
 return{SteeringKernel};
});
