// VF-039: stable hull-aware fan-out, manual priority and saved pilot memory.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {evidencePath,launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,
  selectRenderBackend,resolveBaseUrl,createReporter} from './harness.mjs';

const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser);
const reporter=createReporter(),{check,summary,applyExit}=reporter;
const evidenceName=process.env.VF_EVIDENCE_NAME||'vf039-formations.json';
if(!/^[a-zA-Z0-9_-]+\.json$/.test(evidenceName))throw new Error('Invalid evidence name');
try{
  await gotoApp(page,resolveBaseUrl());await waitAppReady(page);
  await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
  await page.evaluate(fs.readFileSync(new URL('../modular/js/05-save-codec.js',import.meta.url),'utf8'));
  const report=await page.evaluate(()=>{
    const t=vf().__test;t.pause(true);t.fractureLab();t.pause(true);t.setPilotMode('tactical');t.setTeamworkCommitment?.(false);t.setFrontlineCommitment(false);
    let st=t.state();for(const s of st.ships)s.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
    const site=st.sites.find(n=>n.system===1),fleet=[];
    // The actual objective drives goals; physical ships start in clear lab space.
    const make=(type,i)=>{
      const s=t.spawn(0,type,66000+(i%12)*600,37000+Math.floor(i/12)*600,false);
      if(!s)throw new Error('Fixture could not spawn '+type+' '+i);
      s.objective=site.id;s.systemId=1;s.homeStart=null;s.departAt=0;s.target=null;s.escortId=null;s.order=null;s.aiNext=9999;
      return s;
    };
    for(let i=0;i<256;i++)fleet.push(make(i%7===0?'bomber':'fighter',i));
    for(let i=0;i<24;i++)fleet.push(make(['frigate','destroyer','cruiser','battleship','carrier','flagship','bastion','spear'][i%8],256+i));
    t.__save.setScalars({...t.state(),id:Math.max(...t.state().ships.map(s=>s.id))+1,seed:t.rngState(),labMode:false});
    const goal=s=>t.pilotTransitGoal(s,{x:site.x,y:site.y,stop:true});
    const goals=fleet.map(s=>({id:s.id,r:s.r,...goal(s)}));
    const clearance=points=>{
      let min=Infinity,overlaps=0;
      for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
        const gap=Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y)-points[i].r-points[j].r;
        min=Math.min(min,gap);if(gap<22)overlaps++;
      }
      return{min,overlaps,unique:new Set(points.map(p=>p.x+','+p.y)).size};
    };
    const guard=clearance(goals),guardCrowded=fleet.filter(s=>s.pilot.formationCrowded).length,initial=JSON.stringify(goals);
    const repeated=initial===JSON.stringify(fleet.map(s=>({id:s.id,r:s.r,...goal(s)})));
    fleet[7].order={kind:'move',x:site.x+400,y:site.y};fleet[13].alive=false;
    const newcomer=make('fighter',280);goal(newcomer);
    const stable=fleet.every((s,i)=>i===7||i===13||JSON.stringify(goal(s))===JSON.stringify({x:goals[i].x,y:goals[i].y,stop:goals[i].stop}));
    fleet[7].order=null;newcomer.alive=false;fleet[13].alive=true;t.__save.syncShips(t.state().ships);
    const manual=fleet.every(s=>['hold','move','attack'].every(kind=>{
      s.order={kind,x:s.x+20,y:s.y+30,id:0};const g={x:s.order.x,y:s.order.y,stop:true};
      const held=t.pilotTransitGoal(s,g)===g;s.order=null;return held;
    }));
    const retreat=fleet.every(s=>{s.retreating=true;const g={x:s.x-400,y:s.y,stop:true};const same=t.pilotTransitGoal(s,g)===g;s.retreating=false;return same;});
    const crossSystem=fleet.every(s=>{const g={x:s.x,y:s.y,stop:true,warpDestination:{x:120000,y:42000}};return t.pilotTransitGoal(s,g)===g;});
    const otherSite=t.state().sites.find(n=>n.system===1&&n.id!==site.id),reassigned=fleet[0];
    reassigned.objective=otherSite.id;reassigned.order={kind:'move',x:otherSite.x,y:otherSite.y};
    t.pilotTransitGoal(reassigned,{x:otherSite.x,y:otherSite.y,stop:true});
    const replacement=make('fighter',281);goal(replacement);
    reassigned.objective=site.id;reassigned.order=null;
    const rejoin=clearance([...fleet,replacement].map(s=>({id:s.id,r:s.r,...goal(s)})));
    const host=fleet.find(s=>s.type==='carrier');
    for(const s of fleet.slice(0,80))s.escortId=host.id;
    const escorts=fleet.slice(0,80).map(s=>({id:s.id,r:s.r,...goal(s)}));
    const escort=clearance(escorts),escortCrowded=fleet.slice(0,80).filter(s=>s.pilot.formationCrowded).length,before=escorts.map(p=>({x:p.x,y:p.y}));
    host.x+=37;host.y-=21;
    const movingHost=fleet.slice(0,80).every((s,i)=>{const g=goal(s);return Math.abs(g.x-before[i].x-37)<1e-8&&Math.abs(g.y-before[i].y+21)<1e-8;});
    const outsideHost=escorts.every(p=>Math.hypot(p.x-(host.x-37),p.y-(host.y+21))>host.r+p.r+22);
    const points=[...goals,...escorts];
    const finite=points.every(g=>Number.isFinite(g.x)&&Number.isFinite(g.y)&&g.stop);
    const extras=t.__save.getExtra(),doc=VFSaveCodec.capture(t.state(),{rng:t.rngState(),extras,wing:vf().__wingSupport.stats});
    const bytes=VFSaveCodec.encode(doc),expected=fleet.filter(s=>s.alive).map(s=>({id:s.id,pilot:JSON.stringify(s.pilot),goal:goal(s)}));
    t.setPilotMode('classic');
    const loaded=VFSaveCodec.apply(VFSaveCodec.decode(bytes),t.state(),{def:(team,type)=>vf().__triad.definition(team,type),updateMass:s=>t.updateMassProperties(s),refreshSpatial:()=>t.refreshSpatialIndex(),access:t.__save,stores:{wing:vf().__wingSupport.stats}});
    // V3 pilot-owned wing plans are nested records. The codec orders keys;
    // compare every saved value independently of object insertion order.
    const normalized=v=>Array.isArray(v)?v.map(normalized):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,normalized(v[k])])):v;
    const canonicalJSON=v=>JSON.stringify(normalized(v));
    const memoryDiff=[];const memory=expected.every(e=>{const s=t.state().ships.find(s=>s.id===e.id),p=JSON.parse(e.pilot),keys=s?Object.keys(p).filter(k=>canonicalJSON(s.pilot[k])!==canonicalJSON(p[k])):['ship missing'];const actual=s?goal(s):null,ok=s&&keys.length===0&&JSON.stringify(actual)===JSON.stringify(e.goal);if(!ok)memoryDiff.push({id:e.id,keys:keys.map(k=>({key:k,expected:p[k],actual:s?.pilot[k]})),expected:e.goal,actual});return ok;});
    t.__save.syncRoster(t.state().ships);
    return{guard,escort,guardCrowded,escortCrowded,rejoin,repeated,stable,manual,retreat,crossSystem,movingHost,outsideHost,finite,memory,memoryDiff,load:loaded,
      byteStable:bytes===VFSaveCodec.encode(VFSaveCodec.decode(bytes)),roster:t.rosterAudit().mismatches,goals,escorts};
  });
  check('280 mixed guard ships have unique hull-aware slots',report.guard.overlaps===0&&report.guard.unique===280,JSON.stringify(report.guard));
  check('80 fighter/bomber escorts have unique safe slots',report.escort.overlaps===0&&report.escort.unique===80&&report.outsideHost,JSON.stringify(report.escort));
  check('Representative guard and escort fleets need no crowded-space fallback',report.guardCrowded===0&&report.escortCrowded===0,JSON.stringify({guard:report.guardCrowded,escort:report.escortCrowded}));
  check('Goals stay stable across repeated calls and unrelated fleet changes',report.repeated&&report.stable);
  check('Returning to an objective cannot reclaim an occupied slot',report.rejoin.overlaps===0&&report.rejoin.unique===281,JSON.stringify(report.rejoin));
  check('Manual hold, retreat and cross-system intent take priority',report.manual&&report.retreat&&report.crossSystem);
  check('Escort slots translate with their carrier without reshuffling',report.movingHost);
  check('Goals are finite, stationary and retain clean roster bookkeeping',report.finite&&report.roster.length===0);
  check('Save/load retains formation and pilot memory',report.byteStable&&report.memory,JSON.stringify({load:report.load,differences:report.memoryDiff}));
  const arrival=await page.evaluate(()=>{
    const t=vf().__test;t.fractureLab();t.pause(true);t.setPilotMode('tactical');
    for(const s of t.state().ships)s.alive=false;t.__save.syncRoster(t.state().ships);t.refreshSpatialIndex();
    const types=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship','bastion','spear'];
    const craft=types.map((type,i)=>{
      const s=t.spawn(0,type,66000+(i%5)*1800,41000+Math.floor(i/5)*1800,false);
      if(!s)throw new Error('Could not spawn manual-order fixture '+type);
      s.order={kind:'move',x:s.x+120,y:s.y};s.target=null;s.scan=s.aiNext=9999;return s;
    });
    const arrivalTicks=Math.max(3000,Math.ceil(60*Math.max(...craft.map(s=>120/s.d.v+2*s.d.v/s.d.a+15))));
    t.refreshSpatialIndex();t.step(arrivalTicks);
    const stopped=craft.map(s=>({type:s.type,x:s.x,y:s.y,distance:Math.hypot(s.x-s.order.x,s.y-s.order.y),speed:Math.hypot(s.vx,s.vy)}));
    t.step(120);
    return{ticks:arrivalTicks,cases:stopped.map((v,i)=>({...v,drift:Math.hypot(craft[i].x-v.x,craft[i].y-v.y)})),finite:t.invariants().finite,roster:t.rosterAudit().mismatches};
  });
  for(const row of arrival.cases)check(`${row.type}: real manual move arrives and settles`,row.distance<=11&&row.speed<.5&&row.drift<1,JSON.stringify(row));
  check('All-class manual integration stays finite with a clean roster',arrival.finite&&arrival.roster.length===0);
  check('No console or page errors',errors.length===0,errors.join(' | '));
  summary('formation regress');const result={fails:reporter.fails,skips:reporter.skips};
  const main=await(await fetch(new URL('js/03-main.js',resolveBaseUrl()))).text();
  fs.writeFileSync(evidencePath(evidenceName),JSON.stringify({label:'software CPU/Canvas functional coverage, not hardware GPU',base:resolveBaseUrl(),mainSHA256:crypto.createHash('sha256').update(main).digest('hex'),browser:await browser.version(),args,report,arrival,errors,result},null,2)+'\n');
}finally{await browser.close();}
applyExit();
