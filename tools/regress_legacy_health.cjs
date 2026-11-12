'use strict';
const assert=require('node:assert/strict'),W=require('../modular/js/54-frame-wire.js');
const e=W.encoder(),d=W.decoder(),equipment={initial:{power:1},mounts:[null,{angle:0}],health:[1,1],revision:0},world={d:{sharedHealth:equipment.health},equipment};
const send=()=>{const f=e.encode(world),p=structuredClone(f.packet,{transfer:f.transfer}),v=d.apply(p);e.recycle(p.numbers);return v;};
const health=send().equipment.health;
for(const amount of [.2,0,.8,1]){equipment.health[1]=amount;equipment.revision++;const v=send();assert.equal(v.equipment.health,health);assert.equal(health[1],amount);assert.deepEqual(equipment.health,health);}
equipment.health=[.5,0];equipment.revision++;assert.notEqual(send().equipment.health,health);
assert.deepEqual(send().equipment.health,[.5,0]);assert.equal(equipment.health.length,2);
console.log('PASS default transport publishes in-place equipment damage, disablement and repair without mutating authority');
