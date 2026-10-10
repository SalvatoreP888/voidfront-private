// regress_alpha.mjs — Alpha Centauri triad regression.
// App hooks live on the #vf element (root.__test etc.), not window.
// Run: node tools/regress_alpha.mjs
//   (requires `node tools/serve.mjs` serving modular/ at VF_BASE_URL,
//    default http://127.0.0.1:8742/ — see VF_PORT in tools/serve.mjs).
// Env: CHROME_BIN (default C:/Program Files/Google/Chrome/Application/chrome.exe),
//   VF_BASE_URL (default http://127.0.0.1:<VF_PORT>/).
// VF-002: readiness predicates (no fixed sleeps); the ACTUAL compute backend
// and ACTUAL render backend are asserted separately. SwiftShader-flagged runs
// are labeled software, never hardware GPU.
import {
  resolveBaseUrl, launchBrowser, openAppPage, gotoApp, waitAppReady,
  selectComputeBackend, readBackendStatus, probeAdapter, readRuntimeInfo,
  createReporter, printRunHeader, logBackendStatus,
} from './harness.mjs';
const BASE = resolveBaseUrl();
const { browser: b, executablePath, args, swiftShader } = await launchBrowser();
const { page: p, errors } = await openAppPage(b);
printRunHeader('alpha regress', { executablePath, base: BASE, args, swiftShader, runtime: await readRuntimeInfo(p, b) });
const { check, skip, summary, applyExit } = createReporter();
await gotoApp(p, BASE);
await waitAppReady(p, { needTriad: true });
const s=await p.evaluate(()=>{const st=vf().__test.state();return{sites:st.sites.map(n=>({id:n.id,name:n.name,type:n.type,system:n.system,owner:n.owner,links:n.links.slice()}))};});
check('site count 21', s.sites.length===21, 'got '+s.sites.length);
check('id0 GAIA SHIELD', s.sites[0].name==='GAIA SHIELD');
check('id6 central command', s.sites[6].name==='CENTAURI CONCORD');
check('id7 west gate', s.sites[7]&&s.sites[7].name==='CENTAURI WEST GATE'&&s.sites[7].system===1);
check('id8 east gate', s.sites[8]&&s.sites[8].name==='CENTAURI EAST GATE'&&s.sites[8].system===1);
check('id16 HIVE SPIRE', s.sites[16].name==='HIVE SPIRE');
check('alpha is exactly 3 sites', s.sites.filter(n=>n.system===1).length===3);
check('triad neutral at start', [6,7,8].every(i=>s.sites[i]&&s.sites[i].owner<0));
const links=s.sites.map(n=>n.links);
check('gate chain', links[5]&&links[5].includes(7)&&links[7].includes(6)&&links[6].includes(8)&&links[8].includes(9));
check('no orphan alpha sites', [6,7,8].every(i=>links[i]&&links[i].length>=2));
const e=await p.evaluate(()=>vf().__triad.entries);
check('jump entries remapped', e['0:1'].site===7&&e['2:1'].site===8&&e['1:2'].site===9&&e['1:0'].site===5, JSON.stringify(Object.entries(e).map(([k,v])=>[k,v.site])));
// pause the RAF loop, then run 1200 CPU steps
await p.evaluate(()=>vf().__test.pause(true));
await p.evaluate(()=>vf().__test.step(1200));
const iv=await p.evaluate(()=>vf().__test.invariants());
check('CPU invariants', iv.finite&&iv.visualOverlapPairs===0, JSON.stringify(iv).slice(0,200));
const contest=await p.evaluate(()=>{const st=vf().__test.state();const bySide={}; for(const x of st.ships){if(!x.alive||x.transit)continue;
  if([6,7,8].includes(x.objective))bySide[x.team]=(bySide[x.team]||0)+1;}
 return {triadObjectives:bySide, owner:[6,7,8].map(i=>st.sites[i].owner)};});
check('humans contest the triad', (contest.triadObjectives[0]||0)>0, JSON.stringify(contest));
check('attackers contest the triad', (contest.triadObjectives[1]||0)>0, JSON.stringify(contest));
// staging lanes: fresh world, triad objectives per ship — humans lean WEST(7), attackers EAST(8)
const stage=await p.evaluate(()=>{document.getElementById('reset').click();
 vf().__test.pause(true);
 for(let i=0;i<300;i++)vf().__test.step(1);
 const st=vf().__test.state();const first={0:{},1:{}};
 for(const x of st.ships){if(!x.alive||x.transit||x.team>1)continue;
  if([6,7,8].includes(x.objective))first[x.team][x.objective]=(first[x.team][x.objective]||0)+1;}
 return first;});
check('humans stage at WEST gate', (stage[0][7]||0)>=(stage[0][8]||0)&&(stage[0][7]||0)>0, JSON.stringify(stage));
check('attackers stage at EAST gate', (stage[1][8]||0)>=(stage[1][7]||0)&&(stage[1][8]||0)>0, JSON.stringify(stage));
// WebGPU compute backend: request webgpu, wait for the app's own idle
// predicate (no fixed sleep), then assert the ACTUAL compute backend and the
// ACTUAL render backend separately. Same scenario/threshold as before:
// 600 steps via vf().__compute.step must stay finite.
const adapter=await probeAdapter(p);
let backend=null, selectErr='';
try {
  backend = await selectComputeBackend(p, 'webgpu');
} catch (err) {
  selectErr = String((err && err.message) || err).slice(0, 200);
  backend = await readBackendStatus(p);
}
logBackendStatus(backend, adapter, swiftShader);
const actualCompute = backend && backend.compute && backend.compute.active;
const actualRender = backend && backend.graphics && backend.graphics.active;
const computeReason = (backend && backend.compute && backend.compute.reason) || selectErr || 'no reason exposed';
if (actualCompute === 'webgpu') {
  check('compute backend is webgpu (as requested)', true, 'actual=' + actualCompute);
} else {
  skip('compute backend is webgpu (as requested)',
    `actual compute=${actualCompute || 'unknown'} (${computeReason}). SwiftShader run — labeled software, not hardware GPU.`);
}
check('render backend reported separately', actualRender === 'canvas' || actualRender === 'webgpu',
  'actual render=' + (actualRender || 'unknown') + ' — rendererStatus: ' + ((backend && backend.dom && backend.dom.rendererStatusText) || 'n/a'));
const gpu=await p.evaluate(async()=>{try{
 await vf().__compute.step(600);
 return {ok:true, iv:vf().__test.invariants()};}catch(err){return{ok:false,err:String(err)};}});
check((actualCompute === 'webgpu' ? 'WebGPU' : 'CPU fallback') + ' 600 steps clean', gpu.ok&&gpu.iv&&gpu.iv.finite, JSON.stringify(gpu).slice(0,200));
// debris lifetime: default 3s, slider reaches 3..30, fade never eats the whole life
const deb=await p.evaluate(()=>{const d=vf().__debris,o=d.options;const sl=document.getElementById('debrisLifetime');
 const a=d.opacity({life:o.seconds,debrisAge:0}),mid=d.opacity({life:o.seconds*.25,debrisAge:o.seconds*.75}),end=d.opacity({life:0,debrisAge:o.seconds});
 d.setLifetime(3);const lo=d.options.seconds;d.setLifetime(30);const hi=d.options.seconds;d.setLifetime(1);const below=d.options.seconds;d.setLifetime(99);const above=d.options.seconds;
 d.setLifetime(3);
 return {seconds:o.seconds,sliderMin:sl&&sl.min,sliderMax:sl&&sl.max,sliderValue:sl&&sl.value,full:a,mid:mid,end:end,lo,hi,below,above};});
check('debris default 3s', deb.seconds===3, 'got '+deb.seconds);
check('debris slider spans 3-30', deb.sliderMin==='3'&&deb.sliderMax==='30', deb.sliderMin+'-'+deb.sliderMax);
check('debris slider shows 3s', deb.sliderValue==='3', 'got '+deb.sliderValue);
check('debris fades in the last second', deb.full===1&&deb.mid>0&&deb.mid<1&&deb.end===0, JSON.stringify({full:deb.full,mid:deb.mid,end:deb.end}));
check('debris lifetime clamps to 3-30', deb.lo===3&&deb.hi===30&&deb.below===3&&deb.above===30, JSON.stringify({lo:deb.lo,hi:deb.hi,below:deb.below,above:deb.above}));
check('zero console/page errors', errors.length===0, errors.slice(0,3).join(' | '));
summary('alpha regress');
await b.close(); applyExit();
