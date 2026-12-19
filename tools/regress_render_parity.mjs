// VF-061: full Canvas images and complete player saves must match the same
// mechanics with the asserted performance substitutions reversed in memory.
// No image crop, channel tolerance, save-field exclusion or actor cap is used.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {deriveReference} from './performance_reference.mjs';
import {setupSwarmBattle} from './swarm_fixture.mjs';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,
 selectRenderBackend,resolveBaseUrl,readBackendStatus,createReporter} from './harness.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)),modular=path.join(root,'modular'),base=resolveBaseUrl(),app=new URL(process.env.VF_APP_PATH||'',base),standalone=!!process.env.VF_APP_PATH;
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex'),candidate=new Map(),reference=new Map();
const sourceHashes={},changed=[];
for(const dir of ['js','css'])for(const file of fs.readdirSync(path.join(modular,dir)).sort()){
 if(!file.endsWith('.'+dir))continue;const key=dir+'/'+file,bytes=fs.readFileSync(path.join(modular,key)),old=dir==='js'?deriveReference(key,bytes):bytes;
 candidate.set(key,bytes);reference.set(key,old);sourceHashes[key]={candidate:hash(bytes),reference:hash(old)};if(!bytes.equals(old))changed.push(key);
}
if(!changed.length)throw Error('No strict performance reversals were found');
let appKey='';
if(standalone){
 appKey=app.pathname.slice(new URL(base).pathname.length);const file=path.join(root,process.env.VF_APP_PATH),html=fs.readFileSync(file);let old=html.toString('utf8');
 for(const key of changed){const now=candidate.get(key).toString('utf8'),before=reference.get(key).toString('utf8'),at=old.indexOf(now);if(at<0||old.indexOf(now,at+now.length)>=0)throw Error('Standalone must contain exactly one current script body: '+key);old=old.slice(0,at)+before+old.slice(at+now.length);}
 candidate.set(appKey,html);reference.set(appKey,Buffer.from(old));sourceHashes[appKey]={candidate:hash(html),reference:hash(Buffer.from(old))};
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'tools/build_manifest.json'),'utf8'));if(manifest.output.sha256!==hash(html))throw Error('Actual standalone digest does not match its build manifest');
}else{const html=fs.readFileSync(path.join(modular,'index.html'));candidate.set('',html);reference.set('',html);}
const specs={ordinary:{ships:2000,defender:'aegis',attacker:'xenohive'},storm:{ships:200,defender:'stormglass',attacker:'loom'},inertial:{ships:200,defender:'inertial',attacker:'stormglass'},frontier:{ships:200,defender:'frontier',attacker:'aegis'},physical:{ships:0,defender:'aegis',attacker:'aegis'}};
const names=(process.env.VF_VISUAL_CASES||Object.keys(specs).join(',')).split(',');if(names.some(n=>!Object.hasOwn(specs,n)))throw Error('Unknown visual fixture');
const reporter=createReporter(),{browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser);let active=candidate;
await page.setViewport({width:1280,height:800});
await page.evaluateOnNewDocument(()=>{window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};localStorage.clear();});
await page.setRequestInterception(true);page.on('request',request=>{const url=new URL(request.url()),origin=new URL(base),key=url.pathname.startsWith(origin.pathname)?url.pathname.slice(origin.pathname.length):null;if(url.origin===origin.origin&&active.has(key))request.respond({status:200,contentType:key.endsWith('.js')?'text/javascript':key.endsWith('.css')?'text/css':'text/html',body:active.get(key)});else request.continue();});
const directory=process.env.VF_EVIDENCE_DIR||'_scratch/vf061',name=process.env.VF_EVIDENCE_NAME||'render-parity.json';if(!/^[\w-]+\.json$/.test(name))throw Error('Invalid evidence name');fs.mkdirSync(directory,{recursive:true});
const evidence={capturedAt:new Date().toISOString(),label:'Software CPU and Canvas, full image and complete save equality',app:app.href,args,standalone,changedModules:changed,sourceHashes,excluded:[],cropped:false,fixtures:{},errors};
const check=(name,pass,detail)=>reporter.check(name,!!pass,JSON.stringify(detail));let fatal=null;

async function prepare(spec){
 await page.evaluate(async spec=>{if(typeof VFCinematicEngine!=='undefined'&&VFCinematicEngine.configure)VFCinematicEngine.configure({motionFx:false});const g=vf(),v=g.__v3,t=g.__test;await v.start({...v.configuration(),defender:spec.defender,attacker:spec.attacker,seed:79321,production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:{...v.defaultRules(),catastrophe:'catastrophe-v1',exotics:'exotic-v1'}});t.pause(true);Object.assign(t.state().options,{director:false,shakes:false,speed:1});g.__catastrophe.configure({enabled:true,reducedFlash:false,cinematicSlowdown:false});},spec);
 if(spec.ships){const initial=await page.evaluate(setupSwarmBattle,{ships:spec.ships});return page.evaluate(initial=>{const t=vf().__test;t.step(120);const st=t.state(),s=st.ships.find(s=>s.alive&&s.r>=20),ids=new Set(st.ships.map(s=>s.id));if(s)t.select(s.id);return{...initial,live:st.ships.filter(s=>s.alive).length,rounds:st.rounds.length,shipRounds:st.rounds.filter(p=>ids.has(p.source)).length,componentShots:st.ships.reduce((n,s)=>n+(s.componentState?.shots||0),0),timeline:st.ships.reduce((n,s)=>n+vf().__catastrophe.timeline(s).length,0)};},initial);}
 return page.evaluate(async()=>{
  const g=vf(),t=g.__test,C=VFComponents,st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.chips.length=st.pending.length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  const design=(shield,laser=false)=>{const parts=[{kind:'reactor',x:5,y:6,rotation:0},{kind:'reactor',x:5,y:10,rotation:0},{kind:'bridge',x:11,y:6,rotation:0},{kind:'thruster',x:1,y:6,rotation:0},{kind:'battery',x:3,y:3,rotation:0},{kind:'ammo',x:13,y:2,rotation:0},{kind:'ventPanel',x:15,y:2,rotation:3},{kind:'maneuver',x:2,y:2,rotation:0},{kind:'sensor',x:10,y:3,rotation:0}];if(shield)parts.push({kind:'shield',x:10,y:10,rotation:0});if(laser)parts.push({kind:'laser',x:14,y:8,rotation:0});const used=new Set();for(const p of parts){const z=C.size(p);for(let y=p.y;y<p.y+z.h;y++)for(let x=p.x;x<p.x+z.w;x++)used.add(x+':'+y);}for(let y=2;y<14;y++)for(let x=1;x<17;x++)if(!used.has(x+':'+y))parts.push({kind:'frame',x,y,rotation:0});return C.normalize({magic:'VF-SHIP',version:1,faction:'aegis',shipClass:'cruiser',name:'Render oracle shield',width:20,height:16,parts});};
  const deploy=async(x,y,shield=true,team=0,laser=false)=>{const out=await g.__shipyard.deploy(design(shield,laser),team,1),s=t.state().ships.find(s=>s.id===out.ids[0]);s.x=s.px=x;s.y=s.py=y;s.systemId=1;s.angle=s.turret=0;s.vx=s.vy=s.omega=s.impactSpin=0;s.warp=0;s.homeStart=null;s.departAt=0;s.target=null;s.reload=s.scan=s.aiNext=s.launch=9999;s.order={kind:'hold',x,y};g.__catastrophe.setSafety(s,'manual');t.refreshSpatialIndex();return s;};
  const hit=(s,amount)=>{t.damageHull(s,s.x+s.shieldRx,s.y,amount,1,0,'shell',1);t.flushDamage();};
  const charging=await deploy(71900,42000);hit(charging,charging.shieldBanks[0].cap+1);t.step(600);
  const contact=await deploy(72100,42000);hit(contact,contact.shieldBanks[0].cap*.5);const reboot=await deploy(72000,42200);hit(reboot,reboot.shieldBanks[0].cap+1);const powerless=await deploy(72000,41800);g.__catastrophe.scram(powerless);
  const damaged=await deploy(71800,42100,false),bp=damaged.model.blueprint,secondary=bp.parts.findIndex(p=>p.kind==='reactor'&&p.y===10);
  let attempts=0;while(damaged.alive&&damaged.componentState.health[secondary]>.30&&attempts++<700){const p=bp.parts[secondary],z=C.size(p),v=damaged.vox||damaged.model;let best=-1,x=p.x,y=p.y;for(let yy=p.y;yy<p.y+z.h;yy++)for(let xx=p.x;xx<p.x+z.w;xx++)for(let zz=0;zz<v.nz;zz++){const i=xx+yy*v.nx+zz*v.plane;if(v.mat[i]&&v.hp[i]>best){best=v.hp[i];x=xx;y=yy;}}if(best<=0)break;const q=t.hullWorld(damaged,x+.5,y+.5);t.damageHull(damaged,q.x,q.y,Math.max(.001,damaged.d.hp/damaged.model.totalHP)*20,1,0,'internal',1,{bypassShield:true,defer:true});t.flushDamage();t.refreshComponentShip(damaged,true);}
  for(let x=0;x<damaged.model.nx;x++){const q=t.hullWorld(damaged,x+.5,9.5);t.damageHull(damaged,q.x,q.y,damaged.model.cs*.72,1,0,'cut',1,{bypassShield:true,defer:true});}t.flushDamage();t.refreshComponentShip(damaged,true);const beam=await deploy(72000,41600,true,0,true),target=await deploy(72400,41600,true,1);beam.target=target;beam.order={kind:'attack',id:target.id};t.step(1);t.select(contact.id);Object.assign(t.state().camera,{x:72000,tx:72000,y:42000,ty:42000,z:85,tz:85});
  return{ships:7,beams:beam.componentState.mounts.filter(m=>m?.beam&&m.beam.left>0).length,live:t.state().ships.filter(s=>s.alive).length,wrecks:t.state().wrecks.length,hazards:t.state().wrecks.filter(w=>g.__catastrophe.controller().activeHazard(w)).length,shieldPhases:[charging,contact,reboot,powerless].map(s=>VFCatastrophePresentation.shieldStatus(s,t.state().sim).banks[0].phase),timeline:g.__catastrophe.timeline(damaged).map(e=>e.kind)};
 });
}
async function captureFrame({zoom,fraction,xray=false,reduced=false}){
 return page.evaluate(async({zoom,fraction,xray,reduced})=>{
  const g=vf(),t=g.__test;g.__v3.visitCamera({x:72000,y:42000,z:zoom});t.state().options.xray=xray;g.__catastrophe.configure({reducedFlash:reduced});document.getElementById('hold').focus();
  const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
  const digest=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
  const save=async()=>{const text=JSON.stringify(canonical(await g.__v3.capture()));return{hash:await digest(new TextEncoder().encode(text)),bytes:text.length,rng:t.rngState()};};
  const before=await save();t.render(fraction);const cv=document.getElementById('space'),data=cv.getContext('2d').getImageData(0,0,cv.width,cv.height),pixels=await digest(data.data),after=await save();
  const ids=['shipName','shipDetail','shipOrder','aiReason','shipSystems','catastropheInspector','shieldBank0','shieldBank1','shieldBank2','shieldBank3','systemRouteInfo','jumpTotals'];
  const text=Object.fromEntries(ids.map(id=>{const n=document.getElementById(id);return[id,n?{text:n.textContent,hidden:n.hidden}:null];})),aria=[...document.getElementById('vf').querySelectorAll('[aria-pressed],[aria-selected],[aria-expanded],[aria-valuetext]')].map(n=>({id:n.id,role:n.getAttribute('role'),attrs:Object.fromEntries([...n.attributes].filter(a=>a.name.startsWith('aria-')).map(a=>[a.name,a.value]))}));
  return{zoom,fraction,xray,reduced,before,after,pixels,width:cv.width,height:cv.height,pixelBytes:data.data.length,hud:{text,aria,focus:document.activeElement?.id||''},finite:t.invariants().finite,roster:t.rosterAudit().mismatches.length};
 },{zoom,fraction,xray,reduced});
}
try{
 for(const key of names){const fixture={spec:specs[key],reference:[],candidate:[]};evidence.fixtures[key]=fixture;
  for(const variant of ['reference','candidate']){
   active=variant==='candidate'?candidate:reference;await gotoApp(page,app.href);await waitAppReady(page);await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');fixture[variant+'Setup']=await prepare(specs[key]);
   check(key+' '+variant+' preserves the requested actor count and real fixture',fixture[variant+'Setup'].ships===specs[key].ships||key==='physical'&&fixture[variant+'Setup'].ships===7,fixture[variant+'Setup']);
   if(key==='physical')check('Physical fixture exercises a real beam, live fracture hazards and four distinct shield states',fixture[variant+'Setup'].beams>0&&fixture[variant+'Setup'].hazards>0&&['recharging','charging'].includes(fixture[variant+'Setup'].shieldPhases[0])&&fixture[variant+'Setup'].shieldPhases.slice(1).join(',')==='hit-delay,reboot,power-lost',fixture[variant+'Setup']);
   else check(key+' '+variant+' has real fired ship weapons and live ordnance',fixture[variant+'Setup'].shipRounds>0&&fixture[variant+'Setup'].rounds>0,fixture[variant+'Setup']);
   for(const zoom of [6,85,300])for(const fraction of [0,.5,1])fixture[variant].push(await captureFrame({zoom,fraction}));
   fixture[variant].push(await captureFrame({zoom:85,fraction:.5,xray:true,reduced:true}));fixture[variant+'Backend']=await readBackendStatus(page);
  }
  for(let i=0;i<fixture.candidate.length;i++){
   const a=fixture.reference[i],b=fixture.candidate[i],label=key+' zoom '+b.zoom+' fraction '+b.fraction+(b.xray?' xray/reduced':'');
   check(label+' full Canvas pixels match exactly',a.pixels===b.pixels&&a.width===b.width&&a.height===b.height,{reference:a.pixels,candidate:b.pixels,bytes:b.pixelBytes});
   check(label+' complete save and RNG match and rendering is physically read-only',a.before.hash===a.after.hash&&b.before.hash===b.after.hash&&a.before.hash===b.before.hash&&a.before.rng===b.before.rng,{reference:a.before,candidate:b.before,after:b.after});
   check(label+' HUD, ARIA and focused control match',JSON.stringify(a.hud)===JSON.stringify(b.hud)&&b.hud.focus==='hold',{reference:hash(JSON.stringify(a.hud)),candidate:hash(JSON.stringify(b.hud)),focus:b.hud.focus});
   check(label+' physics remain finite with an exact roster',a.finite&&b.finite&&a.roster===0&&b.roster===0,{reference:a.roster,candidate:b.roster});
  }
 }
 check('No browser or console errors',errors.length===0,errors);reporter.summary('VF-061 full render parity');
}catch(error){fatal=String(error);throw error;}finally{evidence.browser=await browser.version();evidence.result={fails:reporter.fails,skips:reporter.skips,fatal};fs.writeFileSync(path.join(directory,name),JSON.stringify(evidence,null,2)+'\n');await browser.close();}
reporter.applyExit();
