'use strict';
// Published records must describe the current world, including keys which
// disappear when loading a different rules implementation. This boundary test
// uses a deterministic core to isolate ownership from the numerical solver.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
vm.runInThisContext(fs.readFileSync(require.resolve('../modular/js/60-engine.js'),'utf8'));
const legacy=require('../modular/js/54-frame-wire.js');
async function check(transport){
 let state={ships:[],wrecks:[],tick:0,sim:0,options:{speed:1},oldWorld:{payload:'retired'}},epoch=1,serial=0,closed=false;
 const pending=new Map(),port={onmessage:null,postMessage(message,transfer){const copy=structuredClone(message,{transfer});pending.get(copy.id)(copy);pending.delete(copy.id);}};
 const core={ready:Promise.resolve(),state:()=>state,frameSource:()=>({runtime:{worldRevision:epoch},committed:[],damage:[]}),physicsStatus:()=>({ready:true}),modelRate:()=>1,missionFactor:()=>1,missionTime:()=>state.sim,stamp(){},dispose(){closed=true;}};
 const close=VFEngine.runWorker(port,{VFSimulationHost:{create:()=>({search:'?transport='+transport})},VFSimulationCore:{create:()=>core,sourceHash:'boundary-fixture',kernelHash:'boundary-fixture'},VFComponents:{weapons:{}},VFFrameWire:legacy,VFEngine});
 const call=(method,...args)=>new Promise((resolve,reject)=>{const id=++serial;pending.set(id,message=>message.error?reject(Error(message.error.message)):resolve(message.value));port.onmessage({data:{id,method,args}});});
 try{
  await call('initialize',{});const decoder=(transport.startsWith('legacy')?legacy:VFEngine.FramePacket).decoder();
  let frame=await call('snapshot');let view=decoder.apply(frame.packet);assert.equal(view.oldWorld.payload,'retired');
  const before=structuredClone(state);state={ships:[],wrecks:[],tick:1,sim:1/60,options:{speed:1},newWorld:{payload:'current'}};epoch++;
  frame=await call('snapshot');if(transport.startsWith('legacy')&&frame.metadata.reset)decoder.reset();view=decoder.apply(frame.packet);assert(!Object.hasOwn(view,'oldWorld'),'A replaced world cannot publish retired optional state: '+transport);assert.equal(view.newWorld.payload,'current');assert.equal(view.tick,1);assert.equal(before.oldWorld.payload,'retired');
  delete state.newWorld;frame=await call('snapshot');view=decoder.apply(frame.packet);assert(!Object.hasOwn(view,'newWorld'),'Removed state keys disappear without requiring a world replacement: '+transport);
 }finally{close();assert(closed);assert.equal(port.onmessage,null);}
}
(async()=>{for(const transport of ['legacy','legacy-eager','packet-v3','retained-v1','lanes-v1'])await check(transport);console.log('PASS current-world ownership and deleted state fields across all publication backends');})().catch(error=>{console.error(error);process.exitCode=1;});
