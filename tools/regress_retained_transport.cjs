'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
vm.runInThisContext(fs.readFileSync(require.resolve('../modular/js/60-engine.js'),'utf8'));
const packet=VFEngine.FramePacket;
const W={...packet,encoder:options=>packet.encoder({...options,numericCache:true,retained:true})};
for(const name of ['regress_frame_wire.cjs','regress_frame_packet.cjs']){
 let code=fs.readFileSync(require.resolve('./'+name),'utf8');
 code=code.replace("W=require('../modular/js/54-frame-wire.js')",'W=retainedWire').replace('const W=globalThis.VFEngine.FramePacket;','const W=retainedWire;');
 if(name==='regress_frame_packet.cjs')code=code.replace("new Function('require','console',original.replace(\"W=require('../modular/js/54-frame-wire.js')\",'W=globalThis.VFEngine.FramePacket'))(require,console);",'');
 new Function('require','console','retainedWire',code)(require,console,W);
}
const e=W.encoder(),d=W.decoder(),child={_gen:1,x:0},mounts=[child,null],root={items:[child],mounts,optional:undefined};
e.mounts(mounts,[0,1]);
const send=()=>{const f=e.encode(root),p=structuredClone(f.packet,{transfer:f.transfer}),view=d.apply(p);e.recycle(p.numbers);return view;};
let view=send(),old=view.items[0];child._gen++;child.x=9;view=send();assert.notEqual(view.items[0],old);assert.equal(view.items[0],view.mounts[0]);assert.equal(view.items[0].x,9,'Reused identities change even inside an unchanged mount schema.');
mounts[1]={angle:2};assert.equal(send().mounts[1].angle,2);
for(let i=0;i<1000;i++){
 child.x=i/7;root.optional=[undefined,null,-0,NaN,Infinity,'x',child][i%7];
 if(i%3)root.transient={x:i};else delete root.transient;
 if(i%11===0)root.items.push({x:i});if(root.items.length>8)root.items.splice(1,1);
 view=send();assert.equal(view.items[0].x,child.x);assert(Object.is(view.optional,root.optional)||view.optional===view.items[0]);assert.deepEqual(view.transient,root.transient);
}
root.items=[];root.mounts=[];delete root.optional;delete root.transient;send();assert(e.status().nodes<5,'Detached mutable records retire.');
const cyclic={child:{value:1}};cyclic.child.parent=cyclic;root.asset=cyclic;e.stamp(cyclic,0);view=send();assert.equal(view.asset.child.parent,view.asset);
delete root.asset;send();assert(e.status().nodes<5,'Detached immutable cycles retire as a graph.');assert(d.status().nodes<5);
for(let i=0;i<100;i++){root.asset={child:{value:i}};root.asset.child.parent=root.asset;e.stamp(root.asset,i);send();}
assert(e.status().nodes<8,'Repeated cyclic assets have bounded ownership.');
e.reset();d.reset();assert.equal(send().asset.child.value,99);
const wires=[packet.encoder(),W.encoder()],views=[packet.decoder(),packet.decoder()],round={kind:'shell',damage:1,vx:1,_gen:1,x:0},world={rounds:[round]};
for(let i=0;i<1600;i++){
 round.x=i/7;
 if(i%3)round.guided=i%2===0;else delete round.guided;
 if(i%7)round.transit=null;else round.transit={x:i};
 if(i%11)round.color=undefined;else delete round.color;
 if(i%17===0){round._gen++;delete round.transit;}
 const published=wires.map((wire,index)=>{const f=wire.encode(world),p=structuredClone(f.packet,{transfer:f.transfer}),view=views[index].apply(p);wire.recycle(p.numbers);return view;});
 assert.deepEqual(published[1],published[0],'Fixed field programs preserve optional presence, deletion and pooled generations.');
}
delete round.damage;round.unprojected='now a general record';
const general=wires.map((wire,index)=>{const f=wire.encode(world),p=structuredClone(f.packet,{transfer:f.transfer}),view=views[index].apply(p);wire.recycle(p.numbers);return view;});assert.deepEqual(general[1],general[0],'A record that stops being a projectile returns to the general field path.');
console.log('PASS retained contract, generations, mount activation, mixed scalar churn, cyclic asset disposal and replacement');
