// Independent VF-045 oracles for ordered bucket views and physical voxel rays.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {makeGridReference,makeTraceReference} from './fixtures/vf045-kernels.mjs';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const filename=process.env.VF_EVIDENCE_NAME;
if(!filename||!/^[\w-]+\.json$/.test(filename))throw Error('A new VF_EVIDENCE_NAME is required');
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),{check,summary,applyExit}=reporter;
const evidence={capturedAt:new Date().toISOString(),reference:'f1fef09 (VF-045)',label:'software CPU/Canvas',cases:[],errors};
try{
 await gotoApp(page,resolveBaseUrl());await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 const grid=await page.evaluate(source=>{
  const Grid=vf().__spatial.Grid,Reference=new Function('return ('+source+')()')();let seed=4187,comparisons=0,views=0;const failures=[];
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),same=(a,b)=>a.length===b.length&&a.every((q,i)=>q===b[i]);
  for(const cell of [64,220,240,900]){
   const g=new Grid(cell),ref=new Reference(cell),actors=Array.from({length:1600},(_,id)=>({id,x:rnd()*144000,y:rnd()*84000,r:rnd()*420,alive:id%17!==0,transit:id%31===0?{}:null}));
   for(let phase=0;phase<6;phase++){
    if(phase===1)for(const q of actors){q.x=72000+(rnd()-.5)*1800;q.y=42000+(rnd()-.5)*1800;}
    if(phase===2){actors.reverse();actors[0].x=-cell*2;actors[1].x=cell*16384;actors[1].y=-cell;actors[2].x=Infinity;actors[3].x=NaN;}
    if(phase===3)for(const q of actors){q.x=rnd()*144000;q.y=rnd()*84000;}
    g.build(actors);ref.build(actors);
    if(phase===4){const q={id:99999,x:72000,y:42000,r:420,alive:true};g.insert(q);ref.insert(q);}
    for(let i=0;i<500;i++){
     const x=i%3?72000+(rnd()-.5)*2200:(rnd()-.1)*150000,y=i%3?42000+(rnd()-.5)*2200:(rnd()-.1)*95000,r=i%11?rnd()*700:cell*3,reach=rnd()*90;
     const a=g.near(x,y,r,[]),b=ref.near(x,y,r,[]);comparisons++;if(!same(a,b))failures.push({cell,phase,i,kind:'near'});
     const h=g.nearHull(x,y,r,reach,[]),hr=ref.nearHull(x,y,r,reach,[]);comparisons++;if(!same(h,hr))failures.push({cell,phase,i,kind:'nearHull'});
     const buckets=g.nearBuckets(x,y,r,[]),flat=buckets.flat();views++;if(!same(flat,b))failures.push({cell,phase,i,kind:'view'});
    }
    // Members remain live and in their original build cells while they move.
    for(let i=0;i<60;i++){actors[i].x+=rnd()*1000;actors[i].alive=i%3!==0;}
    const a=g.near(72000,42000,1800,[]),b=ref.near(72000,42000,1800,[]);comparisons++;if(!same(a,b))failures.push({cell,phase,kind:'live references'});
   }
   // Repeated world traversal triggers the same abandoned-bucket pruning.
   for(let i=0;i<20;i++){for(const q of actors){q.x=cell*(i+20);q.y=cell*(i+20);}g.build(actors);ref.build(actors);if(!same(g.near(0,0,cell*45,[]),ref.near(0,0,cell*45,[])))failures.push({cell,i,kind:'prune'});}
  }
  return{comparisons,views,failures:failures.slice(0,12)};
 },makeGridReference.toString());evidence.cases.push({grid});
 check('Ordered candidates, views, live references, boundaries, aliases and pruning match VF-045',grid.comparisons>24000&&grid.views===12000&&grid.failures.length===0,JSON.stringify(grid));
 for(const edition of ['v1','v2']){
  await page.evaluate(async edition=>{const v=vf().__v2;vf().__test.pause(true);await v.start({...v.configuration(),edition,defender:'aegis',attacker:'xenohive',seed:79321,production:false,reinforceDefender:false,reinforceAttacker:false});vf().__test.pause(true);},edition);
  const rays=await page.evaluate(source=>{
   const t=vf().__test,ref=new Function('hullData','clamp','return ('+source+')(hullData,clamp)')(t.hullData,(n,a,b)=>Math.max(a,Math.min(b,n)));let seed=9471,comparisons=0,hits=0;const failures=[];
   const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),same=(a,b)=>a===null?b===null:b!==null&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.is(a[k],b[k]));
   for(const s of t.state().ships.filter(s=>s.alive).slice(0,36)){
    s.angle=rnd()*Math.PI*2;s.px=s.x+(rnd()-.5)*90;s.py=s.y+(rnd()-.5)*90;
    for(let i=0;i<650;i++){
     const a=rnd()*Math.PI*2,offset=(rnd()-.5)*s.r*3,len=(.5+rnd()*6)*s.r,p={x:s.x+Math.cos(a)*len-Math.sin(a)*offset,y:s.y+Math.sin(a)*len+Math.cos(a)*offset,r:i%7?rnd()*7:0};
     let ex=s.x-Math.cos(a)*len-Math.sin(a)*offset,ey=s.y-Math.sin(a)*len+Math.cos(a)*offset;
     if(i%13===0){ex=p.x;ey=p.y;}if(i%17===0)ex=p.x;if(i%19===0)ey=p.y;
     const t0=i%2?0:rnd()*.45,t1=i%3?1:.5+rnd()*.5,expected=ref(s,p,ex,ey,t0,t1),actual=t.traceHullWide(s,p,ex,ey,t0,t1);comparisons++;if(actual)hits++;
     if(!same(expected,actual))failures.push({ship:s.type,i,p,ex,ey,t0,t1,expected,actual});
    }
    // Repeat against genuinely removed material, not a collision-circle proxy.
    t.damageHull(s,s.x,s.y,Math.min(30,s.d.hp*.1),1,0,'internal',1-s.team,{bypassShield:true});
    for(let i=0;i<100;i++){const p={x:s.x-s.r*3,y:s.y+(rnd()-.5)*s.r*2,r:rnd()*4},expected=ref(s,p,s.x+s.r*3,p.y),actual=t.traceHullWide(s,p,s.x+s.r*3,p.y);comparisons++;if(actual)hits++;if(!same(expected,actual))failures.push({ship:s.type,i,kind:'damaged',expected,actual});}
   }
   return{comparisons,hits,failures:failures.slice(0,8)};
  },makeTraceReference.toString());evidence.cases.push({edition,rays});
  check(`${edition}: exact voxel contacts, ties, normals, widths, moving hulls and damage`,rays.comparisons===27000&&rays.hits>1000&&rays.failures.length===0,JSON.stringify(rays));
 }
 check('Zero page and console errors',errors.length===0,errors.join(' | '));summary('large battle kernel fidelity');
}finally{
 evidence.mainSHA256=crypto.createHash('sha256').update(fs.readFileSync(new URL('../modular/js/03-main.js',import.meta.url))).digest('hex');evidence.result={fails:reporter.fails,skips:reporter.skips};fs.writeFileSync(new URL('./perf_evidence/'+filename,import.meta.url),JSON.stringify(evidence,null,2)+'\n');await browser.close();
}
applyExit();
