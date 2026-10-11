
/* Voidfront Compute — dependency-free, real WebGPU compute pipelines.
 * Motion / shield banks / hull contacts: fixed dt, dynamic storage, linked-cell grid.
 * Voxel connectivity: deterministic GPU BFS, identical 6-neighbour semantics.
 * Host remains authoritative for campaign events, projectile/material effects,
 * allocation and command routing. This is explicitly a HYBRID engine, not a
 * claim that JavaScript, audio or all gameplay logic moved to shaders.
 */
(()=>{'use strict';
const MOTION="// Voidfront Compute 2.0 \u2014 fixed-step swarm motion and banked shield regeneration.\n// Original WGSL. No actor cap and no truncated neighbour arrays.\n// Linked-cell heads are generation-stamped (12-bit generation | 20-bit index):\n// rebuilding the grid costs one tick kernel plus one insertion per actor, never a\n// full clear. A full clear_grid pass runs once per generation-cycle rollover.\nstruct Params { n:u32, rocks:u32, cells:u32, gridW:u32,\n gridH:u32, cell:f32, dt:f32, time:f32,\n width:f32, height:f32, maxR:f32, iteration:u32, pad:vec4<f32> };\nstruct Agent { v:array<f32,96> };\n@group(0) @binding(0) var<uniform> p:Params;\n@group(0) @binding(1) var<storage,read> src:array<Agent>;\n@group(0) @binding(2) var<storage,read_write> dst:array<Agent>;\n@group(0) @binding(3) var<storage,read> rocks:array<vec4<f32>>;\n@group(0) @binding(4) var<storage,read_write> heads:array<atomic<u32>>;\n@group(0) @binding(5) var<storage,read_write> next:array<u32>;\n@group(0) @binding(6) var<storage,read_write> gen:array<u32>;\nconst NONE:u32=4294967295u;\nconst PI:f32=3.141592653589793;\nfn angle_delta(a:f32,b:f32)->f32{return atan2(sin(a-b),cos(a-b));}\nfn segment_circle(a:vec2<f32>,b:vec2<f32>,c:vec2<f32>,r:f32)->f32{\n let d=b-a;let o=a-c;let aa=dot(d,d);let cc=dot(o,o)-r*r;\n if(cc < -0.001){return 0.0;}if(aa<1e-14){return 2.0;}\n let bb=dot(o,d);if(bb>=0.0){return 2.0;}let det=bb*bb-aa*cc;\n if(det<0.0){return 2.0;}let t=(-bb-sqrt(det))/aa;\n if(t>=-1e-7&&t<=1.0){return max(0.0,t);}return 2.0;\n}\nfn static_hit(a:vec2<f32>,b:vec2<f32>,radius:f32)->vec2<f32>{\n var best=2.0;var index=-1.0;let lo=min(a,b);let hi=max(a,b);\n for(var j=0u;j<p.rocks;j++){let o=rocks[j];let rr=o.z+radius+0.6;\n  if(o.x+rr<lo.x||o.x-rr>hi.x||o.y+rr<lo.y||o.y-rr>hi.y){continue;}\n  let t=segment_circle(a,b,o.xy,rr);if(t<best){best=t;index=f32(j);}}\n return vec2<f32>(best,index);\n}\nfn safe_move(s0:Agent,delta0:vec2<f32>,velocity:bool)->Agent{\n var s=s0;var delta=delta0;var pos=vec2<f32>(s.v[0],s.v[1]);var vel=vec2<f32>(s.v[2],s.v[3]);\n for(var k=0u;k<4u;k++){\n  if(abs(delta.x)+abs(delta.y)<=0.00001){break;}\n  let hit=static_hit(pos,pos+delta,s.v[4]);\n  if(hit.y<0.0){pos+=delta;break;}\n  let t=max(0.0,hit.x-0.00005);pos+=delta*t;let o=rocks[u32(hit.y)];\n  var n=pos-o.xy;var len=length(n);\n  if(len<1e-7){let a=s.v[18]*2.11;n=vec2<f32>(cos(a),sin(a));len=1.0;}\n  n/=len;let safe=o.z+s.v[4]+0.9;if(len<safe){pos=o.xy+n*safe;}\n  delta*=1.0-t;let dotn=dot(delta,n);if(dotn<0.0){delta-=dotn*n;}\n  if(velocity){let vn=dot(vel,n);if(vn<0.0){vel-=vn*n;}}\n }\n pos=clamp(pos,vec2<f32>(s.v[4]+1.0),vec2<f32>(p.width,p.height)-s.v[4]-1.0);\n s.v[0]=pos.x;s.v[1]=pos.y;s.v[2]=vel.x;s.v[3]=vel.y;return s;\n}\nfn route_goal(s0:Agent)->Agent{\n var s=s0;let pos=vec2<f32>(s.v[0],s.v[1]);let goal=vec2<f32>(s.v[12],s.v[13]);\n if(s.v[30]>0.5&&s.v[27]>p.time&&distance(pos,vec2<f32>(s.v[28],s.v[29]))>s.v[4]+25.0){return s;}\n let diff=goal-pos;let len=max(1.0,length(diff));let d=diff/len;\n let look=min(len,max(520.0,length(vec2<f32>(s.v[2],s.v[3]))*6.0+s.v[4]*2.0));\n let hit=static_hit(pos,pos+d*look,s.v[4]+45.0);\n if(hit.y<0.0){s.v[30]=0.0;return s;}\n let o=rocks[u32(hit.y)];let R=o.z+s.v[4]+110.0;let theta=atan2(pos.y-o.y,pos.x-o.x);let arc=clamp(520.0/R,0.20,0.85);\n var best=vec2<f32>(s.v[0],s.v[1]);var bestSide=s.v[31];var cost=1e30;\n for(var k=0u;k<2u;k++){\n  let side=select(s.v[31],-s.v[31],k==1u);let angle=theta+arc*side;\n  let q=clamp(o.xy+vec2<f32>(cos(angle),sin(angle))*R,vec2<f32>(s.v[4]+30.0),vec2<f32>(p.width,p.height)-s.v[4]-30.0);\n  var score=distance(pos,q)+distance(goal,q)+select(0.0,45.0,side!=s.v[31]);\n  for(var j=0u;j<p.rocks;j++){if(j==u32(hit.y)){continue;}let ob=rocks[j];if(distance(q,ob.xy)<ob.z+s.v[4]+35.0){score+=8000.0;}}\n  if(score<cost){cost=score;best=q;bestSide=side;}\n }\n s.v[28]=best.x;s.v[29]=best.y;s.v[30]=1.0;s.v[31]=bestSide;s.v[27]=p.time+1.8;return s;\n}\n@compute @workgroup_size(128) fn clear_grid(@builtin(global_invocation_id) gid:vec3<u32>){if(gid.x<p.cells){atomicStore(&heads[gid.x],NONE);}}\n@compute @workgroup_size(1) fn tick_gen(@builtin(global_invocation_id) gid:vec3<u32>){if(gid.x==0u){gen[0]+=1u;}}\nfn cell_head(cell:u32)->u32{let h=atomicLoad(&heads[cell]);return select(NONE,h&1048575u,h!=NONE&&h>>20u==(gen[0]&4095u));}\n@compute @workgroup_size(128) fn build_grid(@builtin(global_invocation_id) gid:vec3<u32>){\n let i=gid.x;if(i>=p.n){return;}let s=src[i];if(s.v[17]<0.5){next[i]=NONE;return;}\n let gx=u32(clamp(floor(s.v[0]/p.cell),0.0,f32(p.gridW-1u)));let gy=u32(clamp(floor(s.v[1]/p.cell),0.0,f32(p.gridH-1u)));\n let cell=gy*p.gridW+gx;\n let prev=atomicExchange(&heads[cell],((gen[0]&4095u)<<20u)|i);\n next[i]=select(NONE,prev&1048575u,prev!=NONE&&prev>>20u==(gen[0]&4095u));\n}\nfn steer(s0:Agent,i:u32)->Agent{\n var s=route_goal(s0);let pos=vec2<f32>(s.v[0],s.v[1]);var goal=vec2<f32>(s.v[12],s.v[13]);\n if(s.v[30]>0.5){goal=vec2<f32>(s.v[28],s.v[29]);}\n let delta=goal-pos;let dd=max(1.0,length(delta));let direction=delta/dd;\n let fighter=s.v[20]>0.5;let small=s.v[21]>0.5;let battle=s.v[22]>0.5;let cruise=s.v[14];\n var desired=cruise*select(1.0,1.08,fighter&&battle);\n if(s.v[15]>0.5&&s.v[30]<0.5){desired=min(desired,sqrt(max(0.0,2.0*s.v[8]*(0.18+0.82*s.v[10])*(dd-9.0))));}\n var v=direction*desired;var sep=vec2<f32>(0);var coh=vec2<f32>(0);var avg=vec2<f32>(0);var n=0u;\n let near=select(s.v[4]+p.maxR+190.0,select(265.0,220.0,fighter),small);\n let x0=i32(clamp(floor((pos.x-near)/p.cell),0.0,f32(p.gridW-1u)));let x1=i32(clamp(floor((pos.x+near)/p.cell),0.0,f32(p.gridW-1u)));\n let y0=i32(clamp(floor((pos.y-near)/p.cell),0.0,f32(p.gridH-1u)));let y1=i32(clamp(floor((pos.y+near)/p.cell),0.0,f32(p.gridH-1u)));\n for(var gy=y0;gy<=y1;gy++){for(var gx=x0;gx<=x1;gx++){\n  var j=cell_head(u32(gy)*p.gridW+u32(gx));var visited=0u;\n  loop {if(j==NONE||visited>=p.n){break;}visited++;let o=src[j];let advance=next[j];\n   if(j!=i&&o.v[17]>0.5&&o.v[76]<0.5){\n    let diff=pos-vec2<f32>(o.v[0],o.v[1]);let d2=dot(diff,diff);\n    let padding=select(select(24.0,50.0,small&&battle),select(26.0,70.0,battle),fighter);let safe=s.v[4]+o.v[4]+padding;\n    if(d2<safe*safe){let od=max(0.1,sqrt(d2));sep+=diff/od*((safe-od)/safe);}\n    let rv=vec2<f32>(s.v[2]-o.v[2],s.v[3]-o.v[3]);let rv2=dot(rv,rv);\n    if(rv2>1.0&&d2<(safe+180.0)*(safe+180.0)){\n     let tau=clamp(-dot(diff,rv)/rv2,0.0,2.3);let projected=diff+rv*tau;let d22=dot(projected,projected);\n     if(tau>0.08&&d22<safe*safe){let close=max(1.0,sqrt(d22));let f=(1.0-min(1.0,close/safe))*select(0.45,0.60,fighter);var normal=vec2<f32>(-direction.y,direction.x);if(close>1.0){normal=projected/close;}sep+=normal*f;}\n    }\n    if(fighter&&battle&&o.v[19]!=s.v[19]&&o.v[4]>=20.0&&d2<(o.v[4]+170.0)*(o.v[4]+170.0)){\n     let od=max(1.0,sqrt(d2));sep+=diff/od*((1.0-min(1.0,(od-o.v[4])/170.0))*0.55*s.v[75]);\n    }\n    if(small&&s.v[77]==o.v[77]&&s.v[24]>0.0&&s.v[24]==o.v[24]&&d2<57600.0&&n<20u){coh+=vec2<f32>(o.v[40],o.v[41]);avg+=vec2<f32>(o.v[42],o.v[43]);n++;}\n   }\n   j=advance;\n  }\n }}\n if(small&&n>0u&&s.v[25]<0.5){let w=select(1.0,select(0.14,0.06,fighter),battle);v+=(coh/f32(n)-pos)*0.45*w+(avg/f32(n)-vec2<f32>(s.v[2],s.v[3]))*select(0.48,0.58,fighter)*w;}\n v+=sep*cruise*select(1.75,2.15,fighter);\n for(var j=0u;j<p.rocks;j++){\n  let o=rocks[j];let query=s.v[4]+230.0;if(o.x+o.z<pos.x-query||o.x-o.z>pos.x+query||o.y+o.z<pos.y-query||o.y-o.z>pos.y+query){continue;}\n  let diff=pos-o.xy;let rr=max(1.0,length(diff));let pad=select(65.0,80.0,fighter);let safe=s.v[4]+o.z+pad;\n  if(rr<safe){v+=diff/rr*cruise*((safe-rr)/pad)*select(2.0,2.8,fighter);}\n }\n if(fighter&&s.v[23]>0.5&&s.v[25]<0.5){let d=vec2<f32>(s.v[12],s.v[13])-pos;let ll=length(d);var dir=vec2<f32>(1,0);if(ll>1e-8){dir=d/ll;}v+=dir*cruise*0.12;}\n let sp=length(v);let maximum=cruise*select(1.0,1.08,fighter&&battle);if(sp>maximum&&sp>0.0){v*=maximum/sp;}\n s.v[33]=v.x;s.v[34]=v.y;s.v[35]=1.0;return s;\n}\nfn shield_update(s0:Agent)->Agent{\n var s=s0;if(s.v[44]<0.5||s.v[69]<0.5){return s;}let power=clamp(s.v[45],0.0,1.0);let focus=s.v[68];var sum=0.0;var lastHit=-1e20;\n for(var i=0u;i<4u;i++){let off=48u+i*4u;var online=s.v[64u+i];var energy=s.v[off];let cap=s.v[off+1u];let last=s.v[off+2u];let reboot=s.v[off+3u];\n  if(power<0.09){online=0.0;}else{\n   let mult=select(select(0.6,2.2,focus==f32(i)),1.0,focus<0.0);let rate=s.v[46]/4.0*mult*power*select(1.0,2.5,s.v[74]>0.0);\n   if(p.time-last>=s.v[47]&&p.time>=reboot&&energy<cap){energy=min(cap,energy+rate*p.dt);}\n   if(online<0.5&&p.time>=reboot&&energy>=cap*0.15){online=1.0;}\n  }\n  s.v[off]=energy;s.v[64u+i]=online;sum+=energy;lastHit=max(lastHit,last);\n }\n s.v[70]=sum;s.v[71]=lastHit;return s;\n}\n@compute @workgroup_size(64) fn integrate(@builtin(global_invocation_id) gid:vec3<u32>){\n let i=gid.x;if(i>=p.n){return;}var s=shield_update(src[i]);s.v[73]=0.0;\n if(s.v[16]<0.5||s.v[17]<0.5){dst[i]=s;return;}\n let oldVel=vec2<f32>(s.v[2],s.v[3]);let hold=s.v[36]>0.5&&distance(vec2<f32>(s.v[0],s.v[1]),vec2<f32>(s.v[37],s.v[38]))<9.0&&length(oldVel)<0.5;\n if(hold){s.v[33]=0.0;s.v[34]=0.0;s.v[35]=1.0;}else if(s.v[32]>0.5||s.v[35]<0.5){s=steer(s,i);}\n var acceleration=vec2<f32>(s.v[33],s.v[34])-oldVel;let len=length(acceleration);let limit=s.v[8]*(0.18+0.82*s.v[10])*p.dt;\n if(len>limit&&len>0.0){acceleration*=limit/len;}let vel=oldVel+acceleration;\n s.v[2]=vel.x;s.v[3]=vel.y;s.v[26]=clamp(length(acceleration)/max(1e-8,limit),0.12,1.0);\n let oldAngle=s.v[6];s.v[7]*=exp(-p.dt*0.8*s.v[10]);s.v[6]+=s.v[7]*p.dt;\n if(length(vel)>0.3){let limitTurn=s.v[9]*(0.35+0.65*s.v[10])*p.dt;s.v[6]+=clamp(angle_delta(atan2(vel.y,vel.x),s.v[6]),-limitTurn,limitTurn);}\n s.v[39]=angle_delta(s.v[6],oldAngle)/p.dt;s=safe_move(s,vel*p.dt,true);dst[i]=s;\n}\n@compute @workgroup_size(64) fn collide(@builtin(global_invocation_id) gid:vec3<u32>){\n let i=gid.x;if(i>=p.n){return;}var s=src[i];if(s.v[17]<0.5){dst[i]=s;return;}\n let pos=vec2<f32>(s.v[0],s.v[1]);let vel=vec2<f32>(s.v[2],s.v[3]);let reach=s.v[4]+p.maxR+4.0;var shift=vec2<f32>(0);var impulse=vec2<f32>(0);var contacts=0.0;\n let x0=i32(clamp(floor((pos.x-reach)/p.cell),0.0,f32(p.gridW-1u)));let x1=i32(clamp(floor((pos.x+reach)/p.cell),0.0,f32(p.gridW-1u)));\n let y0=i32(clamp(floor((pos.y-reach)/p.cell),0.0,f32(p.gridH-1u)));let y1=i32(clamp(floor((pos.y+reach)/p.cell),0.0,f32(p.gridH-1u)));\n for(var gy=y0;gy<=y1;gy++){for(var gx=x0;gx<=x1;gx++){\n  var j=cell_head(u32(gy)*p.gridW+u32(gx));var visited=0u;\n  loop {if(j==NONE||visited>=p.n){break;}visited++;let advance=next[j];let o=src[j];\n   if(j!=i&&o.v[17]>0.5){var d=vec2<f32>(o.v[0],o.v[1])-pos;let minimum=s.v[4]+o.v[4]+1.2;let dd=dot(d,d);\n    if(dd<minimum*minimum){var lengthD=sqrt(dd);if(lengthD<1e-7){let lo=min(s.v[18],o.v[18]);let sign=select(-1.0,1.0,s.v[18]<o.v[18]);d=vec2<f32>(cos(lo*1.9),sin(lo*1.9))*sign;lengthD=1.0;}\n     let normal=d/lengthD;let wa=1.0/(max(0.001,s.v[5])*(0.25+0.75*s.v[11]));let wb=1.0/(max(0.001,o.v[5])*(0.25+0.75*o.v[11]));\n     let weight=wa/(wa+wb);shift-=normal*(minimum-lengthD)*0.985*weight;\n     let vn=dot(vec2<f32>(o.v[2],o.v[3])-vel,normal);if(vn<0.0){impulse+=vn*weight*normal;}\n     contacts+=1.0;\n    }\n   }j=advance;\n  }\n }}\n s=safe_move(s,shift,false);s.v[2]+=impulse.x;s.v[3]+=impulse.y;s.v[73]+=contacts;dst[i]=s;\n}\n";
const TOPOLOGY="// Exact six-neighbour BFS for the existing destructible voxel volumes.\n// One invocation per volume; jobs own disjoint storage slices. Deterministic\n// component order and queue order match the JavaScript reference implementation.\nstruct P { jobs:u32,total:u32,pad0:u32,pad1:u32 };\nstruct Job { nx:u32,ny:u32,nz:u32,offset:u32,n:u32,pad0:u32,pad1:u32,pad2:u32 };\n@group(0) @binding(0) var<uniform> p:P;\n@group(0) @binding(1) var<storage,read> jobs:array<Job>;\n@group(0) @binding(2) var<storage,read> material:array<u32>;\n@group(0) @binding(3) var<storage,read_write> result:array<u32>;\n@compute @workgroup_size(1) fn components(@builtin(global_invocation_id) gid:vec3<u32>){\n let j=gid.x;if(j>=p.jobs){return;}let job=jobs[j];let off=job.offset;let plane=job.nx*job.ny;\n var tail=0u;var component=0u;\n for(var start=0u;start<job.n;start++){\n  if(material[off+start]==0u||result[off+start]!=0u){continue;}\n  component++;var head=tail;result[off+start]=component;result[p.total+off+tail]=start;tail++;\n  loop {if(head>=tail){break;}let k=result[p.total+off+head];head++;\n   let z=k/plane;let rem=k-z*plane;let y=rem/job.nx;let x=rem-y*job.nx;\n   var neighbors:array<u32,6>;neighbors[0]=select(k,k-1u,x>0u);neighbors[1]=select(k,k+1u,x+1u<job.nx);\n   neighbors[2]=select(k,k-job.nx,y>0u);neighbors[3]=select(k,k+job.nx,y+1u<job.ny);\n   neighbors[4]=select(k,k-plane,z>0u);neighbors[5]=select(k,k+plane,z+1u<job.nz);\n   for(var q=0u;q<6u;q++){let n=neighbors[q];if(n!=k&&material[off+n]!=0u&&result[off+n]==0u){result[off+n]=component;result[p.total+off+tail]=n;tail++;}}\n  }\n }\n let info=2u*p.total+j*4u;result[info]=component;result[info+1u]=tail;\n}\n";
const VIEW_STRIDE=25;
const VIEW=Object.freeze({X:0,Y:1,VX:2,VY:3,ANGLE:4,SPIN:5,FLAME:6,ROUTEUNTIL:7,ROUTEX:8,ROUTEY:9,HASROUTE:10,SIDE:11,AIVX:12,AIVY:13,OMEGA:14,E0:15,E1:16,E2:17,E3:18,ON0:19,ON1:20,ON2:21,ON3:22,SHIELDSUM:23,ID:24});
const VIEW_SRC=Object.freeze({X:0,Y:1,VX:2,VY:3,ANGLE:6,SPIN:7,FLAME:26,ROUTEUNTIL:27,ROUTEX:28,ROUTEY:29,HASROUTE:30,SIDE:31,AIVX:33,AIVY:34,OMEGA:39,E0:48,E1:52,E2:56,E3:60,ON0:64,ON1:65,ON2:66,ON3:67,SHIELDSUM:70,ID:18});
const CONSUMERS=Object.freeze([{consumer:'applyComputeResult identity gate',fields:['ID']},{consumer:'applyComputeResult pose commit',fields:['X','Y','VX','VY']},{consumer:'applyComputeResult attitude commit',fields:['ANGLE','SPIN','OMEGA','FLAME']},{consumer:'applyComputeResult steering commit',fields:['AIVX','AIVY','SIDE','ROUTEX','ROUTEY','HASROUTE','ROUTEUNTIL']},{consumer:'applyComputeResult shield commit',fields:['E0','E1','E2','E3','ON0','ON1','ON2','ON3']},{consumer:'applyComputeResult finite validation',fields:['X','Y','VX','VY','ANGLE','SPIN','FLAME','ROUTEUNTIL','ROUTEX','ROUTEY','HASROUTE','SIDE','AIVX','AIVY','OMEGA','E0','E1','E2','E3','ON0','ON1','ON2','ON3','SHIELDSUM']},{consumer:'engine motion validation',fields:['X','Y','VX','VY','ANGLE','SPIN','FLAME','E0','E1','E2','E3','SHIELDSUM']},{consumer:'renderScene mass pose',fields:['X','Y','ANGLE','FLAME']},{consumer:'telemetry ring',fields:['ID','SHIELDSUM']}]);
const BRIDGE="// Voidfront bridge 1.0 - compact motion-view projection (VF-021).\n// Pure copy kernel: view[i*25+j] = final[i*96+SRC[j]]. No gameplay math runs\n// here, so the compact view is bit-exact with the full motion result of the\n// same dispatch by construction. Host consumer coverage is pinned in\n// window.VoidfrontCompute.CONSUMERS and gated by tools/regress_bridge.mjs.\n// Slot order: X Y VX VY ANGLE SPIN FLAME ROUTEUNTIL ROUTEX ROUTEY HASROUTE\n// SIDE AIVX AIVY OMEGA E0 E1 E2 E3 ON0 ON1 ON2 ON3 SHIELDSUM ID.\nstruct Agent { v:array<f32,96> };\nstruct P { n:u32, pad0:u32, pad1:u32, pad2:u32 };\n@group(0) @binding(0) var<uniform> p:P;\n@group(0) @binding(1) var<storage,read> src:array<Agent>;\n@group(0) @binding(2) var<storage,read_write> dst:array<f32>;\n@compute @workgroup_size(64) fn project_view(@builtin(global_invocation_id) gid:vec3<u32>) {\n let i=gid.x;\n if(i>=p.n){return;}\n let s=src[i];\n let o=i*25u;\n dst[o+0u]=s.v[0u];\n dst[o+1u]=s.v[1u];\n dst[o+2u]=s.v[2u];\n dst[o+3u]=s.v[3u];\n dst[o+4u]=s.v[6u];\n dst[o+5u]=s.v[7u];\n dst[o+6u]=s.v[26u];\n dst[o+7u]=s.v[27u];\n dst[o+8u]=s.v[28u];\n dst[o+9u]=s.v[29u];\n dst[o+10u]=s.v[30u];\n dst[o+11u]=s.v[31u];\n dst[o+12u]=s.v[33u];\n dst[o+13u]=s.v[34u];\n dst[o+14u]=s.v[39u];\n dst[o+15u]=s.v[48u];\n dst[o+16u]=s.v[52u];\n dst[o+17u]=s.v[56u];\n dst[o+18u]=s.v[60u];\n dst[o+19u]=s.v[64u];\n dst[o+20u]=s.v[65u];\n dst[o+21u]=s.v[66u];\n dst[o+22u]=s.v[67u];\n dst[o+23u]=s.v[70u];\n dst[o+24u]=s.v[18u];\n}";
const STRIDE=96,DT=1/60;
const VALIDATE_FIELDS=Object.freeze([0,1,2,3,6,7,26,33,34,39,48,52,56,60,70]);
const VALIDATE_EVERY=16;
const F=Object.freeze({X:0,Y:1,VX:2,VY:3,R:4,MASS:5,ANGLE:6,SPIN:7,ACC:8,TURN:9,ENGINE:10,STRUCTURE:11,GX:12,GY:13,CRUISE:14,STOP:15,MOVE:16,LIVE:17,ID:18,TEAM:19,FIGHTER:20,SMALL:21,BATTLE:22,TARGET:23,GROUP:24,RETREAT:25,FLAME:26,ROUTEUNTIL:27,ROUTEX:28,ROUTEY:29,HASROUTE:30,SIDE:31,DUE:32,AIVX:33,AIVY:34,HASAI:35,HOLD:36,HOLDX:37,HOLDY:38,OMEGA:39,PX:40,PY:41,PVX:42,PVY:43,SHIELD:44,POWER:45,REGEN:46,DELAY:47,BANKS:48,ONLINE:64,FOCUS:68,SHIELD_ELIGIBLE:69,SHIELDSUM:70,LASTHIT:71,FEDMOD:74,SEPBIAS:75,CONTACTS:73,SYSTEM:77,WARP:76});
const nextPow=n=>{let p=256;while(p<n)p*=2;return p;};
let __gpuContextSeq=0;
// VF-010: GpuContext owns adapter/device negotiation, feature requests, the
// device-lost forwarding list, and lifecycle. Engines may borrow a context
// (injected via create()) or own one created internally. dispose() on an
// engine releases that engine's resources only; the borrowed device is never
// destroyed — only the owning context destroys it.
class GpuContext{
 constructor(adapter,device,opts={}){
  this.adapter=adapter;this.device=device;
  this.label=opts.label||'Voidfront device';
  this.powerPreference=opts.powerPreference||'high-performance';
  this.owned=opts.owned!==false;this.disposed=false;this.id=++__gpuContextSeq;
  this._listeners=new Set();
  const lost=(device&&device.lost)?device.lost:Promise.resolve({reason:'unknown'});
  this.lost=lost.then(info=>{if(!this.disposed){for(const fn of Array.from(this._listeners)){try{fn(info);}catch{}}}return info;});
 }
 static async create(gpu,opts={}){
  if(!gpu)throw new Error('WebGPU API is unavailable.');
  const powerPreference=opts.powerPreference||'high-performance',label=opts.label||'Voidfront device';
  const adapter=await gpu.requestAdapter({powerPreference});
  if(!adapter)throw new Error('No compatible WebGPU adapter.');
  const device=await adapter.requestDevice({label});
  return new GpuContext(adapter,device,{label,powerPreference,owned:true});
 }
 onLost(fn){if(typeof fn!=='function')return ()=>{};this._listeners.add(fn);return ()=>{this._listeners.delete(fn);};}
 // Test/hook injection path: drops the underlying device so the owners'
 // device-lost handlers run their normal fallback exactly once.
 loseDevice(){if(this.disposed)return;try{this.device.destroy();}catch{}}
 dispose(){if(this.disposed)return;this.disposed=true;this._listeners.clear();if(this.owned){try{this.device.destroy();}catch{}}}
}
function isGpuContext(o){return !!o&&typeof o==='object'&&(o instanceof GpuContext||(o.device&&o.adapter&&typeof o.dispose==='function'&&typeof o.onLost==='function'&&typeof o.loseDevice==='function'));}
class ComputeEngine{
 constructor(device,adapter,ctx=null){this.device=device;this.adapter=adapter;this._ctx=ctx||null;this._ownsDevice=!ctx;this.ready=false;this.disposed=false;this.busy=false;this.buffers=[];this.motionCapacity=0;this.rockCapacity=0;this.topologyCapacity=0;this.cellCapacity=0;this.jobCapacity=0;this.selfTests=[];this.errors=[];this.metrics={motionDispatches:0,topologyDispatches:0,actors:0,readbackMs:0,dispatchMs:0,motionSubmitMs:0,motionWaitMs:0,topologySubmitMs:0,topologyWaitMs:0,bufferMiB:0,topologyCells:0};this.onLost=null;this.onError=null;this._motionCount=0;this._paramsBuf=null;this._paramsU32=null;this._paramsF32=null;this._rockRev=-1;this._rockLen=-1;this.rockUploads=0;this.rockUploadBytes=0;}
 // VF-010 compat factory: create(gpu) keeps the legacy owned-device path;
 // create(ctx) or create(gpu, ctx) borrows the injected context and never
 // destroys its device on dispose().
 static async create(gpuOrCtx,maybeCtx){
  const borrowed=isGpuContext(maybeCtx)?maybeCtx:(isGpuContext(gpuOrCtx)?gpuOrCtx:null);
  if(borrowed){const e=new ComputeEngine(borrowed.device,borrowed.adapter,borrowed);e._ownsDevice=false;
   try{await e.init();await e.selfTest();e.ready=true;return e;}catch(err){e.dispose();throw err;}}
  const gpu=gpuOrCtx;
  if(!gpu)throw new Error('WebGPU API is unavailable.');
  const ctx=await GpuContext.create(gpu,{label:'Voidfront compute device'});const e=new ComputeEngine(ctx.device,ctx.adapter,ctx);e._ownsDevice=true;
  try{await e.init();await e.selfTest();e.ready=true;return e;}catch(err){e.dispose();throw err;}
 }
 async shader(code,label){
  const module=this.device.createShaderModule({code,label});
  if(module.getCompilationInfo){const info=await module.getCompilationInfo();const errors=info.messages.filter(m=>m.type==='error');if(errors.length)throw new Error(label+': '+errors.map(m=>'line '+m.lineNum+': '+m.message).join('; '));}
  return module;
 }
 async init(){
  const d=this.device;d.lost.then(info=>{if(this.disposed)return;this.ready=false;this.errors.push('Device lost: '+(info.message||info.reason));this.onLost?.(info);});
  d.addEventListener('uncapturederror',ev=>{ev.preventDefault();if(this.disposed)return;this.errors.push(ev.error?.message||'GPU validation error');this.ready=false;this.onError?.(ev.error);});
  d.pushErrorScope('validation');
  try{
   this.motionLayout=d.createBindGroupLayout({label:'Motion resources',entries:[
    {binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:'uniform',minBindingSize:64}},
    {binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:'read-only-storage'}},
    {binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:'storage'}},
    {binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:'read-only-storage'}},
    {binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:'storage'}},
    {binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:'storage'}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:'storage'}}]});
   const layout=d.createPipelineLayout({bindGroupLayouts:[this.motionLayout]});const module=await this.shader(MOTION,'Swarm motion WGSL');this.motionPipelines={};
   for(const name of ['tick_gen','clear_grid','build_grid','integrate','collide'])this.motionPipelines[name]=await d.createComputePipelineAsync({label:'Voidfront '+name,layout,compute:{module,entryPoint:name}});
   this.topologyLayout=d.createBindGroupLayout({label:'Topology resources',entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:'uniform',minBindingSize:16}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:'read-only-storage'}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:'read-only-storage'}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:'storage'}}]});
   const topologyModule=await this.shader(TOPOLOGY,'Voxel topology WGSL');this.topologyPipeline=await d.createComputePipelineAsync({label:'Deterministic voxel components',layout:d.createPipelineLayout({bindGroupLayouts:[this.topologyLayout]}),compute:{module:topologyModule,entryPoint:'components'}});
this.bridgeLayout=d.createBindGroupLayout({label:'Bridge resources',entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:'uniform',minBindingSize:16}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:'read-only-storage'}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:'storage'}}]});
const bridgeModule=await this.shader(BRIDGE,'Motion view WGSL');this.bridgePipeline=await d.createComputePipelineAsync({label:'Voidfront project_view',layout:d.createPipelineLayout({bindGroupLayouts:[this.bridgeLayout]}),compute:{module:bridgeModule,entryPoint:'project_view'}});
  }finally{const error=await d.popErrorScope();if(error)throw new Error(error.message);}
 }
 buffer(size,usage,label){
  size=Math.max(16,Math.ceil(size/4)*4);if(size>this.device.limits.maxBufferSize)throw new Error(label+' exceeds this adapter’s buffer limit.');
  const b=this.device.createBuffer({label,size,usage});this.buffers.push(b);return b;
 }
 destroyBuffer(b){if(!b)return;try{b.destroy();}catch{}const i=this.buffers.indexOf(b);if(i>=0)this.buffers.splice(i,1);}
 memory(){this.metrics.bufferMiB=Number((this.buffers.reduce((s,b)=>s+b.size,0)/1048576).toFixed(2));}
 ensureMotion(n,r,cells){
  const needed=nextPow(n*STRIDE*4),rockNeeded=nextPow(Math.max(1,r)*16),headNeeded=nextPow(cells*4),nextNeeded=nextPow(Math.ceil(needed/(STRIDE*4))*4);
  const max=this.device.limits.maxStorageBufferBindingSize;
  if([needed,rockNeeded,headNeeded,nextNeeded].some(s=>s>max))throw new Error('Fleet exceeds this adapter’s storage-buffer limit; all actors remain in compatibility mode.');
  let dirty=false;
  if(needed>this.motionCapacity){for(const b of [this.a,this.b,this.readback,this.next])this.destroyBuffer(b);this.a=this.buffer(needed,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC,'Fleet A');this.b=this.buffer(needed,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC,'Fleet B');this.readback=this.buffer(needed,GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST,'Fleet readback');this.next=this.buffer(nextNeeded,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,'Linked-cell next');this.motionCapacity=needed;dirty=true;}
  if(rockNeeded>this.rockCapacity){this.destroyBuffer(this.rockBuffer);this.rockBuffer=this.buffer(rockNeeded,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,'Static obstacles');this.rockCapacity=rockNeeded;dirty=true;}
  if(headNeeded>this.cellCapacity){this.destroyBuffer(this.heads);this.heads=this.buffer(headNeeded,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,'Linked-cell heads');this.cellCapacity=headNeeded;this._needsGridClear=true;dirty=true;}
  if(!this.gen){this.gen=this.buffer(16,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,'Grid generation');dirty=true;}
if(needed>(this.stageCapacity|0)){this.destroyBuffer(this.stage);this.stage=this.buffer(needed,GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST,'Fleet upload staging');this.stageCapacity=needed;}
  if(!this.params){this.params=this.buffer(64,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,'Motion parameters');dirty=true;}
  if(dirty){this.bindings=[this.makeMotionBinding(this.a,this.b),this.makeMotionBinding(this.b,this.a)];this.memory();}
this.ensureView(n);
 }
 makeMotionBinding(input,output){return this.device.createBindGroup({layout:this.motionLayout,entries:[{binding:0,resource:{buffer:this.params}},{binding:1,resource:{buffer:input}},{binding:2,resource:{buffer:output}},{binding:3,resource:{buffer:this.rockBuffer}},{binding:4,resource:{buffer:this.heads}},{binding:5,resource:{buffer:this.next}},{binding:6,resource:{buffer:this.gen}}]});}
 dispatch(encoder,pipeline,binding,groups){const pass=encoder.beginComputePass();pass.setPipeline(pipeline);pass.setBindGroup(0,binding);pass.dispatchWorkgroups(groups);pass.end();}
 async read(buffer,size,Type=Float32Array){
  const begin=performance.now();let timer;/* readbackMs (kept, unchanged): duration of this read() await = mapAsync resolution + copy out of the mapped range + unmap. Timed inside read(), so it reflects whichever caller ran last; the call-site motionWaitMs/topologyWaitMs wrap the same await (call overhead aside). NOT pure GPU execution time; while the range is mapped this buffer cannot be used by GPU commands until unmap(). */
  try{await Promise.race([buffer.mapAsync(GPUMapMode.READ,0,size),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('GPU readback timed out; the CPU reference can finish the step.')),15000);})]);const copy=new Type(buffer.getMappedRange(0,size).slice(0));buffer.unmap();this.metrics.readbackMs=performance.now()-begin;return copy;}
  catch(e){try{buffer.unmap();}catch{}throw e;}finally{clearTimeout(timer);}
 }
 async motion(data,obstacles,{time=0,width=72000,height=42000,maxRadius=248,collisionPasses=3,rockRevision=-1}={}){
  if(this.disposed)throw new Error('Compute device has been disposed.');if(this.busy)throw new Error('Overlapping compute submissions are not allowed.');
  const n=data.length/STRIDE,r=obstacles.length/4;if(!Number.isInteger(n)||!Number.isInteger(r))throw new Error('Invalid packed scene shape.');if(!n)return data.slice();
  this.busy=true;const begin=performance.now();
  try{
   const cell=220,gw=Math.ceil(width/cell),gh=Math.ceil(height/cell),cells=gw*gh;this.ensureMotion(n,r,cells);
   const bytes=n*STRIDE*4;if(!this._paramsBuf){this._paramsBuf=new ArrayBuffer(64);this._paramsU32=new Uint32Array(this._paramsBuf);this._paramsF32=new Float32Array(this._paramsBuf);}const params=this._paramsBuf,u=this._paramsU32,f=this._paramsF32;u[0]=n;u[1]=r;u[2]=cells;u[3]=gw;u[4]=gh;f[5]=cell;f[6]=DT;f[7]=time;f[8]=width;f[9]=height;f[10]=maxRadius;
   const d=this.device;let rockBytes=0;const up=this.uploadSparse(this.stage,data,bytes);d.queue.writeBuffer(this.params,0,params);if(obstacles.length&&(rockRevision!==this._rockRev||obstacles.length!==this._rockLen)){d.queue.writeBuffer(this.rockBuffer,0,obstacles);this._rockRev=rockRevision;this._rockLen=obstacles.length;this.rockUploads++;this.rockUploadBytes+=obstacles.byteLength;rockBytes=obstacles.byteLength;}
this.bump('motionUploadBytes',up.bytes+64+rockBytes);this.bump('motionUploadSaved',up.saved);
   const submitBegin=performance.now();const enc=d.createCommandEncoder({label:'Voidfront fixed-step compute'});let index=0;enc.copyBufferToBuffer(this.stage,0,this.a,0,bytes);
   // Heads are generation-stamped: rebuild = one tick kernel + one insertion per
   // actor. The full clear only runs once per 4096-rebuild generation cycle, when
   // the stamp space wraps and stale entries could alias. Fresh head buffers also
   // need a clear: their initial zeros are valid actor-0 heads at stamp zero.
   // One pass per dispatch is
   // required — dispatches inside a pass may run concurrently, and this pipeline is
   // a strict dependency chain (tick_gen -> build_grid -> integrate -> collide).
   const rebuild=()=>{const bg=this.bindings[index],g=this._gridRebuilds=(this._gridRebuilds|0)+1;if(this._needsGridClear||g%4096===1){this.dispatch(enc,this.motionPipelines.clear_grid,bg,Math.ceil(cells/128));this._needsGridClear=false;}this.dispatch(enc,this.motionPipelines.tick_gen,bg,1);this.dispatch(enc,this.motionPipelines.build_grid,bg,Math.ceil(n/128));};
   rebuild();this.dispatch(enc,this.motionPipelines.integrate,this.bindings[index],Math.ceil(n/64));index=1-index;
   for(let k=0;k<collisionPasses;k++){rebuild();this.dispatch(enc,this.motionPipelines.collide,this.bindings[index],Math.ceil(n/64));index=1-index;}
   enc.copyBufferToBuffer(index===0?this.a:this.b,0,this.readback,0,bytes);d.queue.submit([enc.finish()]);this.metrics.motionSubmitMs=performance.now()-submitBegin; // motionSubmitMs: first encode -> queue.submit return; CPU encode+enqueue only, not GPU execution
   const waitBegin=performance.now();const out=await this.read(this.readback,bytes);this.metrics.motionWaitMs=performance.now()-waitBegin;
this._finalBuf=index===0?this.a:this.b;this._finalIsA=index===0;this._finalN=n;this.bump('motionReadbackBytes',bytes);{const lm={mode:'full',actors:n,uploadBytes:up.bytes+64+rockBytes,readbackBytes:bytes,savedBytes:up.saved};this.lastMotion=lm;this.pushTelemetry(lm);} // motionWaitMs: await for readback results (queue drain/GPU work + GPU copy + mapAsync resolve + host copy + unmap); not pure GPU time
   // Validate before touching ANY live game state. Full scan every Nth dispatch; ID spot-check otherwise.
   this._motionCount=(this._motionCount|0)+1;
   if(this._motionCount%VALIDATE_EVERY===1){for(let i=0;i<n;i++){const at=i*STRIDE;for(const k of VALIDATE_FIELDS)if(!Number.isFinite(out[at+k]))throw new Error('Non-finite GPU output for actor '+i+'.');if(out[at+F.ID]!==data[at+F.ID])throw new Error('GPU output actor mapping mismatch.');}}
   else{if(out[F.ID]!==data[F.ID])throw new Error('GPU output actor mapping mismatch.');if(n>1){const at=(n-1)*STRIDE;if(out[at+F.ID]!==data[at+F.ID])throw new Error('GPU output actor mapping mismatch.');}}
   // dispatchMs (kept, unchanged meaning): total motion() wall time from before ensureMotion/upload through encode, submit, readback await and validation. NOT a pure shader timer; see motionSubmitMs/motionWaitMs for the split.
   this.metrics.motionDispatches++;this.metrics.actors=n;this.metrics.dispatchMs=performance.now()-begin;return out;
  }finally{this.busy=false;}
 }
 // VF-021/VF-022 engine bridge methods — insert as a block after motion()'s
// closing brace (before ensureTopology). All additive; existing paths untouched.
bump(name,by){this.metrics[name]=(this.metrics[name]|0)+by;}
pushTelemetry(lm){try{if(!this.telemetry)this.telemetry=[];this.telemetry.push({tick:this._motionCount|0,mode:lm.mode,actors:lm.actors,upload:lm.uploadBytes,readback:lm.readbackBytes,saved:lm.savedBytes});if(this.telemetry.length>16)this.telemetry.splice(0,this.telemetry.length-16);}catch{}}
// Dirty upload into the staging buffer, which is NEVER a compute target:
// the motion buffers are ping-ponged (the final pass writes `a` when the
// pass count is odd), so diffing a new input against the previous input
// would leave stale output floats in place. The staging image always equals
// the last uploaded input exactly, making the diff exact; a device-local
// copy moves it into `a` before dispatch. Buffer identity keys the snapshot,
// so post-realloc fresh buffers always take the full path.
uploadSparse(dst,data,bytes){
 const floats=bytes/4;
 if(this._upBuf!==dst||!this._lastUp||(this._lastUpLen|0)<floats){
  this.device.queue.writeBuffer(dst,0,data.subarray(0,floats));
  if(!this._lastUp||this._lastUp.length<floats)this._lastUp=new Float32Array(Math.max(floats,256));
  this._lastUp.set(data.subarray(0,floats));this._lastUpLen=floats;this._upBuf=dst;
  return {bytes,saved:0};
 }
 const prev=this._lastUp,GAP=64;let start=-1,last=-1,wrote=0;
 const flush=(a,b)=>{this.device.queue.writeBuffer(dst,a*4,data.subarray(a,b));wrote+=(b-a)*4;prev.set(data.subarray(a,b),a);};
 for(let i=0;i<floats;i++){if(data[i]!==prev[i]){if(start<0)start=i;last=i;}else if(start>=0&&i-last>GAP){flush(start,last+1);start=-1;}}
 if(start>=0)flush(start,last+1);
 return {bytes:wrote,saved:bytes-wrote};
}
// Persistent compact view buffers (kept across ticks; grown, never shrunk).
ensureView(n){
 const need=nextPow(Math.max(1,n)*VIEW_STRIDE*4);
 if((this.viewCapacity|0)<need){this.destroyBuffer(this.view);this.destroyBuffer(this.viewRead);this.view=this.buffer(need,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC,'Motion view');this.viewRead=this.buffer(need,GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST,'Motion view readback');this.viewCapacity=need;}
 if(!this.viewParams)this.viewParams=this.buffer(16,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,'View parameters');
 if(!this.a||!this.view)throw new Error('Bridge view used before motion buffers exist.');
 if(!this.viewBindings||this._vbA!==this.a||this._vbB!==this.b||this._vbV!==this.view){this.viewBindings=[this.makeViewBinding(this.a),this.makeViewBinding(this.b)];this._vbA=this.a;this._vbB=this.b;this._vbV=this.view;this.memory();}
}
makeViewBinding(input){return this.device.createBindGroup({layout:this.bridgeLayout,entries:[{binding:0,resource:{buffer:this.viewParams}},{binding:1,resource:{buffer:input}},{binding:2,resource:{buffer:this.view}}]});}
// Compact motion: identical passes to motion(), then project_view compacts
// the final resident buffer to n*25 floats and only those are read back.
// Validation mirrors motion()'s policy (full ID scan every 16th dispatch).
async motionCompact(data,obstacles,{time=0,width=72000,height=42000,maxRadius=248,collisionPasses=3,rockRevision=-1}={}){
 if(this.disposed)throw new Error('Compute device has been disposed.');if(this.busy)throw new Error('Overlapping compute submissions are not allowed.');
 const n=data.length/STRIDE,r=obstacles.length/4;if(!Number.isInteger(n)||!Number.isInteger(r))throw new Error('Invalid packed scene shape.');if(!n)return new Float32Array(0);
 this.busy=true;const begin=performance.now();
 try{
  const cell=220,gw=Math.ceil(width/cell),gh=Math.ceil(height/cell),cells=gw*gh;this.ensureMotion(n,r,cells);
  const bytes=n*STRIDE*4;if(!this._paramsBuf){this._paramsBuf=new ArrayBuffer(64);this._paramsU32=new Uint32Array(this._paramsBuf);this._paramsF32=new Float32Array(this._paramsBuf);}const params=this._paramsBuf,u=this._paramsU32,f=this._paramsF32;u[0]=n;u[1]=r;u[2]=cells;u[3]=gw;u[4]=gh;f[5]=cell;f[6]=DT;f[7]=time;f[8]=width;f[9]=height;f[10]=maxRadius;
  const d=this.device;let rockBytes=0;const up=this.uploadSparse(this.stage,data,bytes);d.queue.writeBuffer(this.params,0,params);if(obstacles.length&&(rockRevision!==this._rockRev||obstacles.length!==this._rockLen)){d.queue.writeBuffer(this.rockBuffer,0,obstacles);this._rockRev=rockRevision;this._rockLen=obstacles.length;this.rockUploads++;this.rockUploadBytes+=obstacles.byteLength;rockBytes=obstacles.byteLength;}
  this.bump('motionUploadBytes',up.bytes+64+rockBytes);this.bump('motionUploadSaved',up.saved);
  const submitBegin=performance.now();const enc=d.createCommandEncoder({label:'Voidfront fixed-step compute (compact)'});let index=0;enc.copyBufferToBuffer(this.stage,0,this.a,0,bytes);
  // Same strict dependency chain as motion(): tick_gen -> build_grid ->
  // integrate -> collide, one pass per dispatch (dispatches inside a pass may
  // run concurrently). Heads stay generation-stamped; the full clear runs once
  // per 4096-rebuild generation cycle, and whenever the head buffer is allocated.
  const rebuild=()=>{const bg=this.bindings[index],g=this._gridRebuilds=(this._gridRebuilds|0)+1;if(this._needsGridClear||g%4096===1){this.dispatch(enc,this.motionPipelines.clear_grid,bg,Math.ceil(cells/128));this._needsGridClear=false;}this.dispatch(enc,this.motionPipelines.tick_gen,bg,1);this.dispatch(enc,this.motionPipelines.build_grid,bg,Math.ceil(n/128));};
  rebuild();this.dispatch(enc,this.motionPipelines.integrate,this.bindings[index],Math.ceil(n/64));index=1-index;
  for(let k=0;k<collisionPasses;k++){rebuild();this.dispatch(enc,this.motionPipelines.collide,this.bindings[index],Math.ceil(n/64));index=1-index;}
  const finalIsA=index===0;this._finalBuf=finalIsA?this.a:this.b;this._finalIsA=finalIsA;this._finalN=n;
  const viewBytes=n*VIEW_STRIDE*4;d.queue.writeBuffer(this.viewParams,0,new Uint32Array([n,0,0,0]));this.dispatch(enc,this.bridgePipeline,this.viewBindings[finalIsA?0:1],Math.ceil(n/64));enc.copyBufferToBuffer(this.view,0,this.viewRead,0,viewBytes);d.queue.submit([enc.finish()]);this.metrics.motionSubmitMs=performance.now()-submitBegin; // motionSubmitMs: encode -> submit return; CPU-side only
  const waitBegin=performance.now();const out=await this.read(this.viewRead,viewBytes);this.metrics.motionWaitMs=performance.now()-waitBegin; // motionWaitMs: readback await; not pure GPU time
  this.bump('motionReadbackBytes',viewBytes);
  this._motionCount=(this._motionCount|0)+1;
  if(this._motionCount%VALIDATE_EVERY===1){for(let i=0;i<n;i++){const at=i*STRIDE,k=i*VIEW_STRIDE;for(let j=0;j<VIEW_STRIDE-1;j++)if(!Number.isFinite(out[k+j]))throw new Error('Non-finite GPU output for actor '+i+'.');if(out[k+VIEW.ID]!==data[at+F.ID])throw new Error('GPU output actor mapping mismatch.');}}
  else{if(out[VIEW.ID]!==data[F.ID])throw new Error('GPU output actor mapping mismatch.');if(n>1){const k=(n-1)*VIEW_STRIDE,at=(n-1)*STRIDE;if(out[k+VIEW.ID]!==data[at+F.ID])throw new Error('GPU output actor mapping mismatch.');}}
  this.bump('compactTicks',1);this.metrics.motionDispatches++;this.metrics.actors=n;this.metrics.dispatchMs=performance.now()-begin;return out;
 }finally{this.busy=false;}
}
// Re-project the resident last-final buffer without re-simulating. Used by
// verifyCompact (exact parity proof) and telemetry sampling.
async projectLastView(n){
 if(this.disposed)throw new Error('Compute device has been disposed.');if(this.busy)throw new Error('Overlapping compute submissions are not allowed.');
 if(!this._finalBuf||(this._finalN|0)!==n)throw new Error('No resident motion result for '+n+' actors to project.');
 this.busy=true;
 try{
  this.ensureView(n);
  const viewBytes=n*VIEW_STRIDE*4;this.device.queue.writeBuffer(this.viewParams,0,new Uint32Array([n,0,0,0]));
  const enc=this.device.createCommandEncoder({label:'Voidfront bridge re-projection'});this.dispatch(enc,this.bridgePipeline,this.viewBindings[this._finalIsA?0:1],Math.ceil(n/64));enc.copyBufferToBuffer(this.view,0,this.viewRead,0,viewBytes);this.device.queue.submit([enc.finish()]);
  return await this.read(this.viewRead,viewBytes);
 }finally{this.busy=false;}
}
// Deterministic synthetic fleet for bridge parity checks: shield-ineligible
// (time-independent), moving, with goals. No live game state is touched.
bridgeFixture(count){
 const n=Math.max(1,count|0),data=new Float32Array(n*STRIDE);
 for(let i=0;i<n;i++){
  const o=i*STRIDE,x=1000+(i%8)*120,y=1000+Math.floor(i/8)*120;
  data[o]=x;data[o+1]=y;data[o+2]=0;data[o+3]=0;data[o+4]=7;data[o+5]=1;data[o+6]=0;data[o+7]=0;data[o+8]=62;data[o+9]=3.7;data[o+10]=1;data[o+11]=1;data[o+12]=x+500;data[o+13]=y;data[o+14]=100;data[o+16]=1;data[o+17]=1;data[o+18]=i+1;data[o+19]=i%2;data[o+20]=1;data[o+21]=1;data[o+32]=1;data[o+35]=1;data[o+40]=x;data[o+41]=y;
 }
 return {data:data.subarray(0,n*STRIDE),rocks:new Float32Array(0),n};
}
// Full motion() followed by projection of the SAME resident buffers: the
// compact view must equal the extracted full fields bit-exactly.
async verifyCompact(data,obstacles,opts={}){
 const {time=0,width=72000,height=42000,maxRadius=248,collisionPasses=3}=opts;
 const n=data.length/STRIDE;
 const full=await this.motion(data,obstacles,{time,width,height,maxRadius,collisionPasses,rockRevision:-1});
 const view=await this.projectLastView(n);
 let mismatches=0;const at=[];
 for(let i=0;i<n;i++){
  const f=i*STRIDE,k=i*VIEW_STRIDE;
  for(const slot in VIEW_SRC){if(view[k+VIEW[slot]]!==full[f+VIEW_SRC[slot]]){mismatches++;if(at.length<8)at.push(i+':'+slot);}}
 }
 return {ok:mismatches===0,mismatches,at,fullBytes:full.length*4,viewBytes:view.length*4,uploadBytes:(this.lastMotion&&this.lastMotion.uploadBytes)|0,savedBytes:(this.lastMotion&&this.lastMotion.savedBytes)|0};
}
bridgeStatus(){return{viewStride:VIEW_STRIDE,slots:{...VIEW},src:{...VIEW_SRC},consumers:CONSUMERS.map(c=>({consumer:c.consumer,fields:c.fields.slice()})),fullBytesPerActor:STRIDE*4,viewBytesPerActor:VIEW_STRIDE*4,lastMotion:this.lastMotion?{...this.lastMotion}:null,telemetry:(this.telemetry||[]).slice()};}
ensureTopology(total,jobs){
  const storage=nextPow(total*4),output=nextPow((total*2+jobs*4)*4),desc=nextPow(jobs*32),max=this.device.limits.maxStorageBufferBindingSize;
  if(storage>max||output>max||desc>max)throw new Error('Voxel batch exceeds this adapter’s storage-buffer limit.');
  let dirty=false;
  if(storage>this.topologyCapacity||output>(this.topOut?.size||0)){for(const b of [this.topMat,this.topOut,this.topRead])this.destroyBuffer(b);this.topMat=this.buffer(storage,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,'Voxel occupancy');this.topOut=this.buffer(output,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC,'Voxel labels and BFS order');this.topRead=this.buffer(output,GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST,'Voxel readback');this.topologyCapacity=storage;dirty=true;}
  if(desc>this.jobCapacity){this.destroyBuffer(this.topJobs);this.topJobs=this.buffer(desc,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,'Voxel jobs');this.jobCapacity=desc;dirty=true;}
  if(!this.topParams){this.topParams=this.buffer(16,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,'Topology parameters');dirty=true;}
  if(dirty){this.topBind=this.device.createBindGroup({layout:this.topologyLayout,entries:[{binding:0,resource:{buffer:this.topParams}},{binding:1,resource:{buffer:this.topJobs}},{binding:2,resource:{buffer:this.topMat}},{binding:3,resource:{buffer:this.topOut}}]});this.memory();}
 }
 async components(volumes){
  if(!volumes.length)return[];if(this.disposed||this.busy)throw new Error('Compute device unavailable or busy.');this.busy=true;
  try{
   const total=volumes.reduce((n,v)=>n+v.mat.length,0);if(!total)return volumes.map(()=>[]);this.ensureTopology(total,volumes.length);
   const occupancy=new Uint32Array(total),descriptors=new Uint32Array(volumes.length*8);let offset=0;
   volumes.forEach((v,j)=>{if(v.nx*v.ny*v.nz!==v.mat.length)throw new Error('Invalid voxel job dimensions.');descriptors.set([v.nx,v.ny,v.nz,offset,v.mat.length,0,0,0],j*8);occupancy.set(v.mat,offset);offset+=v.mat.length;});
   const d=this.device;d.queue.writeBuffer(this.topParams,0,new Uint32Array([volumes.length,total,0,0]));d.queue.writeBuffer(this.topJobs,0,descriptors);d.queue.writeBuffer(this.topMat,0,occupancy);
   const submitBegin=performance.now();const enc=d.createCommandEncoder({label:'Voxel connectivity compute'}),size=(total*2+volumes.length*4)*4;enc.clearBuffer(this.topOut,0,size);this.dispatch(enc,this.topologyPipeline,this.topBind,volumes.length);enc.copyBufferToBuffer(this.topOut,0,this.topRead,0,size);d.queue.submit([enc.finish()]);this.metrics.topologySubmitMs=performance.now()-submitBegin; // topologySubmitMs: first encode -> queue.submit return; CPU encode+enqueue only
   const waitBegin=performance.now();const result=await this.read(this.topRead,size,Uint32Array);this.metrics.topologyWaitMs=performance.now()-waitBegin; // topologyWaitMs: await for readback results; not pure GPU time
   const output=[];
   for(let j=0;j<volumes.length;j++){const v=volumes[j],off=descriptors[j*8+3],meta=2*total+j*4,components=result[meta],count=result[meta+1];if(components>v.mat.length||count>v.mat.length)throw new Error('Invalid GPU topology counts.');const groups=Array.from({length:components},()=>[]),seen=new Uint8Array(v.mat.length);let actual=0;for(let i=0;i<v.mat.length;i++)if(v.mat[i])actual++;if(actual!==count)throw new Error('GPU topology lost occupied cells.');for(let i=0;i<count;i++){const cell=result[total+off+i],label=result[off+cell];if(cell>=v.mat.length||!v.mat[cell]||!label||label>components||seen[cell])throw new Error('GPU topology returned an invalid voxel.');seen[cell]=1;groups[label-1].push(cell);}output.push(groups);}
   this.metrics.topologyDispatches++;this.metrics.topologyCells=total;return output;
  }finally{this.busy=false;}
 }
 async selfTest(){
  const tests=[],check=(name,ok,detail)=>{tests.push({name,passed:!!ok,detail});if(!ok)throw new Error('GPU self-test failed: '+name+(detail?' ('+detail+')':''));};
  const agent=(x=1000,y=1000,id=1)=>{const a=new Float32Array(STRIDE);a[F.X]=a[F.PX]=x;a[F.Y]=a[F.PY]=y;a[F.R]=7;a[F.MASS]=1;a[F.ACC]=62;a[F.TURN]=3.7;a[F.ENGINE]=a[F.STRUCTURE]=1;a[F.GX]=x+1000;a[F.GY]=y;a[F.CRUISE]=100;a[F.MOVE]=a[F.LIVE]=a[F.FIGHTER]=a[F.SMALL]=a[F.DUE]=1;a[F.ID]=id;a[F.SIDE]=1;return a;};
  const close=(x,y,t=.005)=>Math.abs(x-y)<=t;
  let a=agent(),out=await this.motion(a,new Float32Array(),{time:10});check('Fixed-step free flight',close(out[F.X],1000+62/3600)&&close(out[F.VX],62/60)&&close(out[F.Y],1000),String(out[F.X]));
  a=agent();a[F.MOVE]=0;a[F.SHIELD]=a[F.SHIELD_ELIGIBLE]=1;a[F.POWER]=1;a[F.REGEN]=40;a[F.DELAY]=8;a[F.FOCUS]=0;for(let i=0;i<4;i++){const q=48+i*4;a[q]=90;a[q+1]=100;a[q+2]=-100;a[q+3]=0;a[64+i]=1;}out=await this.motion(a,new Float32Array(),{time:10});check('Four-bank energy-conserving recharge',close(out[48],90+22/60)&&close(out[52],90+6/60)&&close(out[70],360+40/60,.02));
  a[F.POWER]=.01;out=await this.motion(a,new Float32Array(),{time:10});check('Reactor disables shield banks',out[64]===0&&out[65]===0&&out[66]===0&&out[67]===0&&close(out[70],360));
  a=agent();a[F.ACC]=0;a[F.DUE]=0;a[F.HASAI]=1;a[F.VX]=a[F.AIVX]=6000;out=await this.motion(a,new Float32Array([1050,1000,20,0]),{time:10});check('Swept asteroid collision',out[F.X]>=1020&&out[F.X]<1024&&Math.abs(out[F.VX])<.1,String(out[F.X]));
  a=new Float32Array(STRIDE*2);let l=agent(1000,1000,1),r=agent(1010,1000,2);l[F.MOVE]=r[F.MOVE]=0;a.set(l);a.set(r,STRIDE);out=await this.motion(a,new Float32Array(),{time:10});check('Mass-balanced hull separation',out[STRIDE]-out[0]>15.1&&close(out[STRIDE]+out[0],2010,.03));
  a=new Float32Array(129*STRIDE);for(let i=0;i<129;i++)a.set(agent(1000+i*120,1000,i+1),i*STRIDE);out=await this.motion(a,new Float32Array(),{time:10});check('Dispatch tail / 129 actors',out[128*STRIDE+F.ID]===129&&close(out[128*STRIDE+F.VX],62/60));
  const cases=[{nx:4,ny:3,nz:2,mat:new Uint8Array([1,1,0,0,0,1,0,2,0,0,0,2,1,0,0,0,0,0,0,0,0,0,0,2])},{nx:3,ny:3,nz:1,mat:new Uint8Array(9)},{nx:1,ny:1,nz:1,mat:new Uint8Array([1])}];const connected=await this.components(cases);for(let j=0;j<cases.length;j++){const expected=referenceComponents(cases[j]);check('Voxel BFS parity '+(j+1),JSON.stringify(connected[j])===JSON.stringify(expected));}
  this.selfTests=tests;return tests;
 }
 status(){let info={};try{const i=this.adapter.info;info={vendor:i?.vendor||'',architecture:i?.architecture||'',device:i?.device||'',description:i?.description||'',isFallbackAdapter:!!i?.isFallbackAdapter};}catch{}try{if(this._ctx)info.contextId=this._ctx.id;}catch{}return{ready:this.ready,disposed:this.disposed,adapter:info,contextId:this._ctx?this._ctx.id:null,ownsDevice:this._ownsDevice,tests:this.selfTests.slice(),metrics:{...this.metrics,rockUploads:this.rockUploads,rockUploadBytes:this.rockUploadBytes},errors:this.errors.slice(),limits:(()=>{try{return{maxStorageBufferBindingSize:this.device.limits.maxStorageBufferBindingSize,maxBufferSize:this.device.limits.maxBufferSize};}catch{return{};}})()};}
 // VF-010 injection hook: drops the device so the lost handler runs once.
 loseDevice(){if(this.disposed)return;try{this.device.destroy();}catch{}}
 // VF-010: release engine resources; destroy the device only when this
 // engine owns its context. Borrowed contexts survive engine disposal.
 dispose(){if(this.disposed)return;this.disposed=true;this.ready=false;for(const b of this.buffers)try{b.destroy();}catch{}this.buffers=[];const c=this._ctx;this._ctx=null;if(c){if(this._ownsDevice){try{c.dispose();}catch{}}}else{try{this.device.destroy();}catch{}}}
}
function referenceComponents(v){const {nx,ny,nz,mat}=v,plane=nx*ny,seen=new Uint8Array(mat.length),queue=new Int32Array(mat.length),out=[];for(let i=0;i<mat.length;i++){if(!mat[i]||seen[i])continue;let head=0,tail=0;queue[tail++]=i;seen[i]=1;const cells=[];while(head<tail){const k=queue[head++];cells.push(k);const z=(k/plane)|0,p=k-z*plane,y=(p/nx)|0,x=p-y*nx;const push=j=>{if(mat[j]&&!seen[j]){seen[j]=1;queue[tail++]=j;}};if(x)push(k-1);if(x<nx-1)push(k+1);if(y)push(k-nx);if(y<ny-1)push(k+nx);if(z)push(k-plane);if(z<nz-1)push(k+plane);}out.push(cells);}return out;}
window.VoidfrontCompute={ComputeEngine,F,STRIDE,VIEW,VIEW_STRIDE,VIEW_SRC,CONSUMERS,GpuContext,isGpuContext,shaders:{motion:MOTION,topology:TOPOLOGY},referenceComponents,version:'2.0.0'};
})();

