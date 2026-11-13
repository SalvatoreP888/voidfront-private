/* The worker runs the shipping simulation, with ordered tick-boundary RPC. */
(function(root){'use strict';
 const workerMain=VFEngine.runWorker;
 async function source(){
  const embedded=new Map([...document.scripts].filter(s=>s.dataset.vfModule).map(s=>[s.dataset.vfModule,s.textContent]));
  const sources=await Promise.all(VFEngine.workerModules.map(async path=>{if(embedded.has(path))return embedded.get(path);const response=await fetch(new URL(path,document.baseURI));if(!response.ok)throw Error('Cannot load simulation dependency '+path);return response.text();}));
  return 'globalThis.window=globalThis;\n'+sources.join('\n;\n')+'\nVFEngine.runWorker();';
 }
 async function create(options={}){
  const sourceProvider=options.workerSource;if(sourceProvider){const {workerSource,...retained}=options;options=retained;}
  let worker,shutdown=null,execution=options.execution==='main'?'main':'worker';
  if(execution==='worker'){
   let url;try{url=URL.createObjectURL(new Blob([sourceProvider?await sourceProvider():await source()],{type:'text/javascript'}));worker=new Worker(url);}catch(error){if(options.allowFallback===false)throw error;execution='main';}finally{if(url)URL.revokeObjectURL(url);}
  }
  if(execution==='main'){const channel=new MessageChannel();worker=channel.port1;shutdown=workerMain(channel.port2);}
  const viewPrograms=new URLSearchParams(options.search??location.search).get('view')==='schema-v1';
  const projectileChecks=new URLSearchParams(options.search??location.search).get('projectileView')!=='trusted-v1';
 const decoders={legacy:VFFrameWire.decoder(),packet:new VFEngine.ViewStore({programs:viewPrograms,projectileChecks})};let closed=false,initializing=true,lastMetadata={};const heldVisual=[];
  const release=(packet,frameCredit)=>{if(!closed){const visual=packet.version===7?packet.visuals.arena:null;const releaseVisual=old=>worker.postMessage({releaseVisual:old.buffer,visualLease:old.release},[old.buffer]);if(visual){while(heldVisual.length&&heldVisual[0].release.generation!==visual.release.generation)releaseVisual(heldVisual.shift());heldVisual.push(visual);while(heldVisual.length>2)releaseVisual(heldVisual.shift());}const assets=packet.version===5?packet.assets?.numbers:undefined;worker.postMessage({release:packet.numbers,...(assets?{releaseAssets:assets}:{}),frameCredit,eventsAck:lastMetadata.eventSerial},[packet.numbers,...(assets?[assets]:[])]);}};
  function decode(packet,metadata,frameCredit=false){lastMetadata=metadata||{};const compact=packet.version===2||packet.version===3||packet.version===4||packet.version===5||packet.version===7;if(lastMetadata.reset&&!compact)decoders.legacy.reset();options.onBeforeFrame?.(lastMetadata);const at=performance.now(),state=(compact?decoders.packet:decoders.legacy).apply(packet);lastMetadata.decodeMs=performance.now()-at;if(viewPrograms)lastMetadata.viewPrograms=compact?decoders.packet.status().programs:{backend:'legacy'};release(packet,frameCredit);return state;}
  const rpc=new VFEngine.RpcClient(worker,{
   decode:value=>value?.packet?decode(value.packet,value.metadata):value,
   frame:data=>{const state=decode(data.packet,data.metadata,true);options.onFrame?.(state,{...data.metadata,sent:data.sent,received:performance.timeOrigin+performance.now()});},
   error:error=>{close();if(!initializing)options.onError?.(error);}
  });
  const call=(method,...args)=>rpc.call(method,...args);
  function close(){if(closed)return;closed=true;rpc.close();try{shutdown?.();}finally{shutdown=null;worker.terminate?.();worker.close?.();decoders.packet.reset();decoders.legacy.reset();heldVisual.length=0;}}
  const {onFrame,onError,onBeforeFrame,workerSource,...hostOptions}=options;hostOptions.search??=location.search;
  let ready;try{ready={...await call('initialize',hostOptions),execution};initializing=false;}
  catch(error){close();if(execution==='worker'&&options.allowFallback!==false)return create({...options,execution:'main'});throw error;}
  return{...VFEngine.engineHost({call,close}),ready,call,play:on=>call('play',on),get metadata(){return lastMetadata;}};
 }
 root.VFSimulationWorker={create};
})(globalThis);
