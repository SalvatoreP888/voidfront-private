/* Asset recipe prototypes: versioned piece catalog, pure recipe validation,
 * and blueprint assembly for the Component system. No DOM at import, no RNG,
 * no sim wiring: validateRecipe and assembleBlueprint are pure functions. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFAssetRecipes=api;})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const VERSION='asset-recipes-v1',RECIPE_VERSION=1,BLUEPRINT_VERSION=1,MAX_GRID=128;
  // Size mirrors modular/js/10-component-core.js specs (w,h cells); power is
  // demand per piece, generation is supply per piece; support names the anchor
  // rule: 'source' pieces (reactor) and armor structurally anchor neighbours,
  // while 'frame' pieces must touch an anchor edge-to-edge to stay mounted.
  // Sizes mirror modular/js/10-component-core.js specs (w,h cells); power is
  // demand per piece, generation is supply per piece; support names the anchor
  // rule: 'source' (reactor) and structural pieces anchor neighbours, while
  // 'mounted' system/weapon pieces must touch an anchor edge-to-edge.
  // Structural kinds (frame/armor/corridor/heavyArmor/cargo) and reactors are
  // anchors; everything else must touch one.
  const PIECE_CATALOG=Object.freeze({
    frame:Object.freeze({kind:'frame',w:1,h:1,power:0,generation:0,support:'anchor',group:'Structure'}),
    armor:Object.freeze({kind:'armor',w:1,h:1,power:0,generation:0,support:'anchor',group:'Structure'}),
    corridor:Object.freeze({kind:'corridor',w:1,h:1,power:0,generation:0,support:'anchor',group:'Structure'}),
    heavyArmor:Object.freeze({kind:'heavyArmor',w:1,h:1,power:0,generation:0,support:'anchor',group:'Structure'}),
    reactor:Object.freeze({kind:'reactor',w:2,h:2,power:0,generation:80,support:'source',group:'Power'}),
    battery:Object.freeze({kind:'battery',w:1,h:2,power:0,generation:0,support:'frame',group:'Power'}),
    cooler:Object.freeze({kind:'cooler',w:1,h:2,power:2,generation:0,support:'frame',group:'Power'}),
    thruster:Object.freeze({kind:'thruster',w:1,h:2,power:8,generation:0,support:'frame',group:'Propulsion'}),
    maneuver:Object.freeze({kind:'maneuver',w:1,h:1,power:3,generation:0,support:'frame',group:'Propulsion'}),
    cannon:Object.freeze({kind:'cannon',w:2,h:1,power:3,generation:0,support:'frame',group:'Weapons'}),
    laser:Object.freeze({kind:'laser',w:2,h:1,power:12,generation:0,support:'frame',group:'Weapons'}),
    railgun:Object.freeze({kind:'railgun',w:3,h:1,power:15,generation:0,support:'frame',group:'Weapons'}),
    missile:Object.freeze({kind:'missile',w:2,h:2,power:5,generation:0,support:'frame',group:'Weapons'}),
    flak:Object.freeze({kind:'flak',w:1,h:1,power:4,generation:0,support:'frame',group:'Weapons'}),
    lens:Object.freeze({kind:'lens',w:2,h:1,power:12,generation:0,support:'frame',group:'Weapons'}),
    convergence:Object.freeze({kind:'convergence',w:3,h:2,power:22,generation:0,support:'frame',group:'Weapons'}),
    pulse:Object.freeze({kind:'pulse',w:2,h:1,power:7,generation:0,support:'frame',group:'Weapons'}),
    fighterBlaster:Object.freeze({kind:'fighterBlaster',w:1,h:1,power:3,generation:0,support:'frame',group:'Weapons'}),
    bridge:Object.freeze({kind:'bridge',w:2,h:2,power:4,generation:0,support:'frame',group:'Systems'}),
    shield:Object.freeze({kind:'shield',w:2,h:2,power:14,generation:0,support:'frame',group:'Systems'}),
    sensor:Object.freeze({kind:'sensor',w:1,h:1,power:3,generation:0,support:'frame',group:'Systems'}),
    warp:Object.freeze({kind:'warp',w:2,h:2,power:8,generation:0,support:'frame',group:'Systems'}),
    hangar:Object.freeze({kind:'hangar',w:3,h:2,power:6,generation:0,support:'frame',group:'Systems'}),
    crew:Object.freeze({kind:'crew',w:2,h:1,power:1,generation:0,support:'frame',group:'Systems'}),
    ammo:Object.freeze({kind:'ammo',w:1,h:2,power:0,generation:0,support:'frame',group:'Systems'}),
    cargo:Object.freeze({kind:'cargo',w:2,h:2,power:0,generation:0,support:'anchor',group:'Systems'}),
    repair:Object.freeze({kind:'repair',w:2,h:1,power:3,generation:0,support:'frame',group:'Systems'})
  });
  function pieceSize(kind,rotation){const c=PIECE_CATALOG[kind];if(!c)return null;return rotation%2?{w:c.h,h:c.w}:{w:c.w,h:c.h};}
  function isAnchor(kind){const c=PIECE_CATALOG[kind];return !!c&&(c.support==='source'||c.support==='anchor');}
  // Recipe shape: {version,width,height,pieces:[{kind,x,y,rotation}],...}.
  // Checks, in order: grid bounds, piece footprints, overlap, connectivity
  // (single 4-connected assembly), power (supply covers demand), support
  // (every mounted piece touches armor or a reactor edge-to-edge).
  function validateRecipe(recipe){
    const errors=[];
    if(!recipe||typeof recipe!=='object'){return{ok:false,errors:['Use an asset recipe object.']};}
    if(recipe.version!==RECIPE_VERSION)errors.push('Use asset recipe version '+RECIPE_VERSION+'.');
    const w=recipe.width,h=recipe.height;
    if(!Number.isInteger(w)||!Number.isInteger(h)||w<6||h>MAX_GRID||h<6||w>MAX_GRID)errors.push('The recipe grid must be between 6 and '+MAX_GRID+' cells on each side.');
    const pieces=recipe.pieces;
    if(!Array.isArray(pieces)||pieces.length===0)errors.push('Place at least one piece.');
    else if(Number.isInteger(w)&&Number.isInteger(h)&&pieces.length>w*h)errors.push('Too many pieces for the recipe grid.');
    if(errors.length)return{ok:false,errors};
    const cells=new Int16Array(w*h);cells.fill(-1);
    let demand=0,generation=0;
    for(let i=0;i<pieces.length;i++){
      const p=pieces[i];
      if(!p||typeof p.kind!=='string'||!PIECE_CATALOG[p.kind]||![p.x,p.y,p.rotation].every(Number.isInteger)||p.rotation<0||p.rotation>3){errors.push('Piece '+i+' has an unknown kind, position, or rotation.');continue;}
      const s=pieceSize(p.kind,p.rotation);
      if(p.x<0||p.y<0||p.x+s.w>w||p.y+s.h>h){errors.push('Piece '+i+' ('+p.kind+') is outside the grid.');continue;}
      for(let y=p.y;y<p.y+s.h;y++)for(let x=p.x;x<p.x+s.w;x++){
        const k=x+y*w;
        if(cells[k]>=0){errors.push('Pieces overlap at '+x+', '+y+'.');continue;}
        cells[k]=i;
      }
      demand+=PIECE_CATALOG[p.kind].power;generation+=PIECE_CATALOG[p.kind].generation;
    }
    if(errors.length)return{ok:false,errors};
    const seen=new Uint8Array(cells.length),queue=new Int32Array(cells.length);let components=0;
    for(let k=0;k<cells.length;k++)if(cells[k]>=0&&!seen[k]){
      components++;let head=0,end=0;queue[end++]=k;seen[k]=1;
      while(head<end){
        const c=queue[head++],x=c%w;
        const next=[x>0?c-1:-1,x+1<w?c+1:-1,c-w,c+w];
        for(let n=0;n<4;n++){const q=next[n];if(q>=0&&q<cells.length&&cells[q]>=0&&!seen[q]){seen[q]=1;queue[end++]=q;}}
      }
    }
    if(components!==1)errors.push('Join every piece into one connected assembly.');
    if(generation<demand)errors.push('Power demand exceeds generation; add another reactor.');
    for(let i=0;i<pieces.length;i++){
      const p=pieces[i];if(isAnchor(p.kind))continue;
      const s=pieceSize(p.kind,p.rotation);let held=false;
      for(let y=p.y;y<p.y+s.h&&!held;y++)for(let x=p.x;x<p.x+s.w&&!held;x++){
        const near=[[x-1,y],[x+1,y],[x,y-1],[x,y+1]];
        for(let n=0;n<4;n++){
          const nx=near[n][0],ny=near[n][1];
          if(nx<0||ny<0||nx>=w||ny>=h)continue;
          const j=cells[nx+ny*w];
          if(j>=0&&j!==i&&isAnchor(pieces[j].kind)){held=true;break;}
        }
      }
      if(!held)errors.push('Piece '+i+' ('+p.kind+') needs edge support from armor or a reactor.');
    }
    return{ok:errors.length===0,errors};
  }
  // Builds the part shape Components.normalize consumes
  // ({kind,x,y,rotation} cells on a VF-SHIP grid). When the host Component
  // system is passed, its normalize supplies the canonical id/signature;
  // otherwise the same raw blueprint shape is returned. Never mutates input.
  function assembleBlueprint(recipe,Components){
    const report=validateRecipe(recipe);
    if(!report.ok)throw new Error(report.errors.join(' '));
    const parts=recipe.pieces.map(p=>({kind:p.kind,x:p.x,y:p.y,rotation:p.rotation}));
    const input={magic:'VF-SHIP',version:BLUEPRINT_VERSION,
      name:typeof recipe.name==='string'&&recipe.name.trim()?recipe.name.trim().slice(0,60):'Untitled ship',
      faction:typeof recipe.faction==='string'&&recipe.faction?recipe.faction:'aegis',
      shipClass:typeof recipe.shipClass==='string'&&recipe.shipClass?recipe.shipClass:'frigate',
      width:recipe.width,height:recipe.height,parts};
    if(Components&&typeof Components.normalize==='function')return Components.normalize(input);
    return input;
  }
  return{VERSION,RECIPE_VERSION,BLUEPRINT_VERSION,MAX_GRID,PIECE_CATALOG,pieceSize,validateRecipe,assembleBlueprint};
});
