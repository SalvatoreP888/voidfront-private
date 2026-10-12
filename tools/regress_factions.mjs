// VF-041: all 16 factions on both sides, physical hulls, weapons and restrictions.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {evidencePath,launchBrowser, openAppPage, gotoApp, waitAppReady, selectComputeBackend,
  selectRenderBackend, resolveBaseUrl, createReporter, readBackendStatus} from './harness.mjs';

const defenders=['aegis','martian','helios','nomad','imperium','aurora','militia','federation'];
const attackers=['xenohive','machine','reavers','choir','crystal','pirates','ancients','veyra'];
const factions=[...defenders,...attackers];
const classes=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship','bastion','spear'];
const evidenceName=process.env.VF_EVIDENCE_NAME||'vf041-factions.json';
if(!/^[a-zA-Z0-9_-]+\.json$/.test(evidenceName))throw new Error('Invalid evidence name');
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser);
const reporter=createReporter(),{check,summary,applyExit}=reporter,rows=[];
try {
  await gotoApp(page,resolveBaseUrl());await waitAppReady(page);
  await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
  if(process.env.VF_V2_CONTENT==='1')await page.evaluate(components=>vf().__v2.start({...vf().__v2.configuration(),edition:'v2',...(components?{rules:{...vf().__v2.defaultRules(),components:true}}:{})}),process.env.VF_COMPONENTS==='1');
  await page.evaluate(()=>vf().__test.pause(true));
  const options=await page.evaluate(()=>['humanFaction','enemyFaction'].map(id=>[...document.getElementById(id).options].map(o=>o.value)));
  const expansionFactions=['stormglass','loom','inertial'];
  check('All 25 legacy and expansion faction choices are present',options.every(list=>JSON.stringify(list.slice().sort())===JSON.stringify([...factions,...expansionFactions,'frontier','synod','dominion','freeworlds','sporehost','conclave'].sort())),JSON.stringify(options));
  for(const [team,keys] of [[0,factions],[1,factions]])for(const key of keys){
    const report=await page.evaluate(({team,key,classes})=>{
      const t=vf().__test,sel=document.getElementById(team?'enemyFaction':'humanFaction');
      sel.value=key;sel.dispatchEvent(new Event('change'));t.pause(true);
      const allowed=type=>key==='militia'?['fighter','bomber','frigate','destroyer','cruiser'].includes(type):
        key==='federation'?!['fighter','bomber'].includes(type):
        key==='veyra'?!['bastion','spear'].includes(type):key==='ancients'?['cruiser','battleship','carrier','flagship','bastion'].includes(type):true;
      const opening=t.state().ships.filter(s=>s.alive&&s.team===team).map(s=>s.variant||s.type);
      document.querySelector(`[data-team="${team}"]`).click();
      const deploy=[...document.getElementById('shiptype').options].map(o=>({type:o.value,disabled:o.disabled,hidden:o.hidden,label:o.textContent}));
      t.fractureLab();t.pause(true);const st=t.state();
      for(const s of st.ships)s.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
      const combatants=[];
      const cases=classes.map((type,i)=>{
        let s=null,error=null;try{s=t.spawn(team,type,68000+(i%5)*1800,41000+Math.floor(i/5)*1800,false);}catch(e){error=String(e);}
        if(!s)return{type,allowed:allowed(type),spawned:false,error};
        const mounts=s.arsenal?.mounts||[],cfg=s.arsenal?.cfg;
        const counts=Object.fromEntries(['main','pd','beam'].map(kind=>[kind,mounts.filter(m=>m.kind===kind).length]));
        const expected=cfg?{main:cfg.guns,pd:cfg.pd,beam:cfg.beams}:null;
        const supported=mounts.every(m=>m.cells.length&&m.cells.every(i=>s.model.mat[i]>0)&&m.healthTotal>0);
        const weapon=t.armamentFor(s);t.select(s.id);
        combatants.push(s);
        return{type,allowed:allowed(type),spawned:true,error,faction:s.factionKey,style:s.model.factionStyle,
          name:s.d.label,hp:s.d.hp,r:s.r,speed:s.d.v,turn:s.d.turn,damage:s.d.damage,
          finite:[s.x,s.y,s.d.hp,s.d.v,s.d.a,s.d.turn,s.d.mass,s.d.range,s.shieldCap].every(Number.isFinite),
          voxels:s.model.count,weapon:weapon?.label,role:t.shipPilot(s).role,counts,expected,supported,
          hud:document.getElementById('weaponInfo').textContent};
      });
      const specialist=[];
      for(const type of ['dronetender','biterbroodship','biter','ramdrone']){
        let s=null,error=null;try{s=t.spawn(team,type,76000,45000+specialist.length*1200,false);}catch(e){error=String(e);}
        const expected=type==='dronetender'?['aegis','martian','helios','nomad','imperium','aurora','federation'].includes(key):type==='biterbroodship'?key==='xenohive':false;
        specialist.push({type,expected,spawned:!!s,error});
      }
      for(const s of combatants){
        const foe=t.spawn(1-team,'cruiser',s.x+(team?-1:1)*(s.r+345),s.y,false);
        if(!foe)throw new Error('Could not place live weapon target for '+key+'/'+s.type);
        for(const [a,b] of [[s,foe],[foe,s]]){a.target=b;a.scan=999;a.aiNext=9999;a.angle=a.turret=a.team?Math.PI:0;a.order={kind:'hold',x:a.x,y:a.y};}
      }
      t.__save.setScalars({...t.state(),id:Math.max(...t.state().ships.map(s=>s.id))+1,seed:t.rngState(),labMode:false});
      t.refreshSpatialIndex();let maxRounds=0;const sources=new Set();
      for(let i=0;i<6;i++){t.step(60);maxRounds=Math.max(maxRounds,t.state().rounds.length);for(const p of t.state().rounds)if(combatants.some(s=>s.id===p.source))sources.add(p.source);}
      return{team,key,opening,deploy,cases,specialist,maxRounds,firingShips:sources.size,finite:t.invariants().finite,roster:t.rosterAudit().mismatches,
        ancientBeamTicks:vf().__ancients?.stats?.beamCycles||0,ancientHullPackets:vf().__ancients?.stats?.damagePackets||0,refitTitle:document.getElementById('terranRefitTitle').textContent,interceptorDisabled:document.getElementById('interceptorEnabled').disabled};
    },{team,key,classes});
    rows.push(report);
    check(`${key}: opening fleet follows its roster`,report.opening.length>0&&report.opening.every(type=>report.cases.find(r=>r.type===type)?.allowed||report.specialist.find(r=>r.type===type)?.expected),JSON.stringify([...new Set(report.opening)]));
    for(const row of report.cases){
      check(`${key}/${row.type}: roster legality`,!row.error&&row.spawned===row.allowed,JSON.stringify({allowed:row.allowed,spawned:row.spawned,error:row.error}));
      if(row.spawned){
        check(`${key}/${row.type}: finite hull, faction and weapon`,row.finite&&row.faction===key&&row.style===key&&row.voxels>0&&!!row.weapon);
        if(row.expected)check(`${key}/${row.type}: configured physical batteries`,row.supported&&JSON.stringify(row.counts)===JSON.stringify(row.expected),JSON.stringify({actual:row.counts,expected:row.expected}));
      }
      const option=report.deploy.find(o=>o.type===row.type);
      check(`${key}/${row.type}: deployment option follows roster`,!!option&&option.disabled===!row.allowed,JSON.stringify(option));
    }
    for(const row of report.specialist)check(`${key}/${row.type}: specialist entry restriction`,!row.error&&row.spawned===row.expected,JSON.stringify(row));
    check(`${key}: finite fixed-step continuation and clean roster`,report.finite&&report.roster.length===0,JSON.stringify(report.roster));
    check(`${key}: real six-second weapons engagement`,report.maxRounds>0&&report.firingShips>0||report.ancientBeamTicks>0,JSON.stringify({maxRounds:report.maxRounds,firingShips:report.firingShips,ancientBeamTicks:report.ancientBeamTicks}));
    if(team===0)check(`${key}: refit controls follow faction roster`,report.interceptorDisabled===!['aegis','martian','helios','nomad','imperium','aurora'].includes(key)&&!!report.refitTitle,report.refitTitle);
  }
  const imperial=await page.evaluate(()=>{
    const t=vf().__test,sel=document.getElementById('humanFaction'),runs=[];
    for(const key of ['aegis','imperium','aurora','imperium','militia','imperium','nomad','imperium']){
      sel.value=key;sel.dispatchEvent(new Event('change'));t.pause(true);
      runs.push({key,paced:t.battlePacing?.()===true,refined:t.combatRefinement?.()===true,defs:['frigate','destroyer','cruiser','battleship','carrier','flagship'].map(type=>({type,...vf().__triad.definition(0,type)}))});
    }
    return runs;
  });
  const imperialHP={frigate:793,destroyer:1736,cruiser:4032,battleship:8840,carrier:7316,flagship:18850};
  // Independent accepted hull values for both rule sets; switching factions
  // must never reuse a definition belonging to another faction or pacing mode.
  const heavyImperialHP={frigate:991,destroyer:2604,cruiser:7258,battleship:19448,carrier:14632,flagship:42413};
  for(const run of imperial.filter(r=>r.key==='imperium'))check('Imperial definitions survive faction-switch cache history',run.defs.every(d=>d.hp===Math.round((run.paced?heavyImperialHP:imperialHP)[d.type]*(run.refined?({frigate:1.2,destroyer:2,cruiser:3,battleship:6,carrier:6,flagship:6}[d.type]||1):1))),run.defs.map(d=>`${d.type}:${d.hp}`).join(', '));
  check('No console or page errors',errors.length===0,errors.join(' | '));
  summary('all-faction regress');const result={fails:reporter.fails,skips:reporter.skips};
  const main=await(await fetch(new URL('js/03-main.js',resolveBaseUrl()))).text();
  fs.writeFileSync(evidencePath(evidenceName),JSON.stringify({label:'software CPU/Canvas functional coverage, not hardware GPU',base:resolveBaseUrl(),mainSHA256:crypto.createHash('sha256').update(main).digest('hex'),browser:await browser.version(),args,backends:await readBackendStatus(page),rows,imperial,errors,result},null,2)+'\n');
}finally{await browser.close();}
applyExit();
