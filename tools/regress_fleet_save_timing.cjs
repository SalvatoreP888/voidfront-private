'use strict';
const assert=require('node:assert/strict'),fleets=require('../modular/js/33-sci-fi-fleets.js'),balance=require('../modular/js/57-fleet-balance.js'),codec=require('../modular/js/05-save-codec.js'),vm=require('node:vm');
let checks=0;
for(const type of Object.keys(balance.profiles))for(const [kind,kit]of Object.entries(fleets.weapons)){
 const limit=balance.weapon(type,kit).batteryPeriod,mount={angle:0,cooldown:limit??kit.cd,heat:0,beam:null,...fleets.initMount(kind)};
 fleets.validateMount(mount,kit,{maxCooldown:limit});checks++;
 assert.throws(()=>fleets.validateMount({...mount,cooldown:NaN},kit,{maxCooldown:limit}));checks++;
}
const kit=fleets.weapons.stingDartCannon,m={angle:0,cooldown:13,heat:0,beam:null,...fleets.initMount('stingDartCannon')};assert.throws(()=>fleets.validateMount(m,kit));fleets.validateMount(m,kit,{maxCooldown:balance.weapon('flagship',kit).batteryPeriod});
assert.throws(()=>fleets.validateMount({...m,cooldown:113},kit,{maxCooldown:balance.weapon('flagship',kit).batteryPeriod}));
const worker=vm.runInNewContext(codec.workerSource(),{Uint8Array,Uint16Array,Uint32Array,Int8Array,Int16Array,Int32Array,Float32Array,Float64Array,ArrayBuffer,Buffer,atob,btoa,TextEncoder,TextDecoder});assert.equal(typeof worker.decode,'function');
console.log('PASS '+checks+' class/weapon salvo bounds, unchanged legacy validation and portable worker validator construction.');
