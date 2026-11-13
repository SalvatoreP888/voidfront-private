/* Owns the asynchronous simulation host; browser controls and camera stay local. */
(()=>{'use strict';
 const g=document.getElementById('vf'),mirror=g.__simulationMirror,api=g.__v3,studio=g.__studio;
 const synchronousTests=new URLSearchParams(location.search).get('execution')==='sync';
 const original={start:api.start.bind(api),load:api.load.bind(api),capture:api.capture.bind(api),pause:studio.pause.bind(studio),step:g.__test.step,status:studio.status,last:studio.last,hasReturn:studio.hasReturn};
 let client=null,active=false,transitioning=false,activation=null,transitionQueue=Promise.resolve(),transitionSnapshot=null,lastReceived=0,publishedWorldRevision=null,lastDesiredPause=null,latest=null,execution='main',lastError=null,finishedTrial=false;
 const inspections=new Map(),inspectionRequests=new Map();const originalInspect=g.__shipSystems.inspect;
 let inspectionOwner=null,inspectionWorldRevision=null,inspectionPublication=0;
 function clearInspections(){inspections.clear();inspectionRequests.clear();inspectionOwner=null;inspectionWorldRevision=null;}
 function inspectionScope(owner,revision){
  if(inspectionOwner===owner&&Object.is(inspectionWorldRevision,revision))return;
  clearInspections();inspectionOwner=owner;inspectionWorldRevision=revision;
 }
 g.__shipSystems.inspect=id=>{
  if(!active)return originalInspect(id);
  id=typeof id==='object'?id.id:id;
  const cached=inspections.get(id);
  if((!cached||cached.row?.tick!==latest?.tick||cached.publication!==inspectionPublication)&&!inspectionRequests.has(id)){
   const owner=client,generation=publishedWorldRevision,token={publication:inspectionPublication};
   const current=()=>active&&client===owner&&Object.is(publishedWorldRevision,generation)&&inspectionRequests.get(id)===token;
   inspectionRequests.set(id,token);
   owner.inspect(id).then(row=>{
    if(current())inspections.set(id,{row,publication:token.publication});
   }).catch(e=>{if(current())error(e);}).finally(()=>{
    // An older request can settle after this ID has a new owner or world.
    if(inspectionRequests.get(id)===token)inspectionRequests.delete(id);
   });
  }
  return cached?.row?.systems||null;
 };
 function argumentsForWire(v){if(v&&typeof v==='object'){if(v.model&&Number.isSafeInteger(v.id))return{$actor:v.id,wreck:v.isWreck===true};if(Array.isArray(v))return v.map(argumentsForWire);if(v instanceof Set||v instanceof Map||ArrayBuffer.isView(v))return v;return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,argumentsForWire(x)]));}return v;}
 function error(e){lastError=e.message;original.pause(true);g.dispatchEvent(new CustomEvent('vf-execution-error',{detail:{message:e.message}}));console.error('Battle execution paused:',e);}
 function receive(state,metadata=client?.metadata||{}){const revision=state.presentation?.runtime.worldRevision,changed=publishedWorldRevision!==null&&publishedWorldRevision!==revision;inspectionScope(client,revision);inspectionPublication++;publishedWorldRevision=revision;latest=state;lastReceived=performance.now();mirror.publish(state);if(changed)battleChanged();for(const e of metadata.sounds||[])mirror.sound(e);const status=state.presentation?.studio?.status;if(active&&!transitioning&&state.execution?.running&&state.presentation?.studio?.paused)original.pause(true);if(status?.finished&&!finishedTrial){finishedTrial=true;original.pause(true);g.dispatchEvent(new CustomEvent('vf-trial-complete',{detail:status}));}if(!status)finishedTrial=false;}
 async function snapshot(){receive(await client.snapshot(),client.metadata);}
 function battleChanged(){inspectionScope(client,publishedWorldRevision);mirror.newBattle(latest?.presentation?.runtime.battleView);g.dispatchEvent(new CustomEvent('vf-battle-change'));}
 function inputContext(){return{view:mirror.view(),controls:Object.fromEntries([...document.querySelectorAll('input[id],select[id]')].map(e=>[e.id,{value:e.value,checked:e.checked||false}]))};}
 const bridge={get active(){return active;},fraction(){return Math.min(1,Math.max(0,(performance.now()-lastReceived)*(latest?.execution?.modelRate??latest?.options.speed??1)/(1000/60)));},
  command(name,args){return client.call('command',name,argumentsForWire(args),g.__shipSystems.selected(),inputContext()).then(async value=>{await snapshot();if(name==='reset')battleChanged();return value;}).catch(e=>{error(e);throw e;});},
  viewport(v){if(active)client.call('viewport',v).catch(error);},syncPause(on){if(!active||on===lastDesiredPause)return;lastDesiredPause=on;client.play(!on).catch(error);},pause(on){bridge.syncPause(on);}
 };mirror.connect(bridge);
 function hostOptions(){const box=document.getElementById('space').getBoundingClientRect(),controls=Object.fromEntries([...document.querySelectorAll('[id]')].map(e=>[e.id,{value:e.value||'',checked:e.checked||false,options:e.options?[...e.options].map(o=>({value:o.value,textContent:o.textContent})):[]}]));return{controls,viewport:{width:box.width,height:box.height},reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,onBeforeFrame:mirror.prepare,onFrame:receive,onError:error};}
 function overlay(save){const v=mirror.view(),ids=new Set(VFSaveCodec.decode(save).ships.map(s=>s.id));save.globals.camera=v.camera;save.globals.mode=v.mode;save.globals.selected=v.selected.filter(id=>ids.has(id));Object.assign(save.globals.options,v.options);Object.assign(save.globals.extras,v.extras);for(const key of ['followId','directorTargetId'])if(save.globals.extras[key]&&!ids.has(save.globals.extras[key]))save.globals.extras[key]=null;return save;}
 function activate(options={}){
  if(active)return Promise.resolve(g.__execution.status());if(activation)return activation;
  activation=(async()=>{const paused=studio.paused();original.pause(true);const save=await original.capture();
   try{client=await VFSimulationWorker.create({...hostOptions(),execution:options.execution});await client.load(save);execution=client.ready.execution;await snapshot();mirror.releasePhysics();active=true;lastDesiredPause=true;original.pause(paused);bridge.syncPause(paused);return g.__execution.status();}
   catch(e){mirror.releasePresentation?.();client?.close();client=null;active=false;clearInspections();original.pause(paused);lastError=e.message;throw e;}
  })().finally(()=>{activation=null;});return activation;
 }
 async function runTransition(method,args){
  if(activation)await activation;
  // Fresh format-3 worlds are constructed by their authoritative host. Avoid
  // constructing a second fleet/solver on the renderer just to serialize it.
  const configuration=method==='start'?api.validateConfiguration(args[0]):null;
  const format=configuration?.rules?.format??args[0]?.globals?.extras?.player?.rules?.format;
  if(!synchronousTests&&format===3)return runHostedTransition(method,configuration?[configuration]:args);
  transitioning=true;const oldClient=client,wasActive=active,wasPaused=studio.paused();let before=null;
  try{
   if(wasActive){await oldClient.play(false);before=overlay(await oldClient.capture());transitionSnapshot=before;}active=false;mirror.releasePresentation?.();mirror.applying(true);
   const result=await original[method](...args);transitionSnapshot=null;oldClient?.close();client=null;clearInspections();latest=null;publishedWorldRevision=null;
   if(api.rules().format===3&&!synchronousTests)await activate();return result;
  }catch(e){transitionSnapshot=null;if(wasActive&&before){await original.load(before);client=oldClient;active=true;mirror.releasePhysics();await snapshot();original.pause(wasPaused);lastDesiredPause=true;bridge.syncPause(wasPaused);}throw e;}
  finally{mirror.applying(false);transitioning=false;}
 }
 async function runHostedTransition(method,args){
  transitioning=true;const previous=client,wasActive=active,wasPaused=studio.paused();let candidate=null;
  try{
   if(wasActive){await previous.play(false);transitionSnapshot=overlay(await previous.capture());}
   candidate=await VFSimulationWorker.create(hostOptions());
   const result=await candidate.call('__v3.'+method,...args);await candidate.call('__studio.pause',method==='load'||wasPaused);
   const state=await candidate.snapshot();active=false;mirror.applying(true);client=candidate;execution=candidate.ready.execution;publishedWorldRevision=null;latest=null;
   receive(state,candidate.metadata);mirror.releasePhysics();active=true;lastDesiredPause=true;original.pause(method==='load'||wasPaused);bridge.syncPause(studio.paused());battleChanged();previous?.close();transitionSnapshot=null;return result;
  }catch(e){candidate?.close();client=previous;active=wasActive;transitionSnapshot=null;if(!wasActive)clearInspections();if(wasActive){await snapshot();lastDesiredPause=true;original.pause(wasPaused);bridge.syncPause(wasPaused);}throw e;}
  finally{mirror.applying(false);transitioning=false;}
 }
 function transition(method,args){const next=transitionQueue.then(()=>runTransition(method,args));transitionQueue=next.catch(()=>{});return next;}
 api.start=(...args)=>transition('start',args);api.load=(...args)=>transition('load',args);
 api.capture=async()=>transitionSnapshot?structuredClone(transitionSnapshot):active?overlay(await client.capture()):activation?activation.then(()=>api.capture()):original.capture();
 const testPause=g.__test.pause;g.__test.pause=(value=true)=>{const result=testPause(value);bridge.syncPause(!!value);return result;};
 studio.pause=on=>{const result=original.pause(on);bridge.syncPause(!!on);return result;};
 g.__test.step=n=>{if(active)throw Error('Worker execution requires await vf().__execution.advance(ticks).');return original.step(n);};
 for(const [owner,methods]of [['__shipyard',['deploy']],['__shipSystems',['target']],['__catastrophe',['scram','setSafety','repair','configure']]])for(const method of methods){const old=g[owner][method].bind(g[owner]);g[owner][method]=(...args)=>{if(!active||transitioning)return old(...args);if(owner==='__shipSystems'&&method==='target')args[1]={...args[1],attackers:args[1]?.attackers||g.__shipSystems.selected()};return client.call(owner+'.'+method,...argumentsForWire(args)).then(async result=>{await snapshot();return result;});};}
 for(const method of ['trial','retry','return']){const old=studio[method].bind(studio);studio[method]=async(...args)=>{if(activation)await activation;if(!active)return old(...args);const wasPaused=studio.paused();await client.play(false);if(method!=='return'){await client.call('__studio.pause',wasPaused);await client.call('__studio.view',mirror.view());await client.call('__studio.library',g.__factions.list());}const result=await client.call('__studio.'+method,...argumentsForWire(args));await snapshot();original.pause(latest.presentation.studio.paused);lastDesiredPause=true;bridge.syncPause(studio.paused());battleChanged();g.dispatchEvent(new CustomEvent(method==='return'?'vf-trial-return':'vf-trial-start'));return result;};}
 for(const key of ['status','last','hasReturn'])studio[key]=()=>active?latest?.presentation.studio[key]??(key==='hasReturn'?false:null):original[key]();
 g.__execution={
  activate,close(){mirror.releasePresentation?.();client?.close();client=null;active=false;latest=null;clearInspections();},async advance(n){if(activation)await activation;if(!active){original.step(n);return api.status();}await client.play(false);lastDesiredPause=true;original.pause(true);await client.advance(n);await snapshot();return api.status();},
  async barrier(){if(activation)await activation;if(active)return client.barrier();const s=g.__test.state();return{tick:s.tick,sim:s.sim,rng:g.__test.rngState()};},async committed(){if(activation)await activation;if(active)return client.committed();const s=g.__test.state();return{tick:s.tick,sim:s.sim,rng:g.__test.rngState(),paused:studio.paused(),running:!studio.paused(),inFlight:0,debtSeconds:0,sequence:0};},async invariants(){if(activation)await activation;return active?client.call('invariants'):g.__test.invariants();},async inspect(id){if(activation)await activation;return active?client.inspect(id):{tick:g.__test.state().tick,id,systems:originalInspect(id)};},async command(name,...args){if(activation)await activation;if(!active)throw Error('No asynchronous simulation is active.');return bridge.command(name,args);},
  status(){return{active,execution:active?execution:'main',tick:g.__test.state().tick,lastError,sourceHash:client?.ready.sourceHash||VFSimulationCore.sourceHash,...(active?latest?.execution||{}:{})};},
  async deactivate(){if(activation)await activation;if(!active)return;await client.play(false);const save=overlay(await client.capture());active=false;mirror.releasePresentation?.();client.close();client=null;clearInspections();mirror.applying(true);try{await original.load(save);}finally{mirror.applying(false);}},physics:()=>latest?.physics,transport:()=>client?.metadata?{...client.metadata.transport,publication:client.metadata.publication,decodeMs:client.metadata.decodeMs}:null
 };
 const computeStep=g.__compute.step,computeStatus=g.__compute.status;g.__compute.step=n=>active?g.__execution.advance(n):computeStep(n);g.__compute.status=()=>{const status=computeStatus();return active?{...status,active:'cpu',execution,reason:'Canonical CPU simulation · Rapier2D WASM',inFlight:false}:status;};
 const physics=g.__physics.status;g.__physics.status=()=>active&&latest?latest.physics:physics();
 g.addEventListener('vf-battle-change',()=>{if(!active&&!transitioning&&api.rules().format===3&&!synchronousTests)activate().catch(error);});
 if(api.rules().format===3&&!synchronousTests)activate().catch(error);
})();
