// Focused software CPU/Canvas diagnostics for compact fighters and cinematic
// decoration. Scale modes intentionally differ in mechanics. Only the added
// presentation calls are removed for the exact same-checkpoint A/B oracle.
// No runtime files are rewritten, actors capped, steps omitted or speed reduced.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {setupSwarmBattle} from './swarm_fixture.mjs';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,
 selectRenderBackend,readBackendStatus,resolveBaseUrl,createReporter} from './harness.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)),modular=path.join(root,'modular');
const base=resolveBaseUrl(),app=new URL(process.env.VF_APP_PATH||'',base),standalone=!!process.env.VF_APP_PATH;
const referenceUrl=process.env.VF_FIGHTER_REFERENCE_URL?new URL(process.env.VF_FIGHTER_REFERENCE_URL,base):null;
if(referenceUrl&&!['http:','https:'].includes(referenceUrl.protocol))throw Error('VF_FIGHTER_REFERENCE_URL must use HTTP(S)');
const repeats=3,ticks=120,frames=30,liveMs=2000,ships=2000,warpShips=128,detailZoom=1000;
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const candidate=new Map(),withoutDecoration=new Map(),changes=[];

// Identify complete calls, including nested arguments, without touching named
// helper declarations. The expected call counts are strict preflight gates.
function removeCalls(source,name,expected){
 const pattern=new RegExp('\\b'+name+'\\s*\\(','g'),ranges=[];
 for(let match; (match=pattern.exec(source));){
  if(/\bfunction\s*$/.test(source.slice(Math.max(0,match.index-30),match.index)))continue;
  const start=match.index,open=source.indexOf('(',start);let depth=0,quote=null,end=-1;
  for(let i=open;i<source.length;i++){
   const c=source[i];if(quote){if(c==='\\')i++;else if(c===quote)quote=null;continue;}
   if(c==='\"'||c==="'"||c.charCodeAt(0)===96){quote=c;continue;}
   if(c==='(')depth++;else if(c===')'&&--depth===0){end=i+1;break;}
  }
  if(end<0)throw Error('Unterminated presentation call: '+name);
  ranges.push([start,end]);pattern.lastIndex=end;
 }
 if(ranges.length!==expected)throw Error(name+' must have exactly '+expected+' presentation calls; found '+ranges.length);
 const calls=ranges.map(([start,end])=>source.slice(start,end));
 for(const [start,end]of ranges.reverse())source=source.slice(0,start)+'void 0'+source.slice(end);
 return{source,calls};
}
for(const directory of ['js','css'])for(const name of fs.readdirSync(path.join(modular,directory)).sort()){
 if(!name.endsWith(directory==='js'?'.js':'.css'))continue;
 const key=directory+'/'+name,bytes=fs.readFileSync(path.join(modular,key));let old=bytes.toString('utf8');
 if(key==='js/21-combat-presentation.js'){
  const result=removeCalls(old,'fighterExhaust',1);old=result.source;changes.push({module:key,helper:'fighterExhaust',calls:result.calls});
 }
 if(key==='js/03-main.js')for(const helper of ['drawWarpWake','drawWarpWave']){
  const result=removeCalls(old,helper,2);old=result.source;changes.push({module:key,helper,calls:result.calls});
 }
 candidate.set(key,bytes);withoutDecoration.set(key,Buffer.from(old));
}
let appKey='';
if(standalone){
 appKey=app.pathname.slice(new URL(base).pathname.length);const html=fs.readFileSync(path.join(root,process.env.VF_APP_PATH));let old=html.toString('utf8');
 for(const key of ['js/03-main.js','js/21-combat-presentation.js']){
  const now=candidate.get(key).toString('utf8'),before=withoutDecoration.get(key).toString('utf8'),at=old.indexOf(now);
  if(at<0||old.indexOf(now,at+now.length)>=0)throw Error('Standalone must contain exactly one current module: '+key);
  old=old.slice(0,at)+before+old.slice(at+now.length);
 }
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'tools/build_manifest.json'),'utf8'));
 if(manifest.output.sha256!==hash(html))throw Error('Actual standalone must match its build manifest');
 candidate.set(appKey,html);withoutDecoration.set(appKey,Buffer.from(old));
}else{
 const html=fs.readFileSync(path.join(modular,'index.html'));candidate.set('',html);withoutDecoration.set('',html);
}
const directory=process.env.VF_EVIDENCE_DIR||'_scratch/fighter-cinematics';
const filename=process.env.VF_EVIDENCE_NAME||'fighter-cinematics-performance.json';
if(!/^[\w-]+\.json$/.test(filename))throw Error('Invalid evidence filename');
fs.mkdirSync(directory,{recursive:true});
const reporter=createReporter(),{browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser);let active=candidate;
const referencePending=[],referenceHashes=new Map(),referenceSourceMismatches=[],referenceReadErrors=[];
await page.setViewport({width:1280,height:800});
await page.evaluateOnNewDocument(()=>{
 localStorage.clear();
 // Camera shake uses wall time and is deliberately unsaved. Fresh-page setup
 // and the one priming step keep it zero; full FX are enabled before sampling.
 localStorage.setItem('voidfront.prefs.v1',JSON.stringify({version:1,gameVersion:3,options:{shakes:false},graphics:{preference:'canvas'},simulation:{preference:'cpu'}}));
});
await page.setRequestInterception(true);page.on('request',request=>{
 const url=new URL(request.url()),origin=new URL(base),key=url.pathname.startsWith(origin.pathname)?url.pathname.slice(origin.pathname.length):null;
 if(active&&url.origin===origin.origin&&active.has(key))request.respond({status:200,contentType:key.endsWith('.js')?'text/javascript':key.endsWith('.css')?'text/css':'text/html',body:active.get(key)});else request.continue();
});
page.on('response',response=>{
 if(active!==null||!referenceUrl)return;const url=new URL(response.url()),directory=new URL('.',referenceUrl),type=response.request().resourceType();
 if(url.origin!==directory.origin||!url.pathname.startsWith(directory.pathname)||!['document','script','stylesheet'].includes(type))return;
 referencePending.push((async()=>{
  if(!response.ok())throw Error('Reference resource failed: '+response.status()+' '+url.href);
  const bytes=await response.buffer(),sha256=hash(bytes),old=referenceHashes.get(url.href);
  if(old&&old.sha256!==sha256)referenceSourceMismatches.push({url:url.href,before:old.sha256,after:sha256});
  referenceHashes.set(url.href,{sha256,bytes:bytes.length,type,observations:(old?.observations??0)+1});
 })().catch(error=>{referenceReadErrors.push(String(error));}));
});
const evidence={capturedAt:new Date().toISOString(),label:'Software CPU/Canvas; same-checkpoint decoration A/B, intentionally different fighter-scale modes',
 app:app.href,standalone,referenceUrl:referenceUrl?.href??null,args,viewport:{width:1280,height:800,dpr:1},host:{platform:os.platform(),arch:os.arch(),cpu:os.cpus()[0]?.model,logicalCpus:os.cpus().length},
 workload:{ships,warpShips,repeats,ticks,frames,liveMs,detailZoom,legalCameraZoom:[.55,1024],requestedSimulationSpeed:1},changes,excluded:['_staticMark (derived spatial-query stamps only)'],
 reproductionCommand:'CHROME_BIN=/usr/bin/chromium node tools/profile_fighter_cinematics.mjs',
 notes:['Only added fighterExhaust, drawWarpWake and drawWarpWave calls differ between presentation variants.',
  'Compact-off/on changes physical scale and tactics intentionally; their states and pixels are not asserted equal.',
  'Three alternating presentation trials restore the same source-bound checkpoint and compare complete save/RNG futures.',
  'Initial actor counts are checked before warmup; actual warmup and future losses remain in each complete checkpoint.',
  'Unsaved wall-time camera shake is zeroed through fresh-page shakes=false setup/priming; full added FX are enabled before rendering.',
  'Render timings are paused with the existing minimap cadence; they are not presented-frame measurements.',
  'Combat overview stays at zoom12; separately labeled legal zoom1000 detail renders select the strongest actual primary nozzle and report eligible/visible nozzle counts.',
  'The temporary rememberDrive observer runs only during the priming step and is restored before all timed simulation/render work.',
  'Only derived _staticMark query stamps are excluded, matching existing full-save gates; diagnosis found precisely statics.370._staticMark and statics.400._staticMark varying between identical warp replays.',
  'The single bounded live run records RAF intervals and authoritative simulation progress at requested 1x.',
  'Optional VF_FIGHTER_REFERENCE_URL uses the actual unmodified reference URL and its markerless 2,000-ship checkpoint for three alternating complete-state legacy comparisons.',
  'Reference pixels are recorded without equality claims where existing effect routing intentionally changed; observed reference HTML/JS/CSS bytes must stay fixed.',
  'Native GPU and physical-display 60 FPS remain unqualified; the separate VF062 optimization roadmap is unchanged.'],
 sourceHashes:Object.fromEntries([...candidate].map(([key,bytes])=>[key||'index.html',{candidate:hash(bytes),withoutDecoration:hash(withoutDecoration.get(key))}])),fixtures:{},errors};
const check=(name,pass,detail)=>reporter.check(name,!!pass,detail===undefined?'':JSON.stringify(detail));let fatal=null;
async function navigate(variant='candidate'){
 active=variant==='publishedReference'?null:variant==='candidate'?candidate:withoutDecoration;
 if(variant==='publishedReference'&&!referenceUrl)throw Error('Actual reference URL is required');
 await gotoApp(page,variant==='publishedReference'?referenceUrl.href:app.href);await waitAppReady(page,{needTriad:true});
 if(variant==='publishedReference')await Promise.all(referencePending);
 await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));
}
async function start(compact){
 await page.evaluate(async compact=>{
  const g=vf(),v=g.__v3,rules={...v.defaultRules(),catastrophe:'catastrophe-v1',exotics:'exotic-v1'};
  if(compact)rules.compactFighters='compact-fighters-v1';else delete rules.compactFighters;
  await v.start({...v.configuration(),defender:'aegis',attacker:'xenohive',seed:79321,production:false,
   reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules});
  g.__test.pause(true);Object.assign(g.__test.state().options,{director:false,shakes:false,sound:false,speed:1});
  g.__catastrophe.configure({enabled:true,reducedFlash:false,cinematicSlowdown:false});
 },compact);
}
async function fingerprint(){return page.evaluate(async()=>{
 const g=vf(),canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?
  Object.fromEntries(Object.keys(value).filter(key=>key!=='_staticMark').sort().map(key=>[key,canonical(value[key])])):value;
 const text=JSON.stringify(canonical(await g.__v3.capture())),bytes=new TextEncoder().encode(text),digest=await crypto.subtle.digest('SHA-256',bytes);
 return{hash:[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join(''),bytes:bytes.length,rng:g.__test.rngState()};
});}
async function metadata(){return page.evaluate(()=>{
 const g=vf(),t=g.__test,st=t.state(),canvas=document.getElementById('space'),box=canvas.getBoundingClientRect(),p=t.screen(0,0),q=t.screen(1,0),scale=Math.abs(q.x-p.x),visible=(x,y,r=0)=>{const point=t.screen(x,y),pad=r*scale;return point.x+pad>=0&&point.x-pad<=box.width&&point.y+pad>=0&&point.y-pad<=box.height;};
 const live=st.ships.filter(s=>s.alive),phases={charging:0,cruise:0,emerging:0,settling:0},visiblePhases={charging:0,cruise:0,emerging:0,settling:0};
 for(const s of live){const tr=s.transit;if(tr){phases[tr.phase]++;const endpoints=tr.phase==='charging'?[[tr.x0,tr.y0]]:tr.phase==='emerging'?[[tr.x1,tr.y1]]:[[tr.x0,tr.y0],[tr.x1,tr.y1]];if(endpoints.some(([x,y])=>visible(x,y,s.r*12+300/scale)))visiblePhases[tr.phase]++;}
  else if(s.arrivalFx&&st.sim-s.arrivalFx.at<s.arrivalFx.duration){phases.settling++;if(visible(s.arrivalFx.x,s.arrivalFx.y,s.r*12+300/scale))visiblePhases.settling++;}}
 const extras=t.__save.getExtra();return{actors:live.length,fighters:live.filter(s=>s.type==='fighter').length,escorts:live.filter(s=>['cruiser','destroyer','frigate'].includes(s.type)).length,bombers:live.filter(s=>s.type==='bomber').length,
  visibleActors:live.filter(s=>!s.transit&&visible(s.x,s.y,s.r+70)).length,visibleFighters:live.filter(s=>s.type==='fighter'&&!s.transit&&visible(s.x,s.y,s.r+70)).length,
  detailedMovingFighters:live.filter(s=>s.type==='fighter'&&!s.transit&&s.r*scale>=2.5&&Math.hypot(s.vx,s.vy)>6&&visible(s.x,s.y,s.r+70)).length,
  phases,visiblePhases,compactRule:g.__v3.configuration().rules.compactFighters??null,compactMarker:extras.v2?.compactFighters??null,requestedSpeed:st.options.speed,
  sim:st.sim,tick:st.tick,rounds:st.rounds.length,wrecks:st.wrecks.length,scale,camera:{...st.camera}};
});}
async function combatCheckpoint(compact,variant='candidate'){
 await navigate(variant);await start(compact);const setup=await page.evaluate(setupSwarmBattle,{ships,compactOff:!compact});
 const initialMetadata=await metadata();
 await page.evaluate(()=>{const t=vf().__test;Object.assign(t.state().options,{director:false,shakes:false,sound:false,speed:1});t.step(120);vf().__v3.visitCamera({x:72000,y:42000,z:12});t.state().options.shakes=true;t.render();t.render();});
 return{setup,initialMetadata,metadata:await metadata(),save:await page.evaluate(()=>vf().__v3.capture())};
}
async function warpCheckpoint(){
 await navigate();await start(true);
 const setup=await page.evaluate(({warpShips})=>{
  const g=vf(),t=g.__test,st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.chips.length=st.pending.length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
  const early=[],late=[],half=warpShips/2;
  for(let i=0;i<warpShips;i++){
   const second=i>=half,j=i%half,s=t.spawn(0,'cruiser',(second?66000:32500)+(j%8)*420,39200+Math.floor(j/8)*620,false);
   if(!s)throw Error('Legal warp stress could not place actor '+i);s.systemId=second?1:0;s.homeStart=null;s.departAt=0;s.jumpCooldown=0;s.lastDanger=-99;s.target=null;s.scan=s.aiNext=s.launch=s.reload=9999;s.vx=s.vy=s.pvx=s.pvy=0;s.order={kind:'hold',x:s.x,y:s.y};(second?late:early).push(s);
  }
  t.refreshSpatialIndex();let began=0;
  const begin=(fleet,destination)=>{for(const s of fleet){const sys=g.__triad.systems[destination],goal={x:sys.x,y:sys.y};s.order={kind:'move',...goal};s.target=null;s.jumpCooldown=Math.min(s.jumpCooldown,t.state().sim);s.lastDanger=t.state().sim-10;if(!g.__triad.begin(s,goal))throw Error('Real legal jump refused for actor '+s.id);began++;}};
  begin(early,1);let steps=0;
  while(!(early[0].transit?.phase==='cruise'&&early[0].transit.remaining<=1)&&steps<2600){t.step(12);steps+=12;}
  if(steps>=2600)throw Error('Real transfer never reached late cruise');begin(late,2);
  while(early[0].transit?.phase!=='emerging'&&steps<2800){t.step(6);steps+=6;}
  if(early[0].transit?.phase!=='emerging')throw Error('Real transfer never reached emerging');t.step(30);steps+=30;
  g.__v3.visitCamera({x:67200,y:41400,z:12});t.pause(true);Object.assign(t.state().options,{director:false,shakes:true,sound:false,speed:1});t.render();
  return{ships:warpShips,began,actualSimulationSteps:steps,routePairs:[[0,1],[1,2]],syntheticPhaseWrites:false};
 },{warpShips});
 return{setup,metadata:await metadata(),save:await page.evaluate(()=>vf().__v3.capture())};
}
async function sample(checkpoint,variant){
 await navigate(variant);const priming=await primeCheckpoint(checkpoint.save);
 const initial=await fingerprint(),before=await metadata();
 const render=await page.evaluate(({frames})=>{const t=vf().__test,at=performance.now();for(let i=0;i<frames;i++)t.render();return{msPerFrame:(performance.now()-at)/frames};},{frames});
 const afterRender=await fingerprint();
 const pixels=await pixelFingerprint();let detail=null;
 if(checkpoint.setup.fighters){
  const oldCamera=await page.evaluate(({actorId,zoom})=>{const t=vf().__test,st=t.state(),old={...st.camera},s=st.ships.find(s=>s.alive&&s.id===actorId);if(!s)throw Error('Detail view needs its actual primed fighter');vf().__v3.visitCamera({x:s.x,y:s.y,z:zoom});return old;},{actorId:priming.actorId,zoom:detailZoom});
  const initialDetail=await fingerprint(),detailMetadata=await metadata();
  const detailRender=await page.evaluate(({frames})=>{const t=vf().__test,at=performance.now();for(let i=0;i<frames;i++)t.render();return{msPerFrame:(performance.now()-at)/frames};},{frames});
  detail={initial:initialDetail,before:detailMetadata,render:detailRender,afterRender:await fingerprint(),pixels:await pixelFingerprint()};
  await page.evaluate(camera=>{Object.assign(vf().__test.state().camera,camera);vf().__test.render();},oldCamera);
 }
 const afterViews=await fingerprint();
 const simulation=await page.evaluate(({ticks})=>{const t=vf().__test,at=performance.now();t.step(ticks);return{msPerTick:(performance.now()-at)/ticks};},{ticks});
 const future=await fingerprint(),after=await metadata(),invariants=await page.evaluate(()=>vf().__test.invariants()),roster=await page.evaluate(()=>vf().__test.rosterAudit());
 return{priming,initial,before,render,afterRender,pixels,detail,afterViews,simulation,future,after,finite:invariants.finite,rosterMismatches:roster.mismatches.length,backend:await readBackendStatus(page)};
}
async function primeCheckpoint(save){return page.evaluate(async({save,detailZoom})=>{
 const g=vf(),t=g.__test,V=VFCombatPresentation,remember=V.rememberDrive,rows=new Map();
 V.rememberDrive=function(s,drive){
  remember.call(V,s,drive);if(s.type!=='fighter')return;const nozzles=[];
  for(let i=0;i<drive.axes.length;i++){const index=drive.axes[i].part,part=s.model.blueprint.parts[index],throttle=Math.abs(drive.throttles[i]);if(part.kind==='thruster'&&s.componentState.health[index]>=.25&&throttle>=.025)nozzles.push(throttle);}
  rows.set(s.id,{s,nozzles});
 };
 try{await g.__v3.load(save);t.pause(true);t.state().options.shakes=false;t.step(1);t.state().options.shakes=true;}
 finally{V.rememberDrive=remember;}
 const st=t.state(),cv=document.getElementById('space'),box=cv.getBoundingClientRect(),scale=Math.abs(t.screen(1,0).x-t.screen(0,0).x)*detailZoom/st.camera.z;
 const eligible=[...rows.values()].filter(({s,nozzles})=>s.alive&&!s.transit&&nozzles.length&&s.r*scale>=2.5&&s.model.cs*scale>=.22&&s.componentState.output.bridge>0&&s.componentState.output.power>0&&Math.hypot(s.vx,s.vy)>=s.r*.8);
 let best=null,bestStrength=-1;for(const row of eligible){const strength=Math.max(...row.nozzles);if(strength>bestStrength){best=row.s;bestStrength=strength;}}
 best??=st.ships.find(s=>s.alive&&s.type==='fighter'&&!s.transit&&Math.hypot(s.vx,s.vy)>s.r*.8);
 const visible=best?eligible.filter(({s})=>{const x=(s.x-best.x)*scale+box.width/2,y=(s.y-best.y)*scale+box.height/2,pad=(s.r+70)*scale;return x+pad>=0&&x-pad<=box.width&&y+pad>=0&&y-pad<=box.height;}):[];
 t.render();t.render();return{actorId:best?.id??null,maxPrimaryThrottle:bestStrength,detailZoom,eligiblePrimaryNozzles:eligible.reduce((n,row)=>n+row.nozzles.length,0),eligibleVisiblePrimaryNozzles:visible.reduce((n,row)=>n+row.nozzles.length,0),eligibleVisibleFighters:visible.length,observerRestored:V.rememberDrive===remember};
},{save,detailZoom});}
async function pixelFingerprint(){return page.evaluate(async()=>{const cv=document.getElementById('space'),data=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data,digest=await crypto.subtle.digest('SHA-256',data);return{hash:[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join(''),bytes:data.byteLength};});}
const median=values=>values.toSorted((a,b)=>a-b)[Math.floor(values.length/2)];
function summaries(fixture){
 fixture.summary=Object.fromEntries(Object.keys(fixture.samples).map(variant=>[variant,Object.fromEntries([['tickMs',s=>s.simulation.msPerTick],['pausedRenderMs',s=>s.render.msPerFrame],...(fixture.samples[variant][0]?.detail?[['detailPausedRenderMs',s=>s.detail.render.msPerFrame]]:[])].map(([name,value])=>{const data=fixture.samples[variant].map(value);return[name,{median:median(data),min:Math.min(...data),max:Math.max(...data)}];}))]));
}
try{
 for(const [name,compact]of [['combat-original-scale',false],['combat-compact-scale',true],['real-warp-stress',true]]){
  const checkpoint=name==='real-warp-stress'?await warpCheckpoint():await combatCheckpoint(compact),fixture={setup:checkpoint.setup,initialScene:checkpoint.initialMetadata??checkpoint.metadata,checkpoint:checkpoint.metadata,samples:{candidate:[],withoutDecoration:[]}};evidence.fixtures[name]=fixture;
  check(name+' initially places complete requested actor count',fixture.initialScene.actors===(name==='real-warp-stress'?warpShips:ships),fixture.initialScene);
  check(name+' requested rules and saved marker agree',checkpoint.metadata.compactRule===(compact?'compact-fighters-v1':null)&&checkpoint.metadata.compactMarker===checkpoint.metadata.compactRule,{rule:checkpoint.metadata.compactRule,marker:checkpoint.metadata.compactMarker});
  if(name==='real-warp-stress')check('Real simultaneous charging and emerging phases are both visible',checkpoint.setup.began===warpShips&&checkpoint.metadata.phases.charging>0&&checkpoint.metadata.phases.emerging>0&&checkpoint.metadata.visiblePhases.charging>0&&checkpoint.metadata.visiblePhases.emerging>0,checkpoint.metadata);
  else check(name+' initially places full fighter/escort/bomber recipe',fixture.initialScene.fighters===1940&&fixture.initialScene.escorts===36&&fixture.initialScene.bombers===24,fixture.initialScene);
  let expectedInitial=null,expectedFuture=null;
  for(let trial=0;trial<repeats;trial++){
   const pair={};for(const variant of trial%2?['candidate','withoutDecoration']:['withoutDecoration','candidate']){
    const result=await sample(checkpoint,variant);pair[variant]=result;fixture.samples[variant].push(result);expectedInitial??=result.initial;expectedFuture??=result.future;
    check(name+' '+variant+' trial '+(trial+1)+' exact complete checkpoint and future',result.initial.hash===expectedInitial.hash&&result.initial.rng===expectedInitial.rng&&result.future.hash===expectedFuture.hash&&result.future.rng===expectedFuture.rng,{initial:result.initial,future:result.future});
    check(name+' '+variant+' trial '+(trial+1)+' rendering preserves every save field and RNG',result.initial.hash===result.afterRender.hash&&result.initial.rng===result.afterRender.rng&&result.initial.hash===result.afterViews.hash&&result.initial.rng===result.afterViews.rng&&(!result.detail||result.detail.initial.hash===result.detail.afterRender.hash&&result.detail.initial.rng===result.detail.afterRender.rng),{before:result.initial,after:result.afterRender,afterViews:result.afterViews,detail:result.detail&&{before:result.detail.initial,after:result.detail.afterRender}});
    check(name+' '+variant+' trial '+(trial+1)+' keeps normal requested speed and finite roster',result.before.requestedSpeed===1&&result.after.requestedSpeed===1&&result.finite&&result.rosterMismatches===0,{speed:result.after.requestedSpeed,finite:result.finite,roster:result.rosterMismatches});
    check(name+' '+variant+' trial '+(trial+1)+' restores the observer before timing and uses legal detail/nozzle coverage',result.priming.observerRestored&&result.priming.detailZoom>=.55&&result.priming.detailZoom<=1024&&(!result.detail||result.priming.eligibleVisiblePrimaryNozzles>0),result.priming);
   }
   if(name==='combat-original-scale')check('Original-scale trial '+(trial+1)+' unchanged overview and detail pixels without inactive compact decoration',pair.candidate.pixels.hash===pair.withoutDecoration.pixels.hash&&pair.candidate.detail.pixels.hash===pair.withoutDecoration.detail.pixels.hash,{overview:pair.candidate.pixels,detail:pair.candidate.detail.pixels});
   else{const candidatePixels=pair.candidate.detail?.pixels??pair.candidate.pixels,withoutPixels=pair.withoutDecoration.detail?.pixels??pair.withoutDecoration.pixels;check(name+' trial '+(trial+1)+' added visible decoration is actually exercised',candidatePixels.hash!==withoutPixels.hash,{candidate:candidatePixels,withoutDecoration:withoutPixels,detailVisible:pair.candidate.detail?.before});}
  }
  summaries(fixture);
  if(name==='combat-compact-scale'){
   await navigate();await primeCheckpoint(checkpoint.save);
   fixture.live=await page.evaluate(async({liveMs})=>{
    const t=vf().__test;const startTick=t.state().tick,startSim=t.state().sim,start=performance.now(),intervals=[];let previous=null,raf=0,stop=false;
    const frame=now=>{if(stop)return;if(previous!==null)intervals.push(now-previous);previous=now;raf=requestAnimationFrame(frame);};
    t.pause(false);raf=requestAnimationFrame(frame);await new Promise(resolve=>setTimeout(resolve,liveMs));stop=true;cancelAnimationFrame(raf);const end=performance.now(),state=t.state();t.pause(true);
    const sorted=intervals.toSorted((a,b)=>a-b),percentile=q=>sorted.length?sorted[Math.floor((sorted.length-1)*q)]:null;
    return{elapsedMs:end-start,frames:intervals.length,frameHz:intervals.length*1000/(end-start),frameP50Ms:percentile(.5),frameP95Ms:percentile(.95),frameP99Ms:percentile(.99),advancedTicks:state.tick-startTick,advancedSimSeconds:state.sim-startSim,achievedSimulationSpeed:(state.sim-startSim)/((end-start)/1000),requestedSpeed:state.options.speed};
   },{liveMs});
   check('Bounded live diagnostic advances authoritative simulation at requested 1x',fixture.live.requestedSpeed===1&&fixture.live.advancedTicks>0,fixture.live);
  }
 }
 if(referenceUrl){
  const name='actual-vf061-legacy-runtime',checkpoint=await combatCheckpoint(false,'publishedReference'),fixture={setup:checkpoint.setup,initialScene:checkpoint.initialMetadata,checkpoint:checkpoint.metadata,pixelsComparable:false,samples:{candidate:[],publishedReference:[]}};evidence.fixtures[name]=fixture;
  fixture.referenceCapabilities=await page.evaluate(()=>({compactRuleHook:typeof vf().__test.compactFighters==='function'}));
  check('Actual reference predates the compact-fighter runtime hook',fixture.referenceCapabilities.compactRuleHook===false,fixture.referenceCapabilities);
  check('Actual reference initially places the full markerless 2,000-ship recipe',fixture.initialScene.actors===ships&&fixture.initialScene.fighters===1940&&fixture.initialScene.escorts===36&&fixture.initialScene.bombers===24&&fixture.initialScene.compactRule===null&&fixture.initialScene.compactMarker===null,fixture.initialScene);
  let expectedInitial=null,expectedFuture=null;
  for(let trial=0;trial<repeats;trial++)for(const variant of trial%2?['candidate','publishedReference']:['publishedReference','candidate']){
   const result=await sample(checkpoint,variant);fixture.samples[variant].push(result);expectedInitial??=result.initial;expectedFuture??=result.future;
   check(name+' '+variant+' trial '+(trial+1)+' exact complete legacy checkpoint and future',result.initial.hash===expectedInitial.hash&&result.initial.rng===expectedInitial.rng&&result.future.hash===expectedFuture.hash&&result.future.rng===expectedFuture.rng,{initial:result.initial,future:result.future});
   check(name+' '+variant+' trial '+(trial+1)+' renders preserve every legacy save field and RNG',result.initial.hash===result.afterRender.hash&&result.initial.rng===result.afterRender.rng&&result.initial.hash===result.afterViews.hash&&result.initial.rng===result.afterViews.rng&&result.detail.initial.hash===result.detail.afterRender.hash&&result.detail.initial.rng===result.detail.afterRender.rng,{before:result.initial,after:result.afterViews,detail:{before:result.detail.initial,after:result.detail.afterRender}});
   check(name+' '+variant+' trial '+(trial+1)+' stays markerless at normal requested speed with a finite roster',result.before.compactRule===null&&result.before.compactMarker===null&&result.after.compactRule===null&&result.after.compactMarker===null&&result.before.requestedSpeed===1&&result.after.requestedSpeed===1&&result.finite&&result.rosterMismatches===0,{before:result.before,after:result.after,finite:result.finite,roster:result.rosterMismatches});
   check(name+' '+variant+' trial '+(trial+1)+' restores the nozzle observer before timing at legal detail zoom',result.priming.observerRestored&&result.priming.detailZoom>=.55&&result.priming.detailZoom<=1024&&result.priming.eligibleVisiblePrimaryNozzles>0,result.priming);
  }
  summaries(fixture);await Promise.all(referencePending);
  check('Actual reference HTML/JS/CSS response bytes stay fixed across every reload',referenceHashes.has(referenceUrl.href)&&referenceSourceMismatches.length===0&&referenceReadErrors.length===0,{resources:referenceHashes.size,mismatches:referenceSourceMismatches,readErrors:referenceReadErrors});
 }
 check('No browser or console errors',errors.length===0,errors);
 check('All snapshotted module sources remain unchanged',Object.entries(evidence.sourceHashes).every(([key,row])=>{
  if(key===appKey&&standalone)return hash(fs.readFileSync(path.join(root,process.env.VF_APP_PATH)))===row.candidate;
  const sourcePath=key==='index.html'?path.join(modular,'index.html'):path.join(modular,key);return hash(fs.readFileSync(sourcePath))===row.candidate;
 }));
 reporter.summary('Focused fighter/cinematic diagnostics');
}catch(error){fatal=String(error);throw error;}finally{
 await Promise.allSettled(referencePending);evidence.referenceSources=Object.fromEntries(referenceHashes);evidence.referenceSourceMismatches=referenceSourceMismatches;evidence.referenceReadErrors=referenceReadErrors;
 evidence.browser=await browser.version();evidence.result={fails:reporter.fails,skips:reporter.skips,fatal};fs.writeFileSync(path.join(directory,filename),JSON.stringify(evidence,null,2)+'\n');await browser.close();
}
reporter.applyExit();
