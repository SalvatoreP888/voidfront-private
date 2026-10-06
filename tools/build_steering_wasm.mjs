// Reproducible Float64 kernel, embedded for offline/standalone play.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),root=fileURLToPath(new URL('..',import.meta.url));
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'vf-steering-'));
try{
 const source=path.join(root,'tools/steering-kernel.ts'),output=path.join(temp,'steering.wasm');
 execFileSync(process.execPath,[require.resolve('assemblyscript/bin/asc.js'),source,'--runtime','stub','--optimize','--noAssert','--outFile',output],{stdio:'inherit'});
 const bytes=fs.readFileSync(output),target=path.join(root,'modular/js/09-performance-core.js');
 // Match the monolith builder's LF convention on Windows checkouts too.
 const readLF=file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
 const sha=crypto.createHash('sha256').update(readLF(source)).digest('hex');
 const block=`// BEGIN GENERATED STEERING WASM\n // Source SHA-256: ${sha}; AssemblyScript 0.28.20; fastMath disabled.\n const STEERING_WASM=new Uint8Array([${[...bytes].join(',')}]);\n // END GENERATED STEERING WASM`;
 const original=readLF(target),next=original.replace(/\/\/ BEGIN GENERATED STEERING WASM[\s\S]*?\/\/ END GENERATED STEERING WASM/,block);
 if(next===original&&!original.includes(block))throw Error('Missing kernel embed markers');
 if(process.argv.includes('--check')){if(next!==original)throw Error('Embedded steering kernel is stale');}else fs.writeFileSync(target,next);
 console.log(JSON.stringify({bytes:bytes.length,sourceSHA256:sha,wasmSHA256:crypto.createHash('sha256').update(bytes).digest('hex'),checked:process.argv.includes('--check')}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
