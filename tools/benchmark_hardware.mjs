// Native-adapter diagnostic. Never launch with SwiftShader flags or infer a
// physical GPU merely from navigator.gpu. This is a test workload, not a preset.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import puppeteer from 'puppeteer-core';
import {execFileSync} from 'node:child_process';
import {resolveChrome,resolveBaseUrl,openAppPage,gotoApp,waitAppReady,waitForComputeIdle,selectComputeBackend,selectRenderBackend,readBackendStatus} from './harness.mjs';
import {setupSustainedBattle} from './sustained_fixture.mjs';

const sizes=(process.env.VF_BATTLE_SIZES||'1000,2000').split(',').map(Number);
const seconds=Number(process.env.VF_HARDWARE_SECONDS||60);
if(!sizes.every(n=>Number.isInteger(n)&&n>=62&&n%2===0)||!Number.isFinite(seconds)||seconds<5||seconds>3600)throw Error('Invalid fleet sizes or duration');
const output=process.env.VF_HARDWARE_OUTPUT||path.join(os.tmpdir(),'voidfront-hardware.json');
const args=['--no-sandbox']; // No software rendering override.
const result={capturedAt:new Date().toISOString(),status:'pending',headless:process.env.VF_HEADLESS==='1',args,base:resolveBaseUrl(),seconds,requestedSizes:sizes,commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirtyWorktree:!!execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),harnessSHA256:crypto.createHash('sha256').update(fs.readFileSync(new URL(import.meta.url))).digest('hex'),host:{platform:os.platform(),release:os.release(),arch:os.arch(),cpu:os.cpus()[0]?.model||'unknown'},cases:[],errors:[]};
let browser;
try{
 browser=await puppeteer.launch({executablePath:resolveChrome(),headless:result.headless,args});
 const {page,errors}=await openAppPage(browser);result.browser=await browser.version();result.errors=errors;
 await page.setViewport({width:1440,height:1000});await gotoApp(page,result.base);await waitAppReady(page);await page.evaluate(()=>vf().__test.pause(true));
 result.sourceSHA256=crypto.createHash('sha256').update(await(await fetch(new URL('js/03-main.js',result.base))).text()).digest('hex');
 result.adapter=await page.evaluate(async()=>{
  if(!navigator.gpu)return{available:false,reason:'WebGPU API unavailable'};
  const a=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});
  if(!a)return{available:false,reason:'No native WebGPU adapter'};
  const i=a.info||{},info={vendor:i.vendor||'',architecture:i.architecture||'',device:i.device||'',description:i.description||'',fallback:a.isFallbackAdapter===true||i.isFallbackAdapter===true};
  const label=[info.vendor,info.architecture,info.device,info.description].join(' ').trim();
  return{available:true,info,physicalVerified:!!label&&!info.fallback&&!/swiftshader|llvmpipe|lavapipe|software|basic render/i.test(label)};
 });
 if(!result.adapter.physicalVerified){result.status='blocked';result.reason='Physical GPU unavailable or adapter identity undisclosed. No hardware timing claimed.';process.exitCode=2;}
 else{
  for(const size of sizes){
   await gotoApp(page,result.base);await waitAppReady(page);await page.evaluate(()=>vf().__test.pause(true));
   await selectComputeBackend(page,'auto');await selectRenderBackend(page,'webgpu');
   const setup=await page.evaluate(setupSustainedBattle,{kind:'mixed',ships:size});
   if(setup.ships!==size)throw Error('Fleet placement mismatch '+setup.ships+' / '+size);
   const backends=await readBackendStatus(page);
   if(backends.graphics.active!=='webgpu')throw Error('Native WebGPU renderer failed; hardware case aborted: '+backends.graphics.reason);
   const data=await page.evaluate(async seconds=>{
    const t=vf().__test;t.state().options.speed=1;
    // Placement starts with attack orders for the sustained fidelity gate.
    // Native timing measures autonomous pilots and normal campaign growth.
    for(const s of t.state().ships)s.order=null;t.pause(false);
    await new Promise(r=>setTimeout(r,3000));t.pause(true);t.setPerformanceOverlay(true);
    const initial=t.state(),simStart=initial.sim,start=performance.now(),samples=[];
    const take=()=>{const s=t.state();samples.push({wallMs:performance.now()-start,sim:s.sim,ships:s.ships.filter(s=>s.alive).length,rounds:s.rounds.length,wrecks:s.wrecks.length,launched:s.launched.slice(),wave:s.warWave});};
    take();const timer=setInterval(take,1000);t.pause(false);
    try{await new Promise(r=>setTimeout(r,seconds*1000));}finally{t.pause(true);clearInterval(timer);take();}
    return{wallMs:performance.now()-start,advancedSeconds:t.state().sim-simStart,requestedSpeed:1,openingOrdersReleased:true,samples,telemetry:t.performanceSnapshot(),finite:t.invariants().finite,roster:t.rosterAudit().mismatches};
   },seconds);
   await waitForComputeIdle(page);const finalBackends=await readBackendStatus(page);
   result.cases.push({ships:size,setup,backendsBefore:backends,backendsAfter:finalBackends,...data});
   if(!data.finite||data.roster.length||finalBackends.graphics.active!=='webgpu')throw Error('Hardware run lost finite state, roster consistency or renderer; inspect retained case.');
  }
  if(errors.length)throw Error('App errors: '+errors.join(' | '));
  result.status='complete';
 }
}catch(e){result.status='failed';result.reason=String(e.message||e);process.exitCode=1;}
finally{if(browser)await browser.close();fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({status:result.status,reason:result.reason,output,adapter:result.adapter,cases:result.cases.length}));}
