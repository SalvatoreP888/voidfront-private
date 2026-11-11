#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),P=require('../modular/js/26-catastrophe-presentation.js');
let checks=0;const check=(name,fn)=>{fn();checks++;process.stdout.write('PASS '+name+'\n');};
function canvas(){let depth=0;const alphas=[],calls=[];const g=new Proxy({globalCompositeOperation:'source-over',set globalAlpha(v){assert(Number.isFinite(v)&&v>=0&&v<=1);alphas.push(v);},get globalAlpha(){return alphas.at(-1)||1;},measureText(text){return{width:String(text).length*6};},save(){depth++;},restore(){assert(depth>0);depth--;}},{get(target,key){if(key in target)return target[key];return(...args)=>{for(const value of args)if(typeof value==='number')assert(Number.isFinite(value),key+' requires finite coordinates');calls.push([key,...args]);};}});return{g,alphas,calls,balanced:()=>assert.equal(depth,0)};}
check('Decoration remains finite under a burst of observed gameplay events',()=>{const p=P.create();for(let i=0;i<5000;i++)p.note({id:i,kind:'reactor-meltdown',x:i,y:0,time:0});assert.equal(p.eventCount(),P.CAPACITY);const c=canvas();p.draw(c.g,{time:.5,scale:.01});c.balanced();assert.equal(p.eventCount(),P.CAPACITY);p.draw(c.g,{time:10});assert.equal(p.eventCount(),0);});
check('Event art copies its inputs and rejects invalid positions',()=>{const p=P.create(),points=[{x:0,y:0},{x:80,y:40}];assert.equal(p.note({kind:'arcFork',x:0,y:0,time:0,points}),true);points[1].x=Infinity;assert.equal(p.note({kind:'arcFork',x:Infinity,y:0,time:0}),false);assert.equal(p.note({kind:'arcFork',x:0,y:0,time:NaN}),false);const c=canvas();assert.equal(p.draw(c.g,{time:.2,scale:1}),1);c.balanced();});
check('Rendering consumes no random state and changes no physical records',()=>{const p=P.create(),world=Object.freeze({hazards:Object.freeze([Object.freeze({x:10,y:20,radius:30})]),exotic:Object.freeze({anchors:Object.freeze([Object.freeze({id:1,kind:'stormseed',x:10,y:20})]),links:Object.freeze([Object.freeze({id:2,kind:'crossStitch',charge:.7,points:Object.freeze([Object.freeze({x:10,y:20}),Object.freeze({x:40,y:30})])})]),claims:Object.freeze([Object.freeze({id:3,x:40,y:30,ownerX:0,ownerY:0,charge:.5,radius:20,angle:0})])})});const before=JSON.stringify(world),original=Math.random;Math.random=()=>{throw Error('Decoration may not consume RNG.');};try{for(const kind of ['arcFork','coronaCage','magazine-burst','reactor-warning','section-detached','periapsis'])p.note({kind,id:kind,x:0,y:0,at:1,radius:50,points:[{x:0,y:0},{x:80,y:40}]});const c=canvas();p.draw(c.g,{world,time:1.2,scale:.5});c.balanced();assert.equal(JSON.stringify(world),before);}finally{Math.random=original;}});
check('Reduced flash preserves visible paths with lower peak alpha',()=>{const regular=P.create(),reduced=P.create({reducedFlash:true}),event={kind:'arcFork',x:0,y:0,time:0,radius:20,points:[{x:0,y:0},{x:80,y:40}]};regular.note(event);reduced.note(event);const a=canvas(),b=canvas();assert.equal(regular.draw(a.g,{time:.1}),1);assert.equal(reduced.draw(b.g,{time:.1}),1);assert(Math.max(...b.alphas)<Math.max(...a.alphas));assert(b.calls.some(row=>row[0]==='lineTo'));a.balanced();b.balanced();});
check('Camera culling and disabled effects retain gameplay independence',()=>{const p=P.create();p.note({kind:'reactor-meltdown',x:500,y:500,time:0});const c=canvas();assert.equal(p.draw(c.g,{time:.1,visible:()=>false}),0);p.configure({enabled:false});assert.equal(p.draw(c.g,{time:.1}),0);assert.equal(p.eventCount(),1);p.clear();assert.equal(p.eventCount(),0);c.balanced();});
check('Layout warnings distinguish a clear vent from blocked or inward lanes',()=>{const C=require('../modular/js/10-component-core.js'),bp=C.normalize({...C.blank('aegis','cruiser'),width:10,height:10,parts:[{kind:'ammo',x:2,y:3,rotation:0},{kind:'reactor',x:3,y:3,rotation:0},{kind:'ventPanel',x:2,y:2,rotation:3}]});let risk=P.blueprintRisks(bp,C).hazards.find(h=>h.kind==='ammo');assert.equal(risk.nearby.length,1);assert.equal(risk.openVents.length,1);const blocked=C.copy(bp);blocked.parts.push({kind:'armor',x:2,y:1,rotation:0});risk=P.blueprintRisks(blocked,C).hazards.find(h=>h.kind==='ammo');assert.equal(risk.vents.length,1);assert.equal(risk.openVents.length,0);const inward=C.copy(bp);inward.parts.find(p=>p.kind==='ventPanel').rotation=1;assert.equal(P.blueprintRisks(inward,C).hazards.find(h=>h.kind==='ammo').openVents.length,0);assert.equal(P.orientation({kind:'ventPanel',x:0,y:0,rotation:0},C).label,'Right →');});
check('A clear outside outlet cannot hide material blocking the store-to-panel path',()=>{const C=require('../modular/js/10-component-core.js'),bp=C.normalize({...C.blank('aegis','cruiser'),width:10,height:10,parts:[{kind:'ammo',x:2,y:3,rotation:0},{kind:'reactor',x:3,y:3,rotation:0},{kind:'ventPanel',x:4,y:2,rotation:3}]});const risk=P.blueprintRisks(bp,C).hazards.find(h=>h.kind==='ammo');assert.equal(risk.vents.length,1);assert.equal(risk.openVents.length,0);});
check('Compact core warnings, damage and scrams are bounded local marks rather than explosion rings',()=>{
 for(const kind of ['reactor-warning','reactor-compromised','reactor-scram']){const p=P.create(),event={kind,x:0,y:0,time:0,compact:true,radius:1.5,duration:kind==='reactor-warning'?2:.3};p.note(event);event.radius=10000;const c=canvas();assert.equal(p.draw(c.g,{time:.1,scale:1}),1);assert.ok(c.calls.some(row=>row[0]==='strokeRect'));assert.equal(c.calls.filter(row=>row[0]==='arc').length,0);for(const row of c.calls.filter(row=>['strokeRect','moveTo','lineTo'].includes(row[0])))for(const value of row.slice(1))assert.ok(Math.abs(value)<=1.5);assert.equal(p.draw(c.g,{time:.31,scale:1}),kind==='reactor-warning'?1:0);c.balanced();}
});
check('Compact reactor loss is a brief small flare and decoration stays independent of physical state and RNG',()=>{
 const p=P.create(),body=Object.freeze({x:0,y:0,hp:95,charge:0}),before=JSON.stringify(body),random=Math.random;Math.random=()=>{throw Error('No visual RNG.');};try{p.note({kind:'reactor-meltdown',x:0,y:0,time:0,compact:true,radius:3,duration:.3});const c=canvas();assert.equal(p.draw(c.g,{time:.1,scale:.5}),1);assert.equal(c.calls.filter(row=>row[0]==='lineTo').length,3);assert.ok(c.calls.filter(row=>row[0]==='arc').every(row=>row[3]<=.75));assert.equal(p.draw(c.g,{time:.31}),0);assert.equal(JSON.stringify(body),before);c.balanced();}finally{Math.random=random;}
});
check('Missing compact tags preserve capital core rings; compact tags never reclassify magazine effects',()=>{
 const record=event=>{const p=P.create();p.note(event);const c=canvas();p.draw(c.g,{time:.1});c.balanced();return c.calls;},base={kind:'reactor-meltdown',x:0,y:0,time:0,radius:60};assert.deepEqual(record(base),record({...base,compact:false}));assert.ok(record(base).some(row=>row[0]==='arc'&&row[3]>10));const magazine={...base,kind:'magazine-burst'};assert.deepEqual(record(magazine),record({...magazine,compact:true}));
});
check('Compact fighter lifecycle art stays inside its actual supplied footprint and expires within .3 seconds',()=>{
 for(const kind of ['hull-loss','section-detached','debris-impact','engine-exhausted'])for(const radius of [.5,1.2,3,32])for(const scale of [.01,1,8]){
  const p=P.create(),event=Object.freeze({kind,x:0,y:0,time:0,compact:true,radius,duration:8}),before=JSON.stringify(event);p.note(event);const c=canvas();assert.equal(p.draw(c.g,{time:.29,scale}),1);assert.equal(c.calls.filter(row=>row[0]==='arc').length,0);assert.equal(c.calls.filter(row=>row[0]==='strokeRect').length,4);
  for(const row of c.calls.filter(row=>['translate','strokeRect'].includes(row[0])))for(const value of row.slice(1))assert.ok(Math.abs(value)<=radius*.3,kind+' must remain local');
  assert.equal(p.draw(c.g,{time:.31,scale}),0);assert.equal(JSON.stringify(event),before);c.balanced();
 }
});
check('Actual host wreck guidance and detached observations shrink only marked V3 fighter decoration',()=>{
 const main=fs.readFileSync(require.resolve('../modular/js/03-main.js'),'utf8'),source=main.match(/^function expansionHazards\(\)\{.*\}$/m)?.[0],observation=main.match(/expansionEffect\((\{kind:'section-detached'.*?\})\);destruction\.detached\+\+;/)?.[1];assert.ok(source&&observation,'Exercise actual host presentation helpers');
 const previousRadius='radius:gameEdition===\'v3\'&&compactFighters&&b.type===\'fighter\'?Math.max(.5,b.r*1.25):b.r+22',reference=source.replace(previousRadius,'radius:b.r+22');assert.notEqual(reference,source);
 const wrecks=[{id:1,type:'fighter',x:1,y:2,r:.8},{id:2,type:'cruiser',x:3,y:4,r:40},{id:3,type:'bomber',x:5,y:6,r:16},{id:4,type:'fighter',x:7,y:8,r:2}],before=JSON.stringify(wrecks),calls=[];
 const cat={activeHazard:b=>{calls.push(b.id);return b.id!==4;}},run=(code,enabled,edition,compact)=>Function('catastropheEnabled','gameEdition','compactFighters','wrecks','catastrophe',code+';return expansionHazards();')(enabled,edition,compact,wrecks,cat);
 for(const edition of ['v1','v2','v3'])for(const compact of [false,true]){calls.length=0;const actual=run(source,true,edition,compact);assert.deepEqual(calls,[1,2,3,4]);if(edition==='v3'&&compact)assert.deepEqual(actual.map(h=>h.radius),[1,62,38]);else assert.deepEqual(actual,run(reference,true,edition,compact));}
 calls.length=0;assert.deepEqual(run(source,false,'v3',true),[]);assert.deepEqual(calls,[]);assert.equal(JSON.stringify(wrecks),before);
 const f={id:7,type:'fighter',x:8,y:9,r:1.2},s={id:11},note=(edition,compact,body)=>Function('gameEdition','compactFighters','f','s','sim','return '+observation)(edition,compact,body,s,10),legacy={kind:'section-detached',x:8,y:9,radius:1.2,time:10,body:'w:7',sourceId:11};
 assert.deepEqual(note('v3',false,f),legacy);assert.deepEqual(note('v2',true,f),legacy);assert.deepEqual(note('v3',true,{...f,type:'bomber'}),legacy);assert.deepEqual(note('v3',true,f),{...legacy,compact:true,radius:.96,duration:.3});
});
check('Lifecycle metadata followup preserves every capital, markerless, magazine and exotic drawing command',()=>{
 let previous=fs.readFileSync(require.resolve('../modular/js/26-catastrophe-presentation.js'),'utf8');for(const [after,before]of [
  ["compact=input.compact===true&&(family(kind)==='reactor'||['hull-loss','section-detached','debris-impact','engine-exhausted'].includes(kind))","compact=input.compact===true&&family(kind)==='reactor'"],
  ["if(compact){event.compact=true;if(event.family==='fracture')event.life=Math.min(.3,event.life);}","if(compact)event.compact=true;"],
  ["r=e.radius*(e.compact?.15+age*.35:.3+age*.4)","r=e.radius*(.3+age*.4)"]
 ]){assert.equal(previous.split(after).length,2,'Reference derives one exact current block');previous=previous.replace(after,before);}
 const box={module:{exports:{}}};vm.runInNewContext(previous,box);const record=()=>{const rows=[],g=new Proxy({},{get:(_,key)=>(...args)=>rows.push([key,...args]),set:(_,key,value)=>{rows.push([key,value]);return true;}});return{g,rows};};
 for(const kind of ['hull-loss','section-detached','debris-impact','engine-exhausted','reactor-warning','reactor-meltdown','reactor-scram','magazine-burst','vent-blocked','arcFork','crossStitch','periapsis'])for(const compact of [undefined,false,true]){
  if(compact===true&&['hull-loss','section-detached','debris-impact','engine-exhausted'].includes(kind))continue;
  const candidate=P.create(),reference=box.module.exports.create(),event={id:'event:'+kind,kind,x:4,y:5,time:0,radius:60,compact};candidate.note(event);reference.note(event);
  for(const time of [.1,.31,1.2])for(const scale of [.02,1,4]){const a=record(),b=record(),args={time,scale,hazards:[{x:3,y:4,radius:60}]};assert.equal(candidate.draw(a.g,args),reference.draw(b.g,args));assert.equal(JSON.stringify(a.rows),JSON.stringify(b.rows));}
 }
});
function shieldFixture(){return Object.freeze({id:1,alive:true,x:100,y:200,angle:Math.PI/3,shieldRx:70,shieldRy:40,shieldDelay:4,shieldRegen:20,systems:Object.freeze({core:1}),componentState:Object.freeze({output:Object.freeze({shield:1})}),shieldBanks:Object.freeze([
 Object.freeze({energy:80,cap:100,lastHit:10,pulse:10,rebootUntil:0,online:true}),
 Object.freeze({energy:0,cap:100,lastHit:8,pulse:8,rebootUntil:16,online:false}),
 Object.freeze({energy:10,cap:100,lastHit:0,pulse:-1000,rebootUntil:0,online:false}),
 Object.freeze({energy:100,cap:100,lastHit:-1000,pulse:-1000,rebootUntil:0,online:true})])});}
check('Shield sectors show real hit delay, reboot, recharge and power failure states',()=>{
 const ship=shieldFixture(),state=P.shieldStatus(ship,10.2);assert.deepEqual(state.banks.map(b=>b.phase),['hit-delay','reboot','charging','ready']);assert.deepEqual(state.banks.map(b=>b.q),[.8,0,.1,1]);assert(Math.abs(state.banks[1].reboot-5.8)<1e-9);assert.deepEqual(P.shieldStatus(ship,16.2).banks.map(b=>b.phase),['recharging','charging','charging','ready']);
 const powerless=Object.freeze({...ship,systems:Object.freeze({core:0})});assert(P.shieldStatus(powerless,16.2).banks.every(b=>b.phase==='power-lost'&&!b.charging));const destroyed=Object.freeze({...ship,componentState:Object.freeze({output:Object.freeze({shield:0})})});assert(P.shieldStatus(destroyed,16.2).banks.every(b=>b.phase==='emitter-lost'&&!b.charging));const ancient=Object.freeze({...ship,ancient:Object.freeze({emitterHealth:Object.freeze([1,1,0,1])})});assert.equal(P.shieldStatus(ancient,16.2).banks[2].phase,'emitter-lost');assert.equal(P.shieldStatus(ancient,16.2).banks[2].charging,false);assert.equal(P.shieldStatus(ancient,16.2).banks[0].phase,'recharging');
});
check('Contact ripples read frozen banks across three frames without gameplay or RNG mutation',()=>{
 const p=P.create(),ship=shieldFixture(),before=JSON.stringify(ship),rng=Math.random;Math.random=()=>{throw Error('Shield art may not consume RNG.');};try{const x=ship.x+Math.cos(ship.angle)*ship.shieldRx,y=ship.y+Math.sin(ship.angle)*ship.shieldRx;assert(p.noteShieldImpact(ship,0,x,y,10));assert.equal(p.noteShieldImpact(ship,4,x,y,10),false);assert.equal(p.noteShieldImpact(ship,0,Infinity,y,10),false);
  for(const time of [10.2,10.5,16.2]){const c=canvas();assert(p.drawShield(c.g,ship,{enabled:true,time,scale:2,selected:true}));c.balanced();assert(c.calls.some(row=>row[0]==='ellipse'));assert(c.calls.some(row=>row[0]==='fillText'&&row[1].includes('FWD 80%')));assert(c.calls.some(row=>row[0]==='fillText'&&row[1].includes(time<16?'REBOOT':'CHARGING')));assert.equal(JSON.stringify(ship),before);}
 }finally{Math.random=rng;}
});
check('Shield enhancement is opt-in and reduced flashes retain physical bank visibility',()=>{
 const ship=shieldFixture(),normal=P.create(),reduced=P.create({reducedFlash:true}),legacy=canvas();assert.equal(normal.drawShield(legacy.g,ship,{time:10.01}),false);assert.equal(legacy.calls.length,0);const a=canvas(),b=canvas();normal.drawShield(a.g,ship,{enabled:true,time:10.01,scale:2});reduced.drawShield(b.g,ship,{enabled:true,time:10.01,scale:2});assert(Math.max(...b.alphas)<Math.max(...a.alphas));assert(b.calls.filter(row=>row[0]==='ellipse').length>=4);normal.configure({enabled:false});assert.equal(normal.drawShield(legacy.g,ship,{enabled:true,time:10.01}),false);a.balanced();b.balanced();legacy.balanced();
});
// Run the real GPUCanvas2D methods without a GPU device. Only native font
// metrics and atlas texture I/O are mocked; transforms, glyph placement,
// geometry emission and the selected shield helper are production code.
function gpuCanvas(){
 const measurements=[],glyphs=[],document={createElement(){const image={width:0,height:0};const g={font:'10px sans-serif',textAlign:'start',textBaseline:'alphabetic',measureText(text){const width=String(text).length*6,ascent=this.textBaseline==='middle'?3:8,metric={width,actualBoundingBoxLeft:0,actualBoundingBoxRight:width,actualBoundingBoxAscent:ascent,actualBoundingBoxDescent:10-ascent,fontBoundingBoxAscent:ascent+2,fontBoundingBoxDescent:12-ascent};measurements.push({text:String(text),font:this.font,align:this.textAlign,baseline:this.textBaseline,metric});return metric;},fillText(text,x,y){glyphs.push({text:String(text),x,y,baseline:this.textBaseline,font:this.font});}};image.getContext=()=>g;return image;}};
 const box={window:{},document};vm.runInNewContext(fs.readFileSync(require.resolve('../modular/js/02-renderer.js'),'utf8'),box);
 const g=new box.window.VoidfrontGPU.GPUCanvas2D({}, {limits:{maxTextureDimension2D:4096}},'rgba8unorm',{}),page={pinned:false};g.width=g.height=1024;g.currentPage=page;g.texture=()=>({page,u0:0,v0:0,u1:1,v1:1});return{g,measurements,glyphs};
}
check('GPU Canvas exposes native font metrics without scaling the measured layout',()=>{
 const {g,measurements}=gpuCanvas();g.font='10px ui-monospace';g.textAlign='center';g.textBaseline='middle';const first=g.measureText('FWD');assert.equal(first.width,18);assert.equal(first.actualBoundingBoxAscent,3);assert.equal(first.actualBoundingBoxDescent,7);assert.equal(first.fontBoundingBoxAscent,5);g.scale(2,3);assert.equal(g.measureText('FWD').width,18);assert(measurements.every(row=>row.font==='10px ui-monospace'&&row.align==='center'&&row.baseline==='middle'));assert.equal(g.used,0);assert.equal(g.batches.length,0);
});
check('GPU glyph placement and saved state preserve the requested middle baseline',()=>{
 const {g,glyphs}=gpuCanvas();g.font='10px ui-monospace';g.textAlign='center';g.fillText('BOW',100,100);const alphabeticY=g.vertices[1];g.textBaseline='middle';g.fillText('BOW',100,100);const middleY=g.vertices[55];assert.equal(middleY-alphabeticY,5);assert.equal(g.textCache.size,2);assert.deepEqual(glyphs.map(row=>row.baseline),['alphabetic','middle']);g.save();g.textBaseline='bottom';g.restore();assert.equal(g.textBaseline,'middle');g.fillText('BOW',100,100);assert.equal(glyphs.length,2);assert.equal(g.stack.length,0);
});
check('Selected directional shield labels emit finite GPU geometry without fallback or physical mutation',()=>{
 const {g,glyphs}=gpuCanvas(),ship=shieldFixture(),before=JSON.stringify(ship);assert(P.create().drawShield(g,ship,{enabled:true,time:10.2,scale:2,selected:true}));assert.equal(glyphs.length,4);assert(glyphs.every(row=>row.baseline==='middle'));assert(glyphs.some(row=>row.text.includes('FWD 80%')));assert(glyphs.some(row=>row.text.includes('REBOOT')));assert(g.used>0);assert([...g.vertices.subarray(0,g.used)].every(Number.isFinite));assert.equal(g.stack.length,0);assert.equal(g.textBaseline,'alphabetic');assert.equal(JSON.stringify(ship),before);
});
check('Capital hull-loss stages secondaries then breakup',()=>{
 const main=fs.readFileSync(require.resolve('../modular/js/03-main.js'),'utf8'),source=main.match(/^function stageCapitalDeath\(s\)\{[\s\S]*?\n\}/m)?.[0];assert.ok(source,'stageCapitalDeath helper present in 03-main.js');
 const notes=[],cat={status:()=>({active:[{part:3,uid:'s:9:3',kind:'reactor',status:'failing',x:120,y:80,fuse:.2},{part:7,uid:'s:9:7',kind:'ammo',status:'failing',x:60,y:140,fuse:.5}]})};
 const run=Function('catastropheEnabled','catastrophe','expansionEffect','catastropheArt','sim','s','const fleetWarfareEnabled=false;\n'+source+'\nreturn stageCapitalDeath(s);');
 run(true,cat,e=>notes.push(e),{note:e=>notes.push(e)},10,{id:9,x:100,y:100,r:132,damageBy:4,catastrophe:{}});
 const secondaries=notes.filter(e=>e.kind==='reactor-breach');assert.equal(secondaries.length,2);
 assert.deepEqual(secondaries.map(e=>[e.x,e.y]),[[120,80],[60,140]]);
 assert(secondaries[1].time>secondaries[0].time,'secondaries stagger across the hull');
 const breakup=notes.filter(e=>e.kind==='hull-breakup');assert.equal(breakup.length,1);assert(breakup[0].time>secondaries[1].time,'breakup follows the last secondary');
 const p=P.create();for(const e of notes)p.note(e);p.note({kind:'hull-loss',x:100,y:100,time:10,radius:80});
 const early=canvas();p.draw(early.g,{time:10.1});early.balanced();assert(early.calls.some(row=>row[0]==='arc'),'secondaries draw first');
 const late=canvas();p.draw(late.g,{time:11.6});late.balanced();
 assert(Math.max(...late.calls.filter(row=>row[0]==='arc').map(row=>row[3]))>150,'breakup shockwave dominates the late frame');
 const off=P.create();off.configure({enabled:false});for(const e of notes)off.note(e);const c0=canvas();assert.equal(off.draw(c0.g,{time:10.5}),0);c0.balanced();
 const a=canvas(),b=canvas();p.draw(a.g,{time:10.4});p.draw(b.g,{time:10.4});a.balanced();b.balanced();assert.deepEqual(a.calls,b.calls);
 const flood=P.create();for(let i=0;i<600;i++)flood.note({id:i,kind:'hull-breakup',x:i,y:0,time:0,radius:50});assert(flood.eventCount()<=P.CAPACITY);
 const fallback=[];run(true,cat,e=>fallback.push(e),{note:e=>fallback.push(e)},20,{id:11,x:50,y:60,r:100,damageBy:-1});
 const fallbackSeconds=fallback.filter(e=>e.kind==='reactor-breach');assert.equal(fallbackSeconds.length,3);
 assert(fallbackSeconds.every(e=>Math.hypot(e.x-50,e.y-60)>10),'stateless fallback spreads secondaries around the hull');
});
(async()=>{
 const {deriveReference}=await import('./performance_reference.mjs'),source=fs.readFileSync(require.resolve('../modular/js/26-catastrophe-presentation.js')),box={module:{exports:{}}};vm.runInNewContext(deriveReference('js/26-catastrophe-presentation.js',source).toString('utf8'),box);
 check('Cached event extents and bounded electric hashes preserve every drawing command',()=>{
  const candidate=P.create(),reference=box.module.exports.create(),world={hazards:[{x:40,y:50,radius:60}],exotic:{anchors:[{id:1,kind:'stormseed',x:20,y:30}],links:[{id:2,kind:'coronaCage',charge:.6,points:[{x:10,y:20},{x:150,y:200}]}],claims:[{id:3,x:200,y:300,ownerX:20,ownerY:40,charge:.5,radius:20,angle:.8}]}},before=JSON.stringify(world);
  for(let i=0;i<1300;i++){const event={id:'⚡'+i,kind:['arcFork','coronaCage','reactor-warning','magazine-burst','crossStitch','periapsis'][i%6],x:i%17,y:i%29,time:i/1000,radius:20+i%31,points:Array.from({length:28},(_,j)=>({x:j*24+i%17,y:j*13+i%29}))};candidate.note(event);reference.note(event);event.points[0].x=99999;}
  const record=()=>{const rows=[],g=new Proxy({},{get:(_,key)=>(...args)=>{rows.push([key,...args]);if(key==='measureText')return{width:String(args[0]).length*6};},set:(_,key,value)=>{rows.push([key,value]);return true;}});return{g,rows};};
  for(const time of [1.4,2,4,10])for(const scale of [.06,.85,3])for(const reducedFlash of [false,true]){candidate.configure({reducedFlash});reference.configure({reducedFlash});const a=record(),b=record(),visible=(x,y,radius)=>{a.rows.push(['visible',x,y,radius]);return radius>100;},other=(x,y,radius)=>{b.rows.push(['visible',x,y,radius]);return radius>100;};assert.equal(candidate.draw(a.g,{world,time,scale,visible}),reference.draw(b.g,{world,time,scale,visible:other}));assert.equal(JSON.stringify(a.rows),JSON.stringify(b.rows));assert.equal(candidate.eventCount(),reference.eventCount());}
  assert.equal(JSON.stringify(world),before);
 });
 process.stdout.write(JSON.stringify({ok:true,checks})+'\n');
})().catch(error=>{process.stderr.write(String(error.stack||error)+'\n');process.exitCode=1;});
