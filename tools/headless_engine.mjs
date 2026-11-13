// Real Node worker threads, the shipping worker source and the shipping client bridge.
// No DOM/canvas implementation or alternate simulation is installed in either realm.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';import {resolveObjectURL} from 'node:buffer';import {Worker,MessageChannel} from 'node:worker_threads';
import {sha256} from './engine_evidence.mjs';
const controllerRoot=fileURLToPath(new URL('../',import.meta.url));
const read=(root,file)=>fs.readFileSync(path.join(root,file),'utf8');
let controllerCache;
function controllerLibraries(){
 const engineText=read(controllerRoot,'modular/js/60-engine.js'),wireText=read(controllerRoot,'modular/js/54-frame-wire.js'),bridgeText=read(controllerRoot,'modular/js/53-simulation-worker.js'),key=sha256(engineText+wireText+bridgeText);
 if(controllerCache?.key===key)return controllerCache;
 const Engine=new Function(engineText+'\nreturn VFEngine;')(),wireScope={};new Function('globalThis',wireText)(wireScope);
 return controllerCache={key,Engine,wireScope,engineText,wireText,bridgeText};
}
export async function createHeadlessEngine({root=controllerRoot,search='?execution=sync',controls={},referenceSurface=false,onFrame,onError}={}){
 const live=new Set(),errors=[];let client;
 const {engineText,wireText,bridgeText,Engine,wireScope}=controllerLibraries();
 const modules=JSON.parse(read(root,'engine/worker/dependencies.json'));assert.deepEqual(modules,Engine.workerModules,'Authority catalogue must match its supplied modules.');
 const sources=modules.map(file=>read(root,'modular/'+file));
 const referenceAdapter=referenceSurface?`\n{const create=VFSimulationHost.create;VFSimulationHost.create=options=>{const host=create(options);host.surface=(width,height)=>({width,height,hasPointerCapture:()=>false,releasePointerCapture(){}});return host;};}\n`:'';
 // Cold fixture/evaluation adapter joins the same ordered authoritative RPC
 // queue through the core's existing call port. It never exists in game builds.
 const diagnosticAdapter=`\n{const create=VFSimulationCore.create;VFSimulationCore.create=host=>{const core=create(host);return new Proxy(core,{get(target,key,receiver){if(key==='call')return async(method,args)=>{if(method!=='__headless.evaluate')return core.call(method,args);if(!core.isPaused())throw Error('Pause the headless engine before fixture evaluation.');return new Function('vf','argument','return ('+args[0]+')(argument);')(()=>core.api,args[1]);};return Reflect.get(target,key,receiver);}});};}\n`;
 const workerSource='globalThis.window=globalThis;\n'+sources.join('\n;\n')+referenceAdapter+diagnosticAdapter+'\nVFEngine.runWorker();';
 class NodeWorkerBridge {
  constructor(url){
   this.closed=false;this.worker=null;this.queue=[];this.stopped=new Promise(resolve=>{this.finish=()=>{live.delete(this);resolve();};});live.add(this);
   const blob=resolveObjectURL(url);if(!blob){this.finish();throw Error('Missing Node worker Blob.');}
   blob.text().then(source=>{
    if(this.closed)return;
    const worker=this.worker=new Worker(new URL('./headless_worker.mjs',import.meta.url),{workerData:{source}});
    worker.on('message',data=>this.onmessage?.({data}));worker.on('messageerror',error=>this.onmessageerror?.(error));worker.on('error',error=>this.onerror?.({message:error.message}));
    worker.on('exit',code=>{if(!this.closed&&code!==0)this.onerror?.({message:'Node simulation worker exited with code '+code});this.finish();});
    for(const [value,transfer]of this.queue)worker.postMessage(value,transfer);this.queue.length=0;
   }).catch(error=>{if(!this.closed)this.onerror?.({message:error.message});this.finish();});
  }
  postMessage(value,transfer){if(this.closed)throw Error('Node simulation worker closed.');if(this.worker)this.worker.postMessage(value,transfer);else this.queue.push([value,transfer]);}
  terminate(){if(this.closed)return this.stopped;this.closed=true;this.queue.length=0;if(this.worker)this.worker.terminate();else this.finish();return this.stopped;}
 }
 const scope={};
 const bridge=new Function('VFEngine','VFFrameWire','document','location','Worker','URL','Blob','MessageChannel','globalThis',bridgeText+'\nreturn globalThis.VFSimulationWorker;')(Engine,wireScope.VFFrameWire,undefined,{search},NodeWorkerBridge,URL,Blob,MessageChannel,scope);
 const identity={backend:'node-worker-thread',node:process.version,v8:process.versions.v8,authorityRoot:path.resolve(root),workerSourceSHA256:sha256(workerSource),controllerSources:{'60-engine.js':sha256(engineText),'53-simulation-worker.js':sha256(bridgeText),'54-frame-wire.js':sha256(wireText)},authoritySources:Object.fromEntries(modules.map((file,i)=>[file,sha256(sources[i])])),catalogueSHA256:sha256(read(root,'engine/worker/dependencies.json')),bootstrapSHA256:sha256(read(controllerRoot,'tools/headless_worker.mjs')),coldDiagnosticAdapterSHA256:sha256(diagnosticAdapter),referenceSurfaceAdapter:referenceSurface,referenceAdapterSHA256:referenceSurface?sha256(referenceAdapter):null,documentAvailable:false,offscreenCanvasAvailable:false,hardwareQualified:false};
 const dispose=async()=>{client?.close();await Promise.all([...live].map(w=>w.terminate()));};
 try{
  const hostOptions={search,controls,allowFallback:false,workerSource:async()=>workerSource,onFrame,onError:error=>{errors.push(error.message);onError?.(error);}};
  client=await bridge.create(hostOptions);hostOptions.workerSource=null;
  await client.play(false);
  assert.equal(client.ready.execution,'worker');assert.equal(client.ready.documentAvailable,false);
  return{...client,get metadata(){return client.metadata;},identity,errors,dispose,evaluate:(fn,arg)=>client.call('__headless.evaluate',fn.toString(),arg),activeWorkers:()=>live.size};
 }catch(error){await dispose();throw error;}
}
