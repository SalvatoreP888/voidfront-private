// Offline Chromium Canvas integration. No network, GPU, storage or FPS claims.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {launchBrowser,openAppPage,waitAppReady} from './harness.mjs';
const directory=process.env.VF_EVIDENCE_DIR||'_scratch/graphics-next';fs.mkdirSync(directory,{recursive:true});
const {browser}=await launchBrowser();
const report={kind:'offline Chromium Canvas integration',checks:[],screens:[]};
function check(name,pass,detail){report.checks.push({name,pass,detail});console.log(`${pass?'PASS':'FAIL'} ${name}`);assert.ok(pass,name);}
try{
 const {page,errors}=await openAppPage(browser);
 await page.setViewport({width:1440,height:900});
 await page.evaluate(()=>{globalThis.vf=()=>document.getElementById('vf');globalThis.requestAnimationFrame=()=>0;});
 await page.setContent(fs.readFileSync('Voidfront_Ancients_Ascendant.html','utf8'),{waitUntil:'load',timeout:90000});
 await waitAppReady(page);await page.evaluate(()=>vf().__test.pause(true));
 const catalogue=await page.evaluate(()=>{
  const C=VFComponents,G=VFNextGraphics,make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  let designs=0,holes=0,filled=0;const factions=vf().__v3.factions(),errors=[];
  for(const f of factions)for(const type of f.classes){
   const v=C.compile(vf().__shipyard.preset(f.key,type)),before=Array.from(v.mat).join()+Array.from(v.hp).join()+Array.from(v.top).join();
   for(const cut of [false,true]){
    const q=G.paintHull(v,0,cut,C.paletteFor(f.key),make,C,v.hp),g=q.canvas.getContext('2d'),data=g.getImageData(0,0,q.canvas.width,q.canvas.height).data;
    const cell=10,bx=18+v.nz*.65,by=18+v.nz*.85;
    for(let y=0;y<v.ny;y++)for(let x=0;x<v.nx;x++){
     const px=Math.floor(bx+(x+.5)*cell),py=Math.floor(by+(y+.5)*cell),alpha=data[(px+py*q.canvas.width)*4+3];
     if(v.top[x+y*v.nx]<0){holes++;if(alpha!==0)errors.push(`${f.key}/${type}: hole ${x},${y}`);}
     else{filled++;if(alpha===0)errors.push(`${f.key}/${type}: invisible ${x},${y}`);}
    }
   }
   if(before!==Array.from(v.mat).join()+Array.from(v.hp).join()+Array.from(v.top).join())errors.push(`${f.key}/${type}: mutation`);
   designs++;
  }
  const v=C.compile(vf().__shipyard.preset('aegis','cruiser')),ref=v.hp.slice(),i=v.top.findIndex(x=>x>=0);
  for(let z=0;z<v.nz;z++){v.mat[i+z*v.plane]=0;v.hp[i+z*v.plane]=0;}v.top[i]=-1;
  const q=G.paintHull(v,0,false,C.paletteFor('aegis'),make,C,ref),x=i%v.nx,y=Math.floor(i/v.nx),alpha=q.canvas.getContext('2d').getImageData(Math.floor(18+v.nz*.65+(x+.5)*10),Math.floor(18+v.nz*.85+(y+.5)*10),1,1).data[3];
  return{factions:factions.length,designs,holes,filled,errors,removedAlpha:alpha};
 });
 check('Every stock faction and hull renders both hull and interior without filling physical holes',catalogue.factions===26&&catalogue.designs===226&&!catalogue.errors.length&&catalogue.removedAlpha===0,catalogue);
 const state=await page.evaluate(async()=>{
  const g=vf(),t=g.__test,v=g.__v3;
  await v.start({...v.configuration(),defender:'aegis',attacker:'machine',seed:64063,production:false,reinforceDefender:false,reinforceAttacker:false,rules:v.defaultRules()});t.pause(true);t.step(120);
  const before=JSON.stringify(await v.capture()),rng=t.rngState(),selector=document.getElementById('artStyleSelect');
  for(let i=0;i<20;i++){selector.value=i%2?'classic':'next';selector.dispatchEvent(new Event('change'));}
  const after=JSON.stringify(await v.capture()),saved=await v.capture();t.step(120);const future=JSON.stringify(await v.capture());
  await v.load(saved);t.pause(true);selector.value='next';selector.dispatchEvent(new Event('change'));t.step(120);
  return{unchanged:before===after,rngUnchanged:rng===saved.rng,futureEqual:future===JSON.stringify(await v.capture()),finite:t.invariants().finite};
 });
 check('Style switches do not change saves, RNG, physics or 120-tick continuation',state.unchanged&&state.rngUnchanged&&state.futureEqual&&state.finite,state);
 const cues=await page.evaluate(()=>{
  const G=VFNextGraphics,make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;},g=make(200,200).getContext('2d');
  const p={x:0,y:0,r:2},h={x:0,y:0,size:8,life:.5,max:1};
  const base={enabled:true,scale:1,viewWidth:200,viewHeight:200,createSurface:make};
  const ignored=G.drawEnergy(g,{...base,ships:[{alive:true,r:20,x:0,y:0,flame:1,lastShot:0}],rounds:[{...p,_gone:true},{...p,_intercepted:true}]});
  const counted=G.drawEnergy(g,{...base,hits:Array(1000).fill(h),rounds:Array(1000).fill(p),reducedFlash:true});
  return{ignored,counted};
 });
 check('No fictional ship lights, no retired-round glows, strict decorative budgets',cues.ignored.ships===0&&cues.ignored.rounds===0&&cues.counted.ships===120&&cues.counted.rounds===180,cues);
 for(const style of ['classic','next']){
  await page.evaluate(style=>{const s=vf().__test.state().ships.find(s=>s.alive&&s.r>60);if(s)vf().__v3.visitCamera({x:s.x,y:s.y,z:70});const el=document.getElementById('artStyleSelect');el.value=style;el.dispatchEvent(new Event('change'));},style);
  const file=path.join(directory,`graphics-${style}.png`);await page.screenshot({path:file});report.screens.push(file);
 }
 check('No game runtime errors',errors.length===0,errors);
 report.passed=true;
}finally{fs.writeFileSync(path.join(directory,'graphics-next-browser.json'),JSON.stringify(report,null,2));await browser.close();}
