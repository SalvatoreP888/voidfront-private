// Voidfront Compute 2.0 — fixed-step swarm motion and banked shield regeneration.
// Original WGSL. No actor cap and no truncated neighbour arrays.
// Linked-cell grid with generation-stamped heads (12-bit generation | 20-bit
// index): rebuilding the grid costs one tick kernel plus one insertion per actor,
// never a full clear. A full clear_grid pass runs once per generation-cycle
// rollover. Insertion order is timing-dependent, so steer/collide consume each
// cell's candidates in (cell ID, actor index) sorted order via an explicit
// sorted traversal — neighbour order is a pure function of (cell ID, actor
// index): cells visited y-then-x, indices ascending within each cell. Ranges
// are exact, never truncated. (Step 4 measured a sort-based counting-sort grid
// at 3.93ms vs 0.066ms atomic baseline @120 ships on amd/rdna-3 and kept the
// atomic build per the plan contingency.)
struct Params { n:u32, rocks:u32, cells:u32, gridW:u32,
 gridH:u32, cell:f32, dt:f32, time:f32,
 width:f32, height:f32, maxR:f32, iteration:u32, pad:vec4<f32> };
struct Agent { v:array<f32,96> };
@group(0) @binding(0) var<uniform> p:Params;
@group(0) @binding(1) var<storage,read> src:array<Agent>;
@group(0) @binding(2) var<storage,read_write> dst:array<Agent>;
@group(0) @binding(3) var<storage,read> rocks:array<vec4<f32>>;
@group(0) @binding(4) var<storage,read_write> heads:array<atomic<u32>>;
@group(0) @binding(5) var<storage,read_write> next:array<u32>;
@group(0) @binding(6) var<storage,read_write> gen:array<u32>;
const NONE:u32=4294967295u;
const PI:f32=3.141592653589793;
fn angle_delta(a:f32,b:f32)->f32{return atan2(sin(a-b),cos(a-b));}
fn segment_circle(a:vec2<f32>,b:vec2<f32>,c:vec2<f32>,r:f32)->f32{
 let d=b-a;let o=a-c;let aa=dot(d,d);let cc=dot(o,o)-r*r;
 if(cc < -0.001){return 0.0;}if(aa<1e-14){return 2.0;}
 let bb=dot(o,d);if(bb>=0.0){return 2.0;}let det=bb*bb-aa*cc;
 if(det<0.0){return 2.0;}let t=(-bb-sqrt(det))/aa;
 if(t>=-1e-7&&t<=1.0){return max(0.0,t);}return 2.0;
}
fn static_hit(a:vec2<f32>,b:vec2<f32>,radius:f32)->vec2<f32>{
 var best=2.0;var index=-1.0;let lo=min(a,b);let hi=max(a,b);
 for(var j=0u;j<p.rocks;j++){let o=rocks[j];let rr=o.z+radius+0.6;
  if(o.x+rr<lo.x||o.x-rr>hi.x||o.y+rr<lo.y||o.y-rr>hi.y){continue;}
  let t=segment_circle(a,b,o.xy,rr);if(t<best){best=t;index=f32(j);}}
 return vec2<f32>(best,index);
}
fn safe_move(s0:Agent,delta0:vec2<f32>,velocity:bool)->Agent{
 var s=s0;var delta=delta0;var pos=vec2<f32>(s.v[0],s.v[1]);var vel=vec2<f32>(s.v[2],s.v[3]);
 for(var k=0u;k<4u;k++){
  if(abs(delta.x)+abs(delta.y)<=0.00001){break;}
  let hit=static_hit(pos,pos+delta,s.v[4]);
  if(hit.y<0.0){pos+=delta;break;}
  let t=max(0.0,hit.x-0.00005);pos+=delta*t;let o=rocks[u32(hit.y)];
  var n=pos-o.xy;var len=length(n);
  if(len<1e-7){let a=s.v[18]*2.11;n=vec2<f32>(cos(a),sin(a));len=1.0;}
  n/=len;let safe=o.z+s.v[4]+0.9;if(len<safe){pos=o.xy+n*safe;}
  delta*=1.0-t;let dotn=dot(delta,n);if(dotn<0.0){delta-=dotn*n;}
  if(velocity){let vn=dot(vel,n);if(vn<0.0){vel-=vn*n;}}
 }
 pos=clamp(pos,vec2<f32>(s.v[4]+1.0),vec2<f32>(p.width,p.height)-s.v[4]-1.0);
 s.v[0]=pos.x;s.v[1]=pos.y;s.v[2]=vel.x;s.v[3]=vel.y;return s;
}
fn route_goal(s0:Agent)->Agent{
 var s=s0;let pos=vec2<f32>(s.v[0],s.v[1]);let goal=vec2<f32>(s.v[12],s.v[13]);
 if(s.v[30]>0.5&&s.v[27]>p.time&&distance(pos,vec2<f32>(s.v[28],s.v[29]))>s.v[4]+25.0){return s;}
 let diff=goal-pos;let len=max(1.0,length(diff));let d=diff/len;
 let look=min(len,max(520.0,length(vec2<f32>(s.v[2],s.v[3]))*6.0+s.v[4]*2.0));
 let hit=static_hit(pos,pos+d*look,s.v[4]+45.0);
 if(hit.y<0.0){s.v[30]=0.0;return s;}
 let o=rocks[u32(hit.y)];let R=o.z+s.v[4]+110.0;let theta=atan2(pos.y-o.y,pos.x-o.x);let arc=clamp(520.0/R,0.20,0.85);
 var best=vec2<f32>(s.v[0],s.v[1]);var bestSide=s.v[31];var cost=1e30;
 for(var k=0u;k<2u;k++){
  let side=select(s.v[31],-s.v[31],k==1u);let angle=theta+arc*side;
  let q=clamp(o.xy+vec2<f32>(cos(angle),sin(angle))*R,vec2<f32>(s.v[4]+30.0),vec2<f32>(p.width,p.height)-s.v[4]-30.0);
  var score=distance(pos,q)+distance(goal,q)+select(0.0,45.0,side!=s.v[31]);
  for(var j=0u;j<p.rocks;j++){if(j==u32(hit.y)){continue;}let ob=rocks[j];if(distance(q,ob.xy)<ob.z+s.v[4]+35.0){score+=8000.0;}}
  if(score<cost){cost=score;best=q;bestSide=side;}
 }
 s.v[28]=best.x;s.v[29]=best.y;s.v[30]=1.0;s.v[31]=bestSide;s.v[27]=p.time+1.8;return s;
}
@compute @workgroup_size(128) fn clear_grid(@builtin(global_invocation_id) gid:vec3<u32>){if(gid.x<p.cells){atomicStore(&heads[gid.x],NONE);}}
@compute @workgroup_size(1) fn tick_gen(@builtin(global_invocation_id) gid:vec3<u32>){if(gid.x==0u){gen[0]+=1u;}}
fn cell_head(cell:u32)->u32{let h=atomicLoad(&heads[cell]);return select(NONE,h&1048575u,h!=NONE&&h>>20u==(gen[0]&4095u));}
@compute @workgroup_size(128) fn build_grid(@builtin(global_invocation_id) gid:vec3<u32>){
 let i=gid.x;if(i>=p.n){return;}let s=src[i];if(s.v[17]<0.5){next[i]=NONE;return;}
 let gx=u32(clamp(floor(s.v[0]/p.cell),0.0,f32(p.gridW-1u)));let gy=u32(clamp(floor(s.v[1]/p.cell),0.0,f32(p.gridH-1u)));
 let cell=gy*p.gridW+gx;
 let prev=atomicExchange(&heads[cell],((gen[0]&4095u)<<20u)|i);
 next[i]=select(NONE,prev&1048575u,prev!=NONE&&prev>>20u==(gen[0]&4095u));
}
fn cell_count(cell:u32)->u32{
 var n=0u;var j=cell_head(cell);var visited=0u;
 loop{if(j==NONE||visited>=p.n){break;}visited++;n++;j=next[j];}
 return n;
}
fn cell_sorted(cell:u32,k:u32)->u32{
 var best=NONE;var j=cell_head(cell);var visited=0u;
 loop{
  if(j==NONE||visited>=p.n){break;}visited++;
  if(j>=k&&(best==NONE||j<best)){best=j;}
  j=next[j];
 }
 return best;
}
fn steer(s0:Agent,i:u32)->Agent{
 var s=route_goal(s0);let pos=vec2<f32>(s.v[0],s.v[1]);var goal=vec2<f32>(s.v[12],s.v[13]);
 if(s.v[30]>0.5){goal=vec2<f32>(s.v[28],s.v[29]);}
 let delta=goal-pos;let dd=max(1.0,length(delta));let direction=delta/dd;
 let fighter=s.v[20]>0.5;let small=s.v[21]>0.5;let battle=s.v[22]>0.5;let cruise=s.v[14];
 var desired=cruise*select(1.0,1.08,fighter&&battle);
 if(s.v[15]>0.5&&s.v[30]<0.5){desired=min(desired,sqrt(max(0.0,2.0*s.v[8]*(0.18+0.82*s.v[10])*(dd-9.0))));}
 var v=direction*desired;var sep=vec2<f32>(0);var coh=vec2<f32>(0);var avg=vec2<f32>(0);var n=0u;
 let near=select(s.v[4]+p.maxR+190.0,select(265.0,220.0,fighter),small);
 let x0=i32(clamp(floor((pos.x-near)/p.cell),0.0,f32(p.gridW-1u)));let x1=i32(clamp(floor((pos.x+near)/p.cell),0.0,f32(p.gridW-1u)));
 let y0=i32(clamp(floor((pos.y-near)/p.cell),0.0,f32(p.gridH-1u)));let y1=i32(clamp(floor((pos.y+near)/p.cell),0.0,f32(p.gridH-1u)));
 for(var gy=y0;gy<=y1;gy++){for(var gx=x0;gx<=x1;gx++){
  let cell=u32(gy)*p.gridW+u32(gx);let count=cell_count(cell);var lo=0u;
  for(var v=0u;v<count;v++){let m=cell_sorted(cell,lo);let o=src[m];lo=m+1u;
   if(m!=i&&o.v[17]>0.5&&o.v[76]<0.5){
    let diff=pos-vec2<f32>(o.v[0],o.v[1]);let d2=dot(diff,diff);
    let padding=select(select(24.0,50.0,small&&battle),select(26.0,70.0,battle),fighter);let safe=s.v[4]+o.v[4]+padding;
    if(d2<safe*safe){let od=max(0.1,sqrt(d2));sep+=diff/od*((safe-od)/safe);}
    let rv=vec2<f32>(s.v[2]-o.v[2],s.v[3]-o.v[3]);let rv2=dot(rv,rv);
    if(rv2>1.0&&d2<(safe+180.0)*(safe+180.0)){
     let tau=clamp(-dot(diff,rv)/rv2,0.0,2.3);let projected=diff+rv*tau;let d22=dot(projected,projected);
     if(tau>0.08&&d22<safe*safe){let close=max(1.0,sqrt(d22));let f=(1.0-min(1.0,close/safe))*select(0.45,0.60,fighter);var normal=vec2<f32>(-direction.y,direction.x);if(close>1.0){normal=projected/close;}sep+=normal*f;}
    }
    if(fighter&&battle&&o.v[19]!=s.v[19]&&o.v[4]>=20.0&&d2<(o.v[4]+170.0)*(o.v[4]+170.0)){
     let od=max(1.0,sqrt(d2));sep+=diff/od*((1.0-min(1.0,(od-o.v[4])/170.0))*0.55*s.v[75]);
    }
    if(small&&s.v[77]==o.v[77]&&s.v[24]>0.0&&s.v[24]==o.v[24]&&d2<57600.0&&n<20u){coh+=vec2<f32>(o.v[40],o.v[41]);avg+=vec2<f32>(o.v[42],o.v[43]);n++;}
   }}}}
 if(small&&n>0u&&s.v[25]<0.5){let w=select(1.0,select(0.14,0.06,fighter),battle);v+=(coh/f32(n)-pos)*0.45*w+(avg/f32(n)-vec2<f32>(s.v[2],s.v[3]))*select(0.48,0.58,fighter)*w;}
 v+=sep*cruise*select(1.75,2.15,fighter);
 for(var j=0u;j<p.rocks;j++){
  let o=rocks[j];let query=s.v[4]+230.0;if(o.x+o.z<pos.x-query||o.x-o.z>pos.x+query||o.y+o.z<pos.y-query||o.y-o.z>pos.y+query){continue;}
  let diff=pos-o.xy;let rr=max(1.0,length(diff));let pad=select(65.0,80.0,fighter);let safe=s.v[4]+o.z+pad;
  if(rr<safe){v+=diff/rr*cruise*((safe-rr)/pad)*select(2.0,2.8,fighter);}
 }
 if(fighter&&s.v[23]>0.5&&s.v[25]<0.5){let d=vec2<f32>(s.v[12],s.v[13])-pos;let ll=length(d);var dir=vec2<f32>(1,0);if(ll>1e-8){dir=d/ll;}v+=dir*cruise*0.12;}
 let sp=length(v);let maximum=cruise*select(1.0,1.08,fighter&&battle);if(sp>maximum&&sp>0.0){v*=maximum/sp;}
 s.v[33]=v.x;s.v[34]=v.y;s.v[35]=1.0;return s;
}
fn shield_update(s0:Agent)->Agent{
 var s=s0;if(s.v[44]<0.5||s.v[69]<0.5){return s;}let power=clamp(s.v[45],0.0,1.0);let focus=s.v[68];var sum=0.0;var lastHit=-1e20;
 for(var i=0u;i<4u;i++){let off=48u+i*4u;var online=s.v[64u+i];var energy=s.v[off];let cap=s.v[off+1u];let last=s.v[off+2u];let reboot=s.v[off+3u];
  if(power<0.09){online=0.0;}else{
   let mult=select(select(0.6,2.2,focus==f32(i)),1.0,focus<0.0);let rate=s.v[46]/4.0*mult*power*select(1.0,2.5,s.v[74]>0.0);
   if(p.time-last>=s.v[47]&&p.time>=reboot&&energy<cap){energy=min(cap,energy+rate*p.dt);}
   if(online<0.5&&p.time>=reboot&&energy>=cap*0.15){online=1.0;}
  }
  s.v[off]=energy;s.v[64u+i]=online;sum+=energy;lastHit=max(lastHit,last);
 }
 s.v[70]=sum;s.v[71]=lastHit;return s;
}
@compute @workgroup_size(64) fn integrate(@builtin(global_invocation_id) gid:vec3<u32>){
 let i=gid.x;if(i>=p.n){return;}var s=shield_update(src[i]);s.v[73]=0.0;
 if(s.v[16]<0.5||s.v[17]<0.5){dst[i]=s;return;}
 let oldVel=vec2<f32>(s.v[2],s.v[3]);let hold=s.v[36]>0.5&&distance(vec2<f32>(s.v[0],s.v[1]),vec2<f32>(s.v[37],s.v[38]))<9.0&&length(oldVel)<0.5;
 if(hold){s.v[33]=0.0;s.v[34]=0.0;s.v[35]=1.0;}else if(s.v[32]>0.5||s.v[35]<0.5){s=steer(s,i);}
 var acceleration=vec2<f32>(s.v[33],s.v[34])-oldVel;let len=length(acceleration);let limit=s.v[8]*(0.18+0.82*s.v[10])*p.dt;
 if(len>limit&&len>0.0){acceleration*=limit/len;}let vel=oldVel+acceleration;
 s.v[2]=vel.x;s.v[3]=vel.y;s.v[26]=clamp(length(acceleration)/max(1e-8,limit),0.12,1.0);
 let oldAngle=s.v[6];s.v[7]*=exp(-p.dt*0.8*s.v[10]);s.v[6]+=s.v[7]*p.dt;
 if(length(vel)>0.3){let limitTurn=s.v[9]*(0.35+0.65*s.v[10])*p.dt;s.v[6]+=clamp(angle_delta(atan2(vel.y,vel.x),s.v[6]),-limitTurn,limitTurn);}
 s.v[39]=angle_delta(s.v[6],oldAngle)/p.dt;s=safe_move(s,vel*p.dt,true);dst[i]=s;
}
@compute @workgroup_size(64) fn collide(@builtin(global_invocation_id) gid:vec3<u32>){
 let i=gid.x;if(i>=p.n){return;}var s=src[i];if(s.v[17]<0.5){dst[i]=s;return;}
 let pos=vec2<f32>(s.v[0],s.v[1]);let vel=vec2<f32>(s.v[2],s.v[3]);let reach=s.v[4]+p.maxR+4.0;var shift=vec2<f32>(0);var impulse=vec2<f32>(0);var contacts=0.0;
 let x0=i32(clamp(floor((pos.x-reach)/p.cell),0.0,f32(p.gridW-1u)));let x1=i32(clamp(floor((pos.x+reach)/p.cell),0.0,f32(p.gridW-1u)));
 let y0=i32(clamp(floor((pos.y-reach)/p.cell),0.0,f32(p.gridH-1u)));let y1=i32(clamp(floor((pos.y+reach)/p.cell),0.0,f32(p.gridH-1u)));
 for(var gy=y0;gy<=y1;gy++){for(var gx=x0;gx<=x1;gx++){
  let cell=u32(gy)*p.gridW+u32(gx);let count=cell_count(cell);var lo=0u;
  for(var v=0u;v<count;v++){let m=cell_sorted(cell,lo);let o=src[m];lo=m+1u;
   if(m!=i&&o.v[17]>0.5){var d=vec2<f32>(o.v[0],o.v[1])-pos;let minimum=s.v[4]+o.v[4]+1.2;let dd=dot(d,d);
    if(dd<minimum*minimum){var lengthD=sqrt(dd);if(lengthD<1e-7){let lo=min(s.v[18],o.v[18]);let sign=select(-1.0,1.0,s.v[18]<o.v[18]);d=vec2<f32>(cos(lo*1.9),sin(lo*1.9))*sign;lengthD=1.0;}
     let normal=d/lengthD;let wa=1.0/(max(0.001,s.v[5])*(0.25+0.75*s.v[11]));let wb=1.0/(max(0.001,o.v[5])*(0.25+0.75*o.v[11]));
     let weight=wa/(wa+wb);shift-=normal*(minimum-lengthD)*0.985*weight;
     let vn=dot(vec2<f32>(o.v[2],o.v[3])-vel,normal);if(vn<0.0){impulse+=vn*weight*normal;}
     contacts+=1.0;
    }
   }}}}
 s=safe_move(s,shift,false);s.v[2]+=impulse.x;s.v[3]+=impulse.y;s.v[73]+=contacts;dst[i]=s;
}
