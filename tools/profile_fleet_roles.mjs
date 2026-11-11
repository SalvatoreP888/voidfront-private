// Paid task-force engagements complement control-ship mirror duels. Fixed
// stepping measures actual outcomes, never interactive frame performance.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl} from './harness.mjs';
const out=process.env.VF_EVIDENCE_DIR||'_scratch/fleet-warfare/task-forces';fs.mkdirSync(out,{recursive:true});
const {browser}=await launchBrowser(),report={label:'Paid fixed-tick task-force diagnostics in model seconds (cinematic 30x); not live-frame throughput or duel-band qualification',seed:54054,cases:[],findings:[]};
try{
 const {page,errors}=await openAppPage(browser);await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});const url=new URL('',resolveBaseUrl());url.searchParams.set('execution','sync');await gotoApp(page,url.href);await waitAppReady(page);
 report.clock=await page.evaluate(()=>VFFleetBalance.clock);
 report.sourceHash=await page.evaluate(async()=>{window.__taskforce=await VFSimulationWorker.create({search:'?execution=sync',viewport:{width:1280,height:800}});return __taskforce.ready.sourceHash;});
 report.buildManifest=JSON.parse(fs.readFileSync('tools/build_manifest.json','utf8'));assert.equal(report.sourceHash,report.buildManifest.inputs['modular/js/03-main.js']);for(const [file,expected]of Object.entries(report.buildManifest.inputs))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),expected,'Rebuild before fleet-role profiling: '+file);
 for(const [defender,attacker]of [['loom','aegis'],['stormglass','martian']]){
  const config=await page.evaluate(({defender,attacker})=>{const g=vf(),rules=g.__v3.defaultRules();return{...g.__v3.configuration(),rules,map:'open-space',defender,attacker,seed:54054,production:false,reinforceDefender:false,reinforceAttacker:false,scene:{version:1,formation:'line',distance:900,teams:[defender,attacker].map(f=>[['cruiser',1],['destroyer',2],['frigate',4],['fighter',8]].map(([type,count])=>({blueprint:g.__shipyard.presetForRules(f,type,rules),count})))}};},{defender,attacker});
  const result=await page.evaluate(async config=>{await __taskforce.call('__v3.start',config);await __taskforce.call('__studio.pause',true);return __taskforce.call('profile',1800);},config);
  assert(result.invariants.finite&&result.rosterMismatches===0&&result.shipsThatFired>=4);assert(result.fleet.hits>0&&result.exotic.shots>0);assert(new Set(result.roles.map(s=>s.role)).size>=2);delete result.values;
  if(defender==='loom'&&!(result.exotic.cuts||result.exotic.tensions))report.findings.push('Loom fired paid control weapons but this engagement recorded no applied cut or tension.');
  report.cases.push({defender,attacker,config,...result});fs.writeFileSync(path.join(out,'task-forces.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({defender,attacker,sim:result.simulatedSeconds,fired:result.shipsThatFired,peakRounds:result.peakRounds,exotic:result.exotic,hits:result.fleet.hits}));
 }
 assert.deepEqual(errors,[]);report.errors=errors;report.complete=true;report.buildManifest=JSON.parse(fs.readFileSync('tools/build_manifest.json','utf8'));fs.writeFileSync(path.join(out,'task-forces.json'),JSON.stringify(report,null,2)+'\n');
}finally{await browser.close();}
