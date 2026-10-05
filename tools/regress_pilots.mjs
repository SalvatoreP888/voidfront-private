// UX v2 / Aurora / individual-pilot behavior. Uses the real CPU simulation.
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  selectComputeBackend, createReporter,
} from './harness.mjs';
import {captureScenario,computeFingerprint} from './golden_rounds.mjs';
import fs from 'node:fs';

const {browser}=await launchBrowser();
const {page,errors}=await openAppPage(browser);
const {check,summary,applyExit}=createReporter();
try {
  await gotoApp(page,resolveBaseUrl());
  await waitAppReady(page);
  await selectComputeBackend(page,'cpu');
  await page.evaluate(()=>vf().__test.pause(true));

  const toggle=await page.evaluate(()=>{
    const t=vf().__test,st=t.state();
    const before=JSON.stringify([st.sim,st.tick,t.rngState(),st.ships.map(s=>[s.id,s.x,s.y,s.hp])]);
    document.getElementById('uxV2Toggle').click();
    const off=!vf().classList.contains('ux-v2');
    document.getElementById('uxV2Toggle').click();
    return{off,on:vf().classList.contains('ux-v2'),same:before===JSON.stringify([st.sim,st.tick,t.rngState(),st.ships.map(s=>[s.id,s.x,s.y,s.hp])])};
  });
  check('UX toggle changes presentation without resetting the battle',toggle.off&&toggle.on&&toggle.same,JSON.stringify(toggle));

  await page.focus('#uxV2Toggle');
  await page.keyboard.press('Space');
  const keyboard=await page.evaluate(()=>({off:!vf().classList.contains('ux-v2'),paused:vf().__test.state().paused}));
  await page.keyboard.press('Space');
  keyboard.on=await page.evaluate(()=>vf().classList.contains('ux-v2'));
  check('Space activates the focused UX switch without consuming the pause shortcut',keyboard.off&&keyboard.on&&keyboard.paused,JSON.stringify(keyboard));

  const master=await page.evaluate(()=>{const input=document.getElementById('reinforce');input.checked=false;input.dispatchEvent(new Event('change'));const off=/global reinforcement switch is off/.test(document.getElementById('reinforcementStatus').textContent);input.checked=true;input.dispatchEvent(new Event('change'));return off&&/defender on.*attacker on/.test(document.getElementById('reinforcementStatus').textContent);});
  check('Master reinforcement status updates immediately while paused',master);

  const restrictions=await page.evaluate(()=>{const t=vf().__test;t.setFaction(1,'federation',true);t.pause(true);const blocked=document.getElementById('interceptorTrial').disabled;t.setFaction(1,'xenohive',true);t.pause(true);return{blocked,enabled:!document.getElementById('interceptorTrial').disabled};});
  check('Changing only the attacker refreshes small-craft trial eligibility',restrictions.blocked&&restrictions.enabled,JSON.stringify(restrictions));

  const aurora=await page.evaluate(()=>{
    const t=vf().__test,select=document.getElementById('humanFaction');
    const before=t.state().ships.find(s=>s.team===0&&s.type==='cruiser');
    const shield=before.shieldCap,shape=Array.from(before.model.mat).join(',');
    select.value='aurora';select.dispatchEvent(new Event('change'));
    const st=t.state(),ship=st.ships.find(s=>s.team===0&&s.type==='cruiser');
    return{key:st.factionChoice[0],name:st.FACTIONS[0],shield:ship.shieldCap>shield,shape:Array.from(ship.model.mat).join(',')!==shape,weapon:t.armamentFor(ship),palette:st.COLORS[0]};
  });
  check('Aurora is a playable defending faction',aurora.key==='aurora'&&aurora.name==='Aurora Covenant',JSON.stringify(aurora));
  check('Aurora has physical split-wing hulls and deeper shields',aurora.shape&&aurora.shield);
  check('Aurora ion weapon trades hull damage for shield damage',aurora.weapon.shield>1&&aurora.weapon.damage<1&&/ion/.test(aurora.weapon.label));

  const maneuver=await page.evaluate(()=>{
    // Verify the unchanged individual role layer; faction-specific choices
    // are exercised independently by regress_faction_tactics.mjs.
    const t=vf().__test,tactics=t.experience.factionTactics;t.setFactionTactics(false);t.fractureLab();t.pause(true);t.setPilotMode('tactical');
    const st=t.state();for(const s of st.ships)s.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
    const ship=t.spawn(0,'fighter',72000,42000,false),target=t.spawn(1,'carrier',72000+ship.r+210,42000,false);
    ship.target=target;ship.x=target.x-target.r-40;
    const first=t.pilotCombatGoal(ship,target,ship.d),p=t.shipPilot(ship);
    t.pilotTransitGoal(ship,{x:72000,y:42000});target.y+=15;
    const next=t.pilotCombatGoal(ship,target,ship.d);
    const lane=first.x===next.x&&first.y===next.y&&p.phase==='Break';
    const captain=t.spawn(0,'cruiser',71000,43000,false),foe=t.spawn(1,'cruiser',72500,43000,false);
    captain.target=foe;const brain=t.shipPilot(captain),range=Math.max(foe.r+captain.r+90,captain.d.range*.58)*brain.rangeBias;
    captain.x=foe.x-range;captain.y=foe.y;
    const a=t.pilotCombatGoal(captain,foe,captain.d);foe.x+=8;
    const b=t.pilotCombatGoal(captain,foe,captain.d);
    const hold=a.x===b.x&&a.y===b.y&&a.stop&&brain.phase==='Hold range';
    t.setFactionTactics(tactics);return{lane,hold,roles:[p.role,brain.role],finite:[first.x,first.y,a.x,a.y].every(Number.isFinite)};
  });
  check('Fighters finish their break maneuver instead of flipping goals',maneuver.lane);
  check('Capital firing lanes ignore small target movements',maneuver.hold);
  check('Ships have individual role memories and finite goals',maneuver.roles[0]!==maneuver.roles[1]&&maneuver.finite,JSON.stringify(maneuver));

  const commitment=await page.evaluate(()=>{
    const t=vf().__test;document.getElementById('reset').click();t.pause(true);
    const ship=t.spawn(0,'cruiser',70000,50000,false),target=t.spawn(1,'cruiser',71000,50000,false);
    const decoy=t.spawn(1,'fighter',ship.x+120,ship.y+120,false);
    ship.target=target;const p=t.shipPilot(ship);p.commitUntil=t.state().sim+5;
    t.refreshSpatialIndex();const committed=t.pilotTarget(ship)===target;
    target.alive=false;t.refreshSpatialIndex();const next=t.pilotTarget(ship);
    const releases=!!next?.alive&&next.team!==ship.team&&next!==target;
    ship.retreating=true;const withdraw=t.pilotTarget(ship)===null;
    return{committed,releases,withdraw,decoy:decoy?.id};
  });
  check('Target commitment survives decoys and releases destroyed targets',commitment.committed&&commitment.releases,JSON.stringify(commitment));
  check('Withdrawing pilots release their target',commitment.withdraw);

  const arrival=await page.evaluate(()=>{
    const t=vf().__test;t.fractureLab();t.pause(true);t.setPilotMode('tactical');
    const st=t.state();for(const s of st.ships)s.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
    const ship=t.spawn(0,'fighter',72000,42000,false);ship.order={kind:'move',x:72500,y:42000};
    t.refreshSpatialIndex();t.step(1800);
    const at={x:ship.x,y:ship.y},speed=Math.hypot(ship.vx,ship.vy);
    t.step(120);const drift=Math.hypot(ship.x-at.x,ship.y-at.y);
    const job=t.prepareComputeRecord(ship),data=t.packComputeRecords([job]),F=window.VoidfrontCompute.F;
    return{distance:Math.hypot(ship.x-ship.order.x,ship.y-ship.order.y),speed,drift,manual:ship.pilot.phase==='Manual order',gpuHostSteering:data[F.DUE]===0&&data[F.HASAI]===1&&Number.isFinite(data[F.AIVX]),finite:t.invariants().finite};
  });
  check('Manual move arrives and settles without oscillating',arrival.distance<=11&&arrival.speed<.5&&arrival.drift<1,JSON.stringify(arrival));
  check('Manual commands take priority over autonomous tactics',arrival.manual);
  check('GPU packing reuses tactical steering and keeps integration active',arrival.gpuHostSteering);
  check('Real fixed-step simulation stays finite',arrival.finite);

  const fingerprints=[];
  for(let run=0;run<2;run++){
    const battle=await captureScenario(page,errors,{steps:1200,pilots:'tactical'});
    fingerprints.push(computeFingerprint(battle.detail));
    check('Tactical battle '+(run+1)+' produces real combat and finite state',battle.maxRounds>0&&battle.invariants.finite&&battle.invariants.visualOverlapPairs===0,JSON.stringify({maxRounds:battle.maxRounds,overlaps:battle.invariants.visualOverlapPairs}));
  }
  check('Independent tactical battle resets are deterministic',fingerprints[0]===fingerprints[1],fingerprints.join(' / '));
  await page.evaluate(fs.readFileSync(new URL('../modular/js/05-save-codec.js',import.meta.url),'utf8'));
  const saved=await page.evaluate(()=>{
    const t=vf().__test,st=t.state(),first=st.ships.find(s=>s.alive&&s.pilot);
    const pilot=JSON.stringify(first.pilot);
    const ids=[...st.ships,...st.groups,...st.wrecks].map(s=>s.id);
    const doc=VFSaveCodec.capture(st,{rng:t.rngState(),idNext:Math.max(...ids)+1,extras:t.__save.getExtra(),wing:vf().__wingSupport.stats});
    const bytes=VFSaveCodec.encode(doc),decoded=VFSaveCodec.decode(bytes);
    const roundtrip=VFSaveCodec.encode(decoded)===bytes;
    t.setPilotMode('classic');document.getElementById('reset').click();t.pause(true);
    VFSaveCodec.apply(decoded,t.state(),{def:(team,type)=>vf().__triad.definition(team,type),updateMass:s=>t.updateMassProperties(s),refreshSpatial:()=>t.refreshSpatialIndex(),access:t.__save,stores:{wing:vf().__wingSupport.stats}});
    const restored=t.state().ships.find(s=>s.id===first.id),expected=JSON.parse(pilot);
    const memory=Object.keys(expected).every(k=>restored.pilot[k]===expected[k]);
    const mode=t.experience.pilots==='tactical';t.step(300);
    return{roundtrip,memory,mode,finite:t.invariants().finite,roster:t.rosterAudit().mismatches.length};
  });
  check('Save/load preserves individual pilot memory and intelligence mode',saved.roundtrip&&saved.memory&&saved.mode,JSON.stringify(saved));
  check('Restored tactical battle continues with finite state and a clean roster',saved.finite&&saved.roster===0);
  check('No console or page errors',errors.length===0,errors.join(' | '));
  summary('pilot regress');
} finally {
  await browser.close();
}
applyExit();
