/* Contact-relative capital lines. Pure goals only; the existing fixed-step
 * steering, thrust, collision and turn controllers own all physical motion. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFCapitalTactics=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='capital-line-v1',clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function eligible(s){return s.r>=20&&s.type!=='fighter'&&s.type!=='bomber'&&!s.sciFiDrone;}
 function guardian(s){return s.type==='carrier'||s.droneTender||s.biterBroodship;}
 function spacing(s,t,d,doctrine){
  const factor=.35+clamp((doctrine?.range??.58)-.58,-.25,.25)*.3;
  const clearance=s.r+t.r+220,front=clamp(d.range*factor,900,1800),rear=guardian(s)?Math.max(260,s.r*2):0;
  // Compact custom guns must still reach the contact. If their range cannot
  // span both hulls plus the safe gap, safety wins over an impossible shot.
  const weaponReach=Math.max(0,d.range+t.r-1);
  return Math.max(clearance,Math.min(front+rear,weaponReach));
 }
 // Only ordinary stations are compressed. Committed maneuvers and support
 // stations retain their full original goal and all original phase memory.
 const linePhases=new Set(['Approach','Reposition','Hold range','Establish accelerator line','Accelerator firing lane','Form siege wall','Hold siege wall','Shield-led approach','Shield-led volley','Coalition flank','Erode the shielded screen','Cultivate breached survivor','Disable and breach','Converge on contact','Powered grapple line']);
 function adjustable(phase){return linePhases.has(phase);}
 function tighten(s,t,d,doctrine,phase,base,escort=null){
  if(!eligible(s)||!t?.alive||!base||!adjustable(phase))return base;
  const dx=base.x-t.x,dy=base.y-t.y,extent=Math.hypot(dx,dy),reach=spacing(s,t,d,doctrine);
  if(!(extent>reach))return base;
  // Keep the faction's exact approach bearing, including its flank direction.
  // Only an excessive station radius is reduced; no phase or anchor is edited.
  const factor=reach/extent;let x=t.x+dx*factor,y=t.y+dy*factor;
  if(guardian(s)&&escort?.alive&&escort!==s&&escort.team===s.team&&!escort.transit&&escort.warp<=0&&escort.r>=20){
   const ex=t.x-escort.x,ey=t.y-escort.y,ed=Math.hypot(ex,ey);
   if(ed>0&&ed<reach*1.6){const back=s.r+escort.r+260;x=escort.x-ex/ed*back;y=escort.y-ey/ed*back;}
  }
  return{...base,x,y};
 }
 function facing(s,t,range,rotation,broadside,side=1){
  const angle=Math.atan2(t.y-s.y,t.x-s.x);
  if(rotation!==null)return angle-rotation*Math.PI/2;
  if(broadside&&Math.hypot(t.x-s.x,t.y-s.y)<range*1.8)return angle+side*Math.PI/2;
  return null;
 }
 return Object.freeze({VERSION,eligible,guardian,spacing,adjustable,tighten,facing});
});
