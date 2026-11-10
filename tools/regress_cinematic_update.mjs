// Visual geometry, read-only rendering, cache budgets, offline sound and the
// real arena-completion lifecycle. CPU/Canvas; no hardware-GPU claim.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl} from './harness.mjs';
const directory=path.resolve(process.env.VF_EVIDENCE_DIR||'_scratch/cinematic/verified',process.env.VF_APP_PATH?'standalone':'modular');
fs.mkdirSync(directory,{recursive:true});
const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href;
const {browser}=await launchBrowser();const checks=[];let report={};
function check(name,condition){assert.ok(condition,name);checks.push(name);console.log('PASS '+name);}
try{
 const {page,errors}=await openAppPage(browser);await page.setViewport({width:1440,height:960});
 await gotoApp(page,url);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 await page.evaluate(()=>vf().__studio.pause(true));
 const masks=await page.evaluate(()=>{
  const C=VFComponents,output=[];
  for(const faction of ['aegis','veyra','xenohive','militia','machine','ancients']){
   const bp=vf().__shipyard.preset(faction,'cruiser'),v=C.compile(bp),before=JSON.stringify({top:[...v.top],hp:[...v.hp],parts:bp.parts});
   // Punch a deterministic real hole in this isolated volume, not a cover sprite.
   let damagedCell=-1;for(let i=0;i<v.top.length;i++)if(v.top[i]>=0&&i%v.nx>v.nx*.35&&i%v.nx<v.nx*.65){damagedCell=i;break;}
   if(damagedCell>=0){for(let z=0;z<v.nz;z++){v.mat[damagedCell+z*v.plane]=0;v.hp[damagedCell+z*v.plane]=0;}v.top[damagedCell]=-1;}
   const physical=JSON.stringify({top:[...v.top],hp:[...v.hp],mat:[...v.mat]}),pic=vf().__living.paint(v,0,false),image=pic.canvas.getContext('2d').getImageData(0,0,pic.canvas.width,pic.canvas.height);
   let mismatches=0,live=0,holes=0;
   for(let y=0;y<v.ny;y++)for(let x=0;x<v.nx;x++){const alpha=image.data[((10+y*12+6)*image.width+10+x*12+6)*4+3],expected=v.top[x+y*v.nx]>=0;if(expected)live++;else holes++;if((alpha>0)!==expected)mismatches++;}
   output.push({faction,mismatches,live,holes,damagedCell,paintReadOnly:physical===JSON.stringify({top:[...v.top],hp:[...v.hp],mat:[...v.mat]}),cinematic:pic.cinematic===true,sourceBytes:before.length});
  }
  return output;
 });
 for(const row of masks)check(row.faction+': exterior preserves the exact occupied-cell mask, including deleted material',row.mismatches===0&&row.live>0&&row.holes>0&&row.damagedCell>=0&&row.paintReadOnly&&row.cinematic);
 report.masks=masks;

 // Model an enabled saved preference on a fresh page, before any audio gesture.
 await page.evaluate(()=>{vf().__test.state().options.sound=true;document.getElementById('sound').checked=true;});
 await page.click('#observatoryOpen');await page.click('[data-scene="contact"]');await page.click('#observerLaunch');await page.waitForFunction(()=>!document.getElementById('observatoryDialog').open);
 check('Launch opens battle audio even with an already enabled sound preference',await page.evaluate(()=>vf().__audio.status().enabled&&vf().__audio.status().limit===VFBattleAudio.MAX_SOURCES));
 await page.evaluate(()=>{vf().__studio.pause(true);vf().__test.step(600);vf().__living.watch(false);vf().__v3.visitCamera({x:71000,y:42000,z:85});});
 const rendering=await page.evaluate(async()=>{
  const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
  const hash=async value=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(canonical(value)))))].map(b=>b.toString(16).padStart(2,'0')).join('');
  const before=await hash(await vf().__v3.capture()),rng=vf().__test.rngState();vf().__test.render(1);vf().__test.render(1);
  const warm=VFCinematicEngine.status();const pixels=()=>document.getElementById('space').getContext('2d').getImageData(0,0,document.getElementById('space').width,document.getElementById('space').height).data;
  // Chromium may change Canvas backing after repeated readbacks. Warm that
  // path before comparing exact paused pixels from the same rasterizer.
  for(let i=0;i<3;i++){vf().__test.render(1);pixels();}
  window.__vfPausedFirst=document.getElementById('space').toDataURL();const first=await crypto.subtle.digest('SHA-256',pixels());
  vf().__test.render(1);window.__vfPausedSecond=document.getElementById('space').toDataURL();const second=await crypto.subtle.digest('SHA-256',pixels()),after=await hash(await vf().__v3.capture());
  return{before,after,rngBefore:rng,rngAfter:vf().__test.rngState(),warm,hot:VFCinematicEngine.status(),samePixels:[...new Uint8Array(first)].join() === [...new Uint8Array(second)].join(),rounds:vf().__test.state().rounds.length};
 });
 check('Rendering preserves the complete player save and world RNG',rendering.before===rendering.after&&rendering.rngBefore===rendering.rngAfter);
 if(!rendering.samePixels){const images=await page.evaluate(()=>[window.__vfPausedFirst,window.__vfPausedSecond]);for(let i=0;i<images.length;i++)fs.writeFileSync(path.join(directory,'paused-'+i+'.png'),Buffer.from(images[i].split(',')[1],'base64'));}
 check('Paused animations render identical pixels at the same simulation instant',rendering.samePixels);
 check('The real battle exercises the new projectile renderer',rendering.rounds>0&&rendering.hot.rounds>0);
 check('Warmed frames reuse bounded sprite resources',rendering.warm.builds===rendering.hot.builds&&rendering.hot.cache<=rendering.hot.maxCache);
 report.rendering=rendering;
 await page.screenshot({path:path.join(directory,'fleet-frame.png')});

 const offline=await page.evaluate(async()=>{
  const ctx=new OfflineAudioContext(2,Math.ceil(48000*3),48000),mix=VFBattleAudio.create(ctx,{ambient:false});
  for(const kind of ['shell','rail','rocket','veyra-disc','beam'])mix.fire(kind,40,(kind.length%3-1)*.6);
  mix.hit(80,0);for(let i=0;i<200;i++)mix.fire('autocannon',20,0);
  const status=mix.status(),buffer=await ctx.startRendering();let peak=0,energy=0;
  for(let ch=0;ch<buffer.numberOfChannels;ch++){const data=buffer.getChannelData(ch);for(const x of data){peak=Math.max(peak,Math.abs(x));energy+=x*x;}}
  return{status,peak,rms:Math.sqrt(energy/(buffer.length*2)),samples:buffer.length};
 });
 check('Layered weapon and explosion audio produces a real signal without clipping',offline.rms>.001&&offline.peak<1);
 check('Audio source budget holds under an event storm',offline.status.peak<=offline.status.limit&&offline.status.events>=5&&offline.status.dropped>0);
 report.audio=offline;

 // A deliberately controlled elimination fixture exercises the engine's own
 // resolution and completion event. The UI never invents an outcome.
 await page.evaluate(()=>{
  vf().__studio.pause(true);vf().__living.watch(false);
  const st=vf().__test.state();for(const ship of st.ships)if(ship.team===1)ship.alive=false;
  st.rounds.length=0;st.wrecks.length=0;vf().__test.step(180);
 });
 await page.waitForSelector('#observerResult[open]',{timeout:30000});
 const result=await page.evaluate(()=>({arena:vf().__v3.status().arena,title:document.getElementById('observerResultTitle').textContent,stats:document.getElementById('observerResultNumbers').innerText,seed:vf().__v3.configuration().seed}));
 check('Aftermath reports the real winning faction and survivor count',result.arena.winner===0&&result.title.includes('Terran Aegis')&&result.stats.includes(String(result.arena.alive[0])));
 await page.screenshot({path:path.join(directory,'aftermath.png')});
 await page.click('#observerReplay');await page.waitForFunction(()=>!document.getElementById('observerResult').open);
 await page.evaluate(()=>vf().__studio.pause(true));
 check('Replay restores the same setup and seed as a fresh encounter',await page.evaluate(seed=>vf().__v3.configuration().seed===seed&&vf().__v3.status().arena.completedAt===null&&vf().__v3.status().arena.alive.every(n=>n>0),result.seed));
 check('No browser or console errors',errors.length===0);
 report={...report,checks,errors,passed:true};fs.writeFileSync(path.join(directory,'cinematic-update.json'),JSON.stringify(report,null,2)+'\n');
 console.log('Cinematic update: '+checks.length+' checks passed.');
}finally{await browser.close();}
