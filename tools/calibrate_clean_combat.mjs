// Deterministic, paid stock-design duels. No injected shots or damage.
import fs from 'node:fs';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend} from './harness.mjs';
const base=process.env.VF_BASE_URL||'http://127.0.0.1:8745/_scratch/clean-combat/baseline/modular/index.html';
const out=process.env.VF_CALIBRATION_OUT||'_scratch/clean-combat/baseline-duels.json';
const scales=process.env.VF_HULL_SCALES?process.env.VF_HULL_SCALES.split(',').map(Number):[null];let activeScale=null;const {browser}=await launchBrowser();const report={source:base,seedSet:[54054,79321,1048576],cases:[]};
try{
 const {page,errors}=await openAppPage(browser);page.setDefaultTimeout(180000);await page.setRequestInterception(true);page.on('request',request=>{if(activeScale!==null&&request.url().endsWith('/50-weapon-feel.js'))request.respond({status:200,contentType:'application/javascript',body:fs.readFileSync('modular/js/50-weapon-feel.js','utf8').replace(/HULL_SCALE=[0-9.]+/,'HULL_SCALE='+activeScale)});else request.continue();});await page.evaluateOnNewDocument(()=>{window.requestAnimationFrame=()=>0;});await gotoApp(page,base);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 for(const scale of scales){activeScale=scale;if(scale!==null){await gotoApp(page,base);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');}
 for(const [opponent,type]of [['machine','destroyer'],['veyra','cruiser']].filter(([,type])=>!process.env.VF_DUEL_TYPE||type===process.env.VF_DUEL_TYPE))for(const seed of report.seedSet){
  const result=await page.evaluate(async({opponent,type,seed})=>{
   const g=vf(),config=g.__v3.configuration();config.map='open-space';
   const scene={version:1,formation:'line',distance:1000,teams:['aegis',opponent].map(f=>[{blueprint:g.__shipyard.preset(f,type),count:1}])};
   await g.__v3.start({...config,defender:'aegis',attacker:opponent,seed,production:false,reinforceDefender:false,reinforceAttacker:false,scene});g.__studio.pause(true);
   const t=g.__test,st=t.state();for(const s of st.ships)s.alive=false;const ships=[t.spawn(0,type,71500,42000,false),t.spawn(1,type,72500,42000,false)],start=t.state().sim;
   for(const s of ships){const enemy=ships.find(t=>t.team!==s.team);s.target=enemy;s.order={kind:'attack',id:enemy.id};s.warp=0;s.homeStart=null;s.departAt=0;s.transit=null;s.x=s.px=72000+(s.team?500:-500);s.y=s.py=42000;s.angle=s.turret=s.team?Math.PI:0;for(const m of [...s.componentState.mounts,...(s.arsenal?.mounts||[]),...(s.extraArsenal?.mounts||[])])if(m){m.angle=s.angle;m.cooldown=0;}}
   t.refreshSpatialIndex();let steps=0,shots=0,lastShot=0;
   while(steps<54000&&ships.every(s=>s.alive)){t.step(30);steps+=30;shots=ships.reduce((n,s)=>n+s.componentState.shots,0);lastShot=Math.max(lastShot,...ships.map(s=>s.lastShot||0));if(steps>7200&&steps/60-(lastShot-start)>90)break;}
   const loss=g.__living.ledger().events.filter(e=>ships.some(s=>s.id===e.id)).at(0);return{opponent,type,seed,seconds:loss?loss.time-start:steps/60,firstLoss:ships.some(s=>!s.alive),lastShot:lastShot-start,shots,ships:ships.map(s=>({team:s.team,alive:s.alive,hp:s.hp,maxHP:s.d.hp,ammo:s.catastrophe.magazines.reduce((n,m)=>n+m.reserve,0),capacity:s.catastrophe.magazines.reduce((n,m)=>n+m.capacity,0)}))};
  },{opponent,type,seed});result.scale=scale;report.cases.push(result);fs.mkdirSync(out.slice(0,out.lastIndexOf('/')),{recursive:true});fs.writeFileSync(out,JSON.stringify({...report,errors},null,2)+'\n');console.log(JSON.stringify(result));
 }
 }
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close();}
