/* Original procedural combat art. Event variation never consumes world RNG.
 * Decoration is bounded independently of ships/projectiles and save data. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFCombatPresentation=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='flight-v2',events=new Array(800),drives=new WeakMap();let enabled=true,head=0,count=0,serial=0;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2;
 const palettes={rail:'#b7e2ff',gauss:'#b7e2ff',laser:'#ffada3',beam:'#ffada3',rocket:'#ffd08d',torpedo:'#ffb279',bioplasma:'#ffc478',disruptor:'#d3b2ff',corrosive:'#b6e885','veyra-disc':'#b9a1ff','veyra-pulse':'#b3fff0'};
 function note(kind,x,y,angle,size,color,time){if(!enabled||!Number.isFinite(x+y+angle+size+time))return;if(count===800){head=(head+1)%800;count--;}events[(head+count)%800]={kind,x,y,angle,size,color,time,serial:serial++};count++;}
 function shot(x,y,angle,size,kind,time){note('muzzle',x,y,angle,size,palettes[kind]||'#ffdd98',time);}
 function impact(kind,x,y,size,color,angle,time){note(kind,x,y,angle,size,color,time);}
 function rememberDrive(s,drive){if(!enabled)return;let row=drives.get(s);if(!row||row.drive!==drive){row={drive,throttle:new Float64Array(drive.axes.length)};drives.set(s,row);}row.throttle.set(drive.throttles);}
 function engine(g,s,scale,time,C){if(!enabled||!s.componentState)return false;const row=drives.get(s);if(s.model.cs*scale<.22||!row||s.componentState.output?.bridge<=0||s.componentState.output?.power<=0)return true;const bp=s.model.blueprint,cs=s.model.cs,palette=C.paletteFor(bp.faction);g.save();g.globalCompositeOperation='screen';
  for(let i=0;i<row.drive.axes.length;i++){const axis=row.drive.axes[i],throttle=row.throttle[i],part=bp.parts[axis.part];if(Math.abs(throttle)<.025||s.componentState.health[axis.part]<.25)continue;const dims=C.size(part),x=(part.x+dims.w/2-s.model.nx/2)*cs,y=(part.y+dims.h/2-s.model.ny/2)*cs,angle=Math.atan2(axis.y*throttle,axis.x*throttle),strength=Math.abs(throttle),main=part.kind==='thruster';
   if(scale*cs<.4&&!main)continue;const wave=.94+.06*Math.sin(time*23+s.id*1.7+i),length=cs*(main?3.4:1.6)*strength*wave,width=cs*(main?.42:.22);g.save();g.translate(x,y);g.rotate(angle);g.globalAlpha=.16+.25*strength;g.fillStyle=palette.engine;g.beginPath();g.moveTo(-cs*.35,-width);g.lineTo(-cs*.35-length,-width*.16);g.lineTo(-cs*.35-length,width*.16);g.lineTo(-cs*.35,width);g.closePath();g.fill();g.globalAlpha=.9*strength;g.fillStyle='#e5faff';g.beginPath();g.moveTo(-cs*.35,-width*.33);g.lineTo(-cs*.35-length*.65,0);g.lineTo(-cs*.35,width*.33);g.closePath();g.fill();g.restore();
  }g.restore();return true;
 }
 function draw(g,scale,time,visible,detail=true){if(!enabled)return;while(count&&time-events[head].time>1.2){events[head]=undefined;head=(head+1)%800;count--;}g.save();g.globalCompositeOperation='screen';
  for(let i=0;i<count;i++){const e=events[(head+i)%800],age=time-e.time;if(age<0||age>1.2||!visible(e.x,e.y,e.size*2+20))continue;const muzzle=e.kind==='muzzle',life=muzzle?.18:1.0,q=1-age/life;if(q<=0)continue;g.save();g.translate(e.x,e.y);g.rotate(e.angle);g.fillStyle=e.color;g.strokeStyle=e.color;g.globalAlpha=q*q*.65;
   if(muzzle){const radius=Math.max(2/scale,e.size*.34);g.beginPath();g.moveTo(-radius*.2,-radius*.45);g.lineTo(radius*(1+age*9),0);g.lineTo(-radius*.2,radius*.45);g.closePath();g.fill();g.globalAlpha=q*.95;g.fillStyle='#fff5dc';g.fillRect(-radius*.15,-radius*.15,radius*.5,radius*.3);}
   else if(e.kind==='shield'||e.kind==='shock'){g.lineWidth=Math.max(.8/scale,e.size*.035);g.beginPath();g.arc(0,0,e.size*(.15+age*1.2),e.kind==='shield'?-.8:0,e.kind==='shield'?.8:TAU);g.stroke();if(detail){g.globalAlpha=q*.10;g.beginPath();g.arc(0,0,e.size*(.12+age*.75),0,TAU);g.fill();}}
   else{const n=detail?7:3;g.lineWidth=Math.max(.7/scale,.8);for(let i=0;i<n;i++){const phase=(i*2.399+e.serial*.73),a=Math.sin(phase)*1.35,length=e.size*(.15+age*(.6+(i%3)*.2)),x=Math.cos(a)*length,y=Math.sin(a)*length;g.globalAlpha=q*q*(.5+(i%2)*.25);g.beginPath();g.moveTo(x*.65,y*.65);g.lineTo(x,y);g.stroke();}g.globalAlpha=q*q*.15;g.beginPath();g.arc(0,0,Math.max(2/scale,e.size*.12)*q,0,TAU);g.fill();}g.restore();
  }g.restore();
 }
 function trail(g,p,scale){if(!enabled||p.pd||p.fragment||!Number.isFinite(p.vx+p.vy))return;const kind=p.kind,color=palettes[kind]||p.color;if(!color)return;const speed=Math.hypot(p.vx,p.vy);if(!speed)return;const length=Math.min(50,Math.max(6,speed*.055)),x=p.x-p.vx/speed*length,y=p.y-p.vy/speed*length;g.save();g.globalCompositeOperation='screen';g.strokeStyle=color;g.lineWidth=Math.max(.75/scale,(p.r||1)*1.2);g.globalAlpha=.28;g.beginPath();g.moveTo(x,y);g.lineTo(p.x,p.y);g.stroke();g.restore();}
 function flight(angle,heading,omega,turn,inertia,torqueScale,heavy){const error=Math.atan2(Math.sin(heading-angle),Math.cos(heading-angle)),accel=Math.max(.01,torqueScale/inertia),target=Math.sign(error)*Math.min(turn,Math.sqrt(2*accel*Math.abs(error))*.72),gain=heavy?1.55:4;return clamp((target-omega)*gain*inertia,-torqueScale,torqueScale);}
 function pose(s,fraction,dt){if(fraction>=1||s.transit||s.warp>0||!Number.isFinite(s.px+s.py)||Math.hypot(s.x-s.px,s.y-s.py)>Math.max(500,s.r*6))return{x:s.x,y:s.y,angle:s.angle};const q=clamp(fraction,0,1);return{x:s.px+(s.x-s.px)*q,y:s.py+(s.y-s.py)*q,angle:s.angle-(s.omega||0)*dt*(1-q)};}
 function clear(){events.fill(undefined);head=count=serial=0;}
 return{VERSION,shot,impact,rememberDrive,engine,draw,trail,flight,pose,clear,get enabled(){return enabled;},set enabled(v){enabled=!!v;},eventCount:()=>count};
});
