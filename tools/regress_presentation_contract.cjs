'use strict';
// Derive required projectile fields from real rendering consumers. A new
// visible weapon flag must not silently disappear from the compact projection.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),acorn=require('acorn');
const consumers=new Set(['drawSaucerRound','drawBiter','drawRamDrone','drawDroneLocator','drawSeeker','drawEscalationRound','drawAncientProjectile','drawOrdnanceReference','drawOrdnanceResident','drawOrdnanceInstanced','residentRoundQuads']);
function traverse(node,visit){if(!node||typeof node!=='object')return;visit(node);for(const value of Object.values(node)){if(Array.isArray(value)){for(const child of value)traverse(child,visit);}else if(value&&typeof value.type==='string')traverse(value,visit);}}
const keys=new Set(),found=new Set(),read=node=>{if(node.type==='MemberExpression'&&node.object.type==='Identifier'&&node.object.name==='p'&&!node.computed)keys.add(node.property.name);};
traverse(acorn.parse(fs.readFileSync('modular/js/03-main.js','utf8'),{ecmaVersion:'latest'}),node=>{if(node.type==='FunctionDeclaration'&&consumers.has(node.id.name)){found.add(node.id.name);traverse(node,read);}});
assert.deepEqual(found,consumers,'Every named production consumer must remain covered.');
for(const [file,names] of [['21-combat-presentation.js',['trail','hotTrail']],['45-cinematic-engine.js',['round','colorFor']]]){
 const foundHelpers=new Set();traverse(acorn.parse(fs.readFileSync('modular/js/'+file,'utf8'),{ecmaVersion:'latest'}),node=>{if(node.type==='FunctionDeclaration'&&names.includes(node.id.name)){foundHelpers.add(node.id.name);traverse(node,read);}});assert.equal(foundHelpers.size,names.length,'All trail and sprite helpers must be covered.');
}
vm.runInThisContext(fs.readFileSync('modular/js/60-engine.js','utf8'));
const viewOnly=new Set(['pathCount','visualKey']);const round={kind:'shell',damage:10,vx:1};for(const key of keys)if(!viewOnly.has(key)&&!(key in round))round[key]=1;
const encoder=VFEngine.FramePacket.encoder(),decoder=VFEngine.FramePacket.decoder(),frame=encoder.encode({rounds:[round]}),published=decoder.apply(structuredClone(frame.packet,{transfer:frame.transfer})).rounds[0];
for(const key of keys)if(!viewOnly.has(key))assert.equal(published[key],round[key],'Missing rendered projectile field: '+key);
const {buildSync}=require('esbuild'),moduleAt=file=>{const target={exports:{}};new Function('module','exports',buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node',target:'es2022'}).outputFiles[0].text)(target,target.exports);return target.exports;};
const {ProjectileVisualProducer}=moduleAt('engine/presentation/projectile-visual-producer.ts'),{ProjectileVisualStore}=moduleAt('engine/presentation/projectile-visual-store.ts');
const producer=new ProjectileVisualProducer(),store=new ProjectileVisualStore(),visualRound={kind:'shell',damage:10,x:0,y:0,vx:1,vy:0,path:[{x:0,y:0},{x:1,y:1}]};producer.begin([visualRound],{time:0,rows:[],terminal:[]});store.begin(producer.finish(new Map()).packet);store.finish();const visual=store.live()[0];assert(Number.isSafeInteger(visual.visualKey)&&visual.visualKey>0);assert.equal(visual.pathCount,2);for(const key of viewOnly)assert(!Object.hasOwn(visualRound,key),'Visual metadata must not be installed on authority.');producer.reset();store.reset();
assert.equal(round.vx,1,'Projection cannot detach or mutate authoritative storage.');
console.log('PASS '+found.size+' production projectile consumers and '+keys.size+' visible fields survive packet projection.');
