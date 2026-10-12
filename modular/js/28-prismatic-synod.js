/* Prismatic Synod: original ceramic arc hulls and shield-fed mounted systems.
 * Construction and timer decisions are pure. The authoritative host owns live
 * shield banks, finite power/ammo, occlusion, guidance, contacts and local burn. */
(function(root,factory){const built=factory(),api=Object.freeze({...built,workerSource:()=> '('+factory.toString()+')()'});if(typeof module==='object'&&module.exports)module.exports=api;else root.VFPrismaticSynod=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='synod-v1',classes=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship'];
 const colors=['#000000','#c2bad9','#332c52','#a69abf','#b8a7ff','#efbcff','#17132e','#e6dfff','#6550b4','#f4edff'];
 const names=Object.fromEntries(classes.map((type,i)=>[type,['Votive skimmer','Petalstrike bomber','Arcveil frigate','Oriel destroyer','Vesper halo cruiser','Reliquary battleship','Censer carrier','Manyfold sanctuary'][i]]));
 const faction={key:'synod',name:'Prismatic Synod',theme:'Open ceramic crescents, swept petals and indigo power channels around genuine empty bays',weapon:'Guided plasma cascades / halo lances / needle blooms / sacrificial shield bursts',colors,names,allowed:classes,engines:[[-.57,-.29],[-.57,.29]],mounts:[[.55,-.26],[.55,.26],[-.12,0]],width:.50,decks:6,art:{trim:'#e6dfff',accent:'#6550b4'}};
 const profile={name:faction.name,deployLabel:faction.name,descriptor:'Shield-first assault fleets: ceramic arcs close under live banks, commit to charged volleys, then withdraw to regenerate.',short:'synod',color:colors[4],palette:colors,names,pressure:80,defaultDoctrine:'balanced',home:['carrier','cruiser','destroyer'],relief:['battleship','carrier','destroyer','frigate'],front:['cruiser','destroyer','frigate','battleship','carrier'],fighterWave:10,bomberWave:6,bomberEvery:3,reliefPeriod:88,siteWing:8};
 const doctrine={name:'Consecrated shield advance',detail:'Commit behind healthy directional shields, spend real reserve on overcharged attacks, and withdraw behind locally observed allies when depleted.',range:.64,flank:.10,band:.15,escape:33,breakScale:1.15,passScale:1.05,leadScale:1.0,commit:1.12,bomberBias:.62,screenBias:.68};
 const specs=[
  ['plasmaCascade','Plasma Cascade','Weapons',2,1,195,1.5,12,0,'Three separately powered, interceptable heated bolts track one live contact with bounded steering. Exposed material receives a local, finite burn.','#c897f2'],
  ['haloLance','Halo Lance','Weapons',3,1,210,2.4,21,0,'Occluded directional beam stresses only the shield bank its ray actually hits and postpones that bank’s recharge. Friendly hulls and terrain block it.','#e7cdff'],
  ['needleBloom','Needle Bloom','Weapons',2,1,180,1.3,5,0,'Seven physical crystal darts fan across a narrow lane. Each obeys live material, armor penetration, obstruction and interception. Costs seven finite magazine units.','#b4a8ff'],
  ['sacrificialOvercharger','Sacrificial Overcharger','Weapons',3,2,205,3.2,28,0,'Charges for 1.2 seconds, then spends 24% of installed live shield capacity plus real power on a heavy physical burst. Requires at least 36% live reserve; losing shields cancels the charge.','#f1c4ff']
 ];
 const weapon=(mechanic,values)=>({expansion:true,fleet:'synod',mechanic,penetration:0,arc:Math.PI*2,tracking:2.5,mass:.002,...values});
 const weapons={
  plasmaCascade:weapon('plasmaCascade',{kind:'synod-plasma',damage:20,range:1650,speed:430,cd:2.8,energy:10,energyOnly:true,burst:3,gap:.16,guidance:true,guideTurn:1.15,guideLife:3,burn:3.2,shield:.95}),
  haloLance:weapon('haloLance',{kind:'laser',damage:56,range:2100,speed:0,cd:3.1,energy:26,energyOnly:true,beam:true,shield:2.4,jam:2.6,arc:.42,tracking:.85}),
  needleBloom:weapon('needleBloom',{kind:'crystal',damage:35,range:1350,speed:810,cd:1.6,energy:5,ammoCost:7,pellets:7,spread:.017,penetration:1.7,mass:.004,shield:.7}),
  sacrificialOvercharger:weapon('sacrificialOvercharger',{kind:'synod-overcharge',capital:true,damage:155,range:2250,speed:475,cd:7.8,charge:1.2,energy:36,energyOnly:true,shieldFraction:.24,shieldMinimum:.36,shield:1.55,splash:14,arc:.40,tracking:.75,mass:.004})
 };
 // Eight separately authored arrangements. Elliptic bands make physically
 // curved shells; rectangles are real bridges/decks and never decorative fill.
 // Band tuple: center x/y, radius x/y, inner radius, start/end angle (radians).
 const assemblies=[
  {ratio:.96,arcs:[[.44,.50,.32,.32,.53,1.22,5.06]],rects:[[.24,.38,.67,.62],[.55,.24,.79,.39],[.59,.62,.85,.77]],guns:[['plasmaCascade',.63,.45]],core:[.38,.48],shields:[[.47,.61]]},
  {ratio:1.0,arcs:[[.43,.50,.33,.35,.60,1.10,5.18]],rects:[[.21,.33,.52,.68],[.43,.23,.83,.37],[.44,.63,.88,.78]],guns:[['needleBloom',.67,.30],['plasmaCascade',.73,.70]],core:[.32,.46],shields:[[.40,.59]]},
  {ratio:.88,arcs:[[.45,.50,.34,.37,.67,.93,5.35]],rects:[[.20,.39,.60,.62],[.53,.16,.84,.31],[.56,.67,.87,.83],[.43,.24,.59,.76]],guns:[['haloLance',.70,.24],['plasmaCascade',.74,.75],['needleBloom',.50,.50]],core:[.31,.46],shields:[[.38,.66],[.42,.29]]},
  {ratio:.91,arcs:[[.42,.50,.32,.37,.61,1.02,5.26],[.68,.50,.23,.25,.70,2.04,4.24]],rects:[[.19,.36,.62,.64],[.46,.15,.84,.30],[.49,.70,.88,.85],[.60,.26,.72,.74]],guns:[['haloLance',.71,.23],['haloLance',.76,.76],['plasmaCascade',.61,.47],['needleBloom',.38,.72]],core:[.29,.49],shields:[[.42,.26],[.41,.68]]},
  {ratio:.97,arcs:[[.43,.50,.34,.39,.62,.80,5.48],[.59,.50,.27,.23,.65,1.73,4.55]],rects:[[.14,.39,.72,.61],[.45,.13,.83,.27],[.48,.73,.91,.87],[.53,.24,.65,.77]],guns:[['sacrificialOvercharger',.60,.44],['haloLance',.74,.20],['plasmaCascade',.83,.80],['needleBloom',.39,.73]],core:[.29,.49],shields:[[.33,.28],[.35,.66],[.63,.74]]},
  {ratio:.94,arcs:[[.43,.50,.35,.40,.59,.81,5.47],[.65,.50,.26,.30,.73,1.70,4.58]],rects:[[.12,.35,.69,.64],[.35,.13,.62,.29],[.39,.71,.65,.86],[.64,.16,.88,.29],[.64,.70,.93,.84],[.52,.23,.70,.78]],guns:[['sacrificialOvercharger',.54,.42],['sacrificialOvercharger',.59,.60],['haloLance',.79,.22],['haloLance',.84,.78],['plasmaCascade',.47,.22],['needleBloom',.48,.78]],core:[.25,.49],shields:[[.33,.29],[.35,.67],[.72,.48]]},
  {ratio:1.04,arcs:[[.43,.50,.34,.39,.69,1.00,5.28]],rects:[[.13,.37,.81,.63],[.30,.15,.72,.29],[.33,.72,.80,.86],[.44,.23,.56,.77],[.72,.27,.84,.43],[.74,.58,.89,.74]],guns:[['haloLance',.76,.37],['plasmaCascade',.80,.64],['needleBloom',.58,.49],['plasmaCascade',.32,.73]],core:[.24,.48],shields:[[.29,.30],[.33,.66],[.65,.37]],hangars:[[.49,.21],[.54,.79]]},
  {ratio:1.03,arcs:[[.42,.50,.34,.41,.63,.94,5.34],[.66,.50,.25,.29,.70,1.50,4.78]],rects:[[.11,.36,.83,.64],[.33,.12,.77,.27],[.37,.74,.89,.89],[.46,.24,.57,.78],[.68,.27,.94,.39],[.71,.62,.93,.76]],guns:[['sacrificialOvercharger',.52,.42],['sacrificialOvercharger',.59,.60],['haloLance',.83,.33],['haloLance',.84,.68],['plasmaCascade',.68,.19],['plasmaCascade',.73,.82],['needleBloom',.39,.74]],core:[.26,.48],shields:[[.28,.27],[.31,.69],[.66,.46],[.51,.24]],hangars:[[.43,.81]]}
 ];
 function silhouette(shape,width,height){
  const mask=new Uint8Array(width*height);
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
   const u=(x+.5)/width,v=(y+.5)/height;
   if(shape.rects.some(([a,b,c,d])=>u>=a&&u<=c&&v>=b&&v<=d)||shape.arcs.some(([cx,cy,rx,ry,inner,start,end])=>{const dx=(u-cx)/rx,dy=(v-cy)/ry,r=Math.hypot(dx,dy),angle=(Math.atan2(dy,dx)+Math.PI*2)%(Math.PI*2);return r>=inner&&r<=1&&angle>=start&&angle<=end;}))mask[x+y*width]=1;
  }
  // Quantization can separate a thin arc at tiny class grids. Join only the
  // shortest frame route; authored voids remain open and no shapes are scaled.
  const q=new Int32Array(mask.length),visited=new Uint8Array(mask.length),parent=new Int32Array(mask.length);
  const neighbors=(p,fn)=>{const x=p%width,y=Math.floor(p/width);if(x>1)fn(p-1);if(x<width-2)fn(p+1);if(y>1)fn(p-width);if(y<height-2)fn(p+width);};
  for(;;){visited.fill(0);let head=0,end=1;const first=mask.indexOf(1);if(first<0)throw Error('Empty Synod hull.');q[0]=first;visited[first]=1;while(head<end){const p=q[head++];neighbors(p,n=>{if(mask[n]&&!visited[n]){visited[n]=1;q[end++]=n;}});}if(mask.every((v,i)=>!v||visited[i]))return mask;
   parent.fill(-1);for(let i=0;i<end;i++)parent[q[i]]=q[i];head=0;let found=-1;while(head<end&&found<0){const p=q[head++];neighbors(p,n=>{if(parent[n]>=0||found>=0)return;parent[n]=p;q[end++]=n;if(mask[n]&&!visited[n])found=n;});}if(found<0)throw Error('Cannot connect Synod shell.');while(!visited[found]){mask[found]=1;found=parent[found];}
  }
 }
 function preset(type,C){
  const index=classes.indexOf(type),shape=assemblies[index];if(!shape)throw Error('Synod does not build '+type+'.');
  const width=C.widths[type],height=Math.max(12,Math.round(width*shape.ratio)),mask=silhouette(shape,width,height),used=new Uint8Array(mask.length),parts=[];
  function install(kind,at,rotation=0){const size=C.size({kind,rotation});let best=null,score=Infinity;for(let y=1;y<height-size.h;y++)for(let x=1;x<width-size.w;x++){let fits=true;for(let yy=y;yy<y+size.h&&fits;yy++)for(let xx=x;xx<x+size.w;xx++)if(!mask[xx+yy*width]||used[xx+yy*width]){fits=false;break;}const d=(x+size.w/2-at[0]*width)**2+(y+size.h/2-at[1]*height)**2;if(fits&&d<score){score=d;best={kind,x,y,rotation};}}if(!best)throw Error('Synod '+type+' has no room for '+kind);parts.push(best);for(let y=best.y;y<best.y+size.h;y++)for(let x=best.x;x<best.x+size.w;x++)used[x+y*width]=1;}
  install('reactor',shape.core);install('bridge',[.42,.49]);install('warp',[.25,.51]);
  for(const[kind,x,y]of shape.guns)install(kind,[x,y]);for(const at of shape.shields)install('shield',at);for(const at of shape.hangars||[])install('hangar',at);
  install('thruster',[.20,.29]);install('thruster',[.20,.72]);install('maneuver',[.37,.18]);install('maneuver',[.37,.82],2);
  install('battery',[.46,.38]);if(index>=2)install('battery',[.46,.63]);if(index>=4)install('battery',[.69,.51]);install('cooler',[.35,.61]);if(index>=3)install('cooler',[.60,.29]);install('crew',[.43,.53]);install('sensor',[.64,.41]);
  if(shape.guns.some(([kind])=>!weapons[kind].energyOnly))install('ammo',[.63,.62]);if(index>=4)install('ammo',[.53,.78]);
  if(index>=2){install('repair',[.31,.51]);install('blastBulkhead',[.34,.37]);install('isolationBus',[.46,.49]);}install('ventPanel',[.23,.76],1);
  for(let generation=80;generation<parts.reduce((n,p)=>n+C.catalog[p.kind].power,0)+12;generation+=80)install('reactor',[.33,.55]);
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++)if(mask[x+y*width]&&!used[x+y*width]){const edge=!mask[x-1+y*width]||!mask[x+1+y*width]||!mask[x+(y-1)*width]||!mask[x+(y+1)*width];parts.push({kind:edge?'armor':Math.abs(y-height*.5)<1?'corridor':'frame',x,y,rotation:0});}
  const bp=C.normalize({magic:'VF-SHIP',version:C.VERSION,name:names[type],faction:'synod',shipClass:type,width,height,parts}),report=C.analyze(bp);if(!report.valid||report.generation<report.power)throw Error('Invalid Synod '+type+': '+report.errors.join(' '));return bp;
 }
 function initMount(){return{charging:false,charge:0,burstLeft:0,burstTimer:0,targetId:0};}
 function validateMount(m,kit){
  const fields=['angle','cooldown','heat','beam','charging','charge','burstLeft','burstTimer','targetId','scanTick'];
  if(!m||typeof m!=='object'||Array.isArray(m)||Object.keys(m).some(k=>!fields.includes(k))||!['angle','cooldown','heat'].every(k=>Number.isFinite(m[k]))||m.cooldown<0||m.cooldown>kit.cd*4||m.heat<0||m.heat>2.1||typeof m.charging!=='boolean'||!Number.isFinite(m.charge)||m.charge<0||m.charge>(kit.charge||0)||!Number.isSafeInteger(m.burstLeft)||m.burstLeft<0||m.burstLeft>(kit.burst||1)-1||!Number.isFinite(m.burstTimer)||m.burstTimer<0||m.burstTimer>(kit.gap||0)||m.burstTimer>0&&!m.burstLeft||!Number.isSafeInteger(m.targetId)||m.targetId<0||m.scanTick!==undefined&&(!Number.isSafeInteger(m.scanTick)||m.scanTick<0)||m.charging&&(m.charge<=0||!kit.charge||!m.targetId)||!m.charging&&m.charge!==0||m.burstLeft&&(!kit.burst||m.charging||!m.targetId))throw Error('A saved Synod mount is invalid.');
  if(m.beam!=null&&(typeof m.beam!=='object'||Array.isArray(m.beam)||Object.keys(m.beam).some(k=>!['x0','y0','x1','y1','left','color','at'].includes(k))||!['x0','y0','x1','y1','left'].every(k=>Number.isFinite(m.beam[k]))||m.beam.left<0||m.beam.left>10||m.beam.at!==undefined&&(!Number.isFinite(m.beam.at)||m.beam.at<0)||m.beam.color!==undefined&&typeof m.beam.color!=='string'))throw Error('A saved Synod beam is invalid.');
  return m;
 }
 function updateMount(m,kit,host){
  const dt=host.dt;m.cooldown=Math.max(0,m.cooldown-dt);m.heat=Math.max(0,m.heat-dt*host.cooling);m.burstTimer=Math.max(0,m.burstTimer-dt);if(m.beam)m.beam.left=Math.max(0,m.beam.left-dt);
  function cancel(){if(m.burstLeft)m.cooldown=Math.max(m.cooldown,kit.cd*host.cycle);m.charging=false;m.charge=0;m.burstLeft=0;m.burstTimer=0;}
  if(!host.online){cancel();return false;}if(m.cooldown>0&&!m.burstLeft||m.heat>1.4)return false;
  if(!host.ready()){cancel();return false;}
  let reserve=null;if(kit.shieldFraction){reserve=host.shieldReserve?.();if(!reserve||!Number.isFinite(reserve.current)||!Number.isFinite(reserve.max)||reserve.max<=0||reserve.current>reserve.max||reserve.current<reserve.max*kit.shieldMinimum){cancel();return false;}}
  const solution=host.solution();if(!solution){cancel();return false;}if(m.targetId!==solution.id){cancel();m.targetId=solution.id;}if(m.cooldown>0&&!m.burstLeft)return false;
  if(kit.charge){if(!m.charging){m.charging=true;m.charge=kit.charge;}m.charge=Math.max(0,m.charge-dt);if(m.charge>0)return false;}
  if(m.burstLeft&&m.burstTimer>0)return false;
  const options={};if(kit.shieldFraction){options.shieldCost=reserve.max*kit.shieldFraction;options.shieldFraction=kit.shieldFraction;options.damageScale=1+kit.shieldFraction*2;}
  if(!host.fire(solution,options)){cancel();return false;}m.charging=false;m.charge=0;m.heat+=kit.shieldFraction ? .65 : .18;
  if(kit.burst){m.burstLeft=m.burstLeft?m.burstLeft-1:kit.burst-1;m.burstTimer=m.burstLeft?kit.gap:0;}if(!m.burstLeft)m.cooldown=kit.cd*host.cycle;return true;
 }
 function shieldProfile(type){const i=classes.indexOf(type);if(i<0)return null;return{capacity:[90,210,450,975,2175,4785,3480,11020][i],regen:[7,12,30,65,119,189,154,294][i],delay:[3,4,5,6,7,8,7,9][i]};}
 function nativeScale(ship){return ship.componentCustom||classes.indexOf(ship.type)<2?1:Math.max(1,Math.min(4,ship.d.damage/155));}
 function definition(base,type){const i=classes.indexOf(type);if(i<0)return base;const range=i===0?750:i===1?1200:Math.max(...assemblies[i].guns.map(([kind])=>weapons[kind].range));return{...base,range,sensor:Math.max(base.sensor,range+250),...(i>=2?{hp:base.hp*.90,v:base.v*.93,a:base.a*.92,turn:base.turn*.94}:{})};}
 function goal(s,t,d,p,nearby,time){
  if(s.order||s.retreating||s.transit||s.warp>0)return null;
  const dx=t.x-s.x,dy=t.y-s.y,bearing=Math.atan2(dy,dx),side=p.side||1,shield=s.shieldBanks?.reduce((n,b)=>n+(b.online?b.energy:0),0)??s.shield??0,max=s.shieldCap||0,ratio=max>0?shield/max:0;
  // Pilot plan fields are already saved by the core. Hysteresis prevents a
  // bank fluctuating near the boundary from reversing the helm each tick.
  const depleted=ratio<.28||p.phase==='Shield regeneration'&&ratio<.66;
  if(depleted){let refuge=null,best=Infinity;for(const ally of nearby||[])if(ally!==s&&ally.alive&&ally.team===s.team&&!ally.transit&&!(ally.warp>0)&&ally.shield>0&&['cruiser','battleship','carrier','flagship'].includes(ally.type)){const dd=Math.hypot(ally.x-s.x,ally.y-s.y);if(dd<best||dd===best&&ally.id<(refuge?.id||Infinity)){best=dd;refuge=ally;}}p.phase='Shield regeneration';p.reason='Depleted live banks: withdrawing behind an observed shielded hull before committing again.';p.holding=false;
   if(refuge){const a=Math.atan2(t.y-refuge.y,t.x-refuge.x),gap=refuge.r+s.r+180;return{x:refuge.x-Math.cos(a)*gap-Math.sin(a)*side*120,y:refuge.y-Math.sin(a)*gap+Math.cos(a)*side*120,stop:true};}
   const gap=Math.max(d.range*1.12,s.r+t.r+350);return{x:t.x-Math.cos(bearing)*gap-Math.sin(bearing)*side*180,y:t.y-Math.sin(bearing)*gap+Math.cos(bearing)*side*180,stop:true};
  }
  if(s.type==='fighter')return null;
  if(s.type==='bomber'){if(p.phase==='Petal break'&&time<p.phaseUntil)return{x:p.anchorX,y:p.anchorY};if(Math.hypot(dx,dy)<t.r+220){p.phase='Petal break';p.phaseUntil=time+3.4;p.anchorX=s.x-Math.cos(bearing)*520-Math.sin(bearing)*side*280;p.anchorY=s.y-Math.sin(bearing)*520+Math.cos(bearing)*side*280;return{x:p.anchorX,y:p.anchorY};}p.phase='Shielded petal strike';p.reason='Approaching a local target behind live banks; departing after the close needle pass.';return{x:t.x-Math.cos(bearing)*420-Math.sin(bearing)*side*220,y:t.y-Math.sin(bearing)*420+Math.cos(bearing)*side*220};}
  const range=Math.max(s.r+t.r+130,d.range*(s.type==='carrier'?.88:ratio>.68?.62:.76)),lateral=side*(s.id%3)*90;p.holding=Math.abs(Math.hypot(dx,dy)-range)<range*.13;p.phase=p.holding?'Shield-led volley':'Shield-led approach';p.reason='Healthy live banks permit a deliberate approach; charged attacks visibly spend the same reserve.';return{x:t.x-Math.cos(bearing)*range-Math.sin(bearing)*lateral,y:t.y-Math.sin(bearing)*range+Math.cos(bearing)*lateral,stop:true};
 }
 function freeze(v){if(v&&typeof v==='object'){for(const child of Object.values(v))freeze(child);Object.freeze(v);}return v;}
 return freeze({VERSION,classes,faction,profile,doctrine,specs,weapons,assemblies,silhouette,preset,initMount,validateMount,updateMount,shieldProfile,nativeScale,definition,goal});
});
