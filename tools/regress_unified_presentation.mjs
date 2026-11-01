// Native Canvas checks of the actual shipping primitives, not a concept render.
import fs from 'node:fs';import assert from 'node:assert/strict';
import {launchBrowser,openAppPage,waitAppReady} from './harness.mjs';
import {setupSwarmBattle} from './swarm_fixture.mjs';
const dir=process.env.VF_EVIDENCE_DIR||'_scratch/unified';fs.mkdirSync(dir,{recursive:true});
const {browser}=await launchBrowser();const report={kind:'Native Canvas weapon presentation',checks:[]};
const check=(name,pass,detail)=>{report.checks.push({name,pass,detail});console.log(pass?'PASS':'FAIL',name);assert.ok(pass,name);};
try{
 const page=await browser.newPage();await page.setViewport({width:1440,height:1080,deviceScaleFactor:1});await page.setContent('<html><body style="margin:0;background:#07101b"><canvas id="sheet" width="1440" height="1080"></canvas></body></html>');
 await page.addScriptTag({path:'modular/js/45-weapon-art.js'});
 const test=await page.evaluate(()=>{
  const A=VFWeaponArt,make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};A.setSurface(make);
  const families=['kinetic','rail','plasma','missile','crystal','ion','flak','corrosive','disc','bolt','beam'],kinds=['cannon','rail','plasma','torpedo','crystal','ion','flak','corrosive','lens','bolt','laser'];
  const g=document.getElementById('sheet').getContext('2d'),textures=[];g.fillStyle='#07101b';g.fillRect(0,0,1440,1080);g.fillStyle='#f2f7ff';g.font='600 36px Arial';g.fillText('VOIDFRONT / WEAPON SYSTEMS',48,60);g.fillStyle='#93a8ba';g.font='16px Arial';g.fillText('Actual in-game sprite recipes · mounted guns, physical rounds, muzzle flashes and beams',48,92);
  let changed=false;
  for(let i=0;i<families.length;i++){
   const x=48+i%3*460,y=128+Math.floor(i/3)*228;
   g.fillStyle='#0d1928';g.fillRect(x,y,424,204);g.fillStyle='#20334a';g.fillRect(x,y,424,1);g.fillStyle='#d9e6f1';g.font='600 17px Arial';g.fillText(families[i].toUpperCase(),x+20,y+30);g.fillStyle='#58718b';g.font='12px Arial';g.fillText('MOUNT                              ORDNANCE',x+20,y+55);
   textures.push(A.texture('round',families[i]).canvas.toDataURL());
   g.save();g.translate(x+62,y+104);g.scale(3,3);A.mount(g,{x:0,y:0},0,18,{kind:kinds[i],cd:1},.15);A.muzzle(g,{x:24,y:0,angle:0,size:5,weapon:kinds[i]},.7,1,false);A.round(g,{x:88,y:0,vx:500,vy:0,kind:kinds[i],r:1},1);g.restore();
   g.save();g.translate(x+24,y+163);g.scale(1.25,1.25);for(let j=0;j<3;j++)A.round(g,{x:40+j*100,y:0,vx:500,vy:[0,100,-100][j],kind:kinds[i],r:1},1);g.restore();
   const p=Object.freeze({x:20,y:20,vx:10,vy:5,kind:kinds[i],r:1,age:.5,damage:25,source:1}),before=JSON.stringify(p);A.round(make(80,80).getContext('2d'),p,1);changed||=before!==JSON.stringify(p);
  }
  g.fillStyle='#0d1928';g.fillRect(968,812,424,204);g.fillStyle='#d9e6f1';g.font='600 17px Arial';g.fillText('SUSTAINED FIRE',988,842);g.fillStyle='#58718b';g.font='12px Arial';g.fillText('GPU-ATLAS READY · CACHED TEXTURES',988,865);A.beam(g,{x0:990,y0:907,x1:1365,y1:907,color:'#9edfff'},.9,.35);A.beam(g,{x0:990,y0:955,x1:1365,y1:955,color:'#ffb46d'},.8,.5);
  g.fillStyle='#6d849a';g.font='13px Arial';g.fillText('Presentation only: no changes to trajectories, damage, collision radii, clocks, or save data.',48,1046);
  const round=Object.freeze({x:10,y:10,vx:20,vy:0,r:1,kind:'cannon'}),off=make(32,32).getContext('2d');const retired=A.round(off,{...round,_gone:true},1),intercepted=A.round(off,{...round,_intercepted:true},1);A.enabled=false;const disabled=A.round(off,round,1),beamDisabled=A.beam(off,{x0:0,y0:0,x1:20,y1:0},1,1);A.enabled=true;
  for(let i=0;i<1000;i++)for(const type of ['round','mount','muzzle','beam'])A.texture(type,families[i%families.length],'#'+(i*59387%0xffffff).toString(16).padStart(6,'0'));
  let invalid=false;try{A.texture('invalid','rail');}catch{invalid=true;}
  const sum=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.reduce((s,n,i)=>s+(i%4===3?n:0),0),normal=make(120,80),reduced=make(120,80),e={x:30,y:40,angle:0,size:12,weapon:'rail'};A.muzzle(normal.getContext('2d'),e,1,1,false);A.muzzle(reduced.getContext('2d'),e,1,1,true);
  return{distinct:new Set(textures).size,changed,retired,intercepted,disabled,beamDisabled,textures:A.stats().textures,invalid,normalAlpha:sum(normal),reducedAlpha:sum(reduced)};
 });
 check('Eleven distinct weapon families',test.distinct===11,test);check('No physical mutation or retired-round rendering',!test.changed&&!test.retired&&!test.intercepted&&!test.disabled&&!test.beamDisabled,test);check('Four thousand palette requests stay within 128 textures',test.textures<=128&&test.invalid,test.textures);check('Reduced flashes reduce intensity',test.reducedAlpha<test.normalAlpha*.5,test);
 await page.screenshot({path:dir+'/weapon-systems.png'});await page.close();
 const {page:battle,errors}=await openAppPage(browser);await battle.setViewport({width:1440,height:960});await battle.evaluate(()=>{globalThis.vf=()=>document.getElementById('vf');globalThis.requestAnimationFrame=()=>0;});await battle.setContent(fs.readFileSync('Voidfront_Ancients_Ascendant.html','utf8'),{waitUntil:'load',timeout:90000});await waitAppReady(battle);
 await battle.evaluate(async()=>{const v=vf().__v3;await v.start({...v.configuration(),seed:79321,production:false,reinforceDefender:false,reinforceAttacker:false,rules:v.defaultRules()});vf().__test.pause(true);});await battle.evaluate(setupSwarmBattle,{ships:200});await battle.evaluate(()=>vf().__test.step(360));
 const live=await battle.evaluate(async()=>{const v=vf().__v3,t=vf().__test,before=JSON.stringify(await v.capture()),st=t.state(),rng=t.rngState();for(let i=0;i<20;i++)t.render();return{unchanged:before===JSON.stringify(await v.capture()),rng:rng===t.rngState(),rounds:st.rounds.length,stats:VFWeaponArt.stats(),finite:t.invariants().finite,style:document.getElementById('artStyleSelect').value};});
 check('Paid projectiles use unified art without changing saved state or RNG',live.unchanged&&live.rng&&live.rounds>0&&live.stats.rounds>0&&live.finite&&live.style==='next',live);
 await battle.evaluate(()=>{const t=vf().__test;Object.assign(t.state().camera,{x:72000,y:42000,tx:72000,ty:42000,z:30,tz:30});t.render();});await battle.screenshot({path:dir+'/unified-battle.png'});check('No browser errors',errors.length===0,errors);report.passed=true;
}finally{fs.writeFileSync(dir+'/presentation-validation.json',JSON.stringify(report,null,2));await browser.close();}
