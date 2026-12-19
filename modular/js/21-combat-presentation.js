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
 let spectacle=false,flashDim=false,clean=false;
 function configure(prefs={}){if(typeof prefs.clean==='boolean')clean=prefs.clean;if(typeof prefs.spectacle==='boolean')spectacle=prefs.spectacle;if(typeof prefs.reducedFlash==='boolean')flashDim=prefs.reducedFlash;return{enabled,spectacle,reducedFlash:flashDim};}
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
 // Spectacle toolkit ("turned up"). Everything below runs only inside the
 // spectacle branches, derives from stored event data plus the sim clock, and
 // never reads RNG: scatter comes from the integer hash `mix`. Glow comes from
 // baked radial sprites (white-hot centre, tinted falloff; a leading '~' bakes a
 // soft puff with no white core) built through a surface factory the host
 // injects, so this module stays DOM-free for Node tests; with no factory a
 // bloom falls back to three stacked discs. Per-frame budgets reset in draw()
 // and are consumed in call order, which keeps a thousand-ship brawl bounded
 // and the output deterministic.
 let makeSurface=null,bloomUsed=0,trailUsed=0,sparkUsed=0;const glowSprites=new Map(),BLOOM_BUDGET=520,TRAIL_BUDGET=200,SPARK_BUDGET=520;
 function useSurfaces(factory){makeSurface=typeof factory==='function'?factory:null;glowSprites.clear();}
 function mix(n){n=Math.imul(n|0,2654435761);n^=n>>>15;n=Math.imul(n,2246822519);n^=n>>>13;return(n>>>0)/4294967296;}
 function hexRGB(c){const m=/^#([0-9a-f]{3}|[0-9a-f]{6})(?:[0-9a-f]{2})?$/i.exec(c);if(!m)return null;let h=m[1];if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];const n=parseInt(h,16);return[(n>>16)&255,(n>>8)&255,n&255];}
 function glowSprite(color){
   if(!makeSurface||typeof color!=='string')return null;let s=glowSprites.get(color);if(s!==undefined)return s;if(glowSprites.size>=48)return null;s=null;const soft=color.charCodeAt(0)===126,rgb=hexRGB(soft?color.slice(1):color);
   if(rgb){try{const c=makeSurface(64,64),g=c&&c.getContext&&c.getContext('2d');if(g){const r=g.createRadialGradient(32,32,0,32,32,32),col=a=>'rgba('+rgb[0]+','+rgb[1]+','+rgb[2]+','+a+')';
     if(soft){r.addColorStop(0,col(.6));r.addColorStop(.45,col(.32));r.addColorStop(.8,col(.08));r.addColorStop(1,col(0));}
     else{r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.1,'rgba(255,255,255,.9)');r.addColorStop(.3,col(.8));r.addColorStop(.58,col(.28));r.addColorStop(.82,col(.07));r.addColorStop(1,col(0));}
     g.fillStyle=r;g.fillRect(0,0,64,64);s=c;}}catch(error){s=null;}}
   glowSprites.set(color,s);return s;
 }
 function blit(g,x,y,r,color,alpha){
   if(!(r>0)||!(alpha>0)||!Number.isFinite(x+y+r))return;const a=alpha>1?1:alpha,sprite=glowSprite(color);
   if(sprite){g.globalAlpha=a;g.drawImage(sprite,x-r,y-r,r*2,r*2);return;}
   const flat=color.charCodeAt(0)===126?color.slice(1):color;g.fillStyle=flat;g.globalAlpha=a*.16;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.globalAlpha=a*.28;g.beginPath();g.arc(x,y,r*.55,0,TAU);g.fill();
   if(color.charCodeAt(0)!==126){g.globalAlpha=a*.55;g.fillStyle='#fff6e6';g.beginPath();g.arc(x,y,r*.2,0,TAU);g.fill();}
 }
 function bloom(g,x,y,r,color,alpha){if(bloomUsed>=BLOOM_BUDGET)return;bloomUsed++;blit(g,x,y,r,color,alpha);}
 // Soft capsule: the radial sprite stretched along a segment, so a glow has
 // feathered edges instead of the hard plank a wide flat stroke would paint.
 function streak(g,x0,y0,x1,y1,w,color,alpha){
   const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);if(!(len>1e-6)||!(alpha>0)||!(w>0)||!Number.isFinite(len+w))return;const sprite=glowSprite(color);
   if(!sprite){g.strokeStyle=color.charCodeAt(0)===126?color.slice(1):color;g.globalAlpha=Math.min(1,alpha)*.5;g.lineWidth=w*.8;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();return;}
   g.save();g.translate((x0+x1)/2,(y0+y1)/2);g.rotate(Math.atan2(dy,dx));g.globalAlpha=Math.min(1,alpha);g.drawImage(sprite,-len/2-w,-w,len+w*2,w*2);g.restore();
 }
 // Hyper tracer: feathered glow capsule, white-hot leading core, magenta/cyan
 // fringe, tinted bloom head and a white pit. Bounded by TRAIL_BUDGET.
 function hotTrail(g,p,x,y,color,st,scale,length){
   if(typeof VFCinematicArt!=='undefined'&&VFCinematicArt.enabled&&!/plasma|bio|disrupt|veyra|crystal|corros|laser|beam/i.test(p.kind||'')){
    const speed=Math.hypot(p.vx,p.vy)||1,ux=p.vx/speed,uy=p.vy/speed,tail=Math.min(length,22),width=Math.max(.65/scale,(p.r||1)*.42);
    g.globalCompositeOperation='screen';g.strokeStyle='#d9b47a';g.globalAlpha=.34;g.lineWidth=width*2.4;g.beginPath();g.moveTo(p.x-ux*tail,p.y-uy*tail);g.lineTo(p.x,p.y);g.stroke();
    g.strokeStyle='#fff2d1';g.globalAlpha=.9;g.lineWidth=width;g.beginPath();g.moveTo(p.x-ux*tail*.55,p.y-uy*tail*.55);g.lineTo(p.x,p.y);g.stroke();return;
   }
   const r=Math.max(.6/scale,(p.r||1)*(p.fighterRound?.5:.8)),dx=p.x-x,dy=p.y-y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,off=Math.max(.8/scale,r*.8),tail=length*(p.fighterRound?.8:1.2);
   g.globalCompositeOperation='lighter';
   streak(g,p.x-ux*tail,p.y-uy*tail,p.x,p.y,Math.max(2.4/scale,r*st.glow*1.5),color,.8);
   g.strokeStyle='#fffaf0';g.globalAlpha=.8;g.lineWidth=Math.max(.45/scale,r*.4);g.beginPath();g.moveTo(p.x-ux*length*.55,p.y-uy*length*.55);g.lineTo(p.x,p.y);g.stroke();
   g.lineWidth=Math.max(.45/scale,r*.4);g.globalAlpha=.3;g.strokeStyle='#ff3cb4';g.beginPath();g.moveTo(x-uy*off,y+ux*off);g.lineTo(p.x-uy*off,p.y+ux*off);g.stroke();g.strokeStyle='#3cdcff';g.beginPath();g.moveTo(x+uy*off,y-ux*off);g.lineTo(p.x+uy*off,p.y-ux*off);g.stroke();
   blit(g,p.x,p.y,Math.max(4/scale,r*5*st.halo),color,.7);blit(g,p.x,p.y,Math.max(2/scale,r*2),'#ffffff',.9);
 }
 // Muzzle: ignition bloom, white pit, flash lance and a six-spark cone on the barrel axis.
 function hotMuzzle(g,e,q,scale){
   if(typeof VFCinematicArt!=='undefined'&&VFCinematicArt.enabled&&!/plasma|bio|disrupt|veyra|crystal|corros|laser|beam/i.test(e.weapon||'')){
    const r=Math.max(e.size,2/scale);g.save();g.translate(e.x,e.y);g.rotate(e.angle);g.globalCompositeOperation='screen';
    bloom(g,r*.5,0,r*1.8,'#ffc888',q*q*.4);g.fillStyle='#fff0cf';g.globalAlpha=q*q*.9;g.beginPath();g.moveTo(-r*.1,-r*.14);g.lineTo(r*(1.2+(1-q)*2),0);g.lineTo(-r*.1,r*.14);g.closePath();g.fill();
    g.strokeStyle='#e3a05a';g.lineWidth=Math.max(.7/scale,r*.04);g.globalAlpha=q*q*.65;g.beginPath();for(const a of [-.38,.38]){g.moveTo(r*.25,0);g.lineTo(Math.cos(a)*r*1.2,Math.sin(a)*r*1.2);}g.stroke();g.restore();return;
   }
   const ph=1-q,R=Math.max(e.size,3.5/scale),sd=e.serial;g.save();g.translate(e.x,e.y);g.rotate(e.angle);g.globalCompositeOperation='lighter';
   bloom(g,R*.9,0,R*(2.4+ph*1.4),e.color,q*q*.85);bloom(g,0,0,R*(1.1-ph*.4),'#ffffff',q*.9);
   g.strokeStyle='#fff7e0';g.globalAlpha=q*q*.85;g.lineWidth=Math.max(.8/scale,R*.18);g.beginPath();g.moveTo(R*.3,0);g.lineTo(R*(2.4+ph*8),0);g.stroke();
   g.strokeStyle=e.color;g.globalAlpha=q*.45;g.lineWidth=Math.max(1.3/scale,R*.45);g.beginPath();g.moveTo(R*.3,0);g.lineTo(R*(1.8+ph*5.5),0);g.stroke();
   g.strokeStyle='#ffe9b8';g.lineWidth=Math.max(.6/scale,R*.09);g.globalAlpha=q*q*.85;g.beginPath();
   for(let k=0;k<6;k++){const a=(mix(sd*7+k)-.5)*1.1,l0=R*(.7+ph*(1.6+mix(k+sd)*2.4)),l1=l0+R*(.6+mix(k*3+sd)*1);g.moveTo(Math.cos(a)*l0,Math.sin(a)*l0);g.lineTo(Math.cos(a)*l1,Math.sin(a)*l1);}g.stroke();
   g.restore();
 }
 // Detonation. Additive throughout: a light burst that washes the scene, a
 // whiteout core, a fireball that cools from orange to ember red, twin
 // shockwaves plus a cold outer ring, an anamorphic lens streak, a spark fan,
 // embers and soot. Compact fighter losses run a shorter, smaller cut.
 function blastHot(g,e,age,scale,detail){
   const compact=e.weapon==='compact',life=compact?.45:1,ph=age/life,q=1-ph;if(q<=0)return;
   const S=Math.max(e.size,(compact?4:8)/scale),dim=flashDim?.4:1,sd=e.serial,hold=1-ph*ph,fast=q*q;g.save();g.translate(e.x,e.y);
   if(detail&&!compact){bloom(g,S*.1*ph,-S*.35*ph,S*(1.2+ph*2.8),'~#12121a',q*.4);}
   g.globalCompositeOperation='lighter';
   if(!flashDim&&ph<.3){const b=1-ph/.3;bloom(g,0,0,S*(compact?4.5:4),'~#ff9a50',b*b*.5);}
   if(!flashDim)bloom(g,0,0,S*(1.9-1.1*ph),'#fff4d0',hold);
   bloom(g,0,0,S*(1.2+ph*2.4),'#ffa03a',hold*(1-ph)*.95*dim);bloom(g,0,0,S*(1.2+ph*2.4),'#e5501a',hold*ph*.9*dim);bloom(g,0,0,S*(.7+ph*1.3),'#ffd070',q*.7*dim);
   if(detail&&bloomUsed<BLOOM_BUDGET*.6)for(let k=0,lobes=compact?2:4;k<lobes;k++){const a=k*1.5708+mix(sd+k*3)*1.2,d=S*(.3+ph*.5)*(.6+mix(sd*3+k));bloom(g,Math.cos(a)*d,Math.sin(a)*d,S*(.8+ph*1.2),k%2?'#ffa03a':'#ff7a22',hold*.55*dim);}
   g.strokeStyle='#fff6e6';g.lineWidth=Math.max(1.6/scale,S*.03);g.globalAlpha=Math.min(1,q*1.1)*dim;g.beginPath();g.arc(0,0,S*(.3+Math.min(1,ph*1.45)*3.8),0,TAU);g.stroke();
   g.strokeStyle='#ffb35a';g.lineWidth=Math.max(3/scale,S*.12);g.globalAlpha=Math.min(1,q*.95)*dim;g.beginPath();g.arc(0,0,S*(.3+ph*2.3),0,TAU);g.stroke();
   if(!compact){g.strokeStyle='#8fcfff';g.lineWidth=Math.max(1.2/scale,S*.04);g.globalAlpha=fast*.4*dim;g.beginPath();g.arc(0,0,S*(.3+ph*4.6),0,TAU);g.stroke();}
   if(!flashDim){const L=S*(compact?3:6.5)*(.5+ph*.5),w=Math.max(.9/scale,S*.05);g.fillStyle='#cfe6ff';g.globalAlpha=fast*.65;g.beginPath();g.moveTo(-L,0);g.lineTo(0,-w);g.lineTo(L,0);g.lineTo(0,w);g.closePath();g.fill();}
   if(detail){
     const n=compact?10:24;g.lineWidth=Math.max(.9/scale,S*.035);
     for(let pass=0;pass<2;pass++){g.strokeStyle=pass?'#ffb04a':'#fff3d6';g.globalAlpha=hold*(pass?.85:.95)*dim;g.beginPath();for(let k=pass;k<n;k+=2){const a=k*2.39996+sd*.71,v=.55+mix(sd*13+k),r0=S*(.35+ph*v*3),r1=r0+S*(.3+.85*q)*v;g.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);g.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);}g.stroke();}
     g.fillStyle='#ffd9a0';const m=compact?5:12;for(let k=0;k<m;k++){const a=mix(sd*5+k)*TAU,v=.5+mix(sd*3+k*7)*1.4,rr=S*(.5+ph*v*2),sz=Math.max(1.1/scale,S*.035)*(1+k%3);g.globalAlpha=hold*.9*dim;g.fillRect(Math.cos(a)*rr-sz/2,Math.sin(a)*rr*.85-ph*S*.25-sz/2,sz,sz);}
     bloom(g,0,0,S*(.9+ph*1.1),'~#ff5a1e',fast*.5*dim);
   }
   g.restore();
 }
 // Contact flare for the bounded hitEffects records (drawn in their local frame).
 function hotHit(g,e,q,progress,scale,detail,reducedFlash,alpha){
   if(reducedFlash||bloomUsed>=BLOOM_BUDGET)return;const R=Math.max(e.size,3.5/scale);g.globalCompositeOperation='lighter';
   const hold=1-progress*progress;bloom(g,0,0,R*(2.3-1.1*progress),e.color,hold*alpha);bloom(g,0,0,R*(1-.5*progress),'#ffffff',hold*hold);g.strokeStyle='#fff3e0';
   if(e.kind==='shield'){g.globalAlpha=q*.8*alpha;g.lineWidth=Math.max(1/scale,R*.04);g.beginPath();g.arc(0,0,R*(.2+progress*.75),-1.15,1.15);g.stroke();}
   else if(e.kind==='shock'){g.globalAlpha=q*.8*alpha;g.lineWidth=Math.max(1.1/scale,R*.035);g.beginPath();g.arc(0,0,R*(.2+progress*1.3),0,TAU);g.stroke();}
   else if(detail){const seed=(e.x*7.13+e.y*3.71)|0;g.lineWidth=Math.max(.8/scale,R*.03);g.globalAlpha=q*q*.95*alpha;g.beginPath();for(let j=0;j<4;j++){const a=Math.sin(j*2.399+seed*.37+1.1)*1.4,l0=R*(.2+progress*.8),l1=l0+R*(.3+(j%3)*.12);g.moveTo(Math.cos(a)*l0,Math.sin(a)*l0);g.lineTo(Math.cos(a)*l1,Math.sin(a)*l1);}g.stroke();}
 }
 // World particles (blast fireball, flash, sparks). Returns true when it drew
 // the particle, false to let the host keep its legacy drawing.
 function particle(g,p,x,y,q,scale){
   if(!enabled||!spectacle)return false;const kind=p.kind;
   if(kind==='spark'){
     const vx=p.vx||0,vy=p.vy||0,sp=Math.hypot(vx,vy);if(!(sp>1e-6)||sparkUsed>=SPARK_BUDGET)return false;sparkUsed++;
     const len=Math.max(4/scale,Math.min(34,sp*.08)),ux=vx/sp,uy=vy/sp,w=Math.max(.9/scale,p.size*.34);
     g.strokeStyle='#ff9a3c';g.globalAlpha=q*.85;g.lineWidth=w;g.beginPath();g.moveTo(x-ux*len,y-uy*len);g.lineTo(x,y);g.stroke();
     if(!flashDim){g.strokeStyle='#fff0c8';g.globalAlpha=q;g.lineWidth=w*.7;g.beginPath();g.moveTo(x-ux*len*.35,y-uy*len*.35);g.lineTo(x,y);g.stroke();}
     return true;
   }
   if(kind==='blast'){if(bloomUsed>=BLOOM_BUDGET-8)return false;bloom(g,x,y,p.size*(1.2+1.8*(1-q)),'#ff9a4a',q*.8*(flashDim?.45:1));return true;}
   if(kind==='flash'){if(bloomUsed>=BLOOM_BUDGET)return false;bloom(g,x,y,p.size*2.2,'#ffd9a0',q*.9*(flashDim?.45:1));if(!flashDim)bloom(g,x,y,p.size*.9,'#ffffff',q);return true;}
   return false;
 }
 // Beam passage: feathered sheath, jittered white-hot core, muzzle bloom and
 // (when the beam actually stopped short of its range) an endpoint flare that
 // chews sparks. Jitter comes from the sim clock through `mix`.
 function beam(g,x0,y0,x1,y1,color,k,scale,time,hit){
   if(!enabled||!spectacle||!(k>0))return false;if(clean){g.save();g.globalCompositeOperation='screen';g.strokeStyle=color;g.globalAlpha=k*(flashDim?.20:.34);g.lineWidth=Math.max(2/scale,1.2);g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.globalAlpha=k*.85;g.strokeStyle='#edf8e9';g.lineWidth=Math.max(.55/scale,.35);g.stroke();if(hit)blit(g,x1,y1,Math.max(3/scale,2.2),color,k*(flashDim?.18:.48));g.restore();return true;}const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);if(!(len>1e-6)||!Number.isFinite(len+k+time))return false;
   const nx=-dy/len,ny=dx/len,fl=flashDim?.7:.86+.14*Math.sin(time*113+x0*.0007),frame=Math.floor(time*30);
   g.save();g.globalCompositeOperation='lighter';streak(g,x0,y0,x1,y1,Math.max(16/scale,4),color,k*.85*fl);
   const segs=Math.max(2,Math.min(26,Math.ceil(len*scale/18))),amp=flashDim?0:2.4/scale;g.strokeStyle='#fff0e4';g.globalAlpha=k*fl;g.lineWidth=Math.max(2.8/scale,1.2);g.beginPath();g.moveTo(x0,y0);
   for(let i=1;i<segs;i++){const t=i/segs,o=(mix(frame*131+i*17)-.5)*2*amp;g.lineTo(x0+dx*t+nx*o,y0+dy*t+ny*o);}g.lineTo(x1,y1);g.stroke();
   g.strokeStyle=color;g.globalAlpha=k*.7*fl;g.lineWidth=Math.max(7/scale,2);g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();
   bloom(g,x0,y0,Math.max(15/scale,3),color,k*.95*fl);if(!flashDim)bloom(g,x0,y0,Math.max(6/scale,1.2),'#ffffff',k);
   if(hit){bloom(g,x1,y1,Math.max(36/scale,5),color,k*fl);if(!flashDim){bloom(g,x1,y1,Math.max(14/scale,2),'#ffffff',k);}
     g.strokeStyle='#ffe6c0';g.lineWidth=Math.max(1/scale,.6);g.globalAlpha=k*.9;g.beginPath();for(let j=0;j<10;j++){const a=mix(frame*7+j)*TAU,l0=Math.max(8/scale,1)*(.6+mix(frame+j*5)),l1=l0+Math.max(16/scale,2)*(.5+mix(j*3+frame));g.moveTo(x1+Math.cos(a)*l0,y1+Math.sin(a)*l0);g.lineTo(x1+Math.cos(a)*l1,y1+Math.sin(a)*l1);}g.stroke();}
   g.restore();return true;
 }
 function note(kind,x,y,angle,size,color,time,weapon){if(!enabled||!Number.isFinite(x+y+angle+size+time))return;if(count===800){head=(head+1)%800;count--;}const row={kind,x,y,angle,size,color,time,serial:serial++};if(typeof weapon==='string'&&weapon)row.weapon=weapon;events[(head+count)%800]=row;count++;return row;}
 function shot(x,y,angle,size,kind,time,owner,anchor){const e=note('muzzle',x,y,angle,size,palettes[kind]||'#ffdd98',clean?time-1/60:time,kind);if(clean&&owner&&e){if(anchor)e.muzzle=anchor;const c=Math.cos(owner.angle),s=Math.sin(owner.angle),dx=x-owner.x,dy=y-owner.y;e.owner=owner;e.localX=dx*c+dy*s;e.localY=-dx*s+dy*c;e.localAngle=angle-owner.angle;}}
 function impact(kind,x,y,size,color,angle,time,tag){note(kind,x,y,angle,size,color,time,tag);}
 function rememberDrive(s,drive,persist=false){if(!enabled&&!persist)return;let row=drives.get(s);if(!row||row.drive!==drive){row={drive,throttle:new Float64Array(drive.axes.length)};drives.set(s,row);}row.throttle.set(drive.throttles);if(persist){row.publication??=[s,{drive:{axes:row.drive.axes},throttle:row.throttle}];s.driveVisual=row.publication[1];}}
 // A current-motion exhaust trace, not a stored trajectory or a larger hull.
 // The nozzle transform already comes from the real installed thruster. One
 // bounded curve per main drive keeps dense wings independent of effect pools.
 function fighterExhaust(g,s,cs,length,width,strength,angle,scale,palette,reducedMotion,reducedFlash,main){
  if(!main||reducedMotion||reducedFlash||s.r*scale<2.5||!Number.isFinite(s.vx+s.vy+s.angle+s.r)||Math.hypot(s.vx,s.vy)<s.r*.8)return;
  const facing=s.angle+angle,ca=Math.cos(facing),sa=Math.sin(facing),vx=s.vx*ca+s.vy*sa,vy=-s.vx*sa+s.vy*ca;
  const tailX=-clamp(vx*.06,-s.r*1.8,s.r*1.8),tailY=-clamp(vy*.06,-s.r*.85,s.r*.85),nozzle=-cs*.35;
  g.globalAlpha=.18*strength;g.strokeStyle=palette.engine;g.lineWidth=width*.58;g.beginPath();g.moveTo(nozzle,0);g.quadraticCurveTo(nozzle-length,0,nozzle-length+tailX,tailY);g.stroke();
 }
 function engine(g,s,scale,time,C,compact=false,reducedMotion=false,reducedFlash=false){if(!enabled||!s.componentState)return false;const row=s.driveVisual||drives.get(s);if(s.model.cs*scale<.22||!row||s.componentState.output?.bridge<=0||s.componentState.output?.power<=0)return true;const bp=s.model.blueprint,cs=s.model.cs,palette=C.paletteFor(bp.faction);g.save();g.globalCompositeOperation='screen';
  for(let i=0;i<row.drive.axes.length;i++){const axis=row.drive.axes[i],throttle=row.throttle[i],part=bp.parts[axis.part];if(Math.abs(throttle)<.025||s.componentState.health[axis.part]<.25)continue;const dims=C.size(part),x=(part.x+dims.w/2-s.model.nx/2)*cs,y=(part.y+dims.h/2-s.model.ny/2)*cs,angle=Math.atan2(axis.y*throttle,axis.x*throttle),strength=Math.abs(throttle),main=part.kind==='thruster';
   if(scale*cs<.4&&!main)continue;const wave=.94+.06*Math.sin(time*23+s.id*1.7+i),length=cs*(main?3.4:1.6)*strength*wave,width=cs*(main?.42:.22);g.save();g.translate(x,y);g.rotate(angle);
   if(compact&&s.type==='fighter')fighterExhaust(g,s,cs,length,width,strength,angle,scale,palette,reducedMotion,reducedFlash,main);
   if(typeof VFCinematicEngine!=='undefined'&&VFCinematicEngine.exhaust(g,cs,length,width,strength,palette,time,s.id+i)){g.restore();continue;}
   g.globalAlpha=.16+.25*strength;g.fillStyle=palette.engine;g.beginPath();g.moveTo(-cs*.35,-width);g.lineTo(-cs*.35-length,-width*.16);g.lineTo(-cs*.35-length,width*.16);g.lineTo(-cs*.35,width);g.closePath();g.fill();g.globalAlpha=.9*strength;g.fillStyle='#e5faff';g.beginPath();g.moveTo(-cs*.35,-width*.33);g.lineTo(-cs*.35-length*.65,0);g.lineTo(-cs*.35,width*.33);g.closePath();g.fill();g.restore();
  }g.restore();return true;
 }
 function draw(g,scale,time,visible,detail=true){if(!enabled)return;bloomUsed=trailUsed=sparkUsed=0;while(count&&time-events[head].time>(typeof VFCinematicEngine!=='undefined'&&VFCinematicEngine.enabled?2.5:1.2)){events[head]=undefined;head=(head+1)%800;count--;}if(spectacle&&typeof VFCinematicEngine!=='undefined'&&VFCinematicEngine.enabled){VFCinematicEngine.effects(g,events,head,count,scale,time,visible,detail);return;}g.save();g.globalCompositeOperation='screen';
  for(let i=0;i<count;i++){const e=events[(head+i)%800],age=time-e.time;if(age<0||age>1.2||!visible(e.x,e.y,e.kind==='blast-hot'?e.size*4.5+20:e.size*2+20))continue;const muzzle=e.kind==='muzzle',life=muzzle?.18:e.kind==='fighter-loss'?.3:e.kind==='blast-hot'?(e.weapon==='compact'?.45:1.0):1.0,q=1-age/life;if(q<=0)continue;if(e.kind==='blast-hot'){if(spectacle)blastHot(g,e,age,scale,detail);continue;}g.save();g.translate(e.x,e.y);g.rotate(e.angle);g.fillStyle=e.color;g.strokeStyle=e.color;g.globalAlpha=q*q*.65;
   if(muzzle){const radius=Math.max(1.5/scale,e.size*.26);g.beginPath();g.moveTo(-radius*.2,-radius*.45);g.lineTo(radius*(1+age*7),0);g.lineTo(-radius*.2,radius*.45);g.closePath();g.fill();g.globalAlpha=q*.95;g.fillStyle='#fff5dc';g.fillRect(-radius*.15,-radius*.15,radius*.4,radius*.24);}
   else if(e.kind==='shield'||e.kind==='shock'){g.lineWidth=Math.max(.8/scale,e.size*.035);g.beginPath();g.arc(0,0,e.size*(.15+age*1.2),e.kind==='shield'?-.8:0,e.kind==='shield'?.8:TAU);g.stroke();if(detail){g.globalAlpha=q*.10;g.beginPath();g.arc(0,0,e.size*(.12+age*.75),0,TAU);g.fill();}}
   else{const n=e.kind==='fighter-loss'?3:detail?7:3;g.lineWidth=Math.max(.7/scale,.8);for(let i=0;i<n;i++){const phase=(i*2.399+e.serial*.73),a=Math.sin(phase)*1.35,length=e.size*(.2+age*(.9+(i%3)*.3)),x=Math.cos(a)*length,y=Math.sin(a)*length;g.globalAlpha=q*q*(.5+(i%2)*.25);g.beginPath();g.moveTo(x*.65,y*.65);g.lineTo(x,y);g.stroke();}g.globalAlpha=q*q*.15;g.beginPath();g.arc(0,0,Math.max(2/scale,e.size*.2)*q,0,TAU);g.fill();}g.restore();
   // Spectacle layer: same event, three extra passes. All inputs (serial, age,
   // size, color, and the stored muzzle weapon kind) are stored at note time;
   // nothing here reads RNG or the clock.
   if(spectacle){const dim=flashDim?.45:1,st=spectacleStyleFor(e.weapon),base=e.kind==='fighter-loss'?1.7:1,halo=base*st.halo;g.save();g.translate(e.x,e.y);
    if(!flashDim){g.globalAlpha=q*.7*dim;g.fillStyle='#fff6e6';g.beginPath();g.arc(0,0,Math.max(1/scale,st.core*e.size*.065*(muzzle?q:1)),0,TAU);g.fill();}
    g.globalAlpha=q*st.haloAlpha*dim;g.strokeStyle=e.color;g.lineWidth=Math.max(.6/scale,.8);g.beginPath();g.arc(0,0,halo*e.size*(.25+age*1.35),0,TAU);g.stroke();
    g.lineWidth=Math.max(.6/scale,.7);for(let k=0;k<5;k++){const phase=(k*2.39996+e.serial*1.31),a=Math.sin(phase)*1.5,length=halo*e.size*(.25+age*(.9*st.spark+(k%3)*.3)),x=Math.cos(a)*length,y=Math.sin(a)*length;g.globalAlpha=q*q*(.4+(k%2)*.2)*dim;g.beginPath();g.moveTo(x*.6,y*.6);g.lineTo(x,y);g.stroke();}
    g.restore();if(muzzle&&!flashDim&&e.size*scale>=.6)hotMuzzle(g,e,q,scale);}
  }g.restore();
 }
 // Contact effects have one owner: the existing bounded hitEffects records.
 // Reading their remaining life also preserves cues after a presentation pool
 // clear. Shield contact art stays local instead of painting a full ring.
 function drawHits(g,hits,scale,visible,detail=true,reducedFlash=false){
  if(enabled&&spectacle&&typeof VFCinematicEngine!=='undefined'&&VFCinematicEngine.enabled)return VFCinematicEngine.hits(g,hits,scale,visible,detail,reducedFlash);
  if(!enabled)return false;g.save();g.globalCompositeOperation='screen';
  for(let i=0;i<hits.length;i++){const e=hits[i];if(e.life<=0||e.max<=0||!Number.isFinite(e.x+e.y+e.size+e.a+e.life+e.max)||!visible(e.x,e.y,e.size*2))continue;const q=clamp(e.life/e.max,0,1),progress=1-q,alpha=reducedFlash?.45:1;g.save();g.translate(e.x,e.y);g.rotate(e.a);g.strokeStyle=e.color;g.fillStyle=e.color;g.globalAlpha=q*q*.65*alpha;
   if(e.kind==='shield'){g.lineWidth=Math.max(.8/scale,e.size*.035);g.beginPath();g.arc(0,0,e.size*(.12+progress*.36),-.8,.8);g.stroke();}
   else if(e.kind==='shock'){g.lineWidth=Math.max(.8/scale,e.size*.035);g.beginPath();g.arc(0,0,e.size*(.15+progress*1.3),0,TAU);g.stroke();}
   else{const n=detail?5:3;g.lineWidth=Math.max(.7/scale,.8);for(let j=0;j<n;j++){const a=Math.sin(j*2.399+i*.73)*1.35,length=e.size*(.15+progress*(.9+(j%3)*.3)),x=Math.cos(a)*length,y=Math.sin(a)*length;g.globalAlpha=q*q*(.5+(j%2)*.25)*alpha;g.beginPath();g.moveTo(x*.65,y*.65);g.lineTo(x,y);g.stroke();}}
   if(spectacle){const dim=reducedFlash?.2:.45;g.globalAlpha=q*.2*alpha;g.strokeStyle=e.color;g.lineWidth=Math.max(.7/scale,.9);g.beginPath();g.arc(0,0,e.size*(.35+progress*1.7),0,TAU);g.stroke();if(!reducedFlash){g.globalAlpha=q*q*.5;g.fillStyle='#fff6e6';g.beginPath();g.arc(0,0,Math.max(1/scale,e.size*.07)*q,0,TAU);g.fill();}hotHit(g,e,q,progress,scale,detail,reducedFlash,alpha);}
   g.restore();
  }g.restore();return true;
 }
 function trail(g,p,scale){if(!enabled||p.pd||p.fragment||!Number.isFinite(p.vx+p.vy))return;const kind=p.kind,color=palettes[kind]||p.color;if(!color)return;const speed=Math.hypot(p.vx,p.vy);if(!speed)return;const fs=!!p.fighterRound,fr=(p.r||1)*(fs?.55:1),length=fs?Math.min(12,Math.max(4,speed*.016)):Math.min(32,Math.max(4,speed*.035)),x=p.x-p.vx/speed*length,y=p.y-p.vy/speed*length;g.save();g.globalCompositeOperation='screen';g.strokeStyle=color;g.lineWidth=fs?Math.max(.45/scale,fr*.8):Math.max(.6/scale,fr*.8);g.globalAlpha=fs?.22:.28;g.beginPath();g.moveTo(x,y);g.lineTo(p.x,p.y);g.stroke();
  // Spectacle pass: soft wide under-glow plus a hot core, same endpoints.
  if(spectacle){const st=spectacleStyleFor(kind);g.globalAlpha=(flashDim?st.glowAlpha*.5:st.glowAlpha)*(fs?.8:1);g.lineWidth=(fs?Math.max(.45/scale,fr*.8):Math.max(.6/scale,fr*.8))*st.glow*.8;g.beginPath();g.moveTo(x,y);g.lineTo(p.x,p.y);g.stroke();if(!flashDim){g.globalAlpha=.5;g.strokeStyle='#fff3df';g.lineWidth=Math.max(.4/scale,fr*st.coreWidth*.8);g.beginPath();g.moveTo(x,y);g.lineTo(p.x,p.y);g.stroke();if(scale>=.08&&length*scale>=3&&trailUsed<TRAIL_BUDGET){trailUsed++;hotTrail(g,p,x,y,color,st,scale,length);}}}
  g.restore();}
 function flight(angle,heading,omega,turn,inertia,torqueScale,heavy){const error=Math.atan2(Math.sin(heading-angle),Math.cos(heading-angle)),accel=Math.max(.01,torqueScale/inertia),target=Math.sign(error)*Math.min(turn,Math.sqrt(2*accel*Math.abs(error))*.72),gain=heavy?1.55:4;return clamp((target-omega)*gain*inertia,-torqueScale,torqueScale);}
 function pose(s,fraction,dt){if(fraction>=1||s.transit||s.warp>0||!Number.isFinite(s.px+s.py)||Math.hypot(s.x-s.px,s.y-s.py)>Math.max(500,s.r*6))return{x:s.x,y:s.y,angle:s.angle};const q=clamp(fraction,0,1);return{x:s.px+(s.x-s.px)*q,y:s.py+(s.y-s.py)*q,angle:s.angle-(s.omega||0)*dt*(1-q)};}
 function clear(){events.fill(undefined);head=count=serial=0;}
 function exportEvents(time=-Infinity){return Array.from({length:count},(_,i)=>events[(head+i)%800]).filter(e=>(e.time??e.t??Infinity)>=time-4);}
 function importEvents(rows){events.fill(undefined);head=0;count=Math.min(800,rows.length);for(let i=0;i<count;i++)events[i]=rows[rows.length-count+i];}
 return{VERSION,exportDrives(ships){const result=[];for(const s of ships){let row=drives.get(s);if(!row&&s.driveVisual){row={...s.driveVisual,publication:[s,s.driveVisual]};drives.set(s,row);}if(row){row.publication??=[s,{drive:{axes:row.drive.axes},throttle:row.throttle}];result.push(row.publication);}}return result;},importDrives(rows){for(const [s,row]of rows)drives.set(s,row);},exportEvents,importEvents,shot,impact,rememberDrive,engine,draw,drawHits,trail,particle,beam,useSurfaces,flight,pose,clear,configure,get enabled(){return enabled;},set enabled(v){enabled=!!v;},get spectacle(){return spectacle;},set spectacle(v){spectacle=!!v;},eventCount:()=>count};
});
