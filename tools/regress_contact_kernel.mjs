// Independent original three-pass contact solver and ordered hull-query oracle.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';
const filename=process.env.VF_EVIDENCE_NAME||'vf051-contact-kernel.json';if(!/^[\w-]+\.json$/.test(filename))throw Error('Invalid report name');
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),{check,summary,applyExit}=reporter;
const evidence={label:'Software CPU/Canvas; independent original ordered contact response oracle',checks:[],errors};
try{
 await gotoApp(page,new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));
 const result=await page.evaluate(()=>{
  const t=vf().__test,sp=vf().__spatial,issues=[],maxR=sp.world().MAX_R;let values=0,queries=0,gridChecks=0,seed=79321;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  // Frozen VF-050 arithmetic; no optimized bucket bounds/query cache used.
  function reference(bodies){const sg=new sp.Grid(220),fc=new sp.Grid(64),small=bodies.filter(s=>s.alive&&!s.transit&&s.r<20),out=[];let contacts=0;
   for(let pass=0;pass<3;pass++){contacts=0;sg.build(bodies);fc.build(small);
    for(const a of bodies){if(!a.alive||a.transit)continue;for(const bucket of (a.r<20?fc:sg).nearBuckets(a.x,a.y,a.r+(a.r<20?20:maxR)+4,out))for(const b of bucket){if(b===a||!b.alive||b.transit)continue;if(a.r<20?(b.r>=20||b.id<=a.id):(b.r>=20&&b.id<=a.id))continue;let dx=b.x-a.x,dy=b.y-a.y,min=a.r+b.r+1.2,len2=dx*dx+dy*dy;if(len2>=min*min)continue;contacts++;let len=Math.sqrt(len2);if(len<1e-7){dx=Math.cos(a.id*1.9);dy=Math.sin(a.id*1.9);len=1;}const nx=dx/len,ny=dy/len,wa=1/(a.d.mass*(.25+.75*a.structure)),wb=1/(b.d.mass*(.25+.75*b.structure)),sum=wa+wb,push=(min-len)*.985;t.moveSafe(a,-nx*push*wa/sum,-ny*push*wa/sum,false);t.moveSafe(b,nx*push*wb/sum,ny*push*wb/sum,false);const vel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(vel<0){const j=-vel/sum;a.vx-=j*wa*nx;a.vy-=j*wa*ny;b.vx+=j*wb*nx;b.vy+=j*wb*ny;}}}
    if(!contacts)break;}if(contacts)sg.build(bodies);return{bodies,sg,fc};
  }
  // All test bodies are transient solver fixtures; restore the actual actors.
  const actors=t.state().ships,saved=actors.slice(),kernel=sp.contactKernel,nativeCases=[];
  try{
   for(let scene=0;scene<16;scene++){
    if(kernel&&scene>=12){kernel.disabled=scene===13;kernel.clear();if(scene===14){const native=kernel.instance.exports.contacts;let hits=0;kernel.instance={exports:{contacts(...args){native(...args);if(kernel.output[0]>0&&++hits===3)throw Error('Forced contact failure after private scratch writes');}}};}}
    const n=scene<8?160:scene<12?360:800,origin=scene===2?[145,150]:scene===3?[143700,83600]:[69960,38940],bodies=[];
    for(let i=0;i<n;i++){const r=scene===15?32:scene===0?12:scene===1?28:[8,12,19.99,20,32,75,180,420][i%8];bodies.push({id:scene%2?n-i:i+1,x:origin[0]+(scene===4?0:Math.floor(rnd()*12)*64+(rnd()-.5)*18),y:origin[1]+(scene===4?0:Math.floor(rnd()*10)*64+(rnd()-.5)*18),vx:(rnd()-.5)*50,vy:(rnd()-.5)*50,r,structure:.05+rnd()*.95,d:{mass:.5+rnd()*180},alive:i%37!==36,transit:i%53===52?{}:null});}
    const control=bodies.map(s=>({...s,d:{...s.d}}));actors.length=0;actors.push(...bodies);
    for(let frame=0;frame<5;frame++){const beforeSG=sp.grids.sg().builds,beforeFC=sp.grids.fighter().builds,ref=reference(control);sp.separateShips();const view=grid=>Array.from(grid.cells.entries()).filter(([key,bucket])=>bucket.length).sort((a,b)=>a[0]-b[0]).map(([key,bucket])=>[key,bucket.map(q=>q.id)]);for(const [actual,expected,before]of [[sp.grids.sg(),ref.sg,beforeSG],[sp.grids.fighter(),ref.fc,beforeFC]]){gridChecks++;if((JSON.stringify(view(actual))!==JSON.stringify(view(expected))||actual.builds-before!==expected.builds||actual.maxOccupancy<expected.maxOccupancy)&&issues.length<8)issues.push({grid:actual.cell,scene,frame,builds:actual.builds-before,expectedBuilds:expected.builds});}for(let i=0;i<n;i++)for(const key of ['x','y','vx','vy']){values++;if(!Object.is(bodies[i][key],control[i][key])&&issues.length<8)issues.push({scene,frame,i,key,actual:bodies[i][key],expected:control[i][key]});}}
    if(kernel&&scene>=12)nativeCases.push({scene,...kernel.stats(),heldActors:kernel.objects.length});
   }
  }finally{actors.length=0;actors.push(...saved);if(kernel){kernel.disabled=false;kernel.clear();}t.refreshSpatialIndex();}
  return{values,gridChecks,nativeCases,issues};
 });evidence.oracles=result;check('Contact chains, bucket crossings, zero-distance pairs, boundaries and three-pass order are exact',result.issues.length===0,JSON.stringify(result));
 check('160 final ordered grids, build counts and occupancy retain their reference behavior',result.gridChecks===160&&result.issues.length===0);
 check('Native responses, unavailable WASM, failure after scratch writes and reset retain the complete solver',result.nativeCases.length===4&&result.nativeCases[0].calls>0&&result.nativeCases[1].calls===0&&result.nativeCases[2].invalidations===1&&result.nativeCases[3].calls>0&&result.nativeCases[3].stages>0&&result.nativeCases.every(c=>c.heldActors===0));
 check('No browser or console errors',errors.length===0,errors.join(' | '));summary('complete native contact response');
}finally{
 evidence.result={fails:reporter.fails,skips:reporter.skips};evidence.mainSHA256=crypto.createHash('sha256').update(fs.readFileSync(new URL('../modular/js/03-main.js',import.meta.url))).digest('hex');fs.writeFileSync(new URL('./perf_evidence/'+filename,import.meta.url),JSON.stringify(evidence,null,2)+'\n');await browser.close();
}applyExit();
