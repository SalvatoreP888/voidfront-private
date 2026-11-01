from pathlib import Path

changes={}
def edit(path, old, new, expected=1):
 p=Path(path);s=changes.get(path,p.read_text(encoding='utf-8'))
 if s.count(old)!=expected:raise RuntimeError(f'{path}: expected {expected}, got {s.count(old)} for {old[:80]}')
 changes[path]=s.replace(old,new)
p='modular/js/03-main.js'
edit(p,"const NextGraphics=window.VFNextGraphics;let nextGraphicsStyle='classic';", """const NextGraphics=window.VFNextGraphics;let nextGraphicsStyle='classic';
const SimulationNext=window.VFSimulationNext;
let simulationNextEnabled=false;
const nextSimStats={aims:0,flight:0,decisions:0,contacts:0};
const NEXT_SIM_REASON='Simulation Next v1: CPU-authoritative combat, flight, AI and convex contacts. WebGPU rendering remains available; Next compute is not GPU-qualified.';""")
# Preserve the original reference path byte for byte when version absent.
edit(p,'function aimVector(s,t,speed,mx=s.x,my=s.y){',"""function aimVector(s,t,speed,mx=s.x,my=s.y){
 if(simulationNextEnabled){
  const point=catastropheEnabled||exoticsEnabled?expansionPointVelocity(s,{x:mx,y:my}):{x:s.vx,y:s.vy};
  nextSimStats.aims++;
  return SimulationNext.intercept(t.x-mx,t.y-my,t.vx-point.x,t.vy-point.y,speed,battlePacing?120:40);
 }
""")
edit(p,'const val=dd*w*(.75+.25*o.structure)*(1+Math.max(0,reservation-o.hp*.75)/Math.max(80,o.hp));','const val=dd*w*(.75+.25*o.structure)*(1+Math.max(0,reservation-o.hp*.75)/Math.max(80,o.hp))*(simulationNextEnabled?SimulationNext.targetFactor(s,o):1);')
edit(p,'const goal=legacyPilotCombatGoal(s,t,d);return capitalCombatGoal(s,t,d,goal)||goal;',"""const goal=legacyPilotCombatGoal(s,t,d),baseGoal=capitalCombatGoal(s,t,d,goal)||goal;
 if(simulationNextEnabled&&capitalLineEligible(s)&&CapitalTactics.adjustable(s.pilot?.phase)){
  nextSimStats.decisions++;const next=SimulationNext.tacticalGoal(s,t,d,baseGoal);
  if(next.reason)s.aiMode=next.reason;return next;
 }
 return baseGoal;""")
edit(p,'const r=(!refinedFlight&&tickEngineReady())?thrustNumbers(s,velocity,facing):thrustNumbersJS(s,velocity,facing);','const r=(!simulationNextEnabled&&!refinedFlight&&tickEngineReady())?thrustNumbers(s,velocity,facing):thrustNumbersJS(s,velocity,facing);')
old='const response=refinedFlight?(s.r>=20?2.2:5.8):1/DT;let ax=refinedFlight?(velocity.vx-s.vx)*response:(velocity.vx-s.vx)/DT,ay=refinedFlight?(velocity.vy-s.vy)*response:(velocity.vy-s.vy)/DT;const length=Math.hypot(ax,ay);if(length>acceleration){ax*=acceleration/length;ay*=acceleration/length;}'
edit(p,old,old+"\n if(simulationNextEnabled){nextSimStats.flight++;const demand=SimulationNext.acceleration(s.vx,s.vy,velocity.vx,velocity.vy,acceleration,DT,s.r>=20);ax=demand.x;ay=demand.y;}")
edit(p,'if(refinedFlight)torque=Visual.flight(s.angle,heading,driveOmega,turn,inertia,cached.drive.torqueScale,s.r>=20);',"if(simulationNextEnabled)torque=SimulationNext.torque(s.angle,heading,driveOmega+(s.impactSpin||0),turn,inertia,cached.drive.torqueScale,DT,s.r>=20);\n else if(refinedFlight)torque=Visual.flight(s.angle,heading,driveOmega,turn,inertia,cached.drive.torqueScale,s.r>=20);")
edit(p,'const spin=driveOmega+force.torque/inertia*DT,impactSpin=(s.impactSpin||0)*(s.systems.engine===1?FULL_ENGINE_SPIN_DAMPING:Math.exp(-DT*.8*s.systems.engine));','const spin=driveOmega+force.torque/inertia*DT,impactSpin=(s.impactSpin||0)*(simulationNextEnabled?1:(s.systems.engine===1?FULL_ENGINE_SPIN_DAMPING:Math.exp(-DT*.8*s.systems.engine)));')
# Preserve point-impulse angular momentum in the new rules; old saves keep caps.
edit(p,'if(s.isWreck)s.w=clamp((s.w||0)+torque,-2,2);else{',"if(s.isWreck)s.w=simulationNextEnabled?(s.w||0)+torque:clamp((s.w||0)+torque,-2,2);else{")
edit(p,'const old=s.impactSpin||0;s.impactSpin=clamp(old+torque,-1.4,1.4);',"const old=s.impactSpin||0;s.impactSpin=simulationNextEnabled?old+torque:clamp(old+torque,-1.4,1.4);")
# The new narrowphase owns contact resolution only in explicitly versioned battles.
edit(p,'function separateShips(){',"""function separateNextShips(){
 // Spatial candidates are rebuilt between solver passes. No actor-count cap,
 // invisible-unit shortcut, skipped tick or collision-result truncation.
 for(let pass=0;pass<3;pass++){
  sg.build(ships);let contacts=0;
  for(const a of ships){
   if(!a.alive||a.transit||a.warp>0)continue;
   for(const bucket of sg.nearBuckets(a.x,a.y,a.r+MAX_R+4,contactBuckets))for(const b of bucket){
    if(b.id<=a.id||!b.alive||b.transit||b.warp>0||Math.hypot(b.x-a.x,b.y-a.y)>a.r+b.r+2)continue;
    const hit=SimulationNext.manifold(SimulationNext.transform(SimulationNext.hull(hullData(a)),a),SimulationNext.transform(SimulationNext.hull(hullData(b)),b));
    if(!hit)continue;
    const result=SimulationNext.resolve(a,b,hit);contacts++;nextSimStats.contacts++;
    for(const [body,delta]of [[a,result.a],[b,result.b]]){
     moveSafe(body,delta.x,delta.y,false);
     body.vx+=delta.vx;body.vy+=delta.vy;body.impactSpin=(body.impactSpin||0)+delta.w;
     body.omega=(body.driveOmega||0)+(body.impactSpin||0);body.omegaImpactSpin=body.impactSpin;
     steeringKernel.observe(body);
    }
   }
  }
  if(!contacts)break;
 }
 sg.build(ships);
}
function separateShips(){
 if(simulationNextEnabled)return separateNextShips();""")
# Keep the proven original compute path separate from the new collision semantics.
edit(p,"simulation.preference=['auto','webgpu','cpu'].includes(preference)?preference:'auto';const token=++simulation.token;resetAutoTrial();", "simulation.preference=['auto','webgpu','cpu'].includes(preference)?preference:'auto';const token=++simulation.token;resetAutoTrial();\n if(simulationNextEnabled){simulation.preference='cpu';cpuSimulation(NEXT_SIM_REASON);return;}")
edit(p,'async function maybeReprobeGPU(){','async function maybeReprobeGPU(){\n if(simulationNextEnabled)return;')
edit(p,'function requestResident(){','function requestResident(){\n if(simulationNextEnabled)return{granted:false,mode:\'cpu\',reason:NEXT_SIM_REASON};')
# Both rules and redundant snapshot version marker must agree before commit.
old="...(spentHulksEnabled&&gameEdition==='v3'?{spentHulks:SPENT_HULKS_VERSION}:{})"
edit(p,old,"...(simulationNextEnabled&&gameEdition==='v3'?{simulationNext:SimulationNext.VERSION}:{}),"+old,2)
edit(p,'function v2ValidateRules(rules){',"""function v2ValidateRules(rules){
 if(rules?.simulationNext!==undefined&&(rules.simulationNext!==SimulationNext.VERSION||rules.components!==true||rules.thrusters!==true||rules.pilots!=='tactical'))throw Error('Simulation Next requires its supported version, component thrusters and tactical pilots.');""")
edit(p,'function v2ApplyRules(rules){',"""function v2ApplyRules(rules){
 simulationNextEnabled=rules.simulationNext===SimulationNext.VERSION;
 SimulationNext.resetCaches();for(const key of Object.keys(nextSimStats))nextSimStats[key]=0;
 if(simulationNextEnabled){simulation.token++;simulation.preference='cpu';cpuSimulation(NEXT_SIM_REASON);}
""")
edit(p,"setExtra(v){if(!v||typeof v!=='object')return;ensureExpansionRuntime();", "setExtra(v){if(!v||typeof v!=='object')return;simulationNextEnabled=v.v2?.simulationNext===SimulationNext.VERSION;SimulationNext.resetCaches();ensureExpansionRuntime();")
edit(p,'function v2RoundRuntime(){',"root.__simulationNext={version:SimulationNext.VERSION,status:()=>({enabled:simulationNextEnabled,backend:simulation.active,qualifiedGpu:false,calls:{...nextSimStats}})};\nfunction v2RoundRuntime(){")
p='modular/js/05-save-codec.js'
edit(p,'var spentHulks=extras.v2 && extras.v2.spentHulks;',"""var nextSimulation=extras.v2 && extras.v2.simulationNext;
    if(nextSimulation!==rules.simulationNext || nextSimulation!==undefined && nextSimulation!=='simulation-next-v1')fail('VF_SAVE_SIMULATION_NEXT','incompatible Simulation Next rules');
    if(nextSimulation!==undefined && (extras.v2.edition!=='v3' || rules.components!==true || rules.thrusters!==true || rules.pilots!=='tactical'))fail('VF_SAVE_SIMULATION_NEXT','Simulation Next requires V3 thrusters and tactical pilots');
    var spentHulks=extras.v2 && extras.v2.spentHulks;""")
p='modular/js/08-v2-ui.js'
edit(p,'<div class="v2-battle-options">','<div class="v2-battle-options"><label class="v2-check" title="New versioned CPU combat, flight, tactical AI and convex contact physics. Older saves stay unchanged."><input type="checkbox" id="v2SimulationNext">Simulation Next · CPU preview</label>')
edit(p,"const rules={...draftRules,pilots:$('v2Pilots').value,", "const rules={...draftRules,simulationNext:$('v2SimulationNext').checked?VFSimulationNext.VERSION:undefined,thrusters:$('v2SimulationNext').checked?true:draftRules.thrusters,pilots:$('v2SimulationNext').checked?'tactical':$('v2Pilots').value,")
edit(p,"draftRules=JSON.parse(JSON.stringify(config.rules));$('v2Flight').checked", "draftRules=JSON.parse(JSON.stringify(config.rules));$('v2SimulationNext').checked=draftRules.simulationNext===VFSimulationNext.VERSION;$('v2Flight').checked")
p='modular/index.html'
edit(p,'<script src="js/42-graphics-next.js"></script>','<script src="js/42-graphics-next.js"></script>\n<script src="js/43-simulation-next.js"></script>')
p='tools/build_monolith.py'
old='    ("js", "js/42-graphics-next.js", \'<script src="{rel}"></script>\'),'
edit(p,old,old+'\n    ("js", "js/43-simulation-next.js", \'<script src="{rel}"></script>\'),')
p='tools/test-manifest.mjs'
edit(p,"'asset_recipes','graphics_next','pixelship_bridge'","'asset_recipes','graphics_next','simulation_next','pixelship_bridge'")

for path,content in changes.items():Path(path).write_text(content,encoding='utf-8',newline='\n')
