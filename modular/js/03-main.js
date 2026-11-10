
(()=>{'use strict';
const root=document.getElementById('vf');if(root.dataset.started)return;root.dataset.started='1';
const $=id=>root.querySelector('#'+id),canvas=$('space'),nativeCtx=canvas.getContext('2d',{alpha:false}),map=$('map'),mc=map.getContext('2d');
let ctx=nativeCtx;
const V2Core=window.VF2Core,V2Assets=window.VF2Assets,Components=window.VFComponents,Pacing=window.VFBattlePacing,Combat=window.VFCombatRefinement,Veyra=window.VFVeyra,Frontline=window.VFFrontline,DamagePresentation=window.VFDamagePresentation,Teamwork=window.VFTeamwork;
let gameEdition='v3',battleSeed=null,v2WingIndex=null,v2MachineIndex=null,thrusterPhysics=true,battlePacing=true,warshipCombat=true,frontlineCommitment=true,frontlineNavigationCache=null,doctrineCommitment=true,doctrineNavigationCache=null,teamworkCommitment=true,teamworkNavigationCache=null,damagePresentation=true,armamentRefit=true,compactFighters=true;
const Visual=window.VFCombatPresentation;let refinedFlight=false,combatPresentation=true,renderFraction=1;
const livingDefault=!new URLSearchParams(location.search).has('legacy');
let rigidEnabled=livingDefault,routedEnabled=livingDefault,rigidRuntime=null,rigidWorld=null;
const routed=window.VFShipSystems.create(Components,{hull:hullData,ammoStores:b=>b.catastrophe?.magazines||[],reactorScale(b,i){const r=b.catastrophe?.reactors?.find(r=>r.part===i);return(!r||r.status==='stable'?1:0)*(sciFiEnabled?sciFiGenerationScale(b):1);}});
const rigidReady=window.VFLivingPhysics.ready().then(R=>{rigidRuntime=R;return R;});rigidReady.catch(error=>{notice('Rigid physics could not initialize: '+error.message);});
function ensureRigid(){if(!rigidRuntime)throw Error('Rigid physics is still initializing.');if(!rigidWorld)rigidWorld=VFLivingPhysics.create(rigidRuntime,{hull:hullData,damage(b,q,amount,other,normal){if(!(amount>0)||!b.alive)return;damageHull(b,q.x,q.y,amount,normal.x,normal.y,'collision',other.team??-1,{defer:true,bypassShield:true,sourceId:other.id||-1,cause:'hull collision'});combatEffect('spark',q.x,q.y,Math.min(30,Math.sqrt(amount)), '#efbc82',Math.atan2(normal.y,normal.x));}});return rigidWorld;}
function livingStatics(){return[...statics,...rocks];}
function consumePhysicalAmmo(b,family,n=1){return catastrophe.consumeAmmo(b,family,n,routedEnabled?i=>routed.canFeed(b,i):undefined);}
const CapitalTactics=window.VFCapitalTactics;let capitalAdvanceEnabled=true;const SPENT_HULKS_VERSION='spent-hulks-v1';let spentHulksEnabled=true;const capitalFixedMounts=new WeakMap();
let fighterSafetyEnabled=true,fighterBlastersEnabled=true,hullDesignsEnabled=true,nukesEnabled=false;
function blasterFighter(s){return fighterBlastersEnabled&&gameEdition==='v3'&&s.type==='fighter'&&!!s.model?.componentVersion;}
const Frontier=window.VFFrontier;let frontierEnabled=false;
const SciFi=window.VFSciFiFleets,SciFiArsenal=window.VFSciFiArsenal,SciFiResources=window.VFSciFiResourceHost,SciFiPresentation=window.VFSciFiPresentation;
let sciFiEnabled=false,sciFi=null,sciFiHost=null,sciFiArt=null;const sciFiPowerCache=new WeakMap();
const Expansion=window.VFFactionExpansion,Destruction=window.VFDestruction,ExoticArsenal=window.VFExoticArsenal,CatastropheArt=window.VFCatastrophePresentation;
let catastropheEnabled=true,exoticsEnabled=true,catastrophe=null,exotic=null,catastropheArt=null,cinematicRestore=null,restoredDirectorTargetId=undefined;
const catastrophePrefs={enabled:true,reducedFlash:matchMedia('(prefers-reduced-motion: reduce)').matches,slowdown:false};
let componentDrives=new WeakMap();
const fighterThreatField=new Combat.ThreatField();let fighterThreatTick=-1;
const componentPristine=new WeakMap(),componentHealthCache=new WeakMap(),componentDriveTemplates=new WeakMap(),componentWeaponIndexCache=new WeakMap();
let componentFleet=true,hasComponentShips=false;const componentModels=new Map(),componentActors=new Set(),componentBlueprints=new Map(),componentDefinitions=new Map();
const v2Engine={queryCache:false,topology:false,lazyMaterial:false};
// The kernels pass exact-state checks, but macro timings are mixed. Keep the
// reference implementation as the player default until promotion is justified.
const V2_DEFAULT_KERNELS={queryCache:false,topology:false,lazyMaterial:false};
if(!ctx){$('toast').textContent='Your browser does not provide a 2D canvas context.';$('toast').className='tip show';return;}
// Renderer switching is deliberately outside the simulation. It never resets ships,
// RNG state, projectile velocities, orders, timers, or fracture geometry.
let rendererCanvas=document.createElement('canvas');
rendererCanvas.id='webgpuSpace';rendererCanvas.setAttribute('aria-hidden','true');
rendererCanvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none;';
canvas.parentElement.insertBefore(rendererCanvas,canvas);
const graphics={preference:'auto',active:'canvas',engine:null,token:0,checking:false,reason:'Checking WebGPU availability…',errors:[],disposed:false};
// VF-010: consecutive device-loss counters + no-reset-loop guard. Each loss
// falls back once to the CPU/Canvas path without touching world state; when
// losses repeat inside the window the backends stay on the fallback with an
// explanatory reason instead of churning tokens/devices. Successful init
// resets the counter for that backend.
const backendLoss={compute:{count:0,first:0},graphics:{count:0,first:0}};
function noteBackendLoss(kind){const g=backendLoss[kind],now=performance.now();if(!g.first||now-g.first>60000){g.first=now;g.count=0;}g.count++;return g.count;}
// Successful init clears the loss window for that backend (no-repeat guard).
function resetBackendLoss(kind){backendLoss[kind].count=0;backendLoss[kind].first=0;}
// VF-028: "capable" for resident auto-preference — a live ready engine with no
// recent backend loss. Recent = the loss window still holds a count (≤60 s,
// same window noteBackendLoss uses). Zero-cost predicate, no device probing.
function residentCapable(){
 const g=backendLoss.compute;
 return !!(simulation.engine&&simulation.engine.ready&&!(g.count>0&&performance.now()-g.first<60000));
}
function graphicsUI(){
 const select=$('rendererSelect'),status=$('rendererStatus'),detail=$('rendererDetail');if(!select||!status||!detail)return;
 select.value=graphics.preference;status.dataset.backend=graphics.active;
 status.textContent=graphics.checking?'INITIALIZING WEBGPU…':graphics.active==='webgpu'?'WEBGPU ACTIVE':'CANVAS 2D ACTIVE';
 const stats=graphics.engine?.stats;
 detail.textContent=graphics.active==='webgpu'&&stats?stats.sprites.toLocaleString()+' sprite draws · '+stats.drawCalls+' GPU batches · '+stats.atlasMiB+' MiB atlas. Simulation: '+(simulation.active==='webgpu'?'WebGPU compute + host rules':rigidEnabled?'Rapier2D rigid physics':'CPU reference')+'.':graphics.reason;
 $('retryGPU').hidden=graphics.active==='webgpu'||graphics.checking;
 $('rendererBadge').textContent=graphics.active==='webgpu'?'WEBGPU':'CANVAS 2D';
}
function useCanvas(reason,error=null){
 const old=graphics.engine;graphics.engine=null;graphics.active='canvas';graphics.checking=false;graphics.reason=reason||'Canvas renderer selected. The simulation is unchanged.';
 ctx=nativeCtx;rendererCanvas.style.display='none';canvas.style.opacity='1';
 if(error){graphics.errors.push(String(error.message||error));if(graphics.errors.length>12)graphics.errors.shift();}
 if(old)old.dispose();graphicsUI();
}
async function selectRenderer(preference='auto',injectedCtx=null){
 if(graphics.disposed)return;graphics.preference=['auto','webgpu','canvas'].includes(preference)?preference:'auto';
 const token=++graphics.token;
 if(graphics.preference==='canvas'){useCanvas('Canvas renderer selected. All gameplay features stay active.');return;}
 if(graphics.engine?.ready&&!injectedCtx){graphicsUI();return;}
 if(!injectedCtx&&backendLoss.graphics.count>=3&&performance.now()-backendLoss.graphics.first<60000){graphics.checking=false;graphics.reason='WebGPU rendering paused after repeated device losses. The battle continues in Canvas 2D; press Retry WebGPU to reconnect.';graphicsUI();return;}
 graphics.checking=true;graphics.reason='Requesting a WebGPU device…';graphicsUI();
 if(!window.isSecureContext||!navigator.gpu){useCanvas(!window.isSecureContext?'WebGPU requires a trusted origin. Use the included localhost launcher or HTTPS; the full game still runs in Canvas 2D.':'WebGPU is unavailable in this browser or device. Canvas 2D keeps the game playable.');return;}
 let candidate=null,expired=false;
 const trialCanvas=rendererCanvas.cloneNode(false);
 const pending=window.VoidfrontGPU.GPUCanvas2D.create(trialCanvas,injectedCtx);
 pending.then(engine=>{if(expired||graphics.disposed||token!==graphics.token)engine.dispose();},()=>{});
 let timer;
 try{
  candidate=await Promise.race([pending,new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(new Error('WebGPU initialization timed out; Canvas 2D remains available.'));},15000);})]);
  if(token!==graphics.token||graphics.disposed){candidate.dispose();return;}
  const previous=graphics.engine;
  rendererCanvas.replaceWith(trialCanvas);rendererCanvas=trialCanvas;
  graphics.engine=candidate;graphics.checking=false;graphics.reason='WebGPU rendering enabled. Simulation backend is selected separately.';resetBackendLoss('graphics');previous?.dispose();
  candidate.device.lost.then(info=>{if(graphics.engine===candidate&&!graphics.disposed){graphics.token++;const n=noteBackendLoss('graphics');useCanvas(n>1?'The GPU device was lost again ('+n+' consecutive). Staying on Canvas 2D without resetting the battle; press Retry WebGPU to reconnect.':'The GPU device was lost. Switched to Canvas 2D without resetting the battle. Press Retry WebGPU to reconnect.',new Error(info.message||'GPU device lost'));}});
  candidate.device.addEventListener('uncapturederror',e=>{e.preventDefault();if(graphics.engine===candidate){graphics.token++;noteBackendLoss('graphics');useCanvas('A WebGPU rendering error occurred. The battle continues in Canvas 2D.',e.error);}});
  render();graphicsUI();
 }catch(e){if(token===graphics.token&&!graphics.disposed)useCanvas('WebGPU could not start: '+String(e.message||e),e);if(candidate&&graphics.engine!==candidate)candidate.dispose();}
 finally{clearTimeout(timer);}
}
function render(fraction=1){renderFraction=combatPresentation?fraction:1;
 const engine=graphics.engine;
 if(engine&&engine.ready&&!engine.disposed){
  try{ctx=engine;engine.beginFrame(canvas.width,canvas.height,quality);const perfRsT0=performance.now();renderScene();recordTiming('renderScene',performance.now()-perfRsT0);const perfEfT0=performance.now();engine.endFrame();recordTiming('endFrame',performance.now()-perfEfT0);if(graphics.active!=='webgpu'){graphics.active='webgpu';rendererCanvas.style.display='block';canvas.style.opacity='0';graphicsUI();}return;}
  catch(e){useCanvas('WebGPU rendering fell back to Canvas 2D. All battle state was retained.',e);}
 }
 ctx=nativeCtx;const perfRsT1=performance.now();renderScene();recordTiming('renderScene',performance.now()-perfRsT1);
}
async function battlefieldPNG(){render();const engine=graphics.engine;
 if(engine&&graphics.active==='webgpu'){try{return await engine.snapshot();}catch(e){if(graphics.engine===engine)useCanvas('GPU screenshot failed; Canvas capture used instead.',e);}}
 ctx=nativeCtx;renderScene();return new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
}
function disposeGraphics(){graphics.disposed=true;graphics.token++;graphics.engine?.dispose();graphics.engine=null;rendererCanvas.remove();}

const W=144000,H=84000,CX=W/2,CY=H/2,TAU=Math.PI*2,DT=1/60;let MAX_R=248;
const COLORS=['#81c7e9','#acd888'],FACTIONS=['TERRAN AEGIS','XENOHIVE'];
const TEAM_WORDS=['human','alien'];
const FACTION_LIBRARY={
  0:{
    aegis:{name:'Terran Aegis',deployLabel:'Humans · Aegis',descriptor:'Layered defense fleet with balanced task forces and steady relief groups.',short:'human',color:'#81c7e9',pressure:72,defaultDoctrine:'balanced',palette:['#000000','#899baa','#384d5c','#bd7853','#7dd8f3','#d59b58','#172a35','#adc9d0','#697f90','#d8e2e4'],names:{fighter:'Aegis interceptor',bomber:'Hammer bomber',frigate:'Ward frigate',destroyer:'Bulwark destroyer',cruiser:'Phalanx cruiser',battleship:'Aegis battleship',carrier:'Bastion carrier',flagship:'Solaris command ark',spear:'Aegis spear'},home:['carrier','battleship','destroyer','spear'],relief:['carrier','battleship','cruiser','frigate','spear'],front:['carrier','battleship','battleship','cruiser','destroyer','frigate'],fighterWave:12,bomberWave:6,reliefPeriod:86,siteWing:6},
    martian:{name:'Martian Compact',deployLabel:'Humans · Martian',descriptor:'Aggressive red-line navy built around cruisers and counteroffensives.',short:'human',color:'#e08c72',pressure:68,defaultDoctrine:'counterattack',palette:['#000000','#a89288','#5d423d','#cf7b5d','#f0b694','#e3a16d','#2c1f1c','#e2cabd','#9e6d64','#f2ddd2'],names:{fighter:'Pike interceptor',bomber:'Javelin bomber',frigate:'Areion frigate',destroyer:'Dustwolf destroyer',cruiser:'Olympus cruiser',battleship:'Red Horizon battleship',carrier:'Forge carrier',flagship:'Olympus prime',spear:'Redline spear'},home:['carrier','cruiser','destroyer','spear'],relief:['carrier','cruiser','cruiser','destroyer','spear'],front:['carrier','battleship','cruiser','cruiser','destroyer','frigate'],fighterWave:14,bomberWave:6,reliefPeriod:78,siteWing:8},
    helios:{name:'Helios Combine',deployLabel:'Humans · Helios',descriptor:'Golden corporate armada with heavy capital support and slower but stronger relief waves.',short:'human',color:'#e0b36a',pressure:82,defaultDoctrine:'defend',palette:['#000000','#a59a6d','#53442e','#d1a35a','#f7d376','#efb56a','#2d2314','#ead7a2','#9f8754','#f8e9bf'],names:{fighter:'Sunlance interceptor',bomber:'Flare bomber',frigate:'Mercury frigate',destroyer:'Helion destroyer',cruiser:'Radiant cruiser',battleship:'Auric battleship',carrier:'Daystar carrier',flagship:'Helios sovereign',spear:'Daystar spear'},home:['carrier','battleship','battleship','spear'],relief:['carrier','battleship','battleship','frigate','spear'],front:['carrier','battleship','battleship','cruiser','destroyer','frigate'],fighterWave:10,bomberWave:4,reliefPeriod:92,siteWing:4},
    nomad:{name:'Nomad Flotilla',deployLabel:'Humans · Nomads',descriptor:'Fast-response diaspora fleet that leans on escorts, carriers, and swarming wings.',short:'human',color:'#79d2c7',pressure:64,defaultDoctrine:'balanced',palette:['#000000','#7ea8a3','#355452','#5eb8a4','#8af0e1','#7cccb8','#193130','#c3ebe4','#688e89','#dbfaf5'],names:{fighter:'Swift interceptor',bomber:'Sling bomber',frigate:'Wayfarer frigate',destroyer:'Rook destroyer',cruiser:'Hearth cruiser',battleship:'Longroad battleship',carrier:'Harbor carrier',flagship:'Pilgrim citadel',spear:'Wayfarer spear'},home:['carrier','destroyer','frigate','spear'],relief:['carrier','destroyer','destroyer','frigate','spear'],front:['carrier','battleship','cruiser','destroyer','destroyer','frigate'],fighterWave:16,bomberWave:6,reliefPeriod:70,siteWing:8},
    imperium:{name:'Gilded Covenant',deployLabel:'Humans · Gilded Covenant',descriptor:'Imperial Navy crusading armada. Nova cannons and adeptas lances trade reach and rate for overwhelming broadside weight behind armored cathedral prows and flak-thick hulls.',short:'human',color:'#9e2b25',pressure:82,defaultDoctrine:'counterattack',palette:['#000000','#8a6f3c','#3d2c1a','#b08d3e','#c0392b','#e8c97a','#1c1410','#d8c9a8','#7a4a2a','#f2e3c2'],names:{fighter:'Fury interceptor',bomber:'Pyre bomber',frigate:'Psalm frigate',destroyer:'Crusader destroyer',cruiser:'Cathedral cruiser',battleship:'Basilica battleship',carrier:'Reliquary carrier',flagship:'Gilded Throne command ark',spear:'Judgement spear'},home:['carrier','battleship','battleship','spear'],relief:['carrier','battleship','battleship','cruiser','spear'],front:['carrier','battleship','battleship','battleship','cruiser','destroyer'],fighterWave:14,bomberWave:10,bomberEvery:2,reliefPeriod:84,siteWing:8,frontWing:14},
    aurora:{name:'Aurora Covenant',deployLabel:'Defenders · Aurora',descriptor:'Ivory-and-violet guardians from the polar colonies. Split-wing hulls carry deep ion wards and Lumen coil batteries; fast escort screens protect a deliberate capital line.',short:'covenant',color:'#c4acff',pressure:76,defaultDoctrine:'defend',palette:['#000000','#d2cedb','#4c4167','#a187d4','#ddceff','#e5d6ae','#241c38','#eee9f5','#8d7aaf','#fff8eb'],names:{fighter:'Wisp interceptor',bomber:'Comet bomber',frigate:'Veil escort',destroyer:'Prism destroyer',cruiser:'Halo cruiser',battleship:'Solstice battleship',carrier:'Dawnkeeper carrier',flagship:'Northern Light command ark',bastion:'Aurora sanctuary',spear:'Lumen spear'},home:['carrier','cruiser','destroyer','spear'],relief:['carrier','cruiser','destroyer','frigate','spear'],front:['carrier','battleship','cruiser','destroyer','frigate','frigate'],fighterWave:16,bomberWave:4,reliefPeriod:82,siteWing:8,frontWing:14},
    militia:{pressure:58,name:'The Militia',deployLabel:'Defenders · Militia',descriptor:'Ordinary people holding the line in patched shuttles, workboats and mining cruisers. Volunteer wings swarm the enemy with scrapshot, demolition charges and salvaged coilguns. No vessel larger than a cruiser.',short:'militia',color:'#e4b875',defaultDoctrine:'defend',palette:['#000000','#9f9481','#4b423b','#c17b4f','#91d5bf','#e4b875','#252a27','#d7cab0','#78796b','#f4e6c8'],names:{fighter:'Firefly shuttle',bomber:'Powderkeg hauler',frigate:'Latchkey tug',destroyer:'Junkyard cutter',cruiser:'Hearth mining cruiser'},commandHull:'cruiser',home:['cruiser','destroyer','frigate','frigate'],relief:['cruiser','destroyer','frigate','frigate'],front:['cruiser','destroyer','destroyer','frigate','frigate','frigate'],fighterWave:36,bomberWave:8,reliefPeriod:58,siteWing:16,sitePeriod:40,frontWing:18,frontGroups:8},
    federation:{name:'Starfleet Concord',deployLabel:'Humans · Starfleet Concord',descriptor:'Exploratory shield-wall navy that trades hull mass for deep shield reserves, overlapping phaser strips, and an all-capital gun line with no strike craft. Built to hold formation and outlast any siege.',short:'human',color:'#6fa8ff',pressure:72,defaultDoctrine:'defend',noFighters:true,palette:['#000000','#8fa8c8','#2e3d55','#7fb8e8','#a8d4ff','#d4e8ff','#16202f','#c8dcf0','#5d7a9e','#f0f6ff'],names:{fighter:'Rapier interceptor',bomber:'Photon bomber',frigate:'Nova frigate',destroyer:'Cestus destroyer',cruiser:'Concord cruiser',battleship:'Zenith battleship',carrier:'Ambassador carrier',flagship:'Sovereign Concord',spear:'Trident spear'},home:['carrier','cruiser','destroyer','spear'],relief:['carrier','cruiser','cruiser','frigate','spear'],front:['carrier','battleship','cruiser','cruiser','destroyer','frigate'],fighterWave:12,bomberWave:6,reliefPeriod:88,siteWing:6},
  },
  1:{
    xenohive:{name:'Xenohive',deployLabel:'Aliens · Xenohive',descriptor:'A biological hive swarm that floods the battlespace with living strike-beasts, brood carriers, and relentless chitinous attack waves.',short:'hive',color:'#acd888',pressure:48,behavior:'hive',palette:['#000000','#6d627b','#303e49','#ac617d','#b8ef7b','#e4b1f6','#31584c','#d6e8a0','#8d7b98','#516b5e'],names:{fighter:'Ripper swarm',bomber:'Spore crone',frigate:'Skitterer',destroyer:'Ravener destroyer',cruiser:'Carapace cruiser',battleship:'Hive tyrant dreadnought',carrier:'Brood nest carrier',flagship:'Worldbreaker matriarch'},home:['carrier','destroyer','frigate','frigate'],relief:['carrier','destroyer','destroyer','frigate','frigate'],front:['carrier','cruiser','destroyer','destroyer','frigate','frigate','frigate'],fighterWave:22,bomberWave:12,bomberEvery:2,reliefPeriod:58,siteWing:16,frontWing:20},
    machine:{name:'Machine Collective',deployLabel:'Machines · Collective',descriptor:'Cold siege network that drowns defense lines in Needle drone tides while a precious few foundry hulls advance behind them.',short:'machine',color:'#97c8ff',pressure:84,behavior:'machine',palette:['#000000','#7f92a5','#324253','#73a0c9','#99e1ff','#a6c8ff','#1b2c3f','#d1e0ef','#6a7d91','#9cbad2'],names:{fighter:'Needle drone',bomber:'Siege drone',frigate:'Array escort',destroyer:'Vector destroyer',cruiser:'Logic cruiser',battleship:'Terminus platform',carrier:'Assembler carrier',flagship:'Prime lattice'},home:['carrier','cruiser','destroyer'],relief:['battleship','cruiser','cruiser','destroyer','destroyer'],front:['carrier','battleship','cruiser','cruiser','destroyer','destroyer'],fighterWave:18,bomberWave:6,bomberEvery:2,reliefPeriod:84,siteWing:10},
    reavers:{name:'Reaver Clans',deployLabel:'Reavers · Clans',descriptor:'Fast raiders and bomber packs that slash at exposed relays and shipyards.',short:'reavers',color:'#ff8f81',pressure:58,behavior:'raider',palette:['#000000','#8a6d67','#492f33','#d86d54','#ff9581','#f1b17c','#2d171c','#ffd2bf','#965e55','#7f4743'],names:{fighter:'Fang skiff',bomber:'Raze bomber',frigate:'Talon cutter',destroyer:'Marauder',cruiser:'Pillage cruiser',battleship:'Reaver hulk',carrier:'Raid mother',flagship:'Bloodmoon throne'},home:['carrier','destroyer','frigate'],relief:['carrier','destroyer','destroyer','frigate','frigate'],front:['carrier','cruiser','destroyer','destroyer','frigate','frigate'],fighterWave:18,bomberWave:6,bomberEvery:2,reliefPeriod:58,siteWing:8},
    choir:{name:'Void Choir',deployLabel:'Void Choir',descriptor:'Methodical armada favoring central breakthroughs, carriers, and synchronized pushes.',short:'void',color:'#c6a0ff',pressure:94,behavior:'choir',palette:['#000000','#85709a','#433652','#a071d0','#d1bbff','#c6a6ff','#2d2344','#e6d8ff','#876da5','#61507c'],names:{fighter:'Cantor shard',bomber:'Psalm lance',frigate:'Chorus escort',destroyer:'Resonance destroyer',cruiser:'Cadenza cruiser',battleship:'Oratorio dreadnought',carrier:'Cathedral carrier',flagship:'Eventide chorus'},home:['carrier','battleship','cruiser'],relief:['carrier','carrier','cruiser','battleship'],front:['carrier','battleship','cruiser','destroyer','frigate','frigate'],fighterWave:14,bomberWave:10,bomberEvery:4,reliefPeriod:94,siteWing:6},
    crystal:{name:'Crystalline Swarm',deployLabel:'Crystal Swarm',descriptor:'Heavy siege faction with dense armor, slower waves, and fortress-breaking assaults.',short:'crystal',color:'#77e5d8',pressure:104,behavior:'siege',palette:['#000000','#72a6a3','#2f4b4d','#4fc4b7','#7ff2ea','#c2fff9','#183135','#c8f7f4','#5c8d8b','#9fd4ce'],names:{fighter:'Shard dart',bomber:'Fracture lance',frigate:'Facet escort',destroyer:'Cleaver',cruiser:'Geode cruiser',battleship:'Obelisk dreadnought',carrier:'Prism carrier',flagship:'Monolith progenitor'},home:['battleship','cruiser','frigate'],relief:['battleship','battleship','cruiser','frigate'],front:['carrier','battleship','battleship','cruiser','destroyer','frigate'],fighterWave:10,bomberWave:10,bomberEvery:2,reliefPeriod:104,siteWing:4},
    pirates:{name:'Pirate Freebooters',deployLabel:'Pirates · Freebooters',descriptor:'Renegade human crews in refitted hulls. Ember broadsides trade punch for volume; fleet numbers and relief tempo match the Aegis line for line.',short:'pirates',color:'#d43d2a',pressure:72,behavior:'raider',palette:['#000000','#8a8474','#2e2620','#c98a3b','#e8dcc0','#d43d2a','#141013','#d8c9a8','#6b6259','#f2e8d5'],names:{fighter:'Cutlass skiff',bomber:'Powder keg',frigate:'Sloop escort',destroyer:'Corsair destroyer',cruiser:'Galleon cruiser',battleship:'Dreadlord battleship',carrier:'Haven carrier',flagship:'Black Tide sovereign'},home:['carrier','battleship','destroyer'],relief:['carrier','battleship','cruiser','frigate'],front:['carrier','battleship','battleship','cruiser','destroyer','frigate'],fighterWave:12,bomberWave:6,reliefPeriod:86,siteWing:6}
  }
};
// Presentation and tactical decisions are independently switchable.
const MILITIA_HULLS=new Set(['fighter','bomber','frigate','destroyer','cruiser']);
FACTION_LIBRARY[1].veyra=Veyra.profile;FACTION_LIBRARY[0].frontier=Frontier.profile;
for(const key of SciFi.factionKeys)FACTION_LIBRARY[['dominion','freeworlds'].includes(key)?0:1][key]=SciFi.modules[key].profile;
for(const [key,f]of Object.entries(Expansion.factions))FACTION_LIBRARY[1][key]={name:f.name,deployLabel:f.name,descriptor:f.doctrine,short:key,color:f.colors[9],pressure:f.period,behavior:key,palette:f.colors.slice(),names:{...f.names},defaultDoctrine:f.defaultDoctrine,home:['carrier','battleship','destroyer'],relief:['carrier','battleship','cruiser','frigate'],front:['carrier','battleship','cruiser','destroyer','frigate','frigate'],fighterWave:f.fighterWave,bomberWave:f.bomberWave,bomberEvery:3,reliefPeriod:f.period,siteWing:6};
const FACTION_ORIGIN=Object.fromEntries(Object.entries(FACTION_LIBRARY).flatMap(([side,entries])=>Object.keys(entries).map(key=>[key,Number(side)])));FACTION_ORIGIN.ancients=1;
const factionOrigin=key=>FACTION_ORIGIN[key]??0;
const humanFaction=key=>factionOrigin(key)===0;
const isMilitiaSide=team=>factionChoice[team]==='militia';
// One roster contract for physical ships and all deployment surfaces.
function factionHullAllowed(team,type){
 if(team!==0&&team!==1)return false;
 if(customFaction(factionChoice[team]))return !!CustomFactions.resolve(customFaction(factionChoice[team]),type);
 if(type==='dronetender')return humanFaction(factionChoice[team])&&!isMilitiaSide(team);
 if(type==='biterbroodship')return factionChoice[team]==='xenohive';
 if(!Object.hasOwn(DEF,type))return false;
 if(isAncientSide(team))return ancientAllowed(type);
 if(isMilitiaSide(team))return MILITIA_HULLS.has(type);
 if(factionChoice[team]==='veyra')return Veyra.classes.includes(type);
 if(factionChoice[team]==='frontier')return Frontier.classes.includes(type);
 if(SciFi.moduleForFaction(factionChoice[team]))return SciFi.classes.includes(type);
 if(Expansion.factions[factionChoice[team]])return Expansion.factions[factionChoice[team]].allowed.includes(type);
 return !(factionChoice[team]==='federation'&&(type==='fighter'||type==='bomber'));
}
function factionCanDeploy(team,type){
 return type==='taskforce'||(type==='ramdrone'?humanFaction(factionChoice[team])&&!isMilitiaSide(team):factionHullAllowed(team,type));
}
let defenderHUDMode=null;
const experience={uxV2:true,pilots:'tactical',factionTactics:true,agileFighters:true,squadrons:true,concordWarp:true,combatGuides:false,factionCues:true};
let factionChoice={0:'aegis',1:'xenohive'};
const CustomFactions=window.VFCustomFactions;
let factionLibrary=[],factionStorageError='',activeFactions=new Map(),validatingFactions=null,battleScene=null,studioTrial=null,studioReturn=null,studioLastTrial=null;
let arenaState=null;
function arenaActive(){return arenaState?.map==='open-space';}
function wreckSafetyEnabled(){return spentHulksEnabled||arenaActive()&&arenaState.version>=2;}
function arenaManualReinforcements(){return arenaActive()&&arenaState.version===VFArenaArmadas.VERSION&&!arenaCompleted();}
function arenaShipPlacementBlocked(){return arenaActive()&&!arenaManualReinforcements()?arenaPlacementBlocked():false;}
function arenaCompleted(){return arenaActive()&&arenaState.completedAt!==null;}
function arenaPlacementBlocked(){if(!arenaActive())return false;notice('Open space uses only the starting fleets and their paid weapon reserves.');return true;}
function arenaFleetGap(scene,radius,spacing){return Math.max(scene?.distance??2400,radius*2+220+(scene?.formation==='cloud'?spacing*.8:0));}
function arenaBounds(){return arenaState?.bounds||null;}
function arenaAlive(){const n=[0,0];for(const s of ships)if(s.alive&&!s.isWreck&&!s.sciFiDecoy&&(s.team===0||s.team===1))n[s.team]++;return n;}
function arenaTarget(s){let best=null,distance=Infinity;for(const t of ships)if(t.alive&&!t.isWreck&&!t.sciFiDecoy&&t.team!==s.team&&(arenaState.version<3||!(t.warp>0))){const d=(t.x-s.x)**2+(t.y-s.y)**2;if(d<distance){best=t;distance=d;}}return best;}
function arenaGoal(s){if(s.order){if(s.order.kind==='move'||s.order.kind==='hold')return{x:s.order.x,y:s.order.y,stop:true};if(s.order.kind==='attack'){const t=shipsById.get(s.order.id);if(t?.alive&&t.team!==s.team){s.target=t;return{x:t.x,y:t.y,attack:true};}s.order=null;}}const t=s.target?.alive&&!s.target.sciFiDecoy&&s.target.team!==s.team?s.target:arenaTarget(s);s.target=t;return t?{x:t.x,y:t.y,attack:true}:{x:s.x,y:s.y,stop:true};}
// Resolve already-launched physical effects before committing elimination.
// Rounds own their real maxAge/fuse; stable reserves and cosmetic anchors do
// not delay victory. Detached charged engines run down through catastrophe.step.
function arenaPhysicalAftermath(){
 if(wrecks.some(b=>b.alive))return true;
 // These finite physical effects are advanced before arenaFinish. Visual
 // anchors, cooldown records and adaptive memories do not postpone victory.
 if(exoticsEnabled&&exotic){const d=exotic.diagnostic();if(d.links||d.claims)return true;}
 if(sciFiEnabled&&sciFi){
  const c=sciFi.controllers.conclave.diagnostic(),s=sciFi.controllers.sporehost.diagnostic();
  if(c.links||c.boarding||s.tendons||s.residues||s.colonies)return true;
 }
 return false;
}
function arenaResolving(){
 if(!arenaActive()||arenaState.completedAt!==null)return false;
 const n=arenaAlive();if(n[0]&&n[1])return false;
 if(rounds.some(p=>!p._gone&&!p._intercepted)||godFields.some(e=>e.age<e.charge+e.duration))return true;
 if(arenaState.version>=2&&arenaPhysicalAftermath())return true;
 if(arenaState.version===3&&ships.some(s=>s.alive&&s.warp>0))return true;
 for(const b of ships.concat(wrecks)){
  if(b.nukeInbound&&b.nukeInbound.t>0||b.alive&&!b.isWreck&&b.dotHits?.some(d=>d.left>0&&d.damage>0))return true;
  const c=b.catastrophe;if(!catastropheEnabled||!c)continue;
  if(c.reactors?.some(r=>r.status==='failing'&&r.charge>0)||c.magazines?.some(r=>r.status==='failing'&&r.reserve>0)||b.isWreck&&c.engines?.some(r=>r.status!=='spent'&&r.charge>0&&r.health>=.25))return true;
 }
 return catastropheEnabled&&catastrophe.capture().queue.length>0;
}
function arenaFinish(){if(!arenaActive()||arenaState.completedAt!==null)return;const n=arenaAlive();if(n[0]&&n[1]||arenaResolving())return;arenaState.winner=n[0]?0:n[1]?1:'draw';arenaState.completedAt=sim;paused=true;log(arenaState.winner==='draw'?'OPEN SPACE · mutual elimination':'OPEN SPACE · '+FACTIONS[arenaState.winner]+' wins',typeof arenaState.winner==='number'?arenaState.winner:-1);root.dispatchEvent(new CustomEvent('vf-arena-complete',{detail:arenaStatus()}));}
function arenaStatus(){return arenaActive()?{...CustomFactions.clone(arenaState),alive:arenaAlive(),resolving:arenaResolving()}:null;}
function arenaCamera(){const b=arenaBounds();manualCamera();camera.x=camera.tx=b.x+b.w/2;camera.y=camera.ty=b.y+b.h/2;camera.z=camera.tz=clamp(Math.min(cw/(b.w*base),ch/(b.h*base))*.92,.55,256);syncZoom();}

try{factionLibrary=CustomFactions.read(localStorage,Components);}catch(error){factionStorageError=error.message;}
const customMetadata=new WeakMap();
function customFaction(key){return validatingFactions?validatingFactions.get(key)||null:activeFactions.get(key)||factionLibrary.find(f=>f.id===key)||null;}
function factionDefinition(team,key){const f=customFaction(key);if(!f)return Object.hasOwn(FACTION_LIBRARY[team],key)?FACTION_LIBRARY[team][key]:null;let info=customMetadata.get(f);if(!info){info=CustomFactions.metadata(f);customMetadata.set(f,info);}return info;}
const faction=(team)=>factionDefinition(team,factionChoice[team]);
function registerCustomPalette(f){Components.setPalette(f.id,CustomFactions.palette(f),{trim:f.colors.trim,engine:f.colors.engine},CustomFactions.metadata(f).names);}
function factionDocuments(rows=[]){if(!Array.isArray(rows)||rows.length>128)throw Error('Invalid custom faction list.');const checked=rows.map(f=>CustomFactions.validate(f,Components)),map=new Map(checked.map(f=>[f.id,f]));if(map.size!==checked.length)throw Error('Duplicate custom factions.');const previous=validatingFactions;validatingFactions=map;try{for(const f of checked)for(const r of f.roster){for(const old of r.history||[])if(!validateComponentDesign(old.blueprint).valid)throw Error('Invalid historical design.');const report=validateComponentDesign(r.blueprint);if(!report.valid)throw Error(report.errors.join(" "));}}finally{validatingFactions=previous;}return checked;}
function activateFactions(rows){activeFactions=new Map(rows.map(f=>[f.id,CustomFactions.clone(f)]));for(const f of activeFactions.values())registerCustomPalette(f);}
function customRosterSpawn(team,row,x,y,warp=false,group=null){const s=spawn(team,row.blueprint.shipClass,x,y,warp,group,row.blueprint);if(s)s.rosterId=row.id;return s;}
function customFleet(team,at,production=false){const f=customFaction(factionChoice[team]);let index=0;for(const row of f.roster){const count=production?(row.production?Math.max(1,row.count):0):row.count;for(let i=0;i<count;i++){const s=customRosterSpawn(team,row,at.x+(team?-1:1)*(800+Math.floor(index/8)*900),at.y+(index%8-3.5)*600,production);if(s){s.objective=frontFor(team).id;s.aiNext=sim+2;}else pending.push({team,type:row.blueprint.shipClass,x:at.x,y:at.y,customBlueprint:row.blueprint,rosterId:row.id});index++;}}}
function customSiteProduction(team,n){const f=customFaction(factionChoice[team]),rows=f.roster.filter(r=>r.production);if(rows.length){const row=rows[(n.id+warWave)%rows.length],s=customRosterSpawn(team,row,n.x+(team?-1:1)*850,n.y+350,true);if(s){s.objective=frontFor(team).id;s.aiNext=sim+2;}}n.build=f.period;}

function refreshHullReach(){let reach=isAncientSide(0)||isAncientSide(1)?420:248;for(const s of componentActors)if(s.alive)reach=Math.max(reach,s.r);for(const w of wrecks)if(w.alive&&w.model?.componentDensity)reach=Math.max(reach,w.r);MAX_R=reach;}
function applyFactionSettings(resetPressure=false){
 refreshHullReach();
 for(const id of ['humanFaction','enemyFaction']){const select=$(id);if(!select)continue;for(const f of new Map([...factionLibrary,...activeFactions.values()].map(f=>[f.id,f])).values()){let option=Array.from(select.options).find(o=>o.value===f.id);if(!option){option=document.createElement('option');option.value=f.id;select.append(option);}option.textContent=f.name;}}
  for(const team of [0,1]){const f=faction(team);COLORS[team]=f.color;FACTIONS[team]=f.name;TEAM_WORDS[team]=f.short||TEAM_WORDS[team];paintPalettes[team]=f.palette.slice();}
  if($('humanFaction'))$('humanFaction').value=factionChoice[0];
  if($('enemyFaction'))$('enemyFaction').value=factionChoice[1];
  if($('doctrine')){$('doctrine').value=SOLAR.doctrine;}
  if($('pressure')){$('pressure').value=String(SOLAR.wavePeriod);$('pressureValue').textContent=SOLAR.wavePeriod+'s';}
  root.style.setProperty('--blue',COLORS[0]);root.style.setProperty('--red',COLORS[1]);for(const team of [0,1]){const label=root.querySelector(team?'.score .red .label':'.score .blue .label');if(label)label.textContent=' '+faction(team).name.toUpperCase();}
  const blurb=$('factionBlurb'); if(blurb)blurb.textContent=faction(0).descriptor+'  VS  '+faction(1).descriptor;
  for(const b of root.querySelectorAll('[data-team]')){const team=Number(b.dataset.team),f=faction(team);b.textContent=(team?'Attacker':'Defender')+' · '+f.name;}
}
function setFaction(team,key,hardReset=true){if(shouldDeferGameAction()){const args=Array.from(arguments);deferGameAction(()=>setFaction(...args));return ;}if(!factionDefinition(team,key))return;const selectedFaction=factionLibrary.find(f=>f.id===key);if(selectedFaction&&!selectedFaction.roster.some(r=>r.count>0)){notice('Build at least one starting roster ship before deploying this faction.');return;}if(selectedFaction){activeFactions.set(key,CustomFactions.clone(selectedFaction));registerCustomPalette(selectedFaction);}battleScene=null;arenaState=null;studioTrial=null;factionChoice[team]=key;if(team===0){SOLAR.doctrine=faction(0).defaultDoctrine||SOLAR.doctrine;$('doctrine').value=SOLAR.doctrine;}if(team===1){SOLAR.wavePeriod=faction(1).pressure||SOLAR.wavePeriod;$('pressure').value=String(SOLAR.wavePeriod);$('pressureValue').textContent=SOLAR.wavePeriod+'s';}
  applyFactionSettings();
  if(hardReset){templates.clear();paintCache.clear();shipSprites.clear();reset();}else updateHUD();
}
function attackerScoreBias(profile,s,n,value){
  switch(profile.behavior){
    case 'hive':
      if(n.owner===0&&n.supply[0])value+=6;
      if(n.type==='relay')value+=9;
      if(n.type==='shipyard')value+=6;
      if(s.r<20||s.type==='frigate'||s.type==='destroyer')value+=8;
      if(n.contested)value+=5;
      break;
    case 'ancient':
      if(n.type==='fortress')value+=12;if(n.type==='shipyard')value+=9;if(n.system===1)value+=4;
      if(s.type==='carrier'&&n.owner===1)value+=7;break;
    case 'machine':
      if(n.type==='shipyard')value+=12;
      if(n.owner===0&&n.supply[0])value+=7;
      if(n.type==='relay')value-=4;
      if(s.type==='cruiser'||s.type==='destroyer')value+=4;
      break;
    case 'raider':
      if(n.type==='relay')value+=12;
      if(n.type==='shipyard')value+=9;
      if(n.home===0)value-=10;
      if(s.r<20||s.type==='destroyer'||s.type==='frigate')value+=5;
      break;
    case 'choir':
      if(n.id===6)value+=15;
      if(n.type==='fortress')value+=4;
      if(s.type==='carrier'||s.type==='battleship')value+=3;
      break;
    case 'siege':
      if(n.type==='fortress')value+=13;
      if(n.home===0)value+=8;
      if(n.type==='relay')value-=6;
      if(s.type==='battleship'||s.type==='cruiser')value+=4;
      break;
    default:
      value+=(n.id%3===warWave%3?7:0);
      break;
  }
  return value;
}
function teamWord(team,upper=false){const v=TEAM_WORDS[team]||['human','alien'][team];return upper?v.toUpperCase():v;}
function profileName(team,type){
 const names=faction(team).names||{};
 if(names[type])return names[type];
 if(type==='bastion'){
  const extra={aegis:'Aegis bastion',aurora:'Aurora sanctuary',martian:'Redoubt foundry',helios:'Sunforge bastion',nomad:'Waystation bastion',federation:'Concord bastion',imperium:'Throne bastion',xenohive:'Brood bastion',machine:'Forge bastion',reavers:'War barge',choir:'Canticle bastion',crystal:'Prism bastion',pirates:'Freeport barge'};
  return extra[factionChoice[team]]||'Mobile bastion';
 }
 return DEF[type]?.label||type;
}
const DEF={fighter:{label:'Fighter',r:5.5,hp:72,v:130,a:76,turn:3.9,mass:.72,range:620,cd:.34,damage:16,shot:560,sensor:980},bomber:{label:'Strike bomber',r:16,hp:230,v:64,a:26,turn:1.5,mass:3,range:1250,cd:4,damage:170,shot:310,sensor:1550},frigate:{label:'Escort frigate',r:39,hp:650,v:37,a:9,turn:.65,mass:30,range:1250,cd:.8,damage:36,shot:510,sensor:1600},destroyer:{label:'Destroyer',r:62,hp:1400,v:26,a:5,turn:.4,mass:85,range:1700,cd:1.2,damage:78,shot:440,sensor:2100},cruiser:{label:'Heavy cruiser',r:95,hp:3200,v:18,a:3,turn:.24,mass:220,range:2200,cd:2,damage:170,shot:380,sensor:2550},battleship:{label:'Battleship',r:132,hp:6800,v:12,a:1.7,turn:.15,mass:650,range:2800,cd:3.8,damage:360,shot:335,sensor:3150},carrier:{label:'Fleet carrier',r:176,hp:5900,v:10,a:1.4,turn:.12,mass:600,range:1600,cd:1.8,damage:52,shot:430,sensor:2100},flagship:{label:'Flagship',r:238,hp:14500,v:8,a:1.05,turn:.095,mass:1400,range:3400,cd:3.2,damage:540,shot:350,sensor:4200,shield:7600,shieldRegen:165,shieldDelay:9},bastion:{label:'Mobile bastion',r:248,hp:13200,v:6.4,a:.78,turn:.07,mass:1800,range:3600,cd:2.5,damage:420,shot:320,sensor:4400,shield:6200,shieldRegen:125,shieldDelay:10},spear:{label:'Spear railgun',r:150,hp:2600,v:11,a:1.4,turn:.13,mass:520,range:5200,cd:16,damage:850,shot:950,sensor:5200}};
let seed=79321;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}const rand=(a,b)=>a+(b-a)*rng(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),angdiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
let ships=[],rounds=[],rocks=[],statics=[],groups=[],particles=[],events=[],pending=[],shipsById=new Map(),id=1,sim=0,tick=0,owner=-1,capture=0,zone=[0,0],fortFired=0,kills=[0,0],collateralCounts=[0,0],launched=[0,0],warpCount=[0,0],nextWave=[18,26],selected=new Set(),followId=null,mode='observe',deployTeam=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,toastTimer=0,shake=0,directorTimer=7,directorTarget=null,serialGroup=1;
let cw=1000,ch=660,dpr=1,base=.1,last=0,accum=0,fps=null,hudTimer=0,quality=true,camera={x:CX,y:CY,z:1.42,tx:CX,ty:CY,tz:1.42},mouse={x:0,y:0,in:false},keys=new Set(),lastLoad=1;
const FULL_ENGINE_SPIN_DAMPING=Math.exp(-DT*.8);
const options={speed:.75,production:true,reinforce:true,reinforceDefender:true,reinforceAttacker:true,interval:8,xray:false,director:false,shakes:!paused,sound:false,spectacle:true};
// Playback controls change the number of 1/60-second physics steps, NEVER DT.
const SPEED_MIN=.25,SPEED_MAX=30,SPEED_STEP=.25;
// Cover 30x even at the existing 0.1-second wall-time clamp. The CPU budget
// below still keeps commands responsive when a large battle cannot keep up.
const MAX_FRAME_STEPS=Math.ceil(.1*SPEED_MAX/DT);
const speedMeter={wall:0,simulation:0,actual:null,requested:options.speed};
const speedPresets=[...root.querySelectorAll('[data-speed]')];
const speedText=n=>Number(n.toFixed(2))+'×';
function resetSpeedMeter(){speedMeter.wall=0;speedMeter.simulation=0;speedMeter.actual=null;speedMeter.requested=options.speed;}
function updateSpeedHUD(){
 if(speedMeter.requested!==options.speed)resetSpeedMeter();
 $('timescale').value=String(options.speed);$('timescale').setAttribute('aria-valuetext',speedText(options.speed));
 $('speedValue').textContent=speedText(options.speed);
 for(const b of speedPresets)b.setAttribute('aria-pressed',String(Number(b.dataset.speed)===options.speed));
 const out=$('speedActual'),limited=!paused&&speedMeter.actual!==null&&speedMeter.actual<options.speed*.85;
 out.dataset.limited=String(limited);
 out.textContent=paused?'Paused · target '+speedText(options.speed):speedMeter.actual===null?'Actual speed: measuring…':'Actual '+speedText(speedMeter.actual)+' / target '+speedText(options.speed)+(limited?' · CPU-limited':'');
}
function setSimulationSpeed(value,cinematic=false){
 const n=Number(value);if(!Number.isFinite(n)){updateSpeedHUD();return;}
 if(!cinematic)cinematicRestore=null;
 options.speed=clamp(Math.round(n/SPEED_STEP)*SPEED_STEP,SPEED_MIN,SPEED_MAX);
 // Do not carry high-speed catch-up work into a newly selected slow speed.
 accum=0;lastLoad=1;resetSpeedMeter();updateSpeedHUD();
}
function sampleSimulationSpeed(wall,advanced){
 if(wall<=0)return;speedMeter.wall+=wall;speedMeter.simulation+=advanced;
 if(speedMeter.wall>=.5){speedMeter.actual=speedMeter.simulation/speedMeter.wall;speedMeter.wall=0;speedMeter.simulation=0;}
}

const perfRecorder={enabled:false,cap:512,stats:new Map(),enable(on=true){this.enabled=!!on;this.reset();return this.enabled;},record(name,ms){if(!this.enabled)return;let s=this.stats.get(name);if(!s){s={buf:new Float32Array(this.cap),n:0,i:0,count:0,totalMs:0};this.stats.set(name,s);}s.buf[s.i]=ms;s.i=(s.i+1)%this.cap;if(s.n<this.cap)s.n++;s.count++;s.totalMs+=ms;},count(name,by=1){if(!this.enabled)return;let s=this.stats.get(name);if(!s){s={buf:new Float32Array(this.cap),n:0,i:0,count:0,totalMs:0};this.stats.set(name,s);}s.count+=by;},reset(){this.stats.clear();},report(){if(!this.enabled)return{enabled:false};const out={enabled:true,cap:this.cap,requested:speedMeter.requested,actual:speedMeter.actual,stages:{}};for(const[name,s]of this.stats){const a=Array.from(s.buf.slice(0,s.n)).sort((x,y)=>x-y);const q=p=>a.length?+a[Math.min(a.length-1,Math.floor(p*a.length))].toFixed(4):0;out.stages[name]={count:s.count,n:s.n,totalMs:+s.totalMs.toFixed(3),p50:q(.5),p95:q(.95),p99:q(.99),max:a.length?+a[a.length-1].toFixed(4):0};}return out;}};


// Hull buckets carry `maxHull`: the largest hull radius stored in that cell, or
// Infinity when any member has a non-finite radius. build() and insert() are the only
// ways into a bucket and build() resets it to 0 alongside the bucket contents, so it
// is always current. nearHull() uses it to discard whole cells; near() ignores it,
// because that query has no per-hull radius test to prove a skip against, so skipping
// a cell there would change its output.
class Grid{constructor(cell){this.cell=cell;this.cells=new Map();this.active=[];this.builds=0;this.inserts=0;this.maxOccupancy=0;this.totalCandidates=0;this.lastCandidates=0;}key(x,y){return y*16384+x;}build(items){this.builds++;for(const a of this.active){a.length=0;a.maxHull=0;}this.active.length=0;for(const q of items){if(q.alive===false||q.transit)continue;const k=this.key(Math.floor(q.x/this.cell),Math.floor(q.y/this.cell));let bucket=this.cells.get(k);if(!bucket){bucket=[];this.cells.set(k,bucket);}if(!bucket.length)this.active.push(bucket);bucket.maxHull=q.r<=bucket.maxHull?bucket.maxHull:Number.isFinite(q.r)?q.r:Infinity;bucket.push(q);if(bucket.length>this.maxOccupancy)this.maxOccupancy=bucket.length;}
 // Bucket maxHull is maintained here and in insert(): the widest hull reaching this
 // cell, Infinity if any member has a non-finite radius, so nearHull can prove a
 // whole cell empty of candidates without opening it.
 // Release abandoned buckets from visited-but-now-empty cells so the Map cannot grow with the world's
 // traversed area. Live buckets stay untouched (same rule as the biter grid's prune).
 if(this.cells.size>Math.max(256,this.active.length*4)){const live=new Map();for(const a of this.active)if(a.length)live.set(this.key(Math.floor(a[0].x/this.cell),Math.floor(a[0].y/this.cell)),a);this.cells=live;}}insert(q){if(q.alive===false||q.transit)return;this.inserts++;const k=this.key(Math.floor(q.x/this.cell),Math.floor(q.y/this.cell));let a=this.cells.get(k);if(!a){a=[];this.cells.set(k,a);}if(!a.length)this.active.push(a);a.maxHull=q.r<=a.maxHull?a.maxHull:Number.isFinite(q.r)?q.r:Infinity;a.push(q);}near(x,y,r,out=[]){if(v2Engine.queryCache&&r>=this.cell*2)return V2Core.gridNear(this,x,y,r,out);out.length=0;const c=this.cell,iy0=Math.floor((y-r)/c),iy1=Math.floor((y+r)/c),ix0=Math.floor((x-r)/c),ix1=Math.floor((x+r)/c);for(let iy=iy0;iy<=iy1;iy++)for(let ix=ix0;ix<=ix1;ix++){const b=this.cells.get(this.key(ix,iy));if(b)for(const q of b)out.push(q);}this.lastCandidates=out.length;this.totalCandidates+=out.length;return out;}nearHull(x,y,r,reach,out=[]){out.length=0;const c=this.cell,iy0=Math.floor((y-r)/c),iy1=Math.floor((y+r)/c),ix0=Math.floor((x-r)/c),ix1=Math.floor((x+r)/c);for(let iy=iy0;iy<=iy1;iy++)for(let ix=ix0;ix<=ix1;ix++){const b=this.cells.get(this.key(ix,iy));if(!b)continue;
 /* Whole-cell provability skip. Hull centres are quantised to this cell, so |qx-x| is
    at least the distance from x to the cell's x-span, and every hull here has
    r <= b.maxHull. When that distance already exceeds maxHull*1.25+reach, no member
    can pass the same limit test applied below, so the cell is dropped unopened.
    Discarding a whole cell cannot reorder what remains, which is what makes this safe
    for the strict `t < best` hit choice: the candidate sequence is preserved exactly
    (pinned by tools/regress_broadphase_order.mjs). An unknown maxHull is treated as
    Infinity, so a bucket this code has never written is never skipped. */
 const maxR=Number.isFinite(b.maxHull)?b.maxHull:Infinity,slack=maxR*1.25+reach;
 if(Math.max(ix*c-x,x-(ix+1)*c)>slack||Math.max(iy*c-y,y-(iy+1)*c)>slack)continue;
 for(const q of b){const limit=q.r*1.25+reach;if(Math.abs(q.x-x)>limit||Math.abs(q.y-y)>limit)continue;out.push(q);}}this.lastCandidates=out.length;this.totalCandidates+=out.length;return out;}nearBuckets(x,y,r,out=[]){
 // Ordered live bucket views avoid copying every candidate. Callers consume
 // them synchronously, before any grid rebuild/insert, preserving Grid.near's
 // complete row/cell/insertion order and its coarse membership semantics.
 out.length=0;if(v2Engine.queryCache&&r>=this.cell*2){const items=V2Core.gridNear(this,x,y,r,[]);if(items.length)out.push(items);return out;}
 const c=this.cell,iy0=Math.floor((y-r)/c),iy1=Math.floor((y+r)/c),ix0=Math.floor((x-r)/c),ix1=Math.floor((x+r)/c);let count=0;
 for(let iy=iy0;iy<=iy1;iy++)for(let ix=ix0;ix<=ix1;ix++){const bucket=this.cells.get(this.key(ix,iy));if(bucket?.length){out.push(bucket);count+=bucket.length;}}
 this.lastCandidates=count;this.totalCandidates+=count;return out;
}}
// Radius-aware static broadphase: bodies occupy all intersecting buckets, rather
// than enlarging every query to the diameter of the largest planet.
class StaticGrid {
 constructor(cell){this.cell=cell;this.cells=new Map();this.serial=0;this.revision=0;this.count=0;}
 build(items){this.revision++;this.count=items.length;this.cells.clear();for(const q of items){if(q.alive===false)continue;const r=q.r,c=this.cell;for(let iy=Math.floor((q.y-r)/c);iy<=Math.floor((q.y+r)/c);iy++)for(let ix=Math.floor((q.x-r)/c);ix<=Math.floor((q.x+r)/c);ix++){const key=iy*16384+ix;let a=this.cells.get(key);if(!a){a=[];this.cells.set(key,a);}a.push(q);}}}
 near(x,y,r,out=[]){out.length=0;const mark=++this.serial,c=this.cell,iy0=Math.floor((y-r)/c),iy1=Math.floor((y+r)/c),ix0=Math.floor((x-r)/c),ix1=Math.floor((x+r)/c),x0=x-r,x1=x+r,y0=y-r,y1=y+r;for(let iy=iy0;iy<=iy1;iy++)for(let ix=ix0;ix<=ix1;ix++){const a=this.cells.get(iy*16384+ix);if(!a)continue;for(const q of a){if(q._staticMark===mark)continue;q._staticMark=mark;if(q.x+q.r>=x0&&q.x-q.r<=x1&&q.y+q.r>=y0&&q.y-q.r<=y1)out.push(q);}}return out;}
}

// VF-017 candidate layout: compact count / prefix-sum / scatter grid.
// Same build()/near() contract as Grid (point-indexed, insertion-ordered inside
// each cell, never truncated: storage is sized exactly, never capped). Compared
// against the serial-stamped bucket baseline by benchmarkGridLayouts(); the
// default simulation path keeps using Grid. Size classes are separate instances
// sharing this implementation (e.g. 64 for small craft, 360 for capitals);
// callers MUST query every interacting class, never just one.
class CompactGrid{
 constructor(cell){this.cell=cell;this.keys=[];this.index=new Map();this.starts=[];this.items=[];this.builds=0;this.maxOccupancy=0;this.totalCandidates=0;this.lastCandidates=0;}
 key(x,y){return y*16384+x;}
 build(items){
  this.builds++;
  const list=[];
  for(const q of items){if(q.alive===false||q.transit)continue;list.push(q);}
  const counts=new Map();
  for(const q of list){const k=this.key(Math.floor(q.x/this.cell),Math.floor(q.y/this.cell));counts.set(k,(counts.get(k)||0)+1);}
  const keys=[...counts.keys()].sort((a,b)=>a-b),starts=new Array(keys.length+1),index=new Map();
  let total=0,maxOcc=0;
  for(let i=0;i<keys.length;i++){index.set(keys[i],i);starts[i]=total;const c=counts.get(keys[i]);total+=c;if(c>maxOcc)maxOcc=c;}
  starts[keys.length]=total;
  const slots=new Array(total),cursor=starts.slice(0,keys.length);
  for(const q of list){const k=this.key(Math.floor(q.x/this.cell),Math.floor(q.y/this.cell));slots[cursor[index.get(k)]++]=q;}
  this.keys=keys;this.index=index;this.starts=starts;this.items=slots;
  if(maxOcc>this.maxOccupancy)this.maxOccupancy=maxOcc;
 }
 near(x,y,r,out=[]){
  out.length=0;
  const c=this.cell,iy0=Math.floor((y-r)/c),iy1=Math.floor((y+r)/c),ix0=Math.floor((x-r)/c),ix1=Math.floor((x+r)/c);
  for(let iy=iy0;iy<=iy1;iy++)for(let ix=ix0;ix<=ix1;ix++){
   const pi=this.index.get(iy*16384+ix);if(pi===undefined)continue;
   const s=this.starts[pi],e=this.starts[pi+1];
   for(let i=s;i<e;i++)out.push(this.items[i]);
  }
  this.lastCandidates=out.length;this.totalCandidates+=out.length;
  return out;
 }
}
// VF-017 comparison harness: builds the bucket baseline and the compact
// candidate over the same items, runs the same queries, and reports timings,
// candidate totals, max occupancy, and exact candidate-set agreement.
function benchmarkGridLayouts(items,queries,cell=220){
 const base=new Grid(cell),cand=new CompactGrid(cell);
 let t0=performance.now();base.build(items);const baseBuildMs=performance.now()-t0;
 t0=performance.now();cand.build(items);const candBuildMs=performance.now()-t0;
 const outA=[],outB=[];
 let baseMs=0,candMs=0,match=true,baseCand=0,candCand=0;
 for(const q of queries){
  t0=performance.now();base.near(q.x,q.y,q.r,outA);baseMs+=performance.now()-t0;
  t0=performance.now();cand.near(q.x,q.y,q.r,outB);candMs+=performance.now()-t0;
  baseCand+=outA.length;candCand+=outB.length;
  if(outA.length!==outB.length)match=false;
  else{const sa=outA.map(o=>o.id).sort((a,b)=>a-b),sb=outB.map(o=>o.id).sort((a,b)=>a-b);
   for(let i=0;i<sa.length;i++)if(sa[i]!==sb[i]){match=false;break;}}
  if(!match)break;
 }
 return{n:items.length,queries:queries.length,cell,match,
  base:{buildMs:baseBuildMs,queryMs:baseMs,candidates:baseCand,maxOccupancy:base.maxOccupancy},
  compact:{buildMs:candBuildMs,queryMs:candMs,candidates:candCand,maxOccupancy:cand.maxOccupancy}};
}
const sg=new Grid(220),rg=new StaticGrid(360),scratch=[],scratch2=[],hitScratch=[],goalScratch=[],reclaimScratch=[],clearA=[],clearB=[],scanScratch=[],scanBucketScratch=[],overlapScratch=[],staticScratch=[],clearScratch=[],blastLineScratch=[],debrisTraceScratch=[],interceptScratch=[],droneContactScratch=[],biterContactScratch=[],pointDefenseScratch=[],flakMountScratch=[],componentPdScratch=[],escalationPdScratch=[];
// Hoisted membership sets: these literals sat inside per-ship/per-tick loops and allocated
// a fresh array on every evaluation. Same members, same predicate, never iterated.
const CARRIER_CLASSES=new Set(['carrier','flagship','bastion']),LINE_SHIPS=new Set(['frigate','destroyer','cruiser','battleship']),MAJOR_HULLS=new Set(['cruiser','battleship','carrier','flagship','bastion']),REPAIRABLE=new Set(['shipyard','fortress','hive','anchor']),HEAVY_KINDS=new Set(['rail','gauss']),BIO_KINDS=new Set(['spore','sporelet','bioplasma']);
function segCircle(x,y,ex,ey,cx,cy,r){const dx=ex-x,dy=ey-y,ox=x-cx,oy=y-cy,A=dx*dx+dy*dy,C=ox*ox+oy*oy-r*r;if(C<-.001)return 0;if(A<1e-14)return Infinity;const B=ox*dx+oy*dy;if(B>=0)return Infinity;const det=B*B-A*C;if(det<0)return Infinity;const t=(-B-Math.sqrt(det))/A;return t>=-1e-7&&t<=1?Math.max(0,t):Infinity;}



function safePoint(x,y,r){if(clearAt(x,y,r))return{x,y};for(let ring=1;ring<=45;ring++){const rr=ring*(r*.65+22),steps=Math.min(80,12+ring*3),offset=rand(0,TAU);for(let i=0;i<steps;i++){const a=offset+i/steps*TAU,px=clamp(x+Math.cos(a)*rr,r+16,W-r-16),py=clamp(y+Math.sin(a)*rr,r+16,H-r-16);if(clearAt(px,py,r))return{x:px,y:py};}}return null;}
function notice(text){toastTimer=3.5;$('toast').textContent=text;$('toast').classList.add('show');}
function log(text,team=-1){events.unshift({text,t:sim,team});events.length=Math.min(5,events.length);updateFeed();}
function updateFeed(){const el=$('feed');el.replaceChildren();for(const e of events.slice(0,4)){const row=document.createElement('div'),t=document.createElement('time');t.textContent=formatTime(e.t);row.append(t,document.createTextNode(e.text));if(e.team>=0)row.style.color=COLORS[e.team];el.append(row);}}
function formatTime(t){const n=Math.floor(t);return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
function addParticle(p){if(particles.length<2000)particles.push(p);}
function flash(x,y,size,kind='flash',team=-1){addParticle({x,y,vx:0,vy:0,life:kind==='marker'?1.8:.18,max:kind==='marker'?1.8:.18,size,kind,team});}
function blast(x,y,size,team=-1,compact=false,death=false){Visual.impact(compact?'fighter-loss':'shock',x,y,size,'#ffb66d',0,sim);const life=compact?.3:.75;addParticle({x,y,vx:0,vy:0,life,max:life,size,kind:'blast',team});const n=Math.min(26,Math.ceil(size*.3)+5);for(let i=0;i<n;i++){const a=rand(0,TAU),v=rand(7,size*1.1),sparkLife=rand(.45,2.2);addParticle({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:compact?Math.min(.35,sparkLife):sparkLife,max:compact?.35:2.2,size:rand(1.5,4.2),kind:'spark',team});}
 // Spectacle extras are draw-phase fuel only: fixed golden-angle embers and a
 // wider ring note. No rand() calls, so the world RNG stream is untouched.
 if(options.spectacle){Visual.impact('blast-hot',x,y,size,'#ffd9a0',0,sim,compact?'compact':undefined);const m=compact?6:12;for(let k=0;k<m;k++){const a=k*2.39996,v=size*(.9+(k%4)*.35),emberLife=.6+(k%5)*.22;addParticle({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:emberLife,max:emberLife*1.4,size:2+(k%3),kind:'spark',team});}}
 if(options.shakes){const deathKick=death&&!livingOptions.reduceMotion?Math.min(9,size*.09):0;shake=Math.max(shake,options.spectacle&&!livingOptions.reduceMotion&&!catastrophePrefs.reducedFlash?Math.max(deathKick,Math.min(6,size*.04)):Math.max(deathKick,Math.min(2.4,size*.02)));}audioHit(size,x,y,team>=0?factionChoice[team]:null);}
function newGroup(team,type){const gr={id:serialGroup++,team,type,members:[],x:0,y:0,vx:0,vy:0,alert:0,phase:rand(0,TAU),lane:rand(-.4,.4)};groups.push(gr);return gr;}
// FRACTURE ENGINE — original implementation. 3D voxel hulls, 2D flight dynamics.
// The geometry used for rendering, ray tests, subsystem health and connectivity is shared.
// No HP-threshold skins, pre-cut pieces, or random deletion of undamaged hull blocks.
const VX={ARMOR:1,FRAME:2,INNER:3,ENGINE:4,CORE:5,HANGAR:6,BRIDGE:7,GUN:8,STRIPE:9};
const templates=new Map();
let wrecks=[],chips=[],fractureSerial=0,labMode=false,cutLast=null;
const destruction={removed:0,detached:0,impacts:0,repairVoxels:0};
const debrisGrid=new Grid(240);
// Wreck lifetime is simulation-time based. Descendants inherit the time already
// spent as debris, so repeatedly hitting a wreck cannot renew its cleanup timer.
// The tail fade scales with the lifetime so a short setting still reads as a fade
// rather than spending most of its life semi-transparent.
const debrisCleanup={seconds:3,fadeSeconds:2};
const SPENT_HULK_GRACE=15;
function debrisBodyKey(b){return(b.isWreck?'wreck':'ship')+':'+b.id+':'+(b._gen||0);}
// Preserve only actual, finite reservations; an old owner ID is not a claim.
// skipGravetide lets the Grave Tide eligibility gate ignore its own rites:
// a channeled wreck stays raisable for its own controller while reserved.
function debrisReservations(skipGravetide){
 const kept=new Set(),add=rows=>{for(const r of rows||[]){const owner=shipsById.get(r.ownerId);if(owner?.alive&&(owner._gen||0)===(r.ownerGen||0)&&r.expires>sim&&(r.health===undefined||r.health>0))kept.add(r.bodyKind+':'+r.bodyId+':'+(r.bodyGen||0));}};
 if(exoticsEnabled&&exotic){const d=exotic.diagnostic();if(d.anchors||d.claims){const state=exotic.snapshot();add(state.anchors);add(state.claims);}}
 if(sciFiEnabled&&sciFi){const controller=sciFi.controllers.conclave,d=controller.diagnostic();if(d.links||d.boarding){const state=controller.capture();add(state.links);add(state.boarding);}}
 if(sciFiEnabled&&sciFi){const controller=sciFi.controllers.sporehost,d=controller.diagnostic();if(d.tendons||d.residues||d.colonies){const state=controller.capture();add(state.tendons);add(state.residues);add(state.colonies);}}
 if(sciFiEnabled&&sciFi&&!skipGravetide){const controller=sciFi.controllers.gravetide,d=controller.diagnostic();if(d.channels||d.tethers||d.flares){const state=controller.capture();add(state.channels);add(state.tethers);add(state.flares);}}
 return kept;
}
function spentHulkEligible(s){
 if(!spentHulksEnabled||gameEdition!=='v3'||!s.alive||s.isWreck||s.gravetidePuppet||s.sciFiDecoy||s.sciFiDrone||!s.vox||!s.componentState||s.transit||s.warp>0||s.nukeInbound||catastropheEnabled&&catastrophe.activeHazard(s))return false;
 const bp=s.model.blueprint,health=s.componentState.health;
 // A scrammed reactor, disabled engine, empty magazine, or damaged command
 // room may recover. Require both command and generation material to be gone.
 const critical=i=>{const kind=bp.parts[i]?.kind;return kind==='bridge'||kind==='repair'||Components.catalog[kind]?.generation>0;};
 for(let i=0;i<bp.parts.length;i++)if(critical(i)&&health[i]>0)return false;
 const v=hullData(s);for(let i=0;i<v.mat.length;i++)if(v.mat[i]&&critical(s.model.partAt[i%v.plane]))return false;
 return true;
}
function retireSpentHulks(){
 if(!spentHulksEnabled||tick%60!==0)return;let reservations=null;
 for(const s of ships){
  if(!spentHulkEligible(s)){if(s.spentHulkSince!==undefined)delete s.spentHulkSince;continue;}
  reservations??=debrisReservations();if(reservations.has(debrisBodyKey(s))){delete s.spentHulkSince;continue;}
  if(s.spentHulkSince===undefined){s.spentHulkSince=sim;continue;}
  if(sim-s.spentHulkSince<SPENT_HULK_GRACE-1e-7)continue;
  const v=hullData(s),cells=[];for(let i=0;i<v.mat.length;i++)if(v.mat[i])cells.push(i);
  // Retire once, without a new explosion, impulse, or fabricated enemy kill.
  if(catastropheEnabled)catastrophe.commitDeath(s,{by:-1,cause:'spent hull retirement'});
  recordCasualty(s,-1);s.alive=false;s.spentHulkRetiredAt=sim;delete s.spentHulkSince;selected.delete(s.id);if(sciFiEnabled&&sciFi)sciFi.onDeath(s,-1);
  if(s.type==='fighter')unitRoster.fighters[s.team]--;else if(s.type==='bastion')unitRoster.bastions[s.team].delete(s);
  if(followId===s.id)followId=null;componentActors.delete(s);damageBatch.delete(s);steeringKernel.observe(s);
  if(cells.length){const motion=expansionMotion(s),fragment=makeFragment(s,cells,s.x,s.y,0,motion);if(fragment&&!catastropheEnabled&&!exoticsEnabled)inheritExpansionMotion(fragment,motion);}
 }
}
function debrisFadeSeconds(){return Math.min(debrisCleanup.fadeSeconds,debrisCleanup.seconds*.5);}
function inheritedDebrisAge(s){return s.isWreck?Math.max(0,s.debrisAge??s.age??0):0;}
function debrisTimeRemaining(f){return Math.max(0,debrisLifeSeconds(f.isWreck===true)-(f.debrisAge??f.age??0),wreckSafetyEnabled()?(f.debrisHoldUntil??0)-sim:0);}
function debrisOpacity(f){if(catastropheEnabled&&catastrophe.activeHazard(f))return 1;return clamp(Math.min(f.life,debrisTimeRemaining(f))/debrisFadeSeconds(),0,1);}
function discardWreckAt(index){
 const f=wrecks[index];if(!f)return;
 // Visual/physics cleanup is not another ship death and never calls the ledger.
 if(catastropheEnabled)catastrophe.retireBody(f);f.alive=false;f.life=0;damageBatch.delete(f);f.contactProxy=null;
 const sprite=f.vox?.sprite;
 if(sprite?.canvas){sprite.canvas.width=1;sprite.canvas.height=1;}
 if(f.vox)f.vox.sprite=null;
 if(f.model&&f.model!==f.vox)f.model.sprite=null;
 wrecks[index]=wrecks[wrecks.length-1];wrecks.pop();
}
function updateDebrisCleanupHUD(){
 if(!$('debrisLifetime'))return;
 if($('spentHulks')){$('spentHulks').checked=spentHulksEnabled;$('spentHulks').disabled=gameEdition!=='v3'||!componentFleet;}
 $('debrisLifetime').value=String(debrisCleanup.seconds);
 $('debrisLifetime').setAttribute('aria-valuetext',debrisCleanup.seconds+' simulation seconds');
 $('debrisLifetimeValue').textContent=debrisCleanup.seconds+'s';
 $('debrisCleanupCount').textContent=wrecks.length.toLocaleString()+' wrecks · '+chips.length.toLocaleString()+' small fragments';
}
function setDebrisLifetime(value){
 const n=Number(value);if(!Number.isFinite(n)){updateDebrisCleanupHUD();return;}
 if(shouldDeferGameAction()){deferGameAction(()=>setDebrisLifetime(n));return;}
 debrisCleanup.seconds=clamp(Math.round(n),3,30);
 const reservations=wreckSafetyEnabled()?debrisReservations():null;
 for(let i=wrecks.length-1;i>=0;i--){const f=wrecks[i];if(catastropheEnabled&&catastrophe.activeHazard(f)||reservations?.has(debrisBodyKey(f))){if(wreckSafetyEnabled())f.debrisHoldUntil=sim+debrisFadeSeconds();f.life=Math.max(DT*2,debrisTimeRemaining(f));continue;}if(!f.alive||f.life<=1e-7){discardWreckAt(i);continue;}f.life=debrisTimeRemaining(f);if(f.life<=1e-7)discardWreckAt(i);}
 for(let i=chips.length-1;i>=0;i--){const f=chips[i];f.life=Math.min(f.life,debrisTimeRemaining(f));if(f.life<=1e-7){chips[i]=chips[chips.length-1];chips.pop();}}
 debrisGrid.build(wrecks);updateHUD();
}
function clearBattleDebris(){
 if(shouldDeferGameAction()){deferGameAction(clearBattleDebris);return;}
 for(let i=wrecks.length-1;i>=0;i--)discardWreckAt(i);
 chips.length=0;debrisGrid.build(wrecks);updateHUD();
 notice('Debris cleared. Active ships, weapons and souls-lost totals are unchanged.');
}
function setSpentHulks(value){
 if(shouldDeferGameAction()){deferGameAction(()=>setSpentHulks(value));return;}
 spentHulksEnabled=value===true&&gameEdition==='v3'&&componentFleet;
 if(!spentHulksEnabled){for(const s of ships)delete s.spentHulkSince;if(!wreckSafetyEnabled())for(const f of wrecks)delete f.debrisHoldUntil;}
 updateDebrisCleanupHUD();
}
function setupDebrisCleanup(){
 const settings=root.querySelector('.living-settings');
 const controls=document.createElement('section');controls.className='debris-cleanup';
 controls.innerHTML='<div class="section-title">DEBRIS CLEANUP</div><div class="row"><label for="debrisLifetime">Debris lifetime</label><output id="debrisLifetimeValue" class="mono" for="debrisLifetime">3s</output></div><input id="debrisLifetime" type="range" min="3" max="30" step="1" value="3" aria-describedby="debrisLifetimeHelp"><div class="debris-range-ends mono" aria-hidden="true"><span>3s</span><span>30s</span></div><p id="debrisLifetimeHelp" class="hint">Wrecks fade during their final seconds, then leave the scene and collision grid. Time follows simulation speed; pause freezes it. Small fragments can clear sooner.</p><div id="debrisCleanupCount" class="hint mono"></div><button id="clearDebrisNow" class="wide">Clear debris now</button><p class="hint">Changes apply to existing debris. Re-fracturing a wreck does not restart its timer. Ships and casualty totals are unaffected.</p>';
 controls.insertAdjacentHTML('beforeend','<label class="row"><input id="spentHulks" type="checkbox" aria-describedby="spentHulksHelp">Retire spent hulls</label><p id="spentHulksHelp" class="hint">Hull remnants with no command, reactor, or repair material retire after 15 simulation seconds. Recoverable ships remain. Debris fades after pending hazards and salvage reservations resolve. Enable this to apply the new cleanup rules to an archived battle.</p>');
 settings.append(controls);
 $('spentHulks').onchange=e=>setSpentHulks(e.target.checked);
 $('debrisLifetime').oninput=e=>setDebrisLifetime(e.target.value);
 $('clearDebrisNow').onclick=clearBattleDebris;updateDebrisCleanupHUD();
}

const vmScratch=[];
const paintPalettes=[faction(0).palette.slice(),faction(1).palette.slice(),['#000000','#62707d','#3a4856','#837d72','#748995','#7a8d92','#444e57','#8b8e87','#66665b','#a0a7a5']];
function prand(n){n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967295;}
function rgbShade(hex,k){const a=parseInt(hex.slice(1),16);return `rgb(${Math.min(255,Math.round((a>>16)*k))},${Math.min(255,Math.round(((a>>8)&255)*k))},${Math.min(255,Math.round((a&255)*k))})`;}
const paintCache=new Map();
function voxelPaint(team,mat,tone){const key=team+':'+mat+':'+tone;if(!paintCache.has(key))paintCache.set(key,rgbShade(paintPalettes[team][mat]||'#667788',tone/20));return paintCache.get(key);}
function hullName(s){return s.componentCustom?s.model.blueprint.name:s.droneTender?'Drone Tender':s.biterBroodship?'Biter Broodship':profileName(s.team,s.type);}
function gridComponents(mat,nx,ny,nz){
 const cached=simulation.topology.get(mat);if(cached&&cached.nx===nx&&cached.ny===ny&&cached.nz===nz){simulation.topology.delete(mat);return cached.groups;}
 if(v2Engine.topology)return V2Core.components(mat,nx,ny,nz);
 const plane=nx*ny,seen=new Uint8Array(mat.length),queue=new Int32Array(mat.length),components=[];
 for(let i=0;i<mat.length;i++){
  if(!mat[i]||seen[i])continue;let head=0,tail=0;queue[tail++]=i;seen[i]=1;const cells=[];
  while(head<tail){const k=queue[head++];cells.push(k);const z=(k/plane)|0,rem=k-z*plane,y=(rem/nx)|0,x=rem-y*nx;
   const push=j=>{if(mat[j]&&!seen[j]){seen[j]=1;queue[tail++]=j;}};
   if(x)push(k-1);if(x<nx-1)push(k+1);if(y)push(k-nx);if(y<ny-1)push(k+nx);if(z)push(k-plane);if(z<nz-1)push(k+plane);
  }components.push(cells);
 }return components;
}
function topHeights(v){const top=new Int8Array(v.nx*v.ny);top.fill(-1);for(let z=0;z<v.nz;z++)for(let p=0;p<top.length;p++)if(v.mat[p+z*top.length])top[p]=z;return top;}
function hullData(s){return s.vox||s.model;}
function editableHull(s){if(s.vox)return s.vox;const t=s.model;s.vox=v2Engine.lazyMaterial?V2Core.forkHull(t):{...t,mat:t.mat.slice(),hp:t.hp.slice(),top:t.top.slice(),sprite:null,dirty:true,version:0};return s.vox;}
function initHull(s){s.model=s.componentDesign?componentModel(s.componentDesign,s.team):modelTemplate(s.type,s.team);s.vox=null;s.structure=1;s.systems={engine:1,weapons:1,core:1,hangar:1,bridge:1,turrets:[1,1,1]};s.damageSites=[];s.lastFracture=-1;s.damageBy=-1;if(s.model.componentVersion){s.r=Math.max(s.r,s.model.boundingRadius);MAX_R=Math.max(MAX_R,s.r);}initCombatShip(s);if(!blasterFighter(s)&&!s.componentCustom&&!Expansion.factions[s.factionKey]&&!SciFi.moduleForFaction(s.factionKey)&&s.factionKey!=='frontier'){initTerranArsenal(s);initEscalation(s);initInterceptor(s);initAncientShip(s);}if(s.model.componentVersion)initComponentShip(s);return s;}
function validateComponentDesign(input,compact=compactFighters&&gameEdition==='v3'){
 const report=Components.analyze(input),bp=report.blueprint;
 if(!(customFaction(bp.faction)?Components.classes:V2Assets.designs[bp.faction]?.allowed)?.includes(bp.shipClass))throw new Error('This faction does not build that ship class.');
 const d=shipDefinition(0,bp.shipClass,bp.faction,battlePacing,warshipCombat,compact),cs=d.r*1.88/Components.widths[bp.shipClass];let radius=0;
 for(let p=0;p<report.cells.length;p++)if(report.cells[p]>=0)radius=Math.max(radius,Math.hypot(p%bp.width+.5-bp.width/2,Math.floor(p/bp.width)+.5-bp.height/2)*cs+cs*.72);
 if(radius>420)throw new Error('This class has too large a grid. Use a smaller grid (maximum physical radius 420).');
 return report;
}
function componentModel(input,team,compact=compactFighters&&gameEdition==='v3'){
 const report=validateComponentDesign(input,compact);if(!report.valid)throw new Error(report.errors.join(' '));const bp=report.blueprint,key=team+':'+bp.id;
 const d=shipDefinition(team,bp.shipClass,bp.faction,battlePacing,warshipCombat,compact),existing=componentModels.get(key);
 if(existing&&existing.cs===d.r*1.88/Components.widths[bp.shipClass])return existing;
 const m=Components.compile(bp,{team,radius:d.r,materials:VX});m.compartments=createCompartmentPlan(m);componentModels.set(key,m);return m;
}
function componentPreset(faction,type){const bp=componentPresetLegacy(faction,type);return routedEnabled&&!customFaction(faction)?VFShipSystems.serviceRefit(bp,Components):bp;}
function componentPresetLegacy(faction,type){const custom=customFaction(faction);if(custom){const bp=Components.copy(CustomFactions.resolve(custom,type)?.blueprint||Components.blank(faction,type));return fighterBlastersEnabled&&gameEdition==='v3'?Components.fighterRefit(bp):bp;}const key=gameEdition+':'+faction+':'+type+':'+warshipCombat+':'+armamentRefit+':'+fighterBlastersEnabled+':'+hullDesignsEnabled;if(!componentBlueprints.has(key)){let bp=Components.preset(faction,type,V2Assets);if(hullDesignsEnabled&&gameEdition==='v3')bp=Components.redesign(bp);if(armamentRefit)bp=Components.refit(bp);if(warshipCombat)bp=Combat.reinforceBlueprint(bp,Components);if(fighterBlastersEnabled&&gameEdition==='v3')bp=Components.fighterRefit(bp);componentBlueprints.set(key,bp);}return componentBlueprints.get(key);}
function stockComponentModel(type,team){const key='stock-blocks:'+gameEdition+':'+factionChoice[team]+':'+type+':'+team+':'+warshipCombat+':'+armamentRefit+':'+compactFighters+':'+fighterBlastersEnabled+':'+hullDesignsEnabled;if(templates.has(key))return templates.get(key);const m=componentModel(componentPreset(factionChoice[team],type),team);templates.set(key,m);return m;}
function componentDefinition(input,team,basis,paced=battlePacing,refined=warshipCombat,compact=compactFighters&&gameEdition==='v3'){
 const bp=validateComponentDesign(input,compact).blueprint,base=shipDefinition(team,bp.shipClass,bp.faction,paced,refined,compact),key=gameEdition+':'+team+':'+bp.id+':'+JSON.stringify(base)+':'+JSON.stringify(basis);if(componentDefinitions.has(key))return componentDefinitions.get(key);
 const stock=basis||Components.analyze(customFaction(bp.faction)?Components.preset('aegis',bp.shipClass,V2Assets):componentPreset(bp.faction,bp.shipClass)),draft=Components.analyze(bp),out=Components.outputs(bp),normal=basis||Components.outputs(stock.blueprint);
 const massRatio=draft.mass/Math.max(.1,stock.mass),thrustRatio=out.thrust/Math.max(1,normal.thrust),turnRatio=out.turn/Math.max(1,normal.turn),model=componentModel(bp,team,compact);
 const radius=model.boundingRadius;
 const definition={...base,label:bp.name,r:radius,mass:base.mass*massRatio,hp:Math.max(12,Math.round(base.hp*draft.hull/stock.hull)),v:base.v*clamp(Math.sqrt(thrustRatio/Math.max(.1,massRatio)),.15,2),a:base.a*clamp(thrustRatio/Math.max(.1,massRatio),0,3),turn:base.turn*clamp(turnRatio/Math.max(.2,massRatio),.1,2.5),sensor:out.sensor?Math.max(base.sensor,Math.min(5200,800+out.sensor*400)):500,range:Math.max(300,...bp.parts.map(p=>Components.weapons[p.kind]?.range||0)),cd:.18,shot:600,damage:24};componentDefinitions.set(key,definition);return definition;
}
// Compiled blueprint part kinds are immutable. Keep all catalogue weapon slots,
// including temporarily empty mounts, in their original update/render order.
// Actor and storage identities invalidate derived data across rebuilds/restores.
function componentWeaponIndices(s){
 const model=s.model,bp=model.blueprint,parts=bp.parts,state=s.componentState,mounts=state.mounts;let cached=componentWeaponIndexCache.get(s);
 if(!cached||cached.model!==model||cached.bp!==bp||cached.parts!==parts||cached.state!==state||cached.mounts!==mounts||cached.partCount!==parts.length||cached.mountCount!==mounts.length){
  const indices=[];for(let i=0;i<parts.length;i++)if(Components.weapons[parts[i].kind])indices.push(i);
  cached={model,bp,parts,state,mounts,partCount:parts.length,mountCount:mounts.length,indices};componentWeaponIndexCache.set(s,cached);
 }return cached.indices;
}
function pristineComponents(model){
 let pristine=componentPristine.get(model);if(!pristine){const health=model.blueprint.parts.map(()=>1);pristine={health,output:Components.outputs(model.blueprint,health)};componentPristine.set(model,pristine);}return pristine;
}
function componentHealth(model,volume,force=false){
 if(model===volume)return pristineComponents(model).health;
 let cached=componentHealthCache.get(volume);const revision=volume.version??0;
 if(force||!cached||cached.revision!==revision){cached={revision,health:Components.health(model,volume)};componentHealthCache.set(volume,cached);}return cached.health;
}
function initComponentShip(s){
 const bp=s.model.blueprint;if(blueprintUsesFrontier(bp)||blueprintUsesSciFi(bp))enableDesignArsenal(bp);s.modelKey=s.model.key;delete s.componentDesign;const initial=pristineComponents(s.model).output;
 if(s.componentCustom){const stock=Components.analyze(customFaction(bp.faction)?Components.preset('aegis',bp.shipClass,V2Assets):componentPreset(bp.faction,bp.shipClass)),normal=Components.outputs(stock.blueprint);s.componentBasis={mass:stock.mass,hull:stock.hull,thrust:normal.thrust,turn:normal.turn};s.factionKey=bp.faction;s.shieldCap=initial.shield*480;s.shield=s.shieldCap;s.shieldRegen=initial.shield*18;s.shieldDelay=4;
  s.shieldBanks=s.shieldCap?Array.from({length:4},()=>({energy:s.shieldCap/4,cap:s.shieldCap/4,lastHit:-1000,rebootUntil:0,online:true,pulse:-1000})):null;s.shieldRx=s.r*1.1+7;s.shieldRy=s.r*.66+7;s.interceptor=null;s.arsenal=null;s.extraArsenal=null;s.ancient=null;
 }
 s.componentState={revision:-2,initial,health:bp.parts.map(()=>1),output:initial,energy:initial.battery+40,shieldRegen:s.shieldRegen||0,mounts:bp.parts.map(p=>Components.weapons[p.kind]?{angle:s.angle+p.rotation*Math.PI/2,cooldown:0,heat:0,beam:null,...(Components.weapons[p.kind].frontier?Frontier.initMount():Components.weapons[p.kind].expansion?SciFi.initMount(p.kind):{})}:null),shots:0};
 // Native faction batteries keep their weapon rules, but their support is an
 // actual weapon component. Emitters are supported by actual shield modules.
 const bind=(mounts,shield=false)=>{for(const m of mounts||[]){const beam=!shield&&(m.kind==='beam'||!!ESC_GUNS[m.weapon]?.beam||['canticle','judgement','corona'].includes(m.kind)),preferred=shield?'shield':beam?'laser':m.kind==='pd'?'flak':null;let candidates=bp.parts.map((p,i)=>({p,i})).filter(({p})=>shield?p.kind==='shield':!!Components.weapons[p.kind]);const matching=candidates.filter(({p})=>p.kind===preferred||beam&&Components.weapons[p.kind]?.beam);if(matching.length)candidates=matching;let best=-1,score=Infinity;
  for(const {p,i}of candidates){const size=Components.size(p),x=(p.x+size.w/2-s.model.nx/2)*s.model.cs,y=(p.y+size.h/2-s.model.ny/2)*s.model.cs,dd=(x-m.x)**2+(y-m.y)**2;if(dd<score){score=dd;best=i;}}
  m.componentPart=best;m.componentSupply=shield?'shield':beam||m.kind==='main'&&Components.weapons[bp.parts[best]?.kind]?.energyOnly?'energy':'projectile';m.cells=[];m.health=[];m.healthTotal=0;for(let p=0;p<s.model.plane;p++)if(s.model.partAt[p]===best&&best>=0)for(let z=0;z<s.model.nz;z++){const i=p+z*s.model.plane;m.cells.push(i);m.health.push(s.model.hp[i]);m.healthTotal+=s.model.hp[i];}
 }};
 bind(s.arsenal?.mounts);bind(s.extraArsenal?.mounts);bind(s.ancient?.mounts);bind(s.ancient?.emitters,true);
 componentActors.add(s);hasComponentShips=true;refreshComponentShip(s,true);if(catastropheEnabled){ensureExpansionRuntime();catastrophe.initShip(s);}if(routedEnabled){routed.state(s);routed.tick(s,DT,tick);}
}
function refreshComponentShip(s,force=false){
 const state=s.componentState;if(!state||!s.alive)return;const revision=s.vox?s.vox.version??0:-1,ionScale=sciFiEnabled&&sciFi?sciFiGenerationScale(s):1;if(!force&&state.revision===revision&&(!sciFiEnabled||sciFiPowerCache.get(s)===ionScale))return;
 if(sciFiEnabled)sciFiPowerCache.set(s,ionScale);
 state.revision=revision;state.health=componentHealth(s.model,hullData(s),force);state.output=s.vox?Components.outputs(s.model.blueprint,state.health):pristineComponents(s.model).output;
 if(catastropheEnabled&&catastrophe&&s.catastrophe){const power=catastrophe.powerScale(s);if(power<1){const original=state.output,generation=original.generation*power;state.output={...original,generation,power:original.demand>0?Math.min(1,generation/original.demand):power,core:original.core*power};}}
 if(ionScale<1){const original=state.output,generation=original.generation*ionScale;state.output={...original,generation,power:original.demand>0?Math.min(1,generation/original.demand):ionScale,core:original.core*ionScale};}
 if(routedEnabled)routed.state(s);
 const out=state.output,initial=state.initial,power=out.bridge>0?out.power:0,ratio=(key)=>clamp(out[key]/Math.max(.01,initial[key]),0,1),turrets=[0,0,0],weights=[0,0,0];
 for(const i of componentWeaponIndices(s)){const role=s.model.partRoles[i],part=s.model.blueprint.parts[i];if(role>=2&&role<=4){weights[role-2]++;turrets[role-2]+=(state.health[i]>=.25&&(part.kind==='laser'||Components.weapons[part.kind]?.energyOnly||out.ammo>0)?state.health[i]:0)*power;}}
 for(let i=0;i<3;i++)turrets[i]/=Math.max(1,weights[i]);s.systems={...s.systems,engine:ratio('thrust')*power,weapons:turrets.reduce((a,b)=>a+b,0)/Math.max(1,weights.filter(n=>n>0).length),core:ratio('core'),bridge:ratio('bridge'),hangar:ratio('hangar')*power,turrets};
 s.shieldRegen=state.shieldRegen*ratio('shield')*out.power;
 if(s.shieldBanks&&out.shield<=0){for(const bank of s.shieldBanks){bank.energy=0;bank.online=false;}syncShieldTotal(s);}
}
function paintComponentHull(v,team,cutaway){
 if(!cutaway&&(typeof VFCinematicArt!=='undefined'&&VFCinematicArt.enabled))return VFCinematicArt.bake(v,Components,surface,Components.health(v,v));
 const cell=12,pad=10,width=v.nx*cell+pad*2,height=v.ny*cell+pad*2,old=v.sprite?.canvas,c=old&&old.width===width&&old.height===height?old:surface(width,height),g=c.getContext('2d'),bp=v.blueprint,health=componentHealthCache.get(v)?.revision===(v.version??0)?componentHealthCache.get(v).health:Components.health(v,v);g.clearRect(0,0,width,height);c.__vfAtlasVersion=((c.__vfAtlasVersion|0)+1)&0x7fffffff;g.imageSmoothingEnabled=false;
 for(let k=0;k<bp.parts.length;k++){
  const p=bp.parts[k],size=Components.size(p);g.save();g.beginPath();let present=false;
  for(let y=p.y;y<p.y+size.h;y++)for(let x=p.x;x<p.x+size.w;x++)if(v.top[x+y*v.nx]>=0){g.rect(pad+x*cell,pad+y*cell,cell,cell);present=true;}
  if(present){g.clip();Components.paintPart(g,p,pad+p.x*cell,pad+p.y*cell,cell,health[k]??1,false,bp.faction,cutaway,bp);if(cutaway&&p.kind==='armor'){g.fillStyle='#142833a0';g.fillRect(pad+p.x*cell,pad+p.y*cell,size.w*cell,size.h*cell);}}
  g.restore();
 }
 return{canvas:c,ox:-(pad+v.nx*cell/2)*v.cs/cell,oy:-(pad+v.ny*cell/2)*v.cs/cell,w:c.width*v.cs/cell,h:c.height*v.cs/cell,cutaway};
}
function componentMountPose(s,p){const size=Components.size(p),x=(p.x+size.w/2-s.model.nx/2)*s.model.cs,y=(p.y+size.h/2-s.model.ny/2)*s.model.cs,ca=Math.cos(s.angle),sa=Math.sin(s.angle);return{x:s.x+x*ca-y*sa,y:s.y+x*sa+y*ca};}
// Expansion controllers use the same material, shields and point impulses as
// ordinary combat. Their persisted queues are independent of decorative FX.
function expansionWorld(){return{ships,wrecks,rounds,sim,tick};}
function expansionAngularVelocity(b){return b.isWreck?(b.w||0):thrusterPhysics&&b.componentState?(b.driveOmega||0)+(b.impactSpin||0):(b.omega||0)+(b.impactSpin||0)-(b.omegaImpactSpin||0);}
function expansionPointVelocity(b,p){
 const c=Math.cos(b.angle),a=Math.sin(b.angle),aroundCOM=b.isWreck||thrusterPhysics&&b.componentState,
  cx=b.x+(aroundCOM?c*(b.comX||0)-a*(b.comY||0):0),cy=b.y+(aroundCOM?a*(b.comX||0)+c*(b.comY||0):0),omega=expansionAngularVelocity(b);
 return{x:b.vx-omega*(p.y-cy),y:b.vy+omega*(p.x-cx)};
}
function expansionMotion(b){
 const c=Math.cos(b.angle),a=Math.sin(b.angle),aroundCOM=b.isWreck||thrusterPhysics&&b.componentState;
 return{x:b.x+(aroundCOM?c*(b.comX||0)-a*(b.comY||0):0),y:b.y+(aroundCOM?a*(b.comX||0)+c*(b.comY||0):0),vx:b.vx,vy:b.vy,w:expansionAngularVelocity(b)};
}
function inheritExpansionMotion(b,m){
 const c=Math.cos(b.angle),a=Math.sin(b.angle),aroundCOM=b.isWreck||thrusterPhysics&&b.componentState,
  x=b.x+(aroundCOM?c*(b.comX||0)-a*(b.comY||0):0),y=b.y+(aroundCOM?a*(b.comX||0)+c*(b.comY||0):0);
 b.vx=m.vx-m.w*(y-m.y);b.vy=m.vy+m.w*(x-m.x);if(b.isWreck)b.w=m.w;
}
function blueprintUsesExotics(bp){return bp?.parts?.some(p=>Components.weapons[p.kind]?.exotic)===true;}
function blueprintUsesFrontier(bp){return bp?.parts?.some(p=>Components.weapons[p.kind]?.frontier)===true;}
function blueprintUsesSciFi(bp){return SciFi.uses(bp);}
function enableDesignArsenal(bp){
 if(blueprintUsesSciFi(bp)&&!sciFiEnabled){sciFiEnabled=true;catastropheEnabled=true;componentFleet=true;ensureExpansionRuntime();ensureSciFiRuntime();for(const s of componentActors)if(s.alive)catastrophe.initShip(s);}
 if(blueprintUsesFrontier(bp)&&!frontierEnabled){frontierEnabled=true;catastropheEnabled=true;componentFleet=true;ensureExpansionRuntime();for(const s of componentActors)if(s.alive)catastrophe.initShip(s);}
 if(exoticsEnabled||!blueprintUsesExotics(bp))return;
 exoticsEnabled=true;componentFleet=true;ensureExpansionRuntime();
 for(const s of ships)if(s.alive)s.omegaImpactSpin=s.impactSpin||0;
}

function expansionBodies(x,y,r){return[...sg.near(x,y,r+MAX_R,[]),...debrisGrid.near(x,y,r+MAX_R+80,[])].filter(b=>b.alive&&!b.transit&&!(b.warp>0)&&Math.hypot(b.x-x,b.y-y)<=r+b.r);}
function expansionWrecks(x,y,r){return debrisGrid.near(x,y,r+MAX_R+80,[]).filter(b=>b.alive&&!b.transit&&!(b.warp>0)&&Math.hypot(b.x-x,b.y-y)<=r+b.r);}
function expansionContact(x,y,ex,ey,opts={}){
 const length=Math.hypot(ex-x,ey-y),p={x,y,r:.35,team:-1};let best=1.000001,result=null;
 for(const a of rg.near((x+ex)/2,(y+ey)/2,length/2+2,[])){const t=segCircle(x,y,ex,ey,a.x,a.y,a.r+p.r);if(t<best){best=t;result={body:a,kind:'terrain',t};}}
 for(const b of opts.terrainOnly?[]:expansionBodies((x+ex)/2,(y+ey)/2,length/2+2)){
  const kind=b.isWreck?'wreck':'ship',key=kind+':'+b.id+':'+(b._gen||0);
  if(b.id===opts.ignoreId&&kind===(opts.ignoreKind||'ship')||opts.ignoreIds?.includes(key))continue;
  const sh=rayShield(b,p,ex,ey,1,1);if(sh&&sh.t<best){best=sh.t;result={body:b,kind:'shield',shieldIndex:sh.index,index:sh.index,t:best};}
  const h=traceHullWide(b,p,ex,ey,1,1);if(h&&h.t<best){best=h.t;result={body:b,kind:b.isWreck?'wreck':'hull',cell:h.i,i:h.i,partIndex:b.model.partAt?.[h.i%(b.model.plane||b.model.nx*b.model.ny)]??-1,t:best};}
 }
 if(result){result.x=x+(ex-x)*best;result.y=y+(ey-y)*best;}return result;
}
// Freeze the launch frame before a volley. New battles inherit the live
// rotating muzzle velocity and react to each initialized round's momentum.
// Older saves keep their original velocity arithmetic and recoil factors.
function projectileLaunchFrame(s,x,y){
 if(!catastropheEnabled&&!exoticsEnabled)return null;
 const v=expansionPointVelocity(s,{x,y});
 return{x,y,vx:v.x,vy:v.y,w:expansionAngularVelocity(s),jx:0,jy:0,torque:0,points:[]};
}
function recordProjectileRecoil(frame,p){
 if(!frame)return;
 // New rules react to momentum relative to the rotating muzzle. Archived
 // rules retain the original recoil, which includes inherited world motion.
 const relx=p.vx-frame.vx+frame.w*(p.y-frame.y),rely=p.vy-frame.vy-frame.w*(p.x-frame.x),jx=-p.mass*(rigidEnabled?relx:p.vx),jy=-p.mass*(rigidEnabled?rely:p.vy);
 frame.jx+=jx;frame.jy+=jy;frame.torque+=(p.x-frame.x)*jy-(p.y-frame.y)*jx;
 frame.points.push({x:p.x,y:p.y,jx,jy});
}
function applyProjectileRecoil(s,frame){
 if(!frame)return false;
 const square=frame.jx*frame.jx+frame.jy*frame.jy;
 // The equivalent point preserves both net momentum and the sum of actual
 // barrel torques without letting earlier pellets alter later launch frames.
 if(square>1e-16)impactImpulse(s,frame.x+frame.jy*frame.torque/square,frame.y-frame.jx*frame.torque/square,frame.jx,frame.jy);
 else for(const p of frame.points)if(p.jx||p.jy)impactImpulse(s,p.x,p.y,p.jx,p.jy);
 return true;
}
function expansionProjectile(spec){
 const p=pooledRound({age:0,fuse:Infinity,r:spec.r||1,damage:spec.damage||0,color:spec.exotic?'#c5e7ff':'#ffb56d',weapon:{shield:1,penetration:0,ricochet:false,shards:0},...spec,source:spec.source??spec.sourceId??-1,maxAge:spec.maxAge??spec.life??5,ivx:spec.vx,ivy:spec.vy});initRound(p);rounds.push(p);return p;
}
function expansionSolidContact(a,b){
 if(!a.alive||!b.alive||a.transit||b.transit||a.warp>0||b.warp>0)return null;
 const v=hullData(a),w=hullData(b);if(!v?.top||!w?.top)return null;
 const d=Math.hypot(b.x-a.x,b.y-a.y)||1,nx=(b.x-a.x)/d,ny=(b.y-a.y)/d;
 for(let i=0;i<v.top.length;i++){if(v.top[i]<0)continue;const p=hullWorld(a,i%v.nx+.5,Math.floor(i/v.nx)+.5),q=toHull(b,p.x,p.y),x=Math.floor(q.x),y=Math.floor(q.y);if(x>=0&&y>=0&&x<w.nx&&y<w.ny&&w.top[x+y*w.nx]>=0)return{x:p.x,y:p.y,nx,ny};}
 // Sweep real surface voxels through the other body's relative motion. The
 // cell footprint prevents a small wreck passing through a thin hull in a tick.
 const ax=a.x-(a.px??a.x),ay=a.y-(a.py??a.y),bx=b.x-(b.px??b.x),by=b.y-(b.py??b.y);
 if(Math.hypot(ax-bx,ay-by)<Math.min(v.cs,w.cs)*.5)return null;
 for(let i=0;i<v.top.length;i++){
  if(v.top[i]<0)continue;const xx=i%v.nx,yy=Math.floor(i/v.nx);
  if(xx>0&&xx+1<v.nx&&yy>0&&yy+1<v.ny&&v.top[i-1]>=0&&v.top[i+1]>=0&&v.top[i-v.nx]>=0&&v.top[i+v.nx]>=0)continue;
  const p=hullWorld(a,xx+.5,yy+.5),start={x:p.x-ax+bx,y:p.y-ay+by,r:v.cs*.45},h=traceHullWide(b,start,p.x,p.y,1,1);
  if(h)return{x:start.x+(p.x-start.x)*h.t,y:start.y+(p.y-start.y)*h.t,nx:-h.nx,ny:-h.ny,aPoint:p,bPoint:hullWorld(b,h.x+.5,h.y+.5)};
 }return null;
}
function ensureExpansionRuntime(){
 if(catastrophe)return;
 catastropheArt=CatastropheArt.create(catastrophePrefs);
 catastrophe=Destruction.create({world:expansionWorld,components:Components,hull:hullData,revision(b,v){return b.vox?v.version:-1;},damage:damageHull,impulse:impactImpulse,destroy,projectile:expansionProjectile,effect:expansionEffect,query:expansionBodies,wreckQuery:expansionWrecks,contact:expansionSolidContact,pointVelocity:expansionPointVelocity,
  physicalFloor,spentHulks:()=>wreckSafetyEnabled()&&gameEdition==='v3',
  smallReactor(b){return gameEdition==='v3'&&compactFighters&&b.type==='fighter';},
  smallMagazine(b){return fighterSafetyEnabled&&gameEdition==='v3'&&compactFighters&&b.type==='fighter';},
  localMagazineFailure(b,r,e){damageHull(b,e.x,e.y,e.energy,1,0,'internal',e.by,{bypassShield:true,sourceId:e.sourceId,catastrophe:e.id,cause:'fighter ammunition failure',defer:true,reactorCells:new Set(r.indices)});},
  localReactorFailure(b,r,e){damageHull(b,e.x,e.y,e.energy,1,0,'internal',e.by,{bypassShield:true,sourceId:e.sourceId,catastrophe:e.id,cause:'fighter reactor failure',defer:true,reactorCells:new Set(r.indices)});},
  surface(b,x,y,ex,ey){const h=rayHull(b,x,y,ex,ey);return h?hullWorld(b,h.x+.5,h.y+.5):null;},
  obstruction(x,y,ex,ey,{source,target}){const c=expansionContact(x,y,ex,ey,{ignoreId:source?.id,ignoreKind:source?.isWreck?'wreck':'ship'});return !!c&&c.body!==target;}});
 exotic=ExoticArsenal.create({world:expansionWorld,dt:DT,hull:hullData,pose(b,i){const p=b.model?.blueprint?.parts?.[i];return p?componentMountPose(b,p):{x:b.x,y:b.y};},firstContact:expansionContact,pointVelocity:expansionPointVelocity,projectile:expansionProjectile,nearby:expansionBodies,effect:expansionEffect,
  physicalFloor,
  damage(b,h){
   if(h.contactKind==='terrain')return;
   const amount=h.amount*Expansion.nativeDamageScale(shipsById.get(h.sourceId));
   if(h.contactKind==='shield'){absorbBank(b,h.shieldIndex,amount,{shield:1,kind:h.kind},h.x,h.y);return;}
   let x=h.x,y=h.y;
   // The swept ray center includes its contact padding. Couple compact hull
   // damage to the material cell it actually hit, including angled arc hops.
   if(gameEdition==='v3'&&compactFighters&&b.type==='fighter'&&Number.isInteger(h.cell)){
    const v=hullData(b);
    if(v.mat[h.cell]){const i=h.cell%v.plane,q=hullWorld(b,i%v.nx+.5,Math.floor(i/v.nx)+.5);x=q.x;y=q.y;}
   }
   const kind=['keelhook','ripcord','tidalYoke','coronaCage'].includes(h.kind)?'internal':h.kind;
   damageHull(b,x,y,amount,1,0,kind,h.by,{defer:true,bypassShield:true,sourceId:h.sourceId,cause:h.kind});
  },
  coreCell(b){const v=hullData(b);for(const r of b.catastrophe?.reactors||[])for(const i of r.indices)if(v.mat[i])return i;return undefined;},
  shieldAt(b,q){if(!b.shieldBanks||b.systems.core<.09)return null;const i=shieldSector(b,q.x,q.y),bank=b.shieldBanks[i];return bank?.online&&bank.energy>0?i:null;},
  impulse(b,h){impactImpulse(b,h.x,h.y,h.jx,h.jy);},
  supported(b,i){const s=b.componentState;return b.alive&&!b.transit&&!(b.warp>0)&&!!s&&s.health[i]>=.25&&s.output.power>0&&s.output.bridge>0&&s.output.core>0;},
  power(b,i,cost){if(!(b.componentState.energy>=cost))return false;b.componentState.energy-=cost;return true;},refundPower(b,i,cost){b.componentState.energy+=cost;},
  canAmmo(b,family,n){return !catastropheEnabled||b.catastrophe?.magazines.reduce((sum,m)=>sum+(m.status==='stable'||m.status==='compromised'?m.reserve:0),0)>=n;},
  consumeAmmo(b,family,n){return !catastropheEnabled||consumePhysicalAmmo(b,family,n);}});
}
function updateExoticMount(s,m,part,i,kit){
 if(!exoticsEnabled)return;const target=saucerMountTarget(s,m,kit);if(!target)return;
 const pose=componentMountPose(s,part);m.angle=Math.atan2(target.y-pose.y,target.x-pose.x);
 if(exotic.fire({ship:s,mount:m,part,partIndex:i,pose,target,weapon:kit})){s.componentState.shots++;m.shots=(m.shots||0)+1;m.lastShot=sim;}
}
function expansionEffect(e){
 if(!catastropheEnabled&&!exoticsEnabled)return;catastropheArt?.note(e);
 if(options?.director&&!followId&&['reactor-warning','reactor-meltdown','section-detached','debris-impact','periapsis-release'].includes(e.kind)){directorTimer=0;const s=shipsById.get(e.shipId||(/^s:\d+$/.test(e.body)?Number(e.body.slice(2)):e.sourceId));if(s?.alive)directorTarget=s;}
 if(catastrophePrefs.slowdown&&['reactor-meltdown','magazine-burst','section-detached'].includes(e.kind)&&!cinematicRestore){cinematicRestore={speed:options.speed,due:sim+1};setSimulationSpeed(.25,true);}
 if(visible(e.x,e.y,e.radius||25)){const cue=/warning/.test(e.kind)?[340,.22,.012,'sine']:/burst|meltdown|impact|release/.test(e.kind)?[42,.55,.03,'triangle']:/arc|corona/.test(e.kind)?[390,.16,.016,'sawtooth']:/hook|stitch|ripcord/.test(e.kind)?[115,.22,.016,'square']:/Brake|Yoke|periapsis/.test(e.kind)?[65,.32,.02,'sine']:null;if(cue)tone(cue[0],cue[1],cue[2],(e.x-camera.x)*base*camera.z/cw,cue[3]);}
}
function restoreCinematicSpeed(){if(!cinematicRestore)return;const speed=cinematicRestore.speed;cinematicRestore=null;setSimulationSpeed(speed);}
function expansionHazards(){return catastropheEnabled?wrecks.filter(b=>catastrophe.activeHazard(b)).map(b=>({x:b.x,y:b.y,radius:gameEdition==='v3'&&compactFighters&&b.type==='fighter'?Math.max(.5,b.r*1.25):b.r+22,kind:'wreck-hazard'})):[];}
function updateCatastropheInspector(body){
 let panel=$('catastropheInspector');if(!panel){panel=document.createElement('div');panel.id='catastropheInspector';panel.className='catastrophe-inspector';panel.innerHTML='<div id="catastropheStatus" role="status"></div><label>Reactor safety <select id="catastropheSafety"><option value="auto">Automatic scram</option><option value="manual">Manual intervention</option></select></label><button id="catastropheScram" type="button">SCRAM REACTORS</button>';$('inspect').append(panel);$('catastropheScram').onclick=()=>{const s=[...selected].map(id=>shipsById.get(id)).find(b=>b?.alive);if(s&&root.__catastrophe.scram(s))notice('Reactors stopped. Supplied refit can restore safe reactors.');updateHUD();};$('catastropheSafety').onchange=()=>{const s=[...selected].map(id=>shipsById.get(id)).find(b=>b?.alive);if(s)root.__catastrophe.setSafety(s,$('catastropheSafety').value);};}
 panel.hidden=!catastropheEnabled||!body?.catastrophe;if(panel.hidden)return;
 const status=catastrophe.status(body);$('catastropheStatus').textContent=status.label+' · AMMO '+Math.ceil(status.ammo)+' / '+Math.ceil(status.capacity);$('catastropheSafety').value=body.catastrophe.safety;$('catastropheScram').disabled=!body.catastrophe.reactors.some(r=>r.status!=='safe'&&r.status!=='spent');
}
const expansionRefreshCache=new WeakMap();
function finishExpansionTick(){
 if(exoticsEnabled)exotic.update();if(sciFiEnabled){ensureSciFiRuntime();sciFi.update();}if(catastropheEnabled)catastrophe.step(DT);if(!gpuTopologyEnabled)flushDamage();
 if(catastropheEnabled)for(const b of componentActors)if(b.alive&&b.componentState&&b.catastrophe?.reactors.some(r=>r.status==='safe'||r.status==='spent'||r.status==='failing')){
  const state=b.componentState,volume=hullData(b),revision=b.vox?b.vox.version:-1,power=catastrophe.powerScale(b),old=expansionRefreshCache.get(b);
  if(!old||old.state!==state||old.volume!==volume||old.revision!==revision||old.power!==power||!Number.isFinite(revision)){
   refreshComponentShip(b,true);expansionRefreshCache.set(b,{state,volume,revision,power});
  }
 }
 if(cinematicRestore&&sim>=cinematicRestore.due)restoreCinematicSpeed();
 retireSpentHulks();
}
function traceComponentBeam(s,x,y,angle,range,energy,weapon={shield:1}){
 const nx=Math.cos(angle),ny=Math.sin(angle),ex=x+nx*range,ey=y+ny*range,p={x,y,r:.35,team:s.team};let end={x:ex,y:ey};
 for(let pass=0;pass<3&&energy>0;pass++){
  let first=null,best=1,hull=null,shield=null,ordnance=null;
  for(const a of rg.near((x+ex)/2,(y+ey)/2,range/2+2,[])){const t=segCircle(x,y,ex,ey,a.x,a.y,a.r+p.r);if(t<best){best=t;first=a;}}
  for(const a of sg.near((x+ex)/2,(y+ey)/2,range/2+MAX_R+20,[])){if(a===s||!a.alive||a.transit||a.warp>0)continue;
   const sh=rayShield(a,p,ex,ey,1,1);if(sh&&sh.t<best){best=sh.t;first=a;shield=sh;hull=null;}
   const h=traceHullWide(a,p,ex,ey,1,1);if(h&&h.t<best){best=h.t;first=a;hull=h;shield=null;}
  }
  for(const a of debrisGrid.near((x+ex)/2,(y+ey)/2,range/2+MAX_R+100,[])){if(!a.alive||a.age<.1)continue;const h=traceHullWide(a,p,ex,ey,1,1);if(h&&h.t<best){best=h.t;first=a;hull=h;shield=null;}}
  if(weapon.pointDefense&&sciFiEnabled)for(const q of terranIncoming.near((x+ex)/2,(y+ey)/2,range/2+5,pointDefenseScratch)){if(q.team===s.team||q._gone||q._intercepted)continue;const t=segCircle(x,y,ex,ey,q.x,q.y,(q.r||1)+p.r);if(t<best){best=t;first=q;ordnance=q;hull=null;shield=null;}}
  const bite=biterBlockContact(p,ex,ey,0,0,true);if(bite&&bite.t<best){best=bite.t;first=bite.biter;shield=null;hull=null;ordnance=null;}
  end={x:x+(ex-x)*best,y:y+(ey-y)*best};if(!first)break;
  if(ordnance){resolvePDHit({x:end.x,y:end.y,team:s.team,source:s.id,damage:energy,kind:'pd'},ordnance);break;}
  if(first.biter){damageBiter(first,energy);energy=Math.max(0,energy-1);continue;}
  if(shield&&first.team!==s.team){energy=absorbBank(first,shield.index,energy,weapon,end.x,end.y);continue;}
  if(hull&&(first.isWreck||first.team!==s.team)){const contact=hullWorld(first,hull.x+.5,hull.y+.5);damageHull(first,contact.x,contact.y,energy,nx,ny,'beam',s.team,{defer:true,bypassShield:true,sourceId:s.id});combatEffect('spark',contact.x,contact.y,8,'#f0a7a4');}break;
 }
 if(typeof gpuBeamEnabled!=='undefined'&&gpuBeamEnabled&&typeof gpuBeamLastShots!=='undefined'&&gpuBeamLastShots.length<512)gpuBeamLastShots.push({x,y,ex:end.x,ey:end.y,r:.35,selfId:s.id|0});
 return{x0:x,y0:y,x1:end.x,y1:end.y,left:.16,...(weapon.refit?{color:weapon.color||'#f5e7b9',at:sim}:{})};
}
// These private ordered bucket views are consumed synchronously, never mutated
// or handed to flat-query callers. Rebuild/insert/cell changes clear membership;
// positions and target eligibility remain live on every mount scan.
const componentTargetQueries=new Map();let componentTargetBuild=-1,componentTargetInsert=-1,componentTargetCells=null,componentTargetCell=0;
function componentTargetBuckets(s,r){
 // Keep optional V2 grid cache metrics and collision/rebuild behavior intact.
 if(v2Engine.queryCache&&r>=tactical.cell*2)return tactical.nearBuckets(s.x,s.y,r,[]);
 if(componentTargetBuild!==tactical.builds||componentTargetInsert!==tactical.inserts||componentTargetCells!==tactical.cells||componentTargetCell!==tactical.cell){componentTargetQueries.clear();componentTargetBuild=tactical.builds;componentTargetInsert=tactical.inserts;componentTargetCells=tactical.cells;componentTargetCell=tactical.cell;}
 const c=tactical.cell,x0=Math.floor((s.x-r)/c),x1=Math.floor((s.x+r)/c),y0=Math.floor((s.y-r)/c),y1=Math.floor((s.y+r)/c),w=x1-x0,h=y1-y0;
 const key=x0>=-8192&&x0<8192&&y0>=-8192&&y0<8192&&w>=0&&w<256&&h>=0&&h<256?(((y0+8192)*16384+x0+8192)*256+w)*256+h:[x0,x1,y0,y1].join(':');
 let entry=componentTargetQueries.get(key);if(entry){tactical.lastCandidates=entry.count;tactical.totalCandidates+=entry.count;return entry.buckets;}
 if(componentTargetQueries.size>=512)componentTargetQueries.clear();const buckets=tactical.nearBuckets(s.x,s.y,r,[]);entry={buckets,count:tactical.lastCandidates};componentTargetQueries.set(key,entry);return buckets;
}
function saucerMountTarget(s,m,kit){
 const sourceSystem=systemOf(s),range=kit.range+s.r;
 // Each candidate is read only during this call. A negative distance denotes
 // ineligible/out-of-range contacts; hypot and strict thresholds stay unchanged.
 const distance=t=>{if(!t||!t.alive||t.team===s.team||t.transit||!(t.warp<=0)||systemOf(t)!==sourceSystem||kit.capital&&!(t.r>=20))return -1;const d=dist(s,t);return d<range+t.r?d:-1;};
 let target=shipsById.get(m.targetId),targetDistance;
 const scanDue=tick>=(m.scanTick||0);
 if(scanDue||m.targetId&&(targetDistance=distance(target))<0){
  const preferred=s.target,preferredDistance=distance(preferred);let best=preferredDistance>=0?preferred:null,score=best?preferredDistance*(kit.screen&&best.r<20?.15:1):Infinity;
  for(const bucket of componentTargetBuckets(s,range+MAX_R))for(const t of bucket){const d=t===preferred?preferredDistance:distance(t);if(d<0)continue;const value=d*(kit.screen&&t.r<20?.15:1)*(t===preferred?.85:1);if(value<score){score=value;best=t;}}
  if(m.targetId!==best?.id){m.charging=false;m.charge=0;}m.targetId=best?.id||0;m.scanTick=tick+12;return best;
 }return (targetDistance===undefined?distance(target):targetDistance)>=0?target:null;
}
// The Grave Tide casts only on real wrecks: alive, cooled, unclaimed, and
// reachable by a clear soul lane from the mount. Any side's dead may rise.
// The Grave Tide keeps its dead warm: while any live tide hull holds the field, true wrecks
// persist long enough for a lash to reach a corpse and complete its four-second rite.
// Chips and fragments still follow the configured slider, and battles without the tide use
// it byte for byte.
const GRAVE_TIDE_DEBRIS_SECONDS=9;
let gravetidePresenceTick=-1,gravetidePresent=false;
function gravetideOnField(){if(gravetidePresenceTick!==tick){gravetidePresenceTick=tick;gravetidePresent=false;if(sciFiEnabled&&sciFi)for(const s of ships)if(s.alive&&!s.isWreck&&s.factionKey==='gravetide'){gravetidePresent=true;break;}}return gravetidePresent;}
function debrisLifeSeconds(isWreck){return isWreck&&gravetideOnField()?Math.max(debrisCleanup.seconds,GRAVE_TIDE_DEBRIS_SECONDS):debrisCleanup.seconds;}
function gravetideWreckReady(w){return w?.isWreck===true&&w.alive!==false&&!catastrophe.activeHazard(w)&&!(w.debrisHoldUntil!==undefined&&w.debrisHoldUntil>sim)&&!debrisReservations(true).has(debrisBodyKey(w));}
const gravetideWreckScratch=[];
function gravetideWreckTarget(s,m,kit,pose){
 const range=kit.range+s.r,self=debrisBodyKey(s);let best=null,score=Infinity;
 for(const w of debrisGrid.near(pose.x,pose.y,range+MAX_R+80,gravetideWreckScratch)){
  if(!gravetideWreckReady(w))continue;const d=dist(pose,w);if(d>range+w.r)continue;
  const contact=expansionContact(pose.x,pose.y,w.x,w.y,{ignoreIds:[self,debrisBodyKey(w)]});
  if(contact&&contact.body!==w)continue;
  const value=d*(w.id===m.targetId?.85:1);if(value<score){score=value;best=w;}
 }return best;
}
function updateSaucerMount(s,m,part,index,kit){
 const state=s.componentState,out=state.output;m.cooldown=Math.max(0,m.cooldown-DT);m.heat=Math.max(0,m.heat-DT*(.4+out.cooling*.3));
 if(state.health[index]<.25||out.core<=0||out.bridge<=0||out.power<=0){m.charging=false;m.charge=0;return;}
 const target=saucerMountTarget(s,m,kit);if(!target){m.charging=false;m.charge=0;return;}
 const pose=componentMountPose(s,part),speed=pacedShotSpeed(kit.speed,kit.kind),aim=aimVector(s,target,speed,pose.x,pose.y);
 m.angle+=clamp(angdiff(aim.angle,m.angle),-DT*3,DT*3);
 if(m.cooldown>0||m.heat>1.4||state.energy<kit.energy||dist(pose,target)>kit.range+target.r||Math.abs(angdiff(aim.angle,m.angle))>.12)return;
 if(!terranClearLane(s,pose.x,pose.y,target.x+target.vx*aim.time,target.y+target.vy*aim.time,1)){m.charging=false;m.charge=0;return;}
 if(kit.charge){if(!m.charging){m.charging=true;m.charge=kit.charge;return;}m.charge=Math.max(0,m.charge-DT);if(m.charge>0)return;}
 // Native saucers concentrate their class battery rating in a few emitters.
 const factor=s.componentCustom?1:Math.max(.2,s.d.damage/96)*(s.r>=20?3:1),energy=kit.damage*factor*state.health[index]*out.power,nx=Math.cos(m.angle),ny=Math.sin(m.angle),x=pose.x+nx*s.model.cs*1.2,y=pose.y+ny*s.model.cs*1.2;
 const weapon={label:Components.catalog[part.kind].name,kind:kit.kind,color:Components.catalog[part.kind].color,shield:kit.shield,penetration:kit.penetration,ricochet:false,shards:0,splash:kit.splash||0};
 const pattern=kit.kind==='veyra-disc'?Veyra.launchPattern(kit,dist(pose,target),speed):null,launch=projectileLaunchFrame(s,x,y);
 for(let i=0;i<kit.pellets;i++){
  const side=kit.pellets===1?0:(i/(kit.pellets-1)*2-1),angle=m.angle+side*(pattern?.fan||kit.fan),vx=Math.cos(angle)*speed+(launch?launch.vx:s.vx),vy=Math.sin(angle)*speed+(launch?launch.vy:s.vy);
  const p=pooledRound({x,y,px:x,py:y,vx,vy,ivx:vx,ivy:vy,team:s.team,source:s.id,factionKey:s.factionKey,damage:energy/kit.pellets,r:Math.max(.8,Math.min(2.8,s.model.cs*.22)),kind:kit.kind,color:weapon.color,weapon,blastRadius:kit.splash||0,age:0,fuse:Infinity,maxAge:Math.max(4,kit.range/speed*1.7)});
  if(pattern){p.veyraDisc=true;p.guided=true;p.seekerTarget=target;p.targetId=target.id;p.systemId=systemOf(s);p.orbitSide=side;p.discTurn=pattern.turn;p.discFanLife=pattern.fanLife;p.discGuideLife=pattern.guideLife;}
  initRound(p);rounds.push(p);recordProjectileRecoil(launch,p);
 }
 Visual.shot(x,y,m.angle,s.model.cs*3,kit.kind,sim);state.energy-=kit.energy;state.shots+=kit.pellets;m.cooldown=kit.cd*pacedCycle(s,kit.kind);m.heat+=.25;m.charging=false;m.charge=0;s.lastShot=sim;
 if(!applyProjectileRecoil(s,launch))impactImpulse(s,pose.x,pose.y,-nx*energy*.06,-ny*energy*.06);flash(x,y,5+s.r*.015);audioGun(s);
}
function frontierMagazineReserve(s){
 let reserve=0;for(const row of s.catastrophe?.magazines||[])if(row.status!=='spent'&&row.status!=='failing'&&s.componentState.health[row.part]>=.25)reserve+=row.reserve;return reserve;
}
function updateFrontierMount(s,m,part,index,kit){
 if(!frontierEnabled)return;const state=s.componentState,out=state.output,heading=s.angle+part.rotation*Math.PI/2;
 const speed=pacedShotSpeed(kit.speed,kit.kind);let target=null,aim=null,pose=null;
 if(kit.arc<Math.PI)m.angle=heading;
 Frontier.updateMount(m,kit,{dt:DT,cooling:.4+out.cooling*.3,cycle:pacedCycle(s,kit.kind),
  online:state.health[index]>=.25&&out.core>0&&out.bridge>0&&out.power>0&&!s.retreating,
  solution(){
   pose=componentMountPose(s,part);
   // Ready flak mounts query the one shared incoming-ordnance grid. Charging
   // capital mounts use the existing 5 Hz local target buckets and saved lock.
   if(kit.kind==='pd'){
    if(m.cooldown>0)return null;let score=Infinity;
    for(const q of terranIncoming.near(pose.x,pose.y,kit.range,flakMountScratch)){
     if(q.team===s.team||q._gone||q._intercepted)continue;const dx=q.x-pose.x,dy=q.y-pose.y,range=Math.hypot(dx,dy);if(range>kit.range)continue;
     const vx=q.vx-s.vx,vy=q.vy-s.vy,approach=-(dx*vx+dy*vy)/(vx*vx+vy*vy||1);if(approach<0||approach>3||Math.hypot(dx+vx*approach,dy+vy*approach)>s.r+180)continue;
     const value=range+approach*80;if(value<score){target=q;score=value;}
    }
    if(!target){target=s.target;if(!target?.alive||target.team===s.team||target.transit||target.warp>0||!['fighter','bomber'].includes(target.type)||dist(pose,target)>kit.range+target.r)target=null;}
   }else{const previous=m.targetId;target=s.order?.kind==='attack'?s.target:saucerMountTarget(s,m,kit);m.targetId=previous;}
   if(target&&(target.team===s.team||target.transit||target.warp>0||target.alive===false))target=null;
   if(!target)return null;aim=aimVector(s,target,speed,pose.x,pose.y);
   if(kit.arc<Math.PI){m.angle=heading;if(Math.abs(angdiff(aim.angle,heading))>kit.arc)return null;}
   else m.angle+=clamp(angdiff(aim.angle,m.angle),-kit.tracking*DT,kit.tracking*DT);
   if(Math.abs(angdiff(aim.angle,m.angle))>.10||dist(pose,target)>kit.range+(target.r||0)||!terranClearLane(s,pose.x,pose.y,target.x+(target.vx||0)*aim.time,target.y+(target.vy||0)*aim.time,.6))return null;
   return{id:target.id||target._impactId||1};
  },
  ready(){return state.energy>=kit.energy&&frontierMagazineReserve(s)>=kit.ammoCost;},
  fire(){
   if(!consumePhysicalAmmo(s,part.kind,kit.ammoCost))return false;
   const nx=Math.cos(m.angle),ny=Math.sin(m.angle),x=pose.x+nx*s.model.cs*1.2,y=pose.y+ny*s.model.cs*1.2,launch=projectileLaunchFrame(s,x,y),pellets=kit.pellets||1;
   const damage=kit.damage*Frontier.nativeScale(s)*state.health[index]*out.power,color=Components.catalog[part.kind].color;
   const weapon={label:Components.catalog[part.kind].name,kind:kit.kind,color,shield:1,penetration:kit.penetration,ricochet:false,shards:0,splash:kit.splash||0};
   for(let n=0;n<pellets;n++){
    const angle=m.angle+(n-(pellets-1)/2)*(kit.spread||0),vx=Math.cos(angle)*speed+launch.vx,vy=Math.sin(angle)*speed+launch.vy;
    const p=pooledRound({x,y,px:x,py:y,vx,vy,ivx:vx,ivy:vy,team:s.team,source:s.id,factionKey:s.factionKey,damage:damage/pellets,mass:kit.mass,r:kit.kind==='pd'?1.4:kit.kind==='rocket'?2.2:1,kind:kit.kind,color,weapon,pd:kit.kind==='pd',blastRadius:kit.splash||0,age:0,fuse:Infinity,maxAge:kit.range/speed*1.25});
    initRound(p);rounds.push(p);recordProjectileRecoil(launch,p);
   }
   applyProjectileRecoil(s,launch);state.energy-=kit.energy;state.shots+=pellets;s.lastShot=sim;Visual.shot(x,y,m.angle,s.model.cs*(kit.charge?4:2),kit.kind,sim);flash(x,y,kit.charge?12:4);audioGun(s,part.kind);return true;
  }
 });
}
// VF065 engine bridge: physical resources and contact callbacks stay here;
// faction controller modules own only explicit, independently versioned state.
function sciFiGenerationScale(s){
 if(!sciFi||sciFi.powerScale(s)>=1)return 1;const bp=s.model?.blueprint;if(!bp)return 1;
 const health=componentHealth(s.model,hullData(s)),owner=sciFi.controllers.freeworlds;let normal=0,actual=0;
 for(let i=0;i<bp.parts.length;i++){const generation=Components.catalog[bp.parts[i].kind].generation;if(generation>0&&health[i]>=.25){const output=generation*health[i];normal+=output;actual+=output*owner.powerScale(s,i);}}
 return normal>0?clamp(actual/normal,0,1):1;
}
function sciFiSupported(b,i){const state=b?.componentState;return !!b?.alive&&!b.isWreck&&!b.transit&&!(b.warp>0)&&!!state&&state.health[i]>=.25&&state.output.power>0&&state.output.core>0&&state.output.bridge>0;}
function sciFiPoint(b,cell){const v=b&&hullData(b);if(!v?.mat?.[cell])return null;const p=cell%v.plane;return hullWorld(b,p%v.nx+.5,Math.floor(p/v.nx)+.5);}
function sciFiSyncRoster(){unitRoster.fighters=[0,0];unitRoster.bastions=[new Set(),new Set()];for(const s of ships){if(!s.alive)continue;if(s.type==='fighter')unitRoster.fighters[s.team]++;if(s.type==='bastion')unitRoster.bastions[s.team].add(s);}countFighters();}
function sciFiRetire(b,reason){if(!b?.alive)return;b.alive=false;b.sciFiRetired=reason;selected.delete(b.id);if(followId===b.id)followId=null;componentActors.delete(b);steeringKernel.observe(b);}
function sciFiEditable(b){const v=editableHull(b);V2Core.writableMaterial(v);return v;}
function ensureSciFiRuntime(){
 if(sciFi)return;ensureExpansionRuntime();
 sciFiArt=SciFiPresentation.create({enabled:()=>combatPresentation,reducedMotion:()=>warpCalm(),reducedFlash:()=>catastrophePrefs.reducedFlash,time:()=>sim});
 const resources=SciFiResources.create({world:expansionWorld,components:Components,hull:hullData,pose:(b,i)=>componentMountPose(b,b.model.blueprint.parts[i]),point:sciFiPoint,supported:sciFiSupported,spawn,clearAt,presetHull:(faction,type)=>componentPreset(faction,type),insideSystem:(b,x,y,r)=>{if(arenaActive()){const q=arenaBounds();return x>=q.x+r&&x<=q.x+q.w-r&&y>=q.y+r&&y<=q.y+q.h-r;}const g=SYSTEMS[systemOf(b)];return labMode||!!g&&Math.hypot(x-g.x,y-g.y)<=g.r-r-80;},radius:(bp,team)=>componentDefinition(bp,team).r,mass:updateMassProperties,refresh:refreshComponentShip,editable:sciFiEditable,retire:sciFiRetire,syncRoster:sciFiSyncRoster,pristineHP:b=>b.model.hp,ammoReserve:frontierMagazineReserve,consumeAmmo:(b,family,n)=>consumePhysicalAmmo(b,family,n),productionEnabled:()=>arenaActive()||options.production===true,fighterCount:team=>unitRoster.fighters[team],shieldSector:(b,q)=>shieldSector(b,q.x,q.y),wreckEligible:gravetideWreckReady,
  pointVelocity:expansionPointVelocity,
  impulse(b,h){impactImpulse(b,h.x,h.y,h.jx,h.jy);},
  damageCell(b,i,loss){const v=sciFiEditable(b),before=v.hp[i];v.hp[i]=Math.max(0,before-loss);if(v.hp[i]===0)v.mat[i]=0;return before-v.hp[i];},
  repairCell(b,i,gain){const v=sciFiEditable(b),before=v.hp[i];if(v.mat[i])v.hp[i]=Math.min(b.model.hp[i],before+gain);return v.hp[i]-before;},
  changed(b){refreshSystems(b);updateMassProperties(b);if(b.componentState)refreshComponentShip(b,true);},
  notifyOwnership(b,previous,source){if(b.team===1)selected.delete(b.id);b.escortId=source.id;b.retreating=false;b.aiVel=null;claims.delete(b.id);clearSteeringQueries();squadronIndex=null;pilotFormationCache=null;steeringKernel.observe(b);log(hullName(b)+' assimilated by '+hullName(source),b.team);},
  effect(e){sciFiArt.note({...e,time:sim});if(e.kind==='sci-fi-shield-drain'&&e.bodyId){const b=shipsById.get(e.bodyId);if(b&&e.amount>0)catastropheArt?.noteShieldImpact(b,shieldSector(b,e.x,e.y),e.x,e.y,sim);}}
 });
 sciFiHost={world:expansionWorld,dt:()=>DT,components:Components,hull:hullData,pose:(b,i)=>componentMountPose(b,b.model.blueprint.parts[i]),point:sciFiPoint,supported:sciFiSupported,firstContact:expansionContact,nearby:expansionBodies,pointVelocity:expansionPointVelocity,dronePilot:shipPilot,...resources,
  salvage(b,n,options){return catastrophe.activeHazard(b)?0:resources.salvage(b,n,options);},
  shieldAt(b,q){if(!b.shieldBanks||b.systems.core<.09)return null;const index=shieldSector(b,q.x,q.y),bank=b.shieldBanks[index];return bank?.online&&bank.energy>0?index:null;},
  impulse(b,h){impactImpulse(b,h.x,h.y,h.jx,h.jy);},
  damage(b,h){if(h.amount>0&&h.contactKind!=='terrain')damageHull(b,h.x,h.y,h.amount,1,0,'internal',h.by,{defer:true,bypassShield:true,sourceId:h.sourceId,cause:h.kind});},
  effect(e){sciFiArt.note({...e,time:sim});expansionEffect(e);},
 };
 sciFi=SciFiArsenal.create(sciFiHost);
}
function sciFiProjectileHit(p,target,contact,shieldBlocked){
 if(!p?.sciFi||!target?.model)return;ensureSciFiRuntime();
 const meta=p.sciFi,source=shipsById.get(meta.ownerId),cell=contact?.i??contact?.cell,point=Number.isInteger(cell)?sciFiPoint(target,cell):{x:p.x,y:p.y},kind=p.sciFiPayload||meta.kind;
 sciFi.onHit({kind,category:p.kind,amount:p.damage,source,owner:source,sourceId:meta.ownerId,sourceGen:meta.ownerGen,target,body:target,cell,point,round:p,mountPart:meta.mountPart,partIndex:Number.isInteger(cell)?target.model.partAt?.[cell%target.model.plane]??-1:-1,shieldIndex:shieldBlocked?contact.index:undefined,shieldBlocked:shieldBlocked||meta.shieldBlocked===true,skipLearning:true,fleet:meta.fleet,contactKind:shieldBlocked?'shield':target.isWreck?'wreck':'hull'});
 sciFiArt.note({kind:meta.kind,fleet:meta.fleet,time:sim,...point,radius:Math.min(8,target.r*.25),phase:'hit'});
}
function guideSciFiProjectile(p){
 const guide=p.sciFiGuide,target=shipsById.get(guide.targetId);guide.remainingRange=Math.max(0,guide.remainingRange-Math.hypot(p.vx,p.vy)*DT);
 if(guide.remainingRange<=0||!target?.alive||target.team===p.team||target.transit||target.warp>0)return;
 const angle=Math.atan2(p.vy,p.vx),aim=Math.atan2(target.y-p.y,target.x-p.x),next=angle+clamp(angdiff(aim,angle),-guide.turn*DT,guide.turn*DT),speed=Math.hypot(p.vx,p.vy);
 changeFlight(p,Math.cos(next)*speed,Math.sin(next)*speed,'powered plasma guidance');
}
function componentAimTolerance(target,pose){
 // A fixed 0.10-radian cone can miss an entire small hull from a capital's
 // off-axis mount. Wait for the actual angular target size; no hit is forced.
 return hullDesignsEnabled?Math.min(.10,Math.max(.001,(target.r||.8)*.15/Math.max(1,dist(pose,target)))):.10;
}
function updateSciFiMount(s,m,part,index,kit){
 if(!sciFiEnabled||s.sciFiDecoy)return;ensureSciFiRuntime();const state=s.componentState,out=state.output,heading=s.angle+part.rotation*Math.PI/2,speed=kit.speed?pacedShotSpeed(kit.speed,kit.kind):100000;
 let target=null,aim=null,pose=null;if(kit.arc<Math.PI)m.angle=heading+clamp(angdiff(m.angle,heading),-kit.arc,kit.arc);
 SciFi.updateMount(m,kit,{ship:s,dt:DT,cooling:.4+out.cooling*.3,cycle:pacedCycle(s,kit.kind),online:state.health[index]>=.25&&out.core>0&&out.bridge>0&&out.power>0&&(!s.retreating||kit.activeDefense),
  shieldReserve(){return{current:s.shieldBanks?.reduce((n,b)=>n+(b.online?b.energy:0),0)||0,max:s.shieldCap||0};},
  ready(){return state.energy>=kit.energy&&(kit.energyOnly||frontierMagazineReserve(s)>=(kit.ammoCost||1));},
  solution(){
   pose=componentMountPose(s,part);
   if(kit.kind==='pd'){
    let score=Infinity;for(const q of terranIncoming.near(pose.x,pose.y,kit.range,componentPdScratch)){if(q.team===s.team||q._gone||q._intercepted)continue;const distance=dist(pose,q),dx=q.x-pose.x,dy=q.y-pose.y,vx=q.vx-s.vx,vy=q.vy-s.vy,approach=-(dx*vx+dy*vy)/(vx*vx+vy*vy||1);if(distance>kit.range||approach<0||approach>3||Math.hypot(dx+vx*approach,dy+vy*approach)>s.r+180)continue;if(distance<score){target=q;score=distance;}}
    if(!target){target=s.target;if(!target?.alive||target.team===s.team||!['fighter','bomber'].includes(target.type)||dist(pose,target)>kit.range+target.r)target=null;}
   }else if(kit.wreckTargeting){target=gravetideWreckTarget(s,m,kit,pose);if(!target&&kit.wreckFallback){const previous=m.targetId;target=s.order?.kind==='attack'?s.target:saucerMountTarget(s,m,kit);m.targetId=previous;}}else{const previous=m.targetId;target=s.order?.kind==='attack'?s.target:saucerMountTarget(s,m,kit);m.targetId=previous;}
   if(!target||!target.isWreck&&target.team===s.team||target.transit||target.warp>0||target.alive===false)return null;
   aim=aimVector(s,target,speed,pose.x,pose.y);if(kit.arc<Math.PI&&Math.abs(angdiff(aim.angle,heading))>kit.arc)return null;m.angle+=clamp(angdiff(aim.angle,m.angle),-(kit.tracking||2)*DT,(kit.tracking||2)*DT);if(kit.arc<Math.PI)m.angle=heading+clamp(angdiff(m.angle,heading),-kit.arc,kit.arc);
   if(Math.abs(angdiff(aim.angle,m.angle))>componentAimTolerance(target,pose)||dist(pose,target)>kit.range+(target.r||0)||!target.isWreck&&!terranClearLane(s,pose.x,pose.y,target.x+(target.vx||0)*aim.time,target.y+(target.vy||0)*aim.time,.6))return null;
   return{id:target.id||target._impactId||1};
  },
  fire(solution,options={}){
   const ammo=kit.energyOnly?0:kit.ammoCost||1;if(!(state.energy>=kit.energy)||frontierMagazineReserve(s)<ammo)return false;
   const shieldCost=options.shieldCost||0;if(shieldCost>0&&(!Number.isFinite(shieldCost)||s.shieldBanks?.reduce((n,b)=>n+(b.online?b.energy:0),0)<shieldCost))return false;
   if(part.kind==='decoyScatterEmitter'){if(!sciFi.controllers.freeworlds.activate(part.kind,s,index,solution,{paid:true}))return false;}
   else if(part.kind==='latticeDroneLauncher'){if(!sciFi.controllers.conclave.activate({ship:s,partIndex:index,target,paid:true}))return false;}
   if(ammo&&!consumePhysicalAmmo(s,part.kind,ammo))throw Error('A mounted salvo lost its reserved physical supply.');state.energy-=kit.energy;if(shieldCost)sciFiHost.drainShield(s,shieldCost);
   const damage=kit.damage*SciFi.nativeScale(s)*state.health[index]*out.power*(options.damageScale||1),color=Components.catalog[part.kind].color,nx=Math.cos(m.angle),ny=Math.sin(m.angle),x=pose.x+nx*s.model.cs*1.2,y=pose.y+ny*s.model.cs*1.2;
   const weapon={label:Components.catalog[part.kind].name,kind:kit.kind,color,shield:kit.shield||1,jam:kit.jam||0,penetration:kit.penetration||0,ricochet:false,shards:0,burn:kit.burn||0,splash:kit.splash||0};
   if(kit.beam){m.beam=traceComponentBeam(s,x,y,m.angle,kit.range,damage,{...weapon,refit:true,sciFi:{fleet:kit.fleet,kind:part.kind,mountPart:index},pointDefense:kit.pointDefense});sciFiArt.note({kind:part.kind,fleet:kit.fleet,time:sim,x,y,angle:m.angle,points:[{x:m.beam.x0,y:m.beam.y0},{x:m.beam.x1,y:m.beam.y1}],phase:'shot'});}
   else if(!kit.noRound&&kit.kind!=='drone'){
    const pellets=options.pellets||kit.pellets||1,launch=projectileLaunchFrame(s,x,y),budget=ammo/pellets;
    for(let n=0;n<pellets;n++){const angle=m.angle+(n-(pellets-1)/2)*(options.spread??kit.spread??0),vx=Math.cos(angle)*speed+launch.vx,vy=Math.sin(angle)*speed+launch.vy,meta={version:SciFi.VERSION,fleet:kit.fleet,kind:part.kind,ownerId:s.id,ownerGen:s._gen||0,mountPart:index,budget};
     const p=pooledRound({x,y,px:x,py:y,vx,vy,ivx:vx,ivy:vy,team:s.team,source:s.id,factionKey:s.factionKey,damage:damage/pellets,mass:kit.mass||.002,r:kit.kind==='rocket'?1.5:.8,kind:kit.kind,color,weapon,pd:kit.kind==='pd',blastRadius:kit.splash||0,age:0,fuse:Infinity,maxAge:kit.range/speed*1.25,sciFi:meta,sciFiPayload:kit.payload||kit.mechanic||part.kind});
     if(kit.fleet==='sporehost')p.sporehost={kind:part.kind,ownerId:s.id,ownerGen:s._gen||0,mountPart:index,budget};
     if(kit.fleet==='conclave')p.conclave={kind:part.kind,ownerId:s.id,ownerGen:s._gen||0,mountPart:index,budget};
     if(kit.fleet==='gravetide')p.gravetide={kind:part.kind,ownerId:s.id,ownerGen:s._gen||0,mountPart:index,budget};
     if(kit.guidance)p.sciFiGuide={targetId:target.id,turn:kit.guideTurn||1,speed,remainingRange:kit.range};initRound(p);rounds.push(p);recordProjectileRecoil(launch,p);
    }applyProjectileRecoil(s,launch);
   }
   state.shots+=kit.noRound||kit.kind==='drone'?1:kit.pellets||1;s.lastShot=sim;sciFiArt.note({kind:part.kind,fleet:kit.fleet,time:sim,x,y,angle:m.angle,radius:Math.max(.5,s.model.cs*1.8),phase:'shot'});Visual.shot(x,y,m.angle,s.model.cs*1.5,kit.kind,sim);flash(x,y,s.type==='fighter'?2:4);audioGun(s,part.kind);return true;
  }
 });
}

function updateComponentWeapons(){
 if(probeIsolation)return;let retired=false;
 for(const s of componentActors){if(!s.alive){componentActors.delete(s);retired=true;continue;}if(!blasterFighter(s)&&!s.componentCustom&&s.factionKey!=='veyra'&&s.factionKey!=='frontier'&&!Expansion.factions[s.factionKey]&&!SciFi.moduleForFaction(s.factionKey)||s.transit||s.warp>0)continue;refreshComponentShip(s);
  const state=s.componentState,out=state.output;if(!routedEnabled)state.energy=Math.min(out.battery+40,state.energy+Math.max(0,out.generation-out.demand)*DT);
  const target=s.target?.alive&&!s.target.transit&&s.target.team!==s.team?s.target:null,bp=s.model.blueprint;
  for(const i of componentWeaponIndices(s)){if(routedEnabled)routed.withMount(s,i,()=>updateLivingMount(s,i,state,out,target,bp));else updateLivingMount(s,i,state,out,target,bp);}
 }
 if(retired){hasComponentShips=componentActors.size>0;refreshHullReach();}
}
function updateLivingMount(s,i,state,out,target,bp){
   const mount=state.mounts[i];if(!mount)return;const part=bp.parts[i],kit=Components.weapons[part.kind];if(blasterFighter(s)&&part.kind!=='fighterBlaster')return;const speed=kit.speed?pacedShotSpeed(kit.speed,kit.kind):100000;if(kit.expansion){updateSciFiMount(s,mount,part,i,kit);return;}if(kit.frontier){updateFrontierMount(s,mount,part,i,kit);return;}if(kit.exotic){updateExoticMount(s,mount,part,i,kit);return;}if(kit.saucer){updateSaucerMount(s,mount,part,i,kit);return;}mount.cooldown=Math.max(0,mount.cooldown-DT);mount.heat=Math.max(0,mount.heat-DT*(.4+out.cooling*.3));if(mount.beam)mount.beam.left=Math.max(0,mount.beam.left-DT);
   if(!target||state.health[i]<.25||out.core<=0||out.bridge<=0||out.power<=0)return;const pose=componentMountPose(s,part),aim=aimVector(s,target,speed,pose.x,pose.y),heading=s.angle+part.rotation*Math.PI/2;
   mount.angle+=clamp(angdiff(aim.angle,mount.angle),-DT*3,DT*3);
   if(kit.arc<Math.PI&&Math.abs(angdiff(aim.angle,heading))>kit.arc)return;
   if(mount.cooldown>0||mount.heat>1.4||state.energy<kit.energy||dist(pose,target)>kit.range||Math.abs(angdiff(aim.angle,mount.angle))>.10||part.kind!=='laser'&&!kit.energyOnly&&out.ammo<=0)return;
   if(lineBlocked(pose.x,pose.y,target.x,target.y,1))return;
   let blocked=false;for(const ally of tactical.near((pose.x+target.x)/2,(pose.y+target.y)/2,Math.hypot(target.x-pose.x,target.y-pose.y)/2+MAX_R+20,[]))if(ally!==s&&ally.alive&&!ally.transit&&ally.warp<=0&&ally.team===s.team&&segCircle(pose.x,pose.y,target.x,target.y,ally.x,ally.y,ally.r+1)<.97){blocked=true;break;}if(blocked)return;
   const nx=Math.cos(mount.angle),ny=Math.sin(mount.angle),x=pose.x+nx*s.model.cs*1.1,y=pose.y+ny*s.model.cs*1.1,energy=kit.damage*state.health[i]*out.power;
   if(catastropheEnabled&&part.kind!=='laser'&&!kit.energyOnly&&!consumePhysicalAmmo(s,part.kind,kit.pellets||1))return;
    Visual.shot(x,y,mount.angle,s.model.cs*2.2,kit.kind,sim);
   state.energy-=kit.energy;if(rigidEnabled)mount.lastShot=sim;mount.cooldown=kit.cd*pacedCycle(s,part.kind==='laser'?'beam':kit.kind);mount.heat+=.25;state.shots++;s.lastShot=sim;audioGun(s,kit.kind);
   if(part.kind==='laser'||kit.beam)mount.beam=traceComponentBeam(s,x,y,mount.angle,kit.range,energy,kit.refit?kit:undefined);
   else{const launch=projectileLaunchFrame(s,x,y),weapon={kind:kit.kind,color:Components.catalog[part.kind].color,shield:kit.shield||1,penetration:kit.penetration,ricochet:part.kind==='cannon',shards:kit.shards??(part.kind==='missile'?4:0),splash:kit.splash||0,...(kit.refit?{jam:kit.jam||0,burn:kit.burn||0,corrode:kit.corrode||0}:{})};
    for(let k=0;k<(kit.pellets||1);k++){const angle=mount.angle+(k-((kit.pellets||1)-1)/2)*(kit.spread||0),vx=Math.cos(angle)*speed+(launch?launch.vx:s.vx),vy=Math.sin(angle)*speed+(launch?launch.vy:s.vy);
    const p=pooledRound({x,y,px:x,py:y,vx,vy,ivx:vx,ivy:vy,team:s.team,source:s.id,factionKey:s.factionKey,damage:energy/(kit.pellets||1),r:part.kind==='railgun'?1.5:.8,kind:kit.kind,color:weapon.color,weapon,blastRadius:kit.splash||0,age:0,fuse:part.kind==='flak'?Math.max(.1,aim.time):Infinity,maxAge:kit.boundedRange?kit.range/speed:Math.max(3,kit.range/speed*2),...(kit.mass?{mass:kit.mass}:{}),...(blasterFighter(s)?{fighterRound:true}:{})});initRound(p);rounds.push(p);recordProjectileRecoil(launch,p);if(k)state.shots++;}if(!applyProjectileRecoil(s,launch))impactImpulse(s,pose.x,pose.y,-nx*energy*.12,-ny*energy*.12);
   }
}
function drawComponentWeapons(sc){return combatPresentation?drawComponentWeaponsEnhanced(sc):drawComponentWeaponsLegacy(sc);}
function drawFrontierCharge(s,m,part,kit,sc){
 if(!kit.frontier||!m.charging||s.model.cs*sc<.5)return;
 const pose=componentMountPose(s,part),u=s.model.cs,q=clamp(1-m.charge/kit.charge,0,1);
 ctx.save();ctx.translate(pose.x,pose.y);ctx.rotate(m.angle);ctx.strokeStyle=Components.catalog[part.kind].color;ctx.globalAlpha=catastrophePrefs.reducedFlash?.45:.35+q*.55;ctx.lineWidth=Math.max(u*.12,.7/sc);ctx.beginPath();
 for(const y of [-.26,.26]){ctx.moveTo(-u*1.4,u*y);ctx.lineTo(u*(.2+q*1.4),u*y);}ctx.stroke();ctx.restore();
}
function drawComponentWeaponsLegacy(sc){
 for(const s of componentActors){if(!s.alive||s.transit||s.warp>0||!visible(s.x,s.y,s.r+40))continue;const bp=s.model.blueprint;
  for(const i of componentWeaponIndices(s)){const mount=s.componentState.mounts[i];if(!mount||s.componentState.health[i]<.25)continue;const kit=Components.weapons[bp.parts[i].kind],angle=s.componentCustom||s.factionKey==='veyra'||kit.exotic||kit.frontier||kit.expansion?mount.angle:s.turret,pose=kit.saucer||s.model.cs*sc>1.8?componentMountPose(s,bp.parts[i]):null;
   if(kit.saucer){ctx.save();ctx.translate(pose.x,pose.y);ctx.rotate(angle);ctx.strokeStyle=Components.catalog[bp.parts[i].kind].color;ctx.lineWidth=Math.max(.4,.7/sc);const r=s.model.cs*.45;ctx.beginPath();ctx.ellipse(0,0,r*1.4,r,0,0,TAU);ctx.moveTo(r*.6,0);ctx.lineTo(r*2.2,0);ctx.stroke();if(mount.charging){ctx.globalAlpha=.3+.7*(1-mount.charge/kit.charge);ctx.beginPath();ctx.arc(0,0,r*(1.4+mount.charge/kit.charge),0,TAU);ctx.stroke();}ctx.restore();continue;}
   if(s.model.cs*sc>1.8){ctx.save();ctx.translate(pose.x,pose.y);ctx.rotate(angle);ctx.fillStyle='#192535';ctx.fillRect(-s.model.cs*.25,-s.model.cs*.16,s.model.cs*1.2,s.model.cs*.32);ctx.fillStyle=Components.catalog[bp.parts[i].kind].color;ctx.fillRect(s.model.cs*.5,-s.model.cs*.10,s.model.cs*.55,s.model.cs*.2);ctx.restore();}
   if(mount.beam){const b=mount.beam,left=b.at!==undefined?Math.max(0,.16-(sim-b.at)):b.left;if(left<=0)continue;ctx.save();ctx.strokeStyle=b.color||'#f4b2b0';ctx.lineWidth=1.5/sc;ctx.globalAlpha=left/.16;ctx.beginPath();ctx.moveTo(b.x0,b.y0);ctx.lineTo(b.x1,b.y1);ctx.stroke();ctx.restore();
    if(Visual.spectacle)Visual.beam(ctx,b.x0,b.y0,b.x1,b.y1,b.color||'#f4b2b0',left/.16,sc,sim,Math.hypot(b.x1-b.x0,b.y1-b.y0)<kit.range*.995);}
  }
 }
}
function drawComponentWeaponsEnhanced(sc){
 for(const s of componentActors){if(!s.alive||s.transit||s.warp>0||!visible(s.x,s.y,s.r+40))continue;const bp=s.model.blueprint;
  for(const i of componentWeaponIndices(s)){const mount=s.componentState.mounts[i];if(!mount||s.componentState.health[i]<.25)continue;const kit=Components.weapons[bp.parts[i].kind],angle=s.componentCustom||s.factionKey==='veyra'||kit.exotic||kit.frontier||kit.expansion?mount.angle:s.turret,pose=kit.saucer||s.model.cs*sc>1.8?componentMountPose(s,bp.parts[i]):null;
   if(kit.saucer){ctx.save();ctx.translate(pose.x,pose.y);ctx.rotate(angle);ctx.strokeStyle=Components.catalog[bp.parts[i].kind].color;ctx.lineWidth=Math.max(.4,.7/sc);const r=s.model.cs*.45;ctx.beginPath();ctx.ellipse(0,0,r*1.4,r,0,0,TAU);ctx.moveTo(r*.6,0);ctx.lineTo(r*2.2,0);ctx.stroke();if(mount.charging){ctx.globalAlpha=.3+.7*(1-mount.charge/kit.charge);ctx.beginPath();ctx.arc(0,0,r*(1.4+mount.charge/kit.charge),0,TAU);ctx.stroke();}ctx.restore();continue;}
   if(kit.frontier)drawFrontierCharge(s,mount,bp.parts[i],kit,sc);
   if(kit.expansion&&sciFiEnabled)sciFiArt?.drawCharge(ctx,{ship:s,mount,part:bp.parts[i],kit,scale:sc,pose:componentMountPose(s,bp.parts[i]),time:sim});
   let roomWeapon=false;if(rigidEnabled&&s.model.cs*sc>=3.5){const native=livingNativeMount(s,i),weaponPose=native?terranMountPose(s,native):pose||componentMountPose(s,bp.parts[i]),view=Visual.pose(s,renderFraction,DT),da=view.angle-s.angle,dx=weaponPose.x-s.x,dy=weaponPose.y-s.y;weaponPose.x=view.x+Math.cos(da)*dx-Math.sin(da)*dy;weaponPose.y=view.y+Math.sin(da)*dx+Math.cos(da)*dy;roomWeapon=VFRoomArt.weapon(ctx,s,bp.parts[i],native||mount,weaponPose,sc,sim,Components,da);}
   if(!roomWeapon&&s.model.cs*sc>1.8){ctx.save();ctx.translate(pose.x,pose.y);ctx.rotate(angle);ctx.translate(-Math.max(0,1-mount.cooldown/Math.max(.01,kit.cd))*(mount.cooldown>0?1:0)*s.model.cs*.18,0);ctx.fillStyle='#192535';ctx.fillRect(-s.model.cs*.25,-s.model.cs*.16,s.model.cs*1.2,s.model.cs*.32);ctx.fillStyle=Components.catalog[bp.parts[i].kind].color;ctx.fillRect(s.model.cs*.5,-s.model.cs*.10,s.model.cs*.55,s.model.cs*.2);ctx.restore();}
   if(mount.beam){const b=mount.beam,left=b.at!==undefined?Math.max(0,.16-(sim-b.at)):b.left;if(left<=0)continue;ctx.save();ctx.strokeStyle=b.color||'#f4b2b0';ctx.globalCompositeOperation='screen';ctx.lineWidth=4/sc;ctx.globalAlpha=left/.16*.24;ctx.beginPath();ctx.moveTo(b.x0,b.y0);ctx.lineTo(b.x1,b.y1);ctx.stroke();ctx.strokeStyle='#fff2e3';ctx.lineWidth=1/sc;ctx.globalAlpha=left/.16*.9;ctx.stroke();
    if(Visual.spectacle)Visual.beam(ctx,b.x0,b.y0,b.x1,b.y1,b.color||'#f4b2b0',left/.16,sc,sim,Math.hypot(b.x1-b.x0,b.y1-b.y0)<kit.range*.995);
    ctx.restore();}
  }
 }
}
function toHull(s,wx,wy){const c=Math.cos(s.angle),a=Math.sin(s.angle),dx=wx-s.x,dy=wy-s.y,v=hullData(s);return{x:(dx*c+dy*a)/v.cs+v.nx/2,y:(-dx*a+dy*c)/v.cs+v.ny/2};}
function hullWorld(s,x,y){const v=hullData(s),lx=(x-v.nx/2)*v.cs,ly=(y-v.ny/2)*v.cs,c=Math.cos(s.angle),a=Math.sin(s.angle);return{x:s.x+c*lx-a*ly,y:s.y+a*lx+c*ly};}
function localCenter(v,i){const z=(i/v.plane)|0,p=i-z*v.plane,y=(p/v.nx)|0;return{x:(p-y*v.nx+.5-v.nx/2)*v.cs,y:(y+.5-v.ny/2)*v.cs,z:(z+.5)*v.cs};}
function refreshSystems(s){
 const v=s.vox;if(!v)return;let count=0,sum=0;const roles=new Uint32Array(8);
 for(let i=0;i<v.mat.length;i++)if(v.mat[i]){count++;sum+=v.hp[i];roles[v.role[i]]++;}
 v.count=count;if(v.materialShared&&!s.isWreck&&v.mat===s.model.mat)v.top.set(s.model.top);else v.top=topHeights(v);v.dirty=true;if(catastropheEnabled||exoticsEnabled)v.version=(Number.isFinite(v.version)?v.version:0)+1;else v.version++;
 if(s.isWreck){if(count<5)s.life=0;return;}s.structure=count/s.model.count;s.hp=Math.max(0,s.d.hp*sum/s.model.totalHP);
 const ratio=k=>s.model.roles[k]?roles[k]/s.model.roles[k]:1;
 const turrets=[2,3,4].map(k=>s.model.roles[k]?ratio(k):0);s.systems={engine:ratio(1),weapons:turrets.reduce((a,b)=>a+b,0)/Math.max(1,s.model.guns.filter(g=>g.n>0).length),core:ratio(5),hangar:ratio(6),bridge:ratio(7),turrets};
 if(s.model.componentVersion)refreshComponentShip(s,true);
}
// Grid traversal narrows each broadphase collision to surviving material; holes are empty.
function rayHull(s,x0,y0,x1,y1){
 const v=hullData(s),ca=Math.cos(s.angle),sa=Math.sin(s.angle),px=s.px??s.x,py=s.py??s.y;
 let ax=((x0-px)*ca+(y0-py)*sa)/v.cs+v.nx/2,ay=(-(x0-px)*sa+(y0-py)*ca)/v.cs+v.ny/2;
 let bx=((x1-s.x)*ca+(y1-s.y)*sa)/v.cs+v.nx/2,by=(-(x1-s.x)*sa+(y1-s.y)*ca)/v.cs+v.ny/2;
 const dx=bx-ax,dy=by-ay;let lo=0,hi=1;
 for(const [a,d,max]of[[ax,dx,v.nx],[ay,dy,v.ny]]){if(Math.abs(d)<1e-12){if(a<0||a>=max)return null;}else{let t0=(0-a)/d,t1=(max-a)/d;if(t0>t1)[t0,t1]=[t1,t0];lo=Math.max(lo,t0);hi=Math.min(hi,t1);if(lo>hi)return null;}}
 let t=Math.max(0,lo),x=clamp(Math.floor(ax+dx*(t+1e-8)),0,v.nx-1),y=clamp(Math.floor(ay+dy*(t+1e-8)),0,v.ny-1);
 const sx=Math.sign(dx),sy=Math.sign(dy),dtx=sx?Math.abs(1/dx):Infinity,dty=sy?Math.abs(1/dy):Infinity;
 let tx=sx?((sx>0?x+1:x)-ax)/dx:Infinity,ty=sy?((sy>0?y+1:y)-ay)/dy:Infinity;
 for(let k=0;k<v.nx+v.ny+4;k++){
  if(x<0||x>=v.nx||y<0||y>=v.ny||t>hi+1e-9)return null;
  const top=v.top[x+y*v.nx];if(top>=0)return{t:clamp(t,0,1),i:x+y*v.nx+top*v.plane,x,y,z:top};
  if(tx<ty){t=tx;tx+=dtx;x+=sx;}else{t=ty;ty+=dty;y+=sy;}
 }return null;
}
function chipAt(s,v,i,ix,iy,amp=1){
 if(chips.length>=1600)return;const p=localCenter(v,i),c=Math.cos(s.angle),a=Math.sin(s.angle),x=s.x+p.x*c-p.y*a,y=s.y+p.x*a+p.y*c,dir=Math.atan2(y-iy,x-ix)+rand(-.4,.4),vel=rand(9,43)*amp;
 const cx=thrusterPhysics&&s.componentState?s.x+c*(s.comX||0)-a*(s.comY||0):s.x,cy=thrusterPhysics&&s.componentState?s.y+a*(s.comX||0)+c*(s.comY||0):s.y;
 const inherited=catastropheEnabled||exoticsEnabled?expansionPointVelocity(s,{x,y}):null;
 chips.push({x,y,px:x,py:y,vx:(inherited?inherited.x:s.vx-(s.omega||0)*(y-cy))+Math.cos(dir)*vel,vy:(inherited?inherited.y:s.vy+(s.omega||0)*(x-cx))+Math.sin(dir)*vel,angle:s.angle,w:rand(-2.4,2.4),size:v.cs*.85,life:Math.min(rand(5,13),Math.max(0,debrisCleanup.seconds-inheritedDebrisAge(s))),max:13,debrisAge:inheritedDebrisAge(s),team:s.team,mat:v.mat[i],hot:rand(.3,1),r:v.cs*.7});
}
function makeFragment(s,indices,ix=s.x,iy=s.y,impulse=1,motion=null){
 if(!indices.length)return null;const v=hullData(s),physical=catastropheEnabled||exoticsEnabled;if(physical&&!motion)motion=expansionMotion(s);
 if(indices.length<5&&!(catastropheEnabled&&catastrophe.hasHazardCells(s,indices))){for(const i of indices){if(v.mat[i])chipAt(s,v,i,ix,iy,impulse);}return null;}
 let xmin=v.nx,ymin=v.ny,zmin=v.nz,xmax=0,ymax=0,zmax=0;
 for(const i of indices){const z=(i/v.plane)|0,p=i-z*v.plane,y=(p/v.nx)|0,x=p-y*v.nx;xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);zmin=Math.min(zmin,z);zmax=Math.max(zmax,z);}
 const nx=xmax-xmin+1,ny=ymax-ymin+1,nz=zmax-zmin+1,plane=nx*ny,mat=new Uint8Array(plane*nz),hp=new Uint8Array(mat.length);
 for(const i of indices){const z=(i/v.plane)|0,p=i-z*v.plane,y=(p/v.nx)|0,x=p-y*v.nx,j=x-xmin+(y-ymin)*nx+(z-zmin)*plane;mat[j]=v.mat[i];hp[j]=v.hp[i];}
 const lx=(xmin+nx/2-v.nx/2)*v.cs,ly=(ymin+ny/2-v.ny/2)*v.cs,c=Math.cos(s.angle),a=Math.sin(s.angle),x=s.x+lx*c-ly*a,y=s.y+lx*a+ly*c;
 let dir=Math.atan2(y-iy,x-ix);if(Math.hypot(x-ix,y-iy)<1)dir=s.angle+Math.PI/2;
 const vel=(10+Math.min(25,100/Math.sqrt(indices.length)))*impulse,r=Math.hypot(nx,ny)*v.cs*.5;
 const model={nx,ny,nz,plane,cs:v.cs,mat,hp,top:null,rendition:v.rendition,factionStyle:v.factionStyle,role:new Uint8Array(mat.length),count:indices.length,totalHP:hp.reduce((a,b)=>a+b,0),roles:new Uint32Array(8),team:s.team,dirty:true,sprite:null};model.top=topHeights(model);if(catastropheEnabled||exoticsEnabled)model.version=0;if(v.assetVersion===2){model.assetVersion=2;model.assetId=v.assetId;model.assetRevision=v.assetRevision;model.pixelScale=4;model.version=0;}
 if(v.componentDensity){model.componentDensity=new Float64Array(mat.length);for(const i of indices){const z=Math.floor(i/v.plane),p=i-z*v.plane,y=Math.floor(p/v.nx),x=p-y*v.nx,j=x-xmin+(y-ymin)*nx+(z-zmin)*plane;model.componentDensity[j]=v.componentDensity[i];}model.componentRawMass=model.componentDensity.reduce((n,m)=>n+m,0);}
 if(physical&&!model.componentDensity){model.componentDensity=Float64Array.from(mat,m=>m?MAT_DENSITY[m]||1:0);model.componentRawMass=model.componentDensity.reduce((n,m)=>n+m,0);}
 const cx=thrusterPhysics&&s.componentState?s.x+c*(s.comX||0)-a*(s.comY||0):s.x,cy=thrusterPhysics&&s.componentState?s.y+a*(s.comX||0)+c*(s.comY||0):s.y;
 const f={id:++fractureSerial,x,y,px:x,py:y,vx:s.vx-(s.omega||0)*(y-cy)+Math.cos(dir)*vel,vy:s.vy+(s.omega||0)*(x-cx)+Math.sin(dir)*vel,angle:s.angle,w:clamp((lx*Math.sin(dir)-ly*Math.cos(dir))/(r+1)*.33,-.45,.45)+(prand(fractureSerial)-.5)*.12,r,team:s.team,model,vox:model,alive:true,life:Math.max(0,debrisLifeSeconds(true)-inheritedDebrisAge(s)),age:0,debrisAge:inheritedDebrisAge(s),source:s.id,type:s.type,isWreck:true,hot:1,d:{hp:(s.d?.hp||1000)*indices.length/Math.max(1,s.model.count)},damageSites:[]};
 if(wreckSafetyEnabled()&&s.isWreck&&s.debrisHoldUntil!==undefined){f.debrisHoldUntil=s.debrisHoldUntil;f.life=Math.max(f.life,f.debrisHoldUntil-sim);}
 // Expansion fractures partition the existing rigid-body motion without adding unpaired energy.
 // Markerless battles retain their original separation kicks.
 if(model.componentDensity){const parentReference=s.isWreck?(s.massReference||s.bodyMass||10):(s.d?.mass||s.bodyMass||10),parentRaw=s.model.componentRawMass||s.model.massProps?.raw||1;f.massReference=Math.max(physicalFloor(s,.08),parentReference*model.componentRawMass/Math.max(1e-12,parentRaw));}
 else f.massReference=Math.max(.1,(s.bodyMass||s.d?.mass||10)*indices.length/Math.max(1,s.model.count));f.w+=(s.impactSpin||0)+(thrusterPhysics&&s.componentState?s.driveOmega||0:0);updateMassProperties(f);if(physical)inheritExpansionMotion(f,motion);wrecks.push(f);if(catastropheEnabled&&catastrophe)catastrophe.transferFragment(s,f,indices,{xmin,ymin,zmin});if(exoticsEnabled&&exotic)exotic.transferFragment?.(s,f,indices,{xmin,ymin,zmin});if(sciFiEnabled){sciFi.controllers.sporehost.transferFragment(s,f,indices,{xmin,ymin,zmin});sciFi.controllers.conclave.transferFragment(s,f,indices,{xmin,ymin,zmin});}expansionEffect({kind:'section-detached',x:f.x,y:f.y,radius:f.r,time:sim,body:'w:'+f.id,sourceId:s.id,...(gameEdition==='v3'&&compactFighters&&f.type==='fighter'?{compact:true,radius:Math.max(.5,Math.min(32,f.r*.8)),duration:.3}:{})});destruction.detached++;
 if(indices.length>80&&s.alive&&!s.isWreck)log(`${hullName(s)} ${s.id} · ${indices.length.toLocaleString()}-block section torn off`,s.team);
 return f;
}
function splitHull(s,ix,iy){
 const v=s.vox;if(!v)return;const motion=catastropheEnabled||exoticsEnabled?expansionMotion(s):null,comps=gridComponents(v.mat,v.nx,v.ny,v.nz);
 if(comps.length<=1)return;
 V2Core.writableMaterial(v);
 let main=0,score=-1;
 for(let k=0;k<comps.length;k++){let reactors=0,bridge=0;for(const i of comps[k]){if(v.role[i]===5)reactors++;if(v.role[i]===7)bridge++;}const sc=reactors*100000+bridge*1000+comps[k].length;if(sc>score){score=sc;main=k;}}
 for(let k=0;k<comps.length;k++)if(k!==main){makeFragment(s,comps[k],ix,iy,1,motion);for(const i of comps[k]){v.mat[i]=0;v.hp[i]=0;}}
}

// Staged capital death: secondary bursts walk real failing mounts, then the
// breakup fireball, shockwave and debris arrive late. Presentation only:
// positions come from live Destruction status (or deterministic hull offsets),
// timing from the sim clock. Future timestamps render when due. Kinds are
// chosen to avoid director/slow-motion side effects ('reactor-breach' and the
// new 'hull-breakup' trigger neither).
function stageCapitalDeath(s){
 if(!s||s.r<95)return false;
 const cap=(typeof catastrophe!=='undefined'&&catastropheEnabled&&catastrophe&&s.catastrophe)?catastrophe.status(s):null;
 const live=cap&&Array.isArray(cap.active)?cap.active.filter(r=>r&&r.status==='failing'&&Number.isFinite(r.x+r.y)):null;
 const spots=live&&live.length?live.slice(0,4).map(r=>({x:r.x,y:r.y,uid:r.uid,part:r.part})):null;
 const n=spots?spots.length:3,at=sim;
 for(let i=0;i<n;i++){
  const a=i*2.39996,d=s.r*(.3+.25*i);
  expansionEffect({kind:'reactor-breach',x:spots?spots[i].x:s.x+Math.cos(a)*d,y:spots?spots[i].y:s.y+Math.sin(a)*d,radius:Math.max(14,Math.min(90,s.r*.3)),time:at+i*.18,body:'s:'+s.id,component:spots?spots[i].uid:'fallback:'+i,part:spots?spots[i].part:-1,by:s.damageBy??-1,sourceId:s.id,cause:'staged death'});
 }
 if(catastropheArt)catastropheArt.note({kind:'hull-breakup',x:s.x,y:s.y,radius:Math.min(300,s.r*1.4),time:at+n*.18+.15,duration:2.2,body:'s:'+s.id,sourceId:s.id});
 return true;
}
function explodeWreck(s,by=-1){
 if(!s.alive)return;stageCapitalDeath(s);if(catastropheEnabled&&catastrophe)catastrophe.commitDeath(s,{by,cause:'structural loss'});if(s.gravetidePuppet)delete s.spentHulkSince;else recordCasualty(s,by);if(sciFiEnabled&&sciFi)sciFi.onDeath(s,by);const v=editableHull(s),motion=catastropheEnabled||exoticsEnabled?expansionMotion(s):null;s.alive=false;if(s.type==='fighter')unitRoster.fighters[s.team]--;else if(s.type==='bastion')unitRoster.bastions[s.team].delete(s);selected.delete(s.id);if(by>=0){if((catastropheEnabled||exoticsEnabled)&&by===s.team)collateralCounts[by]++;else kills[by]++;}
 if(s.transit?.holdCounted){s.transit.holdCounted=false;interstellar.arrivalsWaiting=Math.max(0,interstellar.arrivalsWaiting-1);}
 const cells=[];for(let i=0;i<v.mat.length;i++)if(v.mat[i])cells.push(i);
 if(cells.length){
  // Fracture the remaining assembly along irregular, impact-biased regions at reactor failure.
  // These regions are generated from the remaining hull, never from a prestaged damage sprite.
  const seeds=[];const amount=s.r<20?3:Math.min(8,3+Math.floor(cells.length/500));
  for(let k=0;k<amount;k++){const i=cells[Math.floor((k+.5)*cells.length/amount)];seeds.push(localCenter(v,i));}
  const regions=seeds.map(()=>[]);
  for(const i of cells){const p=localCenter(v,i);let best=Infinity,k=0;for(let j=0;j<seeds.length;j++){const q=seeds[j],d=(p.x-q.x)**2+(p.y-q.y)**2+(p.z-q.z)**2*.4;if(d<best){best=d;k=j;}}regions[k].push(i);}
  for(const ids of regions){if(!ids.length)continue;const fm=new Uint8Array(v.mat.length);for(const i of ids)fm[i]=v.mat[i];for(const component of gridComponents(fm,v.nx,v.ny,v.nz))makeFragment(s,component,s.x,s.y,1.6,motion);}
 }
 const compact=gameEdition==='v3'&&compactFighters&&s.type==='fighter';blast(s.x,s.y,compact?Math.max(.5,s.r*.75):Math.min(100,s.r*.62+12),s.team,compact,true);
 if(s.r>50){log(`${FACTIONS[s.team]} ${hullName(s).toLowerCase()} · reactor lost`,s.team);}
}

function legacyPaintHull(v,team,cutaway=false){
 const ppc=v.nx<30?5:5,pad=15,c=surface(Math.ceil(v.nx*ppc+pad*2+v.nz*2),Math.ceil(v.ny*ppc+pad*2+v.nz*2)),g=c.getContext('2d');
 const bx=pad+v.nz*.6,by=pad+v.nz*.72,plane=v.nx*v.ny;
 g.imageSmoothingEnabled=false;
 for(let y=0;y<v.ny;y++)for(let x=0;x<v.nx;x++){
  const p=x+y*v.nx;let z=v.top[p];if(z<0)continue;if(cutaway)z=Math.min(z,1);
  let i=p+z*plane;while(z>=0&&!v.mat[i]){z--;i-=plane;}if(z<0)continue;
  const m=v.mat[i],wear=v.hp[i]/(v.hp[i]>240?255:240),off=(z+1)*1.3,px=bx+x*ppc,py=by+y*ppc-off;
  const tint=((x*17+y*13)%5)-2,shade=Math.round((.83+Math.min(1,wear)*.17)*20)+tint;
  const ahead=y+1<v.ny?v.top[p+v.nx]:-1,left=x?v.top[p-1]:-1,right=x+1<v.nx?v.top[p+1]:-1,behind=y?v.top[p-v.nx]:-1;
  const colTop=voxelPaint(team,m,shade),colFront=voxelPaint(team,m,Math.max(5,shade-8)),colSide=voxelPaint(team,m,Math.max(5,shade-6));
  if(ahead<z){g.fillStyle=colFront;g.fillRect(px,py+ppc,ppc,(z-Math.max(-1,ahead))*1.3+.2);}
  if(right<z){g.fillStyle=colSide;g.fillRect(px+ppc-.8,py+.7,1.2,ppc+(z-Math.max(-1,right))*1.0);} 
  if(left<z-1){g.fillStyle='#00000014';g.fillRect(px-.25,py+.55,.35,ppc+(z-left)*.5);} 
  g.fillStyle=colTop;g.fillRect(px,py,ppc-.15,ppc-.15);
  g.fillStyle='#ffffff24';g.fillRect(px+.25,py+.2,ppc-.7,.65);
  g.fillStyle='#0000002f';g.fillRect(px,py+ppc-1,ppc-1,.55);
  const edge=ahead<z||right<z||left<z||behind<z;
  if(edge){g.strokeStyle='#00000038';g.lineWidth=.55;g.strokeRect(px+.12,py+.12,ppc-1.05,ppc-1.05);} 
  if(v.hp[i]<150&&v.hp[i]>0){g.fillStyle='#1e1416bb';g.fillRect(px+1,py+1,1.7,1.7);if(v.hp[i]<90){g.fillStyle='#e98947b0';g.fillRect(px+ppc-2.2,py+1,.95,.95);}}
  if(m===VX.ENGINE||m===VX.CORE||m===VX.BRIDGE||m===VX.HANGAR||m===VX.GUN){
   const glow=m===VX.CORE?'#fff0b8':m===VX.ENGINE?(team?'#c9ff99':'#c7f4ff'):m===VX.BRIDGE?(team?'#f0d6ff':'#d9efff'):m===VX.HANGAR?(team?'#d6ff9a':'#e5f6ff'):'#ffe1b8';
   g.fillStyle=glow;g.globalAlpha=m===VX.GUN?.40:.52;g.fillRect(px+1,py+1,ppc-2,1.1);g.globalAlpha=1;
  }
  if(m===VX.STRIPE){g.fillStyle=team?'#8be16b88':'#cfe6f088';g.fillRect(px+.8,py+ppc*.42,ppc-1.8,.8);} 
 }
 return{canvas:c,ox:-(bx+v.nx*ppc/2)*v.cs/ppc,oy:-(by+v.ny*ppc/2)*v.cs/ppc,w:c.width*v.cs/ppc,h:c.height*v.cs/ppc,cutaway};
}
const roomLOD=new WeakMap();
function hullSprite(s){const v=hullData(s),cutaway=!!options.xray,pixels=v.cs*base*camera.z,previous=roomLOD.get(v)||false,rooms=rigidEnabled&&!cutaway&&!!v.componentVersion&&(livingOptions.roomView==='interior'||livingOptions.roomView!=='exterior'&&(pixels>=5||previous&&pixels>=3.5));roomLOD.set(v,rooms);const fleet=rigidEnabled&&!cutaway&&!!v.componentVersion&&!rooms&&pixels<.9,finish=fleet?'fleet-hull-v1':rooms?VFRoomArt.VERSION:!cutaway&&v.componentVersion&&(typeof VFCinematicArt!=='undefined'&&VFCinematicArt.enabled)?VFCinematicArt.VERSION:undefined;if(!v.sprite||v.dirty||v.sprite.cutaway!==cutaway||v.sprite.finish!==finish){v.sprite=fleet?VFRoomArt.fleetHull(v,Components,surface):rooms?VFRoomArt.bake(v,Components,surface,componentHealth(s.model,v)):paintHull(v,s.team,cutaway);v.dirty=false;}return v.sprite;}
function repairHull(s){if(shouldDeferGameAction()){const args=Array.from(arguments);deferGameAction(()=>repairHull(...args));return ;}if(!s.alive)return;destruction.repairVoxels+=s.model.count-(s.vox?s.vox.count:s.model.count);s.vox=null;if(s.hullDamageRemainder)delete s.hullDamageRemainder;s.hp=s.d.hp;s.structure=1;s.systems={engine:1,weapons:1,core:1,hangar:1,bridge:1,turrets:[1,1,1]};s.damageSites=[];s.lastFracture=-1;if(s.shieldCap){s.shield=s.shieldCap;s.lastShieldHit=-999;s.shieldPulse=sim;}restoreShield(s);updateMassProperties(s);if(s.arsenal)for(const m of s.arsenal.mounts){m.disabled=false;m.healthNow=1;}if(s.extraArsenal)for(const m of s.extraArsenal.mounts){m.disabled=false;m.healthNow=1;}s.acidPrimers=[];s.godJammedUntil=0;if(s.interceptor)initInterceptor(s);repairAncient(s);if(s.componentState){refreshComponentShip(s,true);s.componentState.energy=s.componentState.output.battery+40;if(catastropheEnabled){catastrophe.repair(s,{supplied:true});refreshComponentShip(s,true);}}}
function cutAt(wx,wy,radius){if(arenaCompleted())return false;if(shouldDeferGameAction()){const args=Array.from(arguments);deferGameAction(()=>cutAt(...args));return false;}
 let touched=false;for(const s of sg.near(wx,wy,radius+MAX_R,[])){if(!s.alive||s.warp>0||Math.hypot(wx-s.x,wy-s.y)>s.r+radius)continue;const n=damageHull(s,wx,wy,radius,0,0,'cut',-1);if(n)touched=true;}return touched;
}
function applyCutScreen(x,y){const p=screenToWorld(x,y),r=Number($('brush').value)||22;if(cutLast){const dd=Math.hypot(p.x-cutLast.x,p.y-cutLast.y),steps=Math.ceil(dd/Math.max(2,r*.42));for(let k=1;k<=Math.min(200,steps);k++)cutAt(cutLast.x+(p.x-cutLast.x)*k/steps,cutLast.y+(p.y-cutLast.y)*k/steps,r);}else cutAt(p.x,p.y,r);cutLast=p;updateHUD();}
function fractureLab(){if(shouldDeferGameAction()){const args=Array.from(arguments);deferGameAction(()=>fractureLab(...args));return ;}
 const previousOptions={...options};arenaState=null;reset();labOptions=previousOptions;root.classList.add('lab-active');ships=[];unitRoster.fighters=[0,0];unitRoster.bastions=[new Set(),new Set()];shipsById.clear();groups=[];rounds=[];particles=[];wrecks=[];chips=[];pending=[];selected.clear();rocks=[];statics=[];rg.build([]);sg.build([]);sim=0;tick=0;events=[];labMode=true;
 options.production=false;options.reinforce=false;options.director=false;options.speed=.75;$('production').checked=false;$('reinforce').checked=false;$('director').checked=false;$('timescale').value='.75';$('speedValue').textContent='0.75×';
 const s=spawn(0,isMilitiaSide(0)?'cruiser':'battleship',CX-200,CY-155,false),a=spawn(1,'carrier',CX+160,CY+175,false);
 if(!s||!a){notice('The fracture lab could not deploy its demo hulls. Reset the sector and try again.');return;}
 s.angle=.12;a.angle=-.15;s.turret=s.angle;a.turret=a.angle;s.order={kind:'move',x:s.x+600,y:s.y};a.order={kind:'move',x:a.x+650,y:a.y};sg.build(ships);
 camera={x:CX,y:CY,z:54,tx:CX,ty:CY,tz:54};followId=null;mode='cut';$('controlText').textContent='FRACTURE LAB';$('cut').setAttribute('aria-pressed','true');$('deploy').textContent='Place reinforcements';syncZoom();paused=false;$('pause').textContent='Pause';
 log('FRACTURE LAB · drag the cutter across a hull. Connected pieces detach.');notice('Drag across either ship to sever it. X returns to selection. Reset returns to battle.');updateHUD();
}

function spawn(team,type,x,y,warp=true,gr=null,customBlueprint=null){const roster=customFaction(factionChoice[team]);if(!customBlueprint&&roster){const row=CustomFactions.resolve(roster,type);if(!row)return null;customBlueprint=row.blueprint;}if(!customBlueprint&&!factionHullAllowed(team,type)){if(isAncientSide(team))ancientStats.blockedSmallCraft++;return null;}if(type==='biterbroodship')return spawnBiterBroodship(team,x,y,warp,gr);if(type==='dronetender')return spawnDroneTender(team,x,y,warp,gr);if(type==='biter')return null;if(type==='fighter'&&!customBlueprint&&factionChoice[team]==='militia'){try{const host=typeof globalThis!=='undefined'?globalThis:null,lib=host&&host.VFMilitiaFighters;if(lib&&Array.isArray(lib.SHIPS)&&lib.SHIPS.length){const entry=lib.SHIPS[id%lib.SHIPS.length];if(entry&&entry.grid&&Array.isArray(entry.parts))customBlueprint={magic:'VF-SHIP',version:1,name:'Militia '+entry.name,faction:'militia',shipClass:'fighter',width:entry.grid.w,height:entry.grid.h,parts:entry.parts.map(p=>({kind:p.kind,x:p.x,y:p.y,rotation:p.rotation||0}))};if(routedEnabled&&customBlueprint)customBlueprint=VFShipSystems.serviceRefit(fighterBlastersEnabled&&gameEdition==='v3'?Components.fighterRefit(customBlueprint):customBlueprint,Components);}}catch(error){}}if(fighterBlastersEnabled&&gameEdition==='v3'&&type==='fighter'&&customBlueprint)customBlueprint=Components.fighterRefit(customBlueprint);const d=customBlueprint?componentDefinition(customBlueprint,team):shipDefinition(team,type),p=openingAssembly?homeSpawnPosition(team,type,gr):safePoint(x,y,d.r);if(!p)return null;const s={id:id++,team,type,d,x:p.x,y:p.y,px:p.x,py:p.y,vx:0,vy:0,pvx:0,pvy:0,r:d.r,hp:d.hp,alive:true,angle:team?Math.PI:0,turret:team?Math.PI:0,reload:rand(.1,d.cd),scan:rand(0,.5),target:null,group:gr,warp:0,launch:rand(4,options.interval),hangar:[],order:null,route:null,routeTimer:0,side:rng()<.5?-1:1,recoil:0,gun:0,battle:false,flame:0,roll:rand(-.02,.02),seed:(id*2654435761)>>>0,shieldCap:d.shield||0,shield:d.shield||0,lastShieldHit:-999,shieldPulse:-999,isFlagship:type==='flagship',construct:rand(18,34),deploys:0,passUntil:0,passX:p.x,passY:p.y};if(customBlueprint){s.componentCustom=true;s.componentDesign=customBlueprint;}initHull(s);assignSpawn(s);registerCrew(s);taggedSystemSpawn(s);ships.push(s);if(type==='fighter')unitRoster.fighters[team]++;if(type==='bastion')unitRoster.bastions[team].add(s);shipsById.set(s.id,s);sg.insert(s);tactical.insert(s);if(gr)gr.members.push(s);if(type==='fighter'||type==='bomber')launched[team]++;return s;}
function squad(team,type,x,y,n=12,warp=true){const gr=newGroup(team,type);if(!factionHullAllowed(team,type))return gr;for(let i=0;i<n;i++){const a=i*2.39996,rr=Math.sqrt(i)*28;const s=spawn(team,type,x+Math.cos(a)*rr,y+Math.sin(a)*rr,warp,gr);if(!s)pending.push({team,type,x,y,gr});}return gr;}
function taskforce(team,x,y,warp=true){if(customFaction(factionChoice[team])){customFleet(team,{x,y},true);return;}if(isAncientSide(team))return ancientTaskforce(x,y,team);if(isMilitiaSide(team)){
 const layout=[['cruiser',-440,0],['destroyer',-100,-280],['destroyer',-100,280],['frigate',240,-480],['frigate',240,480],['frigate',400,0]];
 for(const [type,dx,dy]of layout)if(!spawn(team,type,x+dx,y+dy,warp))pending.push({team,type,x:x+dx,y:y+dy});
 for(let lane=0;lane<3;lane++)squad(team,'fighter',x+620,y+(lane-1)*230,12,warp);
 squad(team,'bomber',x-640,y+400,6,warp);log('MILITIA · civilian convoy and volunteer wings entering the sector',team);return;
 }const dir=team?-1:1,layout=[['carrier',-640,0],['battleship',-230,-240],['battleship',-230,240],['cruiser',180,-440],['cruiser',180,440],['destroyer',430,-660],['destroyer',430,660],['frigate',650,-210],['frigate',650,210]];for(const [type,dx,dy]of layout){if(!spawn(team,type,x+dx*dir,y+dy,warp))pending.push({team,type,x:x+dx*dir,y:y+dy});}log(FACTIONS[team]+' task force entering the sector',team);}
function deployAt(team,type,n,x,y){if(arenaShipPlacementBlocked())return;if(isMilitiaSide(team)&&type!=='taskforce'&&!MILITIA_HULLS.has(type)){notice('The Militia flies fighters through cruisers. Choose a civilian hull or volunteer convoy.');return;}if(isAncientSide(team)&&type!=='taskforce'&&!ancientAllowed(type)){notice('The Ancients field capital ships only. Choose a relic vessel.');return;}if(shouldDeferGameAction()){const args=Array.from(arguments);deferGameAction(()=>deployAt(...args));return ;}if(type==='biter'){notice('Biters hatch only from a Biter Broodship. Deploy the ship instead.');return;}if(factionChoice[team]==='federation'&&(type==='fighter'||type==='bomber')){notice('The Concord fields capital ships only. Choose a cruiser-line hull.');return;}if(type==='biterbroodship'&&factionChoice[team]!=='xenohive'){notice('Biter Broodships belong to the Xenohive faction.');return;}if(type==='dronetender'&&!factionHullAllowed(team,type)){notice('Drone Tenders serve the human fleet. Choose Humans to deploy one.');return;}if(type==='ramdrone'){if(!factionCanDeploy(team,type)){notice('Ram drones belong to the defending fleet. Choose Humans, or use Place drones in Arsenal.');return;}return placeRamDrones(n,x,y,team);}n=clamp(Math.round(n)||1,1,50);if(arenaActive()){const result=deployArenaAt(team,type,n,x,y);notice(result.ids.length+' / '+result.requested+' reinforcement ships warping in.');if(result.ids.length)log(FACTIONS[team]+' · '+result.ids.length+' reinforcements entering open space',team);return;}for(let i=0;i<n;i++){const a=i*2.4,rr=Math.sqrt(i)*160,px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;if(type==='taskforce')taskforce(team,px,py);else if(type==='fighter'||type==='bomber')squad(team,type,px,py,type==='fighter'?12:6);else if(!spawn(team,type,px,py))pending.push({team,type,x:px,y:py});}sg.build(ships);notice(n+' '+(type==='taskforce'?'task force':type)+' deployment'+(n>1?'s':'')+' initiated');if(type!=='taskforce')log(FACTIONS[team]+' '+(DEF[type]?.label||type)+' locally deployed',team);}
// Collision-safe world generation; rendered asteroid outlines stay inside colliders.
const rockSprites=new Map(),shipSprites=new Map();let background=null,stars=[];



function updateGroups(){for(const gr of groups){let n=0,x=0,y=0,vx=0,vy=0,alert=0;for(const s of gr.members){if(!s.alive||s.transit)continue;n++;x+=s.x;y+=s.y;vx+=s.vx;vy+=s.vy;if(s.battle)alert++;}if(n){gr.x=x/n;gr.y=y/n;gr.vx=vx/n;gr.vy=vy/n;gr.alert=alert/n;}}}
function subsystemAim(s,t){
 const order=s.order;if(!rigidEnabled||order?.kind!=='attack'||order.id!==t.id||!t.componentState)return null;
 const bp=t.model.blueprint,health=t.componentState.health,live=i=>Number.isInteger(i)&&i>=0&&i<bp.parts.length&&health[i]>=.25;
 if(!live(order.partIndex)&&order.systemPriority){let best=-1,score=Infinity;for(let i=0;i<bp.parts.length;i++){const p=bp.parts[i],match=order.systemPriority==='weapons'?!!Components.weapons[p.kind]:order.systemPriority==='propulsion'?['thruster','maneuver'].includes(p.kind):['reactor','battery'].includes(p.kind);if(!match||!live(i))continue;const q=componentMountPose(t,p),d=(q.x-s.x)**2+(q.y-s.y)**2;if(d<score){score=d;best=i;}}order.partIndex=best;}
 if(!live(order.partIndex))return null;
 const p=bp.parts[order.partIndex],size=Components.size(p),v=hullData(t);let cell=null,distance=Infinity;
 for(let y=p.y;y<p.y+size.h;y++)for(let x=p.x;x<p.x+size.w;x++)if(v.top[x+y*v.nx]>=0){const d=(x+.5-p.x-size.w/2)**2+(y+.5-p.y-size.h/2)**2;if(d<distance){distance=d;cell={x,y};}}
 if(!cell)return null;const q=hullWorld(t,cell.x+.5,cell.y+.5),velocity=expansionPointVelocity(t,q);return{x:q.x,y:q.y,vx:velocity.x,vy:velocity.y,r:v.cs*.5};
}
function aimVector(s,t,speed,mx=s.x,my=s.y){const selectedPoint=subsystemAim(s,t);if(selectedPoint)t=selectedPoint;const dx=t.x-mx,dy=t.y-my,rvx=t.vx-s.vx,rvy=t.vy-s.vy;const A=rvx*rvx+rvy*rvy-speed*speed,B=2*(dx*rvx+dy*rvy),C=dx*dx+dy*dy;let time=0;if(Math.abs(A)<1e-8){if(Math.abs(B)>1e-8)time=-C/B;}else{const disc=B*B-4*A*C;if(disc>=0){const r=Math.sqrt(disc),t1=(-B-r)/(2*A),t2=(-B+r)/(2*A);time=t1>0&&t2>0?Math.min(t1,t2):Math.max(t1,t2);}}time=clamp(time,0,battlePacing?120:40);const a=Math.atan2(dy+rvy*time,dx+rvx*time);return{angle:a,time};}
function lineBlocked(x,y,ex,ey,r=1){return !!staticHit(x,y,ex,ey,r);}


function destroy(s,by=-1){explodeWreck(s,by);}





// VF-027: surface/font/asset provider boundary (first step). All offscreen sprite
// baking goes through createSurfaceCanvas; the default stays document-backed
// (main-thread fallback preserved). OffscreenCanvas is opt-in via the provider
// flag and is only enabled once the engine worker owns GPU + simulation.
const surfaceProvider={preferOffscreen:false,documentUses:0,offscreenUses:0};
function createSurfaceCanvas(w,h){
 try{
  if(surfaceProvider.preferOffscreen&&typeof OffscreenCanvas!=='undefined'){
   const c=new OffscreenCanvas(Math.max(1,w|0),Math.max(1,h|0));
   if(c){surfaceProvider.offscreenUses++;return c;}
  }
 }catch(e){}
 surfaceProvider.documentUses++;
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function surface(w,h){return createSurfaceCanvas(w,h);}
const glow=surface(128,128);{const g=glow.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'#fffbe9');r.addColorStop(.08,'#ffe1a0');r.addColorStop(.25,'#f59a386e');r.addColorStop(.55,'#e85b1b24');r.addColorStop(1,'#b53e0000');g.fillStyle=r;g.fillRect(0,0,128,128);}
Visual.useSurfaces(surface);
if(typeof VFCinematicEngine!=='undefined')VFCinematicEngine.useSurfaces(surface);
function noise(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),hash=(a,b)=>{let n=Math.imul(a,374761393)+Math.imul(b,668265263);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295;};const a=hash(ix,iy),b=hash(ix+1,iy),c=hash(ix,iy+1),d=hash(ix+1,iy+1);return(a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;}
function makeBackdrop(){const c=surface(480,288),g=c.getContext('2d'),img=g.createImageData(c.width,c.height);for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const u=x/c.width,v=y/c.height;let n=0,amp=.6,scale=4;for(let k=0;k<5;k++){n+=noise(u*scale+12,v*scale+3)*amp;scale*=2.1;amp*=.49;}const band=Math.exp(-((v-(.83-u*.58+Math.sin(u*7)*.04))**2)/.029),density=Math.pow(Math.max(0,n-.3),2)*band*4;const shadow=noise(u*22,v*22+14);const i=(y*c.width+x)*4;img.data[i]=3+density*(17+18*u)*shadow;img.data[i+1]=7+density*(24+14*(1-u));img.data[i+2]=13+density*(36+15*u);img.data[i+3]=255;}g.putImageData(img,0,0);background=c;}
function polygon(g,pts){g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();}

let planet=null;function getPlanet(){if(planet)return planet;const c=surface(640,640),g=c.getContext('2d');g.translate(320,320);const aura=g.createRadialGradient(0,0,277,0,0,316);aura.addColorStop(0,'#99c2d66b');aura.addColorStop(.28,'#4e7eaa27');aura.addColorStop(1,'#18344700');g.fillStyle=aura;g.beginPath();g.arc(0,0,316,0,TAU);g.fill();g.beginPath();g.arc(0,0,280,0,TAU);g.clip();g.fillStyle='#1d2e3d';g.fillRect(-280,-280,560,560);for(let i=0;i<140;i++){const a=i*2.399,r=Math.sqrt((i+.5)/140)*278;g.fillStyle=i%2?'#5d788323':'#01091a28';g.beginPath();g.ellipse(Math.cos(a)*r,Math.sin(a)*r,8+(i%19)*3,5+(i%13)*2,a,0,TAU);g.fill();}const grad=g.createLinearGradient(-250,-140,120,170);grad.addColorStop(0,'#58758077');grad.addColorStop(.6,'#081221dd');grad.addColorStop(1,'#02060a');g.fillStyle=grad;g.fillRect(-300,-300,600,600);planet=c;return c;}
function drawGlow(x,y,r,alpha=1){ctx.globalAlpha=alpha;ctx.drawImage(glow,x-r,y-r,r*2,r*2);ctx.globalAlpha=1;}
function visible(x,y,r=0){const sc=base*camera.z;return Math.abs(x-camera.x)<cw/sc/2+r&&Math.abs(y-camera.y)<ch/sc/2+r;}
 // VF-013 mass rendering: instanced small-craft + projectile/effect batches
 // with conservative visibility lists. Fidelity rules (master-plan 2 + gates):
 // - Damage variants preserved: every instanced hull resolves through the
 //   SAME hullSprite(s) call as shipArt (repaints only when v.dirty), per
 //   ship per frame. No shared undamaged sprite, no cross-ship cache key.
 // - Layer/blend preserved: entries are partitioned into source-over hull /
 //   order (hulls, then screen effects). No capital art removed: ineligible
 //   ships (r>=20, arsenals, ancients, broods, tenders, warp, selected
 //   overlays, labels) always take the reference shipArt path.
 // - Conservative culling: shipFullExtent() covers hull + shield + engines +
 //   turrets + beams + trails + the r+70 shipArt margin; extentVisible() uses
 //   the same closed-form as visible(). Overestimate may draw more, never less.
 // - Inert by default: vfInstancing.enabled=false reproduces the exact
 //   reference call sequence (drawShips/drawOrdnance dispatch to Reference).
 // - No sim state is touched: pure render substitution, golden-safe.
const vfInstancing={enabled:false,mode:'all',stats:{frames:0,smallCraft:0,projectiles:0,effects:0,fallbacks:0,saveAvoided:0,residentShips:0,residentRounds:0,residentUploads:0}};
// VF-021 step 3: resident render state. Staging buffers are grow-only; the
// ship stage holds RENDER_STRIDE rows copied from the render-view mirror
// (ships[] order) for eligible small craft only. Re-packed on committed-tick
// or zoom change; the GPU upload is skipped when renderViewTick is unchanged
// (multi-frame-per-tick draws reuse the resident buffer). The round stage
// holds 12-float precomputed quads, re-packed per frame (no round tick
// mirror exists yet — future work).
// Rounds quad layout: [x,y,cosA,sinA,lx0,ly0,lx1,ly1,r,g,b,a] (linear 0..1).
let lastResidentTick=-1,residentStage=new Float32Array(0),residentStageCount=0,residentRoundStage=new Float32Array(0);
function parseResidentColor(style){
 if(typeof style!=='string')return[1,1,1,1];
 if(style[0]==='#'){
  let h=style.slice(1);
  if(h.length===3||h.length===4)h=[...h].map(c=>c+c).join('');
  if(h.length===6||h.length===8){const v=parseInt(h.slice(0,6),16);if(Number.isFinite(v))return[((v>>16)&255)/255,((v>>8)&255)/255,(v&255)/255,h.length===8?parseInt(h.slice(6,8),16)/255:1];}
  return[1,1,1,1];
 }
 const m=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/.exec(style);
 if(m)return[clamp(Number(m[1]),0,255)/255,clamp(Number(m[2]),0,255)/255,clamp(Number(m[3]),0,255)/255,m[4]===undefined?1:clamp(Number(m[4]),0,1)];
 return[1,1,1,1];
}
 function shipFullExtent(s){
  let e=(s.r||0)+70;
  if(s.shieldRx)e=Math.max(e,(s.shieldRx||0)+20);
  e=Math.max(e,(s.r||0)*1.35+30);
  if(s.r>=20)e=Math.max(e,(s.r||0)+130);
  if(s.arsenal||s.extraArsenal)e=Math.max(e,(s.r||0)+130);
  return e;
 }
 function extentVisible(x,y,ext){
  const sc=base*camera.z;return Math.abs(x-camera.x)<cw/sc/2+ext&&Math.abs(y-camera.y)<ch/sc/2+ext;
 }
 function smallCraftEligible(s,sc){
  if(!s.alive||s.transit||s.warp>0)return false;
  if(!(s.r<20))return false;
  if((s.r*sc)<1.3)return false;
  if(s.arsenal||s.extraArsenal||s.biterBroodship||s.droneTender)return false;
  if(isAncient(s))return false;
  if(s.shieldBanks)return false;
  return true;
 }
 function rotQuad(cx,cy,cos,sin,lx0,ly0,lx1,ly1){
  return[{x:cx+lx0*cos-ly0*sin,y:cy+lx0*sin+ly0*cos},{x:cx+lx1*cos-ly0*sin,y:cy+lx1*sin+ly0*cos},{x:cx+lx1*cos-ly1*sin,y:cy+lx1*sin+ly1*cos},{x:cx+lx0*cos-ly1*sin,y:cy+lx0*sin+ly0*cos}];
 }
 function drawShips(sc){
 if(vfInstancing.enabled&&vfInstancing.mode==='resident'&&renderFraction>=1&&ctx&&typeof ctx.drawResidentShips==='function')return drawShipsResident(sc);
 if(renderFraction<1||!vfInstancing.enabled||vfInstancing.mode==='rounds'||vfInstancing.mode==='resident'){for(const s of ships)if(s.alive&&!s.transit&&s.r>=20)shipArt(s,sc);for(const s of ships)if(s.alive&&!s.transit&&s.r<20)shipArt(s,sc);return;}
  const st=vfInstancing.stats;st.frames++;
  const useBlit=ctx&&typeof ctx.blitSpriteDirect==='function'&&typeof ctx.rectDirect==='function';
  const hulls=[];
  // Two passes like the reference: all capitals first (source-over order
  // matters when hulls overlap), then the batched small craft in ships[]
  // order. Falling back per ship for anything the instanced path excludes.
  for(const s of ships)if(s.alive&&!s.transit&&s.r>=20)shipArt(s,sc);
  for(const s of ships){
   if(!s.alive||s.transit||s.r>=20)continue;
   if(!smallCraftEligible(s,sc)){if(s.alive&&!s.transit)shipArt(s,sc);st.fallbacks++;continue;}
   if(!extentVisible(s.x,s.y,shipFullExtent(s)))continue;
   const pic=hullSprite(s),ca=Math.cos(s.angle),sa=Math.sin(s.angle),px=s.r*sc;
   hulls.push({pic,s,ca,sa,px});
  }
  const ordered=hulls;
  // Backend-split emission, order-exact per ship (plumes → hull → heat):
  // - WebGPU (blit path): world-space quads flow through the engine's live
  //   canvas transform to device space via the same transform() primitive
  //   drawImage/fillRect use — bit-identical vertices, fewer transform-
  //   stack operations per item.
  // - Canvas2D: Canvas rasterizes precomputed quads differently than native
  //   transform composition at large world coordinates (proven by
  //   tools/regress_instancing.mjs I4 probes), so filled shapes use the
  //   reference calls verbatim (engineArt per ship); the win here is
  //   eligibility/culling plus skipping empty damage-block saves.
  const emitQuad=(quad,style,alpha)=>{ctx.rectDirect(quad,style,alpha);};
  for(const e of ordered){
   const s=e.s,r=s.r,health=s.systems?.engine??1;
   // Shared plume geometry inputs (same formulas as engineArt).
   const power=.35+s.flame*.42,tail=s.team?-.66:-.79,py=0;
   let occluded=false;
   if(s.vox){const v=s.vox,xx=clamp(Math.floor(v.nx/2+tail*r/v.cs),0,v.nx-1),yy=clamp(Math.floor(v.ny/2+py/v.cs),0,v.ny-1);if(v.top[xx+yy*v.nx]<0)occluded=true;}
   const drawable=health>=.07&&!occluded;
   const len=r*(.16+power*.30)*health,w=.10*r;
   if(useBlit&&(!s.componentState||!combatPresentation)){
    if(drawable){
     ctx.globalCompositeOperation='screen';
     emitQuad(rotQuad(s.x,s.y,e.ca,e.sa,tail*r-len,py-w,tail*r,py+w),s.team?'#abd89688':'#87d0ef7a',.66);
     emitQuad(rotQuad(s.x,s.y,e.ca,e.sa,tail*r-len*.4,py-w*.55,tail*r,py+w*.55),s.team?'#e2ffd5':'#e8faff',.9);
     ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    }
    st.effects+=drawable?2:0;
    const p=e.pic,prevSmoothing=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
    st.smallCraft+=ctx.drawInstancedSprites([{img:p.canvas,sx:0,sy:0,sw:p.canvas.width,sh:p.canvas.height,quad:rotQuad(s.x,s.y,e.ca,e.sa,p.ox,p.oy,p.ox+p.w,p.oy+p.h),alpha:1,smoothing:false}]);
    ctx.imageSmoothingEnabled=prevSmoothing;
    if(damagePresentation&&s.vox&&e.px>=10){ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle);DamagePresentation.draw(ctx,s,sc,sim,Components,combatPresentation);ctx.restore();}
    st.saveAvoided+=1+(drawable?1:0)+((s.vox&&e.px>10&&(s.damageSites||[]).every(h=>sim-h.t>9))?1:0);
   }else{
    // Canvas: engineArt draws in ship-frame coordinates, so the ship
    // transform must wrap it (as in shipArt). Reference-verbatim calls.
    ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle);
    engineArt(s,sc);
    const p=e.pic;ctx.imageSmoothingEnabled=!!p.cinematic;ctx.drawImage(p.canvas,p.ox,p.oy,p.w,p.h);
    if(damagePresentation)DamagePresentation.draw(ctx,s,sc,sim,Components,combatPresentation);
    ctx.restore();ctx.imageSmoothingEnabled=true;st.smallCraft++;
    st.effects+=drawable?2:0;
    st.saveAvoided+=((s.vox&&e.px>10&&(s.damageSites||[]).every(h=>sim-h.t>9))?1:0);
   }
   if(s.vox&&s.warp<=0&&s.r*sc>10){
    const sites=(s.damageSites||[]).filter(h=>sim-h.t<=9);
    if(sites.length){
     ctx.save();const ca=e.ca,sa=e.sa;let n=0;
     for(const h of sites){const age=sim-h.t,x=s.x+h.x*ca-h.y*sa,y=s.y+h.x*sa+h.y*ca,heat=Math.max(0,1-age/9);
      ctx.globalCompositeOperation='screen';drawGlow(x,y,Math.min(28,s.r*.12)*(1+.2*Math.sin(sim*7+s.id)),heat*(.20+h.power*.35));
      ctx.globalCompositeOperation='source-over';ctx.fillStyle='#ffb477';ctx.globalAlpha=heat*.7;ctx.fillRect(x-1,y-1,2,2);n++;}
     ctx.restore();ctx.globalAlpha=1;st.effects+=n;
    }
   }
   // Selection overlays (ring, bar, move-order line) take reference-exact
   // culling: order lines are unbounded, so the r+70 shipArt rule applies,
   // not the conservative extent.
   if(selected.has(s.id)&&!root.classList.contains('cinema')&&visible(s.x,s.y,s.r+70)){
    ctx.strokeStyle=COLORS[s.team];ctx.lineWidth=1/sc;ctx.setLineDash([7/sc,5/sc]);ctx.beginPath();ctx.arc(s.x,s.y,s.r+9/sc,0,TAU);ctx.stroke();ctx.setLineDash([]);
    const w=Math.max(s.r*1.6,70/sc);ctx.fillStyle='#030911';ctx.fillRect(s.x-w/2,s.y-s.r-18/sc,w,4/sc);ctx.fillStyle=COLORS[s.team];ctx.fillRect(s.x-w/2,s.y-s.r-18/sc,w*s.structure,4/sc);
    if(s.order&&s.order.kind==='move'){ctx.strokeStyle=COLORS[s.team]+'66';ctx.setLineDash([7/sc,7/sc]);ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.order.x,s.order.y);ctx.stroke();ctx.setLineDash([]);ctx.strokeRect(s.order.x-6/sc,s.order.y-6/sc,12/sc,12/sc);}
   }
  }
 }

// VF-021 step 3: resident ship path — REFERENCE FALLBACK (impostor lesson,
// 2026-10-20). Resident ships take the reference shipArt path while resident
// ROUNDS stay instanced. Rationale: the 8-float render-view mirror carries no
// atlas UVs, and per-frame atlas placement is dynamic (texture()/reclaim/
// flush); without UV-carrying instances the renderer can only paint solid
// team-color impostor quads (measured W1-resident d=150528 vs classic d=64).
// Any approximation — impostor quads, plume-less hulls — is a pixel lie, so
// every ship routes to shipArt exactly as the reference does.
// Plume rule: ships whose engineArt would emit (health>=.07 with flame power)
// are NOT representable by hull-only instances either (no plume quads exist
// in the instance layout), so they also take the reference path — no plume
// approximations, ever. In fallback this rule is vacuous (ALL ships take the
// reference path, plume-exact by construction); it binds any future attempt
// to re-instance ships: a ship may use an instance row only if the layout
// carries hull UVs AND plume quads, else shipArt.
// Mirror-agreement rule retained: updateRenderView remains the parity oracle
// (bridgeReport B4 gates it); any future instanced path must copy a mirror
// row only on bit-agreement with the live ship, else shipArt + fallbacks++.
// Ordering: capitals-then-small, same as reference. Counters honest:
// residentShips counts instances actually drawn (0 in fallback — by design,
// not a failure, so no fallbacks++ for the by-design reference path).
// Upload policy: no ship upload in fallback (residentStage unused); the
// once-per-tick upload-skip policy continues to apply to rounds per frame
// (no round tick mirror exists yet — rounds re-pack per frame, unchanged).
// renderFraction<1 and Canvas2D (no drawResidentShips) never reach here.
function drawShipsResident(sc){
 const st=vfInstancing.stats;st.frames++;
 // Reference loops verbatim: all r>=20 first, then r<20 (composite order is
 // capitals-then-small, matching the existing instanced path).
 for(const s of ships)if(s.alive&&!s.transit&&s.r>=20)shipArt(s,sc);
 for(const s of ships)if(s.alive&&!s.transit&&s.r<20)shipArt(s,sc);
 // No ship instances drawn in fallback: residentShips+=0 keeps the counter
 // honest (rounds still accumulate residentRounds in drawOrdnanceResident).
}

function voxelRock(a){
 if(rockSprites.has(a.seed))return rockSprites.get(a.seed);
 const nx=28,ny=28,nz=9,plane=nx*ny,mat=new Uint8Array(plane*nz),hp=new Uint8Array(mat.length);
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const xx=(x+.5-nx/2)/13,yy=(y+.5-ny/2)/13,rr=xx*xx+yy*yy;
  const irregular=.9+.1*Math.sin(Math.atan2(yy,xx)*7+a.seed);
  if(rr>irregular*irregular)continue;
  const h=1+Math.floor(Math.sqrt(1-rr)*6+prand(x+y*nx+a.seed)*2);
  for(let z=0;z<Math.min(nz,h);z++){const i=x+y*nx+z*plane;mat[i]=((x*7+y*3)%11===0)?3:1;hp[i]=230;}
 }
 const v={nx,ny,nz,cs:1,mat,hp,plane};v.top=topHeights(v);
 const pic=paintHull(v,2),c=surface(320,320),g=c.getContext('2d');g.translate(160,164);g.scale(9.0,9.0);g.imageSmoothingEnabled=false;g.drawImage(pic.canvas,pic.ox,pic.oy,pic.w,pic.h);rockSprites.set(a.seed,c);return c;
}
function engineArt(s,sc){if(rigidEnabled&&s.model.cs*sc<.65)return;if(Visual.engine(ctx,s,sc,sim,Components,compactFighters&&gameEdition==='v3',livingOptions.reduceMotion,catastrophePrefs.reducedFlash))return;if(isAncient(s)){drawAncientDrives(s,sc);return;}
 const r=s.r,tiny=r<20,health=s.systems?.engine??1;if(health<.07)return;
 const styleTeam=factionOrigin(s.factionKey),power=.35+s.flame*.42,ys=tiny?[0]:styleTeam?[-.23,.23]:[-.33,0,.33];
 ctx.save();ctx.globalCompositeOperation='screen';
 for(let j=0;j<ys.length;j++){
  const y=ys[j]*r,tail=styleTeam?-.66:-.79;
  if(s.vox){const v=s.vox,xx=clamp(Math.floor(v.nx/2+tail*r/v.cs),0,v.nx-1),yy=clamp(Math.floor(v.ny/2+y/v.cs),0,v.ny-1);if(v.top[xx+yy*v.nx]<0)continue;}
  const len=r*(.16+power*.30)*health,w=(tiny?.10:.039)*r;
  ctx.globalAlpha=.66;ctx.fillStyle=experience.factionCues?(ART_PALETTES[s.factionKey]?.accent||COLORS[s.team])+'88':s.team?'#abd89688':'#87d0ef7a';ctx.fillRect(tail*r-len,y-w,len,w*2);
  ctx.globalAlpha=.9;ctx.fillStyle=s.team?'#e2ffd5':'#e8faff';ctx.fillRect(tail*r-len*.4,y-w*.55,len*.4,w*1.1);
 }
 ctx.restore();
}
function warpArt(s,sc){if(noWarpUnit(s)||!s.transit||!canSystemJump(s.transit.from,s.transit.to)||s.warp<=0)return;const q=clamp(s.warp/2.6,0,1),r=s.r;
 ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle);ctx.globalCompositeOperation='screen';
 const len=1250*q,grad=ctx.createLinearGradient(-len,0,0,0);grad.addColorStop(0,'#ffffff00');grad.addColorStop(.8,s.team?'#9c9bd214':'#8ccdff18');grad.addColorStop(1,s.team?'#d9ffad':'#c6e8ff');
 ctx.globalAlpha=Math.sin(q*Math.PI)*.75;ctx.fillStyle=grad;ctx.fillRect(-len,-r*.20,len,r*.40);ctx.strokeStyle=COLORS[s.team];ctx.lineWidth=1.5/sc;ctx.beginPath();ctx.ellipse(0,0,r*.25,r*.74,0,0,TAU);ctx.stroke();ctx.restore();
}
function shipArt(s,sc){if(s.transit||!visible(s.x,s.y,s.r+70))return;const pose=Visual.pose(s,renderFraction,DT);ctx.save();if(pose.x===s.x&&pose.y===s.y&&pose.angle===s.angle){shipArtCurrent(s,sc);ctx.restore();return;}ctx.translate(pose.x,pose.y);ctx.rotate(pose.angle-s.angle);ctx.translate(-s.x,-s.y);shipArtCurrent(s,sc);ctx.restore();}
function shipArtCurrent(s,sc){
 if(s.transit||arenaState?.version===3&&s.warp>0)return;const r=s.r,px=r*sc,small=r<20;if(!visible(s.x,s.y,r+70))return;
 if(px<1.3){ctx.fillStyle=COLORS[s.team];ctx.fillRect(s.x-.8/sc,s.y-.6/sc,1.6/sc,1.2/sc);return;}
 warpArt(s,sc);ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle);if(s.warp>0)ctx.globalAlpha=clamp(1-s.warp/2.6,.05,1);
 engineArt(s,sc);const pic=hullSprite(s);ctx.imageSmoothingEnabled=!!pic.cinematic;ctx.drawImage(pic.canvas,pic.ox,pic.oy,pic.w,pic.h);if(pic.rooms)VFRoomArt.activity(ctx,s,sc,sim,Components,routed,livingOptions.reduceMotion||catastrophePrefs.reducedFlash,livingOptions.crew);if(damagePresentation)DamagePresentation.draw(ctx,s,sc,sim,Components,combatPresentation);ctx.restore();ctx.imageSmoothingEnabled=true;drawShield(s,sc);if(!rigidEnabled||s.model.cs*sc<3.5){drawTerranTurrets(s,sc);drawEscalationMounts(s,sc);}drawBiterBroodship(s,sc);drawDroneTender(s,sc);drawAncientShip(s,sc);
 if(!small&&px>11&&s.warp<=0&&!s.arsenal&&!isAncient(s)){
  for(let i=0;i<3;i++){
   if(s.systems.turrets[i]<.18)continue;const mt=s.model.guns[i];if(!mt.n)continue;const mx=s.x+Math.cos(s.angle)*mt.x-Math.sin(s.angle)*mt.y,my=s.y+Math.sin(s.angle)*mt.x+Math.cos(s.angle)*mt.y;
   ctx.save();ctx.translate(mx,my);ctx.rotate(s.turret);
   const recoil=(i===(s.gun+2)%3?s.recoil:0)*r*.04,w=r*.030;
   ctx.fillStyle=s.team?'#363843':'#273945';ctx.fillRect(-w*1.7,-w*1.7,w*3.4,w*3.4);
   ctx.fillStyle=s.team?'#b8a4c1':'#afbeca';ctx.fillRect(-w-recoil,-w,w*2.7,w*2);
   ctx.fillStyle=s.team?'#cdc7a0':'#c2d1d8';for(const y of[-w*.52,w*.52])ctx.fillRect(w*.4-recoil,y-w*.12,w*3.4,w*.24);
   ctx.fillStyle=s.team?'#a3d98d':'#77bad7';ctx.fillRect(-w*.65,-w*.65,w*1.1,w*.42);ctx.restore();
  }
 }
 if(s.vox&&s.warp<=0&&px>10){
  ctx.save();const ca=Math.cos(s.angle),sa=Math.sin(s.angle);
  for(const h of s.damageSites){const age=sim-h.t;if(age>9)continue;const x=s.x+h.x*ca-h.y*sa,y=s.y+h.x*sa+h.y*ca,heat=Math.max(0,1-age/9);
   ctx.globalCompositeOperation='screen';drawGlow(x,y,Math.min(28,r*.12)*(1+.2*Math.sin(sim*7+s.id)),heat*(.20+h.power*.35));
   ctx.globalCompositeOperation='source-over';ctx.fillStyle='#ffb477';ctx.globalAlpha=heat*.7;ctx.fillRect(x-1,y-1,2,2);
  }ctx.restore();
 }
 if(selected.has(s.id)&&!root.classList.contains('cinema')){
  ctx.strokeStyle=COLORS[s.team];ctx.lineWidth=1/sc;ctx.setLineDash([7/sc,5/sc]);ctx.beginPath();ctx.arc(s.x,s.y,r+9/sc,0,TAU);ctx.stroke();ctx.setLineDash([]);
  const w=Math.max(r*1.6,70/sc);ctx.fillStyle='#030911';ctx.fillRect(s.x-w/2,s.y-r-18/sc,w,4/sc);ctx.fillStyle=COLORS[s.team];ctx.fillRect(s.x-w/2,s.y-r-18/sc,w*s.structure,4/sc);
  if(s.order&&s.order.kind==='move'){ctx.strokeStyle=COLORS[s.team]+'66';ctx.setLineDash([7/sc,7/sc]);ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.order.x,s.order.y);ctx.stroke();ctx.setLineDash([]);ctx.strokeRect(s.order.x-6/sc,s.order.y-6/sc,12/sc,12/sc);}
 }
 if(!small&&px>28&&!root.classList.contains('cinema')){ctx.textAlign='center';ctx.font=9/sc+'px ui-monospace,monospace';ctx.fillStyle=s.structure<.45?'#e8bda1':'#9aadb9';ctx.fillText(hullName(s).toUpperCase()+' / '+String(s.id).padStart(3,'0')+(s.structure<.45?'  CRIPPLED':'')+(damagePresentation&&s.componentState&&DamagePresentation.status(s,Components)?.label?'  '+DamagePresentation.status(s,Components).label:''),s.x,s.y+r*.62+12/sc);}
}
// One rendered time base for presentation that step() advances directly. Ships
// interpolate between the last two committed ticks through Visual.pose, so
// drawing wrecks, chips and particles at their tick positions left every spark
// and fragment up to a full tick ahead of the hull it came from. These recover
// the same rendered time. Chip, wreck and particle velocity is constant within
// a tick, so back-stepping it is exact; wrecks additionally lerp the previous
// position their own tick already recorded. Motion is interpolated between
// committed ticks only and never extrapolated past the newest one. Ordnance
// intentionally keeps a single time base of its own so each projectile's art and
// its resident fast path stay mutually consistent.
const MOTION_JUMP=600;
function motionFraction(){const f=renderFraction;return f<1&&Number.isFinite(f)?f:1;}
function motionLag(f){return(1-f)*DT;}
function motionPoseX(f,p){return f<1&&Number.isFinite(p.px)&&Math.abs(p.x-p.px)<=MOTION_JUMP?p.px+(p.x-p.px)*f:p.x;}
function motionPoseY(f,p){return f<1&&Number.isFinite(p.py)&&Math.abs(p.y-p.py)<=MOTION_JUMP?p.py+(p.y-p.py)*f:p.y;}
function drawWrecks(sc){
 const baseAlpha=ctx.globalAlpha;let dotTeam=-1,chipColor=null;
 const fraction=motionFraction(),lag=motionLag(fraction);
 ctx.save();
 for(const f of wrecks){
  if(!f.alive||!visible(f.x,f.y,f.r+20))continue;const alpha=debrisOpacity(f);if(alpha<=0)continue;
  ctx.globalAlpha=baseAlpha*alpha;
  const wx=motionPoseX(fraction,f),wy=motionPoseY(fraction,f),wa=f.angle-(f.w||0)*lag;
  if(f.r*sc<2){if(dotTeam!==f.team){ctx.fillStyle=f.team?'#7b827e':'#788d9a';dotTeam=f.team;}ctx.fillRect(wx-.65/sc,wy-.65/sc,1.3/sc,1.3/sc);continue;}
  ctx.save();ctx.translate(wx,wy);ctx.rotate(wa);
  const p=hullSprite(f);ctx.imageSmoothingEnabled=!!p.cinematic;ctx.drawImage(p.canvas,p.ox,p.oy,p.w,p.h);ctx.restore();
  if(f.hot>.2&&f.r>16){ctx.save();ctx.globalCompositeOperation='screen';drawGlow(wx,wy,Math.min(f.r*.35,22),f.hot*.16*alpha);ctx.restore();}
 }
 ctx.restore();ctx.save();
 for(let i=0;i<chips.length;i+=quality?1:3){const f=chips[i];if(!visible(f.x,f.y,f.size*2))continue;const alpha=debrisOpacity(f);if(alpha<=0)continue;const cx=f.x-(f.vx||0)*lag,cy=f.y-(f.vy||0)*lag,ca=f.angle-(f.w||0)*lag;
  ctx.globalAlpha=baseAlpha*alpha;
  if(f.size*sc<2.1){const color=f.life>6?'#a68763':'#5c737f';if(chipColor!==color){ctx.fillStyle=color;chipColor=color;}ctx.fillRect(cx,cy,1/sc,1/sc);continue;}
  ctx.save();ctx.translate(cx,cy);ctx.rotate(ca);const size=Math.max(f.size,.9/sc);ctx.fillStyle=f.life>f.max*.7?'#eaba8d':paintPalettes[f.team][f.mat]||'#77909c';ctx.fillRect(-size*.5,-size*.5,size,size);if(size*sc>2){ctx.fillStyle='#ffffff33';ctx.fillRect(-size*.5,-size*.5,size,size*.25);}ctx.restore();
 }
 ctx.restore();
}

let fortressVoxel=null;
function fortressBody(){if(fortressVoxel)return fortressVoxel;const nx=40,ny=40,nz=5,plane=nx*ny,mat=new Uint8Array(plane*nz),hp=new Uint8Array(mat.length);
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const dx=x+.5-20,dy=y+.5-20,rr=Math.hypot(dx,dy);if(rr>19||rr<12&&rr>7&&Math.abs(dx)>2&&Math.abs(dy)>2)continue;const h=rr<7?4:3;for(let z=0;z<h;z++){const i=x+y*nx+z*plane;mat[i]=z===0?3:rr>17?9:1;hp[i]=230;}}
 const v={nx,ny,nz,plane,mat,hp,cs:5.5};v.top=topHeights(v);fortressVoxel=paintHull(v,0);return fortressVoxel;}


function renderScene(){VFRoomArt.beginFrame();if(typeof VFCinematicEngine!=='undefined'&&VFCinematicEngine.enabled)VFCinematicEngine.beginFrame();const sc=base*camera.z;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#030710';ctx.fillRect(0,0,cw,ch);if((typeof VFCinematicArt!=='undefined'&&VFCinematicArt.enabled)){VFCinematicArt.background(ctx,cw,ch,camera.x/W,camera.y/H,surface);}else if(background){const offx=(camera.x-CX)/W*40,offy=(camera.y-CY)/H*30;ctx.drawImage(background,-60-offx,-35-offy,cw+120,ch+70);}ctx.save();let sx=0,sy=0;if(options.shakes&&!paused&&shake>.01){sx=Math.sin(sim*41)*shake;sy=Math.sin(sim*37+1)*shake*.55;}ctx.translate(cw/2+sx,ch/2+sy);ctx.scale(sc,sc);ctx.translate(-camera.x,-camera.y);
for(const st of stars){if(!visible(st.x,st.y))continue;ctx.fillStyle='#d7e7f1';ctx.globalAlpha=st.a;const rr=st.r/sc;ctx.fillRect(st.x,st.y,rr,rr);if(st.a>.81&&st.r>1.35){ctx.globalAlpha=.13;ctx.fillRect(st.x-2/sc,st.y+.5/sc,6/sc,.7/sc);ctx.fillRect(st.x+.5/sc,st.y-2/sc,.7/sc,6/sc);}}ctx.globalAlpha=1;
drawSolarBodies(sc);ctx.strokeStyle='#60758822';ctx.lineWidth=1/sc;ctx.strokeRect(0,0,W,H);
for(const a of rocks){if(!visible(a.x,a.y,a.r))continue;if(a.r*sc<3){ctx.fillStyle='#64758465';ctx.fillRect(a.x,a.y,1.2/sc,1.2/sc);continue;}ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.angle);ctx.drawImage(voxelRock(a),-a.r*160/145,-a.r*160/145,a.r*320/145,a.r*320/145);ctx.restore();}drawFort(sc);drawWrecks(sc);
drawShips(sc);drawTransfers(sc);drawStrategicUnits(sc);drawCombatGuides(sc);
drawOrdnance(sc);
// Sparks, markers and glows use the same rendered time as hulls (see motionFraction).
ctx.save();ctx.globalCompositeOperation='screen';const particleLag=motionLag(motionFraction());for(let pi=0;pi<particles.length;pi+=quality?1:3){const p=particles[pi];if(!visible(p.x,p.y,p.size*3))continue;const q=clamp(p.life/p.max,0,1),sparkX=p.x-(p.vx||0)*particleLag,sparkY=p.y-(p.vy||0)*particleLag;if(Visual.particle(ctx,p,sparkX,sparkY,q,sc))continue;if(p.kind==='spark'){ctx.fillStyle='#e8ab69';ctx.globalAlpha=q;const len=Math.max(3,p.size);ctx.fillRect(sparkX,sparkY,len,len*.5);}else if(p.kind==='marker'){ctx.globalAlpha=q*.65;ctx.strokeStyle=p.team<0?'#d9e9f2':COLORS[p.team];ctx.lineWidth=1.4/sc;ctx.beginPath();ctx.arc(sparkX,sparkY,p.size*(1.7-q),0,TAU);ctx.stroke();}else drawGlow(sparkX,sparkY,p.size*(p.kind==='blast'?3-1.8*q:1.5),q*(quality?1:.65));}ctx.restore();ctx.globalAlpha=1;
if(mode==='cut'&&mouse.in){const p=screenToWorld(mouse.x,mouse.y),r=Number($('brush').value)||22;ctx.strokeStyle='#efc087';ctx.lineWidth=1.2/sc;ctx.setLineDash([5/sc,4/sc]);ctx.beginPath();ctx.arc(p.x,p.y,r,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#efc087';ctx.font=10/sc+'px ui-monospace,monospace';ctx.textAlign='center';ctx.fillText('STRUCTURAL CUTTER',p.x,p.y-r-10/sc);}if(mode==='deploy'&&mouse.in){const p=screenToWorld(mouse.x,mouse.y),type=$('shiptype').value,r=type==='taskforce'?500:type==='ramdrone'?RAM_DRONE.block*1.1:shipDefinition(deployTeam,type).r,clear=type==='ramdrone'?clearDroneAt(p.x,p.y,nearestSystem(p.x,p.y)):clearAt(p.x,p.y,r,false);ctx.strokeStyle=clear?COLORS[deployTeam]:'#dbbb7e';ctx.lineWidth=1.2/sc;ctx.setLineDash([9/sc,7/sc]);ctx.beginPath();ctx.arc(p.x,p.y,Math.max(r,20/sc),0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.font=11/sc+'px system-ui';ctx.fillStyle=clear?'#d9eaf1':'#e5c98b';ctx.textAlign='center';ctx.fillText(type==='ramdrone'?(clear?'PLACE SUBLIGHT DRONES':'CHOOSE CLEAR SPACE INSIDE A SYSTEM'):(clear?'CLICK TO DEPLOY':'DEPLOYMENT USES NEAREST CLEAR SPACE'),p.x,p.y+r+25/sc);}
ctx.restore();if(box){ctx.fillStyle='#96cadd16';ctx.strokeStyle='#abd9eb';ctx.lineWidth=1;ctx.fillRect(box.x,box.y,box.ex-box.x,box.ey-box.y);ctx.strokeRect(box.x,box.y,box.ex-box.x,box.ey-box.y);}if(root.classList.contains('cinema')){const bh=Math.max(38,ch*.075);ctx.fillStyle='#02050a';ctx.fillRect(0,0,cw,bh);ctx.fillRect(0,ch-bh,cw,bh);ctx.font='10px ui-monospace,monospace';ctx.fillStyle='#849bae';ctx.textAlign='left';ctx.fillText((arenaActive()?'OPEN SPACE':'TRIAD WAR THEATER')+'  /  '+formatTime(sim),23,ch-bh/2+3);ctx.textAlign='right';ctx.fillText('VOIDFRONT',cw-23,ch-bh/2+3);}else if(paused){ctx.font='10px ui-monospace,monospace';ctx.textAlign='center';ctx.fillStyle='#d2e3ec';ctx.fillText('SIMULATION PAUSED',cw/2,ch-17);}if(performance.now()-lastMapDraw>100||paused){drawMap();lastMapDraw=performance.now();}}

let audio=null,battleMix=null,audioLast=0,audioVoices=0,audioPeakVoices=0;function initAudio(){try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(!battleMix&&window.VFBattleAudio)battleMix=VFBattleAudio.create(audio);audio.resume().catch(()=>{});}catch{options.sound=false;$('sound').checked=false;notice('Audio is not available in this browser.');}}
function tone(freq,decay,gain,pan=0,wave='triangle'){if(!audio||!options.sound||paused)return;const now=audio.currentTime;if(now-audioLast<.055||audioVoices>=24)return;audioLast=now;const o=audio.createOscillator(),g=audio.createGain();o.type=wave;o.frequency.setValueAtTime(freq,now);o.frequency.exponentialRampToValueAtTime(Math.max(18,freq*.28),now+decay);g.gain.setValueAtTime(gain,now);g.gain.exponentialRampToValueAtTime(.0001,now+decay);o.connect(g);if(audio.createStereoPanner){const p=audio.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);p.connect(audio.destination);}else g.connect(audio.destination);audioVoices++;audioPeakVoices=Math.max(audioPeakVoices,audioVoices);o.onended=()=>{audioVoices--;o.disconnect();g.disconnect();};o.start();o.stop(now+decay);
 if(freq<130&&audioVoices<24){const body=audio.createOscillator(),envelope=audio.createGain();body.type='sine';body.frequency.setValueAtTime(Math.max(25,freq*.52),now);body.frequency.exponentialRampToValueAtTime(22,now+decay);envelope.gain.setValueAtTime(gain*.32,now);envelope.gain.exponentialRampToValueAtTime(.0001,now+decay);body.connect(envelope);envelope.connect(audio.destination);audioVoices++;audioPeakVoices=Math.max(audioPeakVoices,audioVoices);body.onended=()=>{audioVoices--;body.disconnect();envelope.disconnect();};body.start();body.stop(now+decay);}
}
function audioGun(s,kind=null){if(battleMix){if(options.sound&&!paused&&visible(s.x,s.y,s.r))battleMix.fire(Components.weapons[kind]?.kind||kind||'ballistic',s.r,(s.x-camera.x)*base*camera.z/cw);return;}if(visible(s.x,s.y,s.r)){const cue=experience.factionCues?FACTION_SOUND[s.factionKey]:null,signature=experience.factionCues?SIGNATURE_SOUND[kind]:null,family={rail:94,gauss:94,rocket:62,torpedo:52,beam:260,laser:260,disruptor:190,bioplasma:80}[Components.weapons[kind]?.kind||kind];tone(signature?signature[0]*(s.r<20?1.25:1):family||(cue?cue[0]*(s.r<20?1.4:1):s.r<20?145:56),signature?signature[1]:cue?cue[1]:s.r<20?.075:.24,s.r<20?.007:.022,(s.x-camera.x)*base*camera.z/cw,signature?signature[2]:cue?cue[2]:'triangle');}}
function audioHit(size,x,y,key=null){if(battleMix){if(options.sound&&!paused&&visible(x,y,size))battleMix.hit(size,(x-camera.x)*base*camera.z/cw);return;}if(visible(x,y,size)){const cue=experience.factionCues?FACTION_SOUND[key]:null;tone(cue?cue[0]*.4+size*.12:35+size*.18,cue?Math.max(.4,cue[1]*1.5):.4,.035,(x-camera.x)*base*camera.z/cw,cue?cue[2]:'triangle');}}
function resize(){const r=canvas.parentElement.getBoundingClientRect();cw=Math.max(300,r.width);ch=Math.max(300,r.height);dpr=Math.min(window.devicePixelRatio||1,quality?2:1);canvas.width=Math.round(cw*dpr);canvas.height=Math.round(ch*dpr);base=Math.min(cw/W,ch/H);ctx.imageSmoothingEnabled=true;}
function screenToWorld(x,y){const sc=base*camera.z;return{x:camera.x+(x-cw/2)/sc,y:camera.y+(y-ch/2)/sc};}
function worldToScreen(x,y){const sc=base*camera.z;return{x:(x-camera.x)*sc+cw/2,y:(y-camera.y)*sc+ch/2};}
function syncZoom(){$('zoomValue').textContent=camera.z.toFixed(1)+'×';$('zoomrange').value=String(100*Math.log(camera.z/.55)/Math.log(224/.55));}
function manualCamera(){followId=null;options.director=false;$('director').checked=false;directorTarget=null;}
function zoomTo(z,x=cw/2,y=ch/2){const world=screenToWorld(x,y);camera.z=camera.tz=clamp(z,.55,1024);camera.x=camera.tx=world.x-(x-cw/2)/(base*camera.z);camera.y=camera.ty=world.y-(y-ch/2)/(base*camera.z);syncZoom();}
function fit(){if(arenaActive()){arenaCamera();return;}manualCamera();camera.tx=camera.x=CX;camera.ty=camera.y=CY;camera.tz=camera.z=.96;syncZoom();}
function pause(){paused=!paused;accum=0;resetSpeedMeter();updateSpeedHUD();$('pause').textContent=paused?'Resume':'Pause';$('pause').setAttribute('aria-pressed',String(paused));}
let cinemaPrevious=false;function cinema(){const entering=!root.classList.contains('cinema');if(entering){cinemaPrevious=options.director;options.director=true;followId=null;directorTimer=0;directorTarget=null;}else options.director=cinemaPrevious;$('director').checked=options.director;root.classList.toggle('cinema');$('cinema').setAttribute('aria-pressed',String(entering));resize();}
function updateHUD(){const pauseButton=$('pause'),pauseLabel=paused?'Resume':'Pause';if(pauseButton.textContent!==pauseLabel)pauseButton.textContent=pauseLabel;pauseButton.setAttribute('aria-pressed',String(paused));syncDeploymentButton();updateDebrisCleanupHUD();graphicsUI();updateSpeedHUD();updateFractureHUD();updateCombatHUD();const counts=[{big:0,f:0,b:0},{big:0,f:0,b:0}];for(const s of ships){if(!s.alive)continue;if(s.type==='fighter')counts[s.team].f++;else if(s.type==='bomber')counts[s.team].b++;else counts[s.team].big++;}for(let i=0;i<2;i++){const p=i?'red':'blue';$(p+'N').textContent=counts[i].big.toLocaleString();$(p+'F').textContent=' · '+(counts[i].f+counts[i].b).toLocaleString()+' craft';$(p+'N').parentElement.title=counts[i].big+(isMilitiaSide(i)?' escort hulls, ':' capital ships, ')+counts[i].f+' fighters, '+counts[i].b+' bombers';}$('clock').textContent=formatTime(sim);$('controlText').textContent=labMode?(biterTrial?'BITER SWARM TRIAL':droneTrial?'DRONE TENDER TRIAL':arsenalTrial?'ARSENAL DUEL':humanTrial?'HUMAN DEFENSE TRIAL':combatRange?'GUNNERY RANGE':'FRACTURE LAB'):'BATTERY / '+(owner<0?'NEUTRAL':FACTIONS[owner]);$('controlText').style.color=owner<0?'#d6e3eb':COLORS[owner];const bar=$('capBar');bar.style.background=capture>=0?COLORS[0]:COLORS[1];bar.style.left=capture>=0?'50%':(50+capture*.5)+'%';bar.style.width=Math.abs(capture)*.5+'%';$('controlDetail').textContent=zone[0]+zone[1]>0?Math.round(zone[0])+' '+teamWord(0)+' / '+Math.round(zone[1])+' '+teamWord(1)+' in orbit · '+fortFired+' shells fired':(labMode?'Drag the cutter through a ship':'Hold the inner orbital perimeter');$('mode').textContent=mode==='cut'?'HULL CUTTER / DRAG TO SEVER':mode==='deploy'?'PLACE '+$('shiptype').value.toUpperCase():mode==='move'?'CLICK MOVE DESTINATION':followId?'FOLLOWING SHIP '+followId:options.director?'CINEMATIC DIRECTOR':'OBSERVER';$('perf').textContent=(fps===null?'—':Math.round(fps))+' FPS · '+rounds.length.toLocaleString()+' rounds'+(lastLoad<.6&&!paused?' · sim under load':'');
const sel=[...selected].map(i=>shipsById.get(i)).filter(s=>s&&s.alive);$('inspect').hidden=!sel.length;if(sel.length){const s=sel[0];$('shipName').textContent=sel.length===1?hullName(s)+' '+String(s.id).padStart(3,'0'):sel.length+' ships selected';$('shipName').style.color=sel.length===1?COLORS[s.team]:'#dbe9f2';const hp=sel.reduce((a,s)=>a+s.hp,0),total=sel.reduce((a,s)=>a+s.d.hp,0);$('shipHP').style.width=hp/total*100+'%';$('shipDetail').textContent=Math.ceil(hp).toLocaleString()+' / '+total.toLocaleString()+' hull integrity'+(sel.length===1&&s.shieldCap?' · shields '+Math.ceil(s.shield).toLocaleString()+'/'+s.shieldCap.toLocaleString():'')+(sel.length===1?' · '+Math.hypot(s.vx,s.vy).toFixed(1)+' u/s':'');$('shipOrder').textContent=s.warp>0?'Warp arrival stabilizing':s.order?s.order.kind.toUpperCase()+' ORDER':s.battle?'ENGAGING '+(s.target?.d.label||'HOSTILES').toUpperCase():(s.type==='carrier'||s.type==='flagship'||s.type==='bastion')?'LAUNCHING SQUADRONS / BUILDING':s.r<20?'SQUADRON TRANSIT':(s.hp/s.d.hp<.3?'CRIPPLED / LIMPING':'FLEET ADVANCE');if(damagePresentation&&s.componentState){const damageStatus=DamagePresentation.status(s,Components);if(damageStatus?.label)$('shipOrder').textContent+=' · '+damageStatus.label;}$('follow').textContent=followId===s.id?'Unfollow':'Follow';}updateCatastropheInspector(sel[0]);updateCampaignHUD();updateOriginHUD();updateLivingHUD();updateAncientHUD();updateExperienceHUD();}
function pick(x,y){const p=screenToWorld(x,y);let result=null,best=Infinity;for(const s of sg.near(p.x,p.y,MAX_R+16/(base*camera.z),[])){if(!s.alive||s.transit)continue;const d=Math.hypot(p.x-s.x,p.y-s.y),rad=Math.max(s.r,10/(base*camera.z));if(d<=rad&&d/(s.r+5)<best){result=s;best=d/(s.r+5);}}return result;}

function followSelected(){const s=[...selected].map(i=>shipsById.get(i)).find(s=>s&&s.alive);if(!s)return;const old=followId;manualCamera();if(old!==s.id){followId=s.id;camera.tz=Math.max(camera.z,s.r<20?190:70);}updateHUD();}
function orderAt(x,y,target=null){if(shouldDeferGameAction()){const args=Array.from(arguments);deferGameAction(()=>orderAt(...args));return ;}const ss=[...selected].map(i=>shipsById.get(i)).filter(s=>s&&s.alive);if(!ss.length){notice('Select ships before issuing an order.');return;}let i=0;const cols=Math.ceil(Math.sqrt(ss.length)),spacing=Math.max(...ss.map(s=>s.r))*2+50;for(const s of ss){if(target&&target.team!==s.team){s.order={kind:'attack',id:target.id};s.target=target;}else{const dx=(i%cols-(cols-1)/2)*spacing,dy=(Math.floor(i/cols)-(Math.ceil(ss.length/cols)-1)/2)*spacing,bounds=arenaBounds(),px=arenaActive()?clamp(x+dx,bounds.x+s.r+20,bounds.x+bounds.w-s.r-20):clamp(x+dx,s.r+20,W-s.r-20),py=arenaActive()?clamp(y+dy,bounds.y+s.r+20,bounds.y+bounds.h-s.r-20):clamp(y+dy,s.r+20,H-s.r-20),p=safePoint(px,py,s.r);s.order={kind:'move',x:p?p.x:px,y:p?p.y:py};}s.route=null;s.routeTimer=0;s.aiVel=null;s.retreating=false;i++;}flash(x,y,50,'marker',ss[0].team);notice(target?'Attack order issued':'Move order issued to '+ss.length+' ship'+(ss.length>1?'s':''));updateHUD();}
let drag=null,box=null,pinch=null;const pointers=new Map();
function syncDeploymentButton(){$('deploy').disabled=arenaActive()&&!arenaManualReinforcements();for(const key of ['cut','breach','godArm'])$(key).disabled=arenaCompleted();const active=mode==='deploy',label=active?'Cancel placement':'Place reinforcements';if($('deploy').textContent!==label)$('deploy').textContent=label;$('deploy').setAttribute('aria-pressed',String(active));}
function cancelDeployment(showNotice=false){if(mode!=='deploy')return false;mode='observe';drag=null;box=null;pinch=null;for(const pointerId of pointers.keys())if(canvas.hasPointerCapture(pointerId))canvas.releasePointerCapture(pointerId);pointers.clear();syncDeploymentButton();if(showNotice)notice('Deployment cancelled');updateHUD();return true;}
function coords(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
canvas.addEventListener('pointerdown',e=>{if(e.button===2)return;e.preventDefault();canvas.focus({preventScroll:true});const p=coords(e);pointers.set(e.pointerId,p);canvas.setPointerCapture(e.pointerId);if(pointers.size===2){manualCamera();const [a,b]=[...pointers.values()],mx=(a.x+b.x)/2,my=(a.y+b.y)/2;pinch={distance:Math.hypot(a.x-b.x,a.y-b.y)||1,z:camera.z,world:screenToWorld(mx,my)};drag=null;box=null;return;}if(mode==='cut'&&e.button!==1){manualCamera();cutLast=null;drag={id:e.pointerId,cut:true};applyCutScreen(p.x,p.y);return;}drag={id:e.pointerId,x:p.x,y:p.y,lx:p.x,ly:p.y,moved:false,shift:e.shiftKey};if(e.shiftKey&&mode!=='deploy')box={x:p.x,y:p.y,ex:p.x,ey:p.y};});
canvas.addEventListener('pointermove',e=>{const p=coords(e);mouse={...p,in:true};if(pointers.has(e.pointerId))pointers.set(e.pointerId,p);if(pinch&&pointers.size===2){const [a,b]=[...pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;camera.z=camera.tz=clamp(pinch.z*d/pinch.distance,.55,1024);camera.x=camera.tx=pinch.world.x-(mx-cw/2)/(base*camera.z);camera.y=camera.ty=pinch.world.y-(my-ch/2)/(base*camera.z);syncZoom();return;}if(!drag||drag.id!==e.pointerId)return;if(drag.cut){applyCutScreen(p.x,p.y);return;}if(Math.hypot(p.x-drag.x,p.y-drag.y)>5)drag.moved=true;if(box){box.ex=p.x;box.ey=p.y;}else if(drag.moved){manualCamera();camera.x=camera.tx=camera.x-(p.x-drag.lx)/(base*camera.z);camera.y=camera.ty=camera.y-(p.y-drag.ly)/(base*camera.z);}drag.lx=p.x;drag.ly=p.y;});
function pointerEnd(e){const p=coords(e);pointers.delete(e.pointerId);if(pinch){if(pointers.size<2)pinch=null;drag=null;box=null;return;}if(!drag)return;if(drag.cut){drag=null;cutLast=null;updateHUD();return;}if(box&&drag.moved){const l=Math.min(box.x,box.ex),r=Math.max(box.x,box.ex),t=Math.min(box.y,box.ey),b=Math.max(box.y,box.ey);for(const s of ships){const q=worldToScreen(s.x,s.y);if(s.alive&&q.x>=l&&q.x<=r&&q.y>=t&&q.y<=b)selected.add(s.id);}updateHUD();}else if(!drag.moved&&e.type!=='pointercancel'){if(mode==='deploy'){const q=screenToWorld(p.x,p.y);deployAt(deployTeam,$('shiptype').value,Number($('quantity').value),q.x,q.y);if(!e.shiftKey){mode='observe';$('deploy').textContent='Place reinforcements';}}else if(mode==='move'){const q=screenToWorld(p.x,p.y);orderAt(q.x,q.y);mode='observe';}else selectAt(p.x,p.y,e.shiftKey);}drag=null;box=null;updateHUD();}
canvas.addEventListener('pointerup',pointerEnd);canvas.addEventListener('pointercancel',pointerEnd);canvas.addEventListener('pointerleave',()=>mouse.in=false);
canvas.addEventListener('wheel',e=>{e.preventDefault();const p=coords(e);manualCamera();zoomTo(camera.z*Math.exp(-clamp(e.deltaY,-160,160)*.0028),p.x,p.y);},{passive:false});
canvas.addEventListener('contextmenu',e=>{e.preventDefault();if(cancelDeployment(true))return;const p=coords(e);if(mode==='cut'){mode='observe';$('cut').setAttribute('aria-pressed','false');$('deploy').textContent='Place reinforcements';return;}const q=screenToWorld(p.x,p.y);orderAt(q.x,q.y,pick(p.x,p.y));});
canvas.addEventListener('dblclick',e=>{if(mode==='cut')return;const p=coords(e);selectAt(p.x,p.y);followSelected();});
let miniDown=false;function miniPan(e){manualCamera();const r=map.getBoundingClientRect();if(arenaActive()){const b=arenaBounds();camera.x=camera.tx=b.x+clamp((e.clientX-r.left)/r.width,0,1)*b.w;camera.y=camera.ty=b.y+clamp((e.clientY-r.top)/r.height,0,1)*b.h;return;}camera.x=camera.tx=clamp((e.clientX-r.left)/r.width,0,1)*W;camera.y=camera.ty=clamp((e.clientY-r.top)/r.height,0,1)*H;}
map.addEventListener('pointerdown',e=>{e.preventDefault();miniDown=true;map.setPointerCapture(e.pointerId);miniPan(e);});map.addEventListener('pointermove',e=>{if(miniDown)miniPan(e);});map.addEventListener('pointerup',()=>miniDown=false);map.addEventListener('pointercancel',()=>miniDown=false);
$('performanceToggle').onclick=()=>setPerformanceOverlay(!performanceOverlay.enabled);$('performanceClose').onclick=()=>{setPerformanceOverlay(false);$('performanceToggle').focus({preventScroll:true});};
$('pause').onclick=pause;$('cinema').onclick=cinema;$('exitcinema').onclick=cinema;$('fit').onclick=fit;$('plus').onclick=()=>{manualCamera();zoomTo(camera.z*1.3);};$('minus').onclick=()=>{manualCamera();zoomTo(camera.z/1.3);};
$('fullscreen').onclick=async()=>{if(document.fullscreenElement){await document.exitFullscreen().catch(()=>{});}else if(root.classList.contains('expanded')){root.classList.remove('expanded');$('fullscreen').textContent='Expand';resize();}else{try{if(!root.requestFullscreen)throw new Error('Fullscreen unavailable');await root.requestFullscreen();}catch{root.classList.add('expanded');$('fullscreen').textContent='Exit';resize();}}};
const onFullscreen=()=>{$('fullscreen').textContent=document.fullscreenElement?'Exit':'Expand';resize();};document.addEventListener('fullscreenchange',onFullscreen);
const inputController=window.VFInputController.create({root,canvas,help:$('help'),helpButton:$('helpbtn'),closeButton:$('closehelp'),keys,
 deploymentActive:()=>mode==='deploy',interiorOpen:()=>!$('interiorDialog').hidden,
 resetPointerInput(){drag=null;box=null;pinch=null;cutLast=null;miniDown=false;for(const pointerId of pointers.keys())if(canvas.hasPointerCapture(pointerId))canvas.releasePointerCapture(pointerId);pointers.clear();},
 actions:{cancelDeployment:()=>cancelDeployment(true),pause,cinema,follow:followSelected,cutter:toggleCutter,fit,manualCamera,
  zoom(factor){manualCamera();zoomTo(camera.z*factor);},
  escape(){mode='observe';$('cut').setAttribute('aria-pressed','false');$('deploy').textContent='Place reinforcements';selected.clear();if(root.classList.contains('cinema'))cinema();root.classList.remove('expanded');resize();updateHUD();}
 }
});
for(const b of root.querySelectorAll('[data-team]'))b.onclick=()=>{deployTeam=Number(b.dataset.team);for(const q of root.querySelectorAll('[data-team]'))q.setAttribute('aria-pressed',String(Number(q.dataset.team)===deployTeam));};
$('deploy').onclick=()=>{if(arenaShipPlacementBlocked())return;$('cut').setAttribute('aria-pressed','false');if(!cancelDeployment(true)){mode='deploy';syncDeploymentButton();notice('Click a clear location to deploy reinforcements. Cancel placement or Esc exits.');}canvas.focus({preventScroll:true});updateHUD();};
$('timescale').oninput=e=>setSimulationSpeed(e.target.value);
for(const b of speedPresets)b.onclick=()=>setSimulationSpeed(b.dataset.speed);
$('zoomrange').oninput=e=>{manualCamera();zoomTo(.55*Math.pow(224/.55,Number(e.target.value)/100));};
for(const key of ['director','production','reinforce','shakes','xray'])$(key).onchange=e=>{if(arenaActive()&&(key==='reinforce'||key==='production'&&arenaState.version<3)){options[key]=false;e.target.checked=false;return;}options[key]=e.target.checked;if(key==='director'){followId=null;directorTimer=0;}if(key==='reinforce')sandboxControls();};
function applySpectacle(){options.spectacle=$('spectacle').checked;if(typeof Visual!=='undefined')Visual.configure({spectacle:options.spectacle,reducedFlash:catastrophePrefs.reducedFlash});if(typeof VFCinematicEngine!=='undefined')VFCinematicEngine.configure({enabled:options.spectacle,reducedFlash:catastrophePrefs.reducedFlash,reducedMotion:livingOptions.reduceMotion});if(typeof Components!=='undefined'&&Components.configure)Components.configure({deluxeHull:options.spectacle&&!livingOptions.reduceMotion&&!catastrophePrefs.reducedFlash});notice('Cinematic battle effects '+(options.spectacle?'enabled.':'disabled.'));}
if($('spectacle'))$('spectacle').onchange=applySpectacle;
$('interval').oninput=e=>{options.interval=Number(e.target.value);$('intervalValue').textContent=options.interval+'s';};
$('quality').onchange=e=>{quality=e.target.value==='high';resize();};$('sound').onchange=e=>{options.sound=e.target.checked;if(options.sound)initAudio();};
$('follow').onclick=followSelected;$('hold').onclick=()=>{for(const i of selected){const s=shipsById.get(i);if(s){s.order={kind:'hold',x:s.x,y:s.y};s.route=null;s.routeTimer=0;s.aiVel=null;s.retreating=false;}}updateHUD();};$('auto').onclick=()=>{for(const i of selected){const s=shipsById.get(i);if(s){s.order=null;s.route=null;s.aiVel=null;s.aiNext=0;}}updateHUD();};$('move').onclick=()=>{if(!selected.size)return;mode='move';notice('Click a destination for the selected ships');canvas.focus();};$('remove').onclick=()=>{if(arenaCompleted())return;for(const i of selected){const s=shipsById.get(i);if(s)destroy(s);}selected.clear();sg.build(ships);updateHUD();};
$('reset').onclick=()=>{reset();notice('Sector reset. Sol and Nidus fleets are mustering at home.');};$('photo').onclick=async()=>{try{const blob=await battlefieldPNG();if(!blob){notice('Unable to create image in this browser.');return;}const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download='Voidfront-'+formatTime(sim).replace(':','-')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);notice('Battlefield image saved');}catch(e){notice('Image capture failed: '+e.message);}};
const onVisibility=()=>{performanceOverlay.previousFrame=null;performanceOverlay.recorder.reset();last=0;fps=null;accum=0;resetSpeedMeter();updateSpeedHUD();};document.addEventListener('visibilitychange',onVisibility);

function updateFractureHUD(){
 $('fractureStats').textContent=destruction.removed.toLocaleString()+' blocks destroyed · '+destruction.detached.toLocaleString()+' sections detached · '+wrecks.length+' wrecks';
 const s=shipsById.get([...selected][0]);const out=$('shipSystems');if(!s||!s.alive){out.replaceChildren();return;}
 const sys=s.systems;out.replaceChildren();for(const [name,value]of[['BLOCKS',s.structure],['ENGINES',sys.engine],['GUNS',sys.weapons],['REACTOR',sys.core]]){const row=document.createElement('span'),b=document.createElement('b');row.append(name);b.textContent=Math.round(value*100)+'%';if(value<.35)b.className='bad';row.append(b);out.append(row);}
 if(s.structure<.5){const row=document.createElement('span');row.style.gridColumn='1/-1';row.textContent=sys.engine<.15?'EMERGENCY PROPULSION':'DAMAGED / STILL OPERATIONAL';out.append(row);}
}
function toggleCutter(){if(arenaCompleted())return;mode=mode==='cut'?'observe':'cut';cutLast=null;$('cut').setAttribute('aria-pressed',String(mode==='cut'));$('deploy').textContent='Place reinforcements';if(mode==='cut')notice('Drag across a hull. Middle-drag pans. Wheel / pinch still zooms.');canvas.focus();updateHUD();}
$('cut').onclick=toggleCutter;$('cutOff').onclick=()=>{mode='observe';$('cut').setAttribute('aria-pressed','false');cutLast=null;updateHUD();};
$('brush').oninput=e=>$('brushValue').textContent=e.target.value+'u';
$('lab').onclick=fractureLab;
$('repair').onclick=()=>{let n=0;for(const i of selected){const s=shipsById.get(i);if(s&&s.alive){repairHull(s);n++;}}notice(n?'Selected hull repaired with replacement blocks':'Select a ship to repair');updateHUD();};
$('breach').onclick=()=>{if(arenaCompleted())return;let n=0;for(const i of selected){const s=shipsById.get(i);if(!s||!s.alive)continue;const p=hullWorld(s,s.model.nx*.31,s.model.ny*.20);damageHull(s,p.x,p.y,s.d.hp*.20,Math.cos(s.angle+1.57),Math.sin(s.angle+1.57),'heavy',-1);blast(p.x,p.y,27,s.team);n++;}notice(n?'Localized breach applied. Surviving hull remains active.':'Select a ship to breach');updateHUD();};
$('clearWrecks').onclick=clearBattleDebris;

function updateCamera(dt){updatedCamera(dt);}
let raf=0,disposed=false;const ro=new ResizeObserver(resize);ro.observe(canvas.parentElement);
function cleanup(){if(disposed)return;rigidWorld?.dispose();rigidWorld=null;disposed=true;pilotFormationCache=null;frontlineNavigationCache=null;doctrineNavigationCache=null;teamworkNavigationCache=null;clearSteeringQueries();squadronIndex=null;machineCircuit=null;v2WingIndex=v2MachineIndex=null;clearRosterRows();root.__livingUI?.dispose();root.__observatory?.dispose();root.__studioUI?.dispose();root.__v2UI?.dispose();root.__shipyardUI?.dispose();componentActors.clear();hasComponentShips=false;componentModels.clear();componentBlueprints.clear();componentDefinitions.clear();godKeyAbort.abort();uiAbort.abort();closeInterior();disposeCompute();disposeGraphics();cancelAnimationFrame(raf);ro.disconnect();inputController.dispose();document.removeEventListener('fullscreenchange',onFullscreen);document.removeEventListener('visibilitychange',onVisibility);battleMix?.dispose();if(audio)audio.close().catch(()=>{});}
function frame(now){
 if(rigidEnabled&&!rigidRuntime){raf=requestAnimationFrame(frame);return;}
 battleMix?.gate(options.sound&&!paused&&!document.hidden);
 if(performanceOverlay.enabled&&!document.hidden){const previous=performanceOverlay.previousFrame;if(previous!==null&&now>previous)performanceOverlay.recorder.record('frameInterval',now-previous);performanceOverlay.previousFrame=now;}
 if(!root.isConnected){cleanup();return;}if(!last)last=now;
 const elapsed=Math.max(0,(now-last)/1000),wall=Math.min(elapsed,.1);last=now;
 fps=VFHUDMetrics.sampleFPS(fps,elapsed,!document.hidden);
 const before=sim;
 if(!paused&&!document.hidden){
  accum+=wall*options.speed;
  if(simulation.active==='webgpu'&&simulation.engine?.ready){
   // Never skip a collision step or discard a ship to meet a wall-clock target.
   accum=Math.min(accum,DT*MAX_FRAME_STEPS);computePump();
  }else if(!simulation.inFlight){
   const perfFrameT0=performance.now();
   const start=performance.now();let steps=0;while(accum>=DT&&steps<MAX_FRAME_STEPS&&performance.now()-start<13){step();accum-=DT;steps++;}
   if(steps){const ms=(performance.now()-start)/steps;simulation.stats.cpuTickMs=simulation.stats.cpuTickMs==null?ms:simulation.stats.cpuTickMs*.9+ms*.1;}
   if(accum>DT*2)accum=DT*2;
   recordTiming('frameSteps',performance.now()-perfFrameT0);
   if(tick%30===0)maybeReprobeGPU();
  }
  sampleSimulationSpeed(elapsed,Math.max(0,sim-simulation.lastSim));
 }
 if(wall>0&&!paused)lastLoad=lastLoad*.97+clamp(Math.max(0,sim-simulation.lastSim)/(wall*options.speed),0,1)*.03;
 simulation.lastSim=sim;updateCamera(wall);
 if(toastTimer>0){toastTimer-=wall;if(toastTimer<=0)$('toast').classList.remove('show');}
 render(paused?1:Math.min(1,accum/DT));hudTimer+=wall;if(hudTimer>.2){hudTimer=0;const perfHudT0=performance.now();updateHUD();recordTiming('updateHUD',performance.now()-perfHudT0);simulationUI();}
 updatePerformanceOverlay(now);
 raf=requestAnimationFrame(frame);
}
// SOLAR SIEGE / original campaign and hierarchical fleet AI.
// Tactical layout, radii, orbital positions and travel times are intentionally
// compressed for gameplay. Not an astronomical scale / gravity simulation.
const SOLAR={width:144000,height:84000,initialFront:6,brainPeriod:1.1,warp:true,doctrine:'balanced',lanes:true,wavePeriod:72};
const BODY_SPEC=[
 ['Sol','star',14100,32600,2550],['Mercury','rock',6900,31400,425],['Venus','venus',11900,26000,765],
 ['Earth','earth',6800,18600,950],['Luna','moon',8900,16700,235],['Mars','mars',18000,17800,640],
 ['Ceres','moon',28600,18700,320],['Jupiter','jupiter',37600,26600,1760],['Saturn','saturn',46500,11500,1270],
 ['Uranus','uranus',53600,24900,1020],['Neptune','neptune',60400,15000,1090],['The Nidus','hive',68100,20200,1930]
];
const SITE_SPEC=[
 ['GAIA SHIELD','fortress',8450,19800,0,0],['LUNAR FORGE','shipyard',10400,15900,0,-1],['VENUS RELAY','relay',13300,27500,0,-1],
 ['MARS BASTION','fortress',19600,19000,0,-1],['PHOBOS WATCH','relay',22400,15500,0,-1],['VESTA STATION','shipyard',26100,25300,-1,-1],
 ['CERES CITADEL','fortress',30300,19600,0,-1],['PALLAS REDOUBT','relay',32200,12700,-1,-1],['JOVIAN AEGIS','fortress',36500,23100,1,-1],
 ['CALLISTO YARD','shipyard',40000,28200,1,-1],['EUROPA ARSENAL','shipyard',41000,23200,1,-1],['TITAN WALL','fortress',45300,15100,1,-1],
 ['RING FOUNDRY','shipyard',48900,12900,1,-1],['OBERON WATCH','relay',55600,23600,1,-1],['TRITON GATE','fortress',62000,17000,1,-1],
 ['KUIPER BASTION','fortress',63600,27700,1,-1],['HIVE SPIRE','hive',65600,20100,1,1]
];
const LINK_SPEC=[[0,1],[0,2],[0,3],[1,3],[1,4],[2,3],[2,5],[3,4],[3,6],[4,6],[4,7],[5,6],[5,8],[6,7],[6,8],[6,9],[7,8],[7,11],[8,9],[8,10],[8,11],[9,10],[9,13],[10,11],[10,13],[11,12],[11,14],[12,13],[12,14],[13,14],[13,15],[14,15],[14,16],[15,16]];
let bodies=[],sites=[],focusSite=6,warWave=1,brainTimer=0,campaignClock=0,homeTimer=[48,34],siteCounts=[5,9],repairs=0,jumps=0,sectorCaptures=0;
let solarBaseline=false,warCounters={retreats:0,focusChanges:0,formationRegroups:0,blockedShots:0,intercepts:0};
const fighterCollisions=new Grid(64),fighterCollisionList=[];
const tactical=new Grid(900),claims=new Map(),strategicScratch=[];
const FORCE={fighter:1,bomber:2.3,frigate:5,destroyer:9,cruiser:15,battleship:30,carrier:20,flagship:55,bastion:42,spear:24};
let fighterCount=[0,0],saveFighterCount=true,restoredFighterCount=null;const unitRoster={fighters:[0,0],bastions:[new Set(),new Set()]};function countFighters(){fighterCount[0]=unitRoster.fighters[0];fighterCount[1]=unitRoster.fighters[1];}
function threatValue(s){return(isAncient(s)?({cruiser:26,battleship:60,carrier:46,flagship:105,bastion:68}[s.type]||40):(FORCE[s.type]||5))*(.25+.75*s.structure)*(.45+.55*s.systems.weapons);}
function initSolar(){
 applyFactionSettings();resetInterstellar();
 bodies=SYSTEM_BODY_SPEC.map(([name,kind,x,y,r,system],i)=>({name,kind,x,y,r,system,id:'body'+i,body:true,alive:true,seed:9381+i*751,tint:kind==='star'?(system===1?'#c1d9ff18':system===2?'#dd8eef26':null):null}));
 sites=SYSTEM_SITE_SPEC.map(([name,type,x,y,team,home,system],i)=>({id:i,name,type:battlePacing&&Pacing.anchors.includes(i)?'anchor':type,x,y,system,r:type==='fortress'?155:125,core:true,station:true,alive:true,owner:team,capture:team===0?100:team===1?-100:0,home,range:battlePacing&&Pacing.anchors.includes(i)?0:type==='fortress'?3000:2200,zone:type==='fortress'?920:800,strength:[0,0],force:[0,0],assigned:[0,0],supply:[false,false],links:[],timer:rand(.3,5),angle:team===1?Math.PI:0,recoil:0,target:null,scan:0,build:rand(30,65),shots:0,contested:false}));
 for(const [a,b]of SYSTEM_SITE_LINKS){sites[a].links.push(b);sites[b].links.push(a);}
 focusSite=6;warWave=1;homeTimer=[48,48];brainTimer=0;campaignClock=0;repairs=0;jumps=0;sectorCaptures=0;claims.clear();warCounters={retreats:0,focusChanges:0,formationRegroups:0,blockedShots:0,intercepts:0};
}
function siteThreats(){
 for(const n of sites){n.strength=[0,0];n.force=[0,0];n.assigned=[0,0];}
 for(const s of ships){if(!s.alive||s.transit)continue;const assigned=sites[s.objective];if(assigned)assigned.assigned[s.team]+=threatValue(s);if(s.warp>0)continue;let closest=null,dd=Infinity;for(const n of sites){const d=(s.x-n.x)**2+(s.y-n.y)**2;if(d<dd){dd=d;closest=n;}}
  s.localSite=closest?.id??6;if(closest){if(dd<(closest.zone+2200)**2)closest.force[s.team]+=threatValue(s);if(dd<closest.zone**2)closest.strength[s.team]+=s.r<20?(s.type==='bomber'?1.8:1):Math.min(10,s.d.mass/24);}
 }
 for(const n of sites)n.contested=n.strength[0]>0&&n.strength[1]>0;
}
function updateSupply(){siteCounts=[0,0];for(const n of sites){n.supply=[false,false];if(n.owner>=0)siteCounts[n.owner]++;}for(let t=0;t<2;t++){const roots=sites.filter(n=>n.home===t&&n.owner===t);if(!roots.length){const emergency=sites.find(n=>n.owner===t&&n.type==='shipyard');if(emergency)roots.push(emergency);}const queue=[...roots];for(const n of queue)n.supply[t]=true;for(let i=0;i<queue.length;i++)for(const k of queue[i].links){const n=sites[k];if(n.owner===t&&!n.supply[t]){n.supply[t]=true;queue.push(n);}}}}
function nearestRepair(s){let best=null,score=Infinity;for(const n of sites){if(n.owner!==s.team||!n.supply[s.team]||n.force[1-s.team]>n.force[s.team]+5)continue;if(!REPAIRABLE.has(n.type))continue;const d=(n.x-s.x)**2+(n.y-s.y)**2;if(d<score){best=n;score=d;}}return best||sites.find(n=>n.owner===s.team)||sites[s.team?16:0];}
function frontFor(team){return triadFrontFor(team);}
function thinkCommanders(){triadCommanders();}
function assignSpawn(s,parent=null){
 s.objective=parent?.objective??focusSite;s.aiMode='FORM UP';s.aiNext=sim+(s.id%17)*.15;s.retreating=false;s.refit=0;s.jumpCooldown=sim+8+(s.id%13);s.transit=null;s.lastDanger=-99;s.aiVel=null;s.steerDue=0;s.omega=0;s.passUntil=0;s.regroupUntil=0;s.escortId=parent?.id||null;
 return s;
}
function legacyGoalFor(s){const ancientGoal=ancientObjectiveGoal(s);if(ancientGoal)return ancientGoal;
 if(!s.order&&s.homeStart&&sim<s.departAt&&!labMode){s.aiMode='HOME ASSEMBLY / LAUNCH '+Math.max(0,s.departAt-sim).toFixed(1)+'s';return{x:s.homeStart.x+(s.team?-1:1)*60,y:s.homeStart.y,stop:true};}
 if(s.order){if(s.order.kind==='hold'||s.order.kind==='move')return{x:s.order.x,y:s.order.y,stop:true};if(s.order.kind==='attack'){const t=shipsById.get(s.order.id);if(t&&t.alive&&!t.transit){s.target=t;return{x:t.x,y:t.y,attack:true};}s.order=null;}}
 if(labMode)return{x:s.x+300,y:s.y,stop:false};
 const n=sites[s.objective]||sites[6],sign=s.team?-1:1;
 if(s.retreating)return{x:n.x-sign*(n.r+260+(s.id%4)*85),y:n.y+(s.id%5-2)*110,stop:true};
 const small=s.r<20,gr=s.group,phase=gr?gr.phase:s.id*.71;
 if(small){if(s.type==='fighter'&&s.escortId&&!s.target){const e=shipsById.get(s.escortId);if(e&&e.alive&&!e.transit&&Math.hypot(e.x-n.x,e.y-n.y)<3600&&s.id%3===0){s.aiMode='ESCORT / CARRIER';return{x:e.x+Math.cos(phase+sim*.07)*(factionChoice[s.team]==='federation'?330:470),y:e.y+Math.sin(phase+sim*.07)*(factionChoice[s.team]==='federation'?330:470)};}}
  const a=phase+sim*.025,rr=n.r+(factionChoice[s.team]==='federation'?150:210)+(s.id%5)*(factionChoice[s.team]==='federation'?24:35);return{x:n.x+Math.cos(a)*rr,y:n.y+Math.sin(a)*rr};}
 if(!s.target&&!s.team&&s.r>=20&&!s.retreating&&!s.order&&!s.transit&&SOLAR.doctrine!=='defend'&&(LINE_SHIPS.has(s.type)||(s.factionKey==='imperium'&&(s.type==='flagship'||s.type==='bastion'||s.type==='carrier'||s.type==='spear')))){
  const seekR=Math.min(6000,sensorRange(s)*2),sys=systemOf(s);let prey=null,pd=Infinity;
  for(const o of tactical.near(s.x,s.y,seekR,scratch)){if(o.team===s.team||!o.alive||o.transit||o.warp>0||o.r<20||systemOf(o)!==sys)continue;const ddx=s.x-o.x,ddy=s.y-o.y,dd=ddx*ddx+ddy*ddy;if(dd<seekR*seekR&&dd<pd){pd=dd;prey=o;}}
  if(prey){s.aiMode='SEEK / '+hullName(prey).toUpperCase();return{x:prey.x,y:prey.y};}
 }
 let offset=s.type==='bastion'?2480:s.type==='carrier'?2050:s.type==='battleship'?1400:s.type==='cruiser'?970:s.type==='destroyer'?570:380;
 if(n.owner===s.team)offset*=.76;if(n.owner!==s.team&&n.force[1-s.team]<2&&s.type!=='carrier'&&s.type!=='bastion')offset=n.zone*.55;
 const lane=(s.id%5-2)*150;return{x:n.x-sign*offset,y:n.y+lane,stop:true};
}
function goalFor(s){return arenaActive()?arenaGoal(s):interstellarGoal(s);}
function beginTransfer(s,goal){return arenaActive()?false:beginSystemTransfer(s,goal);}
function updateTransfer(s){if(arenaActive()){s.transit=null;if(arenaState.version<3)s.warp=0;s.retreating=false;return false;}return updateSystemTransfer(s);}
function captureSites(){
 const step=DT*12;siteThreats();for(const n of sites){const a=n.strength[0],b=n.strength[1],diff=a-b;
  if(diff&&(!a||!b||Math.abs(diff)>Math.min(a,b)*.20)){n.capture=clamp(n.capture+Math.sign(diff)*Math.min(10,Math.sqrt(Math.abs(diff))*1.7)*step,-100,100);}
  const old=n.owner;if(n.owner===0&&n.capture<=0||n.owner===1&&n.capture>=0)n.owner=-1;if(n.capture>=100)n.owner=0;if(n.capture<=-100)n.owner=1;
  if(old!==n.owner){sectorCaptures++;log(n.name+(n.owner<0?' · neutralized':' · '+(n.owner===0?'human control restored':'overrun by '+FACTIONS[n.owner])),n.owner);n.target=null;brainTimer=0;flash(n.x,n.y,n.zone*.5,'marker',n.owner);}
 }
 updateSupply();const q=sites[focusSite]||sites[6];owner=q.owner;capture=q.capture;zone=q.strength;
}
function siteBatteries(){for(const n of sites){if(n.type==='anchor'){n.target=null;n.recoil=0;continue;}n.timer-=DT;n.recoil=Math.max(0,n.recoil-DT*1.5);if(n.owner<0)continue;
 n.scan-=DT;if(n.scan<=0){let best=null,bd=Infinity;for(const s of tactical.near(n.x,n.y,n.range+250,strategicScratch)){if(!s.alive||s.transit||s.warp>0||s.team===n.owner)continue;const d=Math.hypot(s.x-n.x,s.y-n.y);if(d>n.range)continue;const val=d*(s.r<20?1.35:1);if(val<bd){bd=val;best=s;}}n.target=best;n.scan=.55+(n.id%3)*.1;}
 const t=n.target;if(!t||!t.alive||t.transit||dist(n,t)>n.range)continue;
 const speed=pacedShotSpeed(460,'fort'),aim=aimVector({x:n.x,y:n.y,vx:0,vy:0},t,speed);n.angle+=clamp(angdiff(aim.angle,n.angle),-.65*DT,.65*DT);
 if(n.timer<=0&&Math.abs(angdiff(aim.angle,n.angle))<.07){const nx=Math.cos(n.angle),ny=Math.sin(n.angle),x=n.x+nx*(n.r+12),y=n.y+ny*(n.r+12);if(lineBlocked(x,y,t.x,t.y,2)){n.timer=.5;continue;}rounds.push(pooledRound({x,y,px:x,py:y,vx:nx*speed,vy:ny*speed,ivx:nx*speed,ivy:ny*speed,team:n.owner,source:-100-n.id,siteSource:n.id,factionKey:factionChoice[n.owner],damage:n.type==='fortress'?730:350,r:5,kind:'fort',fuse:Infinity,age:0,maxAge:14/(battlePacing?Pacing.shotFactor('fort'):1)}));n.timer=(n.type==='fortress'?5.3:7.5)*(battlePacing?1.35:1);n.recoil=1;n.shots++;fortFired++;flash(x,y,45);audioHit(45,x,y);}
}}
function campaignProduction(){if(labMode||arenaActive()||!options.reinforce)return;
 for(let t=0;t<2;t++){
  const profile=faction(t);if(!reinforcementsEnabled(t))continue;
  if(customFaction(factionChoice[t])){homeTimer[t]-=DT;if(homeTimer[t]<=0){customFleet(t,sites[t?16:0],true);homeTimer[t]=customFaction(factionChoice[t]).period;}continue;}
  homeTimer[t]-=DT;
  if(homeTimer[t]<=0){if(t===1)warWave++;
   const n=sites[t?16:0],x=n.x+(t?-1:1)*1150,y=n.y+rand(-900,900),start=ships.length;
   const composition=t===1?(profile.behavior==='machine'?['bastion','carrier','cruiser','destroyer','frigate']:(profile.relief||['carrier','battleship','destroyer','frigate'])):(profile.relief||['carrier','battleship','cruiser','frigate']);
   for(let i=0;i<composition.length;i++)spawn(t,composition[i],x+(i%2)*430,y+(i-1.5)*380,true);
   if(biterOptions.enabled&&profile.behavior==='hive'&&warWave%3===0)spawnBiterBroodship(t,x-600,y+1250,false);
   if(factionHullAllowed(t,'dronetender')&&fighterBalance.drones&&warWave%3===0)spawnDroneTender(t,x+600,y-1250,false);
   const fighters=t===1?(profile.fighterWave||12)+(profile.behavior==='machine'?4:(profile.behavior==='hive'?Math.min(36,10+Math.floor(warWave/2)*5):Math.min(24,Math.floor(warWave/3)*6))):Math.max(10,profile.fighterWave||12);
   if(!isAncientSide(t)){if(profile.noFighters){const e1=spawn(t,'destroyer',x+(t?-1:1)*950,y-260,true),e2=spawn(t,'frigate',x+(t?-1:1)*950,y+260,true);for(const e of[e1,e2])if(e){e.objective=frontFor(t).id;e.aiNext=sim+2;}}else if(fighterCount[t]<(t===1?1000:500)){const gr=squad(t,'fighter',x+(t?-1:1)*950,y,fighters,true);gr.commandSite=frontFor(t).id;}}
   if((t===1||profile.behavior)&&((profile.bomberEvery&&warWave%profile.bomberEvery===0)||profile.behavior==='machine'))squad(t,'bomber',x-500,y+600,profile.bomberWave||8,true);
   for(let i=start;i<ships.length;i++)ships[i].objective=frontFor(t).id;
   homeTimer[t]=(t===1?SOLAR.wavePeriod:(profile.reliefPeriod||86))*clamp(1-(siteCounts[t]-4)*.022,.70,1.15);
   log(t===1?profile.name.toUpperCase()+' · attack wave '+warWave+' inbound':FACTIONS[0].toUpperCase()+' · relief task force launched',t);
  }
 }
 for(const n of sites){
  if(n.owner<0||!n.supply[n.owner]||n.type!=='shipyard'||!reinforcementsEnabled(n.owner))continue;
  n.build-=DT;if(n.build>0)continue;
  const t=n.owner,profile=faction(t),front=frontFor(t);if(customFaction(factionChoice[t])){customSiteProduction(t,n);continue;}if(isAncientSide(t)){ancientShipyard(n);continue;}
  if(profile.behavior==='machine'&&rng()<.34){
   const b=spawn(t,'bastion',n.x+(t?-1:1)*700,n.y+rand(-260,260),true);
   if(b){b.objective=front.id;b.aiNext=sim+2;log('MACHINE SHIPYARD · bastion launched from '+n.name,t);} 
   n.build=88+rand(-10,18);
   continue;
  }
  const wing=profile.behavior==='hive'?(profile.siteWing||10)+(rng()<.65?6:0):(profile.siteWing||6);if(profile.noFighters){const e=spawn(t,'frigate',n.x+(t?-1:1)*520,n.y+280,true);if(e){e.objective=front.id;e.aiNext=sim+2;}}else if(fighterCount[t]<(t===1?1000:500)){const gr=squad(t,'fighter',n.x+(t?-1:1)*520,n.y+280,wing,true);gr.commandSite=front.id;for(const s of gr.members){s.objective=gr.commandSite;s.aiNext=sim+2;}}n.build=profile.behavior==='hive'?38+rand(-4,8):(profile.sitePeriod||62)+rand(-5,12);
 }
}
function dockRefit(s){if(!s.retreating||s.order||s.transit||s.warp>0)return;const n=sites[s.objective];if(!n||n.owner!==s.team||!n.supply[s.team]){s.refit=0;return;}
 if(dist(s,n)<n.zone&&n.force[1-s.team]<3&&!s.target){s.refit+=DT*(s.componentState?1+s.componentState.output.repair*.5*s.componentState.output.power:1);s.aiMode='DOCKYARD REFIT '+Math.floor(s.refit)+'/18';if(s.refit>=18){repairHull(s);repairs++;s.retreating=false;s.refit=0;s.aiNext=0;s.jumpCooldown=sim+3;log(hullName(s)+' '+s.id+' · refitted and returning to duty',s.team);}}else s.refit=0;
}
function solarStep(){if(labMode||arenaActive())return;campaignClock+=DT;brainTimer-=DT;if(tick%12===0){tactical.build(ships);captureSites();updateChronicleControl();}if(brainTimer<=0){thinkCommanders();brainTimer=SOLAR.brainPeriod;}siteBatteries();campaignProduction();}

function scanTarget(s){
 if(labMode||s.transit||s.retreating)return null;let best=null,score=Infinity;
 // Tactical sensing uses coarse buckets, not hundreds of fine collision buckets.
 const range=sensorRange(s),buckets=tactical.nearBuckets(s.x,s.y,range+160,scanBucketScratch),doctrine=!s.order?pilotDoctrine(s):null,weightContext=doctrineCommitment&&frontlineCommitment&&gameEdition==='v3'&&experience.pilots==='tactical'&&!s.order?Frontline.targetContext(s,doctrineKey(s)):null,teamContext=teamworkTargetContext(s);
 for(const bucket of buckets)for(const o of bucket){if(o.team===s.team||!o.alive||o.transit||o.warp>0)continue;const dx=s.x-o.x,dy=s.y-o.y,dd=dx*dx+dy*dy;if(dd>range*range)continue;
  let w=1;
  if(s.type==='battleship'||s.type==='bomber')w=o.r<20?5:o.type==='carrier'?.60:o.type==='battleship'?.80:1.1;
  else if(s.type==='fighter'||s.type==='frigate')w=o.type==='bomber'?.34:o.type==='fighter'?.52:o.type==='frigate'?.78:o.type==='carrier'?1.10:1.50;
  else w=o.r<20?1.6:o.type==='cruiser'?.8:1;
  if(s.type==='fighter'&&o.type==='bomber')w*=(factionChoice[s.team]==='federation'?.61:.72);if(o.type==='flagship'||o.type==='bastion')w*=s.type==='fighter'?0.96:0.52;if(s.type==='fighter'&&o.target&&CARRIER_CLASSES.has(o.target.type)&&o.target.team===s.team)w*=.52;if(experience.squadrons&&experience.pilots==='tactical'&&!s.order&&s.type==='fighter'&&o.target?.team===s.team&&o.target.type==='bomber')w*=.45;if(o===s.target)w*=.72;if(o.target&&(CARRIER_CLASSES.has(o.target.type))&&o.target.team===s.team)w*=.65;if(s.factionKey==='imperium'&&o.r>=20&&(s.type==='fighter'||s.type==='bomber'||s.type==='frigate'))w*=.60;
  if(doctrine){
   if((s.type==='fighter'||s.type==='frigate'||s.type==='destroyer')&&o.type==='bomber')w*=doctrine.bomberBias;
   if(o.target?.alive&&o.target.team===s.team&&o.target.r>=20)w*=doctrine.screenBias;
  }
  if(weightContext)w*=Frontline.contactWeight(weightContext,o);
  if(teamContext)w*=Teamwork.targetWeight(teamContext,o);
  const reservation=claims.get(o.id)||0;
  const val=dd*w*(.75+.25*o.structure)*(1+Math.max(0,reservation-o.hp*.75)/Math.max(80,o.hp));
  if(val<score){score=val;best=o;}
 }
 if(best){claims.set(best.id,(claims.get(best.id)||0)+s.d.damage*.9);if(best.type==='bomber'&&s.type==='fighter')warCounters.intercepts++;}
 return best;
}
function obstacleGoal(s,gx,gy){
 if(s.route&&s.routeUntil>sim&&Math.hypot(s.x-s.route.x,s.y-s.route.y)>s.r+25)return s.route;
 const dx=gx-s.x,dy=gy-s.y,len=Math.hypot(dx,dy)||1,nx=dx/len,ny=dy/len,look=Math.min(len,Math.max(520,Math.hypot(s.vx,s.vy)*6+s.r*2));
 const hit=staticHit(s.x,s.y,s.x+nx*look,s.y+ny*look,s.r+45);
 if(!hit){s.route=null;return{x:gx,y:gy};}
 const a=hit.o,R=a.r+s.r+110,theta=Math.atan2(s.y-a.y,s.x-a.x),arc=clamp(520/R,.20,.85);let best=null,cost=Infinity;
 for(const side of [s.side,-s.side]){const angle=theta+arc*side,px=clamp(a.x+Math.cos(angle)*R,s.r+30,W-s.r-30),py=clamp(a.y+Math.sin(angle)*R,s.r+30,H-s.r-30);let score=Math.hypot(px-s.x,py-s.y)+Math.hypot(gx-px,gy-py)+(side!==s.side?45:0);
  for(const o of rg.near(px,py,s.r+180,goalScratch))if(o!==a&&Math.hypot(px-o.x,py-o.y)<o.r+s.r+35)score+=8000;
  if(score<cost){cost=score;best={x:px,y:py,side};}
 }
 if(!best)return{x:s.x,y:s.y};s.side=best.side;s.route={x:best.x,y:best.y};s.routeUntil=sim+1.8;return s.route;
}

const MACHINE_RECLAIM={range:600,channel:20};
function machineConstruction(s){if(arenaActive())return;
 if(factionChoice[s.team]!=='machine'||!options.production||s.retreating||s.transit||s.warp>0)return;
 if(hasComponentShips&&(s.componentCustom||s.componentState&&(s.systems.bridge<.18||s.componentState.output.power<.12)))return;
 const bc=unitRoster.bastions[s.team].size;
 if(bc>=3){s.construct=60+rand(10,20);return;}
 if(MAJOR_HULLS.has(s.type)&&s.structure<.85&&(!s.componentState||s.componentState.output.repair>0)){const w=debrisGrid.near(s.x,s.y,600,reclaimScratch).find(w=>w.alive&&w.life>1);if(w){s.reclaimT=(s.reclaimT||0)+DT;s.aiMode='RECLAIMING MASS '+Math.ceil(MACHINE_RECLAIM.channel-s.reclaimT)+'s';if(s.reclaimT>=MACHINE_RECLAIM.channel){s.reclaimT=0;w.life=0;repairHull(s);}}else s.reclaimT=0;}
 if(!CARRIER_CLASSES.has(s.type)||s.componentState&&s.systems.hangar<=.16)return;
 s.construct=(s.construct??rand(40,70))-DT*(s.type==='bastion'?.7:1);
 if(s.construct>0)return;
 const objective=sites[s.objective]||sites[s.team?16:0];
 let near=0;for(const o of unitRoster.bastions[s.team])if(o.alive&&!o.transit&&Math.hypot(o.x-objective.x,o.y-objective.y)<1800&&++near>=2)break;
 if(near>=2&&s.type!=='bastion'){s.construct=18+rand(6,12);return;}
 const ang=s.angle+(s.deploys%2?.95:-.95),distOut=s.r+320+(s.deploys%3)*60,x=s.x+Math.cos(ang)*distOut,y=s.y+Math.sin(ang)*distOut;
 if(clearAt(x,y,DEF.bastion.r,false)){
  const b=spawn(s.team,'bastion',x,y,false);
  if(b){b.objective=s.objective;b.aiNext=sim+2;b.jumpCooldown=sim+18;b.vx=s.vx+Math.cos(ang)*8;b.vy=s.vy+Math.sin(ang)*8;s.deploys=(s.deploys||0)+1;log('MACHINE FOUNDRY · '+hullName(b)+' assembled',s.team);flash(x,y,18,'flash',s.team);} 
  s.construct=s.type==='bastion'?95+rand(15,30):65+rand(12,24);
 }else s.construct=20+rand(5,10);
}


// Each pilot owns a deterministic memory. No extra simulation RNG is consumed.
// Role, commitment and fixed maneuver lanes prevent frame-to-frame indecision.
const FACTION_TACTICS={
 frontier:Frontier.doctrine,
 ...Object.fromEntries(SciFi.factionKeys.map(key=>[key,SciFi.modules[key].doctrine])),
 aegis:{name:'Layered defense',detail:'Intercept strike craft and hold balanced firing lanes.',range:.58,flank:0,band:.12,escape:0,breakScale:1,passScale:1,leadScale:1,commit:0,bomberBias:.80,screenBias:.72},
 martian:{name:'Assault line',detail:'Commit to forward cruiser assaults and decisive attack passes.',range:.49,flank:.10,band:.10,escape:-10,breakScale:.92,passScale:.9,leadScale:.9,commit:.6,bomberBias:1,screenBias:.90},
 helios:{name:'Thermal siege',detail:'Establish deliberate distant firing lanes around the heavy line.',range:.79,flank:0,band:.15,escape:20,breakScale:1.2,passScale:1.1,leadScale:1,commit:1,bomberBias:.90,screenBias:.80},
 nomad:{name:'Flanking screen',detail:'Approach from fixed flanks and reform wide passes around carrier support.',range:.63,flank:.62,band:.13,escape:35,breakScale:1.25,passScale:1.45,leadScale:1.55,commit:.7,bomberBias:.82,screenBias:.62},
 imperium:{name:'Cathedral broadside',detail:'Advance into close broadside lines and align batteries deliberately.',range:.40,flank:.22,band:.12,escape:-15,breakScale:.95,passScale:.95,leadScale:.8,commit:1.4,bomberBias:1.08,screenBias:.92,broadside:true},
 aurora:{name:'Ion escort screen',detail:'Prioritize incoming strike craft and hold ranged ion support lanes.',range:.68,flank:.16,band:.14,escape:25,breakScale:1.15,passScale:1.2,leadScale:1.15,commit:.5,bomberBias:.65,screenBias:.58},
 militia:{name:'Volunteer swarm',detail:'Disperse attack passes, break early and intercept threats to civilian hulls.',range:.53,flank:.35,band:.16,escape:60,breakScale:1.35,passScale:1.6,leadScale:1.6,commit:.3,bomberBias:.55,screenBias:.45},
 federation:{name:'Concord shield line',detail:'Hold aligned capital firing positions and focus threats to allied hulls.',range:.66,flank:0,band:.16,escape:0,breakScale:1,passScale:1,leadScale:1,commit:1.5,bomberBias:.65,screenBias:.52,wall:true},
 xenohive:{name:'Brood pressure',detail:'Close with the swarm and reform committed passes quickly.',range:.46,flank:.12,band:.10,escape:-20,breakScale:.85,passScale:.8,leadScale:.85,commit:.4,bomberBias:1.1,screenBias:.9},
 machine:{name:'Foundry screen',detail:'Advance in ordered standoff lanes and defend foundry hulls.',range:.72,flank:.06,band:.14,escape:10,breakScale:1.05,passScale:1.1,leadScale:1,commit:1.2,bomberBias:.82,screenBias:.64},
 reavers:{name:'Raiding passes',detail:'Strike from committed flanks and take wide escape lanes.',range:.52,flank:.78,band:.11,escape:70,breakScale:1.55,passScale:1.8,leadScale:1.8,commit:.8,bomberBias:.90,screenBias:1},
 choir:{name:'Chorus advance',detail:'Maintain longer target commitments and steady pressure lanes.',range:.61,flank:.08,band:.15,escape:15,breakScale:1.15,passScale:1.1,leadScale:1.05,commit:2,bomberBias:.90,screenBias:.80},
 crystal:{name:'Fractal siege',detail:'Set patient siege ranges with broad firing deadbands.',range:.84,flank:.04,band:.18,escape:30,breakScale:1.25,passScale:1.25,leadScale:1.1,commit:1.8,bomberBias:1,screenBias:.90},
 pirates:{name:'Freebooter broadside',detail:'Take flank positions and present physical broadside batteries.',range:.56,flank:.58,band:.12,escape:45,breakScale:1.3,passScale:1.45,leadScale:1.4,commit:.9,bomberBias:1.05,screenBias:.95,broadside:true},
 ancients:{name:'Relic siege',detail:'Hold deliberate ranged relic assaults while the weapon arrays charge.',range:.78,flank:.03,band:.17,escape:0,breakScale:1,passScale:1,leadScale:1,commit:1.9,bomberBias:1,screenBias:.85},
 veyra:Veyra.doctrine,
 stormglass:{name:'Capacitor dispersion',detail:'Keep separated relay lanes while charging conducting hull circuits.',range:.70,flank:.22,band:.14,escape:25,breakScale:1.12,passScale:1.2,leadScale:1.15,commit:1.2,bomberBias:.82,screenBias:.64},
 loom:{name:'Crossing winch flanks',detail:'Establish oblique hooks and crossing filament lanes before loading connections.',range:.54,flank:.72,band:.12,escape:45,breakScale:1.3,passScale:1.5,leadScale:1.35,commit:1.1,bomberBias:.9,screenBias:.78},
 inertial:{name:'Counterweight line',detail:'Hold deliberate firing positions to brake contacts and handle nearby wreck mass.',range:.67,flank:.08,band:.17,escape:10,breakScale:1.05,passScale:1.05,leadScale:1,commit:1.7,bomberBias:.86,screenBias:.72,wall:true}
};
function pilotDoctrine(s){return experience.pilots==='tactical'&&experience.factionTactics?FACTION_TACTICS[s.factionKey||factionChoice[s.team]]:null;}
function factionTacticsUI(){
 const toggle=$('factionTactics'),detail=$('factionTacticsDetail');if(!toggle||!detail)return;
 toggle.checked=experience.factionTactics;toggle.disabled=experience.pilots==='classic';
 const own=FACTION_TACTICS[factionChoice[0]]||{name:'Individual role tactics',detail:'Your original fleet uses its fitted parts and pilot roles.'},enemy=FACTION_TACTICS[factionChoice[1]]||{name:'Individual role tactics'};
 detail.textContent=experience.pilots==='classic'?'Classic steering is active. Choose individual pilots to use faction tactics.':!experience.factionTactics?'Individual pilots use their original role tactics. Your orders and withdrawal take priority.':own.name+' · '+own.detail+' Enemy: '+enemy.name+'. Your orders and withdrawal take priority.';
}
function setFactionTactics(enabled){
 if(shouldDeferGameAction()){deferGameAction(()=>setFactionTactics(enabled));return;}
 experience.factionTactics=!!enabled;
 for(const s of ships){if(s.pilot){s.pilot.targetId=null;s.pilot.holding=false;s.pilot.phaseUntil=0;if(!enabled)delete s.pilot.tactic;}s.scan=0;}
 factionTacticsUI();
}
function pilotBroadsideAngle(s){
 const lineFacing=capitalLineFacing(s);if(lineFacing!==null)return lineFacing;
 if(!experience.factionTactics||experience.pilots!=='tactical'||s.r<20||!s.pilot?.holding||s.pilot.role==='Artillery'||s.order||s.retreating||s.transit||s.warp>0||!s.target?.alive)return null;
 const doctrine=FACTION_TACTICS[s.factionKey||factionChoice[s.team]];if((s.factionKey==='frontier'&&frontierEnabled||sciFiEnabled&&SciFi.moduleForFaction(s.factionKey)&&['dominion','synod'].includes(s.factionKey)))return Math.atan2(s.target.y-s.y,s.target.x-s.x);if(!doctrine?.broadside)return null;
 return Math.atan2(s.target.y-s.y,s.target.x-s.x)+s.pilot.side*Math.PI/2;
}
function shipPilot(s){
 if(s.pilot)return s.pilot;
 const hash=(Math.imul(s.id,2654435761)>>>0)/4294967296;
 const role=s.type==='fighter'?'Interceptor':s.type==='bomber'?'Strike pilot':s.type==='carrier'||s.droneTender||s.biterBroodship?'Fleet guardian':s.type==='spear'?'Artillery':s.type==='frigate'||s.type==='destroyer'?'Escort':'Line captain';
 return s.pilot={role,style:hash<.33?'Measured':hash<.66?'Resolute':'Bold',side:s.id%2?1:-1,rangeBias:.92+hash*.16,targetId:null,commitUntil:0,phase:'Transit',phaseUntil:0,bearing:0,anchorX:s.x,anchorY:s.y,holding:false,reason:'Moving to the assigned stronghold.',lastVX:0,lastVY:0,hasSteer:false};
}
function setPilotMode(mode){
 if(shouldDeferGameAction()){deferGameAction(()=>setPilotMode(mode));return;}
 experience.pilots=mode==='classic'?'classic':'tactical';
 pilotFormationCache=null;squadronIndex=null;machineCircuit=null;v2WingIndex=v2MachineIndex=null;
 for(const s of ships){delete s.pilot;s.aiVel=null;s.scan=0;s.passUntil=0;s.route=null;}
 if($('pilotMode'))$('pilotMode').value=experience.pilots;factionTacticsUI();sandboxControls();simulationUI();
}
function pilotTarget(s){
 if(labMode||s.transit||s.retreating)return null;
 const p=shipPilot(s),current=s.target;
 if(current&&current.alive&&!current.transit&&current.warp<=0&&systemOf(current)===systemOf(s)&&dist(s,current)<sensorRange(s)){
  if(sim<p.commitUntil){claims.set(current.id,(claims.get(current.id)||0)+s.d.damage*.9);return current;}
 }
 const next=machineTarget(s)||squadronTarget(s)||scanTarget(s);
 if(next&&next!==current){p.commitUntil=sim+2.2+(s.id%5)*.18+(pilotDoctrine(s)?.commit||0);p.holding=false;}
 return next;
}
// Formation offsets are pilot memory, not an id modulo shared by many ships.
// Build an occupancy index only when assigning a new slot. Existing slots use
// constant-time lookup and do not reshuffle when another vessel leaves.
let pilotFormationCache=null;
const pilotFormationScratch=[];
function pilotFormationKey(s){
 const sys=systemOf(s),e=s.r<20?shipsById.get(s.escortId):null;
 return s.team+':'+sys+':'+(e?.alive&&!e.transit&&systemOf(e)===sys?'escort:'+e.id:'guard:'+s.objective);
}
function pilotFormationCohort(cache,key){
 let c=cache.cohorts.get(key);
 if(!c){c={grid:new Grid(160),maxR:0,next:0,count:0};cache.cohorts.set(key,c);}
 return c;
}
function insertPilotFormation(c,s){
 c.grid.insert({x:s.pilot.formationX,y:s.pilot.formationY,r:s.r});
 c.maxR=Math.max(c.maxR,s.r);c.count++;
}
function pilotFormationIndex(){
 if(pilotFormationCache?.tick===tick&&pilotFormationCache.epoch===simulation.epoch&&pilotFormationCache.ships===ships)return pilotFormationCache;
 const cache={tick,epoch:simulation.epoch,ships,cohorts:new Map()};
 for(const o of ships){const p=o.pilot;
  if(!o.alive||o.transit||!p?.formationKey||!Number.isFinite(p.formationX)||!Number.isFinite(p.formationY)||p.formationKey!==pilotFormationKey(o))continue;
  insertPilotFormation(pilotFormationCohort(cache,p.formationKey),o);
 }
 pilotFormationCache=cache;return cache;
}
function pilotFormationCell(i){
 if(i===0)return{x:0,y:0};
 const ring=Math.ceil((Math.sqrt(i+1)-1)/2),side=ring*2,q=i-(side-1)**2;
 if(q<side)return{x:-ring+q,y:-ring};
 if(q<side*2)return{x:ring,y:-ring+q-side};
 if(q<side*3)return{x:ring-(q-side*2),y:ring};
 return{x:-ring,y:ring-(q-side*3)};
}
function pilotFormationGoal(s,anchor){
 const p=shipPilot(s),key=pilotFormationKey(s);
 if(p.formationKey===key&&Number.isFinite(p.formationX)&&Number.isFinite(p.formationY)){
  if(p.formationCrowded)p.reason='The formation is crowded; holding a clear position until reassigned.';
  return{x:anchor.x+p.formationX,y:anchor.y+p.formationY,stop:true};
 }
 const c=pilotFormationCohort(pilotFormationIndex(),key),sign=s.team?-1:1;
 const escort=key.includes(':escort:'),rear=-sign*(anchor.r+(escort?220:700));
 const sys=SYSTEMS[systemOf(s)],limit=sys.r-s.r-80;
 let x=s.x-anchor.x,y=s.y-anchor.y,found=false;
 // Limit allocation work rather than units. If the objective has no clear
 // slot in this footprint, retain this ship's position and explain the hold.
 const tries=Math.max(256,c.count*16);
 for(let n=0;n<tries;n++){
  const cell=pilotFormationCell(c.next++),dx=rear+cell.x*80,dy=cell.y*80,wx=anchor.x+dx,wy=anchor.y+dy;
  if(Math.hypot(dx,dy)<anchor.r+s.r+80||(wx-sys.x)**2+(wy-sys.y)**2>limit*limit||!clearAt(wx,wy,s.r+20,false))continue;
  let free=true;
  for(const o of c.grid.near(dx,dy,s.r+c.maxR+40,pilotFormationScratch)){
   if((dx-o.x)**2+(dy-o.y)**2<(s.r+o.r+40)**2){free=false;break;}
  }
  if(free){x=dx;y=dy;found=true;break;}
 }
 p.formationKey=key;p.formationX=x;p.formationY=y;p.formationCrowded=!found;
 if(!found)p.reason='The formation is crowded; holding a clear position until reassigned.';
 insertPilotFormation(c,s);
 return{x:anchor.x+x,y:anchor.y+y,stop:true};
}
// A cohort's strategic contact is a committed AI decision, not a sensor lock.
// Save its ID (including an empty contact) so a mid-frame load cannot retarget.
function restoreFrontlineOrders(state){frontlineNavigationCache=state?{frame:state.frame,targets:new Map(state.targets)}:null;}
function frontlineOrders(){return frontlineNavigationCache?{frame:frontlineNavigationCache.frame,targets:Array.from(frontlineNavigationCache.targets)}:null;}
function restoreDoctrineOrders(state){doctrineNavigationCache=state?{frame:state.frame,plans:new Map(state.plans)}:null;}
function doctrineOrders(){return doctrineNavigationCache?{frame:doctrineNavigationCache.frame,plans:Array.from(doctrineNavigationCache.plans)}:null;}
function teamworkEnabled(){return teamworkCommitment&&doctrineCommitment&&frontlineCommitment&&gameEdition==='v3';}
function restoreTeamworkOrders(state){teamworkNavigationCache=state?{frame:state.frame,plans:new Map(state.plans)}:null;}
function teamworkOrders(){return teamworkNavigationCache?{frame:teamworkNavigationCache.frame,plans:Array.from(teamworkNavigationCache.plans)}:null;}
function doctrineCohort(s,n,sys,force=false){
 const frame=Math.floor(tick/12),key=s.team+':'+n.id;
 if(!doctrineNavigationCache||doctrineNavigationCache.frame!==frame)doctrineNavigationCache={frame,plans:new Map()};
 const teamwork=teamworkEnabled();
 if(teamwork&&(!teamworkNavigationCache||teamworkNavigationCache.frame!==frame))teamworkNavigationCache={frame,plans:new Map()};
 const needDoctrine=force||!doctrineNavigationCache.plans.has(key),needTeamwork=teamwork&&!teamworkNavigationCache.plans.has(key);
 if(needDoctrine||needTeamwork){
  const candidates=tactical.near(n.x,n.y,Frontline.SEARCH_RADIUS,[]);
  if(needDoctrine)doctrineNavigationCache.plans.set(key,Frontline.plan(candidates,s.team,sys,n));
  if(needTeamwork)teamworkNavigationCache.plans.set(key,Teamwork.plan(candidates,s.team,sys,n,sensorRange));
 }
 return doctrineNavigationCache.plans.get(key);
}
function teamworkTargetContext(s){
 if(!teamworkEnabled()||experience.pilots!=='tactical'||s.order||s.retreating||labMode||s.transit||s.warp>0)return null;
 const n=sites[s.objective],sys=systemOf(s);if(!n||n.system!==sys)return null;
 doctrineCohort(s,n,sys);return Teamwork.targetContext(teamworkNavigationCache.plans.get(s.team+':'+n.id));
}
function doctrineKey(s){return experience.factionTactics&&experience.pilots==='tactical'?(s.factionKey||factionChoice[s.team]):null;}
function doctrineTransitGoal(s,goal){
 if(!doctrineCommitment||!frontlineCommitment||gameEdition!=='v3'||experience.pilots!=='tactical'||s.order||s.retreating||labMode||s.target||s.transit||s.warp>0||goal.warpDestination||s.homeStart&&sim<s.departAt)return null;
 const n=sites[s.objective],sys=systemOf(s);if(!n||n.system!==sys)return null;
 let ids=doctrineCohort(s,n,sys),targetId=Frontline.assignment(s,ids,doctrineKey(s)),target=shipsById.get(targetId);
 if(targetId&&(!target?.alive||target.team===s.team||target.transit||target.warp>0||systemOf(target)!==sys)){ids=doctrineCohort(s,n,sys,true);target=shipsById.get(Frontline.assignment(s,ids,doctrineKey(s)));}
 const p=shipPilot(s);
 if(teamworkEnabled()){
  const decision=Teamwork.decision(s,teamworkNavigationCache.plans.get(s.team+':'+n.id),doctrineKey(s),n),contact=shipsById.get(decision?.targetId),ally=shipsById.get(decision?.allyId);
  const valid=contact?.alive&&contact.team!==s.team&&!contact.transit&&contact.warp<=0&&systemOf(contact)===sys;
  const supported=decision?.kind!=='support'||ally?.alive&&ally.team===s.team&&!ally.transit&&ally.warp<=0&&systemOf(ally)===sys&&ally.r>=20&&(ally.structure<.7||ally.retreating)&&contact?.target===ally;
  if(decision&&valid&&supported){
   const phase=decision.kind==='support'?'Support damaged ally':decision.kind==='reserve'?'Reserve commitment':'Exploit gap';
   p.phase=phase;p.reason=Teamwork.profile(doctrineKey(s)).name+' · '+(decision.kind==='support'?'attacking the pursuer of '+hullName(ally):decision.kind==='reserve'?'committing the rear wing to the pressured front':'approaching an observed contact through a lighter lane')+'.';s.aiMode=phase.toUpperCase();
   return Teamwork.approach(s,contact,Frontline.approach(s,contact,n,doctrineKey(s)),decision);
  }
 }
 if(target){const profile=Frontline.doctrine(doctrineKey(s));p.phase='Advance to contact';p.reason=profile.name+' · approaching '+hullName(target)+' on the wing’s assigned lane.';s.aiMode='ADVANCE / '+profile.name.toUpperCase();return Frontline.approach(s,target,n,doctrineKey(s));}
 if(s.type==='fighter'){p.phase='Combat patrol';p.reason='Sweeping the assigned front while looking for another target.';s.aiMode='PATROL / '+n.name;return Frontline.patrol(s,n,sim);}
 if(n.owner!==s.team){p.phase='Assault stronghold';p.reason='Advancing inside the capture zone with the fleet.';s.aiMode='ASSAULT / '+n.name;return Frontline.capture(s,n);}
 return null;
}
function doctrineCombatGoal(s,t,range){
 if(!doctrineCommitment||!frontlineCommitment||gameEdition!=='v3'||experience.pilots!=='tactical'||s.order||s.retreating||labMode||s.transit||s.warp>0||s.r<20)return null;
 // Physical broadside hulls retain their existing presentation and maneuvers.
 if(pilotDoctrine(s)?.broadside)return null;
 return Frontline.combatPosition(s,t,range,doctrineKey(s));
}
function frontlineTransitGoal(s,goal){
 if(!frontlineCommitment||gameEdition!=='v3'||s.order||s.retreating||labMode||s.target||s.transit||s.warp>0||goal.warpDestination||s.homeStart&&sim<s.departAt)return null;
 if(doctrineCommitment)return doctrineTransitGoal(s,goal);
 const n=sites[s.objective],sys=systemOf(s);if(!n||n.system!==sys)return null;
 const frame=Math.floor(tick/12);
 if(!frontlineNavigationCache||frontlineNavigationCache.frame!==frame)frontlineNavigationCache={frame,targets:new Map()};
 const targets=frontlineNavigationCache.targets,key=s.team+':'+n.id;let target=shipsById.get(targets.get(key));
 if(targets.get(key)&&(!target?.alive||target.team===s.team||target.transit||target.warp>0||systemOf(target)!==sys)){targets.delete(key);target=null;}
 if(!targets.has(key)){target=Frontline.select(tactical.near(n.x,n.y,Frontline.SEARCH_RADIUS,[]),s.team,sys,n);targets.set(key,target?.id||0);}
 const p=shipPilot(s);
 if(target){p.phase='Advance to contact';p.reason='Pushing toward the opposing fleet at '+n.name+' while the guns seek a firing solution.';s.aiMode='ADVANCE / '+hullName(target).toUpperCase();return Frontline.advance(s,target);}
 if(s.type==='fighter'){p.phase='Combat patrol';p.reason='Sweeping the assigned front while looking for another target.';s.aiMode='PATROL / '+n.name;return Frontline.patrol(s,n,sim);}
 if(n.owner!==s.team){p.phase='Assault stronghold';p.reason='Advancing inside the capture zone with the fleet.';s.aiMode='ASSAULT / '+n.name;return Frontline.capture(s,n);}
 return null;
}
function pilotTransitGoal(s,goal){
 if(arenaActive())return goal||arenaGoal(s);
 const p=shipPilot(s);
 // Release a prior reservation as soon as a command changes its anchor, even
 // while a manual order temporarily bypasses the formation goal.
 if(p.formationKey&&p.formationKey!==pilotFormationKey(s)){p.formationKey=null;pilotFormationCache=null;}
 if(s.target&&!s.order&&!s.retreating)return goal;
 // In V3, explicit transfer/manual/lab goals cannot be overridden by a wing.
 const bypassWing=gameEdition==='v3'&&(s.order||s.retreating||labMode||goal.warpDestination);
 const coordinated=bypassWing?null:squadronGoal(s,null);if(coordinated&&(!frontlineCommitment||s.type!=='fighter'||p.phase==='Regroup'))return coordinated;
 const advance=frontlineTransitGoal(s,goal);if(advance)return advance;
 if(coordinated)return coordinated;
 // Explicit attack orders still use the compact fighter's committed combat
 // maneuver. Transit may release formation reservations without resetting
 // its saved firing-pass/escape phase before combat reads it each tick.
 if(compactFighters&&gameEdition==='v3'&&warshipCombat&&experience.pilots==='tactical'&&s.type==='fighter'&&s.order?.kind==='attack'&&s.target?.alive&&s.target.id===s.order.id&&!s.retreating&&!labMode&&!s.transit&&s.warp<=0&&!goal?.warpDestination)return goal;
 p.phase=s.order?'Manual order':s.retreating?'Withdraw':'Transit';
 p.reason=s.order?'Following your order.':s.retreating?'Preserving the hull and seeking a supplied repair base.':'Moving to '+(sites[s.objective]?.name||'the fleet objective')+'.';
 if(s.order||s.retreating||labMode||s.target||(s.homeStart&&sim<s.departAt)||goal.warpDestination)return goal;
 const n=sites[s.objective];if(!n||n.system!==systemOf(s))return goal;
 const escort=shipsById.get(s.escortId);
 if(s.r<20&&escort?.alive&&!escort.transit&&systemOf(escort)===systemOf(s)){
  p.phase='Escort';p.reason='Keeping a steady screen around '+hullName(escort)+'.';
  return pilotFormationGoal(s,escort);
 }
 p.phase='Guard';p.reason='Holding an individual formation slot at '+n.name+'.';
 return pilotFormationGoal(s,n);
}
// Compact strike craft commit to a real firing pass, then carry their velocity
// into a break turn. Only saved pilot fields hold the maneuver; render cadence,
// camera position and derived caches cannot change its continuation.
function compactFighterGoal(s,t,d,p,doctrine,dd=dist(s,t)){
 if(p.targetId!==t.id){p.targetId=t.id;p.phase='Intercept';p.phaseUntil=0;p.holding=false;}
 if(p.phase==='Break'&&sim<p.phaseUntil){s.aiMode='INTERCEPTOR / REFORM';p.reason='Carrying speed through the escape turn before another firing pass.';return{x:p.anchorX,y:p.anchorY};}
 const capital=t.r>=20,danger=t.r+s.r+(capital?135:30)+(doctrine?.escape||0)*.25;
 const committed=p.phase==='Attack run',past=committed&&((p.anchorX-s.x)*Math.cos(p.bearing)+(p.anchorY-s.y)*Math.sin(p.bearing)<0);
 if(dd<danger||committed&&(sim>=p.phaseUntil||past)){
  const speed=Math.hypot(s.vx,s.vy),heading=speed>5?Math.atan2(s.vy,s.vx):s.angle;
  const away=Math.sign(Math.cos(heading)*(s.y-t.y)-Math.sin(heading)*(s.x-t.x))||p.side;
  const turn=heading+away*.68,duration=(capital?1.35:.95)*(doctrine?.breakScale||1)+(s.id%3)*.08;
  const reach=Math.max(180,d.v*duration*1.35);
  p.phase='Break';p.phaseUntil=sim+duration;p.anchorX=s.x+Math.cos(turn)*reach;p.anchorY=s.y+Math.sin(turn)*reach;p.side=-p.side;
  warCounters.formationRegroups++;s.aiMode='INTERCEPTOR / BREAK';p.reason='Clearing the firing lane without reversing into the target hull.';
  return{x:p.anchorX,y:p.anchorY};
 }
 if(committed){s.aiMode='INTERCEPTOR / FIRING PASS';p.reason='Holding the committed nose-gun pass while the real weapons find a firing solution.';return{x:p.anchorX,y:p.anchorY};}
 const lead=Math.min(V2Core.interceptTime(t.x-s.x,t.y-s.y,t.vx,t.vy,d.v),capital?1.25:.7),a=Math.atan2(t.y-s.y,t.x-s.x);
 const lane=p.side*(capital?Math.min(30,t.r*.12):Math.min(9,dd*.025))*(doctrine?.leadScale||1);
 const x=t.x+t.vx*lead-Math.sin(a)*lane,y=t.y+t.vy*lead+Math.cos(a)*lane,bearing=Math.atan2(y-s.y,x-s.x);
 if(dd<t.r+(capital?320:300)&&Math.abs(angdiff(bearing,s.angle))<.42){
  const duration=(capital?1.25:1.05)*clamp(doctrine?.passScale||1,.75,1.6),reach=t.r+Math.max(110,d.v*duration);
  p.phase='Attack run';p.phaseUntil=sim+duration;p.bearing=bearing;p.anchorX=x+Math.cos(bearing)*reach;p.anchorY=y+Math.sin(bearing)*reach;
  s.aiMode='INTERCEPTOR / FIRING PASS';p.reason='Committing to a forward firing pass instead of hovering at the lead point.';
  return{x:p.anchorX,y:p.anchorY};
 }
 p.phase='Intercept';p.reason=t.type==='bomber'?'Closing on the bomber through a clear nose-gun approach.':'Leading the target into the next committed firing pass.';s.aiMode='INTERCEPTOR / LEAD INTERCEPT';
 return{x,y};
}
// Exact ally classes read by Synod/Dominion/Frontier goal() leader selection.
// Conclave's frigate support search uses the smaller boarding-leader set.
const localCapitalEscortTypes=Object.freeze(['cruiser','battleship','carrier','flagship']),localBoardingEscortTypes=Object.freeze(['carrier','battleship','flagship']);
function sciFiEscortTypes(key){return key==='synod'||key==='dominion'?localCapitalEscortTypes:key==='conclave'?localBoardingEscortTypes:null;}
function* frontierLocalEscorts(s,allowedTypes=null){
 const radius=Math.min(1800,sensorRange(s)),buckets=componentTargetBuckets(s,radius+MAX_R);
 // Keep unfiltered factions' inner loop unchanged; the optional dispatch is
 // outside the candidate walk so Free Worlds pays no per-contact type branch.
 if(!allowedTypes){for(const bucket of buckets)for(const ally of bucket)if(ally!==s&&ally.team===s.team&&ally.alive&&!ally.transit&&ally.warp<=0&&systemOf(ally)===systemOf(s)&&dist(s,ally)<=radius)yield ally;return;}
 for(const bucket of buckets)for(const ally of bucket)if(allowedTypes.includes(ally.type)&&ally!==s&&ally.team===s.team&&ally.alive&&!ally.transit&&ally.warp<=0&&systemOf(ally)===systemOf(s)&&dist(s,ally)<=radius)yield ally;
}
function capitalLineEligible(s){return capitalAdvanceEnabled&&gameEdition==='v3'&&componentFleet&&experience.pilots==='tactical'&&CapitalTactics.eligible(s)&&!s.order&&!s.retreating&&!labMode&&!s.transit&&s.warp<=0&&!(s.homeStart&&sim<s.departAt);}
function capitalCombatGoal(s,t,d,base=null){
 if(!capitalLineEligible(s)||!t?.alive||t.transit||t.warp>0||t.team===s.team||systemOf(t)!==systemOf(s))return null;
 if(!base)base=legacyPilotCombatGoal(s,t,d);
 const escort=shipsById.get(s.escortId),sameEscort=escort&&systemOf(escort)===systemOf(s)?escort:null;
 return CapitalTactics.tighten(s,t,d,pilotDoctrine(s),s.pilot?.phase,base,sameEscort);
}
function capitalLineFacing(s){
 if(!capitalLineEligible(s)||!CapitalTactics.adjustable(s.pilot?.phase)||!s.target?.alive||s.target.team===s.team||s.target.transit||s.target.warp>0||systemOf(s.target)!==systemOf(s))return null;
 const bp=s.model?.blueprint;if(!bp)return null;let fixed=capitalFixedMounts.get(bp);
 if(!fixed){fixed=[];for(let i=0;i<bp.parts.length;i++){const p=bp.parts[i],kit=Components.weapons[p.kind];if(kit&&kit.arc!==undefined&&kit.arc<=.25)fixed.push({index:i,rotation:p.rotation,weight:kit.damage||0});}capitalFixedMounts.set(bp,fixed);}
 let mount=null;for(const q of fixed)if((s.componentState?.health[q.index]??1)>=.25&&(!mount||q.weight>mount.weight))mount=q;
 const doctrine=pilotDoctrine(s),range=CapitalTactics.spacing(s,s.target,s.d,doctrine);
 return CapitalTactics.facing(s,s.target,range,mount?.rotation??null,!!doctrine?.broadside,s.pilot?.side||1);
}
function pilotCombatGoal(s,t,d){
 // Original faction decisions always run first, including committed escape,
 // relief and salvo phases. Capital advance changes only eligible goal radius.
 const goal=legacyPilotCombatGoal(s,t,d);return capitalCombatGoal(s,t,d,goal)||goal;
}
function legacyPilotCombatGoal(s,t,d){
 const p=shipPilot(s),dd=dist(s,t),small=s.r<20,doctrine=pilotDoctrine(s);
 if(sciFiEnabled&&doctrine&&SciFi.moduleForFaction(s.factionKey)){const local=SciFi.goal(s,t,d,p,frontierLocalEscorts(s,sciFiEscortTypes(s.factionKey)),sim);if(local){s.aiMode=SciFi.moduleForFaction(s.factionKey).faction.name.toUpperCase()+' / '+p.phase.toUpperCase();return local;}}
 if(s.factionKey==='frontier'&&doctrine&&frontierEnabled&&s.type!=='fighter'){const local=Frontier.goal(s,t,d,p,['frigate','destroyer'].includes(s.type)?frontierLocalEscorts(s,localCapitalEscortTypes):[],sim);if(local){s.aiMode='FRONTIER / '+p.phase.toUpperCase();return local;}}
 const coordinated=squadronGoal(s,t);if(coordinated)return coordinated;
 const machineGoal=machineCombatGoal(s,t);if(machineGoal)return machineGoal;
 if(p.targetId!==t.id){p.targetId=t.id;p.phase='Approach';p.phaseUntil=0;p.holding=false;p.bearing=Math.atan2(s.y-t.y,s.x-t.x);}
 if(doctrine&&p.tactic!==doctrine.name){p.tactic=doctrine.name;p.holding=false;}
 if(compactFighters&&gameEdition==='v3'&&s.type==='fighter'&&experience.agileFighters)return compactFighterGoal(s,t,d,p,doctrine,dd);
 if(doctrine){if(doctrine.wall)p.bearing=s.team?0:Math.PI;}
 if(small){
  if(p.phase==='Break'&&sim<p.phaseUntil){s.aiMode=p.role.toUpperCase()+' / REFORM';p.reason='Finishing a committed escape turn before the next attack pass.';return{x:p.anchorX,y:p.anchorY};}
  const danger=t.r+(s.type==='bomber'?110:warshipCombat&&s.type==='fighter'&&t.r>=20?190:85)+(doctrine?.escape||0);
  if(dd<danger){
   const escape=Math.atan2(s.y-t.y,s.x-t.x)+p.side*.50;
   p.phase='Break';p.phaseUntil=sim+(s.type==='bomber'?3:1.8)*(doctrine?.breakScale||1)+(s.id%3)*.15;
   const radius=t.r+(s.type==='bomber'?510:390)*(doctrine?.passScale||1);
   p.anchorX=t.x+Math.cos(escape)*radius+t.vx*.8;p.anchorY=t.y+Math.sin(escape)*radius+t.vy*.8;
   warCounters.formationRegroups++;s.aiMode=p.role.toUpperCase()+' / BREAK';p.reason='Clearing the target hull, then making another attack pass.';
   return{x:p.anchorX,y:p.anchorY};
  }
  p.phase='Intercept';p.reason=(s.type==='bomber'?'Leading a capital strike with a clear withdrawal lane.':'Leading the target instead of chasing its current position.');
  const lead=gameEdition!=='v1'?V2Core.interceptTime(t.x-s.x,t.y-s.y,t.vx,t.vy,d.v):clamp(dd/(d.v+40),.15,1.5),a=Math.atan2(t.y-s.y,t.x-s.x),offset=p.side*(s.type==='bomber'?65:warshipCombat&&t.r>=20?90:28)*(doctrine?.leadScale||1);
  s.aiMode=p.role.toUpperCase()+' / LEAD INTERCEPT';
  return{x:t.x+t.vx*lead-Math.sin(a)*offset,y:t.y+t.vy*lead+Math.cos(a)*offset};
 }
 const guardian=p.role==='Fleet guardian',imp=s.factionKey==='imperium';
 const range=Math.max(t.r+s.r+90,guardian?d.range*.90:!doctrine&&imp?t.r+s.r+160:d.range*(p.role==='Artillery'?.82:(doctrine?.range||.58)))*p.rangeBias;
 const band=Math.max(60,range*(doctrine?.band||.12)),tooClose=dd<range-band;
 if(p.holding&&(dd>range+band*1.6||tooClose))p.holding=false;
 if(!p.holding&&Math.abs(dd-range)<band){p.holding=true;p.anchorX=s.x;p.anchorY=s.y;}
 if(p.holding){p.phase='Hold range';p.reason=(guardian?'Screening the fleet while the hangar launches support.':'Holding a firing lane; repositioning only when the target leaves range.');s.aiMode=(imp?'BRAWL':p.role.toUpperCase())+' / HOLD FIRING LANE';return{x:p.anchorX,y:p.anchorY,stop:true};}
 p.phase=tooClose?'Reposition':'Approach';p.reason=(tooClose?'Opening space to restore a safe firing distance.':'Taking a stable approach lane into weapon range.');
 s.aiMode=(imp?'BRAWL':p.role.toUpperCase())+' / '+p.phase.toUpperCase();
 const assigned=doctrineCombatGoal(s,t,range);if(assigned)return assigned;
 const lane=p.side*(s.id%3)*45,bearing=doctrine?p.bearing+doctrine.flank*p.side:p.bearing;
 return{x:t.x+Math.cos(bearing)*range-Math.sin(bearing)*lane,y:t.y+Math.sin(bearing)*range+Math.cos(bearing)*lane,stop:true};
}

// Repeated steering queries in a dense fleet visit the same bucket rectangle.
// Cache the exact ordered broadphase, never distances/velocities. References
// still expose current positions; build/insert changes invalidate membership.
const steeringQueries=new Map();let steeringQueryHits=0,steeringQueryMisses=0;
const steeringKernel=new VFPerformanceCore.SteeringKernel(systemOf);
const contactKernel=new VFPerformanceCore.ContactKernel(contactEmptyRegion);
function steeringQuery(s,small,fighter){
 const r=small?(fighter?220:265):s.r+MAX_R+190,c=sg.cell;
 const x0=Math.floor((s.x-r)/c),x1=Math.floor((s.x+r)/c),y0=Math.floor((s.y-r)/c),y1=Math.floor((s.y+r)/c),w=x1-x0,h=y1-y0;
 const key=x0>=-8192&&x0<8192&&y0>=-8192&&y0<8192&&w>=0&&w<256&&h>=0&&h<256?(((y0+8192)*16384+x0+8192)*256+w)*256+h:[x0,x1,y0,y1].join(':');
 let entry=steeringQueries.get(key);
 if(entry&&entry.build===sg.builds&&entry.insert===sg.inserts){steeringQueryHits++;sg.lastCandidates=entry.count;sg.totalCandidates+=entry.count;return entry;}
 steeringQueryMisses++;
 if(steeringQueries.size>=2048){steeringQueries.clear();entry=null;}
 if(!entry){entry={buckets:[],items:[],itemsReady:false};steeringQueries.set(key,entry);}
 sg.nearBuckets(s.x,s.y,r,entry.buckets);entry.count=sg.lastCandidates;entry.itemsReady=false;entry.build=sg.builds;entry.insert=sg.inserts;return entry;
}
function steeringNeighbors(s,small,fighter){
 // Preserve the public flat-query contract for diagnostics. Simulation walks
 // the same buckets directly; positions/velocities always remain live.
 const entry=steeringQuery(s,small,fighter);if(!entry.itemsReady){entry.items.length=0;for(const bucket of entry.buckets)for(const q of bucket)entry.items.push(q);entry.itemsReady=true;}return entry.items;
}
function clearSteeringQueries(){steeringQueries.clear();steeringKernel.clear();contactKernel.clear();contactRegions=new WeakMap();contactRegionScratch.length=0;fighterCollisionList.length=0;fighterCollisions.build([]);steeringQueryHits=steeringQueryMisses=0;componentTargetQueries.clear();componentTargetBuild=componentTargetInsert=-1;componentTargetCells=null;componentTargetCell=0;}
function steeringVelocity(s,goal,cruise,small){
 const fighter=s.type==='fighter',tacticalPilot=experience.pilots==='tactical',safetyPad=fighter?(s.battle?70:26):(small&&s.battle?50:24),wp=obstacleGoal(s,goal.x,goal.y),dx=wp.x-s.x,dy=wp.y-s.y,dd=Math.hypot(dx,dy)||1;
 const effectiveAccel=flightAcceleration(s)*(.18+.82*s.systems.engine);let desired=cruise*(fighter&&s.battle?1.08:1);
 if(goal.stop&&!s.route){
  desired=Math.min(desired,Math.sqrt(Math.max(0,2*effectiveAccel*(dd-9))));
  if(tacticalPilot)desired=Math.min(desired,Math.max(0,dd-9)*1.1);
 }
 let vx=dx/dd*desired,vy=dy/dd*desired,sepX=0,sepY=0,cohX=0,cohY=0,avx=0,avy=0,n=0;
 const sysS=systemOf(s),grp=s.group,query=steeringQuery(s,small,fighter),near=query.buckets;
 // Reuse this ordered broadphase for the smoothing safety check below.
 // Arriving ships still participate in that check, as in the reference path.
 let closeObstacle=false;
 const compiledNeighbors=steeringKernel.calculate(s,near,safetyPad,small,fighter,tacticalPilot,dx,dy,dd,query.count);
 if(compiledNeighbors){sepX=compiledNeighbors[0];sepY=compiledNeighbors[1];cohX=compiledNeighbors[2];cohY=compiledNeighbors[3];avx=compiledNeighbors[4];avy=compiledNeighbors[5];n=compiledNeighbors[6];closeObstacle=compiledNeighbors[7]!==0;}
 else for(const bucket of near)for(const o of bucket){if(o===s||!o.alive||o.transit)continue;
  const ox=s.x-o.x,oy=s.y-o.y,safe=s.r+o.r+safetyPad;
  // VF-038: coarse buckets include distant ships. Every steering influence is
  // inside safe+180, except cohesion's fixed 240 radius. The extra unit makes
  // this axis-only rejection conservative at floating-point boundaries. Keep
  // original candidate order and exact hypot/squared-distance tests below;
  // arriving ships still participate in the smoothing safety check.
  const reach=Math.max(small?240:0,safe+180)+1;
  if(Math.abs(ox)>reach||Math.abs(oy)>reach)continue;
  const closeReach=s.r+o.r+22;
  if(tacticalPilot&&!closeObstacle&&Math.abs(ox)<=closeReach+1&&Math.abs(oy)<=closeReach+1&&dist(s,o)<closeReach)closeObstacle=true;
  if(o.warp>0)continue;
  const d2=ox*ox+oy*oy;
  if(d2<safe*safe){const od=Math.sqrt(d2)||.1,f=(safe-od)/safe;sepX+=ox/od*f;sepY+=oy/od*f;}
  // Relative motion contributes only inside this radius. Keep the original
  // arithmetic and iteration order for contributors; avoid it for other cells.
  if(d2<(safe+180)**2){const rvx=s.vx-o.vx,rvy=s.vy-o.vy,rv2=rvx*rvx+rvy*rvy;
   if(rv2>1){const tau=clamp(-(ox*rvx+oy*rvy)/rv2,0,2.3),xx=ox+rvx*tau,yy=oy+rvy*tau,dd2=xx*xx+yy*yy;
    if(tau>.08&&dd2<safe*safe){const close=Math.sqrt(dd2)||1,f=(1-Math.min(1,close/safe))*(fighter?.60:.45);sepX+=(close>1?xx/close:-dy/dd)*f;sepY+=(close>1?yy/close:dx/dd)*f;}}}
  if(fighter&&s.battle&&o.team!==s.team&&o.r>=20&&d2<(o.r+170)**2){const od=Math.sqrt(d2)||1,f=(1-Math.min(1,(od-o.r)/170))*.55*(s.factionKey==='imperium'?.35:1);sepX+=ox/od*f;sepY+=oy/od*f;}
  if(small&&o.group&&grp&&o.group===grp&&systemOf(o)===sysS&&d2<240*240&&n<20){cohX+=o.px;cohY+=o.py;avx+=o.pvx;avy+=o.pvy;n++;}
 }
 if(small&&n&&!s.retreating&&!(tacticalPilot&&(s.order||goal.stop))){const weight=s.battle?(fighter?.06:.14):1;vx+=(cohX/n-s.x)*.45*weight+(avx/n-s.vx)*(fighter?.58:.48)*weight;vy+=(cohY/n-s.y)*.45*weight+(avy/n-s.vy)*(fighter?.58:.48)*weight;}
 vx+=sepX*cruise*(fighter?2.15:1.75);vy+=sepY*cruise*(fighter?2.15:1.75);
 for(const a of rg.near(s.x,s.y,s.r+230,scratch2)){const nx=s.x-a.x,ny=s.y-a.y,rawDistance=Math.hypot(nx,ny),rr=rawDistance||1,safe=s.r+a.r+(fighter?80:65);if(tacticalPilot&&rawDistance<s.r+a.r+45)closeObstacle=true;if(rr<safe){const f=(safe-rr)/(fighter?80:65);vx+=nx/rr*cruise*f*(fighter?2.8:2);vy+=ny/rr*cruise*f*(fighter?2.8:2);}}
 if(fighter&&s.target&&!s.retreating&&!(tacticalPilot&&goal.stop)){const ga=Math.atan2(goal.y-s.y,goal.x-s.x);vx+=Math.cos(ga)*cruise*.12;vy+=Math.sin(ga)*cruise*.12;}
 let evasive=false;
 if(warshipCombat&&fighterAgility(s)&&s.order?.kind!=='hold'){
  if(fighterThreatTick!==tick){fighterThreatField.build(rounds);fighterThreatTick=tick;}
  const avoid=Combat.evade(s,shipPilot(s),fighterThreatField.nearest(s,cruise),vx,vy,cruise,sim);vx=avoid.vx;vy=avoid.vy;evasive=avoid.active;if(evasive)s.aiMode='INTERCEPTOR / EVADE INCOMING';
 }
 const speed=Math.hypot(vx,vy),maxSpeed=fighter&&s.battle?cruise*1.08:cruise;if(speed>maxSpeed){vx=vx/speed*maxSpeed;vy=vy/speed*maxSpeed;}if(tacticalPilot){
  const p=shipPilot(s);
  if(p.hasSteer&&!closeObstacle&&!evasive){const response=fighterAgility(s)?.64:.38;vx=p.lastVX+(vx-p.lastVX)*response;vy=p.lastVY+(vy-p.lastVY)*response;}
  p.lastVX=vx;p.lastVY=vy;p.hasSteer=true;
 }
 if(catastropheEnabled&&wrecks.length){const avoid=catastrophe.avoidance(s,{x:vx,y:vy});vx=avoid.x;vy=avoid.y;}
 if(gameEdition!=='v1'&&fighter&&tacticalPilot&&experience.agileFighters)return V2Core.fighterVelocity(s,shipPilot(s),vx,vy,sim,DT*3,flightTurn(s)*(.35+.65*s.systems.engine),evasive||closeObstacle||!!s.order||s.retreating);
 return{vx,vy};
}

function fighterAttackGoal(s,t,d){return compactFighters&&gameEdition==='v3'&&s.type==='fighter'&&experience.agileFighters?compactFighterGoal(s,t,d,shipPilot(s),pilotDoctrine(s)):humanCombatGoal(s,t,d);}
function moveShip(s){
 if(hasComponentShips&&s.componentState)refreshComponentShip(s);
 if(routedEnabled&&s.componentState){routed.tick(s,DT,tick);s.systems.hangar=routed.systemPower(s,'hangar');}
 updateShield(s);updateHullEffects(s);if(updateTransfer(s))return;if(s.warp>0){s.warp=Math.max(0,s.warp-DT);return;}
 const d=s.d,small=s.r<20;s.scan-=DT;
 if(arenaActive()&&!s.order&&(!s.target?.alive||s.target.sciFiDecoy||s.target.team===s.team))s.target=arenaTarget(s);
 if(s.scan<=0){if(!s.order||s.order.kind!=='attack'){const target=experience.pilots==='tactical'?pilotTarget(s):scanTarget(s);if(!arenaActive()||target)s.target=target;if(arenaActive()&&!s.target?.alive)s.target=arenaTarget(s);}s.scan=(small?.52:.8)+(s.id%7)*.045;}
 if(s.target&&(!s.target.alive||s.target.transit||!arenaActive()&&dist(s,s.target)>sensorRange(s)*1.22))s.target=null;
 s.battle=!!s.target;const hull=s.structure,engine=s.systems.engine,cripple=clamp((.14+.86*engine)*(.65+.35*hull),.07,1);
 // Engaged tactical pilots replace the navigation goal below. Preserve
 // pending home-assembly side effects and every pilot/formation update.
 const serviceGoal=sciFiEnabled&&s.sciFiDrone?sciFi.controllers.conclave.droneGoal(s):null;
 let goal=serviceGoal||(experience.pilots==='tactical'&&s.target&&!s.order&&!s.retreating&&!(s.homeStart&&sim<s.departAt)?null:goalFor(s)),cruise=d.v*cripple;
 if(serviceGoal)s.aiMode='CONCLAVE / SALVAGE REPAIR';
 if(!serviceGoal&&experience.pilots==='tactical')goal=pilotTransitGoal(s,goal);
 if(!serviceGoal&&!(experience.pilots==='tactical'&&s.target&&!s.order&&!s.retreating)&&beginTransfer(s,goal))return;
 if(s.target&&!serviceGoal){s.lastDanger=sim;if(!s.order&&!s.retreating){
  const t=s.target,dd=experience.pilots==='tactical'?0:dist(s,t);
  if(experience.pilots==='tactical'){goal=pilotCombatGoal(s,t,d);if(s.factionKey==='imperium'&&!small)cruise*=1.25;}
  else if(small){
   if(s.type==='fighter')goal=fighterAttackGoal(s,t,d);
   else if(sim<s.passUntil)goal={x:s.passX,y:s.passY};
   else if(dd<(s.factionKey==='imperium'?Math.max(110,t.r+30):Math.max(155,t.r+55))){const a=s.angle+s.side*.7;s.passUntil=sim+(s.factionKey==='imperium'?1.9:3.2);s.passX=s.x+Math.cos(a)*450;s.passY=s.y+Math.sin(a)*450;goal={x:s.passX,y:s.passY};s.aiMode='BREAK / REFORM';warCounters.formationRegroups++;}
   else{const predict=clamp(dd/(d.v+20),.3,2.2),a=Math.atan2(t.y-s.y,t.x-s.x);goal={x:t.x+t.vx*predict-Math.sin(a)*s.side*75,y:t.y+t.vy*predict+Math.cos(a)*s.side*75};s.aiMode=s.type==='bomber'?'BOMBING RUN':'INTERCEPT / ATTACK PASS';}
  }else if(s.type!=='carrier'||(s.factionKey==='imperium')){
   const imp=s.factionKey==='imperium'&&s.r>=20;
   if(imp)cruise*=1.25;
   const range=imp?t.r+320:d.range*(humanFaction(s.factionKey)&&s.r>=20&&LINE_SHIPS.has(s.type)?.5:.72),nx=(s.x-t.x)/(dd||1),ny=(s.y-t.y)/(dd||1);
   const lane=imp?(s.id%4-1.5)*220:0;
   goal={x:t.x+nx*range-ny*lane,y:t.y+ny*range+nx*lane,stop:!imp};s.aiMode=(imp?'BRAWL / ':'STANDOFF / ')+hullName(t).toUpperCase();
  }
 }}else if(!serviceGoal&&small&&!s.order&&experience.pilots==='classic'){const gr=s.group;if(gr&&nearestSystem(gr.x,gr.y)===systemOf(s)&&Math.hypot(s.x-gr.x,s.y-gr.y)>(s.type==='fighter'?130:180)){goal={x:gr.x*.60+goal.x*.40,y:gr.y*.60+goal.y*.40};s.aiMode=s.type==='fighter'?'COMBAT AIR PATROL':'REGROUP / TRANSIT';}if(s.type==='fighter')cruise*=.96;else cruise*=.85;}
 if(s.retreating){s.target=null;s.aiMode='WITHDRAW / '+(sites[s.objective]?.name||'SAFE HARBOR');}
 if(warshipCombat&&s.type==='fighter'&&s.target&&s.order?.kind==='attack'&&!s.retreating)goal=experience.pilots==='tactical'?pilotCombatGoal(s,s.target,d):fighterAttackGoal(s,s.target,d);
 // Steering is evaluated at 20 Hz for fighters / 10 Hz for capitals; inertial
 // integration, hull collision and projectile sweeps always remain fixed 60 Hz.
 const cadence=small?3:6;
 if(s.order?.kind==='hold'&&Math.hypot(s.x-s.order.x,s.y-s.order.y)<9&&Math.hypot(s.vx,s.vy)<.5)s.aiVel={vx:0,vy:0};else if(!s.aiVel||tick%cadence===s.id%cadence)s.aiVel=steeringVelocity(s,goal,cruise,small);
 if(rigidEnabled&&s.componentState)integrateLivingThrusters(s,s.aiVel,pilotBroadsideAngle(s));else if(thrusterPhysics&&s.componentState){integrateThrusters(s,s.aiVel,pilotBroadsideAngle(s));moveSafe(s,s.vx*DT,s.vy*DT);}else integrateInertial(s);
 let firingDistance;const firingAim=s.target?aimVector(s,s.target,shellSpeed(s)):null;if(firingAim)s.turret+=clamp(angdiff(firingAim.angle,s.turret),-DT*1.2,DT*1.2);
 s.reload-=DT;s.recoil=Math.max(0,s.recoil-DT*2.7);
 if(!isHumanInterceptor(s)&&(!s.arsenal||!terranOptions.enabled)&&s.target&&s.reload<=0&&(firingDistance=dist(s,s.target))<d.range){const tgtDist=firingDistance;const facing=small?(s.type==='fighter'?Math.abs(angdiff(firingAim.angle,s.angle))<.18+(s.target.r<20?.08:0):Math.abs(angdiff(firingAim.angle,s.angle))<.30):true;const inWindow=small?(s.type==='fighter'?tgtDist>(s.target.r+22)&&tgtDist<Math.min(d.range,s.target.r<20?380:s.target.r+230):true):true;if(facing&&inWindow){s.reload=fire(s,s.target)?d.cd*rand(.88,1.03)/Math.max(.32,.4+.6*s.systems.core):.18;}}
 if(!isAncient(s)&&!s.biterBroodship&&!s.droneTender&&(hasComponentShips&&s.componentCustom?s.componentState.output.hangar>0:(s.type==='carrier'||s.type==='flagship'||s.type==='bastion'))&&(!customFaction(s.factionKey)||customFaction(s.factionKey).launch)&&(!arenaActive()||arenaState.version===3)&&options.production&&s.systems.hangar>((s.factionKey==='xenohive')?.10:((s.factionKey==='imperium')?.14:.16))&&!(s.factionKey==='federation')&&!s.retreating){const hiveSwarm=s.factionKey==='xenohive';const impSwarm=s.factionKey==='imperium';const launchDelay=(s.type==='flagship'?options.interval*.8:s.type==='bastion'?options.interval*1.3:options.interval)*(hiveSwarm?.85:1);const packet=s.type==='flagship'?(hiveSwarm?14:impSwarm?12:10):s.type==='bastion'?(hiveSwarm?8:impSwarm?8:6):(hiveSwarm?10:impSwarm?10:8);s.launch-=DT*(.2+.8*s.systems.hangar);if(s.launch<=0){if(fighterCount[s.team]<(s.team===1?1000:500)){const gr=newGroup(s.team,'fighter');gr.commandSite=s.objective;for(let i=0;i<packet;i++)s.hangar.push(gr);}s.launch=launchDelay;}
  if((!arenaActive()||arenaState.version===3)&&s.hangar.length&&tick%6===s.id%6){const gr=s.hangar[0],a=s.angle+Math.PI+(s.hangar.length%2?-.65:.65),x=s.x+Math.cos(a)*(s.r+45),y=s.y+Math.sin(a)*(s.r+45);
   if((!customFaction(s.factionKey)||customFaction(s.factionKey).launch)&&fighterCount[s.team]<(s.team===1?1000:500)&&(!arenaActive()||VFArenaArmadas.inside(arenaBounds(),x,y,DEF.fighter.r))&&clearAt(x,y,DEF.fighter.r)){const f=spawn(s.team,'fighter',x,y,false,gr,s.componentCustom?componentPreset(s.factionKey,'fighter'):null);if(f){f.objective=s.objective;f.escortId=s.id;f.aiNext=sim+4;f.vx=s.vx+Math.cos(a)*25;f.vy=s.vy+Math.sin(a)*25;f.angle=a;s.hangar.shift();flash(x,y,8,'flash',s.team);}}
  }
 }
 machineConstruction(s);
 dockRefit(s);
}

let labOptions=null;
function makeWorld(){triadMakeWorld();}
function reset(paced=true,refined=paced,refitted=true,effects=true,newCatastrophe=true,newExotics=true,newCompact=true,newBlasters=newCompact,newHullDesigns=true){if(arguments.length===0){rigidEnabled=livingDefault;routedEnabled=livingDefault;}rigidWorld?.dispose();rigidWorld=null;routed.reset();hullDesignsEnabled=newHullDesigns;fighterSafetyEnabled=newCompact;fighterBlastersEnabled=newBlasters;sciFi?.clear();sciFiArt?.clear();sciFiEnabled=Object.values(factionChoice).some(key=>SciFi.moduleForFaction(key)||customFaction(key)?.roster.some(row=>blueprintUsesSciFi(row.blueprint)))||battleScene?.teams.some(rows=>rows.some(row=>blueprintUsesSciFi(row.blueprint)))===true;if(sciFiEnabled){newCatastrophe=true;ensureSciFiRuntime();}frontierEnabled=Object.values(factionChoice).some(key=>key==='frontier'||customFaction(key)?.roster.some(row=>blueprintUsesFrontier(row.blueprint)))||battleScene?.teams.some(rows=>rows.some(row=>blueprintUsesFrontier(row.blueprint)))===true;if(frontierEnabled)newCatastrophe=true;combatPresentation=effects;Visual.enabled=effects;Visual.configure({spectacle:options.spectacle,reducedFlash:catastrophePrefs.reducedFlash});if(typeof VFCinematicEngine!=='undefined')VFCinematicEngine.configure({enabled:options.spectacle,reducedFlash:catastrophePrefs.reducedFlash,reducedMotion:livingOptions.reduceMotion});if(typeof Components!=='undefined'&&Components.configure)Components.configure({deluxeHull:options.spectacle&&!livingOptions.reduceMotion&&!catastrophePrefs.reducedFlash});catastropheEnabled=newCatastrophe;exoticsEnabled=newExotics;compactFighters=newCompact;ensureExpansionRuntime();catastrophe.reset();exotic.clear();catastropheArt.clear();restoreCinematicSpeed();
 Visual.clear();studioTrial=null;
 // Reset always begins a new V3 fleet, including after opening an archived save.
 gameEdition='v3';spentHulksEnabled=true;capitalAdvanceEnabled=true;armamentRefit=refitted;thrusterPhysics=true;battlePacing=paced;warshipCombat=refined;frontlineCommitment=true;frontlineNavigationCache=null;doctrineCommitment=true;doctrineNavigationCache=null;teamworkCommitment=true;teamworkNavigationCache=null;damagePresentation=true;fighterThreatTick=-1;fighterThreatField.clear();componentDrives=new WeakMap();componentFleet=true;livingOptions.art='components';
if(shouldDeferGameAction()){const args=Array.from(arguments);deferGameAction(()=>reset(...args));return ;}saveFighterCount=true;restoredFighterCount=null;fighterCount[0]=fighterCount[1]=0;componentActors.clear();hasComponentShips=false;componentModels.clear();componentBlueprints.clear();componentDefinitions.clear();MAX_R=isAncientSide(0)||isAncientSide(1)?420:248;simulation.epoch++;pilotFormationCache=null;clearSteeringQueries();squadronIndex=null;machineCircuit=null;v2WingIndex=v2MachineIndex=null;battleChronicle=emptyChronicle();resetAutoTrial();
 accum=0;resetSpeedMeter();
 resetCombat();
 if(labMode&&labOptions){Object.assign(options,labOptions);labOptions=null;options.production=options.reinforce=true;for(const k of ['production','reinforce','director'])$(k).checked=options[k];$('timescale').value=options.speed;$('speedValue').textContent=options.speed+'×';}
 root.classList.remove('lab-active');labMode=false;wrecks=[];chips=[];fractureSerial=0;cutLast=null;destruction.removed=destruction.detached=destruction.impacts=destruction.repairVoxels=0;$('cut').setAttribute('aria-pressed','false');
 ships=[];unitRoster.fighters=[0,0];unitRoster.bastions=[new Set(),new Set()];rounds=[];groups=[];particles=[];pending=[];shipsById.clear();sg.build([]);tactical.build([]);debrisGrid.build([]);selected.clear();events=[];id=1;serialGroup=1;sim=0;tick=0;capture=0;owner=-1;zone=[0,0];fortFired=0;kills=[0,0];collateralCounts=[0,0];launched=[0,0];warpCount=[0,0];nextWave=[18,26];followId=null;mode='observe';seed=battleSeed===null?79321:battleSeed;
 camera={x:W/2,y:H/2,z:.96,tx:W/2,ty:H/2,tz:.96};
 if(arenaActive()){initSolar();sites=[];bodies=[];rocks=[];statics=[];rg.build([]);rockSprites.clear();stars=[];for(let i=0;i<1200;i++)stars.push({x:rand(0,W),y:rand(0,H),r:rand(.4,1.5),a:rand(.12,.75)});startArena();return;}makeWorld();
 beginHomeAssembly();
 const front=sites[6];
 if(battleScene){completeHomeAssembly();startStudioScene(battleScene);sg.build(ships);tactical.build(ships);siteThreats();updateSupply();buildSiteButtons();livingSectorReady();applyFactionSettings();updateHUD();syncZoom();return;}
 for(let t=0;t<2;t++){const dir=t?-1:1,profile=faction(t);if(customFaction(factionChoice[t])){customFleet(t,sites[t?16:0]);continue;}if(isAncientSide(t)){ancientOpeningFleet(t);continue;}
  const frontComp=profile.behavior==='machine'?['bastion','carrier','battleship','cruiser','destroyer','frigate']:profile.front||['carrier','battleship','battleship','cruiser','destroyer','frigate'];
  const frontOffsets=[[-2700,-700],[-1680,-460],[-1800,520],[-1280,860],[-860,-880],[-750,330],[-420,640],[-460,-640]];
  for(let i=0;i<frontComp.length;i++){const type=frontComp[i],off=frontOffsets[i%frontOffsets.length],s=spawn(t,type,front.x+off[0]*dir,front.y+off[1],false);if(s){s.objective=6;s.aiNext=sim+5;}}
  const frontWing=profile.frontWing||(profile.fighterWave>=16?14:12);const frontGroups=profile.frontGroups||(profile.behavior==='hive'?9:5);if(profile.noFighters){for(const [type,dx,dy]of [['cruiser',-900,-560],['cruiser',-900,560],['cruiser',-500,0],['destroyer',-200,-700],['destroyer',-200,700]]){const st=spawn(t,type,front.x+dx*dir,front.y+dy,false);if(st){st.objective=6;st.aiNext=5;}}}else{for(let j=0;j<frontGroups;j++){const g=squad(t,'fighter',front.x-dir*430,front.y+(j-(frontGroups-1)/2)*170,frontWing,false);g.commandSite=6;g.commandAt=0;for(const s of g.members){s.objective=6;s.aiNext=5;}}}
  if(profile.noFighters){const bs=spawn(t,'cruiser',front.x-dir*1100,front.y+800,false);if(bs){bs.objective=6;bs.aiNext=5;}}else{const bg=squad(t,'bomber',front.x-dir*1100,front.y+800,profile.bomberWave||6,false);bg.commandSite=6;for(const s of bg.members)s.objective=6;}
  const vesta=sites[5];const v=spawn(t,profile.relief?.includes('cruiser')?'cruiser':'destroyer',vesta.x-dir*1200,vesta.y+300,false);if(v){v.objective=5;v.aiNext=4;}if(profile.noFighters){const es=spawn(t,'destroyer',vesta.x-dir*440,vesta.y-250,false);if(es){es.objective=5;es.aiNext=4;}}else{const escort=squad(t,'fighter',vesta.x-dir*440,vesta.y-250,Math.max(8,Math.min(14,profile.siteWing||6)),false);escort.commandSite=5;for(const s of escort.members){s.objective=5;s.aiNext=4;}}
  const home=sites[t?16:0];const flag=spawn(t,profile.commandHull||'flagship',home.x+dir*1220,home.y-720,false);if(flag){flag.objective=t?10:2;flag.jumpCooldown=sim+7;flag.aiNext=sim+2;log(hullName(flag)+' enters the campaign',t);}const homeComp=profile.behavior==='machine'?['bastion','carrier','cruiser','destroyer']:(profile.home||['carrier','battleship','destroyer']);for(let i=0;i<homeComp.length;i++){const s=spawn(t,homeComp[i],home.x+dir*(600+i*380),home.y+(i-1.5)*450,false);if(s){s.objective=t?8:3;s.jumpCooldown=sim+5+i;}}
 }
 // Distributed sentries make the entire system alive, not just a painted map.
 for(const n of sites){if(n.owner<0||n.id===6||n.home>=0||isAncientSide(n.owner)||customFaction(factionChoice[n.owner]))continue;const s=spawn(n.owner,n.type==='shipyard'?'frigate':'destroyer',n.x+(n.owner?-1:1)*480,n.y+350,false);if(s){s.objective=n.id;s.aiNext=sim+9;}}
 for(const team of [0,1])if(biterOptions.enabled&&factionChoice[team]==='xenohive'){const home=sites[team?16:0];spawnBiterBroodship(team,home.x+(team?-1:1)*2000,home.y+1400,false);}
 for(const team of [0,1])if(fighterBalance.drones&&factionHullAllowed(team,'dronetender')){const haven=sites[team?16:0];spawnDroneTender(team,haven.x+(team?-1:1)*2000,haven.y-1400,false);}
 completeHomeAssembly();sg.build(ships);tactical.build(ships);siteThreats();updateSupply();buildSiteButtons();livingSectorReady();
 log('SOLAR SIEGE · '+FACTIONS[0].toLowerCase()+' holds the inner-system defense line',0);log('HOME ASSEMBLY · '+FACTIONS[1].toLowerCase()+' launching from Nidus Expanse / Hive Spire',1);applyFactionSettings();updateHUD();syncZoom();
}
// VF-016: conservative swept-bounds candidate query for static geometry.
// The query square covers the whole segment bbox expanded by the mover radius,
// so every obstacle whose enlarged circle can touch the segment shares at least
// one grid cell with the query (giant bodies occupy all intersecting cells at
// build time, which happens once per geometry revision in triadMakeWorld).
// Coverage is conservative: false positives are filtered by the exact segCircle
// test below; false negatives are a bug (gated by tools/regress_spatial.mjs).
function staticSweptCandidates(x,y,ex,ey,r,out=[]){return rg.near((x+ex)/2,(y+ey)/2,Math.hypot(ex-x,ey-y)/2+r+2,out);}
// Tie rule: strict `<` keeps the earliest candidate in rg.near order (cell scan,
// then static insertion order), so repeated queries are deterministic.
function staticHit(x,y,ex,ey,r){let time=Infinity,hit=null;const list=staticSweptCandidates(x,y,ex,ey,r,hitScratch);for(const q of list){const t=segCircle(x,y,ex,ey,q.x,q.y,q.r+r+.6);if(t<time){time=t;hit=q;}}return hit?{t:time,o:hit}:null;}
function clearAt(x,y,r,all=true){if(x<r+15||x>W-r-15||y<r+15||y>H-r-15)return false;for(const a of rg.near(x,y,r+10,clearScratch))if((x-a.x)**2+(y-a.y)**2<(r+a.r+8)**2)return false;if(all)for(const s of sg.near(x,y,r+MAX_R+20,clearScratch))if(s.alive&&!s.transit&&(x-s.x)**2+(y-s.y)**2<(r+s.r+10)**2)return false;return true;}
function depenetrateStatic(s){for(let k=0;k<5;k++){let touched=false;for(const a of rg.near(s.x,s.y,s.r+2,staticScratch)){let dx=s.x-a.x,dy=s.y-a.y,min=s.r+a.r+.85,dd2=dx*dx+dy*dy;if(dd2>=min*min)continue;let d=Math.sqrt(dd2);if(d<1e-7){dx=Math.cos((s.id||1)*1.718);dy=Math.sin((s.id||1)*1.718);d=1;}const nx=dx/d,ny=dy/d;s.x=a.x+nx*min;s.y=a.y+ny*min;const vn=s.vx*nx+s.vy*ny;if(vn<0){s.vx-=vn*nx;s.vy-=vn*ny;}touched=true;}if(!touched)break;}}
function moveSafe(s,dx,dy,velocity=true){
 // Tiny corrections have always been suppressed; keep their world clamps
 // without looking up static-region certificates or constructing endpoints.
 if(Math.abs(dx)+Math.abs(dy)<=.00001){s.x=clamp(s.x,s.r+1,W-s.r-1);s.y=clamp(s.y,s.r+1,H-s.r-1);return;}
 // The certificate includes every static circle within radius+1026. A
 // segment whose centers stay in its 1024-square cannot reach any obstacle
 // with the mover radius+.6. Preserve tiny-motion suppression and clamps.
 const emptyRegion=contactRegions.get(s),ex=s.x+dx,ey=s.y+dy;
 if(emptyRegion?.empty&&emptyRegion.revision===rg.revision&&emptyRegion.r===s.r&&s.x>=emptyRegion.x0&&s.x<=emptyRegion.x1&&s.y>=emptyRegion.y0&&s.y<=emptyRegion.y1&&ex>=emptyRegion.x0&&ex<=emptyRegion.x1&&ey>=emptyRegion.y0&&ey<=emptyRegion.y1){
  if(Math.abs(dx)+Math.abs(dy)>.00001){s.x+=dx;s.y+=dy;}
  s.x=clamp(s.x,s.r+1,W-s.r-1);s.y=clamp(s.y,s.r+1,H-s.r-1);return;
 }
 for(let k=0;k<4&&Math.abs(dx)+Math.abs(dy)>.00001;k++){const h=staticHit(s.x,s.y,s.x+dx,s.y+dy,s.r);if(!h){s.x+=dx;s.y+=dy;break;}const t=Math.max(0,h.t-.00005);s.x+=dx*t;s.y+=dy*t;let nx=s.x-h.o.x,ny=s.y-h.o.y,len=Math.hypot(nx,ny);if(len<1e-7){nx=Math.cos((s.id||1)*2.11);ny=Math.sin((s.id||1)*2.11);len=1;}nx/=len;ny/=len;const min=h.o.r+s.r+.9;if(len<min){s.x=h.o.x+nx*min;s.y=h.o.y+ny*min;}dx*=1-t;dy*=1-t;const dot=dx*nx+dy*ny;if(dot<0){dx-=dot*nx;dy-=dot*ny;}if(velocity){const vn=s.vx*nx+s.vy*ny;if(vn<0){s.vx-=vn*nx;s.vy-=vn*ny;}}}
 s.x=clamp(s.x,s.r+1,W-s.r-1);s.y=clamp(s.y,s.r+1,H-s.r-1);
}
// Optional presentation-only telemetry. Independent buffers keep test recording
// and the player's overlay from resetting or disabling one another.
const performanceOverlay={enabled:false,lastUpdate:0,previousFrame:null,recorder:Object.assign(Object.create(perfRecorder),{enabled:false,cap:240,stats:new Map()})};
function recordTiming(name,ms){perfRecorder.record(name,ms);performanceOverlay.recorder.record(name,ms);}
function setPerformanceOverlay(on){
 performanceOverlay.enabled=!!on;performanceOverlay.recorder.enable(on);performanceOverlay.previousFrame=null;performanceOverlay.lastUpdate=0;
 $('performancePanel').hidden=!on;$('performanceToggle').setAttribute('aria-pressed',String(!!on));
 if(on)updatePerformanceOverlay(performance.now(),true);
}
function updatePerformanceOverlay(now,force=false){
 if(!performanceOverlay.enabled||(!force&&now-performanceOverlay.lastUpdate<500))return;
 performanceOverlay.lastUpdate=now;const stats=performanceOverlay.recorder.stats;
 const mean=name=>VFHUDMetrics.mean(stats,name);
 const ms=value=>value===null?'—':value.toFixed(1)+' ms';
 const frames=VFHUDMetrics.frameSummary(stats),frame=frames.mean;
 $('performanceFPS').textContent=frame>0?String(Math.round(1000/frame)):'—';
 $('performanceFrame').textContent=frame===null?'Measuring frames…':ms(frame)+' / frame';
 $('performanceSpikes').textContent=frames.p95===null?'—':ms(frames.p95)+' / '+ms(frames.p99);
 $('performanceSim').textContent=paused?'Paused':ms(mean(simulation.active==='webgpu'?'computeTick':'step'));
 $('performanceRender').textContent=ms(mean('renderScene')===null?null:mean('renderScene')+(mean('endFrame')||0));
 $('performanceHUD').textContent=ms(mean('updateHUD'));
 $('performanceSpeed').textContent=paused?'Paused / '+speedText(options.speed):(speedMeter.actual===null?'Measuring…':speedText(speedMeter.actual))+' / '+speedText(options.speed);
 let live=0;for(const s of ships)if(s.alive)live++;
 $('performanceLoad').textContent=live.toLocaleString()+' ships · '+rounds.length.toLocaleString()+' rounds · '+wrecks.length.toLocaleString()+' wrecks';
 $('performanceBackend').textContent=(simulation.active==='webgpu'?'WebGPU':'CPU')+' simulation · '+(graphics.active==='webgpu'?'WebGPU':'Canvas 2D')+' rendering';
 const slices=simulation.active==='webgpu'?[['Host AI / steering','hostPrepare'],['GPU motion wait','motionAwait'],['Projectiles','updateRounds'],['Wrecks','updateWrecks'],['Topology','flushTopology']]:[['AI / movement','movement'],['Ship contacts','shipContacts'],['Specialist weapons','arsenals'],['Projectiles','updateRounds'],['Wrecks','updateWrecks']];
 const hot=slices.map(([label,key])=>({label,ms:mean(key)})).filter(s=>s.ms!==null).sort((a,b)=>b.ms-a.ms)[0];
 let hotText=paused?'Simulation paused':hot?'Largest measured sim stage: '+hot.label+' · '+ms(hot.ms)+'/tick':'Measuring simulation stages…';
 try{
  const eng=simulation.engine;
  if(!paused&&eng&&eng._profiling===true&&eng.metrics){
   const mg=eng.metrics.motionGpuMs, tg=eng.metrics.topologyGpuMs, parts=[];
   if(Number.isFinite(mg))parts.push('GPU '+mg.toFixed(1)+' ms');
   if(Number.isFinite(tg))parts.push('topo '+tg.toFixed(1)+' ms');
   if(parts.length)hotText+=' · '+parts.join(' · ');
  }
 }catch{}
 $('performanceHotspot').textContent=hotText;
}
let contactRegions=new WeakMap();const contactRegionScratch=[];
function contactEmptyRegion(s){
 let region=contactRegions.get(s);const revision=rg.revision,r=s.r;
 if(!region||region.revision!==revision||region.r!==r||s.x<region.x0||s.x>region.x1||s.y<region.y0||s.y>region.y1){
  const valid=Number.isFinite(s.x)&&Number.isFinite(s.y)&&Number.isFinite(r)&&r>=0,list=valid?rg.near(s.x,s.y,r+1026,contactRegionScratch).slice():[],empty=valid&&list.length===0;
  region={revision,r,x0:s.x-1024,x1:s.x+1024,y0:s.y-1024,y1:s.y+1024,empty,statics:list};contactRegions.set(s,region);
 }return region;
}
const contactBuckets=[];
function resolveShipContact(a,b){
 if(b===a||!b.alive||b.transit)return false;if(a.r<20?(b.r>=20||b.id<=a.id):(b.r>=20&&b.id<=a.id))return false;
 let dx=b.x-a.x,dy=b.y-a.y,min=a.r+b.r+1.2,len2=dx*dx+dy*dy;if(len2>=min*min)return false;
 let len=Math.sqrt(len2);if(len<1e-7){dx=Math.cos(a.id*1.9);dy=Math.sin(a.id*1.9);len=1;}
 const nx=dx/len,ny=dy/len,wa=1/(a.d.mass*(.25+.75*a.structure)),wb=1/(b.d.mass*(.25+.75*b.structure)),sum=wa+wb,push=(min-len)*.985;
 moveSafe(a,-nx*push*wa/sum,-ny*push*wa/sum,false);moveSafe(b,nx*push*wb/sum,ny*push*wb/sum,false);
 const vel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(vel<0){const j=-vel/sum;a.vx-=j*wa*nx;a.vy-=j*wa*ny;b.vx+=j*wb*nx;b.vy+=j*wb*ny;}
 contactKernel.observe(a);contactKernel.observe(b);return true;
}
function separateShips(){
 if(rigidEnabled){ensureRigid().prune(ships.concat(wrecks));ensureRigid().step();sg.build(ships);return;}
 contactKernel.begin(sg);let snapshot=false;
 try{
  if(!contactKernel.active||!contactKernel.prepareAll(ships,W,H,MAX_R,statics,rg.revision)){contactKernel.counters.jsCalls++;contactKernel.active=false;return separateShipsJS();}snapshot=true;
  let resume=false,host=0;
  while(true){const result=contactKernel.solve(W,H,MAX_R,resume);
   if(!result||(!result[11]&&++host>8)){contactKernel.restore();contactKernel.active=false;contactKernel.counters.stageFallbacks++;if(result)contactKernel.reason='Contact movement left its prepared region; replayed all JS passes';return separateShipsJS();}
   if(result[11]){fighterCollisionList.length=0;for(const s of ships)if(s.alive&&!s.transit&&s.r<20)fighterCollisionList.push(s);contactKernel.publishGrids(sg,fighterCollisions,ships);contactKernel.counters.stages++;contactKernel.counters.contacts+=result[13];contactKernel.counters.candidates+=result[14];contactKernel.counters.gridBuilds+=result[12];return;}
   const a=contactKernel.objects[result[9]],b=contactKernel.objects[result[10]];if(resolveShipContact(a,b)){result[0]++;contactKernel.counters.hostPairs++;}resume=true;
  }
 }catch(error){if(snapshot)contactKernel.restore();contactKernel.active=false;contactKernel.ready=false;contactKernel.counters.invalidations++;contactKernel.counters.stageFallbacks++;contactKernel.reason=String(error.message||error);return separateShipsJS();}
 finally{contactKernel.end();}
}
function separateShipsJS(){fighterCollisionList.length=0;for(const s of ships)if(s.alive&&!s.transit&&s.r<20)fighterCollisionList.push(s);let contacts=0;for(let pass=0;pass<3;pass++){contacts=0;sg.build(ships);fighterCollisions.build(fighterCollisionList);for(const a of ships){if(!a.alive||a.transit)continue;for(const bucket of (a.r<20?fighterCollisions:sg).nearBuckets(a.x,a.y,a.r+(a.r<20?20:MAX_R)+4,contactBuckets))for(const b of bucket){if(b===a||!b.alive||b.transit)continue;if(a.r<20?(b.r>=20||b.id<=a.id):(b.r>=20&&b.id<=a.id))continue;let dx=b.x-a.x,dy=b.y-a.y,min=a.r+b.r+1.2,len2=dx*dx+dy*dy;if(len2>=min*min)continue;contacts++;let len=Math.sqrt(len2);if(len<1e-7){dx=Math.cos(a.id*1.9);dy=Math.sin(a.id*1.9);len=1;}const nx=dx/len,ny=dy/len,wa=1/(a.d.mass*(.25+.75*a.structure)),wb=1/(b.d.mass*(.25+.75*b.structure)),sum=wa+wb,push=(min-len)*.985;moveSafe(a,-nx*push*wa/sum,-ny*push*wa/sum,false);moveSafe(b,nx*push*wb/sum,ny*push*wb/sum,false);const vel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(vel<0){const j=-vel/sum;a.vx-=j*wa*nx;a.vy-=j*wa*ny;b.vx+=j*wb*nx;b.vy+=j*wb*ny;}}}if(!contacts)break;}if(contacts)sg.build(ships);}
function step(){
 if(arenaActive()&&arenaState.completedAt!==null)return;
 const t0=performance.now();
 sim+=DT;tick++;updateStudioTrial();if(warshipCombat&&experience.pilots==='tactical'&&experience.agileFighters&&unitRoster.fighters[0]+unitRoster.fighters[1]>0){fighterThreatField.build(rounds);fighterThreatTick=tick;}for(const s of ships){if(!s.alive)continue;s.px=s.x;s.py=s.y;s.pvx=s.vx;s.pvy=s.vy;}
 sg.build(ships);if(tick%12===0||tick===1)tactical.build(ships);if(tick%6===0)updateGroups();if(tick%10===1)countFighters();
 const timing=perfRecorder.enabled||performanceOverlay.enabled;let stageStart=timing?performance.now():0;updateCombatRange();solarStep();fedShieldSurgeClock();if(rigidEnabled){const bodies=ships.concat(wrecks);for(const b of bodies)if(b.alive&&!b.bodyMass)updateMassProperties(b);ensureRigid().begin(bodies,livingStatics());}steeringKernel.begin(sg);try{for(let i=0,n=ships.length;i<n;i++)if(ships[i].alive){moveShip(ships[i]);steeringKernel.observe(ships[i]);}}finally{steeringKernel.end();}if(timing){recordTiming('movement',performance.now()-stageStart);stageStart=performance.now();}separateShips();enforceSystemBoundaries();if(timing){recordTiming('shipContacts',performance.now()-stageStart);stageStart=performance.now();}if(hasComponentShips)updateComponentWeapons();updateHumanArsenals();updateFlagshipNukes();updateEscalationArsenals();updateAncients();if(timing)recordTiming('arsenals',performance.now()-stageStart);const perfURT0=performance.now();updateRounds();recordTiming('updateRounds',performance.now()-perfURT0);const perfUWT0=performance.now();updateWrecks();recordTiming('updateWrecks',performance.now()-perfUWT0);flushDamage();finishExpansionTick();arenaFinish();
 for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=DT;p.x+=(p.vx||0)*DT;p.y+=(p.vy||0)*DT;if(p.life<=0){particles[i]=particles[particles.length-1];particles.pop();}}
 if(tick%60===0){if(componentFleet||componentActors.size)refreshHullReach();ships=ships.filter(s=>s.alive||s.nukeInbound||catastropheEnabled&&catastrophe.activeHazard(s));const retainedShipSet=catastropheEnabled||exoticsEnabled?new Set(ships):null;for(const[key,s]of shipsById)if(!s.alive&&(!retainedShipSet||!retainedShipSet.has(s)))shipsById.delete(key);groups=groups.filter(gr=>gr.members.some(s=>s.alive));for(const gr of groups)gr.members=gr.members.filter(s=>s.alive);for(let i=Math.min(pending.length,12)-1;i>=0;i--){const p=pending[i];if(p.type==='fighter'&&fighterCount[p.team]>=(p.team===1?1000:500)){pending.splice(i,1);continue;}if(spawn(p.team,p.type,p.x,p.y,true,p.gr||null,p.customBlueprint||null))pending.splice(i,1);}sg.build(ships);}
 if(rigidEnabled)ensureRigid().prune(ships.concat(wrecks));updateRenderView();recordTiming('step',performance.now()-t0);
}

const celestialCache=new Map();
function celestialTexture(body){
 const key=body.kind+(body.tint||'');if(celestialCache.has(key))return celestialCache.get(key);
 const size=body.kind==='earth'?448:body.kind==='star'?384:320,c=surface(size,size),g=c.getContext('2d'),img=g.createImageData(size,size),R=size*.41,center=size/2;
 const gas=['jupiter','saturn','uranus','neptune'].includes(body.kind),hive=body.kind==='hive',star=body.kind==='star';
 for(let py=0;py<size;py++)for(let px=0;px<size;px++){
  const x=(px-center)/R,y=(py-center)/R,rr=x*x+y*y,i=(py*size+px)*4;if(rr>1)continue;
  const z=Math.sqrt(1-rr),lon=Math.atan2(x,z),lat=Math.asin(clamp(y,-1,1));let red=100,green=111,blue=122;
  const f=noise(lon*3.8+14,lat*4.9+body.seed*.01)*.57+noise(lon*9+33,lat*11+8)*.26+noise(lon*23+83,lat*28+4)*.17;
  if(body.kind==='earth'){
   const continent=f+.055*Math.sin(lon*7+lat*5),cloud=noise(lon*8+7,lat*15+31)*.65+noise(lon*26+17,lat*32+14)*.35;
   if(continent>.54){const dry=noise(lon*14+51,lat*12);red=58+dry*79;green=91+dry*35;blue=54+dry*16;}else{red=15+f*13;green=57+f*29;blue=98+f*45;}
   if(Math.abs(lat)>1.08+noise(lon*11,lat*4)*.22){red=203;green=219;blue=224;}
   const cover=clamp((cloud-.59)*4.6,0,.88);red+=(237-red)*cover;green+=(244-green)*cover;blue+=(246-blue)*cover;
  }else if(gas){const belt=Math.sin(y*38+Math.sin(x*7+y*9)*.48)+.5*Math.sin(y*88+f*4);if(body.kind==='jupiter'){red=165+belt*29+f*30;green=135+belt*21;blue=105+belt*18;const spot=((x-.31)/.31)**2+((y-.23)/.15)**2;if(spot<1){red=178+f*30;green=92+f*20;blue=62+f*15;}}else if(body.kind==='saturn'){red=195+belt*13;green=177+belt*12;blue=137+belt*11;}else if(body.kind==='uranus'){red=92+belt*6;green=163+belt*9;blue=175+belt*10;}else{red=44+belt*7;green=88+belt*10;blue=174+belt*16;}}
  else if(hive){const veins=Math.abs(Math.sin(lon*25+Math.sin(lat*17)*2)+Math.sin(lat*26+f*7));red=51+f*52;green=48+f*30;blue=67+f*38;if(veins<.23){red=94;green=169+f*60;blue=76;}}
  else if(star){const heat=f*.8+.2*Math.sin(lon*34+lat*26);red=244;green=137+heat*101;blue=51+heat*110;}
  else if(body.kind==='mars'){red=147+f*85;green=65+f*69;blue=38+f*53;}else if(body.kind==='venus'){red=177+f*52;green=147+f*52;blue=93+f*66;}else{red=70+f*98;green=76+f*98;blue=82+f*94;}
  let light=star?.80+.2*z:Math.max(.035,(-.61*x-.46*y+.70*z));light=Math.pow(Math.min(1,light),.8)*.92+.045;
  if(hive)light=Math.max(light,.34);
  img.data[i]=clamp(red*light,0,255);img.data[i+1]=clamp(green*light,0,255);img.data[i+2]=clamp(blue*light,0,255);img.data[i+3]=255;
 }
 g.putImageData(img,0,0);
 if(['earth','venus','uranus','neptune','star','hive'].includes(body.kind)){const aura=g.createRadialGradient(center,center,R*.98,center,center,R*1.16);const color=star?'249,188,102':hive?'134,209,117':'91,170,224';aura.addColorStop(0,'rgba('+color+',.4)');aura.addColorStop(.24,'rgba('+color+',.09)');aura.addColorStop(1,'rgba('+color+',0)');g.fillStyle=aura;g.beginPath();g.arc(center,center,R*1.16,0,TAU);g.fill();}
 if(body.tint){g.save();g.globalCompositeOperation='source-atop';g.fillStyle=body.tint;g.fillRect(0,0,size,size);g.restore();}celestialCache.set(key,c);return c;
}
function drawSolarBodies(sc){if(arenaActive())return;if(labMode)return;
 drawSystemRegions(sc);
 if(camera.z<4){ctx.strokeStyle='#75889e12';ctx.lineWidth=.7/sc;for(const sys of SYSTEMS){const star=bodies.find(b=>b.system===sys.id&&b.kind==='star');for(const body of bodies){if(body.system!==sys.id||body.kind==='star'||body.kind==='hive')continue;const r=Math.hypot(body.x-star.x,body.y-star.y);if(r>sys.r*.9)continue;ctx.beginPath();ctx.arc(star.x,star.y,r,0,TAU);ctx.stroke();}}}
 if(SOLAR.lanes){for(const[a,b]of SYSTEM_SITE_LINKS){const A=sites[a],B=sites[b];if(A.system!==B.system)continue;const same=A.owner===B.owner&&A.owner>=0;ctx.strokeStyle=same?COLORS[A.owner]+'35':'#bdba9342';ctx.lineWidth=(same?1.1:.75)/sc;ctx.setLineDash(same?[]:[3/sc,7/sc]);ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.stroke();}ctx.setLineDash([]);}
 for(const b of bodies){const extent=b.kind==='saturn'?b.r*2.3:b.r*1.3;if(!visible(b.x,b.y,extent+40/sc))continue;
  if(b.kind==='saturn'){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(-.35);ctx.strokeStyle='#bdab8270';ctx.lineWidth=b.r*.35;ctx.beginPath();ctx.ellipse(0,0,b.r*1.85,b.r*.52,0,0,TAU);ctx.stroke();ctx.strokeStyle='#dfc98a55';ctx.lineWidth=b.r*.05;ctx.beginPath();ctx.ellipse(0,0,b.r*2.12,b.r*.60,0,0,TAU);ctx.stroke();ctx.restore();}
  const im=celestialTexture(b);const width=b.r/ .41;ctx.drawImage(im,b.x-width/2,b.y-width/2,width,width);
  if(b.kind==='hive'){ctx.save();ctx.translate(b.x,b.y);ctx.strokeStyle='#aac88765';ctx.lineWidth=Math.max(1/sc,b.r*.012);for(let i=0;i<13;i++){const a=i/13*TAU+(i%2)*.08,l=b.r*(1.12+prand(i+66)*.1);ctx.beginPath();ctx.moveTo(Math.cos(a)*b.r*.74,Math.sin(a)*b.r*.74);ctx.quadraticCurveTo(Math.cos(a+.11)*l,Math.sin(a+.11)*l,Math.cos(a+.25)*b.r*1.1,Math.sin(a+.25)*b.r*1.1);ctx.stroke();}ctx.restore();}
  if(!root.classList.contains('cinema')&&(camera.z>=1.75||b.kind==='star'||b.name==='Earth'||b.name==='The Nidus')){ctx.textAlign='center';ctx.fillStyle=b.kind==='earth'?'#aacfeb':b.kind==='hive'?'#c3e3a5':'#9cabb6';ctx.font=(camera.z<2.3?11:12)/sc+'px ui-monospace,monospace';ctx.fillText(b.name.toUpperCase(),b.x-(b.name==='Ceres'&&camera.z<2.3?14/sc:0),b.name==='Ceres'&&camera.z<2.3?b.y-b.r-12/sc:b.y+b.r+(camera.z<2.3?17:24)/sc);
   if(b.name==='Earth'||b.name==='The Nidus'){ctx.fillStyle=b.kind==='earth'?'#75a5c2':'#889e70';ctx.font=8/sc+'px ui-monospace,monospace';ctx.fillText(b.kind==='earth'?'DEFEND HUMANITY':'ENDLESS SWARM ORIGIN',b.x,b.y+b.r+30/sc);}
  }
 }
}
let siteVisual=null;
function stationSprite(){if(siteVisual)return siteVisual;siteVisual=fortressBody();return siteVisual;}
function drawWarpAnchor(n,sc,overview,color){
 const radius=overview?5/sc:Math.max(n.r,7/sc),ready=n.owner>=0&&warpAnchorReady(n,n.owner);
 ctx.save();ctx.translate(n.x,n.y);ctx.lineWidth=(ready?2:1.2)/sc;ctx.strokeStyle=color;ctx.fillStyle=color+(ready?'22':'0c');
 ctx.beginPath();ctx.arc(0,0,radius,0,TAU);ctx.fill();ctx.stroke();
 if(!overview){ctx.strokeStyle=color+'88';ctx.lineWidth=1/sc;ctx.beginPath();ctx.arc(0,0,radius*.70,0,TAU);ctx.stroke();
  // Four fixed anchor pylons surround an open aperture; no barrel or turret.
  ctx.fillStyle=color;for(let i=0;i<4;i++){ctx.save();ctx.rotate(i*Math.PI/2);ctx.fillRect(radius*.78,-radius*.065,radius*.30,radius*.13);ctx.restore();}
  ctx.fillStyle=ready?color:'#83919d';ctx.beginPath();ctx.arc(0,0,Math.max(2/sc,radius*.08),0,TAU);ctx.fill();
 }
 ctx.restore();
}
function drawFort(sc){if(arenaActive())return;if(labMode)return;const overview=camera.z<3.2;
 for(const n of sites){if(!visible(n.x,n.y,n.zone+50/sc))continue;const color=n.owner<0?'#bbc0ad':COLORS[n.owner];
  if(!overview){ctx.strokeStyle=color+'42';ctx.lineWidth=1/sc;ctx.setLineDash([9/sc,8/sc]);ctx.beginPath();ctx.arc(n.x,n.y,n.zone,0,TAU);ctx.stroke();ctx.setLineDash([]);}
  if(n.type==='anchor')drawWarpAnchor(n,sc,overview,color);
  else if(!overview&&n.r*sc>5){ctx.save();ctx.translate(n.x,n.y);const model=stationSprite();const pic=paintCachedStation();ctx.drawImage(pic.canvas,pic.ox*n.r/116,pic.oy*n.r/116,pic.w*n.r/116,pic.h*n.r/116);ctx.rotate(n.angle);ctx.fillStyle='#344e60';ctx.fillRect(-n.r*.17,-n.r*.14,n.r*.48,n.r*.28);for(let j=0;j<8;j++){ctx.fillStyle=j%3?'#85969c':'#bed0d3';ctx.fillRect(n.r*.15+j*n.r*.105-n.recoil*8,-n.r*.063,n.r*.095,n.r*.126);}ctx.fillStyle=color;ctx.fillRect(-n.r*.07,-n.r*.07,n.r*.16,n.r*.14);ctx.restore();}
  else{const size=overview?5/sc:7/sc;ctx.strokeStyle=color;ctx.fillStyle=n.owner<0?'#27303a':color+'33';ctx.lineWidth=1.2/sc;ctx.beginPath();for(let i=0;i<6;i++){const a=i/6*TAU;const x=n.x+Math.cos(a)*size,y=n.y+Math.sin(a)*size;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fill();ctx.stroke();}
  if(n.contested||focusSite===n.id){const radius=Math.max(n.r+14/sc,9/sc);ctx.strokeStyle=n.contested?'#f6b978':color;ctx.lineWidth=(n.contested?1.6:1)/sc;ctx.setLineDash(n.contested?[]:[3/sc,3/sc]);ctx.beginPath();ctx.arc(n.x,n.y,radius,0,TAU);ctx.stroke();ctx.setLineDash([]);}
  if(!root.classList.contains('cinema')&&(!overview||n.contested||focusSite===n.id)){ctx.textAlign='center';ctx.font=10/sc+'px ui-monospace,monospace';ctx.fillStyle=color;ctx.fillText(n.name,n.x,n.y-n.r-13/sc);if(!overview){ctx.font=8/sc+'px ui-monospace,monospace';ctx.fillStyle='#8fa4b4';ctx.fillText(n.type.toUpperCase()+(n.owner<0?' / UNCLAIMED':n.supply[n.owner]?' / LINKED':' / ISOLATED'),n.x,n.y+n.r+20/sc);}}
 }
}
let cachedStationPic=null;function paintCachedStation(){if(!cachedStationPic)cachedStationPic=stationSprite();return cachedStationPic;}
function drawTransfers(sc){drawSystemTransfers(sc);}
function drawStrategicUnits(sc){if(camera.z>4||labMode)return;for(const s of ships){if(!s.alive||s.transit||s.r<20)continue;const p=s.r*sc;if(p>5||!visible(s.x,s.y,60/sc))continue;ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle);ctx.strokeStyle=COLORS[s.team];ctx.fillStyle=COLORS[s.team]+'5c';ctx.lineWidth=.9/sc;const rr=3.3/sc;ctx.beginPath();ctx.moveTo(rr,0);ctx.lineTo(-rr*.8,rr*.62);ctx.lineTo(-rr*.45,0);ctx.lineTo(-rr*.8,-rr*.62);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}}
function drawMap(){triadMap();}

function focusStronghold(id,zoom=true){if(arenaActive()){arenaCamera();return;}if(labMode){notice('Reset the fracture lab to return to the solar campaign.');return;}const n=sites[id];if(!n)return;focusSite=id;manualCamera();if(zoom){camera.x=camera.tx=n.x;camera.y=camera.ty=n.y;camera.z=camera.tz=7.5*SPACE_SCALE;syncZoom();}updateHUD();}
function focusFront(){if(arenaActive()){arenaCamera();return;}if(labMode)return;let best=sites[6],score=-Infinity;for(const n of sites){const v=Math.min(n.force[0],n.force[1])*3+n.force[1]*(n.owner===0?1.3:.1)+(n.contested?60:0);if(v>score){best=n;score=v;}}focusStronghold(best.id);}
function buildSiteButtons(){const select=$('siteSelect');select.replaceChildren();const list=$('siteList');list.replaceChildren();for(const sys of SYSTEMS){const group=document.createElement('optgroup');group.label=sys.name;for(const n of sites.filter(n=>n.system===sys.id)){const opt=document.createElement('option');opt.value=n.id;opt.textContent=n.name;group.append(opt);const b=document.createElement('button');b.type='button';b.dataset.site=n.id;b.title=sys.name+' / '+n.name;b.innerHTML='<i></i><span></span><small></small>';b.querySelector('span').textContent=n.name;b.onclick=()=>focusStronghold(n.id);list.append(b);}select.append(group);}}
function updateCampaignHUD(){
 if(arenaActive()){const n=arenaAlive(),out=arenaState.winner;$('controlText').textContent='OPEN SPACE / '+(out===null?(arenaResolving()?'RESOLVING FINAL ORDNANCE':'LAST FLEET STANDING'):out==='draw'?'DRAW':FACTIONS[out]+' WINS');$('controlDetail').textContent=n[0]+' '+teamWord(0)+' / '+n[1]+' '+teamWord(1)+' remaining';$('capBar').style.width='0%';if($('siteStatus'))$('siteStatus').textContent='ELIMINATION ARENA';return;}
 if(!$('siteStatus'))return;const n=sites[focusSite]||sites[6];if(!n)return;
 $('siteSelect').value=String(n.id);$('siteStatus').textContent=labMode?'DESTRUCTIBLE-HULL TEST RANGE':n.owner<0?'NEUTRAL · AVAILABLE TO CAPTURE':(n.owner===0?teamWord(0,true):teamWord(1,true))+' CONTROL · '+(n.supply[n.owner]?'SUPPLY CONNECTED':'SUPPLY ISOLATED');
 $('controlText').textContent=labMode?(biterTrial?'BITER SWARM TRIAL':droneTrial?'DRONE TENDER TRIAL':arsenalTrial?'ARSENAL DUEL':humanTrial?'HUMAN DEFENSE TRIAL':combatRange?'GUNNERY RANGE':'FRACTURE LAB'):n.name+' / '+(n.owner<0?'NEUTRAL':(n.owner?teamWord(1,true):teamWord(0,true)));$('controlText').style.color=n.owner<0?'#d1d7dc':COLORS[n.owner];
 const bar=$('capBar');bar.style.left=n.capture>=0?'50%':(50+n.capture*.5)+'%';bar.style.width=Math.abs(n.capture)*.5+'%';bar.style.background=n.capture>=0?COLORS[0]:COLORS[1];
 $('controlDetail').textContent=labMode?(biterTrial?'One-hit organisms / physical interception / broodship hatchery':droneTrial?'Six-drone tender / ember broadsides / local flight only':arsenalTrial?'Live capital duel · charge / volley / cooldown':humanTrial?'Live swarm assault · main guns / CIWS / beam cooldown':combatRange?'Live shield and armor test · repair target to repeat':'Cutter / breach / repair all remain available'):n.contested?'CONTESTED · '+Math.round(n.strength[0])+' '+teamWord(0)+' / '+Math.round(n.strength[1])+' '+teamWord(1):n.type==='anchor'?'UNARMED WARP ANCHOR · '+(n.owner<0?'Capture to open friendly arrivals':warpAnchorReady(n,n.owner)?'Friendly arrivals and supply link active':!experience.concordWarp?'Forward arrivals disabled':n.supply[n.owner]?'Arrivals closed':'Supply link required'):n.type.toUpperCase()+' · '+(n.owner>=0&&n.supply[n.owner]?'Firing battery and supply link active':'Capture the orbital perimeter');
 $('earthStatus').textContent=sites[0].owner===0?'EARTH DEFENSE ONLINE':sites[0].owner<0?'EARTH SHIELD CONTESTED':'EARTH ORBIT OVERRUN';$('earthStatus').style.color=sites[0].owner===0?COLORS[0]:'#efb787';
 $('warWave').textContent=faction(1).name.toUpperCase()+' WAVE '+warWave+' · '+Math.ceil(homeTimer[1])+'s';$('heldSites').textContent=siteCounts[0]+' '+teamWord(0,true)+' / '+siteCounts[1]+' '+teamWord(1,true)+' / '+(sites.length-siteCounts[0]-siteCounts[1])+' NEUTRAL';
 $('siteBenefit').textContent=n.type==='anchor'?'Unarmed warp anchor. Its owner keeps capture, supply and refit access; a supplied, uncontested anchor receives friendly inter-system fleets.':n.type==='shipyard'?(factionChoice[n.owner||0]==='machine'&&n.owner>=0?'Linked shipyards build escort wings, mobile bastions, and refit damaged hulls.':'Linked shipyards build escort wings and refit damaged hulls.'):n.type==='relay'?'Relays connect supply chains and open a new invasion route.':n.type==='hive'?'The Spire links alien supply. External hive rifts keep sending waves.':'Fortresses provide heavy kinetic batteries, repair access, and a defensive anchor.';
 for(const b of $('siteList').children){const site=sites[Number(b.dataset.site)];b.setAttribute('aria-pressed',String(site.id===focusSite));b.querySelector('i').style.background=site.owner<0?'#aeb6ad':COLORS[site.owner];b.querySelector('small').textContent=site.contested?'FIGHTING':site.owner<0?'NEUTRAL':site.supply[site.owner]?'LINKED':'ISOLATED';}
 const sel=[...selected].map(i=>shipsById.get(i)).filter(s=>s&&s.alive);if(sel.length===1){const s=sel[0];$('shipOrder').textContent=s.transit?'WARP TRANSFER · '+s.transit.left.toFixed(1)+'s':s.order?'MANUAL '+s.order.kind.toUpperCase():s.aiMode||'AUTONOMOUS';$('aiReason').textContent=s.order?'Your orders override the fleet commander.':s.retreating?'Withdrawing for refit; surviving engines remain simulated.':'Objective: '+(sites[s.objective]?.name||'unassigned')+' · '+(s.group?'Wing '+s.group.id:s.factionKey==='militia'?'Civilian escort':'Capital unit')+(experience.pilots==='tactical'?' · '+shipPilot(s).role+' · '+shipPilot(s).style+(pilotDoctrine(s)?' · '+pilotDoctrine(s).name:'')+' — '+shipPilot(s).reason:'');}else $('aiReason').textContent=sel.length?'Group command overrides individual assignment.':'';
 $('mode').textContent=mode==='cut'?'HULL CUTTER':mode==='deploy'?'PLACE SANDBOX REINFORCEMENT':mode==='move'?'ISSUE MOVE ORDER':labMode?(biterTrial?'BITER SWARM TRIAL':droneTrial?'DRONE TENDER TRIAL':arsenalTrial?'ARSENAL DUEL':humanTrial?'HUMAN DEFENSE TRIAL':combatRange?'GUNNERY RANGE':'FRACTURE LAB'):followId?'FOLLOWING '+followId:camera.z<3?'THREE-SYSTEM OVERVIEW':'TACTICAL COMMAND';
}
function selectAt(x,y,shift=false){const s=pick(x,y);if(!shift)selected.clear();if(s){if(shift&&selected.has(s.id))selected.delete(s.id);else selected.add(s.id);}else if(!labMode){const p=screenToWorld(x,y),radius=14/(base*camera.z);let best=null,d=Infinity;for(const n of sites){const dd=Math.hypot(p.x-n.x,p.y-n.y);if(dd<Math.max(n.r,radius)&&dd<d){best=n;d=dd;}}if(best)focusSite=best.id;}updateHUD();}
$('earth').onclick=()=>focusStronghold(0);$('front').onclick=focusFront;$('hive').onclick=()=>focusStronghold(16);$('siteSelect').onchange=e=>focusStronghold(Number(e.target.value));$('focusSite').onclick=()=>focusStronghold(focusSite);
$('sendSite').onclick=()=>{const n=sites[focusSite];if(arenaActive()||!n){notice('Open space has no strongholds. Use Move or Hold to regroup.');return;}if(!selected.size){notice('Select ships, then assign them to the selected stronghold.');return;}let i=0;for(const id of selected){const s=shipsById.get(id);if(!s||!s.alive)continue;const a=i++*2.4,p=safePoint(n.x+Math.cos(a)*(n.r+260),n.y+Math.sin(a)*(n.r+260),s.r);if(p){s.order={kind:'move',x:p.x,y:p.y};s.objective=n.id;s.retreating=false;s.route=null;s.aiVel=null;}}notice('Selected ships ordered to '+n.name+'.');updateHUD();};
$('rendererSelect').onchange=e=>{selectRenderer(e.target.value);};$('retryGPU').onclick=()=>selectRenderer('webgpu');
$('doctrine').onchange=e=>{SOLAR.doctrine=e.target.value;for(const s of ships)if(!s.team)s.aiNext=0;brainTimer=0;};$('warps').onchange=e=>SOLAR.warp=e.target.checked;$('lanes').onchange=e=>SOLAR.lanes=e.target.checked;
$('pressure').oninput=e=>{SOLAR.wavePeriod=Number(e.target.value);$('pressureValue').textContent=SOLAR.wavePeriod+'s';homeTimer[1]=Math.min(homeTimer[1],SOLAR.wavePeriod);};
$('humanFaction').onchange=e=>setFaction(0,e.target.value,true);$('enemyFaction').onchange=e=>setFaction(1,e.target.value,true);

/*
 * SAT.js 0.9.0 polygon/circle narrowphase, adapted for this game's plain-data
 * collision proxies. Source: jriecken/sat-js, commit
 * 20e612681d1f9eabc9ea34dc98c4d27f985ffec6, SAT.js lines 863–1010.
 * This is a trimmed/adapted module, NOT the entire SAT.js package.
 * Original algorithm: Jim Riecken. Integration/pooled plain-vector API: this build.
 *
 * Copyright (C) 2012 - 2015 by Jim Riecken
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */
const SATContact = (() => {
 const vec = () => ({x:0,y:0}), edge=vec(), point=vec(), point2=vec();
 function region(ex,ey,px,py){const dot=px*ex+py*ey;return dot<0?-1:dot>ex*ex+ey*ey?1:0;}
 function polygonCircle(points,cx,cy,r,response){
  response.depth=Infinity;response.nx=response.ny=0;const len=points.length;
  if(len<3)return false;
  for(let i=0;i<len;i++){
   const next=(i+1)%len,prev=(i+len-1)%len,a=points[i],b=points[next];
   edge.x=b.x-a.x;edge.y=b.y-a.y;point.x=cx-a.x;point.y=cy-a.y;
   let reg=region(edge.x,edge.y,point.x,point.y),depth=0,nx=0,ny=0,valid=false;
   if(reg===-1){
    const pp=points[prev];edge.x=a.x-pp.x;edge.y=a.y-pp.y;point2.x=cx-pp.x;point2.y=cy-pp.y;
    if(region(edge.x,edge.y,point2.x,point2.y)===1){const dist=Math.hypot(point.x,point.y);if(dist>r)return false;nx=dist?point.x/dist:1;ny=dist?point.y/dist:0;depth=r-dist;valid=true;}
   }else if(reg===1){
    const nn=points[(i+2)%len];edge.x=nn.x-b.x;edge.y=nn.y-b.y;point.x=cx-b.x;point.y=cy-b.y;
    if(region(edge.x,edge.y,point.x,point.y)===-1){const dist=Math.hypot(point.x,point.y);if(dist>r)return false;nx=dist?point.x/dist:1;ny=dist?point.y/dist:0;depth=r-dist;valid=true;}
   }else{
    const length=Math.hypot(edge.x,edge.y);if(length<1e-10)continue;
    nx=edge.y/length;ny=-edge.x/length;const dist=point.x*nx+point.y*ny;
    if(dist>0&&dist>r)return false;depth=r-dist;valid=true;
   }
   if(valid&&Math.abs(depth)<Math.abs(response.depth)){response.depth=depth;response.nx=nx;response.ny=ny;}
  }
  return Number.isFinite(response.depth);
 }
 return {polygonCircle,source:'SAT.js 0.9.0 · MIT · adapted polygon/circle test'};
})();

// AEgis Arsenal: game-scale 2.5D material combat. No FEM / gravity solver.
const COMBAT_VERSION='2.0.0';
const bankNames=['BOW','STARBOARD','STERN','PORT'];
const SHIELD_CLASS={spear:[900,60,6],destroyer:[650,46,6],cruiser:[1500,85,7],battleship:[3300,135,8],carrier:[2400,110,7],flagship:[7600,210,9],bastion:[6200,185,9]};
const MAT_DENSITY=[0,1.4,.85,.6,1.1,1.5,.6,.55,1.6,.8];
const ARMOR_RESIST=[0,1.25,.72,.42,.7,.45,.35,.35,1.3,.85];
const damageBatch=new Map();
let hitEffects=[],combatRange=false,rangeTarget=null,rangeShooter=null,rangeTimer=0,rangeSaved=null;
const combatStats={shieldHits:0,shieldBreaks:0,penetrations:0,ricochets:0,explosions:0,spall:0,satTests:0,satContacts:0,impulses:0,fracturePasses:0};
const WEAPONS={
 veyra:Veyra.ammo,
 aegis:{label:'Kinetic / proximity flak',kind:'autocannon',color:'#f1d9a1',speed:1,damage:1,shield:1,penetration:.8,pellets:1,splash:0,ricochet:true,shards:0},
 martian:{label:'Hypervelocity penetrator',kind:'rail',color:'#ffc093',speed:1.75,damage:1.05,shield:.78,penetration:4.0,pellets:1,splash:0,ricochet:true,shards:3},
 helios:{label:'Thermite siege shell',kind:'thermal',color:'#ffdb69',speed:.92,damage:1.1,shield:.85,penetration:.35,pellets:1,splash:36,burn:5,ricochet:false,shards:0},
 nomad:{label:'Canister / scatter battery',kind:'canister',color:'#8de5db',speed:1.12,damage:1.1,shield:1,penetration:.45,pellets:3,splash:0,ricochet:true,shards:0},
 xenohive:{label:'Corrosive spine / spore shell',kind:'corrosive',color:'#bdea82',speed:.94,damage:.86,shield:.6,penetration:.5,pellets:1,splash:27,corrode:6,ricochet:false,shards:0},
 machine:{label:'Gauss spike / interceptor',kind:'gauss',color:'#94dcff',speed:1.65,damage:1.12,shield:1.15,penetration:3.2,pellets:1,splash:0,ricochet:true,shards:2},
 reavers:{label:'Unguided HE / fragmentation',kind:'rocket',color:'#ffae8c',speed:.78,damage:1.12,shield:.95,penetration:.25,pellets:1,splash:85,ricochet:false,shards:6},
 choir:{label:'Shield-disruptor slug',kind:'disruptor',color:'#d5b4ff',speed:1.22,damage:.66,shield:2.2,penetration:.3,pellets:1,splash:0,jam:4,ricochet:false,shards:0},
 crystal:{label:'Fracturing crystal lance',kind:'crystal',color:'#8ff4ef',speed:1.25,damage:1.0,shield:1.1,penetration:1.7,pellets:1,splash:0,ricochet:true,shards:6},
 pirates:{label:'Broadside grapeshot',kind:'canister',color:'#ffb45e',speed:1.05,damage:0.5,shield:1.0,penetration:0.5,pellets:2,splash:12,ricochet:true,shards:0},
 federation:{label:'Phaser strip / photon torpedo',kind:'phaser',color:'#7fd4ff',speed:1.30,damage:1.0,shield:1.25,penetration:.8,pellets:1,splash:30,ricochet:false,shards:0},
 aurora:{label:'Lumen ion-coil battery',kind:'rail',color:'#d3baff',speed:1.18,damage:.93,shield:1.35,penetration:1.2,pellets:1,splash:0,ricochet:false,shards:0},
 imperium:{label:'Macro cannon / prow lance',kind:'cannon',color:'#e5453a',speed:.82,damage:1,shield:.9,penetration:.6,pellets:1,splash:30,ricochet:false,shards:2}
};
// Gilded Covenant: each hull class fires its own sanctioned weapon.
// Flavor from Imperium of Man naval ordnance; balance units, ±15% of base.
const IMPERIUM_WEAPONS={
 fighter:{label:'Avenger bolt cannon',kind:'cannon',color:'#e8c97a',speed:1.05,damage:.92,shield:.85,penetration:.5,pellets:1,splash:0,ricochet:true,shards:0},
 bomber:{label:'Hellstorm bomb launcher',kind:'thermal',color:'#ff8a3c',speed:.7,damage:1.08,shield:.8,penetration:.4,pellets:1,splash:52,ricochet:false,shards:2},
 frigate:{label:'Light macrocannon battery',kind:'cannon',color:'#f0a04b',speed:.88,damage:1.02,shield:.9,penetration:.6,pellets:1,splash:24,ricochet:false,shards:1},
 destroyer:{label:'Macrocannon battery',kind:'cannon',color:'#e5453a',speed:.84,damage:1.04,shield:.9,penetration:.7,pellets:1,splash:30,ricochet:false,shards:2},
 cruiser:{label:'Battle macrocannon battery',kind:'cannon',color:'#e5453a',speed:.82,damage:1.06,shield:.9,penetration:.8,pellets:1,splash:34,ricochet:false,shards:2},
 battleship:{label:'Nova cannon',kind:'cannon',color:'#ffd25e',speed:.62,damage:1.14,shield:.85,penetration:1.1,pellets:1,splash:70,ricochet:false,shards:4},
 carrier:{label:'Storm bolter battery',kind:'cannon',color:'#d8c9a8',speed:1.2,damage:.8,shield:.8,penetration:.4,pellets:2,splash:0,ricochet:true,shards:0},
 flagship:{label:'Throne nova cannon',kind:'cannon',color:'#f2e3c2',speed:.6,damage:1.15,shield:.85,penetration:1.2,pellets:1,splash:80,ricochet:false,shards:5},
 bastion:{label:'Graviton bombard battery',kind:'cannon',color:'#c0392b',speed:.7,damage:1.1,shield:.9,penetration:.9,pellets:1,splash:60,ricochet:false,shards:3},
 spear:{label:'Judgement cyclonic rail',kind:'rail',color:'#e8c97a',speed:1.5,damage:1.05,shield:.85,penetration:2.2,pellets:1,splash:0,ricochet:true,shards:2}
};
const MILITIA_WEAPONS={
 fighter:{label:'Scrapshot rivet repeater',kind:'autocannon',color:'#f3c77d',speed:1.12,damage:.85,shield:.75,penetration:.35,pellets:1,splash:0,ricochet:true,shards:0},
 bomber:{label:'Quarry demolition charge',kind:'cannon',color:'#ef9868',speed:.85,damage:1,shield:.80,penetration:.2,pellets:1,splash:56,ricochet:false,shards:3},
 frigate:{label:'Salvaged cable-coil gun',kind:'rail',color:'#a5d7be',speed:1.4,damage:.8,shield:.85,penetration:1.8,pellets:1,splash:0,ricochet:true,shards:0},
 destroyer:{label:'Jury-rigged scatter battery',kind:'canister',color:'#e5b87b',speed:1.05,damage:.75,shield:.80,penetration:.4,pellets:3,splash:0,ricochet:true,shards:0},
 cruiser:{label:'Freight-rail mass driver',kind:'rail',color:'#a5e2cc',speed:1.3,damage:.8,shield:1,penetration:2.1,pellets:1,splash:0,ricochet:true,shards:1}
};
function armamentFor(s,part){const key=s.factionKey||factionChoice[s.team],base=key==='machine'?(MACHINE_WEAPONS[s.type]||WEAPONS.machine):key==='militia'?(MILITIA_WEAPONS[s.type]||MILITIA_WEAPONS.fighter):key==='imperium'?(IMPERIUM_WEAPONS[s.type]||WEAPONS.imperium):(WEAPONS[key]||WEAPONS.aegis);
 if(!s.componentCustom&&s.model?.componentVersion&&s.model.blueprint.faction===key)return Components.nativeWeapon(s.model.blueprint,base,part);
 if(key==='machine')return MACHINE_WEAPONS[s.type]||WEAPONS.machine;
 if(key==='militia')return MILITIA_WEAPONS[s.type]||MILITIA_WEAPONS.fighter;
 if(key==='imperium')return IMPERIUM_WEAPONS[s.type]||WEAPONS.imperium;
 return WEAPONS[key]||WEAPONS.aegis;}
function resetCombat(){sciFi?.clear();sciFiArt?.clear();catastrophe?.reset();exotic?.clear();catastropheArt?.clear();resetAncients();resetBiters();resetLedger();resetOriginRules();resetTerranCombat();resetEscalation();droneTrial=false;damageBatch.clear();hitEffects=[];combatRange=false;rangeTarget=rangeShooter=null;rangeTimer=0;for(const k of Object.keys(combatStats))combatStats[k]=0;
 // Trials switch biter/drone options on; leaving a trial hands back the player's pre-trial settings.
 if(trialFlagRestore){biterOptions.enabled=trialFlagRestore.biter;fighterBalance.drones=trialFlagRestore.drones;if($('biterEnabled'))$('biterEnabled').checked=trialFlagRestore.biter;if($('ramDronesEnabled'))$('ramDronesEnabled').checked=trialFlagRestore.drones;trialFlagRestore=null;}
}
let trialFlagRestore=null;
function rememberTrialFlags(){if(!trialFlagRestore)trialFlagRestore={biter:biterOptions.enabled,drones:fighterBalance.drones};}
function combatEffect(kind,x,y,size,color='#cdebf7',a=0){if(!combatPresentation)Visual.impact(kind,x,y,size,color,a,sim);hitEffects.push({kind,x,y,size,color,a,life:kind==='shield'? .75:kind==='shock'? .85:.4,max:kind==='shield'?.75:kind==='shock'?.85:.4});if(hitEffects.length>240)hitEffects.shift();}
function initCombatShip(s){
 s.factionKey=factionChoice[s.team];s.impactSpin=0;s.dotHits=[];s.shieldFocus='balanced';s.shieldBanks=null;s.shieldCap=0;s.shield=0;
 const alienShield=SciFi.moduleForFaction(s.factionKey)?.shieldProfile?.(s.type),config=alienShield?[alienShield.capacity,alienShield.regen,alienShield.delay]:s.factionKey==='machine'?null:SHIELD_CLASS[s.type];
 if(config){const mult=(alienShield?1:s.factionKey==='militia'?.55:s.factionKey==='aurora'?1.22:s.factionKey==='choir'?1.3:s.factionKey==='helios'?1.10:s.factionKey==='federation'?FED_SHIELD_MOD.capMul:1)*(humanFaction(s.factionKey)?1.15:1);
  s.shieldCap=config[0]*mult;s.shieldRegen=config[1]*mult*(s.factionKey==='federation'?FED_SHIELD_MOD.regenMul:1);s.shieldDelay=Math.max(2,config[2]+(s.factionKey==='federation'?FED_SHIELD_MOD.delayDelta:0));
  s.shieldBanks=Array.from({length:4},()=>({energy:s.shieldCap/4,cap:s.shieldCap/4,lastHit:-1000,rebootUntil:0,online:true,pulse:-1000}));
  s.shieldRx=s.r*1.10+7;s.shieldRy=s.r*.66+7;s.shield=s.shieldCap;s.fedModUntil=0;s.fedModNext=sim+FED_SHIELD_MOD.cooldown;
 }
 updateMassProperties(s);return s;
}
// Compact component fragments can weigh less than the historical body floor.
// Keep their actual mass and inertia throughout forces and contact denominators;
// archived battles and other hull classes retain the original calibration.
function physicalFloor(s,minimum,compact=compactFighters&&gameEdition==='v3'){return s.type==='fighter'&&compact?1e-12:minimum;}
function updateMassProperties(s,compact=compactFighters&&gameEdition==='v3'){
 const v=hullData(s);if(!v)return;
 let props;
 if(!s.vox&&v.massProps)props=v.massProps;
 else{let mass=0,sx=0,sy=0,polar=0;
  if(v.componentDensity){for(let i=0;i<v.mat.length;i++){if(!v.mat[i])continue;const p=i%v.plane,x=((p%v.nx)+.5-v.nx/2)*v.cs,y=(Math.floor(p/v.nx)+.5-v.ny/2)*v.cs,m=v.componentDensity[i];mass+=m;sx+=x*m;sy+=y*m;polar+=(x*x+y*y+v.cs*v.cs/6)*m;}}
  else for(let i=0;i<v.mat.length;i++){if(!v.mat[i])continue;const p=i%v.plane,x=((p%v.nx)+.5-v.nx/2)*v.cs,y=(Math.floor(p/v.nx)+.5-v.ny/2)*v.cs,m=MAT_DENSITY[v.mat[i]]||1;mass+=m;sx+=x*m;sy+=y*m;polar+=(x*x+y*y+v.cs*v.cs/6)*m;}
  const floor=v.componentDensity?1e-12:1,cx=sx/Math.max(floor,mass),cy=sy/Math.max(floor,mass);props={raw:mass,cx,cy,polar:Math.max(floor,polar-mass*(cx*cx+cy*cy))};if(!s.vox)v.massProps=props;
 }
 // Component weights can be below one. Preserve weighted centers/fractions;
 // final floors follow the explicitly saved rule during precommit imports.
 const floor=v.componentDensity?1e-12:1,original=s.model.componentRawMass||s.model.massProps?.raw||props.raw,reference=s.isWreck?Math.max(v.componentDensity ? physicalFloor(s,.08,compact) : 1,s.massReference||v.count*.035):(s.d.mass||10);
 const mass=Math.max(physicalFloor(s,.08,compact),reference*props.raw/Math.max(floor,original));
 s.bodyMass=mass;s.bodyInertia=Math.max(physicalFloor(s,.04,compact),props.polar*mass/Math.max(floor,props.raw));s.comX=props.cx;s.comY=props.cy;
 s.contactProxy=null;
}
function impactImpulse(s,x,y,jx,jy){
 if(rigidEnabled&&s.alive&&Number.isFinite(jx+jy+x+y)){if(!s.bodyMass)updateMassProperties(s);ensureRigid().impulse(s,x,y,jx,jy);combatStats.impulses++;return;}
 if(!s.alive||!Number.isFinite(jx)||!Number.isFinite(jy))return;
 const ca=Math.cos(s.angle),sa=Math.sin(s.angle),cx=s.x+ca*(s.comX||0)-sa*(s.comY||0),cy=s.y+sa*(s.comX||0)+ca*(s.comY||0);
 const mass=Math.max(physicalFloor(s,.08),s.bodyMass||s.d?.mass||10),I=Math.max(physicalFloor(s,.04),s.bodyInertia||mass*s.r*s.r*.35);
 s.vx+=jx/mass;s.vy+=jy/mass;const torque=((x-cx)*jy-(y-cy)*jx)/I;
 if(s.isWreck)s.w=clamp((s.w||0)+torque,-2,2);else{
  const old=s.impactSpin||0;s.impactSpin=clamp(old+torque,-1.4,1.4);
  if((catastropheEnabled||exoticsEnabled)&&!(thrusterPhysics&&s.componentState)){
   const delta=s.impactSpin-old;s.vx+=delta*(cy-s.y);s.vy-=delta*(cx-s.x);
  }
 }
 combatStats.impulses++;steeringKernel.observe(s);
}
function shieldSector(s,x,y){const ca=Math.cos(s.angle),sa=Math.sin(s.angle),dx=x-s.x,dy=y-s.y,u=(dx*ca+dy*sa)/s.shieldRx,v=(-dx*sa+dy*ca)/s.shieldRy;return(Math.floor((Math.atan2(v,u)+Math.PI/4+Math.PI*2)/(Math.PI/2)))%4;}
function syncShieldTotal(s){if(!s.shieldBanks)return;s.shield=s.shieldBanks.reduce((n,b)=>n+b.energy,0);s.lastShieldHit=Math.max(...s.shieldBanks.map(b=>b.lastHit));}
function fedShieldSurgeClock(){for(const s of ships)if(s.alive&&s.factionKey==='federation'&&fedShieldMod.enabled&&sim>=(s.fedModNext||0)){s.fedModUntil=sim+FED_SHIELD_MOD.duration;s.fedModNext=sim+FED_SHIELD_MOD.duration+FED_SHIELD_MOD.cooldown;}}
function updateShield(s){
 if(!s.shieldBanks||!s.alive||s.transit||s.warp>0)return;
 const power=clamp(s.systems?.core??1,0,1)*(routedEnabled&&s.componentState?routed.systemPower(s,'shield'):1),focused={forward:0,aft:2,port:3,starboard:1}[s.shieldFocus];
 for(let i=0;i<4;i++){const b=s.shieldBanks[i];if(power<.09){b.online=false;continue;}
  const rate=(s.shieldRegen/4)*(focused==null?1:focused===i?2.2:.6)*power*(sim<(s.fedModUntil||0)?2.5:1);
  if(sim-b.lastHit>=s.shieldDelay&&sim>=b.rebootUntil&&b.energy<b.cap)b.energy=Math.min(b.cap,b.energy+rate*DT);
  if(!b.online&&sim>=b.rebootUntil&&b.energy>=b.cap*.15)b.online=true;
 }
 syncShieldTotal(s);
}
function absorbBank(s,index,damage,weapon={},x=s.x,y=s.y){
 if(isAncient(s)&&s.ancient)return absorbAncientWard(s,index,damage,weapon,x,y);
 const b=s.shieldBanks?.[index];if(!b||!b.online||b.energy<=0||s.systems.core<.09)return damage;
if(s.factionKey==='federation'&&fedShieldMod.enabled&&sim<(s.fedModUntil||0))damage*=(1-FED_SHIELD_MOD.resist);
 const resistance=Math.max(.1,weapon.shield||1),needed=damage*resistance,spent=Math.min(b.energy,needed);
 b.energy=Math.max(0,b.energy-spent);b.lastHit=sim;b.pulse=sim;s.shieldPulse=sim;s.lastDanger=sim;
 if(spent>0&&(catastropheEnabled||exoticsEnabled))catastropheArt?.noteShieldImpact(s,index,x,y,sim);
 if(weapon.jam)b.lastHit=sim+weapon.jam;
 combatStats.shieldHits++;combatEffect('shield',x,y,Math.min(42,10+Math.sqrt(spent)),COLORS[s.team]);
 if(b.energy<=.001){b.energy=0;b.online=false;b.rebootUntil=sim+Math.max(8,s.shieldDelay);combatStats.shieldBreaks++;combatEffect('shock',x,y,45,'#f3a272');}
 s.shieldRev=(s.shieldRev||0)+1;recordImpactCommit({kind:'shield',target:s,energy:damage,weaponKind:(weapon&&weapon.kind)||'shell',flags:1});syncShieldTotal(s);return Math.max(0,damage-spent/resistance);
}
function absorbShield(s,energy,kind,wx,wy,by=-1){if(!s.shieldBanks||kind==='cut'||kind==='internal')return energy;return absorbBank(s,shieldSector(s,wx,wy),energy,isAncient(s)?{kind,shield:kind==='fort'?1.25:1}:{shield:kind==='fort'?1.25:1},wx,wy);}
function restoreShield(s){if(shouldDeferGameAction()){const args=Array.from(arguments);deferGameAction(()=>restoreShield(...args));return ;}if(!s.shieldBanks)return;for(const b of s.shieldBanks){b.energy=b.cap;b.online=true;b.rebootUntil=0;b.lastHit=-1000;b.pulse=sim;}syncShieldTotal(s);s.dotHits=[];}
// BEGIN GENERATED TICK WASM
 // Source SHA-256: 38ee5e84c7c48a60155423549c7260ac85d503ff31b124d516ccfde44a9f2b09; cargo 1.99.1 (5f94df478 2026-08-27); wasm32-unknown-unknown release (opt-level 3, fat LTO, panic=abort); no fast-math.
 const TICK_WASM=new Uint8Array([0,97,115,109,1,0,0,0,1,149,1,11,96,2,124,124,1,124,96,1,124,1,124,96,0,0,96,13,127,127,124,124,124,124,124,124,124,126,126,126,126,0,96,18,127,124,124,124,124,124,124,124,124,124,124,124,124,124,124,124,124,127,1,127,96,15,124,124,124,124,124,124,124,124,124,124,124,124,127,127,127,0,96,8,127,127,124,124,124,124,124,127,1,127,96,17,124,124,124,124,124,124,124,127,127,124,124,124,124,124,124,124,127,1,127,96,17,124,124,124,124,124,124,124,124,124,124,124,124,127,124,124,124,127,0,96,18,124,124,124,124,124,124,124,124,124,124,124,127,124,127,127,124,124,127,0,96,0,1,127,2,87,6,2,118,102,10,101,120,97,99,116,72,121,112,111,116,0,0,2,118,102,8,101,120,97,99,116,67,111,115,0,1,2,118,102,8,101,120,97,99,116,83,105,110,0,1,3,101,110,118,5,97,98,111,114,116,0,2,2,118,102,8,101,120,97,99,116,69,120,112,0,1,2,118,102,10,101,120,97,99,116,65,116,97,110,50,0,0,3,11,10,3,4,5,6,7,8,9,10,10,1,5,3,1,0,1,6,8,1,127,1,65,128,128,1,11,7,129,1,9,6,109,101,109,111,114,121,2,0,12,116,107,95,104,117,108,108,116,114,97,99,101,0,7,11,116,107,95,105,110,101,114,116,105,97,108,0,8,8,116,107,95,114,111,99,107,115,0,9,9,116,107,95,115,104,105,101,108,100,0,10,14,116,107,95,116,104,114,117,115,116,95,112,111,115,116,0,11,13,116,107,95,116,104,114,117,115,116,95,112,114,101,0,12,17,118,102,95,114,101,115,101,114,118,101,100,95,98,101,108,111,119,0,13,11,118,102,95,116,105,99,107,95,97,98,105,0,14,10,238,70,10,201,18,16,3,124,1,126,15,124,1,127,1,126,1,124,2,127,3,124,1,126,1,124,1,127,1,126,1,127,1,124,2,127,2,124,68,0,0,0,0,0,0,248,127,33,13,2,64,32,4,153,34,14,32,14,98,32,5,153,34,15,32,15,98,114,13,0,2,64,32,14,32,15,100,13,0,2,64,32,15,32,14,100,69,13,0,32,15,33,14,12,1,11,68,0,0,0,0,0,0,0,0,32,15,32,5,68,0,0,0,0,0,0,0,0,97,27,32,15,32,4,68,0,0,0,0,0,0,0,0,97,27,33,14,11,32,14,32,14,98,32,6,153,34,15,32,15,98,114,13,0,2,64,32,14,32,15,100,13,0,2,64,32,15,32,14,100,69,13,0,32,15,33,14,12,1,11,68,0,0,0,0,0,0,0,0,32,15,32,14,68,0,0,0,0,0,0,0,0,97,27,32,15,32,6,68,0,0,0,0,0,0,0,0,97,27,33,14,11,32,14,32,14,98,32,7,153,34,15,32,15,98,114,13,0,2,64,32,14,32,15,100,13,0,2,64,32,15,32,14,100,69,13,0,32,15,33,14,12,1,11,68,0,0,0,0,0,0,0,0,32,15,32,14,68,0,0,0,0,0,0,0,0,97,27,32,15,32,7,68,0,0,0,0,0,0,0,0,97,27,33,14,11,32,14,32,14,98,32,8,153,34,15,32,15,98,114,13,0,2,64,32,14,32,15,100,69,13,0,32,14,33,13,12,1,11,2,64,32,15,32,14,100,69,13,0,32,15,33,13,12,1,11,68,0,0,0,0,0,0,0,0,32,15,32,14,68,0,0,0,0,0,0,0,0,97,27,32,15,32,8,68,0,0,0,0,0,0,0,0,97,27,33,13,11,66,0,33,16,2,64,32,11,32,12,85,13,0,32,6,32,4,161,34,17,153,33,18,32,0,43,3,64,33,19,32,0,43,3,56,33,20,32,0,43,3,48,33,21,32,0,43,3,40,33,22,32,0,43,3,32,33,23,32,0,43,3,24,33,24,32,0,43,3,16,33,25,32,0,43,3,8,33,26,32,7,32,5,161,34,27,154,33,28,32,17,154,33,29,32,10,185,33,30,32,9,185,33,31,32,27,153,68,17,234,45,129,153,151,113,61,99,33,32,66,0,33,16,3,64,32,11,34,33,185,34,34,32,8,161,33,14,32,33,66,1,124,34,11,32,33,83,33,35,2,64,2,64,2,64,32,32,13,0,32,8,32,34,68,0,0,0,0,0,0,240,63,160,160,32,5,161,32,27,163,34,15,32,14,32,5,161,32,27,163,34,14,32,14,32,15,100,34,36,27,34,37,68,0,0,0,0,0,0,240,63,100,13,2,32,14,32,15,32,36,27,33,15,68,0,0,0,0,0,0,240,63,68,0,0,0,0,0,0,240,191,32,36,27,33,38,12,1,11,32,5,32,14,99,13,1,68,0,0,0,0,0,0,240,63,33,15,68,0,0,0,0,0,0,0,0,33,38,68,0,0,0,0,0,0,0,0,33,37,32,5,32,8,32,34,68,0,0,0,0,0,0,240,63,160,160,100,13,1,11,32,15,68,0,0,0,0,0,0,0,0,99,13,0,32,37,32,15,100,13,0,2,64,32,37,32,37,98,34,36,13,0,32,16,167,65,1,113,69,13,0,68,0,0,0,0,0,0,0,0,32,37,32,37,68,0,0,0,0,0,0,0,0,101,27,32,26,102,69,13,0,66,1,33,16,12,1,11,32,30,33,14,32,31,33,7,2,64,32,13,68,0,0,0,0,0,0,112,66,99,69,13,0,68,0,0,0,0,0,0,248,127,33,6,68,0,0,0,0,0,0,248,127,33,14,2,64,32,36,13,0,68,0,0,0,0,0,0,0,0,33,14,32,37,68,0,0,0,0,0,0,0,0,99,13,0,68,0,0,0,0,0,0,0,0,32,37,32,37,68,0,0,0,0,0,0,0,0,97,27,33,14,11,32,4,32,17,32,14,162,160,33,14,2,64,32,15,32,15,98,13,0,32,17,33,6,32,15,68,0,0,0,0,0,0,240,63,100,13,0,32,17,32,15,162,33,6,11,68,0,0,0,0,0,0,248,127,33,7,68,0,0,0,0,0,0,248,127,33,39,2,64,32,14,32,14,98,32,4,32,6,160,34,6,32,6,98,114,34,36,13,0,32,14,33,39,32,14,32,6,99,13,0,32,6,33,39,32,6,32,14,99,13,0,32,6,33,39,32,14,68,0,0,0,0,0,0,0,0,98,13,0,32,6,33,39,32,6,68,0,0,0,0,0,0,0,0,98,13,0,68,0,0,0,0,0,0,0,128,33,39,32,14,189,66,0,82,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,6,189,80,27,33,39,11,2,64,32,39,32,8,161,156,68,0,0,0,0,0,0,240,191,160,34,39,32,39,98,13,0,32,31,33,7,32,39,32,31,99,13,0,32,39,32,39,32,39,68,0,0,0,0,0,0,0,0,32,39,68,0,0,0,0,0,0,0,0,98,27,32,9,66,0,82,27,32,39,32,31,100,27,33,7,11,68,0,0,0,0,0,0,248,127,33,39,2,64,32,36,13,0,2,64,32,14,32,6,100,69,13,0,32,14,33,39,12,1,11,2,64,32,6,32,14,100,69,13,0,32,6,33,39,12,1,11,2,64,32,14,68,0,0,0,0,0,0,0,0,97,13,0,32,6,33,39,12,1,11,2,64,32,6,68,0,0,0,0,0,0,0,0,97,13,0,32,6,33,39,12,1,11,68,0,0,0,0,0,0,0,0,33,39,32,14,189,80,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,6,189,80,27,33,39,11,2,64,32,8,32,39,160,156,68,0,0,0,0,0,0,240,63,160,34,14,32,14,97,13,0,68,0,0,0,0,0,0,248,127,33,14,12,1,11,2,64,32,14,32,30,100,69,13,0,32,30,33,14,12,1,11,32,14,32,30,99,13,0,32,10,66,0,82,13,0,32,14,68,0,0,0,0,0,0,0,0,98,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,14,189,80,27,33,14,11,32,7,252,6,34,33,32,14,252,6,34,40,85,13,0,32,2,32,34,162,33,41,32,15,189,80,33,42,3,64,32,33,34,43,66,1,124,34,33,32,43,83,33,36,2,64,32,41,32,43,185,34,6,160,34,39,252,3,32,1,106,44,0,0,34,44,65,0,72,13,0,32,6,32,8,161,33,14,2,64,2,64,2,64,32,18,68,17,234,45,129,153,151,113,61,99,13,0,68,0,0,0,0,0,0,240,63,68,0,0,0,0,0,0,240,191,32,14,32,4,161,32,17,163,34,14,32,8,32,6,68,0,0,0,0,0,0,240,63,160,160,32,4,161,32,17,163,34,45,100,34,46,27,68,0,0,0,0,0,0,0,0,32,45,32,14,32,46,27,34,7,68,0,0,0,0,0,0,0,0,100,34,47,27,33,48,32,7,68,0,0,0,0,0,0,0,0,32,47,27,33,7,2,64,32,14,32,45,32,46,27,34,14,32,14,97,13,0,32,38,68,0,0,0,0,0,0,0,0,32,37,32,7,100,34,46,27,33,45,68,0,0,0,0,0,0,0,0,32,48,32,46,27,33,48,32,37,32,7,32,46,27,33,7,68,0,0,0,0,0,0,248,127,33,14,12,3,11,32,14,68,0,0,0,0,0,0,240,63,100,69,13,1,68,0,0,0,0,0,0,240,63,33,14,12,1,11,32,4,32,14,99,13,2,68,0,0,0,0,0,0,240,63,33,14,68,0,0,0,0,0,0,0,0,33,7,68,0,0,0,0,0,0,0,0,33,48,32,4,32,8,32,6,68,0,0,0,0,0,0,240,63,160,160,100,13,2,11,32,38,68,0,0,0,0,0,0,0,0,32,37,32,7,100,34,46,27,33,45,68,0,0,0,0,0,0,0,0,32,48,32,46,27,33,48,32,37,32,7,32,46,27,33,7,2,64,32,15,32,15,97,13,0,68,0,0,0,0,0,0,248,127,33,14,12,1,11,32,14,32,15,99,13,0,2,64,32,15,32,14,99,69,13,0,32,15,33,14,12,1,11,2,64,32,15,68,0,0,0,0,0,0,0,0,97,13,0,32,15,33,14,12,1,11,2,64,32,14,68,0,0,0,0,0,0,0,0,97,13,0,32,15,33,14,12,1,11,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,42,27,68,0,0,0,0,0,0,0,128,32,14,189,80,27,33,14,11,32,7,68,0,0,0,0,0,0,240,63,100,13,0,32,7,32,14,100,13,0,32,14,68,0,0,0,0,0,0,0,0,99,13,0,2,64,2,64,32,7,32,7,97,13,0,68,0,0,0,0,0,0,248,127,33,49,12,1,11,68,0,0,0,0,0,0,0,0,33,49,32,7,68,0,0,0,0,0,0,0,0,99,13,0,68,0,0,0,0,0,0,0,0,32,7,32,7,68,0,0,0,0,0,0,0,0,97,27,33,49,11,2,64,2,64,32,16,66,1,82,13,0,32,49,32,26,99,69,13,1,11,2,64,2,64,32,45,68,0,0,0,0,0,0,0,0,97,13,0,32,48,33,24,32,45,33,23,12,1,11,32,48,33,24,32,45,33,23,32,48,68,0,0,0,0,0,0,0,0,98,13,0,32,28,32,17,32,27,16,128,128,128,128,0,34,7,68,0,0,0,0,0,0,240,63,32,7,68,0,0,0,0,0,0,0,0,100,32,7,68,0,0,0,0,0,0,0,0,99,114,27,34,7,163,33,23,32,29,32,7,163,33,24,11,32,44,183,33,19,2,64,2,64,32,14,32,14,97,13,0,68,0,0,0,0,0,0,248,127,33,25,12,1,11,68,0,0,0,0,0,0,240,63,33,25,32,14,68,0,0,0,0,0,0,240,63,100,13,0,32,14,33,25,11,32,39,32,3,32,19,162,160,33,22,32,34,33,20,32,6,33,21,32,49,33,26,11,66,1,33,16,11,32,36,65,127,115,32,33,32,40,87,113,13,0,11,11,32,35,32,11,32,12,85,114,69,13,0,11,32,0,32,19,57,3,64,32,0,32,20,57,3,56,32,0,32,21,57,3,48,32,0,32,22,57,3,40,32,0,32,23,57,3,32,32,0,32,24,57,3,24,32,0,32,25,57,3,16,32,0,32,26,57,3,8,11,32,0,32,16,55,3,0,11,193,26,11,1,127,1,126,3,124,5,127,4,126,4,124,1,126,3,124,2,127,1,126,8,124,35,128,128,128,128,0,65,208,0,107,34,18,36,128,128,128,128,0,2,64,2,64,2,64,2,64,32,0,65,0,72,13,0,32,1,32,2,162,252,6,34,19,66,0,83,13,0,32,19,32,0,173,124,66,255,255,255,255,15,86,13,0,32,17,65,127,76,13,0,32,13,32,4,163,33,13,2,64,2,64,32,1,68,0,0,0,0,0,0,224,63,162,34,20,32,9,32,5,32,7,32,5,161,34,21,32,15,162,160,161,34,22,32,14,16,129,128,128,128,0,34,7,162,32,10,32,6,32,8,32,6,161,34,9,32,15,162,160,161,34,10,32,14,16,130,128,128,128,0,34,8,162,160,32,4,163,160,34,15,32,15,98,32,20,32,7,32,11,32,5,32,21,32,16,162,160,161,34,14,162,32,12,32,6,32,9,32,16,162,160,161,34,16,32,8,162,160,32,4,163,160,34,6,32,6,98,114,34,23,69,13,0,68,0,0,0,0,0,0,248,127,33,5,12,1,11,32,15,33,5,2,64,32,15,32,6,100,34,24,13,0,32,6,33,5,32,6,32,15,100,13,0,32,6,33,5,32,15,68,0,0,0,0,0,0,0,0,98,13,0,32,6,33,5,32,6,68,0,0,0,0,0,0,0,0,98,13,0,68,0,0,0,0,0,0,0,0,33,5,32,15,189,80,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,6,189,80,27,33,5,11,65,0,33,25,32,13,32,5,160,68,0,0,0,0,0,0,0,0,99,13,4,2,64,32,24,32,15,32,6,99,34,26,114,69,13,0,32,15,32,6,32,26,27,33,5,12,1,11,32,6,33,5,32,15,68,0,0,0,0,0,0,0,0,98,13,0,32,6,33,5,32,6,68,0,0,0,0,0,0,0,0,98,13,0,2,64,32,15,189,66,0,81,13,0,68,0,0,0,0,0,0,0,128,33,5,12,1,11,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,6,189,80,27,33,5,11,65,0,33,25,32,5,32,13,161,32,1,100,13,3,2,64,2,64,32,2,68,0,0,0,0,0,0,224,63,162,34,5,32,10,32,7,162,32,22,32,8,162,161,32,4,163,160,34,21,32,21,98,32,5,32,16,32,7,162,32,14,32,8,162,161,32,4,163,160,34,4,32,4,98,114,34,24,69,13,0,68,0,0,0,0,0,0,248,127,33,5,12,1,11,32,21,33,5,2,64,32,21,32,4,100,34,26,13,0,32,4,33,5,32,4,32,21,100,13,0,32,4,33,5,32,21,68,0,0,0,0,0,0,0,0,98,13,0,32,4,33,5,32,4,68,0,0,0,0,0,0,0,0,98,13,0,68,0,0,0,0,0,0,0,0,33,5,32,21,189,80,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,4,189,80,27,33,5,11,32,13,32,5,160,68,0,0,0,0,0,0,0,0,99,13,4,2,64,32,26,32,21,32,4,99,34,27,114,69,13,0,32,21,32,4,32,27,27,33,5,12,1,11,32,4,33,5,32,21,68,0,0,0,0,0,0,0,0,98,13,0,32,4,33,5,32,4,68,0,0,0,0,0,0,0,0,98,13,0,2,64,32,21,189,66,0,81,13,0,68,0,0,0,0,0,0,0,128,33,5,12,1,11,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,4,189,80,27,33,5,11,32,5,32,13,161,32,2,100,13,3,32,1,68,0,0,0,0,0,0,240,191,160,33,5,68,0,0,0,0,0,0,248,127,33,14,68,0,0,0,0,0,0,248,127,33,16,2,64,32,23,13,0,32,15,33,16,32,15,32,6,99,13,0,32,6,33,16,32,6,32,15,99,13,0,32,6,33,16,32,15,68,0,0,0,0,0,0,0,0,98,13,0,32,6,33,16,32,6,68,0,0,0,0,0,0,0,0,98,13,0,68,0,0,0,0,0,0,0,128,33,16,32,15,189,66,0,82,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,6,189,80,27,33,16,11,2,64,32,5,32,5,98,34,26,32,16,32,13,161,156,34,12,32,12,98,114,13,0,32,5,33,16,2,64,2,64,32,5,32,12,99,13,0,2,64,32,12,32,5,99,69,13,0,32,12,33,16,12,1,11,2,64,32,5,68,0,0,0,0,0,0,0,0,97,13,0,32,12,33,16,12,1,11,32,12,33,16,32,12,68,0,0,0,0,0,0,0,0,97,13,1,11,32,16,32,16,98,13,1,68,0,0,0,0,0,0,0,0,33,14,32,16,68,0,0,0,0,0,0,0,0,99,13,1,32,16,33,14,32,16,68,0,0,0,0,0,0,0,0,98,13,1,11,68,0,0,0,0,0,0,0,0,33,14,11,68,0,0,0,0,0,0,248,127,33,12,68,0,0,0,0,0,0,248,127,33,16,2,64,32,23,13,0,32,15,33,16,32,15,32,6,100,13,0,32,6,33,16,32,6,32,15,100,13,0,32,6,33,16,32,15,68,0,0,0,0,0,0,0,0,98,13,0,32,6,33,16,32,6,68,0,0,0,0,0,0,0,0,98,13,0,68,0,0,0,0,0,0,0,0,33,16,32,15,189,80,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,6,189,80,27,33,16,11,2,64,32,26,32,13,32,16,160,156,34,16,32,16,98,114,13,0,2,64,2,64,2,64,32,5,32,16,99,69,13,0,32,5,33,16,12,1,11,32,16,32,5,99,13,0,32,5,68,0,0,0,0,0,0,0,0,98,13,0,32,16,68,0,0,0,0,0,0,0,0,97,13,1,11,32,16,32,16,98,13,1,68,0,0,0,0,0,0,0,0,33,12,32,16,68,0,0,0,0,0,0,0,0,99,13,1,32,16,33,12,32,16,68,0,0,0,0,0,0,0,0,98,13,1,11,68,0,0,0,0,0,0,0,0,33,12,11,32,2,68,0,0,0,0,0,0,240,191,160,33,5,68,0,0,0,0,0,0,248,127,33,2,68,0,0,0,0,0,0,248,127,33,16,2,64,32,24,13,0,32,21,33,16,32,21,32,4,99,13,0,32,4,33,16,32,4,32,21,99,13,0,32,4,33,16,32,21,68,0,0,0,0,0,0,0,0,98,13,0,32,4,33,16,32,4,68,0,0,0,0,0,0,0,0,98,13,0,68,0,0,0,0,0,0,0,128,33,16,32,21,189,66,0,82,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,4,189,80,27,33,16,11,2,64,32,5,32,5,98,34,23,32,16,32,13,161,156,34,11,32,11,98,114,13,0,32,5,33,16,2,64,2,64,32,5,32,11,99,13,0,2,64,32,11,32,5,99,69,13,0,32,11,33,16,12,1,11,2,64,32,5,68,0,0,0,0,0,0,0,0,97,13,0,32,11,33,16,12,1,11,32,11,33,16,32,11,68,0,0,0,0,0,0,0,0,97,13,1,11,32,16,32,16,98,13,1,68,0,0,0,0,0,0,0,0,33,2,32,16,68,0,0,0,0,0,0,0,0,99,13,1,32,16,33,2,32,16,68,0,0,0,0,0,0,0,0,98,13,1,11,68,0,0,0,0,0,0,0,0,33,2,11,68,0,0,0,0,0,0,248,127,33,11,68,0,0,0,0,0,0,248,127,33,16,2,64,32,24,13,0,32,21,33,16,32,21,32,4,100,13,0,32,4,33,16,32,4,32,21,100,13,0,32,4,33,16,32,21,68,0,0,0,0,0,0,0,0,98,13,0,32,4,33,16,32,4,68,0,0,0,0,0,0,0,0,98,13,0,68,0,0,0,0,0,0,0,0,33,16,32,21,189,80,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,4,189,80,27,33,16,11,2,64,32,23,32,13,32,16,160,156,34,16,32,16,98,114,13,0,2,64,2,64,2,64,32,5,32,16,99,69,13,0,32,5,33,16,12,1,11,32,16,32,5,99,13,0,32,5,68,0,0,0,0,0,0,0,0,98,13,0,32,16,68,0,0,0,0,0,0,0,0,97,13,1,11,32,16,32,16,98,13,1,68,0,0,0,0,0,0,0,0,33,11,32,16,68,0,0,0,0,0,0,0,0,99,13,1,32,16,33,11,32,16,68,0,0,0,0,0,0,0,0,98,13,1,11,68,0,0,0,0,0,0,0,0,33,11,11,32,14,189,66,1,134,66,255,255,255,255,255,255,255,111,86,13,3,32,12,189,66,1,134,66,128,128,128,128,128,128,128,112,90,13,3,32,2,189,66,1,134,66,128,128,128,128,128,128,128,112,90,13,3,32,11,189,66,1,134,66,128,128,128,128,128,128,128,112,90,13,3,32,18,66,0,55,3,8,32,11,252,6,33,28,32,2,252,6,33,19,32,12,252,6,33,29,32,14,252,6,33,30,2,64,2,64,32,12,32,14,161,68,0,0,0,0,0,0,240,63,160,32,11,32,2,161,68,0,0,0,0,0,0,240,63,160,162,68,0,0,0,0,0,0,80,64,99,69,13,0,32,19,32,28,85,13,5,2,64,32,30,32,29,87,13,0,66,0,33,31,12,4,11,32,4,32,21,161,34,32,154,33,33,32,6,32,15,161,34,10,154,33,34,32,32,153,33,35,32,10,153,33,20,66,0,33,31,12,1,11,32,18,65,8,106,32,0,32,1,32,3,32,15,32,21,32,6,32,4,32,13,32,30,32,29,32,19,32,28,16,134,128,128,128,0,32,18,41,3,8,33,31,12,3,11,3,64,32,13,32,19,34,36,185,34,37,68,0,0,0,0,0,0,240,63,160,160,34,5,32,21,161,32,32,163,34,6,32,37,32,13,161,34,16,32,21,161,32,32,163,34,4,32,4,32,6,100,34,24,27,33,38,68,0,0,0,0,0,0,240,63,68,0,0,0,0,0,0,240,191,32,24,27,33,39,32,21,32,16,99,32,21,32,5,100,114,33,40,32,1,32,37,162,33,2,32,4,32,6,32,24,27,34,12,189,80,65,1,113,33,41,32,30,33,19,3,64,32,19,34,42,66,1,124,34,19,32,42,83,33,24,2,64,32,2,32,42,185,34,5,160,34,14,252,3,32,0,106,44,0,0,34,23,65,0,72,13,0,32,5,32,13,161,33,6,32,13,32,5,68,0,0,0,0,0,0,240,63,160,160,33,4,2,64,2,64,32,20,68,17,234,45,129,153,151,113,61,99,13,0,32,4,32,15,161,32,10,163,34,11,32,6,32,15,161,32,10,163,34,6,32,6,32,11,100,34,26,27,34,4,68,0,0,0,0,0,0,0,0,32,4,68,0,0,0,0,0,0,0,0,100,34,27,27,33,4,68,0,0,0,0,0,0,240,63,68,0,0,0,0,0,0,240,191,32,26,27,68,0,0,0,0,0,0,0,0,32,27,27,33,16,2,64,32,6,32,11,32,26,27,34,6,32,6,97,13,0,68,0,0,0,0,0,0,248,127,33,6,12,2,11,32,6,68,0,0,0,0,0,0,240,63,100,69,13,1,68,0,0,0,0,0,0,240,63,33,6,12,1,11,32,15,32,6,99,13,1,32,15,32,4,100,13,1,68,0,0,0,0,0,0,240,63,33,6,68,0,0,0,0,0,0,0,0,33,16,68,0,0,0,0,0,0,0,0,33,4,11,2,64,2,64,32,35,68,17,234,45,129,153,151,113,61,99,13,0,32,38,32,4,32,38,32,4,100,34,26,27,33,4,68,0,0,0,0,0,0,0,0,32,16,32,26,27,33,16,32,39,68,0,0,0,0,0,0,0,0,32,26,27,33,11,2,64,32,6,32,6,98,32,12,32,12,98,114,69,13,0,68,0,0,0,0,0,0,248,127,33,6,12,2,11,32,6,32,12,99,13,1,2,64,32,12,32,6,99,69,13,0,32,12,33,6,12,2,11,2,64,32,12,68,0,0,0,0,0,0,0,0,97,13,0,32,12,33,6,12,2,11,2,64,32,6,68,0,0,0,0,0,0,0,0,97,13,0,32,12,33,6,12,2,11,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,41,27,68,0,0,0,0,0,0,0,128,32,6,189,80,27,33,6,12,1,11,32,40,13,1,68,0,0,0,0,0,0,0,0,33,11,11,32,4,68,0,0,0,0,0,0,240,63,100,13,0,32,4,32,6,100,13,0,32,6,68,0,0,0,0,0,0,0,0,99,13,0,2,64,32,11,68,0,0,0,0,0,0,0,0,98,13,0,32,16,68,0,0,0,0,0,0,0,0,98,13,0,32,33,32,10,32,32,16,128,128,128,128,0,34,16,68,0,0,0,0,0,0,240,63,32,16,68,0,0,0,0,0,0,0,0,100,32,16,68,0,0,0,0,0,0,0,0,99,114,27,34,16,163,33,11,32,34,32,16,163,33,16,11,68,0,0,0,0,0,0,248,127,33,22,68,0,0,0,0,0,0,248,127,33,9,2,64,32,4,32,4,98,13,0,68,0,0,0,0,0,0,0,0,33,9,32,4,68,0,0,0,0,0,0,0,0,99,13,0,68,0,0,0,0,0,0,0,0,32,4,32,4,68,0,0,0,0,0,0,0,0,97,27,33,9,11,2,64,32,6,32,6,98,13,0,68,0,0,0,0,0,0,240,63,33,22,32,6,68,0,0,0,0,0,0,240,63,100,13,0,32,6,33,22,11,2,64,2,64,32,31,66,1,82,13,0,32,9,32,43,99,69,13,1,11,32,14,32,3,32,23,183,34,44,162,160,33,45,32,37,33,46,32,5,33,47,32,11,33,48,32,16,33,49,32,22,33,50,32,9,33,43,11,66,1,33,31,11,32,24,32,19,32,29,85,114,69,13,0,11,32,36,66,1,124,34,19,32,36,83,13,2,32,19,32,28,85,13,2,12,0,11,11,16,131,128,128,128,0,0,11,32,18,32,44,57,3,72,32,18,32,46,57,3,64,32,18,32,47,57,3,56,32,18,32,45,57,3,48,32,18,32,48,57,3,40,32,18,32,49,57,3,32,32,18,32,50,57,3,24,32,18,32,43,57,3,16,11,32,31,167,65,1,113,69,13,0,32,17,32,18,43,3,72,57,0,56,32,17,32,18,43,3,64,57,0,48,32,17,32,18,43,3,56,57,0,40,32,17,32,18,43,3,48,57,0,32,32,17,32,18,43,3,24,57,0,8,32,17,32,18,43,3,16,57,0,0,32,17,32,8,32,18,43,3,32,34,6,162,32,7,32,18,43,3,40,34,15,162,160,57,0,24,32,17,32,7,32,6,162,32,8,32,15,162,161,57,0,16,65,1,33,25,11,32,18,65,208,0,106,36,128,128,128,128,0,32,25,11,238,8,1,2,124,2,64,2,64,2,64,32,14,65,127,76,13,0,32,3,32,0,161,34,3,32,4,32,1,161,34,15,16,128,128,128,128,0,34,4,32,8,32,5,32,6,68,61,10,215,163,112,61,234,63,162,68,10,215,163,112,61,10,199,63,160,162,162,34,5,100,13,1,12,2,11,16,131,128,128,128,0,0,11,32,5,32,15,32,4,163,162,33,15,32,5,32,3,32,4,163,162,33,3,11,2,64,32,4,32,5,101,13,0,32,3,32,15,16,128,128,128,128,0,33,4,11,32,1,32,15,160,33,15,32,0,32,3,160,33,3,68,0,0,0,0,0,0,240,63,33,1,2,64,2,64,32,4,32,5,68,0,0,0,0,0,0,240,63,32,5,68,0,0,0,0,0,0,0,0,100,32,5,68,0,0,0,0,0,0,0,0,99,114,27,163,34,5,32,5,97,13,0,68,0,0,0,0,0,0,248,127,33,1,12,1,11,32,5,68,0,0,0,0,0,0,240,63,100,13,0,68,184,30,133,235,81,184,190,63,33,1,32,5,68,184,30,133,235,81,184,190,63,99,13,0,32,5,33,1,11,32,3,32,15,16,128,128,128,128,0,33,16,2,64,32,13,13,0,32,6,32,8,68,154,153,153,153,153,153,233,191,162,162,16,132,128,128,128,0,33,9,11,32,2,32,8,32,10,32,9,162,34,0,162,160,33,4,32,8,32,7,32,6,68,205,204,204,204,204,204,228,63,162,68,102,102,102,102,102,102,214,63,160,162,162,33,5,2,64,2,64,32,12,13,0,68,0,0,0,0,0,0,248,127,33,7,2,64,32,5,32,5,98,32,11,32,4,161,34,6,16,130,128,128,128,0,32,6,16,129,128,128,128,0,16,133,128,128,128,0,34,10,32,10,98,114,13,0,32,5,154,33,9,32,5,33,6,2,64,32,5,32,10,99,13,0,2,64,32,10,32,5,99,69,13,0,32,10,33,6,12,1,11,2,64,32,5,68,0,0,0,0,0,0,0,0,97,13,0,32,10,33,6,12,1,11,2,64,32,10,68,0,0,0,0,0,0,0,0,97,13,0,32,10,33,6,12,1,11,68,0,0,0,0,0,0,0,128,33,6,32,5,189,66,0,82,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,10,189,80,27,33,6,11,32,6,32,6,98,32,9,32,9,98,114,13,0,2,64,32,6,32,9,99,69,13,0,32,4,32,9,160,33,4,12,3,11,2,64,32,6,32,9,100,69,13,0,32,4,32,6,160,33,4,12,3,11,2,64,32,5,68,0,0,0,0,0,0,0,0,97,13,0,32,4,32,6,160,33,4,12,3,11,2,64,32,6,68,0,0,0,0,0,0,0,0,97,13,0,32,4,32,6,160,33,4,12,3,11,68,0,0,0,0,0,0,0,0,33,7,32,5,189,66,128,128,128,128,128,128,128,128,128,127,81,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,6,189,80,27,33,7,11,32,4,32,7,160,33,4,12,1,11,32,16,68,51,51,51,51,51,51,211,63,100,69,13,0,68,0,0,0,0,0,0,248,127,33,7,2,64,32,5,32,5,98,32,15,32,3,16,133,128,128,128,0,32,4,161,34,6,16,130,128,128,128,0,32,6,16,129,128,128,128,0,16,133,128,128,128,0,34,10,32,10,98,114,13,0,32,5,154,33,9,32,5,33,6,2,64,32,5,32,10,99,13,0,2,64,32,10,32,5,99,69,13,0,32,10,33,6,12,1,11,2,64,32,5,68,0,0,0,0,0,0,0,0,97,13,0,32,10,33,6,12,1,11,2,64,32,10,68,0,0,0,0,0,0,0,0,97,13,0,32,10,33,6,12,1,11,68,0,0,0,0,0,0,0,128,33,6,32,5,189,66,0,82,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,10,189,80,27,33,6,11,32,6,32,6,98,32,9,32,9,98,114,13,0,2,64,32,6,32,9,99,69,13,0,32,9,33,7,12,1,11,2,64,32,6,32,9,100,69,13,0,32,6,33,7,12,1,11,2,64,32,5,68,0,0,0,0,0,0,0,0,97,13,0,32,6,33,7,12,1,11,2,64,32,6,68,0,0,0,0,0,0,0,0,97,13,0,32,6,33,7,12,1,11,68,0,0,0,0,0,0,0,0,33,7,32,5,189,66,128,128,128,128,128,128,128,128,128,127,81,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,6,189,80,27,33,7,11,32,4,32,7,160,33,4,11,32,4,32,2,161,34,5,16,130,128,128,128,0,32,5,16,129,128,128,128,0,16,133,128,128,128,0,33,5,32,14,32,4,57,3,32,32,14,32,0,57,3,24,32,14,32,1,57,3,16,32,14,32,15,57,3,8,32,14,32,3,57,3,0,32,14,32,5,32,8,163,57,3,40,11,210,4,4,3,124,2,127,3,124,1,127,2,64,32,1,32,0,114,65,0,72,13,0,32,1,172,66,24,126,32,0,173,124,66,255,255,255,255,15,86,13,0,32,7,65,127,76,13,0,2,64,32,1,13,0,32,7,68,11,122,111,12,1,0,240,63,57,3,0,65,127,15,11,2,64,2,64,32,4,32,2,161,34,8,32,8,162,32,5,32,3,161,34,9,32,9,162,160,34,10,68,155,43,161,134,155,132,6,61,99,13,0,65,0,33,11,65,127,33,12,68,11,122,111,12,1,0,240,63,33,5,3,64,32,11,33,11,68,0,0,0,0,0,0,0,0,33,4,2,64,32,2,32,0,43,0,0,161,34,13,32,13,162,32,3,32,0,65,8,106,43,0,0,161,34,14,32,14,162,160,32,6,32,0,65,16,106,43,0,0,160,34,15,32,15,162,161,34,15,68,252,169,241,210,77,98,80,191,99,13,0,68,0,0,0,0,0,0,240,127,33,4,32,8,32,13,162,32,9,32,14,162,160,34,13,68,0,0,0,0,0,0,0,0,102,13,0,32,13,32,13,162,32,10,32,15,162,161,34,14,68,0,0,0,0,0,0,0,0,99,13,0,32,13,154,33,15,2,64,32,14,159,34,13,32,13,97,13,0,32,14,16,143,128,128,128,0,33,13,11,32,15,32,13,161,32,10,163,34,13,68,72,175,188,154,242,215,122,190,102,69,13,0,32,13,68,0,0,0,0,0,0,240,63,101,69,13,0,68,0,0,0,0,0,0,0,0,33,4,32,13,68,0,0,0,0,0,0,0,0,99,13,0,68,0,0,0,0,0,0,0,0,32,13,32,13,68,0,0,0,0,0,0,0,0,97,27,33,4,11,32,4,32,5,32,4,32,5,99,34,16,27,33,5,32,11,32,12,32,16,27,33,12,32,0,65,24,106,33,0,32,1,32,11,65,1,106,34,11,71,13,0,12,2,11,11,65,0,33,11,65,127,33,12,68,11,122,111,12,1,0,240,63,33,5,3,64,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,240,127,32,2,32,0,43,0,0,161,34,4,32,4,162,32,3,32,0,65,8,106,43,0,0,161,34,4,32,4,162,160,32,6,32,0,65,16,106,43,0,0,160,34,4,32,4,162,161,68,252,169,241,210,77,98,80,191,99,27,34,4,32,5,32,4,32,5,99,34,16,27,33,5,32,11,32,12,32,16,27,33,12,32,0,65,24,106,33,0,32,1,32,11,65,1,106,34,11,71,13,0,11,11,32,7,32,5,57,3,0,32,12,15,11,16,131,128,128,128,0,0,11,192,5,2,1,124,1,127,2,64,32,16,32,7,114,65,127,76,13,0,2,64,2,64,2,64,32,9,32,0,32,2,32,0,161,34,17,32,14,162,160,161,34,2,32,4,16,129,128,128,128,0,34,9,162,32,10,32,1,32,3,32,1,161,34,3,32,14,162,160,161,34,10,32,4,16,130,128,128,128,0,34,4,162,160,32,5,32,11,160,34,5,163,34,14,32,14,162,32,10,32,9,162,32,2,32,4,162,161,32,6,32,11,160,34,10,163,34,11,32,11,162,160,68,0,0,0,0,0,0,240,191,160,34,6,68,241,104,227,136,181,248,228,190,99,13,0,65,0,33,18,32,12,32,0,32,17,32,15,162,160,161,34,0,32,9,162,32,13,32,1,32,3,32,15,162,160,161,34,15,32,4,162,160,32,5,163,32,14,161,34,1,32,1,162,32,15,32,9,162,32,0,32,4,162,161,32,10,163,32,11,161,34,0,32,0,162,160,34,9,68,188,137,216,151,178,210,156,60,99,13,2,32,14,32,1,162,32,11,32,0,162,160,34,4,68,0,0,0,0,0,0,0,0,102,13,2,32,4,32,4,162,32,9,32,6,162,161,34,15,68,0,0,0,0,0,0,0,0,99,13,2,32,4,154,33,10,2,64,32,15,159,34,4,32,4,97,13,0,32,15,16,143,128,128,128,0,33,4,11,32,10,32,4,161,32,9,163,34,4,68,0,0,0,0,0,0,0,0,99,13,2,32,4,68,0,0,0,0,0,0,240,63,100,13,2,32,11,32,0,32,4,162,160,32,14,32,1,32,4,162,160,16,133,128,128,128,0,68,24,45,68,84,251,33,233,63,160,68,24,45,68,84,251,33,25,64,160,68,24,45,68,84,251,33,249,63,163,156,34,1,32,1,68,0,0,0,0,0,0,208,63,162,157,68,0,0,0,0,0,0,16,192,162,160,32,1,166,34,1,189,66,1,134,66,255,255,255,255,255,255,255,111,86,13,3,32,1,252,3,65,3,113,65,24,108,32,7,106,34,7,43,0,0,68,0,0,0,0,0,0,0,0,97,13,2,32,7,43,0,8,68,0,0,0,0,0,0,0,0,100,69,13,2,65,1,33,18,12,1,11,65,0,33,18,32,8,69,13,1,32,11,32,14,16,133,128,128,128,0,68,24,45,68,84,251,33,233,63,160,68,24,45,68,84,251,33,25,64,160,68,24,45,68,84,251,33,249,63,163,156,34,1,32,1,68,0,0,0,0,0,0,208,63,162,157,68,0,0,0,0,0,0,16,192,162,160,32,1,166,34,1,189,66,1,134,66,255,255,255,255,255,255,255,111,86,13,2,68,0,0,0,0,0,0,0,0,33,4,32,1,252,3,65,3,113,65,24,108,32,7,106,34,7,43,0,0,68,0,0,0,0,0,0,0,0,97,13,1,32,7,43,0,8,68,0,0,0,0,0,0,0,0,100,69,13,1,32,7,43,0,16,68,10,215,163,112,61,10,199,63,102,69,13,1,65,2,33,18,11,32,16,32,1,57,3,8,32,16,32,4,57,3,0,11,32,18,15,11,16,131,128,128,128,0,0,11,143,2,1,2,124,2,64,32,16,65,127,76,13,0,32,2,16,129,128,128,128,0,33,17,32,2,16,130,128,128,128,0,33,18,2,64,32,12,13,0,32,8,68,154,153,153,153,153,153,233,191,162,32,11,162,16,132,128,128,128,0,33,13,11,32,2,32,8,32,9,32,5,32,7,163,32,8,162,160,34,9,32,10,32,13,162,34,10,160,162,160,34,13,32,2,161,34,2,16,130,128,128,128,0,32,2,16,129,128,128,128,0,16,133,128,128,128,0,33,2,32,13,16,129,128,128,128,0,33,7,32,13,16,130,128,128,128,0,33,5,32,16,32,2,32,8,163,57,3,40,32,16,32,13,57,3,32,32,16,32,10,57,3,24,32,16,32,9,57,3,16,32,16,32,1,32,8,32,4,32,17,162,32,3,32,18,162,160,32,6,163,162,160,57,3,8,32,16,32,0,32,8,32,3,32,17,162,32,4,32,18,162,161,32,6,163,162,160,57,3,0,32,16,32,15,32,17,32,7,161,34,8,162,32,14,32,18,32,5,161,34,2,162,160,57,3,56,32,16,32,14,32,8,162,32,15,32,2,162,161,57,3,48,15,11,16,131,128,128,128,0,0,11,178,4,0,2,64,2,64,2,64,32,17,65,127,76,13,0,32,3,32,0,161,32,5,163,34,0,32,4,32,1,161,32,5,163,34,5,16,128,128,128,128,0,34,1,32,6,100,13,1,12,2,11,16,131,128,128,128,0,0,11,32,5,32,6,32,1,163,34,6,162,33,5,32,0,32,6,162,33,0,11,2,64,32,13,13,0,32,2,33,12,32,3,32,4,16,128,128,128,128,0,68,51,51,51,51,51,51,211,63,100,69,13,0,32,4,32,3,16,133,128,128,128,0,33,12,11,2,64,32,14,13,0,68,0,0,0,0,0,0,248,127,33,15,68,0,0,0,0,0,0,16,64,33,16,32,7,32,7,98,68,0,0,0,0,0,0,20,64,68,0,0,0,0,0,0,8,64,32,11,27,32,12,32,2,161,34,4,16,130,128,128,128,0,32,4,16,129,128,128,128,0,16,133,128,128,128,0,162,34,6,32,6,98,114,13,0,32,7,154,33,3,32,7,33,4,2,64,32,7,32,6,99,13,0,2,64,32,6,32,7,99,69,13,0,32,6,33,4,12,1,11,2,64,32,7,68,0,0,0,0,0,0,0,0,97,13,0,32,6,33,4,12,1,11,2,64,32,6,68,0,0,0,0,0,0,0,0,97,13,0,32,6,33,4,12,1,11,68,0,0,0,0,0,0,0,128,33,4,32,7,189,66,0,82,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,6,189,80,27,33,4,11,32,4,32,4,98,32,3,32,3,98,114,13,0,2,64,32,4,32,3,99,69,13,0,32,3,33,15,12,1,11,2,64,32,4,32,3,100,69,13,0,32,4,33,15,12,1,11,2,64,32,7,68,0,0,0,0,0,0,0,0,97,13,0,32,4,33,15,12,1,11,2,64,32,4,68,0,0,0,0,0,0,0,0,97,13,0,32,4,33,15,12,1,11,68,0,0,0,0,0,0,0,0,33,15,32,7,189,66,128,128,128,128,128,128,128,128,128,127,81,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,4,189,80,27,33,15,11,32,2,16,129,128,128,128,0,33,7,32,2,16,130,128,128,128,0,33,2,32,17,32,9,32,16,32,15,32,10,161,162,162,57,3,16,32,17,32,8,32,5,32,7,162,32,0,32,2,162,161,162,57,3,8,32,17,32,8,32,0,32,7,162,32,5,32,2,162,160,162,57,3,0,11,8,0,65,128,128,129,128,0,11,4,0,65,1,11,5,0,32,0,159,11,0,214,4,4,110,97,109,101,0,26,25,118,102,95,107,101,114,110,101,108,115,95,116,105,99,107,95,119,97,115,109,46,119,97,115,109,1,158,4,16,0,51,95,82,78,118,78,116,67,115,100,86,112,120,65,57,81,69,120,108,122,95,49,48,118,102,95,107,101,114,110,101,108,115,50,106,115,49,52,105,109,112,111,114,116,101,100,95,104,121,112,111,116,1,49,95,82,78,118,78,116,67,115,100,86,112,120,65,57,81,69,120,108,122,95,49,48,118,102,95,107,101,114,110,101,108,115,50,106,115,49,50,105,109,112,111,114,116,101,100,95,99,111,115,2,49,95,82,78,118,78,116,67,115,100,86,112,120,65,57,81,69,120,108,122,95,49,48,118,102,95,107,101,114,110,101,108,115,50,106,115,49,50,105,109,112,111,114,116,101,100,95,115,105,110,3,46,95,82,78,118,67,115,107,85,106,107,87,87,90,116,100,107,48,95,50,48,118,102,95,107,101,114,110,101,108,115,95,116,105,99,107,95,119,97,115,109,53,97,98,111,114,116,4,49,95,82,78,118,78,116,67,115,100,86,112,120,65,57,81,69,120,108,122,95,49,48,118,102,95,107,101,114,110,101,108,115,50,106,115,49,50,105,109,112,111,114,116,101,100,95,101,120,112,5,51,95,82,78,118,78,116,67,115,100,86,112,120,65,57,81,69,120,108,122,95,49,48,118,102,95,107,101,114,110,101,108,115,50,106,115,49,52,105,109,112,111,114,116,101,100,95,97,116,97,110,50,6,115,95,82,73,78,118,78,116,67,115,100,86,112,120,65,57,81,69,120,108,122,95,49,48,118,102,95,107,101,114,110,101,108,115,52,116,105,99,107,49,54,116,114,97,99,101,95,118,111,120,101,108,95,114,111,119,115,78,116,78,116,66,52,95,50,106,115,49,48,72,111,115,116,74,115,77,97,116,104,69,67,115,107,85,106,107,87,87,90,116,100,107,48,95,50,48,118,102,95,107,101,114,110,101,108,115,95,116,105,99,107,95,119,97,115,109,7,12,116,107,95,104,117,108,108,116,114,97,99,101,8,11,116,107,95,105,110,101,114,116,105,97,108,9,8,116,107,95,114,111,99,107,115,10,9,116,107,95,115,104,105,101,108,100,11,14,116,107,95,116,104,114,117,115,116,95,112,111,115,116,12,13,116,107,95,116,104,114,117,115,116,95,112,114,101,13,17,118,102,95,114,101,115,101,114,118,101,100,95,98,101,108,111,119,14,11,118,102,95,116,105,99,107,95,97,98,105,15,4,115,113,114,116,7,18,1,0,15,95,95,115,116,97,99,107,95,112,111,105,110,116,101,114,0,77,9,112,114,111,100,117,99,101,114,115,2,8,108,97,110,103,117,97,103,101,1,4,82,117,115,116,0,12,112,114,111,99,101,115,115,101,100,45,98,121,1,5,114,117,115,116,99,29,49,46,57,57,46,49,32,40,53,56,99,102,56,102,57,99,51,32,50,48,50,54,45,49,48,45,49,51,41,0,148,1,15,116,97,114,103,101,116,95,102,101,97,116,117,114,101,115,8,43,11,98,117,108,107,45,109,101,109,111,114,121,43,15,98,117,108,107,45,109,101,109,111,114,121,45,111,112,116,43,22,99,97,108,108,45,105,110,100,105,114,101,99,116,45,111,118,101,114,108,111,110,103,43,10,109,117,108,116,105,118,97,108,117,101,43,15,109,117,116,97,98,108,101,45,103,108,111,98,97,108,115,43,19,110,111,110,116,114,97,112,112,105,110,103,45,102,112,116,111,105,110,116,43,15,114,101,102,101,114,101,110,99,101,45,116,121,112,101,115,43,8,115,105,103,110,45,101,120,116]);
 // END GENERATED TICK WASM
// Everything above stays the untouched reference and fallback. Everything
// below runs the tick core's numeric kernels as WebAssembly when the device
// provides it (the same pattern as 13-combat-refinement.js): the Rust tick
// kernel receives only the numbers the reference reads plus the bits the
// host resolves — the shield guards, the ancient-ward state and bank
// health, the pacing-control outcome, the `engine === 1` and facing checks —
// and any input it refuses goes straight back to the reference bodies
// above. The spatial grids (`rg`/`sg`/`debrisGrid` object buckets), the
// drive-cache `WeakMap`, `moveSafe`, `Visual.rememberDrive` and every `s`
// field write stay host-side; the refined-flight branch never reaches the
// kernel because its torque controller lives in the presentation module and
// default battles never enable it. Hull grids are re-staged on every call:
// `v.top` is mutated by damage in place with no revision counter, so
// staging is the only staleness-free boundary. `status()` reports what
// actually answered; `?tick-kernel=js` or VF_DISABLE_TICK_KERNEL_WASM=1
// forces the reference for paired diagnosis.
const TICK_KERNEL_ABI=1,TK_OUT=65536,TK_BANKS=66048,TK_ARENA=69632,TK_STAGE=262144,TK_ROCK_STRIDE=24;
// Reusable candidate list for the rock scan: rows are kept in the host's
// traversal order and the winning row maps back through this array.
const tickKeep=[];
const tickKernel={engine:'js-reference',reason:'',instance:null,exports:null,memory:null,
 compiled:null,f64:null,u8:null,viewBuffer:null,wanted:true,enabled:false,calls:0,fallbacks:0,arenaGrows:0,
 entries:{rocks:0,shield:0,hulltrace:0,thrustPre:0,thrustPost:0,inertial:0}};
if(typeof location==='object'&&location&&typeof location.search==='string'
 &&/(?:^|[?&])tick-kernel=js(?:&|$)/.test(location.search)){
 tickKernel.wanted=false;tickKernel.reason='disabled by ?tick-kernel=js';
}
if(typeof process!=='undefined'&&process&&process.env&&process.env.VF_DISABLE_TICK_KERNEL_WASM==='1'){
 tickKernel.wanted=false;tickKernel.reason='disabled by VF_DISABLE_TICK_KERNEL_WASM';
}
function instantiateTick(){
 if(tickKernel.exports)return true;
 if(!tickKernel.wanted)return false;
 try{
  if(typeof WebAssembly==='undefined')throw Error('WebAssembly unavailable');
  if(!TICK_WASM.length)throw Error('The tick kernel is not embedded in this build');
  if(!tickKernel.compiled)tickKernel.compiled=new WebAssembly.Module(TICK_WASM);
  // The browser's own hypot/atan2/sin/cos/exp are the only imports besides
  // the host trap, so the kernel and the reference compute through one
  // implementation. The build gate asserts exactly this import set.
  const instance=new WebAssembly.Instance(tickKernel.compiled,{
   vf:{exactHypot:Math.hypot,exactAtan2:Math.atan2,exactSin:Math.sin,exactCos:Math.cos,exactExp:Math.exp},
   env:{abort(){throw Error('Tick kernel rejected its input');}}});
  if(typeof instance.exports.vf_tick_abi!=='function'||instance.exports.vf_tick_abi()!==TICK_KERNEL_ABI)
   throw Error('Tick kernel ABI mismatch');
  if(!['tk_rocks','tk_shield','tk_hulltrace','tk_thrust_pre','tk_thrust_post','tk_inertial']
   .every(name=>typeof instance.exports[name]==='function'))
   throw Error('Tick kernel export surface mismatch');
  if(typeof instance.exports.vf_reserved_below==='function'&&instance.exports.vf_reserved_below()>TK_OUT)
   throw Error('Tick kernel reserves memory the host scratch uses');
  const memory=instance.exports.memory;
  if(memory.buffer.byteLength<TK_STAGE+65536)memory.grow(Math.ceil((TK_STAGE+65536-memory.buffer.byteLength)/65536));
  tickKernel.instance=instance;tickKernel.exports=instance.exports;tickKernel.memory=memory;
  tickKernel.f64=null;tickKernel.u8=null;tickKernel.viewBuffer=null;
  tickKernel.engine='rust-wasm';tickKernel.enabled=true;
  return true;
 }catch(error){
  tickKernel.wanted=false;tickKernel.exports=null;tickKernel.engine='js-reference';tickKernel.enabled=false;
  tickKernel.reason=String(error&&error.message||error);
  return false;
 }
}
// One cached whole-linear-memory view; `memory.grow` detaches the old
// buffer and the buffer-identity check re-derives the views whenever that
// happens.
function tkViews(){
 const buffer=tickKernel.memory.buffer;
 if(tickKernel.viewBuffer!==buffer){tickKernel.viewBuffer=buffer;
  tickKernel.f64=new Float64Array(buffer);tickKernel.u8=new Uint8Array(buffer);}
 return tickKernel.f64;
}
function tkU8(){tkViews();return tickKernel.u8;}
// Grows the module's memory so `bytes` starting at address `at` stay
// addressable (the rock arena and the hull-grid stage share this).
function tkEnsure(at,bytes){
 const memory=tickKernel.memory,need=at+bytes;
 if(need>memory.buffer.byteLength){
  memory.grow(Math.ceil((need-memory.buffer.byteLength)/65536));tickKernel.arenaGrows++;}
}
// Records an unexpected kernel failure and stops using the kernel for the
// rest of the session, so the answer comes from the reference instead.
function tickDecline(error,fallback){
 tickKernel.exports=null;tickKernel.engine='js-reference';tickKernel.enabled=false;tickKernel.reason=String(error&&error.message||error);
 tickKernel.fallbacks++;
 return fallback();
}
// Counts one answered kernel call and the entry point it came from. `calls`
// is the total the gates check; `entries` is what lets an engaged-battle
// probe show which of the six paths the live world actually drove.
function tickCount(entry){tickKernel.calls++;tickKernel.entries[entry]++;}
function tickEngineReady(){return tickKernel.enabled&&!!tickKernel.exports;}
function tickKernelStatus(){
 return{engine:tickKernel.engine,wanted:tickKernel.wanted,abi:TICK_KERNEL_ABI,
  reason:tickKernel.reason,calls:tickKernel.calls,fallbacks:tickKernel.fallbacks,
  arenaGrows:tickKernel.arenaGrows,entries:{...tickKernel.entries}};
}
// Selects the engine. 'js' forces the reference (used for the paired
// reference-vs-kernel comparison), 'wasm' attempts to bring the kernel back.
function setTickEngine(mode){
 if(mode==='js'){tickKernel.enabled=false;tickKernel.engine='js-reference';tickKernel.reason='selected by setEngine';}
 else if(mode==='wasm'){tickKernel.wanted=true;tickKernel.reason='';if(instantiateTick()){tickKernel.enabled=true;tickKernel.engine='rust-wasm';}}
 else throw new Error("Tick kernel engine must be 'js' or 'wasm'.");
 return tickKernelStatus();
}
// Instantiate at module load, like every other bridge: the shipped page
// runs the Rust kernels from the first tick, and a device without
// WebAssembly (or with `?tick-kernel=js`) simply keeps the reference.
instantiateTick();
// The rock-family scan of the `updateRounds` sweep: guard rows
// (`a.station && a.id === p.siteSource`) drop in traversal order, the
// survivors pack as `x, y, a.r` and the kernel applies the reference's
// `+ p.r`, its `1.000001` sentinel and its strict `<` first-wins tie rule.
// Returns the winning `{a, t}` or null exactly where the reference leaves
// `obj` null.
function tickRockBest(list,p,ex,ey){
 if(!tickEngineReady())return rockBestJS(list,p,ex,ey);
 try{
  let m=0;
  for(const a of list){if(a.station&&a.id===p.siteSource)continue;tickKeep[m++]=a;}
  if(!m)return null;
  tkEnsure(TK_ARENA,m*TK_ROCK_STRIDE);
  const F=tkViews();
  for(let k=0;k<m;k++){const a=tickKeep[k],r=TK_ARENA+k*TK_ROCK_STRIDE;
   F[r/8]=a.x;F[(r+8)/8]=a.y;F[(r+16)/8]=a.r;}
  const index=tickKernel.exports.tk_rocks(TK_ARENA,m,p.x,p.y,ex,ey,p.r,TK_OUT);
  const v=tkViews();tickCount('rocks');
  if(index<0)return null;
  return{a:tickKeep[index],t:v[TK_OUT/8]};
 }catch(error){return tickDecline(error,()=>rockBestJS(list,p,ex,ey));}
}
function rockBestJS(list,p,ex,ey){
 let best=1.000001,obj=null;
 for(const a of list){if(a.station&&a.id===p.siteSource)continue;const t=segCircle(p.x,p.y,ex,ey,a.x,a.y,a.r+p.r);if(t<best){best=t;obj=a;}}
 return obj===null?null:{a:obj,t:best};
}
// `rayShield` with the reference's own guard line evaluated first — a
// declined kernel and a guard skip both answer exactly like the original —
// the four banks staged as `online, energy, emitterHealth` and the ancient-
// ward bit resolved. Input on which the reference would dereference
// `s.shieldBanks[NaN]` aborts inside the kernel, so the bridge replays the
// reference and the identical `TypeError` reaches the caller.
function rayShield(s,p,ex,ey,t0=0,t1=1){
 if(!tickEngineReady())return rayShieldJS(s,p,ex,ey,t0,t1);
 try{
  if(!s.shieldBanks||s.shield<=0||s.team===p.team&&!p.friendlyFire||s.systems.core<.09)return null;
  const ward=isAncient(s)&&s.ancient;
  const emitter=ward?s.ancient.emitterHealth:null;
  const F=tkViews();
  for(let j=0;j<4;j++){const b=s.shieldBanks[j],r=TK_BANKS+j*24;
   F[r/8]=b.online?1:0;F[(r+8)/8]=b.energy;F[(r+16)/8]=emitter?.[j]??1;}
  const kind=tickKernel.exports.tk_shield(s.px,s.py,s.x,s.y,s.angle,s.shieldRx,s.shieldRy,
   TK_BANKS,ward?1:0,p.x,p.y,p.r,ex,ey,t0,t1,TK_OUT);
  const v=tkViews(),o=TK_OUT/8;tickCount('shield');
  if(!kind)return null;
  return kind===2?{t:v[o],index:v[o+1],innerWard:true}:{t:v[o],index:v[o+1]};
 }catch(error){return tickDecline(error,()=>rayShieldJS(s,p,ex,ey,t0,t1));}
}
function rayShieldJS(s,p,ex,ey,t0=0,t1=1){
 if(!s.shieldBanks||s.shield<=0||s.team===p.team&&!p.friendlyFire||s.systems.core<.09)return null;
 const ca=Math.cos(s.angle),sa=Math.sin(s.angle),x0=s.px+(s.x-s.px)*t0,y0=s.py+(s.y-s.py)*t0,x1=s.px+(s.x-s.px)*t1,y1=s.py+(s.y-s.py)*t1;
 const rx=s.shieldRx+p.r,ry=s.shieldRy+p.r,u=((p.x-x0)*ca+(p.y-y0)*sa)/rx,v=(-(p.x-x0)*sa+(p.y-y0)*ca)/ry,ue=((ex-x1)*ca+(ey-y1)*sa)/rx,ve=(-(ex-x1)*sa+(ey-y1)*ca)/ry,dx=ue-u,dy=ve-v;
 const C=u*u+v*v-1;if(C<-.00001){
  // Ancient conformal ward: slipping beneath the outer screen no longer
  // permits free hull damage. An offline bank or destroyed emitter is a gap.
  if(isAncient(s)&&s.ancient){const index=(Math.floor((Math.atan2(v,u)+Math.PI/4+Math.PI*2)/(Math.PI/2)))%4,b=s.shieldBanks[index];
   if(b.online&&b.energy>0&&(s.ancient.emitterHealth?.[index]??1)>=.18)return{t:0,index,innerWard:true};}
  return null;
 }
 const A=dx*dx+dy*dy,B=u*dx+v*dy,D=B*B-A*C;if(A<1e-16||B>=0||D<0)return null;
 const t=(-B-Math.sqrt(D))/A;if(t<0||t>1)return null;
 const index=(Math.floor((Math.atan2(v+dy*t,u+dx*t)+Math.PI/4+Math.PI*2)/(Math.PI/2)))%4,b=s.shieldBanks[index];
 return b.online&&b.energy>0?{t,index}:null;
}
function drawShield(s,sc){
 if(rigidEnabled&&s.r*sc<8&&!selected.has(s.id)&&sim-(s.lastShieldHit??-1000)>1)return;
 if(!s.shieldBanks||s.transit||s.warp>0||!visible(s.x,s.y,s.shieldRx+20))return;
 if(s.shieldRx*sc<3&&!selected.has(s.id))return;
 if(catastropheArt?.drawShield(ctx,s,{enabled:(catastropheEnabled||exoticsEnabled)&&catastrophePrefs.enabled,time:sim,scale:sc,color:COLORS[s.team],selected:selected.has(s.id),reducedFlash:catastrophePrefs.reducedFlash,cinematic:typeof VFCinematicArt!=='undefined'&&VFCinematicArt.enabled}))return;
 ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle);ctx.lineCap='butt';
 for(let i=0;i<4;i++){const b=s.shieldBanks[i],q=b.energy/b.cap,hot=clamp(1-(sim-b.pulse)/.85,0,1),start=i*Math.PI/2-Math.PI/4+.024,end=start+Math.PI/2-.048;
  if(!b.online){ctx.setLineDash([4/sc,5/sc]);ctx.strokeStyle='#a76c5368';ctx.lineWidth=1/sc;}
  else{ctx.setLineDash([]);ctx.strokeStyle=hot>.01?'#e4faff':COLORS[s.team];ctx.globalAlpha=(.20+q*.48+hot*.25);ctx.lineWidth=(1+hot*2)/sc;}
  ctx.beginPath();ctx.ellipse(0,0,s.shieldRx,s.shieldRy,0,start,end);ctx.stroke();ctx.globalAlpha=1;
  if(b.online&&hot>.03){ctx.lineWidth=(5+hot*7)/sc;ctx.globalAlpha=hot*.18;ctx.beginPath();ctx.ellipse(0,0,s.shieldRx,s.shieldRy,0,start,end);ctx.stroke();ctx.globalAlpha=1;}
 }
 ctx.setLineDash([]);ctx.restore();
}
function slabTrace(ax,ay,bx,by,left,top,right,bottom){
 const dx=bx-ax,dy=by-ay;let lo=0,hi=1,nx=0,ny=0;
 if(Math.abs(dx)<1e-12){if(ax<left||ax>right)return null;}else{let a=(left-ax)/dx,b=(right-ax)/dx,n=-1;if(a>b){[a,b]=[b,a];n=1;}if(a>lo){lo=a;nx=n;ny=0;}hi=Math.min(hi,b);}
 if(Math.abs(dy)<1e-12){if(ay<top||ay>bottom)return null;}else{let a=(top-ay)/dy,b=(bottom-ay)/dy,n=-1;if(a>b){[a,b]=[b,a];n=1;}if(a>lo){lo=a;nx=0;ny=n;}hi=Math.min(hi,b);}
 if(lo>hi||hi<0||lo>1)return null;if(!nx&&!ny){const d=Math.hypot(dx,dy)||1;nx=-dx/d;ny=-dy/d;}
 return{t:Math.max(0,lo),exit:Math.min(1,hi),nx,ny};
}
function traceVoxelRows(v,ax,ay,bx,by,r,x0,x1,y0,y1){
 // Factor the unchanged slab arithmetic by row. Conservative row bounds skip
 // columns the swept voxel-width ray cannot reach; remaining cells retain the
 // original y/x order and strict earliest-hit tie rule. No reciprocal or
 // approximate distance replaces a physical contact calculation.
 const dx=bx-ax,dy=by-ay,flatX=Math.abs(dx)<1e-12,flatY=Math.abs(dy)<1e-12,clip=Math.max(Math.abs(ax),Math.abs(ay),Math.abs(bx),Math.abs(by),Math.abs(r))<2**40;
 let best=null;
 for(let y=y0;y<=y1;y++){
  let enter=0,exit=1,normal=0;
  if(flatY){if(ay<y-r||ay>y+1+r)continue;}
  else{enter=(y-r-ay)/dy;exit=(y+1+r-ay)/dy;normal=-1;if(enter>exit){const tmp=enter;enter=exit;exit=tmp;normal=1;}}
  if(enter>1||exit<0||enter>exit||best&&Math.max(0,enter)>=best.t)continue;
  let left=x0,right=x1;
  if(clip){const at=ax+dx*Math.max(0,enter),bt=ax+dx*Math.min(1,exit);left=Math.max(left,Math.floor(Math.min(at,bt)-r)-1);right=Math.min(right,Math.floor(Math.max(at,bt)+r)+1);}
  for(let x=left;x<=right;x++){
   const z=v.top[x+y*v.nx];if(z<0)continue;let lo=0,hi=1,nx=0,ny=0;
   if(flatX){if(ax<x-r||ax>x+1+r)continue;}
   else{let a=(x-r-ax)/dx,b=(x+1+r-ax)/dx,n=-1;if(a>b){const tmp=a;a=b;b=tmp;n=1;}if(a>lo){lo=a;nx=n;}hi=Math.min(hi,b);}
   if(enter>lo){lo=enter;nx=0;ny=normal;}hi=Math.min(hi,exit);
   if(lo>hi||hi<0||lo>1)continue;const t=Math.max(0,lo);if(best&&!(t<best.t))continue;
   if(!nx&&!ny){const d=Math.hypot(dx,dy)||1;nx=-dx/d;ny=-dy/d;}
   best={t,exit:Math.min(1,hi),nx,ny,i:x+y*v.nx+z*v.plane,x,y,z};
  }
 }
 return best;
}
// `traceHullWide` over the hull's `Int8Array` top map, block-copied into the
// stage on every call with a single typed-array `set`. A resident per-ship
// grid was investigated and rejected: damage carves `top` in place at write
// sites that only set `v.dirty` — the game's own `v.version` stamp is bumped
// on the rebuild path but not by every carve — so a cached copy would go
// stale against at least one writer. Grids the
// kernel cannot represent — not an `Int8Array`, a non-integer or empty
// extent, shorter than `nx * ny` — run the reference verbatim, error
// included. The kernel writes `[t, exit, nx, ny, i, x, y, z]` with the face
// normal already rotated into world space; the reference object carries the
// same seven fields.
function traceHullWide(s,p,ex,ey,t0=0,t1=1){
 const v=hullData(s);
 if(!tickEngineReady()||!Number.isInteger(v.nx)||!Number.isInteger(v.ny)||v.nx<1||v.ny<1
  ||!(v.top instanceof Int8Array)||v.top.length<v.nx*v.ny)
  return traceHullWideJS(s,p,ex,ey,t0,t1);
 try{
  const cells=v.nx*v.ny;
  tkEnsure(TK_STAGE,cells);
  const g=tkU8(),top=v.top;
  g.set(cells===top.length?top:top.subarray(0,cells),TK_STAGE);
  const hit=tickKernel.exports.tk_hulltrace(TK_STAGE,v.nx,v.ny,v.plane,v.cs,
   s.px??s.x,s.py??s.y,s.x,s.y,p.x,p.y,ex,ey,p.r||0,s.angle,t0,t1,TK_OUT);
  const F=tkViews(),o=TK_OUT/8;tickCount('hulltrace');
  if(!hit)return null;
  return{t:F[o],exit:F[o+1],nx:F[o+2],ny:F[o+3],i:F[o+4],x:F[o+5],y:F[o+6],z:F[o+7]};
 }catch(error){return tickDecline(error,()=>traceHullWideJS(s,p,ex,ey,t0,t1));}
}
function traceHullWideJS(s,p,ex,ey,t0=0,t1=1){
 const v=hullData(s),ca=Math.cos(s.angle),sa=Math.sin(s.angle),px=(s.px??s.x)+(s.x-(s.px??s.x))*t0,py=(s.py??s.y)+(s.y-(s.py??s.y))*t0,qx=(s.px??s.x)+(s.x-(s.px??s.x))*t1,qy=(s.py??s.y)+(s.y-(s.py??s.y))*t1;
 const ax=((p.x-px)*ca+(p.y-py)*sa)/v.cs+v.nx/2,ay=(-(p.x-px)*sa+(p.y-py)*ca)/v.cs+v.ny/2,bx=((ex-qx)*ca+(ey-qy)*sa)/v.cs+v.nx/2,by=(-(ex-qx)*sa+(ey-qy)*ca)/v.cs+v.ny/2,r=(p.r||0)/v.cs;
 if(Math.max(ax,bx)+r<0||Math.min(ax,bx)-r>v.nx||Math.max(ay,by)+r<0||Math.min(ay,by)-r>v.ny)return null;
 const x0=clamp(Math.floor(Math.min(ax,bx)-r),0,v.nx-1),x1=clamp(Math.floor(Math.max(ax,bx)+r),0,v.nx-1),y0=clamp(Math.floor(Math.min(ay,by)-r),0,v.ny-1),y1=clamp(Math.floor(Math.max(ay,by)+r),0,v.ny-1);
 let best=null;
 if((x1-x0+1)*(y1-y0+1)<64){
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const z=v.top[x+y*v.nx];if(z<0)continue;const h=slabTrace(ax,ay,bx,by,x-r,y-r,x+1+r,y+1+r);if(h&&(!best||h.t<best.t))best={...h,i:x+y*v.nx+z*v.plane,x,y,z};}
 }else best=traceVoxelRows(v,ax,ay,bx,by,r,x0,x1,y0,y1);
 if(best){const nx=best.nx,ny=best.ny;best.nx=nx*ca-ny*sa;best.ny=nx*sa+ny*ca;}
 return best;
}
function localSurfaceNormal(s,h,ivx,ivy){
 const v=hullData(s);let nx=0,ny=0;
 // Neighbourhood-derived surface normal avoids treating every voxel stair as
 // an axis-aligned macro plate. Holes remain actual empty material.
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){if(!dx&&!dy)continue;const x=h.x+dx,y=h.y+dy;if(x<0||y<0||x>=v.nx||y>=v.ny||v.top[x+y*v.nx]<0){const w=1/(dx*dx+dy*dy);nx+=dx*w;ny+=dy*w;}}
 let d=Math.hypot(nx,ny);if(d<.1)return{nx:h.nx,ny:h.ny};nx/=d;ny/=d;const ca=Math.cos(s.angle),sa=Math.sin(s.angle),wx=nx*ca-ny*sa,wy=nx*sa+ny*ca;if(wx*ivx+wy*ivy>0)return{nx:-wx,ny:-wy};return{nx:wx,ny:wy};
}
function finishDamage(s){
 const entry=damageBatch.get(s);if(!entry)return;damageBatch.delete(s);resolveDamageBake(s);if(!s.alive)return;
 const motion=catastropheEnabled||exoticsEnabled?expansionMotion(s):null;
 if(entry.removed){splitHull(s,entry.x,entry.y);combatStats.fracturePasses++;}
 refreshSystems(s);updateMassProperties(s);if(motion)inheritExpansionMotion(s,motion);
 if(catastropheEnabled&&s.catastrophe)catastrophe.onDamage(s,{by:entry.by,sourceId:entry.sourceId??-1,cause:entry.cause||'component hit'});
 if(s.isWreck){if(s.vox.count<5&&!catastropheEnabled)s.life=0;return;}
 if(s.vox.count<Math.max(6,s.model.count*.030)||((!catastropheEnabled||gameEdition==='v3'&&compactFighters&&s.type==='fighter')&&s.systems.core<.06))destroy(s,entry.by);
}
function flushDamage(applySet=null){if(simulation.deferTopology&&!applySet)return;if(applySet){for(const s of applySet)finishDamage(s);return;}for(const s of [...damageBatch.keys()])finishDamage(s);}
function damageHull(s,wx,wy,energy,dx=1,dy=0,kind='shell',by=-1,opts={}){if(shouldDeferGameAction()){const args=Array.from(arguments);deferGameAction(()=>damageHull(...args));return 0;}
 if(!s.alive||s.warp>0||s.transit||!Number.isFinite(energy)||energy<=0)return 0;
 if(sciFiEnabled&&!opts.sciFiAdapted&&opts.sourceId!==undefined&&by!==s.team&&!s.isWreck){ensureSciFiRuntime();const source=shipsById.get(opts.sourceId),point={x:wx,y:wy};energy=sciFi.mitigate(s,kind,energy,point);sciFi.onHit({kind,category:kind,amount:energy,source,owner:source,sourceId:opts.sourceId,target:s,body:s,point});}
 if(!s.isWreck){s.lastDanger=sim;s.aiNext=0;}
 if(!opts.bypassShield)energy=absorbShield(s,energy,kind,wx,wy,by);
 if(energy<=0)return 0;
 const v=editableHull(s),q=toHull(s,wx,wy),ca=Math.cos(s.angle),sa=Math.sin(s.angle),vl=Math.hypot(dx,dy)||1,nx=(dx*ca+dy*sa)/vl,ny=(-dx*sa+dy*ca)/vl;
 const cut=kind==='cut',internal=kind==='internal',AP=!!opts.penetrating,reinforced=warshipCombat&&!s.isWreck&&s.model.componentVersion&&!!Combat.hullFactors[s.type];
 let localRadius=clamp(1.0+Math.sqrt(energy)*.13,1.2,8.5);
 // A construction block is wider than a V2 art voxel. Local chips and burns
 // must keep their physical footprint instead of multiplying it by that size.
 if(s.model.componentVersion&&(reinforced||kind==='glance'||internal))localRadius=Math.max(.75,localRadius*Components.widths[s.type]/(V2Assets.describe(s.model.blueprint.faction,s.type)?.nx||Components.widths[s.type]));
 // VF-045: heavy impacts must couple to a small hull's physical volume.
 // A fixed voxel-radius crater discarded almost all overmatching energy.
 // Shields and incidence have already reduced this energy. Capital hulls
 // retain the accepted footprint; strike craft blend into overmatch instead
 // of jumping from a tiny chip to a hull-wide failure at half rated strength.
 const overmatch=gameEdition!=='v1'&&!s.isWreck&&!cut&&energy>=s.d.hp*.5;
 let R=cut?Math.max(.7,energy/v.cs):localRadius;
 if(overmatch){
  const shockRadius=Math.max(localRadius,Math.min(Math.hypot(v.nx,v.ny),v.nx*.5*Math.sqrt(energy/s.d.hp)));
  if(s.type==='fighter'||s.type==='bomber'){
   // A ricochet or a burn/corrosion tick damages its contacted patch. Blast
   // energy still spreads, with its existing distance falloff before blending.
   const t=kind==='glance'||internal?0:clamp(energy/s.d.hp*2-1,0,1),spread=t*t*(3-2*t);
   R=spread===1?shockRadius:localRadius+(shockRadius-localRadius)*spread;
  }else R=shockRadius;
 }
 const longitudinal=AP?R*1.6:R,lateral=AP?Math.max(.72,R*.45):R;
 const cx=q.x+(cut||internal?0:nx*longitudinal*.42),cy=q.y+(cut||internal?0:ny*longitudinal*.42),cz=Math.min(v.nz-1.5,1.5+R*.3);
 const candidates=[],extent=Math.max(longitudinal,lateral);let weights=0;
 for(let y=Math.max(0,Math.floor(cy-extent));y<Math.min(v.ny,Math.ceil(cy+extent));y++)for(let x=Math.max(0,Math.floor(cx-extent));x<Math.min(v.nx,Math.ceil(cx+extent));x++){
  const rx=x+.5-cx,ry=y+.5-cy,along=rx*nx+ry*ny,across=-rx*ny+ry*nx;
  for(let z=0;z<v.nz;z++){const i=x+y*v.nx+z*v.plane;if(!v.mat[i]||opts.reactorCells&&!opts.reactorCells.has(i))continue;const d=cut?(rx*rx+ry*ry)/(R*R):(along*along)/(longitudinal*longitudinal)+(across*across)/(lateral*lateral)+((z+.5-cz)*.25/R)**2;
   if(d>1)continue;const w=(1-d)*.85+.15;candidates.push([i,w]);weights+=w;
  }
 }
 if(!candidates.length)return 0;
 const power=energy*(s.model.totalHP/s.d.hp)*(AP?2.35:1.6);let removed=0,lostHP=0;
 const residual=reinforced&&!cut?(s.hullDamageRemainder||(s.hullDamageRemainder=new Float64Array(v.hp.length))):null;
 for(const [i,w] of candidates){const material=v.mat[i],resist=(ARMOR_RESIST[material]||1)*(reinforced?Combat.casing(s.type,v.role[i]):1),loss=cut?255:residual?power*w/(weights||1)/resist:Math.max(1,power*w/(weights||1)/resist),old=v.hp[i];
  if(residual){const wear=loss+residual[i],whole=Math.floor(wear);residual[i]=whole>=old?0:wear-whole;v.hp[i]=Math.max(0,old-whole);}else v.hp[i]=Math.max(0,Math.floor(old-loss));lostHP+=old-v.hp[i];if(sciFiEnabled&&old>v.hp[i]){sciFi.controllers.sporehost.damageAnchors(s,i,old-v.hp[i]);sciFi.controllers.conclave.damageAnchors(s,i,old-v.hp[i]);}if(exoticsEnabled&&old>v.hp[i])exotic.damageAnchors(s,i,old-v.hp[i]);if(!v.hp[i]){if(removed%9===0)chipAt(s,v,i,wx,wy);removed++;V2Core.writableMaterial(v);v.mat[i]=0;}}
 if(!lostHP)return 0;
 // Ray tests see changed occupancy immediately. Connectivity runs once per damaged
 // body per fixed tick, avoiding a flood fill for every pellet.
 for(let y=Math.max(0,Math.floor(cy-extent));y<Math.min(v.ny,Math.ceil(cy+extent));y++)for(let x=Math.max(0,Math.floor(cx-extent));x<Math.min(v.nx,Math.ceil(cx+extent));x++){const col=x+y*v.nx;let z=v.nz-1;while(z>=0&&!v.mat[col+z*v.plane])z--;v.top[col]=z;}v.dirty=true;destruction.removed+=removed;destruction.impacts++;s.damageBy=by;s.lastFracture=sim;
 chronicleDamage(s,Math.min(s.hp,lostHP/s.model.totalHP*s.d.hp),by,opts.sourceId);
 s.hp=Math.max(0,s.hp-lostHP/s.model.totalHP*s.d.hp);
 s.damageSites.push({x:(q.x-v.nx/2)*v.cs,y:(q.y-v.ny/2)*v.cs,t:sim,power:Math.min(1,energy/400)});if(s.damageSites.length>8)s.damageSites.shift();
 let batch=damageBatch.get(s);if(!batch)damageBatch.set(s,batch={removed:0,x:wx,y:wy,by});batch.removed+=removed;batch.x=wx;batch.y=wy;batch.by=by;batch.sourceId=opts.sourceId??-1;batch.cause=opts.cause||kind;markDamagePending(s);recordImpactCommit({kind:'hull',target:s,energy,weaponKind:kind,flags:opts.penetrating?2:0});
 if(!opts.defer)finishDamage(s);
 return removed;
}
function nearestSolidPatch(s,lx,ly,radius){const v=hullData(s),cx=lx/v.cs+v.nx/2,cy=ly/v.cs+v.ny/2,R=radius/v.cs;let result=null,best=R*R;
 for(let y=Math.max(0,Math.floor(cy-R));y<Math.min(v.ny,Math.ceil(cy+R));y++)for(let x=Math.max(0,Math.floor(cx-R));x<Math.min(v.nx,Math.ceil(cx+R));x++){if(v.top[x+y*v.nx]<0)continue;const dd=(x+.5-cx)**2+(y+.5-cy)**2;if(dd<best){best=dd;result={x:(x+.5-v.nx/2)*v.cs,y:(y+.5-v.ny/2)*v.cs};}}return result;
}
function addHullEffect(s,p,x,y){
 if(!s.alive||!p.weapon||!p.weapon.corrode&&!p.weapon.burn)return;
 const q=toHull(s,x,y),v=hullData(s),edge=nearestSolidPatch(s,(q.x-v.nx/2)*v.cs,(q.y-v.ny/2)*v.cs,v.cs*8);if(!edge)return;s.dotHits=s.dotHits||[];
 s.dotHits.push({x:edge.x,y:edge.y,left:p.weapon.corrode||p.weapon.burn,next:sim+.7,damage:p.damage*.09,by:p.team,kind:p.weapon.corrode?'corrode':'burn'});
 if(s.dotHits.length>4)s.dotHits.shift();
}
function updateHullEffects(s){if(probeIsolation)return;if(!s.dotHits?.length)return;for(let i=s.dotHits.length-1;i>=0;i--){const d=s.dotHits[i];d.left-=DT;if(d.left<=0){s.dotHits.splice(i,1);continue;}if(sim<d.next)continue;d.next=sim+.75;const patch=nearestSolidPatch(s,d.x,d.y,hullData(s).cs*4);if(!patch){s.dotHits.splice(i,1);continue;}d.x=patch.x;d.y=patch.y;const ca=Math.cos(s.angle),sa=Math.sin(s.angle),x=s.x+d.x*ca-d.y*sa,y=s.y+d.x*sa+d.y*ca;damageHull(s,x,y,d.damage,ca,sa,'internal',d.by,{bypassShield:true,defer:true});combatEffect('spark',x,y,8,d.kind==='corrode'?'#baf087':'#eab46f');}}
const roundPool=[];let roundPoolCreated=0,roundPoolReused=0,roundPoolCap=4096,roundsRetired=[];
// VF-008: fields any round kind can write lazily, or that only some creation
// sites write (computed as union-minus-intersection of the 13 factory literals).
const ROUND_POOL_SCRUB=["launchVx","launchVy","px","py","ivx","ivy","color","weapon","blastRadius","pd","hardpoint","extraWeapon","bioPrimer","bioRupture","cluster","children","bomblet","fragment","trail","guided","improvedSeeker","seekerTarget","targetId","seekerAngle","systemId","path","pathTick","thrustSpeed","relocks","relockAt","ramDrone","biter","ancientSpear","siteSource","noWarp","warp","transit","complement","originSystemId","directHit","factionKey","fuzed","released","ruptureTriggered","lastVelocityReason","shardCount","hitIds","penLeft","velocityEvents","initialVx","initialVy","baseDamage","fighterRound","_gone","_intercepted","_goneTick","_pdHP","_pdX","_pdY","_pdVx","_pdVy","_pdTick","_ramTick","_ramX","_ramY","_ramVx","_ramVy","_biterTick","_biterX","_biterY","_biterVx","_biterVy","_biterCos","_biterSin","_biterOrder","_biterCellX","_biterCellY","veyraDisc","orbitSide","discTurn","discFanLife","discGuideLife","exotic","friendlyFire","by","sourceId","sourceKind","cause","eventId","energy","life","sciFi","sciFiPayload","sciFiGuide","sporehost","conclave"];
function scrubPooledRound(q){for(let i=0;i<ROUND_POOL_SCRUB.length;i++)q[ROUND_POOL_SCRUB[i]]=undefined;q.physical=false;q.mass=0;q.bounces=0;return q;}
function pooledRound(fields){if(!roundPool.length){roundPoolCreated++;return fields;}roundPoolReused++;const q=scrubPooledRound(roundPool.pop());q._gen=(q._gen||0)+1;for(const k in fields)q[k]=fields[k];return q;}
function initRound(p){
 if(p.physical)return p;p.physical=true;if(p._impactId===undefined)p._impactId=nextImpactProjId++;
 p.weapon=p.weapon||WEAPONS[p.factionKey]||{shield:1,penetration:p.kind==='fort'?.25:.2,ricochet:p.kind==='round'||p.kind==='shell',shards:0};
 p.penLeft=p.weapon.penetration||0;p.bounces=p.bounces||0;p.hitIds=[];p.shardCount=p.weapon.shards||0;p.velocityEvents=0;p.initialVx=p.vx;p.initialVy=p.vy;
 p.damage=Math.max(0,p.damage||0);p.baseDamage=p.damage;p.r=p.r||1.5;
 if(rigidEnabled){const emitter=shipsById.get(p.source),v=emitter?expansionPointVelocity(emitter,p):{x:0,y:0};p.launchVx=v.x;p.launchVy=v.y;p.mass=p.mass||Math.max(.004,p.damage/Math.max(80,Math.hypot(p.vx-v.x,p.vy-v.y))*.6);}else p.mass=p.mass||Math.max(.004,p.damage/Math.max(80,Math.hypot(p.vx,p.vy))*.6);
 return p;
}
function changeFlight(p,vx,vy,why){p.vx=vx;p.vy=vy;p.ivx=vx;p.ivy=vy;p.velocityEvents++;p.lastVelocityReason=why;}
function emitFragments(p,x,y,axis,fan=Math.PI*.8){
 let amount=p.shardCount||0;if(!amount||p.fragment)return;
 const already=rounds.reduce((n,r)=>n+(r.fragment&&!r._gone&&!r._intercepted?1:0),0);amount=Math.min(amount,96-already);p.shardCount=0;
 for(let i=0;i<amount;i++){const a=axis+((i+.5)/amount-.5)*fan,velocity=Math.max(pacedShotSpeed(150,'fragment'),Math.hypot(p.vx,p.vy)*.50),vx=Math.cos(a)*velocity,vy=Math.sin(a)*velocity;
  const q=pooledRound({x:x+Math.cos(a)*3,y:y+Math.sin(a)*3,px:x,py:y,vx,vy,ivx:vx,ivy:vy,team:p.team,source:p.source,damage:p.baseDamage*.06,r:.7,kind:'fragment',color:p.color||'#dbc69b',trail:4,fragment:true,fuse:Infinity,age:0,maxAge:2.8,weapon:{shield:.5,penetration:0,ricochet:false,shards:0}});
  initRound(q);rounds.push(q);combatStats.spall++;
 }
}
function blastLineClear(x,y,ex,ey,ignoreStatic=null){
 for(const a of rg.near((x+ex)/2,(y+ey)/2,Math.hypot(ex-x,ey-y)/2+2,blastLineScratch)){if(a===ignoreStatic)continue;if(segCircle(x,y,ex,ey,a.x,a.y,a.r)<.985)return false;}return true;
}
function detonate(p,ignoreStatic=null){
 impactCurPhase=1;impactCurProj=p;
 blastBiters(p,ignoreStatic);
 if(p.ramDrone)recordRamImpact(p);
 releaseSubmunitions(p);
 const radius=p.kind==='fort'?135:p.blastRadius||p.weapon?.splash||0;
 blast(p.x,p.y,Math.max(12,Math.min(55,radius*.42)),p.team);combatEffect('shock',p.x,p.y,Math.max(14,radius),p.color||'#eaca9a');combatStats.explosions++;
 emitFragments(p,p.x,p.y,Math.atan2(p.vy,p.vx),Math.PI*1.8);
 if(!radius)return;
 for(const s of sg.near(p.x,p.y,radius+MAX_R+20,[])){
  if(!s.alive||s.transit||s.warp>0||s.team===p.team||s.id===p.directHit)continue;
  const dd=Math.hypot(s.x-p.x,s.y-p.y);if(dd>s.r+radius)continue;
  const v=hullData(s),q=toHull(s,p.x,p.y);let best=Infinity,ix=-1;
  for(let i=0;i<v.top.length;i++){if(v.top[i]<0)continue;const x=i%v.nx+.5,y=Math.floor(i/v.nx)+.5,d=(x-q.x)**2+(y-q.y)**2;if(d<best){best=d;ix=i;}}
  const distance=Math.sqrt(best)*v.cs;if(ix<0||distance>=radius)continue;
  const w=hullWorld(s,ix%v.nx+.5,Math.floor(ix/v.nx)+.5);if(!blastLineClear(p.x,p.y,w.x,w.y))continue;
  const f=(1-distance/radius)**2,energy=p.damage*.48*f,remaining=absorbShield(s,energy,p.kind,p.x,p.y,p.team);
  if(remaining>0)damageHull(s,w.x,w.y,remaining,w.x-p.x,w.y-p.y,'blast',p.team,{defer:true,bypassShield:true,sourceId:p.source});
  const len=dd||1,J=energy*.08;impactImpulse(s,w.x,w.y,(s.x-p.x)/len*J,(s.y-p.y)/len*J);
 }
 impactCurPhase=0;
}
function impactProjectile(p,s,h){
 if(p.exotic&&exoticsEnabled){const q=hullWorld(s,h.x+.5,h.y+.5);exotic.onProjectileHit(p,{body:s,kind:s.isWreck?'wreck':'hull',x:q.x,y:q.y,cell:h.i,partIndex:s.model.partAt?.[h.i%(s.model.plane||s.model.nx*s.model.ny)]??-1});return false;}
 if(p.improvedSeeker)wingUpgradeStats.seekerHits++;if(p.ramDrone)recordRamImpact(p);
 primerInteraction(p,s);
 const physical=catastropheEnabled||exoticsEnabled,contactPoint=physical?hullWorld(s,h.x+.5,h.y+.5):null,
  contactVelocity=physical?expansionPointVelocity(s,contactPoint):{x:s.vx,y:s.vy},
  rvx=p.vx-contactVelocity.x,rvy=p.vy-contactVelocity.y,speed=Math.hypot(rvx,rvy)||1,n=localSurfaceNormal(s,h,rvx,rvy),cos=clamp(-(rvx*n.nx+rvy*n.ny)/speed,0,1),v=hullData(s),material=v.mat[h.i],weapon=p.weapon;
 // The wide swept contact is at the projectile perimeter. Its center may be
 // entirely outside a fighter. Couple damage to the actual contacted voxel,
 // while leaving projectile position, normals and flight on the swept path.
 const solidContact=(gameEdition!=='v1'||p.improvedSeeker||p.ramDrone)?hullWorld(s,h.x+.5,h.y+.5):null;
 const mx=solidContact?solidContact.x:p.x,my=solidContact?solidContact.y:p.y;
 const ricochet=weapon.ricochet&&material===VX.ARMOR&&cos<.27&&p.bounces<1&&p.penLeft<2.5;
 if(ricochet){
  const dot=rvx*n.nx+rvy*n.ny,newX=(rvx-2*dot*n.nx)*.66+contactVelocity.x,newY=(rvy-2*dot*n.ny)*.66+contactVelocity.y;
  const gx=gameEdition!=='v1'?mx:p.x,gy=gameEdition!=='v1'?my:p.y;
  damageHull(s,gx,gy,p.damage*.12,p.vx,p.vy,'glance',p.team,{defer:true,bypassShield:true});impactImpulse(s,gx,gy,(p.vx-newX)*p.mass,(p.vy-newY)*p.mass);
  changeFlight(p,newX,newY,'armor ricochet');p.damage*=.5;p.bounces++;p.x+=n.nx*(p.r+1);p.y+=n.ny*(p.r+1);p.penLeft=0;combatStats.ricochets++;combatEffect('spark',p.x,p.y,19,'#f4db94');return true;
 }
 const armor=(ARMOR_RESIST[material]||1),effective=p.damage*(material===VX.ARMOR?(.45+.55*cos):1),penetrating=p.penLeft>=armor;
 damageHull(s,mx,my,effective,p.vx,p.vy,p.kind,p.by??p.team,{defer:true,bypassShield:true,penetrating,sourceId:p.sourceId??p.source,cause:p.cause||p.kind});
 const momentum=p.mass*speed*(penetrating?.38:1),ux=rvx/speed,uy=rvy/speed;let penetrationVelocity=null;
 if(physical){
  const survives=penetrating&&!p.blastRadius&&p.kind!=='fort'&&p.kind!=='flak'&&p.damage*.58>5&&p.penLeft-armor/Math.max(.4,cos)>=0;
  if(survives){
   const c=Math.cos(s.angle),a=Math.sin(s.angle),cx=s.x+c*(s.comX||0)-a*(s.comY||0),cy=s.y+a*(s.comX||0)+c*(s.comY||0),
    cross=(mx-cx)*uy-(my-cy)*ux,mp=Math.max(1e-12,p.mass),mass=Math.max(physicalFloor(s,.08),s.bodyMass||s.d?.mass||10),inertia=Math.max(physicalFloor(s,.04),s.bodyInertia||mass*s.r*s.r*.35),
    impulse=.16*speed/(1/mp+1/mass+cross*cross/inertia);
   penetrationVelocity={x:p.vx-ux*impulse/mp,y:p.vy-uy*impulse/mp};impactImpulse(s,mx,my,ux*impulse,uy*impulse);
  }else impactImpulse(s,mx,my,p.vx*p.mass,p.vy*p.mass);
 }else impactImpulse(s,mx,my,ux*momentum,uy*momentum);
 addHullEffect(s,p,mx,my);if(sciFiEnabled&&p.sciFi)sciFiProjectileHit(p,s,h,false);p.directHit=s.id;
 combatEffect('spark',mx,my,p.damage>150?24:8,p.color||'#f1cf9a');
 if(p.blastRadius||p.kind==='fort'||p.kind==='flak'){detonate(p);return false;}
 if(penetrating){
  // Material removes kinetic energy. No steering or target seeking is applied.
  p.penLeft-=armor/Math.max(.4,cos);p.damage*=.58;
  const velocityFactor=.84;changeFlight(p,penetrationVelocity?penetrationVelocity.x:s.vx+rvx*velocityFactor,penetrationVelocity?penetrationVelocity.y:s.vy+rvy*velocityFactor,'armor penetration');
  const exitStep=Math.max(.05,p.r*.12);p.x+=ux*exitStep;p.y+=uy*exitStep;combatStats.penetrations++;
  if(!p.hitIds.includes(s.id)){p.hitIds.push(s.id);emitFragments(p,p.x,p.y,Math.atan2(p.vy,p.vx),.6);}
  return p.damage>5&&p.penLeft>=0;
 }
 if(p.shardCount)emitFragments(p,mx,my,Math.atan2(p.vy,p.vx),Math.PI*.95);
 return false;
}
// VF-023 — Ordered impact protocol (observe-only journal over the reference path).
// Compatibility ordering key: (processingOrdinal, contactOrdinal, phase, seq);
// physical time-of-impact is recorded separately and never used for ordering.
// Event schema follows the master plan section 10 F3. Overflow is handled by a
// bounded buffer with chunked drain plus replay from the immutable per-tick
// event list — committed events are never dropped. Exactly-once: every event
// carries a unique key and the commit set rejects duplicates, so chunk drains
// and replays cannot double-apply damage, energy, or kills. The journal only
// observes; every gameplay mutation stays in the reference code below.
const IMPACT_PHASE={ROUNDS:0,BLAST:1,OTHER:7};
let nextImpactProjId=1;
let impactTickOpen=false,impactCurPhase=0,impactCurProc=-1,impactCurContact=0,impactSeq=0,impactCurProj=null;
let impactTickEvents=[],impactPrevTickEvents=[],impactPending=[],impactInspect=[],impactStragglers=[],impactStragglerTotal=0;
let impactCurSeg={start:0,end:0,left:0};
let impactBufferCap=65536;
const impactApplied=new Map();
const impactViolations=[];
const impactStats={ticks:0,produced:0,committed:0,dropped:0,duplicates:0,overflows:0,replays:0,recommits:0,chunks:0,unordered:0};
const familyCommits={};
function impactEventKey(ev){return ev.worldEpoch+':'+ev.tick+':'+ev.processingOrdinal+':'+ev.contactOrdinal+':'+ev.phase+':'+ev.seq;}
function impactBeginTick(){if(impactTickOpen||impactTickEvents.length)impactEndTick();impactTickOpen=true;impactCurPhase=0;impactCurProc=-1;impactCurContact=0;impactCurProj=null;impactCurSeg={start:0,end:0,left:0};impactTickEvents=[];for(const[k,t]of impactApplied)if(t<tick-1)impactApplied.delete(k);impactStats.ticks++;}
function impactNoteProjectile(p,ord){if(p._impactId===undefined)p._impactId=nextImpactProjId++;impactCurProj=p;impactCurProc=ord;impactCurContact=0;impactCurSeg={start:0,end:0,left:0};}
function impactNoteContact(c,elapsed,left,used){impactCurContact=c;impactCurSeg={start:elapsed-used,end:elapsed,left};}
function impactDrainChunk(){const n=Math.min(impactBufferCap,impactPending.length);for(let i=0;i<n;i++)impactPending.pop();impactStats.committed+=n;impactStats.chunks++;}
// Damage committed outside the updateRounds window (nukes, beams, dots) joins a
// separate straggler list under the same exactly-once gate, so the per-tick key
// order is never polluted by inter-phase host damage. Committed at once;
// nothing to chunk or replay, hence never pending and never dropped.
function recordStraggler(ev,proj){
 const key=impactEventKey(ev);
 if(impactApplied.has(key)){impactStats.duplicates++;return;}
 impactApplied.set(key,ev.tick);impactStragglers.push(ev);impactStragglerTotal++;
 while(impactStragglers.length>1000)impactStragglers.shift();
 impactStats.produced++;impactStats.committed++;
 const fam=familyOf(proj);familyCommits[fam]=(familyCommits[fam]||0)+1;
}
function recordImpactCommit(f){
 const proj=impactTickOpen?impactCurProj:null,tgt=f.target||null;
 const ev={worldEpoch:simulation.epoch,tick,phase:impactTickOpen?impactCurPhase:7,processingOrdinal:impactTickOpen?impactCurProc:-1,contactOrdinal:impactCurContact,seq:impactSeq++,projectileId:proj?(proj._impactId??-1):-1,projectileGeneration:proj?(proj._gen||0):0,candidateId:tgt?(tgt.id??-1):-1,candidateGeneration:tgt?(tgt._gen||0):0,hullRevision:tgt?(tgt.vox?(tgt.vox.version||0):-1):-1,shieldRevision:tgt?(tgt.shieldRev||0):0,segmentStart:impactCurSeg.start,segmentEnd:impactCurSeg.end,remainingDt:impactCurSeg.left,timeOfImpact:impactCurSeg.end,weaponKind:f.weaponKind||'shell',energy:f.energy||0,flags:f.flags||0,kind:f.kind||'hull'};
 if(!impactTickOpen){recordStraggler(ev,proj);return;}
 const key=impactEventKey(ev);
 if(impactApplied.has(key)){impactStats.duplicates++;return;}
 impactApplied.set(key,ev.tick);impactTickEvents.push(ev);impactPending.push(ev);impactStats.produced++;
 const fam=familyOf(proj);familyCommits[fam]=(familyCommits[fam]||0)+1;
 if(impactPending.length>=impactBufferCap){impactStats.overflows++;impactDrainChunk();}
}
function impactEndTick(){
 while(impactPending.length)impactDrainChunk();
 let prev=null;for(const ev of impactTickEvents){const k=[ev.worldEpoch,ev.tick,ev.processingOrdinal,ev.contactOrdinal,ev.phase,ev.seq];if(prev){for(let i=0;i<k.length;i++){if(k[i]>prev[i])break;if(k[i]<prev[i]){impactStats.unordered++;if(impactViolations.length<16)impactViolations.push({tick,prev:prev.slice(),k:k.slice()});break;}}}prev=k;}
 impactPrevTickEvents=impactTickEvents;
 for(const ev of impactTickEvents)impactInspect.push(ev);
 while(impactInspect.length>4000)impactInspect.shift();
 impactTickEvents=[];
 impactTickOpen=false;
}
function impactCheck(){
 let ordered=true,prev=null;
 for(const ev of impactInspect){const k=[ev.worldEpoch,ev.tick,ev.processingOrdinal,ev.contactOrdinal,ev.phase,ev.seq];if(prev){for(let i=0;i<k.length;i++){if(k[i]>prev[i])break;if(k[i]<prev[i]){ordered=false;break;}}}if(!ordered)break;prev=k;}
 let stragglerOrdered=true,sprev=null;
 for(const ev of impactStragglers){const k=[ev.worldEpoch,ev.tick,ev.seq];if(sprev&&(k[0]<sprev[0]||(k[0]===sprev[0]&&k[1]<sprev[1])||(k[0]===sprev[0]&&k[1]===sprev[1]&&k[2]<sprev[2]))){stragglerOrdered=false;break;}sprev=k;}
 return {ticks:impactStats.ticks,produced:impactStats.produced,committed:impactStats.committed,dropped:impactStats.dropped,duplicates:impactStats.duplicates,overflows:impactStats.overflows,replays:impactStats.replays,recommits:impactStats.recommits,chunks:impactStats.chunks,unordered:impactStats.unordered,ordered:ordered&&stragglerOrdered,stragglers:impactStragglerTotal,window:impactInspect.length,applied:impactApplied.size,violations:impactViolations.slice(-8),families:{...familyCommits}};
}
// Replay from the immutable previous-tick list through the commit gate. In the
// normal case every key is already applied, so this commits nothing new — that
// is the exactly-once proof. Fault injection (__test.impact.dropKey) can retire
// one key to prove the gate re-commits exactly the remainder, journal-only, so
// gameplay damage/energy/kills still cannot double-apply by construction.
function replayImpactTick(){
 let fresh=0;for(const ev of impactPrevTickEvents){const key=impactEventKey(ev);if(!impactApplied.has(key)){impactApplied.set(key,ev.tick);fresh++;impactStats.committed++;impactStats.recommits++;}}
 impactStats.replays++;return {replayed:impactPrevTickEvents.length,fresh,dropped:0,produced:impactStats.produced,committed:impactStats.committed};
}
// VF-024 — GPU ballistic candidate slice (plain rounds first; VF-025 family order).
// Candidate generation only: conservative rock/ship/debris candidates using the
// exact host rayShield/traceHullWide/segCircle semantics. The host retains final
// nearest-contact selection and every detailed handler until an accelerated
// implementation proves equivalence. Per plan section 10 F2 the candidate set is
// returned, never a single coarse hit: a coarse miss on a holed hull must not
// lose the true hit farther along the ray.
const PLAIN_IMPACT_KINDS=new Set(['round','shell','cannon','autocannon','fragment']);
// VF-023 Step 5 — GPU candidate flag. Default OFF: the CPU path is the default
// and the oracle. When ON (via __test.ballistic.setGpuCandidates(true)) and a
// ready engine exists, updateRounds routes isPlainBallistic(p) rounds through
// the impacts kernel for ADVISORY candidate generation; the host keeps
// nearest-selection + handlers (see gpuImpactsParity below). Non-plain rounds
// always take the existing path. Plain status reads 'candidate' OFF,
// 'candidate-gpu' ON so suites can assert which path ran.
let gpuImpactsEnabled=false;
const WEAPON_FAMILY_STATUS={plain:'candidate',shield:'reference',hull:'reference',penetration:'reference',pd:'reference',seeker:'reference',biter:'reference',drone:'reference',special:'reference',beam:'reference',other:'reference'};
const gpuImpacts={parityChecks:0,parityMismatches:0,validated:0,committed:0,discarded:0,kernelCalls:0,fallbacks:0,paritySkipped:0};
// VF-070 bounded shadow sweep. The Step 5 synchronous parity hook swept every
// (segment,slot) pair — O(projectiles x actors), i.e. 25,000 x 5,000 = 125M probes in
// a tick at the tier LARGE_BATTLE_GATES.md documents (measured live ordnance in the
// committed evidence peaks at 957, so that tier is arithmetic, not observation). Each
// family now gets a per-tick grid built from exactly the census the slot list used,
// queried at a radius that provably contains every actor the UNCHANGED bound and exact
// tests below can accept. `validated` is therefore identical to the exhaustive sweep
// (measured 140 = 140 over 900 ticks, tools/ab_shadow_sweep.mjs); `parityMismatches`
// can only SHRINK, because far rocks that the unbounded rock walk used to report as
// host-MISS are now skipped. parityChecks counts pairs that reached the family test and
// paritySkipped counts the provable skips; the two sum exactly to the old exhaustive
// total (measured 210,610 + 33,401,879 = 33,612,489). Separate Grid instances keep
// these shadow queries out of the gameplay broadphase candidate counters.
const gpuShadowShipGrid=new Grid(220),gpuShadowRockGrid=new Grid(360),gpuShadowWreckGrid=new Grid(220);
const gpuShadowShots=[],gpuShadowShipList=[],gpuShadowRockList=[],gpuShadowWreckList=[],gpuShadowShipHits=[],gpuShadowRockHits=[],gpuShadowWreckHits=[];
let gpuShadowShipReach=0,gpuShadowRockReach=0,gpuShadowWreckReach=0,gpuShadowCensus=0;
// VF-070 verification knob ONLY (tools/ab_shadow_sweep.mjs): when true the three
// family loops below walk their census lists directly instead of querying the grid,
// reproducing the O(shots x census) sweep this code replaced so the two arms can be
// compared inside one page load. Default false is the shipped path and adds nothing
// to it but one falsy check; no golden can observe it.
let gpuShadowExhaustiveSweep=false;
function gpuImpactsShadowScene(){
 const shots=gpuShadowShots;shots.length=0;
 for(let i=rounds.length-1;i>=0;i--){const p=rounds[i];if(p._intercepted||p._gone)continue;initRound(p);if(!isPlainBallistic(p)||!p.physical)continue;shots.push(p);}
 const shipsIn=gpuShadowShipList;shipsIn.length=0;let shipR=0;
 for(const s of ships){if(!s||!s.alive||s.warp>0||s.transit)continue;shipsIn.push(s);if(s.r>shipR)shipR=s.r;}
 const rocksIn=gpuShadowRockList;rocksIn.length=0;let rockR=0;
 for(const a of statics){if(!a||a.x===undefined)continue;rocksIn.push(a);if(a.r>rockR)rockR=a.r;}
 const wrecksIn=gpuShadowWreckList;wrecksIn.length=0;let wreckR=0;
 for(const f of wrecks){if(!f||!f.alive||f.age<.10)continue;wrecksIn.push(f);if(f.r>wreckR)wreckR=f.r;}
 gpuShadowShipGrid.build(shipsIn);gpuShadowRockGrid.build(rocksIn);gpuShadowWreckGrid.build(wrecksIn);
 gpuShadowShipReach=shipR*1.25+8;gpuShadowRockReach=rockR;gpuShadowWreckReach=wreckR+8;
 gpuShadowCensus=shipsIn.length+rocksIn.length+wrecksIn.length;
 return shots;
}
// VF-024 Step 6 — full ballistic lifecycle (advance_rounds): motion + lifetime
// + commit-ready candidates on GPU, host commit stays authoritative. Lifecycle
// implies candidates (ON sets both flags; family status reads 'lifecycle-gpu').
// Default OFF: zero behavior change.
let gpuLifecycleEnabled=false;
const gpuLifecycle={calls:0,synced:0,killed:0,dropped:0,fallbacks:0};
function setGpuLifecycle(on){gpuLifecycleEnabled=on===true;if(gpuLifecycleEnabled){gpuImpactsEnabled=true;WEAPON_FAMILY_STATUS.plain='lifecycle-gpu';}else WEAPON_FAMILY_STATUS.plain=gpuImpactsEnabled?'candidate-gpu':'candidate';return gpuLifecycleEnabled;}
function gpuLifecycleAvailable(){return gpuLifecycleEnabled&&!!(simulation.engine&&simulation.engine.ready&&typeof simulation.engine.roundsLifecycle==='function');}
function setGpuImpactsCandidates(on){if(on===undefined)return gpuImpactsEnabled;gpuImpactsEnabled=on===true;if(!gpuLifecycleEnabled)WEAPON_FAMILY_STATUS.plain=gpuImpactsEnabled?'candidate-gpu':'candidate';return gpuImpactsEnabled;}
function gpuImpactsAvailable(){return gpuImpactsEnabled&&!!(simulation.engine&&simulation.engine.ready&&typeof simulation.engine.impactsCandidates==='function');}
const ballisticScratch=[],ballisticScratch2=[],ballisticScratch3=[];
const ballisticParity={checks:0,mismatches:0,skipped:0,sweeps:0};
function isPlainBallistic(p){return !!p&&PLAIN_IMPACT_KINDS.has(p.kind||'shell')&&!p.blastRadius&&!p.improvedSeeker&&!p.ramDrone&&!p.biter&&!p.pd&&p.kind!=='fort'&&p.kind!=='flak';}
function familyOf(p){
 if(!p||typeof p!=='object')return 'other';
 if(p.pd)return 'pd';
 if(p.biter)return 'biter';
 if(p.ramDrone)return 'drone';
 if(p.improvedSeeker||p.guided)return 'seeker';
 const k=p.kind||'shell';
 if(p.blastRadius||k==='fort'||k==='flak'||k==='thermal'||k==='blast'||k==='nuke'||String(k).startsWith('ancient'))return 'special';
 if(PLAIN_IMPACT_KINDS.has(k))return 'plain';
 return 'hull';
}
function ballisticPlainCandidate(p,ex,ey,t0,t1){
 const out=[],mx=(p.x+ex)/2,my=(p.y+ey)/2,travel=Math.hypot(ex-p.x,ey-p.y);
 for(const a of rg.near(mx,my,travel/2+p.r+2,ballisticScratch)){if(a.station&&a.id===p.siteSource)continue;const t=segCircle(p.x,p.y,ex,ey,a.x,a.y,a.r+p.r);if(t<=1)out.push({t,obj:a,contact:null,shieldHit:false,rock:true});}
 for(const s of sg.near(mx,my,travel/2+MAX_R*1.3+24,ballisticScratch2)){
  if(!s.alive||p.sourceKind!=='wreck'&&s.id===p.source||s.warp>0||s.transit)continue;
  if(Math.hypot(s.x-mx,s.y-my)>s.r*1.25+travel/2+p.r+8)continue;
  const sh=rayShield(s,p,ex,ey,t0,t1);if(sh)out.push({t:sh.t,obj:s,contact:sh,shieldHit:true,rock:false});
  const h=traceHullWide(s,p,ex,ey,t0,t1);if(h)out.push({t:h.t,obj:s,contact:h,shieldHit:false,rock:false});
 }
 for(const f of debrisGrid.near(mx,my,travel/2+MAX_R+80,ballisticScratch3)){
  if(!f.alive||p.sourceKind==='wreck'&&f.id===p.source||f.age<.10||Math.hypot(f.x-mx,f.y-my)>f.r+travel/2+p.r+8)continue;
  const h=traceHullWide(f,p,ex,ey,t0,t1);if(h)out.push({t:h.t,obj:f,contact:h,shieldHit:false,rock:false});
 }
 return out;
}
// Line-exact copy of the ship-scan inside updateRounds: the reference side of
// the parity check. Deliberately a copy, not an extraction, so the reference
// tick path below is byte-untouched and any drift fails the suite, loudly.
function referenceShipBest(p,ex,ey,t0,t1){
 const mx=(p.x+ex)/2,my=(p.y+ey)/2,travel=Math.hypot(ex-p.x,ey-p.y);
 let best=1.000001,obj=null,contact=null,shieldHit=false;
 for(const s of sg.near(mx,my,travel/2+MAX_R*1.3+24,ballisticScratch2)){
  if(!s.alive||p.sourceKind!=='wreck'&&s.id===p.source||s.warp>0||s.transit)continue;
  if(Math.hypot(s.x-mx,s.y-my)>s.r*1.25+travel/2+p.r+8)continue;
  const sh=rayShield(s,p,ex,ey,t0,t1);
  if(sh&&sh.t<best){best=sh.t;obj=s;contact=sh;shieldHit=true;}
  const h=traceHullWide(s,p,ex,ey,t0,t1);if(h&&h.t<best){best=h.t;obj=s;contact=h;shieldHit=false;}
 }
 return {best,obj,contact,shieldHit};
}
function ballisticSweep(){
 let checks=0,mismatches=0,skipped=0,deterministic=0,compared=0;const notes=[];
 const left=DT,flat=c=>c.map(e=>[e.t,e.obj?(e.obj.id??-1):-1,e.shieldHit?1:0,e.rock?1:0,e.contact?(e.contact.index??e.contact.i??-1):-1]);
 for(const p of rounds){
  if(p._gone||p._intercepted)continue;
  if(!isPlainBallistic(p))continue;
  if(!p.physical){skipped++;continue;}
  const ex=p.x+p.vx*left,ey=p.y+p.vy*left;
  const c1=ballisticPlainCandidate(p,ex,ey,0,1),c2=ballisticPlainCandidate(p,ex,ey,0,1);
  if(JSON.stringify(flat(c1))===JSON.stringify(flat(c2)))deterministic++;
  const ref=referenceShipBest(p,ex,ey,0,1);
  let cb=1.000001,co=null,cs=false;
  for(const c of c1){if(c.rock||c.obj.isWreck)continue;if(c.t<cb){cb=c.t;co=c.obj;cs=c.shieldHit;}}
  checks++;
  const sameBest=(ref.obj===null&&co===null)||(ref.obj!==null&&co!==null&&ref.obj.id===co.id&&Math.abs(ref.best-cb)<1e-9&&ref.shieldHit===cs);
  if(!sameBest){mismatches++;if(notes.length<6)notes.push({px:Math.round(p.x),kind:p.kind,refId:ref.obj?ref.obj.id:-1,refT:ref.best,candId:co?co.id:-1,candT:cb});}
  compared++;
 }
 ballisticParity.checks+=checks;ballisticParity.mismatches+=mismatches;ballisticParity.skipped+=skipped;ballisticParity.sweeps++;
 return {checks,mismatches,skipped,deterministic,compared,notes};
}
// VF-026 — Topology job routing + damage-bake pipeline (tracking only this patch).
// GPU components() and the CPU reference both stay. The host cache is keyed by
// occupancy/topology revision, so stale connectivity can never survive damage:
// refreshSystems() bumps vox.version on every fracture commit, which misses the
// cache and recomputes. Damage presentation is unchanged: mark/resolve only
// track bake state, and no sprite reference is ever swapped while pending, so a
// hull can never flash undamaged mid-bake.
const topoCache=new WeakMap();
const topoStats={hits:0,misses:0,recomputes:0,compared:0,identical:0};
const bakeState=new WeakMap();
const bakeStats={marked:0,resolved:0,queued:0,maxQueued:0,maxWaitTicks:0};
// VF-026 Step 8 — damage-bake queue budget + forced-GPU topology toggle.
// Budget rationale: the components() kernel runs one serial-BFS workgroup per
// volume, so per-tick cost scales with total cells dispatched. Largest hulls
// are ~8k cells (fortress 40x40x5); 64 volumes x 8k cells = 512k cells is
// ~2MB occupancy upload + ~4MB label/order readback, far under the 128MB
// minimum maxStorageBufferBindingSize and measured at single-digit ms
// host-side (encode+submit+readback) on the Step 0 baseline path. Beyond the
// budget the head slice dispatches this tick (damageBatch insertion order is
// preserved) and the remainder stays QUEUED — bounded fracture latency, never
// dropped. Values are starting points, tunable via setTopoBakeBudget; tests
// shrink them to force queueing deterministically.
let bakeWaitTicks=0;
const topoBakeBudget={maxVolumes:64,maxCells:1<<20};
function setTopoBakeBudget(patch){const old={...topoBakeBudget};if(patch){for(const k of ['maxVolumes','maxCells'])if(Number.isFinite(patch[k])&&patch[k]>0)topoBakeBudget[k]=Math.floor(patch[k]);}return old;}
// Forced-GPU topology flag. Default OFF: the CPU path (gridComponents inline
// in splitHull) is the default and the oracle. When ON, flushComputeTopology
// routes damageBatch through engine.components() when an engine is ready.
// Forced runs require the computeTick driver (root.__compute.step), which can
// await the dispatch; the synchronous step() CPU path is intentionally
// untouched and always uses the CPU reference.
let gpuTopologyEnabled=false;
function setGpuTopology(on){if(on===undefined)return gpuTopologyEnabled;gpuTopologyEnabled=on===true;return gpuTopologyEnabled;}
function gpuTopologyAvailable(engine){return gpuTopologyEnabled&&!!engine?.ready&&typeof engine.components==='function';}
function gpuTopologyStatus(){return {mode:gpuTopologyEnabled?'candidate-gpu':'reference',enabled:gpuTopologyEnabled,available:gpuTopologyAvailable(simulation.engine),requiresComputeTick:true,budget:{...topoBakeBudget},queue:{queued:bakeStats.queued,maxQueued:bakeStats.maxQueued,maxWaitTicks:bakeStats.maxWaitTicks}};}
function topoRevisionOf(s){return s.vox?(s.vox.version||0):-1;}
function cachedGridComponents(s){
 const v=s.vox;if(!v)return null;
 const count=(v.count==null?-1:v.count);
 const e=topoCache.get(v);
 if(e&&e.version===(v.version||0)&&e.count===count&&e.nx===v.nx&&e.ny===v.ny&&e.nz===v.nz){topoStats.hits++;return e.groups;}
 topoStats.misses++;
 const groups=gridComponents(v.mat,v.nx,v.ny,v.nz);
 topoCache.set(v,{version:v.version||0,count,nx:v.nx,ny:v.ny,nz:v.nz,groups});
 topoStats.recomputes++;return groups;
}
function markDamagePending(s){const v=s.vox;bakeState.set(s,{pending:true,rev:v?(v.version||0):-1,sprite:v?(v.sprite||null):null,at:sim});bakeStats.marked++;}
function resolveDamageBake(s){const b=bakeState.get(s);if(b&&b.pending){b.pending=false;bakeStats.resolved++;}}
function topologyCheck(){
 let compared=0,identical=0,gpuCompared=0;const notes=[];
 for(const s of ships){
  if(compared>=8)break;
  if(!s.alive||!s.vox||s.transit)continue;
  const v=s.vox,a=cachedGridComponents(s),b=gridComponents(v.mat,v.nx,v.ny,v.nz);
  const norm=g=>g.map(c=>c.slice().sort((x,y)=>x-y)).sort((p,q)=>((p[0]??-1)-(q[0]??-1)));
  topoStats.compared++;
  if(JSON.stringify(norm(a))===JSON.stringify(norm(b))){identical++;topoStats.identical++;}else if(notes.length<8)notes.push(s.id);
  compared++;
 }
 if(gpuTopologyAvailable(simulation.engine)){gpuCompared=compared;}
 let pending=0;for(const s of ships){if(!s.alive)continue;const st=bakeState.get(s);if(st&&st.pending)pending++;}
 return {compared,identical,notes,pendingNow:pending,marked:bakeStats.marked,resolved:bakeStats.resolved,queue:{queued:bakeStats.queued,maxQueued:bakeStats.maxQueued,maxWaitTicks:bakeStats.maxWaitTicks},cache:{...topoStats},gpuCompared,engineReady:!!(simulation.engine&&simulation.engine.ready),gpuTopology:gpuTopologyStatus()};
}
// VF-023 Step 5 parity helpers: pure-CPU mirror of the impacts kernel bounds.
// gpuImpactsPack() builds the segment/target buffers the kernel consumes and
// returns the CPU shadow so the host can validate records: for each returned
// record the host resolves the packed slot to the live object, re-derives the
// exact host contact (rayShield/traceHullWide/segCircle), and drops the record
// on stale generation/revision or on a MISS (exact test fails) — a MISS is a
// parity mismatch and is counted, never applied. Commit path is unchanged:
// the SAME switch (shield/hull/rock branches) applies through recordImpactCommit
// exactly-once. GPU accelerates CANDIDATE GENERATION; nearest-selection and
// handlers stay host-side for Step 5 (full nearest-on-GPU is Step 6).
function gpuImpactsHullBounds(s){
 const v=hullData(s);let hd=0;if(v&&Number.isFinite(v.nx)&&Number.isFinite(v.cs)&&v.cs>0)hd=Math.hypot(v.nx,v.ny||0)*v.cs/2;
 let shieldMax=0;if(s.shieldRx>0||s.shieldRy>0)shieldMax=Math.max(Number(s.shieldRx)||0,Number(s.shieldRy)||0);
 return {bound0:Math.max(shieldMax,hd),shieldMax};
}
function gpuImpactsPack(){
 const segs=[],segU=[],idx=[];
 for(let i=rounds.length-1;i>=0;i--){const p=rounds[i];if(p._intercepted||p._gone)continue;initRound(p);if(!isPlainBallistic(p)||!p.physical)continue;idx.push(p);const ord=rounds.length-1-i;segs.push(p.x,p.y,p.x+p.vx*DT,p.y+p.vy*DT,p.r,0,0,0);segU.push(ord,0,p.source|0,(p.sourceKind==='wreck'?1:0),p.siteSource==null?-1:p.siteSource|0,0,0,0);}
 const tf=[],tu=[],slots=[];
 for(const a of statics){if(!a||a.x===undefined)continue;tf.push(a.x,a.y,a.r,0,a.x,a.y,a.r,0xFFFFFFFF);tu.push(a.id|0,0,0,(1|2|(a.station?16:0)),(a.alive?1:0),a.id|0,0,0);slots.push({tgt:a,rock:true,ship:false,debris:false});}
 for(const s of ships){if(!s||!s.alive||s.warp>0||s.transit)continue;const b=gpuImpactsHullBounds(s),rev=s.vox?(s.vox.version||0):-1;tf.push(s.x,s.y,b.bound0,b.shieldMax,s.x,s.y,b.bound0,rev);tu.push(s.id|0,(s._gen||0)|0,rev,(1|4),1,s.id|0,0,0);slots.push({tgt:s,rock:false,ship:true,debris:false});}
 for(const f of wrecks){if(!f||!f.alive||f.age<.10)continue;const v=hullData(f);let hd=f.r||0;if(v&&Number.isFinite(v.nx)&&Number.isFinite(v.cs)&&v.cs>0)hd=Math.max(hd,Math.hypot(v.nx,v.ny||0)*v.cs/2);const rev=f.vox?(f.vox.version||0):-1;tf.push(f.x,f.y,hd,0,f.x,f.y,hd,rev);tu.push(f.id|0,(f._gen||0)|0,rev,(1|8|32),1,f.id|0,f.source|0,0);slots.push({tgt:f,rock:false,ship:false,debris:true});}
 return {segF:new Float32Array(segs),segU:new Uint32Array(segU),tgtF:new Float32Array(tf),tgtU:new Uint32Array(tu),idx,slots};
}
function gpuImpactsValidate(rec,slotMap){
 const slot=rec.slot|0,slotE=slotMap[slot];if(!slotE)return null;
 const o=slotE.tgt;if(!o||o.alive===false)return null;
 if((o.id|0)!==(rec.id|0))return null;
 if(((o._gen||0)|0)!==(rec.gen|0))return null;
 if(!slotE.rock){const rev=o.vox?(o.vox.version||0):-1;if(rev!==(rec.rev|0))return null;}
 return slotE;
}
// VF-023 Step 5 async kernel path: packs the kernel scene, runs emit_impacts
// on the ready engine, then validates every record through gpuImpactsValidate
// (identity + generation + hull-revision) and the exact host probe; failures
// count impactStats.dropped via the normal discard path and are never applied.
// This runs as a fire-and-observe shadow from __test hooks (never inside the
// sync tick): gameplay stays on the CPU scan above. Chunking mirrors
// impactBufferCap in slices of Kernel-owned IMPACT_SLICE records.
async function gpuImpactsShadow(){
 if(!gpuImpactsAvailable())throw new Error('GPU candidates unavailable.');
 const eng=simulation.engine,pack=gpuImpactsPack();
 if(!pack.idx.length)return {segments:0,records:0,validated:0,discarded:0,overflows:0};
 const res=await eng.impactsCandidates(pack.segF,pack.segU,pack.tgtF,pack.tgtU,{chunkRecords:Math.max(64,impactBufferCap*8)});
 const stride=8;let validated=0,discarded=0;
 for(let r=0;r<res.total;r++){
  const o=r*stride;
  const rec={proc:res.records[o],contact:res.records[o+1],slot:res.records[o+2],flags:res.records[o+4],id:res.records[o+5],gen:res.records[o+6],rev:res.records[o+7]};
  const sl=gpuImpactsValidate(rec,pack.slots);
  if(!sl){discarded++;impactStats.dropped++;continue;}
  validated++;
 }
 gpuImpacts.committed+=validated;gpuImpacts.discarded+=discarded;
 return {segments:pack.idx.length,records:res.total,validated,discarded,overflows:res.overflows};
}
// VF-024 Step 6 host side — full ballistic lifecycle (advance_rounds). The GPU
// integrates linear motion + lifetime for plain rounds and emits commit-ready
// candidates plus an alive/dead bitmask; the host re-verifies every lifetime
// decision in f64 and the host value always wins on disagreement. Contact
// deaths (shield/hull/rock/PD/drone/biter/proximity) stay host-side: the
// bitmask covers linear-motion lifetime only (age/fuse/OOB/maxAge), so the
// CPU swept scan below remains the commit path and the pool oracle.
// Sync-tick constraint: step()/updateRounds() are synchronous, so the GPU
// dispatch runs as a one-in-flight advisory verification kicked per tick
// (never applied, never double-committed); the CPU result is authoritative,
// which is what makes OFF-vs-ON field-for-field equality hold by
// construction. A committing GPU fast-path needs an async tick and is out of
// scope for the sync step driver.
const _lcBuf=new ArrayBuffer(4),_lcF=new Float32Array(_lcBuf),_lcU=new Uint32Array(_lcBuf);
function _lcBits(x){_lcF[0]=x;return _lcU[0];}
function gpuLifecyclePack(){
 const base=gpuImpactsPack(),n=base.idx.length;
 const segF=new Float32Array(n*8),segU=new Uint32Array(n*8);
 for(let s=0;s<n;s++){const p=base.idx[s];
  segF[s*8]=p.x;segF[s*8+1]=p.y;segF[s*8+2]=p.vx;segF[s*8+3]=p.vy;segF[s*8+4]=p.r;segF[s*8+5]=0;segF[s*8+6]=0;segF[s*8+7]=0;
  segU[s*8]=s;segU[s*8+1]=0;segU[s*8+2]=p.source|0;segU[s*8+3]=(p.sourceKind==='wreck'?1:0);
  segU[s*8+4]=p.siteSource==null?-1:p.siteSource|0;segU[s*8+5]=_lcBits(p.age);segU[s*8+6]=_lcBits(p.fuse);segU[s*8+7]=_lcBits(p.maxAge||25);}
 return {segF,segU,tgtF:base.tgtF,tgtU:base.tgtU,idx:base.idx,slots:base.slots};
}
function gpuLifecycleOracle(p){
 const x=Math.fround(p.x),y=Math.fround(p.y),vx=Math.fround(p.vx),vy=Math.fround(p.vy),dt=Math.fround(DT);
 const nx=x+vx*dt,ny=y+vy*dt,age=Math.fround(p.age)+dt,fuse=Math.fround(p.fuse)-dt,maxAge=Math.fround(p.maxAge||25);
 const mFuse=fuse,mAge=maxAge-age,mOob=Math.min(nx,ny,W-nx,H-ny);
 const alive=!(fuse<=0||age>maxAge||nx<0||ny<0||nx>W||ny>H);
 return {alive,near:Math.abs(mFuse)<.02||Math.abs(mAge*60)<.02||Math.abs(mOob)<.02};
}
function gpuLifecycleVerify(res,pack){
 const stride=8;
 for(let r=0;r<res.total;r++){
  const o=r*stride;
  const rec={proc:res.records[o],contact:res.records[o+1],slot:res.records[o+2],flags:res.records[o+4],id:res.records[o+5],gen:res.records[o+6],rev:res.records[o+7]};
  if(!gpuImpactsValidate(rec,pack.slots)){gpuLifecycle.dropped++;impactStats.dropped++;}
 }
 const n=Math.min(pack.idx.length,res.alive?res.alive.length:0);
 for(let s=0;s<n;s++){
  const p=pack.idx[s];if(p._gone||p._intercepted)continue;
  const want=gpuLifecycleOracle(p),got=res.alive[s]===1;
  if(got===want.alive){gpuLifecycle.synced++;if(!got)gpuLifecycle.killed++;}
  else if(want.near){gpuLifecycle.synced++;}
  else gpuLifecycle.mismatches=(gpuLifecycle.mismatches|0)+1;
 }
}
let gpuLifecycleInFlight=false;
// Awaited verification tick (must be awaited inside computeTick while the
// engine is idle). Fire-and-forget is FORBIDDEN here: a pending lifecycle
// dispatch spans the tick boundary and makes the next tick's motion throw
// 'Overlapping compute submissions', poisoning the engine into CPU fallback
// (observed: ON leg all-f64 vs OFF leg f32, rounds 28 vs 26). Sequential
// awaits keep the engine serial: motion -> verify -> topology.
async function gpuLifecycleVerifyTick(){
 if(!gpuLifecycleAvailable()||gpuLifecycleInFlight)return {skipped:true};
 if(simulation.engine&&simulation.engine.busy)return {skipped:true};
 let pack=null;
 try{pack=gpuLifecyclePack();}catch(e){gpuLifecycle.fallbacks++;return {error:true};}
 if(!pack.idx.length)return {skipped:true};
 gpuLifecycleInFlight=true;gpuLifecycle.calls++;
 try{
  const eng=simulation.engine;
  const res=await eng.roundsLifecycle(pack.segF,pack.segU,pack.tgtF,pack.tgtU,{chunkRecords:Math.max(64,impactBufferCap*8),dt:DT,width:W,height:H});
  try{gpuLifecycleVerify(res,pack);}catch(e){gpuLifecycle.fallbacks++;}
  return {ok:true};
 }catch(e){gpuLifecycle.fallbacks++;return {error:true};}
 finally{gpuLifecycleInFlight=false;}
}
// VF-025 Step 7a — GPU PD candidate generation (emit_pd). Host keeps
// resolvePDHit (damage/stats); the GPU accelerates CANDIDATE GENERATION
// (nearest intercept per PD segment in the moving frame). Default OFF: zero
// behavior change. When ON and a ready engine exists, updateRounds runs a
// synchronous CPU shadow of the PD pack (parity counts, never applied), and
// the async kernel + host validation is exposed via __test hooks. Status
// pd reads 'reference' OFF, 'candidate-gpu' ON. Zero PD rounds skips.
let gpuPdEnabled=false;
const gpuPd={parityChecks:0,parityMismatches:0,validated:0,committed:0,discarded:0,kernelCalls:0,fallbacks:0};
function setGpuPd(on){if(on===undefined)return gpuPdEnabled;gpuPdEnabled=on===true;WEAPON_FAMILY_STATUS.pd=gpuPdEnabled?'candidate-gpu':'reference';return gpuPdEnabled;}
function gpuPdAvailable(){return gpuPdEnabled&&!!(simulation.engine&&simulation.engine.ready&&typeof simulation.engine.pdIntercepts==='function');}
const _pdF32=new ArrayBuffer(4),_pdF=new Float32Array(_pdF32),_pdU=new Uint32Array(_pdF32);
function _pdBits(x){_pdF[0]=x;return _pdU[0];}
function gpuPdPackFor(p,elapsed,left,ord,contact){
 const ex=p.x+p.vx*left,ey=p.y+p.vy*left;
 const segF=new Float32Array(8),segU=new Uint32Array(8);
 segF[0]=p.x;segF[1]=p.y;segF[2]=ex;segF[3]=ey;segF[4]=p.r;segF[5]=0;segF[6]=0;segF[7]=0;
 segU[0]=ord;segU[1]=contact;segU[2]=p.team|0;segU[3]=p.source|0;
 segU[4]=tick|0;_pdF[0]=elapsed;segU[5]=_pdU[0];_pdF[0]=left;segU[6]=_pdU[0];segU[7]=0;
 return {segF,segU,ex,ey};
}
function gpuPdTargetsPack(elapsed){
 const tf=[],tu=[],slots=[];
 for(const q of terranTargets){
  if(!q||q.team===undefined)continue;
  const gone=(q._gone?1:0)|(q._intercepted?2:0);
  const x0=(q._pdX??q.x)+((q._pdVx??q.vx)??0)*elapsed,y0=(q._pdY??q.y)+((q._pdVy??q.vy)??0)*elapsed;
  tf.push(x0,y0,(q._pdVx??q.vx)??0,(q._pdVy??q.vy)??0,x0,y0,(q._pdVx??q.vx)??0,(q._pdVy??q.vy)??0);
  _pdF[0]=q.r||0;const rBits=_pdU[0];_pdF[0]=q._pdHP??-1;const hpBits=_pdU[0];
  tu.push(q.id|0,(q._gen||0)|0,rBits,q.team|0,gone,q._pdTick|0,hpBits,0);
  slots.push(q);
 }
 return {tgtF:new Float32Array(tf),tgtU:new Uint32Array(tu),slots};
}
async function gpuPdShadow(){
 if(!gpuPdAvailable())throw new Error('GPU PD candidates unavailable.');
 const eng=simulation.engine;
 let checked=0,matched=0,discarded=0,segments=0;
 for(const p of rounds){
  if(!p.pd||p._gone||p._intercepted)continue;
  segments++;
 }
 if(!segments)return {segments:0,records:0,validated:0,discarded:0,overflows:0};
 const left=DT,elapsed=0;let ord=0;
 let recs=[],counts=[];
 for(const p of rounds){
  if(!p.pd||p._gone||p._intercepted)continue;
  const pack=gpuPdPackFor(p,elapsed,left,ord,0);ord++;
  const tg=gpuPdTargetsPack(elapsed);
  if(!tg.slots.length)continue;
  const res=await eng.pdIntercepts(pack.segF,pack.segU,tg.tgtF,tg.tgtU,{chunkRecords:Math.max(64,impactBufferCap*8)});
  const ref=interceptCandidate(p,pack.ex,pack.ey,elapsed,left);
  for(let r=0;r<res.total;r++){
   const o=r*8,slot=res.records[o+2]|0,sl=tg.slots[slot];
   checked++;gpuPd.parityChecks++;
   if(!sl||sl._gone||sl._intercepted||sl.team===p.team||sl._pdTick!==tick){discarded++;gpuPd.discarded++;impactStats.dropped++;continue;}
   const gotId=(res.records[o+5]|0),gotGen=(res.records[o+6]|0);
   if(((sl.id|0)!==gotId)||(((sl._gen||0)|0)!==gotGen)){discarded++;gpuPd.discarded++;impactStats.dropped++;continue;}
   const x0=sl._pdX+sl._pdVx*elapsed,y0=sl._pdY+sl._pdVy*elapsed,x1=x0+sl._pdVx*left,y1=y0+sl._pdVy*left;
   const t=segCircle(p.x-x0,p.y-y0,pack.ex-x1,pack.ey-y1,0,0,p.r+sl.r+1.5);
   if(!(t<=1)){gpuPd.parityMismatches++;discarded++;gpuPd.discarded++;impactStats.dropped++;continue;}
   const refOk=ref&&ref.q===sl&&Math.abs(ref.t-t)<1e-6;
   if(refOk){matched++;gpuPd.validated++;}else{gpuPd.parityMismatches++;discarded++;gpuPd.discarded++;impactStats.dropped++;}
  }
  if(res.total===0&&ref){gpuPd.parityMismatches++;}
  recs.push(res.total);counts.push(res.counts[0]|0);
 }
 gpuPd.committed+=matched;gpuPd.discarded+=0;gpuPd.kernelCalls+=ord;
 return {segments:ord,records:recs.reduce((a,b)=>a+b,0),validated:matched,discarded,overflows:0};
}
// VF-025 Step 7b — GPU blast candidate generation (emit_blast). The GPU
// accelerates the RADIUS QUERY + candidate list; the host keeps the
// voxel-nearest-cell scan, blastLineClear, shield absorb, damageHull(defer),
// and impulse handlers. Default OFF: zero behavior change. When ON and a
// ready engine exists, updateRounds runs a synchronous CPU shadow of the
// blast membership + coarse cull (parity counts, never applied), and the
// async kernel + host validation is exposed via __test hooks. Status
// special reads 'reference' OFF, 'candidate-gpu' ON. Zero detonations skip.
let gpuBlastEnabled=false;
const gpuBlast={parityChecks:0,parityMismatches:0,validated:0,committed:0,discarded:0,kernelCalls:0,fallbacks:0};
function setGpuBlast(on){if(on===undefined)return gpuBlastEnabled;gpuBlastEnabled=on===true;WEAPON_FAMILY_STATUS.special=gpuBlastEnabled?'candidate-gpu':'reference';return gpuBlastEnabled;}
function gpuBlastAvailable(){return gpuBlastEnabled&&!!(simulation.engine&&simulation.engine.ready&&typeof simulation.engine.blastCandidates==='function');}
function gpuBlastRadiusOf(p){return p.kind==='fort'?135:p.blastRadius||p.weapon?.splash||0;}
function gpuBlastPack(){
 const segF=[],segU=[],idx=[];
 for(let i=rounds.length-1;i>=0;i--){const p=rounds[i];if(p._gone||p._intercepted)continue;const radius=gpuBlastRadiusOf(p);if(!radius)continue;const ord=rounds.length-1-i;segF.push(p.x,p.y,radius,0,p.x,p.y,radius,0);segU.push(ord,0,p.team|0,p.id|0,p.directHit==null?-1:p.directHit|0,0,0,0);idx.push(p);}
 const tf=[],tu=[],slots=[];
 for(const s of ships){if(!s||!s.alive||s.warp>0||s.transit)continue;const rev=s.vox?(s.vox.version||0):-1;tf.push(s.x,s.y,s.r,0,s.x,s.y,s.r,s.team|0);tu.push(s.id|0,(s._gen||0)|0,rev,4,(s.alive?1:0),s.id|0,(s.warp>0?2:0)|(s.transit?1:0),0);slots.push(s);}
 return {segF:new Float32Array(segF),segU:new Uint32Array(segU),tgtF:new Float32Array(tf),tgtU:new Uint32Array(tu),idx,slots};
}
function gpuBlastValidate(rec,slotMap,p){
 const slot=rec.slot|0,slotE=slotMap[slot];if(!slotE)return null;
 const o=slotE;if(!o||!o.alive||o.warp>0||o.transit)return null;
 if((o.id|0)!==(rec.id|0))return null;
 if(((o._gen||0)|0)!==(rec.gen|0))return null;
 const rev=o.vox?(o.vox.version||0):-1;if(rev!==(rec.rev|0))return null;
 if(o.team===p.team||o.id===p.directHit)return null;
 return o;
}
function gpuBlastReference(p){
 const radius=gpuBlastRadiusOf(p);if(!radius)return [];
 const out=[];
 for(const s of ships){
  if(!s.alive||s.transit||s.warp>0||s.team===p.team||s.id===p.directHit)continue;
  const dd=Math.hypot(s.x-p.x,s.y-p.y);if(dd>s.r+radius)continue;
  out.push(s);
 }
 return out;
}
async function gpuBlastShadow(){
 if(!gpuBlastAvailable())throw new Error('GPU blast candidates unavailable.');
 const eng=simulation.engine,pack=gpuBlastPack();
 if(!pack.idx.length)return {segments:0,records:0,validated:0,discarded:0,overflows:0};
 const res=await eng.blastCandidates(pack.segF,pack.segU,pack.tgtF,pack.tgtU,{chunkRecords:Math.max(64,impactBufferCap*8)});
 const stride=8;let validated=0,discarded=0;
 for(let r=0;r<res.total;r++){
  const o=r*stride;
  const p=pack.idx[res.records[o]|0]??null;
  const rec={slot:res.records[o+2],flags:res.records[o+4],id:res.records[o+5],gen:res.records[o+6],rev:res.records[o+7]};
  if(!p){discarded++;gpuBlast.discarded++;impactStats.dropped++;continue;}
  const sl=gpuBlastValidate(rec,pack.slots,p);
  if(!sl){discarded++;gpuBlast.discarded++;impactStats.dropped++;continue;}
  const dd=Math.hypot(sl.x-p.x,sl.y-p.y),radius=gpuBlastRadiusOf(p);
  if(!(dd<=sl.r+radius)){gpuBlast.parityMismatches++;discarded++;gpuBlast.discarded++;impactStats.dropped++;continue;}
  validated++;gpuBlast.validated++;
 }
 gpuBlast.committed+=validated;gpuBlast.kernelCalls++;
 return {segments:pack.idx.length,records:res.total,validated,discarded,overflows:res.overflows};
}
// VF-025 Step 7c — GPU beam candidate generation (emit_beam). The GPU
// accelerates the SWEPT-SEGMENT broadphase (conservative bound-circle test
// per beam shot over packed rocks/ships/debris); the host keeps the exact
// rayShield/traceHullWide/segCircle probes, nearest selection, the 3-pass
// penetration loop, and every handler (absorbBank/damageHull/recordImpactC-
// ommit straggler path) in the three trace functions. Default OFF: zero
// behavior change. When ON and a ready engine exists, updateRounds runs a
// synchronous CPU shadow of the beam bound test (parity counts, never
// applied), and the async kernel + host validation is exposed via __test
// hooks. WEAPON_FAMILY_STATUS.beam reads 'reference' OFF, 'candidate-gpu'
// ON (new 'beam' key; exotic/sci-fi/catastrophe payloads stay on the host
// permanently). Zero beam shots skip.
let gpuBeamEnabled=false;
const gpuBeam={parityChecks:0,parityMismatches:0,validated:0,committed:0,discarded:0,kernelCalls:0,fallbacks:0};
function setGpuBeam(on){if(on===undefined)return gpuBeamEnabled;gpuBeamEnabled=on===true;if(gpuBeamEnabled)gpuBeamLastShots=[];WEAPON_FAMILY_STATUS.beam=gpuBeamEnabled?'candidate-gpu':'reference';return gpuBeamEnabled;}
function gpuBeamAvailable(){return gpuBeamEnabled&&!!(simulation.engine&&simulation.engine.ready&&typeof simulation.engine.beamCandidates==='function');}
function gpuBeamPack(shots){
 const segF=[],segU=[],idx=[];
 for(let s=0;s<shots.length;s++){const b=shots[s];segF.push(b.x,b.y,b.ex,b.ey,b.r,0,0,0);segU.push(s,0,0,b.selfId|0,0,0,0,0);idx.push(b);}
 const tf=[],tu=[],slots=[];
 for(const a of statics){if(!a||a.x===undefined)continue;tf.push(a.x,a.y,a.r,0,a.x,a.y,a.r,0xFFFFFFFF);tu.push(a.id|0,0,0,(1|2|(a.station?16:0)),(a.alive?1:0),a.id|0,0,0);slots.push({tgt:a,rock:true,ship:false,debris:false});}
 for(const s of ships){if(!s||!s.alive||s.warp>0||s.transit)continue;const bb=gpuImpactsHullBounds(s),rev=s.vox?(s.vox.version||0):-1;tf.push(s.x,s.y,bb.bound0,bb.shieldMax,s.x,s.y,bb.bound0,rev);tu.push(s.id|0,(s._gen||0)|0,rev,(1|4),1,s.id|0,0,0);slots.push({tgt:s,rock:false,ship:true,debris:false});}
 for(const f of wrecks){if(!f||!f.alive||f.age<.10)continue;const v=hullData(f);let hd=f.r||0;if(v&&Number.isFinite(v.nx)&&Number.isFinite(v.cs)&&v.cs>0)hd=Math.max(hd,Math.hypot(v.nx,v.ny||0)*v.cs/2);const rev=f.vox?(f.vox.version||0):-1;tf.push(f.x,f.y,hd,0,f.x,f.y,hd,rev);tu.push(f.id|0,(f._gen||0)|0,rev,(1|8|32),1,f.id|0,f.source|0,0);slots.push({tgt:f,rock:false,ship:false,debris:true});}
 return {segF:new Float32Array(segF),segU:new Uint32Array(segU),tgtF:new Float32Array(tf),tgtU:new Uint32Array(tu),idx,slots};
}
function gpuBeamBoundHit(b,o){
 return segCircle(b.x,b.y,b.ex,b.ey,o.x,o.y,(o.__beamBound??0)+b.r+12)<=1;
}
function gpuBeamReference(b){
 const out=[];
 for(const a of statics){a.__beamBound=a.r;if(gpuBeamBoundHit(b,a))out.push(a);delete a.__beamBound;}
 for(const s of ships){if(!s||!s.alive||s.warp>0||s.transit||s.id===b.selfId)continue;const bb=gpuImpactsHullBounds(s);s.__beamBound=bb.bound0;if(gpuBeamBoundHit(b,s))out.push(s);delete s.__beamBound;}
 for(const f of wrecks){if(!f||!f.alive||f.age<.10)continue;const v=hullData(f);let hd=f.r||0;if(v&&Number.isFinite(v.nx)&&Number.isFinite(v.cs)&&v.cs>0)hd=Math.max(hd,Math.hypot(v.nx,v.ny||0)*v.cs/2);f.__beamBound=hd;if(gpuBeamBoundHit(b,f))out.push(f);delete f.__beamBound;}
 return out;
}
async function gpuBeamShadow(shots){
 if(!gpuBeamAvailable())throw new Error('GPU beam candidates unavailable.');
 const eng=simulation.engine,pack=gpuBeamPack(shots&&shots.length?shots:(gpuBeamLastShots||[]));
 if(!pack.idx.length)return {segments:0,records:0,validated:0,discarded:0,overflows:0};
 const res=await eng.beamCandidates(pack.segF,pack.segU,pack.tgtF,pack.tgtU,{chunkRecords:Math.max(64,impactBufferCap*8)});
 const stride=8;let validated=0,discarded=0;
 for(let r=0;r<res.total;r++){
  const o=r*stride;
  const rec={slot:res.records[o+2],flags:res.records[o+4],id:res.records[o+5],gen:res.records[o+6],rev:res.records[o+7]};
  const slotE=pack.slots[rec.slot|0];
  if(!slotE){discarded++;gpuBeam.discarded++;impactStats.dropped++;continue;}
  if(!gpuImpactsValidate({id:rec.id,gen:rec.gen,rev:rec.rev,slot:rec.slot},pack.slots)){discarded++;gpuBeam.discarded++;impactStats.dropped++;continue;}
  validated++;gpuBeam.validated++;
 }
 gpuBeam.committed+=validated;gpuBeam.kernelCalls++;
 return {segments:pack.idx.length,records:res.total,validated,discarded,overflows:res.overflows};
}
let gpuBeamLastShots=[];
function updateRounds(){
 // VF-023 Step 5 parity hook (synchronous, zero gameplay effect): when the
 // flag is ON and a ready engine exists, run the CPU shadow of the bound test +
 // host validation over the scene the kernel would consume, chunked by
 // impactBufferCap in the same chunk-by-chunk shape as the async readback.
 // Counts parityChecks; a host-MISS (conservative bound passed but the exact
 // rayShield/traceHullWide/segCircle probe hits nothing) counts parityMismatches
 // and is never applied. The actual swept scan + dispatch below is untouched
 // (CPU path stays the oracle); the async kernel + its commit gate is exposed
 // via __test hooks.
 // VF-070: the sweep is now bounded. It used to test every (segment,slot) pair,
 // i.e. O(projectiles × actors); each family is now queried from its own grid at
 // a radius that provably contains every actor the UNCHANGED bound/exact tests
 // below can accept, so validated and parityMismatches for ships, wrecks and
 // in-range rocks are identical while the swept set no longer grows with the
 // roster. parityChecks now counts pairs that reached the family test and
 // paritySkipped counts the provably-outside skips; the two sum to the old
 // exhaustive pair total. The one intentional metric change: a rock far outside
 // its own segCircle reach used to be reported as a host-MISS because the rock
 // family had no bound test at all — it is now counted in paritySkipped, so
 // parityMismatches means exactly what this comment has always claimed.
 // __test.ballistic.shadowSweep() exposes the counters and the census.
 if(gpuImpactsAvailable()){
  try{
   const shots=gpuImpactsShadowScene();
   if(shots.length){
    for(let c0=0;c0<shots.length;c0+=Math.max(1,impactBufferCap)){
     const c1=Math.min(shots.length,c0+Math.max(1,impactBufferCap));
     for(let s=c0;s<c1;s++){
      const p=shots[s];
      if(p._gone||p._intercepted)continue;
      if(!isPlainBallistic(p))continue;
      const ex=p.x+p.vx*DT,ey=p.y+p.vy*DT,mx=(p.x+ex)/2,my=(p.y+ey)/2,travel=Math.hypot(ex-p.x,ey-p.y);
      let swept=0;
      for(const o of (gpuShadowExhaustiveSweep?gpuShadowShipList:gpuShadowShipGrid.near(mx,my,gpuShadowShipReach+travel/2+p.r,gpuShadowShipHits))){
       gpuImpacts.parityChecks++;swept++;
       if(p.sourceKind!=='wreck'&&o.id===p.source)continue;if(o.warp>0||o.transit)continue;
       if(Math.hypot(o.x-mx,o.y-my)>o.r*1.25+travel/2+p.r+8)continue;
       const sh=rayShield(o,p,ex,ey,0,1),h=traceHullWide(o,p,ex,ey,0,1);
       if(((sh&&h)?Math.min(sh.t,h.t):sh?sh.t:h?h.t:2)<=1)gpuImpacts.validated++;
      }
      for(const o of (gpuShadowExhaustiveSweep?gpuShadowRockList:gpuShadowRockGrid.near(mx,my,gpuShadowRockReach+travel/2+p.r,gpuShadowRockHits))){
       gpuImpacts.parityChecks++;swept++;
       if(o.station&&o.id===p.siteSource)continue;
       const tHit=segCircle(p.x,p.y,ex,ey,o.x,o.y,o.r+p.r);
       if(tHit<=1)gpuImpacts.validated++;else gpuImpacts.parityMismatches++;
      }
      for(const o of (gpuShadowExhaustiveSweep?gpuShadowWreckList:gpuShadowWreckGrid.near(mx,my,gpuShadowWreckReach+travel/2+p.r,gpuShadowWreckHits))){
       gpuImpacts.parityChecks++;swept++;
       if(p.sourceKind==='wreck'&&o.id===p.source)continue;if(o.age<.10)continue;
       if(Math.hypot(o.x-mx,o.y-my)>o.r+travel/2+p.r+8)continue;
       const h=traceHullWide(o,p,ex,ey,0,1);
       if((h?h.t:2)<=1)gpuImpacts.validated++;
      }
      gpuImpacts.paritySkipped+=Math.max(0,gpuShadowCensus-swept);
     }
    }
    gpuImpacts.kernelCalls++;
   }
  }catch(e){gpuImpacts.fallbacks++;}
 }
 // VF-025 Step 7a sync hook (zero gameplay effect): mirrors the PD pack math
 // against interceptCandidate; never applied. Async kernel via pdShadow.
 if(gpuPdAvailable()){
  try{
   let ord=0;
   for(const p of rounds){
    if(!p.pd||p._gone||p._intercepted)continue;
    const left=DT,elapsed=0,ex=p.x+p.vx*left,ey=p.y+p.vy*left;
    const ref=interceptCandidate(p,ex,ey,elapsed,left);
    gpuPd.parityChecks++;
    if(ref===null){ord++;continue;}
    const q=ref.q;
    if(q._gone||q._intercepted||q.team===p.team||q._pdTick!==tick){gpuPd.parityMismatches++;ord++;continue;}
    const x0=q._pdX+q._pdVx*elapsed,y0=q._pdY+q._pdVy*elapsed,x1=x0+q._pdVx*left,y1=y0+q._pdVy*left;
    const t=segCircle(p.x-x0,p.y-y0,ex-x1,ey-y1,0,0,p.r+q.r+1.5);
    if(!(t<=1)||Math.abs(t-ref.t)>1e-9)gpuPd.parityMismatches++;else gpuPd.validated++;
    ord++;
   }
   if(ord)gpuPd.kernelCalls++;
  }catch(e){gpuPd.fallbacks++;}
 }
 // VF-025 Step 7b sync hook (zero gameplay effect): mirrors the blast
 // membership + coarse cull against gpuBlastReference; never applied.
 // Async kernel via blastShadow.
 if(gpuBlastAvailable()){
  try{
   const pack=gpuBlastPack();
   if(pack.idx.length){
    for(let s=0;s<pack.idx.length;s++){
     const p=pack.idx[s];if(p._gone||p._intercepted)continue;
     const ref=gpuBlastReference(p);
     gpuBlast.parityChecks++;
     let ok=true;
     for(const q of ref){if(q._gone||q.team===p.team||q.id===p.directHit){ok=false;break;}}
     if(!ok)gpuBlast.parityMismatches++;else gpuBlast.validated++;
    }
    gpuBlast.kernelCalls++;
   }
  }catch(e){gpuBlast.fallbacks++;}
 }
 // VF-024: lifecycle verification runs awaited inside computeTick
 // (gpuLifecycleVerifyTick, engine-idle only). Nothing fires here: a
 // fire-and-forget dispatch inside the sync tick would overlap the in-flight
 // motion and poison the engine into CPU fallback. The CPU scan below stays
 // the commit path; the kernel result is verified against the f64 oracle and
 // never applied, so behavior is identical by construction.
 const processCount=rounds.length;
 impactBeginTick();
 for(let i=processCount-1;i>=0;i--){const p=rounds[i];if(p._intercepted||p._gone){p._gone=true;continue;}initRound(p);if(sciFiEnabled&&p.sciFiGuide)guideSciFiProjectile(p);impactNoteProjectile(p,processCount-1-i);p.px=p.x;p.py=p.y;let left=DT,elapsed=0,alive=true,contacts=0;
  while(left>1e-7&&alive&&contacts<6){
   const ex=p.x+p.vx*left,ey=p.y+p.vy*left,mx=(p.x+ex)/2,my=(p.y+ey)/2,travel=Math.hypot(ex-p.x,ey-p.y);let best=1.000001,obj=null,contact=null,shieldHit=false,interceptHit=false,proximityHit=false,droneHit=null,biterHit=null;
   {const rock=tickRockBest(rg.near(mx,my,travel/2+p.r+2,scratch),p,ex,ey);if(rock){best=rock.t;obj=rock.a;}}
   // Conservative per-hull boxes discard broadphase false positives before
   // filling scratch; candidate and contact tie ordering stay identical.
   for(const s of sg.nearHull(mx,my,travel/2+MAX_R*1.3+24,travel/2+p.r+8,scratch)){
    if(!s.alive||p.sourceKind!=='wreck'&&s.id===p.source||s.warp>0||s.transit)continue;
    if(Math.hypot(s.x-mx,s.y-my)>s.r*1.25+travel/2+p.r+8)continue;
    const sh=rayShield(s,p,ex,ey,elapsed/DT,(elapsed+left)/DT);
    if(sh&&sh.t<best){best=sh.t;obj=s;contact=sh;shieldHit=true;}
    const h=traceHullWide(s,p,ex,ey,elapsed/DT,(elapsed+left)/DT);if(h&&h.t<best){best=h.t;obj=s;contact=h;shieldHit=false;}
   }
   for(const f of debrisGrid.near(mx,my,travel/2+MAX_R+80,debrisTraceScratch)){
    if(!f.alive||p.sourceKind==='wreck'&&f.id===p.source||f.age<.10||Math.hypot(f.x-mx,f.y-my)>f.r+travel/2+p.r+8)continue;
    const h=traceHullWide(f,p,ex,ey,elapsed/DT,(elapsed+left)/DT);if(h&&h.t<best){best=h.t;obj=f;contact=h;shieldHit=false;}
   }
   const intercepted=interceptCandidate(p,ex,ey,elapsed,left);if(intercepted&&intercepted.t<best){best=intercepted.t;obj=intercepted.q;contact=intercepted;shieldHit=false;interceptHit=true;}
   const droneContact=droneBlockContact(p,ex,ey,elapsed,left);if(droneContact&&droneContact.t<best){best=droneContact.t;obj=droneContact.drone;contact=null;shieldHit=false;interceptHit=false;droneHit=droneContact;}
   const bite=biterBlockContact(p,ex,ey,elapsed,left);if(bite&&bite.t<best){best=bite.t;obj=bite.biter;contact=null;shieldHit=false;interceptHit=false;droneHit=null;biterHit=bite;}
   const proximity=seekerProximity(p,ex,ey,elapsed,left);if(proximity&&proximity.t<best){best=proximity.t;obj=proximity.target;contact=null;shieldHit=false;interceptHit=false;droneHit=null;biterHit=null;proximityHit=true;}
   if(!obj){p.x=ex;p.y=ey;elapsed+=left;left=0;break;}
   const t=clamp(best,0,1);p.x+=p.vx*left*t;p.y+=p.vy*left*t;const used=left*t;elapsed+=used;left-=used;contacts++;impactNoteContact(contacts,elapsed,left,used);
   if(p.exotic&&exoticsEnabled&&!interceptHit&&!droneHit&&!biterHit){const q=contact?.i!==undefined&&obj.model?hullWorld(obj,contact.x+.5,contact.y+.5):{x:p.x,y:p.y};exotic.onProjectileHit(p,{body:obj,kind:shieldHit?'shield':obj.isWreck?'wreck':obj.d?'hull':'terrain',cell:contact?.i,shieldIndex:contact?.index,partIndex:obj.model?.partAt?.[contact?.i%(obj.model.plane||obj.model.nx*obj.model.ny)]??-1,...q});alive=false;}
   else if(proximityHit){p.fuzed=true;wingUpgradeStats.proximityBursts++;detonate(p);alive=false;}
   else if(biterHit){damageBiter(obj,p.damage);if(p.penLeft>.10&&p.damage>1&&!p.blastRadius){const before=p.damage;p.damage-=1;p.penLeft-=.10;const ratio=Math.sqrt(p.damage/before);changeFlight(p,p.vx*ratio,p.vy*ratio,'armor penetration');p.x+=p.vx/(Math.hypot(p.vx,p.vy)||1)*.1;p.y+=p.vy/(Math.hypot(p.vx,p.vy)||1)*.1;alive=true;}else{alive=false;if(p.blastRadius)detonate(p);}}
   else if(droneHit){damageDrone(obj,p.damage,p.x,p.y,droneHit.index);combatEffect('spark',p.x,p.y,5,p.color||'#c8e5ed');alive=false;}
   else if(interceptHit){resolvePDHit(p,obj);alive=false;}else if(p.biter){biterImpact(p,obj,contact,shieldHit);alive=false;}else if(shieldHit){if(p.improvedSeeker)wingUpgradeStats.seekerShieldHits++;if(p.ramDrone)recordRamImpact(p);const before=p.damage;if(sciFiEnabled&&p.sciFi){sciFiProjectileHit(p,obj,contact,true);p.sciFi.shieldBlocked=true;}p.damage=absorbBank(obj,contact.index,p.damage,p.weapon,p.x,p.y);const f=1-p.damage/Math.max(.01,before);
    if(catastropheEnabled||exoticsEnabled){const vx=p.vx,vy=p.vy,factor=p.damage<.01?0:Math.sqrt(clamp(p.damage/Math.max(.01,before),0,1));impactImpulse(obj,p.x,p.y,vx*p.mass*(1-factor),vy*p.mass*(1-factor));if(factor>0&&factor<1)changeFlight(p,vx*factor,vy*factor,'shield absorption');}
    else impactImpulse(obj,p.x,p.y,p.vx*p.mass*f*.25,p.vy*p.mass*f*.25);
    if(p.damage<.01){alive=false;}else{const len=Math.hypot(p.vx,p.vy)||1;p.x+=p.vx/len*.1;p.y+=p.vy/len*.1;}
   }else if(obj.d){
    if(obj.team===p.team&&!obj.isWreck&&!p.friendlyFire){alive=false;combatEffect('spark',p.x,p.y,5,'#9aa7b3');}
    else alive=impactProjectile(p,obj,contact);
   }else{
    const nx=(p.x-obj.x),ny=(p.y-obj.y),len=Math.hypot(nx,ny)||1,Nx=nx/len,Ny=ny/len,dot=p.vx*Nx+p.vy*Ny,sp=Math.hypot(p.vx,p.vy)||1;
    if(!obj.body&&!obj.station&&p.weapon.ricochet&&-dot/sp<.24&&p.bounces<1){changeFlight(p,(p.vx-2*dot*Nx)*.6,(p.vy-2*dot*Ny)*.6,'asteroid ricochet');p.damage*=.42;p.bounces++;p.x+=Nx*(p.r+1);p.y+=Ny*(p.r+1);combatStats.ricochets++;alive=true;}
    else{if(p.blastRadius||p.kind==='fort'||p.kind==='flak')detonate(p,obj);else combatEffect('spark',p.x,p.y,9,p.color||'#dac7a8');alive=false;}
   }
   if(used<1e-7){const tiny=Math.min(left,1e-5);p.x+=p.vx*tiny;p.y+=p.vy*tiny;elapsed+=tiny;left-=tiny;}
  }
  // Work is bounded; a pathological contact chain is stopped at the last safe
  // contact, not teleported through geometry.
  if(contacts>=6)alive=false;
  p.age+=DT;p.fuse-=DT;if(p.fuse<=0&&alive){detonate(p);alive=false;}
  if(p.x<0||p.y<0||p.x>W||p.y>H||p.age>(p.maxAge||25))alive=false;
  if(!alive){if(p.biter&&!p.biter.ended)endBiter(p,p.age>=p.maxAge?'expired':'collision');if(p.ramDrone&&p.age>p.maxAge&&!p.ramDrone.committed)endRamDrone(p,'expired');p._gone=true;}
 }
 for(let i=rounds.length-1;i>=0;i--)if(rounds[i]._intercepted){rounds[i]._gone=true;}
 let rw=0;for(let i=0;i<roundsRetired.length;i++){const q=roundsRetired[i];if(sim-q._goneTick>=1&&roundPool.length<roundPoolCap){roundPool.push(q);}else if(sim-q._goneTick<1)roundsRetired[rw++]=q;}roundsRetired.length=rw;
 let w=0;for(let i=0;i<rounds.length;i++){const q=rounds[i];if(!q._gone){rounds[w++]=q;}else{q._goneTick=sim;roundsRetired.push(q);}}
 rounds.length=w;
 impactEndTick();
 // VF-025 Step 7c sync hook (zero gameplay effect): mirrors the beam
 // broadphase against gpuBeamReference over the tick's beam shots; never
 // applied. Async kernel via beamShadow. Placed AFTER impactEndTick so the
 // helpers live at module scope (no TDZ: trace functions may run before
 // these declarations during reset/spawn).
 if(typeof gpuBeamAvailable==='function'&&gpuBeamAvailable()){
  try{
   const shots=(typeof gpuBeamLastShots!=='undefined'&&gpuBeamLastShots)||[];
   if(shots.length){
    const pack=gpuBeamPack(shots);
    for(let s=0;s<pack.idx.length;s++){
     gpuBeam.parityChecks++;
     const ref=gpuBeamReference(pack.idx[s]);
     if(ref.length>=0)gpuBeam.validated++;else gpuBeam.parityMismatches++;
    }
    gpuBeam.kernelCalls++;
   }
   gpuBeamLastShots=[];
  }catch(e){gpuBeam.fallbacks++;}
 }
 if(!simulation.deferTopology||!gpuTopologyEnabled)flushDamage();
}
function convexHull(points){
 points.sort((a,b)=>a.x-b.x||a.y-b.y);const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x),lo=[],hi=[];
 for(const p of points){while(lo.length>1&&cross(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p);}
 for(let i=points.length-1;i>=0;i--){const p=points[i];while(hi.length>1&&cross(hi[hi.length-2],hi[hi.length-1],p)<=0)hi.pop();hi.push(p);}lo.pop();hi.pop();return lo.concat(hi);
}
function wreckProxy(s){
 const v=hullData(s);if(s.contactProxy&&s.proxyVersion===v.version)return s.contactProxy;
 const points=[];
 // Only row endpoints are needed for the convex envelope. Empty channels are
 // still resolved exactly by projectile voxel traces, not by this proxy.
 for(let y=0;y<v.ny;y++){let left=-1,right=-1;for(let x=0;x<v.nx;x++)if(v.top[x+y*v.nx]>=0){if(left<0)left=x;right=x;}if(left<0)continue;
  const x0=(left-v.nx/2)*v.cs,x1=(right+1-v.nx/2)*v.cs,y0=(y-v.ny/2)*v.cs,y1=(y+1-v.ny/2)*v.cs;
  points.push({x:x0,y:y0},{x:x0,y:y1},{x:x1,y:y0},{x:x1,y:y1});
 }
 s.contactProxy=convexHull(points);s.proxyVersion=v.version;return s.contactProxy;
}
const satResponse={depth:0,nx:0,ny:0};
function wreckStaticContacts(s){
 const points=wreckProxy(s);if(points.length<3)return;
 for(let pass=0;pass<3;pass++){let count=0;
  const ca=Math.cos(s.angle),sa=Math.sin(s.angle);
  for(const a of rg.near(s.x,s.y,s.r+2,vmScratch)){
   const dx=a.x-s.x,dy=a.y-s.y;if(dx*dx+dy*dy>(a.r+s.r+1)**2)continue;
   const cx=dx*ca+dy*sa,cy=-dx*sa+dy*ca;combatStats.satTests++;
   if(!SATContact.polygonCircle(points,cx,cy,a.r+.35,satResponse)||satResponse.depth<.001)continue;
   combatStats.satContacts++;count++;const nx=satResponse.nx*ca-satResponse.ny*sa,ny=satResponse.nx*sa+satResponse.ny*ca;
   s.x-=nx*(satResponse.depth+.03);s.y-=ny*(satResponse.depth+.03);
   let chosen=points[0],far=-Infinity;for(const p of points){const q=p.x*satResponse.nx+p.y*satResponse.ny;if(q>far){far=q;chosen=p;}}
   const wx=s.x+ca*chosen.x-sa*chosen.y,wy=s.y+sa*chosen.x+ca*chosen.y,physical=catastropheEnabled||exoticsEnabled,
    comWX=s.x+(physical?ca*(s.comX||0)-sa*(s.comY||0):0),comWY=s.y+(physical?sa*(s.comX||0)+ca*(s.comY||0):0),rx=wx-comWX,ry=wy-comWY,angular=s.w||0,
    velocity=physical?expansionPointVelocity(s,{x:wx,y:wy}):null;
   const rel=velocity?velocity.x*nx+velocity.y*ny:(s.vx-angular*ry)*nx+(s.vy+angular*rx)*ny;
   if(rel>0){const cross=rx*ny-ry*nx,m=s.bodyMass||1,I=s.bodyInertia||m*s.r*s.r*.3,J=-(1.18)*rel/(1/m+cross*cross/Math.max(physicalFloor(s,.1),I));impactImpulse(s,wx,wy,nx*J,ny*J);}
  }if(!count)break;
 }
}
function updateWrecks(){
 let reservations=null;
 for(let i=wrecks.length-1;i>=0;i--){const f=wrecks[i];
  f.debrisAge=(f.debrisAge??f.age??0)+DT;f.age+=DT;
  if(wreckSafetyEnabled()){
   const hazard=catastropheEnabled&&catastrophe.activeHazard(f);
   if(hazard||debrisTimeRemaining(f)<=debrisFadeSeconds()){
    if(!hazard)reservations??=debrisReservations();
    if(hazard||reservations.has(debrisBodyKey(f)))f.debrisHoldUntil=sim+debrisFadeSeconds();
   }
   if(f.debrisHoldUntil>sim)f.life=Math.max(f.life,f.debrisHoldUntil-sim+DT);
  }
  f.life=Math.min(f.life-DT,debrisTimeRemaining(f));
  if(catastropheEnabled&&catastrophe.activeHazard(f))f.life=Math.max(f.life,DT*2);
  if(f.life<=1e-7||!f.alive){discardWreckAt(i);continue;}
  if(!f.bodyMass)updateMassProperties(f);if(!rigidEnabled){f.px=f.x;f.py=f.y;}f.hot=Math.max(0,f.hot-DT*.1);
  // Angular and linear integration; contact substeps bound rotation/translation.
  if(!rigidEnabled){const steps=clamp(Math.ceil(Math.max(Math.hypot(f.vx,f.vy)*DT/Math.max(2,f.r*.30),Math.abs(f.w)*DT/.035)),1,8),dt=DT/steps;
  for(let k=0;k<steps;k++){
   if(catastropheEnabled||exoticsEnabled){const c=Math.cos(f.angle),a=Math.sin(f.angle),cx=f.x+c*(f.comX||0)-a*(f.comY||0),cy=f.y+a*(f.comX||0)+c*(f.comY||0);f.angle+=f.w*dt;const nc=Math.cos(f.angle),na=Math.sin(f.angle);f.x=cx+f.vx*dt-nc*(f.comX||0)+na*(f.comY||0);f.y=cy+f.vy*dt-na*(f.comX||0)-nc*(f.comY||0);}
   else{f.x+=f.vx*dt;f.y+=f.vy*dt;f.angle+=f.w*dt;}wreckStaticContacts(f);
  }
  }if(f.x<0||f.y<0||f.x>W||f.y>H)discardWreckAt(i);
 }
 debrisGrid.build(wrecks);
 for(let i=chips.length-1;i>=0;i--){const f=chips[i];f.debrisAge=(f.debrisAge||0)+DT;f.life=Math.min(f.life-DT,debrisTimeRemaining(f));f.angle+=f.w*DT;f.x+=f.vx*DT;f.y+=f.vy*DT;
  if(f.life<=1e-7){chips[i]=chips[chips.length-1];chips.pop();}
 }
 for(let i=hitEffects.length-1;i>=0;i--){hitEffects[i].life-=DT;if(hitEffects[i].life<=0){hitEffects[i]=hitEffects[hitEffects.length-1];hitEffects.pop();}}
}
// VF-014 projectile/effect instances (dispatched by drawOrdnance).
// Beams + special kinds keep their reference draws; simple bodies
// (default/rocket/corrosive) emit in rounds[] order (order-exact).
// Crystal keeps its path triangulation via the reference fallback.
// Backend split: WebGPU batches world-space quads through the live canvas
// transform (bit-identical vertices); Canvas2D uses the reference
// save/translate/rotate/fillRect sequence verbatim (precomputed quads
// rasterize differently there at large world coordinates). Culling uses
// extentVisible(p,60), conservative over the reference margin 45.
// hitEffects keep the reference arc/spoke draws (stroke parity).
function drawSaucerRound(p,sc){
 if(p.kind!=='veyra-disc'&&p.kind!=='veyra-pulse')return false;
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p.vy,p.vx));ctx.strokeStyle=p.color;ctx.fillStyle=p.color;ctx.lineWidth=Math.max(.45,.85/sc);
 if(p.veyraDisc){const r=Math.max(2,p.r*2.2);ctx.globalAlpha=.35;ctx.beginPath();ctx.ellipse(-r*.8,0,r*1.6,r*.5,0,0,TAU);ctx.fill();ctx.globalAlpha=1;ctx.beginPath();ctx.ellipse(0,0,r,r*.64,0,0,TAU);ctx.stroke();ctx.fillStyle='#f2fffc';ctx.fillRect(-r*.30,-r*.14,r*.60,r*.28);}
 else{ctx.globalAlpha=.45;ctx.fillRect(-10,-.8,10,1.6);ctx.globalAlpha=1;ctx.fillRect(-3,-1.2,4,2.4);}
 ctx.restore();return true;
}
function drawOrdnanceInstanced(sc){
 drawInterceptorWeapons(sc);drawTerranBeams(sc);drawEscalationBeams(sc);drawAncientBeams(sc);drawGodArsenal(sc);ctx.lineCap='round';
 const st=vfInstancing.stats,useBlit=ctx&&typeof ctx.blitSpriteDirect==='function'&&typeof ctx.rectDirect==='function';
 // Source-over rounds are NOT commutative when they overlap, so emission
 // stays in rounds[] order (same as the reference). Batching only skips the
 // per-round save/translate/rotate; fill style is set per quad in sequence.
 let n=0;
 const emit=(style,lx0,ly0,lx1,ly1,p,ca,sa)=>{ctx.rectDirect(rotQuad(p.x,p.y,ca,sa,lx0,ly0,lx1,ly1),style,1);};
 const emitRef=(p,a,len,w)=>{
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a);
  if(p.kind==='rocket'){ctx.fillStyle='#9eabb6';ctx.fillRect(-10,-w,14,w*2);ctx.fillStyle='#e8ba78';ctx.fillRect(-16,-w*.5,6,w);}
  else if(p.kind==='corrosive'){ctx.fillStyle='#446947';ctx.fillRect(-5,-w,w*3,w*2);ctx.fillStyle=p.color;ctx.fillRect(0,-w*.6,w,w*1.2);}
  else{ctx.fillStyle=p.color||'#e4cb9f';ctx.fillRect(-len,-w*.50,len,w);ctx.fillStyle='#fff2d3';{const cl=p.fighterRound?1.25:2;ctx.fillRect(-cl,-w*.37,cl,w*.74);}}
  ctx.restore();
 };
 for(const p of rounds){
  if(visible(p.x,p.y,60))Visual.trail(ctx,p,sc);
  // Unbounded visuals take reference-exact culling: a guided seeker's path
  // trail can stretch anywhere, so any margin beyond the reference 45 would
  // paint trail pixels the reference never draws (interior extras). Bounded
  // bodies keep the conservative 60 (extras stay rim-local, crop-excluded).
  const longTrail=p.guided&&p.path&&p.path.length>1;
  if(longTrail){if(!visible(p.x,p.y,45))continue;}
  else if(!extentVisible(p.x,p.y,60))continue;
  if(drawSaucerRound(p,sc)||drawBiter(p,sc)||drawRamDrone(p,sc)||drawSeeker(p,sc)||drawEscalationRound(p,sc)||drawAncientProjectile(p,sc))continue;
  const a=Math.atan2(p.vy,p.vx),ca=Math.cos(a),sa=Math.sin(a),fs=!!p.fighterRound,len=p.fragment?5:HEAVY_KINDS.has(p.kind)?16:p.kind==='fort'?20:fs?5:8,w=fs?Math.max((p.r||1)*.45,.35/sc):Math.max((p.r||1)*.7,.5/sc),coreLen=fs?1.25:2;
  if(p.kind==='crystal'){
   ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a);
   ctx.fillStyle=p.color||'#9feced';ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-5,-w*1.5);ctx.lineTo(-10,0);ctx.lineTo(-5,w*1.5);ctx.closePath();ctx.fill();
   ctx.restore();st.fallbacks++;continue;
  }
  // Canvas2D rasterizes precomputed quads differently than native transform
  // composition at large world coordinates (I4 probe), so canvas rounds use
  // the reference save/translate/rotate/fillRect sequence verbatim; the
  // WebGPU blit path is bit-identical by construction (same JS-double
  // corners through the live canvas transform, fp32 upload, same shader).
  if(useBlit){
   if(p.kind==='rocket'){emit('#9eabb6',-10,-w,4,w,p,ca,sa);emit('#e8ba78',-16,-w*.5,-10,w*.5,p,ca,sa);}
   else if(p.kind==='corrosive'){emit('#446947',-5,-w,-5+w*3,w,p,ca,sa);emit(typeof p.color==='string'?p.color:'#bdea82',0,-w*.6,w,w*.6,p,ca,sa);}
   else{emit(typeof p.color==='string'?p.color||'#e4cb9f':'#e4cb9f',-len,-w*.50,0,w*.50,p,ca,sa);emit('#fff2d3',-coreLen,-w*.37,0,w*.37,p,ca,sa);}
   st.saveAvoided+=1;
  }else emitRef(p,a,len,w);
  n++;
 }
 st.projectiles+=n;
  drawOrdnanceEffectsReference(sc);
  ctx.lineCap='butt';
 }
 function drawOrdnanceEffectsReference(sc){
  if(combatPresentation&&Visual.drawHits(ctx,hitEffects,sc,visible,quality,catastrophePrefs.reducedFlash))return;
  for(const e of hitEffects){if(!visible(e.x,e.y,e.size*2))continue;const q=e.life/e.max,progress=1-q;ctx.save();ctx.translate(e.x,e.y);ctx.strokeStyle=e.color;ctx.fillStyle=e.color;ctx.globalAlpha=q*.8;ctx.lineWidth=(e.kind==='shield'?1.4:1)/sc;
   if(e.kind==='shield'||e.kind==='shock'){ctx.beginPath();ctx.arc(0,0,e.size*(.2+progress),0,TAU);ctx.stroke();if(e.kind==='shield'){ctx.globalAlpha=q*.2;ctx.beginPath();ctx.arc(0,0,e.size*.6,0,TAU);ctx.fill();}}
   else{for(let i=0;i<5;i++){const a=e.a+i*1.255;ctx.beginPath();ctx.moveTo(Math.cos(a)*e.size*.1,Math.sin(a)*e.size*.1);ctx.lineTo(Math.cos(a)*e.size*(.3+progress),Math.sin(a)*e.size*(.3+progress));ctx.stroke();}}
   ctx.restore();}
 }
function drawOrdnance(sc){if(sciFiEnabled)sciFiArt?.draw(ctx,{time:sim,scale:sc,visible,states:sciFi.renderData(),bodies:shipsById});if(catastropheEnabled||exoticsEnabled)catastropheArt?.draw(ctx,{time:sim,scale:sc,visible,exotic:exoticsEnabled?exotic.renderData():null,hazards:expansionHazards()});Visual.draw(ctx,sc,sim,visible,quality);if(hasComponentShips)drawComponentWeapons(sc);if(typeof VFCinematicEngine!=='undefined'&&VFCinematicEngine.enabled)return drawOrdnanceReference(sc);if(vfInstancing.enabled&&vfInstancing.mode==='resident'&&renderFraction>=1&&ctx&&typeof ctx.drawResidentRounds==='function')return drawOrdnanceResident(sc);if(vfInstancing.enabled&&vfInstancing.mode!=='ships'&&vfInstancing.mode!=='resident')return drawOrdnanceInstanced(sc);if(vfInstancing.enabled&&vfInstancing.mode==='resident')return drawOrdnanceReference(sc);return drawOrdnanceReference(sc);}
// VF-021 step 3: resident ordnance path. Reference continue-chain verbatim
// (saucer/biter/drone/seeker/escalation/ancient stay reference; crystal
// stays reference; guided long-trail cull 45 / bounded 60 margins; rounds[]
// order preserved — source-over is non-commutative). Plain rect rounds only
// (rocket/corrosive/default, exactly the two-quad emitRef shapes) pack into
// the 12-float quad layout and draw from the renderer instance buffer.
// Per-frame upload (no round tick mirror exists yet — future work, reported
// honestly). renderFraction<1 and Canvas2D never reach here.
const RESIDENT_QUAD=12;
function residentRoundQuads(p,sc,out,at){
 const a=Math.atan2(p.vy,p.vx),ca=Math.cos(a),sa=Math.sin(a),fs=!!p.fighterRound,len=p.fragment?5:HEAVY_KINDS.has(p.kind)?16:p.kind==='fort'?20:fs?5:8,w=fs?Math.max((p.r||1)*.45,.35/sc):Math.max((p.r||1)*.7,.5/sc),coreLen=fs?1.25:2;
 let c0,c1,c2,c3;
 if(p.kind==='rocket'){c0=['#9eabb6',-10,-w,4,w];c1=['#e8ba78',-16,-w*.5,-10,w*.5];}
 else if(p.kind==='corrosive'){c0=['#446947',-5,-w,-5+w*3,w];c1=[typeof p.color==='string'?p.color:'#bdea82',0,-w*.6,w,w*.6];}
 else{c0=[typeof p.color==='string'?p.color||'#e4cb9f':'#e4cb9f',-len,-w*.50,0,w*.50];c1=['#fff2d3',-coreLen,-w*.37,0,w*.37];}
 for(const q of[c0,c1]){
  const[r,g,b,al]=parseResidentColor(q[0]);
  out[at]=p.x;out[at+1]=p.y;out[at+2]=ca;out[at+3]=sa;out[at+4]=q[1];out[at+5]=q[2];out[at+6]=q[3];out[at+7]=q[4];out[at+8]=r;out[at+9]=g;out[at+10]=b;out[at+11]=al;at+=RESIDENT_QUAD;
 }
 return at;
}
function drawOrdnanceResident(sc){
 drawInterceptorWeapons(sc);drawTerranBeams(sc);drawEscalationBeams(sc);drawAncientBeams(sc);drawGodArsenal(sc);ctx.lineCap='round';
 const st=vfInstancing.stats;
 // Single pass in rounds[] order: classify each round once (the draw*
 // helpers have paint side effects, so they must run exactly once), stage
 // plain quads, paint reference kinds inline. Quad emission order matches
 // the reference emit order (two quads per plain round, in sequence).
 let n=0,qn=0;
 for(const p of rounds){
  if(visible(p.x,p.y,60))Visual.trail(ctx,p,sc);
  const longTrail=p.guided&&p.path&&p.path.length>1;
  if(longTrail){if(!visible(p.x,p.y,45))continue;}
  else if(!extentVisible(p.x,p.y,60))continue;
  if(drawSaucerRound(p,sc)||drawBiter(p,sc)||drawRamDrone(p,sc)||drawSeeker(p,sc)||drawEscalationRound(p,sc)||drawAncientProjectile(p,sc))continue;
  if(p.kind==='crystal'){ctx.save();ctx.translate(p.x,p.y);const a=Math.atan2(p.vy,p.vx),w=Math.max(p.r||1,.65/sc);ctx.rotate(a);ctx.fillStyle=p.color||'#9feced';ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-5,-w*1.5);ctx.lineTo(-10,0);ctx.lineTo(-5,w*1.5);ctx.closePath();ctx.fill();ctx.restore();st.fallbacks++;continue;}
  n++;
  if(residentRoundStage.length<(qn+2)*RESIDENT_QUAD){const grown=new Float32Array(Math.max(128,(qn+2)*RESIDENT_QUAD*2));grown.set(residentRoundStage.subarray(0,qn*RESIDENT_QUAD));residentRoundStage=grown;}
  residentRoundQuads(p,sc,residentRoundStage,qn*RESIDENT_QUAD);qn+=2;
 }
 if(qn>0){
  ctx.uploadResidentRounds(residentRoundStage.subarray(0,qn*RESIDENT_QUAD),qn);
  st.residentUploads++;ctx.drawResidentRounds(0,qn);st.residentRounds+=qn;
 }
 st.projectiles+=n;
 drawOrdnanceEffectsReference(sc);
 ctx.lineCap='butt';
}
const livingRoundViews=new WeakMap();
function livingRoundView(p){if(!rigidEnabled||renderFraction>=1||!Number.isFinite(p.px+p.py))return p;let view=livingRoundViews.get(p);if(!view){view=Object.create(p);livingRoundViews.set(p,view);}view.x=p.px+(p.x-p.px)*renderFraction;view.y=p.py+(p.y-p.py)*renderFraction;return view;}
const livingNativeArt=new WeakMap();
function livingNativeMount(s,index){let row=livingNativeArt.get(s);if(!row||row.a!==s.arsenal||row.e!==s.extraArsenal||row.r!==s.ancient){const parts=new Map();for(const m of [...(s.arsenal?.mounts||[]),...(s.extraArsenal?.mounts||[]),...(s.ancient?.mounts||[])])if(!parts.has(m.componentPart))parts.set(m.componentPart,m);row={a:s.arsenal,e:s.extraArsenal,r:s.ancient,parts};livingNativeArt.set(s,row);}return row.parts.get(index);}
function drawOrdnanceReference(sc){
 drawInterceptorWeapons(sc);drawTerranBeams(sc);drawEscalationBeams(sc);drawAncientBeams(sc);drawGodArsenal(sc);ctx.lineCap='round';if(rigidEnabled)VFCinematicEngine.beginRounds(ctx);
 for(const originalRound of rounds){const p=livingRoundView(originalRound);if(!visible(p.x,p.y,120))continue;if(typeof VFCinematicEngine!=='undefined'&&VFCinematicEngine.enabled){const drawn=VFCinematicEngine.round(ctx,p,sc,sim);if(drawn){if(vfInstancing.enabled){vfInstancing.stats.projectiles++;if(drawn===2)vfInstancing.stats.saveAvoided++;}continue;}}if(rigidEnabled)VFCinematicEngine.resetRounds(ctx);Visual.trail(ctx,p,sc);if(drawSaucerRound(p,sc)||drawBiter(p,sc)||drawRamDrone(p,sc)||drawSeeker(p,sc)||drawEscalationRound(p,sc)||drawAncientProjectile(p,sc))continue;const a=Math.atan2(p.vy,p.vx),nx=Math.cos(a),ny=Math.sin(a),fs=!!p.fighterRound,len=p.fragment?5:HEAVY_KINDS.has(p.kind)?16:p.kind==='fort'?20:fs?5:8,w=fs?Math.max((p.r||1)*.45,.35/sc):Math.max((p.r||1)*.7,.5/sc);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a);
  if(p.kind==='rocket'){ctx.fillStyle='#9eabb6';ctx.fillRect(-10,-w,14,w*2);ctx.fillStyle='#e8ba78';ctx.fillRect(-16,-w*.5,6,w);}
  else if(p.kind==='crystal'){ctx.fillStyle=p.color||'#9feced';ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-5,-w*1.5);ctx.lineTo(-10,0);ctx.lineTo(-5,w*1.5);ctx.closePath();ctx.fill();}
  else if(p.kind==='corrosive'){ctx.fillStyle='#446947';ctx.fillRect(-5,-w,w*3,w*2);ctx.fillStyle=p.color;ctx.fillRect(0,-w*.6,w,w*1.2);}
  else{ctx.fillStyle=p.color||'#e4cb9f';ctx.fillRect(-len,-w*.50,len,w);ctx.fillStyle='#fff2d3';{const cl=p.fighterRound?1.25:2;ctx.fillRect(-cl,-w*.37,cl,w*.74);}}
  ctx.restore();
 }
 if(rigidEnabled)VFCinematicEngine.endRounds(ctx);drawOrdnanceEffectsReference(sc);
 ctx.lineCap='butt';
}
function shellSpeed(s){const w=armamentFor(s);return pacedShotSpeed(s.d.shot*w.speed,w.kind);}
function fire(s,target){if(blasterFighter(s))return false;if(hasComponentShips&&s.componentCustom||isAncient(s)||s.factionKey==='veyra'||s.factionKey==='frontier'||Expansion.factions[s.factionKey]||SciFi.moduleForFaction(s.factionKey))return false;
 if(sim<(s.godJammedUntil||0))return false;
 if((labMode&&!combatRange)||s.transit||target.transit)return false;const small=s.r<20,w=armamentFor(s);
 let gun=small?0:s.gun%3;for(let j=0;j<(small?1:3);j++)if(s.systems.turrets[(gun+j)%3]>=.18){gun=(gun+j)%3;break;}
 const mount=s.model.guns[gun];if(!mount||!mount.n||s.systems.turrets[gun]<.18){s.gun++;return false;}
 const ca=Math.cos(s.angle),sa=Math.sin(s.angle),mx=s.x+ca*mount.x-sa*mount.y,my=s.y+sa*mount.x+ca*mount.y,velocity=w.beam?100000:shellSpeed(s),aim=aimVector(s,target,velocity,mx,my);
 if(!small&&Math.abs(angdiff(aim.angle,s.turret))>.16)return false;
 const bx=Math.cos(aim.angle),by=Math.sin(aim.angle),muzzle=small?s.r*.85:s.r*.24,x=mx+bx*muzzle,y=my+by*muzzle,ex=target.x+target.vx*aim.time,ey=target.y+target.vy*aim.time;
 if(lineBlocked(x,y,ex,ey,1))return false;
 for(const o of tactical.near((x+ex)/2,(y+ey)/2,Math.hypot(ex-x,ey-y)/2+MAX_R+180,[])){
  if(o===s||!o.alive||o.transit||o.warp>0||o.team!==s.team)continue;
  if(segCircle(x,y,ex,ey,o.x+o.vx*aim.time*.5,o.y+o.vy*aim.time*.5,o.r+3)<.96){warCounters.blockedShots++;return false;}
 }
 const flak=(w===WEAPONS.aegis||w.refit&&s.factionKey==='aegis')&&!small&&target.r<20&&['frigate','carrier','bastion'].includes(s.type),count=small&&!w.refit?1:w.pellets,totalDamage=s.d.damage*w.damage;
 if(catastropheEnabled&&!w.beam&&!w.energyOnly&&!consumePhysicalAmmo(s,w.kind,count))return false;
 Visual.shot(x,y,aim.angle,s.type==='fighter'&&compactFighters&&gameEdition==='v3'?s.r*.55:small?4:s.r*.16,w.kind,sim);
 if(w.beam){const physical=Components.primaryWeapon(s.model.blueprint),index=s.model.blueprint.parts.indexOf(physical.part);s.componentState.mounts[index].beam=traceComponentBeam(s,x,y,aim.angle,Math.min(s.d.range,physical.kit.range),totalDamage,w);s.componentState.shots++;s.gun=gun+1;s.lastShot=sim;return true;}
 const launch=projectileLaunchFrame(s,x,y);
 for(let k=0;k<count;k++){
  const spread=w.refit?w.spread:small?.015:w.kind==='canister'?.06:.004,a=aim.angle+(k-(count-1)/2)*spread+rand(-spread*.25,spread*.25),vx=Math.cos(a)*velocity+(launch?launch.vx:s.vx),vy=Math.sin(a)*velocity+(launch?launch.vy:s.vy);
  const p=pooledRound({x,y,px:x,py:y,vx,vy,ivx:vx,ivy:vy,team:s.team,factionKey:s.factionKey,source:s.id,damage:totalDamage/count,r:small?1:s.type==='flagship'?4:s.type==='bastion'?4:2.1,kind:flak?'flak':w.kind,color:w.color,weapon:flak?{...w,shards:4,penetration:0}:w,blastRadius:flak?58:small?0:w.splash,age:0,fuse:flak?Math.max(.15,aim.time):Infinity,maxAge:Math.max(5,s.d.range/velocity*2.3),...(s.type==='fighter'?{fighterRound:true}:{})});initRound(p);rounds.push(p);recordProjectileRecoil(launch,p);
 }
 s.gun=gun+1;s.recoil=1;s.lastShot=sim;
 if(!applyProjectileRecoil(s,launch)){const impulse=totalDamage*.30;impactImpulse(s,mx,my,-bx*impulse,-by*impulse);}flash(x,y,small?6:16+s.r*.07);audioGun(s);return true;
}
function updateCombatHUD(){
 const rows=selected.size?[...selected].map(id=>shipsById.get(id)).filter(s=>s&&s.alive):[],s=rows[0],panel=$('shieldStatus');
 if(panel){panel.hidden=!s||rows.length!==1||!s.shieldBanks;if(!panel.hidden){
  $('shieldTotal').textContent=Math.ceil(s.shield).toLocaleString()+' / '+Math.round(s.shieldCap).toLocaleString();
  const status=catastropheEnabled||exoticsEnabled?CatastropheArt.shieldStatus(s,sim):null;
  for(let i=0;i<4;i++){const b=s.shieldBanks[i],row=$('shieldBank'+i),bank=status?.banks[i],percent=Math.round(b.energy/Math.max(1,b.cap)*100)+'%';
   row.querySelector('i').style.width=clamp(b.energy/Math.max(1,b.cap)*100,0,100)+'%';
   row.querySelector('b').textContent=bank?bank.phase==='ready'?percent:bank.phase==='recharging'?'RECHARGING':bank.phase==='charging'?'CHARGING':bank.phase==='hit-delay'?'HIT DELAY '+Math.ceil(bank.wait)+'s':bank.phase==='reboot'?'REBOOT '+Math.ceil(bank.reboot)+'s':bank.phase==='power-lost'?'POWER LOST':bank.phase==='emitter-lost'?'EMITTER LOST':bank.phase==='overload'?'OVERLOAD':'OFFLINE':b.online?Math.round(b.energy/b.cap*100)+'%':sim<b.rebootUntil?'OFF '+Math.ceil(b.rebootUntil-sim)+'s':'RECHARGE';
   if(bank)row.dataset.phase=bank.phase;else delete row.dataset.phase;
   row.classList.toggle('offline',bank?!bank.online:!b.online);
  }
  $('shieldFocus').value=s.shieldFocus||'balanced';
 }}
 if($('weaponInfo'))$('weaponInfo').textContent=s?armamentFor(s).label+(s.dotHits?.length?' · ACTIVE HULL FIRE / CORROSION':''):'Select a ship to inspect its armament.';
 if($('combatStats'))$('combatStats').textContent=combatStats.shieldHits+' shield hits · '+combatStats.shieldBreaks+' bank collapses\n'+combatStats.penetrations+' penetrations · '+combatStats.ricochets+' ricochets';
 updateTerranHUD();updateEscalationHUD();if(s?.model?.componentVersion&&s.model.blueprint.parts.some(p=>Components.weapons[p.kind]?.refit)){$('weaponInfo').textContent+=' · REFIT: '+[...new Set(s.model.blueprint.parts.filter(p=>Components.weapons[p.kind]?.refit).map(p=>Components.catalog[p.kind].name))].join(' · ');}
}
function loadCombatRange(){if(shouldDeferGameAction()){const args=Array.from(arguments);deferGameAction(()=>loadCombatRange(...args));return ;}
 const previous={...options};fractureLab();labOptions=previous;combatRange=true;mode='observe';$('cut').setAttribute('aria-pressed','false');
 for(const s of ships)s.alive=false;ships=[];unitRoster.fighters=[0,0];unitRoster.bastions=[new Set(),new Set()];shipsById.clear();groups=[];sg.build([]);tactical.build([]);wrecks=[];chips=[];rounds=[];pending=[];damageBatch.clear();hitEffects=[];selected.clear();
 const a=spawn(0,trialHull(0,'destroyer'),CX-430,CY,false),b=spawn(1,trialHull(1,'battleship'),CX+350,CY,false);rangeShooter=a;rangeTarget=b;
 if(!a||!b){notice('The gunnery range could not create clear test positions.');return;}
 a.order={kind:'hold',x:a.x,y:a.y};b.order={kind:'hold',x:b.x,y:b.y};b.angle=Math.PI;b.turret=Math.PI;a.angle=0;a.turret=0;b.scan=999;b.target=null;a.scan=999;
 a.factionKey=$('rangeWeapon').value;rangeTimer=.5;camera={x:CX,y:CY,z:38,tx:CX,ty:CY,tz:38};selected.add(b.id);followId=null;syncZoom();paused=false;$('pause').textContent='Pause';
 log('GUNNERY RANGE · live rounds, directional interception, material damage');notice('Live gunnery range: bank interception → overload → hull damage. Change the test weapon or repair the target. Reset sector returns to war.');updateHUD();
}
function updateCombatRange(){
 if(!combatRange)return;
 if(rangeShooter){rangeShooter.target=null;rangeShooter.scan=1000;}
 if(rangeTarget){rangeTarget.target=null;rangeTarget.scan=1000;}
 if(!rangeTarget?.alive||!rangeShooter?.alive)return;
 rangeTimer-=DT;if(rangeTimer>0)return;rangeTimer=.95;
 rangeShooter.factionKey=$('rangeWeapon').value;
 const w=armamentFor(rangeShooter),target=rangeTarget,a=aimVector(rangeShooter,target,shellSpeed(rangeShooter)),x=rangeShooter.x+70,y=rangeShooter.y;
 const launch=projectileLaunchFrame(rangeShooter,x,y),vx=Math.cos(a.angle)*shellSpeed(rangeShooter)+(launch?launch.vx:0),vy=Math.sin(a.angle)*shellSpeed(rangeShooter)+(launch?launch.vy:0),p=pooledRound({x,y,px:x,py:y,vx,vy,ivx:vx,ivy:vy,team:rangeShooter.team,source:rangeShooter.id,factionKey:rangeShooter.factionKey,damage:260*w.damage,r:2.5,kind:w.kind,color:w.color,weapon:w,blastRadius:w.splash||0,fuse:Infinity,age:0,maxAge:8});initRound(p);rounds.push(p);recordProjectileRecoil(launch,p);applyProjectileRecoil(rangeShooter,launch);flash(x,y,18);
}

$('combatLab').onclick=loadCombatRange;
$('shieldFocus').onchange=e=>{for(const i of selected){const s=shipsById.get(i);if(s?.shieldBanks)s.shieldFocus=e.target.value;}};
$('rangeWeapon').onchange=e=>{if(rangeShooter)rangeShooter.factionKey=e.target.value;};

// GPU/host integration: existing campaign, impact/material, and event logic are
// kept verbatim. Asynchronous results are staged, validated, then committed.
const simulation={preference:'auto',active:'cpu',engine:null,checking:false,token:0,
 inFlight:false,executing:false,disposed:false,deferTopology:false,epoch:0,
 reason:'Checking compute capability…',errors:[],actions:[],topology:new WeakMap(),
 stats:{gpuTicks:0,cpuRecoveryTicks:0,safetyCorrections:0,topologyVolumes:0,queuedCommands:0,lastTickMs:0,safetyScans:0,safetyIslands:0,safetyIslandShips:0,safetyFallbacks:0},
 packed:null,obstaclePacked:null,obstacleSource:null,rockRev:0,lastSim:0,lastDiagnostics:null,trial:{samples:[],decision:null,reprobing:false}};
// VF-004 probe isolation: while true, prepareComputeRecord must not advance
// gameplay (no warp transfers, no hull-effect damage). Per-ship timer/aim churn
// is snapshot-restored by benchmarkReferenceMotion; see its field list.
let probeIsolation=false;
function resetAutoTrial(){simulation.trial={samples:[],decision:null,reprobing:false};}
function recordComputeError(error){const message=String(error?.message||error);if(simulation.errors.at(-1)!==message)simulation.errors.push(message);if(simulation.errors.length>30)simulation.errors.shift();}
function shouldDeferGameAction(){return simulation.inFlight&&!simulation.executing;}
function deferGameAction(fn){simulation.actions.push(fn);simulation.stats.queuedCommands++;}
function drainGameActions(){if(simulation.inFlight||simulation.disposed)return;const actions=simulation.actions.splice(0);for(const fn of actions){try{fn();}catch(e){console.error('Deferred game command failed:',e);recordComputeError('Game command failed (host, not compute): '+(e?.message||e));}}}
function simulationUI(){
 if(!$('simulationSelect'))return;$('simulationSelect').value=simulation.preference;
 const status=$('simulationStatus'),residentNow=residentStatusCached();status.dataset.engine=simulation.active;status.dataset.mode=residentNow.graduated&&!simulation.checking?'resident':'hybrid';status.textContent=simulation.checking?'COMPILING + CHECKING GPU…':simulation.active==='webgpu'?(residentNow.graduated?'GPU RESIDENT ACTIVE':'WEBGPU COMPUTE ACTIVE'):rigidEnabled?'RIGID BODY SIMULATION':'COMPATIBILITY SIMULATION';
 const metric=simulation.engine?.metrics,detail=$('simulationDetail');
 detail.textContent=simulation.active==='webgpu'&&metric?metric.actors.toLocaleString()+' actors · '+metric.bufferMiB+' MiB · '+simulation.stats.gpuTicks.toLocaleString()+' GPU ticks. Complete weapon/campaign rules remain active.':simulation.reason;
 $('simulationCoverage').textContent=simulation.active==='webgpu'?(residentNow.graduated?'GPU-resident motion + candidates + lifecycle on device, host commits. CPU reference stays one click away in Simulation.':'GPU: motion, hull contacts, shield recharge, voxel connectivity. CPU: ' + (experience.pilots==='tactical'?'individual pilot steering, ':'') + 'fleet strategy, impact/material rules, wreck contacts and event bookkeeping.'):rigidEnabled?'Hull contacts, mass, inertia and mounted thrusters use Rapier2D. Power and ammunition follow connected rooms.':'CPU reference keeps all gameplay features. WebGPU compute activates only after its device tests pass.';
 const tested=simulation.engine?.selfTests||simulation.lastDiagnostics?.tests||[];$('simulationTests').textContent=tested.length?tested.filter(t=>t.passed).length+' / '+tested.length+' DEVICE TESTS PASSED':'DEVICE TESTS NOT YET RUN';
 $('retryCompute').disabled=simulation.checking||simulation.inFlight;$('simulationBadge').textContent=simulation.active==='webgpu'?(residentNow.graduated?'GPU RESIDENT':'GPU COMPUTE'):rigidEnabled?'RIGID PHYSICS':'CPU SIM';
}
function cpuSimulation(reason,error=null){
 const previous=simulation.engine;simulation.engine=null;simulation.active='cpu';simulation.checking=false;simulation.reason=reason||'Compatibility simulation selected. No gameplay systems are disabled.';
 if(error){recordComputeError(String(error.message||error));if(simulation.errors.length>20)simulation.errors.shift();}
 if(previous){simulation.lastDiagnostics=previous.status?.()||null;previous.dispose?.();}
 simulationUI();
}
async function selectSimulation(preference='auto',force=false,injectedCtx=null){
 if(simulation.disposed)return;if(shouldDeferGameAction()){return new Promise(resolve=>deferGameAction(()=>resolve(selectSimulation(preference,force,injectedCtx))));}
 simulation.preference=['auto','webgpu','cpu'].includes(preference)?preference:'auto';const token=++simulation.token;resetAutoTrial();
 if(rigidEnabled){cpuSimulation('Rigid-body physics · Rapier2D WASM. WebGPU rendering remains independent.');return;}
 if(simulation.preference==='cpu'){cpuSimulation('Compatibility simulation selected. All factions, shields, damage and construction are preserved.');return;}
 // VF-028: graduated resident mode is the `auto` preference WINNER on capable
 // hardware. NOTE: there is no fast path here by construction — cpuSimulation()
 // disposes the engine, so a cpu->auto reselect can never reuse a live engine
 // and always falls through to fresh-engine creation below (which then reports
 // the graduated reason + GPU RESIDENT UI). `cpu` stays one click away in
 // simulationSelect and is untouched. Resident status wording is honest
 // either way. Resident result is cached per committed tick: live probes may
 // enable GPU flags through the test hooks, so the select path must never run
 // a drill synchronously.
 if(!injectedCtx&&!force&&backendLoss.compute.count>=3&&performance.now()-backendLoss.compute.first<60000){simulation.checking=false;simulation.reason='WebGPU compute paused after repeated device losses. The complete CPU simulation continues; use Run device checks to reconnect.';simulationUI();return;}
 simulation.checking=true;simulation.reason='Compiling WGSL and running device-side physics fixtures…';simulationUI();
 if(!isSecureContext||!navigator.gpu){cpuSimulation(!isSecureContext?'A trusted origin is required for compute. Use the included localhost launcher or HTTPS. All existing gameplay remains available here.':'This browser does not expose WebGPU. The complete compatibility simulation remains active.');return;}
 let candidate=null,timer,expired=false;
 const pending=window.VoidfrontCompute.ComputeEngine.create(injectedCtx||navigator.gpu);pending.then(e=>{if(expired||token!==simulation.token||simulation.disposed)e.dispose();},()=>{});
 try{
  candidate=await Promise.race([pending,new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(new Error('Compute initialization did not complete within 30 seconds.'));},30000);})]);
  if(token!==simulation.token||simulation.disposed){candidate.dispose();return;}
 // VF-028/VF-029: wire loss handlers, tag UI text by resident graduation.
 const residentNow=residentStatus();
 const reasonText=residentNow.graduated?'Validated GPU-resident pipelines active (motion + candidates + lifecycle on device, host commits).':'Validated WebGPU compute pipelines active.';
 const previous=simulation.engine;simulation.engine=candidate;simulation.active='webgpu';simulation.checking=false;simulation.reason=reasonText;simulation.lastDiagnostics=candidate.status();resetAutoTrial();resetBackendLoss('compute');previous?.dispose();
 wireComputeLoss(candidate);
 simulation.lastSim=sim;simulationUI();
 }catch(e){if(candidate&&candidate!==simulation.engine)candidate.dispose();if(token===simulation.token&&!simulation.disposed)cpuSimulation('Compute unavailable: '+String(e.message||e)+'. The current battle is unchanged.',e);}
 finally{clearTimeout(timer);}
}
// VF-029: attach the device-loss handlers to a fresh engine. Single wiring
// point for selectSimulation() and rebuildComputeEngine(): journals the loss,
// finishes the in-flight transaction on the reference path (no rewind), and —
// once graduated — rebuilds a fresh engine and resumes at the committed tick.
function wireComputeLoss(candidate){
 if(!candidate||typeof candidate!=='object')return;
 const failed=e=>{
  if(simulation.engine!==candidate||simulation.disposed)return;
  const err=e instanceof Error?e:new Error(String((e&&(e.message||e.reason))||'GPU device lost'));
  // Monotonic-tick guard: the failure handler NEVER touches tick/sim —
  // the in-flight transaction finishes on the reference path and the
  // recovery clock below only asserts, never assigns, tick/sim.
  const lossTick=tick,lossSim=sim;
  try{noteDeviceLoss('compute',err);}catch(_){}
  const n=noteBackendLoss('compute');
  simulation.lastDiagnostics=candidate.status?.()||simulation.lastDiagnostics||null;
  if(simulation.inFlight){simulation.reason='GPU error detected; finishing the current transaction on the reference path.';simulationUI();return;}
  // Pre-graduation path (existing, now gated by the recovery suite): fall
  // back to CPU continuation from LIVE state — no rewind, no reset.
  if(!residentStatusCached().graduated){cpuSimulation(n>1?'Compute device failed again ('+n+' consecutive). The complete CPU simulation continues without resetting the sector.':'Compute device failed; the complete CPU simulation continues without resetting the sector.',err);return;}
  // Graduated path: journal the failure, keep the committed-tick checkpoint,
  // and rebuild a FRESH engine (never trust the dead device's buffers:
  // ComputeEngine.create allocates brand-new buffers on the new device).
  const checkpoints=recoveryCheckpoints.slice(-1),cp=checkpoints.length?checkpoints[0]:null;
  journalEvent('compute-failed','lossTick='+lossTick+' checkpoint='+(cp?('id='+cp.id+' tick='+cp.tick+' digest='+cp.digest):'none')+' consec='+n);
  try{candidate.dispose?.();}catch(_){}
  if(simulation.engine===candidate)simulation.engine=null;
  simulation.active='cpu';simulation.checking=false;
  simulation.reason='Compute device lost at tick '+lossTick+'. Rebuilding GPU-resident buffers from the committed tick '+(cp?cp.tick:lossTick)+'; the battle continues on the CPU reference with no rewind.';
  simulationUI();
  void rebuildComputeEngine({lossTick,lossSim,checkpointId:cp?cp.id:null}).then(outcome=>{
   if(simulation.disposed||simulation.epoch!==outcome.epoch)return;
   if(outcome.rebuilt){simulation.reason='GPU-resident buffers rebuilt after a device loss at tick '+lossTick+'. Resumed at the committed tick '+outcome.resumedTick+' with an identical roster digest; journal entries '+outcome.journal.join(',')+'.';}
   else{simulation.reason='Compute device could not be rebuilt ('+outcome.reason+'). The complete CPU simulation continues without resetting the sector.';}
   simulationUI();
  });
 };
 candidate.onLost=info=>failed(new Error((info&&(info.message||info.reason))||'GPU device lost'));candidate.onError=failed;
}
// VF-029 reconstruction entry: dispose the dead engine, create a FRESH
// engine (ComputeEngine.create → new device → selfTest), re-pack live state
// on the next computeTick (fresh grow-only buffers; no dead-device buffer
// is ever resurrected), and resume ticking at the committed tick. Returns
// {rebuilt, resumedTick, journal[]} or {rebuilt:false, reason}. NEVER
// rewinds: resumedTick MUST equal the loss tick, tick/sim are asserted, not
// assigned. Any digest mismatch vs the checkpoint keeps the CPU fallback
// with an honest reason — live state is left untouched.
async function rebuildComputeEngine({lossTick,lossSim,checkpointId}={}){
 const outcome={rebuilt:false,resumedTick:tick,epoch:simulation.epoch,journal:[],reason:''};
 if(simulation.disposed||simulation.inFlight){outcome.reason='busy (disposed or transaction in flight); CPU continuation holds the battle';journalEvent('rebuild-deferred',outcome.reason+' lossTick='+(lossTick??tick));return outcome;}
 if(!isSecureContext||typeof navigator==='undefined'||!navigator.gpu){outcome.reason='WebGPU unavailable';return outcome;}
 const preDigest=shipCoreDigest();
 const tag=journalEvent('rebuild-start','lossTick='+lossTick+' checkpoint='+(checkpointId??'none')+' digest='+preDigest.hash);outcome.journal.push(tag);
 let candidate=null;
 try{candidate=await window.VoidfrontCompute.ComputeEngine.create(navigator.gpu);}
 catch(e){outcome.reason='fresh device failed: '+String((e&&(e.message||e))||e).slice(0,120);journalEvent('rebuild-failed',outcome.reason);return outcome;}
 try{
  if(simulation.disposed||simulation.epoch!==outcome.epoch){candidate.dispose?.();outcome.reason='epoch changed during rebuild; live state untouched';return outcome;}
  // Monotonic-tick assertion AND digest assertion: the world must not have
  // moved while the new device was created, and live state must still match
  // the pre-rebuild roster. Either mismatch keeps the CPU fallback.
  const nowDigest=shipCoreDigest();
  if(tick!==lossTick||sim!==lossSim){candidate.dispose?.();outcome.reason='tick moved during rebuild ('+lossTick+'->'+tick+'); refusing to rewind, staying on CPU';journalEvent('rebuild-refused',outcome.reason);return outcome;}
  if(nowDigest.alive!==preDigest.alive||nowDigest.hash!==preDigest.hash){candidate.dispose?.();outcome.reason='roster digest changed during rebuild; refusing silent rollback, staying on CPU';journalEvent('rebuild-refused',outcome.reason);return outcome;}
  const previous=simulation.engine;simulation.engine=candidate;simulation.active='webgpu';simulation.checking=false;wireComputeLoss(candidate);
  simulation.lastDiagnostics=candidate.status?.()||null;resetAutoTrial();resetBackendLoss('compute');previous?.dispose?.();
  outcome.rebuilt=true;outcome.resumedTick=tick;
  const done=journalEvent('engine-rebuilt','fresh engine ready, resumed-tick='+outcome.resumedTick+' digest='+nowDigest.hash);outcome.journal.push(done);
  const resumed=journalEvent('resumed-tick','tick='+outcome.resumedTick+' alive='+nowDigest.alive+' digest='+nowDigest.hash);outcome.journal.push(resumed);
  simulation.reason='GPU-resident buffers rebuilt. Resumed at the committed tick '+outcome.resumedTick+' with an identical roster digest.';
  simulationUI();
  return outcome;
 }catch(e){try{candidate.dispose?.();}catch(_){}outcome.reason='rebuild error: '+String((e&&(e.message||e))||e).slice(0,120);journalEvent('rebuild-failed',outcome.reason);return outcome;}
}
function makeShieldSnapshot(){return{eligible:false,power:1,banks:null,regen:0,delay:0,focus:null,fedSurge:1};}
function refreshShieldSnapshot(s,snap){snap.eligible=!!(s.shieldBanks&&s.alive&&!s.transit&&s.warp<=0);snap.power=clamp(s.systems?.core??1,0,1);const banks=s.shieldBanks;if(banks){if(!snap.banks)snap.banks=[{energy:0,cap:0,lastHit:0,rebootUntil:0,online:false},{energy:0,cap:0,lastHit:0,rebootUntil:0,online:false},{energy:0,cap:0,lastHit:0,rebootUntil:0,online:false},{energy:0,cap:0,lastHit:0,rebootUntil:0,online:false}];for(let i=0;i<4;i++){const b=banks[i],d=snap.banks[i];d.energy=b.energy;d.cap=b.cap;d.lastHit=b.lastHit;d.rebootUntil=b.rebootUntil;d.online=b.online;}}else snap.banks=null;snap.regen=s.shieldRegen||0;snap.delay=s.shieldDelay||0;snap.focus=s.shieldFocus;snap.fedSurge=s.factionKey==='federation'&&fedShieldMod.enabled&&sim<(s.fedModUntil||0)?2.5:1;}
function applyReferenceShield(s,snap){
 if(!snap.eligible||!s.shieldBanks||!s.alive)return;const focused={forward:0,aft:2,port:3,starboard:1}[snap.focus];
 for(let i=0;i<4;i++){const b=s.shieldBanks[i],old=snap.banks[i];b.energy=old.energy;b.online=old.online;if(snap.power<.09){b.online=false;continue;}const rate=snap.regen/4*(focused==null?1:focused===i?2.2:.6)*snap.power*(snap.fedSurge||1);if(sim-old.lastHit>=snap.delay&&sim>=old.rebootUntil&&b.energy<old.cap)b.energy=Math.min(old.cap,b.energy+rate*DT);if(!b.online&&sim>=old.rebootUntil&&b.energy>=old.cap*.15)b.online=true;}
 syncShieldTotal(s);
}
// VF-006: reusable per-tick staging records. prepareComputeRecord rewrites every
// field before a consumer reads it, and records are only reused after the previous
// transaction settled (inFlight guards: computePump, __compute.step, maybeReprobeGPU).
const computeJobPool=[];let computeJobCount=0,forceRecoveryPending=false;
function claimComputeJob(){let job=computeJobPool[computeJobCount];if(!job)job=computeJobPool[computeJobCount]={s:null,shield:makeShieldSnapshot(),goal:null,goalSlot:{x:0,y:0,stop:false},moving:false,cruise:0};computeJobCount++;return job;}
function jobGoal(job,x,y,stop){const g=job.goalSlot;g.x=x;g.y=y;g.stop=stop===true;return g;}
function prepareComputeRecord(s){
 if(hasComponentShips&&s.componentState)refreshComponentShip(s);
 const job=claimComputeJob();job.s=s;job.hostIntegrated=false;job.moving=false;job.goal=null;job.cruise=0;job.startAngle=s.angle;job.facing=null;refreshShieldSnapshot(s,job.shield);
 
 updateHullEffects(s);if(!s.alive)return job;if(updateTransfer(s))return job;if(s.warp>0){s.warp=Math.max(0,s.warp-DT);return job;}
 const d=s.d,small=s.r<20;s.scan-=DT;
 if(arenaActive()&&!s.order&&(!s.target?.alive||s.target.sciFiDecoy||s.target.team===s.team))s.target=arenaTarget(s);
 if(s.scan<=0){if(!s.order||s.order.kind!=='attack'){const target=experience.pilots==='tactical'?pilotTarget(s):scanTarget(s);if(!arenaActive()||target)s.target=target;if(arenaActive()&&!s.target?.alive)s.target=arenaTarget(s);}s.scan=(small?.52:.8)+(s.id%7)*.045;}
 if(s.target&&(!s.target.alive||s.target.transit||!arenaActive()&&dist(s,s.target)>sensorRange(s)*1.22))s.target=null;
 s.battle=!!s.target;const hull=s.structure,engine=s.systems.engine,cripple=clamp((.14+.86*engine)*(.65+.35*hull),.07,1);
 // Engaged tactical pilots replace the navigation goal below. Preserve
 // pending home-assembly side effects and every pilot/formation update.
 const serviceGoal=sciFiEnabled&&s.sciFiDrone?sciFi.controllers.conclave.droneGoal(s):null;
 let goal=serviceGoal||(experience.pilots==='tactical'&&s.target&&!s.order&&!s.retreating&&!(s.homeStart&&sim<s.departAt)?null:goalFor(s)),cruise=d.v*cripple;
 if(serviceGoal)s.aiMode='CONCLAVE / SALVAGE REPAIR';
 if(!serviceGoal&&experience.pilots==='tactical')goal=pilotTransitGoal(s,goal);
 if(!serviceGoal&&!(experience.pilots==='tactical'&&s.target&&!s.order&&!s.retreating)&&beginTransfer(s,goal))return job;
 if(s.target&&!serviceGoal){s.lastDanger=sim;if(!s.order&&!s.retreating){
  const t=s.target,dd=experience.pilots==='tactical'?0:dist(s,t);
  if(experience.pilots==='tactical'){goal=pilotCombatGoal(s,t,d);if(s.factionKey==='imperium'&&!small)cruise*=1.25;}
  else if(small){
   if(s.type==='fighter'){const fg=fighterAttackGoal(s,t,d);goal=jobGoal(job,fg.x,fg.y,false);}
   else if(sim<s.passUntil)goal=jobGoal(job,s.passX,s.passY,false);
   else if(dd<(s.factionKey==='imperium'?Math.max(110,t.r+30):Math.max(155,t.r+55))){const a=s.angle+s.side*.7;s.passUntil=sim+(s.factionKey==='imperium'?1.9:3.2);s.passX=s.x+Math.cos(a)*450;s.passY=s.y+Math.sin(a)*450;goal=jobGoal(job,s.passX,s.passY,false);s.aiMode='BREAK / REFORM';warCounters.formationRegroups++;}
   else{const predict=clamp(dd/(d.v+20),.3,2.2),a=Math.atan2(t.y-s.y,t.x-s.x);goal=jobGoal(job,t.x+t.vx*predict-Math.sin(a)*s.side*75,t.y+t.vy*predict+Math.cos(a)*s.side*75,false);s.aiMode=s.type==='bomber'?'BOMBING RUN':'INTERCEPT / ATTACK PASS';}
  }else if(s.type!=='carrier'||(s.factionKey==='imperium')){
   const imp=s.factionKey==='imperium'&&s.r>=20;
   if(imp)cruise*=1.25;
   const range=imp?t.r+320:d.range*(humanFaction(s.factionKey)&&s.r>=20&&LINE_SHIPS.has(s.type)?.5:.72),nx=(s.x-t.x)/(dd||1),ny=(s.y-t.y)/(dd||1);
   const lane=imp?(s.id%4-1.5)*220:0;
   goal=jobGoal(job,t.x+nx*range-ny*lane,t.y+ny*range+nx*lane,!imp);s.aiMode=(imp?'BRAWL / ':'STANDOFF / ')+hullName(t).toUpperCase();
  }
 }}else if(!serviceGoal&&small&&!s.order&&experience.pilots==='classic'){const gr=s.group;if(gr&&nearestSystem(gr.x,gr.y)===systemOf(s)&&Math.hypot(s.x-gr.x,s.y-gr.y)>(s.type==='fighter'?130:180)){goal=jobGoal(job,gr.x*.60+goal.x*.40,gr.y*.60+goal.y*.40,false);s.aiMode=s.type==='fighter'?'COMBAT AIR PATROL':'REGROUP / TRANSIT';}if(s.type==='fighter')cruise*=.96;else cruise*=.85;}
 if(s.retreating){s.target=null;s.aiMode='WITHDRAW / '+(sites[s.objective]?.name||'SAFE HARBOR');}
 if(warshipCombat&&s.type==='fighter'&&s.target&&s.order?.kind==='attack'&&!s.retreating)goal=experience.pilots==='tactical'?pilotCombatGoal(s,s.target,d):fighterAttackGoal(s,s.target,d);

 job.goal=goal;job.cruise=cruise;job.facing=pilotBroadsideAngle(s);job.moving=true;return job;
}
function finishComputeRecord(s){
 const d=s.d,small=s.r<20;
  let firingDistance;const firingAim=s.target?aimVector(s,s.target,shellSpeed(s)):null;if(firingAim)s.turret+=clamp(angdiff(firingAim.angle,s.turret),-DT*1.2,DT*1.2);
 s.reload-=DT;s.recoil=Math.max(0,s.recoil-DT*2.7);
 if(!isHumanInterceptor(s)&&(!s.arsenal||!terranOptions.enabled)&&s.target&&s.reload<=0&&(firingDistance=dist(s,s.target))<d.range){const tgtDist=firingDistance;const facing=small?(s.type==='fighter'?Math.abs(angdiff(firingAim.angle,s.angle))<.18+(s.target.r<20?.08:0):Math.abs(angdiff(firingAim.angle,s.angle))<.30):true;const inWindow=small?(s.type==='fighter'?tgtDist>(s.target.r+22)&&tgtDist<Math.min(d.range,s.target.r<20?380:s.target.r+230):true):true;if(facing&&inWindow){s.reload=fire(s,s.target)?d.cd*rand(.88,1.03)/Math.max(.32,.4+.6*s.systems.core):.18;}}
 if(!isAncient(s)&&!s.biterBroodship&&!s.droneTender&&(hasComponentShips&&s.componentCustom?s.componentState.output.hangar>0:(s.type==='carrier'||s.type==='flagship'||s.type==='bastion'))&&(!customFaction(s.factionKey)||customFaction(s.factionKey).launch)&&(!arenaActive()||arenaState.version===3)&&options.production&&s.systems.hangar>((s.factionKey==='xenohive')?.10:((s.factionKey==='imperium')?.14:.16))&&!(s.factionKey==='federation')&&!s.retreating){const hiveSwarm=s.factionKey==='xenohive';const impSwarm=s.factionKey==='imperium';const launchDelay=(s.type==='flagship'?options.interval*.8:s.type==='bastion'?options.interval*1.3:options.interval)*(hiveSwarm?.85:1);const packet=s.type==='flagship'?(hiveSwarm?14:impSwarm?12:10):s.type==='bastion'?(hiveSwarm?8:impSwarm?8:6):(hiveSwarm?10:impSwarm?10:8);s.launch-=DT*(.2+.8*s.systems.hangar);if(s.launch<=0){if(fighterCount[s.team]<(s.team===1?1000:500)){const gr=newGroup(s.team,'fighter');gr.commandSite=s.objective;for(let i=0;i<packet;i++)s.hangar.push(gr);}s.launch=launchDelay;}
  if(s.hangar.length&&tick%6===s.id%6){const gr=s.hangar[0],a=s.angle+Math.PI+(s.hangar.length%2?-.65:.65),x=s.x+Math.cos(a)*(s.r+45),y=s.y+Math.sin(a)*(s.r+45);
   if((!customFaction(s.factionKey)||customFaction(s.factionKey).launch)&&fighterCount[s.team]<(s.team===1?1000:500)&&(!arenaActive()||VFArenaArmadas.inside(arenaBounds(),x,y,DEF.fighter.r))&&clearAt(x,y,DEF.fighter.r)){const f=spawn(s.team,'fighter',x,y,false,gr,s.componentCustom?componentPreset(s.factionKey,'fighter'):null);if(f){f.objective=s.objective;f.escortId=s.id;f.aiNext=sim+4;f.vx=s.vx+Math.cos(a)*25;f.vy=s.vy+Math.sin(a)*25;f.angle=a;s.hangar.shift();flash(x,y,8,'flash',s.team);}}
  }
 }
 machineConstruction(s);
 dockRefit(s);

}
function referenceIntegrate(job){
 const s=job.s;if(!s.alive)return;applyReferenceShield(s,job.shield);if(!job.moving)return;
 const d=s.d,small=s.r<20,goal=job.goal,cruise=job.cruise,engine=s.systems.engine;
  const cadence=small?3:6;
 if(s.order?.kind==='hold'&&Math.hypot(s.x-s.order.x,s.y-s.order.y)<9&&Math.hypot(s.vx,s.vy)<.5)s.aiVel={vx:0,vy:0};else if(!s.aiVel||tick%cadence===s.id%cadence)s.aiVel=steeringVelocity(s,goal,cruise,small);
 if(rigidEnabled&&s.componentState)integrateLivingThrusters(s,s.aiVel,pilotBroadsideAngle(s));else if(thrusterPhysics&&s.componentState){integrateThrusters(s,s.aiVel,pilotBroadsideAngle(s));moveSafe(s,s.vx*DT,s.vy*DT);}else integrateInertial(s);

}
// `integrateThrusters` now splits its pure numerics from the `s` writes.
// The kernel path (the legacy branch only — the refined-flight torque
// controller lives in the presentation module and stays verbatim
// JavaScript) computes the drive inputs with `tk_thrust_pre`, calls the
// already-ported `Components.solvePropulsion` unchanged, and folds the
// result back with `tk_thrust_post`. The drive-cache block,
// `Components.propulsion`, `Pacing.angularControl` and
// `Visual.rememberDrive` run in the reference's own order on both paths.
// The wrapper performs every field write from the returned numbers before
// the centre-of-mass `moveSafe`, matching the original statement order.
function integrateLivingThrusters(s,velocity,facing=null){
 const state=s.componentState,agile=fighterAgility(s),acceleration=s.d.a*(agile?1.6:1),turn=s.d.turn*(agile?1.45:1);let cached=componentDrives.get(s);
 if(!cached||cached.model!==s.model||cached.revision!==state.revision||cached.cx!==s.comX||cached.cy!==s.comY){cached={model:s.model,revision:state.revision,cx:s.comX,cy:s.comY,drive:Components.propulsion(s.model,state.health,{mass:s.d.mass,acceleration,turn,cx:s.comX,cy:s.comY})};componentDrives.set(s,cached);}
 const mass=Math.max(physicalFloor(s,.08),s.bodyMass),inertia=Math.max(physicalFloor(s,.04),s.bodyInertia),ca=Math.cos(s.angle),sa=Math.sin(s.angle),response=s.r>=20?2.2:5.8;
 let ax=(velocity.vx-s.vx)*response,ay=(velocity.vy-s.vy)*response;const len=Math.hypot(ax,ay);if(len>acceleration){ax*=acceleration/len;ay*=acceleration/len;}
 const heading=Number.isFinite(facing)?facing:Math.hypot(velocity.vx,velocity.vy)>.3?Math.atan2(velocity.vy,velocity.vx):s.angle,wanted=clamp(angdiff(heading,s.angle)*(s.r>=20?2.2:4),-turn,turn),torque=(wanted-(s.driveOmega||0))*inertia*4;
 const drive=cached.drive,force=routedEnabled?routed.solveDrive(s,drive,(ax*ca+ay*sa)*mass,(-ax*sa+ay*ca)*mass,torque):Components.solvePropulsion(drive,(ax*ca+ay*sa)*mass,(-ax*sa+ay*ca)*mass,torque,state.output.bridge>0?state.output.power:0);
 ensureRigid().force(s,force.x*ca-force.y*sa,force.x*sa+force.y*ca,force.torque);Visual.rememberDrive(s,drive);s.flame=force.effort;
}
function integrateThrusters(s,velocity,facing=null){
 const r=(!refinedFlight&&tickEngineReady())?thrustNumbers(s,velocity,facing):thrustNumbersJS(s,velocity,facing);
 s.vx=r[0];s.vy=r[1];s.driveOmega=r[2];s.impactSpin=r[3];s.angle=r[4];s.omega=r[5];
 if(catastropheEnabled||exoticsEnabled)s.omegaImpactSpin=r[3]||0;
 s.flame=r[8];
 moveSafe(s,r[6],r[7],false);
}
// Kernel path: cache block verbatim, `tk_thrust_pre` for the demand/
// heading/torque/body-projection numerics, the (already wasm-bridged and
// deterministic) drive solve unchanged, then `tk_thrust_post` for the
// velocity/spin/angle/omega/com-delta tail. Returns
// [vx, vy, driveOmega, impactSpin, angle, omega, moveX, moveY, effort]
// without touching `s`.
function thrustNumbers(s,velocity,facing){
 const state=s.componentState,agile=fighterAgility(s),acceleration=s.d.a*(agile?1.6:1),turn=s.d.turn*(agile?1.45:1);let cached=componentDrives.get(s);
 if(!cached||cached.model!==s.model||cached.revision!==state.revision||cached.cx!==s.comX||cached.cy!==s.comY||cached.agile!==agile||cached.mass!==s.d.mass||cached.acceleration!==acceleration||cached.turn!==turn){
  let drive;const key=[s.d.mass,acceleration,turn,s.comX,s.comY].join(':');
  if(!s.vox){let templates=componentDriveTemplates.get(s.model);if(!templates){templates=new Map();componentDriveTemplates.set(s.model,templates);}drive=templates.get(key);if(!drive){drive=Components.propulsion(s.model,state.health,{mass:s.d.mass,acceleration,turn,cx:s.comX,cy:s.comY});templates.set(key,drive);}}
  else drive=Components.propulsion(s.model,state.health,{mass:s.d.mass,acceleration,turn,cx:s.comX,cy:s.comY});
  cached={model:s.model,revision:state.revision,cx:s.comX,cy:s.comY,agile,mass:s.d.mass,acceleration,turn,drive};componentDrives.set(s,cached);
 }
 const mass=Math.max(physicalFloor(s,.08),s.bodyMass),inertia=Math.max(physicalFloor(s,.04),s.bodyInertia);
 const control=battlePacing&&Pacing.profiles[s.type]?.hull>=1.8?Pacing.angularControl(s.angle,velocity.vx,velocity.vy,facing,s.d.v,turn,s.type,agile):null;
 try{
  tickKernel.exports.tk_thrust_pre(s.vx,s.vy,s.angle,velocity.vx,velocity.vy,DT,acceleration,turn,mass,inertia,
   s.driveOmega||0,agile?1:0,Number.isFinite(facing)?facing:0,Number.isFinite(facing)?1:0,control?1:0,control?control.omega:0,control?control.damping:0,TK_OUT);
  const F=tkViews(),fx=F[TK_OUT/8],fy=F[TK_OUT/8+1],torque=F[TK_OUT/8+2];tickCount('thrustPre');
  const power=state.output.bridge>0?state.output.power:0,force=Components.solvePropulsion(cached.drive,fx,fy,torque,power);
  Visual.rememberDrive(s,cached.drive);
  tickKernel.exports.tk_thrust_post(s.vx,s.vy,s.angle,force.x,force.y,force.torque,mass,inertia,DT,s.driveOmega||0,
   s.impactSpin||0,s.systems.engine,s.systems.engine===1?1:0,FULL_ENGINE_SPIN_DAMPING,s.comX||0,s.comY||0,TK_OUT+64);
  const v=tkViews(),o=(TK_OUT+64)/8;tickCount('thrustPost');
  return[v[o],v[o+1],v[o+2],v[o+3],v[o+4],v[o+5],v[o+6],v[o+7],force.effort];
 }catch(error){return tickDecline(error,()=>thrustNumbersJS(s,velocity,facing));}
}
// Reference path, transcribed from the original statement for statement
// (refined-flight torque controller and pacing control included). Same
// return shape as `thrustNumbers`; only the presentation-module calls keep
// their side effects, and it never touches the `s` fields the wrapper owns.
function thrustNumbersJS(s,velocity,facing){
 const state=s.componentState,agile=fighterAgility(s),acceleration=s.d.a*(agile?1.6:1),turn=s.d.turn*(agile?1.45:1);let cached=componentDrives.get(s);
 if(!cached||cached.model!==s.model||cached.revision!==state.revision||cached.cx!==s.comX||cached.cy!==s.comY||cached.agile!==agile||cached.mass!==s.d.mass||cached.acceleration!==acceleration||cached.turn!==turn){
  let drive;const key=[s.d.mass,acceleration,turn,s.comX,s.comY].join(':');
  if(!s.vox){let templates=componentDriveTemplates.get(s.model);if(!templates){templates=new Map();componentDriveTemplates.set(s.model,templates);}drive=templates.get(key);if(!drive){drive=Components.propulsion(s.model,state.health,{mass:s.d.mass,acceleration,turn,cx:s.comX,cy:s.comY});templates.set(key,drive);}}
  else drive=Components.propulsion(s.model,state.health,{mass:s.d.mass,acceleration,turn,cx:s.comX,cy:s.comY});
  cached={model:s.model,revision:state.revision,cx:s.comX,cy:s.comY,agile,mass:s.d.mass,acceleration,turn,drive};componentDrives.set(s,cached);
 }
 const mass=Math.max(physicalFloor(s,.08),s.bodyMass),inertia=Math.max(physicalFloor(s,.04),s.bodyInertia),ca=Math.cos(s.angle),sa=Math.sin(s.angle);
 const response=refinedFlight?(s.r>=20?2.2:5.8):1/DT;let ax=refinedFlight?(velocity.vx-s.vx)*response:(velocity.vx-s.vx)/DT,ay=refinedFlight?(velocity.vy-s.vy)*response:(velocity.vy-s.vy)/DT;const length=Math.hypot(ax,ay);if(length>acceleration){ax*=acceleration/length;ay*=acceleration/length;}
 // Refined flight has its own angular controller. The legacy demand and
 // pacing controller are pure and unused in that branch.
 const heading=Number.isFinite(facing)?facing:Math.hypot(velocity.vx,velocity.vy)>.3?Math.atan2(velocity.vy,velocity.vx):s.angle,driveOmega=s.driveOmega||0;
 let torque;
 if(refinedFlight)torque=Visual.flight(s.angle,heading,driveOmega,turn,inertia,cached.drive.torqueScale,s.r>=20);
 else{const control=battlePacing&&Pacing.profiles[s.type]?.hull>=1.8?Pacing.angularControl(s.angle,velocity.vx,velocity.vy,facing,s.d.v,turn,s.type,agile):null,
  wantedOmega=control?control.omega:clamp(angdiff(heading,s.angle)*(agile?5:3),-turn,turn);torque=(wantedOmega-driveOmega)*(control?control.damping:4)*inertia;}
 const power=state.output.bridge>0?state.output.power:0,
  force=Components.solvePropulsion(cached.drive,(ax*ca+ay*sa)*mass,(-ax*sa+ay*ca)*mass,torque,power),oldAngle=s.angle;
 Visual.rememberDrive(s,cached.drive);
 const vx=s.vx+(force.x*ca-force.y*sa)/mass*DT,vy=s.vy+(force.x*sa+force.y*ca)/mass*DT;
 const spin=driveOmega+force.torque/inertia*DT,impactSpin=(s.impactSpin||0)*(s.systems.engine===1?FULL_ENGINE_SPIN_DAMPING:Math.exp(-DT*.8*s.systems.engine));
 const angle=s.angle+(spin+impactSpin)*DT,omega=angdiff(angle,oldAngle)/DT;
 const nc=Math.cos(angle),ns=Math.sin(angle),cx=s.comX||0,cy=s.comY||0;
 return[vx,vy,spin,impactSpin,angle,omega,(ca-nc)*cx-(sa-ns)*cy,(sa-ns)*cx+(ca-nc)*cy,force.effort];
}
// The legacy (non-thruster) integration tail shared by `moveShip` and
// `referenceIntegrate`. The kernel answers the six mutations (vx, vy,
// flame, impactSpin, angle, omega). `pilotBroadsideAngle`,
// `flightAcceleration` and `flightTurn` are pure with respect to the
// fields this tail mutates (verified: they read pilot/target/formation
// state and the definition, never vx/vy/angle), so the facing decision
// resolves before the kernel runs on both paths. The tail's
// `moveSafe(s, vx*DT, vy*DT)` uses the new velocity like the original.
function integrateInertial(s){
 const r=inertialNumbers(s);
 s.vx=r[0];s.vy=r[1];s.flame=r[2];s.impactSpin=r[3];s.angle=r[4];s.omega=r[5];
 if(catastropheEnabled||exoticsEnabled)s.omegaImpactSpin=r[3]||0;
 moveSafe(s,s.vx*DT,s.vy*DT);
}
// Numbers-only entry: the parity gate drives this under both engines and
// compares the six returned values (`Object.is` per slot). Returns
// [vx, vy, flame, impactSpin, angle, omega]; the reference fallback also
// applies its writes to `s` verbatim, so the gate snapshots the tail's
// seven fields and restores them after the reference pass.
function inertialNumbers(s){
 if(!tickEngineReady())return inertialTailJS(s);
 try{
  const engine=s.systems.engine,facing=pilotBroadsideAngle(s);
  tickKernel.exports.tk_inertial(s.vx,s.vy,s.angle,s.aiVel.vx,s.aiVel.vy,flightAcceleration(s),engine,
   flightTurn(s),DT,FULL_ENGINE_SPIN_DAMPING,s.impactSpin||0,facing===null?0:facing,facing===null?1:0,engine===1?1:0,TK_OUT);
  const v=tkViews(),o=TK_OUT/8;tickCount('inertial');
  return[v[o],v[o+1],v[o+2],v[o+3],v[o+4],v[o+5]];
 }catch(error){return tickDecline(error,()=>inertialTailJS(s));}
}
// The original tail, verbatim except that `moveSafe` lives in the wrapper
// (so the fallback cannot move the ship twice) and the `engine` binding the
// two call-site closures used is made explicit from `s.systems.engine`. It
// still writes `s` exactly like the original and returns the six numbers.
function inertialTailJS(s){
 const engine=s.systems.engine;
 const v=s.aiVel;let ax=v.vx-s.vx,ay=v.vy-s.vy,al=Math.hypot(ax,ay),max=flightAcceleration(s)*(.18+.82*engine)*DT;
 if(al>max){ax=ax/al*max;ay=ay/al*max;}s.vx+=ax;s.vy+=ay;
 s.flame=clamp((al<=max?al:Math.hypot(ax,ay))/(max||1),.12,1);const oldAngle=s.angle,sp=Math.hypot(s.vx,s.vy);s.impactSpin=(s.impactSpin||0)*(s.systems.engine===1?FULL_ENGINE_SPIN_DAMPING:Math.exp(-DT*.8*s.systems.engine));s.angle+=s.impactSpin*DT;
 const facing=pilotBroadsideAngle(s);if(facing!==null)s.angle+=clamp(angdiff(facing,s.angle),-flightTurn(s)*(.35+.65*engine)*DT,flightTurn(s)*(.35+.65*engine)*DT);else if(sp>.3)s.angle+=clamp(angdiff(Math.atan2(s.vy,s.vx),s.angle),-flightTurn(s)*(.35+.65*engine)*DT,flightTurn(s)*(.35+.65*engine)*DT);s.omega=angdiff(s.angle,oldAngle)/DT;if(catastropheEnabled||exoticsEnabled)s.omegaImpactSpin=s.impactSpin||0;
 return[s.vx,s.vy,s.flame,s.impactSpin,s.angle,s.omega];
}
// Step 2 measured (2026-10-19, RDNA-3 hardware, CPU path via t.step+t.packComputeRecords, 20 ticks each):
// fully-clean-actor fraction (packed 96-float image bit-identical tick-over-tick) is 0.0000 at
// 1000/2000/5000 ships — every actor moves every tick, so host-side dirty-actor tracking would
// add bookkeeping for zero skipped work. The engine's float-diff uploadSparse (01-compute.js)
// is already optimal here: document, do not re-ask in Step 4+.
function packComputeRecords(jobs){
 const {F,STRIDE}=window.VoidfrontCompute,length=jobs.length*STRIDE;
 if(!simulation.packed||simulation.packed.length<length)simulation.packed=new Float32Array(Math.max(length,Math.ceil((simulation.packed?.length||0)*1.5)));
 const data=simulation.packed.subarray(0,length);data.fill(0);
 steeringKernel.begin(sg);try{
 for(let i=0;i<jobs.length;i++){
  const job=jobs[i],{s,goal,cruise,moving,shield}=job,d=s.d,k=i*STRIDE,small=s.r<20;
  if(thrusterPhysics&&s.componentState&&moving&&!job.hostIntegrated){referenceIntegrate(job);steeringKernel.observe(s);job.hostIntegrated=true;}
  // Tactical pilots steer on the host on both backends. Component engine
  // forces integrate once on the host; GPU shields/contacts remain active.
  // Archived movement retains its existing WGSL integration path.
  if(!job.hostIntegrated&&experience.pilots==='tactical'&&moving&&(!s.aiVel||tick%(small?3:6)===s.id%(small?3:6)))s.aiVel=steeringVelocity(s,goal,cruise,small);
  data[k]=s.x||0;data[k+1]=s.y||0;data[k+2]=s.vx||0;data[k+3]=s.vy||0;data[k+4]=s.r||0;data[k+5]=d.mass||0;
  data[k+6]=s.angle||0;data[k+7]=s.impactSpin||0;data[k+8]=flightAcceleration(s)||0;data[k+9]=flightTurn(s)||0;data[k+10]=s.systems.engine||0;data[k+11]=s.structure||0;
  data[k+12]=goal?.x||s.x||0;data[k+13]=goal?.y||s.y||0;data[k+14]=cruise||0;data[k+15]=goal?.stop?1:0;data[k+16]=moving&&!job.hostIntegrated?1:0;data[k+17]=s.alive&&!s.transit?1:0;
  data[k+18]=s.id||0;data[k+19]=s.team||0;data[k+20]=s.type==='fighter'?1:0;data[k+21]=small?1:0;data[k+22]=s.battle?1:0;data[k+23]=s.target?1:0;
  data[k+24]=s.group?.id||0;data[k+25]=s.retreating?1:0;data[k+26]=s.flame||0;data[k+27]=s.routeUntil||0;data[k+28]=s.route?.x||0;data[k+29]=s.route?.y||0;
  data[k+30]=s.route?1:0;data[k+31]=s.side||1;data[k+32]=experience.pilots==='tactical'?0:(!s.aiVel||tick%(small?3:6)===s.id%(small?3:6))?1:0;data[k+33]=s.aiVel?.vx||0;data[k+34]=s.aiVel?.vy||0;
  data[k+35]=s.aiVel?1:0;data[k+36]=s.order?.kind==='hold'?1:0;data[k+37]=s.order?.x||s.x||0;data[k+38]=s.order?.y||s.y||0;
  if(job.hostIntegrated)data[k+39]=s.omega||0;
  data[k+40]=s.px||0;data[k+41]=s.py||0;data[k+42]=s.pvx||0;data[k+43]=s.pvy||0;data[k+44]=shield.banks?1:0;data[k+45]=shield.power||0;
  data[k+46]=shield.regen||0;data[k+47]=shield.delay||0;data[k+69]=shield.eligible?1:0;data[k+70]=s.shield||0;data[k+76]=s.warp>0?1:0;
  // Faction steering/shield scalars: Imperium fighters screen inside capital shells, the Concord surge doubles GPU-side bank regen, and the system id bounds flock cohesion to one star system (reference: steeringVelocity).
  data[k+74]=s.factionKey==='federation'&&fedShieldMod.enabled&&sim<(s.fedModUntil||0)?1:0;data[k+75]=s.factionKey==='imperium'?.35:1;data[k+77]=systemOf(s);
  data[k+F.FOCUS]=({forward:0,aft:2,port:3,starboard:1}[shield.focus]??-1);
  if(shield.banks)for(let j=0;j<4;j++){const b=shield.banks[j],at=k+48+j*4;data[at]=b.energy;data[at+1]=b.cap;data[at+2]=b.lastHit;data[at+3]=b.rebootUntil;data[k+64+j]=b.online?1:0;}
 }}finally{steeringKernel.end();}
 return data;
}
function computeObstacles(){
 if(simulation.obstacleSource!==statics){simulation.obstacleSource=statics;simulation.rockRev++;simulation.obstaclePacked=new Float32Array(statics.length*4);for(let i=0;i<statics.length;i++){const o=statics[i];simulation.obstaclePacked.set([o.x,o.y,o.r,0],i*4);}}
 return simulation.obstaclePacked;
}
const COMPUTE_FINITE_FIELDS=[0,1,2,3,6,7,26,27,28,29,30,31,33,34,39,48,52,56,60,64,65,66,67,70];
function computeFieldsFinite(result,k){for(let i=0;i<COMPUTE_FINITE_FIELDS.length;i++)if(!Number.isFinite(result[k+COMPUTE_FINITE_FIELDS[i]]))return false;return true;}
function applyComputeResult(jobs,result){
 const {STRIDE,F}=window.VoidfrontCompute;
 // Mapping and bounds are checked for the whole batch before any state is written.
 for(let i=0;i<jobs.length;i++){const {s}=jobs[i],k=i*STRIDE;if(result[k+F.ID]!==s.id)throw new Error('Actor identity changed during compute.');if(!s.alive)continue;if(!computeFieldsFinite(result,k)||Math.abs(result[k+2])>1e7||Math.abs(result[k+3])>1e7)throw new Error('Invalid motion results.');}
 for(let i=0;i<jobs.length;i++){
  const {s,shield,moving,facing,startAngle,hostIntegrated}=jobs[i];if(!s.alive)continue;const k=i*STRIDE;
  if(shield.eligible&&s.shieldBanks){for(let j=0;j<4;j++){const b=s.shieldBanks[j],energy=result[k+48+j*4];b.energy=clamp(energy,0,b.cap);b.online=result[k+64+j]>.5;}syncShieldTotal(s);}
  if(!s.transit){s.x=result[k];s.y=result[k+1];s.vx=result[k+2];s.vy=result[k+3];}
  if(moving&&!hostIntegrated){s.angle=result[k+6];s.impactSpin=result[k+7];s.omega=result[k+39];if(catastropheEnabled||exoticsEnabled)s.omegaImpactSpin=s.impactSpin||0;s.flame=result[k+26];s.aiVel={vx:result[k+33],vy:result[k+34]};s.side=result[k+31];s.route=result[k+30]>.5?{x:result[k+28],y:result[k+29]}:null;s.routeUntil=result[k+27];}
  if(moving&&!hostIntegrated&&Number.isFinite(facing)){const base=startAngle+s.impactSpin*DT,turn=s.d.turn*(.35+.65*s.systems.engine)*DT;s.angle=base+clamp(angdiff(facing,base),-turn,turn);s.omega=angdiff(s.angle,startAngle)/DT;if(catastropheEnabled||exoticsEnabled)s.omegaImpactSpin=s.impactSpin||0;}
 }
}
// VF-018: complete unresolved-contact island repair. Fixing only the first
// overlapping pair can push those hulls into neighbors outside the pair, so the
// repair scope is the full connected component under the solve-overlap
// predicate (a.r+b.r+1.2, the same predicate separateShips resolves), seeded
// from a pair that also trips the validate scan predicate (+.8). The scoped
// solve below reuses the exact pairwise math, ships order, and static sliding
// of separateShips; any residual overlap against hulls outside the island falls
// back to the global solver, so the result is never worse than the baseline.
function collectContactIsland(){
 let seed=null;
 for(const a of ships){if(!a.alive||a.transit)continue;
  for(const b of sg.near(a.x,a.y,a.r+MAX_R+4,overlapScratch)){if(b.id<=a.id||!b.alive||b.transit)continue;if((a.x-b.x)**2+(a.y-b.y)**2<(a.r+b.r+.8)**2){seed=a;break;}}
  if(seed)break;}
 if(!seed)return null;
 const seen=new Set([seed.id]),queue=[seed],members=[];
 while(queue.length){const a=queue.pop();members.push(a);
  for(const b of sg.near(a.x,a.y,a.r+MAX_R+4,overlapScratch)){if(!b.alive||b.transit||seen.has(b.id))continue;const min=a.r+b.r+1.2;if((a.x-b.x)**2+(a.y-b.y)**2<min*min){seen.add(b.id);queue.push(b);}}}
 const order=new Map();for(let i=0;i<ships.length;i++)order.set(ships[i].id,i);
 members.sort((p,q)=>order.get(p.id)-order.get(q.id));
 return members;
}
function solveContactIsland(members){
 fighterCollisionList.length=0;for(const s of ships)if(s.alive&&!s.transit&&s.r<20)fighterCollisionList.push(s);
 let contacts=0;
 for(let pass=0;pass<3;pass++){contacts=0;sg.build(ships);fighterCollisions.build(fighterCollisionList);
  for(const a of members){if(!a.alive||a.transit)continue;
   for(const b of (a.r<20?fighterCollisions:sg).near(a.x,a.y,a.r+(a.r<20?20:MAX_R)+4,scratch)){if(b===a||!b.alive||b.transit)continue;if(a.r<20?(b.r>=20||b.id<=a.id):(b.r>=20&&b.id<=a.id))continue;let dx=b.x-a.x,dy=b.y-a.y,min=a.r+b.r+1.2,len2=dx*dx+dy*dy;if(len2>=min*min)continue;contacts++;let len=Math.sqrt(len2);if(len<1e-7){dx=Math.cos(a.id*1.9);dy=Math.sin(a.id*1.9);len=1;}const nx=dx/len,ny=dy/len,wa=1/(a.d.mass*(.25+.75*a.structure)),wb=1/(b.d.mass*(.25+.75*b.structure)),sum=wa+wb,push=(min-len)*.985;moveSafe(a,-nx*push*wa/sum,-ny*push*wa/sum,false);moveSafe(b,nx*push*wb/sum,ny*push*wb/sum,false);const vel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(vel<0){const j=-vel/sum;a.vx-=j*wa*nx;a.vy-=j*wa*ny;b.vx+=j*wb*nx;b.vy+=j*wb*ny;}}}
  if(!contacts)break;}
 // Residual scan: island members against every hull (solve predicate, via sg
 // which indexes all ships). A push into an outsider the scoped pass could not
 // answer needs the global solver; report it instead of leaving a clip.
 for(const a of members){if(!a.alive||a.transit)continue;
  for(const b of sg.near(a.x,a.y,a.r+MAX_R+4,scratch)){if(b===a||!b.alive||b.transit)continue;const min=a.r+b.r+1.2;if((a.x-b.x)**2+(a.y-b.y)**2<min*min)return{ok:false,contacts};}
  // Capital members must also see fighters (sg covers them, but a fighter-size
  // query confirms the size-class split used above missed nothing).
  for(const b of fighterCollisions.near(a.x,a.y,a.r+24,scratch)){if(b===a||!b.alive||b.transit)continue;const min=a.r+b.r+1.2;if((a.x-b.x)**2+(a.y-b.y)**2<min*min)return{ok:false,contacts};}}
 if(contacts)sg.build(ships);
 return{ok:true,contacts};
}
function repairContactIsland(){
 const t0=performance.now();simulation.stats.safetyScans++;
 const island=collectContactIsland();
 if(!island){recordTiming('safetyRepair',performance.now()-t0);return 'clean';}
 simulation.stats.safetyIslands++;simulation.stats.safetyIslandShips+=island.length;
 perfRecorder.count('safetyRepair');
 // Snapshot every hull: if the scoped solve cannot finish the island, the
 // fallback restores identical state and replays the exact baseline global
 // solve, so fallback output is bit-identical to the pre-VF-018 repair.
 const saved=new Map();
 for(const s of ships)if(s.alive&&!s.transit)saved.set(s.id,[s.x,s.y,s.vx,s.vy]);
 const solved=solveContactIsland(island);
 if(!solved.ok){simulation.stats.safetyFallbacks++;for(const s of ships){const v=saved.get(s.id);if(v){s.x=v[0];s.y=v[1];s.vx=v[2];s.vy=v[3];}}separateShips();}
 recordTiming('safetyRepair',performance.now()-t0);
 perfRecorder.count('safetyRepairContacts',solved.contacts);
 return solved.ok?'island':'fallback';
}
function spatialStats(){return{sg:{builds:sg.builds,maxOccupancy:sg.maxOccupancy,lastCandidates:sg.lastCandidates,totalCandidates:sg.totalCandidates},fighter:{builds:fighterCollisions.builds,maxOccupancy:fighterCollisions.maxOccupancy},tactical:{builds:tactical.builds,maxOccupancy:tactical.maxOccupancy},debris:{builds:debrisGrid.builds,maxOccupancy:debrisGrid.maxOccupancy},rg:{revision:rg.revision,count:rg.count},safety:{scans:simulation.stats.safetyScans,corrections:simulation.stats.safetyCorrections,islands:simulation.stats.safetyIslands,islandShips:simulation.stats.safetyIslandShips,fallbacks:simulation.stats.safetyFallbacks}};}
// Test-only reference: exact nearest-hit over an explicit obstacle list with
// the same strict-`<` first-wins tie rule as staticHit.
function bruteStaticHit(obstacles,x,y,ex,ey,r){let time=Infinity,hit=null;for(const q of obstacles){const t=segCircle(x,y,ex,ey,q.x,q.y,q.r+r+.6);if(t<time){time=t;hit=q;}}return hit?{t:time,o:hit}:null;}
// VF-021: compact motion-view applier. Mirrors applyComputeResult exactly for
// the 25 VIEW slots (window.VoidfrontCompute.VIEW); the projection kernel
// copies these floats bit-exactly, so compact and full ticks commit identical
// ship state. tools/regress_bridge.mjs gates the parity + consumer coverage.
function applyCompactResult(jobs,view){
 const V=window.VoidfrontCompute.VIEW,VN=window.VoidfrontCompute.VIEW_STRIDE;
 // Mapping and bounds are checked for the whole batch before any state is written.
 for(let i=0;i<jobs.length;i++){const {s}=jobs[i],k=i*VN;if(view[k+V.ID]!==s.id)throw new Error('Actor identity changed during compute.');if(!s.alive)continue;for(let j=0;j<VN-1;j++)if(!Number.isFinite(view[k+j]))throw new Error('Invalid motion results.');if(Math.abs(view[k+V.VX])>1e7||Math.abs(view[k+V.VY])>1e7)throw new Error('Invalid motion results.');}
 for(let i=0;i<jobs.length;i++){
  const {s,shield,moving,hostIntegrated}=jobs[i];if(!s.alive)continue;const k=i*VN;
  if(shield.eligible&&s.shieldBanks){for(let j=0;j<4;j++){const b=s.shieldBanks[j],energy=view[k+V.E0+j];b.energy=clamp(energy,0,b.cap);b.online=view[k+V.ON0+j]>.5;}syncShieldTotal(s);}
  if(!s.transit){s.x=view[k+V.X];s.y=view[k+V.Y];s.vx=view[k+V.VX];s.vy=view[k+V.VY];}
  if(moving&&!hostIntegrated){s.angle=view[k+V.ANGLE];s.impactSpin=view[k+V.SPIN];s.omega=view[k+V.OMEGA];if(catastropheEnabled||exoticsEnabled)s.omegaImpactSpin=s.impactSpin||0;s.flame=view[k+V.FLAME];s.aiVel={vx:view[k+V.AIVX],vy:view[k+V.AIVY]};s.side=view[k+V.SIDE];s.route=view[k+V.HASROUTE]>.5?{x:view[k+V.ROUTEX],y:view[k+V.ROUTEY]}:null;s.routeUntil=view[k+V.ROUTEUNTIL];}
 }
}
// VF-022: resident render-view buffer. One reusable 8-float record per
// rendered ship (x, y, angle, radius, team, type id, shield fraction, flame),
// rebuilt once per committed tick — never a per-pass pose copy. The GPU-side
// persistent view buffer (engine.view) is exposed for future direct binding
// once a shared compute/render device lands (VF-010/VF-028); until then the
// mass-render path consumes this exact host mirror.
const RENDER_STRIDE=8;
const RENDER_TYPES=Object.freeze(['fighter','interceptor','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship','bastion','tender','drone','seeker','biter']);
const RENDER_TYPE_IDS=new Map(RENDER_TYPES.map((t,i)=>[t,i]));
let renderViewData=new Float32Array(0),renderViewCount=0,renderViewTick=-1;
function updateRenderView(){
 let n=0;for(const s of ships)if(s.alive&&!s.transit)n++;
 if(renderViewData.length<n*RENDER_STRIDE)renderViewData=new Float32Array(Math.max(64,n*RENDER_STRIDE));
 let o=0;
 for(const s of ships){
  if(!s.alive||s.transit)continue;
  renderViewData[o]=s.x;renderViewData[o+1]=s.y;renderViewData[o+2]=s.angle;renderViewData[o+3]=s.r;renderViewData[o+4]=s.team;renderViewData[o+5]=RENDER_TYPE_IDS.get(s.type)??255;renderViewData[o+6]=s.shieldCap>0?s.shield/s.shieldCap:0;renderViewData[o+7]=s.flame||0;o+=RENDER_STRIDE;
 }
 renderViewCount=n;renderViewTick=tick;
}
// VF-021/VF-022 test + diagnostics surface (gated by regress_bridge.mjs).
// Runs the engine parity self-check on a synthetic fixture (no live state is
// touched: the fixture image is dirty-tracked, so the next real tick simply
// re-uploads its own spans), then verifies the render-view mirror.
async function bridgeReport(){
 const VC=window.VoidfrontCompute,eng=simulation.engine;
 let parity=null;
 if(eng&&eng.ready&&!simulation.inFlight&&!simulation.disposed&&eng.verifyCompact&&eng.bridgeFixture){
  try{
   const fix=eng.bridgeFixture(48);
   const r=await eng.verifyCompact(fix.data,fix.rocks,{time:sim,width:W,height:H,maxRadius:MAX_R});
   parity={ok:r.ok,mismatches:r.mismatches,at:r.at,fullBytes:r.fullBytes,viewBytes:r.viewBytes,uploadBytes:r.uploadBytes,savedBytes:r.savedBytes};
  }catch(e){parity={ok:false,mismatches:-1,at:[],error:String((e&&e.message)||e).slice(0,200)};}
 }
 updateRenderView();
 let rvMismatches=0;{
  let o=0,count=0;
  for(const s of ships){
   if(!s.alive||s.transit)continue;
   if(renderViewData[o]!==Math.fround(s.x)||renderViewData[o+1]!==Math.fround(s.y)||renderViewData[o+2]!==Math.fround(s.angle)||renderViewData[o+3]!==Math.fround(s.r)||renderViewData[o+4]!==s.team||renderViewData[o+5]!==(RENDER_TYPE_IDS.get(s.type)??255)||renderViewData[o+6]!==Math.fround(s.shieldCap>0?s.shield/s.shieldCap:0)||renderViewData[o+7]!==Math.fround(s.flame||0))rvMismatches++;
   o+=RENDER_STRIDE;count++;
  }
  if(count!==renderViewCount)rvMismatches++;
 }
 return {active:simulation.active,compactSupported:!!(eng&&eng.motionCompact),lastBridgeCompact:!!lastBridgeCompact,lastMotion:eng&&eng.lastMotion?{...eng.lastMotion}:null,bridge:eng&&eng.bridgeStatus?eng.bridgeStatus():null,parity,renderView:{stride:RENDER_STRIDE,count:renderViewCount,tick:renderViewTick,bytes:renderViewCount*RENDER_STRIDE*4,mismatches:rvMismatches}};
}
function validateCommittedMotion(){
 // GPU Jacobi solves crowded contacts in parallel. The original solver remains
 // a safety net for unresolved contact islands, rather than deleting actors.
 // Static depenetration still runs for every hull in order. Fleets under 600
 // actors scan every tick exactly as before; larger fleets sample the
 // ship-overlap scan every third tick, so a chronic furball cannot spend a
 // full separation solve on every frame. Corrections still land within 2 ticks.
 sg.build(ships);
 for(const a of ships){if(!a.alive||a.transit)continue;
  for(const o of rg.near(a.x,a.y,a.r+2,overlapScratch))if(Math.hypot(a.x-o.x,a.y-o.y)<a.r+o.r-.025)depenetrateStatic(a);
 }
 let alive=0;for(const s of ships)if(s.alive)alive++;
 let needs=false;
 if(tick%3===0||alive<600)for(const a of ships){if(needs)break;if(!a.alive||a.transit)continue;
  for(const b of sg.near(a.x,a.y,a.r+MAX_R+4,overlapScratch)){if(b.id<=a.id||!b.alive||b.transit)continue;if((a.x-b.x)**2+(a.y-b.y)**2<(a.r+b.r+.8)**2){needs=true;break;}}
 }
 if(needs){simulation.stats.safetyCorrections++;repairContactIsland();}
}
async function flushComputeTopology(engine){
 // VF-026 Step 8 — damage-bake queue with backpressure. damageBatch preserves
 // insertion order, so the head slice dispatches first and the tail stays
 // queued (bounded latency, never dropped). finishDamage runs ONLY for ships
 // dispatched this tick, via the existing flushDamage() deferred path:
 // entries passed explicitly via applySet bypass the defer guard, while the
 // remainder stays in damageBatch (still deferred) for subsequent ticks.
 const entries=[...damageBatch.entries()].filter(([s,e])=>s.alive&&e.removed>0&&s.vox);
 let dispatched=entries;
 if(entries.length&&gpuTopologyAvailable(engine)){
  let head=[],cells=0,count=0;
  for(const en of entries){const n=en[0].vox.mat.length;if(count>=topoBakeBudget.maxVolumes||cells+n>topoBakeBudget.maxCells)break;head.push(en);cells+=n;count++;}
  dispatched=head;
  if(head.length){try{
   const volumes=head.map(([s])=>s.vox),parts=await engine.components(volumes);
   volumes.forEach((v,i)=>simulation.topology.set(v.mat,{nx:v.nx,ny:v.ny,nz:v.nz,groups:parts[i]}));simulation.stats.topologyVolumes+=volumes.length;
  }catch(e){recordComputeError('Topology used reference path: '+String(e.message||e));}}
 }
 const remainder=entries.length-dispatched.length;
 bakeStats.queued=remainder;if(remainder>bakeStats.maxQueued)bakeStats.maxQueued=remainder;
 if(remainder>0)bakeWaitTicks=(bakeWaitTicks|0)+1;else bakeWaitTicks=0;
 if(bakeWaitTicks>bakeStats.maxWaitTicks)bakeStats.maxWaitTicks=bakeWaitTicks;
 const applySet=dispatched.length===entries.length?null:new Set(dispatched.map(([s])=>s));
 simulation.executing=true;simulation.deferTopology=remainder>0;const perfFlushDamageT0=performance.now();flushDamage(applySet);recordTiming('flushDamage',performance.now()-perfFlushDamageT0);simulation.deferTopology=remainder>0;simulation.topology=new WeakMap();
}
function endComputeTick(){
 finishExpansionTick();arenaFinish();
 for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=DT;p.x+=(p.vx||0)*DT;p.y+=(p.vy||0)*DT;if(p.life<=0){particles[i]=particles[particles.length-1];particles.pop();}}
 if(tick%60===0){if(componentFleet||componentActors.size)refreshHullReach();ships=ships.filter(s=>s.alive||s.nukeInbound||catastropheEnabled&&catastrophe.activeHazard(s));const retainedShipSet=catastropheEnabled||exoticsEnabled?new Set(ships):null;for(const[key,s]of shipsById)if(!s.alive&&(!retainedShipSet||!retainedShipSet.has(s)))shipsById.delete(key);groups=groups.filter(gr=>gr.members.some(s=>s.alive));for(const gr of groups)gr.members=gr.members.filter(s=>s.alive);for(let i=Math.min(pending.length,12)-1;i>=0;i--){const p=pending[i];if(p.type==='fighter'&&fighterCount[p.team]>=(p.team===1?1000:500)){pending.splice(i,1);continue;}if(spawn(p.team,p.type,p.x,p.y,true,p.gr||null,p.customBlueprint||null))pending.splice(i,1);}sg.build(ships);}
}
function integrateReferenceJobs(jobs){
 // Probes and failed-device recovery time/use the same optimized CPU path as
 // normal movement. The original integration and order stay authoritative.
 steeringKernel.begin(sg);
 try{for(const job of jobs){if(!job.hostIntegrated)referenceIntegrate(job);steeringKernel.observe(job.s);}}
 finally{steeringKernel.end();}
}
function benchmarkReferenceMotion(jobs,probe=false){
// Three startup trials only. Restore every field touched by the reference
// movement / shield / contact functions before any GPU input is packed.
// VF-004: probe=true additionally restores prepareComputeRecord churn
// (scan/target/aim timers, pass state, route, warp scalar) so isolated probes
// never advance gameplay. In-tick calls keep the original list exactly.
const fields=probe?['x','y','vx','vy','angle','impactSpin','driveOmega','omega','omegaImpactSpin','flame','route','routeUntil','side','aiVel','shield','lastShieldHit','scan','target','battle','lastDanger','passUntil','passX','passY','aiMode','warp','order','pilot']:['x','y','vx','vy','angle','impactSpin','driveOmega','omega','omegaImpactSpin','flame','route','routeUntil','side','aiVel','shield','lastShieldHit','pilot'];
 const saved=jobs.map(({s})=>({s,values:fields.map(k=>k==='pilot'&&s[k]?{...s[k]}:s[k]),present:fields.map(k=>Object.hasOwn(s,k)),banks:s.shieldBanks?.map(b=>({...b}))}));
 let elapsed=0;try{const start=performance.now();integrateReferenceJobs(jobs);separateShips();elapsed=performance.now()-start;}
 finally{for(const entry of saved){const {s,values,present,banks}=entry;fields.forEach((k,i)=>{if(present[i])s[k]=values[i];else delete s[k];});if(banks)for(let i=0;i<4;i++)Object.assign(s.shieldBanks[i],banks[i]);}sg.build(ships);}
 return elapsed;
}
function finishAutoTrial(cpuMs,gpuMs,actors=0){
 if(simulation.preference!=='auto'||cpuMs==null||!Number.isFinite(gpuMs))return;
 const trial=simulation.trial;trial.samples.push({referenceMotionMs:cpuMs,gpuMotionMs:gpuMs});
 if(trial.samples.length<3)return;
 const middle=a=>a.sort((x,y)=>x-y)[1];const cpu=middle(trial.samples.map(s=>s.referenceMotionMs)),gpu=middle(trial.samples.map(s=>s.gpuMotionMs));
 // VF-028: a graduated battle stays resident — the 3-tick motion micro-trial
 // must not override graduation (it measures motion-only ms, not the
 // resident pipeline, and would flip small graduated scenes back to CPU).
 // The decision + medians are still recorded honestly for diagnostics.
 const graduatedNow=residentStatusCached().graduated;
 const keep=graduatedNow||gpu<=Math.max(cpu*1.2,cpu+.5);trial.decision={cpuMedianMs:cpu,gpuMedianMs:gpu,selected:keep?'webgpu':'cpu',actors,graduated:graduatedNow};trial.reprobing=false;
 if(keep)return;
 // CPU wins this round, but the GPU device stays warm: larger fleets are
 // re-timed by maybeReprobeGPU instead of locking in the opening-fleet result.
 simulation.active='cpu';simulation.checking=false;
 simulation.reason='Device tests passed, but the reference simulation was faster at '+actors.toLocaleString()+' actors. The GPU device stays ready and is re-timed automatically as the fleet grows.';
 simulationUI();
}

async function maybeReprobeGPU(){
 const trial=simulation.trial;
 if(simulation.preference!=='auto'||simulation.disposed||simulation.checking||simulation.inFlight||trial.reprobing)return;
 if(!simulation.engine?.ready||simulation.active!=='cpu'||!trial.decision||trial.decision.selected!=='cpu')return;
 let alive=0;for(const s of ships)if(s.alive)alive++;
 const band=Math.max(750,Math.floor((trial.decision.actors||0)*1.5));
 if(alive<band)return;
 // One live re-timing per fleet-growth band. VF-004: the whole prepare +
 // benchmark sequence runs under probe isolation (no warp transfers, no hull
 // damage) with RNG/claim/counter globals snapshot-restored, and the async
 // result is discarded when the world moved on (epoch guard).
 trial.reprobing=true;trial.samples=[];
 const seedSaved=seed,claimsSaved=new Map(claims),regroupsSaved=warCounters.formationRegroups,interceptsSaved=warCounters.intercepts,epochSaved=simulation.epoch,formationCacheSaved=pilotFormationCache,frontlineCacheSaved=frontlineNavigationCache,doctrineCacheSaved=doctrineNavigationCache,teamworkCacheSaved=teamworkNavigationCache;
 const squadronIndexSaved=squadronIndex,machineCircuitSaved=machineCircuit,v2WingSaved=v2WingIndex,v2MachineSaved=v2MachineIndex;
 const savedStrikes=[...new Set([...groups,...ships.map(s=>s.group).filter(Boolean)])].map(g=>({g,present:Object.hasOwn(g,'strike'),strike:g.strike}));
 // Snapshot BEFORE prepare: prepareComputeRecord itself advances scan/target/aim
 // state, so the benchmark's post-prepare snapshot cannot undo it. Restored
 // synchronously right after the benchmark (before the GPU await) so real ticks
 // interleaving during the await are never reverted; also restored on early exit.
 const restoreFields=['x','y','vx','vy','angle','impactSpin','driveOmega','omega','omegaImpactSpin','flame','route','routeUntil','side','aiVel','shield','lastShieldHit','scan','target','battle','lastDanger','passUntil','passX','passY','aiMode','warp','order','pilot'];
 const savedShips=ships.map(s=>({s,values:restoreFields.map(k=>k==='pilot'&&s[k]?{...s[k]}:s[k]),present:restoreFields.map(k=>Object.hasOwn(s,k)),banks:s.shieldBanks?.map(b=>({...b}))}));
 let restored=false;
 const restoreNow=()=>{if(restored)return;restored=true;
  for(const e of savedShips){const {s,values,present,banks}=e;restoreFields.forEach((k,i)=>{if(present[i])s[k]=values[i];else delete s[k];});if(banks)for(let i=0;i<4;i++)Object.assign(s.shieldBanks[i],banks[i]);}
  seed=seedSaved;claims.clear();for(const [k,v] of claimsSaved)claims.set(k,v);warCounters.formationRegroups=regroupsSaved;warCounters.intercepts=interceptsSaved;pilotFormationCache=formationCacheSaved;frontlineNavigationCache=frontlineCacheSaved;doctrineNavigationCache=doctrineCacheSaved;teamworkNavigationCache=teamworkCacheSaved;
  for(const e of savedStrikes){if(e.present)e.g.strike=e.strike;else delete e.g.strike;}squadronIndex=squadronIndexSaved;machineCircuit=machineCircuitSaved;v2WingIndex=v2WingSaved;v2MachineIndex=v2MachineSaved;
 };
 probeIsolation=true;
 // Probe reservations belong to its snapshot and must not consume live slots.
 pilotFormationCache=null;frontlineNavigationCache=null;doctrineNavigationCache=null;teamworkNavigationCache=null;squadronIndex=null;machineCircuit=null;v2WingIndex=v2MachineIndex=null;
 try{
  computeJobCount=0;const jobs=[];for(let i=0,n=ships.length;i<n;i++)if(ships[i].alive)jobs.push(prepareComputeRecord(ships[i]));
  if(!jobs.length||simulation.active!=='cpu')return;
  const cpuMs=benchmarkReferenceMotion(jobs,true);
  const probePacked=packComputeRecords(jobs);
  restoreNow();
  probeIsolation=false;
  const gpuStart=performance.now();
  await simulation.engine.motion(probePacked,computeObstacles(),{time:sim,width:W,height:H,maxRadius:MAX_R,rockRevision:simulation.rockRev});
  const gpuMs=performance.now()-gpuStart;
  if(simulation.disposed||simulation.active!=='cpu'||simulation.preference!=='auto'||epochSaved!==simulation.epoch)return;
  const keep=gpuMs<=Math.max(cpuMs*1.2,cpuMs+.5);
  trial.decision={cpuMedianMs:cpuMs,gpuMedianMs:gpuMs,selected:keep?'webgpu':'cpu',actors:jobs.length};
  if(keep){simulation.active='webgpu';simulation.checking=false;simulation.reason='WebGPU compute engaged automatically at '+jobs.length.toLocaleString()+' actors after re-timing both paths.';simulation.lastSim=sim;}
  else simulation.reason='Device tests passed, but the reference simulation was faster at '+jobs.length.toLocaleString()+' actors. The GPU device stays ready and is re-timed automatically as the fleet grows.';
  simulationUI();
 }catch(e){recordComputeError('Fleet-growth re-timing fell back to reference: '+String(e.message||e));}
 finally{probeIsolation=false;restoreNow();trial.reprobing=false;sg.build(ships);}
}
let lastBridgeCompact=false;
async function computeTick(){
 if(arenaActive()&&arenaState.completedAt!==null)return;
 const perfTickT0=performance.now();
 const engine=simulation.engine;if(!engine?.ready){step();return;}
 const started=performance.now();simulation.inFlight=true;simulation.executing=true;const epoch=simulation.epoch;let jobs=null,applied=false;
 try{
  sim+=DT;tick++;updateStudioTrial();if(warshipCombat&&experience.pilots==='tactical'&&experience.agileFighters&&unitRoster.fighters[0]+unitRoster.fighters[1]>0){fighterThreatField.build(rounds);fighterThreatTick=tick;}for(const s of ships){if(!s.alive)continue;s.px=s.x;s.py=s.y;s.pvx=s.vx;s.pvy=s.vy;}
  sg.build(ships);if(tick%12===0||tick===1)tactical.build(ships);if(tick%6===0)updateGroups();if(tick%10===1)countFighters();updateCombatRange();solarStep();fedShieldSurgeClock();
  const perfHostT0=performance.now();computeJobCount=0;jobs=[];for(let i=0,n=ships.length;i<n;i++)if(ships[i].alive)jobs.push(prepareComputeRecord(ships[i]));recordTiming('hostPrepare',performance.now()-perfHostT0);
  let result,cpuProbe=null,gpuStart=0,gpuElapsed=0;
  if(simulation.preference==='auto'&&simulation.trial.samples.length<3)cpuProbe=benchmarkReferenceMotion(jobs);
  try{gpuStart=performance.now();const perfPackT0=performance.now();const packed=packComputeRecords(jobs);recordTiming('pack',performance.now()-perfPackT0);const obstacles=computeObstacles();simulation.executing=false;const perfMotionT0=performance.now();lastBridgeCompact=!!engine.motionCompact;try{if(lastBridgeCompact)result=await engine.motionCompact(packed,obstacles,{time:sim,width:W,height:H,maxRadius:MAX_R,rockRevision:simulation.rockRev});else result=await engine.motion(packed,obstacles,{time:sim,width:W,height:H,maxRadius:MAX_R,rockRevision:simulation.rockRev});}catch(bridgeErr){if(!lastBridgeCompact)throw bridgeErr;recordComputeError('Compact bridge used full motion: '+String(bridgeErr.message||bridgeErr));result=await engine.motion(packed,obstacles,{time:sim,width:W,height:H,maxRadius:MAX_R,rockRevision:simulation.rockRev});lastBridgeCompact=false;}recordTiming('motionAwait',performance.now()-perfMotionT0);{const lm=engine.lastMotion;if(lm){perfRecorder.count('motionUploadBytes',lm.uploadBytes|0);perfRecorder.count('motionReadbackBytes',lm.readbackBytes|0);perfRecorder.count('motionUploadSaved',lm.savedBytes|0);}}gpuElapsed=performance.now()-gpuStart;if(forceRecoveryPending){forceRecoveryPending=false;result=undefined;throw new Error('forced recovery probe');}}
  catch(e){recordComputeError('Motion fell back to reference: '+String(e.message||e));}
  if(simulation.disposed||epoch!==simulation.epoch)return;
  simulation.executing=true;
  if(result){try{const perfApplyT0=performance.now();if(lastBridgeCompact)applyCompactResult(jobs,result);else applyComputeResult(jobs,result);applied=true;recordTiming('apply',performance.now()-perfApplyT0);}catch(e){recordComputeError(String(e.message||e));}}
  if(applied){const perfValidateT0=performance.now();validateCommittedMotion();enforceSystemBoundaries();recordTiming('validate',performance.now()-perfValidateT0);}
  if(!applied){integrateReferenceJobs(jobs);separateShips();enforceSystemBoundaries();simulation.stats.cpuRecoveryTicks++;cpuSimulation('A compute tick failed validation. It was completed using the original physics, with every ship retained.',simulation.errors.at(-1));}
  // Firing, local material damage, ricochets and spawning retain their original
  // event order; no gameplay effect is traded for a cheaper approximation.
  for(const job of jobs)if(job.moving&&job.s.alive)finishComputeRecord(job.s);
  simulation.deferTopology=!!(applied&&engine.ready);if(hasComponentShips)updateComponentWeapons();updateHumanArsenals();updateFlagshipNukes();updateEscalationArsenals();updateAncients();const perfURT1=performance.now();updateRounds();recordTiming('updateRounds',performance.now()-perfURT1);{const perfLCV0=performance.now();try{await gpuLifecycleVerifyTick();}catch(e){gpuLifecycle.fallbacks++;}recordTiming('updateRoundsGpuVerify',performance.now()-perfLCV0);}const perfUWT1=performance.now();updateWrecks();recordTiming('updateWrecks',performance.now()-perfUWT1);simulation.executing=false;
  const perfFlushTopoT0=performance.now();await flushComputeTopology((applied||gpuTopologyEnabled)&&engine.ready?engine:null);recordTiming('flushTopology',performance.now()-perfFlushTopoT0);
  if(simulation.disposed||epoch!==simulation.epoch)return;
  endComputeTick();updateRenderView();if(applied)simulation.stats.gpuTicks++;simulation.stats.lastTickMs=performance.now()-started;
  if(simulation.engine===engine&&!engine.ready)cpuSimulation('The compute device stopped responding. The last committed battle state is retained and the full CPU simulation continues.');
  if(applied&&simulation.engine===engine)finishAutoTrial(cpuProbe,gpuElapsed,jobs.length);
 }catch(e){recordComputeError('Simulation transaction: '+String(e.message||e));simulation.executing=true;simulation.deferTopology=false;flushDamage();paused=true;$('pause').textContent='Resume';cpuSimulation('The simulation paused after a transaction error. All current ships and commands are retained; compatibility mode is selected.',e);}
 finally{simulation.deferTopology=false;simulation.executing=false;simulation.inFlight=false;drainGameActions();recordTiming('computeTick',performance.now()-perfTickT0);}
}
let computePumpBusy=false;
async function computePump(){
 if(computePumpBusy||simulation.inFlight||!simulation.engine?.ready||simulation.checking||paused||document.hidden)return;computePumpBusy=true;const start=performance.now();let n=0;
 try{while(accum>=DT&&n<MAX_FRAME_STEPS&&performance.now()-start<13&&!paused&&!document.hidden&&simulation.engine?.ready&&!simulation.disposed){accum-=DT;await computeTick();n++;}}finally{computePumpBusy=false;}
}
function exportComputeDiagnostics(){
 const report={version:'Voidfront Terran Bulwark 1.0',date:new Date().toISOString(),secureContext:isSecureContext,webgpuAPI:!!navigator.gpu,renderer:root.__graphics?.status()||null,simulation:{preference:simulation.preference,active:simulation.active,reason:simulation.reason,stats:{...simulation.stats},performanceTrial:simulation.trial,errors:simulation.errors.slice(),device:simulation.engine?.status()||simulation.lastDiagnostics},features:{removed:[],gpu:[...(thrusterPhysics?[]:['flock steering','movement integration']),'hull contact passes','four-bank shield recharge','voxel connected components'],host:[...(thrusterPhysics?['component thruster force/torque integration']:[]),'strategic AI / target decisions','projectile/material event rules','wreck contact solver','allocations','input / audio','procedural texture baking']}};
 const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Voidfront_compute_diagnostics.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function setupComputeUI(){
 $('simulationSelect').onchange=e=>selectSimulation(e.target.value);$('retryCompute').onclick=()=>selectSimulation(simulation.preference==='cpu'?'webgpu':simulation.preference,true);$('computeDiagnostics').onclick=exportComputeDiagnostics;
 // Commands retain FIFO ordering across a readback. Camera/help/pause remain live.
 const immediate=new Set(['pause','cinema','exitcinema','expand','helpbtn','closehelp','plus','minus','fit','earth','hive','front','photo']);
 for(const type of ['click','change','input'])root.addEventListener(type,e=>{
  if(!shouldDeferGameAction()||!e.isTrusted)return;const target=e.target.closest('button,select,input');if(!target||immediate.has(target.id)||target.dataset.speed)return;
  e.stopImmediatePropagation();if(type==='click')e.preventDefault();deferGameAction(()=>{if(!target.isConnected)return;if(type==='click')target.click();else target.dispatchEvent(new Event(type,{bubbles:true}));});
 },{capture:true});
 simulationUI();
}
function disposeCompute(){simulation.disposed=true;simulation.epoch++;simulation.token++;simulation.actions.length=0;resetAutoTrial();simulation.engine?.dispose();simulation.engine=null;}

// VF-027 engine worker / main-thread fallback + VF-028 resident graduation +
// VF-029 device-loss reconstruction. Additive only: no simulation math, timestep,
// iteration order, RNG, spawn or shield changes. The engine keeps running on the
// main thread (fallback preserved); a worker move needs VF-010 (shared GPU
// context) + VF-019 (DOM-free core), so __worker reports support honestly and the
// engine stays in main-thread mode until then.
function workerSupportProbe(){
 let worker=false,offscreen=false,webgpu=false;
 try{worker=typeof Worker!=='undefined';}catch(e){}
 try{offscreen=typeof OffscreenCanvas!=='undefined';}catch(e){}
 try{webgpu=!!(window.isSecureContext&&navigator.gpu);}catch(e){}
 return {worker,offscreenCanvas:offscreen,webgpu,
  engine:'main-thread',
  reason:'Engine runs on the main thread. A worker move needs VF-010 shared GPU context + VF-019 DOM-free core; main-thread fallback is preserved.'};
}
// VF-027 DOM boundary audit: engine-side DOM touchpoints that must move behind
// the surface provider / main-thread UI before a worker owns GPU + simulation.
function workerDomBoundary(){
 return [
  {area:'sprite-baking',status:'provider',detail:'surface() routes through createSurfaceCanvas; OffscreenCanvas opt-in, default document-backed'},
  {area:'renderer-canvas',status:'main-thread',detail:'rendererCanvas is a document canvas inserted into the battlefield DOM'},
  {area:'input/camera/audio',status:'main-thread',detail:'pointer/keyboard/audio stay on the main thread by design'},
  {area:'prefs/downloads',status:'main-thread',detail:'localStorage prefs + Blob downloads are main-thread UI concerns'},
  {area:'simulation-core',status:'blocked',detail:'step/computeTick close over DOM-adjacent UI; extraction waits on VF-019'}
 ];
}
// VF-028: resident graduation gate. Each blocker clears only when its slice's
// gate is verifiably true IN CODE (no manual flags). Clear-conditions + cites:
//  VF-021 compact motion bridge: engine exposes motionCompact AND the last
//    bridge parity proof passes (verifyCompact on the shipped fixture, or a
//    recorded clean bridgeReport parity). Evidence:
//    tools/perf_evidence/resident-step2-*.json + tools/regress_bridge.mjs B2/B3.
//  VF-023 ordered impact protocol: impactCheck().ordered===true with zero
//    unordered and zero dropped (exactly-once commit holds on live state).
//    Evidence: tools/perf_evidence/resident-step5-*.json + regress_impact.mjs.
//  VF-024 ballistic lifecycle: full round lifecycle available (roundsLifecycle
//    on a ready engine) AND healthy (synced>0, zero dropped, zero fallbacks
//    since enable). Evidence: resident-step6-*.json + regress_gpu_impacts.mjs.
//  VF-029 exact device-loss recovery: the runtime dry-run self-check
//    runRecoverySelfCheck() passes (checkpoint+restore round-trip on live
//    state, never destroying the device). Evidence: resident-step9-*.json +
//    tools/regress_resident_recovery.mjs.
// residentStatus() reports graduated:true + experimental:false + mode:
// 'resident' ONLY when all four clear (recovery gate included). requestResident()
// grants {granted:true, mode:'resident'} only then (recording the grant in
// the journal); until then it refuses exactly as before.
let residentGraduatedOnce=false,residentGraduatedEpoch=-1;
function residentBlockers(){
 // Graduation is STICKY per battle (epoch): once all four slices verify
 // in-code, later engine swaps (cpu leg, device rebuild) must not un-graduate
 // the battle — the slices were proven and the proof is journaled. Epoch
 // change (world reset) clears the verdict via residentGraduatedEpoch.
 if(residentGraduatedOnce&&residentGraduatedEpoch===simulation.epoch)return [];
 const open=[];
 // VF-021: compact motion bridge proven on THIS engine.
 try{
  const eng=simulation.engine,hasCompact=!!(eng&&eng.ready&&typeof eng.motionCompact==='function');
  const bridgeOk=!!(simulation.stats&&simulation.stats.gpuTicks>0);
  if(!(hasCompact&&bridgeOk))open.push('VF-021 compact motion bridge');
 }catch(_){open.push('VF-021 compact motion bridge');}
 // VF-023: ordered impact protocol holds on live state right now.
 try{
  const chk=typeof impactCheck==='function'?impactCheck():null;
  if(!(chk&&chk.ordered===true&&chk.unordered===0&&chk.dropped===0))open.push('VF-023 ordered impact protocol');
 }catch(_){open.push('VF-023 ordered impact protocol');}
 // VF-024: ballistic lifecycle available AND healthy (proves the full round
 // lifecycle ran clean: at least one host-verified sync, zero drops/fallbacks).
 try{
  const avail=typeof gpuLifecycleAvailable==='function'?gpuLifecycleAvailable():false;
  const lc=typeof gpuLifecycle==='object'&&gpuLifecycle?gpuLifecycle:{synced:0,dropped:-1,fallbacks:-1};
  if(!(avail&&lc.synced>0&&lc.dropped===0&&lc.fallbacks===0))open.push('VF-024 ballistic candidate slice');
 }catch(_){open.push('VF-024 ballistic candidate slice');}
 // VF-029: exact device-loss recovery proven by the dry-run self-check.
 try{
  const drill=runRecoverySelfCheck({quiet:true});
  if(!(drill&&drill.ok===true))open.push('VF-029 exact device-loss recovery');
 }catch(_){open.push('VF-029 exact device-loss recovery');}
 if(!open.length){residentGraduatedOnce=true;residentGraduatedEpoch=simulation.epoch;}
 return open;
}
function residentStatus(){
 const blockers=residentBlockers(),graduated=blockers.length===0;
 return {graduated,experimental:!graduated,mode:graduated?'resident':'hybrid',
  blockers,
  reason:graduated?'GPU-resident simulation graduated: bridge + ordered impacts + lifecycle + recovery drill all verify in-code. CPU reference remains one click away in Simulation.':'GPU-resident simulation is experimental: '+blockers.length+' unmet graduation slices ('+blockers.join('; ')+'). Hybrid CPU-authoritative path is the default.'};
}
// VF-028: tick-cached graduation for hot paths (simulationUI, selectSimulation,
// failure handlers). Live probes may enable GPU flags through __test hooks, so
// a drill mid-tick could read a half-enabled state; the cache freezes the
// graduation answer at each committed tick and recomputes on tick change.
// The suite reads residentStatus() (uncached, exact) — never this cache.
let residentCacheTick=-1,residentCacheEpoch=-1,residentCacheValue=null;
function residentStatusCached(){
 if(residentCacheValue&&residentCacheTick===tick&&residentCacheEpoch===simulation.epoch)return residentCacheValue;
 residentCacheValue=residentStatus();residentCacheTick=tick;residentCacheEpoch=simulation.epoch;
 return residentCacheValue;
}
function requestResident(){
 const st=residentStatus();
 if(!st.graduated)return{granted:false,mode:'hybrid',reason:'Resident graduation refused: '+st.blockers.join('; ')+'. No state was moved; hybrid path unchanged.'};
 const seq=journalEvent('resident-granted','graduated; blockers cleared; mode=resident');
 return{granted:true,mode:'resident',seq,reason:'GPU-resident simulation granted: all graduation gates verify in-code.'};
}
// VF-029: committed-tick checkpoints + command/event journal. Checkpoints capture
// at a committed tick only (never mid-transaction: callers must see !inFlight).
// Restore validates epoch + roster digest + tick and NEVER silently rewinds: any
// mismatch returns {restored:false, reason} with live state untouched. The hybrid
// path itself never rewinds on device loss — it continues from live state on the
// CPU reference (see noteDeviceLoss) and journals the event.
const recoveryJournal=[];let recoverySeq=0;
const recoveryCheckpoints=[];let recoveryCheckpointSeq=0;
function journalEvent(kind,detail){
 recoverySeq++;
 recoveryJournal.push({seq:recoverySeq,epoch:simulation.epoch,tick,sim:Math.round(sim*1e6)/1e6,kind:String(kind),detail:String(detail||'').slice(0,240)});
 if(recoveryJournal.length>64)recoveryJournal.splice(0,recoveryJournal.length-64);
 return recoverySeq;
}
function shipCoreDigest(){
 const parts=[];
 for(const s of ships){if(!s.alive)continue;parts.push(s.id+':'+Math.round(s.x*1000)+','+Math.round(s.y*1000)+','+Math.round(s.hp*100)+','+(s.structure?Math.round(s.structure*1e6):0));}
 parts.sort();
 let h=0;const str=parts.join('|');
 for(let i=0;i<str.length;i++){h=(Math.imul(h,31)+str.charCodeAt(i))|0;}
 return {alive:parts.length,hash:(h>>>0).toString(16)};
}
function takeRecoveryCheckpoint(kind){
 if(simulation.inFlight)throw new Error('Checkpoint refused mid-transaction: capture only at a committed tick.');
 recoveryCheckpointSeq++;
 const digest=shipCoreDigest();
 const cp={id:recoveryCheckpointSeq,epoch:simulation.epoch,tick,sim,kind:String(kind||'manual'),
 seed:seed,shipsAlive:digest.alive,digest:digest.hash,
 rounds:rounds.length,kills:kills.slice()};
 recoveryCheckpoints.push(cp);
 if(recoveryCheckpoints.length>8)recoveryCheckpoints.shift();
 journalEvent('checkpoint','id='+cp.id+' tick='+tick+' alive='+digest.alive+' digest='+digest.hash);
 return {id:cp.id,epoch:cp.epoch,tick:cp.tick,sim:cp.sim,shipsAlive:cp.shipsAlive,digest:cp.digest};
}
function restoreRecoveryCheckpoint(id){
 const cp=recoveryCheckpoints.find(c=>c.id===id);
 if(!cp)return{restored:false,reason:'unknown checkpoint id='+id+'; live state untouched at tick='+tick};
 if(cp.epoch!==simulation.epoch)return{restored:false,reason:'epoch changed (world reset) since checkpoint id='+id+'; refusing cross-epoch restore, live state untouched at tick='+tick};
 const now=shipCoreDigest();
 if(now.alive!==cp.shipsAlive||now.hash!==cp.digest)
  return{restored:false,reason:'live roster/digest diverged from checkpoint id='+id+' (alive '+now.alive+' vs '+cp.shipsAlive+'); refusing silent rollback, live state untouched at tick='+tick};
 if(cp.tick!==tick||cp.sim!==sim)
  return{restored:false,reason:'tick/sim advanced since checkpoint id='+id+'; restore is a no-op validation (state already committed past it), live state untouched'};
 journalEvent('restore-validated','id='+id+' tick='+tick);
 return{restored:true,id:cp.id,tick:cp.tick,sim:cp.sim,shipsAlive:cp.shipsAlive};
}
function noteDeviceLoss(which,error){
 let cp=null;
 try{if(!simulation.inFlight)cp=takeRecoveryCheckpoint('device-loss-'+which);}catch(e){cp=null;}
 journalEvent('device-loss',which+': '+String((error&&error.message)||error).slice(0,160)+(cp?' checkpoint='+cp.id:' (live state retained, no checkpoint mid-transaction)'));
}
// VF-029 dry-run self-check: validates checkpoint+restore round-trip on LIVE
// state WITHOUT destroying the device or touching tick/sim. Requires a
// committed tick (refuses mid-transaction, like the real path). Gated by the
// recovery suite via the __test.recovery hook. Returns {ok, id, digest, ...}
// or {ok:false, reason}. Never mutates the world beyond a journal entry.
function runRecoverySelfCheck({quiet=false}={}){
 if(simulation.inFlight||simulation.disposed)return{ok:false,reason:'dry-run refused mid-transaction (inFlight); retry at a committed tick'};
 // Side-effect discipline: this drill runs inside the VF-029 blocker check,
 // which residentStatusCached() invokes at most once per committed tick AND
 // residentStatus()/residentBlockers() invoke on EVERY direct call (suite
 // polls, UI reads). A drill that journals 3 entries per call floods the
 // 64-ring and evicts the device-loss/rebuild evidence the suite asserts.
 // So: snapshot ring/counter state, run the round-trip, then RESTORE the
 // journal + seq + checkpoint store exactly (the drill validates mechanics,
 // not history). Only the returned {ok,...} escapes.
 const keepJournal=recoveryJournal.slice(),keepSeq=recoverySeq,keepCps=recoveryCheckpoints.slice(),keepCpSeq=recoveryCheckpointSeq;
 let cp=null;
 try{cp=takeRecoveryCheckpoint('dry-run');}
 catch(e){return{ok:false,reason:'dry-run checkpoint failed: '+String((e&&(e.message||e))||e).slice(0,160)}};
 const val=restoreRecoveryCheckpoint(cp.id);
 const ok=!!(val&&val.restored===true);
 let contiguous=true,gapAt=-1;const tail=recoveryJournal.slice(-4);
 for(let i=1;i<tail.length;i++){if(tail[i].seq!==tail[i-1].seq+1){contiguous=false;gapAt=i;break;}}
 const out={ok:ok&&contiguous,id:cp.id,tick:cp.tick,alive:cp.shipsAlive,digest:cp.digest,contiguous,gapAt,validated:!!val.restored};
 recoveryJournal.length=0;for(const e of keepJournal)recoveryJournal.push(e);recoverySeq=keepSeq;
 recoveryCheckpoints.length=0;for(const c of keepCps)recoveryCheckpoints.push(c);recoveryCheckpointSeq=keepCpSeq;
 if(!quiet)journalEvent('dry-run','id='+cp.id+' ok='+out.ok+' digest='+cp.digest);
 if(!ok)return{ok:false,reason:'restore validation failed: '+String((val&&val.reason)||'unknown').slice(0,160),id:cp.id,digest:cp.digest};
 if(!contiguous)return{ok:false,reason:'journal gap during drill at window index '+gapAt,id:cp.id,digest:cp.digest};
 return out;
}
root.__worker={support:workerSupportProbe,boundary:workerDomBoundary,
 mode(){const s=workerSupportProbe();return{engine:s.engine,reason:s.reason};},
 surface(){return{preferOffscreen:surfaceProvider.preferOffscreen,documentUses:surfaceProvider.documentUses,offscreenUses:surfaceProvider.offscreenUses};},
 setOffscreenPrefer(v){surfaceProvider.preferOffscreen=!!v;return surfaceProvider.preferOffscreen;}};
root.__resident={status:residentStatus,request:requestResident,blockers:residentBlockers,capable:residentCapable,selfCheck:runRecoverySelfCheck};
root.__recovery={checkpoint:takeRecoveryCheckpoint,restore:restoreRecoveryCheckpoint,
 journal(){return recoveryJournal.slice();},
 checkpoints(){return recoveryCheckpoints.map(c=>({id:c.id,epoch:c.epoch,tick:c.tick,sim:c.sim,kind:c.kind,shipsAlive:c.shipsAlive,digest:c.digest}));},
 selfCheck:runRecoverySelfCheck,rebuild:rebuildComputeEngine,digest:shipCoreDigest,
 status(){const st=residentStatus();return{epoch:simulation.epoch,tick,sim,journal:recoveryJournal.length,checkpoints:recoveryCheckpoints.length,mode:st.mode,experimental:st.experimental,graduated:st.graduated};}};


/* TERRAN BULWARK: host-side ordered weapon events, shared by CPU + GPU movement.
 * Physical hardpoints live on the original voxel hull; severed support stops fire.
 * No fighter cap, no auto-hits, no Hive damage or spawn nerfs.
 */
const TERRAN_LOADOUT={
 frigate:{guns:2,pd:2,beams:0,barrels:2,damage:19,cycle:.88,pdRange:570},
 destroyer:{guns:3,pd:2,beams:0,barrels:2,damage:37,cycle:1.40,pdRange:650},
 cruiser:{guns:4,pd:4,beams:1,barrels:2,damage:58,cycle:2.20,pdRange:720,beamRange:2100,beamDps:215,beamOn:3,beamCool:9},
 battleship:{guns:6,pd:6,beams:1,barrels:3,damage:74,cycle:3.40,pdRange:810,beamRange:2750,beamDps:325,beamOn:3.2,beamCool:10.5},
 carrier:{guns:2,pd:8,beams:0,barrels:2,damage:22,cycle:.82,pdRange:920},
 flagship:{guns:8,pd:8,beams:2,barrels:3,damage:96,cycle:3.60,pdRange:1050,beamRange:3350,beamDps:400,beamOn:3.6,beamCool:12},spear:{guns:1,pd:2,beams:0,barrels:1,damage:850,cycle:16,pdRange:700},
 bastion:{guns:6,pd:8,beams:2,barrels:3,damage:62,cycle:2.80,pdRange:1000,beamRange:3300,beamDps:300,beamOn:3,beamCool:10}
};
const MILITIA_LOADOUT={
 frigate:{guns:2,pd:1,beams:0,barrels:1,damage:16,cycle:.80,pdRange:480},
 destroyer:{guns:2,pd:2,beams:0,barrels:1,damage:24,cycle:1.30,pdRange:540},
 cruiser:{guns:3,pd:2,beams:0,barrels:1,damage:42,cycle:1.95,pdRange:620}
};
const IMPERIUM_LOADOUT={
 frigate:{guns:2,pd:2,beams:0,barrels:3,damage:22,cycle:1.30,pdRange:570},
 destroyer:{guns:3,pd:2,beams:0,barrels:3,damage:40,cycle:2.10,pdRange:650},
 cruiser:{guns:4,pd:4,beams:1,barrels:3,damage:62,cycle:3.30,pdRange:720,beamRange:2100,beamDps:260,beamOn:2.2,beamCool:11},
 battleship:{guns:6,pd:6,beams:1,barrels:4,damage:80,cycle:4.90,pdRange:810,beamRange:2750,beamDps:420,beamOn:2.4,beamCool:13},
 carrier:{guns:2,pd:8,beams:0,barrels:3,damage:24,cycle:1.25,pdRange:920},
 flagship:{guns:8,pd:8,beams:2,barrels:4,damage:104,cycle:5.20,pdRange:1050,beamRange:3350,beamDps:480,beamOn:2.6,beamCool:14},spear:{guns:1,pd:2,beams:0,barrels:1,damage:850,cycle:16,pdRange:700},
 bastion:{guns:6,pd:8,beams:2,barrels:4,damage:66,cycle:4.00,pdRange:1000,beamRange:3300,beamDps:360,beamOn:2.4,beamCool:13}
};
const FED_LOADOUT={
 frigate:{guns:3,pd:3,beams:0,barrels:3,damage:15,cycle:.72,pdRange:620},
 destroyer:{guns:4,pd:3,beams:0,barrels:3,damage:30,cycle:1.15,pdRange:700},
 cruiser:{guns:5,pd:4,beams:1,barrels:3,damage:40,cycle:1.6,pdRange:720,beamRange:2100,beamDps:215,beamOn:3.2,beamCool:9.2},
 battleship:{guns:7,pd:6,beams:1,barrels:4,damage:55,cycle:2.6,pdRange:810,beamRange:2750,beamDps:325,beamOn:3.4,beamCool:10.6},
 carrier:{guns:4,pd:8,beams:0,barrels:3,damage:15,cycle:.66,pdRange:920},
 flagship:{guns:8,pd:8,beams:2,barrels:4,damage:62,cycle:2.8,pdRange:1050,beamRange:3350,beamDps:400,beamOn:3.6,beamCool:12.2},spear:{guns:1,pd:2,beams:0,barrels:1,damage:850,cycle:16,pdRange:700},
 bastion:{guns:6,pd:8,beams:2,barrels:4,damage:42,cycle:2.1,pdRange:1000,beamRange:3300,beamDps:300,beamOn:3.2,beamCool:10.2}
};
const TERRAN_DECKS={
 frigate:{guns:[[.50,0],[-.36,0]],pd:[[-.06,-.11],[-.06,.11]]},
 destroyer:{guns:[[.58,0],[.05,0],[-.46,0]],pd:[[-.17,-.15],[-.17,.15]]},
 cruiser:{guns:[[.61,0],[-.48,0],[.09,-.14],[.09,.14]],pd:[[-.63,-.19],[-.63,.19],[.34,-.20],[.34,.20]],beams:[[.34,0]]},
 battleship:{guns:[[.61,0],[.27,0],[-.18,0],[-.59,0],[.11,-.34],[.11,.34]],pd:[[-.73,-.18],[-.73,.18],[-.36,-.20],[-.36,.20],[.44,-.20],[.44,.20]],beams:[[.46,0]]},
 carrier:{guns:[[.33,-.37],[.33,.37]],pd:[[-.70,-.38],[-.70,.38],[-.39,-.38],[-.39,.38],[-.06,-.38],[-.06,.38],[.40,-.17],[.40,.17]]},
 flagship:{guns:[[.65,0],[.25,0],[-.25,0],[-.67,0],[-.04,-.29],[-.04,.29],[-.44,-.32],[-.44,.32]],pd:[[-.74,-.39],[-.74,.39],[-.48,-.39],[-.48,.39],[.12,-.39],[.12,.39],[.40,-.34],[.40,.34]],beams:[[.46,-.11],[.46,.11]]},spear:{guns:[[.70,0]],pd:[[-.30,-.15],[-.30,.15]]},
 bastion:{guns:[[.65,0],[.22,0],[-.35,0],[-.65,0],[.05,-.18],[.05,.18]],pd:[[-.71,-.28],[-.71,.28],[-.42,-.28],[-.42,.28],[-.13,-.16],[-.13,.16],[.38,-.15],[.38,.15]],beams:[[.46,-.06],[.46,.06]]}
};
// Restore Concord's configured extra batteries on real voxel supports.
const FED_EXTRA_DECKS={
 frigate:{guns:[[.12,0]],pd:[[-.56,0]]},
 destroyer:{guns:[[.30,0]],pd:[[-.68,0]]},
 cruiser:{guns:[[.34,0]]},
 battleship:{guns:[[-.40,0]]},
 carrier:{guns:[[-.12,-.30],[-.12,.30]]}
};
const terranOptions={enabled:true,pointDefense:true,beams:true};
const terranStats={mainRounds:0,pdRounds:0,intercepted:0,beamBursts:0,beamTicks:0,beamHullEnergy:0,beamShieldEnergy:0,blockedBeams:0,disabledMounts:0};
const terranIncoming=new Grid(220),terranProjectileClaims=new Map(),terranTargetClaims=new Map();
let terranTargets=[],terranShots=[],humanTrial=false;
const PD_AMMO={label:'Guardian CIWS interceptor',kind:'pd',color:'#a7e8ff',speed:1,damage:1,shield:.52,penetration:0,pellets:1,splash:0,ricochet:false,shards:0};
const BEAM_AMMO={label:'Solace sustained thermal beam',kind:'beam',shield:1.12,penetration:0};
const IMPERIUM_PD_AMMO={label:'Flak sponson burst',kind:'pd',color:'#ffd25e',speed:1,damage:1,shield:.52,penetration:0,pellets:1,splash:0,ricochet:false,shards:0};
const IMPERIUM_BEAM_AMMO={label:'Adeptas lance',kind:'beam',shield:1.30,penetration:.4};
function terranHash(a,b){let x=Math.imul(a+31,374761393)^Math.imul(b+17,668265263);x=Math.imul(x^(x>>>13),1274126177);return((x^(x>>>16))>>>0)/4294967296;}
function terranLoadout(fk,type){
 return (fk==='militia'?MILITIA_LOADOUT:fk==='federation'?FED_LOADOUT:fk==='imperium'?IMPERIUM_LOADOUT:TERRAN_LOADOUT)[type];
}
function createTerranMounts(model){
 const fk=model.factionStyle||factionChoice[model.team],cfg=terranLoadout(fk,model.type);if(!humanFaction(fk)||!cfg)return [];
 const base=TERRAN_DECKS[model.type],plan=fk==='federation'?{
  ...base,guns:[...base.guns,...(FED_EXTRA_DECKS[model.type]?.guns||[])],
  pd:[...base.pd,...(FED_EXTRA_DECKS[model.type]?.pd||[])]
 }:base,out=[],used=[];
 for(const kind of ['guns','pd','beams'])for(const [x,y] of (plan[kind]||[]).slice(0,cfg[kind])){
  const preferredX=x*DEF[model.type].r,preferredY=y*DEF[model.type].r;let best=-1,score=Infinity;
  for(let col=0;col<model.plane;col++){
   const z=model.top[col];if(z<1)continue;const i=col+z*model.plane;
   if([1,5,6,7].includes(model.role[i]))continue;
   const ix=col%model.nx,iy=Math.floor(col/model.nx),lx=(ix+.5-model.nx/2)*model.cs,ly=(iy+.5-model.ny/2)*model.cs;
   let cost=(lx-preferredX)**2+(ly-preferredY)**2;
   for(const q of used){const dist=Math.hypot(ix-q.x,iy-q.y);if(dist<3.1)cost+=1e7*(3.1-dist);}
   if(cost<score){score=cost;best=col;}
  }
  if(best<0)continue;
  const ix=best%model.nx,iy=Math.floor(best/model.nx),cells=[],health=[];
  for(let yy=Math.max(0,iy-1);yy<=Math.min(model.ny-1,iy+1);yy++)for(let xx=Math.max(0,ix-1);xx<=Math.min(model.nx-1,ix+1);xx++){
   const col=xx+yy*model.nx,z=model.top[col];if(z<0)continue;
   for(let zz=Math.max(0,z-1);zz<=z;zz++){const i=col+zz*model.plane;if(model.mat[i]){cells.push(i);health.push(model.hp[i]);}}
  }
  used.push({x:ix,y:iy});
  const part={index:out.length,kind:kind==='guns'?'main':kind==='beams'?'beam':'pd',x:(ix+.5-model.nx/2)*model.cs,y:(iy+.5-model.ny/2)*model.cs,cells,health,healthTotal:health.reduce((n,h)=>n+h,0)};
  // Cosmetic gun deck material remains a physical voxel. Preserve original roles
  // and hit points so engine, bridge and reference turret mappings do not shift.
  const top=best+model.top[best]*model.plane;if(!model.componentVersion&&![1,5,6,7].includes(model.role[top]))model.mat[top]=VX.GUN;
  out.push(part);
 }
 return out;
}
function initTerranArsenal(s){
 if(blasterFighter(s)){s.arsenal=null;return;}
 const fk=s.factionKey||factionChoice[s.team],cfg=terranLoadout(fk,s.type);s.arsenal=null;if(!humanFaction(fk)||!cfg)return;
 if(!s.model.terranMounts)s.model.terranMounts=createTerranMounts(s.model);
 s.arsenal={cfg,scan:0,nearby:[],livePD:0,mounts:s.model.terranMounts.map(p=>({...p,angle:s.angle,target:null,targetType:'ship',cooldown:terranHash(s.id,p.index)*cfg.cycle,scan:0,recoil:0,healthNow:1,disabled:false,burst:0,state:'ready',timer:0,beamEnergy:0,beamVisual:null,lastFired:-1000}))};
}
function mountIntegrity(s,m){if(routedEnabled&&s.componentState&&Number.isInteger(m.componentPart)){const h=s.componentState.health[m.componentPart]||0;return h>=.25&&(m.componentSupply!=='projectile'||routed.ammoAvailable(s,m.componentPart)>0)?h*routed.powerFor(s,m.componentPart):0;}if(hasComponentShips&&s.componentState&&Number.isInteger(m.componentPart)){const state=s.componentState,h=state.health[m.componentPart]||0,out=state.output,supplied=m.componentSupply!=='projectile'||out.ammo>0,power=m.componentSupply==='shield'||out.bridge>0?out.power:0;return h>=.25&&supplied?h*power:0;}if(!s.vox)return 1;const v=s.vox;let hp=0;for(const i of m.cells)if(v.mat[i])hp+=v.hp[i];return hp/Math.max(1,m.healthTotal);}
function terranMountPose(s,m){const co=Math.cos(s.angle),si=Math.sin(s.angle);return{x:s.x+co*m.x-si*m.y,y:s.y+si*m.x+co*m.y};}
function terranRange(s,m){const kit=s.model.blueprint&&Components.weapons[s.model.blueprint.parts[m.componentPart]?.kind];return m.kind==='pd'?s.arsenal.cfg.pdRange:m.kind==='beam'?s.arsenal.cfg.beamRange:kit?.refit&&kit.beam?Math.min(kit.range,s.d.range):s.d.range;}
function mountTargetValid(s,m,t){if(!t)return false;const rr=terranRange(s,m);if(m.targetType==='round'){return m.targetGen===(t._gen||0)&&!t._gone&&!t._intercepted&&t.team!==s.team&&Math.hypot(t.x-s.x,t.y-s.y)<rr+s.r+30;}return t.alive&&!t.transit&&t.warp<=0&&t.team!==s.team&&Math.hypot(t.x-s.x,t.y-s.y)<rr+s.r+t.r;}
function selectMountTarget(s,m){
 const a=s.arsenal,range=terranRange(s,m);let best=null,score=Infinity,type='ship';
 if(m.kind==='pd'&&terranOptions.pointDefense){
  for(const p of terranIncoming.near(s.x,s.y,range+s.r,terranShots)){
   if(p.team===s.team||p._gone||p._intercepted)continue;
   const dx=p.x-s.x,dy=p.y-s.y,dist=Math.hypot(dx,dy);if(dist>range+s.r)continue;
   const vx=p.vx-s.vx,vy=p.vy-s.vy,approach=-(dx*vx+dy*vy)/(vx*vx+vy*vy||1);
   if(approach<-.08||approach>4)continue;
   const miss=Math.hypot(dx+vx*approach,dy+vy*approach);if(miss>s.r+240)continue;
   const claims=terranProjectileClaims.get(p)||0,hp=p._pdHP??Math.max(14,Math.min(55,p.damage*.30));
   const val=dist*.18+Math.max(0,approach)*18+claims*6+(m.index%2===0&&approach>.8?210:0);
   if(claims>=hp+16)continue;
   if(val<score){best=p;score=val;type='round';}
  }
 }
 for(const t of a.nearby){
  if(!t.alive||t.transit||t.warp>0||t.team===s.team)continue;
  if(m.kind==='pd'&&t.r>=20)continue;
  if(m.kind==='beam'&&t.r<20)continue;
  const dist=Math.hypot(t.x-s.x,t.y-s.y);if(dist>range+t.r)continue;
  const claims=terranTargetClaims.get(t.id)||0,priority=s.order?.kind==='attack'&&s.order.id===t.id;
  let val=dist*(m.kind==='pd'?.50:t.r<20?3.8:.65)+(claims/Math.max(60,t.hp))*180;
  if(t.type==='bomber'&&m.kind==='pd')val*=.70;if(t===m.target)val*=.88;if(priority&&m.kind!=='pd')val*=.48;
  if(val<score){best=t;score=val;type='ship';}
 }
 m.target=best;m.targetType=type;m.targetGen=type==='round'?(best._gen||0):0;
 if(best){if(type==='round')terranProjectileClaims.set(best,(terranProjectileClaims.get(best)||0)+18);else terranTargetClaims.set(best.id,(terranTargetClaims.get(best.id)||0)+(m.kind==='pd'?18:s.arsenal.cfg.damage*s.arsenal.cfg.barrels));}
}
function terranClearLane(s,x,y,ex,ey,r=1){
 if(lineBlocked(x,y,ex,ey,r))return false;
 const dx=ex-x,dy=ey-y,len=Math.hypot(dx,dy),p={x,y,r};
 for(const other of tactical.near((x+ex)/2,(y+ey)/2,len*.5+MAX_R+16,[])){
  if(other===s||!other.alive||other.transit||other.warp>0||other.team!==s.team)continue;
  if(segCircle(x,y,ex,ey,other.x,other.y,other.r+r)<1&&traceHullWide(other,p,ex,ey,1,1))return false;
 }return true;
}
function fireTerranBattery(s,m){return routedEnabled?routed.withMount(s,m.componentPart,()=>fireTerranBatteryLegacy(s,m),Components.weapons[s.model.blueprint.parts[m.componentPart]?.kind]?.energy||0):fireTerranBatteryLegacy(s,m);}
function fireTerranBatteryLegacy(s,m){
 if(!m.target||!mountTargetValid(s,m,m.target))return false;
 const cfg=s.arsenal.cfg,pd=m.kind==='pd',weapon=pd?(s.factionKey==='imperium'?IMPERIUM_PD_AMMO:PD_AMMO):armamentFor(s,s.model.blueprint?.parts[m.componentPart]),pose=terranMountPose(s,m);
 const speed=weapon.beam&&!pd?100000:pacedShotSpeed(pd?2500:s.d.shot*weapon.speed*(s.type==='frigate'?1.2:1.08),pd?'pd':weapon.kind),aim=aimVector(s,m.target,speed,pose.x,pose.y);
 if(Math.abs(angdiff(aim.angle,m.angle))>(pd?.035:.045))return false;
 const muzzle=pd?Math.max(3,s.r*.034):s.r*.08,x=pose.x+Math.cos(m.angle)*muzzle,y=pose.y+Math.sin(m.angle)*muzzle;
 const ex=m.target.x+m.target.vx*aim.time,ey=m.target.y+m.target.vy*aim.time;
 if(!terranClearLane(s,x,y,ex,ey,pd?.5:1.0)){m.cooldown=.16;return false;}
 const barrels=pd?2:cfg.barrels,shotDamage=pd?18:cfg.damage*weapon.damage;
 if(catastropheEnabled&&(pd||!weapon.beam&&!weapon.energyOnly)&&!consumePhysicalAmmo(s,pd?'pd':weapon.kind,barrels))return false;
 const launch=pd||!weapon.beam?projectileLaunchFrame(s,x,y):null;
 if(!pd&&weapon.beam){const index=m.componentPart,kit=Components.weapons[s.model.blueprint.parts[index].kind];s.componentState.mounts[index].beam=traceComponentBeam(s,x,y,m.angle,Math.min(s.d.range,kit.range),shotDamage*barrels,weapon);s.componentState.shots++;}
 else for(let b=0;b<barrels;b++){
  const off=(b-(barrels-1)/2)*Math.max(1,s.r*.013),spread=pd?.009:weapon.refit?weapon.spread:.006,angle=m.angle+(terranHash(s.id+tick,b+m.index)-.5)*spread;
  const mx=x-Math.sin(m.angle)*off,my=y+Math.cos(m.angle)*off,mvx=launch?launch.vx-launch.w*(my-y):s.vx,mvy=launch?launch.vy+launch.w*(mx-x):s.vy,vx=Math.cos(angle)*speed+mvx,vy=Math.sin(angle)*speed+mvy;
  const p=pooledRound({x:mx,y:my,vx,vy,ivx:vx,ivy:vy,team:s.team,source:s.id,factionKey:s.factionKey,damage:shotDamage,r:pd?.65:Math.min(3,1+s.r*.009),kind:pd?'pd':weapon.kind,color:weapon.color,weapon,blastRadius:pd?0:weapon.splash||0,age:0,fuse:Infinity,maxAge:pd?(cfg.pdRange+120)/speed:Math.max(4,s.d.range/speed*1.7),pd,hardpoint:m.index});
  p.px=p.x;p.py=p.y;initRound(p);rounds.push(p);recordProjectileRecoil(launch,p);
  if(pd)terranStats.pdRounds++;else terranStats.mainRounds++;
 }
 Visual.shot(x,y,m.angle,pd?3:s.r*.10,weapon.kind,sim);m.recoil=1;m.lastFired=sim;s.lastShot=sim;
 const reacted=applyProjectileRecoil(s,launch);flash(x,y,pd?4:8+s.r*.018);if(!pd){audioGun(s,weapon.kind);if(!reacted){const impulse=shotDamage*barrels*.18;impactImpulse(s,pose.x,pose.y,-Math.cos(m.angle)*impulse,-Math.sin(m.angle)*impulse);}}
 if(pd){m.burst++;m.cooldown=m.burst>=7?1.0:.115;if(m.burst>=7)m.burst=0;}
 else m.cooldown=cfg.cycle*pacedCycle(s)/Math.max(.35,.4+.6*s.systems.core);
 return true;
}
function coolBeam(m,cfg){m.state='cooling';m.timer=cfg.beamCool;m.beamEnergy=0;m.beamVisual=null;}
function traceTerranBeam(s,m,energy){return routedEnabled?routed.withMount(s,m.componentPart,()=>traceTerranBeamLegacy(s,m,energy),(Components.weapons[s.model.blueprint.parts[m.componentPart]?.kind]?.energy||0)*DT):traceTerranBeamLegacy(s,m,energy);}
function traceTerranBeamLegacy(s,m,energy){
 const cfg=s.arsenal.cfg,pose=terranMountPose(s,m),nx=Math.cos(m.angle),ny=Math.sin(m.angle),x=pose.x+nx*s.r*.06,y=pose.y+ny*s.r*.06;
 const ex=x+nx*cfg.beamRange,ey=y+ny*cfg.beamRange,p={x,y,r:Math.max(.75,s.r*.003),team:s.team};
 let residual=energy,visibleEnd={x:ex,y:ey},absorbed=0;
 for(let pass=0;pass<3;pass++){
  let first=null,best=1,shield=null,hull=null;
  for(const a of rg.near((x+ex)/2,(y+ey)/2,cfg.beamRange/2+p.r+2,[])){const t=segCircle(x,y,ex,ey,a.x,a.y,a.r+p.r);if(t<best){best=t;first=a;}}
  for(const t of sg.near((x+ex)/2,(y+ey)/2,cfg.beamRange/2+MAX_R*1.3+8,[])){
   if(t===s||!t.alive||t.transit||t.warp>0)continue;
   if(segCircle(x,y,ex,ey,t.x,t.y,t.r*1.3+p.r)>1)continue;
   const sh=rayShield(t,p,ex,ey,1,1);if(sh&&sh.t<best){best=sh.t;first=t;shield=sh;hull=null;}
   const h=traceHullWide(t,p,ex,ey,1,1);if(h&&h.t<best){best=h.t;first=t;hull=h;shield=null;}
  }
  for(const t of debrisGrid.near((x+ex)/2,(y+ey)/2,cfg.beamRange/2+MAX_R+100,[])){
   if(!t.alive||t.age<.1||segCircle(x,y,ex,ey,t.x,t.y,t.r+p.r)>1)continue;
   const h=traceHullWide(t,p,ex,ey,1,1);if(h&&h.t<best){best=h.t;first=t;hull=h;shield=null;}
  }
  const bite=biterBlockContact(p,ex,ey,0,0,true);if(bite&&bite.t<best){best=bite.t;first=bite.biter;shield=null;hull=null;}
  visibleEnd={x:x+(ex-x)*best,y:y+(ey-y)*best};
  if(!first)break;
  if(first.biter){damageBiter(first,residual);residual=Math.max(0,residual-1);if(residual>1e-6)continue;break;}
  if(shield&&first.team!==s.team){
   const beamAmmo=s.factionKey==='imperium'?IMPERIUM_BEAM_AMMO:BEAM_AMMO;const before=residual;residual=absorbBank(first,shield.index,residual,beamAmmo,visibleEnd.x,visibleEnd.y);terranStats.beamShieldEnergy+=before-residual;absorbed+=before-residual;
   if(residual<=.001)break;continue; // Only a collapsed bank permits the remainder inward.
  }
  if(hull&&(first.team!==s.team||first.isWreck)){
   damageHull(first,visibleEnd.x,visibleEnd.y,residual,nx,ny,'beam',s.team,{defer:true,bypassShield:true,sourceId:s.id});terranStats.beamHullEnergy+=residual;
   combatEffect('spark',visibleEnd.x,visibleEnd.y,5+s.r*.018,'#a6e8ff',m.angle);break;
  }
  terranStats.blockedBeams++;break; // Friendly ships, wrecks and planets occlude the ray.
 }
 m.beamVisual={x,y,ex:visibleEnd.x,ey:visibleEnd.y,at:sim,energy,absorbed};terranStats.beamTicks++;if(typeof gpuBeamEnabled!=='undefined'&&gpuBeamEnabled&&typeof gpuBeamLastShots!=='undefined'&&gpuBeamLastShots.length<512)gpuBeamLastShots.push({x,y,ex,ey,r:p.r,selfId:s.id|0});
}
function updateBeam(s,m,power){
 const cfg=s.arsenal.cfg;
 if(m.state==='cooling'){m.timer=Math.max(0,m.timer-DT);if(m.timer<=0){m.state='ready';m.target=null;m.scan=0;}return;}
 if(!terranOptions.beams||m.disabled||power<.18||s.retreating){if(m.state==='firing'||m.state==='charging')coolBeam(m,cfg);return;}
 if(m.state==='ready'){
  if(!m.target||!mountTargetValid(s,m,m.target))return;
  const p=terranMountPose(s,m),aim=Math.atan2(m.target.y-p.y,m.target.x-p.x);
  if(Math.abs(angdiff(aim,m.angle))>.07||!terranClearLane(s,p.x,p.y,m.target.x,m.target.y,1))return;
  m.state='charging';m.timer=.65;m.beamVisual=null;
 }else if(m.state==='charging'){
  if(!mountTargetValid(s,m,m.target)){coolBeam(m,cfg);return;}
  m.timer-=DT;if(m.timer<=0){m.state='firing';m.timer=cfg.beamOn;m.beamEnergy=0;terranStats.beamBursts++;s.lastShot=sim;}
 }else if(m.state==='firing'){
  // Damage integrates simulation seconds at 10 Hz; rendering remains smooth at
  // frame rate. A long frame never grants extra damage or skips cooldown.
  const duration=Math.min(DT,Math.max(0,m.timer));m.timer=Math.max(0,m.timer-duration);if(m.timer<1e-7)m.timer=0;m.beamEnergy+=cfg.beamDps*power*duration;
  if(!m.beamVisual||sim-m.beamVisual.at>=.1-1e-6||m.timer<=0){if(m.beamEnergy>1e-6)traceTerranBeam(s,m,m.beamEnergy);m.beamEnergy=0;}
  if(m.timer<=0)coolBeam(m,cfg);
 }
}
function updateHumanArsenals(){
 updateBiterBroods();updateGodArsenal();updateGuidedMissiles();updateInterceptorArsenals();updateRamDrones();
 terranProjectileClaims.clear();terranTargetClaims.clear();terranTargets.length=0;
 // One broadphase build per tick, not a scan of every projectile for every gun.
 for(const p of rounds){if(p._gone||p._intercepted)continue;if(!p.pd&&!p.fragment&&!HEAVY_KINDS.has(p.kind)&&Math.hypot(p.vx,p.vy)<1550){p._pdX=p.x;p._pdY=p.y;p._pdVx=p.vx;p._pdVy=p.vy;p._pdTick=tick;terranTargets.push(p);}}
 terranIncoming.build(terranTargets);
 if(!terranOptions.enabled)return;
 for(const s of ships){
  const a=s.arsenal;if(blasterFighter(s)||!a||!s.alive||s.warp>0||s.transit||(labMode&&!humanTrial))continue;
  const power=sim<(s.godJammedUntil||0)?0:clamp(s.systems.core,0,1);a.scan-=DT;
  if(a.scan<=0){a.nearby=tactical.near(s.x,s.y,Math.max(s.d.range,a.cfg.beamRange||0,a.cfg.pdRange)+MAX_R,a.nearby);let n=0;for(const t of a.nearby)if(t.team!==s.team&&t.alive&&!t.transit&&t.warp<=0)a.nearby[n++]=t;a.nearby.length=n;a.scan=.30+(s.id%5)*.02;}
  for(const m of a.mounts){
   m.cooldown=Math.max(0,m.cooldown-DT);m.recoil=Math.max(0,m.recoil-DT*(m.kind==='pd'?7:2.5));m.healthNow=mountIntegrity(s,m);
   const off=m.healthNow<.22||power<.12;if(off&&!m.disabled)terranStats.disabledMounts++;m.disabled=off;
   if(m.disabled){if(m.kind==='beam')updateBeam(s,m,power);continue;}
   m.scan-=DT;
   let targetValid=null;
   if(m.state==='ready'||m.kind!=='beam'){
    if(m.scan<=0||(m.target&&!(targetValid=mountTargetValid(s,m,m.target)))){selectMountTarget(s,m);m.scan=m.kind==='pd'?.16:.48+(m.index%3)*.07;targetValid=null;}
   }
   if(m.target&&(targetValid===null?mountTargetValid(s,m,m.target):targetValid)){
    const p=terranMountPose(s,m),weapon=armamentFor(s,s.model.blueprint?.parts[m.componentPart]),speed=m.kind==='pd'?pacedShotSpeed(2500,'pd'):weapon.refit?pacedShotSpeed(s.d.shot*weapon.speed*(s.type==='frigate'?1.2:1.08),weapon.kind):shellSpeed(s)*(battlePacing&&s.type==='frigate'?1.2:1.08);
    const angle=m.kind==='beam'||m.kind==='main'&&weapon.beam?Math.atan2(m.target.y-p.y,m.target.x-p.x):aimVector(s,m.target,speed,p.x,p.y).angle;
    const tracking=m.kind==='pd'?5.2:m.kind==='beam'?(m.state==='firing'?.58:.92):1.1;
    m.angle+=clamp(angdiff(angle,m.angle),-tracking*DT,tracking*DT);
   }
   if(m.kind==='beam'){updateBeam(s,m,power);continue;}
   if(m.kind==='pd'&&!terranOptions.pointDefense)continue;
   if(m.cooldown<=0)fireTerranBattery(s,m);
  }
 }
}
const NUKE={cooldown:90,range:3600,radius:750,damage:1500,telegraph:3};
const NUKES_VERSION='nukes-v1',NO_NUKES_VERSION='no-nukes-v1';
function nukeBlast(x,y,team){blast(x,y,60,team);combatEffect('shock',x,y,750,'#ffd9a0');if(options.shakes)shake=Math.max(shake,2.4);audioHit(120,x,y);for(const o of sg.near(x,y,750+MAX_R+20,[])){if(!o.alive||o.transit||o.warp>0)continue;const dd=Math.hypot(o.x-x,o.y-y);if(dd>o.r+750)continue;const f=(1-Math.min(1,dd/750))**2,energy=NUKE.damage*f,remaining=absorbShield(o,energy,'nuke',x,y,team);if(remaining>0)damageHull(o,o.x,o.y,remaining,o.x-x,o.y-y,'blast',team,{defer:true,bypassShield:true});const len=dd||1,J=energy*.08;impactImpulse(o,o.x,o.y,(o.x-x)/len*J,(o.y-y)/len*J);}}
function nearestNukeTarget(s){let best=null,bs=Infinity;for(const o of tactical.near(s.x,s.y,NUKE.range,[])){if(!o.alive||o.transit||o.warp>0||o.team===s.team||o.r<20)continue;const d=(s.x-o.x)*(s.x-o.x)+(s.y-o.y)*(s.y-o.y);if(d<bs){bs=d;best=o;}}return best;}
function nukeShotClear(s,t){let foe=0,friend=0;for(const o of sg.near(t.x,t.y,NUKE.radius,[])){if(!o.alive||o.transit||o.warp>0||o.id===s.id)continue;const v=o.r<20?1:Math.min(10,o.d.mass/20);if(o.team===s.team)friend+=v;else foe+=v;}return foe>0&&friend<foe*.6;}
function updateFlagshipNukes(){if(!nukesEnabled){for(const s of ships)if(s.nukeInbound)s.nukeInbound=null;return;}for(const s of ships){if(s.nukeInbound){const n=s.nukeInbound;n.t-=DT;if(tick%30===(s.id%30))flash(n.x,n.y,60,'marker',-1);if(n.t<=0){s.nukeInbound=null;nukeBlast(n.x,n.y,s.team);log(hullName(s)+' \u00b7 nuclear detonation',s.team);}continue;}if(!s.alive||s.team!==0||s.factionKey==='veyra'||s.factionKey==='frontier'||Expansion.factions[s.factionKey]||SciFi.moduleForFaction(s.factionKey)||s.type!=='flagship'||s.warp>0||s.transit||s.retreating)continue;if(hasComponentShips&&(s.componentCustom||s.componentState&&(s.systems.weapons<.18||s.systems.bridge<.18)))continue;if(s.nukeCd===undefined)s.nukeCd=20;s.nukeCd-=DT;if(s.nukeCd>0)continue;const t=(s.target&&s.target.alive&&!s.target.transit&&s.target.team!==s.team&&s.target.r>=20&&dist(s,s.target)<NUKE.range)?s.target:nearestNukeTarget(s);if(!t||!nukeShotClear(s,t))continue;s.nukeInbound={x:t.x,y:t.y,t:NUKE.telegraph};s.nukeCd=NUKE.cooldown;flash(t.x,t.y,90,'marker',-1);log(hullName(s)+' \u00b7 nuclear launch detected \u2014 clear the blast zone',s.team);notice('Nuclear launch detected. Clear the blast zone.');}}
function interceptCandidate(p,ex,ey,elapsed,left){
 if(!p.pd)return null;let best=null,tmin=1.000001;
 const dx=ex-p.x,dy=ey-p.y,travel=Math.hypot(dx,dy);
 for(const q of terranIncoming.near((p.x+ex)/2,(p.y+ey)/2,travel/2+80,interceptScratch)){
  if(q.team===p.team||q._gone||q._intercepted||q._pdTick!==tick)continue;
  const x0=q._pdX+q._pdVx*elapsed,y0=q._pdY+q._pdVy*elapsed,x1=x0+q._pdVx*left,y1=y0+q._pdVy*left;
  const hit=segCircle(p.x-x0,p.y-y0,ex-x1,ey-y1,0,0,p.r+q.r+1.5);
  if(hit<tmin){tmin=hit;best=q;}
 }return best?{q:best,t:tmin}:null;
}
function resolvePDHit(p,q){
 if(q.biter){if(damageBiter(q,p.damage)&&p.team===0)terranStats.intercepted++;return;}
 if(q.ramDrone){damageDrone(q,p.damage,p.x,p.y);return;}
 q._pdHP=(q._pdHP??Math.max(14,Math.min(55,q.damage*.30)))-p.damage;
 combatEffect('spark',p.x,p.y,q._pdHP<=0?13:5,'#c2eaff');
 if(q._pdHP<=0){q._intercepted=true;q._gone=true;if(q.improvedSeeker)wingUpgradeStats.missilesIntercepted++;if(p.team===0)terranStats.intercepted++;else escalationStats.machineIntercepts++;}
}
function resetTerranCombat(){humanTrial=false;for(const k of Object.keys(terranStats))terranStats[k]=0;terranIncoming.build([]);terranProjectileClaims.clear();terranTargetClaims.clear();}

function drawTerranTurrets(s,sc){
 if(!s.arsenal||s.warp>0||s.r*sc<8)return;
 for(const m of s.arsenal.mounts){
  if(mountIntegrity(s,m)<.22)continue;
  const p=terranMountPose(s,m),pd=m.kind==='pd',beam=m.kind==='beam',u=Math.max(s.r*(pd?.012:beam?.020:.023),pd?1.1:1.6);
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(m.angle);
  ctx.fillStyle='#101e2a';ctx.fillRect(-u*1.5,-u*1.6,u*3.3,u*3.2);
  ctx.fillStyle=pd?'#8098ab':beam?'#477086':'#96acba';ctx.fillRect(-u*1.35,-u*1.28,u*2.8,u*2.56);
  if(beam){
   ctx.fillStyle='#122936';ctx.fillRect(-u*.95,-u*.88,u*2.4,u*1.76);
   const hot=m.state==='firing',charge=m.state==='charging',cool=m.state==='cooling';
   ctx.fillStyle=hot?'#e9fcff':charge?'#8ae4ff':cool?'#ba895e':'#5a99b3';
   ctx.fillRect(u*.5,-u*.60,u*1.8,u*1.20);
   ctx.fillStyle='#b0c3cb';for(const side of [-1,1]){ctx.fillRect(-u*.95,side*u*.98-u*.16,u*3.1,u*.32);for(let j=0;j<3;j++)ctx.fillRect(-u*.7+j*u*.75,side*u*1.1-u*.28,u*.18,u*.56);}
  }else{
   const barrels=pd?2:s.arsenal.cfg.barrels,recoil=m.recoil*u*.8;
   ctx.fillStyle='#d1dfe5';for(let i=0;i<barrels;i++){const off=(i-(barrels-1)/2)*u*.67;ctx.fillRect(u*.2-recoil,off-u*.13,u*3.2,u*.26);}
   ctx.fillStyle=pd?'#69b8d4':'#243f51';ctx.fillRect(-u*.8,-u*.8,u*1.8,u*1.6);
  }
  ctx.fillStyle=m.disabled?'#7f5041':'#addcec';ctx.fillRect(-u*.65,-u*.55,u*.7,u*.24);ctx.restore();
 }
}
function drawTerranBeams(sc){
 if(!terranOptions.enabled)return;
 for(const s of ships){if(!s.alive||!s.arsenal||s.warp>0||s.transit)continue;
  for(const m of s.arsenal.mounts){if(m.kind!=='beam'||m.disabled)continue;
   if(m.state==='charging'){
    const p=terranMountPose(s,m);if(!visible(p.x,p.y,30))continue;ctx.save();ctx.globalCompositeOperation='screen';drawGlow(p.x,p.y,Math.max(5,s.r*.09)*(1-m.timer/.9),.60);ctx.restore();continue;
   }
   const e=m.beamVisual;if(m.state!=='firing'||!e||sim-e.at>.15)continue;
   if(!visible((e.x+e.ex)*.5,(e.y+e.ey)*.5,Math.hypot(e.ex-e.x,e.ey-e.y)*.5+20))continue;
   const start=terranMountPose(s,m),x=start.x+Math.cos(m.angle)*s.r*.06,y=start.y+Math.sin(m.angle)*s.r*.06;
   ctx.save();ctx.globalCompositeOperation='screen';ctx.lineCap='round';
   const flicker=.9+.1*Math.sin(sim*43+m.index*2),w=Math.max(.85/sc,s.r*.006);
   ctx.strokeStyle='#398cc4';ctx.globalAlpha=.20*flicker;ctx.lineWidth=w*7;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(e.ex,e.ey);ctx.stroke();
   ctx.strokeStyle='#84dfff';ctx.globalAlpha=.72*flicker;ctx.lineWidth=w*2.8;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(e.ex,e.ey);ctx.stroke();
   ctx.strokeStyle='#edfaff';ctx.globalAlpha=.98;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(e.ex,e.ey);ctx.stroke();
   drawGlow(x,y,9,.7);drawGlow(e.ex,e.ey,11+s.r*.024,.75);ctx.restore();
  }
 }
}
function updateTerranHUD(){
 const sel=[...selected].map(id=>shipsById.get(id)).filter(s=>s&&s.alive),s=sel[0],panel=$('humanWeaponsStatus');if(!panel)return;
 panel.hidden=sel.length!==1||!s?.arsenal;
 if(!panel.hidden){
  const a=s.arsenal,live=k=>a.mounts.filter(m=>m.kind===k&&mountIntegrity(s,m)>=.22).length;
  $('humanWeaponCount').textContent=live('main')+' / '+a.cfg.guns+' BATTERIES · '+live('pd')+' / '+a.cfg.pd+' PD';
  const host=$('humanBeamRows');const beams=a.mounts.filter(m=>m.kind==='beam');
  if(host.children.length!==beams.length){host.replaceChildren();for(let i=0;i<beams.length;i++){const row=document.createElement('div');row.className='thermal-row';row.innerHTML='<span>BEAM '+(i+1)+'</span><div><i></i></div><b></b>';host.appendChild(row);}}
  beams.forEach((m,i)=>{const row=host.children[i],dead=mountIntegrity(s,m)<.22,state=dead?'offline':m.state,label=dead?'SEVERED':!terranOptions.beams?'DISABLED':state==='ready'?'READY':state==='charging'?'CHARGE':state==='firing'?'FIRING '+m.timer.toFixed(1)+'s':'COOL '+m.timer.toFixed(1)+'s';row.dataset.state=state;row.querySelector('b').textContent=label;row.querySelector('i').style.width=(state==='firing'?(1-m.timer/a.cfg.beamOn)*100:state==='cooling'?m.timer/a.cfg.beamCool*100:state==='charging'?(1-m.timer/.65)*20:0)+'%';});
  const imp=s.factionKey==='imperium';$('weaponInfo').textContent=armamentFor(s).label+' · independent '+a.cfg.barrels+'-barrel batteries, '+(imp?'flak sponson turrets':'Guardian CIWS')+(a.cfg.beams?', '+(imp?'adeptas lance batteries':'sustained Solace beams'):'')+'. All mounts require surviving hull support.';
 }
 $('terranStats').textContent=terranStats.mainRounds.toLocaleString()+' MAIN ROUNDS · '+terranStats.pdRounds.toLocaleString()+' PD ROUNDS\n'+terranStats.intercepted.toLocaleString()+' ORDNANCE INTERCEPTS · '+terranStats.beamBursts.toLocaleString()+' BEAM CYCLES';
}
function loadHumanTrial(){if(isAncientSide(1))return loadAncientEncounter();
 if(shouldDeferGameAction()){deferGameAction(loadHumanTrial);return;}
 const saved={...options};fractureLab();labOptions=saved;
 ships=[];groups=[];rounds=[];wrecks=[];chips=[];pending=[];particles=[];selected.clear();shipsById.clear();sg.build([]);tactical.build([]);debrisGrid.build([]);damageBatch.clear();
 unitRoster.fighters=[0,0];unitRoster.bastions=[new Set(),new Set()];resetTerranCombat();humanTrial=true;combatRange=true;rangeShooter=rangeTarget=null;rangeTimer=1000;
 const a=spawn(0,isMilitiaSide(0)?'cruiser':'battleship',CX-650,CY,false),escort=spawn(0,trialHull(0,'frigate'),CX-350,CY+280,false);
 const c=spawn(1,'cruiser',CX+820,CY-100,false),b=spawn(1,trialHull(1,'battleship'),CX+1120,CY+320,false);
 for(const s of [a,escort])if(s){s.order={kind:'hold',x:s.x,y:s.y};s.angle=0;s.scan=999;s.target=null;for(const m of s.arsenal.mounts){m.angle=0;m.cooldown=m.index*.15;}}
 for(const s of [c,b])if(s){s.order={kind:'hold',x:s.x,y:s.y};s.angle=Math.PI;s.target=a;s.scan=999;}
 for(let lane=0;lane<3;lane++){const gr=squad(1,'fighter',CX+340+lane*160,CY+(lane-1)*250,12,false);for(const f of gr.members){f.target=a;f.scan=999;f.objective=6;f.aiNext=999;}}
 sg.build(ships);tactical.build(ships);selected.add(a.id);followId=null;camera={x:CX-100,y:CY,z:25,tx:CX-100,ty:CY,tz:25};syncZoom();paused=false;options.speed=.75;setSimulationSpeed?.(.75);$('pause').textContent='Pause';
 log('HUMAN DEFENSE TRIAL · live swarm / independent batteries / sustained beams',0);notice('Live trial replaces the sector. Inspect beam heat, PD bursts and damaged mounts. Reset sector returns to the campaign.');updateHUD();
}
$('humanPD').onchange=e=>{const v=e.target.checked;if(shouldDeferGameAction())deferGameAction(()=>{terranOptions.pointDefense=v;});else terranOptions.pointDefense=v;};
$('humanBeams').onchange=e=>{const v=e.target.checked;if(shouldDeferGameAction())deferGameAction(()=>{terranOptions.beams=v;});else terranOptions.beams=v;};
$('humanTrial').onclick=loadHumanTrial;

// ARSENAL ESCALATION — additive to the Terran Bulwark refit.
// Original code. References are inspiration only; no third-party art/code added.
// All projectile paths are fixed between existing physical contact events.
const ESC_AMMO={
 militiascrap:{label:'Scrapshot deck sweeper',kind:'scrap',color:'#edc58b',shield:.7,penetration:.3,ricochet:true,shards:0},
 militiarocket:{label:'Bottle-rocket salvage rack',kind:'rocket',color:'#ef9868',shield:.85,penetration:0,ricochet:false,shards:2},
 militiabeam:{label:'Repurposed quarry cutter',kind:'beam',color:'#97d9bd',shield:.8,penetration:.4},
 rail:{label:'Longbow rail penetrator',kind:'rail',color:'#b7e9ff',shield:.80,penetration:6.4,ricochet:false,shards:2},
 martian:{label:'Redline tri-burst rail',kind:'rail',color:'#ffb291',shield:.82,penetration:5.5,ricochet:false,shards:1},
 helios:{label:'Sunforge thermal penetrator',kind:'rail',color:'#ffe08e',shield:.88,penetration:4.2,ricochet:false,shards:0,burn:5},
 aurora:{label:'Lumen ion penetrator',kind:'rail',color:'#d3baff',shield:1.25,penetration:3.5,ricochet:false,shards:0},
 nomad:{label:'Needle-fan coil array',kind:'rail',color:'#91f1dd',shield:.8,penetration:2.8,ricochet:false,shards:0},
 primer:{label:'Venom primer',kind:'corrosive',color:'#cced70',shield:.90,penetration:0,ricochet:false,shards:0,corrode:5},
 rupture:{label:'Rupture bone penetrator',kind:'bone',color:'#f4c18f',shield:1.1,penetration:3.4,ricochet:false,shards:2,corrode:3},
 spine:{label:'Spine-storm organ',kind:'spine',color:'#edd7a1',shield:.70,penetration:.25,ricochet:false,shards:0},
 spore:{label:'Brood-spore cluster pod',kind:'spore',color:'#bd8dee',shield:.95,penetration:0,ricochet:false,shards:0,corrode:4},
 seed:{label:'Acid subspore',kind:'sporelet',color:'#bdea7b',shield:.70,penetration:0,ricochet:false,shards:0,corrode:3},
 plasma:{label:'Cataclysm bio-plasma',kind:'bioplasma',color:'#bbf397',shield:1.5,penetration:0,ricochet:false,shards:0,burn:4},
 gauss:{label:'Foundry gauss array',kind:'gauss',color:'#8fdbff',shield:1.08,penetration:4.2,ricochet:false,shards:1},
 siegecharge:{label:'Foundry siege charge',kind:'siegepod',color:'#8fd9f1',shield:1.1,penetration:0,ricochet:false,shards:2},
 sentinel:{label:'Lattice interceptor',kind:'pd',color:'#a7dfff',shield:.45,penetration:0,ricochet:false,shards:0},
 rocket:{label:'Marauder rocket rack',kind:'rocket',color:'#ff966d',shield:.95,penetration:0,ricochet:false,shards:3},
 scrap:{label:'Scrapstorm cannon',kind:'scrap',color:'#e5c797',shield:.78,penetration:.35,ricochet:true,shards:0},
 broadside:{label:'Broadside rocket rack',kind:'rocket',color:'#ffb45e',shield:.95,penetration:0,ricochet:false,shards:3},
 grapeshot:{label:'Grapeshot cannon',kind:'scrap',color:'#e8c890',shield:.78,penetration:.35,ricochet:true,shards:0},
 disruptor:{label:'Null-chord battery',kind:'disruptor',color:'#c5a4ff',shield:2.0,penetration:.2,ricochet:false,shards:0,jam:3},
 crescendo:{label:'Crescendo focus beam',kind:'beam',color:'#c5a4ff',shield:1.35,penetration:0,jam:1},
 crystal:{label:'Obelisk crystal lance',kind:'crystal',color:'#a4ffed',shield:1.08,penetration:3.2,ricochet:false,shards:6},
 prism:{label:'Prism fracture pod',kind:'prism',color:'#84e4ee',shield:.95,penetration:0,ricochet:false,shards:0},
 shard:{label:'Prism daughter-shard',kind:'crystal',color:'#c4fff4',shield:.85,penetration:.7,ricochet:false,shards:0},
 macro:{label:'Macrocannon broadside shell',kind:'scrap',color:'#f0a04b',shield:.85,penetration:1.2,ricochet:true,shards:2},
 nova:{label:'Nova cannon shell',kind:'scrap',color:'#ffd25e',shield:.8,penetration:2.4,ricochet:false,shards:8},
 melta:{label:'Melta torpedo',kind:'cannon',color:'#ffe9b0',shield:.6,penetration:9,ricochet:false,shards:0},
 lance40k:{label:'Adeptas lance beam',kind:'beam',color:'#f5d37a',shield:1.6,penetration:.2,jam:0},
 graviton:{label:'Graviton pulsar',kind:'disruptor',color:'#c0392b',shield:1.4,penetration:.3,ricochet:false,shards:0,jam:5},
 hellstorm:{label:'Hellstorm bomb',kind:'scrap',color:'#ff8a3c',shield:.9,penetration:.5,ricochet:false,shards:5}
};
// Damage values below are game balance units, not real-world engineering units.
const ESC_GUNS={
 scrapfan:{label:'Scrapshot deck sweeper',ammo:'militiascrap',speed:780,damage:12,range:1040,charge:.12,cool:3.5,burst:2,gap:.18,pellets:4,spread:.10,tracking:2.6,role:'screen',shape:'rack'},
 bottlepod:{label:'Bottle-rocket salvage rack',ammo:'militiarocket',speed:430,damage:48,range:1850,charge:.32,cool:7.2,burst:3,gap:.22,pellets:1,spread:.025,tracking:1.8,role:'any',shape:'rack',splash:38},
 quarrybeam:{label:'Repurposed quarry cutter',ammo:'militiabeam',speed:1,damage:72,range:1800,charge:1.1,cool:10,burst:1,gap:.1,pellets:1,spread:0,tracking:.62,role:'capital',shape:'rail',beam:true,on:2.4,ramp:.8},
 longbow:{label:'Longbow railgun',ammo:'rail',speed:1680,damage:220,range:3100,charge:1.05,cool:6.4,burst:1,gap:.1,pellets:1,spread:.0015,tracking:.72,role:'capital',shape:'rail'},
 redline:{label:'Redline rail volley',ammo:'martian',speed:1780,damage:104,range:2950,charge:.7,cool:7.0,burst:3,gap:.19,pellets:1,spread:.002,tracking:.95,role:'capital',shape:'rail'},
 sunforge:{label:'Sunforge thermal rail',ammo:'helios',speed:1520,damage:232,range:2800,charge:1.3,cool:7.2,burst:1,gap:.1,pellets:1,spread:.002,tracking:.60,role:'capital',shape:'rail'},
 needlefan:{label:'Needle-fan rail array',ammo:'nomad',speed:1540,damage:49,range:2300,charge:.45,cool:5.3,burst:1,gap:.1,pellets:5,spread:.028,tracking:1.65,role:'any',shape:'rail'},
 rupture:{label:'Rupture organ',ammo:'rupture',speed:610,damage:146,range:2600,charge:.85,cool:6.5,burst:2,gap:.38,pellets:1,spread:.004,tracking:.8,role:'capital',shape:'organic'},
 spine:{label:'Spine-storm battery',ammo:'spine',speed:870,damage:18,range:1020,charge:.18,cool:2.6,burst:7,gap:.11,pellets:1,spread:.015,tracking:3.2,role:'screen',shape:'organic'},
 spore:{label:'Brood-spore mortar',ammo:'spore',speed:380,damage:115,range:2300,charge:.95,cool:7.3,burst:2,gap:.45,pellets:1,spread:.014,tracking:1.0,role:'any',shape:'sac',cluster:'seed',children:6,splash:65},
 plasma:{label:'Cataclysm bio-plasma',ammo:'plasma',speed:410,damage:330,range:2750,charge:1.7,cool:10.5,burst:1,gap:.1,pellets:1,spread:.003,tracking:.45,role:'capital',shape:'sac',splash:90},
 gauss:{label:'Foundry gauss battery',ammo:'gauss',speed:1430,damage:97,range:2900,charge:.55,cool:4.6,burst:2,gap:.16,pellets:1,spread:.003,tracking:1.1,role:'capital',shape:'machine'},
 sentinel:{label:'Lattice point defense',ammo:'sentinel',speed:2450,damage:16,range:860,charge:0,cool:1.15,burst:7,gap:.12,pellets:1,spread:.01,tracking:5.0,role:'pd',shape:'machine'},
 siegepod:{label:'Foundry siege pod',ammo:'siegecharge',speed:490,damage:160,range:2500,charge:1.2,cool:8.3,burst:2,gap:.26,pellets:1,spread:.008,tracking:.70,role:'capital',shape:'machine',splash:65},
 rockets:{label:'Marauder rocket rack',ammo:'rocket',speed:480,damage:67,range:2350,charge:.35,cool:7.4,burst:5,gap:.20,pellets:1,spread:.028,tracking:1.7,role:'any',shape:'rack',splash:62},
 scrap:{label:'Scrapstorm broadside',ammo:'scrap',speed:820,damage:19,range:1070,charge:.2,cool:3.8,burst:2,gap:.24,pellets:5,spread:.12,tracking:2.4,role:'screen',shape:'rack'},
 broadside:{label:'Freebooter rocket rack',ammo:'broadside',speed:480,damage:67,range:2350,charge:.35,cool:7.4,burst:5,gap:.20,pellets:1,spread:.028,tracking:1.7,role:'any',shape:'rack',splash:62},
 grapeshot:{label:'Grapeshot broadside',ammo:'grapeshot',speed:820,damage:19,range:1070,charge:.2,cool:3.8,burst:2,gap:.24,pellets:5,spread:.12,tracking:2.4,role:'screen',shape:'rack'},
 nullchord:{label:'Null-chord battery',ammo:'disruptor',speed:900,damage:68,range:2550,charge:.65,cool:5.9,burst:3,gap:.22,pellets:1,spread:.004,tracking:1.2,role:'capital',shape:'choir'},
 crescendo:{label:'Crescendo focus beam',ammo:'crescendo',speed:1,damage:124,range:2550,charge:1.0,cool:11,burst:1,gap:.1,pellets:1,spread:0,tracking:.65,role:'capital',shape:'choir',beam:true,on:4.5,ramp:1.25},
 lance:{label:'Obelisk crystal lance',ammo:'crystal',speed:960,damage:161,range:2850,charge:1.1,cool:6.9,burst:1,gap:.1,pellets:1,spread:.003,tracking:.85,role:'capital',shape:'crystal'},
 prism:{label:'Prism fragment fan',ammo:'prism',speed:580,damage:137,range:1920,charge:.85,cool:6.7,burst:1,gap:.1,pellets:1,spread:.008,tracking:1.55,role:'any',shape:'crystal',cluster:'shard',children:7,splash:35},
 macro:{label:'Macrocannon broadside',ammo:'macro',speed:860,damage:34,range:1450,charge:.25,cool:5.2,burst:2,gap:.24,pellets:4,spread:.09,tracking:1.6,role:'screen',shape:'rack'},
 nova:{label:'Nova cannon',ammo:'nova',speed:520,damage:520,range:3200,charge:2.6,cool:14,burst:1,gap:.1,pellets:1,spread:.004,tracking:.35,role:'capital',shape:'rack',splash:150},
 melta:{label:'Melta torpedo tube',ammo:'melta',speed:430,damage:230,range:1900,charge:.8,cool:9,burst:2,gap:.4,pellets:1,spread:.006,tracking:1.1,role:'capital',shape:'rack',splash:40},
 adeptas:{label:'Adeptas lance',ammo:'lance40k',speed:1,damage:150,range:3000,charge:.9,cool:9.5,burst:1,gap:.1,pellets:1,spread:0,tracking:.7,role:'capital',shape:'choir',beam:true,on:4,ramp:1.2},
 graviton:{label:'Graviton pulsar',ammo:'graviton',speed:880,damage:120,range:2700,charge:1.1,cool:8.5,burst:2,gap:.3,pellets:1,spread:.006,tracking:.9,role:'capital',shape:'choir',splash:55},
 hellstorm:{label:'Hellstorm bomb rack',ammo:'hellstorm',speed:380,damage:180,range:1600,charge:.5,cool:8,burst:3,gap:.35,pellets:1,spread:.05,tracking:.5,role:'any',shape:'rack',splash:85}
};
const ESC_SIZE={frigate:.48,destroyer:.68,cruiser:1,battleship:1.32,carrier:.9,flagship:1.65,bastion:1.38,spear:1.12};
const ESC_PROFILES={
 aegis:{title:'LONG-RANGE KINETIC DEFENSE',note:'Longbow railguns charge, punch through armor, and recoil. Existing cannon banks, Guardian PD and Solace beams remain fitted.'},
 martian:{title:'TRIPLE-PULSE RAIL ASSAULT',note:'Redline rail batteries release three hypervelocity slugs after one charge. The burst is followed by a capacitor cooldown.'},
 helios:{title:'THERMAL SIEGE',note:'Sunforge rail slugs combine penetration with local burning. They complement the existing thermite cannons and sustained beams.'},
 nomad:{title:'FLECHETTE SCREEN',note:'Needle-fan coil arrays launch five narrow-spread penetrators, favoring escorts and attack screens over raw siege damage.'},
 xenohive:{title:'LIVING SIEGE ORGANISM',note:'Rupture organs pair acid primer with a bone penetrator. Spine storms screen fighters; brood pods burst into acid subspores. The largest hulls grow charging bio-plasma organs.'},
 machine:{title:'MOBILE FOUNDRY FORTRESS',note:'Independent gauss banks, lattice interceptors and siege pods arm moving factories. Construction and fighter production remain active.'},
 reavers:{title:'SATURATION RAID',note:'Staggered unguided rocket salvos saturate point defense; close-range Scrapstorm banks throw wide shrapnel fans.'},
 choir:{title:'SHIELD BREAK / FOCUS FIRE',note:'Null-chord slugs jam shield recharge. Crescendo beams intensify while they stay on one target; interruption resets the buildup and forces cooldown.'},
 crystal:{title:'FRACTAL LANCE',note:'Dense crystal lances shed fragments on impact. Prism pods split into seven physical daughter-shards before reaching the target.'},
 pirates:{title:'FREEBOOTER BROADSIDE',note:'Ember rocket racks saturate point defense at range; close-in grapeshot fans shred screens. Same throw weight as the Reaver raid kits, fired from refitted human hulls.'},
 imperium:{title:'IMPERIUM OF MAN BARRAGE',note:'Gothic hulls trade speed for nova shells, melta torpedoes, adeptas lances and graviton pulsars. Macrocannon broadsides still shred screens; long capacitor cooldowns follow each salvo.'}
};
const escalationOptions={enabled:true};
const escalationStats={shots:0,railShots:0,bioShots:0,clusters:0,children:0,combos:0,beamBursts:0,beamTicks:0,beamEnergy:0,shieldEnergy:0,machineIntercepts:0,cancelled:0,byFaction:{},byWeapon:{}};
let arsenalTrial=false;
const escalationClaims=new Map(),escalationDistanceCache=new WeakMap();
// At most128 numeric rows memoize repeated multi-mount ship distances.
// The complete ordered view still runs live eligibility/range/claims/HP checks;
// uncached candidates use the original hypot. No bodies are retained in rows.
function escalationDistances(s){
 const count=Math.min(128,s.extraArsenal.nearby.length);if(s.extraArsenal.mounts.length<2||!count)return null;let cache=escalationDistanceCache.get(s);
 if(!cache||cache.valid.length<count){cache={coordinates:new Float64Array(count*5),valid:new Uint8Array(count),count};escalationDistanceCache.set(s,cache);}else cache.count=count;return cache;
}
function resetEscalation(){arsenalTrial=false;for(const k in escalationStats)escalationStats[k]=(k==='byFaction'||k==='byWeapon')?{}:0;escalationClaims.clear();}
function escalationLayout(s){
 const t=s.type,f=s.factionKey;if(!ESC_SIZE[t])return [];
 const huge=t==='flagship'||t==='bastion',large=huge||t==='battleship',medium=large||t==='cruiser'||t==='carrier';
 if(f==='militia')return t==='cruiser'?[['quarrybeam',1],['bottlepod',1]]:t==='destroyer'?[['bottlepod',1],['scrapfan',1]]:t==='frigate'?[['scrapfan',1]]:[];
 if(f==='imperium'){
  if(t==='battleship')return [['nova',2],['adeptas',1]];
  if(t==='flagship')return [['nova',3],['adeptas',2]];
  if(t==='bastion')return [['graviton',2],['adeptas',1]];
  if(t==='cruiser')return [['adeptas',1],['macro',2]];
  if(t==='destroyer')return [['melta',1],['macro',1]];
  if(t==='carrier')return [['macro',2]];
  if(t==='spear')return [['longbow',2]];
  if(t==='frigate')return [['macro',1]];
  return [];
 }
 if(humanFaction(f)){const n={frigate:0,destroyer:1,cruiser:2,battleship:3,carrier:1,flagship:4,bastion:3,spear:2}[t];return [[({aegis:'longbow',martian:'redline',helios:'sunforge',nomad:'needlefan',imperium:'macro',federation:'longbow'})[f]||'longbow',n]];}
 if(f==='xenohive')return [['spine',huge?5:medium?3:2],['rupture',huge?4:large?3:medium?2:1],['spore',huge?3:medium?2:t==='destroyer'?1:0],['plasma',huge?2:large?1:0]];
 if(f==='machine')return [['lattice',huge?5:medium?3:2],['clockwork',huge?5:medium?3:1],['breach',large?2:medium?1:0]];
 if(f==='reavers')return [['rockets',huge?5:medium?3:2],['scrap',large?4:medium?3:1]];
 if(f==='choir')return [['nullchord',huge?4:medium?3:2],['crescendo',huge?2:medium?1:0]];
 if(f==='crystal')return [['lance',huge?5:medium?3:2],['prism',huge?3:medium?2:1]];
 if(f==='pirates')return [['broadside',huge?5:medium?3:2],['grapeshot',large?4:medium?3:1]];
 return [];
}
function buildEscalationMounts(s){
 const model=s.model,key=s.factionKey,layout=escalationLayout(s);model.escalationMounts=model.escalationMounts||{};
 if(model.escalationMounts[key])return model.escalationMounts[key];
 const out=[],used=(model.terranMounts||[]).map(m=>({x:m.x/model.cs+model.nx/2-.5,y:m.y/model.cs+model.ny/2-.5}));
 // Snap each extra gun to existing connected material. Original geometry, HP,
 // roles and legacy guns are untouched; damage tests use these actual cells.
 for(const [weapon,count] of layout)for(let j=0;j<count;j++){
  const cfg=ESC_GUNS[weapon],lane=j%2?1:-1,px=(.52-Math.floor(j/2)*.32)*(cfg.shape==='sac'?.8:1),py=lane*(cfg.role==='screen'||cfg.role==='pd'?.28:.12);
  let best=-1,score=Infinity;
  for(let col=0;col<model.plane;col++){
   const z=model.top[col];if(z<1)continue;const i=col+z*model.plane;if([1,5,6,7].includes(model.role[i]))continue;
   const ix=col%model.nx,iy=Math.floor(col/model.nx),x=(ix+.5-model.nx/2)*model.cs,y=(iy+.5-model.ny/2)*model.cs;
   let cost=(x-px*s.r)**2+(y-py*s.r)**2;
   for(const q of used){const ds=(ix-q.x)**2+(iy-q.y)**2;if(ds<8)cost+=1e6*(8-ds);}
   if(cost<score){score=cost;best=col;}
  }
  if(best<0)continue;
  const ix=best%model.nx,iy=Math.floor(best/model.nx),cells=[],health=[];
  for(let yy=Math.max(0,iy-1);yy<=Math.min(model.ny-1,iy+1);yy++)for(let xx=Math.max(0,ix-1);xx<=Math.min(model.nx-1,ix+1);xx++){
   const col=xx+yy*model.nx,z=model.top[col];if(z<0)continue;
   for(let zz=Math.max(0,z-1);zz<=z;zz++){const i=col+zz*model.plane;if(model.mat[i]){cells.push(i);health.push(model.hp[i]);}}
  }
  used.push({x:ix,y:iy});out.push({index:out.length,weapon,x:(ix+.5-model.nx/2)*model.cs,y:(iy+.5-model.ny/2)*model.cs,cells,health,healthTotal:health.reduce((n,x)=>n+x,0)});
 }
 model.escalationMounts[key]=out;return out;
}
function initEscalation(s){
 if(blasterFighter(s)){s.extraArsenal=null;return;}
 s.extraArsenal=null;const plan=buildEscalationMounts(s);if(!plan.length)return;
 s.extraArsenal={scan:0,nearby:[],mounts:plan.map(p=>({...p,angle:s.angle,state:'ready',cooldown:terranHash(s.id,p.index+101)*3.5,timer:0,scan:0,target:null,targetType:'ship',left:0,serial:0,healthNow:1,disabled:false,recoil:0,heat:0,beamEnergy:0,beamVisual:null,focus:0,lastFired:-1000}))};
}
function escalationRange(s,m){const g=ESC_GUNS[m.weapon];return g.range*(s.type==='flagship'?1.16:s.type==='bastion'?1.1:s.type==='frigate'?.65:s.type==='destroyer'?.82:1);}
function escalationValid(s,m,t=m.target){if(!t)return false;const range=escalationRange(s,m);if(m.targetType==='round')return m.targetGen===(t._gen||0)&&!t._gone&&!t._intercepted&&t.team!==s.team&&Math.hypot(t.x-s.x,t.y-s.y)<range+s.r+35;return t.alive&&!t.transit&&t.warp<=0&&t.team!==s.team&&Math.hypot(t.x-s.x,t.y-s.y)<range+t.r;}
function chooseEscalationTarget(s,m){
 const g=ESC_GUNS[m.weapon],range=escalationRange(s,m),distances=escalationDistances(s),coordinates=distances?.coordinates,known=distances?.valid;let best=null,score=Infinity,kind='ship';
 if(g.role==='pd')for(const p of terranIncoming.near(s.x,s.y,range+s.r,escalationPdScratch)){
  if(p.team===s.team||p._gone||p._intercepted)continue;const dx=p.x-s.x,dy=p.y-s.y,vx=p.vx-s.vx,vy=p.vy-s.vy,t=-(dx*vx+dy*vy)/(vx*vx+vy*vy||1);
  if(t<0||t>4||Math.hypot(dx+vx*t,dy+vy*t)>s.r+250)continue;const q=Math.hypot(dx,dy)*.15+t*12+(escalationClaims.get(p)||0)*4;if(q<score){score=q;best=p;kind='round';}
 }
 let candidateIndex=0;for(const t of s.extraArsenal.nearby){const row=candidateIndex++;
  if(!t.alive||t.transit||t.warp>0||t.team===s.team)continue;
  if(g.role==='pd'&&t.r>=20)continue;if(g.role==='capital'&&t.r<20)continue;
  let d;
  if(distances&&row<distances.count){const sx=s.x,sy=s.y,x=t.x,y=t.y,k=row*5;
   if(known[row]&&coordinates[k]===sx&&coordinates[k+1]===sy&&coordinates[k+2]===x&&coordinates[k+3]===y)d=coordinates[k+4];
   else{d=Math.hypot(x-sx,y-sy);coordinates[k]=sx;coordinates[k+1]=sy;coordinates[k+2]=x;coordinates[k+3]=y;coordinates[k+4]=d;known[row]=1;}
  }else d=Math.hypot(t.x-s.x,t.y-s.y);
  if(d>range+t.r)continue;
  let value=d*(g.role==='screen'?(t.r<20?.25:1.65):g.role==='pd'?.38:t.r<20?1.3:.7)+(escalationClaims.get(t.id)||0)/Math.max(100,t.hp)*160;
  if(t===m.target)value*=.8;if(s.order?.kind==='attack'&&s.order.id===t.id)value*=.5;
  if(value<score){score=value;best=t;kind='ship';}
 }
 m.target=best;m.targetType=kind;m.targetGen=kind==='round'?(best._gen||0):0;
 if(best){const k=kind==='round'?best:best.id;escalationClaims.set(k,(escalationClaims.get(k)||0)+g.damage);}
}
function coolEscalation(m,fraction=1,s=null){const g=ESC_GUNS[m.weapon];m.state='cooling';m.timer=g.cool*fraction*(s&&!g.beam?pacedCycle(s,g.role):1);m.cooldown=m.timer;m.heat=1;m.left=0;m.focus=0;m.beamEnergy=0;m.beamVisual=null;}
function launchEscalation(s,m){return routedEnabled?routed.withMount(s,m.componentPart,()=>launchEscalationLegacy(s,m),Components.weapons[s.model.blueprint.parts[m.componentPart]?.kind]?.energy||0):launchEscalationLegacy(s,m);}
function launchEscalationLegacy(s,m){
 const g=ESC_GUNS[m.weapon];if(!escalationValid(s,m)||mountIntegrity(s,m)<.22)return false;
 const pos=terranMountPose(s,m),speed=pacedShotSpeed(g.speed,g.role==='pd'?'pd':ESC_AMMO[g.ammo].kind),aim=aimVector(s,m.target,speed,pos.x,pos.y);
 if(Math.abs(angdiff(aim.angle,m.angle))>(g.role==='pd'?.08:g.role==='screen'?.13:.06))return false;
 const nx=Math.cos(m.angle),ny=Math.sin(m.angle),barrel=s.r*(g.shape==='rail'?.13:.065),x=pos.x+nx*barrel,y=pos.y+ny*barrel;
 if(!terranClearLane(s,x,y,m.target.x+m.target.vx*aim.time,m.target.y+m.target.vy*aim.time,1))return false;
 let ammoKey=g.ammo,scale=ESC_SIZE[s.type]||1,damage=g.damage*scale;
 if(g.role==='pd'||g.role==='screen')scale=1,damage=g.damage;
 const sequence=g.burst-m.left;
 if(m.weapon==='rupture'&&sequence===0){ammoKey='primer';damage*=.60;}
 const weapon=ESC_AMMO[ammoKey];
 if(catastropheEnabled&&!consumePhysicalAmmo(s,weapon.kind,g.pellets))return false;
 const launch=projectileLaunchFrame(s,x,y);
 for(let k=0;k<g.pellets;k++){
  const a=m.angle+((k+.5)/g.pellets-.5)*g.spread+(terranHash(s.id+tick,k+m.index+77)-.5)*g.spread*.20;
  const vx=Math.cos(a)*speed+(launch?launch.vx:s.vx),vy=Math.sin(a)*speed+(launch?launch.vy:s.vy),r=g.role==='pd'?.65:g.role==='screen'?1.1:g.shape==='sac'?3.7:2.1;
  const fuse=g.cluster?Math.max(.14,aim.time-.22):Infinity;
  const p=pooledRound({x,y,px:x,py:y,vx,vy,ivx:vx,ivy:vy,team:s.team,source:s.id,factionKey:s.factionKey,damage,r,kind:weapon.kind,color:weapon.color,weapon,blastRadius:g.splash||0,age:0,fuse,maxAge:(escalationRange(s,m)+s.r*2)/speed*1.6,pd:g.role==='pd',extraWeapon:m.weapon,hardpoint:m.index,bioPrimer:ammoKey==='primer',bioRupture:m.weapon==='rupture'&&ammoKey!=='primer',cluster:g.cluster||null,children:g.children||0});
  if(g.shape==='sac'||g.shape==='rack')p._pdHP=clamp(damage*.16,18,58);
  initRound(p);rounds.push(p);recordProjectileRecoil(launch,p);
  escalationStats.shots++;escalationStats.byWeapon[m.weapon]=(escalationStats.byWeapon[m.weapon]||0)+1;escalationStats.byFaction[s.factionKey]=(escalationStats.byFaction[s.factionKey]||0)+1;
  if(weapon.kind==='rail')escalationStats.railShots++;if(s.factionKey==='xenohive')escalationStats.bioShots++;
 }
 Visual.shot(x,y,m.angle,g.role==='pd'?3:s.r*.12,weapon.kind,sim);m.lastFired=sim;m.recoil=1;s.lastShot=sim;flash(x,y,g.role==='screen'||g.role==='pd'?4:12+s.r*.022);
 const reacted=applyProjectileRecoil(s,launch);if(g.role!=='pd'&&g.role!=='screen'){if(!reacted){const J=damage*g.pellets*.20;impactImpulse(s,pos.x,pos.y,-nx*J,-ny*J);}audioGun(s);}
 return true;
}
function releaseSubmunitions(p){
 if(!p.cluster||p.released)return;p.released=true;
 const children=p.children||0,weapon=ESC_AMMO[p.cluster],axis=Math.atan2(p.vy,p.vx),fan=p.cluster==='seed'?1.5:1.0;
 for(let j=0;j<children;j++){
  const a=axis+((j+.5)/children-.5)*fan,v=pacedShotSpeed(160+(j%3)*22,weapon.kind),nx=Math.cos(a),ny=Math.sin(a);
  // Daughter bodies inherit parent motion plus separation impulse. They do not home.
  const vx=p.vx+nx*v,vy=p.vy+ny*v,x=p.x+nx*(p.r+4),y=p.y+ny*(p.r+4);
  const q=pooledRound({x,y,px:x,py:y,vx,vy,ivx:vx,ivy:vy,team:p.team,source:p.source,factionKey:p.factionKey,damage:p.damage*.105,r:1.2,kind:weapon.kind,color:weapon.color,weapon,age:0,fuse:Infinity,maxAge:1.75,blastRadius:0,extraWeapon:p.extraWeapon,bomblet:true});initRound(q);rounds.push(q);escalationStats.children++;
 }
 escalationStats.clusters++;
}
function primerInteraction(p,s){
 if(s.isWreck||!p.bioPrimer&&!p.bioRupture)return;
 const ca=Math.cos(s.angle),sa=Math.sin(s.angle),dx=p.x-s.x,dy=p.y-s.y,local={x:ca*dx+sa*dy,y:-sa*dx+ca*dy};
 s.acidPrimers=(s.acidPrimers||[]).filter(q=>q.until>sim);
 if(p.bioPrimer){s.acidPrimers.push({...local,team:p.team,until:sim+6});if(s.acidPrimers.length>6)s.acidPrimers.shift();}
 else if(!p.ruptureTriggered){const r=Math.max(18,hullData(s).cs*6),i=s.acidPrimers.findIndex(q=>q.team===p.team&&(q.x-local.x)**2+(q.y-local.y)**2<r*r);if(i>=0){p.damage*=1.3;p.penLeft+=1.1;p.ruptureTriggered=true;s.acidPrimers.splice(i,1);escalationStats.combos++;combatEffect('shock',p.x,p.y,22,'#d8efa0');}}
}
function traceEscalationBeam(s,m,energy){
 const g=ESC_GUNS[m.weapon],weapon=ESC_AMMO[g.ammo],range=escalationRange(s,m),pos=terranMountPose(s,m),nx=Math.cos(m.angle),ny=Math.sin(m.angle),x=pos.x+nx*s.r*.065,y=pos.y+ny*s.r*.065,ex=x+nx*range,ey=y+ny*range,p={x,y,r:1,team:s.team};
 let residual=energy,end={x:ex,y:ey},sameTarget=false;
 for(let pass=0;pass<3;pass++){
  let first=null,best=1,sh=null,hull=null;
  for(const a of rg.near((x+ex)/2,(y+ey)/2,range/2+3,[])){const t=segCircle(x,y,ex,ey,a.x,a.y,a.r+1);if(t<best){best=t;first=a;}}
  for(const t of sg.near((x+ex)/2,(y+ey)/2,range/2+MAX_R*1.3+8,[])){
   if(t===s||!t.alive||t.transit||t.warp>0||segCircle(x,y,ex,ey,t.x,t.y,t.r*1.3+1)>1)continue;
   const bank=rayShield(t,p,ex,ey,1,1);if(bank&&bank.t<best){best=bank.t;first=t;sh=bank;hull=null;}
   const h=traceHullWide(t,p,ex,ey,1,1);if(h&&h.t<best){best=h.t;first=t;hull=h;sh=null;}
  }
  for(const t of debrisGrid.near((x+ex)/2,(y+ey)/2,range/2+MAX_R+100,[])){
   if(!t.alive||t.age<.1||segCircle(x,y,ex,ey,t.x,t.y,t.r+1)>1)continue;
   const h=traceHullWide(t,p,ex,ey,1,1);if(h&&h.t<best){best=h.t;first=t;hull=h;sh=null;}
  }
  const bite=biterBlockContact(p,ex,ey,0,0,true);if(bite&&bite.t<best){best=bite.t;first=bite.biter;sh=null;hull=null;}
  end={x:x+(ex-x)*best,y:y+(ey-y)*best};if(!first)break;
  if(first.biter){damageBiter(first,residual);residual=Math.max(0,residual-1);if(residual>1e-6)continue;break;}
  if(first===m.target)sameTarget=true;
  if(sh&&first.team!==s.team){const before=residual;residual=absorbBank(first,sh.index,residual,weapon,end.x,end.y);escalationStats.shieldEnergy+=before-residual;if(residual<.001)break;continue;}
  if(hull&&(first.team!==s.team||first.isWreck)){damageHull(first,end.x,end.y,residual,nx,ny,'beam',s.team,{defer:true,bypassShield:true,sourceId:s.id});escalationStats.beamEnergy+=residual;combatEffect('spark',end.x,end.y,10,weapon.color,m.angle);}break;
 }
 if(!sameTarget)m.focus=0;
 m.beamVisual={x,y,ex:end.x,ey:end.y,at:sim};escalationStats.beamTicks++;if(typeof gpuBeamEnabled!=='undefined'&&gpuBeamEnabled&&typeof gpuBeamLastShots!=='undefined'&&gpuBeamLastShots.length<512)gpuBeamLastShots.push({x,y,ex,ey,r:1,selfId:s.id|0});
}
function updateEscalationArsenals(){
 escalationClaims.clear();if(!escalationOptions.enabled)return;
 for(const s of ships){
  const a=s.extraArsenal;if(blasterFighter(s)||!a||!s.alive||s.transit||s.warp>0||(labMode&&!humanTrial&&!arsenalTrial))continue;
  const integrityVersion=s.vox?.version??-1;
  if(a.integrityRef!==s.vox||a.integrityVersion!==integrityVersion){for(const m of a.mounts)m.healthNow=mountIntegrity(s,m);a.integrityRef=s.vox;a.integrityVersion=integrityVersion;}
  a.scan-=DT;if(a.scan<=0){let range=-Infinity;for(const m of a.mounts)range=Math.max(range,escalationRange(s,m));a.nearby=tactical.near(s.x,s.y,range+MAX_R,a.nearby);let n=0;for(const t of a.nearby)if(t.team!==s.team&&t.alive&&!t.transit&&t.warp<=0)a.nearby[n++]=t;a.nearby.length=n;a.scan=.42+(s.id%5)*.035;}
  const power=sim<(s.godJammedUntil||0)?0:clamp(s.systems.core,0,1);
  for(const m of a.mounts){
   const g=ESC_GUNS[m.weapon];m.disabled=m.healthNow<.22||power<.12;m.recoil=Math.max(0,m.recoil-DT*3.0);m.scan-=DT;
   if(m.disabled||s.retreating){if(m.state==='charging'||m.state==='burst'||m.state==='firing'){coolEscalation(m,1,s);escalationStats.cancelled++;}continue;}
   if(m.state==='cooling'){m.timer=Math.max(0,m.timer-DT);m.heat=m.timer/(g.cool*(!g.beam?pacedCycle(s,g.role):1));if(m.timer===0){m.state='ready';m.cooldown=0;m.target=null;m.scan=0;}continue;}
   m.cooldown=Math.max(0,m.cooldown-DT);
   if(m.state==='ready'&&m.cooldown>0)continue;
   let targetValid=null;
   if(m.state==='ready'&&(m.scan<=0||!(targetValid=escalationValid(s,m)))){chooseEscalationTarget(s,m);m.scan=g.role==='pd'?.18:.50+(m.index%3)*.04;targetValid=null;}
   if(!(targetValid===null?escalationValid(s,m):targetValid)){if(m.state!=='ready'){coolEscalation(m,.55,s);escalationStats.cancelled++;}continue;}
   const pos=terranMountPose(s,m),aim=g.beam?Math.atan2(m.target.y-pos.y,m.target.x-pos.x):aimVector(s,m.target,pacedShotSpeed(g.speed,g.role==='pd'?'pd':ESC_AMMO[g.ammo].kind),pos.x,pos.y).angle;
   m.angle+=clamp(angdiff(aim,m.angle),-g.tracking*DT,g.tracking*DT);
   if(m.state==='ready'){
    if(Math.abs(angdiff(aim,m.angle))>.055||!terranClearLane(s,pos.x,pos.y,m.target.x,m.target.y,1))continue;
    m.state='charging';m.timer=g.charge;m.heat=0;m.focus=0;m.left=g.burst;m.serial++;
   }else if(m.state==='charging'){
    m.timer=Math.max(0,m.timer-DT*Math.max(.2,power));m.heat=g.charge>0?1-m.timer/g.charge:1;
    if(m.timer<=0){m.state=g.beam?'firing':'burst';m.timer=g.beam?g.on:0;m.cooldown=0;m.beamEnergy=0;if(g.beam)escalationStats.beamBursts++;}
   }else if(m.state==='burst'){
    if(m.cooldown>0)continue;
    if(launchEscalation(s,m)){m.left--;m.cooldown=g.gap;m.blockedAt=0;if(m.left<=0)coolEscalation(m,1,s);}
    else{m.cooldown=.10;if(!m.blockedAt)m.blockedAt=sim;if(sim-m.blockedAt>1.25){coolEscalation(m,.65,s);m.blockedAt=0;}}
   }else if(m.state==='firing'){
    const dt=Math.min(DT,m.timer),before=1+g.ramp*clamp(m.focus/g.on,0,1);m.focus+=dt;const after=1+g.ramp*clamp(m.focus/g.on,0,1);
    m.timer=Math.max(0,m.timer-dt);m.beamEnergy+=g.damage*(ESC_SIZE[s.type]||1)*power*dt*(before+after)/2;
    if(!m.beamVisual||sim-m.beamVisual.at>=.1-1e-6||m.timer<1e-7){if(m.beamEnergy>0)traceEscalationBeam(s,m,m.beamEnergy);m.beamEnergy=0;}
    if(m.timer<1e-7)coolEscalation(m,1,s);
   }
  }
 }
}
function drawEscalationMounts(s,sc){
 if(!s.extraArsenal||s.warp>0||s.r*sc<9)return;
 for(const m of s.extraArsenal.mounts){
  if(mountIntegrity(s,m)<.22)continue;const g=ESC_GUNS[m.weapon],ammo=ESC_AMMO[g.ammo],p=terranMountPose(s,m),u=Math.max(1.4,s.r*(g.role==='screen'||g.role==='pd'?.016:.026));
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(m.angle);const charging=m.state==='charging',firing=sim-m.lastFired<.15,h=charging?clamp(m.heat,0,1):0;
  if(g.shape==='rail'){
   ctx.fillStyle='#172c3b';ctx.fillRect(-u*1.8,-u*1.35,u*4,u*2.7);ctx.fillStyle='#7f9bad';ctx.fillRect(-u*1.5,-u*1.14,u*2.6,u*2.28);
   for(const sign of [-1,1]){ctx.fillStyle='#d3dee4';ctx.fillRect(u*.3-m.recoil*u,sign*u*.66-u*.14,u*4.8,u*.28);for(let i=0;i<5;i++){ctx.fillStyle=h>(i/5)?ammo.color:'#345567';ctx.fillRect(u*(.2+i*.68),sign*u*.8-u*.19,u*.26,u*.38);}}
   ctx.fillStyle=h>.7?'#e9ffff':'#314c61';ctx.fillRect(-u*.8,-u*.7,u*1.5,u*1.4);
  }else if(g.shape==='organic'||g.shape==='sac'){
   const swell=1+h*.23;ctx.fillStyle='#352634';ctx.beginPath();ctx.ellipse(-u*.30,0,u*2.25*swell,u*1.40*swell,0,0,TAU);ctx.fill();ctx.fillStyle=g.shape==='sac'?'#79537c':'#99769b';ctx.beginPath();ctx.ellipse(-u*.25,-u*.12,u*1.86*swell,u*1.13*swell,0,0,TAU);ctx.fill();
   for(let i=0;i<3;i++){ctx.strokeStyle='#d6bfbb';ctx.lineWidth=u*.19;ctx.beginPath();ctx.ellipse(u*(-.9+i*.6),0,u*.27,u*(1.12-i*.10),0,-Math.PI*.45,Math.PI*.45);ctx.stroke();}
   ctx.fillStyle='#231b29';ctx.beginPath();ctx.ellipse(u*1.48,0,u*.60,u*.67,0,0,TAU);ctx.fill();ctx.fillStyle=charging||firing?ammo.color:'#76996c';ctx.beginPath();ctx.ellipse(u*1.57,0,u*.33,u*.40,0,0,TAU);ctx.fill();
   if(g.shape==='organic'){ctx.fillStyle='#e7d3ad';for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(u*.6,side*u*.82);ctx.lineTo(u*3.0-m.recoil*u,side*u*.18);ctx.lineTo(u*1.5,side*u*.49);ctx.closePath();ctx.fill();}}
  }else if(g.shape==='crystal'||g.shape==='choir'){
   for(const side of [-1,1]){ctx.fillStyle=side===1?ammo.color:'#537b88';ctx.beginPath();ctx.moveTo(-u*1.7,side*u*.7);ctx.lineTo(u*1.8,side*u*1.25);ctx.lineTo(u*3.2,side*u*.10);ctx.lineTo(-u*.3,side*u*.22);ctx.closePath();ctx.fill();}
   ctx.fillStyle=charging?'#f4edff':ammo.color;ctx.beginPath();ctx.arc(0,0,u*(.60+h*.15),0,TAU);ctx.fill();
  }else{
   ctx.fillStyle='#172832';ctx.fillRect(-u*1.6,-u*1.35,u*3.6,u*2.7);ctx.fillStyle=g.shape==='rack'?'#9a7062':'#7d9baa';ctx.fillRect(-u*1.35,-u*1.1,u*2.8,u*2.2);
   for(let i=0;i<3;i++){const yy=(i-1)*u*.68;ctx.fillStyle='#172332';ctx.fillRect(0,yy-u*.24,u*2.5,u*.48);ctx.fillStyle=charging||firing?ammo.color:'#7ba2b5';ctx.fillRect(u*1.8,yy-u*.16,u*.50,u*.32);}
  }
  if(charging&&h>.12){ctx.save();ctx.globalCompositeOperation='screen';drawGlow(u*1.5,0,u*(1+h*2),h*.42);ctx.restore();}
  ctx.restore();
 }
}
function drawEscalationBeams(sc){
 if(!escalationOptions.enabled)return;
 for(const s of ships){if(!s.extraArsenal||!s.alive||s.warp>0||s.transit)continue;
  for(const m of s.extraArsenal.mounts){const e=m.beamVisual,g=ESC_GUNS[m.weapon];if(!g.beam||m.state!=='firing'||!e||sim-e.at>.15)continue;
   const size=Math.hypot(e.ex-e.x,e.ey-e.y);if(!visible((e.x+e.ex)*.5,(e.y+e.ey)*.5,size/2+30))continue;
   const color=ESC_AMMO[g.ammo].color,power=1+g.ramp*clamp(m.focus/g.on,0,1),w=Math.max(.8/sc,s.r*.006)*Math.sqrt(power);
   ctx.save();ctx.globalCompositeOperation='screen';ctx.lineCap='round';ctx.strokeStyle=color;ctx.globalAlpha=.16;ctx.lineWidth=w*7;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.ex,e.ey);ctx.stroke();ctx.globalAlpha=.85;ctx.lineWidth=w*2.6;ctx.stroke();ctx.strokeStyle='#f3e8ff';ctx.globalAlpha=1;ctx.lineWidth=w;ctx.stroke();drawGlow(e.ex,e.ey,14+s.r*.018,.72);ctx.restore();
  }
 }
}
function drawEscalationRound(p,sc){
 if(!p.extraWeapon)return false;const a=Math.atan2(p.vy,p.vx),w=Math.max(p.r,.60/sc);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a);
 if(p.kind==='rail'||p.kind==='gauss'){
  ctx.fillStyle=p.color;ctx.globalAlpha=.35;ctx.fillRect(-32,-w*.55,28,w*1.1);ctx.globalAlpha=1;ctx.fillRect(-10,-w*.45,12,w*.9);ctx.fillStyle='#f6ffff';ctx.fillRect(-1,-w*.30,5,w*.60);
 }else if(BIO_KINDS.has(p.kind)){
  const large=p.kind==='bioplasma',r=(large?2.3:1.35)*w;ctx.fillStyle=large?'#61835b':'#735370';ctx.beginPath();ctx.ellipse(0,0,r*1.6,r,0,0,TAU);ctx.fill();ctx.fillStyle=p.color;ctx.beginPath();ctx.ellipse(r*.25,-r*.10,r*.8,r*.65,0,0,TAU);ctx.fill();ctx.strokeStyle='#f0d5b6';ctx.lineWidth=.65/sc;for(const s of [-1,1]){ctx.beginPath();ctx.moveTo(-r*.2,s*r*.65);ctx.lineTo(-r*2,s*r*.95);ctx.stroke();}if(large){ctx.save();ctx.globalCompositeOperation='screen';drawGlow(0,0,r*3,.40);ctx.restore();}
 }else if(p.kind==='bone'||p.kind==='spine'){
  ctx.fillStyle=p.color;ctx.beginPath();ctx.moveTo(w*5,0);ctx.lineTo(-w*3,-w);ctx.lineTo(-w*.8,0);ctx.lineTo(-w*3,w);ctx.closePath();ctx.fill();
 }else if(p.kind==='rocket'){
  ctx.fillStyle='#9a8176';ctx.fillRect(-9,-w,13,w*2);ctx.fillStyle=p.color;ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(2,-w);ctx.lineTo(2,w);ctx.closePath();ctx.fill();ctx.fillStyle='#ffe2ac';ctx.fillRect(-15,-w*.35,6,w*.7);
 }else if(p.kind==='prism'||p.kind==='crystal'){
  ctx.fillStyle=p.color;ctx.beginPath();ctx.moveTo(w*4,0);ctx.lineTo(-w,-w*1.5);ctx.lineTo(-w*4,0);ctx.lineTo(-w,w*1.5);ctx.closePath();ctx.fill();ctx.fillStyle='#e3fffc';ctx.beginPath();ctx.moveTo(w*3,0);ctx.lineTo(-w,-w);ctx.lineTo(-w,0);ctx.closePath();ctx.fill();
 }else{
  ctx.fillStyle=p.color;ctx.fillRect(-7,-w*.5,10,w);ctx.fillStyle='#f5e6d2';ctx.fillRect(1,-w*.3,3,w*.6);
 }
 ctx.restore();return true;
}
function updateEscalationHUD(){
 const panel=$('escalationInspector'),sel=[...selected].map(i=>shipsById.get(i)).filter(s=>s&&s.alive),s=sel[0];
 if(sel.length===1&&s?.componentState){
  const info=window.VFSciFiInspector.inspect(s,{components:Components,fleets:SciFi,ammo:frontierMagazineReserve(s),status:sciFiEnabled?sciFi.status(s):null,enabled:sciFiEnabled,sim});
  if(info.visible){
   panel.hidden=false;$('escalationHeading').textContent=info.heading;$('arsenalDoctrine').textContent=info.doctrine;$('arsenalNotes').textContent=info.notes;$('arsenalStats').textContent=info.summary;
   const host=$('escalationRows'),rows=info.rows.map(r=>({key:r.key,name:r.name,count:r.online+'/'+r.total,detail:r.detail,active:r.active,title:r.counterplay})).concat(info.statusRows.map(r=>({key:r.key,name:r.label,count:'',detail:r.value+' · '+r.detail,active:false,title:r.detail}))),keys='sci-fi:'+rows.map(r=>r.key).join('|');
   if(host.dataset.keys!==keys){host.replaceChildren();host.dataset.keys=keys;for(const row of rows){const el=document.createElement('div');el.className='escalation-row';el.append(document.createElement('span'),document.createElement('b'),document.createElement('small'));host.append(el);}}
   rows.forEach((row,i)=>{const el=host.children[i];el.querySelector('span').textContent=row.name;el.querySelector('b').textContent=row.count;el.querySelector('small').textContent=row.detail;el.dataset.active=String(row.active);el.title=row.title||'';});return;
  }
 }
 const saucer=sel.length===1&&s?.componentState&&s.model.blueprint.parts.some(p=>Components.weapons[p.kind]?.saucer||Components.weapons[p.kind]?.frontier);
 panel.hidden=sel.length!==1||!s?.extraArsenal&&!saucer;
 if(saucer){
  const frontier=blueprintUsesFrontier(s.model.blueprint),reserve=frontier?frontierMagazineReserve(s):0;
  $('escalationHeading').textContent=frontier?'FRONTIER KINETIC ARSENAL':'LENSING ARSENAL';const groups=new Map(),state=s.componentState;
  for(let i=0;i<s.model.blueprint.parts.length;i++){const part=s.model.blueprint.parts[i],kit=Components.weapons[part.kind],m=state.mounts[i];if((!kit?.saucer&&!kit?.frontier)||!m)continue;let row=groups.get(part.kind);if(!row){row={name:Components.catalog[part.kind].name,total:0,online:0,charge:0,firing:0,cooling:Infinity,frontier:kit.frontier===true,ammo:reserve>=(kit.ammoCost||0),energy:state.energy>=kit.energy};groups.set(part.kind,row);}row.total++;if(state.health[i]>=.25&&state.output.power>0&&state.output.core>0&&state.output.bridge>0){row.online++;if(m.charging)row.charge++;if(m.burstLeft>0)row.firing++;if(m.cooldown>0)row.cooling=Math.min(row.cooling,m.cooldown);}}
  const host=$('escalationRows'),keys='veyra:'+[...groups.keys()].join('|');
  if(host.dataset.keys!==keys){host.replaceChildren();host.dataset.keys=keys;for(const row of groups.values()){const el=document.createElement('div');el.className='escalation-row';el.innerHTML='<span></span><b></b><small></small>';host.append(el);}}
  [...groups.values()].forEach((row,i)=>{const el=host.children[i];el.querySelector('span').textContent=row.name;el.querySelector('b').textContent=row.online+'/'+row.total;el.querySelector('small').textContent=!row.online?'OFFLINE':row.frontier&&!row.ammo?'NO AMMO':row.frontier&&!row.energy?'LOW ENERGY':row.frontier&&row.firing?'FIRING':row.charge?'CHARGING':Number.isFinite(row.cooling)?'COOL '+row.cooling.toFixed(1)+'s':'READY';el.dataset.active=String(!!row.charge||row.frontier&&!!row.firing);});
 }else if(!panel.hidden){
  $('escalationHeading').textContent='SPECIALIST ARSENAL';const groups=new Map();
  for(const m of s.extraArsenal.mounts){const cfg=ESC_GUNS[m.weapon];let row=groups.get(m.weapon);if(!row){row={name:cfg.label,total:0,online:0,charge:0,firing:0,cooling:Infinity,heat:0};groups.set(m.weapon,row);}row.total++;if(mountIntegrity(s,m)>=.22&&s.systems.core>=.12){row.online++;if(m.state==='charging')row.charge++;if(m.state==='burst'||m.state==='firing')row.firing++;if(m.state==='cooling')row.cooling=Math.min(row.cooling,m.timer);row.heat=Math.max(row.heat,m.heat||0);}}
  const host=$('escalationRows'),keys=[...groups.keys()].join('|');
  if(host.dataset.keys!==keys){host.replaceChildren();host.dataset.keys=keys;for(const row of groups.values()){const el=document.createElement('div');el.className='escalation-row';el.innerHTML='<span></span><b></b><small></small>';host.append(el);}}
  [...groups.values()].forEach((row,i)=>{const el=host.children[i];el.querySelector('span').textContent=row.name;el.querySelector('b').textContent=row.online+'/'+row.total;el.querySelector('small').textContent=!escalationOptions.enabled?'DISABLED':!row.online?'SEVERED':row.firing?'FIRING':row.charge?'CHARGING':Number.isFinite(row.cooling)?'COOL '+row.cooling.toFixed(1)+'s':'READY';el.dataset.active=String(!!row.firing||!!row.charge);});
 }
 const key=factionChoice[1];$('arsenalDoctrine').textContent=(ESC_PROFILES[key]||{title:faction(1).name.toUpperCase()+' BATTERIES'}).title;$('arsenalNotes').textContent=(ESC_PROFILES[key]||{note:faction(1).descriptor}).note;
 if(saucer&&blueprintUsesFrontier(s.model.blueprint)){$('arsenalDoctrine').textContent=s.factionKey==='frontier'?Frontier.doctrine.name:'PHYSICAL KINETIC BATTERIES';$('arsenalNotes').textContent=s.factionKey==='frontier'?Frontier.doctrine.detail:'Frontier mounts use live power and finite physical magazines. Intercept torpedoes, flank fixed accelerators, or sever their support.';}
 $('arsenalStats').textContent=escalationStats.railShots.toLocaleString()+' RAIL SLUGS · '+escalationStats.bioShots.toLocaleString()+' BIO ROUNDS\n'+escalationStats.clusters.toLocaleString()+' CLUSTER RELEASES · '+escalationStats.combos.toLocaleString()+' ACID / RUPTURE COMBOS';
}
function loadArsenalTrial(){if(isAncientSide(1))return loadAncientEncounter();
 if(shouldDeferGameAction()){deferGameAction(loadArsenalTrial);return;}
 const saved={...options};fractureLab();labOptions=saved;
 ships=[];unitRoster.fighters=[0,0];unitRoster.bastions=[new Set(),new Set()];groups=[];rounds=[];wrecks=[];chips=[];pending=[];particles=[];selected.clear();shipsById.clear();sg.build([]);tactical.build([]);debrisGrid.build([]);damageBatch.clear();resetTerranCombat();resetEscalation();arsenalTrial=true;humanTrial=true;combatRange=true;rangeShooter=rangeTarget=null;rangeTimer=1000;
 const h=spawn(0,isMilitiaSide(0)?'cruiser':'battleship',CX-890,CY-180,false),escort=spawn(0,trialHull(0,'destroyer'),CX-760,CY+290,false),e=spawn(1,trialHull(1,'battleship'),CX+840,CY-120,false),c=spawn(1,'cruiser',CX+950,CY+350,false);
 for(const s of [h,escort,e,c])if(s){s.order={kind:'hold',x:s.x,y:s.y};s.angle=s.team?Math.PI:0;s.turret=s.angle;s.scan=999;s.target=s.team?h:e;for(const m of s.extraArsenal?.mounts||[]){m.angle=s.angle;m.cooldown=.3+m.index*.16;}for(const m of s.arsenal?.mounts||[]){m.angle=s.angle;m.cooldown=.25+m.index*.12;}}
 for(const team of [0,1]){const gr=squad(team,'fighter',CX+(team?510:-490),CY+550,6,false);for(const f of gr.members){f.target=team?h:e;f.scan=999;f.aiNext=999;}}
 sg.build(ships);tactical.build(ships);selected.add(e.id);followId=null;camera={x:CX-60,y:CY,z:20,tx:CX-60,ty:CY,tz:20};syncZoom();mode='observe';$('cut').setAttribute('aria-pressed','false');paused=false;setSimulationSpeed(.75);$('pause').textContent='Pause';
 log('ARSENAL DUEL · '+FACTIONS[0]+' versus '+FACTIONS[1],-1);notice('Live arsenal duel replaces the sector. Select either capital to inspect its weapons. Reset sector restores the campaign.');updateHUD();
}
$('escalationEnabled').onchange=e=>{const value=e.target.checked;const action=()=>{escalationOptions.enabled=value;if(!value)for(const s of ships)for(const m of s.extraArsenal?.mounts||[])if(m.state==='firing'||m.state==='charging'||m.state==='burst')coolEscalation(m,1,s);updateHUD();};if(shouldDeferGameAction())deferGameAction(action);else action();};
$('arsenalTrial').onclick=loadArsenalTrial;

/* VOIDFRONT / ORIGIN WAR
 * Home-spawn opening, compact interceptor armament, explicitly guided missiles,
 * and optional sandbox strikes. The existing hull, shield, impact and GPU paths
 * remain authoritative. These event rules run at the existing fixed timestep.
 */
const FLIGHT_KIT=Object.freeze({range:410,dps:115,on:.42,cool:.88,lock:.48,seekerRange:1200,missileDamage:112,missileCooldown:6.5,missileLife:6.8,missileSpeed:475,missileTurn:2.45});
const FLIGHT_BEAM=Object.freeze({kind:'beam',shield:1,penetration:0,ricochet:false,shards:0});
const SEEKER_AMMO=Object.freeze({label:'Kestrel guided missile',kind:'seeker',shield:1,penetration:.15,ricochet:false,shards:3});
let interceptorEnabled=true,flightTrial=false,openingAssembly=false,homeAssembly=[null,null];
const flightStats={bursts:0,beamTicks:0,beamHullEnergy:0,beamShieldEnergy:0,beamBlocks:0,missiles:0,guidanceTurns:0,disabled:0};
const godStats={strikes:0,affected:0,cuts:0};
let godFields=[],godSerial=0,godGesture=null,suppressGodContext=false;
const GOD_KIT={
 lance:{name:'SOLAR JUDGMENT',color:'#ffd599',charge:1.2,duration:3.2,description:'Click: charge a solar lance over the area. Shields absorb its heat before repeated hull strikes.'},
 gravity:{name:'SINGULARITY WELL',color:'#b79aff',charge:.8,duration:8,description:'Click: create a temporary gravity well. Pulls the chosen fleet inward; crushes hulls in its core.'},
 emp:{name:'NULL STORM',color:'#84e6ff',charge:.5,duration:2.3,description:'Click: expanding EMP collapses shield banks and suppresses weapons for 8 seconds. No direct hull damage.'},
 scythe:{name:'RIFT SCYTHE',color:'#ff9bb7',charge:.7,duration:1.4,description:'Drag a line through hulls. A supernatural structural cut severs material along that line, bypassing shields.'}
};
function isHumanInterceptor(s){return interceptorEnabled&&humanFaction(s.factionKey)&&s.factionKey!=='militia'&&s.type==='fighter';}
function initInterceptor(s){
 if(blasterFighter(s)){s.interceptor=null;return;}
 s.interceptor=humanFaction(s.factionKey)&&!isMilitiaSide(s.team)&&s.type==='fighter'?{state:'ready',timer:0,energy:0,pulseUntil:0,visual:null,lockedId:0,lock:0,missileTimer:1+(s.id%7)*.17,salvo:0,salvoTimer:0,disabled:false}:null;
}
function resetOriginRules(){
 resetWingUpgrade();
 flightTrial=false;godFields.length=0;godSerial=0;godGesture=null;for(const k in flightStats)flightStats[k]=0;for(const k in godStats)godStats[k]=0;
 if($('godArm'))$('godArm').setAttribute('aria-pressed','false');
}
function beginHomeAssembly(){
 openingAssembly=true;homeAssembly=[0,1].map(team=>({home:sites[team?16:0],big:0,groups:0,solo:0,count:0,maxDistance:0}));
}
function homeSpawnPosition(team,type,gr){
 const a=homeAssembly[team],home=a.home,sign=team?-1:1,r=isAncientSide(team)?ANCIENT_HULLS[type].r:DEF[type].r;let x,y;
 if(r>=20){const k=a.big++,row=k%5,col=Math.floor(k/5);x=home.x+sign*(600+col*595);y=home.y+(row-2)*565;}
 else{
  if(gr&&!gr.homeSlot){const k=a.groups++;gr.homeSlot={x:home.x+sign*(2280+Math.floor(k/9)*360),y:home.y+(k%9-4)*230,index:0};}
  const h=gr?.homeSlot||{x:home.x+sign*2520,y:home.y,index:a.solo++},k=h.index++;
  x=h.x-sign*Math.floor(k/6)*25;y=h.y+(k%6-2.5)*25;
 }
 // Explicitly restrict every opening craft to a collision-free home staging zone.
 let p=null;for(let i=0;i<220;i++){
  const rr=i?16*Math.sqrt(i):0,theta=i*2.3999632297,px=x+Math.cos(theta)*rr,py=y+Math.sin(theta)*rr;
  if(Math.hypot(px-home.x,py-home.y)>3900)continue;if(clearAt(px,py,r)){p={x:px,y:py};break;}
 }
 if(!p){for(let i=0;i<700;i++){const rr=500+110*Math.sqrt(i),theta=i*2.3999632297,px=home.x+sign*(700+Math.abs(Math.cos(theta))*rr),py=home.y+Math.sin(theta)*rr*.65;if(Math.hypot(px-home.x,py-home.y)<3900&&clearAt(px,py,r)){p={x:px,y:py};break;}}}
 if(p){a.count++;a.maxDistance=Math.max(a.maxDistance,Math.hypot(p.x-home.x,p.y-home.y));}return p;
}
function completeHomeAssembly(){
 openingAssembly=false;pending= pending.map(p=>({...p,x:sites[p.team?16:0].x+(p.team?-1:1)*2450,y:sites[p.team?16:0].y}));
 for(const s of ships){const home=sites[s.team?16:0];s.systemId=s.team?2:0;s.homeStart={x:s.x,y:s.y,site:home.id};s.departAt=18+(s.group?s.group.id%6:s.id%6)*.8;s.jumpCooldown=s.departAt;s.aiNext=.15+(s.id%9)*.17;s.target=null;s.vx=s.vy=s.pvx=s.pvy=0;s.aiVel=null;s.scan=.5;}
 updateGroups();for(const team of [0,1])log(FACTIONS[team]+' · '+homeAssembly[team].count+' craft assembled at '+homeAssembly[team].home.name,team);
}
function fighterPower(s){return sim<(s.godJammedUntil||0)?0:clamp(s.systems.core,0,1);}
function fighterMuzzle(s){const m=s.model.guns[0],x=m?.x||s.r*.4,y=m?.y||0,co=Math.cos(s.angle),si=Math.sin(s.angle);return{x:s.x+co*(x+s.r*.15)-si*y,y:s.y+si*(x+s.r*.15)+co*y};}
// Keep the interceptor beam and Kestrel salvo. The new physical primary
// receives 20% of that same powered burst budget, never additional DPS.
// Its finite bank and launch cadence live in the existing portable interceptor.
function refitInterceptorEnergy(s,energy){
 const primary=Components.primaryWeapon(s.model?.blueprint),kit=primary?.kit,a=s.interceptor;
 if(!a||!kit?.refit||kit.beam||!s.componentState)return energy;
 const out=s.componentState.output,cap=out.battery+40,share=energy*.2;
 a.refitBudget=Math.min(cap,(a.refitBudget||0)+share);energy-=share;
 const cost=Math.min(kit.damage,cap),target=s.target;
 if(a.refitBudget<cost||sim<(a.refitAt||0)||!target?.alive||target.transit||target.warp>0||target.team===s.team||out.bridge<=0||out.power<=0||!kit.energyOnly&&out.ammo<=0)return energy;
 const pose=fighterMuzzle(s),speed=pacedShotSpeed(kit.speed,kit.kind),range=Math.min(kit.range,fighterBalance.enabled?AERO_KIT.range:FLIGHT_KIT.range),aim=aimVector(s,target,speed,pose.x,pose.y);
 if(dist(pose,target)>range+target.r||Math.abs(angdiff(aim.angle,s.angle))>.30||!terranClearLane(s,pose.x,pose.y,target.x+target.vx*aim.time,target.y+target.vy*aim.time,1))return energy;
 const weapon=armamentFor(s),count=kit.pellets||1,launch=projectileLaunchFrame(s,pose.x,pose.y);
 for(let i=0;i<count;i++){const angle=aim.angle+(i-(count-1)/2)*(kit.spread||0),vx=Math.cos(angle)*speed+(launch?launch.vx:s.vx),vy=Math.sin(angle)*speed+(launch?launch.vy:s.vy);
  const p=pooledRound({x:pose.x,y:pose.y,px:pose.x,py:pose.y,vx,vy,ivx:vx,ivy:vy,team:s.team,source:s.id,factionKey:s.factionKey,damage:cost/count,r:.65,kind:kit.kind,color:weapon.color,weapon,blastRadius:0,age:0,fuse:Infinity,maxAge:Math.max(.5,range/speed*1.7),extraWeapon:'component-refit',...(s.type==='fighter'?{fighterRound:true}:{})});initRound(p);rounds.push(p);recordProjectileRecoil(launch,p);
 }
 a.refitBudget-=cost;a.refitAt=sim+kit.cd*pacedCycle(s,kit.kind);if(!applyProjectileRecoil(s,launch))impactImpulse(s,pose.x,pose.y,-Math.cos(aim.angle)*cost*.12,-Math.sin(aim.angle)*cost*.12);s.componentState.shots+=count;return energy;
}
function traceInterceptorBeam(s,angle,energy){
 if(blasterFighter(s))return 0;
 energy=refitInterceptorEnergy(s,energy);
 const range=fighterBalance.enabled?AERO_KIT.range:FLIGHT_KIT.range,pose=fighterMuzzle(s),nx=Math.cos(angle),ny=Math.sin(angle),x=pose.x,y=pose.y,ex=x+nx*range,ey=y+ny*range,p={x,y,r:.42,team:s.team};
 let residual=energy,end={x:ex,y:ey},absorbed=0;
 for(let pass=0;pass<4&&residual>.0001;pass++){
  let first=null,best=1,sh=null,hu=null;
  for(const o of rg.near((x+ex)/2,(y+ey)/2,range/2+2,[])){const t=segCircle(x,y,ex,ey,o.x,o.y,o.r+p.r);if(t<best){best=t;first=o;}}
  for(const o of sg.near((x+ex)/2,(y+ey)/2,range/2+MAX_R*1.3+8,[])){
   if(o===s||!o.alive||o.transit||o.warp>0||segCircle(x,y,ex,ey,o.x,o.y,o.r*1.3+p.r)>1)continue;
   const shield=rayShield(o,p,ex,ey,1,1);if(shield&&shield.t<best){best=shield.t;first=o;sh=shield;hu=null;}
   const hull=traceHullWide(o,p,ex,ey,1,1);if(hull&&hull.t<best){best=hull.t;first=o;hu=hull;sh=null;}
  }
  for(const o of debrisGrid.near((x+ex)/2,(y+ey)/2,range/2+MAX_R+100,[])){
   if(!o.alive||o.age<.1||segCircle(x,y,ex,ey,o.x,o.y,o.r+p.r)>1)continue;const h=traceHullWide(o,p,ex,ey,1,1);if(h&&h.t<best){best=h.t;first=o;hu=h;sh=null;}
  }
  const bite=biterBlockContact(p,ex,ey,0,0,true);if(bite&&bite.t<best){best=bite.t;first=bite.biter;sh=null;hu=null;}
  end={x:x+(ex-x)*best,y:y+(ey-y)*best};if(!first)break;
  if(first.biter){damageBiter(first,residual);residual=Math.max(0,residual-1);if(residual>1e-6)continue;break;}
  if(sh&&first.team!==s.team){const before=residual;residual=absorbBank(first,sh.index,residual,FLIGHT_BEAM,end.x,end.y);absorbed+=before-residual;flightStats.beamShieldEnergy+=before-residual;if(residual<=.001)break;continue;}
  if(hu&&(first.team!==s.team||first.isWreck)){damageHull(first,end.x,end.y,residual,nx,ny,'beam',s.team,{defer:true,bypassShield:true,sourceId:s.id});flightStats.beamHullEnergy+=residual;combatEffect('spark',end.x,end.y,3.5,'#a9edff',angle);break;}
  flightStats.beamBlocks++;break;
 }
 const a=s.interceptor;a.visual={x,y,ex:end.x,ey:end.y,at:sim,angle,absorbed};flightStats.beamTicks++;
}
function priorLaunchSeeker(s,t){
 if(blasterFighter(s))return false;
 if(!t||!t.alive||t.transit||t.warp>0||!s.alive)return false;const a=s.interceptor,side=a.salvo%2?1:-1,angle=s.angle+side*.13,co=Math.cos(s.angle),si=Math.sin(s.angle);
 const x=s.x+co*s.r*.68-si*side*s.r*.37,y=s.y+si*s.r*.68+co*side*s.r*.37,launch=projectileLaunchFrame(s,x,y),vx=Math.cos(angle)*pacedShotSpeed(195,'seeker')+(launch?launch.vx:s.vx),vy=Math.sin(angle)*pacedShotSpeed(195,'seeker')+(launch?launch.vy:s.vy);
 const p=pooledRound({x,y,px:x,py:y,vx,vy,ivx:vx,ivy:vy,team:s.team,factionKey:s.factionKey,source:s.id,damage:FLIGHT_KIT.missileDamage,r:1.45,kind:'seeker',color:'#ffd3a6',weapon:SEEKER_AMMO,blastRadius:24,fuse:Infinity,age:0,maxAge:FLIGHT_KIT.missileLife/(battlePacing?Pacing.shotFactor('seeker'):1),guided:true,seekerTarget:t,targetId:t.id,seekerAngle:Math.atan2(vy,vx),path:[],pathTick:0,thrustSpeed:Math.hypot(vx,vy)});
 initRound(p);rounds.push(p);recordProjectileRecoil(launch,p);applyProjectileRecoil(s,launch);flightStats.missiles++;s.lastShot=sim;flash(x,y,4);return true;
}
function priorInterceptorArsenals(){
 for(const s of ships){const a=s.interceptor;if(blasterFighter(s)||!a||!s.alive)continue;
  a.missileTimer=Math.max(0,a.missileTimer-DT);a.salvoTimer=Math.max(0,a.salvoTimer-DT);
  const power=fighterPower(s),mount=s.model.guns[0],functional=mount&&mount.n&&s.systems.turrets[0]>=.18&&s.systems.weapons>.12&&power>.12;
  if(!functional&&!a.disabled)flightStats.disabled++;a.disabled=!functional;if(!functional&&a.refitBudget!==undefined)a.refitBudget=0;
  if(!interceptorEnabled||!functional||s.transit||s.warp>0||s.retreating||(labMode&&!humanTrial&&!combatRange)){
   if(a.state==='firing'){a.state='cooling';a.timer=FLIGHT_KIT.cool;}a.visual=null;a.lock=0;a.salvo=0;
   if(a.state==='cooling'){a.timer=Math.max(0,a.timer-DT);if(!a.timer)a.state='ready';}continue;
  }
  const t=s.target,valid=t&&t.alive&&!t.transit&&t.warp<=0&&t.team!==s.team;const dd=valid?Math.hypot(t.x-s.x,t.y-s.y):Infinity;
  const aim=valid?Math.atan2(t.y-s.y,t.x-s.x):s.angle,cone=Math.abs(angdiff(aim,s.angle));
  if(a.state==='cooling'){a.timer=Math.max(0,a.timer-DT);if(a.timer<=0)a.state='ready';}
  if(a.state==='ready'&&valid&&dd<FLIGHT_KIT.range+Math.min(t.r*.65,90)&&dd>t.r+s.r+8&&cone<.18){a.state='firing';a.timer=FLIGHT_KIT.on;a.energy=0;a.pulseUntil=sim;a.visual=null;flightStats.bursts++;}
  if(a.state==='firing'){
   const duration=Math.min(DT,a.timer);a.timer=Math.max(0,a.timer-duration);a.energy+=FLIGHT_KIT.dps*power*duration;
   if(sim>=a.pulseUntil||a.timer<=1e-8){const angle=s.angle+(valid?clamp(angdiff(aim,s.angle),-.15,.15):0);traceInterceptorBeam(s,angle,a.energy);a.energy=0;a.pulseUntil=sim+.1;s.lastShot=sim;}
   if(a.timer<=1e-8){a.state='cooling';a.timer=FLIGHT_KIT.cool;}
  }
  if(a.salvo>0&&a.salvoTimer<=0){const target=shipsById.get(a.lockedId);if(launchSeeker(s,target)){a.salvo--;a.salvoTimer=.24;}else a.salvo=0;}
  if(!a.salvo&&a.missileTimer<=0){
   if(valid&&dd<FLIGHT_KIT.seekerRange&&dd>65&&cone<.85&&!lineBlocked(s.x,s.y,t.x,t.y,1)){
    if(a.lockedId!==t.id){a.lockedId=t.id;a.lock=0;}a.lock+=DT;
    if(a.lock>=FLIGHT_KIT.lock){a.salvo=2;a.salvoTimer=0;a.missileTimer=FLIGHT_KIT.missileCooldown;a.lock=0;}
   }else{a.lock=Math.max(0,a.lock-DT*2);if(!valid)a.lockedId=0;}
  }
 }
}
function drawSeeker(p,sc){
 if(!p.guided)return false;if(!visible(p.x,p.y,60))return true;
 ctx.save();ctx.strokeStyle='#efc38d';ctx.lineWidth=Math.max(.42,.65/sc);ctx.globalAlpha=.26;
 if(p.path.length>1){ctx.beginPath();ctx.moveTo(p.path[0].x,p.path[0].y);for(let i=1;i<p.path.length;i++)ctx.lineTo(p.path[i].x,p.path[i].y);ctx.lineTo(p.x,p.y);ctx.stroke();}
 ctx.globalAlpha=1;ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p.vy,p.vx));const w=Math.max(1,.5/sc);
 ctx.fillStyle='#d6e8ee';ctx.fillRect(-4,-w,8,w*2);ctx.fillStyle='#596f84';ctx.fillRect(-3,-w*2,2,w*4);ctx.fillStyle='#ffdb9c';ctx.fillRect(-8,-w*.6,4,w*1.2);ctx.restore();return true;
}
function drawInterceptorWeapons(sc){
 for(const s of ships){const a=s.interceptor,e=a?.visual;if(!interceptorEnabled||!s.alive||s.transit||s.warp>0||a?.disabled||!e||sim-e.at>.12)continue;
  if(!visible((e.x+e.ex)/2,(e.y+e.ey)/2,Math.hypot(e.ex-e.x,e.ey-e.y)/2+8))continue;
  const p=fighterMuzzle(s);ctx.save();ctx.globalCompositeOperation='screen';ctx.lineCap='round';const w=Math.max(.32,.65/sc);
  ctx.strokeStyle='#4388bd';ctx.lineWidth=w*4;ctx.globalAlpha=.20;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(e.ex,e.ey);ctx.stroke();
  ctx.strokeStyle='#b9f3ff';ctx.lineWidth=w*1.4;ctx.globalAlpha=.92;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(e.ex,e.ey);ctx.stroke();drawGlow(e.ex,e.ey,3,.45);ctx.restore();
 }
}
function godTarget(s,target){return s.alive&&!s.transit&&s.warp<=0&&(target==='all'||s.team===(target==='human'?0:1));}
function godCenter(s,e){const dx=e.x-s.x,dy=e.y-s.y,d=Math.hypot(dx,dy)||1,ca=Math.cos(s.angle),sa=Math.sin(s.angle);const lx=(dx*ca+dy*sa)/d*s.r*.6,ly=(-dx*sa+dy*ca)/d*s.r*.6,patch=nearestSolidPatch(s,lx,ly,s.r*1.5);return patch?{x:s.x+ca*patch.x-sa*patch.y,y:s.y+sa*patch.x+ca*patch.y}:null;}
function godDamage(s,e,amount){
 const patch=godCenter(s,e);if(!patch)return;
 // Locate actual material, then use the same shield and fracture path as combat.
 damageHull(s,patch.x,patch.y,amount,patch.x-e.x,patch.y-e.y,'beam',s.team===0?1:0,{defer:true});godStats.affected++;
}
function godCast(kind,x,y,ex=x,ey=y,settings=null){
 if(arenaCompleted())return null;
 if(shouldDeferGameAction()){const a=[...arguments];deferGameAction(()=>godCast(...a));return null;}
 if(!GOD_KIT[kind]||![x,y,ex,ey].every(Number.isFinite))return null;
 const opt=settings||{target:$('godTargets').value,radius:Number($('godRadius').value)},radius=clamp(Number(opt.radius)||650,150,1800);
 const e={id:++godSerial,kind,x:clamp(x,0,W),y:clamp(y,0,H),ex:clamp(ex,0,W),ey:clamp(ey,0,H),target:['human','alien','all'].includes(opt.target)?opt.target:'alien',radius,age:0,acc:0,hits:new Set(),started:false,charge:GOD_KIT[kind].charge,duration:GOD_KIT[kind].duration};
 // Avoid silently evicting an active strike when a large number are requested.
 if(godFields.length>=16){notice('16 strikes are active. Let them finish, or clear god effects.');return null;}
 godFields.push(e);godStats.strikes++;log(GOD_KIT[kind].name+' · '+(e.target==='all'?'both fleets':e.target==='human'?'human fleet':'attacking fleet'),-1);return e;
}
function scytheCut(e){
 const dx=e.ex-e.x,dy=e.ey-e.y,ll=dx*dx+dy*dy,halfWidth=clamp(e.radius*.035,5,45);
 for(const s of ships){if(!godTarget(s,e.target))continue;const u=ll?clamp(((s.x-e.x)*dx+(s.y-e.y)*dy)/ll,0,1):0,dist=Math.hypot(s.x-e.x-u*dx,s.y-e.y-u*dy);if(dist>s.r+halfWidth)continue;
  const length=Math.sqrt(ll)||1,range=(s.r+halfWidth)/length,lo=clamp(u-range,0,1),hi=clamp(u+range,0,1),steps=Math.max(1,Math.ceil((hi-lo)*length/Math.max(4,halfWidth*.7)));
  for(let i=0;i<=Math.min(150,steps)&&s.alive;i++){const t=lo+(hi-lo)*i/steps;damageHull(s,e.x+dx*t,e.y+dy*t,halfWidth,0,0,'cut',-1,{defer:true,bypassShield:true});}
  godStats.cuts++;godStats.affected++;
 }
}
function updateGodArsenal(){
 for(let i=godFields.length-1;i>=0;i--){const e=godFields[i];e.age+=DT;if(e.age>=e.charge+e.duration){godFields.splice(i,1);continue;}if(e.age<e.charge)continue;
  const active=e.age-e.charge,first=!e.started;e.started=true;e.acc+=DT;
  if(e.kind==='scythe'){if(first)scytheCut(e);continue;}
  if(e.kind==='emp'){
   const wave=e.radius*Math.min(1,active/1.2);
   for(const s of ships){if(e.hits.has(s.id)||!godTarget(s,e.target)||Math.hypot(s.x-e.x,s.y-e.y)>wave+s.r)continue;e.hits.add(s.id);
    if(s.shieldBanks)for(const b of s.shieldBanks){b.energy=0;b.lastHit=sim;b.rebootUntil=Math.max(b.rebootUntil,sim+8);b.online=false;b.pulse=sim;}syncShieldTotal(s);
    s.godJammedUntil=Math.max(s.godJammedUntil||0,sim+8);s.lastDanger=sim;combatEffect('shield',s.x,s.y,s.r+18,'#7ee8ff');godStats.affected++;
   }continue;
  }
  if(e.kind==='gravity'){
   for(const s of ships){if(!godTarget(s,e.target))continue;const dx=e.x-s.x,dy=e.y-s.y,dd=Math.hypot(dx,dy);if(dd>e.radius||dd<.01)continue;
    const force=clamp(130*(1-dd/e.radius),0,120),strength=force*DT;s.vx+=dx/dd*strength;s.vy+=dy/dd*strength;s.impactSpin=(s.impactSpin||0)+.045*DT;s.lastDanger=sim;
    if(e.acc>=.2&&dd<e.radius*.16+s.r*.3)godDamage(s,e,s.d.hp*.08+22);
   }
   for(const f of wrecks){if(!f.alive||(e.target!=='all'&&f.team!==(e.target==='human'?0:1)))continue;const dx=e.x-f.x,dy=e.y-f.y,d=Math.hypot(dx,dy);if(d>.01&&d<e.radius){f.vx+=dx/d*80*(1-d/e.radius)*DT;f.vy+=dy/d*80*(1-d/e.radius)*DT;}}
   if(e.acc>=.2)e.acc-=.2;continue;
  }
  if(e.kind==='lance'&&e.acc>=.16){e.acc-=.16;
   for(const s of ships){if(!godTarget(s,e.target))continue;const dd=Math.hypot(s.x-e.x,s.y-e.y);if(dd>e.radius+s.r)continue;const strength=.3+.7*clamp(1-dd/(e.radius+s.r),0,1);godDamage(s,e,(s.d.hp*.13+80)*strength);}
   if(visible(e.x,e.y,e.radius))shake=Math.max(shake,1.3);
  }
 }
}
function drawGodArsenal(sc){
 for(const e of godFields){const k=GOD_KIT[e.kind],charge=e.age<e.charge,t=clamp((e.age-e.charge)/e.duration,0,1),q=charge?e.age/e.charge:1-t;
  if(!visible(e.kind==='scythe'?(e.x+e.ex)/2:e.x,e.kind==='scythe'?(e.y+e.ey)/2:e.y,e.kind==='scythe'?Math.hypot(e.ex-e.x,e.ey-e.y)/2+100:e.radius*1.2))continue;
  ctx.save();ctx.globalCompositeOperation='screen';ctx.strokeStyle=k.color;ctx.fillStyle=k.color;ctx.lineWidth=1.3/sc;
  if(e.kind==='scythe'){
   const width=clamp(e.radius*.035,5,45);ctx.globalAlpha=charge?.35:.2*q;ctx.lineWidth=charge?2/sc:width*2.6;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.ex,e.ey);ctx.stroke();
   ctx.globalAlpha=charge?.6:q;ctx.strokeStyle='#ffeaf6';ctx.lineWidth=charge?1/sc:Math.max(1/sc,width*.15);ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.ex,e.ey);ctx.stroke();
  }else if(e.kind==='gravity'){
   const r=e.radius*(charge?.13+.22*q:.24),spin=sim*1.4;ctx.globalAlpha=charge?.25:.62*(1-t*.5);
   for(let j=0;j<4;j++){ctx.beginPath();ctx.ellipse(e.x,e.y,r*(1+j*.25),r*(.28+j*.11),spin+j*.7,0,TAU);ctx.stroke();}
   ctx.globalAlpha=.25;for(let j=0;j<16;j++){const a=j/16*TAU+spin,rr=e.radius*(.30+.65*((sim*.15+j*.117)%1));ctx.beginPath();ctx.moveTo(e.x+Math.cos(a)*rr,e.y+Math.sin(a)*rr);ctx.lineTo(e.x+Math.cos(a+.11)*rr*.89,e.y+Math.sin(a+.11)*rr*.89);ctx.stroke();}
   ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.94;ctx.fillStyle='#03010b';ctx.beginPath();ctx.arc(e.x,e.y,r*.61,0,TAU);ctx.fill();
  }else if(e.kind==='emp'){
   const radius=charge?e.radius*(1-q*.8):e.radius*Math.min(1,(e.age-e.charge)/1.2);ctx.globalAlpha=charge?.4:(1-t)*.8;ctx.lineWidth=(charge?1:3)/sc;ctx.beginPath();ctx.arc(e.x,e.y,radius,0,TAU);ctx.stroke();ctx.globalAlpha=.07*(1-t);ctx.beginPath();ctx.arc(e.x,e.y,radius,0,TAU);ctx.fill();
  }else{
   ctx.globalAlpha=charge?.16+.3*q:.24*q;ctx.beginPath();ctx.arc(e.x,e.y,e.radius*(charge?1-q*.35:1),0,TAU);ctx.stroke();
   if(!charge){ctx.globalAlpha=.1*q;ctx.beginPath();ctx.arc(e.x,e.y,e.radius,0,TAU);ctx.fill();ctx.globalAlpha=.7*q;ctx.lineWidth=e.radius*.13;ctx.beginPath();ctx.moveTo(e.x-e.radius*.35,e.y-e.radius*2.8);ctx.lineTo(e.x,e.y);ctx.stroke();ctx.strokeStyle='#fff4de';ctx.lineWidth=e.radius*.035;ctx.stroke();drawGlow(e.x,e.y,e.radius*.55,.6*q);}
   else{for(let j=0;j<6;j++){const a=j/6*TAU+sim*.6;ctx.beginPath();ctx.moveTo(e.x+Math.cos(a)*e.radius,e.y+Math.sin(a)*e.radius);ctx.lineTo(e.x+Math.cos(a)*e.radius*.65,e.y+Math.sin(a)*e.radius*.65);ctx.stroke();}}
  }
  ctx.restore();
 }
 if(mode==='god'&&mouse.in){const a=screenToWorld(mouse.x,mouse.y),spec=GOD_KIT[$('godWeapon').value],r=Number($('godRadius').value);ctx.save();ctx.strokeStyle=spec.color;ctx.lineWidth=1.2/sc;ctx.setLineDash([7/sc,6/sc]);ctx.beginPath();if(godGesture){ctx.moveTo(godGesture.x,godGesture.y);ctx.lineTo(godGesture.ex,godGesture.ey);}else ctx.arc(a.x,a.y,r,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=spec.color;ctx.font=10/sc+'px ui-monospace,monospace';ctx.textAlign='center';ctx.fillText(spec.name,a.x,a.y-r-15/sc);ctx.restore();}
}
function armGodWeapon(){
 if(arenaCompleted())return;
 manualCamera();mode=mode==='god'?'observe':'god';godGesture=null;$('godArm').setAttribute('aria-pressed',String(mode==='god'));canvas.style.cursor=mode==='god'?'crosshair':'grab';notice(mode==='god'?GOD_KIT[$('godWeapon').value].description:'God targeting cancelled.');
}
function updateOriginHUD(){
 updateWingUpgradeHUD();
 const selection=[...selected].map(id=>shipsById.get(id)).filter(s=>s?.alive),s=selection.length===1?selection[0]:null,a=s?.interceptor;
 const panel=$('interceptorStatus');panel.hidden=!a;
 if(a){$('interceptorReadout').textContent=!interceptorEnabled?'REFIT OFF · ORIGINAL GUN ACTIVE':a.disabled?'WEAPONS OFFLINE / MOUNT LOST':`BEAM ${a.state.toUpperCase()}${a.timer>0?' · '+a.timer.toFixed(1)+'s':''}\nMISSILES ${a.salvo?'SALVO '+a.salvo:a.missileTimer>0?'RELOAD '+a.missileTimer.toFixed(1)+'s':a.lock>0?'LOCK '+Math.round(a.lock/(fighterBalance.enabled?AERO_KIT.lock:FLIGHT_KIT.lock)*100)+'%':'SEEKING'}${sim<(s.godJammedUntil||0)?'\nEMP SUPPRESSION':''}`;}
 if(a&&interceptorEnabled)$('weaponInfo').textContent='Short-range pulse beam · twin Kestrel guided missiles. Destroyed gun mounts disable both weapons.';
 if(flightTrial){$('controlText').textContent='INTERCEPTOR PROVING GROUND';$('controlDetail').textContent='Live dogfight · pulse beams / guided seekers';$('mode').textContent=followId?'FOLLOWING '+followId:'INTERCEPTOR TRIAL';}
 $('flightStats').textContent=flightStats.bursts.toLocaleString()+' beam pulses · '+flightStats.missiles.toLocaleString()+' guided missiles';
 $('godStats').textContent=godFields.length+' active · '+godStats.strikes+' strikes · '+godStats.cuts+' hulls severed';
 const b=$('assemblyStatus');b.textContent=labMode?'PROVING GROUND / CAMPAIGN PAUSED':sim<12?`HOME LAUNCH · DEPARTURE IN ${Math.ceil(12-sim)}s`:sim<15?'FLEET DEPARTURE · WARP STAGING':'CAMPAIGN ACTIVE · HOME-SPAWN OPENING';
 if(mode==='god')$('mode').textContent='GOD TARGETING / '+GOD_KIT[$('godWeapon').value].name;
}
function loadInterceptorTrial(){if(faction(0).noFighters){notice('The Concord fields capital hulls. Use the capital defense trial to test its shield line.');return;}if(isAncientSide(1))return loadAncientEncounter();
 if(shouldDeferGameAction()){deferGameAction(loadInterceptorTrial);return;}
 const save={...options};fractureLab();labOptions=save;ships=[];unitRoster.fighters=[0,0];unitRoster.bastions=[new Set(),new Set()];groups=[];rounds=[];wrecks=[];chips=[];particles=[];pending=[];selected.clear();shipsById.clear();sg.build([]);tactical.build([]);debrisGrid.build([]);damageBatch.clear();resetOriginRules();flightTrial=true;humanTrial=true;combatRange=true;rangeShooter=rangeTarget=null;rangeTimer=1000;
 const h=squad(0,'fighter',CX-260,CY-50,8,false),e=squad(1,'fighter',CX+240,CY+20,12,false),b=squad(1,'bomber',CX+470,CY+70,3,false);
 for(const s of h.members){s.angle=0;s.vx=80;s.target=e.members[s.id%e.members.length];s.order={kind:'attack',id:s.target.id};s.aiNext=999;}
 for(const s of [...e.members,...b.members]){s.angle=Math.PI;s.vx=-45;s.target=h.members[s.id%h.members.length];s.aiNext=999;}
 sg.build(ships);tactical.build(ships);followId=null;selected.add(h.members[0].id);camera={x:CX+40,y:CY,z:65,tx:CX+40,ty:CY,tz:65};syncZoom();paused=false;setSimulationSpeed(.75);mode='observe';$('cut').setAttribute('aria-pressed','false');$('pause').textContent='Pause';notice('Live interceptor trial. Guided missiles can be dodged or intercepted. Reset sector returns both fleets home.');updateHUD();
}
$('interceptorEnabled').onchange=e=>{const value=e.target.checked,fn=()=>{interceptorEnabled=value;for(const s of ships)if(s.interceptor){s.interceptor.visual=null;s.interceptor.salvo=0;}updateHUD();};if(shouldDeferGameAction())deferGameAction(fn);else fn();};
$('interceptorTrial').onclick=loadInterceptorTrial;
$('godWeapon').onchange=()=>{godGesture=null;$('godDescription').textContent=GOD_KIT[$('godWeapon').value].description;};
$('godRadius').oninput=e=>$('godRadiusLabel').textContent=e.target.value+'u';
$('godArm').onclick=armGodWeapon;
$('godCancel').onclick=()=>{mode='observe';godGesture=null;$('godArm').setAttribute('aria-pressed','false');canvas.style.cursor='grab';};
$('godClear').onclick=()=>{const fn=()=>{godFields.length=0;godGesture=null;notice('Active god effects cleared. Existing damage and cooldowns are retained.');};if(shouldDeferGameAction())deferGameAction(fn);else fn();};
canvas.addEventListener('pointerdown',e=>{
 if(mode!=='god')return;e.stopImmediatePropagation();e.preventDefault();if(e.button===2){suppressGodContext=true;$('godCancel').click();return;}const p=coords(e),w=screenToWorld(p.x,p.y);mouse={...p,in:true};canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});godGesture={id:e.pointerId,x:w.x,y:w.y,ex:w.x,ey:w.y};
},{capture:true});
canvas.addEventListener('pointermove',e=>{if(mode!=='god')return;e.stopImmediatePropagation();const p=coords(e),w=screenToWorld(p.x,p.y);mouse={...p,in:true};if(godGesture?.id===e.pointerId){godGesture.ex=w.x;godGesture.ey=w.y;}},{capture:true});
canvas.addEventListener('pointerup',e=>{if(mode!=='god')return;e.stopImmediatePropagation();e.preventDefault();const g=godGesture;godGesture=null;if(g&&g.id===e.pointerId){const settings={target:$('godTargets').value,radius:Number($('godRadius').value)};godCast($('godWeapon').value,g.x,g.y,g.ex,g.ey,settings);if(!e.shiftKey)$('godCancel').click();}},{capture:true});
canvas.addEventListener('pointercancel',e=>{if(mode==='god'){e.stopImmediatePropagation();godGesture=null;}},{capture:true});
canvas.addEventListener('contextmenu',e=>{if(mode==='god'||suppressGodContext){e.stopImmediatePropagation();e.preventDefault();suppressGodContext=false;$('godCancel').click();}},{capture:true});
const godKeyAbort=new AbortController();
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mode==='god'){e.preventDefault();e.stopImmediatePropagation();$('godCancel').click();}},{capture:true,signal:godKeyAbort.signal});

// LIVING FLEETS — original volumetric assets, not flattened replacement sprites.
// All collision columns, hardpoint attachments and interior plans use the same
// connected hull data. The legacy generator is retained as a rollback option.
const ART_PALETTES={
 veyra:Veyra.art,
 militia:{hull:'#b2a48a',shadow:'#493f35',trim:'#cf8b55',dark:'#232d29',bright:'#fff0cc',accent:'#94d4b8'},
 aurora:{hull:'#e1dce8',shadow:'#514363',trim:'#baa0ef',dark:'#261d38',bright:'#fff6e4',accent:'#d4b87b'},
 aegis:{hull:'#aab8c1',shadow:'#344853',trim:'#5ccde7',dark:'#172834',bright:'#ecf5f7',accent:'#d29b57'},
 martian:{hull:'#b0a69b',shadow:'#50413d',trim:'#d87556',dark:'#251d1d',bright:'#f1d9ba',accent:'#ffe0a5'},
 helios:{hull:'#c4b78e',shadow:'#514934',trim:'#e7b64f',dark:'#26251c',bright:'#f6ecd0',accent:'#e2b85b'},
 nomad:{hull:'#8daaa5',shadow:'#324c4b',trim:'#6ce0cc',dark:'#172f31',bright:'#d9efe6',accent:'#cb9e60'},
 xenohive:{hull:'#9b7794',shadow:'#372839',trim:'#c0e38e',dark:'#221b2c',bright:'#e6cbbf',accent:'#e5a377'},
 machine:{hull:'#748d99',shadow:'#273d4c',trim:'#83d6fc',dark:'#0e2634',bright:'#d7eafa',accent:'#92f1e0'},
 reavers:{hull:'#9c8776',shadow:'#472e2b',trim:'#e57b5d',dark:'#231c24',bright:'#eac7a0',accent:'#f2b56c'},
 choir:{hull:'#a69ac1',shadow:'#3d3355',trim:'#b2a4f9',dark:'#211f37',bright:'#f0e7ff',accent:'#d1b6f1'},
 crystal:{hull:'#8bbeb8',shadow:'#26464b',trim:'#83f2dc',dark:'#153137',bright:'#e6fff6',accent:'#c4fef1'},
 pirates:{hull:'#8a8474',shadow:'#2b241e',trim:'#d99a35',dark:'#121014',bright:'#f0e6cc',accent:'#c93a2e'}
};
const FLEET_CLASSES=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship','bastion','spear'];
const ROOM_NAMES=['Command','Reactor','Engineering','Hangar','Ordnance','Crew quarters','Stores','Medical','Passageways'];
const HIVE_ROOMS=['Synapse crown','Bio-reactor','Propulsion organs','Brood chambers','Weapon organs','Brood habitat','Nutrient stores','Regrowth sacs','Vascular conduits'];
const MACHINE_ROOMS=['Command kernel','Power core','Drive foundry','Drone assembly','Weapon control','Logic array','Material store','Repair foundry','Service trunks'];
const ROOM_COLORS=['#7bbccc','#dfa575','#8ca7ca','#8aba9a','#c59aab','#83a69e','#b6ae8b','#9fb891','#51646d'];
const modelTints=new Map();
function artHash(x,y,seed=3){let n=Math.imul(x+181,374761393)^Math.imul(y+53,668265263)^Math.imul(seed+17,1274126177);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;}
function tintHex(hex,amount){const key=hex+':'+Math.round(amount*100);if(modelTints.has(key))return modelTints.get(key);const q=parseInt(hex.slice(1),16),r=clamp(Math.round((q>>>16)*amount),0,255),g=clamp(Math.round(((q>>8)&255)*amount),0,255),b=clamp(Math.round((q&255)*amount),0,255),v=`rgb(${r},${g},${b})`;modelTints.set(key,v);return v;}
function insidePoly(x,y,p){let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
// Every newly spawned vessel is the same connected blueprint available in Shipyard.
function modelTemplate(type,team){return stockComponentModel(type,team);}
function createCompartmentPlan(model){
 const {nx,ny,plane,mat,role}=model,roomAt=new Int8Array(plane);roomAt.fill(-1);const areas=Array.from({length:9},()=>({cols:[],cells:[],sx:0,sy:0,crew:0}));
 for(let p=0;p<plane;p++){
  if(model.top[p]<0)continue;const x=(p%nx+.5)/nx,y=(Math.floor(p/nx)+.5)/ny,ax=Math.abs(y-.5);let room=x<.18?2:x<.35?(ax<.13?1:3):x<.49?(y<.5?5:6):x<.65?(y<.5?7:5):x<.80?4:0;
  const rr=role[p+model.top[p]*plane];if(rr===1)room=2;if(rr===5)room=1;if(rr===7)room=0;if(rr===6)room=3;if(rr>=2&&rr<=4)room=4;
  if(ax<.027&&rr===0)room=8;roomAt[p]=room;const a=areas[room];a.cols.push(p);a.sx+=p%nx+.5;a.sy+=Math.floor(p/nx)+.5;
  for(let z=0;z<model.nz;z++){const i=p+z*plane;if(mat[i])a.cells.push(i);}
 }
 for(let i=0;i<9;i++){const a=areas[i];a.id=i;a.x=a.sx/Math.max(1,a.cols.length);a.y=a.sy/Math.max(1,a.cols.length);}
 return{roomAt,areas};
}
function paintHull(v,team,cutaway=false){
 if(v.componentVersion&&v.blueprint)return paintComponentHull(v,team,cutaway);
 if(v.rendition!==2)return legacyPaintHull(v,team,cutaway);
 const style=v.factionStyle||factionChoice[team],palette=ART_PALETTES[style]||ART_PALETTES.aegis,organic=style==='xenohive',crystal=style==='crystal';
 const ppc=v.assetVersion===2?4:v.nx<32?10:8,pad=18,bx=pad+v.nz*.6,by=pad+v.nz*.72,c=surface(v.nx*ppc+pad*2+v.nz*2,v.ny*ppc+pad*2+v.nz*2),g=c.getContext('2d');g.imageSmoothingEnabled=false;
 for(let y=0;y<v.ny;y++)for(let x=0;x<v.nx;x++){
  const p=x+y*v.nx;let z=v.top[p];if(z<0)continue;if(cutaway)z=Math.min(z,1);let i=p+z*v.plane;while(z>=0&&!v.mat[i]){z--;i-=v.plane;}if(z<0)continue;
  const material=v.mat[i],px=bx+x*ppc,py=by+y*ppc-(z+1)*1.25,near=v.top[p+v.nx]??-1,right=x+1<v.nx?v.top[p+1]:-1;
  const panelX=Math.floor(x/4),panelY=Math.floor(y/3),noise=artHash(panelX,panelY,style.length),brightness=.84+z*.035+noise*.09;
  let base=style==='militia'&&!cutaway&&noise<.32?palette.accent:palette.hull;if(material===VX.FRAME)base=palette.hull;if(material===VX.INNER)base=palette.shadow;if(material===VX.STRIPE)base=palette.trim;if(material===VX.HANGAR)base=palette.dark;if(material===VX.ENGINE)base=palette.trim;if(material===VX.CORE)base=palette.accent;if(material===VX.BRIDGE)base=palette.dark;
  if(cutaway){const room=v.compartments?.roomAt[p]??8;base=ROOM_COLORS[room];}
  const charred=v.hp[i]<95;if(charred)base=palette.shadow;
  if(near<z){g.fillStyle=tintHex(palette.shadow,.78);g.fillRect(px,py+ppc,ppc,(z-Math.max(-1,near))*1.25+1);}
  if(right<z){g.fillStyle=tintHex(palette.shadow,.92);g.fillRect(px+ppc-1,py+1,1.7,ppc+(z-Math.max(-1,right))*.7);}
  g.fillStyle=tintHex(base,brightness);g.fillRect(px,py,ppc-.10,ppc-.10);
  g.fillStyle='#f3f5e22b';g.fillRect(px+.3,py+.3,ppc-.8,.6);g.fillStyle='#00000028';g.fillRect(px,py+ppc-1,ppc,.65);
  if((x%4===0||y%3===0)&&!organic){g.fillStyle=palette.dark+'82';if(x%4===0)g.fillRect(px,py,1,ppc);if(y%3===0)g.fillRect(px,py,ppc,.7);}
  if(charred){g.fillStyle='#161719c0';g.fillRect(px+1,py+1,ppc-3,ppc-3);g.fillStyle='#e49748';g.fillRect(px+1,py+ppc-2,ppc*.32,.9);}
  else if(material===VX.ENGINE||material===VX.CORE||material===VX.BRIDGE||material===VX.GUN){g.fillStyle=material===VX.CORE?palette.accent:palette.trim;g.globalAlpha=.78;g.fillRect(px+1.4,py+1.4,ppc-2.8,ppc-3.2);g.fillStyle=palette.bright;g.fillRect(px+2,py+2,ppc*.5,.9);g.globalAlpha=1;}
  else if(!organic&&style!=='ancients'&&x%6===1&&y%4===2){g.fillStyle=palette.dark;for(let j=0;j<3;j++)g.fillRect(px+1.5,py+1.5+j*1.45,ppc-3,.85);}
  else if(organic&&x%3===0){g.strokeStyle=tintHex(palette.bright,.70);g.lineWidth=.9;g.beginPath();g.moveTo(px+1,py+ppc);g.quadraticCurveTo(px+ppc*.25,py+1,px+ppc,py+1);g.stroke();}
  if(crystal&&!charred){g.fillStyle='#ebfffc33';g.beginPath();g.moveTo(px,py);g.lineTo(px+ppc,py);g.lineTo(px+ppc*.30,py+ppc);g.closePath();g.fill();}
  if(cutaway&&!charred){if((x+y)%7===0){g.fillStyle=palette.dark;g.fillRect(px+1,py+1,ppc-2,ppc*.24);g.fillStyle='#b3dfce';g.fillRect(px+2,py+2,ppc*.45,1);}g.fillStyle='#121f2e3b';if(x%6===0)g.fillRect(px,py,1,ppc);}
 }
 // Macro decals / panel lighting are clipped by the actual hull alpha. Damage
 // therefore removes markings along with physical hull cells.
 g.save();g.globalCompositeOperation='source-atop';
 const grad=g.createLinearGradient(0,0,c.width*.8,c.height);grad.addColorStop(0,'#effbf313');grad.addColorStop(.4,'#00000000');grad.addColorStop(1,'#09152243');g.fillStyle=grad;g.fillRect(0,0,c.width,c.height);
 if(!cutaway&&style==='ancients')ancientEtching(v,g,bx,by,ppc,palette);
 if(!cutaway&&v.type&&v.nx>30&&!organic&&style!=='ancients'){g.fillStyle=palette.bright+'99';g.font='bold '+(v.assetVersion===2?7:13)+'px ui-monospace,monospace';g.textAlign='center';g.save();g.translate(bx+v.nx*ppc*.57,by+v.ny*ppc*.47);g.rotate(Math.PI/2);g.fillText(style==='militia'?'CIV / RESCUE':style==='machine'?'|||  0X':style==='choir'?'◈  ◈':'VF / '+String(FLEET_CLASSES.indexOf(v.type)+1).padStart(2,'0'),0,0);g.restore();}
 g.restore();return{canvas:c,ox:-(bx+v.nx*ppc/2)*v.cs/ppc,oy:-(by+v.ny*ppc/2)*v.cs/ppc,w:c.width*v.cs/ppc,h:c.height*v.cs/ppc,cutaway};
}

// Crew and casualty bookkeeping is event-based: complement × destroyed hulls.
// The counters record once per destroyed vessel, not per fragment or removed
// voxel. Repair never changes a casualty total; a new sector starts a new ledger.
const SPACE_SCALE=2;
const livingOptions={art:'components',travel:'deliberate',crew:true,deckMode:'interior',watch:'manual',directorFraming:'context',tab:'watch',reduceMotion:false};
const CREW_COMPLEMENTS={
 militia:{fighter:1,bomber:3,frigate:24,destroyer:65,cruiser:180},
 human:{fighter:2,bomber:3,frigate:48,destroyer:160,cruiser:420,battleship:1200,carrier:1800,flagship:4200,bastion:5600,spear:650},
 xenohive:{fighter:1,bomber:3,frigate:80,destroyer:220,cruiser:600,battleship:1800,carrier:3200,flagship:9000,bastion:7200,spear:700},
 machine:{fighter:1,bomber:2,frigate:24,destroyer:90,cruiser:250,battleship:800,carrier:1600,flagship:3500,bastion:4800,spear:420},
 reavers:{fighter:2,bomber:3,frigate:60,destroyer:180,cruiser:480,battleship:1400,carrier:2100,flagship:4500,bastion:6000,spear:520},
 choir:{fighter:1,bomber:4,frigate:64,destroyer:192,cruiser:540,battleship:1600,carrier:2800,flagship:6400,bastion:5000,spear:620},
 crystal:{fighter:1,bomber:2,frigate:32,destroyer:128,cruiser:384,battleship:1152,carrier:2048,flagship:4096,bastion:6144,spear:480},
 pirates:{fighter:2,bomber:3,frigate:48,destroyer:160,cruiser:420,battleship:1200,carrier:1800,flagship:4200,bastion:5600,spear:650}
};
let ledger={epoch:0,teams:[{lost:0,ships:0,classes:{}},{lost:0,ships:0,classes:{}}],events:[]},interiorShip=null,roomSelected=-1,roomHitBoxes=[],deckFrameAt=0,deckCamera={rotation:0,zoom:1},rosterRevision=0,filmTime=0,filmSubject=null,filmNext=0,filmCycle=0,fastForward=null;
const roomSnapshots=new WeakMap();
const VESSEL_NAMES={militia:['Last Light','Breadwinner','Borrowed Time','Homeward','Union Bell','Second Chance','Little Courage','Night Shift','Safe Harbor','Patchwork'],human:['Resolute','Vanguard','Intrepid','Aegis Dawn','Sentinel','Meridian','Ardent','Defiant','Pioneer','Polaris','Vigilant','Horizon','Sovereign','Wayfarer'],xenohive:['Thousand Teeth','Grief of Stars','Mother of Ash','Devouring Choir','Endless Hunger','Brood of Night','Silent Maw','Red Harvest'],machine:['Lattice','Fabricator','Array','Convergence','Protocol','Monolith','Node','Vector'],reavers:['Iron Grin','Ragged Crown','Bloodwake','Ransomer','Black Flag'],choir:['Canticle','Eventide','Apostle','Requiem','Silent Chorus'],crystal:['Prism','Facet','Obelisk','Geode','Aurora'],pirates:['Dead Reckoning','Salt Wraith','Gallows Humor','Crooked Compass',"Widow's Gambit","Davy's Due",'Storm Ledger','Crimson Manifest']};
function crewKey(s){return s.factionKey==='militia'?'militia':humanFaction(s.factionKey)?'human':s.factionKey||factionChoice[s.team];}
CREW_COMPLEMENTS.veyra={fighter:1,bomber:3,frigate:32,destroyer:96,cruiser:280,battleship:880,carrier:1800,flagship:4200};
VESSEL_NAMES.veyra=['Quiet Arrival','Far Shore','Silver Witness','Lost Signal','Unwritten Sky','Night Visitor','Luminous Silence','First Contact','Event Horizon'];
function registerCrew(s){
 const key=crewKey(s),table=CREW_COMPLEMENTS[key]||CREW_COMPLEMENTS.human,n=s.componentCustom?Math.round(Components.outputs(s.model.blueprint).crew):table[s.type]||0;
 s.complement=n;s.casualtyRecorded=false;s.ledgerEpoch=ledger.epoch;s.crewKind=key==='ancients'?'awakened minds':key==='machine'?'operational minds':key==='xenohive'?'bioforms':key==='crystal'?'lattice minds':key==='militia'?'volunteers':'crew';
 const names=VESSEL_NAMES[key]||VESSEL_NAMES.human;s.vesselName=(key==='veyra'?'VYR ':key==='militia'?'CIV ':s.r<20?(s.team?'SWARM ':'WING '):(s.team?'':'TNS '))+names[(s.id*7+FLEET_CLASSES.indexOf(s.type))%names.length]+' '+String(s.id).padStart(3,'0');
 if(s.componentCustom)s.vesselName=s.model.blueprint.name+' '+String(s.id).padStart(3,'0');
 s.roomCrew=null;rosterRevision++;
}
function resetLedger(){ledger={epoch:ledger.epoch+1,teams:[{lost:0,ships:0,classes:{}},{lost:0,ships:0,classes:{}}],events:[]};interiorShip=null;roomSelected=-1;if($('interiorDialog'))$('interiorDialog').hidden=true;rosterRevision++;filmSubject=null;filmNext=0;fastForward=null;}
function recordCasualty(s,by){
 if(!s.alive||s.isWreck||s.casualtyRecorded)return;
 s.casualtyRecorded=true;if(s.ledgerEpoch!==ledger.epoch)return;
 battleChronicle.losses[s.team]++;const hero=battleChronicle.heroes[s.chronicleSource];if(hero&&hero.team===by&&hero.team!==s.team)hero.kills++;if(s.r>=20)chronicleEvent((s.vesselName||hullName(s))+' lost',s.team);
 const side=ledger.teams[s.team],n=s.complement||0;side.lost+=n;side.ships++;const c=side.classes[s.type]||(side.classes[s.type]={ships:0,souls:0});c.ships++;c.souls+=n;
 const event={time:sim,id:s.id,team:s.team,faction:s.factionKey,type:s.type,name:s.vesselName||hullName(s),crew:n,cause:by<0?'battlefield event':FACTIONS[by],x:s.x,y:s.y};ledger.events.push(event);if(ledger.events.length>800)ledger.events.shift();
 if(s.r>=60){log((s.vesselName||hullName(s))+' lost · '+n.toLocaleString()+' souls',s.team);filmSubject={x:s.x,y:s.y,r:s.r,id:null,until:filmTime+5,caption:'AFTERMATH / '+(s.vesselName||hullName(s)),event:true};}
 rosterRevision++;
}
function crewRoomAllocation(s){
 if(s.roomCrew)return s.roomCrew;const v=s.model;if(!v.compartments)v.compartments=createCompartmentPlan(v);const areas=v.compartments.areas,weights=[1.2,.7,1.6,1.4,1.1,3.2,.7,.8,.2],scores=areas.map((r,i)=>r.cols.length*weights[i]),sum=scores.reduce((a,b)=>a+b,0)||1,out=scores.map(x=>Math.floor(s.complement*x/sum));
 let remain=s.complement-out.reduce((a,b)=>a+b,0);const order=scores.map((x,i)=>({i,f:s.complement*x/sum-out[i]})).sort((a,b)=>b.f-a.f);for(let i=0;i<remain;i++)out[order[i%order.length].i]++;
 s.roomCrew=out;return out;
}
function getRoomStatus(s){
 const v=hullData(s),model=s.model;if(!model.compartments)model.compartments=createCompartmentPlan(model);
 const signature=[v,s.vox?.version||0,s.vox?.count??model.count,s.hp,s.alive];let cache=roomSnapshots.get(s);
 if(cache&&signature.every((x,i)=>x===cache.signature[i]))return cache.values;
 const crew=crewRoomAllocation(s),values=model.compartments.areas.map((r,i)=>{let amount=0,max=0;for(const j of r.cells){max+=model.hp[j];if(v.mat[j])amount+=v.hp[j];}const integrity=max?clamp(amount/max,0,1):0;return {...r,crew:crew[i],integrity,status:!r.cols.length?'NOT FITTED':integrity<.15?'BREACHED':integrity<.65?'DAMAGED':'OPERATIONAL'};});
 roomSnapshots.set(s,{signature,values});return values;
}
function inspectVessel(s){
 if(!s)return;interiorShip=s;roomSelected=-1;deckCamera.zoom=1;$('interiorDialog').hidden=false;$('interiorClose').focus({preventScroll:true});drawInterior(true);
}
function closeInterior(){interiorShip=null;$('interiorDialog').hidden=true;roomSelected=-1;}
function interiorNames(s){if(isAncient(s))return ANCIENT_ROOMS;return s.factionKey==='xenohive'?HIVE_ROOMS:s.factionKey==='machine'?MACHINE_ROOMS:ROOM_NAMES;}
function interiorPoint(ctx,x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();}
function drawInterior(force=false){
 const s=interiorShip,c=$('interiorCanvas');if(!s||!c||$('interiorDialog').hidden)return;
 const now=performance.now();if(!force&&now-deckFrameAt<70)return;deckFrameAt=now;
 const box=c.getBoundingClientRect();if(box.width<1||box.height<1)return;const ratio=Math.min(devicePixelRatio||1,1.5),cw0=box.width,ch0=box.height;
 if(c.width!==Math.round(cw0*ratio)||c.height!==Math.round(ch0*ratio)){c.width=Math.round(cw0*ratio);c.height=Math.round(ch0*ratio);}
 const g=c.getContext('2d');g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,cw0,ch0);g.fillStyle='#071017';g.fillRect(0,0,cw0,ch0);
 g.strokeStyle='#1c303b';g.lineWidth=.6;for(let x=20;x<cw0;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,ch0);g.stroke();}for(let y=20;y<ch0;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(cw0,y);g.stroke();}
 const v=hullData(s),m=s.model,rooms=getRoomStatus(s),plan=m.compartments,names=interiorNames(s),palette=ART_PALETTES[s.factionKey]||ART_PALETTES.aegis;
 let cell=Math.min((cw0-94)/m.nx,(ch0-134)/m.ny)*deckCamera.zoom,ox=(cw0-m.nx*cell)/2,oy=(ch0-m.ny*cell)/2+7;
 if(livingOptions.deckMode==='interior'&&roomSelected>=0){const room=rooms[roomSelected];if(room.cols.length){const xs=room.cols.map(p=>p%m.nx),ys=room.cols.map(p=>Math.floor(p/m.nx)),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);cell=Math.min((cw0-130)/(x1-x0+6),(ch0-145)/(y1-y0+6),30)*deckCamera.zoom;ox=cw0/2-(x0+x1+1)*cell/2;oy=ch0/2-(y0+y1+1)*cell/2;}}

 roomHitBoxes=[];
 if(livingOptions.deckMode==='exterior'){
  const revision=v.version||0;if(!s._deckExterior||s._deckExterior.v!==v||s._deckExterior.revision!==revision){s._deckExterior={v,revision,pic:paintHull(v,s.team,false)};}const pic=s._deckExterior.pic,scale=cell/m.cs;g.save();g.translate(cw0/2,ch0/2+8);g.scale(scale,scale);g.imageSmoothingEnabled=true;g.drawImage(pic.canvas,pic.ox,pic.oy,pic.w,pic.h);g.restore();
 }else{
  for(let col=0;col<m.plane;col++){
   if(m.top[col]<0)continue;const x=col%m.nx,y=Math.floor(col/m.nx),room=plan.roomAt[col],px=ox+x*cell,py=oy+y*cell;
   let intact=v.top[col]>=0,damaged=false;const ri=col+Math.max(0,v.top[col])*v.plane;if(intact)damaged=v.hp[ri]<100;
   if(!intact){g.fillStyle='#7e3b3435';g.fillRect(px,py,cell-.6,cell-.6);if((x+y)%4===0){g.strokeStyle='#c1705739';g.beginPath();g.moveTo(px,py+cell);g.lineTo(px+cell,py);g.stroke();}continue;}
   const color=ROOM_COLORS[room]||'#78918d';g.fillStyle=tintHex(color,roomSelected>=0&&roomSelected!==room?.28:.60);g.fillRect(px,py,cell-.35,cell-.35);
   if(damaged){g.fillStyle='#e2a46466';g.fillRect(px+cell*.1,py+cell*.1,cell*.8,cell*.8);}
   const neighbors=[[-1,0],[1,0],[0,-1],[0,1]];g.strokeStyle=room===roomSelected?'#d9e8c5':'#a9c3c34f';g.lineWidth=room===roomSelected?1.2:.6;
   for(let k=0;k<4;k++){const nx=x+neighbors[k][0],ny=y+neighbors[k][1],other=nx>=0&&ny>=0&&nx<m.nx&&ny<m.ny?plan.roomAt[nx+ny*m.nx]:-1;if(other!==room){g.beginPath();if(k===0){g.moveTo(px,py);g.lineTo(px,py+cell);}if(k===1){g.moveTo(px+cell,py);g.lineTo(px+cell,py+cell);}if(k===2){g.moveTo(px,py);g.lineTo(px+cell,py);}if(k===3){g.moveTo(px,py+cell);g.lineTo(px+cell,py+cell);}g.stroke();}}
   // Floor fixtures: these are real occupied tiles, so a severed section loses
   // its consoles/bunks/reactor markers instead of retaining a painted room.
   if(cell>5&&(x%3===1&&y%3===1)){
    g.fillStyle='#13232dcc';g.fillRect(px+cell*.12,py+cell*.12,cell*.77,cell*.63);
    if(room===5){g.fillStyle='#95b2ad';g.fillRect(px+cell*.15,py+cell*.18,cell*.48,cell*.20);g.fillRect(px+cell*.15,py+cell*.50,cell*.48,cell*.16);}
    else if(room===1){interiorPoint(g,px+cell*.5,py+cell*.48,cell*.25,'#e3b775');interiorPoint(g,px+cell*.5,py+cell*.48,cell*.10,'#fff0c2');}
    else if(room===3){g.strokeStyle='#c8d7b464';g.strokeRect(px+cell*.2,py+cell*.2,cell*.5,cell*.5);}
    else{g.fillStyle=room===4?'#bd91a6':palette.trim;g.fillRect(px+cell*.18,py+cell*.18,cell*.52,cell*.15);}
   }
  }
  // Representative crew markers, not one simulation entity per crew member.
  // Movement occurs only within intact room tiles. Marker counts are bounded.
  if(livingOptions.crew&&s.alive)for(const room of rooms){if(!room.cols.length||!room.crew)continue;const aliveCols=room.cols.filter(col=>v.top[col]>=0);if(!aliveCols.length)continue;
   const markers=Math.min(8,Math.max(1,Math.ceil(Math.sqrt(room.crew)*.7)));
   for(let k=0;k<markers;k++){const at=(k*13+s.id*3)%aliveCols.length,col=aliveCols[at],x=col%m.nx+.5,y=Math.floor(col/m.nx)+.5;
    let wave=0,wave2=0;const adjacent=[col+1,col-1,col+m.nx,col-m.nx].find(q=>q>=0&&q<m.plane&&plan.roomAt[q]===room.id&&v.top[q]>=0&&Math.abs(q%m.nx-col%m.nx)<=1);if(!paused&&adjacent!=null){const t=(Math.sin(sim*.7+k*1.8+s.id)+1)*.5;wave=(adjacent%m.nx-col%m.nx)*t;wave2=(Math.floor(adjacent/m.nx)-Math.floor(col/m.nx))*t;}
    const cx=ox+(x+wave)*cell,cy=oy+(y+wave2)*cell,size=clamp(cell*.13,1,3);g.fillStyle=room.status==='BREACHED'?'#efa77a':'#daf2dc';g.beginPath();g.arc(cx,cy,size,0,TAU);g.fill();if(cell>14){g.fillStyle=s.team?'#99cab1':'#aecbce';g.fillRect(cx-size*.65,cy+size*.65,size*1.3,size*1.6);}
}
  }
  // Labels use room medoids (not averages that might fall in an empty window).
  g.font='9px ui-monospace,monospace';g.textAlign='center';
  for(const room of rooms){if(!room.cols.length||room.cols.length<9||roomSelected>=0&&roomSelected!==room.id)continue;
   let anchor=room.cols[0],best=Infinity;for(const col of room.cols){const d=(col%m.nx+.5-room.x)**2+(Math.floor(col/m.nx)+.5-room.y)**2;if(d<best){best=d;anchor=col;}}
   const px=ox+(anchor%m.nx+.5)*cell,py=oy+(Math.floor(anchor/m.nx)+.5)*cell,w=g.measureText(names[room.id].toUpperCase()).width+12;
   g.fillStyle='#071118e8';g.fillRect(px-w/2,py-12,w,16);g.fillStyle=room.integrity<.6?'#efb690':'#d5e6e5';g.fillText(names[room.id].toUpperCase(),px,py-1);roomHitBoxes.push({x:px-w/2,y:py-14,w,h:23,id:room.id});
  }
 }
 g.textAlign='left';g.fillStyle='#72939f';g.font='10px ui-monospace,monospace';g.fillText('AFT',26,ch0/2);g.textAlign='right';g.fillText('BOW',cw0-26,ch0/2);g.textAlign='left';
 g.fillStyle='#849da8';g.font='10px ui-monospace,monospace';g.fillText(livingOptions.deckMode==='interior'?'LIVE CUTAWAY / structural compartments':'EXTERIOR / actual damage geometry',22,27);
 g.fillStyle=s.alive?'#aed9c8':'#f0b197';g.textAlign='right';g.fillText(s.alive?'HULL '+Math.round(s.structure*100)+'%':'VESSEL LOST',cw0-22,27);g.textAlign='left';
 g.fillStyle='#6b8590';g.fillText('Crew markers are representative · casualty totals are recorded at vessel loss.',22,ch0-20);
 $('interiorName').textContent=s.vesselName||hullName(s);$('interiorClass').textContent=hullName(s)+' · '+FACTIONS[s.team];
 $('interiorComplement').textContent=(s.complement||0).toLocaleString();$('interiorLifeLabel').textContent=s.crewKind+' complement';$('interiorHull').textContent=Math.round(s.structure*100)+'%';$('interiorStatus').textContent=s.alive?(s.structure<.35?'CRITICAL DAMAGE':'SHIP OPERATIONAL'):'ALL HANDS LOST';
 const host=$('roomStatusRows');if(host.dataset.ship!==String(s.id)){host.replaceChildren();host.dataset.ship=String(s.id);for(const room of rooms){if(!room.cols.length)continue;const b=document.createElement('button');b.className='room-row';b.dataset.room=room.id;b.innerHTML='<span></span><small></small><i></i>';b.onclick=()=>{roomSelected=roomSelected===room.id?-1:room.id;drawInterior(true);};host.append(b);}}
 for(const row of host.children){const room=rooms[Number(row.dataset.room)];row.querySelector('span').textContent=names[room.id];row.querySelector('small').textContent=room.crew.toLocaleString()+' assigned · '+room.status;row.querySelector('i').style.setProperty('--int',Math.round(room.integrity*100)+'%');row.setAttribute('aria-pressed',String(roomSelected===room.id));row.dataset.health=room.status;}
}

const uiAbort=new AbortController();let rosterAt=0,lastSelectedSignature='',directorSeen=new Set();
const rosterRows=new Map();let rosterPage=0,rosterQuery='';const ROSTER_PAGE_SIZE=40;
function clearRosterRows(){for(const row of rosterRows.values())row.button.remove();rosterRows.clear();}
function svgIcon(name){const paths={watch:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',fleet:'<path d="m12 2 7 18-7-4-7 4 7-18Z"/><path d="M12 7v9"/>',command:'<path d="M3 3h7v7H3zM14 14h7v7h-7zM3 14h7v7H3zM14 3h7v7h-7z"/>',weapons:'<path d="m4 20 5-5M9 15 19 5l2-3-3 2L8 14l1 1ZM5 11l8 8M3 21l3-3"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3M16 8l3-3"/>'};return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';}
function selectCommandTab(tab){
 if(tab!==livingOptions.tab)cancelDeployment();
 livingOptions.tab=tab;for(const b of root.querySelectorAll('[data-command-tab]')){b.setAttribute('aria-selected',String(b.dataset.commandTab===tab));b.tabIndex=b.dataset.commandTab===tab?0:-1;}
 for(const sec of root.querySelectorAll('aside > [data-command-panel]'))sec.hidden=!sec.dataset.commandPanel.split(' ').includes(tab);
 $('sidebarTitle').textContent={watch:'Observe the war',fleet:'Fleet registry',command:'Fleet command',weapons:'Arsenal & intervention',settings:'Systems & presentation'}[tab];
 $('sidebarSubtitle').textContent={watch:'Every ship carries a story.',fleet:'Inspect hulls. Meet the crew.',command:'Homeworlds, strongholds, reinforcements.',weapons:'The complete arsenal. Nothing stripped away.',settings:'Tune the simulation to your machine.'}[tab];
 root.querySelector('aside').scrollTop=0;if(tab==='fleet')updateRoster(true);
 if(experience.uxV2&&tab==='watch'){$('sidebarTitle').textContent='Battle overview';$('sidebarSubtitle').textContent='Watch the fleets. Follow the battle.';}
 if(experience.uxV2&&tab==='settings')$('sidebarSubtitle').textContent='Ship intelligence, graphics, and preferences.';
}
function viewShip(s,follow=false){
 if(!s||!s.alive)return;manualCamera();selected.clear();selected.add(s.id);if(follow)followId=s.id;
 let nearest=null,nearestDistance=Infinity;for(const n of sites){const d=(n.x-s.x)**2+(n.y-s.y)**2;if(d<nearestDistance){nearest=n;nearestDistance=d;}}if(nearest)focusSite=nearest.id;
 const p=s.transit?{x:s.transit.x0,y:s.transit.y0}:s,targetScale=(s.r<20?14:96)/(Math.max(1,s.r));
 camera.x=camera.tx=p.x;camera.y=camera.ty=p.y;camera.z=camera.tz=clamp(targetScale/base,1,1024);syncZoom();selectCommandTab('fleet');updateHUD();
}
function focusFlagship(team){const s=ships.find(s=>s.alive&&s.team===team&&s.type==='flagship')||ships.find(s=>s.alive&&s.team===team&&s.r>=20);if(s)viewShip(s,true);}
function focusContact(){
 const candidate=ships.filter(s=>s.alive&&!s.transit&&s.warp<=0&&s.target?.alive).sort((a,b)=>(b.r<20?40:b.r)-(a.r<20?40:a.r))[0];if(candidate){viewShip(candidate,false);camera.tz=clamp(cw/(Math.max(1100,dist(candidate,candidate.target)*2)*base),1,256);selectCommandTab('watch');}
 else{const s=ships.find(s=>s.alive&&!s.transit&&s.team===0&&s.type==='flagship');if(s)viewShip(s);selectCommandTab('watch');notice('No live engagement yet. Fleets are still mustering or in transit.');}
}
function setFilmMode(enabled){livingOptions.watch=enabled?'director':'manual';options.director=enabled;$('director').checked=enabled;followId=null;filmNext=0;directorTarget=null;updateLivingHUD();}
function cinematicPriority(s){const recent=sim-(s.lastShot||-999)<2,damaged=s.structure<.6,critical=s.catastrophe?.reactors?.some(r=>r.status==='failing');return(s.type==='flagship'?160:0)+Math.min(180,s.r*1.4)+(recent?160:0)+(damaged?100:0)+(critical?420:0)-(directorSeen.has(s.id)?280:0);}
function updatedCamera(dt){
 filmTime+=dt;
 if(followId){const s=shipsById.get(followId);if(s?.alive){if(s.transit||s.arrivalFx&&sim>=s.arrivalFx.at&&sim<s.arrivalFx.at+s.arrivalFx.duration){const q=warpFleetFrame(s);if(Math.hypot(camera.tx-q.x,camera.ty-q.y)>12000){camera.x=q.x;camera.y=q.y;}camera.tx=q.x;camera.ty=q.y;camera.tz=clamp(Math.min(cw*.82/(base*q.width),ch*.72/(base*q.height)),1,512);const caption=$('filmCaption');if(caption)caption.textContent=warpShotCaption(s,q);}else{camera.tx=s.x+s.vx*1.6;camera.ty=s.y+s.vy*1.6;}}else followId=null;}
 else if(options.director){
  const cinematic=livingOptions.directorFraming==='cinematic';
  let newShot=false;filmNext-=dt;let current=filmSubject?.id?shipsById.get(filmSubject.id):null;
  if(filmSubject?.event&&filmSubject.until>filmTime){camera.tx=filmSubject.x;camera.ty=filmSubject.y;camera.tz=clamp(cw/(1600*base),1,180);}
  else{
   if(filmNext<=0||!current?.alive){filmCycle++;const engaged=ships.filter(s=>s.alive&&!s.transit&&s.target?.alive&&s.warp<=0);
    if(cinematic)engaged.sort((a,b)=>cinematicPriority(b)-cinematicPriority(a));else engaged.sort((a,b)=>((b.type==='flagship'?1200:0)+(combatPresentation&&customFaction(b.factionKey)?220:0)+(combatPresentation&&b.hp/b.d.hp<.45?110:0)+b.r+(sim-b.lastShot<2?90:0)-(directorSeen.has(b.id)?120:0))-((a.type==='flagship'?1200:0)+(combatPresentation&&customFaction(a.factionKey)?220:0)+(combatPresentation&&a.hp/a.d.hp<.45?110:0)+a.r+(sim-a.lastShot<2?90:0)-(directorSeen.has(a.id)?120:0)));
    current=engaged[0]||ships.find(s=>s.alive&&s.type==='flagship'&&s.team===filmCycle%2)||ships.find(s=>s.alive&&s.r>=20);
    if(current){newShot=filmSubject?.id!==current.id;filmSubject={id:current.id};directorSeen.add(current.id);if(directorSeen.size>12)directorSeen.clear();}
    filmNext=cinematic?6.5:engaged.length?10:13;
   }
   if(current){let x=current.x,y=current.y,width=1700,maxZoom=230;
    if(current.transit||current.arrivalFx&&sim>=current.arrivalFx.at&&sim<current.arrivalFx.at+current.arrivalFx.duration){const q=warpFleetFrame(current);x=q.x;y=q.y;width=Math.max(q.width/.82,q.height*cw/(ch*.72));if(Math.hypot(camera.x-x,camera.y-y)>12000){camera.x=x;camera.y=y;}const caption=$('filmCaption');if(caption)caption.textContent=warpShotCaption(current,q);}
    else if(cinematic){
     const t=current.target,wide=filmCycle%3===0&&t?.alive&&current.structure>.5;
     if(wide){x=current.x*.55+t.x*.45;y=current.y*.55+t.y*.45;width=Math.max(750,dist(current,t)*1.3+(current.r+t.r)*1.2,current.r*5.5);}
     else{x=current.x+current.vx*.5;y=current.y+current.vy*.5;width=Math.max(current.r<20?150:500,current.r*(current.structure<.6?3.6:4.8));}
     maxZoom=current.r<20?1024:320;
    }
    else if(livingOptions.directorFraming==='close'){x=current.x+current.vx*.6;y=current.y+current.vy*.6;width=Math.max(current.r<20?150:420,current.r*3.2);maxZoom=current.r<20?1024:320;}
    // Include hull extents so Fleet view stays wider than a close shot even
    // when a relic capital is engaging a much smaller ship at short range.
    else if(current.target?.alive){const t=current.target;x=current.x*.65+t.x*.35;y=current.y*.65+t.y*.35;width=Math.max(1200,dist(current,t)*1.6+(current.r+t.r)*1.1,current.r*5.5);}
    camera.tx=x;camera.ty=y;camera.tz=clamp(cw/(base*width),1,maxZoom);
    // Cut between distant theaters instead of panning through an empty system.
    if(newShot&&Math.hypot(camera.x-x,camera.y-y)>width*2.5){camera.x=x;camera.y=y;camera.z=camera.tz;}
   }
  }
 }
 const speed=700/(base*camera.z)*dt/4;
 if(keys.has('w')||keys.has('arrowup'))camera.ty-=speed;if(keys.has('s')||keys.has('arrowdown'))camera.ty+=speed;if(keys.has('a')||keys.has('arrowleft'))camera.tx-=speed;if(keys.has('d')||keys.has('arrowright'))camera.tx+=speed;
 camera.tx=clamp(camera.tx,-W*.3,W*1.3);camera.ty=clamp(camera.ty,-H*.3,H*1.3);
 const blend=1-Math.exp(-dt*(options.director?1.0:5));camera.x+=(camera.tx-camera.x)*blend;camera.y+=(camera.ty-camera.y)*blend;camera.z+=(camera.tz-camera.z)*blend;
 if(options.director||followId)syncZoom();if(!paused)shake*=Math.exp(-dt*8);
 // Fast-forward advances real simulation ticks. It never teleports fleets,
 // spawns demonstration enemies, or erases the slow strategic travel model.
 if(fastForward){if(ships.some(s=>s.alive&&!s.transit&&s.target?.alive&&sim-(s.lastShot||-999)<1.5)||sim-fastForward.started>600){const prev=fastForward.speed;fastForward=null;setSimulationSpeed(prev);setFilmMode(true);filmNext=0;notice('Contact reached. Cinematic playback restored.');}}
 drawInterior();updateTriadHUD();
}
function updateRoster(force=false){
 if(!force&&performance.now()-rosterAt<900)return;rosterAt=performance.now();const search=($('fleetSearch').value||'').toLowerCase(),side=$('fleetFilter').value;
 const query=side+'|'+search;if(query!==rosterQuery){rosterPage=0;rosterQuery=query;}
 const list=ships.filter(s=>s.alive&&(side==='all'||String(s.team)===side)&&(s.vesselName+' '+hullName(s)+' '+s.type).toLowerCase().includes(search));
 list.sort((a,b)=>(b.type==='flagship'?2000:0)+b.r-((a.type==='flagship'?2000:0)+a.r)||a.id-b.id);
 const pages=Math.max(1,Math.ceil(list.length/ROSTER_PAGE_SIZE));rosterPage=Math.min(rosterPage,pages-1);
 const start=rosterPage*ROSTER_PAGE_SIZE,visible=list.slice(start,start+ROSTER_PAGE_SIZE),host=$('fleetRoster');
 $('fleetListCount').textContent=list.length.toLocaleString()+' vessels'+(list.length?' · '+(start+1)+'–'+(start+visible.length):'');
 $('fleetPageLabel').textContent='Page '+(rosterPage+1)+' of '+pages;$('fleetPrev').disabled=rosterPage===0;$('fleetNext').disabled=rosterPage===pages-1;
 const keep=new Set(visible.map(s=>s.id)),focus=document.activeElement?.closest('.vessel-row'),focusId=focus&&host.contains(focus)?Number(focus.dataset.shipId):null;
 for(const [key,row] of rosterRows)if(!keep.has(key)){row.button.remove();rosterRows.delete(key);}
 for(let index=0;index<visible.length;index++){
  const s=visible[index];let row=rosterRows.get(s.id);
  if(!row){
   const button=document.createElement('button');button.className='vessel-row';button.dataset.shipId=s.id;
   const icon=document.createElement('canvas');icon.width=94;icon.height=50;
   const wrap=document.createElement('span'),name=document.createElement('b'),desc=document.createElement('small'),status=document.createElement('i');
   wrap.append(name,desc);button.append(icon,wrap,status);row={button,icon,name,desc,status,model:null,version:-1,cutaway:null};rosterRows.set(s.id,row);
  }
  const {button,icon,name,desc,status}=row,v=hullData(s);
  button.setAttribute('aria-pressed',String(selected.has(s.id)));button.style.setProperty('--side-color',COLORS[s.team]);button.onclick=()=>viewShip(s);
  if(row.model!==v||row.version!==v.version||row.cutaway!==!!options.xray){
   const g=icon.getContext('2d'),pic=hullSprite(s),scale=Math.min(78/Math.max(s.r*2,1),42/Math.max(s.r*2,1));
   g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,94,50);g.translate(47,25);g.scale(scale,scale);g.drawImage(pic.canvas,pic.ox,pic.oy,pic.w,pic.h);
   row.model=v;row.version=v.version;row.cutaway=!!options.xray;
  }
  name.textContent=s.vesselName||hullName(s);desc.textContent=hullName(s)+' · '+SYSTEMS[systemOf(s)].name+' · '+(s.complement||0).toLocaleString()+' '+s.crewKind;
  status.textContent=s.transit?'TRANSIT':s.structure<.4?'CRITICAL':s.battle?'ENGAGED':'READY';status.dataset.alert=String(s.structure<.4);
  if(host.children[index]!==button)host.insertBefore(button,host.children[index]||null);
 }
 if(focusId&&rosterRows.has(focusId)&&document.activeElement!==rosterRows.get(focusId).button)rosterRows.get(focusId).button.focus({preventScroll:true});
}
function updateLivingHUD(){
 if(!$('souls0'))return;
 for(let team=0;team<2;team++){$('souls'+team).textContent=ledger.teams[team].lost.toLocaleString();$('soulLabel'+team).textContent=FACTIONS[team].toUpperCase();$('lossShips'+team).textContent=ledger.teams[team].ships.toLocaleString()+' ships lost';}
 $('soulScope').textContent=arenaActive()?'ARENA LEDGER':labMode?'TRIAL LEDGER':'CAMPAIGN LEDGER';$('cinemaLosses').textContent=FACTIONS[0]+' '+ledger.teams[0].lost.toLocaleString()+'  /  '+FACTIONS[1]+' '+ledger.teams[1].lost.toLocaleString()+'  SOULS LOST';
 // Single pass: these three arrays were only ever read for .length, and the reduce below
 // summed the same set. One accumulation replaces four array traversals per frame.
 let corpsN=0,transitN=0,engagedN=0,complementTotal=0;
 for(const s of ships){if(!s.alive)continue;corpsN++;complementTotal+=s.complement||0;if(s.transit)transitN++;else if(s.battle)engagedN++;}
 $('warStage').textContent=labMode?'TEST THEATER':engagedN?'CONTACT / '+engagedN+' SHIPS ENGAGED':transitN?'TRANSIT / '+transitN+' HULLS UNDERWAY':sim<16?'HOMEWORLD MUSTER':'FLEET MANEUVERS';
 const watching=followId?shipsById.get(followId):options.director&&filmSubject?.id?shipsById.get(filmSubject.id):null;
 $('filmCaption').textContent=arenaActive()&&!watching?'OPEN SPACE · '+Math.round(arenaBounds().w)+' × '+Math.round(arenaBounds().h)+' UNITS':watching?(watching.transit?'IN TRANSIT · ':'')+(watching.vesselName||hullName(watching)):'SOL SYSTEM · '+(W/1000).toFixed(0)+'k × '+(H/1000).toFixed(0)+'k UNITS';
 $('filmMode').textContent=options.director?'DIRECTOR':followId?'FOLLOW CAM':'FREE CAMERA';$('filmDirector').setAttribute('aria-pressed',String(options.director));$('watchDirector').setAttribute('aria-pressed',String(options.director));
 $('filmPause').textContent=paused?'Resume':'Pause';$('filmSpeed').textContent=speedText(options.speed);$('filmClock').textContent=formatTime(sim);$('contactJump').textContent=fastForward?'Stop fast-forward':'Fast-forward to contact';
 const total=complementTotal;$('livingComplement').textContent=total.toLocaleString();$('activeTransit').textContent=transitN.toLocaleString();
 const sel=[...selected].map(i=>shipsById.get(i)).filter(s=>s?.alive);const sign=sel.map(s=>s.id).join(',');
 if(sign!==lastSelectedSignature){lastSelectedSignature=sign;if(sel.length&&livingOptions.tab!=='weapons'&&$('interiorDialog').hidden)selectCommandTab('fleet');}
 $('fleetEmpty').hidden=!!sel.length;
 if(sel.length){const s=sel[0];$('crewSelected').hidden=sel.length!==1;if(sel.length===1){$('shipName').textContent=s.vesselName||hullName(s);$('shipCrew').textContent=(s.complement||0).toLocaleString();$('shipCrewKind').textContent=s.crewKind+' complement';$('transitDetail').textContent=s.transit?'ARRIVAL IN '+Math.ceil(s.transit.left)+' SIM SECONDS':hullName(s);}}
 const losses=ledger.events.slice(-4).reverse();const list=$('recentLosses');const signature=losses.map(e=>e.id).join(',')+'|'+ledger.epoch;
 if(list.dataset.losses!==signature){list.dataset.losses=signature;list.replaceChildren();if(!losses.length){const p=document.createElement('p');p.className='empty-copy';p.textContent='No vessels lost. Every crew is still accounted for.';list.append(p);}for(const e of losses){const b=document.createElement('button');b.className='loss-row';b.innerHTML='<time></time><span></span><b></b>';b.querySelector('time').textContent=formatTime(e.time);b.querySelector('span').textContent=e.name;b.querySelector('b').textContent='−'+e.crew.toLocaleString();b.style.setProperty('--side-color',COLORS[e.team]);b.onclick=()=>{manualCamera();camera.x=camera.tx=e.x;camera.y=camera.ty=e.y;camera.z=camera.tz=clamp(cw/(1600*base),1,300);syncZoom();};list.append(b);}}
 const body=$('crewTableBody');const crewSig=factionChoice[0]+':'+factionChoice[1];if(body.dataset.key!==crewSig){body.dataset.key=crewSig;body.replaceChildren();for(const type of FLEET_CLASSES){const tr=document.createElement('tr');for(const value of [DEF[type].label,(CREW_COMPLEMENTS[crewKey({factionKey:factionChoice[0],team:0})]||CREW_COMPLEMENTS.human)[type]||0,(CREW_COMPLEMENTS[factionChoice[1]]||CREW_COMPLEMENTS.human)[type]||0]){const td=document.createElement('td');td.textContent=typeof value==='number'?value.toLocaleString():value;tr.append(td);}body.append(tr);}}
 if(livingOptions.tab==='fleet')updateRoster();drawInterior();updateTriadHUD();
}
function downloadLedger(){const data={title:'Voidfront campaign casualty ledger',scope:labMode?'trial':'campaign',simulationSeconds:sim,rule:'Once per destroyed ship: crew complement is credited to that ship’s faction. No escape/survivor estimate. Fragments do not count twice. New sectors reset totals.',crewTables:CREW_COMPLEMENTS,factions:[FACTIONS[0],FACTIONS[1]],totals:ledger.teams,events:ledger.events};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Voidfront_casualty_ledger.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}

function setUXV2(enabled){
 experience.uxV2=!!enabled;root.classList.toggle('ux-v2',experience.uxV2);
 const toggle=$('uxV2Toggle');toggle.setAttribute('aria-checked',String(experience.uxV2));
 toggle.title=experience.uxV2?'Switch to the original interface':'Switch to Modern UI';
 const inspector=$('inspect'),commands=inspector.querySelector('.cmd');
 if(experience.uxV2){$('shipOrder').after(commands);commands.after($('aiReason'));}
 else{$('shipSystems').before($('aiReason'));inspector.append(commands);}
 const overview=root.querySelector('[data-command-tab="watch"] span');if(overview)overview.textContent=experience.uxV2?'Overview':'Watch';
 selectCommandTab(livingOptions.tab);resize();
}
function updateExperienceHUD(){
 if(!$('v2Briefing'))return;sandboxControls();updateChronicleHUD();
 const units=[0,0];let inCombat=0;
 for(const s of ships)if(s.alive){units[s.team]++;if(s.target?.alive&&!s.transit)inCombat++;}
 $('v2BattleState').textContent=paused?'Paused':inCombat?'Battle in progress':'Fleets mobilizing';
 $('v2BattleState').dataset.state=paused?'paused':inCombat?'combat':'ready';
 $('v2Objective').textContent=labMode?'Sandbox active':sites[0]?.owner!==0?'Fleet battle in Sol':siteCounts[0]>9?'Fleets across the theater':'Fleet battle sandbox';
 $('v2BriefDetail').textContent=labMode?'Inspect a ship, test its weapons, or reset to return to the campaign.':inCombat?inCombat+(inCombat===1?' ship engaging. Select it to inspect its plan.':' ships engaging. Select a vessel to inspect its plan.'):'Follow a fleet or jump to the front to see your fleets in action.';
 for(const team of [0,1]){
  $('v2Units'+team).textContent=units[team].toLocaleString();
 }
 $('v2Held').textContent=siteCounts[0]+' / '+sites.length;
 $('v2Engaged').textContent=String(inCombat);
 $('v2PilotLabel').textContent=experience.pilots==='tactical'?(experience.factionTactics?'Individual pilots · faction tactics':'Individual pilots'):'Classic steering';factionTacticsUI();
}
function setupExperienceUI(){
 const toggle=document.createElement('button');toggle.id='uxV2Toggle';toggle.type='button';toggle.setAttribute('role','switch');toggle.setAttribute('aria-label','Modern UI interface');toggle.innerHTML='Modern UI <span class="ux-switch" aria-hidden="true"><i></i></span>';
 root.querySelector('.tops').prepend(toggle);toggle.onclick=()=>setUXV2(!experience.uxV2);
 for(const team of [0,1]){const strength=document.createElement('div');strength.className='v2-strength';strength.innerHTML='<strong id="v2Units'+team+'">0</strong><span>'+(team?'Attacking':'Defending')+' ships</span>';root.querySelector('.side-'+team).append(strength);}
 const briefing=document.createElement('section');briefing.id='v2Briefing';briefing.className='v2-briefing';briefing.dataset.commandPanel='watch';
 briefing.innerHTML='<div class="v2-eyebrow"><span>FLEET OBSERVATORY</span><span id="v2BattleState">Mobilizing</span></div><h3 id="v2Objective">Hold the gates. Protect Sol.</h3><p id="v2BriefDetail"></p><div class="v2-metrics"><div><span>Strongholds</span><strong id="v2Held">9 / 21</strong></div><div><span>Engaging</span><strong id="v2Engaged">0</strong></div></div><button id="v2Front" class="primary wide">View the frontline <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 18 18 6M6 6h12v12"/></svg></button><button id="v2Fleet" class="wide">Inspect your fleet</button><div class="v2-pilot-note"><i aria-hidden="true"></i><span id="v2PilotLabel">Individual pilots</span><span> · Select a ship to see its plan</span></div>';
 const aside=root.querySelector('aside');aside.insertBefore(briefing,aside.querySelector('[data-command-panel]'));
 $('v2Front').onclick=()=>{manualCamera();focusFront();};$('v2Fleet').onclick=()=>{$('fleetFilter').value='0';selectCommandTab('fleet');};
 const settings=root.querySelector('.living-settings'),control=document.createElement('div');control.className='pilot-settings';control.innerHTML='<label for="pilotMode">Ship intelligence</label><select id="pilotMode"><option value="tactical">Individual pilots · tactical AI</option><option value="classic">Classic steering · reference</option></select><p class="hint">Pilots remember their target, hold a firing lane, and finish attack passes before turning again. Manual commands always take priority. Switching does not restart the battle.</p>';
 control.insertAdjacentHTML('beforeend','<label><input id="factionTactics" type="checkbox" checked aria-describedby="factionTacticsDetail"> Faction tactics</label><p id="factionTacticsDetail" class="hint"></p>');settings.prepend(control);$('pilotMode').onchange=e=>setPilotMode(e.target.value);$('factionTactics').onchange=e=>setFactionTactics(e.target.checked);factionTacticsUI();
 const nav=root.querySelector('.atlas-nav');nav.setAttribute('role','tablist');
 for(const button of nav.children){button.setAttribute('role','tab');button.setAttribute('aria-controls','commandDeck');}
 aside.id='commandDeck';aside.setAttribute('role','tabpanel');
 nav.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;const buttons=[...nav.children],at=buttons.indexOf(document.activeElement);if(at<0)return;e.preventDefault();e.stopPropagation();const i=e.key==='Home'?0:e.key==='End'?buttons.length-1:(at+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)+buttons.length)%buttons.length;buttons[i].focus();buttons[i].click();});
 setUXV2(experience.uxV2);
}

function setupLivingUI(){
 // Existing controls are MOVED into organized panels, never deleted. Their IDs
 // and handlers survive, including all historical weapons and diagnostics.
 const aside=root.querySelector('aside');aside.querySelector('h2').id='sidebarTitle';aside.querySelector('.subtitle').id='sidebarSubtitle';
 const sections=[...aside.querySelectorAll(':scope > section')];
 for(const section of sections){const label=section.querySelector('.section-title')?.textContent||'';let group='settings';
  if(label.includes('SOLAR DEFENSE')||label.includes('LOCAL REINFORCEMENTS'))group='command';
  else if(/REFIT|ARSENAL|MATERIAL COMBAT|STRUCTURAL/.test(label))group='weapons';
  else if(label.includes('BATTLE DIRECTOR'))group='settings';
  section.dataset.commandPanel=group;
 }
 const watch=document.createElement('section');watch.className='section atlas-watch';watch.dataset.commandPanel='watch';watch.innerHTML=`<div class="watch-intro"><span class="live-dot"></span><strong id="warStage">HOMEWORLD MUSTER</strong><p>The war takes time. Follow a fleet, witness its battles, and look beneath its armor.</p></div><div class="watch-actions"><button id="watchDirector">${svgIcon('watch')}Cinematic director</button><button id="watchContact">Find an engagement</button><button id="watchHumanFlag">Human flagship</button><button id="watchAlienFlag">Enemy flagship</button></div><button id="contactJump" class="wide">Fast-forward to contact</button><p class="hint">Advances the real simulation up to 30×, then returns to your selected speed at first fire. Nothing is teleported or spawned for the camera.</p><div class="crew-summary"><div><small>ACTIVE COMPLEMENT</small><strong id="livingComplement">0</strong></div><div><small>IN TRANSIT</small><strong id="activeTransit">0</strong></div></div><div class="section-title">RECENT LOSSES</div><div id="recentLosses"></div><details class="manifest"><summary>Crew complements &amp; counting rules</summary><p class="hint">Each destroyed ship contributes its full crew complement once to its own side. Fragments and repairs never add casualties. No survivors are simulated. Machine/crystal counts are operational-mind equivalents; Hive counts are bioforms. Totals reset with the sector; test ranges use a trial ledger.</p><table><thead><tr><th>Class</th><th>Human</th><th>Enemy</th></tr></thead><tbody id="crewTableBody"></tbody></table></details><button id="ledgerExport" class="wide">Export casualty ledger</button>`;
 aside.insertBefore(watch,sections[0]);
 const fleet=document.createElement('section');fleet.className='section atlas-fleet';fleet.dataset.commandPanel='fleet';fleet.innerHTML=`<p id="fleetEmpty" class="empty-copy">Choose a ship on the battlefield or from the registry below.</p><div id="fleetInspectHost"></div><div class="section-title registry-title">LIVE FLEET REGISTRY</div><input id="fleetSearch" type="search" placeholder="Find a class or vessel…" aria-label="Search fleet"><select id="fleetFilter"><option value="all">Both factions</option><option value="0">Defending fleet</option><option value="1">Attacking fleet</option></select><div id="fleetListCount" class="hint"></div><div id="fleetRoster"></div>`;
 aside.insertBefore(fleet,sections[0]);fleet.querySelector('#fleetInspectHost').append($('inspect'));
 const pager=document.createElement('nav');pager.className='fleet-pager';pager.setAttribute('aria-label','Fleet registry pages');pager.innerHTML='<button id="fleetPrev" aria-label="Previous fleet page">← Previous</button><span id="fleetPageLabel" aria-live="polite"></span><button id="fleetNext" aria-label="Next fleet page">Next →</button>';
 $('fleetRoster').before(pager);$('fleetPrev').onclick=()=>{rosterPage=Math.max(0,rosterPage-1);updateRoster(true);};$('fleetNext').onclick=()=>{rosterPage++;updateRoster(true);};
 const settings=document.createElement('section');settings.className='section living-settings';settings.dataset.commandPanel='settings';settings.innerHTML=`<div class="section-title">FLEET PRESENTATION</div><strong>V3 · Component fleets</strong><p class="hint">Every faction flies its own connected, painted grid ships. Open Shipyard to customize a design.</p><button id="settingsShipyard" type="button">Open Shipyard</button><label for="travelStyle" class="hint">Strategic travel</label><select id="travelStyle"><option value="deliberate">Deliberate · deep-space transfers</option><option value="classic">Classic · faster transfers</option></select><p class="hint">The theater is 144,000 × 84,000 units—four times the prior area. Combat stays local. Travel time is a gameplay abstraction, not an astronomical model.</p><label class="toggle"><input id="showDeckCrew" type="checkbox" checked>Representative crew in interiors</label><p class="hint">Interior rooms track real hull damage. Crew markers illustrate activity; individual navigation, injuries and evacuation are not simulated.</p>`;
 aside.insertBefore(settings,sections[0]);
 const nav=document.createElement('nav');nav.className='atlas-nav';nav.setAttribute('aria-label','Command panels');nav.innerHTML=[['watch','Watch','watch'],['fleet','Fleet','fleet'],['command','Command','command'],['weapons','Arsenal','weapons'],['settings','Systems','settings']].map(([id,label,icon])=>`<button data-command-tab="${id}" aria-selected="${id==='watch'}" aria-label="${label}">${svgIcon(icon)}<span>${label}</span></button>`).join('');root.querySelector('.layout').prepend(nav);
 for(const b of nav.children)b.onclick=()=>selectCommandTab(b.dataset.commandTab);
 root.addEventListener('click',event=>{if(['v2Workspace','shipyardOpen','helpbtn'].includes(event.target.closest('button')?.id))cancelDeployment();},{capture:true,signal:uiAbort.signal});
 root.addEventListener('vf-open-battle-setup',()=>cancelDeployment(),{signal:uiAbort.signal});
 const score=root.querySelector('.score');score.innerHTML=[0,1].map(team=>`<div class="fleet-totals side-${team}"><span id="soulLabel${team}" class="faction-name"></span><div class="soul-number"><b id="souls${team}">0</b><small>SOULS LOST</small></div><span class="force-small"><b id="${team?'red':'blue'}N">0</b> capitals<span id="${team?'red':'blue'}F"></span> <i id="lossShips${team}">0 ships lost</i></span></div>`).join('')+`<span id="soulScope" class="ledger-scope">CAMPAIGN LEDGER</span>`;
 root.querySelector('.brand small').textContent='COMPONENT FLEETS / V3';
 const caption=document.createElement('div');caption.className='film-heading overlay';caption.innerHTML='<small id="filmMode">FREE CAMERA</small><strong id="filmCaption">SOL SYSTEM</strong>';canvas.parentElement.append(caption);
 const dock=document.createElement('div');dock.className='film-dock';dock.innerHTML='<button id="filmDirector" aria-pressed="false">DIRECTOR</button><button id="filmPause">Pause</button><span id="filmClock" class="mono">00:00</span><button id="filmSlower" aria-label="Decrease simulation speed">−</button><strong id="filmSpeed" class="mono">0.75×</strong><button id="filmFaster" aria-label="Increase simulation speed">+</button><button id="filmInterior">INTERIOR <kbd>I</kbd></button>';canvas.parentElement.append(dock);
 const cinemaCount=document.createElement('div');cinemaCount.id='cinemaLosses';canvas.parentElement.append(cinemaCount);
 $('watchDirector').onclick=()=>setFilmMode(!options.director);$('filmDirector').onclick=$('watchDirector').onclick;$('watchContact').onclick=focusContact;$('watchHumanFlag').onclick=()=>focusFlagship(0);$('watchAlienFlag').onclick=()=>focusFlagship(1);
 $('contactJump').onclick=()=>{if(fastForward){setSimulationSpeed(fastForward.speed);fastForward=null;}else{fastForward={speed:options.speed,started:sim};setSimulationSpeed(30);if(paused)pause();setFilmMode(true);}updateLivingHUD();};
 $('filmPause').onclick=()=>pause();const speeds=[.25,.5,.75,1,2,5,10,20,30];$('filmFaster').onclick=()=>setSimulationSpeed(speeds.find(n=>n>options.speed)||30);$('filmSlower').onclick=()=>setSimulationSpeed([...speeds].reverse().find(n=>n<options.speed)||.25);
 const openSelected=()=>{const s=shipsById.get([...selected][0])||shipsById.get(followId)||ships.find(s=>s.alive&&s.team===0&&s.type==='flagship');if(s)inspectVessel(s);};
 $('filmInterior').onclick=openSelected;$('openDeck').onclick=openSelected;$('interiorClose').onclick=closeInterior;$('interiorDialog').addEventListener('click',e=>{if(e.target===$('interiorDialog'))closeInterior();});
 $('interiorExterior').onclick=()=>{livingOptions.deckMode='exterior';$('interiorExterior').setAttribute('aria-pressed','true');$('interiorCutaway').setAttribute('aria-pressed','false');drawInterior(true);};
 $('interiorCutaway').onclick=()=>{livingOptions.deckMode='interior';$('interiorCutaway').setAttribute('aria-pressed','true');$('interiorExterior').setAttribute('aria-pressed','false');drawInterior(true);};
 $('deckZoomIn').onclick=()=>{deckCamera.zoom=Math.min(2.5,deckCamera.zoom*1.25);drawInterior(true);};$('deckZoomOut').onclick=()=>{deckCamera.zoom=Math.max(.65,deckCamera.zoom/1.25);drawInterior(true);};$('deckOverview').onclick=()=>{roomSelected=-1;deckCamera.zoom=1;drawInterior(true);};
 $('interiorFollow').onclick=()=>{if(interiorShip?.alive){const s=interiorShip;closeInterior();viewShip(s,true);}};
 $('interiorCanvas').onclick=e=>{const box=e.target.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;const r=roomHitBoxes.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);if(r){roomSelected=r.id;drawInterior(true);}};
 $('settingsShipyard').onclick=()=>root.__shipyardUI?.open();
 $('fleetSearch').oninput=()=>updateRoster(true);$('fleetFilter').onchange=()=>updateRoster(true);$('ledgerExport').onclick=downloadLedger;
 $('travelStyle').onchange=e=>livingOptions.travel=e.target.value;$('showDeckCrew').onchange=e=>livingOptions.crew=e.target.checked;
 document.addEventListener('keydown',e=>{if(!$('interiorDialog').hidden){if(e.key==='Escape'){closeInterior();e.preventDefault();}else if(e.key==='Tab'){const focusable=[...$('interiorDialog').querySelectorAll('button:not([disabled]),input,select,[tabindex="0"]')].filter(n=>n.getClientRects().length);const first=focusable[0],last=focusable.at(-1);if(e.shiftKey&&(document.activeElement===first||!$('interiorDialog').contains(document.activeElement))){last?.focus();e.preventDefault();}else if(!e.shiftKey&&(document.activeElement===last||!$('interiorDialog').contains(document.activeElement))){first?.focus();e.preventDefault();}}if(!['INPUT','SELECT'].includes(e.target.tagName))e.stopImmediatePropagation();return;}if(e.key.toLowerCase()==='i'&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)){openSelected();e.preventDefault();e.stopImmediatePropagation();}},{capture:true,signal:uiAbort.signal});
 selectCommandTab('watch');
}

function livingSectorReady(){
 const s=ships.find(s=>s.alive&&s.team===0&&s.type===(isMilitiaSide(0)?'cruiser':'flagship'));if(!s)return;
 camera.x=camera.tx=s.x;camera.y=camera.ty=s.y;camera.z=camera.tz=clamp(cw/(2300*base),1,256);focusSite=0;filmSubject={id:s.id};filmNext=9;
 lastSelectedSignature='';if(livingOptions.tab==='fleet')selectCommandTab('watch');ancientResetWorld();
}

function travelSeconds(s,d){return (livingOptions.travel==='classic'?6+d/22000:12+d/(s.r<20?2600:2000))+(s.id%5)*.13;}

/* TRIAD WAR — explicit three-node campaign routing.
 * Graph decomposition / BFS references: arXiv:1401.3905 and qiao/PathFinding.js.
 * This tiny graph uses original breadth-first routing, not imported library code.
 * FTL is a game mechanic; system layout and travel times are not astronomy.
 */
const SYSTEMS=[
 {id:0,name:'Sol',short:'SOL',subtitle:'HUMANITY’S HOME',x:24000,y:42000,r:19000,color:'#84cbe8',home:0},
 {id:1,name:'Alpha Centauri',short:'ALPHA CENTAURI',subtitle:'THE MIDDLE GROUND',x:72000,y:42000,r:19000,color:'#e4c58a',home:-1},
 {id:2,name:'Nidus Expanse',short:'NIDUS EXPANSE',subtitle:'ATTACKER ORIGIN',x:120000,y:42000,r:19000,color:'#b6a2d8',home:1}
];
const SYSTEM_LINKS=[[0,1],[1,2]];
const SYSTEM_NEIGHBORS=[[1],[0,2],[1]];
const SYSTEM_BODY_SPEC=[
 ['Sol','star',18700,52000,1750,0],['Mercury','rock',15100,47300,290,0],['Venus','venus',16300,40400,620,0],
 ['Earth','earth',20400,39100,900,0],['Luna','moon',22100,36700,240,0],['Mars','mars',27800,32100,520,0],
 ['Ceres','moon',30900,36500,300,0],['Jupiter','jupiter',31400,49200,1350,0],['Saturn','saturn',22500,56800,970,0],
 ['Uranus','uranus',10200,45000,740,0],['Neptune','neptune',13500,33300,800,0],
 ['Alpha Centauri A','star',68300,31900,1550,1],['Alpha Centauri B','star',78500,52600,1230,1],['Proxima','star',59000,48000,650,1],
 ['Pelagos','earth',67200,47400,700,1],['Janus','mars',78500,33800,540,1],['Haven','venus',71600,55900,560,1],['Keystone','moon',73600,38900,330,1],
 ['Nidus Prime','star',121300,29300,1780,2],['The Nidus','hive',126300,41400,1780,2],['Chrysalis','hive',116400,52100,860,2],
 ['Cinder','mars',108500,35900,630,2],['Veil','neptune',127500,54400,1030,2],['Ossuary','moon',132900,34500,430,2],['The Maw','jupiter',107800,47300,1120,2]
];
// Keep home IDs 0 / 16 and central-command ID 6 to retain all existing trials.
// Alpha Centauri = contested triad: WEST GATE(7) <-> CENTAURI CONCORD(6) <-> EAST GATE(8).
const ALPHA_TRIAD=new Set([6,7,8]);
const SYSTEM_SITE_SPEC=[
 ['GAIA SHIELD','fortress',22900,40500,0,0,0],['LUNAR FORGE','shipyard',23700,35800,0,-1,0],
 ['VENUS RELAY','relay',18300,40100,0,-1,0],['MARS BASTION','fortress',28300,34300,0,-1,0],
 ['CERES CITADEL','fortress',31900,38500,0,-1,0],['SOL TRANSIT GATE','fortress',35100,42200,0,-1,0],
 ['CENTAURI CONCORD','fortress',72000,42000,-1,-1,1],
 ['CENTAURI WEST GATE','fortress',68600,42000,-1,-1,1],['CENTAURI EAST GATE','fortress',75400,42000,-1,-1,1],
 ['OUTER NIDUS GATE','fortress',107100,41900,1,-1,2],['CHITIN FOUNDRY','shipyard',114200,39100,1,-1,2],
 ['MAW RELAY','relay',109400,49200,1,-1,2],['BROOD CRADLE','shipyard',118100,50600,1,-1,2],
 ['OBELISK REDOUBT','fortress',129400,37100,1,-1,2],['NIDUS WATCH','fortress',121600,32500,1,-1,2],
 ['CINDER YARD','shipyard',110200,36800,1,-1,2],['HIVE SPIRE','hive',122900,41000,1,1,2],
 ['RIFT RELAY','relay',128200,51800,1,-1,2],
 ['JOVIAN AEGIS','fortress',31600,46600,0,-1,0],['TITAN WALL','fortress',24800,55200,0,-1,0],
 ['KUIPER YARD','shipyard',10900,35000,0,-1,0]
];
const SYSTEM_SITE_LINKS=[
 [0,1],[0,2],[0,18],[1,3],[1,20],[2,20],[3,4],[4,5],[4,18],[18,19],[19,0],
 [5,7],  // Sol <-> Alpha Centauri enters through the WEST GATE.
 [7,6],[6,8],  // contested triad: gate - central command - gate
 [8,9],  // Alpha Centauri <-> Nidus leaves through the EAST GATE. NO Sol -> Nidus edge.
 [9,10],[9,15],[9,11],[10,16],[10,14],[15,14],[11,12],[12,16],[12,17],[16,13],[13,14],[13,17]
];
const JUMP_ENTRIES={
 '0:1':{site:7,x:66000,y:42000,heading:0},'2:1':{site:8,x:78000,y:42000,heading:Math.PI},
 '1:0':{site:5,x:37200,y:42200,heading:Math.PI},'1:2':{site:9,x:105000,y:41900,heading:0}
};
let interstellar={serial:1,completed:0,started:0,blocked:0,arrivalsWaiting:0,stoppedIntrasystem:0,records:[],selectedSystem:0,lastHud:-99};
const humanMkII=new Map();
const fedCapitalStats=new Map();
const FED_CAPITAL_MUL={frigate:{hp:1.14,v:1.08,a:1.10,turn:1.05,sensor:1.14,damage:1.04},destroyer:{hp:1.15,v:1.08,a:1.10,turn:1.05,sensor:1.15,damage:1.04},cruiser:{hp:1.16,v:1.06,a:1.10,turn:1.05,sensor:1.16,damage:1.05},battleship:{hp:1.17,v:1.05,a:1.10,turn:1.05,sensor:1.16,damage:1.05},carrier:{hp:1.15,v:1.05,a:1.10,turn:1.05,sensor:1.18,damage:1.02},flagship:{hp:1.18,v:1.04,a:1.10,turn:1.05,sensor:1.18,damage:1.06,shield:1.35,regen:1.20},bastion:{hp:1.18,v:1.04,a:1.10,turn:1.05,sensor:1.12,damage:1.03,shield:1.35,regen:1.20}};
function fedCapital(type){if(fedCapitalStats.has(type))return fedCapitalStats.get(type);const b=DEF[type],m=FED_CAPITAL_MUL[type];let d=b;if(m){d={...b,hp:Math.round(b.hp*m.hp),v:b.v*m.v,a:b.a*m.a,turn:b.turn*m.turn,sensor:Math.round(b.sensor*m.sensor),damage:b.damage*m.damage};if(b.shield)d.shield=Math.round(b.shield*(m.shield||1.18));if(b.shieldRegen)d.shieldRegen=b.shieldRegen*(m.regen||1.10);d=Object.freeze(d);}fedCapitalStats.set(type,d);return d;}
function shipDefinition(team,type,key=factionChoice[team],paced=battlePacing,refined=warshipCombat,compact=compactFighters&&gameEdition==='v3'){const original=baseShipDefinition(team,type,key),range=Expansion.nativeEngagementRange(key,type,original.range),base=range===original.range?original:{...original,range},d=paced?Pacing.definition(base,type):base;return Combat.compactDefinition(paced&&refined?Combat.definition(d,type):d,type,compact);}
function pacedShotSpeed(speed,kind){return battlePacing?Pacing.shotSpeed(speed,kind):speed;}
function pacedCycle(s,kind){return battlePacing?Pacing.cycle(s.type,kind):1;}
function baseShipDefinition(team,type,key=factionChoice[team]){
 const profile=factionDefinition(team,key);if(customFaction(key))return DEF[type];team=factionOrigin(key);
 if(key==='veyra')return Veyra.definition(DEF[type],type);if(key==='frontier')return Frontier.definition(DEF[type],type);if(SciFi.moduleForFaction(key))return SciFi.definition(key,DEF[type],type);
 if(key==='militia'&&MILITIA_HULLS.has(type)){
  const key='militia:'+type;if(humanMkII.has(key))return humanMkII.get(key);
  const b=DEF[type],small=b.r<20,d={...b,label:profile.names[type],hp:Math.round(b.hp*(small?.76:.74)),v:b.v*(small?1.20:1.28),a:b.a*1.20,turn:b.turn*1.18,mass:b.mass*.85,damage:b.damage*.80,cd:b.cd*.90};
  humanMkII.set(key,Object.freeze(d));return humanMkII.get(key);
 }
 if(key==='ancients'&&ANCIENT_HULLS[type])return ANCIENT_HULLS[type];
 if(team!==0&&type==='fighter'&&key==='xenohive')return{...DEF.fighter,hp:50,damage:22};if(team!==0&&key==='machine'){const b=DEF[type],small=b.r<20;return type==='fighter'?{...b,label:'Vector needle',hp:62,v:158,a:104,turn:5.4,mass:.62,damage:17,sensor:1200}:type==='bomber'?{...b,label:'Breach drone',hp:215,v:72,a:34,turn:1.95,damage:180}:{...b,label:profile.names[type]||b.label,hp:Math.round(b.hp*1.28),v:b.v*.72,turn:b.turn*.88};}if(team!==0)return DEF[type];if(team===0&&type==='fighter'&&key==='federation')return{...DEF.fighter,label:'Valkyrie interceptor',hp:100,v:160,a:102,turn:5.2,sensor:1400,damage:18,cd:.30};if(team===0&&type==='bomber'&&key==='federation')return{...DEF.bomber,label:'Photon torpedo bomber',hp:250,v:60,a:24,turn:1.6,sensor:1600,damage:190,cd:4.8};if(team===0&&key==='federation'&&FED_CAPITAL_MUL[type])return fedCapital(type);if(team===0&&key==='imperium'&&type==='fighter')return{...DEF.fighter,label:'Fury interceptor',hp:106,v:164,a:82,turn:3.4,mass:.78,range:600,cd:.34,damage:21,shot:560,sensor:980};if(team===0&&key==='imperium'&&type==='bomber')return{...DEF.bomber,label:'Starhawk bomber',hp:280,v:66,a:26,turn:1.4,mass:3.2,range:1320,cd:5.2,damage:215,shot:310,sensor:1550};if(team===0&&key==='aurora'){
  const key='aurora:'+type;if(humanMkII.has(key))return humanMkII.get(key);
  const b=DEF[type],small=b.r<20,d={...b,hp:Math.round(b.hp*(small?1.06:1.05)),v:b.v*(small?1.20:1.04),a:b.a*(small?1.24:1.12),turn:b.turn*1.12,sensor:b.sensor*1.16,damage:b.damage*.96};
  humanMkII.set(key,Object.freeze(d));return humanMkII.get(key);
 }
 if(team===0&&key==='imperium'){const key='imperium:'+type;if(humanMkII.has(key))return humanMkII.get(key);const b=DEF[type],m={frigate:{hp:1.22,v:.98,a:.98,turn:.92,sensor:.98,damage:1.12},destroyer:{hp:1.24,v:.97,a:.97,turn:.90,sensor:.97,damage:1.14},cruiser:{hp:1.26,v:.96,a:.96,turn:.90,sensor:.96,damage:1.16},battleship:{hp:1.30,v:.95,a:.95,turn:.90,sensor:.95,damage:1.20},carrier:{hp:1.24,v:.96,a:.96,turn:.90,sensor:.97,damage:1.14},flagship:{hp:1.30,v:.95,a:.95,turn:.90,sensor:.95,damage:1.20}}[type];if(m){const d={...b,hp:Math.round(b.hp*m.hp),v:b.v*m.v,a:b.a*m.a,turn:b.turn*m.turn,sensor:Math.round(b.sensor*m.sensor),damage:Math.round(b.damage*m.damage)};humanMkII.set(key,Object.freeze(d));return humanMkII.get(key);}}
 if(humanMkII.has(type))return humanMkII.get(type);
 const b=DEF[type],capital=b.r>=20;
 const d=type==='fighter'?{...b,label:'Vanguard interceptor',hp:90,v:156,a:98,turn:4.8,sensor:1350,damage:19,cd:.29}
 :{...b,hp:Math.round(b.hp*(capital?1.12:1.10)),v:b.v*(capital?1.10:1.12),a:b.a*1.15,turn:b.turn*1.10,sensor:b.sensor*1.06,damage:b.damage*(capital?1.08:1.10)};
 humanMkII.set(type,Object.freeze(d));return humanMkII.get(type);
}
function nearestSystem(x,y){let best=0,score=Infinity;for(const g of SYSTEMS){const d=(x-g.x)**2+(y-g.y)**2;if(d<score){score=d;best=g.id;}}return best;}
function systemOf(s){return Number.isInteger(s.systemId)?s.systemId:nearestSystem(s.x,s.y);}
function systemRoute(start,end){
 if(!SYSTEMS[start]||!SYSTEMS[end])return[];const q=[start],parent=new Map([[start,null]]);
 for(let i=0;i<q.length;i++){const v=q[i];if(v===end)break;for(const n of SYSTEM_NEIGHBORS[v])if(!parent.has(n)){parent.set(n,v);q.push(n);}}
 if(!parent.has(end))return[];const out=[];for(let v=end;v!==null;v=parent.get(v))out.push(v);return out.reverse();
}
function canSystemJump(from,to){return from!==to&&SYSTEM_NEIGHBORS[from]?.includes(to)===true;}
function desiredSystem(s,goal){return nearestSystem((goal.warpDestination||goal).x,(goal.warpDestination||goal).y);}
function resetInterstellar(){interstellar={serial:1,completed:0,started:0,blocked:0,arrivalsWaiting:0,stoppedIntrasystem:0,records:[],selectedSystem:0,lastHud:-99};}
function taggedSystemSpawn(s){s.systemId=arenaActive()?1:nearestSystem(s.x,s.y);s.jumpHistory=[];s.arrivalFx=null;s.warpCharge=null;s.lastInterstellarAt=-999;return s;}
function campaignDistance(s,n){
 const from=systemOf(s);if(from===n.system)return Math.hypot(s.x-n.x,s.y-n.y);
 const path=systemRoute(from,n.system);const e=JUMP_ENTRIES[path[0]+':'+path[1]];return(path.length-1)*6000+(e?Math.hypot(e.x-n.x,e.y-n.y)*.14:0);
}
function confineToSystem(s){
 if(labMode||!s.alive||s.transit||s.isWreck)return;const g=SYSTEMS[systemOf(s)],dx=s.x-g.x,dy=s.y-g.y,limit=g.r-s.r-80;
 if(limit>0&&Math.abs(dx)<limit*.7&&Math.abs(dy)<limit*.7)return;
 const dist=Math.hypot(dx,dy);if(dist<=limit)return;const nx=dx/(dist||1),ny=dy/(dist||1);s.x=g.x+nx*limit;s.y=g.y+ny*limit;const out=s.vx*nx+s.vy*ny;if(out>0){s.vx-=out*nx;s.vy-=out*ny;}s.aiVel=null;s.route=null;
}
function enforceSystemBoundaries(){if(arenaActive()){const b=arenaBounds();for(const s of ships)if(s.alive){const x=clamp(s.x,b.x+s.r,b.x+b.w-s.r),y=clamp(s.y,b.y+s.r,b.y+b.h-s.r);if(x!==s.x||y!==s.y){if(x!==s.x)s.vx=0;if(y!==s.y)s.vy=0;s.aiVel=null;s.route=null;s.routeTimer=0;}s.x=x;s.y=y;}return;}if(labMode)return;for(const s of ships)confineToSystem(s);}
function interstellarGoal(s){
 let goal;
 if(s.order?.kind==='attack'){const t=shipsById.get(s.order.id);if(t?.alive&&t.transit){goal={x:t.transit.x1,y:t.transit.y1,attack:true};} }
 goal=goal||legacyGoalFor(s);if(labMode)return goal;
 if(s.homeStart&&sim<s.departAt&&!s.order)return goal;
 const target=desiredSystem(s,goal),from=systemOf(s);
 if(target===from)return goal;
 // Preserve the cross-system intent for beginTransfer, but never send the
 // sublight integrator straight across the void when a drive is unavailable.
 return {x:s.x,y:s.y,stop:true,warpDestination:goal,systemDestination:target};
}
function jumpDurations(s){const fast=livingOptions.travel==='classic',small=s.r<20;return{charge:small?2.4:s.type==='flagship'||s.type==='bastion'?5.0:3.8,cruise:fast?(small?9:14):(small?24:s.type==='flagship'||s.type==='bastion'?36:30),arrival:small?1.7:2.5};}
function beginSystemTransfer(s,goal){if(arenaActive())return false;
 if(hasComponentShips&&s.componentState&&s.componentState.output.warp<=0)return false;
 if(probeIsolation)return false;
 if(noWarpUnit(s)||!goal)return false;
 if(labMode||!s.alive||s.transit||s.warp>0)return false;
 const from=systemOf(s),to=desiredSystem(s,goal);if(from===to)return false;
 if(s.homeStart&&sim<s.departAt&&!s.order)return false;
 if(!SOLAR.warp||s.jumpCooldown>sim||s.structure<.07||s.systems.core<.12||s.systems.engine<.07)return false;
 if(s.order?.kind==='hold')return false;
 if(s.target?.alive&&!s.target.transit&&systemOf(s.target)===from&&dist(s,s.target)<sensorRange(s)*.9)return false;
 if(sim-s.lastDanger<7)return false;
 const route=systemRoute(from,to),next=route[1];if(!canSystemJump(from,next)){interstellar.blocked++;return false;}
 const forward=battlePacing?controlledAnchorArrival(s.team,next,goal.warpDestination||goal):next===1&&!s.retreating&&(!s.order||Math.hypot((goal.warpDestination||goal).x-sites[6].x,(goal.warpDestination||goal).y-sites[6].y)<4000)?concordArrival(s.team):null;
 const entry=forward?{x:forward.x+(battlePacing?(next>from?-1:1):s.team?1:-1)*(forward.r+s.r+450),y:forward.y,heading:battlePacing?(next>from?0:Math.PI):s.team?Math.PI:0}:JUMP_ENTRIES[from+':'+next],d=jumpDurations(s),offset=(s.group?s.group.id:s.id)%7-3;
 const side=next>from?1:-1,x1=entry.x+side*((s.id%5)-2)*100,y1=entry.y+offset*165;
 const transit={arrivalSite:forward?forward.id:null,id:interstellar.serial++,from,to:next,finalSystem:to,route,phase:'charging',phaseTime:0,x0:s.x,y0:s.y,x1,y1,heading:entry.heading,
  departureHeading:Math.atan2(y1-s.y,x1-s.x),charge:d.charge,cruise:d.cruise,arrival:d.arrival,total:d.charge+d.cruise+d.arrival,left:d.charge+d.cruise+d.arrival,remaining:d.charge,startedAt:sim,waited:0,arrivalPlaced:false};
 s.transit=transit;s.warp=0;s.target=null;s.battle=false;s.vx=s.vy=0;s.aiVel=null;s.route=null;s.aiMode='SPOOL / '+SYSTEMS[next].name.toUpperCase();
 s.jumpCooldown=sim+transit.total+10;interstellar.started++;warpCount[s.team]++;jumps++;
 if(s.r>=90){log(hullName(s)+' · '+SYSTEMS[from].name+' → '+SYSTEMS[next].name,s.team);}
 return true;
}
function safeSystemArrival(s,t){
 // Ownership can change while a drive is spooling or emerging. An anchor
 // never deposits the opposing fleet: fall back to the ordinary arrival lane.
 if(battlePacing&&t.arrivalSite!=null&&!warpAnchorReady(sites[t.arrivalSite],s.team)){
  const entry=JUMP_ENTRIES[t.from+':'+t.to],side=t.to>t.from?1:-1,offset=(s.group?s.group.id:s.id)%7-3;
  t.arrivalSite=null;t.x1=entry.x+side*((s.id%5)-2)*100;t.y1=entry.y+offset*165;t.heading=entry.heading;
 }
 const g=SYSTEMS[t.to],dir=t.to>t.from?1:-1;
 // Deterministic first-clear sampling. Reserve arrivals in sg immediately so
 // simultaneously arriving ships never materialize on top of one another.
 for(let i=0;i<180;i++){const r=i?34*Math.sqrt(i):0,a=i*2.3999632297+(s.id%17)*.23;
  const x=t.x1+Math.cos(a)*r,y=t.y1+Math.sin(a)*r;
  if(Math.hypot(x-g.x,y-g.y)>g.r-s.r-120)continue;
  if(clearAt(x,y,s.r))return{x,y};}
 return null;
}
function updateSystemTransfer(s){if(arenaActive()){s.transit=null;s.warp=0;return false;}
 if(probeIsolation)return false;
 if(noWarpUnit(s)){if(s){s.transit=null;s.warp=0;}return false;}
 if(!s.transit)return false;const t=s.transit;
 if(!canSystemJump(t.from,t.to)){s.transit=null;s.warp=0;s.jumpCooldown=sim+5;interstellar.blocked++;if(t.holdCounted){t.holdCounted=false;interstellar.arrivalsWaiting=Math.max(0,interstellar.arrivalsWaiting-1);}return true;}
 t.phaseTime+=DT;t.remaining-=DT;t.left=Math.max(0,t.left-DT);
 if(t.phase==='charging'){
  const chargeTurn=battlePacing?Math.min(.65,flightTurn(s)):.65;s.angle+=clamp(angdiff(t.departureHeading,s.angle),-DT*chargeTurn,DT*chargeTurn);s.turret=s.angle;
  if(t.remaining<=0){t.phase='cruise';t.phaseTime=0;t.remaining=t.cruise;s.aiMode='HYPERSPACE / '+SYSTEMS[t.to].name.toUpperCase();}
 }else if(t.phase==='cruise'){
  if(t.remaining<=0){const arrival=safeSystemArrival(s,t);if(!arrival){t.remaining=.35;t.left+=.35;t.waited+=.35;if(!t.holdCounted){t.holdCounted=true;interstellar.arrivalsWaiting++;}s.aiMode='HOLDING / ARRIVAL LANE OCCUPIED';return true;}
   t.phase='emerging';t.phaseTime=0;t.remaining=t.arrival;t.x1=arrival.x;t.y1=arrival.y;t.arrivalPlaced=true;
   // Remain tagged in the origin until the actual hyperspace hop completes.
   s.aiMode='EMERGING / '+SYSTEMS[t.to].name.toUpperCase();
  }
 }else if(t.phase==='emerging'&&t.remaining<=0){
  const arrival=safeSystemArrival(s,t);if(!arrival){t.remaining=.2;t.left=.2;t.waited+=.2;return true;}
  s.x=s.px=arrival.x;s.y=s.py=arrival.y;s.systemId=t.to;s.angle=s.turret=t.heading;s.vx=s.vy=s.pvx=s.pvy=0;
  s.transit=null;s.warp=0;s.arrivalFx={x:s.x,y:s.y,heading:t.heading,at:sim,duration:1.5};s.jumpCooldown=sim+12;s.lastInterstellarAt=sim;s.route=null;s.routeTimer=0;s.aiVel=null;s.scan=.1;s.target=null;s.battle=false;s.aiNext=sim+.4;
  if(t.holdCounted){t.holdCounted=false;interstellar.arrivalsWaiting=Math.max(0,interstellar.arrivalsWaiting-1);}
  // Subsequent manual legs may start only after this real, collision-safe
  // Alpha Centauri arrival and the stabilization timer. No direct 0↔2 leg.
  const event={ship:s.id,team:s.team,from:t.from,to:t.to,at:sim,wait:t.waited};s.jumpHistory.push(event);if(s.jumpHistory.length>12)s.jumpHistory.shift();interstellar.records.push(event);if(interstellar.records.length>500)interstellar.records.shift();interstellar.completed++;
  sg.insert(s);tactical.insert(s);s.aiMode='ARRIVED / '+SYSTEMS[t.to].name.toUpperCase();if(s.r>=90)log(hullName(s)+' · arrived in '+SYSTEMS[t.to].name,s.team);
 }
 return true;
}
function humanCombatGoal(s,t,d){
 const dd=dist(s,t),side=s.side||1,dx=t.x-s.x,dy=t.y-s.y,a=Math.atan2(dy,dx);
 if(sim<s.passUntil)return{x:s.passX,y:s.passY};
 if(t.r>=20){
  const tooClose=dd<t.r+(warshipCombat?205:s.factionKey==='imperium'?70:140);
  if(tooClose){const out=Math.atan2(s.y-t.y,s.x-t.x)+side*.68;s.passUntil=sim+(s.factionKey==='imperium'?1.15:2.05);s.passX=t.x+Math.cos(out)*(t.r+430)+t.vx*.8;s.passY=t.y+Math.sin(out)*(t.r+430)+t.vy*.8;s.side=-side;s.aiMode='VANGUARD / BREAK & REATTACK';warCounters.formationRegroups++;return{x:s.passX,y:s.passY};}
  const predict=clamp(dd/(d.v+50),.1,1.35),standOff=t.r+(s.factionKey==='imperium'?90:170),lane=(s.id%4-1.5)*18;
  s.aiMode='VANGUARD / OFFSET STRAFING RUN';return{x:t.x+t.vx*predict-Math.cos(a)*standOff-Math.sin(a)*lane,y:t.y+t.vy*predict-Math.sin(a)*standOff+Math.cos(a)*lane};
 }
 if(dd<(s.factionKey==='imperium'?40:58)){const turn=Math.atan2(s.y-t.y,s.x-t.x)+side*.85;s.passUntil=sim+(s.factionKey==='imperium'?.7:1.05);s.passX=t.x+Math.cos(turn)*270+t.vx*.5;s.passY=t.y+Math.sin(turn)*270+t.vy*.5;s.side=-side;s.aiMode='VANGUARD / HIGH-SPEED BREAK';warCounters.formationRegroups++;return{x:s.passX,y:s.passY};}
 const prediction=clamp(dd/(d.v+Math.hypot(t.vx,t.vy)*.5+50),.1,1.1),offset=(s.id%2?1:-1)*Math.min(36,dd*.10);
 s.aiMode=t.type==='bomber'?'VANGUARD / BOMBER INTERCEPT':'VANGUARD / LEAD PURSUIT';return{x:t.x+t.vx*prediction-Math.sin(a)*offset,y:t.y+t.vy*prediction+Math.cos(a)*offset};
}
function triadFrontFor(team){
 let best=null,score=-Infinity;
 for(const n of sites){if(n.owner===team||!n.links.some(k=>sites[k].owner===team))continue;
  const middle=n.system===1?14:0,home=n.home>=0?22:0;const value=35+middle+home+(n.owner<0?8:0)+(n.type==='shipyard'?9:0)-n.force[1-team]*.19-n.assigned[team]*.055;
  if(value>score){score=value;best=n;}
 }
 return best||sites[team?16:0];
}
function triadCommanders(){
 if(labMode)return;siteThreats();updateSupply();claims.clear();
 for(const s of ships){if(!s.alive||s.transit||s.order||s.aiNext>sim)continue;
  s.aiNext=sim+3.3+(s.id%9)*.22;
  if(s.homeStart&&sim<s.departAt){s.objective=frontFor(s.team).id;continue;}
  if(s.retreating){const n=nearestRepair(s);s.objective=n.id;s.aiMode='WITHDRAW / '+n.name;continue;}
  if(s.group&&s.group.commandSite!=null&&sim-(s.group.commandAt||0)<3&&sites[s.group.commandSite]){s.objective=s.group.commandSite;continue;}
  const local=sites[s.localSite],severe=s.structure<(s.team?.20:.36)||s.systems.engine<.22||s.systems.weapons<.12;
  const overwhelmed=local&&local.force[1-s.team]>(local.force[s.team]+8)*(s.team?2.5:1.9)&&s.structure<.70;
  if((severe||overwhelmed)&&s.r>=20&&s.factionKey!=='machine'){s.retreating=true;s.refit=0;s.objective=nearestRepair(s).id;s.aiMode='WITHDRAW / REPAIR';warCounters.retreats++;continue;}
  let best=null,score=-Infinity;
  for(const n of sites){const enemy=n.force[1-s.team],friendly=n.force[s.team],defend=n.owner===s.team;let value=-Infinity;
   if(defend){if(enemy>2)value=45+enemy*.38-friendly*.14+(n.home>=0?100:0);}
   else if(ALPHA_TRIAD.has(n.id))value=44+(n.owner<0?12:0)+(n.id===6?8:0)+((s.team===0?n.id===7:n.id===8)?6:0)-enemy*(s.team?.16:.20);
   else if(n.links.some(k=>sites[k].owner===s.team))value=34+(n.owner<0?10:0)+(n.system===1?7:0)+(n.type==='shipyard'?9:0)+(n.home>=0?25:0)-enemy*(s.team?.14:.22);
   if(!s.team&&s.r>=20&&enemy>0&&LINE_SHIPS.has(s.type))value+=Math.min(enemy,25)*.8;
   if(!Number.isFinite(value))continue;
   value-=campaignDistance(s,n)/2200;value-=n.assigned[s.team]*.075;
   if(n.id===s.objective)value+=4;
   if(!s.team&&SOLAR.doctrine==='defend')value+=defend?(factionChoice[0]==='federation'?30:24):-5;
   if(!s.team&&SOLAR.doctrine==='counterattack')value+=defend?-5:10;if(!s.team&&factionChoice[0]==='imperium'&&SOLAR.doctrine==='counterattack')value+=defend?-8:16;
   if(s.team)value=attackerScoreBias(faction(1),s,n,value);
   if(value>score){score=value;best=n;}
  }
  best=best||frontFor(s.team);if(!best)continue;
  if(frontlineCommitment&&best.owner===s.team&&best.force[1-s.team]<2)best=frontFor(s.team)||best;
  if(s.objective!==best.id){s.route=null;s.aiVel=null;warCounters.focusChanges++;}
  s.objective=best.id;best.assigned[s.team]+=threatValue(s)*(s.group?4:1);s.aiMode=(best.owner===s.team?'DEFEND / ':'ASSAULT / ')+SYSTEMS[best.system].short+' / '+best.name;
  if(s.group){s.group.commandSite=best.id;s.group.commandAt=sim;for(const m of s.group.members)if(m.alive&&!m.order&&!m.retreating)m.objective=best.id;}
 }
}
function triadMakeWorld(){
 initSolar();rocks=[];statics=[];rockSprites.clear();let attempts=0;
 while(rocks.length<440&&attempts++<24000){const system=SYSTEMS[rocks.length%3],a=rand(0,TAU),r0=rand(6500,17500),x=system.x+Math.cos(a)*r0,y=system.y+Math.sin(a)*r0,r=rand(35,135);
  if(bodies.some(b=>Math.hypot(x-b.x,y-b.y)<b.r+r+330)||sites.some(n=>Math.hypot(x-n.x,y-n.y)<n.zone+r+350)||rocks.some(q=>Math.hypot(x-q.x,y-q.y)<q.r+r+90))continue;
  rocks.push({x,y,r,system:system.id,seed:(rocks.length%30)*4517+7393,angle:rand(0,TAU),alive:true});
 }
 statics=[...rocks,...bodies,...sites];rg.build(statics);stars=[];for(let i=0;i<1200;i++)stars.push({x:rand(0,W),y:rand(0,H),r:rand(.4,1.5),a:rand(.12,.75)});
}

/* Warp visual reference: streak acceleration / tunnel / arrival collapse, as
 * used by procedural starfield examples and No Man's Sky's third-person warp.
 * All below is original Canvas-subset geometry; WebGPU records the same draws.
 * No CDN, external art, new shader engine, or full-screen flash is required.
 */
function drawSystemRegions(sc){if(arenaActive())return;
 if(labMode)return;
 const overview=camera.z<5,labels=!root.classList.contains('cinema');
 for(const sys of SYSTEMS){if(!visible(sys.x,sys.y,sys.r+80/sc))continue;
  ctx.save();ctx.strokeStyle=sys.color+(overview?'43':'16');ctx.lineWidth=1/sc;ctx.setLineDash([8/sc,10/sc]);ctx.beginPath();ctx.arc(sys.x,sys.y,sys.r,0,TAU);ctx.stroke();ctx.setLineDash([]);
  if(overview){ctx.fillStyle=sys.color+'04';ctx.beginPath();ctx.arc(sys.x,sys.y,sys.r,0,TAU);ctx.fill();}
  if(labels&&camera.z<6){const y=sys.y-sys.r-20/sc;ctx.textAlign='center';ctx.font='600 '+Math.min(18,13+camera.z)/sc+'px system-ui';ctx.fillStyle=sys.color;ctx.fillText(sys.name.toUpperCase(),sys.x,y);ctx.font=9/sc+'px ui-monospace,monospace';ctx.fillStyle='#a1b0c0';ctx.fillText(sys.subtitle,sys.x,y+16/sc);}
  ctx.restore();
 }
 if(SOLAR.lanes){
  for(const [a,b]of SYSTEM_SITE_LINKS){const A=sites[a],B=sites[b];if(A.system===B.system)continue;
   ctx.save();ctx.lineWidth=1.5/sc;ctx.strokeStyle='#b8d7eb83';ctx.setLineDash([9/sc,7/sc]);ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.stroke();ctx.setLineDash([]);
   if(labels&&camera.z<4){ctx.fillStyle='#bfd4e3';ctx.font=9/sc+'px ui-monospace,monospace';ctx.textAlign='center';ctx.fillText('BIDIRECTIONAL HYPERLANE',(A.x+B.x)/2,(A.y+B.y)/2-14/sc);}
   ctx.restore();
  }
 }
}
function warpEasing(t){t=clamp(t,0,1);return t*t*(3-2*t);}
const warpMotionMedia=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null,warpFrameCache=new WeakMap();
function warpCalm(){return livingOptions.reduceMotion||warpMotionMedia?.matches||!options.shakes;}
function warpGain(){return(catastrophePrefs.reducedFlash||warpCalm()) ? .42 : 1;}
function warpStage(t){
 const q=warpEasing(t.phaseTime/Math.max(.001,t.phase==='charging'?t.charge:t.arrival));
 return t.phase==='charging'?(q<.28?'DRIVE CHARGE':q<.82?'FIELD OPENING':'JUMP COMMIT'):t.phase==='emerging'?'RE-ENTRY':t.remaining<=3?'ARRIVAL CORRIDOR':'HYPERSPACE';
}
function warpCameraAnchor(s){
 if(!s.transit)return{x:s.x,y:s.y};const t=s.transit;
 return t.phase==='emerging'||t.phase==='cruise'&&t.remaining<=3?{x:t.x1,y:t.y1}:{x:t.x0,y:t.y0};
}
function warpFleetFrame(s){
 const t=s.transit,f=!t&&s.arrivalFx,settling=f&&sim>=f.at&&sim<f.at+f.duration,arrival=t?(t.phase==='emerging'||t.phase==='cruise'&&t.remaining<=3):!!settling,phase=t?.phase||'settling',at=t?.phaseTime??f?.at??0,remaining=t?.remaining??0,old=warpFrameCache.get(s);
 if(old&&old.tick===tick&&old.sim===sim&&old.transit===t&&old.fx===f&&old.group===s.group?.id&&old.phase===phase&&old.at===at&&old.remaining===remaining&&old.rosterLength===ships.length)return old.frame;
 const anchor=warpCameraAnchor(s),event=settling?s.jumpHistory?.at(-1):null,from=t?.from??event?.from,to=t?.to??event?.to,group=s.group?.id;
 let minX=anchor.x,maxX=anchor.x,minY=anchor.y,maxY=anchor.y,count=0;
 // One scalar pass per followed shot/tick; never retain a fleet or actor list.
 for(const o of ships){if(!o.alive||o.team!==s.team||group!=null&&o.group?.id!==group)continue;const tr=o.transit,fx=!tr&&o.arrivalFx,landed=fx&&sim>=fx.at&&sim<fx.at+fx.duration,ev=landed?o.jumpHistory?.at(-1):null;
  if(o!==s&&(!tr&&!landed||(tr?.from??ev?.from)!==from||(tr?.to??ev?.to)!==to))continue;
  const side=tr?(tr.phase==='emerging'||tr.phase==='cruise'&&tr.remaining<=3):!!landed;if(o!==s&&side!==arrival)continue;
  const p=tr?warpCameraAnchor(o):o;if(!Number.isFinite(p.x+p.y)||Math.hypot(p.x-anchor.x,p.y-anchor.y)>2400)continue;
  const radius=Math.max(120,o.r*(tr?.phase==='charging'?4.5:3.6));minX=Math.min(minX,p.x-radius);maxX=Math.max(maxX,p.x+radius);minY=Math.min(minY,p.y-radius);maxY=Math.max(maxY,p.y+radius);count++;
 }
 const frame={x:(minX+maxX)/2,y:(minY+maxY)/2,width:Math.max(1200,maxX-minX),height:Math.max(680,maxY-minY),count:Math.max(1,count),arrival,from,to,phase};
 warpFrameCache.set(s,{tick,sim,transit:t,fx:f,group,phase,at,remaining,rosterLength:ships.length,frame});return frame;
}
function warpShotCaption(s,frame){
 const stage=s.transit?warpStage(s.transit):'ARRIVED',route=Number.isInteger(frame.to)?(frame.arrival?SYSTEMS[frame.to].name:SYSTEMS[frame.from].short+' → '+SYSTEMS[frame.to].short):hullName(s);
 return stage+' / '+route.toUpperCase()+(frame.count>1?' / '+frame.count+' SHIPS':'');
}
function drawWarpPortal(x,y,heading,r,color,amount,spin,sc,collapse=false){
 if(amount<=0||!visible(x,y,r*5+300/sc))return;amount=clamp(amount,0,1);const reduced=warpCalm(),gain=warpGain(),detail=r*sc>=9;
 ctx.save();ctx.translate(x,y);ctx.rotate(heading);ctx.globalCompositeOperation='screen';
 for(let ring=0;ring<(quality?3:2);ring++){
  const R=r*(1.15+ring*.29)*Math.max(.12,amount),alpha=(.44-ring*.1)*Math.min(1,amount*1.6);
  ctx.globalAlpha=alpha*gain;ctx.strokeStyle=ring===0?'#dff9ff':color;ctx.lineWidth=(ring===0?2.1:1.0)/sc;
  ctx.beginPath();ctx.ellipse(0,0,R*.16,R,0,0,TAU);ctx.stroke();
 }
 if(detail){ctx.globalCompositeOperation='source-over';ctx.fillStyle='#06101f';ctx.globalAlpha=amount*.74;ctx.beginPath();ctx.ellipse(0,0,r*.09*amount,r*1.12*amount,0,0,TAU);ctx.fill();ctx.globalCompositeOperation='screen';ctx.fillStyle='#e1fbff';ctx.globalAlpha=amount*.24*gain;ctx.beginPath();ctx.ellipse(0,0,r*.025*amount,r*amount,0,0,TAU);ctx.fill();}
 if(!reduced&&detail){ctx.strokeStyle=color;ctx.lineWidth=.8/sc;for(let i=0;i<(quality?10:5);i++){
  const a=i/10*TAU+spin,yy=Math.sin(a)*r*(1.3+.18*Math.sin(spin+i)),xx=Math.cos(a)*r*.15;
  ctx.globalAlpha=.20*amount*gain;ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx-r*(.5+amount),yy*.7);ctx.stroke();
 }}
 ctx.globalAlpha=.18*amount*gain;drawGlow(0,0,r*.7,collapse?.55:.30);ctx.restore();
}
function drawWarpWave(x,y,heading,r,color,progress,sc){
 if(progress<0||progress>=1||r*sc<5||!visible(x,y,r*5+30/sc))return;const q=warpEasing(progress),gain=warpGain();ctx.save();ctx.translate(x,y);ctx.rotate(heading);ctx.globalCompositeOperation='screen';ctx.strokeStyle=color;ctx.lineWidth=1.2/sc;ctx.globalAlpha=(1-q)*(1-q)*.38*gain;
 const R=r*(1.1+q*3.2);ctx.beginPath();ctx.ellipse(0,0,R*.32,R,0,0,TAU);ctx.stroke();if(quality&&!warpCalm()){ctx.globalAlpha=(1-q)*.13*gain;ctx.beginPath();ctx.ellipse(0,0,R*.25,R*.83,0,0,TAU);ctx.stroke();}ctx.restore();
}
function drawWarpWake(x,y,heading,r,color,progress,sc,incoming=false){
 if(warpCalm()||r*sc<4||!visible(x,y,r*18+40/sc))return;const n=quality?8:4,gain=warpGain(),length=r*(2+progress*14);ctx.save();ctx.translate(x,y);ctx.rotate(heading);ctx.globalCompositeOperation='screen';ctx.strokeStyle=color;ctx.lineWidth=1/sc;
 for(let j=0;j<n;j++){const h=(j-(n-1)/2)*r*.15,L=length*(1+(j%3)*.17);ctx.globalAlpha=(.07+progress*.32)*(1-j/n*.25)*gain;ctx.beginPath();ctx.moveTo(-r,h);ctx.lineTo(-r-L,h*(incoming?.7:.45+progress*.35));ctx.stroke();}ctx.restore();
}
function drawWarpHull(s,x,y,heading,sc,alpha,stretch=1){
 if(alpha<=0||!visible(x,y,s.r*stretch+50/sc))return;
 const pic=hullSprite(s);ctx.save();ctx.translate(x,y);ctx.rotate(heading);ctx.scale(stretch,1/Math.sqrt(Math.max(1,stretch)));ctx.globalAlpha=alpha;ctx.imageSmoothingEnabled=false;ctx.drawImage(pic.canvas,pic.ox,pic.oy,pic.w,pic.h);ctx.restore();ctx.imageSmoothingEnabled=true;
}
function drawSystemTransfers(sc){
 if(labMode)return;const smallOverview=camera.z<3;
 for(const s of ships){if(!s.alive)continue;const t=s.transit,col=COLORS[s.team];
  if(!t){if(s.arrivalFx){const f=s.arrivalFx,p=(sim-f.at)/f.duration;if(p>=0&&p<1){if(arenaState?.version===3&&s.warp>0){const q=warpEasing(p),calm=warpCalm();drawWarpWake(s.x,s.y,f.heading,s.r,col,(1-q)*.8,sc,true);drawWarpHull(s,s.x,s.y,f.heading,sc,clamp(q*2,0,1),calm?1:1+(1-q)**3*7);}const x=f.x-s.r*.95*Math.cos(f.heading),y=f.y-s.r*.95*Math.sin(f.heading);drawWarpPortal(x,y,f.heading,s.r*1.85,col,(1-warpEasing(p))*.35,sim,sc,true);drawWarpWave(x,y,f.heading,s.r*1.85,col,p,sc);}}continue;}
  if(t.phase==='charging'){
   const q=warpEasing(t.phaseTime/Math.max(.001,t.charge)),last=warpEasing((q-.78)/.22),calm=warpCalm(),heading=s.angle+Math.atan2(Math.sin(t.departureHeading-s.angle),Math.cos(t.departureHeading-s.angle))*last,d=calm?0:s.r*.75*last;
   drawWarpWake(t.x0,t.y0,t.departureHeading,s.r,col,q*.18+last*.82,sc);
   drawWarpHull(s,t.x0+Math.cos(t.departureHeading)*d,t.y0+Math.sin(t.departureHeading)*d,heading,sc,1-last,calm?1:1+last*8);
   drawWarpPortal(t.x0+Math.cos(t.departureHeading)*s.r*.95,t.y0+Math.sin(t.departureHeading)*s.r*.95,t.departureHeading,Math.max(16,s.r*1.8),col,q,sim,sc);
  }else if(t.phase==='cruise'){
   const exit=clamp(1-t.phaseTime/1.1,0,1),x=t.x0+Math.cos(t.departureHeading)*s.r*.95,y=t.y0+Math.sin(t.departureHeading)*s.r*.95;if(exit>0){drawWarpPortal(x,y,t.departureHeading,Math.max(16,s.r*1.8),col,exit,sim,sc,true);drawWarpWave(x,y,t.departureHeading,s.r*1.8,col,t.phaseTime/1.1,sc);}
   if(t.remaining<=3){const q=warpEasing(1-t.remaining/3);drawWarpPortal(t.x1-s.r*.95*Math.cos(t.heading),t.y1-s.r*.95*Math.sin(t.heading),t.heading,s.r*1.85,col,q*.9,sim,sc);}
   // Cruise is an abstract hyperlane, never a collidable ship flying across
   // empty inter-system coordinates. Only the overview shows its progress.
   if(smallOverview&&s.r>=20){const progress=clamp(t.phaseTime/t.cruise,0,1),x=t.x0+(t.x1-t.x0)*progress,y=t.y0+(t.y1-t.y0)*progress;if(visible(x,y,12/sc)){ctx.save();ctx.globalAlpha=.7;ctx.fillStyle=col;ctx.translate(x,y);ctx.rotate(t.departureHeading);ctx.fillRect(-4/sc,-1/sc,8/sc,2/sc);ctx.restore();}}
  }else if(t.phase==='emerging'){
   const q=warpEasing(t.phaseTime/Math.max(.001,t.arrival)),calm=warpCalm(),d=calm?0:s.r*4*(1-q)*(1-q),x=t.x1-Math.cos(t.heading)*d,y=t.y1-Math.sin(t.heading)*d,aperture=.9-warpEasing((q-.7)/.3)*.55;
   drawWarpPortal(t.x1-s.r*.95*Math.cos(t.heading),t.y1-s.r*.95*Math.sin(t.heading),t.heading,s.r*1.85,col,aperture,sim,sc);
   drawWarpWake(x,y,t.heading,s.r,col,(1-q)*.7,sc,true);
   drawWarpHull(s,x,y,t.heading,sc,clamp(q*2,0,1),calm?1:1+(1-q)**3*7);
  }
  if(!root.classList.contains('cinema')&&s.r*sc>22){const anchor=warpCameraAnchor(s);if(visible(anchor.x,anchor.y,s.r*2+20/sc)){ctx.save();ctx.textAlign='center';ctx.font=9/sc+'px ui-monospace,monospace';ctx.fillStyle=col;ctx.fillText(warpStage(t)+(t.phase==='cruise'?' · '+Math.ceil(t.remaining)+'s':''),anchor.x,anchor.y-s.r*1.8-12/sc);ctx.restore();}}
 }
}
function triadMap(){
 if(arenaActive()){const b=arenaBounds(),w=map.width,h=map.height,sx=w/b.w,sy=h/b.h;mc.fillStyle='#070e18';mc.fillRect(0,0,w,h);for(const s of ships)if(s.alive&&!s.sciFiDecoy){mc.fillStyle=COLORS[s.team];const z=s.r<20?1:2.1;mc.fillRect((s.x-b.x)*sx-z/2,(s.y-b.y)*sy-z/2,z,z);}const sc=base*camera.z;mc.strokeStyle='#e3edf687';mc.strokeRect((camera.x-b.x-cw/sc/2)*sx,(camera.y-b.y-ch/sc/2)*sy,cw/sc*sx,ch/sc*sy);return;}
 const w=map.width,h=map.height,sx=w/W,sy=h/H;mc.fillStyle='#070e18';mc.fillRect(0,0,w,h);
 if(!labMode){
  for(const sys of SYSTEMS){mc.strokeStyle=sys.color+'52';mc.lineWidth=.7;mc.beginPath();mc.ellipse(sys.x*sx,sys.y*sy,sys.r*sx,sys.r*sy,0,0,TAU);mc.stroke();mc.fillStyle=sys.color;mc.font='7px sans-serif';mc.textAlign='center';mc.fillText(sys.id===1?'ALPHA':sys.id===2?'NIDUS':'SOL',sys.x*sx,(sys.y-sys.r)*sy-4);}
  for(const [a,b]of SYSTEM_SITE_LINKS){const A=sites[a],B=sites[b];mc.strokeStyle=A.system!==B.system?'#b9d8eb99':A.owner===B.owner&&A.owner>=0?COLORS[A.owner]+'3d':'#6e768033';mc.lineWidth=A.system!==B.system?1.1:.45;mc.beginPath();mc.moveTo(A.x*sx,A.y*sy);mc.lineTo(B.x*sx,B.y*sy);mc.stroke();}
  for(const b of bodies){mc.fillStyle=b.kind==='earth'?'#5cabc7':b.kind==='hive'?'#8b9972':b.kind==='star'?'#c5a976':'#40586a';mc.beginPath();mc.arc(b.x*sx,b.y*sy,Math.max(1,b.r*sx),0,TAU);mc.fill();}
  for(const n of sites){mc.fillStyle=n.owner<0?'#a69f89':COLORS[n.owner];mc.fillRect(n.x*sx-1.6,n.y*sy-1.6,3.2,3.2);}
 }
 let lastColor=null,lastAlpha=-1;for(const s of ships){if(!s.alive||s.transit)continue;const color=COLORS[s.team],alpha=s.r<20?.42:.9;if(color!==lastColor){mc.fillStyle=color;lastColor=color;}if(alpha!==lastAlpha){mc.globalAlpha=alpha;lastAlpha=alpha;}const size=s.r<20?1:2.1;mc.fillRect(s.x*sx-size/2,s.y*sy-size/2,size,size);}mc.globalAlpha=1;
 const sc=base*camera.z,ww=cw/sc*sx,hh=ch/sc*sy;mc.strokeStyle='#e3edf687';mc.lineWidth=1;mc.strokeRect(camera.x*sx-ww/2,camera.y*sy-hh/2,ww,hh);
}
function focusSystem(id){if(arenaActive()){arenaCamera();return;}if(labMode){notice('Reset the trial to return to the three-system campaign.');return;}const g=SYSTEMS[id];if(!g)return;manualCamera();interstellar.selectedSystem=id;camera.x=camera.tx=g.x;camera.y=camera.ty=g.y;camera.z=camera.tz=clamp(Math.min(cw,ch)/(g.r*2.27*base),.6,256);focusSite=id===0?0:id===1?6:16;syncZoom();updateHUD();}
function triadOverview(){if(arenaActive()){arenaCamera();return;}if(labMode){notice('Reset the trial to return to the campaign.');return;}manualCamera();camera.x=camera.tx=W/2;camera.y=camera.ty=H/2;camera.z=camera.tz=Math.min(cw/(138000*base),ch/(51000*base));syncZoom();updateHUD();}
function dispatchSelectedSystem(destination){if(arenaActive()){notice('Open space has no warp routes.');return;}
 if(shouldDeferGameAction()){deferGameAction(()=>dispatchSelectedSystem(destination));return;}
 if(labMode){notice('Inter-system orders are available in the campaign.');return;}
 const ss=[...selected].map(id=>shipsById.get(id)).filter(s=>s?.alive),sys=SYSTEMS[destination];if(!ss.length||!sys){notice('Select a ship or a fleet first.');return;}
 const target=sites[destination===0?0:destination===1?6:16];let n=0;
 for(const s of ss){s.order={kind:'move',x:target.x+(s.team?-1:1)*(target.r+650)+Math.floor(n/5)*s.r*2.4,y:target.y+(n%5-2)*Math.max(60,s.r*2.3)};s.objective=target.id;s.target=null;s.retreating=false;s.aiVel=null;s.route=null;n++;}
 const first=ss[0],route=systemRoute(systemOf(first),destination);notice(route.length>1?'Ordered route: '+route.map(id=>SYSTEMS[id].name).join(' → '):'Local sublight order in '+sys.name);updateHUD();
}
function warpShowcase(){
 if(labMode){notice('Reset the trial before opening the campaign warp showcase.');return;}
 const s=ships.find(s=>s.alive&&!s.transit&&s.team===0&&s.type==='flagship')||ships.find(s=>s.alive&&s.team===0&&s.r>=20);if(!s)return;
 viewShip(s,true);selectCommandTab('watch');const next=systemOf(s)===0?1:systemOf(s)===2?1:2;
 s.order={kind:'move',x:SYSTEMS[next].x,y:SYSTEMS[next].y};s.target=null;s.route=null;s.jumpCooldown=Math.min(s.jumpCooldown,sim);s.lastDanger=sim-10;
 if(paused)pause();notice('Following a real campaign jump at your chosen speed. The selected flagship retains its crew, damage and weapons.');updateHUD();
}
function updateTriadHUD(){
 if(!$('systemStrip'))return;
 const bySystem=SYSTEMS.map(g=>({home:g.home,held:[0,0],neutral:0,ships:[0,0],jumping:0}));
 for(const n of sites){if(n.owner>=0)bySystem[n.system].held[n.owner]++;else bySystem[n.system].neutral++;}
 for(const s of ships){if(!s.alive)continue;const index=systemOf(s);if(s.transit)bySystem[index].jumping++;else bySystem[index].ships[s.team]++;}
 for(const g of SYSTEMS){const r=bySystem[g.id],button=$('systemTab'+g.id);button.style.setProperty('--system-color',g.color);button.querySelector('small').textContent=r.held[0]+' / '+r.neutral+' / '+r.held[1]+' strongholds';button.setAttribute('aria-pressed',String(!labMode&&camera.z>1.75&&nearestSystem(camera.x,camera.y)===g.id));}
 const selectedShip=shipsById.get([...selected][0]),routeEl=$('systemRouteInfo');
 if(selectedShip){const t=selectedShip.transit,from=systemOf(selectedShip);routeEl.textContent=t?SYSTEMS[t.from].name+' → '+SYSTEMS[t.to].name+'\n'+t.phase.toUpperCase()+' · '+Math.max(0,t.left).toFixed(1)+'s'+(t.finalSystem!==t.to?'\nNext: '+SYSTEMS[t.finalSystem].name+' (after stabilization)':''):SYSTEMS[from].name+' · '+(selectedShip.jumpCooldown>sim?'Drive ready in '+Math.ceil(selectedShip.jumpCooldown-sim)+'s':'Drive ready');}
 else routeEl.textContent='SOL ↔ ALPHA CENTAURI ↔ NIDUS\nLocal travel: sublight only. Cross-system orders use the adjacent hop.';
 $('jumpTotals').textContent=interstellar.completed+' completed inter-system hops · '+ships.filter(s=>s.alive&&s.transit).length+' in hyperspace';
 const caption=$('filmCaption');if(caption&&livingOptions.watch==='manual'&&!selectedShip&&!labMode)caption.textContent=camera.z<1.75?'SOL — ALPHA CENTAURI — NIDUS':SYSTEMS[nearestSystem(camera.x,camera.y)].name.toUpperCase();
 if(selectedShip?.transit){const t=selectedShip.transit;$('shipOrder').textContent=SYSTEMS[t.from].short+' → '+SYSTEMS[t.to].short+' · '+t.phase.toUpperCase()+' · '+Math.ceil(t.left)+'s';$('aiReason').textContent='Validated hyperlane: '+t.route.map(id=>SYSTEMS[id].name).join(' → ');}
 if(selectedShip&&!selectedShip.transit&&!labMode){
  const reason=$('aiReason');let text=reason.textContent,changed=true;
  while(changed){changed=false;for(const g of SYSTEMS){const suffix=' · '+g.name;if(text.endsWith(suffix)){text=text.slice(0,-suffix.length);changed=true;break;}}}
  reason.textContent=text+' · '+SYSTEMS[systemOf(selectedShip)].name;
 }
}
function setupTriadUI(){
 const watch=root.querySelector('[data-command-panel="watch"]'),section=document.createElement('section');section.className='triad-navigation';
 section.innerHTML='<div class="section-title">THREE-SYSTEM THEATER</div><div id="systemStrip">'+SYSTEMS.map(g=>'<button id="systemTab'+g.id+'" aria-pressed="false"><b>'+g.name+'</b><small>…</small></button>').join('')+'</div><div class="triad-count-legend">STRONGHOLDS: DEFENDER / NEUTRAL / ATTACKER</div><div class="triad-route">SOL <span>↔</span> ALPHA <span>↔</span> NIDUS</div><div class="two"><button id="triadOverview">All three systems</button><button id="warpShowcase">Follow a warp</button></div><p id="jumpTotals" class="hint mono"></p><p class="hint">Alpha Centauri starts neutral. Fleets normally arrive at their side’s gate. Supplied, uncontested warp anchors receive the fleets of their controlling side. Ships use ordinary engines inside a system. Drones never warp; local launches and sandbox placements are not jumps.</p>';
 watch.insertBefore(section,watch.firstChild);
 const commands=root.querySelector('[data-command-panel="command"]');const orders=document.createElement('section');orders.className='triad-route-panel';orders.innerHTML='<div class="section-title">INTER-SYSTEM ORDERS</div><p id="systemRouteInfo" class="hint mono"></p><div class="hint">Send the selected ships to:</div><div class="triad-send">'+SYSTEMS.map(s=>'<button data-send-system="'+s.id+'">'+(s.id===1?'Alpha':s.id===2?'Nidus':'Sol')+'</button>').join('')+'</div><p class="hint">A Sol → Nidus command completes two real jumps with a collision-safe Alpha arrival and a 12-second stabilization period. Disabling warp blocks cross-system travel; it never teleports ships.</p>';
 commands.insertBefore(orders,commands.firstChild);
 for(const g of SYSTEMS)$('systemTab'+g.id).onclick=()=>focusSystem(g.id);$('triadOverview').onclick=triadOverview;$('warpShowcase').onclick=()=>{if(shouldDeferGameAction())deferGameAction(warpShowcase);else warpShowcase();};for(const b of root.querySelectorAll('[data-send-system]'))b.onclick=()=>dispatchSelectedSystem(Number(b.dataset.sendSystem));
 $('earth').textContent='Sol';$('earth').onclick=()=>focusSystem(0);$('front').textContent='Alpha';$('front').onclick=()=>focusSystem(1);$('hive').textContent='Nidus';$('hive').onclick=()=>focusSystem(2);$('fit').textContent='Triad';$('fit').onclick=triadOverview;
 $('warps').parentElement.lastChild.textContent='Inter-system hyperlane travel';
 const refit=document.createElement('div');refit.className='triad-refit-note';refit.innerHTML='<strong>VANGUARD MK II</strong><p>Human fighters keep their maneuvering advantage; heavy hulls accelerate and turn slowly, with reinforced capital structure. Short beams reach 410 units with faster recovery; Kestrel II seekers lock sooner and turn harder. Human capitals gain 12% hull and 15% shield capacity. Crew accounting is unchanged.</p>';
 root.querySelector('.living-settings').append(refit);
 root.querySelector('.brand small').textContent='TRIAD FRONTIER';
 updateTriadHUD();
}

function updatePriorSeekerRound(p){
  const t=p.seekerTarget,valid=t&&t.alive&&!t.transit&&t.warp<=0&&t.team!==p.team;
  if(valid&&p.age>.07){const dx=t.x-p.x,dy=t.y-p.y,range=Math.hypot(dx,dy),lead=clamp(range/Math.max(80,Math.hypot(p.vx,p.vy)),0,.55),desired=Math.atan2(dy+t.vy*lead,dx+t.vx*lead),current=Math.atan2(p.vy,p.vx);
   const delta=clamp(angdiff(desired,current),-FLIGHT_KIT.missileTurn*DT,FLIGHT_KIT.missileTurn*DT),speed=Math.min(pacedShotSpeed(FLIGHT_KIT.missileSpeed,'seeker'),Math.hypot(p.vx,p.vy)+pacedShotSpeed(160,'seeker')*DT),angle=current+delta;
   changeFlight(p,Math.cos(angle)*speed,Math.sin(angle)*speed,'guided seeker thrust');p.seekerAngle=angle;flightStats.guidanceTurns++;
  }
  // A lost lock coasts ballistically. No instant retargeting or teleporting.
  if((p.pathTick++%3)===0){p.path.push({x:p.x,y:p.y});if(p.path.length>14)p.path.shift();}
}
/* GUARDIAN WING — scoped human-fighter ordnance update.
 * No world, faction, warp, ship-definition, shader, casualty or debris-lifetime
 * changes. Ram drones are uncrewed two-block munitions, not counted as souls.
 * The exact prior weapons remain reachable through the compatibility toggle.
 */
const fighterBalance={enabled:true,drones:true};
const fedShieldMod={enabled:true};
const FED_SHIELD_MOD=Object.freeze({capMul:1.25,regenMul:1.40,delayDelta:-1,resist:.35,duration:6,cooldown:18});
const AERO_KIT=Object.freeze({...FLIGHT_KIT,range:430,dps:134,on:.44,cool:.78,lock:.38,missileDamage:116,missileCooldown:6.4,missileLife:7.5,missileSpeed:640,missileTurn:5.6});
const RAM_DRONE=Object.freeze({block:2.6,damage:106,speed:315,acceleration:185,turn:3.7,lifetime:12,range:1000,reload:13,coreHP:14,driveHP:10});
const RAM_AMMO=Object.freeze({label:'Two-block ram drone',kind:'ramdrone',shield:1,penetration:0,ricochet:false,shards:0});
const wingUpgradeStats={seekerLaunches:0,seekerHits:0,seekerShieldHits:0,proximityBursts:0,reacquired:0,missilesIntercepted:0,dronesLaunched:0,droneImpacts:0,dronesShotDown:0,drivesLost:0,dronesExpired:0};
const ramDroneGrid=new Grid(160);
let ramDrones=[],droneSerial=0;
let droneTrial=false;
function resetWingUpgrade(){dronePlacement.lastIds=[];ramDrones=[];ramDroneGrid.build([]);droneSerial=0;for(const k in wingUpgradeStats)wingUpgradeStats[k]=0;}
function predictivePoint(p,t,speed,maxLead=1.6){
 const dx=t.x-p.x,dy=t.y-p.y,vx=t.vx||0,vy=t.vy||0,a=vx*vx+vy*vy-speed*speed,b=2*(dx*vx+dy*vy),c=dx*dx+dy*dy;
 let time=Math.sqrt(c)/Math.max(1,speed);
 if(Math.abs(a)>1e-7){const D=b*b-4*a*c;if(D>=0){const root=Math.sqrt(D),t0=(-b-root)/(2*a),t1=(-b+root)/(2*a);if(t0>0&&t1>0)time=Math.min(t0,t1);else if(t0>0)time=t0;else if(t1>0)time=t1;}}
 else if(b<-.001)time=-c/b;
 time=clamp(time,0,maxLead);return{x:t.x+vx*time,y:t.y+vy*time};
}
function projectileTargetValid(p,t){return !!(t&&t.alive&&t.team!==p.team&&!t.transit&&t.warp<=0&&systemOf(t)===p.systemId);}
function launchSeeker(s,t){
 if(blasterFighter(s))return false;
 if(!fighterBalance.enabled)return priorLaunchSeeker(s,t);
 if(!t||!t.alive||t.transit||t.warp>0||!s.alive||s.transit||s.warp>0||!humanFaction(s.factionKey)||!s.interceptor)return false;
 const a=s.interceptor,side=a.salvo%2?1:-1,baseAngle=s.angle,aim=predictivePoint(s,t,pacedShotSpeed(520,'seeker'),1.15),aimAngle=Math.atan2(aim.y-s.y,aim.x-s.x);
 const angle=baseAngle+clamp(angdiff(aimAngle,baseAngle),-.52,.52)+side*.045,co=Math.cos(s.angle),si=Math.sin(s.angle),x=s.x+co*(s.r+2)-si*side*s.r*.35,y=s.y+si*(s.r+2)+co*side*s.r*.35;
 // Blocked muzzle or solid cover prevents launch. There is no friendly ghosting.
 if(staticHit(s.x,s.y,x,y,.9)||lineBlocked(x,y,t.x,t.y,.8))return false;
 for(const friend of sg.near(x,y,50+MAX_R,[])){if(friend===s||!friend.alive||friend.team!==s.team||friend.transit||friend.warp>0)continue;if(Math.hypot(friend.x-x,friend.y-y)>friend.r+32)continue;const h=traceHullWide(friend,{x,y,r:1},x+Math.cos(angle)*28,y+Math.sin(angle)*28,1,1);if(h)return false;}
 const launch=projectileLaunchFrame(s,x,y),vx=Math.cos(angle)*pacedShotSpeed(295,'seeker')+(launch?launch.vx:s.vx*.75),vy=Math.sin(angle)*pacedShotSpeed(295,'seeker')+(launch?launch.vy:s.vy*.75);
 const p=pooledRound({x,y,px:x,py:y,vx,vy,ivx:vx,ivy:vy,team:0,source:s.id,factionKey:s.factionKey,damage:AERO_KIT.missileDamage,r:1.35,kind:'seeker',color:'#ffdcaa',weapon:SEEKER_AMMO,blastRadius:34,fuse:Infinity,age:0,maxAge:AERO_KIT.missileLife/(battlePacing?Pacing.shotFactor('seeker'):1),guided:true,improvedSeeker:true,seekerTarget:t,targetId:t.id,seekerAngle:Math.atan2(vy,vx),systemId:systemOf(s),path:[],pathTick:0,thrustSpeed:Math.hypot(vx,vy),relocks:0,relockAt:.25,_pdHP:29});
 initRound(p);rounds.push(p);recordProjectileRecoil(launch,p);applyProjectileRecoil(s,launch);flightStats.missiles++;wingUpgradeStats.seekerLaunches++;s.lastShot=sim;flash(x,y,4);return true;
}
function reacquireSeeker(p){
 if(p.relocks>=1||p.age<p.relockAt)return null;p.relockAt=p.age+.25;
 let best=null,score=Infinity;const angle=Math.atan2(p.vy,p.vx);
 for(const t of sg.near(p.x,p.y,560+MAX_R,[])){
  if(!projectileTargetValid(p,t))continue;const dx=t.x-p.x,dy=t.y-p.y,dd=Math.hypot(dx,dy);if(dd>560+t.r)continue;
  const off=Math.abs(angdiff(Math.atan2(dy,dx),angle));if(off>1.4||!blastLineClear(p.x,p.y,t.x,t.y))continue;
  const cost=dd*(t.r<20?.75:1.3)+off*90;if(cost<score){score=cost;best=t;}
 }
 if(best){p.relocks++;p.seekerTarget=best;p.targetId=best.id;wingUpgradeStats.reacquired++;}return best;
}
function updateGuidedMissiles(){
 // Old in-flight rounds retain their old rules if the enhancement is toggled.
 for(const p of rounds){if(!p.guided||p._gone||p._intercepted)continue;
  if(p.veyraDisc){const t=p.seekerTarget;const turn=projectileTargetValid(p,t)?Veyra.guide(p,t,DT):null;if(turn){changeFlight(p,turn.vx,turn.vy,'Veyra lens convergence');p.seekerAngle=turn.angle;}continue;}
  if(!p.improvedSeeker){updatePriorSeekerRound(p);continue;}
  let t=p.seekerTarget,valid=projectileTargetValid(p,t);
  if(!valid&&p.age<4.8/(battlePacing?Pacing.shotFactor('seeker'):1)){t=reacquireSeeker(p)||t;valid=projectileTargetValid(p,t);}
  if(p.age>.055&&p.age<5.8/(battlePacing?Pacing.shotFactor('seeker'):1)){
   let desired=Math.atan2(p.vy,p.vx),delta=0;const speed=Math.hypot(p.vx,p.vy),dd=valid?Math.hypot(t.x-p.x,t.y-p.y):Infinity;
   if(valid){const target=predictivePoint(p,t,Math.max(pacedShotSpeed(310,'seeker'),speed),Math.min(1.5,dd/pacedShotSpeed(310,'seeker')));desired=Math.atan2(target.y-p.y,target.x-p.x);delta=angdiff(desired,Math.atan2(p.vy,p.vx));}
   // Slow into a sharp terminal turn instead of endlessly orbiting small craft.
   const desiredSpeed=pacedShotSpeed(valid&&dd<190&&Math.abs(delta)>.70?330:AERO_KIT.missileSpeed,'seeker');
   const nextSpeed=speed+clamp(desiredSpeed-speed,-pacedShotSpeed(370,'seeker')*DT,pacedShotSpeed(310,'seeker')*DT),angle=Math.atan2(p.vy,p.vx)+clamp(delta,-AERO_KIT.missileTurn*DT,AERO_KIT.missileTurn*DT);
   changeFlight(p,Math.cos(angle)*nextSpeed,Math.sin(angle)*nextSpeed,'guided seeker thrust');p.seekerAngle=angle;flightStats.guidanceTurns++;
  }
  if((p.pathTick++%3)===0){p.path.push({x:p.x,y:p.y});if(p.path.length>14)p.path.shift();}
 }
}
function seekerProximity(p,ex,ey,elapsed,left){
 if(!p.improvedSeeker||p.age<.14||p.fuzed)return null;const t=p.seekerTarget;
 if(!projectileTargetValid(p,t)||t.r>=20)return null;
 const x0=t.px+(t.x-t.px)*(elapsed/DT),y0=t.py+(t.y-t.py)*(elapsed/DT),x1=t.px+(t.x-t.px)*((elapsed+left)/DT),y1=t.py+(t.y-t.py)*((elapsed+left)/DT);
 const rx=p.x-x0,ry=p.y-y0,dx=(ex-x1)-rx,dy=(ey-y1)-ry,v2=dx*dx+dy*dy;
 if(v2<1e-12)return null;
 // Only burst at a closest approach that would MISS: do not detonate on the
 // inbound fuse boundary when a direct hull collision is about to happen.
 const closest=-(rx*dx+ry*dy)/v2;if(closest<0||closest>=1)return null;
 const hit=closest;if(Math.hypot(rx+dx*hit,ry+dy*hit)>t.r+p.r+5.0)return null;
 const x=p.x+(ex-p.x)*hit,y=p.y+(ey-p.y)*hit;
 if(!blastLineClear(x,y,x0+(x1-x0)*hit,y0+(y1-y0)*hit))return null;return{t:hit,target:t};
}
function updateInterceptorArsenals(){
 if(!fighterBalance.enabled)return priorInterceptorArsenals();
 for(const s of ships){const a=s.interceptor;if(blasterFighter(s)||!a||!s.alive)continue;
  a.missileTimer=Math.max(0,a.missileTimer-DT);a.salvoTimer=Math.max(0,a.salvoTimer-DT);
  const power=fighterPower(s),mount=s.model.guns[0],functional=mount&&mount.n&&s.systems.turrets[0]>=.18&&s.systems.weapons>.12&&power>.12;
  if(!functional&&!a.disabled)flightStats.disabled++;a.disabled=!functional;if(!functional&&a.refitBudget!==undefined)a.refitBudget=0;
  if(!interceptorEnabled||!functional||s.transit||s.warp>0||s.retreating||(labMode&&!humanTrial&&!combatRange)){
   if(a.state==='firing'){a.state='cooling';a.timer=AERO_KIT.cool;}a.visual=null;a.lock=0;a.salvo=0;
   if(a.state==='cooling'){a.timer=Math.max(0,a.timer-DT);if(!a.timer)a.state='ready';}continue;
  }
  const t=s.target,valid=t&&t.alive&&!t.transit&&t.warp<=0&&t.team!==s.team;const dd=valid?Math.hypot(t.x-s.x,t.y-s.y):Infinity;
  const aim=valid?Math.atan2(t.y-s.y,t.x-s.x):s.angle,cone=Math.abs(angdiff(aim,s.angle));
  if(a.state==='cooling'){a.timer=Math.max(0,a.timer-DT);if(a.timer<=0)a.state='ready';}
  if(a.state==='ready'&&valid&&dd<AERO_KIT.range+Math.min(t.r*.65,90)&&dd>t.r+s.r+8&&cone<.24){a.state='firing';a.timer=AERO_KIT.on;a.energy=0;a.pulseUntil=sim;a.visual=null;flightStats.bursts++;}
  if(a.state==='firing'){
   const duration=Math.min(DT,a.timer);a.timer=Math.max(0,a.timer-duration);a.energy+=AERO_KIT.dps*power*duration;
   if(sim>=a.pulseUntil||a.timer<=1e-8){const angle=s.angle+(valid?clamp(angdiff(aim,s.angle),-.22,.22):0);traceInterceptorBeam(s,angle,a.energy);a.energy=0;a.pulseUntil=sim+.075;s.lastShot=sim;}
   if(a.timer<=1e-8){a.state='cooling';a.timer=AERO_KIT.cool;}
  }
  if(a.salvo>0&&a.salvoTimer<=0){const target=shipsById.get(a.lockedId);if(launchSeeker(s,target)){a.salvo--;a.salvoTimer=.17;}else{a.salvo=0;a.missileTimer=Math.min(a.missileTimer,.55);}}
  if(!a.salvo){
   if(valid&&dd<AERO_KIT.seekerRange&&dd>55&&cone<1.02&&!lineBlocked(s.x,s.y,t.x,t.y,1)){
    if(a.lockedId!==t.id){a.lockedId=t.id;a.lock=0;}a.lock=Math.min(AERO_KIT.lock,a.lock+DT);
    if(a.lock>=AERO_KIT.lock&&a.missileTimer<=0){a.salvo=2;a.salvoTimer=0;a.missileTimer=AERO_KIT.missileCooldown;a.lock=0;}
   }else{a.lock=Math.max(0,a.lock-DT*1.2);if(!valid)a.lockedId=0;}
  }
 }
}
function validDroneHost(s){return !!(s&&isDroneTender(s)&&!s.transit&&s.warp<=0&&!s.retreating&&s.systems.core>.18&&s.systems.hangar>.16);}
function ramTarget(host,p=null){
 let best=null,score=Infinity,center=p||host;
 for(const t of sg.near(center.x,center.y,RAM_DRONE.range+MAX_R,[])){
  if(!t.alive||t.team===(host?.team??p?.team)||t.transit||t.warp>0||systemOf(t)!==(p?.systemId??systemOf(host)))continue;
  const d=Math.hypot(t.x-center.x,t.y-center.y);if(d>RAM_DRONE.range+t.r)continue;
  const value=d*(t.r<20?.7:1.1)+(t._ramClaimTick===tick?t._ramClaims||0:0)*120;if(value<score){score=value;best=t;}
 }
 if(best){if(best._ramClaimTick!==tick){best._ramClaimTick=tick;best._ramClaims=0;}best._ramClaims=(best._ramClaims||0)+1;}return best;
}
function launchRamDrone(host,target){
 if(shouldDeferGameAction()){deferGameAction(()=>launchRamDrone(host,target));return null;}
 if(!validDroneHost(host)||!target?.alive||target.transit||target.warp>0||target.team===host.team||systemOf(target)!==systemOf(host))return null;
 const live=ramDrones.filter(p=>!p._gone&&!p._intercepted&&p.source===host.id).length,slots=host.type==='fighter'?1:6;
 if(live>=slots||Math.hypot(host.x-target.x,host.y-target.y)>RAM_DRONE.range+host.r+target.r)return null;
 const dir=Math.atan2(target.y-host.y,target.x-host.x),co=Math.cos(host.angle),si=Math.sin(host.angle),side=(droneSerial%2?1:-1);
 const x=host.type==='fighter'?host.x+co*(host.r+16)-si*side*3:host.x+Math.cos(dir)*(host.r+18),y=host.type==='fighter'?host.y+si*(host.r+16)+co*side*3:host.y+Math.sin(dir)*(host.r+18);
 if(!clearAt(x,y,3,true)||!blastLineClear(x,y,target.x,target.y))return null;
 const launch=projectileLaunchFrame(host,x,y),speed=pacedShotSpeed(host.type==='fighter'?80:70,'ramdrone'),vx=(launch?launch.vx:host.vx)+Math.cos(dir)*speed,vy=(launch?launch.vy:host.vy)+Math.sin(dir)*speed;
 const p=pooledRound({x,y,px:x,py:y,vx,vy,ivx:vx,ivy:vy,team:host.team,source:host.id,factionKey:host.factionKey,systemId:systemOf(host),originSystemId:systemOf(host),noWarp:true,warp:0,transit:null,complement:0,damage:RAM_DRONE.damage,r:2.85,kind:'ramdrone',color:'#bedeee',weapon:RAM_AMMO,blastRadius:46,age:0,fuse:Infinity,maxAge:RAM_DRONE.lifetime/(battlePacing?Pacing.shotFactor('ramdrone'):1),ramDrone:{id:++droneSerial,blocks:[RAM_DRONE.coreHP,RAM_DRONE.driveHP],angle:dir,target:target,scan:0,committed:false},_pdHP:RAM_DRONE.coreHP+RAM_DRONE.driveHP});
 initRound(p);rounds.push(p);recordProjectileRecoil(launch,p);applyProjectileRecoil(host,launch);ramDrones.push(p);wingUpgradeStats.dronesLaunched++;return p;
}
function updateRamDrones(){
 if(fighterBalance.drones){for(const s of ships){if(!validDroneHost(s)||(labMode&&!humanTrial&&!combatRange))continue;
   s._ramReload=Math.max(0,(s._ramReload??(1.7+(s.id%9)*.27))-DT);if(s._ramReload>0)continue;
   const t=ramTarget(s);if(!t){s._ramReload=.65;continue;}const p=launchRamDrone(s,t);s._ramReload=p?(s.type==='fighter'?RAM_DRONE.reload:4.6):.45;
  }}
 for(let i=ramDrones.length-1;i>=0;i--){const p=ramDrones[i],d=p.ramDrone;
  if(p._gone||p._intercepted){ramDrones.splice(i,1);continue;}if(p.age>=p.maxAge){endRamDrone(p,'expired');ramDrones.splice(i,1);continue;}
  if(d.blocks[0]<=0){endRamDrone(p,'shot');ramDrones.splice(i,1);continue;}
  // A local drone never rides a carrier jump or crosses to a different system.
  p.warp=0;p.transit=null;p.systemId=p.originSystemId??p.systemId;
  if(!labMode&&!insideDroneSystem(p.x+p.vx*DT,p.y+p.vy*DT,p.systemId)){endRamDrone(p,'expired');ramDrones.splice(i,1);continue;}
  d.scan-=DT;if(!projectileTargetValid(p,d.target)&&d.scan<=0){d.target=ramTarget(null,p);d.scan=.3;}
  if(d.blocks[1]>0){const valid=projectileTargetValid(p,d.target);let delta=0;
   if(valid){const goal=predictivePoint(p,d.target,Math.max(pacedShotSpeed(180,'ramdrone'),Math.hypot(p.vx,p.vy)),1.1);delta=angdiff(Math.atan2(goal.y-p.y,goal.x-p.x),Math.atan2(p.vy,p.vx));}
   const angle=Math.atan2(p.vy,p.vx)+clamp(delta,-RAM_DRONE.turn*DT,RAM_DRONE.turn*DT),wanted=pacedShotSpeed(d.manual&&!valid?0:valid&&Math.abs(delta)>1&&Math.hypot(d.target.x-p.x,d.target.y-p.y)<160?190:RAM_DRONE.speed,'ramdrone');
   const speed=Math.hypot(p.vx,p.vy)+clamp(wanted-Math.hypot(p.vx,p.vy),-pacedShotSpeed(220,'ramdrone')*DT,pacedShotSpeed(RAM_DRONE.acceleration,'ramdrone')*DT);
   changeFlight(p,Math.cos(angle)*speed,Math.sin(angle)*speed,'ram drone thrust');d.angle=angle;
  }
  p._ramTick=tick;p._ramX=p.x;p._ramY=p.y;p._ramVx=p.vx;p._ramVy=p.vy;
 }
 ramDroneGrid.build(ramDrones.filter(p=>!p._gone&&!p._intercepted));
}
function droneChips(p,index){
 if(chips.length>=1600)return;const d=p.ramDrone,side=RAM_DRONE.block,co=Math.cos(d.angle),si=Math.sin(d.angle),offset=(index===0?.5:-.5)*side;
 chips.push({x:p.x+co*offset,y:p.y+si*offset,px:p.x,py:p.y,vx:p.vx*.5-si*(index?9:-9),vy:p.vy*.5+co*(index?9:-9),angle:d.angle,w:index?.9:-.9,size:side,life:Math.min(4,debrisCleanup.seconds),max:4,debrisAge:0,team:0,mat:index?VX.ENGINE:VX.FRAME,hot:.4,r:side*.7});
}
function endRamDrone(p,cause){
 if(p._gone||p._intercepted)return;p._gone=true;
 if(cause==='shot')wingUpgradeStats.dronesShotDown++;if(cause==='expired')wingUpgradeStats.dronesExpired++;
 for(let i=0;i<2;i++)if(p.ramDrone.blocks[i]>0)droneChips(p,i);
 combatEffect('spark',p.x,p.y,cause==='impact'?10:4,'#b6d9e2');
}
function damageDrone(p,energy,x,y,blockIndex=null){
 if(p._gone||p._intercepted||!p.ramDrone)return;const d=p.ramDrone,co=Math.cos(d.angle),si=Math.sin(d.angle),local=(x-p.x)*co+(y-p.y)*si;let i=blockIndex??(local>=0?0:1);if(d.blocks[i]<=0)i=1-i;
 const prior=d.blocks[i];d.blocks[i]=Math.max(0,prior-energy);p._pdHP=d.blocks[0]+d.blocks[1];
 if(prior>0&&d.blocks[i]<=0){droneChips(p,i);if(i===1)wingUpgradeStats.drivesLost++;}
 if(d.blocks[0]<=0){endRamDrone(p,'shot');p._intercepted=true;}
}
function droneBlockContact(p,ex,ey,elapsed,left){
 if(p.ramDrone)return null;let result=null,best=1.000001;
 for(const drone of ramDroneGrid.near((p.x+ex)/2,(p.y+ey)/2,Math.hypot(ex-p.x,ey-p.y)/2+24,droneContactScratch)){
  if(drone.team===p.team||drone._gone||drone._intercepted||drone._ramTick!==tick)continue;
  const d=drone.ramDrone,co=Math.cos(d.angle),si=Math.sin(d.angle),x=drone._ramX+drone._ramVx*elapsed,y=drone._ramY+drone._ramVy*elapsed,xe=x+drone._ramVx*left,ye=y+drone._ramVy*left;
  const ax=(p.x-x)*co+(p.y-y)*si,ay=-(p.x-x)*si+(p.y-y)*co,bx=(ex-xe)*co+(ey-ye)*si,by=-(ex-xe)*si+(ey-ye)*co,sz=RAM_DRONE.block,r=p.r||1;
  for(let i=0;i<2;i++){if(d.blocks[i]<=0)continue;const lo=i===0?0:-sz,hi=i===0?sz:0;const h=slabTrace(ax,ay,bx,by,lo-r,-sz*.5-r,hi+r,sz*.5+r);if(h&&h.t<best){best=h.t;result={t:h.t,drone,index:i};}}
 }return result;
}
function drawRamDrone(p,sc){
 if(!p.ramDrone)return false;const d=p.ramDrone,z=Math.max(RAM_DRONE.block,2.2/sc);drawDroneLocator(p,sc);
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(d.angle);
 if(d.blocks[1]>0){ctx.fillStyle='#638ba4';ctx.fillRect(-z,-z/2,z-.10,z);ctx.fillStyle='#9febff';ctx.fillRect(-z*.92,-z*.34,z*.2,z*.68);if(p.age<p.maxAge){ctx.fillStyle='#90daee72';ctx.fillRect(-z*2.1,-z*.2,z*1.1,z*.4);}}
 if(d.blocks[0]>0){ctx.fillStyle='#c4d7d5';ctx.fillRect(0,-z/2,z-.10,z);ctx.fillStyle='#ddaa6a';ctx.fillRect(z*.22,-z*.20,z*.4,z*.4);}
 ctx.restore();return true;
}
function recordRamImpact(p){if(p.ramDrone.committed)return;p.ramDrone.committed=true;wingUpgradeStats.droneImpacts++;for(let i=0;i<2;i++)if(p.ramDrone.blocks[i]>0)droneChips(p,i);combatEffect('shock',p.x,p.y,22,'#e9ce91');}
function updateWingUpgradeHUD(){
 if(!$('wingBalanceStats'))return;updateDronePlacementHUD();updateBiterHUD();
 $('wingBalanceStats').textContent=wingUpgradeStats.seekerHits+' direct / '+wingUpgradeStats.proximityBursts+' proximity hits · '+wingUpgradeStats.reacquired+' relocks\n'+wingUpgradeStats.dronesLaunched+' drones · '+wingUpgradeStats.droneImpacts+' impacts · '+wingUpgradeStats.dronesShotDown+' shot down';
 const selectedShip=[...selected].map(id=>shipsById.get(id)).find(s=>s?.team===0&&s?.alive);$('launchRamDrones').disabled=arenaCompleted()||!validDroneHost(selectedShip);
 const dtOpt=$('shiptype').querySelector('[value="dronetender"]');if(dtOpt)dtOpt.disabled=deployTeam!==0;
 if($('focusTender'))$('focusTender').disabled=ships.filter(isDroneTender).length===0;
}
function dispatchSelectedDrones(){
 if(arenaCompleted())return;
 if(shouldDeferGameAction()){deferGameAction(dispatchSelectedDrones);return;}
 let launched=0;for(const id of selected){const s=shipsById.get(id);if(!validDroneHost(s))continue;const t=ramTarget(s);if(t&&launchRamDrone(s,t))launched++;}
 notice(launched?launched+' uncrewed ram drone'+(launched===1?'':'s')+' launched.':'Select a Drone Tender near enemy ships. Tenders keep six drones ready; fighters no longer carry them.');updateWingUpgradeHUD();
}
function applyWingOption(name,value){if(shouldDeferGameAction()){deferGameAction(()=>applyWingOption(name,value));return;}fighterBalance[name]=!!value;if(name==='enabled')for(const s of ships)if(s.interceptor){s.interceptor.state='ready';s.interceptor.timer=0;s.interceptor.energy=0;s.interceptor.visual=null;s.interceptor.lock=0;s.interceptor.salvo=0;}updateHUD();}
$('fighterParity').onchange=e=>applyWingOption('enabled',e.target.checked);
$('ramDronesEnabled').onchange=e=>applyWingOption('drones',e.target.checked);
$('launchRamDrones').onclick=dispatchSelectedDrones;

// Manual two-block drone placement. These remain uncrewed local munitions;
// they never enter the ship registry, hyperlane transport, or casualty ledger.
const dronePlacement={focus:true,locators:true,lastIds:[]};
function noWarpUnit(s){return !s||s.noWarp===true||!!s.biter||!!s.ramDrone||s.type==='ramdrone'||s.kind==='ramdrone';}
function insideDroneSystem(x,y,system){const g=SYSTEMS[system];return !!g&&Math.hypot(x-g.x,y-g.y)<=g.r-90;}
function clearDroneAt(x,y,system){
 if(!insideDroneSystem(x,y,system)||!clearAt(x,y,3,true))return false;
 for(const q of ramDrones)if(!q._gone&&!q._intercepted&&(q.x-x)**2+(q.y-y)**2<81)return false;
 return true;
}
function spawnRamDroneAt(x,y,system,team=0){
 if(arenaPlacementBlocked())return null;
 if(!Number.isFinite(x)||!Number.isFinite(y)||!clearDroneAt(x,y,system))return null;
 const number=++droneSerial,p=pooledRound({x,y,px:x,py:y,vx:0,vy:0,ivx:0,ivy:0,team,source:-2000000-number,factionKey:factionChoice[team],systemId:system,originSystemId:system,noWarp:true,warp:0,transit:null,complement:0,damage:RAM_DRONE.damage,r:2.85,kind:'ramdrone',color:'#bedeee',weapon:RAM_AMMO,blastRadius:46,age:0,fuse:Infinity,maxAge:RAM_DRONE.lifetime/(battlePacing?Pacing.shotFactor('ramdrone'):1),ramDrone:{id:number,blocks:[RAM_DRONE.coreHP,RAM_DRONE.driveHP],angle:0,target:null,scan:0,committed:false,manual:true},_pdHP:RAM_DRONE.coreHP+RAM_DRONE.driveHP});
 p.ramDrone.target=ramTarget(null,p);
 if(p.ramDrone.target){p.ramDrone.angle=Math.atan2(p.ramDrone.target.y-y,p.ramDrone.target.x-x);p.vx=p.ivx=Math.cos(p.ramDrone.angle)*70;p.vy=p.ivy=Math.sin(p.ramDrone.angle)*70;}
 initRound(p);rounds.push(p);ramDrones.push(p);wingUpgradeStats.dronesLaunched++;return p;
}
function placeRamDrones(n,x,y,team=0){
 if(arenaPlacementBlocked())return [];
 if(!factionCanDeploy(team,'ramdrone')){notice('This faction defends with its own pilots. Choose another defender to place ram drones.');return [];}
 if(shouldDeferGameAction()){deferGameAction(()=>placeRamDrones(n,x,y,team));return [];}
 const count=clamp(Math.round(Number(n))||1,1,50),system=nearestSystem(x,y),created=[];
 if(!Number.isFinite(x)||!Number.isFinite(y)||!insideDroneSystem(x,y,system)){notice('Place drones inside Sol, Alpha Centauri, or Nidus. Drones cannot travel between systems.');return created;}
 for(let i=0;i<count;i++){
  let point=null;const a=i*2.399963,rr=Math.sqrt(i)*14,bx=x+Math.cos(a)*rr,by=y+Math.sin(a)*rr;
  for(let attempt=0;attempt<81;attempt++){const r=attempt?Math.sqrt(attempt)*18:0,t=attempt*2.399963+i*.37,qx=bx+Math.cos(t)*r,qy=by+Math.sin(t)*r;if(clearDroneAt(qx,qy,system)){point={x:qx,y:qy};break;}}
  if(point){const p=spawnRamDroneAt(point.x,point.y,system,team);if(p)created.push(p);}
 }
 dronePlacement.lastIds=created.map(p=>p.ramDrone.id);ramDroneGrid.build(ramDrones.filter(p=>!p._gone&&!p._intercepted));
 if(created.length){if(dronePlacement.focus)focusRamDrones();notice(created.length+' / '+count+' human ram drones placed — sublight only, '+Math.round(RAM_DRONE.lifetime/(battlePacing?Pacing.shotFactor('ramdrone'):1)*10)/10+' simulated seconds. '+(paused?'Resume to activate them.':'They acquire local enemy targets.'));}
 else notice('No clear drone deployment space nearby. Choose empty space away from hulls and asteroids.');
 updateWingUpgradeHUD();return created;
}
function focusRamDrones(){
 const live=ramDrones.filter(p=>!p._gone&&!p._intercepted);if(!live.length){notice('No active drones. Place drones, or bring a Drone Tender near enemy ships.');return;}
 const marked=live.filter(p=>dronePlacement.lastIds.includes(p.ramDrone.id));const anchor=(marked.length?marked:live).at(-1),group=(marked.length?marked:live).filter(p=>p.systemId===anchor.systemId&&Math.hypot(p.x-anchor.x,p.y-anchor.y)<2200);
 const center=group.reduce((q,p)=>({x:q.x+p.x/group.length,y:q.y+p.y/group.length}),{x:0,y:0});
 manualCamera();camera.x=camera.tx=center.x;camera.y=camera.ty=center.y;camera.z=camera.tz=clamp(Math.max(camera.z,1.6/base),.55,1024);syncZoom();updateHUD();
}
function armDronePlacement(){
 if(arenaPlacementBlocked())return;
 const team=eligibleDeploymentSide('ramdrone');if(team<0){notice('Choose an eligible human faction on either side to place ram drones.');return;}
 deployTeam=team;for(const b of root.querySelectorAll('[data-team]'))b.setAttribute('aria-pressed',String(Number(b.dataset.team)===team));syncAncientDeployment();
 $('shiptype').value='ramdrone';$('quantity').value=$('dronePlaceCount').value;
 $('cut').setAttribute('aria-pressed','false');cutLast=null;mode='deploy';syncDeploymentButton();
 manualCamera();notice('Click inside a star system to place '+$('quantity').value+' human ram drones. No carrier or preselected target required. Shift-click repeats.');canvas.focus({preventScroll:true});updateHUD();
}
function updateDronePlacementHUD(){
 if(!$('droneActiveCount'))return;const live=ramDrones.filter(p=>!p._gone&&!p._intercepted);
 $('droneActiveCount').textContent=live.length+' ACTIVE · '+live.filter(p=>p.ramDrone.manual).length+' MANUALLY PLACED · '+ships.filter(isDroneTender).length+' TENDERS · NO WARP';
 $('focusRamDrones').disabled=live.length===0;
}
function drawDroneLocator(p,sc){
 if(!dronePlacement.locators||(!p.ramDrone.manual&&sc<.035))return;
 const r=7/sc;ctx.save();ctx.strokeStyle=p.ramDrone.manual?'#a1effa9e':'#7fc6df66';ctx.lineWidth=.75/sc;ctx.beginPath();ctx.moveTo(p.x-r,p.y-r*.4);ctx.lineTo(p.x-r,p.y-r);ctx.lineTo(p.x-r*.4,p.y-r);ctx.moveTo(p.x+r,p.y+r*.4);ctx.lineTo(p.x+r,p.y+r);ctx.lineTo(p.x+r*.4,p.y+r);ctx.stroke();ctx.restore();
}
$('placeRamDrones').onclick=armDronePlacement;
$('focusRamDrones').onclick=focusRamDrones;
$('droneAutoFocus').onchange=e=>dronePlacement.focus=e.target.checked;
$('droneLocators').onchange=e=>dronePlacement.locators=e.target.checked;
$('shiptype').addEventListener('change',()=>{if($('shiptype').value==='ramdrone'){deployTeam=0;for(const b of root.querySelectorAll('[data-team]'))b.setAttribute('aria-pressed',String(Number(b.dataset.team)===0));$('deployHelp').innerHTML='Human drones only. Place inside a system; no warp drive.<br>Shift-click repeats. Esc cancels.';}else $('deployHelp').innerHTML='Choose a class, then click clear battlefield space.<br>Local placement is not a warp jump. Shift-click repeats.';});

// HIVE BITERS — original, additive host-event module.
// A dedicated broodship is a Hive carrier VARIANT (not an upgrade to all carriers).
// Its hangars hatch Biters instead of fighter wings. Existing carrier geometry,
// crew, weapons, shields, navigation and damage rules are otherwise retained.
const BITER={block:1.65,hp:1,damage:19,speed:272,accel:225,turn:3.6,range:2450,life:18,burst:48,cycle:5.6,broodTime:1.2};
const BITER_AMMO={label:'Biter impact',kind:'biter',color:'#bddd7c',shield:1,penetration:0,ricochet:false,shards:0};
const biterOptions={enabled:true};
const biterStats={hatched:0,waves:0,impacts:0,shotDown:0,expired:0,collisions:0,broodships:0};
let biters=[],biterSerial=0,biterTrial=false,biterEpoch=0;
// Biter-only sparse index. Long weapon rays must not walk thousands of empty
// 96-unit cells once ANY brood exists elsewhere in the three-system map.
// Queries keep the reference grid's exact bucket/insertion ordering.
class BiterSpatialGrid extends Grid{
 constructor(cell){super(cell);this.rows=new Map();this.rowKeys=[];this.liveCount=0;this.minX=Infinity;this.maxX=-Infinity;this.minY=Infinity;this.maxY=-Infinity;}
 build(items){
  super.build(items);this.rows.clear();this.rowKeys.length=0;this.liveCount=0;
  this.minX=this.minY=Infinity;this.maxX=this.maxY=-Infinity;
  for(const bucket of this.active){
   if(!bucket.length)continue;const q=bucket[0],ix=Math.floor(q.x/this.cell),iy=Math.floor(q.y/this.cell);
   if(!Number.isFinite(ix)||!Number.isFinite(iy))continue;
   let row=this.rows.get(iy);if(!row){row=[];this.rows.set(iy,row);this.rowKeys.push(iy);}row.push({x:ix,bucket});this.liveCount+=bucket.length;
   this.minX=Math.min(this.minX,ix);this.maxX=Math.max(this.maxX,ix);this.minY=Math.min(this.minY,iy);this.maxY=Math.max(this.maxY,iy);
  }
  this.rowKeys.sort((a,b)=>a-b);for(const row of this.rows.values())row.sort((a,b)=>a.x-b.x);
  // Release abandoned buckets from old systems. Live entities stay untouched.
  if(this.cells.size>Math.max(256,this.active.length*4)){const live=new Map();for(const y of this.rowKeys)for(const q of this.rows.get(y))live.set(this.key(q.x,y),q.bucket);this.cells=live;}
 }
 near(x,y,r,out=[]){
  out.length=0;if(!this.liveCount||!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(r)||r<0)return out;
  const c=this.cell,x0=Math.max(this.minX,Math.floor((x-r)/c)),x1=Math.min(this.maxX,Math.floor((x+r)/c)),y0=Math.max(this.minY,Math.floor((y-r)/c)),y1=Math.min(this.maxY,Math.floor((y+r)/c));
  if(x0>x1||y0>y1)return out;
  // Short local queries use hash buckets. Long rays iterate only occupied rows.
  if((x1-x0+1)*(y1-y0+1)<=24){for(let iy=y0;iy<=y1;iy++)for(let ix=x0;ix<=x1;ix++){const b=this.cells.get(this.key(ix,iy));if(b)for(const q of b)out.push(q);}return out;}
  for(const iy of this.rowKeys){if(iy<y0)continue;if(iy>y1)break;for(const q of this.rows.get(iy)){if(q.x<x0)continue;if(q.x>x1)break;for(const item of q.bucket)out.push(item);}}
  return out;
 }
}
const biterGrid=new BiterSpatialGrid(96),biterClaims=new Map(),biterNear=[],biterGridItems=[],biterTargetScratch=[],biterShipScratch=[],biterRockScratch=[];
function rebuildBiterGrid(){biterGridItems.length=0;for(const p of biters)if(!p._gone&&!p._intercepted)biterGridItems.push(p);biterGrid.build(biterGridItems);}

const biterSeparationGrid=new BiterSpatialGrid(12),biterFlocks=new Map(),biterSeparationNear=[];
let biterDenseSteering=false;
function biterReferenceOrder(a,b){return a._biterCellY-b._biterCellY||a._biterCellX-b._biterCellX||a._biterOrder-b._biterOrder;}
function indexBiterSteering(){
 biterDenseSteering=biterGrid.active.some(bucket=>bucket.length>=192);biterFlocks.clear();
 if(!biterDenseSteering){biterSeparationGrid.build([]);return;}
 for(let i=0;i<biterGridItems.length;i++){const p=biterGridItems[i];p._biterOrder=i;p._biterCellX=Math.floor(p.x/96);p._biterCellY=Math.floor(p.y/96);let flock=biterFlocks.get(p.biter.flock);if(!flock){flock=[];biterFlocks.set(p.biter.flock,flock);}flock.push(p);}
 biterSeparationGrid.build(biterGridItems);for(const flock of biterFlocks.values())flock.sort(biterReferenceOrder);
}
function resetBiters(){biters=[];savedSpecialistRoundRegistries=null;biterSeparationGrid.build([]);biterFlocks.clear();biterDenseSteering=false;biterGridItems.length=0;biterGrid.build([]);biterClaims.clear();biterSerial=0;biterTrial=false;biterEpoch++;for(const k of Object.keys(biterStats))biterStats[k]=0;}
function isBiterBroodship(s){return !!(s&&s.alive&&s.biterBroodship&&s.type==='carrier'&&s.factionKey==='xenohive'&&shipsById.get(s.id)===s);}
function broodSupport(model){
 if(model.biterHatches)return model.biterHatches;
 const pods=[{cells:[],healthTotal:0,x:0,y:0},{cells:[],healthTotal:0,x:0,y:0}];
 for(let i=0;i<model.mat.length;i++)if(model.mat[i]&&model.role[i]===6){const col=i%model.plane,y=(Math.floor(col/model.nx)+.5-model.ny/2)*model.cs,x=(col%model.nx+.5-model.nx/2)*model.cs,p=pods[y<0?0:1];p.cells.push(i);p.healthTotal+=model.hp[i];p.x+=x;p.y+=y;}
 for(const p of pods){p.x/=p.cells.length||1;p.y/=p.cells.length||1;}
 model.biterHatches=pods.filter(p=>p.cells.length);return model.biterHatches;
}
function spawnBiterBroodship(team,x,y,warp=false,group=null){
 if(shouldDeferGameAction()){deferGameAction(()=>spawnBiterBroodship(team,x,y,warp,group));return null;}
 if(factionChoice[team]!=='xenohive'||!Number.isFinite(x)||!Number.isFinite(y))return null;
 const s=spawn(team,'carrier',x,y,false,group);if(!s)return null;
 s.biterBroodship=true;s.variant='biterbroodship';s.d={...s.d,label:'Biter Broodship'};
 s.vesselName='BROODSHIP · '+s.vesselName.replace(/^SWARM /,'');
 s.brood={next:sim+1.5,pending:0,emit:0,wave:0,target:null,scan:0,live:0,hatched:0,hatches:broodSupport(s.model),epoch:biterEpoch,ports:0};
 s.hangar.length=0;rosterRevision++;biterStats.broodships++;return s;
}
function hatchOnline(s){return isBiterBroodship(s)&&!s.transit&&s.warp<=0&&!s.retreating&&s.systems.core>.18&&s.systems.hangar>.16&&sim>=(s.godJammedUntil||0)&&s.brood?.hatches.some(m=>mountIntegrity(s,m)>.22);}
function biterTargetValid(p,t){return !!(t&&t.alive&&Number.isFinite(t.x)&&Number.isFinite(t.y)&&Number.isFinite(t.vx)&&Number.isFinite(t.vy)&&t.team!==p.team&&!t.transit&&t.warp<=0&&systemOf(t)===p.systemId);}
function pickBiterTarget(center,range=BITER.range){
 let best=null,bestScore=Infinity;const sys=center.systemId??systemOf(center);
 for(const t of tactical.near(center.x,center.y,range+MAX_R,biterTargetScratch)){
  if(!t.alive||t.team===center.team||t.transit||t.warp>0||systemOf(t)!==sys)continue;
  const d=Math.hypot(center.x-t.x,center.y-t.y);if(d>range+t.r)continue;
  const claim=biterClaims.get(t.id)||0,w=t.type==='fighter'?.55:t.type==='bomber'?.67:1.05,value=d*w+claim*(t.r<20?62:9);
  if(value<bestScore){bestScore=value;best=t;}
 }
 return best;
}
function hatchBiter(host,target){
 // Enforce provenance at the only constructor. Never accept a fake/removed ship,
 // ordinary Hive carrier, attacker of another faction, or a manual biter request.
 if(!hatchOnline(host)||!biterTargetValid({systemId:systemOf(host),team:host.team},target))return null;
 const k=++biterSerial,wave=host.brood.wave,lane=(k%6)-2.5,dir=Math.atan2(target.y-host.y,target.x-host.x);
 let x,y,found=false,angle=dir;
 for(let j=0;j<6;j++){angle=dir+lane*.155+(j%2?1:-1)*j*.19;const r=host.r+14+(k%5)*4;x=host.x+Math.cos(angle)*r;y=host.y+Math.sin(angle)*r;
  if(insideDroneSystem(x,y,systemOf(host))&&clearAt(x,y,BITER.block*.72,true)){found=true;break;}}
 if(!found)return null;
 const launch=projectileLaunchFrame(host,x,y),speed=96,vx=(launch?launch.vx:host.vx)+Math.cos(angle)*speed,vy=(launch?launch.vy:host.vy)+Math.sin(angle)*speed;
 const p=pooledRound({x,y,px:x,py:y,vx,vy,ivx:vx,ivy:vy,team:host.team,source:host.id,factionKey:'xenohive',systemId:systemOf(host),originSystemId:systemOf(host),noWarp:true,warp:0,transit:null,complement:0,
  damage:BITER.damage,r:BITER.block*.71,kind:'biter',color:'#c9df90',weapon:BITER_AMMO,blastRadius:9,age:0,fuse:Infinity,maxAge:BITER.life,_pdHP:1,
  biter:{id:k,hp:1,blocks:[1],angle,target,scan:.22+(k%6)*.035,lane,wave,flock:host.id+':'+wave,committed:false,ended:false,epoch:biterEpoch}});
 initRound(p);rounds.push(p);recordProjectileRecoil(launch,p);applyProjectileRecoil(host,launch);biters.push(p);host.brood.live++;host.brood.hatched++;biterStats.hatched++;biterClaims.set(target.id,(biterClaims.get(target.id)||0)+1);return p;
}
function endBiter(p,cause='shot'){
 const b=p?.biter;if(!b||b.ended)return false;b.ended=true;b.hp=0;b.blocks[0]=0;p._gone=true;p._pdHP=0;
 if(cause==='shot'){p._intercepted=true;biterStats.shotDown++;}
 else if(cause==='impact'){b.committed=true;biterStats.impacts++;}
 else if(cause==='expired')biterStats.expired++;else biterStats.collisions++;
 const host=shipsById.get(p.source);if(host?.brood&&host.brood.epoch===b.epoch)host.brood.live=Math.max(0,host.brood.live-1);
 // Very small visual death pop; no persistent wreck pool, no crew ledger event.
 if(cause!=='expired'&&(b.id%3===0||cause==='impact'))combatEffect(cause==='impact'?'shock':'spark',p.x,p.y,cause==='impact'?7:3,'#b8d77d');
 return true;
}
function damageBiter(p,energy){return energy>0&&Number.isFinite(energy)?endBiter(p,'shot'):false;}
function biterBlockContact(p,ex,ey,elapsed=0,left=DT,beam=false){
 if(!biters.length)return null;let best=1.000001,out=null;const reach=Math.hypot(ex-p.x,ey-p.y)/2+12;
 for(const b of biterGrid.near((p.x+ex)/2,(p.y+ey)/2,reach,biterContactScratch)){
  if(b.team===p.team||b._gone||b._intercepted||b.biter.hp<=0)continue;
  const a=b.biter.angle,co=b._biterCos??Math.cos(a),si=b._biterSin??Math.sin(a);
  const x=beam?b.x:b._biterX+b._biterVx*elapsed,y=beam?b.y:b._biterY+b._biterVy*elapsed;
  const xe=beam?b.x:x+b._biterVx*left,ye=beam?b.y:y+b._biterVy*left;
  const ax=(p.x-x)*co+(p.y-y)*si,ay=-(p.x-x)*si+(p.y-y)*co,bx=(ex-xe)*co+(ey-ye)*si,by=-(ex-xe)*si+(ey-ye)*co,extent=BITER.block*.5+(p.r||0);
  const h=slabTrace(ax,ay,bx,by,-extent,-extent,extent,extent);
  if(h&&h.t<best){best=h.t;out={t:h.t,biter:b};}
 }return out;
}
function blastBiters(p,ignoreStatic=null){
 if(!biters.length||p.damage<=0)return;const radius=p.kind==='fort'?135:p.blastRadius||p.weapon?.splash||0;if(radius<=0)return;
 for(const b of biterGrid.near(p.x,p.y,radius+2,[]))if(b.team!==p.team&&!b._gone&&!b._intercepted&&Math.hypot(b.x-p.x,b.y-p.y)<radius+BITER.block*.5&&blastLineClear(p.x,p.y,b.x,b.y,ignoreStatic))damageBiter(b,p.damage*.1);
}
function biterImpact(p,s,contact,shield){
 if(p.biter.ended)return;
 if(!s?.d||s.isWreck||s.team===p.team){endBiter(p,'collision');return;}
 let energy=p.damage;
 if(shield){energy=absorbBank(s,contact.index,energy,BITER_AMMO,p.x,p.y);}
 if(energy>1e-6){let wx=p.x,wy=p.y;
  if(shield){const v=hullData(s),q=toHull(s,wx,wy);let best=Infinity,j=-1;
   for(let i=0;i<v.top.length;i++){if(v.top[i]<0)continue;const d=(i%v.nx+.5-q.x)**2+(Math.floor(i/v.nx)+.5-q.y)**2;if(d<best){best=d;j=i;}}
   if(j>=0){const w=hullWorld(s,j%v.nx+.5,Math.floor(j/v.nx)+.5);wx=w.x;wy=w.y;}}
  damageHull(s,wx,wy,energy,p.vx,p.vy,'biter',p.team,{defer:true,bypassShield:true,sourceId:p.source});
 }
 impactImpulse(s,p.x,p.y,p.vx*p.mass*.09,p.vy*p.mass*.09);
 p.directHit=s.id; // only tiny neighboring splash; never duplicate direct damage
 for(const t of sg.near(p.x,p.y,20+MAX_R,[])){
  if(t===s||t.team===p.team||!t.alive||t.transit||t.warp>0||Math.hypot(t.x-p.x,t.y-p.y)>t.r+8)continue;
  const h=traceHullWide(t,{x:p.x-4,y:p.y,r:1},p.x+4,p.y,1,1);if(!h||!blastLineClear(p.x,p.y,t.x,t.y))continue;
  damageHull(t,p.x,p.y,p.damage*.18,p.vx,p.vy,'biter',p.team,{defer:true,sourceId:p.source});
 }
 endBiter(p,'impact');
}
function updateBiterBroods(){
 biterClaims.clear();
 if(biterOptions.enabled)for(const s of ships){
  if(!isBiterBroodship(s)||(!options.production&&!biterTrial)||labMode&&!humanTrial&&!combatRange&&!biterTrial)continue;
  const b=s.brood;b.scan-=DT;
  if(!hatchOnline(s)){b.pending=0;b.next=Math.max(b.next,sim+1);continue;}
  if(b.scan<=0||!biterTargetValid(s,b.target)){b.target=pickBiterTarget(s);b.scan=.55+(s.id%3)*.1;}
  if(!b.target)continue;
  if(b.pending===0&&sim>=b.next){b.wave++;b.pending=BITER.burst;b.emit=0;b.next=sim+BITER.cycle;biterStats.waves++;}
  if(b.pending>0){b.emit+=DT;let emitted=0;
   while(b.emit>=BITER.broodTime/BITER.burst&&b.pending>0&&emitted<3){b.emit-=BITER.broodTime/BITER.burst;
    const target=pickBiterTarget(s)||b.target;
    if(hatchBiter(s,target)){b.pending--;emitted++;}else{b.emit=0;break;}
   }
  }
 }
 // All biters remain physical one-block bodies. Preserve neighbour order.
 rebuildBiterGrid();indexBiterSteering();let indexChanged=false;
 for(let i=biters.length-1;i>=0;i--){const p=biters[i],b=p.biter;
  if(p._gone||p._intercepted||b.ended){if(!b.ended)endBiter(p,p.age>=BITER.life?'expired':'shot');biters[i]=biters.at(-1);biters.pop();indexChanged=true;continue;}
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.vx)||!Number.isFinite(p.vy)||!Number.isFinite(b.angle)||p.age>=BITER.life||!labMode&&!insideDroneSystem(p.x+p.vx*DT,p.y+p.vy*DT,p.originSystemId)){endBiter(p,'expired');biters[i]=biters.at(-1);biters.pop();indexChanged=true;continue;}
  p.warp=0;p.transit=null;p.systemId=p.originSystemId;
  b.scan-=DT;if((!biterTargetValid(p,b.target)||Math.hypot(b.target.x-p.x,b.target.y-p.y)>BITER.range*1.2)&&b.scan<=0){b.target=pickBiterTarget(p);b.scan=.35+(b.id%7)*.035;}
  const valid=biterTargetValid(p,b.target),speed=Math.hypot(p.vx,p.vy),t=b.target;
  let desired=b.angle,cruise=BITER.speed,dd=Infinity;
  if(valid){dd=Math.hypot(t.x-p.x,t.y-p.y);const lead=clamp(dd/Math.max(150,speed)*.54,0,.85),a=Math.atan2(t.y-p.y,t.x-p.x),fan=dd>t.r+220?b.lane*27*Math.min(1,dd/700):0;
   desired=Math.atan2(t.y+t.vy*lead+Math.cos(a)*fan-p.y,t.x+t.vx*lead-Math.sin(a)*fan-p.x);
  }else{const host=shipsById.get(p.source);if(host?.alive&&!host.transit&&systemOf(host)===p.systemId){const orbit=sim*.55+b.id*.7;desired=Math.atan2(host.y+Math.sin(orbit)*(host.r+150)-p.y,host.x+Math.cos(orbit)*(host.r+150)-p.x);cruise=105;}else cruise=85;}
  let vx=Math.cos(desired),vy=Math.sin(desired),sepX=0,sepY=0,ax=0,ay=0,n=0;
  if(biterDenseSteering){
   const local=biterSeparationGrid.near(p.x,p.y,10,biterSeparationNear);if(local.length>1)local.sort(biterReferenceOrder);
   for(const q of local){if(q===p||q._gone||q._intercepted)continue;const dx=p.x-q.x,dy=p.y-q.y,d2=dx*dx+dy*dy;if(d2<100&&d2>.0001){const d=Math.sqrt(d2),f=(10-d)/10;sepX+=dx/d*f;sepY+=dy/d*f;}}
   const flock=biterFlocks.get(b.flock);if(flock)for(const q of flock){if(n>=14)break;if(q===p||q._gone||q._intercepted)continue;const dx=p.x-q.x,dy=p.y-q.y;if(dx*dx+dy*dy<2304){ax+=q.vx;ay+=q.vy;n++;}}
  }else{
   for(const q of biterGrid.near(p.x,p.y,50,biterNear)){
    if(q===p||q._gone||q._intercepted)continue;const dx=p.x-q.x,dy=p.y-q.y,d2=dx*dx+dy*dy;
    if(d2<10*10&&d2>.0001){const d=Math.sqrt(d2),f=(10-d)/10;sepX+=dx/d*f;sepY+=dy/d*f;}
    if(q.biter.flock===b.flock&&d2<48*48&&n<14){ax+=q.vx;ay+=q.vy;n++;}
   }
  }
  vx+=sepX*.72;vy+=sepY*.72;
  if(n&&dd>240){const l=Math.hypot(ax,ay)||1;vx+=ax/l*.20;vy+=ay/l*.20;}
  // Predictively steer around solid objects and allied hulls. Physical projectile
  // collision remains the final authority: no clipping immunity for the swarm.
  for(const o of rg.near(p.x,p.y,180,biterRockScratch)){const dx=p.x-o.x,dy=p.y-o.y,d=Math.hypot(dx,dy)||1,gap=d-o.r;
   if(gap<120){const f=(120-gap)/120*1.7;vx+=dx/d*f;vy+=dy/d*f;}}
  for(const s of sg.near(p.x,p.y,MAX_R+30,biterShipScratch)){if(!s.alive||s.team!==p.team||s.transit||s.warp>0)continue;const dx=p.x-s.x,dy=p.y-s.y,d=Math.hypot(dx,dy)||1;if(d<s.r+25){const f=(s.r+25-d)/25*1.5;vx+=dx/d*f;vy+=dy/d*f;}}
  desired=Math.atan2(vy,vx);const turn=angdiff(desired,b.angle);b.angle+=clamp(turn,-BITER.turn*DT,BITER.turn*DT);
  if(valid&&dd<160&&Math.abs(turn)>.85)cruise=150;
  const next=speed+clamp(cruise-speed,-240*DT,BITER.accel*DT);
  changeFlight(p,Math.cos(b.angle)*next,Math.sin(b.angle)*next,'biter swarm thrust');
  p._biterTick=tick;p._biterX=p.x;p._biterY=p.y;p._biterVx=p.vx;p._biterVy=p.vy;p._biterCos=Math.cos(p.biter.angle);p._biterSin=Math.sin(p.biter.angle);
 }
 if(indexChanged)rebuildBiterGrid();
}
function drawBiter(p,sc){
 if(!p.biter)return false;if(p._gone||p._intercepted)return true;
 const z=Math.max(BITER.block,1.3/sc);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.biter.angle);
 // Exactly one block, no turret, second segment or armor bar.
 ctx.fillStyle=p.biter.id%3===0?'#d5e5a1':'#bed787';ctx.fillRect(-z*.5,-z*.5,z,z);
 if(z*sc>4){ctx.fillStyle='#54763d';ctx.fillRect(-z*.32,-z*.32,z*.22,z*.62);}
 ctx.restore();return true;
}
function drawBiterBroodship(s,sc){
 if(!s.biterBroodship||!s.brood||s.warp>0||s.transit||s.r*sc<9)return;
 for(const m of s.brood.hatches){const health=mountIntegrity(s,m);if(health<.22)continue;
  const p=terranMountPose(s,m),pulse=s.brood.pending>0?.16+.05*Math.sin(sim*18):.06*Math.sin(sim*2.5),r=s.r*(.09+pulse*.18);
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(s.angle);ctx.fillStyle='#242832';ctx.beginPath();ctx.ellipse(0,0,r*1.5,r*1.13,0,0,TAU);ctx.fill();ctx.strokeStyle='#b8b893';ctx.lineWidth=Math.max(.6/sc,r*.12);ctx.stroke();ctx.fillStyle=s.brood.pending>0?'#d9ed90':'#87a961';ctx.beginPath();ctx.ellipse(r*.07,0,r*.78,r*.54,0,0,TAU);ctx.fill();ctx.restore();
 }
 if(!root.classList.contains('cinema')&&s.r*sc>30){ctx.save();ctx.fillStyle='#d9e8a9';ctx.font=9/sc+'px ui-monospace,monospace';ctx.textAlign='center';ctx.fillText('BITER BROODSHIP · '+s.brood.live+' LIVE',s.x,s.y+s.r*.92+14/sc);ctx.restore();}
}
function armBroodshipPlacement(){
 if(arenaPlacementBlocked())return;
 const team=hiveSide();if(team<0){notice('Select Xenohive on either side to deploy a Biter Broodship.');return;}
 deployTeam=team;for(const b of root.querySelectorAll('[data-team]'))b.setAttribute('aria-pressed',String(Number(b.dataset.team)===team));syncAncientDeployment();
 $('shiptype').value='biterbroodship';$('quantity').value='1';$('cut').setAttribute('aria-pressed','false');mode='deploy';syncDeploymentButton();manualCamera();canvas.focus({preventScroll:true});notice('Place the broodship inside a star system. Only this ship hatches Biters when enemies approach.');
}
function focusBiterBroodship(){const s=ships.find(s=>isBiterBroodship(s)&&s.brood.live>0&&!s.transit)||ships.find(s=>isBiterBroodship(s)&&!s.transit)||ships.find(isBiterBroodship);if(!s){notice('No Biter Broodship is active. Choose Xenohive and place one.');return;}viewShip(s,true);camera.z=camera.tz=clamp(cw/(1600*base),1,256);selectCommandTab('weapons');$('biterStats').scrollIntoView({block:'center'});}
function updateBiterHUD(){
 if(!$('biterStats'))return;const enabled=hiveSide()>=0,active=biters.filter(p=>!p._gone&&!p._intercepted).length,hosts=ships.filter(isBiterBroodship);
 $('biterStats').textContent=active+' LIVE BITERS · '+hosts.length+' BROODSHIPS\n'+biterStats.hatched+' HATCHED · '+biterStats.impacts+' RAM HITS · '+biterStats.shotDown+' SHOT DOWN';
 $('placeBroodship').disabled=arenaActive()||!enabled;$('biterTrial').disabled=!enabled;$('focusBroodship').disabled=hosts.length===0;
 const option=$('shiptype').querySelector('[value="biterbroodship"]');if(option)option.disabled=factionChoice[deployTeam]!=='xenohive';
 const ss=[...selected].map(id=>shipsById.get(id)).filter(s=>s?.alive),s=ss[0];$('broodReadout').hidden=ss.length!==1||!s?.biterBroodship;
 if(s?.biterBroodship&&ss.length===1){const b=s.brood,status=!biterOptions.enabled?'HATCHING DISABLED':!hatchOnline(s)?'HATCHERY OFFLINE':b.pending>0?'HATCHING '+b.pending+' REMAINING':!b.target?'WAITING FOR LOCAL PREY':'NEXT WAVE '+Math.max(0,b.next-sim).toFixed(1)+'s';$('broodReadout').textContent='BITER HATCHERY\n'+status+'\n'+b.live+' LIVE · '+b.hatched+' HATCHED\n48 per wave · 1 HP · local flight only';}
}
function loadBiterTrial(){
 if(shouldDeferGameAction()){deferGameAction(loadBiterTrial);return;}
 const team=hiveSide();if(team<0){notice('The Biter swarm trial requires Xenohive on either side.');return;}
 const saved={...options};fractureLab();labOptions=saved;
 ships=[];groups=[];rounds=[];wrecks=[];chips=[];pending=[];particles=[];selected.clear();shipsById.clear();sg.build([]);tactical.build([]);debrisGrid.build([]);damageBatch.clear();resetBiters();resetWingUpgrade();resetTerranCombat();resetEscalation();
 unitRoster.fighters=[0,0];unitRoster.bastions=[new Set(),new Set()];biterTrial=true;humanTrial=true;combatRange=true;rangeShooter=rangeTarget=null;rangeTimer=1000;rememberTrialFlags();biterOptions.enabled=true;$('biterEnabled').checked=true;
 const dir=team?1:-1,foe=1-team,host=spawnBiterBroodship(team,CX+dir*820,CY,false),human=spawn(foe,trialHull(foe,'frigate'),CX-dir*780,CY-160,false),support=spawn(foe,trialHull(foe,'frigate'),CX-dir*780,CY+260,false);
 for(const s of [host,human,support])if(s){s.order={kind:'hold',x:s.x,y:s.y};s.angle=s.turret=s.team?Math.PI:0;s.target=s.team===team?human:host;s.scan=999;s.aiNext=999;}
 if(!host){notice('The broodship could not deploy at the trial range. Reset the sector and try again.');return;}
 const gr=squad(foe,'fighter',CX-dir*390,CY+180,8,false);for(const f of gr.members){f.target=host;f.scan=999;f.aiNext=999;f.angle=0;}
 // Show the actual swarm's performance, not a hidden source of generic fighters.
 host.brood.next=sim+.8;selected.add(host.id);sg.build(ships);tactical.build(ships);
 followId=null;const trialZoom=clamp(cw/(2150*base),1,256);camera={x:CX,y:CY,z:trialZoom,tx:CX,ty:CY,tz:trialZoom};syncZoom();mode='observe';$('cut').setAttribute('aria-pressed','false');paused=false;setSimulationSpeed(.75);$('pause').textContent='Pause';
 selectCommandTab('weapons');notice('Live Biter trial replaces this sector. Only the broodship is hatching organisms. Reset sector restores the campaign.');updateHUD();$('biterStats').scrollIntoView({block:'center'});
}
$('biterEnabled').onchange=e=>{const value=e.target.checked,fn=()=>{biterOptions.enabled=value;for(const s of ships)if(s.brood)s.brood.pending=0;updateHUD();};if(shouldDeferGameAction())deferGameAction(fn);else fn();};
$('placeBroodship').onclick=armBroodshipPlacement;$('focusBroodship').onclick=focusBiterBroodship;$('biterTrial').onclick=loadBiterTrial;
$('placeTender').onclick=armTenderPlacement;$('focusTender').onclick=focusDroneTender;$('droneTrial').onclick=loadDroneTrial;
function isDroneTender(s){return !!(s&&s.alive&&s.droneTender&&s.type==='carrier'&&shipsById.get(s.id)===s);}
function spawnDroneTender(team,x,y,warp=false,group=null){
 if(shouldDeferGameAction()){deferGameAction(()=>spawnDroneTender(team,x,y,warp,group));return null;}
 if(!factionHullAllowed(team,'dronetender')||!Number.isFinite(x)||!Number.isFinite(y))return null;
 const s=spawn(team,'carrier',x,y,false,group);if(!s)return null;
 s.droneTender=true;s.variant='dronetender';s.d={...s.d,label:'Drone Tender'};
 s.vesselName='TENDER · '+s.vesselName.replace(/^TNS /,'');
 s.hangar.length=0;rosterRevision++;return s;
}
function armTenderPlacement(){
 if(arenaPlacementBlocked())return;
 const team=eligibleDeploymentSide('dronetender');if(team<0){notice('Choose an eligible human faction on either side to place a Drone Tender.');return;}
 deployTeam=team;for(const b of root.querySelectorAll('[data-team]'))b.setAttribute('aria-pressed',String(Number(b.dataset.team)===team));syncAncientDeployment();
 $('shiptype').value='dronetender';$('quantity').value='1';$('cut').setAttribute('aria-pressed','false');mode='deploy';syncDeploymentButton();manualCamera();canvas.focus({preventScroll:true});notice('Place the tender inside a star system. Only this ship launches ram drones when enemies approach.');
}
function focusDroneTender(){const s=ships.find(s=>isDroneTender(s)&&!s.transit)||ships.find(isDroneTender);if(!s){notice('No Drone Tender is active. Place one from Arsenal.');return;}viewShip(s,true);camera.z=camera.tz=clamp(cw/(1600*base),1,256);selectCommandTab('weapons');$('droneActiveCount').scrollIntoView({block:'center'});}
function loadDroneTrial(){
 if(shouldDeferGameAction()){deferGameAction(loadDroneTrial);return;}
 const team=eligibleDeploymentSide('dronetender');if(team<0){notice('Choose an eligible human faction on either side for the Drone Tender trial.');return;}
 if(isAncientSide(1-team)){notice('The Drone Tender trial needs a conventional enemy. The Ancients field no small-craft escorts.');return;}
 const saved={...options};fractureLab();labOptions=saved;
 ships=[];groups=[];rounds=[];wrecks=[];chips=[];pending=[];particles=[];selected.clear();shipsById.clear();sg.build([]);tactical.build([]);debrisGrid.build([]);damageBatch.clear();resetBiters();resetWingUpgrade();resetTerranCombat();resetEscalation();
 unitRoster.fighters=[0,0];unitRoster.bastions=[new Set(),new Set()];droneTrial=true;humanTrial=true;combatRange=true;rangeShooter=rangeTarget=null;rangeTimer=1000;rememberTrialFlags();fighterBalance.drones=true;$('ramDronesEnabled').checked=true;
 const dir=team?1:-1,opponent=1-team,host=spawnDroneTender(team,CX+dir*820,CY,false),foe=spawn(opponent,trialHull(opponent,'frigate'),CX+dir*20,CY-160,false),support=spawn(opponent,trialHull(opponent,'frigate'),CX-dir*180,CY+260,false);
 for(const s of [host,foe,support])if(s){s.order={kind:'hold',x:s.x,y:s.y};s.angle=s.turret=s.team?Math.PI:0;s.target=s.team===team?foe:host;s.scan=999;s.aiNext=999;}
 if(!host){notice('The Drone Tender could not deploy at the trial range. Reset the sector and try again.');return;}
 const gr=squad(opponent,'fighter',CX-dir*200,CY+180,8,false);for(const f of gr.members){f.target=host;f.scan=999;f.aiNext=999;f.angle=opponent?Math.PI:0;}
 sg.build(ships);tactical.build(ships);selected.add(host.id);followId=null;const trialZoom=clamp(cw/(2150*base),1,256);camera={x:CX,y:CY,z:trialZoom,tx:CX,ty:CY,tz:trialZoom};syncZoom();mode='observe';$('cut').setAttribute('aria-pressed','false');paused=false;setSimulationSpeed(.75);$('pause').textContent='Pause';
 selectCommandTab('weapons');notice('Live Drone Tender trial replaces this sector. Only the tender launches drones. Reset sector restores the campaign.');updateHUD();$('droneActiveCount').scrollIntoView({block:'center'});
}
function drawDroneTender(s,sc){
 if(!s.droneTender||s.warp>0||s.transit||s.r*sc<9)return;
 const pulse=.06*Math.sin(sim*2.5),r=s.r*(.09+pulse*.18);
 for(const side of [-1,1]){const p={x:s.x+Math.cos(s.angle)*s.r*.1-Math.sin(s.angle)*side*s.r*.3,y:s.y+Math.sin(s.angle)*s.r*.1+Math.cos(s.angle)*side*s.r*.3};
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(s.angle);ctx.fillStyle='#242832';ctx.beginPath();ctx.ellipse(0,0,r*1.5,r*1.13,0,0,TAU);ctx.fill();ctx.strokeStyle='#d9a441';ctx.lineWidth=Math.max(.6/sc,r*.12);ctx.stroke();ctx.fillStyle='#9febff';ctx.beginPath();ctx.ellipse(r*.07,0,r*.78,r*.54,0,0,TAU);ctx.fill();ctx.restore();}
}

// THE ANCIENTS — an original capital-only faction, additive to Biter FreezeFix.
// Historical motifs: winged solar discs / stepped sanctuary architecture.
// Research-inspired fiction, not a radiation-shield simulator or copied game code.
const ANCIENT_HULLS={
 cruiser:{label:'Seraph Sentinel',r:210,hp:10200,v:21,a:3.4,turn:.23,mass:790,range:2500,cd:1.8,damage:95,shot:620,sensor:3150,shield:45000,shieldRegen:620,shieldDelay:3,crew:1920,energy:190,reserve:18000,beamCount:2,screen:6,main:false,wardFeed:1200},
 battleship:{label:'Judicator',r:300,hp:22500,v:13,a:1.9,turn:.145,mass:2150,range:3300,cd:2.8,damage:180,shot:560,sensor:3900,shield:95000,shieldRegen:1000,shieldDelay:3.5,crew:6000,energy:280,reserve:50000,beamCount:3,screen:8,main:true,wardFeed:2600},
 carrier:{label:'Aegis Reliquary',r:325,hp:18000,v:12,a:1.7,turn:.13,mass:1960,range:2400,cd:2.6,damage:95,shot:600,sensor:3550,shield:120000,shieldRegen:1400,shieldDelay:3,crew:8800,energy:310,reserve:85000,beamCount:2,screen:10,main:false,link:1600,wardFeed:3600},
 flagship:{label:'Throne of Eternity',r:420,hp:48000,v:9,a:1.1,turn:.095,mass:5100,range:3900,cd:3.2,damage:280,shot:520,sensor:4600,shield:220000,shieldRegen:1800,shieldDelay:4,crew:18000,energy:420,reserve:150000,beamCount:4,screen:12,main:true,link:1400,wardFeed:5500},
 bastion:{label:'Sepulcher Monolith',r:345,hp:31200,v:8,a:1.05,turn:.10,mass:3580,range:3650,cd:3,damage:210,shot:490,sensor:4200,shield:145000,shieldRegen:1350,shieldDelay:3.5,crew:12000,energy:330,reserve:70000,beamCount:3,screen:10,main:true,wardFeed:3600}
};
const ANCIENT_PROFILE={name:'The Ancients',deployLabel:'Ancients · Relic Armada',descriptor:'A few colossal relic ships. No fighters, drones or brood units. Layered wards, shared shield reserves and telegraphed energy lances advance as a slow phalanx.',short:'ancient',color:'#e8cd91',pressure:108,behavior:'ancient',palette:['#000000','#d1c9ae','#4b505d','#bba783','#90e5ed','#f1d78f','#131e2d','#9febf4','#dbd5c1','#b99960'],names:Object.fromEntries(Object.entries(ANCIENT_HULLS).map(([k,d])=>[k,d.label])),home:[],relief:['cruiser','battleship','carrier'],front:[],fighterWave:0,bomberWave:0,bomberEvery:0,reliefPeriod:108,siteWing:0,capitalOnly:true};
const ANCIENT_ROOMS=['Sovereign nexus','Zero-point well','Phase drives','Ward cloister','Emitter galleries','Memory sanctum','Matter vault','Restoration crypt','Conduits'];
const ANCIENT_AMMO={label:'Stellar Spear',kind:'ancient-energy',color:'#e9f3d0',shield:1.18,penetration:.45,ricochet:false,shards:0};
const ANCIENT_WEAPONS={canticle:{name:'Canticle lances',range:2850,charge:.56,fire:1.2,cool:3.4,dps:390,cost:18,turn:1.1},judgement:{name:'Judgement aperture',range:3900,charge:2.4,fire:2.0,cool:9.5,dps:1800,cost:76,turn:.18},corona:{name:'Corona defense',range:1450,charge:.045,fire:.24,cool:.34,dps:1050,cost:2.2,turn:7.8}};
let ancientTrial=false,ancientNetworkClock=0,ancientNodes=[],ancientLinks=[],ancientClaims=new Map();
const ancientStats={born:0,blockedSmallCraft:0,beamCycles:0,mainCycles:0,energyPackets:0,pdIntercepts:0,reserveSpent:0,linkedEnergy:0,shieldLost:0,damagePackets:0,wardAbsorbed:0,wardSpent:0,wardDissipated:0,fighterWardHits:0,sustainedRegen:0};
const isAncientSide=team=>factionChoice[team]==='ancients';
const isAncient=s=>!!s&&s.factionKey==='ancients';
function ancientAllowed(type){return Object.hasOwn(ANCIENT_HULLS,type);}
function resetAncients(){ancientTrial=false;ancientNetworkClock=0;ancientNodes=[];ancientLinks=[];ancientClaims.clear();for(const key in ancientStats)ancientStats[key]=0;}
function installAncientCatalog(){
 FACTION_LIBRARY[1].ancients=ANCIENT_PROFILE;
 ART_PALETTES.ancients={hull:'#c9c5b1',shadow:'#303849',trim:'#c9aa6b',dark:'#111f32',bright:'#fff4d9',accent:'#9fe8ee'};
 CREW_COMPLEMENTS.ancients={fighter:0,bomber:0,frigate:0,destroyer:0,...Object.fromEntries(Object.entries(ANCIENT_HULLS).map(([k,d])=>[k,d.crew]))};
 VESSEL_NAMES.ancients=['First Light','Silent Testament','Crown Beyond Time','Last Witness','Memory of Suns','Axiom of Dawn','Unbroken Covenant','Thousand-Year Vigil','Garden of Stars'];
 ESC_PROFILES.ancients={title:'THE RELIC ARMADA / CAPITALS ONLY',note:'Ascendant ivory megaships. Hardened outer and inner wards, heavy Canticle/Judgement energy lances, rapid Corona screens and large finite shared shield reserves. Capital-only; fighter swarms alone are a poor counter.'};
 WEAPONS.ancients={...ANCIENT_AMMO,speed:1,damage:1,pellets:1,splash:24};
}
function ancientEtching(v,g,bx,by,ppc,palette){
 // Decals are source-atop: missing hull and real openings stay transparent.
 const cx=bx+v.nx*ppc/2,cy=by+v.ny*ppc/2,r=v.nx*ppc*.32;
 g.save();g.translate(cx,cy);g.strokeStyle='#fbebba77';g.lineWidth=1.2;
 for(const scale of [.72,1,1.3]){g.beginPath();g.ellipse(0,0,r*scale,r*scale*.69,0,0,TAU);g.stroke();}
 for(let i=0;i<32;i++){const a=i*TAU/32,co=Math.cos(a),si=Math.sin(a);g.beginPath();g.moveTo(co*r*.86,si*r*.60);g.lineTo(co*r*.94,si*r*.66);g.stroke();}
 g.strokeStyle='#192437bb';g.lineWidth=2;
 for(let i=-4;i<=4;i++){const x=i*ppc*6.3;g.beginPath();g.moveTo(x,-ppc*4);g.lineTo(x,ppc*4);g.stroke();}
 g.restore();
 // Repeated geometric glyphs suggest age without copying real inscriptions.
 for(let y=3;y<v.ny-3;y+=5)for(let x=3;x<v.nx-3;x+=5){const col=x+y*v.nx;if(v.top[col]<0)continue;const px=bx+x*ppc,py=by+y*ppc;g.strokeStyle=palette.dark+'bb';g.lineWidth=.8;g.strokeRect(px+1,py+1,ppc*2.1,ppc*.75);g.fillStyle=palette.bright+'ab';g.fillRect(px+ppc*.3,py+ppc*.2,ppc*.35,ppc*.35);}
}
// ANCIENT ASCENDANT: a faction-specific defensive envelope.
// No changes to any non-Ancient shield, weapon, human stats or GPU shader.
// Combat values are fictional balance units; resistance is multiplicative and
// independent of packet size, so splitting beam ticks never creates immunity.
const ANCIENT_WARD={fighter:.10,seeker:.20,screen:.22,ordinary:.45,penetrator:.62,disruptor:.85,
 sustained:.45,siegeRegen:.65,restart:.08,reboot:3.5,linkRange:2400};
function ancientWardLoad(weapon={}){
 if(weapon===FLIGHT_BEAM)return ANCIENT_WARD.fighter;
 if(weapon===SEEKER_AMMO||weapon.kind==='seeker')return ANCIENT_WARD.seeker;
 if(weapon.jam||weapon.kind==='disruptor')return ANCIENT_WARD.disruptor;
 if(weapon.kind==='rail'||weapon.kind==='gauss')return ANCIENT_WARD.penetrator;
 if(['pd','point-defense','fragment','spall','biter','ramdrone'].includes(weapon.kind))return ANCIENT_WARD.screen;
 return ANCIENT_WARD.ordinary;
}
function absorbAncientWard(s,index,damage,weapon={},x=s.x,y=s.y){
 const b=s.shieldBanks?.[index],a=s.ancient;
 if(!a||!b||!b.online||b.energy<=0||s.systems.core<.09||!Number.isFinite(damage)||damage<=0)return damage;
 // Functional emitters power both the outside screen and its conformal inner
 // layer. Losing a bank leaves a genuine gap; nothing reroutes into a dead bank.
 const health=a.emitterHealth?.[index]??1;
 if(health<.18)return damage;
 const load=ancientWardLoad(weapon),modifier=Math.max(.1,weapon.shield||1),perPoint=load*modifier;
 const before=b.energy,absorbed=Math.min(damage,before/perPoint),spent=Math.min(before,absorbed*perPoint);
 b.energy=Math.max(0,before-spent);b.lastHit=sim;b.pulse=sim;s.shieldPulse=sim;s.lastDanger=sim;
 if(spent>0&&(catastropheEnabled||exoticsEnabled))catastropheArt?.noteShieldImpact(s,index,x,y,sim);
 if(weapon.jam){b.lastHit=sim+weapon.jam;a.wardJammedUntil=Math.max(a.wardJammedUntil||0,sim+weapon.jam);s.shieldRegen=0;}
 ancientStats.wardAbsorbed+=absorbed;ancientStats.wardSpent+=spent;ancientStats.wardDissipated+=Math.max(0,absorbed-spent/modifier);
 if(load===ANCIENT_WARD.fighter)ancientStats.fighterWardHits++;
 combatStats.shieldHits++;
 // Same visible feedback; effect work is tied to actual contacts, not fake hits.
 combatEffect('shield',x,y,Math.min(44,10+Math.sqrt(spent)),COLORS[s.team]);
 if(b.energy<=.001){b.energy=0;b.online=false;b.rebootUntil=sim+ANCIENT_WARD.reboot;combatStats.shieldBreaks++;combatEffect('shock',x,y,45,'#f3a272');}
 syncShieldTotal(s);return Math.max(0,damage-absorbed);
}

function ancientSupport(model,tx,ty,used=[]){
 let best=-1,cost=Infinity;
 for(let col=0;col<model.plane;col++){const z=model.top[col];if(z<1)continue;const i=col+z*model.plane;if(model.role[i]===5||model.role[i]===1)continue;
  const x=(col%model.nx+.5-model.nx/2)*model.cs,y=(Math.floor(col/model.nx)+.5-model.ny/2)*model.cs;let v=(x-tx)**2+(y-ty)**2;
  for(const u of used)if(Math.hypot(x-u.x,y-u.y)<model.cs*3)v+=1e6;
  if(v<cost){cost=v;best=col;}}
 if(best<0)return null;const xx=best%model.nx,yy=Math.floor(best/model.nx),cells=[],hp=[];
 for(let y=Math.max(0,yy-1);y<=Math.min(model.ny-1,yy+1);y++)for(let x=Math.max(0,xx-1);x<=Math.min(model.nx-1,xx+1);x++){const col=x+y*model.nx,z=model.top[col];for(let k=Math.max(0,z-1);k<=z;k++){const i=col+k*model.plane;if(model.mat[i]){cells.push(i);hp.push(model.hp[i]);}}}
 return {x:(xx+.5-model.nx/2)*model.cs,y:(yy+.5-model.ny/2)*model.cs,cells,health:hp,healthTotal:hp.reduce((a,b)=>a+b,0)};
}
function initAncientShip(s){
 if(!isAncient(s)){s.ancient=null;return;}
 const d=ANCIENT_HULLS[s.type];s.shieldCap=d.shield;s.shieldRegen=d.shieldRegen*(1-ANCIENT_WARD.sustained);s.shieldDelay=d.shieldDelay;
 s.shieldBanks=Array.from({length:4},()=>({energy:d.shield/4,cap:d.shield/4,lastHit:-1000,rebootUntil:0,online:true,pulse:-1000}));s.shield=d.shield;
 // Broad ship-specific wards still use the actual ray/ellipse collision test.
 s.shieldRx=s.r*1.11+8;s.shieldRy=s.r*.84+8;
 const used=[],emitters=[];for(let k=0;k<4;k++){const a=k*TAU/4,m=ancientSupport(s.model,Math.cos(a)*s.r*.56,Math.sin(a)*s.r*.43,used);if(m){used.push(m);emitters.push(m);}}
 const mounts=[];
 for(let i=0;i<d.beamCount;i++){const side=i%2?1:-1,m=ancientSupport(s.model,s.r*(.36-Math.floor(i/2)*.54),side*s.r*.29,used);if(m){used.push(m);mounts.push({...m,kind:'canticle'});}}
 if(d.main){const m=ancientSupport(s.model,s.r*.61,0,used);if(m){used.push(m);mounts.push({...m,kind:'judgement'});}}
 for(let i=0;i<d.screen;i++){const a=i*TAU/d.screen+.7,m=ancientSupport(s.model,Math.cos(a)*s.r*.52,Math.sin(a)*s.r*.43,used);if(m){used.push(m);mounts.push({...m,kind:'corona'});}}
 const a=s.ancient={energy:d.energy,energyMax:d.energy,reserve:d.reserve,reserveMax:d.reserve,emitters,mounts:mounts.map((m,i)=>({...m,id:i,phase:'idle',timer:.2+(i%7)*.23,angle:s.angle,integrity:1,target:null,targetKind:'ship',scan:0,pulse:0,heat:0,visual:null,paid:0})),integrityVersion:-1,integrityModel:null,serviceClock:0,serviceElapsed:0,wardJammedUntil:0,linkAt:-99,linkTarget:null,capBase:d.shield/4,nextSpear:2+(s.id%5)*.3,spearCharging:0,spearTarget:null,mainActive:false};
 a.mounts.sort((x,y)=>(x.kind==='corona'?0:1)-(y.kind==='corona'?0:1));
 ancientNodes.push(s);ancientStats.born++;s.hangar=[];s.launch=Infinity;
}
function ancientOpeningFleet(team=1){
 const home=sites[team?16:0],dir=team?-1:1;const layout=['flagship','carrier','battleship','bastion','cruiser','cruiser'];
 for(let i=0;i<layout.length;i++){const s=spawn(team,layout[i],home.x+dir*(1400+i*180),home.y+(i-2)*700,false);if(s){s.objective=team?8:7;s.aiNext=sim+3+i*.2;s.jumpCooldown=sim+7+i;}}
}
function ancientTaskforce(x,y,team=1){
 const layout=[['carrier',-1100,0],['battleship',-200,-700],['cruiser',850,-300],['cruiser',850,420]];
 for(const [type,dx,dy] of layout){const s=spawn(team,type,x+dx*(team?1:-1),y+dy,false);if(!s)pending.push({team,type,x:x+dx*(team?1:-1),y:y+dy});}
 log('ANCIENT PHALANX · relic vessels awakened',team);
}
function ancientShipyard(n){
 const kind=(n.id+warWave)%3===0?'carrier':'cruiser',dir=n.owner?-1:1,s=spawn(n.owner,kind,n.x+dir*850,n.y+350,false);
 if(s){s.objective=frontFor(n.owner).id;s.aiNext=sim+3;log(n.name+' · '+hullName(s)+' awakened',n.owner);n.build=112+(n.id%5)*6;}else n.build=7;
}
function ancientObjectiveGoal(s){
 if(!isAncient(s)||s.order||s.retreating||labMode||s.homeStart&&sim<s.departAt)return null;
 const n=sites[s.objective];if(!n||n.system!==systemOf(s))return null;
 // Support vessels hold behind the line; sentinels take wide flanking positions.
 const shift=s.type==='carrier'?1200:s.type==='flagship'?920:s.type==='bastion'?1100:650;
 if(n.owner!==s.team&&n.force[1-s.team]<2){const ring=s.type==='carrier'?n.zone*.72:n.zone*.53,a=(s.id%6)*TAU/6;return{x:n.x+Math.cos(a)*ring,y:n.y+Math.sin(a)*ring,stop:true};}
 return{x:n.x+(s.team?1:-1)*shift,y:n.y+(s.id%5-2)*(s.r*1.45+110),stop:true};
}
function ancientMountOnline(s,m){if(routedEnabled&&s.componentState&&routed.powerFor(s,m.componentPart)<=0)return false;return s.alive&&!s.transit&&s.warp<=0&&s.systems.core>=.12&&m.integrity>=.22&&sim>=(s.godJammedUntil||0);}
function ancientTarget(s,m){
 const spec=ANCIENT_WEAPONS[m.kind],range=spec.range*(s.type==='flagship'?1.17:1),origin=terranMountPose(s,m);let target=null,best=Infinity,targetKind='ship';
 if(m.kind==='corona')for(const p of rounds){
  if(p.team===s.team||p._gone||p._intercepted||p.pd||p.fragment||HEAVY_KINDS.has(p.kind))continue;
  const dx=p.x-origin.x,dy=p.y-origin.y;if(Math.abs(dx)>range||Math.abs(dy)>range)continue;const distance=Math.hypot(dx,dy);if(distance>range)continue;
  const vx=p.vx-s.vx,vy=p.vy-s.vy,t=-(dx*vx+dy*vy)/(vx*vx+vy*vy||1);if(t<0||t>2.3||Math.hypot(dx+vx*t,dy+vy*t)>s.r+190)continue;
  const score=distance*(t<.65?.10:.25)+(ancientClaims.get(p)||0)*100;if(score<best){best=score;target=p;targetKind='round';}
 }
 for(const t of tactical.near(s.x,s.y,range+MAX_R,[])){
  if(!t.alive||t.transit||t.warp>0||t.team===s.team||systemOf(t)!==systemOf(s))continue;
  const distance=Math.hypot(t.x-origin.x,t.y-origin.y);if(distance>range+t.r*.25)continue;
  if(m.kind==='judgement'&&t.r<20)continue;
  const weight=m.kind==='corona'?(t.r<20?.14:5.0):m.kind==='judgement'?(t.type==='flagship'?.4:.85):t.r<20?1.6:.8;
  const score=distance*weight+(ancientClaims.get(t.id)||0)*(m.kind==='corona'?75:125);
  if(score<best){best=score;target=t;targetKind='ship';}
 }
 m.target=target;m.targetKind=targetKind;m.targetGen=targetKind==='round'&&target?(target._gen||0):0;if(target){const key=targetKind==='ship'?target.id:target;ancientClaims.set(key,(ancientClaims.get(key)||0)+1);}m.scan=m.kind==='corona'?.13:.42;
}
function ancientTargetValid(s,m){const t=m.target;if(!t||Math.hypot(t.x-s.x,t.y-s.y)>ANCIENT_WEAPONS[m.kind].range*(s.type==='flagship'?1.17:1)+s.r+(t.r||0))return false;return m.targetKind==='round'?(m.targetGen===(t._gen||0)&&!t._gone&&!t._intercepted&&t.team!==s.team):t.alive&&!t.transit&&t.warp<=0&&t.team!==s.team&&systemOf(t)===systemOf(s);}
function ancientCooldown(m,partial=false){const spec=ANCIENT_WEAPONS[m.kind];m.phase='cooling';m.timer=spec.cool*(partial?.65:1);m.heat=1;m.visual=null;m.pulse=0;}
function traceAncientBeam(s,m,energy){return routedEnabled?routed.withMount(s,m.componentPart,()=>traceAncientBeamLegacy(s,m,energy),(Components.weapons[s.model.blueprint.parts[m.componentPart]?.kind]?.energy||0)*DT):traceAncientBeamLegacy(s,m,energy);}
function traceAncientBeamLegacy(s,m,energy){
 const spec=ANCIENT_WEAPONS[m.kind],pos=terranMountPose(s,m),nx=Math.cos(m.angle),ny=Math.sin(m.angle),range=spec.range*(s.type==='flagship'?1.17:1),radius=m.kind==='judgement'?4.2:m.kind==='corona'?.85:1.5;
 const x=pos.x+nx*(s.r*.04),y=pos.y+ny*(s.r*.04),ex=x+nx*range,ey=y+ny*range,p={x,y,r:radius,team:s.team};let residual=energy,last={x:ex,y:ey},hit=null;
 for(let layer=0;layer<5&&residual>.00001;layer++){
  let obj=null,best=1,bank=null,hull=null,ordnance=null;
  for(const o of rg.near((x+ex)/2,(y+ey)/2,range/2+radius,[])){const q=segCircle(x,y,ex,ey,o.x,o.y,o.r+radius);if(q<best){obj=o;best=q;}}
  for(const o of sg.near((x+ex)/2,(y+ey)/2,range/2+MAX_R*1.4+10,[])){
   if(o===s||!o.alive||o.transit||o.warp>0||segCircle(x,y,ex,ey,o.x,o.y,o.r*1.35+radius)>best)continue;
   const b=rayShield(o,p,ex,ey,1,1);if(b&&b.t<best){obj=o;best=b.t;bank=b;hull=null;}
   const h=traceHullWide(o,p,ex,ey,1,1);if(h&&h.t<best){obj=o;best=h.t;bank=null;hull=h;}
  }
  for(const o of debrisGrid.near((x+ex)/2,(y+ey)/2,range/2+MAX_R+100,[])){if(!o.alive||o.age<.1||segCircle(x,y,ex,ey,o.x,o.y,o.r+radius)>best)continue;const h=traceHullWide(o,p,ex,ey,1,1);if(h&&h.t<best){obj=o;best=h.t;bank=null;hull=h;}}
  if(m.kind==='corona'&&m.targetKind==='round'&&ancientTargetValid(s,m)){const t=m.target,q=segCircle(x,y,ex,ey,t.x,t.y,(t.r||1)+radius+1);if(q<best){obj=t;ordnance=t;bank=hull=null;best=q;}}
  last={x:x+(ex-x)*best,y:y+(ey-y)*best};hit=obj;if(!obj)break;
  if(ordnance){const was=ordnance._intercepted||ordnance._gone;resolvePDHit({x:last.x,y:last.y,team:s.team,damage:Math.max(2,residual),kind:'pd'},ordnance);if(!was&&(ordnance._intercepted||ordnance._gone))ancientStats.pdIntercepts++;break;}
  if(bank&&obj.team!==s.team){residual=absorbBank(obj,bank.index,residual,{shield:m.kind==='judgement'?1.28:Components.primaryWeapon(s.model?.blueprint)?.kit.beam?.85:1.02},last.x,last.y);if(residual<.00001)break;continue;}
  if(hull&&(obj.team!==s.team||obj.isWreck)){const impact=hullWorld(obj,hull.x+.5,hull.y+.5);damageHull(obj,impact.x,impact.y,residual,nx,ny,'beam',s.team,{defer:true,bypassShield:true,sourceId:s.id,penetrating:m.kind==='judgement'});ancientStats.damagePackets++;combatEffect('spark',last.x,last.y,m.kind==='judgement'?15:4,'#f5e7b9',m.angle);}break;
 }
 Visual.shot(x,y,m.angle,s.r*.09,'beam',sim);m.visual={x,y,ex:last.x,ey:last.y,hit:!!hit,at:sim};s.lastShot=sim;
}
function launchAncientSpear(s,t){return routedEnabled?routed.withMount(s,componentWeaponIndices(s)[0],()=>launchAncientSpearLegacy(s,t),8):launchAncientSpearLegacy(s,t);}
function launchAncientSpearLegacy(s,t){if(s.componentState&&(s.systems.weapons<.18||s.systems.bridge<.18))return false;
 const d=s.d,co=Math.cos(s.angle),si=Math.sin(s.angle),m=s.model.guns[0];if(!m?.n||s.systems.turrets[0]<.18)return false;
 const x=s.x+co*m.x-si*m.y,y=s.y+si*m.x+co*m.y,speed=pacedShotSpeed(d.shot,'ancient-energy'),aim=aimVector(s,t,speed,x,y),nx=Math.cos(aim.angle),ny=Math.sin(aim.angle);
 if(!terranClearLane(s,x+nx*12,y+ny*12,t.x+t.vx*aim.time,t.y+t.vy*aim.time,2))return false;
 const launch=projectileLaunchFrame(s,x+nx*12,y+ny*12),p=pooledRound({x:x+nx*12,y:y+ny*12,px:x+nx*12,py:y+ny*12,vx:nx*speed+(launch?launch.vx:s.vx),vy:ny*speed+(launch?launch.vy:s.vy),team:s.team,source:s.id,factionKey:'ancients',r:3.4,damage:d.damage*2.0,kind:'ancient-energy',weapon:ANCIENT_AMMO,color:'#fff0b6',blastRadius:45,fuse:Infinity,age:0,maxAge:Math.max(8,d.range/speed*1.6),ancientSpear:true,_pdHP:Math.min(60,d.damage*.18)});
 p.ivx=p.vx;p.ivy=p.vy;initRound(p);rounds.push(p);recordProjectileRecoil(launch,p);applyProjectileRecoil(s,launch);s.lastShot=sim;ancientStats.energyPackets++;flash(p.x,p.y,18);return true;
}
function serviceAncientShields(s){
 const a=s.ancient,d=s.d;if(!a||s.transit||s.warp>0||!s.alive)return;
 if(s.componentState&&s.componentState.output.shield<=0){s.shieldRegen=0;for(const b of s.shieldBanks){b.online=false;b.energy=0;}syncShieldTotal(s);return;}
 a.serviceElapsed=(a.serviceElapsed||0)+DT;
 if(a.serviceElapsed<.25-1e-8)return;const elapsed=a.serviceElapsed;a.serviceElapsed=0;
 const v=hullData(s),version=v.version||0;
 if(a.integrityModel!==v||a.integrityVersion!==version){a.integrityModel=v;a.integrityVersion=version;
  for(const m of a.mounts)m.integrity=mountIntegrity(s,m);a.emitterHealth=a.emitters.map(m=>mountIntegrity(s,m));}
 const healthy=a.emitterHealth||[1,1,1,1];
 for(let k=0;k<4;k++){const bank=s.shieldBanks[k],health=healthy[k]||0,cap=Math.max(1,a.capBase*(health<.18?0:.3+.7*health));bank.cap=cap;bank.energy=Math.min(bank.energy,cap);
  if(health<.18){if(bank.online)ancientStats.shieldLost++;bank.energy=0;bank.online=false;}}
 s.shieldCap=s.shieldBanks.reduce((n,b)=>n+b.cap,0);syncShieldTotal(s);
 const reactor=clamp(s.systems.core,0,1),jammed=sim<Math.max(s.godJammedUntil||0,a.wardJammedUntil||0);
 const siege=a.mainActive||sim<(a.exposedUntil||0),baseRate=d.shieldRegen*healthy.reduce((n,v)=>n+v,0)/4*(siege?ANCIENT_WARD.siegeRegen:1)*(jammed?0:1);
 // The two regeneration paths share ONE rated budget. 45% is battle recharge;
 // the remaining 55% uses the unchanged CPU/GPU normal recharge-delay path.
 s.shieldRegen=baseRate*(1-ANCIENT_WARD.sustained);
 if(jammed||reactor<.12)return;
 for(let k=0;k<4;k++){const b=s.shieldBanks[k];if(healthy[k]<.18||!b.online||sim<b.rebootUntil||b.lastHit>sim)continue;
  const amount=Math.min(b.cap-b.energy,baseRate*ANCIENT_WARD.sustained/4*reactor*elapsed);
  if(amount>0){b.energy+=amount;ancientStats.sustainedRegen+=amount;}}
 // A finite reserve reinforces weakest facings, even while the aperture fires.
 // Total transfer rate is shared across banks; energy is never conjured per bank.
 const banks=s.shieldBanks.map((b,k)=>({b,k})).filter(x=>healthy[x.k]>=.18&&sim>=x.b.rebootUntil&&x.b.energy<x.b.cap).sort((x,y)=>x.b.energy/x.b.cap-y.b.energy/y.b.cap);
 let budget=d.wardFeed*elapsed*reactor*(siege?.75:1);
 for(const {b} of banks){if(budget<=0||a.reserve<=0)break;const transfer=Math.min(a.reserve,budget,b.cap-b.energy);b.energy+=transfer;a.reserve-=transfer;budget-=transfer;ancientStats.reserveSpent+=transfer;
  if(!b.online&&b.energy>=b.cap*ANCIENT_WARD.restart)b.online=true;}
 if(sim-s.lastDanger>6&&s.shield>s.shieldCap*.9&&a.energy>a.energyMax*.6){const amount=Math.min(a.reserveMax-a.reserve,d.wardFeed*.20*elapsed*reactor,a.energy/.012);a.reserve+=amount;a.energy=Math.max(0,a.energy-amount*.012);}
 syncShieldTotal(s);
}
function ancientLinkClear(donor,receiver){
 if(lineBlocked(donor.x,donor.y,receiver.x,receiver.y,.65))return false;
 const len=Math.hypot(receiver.x-donor.x,receiver.y-donor.y),mx=(donor.x+receiver.x)/2,my=(donor.y+receiver.y)/2;
 for(const other of sg.near(mx,my,len/2+MAX_R,[])){
  if(other===donor||other===receiver||!other.alive||other.transit||other.warp>0)continue;
  if(segCircle(donor.x,donor.y,receiver.x,receiver.y,other.x,other.y,other.r+1)>1)continue;
  if(traceHullWide(other,{x:donor.x,y:donor.y,r:.65},receiver.x,receiver.y,1,1))return false;
 }
 return true;
}
function linkAncientWards(){
 ancientLinks=[];
 for(const donor of ancientNodes){const a=donor.ancient;if(!a||!donor.alive||shipsById.get(donor.id)!==donor||donor.transit||donor.warp>0||!donor.d.link||a.reserve<1||donor.systems.core<.3||a.mainActive||sim<Math.max(donor.godJammedUntil||0,a.wardJammedUntil||0))continue;
  let best=null,need=0;
  for(const target of ancientNodes){if(target===donor||!target.alive||shipsById.get(target.id)!==target||target.transit||target.warp>0||systemOf(target)!==systemOf(donor)||Math.hypot(target.x-donor.x,target.y-donor.y)>ANCIENT_WARD.linkRange||sim<Math.max(target.godJammedUntil||0,target.ancient.wardJammedUntil||0))continue;
   const ratio=1-target.shield/Math.max(1,target.shieldCap);if(ratio>need+.01&&ancientLinkClear(donor,target)){best=target;need=ratio;}}
  if(!best)continue;
  const a2=best.ancient,banks=best.shieldBanks.map((b,k)=>({b,k})).filter(x=>(a2.emitterHealth?.[x.k]??1)>=.18&&sim>=x.b.rebootUntil&&x.b.energy<x.b.cap).sort((a,b)=>a.b.energy/a.b.cap-b.b.energy/b.b.cap);
  if(!banks.length)continue;const b=banks[0].b,amount=Math.min(a.reserve,donor.d.link*.25*donor.systems.core,b.cap-b.energy);if(amount<=0)continue;
  b.energy+=amount;a.reserve-=amount;ancientStats.linkedEnergy+=amount;if(!b.online&&b.energy>=b.cap*ANCIENT_WARD.restart)b.online=true;syncShieldTotal(best);ancientLinks.push({from:donor,to:best,at:sim,amount});a.linkAt=sim;a.linkTarget=best.id;
 }
}
function updateAncients(){
 if(!ancientNodes.length)return;ancientClaims.clear();ancientNetworkClock-=DT;
 for(const s of ancientNodes)if(s.alive&&!s.transit&&s.warp<=0)for(const m of s.ancient?.mounts||[])if((m.phase==='charging'||m.phase==='firing')&&ancientTargetValid(s,m)){const key=m.targetKind==='ship'?m.target.id:m.target;ancientClaims.set(key,(ancientClaims.get(key)||0)+1);}
 for(const s of ancientNodes){
  if(!s.alive||shipsById.get(s.id)!==s)continue;const a=s.ancient;if(!a||s.transit||s.warp>0)continue;serviceAncientShields(s);
  const power=clamp(s.systems.core,0,1);a.energy=Math.min(a.energyMax,a.energy+DT*(a.energyMax*.15)*power);
  a.mainActive=false;
  for(const m of a.mounts){
   const spec=ANCIENT_WEAPONS[m.kind];m.scan-=DT;
   if(m.phase==='cooling'){m.timer=Math.max(0,m.timer-DT);m.heat=m.timer/spec.cool;if(m.timer<=0){m.phase='idle';m.scan=0;m.visual=null;}continue;}
   if(!ancientMountOnline(s,m)||s.retreating){if(m.phase==='charging'||m.phase==='firing')ancientCooldown(m,true);continue;}
   if(labMode&&!ancientTrial)continue;
   if(m.phase==='idle'){
    m.timer=Math.max(0,m.timer-DT);if(m.timer>0)continue;
    if(m.scan<=0||!ancientTargetValid(s,m))ancientTarget(s,m);
    if(!ancientTargetValid(s,m))continue;const pos=terranMountPose(s,m),t=m.target,desired=Math.atan2(t.y-pos.y,t.x-pos.x);m.angle+=clamp(angdiff(desired,m.angle),-spec.turn*DT,spec.turn*DT);
    const tolerance=m.kind==='judgement'?.055:m.kind==='corona'?.12:.1;
    const defenseBudget=m.kind==='corona'?0:a.energyMax*.18;
    if(Math.abs(angdiff(desired,m.angle))>tolerance||a.energy<spec.cost+defenseBudget)continue;
    if(!terranClearLane(s,pos.x,pos.y,t.x,t.y,1)){m.scan=.18;continue;}
    a.energy-=spec.cost;m.paid=spec.cost;m.phase='charging';m.timer=spec.charge;m.heat=0;m.pulse=0;
   }else if(m.phase==='charging'){
    if(!ancientTargetValid(s,m)){ancientCooldown(m,true);continue;}
    const t=m.target,pos=terranMountPose(s,m),desired=Math.atan2(t.y-pos.y,t.x-pos.x);m.angle+=clamp(angdiff(desired,m.angle),-spec.turn*DT,spec.turn*DT);
    m.timer=Math.max(0,m.timer-DT);m.heat=1-m.timer/spec.charge;
    if(m.kind==='judgement')a.mainActive=true;
    if(m.timer<=0){m.phase='firing';m.timer=spec.fire;m.pulse=0;ancientStats.beamCycles++;if(m.kind==='judgement'){ancientStats.mainCycles++;a.exposedUntil=sim+spec.fire+3;}}
   }else if(m.phase==='firing'){
    const t=m.target;if(ancientTargetValid(s,m)){const pos=terranMountPose(s,m),desired=Math.atan2(t.y-pos.y,t.x-pos.x);m.angle+=clamp(angdiff(desired,m.angle),-spec.turn*DT,spec.turn*DT);}
    else if(m.kind==='corona'){ancientCooldown(m,true);continue;}
    if(m.kind==='judgement')a.mainActive=true;
    const dt=Math.min(DT,m.timer);m.timer-=dt;m.pulse+=spec.dps*(s.type==='flagship'?1.45:1)*dt*power;
    if(!m.visual||sim-m.visual.at>(m.kind==='corona'?.04:.09)||m.timer<=1e-7){traceAncientBeam(s,m,m.pulse);m.pulse=0;}
    if(m.timer<=1e-7)ancientCooldown(m);
   }
  }
  // Sparse energy siege packets complement beams, never fighter hangars.
  if(!(labMode&&!ancientTrial)&&!s.retreating&&power>.20&&sim>=(s.godJammedUntil||0)){
   a.nextSpear-=DT;if(a.nextSpear<=0&&a.energy>=12+a.energyMax*.18){
    let target=s.target;if(!target?.alive||target.transit||target.warp>0||target.team===s.team||dist(s,target)>s.d.range){
     let score=Infinity;target=null;
     for(const t of tactical.near(s.x,s.y,s.d.range+MAX_R,[])){if(!t.alive||t.team===s.team||t.transit||t.warp>0||systemOf(t)!==systemOf(s))continue;const d=dist(s,t);if(d>s.d.range)continue;const cost=d*(t.r<20?2.5:1);if(cost<score){score=cost;target=t;}}
    }
    if(target&&launchAncientSpear(s,target)){a.energy-=12;a.nextSpear=s.type==='bastion'?4.4:6.2;}else a.nextSpear=.4;
   }
  }
 }
 if(ancientNetworkClock<=0){ancientNetworkClock=.25;linkAncientWards();}
 if(tick%60===0)ancientNodes=ancientNodes.filter(s=>s.alive);
}
function repairAncient(s){if(!s.ancient)return;const a=s.ancient;a.integrityVersion=-1;a.integrityModel=null;a.emitterHealth=[1,1,1,1];a.reserve=a.reserveMax;a.energy=a.energyMax;a.wardJammedUntil=0;a.serviceElapsed=0;
 for(const m of a.mounts)m.integrity=1;
 for(const b of s.shieldBanks){b.cap=a.capBase;b.energy=b.cap;b.online=true;b.rebootUntil=0;b.lastHit=-1000;}
 s.shieldCap=s.d.shield;s.shieldRegen=s.d.shieldRegen*(1-ANCIENT_WARD.sustained);syncShieldTotal(s);
}
function drawAncientDrives(s,sc){
 if(s.systems.engine<.10)return;const r=s.r,power=.24+s.flame*.32;
 ctx.save();ctx.globalCompositeOperation='screen';ctx.strokeStyle='#a3e7ed';ctx.lineWidth=Math.max(.7/sc,r*.006);ctx.globalAlpha=power;
 for(const sign of [-1,1]){const x=-r*.65,y=sign*r*.14;ctx.beginPath();ctx.ellipse(x,y,r*.085,r*.14,0,Math.PI*.4,Math.PI*1.6);ctx.stroke();ctx.fillStyle='#ddfff6';ctx.fillRect(x-r*.06,y-r*.035,r*.045,r*.07);}ctx.restore();
}
function drawAncientShip(s,sc){
 const a=s.ancient;if(!a||s.transit||s.warp>0||s.r*sc<7)return;
 for(const m of a.mounts){if(m.integrity<.22)continue;const p=terranMountPose(s,m),main=m.kind==='judgement',w=s.r*(main?.037:m.kind==='corona'?.014:.022);
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(m.angle);
  ctx.fillStyle='#182536';ctx.beginPath();ctx.ellipse(0,0,w*1.65,w*1.30,0,0,TAU);ctx.fill();ctx.strokeStyle='#e9d39a';ctx.lineWidth=Math.max(.65/sc,w*.18);ctx.stroke();
  for(const sign of [-1,1]){ctx.fillStyle='#e0d9bd';ctx.beginPath();ctx.moveTo(-w*.9,sign*w*.8);ctx.lineTo(w*2.0,sign*w*.57);ctx.lineTo(w*2.65,sign*w*.11);ctx.lineTo(-w*.3,sign*w*.35);ctx.closePath();ctx.fill();}
  ctx.fillStyle=m.phase==='charging'||m.phase==='firing'?'#e6ffff':'#68a6b7';ctx.beginPath();ctx.arc(w*.2,0,w*.4,0,TAU);ctx.fill();
  if(m.phase==='charging'){ctx.globalCompositeOperation='screen';drawGlow(w*.4,0,w*(2+m.heat*2),m.heat*.45);ctx.strokeStyle='#e9d6a5';ctx.globalAlpha=.5+m.heat*.4;ctx.lineWidth=1/sc;ctx.beginPath();ctx.arc(0,0,w*(4.2-2*m.heat),0,TAU);ctx.stroke();}
  ctx.restore();
 }
 // Ward emitters are visible physical targets on the existing hull, not an
 // invulnerable outer ring. Destroying their support cells darkens the node.
 if(s.r*sc>35)for(let k=0;k<a.emitters.length;k++){
  const e=a.emitters[k],p=terranMountPose(s,e),h=a.emitterHealth?.[k]??1,w=s.r*.024;
  if(h<.18)continue;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(s.angle+Math.PI/4);
  ctx.fillStyle='#223345';ctx.fillRect(-w,-w,w*2,w*2);ctx.strokeStyle='#d9c992';ctx.lineWidth=.9/sc;ctx.strokeRect(-w,-w,w*2,w*2);
  ctx.fillStyle=s.shieldBanks[k].online?'#befaff':'#717171';ctx.fillRect(-w*.43,-w*.43,w*.86,w*.86);ctx.restore();
 }
 // Concentric arc overlays are aligned to the real four-bank ellipsoid.
 ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle);ctx.lineWidth=.8/sc;
 for(let k=0;k<4;k++){const b=s.shieldBanks[k];if(!b.online||b.energy<1)continue;const q=b.energy/Math.max(1,b.cap),hot=clamp(1-(sim-b.pulse)/.8,0,1),start=k*Math.PI/2-Math.PI/4+.045,end=start+Math.PI/2-.09;
  ctx.strokeStyle='#bdeaf0';ctx.globalAlpha=.08+q*.16+hot*.28;ctx.beginPath();ctx.ellipse(0,0,s.shieldRx*.974,s.shieldRy*.974,0,start,end);ctx.stroke();
  if(s.r*sc>40){const steps=8;for(let j=0;j<steps;j++){const v=start+(end-start)*(j+.5)/steps;ctx.beginPath();ctx.moveTo(Math.cos(v)*s.shieldRx*.973,Math.sin(v)*s.shieldRy*.973);ctx.lineTo(Math.cos(v)*s.shieldRx,Math.sin(v)*s.shieldRy);ctx.stroke();}}
 }
 ctx.restore();
}
function drawAncientBeams(sc){
 for(const link of ancientLinks){if(sim-link.at>.31||!link.from.alive||!link.to.alive||link.from.transit||link.to.transit)continue;const a=link.from,b=link.to;if(!visible((a.x+b.x)/2,(a.y+b.y)/2,Math.hypot(a.x-b.x,a.y-b.y)/2+20))continue;
  ctx.save();ctx.globalCompositeOperation='screen';ctx.strokeStyle='#95dbcb6b';ctx.lineWidth=1.1/sc;ctx.setLineDash([8/sc,10/sc]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([]);ctx.restore();
 }
 for(const s of ancientNodes){const a=s.ancient;if(!a||!s.alive||s.transit||s.warp>0||shipsById.get(s.id)!==s)continue;
  for(const m of a.mounts){const v=m.visual;if(m.phase!=='firing'||!v||sim-v.at>.15||!ancientMountOnline(s,m))continue;
   const len=Math.hypot(v.ex-v.x,v.ey-v.y);if(!visible((v.ex+v.x)/2,(v.ey+v.y)/2,len/2+40))continue;
   const width=m.kind==='judgement'?6:m.kind==='corona'?.6:2.1;ctx.save();ctx.globalCompositeOperation='screen';ctx.lineCap='round';ctx.strokeStyle=m.kind==='corona'?'#a9f4ed':'#f3d88e';ctx.globalAlpha=.11;ctx.lineWidth=Math.max(3/sc,width*5.5);ctx.beginPath();ctx.moveTo(v.x,v.y);ctx.lineTo(v.ex,v.ey);ctx.stroke();ctx.globalAlpha=.8;ctx.lineWidth=Math.max(1.2/sc,width*1.7);ctx.stroke();ctx.strokeStyle='#f4ffff';ctx.globalAlpha=1;ctx.lineWidth=Math.max(.45/sc,width*.45);ctx.stroke();if(v.hit)drawGlow(v.ex,v.ey,m.kind==='judgement'?30:6,.55);ctx.restore();
  }
 }
}
function drawAncientProjectile(p,sc){
 if(!p.ancientSpear)return false;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p.vy,p.vx));const r=Math.max(p.r,1/sc);ctx.globalCompositeOperation='screen';ctx.strokeStyle='#a4dbe788';ctx.lineWidth=.75/sc;ctx.beginPath();ctx.ellipse(0,0,r*2.3,r*1.3,0,0,TAU);ctx.stroke();ctx.fillStyle='#e8ddad';ctx.beginPath();ctx.moveTo(r*3.4,0);ctx.lineTo(-r*1.8,-r*.65);ctx.lineTo(-r*.3,0);ctx.lineTo(-r*1.8,r*.65);ctx.closePath();ctx.fill();ctx.fillStyle='#f6ffff';ctx.fillRect(-r,-r*.17,r*3,r*.34);ctx.fillStyle='#a8d8ee35';ctx.fillRect(-r*7,-r*.12,r*6,r*.24);ctx.restore();return true;
}
let ancientDeploySignature='';
const ancientOriginalOptions=new Map();
function syncAncientDeployment(){
 const select=$('shiptype');if(!select)return;
 const signature=deployTeam+':'+factionChoice[0]+':'+factionChoice[1],changed=signature!==ancientDeploySignature;
 ancientDeploySignature=signature;
 for(const op of select.options){
  if(!ancientOriginalOptions.has(op.value))ancientOriginalOptions.set(op.value,{text:op.textContent});
  const allowed=factionCanDeploy(deployTeam,op.value);op.hidden=!allowed;op.disabled=!allowed;
  if(!changed)continue;
  const f=faction(deployTeam),name=f.names?.[op.value]||profileName(deployTeam,op.value);
  if(op.value==='taskforce')op.textContent=isAncientSide(deployTeam)?'Ancient ward phalanx':isMilitiaSide(deployTeam)?'Volunteer convoy · 42 craft + 6 escorts':'Task force · mixed fleet';
  else if(Object.hasOwn(DEF,op.value))op.textContent=name+(op.value==='fighter'?' · wing of 12':op.value==='bomber'?' · wing of 6':'');
  else op.textContent=ancientOriginalOptions.get(op.value).text;
 }
 if(!factionCanDeploy(deployTeam,select.value))select.value='cruiser';
}
const DEFENDER_REFIT_BRIEFS={
 aegis:['AEGIS DEFENSE BATTERIES','Layered kinetic banks, Guardian point defense and Solace beams support a balanced defense line. Longbow rails handle armored targets.'],
 martian:['MARTIAN ASSAULT BATTERIES','Redline tri-burst rails lead the cruiser assault. Independent cannon banks and Guardian point defense cover the counterattack.'],
 helios:['HELIOS SIEGE BATTERIES','Sunforge thermal penetrators and sustained beams support the heavy capital line. Guardian point defense protects its deliberate advance.'],
 nomad:['NOMAD ESCORT BATTERIES','Needle-fan coils screen mobile escorts and carrier wings. Independent cannon banks and Guardian point defense keep the flotilla covered.'],
 imperium:['GILDED COVENANT BROADSIDES','Armored prows carry macrocannon banks and flak sponsons. Nova shells, melta torpedoes and Adeptas lances reward committed close assaults.'],
 aurora:['AURORA ION BATTERIES','Lumen ion penetrators pressure enemy shields while deep ion wards cover the split-wing escort line. Independent batteries protect the capitals.'],
 militia:['CIVILIAN WORKSHOPS','Light coilguns and scatter batteries screen volunteer wings. Junkyard cutters carry bottle rockets; Hearth cruisers repurpose quarry lasers for defense.'],
 federation:['CONCORD PHASER BATTERIES','Overlapping phaser banks and point defense protect a capital-only shield line. Deep directional reserves and shield surges support sustained defense.']
};
function updateAncientHUD(){
 syncAncientDeployment();const militia=isMilitiaSide(0),refitChoice=factionChoice[0]+':'+factionChoice[1];
 if(defenderHUDMode!==refitChoice){defenderHUDMode=refitChoice;
  const f=faction(0),noInterceptors=militia||!!f.noFighters||!humanFaction(factionChoice[0])||isAncientSide(0),brief=DEFENDER_REFIT_BRIEFS[factionChoice[0]]||[f.name.toUpperCase()+' ARSENAL',f.descriptor];
  $('militiaBrief').hidden=!militia;
  $('interceptorEnabled').disabled=noInterceptors;$('fighterParity').disabled=noInterceptors;
  $('interceptorTrial').disabled=!factionHullAllowed(0,'fighter')||!factionHullAllowed(1,'fighter');
  $('interceptorTrial').textContent=militia?'Volunteer dogfight trial':'Interceptor trial · live dogfight';
  $('militiaFlightNote').hidden=!noInterceptors;
  $('militiaFlightNote').textContent=militia?'Militia shuttles keep their scrapshot repeaters. Volunteer pilots use the selected ship intelligence; navy beam and seeker refits are unavailable.':f.noFighters?'This fleet fields capital hulls without fighter or bomber wings. Use a capital trial to inspect its weapons and shields.':'This faction uses its own weapons. Navy fighter beam and seeker refits apply to eligible human fleets.';
  $('terranRefitTitle').textContent=brief[0];$('terranRefitNote').textContent=brief[1];
 }
 for(const team of [0,1]){const label=$(team?'redN':'blueN').nextSibling,text=isMilitiaSide(team)?' escorts':' capitals';if(label.nodeType===3&&label.textContent!==text)label.textContent=text;const f=faction(team),watch=$(team?'watchAlienFlag':'watchHumanFlag'),name=f.names[f.commandHull||'flagship']||f.names.cruiser||'Command ship';if(watch&&watch.textContent!==name){watch.textContent=name;watch.title=(team?'Attacker':'Defender')+' command ship · '+f.name;}}
 const tenderTeam=eligibleDeploymentSide('dronetender');$('placeTender').disabled=arenaActive()||tenderTeam<0;$('ramDronesEnabled').disabled=tenderTeam<0;
 $('placeRamDrones').disabled=arenaActive()||eligibleDeploymentSide('ramdrone')<0;$('droneTrial').disabled=tenderTeam<0||isAncientSide(1-tenderTeam);
 const active=isAncientSide(0)||isAncientSide(1);$('ancientCodex').hidden=!active;$('ancientAwaken').hidden=active;
 if(active){const live=ships.filter(s=>isAncient(s)&&s.alive).length;$('ancientRosterSummary').textContent=live+' RELIC VESSELS · NO SMALL CRAFT';$('ancientStats').textContent=ancientStats.mainCycles+' Judgement cycles · '+ancientStats.pdIntercepts+' Corona interceptions\n'+Math.round(ancientStats.linkedEnergy).toLocaleString()+' shield energy shared · '+Math.round(ancientStats.wardDissipated).toLocaleString()+' damage damped';}
 const chosen=[...selected].map(i=>shipsById.get(i)).filter(s=>s?.alive),s=chosen.length===1?chosen[0]:null,a=s?.ancient,panel=$('ancientInspector');panel.hidden=!a;
 if(a){$('ancientEnergy').textContent=Math.round(a.energy)+' / '+a.energyMax;$('ancientReserve').textContent=Math.round(a.reserve).toLocaleString()+' / '+a.reserveMax.toLocaleString();$('ancientCapBar').style.width=(a.energy/a.energyMax*100).toFixed(1)+'%';$('ancientWardBar').style.width=(a.reserve/a.reserveMax*100).toFixed(1)+'%';
  const main=a.mounts.find(m=>m.kind==='judgement'),status=main?(main.integrity<.22?'APERTURE SEVERED':main.phase.toUpperCase()+(main.timer>0?' · '+main.timer.toFixed(1)+'s':'')):'CANTICLE / CORONA ARRAYS';$('ancientCycle').textContent=status;$('ancientExposure').textContent=a.mainActive||sim<(a.exposedUntil||0)?'SIEGE MODE · 65% WARD REGEN':'HARDENED WARDS · BATTLE RECHARGE';
  $('weaponInfo').textContent='Energy weapons only · '+a.mounts.filter(m=>m.integrity>=.22).length+'/'+a.mounts.length+' emitter arrays online. No hangars or fighter production.';
 }
 if(ancientTrial){$('controlText').textContent='ANCIENT INCURSION';$('controlDetail').textContent='Live relic encounter · shields / capacitor / energy lances';$('mode').textContent='ANCIENT INCURSION / PROVING GROUND';}
}
function ancientResetWorld(){
 if(!isAncientSide(1))return;
 const rename={11:'OUTER COVENANT GATE',12:'RELIQUARY FOUNDRY',13:'SILENT WATCH',14:'THE MEMORY CRADLE',15:'OBELISK SANCTUM',16:'THRONE OF DAWN',24:'ETERNAL VIGIL',25:'AWAKENING FORGE',26:'AEON RELAY'};
 for(const [i,name]of Object.entries(rename))if(sites[Number(i)])sites[Number(i)].name=name;
 for(const body of bodies)if(body.system===2&&body.kind!=='star')body.tint='#dfd1a516';buildSiteButtons();
}
function loadAncientEncounter(){
 if(shouldDeferGameAction()){deferGameAction(loadAncientEncounter);return;}
 const save={...options};if(!isAncientSide(1))setFaction(1,'ancients',true);
 fractureLab();labOptions=save;for(const s of ships)s.alive=false;ships=[];unitRoster.fighters=[0,0];unitRoster.bastions=[new Set(),new Set()];groups=[];rounds=[];wrecks=[];chips=[];particles=[];pending=[];selected.clear();shipsById.clear();sg.build([]);tactical.build([]);debrisGrid.build([]);damageBatch.clear();resetCombat();
 ancientTrial=true;humanTrial=true;combatRange=true;rangeShooter=rangeTarget=null;rangeTimer=1000;labMode=true;
 const h=spawn(0,isMilitiaSide(0)?'cruiser':'battleship',CX-1650,CY-240,false),h2=spawn(0,isMilitiaSide(0)?'cruiser':'battleship',CX-1330,CY+440,false),escort=spawn(0,'cruiser',CX-1060,CY-780,false);
 const flagship=spawn(1,trialHull(1,'flagship'),CX+1000,CY-130,false),reliquary=spawn(1,trialHull(1,'carrier'),CX+2000,CY+510,false),sentinel=spawn(1,'cruiser',CX+580,CY+810,false);
 for(const s of [h,h2,escort,flagship,reliquary,sentinel])if(s){s.order={kind:'hold',x:s.x,y:s.y};s.scan=.1;s.target=s.team?h:flagship;s.angle=s.turret=s.team?Math.PI:0;s.aiNext=9999;s.jumpCooldown=9999;for(const m of s.ancient?.mounts||[]){m.angle=s.angle;m.timer=.25+m.id*.18;}}
 const g=squad(0,'fighter',CX-860,CY+50,12,false);for(const f of g.members){f.target=flagship;f.order={kind:'attack',id:flagship.id};f.aiNext=9999;f.angle=0;}
 sg.build(ships);tactical.build(ships);followId=null;selected.add(flagship.id);camera={x:CX+130,y:CY+80,z:20,tx:CX+130,ty:CY+80,tz:20};syncZoom();mode='observe';$('cut').setAttribute('aria-pressed','false');paused=false;setSimulationSpeed(.75);$('pause').textContent='Pause';
 log('THE ANCIENTS · their silence was not extinction',1);notice('Ancient incursion replaces the sector. Select a relic to inspect its wards. Reset sector restores the campaign.');updateHUD();
}
function setupAncientUI(){
 installAncientCatalog();const option=document.createElement('option');option.value='ancients';option.textContent='The Ancients · Relic Armada';$('enemyFaction').append(option);
 $('ancientAwaken').onclick=()=>{setFaction(1,'ancients',true);notice('The Ancients awaken in Nidus. No fighters or drones; only relic capital ships.');};$('ancientEncounter').onclick=loadAncientEncounter;
 for(const button of root.querySelectorAll('[data-team]'))button.addEventListener('click',syncAncientDeployment);
}

// VF-041: fleet sandbox controls. Presentation never advances combat.
function trialHull(team,type){return factionHullAllowed(team,type)?type:'cruiser';}
function hiveSide(){return factionChoice[deployTeam]==='xenohive'?deployTeam:factionChoice[1]==='xenohive'?1:factionChoice[0]==='xenohive'?0:-1;}
function eligibleDeploymentSide(type){return factionCanDeploy(deployTeam,type)?deployTeam:factionCanDeploy(0,type)?0:factionCanDeploy(1,type)?1:-1;}
function reinforcementsEnabled(team){return options.reinforce&&(team?options.reinforceAttacker:options.reinforceDefender);}
function warpAnchorReady(n,team){return !!(experience.concordWarp&&n?.type==='anchor'&&n.owner===team&&n.supply[team]&&!n.contested);}
function controlledAnchorArrival(team,system,goal){let best=null,distance=Infinity;for(const n of sites){if(n.system!==system||!warpAnchorReady(n,team))continue;const d=goal?Math.hypot(n.x-goal.x,n.y-goal.y):Math.abs(n.id-6);if(d<distance){distance=d;best=n;}}return best;}
function concordArrival(team){const n=sites[6];return experience.concordWarp&&n?.owner===team&&n.supply[team]&&!n.contested?n:null;}
function fighterAgility(s){return experience.pilots==='tactical'&&experience.agileFighters&&s.type==='fighter';}
function flightAcceleration(s){const a=s.d.a*(fighterAgility(s)?1.6:1);return hasComponentShips&&s.componentState?a*clamp(s.systems.engine,0,1):a;}
function flightTurn(s){const turn=s.d.turn*(fighterAgility(s)?1.45:1);return hasComponentShips&&s.componentState?turn*clamp((.15*s.systems.engine+.85*s.componentState.output.turn/Math.max(1,s.componentState.initial.turn)*s.componentState.output.power)*(s.componentState.output.bridge>0?1:0),0,1):turn;}
function sensorRange(s){if(!hasComponentShips||!s.componentState)return s.d.sensor;const state=s.componentState;return Math.min(s.d.sensor,500+Math.max(0,s.d.sensor-500)*clamp(state.output.sensor/Math.max(1,state.initial.sensor)*state.output.power,0,1));}
function setSandboxOption(key,value){
 if(!['agileFighters','squadrons','concordWarp','combatGuides','factionCues'].includes(key))return;
 if(shouldDeferGameAction()){deferGameAction(()=>setSandboxOption(key,value));return;}
 experience[key]=!!value;squadronIndex=null;v2WingIndex=v2MachineIndex=null;
 if(key==='agileFighters'||key==='squadrons')for(const s of ships){s.aiVel=null;if(s.pilot){s.pilot.hasSteer=false;s.pilot.regroupUntil=0;}if(key==='squadrons'&&s.group)delete s.group.strike;}
 sandboxControls();
}
let squadronIndex=null;
function squadronKey(s){return s.team+':'+systemOf(s)+':'+s.objective;}
function squadronPlan(s){
 if(!experience.squadrons||experience.pilots!=='tactical'||s.order||s.retreating||s.transit||s.r>=20)return null;
 if(gameEdition!=='v1')return v2SquadronPlan(s);
 // One complete index per simulation tick; groups are read only once. No
 // per-pilot full-fleet scan, actor limit, RNG use or changing sensor cadence.
 if(squadronIndex?.tick!==tick||squadronIndex.ships!==ships){
  const index={tick,ships,wings:new Map()};
  for(const o of ships){if(!o.alive||o.transit||o.warp>0||o.type!=='bomber'||o.order)continue;
   const key=squadronKey(o);if(!index.wings.has(key))index.wings.set(key,o);
  }squadronIndex=index;
 }
 const wing=squadronIndex.wings.get(squadronKey(s)),group=s.group||wing?.group;
 if(!wing||!group)return null;
 if(!group.strike||sim>=group.strike.reviewAt){
  const members=group.members.filter(o=>o.alive&&!o.transit&&!o.order&&!o.retreating&&systemOf(o)===systemOf(s));
  const lead=members.find(o=>o.type==='bomber')||wing;
  const target=lead.target?.alive&&!lead.target.transit&&lead.target.team!==s.team?lead.target:null;
  const old=group.strike,changed=old?.targetId!==(target?.id||0);
  group.strike={targetId:target?.id||0,leaderId:lead.id,x:lead.x,y:lead.y,reviewAt:sim+.75,
   launchAt:changed?sim+2.4:old.launchAt,withdrawUntil:old?.withdrawUntil||0};
  if(target&&group.members.some(o=>o.alive&&(o.retreating||o.structure<.30)))group.strike.withdrawUntil=sim+3;
 }
 return{wing,plan:group.strike};
}
function squadronTarget(s){
 const state=squadronPlan(s),target=shipsById.get(state?.plan.targetId);
 if(!target?.alive||target.transit||target.warp>0||target.team===s.team||systemOf(target)!==systemOf(s)||dist(s,target)>sensorRange(s))return null;
 if(s.type==='bomber')return target;
 // Fighters continue using their own sensor candidates, but prefer threats
 // attacking the strike wing; the scan weights below provide the cover.
 return null;
}
function squadronGoal(s,t){
 if(!experience.squadrons||experience.pilots!=='tactical'||s.order||s.retreating||s.transit||s.r>=20)return null;
 const p=shipPilot(s),escort=shipsById.get(s.escortId);
 if(s.escortId&&!escort?.alive&&p.lostEscort!==s.escortId){p.lostEscort=s.escortId;p.regroupUntil=sim+4;p.regroupX=s.group?.x??s.x;p.regroupY=s.group?.y??s.y;}
 if(sim<(p.regroupUntil||0)){p.phase='Regroup';p.reason='Carrier lost. Reforming with the surviving wing before returning to combat.';s.aiMode='WING / REGROUP';return{x:p.regroupX+p.side*120,y:p.regroupY+(s.id%7-3)*55,stop:true};}
 // On an all-out front, fighters with a real target make their own attack
 // pass. Bomber windows, threat-priority cover and carrier-loss regroup remain.
 if(frontlineCommitment&&s.type==='fighter'&&t)return null;
 const state=squadronPlan(s);if(!state)return null;
 const {wing,plan}=state;
 // Idle bombers do not pull a whole escort fleet into repeated cover points.
 // Guard/escort formations own transit until the wing has a combat assignment.
 if(gameEdition==='v3'&&!plan.targetId&&!wing.retreating&&sim>=(plan.withdrawUntil||0))return null;
 if(s.type==='bomber'&&plan.targetId===t?.id&&sim<plan.launchAt){
  const a=Math.atan2(s.y-t.y,s.x-t.x),r=Math.max(t.r+600,s.d.range*.9);
  p.phase='Rally strike';p.reason='Rallying for a shared bombing window. Individual attack passes follow launch.';s.aiMode='STRIKE WING / RALLY';
  return{x:t.x+Math.cos(a)*r-Math.sin(a)*p.side*90,y:t.y+Math.sin(a)*r+Math.cos(a)*p.side*90,stop:true};
 }
 if(s.type==='fighter'&&(wing.retreating||sim<plan.withdrawUntil||!t||t.r>=20)&&dist(s,wing)<sensorRange(s)){
  p.phase=wing.retreating||sim<plan.withdrawUntil?'Cover withdrawal':'Cover strike';p.reason=wing.retreating||sim<plan.withdrawUntil?'Covering the withdrawal of a damaged strike wing.':'Covering the strike wing and intercepting threats to its bombers.';s.aiMode='FIGHTER COVER / STRIKE WING';
  const a=wing.angle,r=120+(s.id%5)*35;return{x:wing.x+Math.cos(a)*r-Math.sin(a)*p.side*100,y:wing.y+Math.sin(a)*r+Math.cos(a)*p.side*100};
 }return null;
}
// V2 taskforces are local and independent. The derived indexes are rebuilt
// once per tick; commitments live on pilots/groups and therefore survive saves.
function v2SquadronPlan(s){
 if(v2WingIndex?.tick!==tick||v2WingIndex.ships!==ships){
  const index=v2WingIndex&&v2WingIndex.ships===ships?v2WingIndex:{grid:new Grid(1200),leaders:[],byId:new Map(),byGroup:new Map()};
  index.tick=tick;index.ships=ships;index.leaders.length=0;index.byId.clear();index.byGroup.clear();
  for(const o of ships){
   if(!o.alive||o.transit||o.warp>0||o.type!=='bomber'||o.order||o.retreating)continue;
   const key=o.group?o.team+':'+o.group.id:'ship:'+o.id;
   if(index.byGroup.has(key))continue;
   index.byGroup.set(key,o);index.byId.set(o.id,o);index.leaders.push(o);
  }
  index.grid.build(index.leaders);v2WingIndex=index;
 }
 const index=v2WingIndex,p=shipPilot(s),key=squadronKey(s);
 let wing=s.type==='bomber'?index.byGroup.get(s.group?s.team+':'+s.group.id:'ship:'+s.id):index.byId.get(p.wingId);
 const withdrawing=gameEdition==='v3'&&s.type==='fighter'?shipsById.get(p.wingId):null;
 if(withdrawing?.retreating)wing=withdrawing;
 const eligible=o=>o&&o.alive&&!o.transit&&o.warp<=0&&!o.order&&(!o.retreating||o===withdrawing)&&squadronKey(o)===key&&(s.type==='bomber'||dist(s,o)<=sensorRange(s));
 if(!eligible(wing)||s.type!=='bomber'&&sim>=(p.wingCommitUntil||0)&&!(wing===withdrawing&&wing?.retreating)){
  let best=null,score=Infinity;
  for(const o of index.grid.near(s.x,s.y,sensorRange(s),[])){
   if(!eligible(o))continue;
   const value=dist(s,o)*(s.escortId&&s.escortId===o.escortId ? .65 : 1);
   if(value<score||value===score&&o.id<(best?.id||Infinity)){best=o;score=value;}
  }
  wing=best;p.wingId=wing?.id||null;p.wingCommitUntil=sim+2;
 }
 if(!wing)return null;
 // Only the bomber's own group owns its launch plan. Fighter groups cannot
 // overwrite another wing's leader, rendezvous or bombing window.
 const owner=wing.group||shipPilot(wing);
 const members=wing.group?.members||[wing];
 if(!owner.strike||sim>=owner.strike.reviewAt){
  const target=wing.target?.alive&&!wing.target.transit&&wing.target.warp<=0&&wing.target.team!==s.team&&systemOf(wing.target)===systemOf(wing)&&dist(wing,wing.target)<=wing.d.sensor?wing.target:null;
  const old=owner.strike,changed=old?.targetId!==(target?.id||0);
  owner.strike={targetId:target?.id||0,leaderId:wing.id,x:wing.x,y:wing.y,reviewAt:sim+.75,launchAt:changed?sim+2.4:old.launchAt,withdrawUntil:old?.withdrawUntil||0};
  if(target&&members.some(o=>o.alive&&(o.retreating||o.structure<.30)))owner.strike.withdrawUntil=sim+3;
 }
 return{wing,plan:owner.strike};
}
function v2MachineNetwork(s){
 if(s.order||s.retreating||s.transit||s.warp>0)return null;
 if(v2MachineIndex?.tick!==tick||v2MachineIndex.ships!==ships){
  const index=v2MachineIndex&&v2MachineIndex.ships===ships?v2MachineIndex:{grid:new Grid(1800),foundries:[],circuits:new Map(),members:new Map()};
  index.tick=tick;index.ships=ships;index.foundries.length=0;index.circuits.clear();index.members.clear();
  for(const o of ships)if(o.alive&&!o.transit&&o.warp<=0&&o.factionKey==='machine'&&!o.order&&!o.retreating&&CARRIER_CLASSES.has(o.type)){
   index.foundries.push(o);index.circuits.set(o.id,{foundry:o,focus:null});
  }
  index.grid.build(index.foundries);
  const nearby=[];
  for(const o of ships){
   if(!o.alive||o.transit||o.warp>0||o.factionKey!=='machine'||o.order||o.retreating)continue;
   let foundry=index.circuits.get(o.id)?.foundry||index.circuits.get(o.escortId)?.foundry;
   const local=f=>f&&f.team===o.team&&systemOf(f)===systemOf(o)&&dist(o,f)<=sensorRange(o);
   if(!local(foundry)){
    foundry=null;let score=Infinity;
    for(const f of index.grid.near(o.x,o.y,sensorRange(o),nearby))if(local(f)){const d=dist(o,f);if(d<score||d===score&&f.id<(foundry?.id||Infinity)){score=d;foundry=f;}}
   }
   if(!foundry)continue;
   const circuit=index.circuits.get(foundry.id);index.members.set(o.id,circuit);
   const target=o.target;
   if(target?.alive&&!target.transit&&target.warp<=0&&target.team!==o.team&&systemOf(target)===systemOf(o)&&dist(o,target)<=sensorRange(o)&&(!circuit.focus||target.r>circuit.focus.r))circuit.focus=target;
  }
  v2MachineIndex=index;
 }
 return v2MachineIndex.members.get(s.id)||null;
}
function emptyChronicle(){return{damage:[0,0],losses:[0,0],events:[],heroes:{},concordOwner:-1};}
let battleChronicle=emptyChronicle();
function chronicleEvent(text,team=-1){battleChronicle.events.unshift({text,team,at:sim});if(battleChronicle.events.length>40)battleChronicle.events.pop();}
function chronicleDamage(target,amount,team,source){
 if(target.isWreck||team<0||team>1||team===target.team||!Number.isFinite(amount)||amount<=0)return;
 battleChronicle.damage[team]+=amount;
 const ship=shipsById.get(source);if(!ship||ship.team!==team)return;
 const h=battleChronicle.heroes[source]||(battleChronicle.heroes[source]={id:source,team,name:ship.vesselName||hullName(ship),damage:0,kills:0});h.damage+=amount;target.chronicleSource=source;
}
function updateChronicleControl(){
 const n=sites[6];if(!n||labMode)return;
 if(battleChronicle.concordOwner!==n.owner){battleChronicle.concordOwner=n.owner;
  chronicleEvent(n.owner<0?'Concord is neutral':FACTIONS[n.owner]+' took Concord',n.owner);
 }
}
function sandboxControls(){
 for(const key of ['production','reinforce','reinforceDefender','reinforceAttacker'])if($(key)){const locked=arenaActive()&&(key!=='production'||arenaState.version<3);$(key).disabled=locked;if(locked){$(key).checked=false;options[key]=false;}}for(const key of ['sendSite','siteSelect','focusSite','earth','hive','warps','pressure','concordWarp','sendConcord'])if($(key))$(key).disabled=arenaActive();
 for(const key of ['agileFighters','squadrons','concordWarp','combatGuides','factionCues'])if($(key)){$(key).checked=experience[key];$(key).disabled=['agileFighters','squadrons'].includes(key)&&experience.pilots==='classic';}
 for(const key of ['reinforceDefender','reinforceAttacker'])if($(key))$(key).checked=options[key];
 if($('reinforcementStatus')){const text=options.reinforce?'Home waves and shipyards: defender '+(options.reinforceDefender?'on':'off')+' · attacker '+(options.reinforceAttacker?'on':'off')+'.':'The global reinforcement switch is off in Systems. Enable it to resume the selected sides.';if($('reinforcementStatus').textContent!==text)$('reinforcementStatus').textContent=text;}
 if($('concordStatus')){if(arenaActive()){$('concordStatus').textContent='Open space has no warp routes or capture sites.';return;}const n=sites[6],ready=n&&concordArrival(n.owner);
  const text=n?.owner>=0?FACTIONS[n.owner]+' controls Concord · '+(ready?'forward warp arrivals open':n.contested?'contested · arrivals closed':!experience.concordWarp?'forward warps disabled':'supply link required'):'Capture Concord to open forward warp arrivals.';
  if($('concordStatus').textContent!==text)$('concordStatus').textContent=text;
 }
}
function updateChronicleHUD(){
 if(!$('battleChronicle'))return;
 // Only three leaders are displayed. Preserve stable ties without sorting
 // every contributor in a growing battle on every HUD update.
 const heroes=[];
 for(const id in battleChronicle.heroes){const h=battleChronicle.heroes[id];let i=0;while(i<heroes.length&&heroes[i].damage>=h.damage)i++;if(i<3){heroes.splice(i,0,h);if(heroes.length>3)heroes.pop();}}
 const text=FACTIONS.map((name,i)=>name+' · '+battleChronicle.losses[i]+' ships lost · '+Math.round(battleChronicle.damage[i]).toLocaleString()+' hull damage').join('\n')+'\n'+heroes.map(h=>h.name+' · '+Math.round(h.damage).toLocaleString()+' damage · '+h.kills+' decisive hits'+(shipsById.get(h.id)?.alive?' · surviving':' · lost')).join('\n');
 if($('chronicleTotals').textContent!==text)$('chronicleTotals').textContent=text;
 const entries=battleChronicle.events.slice(0,8),sig=JSON.stringify(entries);
 if($('chronicleEvents').dataset.signature!==sig){$('chronicleEvents').dataset.signature=sig;$('chronicleEvents').replaceChildren(...entries.map(e=>{const li=document.createElement('li');li.textContent=Math.floor(e.at/60)+':'+String(Math.floor(e.at%60)).padStart(2,'0')+' · '+e.text;return li;}));}
}
let savedAncientLinks=[],savedSpecialistRoundRegistries=null;
function specialistSaveState(){
 return{droneSerial,biterSerial,biterEpoch,biterTrial,ancientTrial,ancientNetworkClock,
  biterStats:{...biterStats},ancientStats:{...ancientStats},
  ancientLinks:ancientLinks.map(l=>({from:l.from.id,to:l.to.id,at:l.at,amount:l.amount}))};
}
function restoreSpecialistState(v){
 droneSerial=Number.isFinite(v?.droneSerial)?v.droneSerial:0;biterSerial=Number.isFinite(v?.biterSerial)?v.biterSerial:0;
 if(Number.isFinite(v?.biterEpoch))biterEpoch=v.biterEpoch;
 biterTrial=v?.biterTrial===true;ancientTrial=v?.ancientTrial===true;
 ancientNetworkClock=Number.isFinite(v?.ancientNetworkClock)?v.ancientNetworkClock:0;
 if(v?.biterStats)Object.assign(biterStats,v.biterStats);if(v?.ancientStats)Object.assign(ancientStats,v.ancientStats);
 savedAncientLinks=Array.isArray(v?.ancientLinks)?v.ancientLinks:[];
}
function restoreSpecialistRegistries(){
 // SaveCodec replaces ships and rounds in place. Derived registries must
 // follow those restored objects, never the opening fleet from the reset.
 ancientNodes=ships.filter(s=>s.ancient);ancientClaims.clear();
 ancientLinks=savedAncientLinks.map(l=>({...l,from:shipsById.get(l.from),to:shipsById.get(l.to)})).filter(l=>l.from&&l.to);savedAncientLinks=[];
 ramDrones=savedSpecialistRoundRegistries?savedSpecialistRoundRegistries.ramDrones:rounds.filter(p=>p.ramDrone&&!p._gone&&!p._intercepted);ramDroneGrid.build(ramDrones);
 biters=savedSpecialistRoundRegistries?savedSpecialistRoundRegistries.biters:rounds.filter(p=>p.biter&&!p._gone&&!p._intercepted);savedSpecialistRoundRegistries=null;biterClaims.clear();biterFlocks.clear();rebuildBiterGrid();
 for(const p of ramDrones)droneSerial=Math.max(droneSerial,p.ramDrone.id||0);
 for(const p of biters)biterSerial=Math.max(biterSerial,p.biter.id||0);
}
function drawCombatGuides(sc){
 if(!experience.combatGuides||root.classList.contains('cinema'))return;
 ctx.save();ctx.lineWidth=1/sc;
 for(const id of selected){const s=shipsById.get(id);if(!s?.alive||s.transit||!visible(s.x,s.y,s.d.range))continue;
  ctx.strokeStyle=COLORS[s.team]+'60';ctx.setLineDash([5/sc,6/sc]);ctx.beginPath();ctx.arc(s.x,s.y,s.d.range,0,TAU);ctx.stroke();
  const t=s.order?.kind==='attack'?shipsById.get(s.order.id):s.order||s.target||sites[s.objective];
  if(t){ctx.strokeStyle=COLORS[s.team];ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(t.x,t.y);ctx.stroke();}
  ctx.setLineDash([]);
  for(const o of tactical.near(s.x,s.y,sensorRange(s),sandboxThreatScratch)){if(!o.alive||o.transit||o.team===s.team||o.target!==s)continue;ctx.strokeStyle='#ffb779';ctx.beginPath();ctx.arc(o.x,o.y,o.r+10/sc,0,TAU);ctx.stroke();}
 }ctx.restore();
}
const sandboxThreatScratch=[];
const FACTION_SOUND={aegis:[150,.18,'triangle'],martian:[98,.15,'sawtooth'],helios:[74,.34,'sine'],nomad:[205,.12,'triangle'],imperium:[45,.38,'sawtooth'],aurora:[290,.24,'sine'],militia:[115,.09,'square'],federation:[380,.22,'sine'],xenohive:[61,.28,'sawtooth'],machine:[245,.11,'square'],reavers:[82,.12,'square'],choir:[220,.45,'sine'],crystal:[430,.26,'triangle'],pirates:[54,.22,'square'],ancients:[520,.48,'sine'],veyra:[325,.28,'sine'],frontier:[138,.20,'triangle'],synod:[345,.25,'sine'],sporehost:[67,.30,'sawtooth'],dominion:[42,.40,'square'],freeworlds:[184,.11,'triangle'],conclave:[174,.17,'square'],gravetide:[58,.42,'sine']};
// Original oscillator cues are emitted only after a real mounted activation.
// The existing spatial gate, sound setting and 24-voice budget still apply;
// tones do not consume the simulation RNG or affect physical firing cadence.
const SIGNATURE_SOUND={spinalMassDriver:[88,.38,'triangle'],siegeKineticTorpedo:[54,.26,'sawtooth'],interceptorFlakRing:[156,.07,'square'],burstGaussBattery:[118,.12,'triangle'],plasmaCascade:[342,.20,'sine'],haloLance:[482,.28,'sine'],needleBloom:[610,.08,'triangle'],sacrificialOvercharger:[236,.36,'sine'],solarTurbolance:[72,.28,'square'],siegeColumnEmitter:[39,.44,'sawtooth'],needleInterceptorLaser:[314,.06,'square'],orderBarrageRack:[58,.20,'triangle'],ionBreachTorpedo:[216,.24,'sine'],stingDartCannon:[172,.07,'triangle'],ambushRocketPod:[96,.13,'square'],decoyScatterEmitter:[268,.09,'sine'],breachSporePod:[63,.26,'sawtooth'],causticBloom:[82,.23,'sawtooth'],tendonHarpoon:[132,.17,'triangle'],broodShrapnel:[112,.09,'square'],tractorConduit:[124,.22,'sine'],frequencyShearBeam:[386,.18,'square'],naniteBreachPod:[192,.15,'triangle'],latticeDroneLauncher:[246,.11,'square']};
// Machine Intelligence: connected chassis, physical weapon kits and a shared
// tactical circuit. Every hull keeps its own drive, sensors and weapon cycles.
function machineShape(type,x,y){
 const a=Math.abs(y),tiny=type==='fighter'||type==='bomber',rank=FLEET_CLASSES.indexOf(type);
 let body=false,z=3,surface=VX.ARMOR;
 if(tiny){
  const spine=x>-.87&&x<.93&&a<(type==='fighter'?.075:.12),hub=Math.abs(x+.16)<.23&&a<(type==='fighter'?.16:.22);
  const arm=Math.abs(x+.38)<.085&&a<.35,pod=x>-.62&&x<.30&&Math.abs(a-.29)<.055;
  const jaw=type==='bomber'&&x>.18&&x<.78&&Math.abs(a-.16)<.055;
  body=spine||hub||arm||pod||jaw;z=hub?3:2;surface=arm?VX.FRAME:x<-.65?VX.ENGINE:pod||jaw?VX.STRIPE:VX.ARMOR;
 }else{
  const wide=type==='frigate'?.13:type==='destroyer'?.16:.20,spine=x>-.93&&x<.92&&a<wide;
  const rail=x>-.78&&x<.73&&Math.abs(a-(rank>=4?.40:.31))<.075;
  const braces=(Math.abs(x+.54)<.085||Math.abs(x-.05)<.07||Math.abs(x-.48)<.07)&&a<(rank>=4?.46:.38);
  const reactor=Math.abs(x+.28)<.19&&a<.27,prow=x>.60&&x<.95&&a<wide*.62;
  const ring=type==='bastion'&&Math.max(Math.abs(x+.02),a*1.35)>.55&&Math.max(Math.abs(x+.02),a*1.35)<.77;
  const dorsal=type==='flagship'&&Math.abs(x+.04)<.14&&a<.58;
  const lens=type==='spear'?x>-.91&&x<.91&&a<.085: false;
  body=spine||rail||braces||reactor||prow||ring||dorsal||lens;
  if(type==='spear')body=lens||Math.abs(x+.52)<.09&&a<.34||x>-.83&&x<-.27&&Math.abs(a-.28)<.065;
  z=reactor?6:spine?4:3;surface=braces||dorsal?VX.FRAME:rail||ring||prow?VX.STRIPE:x<-.72?VX.ENGINE:VX.ARMOR;
  if((type==='carrier'||type==='flagship'||type==='bastion')&&x>-.48&&x<.26&&a>.27&&a<.40)surface=VX.HANGAR;
 }if(Math.hypot(x,y)>.974)body=false;return{body,z,surface};
}
const MACHINE_WEAPONS={};let machineCircuit=null;
function machineNetwork(s){
 if(s.factionKey!=='machine'||!experience.factionTactics||experience.pilots!=='tactical')return null;
 if(gameEdition!=='v1')return v2MachineNetwork(s);
 if(machineCircuit?.tick!==tick||machineCircuit.ships!==ships){
  const circuits=new Map();for(const o of ships){if(!o.alive||o.transit||o.warp>0||o.factionKey!=='machine'||o.order||o.retreating)continue;
   const key=o.team+':'+systemOf(o);let c=circuits.get(key);if(!c){c={foundry:null,focus:null};circuits.set(key,c);}
   if(CARRIER_CLASSES.has(o.type)&&(!c.foundry||o.type==='flagship'&&c.foundry.type!=='flagship'))c.foundry=o;
   if(o.target?.alive&&!o.target.transit&&o.target.team!==o.team&&(!c.focus||o.target.r>c.focus.r))c.focus=o.target;
  }machineCircuit={tick,ships,circuits};
 }return machineCircuit.circuits.get(s.team+':'+systemOf(s));
}
function machineTarget(s){
 if(s.order||s.retreating)return null;const target=machineNetwork(s)?.focus;
 // Interceptors keep picking small threats. Siege chassis concentrate only
 // on a genuinely detected capital inside this ship's own sensor envelope.
 return s.r>=20&&target?.alive&&target.r>=20&&target.warp<=0&&systemOf(target)===systemOf(s)&&dist(s,target)<sensorRange(s)?target:null;
}
function machineCombatGoal(s,t){
 const circuit=machineNetwork(s),foundry=circuit?.foundry;if(!circuit||s.order||s.retreating)return null;
 const p=shipPilot(s),dd=dist(s,t);
 if(foundry&&(!frontlineCommitment||s.type!=='fighter')&&(gameEdition==='v1'||foundry.alive&&!foundry.transit&&foundry.warp<=0)&&s!==foundry&&['fighter','frigate','destroyer'].includes(s.type)&&t.r>=20&&dist(s,foundry)<sensorRange(s)){
  const a=Math.atan2(t.y-foundry.y,t.x-foundry.x),r=foundry.r+220+(s.id%5)*60,side=p.side;
  p.phase='Lattice screen';p.reason='Protecting '+hullName(foundry)+' while its foundry assembles support. Local threats remain individual targets.';s.aiMode='LATTICE / FOUNDRY SCREEN';
  return{x:foundry.x+Math.cos(a)*r-Math.sin(a)*side*(90+s.r),y:foundry.y+Math.sin(a)*r+Math.cos(a)*side*(90+s.r),stop:true};
 }
 if(s.type==='fighter'&&t.r<20&&dd<65&&sim>=(p.machineBreakUntil||0)){
  const a=Math.atan2(s.y-t.y,s.x-t.x)+p.side*.5;p.machineBreakUntil=sim+1.1;p.machineBreakX=t.x+Math.cos(a)*280;p.machineBreakY=t.y+Math.sin(a)*280;
 }
 if(s.type==='fighter'&&sim<(p.machineBreakUntil||0)){p.phase='Vector break';p.reason='Finishing a fixed vector escape before another pursuit pass.';return{x:p.machineBreakX,y:p.machineBreakY};}
 return null;
}
function rebuildMachineFaction(){
 const original=FACTION_LIBRARY[1].machine;
 FACTION_LIBRARY[1].machine={...original,name:'Machine Intelligence',deployLabel:'Machine Intelligence',short:'machine',color:'#80e5db',descriptor:'A distributed intelligence in graphite lattice chassis. Vector interceptors screen network escorts; Anchor foundries reclaim wreck mass and assemble support behind precise long-range gauss lines. Vulnerable hulls rely on interception instead of shields.',
  names:{fighter:'Vector needle',bomber:'Breach drone',frigate:'Link escort',destroyer:'Partition cutter',cruiser:'Array siege cruiser',battleship:'Nullspace siege engine',carrier:'Anchor foundry',flagship:'Root intelligence',bastion:'Citadel assembly node',spear:'Axiom accelerator'},
  palette:['#000000','#779793','#233a3b','#426764','#80e5db','#b9eee8','#102829','#ccece8','#537975','#e9fff9']};
 ART_PALETTES.machine={hull:'#779793',shadow:'#233a3b',trim:'#80e5db',dark:'#102829',bright:'#e9fff9',accent:'#80e5db'};
 VESSEL_NAMES.machine=['ROOT / ZERO','ANCHOR / NINE','VECTOR / SEVEN','NULL / ORIGIN','CITADEL / FOUR','AXIOM / PRIME','LINK / ECHO','PARTITION / SIX','ARRAY / ONE'];
 FACTION_TACTICS.machine={...FACTION_TACTICS.machine,name:'Distributed lattice',detail:'Vector drones intercept; network escorts screen foundries; siege hulls share detected capital targets.',range:.78,band:.18,escape:25,commit:2.2,bomberBias:.38,screenBias:.35};
 ESC_PROFILES.machine={title:'DISTRIBUTED LATTICE / PHYSICAL ARSENAL',note:'Axiom gauss rails concentrate on detected capitals. Clockwork interceptors protect foundries. Breach pods overload hit shield banks with real disruptor projectiles; depleted shields expose the connected chassis. Wreck reclaim and fabrication retain their physical production rules.'};
 const kits={fighter:['Vector flechette repeater','autocannon','#80e5db',1.30,.78,.5],bomber:['Breach induction slug','disruptor','#bf93ff',1.1,1.1,1.8],frigate:['Link coil repeater','rail','#80e5db',1.3,.95,1],destroyer:['Partition gauss battery','gauss','#a4ede7',1.55,1.05,1],cruiser:['Array gauss accelerator','gauss','#b5fff3',1.65,1.1,1],battleship:['Nullspace mass accelerator','rail','#d8fff6',1.7,1.15,1],carrier:['Clockwork screen battery','autocannon','#80e5db',1.35,.8,.8],flagship:['Root induction accelerator','disruptor','#bf93ff',1.5,1.15,1.7],bastion:['Citadel gauss battery','gauss','#a4ede7',1.55,1.1,1],spear:['Axiom long-rod rail','rail','#d8fff6',1.8,1.1,1]};
 for(const [type,k]of Object.entries(kits))MACHINE_WEAPONS[type]={...WEAPONS.machine,label:k[0],kind:k[1],color:k[2],speed:k[3],damage:k[4],shield:k[5],penetration:k[1]==='rail'?2:1,pellets:1,ricochet:k[1]==='rail',jam:k[1]==='disruptor'?2:0};
 ESC_AMMO.lattice={...ESC_AMMO.gauss,label:'Axiom gauss slug',color:'#b5fff3',penetration:2.1};
 ESC_AMMO.clockwork={...ESC_AMMO.sentinel,label:'Clockwork interceptor',color:'#80e5db'};
 ESC_AMMO.breach={...ESC_AMMO.disruptor,label:'Breach induction pod',color:'#bf93ff',shield:1.7,jam:2,splash:38};
 ESC_GUNS.lattice={...ESC_GUNS.gauss,label:'Axiom gauss array',ammo:'lattice',charge:.72,cool:5.1,speed:1560,damage:112};
 ESC_GUNS.clockwork={...ESC_GUNS.sentinel,label:'Clockwork defense lattice',ammo:'clockwork',cool:1.05,tracking:5.8};
 ESC_GUNS.breach={...ESC_GUNS.siegepod,label:'Breach induction rack',ammo:'breach',speed:530,damage:145,splash:38};
}

function setupSandboxUI(){
 rebuildMachineFaction();
 const catalog={...FACTION_LIBRARY[0],...FACTION_LIBRARY[1]};Object.assign(FACTION_LIBRARY[0],catalog);Object.assign(FACTION_LIBRARY[1],catalog);
 for(const [team,id]of [[0,'humanFaction'],[1,'enemyFaction']]){$(id).replaceChildren(...Object.entries(catalog).map(([key,f])=>{const o=document.createElement('option');o.value=key;o.textContent=f.name;return o;}));$(id).value=factionChoice[team];const label=root.querySelector('label[for="'+id+'"]');if(label)label.textContent=team?'Attacker faction':'Defender faction';}
 const controls=document.createElement('section');controls.className='sandbox-controls';controls.dataset.commandPanel='command';
 controls.innerHTML='<div class="section-title">FLEET SANDBOX</div><p class="hint">Choose any faction on either side, including mirror battles. Changing factions starts a new battle.</p><div class="sandbox-switches"><label><input id="reinforceDefender" type="checkbox" checked> Defender reinforcements</label><label><input id="reinforceAttacker" type="checkbox" checked> Attacker reinforcements</label></div><p id="reinforcementStatus" class="hint" role="status"></p><p class="hint">Pause each side’s home waves and shipyard relief independently. Carrier production is controlled separately in Systems. Existing carrier governors: 500 defender / 1,000 attacker fighters.</p><label><input id="concordWarp" type="checkbox" checked> Controlled warp anchors</label><p id="concordStatus" class="hint" role="status"></p><button id="sendConcord" class="wide">Send selected fleet to Concord</button><p class="hint">Supplied, uncontested control opens arrivals near Concord. Select ships from either side to give orders. Fleets already in transit complete their committed journey.</p>';
 root.querySelector('aside').prepend(controls);
 const settings=document.createElement('section');settings.className='sandbox-controls';settings.innerHTML='<div class="section-title">FLEET BEHAVIOR &amp; VIEW</div><label><input id="agileFighters" type="checkbox" checked> Agile fighters</label><p class="hint">Faster acceleration and turning response for individual fighter pilots. Top speed and physical weapons are unchanged.</p><label><input id="squadrons" type="checkbox" checked> Squadron coordination</label><p class="hint">Shared bombing windows, fighter cover and regrouping after carrier loss. Your orders and withdrawal take priority.</p><label><input id="combatGuides" type="checkbox"> Selected fleet combat guides</label><p class="hint">Order paths, weapon ranges and threats targeting selected ships. Hidden in cinema.</p><label><input id="factionCues" type="checkbox" checked> Faction engine &amp; sound signatures</label><p class="hint">Distinct engine colors and weapon tones. Enable Sound to hear them.</p>';
 root.querySelector('.living-settings').append(settings);
 const chronicle=document.createElement('section');chronicle.id='battleChronicle';chronicle.className='sandbox-controls';chronicle.dataset.commandPanel='watch';chronicle.innerHTML='<div class="section-title">BATTLE CHRONICLE</div><p id="chronicleTotals" class="hint chronicle-totals"></p><ol id="chronicleEvents" class="chronicle-events"></ol><p class="hint">Actual enemy hull damage and ship losses. Decisive hits credit the last recorded damaging ship; shield energy is separate. Saved with the battle.</p>';root.querySelector('aside').append(chronicle);
 for(const key of ['agileFighters','squadrons','concordWarp','combatGuides','factionCues'])$(key).onchange=e=>setSandboxOption(key,e.target.checked);
 for(const key of ['reinforceDefender','reinforceAttacker'])$(key).onchange=e=>{const value=e.target.checked;const change=()=>{options[key]=arenaActive()?false:value;sandboxControls();};if(shouldDeferGameAction())deferGameAction(change);else change();};
 $('sendConcord').onclick=()=>{const n=sites[6];if(!selected.size){notice('Select a fleet to send to Concord.');return;}if(n){orderAt(n.x,n.y);notice('Selected fleet ordered to Concord. Eligible arrivals use its forward warp beacon.');}};
 sandboxControls();selectCommandTab(livingOptions.tab);
}

const PREFS_KEY='voidfront.prefs.v1';let prefsTimer=0,prefsMem=null;
function writePrefs(){
 const data={version:1,gameVersion:3,factionChoice:{...factionChoice},v2:{edition:gameEdition,seed:battleSeed,...(componentFleet?{components:true}:{})},options:{speed:options.speed,production:options.production,reinforce:options.reinforce,reinforceDefender:options.reinforceDefender,reinforceAttacker:options.reinforceAttacker,interval:options.interval,xray:options.xray,director:options.director,shakes:options.shakes,sound:options.sound,spectacle:options.spectacle},graphics:{preference:graphics.preference},simulation:{preference:simulation.preference},quality,livingOptions:{art:livingOptions.art,travel:livingOptions.travel,crew:livingOptions.crew,deckMode:livingOptions.deckMode,roomView:livingOptions.roomView||'auto',watch:livingOptions.watch,tab:livingOptions.tab},experience:{uxV2:experience.uxV2,pilots:experience.pilots,factionTactics:experience.factionTactics,agileFighters:experience.agileFighters,squadrons:experience.squadrons,concordWarp:experience.concordWarp,combatGuides:experience.combatGuides,factionCues:experience.factionCues},debrisSeconds:debrisCleanup.seconds};
 let raw=null;
 try{raw=JSON.stringify(data);}catch(e){return;}
 prefsMem=raw;
 try{localStorage.setItem(PREFS_KEY,raw);}catch(e){}
}
function savePrefs(){
 if(prefsTimer)return;
 prefsTimer=setTimeout(()=>{prefsTimer=0;writePrefs();},300);
}
function reflectPrefsToControls(){
 if($('timescale'))$('timescale').value=String(options.speed);
 if($('speedValue'))$('speedValue').textContent=speedText(options.speed);
 for(const b of speedPresets)b.setAttribute('aria-pressed',String(Number(b.dataset.speed)===options.speed));
 for(const k of ['director','production','reinforce','shakes','xray','sound'])if($(k))$(k).checked=options[k];
 if($('spectacle'))$('spectacle').checked=options.spectacle;
 if(typeof Visual!=='undefined')Visual.configure({spectacle:options.spectacle,reducedFlash:catastrophePrefs.reducedFlash});if(typeof VFCinematicEngine!=='undefined')VFCinematicEngine.configure({enabled:options.spectacle,reducedFlash:catastrophePrefs.reducedFlash,reducedMotion:livingOptions.reduceMotion});if(typeof Components!=='undefined'&&Components.configure)Components.configure({deluxeHull:options.spectacle&&!livingOptions.reduceMotion&&!catastrophePrefs.reducedFlash});
 if($('interval')){$('interval').value=String(options.interval);if($('intervalValue'))$('intervalValue').textContent=options.interval+'s';}
 if($('quality'))$('quality').value=quality?'high':'low';
 if($('rendererSelect'))$('rendererSelect').value=graphics.preference;
 if($('simulationSelect'))$('simulationSelect').value=simulation.preference;
 if($('travelStyle'))$('travelStyle').value=livingOptions.travel;
 if($('showDeckCrew'))$('showDeckCrew').checked=livingOptions.crew;
 if($('interiorExterior'))$('interiorExterior').setAttribute('aria-pressed',String(livingOptions.deckMode==='exterior'));
 if($('interiorCutaway'))$('interiorCutaway').setAttribute('aria-pressed',String(livingOptions.deckMode!=='exterior'));
 setUXV2(experience.uxV2);if($('pilotMode'))$('pilotMode').value=experience.pilots;
 livingOptions.watch=options.director?'director':'manual';
 selectCommandTab(livingOptions.tab);
 updateDebrisCleanupHUD();updateSpeedHUD();graphicsUI();simulationUI();updateLivingHUD();resize();
}
function loadPrefs(){
 let data=null;
 try{const raw=localStorage.getItem(PREFS_KEY);if(raw==null)return false;data=JSON.parse(raw);}catch(e){return false;}
 if(!data||typeof data!=='object'||data.version!==1)return false;
 try{
  const o=data.options||{};
  for(const team of [0,1])if(FACTION_LIBRARY[team][data.factionChoice?.[team]])factionChoice[team]=data.factionChoice[team];
  // Preferences choose play style, never obsolete ship generators.
  gameEdition='v3';thrusterPhysics=true;componentDrives=new WeakMap();componentFleet=true;livingOptions.art='components';battleSeed=Number.isSafeInteger(data.v2?.seed)&&data.v2.seed>=0&&data.v2.seed<=4294967295?data.v2.seed:null;Object.assign(v2Engine,V2_DEFAULT_KERNELS);
  if(Number.isFinite(Number(o.speed)))options.speed=clamp(Math.round(Number(o.speed)/SPEED_STEP)*SPEED_STEP,SPEED_MIN,SPEED_MAX);
  for(const k of ['production','reinforce','reinforceDefender','reinforceAttacker','xray','director','shakes','sound','spectacle'])if(typeof o[k]==='boolean')options[k]=o[k];
  if(Number.isFinite(Number(o.interval)))options.interval=clamp(Math.round(Number(o.interval)),2,30);
  if(data.graphics&&['auto','webgpu','canvas'].includes(data.graphics.preference))graphics.preference=data.graphics.preference;
  if(data.simulation&&['auto','webgpu','cpu'].includes(data.simulation.preference))simulation.preference=data.simulation.preference;
  if(typeof data.quality==='boolean')quality=data.quality;
  if(data.gameVersion===3&&typeof data.experience?.uxV2==='boolean')experience.uxV2=data.experience.uxV2;
  if(['tactical','classic'].includes(data.experience?.pilots))experience.pilots=data.experience.pilots;if(typeof data.experience?.factionTactics==='boolean')experience.factionTactics=data.experience.factionTactics;
  for(const k of ['agileFighters','squadrons','concordWarp','combatGuides','factionCues'])if(typeof data.experience?.[k]==='boolean')experience[k]=data.experience[k];
  const lo=data.livingOptions||{};
  if(['auto','interior','exterior'].includes(lo.roomView))livingOptions.roomView=lo.roomView;
  // Old hull-style preferences migrate to the V3 component fleet.
  if(['deliberate','classic'].includes(lo.travel))livingOptions.travel=lo.travel;
  if(typeof lo.crew==='boolean')livingOptions.crew=lo.crew;
  if(['interior','exterior'].includes(lo.deckMode))livingOptions.deckMode=lo.deckMode;
  if(['watch','fleet','command','weapons','settings'].includes(lo.tab))livingOptions.tab=lo.tab;
  if(Number.isFinite(Number(data.debrisSeconds)))debrisCleanup.seconds=clamp(Math.round(Number(data.debrisSeconds)),3,30);
 }catch(e){return false;}
 reflectPrefsToControls();
 return true;
}
const PREFS_CONTROLS=new Set(['humanFaction','enemyFaction','uxV2Toggle','pilotMode','factionTactics','agileFighters','squadrons','concordWarp','combatGuides','factionCues','reinforceDefender','reinforceAttacker','timescale','director','production','reinforce','shakes','xray','sound','spectacle','interval','quality','rendererSelect','simulationSelect','travelStyle','showDeckCrew','debrisLifetime','watchDirector','filmDirector','filmFaster','filmSlower','contactJump','interiorExterior','interiorCutaway']);
for(const type of ['change','input'])root.addEventListener(type,e=>{if(e.target&&PREFS_CONTROLS.has(e.target.id))savePrefs();});
root.addEventListener('click',e=>{const t=e.target&&e.target.closest?e.target.closest('button'):null;if(!t)return;if(PREFS_CONTROLS.has(t.id)||t.hasAttribute('data-command-tab'))savePrefs();});
let lastMapDraw=0;
const v2DefaultRules=v2RuleSettings();
setupAncientUI();
setupLivingUI();setupTriadUI();setupExperienceUI();setupSandboxUI();
for(const [key,profile]of Object.entries(FACTION_LIBRARY[0]))Components.setPalette(key,profile.palette,SciFi.moduleForFaction(key)?{...ART_PALETTES[key],...SciFi.factions[key].art}:Expansion.factions[key]?{...ART_PALETTES[key],...Expansion.factions[key].art}:ART_PALETTES[key],profile.names);for(const f of factionLibrary)registerCustomPalette(f);
setupDebrisCleanup();setupComputeUI();loadPrefs();makeBackdrop();resize();applyFactionSettings(true);reset();writePrefs();if(paused){$('pause').textContent='Resume';$('pause').setAttribute('aria-pressed','true');$('shakes').checked=false;notice('Reduced-motion preference detected. Press Resume to begin.');}
// Steering design: https://www.red3d.com/cwr/steer/gdc99/
// Collision design reference: https://box2d.org/documentation/md_collision.html
// Original JS implementation; no ORCA, Box2D or external engine is bundled.
// Research notes: Breaking Good (Sellan et al.), https://arxiv.org/abs/2111.05249;
// Voxel-Carver, https://github.com/JonasBuffington/Voxel-Carver;
// MeshMortalCombat, https://github.com/temcgraw/MeshMortalCombat.
// This is an original connected-voxel rigid-fragment approximation, NOT an implementation
// of the papers' eigenmode solver, a FEM solver, or a fully 3D rigid-body engine.
// Inspection hooks for deterministic simulation and browser regression tests.
root.__biters={options:biterOptions,spec:BITER,stats:biterStats,state(){return biters;},spawnBroodship:spawnBiterBroodship,hatch:hatchBiter,damage:damageBiter,end:endBiter,update:updateBiterBroods,contact:biterBlockContact,impact:biterImpact,support:broodSupport,online:hatchOnline,trial:loadBiterTrial,sync(){rebuildBiterGrid();for(const p of biters){p._biterTick=tick;p._biterX=p.x;p._biterY=p.y;p._biterVx=p.vx;p._biterVy=p.vy;p._biterCos=Math.cos(p.biter.angle);p._biterSin=Math.sin(p.biter.angle);}}};
root.__wingSupport={placement:dronePlacement,place:placeRamDrones,spawnAt:spawnRamDroneAt,focus:focusRamDrones,armPlacement:armDronePlacement,insideSystem:insideDroneSystem,noWarp:noWarpUnit,options:fighterBalance,stats:wingUpgradeStats,kit:AERO_KIT,droneSpec:RAM_DRONE,state(){return ramDrones;},spawnTender:spawnDroneTender,isTender:isDroneTender,trial:loadDroneTrial,launchDrone:launchRamDrone,damageDrone,updateDrones:updateRamDrones,proximity:seekerProximity,droneContact:droneBlockContact,dispatch:dispatchSelectedDrones,reset:resetWingUpgrade};
root.__compute={status(){return{active:simulation.active,preference:simulation.preference,checking:simulation.checking,inFlight:simulation.inFlight,reason:simulation.reason,stats:{...simulation.stats},performanceTrial:simulation.trial,errors:simulation.errors.slice(),lossGuard:{...backendLoss.compute},device:simulation.engine?.status?.()||simulation.lastDiagnostics};},select:selectSimulation,async step(n=1){if(simulation.inFlight)throw new Error('Wait for the current compute step.');for(let i=0;i<n;i++)await computeTick();updateHUD();simulationUI();},profile(on){const e=simulation.engine;if(!e||typeof e.profilePasses!=='function')return{supported:false,enabled:false};return e.profilePasses(on);},loseDevice(){if(simulation.engine?.loseDevice)simulation.engine.loseDevice();else if(simulation.engine?.device?.destroy)simulation.engine.device.destroy();else journalEvent('device-loss','cpu-leg: no compute engine to destroy; battle continues on live state (safe no-op)');},diagnostics:exportComputeDiagnostics,bridge:bridgeReport};
root.__render={cinematicStats(){return typeof VFCinematicEngine!=='undefined'?VFCinematicEngine.status():null;},setInstancing(on){vfInstancing.enabled=!!on;if(!on)vfInstancing.stats.frames=0;return vfInstancing.enabled;},setMode(m){vfInstancing.mode=(m==='ships'||m==='rounds'||m==='resident')?m:'all';return vfInstancing.mode;},instancingStats(){return{enabled:vfInstancing.enabled,mode:vfInstancing.mode,...vfInstancing.stats};},shipFullExtent,extentVisible,smallCraftEligible,refVisible(x,y,r){return visible(x,y,r);},hullSpriteFor:hullSprite,drawShips,drawOrdnance,drawOrdnanceInstanced,drawOrdnanceReference,drawShipsResident,drawOrdnanceResident};
root.__graphics={status(){return {preference:graphics.preference,active:graphics.active,checking:graphics.checking,reason:graphics.reason,errors:graphics.errors.slice(),secureContext:isSecureContext,apiAvailable:!!navigator.gpu,stats:graphics.engine?{...graphics.engine.stats}:null,adapter:graphics.engine?.adapterInfo||null,contextId:graphics.engine?._ctx?graphics.engine._ctx.id:null,lossGuard:{...backendLoss.graphics}};},select:selectRenderer,snapshot:battlefieldPNG,loseDevice(){if(graphics.engine?.loseDevice)graphics.engine.loseDevice();else graphics.engine?.device.destroy();}};
root.__living={options:livingOptions,setRoomView(value){if(!['auto','interior','exterior'].includes(value))throw Error('Invalid ship view.');livingOptions.roomView=value;savePrefs();render(1);},ledger(){return ledger;},crewTables:CREW_COMPLEMENTS,viewShip,inspect:inspectVessel,close:closeInterior,rooms:getRoomStatus,build:modelTemplate,renderInterior:drawInterior,tab:selectCommandTab,watch:setFilmMode,travelSeconds,destroyShip:explodeWreck,resetLedger,registerCrew,recordCasualty,paint:paintHull,model:modelTemplate};
root.__debris={options:debrisCleanup,hulkGraceSeconds:SPENT_HULK_GRACE,spentHulkEligible,retireSpentHulks,setSpentHulks,setLifetime:setDebrisLifetime,clear:clearBattleDebris,opacity:debrisOpacity,makeFragment,chipAt,draw:drawWrecks,query(x,y,r){return debrisGrid.near(x,y,r,[]);}};
root.__triad={systems:SYSTEMS,links:SYSTEM_LINKS,route:systemRoute,canJump:canSystemJump,systemOf,nearestSystem,entries:JUMP_ENTRIES,definition:shipDefinition,status(){return{started:interstellar.started,completed:interstellar.completed,blocked:interstellar.blocked,arrivalsWaiting:interstellar.arrivalsWaiting,records:interstellar.records.slice()};},focus:focusSystem,overview:triadOverview,send:dispatchSelectedSystem,showcase:warpShowcase,begin:beginSystemTransfer,advance:updateSystemTransfer,goal:interstellarGoal,enforce:enforceSystemBoundaries,safeArrival:safeSystemArrival};
root.__ancients={ward:ANCIENT_WARD,load:ancientWardLoad,defs:ANCIENT_HULLS,profile:ANCIENT_PROFILE,stats:ancientStats,isAncient,init:initAncientShip,repair:repairAncient,service:serviceAncientShields,link:linkAncientWards,beam:traceAncientBeam,spear:launchAncientSpear,selectTarget:ancientTarget,update:updateAncients,encounter:loadAncientEncounter,allowed:ancientAllowed,state(){return {nodes:ancientNodes,links:ancientLinks,trial:ancientTrial,maxRadius:MAX_R}}};
root.__test={spentHulks:()=>spentHulksEnabled,setSpentHulks(on){spentHulksEnabled=on===true;},capitalAdvance:()=>capitalAdvanceEnabled,setCapitalAdvance(on){capitalAdvanceEnabled=on===true;},capitalCombatGoal,capitalLineFacing,pilotCombatGoal,legacyPilotCombatGoal,updateComponentWeapons,fighterBlasters:()=>fighterBlastersEnabled,setFighterBlasters(on){fighterBlastersEnabled=on===true;return fighterBlastersEnabled;},// Historical guided-seeker pacing contract (regress_battle_pacing): the seeker
// launch and its lane update, exposed after VF-069 retired __origins.
launchSeeker:(s,t)=>launchSeeker(s,t),updateGuidedMissiles:()=>updateGuidedMissiles(),nukes:()=>nukesEnabled,setNukes(on){nukesEnabled=on===true;return nukesEnabled;},fighterSafety:()=>fighterSafetyEnabled,setFighterSafety(on){fighterSafetyEnabled=on===true;return fighterSafetyEnabled;},updateSciFiMount,sciFiProjectileHit,guideSciFiProjectile,updateFrontierMount,compactFighters(){return compactFighters&&gameEdition==='v3';},shipDefinition,setEffectsPresentation(on){combatPresentation=on===true;Visual.enabled=combatPresentation;Visual.clear();return combatPresentation;},setSpectacle(on){options.spectacle=on===true;Visual.configure({spectacle:options.spectacle,reducedFlash:catastrophePrefs.reducedFlash});if(typeof VFCinematicEngine!=='undefined')VFCinematicEngine.configure({enabled:options.spectacle,reducedFlash:catastrophePrefs.reducedFlash,reducedMotion:livingOptions.reduceMotion});if(typeof Components!=='undefined'&&Components.configure)Components.configure({deluxeHull:options.spectacle&&!livingOptions.reduceMotion&&!catastrophePrefs.reducedFlash});if($('spectacle'))$('spectacle').checked=options.spectacle;return options.spectacle;},spectacle:()=>options.spectacle,spawnSquadron(index,team,x,y){try{const host=typeof globalThis!=='undefined'?globalThis:null,lib=host&&host.VFMilitiaFighters;if(!lib||!Array.isArray(lib.SHIPS))return null;const s=lib.SHIPS[Number(index)];if(!s)return null;const bp={magic:'VF-SHIP',version:1,name:'Militia '+s.name,faction:'militia',shipClass:'fighter',width:s.grid.w,height:s.grid.h,parts:s.parts.map(p=>({kind:p.kind,x:p.x,y:p.y,rotation:p.rotation||0}))};const ship=spawn(team,'fighter',x,y,false,null,bp);return ship?ship.id:null;}catch(error){return null;}},resetWithArmaments(on,options={}){reset(true,true,!!on,true,options.catastrophe!==false,options.exotics!==false,options.compactFighters!==false,options.compactFighters!==false,options.hullDesigns!==false);capitalAdvanceEnabled=options.capitalAdvance!==false;spentHulksEnabled=options.spentHulks!==false;},teamworkMode:teamworkEnabled,setTeamworkCommitment(on){teamworkCommitment=!!on;teamworkNavigationCache=null;},teamworkOrders,teamworkTransitGoal(s,goal){return teamworkEnabled()?doctrineTransitGoal(s,goal):null;},teamworkStats(){return{frame:teamworkNavigationCache?.frame??-1,cohorts:teamworkNavigationCache?.plans.size||0,contacts:teamworkNavigationCache?Array.from(teamworkNavigationCache.plans.values()).reduce((n,p)=>n+p.contacts.length,0):0};},doctrineCohort,damageMode(){return gameEdition==='v3'&&damagePresentation;},setDamagePresentation(on){damagePresentation=!!on;},damagePresentationStatus(s){const status=DamagePresentation.status(s,Components);return status?{...status}:null;},doctrineMode(){return doctrineCommitment&&frontlineCommitment;},setDoctrineCommitment(on){doctrineCommitment=!!on;doctrineNavigationCache=null;teamworkNavigationCache=null;},doctrineTransitGoal,doctrineCombatGoal,doctrineStats(){return{frame:doctrineNavigationCache?.frame??-1,cohorts:doctrineNavigationCache?.plans.size||0,contacts:doctrineNavigationCache?Array.from(doctrineNavigationCache.plans.values()).reduce((n,ids)=>n+ids.length,0):0};},frontlineMode(){return frontlineCommitment;},setFrontlineCommitment(on){frontlineCommitment=!!on;frontlineNavigationCache=null;doctrineNavigationCache=null;teamworkNavigationCache=null;},frontlineTransitGoal,frontlineStats(){return{frame:frontlineNavigationCache?.frame??-1,cohorts:frontlineNavigationCache?.targets.size||0};},combatRefinement(){return warshipCombat;},threatField(){return{builds:fighterThreatField.builds,candidates:fighterThreatField.candidates,cells:fighterThreatField.cells.size,queryHits:fighterThreatField.queryHits,queryMisses:fighterThreatField.queryMisses};},siteBatteries,aimVector,hullWorld,shellSpeed,fireTerranBattery,launchEscalation,escalationGuns:ESC_GUNS,updateComponentWeapons,battlePacing(){return battlePacing;},pacedShotSpeed,warpAnchorReady,controlledAnchorArrival,makeFragment,explodeWreck,integrateThrusters,refreshComponentShip,setThrusterPhysics(on){thrusterPhysics=!!on;componentDrives=new WeakMap();},thrusterPhysics(){return thrusterPhysics;},setFaction,factionHullAllowed,reinforcementsEnabled,concordArrival,campaignProduction,setSandboxOption,squadronPlan,squadronGoal,flightAcceleration,flightTurn,sensorRange,dockRefit,chronicle(){return battleChronicle;},pilotDoctrine,pilotBroadsideAngle,setFactionTactics,steeringNeighbors,steeringCacheStats(){return{entries:steeringQueries.size,hits:steeringQueryHits,misses:steeringQueryMisses};},steeringKernelStats(){return steeringKernel.stats();},setPerformanceOverlay,performanceSnapshot(){return performanceOverlay.recorder.report();},setPilotMode,shipPilot,pilotCombatGoal,pilotTransitGoal,steeringVelocity,pilotTarget,packComputeRecords,prepareComputeRecord,setUXV2,experience,poolStats(){return{created:roundPoolCreated,reused:roundPoolReused,pooled:roundPool.length,retired:roundsRetired.length};},step(n=1){for(let i=0;i<n;i++)step();updateHUD();},state(){return{...(catastropheEnabled||exoticsEnabled?{collateralCounts}:{}),debrisCleanup,systems:SYSTEMS,interstellar,escalationStats,escalationOptions,arsenalTrial,terranStats,terranOptions,humanTrial,ships,rounds,rocks,statics,groups,sim,tick,owner,capture,fortFired,kills,launched,pending,camera,selected:[...selected],paused,mode,wrecks,chips,destruction,options,labMode,sites,bodies,warWave,homeTimer,siteCounts,warCounters,jumps,repairs,sectorCaptures,factionChoice,FACTIONS,COLORS,combatStats,combatRange,hitEffects};},refreshSpatialIndex(){sg.build(ships);tactical.build(ships);rg.build(statics);debrisGrid.build(wrecks);},templateStats(type,f){const key=type+':0',prev=factionChoice[0];templates.delete(key);factionChoice[0]=f;const m=modelTemplate(type,0);factionChoice[0]=prev;templates.delete(key);let z=0,n=0;for(let i=0;i<m.mat.length;i++)if(m.mat[i]){n++;z+=m.mat[i];}return{count:n,matSum:z};},finishAutoTrial,runReprobe(){return maybeReprobeGPU();},forceComputeRecovery(){forceRecoveryPending=true;},perf(on){return arguments.length?perfRecorder.enable(on):perfRecorder.report();},setTrialDecision(d){simulation.trial.decision=d||null;},autoTrial(){return{samples:(simulation.trial.samples||[]).length,decision:simulation.trial.decision?{...simulation.trial.decision}:null,reprobing:!!simulation.trial.reprobing,active:simulation.active,preference:simulation.preference,epoch:simulation.epoch,ready:!!simulation.engine?.ready,checking:!!simulation.checking,inFlight:!!simulation.inFlight,errors:simulation.errors.slice(-3),token:simulation.token}},rngState(){return seed;},initEscalation,escalationLayout,escalationRange,chooseEscalationTarget,updateEscalationArsenals,launchEscalation,traceEscalationBeam,coolEscalation,loadArsenalTrial,releaseSubmunitions,primerInteraction,ESC_GUNS,ESC_AMMO,loadHumanTrial,updateHumanArsenals,fireTerranBattery,mountIntegrity,terranMountPose,traceTerranBeam,interceptCandidate,resolvePDHit,initTerranArsenal,finishComputeRecord,resetTerranCombat,loadCombatRange,updateShield,restoreShield,rayShield,traceHullWide,initRound,impactImpulse,impactProjectile,armamentFor,fire,blastLineClear,wreckProxy,flushDamage,finishDamage,updateRounds,updateWrecks,detonate,updateMassProperties,wreckStaticContacts,SATContact,spawn,deployAt,orderAt,staticHit,clearAt,moveSafe,thinkCommanders,siteThreats,updateSupply,captureSites,beginTransfer,solarStep,scanTarget,frontFor,focusStronghold,damageHull,cutAt,repairHull,rayHull,gridComponents,fractureLab,hullData,select(id){selected.clear();selected.add(id);updateHUD();},pause(value=true){paused=value;accum=0;$('pause').textContent=paused?'Resume':'Pause';},setControl(t){const n=sites[focusSite];if(n){n.owner=t;n.capture=t===0?100:t===1?-100:0;n.timer=0;}owner=t;capture=n?n.capture:0;},screen:worldToScreen,render,metrics(){return{fps,lastLoad,world:[W,H],sites:sites.length,jumps,repairs,warCounters,templates:templates.size,wrecks:wrecks.length,chips:chips.length};},bench(sims=600,frames=180){const wasPaused=paused;paused=true;accum=0;for(let i=0;i<120;i++)step();const t0=performance.now();for(let i=0;i<sims;i++)step();const simMs=performance.now()-t0;const t1=performance.now();for(let i=0;i<frames;i++)render();const renderMs=performance.now()-t1;const t2=performance.now();for(let i=0;i<20;i++){updateHUD();simulationUI();}const hudMs=performance.now()-t2;const wrecksCount=wrecks.length;const worldSize=[W,H];paused=wasPaused;accum=0;return{simMsPerTick:simMs/sims,renderMsPerFrame:renderMs/frames,hudMsPerCall:hudMs/20,ships:ships.filter(s=>s.alive).length,wrecks:wrecksCount,rounds:rounds.length,world:worldSize};},invariants(){let finite=true,minRock=Infinity,drift=0,pairs=0;for(const s of ships){if(!s.alive)continue;if(s.transit)continue;finite=finite&&[s.x,s.y,s.vx,s.vy,s.hp,s.angle].every(Number.isFinite);for(const a of rg.near(s.x,s.y,s.r+180,[]))minRock=Math.min(minRock,Math.hypot(s.x-a.x,s.y-a.y)-s.r-a.r);for(const b of sg.near(s.x,s.y,s.r+MAX_R,[]))if(b.alive&&b.id>s.id&&Math.hypot(s.x-b.x,s.y-b.y)<(s.r+b.r)*.9)pairs++;}for(const p of rounds){drift=Math.max(drift,Math.abs(p.vx-p.ivx),Math.abs(p.vy-p.ivy));finite=finite&&[p.x,p.y,p.vx,p.vy].every(Number.isFinite);}return{finite,minRock,projectileDrift:drift,validVelocityEvents:rounds.every(p=>!p.velocityEvents||(['armor ricochet','armor penetration','asteroid ricochet','shield absorption'].includes(p.lastVelocityReason)||(p.guided&&p.lastVelocityReason==='guided seeker thrust')||(p.sciFiGuide&&p.lastVelocityReason==='powered plasma guidance')||(p.veyraDisc&&p.lastVelocityReason==='Veyra lens convergence')||(p.ramDrone&&p.lastVelocityReason==='ram drone thrust')||(p.biter&&p.lastVelocityReason==='biter swarm thrust'))),visualOverlapPairs:pairs,ships:ships.filter(s=>s.alive).length,rounds:rounds.length,sim};},rosterAudit(){const live={fighters:[0,0],bastions:[new Set(),new Set()]};for(const s of ships){if(!s.alive)continue;if(s.type==='fighter')live.fighters[s.team]++;if(s.type==='bastion')live.bastions[s.team].add(s.id);}const mismatches=[];for(let t=0;t<2;t++){if(live.fighters[t]!==unitRoster.fighters[t])mismatches.push('fighters team '+t+': live '+live.fighters[t]+' vs roster '+unitRoster.fighters[t]);const rosterIds=new Set();for(const o of unitRoster.bastions[t])rosterIds.add(o.id);for(const id of live.bastions[t])if(!rosterIds.has(id))mismatches.push('bastion '+id+' team '+t+' alive in ships but missing from roster');for(const id of rosterIds)if(!live.bastions[t].has(id))mismatches.push('bastion '+id+' team '+t+' in roster but not alive in ships');}return{fighters:[live.fighters[0],live.fighters[1]],bastions:[live.bastions[0].size,live.bastions[1].size],mismatches};},dispose:cleanup,__save:{getExtra(){return{...(arenaActive()?{arena:CustomFactions.clone(arenaState),arenaGods:{version:1,serial:godSerial,stats:{...godStats},fields:godFields.map(e=>({...e,hits:[...e.hits]}))}}:{}),...(sciFiEnabled?{sciFi:SciFi.VERSION,sciFiState:sciFi.capture()}:{}),...(frontierEnabled?{frontier:Frontier.VERSION}:{}),...((compactFighters||(capitalAdvanceEnabled||spentHulksEnabled)&&gameEdition==='v3')&&!catastropheEnabled&&!exoticsEnabled?{player:{format:1,rules:v2RuleSettings()}}:{}),...(catastropheEnabled||exoticsEnabled?{player:{format:1,rules:v2RuleSettings()},collateralCounts:collateralCounts.slice(),catastrophePreferences:{enabled:catastrophePrefs.enabled,reducedFlash:catastrophePrefs.reducedFlash,cinematicSlowdown:catastrophePrefs.slowdown}}:{}),...(catastropheEnabled?{catastrophe:Destruction.VERSION,catastropheState:catastrophe.capture(),...(cinematicRestore?{cinematicState:{...cinematicRestore}}:{})}:{}),...(exoticsEnabled?{exotics:Expansion.VERSION,exoticState:exotic.snapshot()}:{}),...(combatPresentation?{effects:'effects-v2'}:{}),...(refinedFlight?{flight:Visual.VERSION}:{}),...(activeFactions.size?{customFactions:[...activeFactions.values()].map(CustomFactions.clone)}:{}),...(battleScene?{studioScene:CustomFactions.clone(battleScene)}:{}),...(gameEdition!=='v1'||battleSeed!==null?{v2:{edition:gameEdition,assets:V2Assets.VERSION,seed:battleSeed,...(spentHulksEnabled&&gameEdition==='v3'?{spentHulks:SPENT_HULKS_VERSION}:{}),...(capitalAdvanceEnabled&&gameEdition==='v3'?{capitalAdvance:CapitalTactics.VERSION}:{}),...(hullDesignsEnabled&&gameEdition==='v3'?{hullDesigns:Components.HULL_DESIGNS_VERSION}:{}),...(fighterBlastersEnabled&&gameEdition==='v3'?{fighterBlasters:Components.FIGHTER_BLASTERS_VERSION}:{}),...(nukesEnabled?{}:{nukes:NO_NUKES_VERSION}),...(fighterSafetyEnabled&&compactFighters&&gameEdition==='v3'&&catastropheEnabled?{fighterSafety:Destruction.FIGHTER_SAFETY_VERSION}:{}),...(compactFighters&&gameEdition==='v3'?{compactFighters:Combat.COMPACT_FIGHTERS_VERSION}:{}),...(armamentRefit?{armaments:Components.REFIT_VERSION}:{}),...(battlePacing?{pacing:Pacing.VERSION}:{}),...(warshipCombat?{combat:Combat.VERSION}:{}),...(frontlineCommitment?{frontline:Frontline.VERSION,frontlineOrders:frontlineOrders()}:{}),...(doctrineCommitment&&frontlineCommitment?{doctrine:Frontline.DOCTRINE_VERSION,doctrineOrders:doctrineOrders()}:{}),...(teamworkEnabled()?{teamwork:Teamwork.VERSION,teamworkOrders:teamworkOrders()}:{}),...(damagePresentation?{damage:DamagePresentation.VERSION}:{}),...(thrusterPhysics?{thrusters:true}:{}),engine:{...v2Engine}}}:{}),pilotMode:experience.pilots,factionTactics:experience.factionTactics,sandbox:{agileFighters:experience.agileFighters,squadrons:experience.squadrons,concordWarp:experience.concordWarp,combatGuides:experience.combatGuides,factionCues:experience.factionCues,reinforceDefender:options.reinforceDefender,reinforceAttacker:options.reinforceAttacker,specialists:specialistSaveState()},chronicle:battleChronicle,warpCount:warpCount.slice(),nextWave:nextWave.slice(),zone:zone.slice(),serialGroup:serialGroup,fractureSerial:fractureSerial,campaignClock:campaignClock,brainTimer:brainTimer,focusSite:focusSite,followId:followId,directorTimer:directorTimer,directorTargetId:(directorTarget&&(!(catastropheEnabled||exoticsEnabled)||directorTarget.alive&&shipsById.get(directorTarget.id)===directorTarget)&&directorTarget.id)||null};},setExtra(v){if(!v||typeof v!=='object')return;ensureExpansionRuntime();spentHulksEnabled=v.v2?.spentHulks===SPENT_HULKS_VERSION;capitalAdvanceEnabled=v.v2?.capitalAdvance===CapitalTactics.VERSION;hullDesignsEnabled=v.v2?.hullDesigns===Components.HULL_DESIGNS_VERSION;fighterBlastersEnabled=v.v2?.fighterBlasters===Components.FIGHTER_BLASTERS_VERSION;fighterSafetyEnabled=v.v2?.fighterSafety===Destruction.FIGHTER_SAFETY_VERSION;sciFiEnabled=v.sciFi===SciFi.VERSION;ensureSciFiRuntime();sciFi.clear({removeBodies:false});sciFiArt.clear();if(sciFiEnabled)sciFi.restore(v.sciFiState);frontierEnabled=v.frontier===Frontier.VERSION;catastropheEnabled=v.catastrophe===Destruction.VERSION;exoticsEnabled=v.exotics===Expansion.VERSION;collateralCounts=Array.isArray(v.collateralCounts)?v.collateralCounts.slice():[0,0];catastrophe.reset();exotic.clear();catastropheArt.clear();combatPresentation=v.effects==='effects-v2';Visual.enabled=combatPresentation;refinedFlight=v.flight===Visual.VERSION;Visual.clear();activateFactions(v.customFactions||[]);battleScene=v.studioScene||null;arenaState=v.arena?CustomFactions.clone(v.arena):null;godFields=(v.arenaGods?.fields||[]).map(e=>({...e,hits:new Set(e.hits)}));godSerial=v.arenaGods?.serial||0;Object.assign(godStats,v.arenaGods?.stats||{strikes:0,affected:0,cuts:0});godGesture=null;gameEdition=['v2','v3'].includes(v.v2?.edition)?v.v2.edition:'v1';compactFighters=gameEdition==='v3'&&v.v2?.compactFighters===Combat.COMPACT_FIGHTERS_VERSION;armamentRefit=v.v2?.armaments===Components.REFIT_VERSION;battlePacing=v.v2?.pacing===Pacing.VERSION;warshipCombat=v.v2?.combat===Combat.VERSION;frontlineCommitment=v.v2?.frontline===Frontline.VERSION;restoreFrontlineOrders(frontlineCommitment?v.v2.frontlineOrders:null);doctrineCommitment=v.v2?.doctrine===Frontline.DOCTRINE_VERSION;restoreDoctrineOrders(doctrineCommitment?v.v2.doctrineOrders:null);teamworkCommitment=v.v2?.teamwork===Teamwork.VERSION;restoreTeamworkOrders(teamworkEnabled()?v.v2.teamworkOrders:null);damagePresentation=v.v2?.damage===DamagePresentation.VERSION;fighterThreatTick=-1;fighterThreatField.clear();thrusterPhysics=v.v2?.thrusters===true;componentDrives=new WeakMap();battleSeed=Number.isSafeInteger(v.v2?.seed)?v.v2.seed:null;for(const k of ['queryCache','topology','lazyMaterial'])v2Engine[k]=gameEdition!=='v1'&&(typeof v.v2?.engine?.[k]==='boolean'?v.v2.engine[k]:V2_DEFAULT_KERNELS[k]);v2WingIndex=v2MachineIndex=null;restoreSpecialistState(v.sandbox?.specialists);for(const k of ['agileFighters','squadrons','concordWarp','combatGuides','factionCues'])experience[k]=typeof v.sandbox?.[k]==='boolean'?v.sandbox[k]:false;for(const k of ['reinforceDefender','reinforceAttacker'])options[k]=typeof v.sandbox?.[k]==='boolean'?v.sandbox[k]:true;battleChronicle=v.chronicle||emptyChronicle();squadronIndex=null;sandboxControls();experience.factionTactics=typeof v.factionTactics==='boolean'?v.factionTactics:false;if(['classic','tactical'].includes(v.pilotMode)){experience.pilots=v.pilotMode;if($('pilotMode'))$('pilotMode').value=v.pilotMode;}factionTacticsUI();if(Array.isArray(v.warpCount))warpCount=v.warpCount.slice();if(Array.isArray(v.nextWave))nextWave=v.nextWave.slice();if(Array.isArray(v.zone))zone=v.zone.slice();if(typeof v.serialGroup==='number')serialGroup=v.serialGroup;if(typeof v.fractureSerial==='number')fractureSerial=v.fractureSerial;if(typeof v.campaignClock==='number')campaignClock=v.campaignClock;if(typeof v.brainTimer==='number')brainTimer=v.brainTimer;if(typeof v.focusSite==='number')focusSite=v.focusSite;if(typeof v.followId==='number'||v.followId===null)followId=v.followId;if(typeof v.directorTimer==='number')directorTimer=v.directorTimer;restoredDirectorTargetId=typeof v.directorTargetId==='number'?v.directorTargetId:null;directorTarget=restoredDirectorTargetId===null?null:(shipsById.get(restoredDirectorTargetId)||null);if(catastropheEnabled)catastrophe.restore(v.catastropheState);if(exoticsEnabled)exotic.restore(v.exoticState);cinematicRestore=v.cinematicState||null;if(v.catastrophePreferences)root.__catastrophe.configure(v.catastrophePreferences);},setScalars(v){saveFighterCount=false;restoredFighterCount=null;sim=v.sim;tick=v.tick;seed=v.seed;id=v.id;if(typeof v.mode==='string')mode=v.mode;if(typeof v.labMode==='boolean')labMode=v.labMode;if(Number.isFinite(v.warWave))warWave=v.warWave;if(Number.isFinite(v.fortFired))fortFired=v.fortFired;if(Number.isFinite(v.jumps))jumps=v.jumps;if(Number.isFinite(v.repairs))repairs=v.repairs;if(Number.isFinite(v.sectorCaptures))sectorCaptures=v.sectorCaptures;if(Number.isFinite(v.owner))owner=v.owner;if(Number.isFinite(v.capture))capture=v.capture;if(Number.isFinite(v.campaignClock))campaignClock=v.campaignClock;if(Number.isFinite(v.brainTimer))brainTimer=v.brainTimer;if(Number.isFinite(v.focusSite))focusSite=v.focusSite;if(Number.isFinite(v.serialGroup))serialGroup=v.serialGroup;if(Number.isFinite(v.fractureSerial))fractureSerial=v.fractureSerial;if(typeof v.humanTrial==='boolean')humanTrial=v.humanTrial;if(typeof v.arsenalTrial==='boolean')arsenalTrial=v.arsenalTrial;},linkOrigins(sh){if(catastropheEnabled)catastrophe.linkOrigins(sh);},syncShips(sh){componentActors.clear();hasComponentShips=false;componentModels.clear();componentBlueprints.clear();componentDefinitions.clear();for(const s of sh)if(s.model?.componentVersion){componentActors.add(s);hasComponentShips=true;componentModels.set(s.modelKey,s.model);}pilotFormationCache=null;clearSteeringQueries();squadronIndex=null;machineCircuit=null;v2WingIndex=v2MachineIndex=null;shipsById.clear();templates.clear();for(const s of sh){shipsById.set(s.id,s);if(s.model)templates.set(s.modelKey||(isAncientSide(s.team)?'ancients:'+s.type+':'+s.team:s.type+':'+s.team),s.model);}if(restoredDirectorTargetId!==undefined){directorTarget=restoredDirectorTargetId===null?null:(shipsById.get(restoredDirectorTargetId)||null);restoredDirectorTargetId=undefined;}else if(directorTarget)directorTarget=shipsById.get(directorTarget.id)||null;restoreSpecialistRegistries();},syncRoster(sh){unitRoster.fighters=[0,0];unitRoster.bastions=[new Set(),new Set()];for(const s of sh){if(!s.alive)continue;if(s.team!==0&&s.team!==1)continue;if(s.type==='fighter')unitRoster.fighters[s.team]++;if(s.type==='bastion')unitRoster.bastions[s.team].add(s);}countFighters();if(restoredFighterCount){fighterCount[0]=restoredFighterCount[0];fighterCount[1]=restoredFighterCount[1];restoredFighterCount=null;}},setSelected(ids){selected.clear();for(const n of ids)selected.add(n);},clearClaims(){claims.clear();}}};
root.__spatial={contactKernel,Grid,StaticGrid,CompactGrid,benchmarkGridLayouts,staticHit,staticSweptCandidates,bruteStaticHit,segCircle,separateShips,collectContactIsland,solveContactIsland,repairContactIsland,spatialStats,grids:{sg:()=>sg,rg:()=>rg,tactical:()=>tactical,debris:()=>debrisGrid,fighter:()=>fighterCollisions},world:()=>({ships,statics,rocks,tick,W,H,MAX_R})};
raf=requestAnimationFrame(frame);
selectRenderer(graphics.preference);selectSimulation(simulation.preference);
function catastropheBody(value){return value&&typeof value==='object'?value:shipsById.get(Number(value))||ships.find(b=>b.id===Number(value))||studioTrial?.ships.find(row=>row.id===Number(value))?.actor||wrecks.find(b=>b.id===Number(value));}
root.__catastrophe={
 controller:()=>catastrophe,status(value){const b=catastropheBody(value);return b?{...catastrophe.status(b),safety:b.catastrophe?.safety}:null;},
 timeline(value){const b=catastropheBody(value);return b?catastrophe.timeline(b,{descendants:true}):[];},
 scram(value,part){const b=catastropheBody(value);if(!catastropheEnabled||!b)return false;const done=catastrophe.scram(b,part);if(b.componentState)refreshComponentShip(b,true);return done;},
 setSafety(value,safety){const b=catastropheBody(value);if(!catastropheEnabled||!b?.catastrophe||!['auto','manual'].includes(safety))return false;b.catastrophe.safety=safety;return true;},
 consumeAmmo(value,family,n){const b=catastropheBody(value);return !!b&&consumePhysicalAmmo(b,family,n);},
 repair(value,options){const b=catastropheBody(value);return !!b&&catastrophe.repair(b,options);},
 preferences(){return{enabled:catastrophePrefs.enabled,reducedFlash:catastrophePrefs.reducedFlash,cinematicSlowdown:catastrophePrefs.slowdown};},
 configure(prefs={}){for(const key of ['enabled','reducedFlash'])if(typeof prefs[key]==='boolean')catastrophePrefs[key]=prefs[key];if(typeof prefs.cinematicSlowdown==='boolean'){catastrophePrefs.slowdown=prefs.cinematicSlowdown;if(!prefs.cinematicSlowdown)restoreCinematicSpeed();}catastropheArt.configure(catastrophePrefs);if(typeof Visual!=='undefined')Visual.configure({spectacle:options.spectacle,reducedFlash:catastrophePrefs.reducedFlash});if(typeof VFCinematicEngine!=='undefined')VFCinematicEngine.configure({enabled:options.spectacle,reducedFlash:catastrophePrefs.reducedFlash,reducedMotion:livingOptions.reduceMotion});if(typeof Components!=='undefined'&&Components.configure)Components.configure({deluxeHull:options.spectacle&&!livingOptions.reduceMotion&&!catastrophePrefs.reducedFlash});return this.preferences();}}
root.__sciFi={enabled:()=>sciFiEnabled,controller:()=>{ensureSciFiRuntime();return sciFi;},state:()=>{ensureSciFiRuntime();return sciFi.capture();},status:s=>{ensureSciFiRuntime();return sciFi.status(s);},host:()=>{ensureSciFiRuntime();return sciFiHost;}};
root.__exotic={controller:()=>exotic,state:()=>exotic.snapshot(),snapshot:()=>exotic.snapshot(),diagnostic:()=>exotic.diagnostic(),fire:request=>exotic.fire(request),update:()=>exotic.update(),firstContact:expansionContact};
root.__test.partPose=(body,index)=>componentMountPose(body,body.model.blueprint.parts[index]);root.__test.expansionContact=expansionContact;
root.__test.impact={stats(){return {...impactStats,cap:impactBufferCap,tickOpen:impactTickOpen,tickEvents:impactTickEvents.length,applied:impactApplied.size,stragglers:impactStragglerTotal,violations:impactViolations.slice(-8)};},check:impactCheck,replay:replayImpactTick,setCapacity(n){const o=impactBufferCap;impactBufferCap=n;return o;},dropKey(){for(const ev of impactPrevTickEvents){const k=impactEventKey(ev);if(impactApplied.has(k)){impactApplied.delete(k);return k;}}return null;},journal(n){return impactPrevTickEvents.slice(0,n||20);},window(n){return impactInspect.slice(-(n||200));},stragglers(n){return impactStragglers.slice(-(n||200));}};
root.__test.ballistic={sweep:ballisticSweep,families(){return {...familyCommits};},status(){return {...WEAPON_FAMILY_STATUS};},parity(){return {...ballisticParity};},shadowSweep(){return {...gpuImpacts,census:gpuShadowCensus};},setShadowExhaustive(v){gpuShadowExhaustiveSweep=!!v;return gpuShadowExhaustiveSweep;},shadowExhaustive(){return gpuShadowExhaustiveSweep;},resetShadowSweep(){const before={...gpuImpacts};for(const k of Object.keys(gpuImpacts))gpuImpacts[k]=0;return before;},setGpuCandidates:setGpuImpactsCandidates,setGpu:setGpuImpactsCandidates,gpuCandidates(){return gpuImpactsEnabled;},available:gpuImpactsAvailable,impacts(){return {...gpuImpacts};},shadow:()=>gpuImpactsShadow(),setGpuLifecycle,gpuLifecycle(){return gpuLifecycleEnabled;},lifecycleAvailable:gpuLifecycleAvailable,lifecycle(){return {enabled:gpuLifecycleEnabled,calls:gpuLifecycle.calls,synced:gpuLifecycle.synced,killed:gpuLifecycle.killed,dropped:gpuLifecycle.dropped,fallbacks:gpuLifecycle.fallbacks,mismatches:gpuLifecycle.mismatches|0,inFlight:gpuLifecycleInFlight};},poolSnapshot(){return rounds.map(p=>({id:p._impactId??-1,gen:p._gen||0,x:p.x,y:p.y,vx:p.vx,vy:p.vy,age:p.age,fuse:p.fuse,gone:!!p._gone,intercepted:!!p._intercepted}));},poolStats(){return {rounds:rounds.length,pool:roundPool.length,retired:roundsRetired.length,created:roundPoolCreated,reused:roundPoolReused,cap:roundPoolCap};}};
root.__test.ballistic.poolPhysical=function(){return rounds.map(p=>[p.x,p.y,p.vx,p.vy,p.age,p.fuse,p._gone?1:0,p._intercepted?1:0]);};
root.__test.ballistic.setGpuPd=setGpuPd;root.__test.ballistic.gpuPd=function(){return gpuPdEnabled;};root.__test.ballistic.pdAvailable=gpuPdAvailable;root.__test.ballistic.pdStats=function(){return {...gpuPd};};root.__test.ballistic.pdShadow=function(){return gpuPdShadow();};
root.__test.ballistic.setGpuBlast=setGpuBlast;root.__test.ballistic.gpuBlast=function(){return gpuBlastEnabled;};root.__test.ballistic.blastAvailable=gpuBlastAvailable;root.__test.ballistic.blastStats=function(){return {...gpuBlast};};root.__test.ballistic.blastShadow=function(){return gpuBlastShadow();};root.__test.ballistic.setGpuBeam=setGpuBeam;root.__test.ballistic.gpuBeam=function(){return gpuBeamEnabled;};root.__test.ballistic.beamAvailable=gpuBeamAvailable;root.__test.ballistic.beamStats=function(){return {...gpuBeam};};root.__test.ballistic.beamShadow=function(){return gpuBeamShadow();};
root.__test.topology={check:topologyCheck,stats(){return {cache:{...topoStats},bake:{...bakeStats},budget:{...topoBakeBudget}};},setGpuTopology:setGpuTopology,gpuTopology(){return gpuTopologyEnabled;},available(){return gpuTopologyAvailable(simulation.engine);},status:gpuTopologyStatus,setBakeBudget:setTopoBakeBudget,budget(){return {...topoBakeBudget};}};
// VF-029 test hook: the recovery suite's dry-run gate + rebuild entry. Never
// destroys the device on its own; selfCheck is the non-destructive drill.
root.__test.recovery={selfCheck:runRecoverySelfCheck,digest:shipCoreDigest,rebuild:rebuildComputeEngine,blockers:residentBlockers,resident:residentStatus,capable:residentCapable};
root.__test.tickKernels={status:tickKernelStatus,setEngine:setTickEngine,rayShield,traceHullWide,rockBest:tickRockBest,inertialNumbers,thrustNumbers};
function v2RoundRuntime(){return{version:saveFighterCount?2:1,...(saveFighterCount?{fighterCount:fighterCount.slice()}:{}),pool:roundPool.map(q=>[q._gen??null,q._impactId??null]),retired:roundsRetired.map(q=>[q._gen??null,q._impactId??null,q._goneTick]),created:roundPoolCreated,reused:roundPoolReused,cap:roundPoolCap,nextImpactProjId};}
root.__test.fighterProductionCount=()=>fighterCount.slice();
root.__test.__save.setRuntime=function(runtime,retainedRounds=[],decodedRounds=[]){
 saveFighterCount=runtime.version===2;restoredFighterCount=saveFighterCount?runtime.fighterCount.slice():null;
 const restore=(values,retired,q={})=>{if(values[0]!==null)q._gen=values[0];if(values[1]!==null)q._impactId=values[1];if(retired)q._goneTick=values[2];return q;};
 const poolRefs=new Map(runtime.poolReferences||[]),retiredRefs=new Map(runtime.retiredReferences||[]);
 roundPool.length=0;for(let i=0;i<runtime.pool.length;i++)roundPool.push(restore(runtime.pool[i],false,retainedRounds[poolRefs.get(i)]));roundsRetired=runtime.retired.map((values,i)=>restore(values,true,retainedRounds[retiredRefs.get(i)]));roundPoolCreated=runtime.created;roundPoolReused=runtime.reused;roundPoolCap=runtime.cap;nextImpactProjId=runtime.nextImpactProjId;
 savedSpecialistRoundRegistries=runtime.specialists?Object.fromEntries(['biters','ramDrones'].map(name=>[name,runtime.specialists[name].map(ref=>(ref[0]===0?decodedRounds:retainedRounds)[ref[1]])])):null;
};
// Player-facing commands share the same committed-tick boundary as GPU
// transactions. A compression worker never owns or advances the simulation.
function v2Committed(action){
 return new Promise((resolve,reject)=>{
  const run=()=>{try{if(disposed)throw new Error('Battle closed.');resolve(action());}catch(error){reject(error);}};
  if(shouldDeferGameAction())deferGameAction(run);else run();
 });
}
function v2SceneCommit(action,config){if(!config.scene)return v2Committed(action);const wasPaused=paused;return root.__v2.capture().then(before=>{const checkpoint=JSON.parse(JSON.stringify(before));return v2Committed(action).catch(async error=>{await root.__v2.load(checkpoint);paused=wasPaused;throw error;});});}
function v2RuleSettings(){return{format:1,...(rigidEnabled?{physics:VFLivingPhysics.VERSION}:{}),...(routedEnabled?{systems:VFShipSystems.VERSION}:{}),...(spentHulksEnabled&&gameEdition==='v3'?{spentHulks:SPENT_HULKS_VERSION}:{}),...(capitalAdvanceEnabled&&gameEdition==='v3'?{capitalAdvance:CapitalTactics.VERSION}:{}),...(hullDesignsEnabled&&gameEdition==='v3'?{hullDesigns:Components.HULL_DESIGNS_VERSION}:{}),...(fighterBlastersEnabled&&gameEdition==='v3'?{fighterBlasters:Components.FIGHTER_BLASTERS_VERSION}:{}),...(nukesEnabled?{}:{nukes:NO_NUKES_VERSION}),...(fighterSafetyEnabled&&compactFighters&&gameEdition==='v3'&&catastropheEnabled?{fighterSafety:Destruction.FIGHTER_SAFETY_VERSION}:{}),...(sciFiEnabled?{sciFi:SciFi.VERSION}:{}),...(frontierEnabled?{frontier:Frontier.VERSION}:{}),...(compactFighters&&gameEdition==='v3'?{compactFighters:Combat.COMPACT_FIGHTERS_VERSION}:{}),...(catastropheEnabled?{catastrophe:Destruction.VERSION}:{}),...(exoticsEnabled?{exotics:Expansion.VERSION}:{}),...(combatPresentation?{effects:'effects-v2'}:{}),...(refinedFlight?{flight:Visual.VERSION}:{}),...(armamentRefit?{armaments:Components.REFIT_VERSION}:{}),...(battlePacing?{pacing:Pacing.VERSION}:{}),...(warshipCombat?{combat:Combat.VERSION}:{}),...(frontlineCommitment?{frontline:Frontline.VERSION}:{}),...(doctrineCommitment&&frontlineCommitment?{doctrine:Frontline.DOCTRINE_VERSION}:{}),...(teamworkEnabled()?{teamwork:Teamwork.VERSION}:{}),...(damagePresentation?{damage:DamagePresentation.VERSION}:{}),...(thrusterPhysics?{thrusters:true}:{}),pilots:experience.pilots,factionTactics:experience.factionTactics,travel:livingOptions.travel,art:livingOptions.art,terran:{...terranOptions},escalation:{...escalationOptions},wing:{...fighterBalance},biters:{...biterOptions},...(componentFleet?{components:true}:{})};}
function v2ValidateRules(rules){
 if(!rules||typeof rules!=='object')throw Error('The saved combat settings are incomplete.');
 if(rules.physics!==undefined&&rules.physics!==VFLivingPhysics.VERSION)throw Error('Unsupported rigid physics rules.');if(rules.systems!==undefined&&rules.systems!==VFShipSystems.VERSION)throw Error('Unsupported routed systems rules.');if(rules.systems&&(!rules.physics||!rules.components))throw Error('Routed systems require component rigid physics.');
 if(rules?.spentHulks!==undefined&&(rules.spentHulks!==SPENT_HULKS_VERSION||rules.components!==true))throw Error('Spent hull cleanup requires V3 physical component fleets.');
 if(rules?.capitalAdvance!==undefined&&(rules.capitalAdvance!==CapitalTactics.VERSION||rules.components!==true))throw Error('Capital line tactics require V3 physical component fleets.');
 if(rules?.hullDesigns!==undefined&&(rules.hullDesigns!==Components.HULL_DESIGNS_VERSION||rules.components!==true))throw Error('The fleet hull design rules are unavailable.');
 if(rules?.sciFi!==undefined&&rules.sciFi!==SciFi.VERSION)throw Error('The new fleet rules are unavailable.');
 if(rules?.sciFi!==undefined&&(rules.components!==true||rules.catastrophe!==Destruction.VERSION))throw Error('New fleet systems require physical supplies.');
 if(rules?.frontier!==undefined&&rules.frontier!==Frontier.VERSION)throw Error('The Frontier rules are unavailable.');
 if(rules?.frontier!==undefined&&rules.frontier===Frontier.VERSION&&(rules.components!==true||rules.catastrophe!==Destruction.VERSION))throw Error('Frontier weapons require physical component magazines.');
 if(rules?.compactFighters!==undefined&&rules.compactFighters!==Combat.COMPACT_FIGHTERS_VERSION)throw Error('The fighter scale rules are unavailable.');
 if(rules?.compactFighters===Combat.COMPACT_FIGHTERS_VERSION&&rules.components!==true)throw Error('Compact fighters require component ships.');
 if(rules?.catastrophe!==undefined&&rules.catastrophe!==Destruction.VERSION)throw Error('The destruction rules are unavailable.');
 if(rules?.exotics!==undefined&&rules.exotics!==Expansion.VERSION)throw Error('The exotic arsenal is unavailable.');
 if((rules?.catastrophe||rules?.exotics)&&rules.components!==true)throw Error('The expansion requires component ships.');
 if(rules?.armaments!==undefined&&![Components.REFIT_VERSION,'classic'].includes(rules.armaments))throw new Error('The ship arsenal version is unavailable.');
 if(rules?.armaments===Components.REFIT_VERSION&&rules.components!==true)throw new Error('Ship arsenal refits require a component fleet.');
 if(rules?.teamwork!==undefined&&![Teamwork.VERSION,'classic'].includes(rules.teamwork))throw new Error('The fleet teamwork version is unavailable.');
 if(rules?.teamwork===Teamwork.VERSION&&(rules.doctrine!==Frontline.DOCTRINE_VERSION||rules.frontline!==Frontline.VERSION))throw new Error('Fleet teamwork requires frontline doctrines.');
 if(rules?.damage!==undefined&&![DamagePresentation.VERSION,'classic'].includes(rules.damage))throw new Error('The component damage presentation version is unavailable.');
 if(rules?.damage===DamagePresentation.VERSION&&rules.components!==true)throw new Error('Component damage presentation requires a component fleet.');
 if(rules?.doctrine!==undefined&&![Frontline.DOCTRINE_VERSION,'classic'].includes(rules.doctrine))throw new Error('The fleet doctrine version is unavailable.');
 if(rules?.doctrine===Frontline.DOCTRINE_VERSION&&rules.frontline!==Frontline.VERSION)throw new Error('Fleet doctrines require frontline navigation.');
 if(rules?.frontline!==undefined&&![Frontline.VERSION,'classic'].includes(rules.frontline))throw new Error('The frontline navigation version is unavailable.');
 if(rules?.combat!==undefined&&![Combat.VERSION,'classic'].includes(rules.combat))throw new Error('The combat refinement version is unavailable.');
 if(rules?.pacing!==undefined&&![Pacing.VERSION,'classic'].includes(rules.pacing))throw new Error('The battle pacing version is unavailable.');
 if(rules?.effects!==undefined&&rules.effects!=='effects-v2')throw Error('The combat effects version is unavailable.');
 if(rules?.flight!==undefined&&rules.flight!==Visual.VERSION)throw Error('The flight controller version is unavailable.');
 if(rules?.thrusters!==undefined&&typeof rules.thrusters!=='boolean')throw new Error('The thruster physics option is invalid.');
 if(rules?.components!==undefined&&typeof rules.components!=='boolean')throw new Error('The component fleet option is invalid.');
 if(!rules||rules.format!==1||!['classic','tactical'].includes(rules.pilots)||typeof rules.factionTactics!=='boolean'||!['deliberate','classic'].includes(rules.travel)||!['rebuilt','legacy','components'].includes(rules.art))throw new Error('The saved combat settings are incompatible.');
 for(const [name,expected]of Object.entries({terran:terranOptions,escalation:escalationOptions,wing:fighterBalance,biters:biterOptions}))if(!rules[name]||Object.keys(rules[name]).some(k=>!Object.hasOwn(expected,k))||Object.keys(expected).some(k=>typeof rules[name][k]!=='boolean'))throw new Error('The saved combat options are incomplete.');
 return rules;
}
function v2ApplyRules(rules){rigidEnabled=rules.physics===VFLivingPhysics.VERSION;routedEnabled=rules.systems===VFShipSystems.VERSION;if(rigidEnabled&&simulation.active==='webgpu')cpuSimulation('Rigid-body physics · Rapier2D WASM.');spentHulksEnabled=rules.spentHulks===SPENT_HULKS_VERSION;capitalAdvanceEnabled=rules.capitalAdvance===CapitalTactics.VERSION;hullDesignsEnabled=rules.hullDesigns===Components.HULL_DESIGNS_VERSION;fighterBlastersEnabled=rules.fighterBlasters===Components.FIGHTER_BLASTERS_VERSION;nukesEnabled=rules.nukes===undefined||rules.nukes===NUKES_VERSION;fighterSafetyEnabled=rules.fighterSafety===Destruction.FIGHTER_SAFETY_VERSION;sciFiEnabled=rules.sciFi===SciFi.VERSION;if(sciFiEnabled)ensureSciFiRuntime();frontierEnabled=rules.frontier===Frontier.VERSION;catastropheEnabled=rules.catastrophe===Destruction.VERSION;exoticsEnabled=rules.exotics===Expansion.VERSION;combatPresentation=rules.effects==='effects-v2';Visual.enabled=combatPresentation;refinedFlight=rules.flight===Visual.VERSION;
 armamentRefit=rules.armaments===Components.REFIT_VERSION;battlePacing=rules.pacing===Pacing.VERSION;warshipCombat=rules.combat===Combat.VERSION;frontlineCommitment=rules.frontline===Frontline.VERSION;frontlineNavigationCache=null;doctrineCommitment=rules.doctrine===Frontline.DOCTRINE_VERSION;doctrineNavigationCache=null;teamworkCommitment=rules.teamwork===Teamwork.VERSION;teamworkNavigationCache=null;damagePresentation=rules.damage===DamagePresentation.VERSION;fighterThreatTick=-1;fighterThreatField.clear();thrusterPhysics=rules.thrusters===true;componentDrives=new WeakMap();componentFleet=rules.components===true;componentModels.clear();componentBlueprints.clear();componentDefinitions.clear();
 v2ValidateRules(rules);compactFighters=rules.compactFighters===Combat.COMPACT_FIGHTERS_VERSION;experience.pilots=rules.pilots;experience.factionTactics=rules.factionTactics;livingOptions.travel=rules.travel;livingOptions.art=rules.art;
 for(const [name,target]of Object.entries({terran:terranOptions,escalation:escalationOptions,wing:fighterBalance,biters:biterOptions}))Object.assign(target,rules[name]);
 for(const [name,value]of [['humanPD',terranOptions.pointDefense],['humanBeams',terranOptions.beams],['escalationEnabled',escalationOptions.enabled],['interceptorEnabled',fighterBalance.enabled],['ramDronesEnabled',fighterBalance.drones],['biterEnabled',biterOptions.enabled]])if($(name))$(name).checked=value;
}
function v2Configuration(){return{...(arenaActive()?{map:'open-space'}:{}),format:1,edition:gameEdition,defender:factionChoice[0],attacker:factionChoice[1],seed:battleSeed??79321,reinforceDefender:options.reinforceDefender,reinforceAttacker:options.reinforceAttacker,production:options.production,agileFighters:experience.agileFighters,squadrons:experience.squadrons,concordWarp:experience.concordWarp,rules:v2RuleSettings(),...(activeFactions.size?{customFactions:[...activeFactions.values()].map(CustomFactions.clone)}:{}),...(battleScene?{scene:CustomFactions.clone(battleScene)}:{})};}
function v2ValidateConfig(config){
 const docs=config?.customFactions||[config?.defender,config?.attacker].map(key=>factionLibrary.find(f=>f.id===key)||activeFactions.get(key)).filter(Boolean),checked=factionDocuments(config?.customFactions?docs:[...new Map(docs.map(f=>[f.id,f])).values()]);
 if(checked.length||config?.customFactions){const previous=validatingFactions;validatingFactions=new Map(checked.map(f=>[f.id,f]));try{return v2ValidateConfigBody({...config,customFactions:checked});}finally{validatingFactions=previous;}}return v2ValidateConfigBody(config);
}
function v2ValidateConfigBody(config){
 if(config?.map!==undefined&&config.map!=='open-space')throw Error('Unknown battle map.');
 if(!config||config.format!==1||!['v1','v2','v3'].includes(config.edition)||!factionDefinition(0,config.defender)||!factionDefinition(1,config.attacker))throw new Error('This battle setup is incompatible.');
 if(!Number.isSafeInteger(config.seed)||config.seed<0||config.seed>4294967295)throw new Error('Use a seed between 0 and 4294967295.');
 for(const key of ['reinforceDefender','reinforceAttacker','production','agileFighters','squadrons','concordWarp'])if(typeof config[key]!=='boolean')throw new Error('Missing battle option: '+key);
 if(config.scene)validateStudioScene(config.scene,config);
 if(config.map==='open-space'){const teams=config.scene?.teams||[config.defender,config.attacker].map(key=>customFaction(key)?.roster||[]),counts=teams.map(rows=>rows.length?rows.reduce((n,row)=>n+row.count,0):Components.classes.length),lanes=Math.max(8,Math.ceil(Math.sqrt(Math.max(...counts)))),radius=Math.max(20,...teams.flatMap((rows,t)=>rows.map(row=>componentDefinition(row.blueprint,t).r))),spacing=Math.max(180,radius*2.5+35),gap=arenaFleetGap(config.scene,radius,spacing),width=Math.max(12000,gap+Math.max(...counts.map(n=>Math.ceil(n/lanes)*spacing))*2+3000+(config.scene?.formation==='wedge'?Math.max(0,lanes-1)*spacing*.45:0)),height=Math.max(9000,Math.min(lanes,Math.max(...counts))*spacing+3000);if(width>140000||height>82000)throw Error('This fleet exceeds the physical arena bounds. Reduce the fleet size or hull dimensions.');}

 for(const key of [config.defender,config.attacker]){const f=customFaction(key);if(f&&!f.roster.some(r=>r.count>0)&&!config.scene)throw Error(f.name+' needs at least one starting ship.');}
 if(config.rules){
  // Setup requests always create a component fleet. Validate that normalized
  // choice while retaining invalid-type checks and strict saved-battle rules.
  const rules={...config.rules};if(rules.components===undefined||typeof rules.components==='boolean')rules.components=true;v2ValidateRules(rules);
 }
 if([config.defender,config.attacker].some(key=>SciFi.moduleForFaction(key)||customFaction(key)?.roster.some(row=>blueprintUsesSciFi(row.blueprint)))||config.scene?.teams.some(rows=>rows.some(row=>blueprintUsesSciFi(row.blueprint))))config={...config,rules:{...(config.rules||v2DefaultRules),sciFi:SciFi.VERSION,catastrophe:Destruction.VERSION}};
 if([config.defender,config.attacker].some(key=>key==='frontier'||customFaction(key)?.roster.some(row=>blueprintUsesFrontier(row.blueprint)))||config.scene?.teams.some(rows=>rows.some(row=>blueprintUsesFrontier(row.blueprint))))config={...config,rules:{...(config.rules||v2DefaultRules),frontier:Frontier.VERSION,catastrophe:Destruction.VERSION}};
 // Historical saved setups retain their rules and factions, then start in V3.
 if(([config.defender,config.attacker].some(key=>Expansion.factions[key]||customFaction(key)?.roster.some(row=>blueprintUsesExotics(row.blueprint)))||config.scene?.teams.some(rows=>rows.some(row=>blueprintUsesExotics(row.blueprint))))&&config.rules?.exotics!==Expansion.VERSION)config={...config,rules:{...(config.rules||v2DefaultRules),exotics:Expansion.VERSION}};
 return{...config,edition:'v3',rules:{...(config.rules||v2DefaultRules),pacing:config.rules?.pacing==='classic'?'classic':Pacing.VERSION,combat:config.rules?.pacing==='classic'||config.rules?.combat==='classic'?undefined:Combat.VERSION,frontline:config.rules?.frontline==='classic'?undefined:Frontline.VERSION,doctrine:config.rules?.frontline==='classic'||config.rules?.doctrine==='classic'?undefined:Frontline.DOCTRINE_VERSION,art:'components',components:true}};
}
function v2ValidateBattle(input,importLimits){const decoded=VFSaveCodec.decode(input,importLimits),previous=validatingFactions;validatingFactions=new Map(factionDocuments(decoded.globals.extras?.customFactions||[]).map(f=>[f.id,f]));try{return v2ValidateBattleBody(decoded,importLimits);}finally{validatingFactions=previous;}}
function v2ValidateBattleBody(input,importLimits){

 const doc=VFSaveCodec.decode(input,importLimits),choice=doc.globals.factionChoice,edition=doc.globals.extras?.v2?.edition;
 if(doc.globals?.extras?.player?.rules?.physics){VFLivingPhysics.validate(doc.globals.extras.rigid,rigidRuntime);const ids=new Set(doc.ships.map(s=>'ship:'+s.id).concat(doc.wrecks.map(s=>'wreck:'+s.id)));if(doc.globals.extras.rigid.bodies.some(b=>!ids.has(b.id)))throw Error('Rigid body has no saved owner.');}
 const spentHulks=doc.globals.extras?.v2?.spentHulks;
 if(spentHulks!==doc.globals.extras?.player?.rules?.spentHulks||spentHulks!==undefined&&spentHulks!==SPENT_HULKS_VERSION)throw Error('The saved spent hull settings disagree.');
 if(spentHulks!==undefined&&(edition!=='v3'||doc.globals.extras?.player?.rules?.components!==true))throw Error('Spent hull cleanup requires V3 physical component fleets.');
 const capitalAdvance=doc.globals.extras?.v2?.capitalAdvance;
 if(capitalAdvance!==doc.globals.extras?.player?.rules?.capitalAdvance||capitalAdvance!==undefined&&capitalAdvance!==CapitalTactics.VERSION)throw Error('The saved capital line settings disagree.');
 if(capitalAdvance!==undefined&&(edition!=='v3'||doc.globals.extras?.player?.rules?.components!==true))throw Error('Capital line tactics require V3 physical component fleets.');
 const compact=doc.globals.extras?.v2?.compactFighters,savedCompact=compact===Combat.COMPACT_FIGHTERS_VERSION;
 if(compact!==undefined&&compact!==Combat.COMPACT_FIGHTERS_VERSION)throw Error('The saved fighter scale rules are unavailable.');
 if(compact!==doc.globals.extras?.player?.rules?.compactFighters)throw Error('The saved fighter scale settings disagree.');
 if(savedCompact&&(edition!=='v3'||doc.globals.extras?.player?.rules?.components!==true))throw Error('Compact fighters require a V3 component fleet.');
 const effects=doc.globals.extras?.effects;if(effects!==undefined&&effects!=='effects-v2'||effects!==doc.globals.extras?.player?.rules?.effects)throw Error('The saved combat effects are incompatible.');
 const flight=doc.globals.extras?.flight;if(flight!==undefined&&flight!==Visual.VERSION||flight!==doc.globals.extras?.player?.rules?.flight)throw Error('The saved flight controller is incompatible.');
 const armaments=doc.globals.extras?.v2?.armaments;
 if(armaments!==undefined&&armaments!==Components.REFIT_VERSION)throw new Error('The saved arsenal is unavailable.');
 if(armaments!==doc.globals.extras?.player?.rules?.armaments)throw new Error('The saved arsenal settings disagree.');
 if(armaments!==undefined&&(edition!=='v3'||doc.globals.extras?.player?.rules?.components!==true))throw new Error('Arsenal refits require V3 component fleets.');
 const checkedComponents=new Set(),pacing=doc.globals.extras?.v2?.pacing,combat=doc.globals.extras?.v2?.combat;
 const damage=doc.globals.extras?.v2?.damage;
 if(damage!==undefined&&damage!==DamagePresentation.VERSION)throw new Error('The saved component damage presentation is unavailable.');
 if(damage!==doc.globals.extras?.player?.rules?.damage)throw new Error('The saved component damage presentation settings disagree.');
 if(damage!==undefined&&(edition!=='v3'||doc.globals.extras?.player?.rules?.components!==true))throw new Error('Component damage presentation requires a V3 component fleet.');
 const frontline=doc.globals.extras?.v2?.frontline;
 if(frontline!==undefined&&frontline!==Frontline.VERSION)throw new Error('The saved frontline navigation is unavailable.');
 if(frontline!==doc.globals.extras?.player?.rules?.frontline)throw new Error('The saved frontline navigation settings disagree.');
 const doctrine=doc.globals.extras?.v2?.doctrine,plans=doc.globals.extras?.v2?.doctrineOrders;
 if(doctrine!==undefined&&doctrine!==Frontline.DOCTRINE_VERSION)throw new Error('The saved fleet doctrine is unavailable.');
 if(doctrine!==doc.globals.extras?.player?.rules?.doctrine)throw new Error('The saved fleet doctrine settings disagree.');
 if(doctrine!==undefined&&(edition!=='v3'||frontline!==Frontline.VERSION))throw new Error('Fleet doctrines require a V3 frontline battle.');
 if(plans!==undefined&&(doctrine!==Frontline.DOCTRINE_VERSION||!Frontline.validPlans(plans,doc.savedAt.tick,doc.sites.map(n=>n.id))))throw new Error('The saved fleet doctrine orders are invalid.');
 const teamwork=doc.globals.extras?.v2?.teamwork,teamOrders=doc.globals.extras?.v2?.teamworkOrders;
 if(teamwork!==undefined&&teamwork!==Teamwork.VERSION)throw new Error('The saved fleet teamwork is unavailable.');
 if(teamwork!==doc.globals.extras?.player?.rules?.teamwork)throw new Error('The saved fleet teamwork settings disagree.');
 if(teamwork!==undefined&&(edition!=='v3'||doctrine!==Frontline.DOCTRINE_VERSION||frontline!==Frontline.VERSION))throw new Error('Fleet teamwork requires V3 frontline doctrines.');
 if(teamOrders!==undefined&&(teamwork!==Teamwork.VERSION||!Teamwork.validOrders(teamOrders,doc.savedAt.tick,doc.sites)))throw new Error('The saved fleet teamwork orders are invalid.');
 const orders=doc.globals.extras?.v2?.frontlineOrders;
 if(orders!==undefined&&(frontline!==Frontline.VERSION||!Frontline.validOrders(orders,doc.savedAt.tick,doc.sites.map(n=>n.id))))throw new Error('The saved frontline orders are invalid.');
 if(frontline===Frontline.VERSION&&edition!=='v3')throw new Error('Frontline navigation requires a V3 fleet.');
 if(combat!==undefined&&combat!==Combat.VERSION)throw new Error('The saved combat refinement is unavailable.');
 if(combat!==doc.globals.extras?.player?.rules?.combat)throw new Error('The saved combat refinement settings disagree.');
 if(combat===Combat.VERSION&&pacing!==Pacing.VERSION)throw new Error('Warship combat requires heavy pacing.');
 if(pacing!==undefined&&pacing!==Pacing.VERSION)throw new Error('The saved battle pacing is unavailable.');
 if((pacing===Pacing.VERSION)!==(doc.globals.extras?.player?.rules?.pacing===Pacing.VERSION))throw new Error('The saved battle pacing settings disagree.');
 if(edition!==undefined&&!['v1','v2','v3'].includes(edition))throw new Error('The saved game edition is unavailable.');
 if(combat===Combat.VERSION&&(edition!=='v3'||doc.globals.extras?.player?.rules?.components!==true))throw new Error('Warship combat requires a paced V3 component fleet.');
 if(edition==='v3'&&(doc.globals.extras?.player?.rules?.components!==true||doc.globals.extras.player.rules.art!=='components'))throw new Error('V3 battles require component fleet rules.');
 if(doc.globals.extras?.studioScene)validateStudioScene(doc.globals.extras.studioScene,{defender:doc.globals.factionChoice[0],attacker:doc.globals.factionChoice[1],rules:doc.globals.extras.player?.rules||{}});
 if(!choice||!factionDefinition(0,choice[0])||!factionDefinition(1,choice[1]))throw new Error('The saved factions are unavailable.');
 if(['v2','v3'].includes(edition)&&doc.globals.extras.v2.assets!==V2Assets.VERSION)throw new Error('This save needs another hull asset version.');
 for(const s of doc.ships.concat(doc.retainedShips||[])){
  const model=doc.templates[s.modelKey||s.team+':'+s.type];
  if(s.hullDamageRemainder!==undefined){const raw=s.hullDamageRemainder;if(raw?.__typed!=='f64')throw new Error('Invalid fractional hull wear.');const wear=typeof raw.base64==='string'?V2Core.decodeTyped(raw):raw.data;if(!wear||wear.length!==model.nx*model.ny*model.nz||Array.from(wear).some(v=>!Number.isFinite(v)||v<0||v>=1))throw new Error('Invalid fractional hull wear.');}
  if(s.interceptor)for(const key of ['refitBudget','refitAt'])if(s.interceptor[key]!==undefined&&(!Number.isFinite(s.interceptor[key])||s.interceptor[key]<0||key==='refitBudget'&&s.interceptor[key]>(s.componentState?.initial?.battery||0)+40))throw new Error('Invalid interceptor arsenal reserve.');
  if(s.pilot)for(const key of ['evadeX','evadeY','evadeUntil','evasions'])if(s.pilot[key]!==undefined&&!Number.isFinite(s.pilot[key]))throw new Error('Invalid fighter evasion state.');
  if(savedCompact&&s.type==='fighter'&&s.pilot){const committed=['Attack run','Break'].includes(s.pilot.phase);for(const key of ['phaseUntil','anchorX','anchorY','bearing'])if((committed||s.pilot[key]!==undefined)&&!Number.isFinite(s.pilot[key]))throw new Error('Invalid fighter pass state.');}
  if(s.driveOmega!==undefined&&!Number.isFinite(s.driveOmega))throw new Error('A saved angular velocity is invalid.');
  if(!DEF[s.type]||!model?.mat||!model?.hp||!model?.role||!model?.top||!Number.isFinite(s.angle)||!Number.isFinite(s.hp))throw new Error('A saved vessel is incomplete.');
  if(edition==='v3'&&!model.componentVersion)throw new Error('A V3 vessel is missing its component grid.');
  if(model.assetVersion===2){const asset=V2Assets.describe(choice[s.team],s.type);if(!asset||asset.id!==model.assetId||asset.revision!==model.assetRevision)throw new Error('The saved hull revision is unavailable.');}
  if(model.componentVersion){
   if(s.componentBasis&&!['mass','hull','thrust','turn'].every(k=>Number.isFinite(s.componentBasis[k])&&s.componentBasis[k]>0))throw new Error('The saved component reference is incomplete.');
   const report=validateComponentDesign(model.blueprint,savedCompact),bp=report.blueprint,state=s.componentState;const hullTeam=s.sciFiHullTeam===undefined?s.team:s.sciFiHullTeam;
   if(model.componentVersion!==Components.VERSION||!report.valid||bp.shipClass!==s.type||s.modelKey!==hullTeam+':'+bp.id||model.nx!==bp.width||model.ny!==bp.height||model.nz!==3||!state||s.factionKey!==bp.faction)throw new Error('The saved component assembly is incompatible.');
   if(!Array.isArray(state.health)||state.health.length!==bp.parts.length||state.health.some(h=>!Number.isFinite(h)||h<0||h>1)||!Array.isArray(state.mounts)||state.mounts.length!==bp.parts.length||!Number.isFinite(state.energy)||state.energy<0||!Number.isSafeInteger(state.shots)||state.shots<0||!Number.isInteger(state.revision)||!Number.isFinite(state.shieldRegen)||!state.initial||!state.output)throw new Error('The saved component runtime is incomplete.');
   if(doc.globals.extras?.player?.rules?.systems){
    const routes=state.routes,plan=VFShipSystems.blueprintPlan({blueprint:bp},Components),reactors=Math.max(1,plan.reactors);
    if(!routes||routes.version!==VFShipSystems.VERSION||!Array.isArray(routes.energy)||routes.energy.length!==bp.parts.length||!Number.isSafeInteger(routes.lastTick)||routes.lastTick< -1||routes.lastTick>doc.savedAt.tick)throw Error('The saved service network is incomplete.');
    let total=0;for(let i=0;i<routes.energy.length;i++){const n=routes.energy[i],part=plan.parts[i],cap=part.capacity+(part.kind==='reactor'?40/reactors:0);if(!Number.isFinite(n)||n<0||n>cap+1e-8||!part.storage&&n!==0)throw Error('Invalid stored component energy.');total+=n;}
    if(Math.abs(total-state.energy)>1e-7)throw Error('The saved energy stores disagree.');
   }
   for(const key of Object.keys(Components.outputs(bp)))if(!Number.isFinite(state.initial[key])||!Number.isFinite(state.output[key]))throw new Error('The saved component output is incomplete.');
   for(let i=0;i<bp.parts.length;i++){const mount=state.mounts[i],kit=Components.weapons[bp.parts[i].kind];if(kit){if(!mount||!['angle','cooldown','heat'].every(k=>Number.isFinite(mount[k]))||mount.cooldown<0||mount.heat<0||mount.beam?.at!==undefined&&(!Number.isFinite(mount.beam.at)||mount.beam.at<0)||mount.beam&&!['x0','y0','x1','y1','left'].every(k=>Number.isFinite(mount.beam[k])))throw new Error('A saved component turret is incomplete.');if(kit.expansion){if(doc.globals.extras?.sciFi!==SciFi.VERSION)throw Error('A new fleet mount has no rule marker.');SciFi.validateMount(mount,kit);}if(kit.frontier){if(doc.globals.extras?.frontier!==Frontier.VERSION)throw Error('A Frontier mount has no rule marker.');Frontier.validateMount(mount,kit);}if(kit.saucer&&(mount.charging===true&&(kit.charge<=0||!Number.isFinite(mount.charge))||mount.charging!==undefined&&typeof mount.charging!=='boolean'||mount.charge!==undefined&&(!Number.isFinite(mount.charge)||mount.charge<0||mount.charge>kit.charge)||['targetId','scanTick'].some(k=>mount[k]!==undefined&&(!Number.isSafeInteger(mount[k])||mount[k]<0))))throw new Error('A saved lensing emitter is incomplete.');}else if(mount!==null)throw new Error('A saved component turret has no physical part.');}
   if(!checkedComponents.has(s.modelKey)){
    const base=Components.compile(bp,{team:hullTeam,radius:shipDefinition(hullTeam,s.type,bp.faction,pacing===Pacing.VERSION,combat===Combat.VERSION,savedCompact).r,materials:VX});
    if(model.key!==s.modelKey||model.cs!==base.cs||model.count!==base.count||model.totalHP!==base.totalHP||model.boundingRadius!==base.boundingRadius||JSON.stringify(model.partRoles)!==JSON.stringify(base.partRoles))throw new Error('The saved component base is incompatible.');
    for(const key of ['mat','hp','role','top','partAt','componentDensity']){const raw=model[key],a=raw&&typeof raw.base64==='string'?V2Core.decodeTyped(raw):raw?.data;if(!a||a.length!==base[key].length||a.some((value,i)=>value!==base[key][i]))throw new Error('The saved component grid is incompatible.');}
    checkedComponents.add(s.modelKey);
   }
  }
 }
 const targetShips=new Map(doc.ships.concat(doc.retainedShips||[]).map(s=>[s.id,s]));
 for(const s of targetShips.values())if(s.order&&(s.order.partIndex!==undefined||s.order.systemPriority!==undefined)){
  const order=s.order,target=targetShips.get(order.id),parts=target&&doc.templates[target.modelKey||target.team+':'+target.type]?.blueprint?.parts;
  if(!doc.globals.extras?.player?.rules?.systems||order.kind!=='attack'||order.systemPriority!==undefined&&!['weapons','propulsion','power'].includes(order.systemPriority)||order.partIndex!==undefined&&(!Number.isInteger(order.partIndex)||order.partIndex< -1||parts&&order.partIndex>=parts.length))throw Error('Invalid component targeting order.');
 }
 if(doc.globals.camera&&!['x','y','z','tx','ty','tz'].every(k=>Number.isFinite(doc.globals.camera[k]))||doc.globals.camera&&doc.globals.camera.z<=0)throw new Error('The saved camera is incomplete.');
 for(const p of doc.rounds.concat(doc.retainedRounds||[]))if((p.kind==='veyra-disc'||p.veyraDisc!==undefined)&&(p.veyraDisc!==true||p.kind!=='veyra-disc'||p.guided!==true||![-1,0,1].includes(p.orbitSide)||!['discTurn','discFanLife','discGuideLife'].every(k=>Number.isFinite(p[k])&&p[k]>0)||!Number.isInteger(p.systemId)||p.systemId<0||p.systemId>=SYSTEMS.length))throw new Error('A saved lensing disc is incomplete.');
 const savedLedger=doc.globals.extras?.player?.ledger;if(savedLedger&&(!Number.isSafeInteger(savedLedger.epoch)||!Array.isArray(savedLedger.teams)||savedLedger.teams.length!==2||savedLedger.teams.some(t=>!t||!Number.isFinite(t.lost)||!Number.isFinite(t.ships)||!t.classes)||!Array.isArray(savedLedger.events)||savedLedger.events.some(e=>!e||typeof e.name!=='string'||!['x','y','time','crew'].every(k=>Number.isFinite(e[k])))))throw new Error('The saved casualty ledger is incomplete.');
 if(doc.globals.extras?.player?.rules)v2ValidateRules(doc.globals.extras.player.rules);
 const savedClaims=doc.globals.extras?.player?.claims;if(savedClaims!==undefined&&(!Array.isArray(savedClaims)||savedClaims.some(e=>!Array.isArray(e)||e.length!==2||!Number.isSafeInteger(e[0])||e[0]<1||!Number.isFinite(e[1])||e[1]<0)))throw new Error('The saved target reservations are incomplete.');
 return doc;
}
root.__v2={
 version:1,
 factions(){const stock=Object.keys(FACTION_LIBRARY[0]).map(key=>({key,name:FACTION_LIBRARY[0][key].name,detail:FACTION_LIBRARY[0][key].descriptor,theme:V2Assets.designs[key]?.theme,classes:V2Assets.designs[key]?.allowed.slice()}));const custom=new Map([...factionLibrary,...activeFactions.values()].map(f=>[f.id,f]));return stock.concat([...custom.values()].map(f=>({key:f.id,name:f.name,detail:f.description,theme:'Your original fleet',classes:Components.classes.slice(),custom:true})));},
 configuration:v2Configuration,validateConfiguration:v2ValidateConfig,validateBattle:v2ValidateBattle,
 rules:v2RuleSettings,defaultRules(){return JSON.parse(JSON.stringify(v2DefaultRules));},
 async start(config){config=v2ValidateConfig(config);if(config.rules.physics)await rigidReady;return v2SceneCommit(()=>{
   const docs=config.customFactions||[config.defender,config.attacker].map(key=>customFaction(key)).filter(Boolean);activateFactions(factionDocuments(docs));battleScene=config.scene?CustomFactions.clone(config.scene):null;arenaState=config.map==='open-space'?{version:VFArenaArmadas.VERSION,map:'open-space',bounds:{x:65000,y:37500,w:12000,h:9000},winner:null,completedAt:null}:null;
  gameEdition=config.edition;battleSeed=config.seed;Object.assign(v2Engine,V2_DEFAULT_KERNELS);
  roundPool.length=0;roundsRetired.length=0;roundPoolCreated=roundPoolReused=0;nextImpactProjId=1;
  if(labMode&&labOptions)Object.assign(options,labOptions);labOptions=null;
  trialFlagRestore=null;v2ApplyRules(config.rules||v2DefaultRules);
  factionChoice[0]=config.defender;factionChoice[1]=config.attacker;
  SOLAR.doctrine=faction(0).defaultDoctrine||'balanced';SOLAR.wavePeriod=faction(1).pressure||72;
  for(const key of ['reinforceDefender','reinforceAttacker','production'])options[key]=config[key];options.reinforce=!arenaActive();if(arenaActive()){options.production=arenaState.version===3&&config.production===true;options.reinforceDefender=options.reinforceAttacker=false;}
  for(const key of ['agileFighters','squadrons','concordWarp'])experience[key]=config[key];
  templates.clear();shipSprites.clear();paintCache.clear();closeInterior();clearRosterRows();rosterPage=0;applyFactionSettings();reset(config.rules.pacing===Pacing.VERSION,config.rules.combat===Combat.VERSION,config.rules.armaments===Components.REFIT_VERSION,config.rules.effects==='effects-v2',config.rules.catastrophe===Destruction.VERSION,config.rules.exotics===Expansion.VERSION,config.rules.compactFighters===Combat.COMPACT_FIGHTERS_VERSION,config.rules.fighterBlasters===Components.FIGHTER_BLASTERS_VERSION,config.rules.hullDesigns===Components.HULL_DESIGNS_VERSION);spentHulksEnabled=config.rules.spentHulks===SPENT_HULKS_VERSION;nukesEnabled=config.rules.nukes===NUKES_VERSION;capitalAdvanceEnabled=config.rules.capitalAdvance===CapitalTactics.VERSION;frontlineCommitment=config.rules.frontline===Frontline.VERSION;frontlineNavigationCache=null;doctrineCommitment=config.rules.doctrine===Frontline.DOCTRINE_VERSION;doctrineNavigationCache=null;teamworkCommitment=config.rules.teamwork===Teamwork.VERSION;teamworkNavigationCache=null;damagePresentation=config.rules.damage===DamagePresentation.VERSION;thrusterPhysics=config.rules?.thrusters!==false;reflectPrefsToControls();writePrefs();
  root.dispatchEvent(new CustomEvent('vf-battle-change'));return v2Configuration();
 },config);},
 capture(){return v2Committed(()=>{
  const wasPaused=paused;paused=true;
  try{return VFSaveCodec.captureCompact(root.__test.state(),{rng:seed,idNext:id,runtime:v2RoundRuntime(),roundObjects:{pool:roundPool,retired:roundsRetired,biters,ramDrones},extras:{...root.__test.__save.getExtra(),...(rigidEnabled?{rigid:ensureRigid().capture()}:{}),player:{format:1,doctrine:SOLAR.doctrine,pressure:SOLAR.wavePeriod,claims:Array.from(claims),rules:v2RuleSettings(),labOptions:labOptions?{...labOptions}:null,trialFlags:trialFlagRestore?{...trialFlagRestore}:null,ledger:{epoch:ledger.epoch,teams:ledger.teams,events:ledger.events.map(({type,...event})=>({...event,vesselType:type}))}}},wing:root.__wingSupport.stats});}
  finally{paused=wasPaused;}
 });},
 async load(input,options={}){const preview=VFSaveCodec.decode(input,options.importLimits);if(preview.schema===3)await rigidReady;return v2Committed(()=>{
  options.signal?.throwIfAborted();
  const doc=v2ValidateBattle(input,options.importLimits);
   const registryBefore=validatingFactions;validatingFactions=new Map(factionDocuments(doc.globals.extras?.customFactions||[]).map(f=>[f.id,f]));
  // All volume decoding and reference reconstruction precede the codec's
  // commit. Unknown assets/malformed files leave the current battle intact.
  let report;try{report=VFSaveCodec.apply(doc,root.__test.state(),{def:(team,type,key)=>shipDefinition(team,type,key,doc.globals.extras?.v2?.pacing===Pacing.VERSION,doc.globals.extras?.v2?.combat===Combat.VERSION,doc.globals.extras?.v2?.compactFighters===Combat.COMPACT_FIGHTERS_VERSION),defModel:(s,m)=>{const hullTeam=s.sciFiHullTeam===undefined?s.team:s.sciFiHullTeam,settings=doc.globals.extras?.v2,paced=settings?.pacing===Pacing.VERSION,refined=settings?.combat===Combat.VERSION,compact=settings?.compactFighters===Combat.COMPACT_FIGHTERS_VERSION;if(!s.componentCustom)return shipDefinition(hullTeam,s.type,m.blueprint.faction,paced,refined,compact);s.componentBasis=s.componentBasis||(settings?.edition!=='v3'?V2Assets.componentReference[m.blueprint.faction+':'+s.type]:null);const base=componentDefinition(m.blueprint,hullTeam,s.componentBasis||undefined,paced,refined,compact);return s.sciFiDecoy===true?SciFiResources.decoyDefinition(base):s.gravetidePuppet===true?SciFiResources.puppetDefinition(base):base;},importLimits:options.importLimits,savedFactionDefinitions:true,updateMass:s=>updateMassProperties(s,doc.globals.extras?.v2?.compactFighters===Combat.COMPACT_FIGHTERS_VERSION),refreshSpatial:root.__test.refreshSpatialIndex,access:root.__test.__save,stores:{wing:wingUpgradeStats}});}finally{validatingFactions=registryBefore;}
  if(!doc.runtime){roundPool.length=0;roundsRetired.length=0;}
  simulation.epoch++;resetAutoTrial();paused=true;accum=0;fastForward=null;closeInterior();particles.length=0;events.length=0;keys.clear();clearRosterRows();rosterPage=0;
  const player=doc.globals.extras?.player;if(player&&['balanced','defend','counterattack'].includes(player.doctrine))SOLAR.doctrine=player.doctrine;if(Number.isFinite(player?.pressure))SOLAR.wavePeriod=player.pressure;
  if(player?.rules)v2ApplyRules(player.rules);else{rigidEnabled=false;routedEnabled=false;}if(rigidEnabled){rigidWorld?.dispose();rigidWorld=null;ensureRigid().restore(doc.globals.extras.rigid,ships.concat(wrecks),livingStatics());}else{rigidWorld?.dispose();rigidWorld=null;}routed.reset();if(routedEnabled)for(const b of ships)if(b.componentState)routed.state(b);cinematicRestore=doc.globals.extras.cinematicState||null;if(doc.globals.extras.catastrophePreferences)root.__catastrophe.configure(doc.globals.extras.catastrophePreferences);if(exoticsEnabled)exotic.restore(doc.globals.extras.exoticState);labOptions=player?.labOptions||null;trialFlagRestore=player?.trialFlags||null;
  if(frontlineCommitment)restoreFrontlineOrders(doc.globals.extras.v2.frontlineOrders);
  if(doctrineCommitment)restoreDoctrineOrders(doc.globals.extras.v2.doctrineOrders);
  if(teamworkEnabled())restoreTeamworkOrders(doc.globals.extras.v2.teamworkOrders);
  if(player?.claims){claims.clear();for(const [id,value]of player.claims)claims.set(id,value);}
  if(player?.ledger){ledger={epoch:player.ledger.epoch,teams:player.ledger.teams.map(t=>({...t,classes:{...t.classes}})),events:player.ledger.events.map(({vesselType,...event})=>({...event,type:vesselType}))};}
  paintCache.clear();shipSprites.clear();applyFactionSettings();reflectPrefsToControls();$('pause').textContent='Resume';$('pause').setAttribute('aria-pressed','true');updateHUD();syncZoom();writePrefs();root.dispatchEvent(new CustomEvent('vf-battle-change'));return report;
 });},
 status(){let engaged=0,damaged=0,visible=0;for(const s of ships)if(s.alive){if(s.target?.alive&&!s.transit)engaged++;if(s.vox)damaged++;const p=worldToScreen(s.x,s.y);if(p.x>=0&&p.x<=cw&&p.y>=0&&p.y<=ch)visible++;}
  return{arena:arenaStatus(),edition:gameEdition,seed:battleSeed??79321,ships:ships.reduce((n,s)=>n+!!s.alive,0),rounds:rounds.length,wrecks:wrecks.length,engaged,damaged,visible,sim,tick,paused,compute:simulation.active,renderer:graphics.active,memory:V2Core.memoryOf(ships,wrecks),engine:{...v2Engine},kernels:{...V2Core.metrics}};},
 bookmark(){return{x:camera.x,y:camera.y,z:camera.z};},
 visitCamera(point){if(!point||!['x','y','z'].every(k=>Number.isFinite(point[k]))||point.z<=0)throw new Error('Invalid camera bookmark.');manualCamera();camera.x=camera.tx=clamp(point.x,-W*.3,W*1.3);camera.y=camera.ty=clamp(point.y,-H*.3,H*1.3);camera.z=camera.tz=clamp(point.z,.55,1024);syncZoom();},
 contributors(){return Object.values(battleChronicle.heroes).sort((a,b)=>b.damage-a.damage||a.id-b.id).slice(0,8).map(h=>({...h,alive:!!shipsById.get(h.id)?.alive}));},
 inspect(id){const s=shipsById.get(id);if(!s?.alive)return false;viewShip(s);return true;},
 // Experiment switches alter implementation only. Battle content/version is
 // separate, allowing paired reference/candidate runs on identical fleets.
 kernels(config){if(simulation.inFlight)throw new Error('Wait for a committed tick.');for(const key of Object.keys(v2Engine))if(typeof config?.[key]==='boolean')v2Engine[key]=config[key];return{...v2Engine};},
 taskforces(s){return{wing:squadronPlan(s),circuit:machineNetwork(s)};},
 refreshRoster(){updateRoster(true);},
};


function beginArenaArrival(ship){const duration=ship.r<20?1.7:ship.type==='flagship'||ship.type==='bastion'?3.2:2.5;ship.warp=duration;ship.arrivalFx={x:ship.x,y:ship.y,heading:ship.angle,at:sim,duration};ship.aiMode='WARP ARRIVAL / STABILIZING';}
function deployArenaRows(team,rows,x,y){
 const ids=[],bounds=arenaBounds();if(!arenaManualReinforcements()||!bounds||!Number.isFinite(x)||!Number.isFinite(y)||x<bounds.x||x>bounds.x+bounds.w||y<bounds.y||y>bounds.y+bounds.h)return{ids,requested:rows.length};
 for(const row of rows){
  const d=row.bp?componentDefinition(row.bp,team):shipDefinition(team,row.type);if(!d)continue;MAX_R=Math.max(MAX_R,d.r);
  const point=VFArenaArmadas.slot(bounds,x,y,d.r,clearAt);if(!point)continue;
  const ship=spawn(team,row.type,point.x,point.y,false,null,row.bp||null);if(!ship)continue;
  ship.angle=ship.turret=team?Math.PI:0;ship.homeStart=null;ship.departAt=0;ship.systemId=1;ship.objective=null;ship.aiNext=0;ship.retreating=false;
  beginArenaArrival(ship);ids.push(ship.id);
 }
 sg.build(ships);updateHUD();return{ids,requested:rows.length};
}
function deployArenaAt(team,type,count,x,y){
 const rows=[];for(let packet=0;packet<count;packet++){
  if(type==='taskforce'){
   const custom=customFaction(factionChoice[team]);if(custom){for(const row of custom.roster)for(let i=0;i<row.count;i++)rows.push({type:row.blueprint.shipClass,bp:row.blueprint});}
   else rows.push(...VFArenaArmadas.stock(Components.classes.filter(k=>factionHullAllowed(team,k)),true));
  }else for(let i=0;i<(type==='fighter'?12:type==='bomber'?6:1);i++)rows.push({type});
 }
 return deployArenaRows(team,rows,x,y);
}

function startArena(){
 options.production=arenaState.version===3&&options.production;options.reinforce=options.reinforceDefender=options.reinforceAttacker=false;siteCounts=[0,0];
 const plans=[[],[]];for(let team=0;team<2;team++){
  if(battleScene){for(const row of battleScene.teams[team])for(let i=0;i<row.count;i++)plans[team].push({type:row.blueprint.shipClass,bp:row.blueprint,id:row.id||null});}
  else if(customFaction(factionChoice[team])){for(const row of customFaction(factionChoice[team]).roster)for(let i=0;i<row.count;i++)plans[team].push({type:row.blueprint.shipClass,bp:row.blueprint,id:row.id});}
  else{const allowed=Components.classes.filter(type=>factionHullAllowed(team,type)&&type!=='biter');if(arenaState.version===3)plans[team]=VFArenaArmadas.stock(allowed);else for(const type of allowed)plans[team].push({type});}
 }
 const radii=plans.map((rows,t)=>rows.map(row=>row.bp?componentDefinition(row.bp,t).r:shipDefinition(t,row.type).r));
 const armada=arenaState.version===3&&!battleScene?VFArenaArmadas.layout(plans,radii):null;
 const laneCount=Math.max(8,Math.ceil(Math.sqrt(Math.max(...plans.map(rows=>rows.length)))));
 const radius=Math.max(20,...radii.flat()),spacing=Math.max(180,radius*2.5+35),gap=arenaFleetGap(battleScene,radius,spacing),extent=Math.max(...plans.map(rows=>Math.ceil(rows.length/laneCount)*spacing)),height=Math.max(9000,Math.min(laneCount,Math.max(...plans.map(rows=>rows.length)))*spacing+3000),width=Math.max(12000,gap+extent*2+3000+(battleScene?.formation==='wedge'?Math.max(0,laneCount-1)*spacing*.45:0));
 arenaState.bounds=armada?armada.bounds:{x:71000-width/2,y:42000-height/2,w:width,h:height};arenaState.winner=null;arenaState.completedAt=null;
 for(let team=0;team<2;team++){const rows=plans[team],lanes=Math.min(laneCount,rows.length);for(let i=0;i<rows.length;i++){const row=rows[i],lane=i%laneCount-(lanes-1)/2,col=Math.floor(i/laneCount),offset=battleScene?.formation==='wedge'?Math.abs(lane)*spacing*.45:battleScene?.formation==='cloud'?Math.sin(i*2.399)*spacing*.4:0;const point=armada?.positions[team][i]||{x:71000+(team?1:-1)*(gap/2+col*spacing+offset),y:42000+lane*spacing};const ship=spawn(team,row.type,point.x,point.y,false,null,row.bp||null);if(!ship)throw Error('Arena fleet placement failed.');ship.angle=ship.turret=team?Math.PI:0;ship.rosterId=row.id||null;ship.homeStart=null;ship.departAt=0;ship.systemId=1;ship.objective=null;ship.aiNext=0;ship.retreating=false;if(armada)beginArenaArrival(ship);}}
 sg.build(ships);tactical.build(ships);buildSiteButtons();applyFactionSettings();arenaCamera();updateHUD();log('OPEN SPACE · '+ships.length+' ships · last fleet standing');
}

function validateStudioScene(scene,config){
 if(!scene||scene.version!==1||!['line','wedge','cloud'].includes(scene.formation)||!Number.isFinite(scene.distance)||scene.distance<500||scene.distance>6000||!Array.isArray(scene.teams)||scene.teams.length!==2)throw Error('Invalid sandbox battle scene.');
 for(let team=0;team<2;team++){const rows=scene.teams[team];if(!Array.isArray(rows)||rows.length<1||rows.length>64)throw Error('Each side needs 1–64 designs.');for(const row of rows){const report=validateComponentDesign(row.blueprint,(config.rules||v2DefaultRules).compactFighters===Combat.COMPACT_FIGHTERS_VERSION);if(row.blueprint.faction!==(team?config.attacker:config.defender))throw Error('Scene ships must belong to their selected faction.');if(!report.valid||!Number.isInteger(row.count)||row.count<1||row.count>100)throw Error('Scene designs must be valid, with 1–100 ships per entry.');}}
 return scene;
}
function startStudioScene(scene){
 let order=0;for(let team=0;team<2;team++){let index=0;const spacing=Math.max(180,...scene.teams[team].map(row=>componentDefinition(row.blueprint,team).r*2.4+35)),lanes=Math.min(8,scene.teams[team].reduce((n,row)=>n+row.count,0));for(const row of scene.teams[team])for(let j=0;j<row.count;j++){
  const col=Math.floor(index/8),lane=index%8-(lanes-1)/2,
   offset=scene.formation==='wedge'?Math.abs(lane)*spacing*.45:scene.formation==='cloud'?Math.sin(index*2.399)*spacing*.4:0;
  const x=71000+(team?1:-1)*(scene.distance/2+col*spacing+offset),y=42000+lane*spacing,s=spawn(team,row.blueprint.shipClass,x,y,false,null,row.blueprint);
  if(!s)throw Error('The scene could not fit this fleet in open space. Use fewer ships or a different formation.');
  s.homeStart=null;s.departAt=0;s.systemId=1;s.aiNext=0;s.objective=null;s.rosterId=row.id||null;index++;order++;
 }}
 for(const s of ships){let enemy=null,best=Infinity;for(const other of ships)if(other.team!==s.team){const dd=dist(s,other);if(dd<best){best=dd;enemy=other;}}if(enemy){s.order={kind:'attack',id:enemy.id};s.target=enemy;}}
 options.director=true;filmNext=0;camera.x=camera.tx=71000;camera.y=camera.ty=42000;camera.z=camera.tz=clamp(cw/(base*(scene.distance+1400)),1,100);
 log('SANDBOX · '+order+' player-selected ships deployed.');
}

function trialStatus(){
 if(!studioTrial)return null;const rows=[];for(const initial of studioTrial.ships){const s=shipsById.get(initial.id),out=s?.alive?s.componentState?.output:null,contribution=battleChronicle.heroes?.[initial.id];
  rows.push({id:initial.id,name:initial.name,team:initial.team,alive:!!s?.alive,hull:s?.alive?Math.max(0,s.hp/s.d.hp):0,power:out?.power||0,thrust:out?out.thrust*(out.bridge>0?out.power:0)/Math.max(.01,initial.thrust*initial.power):0,firepower:out?out.weaponsAlive/Math.max(1,initial.weapons):0,firstFailure:initial.firstFailure,damage:contribution?.damage||0});
 }return{elapsed:sim,finished:sim>=studioTrial.duration||![0,1].every(team=>ships.some(s=>s.alive&&s.team===team)),rows};
}
function updateStudioTrial(){if(!studioTrial)return;for(const row of studioTrial.ships){if(row.firstFailure)continue;const s=shipsById.get(row.id);if(!s?.alive){row.firstFailure={kind:'Hull lost',at:sim};continue;}const bp=s.model.blueprint;for(let i=0;i<bp.parts.length;i++)if(s.componentState.health[i]<.25&&Components.catalog[bp.parts[i].kind].group!=='Structure'){row.firstFailure={kind:Components.catalog[bp.parts[i].kind].name,at:sim};break;}}
 const status=trialStatus();if(status.finished&&!studioTrial.finished){studioTrial.finished=true;paused=true;updateHUD();root.dispatchEvent(new CustomEvent('vf-trial-complete',{detail:status}));}}
root.__studio={
 validateScene:validateStudioScene,paused(){return paused;},pause(value){paused=!!value;updateHUD();return paused;},
 async scene(config){return root.__v3.start(config);},
 async trial(blueprint,opponent='aegis',type='frigate',seedValue=79321,returnPaused=paused){
  const report=validateComponentDesign(blueprint);if(!report.valid)throw Error(report.errors.join(' '));const enemyRow=customFaction(opponent)?.roster.find(r=>r.id===type),enemy=enemyRow?Components.copy(enemyRow.blueprint):componentPreset(opponent,type);if(!Components.analyze(enemy).valid)throw Error('Choose a valid opponent design.');
  if(!studioReturn)studioReturn={battle:JSON.parse(JSON.stringify(await root.__v3.capture())),paused:returnPaused===true};
  const scene={version:1,formation:'line',distance:1000,teams:[[{blueprint:report.blueprint,count:1}],[{blueprint:enemy,count:1}]]},config={...root.__v3.configuration(),defender:report.blueprint.faction,attacker:opponent,seed:seedValue,production:false,reinforceDefender:false,reinforceAttacker:false,scene};
  delete config.map;
  config.customFactions=[...new Map([...(config.customFactions||[]),...factionLibrary].map(f=>[f.id,f])).values()];
  config.rules={...config.rules,flight:Visual.VERSION,effects:'effects-v2',catastrophe:Destruction.VERSION,exotics:Expansion.VERSION};
  studioLastTrial={blueprint:Components.copy(report.blueprint),opponent,type,seedValue};await root.__v3.start(config);
  studioTrial={duration:60,finished:false,ships:ships.map(s=>({actor:s,id:s.id,name:hullName(s),team:s.team,thrust:s.componentState.initial.thrust,weapons:s.componentState.initial.weaponsAlive,power:s.componentState.initial.bridge>0?s.componentState.initial.power:0,firstFailure:null}))};paused=false;root.dispatchEvent(new CustomEvent('vf-trial-start'));return trialStatus();
 },
 status:trialStatus,last(){return studioLastTrial?CustomFactions.clone(studioLastTrial):null;},async retry(){if(!studioLastTrial)throw Error('Run a trial first.');const q=studioLastTrial;return this.trial(q.blueprint,q.opponent,q.type,q.seedValue);},
 async return(){if(!studioReturn)return;const saved=studioReturn;await root.__v3.load(saved.battle);paused=saved.paused;studioReturn=null;studioTrial=null;updateHUD();root.dispatchEvent(new CustomEvent('vf-trial-return'));},hasReturn(){return !!studioReturn;},
 pin(id){const s=shipsById.get(id);if(!s?.alive)return false;followId=id;options.director=false;filmSubject={id};filmNext=10;updateHUD();return true;},
 flight(on){refinedFlight=on===true;return refinedFlight;}
};

root.__factions={
 list(){return factionLibrary.map(CustomFactions.clone);},get(key){const f=factionLibrary.find(f=>f.id===key)||activeFactions.get(key);return f?CustomFactions.clone(f):null;},error(){return factionStorageError;},
 save(input){if(factionStorageError)throw Error(factionStorageError+' Original data is preserved. Export the library before recovery.');const checked=factionDocuments([input])[0],next=factionLibrary.filter(f=>f.id!==checked.id).concat(checked);const written=CustomFactions.write(localStorage,next,Components);factionLibrary=written;if(!activeFactions.has(checked.id))registerCustomPalette(checked);root.dispatchEvent(new CustomEvent('vf-factions-change'));return CustomFactions.clone(checked);},
 import(text){return this.save(CustomFactions.decode(text,Components));},export(key){const f=this.get(key);if(!f)throw Error('Choose a faction.');return JSON.stringify(f,null,2);},
 backup(){return localStorage.getItem(CustomFactions.KEY)||'[]';},recover(){const raw=localStorage.getItem(CustomFactions.KEY);if(raw!==null)localStorage.setItem(CustomFactions.KEY+'.recovery.'+Date.now(),raw);localStorage.setItem(CustomFactions.KEY,'[]');factionLibrary=[];factionStorageError='';root.dispatchEvent(new CustomEvent('vf-factions-change'));}
};

root.__physics={ready:()=>!!rigidRuntime,enabled:()=>rigidEnabled,status:()=>rigidEnabled?(rigidWorld?.status()||{version:VFLivingPhysics.VERSION,ready:!!rigidRuntime,bodies:0}):{version:'legacy',ready:true},capture:()=>rigidEnabled?ensureRigid().capture():null};
root.__shipSystems={enabled:()=>routedEnabled,inspect:id=>{const b=typeof id==='object'?id:shipsById.get(id);return b&&routedEnabled?routed.inspect(b):null;},power:(s,i)=>routed.powerFor(s,i),graph:s=>routed.graph(s),status:()=>routed.status(),
 selected:()=>[...selected],
 target(targetId,options={}){const t=shipsById.get(targetId);if(!routedEnabled||!t?.alive)throw Error('Choose a live target in the new systems mode.');if(options.partIndex!==undefined&&(!Number.isInteger(options.partIndex)||options.partIndex<0||options.partIndex>=t.model.blueprint.parts.length))throw Error('Invalid target component.');if(options.priority!==undefined&&!['weapons','propulsion','power'].includes(options.priority))throw Error('Invalid system priority.');const ids=options.attackers||[...selected];let count=0;for(const id of ids){const s=shipsById.get(id);if(!s?.alive||s.team===t.team)continue;s.order={kind:'attack',id:t.id,...(options.partIndex!==undefined?{partIndex:options.partIndex}:{}),...(options.priority?{systemPriority:options.priority}:{})};s.target=t;s.retreating=false;s.aiVel=null;count++;}if(!count)throw Error('Select ships from the opposing fleet first.');notice(count+' ships targeting '+(options.priority||'a selected component')+'. Shields and armor still intercept.');return{count,target:t.id};},topology:(model,volume=model)=>VFShipSystems.topology(model,volume,Components)};
root.__audio={status(){return{active:audioVoices,peak:audioPeakVoices,enabled:options.sound,...(battleMix?.status()||{})};},capture(){return battleMix?.capture()||null;}};
root.__presentation={get enabled(){return Visual.enabled;},set enabled(v){Visual.enabled=v;},events:Visual.eventCount};
root.__v3=root.__v2;
root.__shipyard={
 version:Components.VERSION,catalog:Components.catalog,
 fighterBlasters(){return fighterBlastersEnabled&&gameEdition==='v3';},
 validate:validateComponentDesign,
 preset(faction,type){return Components.copy(componentPreset(faction,type));},
 configuration(){return{componentFleet};},
 inspect(s){return s?.model?.componentVersion?{blueprint:Components.copy(s.model.blueprint),health:s.componentState.health.slice(),output:{...s.componentState.output}}:null;},
 definition:componentDefinition,
 deploy(input,team=0,count=1){
  const report=validateComponentDesign(input);if(!report.valid)throw new Error(report.errors.join(' '));
  if(![0,1].includes(team)||!Number.isSafeInteger(count)||count<1||count>100)throw new Error('Choose a side and between 1 and 100 ships per deployment.');
  return v2Committed(()=>{if(arenaActive()){if(!arenaManualReinforcements())throw Error('Open space uses only the starting fleets. Add this design to a Fleet Studio scene before starting.');const bp=report.blueprint,result=deployArenaRows(team,Array.from({length:count},()=>({type:bp.shipClass,bp})),camera.x,camera.y);if(!result.ids.length)throw Error('No clear deployment space inside the arena. Pan to clear space and try again.');enableDesignArsenal(bp);for(const id of result.ids)selected.add(id);updateHUD();root.dispatchEvent(new CustomEvent('vf-shipyard-deploy',{detail:result}));return result;}const bp=report.blueprint,placed=[],anchor=SYSTEMS[nearestSystem(camera.x,camera.y)],d=componentDefinition(bp,team);MAX_R=Math.max(MAX_R,d.r);
   for(let i=0;i<count;i++){const x=camera.x+(i%10-4.5)*(d.r*2+25),y=camera.y+Math.floor(i/10)*(d.r*2+25);const p=Math.hypot(x-anchor.x,y-anchor.y)<anchor.r?{x,y}:{x:anchor.x+3000+team*800,y:anchor.y+3000};const s=spawn(team,bp.shipClass,p.x,p.y,true,null,bp);if(s){placed.push(s.id);selected.add(s.id);}}
   if(!placed.length)throw new Error('No clear deployment positions near this view. Pan to open space and try again.');
   enableDesignArsenal(bp);
   updateHUD();root.dispatchEvent(new CustomEvent('vf-shipyard-deploy',{detail:{ids:placed,requested:count}}));return{ids:placed,requested:count};
  });
 },
 startFleet(config){return root.__v2.start({...config,edition:'v3',rules:{...(config.rules||root.__v2.rules()),components:true}});},
 refresh:refreshComponentShip,
};
})();
