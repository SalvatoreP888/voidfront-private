// Prove strict type erasure preserves each complete authoritative factory body.
// The pinned compiler emits the comparison JS; no handwritten transpiler is used.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {parse} from 'acorn';
import {analyze} from 'eslint-scope';
import {createHash} from 'node:crypto';
const baseline='ebd58871e60ec6d9c870a844b27af3e5ffd7e40b';
const modules=[
 ['physics','46-living-physics','createPhysicsApi'],
 ['layered-damage','55-layered-damage','createLayeredDamageApi'],
 ['fleet-tactics','56-fleet-tactics','createFleetTacticsApi'],
 ['fleet-balance','57-fleet-balance','createFleetBalanceApi']
];
const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf081/source-proof';
fs.mkdirSync(out,{recursive:true});
execFileSync(process.execPath,['tools/node_modules/typescript/bin/tsc','-p','engine/simulation/tsconfig.numeric.json'],{stdio:'pipe'});
execFileSync(process.execPath,['tools/node_modules/typescript/bin/tsc','--ignoreConfig','--target','es2022','--module','esnext','--noCheck','--outDir',path.join(out,'ts-erasure'),...modules.map(([name])=>'engine/simulation/'+name+'.ts')],{stdio:'pipe'});
const parseModule=text=>parse(text,{ecmaVersion:2022,sourceType:'module',ranges:true});
const globals=text=>[...new Set(analyze(parseModule(text),{ecmaVersion:2022,sourceType:'module'}).globalScope.through.map(r=>r.identifier.name))].sort();
function clean(value){
 if(Array.isArray(value))return value.filter(node=>!(node?.type==='ExpressionStatement'&&node.directive==='use strict')).map(clean);
 if(!value||typeof value!=='object')return value;
 return Object.fromEntries(Object.entries(value).filter(([key])=>!['start','end','range','loc','raw'].includes(key)).map(([key,v])=>[key,clean(v)]));
}
const sha=value=>createHash('sha256').update(value).digest('hex');
const builtins=new Set(['Array','Error','Infinity','Int16Array','Map','Math','Number','Object','Promise','Set','String','Uint8Array','WeakMap','undefined']);
const report={complete:false,baseline,strictProject:'engine/simulation/tsconfig.numeric.json',domFreeTypecheck:true,modules:[]};
for(const [name,legacy,factory]of modules){
 const file='engine/simulation/'+name+'.ts',source=fs.readFileSync(file,'utf8');
 const original=execFileSync('git',['show',baseline+':modular/js/'+legacy+'.js'],{encoding:'utf8'});
 const originalFactory=parseModule(original).body[0].expression.arguments[1];
 const compiled=fs.readFileSync(path.join(out,'ts-erasure',name+'.js'),'utf8');
 const current=parseModule(compiled).body.find(node=>node.type==='ExportNamedDeclaration'&&node.declaration?.id?.name===factory)?.declaration;
 assert(current,'Missing exported factory: '+factory);
 const before=clean(originalFactory.body.body),after=clean(current.body.body);
 if(JSON.stringify(after)!==JSON.stringify(before)){
  fs.writeFileSync(path.join(out,name+'-before.ast.json'),JSON.stringify(before,null,2));
  fs.writeFileSync(path.join(out,name+'-after.ast.json'),JSON.stringify(after,null,2));
  assert.deepEqual(after,before,'Runtime syntax changed: '+name);
 }
 const freeGlobals=globals(compiled),priorGlobals=globals('('+original.slice(originalFactory.start,originalFactory.end)+');');
 assert.deepEqual(freeGlobals,priorGlobals,'A dependency changed during extraction: '+name);
 const ports=name==='physics'?new Set(['Buffer','atob','btoa','globalThis','performance']):new Set();
 assert.deepEqual(freeGlobals.filter(name=>!builtins.has(name)&&!ports.has(name)),[],'Unexpected external dependency: '+name);
 report.modules.push({file,original:'modular/js/'+legacy+'.js',factory,sourceSHA256:sha(source),compiledSHA256:sha(compiled),originalSHA256:sha(original),runtimeASTSHA256:sha(JSON.stringify(before)),statements:before.length,arithmeticAndIterationUnchanged:true,freeGlobals});
 console.log('PASS '+name+': complete runtime syntax and dependency identity match '+baseline.slice(0,7)+' after strict type erasure.');
}
report.complete=true;
fs.writeFileSync(path.join(out,'core-sources.json'),JSON.stringify(report,null,2)+'\n');
