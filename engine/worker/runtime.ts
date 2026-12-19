import {projectileVisualEncoder} from '../presentation/projectile-visual-frame';
import type {SpecialistSource,TraceFrameSource} from '../presentation/projectile-visual-schema';
import type {Kernel} from '../simulation/core';
import {MountSchemas} from '../presentation/mount-schemas';
import {PublicationCache} from '../presentation/publication-cache';
import {TrajectoryFrameWriter} from '../presentation/trajectory-frame';
import {AssetRegistry} from '../presentation/asset-registry';
import type {FramePacket} from '../transport/frame-packet';
import type {ViewFramePacket} from '../transport/view-frame';
import {runDiagnostic} from './diagnostics.js';
import {runtimeLibraries,type RuntimeLibraries,type WorkerPort,type WireEncoder,type EncodedFrame} from './runtime-types';
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object';
const fault=(reason:unknown)=>reason instanceof Error?{message:reason.message,stack:reason.stack}:{message:String(reason)};
interface Command {id:number;method:string;args:unknown[]}
function command(value:unknown):Command {
 if(!record(value)||!Number.isSafeInteger(value.id)||typeof value.method!=='string'||value.args!==undefined&&!Array.isArray(value.args))throw Error('Invalid simulation command.');
 return{id:value.id as number,method:value.method,args:(value.args||[]) as unknown[]};
}
function encoded(value:unknown):value is EncodedFrame {return record(value)&&record(value.packet)&&Array.isArray(value.transfer);}
/** Ordered authoritative scheduler. UI and legacy arithmetic use explicit ports. */
export function workerMain(port:WorkerPort=globalThis as unknown as WorkerPort,libraries:RuntimeLibraries=runtimeLibraries()){
 let core:Kernel|null=null,queue=Promise.resolve(),sequence=0,wire:WireEncoder|null=null,running=false,initialized=false;
 let timer:ReturnType<typeof setTimeout>|undefined,lastWall=0,debt=0,inFlight=0,transport='legacy';
 const view:Record<string,unknown>={},DT=1/60,sounds:Record<string,unknown>[]=[],critical=new Map<unknown,{serial:number;event:Record<string,unknown>}>(),eventSeen=new Set<unknown>();
 let waitingForCredit=false,automaticTransport=false;
 let soundSerial=0,eventSerial=0,worldRevision:unknown=null,freshPublication=false;
 const mountSchemas=new MountSchemas(libraries.VFComponents.weapons);
 const publicationCache=new PublicationCache(),trajectoryWriter=new TrajectoryFrameWriter();
 let assetRegistry:AssetRegistry|null=null;const definitions=()=>assetRegistry??=new AssetRegistry();
 const world=()=>{if(!core)throw Error('Simulation has not initialized.');return core;};
 function rememberEvent(event:unknown){if(record(event)&&event.id&&!eventSeen.has(event.id)){eventSeen.add(event.id);critical.set(event.id,{serial:++eventSerial,event});}}
 function snapshot():EncodedFrame {
  const engine=world(),state=engine.state();
  if(!wire&&automaticTransport&&Array.isArray(state.ships)&&state.ships.length>=1024){
   const fleet=engine.api.__fleetWarfare;
   if(record(fleet)&&typeof fleet.enabled==='function'&&fleet.enabled())transport='fleet-view-v1';
  }
  const assetMode=transport==='assets-v1',visualMode=transport==='projectile-visual-v1'||transport==='fleet-view-v1',packed=transport==='packed-v1'||assetMode||visualMode,retained=transport==='retained-v1'||transport==='lanes-v1'||packed,retainContainers=retained||transport.startsWith('legacy')&&!freshPublication;
  wire??=visualMode?projectileVisualEncoder(transport==='fleet-view-v1'):(transport.startsWith('legacy')?libraries.VFFrameWire:libraries.VFEngine.FramePacket).encoder({omitUndefined:true,presentationOnly:['projection-v1','numeric-v1','retained-v1','lanes-v1','packed-v1','assets-v1'].includes(transport),numericCache:transport==='numeric-v1'||retained,retained,scalarLanes:transport==='lanes-v1'||packed,lazyRecords:transport!=='legacy-eager',compactBuffers:retainContainers,...(assetMode?{external:(value:object)=>definitions().lookup(value)}:{})});
  // A rules/load replacement can omit optional state from the preceding
  // world. The published root owns no authority and must drop those aliases.
  for(const key of Object.keys(view))if(!['physics','execution','presentation'].includes(key)&&!Object.hasOwn(state,key))delete view[key];
  for(const [key,value]of Object.entries(state))if(!['camera','selected','mode','paused'].includes(key)&&(!visualMode||key!=='rounds'))view[key]=value;
  if(visualMode)delete view.rounds;
  const physics=engine.physicsStatus(),execution={debtSeconds:debt,requestedSpeed:state.options.speed,modelRate:engine.modelRate(),missionSecondsPerModelSecond:engine.missionFactor(),missionTime:engine.missionTime(),running,tickSeconds:DT};
  const readAt=performance.now(),presentation=engine.frameSource();
  const revision=presentation.runtime.worldRevision;let reset=false;
  if(worldRevision!==null&&worldRevision!==revision){wire.reset();mountSchemas.reset();publicationCache.reset();trajectoryWriter.reset();assetRegistry?.reset();critical.clear();eventSeen.clear();reset=true;}worldRevision=revision;
  view.physics=retainContainers?publicationCache.record('physics',physics):physics;view.execution=retainContainers?publicationCache.record('execution',execution):execution;
  mountSchemas.prepare(state,wire);
  if(wire.stamp)engine.stamp(wire.stamp);
  for(const event of presentation.committed)rememberEvent(event);
  const recent=new Set(presentation.committed.map(event=>event.id));for(const id of eventSeen)if(!recent.has(id)&&!critical.has(id))eventSeen.delete(id);
  presentation.committed=Array.from(critical.values(),row=>row.event);
  const specialists=visualMode?(engine.api.__projectilePresentation as {read():SpecialistSource&{wingStats:Record<string,number>;biterStats:Record<string,number>;lastPlacedDroneIds:number[]}}).read():undefined;
  if(specialists)(wire as ReturnType<typeof projectileVisualEncoder>).prepare(state.rounds as object[],presentation.projectiles as TraceFrameSource,specialists,[...(state.ships as Record<string,unknown>[]),...(state.wrecks as Record<string,unknown>[])]);
  const published:Record<string,unknown>=retainContainers?publicationCache.publish(presentation):presentation;
  if(packed&&!visualMode)published.projectiles=trajectoryWriter.write(presentation.projectiles);
  if(specialists){delete published.projectiles;published.projectileHud={wingStats:{...specialists.wingStats},biterStats:{...specialists.biterStats},lastPlacedDroneIds:specialists.lastPlacedDroneIds.slice()};}
  view.presentation=published;
  const encodeAt=performance.now();
  const assets=assetMode?definitions().prepare(view,presentation,{lookup:value=>wire!.lookup!(value),externalReferences:()=>wire!.externalReferences!()}):undefined;
  const frame=wire.encode(view);
  if(assetMode){const graph=frame.packet as FramePacket;const packet:ViewFramePacket={version:5,generation:graph.generation,frame:graph.frame,numbers:graph.numbers,count:graph.count,graph,...(assets?{assets:assets.packet}:{}),created:graph.created,removed:graph.removed};frame.packet=packet;if(assets)frame.transfer.push(...assets.transfer);}
  const encodedAt=performance.now();
  frame.metadata={reset,eventSerial,damage:presentation.damage,publication:{readMs:encodeAt-readAt,encodeMs:encodedAt-encodeAt},transport:{...wire.status(),...(assetMode?{version:5,assets:{...definitions().status(),published:!!assets,numericBytes:assets?assets.packet.count*8:0}}:{}),containerStorage:retainContainers?'retained':'fresh',recordsCreated:frame.packet.created?.length,recordsRemoved:frame.packet.removed?.length,...(packed?{trajectory:trajectoryWriter.status()}:{}),numericBytes:frame.packet.count*8,transferredBytes:frame.transfer.reduce((n,b)=>n+b.byteLength,0)},sounds:sounds.splice(0)};
  return frame;
 }
 function publish(){if(inFlight>=3)return;const frame=snapshot();inFlight++;port.postMessage({type:'frame',packet:frame.packet,metadata:frame.metadata,sent:performance.timeOrigin+performance.now()},frame.transfer);}
 // Every tick in a fleet publication has a complete interpolation sample.
 // Transfer a pair together when the worker owes two ticks. A command can
 // observe only a committed boundary and the decoder receives both in order.
 function pump(){
  if(!running||!core||core.isPaused())return;
  try{
   const now=performance.now();debt+=(now-lastWall)/1000*core.modelRate();lastWall=now;
   const paired=transport==='fleet-view-v1',started=now;
   if(paired){
    if(inFlight<3){
     const frames:EncodedFrame[]=[];
     while(debt>=DT&&frames.length<Math.min(2,3-inFlight)&&!core.isPaused()&&(!frames.length||performance.now()-started<12)){
      core.step(1);debt-=DT;frames.push(snapshot());
     }
     if(frames.length){
      const sent=performance.timeOrigin+performance.now();
      inFlight+=frames.length;
      port.postMessage({type:'frames',frames:frames.map(f=>({packet:f.packet,metadata:f.metadata,sent}))},frames.flatMap(f=>f.transfer));
     }
    }
   }else{
    let steps=0;
    while(debt>=DT&&steps<8&&!core.isPaused()&&performance.now()-started<12){core.step(1);debt-=DT;steps++;}
    if(steps)publish();
   }
   const rate=core.missionFactor()>1?Math.max(.0001,core.modelRate()):1;
   if(paired&&inFlight>=3){waitingForCredit=true;return;}
   const delay=(((paired?2:1)*DT-debt)*1000/rate)-(paired?performance.now()-started:0);
   timer=setTimeout(pump,Math.max(0,delay));
  }catch(error){running=false;port.postMessage({type:'fatal',error:fault(error)});}
 }
 function dispose(){
  running=false;clearTimeout(timer);
  try{core?.dispose();}finally{core=null;wire?.reset();wire=null;mountSchemas.reset();publicationCache.reset();trajectoryWriter.reset();assetRegistry?.reset();assetRegistry=null;critical.clear();eventSeen.clear();sounds.length=0;for(const key of Object.keys(view))delete view[key];}
 }
 async function execute(message:Command):Promise<unknown>{
  const {id,method,args}=message;if(id<=sequence)throw Error('Simulation commands must be ordered.');sequence=id;
  if(method==='initialize'){
   if(initialized)throw Error('Simulation is already initialized.');initialized=true;
   const host=libraries.VFSimulationHost.create(args[0]),requested=new URLSearchParams(host.search).get('transport');
   transport=['legacy-eager','projection-v1','numeric-v1','retained-v1','lanes-v1','packed-v1','assets-v1','projectile-visual-v1','fleet-view-v1'].includes(requested||'')?requested as string:['packet','packet-v2','packet-v3'].includes(requested||'')?'packet-v3':'legacy';
   automaticTransport=requested===null;
   freshPublication=new URLSearchParams(host.search).get('publication')==='fresh';
   host.view=(name,args)=>{if(name==='queueFleetFailure')rememberEvent(args[0]);};
   host.sound=event=>{if(!record(event))throw Error('Invalid presentation sound.');if(sounds.length===512)sounds.shift();sounds.push({...event,serial:++soundSerial});};
   core=libraries.VFSimulationCore.create(host);await core.ready;
   return{sourceHash:libraries.VFSimulationCore.sourceHash,kernelHash:libraries.VFSimulationCore.kernelHash,transport,documentAvailable:typeof(globalThis as {document?:unknown}).document!=='undefined'};
  }
  const engine=world();
  if(method==='barrier'||method==='committed'){const state=engine.state();return{tick:state.tick,sim:state.sim,rng:engine.rng(),paused:engine.isPaused(),running,inFlight,debtSeconds:debt,sequence};}
  if(method==='play'){waitingForCredit=false;running=args[0]===true;clearTimeout(timer);engine.pause(!running);lastWall=performance.now();debt=0;if(running)timer=setTimeout(pump,0);return running;}
  if(method==='snapshot')return snapshot();
  if(method==='transportDiagnostic')return wire?.diagnostic?.()||null;
  if(method==='invariants'){const test=engine.api.__test;if(!record(test)||typeof test.invariants!=='function')throw Error('Missing physical diagnostics.');return Reflect.apply(test.invariants,test,[]);}
  if(method==='inspect'){const id=args[0];if(!Number.isSafeInteger(id))throw Error('Invalid inspection actor.');return{tick:engine.state().tick,id,systems:engine.inspect(id as number)};}
  if(method==='command'){
   const wasPaused=engine.isPaused();
   engine.input(args[3]);const result=engine.invoke(args[0] as string,args[1] as unknown[],args[2] as number[]|undefined);
   if(args[0]==='setSimulationSpeed'){waitingForCredit=false;debt=0;lastWall=performance.now();clearTimeout(timer);if(running)timer=setTimeout(pump,0);}
   else if(wasPaused!==engine.isPaused()){lastWall=performance.now();debt=0;waitingForCredit=false;clearTimeout(timer);if(running&&!engine.isPaused())timer=setTimeout(pump,0);}
   return result;
  }
  if(method==='advance'){if(running)throw Error('Pause before manual stepping.');engine.step(args[0] as number);const state=engine.state();return{tick:state.tick,sim:state.sim,rng:engine.rng()};}
  if(method==='combatTrial'||method==='profile')return runDiagnostic(engine,method,args);
  if(method==='viewport'){engine.viewport(args[0] as {width:number;height:number});return true;}
  if(method==='dispose'){dispose();return true;}
  const wasPaused=engine.isPaused();const result=engine.call(method,args);
  if(wasPaused!==engine.isPaused()){lastWall=performance.now();debt=0;waitingForCredit=false;clearTimeout(timer);if(running&&!engine.isPaused())timer=setTimeout(pump,0);}
  return result;
 }
 port.onmessage=({data})=>{
  if(record(data)&&data.releaseVisual instanceof ArrayBuffer){if(transport==='projectile-visual-v1'||transport==='fleet-view-v1')(wire as ReturnType<typeof projectileVisualEncoder>)?.recycleVisual(data.releaseVisual,data.visualLease as import('../presentation/numeric-arena').ArenaRelease);return;}
  if(record(data)&&data.release instanceof ArrayBuffer){wire?.recycle(data.release);if(data.releaseAssets instanceof ArrayBuffer)assetRegistry?.recycle(data.releaseAssets);if(data.frameCredit){inFlight=Math.max(0,inFlight-1);if(waitingForCredit&&running){waitingForCredit=false;timer=setTimeout(pump,0);}}if(Number.isSafeInteger(data.eventsAck))for(const [id,row]of critical)if(row.serial<=(data.eventsAck as number))critical.delete(id);return;}
  queue=queue.then(async()=>{try{const message=command(data),value=await execute(message);if(encoded(value))port.postMessage({id:message.id,value:{packet:value.packet,metadata:value.metadata}},value.transfer);else port.postMessage({id:message.id,value});}catch(error){port.postMessage({id:record(data)?data.id:undefined,error:fault(error)});}});
 };
 port.start?.();return()=>{try{dispose();}finally{port.onmessage=null;port.close?.();}};
}
