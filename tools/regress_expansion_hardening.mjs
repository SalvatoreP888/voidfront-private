// VF-061 integration: committed hazards, source identity and physical motion.
// These fixtures use the real host damage, projectile, fracture and contact paths.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,
  selectRenderBackend,readBackendStatus,resolveBaseUrl,createReporter} from './harness.mjs';
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter();
const directory=process.env.VF_EVIDENCE_DIR||'_scratch/vf061';fs.mkdirSync(directory,{recursive:true});
const filename=process.env.VF_EVIDENCE_NAME||'expansion-hardening.json';
if(!/^[\w-]+\.json$/.test(filename))throw Error('Invalid evidence name');
const evidence={label:'Software Chromium CPU/Canvas; actual hazard cleanup, source credit and contact physics',args,
 url:new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href,checks:[],errors};
const record=(name,pass,detail)=>{reporter.check(name,pass,JSON.stringify(detail));evidence.checks.push({name,pass,detail});};
let completed=false,fatalError=null;
try{
 await page.setViewport({width:1440,height:900});await gotoApp(page,evidence.url);await waitAppReady(page);
 await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');
 const rows=await page.evaluate(async()=>{
  const g=vf(),t=g.__test,v=g.__v3,C=VFComponents,cat=g.__catastrophe.controller(),out=[];
  const add=(name,pass,detail)=>out.push({name,pass:!!pass,detail}),copy=x=>JSON.parse(JSON.stringify(x));
  const near=(a,b,scale=1)=>Math.abs(a-b)<=1e-8*Math.max(scale,Math.abs(a),Math.abs(b));
  const hull=b=>b.vox||b.model,health=b=>hull(b).hp.reduce((n,h)=>n+h,0);
  const center=b=>{const c=Math.cos(b.angle),s=Math.sin(b.angle);return{x:b.x+c*(b.comX||0)-s*(b.comY||0),y:b.y+s*(b.comX||0)+c*(b.comY||0)};};
  const spin=b=>b.isWreck?b.w:(t.thrusterPhysics()&&b.componentState?(b.driveOmega||0)+(b.impactSpin||0):(b.omega||0)+(b.impactSpin||0)-(b.omegaImpactSpin||0));
  const motion=b=>({...center(b),vx:b.vx,vy:b.vy,w:spin(b)});
  const momentum=bs=>bs.reduce((a,b)=>{const c=center(b),m=b.bodyMass,w=spin(b);return{x:a.x+m*b.vx,y:a.y+m*b.vy,l:a.l+b.bodyInertia*w+(c.x-71000)*m*b.vy-(c.y-42000)*m*b.vx};},{x:0,y:0,l:0});
  const follows=(b,m)=>{const c=center(b);return near(b.vx,m.vx-m.w*(c.y-m.y))&&near(b.vy,m.vy+m.w*(c.x-m.x))&&near(spin(b),m.w);};
  const hold=(b,x=b.x,y=b.y)=>{b.x=b.px=x;b.y=b.py=y;b.systemId=1;b.angle=b.turret=0;b.vx=b.vy=b.omega=b.driveOmega=b.impactSpin=0;b.warp=0;b.homeStart=null;b.departAt=0;b.target=null;b.reload=b.scan=b.aiNext=b.launch=9999;b.order={kind:'hold',x,y};if(b.catastrophe)b.catastrophe.safety='manual';return b;};
  const start=async(legacy=false)=>{const rules={...v.defaultRules()};if(legacy){delete rules.catastrophe;delete rules.exotics;}else{rules.catastrophe='catastrophe-v1';rules.exotics='exotic-v1';}
   await v.start({...v.configuration(),defender:'aegis',attacker:'aegis',seed:61065,production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules});t.pause(true);
   const st=t.state();for(const b of st.ships)b.alive=false;st.rounds.length=st.wrecks.length=st.chips.length=st.pending.length=st.statics.length=st.rocks.length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();g.__debris.setLifetime(30);};
  const blueprint=(two=false)=>{const parts=[{kind:'reactor',x:5,y:6,rotation:0},{kind:'bridge',x:11,y:6,rotation:0},{kind:'thruster',x:1,y:6,rotation:0},{kind:'battery',x:3,y:3,rotation:0},{kind:'ammo',x:13,y:2,rotation:3},{kind:'ventPanel',x:15,y:2,rotation:3},{kind:'maneuver',x:2,y:2,rotation:0},{kind:'sensor',x:10,y:3,rotation:0}];
   if(two)parts.push({kind:'reactor',x:5,y:10,rotation:0});const used=new Set();for(const p of parts){const z=C.size(p);for(let y=p.y;y<p.y+z.h;y++)for(let x=p.x;x<p.x+z.w;x++)used.add(x+':'+y);}
   for(let y=2;y<14;y++)for(let x=1;x<17;x++)if(!used.has(x+':'+y))parts.push({kind:'frame',x,y,rotation:0});
   return C.normalize({magic:'VF-SHIP',version:1,faction:'aegis',shipClass:'cruiser',name:'Hardening fixture',width:20,height:16,parts});};
  const deploy=async(bp=blueprint(),team=0,x=71000,y=42000)=>{const placed=await g.__shipyard.deploy(bp,team,1),b=t.state().ships.find(b=>b.id===placed.ids[0]);if(!b)throw Error('Hardening fixture deployment failed');hold(b,x,y);t.refreshSpatialIndex();return b;};
  const wound=(b,part,remaining,by=1,sourceId=999)=>{let attempts=0;
   while(b.alive&&attempts++<700){const r=b.catastrophe&&[...b.catastrophe.reactors,...b.catastrophe.magazines].find(r=>r.part===part),h=hull(b);if(!r||r.health<=remaining)break;
    let best=-1,index=-1;for(const i of r.indices)if(h.mat[i]&&h.hp[i]>best){best=h.hp[i];index=i;}if(index<0)break;
    const p=index%h.plane,q=t.hullWorld(b,p%h.nx+.5,Math.floor(p/h.nx)+.5);
    const scale=b.isWreck?b.d.hp/Math.max(1,b.model.totalHP):b.d.hp/b.model.totalHP;
    t.damageHull(b,q.x,q.y,Math.max(.001,scale)*20,1,0,'internal',by,{bypassShield:true,defer:true,sourceId,cause:'physical qualification hit'});t.flushDamage();if(!b.isWreck)t.refreshComponentShip(b,true);
   }return{attempts,health:b.catastrophe&&[...b.catastrophe.reactors,...b.catastrophe.magazines].find(r=>r.part===part)?.health};};
  const cutRow=(b,y)=>{const h=hull(b);for(let x=0;x<h.nx;x++){const q=t.hullWorld(b,x+.5,y+.5);t.damageHull(b,q.x,q.y,h.cs*.72,1,0,'cut',1,{bypassShield:true,defer:true,sourceId:999});}t.flushDamage();if(!b.isWreck)t.refreshComponentShip(b,true);t.refreshSpatialIndex();};
  const fragment=(b,predicate)=>{const h=hull(b),indices=[];for(let i=0;i<h.mat.length;i++){const p=i%h.plane;if(h.mat[i]&&predicate(p%h.nx,Math.floor(p/h.nx)))indices.push(i);}const f=t.makeFragment(b,indices,b.x,b.y,1);if(!f)throw Error('Physical fragment fixture is empty');return f;};
  const exactFuture=async(ticks,observedId)=>{const saved=copy(await v.capture());t.step(ticks);const control=JSON.stringify(await v.capture());await v.load(copy(saved));t.pause(true);const observed=t.state().ships.find(b=>b.id===observedId);t.step(ticks);return{equal:control===JSON.stringify(await v.capture()),ticks,bytes:control.length,...(observed?{events:g.__catastrophe.timeline(observed)}:{})};};

  // A dead actor can remain the physical source of a committed delayed wave.
  await start();let s=await deploy(),reactor=s.model.blueprint.parts.findIndex(p=>p.kind==='reactor');const woundDead=wound(s,reactor,.28),r=s.catastrophe.reactors.find(r=>r.part===reactor),sourceId=s.id;
  const target=await deploy(blueprint(),1,s.x+65,s.y),targetBefore=health(target),charge=r.charge;
  s.alive=false;t.__save.syncRoster(t.state().ships);t.refreshSpatialIndex();t.step(60);
  add('60-tick actor cleanup retains a dead source with an actual charged failure',t.state().ships.includes(s)&&!s.alive&&r.charge>0&&r.fuse>0&&cat.activeHazard(s),{sourceId,woundDead,charge,fuse:r.fuse,retained:t.state().ships.includes(s)});
  const deadSave=await exactFuture(120,sourceId),resumedTarget=t.state().ships.find(b=>b.id===target.id),deadEvents=deadSave.events||[];
  add('A retained dead source commits one wave and damages nearby physical hull',deadEvents.filter(e=>/reactor-(breach|meltdown)/.test(e.kind)).length===1&&health(resumedTarget)<targetBefore,{targetBefore,targetAfter:health(resumedTarget),events:deadEvents});
  add('Dead-source failure has an exact 120-tick portable continuation',deadSave.equal,deadSave);

  // Age the healthy physical section, then create a genuine failure before
  // the player lowers the live slider below its inherited debris age.
  await start();s=await deploy(blueprint(true));const secondary=s.model.blueprint.parts.findIndex(p=>p.kind==='reactor'&&p.y===10);cutRow(s,9);
  let section=t.state().wrecks.find(b=>b.source===s.id&&b.catastrophe?.reactors.some(r=>r.part===secondary&&r.charge>0));if(!section)throw Error('Secondary reactor did not detach');
  t.step(240);const aged=section.debrisAge,sectionDamage=wound(section,secondary,.28),sectionStore=section.catastrophe.reactors.find(r=>r.part===secondary);
  const slider=document.getElementById('debrisLifetime');slider.value='3';slider.dispatchEvent(new Event('input',{bubbles:true}));t.step(60);
  add('Live debris lifetime changes preserve an aged section’s active fuse',aged>3&&t.state().wrecks.includes(section)&&section.alive&&sectionStore.charge>0&&sectionStore.fuse>0&&section.life>0,{aged,sectionDamage,life:section.life,fuse:sectionStore.fuse,lifetime:t.state().debrisCleanup.seconds});
  const ledgerBefore=JSON.stringify(g.__living.ledger()),pendingBefore=cat.capture();document.getElementById('clearDebrisNow').click();
  const retired=!t.state().wrecks.includes(section)&&!section.alive&&!cat.activeHazard(section),retiredStores=[...section.catastrophe.reactors,...section.catastrophe.magazines,...section.catastrophe.engines];
  t.step(180);const pendingAfter=cat.capture();
  add('Explicit debris clear retires physical stores and pending contacts without casualties',retired&&retiredStores.every(r=>r.charge===0&&r.reserve===0&&r.fuse===0)&&!pendingAfter.queue.some(e=>e.body==='w:'+section.id)&&!pendingAfter.contacts.some(([k])=>k.split('|').includes('w:'+section.id))&&JSON.stringify(g.__living.ledger())===ledgerBefore&&!g.__catastrophe.timeline(section).some(e=>/reactor-(breach|meltdown)/.test(e.kind)),{retired,stores:retiredStores.map(r=>({kind:r.kind,charge:r.charge,reserve:r.reserve,fuse:r.fuse})),pendingBefore:pendingBefore.queue.length,pendingAfter:pendingAfter.queue.length});

  // Credit and physical collision identity have different namespaces. Damage
  // the real credited actor in the vent lane, including a native live shield.
  for(const mode of ['ship','wreck','ally-shield']){
   await start();s=await deploy();const credit=hold(t.spawn(mode==='ally-shield'?0:1,'cruiser',71400,42000,false)),ammo=s.model.blueprint.parts.findIndex(p=>p.kind==='ammo');
   let emitter=s;if(mode==='wreck'){const saved=await v.capture();t.__save.setScalars({...t.state(),seed:t.rngState(),id:saved.idNext,fractureSerial:credit.id-1});cutRow(s,5);emitter=t.state().wrecks.find(b=>b.source===s.id&&b.catastrophe?.magazines.some(r=>r.part===ammo));if(!emitter)throw Error('Magazine section did not detach');}
   const hit=wound(emitter,ammo,.28,credit.team,credit.id),beforeReserve=emitter.catastrophe.magazines.find(r=>r.part===ammo).reserve;
   let shots=[];for(let ticks=0;ticks<90&&!shots.length;ticks++){t.step(1);shots=t.state().rounds.filter(p=>p.kind==='catastrophe-shrapnel'&&p.source===emitter.id&&p.sourceKind===(emitter.isWreck?'wreck':'ship'));}
   if(!shots.length)throw Error('Actual magazine did not emit cookoff rounds: '+mode);
   const p=shots[Math.floor(shots.length/2)],speed=Math.hypot(p.vx,p.vy),dx=p.vx/speed,dy=p.vy/speed;hold(credit,p.x+dx*190,p.y+dy*190);
   if(mode!=='ally-shield'){credit.shield=credit.shieldCap=credit.shieldRegen=0;credit.shieldBanks=null;}else t.restoreShield(credit);
   const hp=health(credit),shield=credit.shield,shieldHits=t.state().combatStats.shieldHits,fields=shots.map(p=>({source:p.source,sourceKind:p.sourceKind,by:p.by,sourceId:p.sourceId,friendlyFire:p.friendlyFire}));t.refreshSpatialIndex();
   for(let i=0;i<60;i++){t.updateRounds();t.flushDamage();}
   const hpAfter=health(credit),shieldAfter=credit.shield;
   add('Cookoff '+mode+' preserves physical emitter identity and attacker credit',fields.every(p=>p.source===emitter.id&&p.sourceKind===(emitter.isWreck?'wreck':'ship')&&p.by===credit.team&&p.sourceId===credit.id&&p.friendlyFire)&&emitter.catastrophe.magazines.find(r=>r.part===ammo).reserve<beforeReserve&&(mode!=='wreck'||emitter.id===credit.id),{hit,fields,emitterId:emitter.id,creditId:credit.id});
   add('Real '+mode+' cookoff reaches the credited actor’s '+(mode==='ally-shield'?'working directional shield':'surviving hull'),mode==='ally-shield'?shield>0&&shieldAfter<shield&&t.state().combatStats.shieldHits>shieldHits:hpAfter<hp,{hp,hpAfter,shield,shieldAfter,shieldHitsBefore:shieldHits,shieldHitsAfter:t.state().combatStats.shieldHits});
  }

  // Both deaths are committed by actual material removal. A teammate's
  // structural loss is recorded once without manufacturing an enemy kill.
  await start();const ally=await deploy(blueprint(),0),enemy=await deploy(blueprint(),1,71600),credit=await deploy(blueprint(),0,72300);
  const counts=copy({kills:t.state().kills,collateral:t.state().collateralCounts}),ledgerStart=copy(g.__living.ledger());
  const remove=b=>{t.damageHull(b,b.x,b.y,b.r*3,1,0,'cut',0,{bypassShield:true,defer:true,sourceId:credit.id,cause:'physical collateral fixture'});t.flushDamage();};remove(ally);remove(enemy);
  const ledgerEnd=copy(g.__living.ledger()),afterCounts=copy({kills:t.state().kills,collateral:t.state().collateralCounts});
  add('Same-team material destruction counts collateral while enemy destruction counts kills',!ally.alive&&!enemy.alive&&afterCounts.collateral[0]===counts.collateral[0]+1&&afterCounts.kills[0]===counts.kills[0]+1&&ledgerEnd.events.length===ledgerStart.events.length+2,{counts,afterCounts,eventsBefore:ledgerStart.events.length,eventsAfter:ledgerEnd.events.length});
  const collateralFuture=await exactFuture(120);
  add('Collateral counters and casualty ledger continue exactly through a portable save',collateralFuture.equal,collateralFuture);

  // Real row cuts must partition the parent's current rigid motion; no
  // separation kick is permitted to create unpaired momentum in new battles.
  await start();s=await deploy(blueprint(true));s.angle=.37;s.vx=12;s.vy=-7;s.driveOmega=.15;s.impactSpin=.25;s.omega=.4;const initialMotion=motion(s);cutRow(s,9);
  const pieces=t.state().wrecks.filter(b=>b.source===s.id),partition=[s,...pieces];
  add('Actual hull fracture inherits live spin and velocity at each surviving mass center',pieces.length>0&&partition.every(b=>follows(b,initialMotion)),{initialMotion,pieces:partition.map(b=>({id:b.id,w:spin(b),vx:b.vx,vy:b.vy,com:center(b),mass:b.bodyMass}))});
  const expected=partition.reduce((a,b)=>{const c=center(b),vx=initialMotion.vx-initialMotion.w*(c.y-initialMotion.y),vy=initialMotion.vy+initialMotion.w*(c.x-initialMotion.x);return{x:a.x+b.bodyMass*vx,y:a.y+b.bodyMass*vy,l:a.l+b.bodyInertia*initialMotion.w+(c.x-71000)*b.bodyMass*vy-(c.y-42000)*b.bodyMass*vx};},{x:0,y:0,l:0}),actual=momentum(partition);
  add('Fracture partition adds no linear or angular momentum to its surviving material',near(actual.x,expected.x)&&near(actual.y,expected.y)&&near(actual.l,expected.l),{actual,expected});
  await start();s=await deploy();s.vx=13;s.vy=-4;s.driveOmega=.2;s.impactSpin=.17;s.omega=.37;
  section=fragment(s,(x,y)=>y>=10&&(x<=8||y<=11));section.w=.43;section.vx=17;section.vy=-9;section.angle=.21;const refractureMotion=motion(section),oldIds=new Set(t.state().wrecks.map(b=>b.id));cutRow(section,1);
  const descendants=t.state().wrecks.filter(b=>b.source===section.id&&!oldIds.has(b.id));
  add('Re-fracturing a rotating physical wreck preserves its live tangential motion',descendants.length>0&&[section,...descendants].every(b=>follows(b,refractureMotion)),{refractureMotion,pieces:[section,...descendants].map(b=>({id:b.id,w:b.w,vx:b.vx,vy:b.vy,com:center(b)}))});

  // An off-center static contact has an independently computed mass-center
  // lever. Calling the actual static-contact path also exercises its broadphase.
  await start();s=await deploy();section=fragment(s,(x,y)=>y>=10&&(x<=8||y<=11));section.angle=0;section.w=.16;section.vx=18;section.vy=0;
  const points=t.wreckProxy(section),maxX=Math.max(...points.map(p=>p.x)),tip=points.find(p=>p.x===maxX),rock={id:900001,x:section.x+maxX+7.7,y:section.y+tip.y,r:8};t.state().statics.push(rock);t.refreshSpatialIndex();
  const sat={depth:0,nx:0,ny:0},contact=t.SATContact.polygonCircle(points,rock.x-section.x,rock.y-section.y,rock.r+.35,sat),beforeStatic={vx:section.vx,vy:section.vy,w:section.w};
  let selected=points[0],far=-Infinity;for(const p of points){const q=p.x*sat.nx+p.y*sat.ny;if(q>far){far=q;selected=p;}}
  const rx=selected.x-section.comX,ry=selected.y-section.comY,cross=rx*sat.ny-ry*sat.nx,rel=(section.vx-section.w*ry)*sat.nx+(section.vy+section.w*rx)*sat.ny,J=-1.18*rel/(1/section.bodyMass+cross*cross/Math.max(.1,section.bodyInertia));
  const expectedStatic={vx:section.vx+sat.nx*J/section.bodyMass,vy:section.vy+sat.ny*J/section.bodyMass,w:Math.max(-2,Math.min(2,section.w+cross*J/section.bodyInertia))};t.wreckStaticContacts(section);
  add('Asymmetric wreck/static collision uses the actual mass-center torque and contact velocity',contact&&Math.hypot(section.comX,section.comY)>.1&&rel>0&&near(section.vx,expectedStatic.vx)&&near(section.vy,expectedStatic.vy)&&near(section.w,expectedStatic.w),{contact,sat,com:{x:section.comX,y:section.comY},before:beforeStatic,expected:expectedStatic,actual:{vx:section.vx,vy:section.vy,w:section.w}});

  // Contact impulses must conserve the pair's linear/angular momentum. A
  // low closing speed avoids material ejection and any angular speed clamps.
  await start();s=await deploy();section=fragment(s,(x,y)=>y>=10&&x<=8);const other=fragment(s,(x,y)=>y>=10&&x>=10);
  section.x=section.px=71000;section.y=section.py=42000;other.x=other.px=section.x+section.model.nx*section.model.cs*.5+other.model.nx*other.model.cs*.5-section.model.cs*.75;other.y=other.py=section.y+section.model.cs*.3;
  section.w=.01;other.w=-.02;section.vx=3;section.vy=.4;other.vx=-2;other.vy=-.3;t.refreshSpatialIndex();const beforeContact=momentum([section,other]),contacted=cat.collision(section,other),afterContact=momentum([section,other]);
  add('Real solid debris contact conserves linear and angular momentum',contacted&&near(beforeContact.x,afterContact.x)&&near(beforeContact.y,afterContact.y)&&near(beforeContact.l,afterContact.l),{contacted,before:beforeContact,after:afterContact});

  await start();s=await deploy();section=fragment(s,(x,y)=>y>=10&&x<=8);const sweptTarget=await deploy(blueprint(),1,71400);section.y=section.py=sweptTarget.y;section.px=sweptTarget.x-250;section.x=sweptTarget.x+250;section.vx=30000;section.vy=section.w=0;
  const sweptHp=health(sweptTarget),sweptSpeed=section.vx;t.refreshSpatialIndex();const sweptContact=cat.collision(section,sweptTarget);t.flushDamage();
  add('A fast debris sweep hits surviving material between non-overlapping endpoints',Math.hypot(section.px-sweptTarget.x,section.py-sweptTarget.y)>section.r+sweptTarget.r&&Math.hypot(section.x-sweptTarget.x,section.y-sweptTarget.y)>section.r+sweptTarget.r&&sweptContact&&section.vx<sweptSpeed&&health(sweptTarget)<sweptHp&&[section.vx,section.vy,section.w].every(Number.isFinite),{sweptContact,beforeSpeed:sweptSpeed,afterSpeed:section.vx,hpBefore:sweptHp,hpAfter:health(sweptTarget)});

  const projectileMomentum=(b,p,position={x:p.x,y:p.y},include=true)=>{const a=momentum([b]);if(include){a.x+=p.mass*p.vx;a.y+=p.mass*p.vy;a.l+=(position.x-71000)*p.mass*p.vy-(position.y-42000)*p.mass*p.vx;}return a;};
  for(const dy of [0,12]){
   await start();s=await deploy();const c=center(s),p=t.initRound({x:s.x-400,y:c.y+dy,px:s.x-400,py:c.y+dy,vx:600,vy:0,ivx:600,ivy:0,mass:.002,team:1,source:-999,damage:24,r:.5,kind:'rail',fuse:Infinity,age:0,maxAge:2,weapon:{shield:1,penetration:4,ricochet:false,shards:0}}),h=t.traceHullWide(s,p,s.x+400,p.y);
   if(!h)throw Error('Penetration fixture missed physical material');const point=t.hullWorld(s,h.x+.5,h.y+.5);p.x=point.x;p.y=point.y;const hp=health(s),before=projectileMomentum(s,p,point),retained=t.impactProjectile(p,s,h),after=projectileMomentum(s,p,point,retained);
   add('Actual '+(dy?'off-center':'central')+' penetration conserves projectile/body momentum and torque',retained&&p.lastVelocityReason==='armor penetration'&&health(s)<hp&&near(before.x,after.x)&&near(before.y,after.y)&&near(before.l,after.l)&&(dy===0||Math.abs(s.impactSpin)>0),{retained,point,dy,before,after,spin:s.impactSpin,velocity:p.vx,healthBefore:hp,healthAfter:health(s)});t.flushDamage();
  }
  for(const mode of ['partial','full']){
   await start();s=hold(t.spawn(0,'cruiser',71000,42000,false));t.restoreShield(s);if(mode==='partial'){for(const bank of s.shieldBanks)bank.energy=3;s.shield=12;}
   const p=t.initRound({x:s.x-s.shieldRx-2,y:s.y+8,px:s.x-s.shieldRx-2,py:s.y+8,vx:600,vy:0,ivx:600,ivy:0,mass:.02,team:1,source:-999,damage:24,r:.5,kind:'shell',fuse:Infinity,age:0,maxAge:2,weapon:{shield:1,penetration:0,ricochet:false,shards:0}}),before=projectileMomentum(s,p),hp=health(s),shield=s.shield;
   t.state().rounds.push(p);t.refreshSpatialIndex();t.updateRounds();const retained=t.state().rounds.includes(p),after=projectileMomentum(s,p,undefined,retained);
   add('Actual '+mode+' shield absorption conserves incoming round/body momentum',s.shield<shield&&health(s)===hp&&near(before.x,after.x)&&near(before.y,after.y)&&near(before.l,after.l)&&(mode==='partial'?retained&&p.vx<600&&p.lastVelocityReason==='shield absorption':!retained),{shieldBefore:shield,shieldAfter:s.shield,hpBefore:hp,hpAfter:health(s),retained,before,after,velocity:p.vx,reason:p.lastVelocityReason});
  }

  // Launch the real mounted cannon on a native design through the host's
  // normal weapon update. Movement/rotation must affect muzzle velocity,
  // while its reaction balances the initialized round's absolute momentum.
  await start();s=await deploy(C.preset('aegis','frigate',VF2Assets));const launchTarget=await deploy(blueprint(),1,71400),cannon=s.model.blueprint.parts.findIndex(p=>p.kind==='cannon');
  if(cannon<0)throw Error('Native Aegis fixture has no physical cannon');
  s.vx=13;s.vy=-4;s.driveOmega=.2;s.impactSpin=.15;s.omega=.35;s.target=launchTarget;
  for(let i=0;i<s.componentState.mounts.length;i++)if(s.componentState.mounts[i])s.componentState.mounts[i].cooldown=i===cannon?0:9999;
  const mount=s.componentState.mounts[cannon],pose=t.partPose(s,cannon),kit=C.weapons.cannon,speed=t.pacedShotSpeed(kit.speed,kit.kind),aim=t.aimVector(s,launchTarget,speed,pose.x,pose.y);mount.angle=aim.angle;mount.heat=0;
  const launchMotion=motion(s),beforeLaunch=momentum([s]),ammoBefore=s.catastrophe.magazines.reduce((n,r)=>n+r.reserve,0);t.refreshSpatialIndex();t.updateComponentWeapons();
  const launched=t.state().rounds.filter(p=>p.source===s.id),afterLaunch=momentum([s]);
  for(const p of launched){afterLaunch.x+=p.mass*p.vx;afterLaunch.y+=p.mass*p.vy;afterLaunch.l+=(p.x-71000)*p.mass*p.vy-(p.y-42000)*p.mass*p.vx;}
  add('A real moving/rotating mounted cannon conserves absolute launch momentum and torque',launched.length===1&&launched.every(p=>p.physical&&p.mass>0)&&s.catastrophe.magazines.reduce((n,r)=>n+r.reserve,0)<ammoBefore&&near(beforeLaunch.x,afterLaunch.x)&&near(beforeLaunch.y,afterLaunch.y)&&near(beforeLaunch.l,afterLaunch.l),{before:beforeLaunch,after:afterLaunch,ammoBefore,ammoAfter:s.catastrophe.magazines.reduce((n,r)=>n+r.reserve,0),rounds:launched.map(p=>({mass:p.mass,vx:p.vx,vy:p.vy,x:p.x,y:p.y}))});
  add('The actual cannon round inherits tangential velocity at its rotating muzzle',launched.length===1&&launched.every(p=>near(p.vx,Math.cos(mount.angle)*speed+launchMotion.vx-launchMotion.w*(p.y-launchMotion.y))&&near(p.vy,Math.sin(mount.angle)*speed+launchMotion.vy+launchMotion.w*(p.x-launchMotion.x))),{launchMotion,angle:mount.angle,speed,rounds:launched.map(p=>({vx:p.vx,vy:p.vy,x:p.x,y:p.y}))});

  for(const [faction,kind,count] of [['stormglass','stormseed',1],['inertial','tidalYoke',2]]){
   await start();s=await deploy(g.__shipyard.preset(faction,'frigate'));const target=await deploy(blueprint(),1,71400),part=s.model.blueprint.parts.findIndex(p=>p.kind===kind),kit=C.weapons[kind];if(part<0)throw Error('Missing real exotic launch mount '+kind);
   s.vx=13;s.vy=-4;s.driveOmega=.2;s.impactSpin=.15;s.omega=.35;target.vx=3;target.vy=-1;const beforeMotion=motion(s),before=momentum([s]),ammo=s.catastrophe.magazines.reduce((n,r)=>n+r.reserve,0);
   const fired=g.__exotic.fire({ship:s,partIndex:part,part:s.model.blueprint.parts[part],target,weapon:kit}),darts=t.state().rounds.filter(p=>p.source===s.id&&p.exotic),after=momentum([s]);
   for(const p of darts){after.x+=p.mass*p.vx;after.y+=p.mass*p.vy;after.l+=(p.x-71000)*p.mass*p.vy-(p.y-42000)*p.mass*p.vx;}
   add('Actual '+kind+' dart launch conserves absolute body/round momentum and torque',fired&&darts.length===count&&darts.every(p=>p.physical&&p.mass>0)&&s.catastrophe.magazines.reduce((n,r)=>n+r.reserve,0)===ammo-count&&near(before.x,after.x)&&near(before.y,after.y)&&near(before.l,after.l),{fired,ammoBefore:ammo,ammoAfter:s.catastrophe.magazines.reduce((n,r)=>n+r.reserve,0),before,after,darts:darts.map(p=>({mass:p.mass,x:p.x,y:p.y,vx:p.vx,vy:p.vy,pair:p.exotic.pair}))});
   add('Actual '+kind+' darts inherit the same live muzzle frame before volley recoil',darts.length===count&&darts.every(p=>near(Math.hypot(p.vx-beforeMotion.vx+beforeMotion.w*(p.y-beforeMotion.y),p.vy-beforeMotion.vy-beforeMotion.w*(p.x-beforeMotion.x)),kit.speed))&&(count===1||darts[0].exotic.pair>0&&darts.every(p=>p.exotic.pair===darts[0].exotic.pair)),{beforeMotion,speed:kit.speed,darts:darts.map(p=>({x:p.x,y:p.y,vx:p.vx,vy:p.vy,pair:p.exotic.pair}))});
  }

  // The historical branch must retain its original deliberate separation kick.
  await start(true);s=await deploy();s.vx=12;s.vy=-7;s.driveOmega=.15;s.impactSpin=.25;s.omega=.4;const legacyMotion=motion(s);section=fragment(s,(x,y)=>y>=10&&x<=8);const legacyRules=v.rules(),legacyExtras=t.__save.getExtra();
  add('Markerless battles retain the original fracture separation behavior',legacyRules.catastrophe===undefined&&legacyRules.exotics===undefined&&legacyExtras.catastrophe===undefined&&legacyExtras.exotics===undefined&&!follows(section,legacyMotion),{rules:legacyRules,velocity:{vx:section.vx,vy:section.vy,w:section.w},legacyMotion});
  add('Physical fixtures finish with finite host state',t.invariants().finite,t.invariants());return out;
 });for(const row of rows)record(row.name,row.pass,row.detail);
 evidence.backends=await readBackendStatus(page);record('No browser or console errors',errors.length===0,errors);completed=true;reporter.summary('VF-061 expansion hardening');
}catch(error){fatalError=String(error);throw error;
}finally{
 evidence.browser=await browser.version();evidence.sourceHashes=Object.fromEntries(['modular/js/03-main.js','modular/js/23-destruction-core.js','tools/regress_expansion_hardening.mjs'].map(file=>[file,crypto.createHash('sha256').update(fs.readFileSync(new URL('../'+file,import.meta.url))).digest('hex')]));
 evidence.result={completed,fatalError,fails:reporter.fails,skips:reporter.skips};fs.writeFileSync(path.join(directory,filename),JSON.stringify(evidence,null,2)+'\n');await browser.close();
}reporter.applyExit();
