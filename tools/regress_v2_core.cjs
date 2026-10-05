// DOM-free V2 kernel/asset tests against the shipped reference implementation.
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const core=require('../modular/js/06-v2-core.js'),assets=require('../modular/js/07-v2-assets.js');
const source=fs.readFileSync(require.resolve('../modular/js/03-main.js'),'utf8');
const start=source.indexOf('function gridComponents('),end=source.indexOf('function legacyModelTemplate(',start);
const reference=Function('simulation','v2Engine','V2Core',source.slice(start,end)+';return gridComponents;')({topology:new WeakMap()},{topology:false},core);
let randomSeed=49174;const random=()=>((randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0)/4294967296);
let tests=0;function test(name,run){run();tests++;console.log('PASS '+name);}
test('Six-neighbor components preserve complete ordered reference output',()=>{
 for(let sample=0;sample<600;sample++){
  const nx=1+Math.floor(random()*15),ny=1+Math.floor(random()*12),nz=1+Math.floor(random()*8),mat=Uint8Array.from({length:nx*ny*nz},()=>random()<.55?1:0);
  assert.deepEqual(core.components(mat,nx,ny,nz),reference(mat,nx,ny,nz));
 }
 const mat=Uint8Array.of(1,0,0,1);assert.deepEqual(core.components(mat,2,2,1),[[0],[3]]);assert.throws(()=>core.components(mat,3,2,1));
});
test('Spatial cache preserves traversal, boundaries, insertion and rebuilds',()=>{
 const grid={cell:64,cells:new Map(),builds:1,inserts:0,totalCandidates:0,lastCandidates:0};
 const add=(x,y,id)=>{const key=Math.floor(y/64)*16384+Math.floor(x/64);let bucket=grid.cells.get(key);if(!bucket)grid.cells.set(key,bucket=[]);bucket.push({x,y,id});grid.inserts++;};
 const brute=(x,y,r)=>{const out=[];for(let iy=Math.floor((y-r)/64);iy<=Math.floor((y+r)/64);iy++)for(let ix=Math.floor((x-r)/64);ix<=Math.floor((x+r)/64);ix++)for(const q of grid.cells.get(iy*16384+ix)||[])out.push(q);return out;};
 for(let i=0;i<500;i++)add(random()*3000-1500,random()*3000-1500,i);
 const out=[];for(let i=0;i<1000;i++){const x=Math.floor(random()*64)*64-1600,y=Math.floor(random()*64)*64-1600,r=i%3===0?0:random()*250;const expected=brute(x,y,r);assert.deepEqual(core.gridNear(grid,x,y,r,out),expected);assert.deepEqual(core.gridNear(grid,x,y,r,out),expected);}
 add(0,0,500);assert.deepEqual(core.gridNear(grid,0,0,1,out),brute(0,0,1));
 grid.cells.clear();grid.builds++;add(0,0,501);assert.deepEqual(core.gridNear(grid,0,0,1,out),brute(0,0,1));
 grid.cells=new Map();grid.builds++;add(-64,-64,502);assert.deepEqual(core.gridNear(grid,-64,-64,0,out),brute(-64,-64,0));
 for(let i=0;i<5100;i++)core.gridNear(grid,i*64,0,0,out);assert.ok(grid.v2Cache.records.size<=4096);assert.deepEqual(core.gridNear(grid,-64,-64,0,out),brute(-64,-64,0));
 assert.ok(core.metrics.queryHits>1000);
});
test('Lazy material ownership cannot damage a sibling or shared template',()=>{
 const model={mat:Uint8Array.of(1,2,3),hp:Uint8Array.of(100,90,80),top:Int8Array.of(0,0,0),role:Uint8Array.of(1,2,5)};
 const a=core.forkHull(model),b=core.forkHull(model);assert.equal(a.mat,model.mat);assert.notEqual(a.hp,model.hp);assert.notEqual(a.top,model.top);a.hp[0]=0;
 const owned=core.writableMaterial(a);owned[0]=0;assert.equal(model.mat[0],1);assert.equal(b.mat[0],1);assert.equal(b.hp[0],100);assert.equal(core.writableMaterial(a),owned);
 assert.ok(!Object.keys(a).includes('materialShared'));
});
test('Compact little-endian bytes retain all supported widths and precision',()=>{
 const values={u8:Uint8Array.of(0,255,1),i8:Int8Array.of(-128,127,-1),u16:Uint16Array.of(0,65535,256),i16:Int16Array.of(-32768,32767,-1),u32:Uint32Array.of(0,4294967295,16384),i32:Int32Array.of(-2147483648,2147483647,-1),f32:Float32Array.of(-0,Math.PI,1e-8),f64:Float64Array.of(-0,Math.PI,1e-300,Number.MAX_VALUE)};
 for(const [name,array]of Object.entries(values)){const encoded=core.encodeTyped(array,name),decoded=core.decodeTyped(JSON.parse(JSON.stringify(encoded)));assert.equal(decoded.constructor,array.constructor);assert.equal(decoded.length,array.length);for(let i=0;i<array.length;i++)assert.ok(Object.is(array[i],decoded[i]));}
 const large=Uint8Array.from({length:100003},(_,i)=>i%256);assert.deepEqual(core.decodeTyped(core.encodeTyped(large,'u8')),large);
 for(const bad of [{__typed:'bad',base64:'',length:0},{__typed:'u8',base64:'???=',length:2},{__typed:'u8',base64:'AA==',length:2}])assert.throws(()=>core.decodeTyped(bad));
});
test('Intercept solutions and fighter curvature remain finite and bounded',()=>{
 assert.equal(core.interceptTime(100,0,0,0,200),.5);assert.ok(Math.abs(core.interceptTime(100,0,50,0,200)-2/3)<1e-12);
 const pilot={flightBearing:0,turnSign:1,turnUntil:2},ship={};let previous=0;
 for(let i=0;i<120;i++){const velocity=core.fighterVelocity(ship,pilot,-100,100,i/60,.05,5,false),bearing=pilot.flightBearing;assert.ok(Number.isFinite(velocity.vx)&&Number.isFinite(velocity.vy));assert.ok(Math.abs(bearing-previous)<=.2500000001);previous=bearing;}
 pilot.flightBearing=0;pilot.turnSign=1;pilot.turnUntil=2;core.fighterVelocity(ship,pilot,100,-1,1,.05,5,false);assert.equal(pilot.flightBearing,0);
 assert.deepEqual(core.fighterVelocity(ship,pilot,5,7,1,.05,5,true),{vx:5,vy:7});
});
test('All faction asset manifests are legal, deterministic and physical',()=>{
 let hulls=0;const signatures=new Set(),contours=[];
 for(const [key,design]of Object.entries(assets.designs))for(const type of design.allowed){
  const a=assets.describe(key,type);assert.deepEqual(a,assets.describe(key,type));assert.equal(a.id,assets.assetId(key,type));assert.ok(a.nx>0&&a.ny>0&&a.nz>0);
  const mat=new Uint8Array(a.nx*a.ny*a.nz),plane=a.nx*a.ny;
  for(let y=0;y<a.ny;y++)for(let x=0;x<a.nx;x++){const p=assets.cell(type,key,(x+.5-a.nx/2)*2/a.nx,(y+.5-a.ny/2)*2/a.nx);if(!p.body)continue;assert.ok(p.z>=1&&p.z<=a.nz);for(let z=0;z<p.z;z++)mat[x+y*a.nx+z*plane]=p.surface;}
  const components=core.components(mat,a.nx,a.ny,a.nz).sort((a,b)=>b.length-a.length),count=components.reduce((n,c)=>n+c.length,0);assert.ok(count>50,a.id);assert.ok(components[0].length/count>.97,a.id+' disconnected major modules');
  if(components.length>1)contours.push({id:a.id,mainRatio:components[0].length/count,parts:components.length});
  const fingerprint=crypto.createHash('sha256').update(mat).digest('hex');assert.ok(!signatures.has(fingerprint),a.id+' duplicate hull');signatures.add(fingerprint);hulls++;
 }
 assert.equal(Object.keys(assets.designs).length,15);assert.deepEqual(assets.designs.militia.allowed,['fighter','bomber','frigate','destroyer','cruiser']);assert.equal(assets.describe('militia','carrier'),null);assert.equal(assets.describe('ancients','fighter'),null);assert.equal(assets.describe('federation','fighter'),null);
 console.log(JSON.stringify({assets:hulls,minorContours:contours}));
});
console.log('V2 core: '+tests+' tests passed');
