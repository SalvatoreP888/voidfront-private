// regress.mjs — Alpha Centauri triad regression (18 checks)
// App hooks live on the #vf element (root.__test etc.), not window.
import puppeteer from 'puppeteer-core';
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const b=await puppeteer.launch({executablePath:CHROME,headless:'new',
  args:['--no-sandbox','--disable-gpu-sandbox','--enable-unsafe-swiftshader']});
const p=await b.newPage();
await p.evaluateOnNewDocument(()=>{globalThis.vf=()=>document.getElementById('vf');});
const errors=[]; p.on('pageerror',e=>errors.push(String(e)));
p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
let fails=0; const check=(n,c,d='')=>{console.log((c?'PASS':'FAIL')+' '+n+(d?' — '+d:'')); if(!c)fails++;};
await p.goto('http://127.0.0.1:8742/',{waitUntil:'load',timeout:90000});
await p.waitForFunction("vf()&&vf().__test&&vf().__triad",{timeout:90000});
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
// WebGPU compute backend
const gpu=await p.evaluate(async()=>{try{const sel=document.getElementById('simulationSelect');
 sel.value='webgpu'; sel.dispatchEvent(new Event('change'));
 await new Promise(r=>setTimeout(r,4000));
 await vf().__compute.step(600);
 return {ok:true, iv:vf().__test.invariants()};}catch(err){return{ok:false,err:String(err)};}});
check('WebGPU 600 steps clean', gpu.ok&&gpu.iv&&gpu.iv.finite, JSON.stringify(gpu).slice(0,200));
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
await b.close(); process.exitCode=fails?1:0;
