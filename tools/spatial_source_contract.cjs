'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process'),acorn=require('acorn'),scope=require('eslint-scope');
const importLine="import {createOrderedGridClass} from '../spatial/ordered-grid';\n",binding='const Grid=createOrderedGridClass(v2Engine,V2Core);';
const parse=s=>acorn.parse(s,{ecmaVersion:2022,sourceType:'module',ranges:true});
const clean=v=>Array.isArray(v)?v.map(clean):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([k])=>!['start','end','loc','range','raw'].includes(k)).map(([k,x])=>[k,clean(x)])):v;
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
function legacyGrid(source){const factory=parse(source).body.find(n=>n.type==='ExportNamedDeclaration'&&n.declaration?.id?.name==='createKernel')?.declaration;assert(factory);const grid=factory.body.body.find(n=>n.type==='ClassDeclaration'&&n.id.name==='Grid');assert(grid);return{node:grid,source:source.slice(grid.start,grid.end)};}
function proveGridClass(legacy){
 const prior=legacyGrid(legacy),file='engine/spatial/ordered-grid.ts',source=fs.readFileSync(file,'utf8'),directory=fs.mkdtempSync(path.join(os.tmpdir(),'vf-grid-source-'));let compiled;
 try{execFileSync(process.execPath,['tools/node_modules/typescript/bin/tsc','--ignoreConfig','--target','es2022','--module','esnext','--noCheck','--outDir',directory,file],{stdio:'pipe'});compiled=fs.readFileSync(path.join(directory,'ordered-grid.js'),'utf8');}finally{fs.rmSync(directory,{recursive:true,force:true});}
 const tree=parse(compiled);assert.equal(tree.body.length,1,'No module-level state or side effects.');const factory=tree.body[0].declaration;assert.equal(factory?.type,'FunctionDeclaration');assert.equal(factory.id.name,'createOrderedGridClass');assert.deepEqual(factory.params.map(p=>p.name),['v2Engine','V2Core']);assert.equal(factory.body.body.length,2);const [current,returned]=factory.body.body;assert.equal(returned.type,'ReturnStatement');assert.equal(returned.argument.name,'Grid');assert.deepEqual(clean(current),clean(prior.node),'Grid runtime syntax/arithmetic/order changed.');
 const globals=[...new Set(scope.analyze(tree,{ecmaVersion:2022,sourceType:'module'}).globalScope.through.map(r=>r.identifier.name))].sort();assert.deepEqual(globals,['Infinity','Map','Math','Number']);
 return{report:{complete:true,file,sourceSHA256:hash(source),compiledSHA256:hash(compiled),originalClassSHA256:hash(prior.source),runtimeASTSHA256:hash(JSON.stringify(clean(current))),methods:current.body.body.length,globals,exactRuntimeAST:true,scope:'Pinned TypeScript erasure preserves the complete class and all arithmetic/order; factory receives the same live dependency objects.'},compiled,prior};
}
function restoreSpatialExtraction(current,legacy){
 if(!current.includes(importLine))return current;
 const proof=proveGridClass(legacy);assert.equal(current.split(importLine).length,2);assert.equal(current.split(binding).length,2);return current.replace(importLine,'').replace(binding,proof.prior.source);
}
module.exports={proveGridClass,restoreSpatialExtraction,legacyGrid,importLine,binding};
