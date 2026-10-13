import fs from 'node:fs';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,resolveBaseUrl,readBackendStatus} from './harness.mjs';
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),checks=[];
const directory=process.env.VF_EVIDENCE_DIR||'_scratch/vf066';fs.mkdirSync(directory,{recursive:true});
function check(name,pass,detail){checks.push({name,pass:!!pass,detail});console.log((pass?'PASS ':'FAIL ')+name);}
try{
 await page.setViewport({width:1440,height:1000});await gotoApp(page,new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 const keys=await page.evaluate(()=>vf().__v3.factions().map(f=>f.key));
 for(const key of keys){
  const result=await page.evaluate(async key=>{
   const g=vf(),v=g.__v3,t=g.__test,C=VFComponents;
   await v.start({...v.configuration(),defender:key,attacker:key,seed:66011,production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:v.defaultRules()});t.pause(true);
   const rows=[];for(const type of v.factions().find(f=>f.key===key).classes){
    const s=t.spawn(0,type,72000,40000,false);let expected=C.redesign(C.preset(key,type,VF2Assets));expected=C.refit(expected);expected=VFCombatRefinement.reinforceBlueprint(expected,C);expected=C.fighterRefit(expected);
    rows.push({type,id:s.model.blueprint.id,expected:expected.id,editor:g.__shipyard.preset(key,type).id,valid:g.__shipyard.validate(s.model.blueprint).valid,radius:s.r,parts:s.model.blueprint.parts.filter(p=>C.weapons[p.kind]).map(p=>p.kind),hangars:C.outputs(s.model.blueprint).hangar});
   }
   t.step(30);return{rows,rules:v.rules(),finite:t.invariants().finite};
  },key);
  check(key+': all actual stock hulls and editor designs use the rebuilt physical assembly',result.rows.every(r=>r.id===r.expected&&r.id===r.editor&&r.valid)&&result.rules.hullDesigns==='fleet-hulls-v1'&&result.finite,result);
  const fighter=result.rows.find(r=>r.type==='fighter'),capital=result.rows.find(r=>r.type==='cruiser');
  if(fighter)check(key+': tiny fighter carries one blaster',fighter.parts.length===1&&fighter.parts[0]==='fighterBlaster'&&(!capital||fighter.radius<capital.radius*.18),{fighter,capital});
 }
 const delivery=await page.evaluate(async()=>{
  const g=vf(),v=g.__v3,t=g.__test,C=VFComponents;
  await v.start({...v.configuration(),defender:'sporehost',attacker:'machine',seed:66013,production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:v.defaultRules()});t.pause(true);
  const st=t.state();for(const b of st.ships)b.alive=false;for(const k of ['rounds','wrecks','chips','pending','rocks','statics'])st[k].length=0;t.__save.syncRoster(st.ships);
  const source=t.spawn(0,'flagship',71000,42000,false),target=t.spawn(1,'cruiser',71700,42000,false);
  for(const b of [source,target]){b.warp=0;b.homeStart=null;b.departAt=0;b.angle=b.turret=0;b.vx=b.vy=b.driveOmega=b.impactSpin=0;b.scan=b.reload=b.aiNext=b.launch=9999;b.order={kind:'hold',x:b.x,y:b.y};b.arsenal=b.extraArsenal=null;}
  source.target=target;source.order={kind:'attack',id:target.id};target.target=null;t.refreshSpatialIndex();
  const index=source.model.blueprint.parts.findIndex(p=>p.kind==='breachSporePod'),part=source.model.blueprint.parts[index],m=source.componentState.mounts[index],kit=C.weapons.breachSporePod;
  m.cooldown=0;const reserve=()=>source.catastrophe.magazines.reduce((n,r)=>n+r.reserve,0),ammo=reserve(),energy=source.componentState.energy;let round=null;
  for(let i=0;i<600&&!round;i++){t.updateSciFiMount(source,m,part,index,kit);round=st.rounds.find(p=>p.source===source.id&&p.sciFi?.kind==='breachSporePod');}
  if(!round)return{fired:false};const launch={x:round.x,y:round.y,vx:round.vx,vy:round.vy};
  for(let i=0;i<1200&&st.rounds.includes(round);i++){t.updateRounds();t.flushDamage();}
  const colonies=g.__sciFi.controller().capture().sporehost.colonies;return{fired:true,launch,ammoSpent:ammo-reserve(),energySpent:energy-source.componentState.energy,colony:colonies.some(c=>c.bodyId===target.id),survived:target.alive,finite:t.invariants().finite};
 });
 check('A rebuilt off-axis capital mount physically delivers a paid pod onto surviving hull material',delivery.fired&&delivery.ammoSpent===6&&delivery.energySpent===8&&delivery.colony&&delivery.survived&&delivery.finite,delivery);
 const replay=await page.evaluate(async()=>{
  const v=vf().__v3,t=vf().__test,canon=x=>JSON.stringify((function sort(v){return Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>k!=='_staticMark').map(k=>[k,sort(v[k])])):v;})(x));
  const records=[];for(const modern of [true,false]){
   const rules=v.defaultRules();if(!modern)delete rules.hullDesigns;
   await v.start({...v.configuration(),defender:'frontier',attacker:'synod',seed:66012,production:true,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules});t.pause(true);t.step(60);
   const checkpoint=JSON.stringify(await v.capture());t.step(120);const future=await v.capture();await v.load(JSON.parse(checkpoint));t.pause(true);const restored=await v.capture();t.step(120);const continued=await v.capture();
   const ids=t.state().ships.filter(s=>s.model?.blueprint&&!s.componentCustom).every(s=>{const C=VFComponents;let bp=C.preset(s.factionKey,s.type,VF2Assets);if(modern)bp=C.redesign(bp);bp=C.fighterRefit(VFCombatRefinement.reinforceBlueprint(C.refit(bp),C));return bp.id===s.model.blueprint.id;});
   records.push({modern,atLoad:canon(JSON.parse(checkpoint))===canon(restored),future:canon(future)===canon(continued),ids,checkpoint,restored:JSON.stringify(restored),futureDocument:JSON.stringify(future),continued:JSON.stringify(continued)});
  }return records;
 });
 for(const record of replay)check((record.modern?'Rebuilt':'Historical')+' hulls restore complete saved state and 120-tick continuation including production',record.atLoad&&record.future&&record.ids,record);
 const rejection=await page.evaluate(async()=>{
  const v=vf().__v3;const before=JSON.stringify(await v.capture()),bad=JSON.parse(before);bad.globals.extras.v2.hullDesigns='unavailable-v2';bad.globals.extras.player.rules.hullDesigns='unavailable-v2';let rejected=false;try{await v.load(bad);}catch{rejected=true;}return{rejected,unchanged:before===JSON.stringify(await v.capture())};
 });check('Unknown hull version cannot replace an active battle',rejection.rejected&&rejection.unchanged,rejection);
 await page.evaluate(()=>vf().__shipyardUI.open({blueprint:vf().__shipyard.preset('frontier','flagship')}));
 const before=await page.evaluate(()=>vf().__shipyardUI.draft());await page.click('#yardGridSize');await page.$eval('#yardWidth',e=>e.value='128');await page.$eval('#yardHeight',e=>e.value='128');await page.click('#yardGridApply');await page.click('#yardFit');await page.waitForFunction(()=>vf().__shipyardUI.transform().cell<5);
 const grid=await page.evaluate(()=>({draft:vf().__shipyardUI.draft(),transform:vf().__shipyardUI.transform(),rect:document.getElementById('yardCanvas').getBoundingClientRect().toJSON(),front:document.getElementById('yardFront').textContent}));
 check('128-cell grid preserves every part and fits the canvas with a visible front indicator',grid.draft.width===128&&grid.draft.height===128&&grid.draft.parts.every((p,i)=>p.kind===before.parts[i].kind&&p.x-before.parts[i].x===Math.floor((128-before.width)/2)&&p.y-before.parts[i].y===Math.floor((128-before.height)/2))&&grid.transform.x>=0&&grid.transform.y>=0&&grid.transform.x+128*grid.transform.cell<=grid.rect.width&&grid.transform.y+128*grid.transform.cell<=grid.rect.height&&grid.front.includes('FRONT'),grid);
 await page.screenshot({path:directory+'/shipyard-128.png',fullPage:true});
 await page.click('#yardUndo');check('Grid resize can be undone without changing the design',await page.evaluate(before=>JSON.stringify(vf().__shipyardUI.draft())===JSON.stringify(before),before));
 await page.click('#yardGridSize');await page.$eval('#yardWidth',e=>e.value='6');await page.$eval('#yardHeight',e=>e.value='6');await page.click('#yardGridApply');check('Shrinking through occupied parts is rejected',await page.evaluate(before=>document.querySelector('#yardGridError').textContent.length>0&&JSON.stringify(vf().__shipyardUI.draft())===JSON.stringify(before),before));await page.click('#yardGridCancel');
 await page.evaluate(()=>vf().__shipyardUI.close());
 const atlas=await page.evaluate(()=>{
  const C=VFComponents,c=document.createElement('canvas');c.width=1600;c.height=2600;const g=c.getContext('2d');g.fillStyle='#07101b';g.fillRect(0,0,c.width,c.height);
  const rows=vf().__v3.factions(),types=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship','bastion','spear'];
  rows.forEach((f,row)=>{const y=30+row*102;g.fillStyle='#d5e4f4';g.font='bold 15px sans-serif';g.fillText(f.name,12,y);f.classes.forEach(type=>{const col=types.indexOf(type),bp=C.fighterRefit(VFCombatRefinement.reinforceBlueprint(C.refit(C.redesign(C.preset(f.key,type,VF2Assets))),C)),cell=Math.min(146/bp.width,68/bp.height),x=10+col*158+(146-bp.width*cell)/2;const sprite=document.createElement('canvas');sprite.width=bp.width*12;sprite.height=bp.height*12;const paint=sprite.getContext('2d');for(const p of bp.parts)C.paintPart(paint,p,p.x*12,p.y*12,12,1,false,f.key,false,bp);g.drawImage(sprite,x,y+8,bp.width*cell,bp.height*cell);g.fillStyle='#849bb1';g.font='11px sans-serif';g.fillText(type,12+col*158,y+88);});});
  return c.toDataURL('image/png').split(',')[1];
 });fs.writeFileSync(directory+'/all-faction-hulls.png',Buffer.from(atlas,'base64'));
 check('No browser errors',errors.length===0,errors);
 const report={browser:await browser.version(),backend:await readBackendStatus(page),checks,errors};fs.writeFileSync(directory+'/'+(process.env.VF_EVIDENCE_NAME||'fleet-hulls.json'),JSON.stringify(report,null,2)+'\n');if(checks.some(c=>!c.pass))process.exitCode=1;
}catch(error){await page.screenshot({path:directory+'/failure.png',fullPage:true});console.log(await page.evaluate(()=>({gridDialog:document.getElementById('yardGridTitle')?.closest('dialog')?.open,gridError:document.getElementById('yardGridError')?.textContent})));throw error;}finally{await browser.close();}
