/* Deterministic cosmetic variant loader — UMD, DOM-free, no RNG.
 * Ports the reskin rule from tools/variant_recipes.cjs into the shipped
 * module set: re-skin ONLY 1x1 structural anchor cells (frame/armor/
 * corridor/heavyArmor); cargo and every functional part keep their kind,
 * position and rotation. Every swap is footprint-identical, power 0 and
 * anchor-supported, so power/connectivity/validation are preserved by
 * construction. Passive: nothing runs until variantBlueprint, variantsFor
 * or validateAll is called, so the shipped look cannot drift. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFRecipeLoader=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='recipe-loader-v1';
 // All four are 1x1, power 0, generation 0, anchor support in both the
 // asset-recipe catalog (modular/js/22-asset-recipes.js) and the Component
 // catalog (modular/js/10-component-core.js). Cargo (2x2, power 0, anchor)
 // is in reskin scope but has no footprint-identical structural
 // alternative, so it is preserved as-is.
 const INFILL_1X1=Object.freeze(['frame','armor','corridor','heavyArmor']);
 const INFILL_KINDS=Object.freeze(new Set([...INFILL_1X1,'cargo']));
 function hashSeed(seed){
  // FNV-1a over the canonical string form: identical input => identical hash.
  const s=typeof seed==='string'?seed:JSON.stringify(seed);
  let h=2166136261;
  for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}
  return h>>>0;
 }
 function mulberry32(a){
  let t=a>>>0;
  return function(){
   t+=0x6D2B79F5;
   let z=Math.imul(t^(t>>>15),t|1);
   z^=z+Math.imul(z^(z>>>7),z|61);
   return((z^(z>>>14))>>>0)/4294967296;
  };
 }
 // Deterministic cosmetic reskin. Never mutates its input; returns a new
 // array in the same order with identical positions/rotations. Only 1x1
 // structural infill kinds may change (to another 1x1 structural kind);
 // everything else — including cargo — is copied unchanged, so footprints
 // are identical.
 function variantBlueprint(baseParts,width,height,seed){
  if(!Array.isArray(baseParts))throw Error('Use a parts array.');
  if(![width,height].every(n=>Number.isInteger(n)&&n>=6&&n<=128))throw Error('Use a grid between 6 and 128 cells on each side.');
  const rand=mulberry32(hashSeed(seed));
  return baseParts.map(p=>{
   if(!p||typeof p.kind!=='string')throw Error('A part has an invalid type.');
   if(INFILL_KINDS.has(p.kind)&&p.kind!=='cargo'){
    const pick=INFILL_1X1[Math.floor(rand()*INFILL_1X1.length)];
    return{kind:pick,x:p.x,y:p.y,rotation:p.rotation};
   }
   return{kind:p.kind,x:p.x,y:p.y,rotation:p.rotation};
  });
 }
 // Legacy faction presets need the asset book (designs table); expansion,
 // frontier and sci-fi presets do not. Resolved lazily so merely loading
 // this module never pulls another file in.
 function resolveAssets(){
  try{if(typeof module==='object'&&module.exports)return require('./07-v2-assets.js');}catch(error){}
  try{if(typeof globalThis==='object'&&globalThis&&globalThis.VF2Assets)return globalThis.VF2Assets;}catch(error){}
  return null;
 }
 function livePreset(faction,type,Components){
  if(!Components||typeof Components.preset!=='function')return null;
  try{return Components.preset(faction,type);}catch(first){}
  const assets=resolveAssets();
  if(!assets)return null;
  try{return Components.preset(faction,type,assets);}catch(second){return null;}
 }
 // One seed per (faction, class, index): variant #n of a hull looks
 // identical everywhere, forever.
 function seedFor(faction,type,index){return faction+':'+type+':'+(index|0);}
 // Live preset -> validated variant blueprint, or null when the faction,
 // class or index cannot produce one. Never throws.
 function variantsFor(faction,type,index,Components){
  const base=livePreset(faction,type,Components);
  if(!base||!Array.isArray(base.parts))return null;
  let parts;
  try{parts=variantBlueprint(base.parts,base.width,base.height,seedFor(faction,type,index));}catch(error){return null;}
  try{
   const variant=Components.normalize({...base,parts});
   const report=Components.analyze(variant);
   if(!report||report.valid!==true)return null;
   return variant;
  }catch(error){return null;}
 }
 // Spot-check roster: one legacy core pair per reskin path (frigate and
 // battleship match the tools/variant_recipes.cjs proof), a cargo-carrying
 // militia hull, the veyra special path, one expansion faction, the
 // frontier path and one sci-fi path.
 const SPOT_ROSTER=Object.freeze([
  ['aegis','frigate'],['aegis','battleship'],['militia','cruiser'],
  ['veyra','flagship'],['stormglass','frigate'],['frontier','frigate'],['synod','frigate']
 ]);
 const SPOT_INDICES=Object.freeze([0,1]);
 // Spot-check the roster: every listed preset yields valid variants with
 // untouched geometry and an unchanged functional multiset.
 function validateAll(Components){
  const errors=[];let checked=0;
  for(const [faction,type] of SPOT_ROSTER){
   let base=null;
   try{base=livePreset(faction,type,Components);}catch(error){base=null;}
   if(!base||!Array.isArray(base.parts)){errors.push(faction+'/'+type+': live preset unavailable');continue;}
   for(const index of SPOT_INDICES){
    checked++;
    const variant=variantsFor(faction,type,index,Components);
    if(!variant){errors.push(faction+'/'+type+'#'+index+': variant failed validation');continue;}
    if(variant.parts.length!==base.parts.length){errors.push(faction+'/'+type+'#'+index+': part count changed');continue;}
    for(let k=0;k<variant.parts.length;k++){
     const a=base.parts[k],b=variant.parts[k];
     if(b.x!==a.x||b.y!==a.y||b.rotation!==a.rotation){errors.push(faction+'/'+type+'#'+index+': part '+k+' moved');break;}
     if(INFILL_KINDS.has(a.kind)){
      if(!INFILL_KINDS.has(b.kind)){errors.push(faction+'/'+type+'#'+index+': part '+k+' left infill scope: '+b.kind);break;}
     }else if(b.kind!==a.kind){errors.push(faction+'/'+type+'#'+index+': functional part '+k+' changed');break;}
    }
   }
  }
  return{ok:errors.length===0,checked,errors};
 }
 return{VERSION,variantBlueprint,variantsFor,validateAll};
});
