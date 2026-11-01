// CI-only diagnosis: real WebGPU devices before the game is loaded. Not a skip.
import fs from 'node:fs';import {launchBrowser,resolveBaseUrl} from '../harness.mjs';
fs.mkdirSync('_scratch/unified',{recursive:true});
const configurations=[['--enable-unsafe-webgpu','--use-angle=swiftshader','--use-webgpu-adapter=swiftshader'],['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-angle=vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--disable-vulkan-surface'],['--enable-unsafe-webgpu','--use-angle=swiftshader']];
const reports=[];
for(let i=0;i<configurations.length;i++){
 const {browser,args}=await launchBrowser(configurations[i]);const output={args,browser:await browser.version(),events:[]};let stderr='';browser.process()?.stderr?.on('data',b=>stderr+=b.toString());
 try{
  const page=await browser.newPage();page.on('console',m=>output.events.push({kind:m.type(),message:m.text()}));page.on('pageerror',e=>output.events.push({kind:'pageerror',message:e.message}));
  await page.goto(new URL('css/01-base.css',resolveBaseUrl()).href,{waitUntil:'load'});
  output.probe=await page.evaluate(async()=>{
   const events=[],devices=[],adapters=[];let stage='adapter';
   try{
    for(let n=0;n<2;n++){
     const a=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});if(!a)return{stage,adapters,error:'no adapter'};adapters.push({vendor:a.info.vendor,architecture:a.info.architecture,description:a.info.description,features:[...a.features]});
     stage='device';const d=await a.requestDevice();devices.push(d);d.lost.then(e=>events.push({lost:e.message,reason:e.reason}));d.addEventListener('uncapturederror',e=>events.push({error:e.error.message}));
     stage='pipeline';const m=d.createShaderModule({code:'@group(0) @binding(0) var<storage,read_write> a:array<u32>; @compute @workgroup_size(1) fn main(){a[0]=42u;}' });const info=await m.getCompilationInfo();const p=await d.createComputePipelineAsync({layout:'auto',compute:{module:m,entryPoint:'main'}});
     const b=d.createBuffer({size:4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),r=d.createBuffer({size:4,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),g=d.createBindGroup({layout:p.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:b}}]});const e=d.createCommandEncoder(),pass=e.beginComputePass();pass.setPipeline(p);pass.setBindGroup(0,g);pass.dispatchWorkgroups(1);pass.end();e.copyBufferToBuffer(b,0,r,0,4);d.queue.submit([e.finish()]);stage='readback';await r.mapAsync(GPUMapMode.READ);const value=new Uint32Array(r.getMappedRange())[0];r.unmap();if(value!==42)throw Error('bad readback '+value);r.destroy();b.destroy();
    }
    return{passed:true,stage,adapters,events};
   }catch(e){return{passed:false,stage,adapters,events,error:e.message,stack:e.stack};}finally{for(const d of devices)d.destroy();}
  });
  if(output.probe.passed){
   await page.addScriptTag({path:'modular/js/01-compute.js'});await page.addScriptTag({path:'modular/js/44-unified-compute.js'});
   output.unified=await page.evaluate(async()=>{try{const e=await VFUnifiedCompute.create(navigator.gpu),s=e.status();e.dispose();return{passed:true,status:s};}catch(e){return{passed:false,error:e.message,stack:e.stack};}});
  }
 }catch(e){output.error=e.message;}finally{await browser.close();output.stderr=stderr;reports.push(output);console.log('WEBGPU DIAG',JSON.stringify(output));fs.writeFileSync('_scratch/unified/gpu-startup-diagnostics.json',JSON.stringify(reports,null,2));}
}
