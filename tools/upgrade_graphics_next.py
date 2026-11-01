"""One-time, exact-anchor graphics hardening; called only on the review branch."""
from pathlib import Path

def edit(path, before, after):
    p = Path(path)
    s = p.read_text(encoding='utf-8')
    if s.count(before) != 1:
        raise RuntimeError(f'{path}: anchor count {s.count(before)} for {before[:60]}')
    p.write_text(s.replace(before, after), encoding='utf-8', newline='\n')

p='modular/js/42-graphics-next.js'
edit(p,"const VERSION='graphics-next-0.1'","const VERSION='graphics-next-0.2'")
edit(p,'cells.push({x,y,z,material:mat[i],health:v.hp?Number(v.hp[i]):240});','cells.push({x,y,z,index:i,material:mat[i],health:v.hp?Number(v.hp[i]):240});')
edit(p,'function paintHull(v,team,cutaway,palette,makeSurface,components){','function paintHull(v,team,cutaway,palette,makeSurface,components,referenceHp=null){')
edit(p,'const {x,y,z,material,health}=p,px=bx+x*cell,py=by+y*cell-(z+1)*1.55;','const {x,y,z,material,health,index}=p,px=bx+x*cell,py=by+y*cell;')
edit(p,'const variation=unit(x>>2,y>>2,nx+ny),charring=health>0&&health<110;',"const variation=unit(x>>2,y>>2,nx+ny),maximum=referenceHp?.[index],charring=Number.isFinite(maximum)&&maximum>0&&health>0&&health/maximum<.45;")
edit(p,"if(below<z){g.fillStyle=tint(pal.dark,.65);g.fillRect(px,py+cell-.3,cell,(z-below)*1.55+1.5);}","if(below<z){g.fillStyle=tint(pal.dark,.65);g.fillRect(px,py+cell-1.5,cell,1.5);}")
edit(p,"if(right<z){g.fillStyle=tint(pal.shadow,.72);g.fillRect(px+cell-.85,py+.4,1.7,cell+(z-right)*1.05);}","if(right<z){g.fillStyle=tint(pal.shadow,.72);g.fillRect(px+cell-1.2,py,1.2,cell);}")
edit(p,"if(left<z){g.fillStyle=tint(pal.bright,.50);g.fillRect(px-.4,py+.8,.95,cell+(z-left)*.45);}","if(left<z){g.fillStyle=tint(pal.bright,.50);g.fillRect(px,py,.95,cell);}")
edit(p,'// Height faces, occlusion and bevels communicate volume from a fixed light.','// Cell-local bevels: no height offset or overdraw across physical holes.')
edit(p,'const {ships=[],rounds=[],scale=0,sim=0,cameraX=0,cameraY=0,viewWidth=0,viewHeight=0}=opt;','const {hits=[],rounds=[],scale=0,cameraX=0,cameraY=0,viewWidth=0,viewHeight=0,reducedFlash=false}=opt;')
s=Path(p).read_text(encoding='utf-8')
start=s.index(' // Bounded cosmetic pass.')
end=s.index(' for(const p of rounds){',start)
s=s[:start]+''' // Real contact cues only. Mounted exhaust and muzzle flashes are already
 // rendered from their actual component transforms by VFCombatPresentation.
 // Never infer a fictional nozzle or turret from a ship's bounding radius.
 for(const e of hits){
  if(nShips>=120)break;
  if(!e||!(e.life>0)||!(e.max>0)||!Number.isFinite(e.x+e.y+e.size)||!visible(e.x,e.y,e.size*2))continue;
  const radius=Math.max(2/scale,Math.min(e.size,24/scale)),fade=clamp(e.life/e.max,0,1);
  g.globalAlpha=fade*fade*(reducedFlash?.035:.13);
  g.drawImage(tex,e.x-radius,e.y-radius,radius*2,radius*2);nShips++;
 }
'''+s[end:]
Path(p).write_text(s,encoding='utf-8',newline='\n')
edit(p,'if(!p||!visible(p.x,p.y,18/scale))continue;','if(!p||p._gone||p._intercepted||!Number.isFinite(p.x+p.y+p.r)||!visible(p.x,p.y,18/scale))continue;')
edit(p,'g.globalAlpha=.17+Math.min(.24,(p.r||0)*.04);','g.globalAlpha=(.17+Math.min(.24,(p.r||0)*.04))*(reducedFlash?.2:1);')
p='modular/js/03-main.js'
edit(p,"const palette=ART_PALETTES[s.factionKey]||ART_PALETTES[factionChoice[s.team]];","const palette=Components.paletteFor(v.blueprint?.faction||s.factionKey||factionChoice[s.team]);")
edit(p,'NextGraphics.paintHull(v,s.team,cutaway,palette,surface,Components)','NextGraphics.paintHull(v,s.team,cutaway,palette,surface,Components,s.model.hp)')
edit(p,'NextGraphics.drawEnergy(ctx,{enabled:true,ships,rounds,scale:sc,sim,cameraX:camera.x,cameraY:camera.y,viewWidth:cw,viewHeight:ch,createSurface:surface})','NextGraphics.drawEnergy(ctx,{enabled:combatPresentation,hits:hitEffects,rounds,scale:sc,cameraX:camera.x,cameraY:camera.y,viewWidth:cw,viewHeight:ch,reducedFlash:catastrophePrefs.reducedFlash,createSurface:surface})')
p='modular/js/05-save-codec.js'
edit(p,'if (st.options && G.options) assignInto(st.options, G.options);',"""if (st.options && G.options) {
      assignInto(st.options, G.options);
      // Optional presentation settings must not appear in historical saves
      // simply because the current application has a newer default.
      if (!Object.prototype.hasOwnProperty.call(G.options, 'spectacle')) delete st.options.spectacle;
    }""")
p='tools/regress_frontier.mjs'
edit(p,"'Twenty-five factions, eight editable Frontier ships and four catalogue weapons available on both battle sides',catalog.factions.length===25", "'Twenty-six factions including Grave Tide, eight editable Frontier ships and four catalogue weapons available on both battle sides',catalog.factions.length===26&&catalog.factions.some(f=>f.key==='gravetide')")
