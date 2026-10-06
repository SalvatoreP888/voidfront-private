/* VF-052: versioned battle pacing. Original definitions remain immutable so
 * archived battles retain their original movement and damage calibration. */
(function(root){'use strict';
 const VERSION='heavy-v1';
 const profiles=Object.freeze({
  fighter:   Object.freeze({speed:.72,acceleration:.70,turn:.85,hull:1,cycle:1}),
  bomber:    Object.freeze({speed:.65,acceleration:.55,turn:.65,hull:1,cycle:1}),
  frigate:   Object.freeze({speed:.62,acceleration:.48,turn:.55,hull:1.25,cycle:1.10}),
  destroyer: Object.freeze({speed:.55,acceleration:.38,turn:.45,hull:1.50,cycle:1.15}),
  cruiser:   Object.freeze({speed:.48,acceleration:.30,turn:.36,hull:1.80,cycle:1.25}),
  battleship:Object.freeze({speed:.42,acceleration:.24,turn:.30,hull:2.20,cycle:1.35}),
  carrier:   Object.freeze({speed:.42,acceleration:.24,turn:.30,hull:2.00,cycle:1.35}),
  flagship:  Object.freeze({speed:.40,acceleration:.22,turn:.28,hull:2.25,cycle:1.35}),
  bastion:   Object.freeze({speed:.38,acceleration:.20,turn:.25,hull:2.30,cycle:1.35}),
  spear:     Object.freeze({speed:.44,acceleration:.26,turn:.32,hull:2.00,cycle:1.30})
 });
 const cache=new WeakMap(),anchors=Object.freeze([5,6,7,8,9]);
 function definition(base,type){
  const p=profiles[type];if(!p)return base;
  let entries=cache.get(base);if(!entries){entries=new Map();cache.set(base,entries);}
  if(!entries.has(type))entries.set(type,{...base,v:base.v*p.speed,a:base.a*p.acceleration,turn:base.turn*p.turn,hp:Math.round(base.hp*p.hull),cd:base.cd*p.cycle});
  return entries.get(type);
 }
 function shotFactor(kind){return kind==='pd'?.70:kind==='rail'||kind==='gauss'||kind==='ancient-energy'?.60:kind==='seeker'||kind==='ramdrone'?.55:.50;}
 function shotSpeed(speed,kind){return speed*shotFactor(kind);}
 function cycle(type,kind){return kind==='pd'||kind==='screen'||kind==='beam'?1:profiles[type]?.cycle||1;}
 function angularControl(angle,vx,vy,facing,maxSpeed,maxTurn,type,agile=false){
  const heavy=profiles[type]?.hull>=1.8;
  // At a firing station, small corrective velocity vectors are not a new
  // heading command. Brake real angular momentum without hunting for a bow.
  const hold=heavy&&Math.hypot(vx,vy)<Math.max(.6,maxSpeed*.20);
  const heading=Number.isFinite(facing)?facing:hold?angle:Math.hypot(vx,vy)>.3?Math.atan2(vy,vx):angle;
  const error=Math.atan2(Math.sin(heading-angle),Math.cos(heading-angle));
  const demand=heavy&&Math.abs(error)<.025?0:error*(heavy?.55:agile?5:3);
  return{omega:Math.max(-maxTurn,Math.min(maxTurn,demand)),damping:heavy?1.8:4};
 }
 const api=Object.freeze({VERSION,profiles,anchors,definition,shotFactor,shotSpeed,cycle,angularControl});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.VFBattlePacing=api;
})(typeof globalThis==='object'?globalThis:this);
