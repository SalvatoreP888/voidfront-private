'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const frozen=execFileSync('git',['show','0573ecf790db0d9e01dd1a275c9a38a5b356bde2:modular/js/54-frame-wire.js'],{encoding:'utf8'}),current=fs.readFileSync(require.resolve('../modular/js/54-frame-wire.js'),'utf8');
function codec(source,options){
 const count={maps:0,sets:0};function CountMap(...args){count.maps++;return new Map(...args);}CountMap.prototype=Map.prototype;function CountSet(...args){count.sets++;return new Set(...args);}CountSet.prototype=Set.prototype;
 const W=new Function('module','Map','Set',source+';return module.exports;')({exports:{}},CountMap,CountSet),encoder=W.encoder(options),decoder=W.decoder();
 return{count,encoder,decoder,send(value){const f=encoder.encode(value),p=structuredClone(f.packet,{transfer:f.transfer});decoder.apply(p);encoder.recycle(p.numbers);return p;}};
}
const codecs=[codec(frozen,{}),codec(current,{}),codec(current,{lazyRecords:false})],model={version:0,top:new Int16Array(256),mat:new Uint8Array(256).fill(1),hp:new Uint8Array(256).fill(100)},a={id:1,x:0,model},b={id:2,x:1,model};a.target=b;b.target=a;
const world={ships:[a,b],rounds:[],flags:new Set(),groups:new Map(),empty:[]};
for(let tick=0;tick<1000;tick++){
 a.x=tick/7;b.x=-tick/13;world.empty=Array.from({length:12},()=>({}));
 world.rounds=Array.from({length:12},(_,i)=>({x:tick+i,owner:a,points:[{x:i,y:tick},{x:i+.5,y:tick+.5}]}));
 world.flags.clear();if(tick%2)world.flags.add(a);else world.flags.add('neutral');world.groups.clear();world.groups.set('phase',tick%3?a:tick);
 if(tick%3)a.optional={target:b};else delete a.optional;
 if(tick%11===0){model.hp[tick%256]=tick%100;model.version++;}
 if(tick%17===0)a.componentState={initial:{power:1},health:[1,1],mounts:[null],revision:0};
 if(a.componentState&&tick%19===0){a.componentState.health[1]=.3;a.componentState.revision++;}
 const packets=codecs.map(c=>c.send(world));assert.deepEqual(packets[1],packets[0],'Lazy storage preserves every packet byte and ordered field operation.');assert.deepEqual(packets[2],packets[0],'The eager control reproduces the frozen codec.');
}
assert(codecs[1].count.maps<codecs[0].count.maps);assert(codecs[1].count.sets<codecs[0].count.sets);assert.deepEqual(codecs[2].count,codecs[0].count);
codecs.forEach(c=>{c.encoder.reset();c.decoder.reset();});const reset=codecs.map(c=>c.send(world));assert.deepEqual(reset[1],reset[0]);
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf077/legacy-storage';fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'legacy-storage.json'),JSON.stringify({label:'Synthetic constructor counts, not a whole-game timing or memory qualification',frozen:'0573ecf790db0d9e01dd1a275c9a38a5b356bde2',candidateSHA256:crypto.createHash('sha256').update(current).digest('hex'),byteIdenticalSnapshots:1001,counts:codecs.map(c=>c.count)},null,2)+'\n');
console.log('PASS 1000 byte-identical legacy snapshots, map/set transitions, health, material, cycles and reset; allocations '+JSON.stringify(codecs.map(c=>c.count)));
