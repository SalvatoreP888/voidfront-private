// Frozen VF061 fighter pilot goals, copied verbatim from release commit
// 486f70c436717fd2b3e0b88ae93a1f6dcc5f4b11. Retain this oracle unchanged.
function pilotCombatGoal(s,t,d){
 const p=shipPilot(s),dd=dist(s,t),small=s.r<20,doctrine=pilotDoctrine(s);
 const coordinated=squadronGoal(s,t);if(coordinated)return coordinated;
 const machineGoal=machineCombatGoal(s,t);if(machineGoal)return machineGoal;
 if(p.targetId!==t.id){p.targetId=t.id;p.phase='Approach';p.phaseUntil=0;p.holding=false;p.bearing=Math.atan2(s.y-t.y,s.x-t.x);}
 if(doctrine&&p.tactic!==doctrine.name){p.tactic=doctrine.name;p.holding=false;}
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

function fighterAttackGoal(s,t,d){return humanCombatGoal(s,t,d);}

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
