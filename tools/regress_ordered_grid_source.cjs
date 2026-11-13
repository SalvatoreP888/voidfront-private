'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const {proveGridClass,restoreSpatialExtraction}=require('./spatial_source_contract.cjs'),baseline='d8e182864d99eb4d346e026bb36c24e2f09bba41',file='engine/simulation/kernel.js';
execFileSync(process.execPath,['tools/node_modules/typescript/bin/tsc','-p','engine/spatial/tsconfig.json'],{stdio:'pipe'});
const legacy=execFileSync('git',['show',baseline+':'+file],{encoding:'utf8',maxBuffer:4*1024*1024}),current=fs.readFileSync(file,'utf8'),proof=proveGridClass(legacy);
assert.notEqual(current,legacy);assert.equal(restoreSpatialExtraction(current,legacy),legacy,'All remaining kernel bytes must be unchanged.');
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf093/source-proof';fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/ordered-grid.js',proof.compiled);fs.writeFileSync(out+'/ordered-grid-source.json',JSON.stringify({...proof.report,baseline,otherKernelBytesExact:true,domFreeStrictTypes:true},null,2)+'\n');console.log('PASS complete Grid runtime AST, live dependency objects, ES2022-only strict types and all remaining kernel bytes.');
