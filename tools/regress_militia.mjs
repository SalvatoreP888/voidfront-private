import fs from 'node:fs';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl,selectComputeBackend,createReporter} from './harness.mjs';
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),{check,summary,applyExit}=createReporter();
try {
 await gotoApp(page,resolveBaseUrl());await waitAppReady(page);await selectComputeBackend(page,'cpu');
 const opening=await page.evaluate(()=>{
  const t=vf().__test;t.pause(true);const el=document.getElementById('humanFaction');el.value='militia';el.dispatchEvent(new Event('change'));t.pause(true);
  const st=t.state(),ours=st.ships.filter(s=>s.team===0&&s.alive),allowed=['fighter','bomber','frigate','destroyer','cruiser'];
  return {key:st.factionChoice[0],name:st.FACTIONS[0],count:ours.length,fighters:ours.filter(s=>s.type==='fighter').length,types:[...new Set(ours.map(s=>s.type))],legal:ours.every(s=>allowed.includes(s.type)),volunteers:ours.every(s=>s.crewKind==='volunteers'&&s.vesselName.startsWith('CIV ')),brief:!document.getElementById('militiaBrief').hidden,counter:document.getElementById('blueN').nextSibling.textContent.trim(),focusedCruiser:ours.some(s=>s.type==='cruiser'&&s.x===st.camera.x&&s.y===st.camera.y),weapons:ours.filter(s=>s.type!=='fighter'&&s.type!=='bomber').every(s=>s.arsenal&&s.arsenal.mounts.length>0)};
 });
 check('Militia is selectable with an opening civilian swarm',opening.key==='militia'&&opening.name==='The Militia'&&opening.fighters>=140&&opening.fighters/opening.count>.75,JSON.stringify(opening));
 check('Every opening vessel is fighter through cruiser sized',opening.legal&&opening.types.length===5);
 check('Ships have volunteer crews, civilian names, working mounts and a command cruiser',opening.volunteers&&opening.weapons&&opening.focusedCruiser);
 check('Militia identity and ship limits are shown in the UI',opening.brief&&opening.counter==='escorts');
 const limits=await page.evaluate(()=>{
  const t=vf().__test,st=t.state(),forbidden=['carrier','battleship','flagship','bastion','spear','dronetender','biterbroodship'],n=st.ships.length,rng=t.rngState();
  const blocked=forbidden.every(type=>t.spawn(0,type,70000,40000,false)===null);
  for(const type of forbidden)t.deployAt(0,type,1,70000,40000);
  t.step(1);
  const options=[...document.getElementById('shiptype').options];
  const ui=forbidden.every(type=>options.find(op=>op.value===type)?.disabled&&options.find(op=>op.value===type)?.hidden);
  return {blocked,unchanged:n===st.ships.length,noPending:t.state().pending.every(p=>p.team!==0||!forbidden.includes(p.type)),ui,rngBefore:rng};
 });
 check('Heavy hulls are blocked at spawn and deployment, with no retry backlog',limits.blocked&&limits.unchanged&&limits.noPending,JSON.stringify(limits));
 check('Capital deployment options remain hidden and disabled after HUD updates',limits.ui);
 const convoy=await page.evaluate(()=>{
  const t=vf().__test,st=t.state(),first=st.ships.length;t.deployAt(0,'taskforce',1,65000,48000);const newShips=t.state().ships.slice(first);
  return {escorts:newShips.filter(s=>s.r>=20).length,fighters:newShips.filter(s=>s.type==='fighter').length,bombers:newShips.filter(s=>s.type==='bomber').length,legal:newShips.every(s=>['fighter','bomber','frigate','destroyer','cruiser'].includes(s.type))};
 });
 check('Volunteer convoy deploys six escorts, 36 fighters and six bombers',convoy.legal&&convoy.escorts===6&&convoy.fighters===36&&convoy.bombers===6,JSON.stringify(convoy));
 const production=await page.evaluate(()=>{
  const t=vf().__test;document.getElementById('reset').click();t.pause(true);
  const st=t.state(),initial=st.ships.filter(s=>s.team===0).length;for(const n of st.sites)if(n.owner===0&&n.type==='shipyard')n.build=0;
  t.step(3600);const ours=t.state().ships.filter(s=>s.alive&&s.team===0);
  return {initial,live:ours.length,legal:ours.every(s=>['fighter','bomber','frigate','destroyer','cruiser'].includes(s.type)),finite:t.invariants().finite,roster:t.rosterAudit().mismatches,pending:t.state().pending.filter(p=>p.team===0&&!['fighter','bomber','frigate','destroyer','cruiser'].includes(p.type)).length};
 });
 check('Shipyards and relief waves grow the civilian fleet without capitals',production.live>production.initial&&production.legal&&production.pending===0,JSON.stringify(production));
 check('Campaign remains finite with a correct fighter roster',production.finite&&production.roster.length===0);
 const complements=await page.evaluate(()=>{
  const rows=[...document.getElementById('crewTableBody').rows];
  const cruiser=rows.find(r=>r.cells[0].textContent==='Heavy cruiser');
  return {cruiser:cruiser?.cells[1].textContent,command:document.getElementById('watchHumanFlag').textContent};
 });
 // VF-041 already names this command hull Hearth; verify the actual civilian
 // complement and faction-specific name rather than the superseded UI label.
 check('Crew reference table and command camera describe civilian hulls',complements.cruiser==='180'&&complements.command==='Hearth mining cruiser',JSON.stringify(complements));
 const styles=await page.evaluate(()=>{
  const t=vf().__test;t.fractureLab();t.pause(true);const st=t.state();for(const s of st.ships)s.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  const types=['fighter','bomber','frigate','destroyer','cruiser'],ships=types.map((type,i)=>t.spawn(0,type,70000+i*400,42000,false));
  return ships.map(s=>({type:s.type,material:s.model.count,style:s.model.factionStyle,shape:Array.from(s.model.mat).join(','),weapon:t.armamentFor(s),interceptor:!!s.interceptor,shields:s.shieldCap,mounts:s.arsenal?.mounts.map(m=>m.kind)||[],special:s.extraArsenal?.mounts.map(m=>m.weapon)||[]}));
 });
 check('All five classes have distinct connected physical civilian hulls',styles.every(s=>s.style==='militia'&&s.material>20)&&new Set(styles.map(s=>s.shape)).size===5);
 check('Each class has unique real ammunition; shuttles use scrapshot rather than navy refits',new Set(styles.map(s=>s.weapon.label)).size===5&&!styles[0].interceptor,JSON.stringify(styles.map(({shape,...s})=>s)));
 check('Cutter and cruiser mount their salvage rockets and mining cutter',styles[3].special.includes('bottlepod')&&styles[4].special.includes('quarrybeam')&&styles[4].shields<1500&&styles[4].mounts.every(k=>k!=='beam'));
 const combat=await page.evaluate(()=>{
  const t=vf().__test;t.loadArsenalTrial();t.pause(true);t.step(1200);const st=t.state();
  return {legal:st.ships.filter(s=>s.team===0).every(s=>['fighter','bomber','frigate','destroyer','cruiser'].includes(s.type)),shots:st.escalationStats.shots,normal:st.terranStats,finite:t.invariants().finite};
 });
 check('Militia arsenal duel fires real specialist weapons with finite physics',combat.legal&&combat.shots>0&&combat.finite,JSON.stringify(combat));
 for(const id of ['humanTrial','interceptorTrial','lab','range']){
  const exists=await page.evaluate(id=>!!document.getElementById(id),id);if(!exists)continue;
  await page.evaluate(id=>{document.getElementById(id).click();vf().__test.pause(true);vf().__test.step(60);},id);
  check('Militia '+id+' trial uses legal hulls',await page.evaluate(()=>vf().__test.state().ships.filter(s=>s.team===0&&s.alive).every(s=>['fighter','bomber','frigate','destroyer','cruiser'].includes(s.type))));
 }
 await page.evaluate(fs.readFileSync(new URL('../modular/js/05-save-codec.js',import.meta.url),'utf8'));
 const saved=await page.evaluate(()=>{
  const t=vf().__test;document.getElementById('reset').click();t.pause(true);t.step(120);
  const doc=VFSaveCodec.decode(VFSaveCodec.encode(VFSaveCodec.capture(t.state(),{rng:t.rngState(),extras:t.__save.getExtra()})));
  VFSaveCodec.apply(doc,t.state(),{def:(team,type)=>vf().__triad.definition(team,type),updateMass:s=>t.updateMassProperties(s),refreshSpatial:()=>t.refreshSpatialIndex(),access:t.__save,stores:{wing:vf().__wingSupport.stats}});t.step(120);
  return {faction:t.state().factionChoice[0],finite:t.invariants().finite,legal:t.state().ships.filter(s=>s.team===0).every(s=>['fighter','bomber','frigate','destroyer','cruiser'].includes(s.type))};
 });
 check('Militia save/load retains the faction, legal fleet and finite continuation',saved.faction==='militia'&&saved.finite&&saved.legal,JSON.stringify(saved));
 const restored=await page.evaluate(()=>{
  const t=vf().__test,el=document.getElementById('humanFaction');el.value='aegis';el.dispatchEvent(new Event('change'));t.pause(true);
  const op=document.getElementById('shiptype').querySelector('[value="carrier"]');
  return {available:!op.hidden&&!op.disabled,capital:!!t.state().ships.find(s=>s.team===0&&s.type==='flagship'),brief:document.getElementById('militiaBrief').hidden,refit:!document.getElementById('interceptorEnabled').disabled};
 });
 check('Switching back restores the conventional navy and deployment controls',restored.available&&restored.capital&&restored.brief&&restored.refit,JSON.stringify(restored));
 check('No console or page errors',errors.length===0,errors.join(' | '));summary('militia regress');
} finally {await browser.close();}
applyExit();
