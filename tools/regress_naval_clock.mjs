// Measure real playback, not accelerated test steps or labels alone.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
import {performance} from 'node:perf_hooks';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl} from './harness.mjs';
const out=process.env.VF_EVIDENCE_DIR||'_scratch/fleet-warfare/naval-clock';fs.mkdirSync(out,{recursive:true});
const report={label:'Actual mission-clock playback; 30 mission seconds per model second; fixed 1/60 physics step',cases:[],checks:[]};
const check=name=>{report.checks.push(name);console.log('PASS '+name);},persist=()=>fs.writeFileSync(path.join(out,'naval-clock.json'),JSON.stringify(report,null,2)+'\n');
const {browser}=await launchBrowser();
try{
 const {page,errors}=await openAppPage(browser);await page.setViewport({width:1280,height:800});const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl());url.searchParams.set('execution','sync');await gotoApp(page,url.href);await waitAppReady(page);
 for(const execution of ['worker','main']){
  await page.evaluate(async execution=>{const g=vf(),rules=g.__v3.defaultRules();await g.__v3.start({...g.__v3.configuration(),rules,map:'open-space',defender:'aegis',attacker:'machine',seed:54054,production:false,reinforceDefender:false,reinforceAttacker:false,scene:{version:1,formation:'line',distance:6000,teams:['aegis','machine'].map(f=>['battleship','fighter'].map(type=>({blueprint:g.__shipyard.presetForRules(f,type,rules),count:1})))}});g.__studio.pause(true);await g.__execution.activate({execution});},execution);
  for(const [speed,seconds] of [[30,2],[1,6]]){
   const initial=await page.evaluate(async speed=>{const g=vf();g.__studio.pause(true);await g.__execution.barrier();await g.__execution.command('setSimulationSpeed',speed);const s=g.__test.state();return{tick:s.tick,clock:g.__battleTime.status(),execution:g.__execution.status()};},speed);
   const start=performance.now();await page.evaluate(()=>vf().__studio.pause(false));await new Promise(resolve=>setTimeout(resolve,seconds*1000));
   const final=await page.evaluate(async speed=>{const g=vf();g.__studio.pause(true);await g.__execution.barrier();await g.__execution.command('setSimulationSpeed',speed);return{tick:g.__test.state().tick,clock:g.__battleTime.status(),finite:g.__test.invariants().finite,execution:g.__execution.status(),speedText:document.getElementById('speedValue').textContent};},speed),wallSeconds=(performance.now()-start)/1000;
   const row={execution,speed,wallSeconds,initial,final,modelRate:(final.clock.modelSeconds-initial.clock.modelSeconds)/wallSeconds,missionRate:(final.clock.missionSeconds-initial.clock.missionSeconds)/wallSeconds};report.cases.push(row);persist();
   assert(final.finite);assert.equal(final.execution.execution,execution);assert.equal(final.clock.missionSecondsPerModelSecond,30);assert.equal(final.clock.physicsStep,1/60);assert.equal(final.clock.viewingSpeed,speed);assert.equal(final.clock.modelRate,speed/30);
   assert(Math.abs(row.missionRate/speed-1)<(speed===1?.22:.12),JSON.stringify(row));assert(Math.abs((final.tick-initial.tick)/60-(final.clock.modelSeconds-initial.clock.modelSeconds))<1e-7);
   check(execution+' '+speed+'x advances actual mission time at its stated rate and preserves the fixed physics step');
  }
  await page.evaluate(async()=>{await vf().__execution.command('setSimulationSpeed',900);vf().__studio.pause(false);});await new Promise(resolve=>setTimeout(resolve,150));
  const switched=await page.evaluate(async()=>{await vf().__execution.command('setSimulationSpeed',1);return vf().__test.state().tick;});await new Promise(resolve=>setTimeout(resolve,750));
  const settled=await page.evaluate(async()=>{const g=vf();g.__studio.pause(true);await g.__execution.barrier();await g.__execution.command('setSimulationSpeed',1);return{tick:g.__test.state().tick,execution:g.__execution.status()};});
  assert(settled.tick-switched<=3,JSON.stringify({execution,switched,settled}));check(execution+' a slow-speed command discards obsolete fast-forward debt without inventing progress');
 }
 await page.evaluate(async()=>{const g=vf();await g.__execution.command('setSimulationSpeed',900);const rules={...g.__v3.defaultRules(),format:2,effects:'effects-v3',hullEndurance:VFWeaponFeel.ENDURANCE};delete rules.fleetWarfare;delete rules.stances;await g.__v3.start({...g.__v3.configuration(),rules,map:'open-space',defender:'aegis',attacker:'machine',production:false,reinforceDefender:false,reinforceAttacker:false,scene:{version:1,formation:'line',distance:2000,teams:['aegis','machine'].map(f=>[{blueprint:g.__shipyard.presetForRules(f,'frigate',rules),count:1}])}});g.__studio.pause(true);g.__test.step(60);});
 const legacy=await page.evaluate(()=>vf().__battleTime.status());assert.equal(legacy.missionSecondsPerModelSecond,1);assert.equal(legacy.modelSeconds,legacy.missionSeconds);assert(legacy.viewingSpeed<=30);check('Archived rules keep their original clock and playback units');
 assert.deepEqual(errors,[]);check('No browser errors');report.legacy=legacy;report.complete=true;persist();
}finally{await browser.close();}
