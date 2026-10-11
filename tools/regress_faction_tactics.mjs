// Real faction switches and physical hulls; independent tactical invariants.
// Hardware execution is covered separately by the native-adapter diagnostic.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {evidencePath,launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl,selectComputeBackend,selectRenderBackend,createReporter} from './harness.mjs';
const factions=[['aegis',0],['martian',0],['helios',0],['nomad',0],['imperium',0],['aurora',0],['militia',0],['federation',0],['xenohive',1],['machine',1],['reavers',1],['choir',1],['crystal',1],['pirates',1],['ancients',1],['veyra',1],['stormglass',0],['loom',1],['inertial',1]];
const evidenceName=process.env.VF_EVIDENCE_NAME||'vf040-faction-tactics.json';if(!/^[\w-]+\.json$/.test(evidenceName))throw new Error('Invalid evidence filename');
const {browser}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter(),{check,summary,applyExit}=reporter,rows=[];
try{
 await gotoApp(page,resolveBaseUrl());await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 for(const [key,team] of factions){
  const row=await page.evaluate(({key,team})=>{
   const t=vf().__test;t.pause(true);
   for(const [id,value] of [['humanFaction',team?'aegis':key],['enemyFaction',team?key:'xenohive']]){const el=document.getElementById(id);el.value=value;el.dispatchEvent(new Event('change'));t.pause(true);}
   t.fractureLab();t.pause(true);t.setPilotMode('tactical');t.setFactionTactics(true);
   for(const s of t.state().ships)s.alive=false;t.__save.syncRoster(t.state().ships);t.refreshSpatialIndex();
   const ship=t.spawn(team,'cruiser',66000,40000,false),target=t.spawn(1-team,'cruiser',69000,40000,false);
   if(!ship||!target)throw Error('Physical tactic fixture '+key);
   const p=t.shipPilot(ship);p.rangeBias=1;p.side=1;ship.homeStart=null;ship.target=target;ship.scan=999;ship.order=null;ship.objective=6;ship.systemId=1;
   const rng=t.rngState(),goal=t.pilotCombatGoal(ship,target,ship.d),doctrine=t.pilotDoctrine(ship),distance=Math.hypot(goal.x-target.x,goal.y-target.y),rngUnchanged=rng===t.rngState();
   ship.x=goal.x;ship.y=goal.y;ship.vx=ship.vy=0;ship.route=null;
   const hold=t.pilotCombatGoal(ship,target,ship.d);target.x+=8;const hold2=t.pilotCombatGoal(ship,target,ship.d);
   const stable=hold.stop&&hold.x===hold2.x&&hold.y===hold2.y&&p.holding;
   const job=t.prepareComputeRecord(ship),hostGoal=job.goal?.x===hold2.x&&job.goal?.y===hold2.y;
   const facing=t.pilotBroadsideAngle(ship),before=ship.angle;t.step(1);
   const turn=Math.atan2(Math.sin(ship.angle-before),Math.cos(ship.angle-before));
   const facingBounded=Math.abs(turn)<=ship.d.turn*(.35+.65*ship.systems.engine)/60+1e-8;
   ship.order={kind:'hold',x:ship.x+100,y:ship.y};const manualGoal={x:ship.order.x,y:ship.order.y,stop:true};
   const manual=t.pilotTransitGoal(ship,manualGoal)===manualGoal&&t.pilotBroadsideAngle(ship)===null;
   ship.order=null;ship.retreating=true;const retreatGoal={x:66000,y:41000,stop:true};
   const retreat=t.pilotTransitGoal(ship,retreatGoal)===retreatGoal&&t.pilotBroadsideAngle(ship)===null;ship.retreating=false;
   let artillery=true;
   if(['imperium','pirates'].includes(key)){const gun=t.spawn(team,'spear',62000,45000,false);gun.target=target;t.shipPilot(gun).holding=true;artillery=t.pilotBroadsideAngle(gun)===null;}
   let strike=null;
   if(!['federation','ancients'].includes(key)){
    const f=t.spawn(team,'fighter',64000,42000,false);if(!f)throw Error('Fighter fixture '+key);f.homeStart=null;f.target=target;
    f.x=target.x-target.r-40;f.y=target.y;const a=t.pilotCombatGoal(f,target,f.d);target.y+=10;const b=t.pilotCombatGoal(f,target,f.d);
    const committed=a.x===b.x&&a.y===b.y&&f.pilot.phase==='Break';
    // Use one near-pass clearance for both compact doctrines; retain the old
    // heavy/classic literals when exercising the actual published reference.
    const compact=!!t.compactFighters?.(),clearance=compact?145:t.combatRefinement?.()?235:130;
    f.pilot.phase='Approach';f.pilot.phaseUntil=0;f.x=target.x-target.r-clearance;f.y=target.y;t.pilotCombatGoal(f,target,f.d);
    strike={committed,earlyBreak:f.pilot.phase==='Break',duration:f.pilot.phaseUntil-t.state().sim,compact,clearance};
   }
   return{key,team,name:doctrine?.name,goal,normalizedRange:distance/ship.d.range,stable,hostGoal,manual,retreat,artillery,facing,facingBounded,turned:Math.abs(turn)>1e-8,strike,rngUnchanged};
  },{key,team});rows.push(row);
  check(`${key}: physical capital doctrine, stable firing lane and host goal`,!!row.name&&row.stable&&row.hostGoal&&row.rngUnchanged&&[row.goal.x,row.goal.y].every(Number.isFinite),JSON.stringify(row));
  check(`${key}: manual/withdrawal priority, bounded facing and artillery exemption`,row.manual&&row.retreat&&row.facingBounded&&row.artillery);
  if(row.strike)check(`${key}: strike pilot finishes its committed escape`,row.strike.committed);
  if(['imperium','pirates'].includes(key))check(`${key}: real broadside facing changes hull orientation`,row.facing!==null&&row.turned);
 }
 const by=Object.fromEntries(rows.map(r=>[r.key,r]));
 check('All sixteen legacy and three expansion factions have distinct named doctrines',rows.length===19&&new Set(rows.map(r=>r.key)).size===19&&factions.every(([key])=>rows.some(r=>r.key===key))&&new Set(rows.map(r=>r.name)).size===19);
 check('Siege factions hold farther normalized ranges than assault factions',by.helios.normalizedRange>by.martian.normalizedRange&&by.crystal.normalizedRange>by.xenohive.normalizedRange&&by.ancients.normalizedRange>by.martian.normalizedRange);
 check('Militia breaks early while the Hive maintains close swarm pressure',by.militia.strike.earlyBreak&&!by.xenohive.strike.earlyBreak);
 check('Nomad and Reaver capitals take wider flank lanes than Aegis',Math.abs(by.nomad.goal.y-40000)>Math.abs(by.aegis.goal.y-40000)+100&&Math.abs(by.reavers.goal.y-40000)>Math.abs(by.aegis.goal.y-40000)+100);
 const screen=await page.evaluate(()=>{
  const t=vf().__test,sel=document.getElementById('humanFaction');sel.value='militia';sel.dispatchEvent(new Event('change'));t.pause(true);t.fractureLab();t.pause(true);t.setPilotMode('tactical');
  for(const s of t.state().ships)s.alive=false;t.__save.syncRoster(t.state().ships);t.refreshSpatialIndex();
  const f=t.spawn(0,'fighter',66000,40000,false),civilian=t.spawn(0,'cruiser',64000,40000,false),threat=t.spawn(1,'cruiser',67500,40000,false),decoy=t.spawn(1,'cruiser',69000,40000,false);
  f.x=66000;f.y=40000;threat.x=66400;threat.y=40000;decoy.x=66350;decoy.y=40000;threat.target=civilian;
  t.__save.setScalars({...t.state(),seed:t.rngState(),id:Math.max(...t.state().ships.map(s=>s.id))+1,labMode:false});t.refreshSpatialIndex();
  t.setFactionTactics(true);t.__save.clearClaims();const protects=t.scanTarget(f)===threat;
  t.setFactionTactics(false);t.__save.clearClaims();const original=t.scanTarget(f)===decoy;
  return{protects,original};
 });
 check('Volunteer pilots prioritize a threat to civilian cruisers; off restores old preference',screen.protects&&screen.original,JSON.stringify(screen));
 const saved=await page.evaluate(async()=>{
  const t=vf().__test;document.getElementById('reset').click();t.pause(true);t.setPilotMode('tactical');t.setFactionTactics(true);
  const before=JSON.stringify([t.state().sim,t.state().tick,t.state().ships.map(s=>[s.id,s.x,s.y,s.hp])]);
  t.setFactionTactics(false);const off=t.state().ships.every(s=>t.pilotDoctrine(s)===null);t.setFactionTactics(true);
  const worldSame=before===JSON.stringify([t.state().sim,t.state().tick,t.state().ships.map(s=>[s.id,s.x,s.y,s.hp])]);
  const e=t.__save.getExtra();t.setFactionTactics(false);t.__save.setExtra(e);const restored=t.experience.factionTactics;
  const legacy={...e};delete legacy.factionTactics;t.__save.setExtra(legacy);const legacyOff=!t.experience.factionTactics;
  t.setFactionTactics(true);t.setPilotMode('classic');const classic=t.state().ships.every(s=>t.pilotDoctrine(s)===null)&&document.getElementById('factionTactics').disabled;t.setPilotMode('tactical');
  return{off,worldSame,restored,legacyOff,classic};
 });
 check('Tactics toggle and Classic preserve the live world and original decision path',saved.off&&saved.worldSame&&saved.classic,JSON.stringify(saved));
 check('Save extras restore tactics choice; legacy saves retain original pilots',saved.restored&&saved.legacyOff);
 check('No page/console errors',errors.length===0,errors.join(' | '));summary('faction tactics');
 const source=await(await fetch(new URL('js/03-main.js',resolveBaseUrl()))).text();fs.writeFileSync(evidencePath(evidenceName),JSON.stringify({label:'CPU physical hull / host goal / tactical invariants',sourceSHA256:crypto.createHash('sha256').update(source).digest('hex'),browser:await browser.version(),rows,screen,saved,errors,result:{fails:reporter.fails,skips:reporter.skips}},null,2)+'\n');
}finally{await browser.close();}
applyExit();
