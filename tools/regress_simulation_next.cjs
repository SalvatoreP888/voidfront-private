'use strict';
const assert=require('node:assert/strict'),S=require('../modular/js/43-simulation-next.js');
let checks=0;
const near=(a,b,e=1e-8)=>{assert.ok(Math.abs(a-b)<=e*Math.max(1,Math.abs(a),Math.abs(b)),`${a} != ${b}`);checks++;};
const energy=b=>.5*b.bodyMass*(b.vx*b.vx+b.vy*b.vy)+.5*b.bodyInertia*((b.driveOmega||0)+(b.impactSpin||0))**2;
function body(x,y,vx,vy,m=1,I=1,w=0){return{x,y,vx,vy,angle:0,bodyMass:m,bodyInertia:I,driveOmega:w,impactSpin:0};}
function apply(b,d){return{...b,vx:b.vx+d.vx,vy:b.vy+d.vy,driveOmega:b.driveOmega+d.w};}
for(const [dx,dy,vx,vy,speed]of [[100,0,0,0,10],[100,20,-10,2,30],[200,30,-10,0,10],[100000,1,-300,2,1000],[1,2,1e-6,-2e-6,1]]){
 const v=S.intercept(dx,dy,vx,vy,speed,1e6);assert.ok(v.reachable);near(Math.hypot(dx+vx*v.time,dy+vy*v.time),speed*v.time,1e-7);
}
assert.equal(S.intercept(100,0,20,0,10).reachable,false);
assert.equal(S.intercept(0,0,0,0,1).time,0);
assert.throws(()=>S.intercept(1,0,0,0,0),TypeError);
for(const heavy of [false,true]){
 let vx=80,vy=-40;
 for(let i=0;i<1200;i++){const a=S.acceleration(vx,vy,0,0,30,1/60,heavy);assert.ok(Math.hypot(a.x,a.y)<=30+1e-10);vx+=a.x/60;vy+=a.y/60;}
 near(vx,0,1e-7);near(vy,0,1e-7);
 let angle=2,omega=-1;const inertia=8,authority=3;
 for(let i=0;i<2400;i++){const t=S.torque(angle,0,omega,1,inertia,authority,1/60,heavy);assert.ok(Math.abs(t)<=authority);omega+=t/inertia/60;angle+=omega/60;}
 near(angle,0,1e-6);near(omega,0,1e-6);
}
assert.equal(S.torque(0,1,1,1,10,0,1/60),0);
const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
assert.equal(S.manifold(rect(0,0,2,2),rect(3,0,2,2)),null);
near(S.manifold(rect(0,0,10,10),rect(3,3,1,1)).depth,4);
const contact=S.manifold(rect(-1,-1,2,2),rect(.5,-1,2,2));near(contact.depth,.5);
// No RNG: enumerate reproducible asymmetric contact scenarios.
for(let i=1;i<=1200;i++){
 const a=body(-1,0,1+i%13,(i%7)-3,1+i%11,1+i%5,Math.sin(i)*.6);
 const b=body(1,0,-(1+i%5),(i%9)-4,2+i%17,2+i%7,Math.cos(i)*.5);
 const c={nx:1,ny:0,x:0,y:Math.sin(i*.31)*.7,depth:.05},r=S.resolve(a,b,c,0,.16),aa=apply(a,r.a),bb=apply(b,r.b);
 near(a.bodyMass*a.vx+b.bodyMass*b.vx,aa.bodyMass*aa.vx+bb.bodyMass*bb.vx);
 near(a.bodyMass*a.vy+b.bodyMass*b.vy,aa.bodyMass*aa.vy+bb.bodyMass*bb.vy);
 const angular=b=>b.bodyMass*(b.x*b.vy-b.y*b.vx)+b.bodyInertia*(b.driveOmega+b.impactSpin);
 near(angular(a)+angular(b),angular(aa)+angular(bb));
 assert.ok(energy(aa)+energy(bb)<=energy(a)+energy(b)+1e-8);
 assert.ok(Object.values(r.a).concat(Object.values(r.b)).every(Number.isFinite));
}
const v={nx:3,ny:2,cs:1,version:0,count:6,top:Int8Array.from([0,0,0,0,0,0])};
const original=S.hull(v);assert.equal(original,S.hull(v));v.top[2]=v.top[5]=-1;v.count=4;v.version++;const changed=S.hull(v);assert.notEqual(changed,original);assert.ok(Math.max(...changed.map(p=>p.x))<Math.max(...original.map(p=>p.x)));
const a={x:0,y:0,vx:0,vy:0,r:30,d:{range:1000},structure:1,systems:{weapons:1}},t={x:100,y:0,angle:0,vx:0,vy:0,r:50,alive:true,shieldBanks:Array.from({length:4},()=>({online:true,energy:100,cap:100}))};
const initial=S.targetFactor(a,t);t.shieldBanks[2].energy=0;assert.ok(S.targetFactor(a,t)<initial);
const saved=JSON.stringify([a,t]),goal=S.tacticalGoal(a,t,{range:1000},{x:100,y:500,stop:true});assert.ok(Number.isFinite(goal.x+goal.y));assert.equal(saved,JSON.stringify([a,t]));
assert.deepEqual(S.tacticalGoal({...a,order:{kind:'hold'}},t,a.d,{x:1,y:2}),{x:1,y:2});
console.log(`Simulation Next PASS: ${checks} numeric equalities; 1,200 impulse conservation/energy cases; aiming, braking, geometry cache and AI guards.`);
