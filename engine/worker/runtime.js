/* Ordered worker/fallback runtime. The same module owns both execution paths. */
export function workerMain(port=globalThis){
  let core=null,host=null,queue=Promise.resolve(),sequence=0,wire=null,running=false,timer=0,lastWall=0,debt=0,inFlight=0,transport='legacy';
  const view={},DT=1/60,sounds=[],critical=new Map(),eventSeen=new Set();let soundSerial=0,eventSerial=0,worldRevision=null;
  function rememberEvent(e){if(e?.id&&!eventSeen.has(e.id)){eventSeen.add(e.id);critical.set(e.id,{serial:++eventSerial,event:e});}}
  function snapshot(){
   wire??=(transport==='legacy'?VFFrameWire:VFEngine.FramePacket).encoder({omitUndefined:true,presentationOnly:transport==='projection-v1'});const state=core.state();
   for(const [k,v]of Object.entries(state))if(!['camera','selected','mode','paused'].includes(k))view[k]=v;
   view.physics=core.api.__physics.status();view.execution={debtSeconds:debt,requestedSpeed:core.state().options.speed,modelRate:core.api.__battleTime.modelRate(),missionSecondsPerModelSecond:core.api.__battleTime.factor(),missionTime:core.api.__battleTime.missionTime(),running,tickSeconds:DT};
   const readAt=performance.now();view.presentation=core.api.__frameSource.read();const revision=view.presentation.runtime.worldRevision;
   let reset=false;if(worldRevision!==null&&worldRevision!==revision){wire.reset();critical.clear();eventSeen.clear();reset=true;}worldRevision=revision;
   if(wire.stamp)core.api.__frameSource.stamp(wire.stamp);
   for(const e of view.presentation.committed)rememberEvent(e);
   const recentEvents=new Set(view.presentation.committed.map(e=>e.id));for(const id of eventSeen)if(!recentEvents.has(id)&&!critical.has(id))eventSeen.delete(id);
   view.presentation.committed=Array.from(critical.values(),r=>r.event);
   const encodeAt=performance.now(),encoded=wire.encode(view),encodedAt=performance.now();encoded.metadata={reset,eventSerial,damage:view.presentation.damage,publication:{readMs:encodeAt-readAt,encodeMs:encodedAt-encodeAt},transport:{...wire.status(),numericBytes:encoded.packet.count*8,transferredBytes:encoded.transfer.reduce((n,b)=>n+b.byteLength,0)},sounds:sounds.splice(0)};return encoded;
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
    if(core)throw Error('Simulation is already initialized.');host=VFSimulationHost.create(args[0]);const requested=new URLSearchParams(host.search).get('transport');transport=requested==='projection-v1'?'projection-v1':['packet','packet-v2','packet-v3'].includes(requested)?'packet-v3':'legacy';host.view=(name,args)=>{if(name==='queueFleetFailure')rememberEvent(args[0]);};host.sound=e=>{if(sounds.length===512)sounds.shift();sounds.push({...e,serial:++soundSerial});};core=VFSimulationCore.create(host);await core.ready;return{sourceHash:VFSimulationCore.sourceHash,kernelHash:VFSimulationCore.kernelHash,transport,documentAvailable:typeof document!=='undefined'};
   }
   if(!core)throw Error('Simulation has not initialized.');
   if(method==='barrier'||method==='committed'){const state=core.state();return{tick:state.tick,sim:state.sim,rng:core.rng(),paused:core.api.__studio.paused(),running,inFlight,debtSeconds:debt,sequence};}
   if(method==='play'){running=args[0]===true;clearTimeout(timer);core.api.__studio.pause(!running);lastWall=performance.now();debt=0;if(running)timer=setTimeout(pump,0);return running;}
   if(method==='snapshot')return snapshot();
   if(method==='transportDiagnostic')return wire?.diagnostic?.()||null;
   if(method==='inspect'){const id=args[0];if(!Number.isSafeInteger(id))throw Error('Invalid inspection actor.');return{tick:core.state().tick,id,systems:core.api.__shipSystems.inspect(id)};}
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
    core.api.__test.perf(true);const values=[],physicsPhases={solverMs:[],publishMs:[],contactMs:[]},fired=new Set(),start=core.state().sim;let peakRounds=0;
    for(let i=0;i<ticks;i++){const at=performance.now();core.step(1);values.push(performance.now()-at);const physics=core.api.__physics.status();for(const key of Object.keys(physicsPhases))if(Number.isFinite(physics[key]))physicsPhases[key].push(physics[key]);const s=core.state();peakRounds=Math.max(peakRounds,s.rounds.length);for(const b of s.ships)if(b.lastShot>=start)fired.add(b.id);}
    const state=core.state();return{ticks,simulatedSeconds:state.sim-start,values,physicsPhases,shipsThatFired:fired.size,peakRounds,invariants:core.api.__test.invariants(),rosterMismatches:core.api.__test.rosterAudit().mismatches.length,physics:core.api.__physics.status(),timings:core.api.__test.perf(),exotic:core.api.__exotic?.controller()?.diagnostic(),fleet:core.api.__fleetWarfare?.stats(),roles:core.api.__fleetWarfare?.planner().states.map(([id,s])=>({id,role:s.role,phase:s.phase}))};
   }
   if(method==='viewport'){core.viewport(args[0]);return true;}
   if(method==='dispose'){running=false;clearTimeout(timer);core.dispose();return true;}
   const [owner,key,...rest]=method.split('.');
   if(rest.length||!['__v3','__studio','__shipyard','__shipSystems','__catastrophe','__living','__debris'].includes(owner)||typeof core.api[owner]?.[key]!=='function')throw Error('Unknown simulation command: '+method);
   return await core.api[owner][key](...args.map(core.resolve));
  }
  port.onmessage=({data})=>{if(data.release){wire?.recycle(data.release);if(data.frameCredit)inFlight=Math.max(0,inFlight-1);if(Number.isSafeInteger(data.eventsAck))for(const [id,row]of critical)if(row.serial<=data.eventsAck)critical.delete(id);return;}queue=queue.then(async()=>{try{const value=await execute(data);if(value?.packet&&value.transfer)port.postMessage({id:data.id,value:{packet:value.packet,metadata:value.metadata}},value.transfer);else port.postMessage({id:data.id,value});}catch(error){port.postMessage({id:data.id,error:{message:error.message,stack:error.stack}});}});};
  port.start?.();return()=>{running=false;clearTimeout(timer);port.onmessage=null;core?.dispose();wire?.reset();critical.clear();eventSeen.clear();sounds.length=0;core=null;host=null;port.close?.();};
 }
