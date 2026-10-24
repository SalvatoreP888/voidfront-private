
/* Voidfront Compute — dependency-free, real WebGPU compute pipelines.
 * Motion / shield banks / hull contacts: fixed dt, dynamic storage, linked-cell grid.
 * Voxel connectivity: deterministic GPU BFS, identical 6-neighbour semantics.
 * Host remains authoritative for campaign events, projectile/material effects,
 * allocation and command routing. This is explicitly a HYBRID engine, not a
 * claim that JavaScript, audio or all gameplay logic moved to shaders.
 */
(()=>{'use strict';
const MOTION="// Voidfront Compute 2.0 \u2014 fixed-step swarm motion and banked shield regeneration.\n// Original WGSL. No actor cap and no truncated neighbour arrays.\n// Linked-cell grid with generation-stamped heads (12-bit generation | 20-bit\n// index): rebuilding the grid costs one tick kernel plus one insertion per actor,\n// never a full clear. A full clear_grid pass runs once per generation-cycle\n// rollover. Insertion order is timing-dependent, so steer/collide consume each\n// cell's candidates in (cell ID, actor index) sorted order via an explicit\n// sorted traversal \u2014 neighbour order is a pure function of (cell ID, actor\n// index): cells visited y-then-x, indices ascending within each cell. Ranges\n// are exact, never truncated. (Step 4 measured a sort-based counting-sort grid\n// at 3.93ms vs 0.066ms atomic baseline @120 ships on amd/rdna-3 and kept the\n// atomic build per the plan contingency.)\nstruct Params { n:u32, rocks:u32, cells:u32, gridW:u32,\n gridH:u32, cell:f32, dt:f32, time:f32,\n width:f32, height:f32, maxR:f32, iteration:u32, pad:vec4<f32> };\nstruct Agent { v:array<f32,96> };\n@group(0) @binding(0) var<uniform> p:Params;\n@group(0) @binding(1) var<storage,read> src:array<Agent>;\n@group(0) @binding(2) var<storage,read_write> dst:array<Agent>;\n@group(0) @binding(3) var<storage,read> rocks:array<vec4<f32>>;\n@group(0) @binding(4) var<storage,read_write> heads:array<atomic<u32>>;\n@group(0) @binding(5) var<storage,read_write> next:array<u32>;\n@group(0) @binding(6) var<storage,read_write> gen:array<u32>;\nconst NONE:u32=4294967295u;\nconst PI:f32=3.141592653589793;\nfn angle_delta(a:f32,b:f32)->f32{return atan2(sin(a-b),cos(a-b));}\nfn segment_circle(a:vec2<f32>,b:vec2<f32>,c:vec2<f32>,r:f32)->f32{\n let d=b-a;let o=a-c;let aa=dot(d,d);let cc=dot(o,o)-r*r;\n if(cc < -0.001){return 0.0;}if(aa<1e-14){return 2.0;}\n let bb=dot(o,d);if(bb>=0.0){return 2.0;}let det=bb*bb-aa*cc;\n if(det<0.0){return 2.0;}let t=(-bb-sqrt(det))/aa;\n if(t>=-1e-7&&t<=1.0){return max(0.0,t);}return 2.0;\n}\nfn static_hit(a:vec2<f32>,b:vec2<f32>,radius:f32)->vec2<f32>{\n var best=2.0;var index=-1.0;let lo=min(a,b);let hi=max(a,b);\n for(var j=0u;j<p.rocks;j++){let o=rocks[j];let rr=o.z+radius+0.6;\n  if(o.x+rr<lo.x||o.x-rr>hi.x||o.y+rr<lo.y||o.y-rr>hi.y){continue;}\n  let t=segment_circle(a,b,o.xy,rr);if(t<best){best=t;index=f32(j);}}\n return vec2<f32>(best,index);\n}\nfn safe_move(s0:Agent,delta0:vec2<f32>,velocity:bool)->Agent{\n var s=s0;var delta=delta0;var pos=vec2<f32>(s.v[0],s.v[1]);var vel=vec2<f32>(s.v[2],s.v[3]);\n for(var k=0u;k<4u;k++){\n  if(abs(delta.x)+abs(delta.y)<=0.00001){break;}\n  let hit=static_hit(pos,pos+delta,s.v[4]);\n  if(hit.y<0.0){pos+=delta;break;}\n  let t=max(0.0,hit.x-0.00005);pos+=delta*t;let o=rocks[u32(hit.y)];\n  var n=pos-o.xy;var len=length(n);\n  if(len<1e-7){let a=s.v[18]*2.11;n=vec2<f32>(cos(a),sin(a));len=1.0;}\n  n/=len;let safe=o.z+s.v[4]+0.9;if(len<safe){pos=o.xy+n*safe;}\n  delta*=1.0-t;let dotn=dot(delta,n);if(dotn<0.0){delta-=dotn*n;}\n  if(velocity){let vn=dot(vel,n);if(vn<0.0){vel-=vn*n;}}\n }\n pos=clamp(pos,vec2<f32>(s.v[4]+1.0),vec2<f32>(p.width,p.height)-s.v[4]-1.0);\n s.v[0]=pos.x;s.v[1]=pos.y;s.v[2]=vel.x;s.v[3]=vel.y;return s;\n}\nfn route_goal(s0:Agent)->Agent{\n var s=s0;let pos=vec2<f32>(s.v[0],s.v[1]);let goal=vec2<f32>(s.v[12],s.v[13]);\n if(s.v[30]>0.5&&s.v[27]>p.time&&distance(pos,vec2<f32>(s.v[28],s.v[29]))>s.v[4]+25.0){return s;}\n let diff=goal-pos;let len=max(1.0,length(diff));let d=diff/len;\n let look=min(len,max(520.0,length(vec2<f32>(s.v[2],s.v[3]))*6.0+s.v[4]*2.0));\n let hit=static_hit(pos,pos+d*look,s.v[4]+45.0);\n if(hit.y<0.0){s.v[30]=0.0;return s;}\n let o=rocks[u32(hit.y)];let R=o.z+s.v[4]+110.0;let theta=atan2(pos.y-o.y,pos.x-o.x);let arc=clamp(520.0/R,0.20,0.85);\n var best=vec2<f32>(s.v[0],s.v[1]);var bestSide=s.v[31];var cost=1e30;\n for(var k=0u;k<2u;k++){\n  let side=select(s.v[31],-s.v[31],k==1u);let angle=theta+arc*side;\n  let q=clamp(o.xy+vec2<f32>(cos(angle),sin(angle))*R,vec2<f32>(s.v[4]+30.0),vec2<f32>(p.width,p.height)-s.v[4]-30.0);\n  var score=distance(pos,q)+distance(goal,q)+select(0.0,45.0,side!=s.v[31]);\n  for(var j=0u;j<p.rocks;j++){if(j==u32(hit.y)){continue;}let ob=rocks[j];if(distance(q,ob.xy)<ob.z+s.v[4]+35.0){score+=8000.0;}}\n  if(score<cost){cost=score;best=q;bestSide=side;}\n }\n s.v[28]=best.x;s.v[29]=best.y;s.v[30]=1.0;s.v[31]=bestSide;s.v[27]=p.time+1.8;return s;\n}\n@compute @workgroup_size(128) fn clear_grid(@builtin(global_invocation_id) gid:vec3<u32>){if(gid.x<p.cells){atomicStore(&heads[gid.x],NONE);}}\n@compute @workgroup_size(1) fn tick_gen(@builtin(global_invocation_id) gid:vec3<u32>){if(gid.x==0u){gen[0]+=1u;}}\nfn cell_head(cell:u32)->u32{let h=atomicLoad(&heads[cell]);return select(NONE,h&1048575u,h!=NONE&&h>>20u==(gen[0]&4095u));}\n@compute @workgroup_size(128) fn build_grid(@builtin(global_invocation_id) gid:vec3<u32>){\n let i=gid.x;if(i>=p.n){return;}let s=src[i];if(s.v[17]<0.5){next[i]=NONE;return;}\n let gx=u32(clamp(floor(s.v[0]/p.cell),0.0,f32(p.gridW-1u)));let gy=u32(clamp(floor(s.v[1]/p.cell),0.0,f32(p.gridH-1u)));\n let cell=gy*p.gridW+gx;\n let prev=atomicExchange(&heads[cell],((gen[0]&4095u)<<20u)|i);\n next[i]=select(NONE,prev&1048575u,prev!=NONE&&prev>>20u==(gen[0]&4095u));\n}\nfn cell_count(cell:u32)->u32{\n var n=0u;var j=cell_head(cell);var visited=0u;\n loop{if(j==NONE||visited>=p.n){break;}visited++;n++;j=next[j];}\n return n;\n}\nfn cell_sorted(cell:u32,k:u32)->u32{\n var best=NONE;var j=cell_head(cell);var visited=0u;\n loop{\n  if(j==NONE||visited>=p.n){break;}visited++;\n  if(j>=k&&(best==NONE||j<best)){best=j;}\n  j=next[j];\n }\n return best;\n}\nfn steer(s0:Agent,i:u32)->Agent{\n var s=route_goal(s0);let pos=vec2<f32>(s.v[0],s.v[1]);var goal=vec2<f32>(s.v[12],s.v[13]);\n if(s.v[30]>0.5){goal=vec2<f32>(s.v[28],s.v[29]);}\n let delta=goal-pos;let dd=max(1.0,length(delta));let direction=delta/dd;\n let fighter=s.v[20]>0.5;let small=s.v[21]>0.5;let battle=s.v[22]>0.5;let cruise=s.v[14];\n var desired=cruise*select(1.0,1.08,fighter&&battle);\n if(s.v[15]>0.5&&s.v[30]<0.5){desired=min(desired,sqrt(max(0.0,2.0*s.v[8]*(0.18+0.82*s.v[10])*(dd-9.0))));}\n var v=direction*desired;var sep=vec2<f32>(0);var coh=vec2<f32>(0);var avg=vec2<f32>(0);var n=0u;\n let near=select(s.v[4]+p.maxR+190.0,select(265.0,220.0,fighter),small);\n let x0=i32(clamp(floor((pos.x-near)/p.cell),0.0,f32(p.gridW-1u)));let x1=i32(clamp(floor((pos.x+near)/p.cell),0.0,f32(p.gridW-1u)));\n let y0=i32(clamp(floor((pos.y-near)/p.cell),0.0,f32(p.gridH-1u)));let y1=i32(clamp(floor((pos.y+near)/p.cell),0.0,f32(p.gridH-1u)));\n for(var gy=y0;gy<=y1;gy++){for(var gx=x0;gx<=x1;gx++){\n  let cell=u32(gy)*p.gridW+u32(gx);let count=cell_count(cell);var lo=0u;\n  for(var v=0u;v<count;v++){let m=cell_sorted(cell,lo);let o=src[m];lo=m+1u;\n   if(m!=i&&o.v[17]>0.5&&o.v[76]<0.5){\n    let diff=pos-vec2<f32>(o.v[0],o.v[1]);let d2=dot(diff,diff);\n    let padding=select(select(24.0,50.0,small&&battle),select(26.0,70.0,battle),fighter);let safe=s.v[4]+o.v[4]+padding;\n    if(d2<safe*safe){let od=max(0.1,sqrt(d2));sep+=diff/od*((safe-od)/safe);}\n    let rv=vec2<f32>(s.v[2]-o.v[2],s.v[3]-o.v[3]);let rv2=dot(rv,rv);\n    if(rv2>1.0&&d2<(safe+180.0)*(safe+180.0)){\n     let tau=clamp(-dot(diff,rv)/rv2,0.0,2.3);let projected=diff+rv*tau;let d22=dot(projected,projected);\n     if(tau>0.08&&d22<safe*safe){let close=max(1.0,sqrt(d22));let f=(1.0-min(1.0,close/safe))*select(0.45,0.60,fighter);var normal=vec2<f32>(-direction.y,direction.x);if(close>1.0){normal=projected/close;}sep+=normal*f;}\n    }\n    if(fighter&&battle&&o.v[19]!=s.v[19]&&o.v[4]>=20.0&&d2<(o.v[4]+170.0)*(o.v[4]+170.0)){\n     let od=max(1.0,sqrt(d2));sep+=diff/od*((1.0-min(1.0,(od-o.v[4])/170.0))*0.55*s.v[75]);\n    }\n    if(small&&s.v[77]==o.v[77]&&s.v[24]>0.0&&s.v[24]==o.v[24]&&d2<57600.0&&n<20u){coh+=vec2<f32>(o.v[40],o.v[41]);avg+=vec2<f32>(o.v[42],o.v[43]);n++;}\n   }}}}\n if(small&&n>0u&&s.v[25]<0.5){let w=select(1.0,select(0.14,0.06,fighter),battle);v+=(coh/f32(n)-pos)*0.45*w+(avg/f32(n)-vec2<f32>(s.v[2],s.v[3]))*select(0.48,0.58,fighter)*w;}\n v+=sep*cruise*select(1.75,2.15,fighter);\n for(var j=0u;j<p.rocks;j++){\n  let o=rocks[j];let query=s.v[4]+230.0;if(o.x+o.z<pos.x-query||o.x-o.z>pos.x+query||o.y+o.z<pos.y-query||o.y-o.z>pos.y+query){continue;}\n  let diff=pos-o.xy;let rr=max(1.0,length(diff));let pad=select(65.0,80.0,fighter);let safe=s.v[4]+o.z+pad;\n  if(rr<safe){v+=diff/rr*cruise*((safe-rr)/pad)*select(2.0,2.8,fighter);}\n }\n if(fighter&&s.v[23]>0.5&&s.v[25]<0.5){let d=vec2<f32>(s.v[12],s.v[13])-pos;let ll=length(d);var dir=vec2<f32>(1,0);if(ll>1e-8){dir=d/ll;}v+=dir*cruise*0.12;}\n let sp=length(v);let maximum=cruise*select(1.0,1.08,fighter&&battle);if(sp>maximum&&sp>0.0){v*=maximum/sp;}\n s.v[33]=v.x;s.v[34]=v.y;s.v[35]=1.0;return s;\n}\nfn shield_update(s0:Agent)->Agent{\n var s=s0;if(s.v[44]<0.5||s.v[69]<0.5){return s;}let power=clamp(s.v[45],0.0,1.0);let focus=s.v[68];var sum=0.0;var lastHit=-1e20;\n for(var i=0u;i<4u;i++){let off=48u+i*4u;var online=s.v[64u+i];var energy=s.v[off];let cap=s.v[off+1u];let last=s.v[off+2u];let reboot=s.v[off+3u];\n  if(power<0.09){online=0.0;}else{\n   let mult=select(select(0.6,2.2,focus==f32(i)),1.0,focus<0.0);let rate=s.v[46]/4.0*mult*power*select(1.0,2.5,s.v[74]>0.0);\n   if(p.time-last>=s.v[47]&&p.time>=reboot&&energy<cap){energy=min(cap,energy+rate*p.dt);}\n   if(online<0.5&&p.time>=reboot&&energy>=cap*0.15){online=1.0;}\n  }\n  s.v[off]=energy;s.v[64u+i]=online;sum+=energy;lastHit=max(lastHit,last);\n }\n s.v[70]=sum;s.v[71]=lastHit;return s;\n}\n@compute @workgroup_size(64) fn integrate(@builtin(global_invocation_id) gid:vec3<u32>){\n let i=gid.x;if(i>=p.n){return;}var s=shield_update(src[i]);s.v[73]=0.0;\n if(s.v[16]<0.5||s.v[17]<0.5){dst[i]=s;return;}\n let oldVel=vec2<f32>(s.v[2],s.v[3]);let hold=s.v[36]>0.5&&distance(vec2<f32>(s.v[0],s.v[1]),vec2<f32>(s.v[37],s.v[38]))<9.0&&length(oldVel)<0.5;\n if(hold){s.v[33]=0.0;s.v[34]=0.0;s.v[35]=1.0;}else if(s.v[32]>0.5||s.v[35]<0.5){s=steer(s,i);}\n var acceleration=vec2<f32>(s.v[33],s.v[34])-oldVel;let len=length(acceleration);let limit=s.v[8]*(0.18+0.82*s.v[10])*p.dt;\n if(len>limit&&len>0.0){acceleration*=limit/len;}let vel=oldVel+acceleration;\n s.v[2]=vel.x;s.v[3]=vel.y;s.v[26]=clamp(length(acceleration)/max(1e-8,limit),0.12,1.0);\n let oldAngle=s.v[6];s.v[7]*=exp(-p.dt*0.8*s.v[10]);s.v[6]+=s.v[7]*p.dt;\n if(length(vel)>0.3){let limitTurn=s.v[9]*(0.35+0.65*s.v[10])*p.dt;s.v[6]+=clamp(angle_delta(atan2(vel.y,vel.x),s.v[6]),-limitTurn,limitTurn);}\n s.v[39]=angle_delta(s.v[6],oldAngle)/p.dt;s=safe_move(s,vel*p.dt,true);dst[i]=s;\n}\n@compute @workgroup_size(64) fn collide(@builtin(global_invocation_id) gid:vec3<u32>){\n let i=gid.x;if(i>=p.n){return;}var s=src[i];if(s.v[17]<0.5){dst[i]=s;return;}\n let pos=vec2<f32>(s.v[0],s.v[1]);let vel=vec2<f32>(s.v[2],s.v[3]);let reach=s.v[4]+p.maxR+4.0;var shift=vec2<f32>(0);var impulse=vec2<f32>(0);var contacts=0.0;\n let x0=i32(clamp(floor((pos.x-reach)/p.cell),0.0,f32(p.gridW-1u)));let x1=i32(clamp(floor((pos.x+reach)/p.cell),0.0,f32(p.gridW-1u)));\n let y0=i32(clamp(floor((pos.y-reach)/p.cell),0.0,f32(p.gridH-1u)));let y1=i32(clamp(floor((pos.y+reach)/p.cell),0.0,f32(p.gridH-1u)));\n for(var gy=y0;gy<=y1;gy++){for(var gx=x0;gx<=x1;gx++){\n  let cell=u32(gy)*p.gridW+u32(gx);let count=cell_count(cell);var lo=0u;\n  for(var v=0u;v<count;v++){let m=cell_sorted(cell,lo);let o=src[m];lo=m+1u;\n   if(m!=i&&o.v[17]>0.5){var d=vec2<f32>(o.v[0],o.v[1])-pos;let minimum=s.v[4]+o.v[4]+1.2;let dd=dot(d,d);\n    if(dd<minimum*minimum){var lengthD=sqrt(dd);if(lengthD<1e-7){let lo=min(s.v[18],o.v[18]);let sign=select(-1.0,1.0,s.v[18]<o.v[18]);d=vec2<f32>(cos(lo*1.9),sin(lo*1.9))*sign;lengthD=1.0;}\n     let normal=d/lengthD;let wa=1.0/(max(0.001,s.v[5])*(0.25+0.75*s.v[11]));let wb=1.0/(max(0.001,o.v[5])*(0.25+0.75*o.v[11]));\n     let weight=wa/(wa+wb);shift-=normal*(minimum-lengthD)*0.985*weight;\n     let vn=dot(vec2<f32>(o.v[2],o.v[3])-vel,normal);if(vn<0.0){impulse+=vn*weight*normal;}\n     contacts+=1.0;\n    }\n   }}}}\n s=safe_move(s,shift,false);s.v[2]+=impulse.x;s.v[3]+=impulse.y;s.v[73]+=contacts;dst[i]=s;\n}\n";
const TOPOLOGY="// Exact six-neighbour BFS for the existing destructible voxel volumes.\n// One invocation per volume; jobs own disjoint storage slices. Deterministic\n// component order and queue order match the JavaScript reference implementation.\nstruct P { jobs:u32,total:u32,pad0:u32,pad1:u32 };\nstruct Job { nx:u32,ny:u32,nz:u32,offset:u32,n:u32,pad0:u32,pad1:u32,pad2:u32 };\n@group(0) @binding(0) var<uniform> p:P;\n@group(0) @binding(1) var<storage,read> jobs:array<Job>;\n@group(0) @binding(2) var<storage,read> material:array<u32>;\n@group(0) @binding(3) var<storage,read_write> result:array<u32>;\n@compute @workgroup_size(1) fn components(@builtin(global_invocation_id) gid:vec3<u32>){\n let j=gid.x;if(j>=p.jobs){return;}let job=jobs[j];let off=job.offset;let plane=job.nx*job.ny;\n var tail=0u;var component=0u;\n for(var start=0u;start<job.n;start++){\n  if(material[off+start]==0u||result[off+start]!=0u){continue;}\n  component++;var head=tail;result[off+start]=component;result[p.total+off+tail]=start;tail++;\n  loop {if(head>=tail){break;}let k=result[p.total+off+head];head++;\n   let z=k/plane;let rem=k-z*plane;let y=rem/job.nx;let x=rem-y*job.nx;\n   var neighbors:array<u32,6>;neighbors[0]=select(k,k-1u,x>0u);neighbors[1]=select(k,k+1u,x+1u<job.nx);\n   neighbors[2]=select(k,k-job.nx,y>0u);neighbors[3]=select(k,k+job.nx,y+1u<job.ny);\n   neighbors[4]=select(k,k-plane,z>0u);neighbors[5]=select(k,k+plane,z+1u<job.nz);\n   for(var q=0u;q<6u;q++){let n=neighbors[q];if(n!=k&&material[off+n]!=0u&&result[off+n]==0u){result[off+n]=component;result[p.total+off+tail]=n;tail++;}}\n  }\n }\n let info=2u*p.total+j*4u;result[info]=component;result[info+1u]=tail;\n}\n";
const VIEW_STRIDE=25;
const VIEW=Object.freeze({X:0,Y:1,VX:2,VY:3,ANGLE:4,SPIN:5,FLAME:6,ROUTEUNTIL:7,ROUTEX:8,ROUTEY:9,HASROUTE:10,SIDE:11,AIVX:12,AIVY:13,OMEGA:14,E0:15,E1:16,E2:17,E3:18,ON0:19,ON1:20,ON2:21,ON3:22,SHIELDSUM:23,ID:24});
const VIEW_SRC=Object.freeze({X:0,Y:1,VX:2,VY:3,ANGLE:6,SPIN:7,FLAME:26,ROUTEUNTIL:27,ROUTEX:28,ROUTEY:29,HASROUTE:30,SIDE:31,AIVX:33,AIVY:34,OMEGA:39,E0:48,E1:52,E2:56,E3:60,ON0:64,ON1:65,ON2:66,ON3:67,SHIELDSUM:70,ID:18});
const CONSUMERS=Object.freeze([{consumer:'applyComputeResult identity gate',fields:['ID']},{consumer:'applyComputeResult pose commit',fields:['X','Y','VX','VY']},{consumer:'applyComputeResult attitude commit',fields:['ANGLE','SPIN','OMEGA','FLAME']},{consumer:'applyComputeResult steering commit',fields:['AIVX','AIVY','SIDE','ROUTEX','ROUTEY','HASROUTE','ROUTEUNTIL']},{consumer:'applyComputeResult shield commit',fields:['E0','E1','E2','E3','ON0','ON1','ON2','ON3']},{consumer:'applyComputeResult finite validation',fields:['X','Y','VX','VY','ANGLE','SPIN','FLAME','ROUTEUNTIL','ROUTEX','ROUTEY','HASROUTE','SIDE','AIVX','AIVY','OMEGA','E0','E1','E2','E3','ON0','ON1','ON2','ON3','SHIELDSUM']},{consumer:'engine motion validation',fields:['X','Y','VX','VY','ANGLE','SPIN','FLAME','E0','E1','E2','E3','SHIELDSUM']},{consumer:'renderScene mass pose',fields:['X','Y','ANGLE','FLAME']},{consumer:'telemetry ring',fields:['ID','SHIELDSUM']}]);
const BRIDGE="// Voidfront bridge 1.0 - compact motion-view projection (VF-021).\n// Pure copy kernel: view[i*25+j] = final[i*96+SRC[j]]. No gameplay math runs\n// here, so the compact view is bit-exact with the full motion result of the\n// same dispatch by construction. Host consumer coverage is pinned in\n// window.VoidfrontCompute.CONSUMERS and gated by tools/regress_bridge.mjs.\n// Slot order: X Y VX VY ANGLE SPIN FLAME ROUTEUNTIL ROUTEX ROUTEY HASROUTE\n// SIDE AIVX AIVY OMEGA E0 E1 E2 E3 ON0 ON1 ON2 ON3 SHIELDSUM ID.\nstruct Agent { v:array<f32,96> };\nstruct P { n:u32, pad0:u32, pad1:u32, pad2:u32 };\n@group(0) @binding(0) var<uniform> p:P;\n@group(0) @binding(1) var<storage,read> src:array<Agent>;\n@group(0) @binding(2) var<storage,read_write> dst:array<f32>;\n@compute @workgroup_size(64) fn project_view(@builtin(global_invocation_id) gid:vec3<u32>) {\n let i=gid.x;\n if(i>=p.n){return;}\n let s=src[i];\n let o=i*25u;\n dst[o+0u]=s.v[0u];\n dst[o+1u]=s.v[1u];\n dst[o+2u]=s.v[2u];\n dst[o+3u]=s.v[3u];\n dst[o+4u]=s.v[6u];\n dst[o+5u]=s.v[7u];\n dst[o+6u]=s.v[26u];\n dst[o+7u]=s.v[27u];\n dst[o+8u]=s.v[28u];\n dst[o+9u]=s.v[29u];\n dst[o+10u]=s.v[30u];\n dst[o+11u]=s.v[31u];\n dst[o+12u]=s.v[33u];\n dst[o+13u]=s.v[34u];\n dst[o+14u]=s.v[39u];\n dst[o+15u]=s.v[48u];\n dst[o+16u]=s.v[52u];\n dst[o+17u]=s.v[56u];\n dst[o+18u]=s.v[60u];\n dst[o+19u]=s.v[64u];\n dst[o+20u]=s.v[65u];\n dst[o+21u]=s.v[66u];\n dst[o+22u]=s.v[67u];\n dst[o+23u]=s.v[70u];\n dst[o+24u]=s.v[18u];\n}";
const IMPACT="// Voidfront impacts 1.0 - conservative ballistic candidate generation (VF-023 Step 5).\n// One thread per projectile segment. Each thread tests its swept segment against\n// every packed target with a pure segment-vs-bounding-circle test and appends one\n// record per hit into its own fixed slice of the event buffer.\n//\n// RECORD LAYOUT (8 x u32, IMPACT_RECORD_STRIDE):\n//   [0] processingOrdinal  [1] contactOrdinal  [2] targetSlot (packed index)\n//   [3] contactTbits (f32 bitcast of the broadphase bound-test t; host recomputes\n//       the exact contact t, this value is ordering context only)\n//   [4] flags: bit0=rock bit1=ship bit2=debris bit3=shieldPossible\n//   [5] targetId  [6] targetGeneration  [7] hullRevision (statics: 0xFFFFFFFF)\n// Key schema (impactEventKey = worldEpoch:tick:processingOrdinal:contactOrdinal:\n// phase:seq): worldEpoch/tick/phase are tick context and seq is stamped HOST-side\n// in drain order. The GPU emits slices in (processingOrdinal, contactOrdinal)\n// pack order, so host seq assignment in slice order reproduces the exact commit\n// order. The host recordImpactCommit gate (impactApplied exactly-once map) stays\n// the only commit path; GPU records are advisory candidates in Step 5.\n//\n// CONSERVATIVE (superset) ARGUMENT: the bound test uses bound0 + segR + MARGIN\n// with bound0 = max(shieldEllipseMax, hullHalfDiag) for ships (hullHalfDiag covers\n// every swept voxel), rock radius for statics, hullHalfDiag for debris, and\n// MARGIN = 12.0 covering f32 rounding plus one tick of ship interpolation (the\n// host rayShield/traceHullWide tests interpolate px->x). Any exact host contact\n// (segCircle / rayShield ellipse / traceHullWide voxel) implies a bound-circle\n// hit, hence a record. A missing record for a true contact is counted host-side\n// as a parity mismatch and never touches gameplay.\n// Skip rules mirror updateRounds exactly: station-site-source, source-self (ships\n// skipped unless the round was fired by a wreck; debris skipped when fired by a\n// wreck), dead / warping / in-transit ships, dead or fresh (age < 0.10) debris.\n// Team / friendly-fire is NOT skipped here; the host handler resolves it, exactly\n// like the reference scan.\n//\n// DETERMINISM: slices are fixed-size (no atomic append for records); the only\n// atomics are the total/overflow counters, which are order-free sums. Identical\n// inputs produce identical buffers. Overflow truncates a slice and bumps stat[1];\n// the host counts it and keeps the exact host set as the commit source.\nstruct P {\n  nSeg: u32,\n  nTgt: u32,\n  slice: u32,\n  dt: f32,\n  wW: f32,\n  wH: f32,\n  pad0: u32,\n  pad1: u32,\n};\nstruct SegF {\n  a: vec4<f32>,\n  b: vec4<f32>,\n};\nstruct SegU {\n  a: vec4<u32>,\n  b: vec4<u32>,\n};\nstruct TgtF {\n  v: vec4<f32>,\n};\nstruct TgtU {\n  a: vec4<u32>,\n  b: vec4<u32>,\n};\n@group(0) @binding(0) var<uniform> p: P;\n@group(0) @binding(1) var<storage, read> segF: array<SegF>;\n@group(0) @binding(2) var<storage, read> segU: array<SegU>;\n@group(0) @binding(3) var<storage, read> tgtF: array<TgtF>;\n@group(0) @binding(4) var<storage, read> tgtU: array<TgtU>;\n@group(0) @binding(5) var<storage, read_write> events: array<u32>;\n@group(0) @binding(6) var<storage, read_write> stat: array<atomic<u32>, 2>;\n@group(0) @binding(7) var<storage, read_write> counts: array<u32>;\nconst MARGIN: f32 = 12.0;\nconst NO_REV: u32 = 4294967295u;\nconst T_MISS: f32 = 2.0;\nfn seg_circle(ax: f32, ay: f32, bx: f32, by: f32, cx: f32, cy: f32, r: f32) -> f32 {\n  let dx = bx - ax;\n  let dy = by - ay;\n  let ox = ax - cx;\n  let oy = ay - cy;\n  let a = dx * dx + dy * dy;\n  let c = ox * ox + oy * oy - r * r;\n  if (c < -0.001) {\n    return 0.0;\n  }\n  if (a < 1e-14) {\n    return T_MISS;\n  }\n  let b = ox * dx + oy * dy;\n  if (b >= 0.0) {\n    return T_MISS;\n  }\n  let det = b * b - a * c;\n  if (det < 0.0) {\n    return T_MISS;\n  }\n  let t = (-b - sqrt(det)) / a;\n  if (t >= -1e-7 && t <= 1.0) {\n    return max(0.0, t);\n  }\n  return T_MISS;\n}\n@compute @workgroup_size(64) fn emit_impacts(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let s = gid.x;\n  if (s >= p.nSeg) {\n    return;\n  }\n  let fa = segF[s].a;\n  let segR = segF[s].b.x;\n  let ua = segU[s].a;\n  let ub = segU[s].b;\n  let srcId = ua.z;\n  let srcWreck = (ua.w & 1u) != 0u;\n  let siteSrc = ub.x;\n  var n = 0u;\n  var trunc = false;\n  for (var t = 0u; t < p.nTgt; t++) {\n    let ta = tgtU[t].a;\n    let tb = tgtU[t].b;\n    let kind = ta.w;\n    if ((kind & 1u) == 0u) {\n      continue;\n    }\n    let isRock = (kind & 2u) != 0u;\n    let isShip = (kind & 4u) != 0u;\n    let isDeb = (kind & 8u) != 0u;\n    if (isRock) {\n      if ((kind & 16u) != 0u && tb.x == siteSrc) {\n        continue;\n      }\n    } else {\n      if ((tb.z & 1u) != 0u || (tb.z & 2u) != 0u) {\n        continue;\n      }\n      if (isShip) {\n        if (!srcWreck && ta.x == srcId) {\n          continue;\n        }\n      } else {\n        if ((kind & 32u) == 0u) {\n          continue;\n        }\n        if (srcWreck && ta.x == srcId) {\n          continue;\n        }\n      }\n    }\n    let tf = tgtF[t].v;\n    let tt = seg_circle(fa.x, fa.y, fa.z, fa.w, tf.x, tf.y, tf.z + segR + MARGIN);\n    if (tt > 1.0) {\n      continue;\n    }\n    if (n >= p.slice) {\n      trunc = true;\n      continue;\n    }\n    var flags = select(select(2u, 4u, isShip), 1u, isRock);\n    if (isShip && tf.w > 0.0) {\n      let ts = seg_circle(fa.x, fa.y, fa.z, fa.w, tf.x, tf.y, tf.w + segR + MARGIN);\n      if (ts <= 1.0) {\n        flags |= 8u;\n      }\n    }\n    let o = (s * p.slice + n) * 8u;\n    events[o] = ua.x;\n    events[o + 1u] = ua.y;\n    events[o + 2u] = t;\n    events[o + 3u] = bitcast<u32>(tt);\n    events[o + 4u] = flags;\n    events[o + 5u] = ta.x;\n    events[o + 6u] = ta.y;\n    events[o + 7u] = ta.z;\n    n++;\n  }\n  counts[s] = n;\n  if (trunc) {\n    atomicAdd(&stat[1], 1u);\n  }\n  atomicAdd(&stat[0], n);\n}\n// VF-024 Step 6 \u2014 full ballistic lifecycle (advance_rounds). Same conservative\n// bound test as emit_impacts, but each thread ALSO integrates linear motion and\n// lifetime for one plain round over the tick:\n//\n// LIFECYCLE PACK (differs from emit_impacts; same buffers, rewritten per dispatch):\n//   segF[s].a = (x, y, vx, vy)      segF[s].b = (r, 0, 0, 0)\n//   segU[s].a = (proc, 0, srcId, flags)   segU[s].b = (siteSrc, ageBits, fuseBits, maxAgeBits)\n//   P = (nSeg, nTgt, slice, dt, W, H, 0, 0) \u2014 32 bytes; emit_impacts reads only\n//   the first three words and ignores the rest, so the shared uniform is safe.\n// maxAge is resolved HOST-side (maxAge||25, the exact updateRounds default); the\n// kernel only compares. age/fuse ride as f32 bits; the host re-verifies every\n// lifetime decision in f64 and the host value always wins on disagreement.\n//\n// PER-THREAD WORK: nx = x+vx*dt, ny = y+vy*dt (linear; swept contact uses the\n// same seg_circle math over (x,y)->(nx,ny)); age+=dt, fuse-=dt; alive =\n// !(fuse<=0 || age>maxAge || out-of-bounds). Then the emit_impacts bound loop\n// over the (x,y)->(nx,ny) segment, records into the same fixed slice layout.\n//\n// ALIVE/DEAD BITMASK (compact, high bit of counts): counts[s] =\n// contactCount | (alive<<31). The host reads alive as bit 31 and the count\n// as the low 31 bits. Host motion stays authoritative (f64); the kernel\n// positions feed the segment test and the OOB check only.\n@compute @workgroup_size(64) fn advance_rounds(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let s = gid.x;\n  if (s >= p.nSeg) {\n    return;\n  }\n  let fa = segF[s].a;\n  let segR = segF[s].b.x;\n  let ua = segU[s].a;\n  let ub = segU[s].b;\n  let srcId = ua.z;\n  let srcWreck = (ua.w & 1u) != 0u;\n  let siteSrc = ub.x;\n  let age = bitcast<f32>(ub.y) + p.dt;\n  let fuse = bitcast<f32>(ub.z) - p.dt;\n  let maxAge = bitcast<f32>(ub.w);\n  let nx = fa.x + fa.z * p.dt;\n  let ny = fa.y + fa.w * p.dt;\n  var alive = 1u;\n  if (fuse <= 0.0 || age > maxAge || nx < 0.0 || ny < 0.0 || nx > p.wW || ny > p.wH) {\n    alive = 0u;\n  }\n  var n = 0u;\n  var trunc = false;\n  for (var t = 0u; t < p.nTgt; t++) {\n    let ta = tgtU[t].a;\n    let tb = tgtU[t].b;\n    let kind = ta.w;\n    if ((kind & 1u) == 0u) {\n      continue;\n    }\n    let isRock = (kind & 2u) != 0u;\n    let isShip = (kind & 4u) != 0u;\n    let isDeb = (kind & 8u) != 0u;\n    if (isRock) {\n      if ((kind & 16u) != 0u && tb.x == siteSrc) {\n        continue;\n      }\n    } else {\n      if ((tb.z & 1u) != 0u || (tb.z & 2u) != 0u) {\n        continue;\n      }\n      if (isShip) {\n        if (!srcWreck && ta.x == srcId) {\n          continue;\n        }\n      } else {\n        if ((kind & 32u) == 0u) {\n          continue;\n        }\n        if (srcWreck && ta.x == srcId) {\n          continue;\n        }\n      }\n    }\n    let tf = tgtF[t].v;\n    let tt = seg_circle(fa.x, fa.y, nx, ny, tf.x, tf.y, tf.z + segR + MARGIN);\n    if (tt > 1.0) {\n      continue;\n    }\n    if (n >= p.slice) {\n      trunc = true;\n      continue;\n    }\n    var flags = select(select(2u, 4u, isShip), 1u, isRock);\n    if (isShip && tf.w > 0.0) {\n      let ts = seg_circle(fa.x, fa.y, nx, ny, tf.x, tf.y, tf.w + segR + MARGIN);\n      if (ts <= 1.0) {\n        flags |= 8u;\n      }\n    }\n    let o = (s * p.slice + n) * 8u;\n    events[o] = ua.x;\n    events[o + 1u] = ua.y;\n    events[o + 2u] = t;\n    events[o + 3u] = bitcast<u32>(tt);\n    events[o + 4u] = flags;\n    events[o + 5u] = ta.x;\n    events[o + 6u] = ta.y;\n    events[o + 7u] = ta.z;\n    n++;\n  }\n  counts[s] = n | (alive << 31u);\n  if (trunc) {\n    atomicAdd(&stat[1], 1u);\n  }\n  atomicAdd(&stat[0], n);\n}\n// VF-025 Step 7a \u2014 point-defense interception candidates (emit_pd). One thread\n// per PD round segment. Same moving-frame math as interceptCandidate in\n// 03-main.js: the target snapshot (x0,y0) already includes elapsed\n// (_pdX+_pdVx*elapsed), the kernel advances it by left (_pdVx*left) and tests\n// the PD segment against the target segment in the target's relative frame:\n//\n//   seg_circle(px-x0, py-y0, ex-x1, ey-y1, 0, 0, rPd + rT + 1.5)\n//\n// with nearest-t wins (single record per segment, slice slot 0).\n//\n// PD PACK (own interpretation of the shared buffers; never mixed with\n// emit_impacts packs in one dispatch):\n//   segF[s].a = (px, py, ex, ey)      segF[s].b = (rPd, 0, 0, 0)\n//   segU[s].a = (proc, contact, srcTeam, srcId)\n//   segU[s].b = (tick, elapsedBits, leftBits, 0)\n//   tgtF[t].v = (x0, y0, vx, vy)      (x0 = _pdX+_pdVx*elapsed at pack time)\n//   tgtU[t].a = (id, gen, rBits, team)\n//   tgtU[t].b = (goneFlag, pdTick, pdHPBits, 0)\n// P uniform words 0..2 (nSeg, nTgt, slice) only; the rest are ignored.\n// RECORD: same stride-8 layout; flags bit4 (16u) marks PD; [7] carries 0.\n// Determinism: fixed slices, one record max per segment, no atomics except\n// the order-free stat counters.\n@compute @workgroup_size(64) fn emit_pd(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let s = gid.x;\n  if (s >= p.nSeg) {\n    return;\n  }\n  let fa = segF[s].a;\n  let rPd = segF[s].b.x;\n  let ua = segU[s].a;\n  let ub = segU[s].b;\n  let tickW = ub.x;\n  let srcTeam = ua.z;\n  var bestT = 2.0;\n  var bestSlot = 0u;\n  var bestId = 0u;\n  var bestGen = 0u;\n  var bestR = 0.0;\n  var found = false;\n  for (var t = 0u; t < p.nTgt; t++) {\n    let ta = tgtU[t].a;\n    let tb = tgtU[t].b;\n    if (ta.w == srcTeam) {\n      continue;\n    }\n    if ((tb.x & 3u) != 0u) {\n      continue;\n    }\n    if (tb.y != tickW) {\n      continue;\n    }\n    let tf = tgtF[t].v;\n    let rT = bitcast<f32>(ta.z);\n    let x1 = tf.x + tf.z * bitcast<f32>(ub.z);\n    let y1 = tf.y + tf.w * bitcast<f32>(ub.z);\n    let tt = seg_circle(fa.x - tf.x, fa.y - tf.y, fa.z - x1, fa.w - y1, 0.0, 0.0, rPd + rT + 1.5);\n    if (tt > 1.0) {\n      continue;\n    }\n    if (!found || tt < bestT) {\n      bestT = tt;\n      bestSlot = t;\n      bestId = ta.x;\n      bestGen = ta.y;\n      bestR = rT;\n      found = true;\n    }\n  }\n  if (!found) {\n    counts[s] = 0u;\n    return;\n  }\n  let o = (s * p.slice) * 8u;\n  events[o] = ua.x;\n  events[o + 1u] = ua.y;\n  events[o + 2u] = bestSlot;\n  events[o + 3u] = bitcast<u32>(bestT);\n  events[o + 4u] = 16u;\n  events[o + 5u] = bestId;\n  events[o + 6u] = bestGen;\n  events[o + 7u] = 0u;\n  counts[s] = 1u;\n  atomicAdd(&stat[0], 1u);\n}\n// VF-025 Step 7b \u2014 blast/AoE candidate generation (emit_blast). One thread\n// per detonation event. Same membership as detonate in 03-main.js: ships\n// alive, !transit, warp<=0, team!=source team, id!=directHit. Coarse\n// distance cull dd<=s.r+radius (host keeps the voxel-nearest-cell,\n// blastLineClear, shield-absorb, damageHull+impulse handlers). Emits one\n// ordered record per affected hull reusing the stride-8 layout; flags bit5\n// (32u) marks blast; [3] carries the coarse distance bits (ordering context\n// only); [7] carries the hull revision for host validation. Determinism:\n// fixed slices, pack-order scan, no atomics except order-free stat counters.\n@compute @workgroup_size(64) fn emit_blast(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let s = gid.x;\n  if (s >= p.nSeg) {\n    return;\n  }\n  let fa = segF[s].a;\n  let fb = segF[s].b;\n  let ua = segU[s].a;\n  let ub = segU[s].b;\n  let bx = fa.x;\n  let by = fa.y;\n  let radius = fa.z;\n  let srcTeam = ua.z;\n  let directHit = ub.x;\n  var n = 0u;\n  var trunc = false;\n  for (var t = 0u; t < p.nTgt; t++) {\n    let ta = tgtU[t].a;\n    let tb = tgtU[t].b;\n    let kind = ta.w;\n    if ((kind & 4u) == 0u) {\n      continue;\n    }\n    if ((tb.z & 1u) != 0u || (tb.z & 2u) != 0u) {\n      continue;\n    }\n    let tf = tgtF[t].v;\n    if (tf.w == f32(srcTeam)) {\n      continue;\n    }\n    if (ta.x == directHit) {\n      continue;\n    }\n    let dx = tf.x - bx;\n    let dy = tf.y - by;\n    let bound = tf.z + radius;\n    if (dx * dx + dy * dy > bound * bound) {\n      continue;\n    }\n    if (n >= p.slice) {\n      trunc = true;\n      continue;\n    }\n    let o = (s * p.slice + n) * 8u;\n    events[o] = ua.x;\n    events[o + 1u] = ua.y;\n    events[o + 2u] = t;\n    events[o + 3u] = bitcast<u32>(sqrt(dx * dx + dy * dy));\n    events[o + 4u] = 32u;\n    events[o + 5u] = ta.x;\n    events[o + 6u] = ta.y;\n    events[o + 7u] = ta.z;\n    n++;\n  }\n  counts[s] = n;\n  if (trunc) {\n    atomicAdd(&stat[1], 1u);\n  }\n  atomicAdd(&stat[0], n);\n}\n// VF-025 Step 7c \u2014 beam swept-segment candidates (emit_beam). One thread\n// per beam shot (origin, end, radius). Same membership as the three host\n// trace loops (traceTerranBeam / traceEscalationBeam / traceComponentBeam\n// pass 1): rocks always live, ships alive/!transit/warp<=0/id!=self, debris\n// alive/age>=0.1. Same-team ships are KEPT (they occlude the ray host-side);\n// the host rayShield/traceHullWide exact probes stay authoritative and select\n// nearest. Conservative bound test (bound0 + segR + MARGIN, MARGIN = 12.0\n// shared with emit_impacts) with bound0 = rock r / max(shieldMax,\n// hullHalfDiag) / debris hullHalfDiag. Emits one ordered record per bound hit\n// reusing the stride-8 layout; flags bit6 (64u) marks beam, [3] carries the\n// bound-test t bits (ordering context only), [7] the hull revision (statics:\n// NO_REV). Determinism: fixed slices, pack-order scan, order-free stat\n// atomics only. 3-pass penetration stays host; commit stays on the existing\n// absorbBank/damageHull recordImpactCommit path (off-window damage shape).\n@compute @workgroup_size(64) fn emit_beam(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let s = gid.x;\n  if (s >= p.nSeg) {\n    return;\n  }\n  let fa = segF[s].a;\n  let fb = segF[s].b;\n  let ua = segU[s].a;\n  let ub = segU[s].b;\n  let segR = fb.x;\n  let selfId = ub.x;\n  var n = 0u;\n  var trunc = false;\n  for (var t = 0u; t < p.nTgt; t++) {\n    let ta = tgtU[t].a;\n    let tb = tgtU[t].b;\n    let kind = ta.w;\n    if ((kind & 1u) == 0u) {\n      continue;\n    }\n    let isRock = (kind & 2u) != 0u;\n    let isShip = (kind & 4u) != 0u;\n    if (isShip) {\n      if (ta.x == selfId) {\n        continue;\n      }\n      if ((tb.z & 1u) != 0u || (tb.z & 2u) != 0u) {\n        continue;\n      }\n    } else if (!isRock) {\n      if ((kind & 8u) == 0u || (kind & 32u) == 0u) {\n        continue;\n      }\n    }\n    let tf = tgtF[t].v;\n    let tt = seg_circle(fa.x, fa.y, fa.z, fa.w, tf.x, tf.y, tf.z + segR + MARGIN);\n    if (tt > 1.0) {\n      continue;\n    }\n    if (n >= p.slice) {\n      trunc = true;\n      continue;\n    }\n    var flags = select(select(64u | 2u, 64u | 4u, isShip), 64u | 1u, isRock);\n    if (isShip && tf.w > 0.0) {\n      let ts = seg_circle(fa.x, fa.y, fa.z, fa.w, tf.x, tf.y, tf.w + segR + MARGIN);\n      if (ts <= 1.0) {\n        flags |= 8u;\n      }\n    }\n    let o = (s * p.slice + n) * 8u;\n    events[o] = ua.x;\n    events[o + 1u] = ua.y;\n    events[o + 2u] = t;\n    events[o + 3u] = bitcast<u32>(tt);\n    events[o + 4u] = flags;\n    events[o + 5u] = ta.x;\n    events[o + 6u] = ta.y;\n    events[o + 7u] = ta.z;\n    n++;\n  }\n  counts[s] = n;\n  if (trunc) {\n    atomicAdd(&stat[1], 1u);\n  }\n  atomicAdd(&stat[0], n);\n}\n";
// VF-023 Step 5 — ordered impact protocol on GPU (candidate generation only).
// The impacts kernel (modular/js/shaders/impact.wgsl) is embedded above as the
// IMPACT literal exactly like MOTION/TOPOLOGY/BRIDGE: tools/embed_wgsl.mjs
// --write regenerates it from the canonical file and tools/regress_wgsl.mjs W2
// fails whenever the two differ. Embedding instead of fetching over HTTP is what
// makes the single-file build self-contained and leaves no W2-style drift
// unguarded. Canonical source: modular/js/shaders/impact.wgsl (verbatim WGSL,
// UTF-8, LF, trailing newline). One thread per projectile segment; fixed-size
// per-segment event slices (IMPACT_SLICE x IMPACT_RECORD_STRIDE u32, see the
// header comment in impact.wgsl for the stride-8 record layout). The ONLY
// atomics are the order-free stat[total,overflows] counters. Host-side key
// schema impactEventKey (worldEpoch:tick:processingOrdinal:contactOrdinal:
// phase:seq) is stamped by recordImpactCommit; seq is host-atomic in drain
// order, so the GPU only needs (processingOrdinal, contactOrdinal) pack order.
const IMPACT_RECORD_STRIDE=8;
const IMPACT_SLICE=64;
const IMPACTS_LAYOUT_DOC="impacts: bindings 0=uniform(P nSeg/nTgt/slice/pad), 1=ro SegF(a=sx,sy,ex,ey/b=r), 2=ro SegU(a=proc,contact,srcId,flags(b0=srcWreck)/b=siteSrc,0,0,0), 3=ro TgtF(v=x,y,bound0,shieldMax,x=x,y,bound,hullRev/0xFFFFFFFF,b=shieldRev,gen>>1&0x7fffffff|isWreck<<31), 4=ro TgtU(a=id,gen,rev,kind(b0=alive,b1=rock,b2=ship,b3=debris,b4=station,b5=debrisFresh)/b=aliveFlag,sourceId/fresh,0,0), 5=rw events(slice*8 u32 per segment), 6=rw stat[total,overflows], 7=rw counts(nSeg); entry: emit_impacts; stride8: [proc,contact,slot,tBits,flags(b0=rock,b1=ship,b2=debris,b3=shieldPossible),id,gen,hullRev]";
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
  const wantTs=opts.timestamp!==false&&!!(adapter.features&&adapter.features.has('timestamp-query'));
  const device=await adapter.requestDevice(wantTs?{label,requiredFeatures:['timestamp-query']}:{label});
  const ctx=new GpuContext(adapter,device,{label,powerPreference,owned:true});
  ctx.timestampSupported=wantTs&&!!(device.features&&device.features.has('timestamp-query'));
  return ctx;
 }
 // Test/hook injection path: drops the underlying device so the owners'
 // device-lost handlers run their normal fallback exactly once.
 loseDevice(){if(this.disposed)return;try{this.device.destroy();}catch{}}
 dispose(){if(this.disposed)return;this.disposed=true;this._listeners.clear();if(this.owned){try{this.device.destroy();}catch{}}}
}
function isGpuContext(o){return !!o&&typeof o==='object'&&(o instanceof GpuContext||(o.device&&o.adapter&&typeof o.dispose==='function'&&typeof o.onLost==='function'&&typeof o.loseDevice==='function'));}
class ComputeEngine{
 constructor(device,adapter,ctx=null){this.device=device;this.adapter=adapter;this._ctx=ctx||null;this._ownsDevice=!ctx;this.ready=false;this.disposed=false;this.busy=false;this.buffers=[];this.motionCapacity=0;this.rockCapacity=0;this.topologyCapacity=0;this.cellCapacity=0;this.jobCapacity=0;this.selfTests=[];this.errors=[];this.metrics={motionDispatches:0,topologyDispatches:0,actors:0,readbackMs:0,dispatchMs:0,motionSubmitMs:0,motionWaitMs:0,motionGpuMs:null,topologySubmitMs:0,topologyWaitMs:0,topologyGpuMs:null,bufferMiB:0,topologyCells:0};this.onLost=null;this.onError=null;this._motionCount=0;this._paramsBuf=null;this._paramsU32=null;this._paramsF32=null;this._rockRev=-1;this._rockLen=-1;this.rockUploads=0;this.rockUploadBytes=0;}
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
// Impacts (VF-023 Step 5) compiles lazily via ensureImpacts(): the kernel
// source is the embedded IMPACT literal, which tools/embed_wgsl.mjs keeps
// byte-identical to shaders/impact.wgsl, so nothing is fetched over HTTP and
// the single-file build works offline. ensureImpacts() is idempotent.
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
 dispatch(encoder,pipeline,binding,groups,ts){
  const pass=ts?encoder.beginComputePass({timestampWrites:{querySet:ts.set,beginningOfPassWriteIndex:ts.begin,endOfPassWriteIndex:ts.end}}):encoder.beginComputePass();
  pass.setPipeline(pipeline);pass.setBindGroup(0,binding);pass.dispatchWorkgroups(groups);pass.end();
 }
// Opt-in GPU timestamp profiling (Step 1): wraps profiled dispatches with
// GPUQuerySet timestamp writes and resolves one (start,end) pair per pass
// into ms via encoder.resolveQuerySet. Disabled by default: when off, no
// query set exists and dispatch() takes the plain-pass branch (zero cost).
// Same serial model as read(): one resolve buffer at a time, no overlap.
 profilePasses(on){
  const supported=this.timestampSupported();
  if(on&&!supported)return{supported:false,enabled:false};
  if(on===undefined)return{supported,enabled:this._profiling===true};
  if(!on){this._profiling=false;return{supported,enabled:false};}
  if(!this._tsSet){
   try{
    this._tsSet=this.device.createQuerySet({type:'timestamp',count:64});
    this._tsResolve=this.buffer(64*8,GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC,'Timestamp resolve');
    this._tsRead=this.buffer(64*8,GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST,'Timestamp readback');
    this.memory();
   }catch(e){this._tsSet=null;return{supported:false,enabled:false,error:String((e&&e.message)||e).slice(0,160)};}
  }
  this._profiling=true;return{supported,enabled:true};
 }
 timestampSupported(){
  try{
   if(this._ctx&&this._ctx.timestampSupported!==undefined)return this._ctx.timestampSupported===true;
   return !!(this.device.features&&this.device.features.has('timestamp-query'));
  }catch{return false;}
 }
// Per-dispatch timestamp pairs: each dispatch() opens its own compute pass,
// so each measured dispatch gets one (begin,end) query pair from the 64-slot
// set and the spans are summed. Chains longer than 32 dispatches profile the
// first 32 only (motion peaks near 18 dispatches with collisionPasses=3 plus
// the bridge projection, so nothing is cut in practice).
async _tsResolveMs(encoder,pairs){
 if(!pairs.length)return null;
 encoder.resolveQuerySet(this._tsSet,0,pairs.length*2,this._tsResolve,0);
 encoder.copyBufferToBuffer(this._tsResolve,0,this._tsRead,0,pairs.length*2*8);
 return pairs;
}
async _tsReadMs(pairs){
 if(!pairs)return null;
 let period=1;try{period=this.device.limits.timestampPeriod||1;}catch{}
 // read() stamps metrics.readbackMs with whichever await ran last; the
 // timestamp readback must not clobber the motion/topology readback timing,
 // so the caller's value is preserved across this diagnostic read.
 const keepReadbackMs=this.metrics.readbackMs;
 try{
  const stamps=await this.read(this._tsRead,pairs.length*2*8,BigUint64Array);
  let total=0;
  for(let k=0;k<pairs.length;k++){
   const a=stamps[k*2],b=stamps[k*2+1];
   if(b>a)total+=Number(b-a)*period/1e6;
  }
  return total;
 }catch{return null;}
 finally{this.metrics.readbackMs=keepReadbackMs;}
}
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
   const prof=this._profiling===true&&this._tsSet?{_pairs:[]}:null;
   const tsTake=()=>{if(!prof)return null;const i=prof._pairs.length;if(i>=32)return null;prof._pairs.push(1);return{set:this._tsSet,begin:i*2,end:i*2+1};};
   // Heads are generation-stamped: rebuild = one tick kernel + one insertion per
   // actor. The full clear only runs once per 4096-rebuild generation cycle, when
   // the stamp space wraps and stale entries could alias. Fresh head buffers also
   // need a clear: their initial zeros are valid actor-0 heads at stamp zero.
   // Consumers then read each cell in (cell, index)-sorted order, so results
   // never depend on insertion timing. One pass per dispatch is required —
   // dispatches inside a pass may run concurrently, and this pipeline is a
   // strict dependency chain (tick_gen -> build_grid -> integrate -> collide).
   const rebuild=()=>{const bg=this.bindings[index],g=this._gridRebuilds=(this._gridRebuilds|0)+1;if(this._needsGridClear||g%4096===1){this.dispatch(enc,this.motionPipelines.clear_grid,bg,Math.ceil(cells/128),tsTake());this._needsGridClear=false;}this.dispatch(enc,this.motionPipelines.tick_gen,bg,1,tsTake());this.dispatch(enc,this.motionPipelines.build_grid,bg,Math.ceil(n/128),tsTake());};
   rebuild();this.dispatch(enc,this.motionPipelines.integrate,this.bindings[index],Math.ceil(n/64),tsTake());index=1-index;
   for(let k=0;k<collisionPasses;k++){rebuild();this.dispatch(enc,this.motionPipelines.collide,this.bindings[index],Math.ceil(n/64),tsTake());index=1-index;}
   enc.copyBufferToBuffer(index===0?this.a:this.b,0,this.readback,0,bytes);const tsPairs=prof?prof._pairs.map((_,k)=>k):null;if(prof&&tsPairs.length)await this._tsResolveMs(enc,tsPairs);d.queue.submit([enc.finish()]);this.metrics.motionSubmitMs=performance.now()-submitBegin; // motionSubmitMs: first encode -> queue.submit return; CPU encode+enqueue only, not GPU execution
   const finalIsA=index===0;this._finalBuf=finalIsA?this.a:this.b;this._finalIsA=finalIsA;this._finalN=n;
   const waitBegin=performance.now();const out=await this.read(this.readback,bytes);this.metrics.motionWaitMs=performance.now()-waitBegin;
   if(prof&&tsPairs.length){try{this.metrics.motionGpuMs=await this._tsReadMs(tsPairs);}catch{this.metrics.motionGpuMs=null;}}
   this.bump('motionReadbackBytes',bytes);
   this._motionCount=(this._motionCount|0)+1;
   if(this._motionCount%VALIDATE_EVERY===1){for(let i=0;i<n;i++){const at=i*STRIDE;for(const k of VALIDATE_FIELDS)if(!Number.isFinite(out[at+k]))throw new Error('Non-finite GPU output for actor '+i+'.');if(out[at+F.ID]!==data[at+F.ID])throw new Error('GPU output actor mapping mismatch.');}}
   else{if(out[F.ID]!==data[F.ID])throw new Error('GPU output actor mapping mismatch.');if(n>1){const at=(n-1)*STRIDE;if(out[at+F.ID]!==data[at+F.ID])throw new Error('GPU output actor mapping mismatch.');}}
   const lm=this.lastMotion={mode:'full',actors:n,uploadBytes:up.bytes+64+rockBytes,readbackBytes:bytes,savedBytes:up.saved};this.pushTelemetry(lm);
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
  const prof=this._profiling===true&&this._tsSet?{_pairs:[]}:null;
  const tsTake=()=>{if(!prof)return null;const i=prof._pairs.length;if(i>=32)return null;prof._pairs.push(1);return{set:this._tsSet,begin:i*2,end:i*2+1};};
  // Same strict dependency chain as motion(): tick_gen -> build_grid ->
  // integrate -> collide, one pass per dispatch (dispatches inside a pass may
  // run concurrently). Heads stay generation-stamped; the full clear runs once
  // per 4096-rebuild generation cycle, and whenever the head buffer is
  // allocated. Consumers read cells in (cell, index)-sorted order.
  const rebuild=()=>{const bg=this.bindings[index],g=this._gridRebuilds=(this._gridRebuilds|0)+1;if(this._needsGridClear||g%4096===1){this.dispatch(enc,this.motionPipelines.clear_grid,bg,Math.ceil(cells/128),tsTake());this._needsGridClear=false;}this.dispatch(enc,this.motionPipelines.tick_gen,bg,1,tsTake());this.dispatch(enc,this.motionPipelines.build_grid,bg,Math.ceil(n/128),tsTake());};
  rebuild();this.dispatch(enc,this.motionPipelines.integrate,this.bindings[index],Math.ceil(n/64),tsTake());index=1-index;
  for(let k=0;k<collisionPasses;k++){rebuild();this.dispatch(enc,this.motionPipelines.collide,this.bindings[index],Math.ceil(n/64),tsTake());index=1-index;}
  const finalIsA=index===0;this._finalBuf=finalIsA?this.a:this.b;this._finalIsA=finalIsA;this._finalN=n;
  const viewBytes=n*VIEW_STRIDE*4;d.queue.writeBuffer(this.viewParams,0,new Uint32Array([n,0,0,0]));this.dispatch(enc,this.bridgePipeline,this.viewBindings[finalIsA?0:1],Math.ceil(n/64),tsTake());enc.copyBufferToBuffer(this.view,0,this.viewRead,0,viewBytes);const tsPairs=prof?prof._pairs.map((_,k)=>k):null;if(prof&&tsPairs.length)await this._tsResolveMs(enc,tsPairs);d.queue.submit([enc.finish()]);this.metrics.motionSubmitMs=performance.now()-submitBegin; // motionSubmitMs: encode -> submit return; CPU-side only
  const waitBegin=performance.now();const out=await this.read(this.viewRead,viewBytes);this.metrics.motionWaitMs=performance.now()-waitBegin; // motionWaitMs: readback await; not pure GPU time
  if(prof&&tsPairs.length){try{this.metrics.motionGpuMs=await this._tsReadMs(tsPairs);}catch{this.metrics.motionGpuMs=null;}}
  this.bump('motionReadbackBytes',viewBytes);
  this._motionCount=(this._motionCount|0)+1;
  if(this._motionCount%VALIDATE_EVERY===1){for(let i=0;i<n;i++){const at=i*STRIDE,k=i*VIEW_STRIDE;for(let j=0;j<VIEW_STRIDE-1;j++)if(!Number.isFinite(out[k+j]))throw new Error('Non-finite GPU output for actor '+i+'.');if(out[k+VIEW.ID]!==data[at+F.ID])throw new Error('GPU output actor mapping mismatch.');}}
   else{if(out[VIEW.ID]!==data[F.ID])throw new Error('GPU output actor mapping mismatch.');if(n>1){const k=(n-1)*VIEW_STRIDE,at=(n-1)*STRIDE;if(out[k+VIEW.ID]!==data[at+F.ID])throw new Error('GPU output actor mapping mismatch.');}}
   const lm=this.lastMotion={mode:'compact',actors:n,uploadBytes:up.bytes+64+rockBytes,readbackBytes:viewBytes,savedBytes:up.saved};this.pushTelemetry(lm);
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
impactsStatus(){return{recordStride:IMPACT_RECORD_STRIDE,slice:IMPACT_SLICE,entry:'emit_impacts',lifecycleEntry:'advance_rounds',pdEntry:'emit_pd',blastEntry:'emit_blast',beamEntry:'emit_beam',alive:'u8 per segment (1=alive)',bindings:['P','SegF','SegU','TgtF','TgtU','events','stat','counts']};}
// VF-023 Step 5 engine methods: lazy impacts pipeline + candidate generation.
// ensureImpacts() compiles impact.wgsl from the embedded IMPACT literal on
// first use and allocates persistent buffers grown, never shrunk.
// impactsCandidates() packs one thread per segment, dispatches emit_impacts,
// reads the fixed slices back chunk-by-chunk (host passes impactBufferCap-sized
// reads), validates nothing GPU-side beyond the conservative bound test, and
// returns {records:Uint32Array, counts:Uint32Array, total, overflows, nSeg,
// nTgt}. The caller (03-main __test hooks) does host validation + commit.
async ensureImpacts(nSeg,nTgt){
 if(this.disposed)throw new Error('Compute device has been disposed.');
 if(!this.impactsPipeline){
  const d=this.device;
  // Embedded kernel source (the IMPACT literal at the top of this file): kept
  // byte-identical to shaders/impact.wgsl by tools/embed_wgsl.mjs and gated
  // by tools/regress_wgsl.mjs W2, so no HTTP fetch is involved and the
  // single-file build stays self-contained.
  if(!IMPACT)throw new Error('Impacts kernel source is empty; run: node tools/embed_wgsl.mjs --write. CPU candidate path remains authoritative.');
  const module=await this.shader(IMPACT,'Ballistic impacts WGSL');this.impactsModule=module;
  this.impactsLayout=d.createBindGroupLayout({label:'Impacts resources',entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:'uniform',minBindingSize:32}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:'read-only-storage'}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:'read-only-storage'}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:'read-only-storage'}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:'read-only-storage'}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:'storage'}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:'storage'}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:'storage'}}]});
  this.impactsPipeline=await d.createComputePipelineAsync({label:'Voidfront emit_impacts',layout:d.createPipelineLayout({bindGroupLayouts:[this.impactsLayout]}),compute:{module,entryPoint:'emit_impacts'}});
 }
 const seg=Math.max(1,nSeg|0),tgt=Math.max(0,nTgt|0),slice=IMPACT_SLICE;
 const segFBytes=nextPow(seg*32),segUBytes=nextPow(seg*32),tgtFBytes=nextPow(Math.max(16,tgt*32)),tgtUBytes=nextPow(Math.max(16,tgt*32));
 const evBytes=nextPow(Math.max(16,seg*slice*IMPACT_RECORD_STRIDE*4)),ctBytes=nextPow(Math.max(16,seg*4));
 const max=this.device.limits.maxStorageBufferBindingSize;
 if([segFBytes,segUBytes,tgtFBytes,tgtUBytes,evBytes,ctBytes].some(s=>s>max))throw new Error('Impacts batch exceeds this adapter\u2019s storage-buffer limit.');
 let dirty=false;
 if((this.impactsSeg|0)<seg){for(const b of [this.impSegF,this.impSegU,this.impEvents,this.impEventsRead,this.impCounts,this.impCountsRead])this.destroyBuffer(b);this.impSegF=this.buffer(segFBytes,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,'Impacts segments F');this.impSegU=this.buffer(segUBytes,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,'Impacts segments U');this.impEvents=this.buffer(evBytes,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC,'Impacts events');this.impEventsRead=this.buffer(evBytes,GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST,'Impacts events readback');this.impCounts=this.buffer(ctBytes,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC,'Impacts counts');this.impCountsRead=this.buffer(ctBytes,GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST,'Impacts counts readback');this.impactsSeg=seg;dirty=true;}
 if((this.impactsTgt|0)<Math.max(1,tgt)){for(const b of [this.impTgtF,this.impTgtU])this.destroyBuffer(b);this.impTgtF=this.buffer(tgtFBytes,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,'Impacts targets F');this.impTgtU=this.buffer(tgtUBytes,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,'Impacts targets U');this.impactsTgt=Math.max(1,tgt);dirty=true;}
 if(!this.impactsParams)this.impactsParams=this.buffer(32,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,'Impacts parameters');
 if(!this.impactsStat)this.impactsStat=this.buffer(32,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC,'Impacts stats');
 if(!this.impactsStatRead)this.impactsStatRead=this.buffer(32,GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST,'Impacts stats readback');
 if(dirty||!this.impactsBind||!this.impTgtF||!this.impTgtU){if(!this.impTgtF||!this.impTgtU){this.impTgtF=this.buffer(tgtFBytes,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,'Impacts targets F');this.impTgtU=this.buffer(tgtUBytes,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,'Impacts targets U');this.impactsTgt=Math.max(1,tgt);}this.impactsBind=this.device.createBindGroup({layout:this.impactsLayout,entries:[{binding:0,resource:{buffer:this.impactsParams}},{binding:1,resource:{buffer:this.impSegF}},{binding:2,resource:{buffer:this.impSegU}},{binding:3,resource:{buffer:this.impTgtF}},{binding:4,resource:{buffer:this.impTgtU}},{binding:5,resource:{buffer:this.impEvents}},{binding:6,resource:{buffer:this.impactsStat}},{binding:7,resource:{buffer:this.impCounts}}]});this.memory();}
}
async impactsCandidates(segF,segU,tgtF,tgtU,{chunkRecords=512}={}){
 if(this.disposed)throw new Error('Compute device has been disposed.');if(this.busy)throw new Error('Overlapping compute submissions are not allowed.');
 const nSeg=segF.length>>>3,nTgt=tgtU.length>>>3;
 if(!nSeg||segU.length>>>3!==nSeg||tgtF.length>>>3!==nTgt||tgtU.length>>>3!==nTgt)throw new Error('Invalid impacts scene shape.');
 await this.ensureImpacts(nSeg,nTgt);
 this.busy=true;
 try{
  const slice=IMPACT_SLICE,d=this.device;
  d.queue.writeBuffer(this.impSegF,0,new Float32Array(segF.buffer,segF.byteOffset,Math.min(segF.length,(this.impSegF.size/4)|0)));
  d.queue.writeBuffer(this.impSegU,0,new Uint32Array(segU.buffer,segU.byteOffset,Math.min(segU.length,(this.impSegU.size/4)|0)));
  d.queue.writeBuffer(this.impTgtF,0,new Float32Array(tgtF.buffer,tgtF.byteOffset,Math.min(tgtF.length,(this.impTgtF.size/4)|0)));d.queue.writeBuffer(this.impTgtU,0,new Uint32Array(tgtU.buffer,tgtU.byteOffset,Math.min(tgtU.length,(this.impTgtU.size/4)|0)));
  d.queue.writeBuffer(this.impactsParams,0,new Uint32Array([nSeg,nTgt,slice,0]));
  const begin=performance.now();
  const enc=d.createCommandEncoder({label:'Voidfront impacts candidates'});
  enc.clearBuffer(this.impEvents,0,nSeg*slice*IMPACT_RECORD_STRIDE*4);
  enc.clearBuffer(this.impactsStat,0,32);enc.clearBuffer(this.impCounts,0,nSeg*4);
  this.dispatch(enc,this.impactsPipeline,this.impactsBind,Math.ceil(nSeg/64));
  enc.copyBufferToBuffer(this.impCounts,0,this.impCountsRead,0,nSeg*4);
  enc.copyBufferToBuffer(this.impactsStat,0,this.impactsStatRead,0,8);
  d.queue.submit([enc.finish()]);this.metrics.impactSubmitMs=performance.now()-begin;
  const counts=await this.read(this.impCountsRead,nSeg*4,Uint32Array);
  const stat=await this.read(this.impactsStatRead,8,Uint32Array);
  let total=0;for(let i=0;i<nSeg;i++)total+=counts[i]|0;
  const overflows=stat[1]|0;
  const strideRecs=slice*IMPACT_RECORD_STRIDE,all=new Uint32Array(total*IMPACT_RECORD_STRIDE|0);
  const per=Math.max(1,Math.floor(chunkRecords/strideRecs)*strideRecs||strideRecs);
  let dst=0;
  for(let s0=0;s0<nSeg;s0+=Math.max(1,Math.floor(per/strideRecs))){
   const s1=Math.min(nSeg,s0+Math.max(1,Math.floor(per/strideRecs)));
   const bytes=(s1-s0)*strideRecs*4,enc2=d.createCommandEncoder({label:'Voidfront impacts readback chunk'});
   enc2.copyBufferToBuffer(this.impEvents,s0*strideRecs*4,this.impEventsRead,s0*strideRecs*4,bytes);
   d.queue.submit([enc2.finish()]);
   const part=await this.read(this.impEventsRead,bytes,Uint32Array);
   for(let s=s0;s<s1;s++){const n=counts[s]|0;if(!n)continue;all.set(part.subarray((s-s0)*strideRecs,(s-s0)*strideRecs+n*IMPACT_RECORD_STRIDE),dst);dst+=n*IMPACT_RECORD_STRIDE;}
  }
  this.bump('impactTicks',1);this.metrics.impactDispatches=(this.metrics.impactDispatches|0)+1;this.metrics.impactRecords=(this.metrics.impactRecords|0)+total;
  return {records:all,counts,nSeg,nTgt,total,overflows};
 }finally{this.busy=false;}
}
// VF-025 Step 7a engine method: PD interception candidates (emit_pd). Same
// buffers/layout as impactsCandidates; the PD pack reinterprets the words
// (see impact.wgsl header). Returns {records,counts,total,overflows,nSeg,
// nTgt}. Zero behavior change when unused.
async pdIntercepts(segF,segU,tgtF,tgtU,{chunkRecords=512}={}){
 if(this.disposed)throw new Error('Compute device has been disposed.');if(this.busy)throw new Error('Overlapping compute submissions are not allowed.');
 const nSeg=segF.length>>>3,nTgt=tgtU.length>>>3;
 if(!nSeg||segU.length>>>3!==nSeg||tgtF.length>>>3!==nTgt||tgtU.length>>>3!==nTgt)throw new Error('Invalid PD scene shape.');
 await this.ensureImpacts(nSeg,nTgt);
 if(!this.pdPipeline){this.pdPipeline=await this.device.createComputePipelineAsync({label:'Voidfront emit_pd',layout:this.device.createPipelineLayout({bindGroupLayouts:[this.impactsLayout]}),compute:{module:this.impactsModule,entryPoint:'emit_pd'}});}
 this.busy=true;
 try{
  const slice=IMPACT_SLICE,d=this.device;
  d.queue.writeBuffer(this.impSegF,0,new Float32Array(segF.buffer,segF.byteOffset,Math.min(segF.length,(this.impSegF.size/4)|0)));
  d.queue.writeBuffer(this.impSegU,0,new Uint32Array(segU.buffer,segU.byteOffset,Math.min(segU.length,(this.impSegU.size/4)|0)));
  d.queue.writeBuffer(this.impTgtF,0,new Float32Array(tgtF.buffer,tgtF.byteOffset,Math.min(tgtF.length,(this.impTgtF.size/4)|0)));d.queue.writeBuffer(this.impTgtU,0,new Uint32Array(tgtU.buffer,tgtU.byteOffset,Math.min(tgtU.length,(this.impTgtU.size/4)|0)));
  d.queue.writeBuffer(this.impactsParams,0,new Uint32Array([nSeg,nTgt,slice,0]));
  const begin=performance.now();
  const enc=d.createCommandEncoder({label:'Voidfront PD candidates'});
  enc.clearBuffer(this.impEvents,0,nSeg*slice*IMPACT_RECORD_STRIDE*4);
  enc.clearBuffer(this.impactsStat,0,32);enc.clearBuffer(this.impCounts,0,nSeg*4);
  this.dispatch(enc,this.pdPipeline,this.impactsBind,Math.ceil(nSeg/64));
  enc.copyBufferToBuffer(this.impCounts,0,this.impCountsRead,0,nSeg*4);
  enc.copyBufferToBuffer(this.impactsStat,0,this.impactsStatRead,0,8);
  d.queue.submit([enc.finish()]);this.metrics.impactSubmitMs=performance.now()-begin;
  const counts=await this.read(this.impCountsRead,nSeg*4,Uint32Array);
  const stat=await this.read(this.impactsStatRead,8,Uint32Array);
  let total=0;for(let i=0;i<nSeg;i++)total+=counts[i]|0;
  const overflows=stat[1]|0;
  const strideRecs=slice*IMPACT_RECORD_STRIDE,all=new Uint32Array(total*IMPACT_RECORD_STRIDE|0);
  const per=Math.max(1,Math.floor(chunkRecords/strideRecs)*strideRecs||strideRecs);
  let dst=0;
  for(let s0=0;s0<nSeg;s0+=Math.max(1,Math.floor(per/strideRecs))){
   const s1=Math.min(nSeg,s0+Math.max(1,Math.floor(per/strideRecs)));
   const bytes=(s1-s0)*strideRecs*4,enc2=d.createCommandEncoder({label:'Voidfront PD readback chunk'});
   enc2.copyBufferToBuffer(this.impEvents,s0*strideRecs*4,this.impEventsRead,s0*strideRecs*4,bytes);
   d.queue.submit([enc2.finish()]);
   const part=await this.read(this.impEventsRead,bytes,Uint32Array);
   for(let s=s0;s<s1;s++){const n=counts[s]|0;if(!n)continue;all.set(part.subarray((s-s0)*strideRecs,(s-s0)*strideRecs+n*IMPACT_RECORD_STRIDE),dst);dst+=n*IMPACT_RECORD_STRIDE;}
  }
  this.bump('impactTicks',1);this.metrics.impactDispatches=(this.metrics.impactDispatches|0)+1;this.metrics.impactRecords=(this.metrics.impactRecords|0)+total;
  return {records:all,counts,nSeg,nTgt,total,overflows};
 }finally{this.busy=false;}
}
// VF-025 Step 7b engine method: blast/AoE candidates (emit_blast). Same
// buffers/layout as pdIntercepts; the blast pack reinterprets the words
// (see impact.wgsl header). Returns {records,counts,total,overflows,nSeg,
// nTgt}. Zero behavior change when unused.
async blastCandidates(segF,segU,tgtF,tgtU,{chunkRecords=512}={}){
 if(this.disposed)throw new Error('Compute device has been disposed.');if(this.busy)throw new Error('Overlapping compute submissions are not allowed.');
 const nSeg=segF.length>>>3,nTgt=tgtU.length>>>3;
 if(!nSeg||segU.length>>>3!==nSeg||tgtF.length>>>3!==nTgt||tgtU.length>>>3!==nTgt)throw new Error('Invalid blast scene shape.');
 await this.ensureImpacts(nSeg,nTgt);
 if(!this.blastPipeline){this.blastPipeline=await this.device.createComputePipelineAsync({label:'Voidfront emit_blast',layout:this.device.createPipelineLayout({bindGroupLayouts:[this.impactsLayout]}),compute:{module:this.impactsModule,entryPoint:'emit_blast'}});}
 this.busy=true;
 try{
  const slice=IMPACT_SLICE,d=this.device;
  d.queue.writeBuffer(this.impSegF,0,new Float32Array(segF.buffer,segF.byteOffset,Math.min(segF.length,(this.impSegF.size/4)|0)));
  d.queue.writeBuffer(this.impSegU,0,new Uint32Array(segU.buffer,segU.byteOffset,Math.min(segU.length,(this.impSegU.size/4)|0)));
  d.queue.writeBuffer(this.impTgtF,0,new Float32Array(tgtF.buffer,tgtF.byteOffset,Math.min(tgtF.length,(this.impTgtF.size/4)|0)));d.queue.writeBuffer(this.impTgtU,0,new Uint32Array(tgtU.buffer,tgtU.byteOffset,Math.min(tgtU.length,(this.impTgtU.size/4)|0)));
  d.queue.writeBuffer(this.impactsParams,0,new Uint32Array([nSeg,nTgt,slice,0]));
  const begin=performance.now();
  const enc=d.createCommandEncoder({label:'Voidfront blast candidates'});
  enc.clearBuffer(this.impEvents,0,nSeg*slice*IMPACT_RECORD_STRIDE*4);
  enc.clearBuffer(this.impactsStat,0,32);enc.clearBuffer(this.impCounts,0,nSeg*4);
  this.dispatch(enc,this.blastPipeline,this.impactsBind,Math.ceil(nSeg/64));
  enc.copyBufferToBuffer(this.impCounts,0,this.impCountsRead,0,nSeg*4);
  enc.copyBufferToBuffer(this.impactsStat,0,this.impactsStatRead,0,8);
  d.queue.submit([enc.finish()]);this.metrics.impactSubmitMs=performance.now()-begin;
  const counts=await this.read(this.impCountsRead,nSeg*4,Uint32Array);
  const stat=await this.read(this.impactsStatRead,8,Uint32Array);
  let total=0;for(let i=0;i<nSeg;i++)total+=counts[i]|0;
  const overflows=stat[1]|0;
  const strideRecs=slice*IMPACT_RECORD_STRIDE,all=new Uint32Array(total*IMPACT_RECORD_STRIDE|0);
  const per=Math.max(1,Math.floor(chunkRecords/strideRecs)*strideRecs||strideRecs);
  let dst=0;
  for(let s0=0;s0<nSeg;s0+=Math.max(1,Math.floor(per/strideRecs))){
   const s1=Math.min(nSeg,s0+Math.max(1,Math.floor(per/strideRecs)));
   const bytes=(s1-s0)*strideRecs*4,enc2=d.createCommandEncoder({label:'Voidfront blast readback chunk'});
   enc2.copyBufferToBuffer(this.impEvents,s0*strideRecs*4,this.impEventsRead,s0*strideRecs*4,bytes);
   d.queue.submit([enc2.finish()]);
   const part=await this.read(this.impEventsRead,bytes,Uint32Array);
   for(let s=s0;s<s1;s++){const n=counts[s]|0;if(!n)continue;all.set(part.subarray((s-s0)*strideRecs,(s-s0)*strideRecs+n*IMPACT_RECORD_STRIDE),dst);dst+=n*IMPACT_RECORD_STRIDE;}
  }
  this.bump('impactTicks',1);this.metrics.impactDispatches=(this.metrics.impactDispatches|0)+1;this.metrics.impactRecords=(this.metrics.impactRecords|0)+total;
  return {records:all,counts,nSeg,nTgt,total,overflows};
 }finally{this.busy=false;}
}
// VF-025 Step 7c engine method: beam swept-segment candidates (emit_beam).
// Same buffers/layout as blastCandidates; the beam pack reinterprets the
// words (see impact.wgsl emit_beam header). Returns {records,counts,total,
// overflows,nSeg,nTgt}. Zero behavior change when unused.
async beamCandidates(segF,segU,tgtF,tgtU,{chunkRecords=512}={}){
 if(this.disposed)throw new Error('Compute device has been disposed.');if(this.busy)throw new Error('Overlapping compute submissions are not allowed.');
 const nSeg=segF.length>>>3,nTgt=tgtU.length>>>3;
 if(!nSeg||segU.length>>>3!==nSeg||tgtF.length>>>3!==nTgt||tgtU.length>>>3!==nTgt)throw new Error('Invalid beam scene shape.');
 await this.ensureImpacts(nSeg,nTgt);
 if(!this.beamPipeline){this.beamPipeline=await this.device.createComputePipelineAsync({label:'Voidfront emit_beam',layout:this.device.createPipelineLayout({bindGroupLayouts:[this.impactsLayout]}),compute:{module:this.impactsModule,entryPoint:'emit_beam'}});}
 this.busy=true;
 try{
  const slice=IMPACT_SLICE,d=this.device;
  d.queue.writeBuffer(this.impSegF,0,new Float32Array(segF.buffer,segF.byteOffset,Math.min(segF.length,(this.impSegF.size/4)|0)));
  d.queue.writeBuffer(this.impSegU,0,new Uint32Array(segU.buffer,segU.byteOffset,Math.min(segU.length,(this.impSegU.size/4)|0)));
  d.queue.writeBuffer(this.impTgtF,0,new Float32Array(tgtF.buffer,tgtF.byteOffset,Math.min(tgtF.length,(this.impTgtF.size/4)|0)));d.queue.writeBuffer(this.impTgtU,0,new Uint32Array(tgtU.buffer,tgtU.byteOffset,Math.min(tgtU.length,(this.impTgtU.size/4)|0)));
  d.queue.writeBuffer(this.impactsParams,0,new Uint32Array([nSeg,nTgt,slice,0]));
  const begin=performance.now();
  const enc=d.createCommandEncoder({label:'Voidfront beam candidates'});
  enc.clearBuffer(this.impEvents,0,nSeg*slice*IMPACT_RECORD_STRIDE*4);
  enc.clearBuffer(this.impactsStat,0,32);enc.clearBuffer(this.impCounts,0,nSeg*4);
  this.dispatch(enc,this.beamPipeline,this.impactsBind,Math.ceil(nSeg/64));
  enc.copyBufferToBuffer(this.impCounts,0,this.impCountsRead,0,nSeg*4);
  enc.copyBufferToBuffer(this.impactsStat,0,this.impactsStatRead,0,8);
  d.queue.submit([enc.finish()]);this.metrics.impactSubmitMs=performance.now()-begin;
  const counts=await this.read(this.impCountsRead,nSeg*4,Uint32Array);
  const stat=await this.read(this.impactsStatRead,8,Uint32Array);
  let total=0;for(let i=0;i<nSeg;i++)total+=counts[i]|0;
  const overflows=stat[1]|0;
  const strideRecs=slice*IMPACT_RECORD_STRIDE,all=new Uint32Array(total*IMPACT_RECORD_STRIDE|0);
  const per=Math.max(1,Math.floor(chunkRecords/strideRecs)*strideRecs||strideRecs);
  let dst=0;
  for(let s0=0;s0<nSeg;s0+=Math.max(1,Math.floor(per/strideRecs))){
   const s1=Math.min(nSeg,s0+Math.max(1,Math.floor(per/strideRecs)));
   const bytes=(s1-s0)*strideRecs*4,enc2=d.createCommandEncoder({label:'Voidfront beam readback chunk'});
   enc2.copyBufferToBuffer(this.impEvents,s0*strideRecs*4,this.impEventsRead,s0*strideRecs*4,bytes);
   d.queue.submit([enc2.finish()]);
   const part=await this.read(this.impEventsRead,bytes,Uint32Array);
   for(let s=s0;s<s1;s++){const n=counts[s]|0;if(!n)continue;all.set(part.subarray((s-s0)*strideRecs,(s-s0)*strideRecs+n*IMPACT_RECORD_STRIDE),dst);dst+=n*IMPACT_RECORD_STRIDE;}
  }
  this.bump('impactTicks',1);this.metrics.impactDispatches=(this.metrics.impactDispatches|0)+1;this.metrics.impactRecords=(this.metrics.impactRecords|0)+total;
  return {records:all,counts,nSeg,nTgt,total,overflows};
 }finally{this.busy=false;}
}
// VF-024 Step 6 engine method: full ballistic lifecycle (advance_rounds).
// Same buffers as impactsCandidates; segU.b carries (siteSrc, ageBits,
// fuseBits, maxAgeBits) bits and the uniform carries (nSeg,nTgt,slice,dt,
// W,H,0,0) words — emit_impacts reads only the first three words. Returns
// {records,counts,alive,total,overflows,nSeg,nTgt} where alive is a Uint8Array
// of 1/alive 0/dead per segment (kernel high bit of counts[]), chunked back
// exactly like impactsCandidates. Zero behavior change when unused.
async roundsLifecycle(segF,segU,tgtF,tgtU,{chunkRecords=512,dt=1/60,width=144000,height=84000}={}){
 if(this.disposed)throw new Error('Compute device has been disposed.');if(this.busy)throw new Error('Overlapping compute submissions are not allowed.');
 const nSeg=segF.length>>>3,nTgt=tgtU.length>>>3;
 if(!nSeg||segU.length>>>3!==nSeg||tgtF.length>>>3!==nTgt||tgtU.length>>>3!==nTgt)throw new Error('Invalid lifecycle scene shape.');
 await this.ensureImpacts(nSeg,nTgt);
 if(!this.lifecyclePipeline){this.lifecyclePipeline=await this.device.createComputePipelineAsync({label:'Voidfront advance_rounds',layout:this.device.createPipelineLayout({bindGroupLayouts:[this.impactsLayout]}),compute:{module:this.impactsModule,entryPoint:'advance_rounds'}});}
 this.busy=true;
 try{
  const slice=IMPACT_SLICE,d=this.device;
  d.queue.writeBuffer(this.impSegF,0,new Float32Array(segF.buffer,segF.byteOffset,Math.min(segF.length,(this.impSegF.size/4)|0)));
  d.queue.writeBuffer(this.impSegU,0,new Uint32Array(segU.buffer,segU.byteOffset,Math.min(segU.length,(this.impSegU.size/4)|0)));
  d.queue.writeBuffer(this.impTgtF,0,new Float32Array(tgtF.buffer,tgtF.byteOffset,Math.min(tgtF.length,(this.impTgtF.size/4)|0)));d.queue.writeBuffer(this.impTgtU,0,new Uint32Array(tgtU.buffer,tgtU.byteOffset,Math.min(tgtU.length,(this.impTgtU.size/4)|0)));
  const bits=new ArrayBuffer(32),bw=new Uint32Array(bits),bf=new Float32Array(bits);bw[0]=nSeg;bw[1]=nTgt;bw[2]=slice;bf[3]=dt;bf[4]=width;bf[5]=height;bw[6]=0;bw[7]=0;
  d.queue.writeBuffer(this.impactsParams,0,bits);
  const begin=performance.now();
  const enc=d.createCommandEncoder({label:'Voidfront rounds lifecycle'});
  enc.clearBuffer(this.impEvents,0,nSeg*slice*IMPACT_RECORD_STRIDE*4);
  enc.clearBuffer(this.impactsStat,0,32);enc.clearBuffer(this.impCounts,0,nSeg*4);
  this.dispatch(enc,this.lifecyclePipeline,this.impactsBind,Math.ceil(nSeg/64));
  enc.copyBufferToBuffer(this.impCounts,0,this.impCountsRead,0,nSeg*4);
  enc.copyBufferToBuffer(this.impactsStat,0,this.impactsStatRead,0,8);
  d.queue.submit([enc.finish()]);this.metrics.impactSubmitMs=performance.now()-begin;
  const counts=await this.read(this.impCountsRead,nSeg*4,Uint32Array);
  const stat=await this.read(this.impactsStatRead,8,Uint32Array);
  const alive=new Uint8Array(nSeg);let total=0;for(let i=0;i<nSeg;i++){alive[i]=(counts[i]>>>31)&1;counts[i]&=0x7fffffff;total+=counts[i]|0;}
  const overflows=stat[1]|0;
  const strideRecs=slice*IMPACT_RECORD_STRIDE,all=new Uint32Array(total*IMPACT_RECORD_STRIDE|0);
  const per=Math.max(1,Math.floor(chunkRecords/strideRecs)*strideRecs||strideRecs);
  let dst=0;
  for(let s0=0;s0<nSeg;s0+=Math.max(1,Math.floor(per/strideRecs))){
   const s1=Math.min(nSeg,s0+Math.max(1,Math.floor(per/strideRecs)));
   const bytes=(s1-s0)*strideRecs*4,enc2=d.createCommandEncoder({label:'Voidfront lifecycle readback chunk'});
   enc2.copyBufferToBuffer(this.impEvents,s0*strideRecs*4,this.impEventsRead,s0*strideRecs*4,bytes);
   d.queue.submit([enc2.finish()]);
   const part=await this.read(this.impEventsRead,bytes,Uint32Array);
   for(let s=s0;s<s1;s++){const n=counts[s]|0;if(!n)continue;all.set(part.subarray((s-s0)*strideRecs,(s-s0)*strideRecs+n*IMPACT_RECORD_STRIDE),dst);dst+=n*IMPACT_RECORD_STRIDE;}
  }
  this.bump('impactTicks',1);this.metrics.impactDispatches=(this.metrics.impactDispatches|0)+1;this.metrics.impactRecords=(this.metrics.impactRecords|0)+total;
  return {records:all,counts,alive,total,overflows,nSeg,nTgt};
 }
 finally{this.busy=false;}
}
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
   const submitBegin=performance.now();const enc=d.createCommandEncoder({label:'Voxel connectivity compute'}),size=(total*2+volumes.length*4)*4;enc.clearBuffer(this.topOut,0,size);const topoProf=this._profiling===true&&this._tsSet;const topoTs=topoProf?{set:this._tsSet,begin:0,end:1}:null;this.dispatch(enc,this.topologyPipeline,this.topBind,volumes.length,topoTs);enc.copyBufferToBuffer(this.topOut,0,this.topRead,0,size);if(topoProf)await this._tsResolveMs(enc,[0]);d.queue.submit([enc.finish()]);this.metrics.topologySubmitMs=performance.now()-submitBegin; // topologySubmitMs: first encode -> queue.submit return; CPU encode+enqueue only
   const waitBegin=performance.now();const result=await this.read(this.topRead,size,Uint32Array);this.metrics.topologyWaitMs=performance.now()-waitBegin;if(topoProf){try{this.metrics.topologyGpuMs=await this._tsReadMs([0]);}catch{this.metrics.topologyGpuMs=null;}} // topologyWaitMs: await for readback results; not pure GPU time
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
  {const segF=new Float32Array([0,0,100,0,0,0,2,0]),segU=new Uint32Array([7,3,5,1,0,0,0,0]),tgtF=new Float32Array([50,0,11,0,0,0,0,0]),tgtU=new Uint32Array([9,1,4,7,0,0,0,0]);const r=await this.impactsCandidates(segF,segU,tgtF,tgtU);check('Impacts candidate emission (1 segment, 1 target, no overflow)',r.total===1&&r.overflows===0&&r.counts[0]===1&&r.records[0]===7&&r.records[1]===3&&r.records[4]===1&&r.records[5]===9,String(r.total)+'/'+r.overflows+'/'+(r.records[4]??'?'));}
  {const f=new Float32Array(8);f[0]=0;f[1]=0;f[2]=6000;f[3]=0;f[4]=2;const ub2=new ArrayBuffer(32),uu=new Uint32Array(ub2),uf=new Float32Array(ub2);uu[0]=7;uu[1]=3;uu[2]=5;uu[3]=1;uu[4]=0;uf[5]=0;uf[6]=Infinity;uf[7]=25;const tf=new Float32Array([50,0,11,0,50,0,11,0]),tu=new Uint32Array([9,1,4,7,0,0,0,0]);const r=await this.roundsLifecycle(f,uu,tf,tu,{dt:1/60,width:144000,height:84000});check('Lifecycle advance (alive + candidate)',r.alive&&r.alive[0]===1&&r.total===1&&r.overflows===0&&r.records[0]===7&&r.records[5]===9,String(r.total)+'/'+(r.alive?r.alive[0]:'?'));}
  {const f=new Float32Array(8);f[0]=143990;f[1]=0;f[2]=6000;f[3]=0;f[4]=2;const ub3=new ArrayBuffer(32),uu2=new Uint32Array(ub3),uf2=new Float32Array(ub3);uu2[0]=7;uu2[1]=3;uu2[2]=5;uu2[3]=1;uu2[4]=0;uf2[5]=0;uf2[6]=Infinity;uf2[7]=25;const tf=new Float32Array(8),tu=new Uint32Array(8);const r=await this.roundsLifecycle(f,uu2,tf,tu,{dt:1/60,width:144000,height:84000,chunkRecords:512});check('Lifecycle advance (out-of-bounds dies, no events)',r.alive&&r.alive[0]===0&&r.total===0,String(r.total)+'/'+(r.alive?r.alive[0]:'?'));}
  this.selfTests=tests;return tests;
 }
 status(){let info={};try{const i=this.adapter.info;info={vendor:i?.vendor||'',architecture:i?.architecture||'',device:i?.device||'',description:i?.description||'',isFallbackAdapter:!!i?.isFallbackAdapter};}catch{}try{if(this._ctx)info.contextId=this._ctx.id;}catch{}let profiling=null;try{profiling={supported:this.timestampSupported(),enabled:this._profiling===true};}catch{profiling={supported:false,enabled:false};}return{ready:this.ready,disposed:this.disposed,adapter:info,contextId:this._ctx?this._ctx.id:null,ownsDevice:this._ownsDevice,tests:this.selfTests.slice(),metrics:{...this.metrics,rockUploads:this.rockUploads,rockUploadBytes:this.rockUploadBytes},profiling,errors:this.errors.slice(),limits:(()=>{try{return{maxStorageBufferBindingSize:this.device.limits.maxStorageBufferBindingSize,maxBufferSize:this.device.limits.maxBufferSize};}catch{return{};}})()};}
 // VF-010 injection hook: drops the device so the lost handler runs once.
 loseDevice(){if(this.disposed)return;try{this.device.destroy();}catch{}}
 // VF-010: release engine resources; destroy the device only when this
 // engine owns its context. Borrowed contexts survive engine disposal.
 dispose(){if(this.disposed)return;this.disposed=true;this.ready=false;this._profiling=false;try{if(this._tsSet&&this._tsSet.destroy)this._tsSet.destroy();}catch{}this._tsSet=null;for(const b of this.buffers)try{b.destroy();}catch{}this.buffers=[];const c=this._ctx;this._ctx=null;if(c){if(this._ownsDevice){try{c.dispose();}catch{}}}else{try{this.device.destroy();}catch{}}}
}
function referenceComponents(v){const {nx,ny,nz,mat}=v,plane=nx*ny,seen=new Uint8Array(mat.length),queue=new Int32Array(mat.length),out=[];for(let i=0;i<mat.length;i++){if(!mat[i]||seen[i])continue;let head=0,tail=0;queue[tail++]=i;seen[i]=1;const cells=[];while(head<tail){const k=queue[head++];cells.push(k);const z=(k/plane)|0,p=k-z*plane,y=(p/nx)|0,x=p-y*nx;const push=j=>{if(mat[j]&&!seen[j]){seen[j]=1;queue[tail++]=j;}};if(x)push(k-1);if(x<nx-1)push(k+1);if(y)push(k-nx);if(y<ny-1)push(k+nx);if(z)push(k-plane);if(z<nz-1)push(k+plane);}out.push(cells);}return out;}
window.VoidfrontCompute={ComputeEngine,F,STRIDE,VIEW,VIEW_STRIDE,VIEW_SRC,CONSUMERS,IMPACT_RECORD_STRIDE,IMPACT_SLICE,IMPACTS_LAYOUT_DOC,GpuContext,isGpuContext,shaders:{motion:MOTION,topology:TOPOLOGY,impact:IMPACT},referenceComponents,version:'2.0.0'};
})();

