'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process'),{performance}=require('node:perf_hooks'),acorn=require('acorn');
if(!global.gc){process.stdout.write(execFileSync(process.execPath,['--expose-gc',__filename],{env:process.env,maxBuffer:4*1024*1024}));process.exit(0);}
vm.runInThisContext(require('esbuild').buildSync({entryPoints:[require.resolve('./experiments/grid-storage.ts')],bundle:true,write:false,format:'iife',globalName:'VFGridExperiment',target:'es2022'}).outputFiles[0].text);
const oracle='aeb706cfe7e7d76f2c8e523bd017262df9c926ba',source=execFileSync('git',['show',oracle+':modular/js/03-main.js'],{encoding:'utf8',maxBuffer:8*1024*1024});
let node;function visit(n){if(!n||typeof n!=='object')return;if(n.type==='ClassDeclaration'&&n.id?.name==='Grid')node=n;for(const v of Object.values(n))if(Array.isArray(v))v.forEach(visit);else if(v&&typeof v.type==='string')visit(v);}visit(acorn.parse(source,{ecmaVersion:'latest'}));
const Grid=new Function('v2Engine','V2Core',source.slice(node.start,node.end)+';return Grid;')({queryCache:false},{}),hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const report={label:'Six alternating isolated ordered-grid storage comparisons; no full-game or hardware qualification',oracle,commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirtyWorktree:!!execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),node:process.version,sourceSHA256:hash(fs.readFileSync('tools/experiments/grid-storage.ts')),iterations:2500,rows:[],complete:false};
function trial(size,name){
 const items=Array.from({length:size},(_,id)=>({id,x:65000+(id%48)*270,y:37500+Math.floor(id/48)*270,r:12+(id%9)*3,alive:true})),grid=new Grid(220);
 if(name==='retained')grid.build=items=>VFGridExperiment.rebuildGrid(grid,items);
 const build=iteration=>{for(let i=0;i<items.length;i++){const b=items[i];b.x=65000+(i%48)*270+(iteration%8)*2;b.y=37500+Math.floor(i/48)*270+(iteration%5);}grid.build(items);};
 for(let i=0;i<1000;i++)build(i);global.gc();const before=process.memoryUsage(),at=performance.now();for(let i=0;i<report.iterations;i++)build(i);const elapsedMs=performance.now()-at;global.gc();const after=process.memoryUsage();
 const digest=hash(JSON.stringify({cells:[...grid.cells].map(([key,b])=>[key,b.map(x=>x.id),b.maxHull]),active:grid.active.map(b=>b.map(x=>x.id)),builds:grid.builds,maxOccupancy:grid.maxOccupancy}));
 return{name,size,elapsedMs,msPerBuild:elapsedMs/report.iterations,retainedHeapBytes:after.heapUsed-before.heapUsed,digest};
}
for(const size of [64,1024,2048])for(let pair=0;pair<6;pair++){
 let expected;for(const name of pair%2?['retained','baseline']:['baseline','retained']){const result=trial(size,name);if(expected&&expected!==result.digest)throw Error('Ordered grid result differs');expected=result.digest;report.rows.push({pair,...result});console.log(JSON.stringify({pair,size,name,msPerBuild:result.msPerBuild}));}
}
report.complete=true;const out=process.env.VF_EVIDENCE_DIR||'_scratch/vf075/grid-benchmark';fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'grid.json'),JSON.stringify(report,null,2)+'\n');
