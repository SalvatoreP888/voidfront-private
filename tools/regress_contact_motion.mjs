// Unchanged VF-050 ordered static sweep versus the actual native motion helper.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {evidencePath,launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const name=process.env.VF_EVIDENCE_NAME||'vf051-contact-motion.json';if(!/^[\w-]+\.json$/.test(name))throw Error('Invalid report name');
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),report=createReporter(),{check,summary,applyExit}=report;
const evidence={capturedAt:new Date().toISOString(),label:'Software browser Float64 motion oracle, original ordered static sweeps',browser:await browser.version(),errors};
try{
 await gotoApp(page,new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href);await waitAppReady(page);await selectComputeBackend(page,'cpu');await page.evaluate(()=>vf().__test.pause(true));
 evidence.oracle=await page.evaluate(()=>{
  const sp=vf().__spatial,{W,H}=sp.world(),grid=new sp.StaticGrid(360),scratch=[],issues=[];let seed=79321,values=0,native=0,fallback=0,changed=0,queries=0;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  let circles=[{x:40000,y:30000,r:500},{x:40010,y:30000,r:700},{x:70000,y:40000,r:75},{x:70000,y:40000,r:75},{x:300,y:300,r:180},{x:W-300,y:H-300,r:180}];circles.push(circles[2]);
  for(let i=0;i<120;i++)circles.push({x:rnd()*W,y:rnd()*H,r:[0,12,35,100,420,1250,3500][i%7],alive:i%17===16?false:undefined});grid.build(circles);
  function sweep(x,y,ex,ey,r){queries++;let time=Infinity,hit=null;for(const q of grid.near((x+ex)/2,(y+ey)/2,Math.hypot(ex-x,ey-y)/2+r+2,scratch)){const t=sp.segCircle(x,y,ex,ey,q.x,q.y,q.r+r+.6);if(t<time){time=t;hit=q;}}return hit?{t:time,o:hit}:null;}
  function reference(s,dx,dy){
   for(let k=0;k<4&&Math.abs(dx)+Math.abs(dy)>.00001;k++){const h=sweep(s.x,s.y,s.x+dx,s.y+dy,s.r);if(!h){s.x+=dx;s.y+=dy;break;}const t=Math.max(0,h.t-.00005);s.x+=dx*t;s.y+=dy*t;let nx=s.x-h.o.x,ny=s.y-h.o.y,len=Math.hypot(nx,ny);if(len<1e-7){nx=Math.cos((s.id||1)*2.11);ny=Math.sin((s.id||1)*2.11);len=1;}nx/=len;ny/=len;const min=h.o.r+s.r+.9;if(len<min){s.x=h.o.x+nx*min;s.y=h.o.y+ny*min;}dx*=1-t;dy*=1-t;const dot=dx*nx+dy*ny;if(dot<0){dx-=dot*nx;dy-=dot*ny;}}
   s.x=clamp(s.x,s.r+1,W-s.r-1);s.y=clamp(s.y,s.r+1,H-s.r-1);
  }
  const kernel=new globalThis.VFPerformanceCore.ContactKernel(q=>({r:q.r,x0:q.x-1024,x1:q.x+1024,y0:q.y-1024,y1:q.y+1024,statics:grid.near(q.x,q.y,q.r+1026,[]),empty:false}));
  // The size a kernel holds before it has packed any actor. Reset is only allowed
  // to return to this reservation, never to keep the grown arena. The Rust kernel
  // ships its own data and stack, so this is its one initial page rather than the
  // zero pages the previous module started with; the guarantee being tested is
  // "no peak allocation is retained", not the absolute number.
  const initialBytes=kernel.memory.buffer.byteLength;
  const q={id:1,x:50000,y:40000,vx:0,vy:0,r:12,d:{mass:1},structure:1,alive:true,transit:null},fake={builds:0,inserts:0,active:[Array(512).fill(q)]};
  for(let scene=0;scene<3;scene++){
   if(scene===1){circles=circles.map(o=>({...o,x:o.x+31,r:o.r*1.03}));grid.build(circles);}if(scene===2){circles=[];grid.build(circles);}
   for(let i=0;i<5000;i++){
    q.r=[0,8,19.99,20,75,180,420][i%7];const c=circles[i%Math.max(1,circles.length)],angle=rnd()*Math.PI*2;
    q.x=c?clamp(c.x+Math.cos(angle)*(c.r+q.r+.6+(i%5)*3),0,W):rnd()*W;q.y=c?clamp(c.y+Math.sin(angle)*(c.r+q.r+.6+(i%5)*3),0,H):rnd()*H;
    let dx=(rnd()-.5)*(i%11===0?5000:600),dy=(rnd()-.5)*(i%13===0?5000:600);
    if(scene===0&&i%101===0){q.r=12;q.x=69680;q.y=40000+87.6-.001;dx=640;dy=0;}
    if(scene===0&&i%103===0){q.x=40050;q.y=30050;dx=120;dy=-80;}
    if(i%107===0){dx=dy=0;}if(i%109===0){q.x=1;q.y=1;dx=-1;dy=-1;}
    const original={...q},control={...q};reference(control,dx,dy);fake.builds++;kernel.begin(fake);
    if(!kernel.prepareAll([q],W,H,1000,circles,grid.revision))throw Error('Unexpected eligibility failure');
    const okay=kernel.instance.exports.motion(kernel.recordBase,dx,dy,W,H,kernel.staticBase),x=kernel.records[0],y=kernel.records[1];
    if(okay){native++;for(const key of ['x','y']){values++;const actual=key==='x'?x:y;if(!Object.is(actual,control[key])&&issues.length<8)issues.push({scene,i,key,actual,expected:control[key],original,dx,dy});}if(x!==original.x||y!==original.y)changed++;}
    else{fallback++;for(const key of ['x','y']){values++;const actual=key==='x'?x:y;if(!Object.is(actual,original[key])&&issues.length<8)issues.push({atomicFallback:{scene,i,key,actual,expected:original[key]}});}}
    kernel.end();
   }
  }
  kernel.clear();const released=kernel.snapshot===null&&kernel.local===null&&kernel.staticPacket===null&&kernel.objects.length===0&&kernel.memory.buffer.byteLength===initialBytes;
  return{values,native,fallback,changed,queries,released,issues};
 });
 check('30,000 exact native coordinates or atomic fallback values',evidence.oracle.values===30000&&evidence.oracle.issues.length===0,JSON.stringify(evidence.oracle));
 check('Actual native sweeps exercise circles, sliding, grazing, ties, duplicates, world edges and geometry replacement',evidence.oracle.native>10000&&evidence.oracle.changed>5000&&evidence.oracle.queries>15000);
 check('Long sweeps and center fallbacks remain atomic for host recovery',evidence.oracle.fallback>100&&evidence.oracle.issues.length===0);
 check('Reset releases snapshot, local lists, geometry and peak native storage',evidence.oracle.released);
 check('No browser errors',errors.length===0,errors.join(' | '));summary('native static motion');
}finally{evidence.result={fails:report.fails,skips:report.skips};evidence.modules=Object.fromEntries(['03-main.js','09-performance-core.js'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(new URL('../modular/js/'+name,import.meta.url))).digest('hex')]));fs.writeFileSync(evidencePath(name),JSON.stringify(evidence,null,2)+'\n');await browser.close();}applyExit();
