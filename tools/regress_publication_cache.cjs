'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
vm.runInThisContext(fs.readFileSync(require.resolve('../modular/js/60-engine.js'),'utf8'));
const cache=new VFEngine.PublicationCache(),mount={angle:0},actor={id:1},sample={time:0,angle:0};
function source(){return{runtime:{worldRevision:1,battleView:{camera:{x:1},selected:[1],followId:1},rules:{format:3,stances:['balanced','defensive'],terran:{enabled:true}}},committed:[],damage:[],networks:[],drives:[[actor,{throttle:[1]}]],mounts:[[mount,sample]],beams:[],studio:{paused:true},fleetWarfare:{stats:{shots:0}},events:[]};}
const first=source(),snapshot=structuredClone(first),view=cache.publish(first),runtime=view.runtime,rules=runtime.rules,pair=view.mounts[0],mountList=view.mounts,selected=runtime.battleView.selected;
assert.deepEqual(first,snapshot,'Publication scratch never mutates a captured source.');assert.deepEqual(view,first);
const second=source();second.runtime.battleView.selected.push(2);second.runtime.rules.terran.enabled=false;second.mounts[0][1]={time:1,angle:.5};second.events.push({serial:1});
const copy=structuredClone(second);assert.equal(cache.publish(second),view);assert.equal(view.runtime,runtime);assert.equal(runtime.rules,rules);assert.equal(runtime.battleView.selected,selected);assert.equal(view.mounts,mountList);assert.equal(view.mounts[0],pair);assert.equal(pair[0],mount);assert.equal(pair[1],second.mounts[0][1]);assert.deepEqual(view,second);assert.deepEqual(second,copy);
delete second.runtime.rules.terran;delete second.studio;second.mounts=[];cache.publish(second);assert(!Object.hasOwn(rules,'terran'));assert(!Object.hasOwn(view,'studio'));assert.equal(mountList.length,0);
const duplicates=source(),duplicateSample={time:2,angle:1};duplicates.mounts.push([mount,duplicateSample]);
const duplicateCopy=structuredClone(duplicates),duplicateView=cache.publish(duplicates);
assert.deepEqual(duplicateView,duplicates,'Repeated owners keep every distinct sample.');
assert.notEqual(duplicateView.mounts[0],duplicateView.mounts[1]);
assert.equal(duplicateView.mounts[0][1],sample);assert.equal(duplicateView.mounts[1][1],duplicateSample);
assert.deepEqual(duplicates,duplicateCopy,'Duplicate handling never mutates inputs.');
const shrink=source();cache.publish(shrink);assert.equal(duplicateView.mounts.length,1);assert.equal(duplicateView.mounts[0],pair);
cache.reset();assert.notEqual(cache.publish(source()),view,'World replacement drops every retained publication container.');
console.log('PASS publication container reuse, source ownership, pair refresh, shrink, deleted fields and reset');
