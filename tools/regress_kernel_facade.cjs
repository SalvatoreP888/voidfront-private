'use strict';
const assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const bundle=buildSync({entryPoints:['engine/simulation/facade.ts'],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text,moduleRecord={exports:{}};new Function('module','exports',bundle)(moduleRecord,moduleRecord.exports);
const {kernelFacade}=moduleRecord.exports;
(async()=>{
 const api={marker:'owned host'},before=Object.getOwnPropertyDescriptors(api),inputs=new Map(),views=[],state={tick:0,sim:0,options:{speed:30}},host={api,control:id=>{if(!inputs.has(id))inputs.set(id,{});return inputs.get(id);}};
 let disposed=0;const actor={id:3},resolved=[],received=[];
 Object.assign(api,{__studio:{paused:()=>true,pause:value=>value,view:value=>views.push(value)},__battleTime:{modelRate:()=>1,factor:()=>30,missionTime:()=>state.sim*30},__frameSource:{read:()=>({runtime:{worldRevision:1},committed:[],damage:[]}),stamp:callback=>callback(actor,7)},__physics:{status:()=>({backend:'pinned'})},__shipSystems:{inspect:id=>({id})},__v3:{start(value){assert.equal(this,api.__v3);received.push(value);return Promise.resolve(value);}}});
 const symbol=Symbol('world');api[symbol]=actor;
 const legacy={api,ready:Promise.resolve(),state:()=>state,step:n=>{state.tick+=n;state.sim+=n/60;},rng:()=>123,viewport:v=>received.push(v),invoke:(name,args,selection)=>({name,args,selection}),resolve:value=>{resolved.push(value);return value?.$actor?actor:value;},dispose:()=>disposed++};
 const core=kernelFacade(legacy,host,before);await core.ready;assert.equal(core.state(),state);core.step(2);assert.equal(state.tick,2);assert.equal(core.rng(),123);assert.equal(core.modelRate(),1);assert.equal(core.missionFactor(),30);assert.equal(core.missionTime(),state.sim*30);assert(core.isPaused());
 const context={camera:{x:1,y:2}},arg={$actor:3};core.input({controls:{team:{value:'machine',checked:true}},view:context});assert.deepEqual(inputs.get('team'),{value:'machine',checked:true});assert.equal(views[0],context);assert.equal(await core.call('__v3.start',[arg]),actor);assert.equal(received[0],actor);assert.equal(resolved[0],arg);
 assert.deepEqual(core.inspect(3),{id:3});const stamps=[];core.stamp((object,revision)=>stamps.push([object,revision]));assert.deepEqual(stamps,[[actor,7]]);assert.equal(core.physicsStatus().backend,'pinned');
 await assert.rejects(core.call('__unknown.start',[]),/Unknown/);assert.equal(core.state().tick,2);
 core.dispose();core.dispose();assert.equal(disposed,1);assert.deepEqual(Reflect.ownKeys(api),['marker']);assert.equal(api.marker,'owned host');assert.throws(()=>core.state(),/disposed/);assert.throws(()=>core.api,/disposed/);assert.throws(()=>core.step(1),/disposed/);
 console.log('PASS typed authority ports, ordered argument identity, input compatibility, host-root release and terminal disposal');
})().catch(error=>{console.error(error);process.exitCode=1;});
