// Physical, fixed-tick coverage for exhausted hull retirement. Requires serve.mjs.
// CHROME_BIN / VF_BASE_URL / VF_APP_PATH follow the shared browser harness.
import fs from 'node:fs';
import path from 'node:path';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,
  selectRenderBackend,readBackendStatus,resolveBaseUrl,createReporter} from './harness.mjs';

const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter();
const reportPath=process.env.VF_SPENT_HULKS_REPORT||'_scratch/spent-hulks.json';
const evidence={label:'Spent hull lifecycle; software Chromium CPU/Canvas',args,
  url:new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href,checks:[],errors};
const record=({name,pass,detail})=>{reporter.check(name,!!pass,JSON.stringify(detail));evidence.checks.push({name,pass:!!pass,detail});};
let fatal=null;
try{
  await gotoApp(page,evidence.url);await waitAppReady(page);
  await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
  evidence.backend=await readBackendStatus(page);
  record({name:'Checks execute on the actual CPU and Canvas backends',pass:evidence.backend.compute?.active==='cpu'&&evidence.backend.graphics?.active==='canvas'});
  await page.evaluate(async()=>{
    const g=vf(),t=g.__test,v=g.__v3,C=VFComponents;
    const copy=o=>JSON.parse(JSON.stringify(o));
    const start=async()=>{
      await v.start({...v.configuration(),edition:'v3',defender:'aegis',attacker:'aegis',seed:62062,
        production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,
        rules:v.defaultRules()});t.pause(true);
      const st=t.state();for(const s of st.ships)s.alive=false;
      st.ships.length=st.groups.length=st.rounds.length=st.wrecks.length=st.chips.length=st.pending.length=0;
      st.options.production=st.options.reinforce=st.options.director=false;
      t.__save.syncShips(st.ships);t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
      g.__debris.setLifetime(3);g.__catastrophe.configure({cinematicSlowdown:false});
    };
    const blueprint=(repair=false,weaponKind='cannon')=>{
      const parts=[{kind:'reactor',x:4,y:6,rotation:0},{kind:'bridge',x:12,y:6,rotation:0},
        {kind:'thruster',x:1,y:4,rotation:0},{kind:weaponKind,x:15,y:3,rotation:0},
        {kind:'ammo',x:16,y:10,rotation:0}];
      if(repair)parts.push({kind:'repair',x:8,y:10,rotation:0});
      const occupied=new Set();for(const p of parts){const z=C.size(p);for(let y=p.y;y<p.y+z.h;y++)for(let x=p.x;x<p.x+z.w;x++)occupied.add(x+':'+y);}
      for(let y=1;y<15;y++)for(let x=1;x<19;x++)if(!occupied.has(x+':'+y))parts.push({kind:'frame',x,y,rotation:0});
      return C.normalize({magic:'VF-SHIP',version:1,name:'Spent hull regression fixture',faction:'aegis',shipClass:'cruiser',width:20,height:16,parts});
    };
    const deploy=async({repair=false,weaponKind='cannon',x=71000,y=42000,team=0}={})=>{
      const deployed=await g.__shipyard.deploy(blueprint(repair,weaponKind),team,1),s=t.state().ships.find(s=>s.id===deployed.ids[0]);
      if(!s)throw Error('Could not deploy spent hull fixture');
      Object.assign(s,{x,y,px:x,py:y,vx:0,vy:0,omega:0,impactSpin:0,driveOmega:0,angle:0,turret:0,warp:0,
        systemId:1,homeStart:null,departAt:0,target:null,reload:9999,scan:9999,aiNext:9999,launch:9999,
        order:{kind:'hold',x,y}});
      for(const m of s.componentState.mounts)if(m)m.cooldown=9999;
      s.catastrophe.safety='manual';t.refreshSpatialIndex();return s;
    };
    const cells=(s,kind)=>{const h=s.vox||s.model,out=[];for(let i=0;i<h.mat.length;i++)if(h.mat[i]&&s.model.blueprint.parts[s.model.partAt[i%h.plane]]?.kind===kind)out.push(i);return out;};
    const remove=(s,kind)=>{
      // Damage genuine occupied component cells. Keep frame support around the
      // missing component so eligibility cannot be faked by output overrides.
      let attempts=0;
      while(s.alive&&cells(s,kind).length&&attempts++<1200){
        const h=s.vox||s.model,indices=cells(s,kind),i=indices.reduce((a,b)=>h.hp[a]>=h.hp[b]?a:b),p=i%h.plane;
        const q=t.hullWorld(s,p%h.nx+.5,Math.floor(p/h.nx)+.5);
        t.damageHull(s,q.x,q.y,Math.max(.001,s.d.hp/s.model.totalHP)*24,1,0,'internal',1-s.team,
          {bypassShield:true,defer:true,sourceId:-1,cause:'spent hull physical fixture'});
        t.flushDamage();t.refreshComponentShip(s,true);
      }
      if(!s.alive||cells(s,kind).length)throw Error('Physical '+kind+' removal failed: '+JSON.stringify({alive:s.alive,cells:cells(s,kind).length,attempts}));
      s.aiNext=s.scan=9999;return attempts;
    };
    const disable=s=>{
      g.__catastrophe.scram(s);g.__catastrophe.consumeAmmo(s,'regression',g.__catastrophe.status(s).ammo);
      remove(s,'reactor');remove(s,'bridge');s.componentState.energy=0;
      s.vx=s.vy=s.omega=s.impactSpin=s.driveOmega=0;t.refreshSpatialIndex();return s;
    };
    const fragment=s=>{
      const h=s.vox||s.model,indices=[];for(let i=0;i<h.mat.length;i++)if(h.mat[i])indices.push(i);
      const f=g.__debris.makeFragment(s,indices,s.x,s.y,0);s.alive=false;
      t.__save.syncRoster(t.state().ships);t.refreshSpatialIndex();return f;
    };
    const hp=s=>(s.vox||s.model).hp.reduce((n,h)=>n+h,0);
    window.__spentHulkFixture={g,t,v,C,copy,start,blueprint,deploy,cells,remove,disable,fragment,hp};
  });

  for(const row of await page.evaluate(async()=>{
    const {g,t,v,copy,start,deploy,disable,hp}=window.__spentHulkFixture,out=[],add=(name,pass,detail)=>out.push({name,pass,detail});
    await start();const s=disable(await deploy()),sourceId=s.id;
    add('A real damaged cruiser becomes a cleanup candidate only after losing bridge and generation cells',
      g.__debris.spentHulkEligible(s),{id:s.id,health:s.componentState.health.slice(0,5),output:s.componentState.output});
    t.step(60);const since=s.spentHulkSince;
    add('Committed ticks start a finite retirement grace period',s.alive&&Number.isFinite(since),{sim:t.state().sim,since});
    t.step(120);const archive=copy(await v.capture()),before=JSON.stringify(archive),rng=t.rngState();
    for(let i=0;i<30;i++)t.render();
    add('Rendering and pausing preserve hulk timers, complete saves and RNG',before===JSON.stringify(await v.capture())&&rng===t.rngState());
    window.__spentHulkArchive=archive;
    t.step(1200);const uninterrupted=JSON.stringify(await v.capture());
    const retired=!t.state().ships.some(q=>q.id===sourceId&&q.alive),cleaned=!t.state().wrecks.some(q=>q.source===sourceId);
    await v.load(copy(archive));t.pause(true);t.step(1200);const replay=JSON.stringify(await v.capture());
    add('Grace, retirement and wreck expiry continue exactly through a portable save',uninterrupted===replay&&retired&&cleaned,
      {same:uninterrupted===replay,retired,cleaned,controlBytes:uninterrupted.length,replayBytes:replay.length});

    await v.load(copy(archive));t.pause(true);const live=t.state().ships.find(q=>q.id===sourceId);
    const kills=copy(t.state().kills),ledgerBefore=copy(g.__living.ledger()),physicalHP=hp(live),physicalCount=(live.vox||live.model).count;
    // A remote, already-fired round has its own lifetime. Hull cleanup must
    // preserve it, including the retained source identity in portable saves.
    const round=t.initRound({x:live.x,y:live.y+1000,px:live.x,py:live.y+1000,vx:5,vy:0,ivx:5,ivy:0,
      team:live.team,source:live.id,kind:'shell',damage:2,r:1,age:0,maxAge:40,life:40,fuse:Infinity,
      color:'#ffffff',trail:2,weapon:{shield:1,penetration:0,ricochet:false,shards:0}});
    t.state().rounds.push(round);let elapsed=0;
    while(live.alive&&elapsed<1200){t.step(1);elapsed++;}
    const f=t.state().wrecks.find(q=>q.source===sourceId),ledgerAtRetirement=copy(g.__living.ledger());
    add('Retirement preserves one intact salvageable physical hull without inventing a kill',
      !live.alive&&!!f&&f.model.count===physicalCount&&hp(f)===physicalHP&&JSON.stringify(t.state().kills)===JSON.stringify(kills),
      {elapsed,count:physicalCount,wreckCount:f?.model.count,hp:physicalHP,wreckHP:f&&hp(f),kills,afterKills:t.state().kills});
    add('In-flight ordnance survives retirement and retains finite motion',t.state().rounds.includes(round)&&round.age>0&&Number.isFinite(round.x),{age:round.age,x:round.x});
    add('Retirement commits its casualty once',JSON.stringify(ledgerBefore)!==JSON.stringify(ledgerAtRetirement),{ledgerBefore,ledgerAtRetirement});
    if(!f)throw Error('No retired physical wreck to exercise fade and salvage');
    const originalMass=f.bodyMass,originalHP=hp(f),salvaged=g.__sciFi.host().salvage(f,Math.min(.25,originalMass*.01));
    add('Retired hull material remains available to the real salvage resource host',salvaged>0&&hp(f)<originalHP&&f.alive,{salvaged,originalHP,remainingHP:hp(f)});
    const a0=g.__debris.opacity(f);t.step(120);const a1=g.__debris.opacity(f);t.step(30);const a2=g.__debris.opacity(f);
    add('Retired hulls fade gradually before leaving the collision grid',a0===1&&a1>0&&a1<1&&a2>0&&a2<a1&&g.__debris.query(f.x,f.y,f.r+1).includes(f),{a0,a1,a2});
    t.step(180);
    add('Spent wrecks leave live arrays and collision queries without a second casualty',!t.state().wrecks.includes(f)&&!g.__debris.query(f.x,f.y,f.r+1).includes(f)&&
      JSON.stringify(g.__living.ledger())===JSON.stringify(ledgerAtRetirement)&&t.rosterAudit().mismatches.length===0,
      {alive:f.alive,wrecks:t.state().wrecks.length,roster:t.rosterAudit()});
    add('Source retirement and wreck expiry leave the original projectile lifetime intact',t.state().rounds.includes(round)&&round.age<round.maxAge,{age:round.age,maxAge:round.maxAge});
    return out;
  }))record(row);

  for(const row of await page.evaluate(async()=>{
    const {g,t,v,copy,start,deploy,disable}=window.__spentHulkFixture,out=[],add=(name,pass,detail)=>out.push({name,pass,detail});
    await start();const source=await deploy(),observer=await deploy({team:1,x:71600});
    source.target=observer;const ammoBefore=g.__catastrophe.status(source).ammo;
    for(let i=0;i<source.model.blueprint.parts.length;i++){const m=source.componentState.mounts[i];if(!m)continue;const p=t.partPose(source,i);m.cooldown=0;m.angle=Math.atan2(observer.y-p.y,observer.x-p.x);}
    for(let i=0;i<60&&!t.state().rounds.some(p=>p.source===source.id);i++)t.updateComponentWeapons();
    const paid=t.state().rounds.find(p=>p.source===source.id),ammoAfter=g.__catastrophe.status(source).ammo;
    add('The death-during-grace fixture launches an actual paid projectile',!!paid&&ammoAfter<ammoBefore,{ammoBefore,ammoAfter,rounds:t.state().rounds.length});
    if(!paid)throw Error('No paid projectile for death-during-grace checkpoint');
    // Move its target clear while retaining the actual launched projectile.
    observer.y=observer.py=44000;observer.order={kind:'hold',x:observer.x,y:observer.y};observer.target=source;
    disable(source);t.step(61);const since=source.spentHulkSince;
    t.select(source.id);document.getElementById('remove').click();
    const diedAt=t.state().sim,checkpoint=copy(await v.capture());
    add('Normal hull destruction during grace leaves only an inert historical timer',!source.alive&&Number.isFinite(since)&&source.spentHulkSince===since&&t.state().tick%60!==0&&t.state().rounds.includes(paid),
      {since,diedAt,tick:t.state().tick,roundAge:paid.age});
    await v.load(copy(checkpoint));t.pause(true);
    add('A normal death before the next cleanup pass saves and loads exactly',JSON.stringify(checkpoint)===JSON.stringify(await v.capture()));
    const dead=t.state().ships.find(s=>s.id===source.id),watcher=t.state().ships.find(s=>s.id===observer.id);
    // Exercise the codec's genuine retained-reference path without advancing
    // to the next maintenance tick (which would clear the inert timer).
    watcher.target=dead;t.state().ships.splice(t.state().ships.indexOf(dead),1);
    const checkbox=document.getElementById('spentHulks');checkbox.checked=false;checkbox.dispatchEvent(new Event('change',{bubbles:true}));
    const unmarked=copy(await v.capture()),retained=unmarked.retainedShips?.find(s=>s.id===source.id);
    add('Disabling cleanup preserves a paid round and its reachable dead source metadata',!t.spentHulks()&&retained?.spentHulkSince===since&&unmarked.rounds.some(p=>p.source===source.id)&&unmarked.globals.extras.v2.spentHulks===undefined,
      {retainedSince:retained?.spentHulkSince,retained:unmarked.retainedShips?.length,rounds:unmarked.rounds.length});
    await v.load(copy(unmarked));t.pause(true);
    add('Flag-off saves accept inert retained timers without enabling cleanup',!t.spentHulks()&&JSON.stringify(unmarked)===JSON.stringify(await v.capture()));
    return out;
  }))record(row);

  for(const row of await page.evaluate(async()=>{
    const {g,t,v,copy,start,deploy,disable,remove}=window.__spentHulkFixture,out=[],add=(name,pass,detail)=>out.push({name,pass,detail});
    await start();const retained=[];
    for(const [i,kind]of ['healthy','safe blackout','bridge missing','reactor missing','engines missing','ammunition empty','repair workshop'].entries()){
      const s=await deploy({repair:kind==='repair workshop',x:69800+i*400});
      if(kind==='safe blackout')g.__catastrophe.scram(s);
      if(kind==='bridge missing')remove(s,'bridge');
      if(kind==='reactor missing'){g.__catastrophe.scram(s);remove(s,'reactor');}
      if(kind==='engines missing')remove(s,'thruster');
      if(kind==='ammunition empty')g.__catastrophe.consumeAmmo(s,'regression',g.__catastrophe.status(s).ammo);
      if(kind==='repair workshop')disable(s);
      retained.push({s,kind});
    }
    t.step(1260);
    for(const {s,kind}of retained)add('Cleanup retains '+kind+' ships',s.alive&&t.state().ships.includes(s)&&!g.__debris.spentHulkEligible(s),
      {id:s.id,alive:s.alive,since:s.spentHulkSince,output:s.componentState.output});
    add('Surviving powered guns remain physically usable',retained[2].s.componentState.health[3]>=.25&&retained[4].s.componentState.output.power>0&&retained[4].s.componentState.output.bridge>0,
      {bridgeLostGunHealth:retained[2].s.componentState.health[3],engineLostOutput:retained[4].s.componentState.output});

    const historical=copy(window.__spentHulkArchive),saved=historical.ships.find(s=>Number.isFinite(s.spentHulkSince));
    if(!saved)throw Error('Checkpoint is missing its hulk countdown');delete saved.spentHulkSince;
    await v.load(historical);t.pause(true);let s=t.state().ships.find(s=>s.id===saved.id),loadedAt=t.state().sim;t.step(60);
    add('Historical hulls without a timer receive a fresh grace period',s.alive&&s.spentHulkSince>=loadedAt,{loadedAt,since:s.spentHulkSince});
    t.step(600);add('Missing historical timers never cause instant retrospective retirement',s.alive,{sim:t.state().sim,since:s.spentHulkSince});
    t.repairHull(s);t.step(60);
    add('A supplied physical refit cancels an existing retirement countdown',s.alive&&s.spentHulkSince===undefined&&!g.__debris.spentHulkEligible(s),
      {alive:s.alive,since:s.spentHulkSince});
    const repairedAt=t.state().sim;disable(s);t.step(60);
    add('New damage after recovery receives a fresh full grace period',s.alive&&s.spentHulkSince>=repairedAt,{repairedAt,since:s.spentHulkSince});
    const unmarked=copy(window.__spentHulkArchive);delete unmarked.globals.extras.v2.spentHulks;delete unmarked.globals.extras.player.rules.spentHulks;
    for(const b of [...unmarked.ships,...(unmarked.retainedShips||[])])delete b.spentHulkSince;
    await v.load(unmarked);t.pause(true);t.step(1260);s=t.state().ships.find(s=>s.id===saved.id);
    add('Unmarked historical battles preserve their original hull behavior',!!s?.alive&&!t.spentHulks(),{alive:s?.alive,enabled:t.spentHulks()});
    const checkbox=document.getElementById('spentHulks');checkbox.checked=true;checkbox.dispatchEvent(new Event('change',{bubbles:true}));
    const upgraded=await v.capture();
    add('The actual settings checkbox explicitly upgrades historical cleanup rules',t.spentHulks()&&upgraded.globals.extras.v2.spentHulks==='spent-hulks-v1'&&upgraded.globals.extras.player.rules.spentHulks==='spent-hulks-v1');
    t.step(1260);add('An explicitly upgraded archive retires and clears its accumulated hulk',!s.alive&&!t.state().wrecks.some(w=>w.source===s.id));
    return out;
  }))record(row);

  for(const row of await page.evaluate(async()=>{
    const {g,t,v,copy,start,deploy,fragment}=window.__spentHulkFixture,out=[],add=(name,pass,detail)=>out.push({name,pass,detail});
    for(const kind of ['reactor','magazine','engine']){
      await start();const s=await deploy();s.componentState.energy=0;
      const f=fragment(s),c=f.catastrophe;
      for(const key of ['reactors','magazines','engines','supports'])for(const r of c[key]){r.status='spent';r.charge=r.reserve=r.fuse=r.due=0;}
      const r=kind==='reactor'?c.reactors[0]:kind==='magazine'?c.magazines[0]:c.engines[0];
      r.status=kind==='engine'?'stable':'failing';
      if(kind==='engine')r.charge=r.capacity;
      else{r.fuse=4;r.due=t.state().sim+4;if(kind==='reactor')r.charge=.01;else r.reserve=.1;}
      t.step(kind==='engine'?150:210);
      add('Pending '+kind+' activity retains a fully visible physical wreck',f.alive&&t.state().wrecks.includes(f)&&g.__catastrophe.controller().activeHazard(f)&&g.__debris.opacity(f)===1,
        {age:f.age,charge:r.charge,reserve:r.reserve,opacity:g.__debris.opacity(f)});
      g.__debris.setLifetime(3);
      add('Lifetime controls preserve pending '+kind+' activity',f.alive&&t.state().wrecks.includes(f)&&g.__catastrophe.controller().activeHazard(f));
      const archive=copy(await v.capture());if(kind==='reactor')window.__spentHazardArchive=copy(archive);
      t.step(300);const control=JSON.stringify(await v.capture());
      await v.load(copy(archive));t.pause(true);t.step(300);const resumed=JSON.stringify(await v.capture());
      add('Pending '+kind+' and post-hazard cleanup replay exactly through save/load',control===resumed,{same:control===resumed,bytes:control.length});
      await v.load(copy(archive));t.pause(true);const restored=t.state().wrecks.find(w=>w.id===f.id);let elapsed=0;
      while(g.__catastrophe.controller().activeHazard(restored)&&elapsed++<300)t.step(1);
      const releasedOpacity=g.__debris.opacity(restored);
      add('Settled '+kind+' hazards get a visible fade tail instead of disappearing',restored.alive&&t.state().wrecks.includes(restored)&&releasedOpacity>.9,
        {elapsed,age:restored.age,opacity:releasedOpacity});
      t.step(30);const fading=g.__debris.opacity(restored);
      add('Settled '+kind+' fade decreases across committed ticks',restored.alive&&fading>0&&fading<releasedOpacity,{releasedOpacity,fading});
      const marker=kind==='reactor'?'reactor-breach':kind==='magazine'?'magazine-burst':'engine-exhausted';
      add('Delayed '+kind+' activity resolves exactly once before cleanup',g.__catastrophe.timeline(restored).filter(e=>e.kind===marker).length===1,
        {timeline:g.__catastrophe.timeline(restored).map(e=>e.kind)});
      t.step(150);add('Settled '+kind+' wreck eventually leaves simulation and collision work',!t.state().wrecks.includes(restored)&&!g.__debris.query(restored.x,restored.y,restored.r+1).includes(restored));
    }
    return out;
  }))record(row);

  for(const row of await page.evaluate(async()=>{
    const {g,t,start,deploy,fragment}=window.__spentHulkFixture,out=[],add=(name,pass,detail)=>out.push({name,pass,detail});
    for(const mode of ['destroyed','spent']){
      await start();const s=await deploy();s.componentState.energy=0;const f=fragment(s);
      for(const key of ['reactors','magazines','engines','supports'])for(const r of f.catastrophe[key]){r.status='spent';r.charge=r.reserve=r.fuse=r.due=0;}
      const r=f.catastrophe.engines[0];
      if(mode==='destroyed'){
        let attempts=0;
        while(f.alive&&r.indices.reduce((n,i)=>n+(f.model.mat[i]?f.model.hp[i]:0),0)/r.initialHP>=.25&&attempts++<200){
          const h=f.vox||f.model,indices=r.indices.filter(i=>h.mat[i]);if(!indices.length)break;
          const i=indices.reduce((a,b)=>h.hp[a]>=h.hp[b]?a:b),p=i%h.plane,q=t.hullWorld(f,p%h.nx+.5,Math.floor(p/h.nx)+.5);
          t.damageHull(f,q.x,q.y,Math.max(.001,f.d.hp/f.model.totalHP)*24,1,0,'internal',1,{bypassShield:true,defer:true});t.flushDamage();
        }
      }
      // Reproduce the stranded inventory of old saves after genuine material
      // damage. The charge cannot produce thrust under driveDetached's rules.
      r.charge=r.capacity;r.status=mode==='spent'?'spent':'stable';
      const physicalHealth=r.indices.reduce((n,i)=>n+((f.vox||f.model).mat[i]?(f.vox||f.model).hp[i]:0),0)/r.initialHP;
      t.setSpentHulks(false);const historicalHazard=g.__catastrophe.controller().activeHazard(f);t.setSpentHulks(true);
      const currentHazard=g.__catastrophe.controller().activeHazard(f);
      add('Stranded charge in a '+mode+' engine cannot immortalize marked wrecks',f.alive&&historicalHazard&&!currentHazard&&(mode==='spent'||physicalHealth<.25),
        {physicalHealth,status:r.status,charge:r.charge,historicalHazard,currentHazard});
      t.step(240);add('A '+mode+' engine with stranded charge leaves physical collision work',!t.state().wrecks.includes(f)&&!g.__debris.query(f.x,f.y,f.r+1).includes(f));
    }
    return out;
  }))record(row);

  for(const row of await page.evaluate(async()=>{
    const {t,v,copy}=window.__spentHulkFixture,out=[],add=(name,pass,detail)=>out.push({name,pass,detail});
    await v.load(copy(window.__spentHulkArchive));t.pause(true);
    const cases=[
      ['unknown cleanup version',d=>{d.globals.extras.v2.spentHulks=d.globals.extras.player.rules.spentHulks='spent-hulks-future';}],
      ['mismatched cleanup markers',d=>{delete d.globals.extras.player.rules.spentHulks;}],
      ['unmarked active timer',d=>{delete d.globals.extras.v2.spentHulks;delete d.globals.extras.player.rules.spentHulks;}],
      ['future grace start',d=>{d.ships.find(s=>s.spentHulkSince!==undefined).spentHulkSince=d.savedAt.sim+1;}],
      ['negative grace start',d=>{d.ships.find(s=>s.spentHulkSince!==undefined).spentHulkSince=-1;}],
      ['nonfinite grace start',d=>{d.ships.find(s=>s.spentHulkSince!==undefined).spentHulkSince={__number:'Infinity'};}],
      ['retirement marker on a live ship',d=>{d.ships.find(s=>s.spentHulkSince!==undefined).spentHulkRetiredAt=d.savedAt.sim;}],
      ['future debris hold',d=>{d.wrecks[0].debrisHoldUntil=d.savedAt.sim+20;},true]
    ];
    const source='const codec='+VFSaveCodec.workerSource()+';onmessage=e=>{try{codec.decode(e.data);postMessage({rejected:false});}catch(error){postMessage({rejected:true,error:String(error)});}};';
    const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'})),worker=new Worker(url);
    try{
      for(const [name,mutate,hazard]of cases){
        const bad=copy(hazard?window.__spentHazardArchive:window.__spentHulkArchive);mutate(bad);
        const before=JSON.stringify(await v.capture());let rejected=false,message='';try{await v.load(copy(bad));}catch(e){rejected=true;message=String(e);}
        const unchanged=before===JSON.stringify(await v.capture());
        const response=await new Promise((resolve,reject)=>{worker.onmessage=e=>resolve(e.data);worker.onerror=e=>reject(Error(e.message));worker.postMessage(bad);});
        add('Host and import worker reject '+name+' before world mutation',rejected&&unchanged&&response.rejected,{rejected,unchanged,message,worker:response});
      }
    }finally{worker.terminate();URL.revokeObjectURL(url);}
    return out;
  }))record(row);

  for(const row of await page.evaluate(async()=>{
    const {g,t,start,deploy}=window.__spentHulkFixture,out=[],add=(name,pass,detail)=>out.push({name,pass,detail});
    await start();const owner=await deploy({weaponKind:'periapsis'}),donor=await deploy({x:71110}),h=donor.vox||donor.model;
    const indices=[];for(let i=0;i<h.mat.length;i++){const p=i%h.plane,x=p%h.nx,y=Math.floor(p/h.nx);if(h.mat[i]&&x>=15&&x<=17&&y>=11&&y<=13)indices.push(i);}
    const wreck=g.__debris.makeFragment(donor,indices,donor.x,donor.y,0);donor.alive=false;
    t.__save.syncRoster(t.state().ships);t.refreshSpatialIndex();t.step(150);
    const part=owner.model.blueprint.parts.findIndex(p=>p.kind==='periapsis'),target={x:owner.x+800,y:owner.y,r:1};
    const fired=g.__exotic.fire({ship:owner,partIndex:part,part:owner.model.blueprint.parts[part],target,weapon:VFComponents.weapons.periapsis});
    add('The salvage reservation fixture captures a real physical wreck',fired&&g.__exotic.state().claims.some(c=>c.bodyId===wreck.id),
      {fired,age:wreck.age,mass:wreck.bodyMass,claims:g.__exotic.state().claims});
    t.step(35);g.__debris.setLifetime(3);
    add('An active salvage reservation survives automatic expiry and lifetime controls',wreck.alive&&t.state().wrecks.includes(wreck)&&g.__exotic.state().claims.some(c=>c.bodyId===wreck.id),
      {age:wreck.age,claims:g.__exotic.state().claims.length});
    let ticks=0;while(g.__exotic.state().claims.some(c=>c.bodyId===wreck.id)&&ticks++<180)t.step(1);
    const alpha=g.__debris.opacity(wreck);
    add('A released physical salvage payload receives a gradual fade tail',wreck.alive&&alpha>.9&&g.__exotic.diagnostic().releases===1,
      {ticks,alpha,diagnostic:g.__exotic.diagnostic()});
    t.step(30);const fading=g.__debris.opacity(wreck);
    add('Released salvage remains collidable while fading',wreck.alive&&fading>0&&fading<alpha&&g.__debris.query(wreck.x,wreck.y,wreck.r+1).includes(wreck),{alpha,fading});
    t.step(150);add('Released salvage eventually leaves collision and simulation work',!t.state().wrecks.includes(wreck)&&!g.__debris.query(wreck.x,wreck.y,wreck.r+1).includes(wreck));
    return out;
  }))record(row);
  for(const row of await page.evaluate(async()=>{
    const {g,t,C,start,deploy}=window.__spentHulkFixture,out=[],add=(name,pass,detail)=>out.push({name,pass,detail});
    await start();const owner=await deploy({weaponKind:'tendonHarpoon'}),donor=await deploy({x:71310,team:1}),h=donor.vox||donor.model;
    const indices=[];for(let i=0;i<h.mat.length;i++){const p=i%h.plane,x=p%h.nx,y=Math.floor(p/h.nx);if(h.mat[i]&&x>=15&&x<=17&&y>=11&&y<=13)indices.push(i);}
    const wreck=g.__debris.makeFragment(donor,indices,donor.x,donor.y,0);donor.alive=false;
    t.__save.syncRoster(t.state().ships);t.refreshSpatialIndex();t.step(90);
    const part=owner.model.blueprint.parts.findIndex(p=>p.kind==='tendonHarpoon'),mount=owner.componentState.mounts[part],kit=C.weapons.tendonHarpoon,
      ammoBefore=g.__catastrophe.status(owner).ammo,energyBefore=owner.componentState.energy;
    owner.target=wreck;owner.order={kind:'attack',id:wreck.id};mount.cooldown=0;mount.angle=0;
    for(let i=0;i<180&&!t.state().rounds.some(p=>p.source===owner.id&&p.sporehost?.kind==='tendonHarpoon');i++)
      t.updateSciFiMount(owner,mount,owner.model.blueprint.parts[part],part,kit);
    const round=t.state().rounds.find(p=>p.source===owner.id&&p.sporehost?.kind==='tendonHarpoon');
    if(!round)throw Error('The real powered tendon mount failed to produce a paid projectile');
    const paidBudget=round.sporehost.budget,volume=wreck.vox||wreck.model,cell=volume.mat.findIndex((m,i)=>m&&volume.hp[i]>8),xy=cell%volume.plane,
      point=t.hullWorld(wreck,xy%volume.nx+.5,Math.floor(xy/volume.nx)+.5),controller=g.__sciFi.controller().controllers.sporehost;
    // Deliver the actual magazine-paid payload through its physical contact
    // API. No reservation row, owner identity, or biomass budget is fabricated.
    controller.onHit({round,body:wreck,source:owner,owner,cell,point,partIndex:-1,kind:'wreck',shieldBlocked:false});
    const tendon=controller.capture().tendons.find(r=>r.bodyId===wreck.id&&r.bodyKind==='wreck'),ammoAfter=g.__catastrophe.status(owner).ammo;
    add('A real mounted Sporehost harpoon pays for one physical wreck tendon',!!tendon&&paidBudget===kit.ammoCost&&round.sporehost.budget===0&&
      ammoBefore-ammoAfter===kit.ammoCost&&energyBefore-owner.componentState.energy>=kit.energy&&tendon.cell===cell&&tendon.ownerId===owner.id&&tendon.mountPart===part,
      {paidBudget,ammoBefore,ammoAfter,energyBefore,energyAfter:owner.componentState.energy,tendon});
    // Contact delivery consumes this carrier, matching the existing committed
    // resource fixtures, so it cannot strike the same cell a second time.
    t.state().rounds.length=0;owner.target=null;owner.order={kind:'hold',x:owner.x,y:owner.y};mount.cooldown=9999;
    t.step(120);g.__debris.setLifetime(3);
    const held=controller.capture().tendons.find(r=>r.bodyId===wreck.id&&r.bodyKind==='wreck'),anchor=(wreck.vox||wreck.model).mat[cell];
    add('An active powered Sporehost tendon preserves its real wreck past automatic expiry and lifetime controls',wreck.alive&&t.state().wrecks.includes(wreck)&&wreck.age>3&&!!held&&
      held.budget>0&&held.budget<paidBudget&&held.health>0&&held.expires>t.state().sim&&!!anchor&&owner.componentState.output.power>0&&controller.diagnostic().tensions>0,
      {age:wreck.age,held,anchor,power:owner.componentState.output.power,tensions:controller.diagnostic().tensions});
    g.__living.destroyShip(owner,-1);t.step(1);
    const alpha=g.__debris.opacity(wreck);
    add('Owner death releases the paid tendon without instantly deleting its wreck',!owner.alive&&!controller.capture().tendons.some(r=>r.bodyId===wreck.id)&&wreck.alive&&alpha>.9,
      {ownerAlive:owner.alive,alpha,tendons:controller.capture().tendons.length});
    t.step(30);const fading=g.__debris.opacity(wreck);
    add('A released Sporehost wreck remains collidable during its progressive fade',wreck.alive&&fading>0&&fading<alpha&&g.__debris.query(wreck.x,wreck.y,wreck.r+1).includes(wreck),{alpha,fading});
    t.step(150);add('An ended Sporehost reservation cannot retain collision work indefinitely',!t.state().wrecks.includes(wreck)&&!g.__debris.query(wreck.x,wreck.y,wreck.r+1).includes(wreck));
    return out;
  }))record(row);
  for(const row of await page.evaluate(async()=>{
    const {g,t,v,copy}=window.__spentHulkFixture,out=[],add=(name,pass,detail)=>out.push({name,pass,detail});
    await v.load(copy(window.__spentHazardArchive));t.pause(true);
    const wreck=t.state().wrecks.find(w=>g.__catastrophe.controller().activeHazard(w));
    if(!wreck)throw Error('Force-clear fixture must contain a real pending physical hazard');
    const ledger=JSON.stringify(g.__living.ledger()),key='w:'+wreck.id;
    g.__debris.clear();t.step(360);
    const state=g.__catastrophe.controller().capture(),stores=['reactors','magazines','engines','supports'].flatMap(k=>wreck.catastrophe[k]);
    add('Explicit force-clear removes pending stores and contacts without a second casualty',!wreck.alive&&!t.state().wrecks.includes(wreck)&&
      !g.__debris.query(wreck.x,wreck.y,wreck.r+1).includes(wreck)&&!g.__catastrophe.controller().activeHazard(wreck)&&
      stores.every(r=>r.charge===0&&r.reserve===0&&r.fuse===0)&&!state.queue.some(r=>r.body===key)&&
      !state.contacts.some(([pair])=>pair.split('|').includes(key))&&JSON.stringify(g.__living.ledger())===ledger,
      {alive:wreck.alive,pending:state.queue.length,contacts:state.contacts.length,ledgerUnchanged:JSON.stringify(g.__living.ledger())===ledger});
    return out;
  }))record(row);
  record({name:'No browser runtime errors',pass:errors.length===0,detail:errors});
}catch(error){fatal=error;evidence.fatal=String(error.stack||error);}
finally{
  fs.mkdirSync(path.dirname(reportPath),{recursive:true});fs.writeFileSync(reportPath,JSON.stringify(evidence,null,2)+'\n');
  await browser.close();
}
if(fatal)throw fatal;
reporter.summary('Spent hull lifecycle');reporter.applyExit();
