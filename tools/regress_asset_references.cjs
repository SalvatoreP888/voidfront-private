'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
vm.runInThisContext(fs.readFileSync(require.resolve('../modular/js/60-engine.js'),'utf8'));
const W=VFEngine.FramePacket;let frames=0;
for(const retained of [false,true])for(const scalarLanes of [false,true]){
 const assets=W.encoder({retained:true,scalarLanes:true,numericCache:true}),assetView=W.decoder();
 const model={name:'Shared hull',blueprint:{parts:[{kind:'armor',x:0,y:0}]},mat:new Uint8Array([1,1]),hp:new Uint8Array([100,100]),top:new Int8Array([0,0])};
 const catalog={models:[model]};assets.stamp(model,0);
 function register(){const f=assets.encode(catalog),p=structuredClone(f.packet,{transfer:f.transfer});assetView.apply(p);assets.recycle(p.numbers);}
 register();const external=value=>assets.lookup(value),options={retained,scalarLanes,numericCache:true};
 const hot=W.encoder({...options,external}),view=W.decoder({resolveAsset:id=>assetView.lookup(id)}),full=W.encoder(options),fullView=W.decoder();
 const body={id:1,x:0,model,shared:model.mat,vox:{mat:model.mat,hp:new Uint8Array([90,100]),top:new Int8Array([0,0]),version:0}},root={ships:[body],map:new Map([[model,body]]),set:new Set([model,model.mat])};root.self=root;body.target=body;
 function send(){const results=[full.encode(root),hot.encode(root)],packets=results.map(f=>structuredClone(f.packet,{transfer:f.transfer})),a=fullView.apply(packets[0]),b=view.apply(packets[1]);assert.deepEqual(b,a);assert.equal(b.ships[0].model,b.map.keys().next().value);assert.equal(b.ships[0].shared,b.ships[0].model.mat);assert.equal(b.ships[0].vox.mat,b.ships[0].model.mat);assert.equal(b.ships[0].target,b.ships[0]);assert(model.mat.byteLength&&model.hp.byteLength,'Authoritative storage stays attached.');full.recycle(packets[0].numbers);hot.recycle(packets[1].numbers);frames++;return b;}
 send();assert(hot.externalReferences().get(assets.lookup(model))>0);
 for(let i=0;i<200;i++){
  body.x=i/7;body.extra=i%3?model:undefined;body.vox.hp[0]=i%100;body.vox.version++;
  if(i%7===0){const cycle={asset:model.mat};cycle.self=cycle;root.temporary=cycle;}else if(i%7===1)delete root.temporary;
  send();
 }
 // Retiring the only root of a cycle must release its external asset edges.
 delete root.temporary;body.extra=undefined;send();const modelId=assets.lookup(model);assert(hot.externalReferences().has(modelId));
 root.ships=[];root.map.clear();root.set.clear();delete root.self;const f=hot.encode(root),p=structuredClone(f.packet,{transfer:f.transfer});view.apply(p);hot.recycle(p.numbers);assert.equal(hot.externalReferences().size,0);
 assert.equal(hot.source(hot.lookup(root)),root);assert.equal(assets.source(modelId),model);
 const old=assetView.lookup(modelId);assets.reset();assetView.reset();hot.reset();view.reset();register();root.ships=[body];root.map.set(model,body);root.set.add(model);root.set.add(model.mat);root.self=root;full.reset();fullView.reset();const next=send();assert.notEqual(next.ships[0].model,old,'A new generation never resolves an old asset identity.');
}
const object={x:1},cold=W.encoder(),coldView=W.decoder(),first=cold.encode({object});coldView.apply(structuredClone(first.packet));
const invalid=W.encoder({external:value=>value===object?0:undefined});assert.throws(()=>invalid.encode({object}),/Invalid presentation asset identity/);
const hot=W.encoder({external:value=>value===object?cold.lookup(value):undefined}),packet=hot.encode({object}).packet;assert.throws(()=>W.decoder().apply(structuredClone(packet)),/Unknown presentation asset reference/);
assert.throws(()=>W.encoder({external:()=>1}).encode(object),/root cannot be an external asset/);
console.log(JSON.stringify({passed:true,frames,cases:['shared typed-array aliases','maps, sets and actor cycles','mixed value lanes','detached-cycle external ownership','authoritative buffers attached','world generation replacement','invalid and unresolved asset identities']}));
