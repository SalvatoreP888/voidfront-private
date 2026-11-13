'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const W=new Function(fs.readFileSync(require.resolve('../modular/js/60-engine.js'),'utf8')+';return VFEngine;')();
const before=new Function(execFileSync('git',['show','85fc0d27e96ccf9e4abd43c1f2e9586a7331dfc3:modular/js/60-engine.js'],{encoding:'utf8',maxBuffer:8*1024*1024})+';return VFEngine;')();
function channel(Engine){const encoder=Engine.FramePacket.encoder(),decoder=Engine.FramePacket.decoder();return{encoder,send(state){const f=encoder.encode(state),p=structuredClone(f.packet,{transfer:f.transfer}),view=decoder.apply(p);encoder.recycle(p.numbers);return view;}};}
const old=channel(before),ordinary=channel(W),equipment={initial:{power:1},health:[1,1],mounts:[null,{angle:0}],revision:0},plain={equipment};
old.send(plain);ordinary.send(plain);equipment.mounts[0]={angle:.75};assert.equal(old.send(plain).equipment.mounts[0],null,'The frozen implementation reproduces the inactive-slot publication defect.');assert.equal(ordinary.send(plain).equipment.mounts[0].angle,.75,'Unknown arrays cannot infer structure from occupied slots.');
const count=4096,parts=Array.from({length:count},(_,i)=>({kind:i===0||i===count-1?'gun':'armor'})),body={model:{blueprint:{parts}},componentState:{initial:{power:1},health:new Array(count).fill(1),mounts:new Array(count).fill(null),revision:0}},state={ships:[body],wrecks:[]},wire=channel(W),schemas=new W.MountSchemas({gun:{}});
const send=()=>{schemas.prepare(state,wire.encoder);return wire.send(state).ships[0];};
send();body.componentState.mounts[count-1]={angle:.2,cooldown:0};let view=send();assert.equal(view.componentState.mounts[count-1].angle,.2);
const published=view.componentState.mounts[count-1];body.componentState.mounts[count-1].angle=.4;view=send();assert.equal(view.componentState.mounts[count-1],published);assert.equal(published.angle,.4);assert(wire.encoder.status().fieldsRead<50,'Stable frames inspect possible weapon slots, not thousands of structural nulls.');
body.componentState.mounts[0]={angle:1};view=send();assert.equal(view.componentState.mounts[0].angle,1,'A second initially inactive slot can become live.');
body.componentState.mounts[count-1]=null;assert.equal(send().componentState.mounts[count-1],null);
body.model={blueprint:{parts:parts.map((part,i)=>i===5?{kind:'gun'}:part)}};body.componentState.mounts[5]={angle:2};assert.equal(send().componentState.mounts[5].angle,2,'Refitting invalidates the immutable slot program even when the array is reused.');
body.componentState.health[5]=.3;body.componentState.revision++;assert.equal(send().componentState.health[5],.3);
wire.encoder.reset();schemas.reset();assert.equal(send().componentState.mounts[5].angle,2,'World replacement re-registers schemas before the first new packet.');
body.componentState.mounts.push(null);send();body.componentState.mounts[count]={angle:3};assert.equal(send().componentState.mounts[count].angle,3,'A layout mismatch revokes an already registered sparse program.');
for(const slots of [[-1],[body.componentState.mounts.length],[1,1],[2,1]])assert.throws(()=>wire.encoder.mounts(body.componentState.mounts,slots),/Invalid/);
console.log('PASS frozen inactive-slot reproduction, general-array fallback, 4096-slot sparse updates, repair/refit invalidation and world replacement');
