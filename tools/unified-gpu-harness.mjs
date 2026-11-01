// Select a functioning SOFTWARE WebGPU test backend by actual shader dispatch
// and rendered-pixel readback. Never substitutes a CPU implementation or skips.
import fs from 'node:fs';import puppeteer from 'puppeteer-core';
import {launchBrowser,resolveBaseUrl} from './harness.mjs';
export async function launchUnifiedGpuBrowser(){
 const configurations=[
  ['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-angle=swiftshader','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--disable-vulkan-surface'],
  ['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-angle=swiftshader','--use-webgpu-adapter=swiftshader'],
  ['--enable-unsafe-webgpu','--use-angle=swiftshader','--use-webgpu-adapter=swiftshader']
 ];
 const reports=[];fs.mkdirSync('_scratch/unified',{recursive:true});
 for(const flags of configurations){
  const launched=await launchBrowser(['--enable-logging=stderr',...flags]),{browser}=launched;let stderr='';browser.process()?.stderr?.on('data',x=>stderr+=x.toString());let p,report={flags,browser:await browser.version()};
  try{
   p=await browser.newPage();await p.goto(new URL('css/01-voidfront.css',resolveBaseUrl()).href,{waitUntil:'load'});
   for(const file of ['01-compute.js','02-renderer.js','44-unified-compute.js'])await p.addScriptTag({path:'modular/js/'+file});
   report.probe=await p.evaluate(async()=>{
    let compute,renderer;try{
     compute=await VFUnifiedCompute.create(navigator.gpu);
     const c=document.createElement('canvas');c.width=64;c.height=32;document.body.append(c);renderer=await VoidfrontRenderer.GPUCanvas2D.create(c);
     renderer.beginFrame(64,32,false);renderer.fillStyle='#20c060';renderer.fillRect(0,0,64,32);renderer.endFrame();
     const png=await renderer.snapshot(),image=await createImageBitmap(png),canvas=document.createElement('canvas');canvas.width=64;canvas.height=32;const g=canvas.getContext('2d');g.drawImage(image,0,0);const pixel=Array.from(g.getImageData(20,10,1,1).data);image.close();
     await new Promise(resolve=>setTimeout(resolve,100));const adapter=await navigator.gpu.requestAdapter();
     return{passed:compute.ready&&!!adapter&&Math.abs(pixel[0]-32)<3&&Math.abs(pixel[1]-192)<3&&Math.abs(pixel[2]-96)<3,compute:compute.status(),renderer:renderer.stats,pixel};
    }catch(e){return{passed:false,error:e.message,stack:e.stack};}finally{renderer?.dispose();compute?.dispose();}
   });
   report.stderr=stderr;reports.push(report);fs.writeFileSync('_scratch/unified/gpu-backend-probes.json',JSON.stringify(reports,null,2));
   console.log('WebGPU compute + rendered-pixel backend probe',JSON.stringify(report));await p.close();
   if(report.probe.passed)return launched;
  }catch(e){report.error=e.message;report.stderr=stderr;reports.push(report);fs.writeFileSync('_scratch/unified/gpu-backend-probes.json',JSON.stringify(reports,null,2));}
  await browser.close();
 }
 throw Error('No software test backend completed both real unified compute and rendered-pixel readback; see gpu-backend-probes.json');
}
