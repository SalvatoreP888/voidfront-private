/* VF-054: original saucer fleet. Guidance changes velocity only; contacts,
 * shields, obstruction, interception and damage stay in the ordered engine. */
(function(root){'use strict';
 const classes=Object.freeze(['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship']);
 const names=Object.freeze({fighter:'Glimmer scout',bomber:'Eclipse bomber',frigate:'Orbit surveyor',destroyer:'Umbra sentinel',cruiser:'Parallax cruiser',battleship:'Syzygy battlesaucer',carrier:'Cradle carrier',flagship:'First Contact mothership'});
 const profile={name:'Veyra Visitors',deployLabel:'Aliens · Veyra Visitors',descriptor:'Silver saucers with mint-lit lens rings and violet command domes. Paired energy discs curve inward after launch; convergence chambers deliver deliberate heavy salvos while pulse projectors screen the fleet.',short:'veyra',color:'#91f5d8',pressure:78,behavior:'choir',names,palette:['#000000','#bfc9d9','#3d4568','#91f5d8','#a8fff0','#b8a0ff','#182237','#e0eaff','#72dbc8','#f2f7ff'],home:['carrier','cruiser','destroyer','frigate'],relief:['carrier','battleship','cruiser','frigate'],front:['carrier','battleship','cruiser','destroyer','frigate','frigate'],fighterWave:16,bomberWave:6,bomberEvery:3,reliefPeriod:84,siteWing:8,frontWing:12};
 const art=Object.freeze({hull:'#bfc9d9',shadow:'#3d4568',trim:'#91f5d8',dark:'#182237',bright:'#f2f7ff',accent:'#b8a0ff'});
 const doctrine=Object.freeze({name:'Lensing flotilla',detail:'Take offset firing lanes, protect the saucer line with pulse screens and reform wide scout passes.',range:.72,flank:.42,band:.17,escape:45,breakScale:1.3,passScale:1.45,leadScale:1.35,commit:1.2,bomberBias:.8,screenBias:.65});
 const ammo=Object.freeze({label:'Lensing discs / convergence chambers / pulse projectors',kind:'veyra-disc',color:'#91f5d8',speed:1,damage:1,shield:1.2,penetration:0,pellets:2,splash:0,ricochet:false,shards:0});
 const definitions=new WeakMap();
 function definition(base,type){let d=definitions.get(base);if(!d){const small=type==='fighter'||type==='bomber';d=Object.freeze({...base,label:names[type]||base.label,hp:Math.round(base.hp*.94),v:base.v*(small?1.08:.94),a:base.a*(small?1.12:1),turn:base.turn*(small?1.12:.96),sensor:Math.round(base.sensor*1.12)});definitions.set(base,d);}return d;}
 function launchPattern(kit,range,speed){const pace=speed/kit.speed,flight=Math.max(.16,range/speed),turn=kit.turn*pace;return{fan:kit.fan*Math.min(1,flight*turn*.65),turn,fanLife:Math.max(.16,Math.min(1.4/pace,flight*.35)),guideLife:5/pace};}
 function guide(p,t,dt){
  if(!t||!t.alive||t.team===p.team||t.transit||t.warp>0||p.age<.16||p.age>p.discGuideLife)return null;
  const dx=t.x-p.x,dy=t.y-p.y,range=Math.hypot(dx,dy),speed=Math.hypot(p.vx,p.vy);if(range<1||speed<1)return null;
  const lead=Math.min(.8,range/speed),offset=p.orbitSide*Math.min(110,range*.26)*Math.max(0,1-p.age/p.discFanLife);
  const x=dx+t.vx*lead-dy/range*offset,y=dy+t.vy*lead+dx/range*offset;
  const angle=Math.atan2(p.vy,p.vx),wanted=Math.atan2(y,x),delta=Math.atan2(Math.sin(wanted-angle),Math.cos(wanted-angle));
  const turn=Math.max(-p.discTurn*dt,Math.min(p.discTurn*dt,delta)),a=angle+turn;
  return{vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,angle:a};
 }
 const api=Object.freeze({classes,names,profile,art,doctrine,ammo,definition,launchPattern,guide});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.VFVeyra=api;
})(typeof globalThis==='object'?globalThis:this);
