'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),crypto=require('node:crypto');
if(!global.gc){execFileSync(process.execPath,['--expose-gc',__filename],{stdio:'inherit',env:process.env});process.exit(0);}
const prior='f480afe8bca3b63a1742ea5e8a9b598cd942f256',oldSource=execFileSync('git',['show',prior+':modular/js/60-engine.js'],{encoding:'utf8',maxBuffer:16*1024*1024}),current=fs.readFileSync('modular/js/60-engine.js','utf8');
vm.runInThisContext(oldSource);const old=VFEngine.FramePacket;vm.runInThisContext(current);const candidate=VFEngine.FramePacket;
const rows=[],cells=262144,frames=128;
function measure(codec){
 global.gc();const before=process.memoryUsage(),encoder=codec.encoder(),decoder=codec.decoder(),model={nx:cells,ny:1,nz:1,cs:1,version:0,mat:new Uint8Array(cells).fill(1),hp:new Uint8Array(cells).fill(200),top:new Int16Array(cells)},world={ships:[{id:1,x:0,model}]};let bindings=0,published;
 const at=performance.now();
 for(let frame=0;frame<=frames;frame++){
  if(frame){model.hp.fill(frame,((frame-1)*1024)%cells,(frame*1024)%cells||cells);model.version++;}
  const encoded=encoder.encode(world),packet=structuredClone(encoded.packet,{transfer:encoded.transfer});bindings+=packet.bindings.length;published=decoder.apply(packet);encoder.recycle(packet.numbers);
 }
 const elapsedMs=performance.now()-at;global.gc();const after=process.memoryUsage();
 assert.deepEqual(published.ships[0].model.hp,model.hp);assert.deepEqual(published.ships[0].model.mat,model.mat);assert.deepEqual(published.ships[0].model.top,model.top);assert.equal(model.hp.byteLength,cells);
 return{elapsedMs,bindings,retainedHeapBytes:after.heapUsed-before.heapUsed,retainedArrayBufferBytes:after.arrayBuffers-before.arrayBuffers,encoder:encoder.status(),decoder:decoder.status()};
}
for(let pair=0;pair<5;pair++)for(const name of pair%2?['candidate','prior']:['prior','candidate']){const row={pair,name,...measure(name==='candidate'?candidate:old)};rows.push(row);if(name==='candidate')assert(row.bindings<32,'Material cell changes cannot retain scalar bindings.');else assert(row.bindings>100000,'The independent prior implementation reproduces the retained-binding regression.');}
const definition=Array.from({length:131072},(_,i)=>i/10);definition.push(Math.PI,-0,Infinity);
const assetEncoder=candidate.encoder(),assetDecoder=candidate.decoder(),assetFrame=assetEncoder.encode({d:{indices:definition}}),assetPacket=structuredClone(assetFrame.packet,{transfer:assetFrame.transfer});
assert.deepEqual(assetDecoder.apply(assetPacket).d.indices,definition,'Immutable definition numbers preserve full precision.');
assert(assetPacket.bindings.length<8,'Immutable geometry never needs live numeric bindings.');
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf074/material-transport';fs.mkdirSync(out,{recursive:true});
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
fs.writeFileSync(path.join(out,'material-transport.json'),JSON.stringify({label:'Five paired synthetic damage-storage checks with explicit GC; not a full-game performance or hardware qualification',priorCommit:prior,priorSHA256:hash(oldSource),candidateCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),candidateSHA256:hash(current),node:process.version,cells,frames,rows},null,2)+'\n');
console.log('PASS exact material bytes through 131,072 damaged cells; bounded scalar bindings and five paired retained-storage measurements.');
