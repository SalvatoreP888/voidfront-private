/* VF065 original procedural cues. The engine supplies real shots, contacts,
 * mounted charge and controller renderData. This module never advances or
 * writes authoritative state, uses no world RNG, and owns only cosmetic rows. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFSciFiPresentation=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='sci-fi-art-v1',LIMIT=384,TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const colors=Object.freeze({synod:'#c8a8f6',dominion:'#ffb881',freeworlds:'#f5b076',sporehost:'#c6ce82',conclave:'#6fcda3',gravetide:'#5fe6a6'});
 const families=Object.freeze({plasmaCascade:'synod',haloLance:'synod',needleBloom:'synod',sacrificialOvercharger:'synod','synod-plasma':'synod','synod-overcharge':'synod',solarTurbolance:'dominion',siegeColumnEmitter:'dominion',needleInterceptorLaser:'dominion',orderBarrageRack:'dominion',ionBreachTorpedo:'freeworlds',stingDartCannon:'freeworlds',ambushRocketPod:'freeworlds',decoyScatterEmitter:'freeworlds',breachSporePod:'sporehost',causticBloom:'sporehost',tendonHarpoon:'sporehost',broodShrapnel:'sporehost',tractorConduit:'conclave',frequencyShearBeam:'conclave',naniteBreachPod:'conclave',latticeDroneLauncher:'conclave',naniteConversion:'conclave',requiemLash:'gravetide','requiemLash-raise':'gravetide',graveflare:'gravetide',censerTether:'gravetide',soulthiefBell:'gravetide',soulsurge:'gravetide'});
 const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),family=e=>Object.hasOwn(colors,e.fleet)?e.fleet:Object.hasOwn(families,e.kind)?families[e.kind]:(/^(freeworlds|sporehost|conclave|synod|dominion|gravetide)-/.exec(e.kind||'')||[])[1]||null;
 function create(options={}){
  const events=new Array(LIMIT);let head=0,count=0,serial=0,lastTime=0;
  const option=(name,fallback=false)=>typeof options[name]==='function'?!!options[name]():options[name]===undefined?fallback:!!options[name];
  const active=()=>option('enabled',true),calm=()=>option('reducedMotion'),dim=()=>option('reducedFlash');
  function clear(){events.fill(undefined);head=count=serial=0;lastTime=0;}
  function note(event){
   if(!active()||!event||!point(event))return false;const fleet=family(event);if(!fleet)return false;
   const time=Number.isFinite(event.time)?event.time:typeof options.time==='function'?options.time():lastTime;if(!Number.isFinite(time))return false;
   const points=Array.isArray(event.points)?event.points.filter(point).slice(0,16).map(p=>({x:p.x,y:p.y})):point(event.to)?[{x:event.x,y:event.y},{x:event.to.x,y:event.to.y}]:[];
   const row={kind:typeof event.kind==='string'?event.kind:'contact',fleet,x:event.x,y:event.y,time,angle:Number.isFinite(event.angle)?event.angle:Number.isFinite(event.direction)?event.direction:points.length>1?Math.atan2(points[points.length-1].y-points[0].y,points[points.length-1].x-points[0].x):0,radius:Number.isFinite(event.radius)?clamp(event.radius,.5,32):6,phase:event.phase==='shot'?'shot':'hit',beam:points.length>1&&['haloLance','siegeColumnEmitter','frequencyShearBeam','needleInterceptorLaser'].includes(event.kind),points,serial:serial++};
   if(count===LIMIT){events[head]=undefined;head=(head+1)%LIMIT;count--;}events[(head+count)%LIMIT]=row;count++;return true;
  }
  function view(params){const scale=Number.isFinite(params.scale)&&params.scale>0?params.scale:1,screen=typeof params.worldToScreen==='function'?params.worldToScreen:null;return{scale,at:p=>screen?screen(p):p,length:v=>v*(screen?scale:1),pixel:v=>v/(screen?1:scale),visible:typeof params.visible==='function'?params.visible:()=>true};}
  function line(g,points,v){if(points.length<2)return;g.beginPath();for(let i=0;i<points.length;i++){const p=v.at(points[i]);if(i)g.lineTo(p.x,p.y);else g.moveTo(p.x,p.y);}g.stroke();}
  function glyph(g,fleet,r,detail,progress=0){
   g.beginPath();
   if(fleet==='synod'){g.moveTo(-r*.65,0);g.lineTo(0,-r*.45);g.lineTo(r,0);g.lineTo(0,r*.45);g.closePath();if(detail){g.moveTo(-r*.1,-r*.35);g.lineTo(r*.35,0);g.lineTo(-r*.1,r*.35);}}
   else if(fleet==='dominion'){g.moveTo(-r*.55,-r*.42);g.lineTo(r,-r*.42);g.lineTo(r*.78,r*.42);g.lineTo(-r*.55,r*.42);g.closePath();if(detail){g.moveTo(-r*.75,-r*.68);g.lineTo(r*.62,-r*.68);g.moveTo(-r*.75,r*.68);g.lineTo(r*.62,r*.68);}}
   else if(fleet==='freeworlds'){g.moveTo(-r,-r*.40);g.lineTo(-r*.3,-r*.40);g.lineTo(r*.35,0);g.lineTo(r,.04*r);g.moveTo(-r,r*.40);g.lineTo(-r*.3,r*.40);g.lineTo(r*.35,0);}
   else if(fleet==='sporehost'){g.moveTo(-r*.65,0);g.quadraticCurveTo(-r*.15,-r*.5,r*.5,0);g.quadraticCurveTo(-r*.1,r*.5,-r*.65,0);if(detail){g.moveTo(-r*.35,0);g.lineTo(r*.2,0);g.moveTo(-r*.1,0);g.lineTo(-r*.25,-r*.7);g.moveTo(r*.1,0);g.lineTo(.3*r,r*.55);}}
   else if(fleet==='gravetide'){g.moveTo(0,-r*.62);g.quadraticCurveTo(r*.55,r*.05,0,r*.58);g.quadraticCurveTo(-r*.55,r*.05,0,-r*.62);if(detail){g.moveTo(0,-r*.18);g.quadraticCurveTo(r*.2,r*.1,0,r*.34);g.quadraticCurveTo(-r*.2,r*.1,0,-r*.18);}}
   else{g.moveTo(-r*.65,-r*.45);g.lineTo(r*.25,-r*.45);g.lineTo(r*.72,0);g.lineTo(r*.25,r*.45);g.lineTo(-r*.65,r*.45);g.closePath();if(detail){g.moveTo(-r*.28,-r*.45);g.lineTo(-r*.28,r*.45);g.moveTo(-r*.65,0);g.lineTo(r*.72,0);}}
   g.stroke();
   if(progress>0){g.globalAlpha*=.65;g.beginPath();g.moveTo(-r*.6,r*.8);g.lineTo(-r*.6+r*1.2*clamp(progress,0,1),r*.8);g.stroke();}
  }
  function drawEvent(g,e,time,v,quiet,reduced){
   const age=time-e.time,life=e.phase==='shot'?.22:.60;if(age<0||age>=life)return;
   if(e.beam){const a=e.points[0],b=e.points[e.points.length-1],radius=Math.hypot(b.x-a.x,b.y-a.y)/2;if(v.visible((a.x+b.x)/2,(a.y+b.y)/2,radius+5)){g.save();g.strokeStyle=colors[e.fleet];g.lineWidth=v.pixel(quiet?.75:e.kind==='siegeColumnEmitter'?2.6:1.1);g.globalAlpha=(1-age/life)**2*(quiet?.12:.24);line(g,e.points,v);g.restore();}}
   if(!v.visible(e.x,e.y,e.radius+20))return;
   const screenRadius=e.radius*v.scale;if(screenRadius<.55)return;const q=1-age/life,detail=screenRadius>=3.5&&!quiet,p=v.at(e),r=v.length(e.radius)*(.45+(reduced?0:age*.28));
   g.save();g.translate(p.x,p.y);g.rotate(e.angle);g.strokeStyle=colors[e.fleet];g.lineWidth=v.pixel(quiet?.8:1.15);g.globalAlpha=q*q*(quiet?.28:.62);glyph(g,e.fleet,r,detail);
   if(detail&&e.phase!=='shot'&&!reduced){g.globalAlpha=q*q*.32;g.beginPath();for(let j=0;j<3;j++){const angle=(j-1)*.73+Math.sin(e.serial*.41)*.18,d=r*(.6+age*1.1);g.moveTo(Math.cos(angle)*d*.8,Math.sin(angle)*d*.8);g.lineTo(Math.cos(angle)*d,Math.sin(angle)*d);}g.stroke();}g.restore();
  }
  function marker(g,p,fleet,r,v,progress,quiet){if(!point(p)||!v.visible(p.x,p.y,r+6)||r*v.scale<1.2)return;const q=v.at(p);g.save();g.translate(q.x,q.y);g.strokeStyle=colors[fleet];g.lineWidth=v.pixel(.8);g.globalAlpha=quiet?.27:.58;glyph(g,fleet,v.length(r),r*v.scale>4,progress);g.restore();}
  function linked(g,rows,fleet,v,quiet,reduced){for(const r of rows||[]){const pts=r.points;if(!Array.isArray(pts)||pts.length<2||!pts.every(point))continue;const a=pts[0],b=pts[pts.length-1],radius=Math.hypot(b.x-a.x,b.y-a.y)/2;if(!v.visible((a.x+b.x)/2,(a.y+b.y)/2,radius+8))continue;g.save();g.strokeStyle=colors[fleet];g.globalAlpha=(quiet?.24:.46)*clamp(r.health??1,0,1);g.lineWidth=v.pixel(fleet==='sporehost'?1.15:.85);line(g,pts,v);if(!quiet&&!reduced&&v.scale>.045){const m={x:a.x+(b.x-a.x)*.54,y:a.y+(b.y-a.y)*.54};marker(g,m,fleet,Math.min(8,Math.max(2,3/v.scale)),v,0,quiet);}g.restore();}}
  function rite(g,c,v,quiet,reduced){const a={x:c.x0,y:c.y0},b={x:c.x1,y:c.y1};if(!point(a)||!point(b))return;const radius=Math.hypot(b.x-a.x,b.y-a.y)/2;if(!v.visible((a.x+b.x)/2,(a.y+b.y)/2,radius+8))return;const progress=clamp(c.progress||0,0,1);g.save();g.strokeStyle=colors.gravetide;g.globalAlpha=quiet?.20:.38;g.lineWidth=v.pixel(quiet?.7:1);line(g,[a,b],v);if(!quiet){const mid={x:a.x+(b.x-a.x)*progress,y:a.y+(b.y-a.y)*progress};g.globalAlpha=(reduced?.18:.55)*(.35+progress*.65);g.lineWidth=v.pixel(1.5);line(g,[a,mid],v);if(!reduced&&v.scale>.05)marker(g,mid,'gravetide',Math.min(7,Math.max(2,2.6/v.scale)),v,progress,quiet);}g.restore();}
  function lookup(params,id){if(typeof params.body==='function')return params.body(id);if(params.bodies?.get)return params.bodies.get(id);return null;}
  function drawStates(g,states,params,v,time,quiet,reduced){
   if(!states||typeof states!=='object')return;
   const fw=states.freeworlds||{};for(const d of fw.decoys||[]){if(!(d.expires>time))continue;const b=lookup(params,d.bodyId);if(b&&(b.alive===false||b.transit||b.warp>0))continue;marker(g,d,'freeworlds',Math.max(1,d.radius||2),v,0,quiet);}
   for(const d of fw.disruptions||[]){const b=lookup(params,d.bodyId);if(!b||b.alive===false||!(d.expires>time))continue;marker(g,b,'freeworlds',Math.min(9,Math.max(2,b.r*.12)),v,clamp(d.strength||0,0,1),quiet);}
   const sp=states.sporehost||{};linked(g,sp.tendons,'sporehost',v,quiet,reduced);for(const c of sp.colonies||[])for(const p of c.points||[])marker(g,p,'sporehost',3.5,v,clamp(c.progress||0,0,1),quiet);for(const r of sp.residues||[])marker(g,r,'sporehost',Math.min(5,1+Math.sqrt(Math.max(0,r.remaining||0))),v,0,quiet);
   const co=states.conclave||{};linked(g,co.links,'conclave',v,quiet,reduced);for(const b of co.boarding||[])marker(g,b,'conclave',3.8,v,clamp(b.progress||0,0,1),quiet);
   for(const a of co.adaptations||[]){const b=lookup(params,a.shipId);if(!b||b.alive===false||b.transit||b.warp>0||!v.visible(b.x,b.y,b.r)||b.r*v.scale<8)continue;const p=v.at(b),radius=Math.min(b.r*.27,22),size=v.length(radius),power=b.componentState?.output?.power??0,live=(a.memory||[]).filter(m=>m.expires>time);g.save();g.translate(p.x,p.y);g.rotate(b.angle||0);g.lineWidth=v.pixel(.85);g.strokeStyle=colors.conclave;g.globalAlpha=(quiet?.22:.46)*(power>0&&a.heat<1.2?1:.30);g.beginPath();for(let j=0;j<4;j++){const x=(j%2?1:-1)*size,y=(j<2?-1:1)*size;g.moveTo(x*.55,y);g.lineTo(x,y);g.lineTo(x,y*.55);}g.stroke();if(radius*v.scale>5&&!quiet){g.globalAlpha*=.70;for(let i=0;i<live.length;i++){const strength=clamp(live[i].strength||0,0,.4),x=(-.65+i*.30)*size;g.beginPath();g.moveTo(x,size*.55);g.lineTo(x,size*(.55-strength));g.stroke();}}g.restore();}
   for(const d of co.drones||[]){if(!(d.expires>time))continue;const b=lookup(params,d.shipId);if(b&&b.alive!==false&&!b.transit&&!(b.warp>0))marker(g,b,'conclave',Math.max(.4,b.r*.45),v,0,quiet);}
   const gtd=states.gravetide||{};for(const c of gtd.channels||[])rite(g,c,v,quiet,reduced);
   linked(g,(gtd.tethers||[]).map(r=>({points:[{x:r.x0,y:r.y0},{x:r.x1,y:r.y1}]})),'gravetide',v,quiet,reduced);
   for(const f of gtd.flares||[])marker(g,f,'gravetide',6,v,0,quiet);
   for(const p of gtd.puppets||[])marker(g,p,'gravetide',Math.max(2,(Number.isFinite(p.r)?p.r:40)*.13),v,0,quiet);
  }
  function draw(g,params={}){
   if(!active()||!g)return;const time=Number.isFinite(params.time)?params.time:lastTime;lastTime=time;
   // Rows are chronological engine events. Pruning touches this presentation
   // pool only; simulation actors, projectiles and controller rows are intact.
   while(count&&time-events[head].time>.8){events[head]=undefined;head=(head+1)%LIMIT;count--;}
   const v=view(params),quiet=dim(),reduced=calm();g.save();g.globalCompositeOperation=quiet?'source-over':'screen';for(let i=0;i<count;i++)drawEvent(g,events[(head+i)%LIMIT],time,v,quiet,reduced);drawStates(g,params.states,params,v,time,quiet,reduced);g.restore();
  }
  function drawCharge(g,args={}){
   const{ship,mount,part,kit,pose}=args;if(!active()||!g||!ship||ship.alive===false||ship.transit||ship.warp>0||!mount?.charging||!(kit?.charge>0)||!point(pose))return false;
   const fleet=family(kit);if(!fleet)return false;const index=ship.model?.blueprint?.parts?.indexOf(part);if(index>=0&&(ship.componentState?.health?.[index]<.25||ship.componentState?.output?.power<=0))return false;
   const params={scale:args.scale,worldToScreen:args.screen,visible:args.visible},v=view(params),cs=ship.model?.cs||1;if(cs*v.scale<.6||!v.visible(pose.x,pose.y,cs*4))return false;
   const p=v.at(pose),q=clamp(1-mount.charge/kit.charge,0,1),r=v.length(cs*(kit.fleet==='dominion'?2.6:2.0)),quiet=dim(),reduced=calm();g.save();g.translate(p.x,p.y);g.rotate(mount.angle||0);g.strokeStyle=colors[fleet];g.globalAlpha=(quiet?.22:.54)*(.40+q*.60);g.lineWidth=v.pixel(quiet?.75:1.0);g.beginPath();
   // Every stroke stays at the actual mount. No reactor halo, area damage
   // fiction or whole-hull shield ring accompanies a small charge cue.
   if(fleet==='dominion'){for(const y of [-1,1]){g.moveTo(-r*.70,y*r*.24);g.lineTo(r*(.15+q*.75),y*r*.24);g.moveTo(-r*.80,y*r*.45);g.lineTo(-r*.45,y*r*.45);}}
   else if(fleet==='synod'){const gap=r*(reduced?.30:.60-q*.30);g.moveTo(-gap,-r*.42);g.lineTo(-gap*.30,0);g.lineTo(-gap,r*.42);g.moveTo(r*.1,-r*.3);g.lineTo(r*(.20+q*.45),0);g.lineTo(r*.1,r*.3);}
   else{g.moveTo(-r*.6,-r*.3);g.lineTo(r*q,0);g.lineTo(-r*.6,r*.3);}g.stroke();g.restore();return true;
  }
  return Object.freeze({note,clear,draw,drawCharge,eventCount:()=>count});
 }
 return Object.freeze({VERSION,colors,create});
});
