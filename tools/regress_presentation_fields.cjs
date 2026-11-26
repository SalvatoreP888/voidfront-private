'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {audit}=require('./presentation_audit.cjs'),current=audit(),contract=require('../engine/presentation/actor-fields.json'),allowed=new Set(contract.fields);
// These two reviewed accesses belong to the packed-frame schema and the JS
// object API. Keep them out of the actor allowlist; any other receiver/file is
// still an unreviewed presentation reader.
const nonActor={defineProperty:'Object',format:'frame'};
const reviewed=key=>Object.hasOwn(nonActor,key)&&current.reads.filter(r=>r.key===key).every(r=>r.file==='modular/js/50-weapon-feel.js'&&r.receiver===nonActor[key]);
const visualMembers={biters:['projectileViews',['renderBiters']],linear:['projectileViews',['livingRoundView']],pathCount:['p',['drawOrdnanceInstanced','drawOrdnanceResident']],visualKey:['p',['livingRoundView','drawSeeker']]};
const reviewedVisual=key=>Object.hasOwn(visualMembers,key)&&current.reads.filter(r=>r.key===key).every(r=>r.file==='modular/js/03-main.js'&&r.receiver===visualMembers[key][0]&&visualMembers[key][1].includes(r.owner));
// The cinematic clip and viewport resize read local presentation state.
const canvasReaders={inset:['cinemaClip','renderScene'],devicePixelRatio:['window','resize'],viewport:['simulationBridge','resize']};
const reviewedCanvas=key=>Object.hasOwn(canvasReaders,key)&&current.reads.filter(r=>r.key===key).every(r=>r.file==='modular/js/03-main.js'&&r.receiver===canvasReaders[key][0]&&r.owner===canvasReaders[key][1]);
const missing=current.fields.filter(key=>!allowed.has(key)&&!reviewed(key)&&!reviewedVisual(key)&&!reviewedCanvas(key));assert.deepEqual(missing,[],'Review new presentation readers before updating the field contract.');
vm.runInThisContext(fs.readFileSync(require.resolve('../modular/js/60-engine.js'),'utf8'));
const source={id:7,type:'frigate',team:0,alive:true,x:10,y:20,bodyMass:100,model:{name:'immutable hull'},d:{hp:100},componentState:{health:[1],initial:{power:1},mounts:[null],revision:0},componentBasis:{privateGrid:new Float64Array(1000)},aiVel:{x:3,y:4}};
const encoder=VFEngine.FramePacket.encoder({presentationOnly:true}),decoder=VFEngine.FramePacket.decoder();
const send=()=>{const f=encoder.encode({ships:[source]}),packet=structuredClone(f.packet,{transfer:f.transfer}),view=decoder.apply(packet);encoder.recycle(packet.numbers);return view.ships[0];};
let view=send();assert.equal(view.x,10);assert.equal(view.bodyMass,100);assert.equal(view.componentState.health[0],1);assert.equal(Object.hasOwn(view,'componentBasis'),false);assert.equal(Object.hasOwn(view,'aiVel'),false);
source.x=11;source.componentState.health[0]=.5;source.componentState.revision++;view=send();assert.equal(view.x,11);assert.equal(view.componentState.health[0],.5);assert(source.componentBasis.privateGrid.byteLength>0);
assert.equal(encoder.status().projection,'presentation-v1');
console.log('PASS conservative actor projection covers '+current.functions.length+' view functions and '+current.modules.length+' modules, preserves health revisions and excludes simulation caches');
