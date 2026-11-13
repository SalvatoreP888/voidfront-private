'use strict';
// Shipping viewer bridge with deferred host replies. This exercises request
// ownership and UI invalidation, not a mock numerical simulation or FPS test.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path'),{execFileSync}=require('node:child_process');
const source=process.env.VF_EXECUTION_BRIDGE_REF?execFileSync('git',['show',process.env.VF_EXECUTION_BRIDGE_REF+':modular/js/59-worker-execution.js'],{encoding:'utf8'}):fs.readFileSync(require.resolve('../modular/js/59-worker-execution.js'),'utf8');
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return{promise,resolve,reject};};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(){
 const clients=[],requests=[],errors=[],events=[],listeners=new Map(),noop=()=>{};
 let paused=true;
 const save=()=>({ships:[{id:1}],globals:{camera:{},mode:'battle',selected:[],options:{},extras:{}}});
 const view=()=>({camera:{x:0,y:0,z:1},mode:'battle',selected:[],options:{},extras:{}});
 const g={
  __simulationMirror:{publish:noop,newBattle:noop,prepare:noop,sound:noop,connect:noop,releasePhysics:noop,applying:noop,view},
  __v3:{start:async()=>true,load:async()=>true,capture:async()=>save(),validateConfiguration:x=>x,rules:()=>({format:3}),status:()=>({})},
  __studio:{pause:value=>{paused=!!value;},paused:()=>paused,status:noop,last:noop,hasReturn:()=>false,trial:noop,retry:noop,return:noop},
  __test:{step:noop,state:()=>({tick:7,sim:7/60}),rngState:()=>1,pause:noop},
  __shipSystems:{inspect:()=>({original:true}),selected:()=>[],target:noop},
  __shipyard:{deploy:noop},__catastrophe:{scram:noop,setSafety:noop,repair:noop,configure:noop},
  __compute:{step:noop,status:()=>({})},__physics:{status:()=>({})},__factions:{list:()=>[]},
  addEventListener(type,fn){let row=listeners.get(type);if(!row)listeners.set(type,row=[]);row.push(fn);},
  dispatchEvent(event){events.push(event);for(const fn of listeners.get(event.type)||[])fn(event);}
 };
 const create=async()=>{
  const owner={index:clients.length,revision:1,ready:{execution:'worker',sourceHash:'fixture'},metadata:{},
   load:async()=>true,play:async()=>false,close:noop,capture:async()=>save(),barrier:async()=>({tick:7}),
   async call(name){if(name==='__studio.trial'||name==='__studio.retry')owner.revision++;return true;},
   async snapshot(){return{tick:7,sim:7/60,execution:{running:false,modelRate:1},options:{speed:30},presentation:{runtime:{worldRevision:owner.revision,battleView:view()},studio:{status:null,paused:true}}};},
   inspect(id){const pending=deferred();requests.push({owner,id,revision:owner.revision,...pending});return pending.promise;}
  };clients.push(owner);return owner;
 };
 const context={document:{getElementById:id=>id==='vf'?g:{getBoundingClientRect:()=>({width:1280,height:800})},querySelectorAll:()=>[]},location:{search:'?execution=sync'},URLSearchParams,matchMedia:()=>({matches:false}),performance:{now:()=>0},CustomEvent:class{constructor(type,options={}){this.type=type;this.detail=options.detail;}},VFSaveCodec:{decode:value=>value},VFSimulationWorker:{create},VFSimulationCore:{sourceHash:'fixture'},console:{error:(...args)=>errors.push(args)}};
 vm.runInNewContext(source,context,{filename:'59-worker-execution.js'});
 return{g,clients,requests,errors,events};
}
(async()=>{
 let cases=0;
 {
  const f=fixture(),{g,requests}=f;await g.__execution.activate();assert.equal(g.__shipSystems.inspect(1),null);assert.equal(requests.length,1);
  await g.__studio.trial();assert.equal(g.__shipSystems.inspect(1),null);assert.equal(requests.length,2,'World replacement must admit a new same-ID request before the old one settles.');
  requests[0].resolve({id:1,tick:7,systems:{world:'old'}});await flush();assert.equal(g.__shipSystems.inspect(1),null);assert.equal(requests.length,2,'Old cleanup must not delete the current pending token.');
  requests[1].resolve({id:1,tick:7,systems:{world:'new'}});await flush();assert.deepEqual(g.__shipSystems.inspect(1),{world:'new'});assert.equal(f.errors.length,0);g.__execution.close();cases++;
 }
 {
  const f=fixture(),{g,requests}=f;await g.__execution.activate();g.__shipSystems.inspect(1);await g.__studio.retry();g.__shipSystems.inspect(1);assert.equal(requests.length,2);
  requests[0].reject(Error('obsolete world failure'));await flush();assert.equal(f.errors.length,0,'A rejected obsolete request cannot pause the current battle.');assert.equal(g.__shipSystems.inspect(1),null);assert.equal(requests.length,2);
  requests[1].reject(Error('current world failure'));await flush();assert.equal(f.errors.length,1,'Current failures still reach the existing error path.');assert.equal(f.events.filter(e=>e.type==='vf-execution-error').length,1);g.__shipSystems.inspect(1);assert.equal(requests.length,3,'A rejected current request releases its pending slot.');requests[2].resolve({id:1,tick:7,systems:null});await flush();g.__execution.close();cases++;
 }
 {
  const f=fixture(),{g,requests}=f;await g.__execution.activate();g.__shipSystems.inspect(1);requests[0].resolve({id:1,tick:7,systems:{owner:'A'}});await flush();assert.deepEqual(g.__shipSystems.inspect(1),{owner:'A'});
  await g.__execution.deactivate();assert.deepEqual(g.__shipSystems.inspect(1),{original:true});await g.__execution.activate();assert.equal(g.__shipSystems.inspect(1),null,'A replacement owner can reuse the same world revision and tick without reusing old details.');assert.equal(requests.length,2);requests[1].resolve({id:1,tick:7,systems:{owner:'B'}});await flush();assert.deepEqual(g.__shipSystems.inspect(1),{owner:'B'});assert.equal(f.errors.length,0);g.__execution.close();cases++;
 }
 {
  const f=fixture(),{g,requests}=f;await g.__execution.activate();g.__shipSystems.inspect(1);g.__execution.close();await g.__execution.activate();g.__shipSystems.inspect(1);assert.equal(requests.length,2);requests[0].reject(Error('closed owner'));await flush();assert.equal(g.__shipSystems.inspect(1),null);assert.equal(requests.length,2,'Closed-owner cleanup cannot open a duplicate request for the new owner.');requests[1].resolve({id:1,tick:7,systems:{owner:'new'}});await flush();assert.deepEqual(g.__shipSystems.inspect(1),{owner:'new'});assert.equal(f.errors.length,0);g.__execution.close();cases++;
 }
 {
  const f=fixture(),{g,requests}=f;await g.__execution.activate();g.__shipSystems.inspect(1);requests[0].resolve({id:1,tick:7,systems:{power:'before'}});await flush();assert.deepEqual(g.__shipSystems.inspect(1),{power:'before'});
  await g.__catastrophe.scram(1);assert.deepEqual(g.__shipSystems.inspect(1),{power:'before'},'Keep the last report while a committed refresh is pending.');assert.equal(requests.length,2,'A command publication refreshes details even while the physical tick is unchanged.');requests[1].resolve({id:1,tick:7,systems:{power:'after'}});await flush();assert.deepEqual(g.__shipSystems.inspect(1),{power:'after'});assert.equal(f.errors.length,0);g.__execution.close();cases++;
 }
 {
  const f=fixture(),{g,requests,clients}=f;await g.__execution.activate();g.__shipSystems.inspect(1);await g.__studio.trial();clients[0].revision=0;await g.__studio.retry();g.__shipSystems.inspect(1);assert.equal(requests.length,2);requests[0].resolve({id:1,tick:7,systems:{obsolete:true}});await flush();assert.equal(g.__shipSystems.inspect(1),null,'A repeated revision still requires the current unique request token.');assert.equal(requests.length,2);requests[1].resolve({id:1,tick:7,systems:{current:true}});await flush();assert.deepEqual(g.__shipSystems.inspect(1),{current:true});assert.equal(f.errors.length,0);g.__execution.close();cases++;
 }
 const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf084/inspection-ownership';fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'inspection-ownership.json'),JSON.stringify({complete:true,cases,source:process.env.VF_EXECUTION_BRIDGE_REF||'working tree',worldReplacement:true,oldReplyCleanup:true,oldErrorIgnored:true,currentErrorReported:true,ownerReplacement:true,closedOwnerCleanup:true,pausedPublicationRefresh:true,repeatedRevision:true},null,2)+'\n');console.log('PASS '+cases+' shipping-bridge world, owner, deferred reply, cleanup and error-ownership scenarios');
})().catch(error=>{console.error(error);process.exitCode=1;});
