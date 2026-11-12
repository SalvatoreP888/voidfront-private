/* The worker runs the shipping simulation, with ordered tick-boundary RPC. */
(function(root){'use strict';
 const workerMain=VFEngine.runWorker;
 async function source(){
  const embedded=new Map([...document.scripts].filter(s=>s.dataset.vfModule).map(s=>[s.dataset.vfModule,s.textContent]));
  const sources=await Promise.all(VFEngine.workerModules.map(async path=>{if(embedded.has(path))return embedded.get(path);const response=await fetch(new URL(path,document.baseURI));if(!response.ok)throw Error('Cannot load simulation dependency '+path);return response.text();}));
  return 'globalThis.window=globalThis;\n'+sources.join('\n;\n')+'\n('+workerMain.toString()+')();';
 }
 async function create(options={}){
  let worker,shutdown=null,execution=options.execution==='main'?'main':'worker';
  if(execution==='worker'){
   let url;try{url=URL.createObjectURL(new Blob([await source()],{type:'text/javascript'}));worker=new Worker(url);}catch(error){if(options.allowFallback===false)throw error;execution='main';}finally{if(url)URL.revokeObjectURL(url);}
  }
  if(execution==='main'){const channel=new MessageChannel();worker=channel.port1;shutdown=workerMain(channel.port2);}
  const pending=new Map(),decoders={legacy:VFFrameWire.decoder(),packet:new VFEngine.ViewStore()};let serial=0,closed=false,failed=null,initializing=true,lastMetadata={};
  const rejectAll=error=>{for(const p of pending.values()){clearTimeout(p.timer);p.reject(error);}pending.clear();};
  function fail(error){if(failed||closed)return;failed=error;rejectAll(error);if(!initializing)options.onError?.(error);}
  const release=(packet,frameCredit)=>{if(!closed)worker.postMessage({release:packet.numbers,frameCredit,eventsAck:lastMetadata.eventSerial},[packet.numbers]);};
  function decode(packet,metadata,frameCredit=false){lastMetadata=metadata||{};const compact=packet.version===2||packet.version===3;if(lastMetadata.reset&&!compact)decoders.legacy.reset();options.onBeforeFrame?.(lastMetadata);const at=performance.now(),state=(compact?decoders.packet:decoders.legacy).apply(packet);lastMetadata.decodeMs=performance.now()-at;release(packet,frameCredit);return state;}
  worker.onmessage=({data})=>{if(closed)return;try{
   if(data.type==='frame'){const state=decode(data.packet,data.metadata,true);options.onFrame?.(state,{...data.metadata,sent:data.sent,received:performance.timeOrigin+performance.now()});return;}
   if(data.type==='fatal'){const error=Error(data.error.message);error.stack=data.error.stack;fail(error);return;}
   const p=pending.get(data.id);if(!p)return;pending.delete(data.id);clearTimeout(p.timer);if(data.error){const error=Error(data.error.message);error.stack=data.error.stack;p.reject(error);}else p.resolve(data.value?.packet?decode(data.value.packet,data.value.metadata):data.value);
  }catch(error){fail(error);}};
  worker.onerror=e=>fail(Error('Simulation worker: '+e.message));worker.onmessageerror=()=>fail(Error('Simulation message could not be decoded.'));worker.start?.();
  function call(method,...args){if(closed||failed)return Promise.reject(failed||Error('Simulation worker is closed.'));const id=++serial;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>fail(Error('Simulation command timed out: '+method)),['advance','profile','combatTrial'].includes(method)?3600000:120000);pending.set(id,{resolve,reject,timer});try{worker.postMessage({id,method,args});}catch(error){fail(error);}});}
  function close(){if(closed)return;closed=true;worker.onmessage=null;worker.onerror=null;worker.onmessageerror=null;shutdown?.();worker.terminate?.();worker.close?.();decoders.packet.reset();decoders.legacy.reset();rejectAll(Error('Simulation worker closed.'));}
  const {onFrame,onError,onBeforeFrame,...hostOptions}=options;hostOptions.search??=location.search;
  let ready;try{ready={...await call('initialize',hostOptions),execution};initializing=false;}
  catch(error){close();if(execution==='worker'&&options.allowFallback!==false)return create({...options,execution:'main'});throw error;}
  return{...VFEngine.engineHost({call,close}),ready,call,play:on=>call('play',on),get metadata(){return lastMetadata;}};
 }
 root.VFSimulationWorker={create};
})(globalThis);
