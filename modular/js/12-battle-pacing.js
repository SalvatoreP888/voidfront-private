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
 // BEGIN GENERATED PACING WASM
 // Source SHA-256: a4b4e9951c30ff0b92c38dd756605b09da3e9d8adf5921b1aed64ecfbc50dc69; cargo 1.99.1 (5f94df478 2026-08-27); wasm32-unknown-unknown release (opt-level 3, fat LTO, panic=abort); no fast-math.
 const PACING_WASM=new Uint8Array([0,97,115,109,1,0,0,0,1,72,8,96,2,124,124,1,124,96,1,124,1,124,96,0,0,96,9,124,124,124,124,124,124,127,127,127,0,96,10,124,124,124,124,124,124,127,127,124,127,1,127,96,5,124,124,124,124,127,1,124,96,14,124,124,124,124,124,124,124,124,127,127,124,124,124,127,1,127,96,0,1,127,2,73,5,2,118,102,10,101,120,97,99,116,72,121,112,111,116,0,0,2,118,102,10,101,120,97,99,116,65,116,97,110,50,0,0,2,118,102,8,101,120,97,99,116,83,105,110,0,1,2,118,102,8,101,120,97,99,116,67,111,115,0,1,3,101,110,118,5,97,98,111,114,116,0,2,3,7,6,3,4,5,6,7,7,5,3,1,0,1,7,119,7,6,109,101,109,111,114,121,2,0,15,97,110,103,117,108,97,114,95,99,111,110,116,114,111,108,0,5,14,99,97,112,105,116,97,108,95,102,97,99,105,110,103,0,6,15,99,97,112,105,116,97,108,95,115,112,97,99,105,110,103,0,7,15,99,97,112,105,116,97,108,95,116,105,103,104,116,101,110,0,8,15,118,102,95,100,111,99,116,114,105,110,101,95,97,98,105,0,9,17,118,102,95,114,101,115,101,114,118,101,100,95,98,101,108,111,119,0,10,10,166,18,6,183,7,1,2,124,2,64,32,8,65,127,76,13,0,32,1,32,2,16,128,128,128,128,0,33,9,2,64,2,64,2,64,32,6,13,0,32,3,189,66,1,134,66,255,255,255,255,255,255,255,111,88,13,2,32,0,33,3,32,9,68,51,51,51,51,51,51,211,63,100,13,1,12,2,11,2,64,2,64,32,4,68,154,153,153,153,153,153,201,63,162,34,4,32,4,97,13,0,68,0,0,0,0,0,0,248,127,33,10,12,1,11,68,51,51,51,51,51,51,227,63,33,10,32,4,68,51,51,51,51,51,51,227,63,99,13,0,32,4,33,10,11,32,3,189,66,1,134,66,255,255,255,255,255,255,255,111,88,13,1,32,0,33,3,32,9,68,51,51,51,51,51,51,211,63,100,69,13,1,32,0,33,3,32,9,32,10,99,13,1,11,32,2,32,1,16,129,128,128,128,0,33,3,11,32,3,32,0,161,34,3,16,130,128,128,128,0,32,3,16,131,128,128,128,0,16,129,128,128,128,0,33,3,2,64,2,64,32,6,69,13,0,68,0,0,0,0,0,0,248,127,33,2,68,205,204,204,204,204,204,252,63,33,4,32,5,32,5,98,68,0,0,0,0,0,0,0,0,32,3,68,154,153,153,153,153,153,225,63,162,32,3,153,68,154,153,153,153,153,153,153,63,99,27,34,1,32,1,98,114,13,1,32,5,154,33,0,32,5,33,3,2,64,32,5,32,1,99,13,0,2,64,32,1,32,5,99,69,13,0,32,1,33,3,12,1,11,2,64,32,5,68,0,0,0,0,0,0,0,0,97,13,0,32,1,33,3,12,1,11,2,64,32,1,68,0,0,0,0,0,0,0,0,97,13,0,32,1,33,3,12,1,11,68,0,0,0,0,0,0,0,128,33,3,32,5,189,66,0,82,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,1,189,80,27,33,3,11,32,3,32,3,98,32,0,32,0,98,114,13,1,2,64,32,3,32,0,99,69,13,0,32,0,33,2,12,2,11,2,64,32,3,32,0,100,69,13,0,32,3,33,2,12,2,11,2,64,32,5,68,0,0,0,0,0,0,0,0,97,13,0,32,3,33,2,12,2,11,2,64,32,3,68,0,0,0,0,0,0,0,0,97,13,0,32,3,33,2,12,2,11,2,64,32,5,189,66,128,128,128,128,128,128,128,128,128,127,82,13,0,68,0,0,0,0,0,0,0,0,33,2,12,2,11,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,3,189,80,27,33,2,12,1,11,68,0,0,0,0,0,0,248,127,33,2,68,0,0,0,0,0,0,16,64,33,4,32,5,32,5,98,68,0,0,0,0,0,0,20,64,68,0,0,0,0,0,0,8,64,32,7,27,32,3,162,34,1,32,1,98,114,13,0,32,5,154,33,0,32,5,33,3,2,64,32,5,32,1,99,13,0,2,64,32,1,32,5,99,69,13,0,32,1,33,3,12,1,11,2,64,32,5,68,0,0,0,0,0,0,0,0,97,13,0,32,1,33,3,12,1,11,2,64,32,1,68,0,0,0,0,0,0,0,0,97,13,0,32,1,33,3,12,1,11,68,0,0,0,0,0,0,0,128,33,3,32,5,189,66,0,82,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,1,189,80,27,33,3,11,32,3,32,3,98,32,0,32,0,98,114,13,0,2,64,32,3,32,0,99,69,13,0,32,0,33,2,12,1,11,2,64,32,3,32,0,100,69,13,0,32,3,33,2,12,1,11,2,64,32,5,68,0,0,0,0,0,0,0,0,97,13,0,32,3,33,2,12,1,11,2,64,32,3,68,0,0,0,0,0,0,0,0,97,13,0,32,3,33,2,12,1,11,2,64,32,5,189,66,128,128,128,128,128,128,128,128,128,127,82,13,0,68,0,0,0,0,0,0,0,0,33,2,12,1,11,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,3,189,80,27,33,2,11,32,8,32,4,57,3,8,32,8,32,2,57,3,0,15,11,16,132,128,128,128,0,0,11,169,1,0,2,64,2,64,2,64,2,64,32,9,65,127,76,13,0,32,3,32,1,161,34,1,32,2,32,0,161,34,0,16,129,128,128,128,0,33,2,32,6,13,1,68,0,0,0,0,0,0,0,0,33,3,65,0,33,6,32,7,69,13,3,32,0,32,1,16,128,128,128,128,0,32,4,68,205,204,204,204,204,204,252,63,162,99,69,13,3,32,8,68,24,45,68,84,251,33,9,64,162,68,0,0,0,0,0,0,224,63,162,32,2,160,33,3,12,2,11,16,132,128,128,128,0,0,11,32,2,32,5,68,24,45,68,84,251,33,9,192,162,68,0,0,0,0,0,0,224,63,162,160,33,3,11,65,1,33,6,11,32,9,32,3,57,3,0,32,6,11,243,3,1,2,124,68,0,0,0,0,0,0,248,127,33,5,68,0,0,0,0,0,0,248,127,33,6,2,64,32,3,68,143,194,245,40,92,143,226,191,160,34,3,32,3,98,13,0,2,64,32,3,68,0,0,0,0,0,0,208,63,100,69,13,0,68,51,51,51,51,51,51,219,63,33,6,12,1,11,2,64,32,3,68,0,0,0,0,0,0,208,191,99,69,13,0,68,153,153,153,153,153,153,209,63,33,6,12,1,11,32,3,68,51,51,51,51,51,51,211,63,162,68,102,102,102,102,102,102,214,63,160,33,6,11,2,64,32,2,32,6,162,34,3,32,3,98,13,0,68,0,0,0,0,0,32,156,64,33,5,32,3,68,0,0,0,0,0,32,156,64,100,13,0,68,0,0,0,0,0,32,140,64,33,5,32,3,68,0,0,0,0,0,32,140,64,99,13,0,32,3,33,5,11,2,64,2,64,32,4,13,0,68,0,0,0,0,0,0,0,0,33,3,12,1,11,2,64,32,0,32,0,160,34,6,32,6,97,13,0,68,0,0,0,0,0,0,248,127,33,3,12,1,11,68,0,0,0,0,0,64,112,64,33,3,32,6,68,0,0,0,0,0,64,112,64,99,13,0,32,6,33,3,11,68,0,0,0,0,0,0,248,127,33,6,2,64,32,1,32,2,160,68,0,0,0,0,0,0,240,191,160,34,2,32,2,98,13,0,32,5,32,3,160,34,5,32,5,98,13,0,32,0,32,1,160,68,0,0,0,0,0,128,107,64,160,34,3,32,3,98,13,0,2,64,32,3,32,5,68,0,0,0,0,0,0,0,0,32,2,32,2,68,0,0,0,0,0,0,0,0,101,27,34,2,32,5,32,2,99,27,34,2,100,69,13,0,32,3,15,11,2,64,32,2,32,3,100,69,13,0,32,2,15,11,2,64,32,3,68,0,0,0,0,0,0,0,0,97,13,0,32,2,15,11,2,64,32,2,68,0,0,0,0,0,0,0,0,97,13,0,32,2,15,11,68,0,0,0,0,0,0,0,0,33,6,32,3,189,80,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,2,189,80,27,33,6,11,32,6,11,188,5,3,5,124,1,127,1,126,2,64,32,13,65,127,76,13,0,68,0,0,0,0,0,0,248,127,33,14,32,4,32,6,161,34,15,32,5,32,7,161,34,16,16,128,128,128,128,0,33,17,68,0,0,0,0,0,0,248,127,33,18,2,64,32,3,68,143,194,245,40,92,143,226,191,160,34,3,32,3,98,13,0,2,64,32,3,68,0,0,0,0,0,0,208,63,100,69,13,0,68,51,51,51,51,51,51,219,63,33,18,12,1,11,2,64,32,3,68,0,0,0,0,0,0,208,191,99,69,13,0,68,153,153,153,153,153,153,209,63,33,18,12,1,11,32,3,68,51,51,51,51,51,51,211,63,162,68,102,102,102,102,102,102,214,63,160,33,18,11,2,64,32,2,32,18,162,34,3,32,3,98,13,0,68,0,0,0,0,0,32,156,64,33,14,32,3,68,0,0,0,0,0,32,156,64,100,13,0,68,0,0,0,0,0,32,140,64,33,14,32,3,68,0,0,0,0,0,32,140,64,99,13,0,32,3,33,14,11,2,64,2,64,32,8,13,0,68,0,0,0,0,0,0,0,0,33,3,12,1,11,2,64,32,0,32,0,160,34,18,32,18,97,13,0,68,0,0,0,0,0,0,248,127,33,3,12,1,11,68,0,0,0,0,0,64,112,64,33,3,32,18,68,0,0,0,0,0,64,112,64,99,13,0,32,18,33,3,11,65,0,33,19,2,64,32,1,32,2,160,68,0,0,0,0,0,0,240,191,160,34,2,32,2,98,13,0,32,14,32,3,160,34,14,32,14,98,13,0,32,0,32,1,160,68,0,0,0,0,0,128,107,64,160,34,3,32,3,98,13,0,2,64,32,3,32,14,68,0,0,0,0,0,0,0,0,32,2,32,2,68,0,0,0,0,0,0,0,0,101,27,34,2,32,14,32,2,99,27,34,2,100,13,0,2,64,32,2,32,3,100,69,13,0,32,2,33,3,12,1,11,2,64,32,3,68,0,0,0,0,0,0,0,0,97,13,0,32,2,33,3,12,1,11,2,64,32,2,68,0,0,0,0,0,0,0,0,97,13,0,32,2,33,3,12,1,11,32,3,189,33,20,68,0,0,0,0,0,0,0,0,33,3,32,20,80,13,0,68,0,0,0,0,0,0,0,0,68,0,0,0,0,0,0,0,128,32,2,189,80,27,33,3,11,32,17,32,3,100,69,13,0,32,7,32,16,32,3,32,17,163,34,2,162,160,33,5,32,6,32,15,32,2,162,160,33,4,65,1,33,19,32,8,69,13,0,32,9,69,13,0,32,6,32,10,161,34,14,32,7,32,11,161,34,1,16,128,128,128,128,0,34,2,68,0,0,0,0,0,0,0,0,100,69,13,0,32,2,32,3,68,154,153,153,153,153,153,249,63,162,99,69,13,0,32,11,32,0,32,12,160,68,0,0,0,0,0,64,112,64,160,34,3,32,1,32,2,163,162,161,33,5,32,10,32,3,32,14,32,2,163,162,161,33,4,11,32,13,32,5,57,3,8,32,13,32,4,57,3,0,32,19,15,11,16,132,128,128,128,0,0,11,4,0,65,1,11,8,0,65,128,128,129,128,0,11,0,148,3,4,110,97,109,101,0,30,29,118,102,95,107,101,114,110,101,108,115,95,100,111,99,116,114,105,110,101,95,119,97,115,109,46,119,97,115,109,1,236,2,11,0,51,95,82,78,118,78,116,67,115,100,86,112,120,65,57,81,69,120,108,122,95,49,48,118,102,95,107,101,114,110,101,108,115,50,106,115,49,52,105,109,112,111,114,116,101,100,95,104,121,112,111,116,1,51,95,82,78,118,78,116,67,115,100,86,112,120,65,57,81,69,120,108,122,95,49,48,118,102,95,107,101,114,110,101,108,115,50,106,115,49,52,105,109,112,111,114,116,101,100,95,97,116,97,110,50,2,49,95,82,78,118,78,116,67,115,100,86,112,120,65,57,81,69,120,108,122,95,49,48,118,102,95,107,101,114,110,101,108,115,50,106,115,49,50,105,109,112,111,114,116,101,100,95,115,105,110,3,49,95,82,78,118,78,116,67,115,100,86,112,120,65,57,81,69,120,108,122,95,49,48,118,102,95,107,101,114,110,101,108,115,50,106,115,49,50,105,109,112,111,114,116,101,100,95,99,111,115,4,50,95,82,78,118,67,115,53,120,120,116,110,112,112,53,71,99,113,95,50,52,118,102,95,107,101,114,110,101,108,115,95,100,111,99,116,114,105,110,101,95,119,97,115,109,53,97,98,111,114,116,5,15,97,110,103,117,108,97,114,95,99,111,110,116,114,111,108,6,14,99,97,112,105,116,97,108,95,102,97,99,105,110,103,7,15,99,97,112,105,116,97,108,95,115,112,97,99,105,110,103,8,15,99,97,112,105,116,97,108,95,116,105,103,104,116,101,110,9,15,118,102,95,100,111,99,116,114,105,110,101,95,97,98,105,10,17,118,102,95,114,101,115,101,114,118,101,100,95,98,101,108,111,119,0,77,9,112,114,111,100,117,99,101,114,115,2,8,108,97,110,103,117,97,103,101,1,4,82,117,115,116,0,12,112,114,111,99,101,115,115,101,100,45,98,121,1,5,114,117,115,116,99,29,49,46,57,57,46,49,32,40,53,56,99,102,56,102,57,99,51,32,50,48,50,54,45,49,48,45,49,51,41,0,148,1,15,116,97,114,103,101,116,95,102,101,97,116,117,114,101,115,8,43,11,98,117,108,107,45,109,101,109,111,114,121,43,15,98,117,108,107,45,109,101,109,111,114,121,45,111,112,116,43,22,99,97,108,108,45,105,110,100,105,114,101,99,116,45,111,118,101,114,108,111,110,103,43,10,109,117,108,116,105,118,97,108,117,101,43,15,109,117,116,97,98,108,101,45,103,108,111,98,97,108,115,43,19,110,111,110,116,114,97,112,112,105,110,103,45,102,112,116,111,105,110,116,43,15,114,101,102,101,114,101,110,99,101,45,116,121,112,101,115,43,8,115,105,103,110,45,101,120,116]);
 // END GENERATED PACING WASM
 // The angular controller above stays the untouched reference and fallback.
 // Everything below runs it as WebAssembly when the device provides it (the
 // same pattern as 10-component-core.js): the Rust doctrine kernel — the one
 // artifact also embedded in 39-capital-tactics.js, each file loading its own
 // instance — receives only the numbers the reference reads plus `heavy`
 // resolved exactly as `profiles[type]?.hull>=1.8` and `agile` as a
 // truthiness bit, and any input it refuses goes straight back to the
 // reference body. `kernels()` reports what actually answered;
 // `?pacing-kernel=js` or VF_DISABLE_PACING_KERNEL_WASM=1 forces the
 // reference for paired diagnosis.
 const PACING_KERNEL_ABI=1,PACING_SCRATCH=65536;
 // Fixed 32-byte result region (omega, damping). The module's own data and
 // stack stay below it (built with a 16 KiB stack cap, asserted at build
 // time), and memory is grown for it exactly once at instantiation, so no
 // view can be detached mid-battle.
 const pacingKernel={engine:'js-reference',reason:'',instance:null,exports:null,memory:null,
  compiled:null,view:null,viewBuffer:null,wanted:true,calls:0,fallbacks:0};
 if(typeof location==='object'&&location&&typeof location.search==='string'
  &&/(?:^|[?&])pacing-kernel=js(?:&|$)/.test(location.search)){
  pacingKernel.wanted=false;pacingKernel.reason='disabled by ?pacing-kernel=js';
 }
 if(typeof process!=='undefined'&&process&&process.env&&process.env.VF_DISABLE_PACING_KERNEL_WASM==='1'){
  pacingKernel.wanted=false;pacingKernel.reason='disabled by VF_DISABLE_PACING_KERNEL_WASM';
 }
 function instantiatePacing(){
  if(pacingKernel.exports)return true;
  if(!pacingKernel.wanted)return false;
  try{
   if(typeof WebAssembly==='undefined')throw Error('WebAssembly unavailable');
   if(!PACING_WASM.length)throw Error('The pacing kernel is not embedded in this build');
   if(!pacingKernel.compiled)pacingKernel.compiled=new WebAssembly.Module(PACING_WASM);
   // The transcendentals are imported as the browser's own functions, so the
   // kernel and the reference above agree by computing through the identical
   // host implementation. The build gate asserts exactly this import set.
   const instance=new WebAssembly.Instance(pacingKernel.compiled,{
    vf:{exactHypot:Math.hypot,exactAtan2:Math.atan2,exactSin:Math.sin,exactCos:Math.cos},
    env:{abort(){throw Error('Pacing kernel rejected its input');}}});
   if(typeof instance.exports.vf_doctrine_abi!=='function'||instance.exports.vf_doctrine_abi()!==PACING_KERNEL_ABI)
    throw Error('Doctrine kernel ABI mismatch');
   if(!['angular_control','capital_spacing','capital_tighten','capital_facing']
    .every(name=>typeof instance.exports[name]==='function'))
    throw Error('Doctrine kernel export surface mismatch');
   if(typeof instance.exports.vf_reserved_below==='function'&&instance.exports.vf_reserved_below()>PACING_SCRATCH)
    throw Error('Doctrine kernel reserves memory the host scratch uses');
   const memory=instance.exports.memory;
   if(memory.buffer.byteLength<PACING_SCRATCH+16)memory.grow(Math.ceil((PACING_SCRATCH+16-memory.buffer.byteLength)/65536));
   pacingKernel.instance=instance;pacingKernel.exports=instance.exports;pacingKernel.memory=memory;
   pacingKernel.view=null;pacingKernel.viewBuffer=null;
   pacingKernel.engine='rust-wasm';
   return true;
  }catch(error){
   pacingKernel.wanted=false;pacingKernel.exports=null;pacingKernel.engine='js-reference';
   pacingKernel.reason=String(error&&error.message||error);
   return false;
  }
 }
 // One cached view of the result region; `memory.grow` detaches the old
 // buffer, and the buffer-identity check re-derives the view if that ever
 // happens again after a manual engine switch.
 function pacingScratch(){
  const buffer=pacingKernel.memory.buffer;
  if(pacingKernel.viewBuffer!==buffer){pacingKernel.viewBuffer=buffer;
   pacingKernel.view=new Float64Array(buffer,PACING_SCRATCH,2);}
  return pacingKernel.view;
 }
 // Records an unexpected kernel failure and stops using the kernel for the
 // rest of the session, so the answer comes from the reference instead.
 function pacingDecline(error,fallback){
  pacingKernel.exports=null;pacingKernel.engine='js-reference';pacingKernel.reason=String(error&&error.message||error);
  pacingKernel.fallbacks++;
  return fallback();
 }
 function kernelAngularControl(angle,vx,vy,facing,maxSpeed,maxTurn,type,agile=false){
  if(!pacingKernel.exports||typeof angle!=='number'||typeof vx!=='number'||typeof vy!=='number'
   ||typeof facing!=='number'||typeof maxSpeed!=='number'||typeof maxTurn!=='number')
   return angularControl(angle,vx,vy,facing,maxSpeed,maxTurn,type,agile);
  try{
   // `heavy=profiles[type]?.hull>=1.8` — the reference's exact predicate,
   // false for a missing profile and for prototype keys alike.
   const heavy=profiles[type]&&profiles[type].hull>=1.8?1:0;
   pacingKernel.exports.angular_control(angle,vx,vy,facing,maxSpeed,maxTurn,heavy,agile?1:0,PACING_SCRATCH);
   const out=pacingScratch();pacingKernel.calls++;
   return{omega:out[0],damping:out[1]};
  }catch(error){return pacingDecline(error,()=>angularControl(angle,vx,vy,facing,maxSpeed,maxTurn,type,agile));}
 }
 instantiatePacing();
 function kernels(){
  return{engine:pacingKernel.engine,wanted:pacingKernel.wanted,abi:PACING_KERNEL_ABI,
   reason:pacingKernel.reason,calls:pacingKernel.calls,fallbacks:pacingKernel.fallbacks};
 }
 // Selects the engine. 'js' forces the reference (used for the paired
 // reference-vs-kernel comparison), 'wasm' attempts to bring the kernel back.
 function setEngine(mode){
  if(mode==='js'){pacingKernel.wanted=false;pacingKernel.exports=null;pacingKernel.engine='js-reference';pacingKernel.reason='selected by setEngine';}
  else if(mode==='wasm'){pacingKernel.wanted=true;pacingKernel.reason='';instantiatePacing();}
  else throw new Error("Pacing kernel engine must be 'js' or 'wasm'.");
  return kernels();
 }
 const api=Object.freeze({VERSION,profiles,anchors,definition,shotFactor,shotSpeed,cycle,angularControl:kernelAngularControl,kernels,setEngine});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.VFBattlePacing=api;
})(typeof globalThis==='object'?globalThis:this);
