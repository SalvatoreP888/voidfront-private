// Actual stock ships, mounted weapons, paid rounds and the live rigid solver.
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,resolveBaseUrl} from './harness.mjs';
const out=process.env.VF_EVIDENCE_DIR||'_scratch/fleet-warfare/cinematics';fs.mkdirSync(out,{recursive:true});
const report={sourceHash:crypto.createHash('sha256').update(fs.readFileSync('modular/js/03-main.js')).digest('hex'),checks:[]},check=name=>{report.checks.push(name);console.log('PASS '+name);};
const {browser}=await launchBrowser();
try{
 const {page,errors}=await openAppPage(browser);await page.setViewport({width:1600,height:900});await page.evaluateOnNewDocument(()=>requestAnimationFrame=()=>0);
 if(process.env.VF_CINEMATIC_DIAGNOSTIC)await page.evaluateOnNewDocument(()=>{window.__driveDebug=[];Object.defineProperty(window,'VFShipSystems',{configurable:true,set(api){const create=api.create;api.create=(...args)=>{const system=create(...args),solve=system.solveDrive;system.solveDrive=(s,d,x,y,torque)=>{const r=solve(s,d,x,y,torque);if(s.type==='fighter'&&window.__driveDebug.length<12)window.__driveDebug.push({heading:s.angle,request:{x,y,torque},force:{...r},normal:d.torqueScale,axes:d.axes.map(a=>({part:a.part,x:a.x,y:a.y,t:a.torque,c:a.c})),throttles:[...d.throttles]});return r;};return system;};Object.defineProperty(window,'VFShipSystems',{configurable:true,writable:true,value:api});}});});
 const url=new URL(process.env.VF_APP_PATH||'',resolveBaseUrl());url.searchParams.set('execution','sync');await gotoApp(page,url.href);await waitAppReady(page);
 report.motion=await page.evaluate(async()=>{
  const g=vf(),rules=g.__v3.defaultRules();await g.__v3.start({...g.__v3.configuration(),rules,map:'open-space',defender:'aegis',attacker:'machine',seed:54054,production:false,reinforceDefender:false,reinforceAttacker:false,scene:{version:1,formation:'line',distance:5000,teams:[['battleship','fighter'].map(type=>({blueprint:g.__shipyard.presetForRules('aegis',type,rules),count:1})),[{blueprint:g.__shipyard.presetForRules('machine','battleship',rules),count:1}]]}});g.__studio.pause(true);
  const t=g.__test,st=t.state(),own=st.ships.filter(s=>s.team===0),enemy=st.ships.find(s=>s.team===1);
  for(let i=0;i<own.length;i++){const s=own[i];s.x=s.px=70000;s.y=s.py=40000+i*3000;s.angle=-Math.PI/2;s.vx=s.vy=s.driveOmega=s.impactSpin=0;s.warp=0;s.transit=null;s.homeStart=null;s.target=null;s.order={kind:'move',x:s.x+10000,y:s.y};s.aiVel=null;}
  enemy.x=enemy.px=100000;enemy.y=enemy.py=60000;enemy.warp=0;enemy.target=null;enemy.order={kind:'hold',x:enemy.x,y:enemy.y};t.refreshSpatialIndex();
  const rows=own.map(s=>({type:s.type,acceleration:s.d.a,maxTurn:s.d.turn,startX:s.x,startY:s.y,samples:[],maxAcceleration:0,maxAngularAcceleration:0}));
  for(let tick=1;tick<=1200;tick++){const before=own.map(s=>[s.vx,s.vy,s.driveOmega||0]);t.step(1);own.forEach((s,i)=>{const r=rows[i];r.maxAcceleration=Math.max(r.maxAcceleration,Math.hypot(s.vx-before[i][0],s.vy-before[i][1])*60);r.maxAngularAcceleration=Math.max(r.maxAngularAcceleration,Math.abs((s.driveOmega||0)-before[i][2])*60);if([30,60,120,300,600,1200].includes(tick))r.samples.push({tick,x:s.x,y:s.y,speed:Math.hypot(s.vx,s.vy),angle:s.angle,omega:s.driveOmega,desired:s.aiVel,facing:t.pilotBroadsideAngle(s)});});}
  return {rows,finite:t.invariants().finite,shots:st.ships.reduce((n,s)=>n+(s.componentState?.shots||0),0)};
 });
 fs.writeFileSync(path.join(out,'motion-diagnostic.json'),JSON.stringify(report.motion,null,2)+'\n');
 if(process.env.VF_CINEMATIC_DIAGNOSTIC)fs.writeFileSync(path.join(out,'drive-diagnostic.json'),JSON.stringify(await page.evaluate(()=>window.__driveDebug),null,2));
 assert(report.motion.finite&&report.motion.shots===0);const [capital,fighter]=report.motion.rows;
 assert(capital.maxAcceleration<=capital.acceleration*1.005);assert(capital.maxAngularAcceleration<=.0055*1.005);
 assert(Math.abs(capital.samples[1].omega)<capital.maxTurn*.15);assert(fighter.samples[1].omega>0,JSON.stringify(fighter.samples.slice(0,3)));assert(fighter.samples.at(-1).speed>capital.samples.at(-1).speed*10);
 check('A real capital builds angular momentum over seconds, respects its force limits, and remains much slower than a fighter');
 report.salvos=await page.evaluate(async()=>{
  const g=vf(),rules=g.__v3.defaultRules();await g.__v3.start({...g.__v3.configuration(),rules,map:'open-space',defender:'aegis',attacker:'machine',seed:54054,production:false,reinforceDefender:false,reinforceAttacker:false,scene:{version:1,formation:'line',distance:1200,teams:['aegis','machine'].map(f=>[{blueprint:g.__shipyard.presetForRules(f,'battleship',rules),count:1}])}});g.__studio.pause(true);
  const t=g.__test,st=t.state();let [ship,target]=st.ships;ship.x=ship.px=70000;ship.y=ship.py=42000;target.x=target.px=70800;target.y=target.py=42000;
  for(const s of [ship,target]){s.warp=0;s.transit=null;s.homeStart=null;s.vx=s.vy=s.driveOmega=s.impactSpin=0;s.angle=s.team?Math.PI:0;s.target=s===ship?target:ship;s.order={kind:'hold',x:s.x,y:s.y};s.scan=10000;for(const m of s.componentState.mounts)if(m){m.angle=s.angle;m.cooldown=0;}}
  // The opposing ship is a physical obstruction/target but its weapons hold
  // fire. Nothing replaces the firing ship's real ammunition or energy.
  for(const m of target.componentState.mounts)if(m)m.cooldown=1000;t.refreshSpatialIndex();
  const before={vx:ship.vx,vy:ship.vy,mass:ship.bodyMass,reserve:ship.catastrophe.magazines.reduce((n,m)=>n+m.reserve,0)};
  for(let n=0;n<180&&ship.componentState.shots===0;n++)t.step(1);const launched=t.state().rounds.filter(p=>p.source===ship.id),impulse=launched.reduce((q,p)=>({x:q.x+p.mass*(p.vx-p.launchVx),y:q.y+p.mass*(p.vy-p.launchVy)}),{x:0,y:0});
  const recoil={rounds:launched.length,calibers:launched.map(p=>({kind:p.kind,mass:p.mass,damage:p.damage})),mass:before.mass,deltaVx:ship.vx-before.vx,deltaVy:ship.vy-before.vy,impulse};
  const pendingMount=ship.componentState.mounts.find(m=>m?.cycle?.next>0),pending=pendingMount?{paid:pendingMount.cycle.paid,next:pendingMount.cycle.next,count:pendingMount.cycle.count}:null,checkpoint=await g.__v3.capture();
  t.step(120);const expected=await g.__v3.capture();await g.__v3.load(checkpoint);t.step(120);const actual=await g.__v3.capture(),canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v,continuation=JSON.stringify(canonical(expected))===JSON.stringify(canonical(actual));
  if(!continuation){window.__pendingCycleDifference={expected,actual};}await g.__v3.load(checkpoint);ship=t.state().ships.find(s=>s.id===ship.id);
  const primary=ship.model.blueprint.parts.flatMap((p,i)=>{const k=VFComponents.weapons[p.kind];return k&&!k.pd&&!/^(pd|screen|flak)$/.test(k.kind)?[i]:[]}),last=primary.map(i=>ship.componentState.mounts[i].lastShot),events=[{time:t.state().sim,mounts:primary.filter(i=>ship.componentState.mounts[i].lastShot===t.state().sim)}];let shots=ship.componentState.shots;
  for(let n=0;n<1800;n++){t.step(1);const mounts=[];primary.forEach((i,k)=>{const now=ship.componentState.mounts[i].lastShot;if(now!==last[k]){mounts.push(i);last[k]=now;}});if(mounts.length)events.push({time:t.state().sim,mounts});shots=ship.componentState.shots;}
  let longestGap=0;for(let i=1;i<events.length;i++)longestGap=Math.max(longestGap,events[i].time-events[i-1].time);
  return{recoil,pending,continuation,events,longestGap,diagnostic:{output:ship.componentState.output,guns:ship.model.blueprint.parts.flatMap((p,i)=>VFComponents.weapons[p.kind]?[{kind:p.kind,kit:VFComponents.weapons[p.kind],mount:ship.componentState.mounts[i],health:ship.componentState.health[i]}]:[])},alive:ship.alive,finite:t.invariants().finite,spent:before.reserve-ship.catastrophe.magazines.reduce((n,m)=>n+m.reserve,0),shots};
 });
 fs.writeFileSync(path.join(out,'cinematics.json'),JSON.stringify(report,null,2)+'\n');
 const kick=report.salvos.recoil;assert(kick.rounds>0);assert(Math.hypot(kick.deltaVx,kick.deltaVy)<.03);
 assert(Math.abs(kick.deltaVx*kick.mass+kick.impulse.x)<.0001);assert(Math.abs(kick.deltaVy*kick.mass+kick.impulse.y)<.0001);
 check('A paid capital volley conserves projectile momentum with negligible hull kickback');
 assert(kick.calibers.some(p=>p.kind==='flak'&&p.damage>0&&p.damage<15));check('Capital point defense keeps its own caliber output instead of the main-battery class boost');
 assert(report.salvos.finite&&report.salvos.alive&&report.salvos.spent>0&&report.salvos.events.length>=3&&report.salvos.longestGap>=5);
 check('Installed capital batteries fire real paid salvos with a visible reload interval');
 assert(report.salvos.pending?.next>0&&report.salvos.continuation);check('A partially paid capital burst restores its rated energy, solver and complete future exactly');
 assert.deepEqual(errors,[]);check('No browser errors');fs.writeFileSync(path.join(out,'cinematics.json'),JSON.stringify(report,null,2)+'\n');
}finally{await browser.close();}
