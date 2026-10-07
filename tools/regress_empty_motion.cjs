// Physical movement oracle for the empty-static-region fast path. The original
// fixed four-pass sweep remains the independent reference, including singular
// contact directions, velocity cancellation, tiny motion and world clamps.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('modular/js/03-main.js','utf8');
const extract=(name,end)=>source.slice(source.indexOf('function '+name+'('),source.indexOf(end,source.indexOf('function '+name+'(')));
let candidate=extract('moveSafe','// Optional presentation-only telemetry.');
if(process.env.VF_PREVIEW_HUNK){const h=JSON.parse(fs.readFileSync(process.env.VF_PREVIEW_HUNK,'utf8'))[0];candidate=candidate.replace(h.old,h.new);}
assert.ok(candidate.includes('emptyRegion?.empty')||candidate.includes('emptyRegion.empty'),'Empty-static-region optimization is required for this gate');
const geometry=extract('contactEmptyRegion','const contactBuckets=');
const segment=source.split('\n').find(line=>line.startsWith('function segCircle('));
const original=`function moveSafe(s,dx,dy,velocity=true){
 for(let k=0;k<4&&Math.abs(dx)+Math.abs(dy)>.00001;k++){const h=staticHit(s.x,s.y,s.x+dx,s.y+dy,s.r);if(!h){s.x+=dx;s.y+=dy;break;}const t=Math.max(0,h.t-.00005);s.x+=dx*t;s.y+=dy*t;let nx=s.x-h.o.x,ny=s.y-h.o.y,len=Math.hypot(nx,ny);if(len<1e-7){nx=Math.cos((s.id||1)*2.11);ny=Math.sin((s.id||1)*2.11);len=1;}nx/=len;ny/=len;const min=h.o.r+s.r+.9;if(len<min){s.x=h.o.x+nx*min;s.y=h.o.y+ny*min;}dx*=1-t;dy*=1-t;const dot=dx*nx+dy*ny;if(dot<0){dx-=dot*nx;dy-=dot*ny;}if(velocity){const vn=s.vx*nx+s.vy*ny;if(vn<0){s.vx-=vn*nx;s.vy-=vn*ny;}}}
 s.x=clamp(s.x,s.r+1,W-s.r-1);s.y=clamp(s.y,s.r+1,H-s.r-1);
}`;
function fixture(code){
 const ctx={W:100000,H:100000,contactRegions:new WeakMap(),contactRegionScratch:[],clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),calls:0,statics:[],rg:{revision:1}};
 ctx.rg.near=(x,y,r,out=[])=>{out.length=0;for(const q of ctx.statics)if(q.x+q.r>=x-r&&q.x-q.r<=x+r&&q.y+q.r>=y-r&&q.y-q.r<=y+r)out.push(q);return out;};
 vm.createContext(ctx);vm.runInContext(segment+'\n'+geometry+'\n'+code,ctx);
 ctx.staticHit=(x,y,ex,ey,r)=>{ctx.calls++;let time=Infinity,hit=null;for(const q of ctx.statics){const t=ctx.segCircle(x,y,ex,ey,q.x,q.y,q.r+r+.6);if(t<time){time=t;hit=q;}}return hit?{t:time,o:hit}:null;};
 return ctx;
}
const a=fixture(candidate),b=fixture(original);let checks=0,seed=79321;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
let seeded=false;
function compare(s,dx,dy,velocity=true,certificate){const c={...s},r={...s};if(certificate)a.contactRegions.set(c,certificate);else if(seeded)a.contactRegions.set(c,a.contactEmptyRegion(s));a.moveSafe(c,dx,dy,velocity);b.moveSafe(r,dx,dy,velocity);assert.deepEqual(c,r);checks++;return c;}
for(const radius of [0,5.5,20,80,420]){
 const s={id:7,x:50000,y:40000,vx:200,vy:-120,r:radius};
 a.statics=b.statics=[{x:s.x+1026+radius+501,y:s.y,r:500}];a.rg.revision++;b.rg.revision++;
 // Cold movement uses the original sweep; the contacts stage then establishes
 // a certificate, which is only reused while geometry/radius/bounds stay valid.
 seeded=false;const cold=a.calls;compare(s,20,0);assert.ok(a.calls>cold);a.contactEmptyRegion(s);seeded=true;
 const before=a.calls;
 for(let i=0;i<1000;i++)compare(s,(random()-.5)*2048,(random()-.5)*2048,i%2===0);
 if(candidate.includes('emptyRegion?.empty')||candidate.includes('emptyRegion.empty'))assert.equal(a.calls,before,'Certified empty sweeps avoid contact traversal');
 for(const dx of [0,1e-6,.000005,.00001,.000010000001,1024,1024.000000001,2048])for(const dy of [0,1e-6,1024])compare(s,dx,dy);
 // Geometry revisions, radius edits and long sweeps must invalidate/reject
 // certificates and keep the complete physical slide/contact path.
 a.statics=b.statics=[{x:s.x+100,y:s.y+30,r:20},{x:s.x-90,y:s.y-20,r:30}];a.rg.revision++;b.rg.revision++;
 for(let i=0;i<300;i++)compare({...s,r:i%2?radius:radius+3},(random()-.5)*500,(random()-.5)*500,i%2===0);
 compare({...s,x:s.x+100,y:s.y+30},50,-100);
 a.statics=b.statics=[];a.rg.revision++;b.rg.revision++;
 const stored=a.contactEmptyRegion(s);a.statics=b.statics=[{x:s.x+100,y:s.y+30,r:20}];a.rg.revision++;b.rg.revision++;
 compare(s,200,20,true,stored);compare({...s,r:radius+10},200,20,true,stored);compare({...s,x:s.x+1500},-1800,20,true,stored);
 a.statics=b.statics=[];a.rg.revision++;b.rg.revision++;
 compare({...s,x:radius+.5,y:radius+.2},-5,-5);compare({...s,x:100000-radius-.3,y:100000-radius-.2},5,5);
}
// Suppression is inclusive at the exact binary threshold. Signed zero,
// nonfinite coordinates, both velocity modes, cold queries and stale/valid
// certificates must retain every position/velocity bit of the original sweep.
const tiny=[0,-0,1e-12,-1e-12,.000005,-.000005,.00001,-.00001,.000010000000000002,-.000010000000000002,NaN,Infinity,-Infinity];
a.statics=b.statics=[];
for(const x of [0,-0,.5,99999.5,NaN,Infinity,-Infinity])for(const y of [0,40000,100001])for(const dx of tiny)for(const dy of tiny)for(const velocity of [true,false]){
 const s={id:9,x,y,vx:-0,vy:11,r:5};seeded=false;compare(s,dx,dy,velocity);
 compare(s,dx,dy,velocity,{empty:true,revision:a.rg.revision-1,r:5,x0:-Infinity,x1:Infinity,y0:-Infinity,y1:Infinity});
 compare(s,dx,dy,velocity,{empty:true,revision:a.rg.revision,r:5,x0:-Infinity,x1:Infinity,y0:-Infinity,y1:Infinity});
}
console.log(`PASS ${checks} exact empty-region and fallback sweeps, tiny motion, geometry/radius invalidation, singular centers and world boundaries`);
