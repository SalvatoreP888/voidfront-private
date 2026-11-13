// Numerical diagnostics over the actual maintained engine, not a second solver.
// Inputs use owned structured clones; VM containers keep the worker realm contract.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {performance} from 'node:perf_hooks';
import {webcrypto} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {sha256,sourceManifest} from '../../engine_evidence.mjs';
import {createRealmClone} from './node_realm_clone.mjs';
const checkout=fileURLToPath(new URL('../../../',import.meta.url));
const require=createRequire(new URL('../../package.json',import.meta.url));
const runtime=require('@dimforge/rapier2d-compat');
let ready;
export async function createNodeSimulation({root=checkout,controls={},viewport={width:1280,height:800},search='?execution=sync'}={}){
 root=path.resolve(root);const provenance=sourceManifest(root);
 ready??=runtime.init();await ready;
 if(runtime.version()!=='0.21.0')throw Error('Node diagnostics require pinned Rapier 0.21.0.');
 const graphics={contextRequests:0,operations:[]};
 class NumericalSurface {
  constructor(width,height){this.width=width;this.height=height;}
  hasPointerCapture(){return false;}
  releasePointerCapture(){}
  getContext(){graphics.contextRequests++;return new Proxy({},{get(_target,key){graphics.operations.push(String(key));throw Error('Numerical host requested graphics: '+String(key));},set(_target,key){graphics.operations.push(String(key));throw Error('Numerical host wrote graphics: '+String(key));}});}
 }
 let context=vm.createContext({VFRapier:runtime,performance,console,Buffer,URL,URLSearchParams,TextEncoder,TextDecoder,atob,btoa,crypto:webcrypto,structuredClone,queueMicrotask,setTimeout,clearTimeout,WebAssembly,OffscreenCanvas:NumericalSurface,ArrayBuffer,DataView,Uint8Array,Uint8ClampedArray,Int8Array,Uint16Array,Int16Array,Uint32Array,Int32Array,Float32Array,Float64Array,BigInt64Array,BigUint64Array});
 const catalogue=JSON.parse(fs.readFileSync(path.join(root,'engine/worker/dependencies.json'),'utf8')),sources={};
 for(const file of catalogue){const source=fs.readFileSync(path.join(root,'modular',file),'utf8');sources[file]=sha256(source);if(file==='js/vendor/rapier2d-0.21.0.js'){delete sources[file];continue;}vm.runInContext(source,context,{filename:file});}
 let cloneInput=createRealmClone(context);context.structuredClone=cloneInput;
 let host=context.VFSimulationHost.create(cloneInput({controls,viewport,search})),core;
 host.surface=(width,height)=>new NumericalSurface(width,height);
 try{core=context.VFSimulationCore.create(host);await core.ready;}catch(error){core?.dispose();host=null;context=null;cloneInput=null;throw error;}
 const identity={nodeHostSHA256:sha256(fs.readFileSync(fileURLToPath(import.meta.url))),realmCloneSHA256:sha256(fs.readFileSync(new URL('./node_realm_clone.mjs',import.meta.url))),runtimeJavaScriptSHA256:sha256(fs.readFileSync(require.resolve('@dimforge/rapier2d-compat'))),runtimeVendorWrapperSkipped:'js/vendor/rapier2d-0.21.0.js',backend:'node-headless-diagnostic',node:process.version,v8:process.versions.v8,rapier:runtime.version(),documentAvailable:vm.runInContext('typeof document',context)!=='undefined',sources,provenance,presentation:false,hardwareQualified:false};
 let queue=Promise.resolve(),accepting=true,closing;
 function fault(reason){const error=new Error(reason?.message||String(reason));error.name=reason?.name||'Error';if(typeof reason?.stack==='string')error.stack=reason.stack;return error;}
 function ordered(operation){if(!accepting)return Promise.reject(Error('Node simulation is closed.'));const pending=queue.then(operation).catch(reason=>{throw fault(reason);});queue=pending.catch(()=>{});return pending;}
 function input(value,operation){if(!accepting)return Promise.reject(Error('Node simulation is closed.'));let owned;try{owned=cloneInput(value);}catch(error){return Promise.reject(fault(error));}return ordered(()=>operation(owned));}
 const result=value=>structuredClone(value);
 const call=(method,...args)=>input(args,async owned=>result(await core.call(method,owned)));
 const state=()=>{const s=core.state();return{tick:s.tick,sim:s.sim,rng:core.rng()};};
 return{
  identity,
  call,load:save=>call('__v3.load',save),capture:()=>call('__v3.capture'),start:config=>call('__v3.start',config),
  advance(ticks){return ordered(()=>{core.step(ticks);return state();});},
  barrier(){return ordered(state);},
  command(name,args=[],selection){return input({args,selection},v=>result(core.invoke(name,v.args,v.selection)));},
  inspect(id){return ordered(()=>result(core.inspect(id)));},
  status(){return ordered(()=>({...state(),physics:result(core.physicsStatus()),graphics:result(graphics)}));},
  close(){if(closing)return closing;accepting=false;closing=queue.then(()=>{try{core.dispose();}finally{core=null;host=null;context=null;cloneInput=null;}});return closing;}
 };
}
