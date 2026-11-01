from pathlib import Path
changes={}
def edit(path,old,new,count=1):
 s=changes.get(path,Path(path).read_text());assert s.count(old)==count,(path,old[:100],s.count(old));changes[path]=s.replace(old,new)
p='modular/js/44-unified-compute.js'
old='return Object.freeze({VERSION,INPUT,OUTPUT,SHADER,run,metrics,prepare:context});'
new='''// Unified initialization compiles only pipelines that this rule set actually
// uses. Do not initialize the unrelated legacy swarm/contact/topology engine.
async function create(gpuOrContext){
 const borrowed=!!(gpuOrContext?.device&&gpuOrContext?.adapter);
 const ctx=borrowed?gpuOrContext:await globalThis.VoidfrontCompute.GpuContext.create(gpuOrContext,{label:'Voidfront Unified simulation'});
 const device=ctx.device;
 let engine=null;
 try{
  const c=await context(device);
  engine={kind:VERSION,device,adapter:ctx.adapter,_ctx:ctx,_ownsDevice:!borrowed,ready:false,disposed:false,onLost:null,onError:null,metrics:c.metrics,selfTests:[],
   status(){return{kind:VERSION,ready:this.ready,contextId:ctx.id,tests:this.selfTests,metrics:{...c.metrics},adapter:{vendor:ctx.adapter.info?.vendor,architecture:ctx.adapter.info?.architecture,device:ctx.adapter.info?.device,description:ctx.adapter.info?.description},limits:{maxBufferSize:device.limits.maxBufferSize,maxStorageBufferBindingSize:device.limits.maxStorageBufferBindingSize}};},
   loseDevice(){if(!this.disposed)device.destroy();},
   dispose(){if(this.disposed)return;this.disposed=true;this.ready=false;if(!borrowed)ctx.dispose();}
  };
  device.lost.then(info=>{if(engine.disposed)return;engine.ready=false;engine.onLost?.(info);});
  device.addEventListener('uncapturederror',event=>{event.preventDefault();if(engine.disposed)return;engine.ready=false;engine.onError?.(event.error);});
  const s={id:1,vx:2,vy:-3,angle:.25,driveOmega:.1,impactSpin:0};
  const shield={eligible:true,power:1,regen:24,delay:1,focus:null,fedSurge:1,banks:Array.from({length:4},()=>({energy:4,cap:10,lastHit:-10,rebootUntil:-1,online:true}))};
  const out=await run(device,[{s,moving:false,shield}],1/60,5);
  const passed=out[0]===2&&out[1]===-3&&out[11]===1&&Math.abs(out[12]-4.1)<1e-5;
  engine.selfTests.push({name:'Unified GPU identity, inert state and shield recharge',passed});
  if(!passed)throw Error('Unified GPU startup self-test failed');
  engine.ready=true;return engine;
 }catch(error){if(engine)engine.dispose();else if(!borrowed)ctx.dispose();throw error;}
}
return Object.freeze({VERSION,INPUT,OUTPUT,SHADER,run,metrics,create,prepare:context});'''
edit(p,old,new)
p='modular/js/03-main.js'
edit(p,"if(simulation.preference==='cpu'){cpuSimulation('Compatibility simulation selected. All factions, shields, damage and construction are preserved.');return;}","""if(simulation.preference==='cpu'){cpuSimulation('Compatibility simulation selected. All factions, shields, damage and construction are preserved.');return;}
 if(!force&&!injectedCtx&&simulation.engine?.ready&&((simulation.engine.kind===UnifiedCompute.VERSION)===simulationNextEnabled)){simulationUI();return;}""")
edit(p,"const pending=window.VoidfrontCompute.ComputeEngine.create(injectedCtx||navigator.gpu);", "const pending=simulationNextEnabled?UnifiedCompute.create(injectedCtx||navigator.gpu):window.VoidfrontCompute.ComputeEngine.create(injectedCtx||navigator.gpu);")
edit(p,"if(!residentStatusCached().graduated){cpuSimulation", "if(simulationNextEnabled||!residentStatusCached().graduated){cpuSimulation")
edit(p,"root.dispatchEvent(new CustomEvent('vf-battle-change'));return v2Configuration();", "root.dispatchEvent(new CustomEvent('vf-battle-change'));if(simulation.preference!=='cpu')queueMicrotask(()=>selectSimulation(simulation.preference));return v2Configuration();")
edit(p,"root.dispatchEvent(new CustomEvent('vf-battle-change'));return report;", "root.dispatchEvent(new CustomEvent('vf-battle-change'));if(simulation.preference!=='cpu')queueMicrotask(()=>selectSimulation(simulation.preference));return report;")
p='modular/js/43-simulation-next.js'
edit(p,"const VERSION='simulation-next-v1',EPS=1e-10;", """const VERSION='simulation-next-v1',EPS=1e-10;
const FIXED_DT=1/60,LINEAR_LIGHT=-Math.expm1(-FIXED_DT/.10)/FIXED_DT,LINEAR_HEAVY=-Math.expm1(-FIXED_DT/.32)/FIXED_DT,
 ANGULAR_LIGHT=-Math.expm1(-FIXED_DT/.12)/FIXED_DT,ANGULAR_HEAVY=-Math.expm1(-FIXED_DT/.30)/FIXED_DT;""")
edit(p,"![dx,dy,rvx,rvy,speed,horizon].every(Number.isFinite)","!Number.isFinite(dx)||!Number.isFinite(dy)||!Number.isFinite(rvx)||!Number.isFinite(rvy)||!Number.isFinite(speed)||!Number.isFinite(horizon)")
edit(p,"for(const t of [q/a,q===0?Infinity:c/q])if(t>=0&&t<time)time=t;","const t0=q/a,t1=q===0?Infinity:c/q;if(t0>=0&&t0<time)time=t0;if(t1>=0&&t1<time)time=t1;")
edit(p,"![vx,vy,wantedX,wantedY,maxAcceleration,dt].every(Number.isFinite)","!Number.isFinite(vx)||!Number.isFinite(vy)||!Number.isFinite(wantedX)||!Number.isFinite(wantedY)||!Number.isFinite(maxAcceleration)||!Number.isFinite(dt)")
edit(p,"const response=-Math.expm1(-dt/(heavy?.32:.10))/dt;","const response=dt===FIXED_DT?(heavy?LINEAR_HEAVY:LINEAR_LIGHT):-Math.expm1(-dt/(heavy?.32:.10))/dt;")
edit(p,"![angle,heading,omega,maxTurn,inertia,authority,dt].every(Number.isFinite)","!Number.isFinite(angle)||!Number.isFinite(heading)||!Number.isFinite(omega)||!Number.isFinite(maxTurn)||!Number.isFinite(inertia)||!Number.isFinite(authority)||!Number.isFinite(dt)")
edit(p,"const response=-Math.expm1(-dt/(heavy?.30:.12))/dt;","const response=dt===FIXED_DT?(heavy?ANGULAR_HEAVY:ANGULAR_LIGHT):-Math.expm1(-dt/(heavy?.30:.12))/dt;")
p='tools/regress_unified_gpu.mjs'
edit(p,"launchBrowser(['--enable-unsafe-webgpu','--use-angle=swiftshader'])", "launchBrowser(['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-angle=vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--disable-vulkan-surface'])")
edit(p,"await gotoApp(page,resolveBaseUrl());await waitAppReady(page);", "await gotoApp(page,resolveBaseUrl());await waitAppReady(page);await page.waitForFunction(()=>!vf().__compute.status().checking&&!vf().__graphics.status().checking,{timeout:60000,polling:100});")
for path,content in changes.items():Path(path).write_text(content)
