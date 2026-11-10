/* VF-057: read-only presentation of real component/voxel damage.
 * Cached detail anchors are NOT actors, particles, power reserves or save data.
 * Existing hull clipping, thrust, firing and damage remain engine-owned. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFDamagePresentation=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='damage-v1',LIMITS=Object.freeze({scars:12,edges:16,systems:12,vents:8});
 const cache=new WeakMap(),clamp=x=>Math.max(0,Math.min(1,x));
 const isDrive=kind=>kind==='thruster'||kind==='maneuver';
 const isLight=kind=>kind==='bridge'||kind==='reactor'||kind==='shield'||kind==='sensor'||kind==='warp'||kind==='battery'||kind==='hangar';
 function retain(rows,row,limit){
  // Strongest surviving damage cues win. Stable ties retain blueprint/grid order.
  let at=0;while(at<rows.length&&rows[at].severity>=row.severity)at++;
  if(at>=limit)return;rows.splice(at,0,row);if(rows.length>limit)rows.pop();
 }
 function inspect(s,components){
  const state=s.componentState,model=s.model,bp=model?.blueprint;if(!state||!bp)return null;
  const volume=s.vox||model,revision=volume.version??-1;
  let info=cache.get(s);if(info&&info.volume===volume&&info.revision===revision&&info.health===state.health&&info.output===state.output&&info.model===model)return info;
  const initial=state.initial,out=state.output,power=out.bridge>0?clamp(out.power):0;
  // A permanently undersupplied custom design is not falsely reported damaged.
  const normalPower=initial.bridge>0?clamp(initial.power):0,powerLoss=Math.max(0,normalPower-power);
  info={model,volume,revision,health:state.health,output:out,power,powerLoss,emergency:powerLoss>.08,scars:[],edges:[],systems:[],vents:[],active:false,status:{damagedParts:0,failedParts:0,power,thrust:clamp(out.thrust/Math.max(.01,initial.thrust)),breaches:0,label:powerLoss>.08?(power>0?'EMERGENCY POWER':'SYSTEM BLACKOUT'):''}};
  const cs=model.cs,halfX=model.nx/2,halfY=model.ny/2;
  for(let k=0;k<bp.parts.length;k++){
   const part=bp.parts[k],h=clamp(state.health[k]??1),damaged=h<.98;
   if(damaged)info.status.damagedParts++;if(h<.25)info.status.failedParts++;
   if(!damaged&&!(info.emergency&&isLight(part.kind)))continue;
   const dims=components.size(part),cx=part.x+dims.w/2,cy=part.y+dims.h/2;
   let chosen=-1,score=Infinity,worn=-1,wear=1;
   for(let y=part.y;y<part.y+dims.h;y++)for(let x=part.x;x<part.x+dims.w;x++){
    const p=x+y*model.nx,z=volume.top[p];if(z<0)continue;
    const i=p+z*model.plane;if(!volume.mat[i])continue;
    const d=(x+.5-cx)**2+(y+.5-cy)**2;if(d<score){score=d;chosen=p;}
    const w=clamp(volume.hp[i]/Math.max(1,model.hp[i]));if(w<wear){wear=w;worn=p;}
   }
   if(chosen<0)continue; // A severed/destroyed part never emits system light or gas.
   const anchor=p=>({x:(p%model.nx+.5-halfX)*cs,y:(Math.floor(p/model.nx)+.5-halfY)*cs});
   const pos=anchor(chosen),row={...pos,part:k,kind:part.kind,health:h,severity:1-h,rotation:part.rotation*Math.PI/2};
   if(damaged){
    const mark=anchor(worn<0?chosen:worn);
    retain(info.scars,{...mark,part:k,kind:part.kind,health:h,severity:1-h},LIMITS.scars);
   }
   if(isDrive(part.kind)&&h<.85)retain(info.vents,row,LIMITS.vents);
   if(isLight(part.kind)&&(damaged||info.emergency))retain(info.systems,{...row,severity:Math.max(1-h,powerLoss)},LIMITS.systems);
  }
  // Only newly exposed surviving cell faces count as breaches. Original hull
  // outlines, natural holes, empty component centers and detached cells do not.
  if(s.vox)for(let p=0;p<model.plane;p++){
   if(volume.top[p]<0||model.top[p]<0)continue;
   const x=p%model.nx,y=Math.floor(p/model.nx),k=model.partAt[p];if(k<0)continue;
   const h=clamp(state.health[k]??1),z=volume.top[p],i=p+z*model.plane;
   const severity=Math.max(1-h,1-clamp(volume.hp[i]/Math.max(1,model.hp[i])));
   for(let face=0;face<4;face++){
    const nx=x+(face===0?-1:face===1?1:0),ny=y+(face===2?-1:face===3?1:0);
    if(nx<0||ny<0||nx>=model.nx||ny>=model.ny)continue;
    const q=nx+ny*model.nx;if(model.top[q]<0||volume.top[q]>=0)continue;
    info.status.breaches++;retain(info.edges,{x:(x+.5-halfX)*cs,y:(y+.5-halfY)*cs,part:k,face,severity:Math.max(.15,severity)},LIMITS.edges);
   }
  }
  info.active=!!(info.scars.length||info.edges.length||info.systems.length||info.vents.length);cache.set(s,info);return info;
 }
 function draw(g,s,scale,time,components,hotEdges=false,clean=false){
  // Called in the original ship transform, after its real clipped hull sprite.
  // LOD suppresses only these new subpixel cues, never an actor or existing FX.
  if(!s.alive||s.transit||s.warp>0||!s.componentState||s.r*scale<10)return false;
  if(!s.vox&&s.componentState.output===s.componentState.initial)return false;
  const info=inspect(s,components);if(!info?.active)return false;
  const cs=s.model.cs,palette=components.paletteFor(s.factionKey||s.model.blueprint.faction),originalAlpha=g.globalAlpha;
  g.save();g.globalCompositeOperation='source-over';
  for(const row of info.scars){
   const w=cs*(clean?.88:.66);g.globalAlpha=originalAlpha*(.18+row.severity*.34);g.fillStyle='#101820';if(clean&&cs*scale>=3){g.beginPath();g.ellipse(row.x,row.y,w*.65,w*.42,(row.part%5)*.7,0,Math.PI*2);g.fill();}else g.fillRect(row.x-w/2,row.y-w*.35,w,w*.7);
   if(cs*scale>2){g.strokeStyle=palette.shadow;g.lineWidth=Math.max(.35,cs*.09);g.beginPath();g.moveTo(row.x-cs*.36,row.y+cs*.2);g.lineTo(row.x,row.y-cs*.12);g.lineTo(row.x+cs*.34,row.y+cs*.08);g.stroke();}
  }
  g.lineWidth=Math.max(.45,cs*.18);
  for(const row of info.edges){
   const side=row.face<2,offset=(row.face===0||row.face===2?-.5:.5)*cs;
   g.globalAlpha=originalAlpha*.82;g.strokeStyle='#10171c';g.beginPath();
   if(side){g.moveTo(row.x+offset,row.y-cs*.42);g.lineTo(row.x+offset,row.y+cs*.42);}else{g.moveTo(row.x-cs*.42,row.y+offset);g.lineTo(row.x+cs*.42,row.y+offset);}g.stroke();
  }
  // Hot breach rims follow recent physical impacts on surviving cells. The
  // cue cools with simulation time, so pausing also freezes damage animation.
  if(hotEdges&&s.r*scale>=18&&s.damageSites?.length){
   g.globalCompositeOperation='screen';for(const row of info.edges){let heat=0;for(const hit of s.damageSites){const age=time-hit.t;if(age>=0&&age<3.5&&Math.hypot(hit.x-row.x,hit.y-row.y)<cs*3)heat=Math.max(heat,(1-age/3.5)*(hit.power??.2));}if(heat<=0)continue;
    const side=row.face<2,offset=(row.face===0||row.face===2?-.5:.5)*cs;g.strokeStyle=clean?(heat>.45?'#ffca8b':heat>.16?'#ba754f':'#65564c'):'#ffc582';g.lineWidth=cs*(.16+.17*heat);g.globalAlpha=originalAlpha*heat*.85;g.beginPath();if(side){g.moveTo(row.x+offset,row.y-cs*.38);g.lineTo(row.x+offset,row.y+cs*.38);}else{g.moveTo(row.x-cs*.38,row.y+offset);g.lineTo(row.x+cs*.38,row.y+offset);}g.stroke();
   }g.globalCompositeOperation='source-over';
  }
  if(s.r*scale>=18){
   for(const row of info.systems){
    const phase=time*7.1+s.id*.79+row.part*1.73,wave=.5+.5*Math.sin(phase),h=row.health;
    // Failed modules stay dark. Surviving damaged modules pulse within their
    // actual power availability; no battery charge is invented or consumed.
    const w=cs*.46;
    g.globalAlpha=originalAlpha*(h<.25?.60:info.powerLoss*.55);g.fillStyle='#132029';g.fillRect(row.x-w/2,row.y-w*.25,w,w*.50);
    g.globalAlpha=originalAlpha*(h>=.25?info.power*(.12+wave*.25)*h:0);
    g.fillStyle=h<.25?'#132029':info.emergency?'#d3a36c':row.kind==='bridge'?palette.window:palette.trim;
    g.fillRect(row.x-w/2,row.y-w*.18,w,w*.36);
   }
   for(const row of info.vents){if(clean&&!s.catastrophe?.engines.some(e=>e.part===row.part&&e.status==='failing'&&e.charge>0))continue;
    const wave=.5+.5*Math.sin(time*2.6+s.id*.53+row.part),severity=1-row.health,length=cs*(4+wave*5)*severity,width=cs*(.25+.4*severity);
    g.save();g.translate(row.x,row.y);g.rotate(row.rotation);
    g.fillStyle=palette.engine;g.globalAlpha=originalAlpha*(.15+.15*wave)*severity;
    g.beginPath();g.moveTo(-cs*.25,-cs*.1);g.lineTo(-cs*.4-length,-width);g.lineTo(-cs*.4-length,width);g.lineTo(-cs*.25,cs*.1);g.closePath();g.fill();
    g.fillStyle=palette.bright;g.globalAlpha=originalAlpha*.12*severity;
    g.beginPath();g.moveTo(-cs*.25,-cs*.07);g.lineTo(-cs*.4-length*.55,-width*.35);g.lineTo(-cs*.4-length*.55,width*.35);g.lineTo(-cs*.25,cs*.07);g.closePath();g.fill();
    g.restore();
   }
  }
  g.restore();return true;
 }
 function status(s,components){return inspect(s,components)?.status||null;}
 return Object.freeze({VERSION,LIMITS,inspect,draw,status});
});
