/* VF-053: saved warship durability and physical, collision-course evasion.
 * The threat field indexes swept flight lanes once per tick. It never alters
 * projectiles, contact tests, damage, RNG, or the fixed simulation cadence. */
(function(root){'use strict';
 const VERSION='warship-v1',HORIZON=1.4;
 // Independent from warship-v1: archived fleets keep their original geometry
 // unless they explicitly opt into the compact strike-craft rule.
 const COMPACT_FIGHTERS_VERSION='compact-fighters-v1',COMPACT_FIGHTER_SCALE=.55;
 const compactDefinitions=new WeakMap();
 function compactDefinition(base,type,enabled){
  if(!enabled||type!=='fighter')return base;
  let d=compactDefinitions.get(base);
  if(!d){d={...base,r:base.r*COMPACT_FIGHTER_SCALE,mass:base.mass*COMPACT_FIGHTER_SCALE*COMPACT_FIGHTER_SCALE};compactDefinitions.set(base,d);}
  return d;
 }
 const hullFactors=Object.freeze({frigate:1.2,destroyer:2,cruiser:3,battleship:6,carrier:6,flagship:6,bastion:6,spear:4});
 const cache=new WeakMap();
 function definition(base,type){
  const factor=hullFactors[type];if(!factor)return base;
  let d=cache.get(base);if(!d){d={...base,hp:Math.round(base.hp*factor)};cache.set(base,d);}return d;
 }
 function casing(type,role){
  const factor=Math.min(3,hullFactors[type]||1);return role===5?factor*2:role===7?factor*4:role>=2&&role<=4?factor:role===1?1.5:role===0?3:1;
 }
 function reinforceBlueprint(bp,C){
  if((hullFactors[bp.shipClass]||1)<3)return bp;
  const cells=C.analyze(bp).cells,bridges=bp.parts.filter(p=>p.kind==='bridge');
  if(bridges.length>1)return bp;
  // The kernel answers the scanline search over staged integer cells and the
  // structural/single-cell bits resolved through `C.size`; the rebuild and
  // `C.normalize` stay exactly where the reference performs them.
  let best;
  if(combatKernel.enabled){
   best=kernelReinforce(bp,cells,bridges,C);
   if(best===undefined)best=reinforceScanReference(bp,cells,bridges,C);
  }else best=reinforceScanReference(bp,cells,bridges,C);
  if(!best)return bp;
  // Replace four existing structural blocks: no new outline, weapon, engine,
  // shield or hangar. Both bridges have real, independently damageable cells.
  return C.normalize({...bp,parts:bp.parts.filter((_,i)=>!best.indices.includes(i)).concat({kind:'bridge',x:best.x,y:best.y,rotation:0})});
 }
 function reinforceScanReference(bp,cells,bridges,C){
  let best=null,score=Infinity;
  for(let y=1;y<bp.height-2;y++)for(let x=1;x<bp.width-2;x++){
   const indices=[cells[x+y*bp.width],cells[x+1+y*bp.width],cells[x+(y+1)*bp.width],cells[x+1+(y+1)*bp.width]];
   if(indices.some(i=>i<0||!STRUCTURE.has(bp.parts[i].kind)||C.size(bp.parts[i]).w!==1||C.size(bp.parts[i]).h!==1)||new Set(indices).size!==4)continue;
   const separation=Math.min(...bridges.map(p=>Math.hypot(x-p.x,y-p.y)));if(separation<5)continue;
   let neighbours=0;for(let yy=y-1;yy<=y+2;yy++)for(let xx=x-1;xx<=x+2;xx++)if(cells[xx+yy*bp.width]>=0)neighbours++;
   const cost=Math.abs(x+1-bp.width*.34)+Math.abs(y+1-bp.height*.5)*2+(16-neighbours)*3;
   if(cost<score){score=cost;best={x,y,indices};}
  }
  return best;
 }
 function threatTimeReference(s,p){
  if(p.team===s.team||p.source===s.id||p._gone||p._intercepted)return null;
  const rx=p.x-s.x,ry=p.y-s.y,vx=p.vx-s.vx,vy=p.vy-s.vy,v2=vx*vx+vy*vy;
  if(v2<1)return null;const time=-(rx*vx+ry*vy)/v2,life=(p.maxAge??Infinity)-(p.age||0);
  if(time<.03||time>HORIZON||time>life)return null;
  const x=rx+vx*time,y=ry+vy*time,r=s.r+(p.r||0)+6+(p.blastRadius||0)*.25;
  return x*x+y*y<=r*r?{time,x,y}:null;
 }
 // BEGIN GENERATED COMBAT WASM
 // Source SHA-256: 3669e6e49796de46f8890986af110a667bd307f02e1584beeff9fd63ba605090; cargo 1.99.1 (5f94df478 2026-08-27); wasm32-unknown-unknown release (opt-level 3, fat LTO, panic=abort); no fast-math.
 const COMBAT_WASM=new Uint8Array([0,97,115,109,1,0,0,0,1,69,7,96,2,124,124,1,124,96,0,0,96,11,124,124,124,124,124,124,124,124,127,127,127,1,124,96,10,127,127,127,127,127,127,127,124,124,127,1,127,96,7,127,127,124,124,124,124,127,1,127,96,11,124,124,124,124,124,124,124,124,124,124,127,1,127,96,0,1,127,2,29,2,2,118,102,10,101,120,97,99,116,72,121,112,111,116,0,0,3,101,110,118,5,97,98,111,114,116,0,1,3,7,6,2,3,4,5,6,6,5,3,1,0,1,7,87,7,6,109,101,109,111,114,121,2,0,8,99,101,95,101,118,97,100,101,0,2,7,99,114,95,115,99,97,110,0,3,7,99,116,95,115,99,97,110,0,4,7,99,116,95,116,105,109,101,0,5,13,118,102,95,99,111,109,98,97,116,95,97,98,105,0,6,17,118,102,95,114,101,115,101,114,118,101,100,95,98,101,108,111,119,0,7,10,215,15,6,176,2,1,1,124,2,64,2,64,2,64,32,10,65,127,76,13,0,32,0,32,0,32,1,16,128,128,128,128,0,34,11,68,0,0,0,0,0,0,240,63,32,11,68,0,0,0,0,0,0,0,0,100,32,11,68,0,0,0,0,0,0,0,0,99,114,27,34,11,163,33,0,32,1,154,32,11,163,33,1,32,8,13,1,2,64,32,2,32,1,162,32,3,32,0,162,160,34,11,153,68,0,0,0,0,0,0,240,63,100,13,0,2,64,32,4,32,1,162,32,5,32,0,162,160,34,11,153,68,0,0,0,0,0,0,0,64,100,13,0,68,0,0,0,0,0,0,240,63,68,0,0,0,0,0,0,240,191,32,9,27,33,11,12,4,11,68,0,0,0,0,0,0,240,63,68,0,0,0,0,0,0,240,191,32,11,68,0,0,0,0,0,0,0,0,100,27,33,11,12,3,11,68,0,0,0,0,0,0,240,191,68,0,0,0,0,0,0,240,63,32,11,68,0,0,0,0,0,0,0,0,100,27,33,11,12,2,11,16,129,128,128,128,0,0,11,68,0,0,0,0,0,0,240,63,68,0,0,0,0,0,0,240,191,32,6,32,1,162,32,7,32,0,162,160,68,0,0,0,0,0,0,0,0,102,27,33,11,11,32,10,32,0,57,3,8,32,10,32,1,57,3,0,32,11,11,136,7,19,2,127,2,124,3,127,2,126,1,124,5,127,1,126,1,127,1,124,1,126,2,127,1,126,1,124,1,126,5,127,1,124,1,127,1,126,3,127,2,64,32,1,32,0,114,65,0,72,13,0,32,1,172,66,2,134,32,0,173,124,66,255,255,255,255,15,86,13,0,32,3,32,2,114,65,0,72,13,0,32,3,172,66,2,134,32,2,173,124,66,255,255,255,255,15,86,13,0,32,9,65,127,76,13,0,65,0,33,10,2,64,32,5,65,126,106,34,1,65,2,72,13,0,32,4,65,126,106,34,11,65,2,72,13,0,32,5,183,68,0,0,0,0,0,0,224,63,162,33,12,32,4,183,68,195,245,40,92,143,194,213,63,162,33,13,32,0,32,4,65,2,116,34,14,106,33,15,32,0,32,4,65,3,116,106,33,16,32,1,173,33,17,32,11,173,33,18,68,0,0,0,0,0,0,240,127,33,19,32,9,65,20,106,33,20,32,9,65,16,106,33,21,32,9,65,12,106,33,22,32,9,65,8,106,33,23,65,127,33,24,66,1,33,25,65,0,33,10,3,64,32,25,167,34,26,184,32,8,161,33,27,32,25,66,127,124,34,28,167,33,29,32,26,65,2,106,34,30,172,33,31,32,25,66,1,124,34,25,186,32,12,161,153,34,32,32,32,160,33,32,66,1,33,33,3,64,32,33,167,34,3,65,127,106,33,34,32,3,65,2,116,33,1,32,0,32,24,32,3,106,65,2,116,106,33,5,2,64,3,64,2,64,32,15,32,1,106,34,35,65,4,106,40,0,0,34,36,32,35,40,0,0,34,37,114,32,16,32,1,106,34,35,40,0,0,34,38,114,32,35,65,4,106,40,0,0,34,35,114,65,0,72,13,0,32,37,65,2,116,32,2,106,40,0,0,65,3,113,65,3,71,13,0,32,36,65,2,116,32,2,106,40,0,0,65,3,113,65,3,71,13,0,32,38,65,2,116,32,2,106,40,0,0,65,3,113,65,3,71,13,0,32,35,65,2,116,32,2,106,40,0,0,65,3,113,65,3,71,13,0,32,38,32,35,70,13,0,32,36,32,35,70,13,0,32,36,32,38,70,13,0,32,37,32,36,70,13,0,32,37,32,38,70,13,0,32,37,32,35,70,13,0,2,64,32,6,69,13,0,32,3,183,32,7,161,32,27,16,128,128,128,128,0,68,0,0,0,0,0,0,20,64,99,13,1,11,32,33,66,1,124,33,33,68,0,0,0,0,0,0,0,0,33,39,2,64,32,28,32,31,85,13,0,32,3,65,127,106,32,3,65,2,106,34,40,74,13,0,66,0,33,41,32,29,33,42,3,64,32,34,33,1,32,5,33,43,2,64,3,64,32,41,32,43,40,0,0,65,127,74,173,124,33,41,32,1,65,1,106,34,44,32,1,72,13,1,32,43,65,4,106,33,43,32,44,33,1,32,44,32,40,76,13,0,11,11,2,64,32,42,65,1,106,34,1,32,42,72,13,0,32,5,32,14,106,33,5,32,1,33,42,32,1,32,30,76,13,1,11,11,32,41,185,33,39,11,32,33,167,33,1,2,64,32,32,32,3,183,68,0,0,0,0,0,0,240,63,160,32,13,161,153,160,68,0,0,0,0,0,0,48,64,32,39,161,68,0,0,0,0,0,0,8,64,162,160,34,39,32,19,99,69,13,0,32,9,32,3,54,0,0,32,20,32,35,54,0,0,32,21,32,38,54,0,0,32,22,32,36,54,0,0,32,23,32,37,54,0,0,32,9,65,4,106,32,26,54,0,0,65,1,33,10,32,39,33,19,11,32,11,32,1,74,13,3,12,2,11,32,34,65,1,106,33,34,32,5,65,4,106,33,5,32,1,65,4,106,33,1,32,3,65,1,106,33,3,32,33,66,1,124,34,33,32,18,83,13,0,11,11,11,32,24,32,4,106,33,24,32,15,32,14,106,33,15,32,16,32,14,106,33,16,32,25,32,17,82,13,0,11,11,32,10,15,11,16,129,128,128,128,0,0,11,145,4,6,1,127,3,124,1,127,1,124,2,127,5,124,2,64,32,1,32,0,114,65,0,72,13,0,32,1,172,66,56,126,32,0,173,124,66,255,255,255,255,15,86,13,0,65,127,33,7,32,6,65,127,76,13,0,2,64,2,64,32,1,13,0,68,0,0,0,0,0,0,0,0,33,8,68,0,0,0,0,0,0,0,0,33,9,68,0,0,0,0,0,0,0,0,33,10,12,1,11,65,0,33,11,68,0,0,0,0,0,0,0,0,33,10,68,0,0,0,0,0,0,240,127,33,12,65,127,33,7,68,0,0,0,0,0,0,0,0,33,9,68,0,0,0,0,0,0,0,0,33,8,3,64,32,0,32,11,65,56,108,106,33,13,2,64,3,64,32,11,34,14,65,1,106,33,11,2,64,32,13,65,16,106,43,0,0,32,4,161,34,15,32,15,162,32,13,65,24,106,43,0,0,32,5,161,34,16,32,16,162,160,34,17,68,0,0,0,0,0,0,240,63,99,13,0,32,13,43,0,0,32,2,161,34,18,32,15,162,32,13,65,8,106,43,0,0,32,3,161,34,19,32,16,162,160,154,32,17,163,34,17,68,184,30,133,235,81,184,158,63,99,13,0,32,17,68,102,102,102,102,102,102,246,63,100,13,0,32,17,32,13,65,32,106,43,0,0,100,13,0,32,18,32,15,32,17,162,160,34,15,32,15,162,32,19,32,16,32,17,162,160,34,16,32,16,162,160,32,13,65,40,106,43,0,0,34,18,32,18,162,101,13,2,11,32,13,65,56,106,33,13,32,11,32,1,73,13,0,12,3,11,11,2,64,2,64,32,13,65,48,106,43,0,0,34,18,32,18,97,13,0,68,0,0,0,0,0,0,248,127,33,18,12,1,11,2,64,32,18,68,0,0,0,0,0,0,8,64,100,69,13,0,68,51,51,51,51,51,51,247,63,33,18,12,1,11,32,18,68,51,51,51,51,51,51,195,63,162,68,0,0,0,0,0,0,240,63,160,33,18,11,2,64,32,17,32,18,163,34,18,32,12,99,69,13,0,32,16,33,8,32,15,33,9,32,17,33,10,32,18,33,12,32,14,33,7,11,32,11,32,1,73,13,0,11,11,32,6,32,8,57,0,16,32,6,32,9,57,0,8,32,6,32,10,57,0,0,32,7,15,11,16,129,128,128,128,0,0,11,247,1,2,1,127,1,124,2,64,2,64,2,64,32,10,65,127,76,13,0,65,0,33,11,68,0,0,0,0,0,0,0,0,33,12,32,6,32,2,161,34,6,32,6,162,32,7,32,3,161,34,7,32,7,162,160,34,3,68,0,0,0,0,0,0,240,63,99,13,1,32,4,32,0,161,34,4,32,6,162,32,5,32,1,161,34,1,32,7,162,160,154,32,3,163,34,5,32,8,100,13,1,32,5,68,184,30,133,235,81,184,158,63,99,13,1,68,0,0,0,0,0,0,0,0,33,3,68,0,0,0,0,0,0,0,0,33,2,32,5,68,102,102,102,102,102,102,246,63,100,13,2,32,4,32,6,32,5,162,160,34,3,32,3,162,32,1,32,7,32,5,162,160,34,12,32,12,162,160,32,9,32,9,162,101,33,11,32,5,33,2,12,2,11,16,129,128,128,128,0,0,11,68,0,0,0,0,0,0,0,0,33,3,68,0,0,0,0,0,0,0,0,33,2,11,32,10,32,12,57,3,16,32,10,32,3,57,3,8,32,10,32,2,57,3,0,32,11,11,4,0,65,1,11,8,0,65,128,128,129,128,0,11,0,213,1,4,110,97,109,101,0,28,27,118,102,95,107,101,114,110,101,108,115,95,99,111,109,98,97,116,95,119,97,115,109,46,119,97,115,109,1,175,1,8,0,51,95,82,78,118,78,116,67,115,100,86,112,120,65,57,81,69,120,108,122,95,49,48,118,102,95,107,101,114,110,101,108,115,50,106,115,49,52,105,109,112,111,114,116,101,100,95,104,121,112,111,116,1,48,95,82,78,118,67,115,97,48,83,116,53,100,50,76,67,50,76,95,50,50,118,102,95,107,101,114,110,101,108,115,95,99,111,109,98,97,116,95,119,97,115,109,53,97,98,111,114,116,2,8,99,101,95,101,118,97,100,101,3,7,99,114,95,115,99,97,110,4,7,99,116,95,115,99,97,110,5,7,99,116,95,116,105,109,101,6,13,118,102,95,99,111,109,98,97,116,95,97,98,105,7,17,118,102,95,114,101,115,101,114,118,101,100,95,98,101,108,111,119,0,77,9,112,114,111,100,117,99,101,114,115,2,8,108,97,110,103,117,97,103,101,1,4,82,117,115,116,0,12,112,114,111,99,101,115,115,101,100,45,98,121,1,5,114,117,115,116,99,29,49,46,57,57,46,49,32,40,53,56,99,102,56,102,57,99,51,32,50,48,50,54,45,49,48,45,49,51,41,0,148,1,15,116,97,114,103,101,116,95,102,101,97,116,117,114,101,115,8,43,11,98,117,108,107,45,109,101,109,111,114,121,43,15,98,117,108,107,45,109,101,109,111,114,121,45,111,112,116,43,22,99,97,108,108,45,105,110,100,105,114,101,99,116,45,111,118,101,114,108,111,110,103,43,10,109,117,108,116,105,118,97,108,117,101,43,15,109,117,116,97,98,108,101,45,103,108,111,98,97,108,115,43,19,110,111,110,116,114,97,112,112,105,110,103,45,102,112,116,111,105,110,116,43,15,114,101,102,101,114,101,110,99,101,45,116,121,112,101,115,43,8,115,105,103,110,45,101,120,116]);
 // END GENERATED COMBAT WASM
 // Everything above stays the untouched reference and fallback. Everything
 // below runs its numeric kernels as WebAssembly when the device provides it
 // (the same pattern as 15-frontline.js): the Rust combat kernel receives only
 // the numbers the reference reads plus resolved bits (the guard skip, the
 // commit window, the `s.id % 2` parity, and the structural/single-cell part
 // flags), and any input it refuses goes straight back to the reference body
 // above. The `ThreatField` Map-of-buckets, serial dedup, query cache and
 // counters stay host-side; the kernel sees packed candidate rows in the
 // host's traversal order. `kernels()` reports what actually answered;
 // `?combat-kernel=js` or VF_DISABLE_COMBAT_KERNEL_WASM=1 forces the
 // reference for paired diagnosis.
 const CT_KERNEL_ABI=1,CT_SCRATCH=65536,CT_ARENA=69632,CT_SCAN_STRIDE=56;
 // Reusable ordinal buffer for the field scan (the packed rows are the
 // guard-passing subset of the host's traversal order).
 const ctKeep=[];
 const STRUCTURE=new Set(['frame','armor','heavyArmor','corridor']);
 const combatKernel={engine:'js-reference',reason:'',instance:null,exports:null,memory:null,
  compiled:null,f64:null,i32:null,viewBuffer:null,wanted:true,enabled:false,calls:0,fallbacks:0,arenaGrows:0,
  entries:{time:0,scan:0,evade:0,reinforce:0}};
 if(typeof location==='object'&&location&&typeof location.search==='string'
  &&/(?:^|[?&])combat-kernel=js(?:&|$)/.test(location.search)){
  combatKernel.wanted=false;combatKernel.reason='disabled by ?combat-kernel=js';
 }
 if(typeof process!=='undefined'&&process&&process.env&&process.env.VF_DISABLE_COMBAT_KERNEL_WASM==='1'){
  combatKernel.wanted=false;combatKernel.reason='disabled by VF_DISABLE_COMBAT_KERNEL_WASM';
 }
 function instantiateCombat(){
  if(combatKernel.exports)return true;
  if(!combatKernel.wanted)return false;
  try{
   if(typeof WebAssembly==='undefined')throw Error('WebAssembly unavailable');
   if(!COMBAT_WASM.length)throw Error('The combat kernel is not embedded in this build');
   if(!combatKernel.compiled)combatKernel.compiled=new WebAssembly.Module(COMBAT_WASM);
   // The same browser `Math.hypot` the reference uses is the only import
   // besides the host trap, so both engines compute through one
   // implementation. The build gate asserts exactly this import set.
   const instance=new WebAssembly.Instance(combatKernel.compiled,{
    vf:{exactHypot:Math.hypot},
    env:{abort(){throw Error('Combat kernel rejected its input');}}});
   if(typeof instance.exports.vf_combat_abi!=='function'||instance.exports.vf_combat_abi()!==CT_KERNEL_ABI)
    throw Error('Combat kernel ABI mismatch');
   if(!['ct_time','ct_scan','ce_evade','cr_scan'].every(name=>typeof instance.exports[name]==='function'))
    throw Error('Combat kernel export surface mismatch');
   if(typeof instance.exports.vf_reserved_below==='function'&&instance.exports.vf_reserved_below()>CT_SCRATCH)
    throw Error('Combat kernel reserves memory the host scratch uses');
   const memory=instance.exports.memory;
   if(memory.buffer.byteLength<CT_ARENA+65536)memory.grow(Math.ceil((CT_ARENA+65536-memory.buffer.byteLength)/65536));
   combatKernel.instance=instance;combatKernel.exports=instance.exports;combatKernel.memory=memory;
   combatKernel.f64=null;combatKernel.i32=null;combatKernel.viewBuffer=null;
   combatKernel.engine='rust-wasm';combatKernel.enabled=true;
   return true;
  }catch(error){
   combatKernel.wanted=false;combatKernel.exports=null;combatKernel.engine='js-reference';combatKernel.enabled=false;
   combatKernel.reason=String(error&&error.message||error);
   return false;
  }
 }
 // One cached whole-linear-memory view; `memory.grow` detaches the old
 // buffer and the buffer-identity check re-derives the views whenever that
 // happens.
 function ctViews(){
  const buffer=combatKernel.memory.buffer;
  if(combatKernel.viewBuffer!==buffer){combatKernel.viewBuffer=buffer;
   combatKernel.f64=new Float64Array(buffer);combatKernel.i32=new Int32Array(buffer);}
  return combatKernel.f64;
 }
 function ctI32(){ctViews();return combatKernel.i32;}
 // Grows the module's memory so `bytes` starting at CT_ARENA stay addressable.
 function ctEnsure(bytes){
  const memory=combatKernel.memory,need=CT_ARENA+bytes;
  if(need>memory.buffer.byteLength){
   memory.grow(Math.ceil((need-memory.buffer.byteLength)/65536));combatKernel.arenaGrows++;}
 }
 // Records an unexpected kernel failure and stops using the kernel for the
 // rest of the session, so the answer comes from the reference instead.
 function combatDecline(error,fallback){
  combatKernel.exports=null;combatKernel.engine='js-reference';combatKernel.enabled=false;combatKernel.reason=String(error&&error.message||error);
  combatKernel.fallbacks++;
  return fallback();
 }
 // Counts one answered kernel call and the entry point it came from. `calls`
 // is the total the gates check; `entries` is what lets an engaged-battle probe
 // show which of the four paths the live world actually drove.
 function ctCount(entry){combatKernel.calls++;combatKernel.entries[entry]++;}
 function threatTime(s,p){
  if(p.team===s.team||p.source===s.id||p._gone||p._intercepted)return null;
  if(!combatKernel.enabled)return threatTimeReference(s,p);
  try{
   // The reference's own coercion chain: `life` and `pad` are computed here
   // with JavaScript's rules, so even a hostile string `p.r` reaches the
   // kernel as the value the reference's `r*r` would coerce to.
   const life=(p.maxAge??Infinity)-(p.age||0);
   const pad=s.r+(p.r||0)+6+(p.blastRadius||0)*.25;
   const hit=combatKernel.exports.ct_time(s.x,s.y,s.vx,s.vy,p.x,p.y,p.vx,p.vy,life,pad,CT_SCRATCH);
   const v=ctViews();ctCount('time');
   return hit?{time:v[CT_SCRATCH/8],x:v[CT_SCRATCH/8+1],y:v[CT_SCRATCH/8+2]}:null;
  }catch(error){return combatDecline(error,()=>threatTimeReference(s,p));}
 }
 // The evaluation pass over candidate ordinals in traversal order. Both
 // `ThreatField` representations funnel their deduplicated list here; the
 // host keeps the counters and the winner is mapped back to the caller's
 // live projectile object.
 function ctScan(field,indices,s){
  const n=indices.length;
  if(!n)return null;
  if(!combatKernel.enabled)return scanReference(field,indices,s);
  try{
   // The reference's own guard is evaluated here, in traversal order: a
   // friendly, own, gone or intercepted round answers `null` from
   // `threatTime`, so it can never win and is simply not packed. The rows
   // that remain keep the host's order, so the strict `<` still breaks ties
   // on the first encounter.
   let m=0;
   for(let k=0;k<n;k++){
    const p=field.rounds[indices[k]];
    if(p.team===s.team||p.source===s.id||p._gone||p._intercepted)continue;
    ctKeep[m++]=indices[k];
   }
   if(!m)return null;
   ctEnsure(m*CT_SCAN_STRIDE);
   const F=ctViews();
   for(let k=0;k<m;k++){
    const p=field.rounds[ctKeep[k]],r=CT_ARENA+k*CT_SCAN_STRIDE;
    F[r/8]=p.x;F[(r+8)/8]=p.y;F[(r+16)/8]=p.vx;F[(r+24)/8]=p.vy;
    F[(r+32)/8]=(p.maxAge??Infinity)-(p.age||0);
    F[(r+40)/8]=s.r+(p.r||0)+6+(p.blastRadius||0)*.25;
    F[(r+48)/8]=(p.damage||0)/Math.max(1,s.d.hp);
   }
   const best=combatKernel.exports.ct_scan(CT_ARENA,m,s.x,s.y,s.vx,s.vy,CT_SCRATCH);
   const v=ctViews();ctCount('scan');
   if(best<0)return null;
   return{p:field.rounds[ctKeep[best]],time:v[CT_SCRATCH/8],x:v[CT_SCRATCH/8+1],y:v[CT_SCRATCH/8+2]};
  }catch(error){return combatDecline(error,()=>scanReference(field,indices,s));}
 }
 function scanReference(field,indices,s){
  let best=null,score=Infinity;
  for(const i of indices){
   const p=field.rounds[i],hit=threatTimeReference(s,p);if(!hit)continue;
   const value=hit.time/(1+Math.min(3,(p.damage||0)/Math.max(1,s.d.hp))*.15);
   if(value<score){score=value;best={p,...hit};}
  }return best;
 }
 // The scanline search over staged cells and resolved part bits. Returns
 // `null` for the reference's no-slot answer, the winning `{x,y,indices}`
 // otherwise, and `undefined` to hand the whole call back to the reference
 // when the staging itself is not something an i32 grid can represent (a
 // non-integer cell, an out-of-range index, a short grid or a throwing
 // `C.size` all belong to the reference's own coercion and errors).
 function kernelReinforce(bp,cells,bridges,C){
  const w=bp.width,h=bp.height,parts=bp.parts,n=parts.length,cellsN=w*h;
  if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<0||h<0)return undefined;
  if(!Array.isArray(cells)&&!ArrayBuffer.isView(cells))return undefined;
  if(cells.length<cellsN)return undefined;
  for(let i=0;i<cellsN;i++){const v=cells[i];if(!Number.isInteger(v)||v<-1||v>=n)return undefined;}
  try{
   ctEnsure(cellsN*4+n*4);
   const I=ctI32(),bitsAt=CT_ARENA+cellsN*4;
   for(let i=0;i<cellsN;i++)I[(CT_ARENA>>2)+i]=cells[i];
   for(let i=0;i<n;i++){
    const part=parts[i];let bits=0;
    if(part&&STRUCTURE.has(part.kind)){bits|=1;const size=C.size(part);
     if(size.w===1&&size.h===1)bits|=2;}
    I[(bitsAt>>2)+i]=bits;
   }
   const has=bridges.length===1;
   const found=combatKernel.exports.cr_scan(CT_ARENA,cellsN,bitsAt,n,w,h,has?1:0,
    has?bridges[0].x:0,has?bridges[0].y:0,CT_SCRATCH);
   ctCount('reinforce');
   if(!found)return null;
   const out=ctI32(),o=CT_SCRATCH>>2;
   return{x:out[o],y:out[o+1],indices:[out[o+2],out[o+3],out[o+4],out[o+5]]};
  }catch(error){
   // The staging read `C.size` where the reference may not have; its failure
   // is the caller's C, not a kernel decline, so hand the call to the
   // reference without disabling the kernel.
   return undefined;
  }
 }
 function kernels(){
  return{engine:combatKernel.engine,wanted:combatKernel.wanted,abi:CT_KERNEL_ABI,
   reason:combatKernel.reason,calls:combatKernel.calls,fallbacks:combatKernel.fallbacks,
   arenaGrows:combatKernel.arenaGrows,entries:{...combatKernel.entries}};
 }
 // Selects the engine. 'js' forces the reference (used for the paired
 // reference-vs-kernel comparison), 'wasm' attempts to bring the kernel back.
 function setEngine(mode){
  if(mode==='js'){combatKernel.enabled=false;combatKernel.engine='js-reference';combatKernel.reason='selected by setEngine';}
  else if(mode==='wasm'){combatKernel.wanted=true;combatKernel.reason='';if(instantiateCombat()){combatKernel.enabled=true;combatKernel.engine='rust-wasm';}}
  else throw new Error("Combat kernel engine must be 'js' or 'wasm'.");
  return kernels();
 }
 instantiateCombat();
 class ThreatField{
  constructor(cell=256){this.cell=cell;this.clear();}
  clear(){this.cells=new Map();this.active=[];this.seen=new Uint32Array(0);this.serial=0;this.radius=0;this.rounds=[];this.builds=0;this.candidates=0;this.queries=new Map();this.queryHits=0;this.queryMisses=0;}
  key(x,y){return y*16384+x;}
  build(rounds){
   this.builds++;this.rounds=rounds;this.radius=0;for(const bucket of this.active)bucket.length=0;this.active.length=0;
   if(this.seen.length<rounds.length)this.seen=new Uint32Array(Math.max(256,2**Math.ceil(Math.log2(rounds.length))));
   const c=this.cell;
   for(let i=0;i<rounds.length;i++){
    const p=rounds[i];if(p._gone||p._intercepted||!Number.isFinite(p.x+p.y+p.vx+p.vy))continue;
    const life=Math.min(HORIZON,(p.maxAge??Infinity)-(p.age||0));if(life<=0)continue;
    this.radius=Math.max(this.radius,(p.r||0)+(p.blastRadius||0)*.25);
    const ex=p.x+p.vx*life,ey=p.y+p.vy*life,dx=ex-p.x,dy=ey-p.y;
    let x=Math.floor(p.x/c),y=Math.floor(p.y/c);const endX=Math.floor(ex/c),endY=Math.floor(ey/c),sx=Math.sign(dx),sy=Math.sign(dy);
    let tx=sx?((sx>0?x+1:x)*c-p.x)/dx:Infinity,ty=sy?((sy>0?y+1:y)*c-p.y)/dy:Infinity;
    const dtx=sx?Math.abs(c/dx):Infinity,dty=sy?Math.abs(c/dy):Infinity;
    for(;;){
     const key=this.key(x,y);let bucket=this.cells.get(key);if(!bucket){bucket=[];this.cells.set(key,bucket);}if(!bucket.length)this.active.push(bucket);bucket.push(i);
     if(x===endX&&y===endY)break;if(tx<ty){x+=sx;tx+=dtx;}else{y+=sy;ty+=dty;}
    }
   }
   if(this.cells.size>Math.max(256,this.active.length*4)){const live=new Map();for(const [key,bucket]of this.cells)if(bucket.length)live.set(key,bucket);this.cells=live;}
  }
  nearest(s,cruise){
   if(++this.serial===4294967296){this.seen.fill(0);this.serial=1;}
   const r=s.r+6+this.radius+Math.max(cruise,Math.hypot(s.vx,s.vy))*HORIZON,c=this.cell;
   const x0=Math.floor((s.x-r)/c),x1=Math.floor((s.x+r)/c),y0=Math.floor((s.y-r)/c),y1=Math.floor((s.y+r)/c);
   if(!this.active.length)return null;
   // Sparse shot fields use the original ordered traversal. The threshold
   // selects a cheaper representation; every ordinal still receives the same
   // live physical forecast, with identical counters, serials and tie order.
   if(this.rounds.length<64){
    // Sparse shot fields use the original ordered traversal. The threshold
    // selects a cheaper representation; every ordinal still receives the same
    // live physical forecast, with identical counters, serials and tie order.
    // The traversal is host-side; only the deduplicated ordered list goes to
    // the evaluation kernel.
    const indices=[];
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
     const bucket=this.cells.get(this.key(x,y));if(!bucket)continue;
     for(const i of bucket){if(this.seen[i]===this.serial)continue;this.seen[i]=this.serial;this.candidates++;
      indices.push(i);}
    }
    return ctScan(this,indices,s);
   }
   const key=(Math.imul(x0,73856093)^Math.imul(x1,19349663)^Math.imul(y0,83492791)^Math.imul(y1,15485863))>>>0;
   let query=this.queries.get(key);
   if(!query||query.build!==this.builds||query.x0!==x0||query.x1!==x1||query.y0!==y0||query.y1!==y1){
    this.queryMisses++;if(this.queries.size>=4096)this.queries.clear();
    // Reuse only numeric storage between builds. The stamp always rebuilds
    // membership before use, including reordered/replaced round arrays.
    if(!query)query={indices:[]};
    query.build=this.builds;query.x0=x0;query.x1=x1;query.y0=y0;query.y1=y1;query.indices.length=0;
    // Membership is immutable until build(), while shot positions, velocity,
    // lifetime and interception flags remain live. Keep first encounter order
    // across row/cell/round traversal, including ties, and only deduplicate the
    // same ordinal visited in multiple swept cells. Never cache a chosen threat.
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
     const bucket=this.cells.get(this.key(x,y));if(!bucket)continue;
     for(const i of bucket){if(this.seen[i]===this.serial)continue;this.seen[i]=this.serial;query.indices.push(i);}
    }
    this.queries.set(key,query);
   }else this.queryHits++;
   this.candidates+=query.indices.length;
   // The cached membership list is evaluated by the kernel in the same order
   // the reference loop would walk it; ties still go to the first ordinal.
   return ctScan(this,query.indices,s);
  }
 }
 function evadeReference(s,pilot,threat,vx,vy,cruise,now){
  if(threat){
   const p=threat.p,speed=Math.hypot(p.vx,p.vy)||1,nx=-p.vy/speed,ny=p.vx/speed;
   let side;
   if(now<(pilot.evadeUntil||0))side=nx*pilot.evadeX+ny*pilot.evadeY>=0?1:-1;
   else{const offset=threat.x*nx+threat.y*ny,drift=s.vx*nx+s.vy*ny;side=Math.abs(offset)>1?-Math.sign(offset):Math.abs(drift)>2?Math.sign(drift):s.id%2?1:-1;pilot.evasions=(pilot.evasions||0)+1;}
   pilot.evadeX=nx*side;pilot.evadeY=ny*side;pilot.evadeUntil=now+.35;
   pilot.reason='Evading an incoming shot, then returning to the attack pass.';
  }
  if(now>=(pilot.evadeUntil||0))return{vx,vy,active:false};
  // Bypass command smoothing, not physical acceleration or mounted jets.
  return{vx:vx*.45+pilot.evadeX*cruise,vy:vy*.45+pilot.evadeY*cruise,active:true};
 }
 function evade(s,pilot,threat,vx,vy,cruise,now){
  if(!threat||!combatKernel.enabled)return evadeReference(s,pilot,threat,vx,vy,cruise,now);
  try{
   // The commit window and the `s.id % 2` parity are host-resolved bits; the
   // kernel answers `[nx, ny]` and the turn side, and every pilot write stays
   // exactly where the reference performs it.
   const p=threat.p,committed=now<(pilot.evadeUntil||0),parity=s.id%2;
   const side=combatKernel.exports.ce_evade(p.vx,p.vy,threat.x,threat.y,s.vx,s.vy,
    pilot.evadeX,pilot.evadeY,committed?1:0,parity?1:0,CT_SCRATCH);
   const v=ctViews();ctCount('evade');
   if(!committed)pilot.evasions=(pilot.evasions||0)+1;
   pilot.evadeX=v[CT_SCRATCH/8]*side;pilot.evadeY=v[CT_SCRATCH/8+1]*side;pilot.evadeUntil=now+.35;
   pilot.reason='Evading an incoming shot, then returning to the attack pass.';
   if(now>=(pilot.evadeUntil||0))return{vx,vy,active:false};
   return{vx:vx*.45+pilot.evadeX*cruise,vy:vy*.45+pilot.evadeY*cruise,active:true};
  }catch(error){return combatDecline(error,()=>evadeReference(s,pilot,threat,vx,vy,cruise,now));}
 }
 const api=Object.freeze({VERSION,HORIZON,COMPACT_FIGHTERS_VERSION,COMPACT_FIGHTER_SCALE,compactDefinition,hullFactors,definition,casing,reinforceBlueprint,threatTime,ThreatField,evade,kernels,setEngine});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.VFCombatRefinement=api;
})(typeof globalThis==='object'?globalThis:this);
