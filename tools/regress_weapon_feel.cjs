'use strict';
const assert=require('node:assert/strict'),F=require('../modular/js/50-weapon-feel.js');
let checks=0;const check=(name,test)=>{assert.ok(test,name);checks++;},near=(a,b)=>Math.abs(a-b)<1e-9;
for(const kind of ['autocannon','shell','rail','torpedo','laser','bioplasma']){
 const p=F.profile(kind);check(kind+' recoil starts at rest',F.recoil(kind,0)===0&&F.recoil(kind,-1)===0);
 check(kind+' reaches its kick quickly',near(F.recoil(kind,p.kick),p.travel));
 check(kind+' returns without a second kick',F.recoil(kind,p.kick+p.recovery*.2)>F.recoil(kind,p.kick+p.recovery*.8)&&F.recoil(kind,p.kick+p.recovery)===0);
}
check('A second rapid discharge preserves the returning carriage position',near(F.recoilTrain('autocannon',.1,[0]),F.recoilTrain('autocannon',.1,[0,.1])));
check('Overlapping recoil stays bounded and returns completely',F.recoilTrain('shell',.2,[0,.066,.133,.2])<=F.profile('shell').travel&&F.recoilTrain('shell',1,[0,.066,.133,.2])===0);
check('Heavy batteries finish staggering within 200 ms',F.schedule('shell',4).at(-1)<=.2);
check('Missile salvos finish within eight ticks',F.schedule('torpedo',6).at(-1)<=8/60);
check('Rail preparation is four authoritative ticks',near(F.schedule('rail',1)[0],4/60));
for(const options of [{pd:true},{existing:true},{simultaneous:true}])check('PD, specialist controllers and shotguns remain simultaneous',F.schedule('autocannon',8,options).every(n=>n===0));
check('Shot spacing is fixed-step representable',F.schedule('shell',7).every(n=>near(n*60,Math.round(n*60))));
const muzzle=F.muzzle({x:10,y:20},Math.PI/2,7,2);check('Rotated barrel exits use longitudinal and transverse geometry',near(muzzle.x,8)&&near(muzzle.y,27));
for(const f of [0,.25,.5,.75,1]){const body={x:10+f*2,y:20+f,angle:Math.PI/2*f},m=F.mountedMuzzle(body,{x:2,y:1},-.2,.4,7,1,f,.3),a=F.angle(-.2,.4,f),center={x:body.x+Math.cos(body.angle)*2-Math.sin(body.angle),y:body.y+Math.sin(body.angle)*2+Math.cos(body.angle)},expected=F.muzzle(center,a,6.7,1);check('Moving barrel exits stay aligned through body rotation and recoil '+f,near(m.x,expected.x)&&near(m.y,expected.y)&&near(m.angle,a));}
check('Angle interpolation crosses the seam by the shortest arc',near(F.angle(Math.PI-.1,-Math.PI+.1,.5),-Math.PI));
for(const f of [0,.25,.5,.75,1])check('The frame clock advances within the committed step '+f,near(F.clock({sim:10,dt:1/60,fraction:f}),10-(1-f)/60));
check('Pause holds the committed presentation instant',F.clock({sim:10,fraction:.25,paused:true})===10);
check('Beam onset and release are smooth',F.beamEnvelope(0)===0&&F.beamEnvelope(.04)>.9&&F.beamEnvelope(.15)<.1&&F.beamEnvelope(.16)===0);
const d={hp:100,shield:55,damage:8,reserve:777,mass:12};
for(const type of ['fighter','bomber'])check(type+' endurance and reserves stay unchanged',F.definition(d,type,true)===d&&F.magazine(type,true)===480);
for(const type of ['frigate','cruiser','bastion']){const n=F.definition(d,type,true);check(type+' scales hull only and keeps unscaled combat yield',n.hp===Math.round(100*F.HULL_SCALE)&&n.shield===55&&n.damage===8&&n.reserve===777&&n.mass===12&&n.combatHP===100&&F.magazine(type,true)===720);}
check('Archived rules preserve the same definition object and 480-round stores',F.definition(d,'cruiser',false)===d&&F.magazine('cruiser',false)===480);
const cycle=F.cycle('shell',3,42,10);check('A pending cycle is JSON data',F.validCycle(JSON.parse(JSON.stringify(cycle)),'shell',3,10));
for(const bad of [{...cycle,next:3},{...cycle,start:11},{...cycle,target:NaN},{...cycle,offsets:[0,.1,9]}])check('Invalid pending cycle is rejected',!F.validCycle(bad,'shell',3,10));
// A ricochet must follow both swept legs, rather than cut across the obstacle.
const samples=F.presentation(),round={x:0,y:0,vx:60,vy:0,age:0,kind:'shell',r:1};samples.start(round,10);
round.x=.5;samples.point(round,1/120);round.vx=0;round.vy=60;samples.point(round,1/120);round.y=.5;round.age=1/60;samples.end(round,10);
let v=samples.view(round,.25);check('Pre-contact interpolation stays on the incident leg',near(v.x,.25)&&near(v.y,0));
v=samples.view(round,.75);check('Post-contact interpolation stays on the reflected leg',near(v.x,.5)&&near(v.y,.25));
check('Projectile orientation/age have fractional samples',v.vx===0&&v.vy===60&&v.age>0&&v.age<1/60);
samples.begin(11);round.x=0;round.y=0;round.vx=60;round.vy=0;samples.start(round,11);round.x=.5;samples.end(round,11,true,1/120);
check('A consumed projectile still approaches its contact before impact',near(samples.terminals(.25)[0].x,.25));
check('A consumed projectile disappears after its contact time',samples.terminals(.75).length===0);
round.x=999;round.vx=-999;check('Pool reuse cannot move terminal traces',near(samples.terminals(.25)[0].x,.25));
samples.begin(12);check('Terminal traces expire at the next step',samples.terminals(.25).length===0);samples.clear();check('Reset clears presentation data',samples.status().terminals===0);
console.log('PASS '+checks+' weapon-feel contracts, interpolation, contact and archive checks.');
