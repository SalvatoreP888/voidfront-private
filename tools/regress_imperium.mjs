// regress_imperium.mjs — Gilded Covenant (imperium) red regression suite.
// App hooks live on the #vf element (root.__test etc.), not window.
// Modelled on tools/regress_alpha.mjs. Run: node tools/regress_imperium.mjs
// (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL,
//  default http://127.0.0.1:8742/ — see VF_PORT in tools/serve.mjs).
// Env: CHROME_BIN (default C:/Program Files/Google/Chrome/Application/chrome.exe),
//   VF_BASE_URL (default http://127.0.0.1:<VF_PORT>/).
// VF-002: portable harness (tools/harness.mjs), readiness predicates, and
// separate ACTUAL compute / ACTUAL render backend reporting. SwiftShader runs
// are labeled software, never hardware GPU.
//
// RED suite: per-class imperium armament (fighter bolt cannon, battleship
// nova), multi-gun escalation (destroyer melta, battleship nova, flagship
// nova+lance) and flak/adeptas HUD naming are NOT implemented in 03-main.js
// yet — those checks FAIL until the feature lands. Do NOT edit 03-main.js.
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  readBackendStatus, probeAdapter, readRuntimeInfo,
  createReporter, printRunHeader, logBackendStatus,
} from './harness.mjs';
const BASE = resolveBaseUrl();
const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('imperium regress', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();
await gotoApp(p, BASE);
await waitAppReady(p);
// Report the ACTUAL compute backend and ACTUAL render backend separately
// (informational; skips — never fails — when the app exposes no status).
const adapter0=await probeAdapter(p);
const backend0=await readBackendStatus(p);
logBackendStatus(backend0, adapter0, swiftShader);
if (backend0 && backend0.compute && backend0.compute.active)
  check('compute backend reported', true, 'actual=' + backend0.compute.active);
else skip('compute backend reported', 'no __compute status exposed');
if (backend0 && backend0.graphics && backend0.graphics.active)
  check('render backend reported separately', true, 'actual=' + backend0.graphics.active);
else skip('render backend reported separately', 'no __graphics status exposed');
// humanFaction -> imperium via change event (hard reset rebuilds the world)
const fac=await p.evaluate(()=>{const sel=document.getElementById('humanFaction');
  if(!sel)return{ok:false,reason:'no #humanFaction select'};
  if(![...sel.options].some(o=>o.value==='imperium'))return{ok:false,reason:'no imperium option'};
  sel.value='imperium'; sel.dispatchEvent(new Event('change'));
  return{ok:true};});
check('humanFaction select drives imperium reset', fac.ok, fac.reason||'change event dispatched');
await p.waitForFunction("vf().__test.state().factionChoice[0]==='imperium'",{timeout:30000});
const fc=await p.evaluate(()=>vf().__test.state().factionChoice[0]);
check('factionChoice is imperium', fc==='imperium', String(fc));
// pause the RAF loop for deterministic CPU stepping
await p.evaluate(()=>vf().__test.pause(true));
check('paused', await p.evaluate(()=>vf().__test.state().paused)===true);
// armamentFor: labels unique per class (fighter bolt cannon, battleship nova)
const arm=await p.evaluate(()=>{const t=vf().__test;
  const f=t.armamentFor({factionKey:'imperium',team:0,type:'fighter'});
  const bb=t.armamentFor({factionKey:'imperium',team:0,type:'battleship'});
  return{fighter:f&&f.label,battleship:bb&&bb.label};});
check('imperium fighter armament is bolt cannon', /bolt/i.test(arm.fighter||''), String(arm.fighter));
check('imperium battleship armament is nova', /nova/i.test(arm.battleship||''), String(arm.battleship));
check('armament labels unique per class', !!arm.fighter&&!!arm.battleship&&arm.fighter!==arm.battleship,
  [arm.fighter,arm.battleship].join(' / '));
// escalationLayout: multi-gun (destroyer melta, battleship nova, flagship nova+lance)
const esc=await p.evaluate(()=>{const t=vf().__test,guns=t.ESC_GUNS||{};
  const lay=cls=>{try{return t.escalationLayout({factionKey:'imperium',team:0,type:cls});}catch(e){return null;}};
  return{des:lay('destroyer'),bat:lay('battleship'),flag:lay('flagship'),
    hasMelta:!!guns.melta,hasNova:!!guns.nova,lanceLabel:(guns.adeptas&&guns.adeptas.label)||''};});
const has=(lay,w)=>Array.isArray(lay)&&lay.some(([k,n])=>k===w&&n>0);
check('destroyer escalation mounts melta', has(esc.des,'melta'), JSON.stringify(esc.des));
check('battleship escalation mounts nova', has(esc.bat,'nova'), JSON.stringify(esc.bat));
check('flagship escalation is nova+lance multi-gun',
  Array.isArray(esc.flag)&&esc.flag.length>=2&&has(esc.flag,'nova')&&has(esc.flag,'adeptas'), JSON.stringify(esc.flag));
check('ESC_GUNS melta/nova defs exist', esc.hasMelta&&esc.hasNova,
  'melta:'+esc.hasMelta+' nova:'+esc.hasNova+' lance:'+esc.lanceLabel);
// weaponInfo HUD after selecting an imperium battleship: flak/adeptas, not Solace
const hud=await p.evaluate(()=>{const st=vf().__test.state();
  let s=st.ships.find(s=>s.alive&&!s.transit&&s.team===0&&s.type==='battleship'&&s.factionKey==='imperium')
    ||st.ships.find(s=>s.alive&&!s.transit&&s.team===0&&s.type==='battleship');
  if(!s){const c=st.camera;try{s=vf().__test.spawn(0,'battleship',c.x+400,c.y,false)||null;}catch(e){s=null;}}
  if(!s)return{ok:false,reason:'no imperium battleship to select'};
  vf().__test.select(s.id);
  const el=document.getElementById('weaponInfo');
  return{ok:true,text:el?el.textContent:''};});
check('weaponInfo HUD names flak/adeptas, not Solace',
  hud.ok&&/flak/i.test(hud.text||'')&&/adepta/i.test(hud.text||'')&&!/solace/i.test(hud.text||''),
  (hud.ok?hud.text:hud.reason||'').slice(0,180));
// templateStats cruiser imperium vs aegis — SKIP when the hook is absent (never fail)
const tpl=await p.evaluate(()=>{const t=vf().__test;
  if(typeof t.templateStats!=='function')return{skipped:true};
  try{const a=t.templateStats('cruiser','imperium'),g=t.templateStats('cruiser','aegis');
    return{skipped:false,imp:JSON.stringify(a).slice(0,140),aeg:JSON.stringify(g).slice(0,140),
      same:JSON.stringify(a)===JSON.stringify(g)};}
  catch(e){return{skipped:false,error:String(e).slice(0,160)};}});
if(tpl.skipped)skip('templateStats cruiser imperium vs aegis','no templateStats hook');
else if(tpl.error)check('templateStats cruiser imperium vs aegis',false,tpl.error);
else check('templateStats cruiser imperium differs from aegis', tpl.same===false,
  'imperium:'+tpl.imp+' aegis:'+tpl.aeg);
// 1200 CPU steps, invariants finite + 0 overlaps
await p.evaluate(()=>vf().__test.step(1200));
let iv=await p.evaluate(()=>vf().__test.invariants());
check('1200 CPU steps invariants finite + 0 overlaps', iv.finite&&iv.visualOverlapPairs===0,
  JSON.stringify(iv).slice(0,200));
// imperium escalation fired: deterministic close-range probe (spawned duel),
// bounded stepping so the check validates the feature path, not fleet transit
const esf=await p.evaluate(()=>{const t=vf().__test,c=t.state().camera;
  const foe=t.spawn(1,'cruiser',c.x,c.y,false);
  const imp=t.spawn(0,'battleship',c.x+800,c.y,false);
  const impFired=()=>{const es=t.state().escalationStats||{},byF=es.byFaction||{},byW=es.byWeapon||{};
    return(byF.imperium||0)+['macro','nova','melta'].reduce((a,k)=>a+(byW[k]||0),0);};
  let steps=0; while(impFired()<=0&&steps<3600){t.step(200);steps+=200;}
  const es=t.state().escalationStats||{};
  // brawl probe: isolated duel corner so the spawned imp must be the one closing
  const foe2=t.spawn(1,'cruiser',4000,4000,false);
  const imp2=t.spawn(0,'battleship',4800,4000,false);
  let seen=false,has=false;
  if(imp2&&foe2){for(let n=0;n<600;n+=50){t.step(50);
    if(imp2.target&&imp2.target.alive){has=true;
      if(String(imp2.aiMode||'').startsWith('BRAWL')){seen=true;break;}}}}
  return{steps,fired:impFired(),shots:es.shots,byFaction:es.byFaction,
    impArmed:!!(imp&&imp.extraArsenal&&imp.extraArsenal.mounts.length),
    impMode:seen?'BRAWL (sampled)':(imp2?imp2.aiMode:''),impTgt:has};});
check('imperium escalation fired', (esf.fired||0)>0&&esf.impArmed,
  'probeSteps:'+esf.steps+' imperium-attributed:'+esf.fired+' armed:'+esf.impArmed
  +' byFaction:'+JSON.stringify(esf.byFaction||{}).slice(0,160));
if(!esf.impTgt)skip('imperium capitals brawl forward', 'duel battleship acquired no target');
else check('imperium capitals brawl forward', String(esf.impMode||'').startsWith('BRAWL'),
  'mode:'+esf.impMode);
check('zero console/page errors', errors.length===0, errors.slice(0,3).join(' | '));
summary('imperium regress');
await b.close(); applyExit();
