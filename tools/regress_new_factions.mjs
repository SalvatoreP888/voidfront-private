// VF-061: authored fleets must fight through the actual installed-component
// firing path. Software Chromium is a functionality gate, never hardware FPS.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {launchBrowser,openAppPage,gotoApp,waitAppReady,selectComputeBackend,
  selectRenderBackend,readBackendStatus,resolveBaseUrl,createReporter} from './harness.mjs';
const keys=['stormglass','loom','inertial'];
const classes=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship'];
const {browser,args}=await launchBrowser(),{page,errors}=await openAppPage(browser),reporter=createReporter();
const directory=process.env.VF_EVIDENCE_DIR||'_scratch/vf061';fs.mkdirSync(directory,{recursive:true});
const name=process.env.VF_EVIDENCE_NAME||'new-factions.json';
if(!/^[\w-]+\.json$/.test(name))throw Error('Invalid evidence name');
const evidence={label:'Software Chromium CPU/Canvas, actual VF-061 component fleets and weapon physics',args,
  url:new URL(process.env.VF_APP_PATH||'',resolveBaseUrl()).href,checks:[],rows:[],screens:[],errors};
const record=(name,pass,detail)=>{reporter.check(name,pass,JSON.stringify(detail));evidence.checks.push({name,pass,detail});};
const screenshot=async label=>{const file=path.join(directory,name.replace(/\.json$/,'')+'-'+label+'.png');await page.screenshot({path:file});evidence.screens.push(file);};
let fatalError=null,completed=false;
try{
 await page.setViewport({width:1440,height:900});await gotoApp(page,evidence.url);await waitAppReady(page);
 await selectComputeBackend(page,'cpu');await selectRenderBackend(page,'canvas');await page.evaluate(()=>vf().__test.pause(true));
 const options=await page.evaluate(()=>['humanFaction','enemyFaction'].map(id=>[...document.getElementById(id).options].map(o=>o.value)));
 record('All three new factions can be selected on either side',options.every(list=>keys.every(key=>list.includes(key))),options);
 const legal=await page.evaluate(({keys,classes})=>keys.map(key=>({key,classes:vf().__v3.factions().find(f=>f.key===key)?.classes,
  designs:classes.map(type=>{const bp=vf().__shipyard.preset(key,type),a=VFComponents.analyze(bp);return{type,name:bp.name,id:bp.id,valid:vf().__shipyard.validate(bp).valid,connected:a.connected,power:a.power,parts:bp.parts.length,faction:bp.faction};})})),{keys,classes});
 for(const row of legal){
  record(row.key+': exactly eight connected, editable, distinctly named designs',row.classes?.length===8&&classes.every(c=>row.classes.includes(c))&&new Set(row.designs.map(r=>r.id)).size===8&&new Set(row.designs.map(r=>r.name)).size===8&&row.designs.every(r=>r.valid&&r.connected&&r.parts>0&&r.faction===row.key),row);
 }
 for(const team of [0,1])for(const key of keys){
  const row=await page.evaluate(async({key,team,classes})=>{
   const g=vf(),t=g.__test,v=g.__v3,C=VFComponents;
   await v.start({...v.configuration(),defender:team?'aegis':key,attacker:team?key:'aegis',seed:61061,
    production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,
    rules:{...v.defaultRules(),catastrophe:'catastrophe-v1',exotics:'exotic-v1'}});t.pause(true);
   const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.chips.length=st.pending.length=0;
   t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
   const actors=[];
   for(let i=0;i<classes.length;i++){
    const type=classes[i],s=t.spawn(team,type,71000,32000+i*1600,false),target=t.spawn(1-team,'battleship',71750,32000+i*1600,false);
    if(!s||!target)throw Error('Missing authored design '+key+'/'+type+' team '+team);
    s.x=71000;s.y=32000+i*1600;target.x=s.x+(team?-1:1)*(s.r+target.r+220);target.y=s.y;
    for(const a of[s,target]){a.px=a.x;a.py=a.y;a.angle=a.turret=a.team?Math.PI:0;a.warp=0;a.homeStart=null;a.departAt=0;a.order={kind:'hold',x:a.x,y:a.y};a.scan=999;a.aiNext=9999;a.launch=9999;}
    target.target=null;target.reload=9999;target.arsenal=target.extraArsenal=target.interceptor=null;
    target.shield=target.shieldCap=target.shieldRegen=0;target.shieldBanks=null;
    s.target=target;s.reload=0;actors.push({s,target,initialHP:target.hp,initialMass:target.bodyMass,initialCells:(target.vox||target.model).count});
   }
   t.__save.setScalars({...t.state(),id:Math.max(...t.state().ships.map(s=>s.id))+1,seed:t.rngState(),labMode:false});t.refreshSpatialIndex();
   for(let i=0;i<12;i++)t.step(60);
   const result=actors.map(({s,target,initialHP,initialCells})=>({type:s.type,id:s.id,name:s.model.blueprint.name,
    faction:s.factionKey,blueprintFaction:s.model.blueprint.faction,custom:s.componentCustom===true,
    cells:s.model.count,shots:s.componentState.shots,minimumHealth:Math.min(...s.componentState.health),
    installedWeapons:s.model.blueprint.parts.filter(p=>C.weapons[p.kind]).map(p=>p.kind),power:s.componentState.output.power,
    targetHP:target.hp,initialHP,targetCells:(target.vox||target.model).count,initialCells,
    targetMoved:Math.hypot(target.vx,target.vy)+Math.abs(target.omega||0),alive:s.alive}));
   return{key,team,actors:result,finite:t.invariants().finite,roster:t.rosterAudit().mismatches,
    rules:v.configuration().rules,diagnostic:g.__exotic.diagnostic(),state:g.__exotic.state()};
  },{key,team,classes});evidence.rows.push(row);
  for(const a of row.actors){
   record(`${key}/${a.type} team ${team}: native authored hull fires its supported installed mounts`,a.faction===key&&a.blueprintFaction===key&&!a.custom&&a.cells>0&&a.shots>0,a);
  }
  record(`${key} team ${team}: real ordered combat stays finite and keeps exact rosters`,row.finite&&row.roster.length===0,row.roster);
  record(`${key} team ${team}: expansion rules remain recorded`,row.rules.catastrophe==='catastrophe-v1'&&row.rules.exotics==='exotic-v1',row.rules);
 }
 for(const key of keys){
  const mirror=await page.evaluate(async key=>{
   const g=vf(),t=g.__test,v=g.__v3;await v.start({...v.configuration(),defender:key,attacker:key,seed:61063,
    production:true,reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,
    rules:{...v.defaultRules(),catastrophe:'catastrophe-v1',exotics:'exotic-v1'}});t.pause(true);
   const st=t.state();for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.chips.length=st.pending.length=0;t.__save.syncRoster(st.ships);
   const parents=[t.spawn(0,'carrier',68000,42000,false),t.spawn(1,'carrier',74000,42000,false)];
   for(const s of parents){s.warp=0;s.homeStart=null;s.departAt=0;s.launch=0;s.target=null;s.reload=s.scan=s.aiNext=9999;s.order={kind:'hold',x:s.x,y:s.y};}
   t.refreshSpatialIndex();t.step(120);return{key,finite:t.invariants().finite,parents:parents.map(s=>({id:s.id,team:s.team,
    children:st.ships.filter(c=>c.escortId===s.id).map(c=>({team:c.team,faction:c.factionKey,type:c.type,blueprint:c.model.blueprint.id})),
    expected:g.__shipyard.preset(key,'fighter').id})),roster:t.rosterAudit().mismatches};
  },key);evidence.rows.push(mirror);
  record(key+': mirrored native carriers launch their authored fighter on both teams',mirror.finite&&mirror.roster.length===0&&mirror.parents.every(s=>s.children.length>0&&s.children.every(c=>c.team===s.team&&c.faction===key&&c.type==='fighter'&&c.blueprint===s.expected)),mirror);
 }
 const mechanics=await page.evaluate(async()=>{
  const g=vf(),t=g.__test,v=g.__v3,C=VFComponents,out=[],add=(name,pass,detail)=>out.push({name,pass:!!pass,detail}),copy=x=>JSON.parse(JSON.stringify(x));
  const start=async()=>{await v.start({...v.configuration(),defender:'aegis',attacker:'aegis',seed:61062,production:false,
   reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,
   rules:{...v.defaultRules(),catastrophe:'catastrophe-v1',exotics:'exotic-v1'}});t.pause(true);const st=t.state();
   for(const s of st.ships)s.alive=false;st.rounds.length=st.wrecks.length=st.chips.length=st.pending.length=0;st.statics.length=st.rocks.length=0;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();};
  const design=(weapons=[],shield=false)=>{
   const parts=[{kind:'reactor',x:5,y:9,rotation:0},{kind:'reactor',x:8,y:9,rotation:0},{kind:'reactor',x:11,y:9,rotation:0},
    {kind:'reactor',x:14,y:9,rotation:0},{kind:'bridge',x:18,y:9,rotation:0},{kind:'battery',x:5,y:5,rotation:0},
    {kind:'thruster',x:1,y:9,rotation:0},{kind:'ammo',x:23,y:9,rotation:0},{kind:'maneuver',x:2,y:4,rotation:0},{kind:'sensor',x:18,y:5,rotation:0}];
   weapons.forEach((kind,i)=>parts.push({kind,x:26,y:4+i*5,rotation:0}));if(shield)parts.push({kind:'shield',x:22,y:14,rotation:0});
   const used=new Set();for(const p of parts){const size=C.size(p);for(let y=p.y;y<p.y+size.h;y++)for(let x=p.x;x<p.x+size.w;x++)used.add(x+':'+y);}
   for(let y=2;y<20;y++)for(let x=1;x<31;x++)if(!used.has(x+':'+y))parts.push({kind:'frame',x,y,rotation:0});
   return C.normalize({magic:'VF-SHIP',version:1,name:'Mixed catalogue physics fixture',faction:'aegis',shipClass:'cruiser',width:32,height:22,parts});
  };
  const create=async(bp,team=0,x=71000,y=42000)=>{const placed=await g.__shipyard.deploy(bp,team,1),s=t.state().ships.find(q=>q.id===placed.ids[0]);if(!s)throw Error('Weapon fixture failed to deploy');
   s.x=s.px=x;s.y=s.py=y;s.systemId=1;s.angle=s.turret=team?Math.PI:0;s.vx=s.vy=s.omega=s.impactSpin=0;s.warp=0;s.homeStart=null;s.departAt=0;s.target=null;s.scan=s.reload=s.aiNext=s.launch=9999;s.order={kind:'hold',x,y};
   for(const m of s.componentState.mounts)if(m){m.targetId=0;m.scanTick=Number.MAX_SAFE_INTEGER;}
   t.refreshSpatialIndex();return s;};
  const fire=(s,kind,target)=>{const index=s.model.blueprint.parts.findIndex(p=>p.kind===kind);if(index<0)throw Error('Missing real mount '+kind);return g.__exotic.fire({ship:s,partIndex:index,part:s.model.blueprint.parts[index],target,weapon:C.weapons[kind]});};
  const destroyCell=(s,cell)=>{const h=s.vox||s.model,p=cell%h.plane,q=t.hullWorld(s,p%h.nx+.5,Math.floor(p/h.nx)+.5);t.damageHull(s,q.x,q.y,h.cs*.72,1,0,'cut',1-s.team,{bypassShield:true,defer:true});t.flushDamage();t.refreshComponentShip(s,true);t.refreshSpatialIndex();};
  const health=s=>(s.vox||s.model).hp.reduce((n,h)=>n+h,0);
  const continuation=async label=>{const archive=copy(await v.capture());t.step(120);const control=JSON.stringify(await v.capture());await v.load(copy(archive));t.pause(true);t.step(120);const resumed=JSON.stringify(await v.capture());add(label,control===resumed,{controlBytes:control.length,resumedBytes:resumed.length});await v.load(copy(archive));t.pause(true);};
  await start();let source=await create(design(['arcFork'])),first=await create(g.__shipyard.preset('aegis','fighter'),1,71400,42000),second=await create(g.__shipyard.preset('aegis','fighter'),1,71400,42065);
  const initial=[health(first),health(second)],power=source.componentState.energy,fired=fire(source,'arcFork',first),arc=g.__exotic.diagnostic();t.flushDamage();
  add('Arc-Fork spends power and damages distinct physical contacts in one finite discharge',fired&&arc.arcs===1&&arc.arcContacts>=2&&arc.arcContacts<=4&&source.componentState.energy<power&&health(first)<initial[0]&&health(second)<initial[1],{fired,arc,initial,after:[health(first),health(second)]});
  await start();source=await create(design(['arcFork']));first=await create(design(),1,71400,42000);second=await create(design(),1,71400,42700);const spacedHealth=health(second);fire(source,'arcFork',first);t.flushDamage();
  add('Spacing prevents lightning from jumping to an out-of-range vessel',g.__exotic.diagnostic().arcContacts===1&&health(second)===spacedHealth,g.__exotic.diagnostic());
  await start();source=await create(design(['stormseed']));first=await create(design(),1,71400,42000);const ammo=source.catastrophe.magazines.reduce((n,r)=>n+r.reserve,0);const seedFired=fire(source,'stormseed',first);t.step(120);let seeds=g.__exotic.state().anchors.filter(a=>a.kind==='seed');
  add('Stormseed is a real interceptable round that spends ammo and attaches to hit material',seedFired&&seeds.length===1&&seeds[0].bodyId===first.id&&(first.vox||first.model).mat[seeds[0].cell]>0&&source.catastrophe.magazines.reduce((n,r)=>n+r.reserve,0)===ammo-1,{seeds,diagnostic:g.__exotic.diagnostic()});
  const seedHealth=health(first);t.step(840);add('A seed expires without becoming a free repeating damage source',g.__exotic.state().anchors.length===0&&health(first)===seedHealth,g.__exotic.diagnostic());
  await start();source=await create(design(['stormseed']));first=await create(design([],true),1,71400,42000);fire(source,'stormseed',first);t.step(120);
  add('A working shield absorbs a seed before it can attach underneath',g.__exotic.state().anchors.length===0&&g.__exotic.diagnostic().blocked>0,{diagnostic:g.__exotic.diagnostic(),shield:first.shield});
  await start();source=await create(design(['stormseed','coronaCage']));first=await create(design(),1,71400,42000);
  fire(source,'stormseed',first);t.step(120);fire(source,'stormseed',first);t.step(120);const seeded=g.__exotic.state().anchors.filter(a=>a.kind==='seed'),coronaHealth=health(first),coronaFired=fire(source,'coronaCage',first),circuit=g.__exotic.state().links.find(l=>l.kind==='corona');
  add('Corona Cage requires two distinct live conducting anchors and a real connected path',seeded.length>=2&&new Set(seeded.map(a=>a.cell)).size>=2&&coronaFired&&!!circuit,{seeded,circuit});
  if(circuit){await continuation('An active seed circuit preserves the complete 120-tick save continuation');t.step(90);add('A charged Corona circuit delivers bounded local material damage once',g.__exotic.diagnostic().circuits>0&&health(t.state().ships.find(s=>s.id===first.id))<coronaHealth&&g.__exotic.state().links.every(l=>l.kind!=='corona'),g.__exotic.diagnostic());}
  await start();source=await create(design(['stormseed','coronaCage']));first=await create(design(),1,71400,42000);fire(source,'stormseed',first);t.step(120);fire(source,'stormseed',first);t.step(120);fire(source,'coronaCage',first);const anchor=g.__exotic.state().anchors.find(a=>a.kind==='seed');if(!anchor)throw Error('Circuit counterplay has no live anchor');destroyCell(first,anchor.cell);const brokenHealth=health(first);t.step(90);
  add('Destroying a conducting anchor cancels the charged circuit',g.__exotic.diagnostic().circuits===0&&g.__exotic.state().links.every(l=>l.kind!=='corona')&&health(first)===brokenHealth,g.__exotic.diagnostic());
  await start();source=await create(design(['keelhook']));first=await create(design(),1,71400,42035);const hookAmmo=source.catastrophe.magazines[0].reserve;fire(source,'keelhook',first);t.step(90);const tether=g.__exotic.state().links.find(l=>l.kind==='tether');
  add('Keelhook attaches a physical cable that pulls both real hulls',!!tether&&g.__exotic.diagnostic().tensions>0&&source.catastrophe.magazines[0].reserve===hookAmmo-1&&Math.hypot(source.vx,source.vy)>0&&Math.hypot(first.vx,first.vy)>0,{tether,diagnostic:g.__exotic.diagnostic(),velocities:[[source.vx,source.vy],[first.vx,first.vy]]});
  if(tether){await continuation('An active tensioned cable preserves exact 120-tick portable continuation');const liveTarget=t.state().ships.find(s=>s.id===first.id),hook=g.__exotic.state().anchors.find(a=>a.kind==='hook');destroyCell(liveTarget,hook.cell);t.step(2);add('Cutting the real hook plate removes its cable and future tension',g.__exotic.state().links.length===0&&g.__exotic.state().anchors.every(a=>a.kind!=='hook'),g.__exotic.diagnostic());}
  await start();source=await create(design(['vectorBrake']));first=await create(design(),1,71400,42035);first.vx=100;first.vy=0;const momentum=source.bodyMass*source.vx+first.bodyMass*first.vx,velocity=first.vx;const brakeFired=fire(source,'vectorBrake',first),afterMomentum=source.bodyMass*source.vx+first.bodyMass*first.vx;
  add('Vector Brake applies mass-dependent opposing point impulse and host reaction',brakeFired&&first.vx<velocity&&source.vx>0&&Math.abs(afterMomentum-momentum)<1e-6&&Math.abs(first.impactSpin||0)>0,{velocity,after:first.vx,momentum,afterMomentum,spin:first.impactSpin,diagnostic:g.__exotic.diagnostic()});
  await start();source=await create(design(['vectorBrake']));first=await create(design([],true),1,71400,42035);first.vx=100;const protectedVelocity=first.vx;fire(source,'vectorBrake',first);
  add('A working shield prevents Vector Brake from changing hull momentum',first.vx===protectedVelocity&&g.__exotic.diagnostic().brakes===0&&g.__exotic.diagnostic().blocked>0,g.__exotic.diagnostic());
  await start();source=await create(design(['crossStitch']));first=await create(design(),1,71400,41880);second=await create(design(),1,71400,42120);
  const stitchFired=fire(source,'crossStitch',first);t.step(120);let stitch=g.__exotic.state().links.find(l=>l.kind==='stitch'),cutBefore=g.__exotic.diagnostic().cuts;
  add('Cross-Stitch establishes a finite visible filament between physical anchors',stitchFired&&!!stitch&&g.__exotic.state().anchors.filter(a=>a.kind==='stitch').length===2&&cutBefore===0,{stitch,diagnostic:g.__exotic.diagnostic()});
  if(stitch){
   const data=g.__exotic.controller().renderData().links.find(l=>l.id===stitch.id),a=data.points[0],b=data.points[1],middle={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
   const crosser=t.spawn(1,'fighter',70000,45000,false);crosser.x=crosser.px=middle.x-170;crosser.y=crosser.py=middle.y;crosser.angle=crosser.turret=0;crosser.vx=18000;crosser.vy=0;crosser.homeStart=null;crosser.departAt=0;crosser.target=null;crosser.scan=crosser.reload=crosser.aiNext=9999;crosser.order={kind:'hold',x:crosser.x,y:crosser.y};crosser.shield=crosser.shieldCap=0;crosser.shieldBanks=null;
   const crossHealth=health(crosser);t.refreshSpatialIndex();t.step(1);
   add('A fast hull crossing the swept filament receives damage at actual material',g.__exotic.diagnostic().cuts>cutBefore&&health(crosser)<crossHealth,{before:crossHealth,after:health(crosser),diagnostic:g.__exotic.diagnostic(),position:[crosser.x,crosser.y],middle});
   const anchor=g.__exotic.state().anchors.find(q=>q.id===stitch.a),body=t.state().ships.find(q=>q.id===anchor.bodyId);destroyCell(body,anchor.cell);t.step(2);
   add('Severing a filament endpoint stops its cutting link',g.__exotic.state().links.every(l=>l.kind!=='stitch'),g.__exotic.diagnostic());
  }
  const neckDesign=()=>{
   const parts=[{kind:'reactor',x:5,y:9,rotation:0},{kind:'bridge',x:13,y:6,rotation:0},{kind:'thruster',x:1,y:9,rotation:0},
    {kind:'thruster',x:27,y:9,rotation:0},{kind:'sensor',x:11,y:4,rotation:0},{kind:'maneuver',x:2,y:4,rotation:0}];
   const used=new Set();for(const p of parts){const size=C.size(p);for(let y=p.y;y<p.y+size.h;y++)for(let x=p.x;x<p.x+size.w;x++)used.add(x+':'+y);}
   for(let y=4;y<18;y++)for(let x=1;x<30;x++)if((x<=17||x>=25&&y>=7&&y<=13||x>=18&&x<=24&&y===10)&&!used.has(x+':'+y))parts.push({kind:'frame',x,y,rotation:0});
   return C.normalize({magic:'VF-SHIP',version:1,name:'Actual narrow-neck engine pod',faction:'aegis',shipClass:'cruiser',width:32,height:22,parts});
  };
  const weakenNeck=s=>{const p=s.model.blueprint.parts.findIndex(q=>q.kind==='frame'&&q.x===21&&q.y===10),q=t.hullWorld(s,21.5,10.5);let n=0;
   while(s.alive&&s.componentState.health[p]>.025&&n++<700){t.damageHull(s,q.x,q.y,Math.max(.001,s.d.hp/s.model.totalHP)*4,1,0,'internal',0,{bypassShield:true,defer:true});t.flushDamage();t.refreshComponentShip(s,true);}return{part:p,health:s.componentState.health[p],attempts:n};};
  const ripcordRows=[];
  for(const weak of[false,true]){
   await start();source=await create(design(['keelhook','ripcord']),0,71400,42000);first=await create(neckDesign(),1,71000,42000);first.angle=first.turret=0;
   const weakness=weak?weakenNeck(first):null,initialMass=first.bodyMass,initialCells=(first.vox||first.model).count;
   fire(source,'keelhook',first);t.step(90);const attached=g.__exotic.state().anchors.find(a=>a.kind==='hook'),ripFired=fire(source,'ripcord',first);let detached=null;
   for(let i=0;i<60;i++){t.step(6);const fragments=t.state().wrecks.filter(w=>w.source===first.id);if(fragments.length&&!detached)detached={at:t.state().sim,remaining:(first.vox||first.model).count,fragmentCells:fragments.reduce((n,w)=>n+w.model.count,0),fragmentMass:fragments.reduce((n,w)=>n+w.bodyMass,0),fragments:fragments.length,ids:fragments.map(w=>w.id)};}
   ripcordRows.push({weak,weakness,attached,ripFired,initialMass,initialCells,remaining:(first.vox||first.model).count,detached,diagnostic:g.__exotic.diagnostic()});
  }
  add('Ripcord loads real weak support cells and detaches the connected engine pod',ripcordRows[1].attached&&ripcordRows[1].ripFired&&ripcordRows[1].detached?.fragments>0&&ripcordRows[1].detached.remaining+ripcordRows[1].detached.fragmentCells<=ripcordRows[1].initialCells&&ripcordRows[1].detached.fragmentMass>0,ripcordRows[1]);
  add('An intact support neck resists the same finite Ripcord attack',ripcordRows[0].attached&&ripcordRows[0].ripFired&&ripcordRows[0].detached===null,ripcordRows[0]);
  await start();source=await create(design(['tidalYoke']));first=await create(design(),1,71400,42000);const yokeHealth=health(first),yokeAmmo=source.catastrophe.magazines[0].reserve;fire(source,'tidalYoke',first);t.step(120);let yoke=g.__exotic.state().links.find(l=>l.kind==='tidal');
  add('Tidal Yoke plants two tags and loads their actual connected material',!!yoke&&g.__exotic.state().anchors.filter(a=>a.kind==='tag').length===2&&g.__exotic.diagnostic().yokes>0&&health(first)<yokeHealth&&source.catastrophe.magazines[0].reserve===yokeAmmo-2,{yoke,diagnostic:g.__exotic.diagnostic(),health:[yokeHealth,health(first)]});
  if(yoke){const anchor=g.__exotic.state().anchors.find(a=>a.id===yoke.a);destroyCell(first,anchor.cell);const heldHealth=health(first);t.step(90);add('Destroying one mass tag stops paired loading and further hull damage',g.__exotic.state().links.every(l=>l.kind!=='tidal')&&health(first)===heldHealth,g.__exotic.diagnostic());}
  await start();source=await create(design(['periapsis']));first=await create(design(),1,71900,42000);const donor=await create(neckDesign(),1,71600,42500);donor.angle=donor.turret=0;const cut=t.hullWorld(donor,21.5,10.5);t.damageHull(donor,cut.x,cut.y,(donor.vox||donor.model).cs*.72,1,0,'cut',0,{bypassShield:true,defer:true});t.flushDamage();t.refreshComponentShip(donor,true);
  let payload=t.state().wrecks.find(w=>w.source===donor.id);if(!payload)throw Error('Cradle fixture has no physically severed engine pod');
  const mount=source.model.blueprint.parts.findIndex(p=>p.kind==='periapsis'),pose=t.partPose(source,mount);payload.x=payload.px=pose.x+source.r+payload.r+16;payload.y=payload.py=pose.y;payload.vx=payload.vy=payload.w=0;t.refreshSpatialIndex();
  const payloadId=payload.id,payloadMass=payload.bodyMass,payloadCells=payload.model.count,bodies=t.state().wrecks.length;const captured=fire(source,'periapsis',first),claim=g.__exotic.state().claims.find(c=>c.bodyId===payloadId);
  add('Periapsis captures one existing physical wreck without duplicating material',captured&&!!claim&&g.__exotic.state().claims.length===1&&t.state().wrecks.length===bodies,{claim,payloadId,payloadMass,payloadCells,bodies});
  if(claim){await continuation('A controlled wreck charge preserves exact 120-tick save continuation');t.step(120);payload=t.state().wrecks.find(w=>w.id===payloadId);
   add('The cradle launches that same body with inherited mass and physical velocity',!!payload&&payload.bodyMass===payloadMass&&payload.model.count===payloadCells&&Math.hypot(payload.vx,payload.vy)>10&&g.__exotic.diagnostic().releases>0&&g.__exotic.state().claims.length===0,{payloadId,mass:payload?.bodyMass,cells:payload?.model.count,velocity:[payload?.vx,payload?.vy],diagnostic:g.__exotic.diagnostic()});}
  await start();source=await create(design(['periapsis']));first=await create(design(),1,71400,42000);const noDebrisPower=source.componentState.energy;const emptyCradle=fire(source,'periapsis',first);
  add('A debris-poor battlefield cannot supply phantom cradle ammunition',!emptyCradle&&source.componentState.energy===noDebrisPower&&g.__exotic.state().claims.length===0,g.__exotic.diagnostic());
  window.__vf061ExoticFixture={start,design,create,fire,destroyCell,health,continuation};return out;
 });for(const row of mechanics)record(row.name,row.pass,row.detail);
 // Loading historical rules stays exact until the player explicitly deploys
 // or starts a design that needs the new arsenal. Exercise the automatic
 // installed-mount firing path, rather than calling the controller directly.
 const legacyActivation=await page.evaluate(async()=>{
  const g=vf(),t=g.__test,v=g.__v3,C=VFComponents,F=VFCustomFactions,fixture=window.__vf061ExoticFixture,
   out=[],add=(name,pass,detail)=>out.push({name,pass:!!pass,detail}),copy=x=>JSON.parse(JSON.stringify(x));
  const legacyRules={...v.defaultRules()};delete legacyRules.catastrophe;delete legacyRules.exotics;
  const legacyConfig={...v.configuration(),defender:'aegis',attacker:'aegis',seed:61065,production:false,
   reinforceDefender:false,reinforceAttacker:false,customFactions:[],scene:undefined,rules:legacyRules};
  await v.start(legacyConfig);t.pause(true);
  const empty=t.state();for(const s of empty.ships)s.alive=false;
  empty.rounds.length=empty.wrecks.length=empty.chips.length=empty.pending.length=0;
  empty.statics.length=empty.rocks.length=0;t.__save.syncRoster(empty.ships);t.refreshSpatialIndex();
  let target=await fixture.create(fixture.design(),1,71400,42000);
  const targetId=target.id,archive=copy(await v.capture()),initialRules=v.configuration().rules;
  add('A historical setup without expansion markers keeps both rules disabled',
   initialRules.exotics===undefined&&initialRules.catastrophe===undefined&&archive.globals.extras.exotics===undefined&&archive.globals.extras.catastrophe===undefined,
   {rules:initialRules,extrasMarkers:{exotics:archive.globals.extras.exotics,catastrophe:archive.globals.extras.catastrophe}});
  await v.load(copy(archive));t.pause(true);t.step(12);
  const loadedRules=v.configuration().rules;
  add('Ordinary loading and ticking a markerless battle never silently enables the exotic arsenal',
   loadedRules.exotics===undefined&&loadedRules.catastrophe===undefined&&g.__exotic.diagnostic().shots===0,
   {rules:loadedRules,diagnostic:g.__exotic.diagnostic()});
  const source=await fixture.create(fixture.design(['arcFork']),0,71000,42000);
  target=t.state().ships.find(s=>s.id===targetId);if(!target)throw Error('The ordinary historical load lost its target');
  const enablePair=(s,target)=>{
   for(const [a,x,team]of [[s,71000,0],[target,71400,1]]){a.x=a.px=x;a.y=a.py=42000;a.systemId=1;a.angle=a.turret=team?Math.PI:0;a.vx=a.vy=a.omega=a.impactSpin=0;a.warp=0;a.homeStart=null;a.departAt=0;a.scan=a.reload=a.aiNext=a.launch=9999;a.order={kind:'hold',x:a.x,y:a.y};a.arsenal=a.extraArsenal=a.interceptor=null;a.shield=a.shieldCap=a.shieldRegen=0;a.shieldBanks=null;}
   target.target=null;s.target=target;for(const m of s.componentState.mounts)if(m){m.targetId=target.id;m.scanTick=0;}t.refreshSpatialIndex();
  };
  const deploymentRules=v.configuration().rules;
  add('Explicitly deploying a mixed exotic blueprint enables its saved arsenal marker while retaining historical destruction rules',
   deploymentRules.exotics==='exotic-v1'&&deploymentRules.catastrophe===undefined,
   {rules:deploymentRules,blueprint:source.model.blueprint.id,installed:source.model.blueprint.parts.filter(p=>C.weapons[p.kind]).map(p=>p.kind)});
  enablePair(source,target);const before=fixture.health(target);t.step(120);
  const deployedArchive=await v.capture(),after=fixture.health(target),deploymentDiagnostic=g.__exotic.diagnostic();
  add('The new mount deployed into a historical battle fires automatically and damages actual target material',
   source.componentState.shots>0&&deploymentDiagnostic.arcs>0&&after<before&&deployedArchive.globals.extras.exotics==='exotic-v1'&&deployedArchive.globals.extras.exoticState.mounts.some(m=>m.ownerId===source.id)&&t.invariants().finite,
   {before,after,shots:source.componentState.shots,diagnostic:deploymentDiagnostic,marker:deployedArchive.globals.extras.exotics});
  await v.load(copy(archive));t.pause(true);
  add('Reloading the untouched historical archive restores its original disabled arsenal',
   v.configuration().rules.exotics===undefined&&g.__exotic.diagnostic().shots===0,
   {rules:v.configuration().rules,diagnostic:g.__exotic.diagnostic()});
  const faction=F.blank('Historical setup custom lightning fleet');faction.roster=[{id:'lightning',count:1,production:false,role:'Arc escort',blueprint:fixture.design(['arcFork'])}];
  const checked=F.validate(faction,C),customSource=checked.roster[0].blueprint,customTarget=fixture.design();
  await v.start({...legacyConfig,defender:checked.id,customFactions:[checked],
   scene:{version:1,formation:'line',distance:850,teams:[[{blueprint:customSource,count:1}],[{blueprint:customTarget,count:1}]]}});t.pause(true);
  const customRules=v.configuration().rules,actors=t.state().ships.filter(s=>s.alive),ship=actors.find(s=>s.team===0),foe=actors.find(s=>s.team===1);
  if(!ship||!foe)throw Error('The custom legacy setup did not deploy its two authored designs');
  t.state().statics.length=t.state().rocks.length=0;enablePair(ship,foe);const customBefore=fixture.health(foe);t.step(120);
  const customAfter=fixture.health(foe),customArchive=await v.capture(),customDiagnostic=g.__exotic.diagnostic();
  add('Explicit START of a custom exotic roster under historical setup rules enables real firing and portable arsenal state',
   customRules.exotics==='exotic-v1'&&customRules.catastrophe===undefined&&ship.factionKey===checked.id&&ship.model.blueprint.id===customSource.id&&ship.componentState.shots>0&&customDiagnostic.arcs>0&&customAfter<customBefore&&customArchive.globals.extras.exotics==='exotic-v1'&&t.invariants().finite&&t.rosterAudit().mismatches.length===0,
   {rules:customRules,faction:checked.id,before:customBefore,after:customAfter,shots:ship.componentState.shots,diagnostic:customDiagnostic,marker:customArchive.globals.extras.exotics});
  return out;
 });for(const row of legacyActivation)record(row.name,row.pass,row.detail);
 // Capture actual authored opponents with live anchors and cables in view.
 await page.evaluate(async()=>{const g=vf(),v=g.__v3,t=g.__test;await v.start({...v.configuration(),defender:'stormglass',attacker:'loom',seed:61064,
  production:false,reinforceDefender:false,reinforceAttacker:false,customFactions:[],
  scene:{version:1,formation:'line',distance:850,teams:[[{blueprint:g.__shipyard.preset('stormglass','cruiser'),count:2}],[{blueprint:g.__shipyard.preset('loom','cruiser'),count:2}]]},
  rules:{...v.defaultRules(),catastrophe:'catastrophe-v1',exotics:'exotic-v1'}});t.pause(true);t.step(90);
  const ships=t.state().ships.filter(s=>s.alive),x=ships.reduce((n,s)=>n+s.x,0)/ships.length,y=ships.reduce((n,s)=>n+s.y,0)/ships.length;
  v.visitCamera({x,y,z:100});v.refreshRoster();t.render();});
 record('Starting an authored scene removes all prior battle registry cards',await page.evaluate(()=>{const ids=vf().__test.state().ships.filter(s=>s.alive).map(s=>s.id),rows=[...document.querySelectorAll('#fleetRoster .vessel-row')];return ids.length===4&&rows.length===4;}));
 evidence.backends=await readBackendStatus(page);
 await screenshot('battle-desktop');await page.setViewport({width:390,height:844});await screenshot('battle-mobile');
 record('Mobile faction battle retains a finite visible battlefield',await page.evaluate(()=>{const c=document.getElementById('space');return c.width>0&&c.height>0&&vf().__test.invariants().finite;}));
 record('No browser or console errors',errors.length===0,errors);completed=true;reporter.summary('VF-061 new factions');
}catch(error){fatalError=String(error);throw error;
}finally{
 evidence.browser=await browser.version();evidence.sourceHashes=Object.fromEntries(['modular/js/03-main.js','tools/regress_new_factions.mjs'].map(file=>[file,crypto.createHash('sha256').update(fs.readFileSync(new URL('../'+file,import.meta.url))).digest('hex')]));
 evidence.result={completed,fatalError,fails:reporter.fails,skips:reporter.skips};fs.writeFileSync(path.join(directory,name),JSON.stringify(evidence,null,2)+'\n');await browser.close();
}reporter.applyExit();
