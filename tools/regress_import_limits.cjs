// Import budgets reject before reconstruction; shared worker/main validator parity.
const assert=require('node:assert/strict'),vm=require('node:vm');
const codec=require('../modular/js/05-save-codec.js'),core=require('../modular/js/06-v2-core.js');
const sections=['ships','rounds','wrecks','chips','groups','sites','bodies','rocks','statics','pending'];
function fixture(){return Object.assign({magic:'VF-SAVE',schema:2,encoding:'le-base64-chunks-1',game:'Voidfront',rng:1,idNext:2,savedAt:{tick:0,sim:0},globals:{factionChoice:{0:'aegis',1:'machine'}},templates:{}},Object.fromEntries(sections.map(k=>[k,[]])));}
function limitError(fn){assert.throws(fn,error=>error.code==='VF_SAVE_LIMIT');}
(async()=>{
 const doc=fixture(),text=JSON.stringify(doc),utf8=new TextEncoder().encode(text);
 assert.deepEqual(codec.decode(text),doc);
 limitError(()=>codec.decode(text,{maxOutputBytes:utf8.length-1}));
 assert.deepEqual(codec.decode(text,{maxOutputBytes:utf8.length}),doc);
 const unicode=fixture();unicode.globals.label='🛸é';const unicodeText=JSON.stringify(unicode),unicodeBytes=Buffer.byteLength(unicodeText);
 limitError(()=>codec.decode(unicodeText,{maxOutputBytes:unicodeBytes-1}));assert.deepEqual(codec.decode(unicodeText,{maxOutputBytes:unicodeBytes}),unicode);
 assert.throws(()=>codec.importLimits({maxInputBytes:NaN}));
 const arrays=fixture();arrays.globals.extra=[core.encodeTyped(Uint8Array.of(1,2,3),'u8'),core.encodeTyped(Uint16Array.of(4,5),'u16')];
 limitError(()=>codec.decode(arrays,{maxDecodedBytes:6}));assert.equal(codec.decode(arrays,{maxDecodedBytes:7}),arrays);
 const delta=fixture(),n=4,base={nx:2,ny:2,nz:1,plane:4,cs:1};
 for(const [name,array,type]of [['mat',new Uint8Array(n),'u8'],['hp',new Uint8Array(n),'u8'],['role',new Uint8Array(n),'u8'],['top',new Int8Array(n),'i8']])base[name]=core.encodeTyped(array,type);
 delta.templates['0:cruiser']=base;delta.ships=[{id:1,type:'cruiser',team:0,x:0,y:0,vx:0,vy:0,vox:{__hullDelta:1,fields:{},chunks:{hp:[[0,core.encodeTyped(Uint8Array.of(1),'u8')]]}}}];
 // 16 encoded base bytes + 1 page byte + 8 inherited HP/top bytes.
 limitError(()=>codec.decode(delta,{maxDecodedBytes:24}));assert.equal(codec.decode(delta,{maxDecodedBytes:25}),delta);
 limitError(()=>codec.decode(doc,{maxNodes:1}));
 const entities=fixture();entities.pending=[{},{}];limitError(()=>codec.decode(entities,{maxEntities:1}));assert.equal(codec.decode(entities,{maxEntities:2}),entities);
 const deep=fixture();let current=deep.globals;for(let i=0;i<130;i++)current=current.child={};assert.throws(()=>codec.decode(deep),/nested data too deep/);
 const legacy=fixture();delete legacy.schema;delete legacy.encoding;delete legacy.pending;delete legacy.templates;delete legacy.rng;legacy.version=0;legacy.seed=777;
 const migrated=codec.decode(legacy);assert.equal(migrated.rng,777);assert.equal(migrated.schema,1);assert.deepEqual(migrated.pending,[]);assert.deepEqual(migrated.templates,{});
 const workerCodec=vm.runInNewContext(codec.workerSource());
 assert.equal(JSON.stringify(workerCodec.decode(legacy)),JSON.stringify(migrated));assert.equal(JSON.stringify(workerCodec.decode(text)),JSON.stringify(doc));
 assert.throws(()=>workerCodec.decode(arrays,{maxDecodedBytes:6}),error=>error.code==='VF_SAVE_LIMIT');
 console.log('PASS UTF-8 byte, cumulative decoded arrays, damage reconstruction, structural depth/node/entity budgets and shared worker codec');
 let cancelled=false,delivered=0;const stream=new ReadableStream({pull(controller){delivered++;controller.enqueue(new Uint8Array(8));},cancel(){cancelled=true;}});
 await assert.rejects(core.readBounded(stream,10),error=>error.code==='VF_SAVE_LIMIT');assert.ok(cancelled);assert.ok(delivered<=3);
 const exact=await core.readBounded(new Blob([Uint8Array.of(1,2,3)]).stream(),3);assert.deepEqual(exact,Uint8Array.of(1,2,3));
 const highlyCompressed=await new Response(new Blob(['x'.repeat(1024*1024)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();assert.ok(highlyCompressed.byteLength<2048);
 await assert.rejects(core.readBounded(new Blob([highlyCompressed]).stream().pipeThrough(new DecompressionStream('gzip')),4096),error=>error.code==='VF_SAVE_LIMIT');
 const abort=new AbortController();let abortCancelled=false;const slow=new ReadableStream({start(){},cancel(){abortCancelled=true;}});
 const pending=core.readBounded(slow,10,abort.signal);abort.abort(new DOMException('Cancelled','AbortError'));await assert.rejects(pending,error=>error.name==='AbortError');assert.ok(abortCancelled);
 console.log('PASS bounded gzip/plain streaming cancels on overflow and AbortSignal without a complete output allocation');
 // Exercise the actual worker handler with streams and the identical codec.
 const posted=[],context={Blob,Response,CompressionStream,DecompressionStream,TextDecoder,Uint8Array,ArrayBuffer,Number,Error,globalThis:null};context.globalThis=context;context.postMessage=value=>posted.push(value);
 vm.runInNewContext('('+core.compressionWorker.toString()+')('+core.readBounded.toString()+','+codec.workerSource()+')',context);
 await context.onmessage({data:{id:1,kind:'import',bytes:utf8.buffer,limits:codec.importLimits()}});assert.equal(JSON.stringify(posted.at(-1).doc),JSON.stringify(doc));
 await context.onmessage({data:{id:2,kind:'import',bytes:highlyCompressed,limits:codec.importLimits({maxOutputBytes:4096})}});assert.equal(posted.at(-1).code,'VF_SAVE_LIMIT');assert.equal(posted.at(-1).id,2);
 console.log('PASS actual worker parses/validates supported JSON and rejects streamed gzip expansion');
})().catch(error=>{console.error(error);process.exitCode=1;});
