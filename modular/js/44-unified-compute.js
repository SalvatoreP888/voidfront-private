/* GPU-authoritative mounted-thruster allocation, inertial flight and banked
 * shield recharge. Host owns tactical decisions, exact hull contacts and
 * ordered damage. One submission + compact readback per fixed tick, not a
 * per-ship GPU/CPU round-trip. No entity caps or asynchronous state writes.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFUnifiedCompute=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const VERSION='unified-compute-v1',INPUT=64,OUTPUT=20;
const SHADER=String.raw`
struct Row { v:array<f32,64> };
struct Result { v:array<f32,20> };
@group(0) @binding(0) var<storage,read> rows:array<Row>;
@group(0) @binding(1) var<storage,read> axes:array<vec4<f32>>;
@group(0) @binding(2) var<storage,read_write> throttle:array<f32>;
@group(0) @binding(3) var<storage,read_write> results:array<Result>;
@group(0) @binding(4) var<uniform> limits:vec4<u32>;
fn wrap(a:f32)->f32 { return atan2(sin(a),cos(a)); }
@compute @workgroup_size(64) fn flight(@builtin(global_invocation_id) id:vec3<u32>){
 let i=id.x;if(i>=limits.x){return;}let s=rows[i];var o:Result;
 let dt=s.v[27];let angle=s.v[2];let impact=s.v[4];let heavy=s.v[16]>0.5;
 o.v[0]=s.v[0];o.v[1]=s.v[1];o.v[2]=s.v[3];o.v[3]=impact;o.v[4]=angle;o.v[5]=s.v[3]+impact;o.v[11]=s.v[56];
 if(s.v[26]>0.5){
  let velocity=vec2<f32>(s.v[0],s.v[1]);let desired=vec2<f32>(s.v[5],s.v[6]);
  let response=(1.0-exp(-dt/select(0.10,0.32,heavy)))/dt;
  var acceleration=(desired-velocity)*response;let magnitude=length(acceleration);
  if(magnitude>s.v[7]&&magnitude>0.0){acceleration*=s.v[7]/magnitude;}
  let error=wrap(s.v[57]-angle);let authority=s.v[11];let inertia=s.v[10];
  let stopping=sqrt(max(0.0,2.0*authority/inertia*abs(error)))*0.85;
  let targetRate=sign(error)*min(s.v[8],min(stopping,abs(error)/select(0.16,0.4,heavy)));
  let angularResponse=(1.0-exp(-dt/select(0.12,0.30,heavy)))/dt;
  let demand=clamp((targetRate-s.v[3]-impact)*angularResponse*inertia,-authority,authority);
  let ca=cos(angle);let sa=sin(angle);let fs=s.v[12];let ts=s.v[11];
  let wanted=vec3<f32>((acceleration.x*ca+acceleration.y*sa)*s.v[9]/fs,(-acceleration.x*sa+acceleration.y*ca)*s.v[9]/fs,demand/ts);
  let begin=u32(s.v[17]);let count=u32(s.v[18]);let scratch=u32(s.v[19]);let power=clamp(s.v[13],0.0,1.0);
  for(var j=0u;j<count;j++){throttle[scratch+j]=0.0;}
  var actual=vec3<f32>(0.0);var effort=0.0;
  for(var iteration=0u;iteration<4u;iteration++){
   let r=wanted-actual;
   let v=vec3<f32>(s.v[20]*r.x+s.v[21]*r.y+s.v[22]*r.z,s.v[21]*r.x+s.v[23]*r.y+s.v[24]*r.z,s.v[22]*r.x+s.v[24]*r.y+s.v[25]*r.z);
   actual=vec3<f32>(0.0);
   for(var j=0u;j<count;j++){
    let axis=axes[begin+j];let u=clamp(throttle[scratch+j]+dot(axis.xyz,v),select(-power,0.0,axis.w>0.5),power);
    throttle[scratch+j]=u;actual+=axis.xyz*u;if(iteration==3u){effort=max(effort,abs(u));}
   }
  }
  let force=actual.xy*fs;let vel=velocity+vec2<f32>(force.x*ca-force.y*sa,force.x*sa+force.y*ca)/s.v[9]*dt;
  let spin=s.v[3]+actual.z*ts/inertia*dt;let nextAngle=angle+(spin+impact)*dt;
  let nc=cos(nextAngle);let ns=sin(nextAngle);let cx=s.v[14];let cy=s.v[15];
  o.v[0]=vel.x;o.v[1]=vel.y;o.v[2]=spin;o.v[3]=impact;o.v[4]=nextAngle;o.v[5]=wrap(nextAngle-angle)/dt;
  o.v[6]=(ca-nc)*cx-(sa-ns)*cy;o.v[7]=(sa-ns)*cx+(ca-nc)*cy;o.v[8]=effort;o.v[9]=vel.x*dt;o.v[10]=vel.y*dt;
 }
 for(var j=0u;j<4u;j++){
  let k=36u+j*4u;var energy=s.v[k];let cap=s.v[k+1u];var online=s.v[52u+j];
  if(s.v[28]>0.5){
   let power=clamp(s.v[33],0.0,1.0);let focus=s.v[32];
   if(power<0.09){online=0.0;}else{
    let mult=select(select(0.6,2.2,focus==f32(j)),1.0,focus<0.0);
    let rate=s.v[30]*0.25*mult*power*s.v[34];
    if(s.v[29]-s.v[k+2u]>=s.v[31]&&s.v[29]>=s.v[k+3u]&&energy<cap){energy=min(cap,energy+rate*dt);}
    if(online<0.5&&s.v[29]>=s.v[k+3u]&&energy>=cap*0.15){online=1.0;}
   }
  }
  o.v[12u+j]=energy;o.v[16u+j]=online;
 }
 results[i]=o;
}`;
const contexts=new WeakMap();
function needBuffer(c,key,bytes,usage){
 const size=Math.max(16,Math.ceil(bytes/256)*256),limit=Math.min(c.device.limits.maxBufferSize,c.device.limits.maxStorageBufferBindingSize);
 if(size>limit)throw Error('Unified compute buffer exceeds device limit; no records were truncated.');
 if(!c[key]||c[key].size<size){c[key]?.destroy();c[key]=c.device.createBuffer({label:'Voidfront Unified '+key,size,usage});c.rebind=true;if(key==='axisBuffer')c.axisDirty=true;}
 return c[key];
}
async function context(device){
 let pending=contexts.get(device);if(pending)return pending;
 pending=(async()=>{
  const module=device.createShaderModule({label:'Voidfront Unified physical flight',code:SHADER});
  const info=await module.getCompilationInfo();const errors=info.messages.filter(x=>x.type==='error');if(errors.length)throw Error(errors.map(e=>e.message).join('\n'));
  const pipeline=await device.createComputePipelineAsync({label:'Voidfront Unified flight and shields',layout:'auto',compute:{module,entryPoint:'flight'}});
  const c={device,pipeline,rebind:true,busy:false,drives:new WeakMap(),axisData:new Float32Array(256),axisLength:0,axisDirty:true,input:new Float32Array(0),params:new Uint32Array(4),metrics:{ticks:0,actors:0,axisUploads:0,inputBytes:0,readbackBytes:0,waitMs:0}};
  c.paramsBuffer=device.createBuffer({label:'Voidfront Unified counts',size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  device.lost.then(()=>{contexts.delete(device);for(const k of ['inputBuffer','axisBuffer','scratchBuffer','outputBuffer','readBuffer','paramsBuffer'])c[k]?.destroy();});return c;
 })();contexts.set(device,pending);
 try{return await pending;}catch(e){contexts.delete(device);throw e;}
}
function driveOffset(c,drive){
 let row=c.drives.get(drive);if(row!==undefined)return row;
 row=c.axisLength/4;const needed=c.axisLength+drive.axes.length*4;
 if(needed>c.axisData.length){const a=new Float32Array(Math.max(needed,c.axisData.length*2));a.set(c.axisData);c.axisData=a;}
 for(const q of drive.axes){c.axisData[c.axisLength++]=q.a;c.axisData[c.axisLength++]=q.b;c.axisData[c.axisLength++]=q.c;c.axisData[c.axisLength++]=q.positive?1:0;}
 c.drives.set(drive,row);c.axisDirty=true;return row;
}
function pack(c,jobs,dt,time){
 const length=jobs.length*INPUT;if(c.input.length<length)c.input=new Float32Array(Math.max(length,c.input.length*2));const out=c.input.subarray(0,length);out.fill(0);let scratch=0;
 for(let i=0;i<jobs.length;i++){
  const job=jobs[i],s=job.s,k=i*INPUT,d=job.nextDrive,sh=job.shield;
  out[k]=s.vx;out[k+1]=s.vy;out[k+2]=s.angle;out[k+3]=s.driveOmega||0;out[k+4]=s.impactSpin||0;
  out[k+27]=dt;out[k+56]=s.id;
  if(job.moving&&d){
   out[k+5]=s.aiVel.vx;out[k+6]=s.aiVel.vy;out[k+7]=d.acceleration;out[k+8]=d.turn;out[k+9]=s.bodyMass;out[k+10]=s.bodyInertia;
   out[k+11]=d.drive.torqueScale;out[k+12]=d.drive.forceScale;out[k+13]=s.componentState.output.bridge>0?s.componentState.output.power:0;
   out[k+14]=s.comX||0;out[k+15]=s.comY||0;out[k+16]=s.r>=20?1:0;out[k+17]=driveOffset(c,d.drive);out[k+18]=d.drive.axes.length;out[k+19]=scratch;scratch+=d.drive.axes.length;
   out.set(d.drive.inverse,k+20);out[k+26]=1;out[k+57]=Number.isFinite(job.facing)?job.facing:Math.hypot(s.aiVel.vx,s.aiVel.vy)>.3?Math.atan2(s.aiVel.vy,s.aiVel.vx):s.angle;
  }
  out[k+28]=sh.eligible?1:0;out[k+29]=time;out[k+30]=sh.regen||0;out[k+31]=sh.delay||0;out[k+32]=({forward:0,aft:2,port:3,starboard:1}[sh.focus]??-1);out[k+33]=sh.power||0;out[k+34]=sh.fedSurge||1;
  if(sh.banks)for(let j=0;j<4;j++){const b=sh.banks[j],at=k+36+j*4;out[at]=b.energy;out[at+1]=b.cap;out[at+2]=b.lastHit;out[at+3]=b.rebootUntil;out[k+52+j]=b.online?1:0;}
 }
 return{input:out,scratch};
}
async function run(device,jobs,dt,time){
 if(!jobs.length)return new Float32Array(0);
 const c=await context(device);if(c.busy)throw Error('Overlapping Unified GPU tick');c.busy=true;
 try{
  // Retire unused immutable drive definitions occasionally; this cache is not
  // gameplay state and must not grow forever in long destruction/repair loops.
  if(c.axisLength>262144){c.drives=new WeakMap();c.axisLength=0;c.axisDirty=true;}
  const {input,scratch}=pack(c,jobs,dt,time),bytes=jobs.length*OUTPUT*4,readBytes=bytes+scratch*4,D=c.device;
  needBuffer(c,'inputBuffer',input.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST);
  needBuffer(c,'axisBuffer',c.axisLength*4,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST);
  needBuffer(c,'scratchBuffer',scratch*4,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC);
  needBuffer(c,'outputBuffer',bytes,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC);
  needBuffer(c,'readBuffer',readBytes,GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST);
  if(c.rebind){c.binding=D.createBindGroup({layout:c.pipeline.getBindGroupLayout(0),entries:[c.inputBuffer,c.axisBuffer,c.scratchBuffer,c.outputBuffer,c.paramsBuffer].map((buffer,binding)=>({binding,resource:{buffer}}))});c.rebind=false;}
  D.queue.writeBuffer(c.inputBuffer,0,input);if(c.axisDirty&&c.axisLength){D.queue.writeBuffer(c.axisBuffer,0,c.axisData,0,c.axisLength);c.axisDirty=false;c.metrics.axisUploads++;}
  c.params[0]=jobs.length;D.queue.writeBuffer(c.paramsBuffer,0,c.params);
  const encoder=D.createCommandEncoder({label:'Unified fixed tick'}),pass=encoder.beginComputePass();pass.setPipeline(c.pipeline);pass.setBindGroup(0,c.binding);pass.dispatchWorkgroups(Math.ceil(jobs.length/64));pass.end();encoder.copyBufferToBuffer(c.outputBuffer,0,c.readBuffer,0,bytes);if(scratch)encoder.copyBufferToBuffer(c.scratchBuffer,0,c.readBuffer,bytes,scratch*4);D.queue.submit([encoder.finish()]);
  const start=performance.now();await c.readBuffer.mapAsync(GPUMapMode.READ,0,readBytes);const all=new Float32Array(c.readBuffer.getMappedRange(0,readBytes)).slice(),output=all.subarray(0,bytes/4);output.throttles=all.subarray(bytes/4);c.readBuffer.unmap();c.metrics.waitMs=performance.now()-start;
  for(let i=0;i<jobs.length;i++){const k=i*OUTPUT;if(output[k+11]!==jobs[i].s.id)throw Error('Unified GPU actor identity mismatch');for(let j=0;j<OUTPUT;j++)if(!Number.isFinite(output[k+j]))throw Error('Unified GPU returned non-finite physical state');if(Math.abs(output[k])>1e7||Math.abs(output[k+1])>1e7)throw Error('Unified GPU velocity outside safety envelope');}
  Object.assign(c.metrics,{ticks:c.metrics.ticks+1,actors:jobs.length,inputBytes:input.byteLength,readbackBytes:readBytes});return output;
 }finally{if(c.readBuffer?.mapState==='mapped')c.readBuffer.unmap();c.busy=false;}
}
async function metrics(device){const c=await contexts.get(device);return c?{...c.metrics}:null;}
// Unified initialization compiles only pipelines that this rule set actually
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
return Object.freeze({VERSION,INPUT,OUTPUT,SHADER,run,metrics,create,prepare:context});
});
