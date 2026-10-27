/* The Grave Tide: bone-white reliquary hulls that raise the battle dead.
 * Pure data and deterministic construction; the authoritative host advances state. */
(function(root,factory){const api=Object.freeze({...factory(),workerSource:()=> '('+factory.toString()+')()'});if(typeof module==='object'&&module.exports)module.exports=api;else root.VFGraveTide=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='gravetide-v1',classes=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship'];
 const colors=['#000000','#8d948f','#1c211f','#cfc7b0','#5fe6a6','#39433d','#0a0e0d','#9ff2cf','#2f7d5c','#e9f7ef'];
 const names=Object.fromEntries(classes.map((c,i)=>[c,['Grave Wisp','Caustic','Censer','Revenant','Sepulchre','Ossuary','Boneyard','Requiem Throne'][i]]));
 const faction={key:'gravetide',name:'The Grave Tide',theme:'Bone-white reliquary spires wrapped in chain, tattered wing-mantles and sickly soulfire wells',weapon:'Requiem lash / graveflares / censer tethers / soulthief bells',colors,names,allowed:classes,engines:[[-.58,-.20],[-.58,.34]],mounts:[[.56,-.22],[.36,.28]],width:.71,decks:5};
 const profile={name:faction.name,deployLabel:faction.name,descriptor:'Fragile reliquary lines trade deaths for puppets; lash casters mark the fresh dead behind the line while bells drink the fallen and tethers bleed shields into hull.',short:'gravetide',color:colors[4],pressure:74,palette:colors,names,defaultDoctrine:'balanced',home:['carrier','battleship','cruiser'],relief:['carrier','battleship','cruiser','frigate'],front:['battleship','cruiser','destroyer','frigate','carrier'],fighterWave:10,bomberWave:6,bomberEvery:3,reliefPeriod:88,siteWing:6};
 const doctrine={name:'Grave inheritance',detail:'Trade the line to feed the rite: casters hold behind cover, mark fresh wrecks, and spend the risen instead of the living.',range:.52,flank:.12,band:.13,escape:16,breakScale:.92,passScale:.95,leadScale:.85,commit:.9,bomberBias:.58,screenBias:.66};
 const specs=[
  ['requiemLash','Requiem Lash','Weapons',2,1,215,2,10,0,'Fires a soul tether at one real nearby wreck. A powered, unobstructed channel burns for seconds, then consumes the corpse and raises a green-flamed puppet of its remembered class at reduced strength. Hazardous or claimed wrecks resist the rite.','#5fe6a6'],
  ['graveflare','Graveflare Mortar','Weapons',2,1,205,1.9,8,0,'A finite soul round whose impact on a wreck detonates the corpse early: a green soul-burst of bounded area damage and shove against nearby foes. Ordinary impacts still strike like shells.','#9ff2cf'],
  ['censerTether','Censer Tether','Weapons',2,2,220,2.4,7,0,'An interceptable censer anchor. Its powered chain drains live shield energy from the bound hull and reweaves a part of it as real repair material on the caster. Cutting the chain or the shield ends the tithe.','#cfc7b0'],
  ['soulthiefBell','Soulthief Bell','Weapons',2,2,210,2.2,0,6,'A passive powered bell. When any ship dies within its tolling radius, escaping souls partially restore this hull and its shields. It never fires; it waits.','#79e7b4']
 ];
 const weapons={
  requiemLash:{expansion:true,fleet:'gravetide',kind:'rocket',mechanic:'requiemLash',damage:10,range:1250,speed:380,cd:9,energy:12,ammoCost:2,penetration:0,arc:Math.PI*2,tracking:1.2,mass:.03,wreckTargeting:true,gravetide:true},
  graveflare:{expansion:true,fleet:'gravetide',kind:'rocket',mechanic:'graveflare',damage:12,range:1150,speed:420,cd:7,energy:10,ammoCost:2,penetration:0,arc:Math.PI*2,tracking:1.2,mass:.03,wreckTargeting:true,wreckFallback:true,gravetide:true},
  censerTether:{expansion:true,fleet:'gravetide',kind:'rocket',mechanic:'censerTether',damage:6,range:1050,speed:400,cd:6,energy:8,ammoCost:2,penetration:0,arc:Math.PI*2,tracking:1.3,mass:.03,gravetide:true},
  soulthiefBell:{expansion:true,fleet:'gravetide',kind:'laser',mechanic:'soulthiefBell',damage:0,range:900,speed:0,cd:999,energy:0,ammoCost:0,penetration:0,arc:Math.PI*2,noRound:true,gravetide:true}
 };
 // Every occupied polygon is actual component volume. Open reliquary voids
 // stay physically empty; class changes add spires, crypts and bell-cotes.
 const assemblies=[
  {ratio:.90,polys:[[[.16,.40],[.60,.22],[.90,.46],[.68,.74],[.22,.66]]],rects:[[.30,.42,.72,.58]],guns:[['graveflare',.70,.46]],core:[.40,.50]},
  {ratio:.86,polys:[[[.12,.38],[.52,.16],[.90,.40],[.80,.62],[.46,.82],[.14,.64]]],rects:[[.26,.40,.76,.58],[.52,.22,.70,.36]],guns:[['graveflare',.74,.30],['graveflare',.72,.64]],core:[.38,.50]},
  {ratio:.95,polys:[[[.12,.32],[.44,.14],[.88,.36],[.84,.66],[.42,.86],[.12,.66]]],rects:[[.24,.40,.70,.58],[.30,.20,.44,.80]],holes:[[.50,.44,.62,.56]],guns:[['requiemLash',.72,.42],['graveflare',.62,.74]],core:[.36,.50]},
  {ratio:.98,polys:[[[.10,.34],[.46,.12],[.90,.34],[.86,.68],[.44,.88],[.10,.66]]],rects:[[.22,.40,.74,.58],[.28,.16,.40,.84]],holes:[[.52,.44,.66,.56],[.14,.44,.22,.58]],guns:[['requiemLash',.78,.34],['graveflare',.74,.66],['graveflare',.52,.80]],core:[.34,.50]},
  {ratio:1.02,polys:[[[.10,.30],[.48,.10],[.90,.32],[.88,.70],[.46,.90],[.10,.70]]],rects:[[.20,.40,.78,.60],[.26,.14,.38,.86],[.60,.16,.74,.30]],holes:[[.50,.44,.64,.56],[.12,.44,.20,.58]],guns:[['requiemLash',.80,.26],['requiemLash',.80,.74],['censerTether',.56,.68]],core:[.32,.50]},
  {ratio:1.05,polys:[[[.09,.28],[.50,.09],[.92,.30],[.90,.72],[.48,.91],[.09,.72]]],rects:[[.18,.40,.82,.60],[.24,.12,.36,.88],[.58,.12,.72,.28],[.58,.74,.72,.88]],holes:[[.48,.44,.66,.56],[.10,.42,.18,.60]],guns:[['requiemLash',.82,.24],['requiemLash',.82,.76],['censerTether',.54,.66],['soulthiefBell',.40,.20]],core:[.30,.50]},
  {ratio:1.08,polys:[[[.09,.30],[.48,.10],[.91,.32],[.89,.70],[.46,.90],[.09,.70]]],rects:[[.20,.40,.80,.60],[.24,.14,.36,.86],[.60,.42,.78,.60]],holes:[[.48,.44,.58,.58],[.10,.42,.20,.60]],guns:[['requiemLash',.80,.26],['graveflare',.62,.80],['soulthiefBell',.38,.72]],core:[.30,.48],hangars:[[.66,.50],[.44,.24]]},
  {ratio:1.12,polys:[[[.08,.28],[.50,.08],[.93,.30],[.91,.72],[.48,.92],[.08,.72]]],rects:[[.16,.40,.84,.60],[.22,.10,.34,.90],[.56,.12,.70,.28],[.56,.76,.70,.90],[.66,.42,.80,.58]],holes:[[.46,.44,.62,.58],[.09,.42,.17,.60]],guns:[['requiemLash',.84,.22],['requiemLash',.84,.78],['censerTether',.52,.64],['censerTether',.52,.36],['graveflare',.72,.68],['soulthiefBell',.38,.20]],core:[.28,.50],hangars:[[.72,.50]]}
 ];
 function inside(u,v,poly){let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const[a,b]=poly[i],[c,d]=poly[j];if((b>v)!==(d>v)&&u<(c-a)*(v-b)/(d-b)+a)yes=!yes;}return yes;}
 function preset(type,C){
  const index=classes.indexOf(type),shape=assemblies[index];if(!shape)throw Error('The Grave Tide does not build '+type+'.');
  const width=C.widths[type],height=Math.max(12,Math.round(width*shape.ratio)),mask=new Uint8Array(width*height),used=new Uint8Array(mask.length),parts=[];
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){const u=(x+.5)/width,v=(y+.5)/height;mask[x+y*width]=Number((shape.polys.some(p=>inside(u,v,p))||shape.rects.some(([a,b,c,d])=>u>=a&&u<=c&&v>=b&&v<=d))&&!(shape.holes||[]).some(([a,b,c,d])=>u>=a&&u<=c&&v>=b&&v<=d));}
  function install(kind,at,rotation=0){const size=C.size({kind,rotation});let best=null,score=Infinity;for(let y=1;y<height-size.h;y++)for(let x=1;x<width-size.w;x++){let fits=true;for(let yy=y;yy<y+size.h&&fits;yy++)for(let xx=x;xx<x+size.w;xx++)if(!mask[xx+yy*width]||used[xx+yy*width]){fits=false;break;}const d=(x+size.w/2-at[0]*width)**2+(y+size.h/2-at[1]*height)**2;if(fits&&d<score){score=d;best={kind,x,y,rotation};}}if(!best)throw Error('The Grave Tide '+type+' has no room for '+kind);parts.push(best);for(let y=best.y;y<best.y+size.h;y++)for(let x=best.x;x<best.x+size.w;x++)used[x+y*width]=1;}
  install('reactor',shape.core);install('bridge',[.44,.56]);install('warp',[.21,.50]);for(const[k,x,y]of shape.guns)install(k,[x,y]);for(const b of shape.hangars||[])install('hangar',b);
  if(index>=2){install('shield',[.60,.30]);install('repair',[.33,.62]);install('isolationBus',[.40,.46]);install('blastBulkhead',[.41,.30]);}if(index>=5)install('shield',[.56,.76]);
  install('thruster',[.15,.42]);install('thruster',[.23,.64]);install('maneuver',[.37,.18]);install('maneuver',[.61,.82],2);install('battery',[.30,.36]);if(index>=4)install('battery',[.70,.52]);install('cooler',[.49,.64]);install('crew',[.51,.34]);install('sensor',[.72,.40]);install('ammo',[.40,.58]);if(index>=3)install('ammo',[.68,.58]);if(index>=5)install('ammo',[.37,.76]);
  let generation=80;while(generation<parts.reduce((n,p)=>n+C.catalog[p.kind].power,0)+4){install('reactor',[.33,.52]);generation+=80;}install('ventPanel',[.22,.72],1);
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++)if(mask[x+y*width]&&!used[x+y*width]){const edge=!mask[x-1+y*width]||!mask[x+1+y*width]||!mask[x+(y-1)*width]||!mask[x+(y+1)*width];parts.push({kind:edge?(index>=5?'heavyArmor':'armor'):(x+y)%4===0?'corridor':'frame',x,y,rotation:0});}
  const bp=C.normalize({magic:'VF-SHIP',version:C.VERSION,name:names[type],faction:'gravetide',shipClass:type,width,height,parts}),a=C.analyze(bp);if(!a.valid||a.components!==1||a.generation<a.power)throw Error('Invalid Grave Tide '+type+': '+a.errors.join(' '));return bp;
 }
 function initMount(){return{targetId:0};}
 function validateMount(m){if(!m||Object.keys(m).some(k=>!['angle','cooldown','heat','beam','charging','charge','targetId','scanTick'].includes(k))||!Number.isSafeInteger(m.targetId)||m.targetId<0||!Number.isFinite(m.cooldown)||m.cooldown<0||!Number.isFinite(m.heat)||m.heat<0||m.charging!==undefined&&typeof m.charging!=='boolean'||m.charge!==undefined&&(!Number.isFinite(m.charge)||m.charge<0)||m.scanTick!==undefined&&(!Number.isSafeInteger(m.scanTick)||m.scanTick<0)||m.angle!==undefined&&!Number.isFinite(m.angle))throw Error('Invalid saved Grave Tide mount.');return m;}
 function updateMount(m,kit,host){if(kit.mechanic==='soulthiefBell')return false;m.cooldown=Math.max(0,m.cooldown-host.dt);m.heat=Math.max(0,m.heat-host.dt*host.cooling);if(!host.online||m.cooldown>0||m.heat>1.4||!host.ready())return false;const s=host.solution();if(!s)return false;m.targetId=s.id;if(!host.fire(s))return false;m.cooldown=kit.cd*host.cycle;m.heat+=.18;return true;}
 function nativeScale(s){return s.gravetidePuppet?.6:((s.componentCustom||classes.indexOf(s.type)<2)?1:Math.max(1,Math.min(4,s.d.damage/170)));}
 function definition(base,type){const i=classes.indexOf(type);if(i<0)return base;const range=Math.max(...assemblies[i].guns.map(([k])=>weapons[k].range));return{...base,range,sensor:Math.max(base.sensor,range+220),...(i>=2?{v:base.v*.84,a:base.a*.86,turn:base.turn*.85}:{})};}
 function goal(s,t,d,p,nearby,time){if(s.order||s.retreating||s.transit||s.warp>0)return null;const a=Math.atan2(t.y-s.y,t.x-s.x),side=p.side||1;
  if(s.type==='fighter'||s.type==='bomber'){if(Math.hypot(t.x-s.x,t.y-s.y)<t.r+170){p.phase='Mantle sweep';p.reason='A thin pass across the mark, then back behind the line.';return{x:t.x-Math.cos(a)*400-Math.sin(a)*side*260,y:t.y-Math.sin(a)*400+Math.cos(a)*side*260};}p.phase='Approach the mark';return{x:t.x-Math.cos(a)*460-Math.sin(a)*side*180,y:t.y-Math.sin(a)*460+Math.cos(a)*side*180};}
  const range=Math.max(t.r+s.r+140,d.range*(s.type==='carrier'?.72:.58));p.holding=Math.abs(Math.hypot(t.x-s.x,t.y-s.y)-range)<range*.14;p.phase=p.holding?'Casters hold the line':'Advance to casting ground';p.reason='Casters stay behind cover marking dead; the risen spend themselves first.';let offset=side*(s.id%3)*95;if(s.type==='frigate'){let leader=null;for(const ally of nearby||[])if(ally.alive&&ally.team===s.team&&['carrier','battleship','flagship'].includes(ally.type)&&!ally.transit&&ally.warp<=0){leader=ally;break;}if(leader)offset+=side*(leader.r+130);}return{x:t.x-Math.cos(a)*range-Math.sin(a)*offset,y:t.y-Math.sin(a)*range+Math.cos(a)*offset,stop:true};
 }
 const LIMITS={rows:4096,channelSeconds:4,channelGuard:20,puppetSeconds:15,tetherSeconds:8,flareFuse:.6,maxPuppetsPerTeam:8,surgeRadius:220,surgeDamage:150,flareRadius:240,flareDamage:180,tetherDrainPerSecond:14,repairRatio:.6,bellRadius:900,titheEnergy:120,channelPowerPerSecond:6};
 const clone=v=>JSON.parse(JSON.stringify(v)),gen=b=>b?b._gen||0:0,bkind=b=>b?.isWreck?'wreck':'ship',bodyKey=b=>bkind(b)+':'+b.id+':'+gen(b),int=(v,min=0)=>Number.isSafeInteger(v)&&v>=min,num=(v,min=0,max=1e9)=>Number.isFinite(v)&&v>=min&&v<=max;
 function empty(){return{version:VERSION,serial:0,channels:[],puppets:[],tethers:[],flares:[],bells:[],counters:{raised:0,surge:0,blocked:0,faded:0,cancelled:0,drained:0,healed:0}};}
 function exact(r,keys,label){if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).some(k=>!keys.includes(k)))throw Error('Invalid Grave Tide '+label+'.');}
 function validate(input){
  if(!input||typeof input!=='object'||Array.isArray(input)||input.version!==VERSION||!int(input.serial))throw Error('Unsupported Grave Tide state.');
  for(const key of ['channels','puppets','tethers','flares','bells'])if(!Array.isArray(input[key])||input[key].length>LIMITS.rows)throw Error('Grave Tide '+key+' limit exceeded.');
  const ids=new Set();
  for(const r of input.channels){exact(r,['id','ownerId','ownerGen','mountPart','bodyId','bodyGen','bodyKind','expires','progress'],'channel');if(!int(r.id,1)||r.id>input.serial||ids.has(r.id)||!int(r.ownerId,1)||!int(r.ownerGen)||!int(r.mountPart)||!int(r.bodyId,1)||!int(r.bodyGen)||r.bodyKind!=='wreck'||!num(r.expires)||!num(r.progress,0,LIMITS.channelSeconds))throw Error('Invalid Grave Tide channel.');ids.add(r.id);}
  for(const r of input.puppets){exact(r,['id','ownerId','ownerGen','mountPart','bodyId','bodyGen','bodyKind','expires'],'puppet');if(!int(r.id,1)||r.id>input.serial||ids.has(r.id)||!int(r.ownerId,1)||!int(r.ownerGen)||!int(r.mountPart)||!int(r.bodyId,1)||!int(r.bodyGen)||r.bodyKind!=='ship'||!num(r.expires))throw Error('Invalid Grave Tide puppet.');ids.add(r.id);}
  for(const r of input.tethers){exact(r,['id','ownerId','ownerGen','mountPart','bodyId','bodyGen','bodyKind','cell','repairCredit','expires'],'tether');if(!int(r.id,1)||r.id>input.serial||ids.has(r.id)||!int(r.ownerId,1)||!int(r.ownerGen)||!int(r.mountPart)||!int(r.bodyId,1)||!int(r.bodyGen)||r.bodyKind!=='ship'||!int(r.cell,-1)||!num(r.repairCredit)||!num(r.expires))throw Error('Invalid Grave Tide tether.');ids.add(r.id);}
  for(const r of input.flares){exact(r,['id','ownerId','ownerGen','mountPart','bodyId','bodyGen','bodyKind','x','y','team','expires'],'flare');if(!int(r.id,1)||r.id>input.serial||ids.has(r.id)||!int(r.ownerId,1)||!int(r.ownerGen)||!int(r.mountPart)||!int(r.bodyId,1)||!int(r.bodyGen)||r.bodyKind!=='wreck'||!num(r.x,-1e7)||!num(r.y,-1e7)||![0,1].includes(r.team)||!num(r.expires))throw Error('Invalid Grave Tide flare.');ids.add(r.id);}
  if(!input.counters||typeof input.counters!=='object'||Object.keys(input.counters).some(k=>!Object.keys(empty().counters).includes(k)))throw Error('Invalid Grave Tide counters.');
  for(const k of Object.keys(empty().counters))if(!num(input.counters[k]))throw Error('Invalid Grave Tide counter.');
  return clone(input);
 }
 function create(host){
  if(!host||typeof host.world!=='function')throw Error('The Grave Tide needs an authoritative world.');
  let state=empty(),indexTick=null,bodies=new Map(),ships=new Map();
  const world=()=>host.world(),now=()=>world().sim||0,dt=()=>typeof host.dt==='function'?host.dt():1/60;
  const supported=(b,p)=>!!b&&b.alive!==false&&!b.isWreck&&!b.transit&&!(b.warp>0)&&(host.supported?host.supported(b,p):b.componentState?.health?.[p]>=.25&&b.componentState?.output?.power>0&&b.componentState?.output?.bridge>0&&b.componentState?.output?.core>0);
  const pose=(b,p)=>host.pose?host.pose(b,p):{x:b.x,y:b.y};
  const power=(b,p,n)=>supported(b,p)&&!!host.power?.(b,p,n);
  function refresh(force=false){const w=world(),tick=w.tick??w.sim;if(!force&&indexTick===tick)return;indexTick=tick;bodies=new Map();ships=new Map();for(const b of [...w.ships||[],...w.wrecks||[]])if(b&&b.alive!==false){bodies.set(bodyKey(b),b);if(!b.isWreck)ships.set(b.id+':'+gen(b),b);}}
  const owner=r=>ships.get(r.ownerId+':'+r.ownerGen),body=r=>bodies.get(r.bodyKind+':'+r.bodyId+':'+r.bodyGen);
  function line(a,b,ends){if(!host.firstContact)return false;return !host.firstContact(a.x,a.y,b.x,b.y,{ignoreIds:ends.map(bodyKey)});}
  function effect(kind,s,p,points,amount){host.effect?.({kind,time:now(),tick:world().tick||0,shipId:s.id,part:p,points:points.map(q=>({x:q.x,y:q.y})),x:points[0].x,y:points[0].y,radius:amount||8});}
  function teamPuppets(team){let n=0;for(const r of state.puppets)if(body(r)?.team===team)n++;return n;}
  function surge(x,y,radius,damage,team,by,sourceId,fx){
   const w=world();
   host.effect?.({kind:fx||'soulsurge',time:now(),tick:w.tick||0,x,y,radius});
   for(const b of[...w.ships||[],...w.wrecks||[]]){
    if(!b||b.alive===false||!Number.isFinite(b.x)||!Number.isFinite(b.y))continue;
    const d=Math.hypot(b.x-x,b.y-y);if(d>radius)continue;
    if(!b.isWreck&&b.team!==team)host.damage?.(b,{x:b.x,y:b.y,amount:damage,kind:fx||'soulsurge',by,sourceId});
    const mass=b.bodyMass||b.d?.mass||0;
    if(mass>0&&host.impulse){
     const j=Math.min(9000,(1-d/radius)*mass*120);
     if(j>0){const nx=d>1e-6?(b.x-x)/d:1,ny=d>1e-6?(b.y-y)/d:0;host.impulse(b,{x:b.x,y:b.y,jx:nx*j,jy:ny*j});}
    }
   }
  }
  function onDeath(body,by){
   if(!body||body.isWreck||body.sciFiDecoy||body.sciFiDrone)return;
   refresh(true);
   if(body.gravetidePuppet){
    state.puppets=state.puppets.filter(r=>!(r.bodyId===body.id&&r.bodyGen===gen(body)));
    surge(body.x,body.y,LIMITS.surgeRadius,LIMITS.surgeDamage,body.team,by,body.id,'soulsurge');
    state.counters.surge++;
    return;
   }
   const x=body.x,y=body.y,fee=(body.d?.hp||body.model?.totalHP||0)*.06;
   if(!(fee>0))return;
   for(const s of world().ships||[]){
    if(!s||s===body||s.alive===false||s.isWreck)continue;
    const parts=s.model?.blueprint?.parts;
    if(!Array.isArray(parts))continue;
    for(let p=0;p<parts.length;p++){
     if(parts[p].kind!=='soulthiefBell'||!supported(s,p))continue;
     const q=pose(s,p);
     if(Math.hypot(q.x-x,q.y-y)>LIMITS.bellRadius)continue;
     const repaired=host.repairSurviving?.(s,fee)||0;
     let restored=0;
     if(Array.isArray(s.shieldBanks)&&s.shieldBanks.length&&Number.isFinite(s.shieldCap)&&s.shieldCap>0){
      const share=s.shieldCap*.05/s.shieldBanks.length;
      for(const bank of s.shieldBanks){if(!bank||!bank.online||!Number.isFinite(bank.energy))continue;const cap=Number.isFinite(bank.cap)?bank.cap:s.shieldCap/4,room=Math.max(0,cap-bank.energy),add=Math.min(room,share);if(add>0){bank.energy+=add;restored+=add;}}
      if(restored>0)s.shield=s.shieldBanks.reduce((n,bank)=>n+(Number.isFinite(bank.energy)?bank.energy:0),0);
     }
     if(repaired>0||restored>0)state.counters.healed++;
    }
   }
  }
  function onHit(e){
   const round=e?.round,meta=round?.gravetide;
   if(!meta)return false;
   if(!['requiemLash','graveflare','censerTether'].includes(meta.kind))return true;
   const kit=weapons[meta.kind];
   // A launched rite round is one-shot. Consume its paid payload before any
   // contact check so shield, penetration or repeat notices cannot cast twice.
   if(!int(meta.ownerId,1)||!int(meta.ownerGen)||!int(meta.mountPart)||!num(meta.budget,0,kit.ammoCost))return false;
   if(!(meta.budget>0))return true;
   round.gravetide={...meta,budget:0};
   refresh();
   const source=ships.get(meta.ownerId+':'+meta.ownerGen),target=e.target||e.body;
   if(!source||!target||![0,1].includes(round.team)||round.team!==source.team||source.model?.blueprint?.parts?.[meta.mountPart]?.kind!==meta.kind||!supported(source,meta.mountPart)||target.transit||target.warp>0||target.alive===false||bodies.get(bodyKey(target))!==target)return true;
   const start=pose(source,meta.mountPart);
   if(meta.kind==='requiemLash'){
    if(e.contactKind!=='wreck'||e.shieldBlocked||Number.isInteger(e.shieldIndex)||target.isWreck!==true||e.mountPart!==meta.mountPart||state.channels.length>=LIMITS.rows){state.counters.blocked++;return true;}
    if(Math.hypot(start.x-target.x,start.y-target.y)>kit.range+50||state.channels.some(r=>r.bodyId===target.id&&r.bodyGen===gen(target))||!line(start,{x:target.x,y:target.y},[source,target])){state.counters.blocked++;return true;}
    state.channels.push({id:++state.serial,ownerId:source.id,ownerGen:gen(source),mountPart:meta.mountPart,bodyId:target.id,bodyGen:gen(target),bodyKind:'wreck',expires:now()+LIMITS.channelGuard,progress:0});
    effect('requiemLash',source,meta.mountPart,[start,{x:target.x,y:target.y}],10);
    return true;
   }
   if(meta.kind==='graveflare'){
    if(e.contactKind!=='wreck')return true; // an ordinary impact still strikes like a shell
    if(target.isWreck!==true||e.shieldBlocked||e.mountPart!==meta.mountPart||state.flares.length>=LIMITS.rows){state.counters.blocked++;return true;}
    const at=Number.isFinite(e.point?.x)&&Number.isFinite(e.point?.y)?e.point:{x:target.x,y:target.y};
    if(Math.hypot(start.x-target.x,start.y-target.y)>kit.range+50||state.flares.some(r=>r.bodyId===target.id&&r.bodyGen===gen(target))||host.wreckEligible&&!host.wreckEligible(target)){state.counters.blocked++;return true;}
    state.flares.push({id:++state.serial,ownerId:source.id,ownerGen:gen(source),mountPart:meta.mountPart,bodyId:target.id,bodyGen:gen(target),bodyKind:'wreck',x:at.x,y:at.y,team:source.team,expires:now()+LIMITS.flareFuse});
    effect('graveflare',source,meta.mountPart,[start,at],8);
    return true;
   }
   // A censer anchor bites on hull or shield contact and stays bound there.
   if(e.contactKind==='wreck'||target.isWreck===true||e.mountPart!==meta.mountPart||target.team===source.team||state.tethers.length>=LIMITS.rows){state.counters.blocked++;return true;}
   if(Math.hypot(start.x-target.x,start.y-target.y)>kit.range+50||state.tethers.some(r=>r.ownerId===source.id&&r.ownerGen===gen(source)&&r.mountPart===meta.mountPart)||!line(start,{x:target.x,y:target.y},[source,target])){state.counters.blocked++;return true;}
   state.tethers.push({id:++state.serial,ownerId:source.id,ownerGen:gen(source),mountPart:meta.mountPart,bodyId:target.id,bodyGen:gen(target),bodyKind:'ship',cell:Number.isInteger(e.cell)?e.cell:-1,repairCredit:0,expires:now()+LIMITS.tetherSeconds});
   effect('censerTether',source,meta.mountPart,[start,{x:target.x,y:target.y}],9);
   return true;
  }
  function update(){
   if(!state.channels.length&&!state.puppets.length&&!state.tethers.length&&!state.flares.length)return;
   refresh(true);const step=dt(),time=now();
   state.channels=state.channels.filter(r=>{
    const s=owner(r),w=body(r),start=s&&pose(s,r.mountPart);
    if(!s||!w||!start||!supported(s,r.mountPart)||r.expires<=time||Math.hypot(start.x-w.x,start.y-w.y)>weapons.requiemLash.range+50||!line(start,{x:w.x,y:w.y},[s,w])||host.wreckEligible&&!host.wreckEligible(w)){state.counters.cancelled++;return false;}
    if(!power(s,r.mountPart,step*LIMITS.channelPowerPerSecond))return true;
    r.progress=Math.min(LIMITS.channelSeconds,r.progress+step);
    if(r.progress<LIMITS.channelSeconds)return true;
    if(teamPuppets(s.team)>=LIMITS.maxPuppetsPerTeam||!power(s,r.mountPart,LIMITS.titheEnergy))return true;
    const puppet=host.spawnPuppet?.(w,s,r.mountPart);
    if(!puppet||puppet.alive!==true){state.counters.blocked++;return false;}
    state.puppets.push({id:++state.serial,ownerId:s.id,ownerGen:gen(s),mountPart:r.mountPart,bodyId:puppet.id,bodyGen:gen(puppet),bodyKind:'ship',expires:time+LIMITS.puppetSeconds});
    refresh(true);
    if(ships.get(puppet.id+':'+gen(puppet))!==puppet)throw Error('Grave Tide puppet host returned an unregistered physical ship.');
    state.counters.raised++;effect('requiemLash-raise',s,r.mountPart,[start,{x:puppet.x,y:puppet.y}],14);
    return false;
   });
   state.puppets=state.puppets.filter(r=>{const b=body(r);if(!b)return false;if(r.expires<=time){host.retireBody?.(b,'grave tide puppet faded');state.counters.faded++;return false;}return true;});
   state.tethers=state.tethers.filter(r=>{
    const s=owner(r),t=body(r),start=s&&pose(s,r.mountPart);
    if(!s||!t||t.alive===false||!start||!supported(s,r.mountPart)||t.team===s.team||r.expires<=time||Math.hypot(start.x-t.x,start.y-t.y)>weapons.censerTether.range+50||!line(start,{x:t.x,y:t.y},[s,t]))return false;
    const where=(r.cell>=0&&host.point&&host.point(t,r.cell))||{x:t.x,y:t.y};
    const drained=host.drainShield&&host.drainShield(t,where,step*LIMITS.tetherDrainPerSecond)||0;
    if(drained<=0)return false; // the shield ended the tithe
    state.counters.drained+=drained;
    r.repairCredit+=drained*LIMITS.repairRatio;
    const whole=Math.floor(r.repairCredit);
    if(whole>=1)r.repairCredit-=host.repairSurviving&&host.repairSurviving(s,whole)||0;
    return true;
   });
   state.flares=state.flares.filter(r=>{
    if(r.expires>time)return true;
    const w=body(r);
    surge(w?w.x:r.x,w?w.y:r.y,LIMITS.flareRadius,LIMITS.flareDamage,r.team,r.team,r.ownerId,'graveflare');
    if(w&&w.alive!==false)host.retireBody&&host.retireBody(w,'grave flare detonation');
    return false;
   });
  }
  function renderData(){
   if(!state.channels.length&&!state.puppets.length&&!state.tethers.length&&!state.flares.length)return{channels:[],tethers:[],flares:[],puppets:[]};
   refresh();
   return{channels:state.channels.map(r=>{const s=owner(r),w=body(r),start=s&&pose(s,r.mountPart);return w&&start?{x0:start.x,y0:start.y,x1:w.x,y1:w.y,progress:Math.min(1,r.progress/LIMITS.channelSeconds)}:null;}).filter(Boolean),
    tethers:state.tethers.map(r=>{const s=owner(r),t=body(r),start=s&&pose(s,r.mountPart);return t&&start?{x0:start.x,y0:start.y,x1:t.x,y1:t.y}:null;}).filter(Boolean),
    flares:state.flares.map(r=>{const w=body(r);return{x:w?w.x:r.x,y:w?w.y:r.y};}),
    puppets:state.puppets.map(r=>{const b=body(r);return b?{x:b.x,y:b.y,r:b.r}:null;}).filter(Boolean)};
  }
  function status(b){return{version:VERSION,channels:state.channels.filter(r=>r.ownerId===b.id&&r.ownerGen===gen(b)).length,puppets:state.puppets.filter(r=>r.ownerId===b.id&&r.ownerGen===gen(b)).length};}
  function clear(){state=empty();indexTick=null;bodies.clear();ships.clear();}
  function restore(input){const next=validate(input);state=next;indexTick=null;bodies.clear();ships.clear();}
  return Object.freeze({update,onHit,onDeath,validate,snapshot:()=>clone(state),capture:()=>clone(state),restore,clear,renderData,status,diagnostic:()=>({...clone(state.counters),channels:state.channels.length,puppets:state.puppets.length,tethers:state.tethers.length,flares:state.flares.length,version:VERSION})});
 }
 for(const s of specs)Object.freeze(s);Object.freeze(specs);Object.freeze(weapons);for(const kit of Object.values(weapons))Object.freeze(kit);
 Object.freeze(names);Object.freeze(faction);Object.freeze(profile);Object.freeze(doctrine);Object.freeze(LIMITS);Object.freeze(colors);Object.freeze(assemblies);
 return{VERSION,faction,profile,doctrine,classes,colors,names,specs,weapons,goal,definition,nativeScale,preset,initMount,validateMount,updateMount,LIMITS,empty,validate,create};
});
