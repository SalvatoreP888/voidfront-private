// Source-bound CPU/Canvas observations of real Frontier battles. No hidden
// actor/round caps and no translation of headless timing into hardware FPS.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,selectRenderBackend,readBackendStatus,resolveBaseUrl,createReporter} from './harness.mjs';
const directory=process.env.VF_EVIDENCE_DIR||'_scratch/vf064',name=process.env.VF_EVIDENCE_NAME||'frontier-performance.json';fs.mkdirSync(directory,{recursive:true});
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter();
const evidence={label:'Software Chromium CPU/Canvas; 60 FPS hardware qualification remains open',hardware:{cpu:os.cpus()[0]?.model,logicalCPUs:os.cpus().length,memoryBytes:os.totalmem()},args,samples:[],checks:[],screens:[],errors};
const record=(name,pass,detail)=>{reporter.check(name,!!pass,JSON.stringify(detail));evidence.checks.push({name,pass:!!pass,detail});};
function fixture({ships,defender='frontier',attacker='machine'}){
 const g=document.getElementById('vf'),t=g.__test;document.getElementById('humanFaction').value=defender;document.getElementById('humanFaction').dispatchEvent(new Event('change'));document.getElementById('enemyFaction').value=attacker;document.getElementById('enemyFaction').dispatchEvent(new Event('change'));document.getElementById('reset').click();t.pause(true);const st=t.state();for(const s of st.ships)s.alive=false;t.__save.syncRoster(st.ships);for(const key of ['rounds','pending','wrecks','chips'])st[key].length=0;t.refreshSpatialIndex();Object.assign(st.options,{speed:1,production:true,reinforce:true,reinforceDefender:true,reinforceAttacker:true,shakes:false,director:false});
 const fleets=[[],[]];for(const team of [0,1])for(let i=0;i<ships/2;i++){
  const system=i%3,center=st.systems[system],slot=Math.floor(i/3),type=slot<18?['carrier','battleship','cruiser','destroyer','frigate','bomber'][slot%6]:slot%13===0?'bomber':'fighter',heavy=!['fighter','bomber'].includes(type),column=heavy?Math.floor(slot/10):Math.floor((slot-18)/38),row=heavy?slot%10:slot%38,sign=team?-1:1;
  const s=t.spawn(team,type,center.x-sign*(heavy?1000+column*680:500+Math.max(0,column)*55),center.y+(row-(heavy?4.5:18.5))*(heavy?610:65),false);if(!s)throw Error('Fleet was truncated');s.objective=system===0?5:system===1?6:14;s.homeStart=null;s.departAt=0;s.warp=0;s.order=null;s.scan=0;s.aiNext=0;fleets[team].push(s);
 }
 t.refreshSpatialIndex();Object.assign(st.camera,{x:72000,tx:72000,y:42000,ty:42000,z:6,tz:6});return{initial:st.ships.filter(s=>s.alive).length,teams:fleets.map(f=>f.length),production:st.options.production,reinforcements:[st.options.reinforceDefender,st.options.reinforceAttacker],rules:g.__v3.rules()};
}
try{
 await page.setViewport({width:1280,height:800});await gotoApp(page,new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 for(const ships of [1000,2000])for(let run=0;run<3;run++){
  const setup=await page.evaluate(fixture,{ships});record(`${ships}/${run}: complete initial fleet and normal growth settings`,setup.initial===ships&&setup.teams.every(n=>n===ships/2)&&setup.production&&setup.reinforcements.every(Boolean)&&setup.rules.frontier==='frontier-v1',setup);
  await page.evaluate(()=>{vf().__test.step(60);vf().__test.perf(true);});
  const sample=await page.evaluate(()=>{const g=vf(),t=g.__test,start=performance.now();t.step(180);const tickMs=(performance.now()-start)/180;t.render();const draw=performance.now();for(let i=0;i<30;i++)t.render();const renderMs=(performance.now()-draw)/30,st=t.state(),iv=t.invariants(),roster=t.rosterAudit();return{tickMs,renderMs,serialBudgetMs:tickMs+renderMs,finite:iv.finite,roster:roster.mismatches,ships:st.ships.filter(s=>s.alive).length,rounds:st.rounds.length,wrecks:st.wrecks.length,shots:st.ships.reduce((n,s)=>n+(s.componentState?.shots||0),0),stages:t.perf(),pool:t.poolStats()};});
  evidence.samples.push({requestedShips:ships,run,setup,...sample});record(`${ships}/${run}: actual combat and finite authoritative state`,sample.finite&&!sample.roster.length&&sample.shots>0,sample);
 }
 const file=path.join(directory,name.replace('.json','')+'-2000.png');await page.screenshot({path:file});evidence.screens.push(file);
 const before=await page.evaluate(()=>vf().__v3.capture()),hash=v=>crypto.createHash('sha256').update(JSON.stringify(v, (k,v)=>k==='_staticMark'?undefined:v)).digest('hex');await page.evaluate(()=>{const t=vf().__test;for(let i=0;i<60;i++)t.render();});const after=await page.evaluate(()=>vf().__v3.capture());record('Rendering a massive Frontier battle never advances saved simulation or RNG',hash(before)===hash(after),{before:hash(before),after:hash(after)});
 evidence.backends=await readBackendStatus(page);record('No runtime errors or unexplained backend fallback',!errors.length,errors);evidence.browser=await browser.version();evidence.summary={fails:reporter.fails,skips:reporter.skips};reporter.summary('Frontier performance observations');reporter.applyExit();
}catch(error){evidence.fatal=error.stack;throw error;}finally{
 evidence.sourceHashes=Object.fromEntries(['modular/js/03-main.js','modular/js/27-frontier-fleet.js','tools/perf_frontier.mjs','tools/build_manifest.json'].map(file=>[file,crypto.createHash('sha256').update(fs.readFileSync(new URL('../'+file,import.meta.url))).digest('hex')]));fs.writeFileSync(path.join(directory,name),JSON.stringify(evidence,null,2)+'\n');await browser.close();
}
