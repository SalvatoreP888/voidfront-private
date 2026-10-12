/* Obsidian Dominion: original broad naval hulls and physically mounted energy
 * batteries. This pure module requests shots; the ordered simulation owns
 * contacts, shields, power, magazines, recoil and connected material loss. */
(function(root,factory){const built=factory(),api=Object.freeze({...built,workerSource:()=>'('+factory.toString()+')()'});if(typeof module==='object'&&module.exports)module.exports=api;else root.VFObsidianDominion=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='dominion-v1',classes=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship'];
 const colors=['#000000','#535963','#191d25','#bfc7cc','#f18470','#b98c65','#0c1118','#eef1eb','#932b34','#f4f5ed'];
 const names=Object.fromEntries(classes.map((type,i)=>[type,['Cinder interceptor','Warrant bomber','Bastille escort','Edict line destroyer','Tribunal cruiser','Black Assize battleship','Mandate wing carrier','Iron Verdict command ship'][i]]));
 const faction={key:'dominion',name:'Obsidian Dominion',theme:'Broad stepped casemates, transverse white armor bands, recessed red command lights and open wing gantries',weapon:'Solar turbolances / siege columns / needle interceptor lasers / order barrage racks',colors,names,allowed:classes,engines:[[-.69,-.29],[-.69,.29]],mounts:[[.61,-.30],[.61,.30],[.43,0]],width:.53,decks:6};
 const profile={name:faction.name,deployLabel:faction.name,descriptor:'Slow armored line ships build a broad gunnery wall. Nearby escorts and tiny interceptors screen the wind-up of forward siege columns.',short:'dominion',color:colors[4],pressure:82,palette:colors,names,defaultDoctrine:'balanced',home:['battleship','carrier','destroyer'],relief:['battleship','carrier','cruiser','destroyer'],front:['battleship','destroyer','cruiser','frigate','carrier','destroyer'],fighterWave:14,bomberWave:4,bomberEvery:4,reliefPeriod:96,siteWing:10};
 const doctrine={name:'Casemate battle wall',detail:'Heavy hulls hold slow bow-on siege stations across the local front. Escorts cover their flanks; interceptors clear nearby threats before rejoining the screen.',range:.86,flank:.04,band:.10,escape:28,breakScale:1.05,passScale:.95,leadScale:1.05,commit:1.15,bomberBias:.52,screenBias:.86};
 const specs=[
  ['solarTurbolance','Solar Turbolance','Weapons',2,1,245,2.4,16,0,'Heavy tracked energy bolts. Physical flight leaves time to evade and real cover absorbs the bolt; a slow traverse exposes flank approaches.','#ffba82'],
  ['siegeColumnEmitter','Siege Column Emitter','Weapons',3,2,255,4.2,30,0,'Forward siege ray with a 2.2-second powered wind-up. Live shields and the first physical obstruction stop its beam; cutting the emitter cancels the charge.','#fff0d8'],
  ['needleInterceptorLaser','Needle Interceptor Laser','Weapons',1,1,205,1.0,6,0,'Short-range energy-fed defense ray for incoming ordnance and tiny craft. No ammunition, but real line of sight, power and recovery are required.','#fa777e'],
  ['orderBarrageRack','Order Barrage Rack','Weapons',2,2,220,2.6,7,0,'Four simultaneous physical missiles in a broad ordered wave. Each launch consumes four magazine units; interception, armor and cover remain effective.','#e9d3ad']
 ];
 const weapons={
  solarTurbolance:{expansion:true,fleet:'dominion',kind:'energy',damage:62,range:2600,speed:610,cd:3.8,energy:14,energyOnly:true,ammoCost:0,penetration:.3,arc:1.7,tracking:1.0,mass:.012,shield:1.1},
  siegeColumnEmitter:{expansion:true,fleet:'dominion',capital:true,kind:'laser',beam:true,damage:190,range:3300,speed:0,cd:10.5,charge:2.2,energy:60,energyOnly:true,ammoCost:0,penetration:0,arc:.14,tracking:.26,mass:0,shield:1,beamLife:.24},
  needleInterceptorLaser:{expansion:true,fleet:'dominion',kind:'pd',beam:true,pointDefense:true,damage:22,range:780,speed:0,cd:.42,energy:5,energyOnly:true,ammoCost:0,penetration:0,arc:Math.PI*2,tracking:6.2,mass:0,shield:.75,beamLife:.075},
  orderBarrageRack:{expansion:true,fleet:'dominion',capital:true,kind:'rocket',damage:132,range:2050,speed:250,cd:8.4,energy:12,ammoCost:4,penetration:.6,arc:1.1,tracking:.85,mass:.028,pellets:4,spread:.16,splash:20}
 };
 // Eight separately authored material outlines. The bow points right (+X).
 // Open gantries and the stepped capital notches are genuinely empty cells.
 // The asymmetrical interceptor, transverse escort and split-keel command
 // ship deliberately avoid wedge capitals and franchise fighter silhouettes.
 const assemblies=[
  {ratio:1.0,rects:[[.15,.31,.76,.68],[.12,.18,.36,.77],[.53,.19,.72,.40],[.62,.57,.87,.80]],guns:[['needleInterceptorLaser',.70,.42],['needleInterceptorLaser',.73,.65]],core:[.42,.47]},
  {ratio:.94,rects:[[.12,.36,.87,.65],[.24,.18,.82,.35],[.24,.63,.66,.84],[.36,.26,.54,.76],[.71,.43,.92,.59]],guns:[['orderBarrageRack',.70,.47],['needleInterceptorLaser',.58,.74]],core:[.40,.48]},
  {ratio:1.0,rects:[[.12,.35,.88,.65],[.29,.14,.52,.85],[.61,.22,.84,.38],[.61,.63,.84,.79],[.73,.38,.92,.61]],guns:[['solarTurbolance',.78,.29],['solarTurbolance',.78,.71],['needleInterceptorLaser',.41,.20],['needleInterceptorLaser',.41,.78]],core:[.42,.49]},
  {ratio:.89,rects:[[.13,.23,.76,.77],[.29,.14,.61,.26],[.29,.74,.61,.86],[.73,.30,.91,.45],[.73,.57,.89,.72]],guns:[['siegeColumnEmitter',.73,.37],['solarTurbolance',.51,.25],['solarTurbolance',.51,.73],['orderBarrageRack',.67,.62],['needleInterceptorLaser',.28,.29],['needleInterceptorLaser',.28,.71]],core:[.40,.50]},
  {ratio:1.04,rects:[[.10,.24,.34,.76],[.28,.38,.90,.63],[.29,.14,.79,.31],[.31,.70,.85,.86],[.68,.26,.81,.75],[.80,.43,.94,.59]],guns:[['siegeColumnEmitter',.81,.49],['solarTurbolance',.69,.23],['solarTurbolance',.73,.78],['orderBarrageRack',.43,.46],['needleInterceptorLaser',.24,.28],['needleInterceptorLaser',.25,.72],['needleInterceptorLaser',.75,.63]],core:[.51,.52]},
  {ratio:1.02,rects:[[.10,.28,.90,.72],[.19,.15,.42,.31],[.18,.69,.42,.86],[.55,.13,.79,.33],[.56,.67,.82,.88],[.77,.20,.92,.43],[.80,.58,.94,.82]],guns:[['siegeColumnEmitter',.77,.35],['siegeColumnEmitter',.81,.65],['solarTurbolance',.64,.23],['solarTurbolance',.65,.78],['solarTurbolance',.44,.45],['orderBarrageRack',.57,.53],['needleInterceptorLaser',.29,.23],['needleInterceptorLaser',.29,.77],['needleInterceptorLaser',.88,.49]],core:[.38,.49]},
  {ratio:1.10,rects:[[.11,.19,.29,.83],[.27,.19,.83,.35],[.28,.68,.91,.84],[.27,.44,.74,.59],[.60,.30,.74,.73],[.79,.23,.92,.44]],guns:[['solarTurbolance',.80,.29],['solarTurbolance',.86,.76],['orderBarrageRack',.66,.49],['needleInterceptorLaser',.27,.24],['needleInterceptorLaser',.27,.78],['needleInterceptorLaser',.70,.33],['needleInterceptorLaser',.72,.70]],core:[.39,.51],hangars:[[.45,.27],[.49,.76],[.66,.55]]},
  {ratio:1.06,rects:[[.10,.19,.31,.83],[.27,.16,.79,.39],[.29,.58,.92,.83],[.31,.42,.88,.54],[.61,.27,.77,.72],[.77,.23,.91,.36],[.85,.65,.96,.78]],guns:[['siegeColumnEmitter',.80,.29],['siegeColumnEmitter',.82,.71],['siegeColumnEmitter',.77,.48],['solarTurbolance',.53,.25],['solarTurbolance',.54,.73],['orderBarrageRack',.46,.47],['orderBarrageRack',.69,.65],['needleInterceptorLaser',.25,.24],['needleInterceptorLaser',.25,.76],['needleInterceptorLaser',.72,.36],['needleInterceptorLaser',.76,.60]],core:[.38,.30],hangars:[[.40,.71]]}
 ];
 function preset(type,C){
  const index=classes.indexOf(type),shape=assemblies[index];if(!shape)throw Error('Dominion does not build '+type+'.');
  const width=C.widths[type],height=Math.max(12,Math.round(width*shape.ratio)),mask=new Uint8Array(width*height),used=new Uint8Array(mask.length),parts=[];
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){const u=(x+.5)/width,v=(y+.5)/height;if(shape.rects.some(([a,b,c,d])=>u>=a&&u<=c&&v>=b&&v<=d))mask[x+y*width]=1;}
  function install(kind,at,rotation=0){const size=C.size({kind,rotation});let best=null,score=Infinity;
   for(let y=1;y<height-size.h;y++)for(let x=1;x<width-size.w;x++){let fits=true;for(let yy=y;yy<y+size.h&&fits;yy++)for(let xx=x;xx<x+size.w;xx++)if(!mask[xx+yy*width]||used[xx+yy*width]){fits=false;break;}const distance=(x+size.w/2-at[0]*width)**2+(y+size.h/2-at[1]*height)**2;if(fits&&distance<score){score=distance;best={kind,x,y,rotation};}}
   if(!best)throw Error('Dominion '+type+' has no room for '+kind);parts.push(best);for(let y=best.y;y<best.y+size.h;y++)for(let x=best.x;x<best.x+size.w;x++)used[x+y*width]=1;
  }
  install('reactor',shape.core);install('bridge',[.43,.51]);install('warp',[.26,.51]);
  for(const[kind,x,y]of shape.guns)install(kind,[x,y]);
  for(const bay of shape.hangars||[])install('hangar',bay);
  install('thruster',[.16,.34]);install('thruster',[.16,.67]);install('maneuver',[.29,.25]);install('maneuver',[.32,.76],2);
  install('battery',[.49,.31]);install('cooler',[.51,.67]);install('crew',[.53,.51]);install('sensor',[.75,.52]);
  if(index>0)install('ammo',[.37,.60]);if(index>=3){install('ammo',[.45,.65]);install('shield',[.37,.43]);install('repair',[.24,.45]);install('blastBulkhead',[.28,.63]);install('isolationBus',[.44,.55]);}
  if(index>=4)install('battery',[.52,.75]);if(index>=5)install('cooler',[.56,.35]);
  for(let generation=80;generation<parts.reduce((sum,p)=>sum+C.catalog[p.kind].power,0)+8;generation+=80)install('reactor',[.51,.48]);
  if(index>=2)install('ventPanel',[.30,.78],1);
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++)if(mask[x+y*width]&&!used[x+y*width]){const edge=!mask[x-1+y*width]||!mask[x+1+y*width]||!mask[x+(y-1)*width]||!mask[x+(y+1)*width];parts.push({kind:edge?(index>=3?'heavyArmor':'armor'):Math.abs(y-height*.5)<1?'corridor':'frame',x,y,rotation:0});}
  const bp=C.normalize({magic:'VF-SHIP',version:C.VERSION,name:names[type],faction:'dominion',shipClass:type,width,height,parts}),report=C.analyze(bp);
  if(!report.valid||report.generation<report.power)throw Error('Invalid Dominion '+type+': '+report.errors.join(' '));return bp;
 }
 function initMount(){return{charging:false,charge:0,targetId:0};}
 function validateMount(m,kit){
  if(!m||Object.keys(m).some(k=>!['angle','cooldown','heat','beam','charging','charge','targetId','scanTick'].includes(k))||!Number.isFinite(m.angle)||!Number.isFinite(m.cooldown)||m.cooldown<0||m.cooldown>kit.cd*20||!Number.isFinite(m.heat)||m.heat<0||m.heat>4||typeof m.charging!=='boolean'||!Number.isFinite(m.charge)||m.charge<0||m.charge>(kit.charge||0)||!Number.isSafeInteger(m.targetId)||m.targetId<0||m.scanTick!==undefined&&(!Number.isSafeInteger(m.scanTick)||m.scanTick<0)||m.charging&&(!kit.charge||m.charge<=0||m.targetId===0)||!m.charging&&m.charge!==0)throw Error('A saved Dominion mount is invalid.');return m;
 }
 function updateMount(m,kit,host){
  const dt=host.dt;m.cooldown=Math.max(0,m.cooldown-dt);m.heat=Math.max(0,m.heat-dt*host.cooling);if(m.beam)m.beam.left=Math.max(0,m.beam.left-dt);
  function cancel(){m.charging=false;m.charge=0;}
  if(!host.online){cancel();return false;}if(m.cooldown>0||m.heat>1.4){cancel();return false;}
  if(!host.ready()){cancel();return false;}const solution=host.solution();if(!solution){cancel();return false;}
  if(m.targetId!==solution.id){cancel();m.targetId=solution.id;}
  if(kit.charge){if(!m.charging){m.charging=true;m.charge=kit.charge;}m.charge=Math.max(0,m.charge-dt);if(m.charge>0)return false;}
  const fired=host.fire(solution,{pellets:kit.pellets||1,spread:kit.spread||0});cancel();if(!fired)return false;
  m.cooldown=kit.cd*host.cycle;m.heat+=kit.charge?.38:.20;return true;
 }
 function nativeScale(ship){return ship.componentCustom||classes.indexOf(ship.type)<2?1:Math.max(1,Math.min(4,ship.d.damage/170));}
 function definition(base,type){
  const i=classes.indexOf(type);if(i<0)return base;const range=Math.max(...assemblies[i].guns.map(([kind])=>weapons[kind].range));
  return{...base,range,sensor:Math.max(base.sensor,range+250),...(i>=3?{v:base.v*.78,a:base.a*.74,turn:base.turn*.68}:i===2?{v:base.v*.9,a:base.a*.9,turn:base.turn*.86}:{} )};
 }
 function goal(s,t,d,p,nearby,time){
  if(s.order||s.retreating||s.transit||s.warp>0)return null;
  const side=p.side||1,a=Math.atan2(t.y-s.y,t.x-s.x),distance=Math.hypot(t.x-s.x,t.y-s.y);
  let leader=null,best=Infinity;
  for(const ally of nearby)if(ally!==s&&ally.alive&&ally.team===s.team&&!ally.transit&&ally.warp<=0&&['cruiser','battleship','carrier','flagship'].includes(ally.type)){const r=Math.hypot(ally.x-s.x,ally.y-s.y);if(r<best||r===best&&ally.id<(leader?.id||Infinity)){leader=ally;best=r;}}
  if(s.type==='fighter'){
   // Fighters still perform host-owned physical passes and evasive thrust;
   // this local station controls where an uncommitted screen regroups.
   if(p.phase==='Break'&&time<p.phaseUntil)return null;
   if(leader&&distance>d.range*1.35){const bearing=Math.atan2(t.y-leader.y,t.x-leader.x),forward=leader.r+230,lateral=side*(leader.r+130+(s.id%4)*45);p.phase='Interceptor screen';p.reason='Covering only a nearby observed casemate hull; close threats retain normal attack passes.';return{x:leader.x+Math.cos(bearing)*forward-Math.sin(bearing)*lateral,y:leader.y+Math.sin(bearing)*forward+Math.cos(bearing)*lateral};}return null;
  }
  if(s.type==='bomber'){if(p.phase==='Break'&&time<p.phaseUntil)return{x:p.anchorX,y:p.anchorY};if(distance<t.r+260){p.phase='Break';p.phaseUntil=time+3.4;p.anchorX=s.x-Math.cos(a)*620-Math.sin(a)*side*220;p.anchorY=s.y-Math.sin(a)*620+Math.cos(a)*side*220;return{x:p.anchorX,y:p.anchorY};}p.phase='Barrage attack pass';p.reason='Opening a finite missile wave ahead of the casemate firing wall, then clearing the approach.';return{x:t.x-Math.cos(a)*540-Math.sin(a)*side*240,y:t.y-Math.sin(a)*540+Math.cos(a)*side*240};}
  if(s.type==='frigate'&&leader){const bearing=Math.atan2(t.y-leader.y,t.x-leader.x),lateral=side*(leader.r+280+(s.id%3)*65),forward=leader.r+90;p.phase='Casemate flank screen';p.reason='Covering a nearby capital flank without crossing its forward siege lane.';return{x:leader.x+Math.cos(bearing)*forward-Math.sin(bearing)*lateral,y:leader.y+Math.sin(bearing)*forward+Math.cos(bearing)*lateral,stop:true};}
  const range=Math.max(t.r+s.r+150,d.range*(s.type==='carrier'?.94:.83)),lane=side*(1+s.id%4)*145,bearing=Math.atan2(s.y-t.y,s.x-t.x);
  p.holding=Math.abs(distance-range)<range*.1;p.phase=p.holding?'Hold siege wall':'Form siege wall';p.reason='Slow bow-on stations distribute the local gunnery wall while preserving forward beam lanes.';
  return{x:t.x+Math.cos(bearing)*range-Math.sin(bearing)*lane,y:t.y+Math.sin(bearing)*range+Math.cos(bearing)*lane,stop:true};
 }
 function freeze(value){if(value&&typeof value==='object'){for(const child of Object.values(value))freeze(child);Object.freeze(value);}return value;}
 return freeze({VERSION,classes,faction,profile,doctrine,specs,weapons,assemblies,preset,initMount,validateMount,updateMount,nativeScale,definition,goal});
});
