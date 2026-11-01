/* Simulation Next v1: deterministic numeric combat, flight, AI and rigid contact.
 * No DOM, renderer, clock, RNG, network, or hidden persistent pilot state.
 * All capacities come from the physical ship; the host owns authoritative writes.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFSimulationNext=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const VERSION='simulation-next-v1',EPS=1e-10;
const FIXED_DT=1/60,LINEAR_LIGHT=-Math.expm1(-FIXED_DT/.10)/FIXED_DT,LINEAR_HEAVY=-Math.expm1(-FIXED_DT/.32)/FIXED_DT,
 ANGULAR_LIGHT=-Math.expm1(-FIXED_DT/.12)/FIXED_DT,ANGULAR_HEAVY=-Math.expm1(-FIXED_DT/.30)/FIXED_DT;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const finite=(x,f=0)=>Number.isFinite(x)?x:f;
const cross=(x,y,u,v)=>x*v-y*u;
let hulls=new WeakMap(),worlds=new WeakMap();

// Stable quadratic root avoids subtracting nearly equal terms. A negative or
// unreachable root never produces a fictitious backwards firing solution.
function intercept(dx,dy,rvx,rvy,speed,horizon=120){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||!Number.isFinite(rvx)||!Number.isFinite(rvy)||!Number.isFinite(speed)||!Number.isFinite(horizon)||speed<=0||horizon<0)throw new TypeError('Invalid intercept parameters');
 const c=dx*dx+dy*dy,a=rvx*rvx+rvy*rvy-speed*speed,b=2*(dx*rvx+dy*rvy);
 if(c<EPS)return{angle:0,time:0,reachable:true};
 let time=Infinity;
 if(Math.abs(a)<=1e-12*Math.max(1,rvx*rvx+rvy*rvy+speed*speed)){
  if(b<0)time=-c/b;
 }else{
  const disc=b*b-4*a*c,tolerance=1e-12*Math.max(1,b*b,Math.abs(4*a*c));
  if(disc>=-tolerance){
   const r=Math.sqrt(Math.max(0,disc)),q=-.5*(b+(b>=0?r:-r));
   const t0=q/a,t1=q===0?Infinity:c/q;if(t0>=0&&t0<time)time=t0;if(t1>=0&&t1<time)time=t1;
  }
 }
 const reachable=Number.isFinite(time)&&time<=horizon;
 // An impossible intercept tracks current bearing, not a far-away guessed lead.
 if(!reachable)time=0;
 return{angle:Math.atan2(dy+rvy*time,dx+rvx*time),time,reachable};
}

function acceleration(vx,vy,wantedX,wantedY,maxAcceleration,dt,heavy=false){
 if(!Number.isFinite(vx)||!Number.isFinite(vy)||!Number.isFinite(wantedX)||!Number.isFinite(wantedY)||!Number.isFinite(maxAcceleration)||!Number.isFinite(dt)||dt<=0||maxAcceleration<0)throw new TypeError('Invalid flight parameters');
 const response=dt===FIXED_DT?(heavy?LINEAR_HEAVY:LINEAR_LIGHT):-Math.expm1(-dt/(heavy?.32:.10))/dt;
 let x=(wantedX-vx)*response,y=(wantedY-vy)*response;
 const n=Math.hypot(x,y);if(n>maxAcceleration&&n>0){x*=maxAcceleration/n;y*=maxAcceleration/n;}
 return{x,y};
}
function torque(angle,heading,omega,maxTurn,inertia,authority,dt,heavy=false){
 if(!Number.isFinite(angle)||!Number.isFinite(heading)||!Number.isFinite(omega)||!Number.isFinite(maxTurn)||!Number.isFinite(inertia)||!Number.isFinite(authority)||!Number.isFinite(dt)||inertia<=0||dt<=0||authority<=0||maxTurn<=0)return 0;
 const error=wrap(heading-angle),angularAcceleration=authority/inertia;
 // Braking distance uses live angular momentum, not the previous desired turn.
 const stoppingRate=Math.sqrt(2*angularAcceleration*Math.abs(error))*.85;
 const desired=Math.sign(error)*Math.min(maxTurn,stoppingRate,Math.abs(error)/(heavy?.4:.16));
 const response=dt===FIXED_DT?(heavy?ANGULAR_HEAVY:ANGULAR_LIGHT):-Math.expm1(-dt/(heavy?.30:.12))/dt;
 return clamp((desired-omega)*response*inertia,-authority,authority);
}

// Factor applied AFTER the legacy faction/role/overkill weights, and only to
// contacts the host's sensors have actually observed.
function targetFactor(s,t,distanceSquared=null){
 // Reuse the broadphase candidate's squared distance. Avoid expensive
 // trigonometric angle wrapping and roots for already-in-range contacts.
 const dx=t.x-s.x,dy=t.y-s.y,d2=distanceSquared??(dx*dx+dy*dy),range=Math.max(1,finite(s.d?.range,1));
 const outside=d2>range*range?(Math.sqrt(d2)-range)/range:0;
 const closingNumerator=(s.vx-t.vx)*dx+(s.vy-t.vy)*dy;
 const chase=outside*(closingNumerator<0?1.1:.35);
 let exposure=1;
 if(t.shieldBanks?.length===4&&Number.isFinite(t.angle)){
  const ax=s.x-t.x,ay=s.y-t.y,ca=Math.cos(t.angle),sa=Math.sin(t.angle);
  const forward=ax*ca+ay*sa,starboard=ay*ca-ax*sa;
  const sector=Math.abs(forward)>=Math.abs(starboard)?(forward>=0?0:2):(starboard>=0?1:3);
  const bank=t.shieldBanks[sector];
  if(bank?.cap>0)exposure=.72+.28*clamp(bank.online===false?0:bank.energy/bank.cap,0,1);
 }
 const disabled=finite(t.systems?.weapons,1)<.15&&t.r>=20?1.18:1;
 return clamp((1+chase)*exposure*disabled,.55,3);
}
function tacticalGoal(s,t,d,base){
 if(!base||!t||s.r<20||s.order||s.retreating||!t.alive)return base;
 const dx=base.x-t.x,dy=base.y-t.y,distance=Math.hypot(dx,dy);
 if(!(distance>0))return base;
 const clearance=s.r+t.r+100;
 // Critically damaged warships make a finite reposition rather than continuing
 // point-blank ramming. Manual and committed specialist goals are host-filtered.
 if(s.structure<.25&&finite(s.systems?.weapons,1)<.35){
  const r=Math.max(clearance,Math.min(Math.max(distance,finite(d.range)*.9),distance+350));
  return{...base,x:t.x+dx/distance*r,y:t.y+dy/distance*r,reason:'REPOSITION / WEAPON DAMAGE'};
 }
 if(t.shieldBanks?.length!==4||s.type==='carrier'||distance<clearance)return base;
 let weakest=-1,ratio=.65;
 for(let i=0;i<4;i++){const b=t.shieldBanks[i],r=b.cap>0?(b.online===false?0:b.energy/b.cap):1;if(r<ratio){ratio=r;weakest=i;}}
 if(weakest<0)return base;
 const bearing=Math.atan2(dy,dx),goalAngle=t.angle+weakest*Math.PI/2;
 const delta=clamp(wrap(goalAngle-bearing),-.32,.32);
 if(Math.abs(delta)<.01)return base;
 return{...base,x:t.x+Math.cos(bearing+delta)*distance,y:t.y+Math.sin(bearing+delta)*distance,reason:'FLANK / EXPOSED SHIELD'};
}

function convexHull(points){
 const a=points.slice().sort((p,q)=>p.x-q.x||p.y-q.y),lo=[],hi=[];
 const turn=(a,b,c)=>cross(b.x-a.x,b.y-a.y,c.x-a.x,c.y-a.y);
 for(const p of a){while(lo.length>1&&turn(lo.at(-2),lo.at(-1),p)<=0)lo.pop();lo.push(p);}
 for(let i=a.length-1;i>=0;i--){const p=a[i];while(hi.length>1&&turn(hi.at(-2),hi.at(-1),p)<=0)hi.pop();hi.push(p);}
 lo.pop();hi.pop();return lo.concat(hi);
}
function hull(volume){
 if(!volume?.top||!(volume.cs>0))return[];
 const cached=hulls.get(volume),revision=finite(volume.version),count=volume.count;
 if(cached&&cached.revision===revision&&cached.count===count&&cached.top===volume.top)return cached.polygon;
 const points=[],{nx,ny,cs,top}=volume;
 for(let y=0;y<ny;y++){
  let first=-1,last=-1;for(let x=0;x<nx;x++)if(top[x+y*nx]>=0){if(first<0)first=x;last=x;}
  if(first<0)continue;
  const x0=(first-nx/2)*cs,x1=(last+1-nx/2)*cs,y0=(y-ny/2)*cs,y1=(y+1-ny/2)*cs;
  points.push({x:x0,y:y0},{x:x1,y:y0},{x:x0,y:y1},{x:x1,y:y1});
 }
 const polygon=convexHull(points);hulls.set(volume,{revision,count,top,polygon});return polygon;
}
function transform(polygon,b){const c=Math.cos(b.angle),s=Math.sin(b.angle);return polygon.map(p=>({x:b.x+p.x*c-p.y*s,y:b.y+p.x*s+p.y*c}));}
function worldHull(body,volume){
 const polygon=hull(volume);let c=worlds.get(body);
 if(c&&c.polygon===polygon&&c.x===body.x&&c.y===body.y&&c.angle===body.angle)return c.points;
 if(!c||c.points.length!==polygon.length)c={points:polygon.map(()=>({x:0,y:0}))};
 const ca=Math.cos(body.angle),sa=Math.sin(body.angle);let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
 for(let i=0;i<polygon.length;i++){const p=polygon[i],q=c.points[i];q.x=body.x+p.x*ca-p.y*sa;q.y=body.y+p.x*sa+p.y*ca;x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y);}
 Object.assign(c,{polygon,x:body.x,y:body.y,angle:body.angle});c.points.bounds={x0,x1,y0,y1};worlds.set(body,c);return c.points;
}
function manifold(a,b){
 const A=a.bounds,B=b.bounds;
 if(A&&B&&(A.x1<=B.x0||B.x1<=A.x0||A.y1<=B.y0||B.y1<=A.y0))return null;
 if(a.length<3||b.length<3)return null;
 let depth=Infinity,nx=0,ny=0;
 for(const poly of [a,b])for(let i=0;i<poly.length;i++){
  const p=poly[i],q=poly[(i+1)%poly.length],dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy);if(l<EPS)continue;
  const x=-dy/l,y=dx/l;let a0=Infinity,a1=-Infinity,b0=Infinity,b1=-Infinity;
  for(const p of a){const d=p.x*x+p.y*y;a0=Math.min(a0,d);a1=Math.max(a1,d);}
  for(const p of b){const d=p.x*x+p.y*y;b0=Math.min(b0,d);b1=Math.max(b1,d);}
  if(a1<=b0||b1<=a0)return null;
  // Full containment needs the distance to exit, not interval intersection width.
  const positive=a1-b0,negative=b1-a0,overlap=Math.min(positive,negative);
  if(overlap<depth){depth=overlap;const sign=positive<=negative?1:-1;nx=x*sign;ny=y*sign;}
 }
 if(!Number.isFinite(depth))return null;
 function support(poly,sign){let best=-Infinity,x=0,y=0,n=0;for(const p of poly){const d=(p.x*nx+p.y*ny)*sign;if(d>best+1e-7){best=d;x=p.x;y=p.y;n=1;}else if(Math.abs(d-best)<=1e-7){x+=p.x;y+=p.y;n++;}}return{x:x/n,y:y/n};}
 const pa=support(a,1),pb=support(b,-1);
 return{nx,ny,depth,x:(pa.x+pb.x)/2,y:(pa.y+pb.y)/2};
}
function bodyFrame(s){
 const c=Math.cos(s.angle||0),sn=Math.sin(s.angle||0),cx=finite(s.comX),cy=finite(s.comY);
 return{x:s.x+c*cx-sn*cy,y:s.y+sn*cx+c*cy,vx:s.vx,vy:s.vy,w:finite(s.w,finite(s.driveOmega)+finite(s.impactSpin)),mass:Math.max(1e-12,finite(s.bodyMass,s.d?.mass||1)),inertia:Math.max(1e-12,finite(s.bodyInertia,1))};
}
function resolve(a,b,c,restitution=.02,friction=.16){
 const A=bodyFrame(a),B=bodyFrame(b),{nx,ny,x,y}=c,ia=1/A.mass,ib=1/B.mass,ra={x:x-A.x,y:y-A.y},rb={x:x-B.x,y:y-B.y};
 const output={a:{x:0,y:0,vx:0,vy:0,w:0},b:{x:0,y:0,vx:0,vy:0,w:0},normalImpulse:0,tangentImpulse:0};
 const correction=Math.max(0,c.depth-.01)*.8/(ia+ib);
 output.a.x=-nx*correction*ia;output.a.y=-ny*correction*ia;output.b.x=nx*correction*ib;output.b.y=ny*correction*ib;
 const relative=()=>({x:(B.vx+output.b.vx)-(B.w+output.b.w)*rb.y-(A.vx+output.a.vx)+(A.w+output.a.w)*ra.y,y:(B.vy+output.b.vy)+(B.w+output.b.w)*rb.x-(A.vy+output.a.vy)-(A.w+output.a.w)*ra.x});
 const apply=(jx,jy)=>{output.a.vx-=jx*ia;output.a.vy-=jy*ia;output.a.w-=cross(ra.x,ra.y,jx,jy)/A.inertia;output.b.vx+=jx*ib;output.b.vy+=jy*ib;output.b.w+=cross(rb.x,rb.y,jx,jy)/B.inertia;};
 let v=relative(),vn=v.x*nx+v.y*ny;if(vn>=0)return output;
 const ca=cross(ra.x,ra.y,nx,ny),cb=cross(rb.x,rb.y,nx,ny),den=ia+ib+ca*ca/A.inertia+cb*cb/B.inertia;
 const j=-(1+clamp(restitution,0,1))*vn/den;output.normalImpulse=j;apply(nx*j,ny*j);
 v=relative();const tx=-ny,ty=nx,ta=cross(ra.x,ra.y,tx,ty),tb=cross(rb.x,rb.y,tx,ty);
 const jt=clamp(-(v.x*tx+v.y*ty)/(ia+ib+ta*ta/A.inertia+tb*tb/B.inertia),-j*Math.max(0,friction),j*Math.max(0,friction));
 output.tangentImpulse=jt;apply(tx*jt,ty*jt);return output;
}
function resetCaches(){hulls=new WeakMap();worlds=new WeakMap();}
return Object.freeze({VERSION,intercept,acceleration,torque,targetFactor,tacticalGoal,hull,worldHull,transform,manifold,bodyFrame,resolve,resetCaches});
});
