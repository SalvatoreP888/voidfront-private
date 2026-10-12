/* Free Worlds Coalition: original utility hulls and a locally observed
 * flank/strike/evade/regroup doctrine. The host owns physical ordnance,
 * finite inventories, thrust, targetable decoy bodies and swept contacts. */
(function(root,factory){const built=factory(),api=Object.freeze({...built,workerSource:()=> '('+factory.toString()+')()'});if(typeof module==='object'&&module.exports)module.exports=api;else root.VFFreeWorlds=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='freeworlds-v1',TAU=Math.PI*2,classes=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship'];
 const colors=['#000000','#e7dcc1','#485c60','#dd7b43','#60c8bd','#ffbb78','#233b3d','#fff0d0','#a56b4d','#a8f1d6'];
 const names=Object.fromEntries(classes.map((c,i)=>[c,['Lantern interceptor','Lockpick ion bomber','Patchwake picket','Switchback raider','Crosswind strike cruiser','Gatherlight battleship','Hearthspan mobile carrier','Many Roads command ship'][i]]));
 const faction={key:'freeworlds',name:'Free Worlds Coalition',theme:'Lean utility keels, offset drive pods and open cargo/hangar bridges',weapon:'Ion breach torpedoes / rapid sting darts / pass-only ambush rockets / physical decoy scatter',colors,names,allowed:classes,engines:[[-.68,-.19],[-.40,.38]],mounts:[[.65,-.13],[.20,.24],[-.17,-.24]],width:.34,decks:4};
 const profile={name:faction.name,deployLabel:faction.name,descriptor:'Flank, strike, evade and regroup: tiny craft open shield banks for lightly protected utility warships.',short:'freeworlds',color:colors[4],palette:colors,names,pressure:70,defaultDoctrine:'counterattack',home:['carrier','cruiser','destroyer'],relief:['carrier','cruiser','destroyer','frigate'],front:['cruiser','destroyer','frigate','frigate','carrier'],fighterWave:16,bomberWave:8,bomberEvery:2,reliefPeriod:82,siteWing:10};
 const doctrine={name:'Four-beat raiding wings',detail:'Approach off the observed bow, commit a finite strike, escape along the same side, and regroup beside a locally seen ally.',range:.60,flank:.78,band:.28,escape:32,breakScale:1.25,passScale:.9,leadScale:1.1,commit:.88,bomberBias:.83,screenBias:.35};
 const specs=[
  ['ionBreachTorpedo','Ion Breach Torpedo','Weapons',2,2,195,1.8,7,0,'Interceptable physical torpedo. Pressures the actual hit shield bank; only an exposed, surviving reactor contact causes temporary, bounded generation loss. Uses two ammo units.','#77e2d2'],
  ['stingDartCannon','Sting Dart Cannon','Weapons',2,1,185,1.0,3,0,'A rapid rotating cannon fires one small physical dart every 0.22 seconds. Each shot has real recoil and spends one ammo unit.','#ffbb78'],
  ['ambushRocketPod','Ambush Rocket Pod','Weapons',2,1,185,1.3,5,0,'Four separate physical rockets spaced 0.10 seconds apart, only during a committed attack pass or explicit attack order. Support loss or a broken pass cancels the finite salvo.','#ef9b65'],
  ['decoyScatterEmitter','Decoy Scatter Emitter','Weapons',1,2,180,.9,4,0,'Spends energy and two ammo units to eject one real, targetable, destructible decoy body. The body inherits recoil and motion; it expires after six seconds. No protection or immunity.','#87d9c6']
 ];
 const weapons={
  ionBreachTorpedo:{expansion:true,fleet:'freeworlds',kind:'rocket',payload:'freeworlds-ion',damage:22,range:1600,speed:340,cd:5.0,energy:10,ammoCost:2,penetration:.45,arc:1.1,tracking:1.8,mass:.065,shield:2.4,jam:3.2,reactorDisruption:.35,disruptionDuration:2.4},
  stingDartCannon:{expansion:true,fleet:'freeworlds',kind:'autocannon',damage:7,range:950,speed:1150,cd:.22,energy:1,ammoCost:1,penetration:.35,arc:TAU,tracking:5.5,mass:.005},
  ambushRocketPod:{expansion:true,fleet:'freeworlds',kind:'rocket',damage:28,range:1200,speed:430,cd:3.8,energy:2,ammoCost:1,penetration:.3,arc:1.25,tracking:2.5,mass:.035,splash:12,burst:4,gap:.10,attackPassOnly:true},
  decoyScatterEmitter:{expansion:true,fleet:'freeworlds',kind:'decoy',damage:0,range:700,speed:0,cd:8,energy:12,ammoCost:2,penetration:0,arc:TAU,tracking:6,activeDefense:true,noRound:true,duration:6}
 };
 // Each class has a separately authored footprint. Offset engine pods attach
 // to real utility bridges; the channels and launch bays remain empty cells.
 const assemblies=[
  {ratio:.86,rects:[[.16,.33,.80,.67],[.12,.19,.36,.43],[.32,.61,.57,.82],[.72,.38,.92,.57]],guns:[['stingDartCannon',.80,.47],['decoyScatterEmitter',.35,.70]],core:[.44,.49]},
  {ratio:.91,rects:[[.16,.31,.73,.64],[.12,.17,.40,.40],[.23,.58,.49,.83],[.63,.36,.92,.62],[.58,.61,.81,.78]],guns:[['ionBreachTorpedo',.78,.49],['stingDartCannon',.66,.69]],core:[.42,.46]},
  {ratio:.77,rects:[[.11,.31,.89,.55],[.14,.17,.39,.39],[.30,.48,.50,.79],[.42,.67,.77,.83],[.70,.22,.84,.45]],guns:[['stingDartCannon',.79,.40],['stingDartCannon',.64,.75],['decoyScatterEmitter',.26,.25]],core:[.40,.42]},
  {ratio:.78,rects:[[.11,.35,.89,.58],[.13,.16,.43,.35],[.29,.27,.48,.51],[.37,.54,.55,.80],[.48,.68,.81,.84],[.68,.24,.92,.42]],guns:[['ionBreachTorpedo',.78,.32],['ambushRocketPod',.76,.47],['stingDartCannon',.69,.75],['decoyScatterEmitter',.28,.25]],core:[.42,.43]},
  {ratio:.75,rects:[[.10,.35,.94,.59],[.12,.16,.39,.34],[.26,.25,.43,.52],[.31,.58,.47,.81],[.40,.70,.76,.86],[.65,.19,.86,.34],[.68,.28,.81,.50]],guns:[['ionBreachTorpedo',.80,.27],['stingDartCannon',.85,.45],['ambushRocketPod',.63,.78],['stingDartCannon',.52,.46],['decoyScatterEmitter',.25,.24]],core:[.37,.44]},
  {ratio:.79,rects:[[.10,.32,.91,.61],[.13,.12,.42,.29],[.28,.22,.46,.52],[.26,.62,.44,.83],[.37,.73,.82,.88],[.64,.16,.88,.34],[.72,.28,.87,.51],[.68,.54,.84,.80]],guns:[['ionBreachTorpedo',.79,.25],['ionBreachTorpedo',.78,.67],['stingDartCannon',.83,.47],['ambushRocketPod',.62,.79],['stingDartCannon',.37,.22],['decoyScatterEmitter',.36,.71]],core:[.45,.44]},
  {ratio:.86,rects:[[.10,.32,.88,.56],[.13,.15,.32,.36],[.23,.53,.40,.85],[.35,.70,.87,.86],[.44,.45,.56,.78],[.63,.18,.85,.33],[.68,.27,.81,.50]],guns:[['stingDartCannon',.79,.26],['stingDartCannon',.80,.43],['ionBreachTorpedo',.77,.77],['decoyScatterEmitter',.28,.65]],core:[.40,.44],hangars:[[.54,.77],[.69,.77]]},
  {ratio:.81,rects:[[.09,.32,.94,.58],[.11,.12,.39,.29],[.24,.23,.42,.51],[.24,.64,.46,.85],[.36,.74,.84,.88],[.42,.50,.57,.79],[.58,.14,.84,.29],[.69,.24,.84,.48],[.74,.51,.91,.76]],guns:[['ionBreachTorpedo',.77,.22],['ionBreachTorpedo',.82,.63],['stingDartCannon',.87,.43],['ambushRocketPod',.72,.81],['ambushRocketPod',.34,.22],['stingDartCannon',.57,.43],['decoyScatterEmitter',.36,.77]],core:[.43,.43],hangars:[[.56,.79]]}
 ];
 function silhouette(shape,width,height){
  const mask=new Uint8Array(width*height);
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){const u=(x+.5)/width,v=(y+.5)/height;if(shape.rects.some(([a,b,c,d])=>u>=a&&u<=c&&v>=b&&v<=d))mask[x+y*width]=1;}
  // Quantization may separate a narrow bridge on a tiny grid. Join only the
  // shortest missing bridge, preserving the authored open utility channels.
  const queue=new Int32Array(mask.length),seen=new Uint8Array(mask.length),parent=new Int32Array(mask.length);
  const neighbors=(i,fn)=>{const x=i%width,y=Math.floor(i/width);if(x>1)fn(i-1);if(x<width-2)fn(i+1);if(y>1)fn(i-width);if(y<height-2)fn(i+width);};
  for(;;){seen.fill(0);let start=mask.indexOf(1),head=0,end=1;if(start<0)throw Error('Empty Free Worlds hull.');queue[0]=start;seen[start]=1;
   while(head<end){const i=queue[head++];neighbors(i,j=>{if(mask[j]&&!seen[j]){seen[j]=1;queue[end++]=j;}});}
   if(mask.every((v,i)=>!v||seen[i]))return mask;
   parent.fill(-1);for(let i=0;i<end;i++)parent[queue[i]]=queue[i];head=0;let found=-1;
   while(head<end&&found<0){const i=queue[head++];neighbors(i,j=>{if(parent[j]>=0||found>=0)return;parent[j]=i;queue[end++]=j;if(mask[j]&&!seen[j])found=j;});}
   if(found<0)throw Error('Disconnected Free Worlds utility bridge.');while(!seen[found]){mask[found]=1;found=parent[found];}
  }
 }
 function preset(type,C){
  const index=classes.indexOf(type),shape=assemblies[index];if(!shape)throw Error('Free Worlds does not build '+type+'.');
  const width=C.widths[type],height=Math.max(12,Math.round(width*shape.ratio)),mask=silhouette(shape,width,height),used=new Uint8Array(mask.length),parts=[];
  function install(kind,at,rotation=0){const size=C.size({kind,rotation});let best=null,score=Infinity;
   for(let y=1;y<height-size.h;y++)for(let x=1;x<width-size.w;x++){let fits=true;for(let yy=y;yy<y+size.h&&fits;yy++)for(let xx=x;xx<x+size.w;xx++)if(!mask[xx+yy*width]||used[xx+yy*width]){fits=false;break;}const distance=(x+size.w/2-at[0]*width)**2+(y+size.h/2-at[1]*height)**2;if(fits&&distance<score){score=distance;best={kind,x,y,rotation};}}
   if(!best)throw Error('Free Worlds '+type+' has no room for '+kind);parts.push(best);for(let y=best.y;y<best.y+size.h;y++)for(let x=best.x;x<best.x+size.w;x++)used[x+y*width]=1;
  }
  install('reactor',shape.core);install('bridge',[.54,.43]);install('warp',[.26,.43]);
  for(const [kind,x,y]of shape.guns)install(kind,[x,y]);for(const bay of shape.hangars||[])install('hangar',bay);
  if(index>=2){install('shield',[.54,.51]);install('repair',[.40,.73]);install('blastBulkhead',[.49,.42]);}
  install('thruster',[.18,.25]);install('thruster',[.36,.74]);install('maneuver',[.30,.23]);install('maneuver',[.69,.78],2);
  install('battery',[.44,.39]);if(index>=4)install('battery',[.53,.78]);install('cooler',[.39,.59]);install('crew',[.49,.52]);install('sensor',[.70,.40]);
  install('ammo',[.65,.46]);if(index>=3)install('ammo',[.64,.76]);if(index>=5)install('ammo',[.36,.25]);
  if(index>=2)install('isolationBus',[.39,.45]);install('ventPanel',[.27,.80],1);
  for(let supply=80;supply<parts.reduce((n,p)=>n+C.catalog[p.kind].power,0)+4;supply+=80)install('reactor',[.42,.73]);
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++)if(mask[x+y*width]&&!used[x+y*width]){const edge=!mask[x-1+y*width]||!mask[x+1+y*width]||!mask[x+(y-1)*width]||!mask[x+(y+1)*width];parts.push({kind:edge?'armor':Math.abs(y-height*.45)<1?'corridor':'frame',x,y,rotation:0});}
  const bp=C.normalize({magic:'VF-SHIP',version:C.VERSION,name:names[type],faction:'freeworlds',shipClass:type,width,height,parts}),report=C.analyze(bp);
  if(!report.valid||report.generation<report.power)throw Error('Invalid Free Worlds '+type+': '+report.errors.join(' '));return bp;
 }
 function initMount(){return{charging:false,charge:0,burstLeft:0,burstTimer:0,targetId:0};}
 function validateMount(m,kit){
  const fields=['angle','cooldown','heat','beam','charging','charge','burstLeft','burstTimer','targetId','scanTick'];
  if(!m||typeof m!=='object'||Object.keys(m).some(k=>!fields.includes(k))||typeof m.charging!=='boolean'||m.charging||m.charge!==0||!Number.isFinite(m.angle)||!finite(m.cooldown,0,kit.cd*20)||!finite(m.heat,0,4)||!integer(m.burstLeft)||m.burstLeft>(kit.burst||1)-1||!finite(m.burstTimer,0,kit.gap||0)||!integer(m.targetId)||m.scanTick!==undefined&&!integer(m.scanTick)||m.burstLeft&&(!kit.burst||!m.targetId))throw Error('A saved Free Worlds mount is invalid.');
  return m;
 }
 function attackPass(host,solution){return host.attackPass===true||host.ship?.pilot?.phase==='Coalition strike'||host.ship?.order?.kind==='attack'||solution?.attackPass===true;}
 function updateMount(m,kit,host){
  const dt=host.dt;m.cooldown=Math.max(0,m.cooldown-dt);m.heat=Math.max(0,m.heat-dt*host.cooling);m.burstTimer=Math.max(0,m.burstTimer-dt);
  function cancel(){if(m.burstLeft)m.cooldown=Math.max(m.cooldown,kit.cd*host.cycle);m.burstLeft=0;m.burstTimer=0;}
  if(!host.online){cancel();return false;}if(m.cooldown>0&&!m.burstLeft||m.heat>1.4)return false;
  if(!host.ready()){cancel();return false;}const solution=host.solution();if(!solution){cancel();return false;}
  if(m.targetId!==solution.id){cancel();m.targetId=solution.id;}
  if(kit.attackPassOnly&&!attackPass(host,solution)){cancel();return false;}
  if(m.cooldown>0&&!m.burstLeft||m.heat>1.4||m.burstLeft&&m.burstTimer>0)return false;
  if(!host.fire(solution,{freeworldsKind:kit.payload||kit.kind,action:kit.activeDefense?'decoy':'projectile'})){cancel();return false;}
  m.heat+=kit.activeDefense? .24:.06;
  if(kit.burst){m.burstLeft=m.burstLeft?m.burstLeft-1:kit.burst-1;m.burstTimer=m.burstLeft?kit.gap:0;}
  if(!m.burstLeft)m.cooldown=kit.cd*host.cycle;return true;
 }
 function nativeScale(ship){return ship.componentCustom||classes.indexOf(ship.type)<2?1:Math.max(1,Math.min(3,ship.d.damage/170));}
 function definition(base,type){const i=classes.indexOf(type);if(i<0)return base;const ranges=assemblies[i].guns.filter(([k])=>!weapons[k].activeDefense).map(([k])=>weapons[k].range),range=Math.max(...ranges);return{...base,range,sensor:Math.max(base.sensor,range+200),...(i<2?{turn:base.turn*1.12}:i<5?{v:base.v*1.04,a:base.a*1.06,turn:base.turn*1.08}:{})};}
 function goal(s,t,d,p,nearby,sim){
  if(s.order||s.retreating||s.transit||s.warp>0||!t||!t.alive&&t.alive!==undefined)return null;
  const side=p.side||1,bearing=Math.atan2(t.y-s.y,t.x-s.x),distance=Math.hypot(t.x-s.x,t.y-s.y),tiny=s.type==='fighter'||s.type==='bomber',carrier=s.type==='carrier';
  const range=Math.max(t.r+s.r+90,d.range*(tiny?.56:carrier?.80:.63)),danger=t.r+s.r+(tiny?120:160);
  if(p.targetId!==t.id){p.targetId=t.id;p.phase='Coalition flank';p.phaseUntil=sim+(tiny?2.8:5.2);p.bearing=bearing;}
  if(!['Coalition flank','Coalition strike','Coalition evade','Coalition regroup'].includes(p.phase)){p.phase='Coalition flank';p.phaseUntil=sim+(tiny?2.8:5.2);p.bearing=bearing;}
  if(p.phase==='Coalition strike'&&(sim>=p.phaseUntil||distance<danger)){
   p.phase='Coalition evade';p.phaseUntil=sim+(tiny?2.2:4.4);p.anchorX=s.x-Math.cos(p.bearing)*range*.8-Math.sin(p.bearing)*side*range*.65;p.anchorY=s.y-Math.sin(p.bearing)*range*.8+Math.cos(p.bearing)*side*range*.65;
  }
  if(p.phase==='Coalition evade'){
   p.reason='Clearing the firing lane after a finite salvo; decoys remain destructible physical contacts.';
   if(sim<p.phaseUntil)return{x:p.anchorX,y:p.anchorY};
   let leader=null,best=Infinity;for(const a of nearby||[])if(a!==s&&a.alive&&a.team===s.team&&!a.transit&&a.warp<=0){const dd=Math.hypot(a.x-s.x,a.y-s.y);if(dd<best||dd===best&&a.id<(leader?.id||Infinity)){leader=a;best=dd;}}
   p.phase='Coalition regroup';p.phaseUntil=sim+(tiny?1.6:3);const center=leader||s;
   p.anchorX=center.x-Math.cos(bearing)*(center.r+s.r+130)-Math.sin(bearing)*side*100;p.anchorY=center.y-Math.sin(bearing)*(center.r+s.r+130)+Math.cos(bearing)*side*100;
  }
  if(p.phase==='Coalition regroup'){p.reason='Reforming beside a locally observed ally before committing again.';if(sim<p.phaseUntil)return{x:p.anchorX,y:p.anchorY,stop:!tiny};p.phase='Coalition flank';p.phaseUntil=sim+(tiny?2.8:5.2);p.side=-side;}
  if(p.phase==='Coalition flank'){
   p.reason='Approaching the side of a locally observed contact rather than absorbing its forward guns.';
   if(sim>=p.phaseUntil||distance<range*1.15){p.phase='Coalition strike';p.phaseUntil=sim+(tiny?1.6:3.4);p.bearing=bearing;p.anchorX=t.x+Math.cos(bearing)*(t.r+s.r+range*.38)-Math.sin(bearing)*side*range*.30;p.anchorY=t.y+Math.sin(bearing)*(t.r+s.r+range*.38)+Math.cos(bearing)*side*range*.30;}
   else return{x:t.x-Math.cos(bearing)*range-Math.sin(bearing)*side*range*.72,y:t.y-Math.sin(bearing)*range+Math.cos(bearing)*side*range*.72};
  }
  p.reason='Committing one short attack pass; every dart and rocket still spends live power and ammo.';p.holding=false;return{x:p.anchorX,y:p.anchorY};
 }
 const clone=v=>JSON.parse(JSON.stringify(v)),integer=(v,min=0)=>Number.isSafeInteger(v)&&v>=min,finite=(v,min=0,max=1e9)=>Number.isFinite(v)&&v>=min&&v<=max,gen=b=>b?b._gen||0:0;
 function empty(){return{version:VERSION,serial:0,decoys:[],disruptions:[]};}
 function exact(v,fields,label){if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!fields.includes(k))||fields.some(k=>!Object.hasOwn(v,k)))throw Error('Invalid Free Worlds '+label+' fields.');}
 function validate(input){
  exact(input,['version','serial','decoys','disruptions'],'state');if(input.version!==VERSION||!integer(input.serial))throw Error('Unsupported Free Worlds mechanic version.');
  for(const k of ['decoys','disruptions'])if(!Array.isArray(input[k])||input[k].length>100000)throw Error('Invalid Free Worlds '+k+' store.');
  const ids=new Set(),bodies=new Set(),reactors=new Set();
  const row=r=>{if(!integer(r.id,1)||r.id>input.serial||ids.has(r.id)||!integer(r.ownerId,1)||!integer(r.ownerGen)||!integer(r.mountPart)||!integer(r.bodyId,1)||!integer(r.bodyGen)||!finite(r.expires))throw Error('Invalid Free Worlds physical reference.');ids.add(r.id);};
  for(const r of input.decoys){exact(r,['id','ownerId','ownerGen','mountPart','bodyId','bodyGen','expires'],'decoy');row(r);const key=r.bodyId+':'+r.bodyGen;if(bodies.has(key)||r.bodyId===r.ownerId)throw Error('Duplicate Free Worlds decoy body.');bodies.add(key);}
  for(const r of input.disruptions){exact(r,['id','ownerId','ownerGen','mountPart','bodyId','bodyGen','partIndex','expires','strength'],'disruption');row(r);const key=r.bodyId+':'+r.bodyGen+':'+r.partIndex;if(!integer(r.partIndex)||!finite(r.strength,0,.35)||!r.strength||reactors.has(key))throw Error('Invalid Free Worlds reactor disruption.');reactors.add(key);}
  return clone(input);
 }
 function create(host){
  if(!host||typeof host.world!=='function')throw Error('Free Worlds mechanics require the authoritative world.');
  let state=empty(),indexTick=null,bodies=new Map(),mechanicIndexDirty=true,disruptionBodies=new Map(),decoyOwners=new Map();
  const world=()=>host.world(),now=()=>Math.max(0,world().sim||0),key=b=>b.id+':'+gen(b);
  function refresh(){const w=world();if(indexTick===w.tick)return;indexTick=w.tick;bodies=new Map((w.ships||[]).map(b=>[key(b),b]));}
  function mechanicIndex(){if(!mechanicIndexDirty)return;disruptionBodies.clear();decoyOwners.clear();for(const r of state.disruptions){const k=r.bodyId+':'+r.bodyGen;if(!disruptionBodies.has(k))disruptionBodies.set(k,[]);disruptionBodies.get(k).push(r);}for(const r of state.decoys){const k=r.ownerId+':'+r.ownerGen;decoyOwners.set(k,(decoyOwners.get(k)||0)+1);}mechanicIndexDirty=false;}
  const find=(id,g)=>{refresh();return bodies.get(id+':'+g);};
  function supported(b,part){return !!b&&b.alive&&!b.transit&&!(b.warp>0)&&(host.supported?host.supported(b,part):b.componentState?.health?.[part]>=.25&&b.componentState.output?.power>0);}
  function activate(kind,source,mountPart,solution,options={paid:true}){
   if(kind!=='decoyScatterEmitter'&&kind!=='decoy'||options.paid!==true||!supported(source,mountPart)||typeof host.spawnDecoy!=='function')return false;
   const q=host.pose?host.pose(source,mountPart):source,side=source.id%2?1:-1,a=source.angle||0,motion=host.pointVelocity?host.pointVelocity(source,q):{x:source.vx||0,y:source.vy||0};
   const body=host.spawnDecoy(source,mountPart,{duration:6,health:12,mass:.08,radius:4,signature:.85,x:q.x-Math.sin(a)*side*7,y:q.y+Math.cos(a)*side*7,vx:motion.x-Math.cos(a)*12-Math.sin(a)*side*24,vy:motion.y-Math.sin(a)*12+Math.cos(a)*side*24,team:source.team});
   if(!body||!integer(body.id,1)||body===source)return false;
   mechanicIndex();state.decoys.push({id:++state.serial,ownerId:source.id,ownerGen:gen(source),mountPart,bodyId:body.id,bodyGen:gen(body),expires:now()+6});decoyOwners.set(key(source),(decoyOwners.get(key(source))||0)+1);if(indexTick===world().tick)bodies.set(key(body),body);
   if(host.effect)host.effect({kind:'freeworlds-decoy',sourceId:source.id,x:body.x,y:body.y,radius:4});return true;
  }
  function onHit(event){
   const kind=event?.kind||event?.round?.payload;if(!['freeworlds-ion','ionBreach','ionBreachTorpedo'].includes(kind))return false;
   const body=event.body||event.target,source=event.source||event.owner||find(event.sourceId,event.sourceGen||0)||(integer(event.sourceId,1)&&integer(event.sourceGen||0)?{id:event.sourceId,_gen:event.sourceGen||0}:null),q=event.point||{x:event.x,y:event.y};
   if(!body?.alive||body.isWreck||!source||!finite(q.x,-1e7,1e7)||!finite(q.y,-1e7,1e7))return true;
   if(event.shieldBlocked||event.contactKind==='shield'||event.category==='shield'){
    if(host.drainShield)host.drainShield(body,q,30,{duration:3.2,sourceId:source.id});return true;
   }
   const shield=host.shieldAt?.(body,q);if(shield!==undefined&&shield!==null&&shield!==false)return true;
   const v=host.hull?host.hull(body):body.model,cell=event.cell,part=integer(event.partIndex)?event.partIndex:integer(cell)?v?.partAt?.[cell%(v.plane||v.nx*v.ny)]:-1;
   if(!integer(part)||body.model?.blueprint?.parts?.[part]?.kind!=='reactor'||body.componentState?.health?.[part]<.25||integer(cell)&&!v?.mat?.[cell])return true;
   mechanicIndex();const previous=disruptionBodies.get(key(body))?.find(r=>r.partIndex===part);
   if(previous){previous.expires=now()+2.4;previous.strength=.35;}
   else{const row={id:++state.serial,ownerId:source.id,ownerGen:gen(source),mountPart:integer(event.mountPart)?event.mountPart:0,bodyId:body.id,bodyGen:gen(body),partIndex:part,expires:now()+2.4,strength:.35};state.disruptions.push(row);if(!disruptionBodies.has(key(body)))disruptionBodies.set(key(body),[]);disruptionBodies.get(key(body)).push(row);}
   if(host.effect)host.effect({kind:'freeworlds-reactor-ion',sourceId:source.id,bodyId:body.id,x:q.x,y:q.y,radius:8});return true;
  }
  function update(){
   if(!state.decoys.length&&!state.disruptions.length)return;refresh();const time=now(),decoyCount=state.decoys.length,disruptionCount=state.disruptions.length;
   state.decoys=state.decoys.filter(r=>{const b=find(r.bodyId,r.bodyGen),owner=find(r.ownerId,r.ownerGen);if(time<r.expires&&b?.alive&&supported(owner,r.mountPart))return true;if(b?.alive&&host.removeDecoy)host.removeDecoy(b);return false;});
   state.disruptions=state.disruptions.filter(r=>{const b=find(r.bodyId,r.bodyGen);return time<r.expires&&b?.alive&&!b.transit&&!(b.warp>0)&&b.componentState?.health?.[r.partIndex]>=.25&&b.model?.blueprint?.parts?.[r.partIndex]?.kind==='reactor';});
   if(decoyCount!==state.decoys.length||disruptionCount!==state.disruptions.length)mechanicIndexDirty=true;
  }
  function powerScale(body,partIndex){if(!state.disruptions.length)return 1;mechanicIndex();let strength=0;for(const r of disruptionBodies.get(key(body))||[])if(r.expires>now()&&(partIndex===undefined||r.partIndex===partIndex))strength=Math.max(strength,r.strength);return 1-strength;}
  function status(body){mechanicIndex();const reactors=(disruptionBodies.get(key(body))||[]).filter(r=>r.expires>now()).map(r=>({partIndex:r.partIndex,powerScale:1-r.strength,expires:r.expires}));return{version:VERSION,reactors,powerScale:powerScale(body),decoys:decoyOwners.get(key(body))||0};}
  function clear(options={}){if(options.removeBodies!==false)for(const r of state.decoys){const b=find(r.bodyId,r.bodyGen);if(b?.alive&&host.removeDecoy)host.removeDecoy(b);}state=empty();indexTick=null;bodies.clear();mechanicIndexDirty=true;disruptionBodies.clear();decoyOwners.clear();}
  function restore(v){const next=validate(v);state=next;indexTick=null;bodies.clear();mechanicIndexDirty=true;disruptionBodies.clear();decoyOwners.clear();}
  function renderData(){return{decoys:state.decoys.map(r=>{const b=find(r.bodyId,r.bodyGen);return b?.alive?{id:r.id,bodyId:b.id,ownerId:r.ownerId,x:b.x,y:b.y,radius:b.r,expires:r.expires}:null;}).filter(Boolean),disruptions:state.disruptions.map(r=>({bodyId:r.bodyId,partIndex:r.partIndex,expires:r.expires,strength:r.strength}))};}
  return Object.freeze({activate,onHit,update,powerScale,status,capture:()=>clone(state),snapshot:()=>clone(state),validate,restore,clear,renderData});
 }
 function freeze(v){if(v&&typeof v==='object'){for(const child of Object.values(v))freeze(child);Object.freeze(v);}return v;}
 return freeze({VERSION,classes,faction,profile,doctrine,specs,weapons,assemblies,preset,initMount,validateMount,updateMount,nativeScale,definition,goal,create,validate});
});
