/* Cinematic renderer revision 2: cached projectile/effect sprites, a direct
 * textured-quad path for GPUCanvas2D, and age-based animation. Simulation
 * positions, contact order, ammunition and RNG remain owned by the game. */
(function(host,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else host.VFCinematicEngine=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='cinematic-renderer-2',TAU=Math.PI*2,MAX_CACHE=96,FX_BUDGET=1000;
 let enabled=true,reducedFlash=false,reducedMotion=false,makeSurface=null,canvasBatch=null;
 const cache=new Map(),quad=[{x:0,y:0},{x:0,y:0},{x:0,y:0},{x:0,y:0}];
 const stats={frames:0,rounds:0,draws:0,gpuQuads:0,effects:0,plumes:0,builds:0};
 const supported=new Set(['autocannon','canister','disruptor','bioplasma','crystal','laser','beam','rail','gauss','shell','rocket','torpedo','flak','corrosive','veyra-disc','veyra-pulse','fort','blaster','kinetic','plasma','pd']);
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function hash(n){n=Math.imul(n|0,1597334677);n^=n>>>16;return(n>>>0)/4294967296;}
 function family(kind){return /veyra-disc/.test(kind)?'disc':/rail|gauss/.test(kind)?'rail':/rocket|torpedo/.test(kind)?'rocket':/plasma|bio|corros|disrupt|pulse/.test(kind)?'plasma':/crystal/.test(kind)?'shard':'kinetic';}
 function colorFor(p){return /^#[0-9a-f]{6}$/i.test(p.color||'')?p.color:({disc:'#b4f0d9',plasma:'#8fdef0',rail:'#c7e4f0',rocket:'#eeb16b',shard:'#a8e5e6',kinetic:'#e6bb7f'})[family(p.kind)];}
 function saveSprite(key,paint,w=128,h=32){
  if(cache.has(key))return cache.get(key);
  if(!makeSurface)return null;
  if(cache.size>=MAX_CACHE)cache.delete(cache.keys().next().value);
  const canvas=makeSurface(w,h),g=canvas.getContext('2d');paint(g,w,h);cache.set(key,canvas);stats.builds++;return canvas;
 }
 function glow(color,soft=false){return saveSprite((soft?'smoke:':'glow:')+color,(g,w,h)=>{
  const gradient=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
  if(soft){gradient.addColorStop(0,color+'70');gradient.addColorStop(.45,color+'32');gradient.addColorStop(1,color+'00');}
  else{gradient.addColorStop(0,'#fff9e9');gradient.addColorStop(.12,'#fff4dfdb');gradient.addColorStop(.34,color+'b0');gradient.addColorStop(.65,color+'32');gradient.addColorStop(1,color+'00');}
  g.fillStyle=gradient;g.fillRect(0,0,w,h);
 },64,64);}
 function blit(g,image,x,y,r,alpha){if(!image||!(r>0)||!(alpha>0))return;g.globalAlpha=alpha;g.drawImage(image,x-r,y-r,r*2,r*2);stats.draws++;}
 function projectileSprite(type,color){return saveSprite('round:'+type+':'+color,(g)=>{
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
 function round(g,p,scale,time){
  if(!enabled||!makeSurface||p._gone||p._intercepted||p.ramDrone||p.biter||p.ancientSpear||!supported.has(p.kind)||!Number.isFinite(p.x+p.y+p.vx+p.vy+scale)||!(scale>0))return 0;
  const type=family(p.kind),image=projectileSprite(type,colorFor(p));if(!image)return 0;
  const speed=Math.hypot(p.vx,p.vy),length=p.fragment?7:p.fighterRound?clamp(speed*.019,5,20):clamp(speed*(type==='rail'?.08:.045),12,65);
  const sx=length/110,sy=Math.max((p.r||1)*(type==='disc'?1.5:.65),.65/scale)/4;
  const x0=-110*sx,x1=18*sx,y0=-16*sy,y1=16*sy,angle=Math.atan2(p.vy,p.vx),a=Math.cos(angle),b=Math.sin(angle);
  const opacity=type==='plasma'&&!reducedFlash&&!reducedMotion?.86+.12*Math.sin((p.age||0)*18):1;
  stats.rounds++;
  if(typeof g.blitSpriteDirect==='function'){
   for(let i=0;i<4;i++){const x=i===0||i===3?x0:x1,y=i<2?y0:y1;quad[i].x=p.x+x*a-y*b;quad[i].y=p.y+x*b+y*a;}
   if(g.blitSpriteDirect(image,0,0,128,32,quad,opacity,true)){stats.gpuQuads++;stats.draws++;return 2;}
  }
  if(canvasBatch?.g===g){const m=canvasBatch.m,tx=p.x+x0*a-y0*b,ty=p.y+x0*b+y0*a;g.setTransform((m.a*a+m.c*b)*sx,(m.b*a+m.d*b)*sx,(-m.a*b+m.c*a)*sy,(-m.b*b+m.d*a)*sy,m.a*tx+m.c*ty+m.e,m.b*tx+m.d*ty+m.f);g.globalAlpha=opacity;g.drawImage(image,0,0);stats.draws++;return 1;}
  g.save();g.translate(p.x,p.y);g.rotate(angle);
  g.globalAlpha=opacity;
  g.drawImage(image,x0,y0,128*sx,32*sy);stats.draws++;g.restore();return 1;
 }
 function exhaust(g,cs,length,width,strength,palette){
  if(!enabled||!makeSurface)return false;
  const color=/^#[0-9a-f]{6}$/i.test(palette.engine)?palette.engine:'#99d9e5';
  const image=saveSprite('exhaust:'+color,(g,w,h)=>{
   const gradient=g.createLinearGradient(0,0,w,0);gradient.addColorStop(0,color+'00');gradient.addColorStop(.42,color+'28');gradient.addColorStop(.80,color+'a0');gradient.addColorStop(1,'#eaffef');
   g.fillStyle=gradient;g.beginPath();g.moveTo(0,h*.5);g.bezierCurveTo(w*.4,h*.47,w*.75,h*.1,w,h*.3);g.lineTo(w,h*.7);g.bezierCurveTo(w*.75,h*.9,w*.4,h*.53,0,h*.5);g.fill();
   g.fillStyle='#ecfff1d0';g.beginPath();g.moveTo(w*.28,h*.5);g.lineTo(w,h*.41);g.lineTo(w,h*.59);g.closePath();g.fill();
  });
  g.globalAlpha=clamp(.35+strength*.65,0,1);g.drawImage(image,-cs*.35-length,-width*2.3,length,width*4.6);stats.plumes++;stats.draws++;return true;
 }
 function effects(g,events,head,count,scale,time,visible,detail=true){
  g.save();
  for(let i=0;i<count&&stats.effects<FX_BUDGET;i++){
   const e=events[(head+i)%events.length],age=time-e.time;if(age<0||!visible(e.x,e.y,e.size*6+60))continue;
   const muzzle=e.kind==='muzzle',blast=e.kind==='blast-hot'||e.kind==='fighter-loss',life=muzzle?.16:blast?e.weapon==='compact'?.65:2.4:1;
   if(age>life)continue;stats.effects++;const q=1-age/life,r=Math.max(e.size,1.5/scale),color=/^#[0-9a-f]{6}$/i.test(e.color)?e.color:'#efb87b';
   g.save();g.translate(e.x,e.y);g.rotate(e.angle||0);
   if(muzzle){
    const energy=/plasma|bio|disrupt|veyra|laser|beam/.test(e.weapon||'');
    g.globalCompositeOperation='screen';blit(g,glow(energy?color:'#efb16b'),r*.4,0,r*(energy?1.7:1.15),q*q*(reducedFlash?.22:.68));
    g.globalAlpha=q*q*(reducedFlash?.35:.9);g.fillStyle=energy?color:'#fff3d4';g.beginPath();g.moveTo(-r*.1,-r*.12);g.lineTo(r*(energy?1.5:2.4),0);g.lineTo(-r*.1,r*.12);g.closePath();g.fill();
   }else if(blast){
    const compact=e.weapon==='compact'||e.kind==='fighter-loss',progress=age/life,heat=Math.exp(-age*(compact?9:4));
    g.globalCompositeOperation='source-over';
    if(age>.12){const smoke=glow('#49433b',true),n=compact?2:detail?7:3;for(let k=0;k<n;k++){const a=hash(e.serial*17+k)*TAU,d=r*(.12+progress*(.6+hash(k+41)))*.7;blit(g,smoke,Math.cos(a)*d,Math.sin(a)*d-age*r*.13,r*(.2+progress*.65),q*.26);}}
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
   stats.effects++;const q=clamp(e.life/e.max,0,1),age=1-q,r=Math.max(e.size,2/scale),color=/^#[0-9a-f]{6}$/i.test(e.color)?e.color:'#f3b66a';
   g.save();g.translate(e.x,e.y);g.rotate(e.a);blit(g,glow(e.kind==='shield'?'#a8dfe8':color),0,0,r*(.55+age*.5),q*q*(dim||reducedFlash?.2:.7));
   g.globalAlpha=q*q*.7;g.lineWidth=Math.max(.8/scale,r*.03);
   if(e.kind==='shield'){g.strokeStyle='#b8e3e5';g.beginPath();g.arc(0,0,r*(.24+age*.7),-1.1,1.1);g.stroke();}
   else if(detail){g.strokeStyle='#efbb80';g.beginPath();for(let k=0;k<7;k++){const a=(hash(((e.x*17+e.y*3)|0)+k*9)-.5)*2.7,d=r*(.1+age*(.8+hash(k+3))),len=r*.24*q;g.moveTo(Math.cos(a)*d,Math.sin(a)*d);g.lineTo(Math.cos(a)*(d+len),Math.sin(a)*(d+len));}g.stroke();}
   g.restore();
  }
  g.restore();return true;
 }
 function beginFrame(){stats.frames++;stats.rounds=stats.draws=stats.gpuQuads=stats.effects=stats.plumes=0;}
 function configure(p={}){for(const key of ['enabled','reducedFlash','reducedMotion'])if(typeof p[key]==='boolean'){if(key==='enabled')enabled=p[key];if(key==='reducedFlash')reducedFlash=p[key];if(key==='reducedMotion')reducedMotion=p[key];}return{enabled,reducedFlash,reducedMotion};}
 function beginRounds(g){if(!enabled||typeof g.blitSpriteDirect==='function'||typeof g.getTransform!=='function')return false;g.save();canvasBatch={g,m:g.getTransform()};return true;}
 function resetRounds(g){if(canvasBatch?.g!==g)return;g.setTransform(canvasBatch.m);g.globalAlpha=1;}
 function endRounds(g){if(canvasBatch?.g!==g)return;g.restore();canvasBatch=null;}
 return {VERSION,round,effects,hits,exhaust,beginFrame,beginRounds,resetRounds,endRounds,configure,family,useSurfaces(factory){makeSurface=factory;cache.clear();},status(){return{...stats,cache:cache.size,maxCache:MAX_CACHE,enabled};},get enabled(){return enabled;}};
});
