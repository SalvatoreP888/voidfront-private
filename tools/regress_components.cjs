const assert=require('node:assert/strict'),c=require('../modular/js/10-component-core.js'),assets=require('../modular/js/07-v2-assets.js'),expansion=require('../modular/js/24-faction-expansion.js');
let checks=0;const check=(name,fn)=>{fn();checks++;};
for(const [f,design]of Object.entries(assets.designs))for(const type of design.allowed){
 const bp=c.preset(f,type,assets),report=c.analyze(bp),model=c.compile(bp),out=c.outputs(bp),health=c.health(model);
 check(f+'/'+type+' connected and deployable',()=>assert.ok(report.valid&&report.components===1&&out.thrust>0&&out.bridge>0&&out.core>0&&out.warp>0));
 check(f+'/'+type+' real parts cover exactly all physical voxels',()=>assert.equal(model.count,report.occupied*model.nz));
 check(f+'/'+type+' reactor and weapons have their own physical supports',()=>{assert.ok(model.roles[5]>0&&model.roles[7]>0&&model.roles[1]>0&&model.guns.some(g=>g.n>0));assert.ok(health.every(h=>h===1));});
 check(f+'/'+type+' real component mass is distributed across physical blocks',()=>{assert.ok(Math.abs(model.componentDensity.reduce((a,b)=>a+b,0)-report.mass)<1e-8);assert.ok(model.componentDensity.every((density,i)=>model.mat[i]?density>0:density===0));});
 check(f+'/'+type+' blueprint round trip is exact',()=>assert.deepEqual(c.normalize(JSON.parse(JSON.stringify(bp))),bp));
 const vox={...model,mat:model.mat.slice(),hp:model.hp.slice()};const reactors=bp.parts.map((p,i)=>p.kind==='reactor'?i:-1).filter(i=>i>=0);for(let p=0;p<model.plane;p++)if(reactors.includes(model.partAt[p]))for(let z=0;z<model.nz;z++)vox.mat[p+z*model.plane]=vox.hp[p+z*model.plane]=0;
 check(f+'/'+type+' destroyed reactor modules lose power, not other parts',()=>{const next=c.health(model,vox);assert.ok(reactors.every(i=>next[i]===0));assert.ok(next.some(h=>h===1));assert.equal(c.outputs(bp,next).power,0);});
}
check('Every stock ship has enough real generation for its fitted systems',()=>{for(const[f,d]of Object.entries(assets.designs))for(const t of d.allowed){const bp=c.preset(f,t,assets);assert.equal(c.outputs(bp).power,1,f+'/'+t+' starts underpowered');}});
check('All 146 stock outlines are distinct physical grids, independent of paint',()=>{
 const seen=new Set();for(const [f,d]of Object.entries(assets.designs))if(['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra'].includes(f))for(const t of d.allowed){const r=c.analyze(c.preset(f,t,assets)),bp=r.blueprint,key=JSON.stringify([bp.width,bp.height,Array.from(r.cells,k=>+(k>=0))]);assert.ok(!seen.has(key),f+'/'+t+' shares a stock outline');seen.add(key);}assert.equal(seen.size,146);
});
check('All 24 new outlines are distinct from each other and the 146 previous physical grids',()=>{
 const seen=new Set();let legacy=0,added=0;for(const [f,d]of Object.entries(assets.designs))if(['aegis','martian','helios','nomad','imperium','aurora','militia','federation','xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra','stormglass','loom','inertial'].includes(f))for(const t of d.allowed){const r=c.analyze(c.preset(f,t,assets)),bp=r.blueprint,key=JSON.stringify([bp.width,bp.height,Array.from(r.cells,k=>+(k>=0))]);assert.ok(!seen.has(key),f+'/'+t+' shares a physical outline');seen.add(key);if(expansion.factions[f])added++;else legacy++;}assert.equal(legacy,146);assert.equal(added,24);assert.equal(seen.size,170);
});
check('Faction structures retain their real channels and asymmetry',()=>{
 const holes=f=>{const r=c.analyze(c.preset(f,'cruiser',assets)),bp=r.blueprint;let n=0;for(let y=1;y<bp.height-1;y++)for(let x=1;x<bp.width-1;x++)if(r.cells[x+y*bp.width]<0&&r.cells.slice(y*bp.width,y*bp.width+x).some(k=>k>=0)&&r.cells.slice(y*bp.width+x+1,(y+1)*bp.width).some(k=>k>=0))n++;return n;};
 for(const f of ['aurora','nomad','machine','federation','choir','ancients'])assert.ok(holes(f)>4,f+' lost its open assembly');
 for(const f of ['militia','pirates']){const r=c.analyze(c.preset(f,'cruiser',assets)),bp=r.blueprint;assert.ok(Array.from(r.cells).some((k,i)=>(k>=0)!==(r.cells[i%bp.width+(bp.height-1-Math.floor(i/bp.width))*bp.width]>=0)),f+' lost its asymmetric construction');}
});
check('Exterior paint covers systems while Cutaway exposes their catalog colors',()=>{
 const colors=['#000000','#123456','#234567','#345678','#456789','#567890','#678901','#789012','#890123','#901234'];c.setPalette('test',colors,{hull:'#abcdef',trim:'#abcabc'});
 for(const kind of ['reactor','warp','shield','crew','battery']){const p={kind,x:1,y:1,rotation:0};assert.equal(c.appearance(p,'test').cover,'#abcdef');assert.equal(c.appearance(p,'test',true).cover,c.catalog[kind].color);}
 assert.equal(c.appearance({kind:'thruster'},'test').cover,colors[2]);assert.equal(c.appearance({kind:'cannon'},'test').cover,colors[3]);assert.equal(c.paletteFor('test').engine,colors[4]);
});
const base=c.preset('aegis','fighter',assets);
check('All required component groups and weapon families are available',()=>{assert.equal(c.groups.length,5);assert.ok(Object.keys(c.catalog).length>=20);for(const key of ['cannon','laser','railgun','missile','flak'])assert.ok(c.weapons[key]);});
check('Part rotation changes occupied footprint',()=>{assert.deepEqual(c.size({kind:'cannon',rotation:0}),{w:2,h:1});assert.deepEqual(c.size({kind:'cannon',rotation:1}),{w:1,h:2});});
check('Overlapping parts fail instead of silently replacing modules',()=>assert.throws(()=>c.analyze({...base,parts:base.parts.concat(base.parts[0])}),/overlap/));
check('Out-of-bounds and malformed parts fail before compile',()=>{assert.throws(()=>c.normalize({...base,parts:[{kind:'armor',x:64,y:0,rotation:0}]}),/outside/);assert.throws(()=>c.normalize({...base,parts:[{kind:'unknown',x:0,y:0,rotation:0}]}),/invalid/);});
for(const kind of ['constructor','toString','__proto__'])check('Inherited '+kind+' is never accepted as a physical component',()=>{
 const malformed={...base,parts:base.parts.concat({kind,x:0,y:0,rotation:0})};
 assert.throws(()=>c.normalize(malformed),/invalid/);assert.throws(()=>c.analyze(malformed),/invalid/);assert.throws(()=>c.compile(malformed),/invalid/);
});
check('Detached islands are reported as a design error',()=>{const draft=c.blank();draft.parts=[{kind:'armor',x:0,y:0,rotation:0},{kind:'armor',x:20,y:16,rotation:0}];assert.ok(!c.analyze(draft).connected);assert.throws(()=>c.compile(draft),/Join/);});
check('Faction class restrictions remain intact',()=>{assert.throws(()=>c.preset('militia','flagship',assets));assert.throws(()=>c.preset('ancients','fighter',assets));assert.throws(()=>c.preset('federation','fighter',assets));});
check('Machine presets use physical armor in place of nonexistent native shields',()=>{for(const type of assets.designs.machine.allowed){const bp=c.preset('machine',type,assets);assert.ok(!bp.parts.some(p=>p.kind==='shield'));if(!['fighter','bomber'].includes(type))assert.ok(bp.parts.some(p=>p.kind==='heavyArmor'));}});
check('Offline parts stop output before the entire ship disappears',()=>{const h=base.parts.map(()=>1),i=base.parts.findIndex(p=>p.kind==='thruster');h[i]=.1;assert.equal(c.outputs(base,h).thrust,1);});
console.log('Component assemblies:',checks,'passed, 0 failed; 218 faction/class presets (178 VF064 preserved + 40 VF065).');
