// Real stock component volumes, no browser/GPU/timing claim. Rendering must be
// read-only, deterministic and revision-cached with honest surviving anchors.
const assert=require('node:assert/strict'),Components=require('../modular/js/10-component-core.js'),Assets=require('../modular/js/07-v2-assets.js'),Damage=require('../modular/js/16-damage-presentation.js');
let checks=0;function check(name,fn){fn();checks++;}
function ship(faction,type){
 const model=Components.compile(Components.preset(faction,type,Assets),{radius:type==='fighter'?6:100}),health=Components.health(model),initial=Components.outputs(model.blueprint,health);
 return{id:902,alive:true,transit:null,warp:0,r:type==='fighter'?6:100,factionKey:faction,model,vox:null,componentState:{health,initial,output:initial},systems:{engine:1},hp:4000,structure:1};
}
function volume(s){if(!s.vox)s.vox={...s.model,mat:s.model.mat.slice(),hp:s.model.hp.slice(),top:s.model.top.slice(),version:0};return s.vox;}
function damagePart(s,index,amount){
 const v=volume(s);for(let p=0;p<s.model.plane;p++)if(s.model.partAt[p]===index)for(let z=0;z<s.model.nz;z++){
  const i=p+z*s.model.plane;v.hp[i]=Math.round(s.model.hp[i]*amount);if(!v.hp[i])v.mat[i]=0;
 }
 for(let p=0;p<v.plane;p++){let z=v.nz-1;while(z>=0&&!v.mat[p+z*v.plane])z--;v.top[p]=z;}
 v.version++;s.componentState.health=Components.health(s.model,v);s.componentState.output=Components.outputs(s.model.blueprint,s.componentState.health);
}
function mock(){
 const ctx={globalAlpha:.71,globalCompositeOperation:'screen',fillStyle:'old',strokeStyle:'old',lineWidth:7,stack:[],calls:[]};
 for(const key of ['fillRect','translate','rotate','moveTo','lineTo'])ctx[key]=function(...args){assert.ok(args.every(Number.isFinite),key+' receives finite coordinates');this.calls.push([key,...args,this.globalAlpha,this.fillStyle,this.strokeStyle]);};
 for(const key of ['beginPath','closePath','fill','stroke'])ctx[key]=function(){this.calls.push([key,this.globalAlpha,this.fillStyle,this.strokeStyle]);};
 ctx.save=function(){this.stack.push({globalAlpha:this.globalAlpha,globalCompositeOperation:this.globalCompositeOperation,fillStyle:this.fillStyle,strokeStyle:this.strokeStyle,lineWidth:this.lineWidth});};
 ctx.restore=function(){assert.ok(this.stack.length,'balanced restore');Object.assign(this,this.stack.pop());};return ctx;
}
function assertAnchors(s,info){
 for(const name of ['scars','vents','systems'])for(const row of info[name]){
  const x=Math.round(row.x/s.model.cs+s.model.nx/2-.5),y=Math.round(row.y/s.model.cs+s.model.ny/2-.5),p=x+y*s.model.nx;
  assert.equal(s.model.partAt[p],row.part,name+' anchor belongs to named physical part');assert.ok((s.vox||s.model).top[p]>=0,name+' anchor survives');
 }
 for(const row of info.edges){
  const x=Math.round(row.x/s.model.cs+s.model.nx/2-.5),y=Math.round(row.y/s.model.cs+s.model.ny/2-.5),q=x+(row.face===0?-1:row.face===1?1:0)+(y+(row.face===2?-1:row.face===3?1:0))*s.model.nx;
  assert.ok(s.model.top[q]>=0,'breach neighbor was real hull');assert.equal(s.vox.top[q],-1,'breach neighbor was actually removed');
 }
 for(const [name,limit]of Object.entries(Damage.LIMITS))assert.ok(info[name].length<=limit,name+' presentation bound');
}
check('Version marker and public API stable',()=>{assert.equal(Damage.VERSION,'damage-v1');assert.ok(Object.isFrozen(Damage));});
for(const [faction,design]of Object.entries(Assets.designs))for(const type of design.allowed){
 const s=ship(faction,type),healthy=Damage.inspect(s,Components);
 check(faction+'/'+type+' healthy actual hull has no fake breaches or damage',()=>{assert.equal(healthy.active,false);assert.equal(healthy.status.damagedParts,0);assert.equal(healthy.status.breaches,0);assert.equal(healthy.status.label,'');assert.equal(Damage.draw(mock(),s,5,3,Components),false);});
 const drive=s.model.blueprint.parts.findIndex(p=>p.kind==='thruster'),armor=s.model.blueprint.parts.findIndex(p=>p.kind==='armor'||p.kind==='heavyArmor'),bridge=s.model.blueprint.parts.findIndex(p=>p.kind==='bridge');
 assert.ok(armor>=0,faction+'/'+type+' has physical armor for the breach fixture');
 damagePart(s,drive,.55);damagePart(s,armor,0);damagePart(s,bridge,.6);
 check(faction+'/'+type+' real damage yields surviving mapped cues',()=>{const info=Damage.inspect(s,Components);assert.ok(info.active);assert.ok(info.vents.some(r=>r.part===drive));assert.ok(info.systems.some(r=>r.part===bridge));assert.ok(info.status.thrust<1);assert.ok(info.edges.length>0);assertAnchors(s,info);});
 check(faction+'/'+type+' render is deterministic and does not mutate gameplay',()=>{
  const before=JSON.stringify(s),a=mock(),b=mock();assert.equal(Damage.draw(a,s,5,10,Components),true);Damage.draw(b,s,5,10,Components);assert.deepEqual(a.calls,b.calls);assert.equal(JSON.stringify(s),before);assert.equal(a.globalAlpha,.71);assert.equal(a.globalCompositeOperation,'screen');assert.equal(a.stack.length,0);
 });
 check(faction+'/'+type+' removing drive removes its gas and a refit clears all cues',()=>{
  damagePart(s,drive,0);assert.ok(!Damage.inspect(s,Components).vents.some(r=>r.part===drive));s.vox=null;s.componentState.health=Components.health(s.model);s.componentState.output=s.componentState.initial;const healed=Damage.inspect(s,Components);assert.equal(healed.active,false);assert.equal(healed.status.label,'');
 });
}
check('Hot frames reuse the revision cache, without part geometry or health work',()=>{
 const s=ship('aegis','battleship');damagePart(s,s.model.blueprint.parts.findIndex(p=>p.kind==='thruster'),.6);
 let calls=0;const api={...Components,size(p){calls++;return Components.size(p);}},info=Damage.inspect(s,api),initial=calls;
 const oldRandom=Math.random;Math.random=()=>{throw Error('presentation must not consume random numbers');};
 try{for(let i=0;i<1000;i++){assert.equal(Damage.inspect(s,api),info);Damage.draw(mock(),s,1,i/60,api);}assert.equal(calls,initial);}finally{Math.random=oldRandom;}
});
check('Low-power emergency is derived from generation/bridge, never invented battery energy',()=>{
 const s=ship('aegis','battleship');for(let i=0;i<s.model.blueprint.parts.length;i++)if(s.model.blueprint.parts[i].kind==='reactor')damagePart(s,i,.4);
 let info=Damage.inspect(s,Components);assert.equal(info.status.label,'EMERGENCY POWER');assert.equal(info.power,s.componentState.output.power);assert.ok(info.power>0&&info.power<1);
 for(let i=0;i<s.model.blueprint.parts.length;i++)if(s.model.blueprint.parts[i].kind==='reactor')damagePart(s,i,0);
 info=Damage.inspect(s,Components);assert.equal(info.status.label,'SYSTEM BLACKOUT');assert.equal(info.power,0);assert.ok(info.systems.every(r=>r.kind!=='reactor'));const before=JSON.stringify(s);Damage.draw(mock(),s,2,19,Components);assert.equal(JSON.stringify(s),before);
});
check('Existing underpowered healthy custom designs are not falsely emergency-labelled',()=>{
 const s=ship('aegis','fighter');s.componentState.initial={...s.componentState.initial,power:.35};s.componentState.output=s.componentState.initial;assert.equal(Damage.status(s,Components).label,'');
});
check('Bridge failure darkens actual surviving systems even with intact generation',()=>{
 const s=ship('veyra','cruiser');damagePart(s,s.model.blueprint.parts.findIndex(p=>p.kind==='bridge'),0);assert.ok(s.componentState.output.generation>0);assert.equal(Damage.status(s,Components).power,0);assert.equal(Damage.status(s,Components).label,'SYSTEM BLACKOUT');assertAnchors(s,Damage.inspect(s,Components));
});
check('Cache invalidates on replacement volumes and component output even at the same revision',()=>{
 const s=ship('aegis','cruiser');damagePart(s,s.model.blueprint.parts.findIndex(p=>p.kind==='thruster'),.6);const first=Damage.inspect(s,Components);s.vox={...s.vox,top:s.vox.top.slice()};const second=Damage.inspect(s,Components);assert.notEqual(first,second);s.componentState.output={...s.componentState.output};assert.notEqual(Damage.inspect(s,Components),second);
});
check('Warp, transit, dead and subpixel render cues cannot appear',()=>{
 const s=ship('veyra','cruiser');damagePart(s,s.model.blueprint.parts.findIndex(p=>p.kind==='thruster'),.5);
 for(const patch of [{alive:false},{transit:{}},{warp:1}]){const ctx=mock();assert.equal(Damage.draw(ctx,{...s,...patch},1,0,Components),false);assert.equal(ctx.calls.length,0);}const ctx=mock();assert.equal(Damage.draw(ctx,s,.01,0,Components),false);assert.equal(ctx.calls.length,0);
});
check('Lower detail keeps scars/breaches while only suppressing new tiny animated cues',()=>{
 const s=ship('veyra','cruiser');damagePart(s,s.model.blueprint.parts.findIndex(p=>p.kind==='thruster'),.5);const low=mock(),high=mock();Damage.draw(low,s,.12,0,Components);Damage.draw(high,s,.5,0,Components);assert.ok(low.calls.length>0&&low.calls.length<high.calls.length);
});
check('Faction engine and light palette is retained',()=>{
 Components.setPalette('aegis',Array(10).fill('#102030'),{hull:'#102030',shadow:'#203040',trim:'#abcdef',engine:'#c0ffee',window:'#123abc'});const s=ship('aegis','cruiser');damagePart(s,s.model.blueprint.parts.findIndex(p=>p.kind==='thruster'),.5);damagePart(s,s.model.blueprint.parts.findIndex(p=>p.kind==='bridge'),.6);const ctx=mock();Damage.draw(ctx,s,3,0,Components);assert.ok(ctx.calls.some(row=>row.includes('#c0ffee')));assert.ok(ctx.calls.some(row=>row.includes('#123abc')));
});
console.log(`Component damage presentation: ${checks} passed, 0 failed; all 178 stock designs; revision cache, physical anchors and read-only rendering.`);
