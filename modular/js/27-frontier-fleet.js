/* Frontier Defense Command: original authored assemblies and finite mounted
 * kinetic systems. Pure construction/controller decisions; the host retains
 * projectile contacts, ammo, power, recoil, damage and the 1/60 s clock. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFFrontier=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='frontier-v1',classes=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship'];
 const colors=['#000000','#91a1ad','#273946','#718899','#bcdfef','#d9c6a2','#131f2c','#d5e2e9','#516879','#e7f4fb'];
 const names=Object.fromEntries(classes.map((c,i)=>[c,['Kestrel interceptor','Breachfin bomber','Palisade escort','Anvil destroyer','Longwatch cruiser','Iron Meridian battleship','Depot carrier','Resolute command ship'][i]]));
 const faction={key:'frontier',name:'Frontier Defense Command',theme:'Stepped industrial keels, exposed service decks and forward accelerator cradles',weapon:'Spinal mass drivers / breaching torpedoes / interceptor flak / burst gauss',colors,names,allowed:classes,engines:[[-.70,-.23],[-.70,.23]],mounts:[[.65,0],[.21,-.27],[.21,.27]],width:.36,decks:5};
 const profile={name:faction.name,deployLabel:faction.name,descriptor:'Combined-arms task forces: escorts screen deliberate forward mass-driver lanes; bombers exploit the edges of the enemy line.',short:'frontier',color:colors[4],pressure:78,palette:colors,names,defaultDoctrine:'balanced',home:['carrier','battleship','destroyer'],relief:['carrier','battleship','cruiser','frigate'],front:['battleship','cruiser','destroyer','frigate','frigate','carrier'],fighterWave:12,bomberWave:6,bomberEvery:3,reliefPeriod:84,siteWing:8};
 const doctrine={name:'Screened accelerator line',detail:'Forward capital firing lanes, escorts ahead of nearby heavy hulls, and bomber strikes around screen edges.',range:.78,flank:.12,band:.14,escape:25,breakScale:1.1,passScale:1.15,leadScale:1.1,commit:1.1,bomberBias:.68,screenBias:.58};
 const specs=[
  ['spinalMassDriver','Spinal Mass Driver','Weapons',4,1,255,4.5,24,0,'Fixed forward accelerator. Holds alignment during a 1.6-second powered charge, then fires a heavy armor penetrator with real muzzle recoil. Needs ammo.','#c4e4f4'],
  ['siegeKineticTorpedo','Siege Kinetic Torpedo','Weapons',2,2,220,2.2,6,0,'Slow, unguided and interceptable breaching torpedo. Heavy casing penetrates local material before its confined blast. Uses four magazine units.','#d3b58a'],
  ['interceptorFlakRing','Interceptor Flak Ring','Weapons',1,1,200,1.0,5,0,'Short-range rotating interceptor. Fires three physical canister pellets at approaching ordnance or strike craft. Cover blocks fire; magazines can run dry.','#b9d6de'],
  ['burstGaussBattery','Burst Gauss Battery','Weapons',2,1,230,1.8,8,0,'Three individually powered kinetic shots, spaced 0.12 seconds apart. Each shot consumes ammunition and recoils at its surviving mount; losing support cancels the burst.','#dae9ed']
 ];
 const weapons={
  spinalMassDriver:{frontier:true,capital:true,kind:'rail',damage:180,range:3400,speed:1200,cd:7.2,charge:1.6,energy:32,ammoCost:1,penetration:7,arc:.12,tracking:.5,mass:.055},
  siegeKineticTorpedo:{frontier:true,capital:true,kind:'rocket',damage:90,range:2200,speed:275,cd:5.4,energy:8,ammoCost:4,penetration:2.4,arc:.50,tracking:1.1,mass:.10,splash:28},
  interceptorFlakRing:{frontier:true,kind:'pd',damage:54,range:650,speed:1900,cd:.7,energy:3,ammoCost:3,penetration:0,arc:Math.PI*2,tracking:5.2,pellets:3,spread:.024,mass:.003},
  burstGaussBattery:{frontier:true,kind:'gauss',damage:18,range:1650,speed:900,cd:2.3,energy:4,ammoCost:1,penetration:1.1,arc:Math.PI*2,tracking:2.6,burst:3,gap:.12,mass:.009}
 };
 // Rectangles describe occupied material, never decorative silhouettes. Every
 // class has its own deck plan, service gaps, weapon cradles and hangar layout.
 const assemblies=[
  {ratio:.86,rects:[[.12,.35,.91,.65],[.15,.19,.40,.44],[.23,.58,.52,.81],[.63,.29,.80,.70]],guns:[['burstGaussBattery',.80,.50]],core:[.48,.48]},
  {ratio:.88,rects:[[.12,.40,.88,.60],[.15,.21,.77,.37],[.15,.63,.87,.80],[.28,.29,.46,.71],[.63,.30,.76,.70]],guns:[['siegeKineticTorpedo',.70,.72],['burstGaussBattery',.78,.49]],core:[.40,.49]},
  {ratio:.65,rects:[[.10,.37,.92,.63],[.15,.22,.48,.41],[.22,.60,.57,.79],[.66,.24,.86,.68]],guns:[['burstGaussBattery',.82,.46],['interceptorFlakRing',.42,.29],['interceptorFlakRing',.47,.70]],core:[.43,.50]},
  {ratio:.70,rects:[[.09,.33,.88,.67],[.12,.21,.38,.79],[.61,.19,.80,.81],[.77,.27,.94,.45],[.77,.55,.91,.74]],guns:[['spinalMassDriver',.78,.37],['siegeKineticTorpedo',.71,.69],['burstGaussBattery',.53,.50],['interceptorFlakRing',.31,.24],['interceptorFlakRing',.31,.75]],core:[.39,.50]},
  {ratio:.72,rects:[[.09,.36,.91,.64],[.12,.18,.29,.82],[.29,.22,.56,.34],[.37,.29,.47,.73],[.31,.66,.59,.79],[.64,.21,.82,.79],[.78,.26,.95,.42],[.78,.57,.92,.74]],guns:[['spinalMassDriver',.79,.34],['spinalMassDriver',.79,.65],['siegeKineticTorpedo',.66,.52],['burstGaussBattery',.49,.48],['interceptorFlakRing',.42,.25],['interceptorFlakRing',.43,.73]],core:[.31,.48]},
  {ratio:.74,rects:[[.09,.30,.75,.70],[.13,.16,.30,.84],[.36,.17,.55,.38],[.40,.61,.61,.84],[.63,.21,.93,.39],[.68,.62,.95,.81],[.64,.30,.78,.72]],guns:[['spinalMassDriver',.81,.30],['spinalMassDriver',.84,.72],['siegeKineticTorpedo',.58,.44],['siegeKineticTorpedo',.58,.60],['burstGaussBattery',.45,.27],['burstGaussBattery',.46,.75],['interceptorFlakRing',.25,.24],['interceptorFlakRing',.25,.75]],core:[.38,.49]},
  {ratio:.84,rects:[[.09,.39,.91,.61],[.10,.17,.29,.83],[.24,.19,.80,.34],[.24,.67,.85,.82],[.36,.28,.46,.72],[.68,.27,.79,.73]],guns:[['burstGaussBattery',.81,.25],['burstGaussBattery',.84,.75],['siegeKineticTorpedo',.81,.48],['interceptorFlakRing',.27,.22],['interceptorFlakRing',.27,.77],['interceptorFlakRing',.72,.32],['interceptorFlakRing',.73,.69]],core:[.33,.49],hangars:[[.49,.26],[.53,.75]]},
  {ratio:.79,rects:[[.08,.32,.82,.68],[.10,.15,.28,.85],[.30,.18,.52,.36],[.39,.62,.66,.84],[.61,.17,.95,.32],[.67,.42,.96,.58],[.70,.68,.93,.83],[.64,.23,.79,.78]],guns:[['spinalMassDriver',.84,.24],['spinalMassDriver',.85,.50],['spinalMassDriver',.83,.75],['siegeKineticTorpedo',.59,.43],['siegeKineticTorpedo',.60,.60],['burstGaussBattery',.45,.24],['burstGaussBattery',.49,.74],['interceptorFlakRing',.24,.23],['interceptorFlakRing',.24,.76],['interceptorFlakRing',.72,.35],['interceptorFlakRing',.74,.64]],core:[.36,.48],hangars:[[.38,.49]]}
 ];
 function preset(type,C){
  const index=classes.indexOf(type),shape=assemblies[index];if(!shape)throw Error('Frontier does not build '+type+'.');
  const width=C.widths[type],height=Math.max(12,Math.round(width*shape.ratio)),mask=new Uint8Array(width*height),used=new Uint8Array(mask.length),parts=[];
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){const u=(x+.5)/width,v=(y+.5)/height;if(shape.rects.some(([a,b,c,d])=>u>=a&&u<=c&&v>=b&&v<=d))mask[x+y*width]=1;}
  function install(kind,at,rotation=0){const size=C.size({kind,rotation});let best=null,score=Infinity;
   for(let y=1;y<height-size.h;y++)for(let x=1;x<width-size.w;x++){let fits=true;for(let yy=y;yy<y+size.h&&fits;yy++)for(let xx=x;xx<x+size.w;xx++)if(!mask[xx+yy*width]||used[xx+yy*width]){fits=false;break;}const d=(x+size.w/2-at[0]*width)**2+(y+size.h/2-at[1]*height)**2;if(fits&&d<score){score=d;best={kind,x,y,rotation};}}
   if(!best)throw Error('Frontier '+type+' has no room for '+kind);parts.push(best);for(let y=best.y;y<best.y+size.h;y++)for(let x=best.x;x<best.x+size.w;x++)used[x+y*width]=1;
  }
  install('reactor',shape.core);install('bridge',[.53,.49]);install('warp',[.27,.48]);
  for(const [kind,x,y]of shape.guns)install(kind,[x,y]);
  for(const bay of shape.hangars||[])install('hangar',bay);
  if(index>=2){install('shield',[.49,.60]);install('repair',[.29,.50]);install('blastBulkhead',[.38,.40]);}
  install('thruster',[.15,.35]);install('thruster',[.17,.64]);install('maneuver',[.28,.24]);install('maneuver',[.39,.76],2);
  install('battery',[.40,.30]);if(index>=4)install('battery',[.42,.70]);install('cooler',[.41,.62]);install('crew',[.54,.55]);install('sensor',[.62,.45]);
  install('ammo',[.65,.54]);if(index>=3)install('ammo',[.48,.66]);if(index>=5)install('ammo',[.48,.34]);
  // Extra generation is real occupied reactor volume, including weapon draw.
  for(let generation=80;generation<parts.reduce((n,p)=>n+C.catalog[p.kind].power,0)+4;generation+=80)install('reactor',[.35,.58]);
  if(index>=2)install('isolationBus',[.38,.51]);install('ventPanel',[.31,.80],1);
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++)if(mask[x+y*width]&&!used[x+y*width]){const edge=!mask[x-1+y*width]||!mask[x+1+y*width]||!mask[x+(y-1)*width]||!mask[x+(y+1)*width];parts.push({kind:edge?(index>=5?'heavyArmor':'armor'):Math.abs(y-height*.5)<1?'corridor':'frame',x,y,rotation:0});}
  const bp=C.normalize({magic:'VF-SHIP',version:C.VERSION,name:names[type],faction:'frontier',shipClass:type,width,height,parts}),report=C.analyze(bp);
  if(!report.valid||report.generation<report.power)throw Error('Invalid Frontier '+type+': '+report.errors.join(' '));return bp;
 }
 function initMount(){return{charging:false,charge:0,burstLeft:0,burstTimer:0,targetId:0};}
 function validateMount(m,kit){
  if(Object.keys(m).some(k=>!['angle','cooldown','heat','beam','charging','charge','burstLeft','burstTimer','targetId','scanTick'].includes(k))||typeof m.charging!=='boolean'||!Number.isFinite(m.charge)||m.charge<0||m.charge>(kit.charge||0)||!Number.isSafeInteger(m.burstLeft)||m.burstLeft<0||m.burstLeft>(kit.burst||1)-1||!Number.isFinite(m.burstTimer)||m.burstTimer<0||m.burstTimer>(kit.gap||0)||!Number.isSafeInteger(m.targetId)||m.targetId<0||m.scanTick!==undefined&&(!Number.isSafeInteger(m.scanTick)||m.scanTick<0)||m.charging&&(m.charge<=0||!kit.charge||!m.targetId)||m.burstLeft&&(!kit.burst||m.charging||!m.targetId))throw Error('A saved Frontier mount is invalid.');
  return m;
 }
 // Only per-mount saved timers advance here. Targeting and firing are host
 // callbacks that inspect the current physical assembly and shared indices.
 function updateMount(m,kit,host){
  const dt=host.dt;m.cooldown=Math.max(0,m.cooldown-dt);m.heat=Math.max(0,m.heat-dt*host.cooling);m.burstTimer=Math.max(0,m.burstTimer-dt);
  function cancel(){if(m.burstLeft)m.cooldown=Math.max(m.cooldown,kit.cd*host.cycle);m.charging=false;m.charge=0;m.burstLeft=0;m.burstTimer=0;}
  if(!host.online){cancel();return false;}
  // Idle recovery advances authoritative timers without doing contact work.
  // Pending bursts/charges still validate their live target and support.
  if(m.cooldown>0&&!m.burstLeft||m.heat>1.4)return false;
  if(!host.ready()){cancel();return false;}
  const solution=host.solution();if(!solution){cancel();return false;}
  if(m.targetId!==solution.id){cancel();m.targetId=solution.id;}
  if(m.cooldown>0&&!m.burstLeft||m.heat>1.4)return false;
  if(kit.charge){if(!m.charging){m.charging=true;m.charge=kit.charge;}m.charge=Math.max(0,m.charge-dt);if(m.charge>0)return false;}
  if(m.burstLeft&&m.burstTimer>0)return false;
  if(!host.fire(solution)){cancel();return false;}
  m.charging=false;m.charge=0;m.heat+=.16;
  if(kit.burst){m.burstLeft=m.burstLeft?m.burstLeft-1:kit.burst-1;m.burstTimer=m.burstLeft?kit.gap:0;}
  if(!m.burstLeft)m.cooldown=kit.cd*host.cycle;
  return true;
 }
 function nativeScale(ship){return ship.componentCustom||classes.indexOf(ship.type)<2?1:Math.max(1,Math.min(4,ship.d.damage/170));}
 function definition(base,type){const i=classes.indexOf(type);if(i<0)return base;const range=i===0?800:i===1?1500:Math.max(...assemblies[i].guns.map(([k])=>weapons[k].range));return{...base,range,sensor:Math.max(base.sensor,range+250),...(i>=3?{v:base.v*.9,a:base.a*.9,turn:base.turn*.85}:{})};}
 function goal(s,t,d,p,nearby,time){
  if(s.order||s.retreating||s.transit||s.warp>0||s.type==='fighter')return null;
  const a=Math.atan2(t.y-s.y,t.x-s.x),side=p.side||1;
  if(s.type==='bomber'){if(p.phase==='Break'&&time<p.phaseUntil)return{x:p.anchorX,y:p.anchorY};if(Math.hypot(t.x-s.x,t.y-s.y)<t.r+220){p.phase='Break';p.phaseUntil=time+3;p.anchorX=s.x-Math.cos(a)*520-Math.sin(a)*side*320;p.anchorY=s.y-Math.sin(a)*520+Math.cos(a)*side*320;return{x:p.anchorX,y:p.anchorY};}p.phase='Screen-edge strike';p.reason='Approaching outside the enemy forward screen, then clearing the torpedo lane.';return{x:t.x-Math.cos(a)*500-Math.sin(a)*side*400,y:t.y-Math.sin(a)*500+Math.cos(a)*side*400};}
  if(['frigate','destroyer'].includes(s.type)){
   let leader=null,best=Infinity;for(const ally of nearby)if(ally!==s&&ally.alive&&ally.team===s.team&&!ally.transit&&ally.warp<=0&&['cruiser','battleship','carrier','flagship'].includes(ally.type)){const dd=Math.hypot(ally.x-s.x,ally.y-s.y);if(dd<best||dd===best&&ally.id<(leader?.id||Infinity)){leader=ally;best=dd;}}
   if(leader){const bearing=Math.atan2(t.y-leader.y,t.x-leader.x),forward=leader.r+Math.min(450,d.range*.28),lateral=side*(leader.r+110+(s.id%3)*80),x=leader.x+Math.cos(bearing)*forward-Math.sin(bearing)*lateral,y=leader.y+Math.sin(bearing)*forward+Math.cos(bearing)*lateral;p.holding=Math.hypot(x-s.x,y-s.y)<120;p.phase='Forward screen';p.reason='Covering a locally observed heavy hull while keeping its spinal firing lane open.';return{x,y,stop:true};}
  }
  const range=Math.max(t.r+s.r+120,d.range*(s.type==='carrier'?.85:.76)),bearing=Math.atan2(s.y-t.y,s.x-t.x),lane=side*(s.id%3)*70;p.holding=Math.abs(Math.hypot(t.x-s.x,t.y-s.y)-range)<range*.14;p.phase=p.holding?'Accelerator firing lane':'Establish accelerator line';p.reason='Keeping the bow toward the target while protecting space for the forward accelerators.';
  return{x:t.x+Math.cos(bearing)*range-Math.sin(bearing)*lane,y:t.y+Math.sin(bearing)*range+Math.cos(bearing)*lane,stop:true};
 }
 function freeze(v){if(v&&typeof v==='object'){for(const child of Object.values(v))freeze(child);Object.freeze(v);}return v;}
 return freeze({VERSION,classes,faction,profile,doctrine,specs,weapons,assemblies,preset,initMount,validateMount,updateMount,nativeScale,definition,goal});
});
