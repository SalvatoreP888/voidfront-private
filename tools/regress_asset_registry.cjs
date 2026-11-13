'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
vm.runInThisContext(fs.readFileSync(require.resolve('../modular/js/60-engine.js'),'utf8'));
// The registry is internal; compile its maintained module for this unit check
// without adding it to the historical browser/worker script API.
const {buildSync}=require('./node_modules/esbuild'),registryModule={exports:{}};
const registryCode=buildSync({entryPoints:['engine/presentation/asset-registry.ts'],bundle:true,write:false,format:'cjs',platform:'node',target:'es2022',logLevel:'silent'}).outputFiles[0].text;
new Function('module','exports',registryCode)(registryModule,registryModule.exports);
const {AssetRegistry}=registryModule.exports,{FramePacket:W,ViewStore}=VFEngine;let frames=0;
const registry=new AssetRegistry(),hot=W.encoder({retained:true,scalarLanes:true,numericCache:true,external:value=>registry.lookup(value)}),store=new ViewStore(),full=W.encoder({retained:true,scalarLanes:true,numericCache:true}),fullView=W.decoder();
const blueprint={magic:'VF-SHIP',parts:[{kind:'armor',x:0,y:0}],width:4},initial={power:1,shield:10},axes=[{x:1,y:0,torque:0,positive:true}],model={blueprint,mat:new Uint8Array([1,1]),hp:new Uint8Array([100,100]),top:new Int8Array([0,0])};
const body={id:1,alive:true,d:{name:'Example'},model,componentState:{initial},driveVisual:{drive:{axes},throttle:new Float64Array([1])},vox:{...model,hp:new Uint8Array([90,100]),version:0},x:0};
const root={ships:[body],wrecks:[],part:blueprint.parts[0],presentation:{drives:[[body,body.driveVisual]]}};body.target=body;
let publications=0;
function send(){
 const assets=registry.prepare(root,root.presentation,hot),frame=hot.encode(root),p={version:5,generation:frame.packet.generation,frame:frame.packet.frame,numbers:frame.packet.numbers,count:frame.packet.count,graph:frame.packet,...(assets?{assets:assets.packet}:{}),created:frame.packet.created,removed:frame.packet.removed};
 const packet=structuredClone(p,{transfer:[...frame.transfer,...(assets?.transfer||[])]}),view=store.apply(packet);hot.recycle(packet.numbers);if(packet.assets)registry.recycle(packet.assets.numbers);
 const original=full.encode(root),copy=structuredClone(original.packet,{transfer:original.transfer}),expected=fullView.apply(copy);full.recycle(copy.numbers);assert.deepEqual(view,expected,'The whole existing view graph survives asset separation.');frames++;if(assets)publications++;
 if(view.ships.length){const b=view.ships[0];assert.equal(b.model.blueprint.parts[0],view.part);assert.equal(b.model.mat,b.vox.mat);assert.equal(b.target,b);assert.equal(b.driveVisual.drive.axes,view.presentation.drives[0][1].drive.axes);}
 assert(model.mat.byteLength&&model.hp.byteLength,'Source material is never detached.');return view;
}
send();send();const warm=publications;
assert.equal(store.status().version,5);
const committed=store.read(),generation=store.status().generation;
assert.throws(()=>store.apply({version:5,generation:generation+1,frame:1,numbers:new ArrayBuffer(8),count:1,graph:{generation:generation+1,frame:2}}),/Invalid asset frame envelope/);
assert.equal(store.read(),committed,'A malformed replacement envelope must not clear the committed view.');

for(let i=0;i<200;i++){body.x=i/7;body.vox.hp[0]=i%100;body.vox.version++;body.driveVisual.throttle[0]=i/200;send();}
assert.equal(publications,warm,'Ordinary motion, throttle and damage do not republish immutable assets.');assert(registry.status().skipped>=200);
const oldPart=store.read().part;root.ships=[];root.presentation.drives=[];send();send();assert.equal(store.read().part,oldPart,'A surviving child anchor keeps its view identity.');assert.equal(registry.lookup(blueprint),undefined,'The unused parent definition retires.');
delete root.part;send();send();assert.equal(hot.externalReferences().size,0);assert(registry.status().nodes<5,'Unowned asset graphs retire after the committed reference boundary.');
registry.reset();hot.reset();store.reset();full.reset();fullView.reset();root.ships=[body];root.part=blueprint.parts[0];root.presentation.drives=[[body,body.driveVisual]];assert.notEqual(send().part,oldPart);
// A newly introduced asset sharing a prior hot object stays in the hot graph.
const previous={value:1},lateRoot={ships:[],wrecks:[],previous,presentation:{drives:[]}},lateRegistry=new AssetRegistry(),lateHot=W.encoder({retained:true,scalarLanes:true,external:value=>lateRegistry.lookup(value)}),lateView=new ViewStore();
function lateSend(){const assets=lateRegistry.prepare(lateRoot,lateRoot.presentation,lateHot),f=lateHot.encode(lateRoot),p={version:5,generation:f.packet.generation,frame:f.packet.frame,numbers:f.packet.numbers,count:f.packet.count,graph:f.packet,...(assets?{assets:assets.packet}:{}),created:f.packet.created,removed:f.packet.removed};const copy=structuredClone(p,{transfer:[...f.transfer,...(assets?.transfer||[])]}),v=lateView.apply(copy);lateHot.recycle(copy.numbers);if(copy.assets)lateRegistry.recycle(copy.assets.numbers);return v;}
lateSend();lateRoot.ships=[{d:{name:'late'},model:{blueprint:{parts:[previous]}}}];let late=lateSend();assert.equal(late.ships[0].model.blueprint.parts[0],late.previous);assert.equal(lateRegistry.lookup(lateRoot.ships[0].model.blueprint),undefined);previous.value=9;late=lateSend();assert.equal(late.ships[0].model.blueprint.parts[0].value,9);assert(lateRegistry.status().fallbacks>0);
// Accessors and live actor graphs are never silently frozen as asset data.
let getterReads=0;const unsupported={get value(){getterReads++;return 1;}},actor={id:3,alive:true,model:{},d:{}};
const unowned=new AssetRegistry();unowned.prepare({ships:[{d:unsupported,model:{blueprint:{owner:actor}}}]},{},{lookup:()=>undefined,externalReferences:()=>new Map()});assert.equal(getterReads,0);assert.equal(unowned.lookup(unsupported),undefined);assert.equal(unowned.lookup(actor),undefined);assert(unowned.status().fallbacks>=2);
console.log(JSON.stringify({passed:true,frames,assetPublications:publications,steadyDamageFrames:200,cases:['full graph and material aliases','no asset publication for movement or damage','shared child lifetime','generation reset','late hot overlap fallback','no accessor execution or live-actor freezing']}));
