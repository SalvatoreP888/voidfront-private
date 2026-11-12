'use strict';
// Exercise the shipping bridge and RPC/decoder, with controllable ports. A
// corrupted reply must settle requests AND stop the owned execution host.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
vm.runInThisContext(fs.readFileSync(require.resolve('../modular/js/60-engine.js'),'utf8'));
const Engine=globalThis.VFEngine,saved=new Map();
for(const key of ['VFEngine','VFFrameWire','MessageChannel','Worker','document','location','VFSimulationWorker'])saved.set(key,Object.getOwnPropertyDescriptor(globalThis,key));
class Port {
 onmessage=null;onmessageerror=null;onerror=null;closed=false;
 postMessage(data){if(this.closed)throw Error('Port is closed');queueMicrotask(()=>{if(!this.peer.closed)this.peer.onmessage?.({data});});}
 start(){}
 close(){this.closed=true;this.onmessage=null;}
}
class Channel {constructor(){this.port1=new Port();this.port2=new Port();this.port1.peer=this.port2;this.port2.peer=this.port1;}}
let stopped=0,terminated=0;
function run(port){
 port.onmessage=({data})=>{
  if(data.method==='hold')return;
  if(data.method==='initialize')port.postMessage({id:data.id,value:{transport:'legacy'}});
  else port.postMessage({id:data.id,value:{packet:{version:3,numbers:new ArrayBuffer(0)}}});
 };
 return()=>{stopped++;port.close();};
}
class Worker {
 constructor(){const c=new Channel();this.port=c.port1;this.shutdown=run(c.port2);}
 postMessage(data){this.port.postMessage(data);}
 get onmessage(){return this.port.onmessage;}set onmessage(v){this.port.onmessage=v;}
 get onmessageerror(){return this.port.onmessageerror;}set onmessageerror(v){this.port.onmessageerror=v;}
 get onerror(){return this.port.onerror;}set onerror(v){this.port.onerror=v;}
 terminate(){terminated++;this.shutdown();this.port.close();}
}
(async()=>{
 Object.assign(globalThis,{VFEngine:{...Engine,runWorker:run,workerModules:[]},VFFrameWire:require('../modular/js/54-frame-wire.js'),MessageChannel:Channel,Worker,document:{scripts:[],baseURI:'http://127.0.0.1/'},location:{search:''}});
 const source=process.env.VF_WORKER_BRIDGE_REF?require('node:child_process').execFileSync('git',['show',process.env.VF_WORKER_BRIDGE_REF+':modular/js/53-simulation-worker.js'],{encoding:'utf8'}):fs.readFileSync(require.resolve('../modular/js/53-simulation-worker.js'),'utf8');
 vm.runInThisContext(source);
 for(const execution of ['main','worker']){
  const errors=[],before=stopped,workerBefore=terminated,w=await VFSimulationWorker.create({execution,allowFallback:false,onError:e=>errors.push(e.message)});
  try{
   let timeout;
   const results=await Promise.race([Promise.allSettled([w.call('hold'),w.snapshot()]),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('A corrupt frame stranded a request')),1000);})]).finally(()=>clearTimeout(timeout));
   assert(results.every(r=>r.status==='rejected'),'Both current and held requests must reject.');
   assert.equal(errors.length,1);assert.equal(stopped,before+1,'Corrupt presentation must stop the owned simulation host.');
   assert.equal(terminated,workerBefore+(execution==='worker'?1:0));
   await assert.rejects(w.snapshot());w.close();w.close();assert.equal(stopped,before+1,'Close remains idempotent after failure.');
  }finally{w.close();}
 }
 console.log('PASS corrupt replies settle all requests, stop fallback cores, terminate workers and release each host exactly once');
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{
 for(const [key,descriptor]of saved)if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];
});
