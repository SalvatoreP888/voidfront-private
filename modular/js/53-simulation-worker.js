/* The worker runs the shipping simulation, with ordered tick-boundary RPC. */
(function(root){'use strict';
 function workerMain(port=globalThis){
  let core=null,host=null,queue=Promise.resolve(),sequence=0,wire=null,running=false,timer=0,lastWall=0,debt=0,inFlight=0;
  const view={},DT=1/60,sounds=[];let soundSerial=0;
  function snapshot(){
   wire??=VFFrameWire.encoder({omitUndefined:true});const state=core.state();
   for(const [k,v]of Object.entries(state))if(!['camera','selected','mode','paused'].includes(k))view[k]=v;
   view.physics=core.api.__physics.status();view.execution={debtSeconds:debt,requestedSpeed:core.state().options.speed,modelRate:core.api.__battleTime.modelRate(),missionSecondsPerModelSecond:core.api.__battleTime.factor(),missionTime:core.api.__battleTime.missionTime(),running,tickSeconds:DT};
   view.presentation=core.api.__frameSource.read();
   const encoded=wire.encode(view);encoded.metadata={damage:view.presentation.damage,transport:{...wire.status(),numericBytes:encoded.packet.count*8,transferredBytes:encoded.transfer.reduce((n,b)=>n+b.byteLength,0)},sounds:sounds.splice(0)};return encoded;
  }
  function publish(){if(inFlight>=3)return;const frame=snapshot();inFlight++;port.postMessage({type:'frame',packet:frame.packet,metadata:frame.metadata,sent:performance.timeOrigin+performance.now()},frame.transfer);}
  function pump(){
   if(!running||core.api.__studio.paused())return;
   try{const now=performance.now();debt+=(now-lastWall)/1000*core.api.__battleTime.modelRate();lastWall=now;const started=now;let steps=0;
    while(debt>=DT&&steps<8&&!core.api.__studio.paused()&&performance.now()-started<12){core.step(1);debt-=DT;steps++;}
    if(steps)publish();timer=setTimeout(pump,Math.max(0,(DT-debt)*1000/(core.api.__battleTime.factor()>1?Math.max(.0001,core.api.__battleTime.modelRate()):1)));
   }catch(error){running=false;port.postMessage({type:'fatal',error:{message:error.message,stack:error.stack}});}
  }
  async function execute(message){
   const {id,method,args=[]}=message;if(!Number.isSafeInteger(id)||id<=sequence)throw Error('Simulation commands must be ordered.');sequence=id;
   if(method==='initialize'){
    if(core)throw Error('Simulation is already initialized.');host=VFSimulationHost.create(args[0]);host.sound=e=>{if(sounds.length===512)sounds.shift();sounds.push({...e,serial:++soundSerial});};core=VFSimulationCore.create(host);await core.ready;return{sourceHash:VFSimulationCore.sourceHash,documentAvailable:typeof document!=='undefined'};
   }
   if(!core)throw Error('Simulation has not initialized.');
   if(method==='play'){running=args[0]===true;clearTimeout(timer);core.api.__studio.pause(!running);lastWall=performance.now();debt=0;if(running)timer=setTimeout(pump,0);return running;}
   if(method==='snapshot')return snapshot();
   if(method==='command'){const input=args[3];if(input){for(const [id,value]of Object.entries(input.controls||{})){const row=host.control(id);if(typeof value.value==='string')row.value=value.value;if(typeof value.checked==='boolean')row.checked=value.checked;}if(input.view)core.api.__studio.view(input.view);}const result=core.invoke(args[0],args[1],args[2]);if(args[0]==='setSimulationSpeed'){debt=0;lastWall=performance.now();clearTimeout(timer);if(running)timer=setTimeout(pump,0);}return result;}
   if(method==='advance'){if(running)throw Error('Pause before manual stepping.');core.step(args[0]);return{tick:core.state().tick,sim:core.state().sim,rng:core.rng()};}
   if(method==='combatTrial'){
    const config=args[0],options=args[1]||{};await core.api.__v3.start(config);core.api.__studio.pause(true);const primary=core.state().ships.filter(s=>s.alive),limit=Math.min(300,Math.max(1,options.limit||210));
    if(options.mirror)for(const s of primary){const other=primary.find(b=>b.team!==s.team);if(other){const x=s.x,y=s.y;s.x=s.px=other.x;s.y=s.py=other.y;other.x=other.px=x;other.y=other.py=y;s.angle+=Math.PI;other.angle+=Math.PI;for(const b of [s,other]){b.turret+=Math.PI;for(const m of [...(b.componentState?.mounts||[]),...(b.arsenal?.mounts||[])])if(m)m.angle+=Math.PI;}break;}}core.api.__test.refreshSpatialIndex();
    let first=null,loss=null,resultKind=null;const started=performance.now();
    for(let n=0;n<limit*60;n++){core.step(1);const state=core.state();if(first===null&&primary.some(s=>s.lastShot>=0))first=state.sim;if(primary.some(s=>!s.alive)){loss=state.sim;resultKind='hull lost';break;}if(primary.some(s=>s.fleetCondition?.condition==='disabled'&&state.sim-s.fleetCondition.since>=3)){loss=state.sim;resultKind='disabled';break;}}
    const state=core.state();return{firstDischarge:first,loss,elapsed:first===null?null:(loss??state.sim)-first,result:resultKind||'timeout',sim:state.sim,tick:state.tick,wallMs:performance.now()-started,ships:primary.map(s=>({id:s.id,team:s.team,alive:s.alive,position:{x:s.x,y:s.y,angle:s.angle,vx:s.vx,vy:s.vy},fleetPlan:core.api.__fleetWarfare.planner().states.find(([id])=>id===s.id)?.[1],hull:s.hp/s.d.hp,shots:s.componentState?.shots||0,energy:s.componentState?.energy,ammo:s.catastrophe?.magazines.reduce((n,m)=>n+m.reserve,0),role:s.pilot?.fleetRole,condition:s.fleetCondition,decision:s.pilot?.fleetReason,systems:s.systems,output:{...s.componentState?.output},reactors:s.catastrophe?.reactors.map(r=>({status:r.status,health:r.health,charge:r.charge})),equipment:s.model.blueprint.parts.flatMap((p,i)=>VFComponents.weapons[p.kind]||['bridge','ammo','reactor'].includes(p.kind)?[{kind:p.kind,health:s.componentState.health[i],power:core.api.__shipSystems.power(s,i)}]:[])})),stats:core.api.__fleetWarfare.stats(),invariants:core.api.__test.invariants()};
   }
   if(method==='profile'){
    const ticks=args[0];if(!Number.isInteger(ticks)||ticks<1||ticks>10000)throw Error('Invalid profile length.');
    core.api.__test.perf(true);const values=[],fired=new Set(),start=core.state().sim;let peakRounds=0;
    for(let i=0;i<ticks;i++){const at=performance.now();core.step(1);values.push(performance.now()-at);const s=core.state();peakRounds=Math.max(peakRounds,s.rounds.length);for(const b of s.ships)if(b.lastShot>=start)fired.add(b.id);}
    const state=core.state();return{ticks,simulatedSeconds:state.sim-start,values,shipsThatFired:fired.size,peakRounds,invariants:core.api.__test.invariants(),rosterMismatches:core.api.__test.rosterAudit().mismatches.length,physics:core.api.__physics.status(),timings:core.api.__test.perf(),exotic:core.api.__exotic?.controller()?.diagnostic(),fleet:core.api.__fleetWarfare?.stats(),roles:core.api.__fleetWarfare?.planner().states.map(([id,s])=>({id,role:s.role,phase:s.phase}))};
   }
   if(method==='viewport'){core.viewport(args[0]);return true;}
   if(method==='dispose'){running=false;clearTimeout(timer);core.dispose();return true;}
   const [owner,key,...rest]=method.split('.');
   if(rest.length||!['__v3','__studio','__shipyard','__shipSystems','__catastrophe','__living','__debris'].includes(owner)||typeof core.api[owner]?.[key]!=='function')throw Error('Unknown simulation command: '+method);
   return await core.api[owner][key](...args.map(core.resolve));
  }
  port.onmessage=({data})=>{if(data.release){wire?.recycle(data.release);if(data.frameCredit)inFlight=Math.max(0,inFlight-1);return;}queue=queue.then(async()=>{try{const value=await execute(data);if(value?.packet&&value.transfer)port.postMessage({id:data.id,value:{packet:value.packet,metadata:value.metadata}},value.transfer);else port.postMessage({id:data.id,value});}catch(error){port.postMessage({id:data.id,error:{message:error.message,stack:error.stack}});}});};
  port.start?.();return()=>{running=false;clearTimeout(timer);core?.dispose();port.close?.();};
 }
 async function source(){
  const scripts=[...document.scripts],paths=s=>s.dataset.vfModule||s.getAttribute('src')||'',cut=scripts.findIndex(s=>paths(s).endsWith('js/03-main.js'));
  if(cut<0)throw Error('Cannot locate the canonical engine scripts.');
  const dependencies=scripts.slice(0,cut).filter(s=>paths(s).startsWith('js/')&&!/\/(18-input-controller|37-sci-fi-inspector|53-simulation-worker)\.js$/.test(paths(s)));
  const sources=await Promise.all(dependencies.map(async s=>{if(!s.src)return s.textContent;const response=await fetch(s.src);if(!response.ok)throw Error('Cannot load simulation dependency '+paths(s));return response.text();}));
  return 'globalThis.window=globalThis;\n'+sources.join('\n;\n')+'\n('+workerMain.toString()+')();';
 }
 async function create(options={}){
  let worker,shutdown=null,execution=options.execution==='main'?'main':'worker';
  if(execution==='worker'){
   let url;try{url=URL.createObjectURL(new Blob([await source()],{type:'text/javascript'}));worker=new Worker(url);}catch(error){if(options.allowFallback===false)throw error;execution='main';}finally{if(url)URL.revokeObjectURL(url);}
  }
  if(execution==='main'){const channel=new MessageChannel();worker=channel.port1;shutdown=workerMain(channel.port2);}
  const pending=new Map(),decoder=VFFrameWire.decoder();let serial=0,closed=false,failed=null,initializing=true,lastMetadata={};
  const rejectAll=error=>{for(const p of pending.values()){clearTimeout(p.timer);p.reject(error);}pending.clear();};
  function fail(error){if(failed||closed)return;failed=error;rejectAll(error);if(!initializing)options.onError?.(error);}
  const release=(packet,frameCredit)=>{if(!closed)worker.postMessage({release:packet.numbers,frameCredit},[packet.numbers]);};
  function decode(packet,metadata,frameCredit=false){lastMetadata=metadata||{};options.onBeforeFrame?.(lastMetadata);const state=decoder.apply(packet);release(packet,frameCredit);return state;}
  worker.onmessage=({data})=>{try{
   if(data.type==='frame'){const state=decode(data.packet,data.metadata,true);options.onFrame?.(state,{...data.metadata,sent:data.sent,received:performance.timeOrigin+performance.now()});return;}
   if(data.type==='fatal'){const error=Error(data.error.message);error.stack=data.error.stack;fail(error);return;}
   const p=pending.get(data.id);if(!p)return;pending.delete(data.id);clearTimeout(p.timer);if(data.error){const error=Error(data.error.message);error.stack=data.error.stack;p.reject(error);}else p.resolve(data.value?.packet?decode(data.value.packet,data.value.metadata):data.value);
  }catch(error){fail(error);}};
  worker.onerror=e=>fail(Error('Simulation worker: '+e.message));worker.onmessageerror=()=>fail(Error('Simulation message could not be decoded.'));worker.start?.();
  function call(method,...args){if(closed||failed)return Promise.reject(failed||Error('Simulation worker is closed.'));const id=++serial;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>fail(Error('Simulation command timed out: '+method)),['advance','profile','combatTrial'].includes(method)?3600000:120000);pending.set(id,{resolve,reject,timer});try{worker.postMessage({id,method,args});}catch(error){fail(error);}});}
  function close(){if(closed)return;closed=true;shutdown?.();worker.terminate?.();worker.close?.();rejectAll(Error('Simulation worker closed.'));}
  const {onFrame,onError,onBeforeFrame,...hostOptions}=options;hostOptions.search??=location.search;
  let ready;try{ready={...await call('initialize',hostOptions),execution};initializing=false;}
  catch(error){close();if(execution==='worker'&&options.allowFallback!==false)return create({...options,execution:'main'});throw error;}
  return{ready,call,advance:n=>call('advance',n),play:on=>call('play',on),snapshot:()=>call('snapshot'),get metadata(){return lastMetadata;},barrier:()=>call('__v3.status'),capture:()=>call('__v3.capture'),load:save=>call('__v3.load',save),close};
 }
 root.VFSimulationWorker={create};
})(globalThis);
