// Compare runtime syntax to the actual previous production module. Type erasure
// must preserve every expression, statement, field and iteration order.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';import {parse} from 'acorn';import {analyze} from 'eslint-scope';import {createHash} from 'node:crypto';
const baseline='ea5d7ed71ea101494aea37ccf6f7de759f026865',file='engine/simulation/routed-systems.ts',original=execFileSync('git',['show',baseline+':modular/js/47-routed-systems.js'],{encoding:'utf8'}),source=fs.readFileSync(file,'utf8'),out=process.env.VF_EVIDENCE_DIR||'_scratch/vf079/source-proof';fs.mkdirSync(out,{recursive:true});
execFileSync(process.execPath,['tools/node_modules/typescript/bin/tsc','-p','engine/simulation/tsconfig.routed.json'],{stdio:'pipe'});
// Use the pinned compiler's CLI: TypeScript 7 intentionally has no legacy
// transpileModule API. Typechecking is a separate strict project gate.
execFileSync(process.execPath,['tools/node_modules/typescript/bin/tsc','--ignoreConfig','--target','es2022','--module','esnext','--noCheck','--outDir',path.join(out,'ts-erasure'),file],{stdio:'pipe'});
const compiled={code:fs.readFileSync(path.join(out,'ts-erasure','routed-systems.js'),'utf8')};
const read=text=>parse(text,{ecmaVersion:'latest',sourceType:'module'}),before=read(original).body[0].expression.arguments[1].body.body.slice(0,-1),after=read(compiled.code).body.filter(node=>node.type!=='ExportNamedDeclaration');
function clean(value){if(Array.isArray(value))return value.map(clean);if(!value||typeof value!=='object')return value;return Object.fromEntries(Object.entries(value).filter(([key])=>!['start','end','loc','raw'].includes(key)).map(([key,v])=>[key,clean(v)]));}
// ESM is strict by specification; the generated compatibility entry must
// carry its explicit strict directive, verified by the bundle contract.
const directives=node=>!(node.type==='ExpressionStatement'&&node.directive==='use strict');
// The optional priority solver is additive. Remove only its two named
// declarations and its one explicit export before comparing every old node.
const factory=after.find(n=>n.type==='FunctionDeclaration'&&n.id.name==='create');
// The synchronous fleet status read reuses one resolved row. Isolate the
// new scope and the two read guards before comparing the old arithmetic.
const legacyFactory=before.find(n=>n.type==='FunctionDeclaration'&&n.id.name==='create');
const named=(body,name)=>body.find(n=>n.type==='FunctionDeclaration'&&n.id.name===name);
const statement=code=>read('function probe(){'+code+'}').body[0].body.body[0];
const variables=factory.body.body.find(n=>n.type==='VariableDeclaration'&&n.declarations[0].id.name==='reading');
assert.deepEqual(clean(variables),clean(statement('let reading,powerRow=null;')));
factory.body.body=factory.body.body.filter(n=>n!==variables);
const state=named(factory.body.body,'state'),ensure=named(factory.body.body,'ensurePower');
assert.deepEqual(clean(state.body.body.shift()),clean(statement('if(b===reading)return powerRow;')));
const oldProbe=named(legacyFactory.body.body,'ensurePower').body.body;
assert.deepEqual(clean(ensure.body.body[0]),clean(statement('if(b===reading&&row===powerRow||!host.livePower?.(b)||row.checking)return;')));
assert.deepEqual(clean(ensure.body.body[2]),clean(statement('if(!dirty){for(const i of row.graph.plan.byKind.reactor||[]){if(row.scales[i]===(host.reactorScale?.(b,i)??1))continue;dirty=true;break;}}')));
ensure.body.body[0]=oldProbe[0];ensure.body.body[2]=oldProbe[2];
const addedNames=new Set(['solvePreparedDrive','solvePriorityDrive','withPowerRead']);
for(const name of addedNames)assert.equal(factory.body.body.filter(n=>n.type==='FunctionDeclaration'&&n.id.name===name).length,1,'Expected one additive solver: '+name);
const oldSolve=factory.body.body.find(n=>n.type==='FunctionDeclaration'&&n.id.name==='solveDrive');
const preparedSolve=factory.body.body.find(n=>n.type==='FunctionDeclaration'&&n.id.name==='solvePreparedDrive');
const tail=fn=>fn.body.body.slice(fn.body.body.findIndex(n=>n.type==='ForStatement'&&n.init?.declarations?.[0]?.id?.name==='pass'));
assert.deepEqual(clean(tail(preparedSolve)),clean(tail(oldSolve)),'The four passes, reductions and effort arithmetic must remain exact.');
factory.body.body=factory.body.body.filter(n=>n.type!=='FunctionDeclaration'||!addedNames.has(n.id.name));
const returned=factory.body.body.at(-1);assert.equal(returned.type,'ReturnStatement');
for(const name of ['solvePriorityDrive','withPowerRead']){
 const added=returned.argument.properties.filter(p=>p.key.name===name);assert.equal(added.length,1);assert.equal(added[0].value.name,name);assert(added[0].shorthand);
 returned.argument.properties=returned.argument.properties.filter(p=>p!==added[0]);
}
const a=clean(before.filter(directives)),b=clean(after.filter(directives));
const scope=analyze(parse(compiled.code,{ecmaVersion:2022,sourceType:'module',ranges:true}),{ecmaVersion:2022,sourceType:'module'});
const globals=[...new Set(scope.globalScope.through.map(r=>r.identifier.name))].sort(),allowed=new Set(['WeakMap','Map','Math','JSON','Number','String','Object','Error','Infinity','undefined','Uint8Array','Int32Array','Float64Array']);assert.deepEqual(globals.filter(name=>!allowed.has(name)),[],'The authoritative module has only explicit ports and ES builtins.');
try{if(JSON.stringify(b)!==JSON.stringify(a)){const work=[[a,b,'$']];while(work.length){const [x,y,p]=work.pop();if(Object.is(x,y))continue;if(!x||!y||typeof x!=='object'||typeof y!=='object')throw Error('Changed runtime syntax at '+p+': '+JSON.stringify(x)+' / '+JSON.stringify(y));const left=Object.keys(x),right=Object.keys(y);assert.deepEqual(right,left,'Changed syntax keys at '+p);for(let i=left.length-1;i>=0;i--){const k=left[i];work.push([x[k],y[k],p+'.'+k]);}}}}
catch(error){fs.writeFileSync(path.join(out,'before.ast.json'),JSON.stringify(a,null,2));fs.writeFileSync(path.join(out,'after.ast.json'),JSON.stringify(b,null,2));throw error;}
const sha=value=>createHash('sha256').update(value).digest('hex'),report={complete:true,baseline,file,sourceSHA256:sha(source),compiledSHA256:sha(compiled.code),originalSHA256:sha(original),runtimeASTSHA256:sha(JSON.stringify(a)),statements:a.length,arithmeticAndIterationUnchanged:true,additivePrioritySolver:true,scopedPowerRead:true,domFreeTypecheck:true,freeGlobals:globals};fs.writeFileSync(path.join(out,'routed-source.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS original routed module runtime syntax exactly matches '+baseline.slice(0,7)+' after strict TypeScript erasure; '+a.length+' top-level statements.');
