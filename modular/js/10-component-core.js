/* Original connected ship assemblies. No third-party engine or artwork.
 * Pure blueprint/volume operations are also exercised from Node. Runtime
 * actors remain owned by Voidfront's ordered fixed-tick simulation.
 * The health/outputs/geometry/drive kernels run as Rust WebAssembly when the
 * build embeds it; ?drive-kernel=js or VF_DISABLE_DRIVE_KERNEL_WASM=1 forces
 * the untouched JavaScript reference (VFComponents.kernels() reports which). */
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

  // BEGIN GENERATED DRIVE WASM
 // Source SHA-256: 03b86b80b8c236c07cf373fad41655c1c92dd05aaa39c7a396421b5ad2baf9f8; cargo 1.99.1 (5f94df478 2026-08-27); wasm32-unknown-unknown release (opt-level 3, fat LTO, panic=abort); no fast-math.
 const DRIVE_WASM=new Uint8Array([0,97,115,109,1,0,0,0,1,80,9,96,0,0,96,17,127,127,124,124,124,124,124,124,124,124,124,124,124,124,127,127,127,1,127,96,2,127,127,0,96,6,127,127,124,124,124,124,0,96,8,127,127,127,127,127,127,124,127,0,96,12,127,127,127,127,127,127,127,127,127,127,127,127,0,96,3,127,127,127,0,96,0,1,127,96,1,124,1,124,2,13,1,3,101,110,118,5,97,98,111,114,116,0,0,3,12,11,0,1,2,3,4,5,6,7,7,0,8,5,3,1,0,1,7,118,8,6,109,101,109,111,114,121,2,0,11,100,114,105,118,101,95,98,117,105,108,100,0,2,11,100,114,105,118,101,95,115,111,108,118,101,0,4,13,109,97,115,115,95,103,101,111,109,101,116,114,121,0,5,11,112,97,114,116,95,104,101,97,108,116,104,0,6,12,112,97,114,116,95,111,117,116,112,117,116,115,0,7,12,118,102,95,100,114,105,118,101,95,97,98,105,0,8,17,118,102,95,114,101,115,101,114,118,101,100,95,98,101,108,111,119,0,9,10,217,57,11,9,0,16,128,128,128,128,0,0,11,186,27,6,1,126,2,124,12,127,3,124,1,127,1,124,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,32,1,65,0,72,13,0,32,0,65,0,72,13,0,32,1,173,34,17,66,56,126,32,0,173,124,66,255,255,255,255,15,86,13,0,32,14,65,0,72,13,0,32,15,65,0,72,13,0,32,17,66,7,134,32,14,173,124,66,255,255,255,255,15,86,13,0,32,16,65,0,72,13,0,32,17,66,6,134,32,15,173,124,66,128,128,128,128,16,90,13,0,68,0,0,0,0,0,0,248,127,33,18,68,0,0,0,0,0,0,248,127,33,19,2,64,32,5,32,6,162,34,6,32,6,98,13,0,68,252,169,241,210,77,98,80,63,33,19,32,6,68,252,169,241,210,77,98,80,63,99,13,0,32,6,33,19,11,2,64,32,7,32,5,32,9,162,32,8,163,162,68,0,0,0,0,0,0,16,64,162,34,6,32,6,98,13,0,68,252,169,241,210,77,98,80,63,33,18,32,6,68,252,169,241,210,77,98,80,63,99,13,0,32,6,33,18,11,2,64,2,64,32,12,32,12,97,13,0,68,0,0,0,0,0,0,248,127,33,5,12,1,11,68,0,0,0,0,0,0,240,63,33,5,32,12,68,0,0,0,0,0,0,240,63,99,13,0,32,12,33,5,11,2,64,32,9,32,8,163,34,6,159,34,12,32,12,97,13,0,32,6,16,139,128,128,128,0,33,12,11,32,19,68,154,153,153,153,153,153,233,63,162,33,6,68,0,0,0,0,0,0,248,127,33,8,68,0,0,0,0,0,0,248,127,33,9,2,64,32,4,32,4,98,32,12,32,12,98,114,13,0,32,4,33,9,32,4,32,12,100,13,0,2,64,32,12,32,4,100,69,13,0,32,12,33,9,12,1,11,2,64,32,4,68,0,0,0,0,0,0,0,0,97,13,0,32,12,33,9,12,1,11,2,64,32,12,68,0,0,0,0,0,0,0,0,97,13,0,32,12,33,9,12,1,11,68,0,0,0,0,0,0,0,0,33,9,32,4,189,80,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,12,189,80,27,33,9,11,2,64,32,6,32,6,98,32,18,32,9,163,34,12,32,12,98,114,13,0,2,64,32,6,32,12,100,69,13,0,32,6,33,8,12,1,11,2,64,32,12,32,6,100,69,13,0,32,12,33,8,12,1,11,68,0,0,0,0,0,0,0,0,32,12,32,12,68,0,0,0,0,0,0,0,0,97,27,32,12,32,6,68,0,0,0,0,0,0,0,0,97,27,33,8,11,32,19,32,5,163,33,6,68,0,0,0,0,0,0,248,127,33,12,2,64,32,13,32,13,98,13,0,68,0,0,0,0,0,0,240,63,33,12,32,13,68,0,0,0,0,0,0,240,63,99,13,0,32,13,33,12,11,32,1,65,3,116,33,20,32,1,65,4,116,33,21,32,1,65,7,108,33,22,32,0,65,48,106,33,23,68,0,0,0,0,0,0,0,0,32,19,163,33,13,32,6,68,0,0,0,0,0,0,0,0,162,33,7,32,3,68,0,0,0,0,0,0,224,63,162,33,9,32,2,68,0,0,0,0,0,0,224,63,162,33,5,32,8,32,12,163,33,8,65,0,33,24,65,0,33,25,3,64,32,24,32,1,32,24,32,1,75,27,33,26,32,23,32,24,65,56,108,106,33,27,32,24,65,7,108,65,121,106,33,28,3,64,2,64,32,26,32,24,34,29,71,13,0,2,64,32,25,13,0,68,0,0,0,0,0,0,240,63,33,4,68,0,0,0,0,0,0,0,0,33,8,68,0,0,0,0,0,0,0,0,33,5,68,0,0,0,0,0,0,0,0,33,13,68,0,0,0,0,0,0,0,0,33,9,68,0,0,0,0,0,0,0,0,33,3,68,0,0,0,0,0,0,0,0,33,7,12,33,11,32,20,65,2,118,33,28,68,0,0,0,0,0,0,0,0,33,7,65,0,33,27,32,25,33,24,68,0,0,0,0,0,0,0,0,33,3,68,0,0,0,0,0,0,0,0,33,9,68,0,0,0,0,0,0,0,0,33,13,68,0,0,0,0,0,0,0,0,33,5,68,0,0,0,0,0,0,0,0,33,8,2,64,3,64,32,28,69,13,1,32,8,32,15,65,8,106,43,3,0,34,12,32,15,65,16,106,43,3,0,34,4,162,160,33,8,32,27,65,4,106,33,27,32,28,65,127,106,33,28,32,3,32,15,43,3,0,34,6,32,6,162,160,33,3,32,7,32,4,32,4,162,160,33,7,32,5,32,12,32,12,162,160,33,5,32,13,32,6,32,4,162,160,33,13,32,9,32,6,32,12,162,160,33,9,32,15,65,32,106,33,15,32,24,65,127,106,34,24,69,13,33,12,0,11,11,32,27,32,20,16,131,128,128,128,0,0,11,32,28,65,13,106,34,24,32,22,79,13,3,32,27,43,3,0,33,12,32,27,65,56,106,33,27,32,28,65,7,106,33,28,32,29,65,1,106,33,24,32,12,68,0,0,0,0,0,0,0,0,32,12,68,0,0,0,0,0,0,208,63,102,27,34,12,68,0,0,0,0,0,0,0,0,100,32,12,68,0,0,0,0,0,0,0,0,99,114,65,1,71,13,0,11,32,28,65,5,106,34,27,32,22,79,13,3,32,28,32,22,79,13,4,32,28,65,2,106,34,26,32,22,79,13,5,2,64,2,64,2,64,2,64,32,28,65,3,106,34,30,32,22,79,13,0,2,64,32,0,32,27,65,3,116,106,43,3,0,252,2,34,31,65,127,106,14,2,2,0,5,11,32,25,65,3,116,34,27,32,21,79,13,21,32,0,32,30,65,3,116,106,43,3,0,33,3,32,0,32,28,65,3,116,106,34,28,43,3,8,33,2,32,0,32,26,65,3,116,106,43,3,0,33,32,32,28,43,3,0,33,33,32,14,32,27,65,3,116,106,32,29,184,34,34,57,3,0,32,27,65,1,114,34,28,32,21,79,13,22,32,14,32,28,65,3,116,106,32,8,32,12,162,34,12,57,3,0,32,27,65,2,114,34,28,32,21,79,13,23,32,14,32,28,65,3,116,106,66,0,55,3,0,32,27,65,3,114,34,28,32,21,79,13,24,32,14,32,28,65,3,116,106,32,4,32,33,32,32,68,0,0,0,0,0,0,224,63,162,160,32,5,161,162,32,10,161,34,32,68,0,0,0,0,0,0,0,0,162,32,4,32,2,32,3,68,0,0,0,0,0,0,224,63,162,160,32,9,161,162,32,11,161,34,33,32,12,162,161,34,2,57,3,0,32,27,65,4,114,34,28,32,21,79,13,25,32,14,32,28,65,3,116,106,32,12,32,19,163,34,3,57,3,0,32,27,65,5,114,34,28,32,21,79,13,26,32,14,32,28,65,3,116,106,32,13,57,3,0,32,27,65,6,114,34,28,32,21,79,13,27,32,14,32,28,65,3,116,106,32,2,32,18,163,34,2,57,3,0,32,27,65,7,114,34,28,32,21,79,13,28,32,14,32,28,65,3,116,106,66,0,55,3,0,32,25,65,2,116,34,28,32,20,79,13,29,32,15,32,28,65,3,116,106,32,3,57,3,0,32,28,65,1,114,34,27,32,20,79,13,30,32,15,32,27,65,3,116,106,32,13,57,3,0,32,28,65,2,114,34,27,32,20,79,13,31,32,15,32,27,65,3,116,106,32,2,57,3,0,32,28,65,3,114,34,28,32,20,73,13,2,12,32,11,32,30,32,22,16,131,128,128,128,0,0,11,32,28,65,4,106,34,27,32,22,79,13,8,68,0,0,0,0,0,0,0,0,33,2,32,6,33,3,2,64,32,0,32,27,65,3,116,106,43,3,0,34,32,68,0,0,0,0,0,0,0,0,97,13,0,68,0,0,0,0,0,0,240,63,33,2,32,7,33,3,32,32,68,0,0,0,0,0,0,240,63,97,13,0,68,0,0,0,0,0,0,0,0,33,2,32,6,68,0,0,0,0,0,0,240,191,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,248,127,32,32,68,0,0,0,0,0,0,8,64,97,34,35,27,32,32,68,0,0,0,0,0,0,0,64,97,34,27,27,162,33,3,32,27,13,0,68,0,0,0,0,0,0,240,191,68,0,0,0,0,0,0,248,127,32,35,27,33,2,11,32,25,65,3,116,34,27,32,21,79,13,9,32,0,32,30,65,3,116,106,43,3,0,33,32,32,0,32,26,65,3,116,106,43,3,0,33,33,32,0,32,28,65,3,116,106,34,28,43,3,8,33,34,32,28,43,3,0,33,36,32,14,32,27,65,3,116,106,32,29,184,57,3,0,32,27,65,1,114,34,28,32,21,79,13,10,32,14,32,28,65,3,116,106,32,12,32,3,162,34,3,57,3,0,32,27,65,2,114,34,28,32,21,79,13,11,32,14,32,28,65,3,116,106,32,12,32,6,32,2,162,162,34,12,57,3,0,32,27,65,3,114,34,28,32,21,79,13,12,32,14,32,28,65,3,116,106,32,4,32,36,32,33,68,0,0,0,0,0,0,224,63,162,160,32,5,161,162,32,10,161,32,12,162,32,4,32,34,32,32,68,0,0,0,0,0,0,224,63,162,160,32,9,161,162,32,11,161,32,3,162,161,34,2,57,3,0,32,27,65,4,114,34,28,32,21,79,13,13,32,14,32,28,65,3,116,106,32,3,32,19,163,34,3,57,3,0,32,27,65,5,114,34,28,32,21,79,13,14,32,14,32,28,65,3,116,106,32,12,32,19,163,34,12,57,3,0,32,27,65,6,114,34,28,32,21,79,13,15,32,14,32,28,65,3,116,106,32,2,32,18,163,34,2,57,3,0,32,27,65,7,114,34,28,32,21,79,13,16,32,14,32,28,65,3,116,106,66,128,128,128,128,128,128,128,248,63,55,3,0,32,25,65,2,116,34,28,32,20,79,13,17,32,15,32,28,65,3,116,106,32,3,57,3,0,32,28,65,1,114,34,27,32,20,79,13,18,32,15,32,27,65,3,116,106,32,12,57,3,0,2,64,32,28,65,2,114,34,27,32,20,79,13,0,32,15,32,27,65,3,116,106,32,2,57,3,0,32,28,65,3,114,34,28,32,20,79,13,31,68,0,0,0,0,0,0,240,63,33,12,12,2,11,32,27,32,20,16,131,128,128,128,0,0,11,32,15,32,28,65,3,116,106,66,0,55,3,0,32,25,65,1,106,34,29,65,3,116,34,27,32,21,79,13,18,32,14,32,27,65,3,116,106,32,34,57,3,0,32,27,65,1,114,34,28,32,21,79,13,19,32,14,32,28,65,3,116,106,66,0,55,3,0,32,27,65,2,114,34,28,32,21,79,13,20,32,14,32,28,65,3,116,106,32,12,57,3,0,32,27,65,3,114,34,28,32,21,79,13,21,32,14,32,28,65,3,116,106,32,32,32,12,162,32,33,68,0,0,0,0,0,0,0,128,162,160,34,12,57,3,0,32,27,65,4,114,34,28,32,21,79,13,22,32,14,32,28,65,3,116,106,32,13,57,3,0,32,27,65,5,114,34,28,32,21,79,13,23,32,14,32,28,65,3,116,106,32,3,57,3,0,32,27,65,6,114,34,28,32,21,79,13,24,32,14,32,28,65,3,116,106,32,12,32,18,163,34,12,57,3,0,32,27,65,7,114,34,28,32,21,79,13,25,32,14,32,28,65,3,116,106,66,0,55,3,0,32,29,65,2,116,34,28,32,20,79,13,26,32,15,32,28,65,3,116,106,32,13,57,3,0,32,28,65,1,114,34,27,32,20,79,13,27,32,15,32,27,65,3,116,106,32,3,57,3,0,32,28,65,2,114,34,27,32,20,79,13,28,32,15,32,27,65,3,116,106,32,12,57,3,0,32,28,65,3,114,34,28,32,20,79,13,29,68,0,0,0,0,0,0,0,0,33,12,11,32,15,32,28,65,3,116,106,32,12,57,3,0,32,25,32,31,106,33,25,12,0,11,11,16,128,128,128,128,0,0,11,32,24,32,22,16,131,128,128,128,0,0,11,32,27,32,22,16,131,128,128,128,0,0,11,32,28,32,22,16,131,128,128,128,0,0,11,32,26,32,22,16,131,128,128,128,0,0,11,32,27,32,22,16,131,128,128,128,0,0,11,32,27,32,21,16,131,128,128,128,0,0,11,32,28,32,21,16,131,128,128,128,0,0,11,32,28,32,21,16,131,128,128,128,0,0,11,32,28,32,21,16,131,128,128,128,0,0,11,32,28,32,21,16,131,128,128,128,0,0,11,32,28,32,21,16,131,128,128,128,0,0,11,32,28,32,21,16,131,128,128,128,0,0,11,32,28,32,21,16,131,128,128,128,0,0,11,32,28,32,20,16,131,128,128,128,0,0,11,32,27,32,20,16,131,128,128,128,0,0,11,32,27,32,21,16,131,128,128,128,0,0,11,32,28,32,21,16,131,128,128,128,0,0,11,32,28,32,21,16,131,128,128,128,0,0,11,32,28,32,21,16,131,128,128,128,0,0,11,32,28,32,21,16,131,128,128,128,0,0,11,32,28,32,21,16,131,128,128,128,0,0,11,32,28,32,21,16,131,128,128,128,0,0,11,32,28,32,21,16,131,128,128,128,0,0,11,32,28,32,20,16,131,128,128,128,0,0,11,32,27,32,20,16,131,128,128,128,0,0,11,32,27,32,20,16,131,128,128,128,0,0,11,32,28,32,20,16,131,128,128,128,0,0,11,68,0,0,0,0,0,0,248,127,33,12,68,0,0,0,0,0,0,248,127,33,4,2,64,32,3,32,3,98,13,0,68,0,0,0,0,0,0,240,63,33,4,32,3,68,0,0,0,0,0,0,240,63,99,13,0,32,3,33,4,11,32,5,32,5,98,32,7,32,7,98,114,13,2,2,64,32,5,32,7,100,69,13,0,32,5,33,12,12,2,11,32,7,33,12,32,7,32,5,100,13,1,11,2,64,32,5,68,0,0,0,0,0,0,0,0,97,13,0,32,7,33,12,12,1,11,68,0,0,0,0,0,0,0,0,33,12,2,64,32,7,68,0,0,0,0,0,0,0,0,97,13,0,32,7,33,12,12,1,11,32,5,189,80,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,7,189,80,27,33,12,11,2,64,32,4,32,4,98,32,12,32,12,98,114,69,13,0,68,0,0,0,0,0,0,248,127,33,12,12,1,11,32,4,32,12,100,69,13,0,32,4,33,12,11,32,16,32,18,57,3,16,32,16,32,19,57,3,8,32,16,32,25,184,57,3,0,32,16,32,3,32,12,68,149,214,38,232,11,46,17,62,162,34,12,160,34,4,32,5,32,12,160,34,6,162,32,9,32,9,162,161,32,13,32,8,32,9,162,32,13,32,6,162,161,34,3,162,32,4,32,6,32,7,32,12,160,34,5,162,32,8,32,8,162,161,34,6,162,32,9,32,8,32,13,162,32,9,32,5,162,161,34,7,162,160,160,34,12,163,57,3,64,32,16,32,13,32,9,162,32,8,32,4,162,161,32,12,163,57,3,56,32,16,32,4,32,5,162,32,13,32,13,162,161,32,12,163,57,3,48,32,16,32,3,32,12,163,57,3,40,32,16,32,7,32,12,163,57,3,32,32,16,32,6,32,12,163,57,3,24,32,25,11,9,0,16,138,128,128,128,0,0,11,235,12,14,1,127,2,124,1,127,9,124,3,127,3,124,6,127,1,124,1,127,3,124,2,127,3,124,1,127,1,124,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,32,1,32,0,114,65,0,72,13,0,32,0,173,32,1,173,66,40,126,124,66,224,0,124,66,128,128,128,128,16,90,13,0,32,1,65,5,108,65,12,106,34,6,69,13,1,32,6,65,1,70,13,2,32,6,65,2,77,13,3,32,6,65,3,70,13,4,32,6,65,4,77,13,5,32,6,65,5,70,13,6,32,6,65,6,77,13,7,2,64,2,64,32,6,65,7,70,13,0,32,0,43,3,0,33,7,32,0,43,3,8,33,8,32,1,65,2,116,65,8,106,33,9,32,1,13,1,68,0,0,0,0,0,0,0,0,33,10,68,0,0,0,0,0,0,0,0,33,11,68,0,0,0,0,0,0,0,0,33,12,12,11,11,65,7,65,7,16,131,128,128,128,0,0,11,32,0,43,3,16,33,13,32,0,43,3,24,33,14,32,0,43,3,32,33,15,32,0,43,3,40,33,16,32,0,43,3,48,33,17,32,0,43,3,56,33,18,32,1,65,5,116,32,0,106,65,192,0,106,33,19,65,0,33,20,2,64,3,64,32,9,32,20,106,34,21,32,6,79,13,1,32,19,66,0,55,3,0,32,19,65,8,106,33,19,32,1,32,20,65,1,106,34,20,70,13,10,12,0,11,11,32,21,32,6,16,131,128,128,128,0,0,11,16,128,128,128,128,0,0,11,65,0,65,0,16,131,128,128,128,0,0,11,65,1,65,1,16,131,128,128,128,0,0,11,65,2,65,2,16,131,128,128,128,0,0,11,65,3,65,3,16,131,128,128,128,0,0,11,65,4,65,4,16,131,128,128,128,0,0,11,65,5,65,5,16,131,128,128,128,0,0,11,65,6,65,6,16,131,128,128,128,0,0,11,32,4,32,8,163,33,22,32,3,32,7,163,33,23,32,2,32,7,163,33,24,32,1,65,5,116,65,192,0,106,33,25,32,5,189,66,0,82,33,26,32,6,65,11,32,6,65,11,75,27,65,120,106,65,2,118,33,27,32,6,65,10,32,6,65,10,75,27,65,121,106,65,2,118,33,28,32,6,65,9,32,6,65,9,75,27,65,122,106,65,2,118,33,29,32,6,65,8,32,6,65,8,75,27,65,123,106,65,2,118,33,30,32,5,154,33,31,65,0,33,32,68,0,0,0,0,0,0,0,0,33,12,68,0,0,0,0,0,0,0,0,33,11,68,0,0,0,0,0,0,0,0,33,10,3,64,32,15,32,24,32,10,161,34,4,162,32,17,32,23,32,11,161,34,3,162,160,32,18,32,22,32,12,161,34,2,162,160,33,33,32,14,32,4,162,32,16,32,3,162,160,32,17,32,2,162,160,33,34,32,13,32,4,162,32,14,32,3,162,160,32,15,32,2,162,160,33,35,32,32,65,1,106,33,32,65,0,33,21,65,11,33,36,32,25,33,37,65,0,33,20,68,0,0,0,0,0,0,0,0,33,12,68,0,0,0,0,0,0,0,0,33,11,68,0,0,0,0,0,0,0,0,33,10,3,64,32,30,32,20,70,13,3,32,29,32,20,70,13,4,32,28,32,20,70,13,5,32,27,32,20,70,13,6,32,9,32,20,106,34,19,32,6,79,13,7,68,0,0,0,0,0,0,248,127,33,4,2,64,32,5,32,5,98,32,33,32,0,32,21,106,34,19,65,208,0,106,43,3,0,34,38,162,32,34,32,19,65,200,0,106,43,3,0,34,39,162,32,35,32,19,65,192,0,106,43,3,0,34,40,162,32,0,32,37,106,34,41,43,3,0,160,160,160,34,42,32,42,98,114,13,0,68,0,0,0,0,0,0,0,0,32,31,32,19,65,216,0,106,43,3,0,68,0,0,0,0,0,0,0,0,98,27,33,2,32,5,33,3,2,64,32,5,32,42,99,13,0,2,64,32,42,32,5,99,32,5,68,0,0,0,0,0,0,0,0,98,32,42,68,0,0,0,0,0,0,0,0,98,114,114,34,19,32,26,114,69,13,0,32,42,68,0,0,0,0,0,0,0,128,32,19,27,33,3,12,1,11,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,42,189,80,27,33,3,11,32,2,32,2,98,32,3,32,3,98,114,13,0,2,64,32,2,32,3,100,69,13,0,32,2,33,4,12,1,11,2,64,32,3,32,2,100,69,13,0,32,3,33,4,12,1,11,2,64,32,2,68,0,0,0,0,0,0,0,0,97,13,0,32,3,33,4,12,1,11,2,64,32,3,68,0,0,0,0,0,0,0,0,97,13,0,32,3,33,4,12,1,11,68,0,0,0,0,0,0,0,0,33,4,32,2,189,80,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,3,189,80,27,33,4,11,32,41,32,4,57,3,0,32,21,65,32,106,33,21,32,36,65,4,106,33,36,32,37,65,8,106,33,37,32,12,32,38,32,4,162,160,33,12,32,11,32,39,32,4,162,160,33,11,32,10,32,40,32,4,162,160,33,10,32,1,32,20,65,1,106,34,20,71,13,0,11,32,32,65,4,71,13,0,11,11,32,9,32,1,106,34,19,32,6,79,13,5,32,0,32,19,65,3,116,106,32,7,32,10,162,57,3,0,32,19,65,1,106,34,20,32,6,79,13,6,32,0,32,20,65,3,116,106,32,7,32,11,162,57,3,0,32,19,65,2,106,34,20,32,6,79,13,7,32,0,32,20,65,3,116,106,32,8,32,12,162,57,3,0,2,64,32,1,13,0,68,0,0,0,0,0,0,0,0,33,4,12,9,11,32,1,65,5,116,32,0,106,65,192,0,106,33,20,68,0,0,0,0,0,0,0,0,33,4,2,64,3,64,32,9,32,6,79,13,1,2,64,2,64,32,4,32,4,98,32,20,43,3,0,34,2,153,34,3,32,3,98,114,69,13,0,68,0,0,0,0,0,0,248,127,33,4,12,1,11,32,4,32,3,100,13,0,2,64,32,3,32,4,100,69,13,0,32,3,33,4,12,1,11,68,0,0,0,0,0,0,0,0,32,3,32,2,68,0,0,0,0,0,0,0,0,97,27,32,3,32,4,68,0,0,0,0,0,0,0,0,97,27,33,4,11,32,20,65,8,106,33,20,32,9,65,1,106,33,9,32,1,65,127,106,34,1,69,13,10,12,0,11,11,32,9,32,6,16,131,128,128,128,0,0,11,32,36,65,125,106,32,6,16,131,128,128,128,0,0,11,32,36,65,126,106,32,6,16,131,128,128,128,0,0,11,32,36,65,127,106,32,6,16,131,128,128,128,0,0,11,32,36,32,6,16,131,128,128,128,0,0,11,32,19,32,6,16,131,128,128,128,0,0,11,32,19,32,6,16,131,128,128,128,0,0,11,32,20,32,6,16,131,128,128,128,0,0,11,32,20,32,6,16,131,128,128,128,0,0,11,2,64,32,19,65,3,106,34,20,32,6,73,13,0,32,20,32,6,16,131,128,128,128,0,0,11,32,0,32,20,65,3,116,106,32,4,57,3,0,11,160,3,5,4,124,1,127,3,124,1,127,3,124,2,64,32,2,32,0,114,65,0,72,13,0,32,5,65,1,72,13,0,32,3,65,1,72,13,0,32,4,32,1,114,65,0,72,13,0,32,1,173,66,3,134,32,2,173,124,66,255,255,255,255,15,86,13,0,32,7,65,127,76,13,0,32,3,184,68,0,0,0,0,0,0,224,63,162,33,8,32,4,184,68,0,0,0,0,0,0,224,63,162,33,9,32,6,32,6,162,68,0,0,0,0,0,0,24,64,163,33,10,68,0,0,0,0,0,0,0,0,33,11,65,0,33,12,68,0,0,0,0,0,0,0,0,33,13,68,0,0,0,0,0,0,0,0,33,14,68,0,0,0,0,0,0,0,0,33,15,2,64,3,64,32,12,32,1,32,12,32,1,75,27,33,16,3,64,32,16,32,12,34,4,70,13,2,32,4,65,1,106,33,12,32,0,32,4,106,45,0,0,69,13,0,11,2,64,32,4,32,1,79,13,0,32,13,32,2,32,4,65,3,116,106,43,3,0,34,17,32,6,32,4,32,5,112,34,4,32,3,110,34,16,184,68,0,0,0,0,0,0,224,63,160,32,9,161,162,34,18,162,160,33,13,32,14,32,17,32,6,32,4,32,16,32,3,108,107,184,68,0,0,0,0,0,0,224,63,160,32,8,161,162,34,19,162,160,33,14,32,11,32,17,32,10,32,18,32,18,162,32,19,32,19,162,160,160,162,160,33,11,32,15,32,17,160,33,15,12,1,11,11,32,4,32,1,16,131,128,128,128,0,0,11,32,7,32,15,57,3,0,32,7,32,13,32,15,163,34,6,57,3,16,32,7,32,14,32,15,163,34,13,57,3,8,32,7,32,11,32,15,32,13,32,13,162,32,6,32,6,162,160,162,161,57,3,24,15,11,16,128,128,128,128,0,0,11,225,4,6,1,127,1,126,3,127,1,124,1,127,2,124,2,64,2,64,32,9,32,7,114,34,12,32,0,114,32,1,114,32,2,114,32,3,114,32,5,114,65,0,72,13,0,32,1,173,66,2,134,32,0,173,124,66,255,255,255,255,15,86,13,0,32,4,65,0,72,13,0,32,5,173,66,3,134,34,13,32,4,173,124,66,255,255,255,255,15,86,13,0,32,12,32,6,114,32,8,114,32,10,114,65,0,72,13,0,32,11,65,0,72,13,0,32,13,32,10,173,124,66,255,255,255,255,15,86,13,0,32,13,32,11,173,124,66,128,128,128,128,16,90,13,0,2,64,32,5,69,13,0,2,64,32,5,65,3,116,34,12,69,34,14,13,0,32,10,65,0,32,12,252,11,0,11,32,14,13,0,32,11,65,0,32,12,252,11,0,11,2,64,32,1,69,13,0,32,2,69,13,0,65,0,33,15,3,64,2,64,32,0,32,15,65,2,116,106,40,2,0,34,12,65,0,72,13,0,32,12,32,5,79,13,4,32,10,32,12,65,3,116,34,12,106,33,16,32,4,32,12,106,43,3,0,33,17,32,11,32,12,106,34,18,43,3,0,33,19,32,2,33,14,32,15,33,12,3,64,2,64,32,12,32,7,79,13,0,32,6,32,12,106,45,0,0,69,13,0,68,0,0,0,0,0,0,248,127,33,20,2,64,32,12,32,9,79,13,0,32,8,32,12,106,45,0,0,184,33,20,11,32,16,32,20,32,16,43,3,0,160,57,3,0,11,32,17,32,19,160,33,19,32,12,32,3,106,33,12,32,14,65,127,106,34,14,13,0,11,32,18,32,19,57,3,0,11,32,15,65,1,106,34,15,32,1,71,13,0,11,11,2,64,32,5,69,13,0,3,64,68,0,0,0,0,0,0,0,0,33,19,2,64,32,11,43,3,0,34,17,68,0,0,0,0,0,0,0,0,100,32,17,68,0,0,0,0,0,0,0,0,99,114,65,1,71,13,0,2,64,32,10,43,3,0,32,17,163,34,17,32,17,97,13,0,68,0,0,0,0,0,0,248,127,33,19,12,1,11,68,0,0,0,0,0,0,240,63,33,19,32,17,68,0,0,0,0,0,0,240,63,100,13,0,68,0,0,0,0,0,0,0,0,33,19,32,17,68,0,0,0,0,0,0,0,0,99,13,0,68,0,0,0,0,0,0,0,0,32,17,32,17,68,0,0,0,0,0,0,0,0,97,27,33,19,11,32,10,32,19,57,3,0,32,11,65,8,106,33,11,32,10,65,8,106,33,10,32,5,65,127,106,34,5,13,0,11,11,15,11,16,128,128,128,128,0,0,11,32,12,32,5,16,131,128,128,128,0,0,11,246,8,3,16,124,5,127,1,124,2,64,2,64,2,64,32,1,32,0,114,65,0,72,13,0,32,2,65,0,72,13,0,32,1,173,66,40,126,32,0,173,124,66,128,128,128,128,16,90,13,0,2,64,32,1,13,0,32,2,66,0,55,3,8,32,2,66,0,55,3,0,68,0,0,0,0,0,0,240,63,33,3,68,0,0,0,0,0,0,0,0,33,4,68,0,0,0,0,0,0,0,0,33,5,68,0,0,0,0,0,0,0,0,33,6,68,0,0,0,0,0,0,0,0,33,7,68,0,0,0,0,0,0,0,0,33,8,68,0,0,0,0,0,0,0,0,33,9,68,0,0,0,0,0,0,0,0,33,10,68,0,0,0,0,0,0,0,0,33,11,68,0,0,0,0,0,0,0,0,33,12,68,0,0,0,0,0,0,0,0,33,13,68,0,0,0,0,0,0,0,0,33,14,68,0,0,0,0,0,0,0,0,33,15,68,0,0,0,0,0,0,0,0,33,16,68,0,0,0,0,0,0,0,0,33,17,68,0,0,0,0,0,0,0,0,33,18,12,3,11,65,3,33,19,32,1,65,5,108,34,20,65,4,32,20,65,4,75,27,65,5,110,34,21,33,22,68,0,0,0,0,0,0,0,0,33,4,68,0,0,0,0,0,0,0,0,33,3,68,0,0,0,0,0,0,0,0,33,5,68,0,0,0,0,0,0,0,0,33,6,68,0,0,0,0,0,0,0,0,33,7,68,0,0,0,0,0,0,0,0,33,8,68,0,0,0,0,0,0,0,0,33,9,68,0,0,0,0,0,0,0,0,33,10,68,0,0,0,0,0,0,0,0,33,11,68,0,0,0,0,0,0,0,0,33,12,68,0,0,0,0,0,0,0,0,33,13,68,0,0,0,0,0,0,0,0,33,14,68,0,0,0,0,0,0,0,0,33,15,68,0,0,0,0,0,0,0,0,33,16,68,0,0,0,0,0,0,0,0,33,17,68,0,0,0,0,0,0,0,0,33,18,3,64,2,64,32,19,65,127,106,34,23,32,20,73,13,0,32,23,32,20,16,131,128,128,128,0,0,11,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,2,64,32,19,32,20,79,13,0,32,0,65,16,106,43,3,0,34,24,68,0,0,0,0,0,0,0,0,32,24,68,0,0,0,0,0,0,208,63,102,27,33,24,32,0,65,24,106,43,3,0,252,2,65,127,106,14,13,1,2,3,4,5,6,7,8,9,10,11,12,13,14,11,32,19,32,20,16,131,128,128,128,0,0,11,32,5,32,24,160,33,5,12,12,11,32,6,32,24,160,33,6,12,11,11,32,7,32,24,160,33,7,12,10,11,32,8,32,24,160,33,8,12,9,11,32,9,32,24,160,33,9,12,8,11,32,10,32,24,160,33,10,12,7,11,32,11,32,24,160,33,11,12,6,11,32,12,32,24,160,33,12,12,5,11,32,13,32,24,160,33,13,12,4,11,32,14,32,24,68,0,0,0,0,0,0,40,64,162,160,33,14,12,3,11,32,15,32,24,68,0,0,0,0,0,0,94,64,162,160,33,15,12,2,11,32,16,32,24,160,33,16,12,1,11,32,17,32,24,160,33,17,11,2,64,32,22,69,13,0,32,3,32,24,32,0,65,8,106,43,3,0,162,160,33,3,32,4,32,24,32,0,43,3,0,162,160,33,4,32,18,32,24,160,32,18,32,0,65,32,106,43,3,0,68,0,0,0,0,0,0,0,0,98,27,33,18,32,19,65,5,106,33,19,32,0,65,40,106,33,0,32,22,65,127,106,33,22,32,1,65,127,106,34,1,69,13,3,12,1,11,11,32,21,65,5,108,65,4,106,32,20,16,131,128,128,128,0,0,11,16,128,128,128,128,0,0,11,32,2,32,3,57,3,8,32,2,32,4,57,3,0,2,64,32,3,32,3,97,13,0,68,0,0,0,0,0,0,248,127,33,3,12,1,11,32,3,68,0,0,0,0,0,0,240,63,99,69,13,0,68,0,0,0,0,0,0,240,63,33,3,11,2,64,2,64,32,4,32,3,163,34,24,32,24,97,13,0,68,0,0,0,0,0,0,248,127,33,3,12,1,11,68,0,0,0,0,0,0,240,63,33,3,32,24,68,0,0,0,0,0,0,240,63,100,13,0,68,0,0,0,0,0,0,0,0,33,3,32,24,68,0,0,0,0,0,0,0,0,99,13,0,68,0,0,0,0,0,0,0,0,32,24,32,24,68,0,0,0,0,0,0,0,0,97,27,33,3,11,32,2,32,17,57,3,128,1,32,2,32,18,57,3,120,32,2,32,16,57,3,112,32,2,32,15,57,3,104,32,2,32,14,57,3,96,32,2,32,13,57,3,88,32,2,32,12,57,3,80,32,2,32,11,57,3,72,32,2,32,10,57,3,64,32,2,32,9,57,3,56,32,2,32,8,57,3,48,32,2,32,7,57,3,40,32,2,32,6,57,3,32,32,2,32,5,57,3,24,32,2,32,3,57,3,16,11,4,0,65,1,11,8,0,65,128,128,129,128,0,11,9,0,16,129,128,128,128,0,0,11,5,0,32,0,159,11,0,218,2,4,110,97,109,101,0,27,26,118,102,95,107,101,114,110,101,108,115,95,100,114,105,118,101,95,119,97,115,109,46,119,97,115,109,1,181,2,12,0,47,95,82,78,118,67,115,52,113,114,57,85,122,97,83,72,84,111,95,50,49,118,102,95,107,101,114,110,101,108,115,95,100,114,105,118,101,95,119,97,115,109,53,97,98,111,114,116,1,46,95,82,78,118,67,115,53,102,71,72,106,122,87,88,82,97,118,95,55,95,95,95,114,117,115,116,99,49,55,114,117,115,116,95,98,101,103,105,110,95,117,110,119,105,110,100,2,11,100,114,105,118,101,95,98,117,105,108,100,3,55,95,82,78,118,78,116,67,115,52,78,73,101,120,119,86,49,70,71,88,95,52,99,111,114,101,57,112,97,110,105,99,107,105,110,103,49,56,112,97,110,105,99,95,98,111,117,110,100,115,95,99,104,101,99,107,4,11,100,114,105,118,101,95,115,111,108,118,101,5,13,109,97,115,115,95,103,101,111,109,101,116,114,121,6,11,112,97,114,116,95,104,101,97,108,116,104,7,12,112,97,114,116,95,111,117,116,112,117,116,115,8,12,118,102,95,100,114,105,118,101,95,97,98,105,9,17,118,102,95,114,101,115,101,114,118,101,100,95,98,101,108,111,119,10,45,95,82,78,118,78,116,67,115,52,78,73,101,120,119,86,49,70,71,88,95,52,99,111,114,101,57,112,97,110,105,99,107,105,110,103,57,112,97,110,105,99,95,102,109,116,11,4,115,113,114,116,0,77,9,112,114,111,100,117,99,101,114,115,2,8,108,97,110,103,117,97,103,101,1,4,82,117,115,116,0,12,112,114,111,99,101,115,115,101,100,45,98,121,1,5,114,117,115,116,99,29,49,46,57,57,46,49,32,40,53,56,99,102,56,102,57,99,51,32,50,48,50,54,45,49,48,45,49,51,41,0,148,1,15,116,97,114,103,101,116,95,102,101,97,116,117,114,101,115,8,43,11,98,117,108,107,45,109,101,109,111,114,121,43,15,98,117,108,107,45,109,101,109,111,114,121,45,111,112,116,43,22,99,97,108,108,45,105,110,100,105,114,101,99,116,45,111,118,101,114,108,111,110,103,43,10,109,117,108,116,105,118,97,108,117,101,43,15,109,117,116,97,98,108,101,45,103,108,111,98,97,108,115,43,19,110,111,110,116,114,97,112,112,105,110,103,45,102,112,116,111,105,110,116,43,15,114,101,102,101,114,101,110,99,101,45,116,121,112,101,115,43,8,115,105,103,110,45,101,120,116]);
 // END GENERATED DRIVE WASM

  // ----------------------------------------------------------- Rust kernels ---
  // health/outputs/massGeometry/propulsion/solvePropulsion above stay untouched
  // and are the reference. Everything below runs them as WebAssembly when the
  // device provides it (the same pattern as 09-performance-core.js and
  // 06-v2-core.js): the bridge packs only the numeric facts the reference
  // itself reads out of the catalog, blueprints and volumes — the catalog
  // remains the single source of truth in JavaScript, so expansion modules can
  // keep adding specs with no kernel copy to drift — and any input the kernel
  // refuses goes straight back to the reference bodies. `kernels()` reports
  // what actually answered; `?drive-kernel=js` or VF_DISABLE_DRIVE_KERNEL_WASM=1
  // forces the reference for paired diagnosis.
  const DRIVE_KERNEL_ABI=1;
  // Private sentinel: thrown by the packing loops when the input contains a
  // part kind the reference itself must throw on, so the identical reference
  // error is produced without counting a kernel fallback.
  const DRIVE_REF=Symbol('drive-reference');
  // First host arena address. The module's own data and stack stay below this
  // (built with a 16 KiB stack cap, asserted at build time), so no region the
  // module reserves can be read back as kernel input.
  const DRIVE_BASE=65536;
  // Arena regions for `cells` volume/partAt cells and `parts` blueprint parts.
  // Drive axes are bounded by two per part (one thruster, or the two components
  // of a maneuver jet), which sizes the mirror, the packed-axis block and the
  // per-solve block (8 header + 4 axis slots/axis + 1 throttle/axis + 4 result).
  function driveKernelLayout(cells,parts){
    let at=DRIVE_BASE;
    const region=(bytes,align)=>{at=(at+align-1)&-align;const start=at;at+=bytes;return start;};
    const layout={cells,parts,
      mat:region(cells,8),hp:region(cells,8),cellAt:region(cells*4,4),density:region(cells*8+64,8),
      hpOfPart:region(parts*8+64,8),sums:region(parts*8+64,8),capacity:region(parts*8+64,8),
      outPack:region(parts*40+64,8),outVals:region(144,8),
      drivePack:region(parts*56+64,8),mirror:region(parts*128+64,8),axisPack:region(parts*64+64,8),
      tail:region(128,8),geomOut:region(64,8),solve:region((12+10*parts)*8+64,8)};
    layout.bytes=at;
    return layout;
  }

  const driveKernel={engine:'js-reference',reason:'',instance:null,exports:null,memory:null,
    layout:null,views:new Map(),compiled:null,wanted:true,calls:0,fallbacks:0};

  // Off-switches, for a paired reference run: a URL flag in the browser and an
  // environment variable in Node (where the pure test suites load this module).
  if(typeof location==='object'&&location&&typeof location.search==='string'
      &&/(?:^|[?&])drive-kernel=js(?:&|$)/.test(location.search)){
    driveKernel.wanted=false;driveKernel.reason='disabled by ?drive-kernel=js';
  }
  if(typeof process!=='undefined'&&process&&process.env&&process.env.VF_DISABLE_DRIVE_KERNEL_WASM==='1'){
    driveKernel.wanted=false;driveKernel.reason='disabled by VF_DISABLE_DRIVE_KERNEL_WASM';
  }

  function instantiateDrive(){
    if(driveKernel.exports)return true;
    if(!driveKernel.wanted)return false;
    try{
      if(typeof WebAssembly==='undefined')throw Error('WebAssembly unavailable');
      if(!DRIVE_WASM.length)throw Error('The component-drive kernel is not embedded in this build');
      if(!driveKernel.compiled)driveKernel.compiled=new WebAssembly.Module(DRIVE_WASM);
      // This module imports no transcendentals (propulsion needs only sqrt, an
      // exact wasm instruction), so `env.abort` is the entire import set — the
      // build gate asserts exactly that.
      const instance=new WebAssembly.Instance(driveKernel.compiled,{env:{abort(){throw Error('Drive kernel rejected its input');}}});
      if(typeof instance.exports.vf_drive_abi!=='function'||instance.exports.vf_drive_abi()!==DRIVE_KERNEL_ABI)
        throw Error('Drive kernel ABI mismatch');
      if(typeof instance.exports.vf_reserved_below==='function'&&instance.exports.vf_reserved_below()>DRIVE_BASE)
        throw Error('Drive kernel reserves memory the host arenas use');
      driveKernel.instance=instance;driveKernel.exports=instance.exports;driveKernel.memory=instance.exports.memory;
      driveKernel.layout=driveKernelLayout(1024,256);
      driveKernel.engine='rust-wasm';
      return true;
    }catch(error){
      driveKernel.wanted=false;driveKernel.exports=null;driveKernel.engine='js-reference';
      driveKernel.reason=String(error&&error.message||error);
      return false;
    }
  }

  // Ensures linear memory covers the arena block of a layout. `memory.grow`
  // detaches the old ArrayBuffer, so the cached views go with it.
  function ensureDriveMemory(layout){
    const pages=Math.ceil(layout.bytes/65536),current=driveKernel.memory.buffer.byteLength/65536;
    if(pages>current){driveKernel.memory.grow(pages-current);driveKernel.views.clear();}
  }

  function driveCapacity(cells,parts){
    if(driveKernel.exports&&(!driveKernel.layout||cells>driveKernel.layout.cells||parts>driveKernel.layout.parts)){
      let c=driveKernel.layout?driveKernel.layout.cells:1024,p=driveKernel.layout?driveKernel.layout.parts:256;
      while(c<cells)c*=2;
      while(p<parts)p*=2;
      driveKernel.layout=driveKernelLayout(c,p);
    }
    if(driveKernel.layout)ensureDriveMemory(driveKernel.layout);
    return driveKernel.layout;
  }

  // Cached views of linear memory. The key includes the constructor name, so a
  // byte gather of one span is never handed to a Float64 gather of the same
  // span (the defect class the V2 module's gate pinned down).
  function driveView(Ctor,base,length){
    const buffer=driveKernel.memory.buffer,key=Ctor.name+':'+base+':'+length;
    let entry=driveKernel.views.get(key);
    if(!entry||entry.buffer!==buffer){entry={buffer,value:new Ctor(buffer,base,length)};driveKernel.views.set(key,entry);}
    return entry.value;
  }

  // Records an unexpected kernel failure and stops using the kernel for the rest
  // of the session, so the answer comes from the reference instead. Validation
  // results the reference also reports (a part kind it must throw on) travel as
  // the private sentinel below and never disable anything.
  function driveDecline(error,fallback){
    driveKernel.exports=null;driveKernel.engine='js-reference';driveKernel.reason=String(error&&error.message||error);
    driveKernel.fallbacks++;
    return fallback();
  }

  // The reference's exclusive kind tests, folded into one code for the outputs
  // pack (see `outputs` above for the identical chain).
  function outputKindCode(p){
    if(p.kind==='thruster'&&p.rotation===0)return 1;
    if(p.kind==='maneuver')return 2;
    if(p.kind==='shield')return 3;
    if(p.kind==='bridge')return 4;
    if(p.kind==='reactor')return 5;
    if(p.kind==='hangar')return 6;
    if(p.kind==='ammo')return 7;
    if(p.kind==='warp')return 8;
    if(p.kind==='sensor')return 9;
    if(p.kind==='crew')return 10;
    if(p.kind==='battery')return 11;
    if(p.kind==='cooler')return 12;
    if(p.kind==='repair')return 13;
    return 0;
  }

  // true only when every health is a number (or missing, which the reference's
  // `healths[i]>=.25` gate turns into 0 exactly like the kernel's NaN gate).
  function healthsAreNumeric(healths,n){
    for(let i=0;i<n;i++){const v=healths[i];if(v!==undefined&&typeof v!=='number')return false;}
    return true;
  }

  function kernelHealth(model,volume=model){
    if(!driveKernel.exports)return health(model,volume);
    const bp=model&&model.blueprint,cells=model&&model.partAt,mat=volume&&volume.mat,hpv=volume&&volume.hp;
    // Reference shapes are Int16Array partAt and Uint8Array mat/hp; anything
    // else (plain arrays, exotic element types with different coercion) stays
    // on the reference body, which handles every case the language allows.
    if(!(cells instanceof Int16Array||cells instanceof Int32Array)||!(mat instanceof Uint8Array)||!(hpv instanceof Uint8Array)
        ||!Number.isInteger(model.nz)||model.nz<0||!Number.isInteger(model.plane)||model.plane<0||!bp||!Array.isArray(bp.parts))
      return health(model,volume);
    const n=bp.parts.length;
    const hpValues=new Array(n);
    for(let k=0;k<n;k++){
      const c=catalog[bp.parts[k].kind];
      if(!c||typeof c.hp!=='number')return health(model,volume);
      hpValues[k]=c.hp;
    }
    try{
      const layout=driveCapacity(Math.max(mat.length,cells.length,hpv.length),n);
      driveView(Int32Array,layout.cellAt,cells.length).set(cells);
      driveView(Uint8Array,layout.mat,mat.length).set(mat);
      driveView(Uint8Array,layout.hp,hpv.length).set(hpv);
      const hpv64=driveView(Float64Array,layout.hpOfPart,n);
      for(let k=0;k<n;k++)hpv64[k]=hpValues[k];
      driveKernel.exports.part_health(layout.cellAt,cells.length,model.nz,model.plane,
        layout.hpOfPart,n,layout.mat,mat.length,layout.hp,hpv.length,layout.sums,layout.capacity);
      const sums=driveView(Float64Array,layout.sums,n),out=new Array(n);
      for(let k=0;k<n;k++)out[k]=sums[k];
      driveKernel.calls++;
      return out;
    }catch(error){return driveDecline(error,()=>health(model,volume));}
  }

  function kernelOutputs(bp,healths){
    if(!driveKernel.exports)return outputs(bp,healths);
    if(!bp||!Array.isArray(bp.parts))return outputs(bp,healths);
    const n=bp.parts.length;
    const hs=healths===undefined?bp.parts.map(()=>1):healths;
    if(!(Array.isArray(hs)||ArrayBuffer.isView(hs))||!healthsAreNumeric(hs,n))return outputs(bp,healths);
    try{
      const layout=driveCapacity(Math.max(n,1),n),pack=driveView(Float64Array,layout.outPack,n*5);
      for(let i=0;i<n;i++){
        const p=bp.parts[i],c=catalog[p.kind];
        if(!c||typeof c.generation!=='number'||typeof c.power!=='number')throw DRIVE_REF;
        packOut(pack,i*5,c,p,hs[i]===undefined?NaN:hs[i]);
      }
      driveKernel.exports.part_outputs(layout.outPack,n,layout.outVals);
      const v=driveView(Float64Array,layout.outVals,17);
      driveKernel.calls++;
      // The reference object's field set and order, from `outputs` above.
      return{generation:v[0],demand:v[1],power:v[2],thrust:v[3],turn:v[4],shield:v[5],bridge:v[6],core:v[7],
        hangar:v[8],ammo:v[9],warp:v[10],sensor:v[11],crew:v[12],battery:v[13],cooling:v[14],weaponsAlive:v[15],repair:v[16]};
    }catch(error){
      if(error===DRIVE_REF)return outputs(bp,healths);
      return driveDecline(error,()=>outputs(bp,healths));
    }
  }

  function packOut(view,at,c,p,h){
    view[at]=c.generation;view[at+1]=c.power;view[at+2]=h;
    view[at+3]=outputKindCode(p);view[at+4]=weapons[p.kind]?1:0;
  }

  function kernelMassGeometry(model){
    const cached=propulsionGeometry.get(model);
    if(cached)return cached;
    if(!driveKernel.exports)return massGeometry(model);
    const mat=model&&model.mat,density=model&&model.componentDensity;
    if(!(mat instanceof Uint8Array)||!(density instanceof Float64Array)||mat.length!==density.length
        ||!Number.isInteger(model.nx)||model.nx<=0||!Number.isInteger(model.ny)||model.ny<0
        ||!Number.isInteger(model.plane)||model.plane<=0||typeof model.cs!=='number')
      return massGeometry(model);
    try{
      const layout=driveCapacity(mat.length,1);
      driveView(Uint8Array,layout.mat,mat.length).set(mat);
      driveView(Float64Array,layout.density,density.length).set(density);
      driveKernel.exports.mass_geometry(layout.mat,mat.length,layout.density,model.nx,model.ny,model.plane,model.cs,layout.geomOut);
      const g=driveView(Float64Array,layout.geomOut,4);
      const geometry={mass:g[0],cx:g[1],cy:g[2],polar:g[3]};
      propulsionGeometry.set(model,geometry);
      driveKernel.calls++;
      return geometry;
    }catch(error){return driveDecline(error,()=>massGeometry(model));}
  }

  function kernelPropulsion(model,healths,options){
    if(!driveKernel.exports)return propulsion(model,healths,options);
    const bp=model&&model.blueprint;
    if(!bp||!Array.isArray(bp.parts)||options==null||typeof options.mass!=='number'
        ||typeof options.acceleration!=='number'||typeof options.turn!=='number'
        ||typeof model.nx!=='number'||typeof model.ny!=='number'||typeof model.cs!=='number')
      return propulsion(model,healths,options);
    const n=bp.parts.length;
    if(!(Array.isArray(healths)||ArrayBuffer.isView(healths))||!healthsAreNumeric(healths,n))return propulsion(model,healths,options);
    // The reference reads options.cx ?? geometry.cx (null coalescing: a NaN
    // centre is honoured, only undefined/null fall back). The geometry comes
    // from the shared WeakMap, computed through the wrapper so an uncached
    // model still takes the kernel path.
    const geometry=kernelMassGeometry(model);
    const cx=options.cx===undefined||options.cx===null?geometry.cx:options.cx,
      cy=options.cy===undefined||options.cy===null?geometry.cy:options.cy;
    if(typeof cx!=='number'||typeof cy!=='number')return propulsion(model,healths,options);
    try{
      const layout=driveCapacity(Math.max(n,1),n);
      // Drive pack: x, y, size(part) (the reference's own size() — rotation
      // swap included), raw rotation, kind code, raw health. Every part is
      // packed in blueprint order so the kernel's loop index is the part index
      // the axis object carries.
      const pack=driveView(Float64Array,layout.drivePack,n*7);
      for(let i=0;i<n;i++){
        const p=bp.parts[i];
        // The reference throws on a kind its catalog has never seen (inside
        // outputs(bp)); hand the call to it so the identical error surfaces
        // without this being counted as the kernel declining.
        if(!catalog[p.kind])throw DRIVE_REF;
        const s=size(p),b=i*7;
        pack[b]=p.x;pack[b+1]=p.y;pack[b+2]=s.w;pack[b+3]=s.h;pack[b+4]=p.rotation;
        pack[b+5]=p.kind==='thruster'?1:p.kind==='maneuver'?2:0;
        const raw=healths[i];pack[b+6]=raw===undefined?NaN:raw;
      }
      // The pristine normal outputs (`outputs(bp)` with default all-one
      // healths), packed and folded exactly like any other call.
      const outPack=driveView(Float64Array,layout.outPack,n*5);
      for(let i=0;i<n;i++){
        const p=bp.parts[i],c=catalog[p.kind];
        if(!c||typeof c.generation!=='number'||typeof c.power!=='number')throw DRIVE_REF;
        packOut(outPack,i*5,c,p,1);
      }
      driveKernel.exports.part_outputs(layout.outPack,n,layout.outVals);
      const normal=driveView(Float64Array,layout.outVals,17);
      const axes=driveKernel.exports.drive_build(layout.drivePack,n,model.nx,model.ny,model.cs,
        options.mass,options.acceleration,options.turn,geometry.mass,geometry.polar,cx,cy,
        normal[3],normal[4],layout.mirror,layout.axisPack,layout.tail);
      // Two axes per part is a hard bound of the build; anything else means the
      // kernel answered with something impossible, which must decline loudly.
      if(!(axes>=0)||axes>2*n)throw Error(`Drive kernel reported ${axes} axes for ${n} parts`);
      const tail=driveView(Float64Array,layout.tail,9),mirror=driveView(Float64Array,layout.mirror,axes*8);
      const axisList=new Array(axes);
      for(let q=0;q<axes;q++){
        const m=q*8;
        // `{part, x:fx, y:fy, torque, a, b, c, positive}` — the reference's own
        // field meanings, x and y holding the force components.
        axisList[q]={part:mirror[m],x:mirror[m+1],y:mirror[m+2],torque:mirror[m+3],
          a:mirror[m+4],b:mirror[m+5],c:mirror[m+6],positive:mirror[m+7]!==0};
      }
      const header=new Float64Array(8);
      header[0]=tail[1];header[1]=tail[2];
      for(let j=0;j<6;j++)header[2+j]=tail[3+j];
      const axesPacked=new Float64Array(axes*4),src=driveView(Float64Array,layout.axisPack,axes*4);
      for(let q=0;q<axes*4;q++)axesPacked[q]=src[q];
      const drive={axes:axisList,forceScale:tail[1],torqueScale:tail[2],
        inverse:[tail[3],tail[4],tail[5],tail[6],tail[7],tail[8]],
        throttles:new Float64Array(axes),result:{x:0,y:0,torque:0,effort:0},cx,cy};
      // Hidden solve payload; non-enumerable (Object.defineProperty's default)
      // so JSON of a drive — or of a ship holding one — is unaffected. It
      // carries the drive's own typed arrays, which keeps it valid across
      // arena growth and engine switches.
      Object.defineProperty(drive,'__packed',{value:{header,axes:axesPacked,n:axes}});
      driveKernel.calls++;
      return drive;
    }catch(error){
      if(error===DRIVE_REF)return propulsion(model,healths,options);
      return driveDecline(error,()=>propulsion(model,healths,options));
    }
  }

  function kernelSolvePropulsion(drive,x,y,torque,power=1){
    const packed=drive&&drive.__packed;
    if(!driveKernel.exports||!packed||packed.n!==drive.axes.length
        ||!(drive.throttles instanceof Float64Array)||drive.throttles.length!==packed.n
        ||typeof x!=='number'||typeof y!=='number'||typeof torque!=='number'||typeof power!=='number')
      return solvePropulsion(drive,x,y,torque,power);
    try{
      // The solve region is shared by every drive, so the block contents are
      // staged on each call — but the drive caches its arena *views*, checked
      // by buffer identity and region address. `memory.grow` detaches the old
      // buffer and a larger hull rebuilds the layout; either check catches
      // that and re-derives. A warm solve is therefore two typed-array copies
      // (the header and the axes, which never change), one wasm call and one
      // copy-out — no string-keyed view bookkeeping per ship per tick.
      const n=packed.n,memory=driveKernel.memory;
      let block=packed.block;
      if(!block||packed.stageBuffer!==memory.buffer||packed.stageAt!==driveKernel.layout.solve){
        const layout=driveCapacity(Math.max(n,1),driveKernel.layout?driveKernel.layout.parts:256);
        block=packed.block=driveView(Float64Array,layout.solve,8+5*n+4);
        packed.throttleView=driveView(Float64Array,layout.solve+(8+4*n)*8,n);
        packed.stageBuffer=memory.buffer;packed.stageAt=layout.solve;
      }
      block.set(packed.header,0);
      block.set(packed.axes,8);
      driveKernel.exports.drive_solve(packed.stageAt,n,x,y,torque,power);
      drive.throttles.set(packed.throttleView);
      const out=drive.result;
      out.x=block[8+5*n];out.y=block[9+5*n];out.torque=block[10+5*n];out.effort=block[11+5*n];
      driveKernel.calls++;
      return out;
    }catch(error){return driveDecline(error,()=>solvePropulsion(drive,x,y,torque,power));}
  }

  instantiateDrive();

  function kernels(){
    return{engine:driveKernel.engine,wanted:driveKernel.wanted,abi:DRIVE_KERNEL_ABI,reason:driveKernel.reason,
      calls:driveKernel.calls,fallbacks:driveKernel.fallbacks,
      arenaBytes:driveKernel.layout?driveKernel.layout.bytes-DRIVE_BASE:0};
  }

  // Selects the engine. 'js' forces the reference (used for the paired
  // reference-vs-kernel comparison), 'wasm' attempts to bring the kernel back.
  function setEngine(mode){
    if(mode==='js'){driveKernel.wanted=false;driveKernel.exports=null;driveKernel.engine='js-reference';driveKernel.reason='selected by setEngine';}
    else if(mode==='wasm'){driveKernel.wanted=true;driveKernel.reason='';instantiateDrive();}
    else throw new Error("Drive kernel engine must be 'js' or 'wasm'.");
    return kernels();
  }
 return{HULL_DESIGNS_VERSION:hulls.VERSION,redesign,VERSION,REFIT_VERSION,FIGHTER_BLASTERS_VERSION,fighterRefit,refitSpecs,factionRefits,refit,primaryWeapon,nativeWeapon,MAX_GRID,classes,groups,catalog,weapons,widths,copy,size,signature,normalize,analyze,blank,preset,compile,health:kernelHealth,outputs:kernelOutputs,massGeometry:kernelMassGeometry,propulsion:kernelPropulsion,solvePropulsion:kernelSolvePropulsion,propulsionCheck,setPalette,paletteFor,appearance,paintPart,configure,resetDeluxeBudget,deluxeBudgetUsed,DELUXE_MIN_PX,DELUXE_RECT_BUDGET,kernels,setEngine,get deluxeHull(){return deluxeHull;},set deluxeHull(v){deluxeHull=!!v;}};
});
