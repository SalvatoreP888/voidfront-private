const assert=require('node:assert/strict'),c=require('../modular/js/10-component-core.js'),assets=require('../modular/js/07-v2-assets.js');
let checks=0;const check=(name,fn)=>{fn();checks++;};
for(const [f,design]of Object.entries(assets.designs))for(const type of design.allowed){
 const bp=c.preset(f,type,assets),report=c.analyze(bp),model=c.compile(bp),out=c.outputs(bp),health=c.health(model);
 check(f+'/'+type+' connected and deployable',()=>assert.ok(report.valid&&report.components===1&&out.thrust>0&&out.bridge>0&&out.core>0&&out.warp>0));
 check(f+'/'+type+' real parts cover exactly all physical voxels',()=>assert.equal(model.count,report.occupied*model.nz));
 check(f+'/'+type+' reactor and weapons have their own physical supports',()=>{assert.ok(model.roles[5]>0&&model.roles[7]>0&&model.roles[1]>0&&model.guns.some(g=>g.n>0));assert.ok(health.every(h=>h===1));});
 check(f+'/'+type+' real component mass is distributed across physical blocks',()=>{assert.ok(Math.abs(model.componentDensity.reduce((a,b)=>a+b,0)-report.mass)<1e-8);assert.ok(model.componentDensity.every((density,i)=>model.mat[i]?density>0:density===0));});
 check(f+'/'+type+' blueprint round trip is exact',()=>assert.deepEqual(c.normalize(JSON.parse(JSON.stringify(bp))),bp));
 const vox={...model,mat:model.mat.slice(),hp:model.hp.slice()};const reactor=bp.parts.findIndex(p=>p.kind==='reactor');for(let p=0;p<model.plane;p++)if(model.partAt[p]===reactor)for(let z=0;z<model.nz;z++)vox.mat[p+z*model.plane]=vox.hp[p+z*model.plane]=0;
 check(f+'/'+type+' a destroyed reactor loses power, not other parts',()=>{const next=c.health(model,vox);assert.equal(next[reactor],0);assert.ok(next.some(h=>h===1));assert.equal(c.outputs(bp,next).power,0);});
}
const base=c.preset('aegis','fighter',assets);
check('All required component groups and weapon families are available',()=>{assert.equal(c.groups.length,5);assert.ok(Object.keys(c.catalog).length>=20);for(const key of ['cannon','laser','railgun','missile','flak'])assert.ok(c.weapons[key]);});
check('Part rotation changes occupied footprint',()=>{assert.deepEqual(c.size({kind:'cannon',rotation:0}),{w:2,h:1});assert.deepEqual(c.size({kind:'cannon',rotation:1}),{w:1,h:2});});
check('Overlapping parts fail instead of silently replacing modules',()=>assert.throws(()=>c.analyze({...base,parts:base.parts.concat(base.parts[0])}),/overlap/));
check('Out-of-bounds and malformed parts fail before compile',()=>{assert.throws(()=>c.normalize({...base,parts:[{kind:'armor',x:64,y:0,rotation:0}]}),/outside/);assert.throws(()=>c.normalize({...base,parts:[{kind:'unknown',x:0,y:0,rotation:0}]}),/invalid/);});
check('Detached islands are reported as a design error',()=>{const draft=c.blank();draft.parts=[{kind:'armor',x:0,y:0,rotation:0},{kind:'armor',x:20,y:16,rotation:0}];assert.ok(!c.analyze(draft).connected);assert.throws(()=>c.compile(draft),/Join/);});
check('Faction class restrictions remain intact',()=>{assert.throws(()=>c.preset('militia','flagship',assets));assert.throws(()=>c.preset('ancients','fighter',assets));assert.throws(()=>c.preset('federation','fighter',assets));});
check('Machine presets use physical armor in place of nonexistent native shields',()=>{for(const type of assets.designs.machine.allowed){const bp=c.preset('machine',type,assets);assert.ok(!bp.parts.some(p=>p.kind==='shield'));if(!['fighter','bomber'].includes(type))assert.ok(bp.parts.some(p=>p.kind==='heavyArmor'));}});
check('Offline parts stop output before the entire ship disappears',()=>{const h=base.parts.map(()=>1),i=base.parts.findIndex(p=>p.kind==='thruster');h[i]=.1;assert.equal(c.outputs(base,h).thrust,1);});
console.log('Component assemblies:',checks,'passed, 0 failed; 138 faction/class presets.');
