'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {MessageChannel}=require('node:worker_threads');
vm.runInThisContext(fs.readFileSync(require.resolve('../modular/js/60-engine.js'),'utf8'));
const {RpcClient}=VFEngine;
(async()=>{
 const {port1,port2}=new MessageChannel(),errors=[],requests=[],frames=[];
 const client=new RpcClient(port1,{decode:value=>{if(value?.corrupt)throw Error('Corrupt snapshot');return value;},frame:message=>frames.push(message.tick),error:e=>errors.push(e.message)});
 port2.onmessage=({data})=>{
  requests.push(data);
  if(data.method==='hold')return;
  if(data.method==='reject')port2.postMessage({id:data.id,error:{message:'Rejected command'}});
  else port2.postMessage({id:data.id,value:data.method==='corrupt'?{corrupt:true}:data.args[0]});
 };
 try{
  assert.deepEqual(await Promise.all(Array.from({length:12},(_,i)=>client.call('echo',i))),Array.from({length:12},(_,i)=>i));
  assert(requests.every((r,i)=>r.id===i+1));assert.equal(client.status().pending,0);
  port2.postMessage({type:'frames',frames:[{tick:20},{tick:21}]});
  await client.call('echo','after-batch');assert.deepEqual(frames,[20,21]);
  await assert.rejects(client.call('reject'),/Rejected command/);
  assert.equal(await client.call('echo',42),42,'An ordinary remote rejection does not poison the channel.');
  const held=client.call('hold'),bad=client.call('corrupt');
  let timeout;const settled=await Promise.race([Promise.allSettled([held,bad]),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Decode failure left a request unsettled')),1000);})]).finally(()=>clearTimeout(timeout));
  assert(settled.every(r=>r.status==='rejected'&&r.reason.message==='Corrupt snapshot'));
  assert.deepEqual(errors,['Corrupt snapshot']);assert.equal(client.status().pending,0);
  await assert.rejects(client.call('echo',1),/Corrupt snapshot/);
 }finally{client.close();client.close();port1.close();port2.close();}
 const next=new MessageChannel(),closed=new RpcClient(next.port1,{decode:v=>v,frame(){},error(){}});
 const waiting=closed.call('hold');closed.close();await assert.rejects(waiting,/closed/);assert.equal(closed.status().pending,0);
 assert.equal(next.port1.onmessage,null);next.port1.close();next.port2.close();
 const broken=new RpcClient({postMessage(){throw Error('Port unavailable');},onmessage:null,onmessageerror:null},{decode:v=>v,frame(){},error(){}});
 await assert.rejects(broken.call('echo'),/Port unavailable/);assert.equal(broken.status().pending,0);broken.close();
 console.log('PASS real MessageChannel ordering, remote rejection, corrupt snapshot settlement, close and failed send ownership');
})().catch(error=>{console.error(error);process.exitCode=1;});
