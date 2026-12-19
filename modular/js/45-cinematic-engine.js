/* Cinematic renderer revision 2: cached projectile/effect sprites, a direct
 * textured-quad path for GPUCanvas2D, and age-based animation. Simulation
 * positions, contact order, ammunition and RNG remain owned by the game. */
(function(host,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else host.VFCinematicEngine=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='cinematic-renderer-2',TAU=Math.PI*2,MAX_CACHE=96,FX_BUDGET=1000;
 let enabled=true,reducedFlash=false,reducedMotion=false,clean=false,warfare=false,enhanced=false,motionFx=true,frameTime=0,frameSim=0,frameFraction=1,frameDT=1/60,makeSurface=null,canvasBatch=null;
 const cache=new Map(),families=new Map(),quad=[{x:0,y:0},{x:0,y:0},{x:0,y:0},{x:0,y:0}];
 const stats={frames:0,rounds:0,draws:0,gpuQuads:0,effects:0,plumes:0,builds:0};
 const supported=new Set(['autocannon','canister','disruptor','bioplasma','crystal','laser','beam','rail','gauss','shell','rocket','torpedo','flak','corrosive','veyra-disc','veyra-pulse','fort','blaster','kinetic','plasma','pd']);
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function hash(n){n=Math.imul(n|0,1597334677);n^=n>>>16;return(n>>>0)/4294967296;}
 function family(kind){let result=families.get(kind);if(result)return result;result=/veyra-disc/.test(kind)?'disc':/rail|gauss/.test(kind)?'rail':/rocket|torpedo/.test(kind)?'rocket':/plasma|bio|corros|disrupt|pulse/.test(kind)?'plasma':/crystal/.test(kind)?'shard':'kinetic';if(families.size>=48)families.delete(families.keys().next().value);families.set(kind,result);return result;}

 function colorFor(p){return /^#[0-9a-f]{6}$/i.test(p.color||'')?p.color:({disc:'#b4f0d9',plasma:'#8fdef0',rail:'#c7e4f0',rocket:'#eeb16b',shard:'#a8e5e6',kinetic:'#e6bb7f'})[family(p.kind)];}
 function saveSprite(key,paint,w=128,h=32){
  const cached=cache.get(key);if(cached)return cached;
  if(!makeSurface)return null;
  if(cache.size>=MAX_CACHE)cache.delete(cache.keys().next().value);
  const canvas=makeSurface(w,h),g=canvas.getContext('2d');paint(g,w,h);cache.set(key,canvas);stats.builds++;return canvas;
 }
 function glow(color,soft=false){const key=(clean?'clean:':'')+(soft?'smoke:':'glow:')+color,cached=cache.get(key);if(cached)return cached;return saveSprite(key,(g,w,h)=>{
  const gradient=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
  if(soft){gradient.addColorStop(0,color+'70');gradient.addColorStop(.45,color+'32');gradient.addColorStop(1,color+'00');}
  else{gradient.addColorStop(0,'#fff9e9');gradient.addColorStop(.12,'#fff4dfdb');gradient.addColorStop(.34,color+'b0');gradient.addColorStop(.65,color+(clean?'18':'32'));gradient.addColorStop(1,color+'00');}
  g.fillStyle=gradient;g.fillRect(0,0,w,h);
 },64,64);}
 function blit(g,image,x,y,r,alpha){if(!image||!(r>0)||!(alpha>0))return;g.globalAlpha=alpha;g.drawImage(image,x-r,y-r,r*2,r*2);stats.draws++;}
 function projectileSprite(type,color){const key=(clean?'clean-round:':'round:')+type+':'+color,cached=cache.get(key);if(cached)return cached;if(clean)return cleanProjectileSprite(type,color);return saveSprite(key,(g)=>{
  const tail=g.createLinearGradient(0,0,111,0);tail.addColorStop(0,color+'00');tail.addColorStop(.6,color+'28');tail.addColorStop(1,color+'b0');g.fillStyle=tail;g.fillRect(0,14,111,4);
  const halo=g.createRadialGradient(110,16,0,110,16,13);halo.addColorStop(0,color+'bb');halo.addColorStop(.4,color+'50');halo.addColorStop(1,color+'00');g.fillStyle=halo;g.fillRect(95,1,31,30);
  if(type==='disc'){
   g.strokeStyle=color;g.lineWidth=1.2;g.beginPath();g.ellipse(110,16,10,5,0,0,TAU);g.stroke();g.fillStyle='#b9d8d7';g.beginPath();g.ellipse(110,16,6,2.4,0,0,TAU);g.fill();g.fillStyle='#f0fff1';g.fillRect(106,15,8,1.6);
  }else if(type==='plasma'){
   g.fillStyle=color;g.beginPath();g.ellipse(109,16,6,3.7,0,0,TAU);g.fill();g.fillStyle='#f1ffe8';g.beginPath();g.arc(110,15,2,0,TAU);g.fill();
  }else if(type==='rocket'){
   g.fillStyle='#e8bb7a';g.beginPath();g.moveTo(99,16);g.lineTo(83,12);g.lineTo(87,16);g.lineTo(83,20);g.closePath();g.fill();g.fillStyle='#93a4aa';g.fillRect(99,13.4,11,5.2);g.fillStyle='#d7ded9';g.beginPath();g.moveTo(110,13.4);g.lineTo(117,16);g.lineTo(110,18.6);g.closePath();g.fill();g.fillStyle='#d46c4a';g.fillRect(104,13.4,2,5.2);
  }else if(type==='shard'){
   g.fillStyle=color;g.beginPath();g.moveTo(120,16);g.lineTo(105,10);g.lineTo(99,16);g.lineTo(105,22);g.closePath();g.fill();g.fillStyle='#f3ffff';g.beginPath();g.moveTo(120,16);g.lineTo(105,10);g.lineTo(109,16);g.closePath();g.fill();
  }else{
   g.fillStyle=type==='rail'?'#e4f4ff':'#fff0cb';g.fillRect(85,15,27,2);g.fillStyle='#ffffff';g.fillRect(106,15.4,7,1.2);
  }
 });}
 function cleanProjectileSprite(type,color){return saveSprite('clean-round:'+type+':'+color,(g)=>{
  const trail=g.createLinearGradient(8,0,110,0);trail.addColorStop(0,color+'00');trail.addColorStop(.65,color+'1c');trail.addColorStop(1,color+'8a');g.fillStyle=trail;g.beginPath();g.moveTo(8,16);g.lineTo(105,14.9);g.lineTo(110,16);g.lineTo(105,17.1);g.closePath();g.fill();
  if(type==='rocket'){
   g.fillStyle='#ffc983';g.beginPath();g.moveTo(36,16);g.lineTo(88,13.7);g.lineTo(88,18.3);g.closePath();g.fill();g.fillStyle='#fff1bd';g.fillRect(79,15.2,9,1.6);
   g.fillStyle='#566973';g.beginPath();g.moveTo(86,12);g.lineTo(98,14);g.lineTo(98,18);g.lineTo(86,20);g.lineTo(89,16);g.closePath();g.fill();g.fillStyle='#bac8c9';g.fillRect(89,13.3,14,5.4);g.fillStyle='#edf1df';g.beginPath();g.moveTo(103,13.3);g.lineTo(110,16);g.lineTo(103,18.7);g.closePath();g.fill();g.fillStyle='#ce8f62';g.fillRect(98,13.3,2,5.4);g.fillStyle='#243942';g.fillRect(91,17.7,11,.8);
  }else if(type==='disc'){
   g.strokeStyle=color;g.lineWidth=1;g.beginPath();g.ellipse(103,16,7,4.2,0,0,TAU);g.stroke();g.fillStyle='#bdd8cd';g.beginPath();g.ellipse(103,16,5.5,2.3,0,0,TAU);g.fill();g.fillStyle='#f1ffe7';g.fillRect(101,15.4,7,1.2);
  }else if(type==='shard'){
   g.fillStyle='#519baf';g.beginPath();g.moveTo(110,16);g.lineTo(94,11);g.lineTo(88,16);g.lineTo(94,21);g.closePath();g.fill();g.fillStyle='#b8eef0';g.beginPath();g.moveTo(110,16);g.lineTo(94,11);g.lineTo(98,16);g.closePath();g.fill();g.fillStyle='#effff5';g.fillRect(99,15.6,10,.8);
  }else if(type==='bio'){
   g.fillStyle=color+'48';g.beginPath();g.ellipse(98,16,12,4,0,0,TAU);g.fill();g.fillStyle=color;g.beginPath();g.moveTo(110,16);g.bezierCurveTo(108,11,101,11,93,14);g.lineTo(83,16);g.lineTo(94,18);g.bezierCurveTo(102,22,109,20,110,16);g.fill();g.fillStyle='#dff2b3';g.beginPath();g.ellipse(104,15,3,1.2,-.2,0,TAU);g.fill();g.fillStyle='#334d3c';g.beginPath();g.ellipse(99,17,3.4,1.2,.3,0,TAU);g.fill();
  }else if(type==='plasma'){
   const halo=g.createRadialGradient(103,16,0,103,16,10);halo.addColorStop(0,'#e9ffe5');halo.addColorStop(.25,color+'ca');halo.addColorStop(.55,color+'44');halo.addColorStop(1,color+'00');g.fillStyle=halo;g.fillRect(93,6,20,20);g.fillStyle=color;g.beginPath();g.moveTo(110,16);g.bezierCurveTo(105,11,97,12,87,16);g.bezierCurveTo(97,19.5,105,21,110,16);g.fill();g.fillStyle='#eeffe5';g.beginPath();g.ellipse(105,15.8,3,1.4,0,0,TAU);g.fill();
  }else{
   g.fillStyle=type==='rail'?'#81b5d0':'#b98b59';g.fillRect(74,14.7,32,2.6);g.fillStyle=type==='rail'?'#e2f5f5':'#fff0cd';g.fillRect(type==='rail'?83:96,15.4,type==='rail'?27:14,1.2);g.fillStyle='#ffffff';g.fillRect(106,15.5,4,1);
  }
 });}
 function round(g,p,scale,time){
  if(!enabled||!makeSurface||p._gone||p._intercepted||p.ramDrone||p.biter||p.ancientSpear||!supported.has(p.kind)||!Number.isFinite(p.x+p.y+p.vx+p.vy+scale)||!(scale>0))return 0;
  const type=clean&&/bioplasma|corrosive/.test(p.kind)?'bio':family(p.kind),image=projectileSprite(type,colorFor(p));if(!image)return 0;
  const speed=Math.hypot(p.vx,p.vy),baseLength=p.fragment?7:p.fighterRound?clamp(speed*.019,5,20):clamp(speed*(type==='rail'?.08:.045),12,65);
  const animate=enhanced&&!reducedMotion;
  const beat=animate?Math.sin(time*(type==='plasma'||type==='bio'?15:24)+(p.id||0)*1.6180339+(p._gen||0)*2.371):0;
  const length=animate?baseLength*(1+(type==='plasma'||type==='bio'?.10:.055)*beat):baseLength;
  const sx=(clean?length*(type==='rail'?1.15:type==='rocket'?1.1:.8):length)/110,sy=Math.max((p.r||1)*(type==='disc'?1.5:type==='rocket'&&clean?1.25:.65),.65/scale)/4*(animate?1+.035*beat:1);
  const x0=-110*sx,x1=18*sx,y0=-16*sy,y1=16*sy,angle=Math.atan2(p.vy,p.vx),a=Math.cos(angle),b=Math.sin(angle);
  let opacity=!clean&&type==='plasma'&&!reducedFlash&&!reducedMotion?.86+.12*Math.sin((p.age||0)*18):1;
  if(animate)opacity*=clamp(1+(reducedFlash?.025:.07)*beat,0,1);
  stats.rounds++;
  if(typeof g.blitSpriteDirect==='function'){
   for(let i=0;i<4;i++){const x=i===0||i===3?x0:x1,y=i<2?y0:y1;quad[i].x=p.x+x*a-y*b;quad[i].y=p.y+x*b+y*a;}
   if(g.blitSpriteDirect(image,0,0,128,32,quad,opacity,true)){stats.gpuQuads++;stats.draws++;return 2;}
  }
  if(canvasBatch?.g===g){
   const m=canvasBatch.m,tx=p.x+x0*a-y0*b,ty=p.y+x0*b+y0*a;g.setTransform((m.a*a+m.c*b)*sx,(m.b*a+m.d*b)*sx,(-m.a*b+m.c*a)*sy,(-m.b*b+m.d*a)*sy,m.a*tx+m.c*ty+m.e,m.b*tx+m.d*ty+m.f);
   g.globalAlpha=opacity;g.drawImage(image,0,0);stats.draws++;
   if(animate&&!reducedFlash){const prevComposite=g.globalCompositeOperation;g.globalCompositeOperation='screen';g.globalAlpha=opacity*(.20+.10*(beat*.5+.5));g.drawImage(image,74,4,46,24,74,4,46,24);stats.draws++;g.globalCompositeOperation=prevComposite;}
   return 1;
  }
  g.save();g.translate(p.x,p.y);g.rotate(angle);
  g.globalAlpha=opacity;
  g.drawImage(image,x0,y0,128*sx,32*sy);stats.draws++;
  if(animate&&!reducedFlash){g.globalCompositeOperation='screen';g.globalAlpha=opacity*(.20+.10*(beat*.5+.5));g.drawImage(image,74,4,46,24,x0+74*sx,y0+4*sy,46*sx,24*sy);stats.draws++;}
  g.restore();return 1;
 }
 function exhaust(g,cs,length,width,strength,palette,time=0,seed=0){
  if(!enabled||!makeSurface)return false;
  const color=/^#[0-9a-f]{6}$/i.test(palette.engine)?palette.engine:'#99d9e5';
  const image=saveSprite('exhaust:'+color,(g,w,h)=>{
   const gradient=g.createLinearGradient(0,0,w,0);gradient.addColorStop(0,color+'00');gradient.addColorStop(.42,color+'28');gradient.addColorStop(.80,color+'a0');gradient.addColorStop(1,'#eaffef');
   g.fillStyle=gradient;g.beginPath();g.moveTo(0,h*.5);g.bezierCurveTo(w*.4,h*.47,w*.75,h*.1,w,h*.3);g.lineTo(w,h*.7);g.bezierCurveTo(w*.75,h*.9,w*.4,h*.53,0,h*.5);g.fill();
   g.fillStyle='#ecfff1d0';g.beginPath();g.moveTo(w*.28,h*.5);g.lineTo(w,h*.41);g.lineTo(w,h*.59);g.closePath();g.fill();
  });
  const animate=enhanced&&!reducedMotion,flick=animate?.5+.5*Math.sin(time*41+seed*2.17):.5,shimmer=animate?.5+.5*Math.sin(time*17+seed*1.31):.5;
  const drawLength=animate?length*(.86+.16*flick+.06*shimmer):length,drawWidth=animate?width*(.86+.14*flick):width;
  const alpha=clamp((.35+strength*.65)*(animate?.80+.24*flick:1),0,1);
  const prevComposite=g.globalCompositeOperation;g.globalAlpha=alpha;g.drawImage(image,-cs*.35-drawLength,-drawWidth*2.3,drawLength,drawWidth*4.6);stats.plumes++;stats.draws++;
  if(animate&&width>cs*.3){
   const core=.58+.10*shimmer;
   g.globalCompositeOperation='screen';g.globalAlpha=alpha*(.30+.32*flick);
   g.drawImage(image,-cs*.35-drawLength*core,-drawWidth*1.05,drawLength*core,drawWidth*2.1);stats.draws++;
   g.globalCompositeOperation=prevComposite||'source-over';
  }
  return true;
 }
 function effects(g,events,head,count,scale,time,visible,detail=true){
  g.save();
  for(let i=0;i<count&&stats.effects<FX_BUDGET;i++){
   const e=events[(head+i)%events.length],age=time-e.time;if(age<0||!visible(e.x,e.y,e.size*6+60))continue;
   const muzzle=e.kind==='muzzle',blast=e.kind==='blast-hot'||e.kind==='fighter-loss',life=muzzle?(clean&&typeof VFWeaponFeel!=='undefined'?VFWeaponFeel.profile(e.weapon).flash:.16):blast?e.weapon==='compact'?.65:2.4:1;
   if(age>life)continue;stats.effects++;const q=1-age/life,r=Math.max(clean&&muzzle?e.size*.45:e.size,1.5/scale),color=/^#[0-9a-f]{6}$/i.test(e.color)?e.color:'#efb87b';
   g.save();if(clean&&muzzle&&e.muzzle&&e.owner.alive&&!e.owner.transit&&e.owner.warp<=0){const a=e.muzzle,pose=VFCombatPresentation.pose(e.owner,frameFraction,frameDT),previous=a.sample.time===frameSim?a.sample.angle:a.mount.angle,retreat=a.mount.feelShots?VFWeaponFeel.recoilTrain(a.kind,frameTime+frameDT,a.mount.feelShots)*e.owner.model.cs:0,point=VFWeaponFeel.mountedMuzzle(pose,a.center,previous,a.mount.angle,a.length,a.offset,frameFraction,retreat);g.translate(point.x,point.y);g.rotate(point.angle);}else if(clean&&muzzle&&e.owner){const pose=VFCombatPresentation.pose(e.owner,frameFraction,frameDT),c=Math.cos(pose.angle),s=Math.sin(pose.angle);g.translate(pose.x+c*e.localX-s*e.localY,pose.y+s*e.localX+c*e.localY);g.rotate(pose.angle+e.localAngle);}else{g.translate(e.x,e.y);g.rotate(e.angle||0);}
   if(muzzle){
    const energy=/plasma|bio|disrupt|veyra|laser|beam/.test(e.weapon||'');
    g.globalCompositeOperation='screen';blit(g,glow(energy?color:'#efb16b'),r*.4,0,r*(energy?1.7:1.15),q*q*(reducedFlash?.14:clean?.30:.68));
    g.globalAlpha=q*q*(reducedFlash?.35:.9);g.fillStyle=energy?color:'#fff3d4';g.beginPath();g.moveTo(-r*.1,-r*.12);g.lineTo(r*(energy?1.5:2.4),0);g.lineTo(-r*.1,r*.12);g.closePath();g.fill();
   }else if(blast){
    const compact=e.weapon==='compact'||e.kind==='fighter-loss',progress=age/life,heat=Math.exp(-age*(compact?9:4));
    g.globalCompositeOperation='source-over';
    if(age>.12){const smoke=glow('#49433b',true),n=compact?2:detail?7:3;for(let k=0;k<n;k++){const a=hash(e.serial*17+k)*TAU,d=r*(.12+progress*(.6+hash(k+41)))*.7;blit(g,smoke,Math.cos(a)*d,Math.sin(a)*d-(clean?0:age*r*.13),r*(.2+progress*.65),q*.26);}}
    g.globalCompositeOperation='screen';blit(g,glow('#f3a36a'),0,0,r*(.28+Math.min(1,age*4)*1.2),heat*(reducedFlash?.20:.95));
    if(!reducedFlash&&age<.15)blit(g,glow('#ffe0a1'),0,0,r*(.18+age*2),1-age/.15);
    if(!reducedMotion&&age<.8){g.globalAlpha=Math.max(0,1-age/.8)*.32;g.strokeStyle='#c3c7b7';g.lineWidth=Math.max(.7/scale,r*.012);g.beginPath();g.ellipse(0,0,r*(.3+age*3),r*(.18+age*1.7),0,0,TAU);g.stroke();}
    if(detail&&!reducedMotion){const n=compact?5:16;g.strokeStyle='#ffc17c';g.lineWidth=Math.max(.8/scale,r*.025);g.globalAlpha=q*q*.8;g.beginPath();for(let k=0;k<n;k++){const a=hash(e.serial*13+k)*TAU,d=r*(.15+age*(.7+hash(k*7+e.serial)*1.8)),length=r*(.08+q*.24);g.moveTo(Math.cos(a)*d,Math.sin(a)*d);g.lineTo(Math.cos(a)*(d+length),Math.sin(a)*(d+length));}g.stroke();}
   }else{
    g.globalCompositeOperation='screen';blit(g,glow(color),0,0,r*(.3+age*.4),q*q*.35);
   }
   g.restore();
  }
  g.restore();
 }
 function hits(g,rows,scale,visible,detail=true,dim=false){
  g.save();g.globalCompositeOperation='screen';
  for(const e of rows){if(stats.effects>=FX_BUDGET)break;if(e.life<=0||!(e.max>0)||!visible(e.x,e.y,e.size*3)||!Number.isFinite(e.x+e.y+e.size+e.a))continue;
   stats.effects++;const elapsed=clean&&Number.isFinite(e.at)?frameTime-e.at:null;if(elapsed!==null&&(elapsed<0||elapsed>e.max))continue;const q=clamp(elapsed===null?e.life/e.max:1-elapsed/e.max,0,1),age=1-q,r=Math.max(e.size,2/scale),color=/^#[0-9a-f]{6}$/i.test(e.color)?e.color:'#f3b66a';
   if(warfare){
    const shield=e.kind==='shield',penetrated=e.penetrating===true||e.penetrating>0,armor=e.material===1;
    g.save();g.translate(e.x,e.y);g.rotate(e.a);g.globalCompositeOperation='screen';
    blit(g,glow(shield?'#9bcbd6':penetrated?'#ec8e57':armor?'#e0cfad':color),0,0,r*(shield?.75:.40+age*.30),q*q*(dim||reducedFlash?.09:.20));
    g.strokeStyle=shield?'#b8e3e5':penetrated?'#f2ba78':'#e8d5b5';g.lineWidth=Math.max(.7/scale,r*.025);g.globalAlpha=q*q*(dim||reducedFlash?.30:.75);g.beginPath();
    if(shield){g.ellipse(0,0,r*(.25+age*.65),r*(.14+age*.4),0,-1.15,1.15);}
    else if(penetrated){g.moveTo(-r*.10,0);g.lineTo(r*(.3+age*.8),0);g.moveTo(0,-r*.12*q);g.lineTo(0,r*.12*q);}
    else if(detail&&!reducedMotion){for(let k=0;k<5;k++){const a=(hash(((e.x*17+e.y*3)|0)+k*9)-.5)*(armor?2.3:3.4),d=r*(.08+age*(.7+hash(k+3))),len=r*.22*q;g.moveTo(Math.cos(a)*d,Math.sin(a)*d);g.lineTo(Math.cos(a)*(d+len),Math.sin(a)*(d+len));}}
    else{g.moveTo(-r*.1,0);g.lineTo(r*.16,0);}g.stroke();g.restore();continue;
   }
   g.save();g.translate(e.x,e.y);g.rotate(e.a);blit(g,glow(e.kind==='shield'?'#a8dfe8':color),0,0,r*(.55+age*.5),q*q*(dim||reducedFlash?.13:clean?.36:.7));
   g.globalAlpha=q*q*.7;g.lineWidth=Math.max(.8/scale,r*.03);
   if(e.kind==='shield'&&!clean){g.strokeStyle='#b8e3e5';g.beginPath();g.arc(0,0,r*(.24+age*.7),-1.1,1.1);g.stroke();}
   else if(detail&&e.kind!=='shield'){g.strokeStyle='#efbb80';g.beginPath();for(let k=0;k<(clean?5:7);k++){const a=(hash(((e.x*17+e.y*3)|0)+k*9)-.5)*2.7,d=r*(.1+age*(.8+hash(k+3))),len=r*.24*q;g.moveTo(Math.cos(a)*d,Math.sin(a)*d);g.lineTo(Math.cos(a)*(d+len),Math.sin(a)*(d+len));}g.stroke();}
   g.restore();
  }
  g.restore();return true;
 }
 function beginFrame(context={}){frameSim=context.sim??0;frameFraction=context.fraction??1;frameDT=context.dt??1/60;if(context.clean!==undefined)clean=context.clean;warfare=context.fleet===true;enhanced=warfare&&motionFx&&!reducedMotion;if(Number.isFinite(context.sim))frameTime=clean&&typeof VFWeaponFeel!=='undefined'?VFWeaponFeel.clock(context):context.sim;stats.frames++;stats.rounds=stats.draws=stats.gpuQuads=stats.effects=stats.plumes=0;}
 function configure(p={}){for(const key of ['enabled','reducedFlash','reducedMotion','clean','motionFx'])if(typeof p[key]==='boolean'){if(key==='clean')clean=p[key];if(key==='enabled')enabled=p[key];if(key==='reducedFlash')reducedFlash=p[key];if(key==='motionFx')motionFx=p[key];if(key==='reducedMotion')reducedMotion=p[key];if(key==='reducedMotion'||key==='motionFx')enhanced=warfare&&motionFx&&!reducedMotion;}return{enabled,reducedFlash,reducedMotion,clean};}
 function beginRounds(g){if(!enabled||typeof g.blitSpriteDirect==='function'||typeof g.getTransform!=='function')return false;g.save();canvasBatch={g,m:g.getTransform()};return true;}
 function resetRounds(g){if(canvasBatch?.g!==g)return;g.setTransform(canvasBatch.m);g.globalAlpha=1;}
 function endRounds(g){if(canvasBatch?.g!==g)return;g.restore();canvasBatch=null;}
 return {VERSION,terminal(g,p,scale,time){if(stats.effects>=FX_BUDGET)return 0;stats.effects++;return round(g,p,scale,time);},round,effects,hits,exhaust,beginFrame,beginRounds,resetRounds,endRounds,configure,family,useSurfaces(factory){makeSurface=factory;cache.clear();},status(){return{...stats,cache:cache.size,maxCache:MAX_CACHE,enabled,clean,enhanced,motionFx,frameTime};},get enabled(){return enabled;},get motionFx(){return motionFx;},set motionFx(v){motionFx=!!v;enhanced=warfare&&motionFx&&!reducedMotion;}};
});
