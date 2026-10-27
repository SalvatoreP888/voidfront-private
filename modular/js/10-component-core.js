/* Original connected ship assemblies. No third-party engine or artwork.
 * Pure blueprint/volume operations are also exercised from Node. Runtime
 * actors remain owned by Voidfront's ordered fixed-tick simulation. */
(function(root,factory){
 const expansion=typeof module==='object'&&module.exports?require('./24-faction-expansion.js'):root.VFFactionExpansion;
 const frontier=typeof module==='object'&&module.exports?require('./27-frontier-fleet.js'):root.VFFrontier;
 const sciFi=typeof module==='object'&&module.exports?require('./33-sci-fi-fleets.js'):root.VFSciFiFleets;
 const hulls=typeof module==='object'&&module.exports?require('./38-fleet-hulls.js'):root.VFFleetHulls;
 const api=factory(expansion,frontier,sciFi,hulls);if(typeof module==='object'&&module.exports)module.exports=api;else root.VFComponents=api;
})(typeof globalThis==='object'?globalThis:this,function(expansion,frontier,sciFi,hulls){
 'use strict';
 const VERSION=1,MAX_GRID=128,classes=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship','bastion','spear'];
 const groups=['Structure','Power','Propulsion','Weapons','Systems'];
 const specs=[
  ['frame','Hull frame','Structure',1,1,190,.35,0,0,'Structural support.','#687e8d'],
  ['armor','Armor plate','Structure',1,1,240,.65,0,0,'Protects adjacent systems.','#a1acb5'],
  ['corridor','Corridor','Structure',1,1,150,.25,0,0,'Connects systems and crew spaces.','#4e6578'],
  ['heavyArmor','Heavy armor','Structure',1,1,255,1.1,0,0,'Dense armor; more protection and mass.','#8995a4'],
  ['reactor','Reactor','Power',2,2,255,3,0,80,'Powers all attached systems.','#d8a446'],
  ['battery','Battery bank','Power',1,2,210,1,0,0,'Stores power for weapon bursts.','#97c693'],
  ['cooler','Heat sink','Power',1,2,190,.8,2,0,'Improves sustained weapon cooling.','#5eb5b6'],
  ['thruster','Main thruster','Propulsion',1,2,210,1.2,8,0,'Pushes in its rotated direction. Offset engines also turn the ship.','#67d5ea'],
  ['maneuver','Maneuver jets','Propulsion',1,1,170,.5,3,0,'Opposed jet pairs brake and strafe. Place away from the mass center for stronger turns.','#90dce7'],
  ['cannon','Cannon turret','Weapons',2,1,220,1.4,3,0,'Rotating kinetic turret. Needs an ammo store.','#ddae6a'],
  ['laser','Laser turret','Weapons',2,1,210,1.2,12,0,'Rotating beam; hulls and terrain block its ray.','#eb8b89'],
  ['railgun','Rail accelerator','Weapons',3,1,240,2.5,15,0,'Fixed forward penetrator. Needs ammo and alignment.','#bad9ec'],
  ['missile','Missile rack','Weapons',2,2,190,1.8,5,0,'Unguided demolition rockets. Needs ammo.','#dcb489'],
  ['flak','Flak turret','Weapons',1,1,180,.8,4,0,'Fast anti-fighter fire and proximity bursts. Needs ammo.','#e1ca94'],
  ['bridge','Command bridge','Systems',2,2,220,1.2,4,0,'Controls the assembly and its weapons.','#b6a1eb'],
  ['shield','Shield generator','Systems',2,2,210,2,14,0,'Feeds directional shield banks.','#93b9ed'],
  ['sensor','Sensor array','Systems',1,1,170,.5,3,0,'Extends target acquisition range.','#72d5c7'],
  ['warp','Warp drive','Systems',2,2,220,2.5,8,0,'Enables legal jumps between linked systems.','#ab9dd7'],
  ['hangar','Hangar bay','Systems',3,2,200,2.5,6,0,'Supports carrier strike-craft production.','#7ea79e'],
  ['crew','Crew quarters','Systems',2,1,170,.6,1,0,'Provides the assembly crew complement.','#b7bba2'],
  ['ammo','Ammo store','Systems',1,2,190,.8,0,0,'Feeds connected projectile weapon mounts.','#cb8c67'],
  ['cargo','Cargo hold','Systems',2,2,180,.8,0,0,'Structural payload space for civilian hulls.','#a89b83'],
  ['repair','Repair workshop','Systems',2,1,210,1,3,0,'Speeds supplied shipyard refits.','#91b596'],
  ['lens','Lens emitter','Weapons',2,1,220,1.6,12,0,'Charges paired energy discs. They fan outward, then steer inward; shields, hulls and terrain still stop them. Needs power, not ammo.','#91f5d8'],
  ['convergence','Convergence chamber','Weapons',3,2,235,3,22,0,'Slow heavy triple-disc salvo with limited guidance and a local blast. Needs power, not ammo.','#b8a0ff'],
  ['pulse','Pulse projector','Weapons',2,1,200,1.2,7,0,'Rapid physical energy bolts. Screens strike craft; cannot intercept ordnance. Needs power, not ammo.','#b9f9ef']
 ];
 // Refits share their predecessor's footprint, casing, mass and idle draw.
 // This keeps existing hull connections, propulsion and generation intact.
 const REFIT_VERSION='arsenal-v1',FIGHTER_BLASTERS_VERSION='fighter-blasters-v1';
 specs.push(['fighterBlaster','Fighter blaster','Weapons',1,1,185,1,3,0,'A small physical bolt based on the Free Worlds Sting Dart. One mount per fighter, four damage, one shot every 0.60 seconds. Uses ammo and power.','#ffbb78']);
 const refitSpecs=[
  ['burstCannon','cannon','Twin-burst autocannon','Two tightly spaced physical slugs share one salvo; good against attack craft.','#f3c77d'],
  ['flechette','cannon','Flechette scattergun','Three low-energy needles fan across a narrow attack lane. Needs ammo.','#a5e2cc'],
  ['ion','laser','Ion disruptor','Physical ion bolts overload the hit shield bank and delay its recharge; weaker hull damage.','#c5a4ff'],
  ['plasma','laser','Thermal plasma projector','Slow plasma bolts leave local fires on surviving hull components. Needs power.','#ffba6b'],
  ['shard','laser','Prism shard accelerator','Dense crystal darts penetrate armor and shed physical impact fragments. Needs power.','#a4ffed'],
  ['cutter','laser','Coherent cutting beam','Short-range precision ray; friendly hulls, wrecks and terrain block it. Needs power.','#f5e7b9'],
  ['siegeRail','railgun','Heavy coil penetrator','Forward heavy slug with stronger penetration and a long recovery cycle. Needs ammo.','#bad9ec'],
  ['torpedo','missile','Breaching torpedo rack','Slow unguided torpedoes deliver a small local blast and armor penetration. Needs ammo.','#ef9868'],
  ['corrosive','missile','Caustic pod organ','Physical biological pods corrode the surviving patch they actually hit. Needs ammo.','#cced70'],
  ['phaseLens','lens','Phase-shear lens','Paired converging discs trade hull damage for stronger shield-bank pressure. Needs power.','#91f5d8'],
  ['phaseConvergence','convergence','Phase convergence chamber','Charged heavy converging discs overload shields before their local blast. Needs power.','#b8a0ff'],
  ['screenPulse','pulse','Split-pulse projector','Paired unguided energy pulses spread narrowly across an incoming craft lane. Needs power.','#b9f9ef']
 ];
 for(const [id,base,name,detail,color]of refitSpecs){const row=specs.find(p=>p[0]===base).slice();row[0]=id;row[1]=name;row[9]=detail;row[10]=color;specs.push(row);}
 if(expansion)specs.push(...expansion.specs);if(frontier)specs.push(...frontier.specs);if(sciFi)specs.push(...sciFi.specs);
 const catalog=Object.freeze(Object.fromEntries(specs.map(([id,name,group,w,h,hp,mass,power,generation,detail,color])=>[id,Object.freeze({id,name,group,w,h,hp,mass,power,generation,detail,color})])));
 const weapons=Object.freeze({
  fighterBlaster:{damage:4,range:650,speed:1150,cd:.60,kind:'autocannon',penetration:.15,arc:Math.PI*2,energy:1,ammoCost:1,mass:.005,boundedRange:true,refit:true},
  ...(expansion?expansion.weapons:{}),...(frontier?frontier.weapons:{}),...(sciFi?sciFi.weapons:{}),
  burstCannon:{damage:24,range:1100,speed:660,cd:.85,kind:'autocannon',penetration:.2,arc:Math.PI*2,energy:2,pellets:2,spread:.012,refit:true},
  flechette:{damage:24,range:1000,speed:680,cd:.85,kind:'canister',penetration:.6,arc:Math.PI*2,energy:2,pellets:3,spread:.035,refit:true},
  ion:{damage:14,range:1100,speed:580,cd:.8,kind:'disruptor',penetration:0,arc:Math.PI*2,energy:10,energyOnly:true,shield:2,jam:3,refit:true},
  plasma:{damage:16,range:1000,speed:380,cd:.9,kind:'bioplasma',penetration:0,arc:Math.PI*2,energy:10,energyOnly:true,burn:3,refit:true},
  shard:{damage:18,range:1200,speed:720,cd:1,kind:'crystal',penetration:2,arc:Math.PI*2,energy:10,energyOnly:true,shards:2,refit:true},
  cutter:{damage:18,range:800,speed:0,cd:.6,kind:'laser',penetration:0,arc:Math.PI*2,energy:12,energyOnly:true,beam:true,shield:.85,refit:true},
  siegeRail:{damage:110,range:2600,speed:850,cd:3.6,kind:'rail',penetration:5,arc:.24,energy:18,refit:true},
  torpedo:{damage:70,range:1700,speed:260,cd:2.8,kind:'rocket',penetration:1.2,arc:Math.PI*2,energy:4,splash:44,refit:true},
  corrosive:{damage:60,range:1500,speed:330,cd:2.8,kind:'corrosive',penetration:0,arc:Math.PI*2,energy:4,corrode:4,refit:true},
  phaseLens:{damage:86,range:1800,speed:620,cd:3.8,kind:'veyra-disc',penetration:0,arc:Math.PI*2,energy:14,energyOnly:true,saucer:true,charge:.45,pellets:2,fan:.32,turn:1.45,shield:1.6,refit:true},
  phaseConvergence:{damage:225,range:2400,speed:490,cd:8.4,kind:'veyra-disc',penetration:.5,arc:Math.PI*2,energy:28,energyOnly:true,saucer:true,charge:1.25,pellets:3,fan:.24,turn:.9,shield:1.5,splash:42,capital:true,refit:true},
  screenPulse:{damage:18,range:850,speed:1200,cd:.55,kind:'veyra-pulse',penetration:0,arc:Math.PI*2,energy:3,energyOnly:true,saucer:true,charge:0,pellets:2,fan:.015,shield:.85,screen:true,refit:true},
  cannon:{damage:24,range:1100,speed:600,cd:.75,kind:'shell',penetration:0,arc:Math.PI*2,energy:2},
  laser:{damage:18,range:950,speed:0,cd:.5,kind:'laser',penetration:0,arc:Math.PI*2,energy:12},
  railgun:{damage:110,range:2500,speed:950,cd:3.2,kind:'rail',penetration:4,arc:.24,energy:18},
  missile:{damage:75,range:1700,speed:310,cd:2.4,kind:'rocket',penetration:0,arc:Math.PI*2,energy:4,splash:70},
  flak:{damage:12,range:820,speed:720,cd:.28,kind:'flak',penetration:0,arc:Math.PI*2,energy:2,splash:34},
  lens:{damage:96,range:1800,speed:660,cd:3.8,kind:'veyra-disc',penetration:0,arc:Math.PI*2,energy:14,energyOnly:true,saucer:true,charge:.45,pellets:2,fan:.32,turn:1.45,shield:1.25},
  convergence:{damage:250,range:2400,speed:520,cd:8.4,kind:'veyra-disc',penetration:.5,arc:Math.PI*2,energy:28,energyOnly:true,saucer:true,charge:1.25,pellets:3,fan:.24,turn:.9,shield:1.15,splash:42,capital:true},
  pulse:{damage:18,range:850,speed:1400,cd:.5,kind:'veyra-pulse',penetration:0,arc:Math.PI*2,energy:3,energyOnly:true,saucer:true,charge:0,pellets:1,fan:0,shield:.85,screen:true}
 });
 const widths={fighter:14,bomber:16,frigate:20,destroyer:24,cruiser:28,battleship:32,carrier:34,flagship:38,bastion:36,spear:34};
 const palettes=new Map(),factionNames=new Map();
 const defaultPalette=Object.freeze({hull:'#aab8c1',shadow:'#344853',trim:'#5ccde7',dark:'#172834',bright:'#ecf5f7',accent:'#d29b57',weapon:'#bd7853',engine:'#7dd8f3',core:'#d59b58',window:'#adc9d0'});
 function setPalette(faction,colors,art={},names={}){
  if(!Array.isArray(colors)||colors.length!==10||colors.some(c=>!/^#[0-9a-f]{6}$/i.test(c)))throw Error('Use the original ten-color faction palette.');
  const palette={hull:colors[1],shadow:colors[2],weapon:colors[3],engine:colors[4],core:colors[5],dark:colors[6],window:colors[7],accent:colors[8],bright:colors[9],trim:colors[9],...art};
  factionNames.set(faction,{...names});palettes.set(faction,Object.freeze(palette));return palettes.get(faction);
 }
 function paletteFor(faction){return palettes.get(faction)||defaultPalette;}
 function appearance(p,faction,cutaway=false,bp){
  const palette=paletteFor(faction),c=catalog[p.kind],structural=c.group==='Structure';let cover=palette.hull,accent=palette.trim;
  const u=bp?(p.x+.5)/bp.width*2-1:0,v=bp?(p.y+.5-bp.height/2)*2/bp.width:0,av=Math.abs(v);
  if(c.id==='thruster'||c.id==='maneuver')cover=palette.shadow;
  if(weapons[c.id])cover=palette.weapon;
  if(structural&&bp){
   const stripes={aegis:av<.08&&u>-.27,martian:av<.08&&u>.13,helios:av>.30&&p.x%3===0,nomad:av>.35,
    imperium:av>.35||Math.abs(u-.13)<.06,aurora:av>.33&&av<.47,militia:(p.x*7+p.y*3)%17===0,
    federation:Math.hypot((u-.38)/.48,v/.39)>.82&&u>-.08,xenohive:(p.x+p.y*2)%11===0,
    machine:p.x%7===0||av>.33&&av<.39,reavers:u>.50,choir:Math.hypot((u+.13)/.69,v/.48)>.84,
    crystal:Math.abs(u+.10)*.78+av*1.45>.50,pirates:v>.15&&v<.28,ancients:av>.34||u>.63,
    veyra:faction==='veyra'&&(Math.hypot(u,v)>.69&&Math.hypot(u,v)<.87||Math.abs(Math.hypot(u,v)-.43)<.045),
    stormglass:Math.abs(v)>.22&&u>.20||p.x%7===0&&u<.20,
    loom:p.y%5===0&&u<.30||u>.45&&Math.abs(v)<.16,
    inertial:Math.abs(u+.27)<.09||v>.26&&p.y%4===0,
    frontier:Math.abs(v)<.06&&u>.1||u<-.25&&p.y%4===0,
    synod:Math.abs(v)>.22&&u>.1||Math.abs(u-.15)<.045,
    dominion:Math.abs(u+.38)<.07||Math.abs(u-.22)<.055,
    freeworlds:u<-.3&&p.y%3===0||v>.20&&u>.1,
    sporehost:(p.x+p.y*3)%9===0&&u<.5||v>.25&&u>.25,
    conclave:p.x%6===0||p.y%7===0&&u<.5};
   if(stripes[faction])cover=faction==='pirates'?palette.accent:palette.trim;
   else if(faction==='militia'&&(p.x*3+p.y*7)%13===0||faction==='crystal'&&v<0&&u>-.2)cover=palette.shadow;
   else if(faction==='veyra'&&Math.hypot(u,v)<.27)cover=palette.accent;
  }
  if(cutaway&&!structural)cover=c.color;
  return{cover,accent,palette,cutaway};
 }
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const copy=v=>JSON.parse(JSON.stringify(v));
 function size(part){const c=catalog[part.kind];return part.rotation%2?{w:c.h,h:c.w}:{w:c.w,h:c.h};}
 function signature(bp){let a=2166136261,b=2246822519;const text=JSON.stringify([bp.name,bp.faction,bp.shipClass,bp.width,bp.height,bp.parts.map(p=>[p.kind,p.x,p.y,p.rotation])]);for(let i=0;i<text.length;i++){a=Math.imul(a^text.charCodeAt(i),16777619);b=Math.imul(b^text.charCodeAt(i),3266489917);}return(a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0');}
 function normalize(input){
  if(!input||input.magic!=='VF-SHIP'||input.version!==VERSION)throw Error('Use a Voidfront component blueprint (version 1).');
  if(!classes.includes(input.shipClass)||typeof input.faction!=='string'||!/^[a-z]+$/.test(input.faction))throw Error('Unknown ship class or faction.');
  if(![input.width,input.height].every(n=>Number.isInteger(n)&&n>=6&&n<=MAX_GRID))throw Error('The grid must be between 6 and '+MAX_GRID+' cells on each side.');
  if(!Array.isArray(input.parts)||input.parts.length>input.width*input.height)throw Error('Invalid part list.');
  const bp={magic:'VF-SHIP',version:VERSION,name:typeof input.name==='string'?input.name.trim().slice(0,60)||'Untitled ship':'Untitled ship',faction:input.faction,shipClass:input.shipClass,width:input.width,height:input.height,parts:[]};
  for(const p of input.parts){
   if(!p||typeof p.kind!=='string'||!Object.hasOwn(catalog,p.kind)||![p.x,p.y,p.rotation].every(Number.isInteger)||p.rotation<0||p.rotation>3)throw Error('A part has an invalid type, position, or rotation.');
   const part={kind:p.kind,x:p.x,y:p.y,rotation:p.rotation},s=size(part);
   if(part.x<0||part.y<0||part.x+s.w>bp.width||part.y+s.h>bp.height)throw Error('A part is outside the grid.');bp.parts.push(part);
  }
  bp.id='blocks-'+signature(bp);return bp;
 }
 function analyze(input){
  const bp=normalize(input),cells=new Int16Array(bp.width*bp.height);cells.fill(-1);
  const errors=[],warnings=[],counts={},parts=bp.parts;let occupied=0,mass=0,hull=0,power=0,generation=0;
  for(let i=0;i<parts.length;i++){
   const p=parts[i],c=catalog[p.kind],s=size(p);counts[p.kind]=(counts[p.kind]||0)+1;mass+=c.mass;hull+=c.hp*s.w*s.h*3;power+=c.power;generation+=c.generation;
   for(let y=p.y;y<p.y+s.h;y++)for(let x=p.x;x<p.x+s.w;x++){const k=x+y*bp.width;if(cells[k]>=0)throw Error('Parts overlap at '+x+', '+y+'.');cells[k]=i;occupied++;}
  }
  const visited=new Uint8Array(cells.length),queue=new Int32Array(cells.length);let components=0;
  for(let k=0;k<cells.length;k++)if(cells[k]>=0&&!visited[k]){components++;let head=0,end=1;queue[0]=k;visited[k]=1;while(head<end){const p=queue[head++],x=p%bp.width;for(const q of [x?p-1:-1,x+1<bp.width?p+1:-1,p-bp.width,p+bp.width])if(q>=0&&q<cells.length&&cells[q]>=0&&!visited[q]){visited[q]=1;queue[end++]=q;}}}
  if(!occupied)errors.push('Place parts on the grid.');else if(components!==1)errors.push('Join every section with frame or corridors.');
  if(!counts.bridge)errors.push('Add a command bridge.');if(!counts.reactor)errors.push('Add a reactor.');
  if(!parts.some(p=>p.kind==='thruster'&&p.rotation===0))errors.push('Add a forward-facing main thruster (rotation 0).');
  if(generation<power)warnings.push('Power demand exceeds generation; systems will run at reduced output.');
  if(parts.some(p=>weapons[p.kind]&&p.kind!=='laser'&&!weapons[p.kind].energyOnly)&&!counts.ammo)warnings.push('Projectile weapons need an ammo store to fire.');
  if(!counts.maneuver)warnings.push('No maneuver jets: slower turns.');if(!counts.sensor)warnings.push('No sensor array: short acquisition range.');if(!counts.warp)warnings.push('No warp drive: this ship stays in its current system.');
  return{blueprint:bp,cells,errors,warnings,valid:errors.length===0,connected:components===1,components,occupied,parts:parts.length,mass,hull,power,generation,counts};
 }
 function blank(faction='aegis',shipClass='fighter'){return normalize({magic:'VF-SHIP',version:VERSION,name:'Untitled ship',faction,shipClass,width:48,height:32,parts:[]});}
 // Each faction has its own assembly grammar. Open wings, collars, nacelles
 // and lattice gaps are empty grid cells, with real frame struts between them.
 const layouts={
  aegis:{bridge:[.65,.5],core:[.43,.5],engines:[[.13,.32],[.13,.68]],guns:[[.82,.5],[.47,.25]],primary:'cannon',secondary:'cannon'},
  martian:{bridge:[.43,.5],core:[.27,.5],engines:[[.15,.25],[.15,.75]],guns:[[.80,.5],[.57,.28]],primary:'railgun',secondary:'railgun'},
  helios:{bridge:[.62,.5],core:[.44,.5],engines:[[.16,.28],[.16,.72]],guns:[[.77,.5],[.52,.24]],primary:'laser',secondary:'missile'},
  nomad:{bridge:[.70,.5],core:[.46,.5],engines:[[.19,.18],[.19,.82]],guns:[[.78,.5],[.40,.23]],primary:'missile',secondary:'cannon'},
  imperium:{bridge:[.33,.5],core:[.48,.5],engines:[[.13,.3],[.13,.7]],guns:[[.82,.5],[.57,.22]],primary:'cannon',secondary:'laser'},
  aurora:{bridge:[.69,.5],core:[.32,.5],engines:[[.13,.18],[.13,.82]],guns:[[.79,.5],[.48,.20]],primary:'laser',secondary:'laser'},
  militia:{bridge:[.71,.40],core:[.36,.52],engines:[[.12,.39],[.29,.77]],guns:[[.81,.39],[.52,.74]],primary:'cannon',secondary:'missile'},
  federation:{bridge:[.71,.5],core:[.41,.5],engines:[[.13,.15],[.13,.85]],guns:[[.80,.5],[.66,.26]],primary:'laser',secondary:'missile'},
  xenohive:{bridge:[.61,.5],core:[.39,.5],engines:[[.20,.23],[.20,.77]],guns:[[.84,.5],[.60,.24]],primary:'missile',secondary:'laser'},
  machine:{bridge:[.53,.5],core:[.31,.5],engines:[[.12,.22],[.12,.78]],guns:[[.82,.5],[.63,.23]],primary:'railgun',secondary:'railgun'},
  reavers:{bridge:[.34,.5],core:[.45,.5],engines:[[.13,.28],[.13,.72]],guns:[[.84,.28],[.63,.76]],primary:'missile',secondary:'cannon'},
  choir:{bridge:[.54,.5],core:[.31,.5],engines:[[.16,.32],[.16,.68]],guns:[[.80,.5],[.44,.16]],primary:'laser',secondary:'laser'},
  crystal:{bridge:[.58,.5],core:[.37,.5],engines:[[.15,.29],[.15,.71]],guns:[[.84,.5],[.47,.22]],primary:'laser',secondary:'railgun'},
  pirates:{bridge:[.39,.44],core:[.54,.52],engines:[[.12,.30],[.23,.72]],guns:[[.83,.43],[.47,.74]],primary:'cannon',secondary:'missile'},
  ancients:{bridge:[.48,.5],core:[.34,.5],engines:[[.13,.30],[.13,.70]],guns:[[.84,.5],[.56,.15]],primary:'laser',secondary:'laser'},
  veyra:{bridge:[.55,.5],core:[.40,.5],engines:[[.22,.32],[.22,.68]],guns:[[.76,.35],[.76,.65]],primary:'lens',secondary:'lens'}
 };
 const fighterPlans={
  aegis:['..............','..............','.....###......','...#######....','.###########..','.############.','.############.','...#######....','.....###......','..............','..............','..............'],
  martian:['..............','..............','.###..........','.#####........','.########.....','.############.','.############.','.########.....','.#####........','.###..........','..............','..............'],
  helios:['..............','..............','..#.#.#.#.....','..########....','.##########...','.############.','.############.','.##########...','..########....','..#.#.#.#.....','..............','..............'],
  nomad:['..............','..............','..######......','..######......','....#....##...','.############.','.############.','....#....##...','..######......','..######......','..............','..............'],
  imperium:['..............','..............','..##..##......','.####.###.....','.#########....','.############.','.############.','.#########....','.####.###.....','..##..##......','..............','..............'],
  aurora:['..............','..............','.#########....','.##########...','..##########..','..###.....###.','..###.....###.','..##########..','.##########...','.#########....','..............','..............'],
  militia:['..............','..............','..###.........','.#######......','.############.','.############.','.##########...','.########.....','..######......','..####........','..............','..............'],
  xenohive:['..............','..............','.......##.....','...###.####...','..##########..','.############.','.############.','..##########..','...###.####...','.......##.....','..............','..............'],
  machine:['..............','..............','.##########...','.##.....###...','.##..######...','.############.','.############.','.##..######...','.##.....###...','.##########...','..............','..............'],
  reavers:['..............','..............','.####.........','..#####....##.','..###########.','.#########....','.#########....','..###########.','..#####....##.','.####.........','..............','..............'],
  choir:['..............','..............','...######.....','..###..###....','.###....###...','.############.','.############.','.###....###...','..###..###....','...######.....','..............','..............'],
  crystal:['..............','..............','.....##.......','....####......','..########....','.############.','.############.','..########....','....####......','.....##.......','..............','..............'],
  pirates:['..............','..............','..####........','.########.....','.##########...','.############.','.############.','.########.....','...#######....','....###.......','..............','..............']
 };
 function assemblyCell(faction,type,u,v,cell){
  const tiny=type==='fighter'||type==='bomber',av=Math.abs(v),breadth={fighter:.82,bomber:1.06,frigate:.82,destroyer:.94,cruiser:1,battleship:1.09,carrier:1.1,flagship:1.15,bastion:1.2,spear:.68}[type];
  const y=v/breadth,ay=Math.abs(y),edge=Math.max(cell*.6,.075);
  const rect=(a,b,c,d)=>u>a&&u<b&&y>c&&y<d;
  const ellipse=(x,rx,ry)=>Math.hypot((u-x)/rx,y/ry);
  const keel=rect(-.86,.93,-edge,edge),bay=rect(tiny?-.65:-.48,tiny?.53:.29,tiny?-.23:-.19,tiny?.23:.19);
  let body=false;
  switch(faction){
   case'aegis': // Armored naval keel, stepped escort wings, squared aft pods.
    body=keel||bay||u>-.77&&u<.88&&ay<.28*Math.max(.22,1-u*.72)||rect(-.61,.05,-.40,.40)||rect(-.79,-.49,-.29,.29);break;
   case'martian': // A long accelerator prow ahead of a blunt industrial drive block.
    body=keel||bay||u>-.72&&u<.92&&ay<.30*(.94-u)||rect(-.80,-.42,-.43,.43)||u>-.1&&u<.62&&Math.abs(ay-(.26-u*.15))<edge*.65;break;
   case'helios': // Broad solar hull with actual stepped radiator teeth along both sides.
    body=keel||bay||u>-.70&&u<.80&&ay<.35*(1-Math.max(0,u)*.6)||u>-.63&&u<.26&&ay<.49&&(Math.floor((u+1)*12)%3!==0)||rect(-.79,-.58,-.33,.33);break;
   case'nomad':{ // Detached-looking habitation pods joined by two slender load-bearing ribs.
    const pods=rect(-.75,.21,.33,.52)||rect(-.75,.21,-.52,-.33),ribs=(Math.abs(u+.43)<edge||Math.abs(u-.06)<edge)&&ay<.48;
    body=keel||bay||pods||ribs||ellipse(.56,.28,.24)<1;break;}
   case'imperium': // Cathedral spine, armored arrowhead and broadside buttresses.
    body=keel||bay||rect(-.73,.26,-.31,.31)||u>.12&&u<.91&&ay<(.96-u)*.48||rect(-.64,-.34,-.48,.48)||rect(-.09,.14,-.41,.41);break;
   case'aurora':{ // Split swept wings enclose two genuine ion-channel openings.
    const wings=u>-.81&&u<.73&&Math.abs(ay-(.27+(.63-u)*.13))<Math.max(edge,.08),links=(Math.abs(u+.48)<edge||Math.abs(u-.25)<edge)&&ay<.47;
    body=keel||bay||wings||links||ellipse(.62,.28,.15)<1;break;}
   case'militia': // Off-center cabin, container work deck, salvage tug and mismatched drives.
    body=keel||rect(-.73,.24,-.28,.35)||rect(.12,.68,-.29,.11)||rect(-.43,.01,.34,.53)||rect(-.86,-.64,-.21,.12)||u>.57&&u<.90&&y>-.17&&y<.06;
    if(type==='bomber')body=body||rect(-.09,.48,.08,.39);break;
   case'federation':{ // Forward saucer, narrow neck, engineering hull and two warp nacelles.
    const saucer=ellipse(.38,.48,.39)<1,nacelles=rect(-.84,-.06,.45,.59)||rect(-.84,-.06,-.59,-.45),pylons=Math.abs(u+.28)<edge&&ay<.54;
    body=keel||bay||saucer||nacelles||pylons;break;}
   case'xenohive':{ // Interlocked brood lobes under a scalloped chitin carapace.
    const shell=ellipse(-.06,.70,.35+.045*Math.cos(u*17))<1,claws=u>.20&&u<.86&&Math.abs(ay-(.30-u*.20))<edge;
    body=keel||bay||shell||claws||ellipse(-.47,.22,.48)<1||ellipse(.12,.24,.45)<1;break;}
   case'machine':{ // Rectilinear lattice rails, crossbars and a protected logic nucleus.
    const rail=rect(-.84,.54,.32,.44)||rect(-.84,.54,-.44,-.32),bars=(Math.abs(u+.57)<edge||Math.abs(u+.10)<edge||Math.abs(u-.38)<edge)&&ay<.43;
    body=keel||bay||rail||bars||rect(.48,.84,-.16,.16);
    if(['carrier','bastion','flagship'].includes(type))body=body||rect(-.61,.18,.54,.66)||rect(-.61,.18,-.66,-.54)||Math.abs(u+.36)<edge&&ay<.61;break;}
   case'reavers':{ // Forward hooked attack blades and a forked, exposed bow.
    const blades=u>-.77&&u<.88&&Math.abs(ay-(.34-u*.24))<edge*1.3,brace=Math.abs(u+.47)<edge&&ay<.53;
    body=keel&&u<.60||bay||blades||brace||rect(.59,.82,.12,.26)||rect(.59,.82,-.26,-.12);break;}
   case'choir':{ // Hollow resonance collar, offset rib and a forward tuning aperture.
    const ring=ellipse(-.13,.69,.48),rib=Math.abs(u+.19)<edge&&ay<.44;
    body=keel||bay||ring>.69&&ring<1||rib||ellipse(.61,.25,.18)<1;
    if(['flagship','bastion'].includes(type))body=body||Math.abs(ellipse(-.13,.43,.29)-1)<edge;break;}
   case'crystal':{ // Faceted diamond with real shard branches and tapered crystal tips.
    const facet=Math.abs(u+.10)*.78+ay*1.45,branches=u>-.69&&u<.47&&Math.abs(ay-Math.abs(u+.12)*.64)<edge;
    body=keel||bay||facet<.68||branches||u>.41&&u<.92&&ay<(.94-u)*.25;break;}
   case'pirates': // Stolen asymmetric gun decks, one broadside sponson and a patched stern.
    body=keel||bay||u>-.78&&u<.78&&y>-.28*(1-Math.max(0,u)*.7)&&y<.32*(1-Math.max(0,u)*.4)||rect(-.58,.17,.30,.49)||rect(-.82,-.48,-.37,-.18)||rect(.30,.61,-.38,-.14);break;
   case'veyra':{ // Whole discs, nested lens rings and distinct carrier apertures.
    const r=Math.hypot(u,v),theta=Math.atan2(v,u),rim=type==='flagship'?.84+.055*Math.cos(theta*8):type==='bomber'?.82+.06*Math.cos(theta*4):type==='destroyer'?.82+.035*Math.cos(theta*6):.87;
    body=r<rim;
    if(type==='carrier')body=body&&!(Math.abs(u)<.31&&av>.32&&av<.59);
    if(type==='flagship')body=body&&!(r>.46&&r<.58&&Math.abs(Math.sin(theta*4))>.60);
    break;}
   case'ancients':{
    // Each relic class has a different monumental arch topology.
    const rx=u+.06,ring=ellipse(-.06,.83,.58),spokes=(Math.abs(u+.17)<edge||Math.abs(ay-Math.abs(rx)*.67)<edge)&&ring<.96;
    if(type==='cruiser'){const diamond=Math.abs(rx)+ay*1.28;body=keel||bay||diamond>.52&&diamond<.84||Math.abs(u+.22)<edge&&ay<.53;}
    else if(type==='battleship'){const oct=Math.max(Math.abs(rx),ay*1.25)+.34*Math.min(Math.abs(rx),ay*1.25);body=keel||bay||oct>.65&&oct<.87||spokes;}
    else if(type==='carrier'){const l=ellipse(-.35,.43,.49),r=ellipse(.30,.42,.49);body=keel||bay||l>.64&&l<1||r>.64&&r<1||(Math.abs(u+.35)<edge||Math.abs(u-.30)<edge)&&ay<.48;}
    else if(type==='flagship')body=keel||bay||ring>.80&&ring<1||ring>.43&&ring<.61||spokes;
    else body=keel||bay||Math.max(Math.abs(rx),ay*1.40)>.62&&Math.max(Math.abs(rx),ay*1.40)<.84||spokes;
    break;}
  }
  // Class roles stay visible within the faction's own construction grammar.
  if(type==='bomber'&&faction!=='militia')body=body||rect(-.22,.28,-.28,.28);
  if(type==='carrier'&&!['ancients','machine','federation','veyra'].includes(faction))body=body||rect(-.48,.03,-.28,.28);
  if(type==='bastion'&&faction!=='ancients')body=body||rect(-.64,-.26,-.46,.46);
  if(type==='spear')body=body&&!(u>.28&&ay>.19)||keel;
  return body;
 }
 function connectAssembly(mask,width,height){
  // Join contour islands by the shortest physical frame path. Unlike filling
  // every column, this preserves wing channels, rings and nacelle openings.
  const n=mask.length,queue=new Int32Array(n),main=new Uint8Array(n),parent=new Int32Array(n);
  const neighbors=(p,fn)=>{const x=p%width;if(x>1)fn(p-1);if(x<width-2)fn(p+1);if(p>=width*2)fn(p-width);if(p<width*(height-2))fn(p+width);};
  for(;;){main.fill(0);let first=mask.indexOf(1),head=0,end=1;queue[0]=first;main[first]=1;
   while(head<end){const p=queue[head++];neighbors(p,q=>{if(mask[q]&&!main[q]){main[q]=1;queue[end++]=q;}});}
   let complete=true;for(let i=0;i<n;i++)if(mask[i]&&!main[i]){complete=false;break;}if(complete)return;
   parent.fill(-1);head=0;for(let i=0;i<end;i++)parent[queue[i]]=queue[i];let found=-1;
   while(head<end&&found<0){const p=queue[head++];neighbors(p,q=>{if(parent[q]>=0||found>=0)return;parent[q]=p;queue[end++]=q;if(mask[q]&&!main[q])found=q;});}
   if(found<0)throw Error('Unable to connect faction assembly.');while(!main[found]){mask[found]=1;found=parent[found];}
  }
 }
 function preset(faction,type,assets){
  if(sciFi?.moduleForFaction(faction))return sciFi.moduleForFaction(faction).preset(type,{VERSION,widths,catalog,size,normalize,analyze});
  if(faction==='frontier')return frontier.preset(type,{VERSION,widths,catalog,size,normalize,analyze});
  if(expansion?.factions[faction])return expansion.preset(faction,type,{VERSION,widths,catalog,size,normalize,analyze});
  const design=assets.designs[faction];if(!design?.allowed.includes(type))throw Error('This faction does not build '+type+' hulls.');
  const width=widths[type],aspect={ancients:.98,federation:.94,machine:.86,aurora:.88,nomad:.88,choir:.88,reavers:.82,xenohive:.82,helios:.84,imperium:.84,militia:.80,pirates:.80,veyra:1}[faction]||.76;
  const height=Math.max(12,Math.round(width*aspect)),tiny=type==='fighter'||type==='bomber',mask=new Uint8Array(width*height),reserved=new Uint8Array(mask.length),parts=[],layout=layouts[faction];
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++)if(type==='fighter'&&faction!=='veyra'?fighterPlans[faction]?.[y]?.[x]==='#':assemblyCell(faction,type,(x+.5)/width*2-1,(y+.5-height/2)*2/width,2/width))mask[x+y*width]=1;
  connectAssembly(mask,width,height);
  function install(kind,position,rotation=0){
   const part={kind,x:0,y:0,rotation},s=size(part),tx=position[0]*width,ty=position[1]*height;let best=null,score=Infinity;
   for(let y=1;y<=height-1-s.h;y++)for(let x=1;x<=width-1-s.w;x++){
    let fits=true;for(let yy=y;yy<y+s.h&&fits;yy++)for(let xx=x;xx<x+s.w;xx++)if(!mask[xx+yy*width]||reserved[xx+yy*width]){fits=false;break;}
    const d=(x+s.w/2-tx)**2+(y+s.h/2-ty)**2;if(fits&&d<score){score=d;best={kind,x,y,rotation};}
   }
   if(!best)throw Error('Preset has no space for '+kind+': '+faction+'/'+type);
   parts.push(best);for(let y=best.y;y<best.y+s.h;y++)for(let x=best.x;x<best.x+s.w;x++)reserved[x+y*width]=1;
  }
  // Small craft keep power under the armored center/forward wing, away from
  // the exposed aft rim. Ordinary impact chips must not erase the whole core.
  install('reactor',tiny?(faction==='aurora'?[.68,.30]:[.50,.50]):layout.core);install('bridge',layout.bridge);
  install('warp',[.28,.5]);
  for(const position of layout.engines)install('thruster',position);
  install(faction==='veyra'?(type==='fighter'?'pulse':type==='bomber'?'convergence':layout.primary):type==='spear'?'railgun':type==='bomber'&&layout.primary==='cannon'?'missile':layout.primary,layout.guns[0]);
  // Fit the large functional rooms before singles, including on hollow relics.
  if(!tiny){install(faction==='machine'?'heavyArmor':'shield',[.49,.69]);install('battery',[.37,.30]);install('cooler',[.28,.68]);install('repair',[.25,.5]);install(layout.secondary,layout.guns[1]);install(faction==='veyra'?'pulse':'flak',[.45,.78]);}
  install('crew',[.54,.64]);install('ammo',[.67,.70]);
  if(['carrier','flagship','bastion'].includes(type))install('hangar',[.38,.30]);
  if(faction==='militia'&&!tiny)install('cargo',[.27,.60]);
  if(faction==='veyra'&&['battleship','flagship'].includes(type))install('convergence',[.69,.50]);
  if(faction==='veyra'&&type==='carrier')install('hangar',[.51,.70]);
  if(faction==='veyra'){install('maneuver',[.70,.22]);install('maneuver',[.70,.78],2);}
  // Supply the fitted banks, shields and forthcoming jets/sensor at full power.
  // Larger energy/rail hulls receive a second real reactor, not a free multiplier.
  if(parts.reduce((sum,p)=>sum+catalog[p.kind].power,0)+9>80)install('reactor',[.56,.38]);
  install('maneuver',[.31,.20]);install('maneuver',[.31,.80],2);install('sensor',[.75,.34]);
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++)if(mask[x+y*width]&&!reserved[x+y*width]){
   const boundary=!mask[x-1+y*width]||!mask[x+1+y*width]||!mask[x+(y-1)*width]||!mask[x+(y+1)*width];
   parts.push({kind:boundary?'armor':Math.abs(y-height/2)<1?'corridor':'frame',x,y,rotation:0});
  }
  const bp=normalize({magic:'VF-SHIP',version:VERSION,name:factionNames.get(faction)?.[type]||design.name+' '+type,faction,shipClass:type,width,height,parts}),report=analyze(bp);if(!report.valid)throw Error(report.errors.join(' '));return bp;
 }
 const factionRefits=Object.freeze({
  aegis:{cannon:'burstCannon',laser:'cutter'},martian:{railgun:'siegeRail'},
  helios:{laser:'plasma',missile:'torpedo'},nomad:{cannon:'flechette',missile:'torpedo'},
  imperium:{cannon:'burstCannon',laser:'cutter'},aurora:{laser:'ion'},
  militia:{cannon:'flechette',missile:'torpedo'},federation:{laser:'ion',missile:'torpedo'},
  xenohive:{missile:'corrosive',laser:'plasma'},machine:{railgun:'siegeRail'},
  reavers:{missile:'torpedo',cannon:'flechette'},choir:{laser:'ion'},
  crystal:{laser:'shard',railgun:'siegeRail'},pirates:{cannon:'flechette',missile:'torpedo'},
  ancients:{laser:'cutter',railgun:'siegeRail'},veyra:{lens:'phaseLens',convergence:'phaseConvergence',pulse:'screenPulse'}
 });
 // Refit only newly spawned fighter designs. Keep every occupied hull cell;
 // spare/oversized weapon casing becomes armor, never a disconnected hole.
 function fighterRefit(input){
  const bp=normalize(input);if(bp.shipClass!=='fighter')return bp;
  let armed=false;const parts=[];
  for(const p of bp.parts){
   const kit=weapons[p.kind];if(!kit){parts.push(p);continue;}
   const footprint=size(p),active=!armed&&kit.damage>0;
   const bx=p.rotation===0?p.x+footprint.w-1:p.rotation===2?p.x:p.x+Math.floor(footprint.w/2);
   const by=p.rotation===1?p.y+footprint.h-1:p.rotation===3?p.y:p.y+Math.floor(footprint.h/2);
   for(let y=p.y;y<p.y+footprint.h;y++)for(let x=p.x;x<p.x+footprint.w;x++)parts.push({kind:active&&x===bx&&y===by?'fighterBlaster':'armor',x,y,rotation:active&&x===bx&&y===by?p.rotation:0});
   if(active)armed=true;
  }
  if(armed&&!parts.some(p=>p.kind==='ammo')){
   const cells=new Map();for(let i=0;i<parts.length;i++){const p=parts[i];if(['armor','frame','corridor','heavyArmor'].includes(p.kind)&&size(p).w===1&&size(p).h===1)cells.set(p.x+','+p.y,i);}
   let store=null;for(const p of parts){if(!cells.has(p.x+','+p.y))continue;for(const [dx,dy,rotation]of [[0,1,0],[1,0,1]]){const adjacent=cells.get((p.x+dx)+','+(p.y+dy));if(adjacent!==undefined){store={indices:new Set([cells.get(p.x+','+p.y),adjacent]),part:{kind:'ammo',x:p.x,y:p.y,rotation}};break;}}if(store)break;}
   if(store){const remaining=parts.filter((_,i)=>!store.indices.has(i));parts.length=0;parts.push(...remaining,store.part);}
  }
  return normalize({...bp,parts});
 }
 function refit(input){const bp=normalize(input);if(expansion?.factions[bp.faction])return bp;const map=factionRefits[bp.faction]||{};return normalize({...bp,parts:bp.parts.map(p=>({...p,kind:map[p.kind]|| (p.kind==='railgun'?'siegeRail':p.kind==='missile'?'torpedo':p.kind)}))});}
 const primaryWeapons=new WeakMap();
 function primaryWeapon(bp){if(!bp)return null;if(primaryWeapons.has(bp))return primaryWeapons.get(bp);const part=bp.parts.find(p=>weapons[p.kind]),value=part?{part,kit:weapons[part.kind],catalog:catalog[part.kind]}:null;primaryWeapons.set(bp,value);return value;}
 const nativeWeapons=new WeakMap();
 function nativeWeapon(bp,base,part){const primary=part?{part,kit:weapons[part.kind],catalog:catalog[part.kind]}:primaryWeapon(bp);if(!primary?.kit?.refit)return base;const k=primary.kit;let cache=nativeWeapons.get(bp);if(!cache)nativeWeapons.set(bp,cache=new Map());let cached=cache.get(base);if(!cached)cache.set(base,cached=new Map());if(cached.has(primary.part.kind))return cached.get(primary.part.kind);
  const result={...base,label:base.label+' / '+primary.catalog.name,kind:k.beam?'beam':k.kind,color:primary.catalog.color,
   speed:k.speed?Math.min(base.speed,k.speed/600):base.speed,damage:base.damage*(k.jam?.8:k.burn||k.corrode?.85:1),
   shield:k.shield||base.shield,penetration:k.penetration,ricochet:false,shards:k.shards||0,
   splash:k.splash||0,jam:k.jam||0,burn:k.burn||0,corrode:k.corrode||0,
   pellets:k.pellets||1,spread:k.spread||.004,beam:!!k.beam,energyOnly:!!k.energyOnly,refit:true};cached.set(primary.part.kind,Object.freeze(result));return result;
 }
 function compile(input,{team=0,radius=5.5,materials={ARMOR:1,FRAME:2,INNER:3,ENGINE:4,CORE:5,HANGAR:6,BRIDGE:7,GUN:8}}={}){
  const report=analyze(input);if(!report.valid)throw Error(report.errors.join(' '));const bp=report.blueprint,nx=bp.width,ny=bp.height,nz=3,plane=nx*ny,cs=radius*1.88/widths[bp.shipClass],mat=new Uint8Array(plane*nz),hp=new Uint8Array(mat.length),role=new Uint8Array(mat.length),partAt=report.cells,top=new Int8Array(plane);top.fill(-1);
  const roles=new Uint32Array(8),componentDensity=new Float64Array(mat.length),guns=Array.from({length:3},()=>({x:0,y:0,n:0})),partRoles=[];let weapon=0,count=0,totalHP=0;
  for(let k=0;k<bp.parts.length;k++)partRoles[k]=bp.parts[k].kind==='reactor'?5:bp.parts[k].kind==='bridge'?7:bp.parts[k].kind==='thruster'||bp.parts[k].kind==='maneuver'?1:bp.parts[k].kind==='hangar'?6:weapons[bp.parts[k].kind]?2+(weapon++%3):0;
  for(let p=0;p<plane;p++){const k=partAt[p];if(k<0)continue;top[p]=nz-1;const c=catalog[bp.parts[k].kind],r=partRoles[k],m=c.id==='armor'||c.id==='heavyArmor'?materials.ARMOR:r===5?materials.CORE:r===7?materials.BRIDGE:r===1?materials.ENGINE:r===6?materials.HANGAR:r>=2&&r<=4?materials.GUN:materials.FRAME;
   const dims=size(bp.parts[k]),density=c.mass/(dims.w*dims.h*nz);
   for(let z=0;z<nz;z++){const i=p+z*plane;mat[i]=z===nz-1||r===5?m:materials.FRAME;hp[i]=c.hp;role[i]=r;componentDensity[i]=density;count++;totalHP+=hp[i];roles[r]++;if(r>=2&&r<=4){const g=guns[r-2];g.x+=(p%nx+.5-nx/2)*cs;g.y+=(Math.floor(p/nx)+.5-ny/2)*cs;g.n++;}}
  }
  for(const g of guns)if(g.n){g.x/=g.n;g.y/=g.n;}
  let boundingRadius=1;for(let p=0;p<plane;p++)if(partAt[p]>=0)boundingRadius=Math.max(boundingRadius,Math.hypot(p%nx+.5-nx/2,Math.floor(p/nx)+.5-ny/2)*cs+cs*.72);
  return{key:team+':'+bp.id,type:bp.shipClass,team,nx,ny,nz,plane,cs,mat,hp,role,top,count,totalHP,roles,guns,gunX:guns.map(g=>g.x/radius),sprite:null,rendition:3,factionStyle:bp.faction,componentVersion:VERSION,blueprint:bp,partAt,partRoles,componentDensity,boundingRadius,pixelScale:12};
 }
 function health(model,volume=model){
  const sums=new Float64Array(model.blueprint.parts.length),capacity=new Float64Array(sums.length),cells=model.partAt;
  for(let p=0;p<cells.length;p++){const k=cells[p];if(k<0)continue;for(let z=0;z<model.nz;z++){const i=p+z*model.plane;capacity[k]+=catalog[model.blueprint.parts[k].kind].hp;if(volume.mat[i])sums[k]+=volume.hp[i];}}
  return Array.from(sums,(value,i)=>capacity[i]?clamp(value/capacity[i],0,1):0);
 }
 function outputs(bp,healths=bp.parts.map(()=>1)){
  let generation=0,demand=0,thrust=0,turn=0,shield=0,bridge=0,core=0,hangar=0,ammo=0,warp=0,sensor=0,crew=0,battery=0,cooling=0,repair=0,weaponsAlive=0;
  for(let i=0;i<bp.parts.length;i++){
   const p=bp.parts[i],c=catalog[p.kind],h=healths[i]>=.25?healths[i]:0;generation+=c.generation*h;demand+=c.power*h;
   if(p.kind==='thruster'&&p.rotation===0)thrust+=h;if(p.kind==='maneuver')turn+=h;
   if(p.kind==='shield')shield+=h;if(p.kind==='bridge')bridge+=h;if(p.kind==='reactor')core+=h;
   if(p.kind==='hangar')hangar+=h;if(p.kind==='ammo')ammo+=h;if(p.kind==='warp')warp+=h;if(p.kind==='sensor')sensor+=h;
   if(p.kind==='crew')crew+=h*12;if(p.kind==='battery')battery+=h*120;if(p.kind==='cooler')cooling+=h;if(p.kind==='repair')repair+=h;
   if(weapons[p.kind])weaponsAlive+=h;
  }
  return{generation,demand,power:clamp(generation/Math.max(1,demand),0,1),thrust,turn,shield,bridge,core,hangar,ammo,warp,sensor,crew,battery,cooling,weaponsAlive,repair};
 }
 const propulsionGeometry=new WeakMap();
 function massGeometry(model){
  let geometry=propulsionGeometry.get(model);if(geometry)return geometry;
  let mass=0,sx=0,sy=0,polar=0;
  for(let i=0;i<model.mat.length;i++)if(model.mat[i]){const p=i%model.plane,x=(p%model.nx+.5-model.nx/2)*model.cs,y=(Math.floor(p/model.nx)+.5-model.ny/2)*model.cs,m=model.componentDensity[i];mass+=m;sx+=x*m;sy+=y*m;polar+=(x*x+y*y+model.cs*model.cs/6)*m;}
  const cx=sx/mass,cy=sy/mass;geometry={mass,cx,cy,polar:polar-mass*(cx*cx+cy*cy)};propulsionGeometry.set(model,geometry);return geometry;
 }
 // Force and torque come from real mounting positions and surviving output.
 // Cache this small matrix per hull revision; the controller scans engines,
 // never all of the ship's blocks, during the fixed 60 Hz integration.
 function propulsion(model,healths,options){
  const bp=model.blueprint,geometry=massGeometry(model),mass=options.mass,acceleration=options.acceleration,turn=options.turn,
   cx=options.cx??geometry.cx,cy=options.cy??geometry.cy,normal=outputs(bp),forceScale=Math.max(.001,mass*acceleration),
   inertia=geometry.polar*mass/geometry.mass,torqueScale=Math.max(.001,inertia*turn*4),
   mainForce=forceScale/Math.max(1,normal.thrust),jetForce=Math.max(forceScale*.8,torqueScale/Math.max(model.cs,Math.sqrt(geometry.polar/geometry.mass)))/Math.max(1,normal.turn),axes=[];
  const add=(i,x,y,fx,fy,positive)=>{const torque=(x-cx)*fy-(y-cy)*fx;axes.push({part:i,x:fx,y:fy,torque,a:fx/forceScale,b:fy/forceScale,c:torque/torqueScale,positive});};
  for(let i=0;i<bp.parts.length;i++){
   const p=bp.parts[i],h=healths[i]>=.25?healths[i]:0;if(!h||!['thruster','maneuver'].includes(p.kind))continue;
   const s=size(p),x=(p.x+s.w/2-model.nx/2)*model.cs,y=(p.y+s.h/2-model.ny/2)*model.cs;
   if(p.kind==='thruster'){const fx=[1,0,-1,0][p.rotation]*mainForce*h,fy=[0,1,0,-1][p.rotation]*mainForce*h;add(i,x,y,fx,fy,true);}
   else{add(i,x,y,jetForce*h,0,false);add(i,x,y,0,jetForce*h,false);}
  }
  let aa=0,ab=0,ac=0,bb=0,bc=0,cc=0;for(const q of axes){aa+=q.a*q.a;ab+=q.a*q.b;ac+=q.a*q.c;bb+=q.b*q.b;bc+=q.b*q.c;cc+=q.c*q.c;}
  const ridge=Math.max(1,aa,bb,cc)*1e-9;aa+=ridge;bb+=ridge;cc+=ridge;
  const A=bb*cc-bc*bc,B=ac*bc-ab*cc,C=ab*bc-ac*bb,D=aa*cc-ac*ac,E=ab*ac-aa*bc,F=aa*bb-ab*ab,det=aa*A+ab*B+ac*C;
  return{axes,forceScale,torqueScale,inverse:[A/det,B/det,C/det,D/det,E/det,F/det],throttles:new Float64Array(axes.length),result:{x:0,y:0,torque:0,effort:0},cx,cy};
 }
 function solvePropulsion(drive,x,y,torque,power=1){
  const {axes,inverse:g,throttles:u}=drive,out=drive.result;u.fill(0);let fx=0,fy=0,ft=0;
  const dx=x/drive.forceScale,dy=y/drive.forceScale,dt=torque/drive.torqueScale;
  // Bounded least-squares allocation. Opposed maneuver pairs can reverse;
  // main engines can only push. Saturation leaves real residual drift/torque.
  for(let pass=0;pass<4;pass++){
   const rx=dx-fx,ry=dy-fy,rt=dt-ft,vx=g[0]*rx+g[1]*ry+g[2]*rt,vy=g[1]*rx+g[3]*ry+g[4]*rt,vt=g[2]*rx+g[4]*ry+g[5]*rt;fx=fy=ft=0;
   for(let i=0;i<axes.length;i++){const q=axes[i];u[i]=clamp(u[i]+q.a*vx+q.b*vy+q.c*vt,q.positive?0:-power,power);fx+=q.a*u[i];fy+=q.b*u[i];ft+=q.c*u[i];}
  }
  out.x=fx*drive.forceScale;out.y=fy*drive.forceScale;out.torque=ft*drive.torqueScale;out.effort=0;for(const v of u)out.effort=Math.max(out.effort,Math.abs(v));return out;
 }
 function propulsionCheck(bp){
  let mass=0,sx=0,sy=0;for(const p of bp.parts){const s=size(p),m=catalog[p.kind].mass;mass+=m;sx+=(p.x+s.w/2)*m;sy+=(p.y+s.h/2)*m;}
  const cx=mass?sx/mass:bp.width/2,cy=mass?sy/mass:bp.height/2;let thrust=0,moment=0,lever=0,jets=0;
  for(const p of bp.parts){const s=size(p),x=p.x+s.w/2-cx,y=p.y+s.h/2-cy;if(p.kind==='thruster'&&p.rotation===0){thrust++;moment-=y;}if(p.kind==='maneuver'){jets++;lever+=Math.hypot(x,y);}}
  return{cx,cy,offset:thrust?moment/thrust:0,lever:jets?lever/jets:0,jets};
 }
 // Deluxe in-battle hull pass, gated like combat spectacle. Visual.configure
 // is the plumbing pattern: Components.configure({deluxeHull:true}) arms an
 // extra art-pipeline detail + AO/rim pass per part rect. Default false, so
 // the shipped look is byte-identical. Tiny parts (under 6px a side) and an
 // exhausted per-frame rect budget skip the pass in call order; the host
 // resets the budget each frame via resetDeluxeBudget().
 let deluxeHull=false;
 const DELUXE_MIN_PX=6,DELUXE_RECT_BUDGET=4096;let deluxeUsed=0;
 function configure(prefs={}){if(prefs&&typeof prefs.deluxeHull==='boolean')deluxeHull=!!prefs.deluxeHull;return{deluxeHull};}
 function resetDeluxeBudget(){deluxeUsed=0;return deluxeUsed;}
 function deluxeBudgetUsed(){return deluxeUsed;}
 function deluxeArt(){
  try{if(typeof module==='object'&&module.exports)return require('./23-art-pipeline.js');}catch(error){}
  const host=typeof globalThis==='object'?globalThis:null,Art=host&&host.VFArtPipeline;return Art||null;
 }
 // Editor and physical sprites share the same part geometry and palette.
 // Exterior armor carries faction paint; Cutaway reveals system colors.
 // Geometry and all damage clipping still come from the physical grid.
 function paintPart(g,p,x,y,cell,health=1,selected=false,faction='aegis',cutaway=false,bp){
  const c=catalog[p.kind],s=size(p),w=s.w*cell,h=s.h*cell,inset=Math.max(.7,cell*.045);g.save();g.translate(x,y);
  const {palette,cover:color}=appearance(p,faction,cutaway,bp);
  g.fillStyle=health<.25?'#303942':color;g.fillRect(inset,inset,w-inset*2,h-inset*2);
  const bevel=g.createLinearGradient(0,0,w,h);bevel.addColorStop(0,'#ffffff30');bevel.addColorStop(.45,'#ffffff00');bevel.addColorStop(1,'#04101d65');g.fillStyle=bevel;g.fillRect(inset,inset,w-inset*2,h-inset*2);
  g.strokeStyle=selected?'#d6b8ff':palette.dark+'77';g.lineWidth=selected?2:Math.max(.6,cell*.025);g.strokeRect(inset,inset,w-inset*2,h-inset*2);
  if(cell>=9){
   g.save();g.translate(w/2,h/2);g.rotate(p.rotation*Math.PI/2);const a=c.w*cell,b=c.h*cell,glyph=refitSpecs.find(p=>p[0]===c.id)?.[1]||c.id;g.translate(-a/2,-b/2);g.strokeStyle=palette.dark;g.lineWidth=Math.max(1,cell*.05);g.beginPath();
   if(glyph==='frame'&&cutaway){g.moveTo(3,3);g.lineTo(a-3,b-3);g.moveTo(a-3,3);g.lineTo(3,b-3);}
   else if(glyph==='cannon'||glyph==='flak'){g.arc(a*.43,b*.5,b*.25,0,Math.PI*2);g.moveTo(a*.42,b*.5);g.lineTo(a*.93,b*.5);if(glyph==='flak'){g.moveTo(a*.5,b*.35);g.lineTo(a*.93,b*.35);}}
   else if(glyph==='burstGaussBattery'){for(const y of [.26,.5,.74]){g.rect(a*.2,b*(y-.07),a*.55,b*.14);g.moveTo(a*.75,b*y);g.lineTo(a*.95,b*y);}}
   else if(glyph==='interceptorFlakRing'){g.arc(a*.5,b*.5,b*.32,0,Math.PI*2);for(const y of [.3,.5,.7]){g.moveTo(a*.48,b*y);g.lineTo(a*.95,b*y);}}
   else if(glyph==='siegeKineticTorpedo'){for(const y of [.32,.68]){g.rect(a*.18,b*(y-.12),a*.50,b*.24);g.moveTo(a*.68,b*(y-.12));g.lineTo(a*.9,b*y);g.lineTo(a*.68,b*(y+.12));}}
   else if(glyph==='railgun'||glyph==='spinalMassDriver'){for(const j of [.22,.4,.58,.76]){g.moveTo(a*j,b*.24);g.lineTo(a*j,b*.76);}g.moveTo(a*.18,b*.5);g.lineTo(a*.94,b*.5);}
   else if(glyph==='missile'){for(const dx of [.3,.7])for(const dy of [.3,.7])g.rect(a*dx-b*.08,b*dy-b*.13,b*.16,b*.26);}
   else if(glyph==='laser'){g.moveTo(a*.18,b*.5);g.lineTo(a*.4,b*.22);g.lineTo(a*.64,b*.5);g.lineTo(a*.4,b*.78);g.closePath();g.moveTo(a*.65,b*.5);g.lineTo(a*.94,b*.5);}
   else if(glyph==='lens'||glyph==='convergence'||glyph==='pulse'){g.ellipse(a*.48,b*.5,a*.25,b*.30,0,0,Math.PI*2);g.moveTo(a*.62,b*.5);g.lineTo(a*.94,b*.5);if(glyph==='convergence'){g.moveTo(a*.68,b*.5);g.ellipse(a*.48,b*.5,a*.18,b*.21,0,0,Math.PI*2);}}
   else if(glyph==='arcFork'){g.moveTo(a*.16,b*.5);g.lineTo(a*.39,b*.5);g.lineTo(a*.52,b*.24);g.lineTo(a*.85,b*.24);g.moveTo(a*.39,b*.5);g.lineTo(a*.52,b*.76);g.lineTo(a*.85,b*.76);g.moveTo(a*.54,b*.33);g.lineTo(a*.67,b*.47);g.lineTo(a*.59,b*.53);g.lineTo(a*.76,b*.68);}
   else if(glyph==='stormseed'){for(const y of [.3,.7]){g.moveTo(a*.23,b*y);g.lineTo(a*.65,b*y);g.lineTo(a*.79,b*(y+.12));g.lineTo(a*.9,b*y);g.lineTo(a*.79,b*(y-.12));g.lineTo(a*.65,b*y);}}
   else if(glyph==='coronaCage'){g.rect(a*.17,b*.2,a*.13,b*.6);g.rect(a*.7,b*.2,a*.13,b*.6);for(const y of [.32,.5,.68]){g.moveTo(a*.3,b*y);g.lineTo(a*.43,b*(y-.1));g.lineTo(a*.56,b*(y+.1));g.lineTo(a*.7,b*y);}g.moveTo(a*.5,b*.18);g.lineTo(a*.5,b*.82);}
   else if(glyph==='keelhook'){g.arc(a*.31,b*.5,b*.24,0,Math.PI*2);g.moveTo(a*.31,b*.5);g.lineTo(a*.77,b*.5);g.lineTo(a*.87,b*.3);g.lineTo(a*.87,b*.7);g.lineTo(a*.76,b*.65);}
   else if(glyph==='crossStitch'){for(const x of [.22,.78])g.rect(a*(x-.055),b*.17,a*.11,b*.66);g.moveTo(a*.275,b*.28);g.lineTo(a*.725,b*.72);g.moveTo(a*.275,b*.72);g.lineTo(a*.725,b*.28);}
   else if(glyph==='ripcord'){g.arc(a*.3,b*.5,Math.min(a,b)*.19,0,Math.PI*2);g.moveTo(a*.3,b*.5);g.lineTo(a*.65,b*.5);g.lineTo(a*.82,b*.27);g.moveTo(a*.65,b*.5);g.lineTo(a*.82,b*.73);g.moveTo(a*.72,b*.28);g.lineTo(a*.72,b*.72);}
   else if(glyph==='vectorBrake'){g.rect(a*.18,b*.28,a*.13,b*.44);for(const x of [.51,.75]){g.moveTo(a*x,b*.22);g.lineTo(a*(x-.15),b*.5);g.lineTo(a*x,b*.78);}g.moveTo(a*.87,b*.2);g.lineTo(a*.87,b*.8);}
   else if(glyph==='tidalYoke'){g.rect(a*.14,b*.29,a*.2,b*.42);g.rect(a*.66,b*.29,a*.2,b*.42);g.moveTo(a*.34,b*.5);g.lineTo(a*.66,b*.5);g.moveTo(a*.45,b*.31);g.lineTo(a*.36,b*.5);g.lineTo(a*.45,b*.69);g.moveTo(a*.55,b*.31);g.lineTo(a*.64,b*.5);g.lineTo(a*.55,b*.69);}
   else if(glyph==='periapsis'){g.ellipse(a*.48,b*.5,a*.28,b*.32,0,.35,Math.PI*2-.35);g.moveTo(a*.32,b*.7);g.lineTo(a*.76,b*.34);g.lineTo(a*.9,b*.35);g.moveTo(a*.76,b*.34);g.lineTo(a*.78,b*.49);g.rect(a*.25,b*.55,a*.12,b*.19);}
   else if(glyph==='requiemLash'){g.moveTo(a*.16,b*.8);g.bezierCurveTo(a*.36,b*.74,a*.3,b*.4,a*.52,b*.34);g.lineTo(a*.82,b*.26);g.moveTo(a*.82,b*.26);g.lineTo(a*.7,b*.16);g.moveTo(a*.82,b*.26);g.lineTo(a*.74,b*.4);}
   else if(glyph==='graveflare'){g.moveTo(a*.5,b*.16);g.lineTo(a*.62,b*.4);g.lineTo(a*.87,b*.44);g.lineTo(a*.68,b*.6);g.lineTo(a*.74,b*.85);g.lineTo(a*.5,b*.71);g.lineTo(a*.26,b*.85);g.lineTo(a*.32,b*.6);g.lineTo(a*.13,b*.44);g.lineTo(a*.38,b*.4);g.closePath();}
   else if(glyph==='censerTether'){g.ellipse(a*.32,b*.34,a*.13,b*.14,0,0,Math.PI*2);g.ellipse(a*.52,b*.56,a*.13,b*.14,0,0,Math.PI*2);g.ellipse(a*.74,b*.74,a*.11,b*.12,0,0,Math.PI*2);g.moveTo(a*.42,b*.44);g.lineTo(a*.64,b*.65);}
   else if(glyph==='soulthiefBell'){g.moveTo(a*.28,b*.66);g.bezierCurveTo(a*.28,b*.26,a*.72,b*.26,a*.72,b*.66);g.lineTo(a*.8,b*.72);g.lineTo(a*.2,b*.72);g.closePath();g.moveTo(a*.5,b*.72);g.arc(a*.5,b*.8,b*.09,0,Math.PI);}
   else if(glyph==='isolationBus'){g.moveTo(a*.5,b*.17);g.lineTo(a*.5,b*.39);g.moveTo(a*.5,b*.61);g.lineTo(a*.5,b*.83);g.moveTo(a*.2,b*.45);g.lineTo(a*.8,b*.45);g.moveTo(a*.2,b*.55);g.lineTo(a*.8,b*.55);}
   else if(glyph==='blastBulkhead'){g.rect(a*.26,b*.15,a*.16,b*.7);g.rect(a*.58,b*.15,a*.16,b*.7);for(const y of [.25,.5,.75]){g.moveTo(a*.42,b*y);g.lineTo(a*.58,b*y);}}
   else if(glyph==='ventPanel'){for(const y of [.28,.5,.72]){g.moveTo(a*.17,b*y);g.lineTo(a*.49,b*y);}g.moveTo(a*.53,b*.5);g.lineTo(a*.87,b*.5);g.moveTo(a*.7,b*.3);g.lineTo(a*.87,b*.5);g.lineTo(a*.7,b*.7);}
   else if(glyph==='reactor'){g.rect(a*.25,b*.25,a*.5,b*.5);g.moveTo(a*.5,b*.25);g.lineTo(a*.5,b*.75);g.moveTo(a*.25,b*.5);g.lineTo(a*.75,b*.5);}
   else if(glyph==='thruster'||glyph==='cooler'){g.rect(a*.22,b*.17,a*.56,b*.66);for(const j of [.3,.5,.7]){g.moveTo(a*.2,b*j);g.lineTo(a*.8,b*j);}if(glyph==='thruster'){g.moveTo(a*.2,b*.5);g.lineTo(a*.08,b*.5);}}
   else if(glyph==='armor'||glyph==='heavyArmor'){for(const dx of [.2,.8])for(const dy of [.2,.8]){g.moveTo(a*dx+1,b*dy);g.arc(a*dx,b*dy,Math.max(.7,cell*.04),0,Math.PI*2);}if(glyph==='heavyArmor')g.rect(a*.34,b*.34,a*.32,b*.32);}
   else if(glyph==='warp'){g.moveTo(a*.5,b*.2);g.lineTo(a*.8,b*.37);g.lineTo(a*.8,b*.63);g.lineTo(a*.5,b*.8);g.lineTo(a*.2,b*.63);g.lineTo(a*.2,b*.37);g.closePath();g.moveTo(a*.58,b*.31);g.lineTo(a*.4,b*.51);g.lineTo(a*.6,b*.51);g.lineTo(a*.42,b*.7);}
   else if(glyph==='bridge'){g.rect(a*.2,b*.25,a*.6,b*.3);g.moveTo(a*.3,b*.68);g.lineTo(a*.7,b*.68);g.moveTo(a*.5,b*.25);g.lineTo(a*.5,b*.55);}
   else if(glyph==='shield'){g.moveTo(a*.5,b*.18);g.lineTo(a*.8,b*.33);g.lineTo(a*.72,b*.65);g.lineTo(a*.5,b*.82);g.lineTo(a*.28,b*.65);g.lineTo(a*.2,b*.33);g.closePath();}
   else if(glyph==='sensor'){g.arc(a*.5,b*.55,a*.25,Math.PI,Math.PI*2);g.moveTo(a*.5,b*.55);g.lineTo(a*.5,b*.82);g.moveTo(a*.33,b*.82);g.lineTo(a*.67,b*.82);}
   else if(glyph==='maneuver'){g.rect(a*.3,b*.3,a*.4,b*.4);g.moveTo(a*.1,b*.5);g.lineTo(a*.28,b*.5);g.moveTo(a*.5,b*.1);g.lineTo(a*.5,b*.28);}
   else if(glyph==='repair'){g.moveTo(a*.25,b*.5);g.lineTo(a*.75,b*.5);g.moveTo(a*.5,b*.2);g.lineTo(a*.5,b*.8);}
   else{g.rect(a*.24,b*.25,a*.52,b*.5);if(glyph==='corridor'||glyph==='hangar'){g.moveTo(a*.24,b*.5);g.lineTo(a*.76,b*.5);}if(glyph==='battery'||glyph==='ammo'){g.moveTo(a*.24,b*.4);g.lineTo(a*.76,b*.4);g.moveTo(a*.24,b*.6);g.lineTo(a*.76,b*.6);}}
   g.stroke();g.restore();g.strokeStyle='#ffffff45';g.beginPath();g.moveTo(inset+1,h-inset-1);g.lineTo(inset+1,inset+1);g.lineTo(w-inset-1,inset+1);g.stroke();
   if(c.id==='bridge'){g.fillStyle=palette.window;g.fillRect(w*.22,h*.28,w*.56,Math.max(1,cell*.12));}
   if(c.id==='thruster'||c.id==='maneuver'){g.save();g.translate(w/2,h/2);g.rotate(p.rotation*Math.PI/2);g.fillStyle=palette.engine;g.fillRect(-c.w*cell/2+inset,c.h*cell*-.28,Math.max(1,cell*.13),c.h*cell*.56);g.restore();}
   if(!cutaway&&['reactor','shield','warp','sensor'].includes(c.id)){g.fillStyle=palette.trim;g.fillRect(w*.42,h*.42,Math.max(1,cell*.12),Math.max(1,cell*.12));}
  }
  // Deluxe hull detail (spectacle-gated). Runs ONLY when deluxeHull is on,
  // the pipeline module is present and enabled, the part covers enough
  // screen, and the per-frame rect budget still fits the worst-case cost
  // (detail cap + 3 ops per part cell). Consumed in call order.
  if(deluxeHull&&w>=DELUXE_MIN_PX&&h>=DELUXE_MIN_PX&&deluxeUsed+14+3*s.w*s.h<=DELUXE_RECT_BUDGET){
   const Art=deluxeArt();
   if(Art&&Art.enabled){
    let ops=0;
    try{ops=(Art.detail(g,p.kind,s.w,s.h,cell,color,Art.detailKind(p.kind))|0)+(Art.shade(g,s.w,s.h,cell,()=>true,palette)|0);}catch(error){ops=0;}
    deluxeUsed+=ops;
   }
  }
  if(health<.8){g.fillStyle='#181d2670';g.fillRect(w*.25,h*.25,w*.5,h*.5);}g.restore();
 }

 function redesign(input){return hulls.rebuild(input,{normalize,size,weapons,analyze});}
 return{HULL_DESIGNS_VERSION:hulls.VERSION,redesign,VERSION,REFIT_VERSION,FIGHTER_BLASTERS_VERSION,fighterRefit,refitSpecs,factionRefits,refit,primaryWeapon,nativeWeapon,MAX_GRID,classes,groups,catalog,weapons,widths,copy,size,signature,normalize,analyze,blank,preset,compile,health,outputs,massGeometry,propulsion,solvePropulsion,propulsionCheck,setPalette,paletteFor,appearance,paintPart,configure,resetDeluxeBudget,deluxeBudgetUsed,DELUXE_MIN_PX,DELUXE_RECT_BUDGET,get deluxeHull(){return deluxeHull;},set deluxeHull(v){deluxeHull=!!v;}};
});
