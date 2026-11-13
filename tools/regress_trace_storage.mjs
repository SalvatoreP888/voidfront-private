import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {EventEmitter} from 'node:events';
import {BrowserTrace} from './engine_evidence.mjs';
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'voidfront-trace-'));
class Client extends EventEmitter{
 async send(method){if(method==='Tracing.end')queueMicrotask(()=>this.emit('Tracing.tracingComplete'));}
}
try{
 const client=new Client(),file=path.join(directory,'trace.json'),trace=new BrowserTrace(client,file);
 await trace.start();await assert.rejects(trace.start(),/already started/);
 const first=[{name:'FramePresented',ts:1000},{name:'FramePresented',ts:17000},{name:'FramePresented',ts:35000}];
 client.emit('Tracing.dataCollected',{value:first});const bytesBeforeStop=fs.statSync(file).size;
 assert(bytesBeforeStop>30,'CDP events are persisted before trace stop.');
 const second=Array.from({length:1000},(_,i)=>({name:'work',ph:'X',dur:i,ts:100000+i,args:{text:'new\nline, "quote"'}}));
 client.emit('Tracing.dataCollected',{value:second});
 assert(fs.statSync(file).size>bytesBeforeStop,'Later chunks append without waiting for stop.');
 const result=await trace.stop();
 assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')).traceEvents,[...first,...second]);
 assert.equal(result.eventCount,1003);assert.equal(result.eventCounts.work,1000);assert.equal(result.durations.work.count,1000);
 assert.equal(result.presentedIntervalsMs.median,16);assert.equal(result.presentedIntervalsMs.p95,18);assert(result.presentationSupported);
 assert.equal(client.listenerCount('Tracing.dataCollected'),0);assert.equal(client.listenerCount('Tracing.tracingComplete'),0);assert.equal(await trace.stop(),null);
 const silent=new Client(),emptyFile=path.join(directory,'empty.json'),empty=new BrowserTrace(silent,emptyFile);await empty.start();const noFrames=await empty.stop();assert.equal(noFrames.presentationSupported,false);assert.deepEqual(JSON.parse(fs.readFileSync(emptyFile,'utf8')).traceEvents,[]);
 for(const failingMethod of ['Tracing.start','Tracing.end']){
  const broken=new Client();broken.send=async method=>{if(method===failingMethod)throw Error('CDP unavailable');};
  const failedFile=path.join(directory,failingMethod+'.json'),failed=new BrowserTrace(broken,failedFile);
  if(failingMethod==='Tracing.start')await assert.rejects(failed.start(),/CDP unavailable/);else{await failed.start();await assert.rejects(failed.stop(),/CDP unavailable/);}
  assert.equal(broken.listenerCount('Tracing.dataCollected'),0);assert.equal(broken.listenerCount('Tracing.tracingComplete'),0);assert.deepEqual(JSON.parse(fs.readFileSync(failedFile,'utf8')).traceEvents,[]);
 }
 console.log('PASS streamed trace chunks, valid Perfetto JSON, exact frame statistics, missing-feedback rejection and CDP failure cleanup');
}finally{fs.rmSync(directory,{recursive:true,force:true});}
