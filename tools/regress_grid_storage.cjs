'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),acorn=require('acorn'),{execFileSync}=require('node:child_process');
vm.runInThisContext(require('esbuild').buildSync({entryPoints:[require.resolve('./experiments/grid-storage.ts')],bundle:true,write:false,format:'iife',globalName:'VFGridExperiment',target:'es2022'}).outputFiles[0].text);
const source=execFileSync('git',['show','aeb706cfe7e7d76f2c8e523bd017262df9c926ba:modular/js/03-main.js'],{encoding:'utf8',maxBuffer:8*1024*1024});
let declaration;function walk(n){if(!n||typeof n!=='object')return;if(n.type==='ClassDeclaration'&&n.id?.name==='Grid')declaration=n;for(const v of Object.values(n))if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v.type==='string')walk(v);}walk(acorn.parse(source,{ecmaVersion:'latest'}));assert(declaration);
const Grid=new Function('v2Engine','V2Core',source.slice(declaration.start,declaration.end)+';return Grid;')({queryCache:false},{});
const control=new Grid(220),candidate=new Grid(220),active=candidate.active;
candidate.build=items=>VFGridExperiment.rebuildGrid(candidate,items);
let seed=75275;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),items=Array.from({length:400},(_,id)=>({id,x:(random()-.5)*24000,y:(random()-.5)*20000,r:random()*200,alive:true,transit:null}));
const ids=values=>values.map(v=>v.id),layout=g=>Array.from(g.cells,([key,b])=>[key,ids(b),b.maxHull]);let queries=0;
for(let tick=0;tick<300;tick++){
 for(const item of items){item.x+=(random()-.5)*40;item.y+=(random()-.5)*40;item.alive=random()>.03;item.transit=random()<.02?{}:null;}
 const order=tick%7===0?[...items].reverse():items;
 control.build(order);candidate.build(order);assert.equal(candidate.active,active);assert.deepEqual(layout(candidate),layout(control));
 assert.deepEqual(candidate.active.map(ids),control.active.map(ids));assert.equal(candidate.builds,control.builds);assert.equal(candidate.maxOccupancy,control.maxOccupancy);
 if(tick%11===0){const item={id:10000+tick,x:0,y:0,r:17,alive:true};control.insert(item);candidate.insert(item);}
 for(let n=0;n<8;n++){const x=(random()-.5)*24000,y=(random()-.5)*20000,r=random()*1600,reach=random()*100;assert.deepEqual(ids(candidate.near(x,y,r)),ids(control.near(x,y,r)));assert.deepEqual(ids(candidate.nearHull(x,y,r,reach)),ids(control.nearHull(x,y,r,reach)));assert.deepEqual(candidate.nearBuckets(x,y,r).map(ids),control.nearBuckets(x,y,r).map(ids));queries+=3;}
}
for(const radius of [undefined,NaN,Infinity,-1,-0,0,10]){const input=[{id:1,x:0,y:0,r:radius},{id:2,x:1,y:1,r:radius}];control.build(input);candidate.build(input);assert.deepEqual(layout(candidate),layout(control));assert.deepEqual(ids(candidate.nearHull(0,0,100,10)),ids(control.nearHull(0,0,100,10)));}
control.build([]);candidate.build([]);assert.deepEqual(layout(candidate),layout(control));assert.equal(candidate.active.length,0);assert.equal(candidate.nextActive.length,0);
console.log('PASS '+queries+' frozen ordered spatial queries, bucket reuse, insertion, pruning, empty worlds and radius edge cases');
