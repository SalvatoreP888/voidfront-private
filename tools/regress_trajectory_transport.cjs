'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),{execFileSync}=require('node:child_process');
const Feel=require('../modular/js/50-weapon-feel.js'),oldModule={exports:{}};
new Function('module','exports',execFileSync('git',['show','19bfbb0:modular/js/50-weapon-feel.js'],{encoding:'utf8'}))(oldModule,oldModule.exports);
vm.runInThisContext(fs.readFileSync('modular/js/60-engine.js','utf8'));
const {TrajectoryFrameWriter}=VFEngine,Packet=VFEngine.FramePacket,encoder=Packet.encoder({retained:true,numericCache:true,scalarLanes:true}),decoder=Packet.decoder(),writer=new TrajectoryFrameWriter(),reference=oldModule.exports.presentation(),render=Feel.presentation(),rounds=[];
let comparisons=0,frames=0,maxPoints=0;
function sameView(a,b){assert.equal(!!a,!!b);if(!a)return;for(const k of ['x','y','vx','vy','age','kind','r','color','fighterRound','fragment'])assert(Object.is(a[k],b[k]),k+': '+a[k]+' / '+b[k]);comparisons++;}
function send(time){
 const input=reference.exportFrame(rounds),before=input.rows.map(([,r])=>r.points.map(p=>({...p}))),terminalBefore=input.terminal.map(t=>t.row.points.map(p=>({...p}))),packed=writer.write(input);
 assert.equal(packed.format,'trace-f64-v1');for(const [,row]of packed.rows){assert(row.points instanceof Float64Array);assert(row.points.length>=row.count*5);maxPoints=Math.max(maxPoints,row.count);}
 assert.deepEqual(input.rows.map(([,r])=>r.points.map(p=>({...p}))),before);assert.deepEqual(input.terminal.map(t=>t.row.points.map(p=>({...p}))),terminalBefore);
 const encoded=encoder.encode(packed),packet=structuredClone(encoded.packet,{transfer:encoded.transfer}),decoded=decoder.apply(packet);render.importFrame(decoded);
 for(const fraction of [-.1,0,.0001,.125,.25,.5,.75,.999,1,1.1]){
  for(let i=0;i<rounds.length;i++)sameView(reference.view(rounds[i],fraction),render.view(decoded.rows[i][0],fraction));
  const a=reference.terminals(fraction),b=render.terminals(fraction);assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)sameView(a[i],b[i]);
 }
 // Presentation consumes its private view cache; published terminal rows stay read-only.
 for(const t of decoded.terminal)assert(!Object.hasOwn(t.row,'view'));
 assert.deepEqual(input.rows.map(([,r])=>r.points.map(p=>({...p}))),before);assert.deepEqual(input.terminal.map(t=>t.row.points.map(p=>({...p}))),terminalBefore);
 encoder.recycle(packet.numbers);frames++;
}
for(let tick=0;tick<300;tick++){
 const time=tick/60;reference.begin(time);
 if(tick%3===0)rounds.push({x:tick?tick/3:-0,y:-tick/7,vx:71.125,vy:-29.75,age:0,kind:['shell','rail','torpedo','bioplasma'][tick%4],r:1,color:'#abc',_gen:tick});
 for(let i=0;i<rounds.length;i++){
  const p=rounds[i];reference.start(p,time);const n=tick===170&&i===0?5000:1+(tick+i)%8;
  for(let point=1;point<n;point++){p.x+=p.vx/60/n;p.y+=p.vy/60/n;reference.point(p,point/60/n);if((point+i)%3===0){p.vx=-p.vx;reference.point(p,point/60/n);}}
  p.x+=p.vx/60/n;p.y+=p.vy/60/n;p.age+=1/60;reference.end(p,time,false);
 }
 if(tick%7===0&&rounds.length>2){const p=rounds.shift();reference.end(p,time,true,1/120);p.x=99999;p.vx=-88888;}
 send(time);
 if(tick===140){writer.reset();encoder.reset();decoder.reset();render.clear();send(time);}
}
reference.clear();rounds.length=0;send(6);assert.equal(writer.status().active,0);assert.equal(writer.status().terminal,0);writer.reset();assert.deepEqual(writer.status(),{active:0,terminal:0,pooledBytes:0,quarantined:0});
// Empty publications must retire and eventually release the per-round storage,
// even when the authoritative projectile pool still owns every retired object.
const retained=[];
for(let cycle=0;cycle<100;cycle++){
 const round={_gen:cycle},sample={time:cycle,end:1/60,points:[{t:0,x:-0,y:NaN,vx:Infinity,vy:-Infinity}]};retained.push(round);
 const packed=writer.write({time:cycle,rows:[[round,sample]],terminal:[]});assert(Object.is(packed.rows[0][1].points[1],-0));assert(Number.isNaN(packed.rows[0][1].points[2]));
 writer.write({time:cycle,rows:[],terminal:[]});assert.equal(writer.status().active,0);assert(writer.status().pooledBytes<=4*1024*1024);
}
writer.reset();assert.equal(writer.status().pooledBytes,0);
const frozenTerminal={round:Object.freeze({kind:'shell',r:1,age:1/60}),row:Object.freeze({time:9,end:1/60,count:2,points:new Float64Array([0,0,0,60,0,1/60,1,0,60,0])})};
render.importFrame(Object.freeze({format:'trace-f64-v1',time:9,rows:Object.freeze([]),terminal:Object.freeze([Object.freeze(frozenTerminal)])}));assert.equal(render.terminals(.5)[0].x,.5);
for(const row of [{count:0,points:new Float64Array(5)},{count:2,points:new Float64Array(5)},{count:1,points:new Float32Array(5)},{count:1.5,points:new Float64Array(10)}])assert.throws(()=>render.importFrame({format:'trace-f64-v1',time:10,rows:[],terminal:[{round:{},row}]}),/Invalid projectile/);
assert.equal(render.terminals(.5)[0].x,.5,'Invalid packets reject before replacing a committed frame.');
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf078/trajectory-unit';fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'trajectory-unit.json'),JSON.stringify({complete:true,frames,comparisons,maxPoints,sourceSamplesPreserved:true,renderOnly:true},null,2)+'\n');
console.log('PASS '+frames+' packed trajectory frames, '+comparisons+' exact interpolation comparisons; '+maxPoints+' points without truncation, pool retirement and reset.');
