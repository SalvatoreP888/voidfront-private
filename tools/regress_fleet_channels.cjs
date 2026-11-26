'use strict';
const assert=require('node:assert/strict');
const {buildSync}=require('esbuild');
function load(file){
 const compiled=buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node',target:'es2022'});
 const module={exports:{}};new Function('module','exports',compiled.outputFiles[0].text)(module,module.exports);return module.exports;
}
const {encoder,decoder}=load('engine/transport/frame-packet.ts');
const {FleetChannels}=load('engine/presentation/fleet-channels.ts');
const fleetChannels=new FleetChannels(),wire=encoder({retained:true,scalarLanes:true,fleetChannels}),view=decoder();
const throttle=new Float64Array(36),shield={energy:20,cap:30,online:true},mount={angle:0,cooldown:2};
const ship={id:1,x:3,y:5,shieldBanks:[shield],driveVisual:{throttle},mount};
fleetChannels.body(ship);fleetChannels.mount(mount);
const other={id:2,x:7,y:8,mount};fleetChannels.body(other);
const root={ships:[ship,other],track:ship,alias:null};
function apply(){
 const result=wire.encode(root),packet=structuredClone(result.packet,{transfer:result.transfer});
 const state=view.apply(packet);wire.recycle(packet.numbers);return state;
}
let state=apply();const body=state.track;
for(let tick=1;tick<=80;tick++){
 ship.x+=1.5;mount.angle-=.2;throttle[tick%36]=tick%3?-0:tick;
 shield.energy=tick%3===0?null:tick%3===1?other:11;
 if(tick%4)other.transit={remaining:tick};else delete other.transit;
 const cycle={next:null};cycle.next=cycle;root.alias=tick%2?{a:cycle,b:cycle}:null;
 if(tick===30)root.ships.reverse();
 state=apply();assert.equal(state.track,body);assert.equal(state.ships.find(s=>s.id===1),body);
 assert.equal(body.mount,state.ships.find(s=>s.id===2).mount);
 assert.equal(body.x,ship.x);assert.deepEqual(body.driveVisual.throttle,throttle);
 assert.equal(body.shieldBanks[0].energy,shield.energy===other?state.ships.find(s=>s.id===2):shield.energy);
 if(state.alias)assert.equal(state.alias.a.next,state.alias.b);
 assert.equal(view.status().nodes,wire.status().nodes);assert(view.status().nodes<24);
}
delete ship.x;state=apply();assert(!('x' in state.track));ship.x=-0;assert(Object.is(apply().track.x,-0));
root.ships.length=0;root.track=null;assert.deepEqual(apply(),{ships:[],track:null,alias:null});
assert.equal(view.status().nodes,2);assert(throttle.byteLength===288);
wire.reset();fleetChannels.reset();view.reset();root.track=ship;fleetChannels.body(ship);assert(Object.is(apply().track.x,-0));
console.log('PASS ordered poses, shields, shared mounts, drive throttles, alias cycles, deletion, reset and ownership');
