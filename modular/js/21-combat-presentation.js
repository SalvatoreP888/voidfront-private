/* Original procedural combat art. Event variation never consumes world RNG.
 * Decoration is bounded independently of ships/projectiles and save data. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFCombatPresentation=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='flight-v2',events=new Array(800),drives=new WeakMap();let enabled=true,head=0,count=0,serial=0;
 // Spectacle mode: layered detonation rendering (white-hot core, outer halo,
 // extended spark fan), beam bloom and hotter tracers. Draw-phase only: every
 // extra pass derives from the stored event (serial, age, size, color) and the
 // sim clock, so it consumes no world RNG, mutates no state, and is bit-exact
 // across runs. Default false, so the shipped look is pixel-identical.
 let spectacle=false,flashDim=false;
 function configure(prefs={}){if(typeof prefs.spectacle==='boolean')spectacle=prefs.spectacle;if(typeof prefs.reducedFlash==='boolean')flashDim=prefs.reducedFlash;return{enabled,spectacle,reducedFlash:flashDim};}
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2;
 const palettes={rail:'#b7e2ff',gauss:'#b7e2ff',laser:'#ffada3',beam:'#ffada3',rocket:'#ffd08d',torpedo:'#ffb279',bioplasma:'#ffc478',disruptor:'#d3b2ff',corrosive:'#b6e885','veyra-disc':'#b9a1ff','veyra-pulse':'#b3fff0'};
 // Spectacle-only per-weapon identity. Default branches above and below never
 // read this table, so the shipped look is pixel-identical with spectacle off.
 // Every entry only scales the existing bounded passes (one halo arc, five
 // sparks, one core fill; trail glow plus core) from stored kind/serial/age —
 // no RNG, no state mutation, no new loops. Unknown kinds fall back to the
 // exact legacy numbers (halo 1, haloAlpha .22, glow 2.4/.16, coreWidth .5).
 const spectacleWeaponStyle=Object.freeze({autocannon:{halo:1,core:1,spark:1,haloAlpha:.22,glow:2.4,glowAlpha:.16,coreWidth:.5},canister:{halo:1.15,core:1.1,spark:1.2,haloAlpha:.20,glow:2.8,glowAlpha:.13,coreWidth:.42},disruptor:{halo:1.1,core:1.05,spark:1,haloAlpha:.26,glow:2.6,glowAlpha:.19,coreWidth:.5},bioplasma:{halo:1.25,core:1.25,spark:1.15,haloAlpha:.22,glow:3,glowAlpha:.17,coreWidth:.55},crystal:{halo:1,core:1,spark:1.35,haloAlpha:.22,glow:2.4,glowAlpha:.16,coreWidth:.5},laser:{halo:1,core:1.1,spark:.9,haloAlpha:.22,glow:2.2,glowAlpha:.16,coreWidth:.55},beam:{halo:1,core:1.1,spark:.9,haloAlpha:.22,glow:2.2,glowAlpha:.16,coreWidth:.55},rail:{halo:.9,core:.9,spark:.85,haloAlpha:.22,glow:2,glowAlpha:.14,coreWidth:.55},shell:{halo:1,core:1,spark:1,haloAlpha:.22,glow:2.3,glowAlpha:.15,coreWidth:.5},rocket:{halo:1.2,core:1.1,spark:1.2,haloAlpha:.22,glow:2.6,glowAlpha:.16,coreWidth:.5},torpedo:{halo:1.2,core:1.1,spark:1.2,haloAlpha:.22,glow:2.6,glowAlpha:.16,coreWidth:.5},flak:{halo:1.1,core:1,spark:1.1,haloAlpha:.22,glow:2.6,glowAlpha:.15,coreWidth:.45},corrosive:{halo:1.15,core:1.05,spark:1.1,haloAlpha:.20,glow:2.8,glowAlpha:.15,coreWidth:.45},'veyra-disc':{halo:1.3,core:1.2,spark:1.15,haloAlpha:.26,glow:3.2,glowAlpha:.20,coreWidth:.55},'veyra-pulse':{halo:1,core:1.1,spark:1,haloAlpha:.24,glow:2.4,glowAlpha:.18,coreWidth:.55},fort:{halo:1.4,core:1.3,spark:1.2,haloAlpha:.22,glow:2.6,glowAlpha:.16,coreWidth:.5}});
 const spectacleDefaultStyle=Object.freeze({halo:1,core:1,spark:1,haloAlpha:.22,glow:2.4,glowAlpha:.16,coreWidth:.5});
 function spectacleStyleFor(kind){return (typeof kind==='string'&&spectacleWeaponStyle[kind])||spectacleDefaultStyle;}
 function note(kind,x,y,angle,size,color,time,weapon){if(!enabled||!Number.isFinite(x+y+angle+size+time))return;if(count===800){head=(head+1)%800;count--;}const row={kind,x,y,angle,size,color,time,serial:serial++};if(typeof weapon==='string'&&weapon)row.weapon=weapon;events[(head+count)%800]=row;count++;}
 function shot(x,y,angle,size,kind,time){note('muzzle',x,y,angle,size,palettes[kind]||'#ffdd98',time,kind);}
 function impact(kind,x,y,size,color,angle,time){note(kind,x,y,angle,size,color,time);}
 function rememberDrive(s,drive){if(!enabled)return;let row=drives.get(s);if(!row||row.drive!==drive){row={drive,throttle:new Float64Array(drive.axes.length)};drives.set(s,row);}row.throttle.set(drive.throttles);}
 // A current-motion exhaust trace, not a stored trajectory or a larger hull.
 // The nozzle transform already comes from the real installed thruster. One
 // bounded curve per main drive keeps dense wings independent of effect pools.
 function fighterExhaust(g,s,cs,length,width,strength,angle,scale,palette,reducedMotion,reducedFlash,main){
  if(!main||reducedMotion||reducedFlash||s.r*scale<2.5||!Number.isFinite(s.vx+s.vy+s.angle+s.r)||Math.hypot(s.vx,s.vy)<s.r*.8)return;
  const facing=s.angle+angle,ca=Math.cos(facing),sa=Math.sin(facing),vx=s.vx*ca+s.vy*sa,vy=-s.vx*sa+s.vy*ca;
  const tailX=-clamp(vx*.06,-s.r*1.8,s.r*1.8),tailY=-clamp(vy*.06,-s.r*.85,s.r*.85),nozzle=-cs*.35;
  g.globalAlpha=.18*strength;g.strokeStyle=palette.engine;g.lineWidth=width*.58;g.beginPath();g.moveTo(nozzle,0);g.quadraticCurveTo(nozzle-length,0,nozzle-length+tailX,tailY);g.stroke();
 }
 function engine(g,s,scale,time,C,compact=false,reducedMotion=false,reducedFlash=false){if(!enabled||!s.componentState)return false;const row=drives.get(s);if(s.model.cs*scale<.22||!row||s.componentState.output?.bridge<=0||s.componentState.output?.power<=0)return true;const bp=s.model.blueprint,cs=s.model.cs,palette=C.paletteFor(bp.faction);g.save();g.globalCompositeOperation='screen';
  for(let i=0;i<row.drive.axes.length;i++){const axis=row.drive.axes[i],throttle=row.throttle[i],part=bp.parts[axis.part];if(Math.abs(throttle)<.025||s.componentState.health[axis.part]<.25)continue;const dims=C.size(part),x=(part.x+dims.w/2-s.model.nx/2)*cs,y=(part.y+dims.h/2-s.model.ny/2)*cs,angle=Math.atan2(axis.y*throttle,axis.x*throttle),strength=Math.abs(throttle),main=part.kind==='thruster';
   if(scale*cs<.4&&!main)continue;const wave=.94+.06*Math.sin(time*23+s.id*1.7+i),length=cs*(main?3.4:1.6)*strength*wave,width=cs*(main?.42:.22);g.save();g.translate(x,y);g.rotate(angle);
   if(compact&&s.type==='fighter')fighterExhaust(g,s,cs,length,width,strength,angle,scale,palette,reducedMotion,reducedFlash,main);
   g.globalAlpha=.16+.25*strength;g.fillStyle=palette.engine;g.beginPath();g.moveTo(-cs*.35,-width);g.lineTo(-cs*.35-length,-width*.16);g.lineTo(-cs*.35-length,width*.16);g.lineTo(-cs*.35,width);g.closePath();g.fill();g.globalAlpha=.9*strength;g.fillStyle='#e5faff';g.beginPath();g.moveTo(-cs*.35,-width*.33);g.lineTo(-cs*.35-length*.65,0);g.lineTo(-cs*.35,width*.33);g.closePath();g.fill();g.restore();
  }g.restore();return true;
 }
 function draw(g,scale,time,visible,detail=true){if(!enabled)return;while(count&&time-events[head].time>1.2){events[head]=undefined;head=(head+1)%800;count--;}g.save();g.globalCompositeOperation='screen';
  for(let i=0;i<count;i++){const e=events[(head+i)%800],age=time-e.time;if(age<0||age>1.2||!visible(e.x,e.y,e.size*2+20))continue;const muzzle=e.kind==='muzzle',life=muzzle?.18:e.kind==='fighter-loss'?.3:1.0,q=1-age/life;if(q<=0)continue;g.save();g.translate(e.x,e.y);g.rotate(e.angle);g.fillStyle=e.color;g.strokeStyle=e.color;g.globalAlpha=q*q*.65;
   if(muzzle){const radius=Math.max(2/scale,e.size*.34);g.beginPath();g.moveTo(-radius*.2,-radius*.45);g.lineTo(radius*(1+age*9),0);g.lineTo(-radius*.2,radius*.45);g.closePath();g.fill();g.globalAlpha=q*.95;g.fillStyle='#fff5dc';g.fillRect(-radius*.15,-radius*.15,radius*.5,radius*.3);}
   else if(e.kind==='shield'||e.kind==='shock'){g.lineWidth=Math.max(.8/scale,e.size*.035);g.beginPath();g.arc(0,0,e.size*(.15+age*1.2),e.kind==='shield'?-.8:0,e.kind==='shield'?.8:TAU);g.stroke();if(detail){g.globalAlpha=q*.10;g.beginPath();g.arc(0,0,e.size*(.12+age*.75),0,TAU);g.fill();}}
   else{const n=e.kind==='fighter-loss'?3:detail?7:3;g.lineWidth=Math.max(.7/scale,.8);for(let i=0;i<n;i++){const phase=(i*2.399+e.serial*.73),a=Math.sin(phase)*1.35,length=e.size*(.15+age*(.6+(i%3)*.2)),x=Math.cos(a)*length,y=Math.sin(a)*length;g.globalAlpha=q*q*(.5+(i%2)*.25);g.beginPath();g.moveTo(x*.65,y*.65);g.lineTo(x,y);g.stroke();}g.globalAlpha=q*q*.15;g.beginPath();g.arc(0,0,Math.max(2/scale,e.size*.12)*q,0,TAU);g.fill();}g.restore();
   // Spectacle layer: same event, three extra passes. All inputs (serial, age,
   // size, color, and the stored muzzle weapon kind) are stored at note time;
   // nothing here reads RNG or the clock.
   if(spectacle){const dim=flashDim?.45:1,st=spectacleStyleFor(e.weapon),base=e.kind==='fighter-loss'?1.7:1,halo=base*st.halo;g.save();g.translate(e.x,e.y);
    if(!flashDim){g.globalAlpha=q*.8*dim;g.fillStyle='#fff6e6';g.beginPath();g.arc(0,0,Math.max(1.2/scale,st.core*e.size*.085*(muzzle?q:1)),0,TAU);g.fill();}
    g.globalAlpha=q*st.haloAlpha*dim;g.strokeStyle=e.color;g.lineWidth=Math.max(.7/scale,.9);g.beginPath();g.arc(0,0,halo*e.size*(.3+age*1.7),0,TAU);g.stroke();
    g.lineWidth=Math.max(.6/scale,.7);for(let k=0;k<5;k++){const phase=(k*2.39996+e.serial*1.31),a=Math.sin(phase)*1.5,length=halo*e.size*(.3+age*(1.1*st.spark+(k%3)*.35)),x=Math.cos(a)*length,y=Math.sin(a)*length;g.globalAlpha=q*q*(.4+(k%2)*.2)*dim;g.beginPath();g.moveTo(x*.6,y*.6);g.lineTo(x,y);g.stroke();}
    g.restore();}
  }g.restore();
 }
 // Contact effects have one owner: the existing bounded hitEffects records.
 // Reading their remaining life also preserves cues after a presentation pool
 // clear. Shield contact art stays local instead of painting a full ring.
 function drawHits(g,hits,scale,visible,detail=true,reducedFlash=false){
  if(!enabled)return false;g.save();g.globalCompositeOperation='screen';
  for(let i=0;i<hits.length;i++){const e=hits[i];if(e.life<=0||e.max<=0||!Number.isFinite(e.x+e.y+e.size+e.a+e.life+e.max)||!visible(e.x,e.y,e.size*2))continue;const q=clamp(e.life/e.max,0,1),progress=1-q,alpha=reducedFlash?.45:1;g.save();g.translate(e.x,e.y);g.rotate(e.a);g.strokeStyle=e.color;g.fillStyle=e.color;g.globalAlpha=q*q*.65*alpha;
   if(e.kind==='shield'){g.lineWidth=Math.max(.8/scale,e.size*.035);g.beginPath();g.arc(0,0,e.size*(.12+progress*.36),-.8,.8);g.stroke();}
   else if(e.kind==='shock'){g.lineWidth=Math.max(.8/scale,e.size*.035);g.beginPath();g.arc(0,0,e.size*(.15+progress*.85),0,TAU);g.stroke();}
   else{const n=detail?5:3;g.lineWidth=Math.max(.7/scale,.8);for(let j=0;j<n;j++){const a=Math.sin(j*2.399+i*.73)*1.35,length=e.size*(.12+progress*(.6+(j%3)*.2)),x=Math.cos(a)*length,y=Math.sin(a)*length;g.globalAlpha=q*q*(.5+(j%2)*.25)*alpha;g.beginPath();g.moveTo(x*.65,y*.65);g.lineTo(x,y);g.stroke();}}
   if(spectacle){const dim=reducedFlash?.2:.45;g.globalAlpha=q*.2*alpha;g.strokeStyle=e.color;g.lineWidth=Math.max(.7/scale,.9);g.beginPath();g.arc(0,0,e.size*(.3+progress*1.4),0,TAU);g.stroke();if(!reducedFlash){g.globalAlpha=q*q*.5;g.fillStyle='#fff6e6';g.beginPath();g.arc(0,0,Math.max(1/scale,e.size*.07)*q,0,TAU);g.fill();}}
   g.restore();
  }g.restore();return true;
 }
 function trail(g,p,scale){if(!enabled||p.pd||p.fragment||!Number.isFinite(p.vx+p.vy))return;const kind=p.kind,color=palettes[kind]||p.color;if(!color)return;const speed=Math.hypot(p.vx,p.vy);if(!speed)return;const length=Math.min(50,Math.max(6,speed*.055)),x=p.x-p.vx/speed*length,y=p.y-p.vy/speed*length;g.save();g.globalCompositeOperation='screen';g.strokeStyle=color;g.lineWidth=Math.max(.75/scale,(p.r||1)*1.2);g.globalAlpha=.28;g.beginPath();g.moveTo(x,y);g.lineTo(p.x,p.y);g.stroke();
  // Spectacle pass: soft wide under-glow plus a hot core, same endpoints.
  if(spectacle){const st=spectacleStyleFor(kind);g.globalAlpha=flashDim?st.glowAlpha*.5:st.glowAlpha;g.lineWidth=Math.max(.75/scale,(p.r||1)*1.2)*st.glow;g.beginPath();g.moveTo(x,y);g.lineTo(p.x,p.y);g.stroke();if(!flashDim){g.globalAlpha=.5;g.strokeStyle='#fff3df';g.lineWidth=Math.max(.5/scale,(p.r||1)*st.coreWidth);g.beginPath();g.moveTo(x,y);g.lineTo(p.x,p.y);g.stroke();}}
  g.restore();}
 function flight(angle,heading,omega,turn,inertia,torqueScale,heavy){const error=Math.atan2(Math.sin(heading-angle),Math.cos(heading-angle)),accel=Math.max(.01,torqueScale/inertia),target=Math.sign(error)*Math.min(turn,Math.sqrt(2*accel*Math.abs(error))*.72),gain=heavy?1.55:4;return clamp((target-omega)*gain*inertia,-torqueScale,torqueScale);}
 function pose(s,fraction,dt){if(fraction>=1||s.transit||s.warp>0||!Number.isFinite(s.px+s.py)||Math.hypot(s.x-s.px,s.y-s.py)>Math.max(500,s.r*6))return{x:s.x,y:s.y,angle:s.angle};const q=clamp(fraction,0,1);return{x:s.px+(s.x-s.px)*q,y:s.py+(s.y-s.py)*q,angle:s.angle-(s.omega||0)*dt*(1-q)};}
 function clear(){events.fill(undefined);head=count=serial=0;}
 return{VERSION,shot,impact,rememberDrive,engine,draw,drawHits,trail,flight,pose,clear,configure,get enabled(){return enabled;},set enabled(v){enabled=!!v;},get spectacle(){return spectacle;},set spectacle(v){spectacle=!!v;},eventCount:()=>count};
});
