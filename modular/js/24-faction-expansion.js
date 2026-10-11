/* Original faction identities and independently authored connected assemblies.
 * Pure data and deterministic construction: no simulation state or random calls. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFFactionExpansion=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='exotic-v1',classes=Object.freeze(['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship']);
 const names=(list)=>Object.freeze(Object.fromEntries(classes.map((type,i)=>[type,list[i]])));
 const factions={
  stormglass:{key:'stormglass',name:'Stormglass Assembly',theme:'Copper conductors and forked ceramic bows',weapon:'Arc forks / conducting seeds / corona circuits',
   colors:['#000000','#25343e','#101b25','#b97843','#6dbfff','#64d7ff','#081019','#bce8ff','#c59058','#b8eaff'],
   art:{trim:'#b97843',accent:'#64d7ff'},names:names(['Spark','Needlestorm','Relay','Arcwarden','Stormfront','Fulminant','Thunderhead','Tempest Crown']),
   doctrine:'Dispersed capacitor hulls; seeds establish relays before heavy circuit pulses.',defaultDoctrine:'balanced',fighterWave:10,bomberWave:6,period:84,
   engines:[[-.60,-.27],[-.60,.27]],mounts:[[.60,-.22],[.60,.22],[.08,0]],width:.42,decks:6},
  loom:{key:'loom',name:'Meridian Loom',theme:'Open vermilion trestles, winches and asymmetric spool pods',weapon:'Physical hooks / crossing filaments / tension shears',
   colors:['#000000','#a33e31','#49262a','#eadcc7','#f0a78a','#d2a769','#20161c','#fae6d1','#4f4247','#fff0d9'],
   art:{trim:'#eadcc7',accent:'#d9765c'},names:names(['Shuttle','Bodkin','Weft','Hemcutter','Selvedge','Unraveler','Spindle','Grand Loom']),
   doctrine:'Cutters flank while protected winches keep their visible cables under tension.',defaultDoctrine:'counterattack',fighterWave:14,bomberWave:8,period:76,
   engines:[[-.65,-.20],[-.45,.35]],mounts:[[.68,-.12],[.20,.34],[-.16,-.30]],width:.34,decks:5},
  inertial:{key:'inertial',name:'Inertial Court',theme:'Stepped slate keels, offset counterweights and gimballed cradles',weapon:'Point brakes / paired mass tags / physical wreck launches',
   colors:['#000000','#78848b','#393042','#d6a155','#f6c984','#d8af57','#1b1724','#ffe5ab','#6b4f72','#f5dba2'],
   art:{trim:'#d6a155',accent:'#6b4f72'},names:names(['Measure','Plummet','Plumbline','Moment','Fulcrum','Counterpoise','Ballast','Stillpoint']),
   doctrine:'Deliberate heavy lines expose targets through torque and reuse actual wreck mass.',defaultDoctrine:'defend',fighterWave:8,bomberWave:6,period:96,
   engines:[[-.61,-.18],[-.61,.32]],mounts:[[.56,.16],[.08,-.23],[-.29,.34]],width:.39,decks:7}
 };
 for(const f of Object.values(factions)){f.allowed=classes;f.colors=Object.freeze(f.colors);f.art=Object.freeze(f.art);f.engines=Object.freeze(f.engines.map(Object.freeze));f.mounts=Object.freeze(f.mounts.map(Object.freeze));Object.freeze(f);}Object.freeze(factions);
 // id,name,group,width,height,health,mass,idle draw,generation,description,color.
 const specs=[
  ['arcFork','Arc-Fork Projector','Weapons',2,1,210,1.8,14,0,'A surface discharge can jump to three distinct nearby contacts; real cover and isolation stop its finite conduction.','#6ecaff'],
  ['stormseed','Stormseed Launcher','Weapons',2,1,190,1.2,5,0,'Interceptable ceramic darts plant temporary conducting anchors on exposed material. Shields prevent planting. Needs ammo.','#bc945f'],
  ['coronaCage','Corona Cage','Weapons',3,2,235,3.8,26,0,'Charges a bounded circuit between two live Stormseeds on the same connected hull. Needs a Stormseed mount and power.','#99dfff'],
  ['keelhook','Keelhook Winch','Weapons',2,1,210,1.7,7,0,'Physical hooks attach powered cables. Tension pulls and twists both hulls, with equal and opposite reaction. Needs ammo.','#ebc9ae'],
  ['crossStitch','Cross-Stitch Array','Weapons',3,1,210,2.4,16,0,'Two interceptable anchors suspend a visible cutting filament; actual hull crossings cause local damage. Uses two ammo per activation.','#f4a58d'],
  ['ripcord','Ripcord Shear','Weapons',3,2,230,3.4,24,0,'Reels an established Keelhook under rising tension; local support failure, rather than a selected rectangle, detaches material.','#ffe3c2'],
  ['vectorBrake','Vector Brake','Weapons',2,1,225,2,16,0,'A directional surface pulse opposes the target contact velocity; mass and the off-center hit determine slowing and yaw.','#e7b762'],
  ['tidalYoke','Tidal Yoke','Weapons',3,2,235,3.6,24,0,'Two physical mass tags apply opposed point loads through their surviving connection. Uses two ammo per activation.','#cfaf76'],
  ['periapsis','Periapsis Cradle','Weapons',3,2,240,4.2,30,0,'Claims one real nearby wreck, accelerates it through a visible powered arc, then releases that same mass. Needs debris and power.','#ffcf82'],
  ['isolationBus','Isolation bus','Power',1,2,210,1.1,2,0,'Interrupts local conduction and helps isolate adjacent reactor failures; costs space, mass and idle power.','#6cb6c5'],
  ['blastBulkhead','Blast bulkhead','Structure',1,2,255,1.7,0,0,'Dense compartment wall reduces pressure crossing its actual cells and protects adjacent hazardous stores.','#b2a598'],
  ['ventPanel','Vent panel','Structure',1,1,170,.55,0,0,'Rotation sets the outward pressure direction. A blocked exit weakens directional venting; lighter than armor.','#d2ad82']
 ];for(const s of specs)Object.freeze(s);Object.freeze(specs);
 const weapon=(mechanic,values)=>Object.freeze({exotic:true,mechanic,kind:mechanic,penetration:0,arc:Math.PI*2,...values});
 const weapons=Object.freeze({
  arcFork:weapon('arcFork',{damage:22,range:1100,speed:0,cd:1.8,energy:18,energyOnly:true,jumps:3,jumpRange:130,conduction:1}),
  stormseed:weapon('stormseed',{damage:5,range:1500,speed:420,cd:1.4,energy:5,ammoCost:1,anchor:'conductor',duration:9}),
  coronaCage:weapon('coronaCage',{damage:62,range:1600,speed:0,cd:5.5,energy:36,energyOnly:true,charge:1.1,pathLimit:72}),
  keelhook:weapon('keelhook',{damage:6,range:1100,speed:440,cd:1.8,energy:6,ammoCost:1,anchor:'hook',duration:7}),
  crossStitch:weapon('crossStitch',{damage:14,range:1400,speed:440,cd:3.4,energy:18,ammoCost:2,anchor:'filament',duration:6}),
  ripcord:weapon('ripcord',{damage:24,range:1100,speed:0,cd:4.8,energy:30,energyOnly:true,charge:1.2}),
  vectorBrake:weapon('vectorBrake',{damage:7,range:1300,speed:0,cd:2.2,energy:20,energyOnly:true,impulse:42}),
  tidalYoke:weapon('tidalYoke',{damage:14,range:1450,speed:430,cd:4.2,energy:30,ammoCost:2,anchor:'massTag',duration:6}),
  periapsis:weapon('periapsis',{damage:0,range:1800,speed:0,cd:6,energy:40,energyOnly:true,charge:1.4,maxPayloadMass:250})
 });
 // Every row is independently authored in normalized grid coordinates. Rects
 // are occupied material; holes remain real empty space. Class changes add
 // forks, bays, spools and counterweights rather than scaling a stock mask.
 const assemblies={
  stormglass:[
   {rects:[[.12,.30,.65,.70],[.58,.22,.91,.42],[.58,.58,.91,.78],[.12,.22,.28,.78]],guns:[[.81,.32]],core:[.44,.50]},
   {rects:[[.12,.22,.68,.40],[.12,.60,.68,.78],[.25,.35,.53,.65],[.56,.24,.91,.40],[.56,.60,.91,.76]],guns:[[.80,.31],[.80,.69]],core:[.38,.50]},
   {rects:[[.12,.23,.27,.77],[.20,.36,.65,.64],[.58,.18,.90,.36],[.58,.64,.90,.82],[.45,.28,.64,.72]],guns:[[.81,.28],[.80,.73]],core:[.41,.50]},
   {rects:[[.10,.23,.24,.77],[.18,.32,.72,.68],[.67,.21,.92,.38],[.67,.62,.92,.79],[.45,.17,.56,.83]],guns:[[.82,.30],[.82,.70],[.50,.24]],core:[.38,.50]},
   {rects:[[.10,.18,.23,.82],[.18,.32,.72,.68],[.52,.16,.72,.37],[.52,.63,.72,.84],[.66,.24,.93,.38],[.66,.62,.93,.76]],guns:[[.80,.31],[.80,.69],[.60,.25]],core:[.36,.50]},
   {rects:[[.10,.18,.24,.82],[.20,.36,.74,.64],[.29,.20,.44,.80],[.53,.15,.66,.85],[.64,.22,.93,.39],[.64,.61,.93,.78]],guns:[[.81,.30],[.81,.70],[.59,.24],[.59,.76]],core:[.36,.50]},
   {rects:[[.11,.18,.25,.82],[.21,.40,.82,.60],[.28,.19,.56,.33],[.28,.67,.56,.81],[.47,.28,.60,.72],[.74,.22,.92,.39],[.74,.61,.92,.78]],guns:[[.82,.31],[.82,.69]],core:[.35,.50],hangars:[[.42,.25],[.42,.75]]},
   {rects:[[.09,.17,.22,.83],[.18,.35,.80,.65],[.31,.18,.47,.82],[.58,.13,.71,.87],[.68,.22,.94,.37],[.68,.63,.94,.78],[.81,.16,.90,.31],[.81,.69,.90,.84]],guns:[[.84,.28],[.84,.72],[.64,.24],[.64,.76],[.51,.50]],core:[.39,.50],hangars:[[.37,.74]]}
  ],
  loom:[
   {rects:[[.11,.38,.92,.61],[.17,.24,.48,.45],[.31,.56,.59,.76],[.60,.34,.77,.65]],guns:[[.82,.47]],core:[.42,.50]},
   {rects:[[.11,.33,.91,.57],[.14,.59,.42,.80],[.31,.51,.46,.68],[.56,.20,.78,.39],[.63,.35,.84,.67]],guns:[[.80,.46],[.67,.29]],core:[.41,.44]},
   {rects:[[.11,.37,.91,.59],[.14,.18,.38,.34],[.25,.28,.39,.48],[.28,.60,.55,.81],[.42,.51,.56,.70],[.66,.19,.78,.48],[.68,.56,.83,.70]],guns:[[.82,.46],[.47,.71]],core:[.43,.46]},
   {rects:[[.10,.38,.93,.60],[.17,.16,.40,.30],[.24,.26,.37,.50],[.39,.58,.70,.80],[.49,.48,.62,.71],[.72,.25,.86,.52]],guns:[[.84,.47],[.60,.68]],core:[.42,.48]},
   {rects:[[.10,.37,.91,.61],[.13,.15,.42,.29],[.24,.23,.38,.49],[.29,.68,.62,.84],[.43,.53,.56,.75],[.66,.18,.84,.32],[.70,.27,.82,.71]],guns:[[.80,.45],[.49,.76],[.31,.23]],core:[.44,.47]},
   {rects:[[.10,.35,.92,.64],[.13,.14,.43,.28],[.23,.23,.39,.51],[.30,.72,.71,.87],[.47,.52,.63,.79],[.67,.14,.87,.29],[.73,.23,.88,.65]],guns:[[.83,.45],[.55,.79],[.32,.22],[.79,.23]],core:[.45,.48]},
   {rects:[[.10,.38,.92,.61],[.16,.15,.49,.30],[.25,.23,.39,.51],[.22,.70,.61,.85],[.39,.54,.52,.77],[.66,.19,.86,.36],[.72,.29,.86,.67]],guns:[[.83,.46],[.76,.28]],core:[.46,.49],hangars:[[.38,.23],[.39,.77]]},
   {rects:[[.09,.36,.94,.62],[.12,.13,.41,.28],[.21,.22,.35,.52],[.30,.72,.72,.87],[.42,.54,.57,.80],[.58,.15,.84,.30],[.68,.24,.83,.52],[.80,.55,.90,.76]],guns:[[.85,.47],[.53,.80],[.28,.22],[.72,.23],[.85,.65]],core:[.45,.48],hangars:[[.48,.78]]}
  ],
  inertial:[
   {rects:[[.12,.30,.77,.65],[.23,.55,.57,.79],[.67,.41,.90,.58],[.12,.24,.33,.43]],guns:[[.80,.49]],core:[.48,.46]},
   {rects:[[.12,.28,.77,.60],[.19,.56,.58,.81],[.51,.44,.90,.68],[.13,.19,.39,.35]],guns:[[.80,.54],[.31,.26]],core:[.45,.44]},
   {rects:[[.11,.28,.69,.61],[.18,.57,.59,.82],[.49,.42,.92,.68],[.12,.17,.36,.34],[.67,.32,.81,.53]],guns:[[.82,.54],[.30,.25]],core:[.44,.44]},
   {rects:[[.10,.27,.71,.60],[.15,.56,.64,.84],[.55,.41,.92,.69],[.12,.16,.40,.32],[.72,.31,.85,.48]],guns:[[.83,.53],[.32,.24],[.49,.73]],core:[.44,.45]},
   {rects:[[.10,.28,.73,.61],[.17,.59,.68,.85],[.51,.42,.93,.70],[.13,.14,.39,.31],[.67,.24,.86,.45]],guns:[[.84,.54],[.75,.33],[.36,.74]],core:[.45,.47]},
   {rects:[[.10,.25,.76,.61],[.15,.60,.72,.87],[.58,.43,.94,.73],[.13,.12,.44,.29],[.69,.22,.88,.45],[.33,.51,.49,.76]],guns:[[.85,.57],[.79,.32],[.40,.77],[.31,.23]],core:[.46,.46]},
   {rects:[[.10,.29,.76,.61],[.17,.68,.65,.85],[.32,.54,.48,.78],[.54,.43,.92,.71],[.12,.14,.45,.30],[.22,.23,.36,.44],[.70,.24,.86,.46]],guns:[[.82,.56],[.78,.34]],core:[.48,.46],hangars:[[.32,.22],[.45,.76]]},
   {rects:[[.09,.27,.80,.63],[.14,.61,.72,.88],[.60,.44,.95,.74],[.12,.12,.46,.29],[.72,.22,.89,.45],[.32,.48,.49,.76],[.52,.17,.67,.40]],guns:[[.84,.57],[.79,.32],[.40,.79],[.32,.23],[.59,.29]],core:[.48,.48],hangars:[[.38,.78]]}
  ]
 };
 const loadouts={
  stormglass:[['arcFork'],['stormseed','arcFork'],['stormseed','arcFork'],['arcFork','arcFork','stormseed'],['coronaCage','stormseed','arcFork'],['coronaCage','stormseed','arcFork','arcFork'],['stormseed','arcFork'],['coronaCage','stormseed','arcFork','arcFork','coronaCage']],
  loom:[['keelhook'],['keelhook','crossStitch'],['crossStitch','keelhook'],['ripcord','keelhook'],['ripcord','keelhook','crossStitch'],['ripcord','keelhook','crossStitch','ripcord'],['crossStitch','keelhook'],['ripcord','keelhook','crossStitch','ripcord','crossStitch']],
  inertial:[['vectorBrake'],['tidalYoke','vectorBrake'],['vectorBrake','tidalYoke'],['vectorBrake','tidalYoke','vectorBrake'],['tidalYoke','vectorBrake','vectorBrake'],['tidalYoke','vectorBrake','tidalYoke','vectorBrake'],['periapsis','vectorBrake'],['periapsis','tidalYoke','vectorBrake','vectorBrake','tidalYoke']]
 };
 function deepFreeze(value){if(value&&typeof value==='object'&&!Object.isFrozen(value)){for(const child of Object.values(value))deepFreeze(child);Object.freeze(value);}return value;}deepFreeze(assemblies);deepFreeze(loadouts);
 // Native class batteries share the adjacent saucer calibration. Player-built
 // assemblies keep their catalogue rating, regardless of faction paint.
 function nativeDamageScale(ship){
  if(!ship||ship.componentCustom||!Object.hasOwn(factions,ship.factionKey)||classes.indexOf(ship.type)<2)return 1;
  const damage=ship.d?.damage;return Number.isFinite(damage)&&damage>0?Math.min(18,Math.max(1,3*damage/96)):1;
 }
 // Doctrine standoff must use installed combat range. A wreck cradle's pickup
 // radius cannot justify parking beyond the range of the hull's point brakes.
 function nativeEngagementRange(faction,type,baseRange){
  const mounts=Object.hasOwn(loadouts,faction)?loadouts[faction][classes.indexOf(type)]:null;if(!mounts)return baseRange;
  const ranges=mounts.filter(kind=>kind!=='periapsis').map(kind=>weapons[kind].range);
  return ranges.length?Math.min(baseRange,Math.max(...ranges)):baseRange;
 }
 function silhouette(faction,type,width,height){
  const index=classes.indexOf(type),shape=assemblies[faction]?.[index];if(!shape)throw Error('This faction does not build '+type+' hulls.');
  const mask=new Uint8Array(width*height);
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){const u=(x+.5)/width,v=(y+.5)/height;if(shape.rects.some(([x0,y0,x1,y1])=>u>=x0&&u<=x1&&v>=y0&&v<=y1))mask[x+y*width]=1;}
  // Quantization on fighters may separate a one-cell strut. A shortest frame
  // bridge repairs only such gaps; it never fills the open trestle channels.
  const queue=new Int32Array(mask.length),visited=new Uint8Array(mask.length),parents=new Int32Array(mask.length);
  const neighbors=(p,visit)=>{const x=p%width,y=Math.floor(p/width);if(x>1)visit(p-1);if(x<width-2)visit(p+1);if(y>1)visit(p-width);if(y<height-2)visit(p+width);};
  for(;;){visited.fill(0);let first=mask.indexOf(1),head=0,end=1;if(first<0)throw Error('Empty faction assembly.');queue[0]=first;visited[first]=1;
   while(head<end){const p=queue[head++];neighbors(p,q=>{if(mask[q]&&!visited[q]){visited[q]=1;queue[end++]=q;}});}
   if(mask.every((v,i)=>!v||visited[i]))break;parents.fill(-1);for(let i=0;i<end;i++)parents[queue[i]]=queue[i];head=0;let found=-1;
   while(head<end&&found<0){const p=queue[head++];neighbors(p,q=>{if(parents[q]>=0||found>=0)return;parents[q]=p;queue[end++]=q;if(mask[q]&&!visited[q])found=q;});}
   if(found<0)throw Error('Unable to connect original assembly.');while(!visited[found]){mask[found]=1;found=parents[found];}
  }
  return mask;
 }
 function preset(faction,type,C){
  const index=classes.indexOf(type),identity=factions[faction],shape=assemblies[faction]?.[index];if(!identity||!shape)throw Error('This faction does not build '+type+' hulls.');
  const width=C.widths[type],height=Math.max(12,Math.round(width*({stormglass:.84,loom:.88,inertial:.86}[faction]))),mask=silhouette(faction,type,width,height),used=new Uint8Array(mask.length),parts=[],tiny=index<2;
  function install(kind,position,rotation=0){const part={kind,x:0,y:0,rotation},s=C.size(part);let best=null,score=Infinity;
   for(let y=1;y<height-s.h;y++)for(let x=1;x<width-s.w;x++){let fits=true;for(let yy=y;yy<y+s.h&&fits;yy++)for(let xx=x;xx<x+s.w;xx++)if(!mask[xx+yy*width]||used[xx+yy*width]){fits=false;break;}
    const d=(x+s.w/2-position[0]*width)**2+(y+s.h/2-position[1]*height)**2;if(fits&&d<score){score=d;best={kind,x,y,rotation};}}
   if(!best)throw Error('Original '+faction+'/'+type+' has no room for '+kind);parts.push(best);for(let y=best.y;y<best.y+s.h;y++)for(let x=best.x;x<best.x+s.w;x++)used[x+y*width]=1;
  }
  install('reactor',shape.core);install('bridge',[.62,.49]);install('warp',[.32,.48]);
  for(let i=0;i<loadouts[faction][index].length;i++)install(loadouts[faction][index][i],shape.guns[i]);
  if(index>=6)for(const bay of shape.hangars)install('hangar',bay);
  // Actual power sources supply every installed mount, safety part and drive.
  const extraDemand=8*2+3*2+3+1+2+2+(tiny?0:14+3),planned=parts.reduce((n,p)=>n+C.catalog[p.kind].power,0)+extraDemand;
  for(let n=80;n<planned;n+=80)install('reactor',[.42,.67]);
  install('battery',[.43,.34]);install('cooler',[.44,.65]);install('isolationBus',[.49,.49]);
  if(!tiny){install('shield',[.55,.60]);install('repair',[.28,.50]);install('blastBulkhead',[.47,.39]);}
  install('thruster',[.17,.35]);install('thruster',[.20,.66]);install('crew',[.52,.55]);
  if(loadouts[faction][index].some(k=>!weapons[k].energyOnly))install('ammo',[.68,.55]);
  install('maneuver',[.28,.23]);install('maneuver',[.41,.78],2);install('sensor',[.73,.45]);
  // Vent orientation points away from the occupied center on each compartment.
  install('ventPanel',[.41,.81],1);if(!tiny)install('ventPanel',[.41,.16],3);
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++)if(mask[x+y*width]&&!used[x+y*width]){const edge=!mask[x-1+y*width]||!mask[x+1+y*width]||!mask[x+(y-1)*width]||!mask[x+(y+1)*width];
   parts.push({kind:edge?(faction==='inertial'&&y>height*.6?'heavyArmor':'armor'):Math.abs(y-height*.5)<1?'corridor':'frame',x,y,rotation:0});}
  const bp=C.normalize({magic:'VF-SHIP',version:C.VERSION,name:identity.names[type],faction,shipClass:type,width,height,parts}),report=C.analyze(bp);
  if(!report.valid||report.generation<report.power)throw Error('Invalid original faction assembly: '+report.errors.join(' '));return bp;
 }
 return{VERSION,classes,factions,specs,weapons,assemblies,loadouts,nativeDamageScale,nativeEngagementRange,silhouette,preset};
});
