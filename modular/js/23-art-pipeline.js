/* Custom art pipeline — components, projectile heads, impact/explosion timelines.
 * Pure data + deterministic canvas routines, gated behind `enabled` (default
 * false): with the gate off every entry point draws nothing, so the shipped
 * look cannot drift. When on, everything derives from stored inputs plus the
 * sim clock via integer hash `mix` — no RNG, no state writes. All painters use
 * axis-aligned rects, discs and rings with fixed caps, so output is bounded
 * and deterministic. DOM-free; works in Node tests with a recorder context. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFArtPipeline=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='art-pipeline-v1',TAU=Math.PI*2;
 let enabled=false;
 function configure(prefs){if(prefs&&typeof prefs.enabled==='boolean')enabled=!!prefs.enabled;return{enabled};}
 function mix(n){n=Math.imul(n|0,2654435761);n^=n>>>15;n=Math.imul(n,2246822519);n^=n>>>13;return(n>>>0)/4294967296;}
 function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 // ---- budgets (per call caps; callers own frame budgets) ----
 const DETAIL_RECTS=14,HEAD_OPS=8,BLAST_OPS=64;
 // ---- component pixel detail ----
 // Each painter draws at most DETAIL_RECTS rects in a w*h cell box (px per
 // cell), using only the part's own base color plus white/dark accents.
 // seed decorrelates rivet/panel placement between kinds.
 function detail(g,kind,w,h,px,base,seed){
   if(!enabled)return 0;if(!(px>0)||!Number.isFinite(w+h+px)||w<=0||h<=0)return 0;
   const W=w*px,H=h*px;let n=0;const R=(i)=>mix(seed+i);
   const rect=(x,y,rw,rh,c,a)=>{if(n>=DETAIL_RECTS)return;g.globalAlpha=a;g.fillStyle=c;g.fillRect(x,y,rw,rh);n++;};
   const dark='rgba(0,0,0,.45)',lite='rgba(255,255,255,.75)';
   if(kind==='armor'||kind==='frame'||kind==='corridor'||kind==='heavyArmor'||kind==='cargo'){
     rect(0,H-px,W,1,dark,.8); // panel baseline
     rect(0,0,W,1,lite,.25);   // top bevel
     const r1=R(1),r2=R(2);
     rect(r1*(W-2)+1,1,1,1,dark,.7);rect(r2*(W-2)+1,H-2,1,1,dark,.7); // rivets
     if(kind==='cargo'){rect(1,1,W-2,1,lite,.3);rect(1,H-2,W-2,1,dark,.6);}
   }else if(kind==='reactor'||kind==='battery'||kind==='cooler'){
     rect(1,1,W-2,H-2,dark,.55); // housing inset
     rect(W*.3,H*.28,W*.4,H*.44,base,1); // core block
     rect(W*.38,H*.34,W*.24,H*.32,'#fff6e6',.95); // hot pit
     if(kind==='cooler'){rect(1,1,2,H-2,lite,.4);rect(W-3,1,2,H-2,lite,.4);}
   }else if(kind==='thruster'||kind==='maneuver'){
     rect(0,0,W,H,dark,.5); // nozzle body
     rect(0,H-2,W,2,base,1); // thrust lip
     rect(W*.25,1,W*.5,Math.max(1,H*.3),'#eafcff',.9); // inner glow
   }else if(kind==='cannon'||kind==='laser'||kind==='railgun'||kind==='missile'||kind==='flak'||kind==='lens'||kind==='convergence'||kind==='pulse'||kind==='fighterBlaster'){
     rect(0,H*.3,W,H*.4,dark,.5); // housing band
     rect(W*.55,0,W*.45,H,lite,.35); // barrel sheen
     rect(W-2,H*.2,2,H*.6,base,1); // muzzle face
   }else{
     rect(1,1,W-2,1,lite,.4);
     if(kind==='bridge'||kind==='sensor'){rect(W*.25,H*.35,2,2,'#dff6ff',.95);rect(W*.55,H*.35,2,2,'#dff6ff',.7);}
     else if(kind==='shield'){rect(W/2-1,H/2-1,3,3,base,1);rect(W/2,H/2,1,1,'#fff',.9);}
     else if(kind==='warp'){rect(1,H*.25,W-2,2,base,.9);rect(1,H*.6,W-2,2,base,.6);}
     else if(kind==='hangar'){rect(1,1,W-2,H-2,'rgba(0,0,0,.7)',1);}
     else if(kind==='ammo'){rect(1,H/2-1,W-2,2,'#ffd166',.9);}
     else if(kind==='repair'){rect(W/2-1,1,2,H-2,'#fff',.7);rect(1,H/2-1,W-2,2,'#fff',.7);}
     else if(kind==='crew'){const r=R(3);rect(2+r*(W-5),2,1,1,lite,.8);rect(2+r*(W-5),H-3,1,1,lite,.8);}
   }
   g.globalAlpha=1;return n;
 }
 function detailKind(kind){return typeof kind==='string'?hashStr(kind):0;}
 // ---- projectile heads ----
 // Per-family head shapes drawn in the round's rotated frame at the nose.
 // tailLen scales the body streak; fringe toggles the magenta/cyan ghosts.
 const HEADS=Object.freeze({
   autocannon:{head:'dart',tail:1,fringe:true},canister:{head:'dart',tail:1.2,fringe:true},
   disruptor:{head:'bolt',tail:1,fringe:true},bioplasma:{head:'orb',tail:1.3,fringe:true},
   crystal:{head:'shard',tail:1.1,fringe:false},laser:{head:'needle',tail:1.4,fringe:false},
   beam:{head:'needle',tail:1.4,fringe:false},rail:{head:'needle',tail:1.6,fringe:true},
   shell:{head:'dart',tail:1,fringe:false},rocket:{head:'dart',tail:1.2,fringe:true},
   torpedo:{head:'dart',tail:1.3,fringe:true},flak:{head:'orb',tail:.9,fringe:false},
   corrosive:{head:'orb',tail:1.1,fringe:true},'veyra-disc':{head:'disc',tail:.8,fringe:true},
   'veyra-pulse':{head:'orb',tail:1,fringe:false},fort:{head:'dart',tail:1.2,fringe:true}});
 const HEAD_DEFAULT=Object.freeze({head:'dart',tail:1,fringe:false});
 function styleFor(kind){return (typeof kind==='string'&&HEADS[kind])||HEAD_DEFAULT;}
 // Draws the nose head at (0,0) facing +x in an already-rotated frame.
 function head(g,kind,r,color){
   if(!enabled)return 0;if(!(r>0)||!Number.isFinite(r))return 0;
   const st=styleFor(kind);let n=0;
   g.fillStyle=color;
   if(st.head==='dart'){g.beginPath();g.moveTo(r*1.6,0);g.lineTo(-r*.4,-r*.7);g.lineTo(-r*.4,r*.7);g.closePath();g.fill();n++;
     g.globalAlpha=.9;g.fillStyle='#fff8ea';g.beginPath();g.moveTo(r*1.1,0);g.lineTo(-r*.2,-r*.3);g.lineTo(-r*.2,r*.3);g.closePath();g.fill();n++;g.globalAlpha=1;}
   else if(st.head==='bolt'){g.fillRect(-r*.5,-r*.5,r*2,r);n++;g.globalAlpha=.9;g.fillStyle='#fff';g.fillRect(r*.3,-r*.25,r*.9,r*.5);n++;g.globalAlpha=1;}
   else if(st.head==='orb'){g.beginPath();g.arc(0,0,r*.8,0,TAU);g.fill();n++;g.globalAlpha=.9;g.fillStyle='#fff';g.beginPath();g.arc(r*.2,-r*.15,r*.35,0,TAU);g.fill();n++;g.globalAlpha=1;}
   else if(st.head==='shard'){g.beginPath();g.moveTo(r*1.8,0);g.lineTo(-r*.6,-r*.9);g.lineTo(-r*1.1,0);g.lineTo(-r*.6,r*.9);g.closePath();g.fill();n++;}
   else if(st.head==='disc'){g.beginPath();g.ellipse(0,0,r*1.3,r*.55,0,0,TAU);g.fill();n++;g.globalAlpha=.85;g.strokeStyle=color;g.lineWidth=Math.max(.6,r*.25);g.beginPath();g.ellipse(0,0,r*1.05,r*.7,0,0,TAU);g.stroke();n++;g.globalAlpha=1;}
   else{g.fillRect(-r*.3,-r*.6,r*2.2,r*1.2);n++;} // needle
   return n;
 }
 // ---- impact / explosion timelines ----
 // Three importance tiers. Each lists phases as [until, core, ring, sparks,
 // embers, smoke, trauma]: radii/alpha multipliers over the phase, sparks and
 // embers are counts, trauma feeds the host camera shake (quadratic).
 const TIMELINES=Object.freeze({
   pop:Object.freeze({life:.45,phases:Object.freeze([[.18,1,.4,6,0,0,.4],[.45,1.3,1.2,4,4,.6,.15],[1,.8,1.6,0,6,1,0]])}),
   fury:Object.freeze({life:1,phases:Object.freeze([[.1,1.6,.5,10,0,0,1],[.35,2,2,16,8,.5,.5],[.65,1.6,3,10,12,1,.2],[1,1,4,0,8,1.2,0]])}),
   cataclysm:Object.freeze({life:1.6,phases:Object.freeze([[.08,2,1,14,0,0,1.6],[.3,2.6,2.4,24,10,.6,.9],[.6,2.2,3.6,16,18,1.2,.4],[.85,1.6,4.6,8,22,1.6,.1],[1,1.2,5.4,0,14,2,0]])})
 });
 function tierFor(size){return size<10?'pop':size<26?'fury':'cataclysm';}
 // Plays the tier timeline at world (x,y) radius R, age seconds. Returns
 // {ops, trauma} for budgets and shake. Primitives: hot disc, ring arc, spark
 // streaks, ember rects, soot disc — all bounded per phase.
 function play(g,x,y,R,age,tier,seed){
   if(!enabled)return{ops:0,trauma:0};if(!(R>0)||!(age>=0)||!Number.isFinite(x+y+R+age))return{ops:0,trauma:0};
   const T=TIMELINES[tier]||TIMELINES.fury,ph=age/T.life;if(ph>=1||ph<0)return{ops:0,trauma:0};
   const phase=T.phases.find(p=>ph<=p[0])||T.phases[T.phases.length-1];
   const q=1-ph,e=1-Math.pow(1-ph,3);let ops=0;const P=(i)=>mix(seed+i);
   const disc=(r,c,a)=>{if(r<=0||a<=0||ops>=BLAST_OPS)return;g.globalAlpha=Math.min(1,a);g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();ops++;};
   disc(R*phase[1]*1.4,'#fff4dc',q);disc(R*phase[1],base_color(),q*.85);
   function base_color(){return '#ffa03a';}
   if(phase[2]>0){g.globalAlpha=Math.min(1,q)*.8;g.strokeStyle='#fff3e0';g.lineWidth=Math.max(1,R*.03);g.beginPath();g.arc(x,y,R*(.2+e*(phase[2]-.2)),0,TAU);g.stroke();ops++;}
   const ns=Math.min(24,phase[3]|0);
   if(ns>0){g.lineWidth=Math.max(.8,R*.03);for(let k=0;k<ns&&ops<BLAST_OPS;k++){const a=P(k)*TAU,v=.5+P(k+99),r0=R*(.3+ph*v*2.4),r1=r0+R*(.25+.5*q)*v;g.globalAlpha=q*q*.9;g.strokeStyle=k%3?'#ffb04a':'#fff3d6';g.beginPath();g.moveTo(x+Math.cos(a)*r0,y+Math.sin(a)*r0);g.lineTo(x+Math.cos(a)*r1,y+Math.sin(a)*r1);g.stroke();ops++;}}
   const ne=Math.min(22,phase[4]|0);
   if(ne>0){g.fillStyle='#ffd9a0';for(let k=0;k<ne&&ops<BLAST_OPS;k++){const a=P(k+40)*TAU,v=.5+P(k+77),rr=R*(.5+ph*v*1.8),s=Math.max(1,R*.03)*(1+k%3);g.globalAlpha=q*.85;g.fillRect(x+Math.cos(a)*rr-s/2,y+Math.sin(a)*rr*.8-ph*R*.2-s/2,s,s);ops++;}}
   if(phase[5]>0){disc(R*(1+ph*2.4),'#14121a',q*.22*phase[5]);}
   g.globalAlpha=1;return{ops,trauma:phase[6]*q*q};
 }
 // ---- seeded variants ----
 // One seed per (faction, class, index) drives every cosmetic variation, so
 // variant #12 of an aegis frigate looks identical everywhere, forever.
 // Variant art only changes panel/rivet/trim placement — never silhouette.
 function variantSeed(faction,cls,index){return hashStr(faction+':'+cls+':'+(index|0));}
 // ---- shape-derived shading (AO + rim + outline) ----
 // Per-cell directional light over a cell occupancy map. solid(x,y) is true
 // for filled cells. Concave notches get ambient occlusion, top/left edges a
 // rim highlight, bottom/right a drop shadow, silhouette an outline.
 function shade(g,w,h,px,solid,pal){
   if(!enabled)return 0;if(!(px>0)||!Number.isFinite(w+h+px)||w<=0||h<=0)return 0;
   let ops=0;const CAP=512;let n=0;
   const cell=(x,y,c,a)=>{if(n>=CAP)return;g.globalAlpha=a;g.fillStyle=c;g.fillRect(x*px,y*px,px,px);n++;ops++;};
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     if(!solid(x,y))continue;
     const open=!solid(x,y-1)+!solid(x-1,y)+!solid(x+1,y)+!solid(x,y+1);
     if(open===0){cell(x,y,'rgba(0,0,0,.18)',1);continue;}
     if(!solid(x,y-1))cell(x,y,'rgba(255,255,255,.28)',1);          // rim top
     else if(!solid(x-1,y))cell(x,y,'rgba(255,255,255,.14)',1);     // rim left
     if(!solid(x,y+1))cell(x,y,'rgba(0,0,0,.34)',1);                // shadow bottom
     else if(!solid(x+1,y))cell(x,y,'rgba(0,0,0,.18)',1);           // shadow right
     if(open>=2)cell(x,y,'rgba(0,0,0,.30)',1);                      // AO notch
   }
   // outline: dark line on empty cells bordering the silhouette
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     if(solid(x,y)||n>=CAP)continue;
     if(solid(x,y-1)||solid(x,y+1)||solid(x-1,y)||solid(x+1,y))cell(x,y,'rgba(0,0,0,.55)',1);
   }
   g.globalAlpha=1;return ops;
 }
 // ---- faction trim motifs ----
 // One accent motif per faction, drawn in palette accent over the hull core.
 const MOTIFS=Object.freeze(['stripe','chevron','ring','diamond','jag','twin']);
 function motifFor(faction){return MOTIFS[hashStr('motif:'+faction)%MOTIFS.length];}
 function motif(g,faction,w,h,px,accent,seed){
   if(!enabled)return 0;if(!(px>0)||!Number.isFinite(w+h+px)||w<=0||h<=0)return 0;
   const m=motifFor(faction),cx=w*px/2,cy=h*px/2;let n=0;
   const bar=(x,y,rw,rh)=>{g.globalAlpha=.8;g.fillStyle=accent;g.fillRect(x,y,rw,rh);n++;};
   if(m==='stripe')bar(cx-w*px*.3,cy-1,w*px*.6,2);
   else if(m==='twin'){bar(cx-w*px*.3,cy-3,w*px*.6,1);bar(cx-w*px*.3,cy+2,w*px*.6,1);}
   else if(m==='chevron'){g.globalAlpha=.8;g.fillStyle=accent;g.beginPath();g.moveTo(cx-w*px*.25,cy-4);g.lineTo(cx,cy);g.lineTo(cx-w*px*.25,cy+4);g.lineTo(cx-w*px*.25,cy+2);g.lineTo(cx-2,cy);g.lineTo(cx-w*px*.25,cy-2);g.closePath();g.fill();n++;}
   else if(m==='ring'){g.globalAlpha=.8;g.strokeStyle=accent;g.lineWidth=Math.max(1,px*.2);g.beginPath();g.arc(cx,cy,Math.min(w,h)*px*.2,0,TAU);g.stroke();n++;}
   else if(m==='diamond'){g.globalAlpha=.8;g.fillStyle=accent;const r=Math.min(w,h)*px*.16;g.beginPath();g.moveTo(cx,cy-r);g.lineTo(cx+r,cy);g.lineTo(cx,cy+r);g.lineTo(cx-r,cy);g.closePath();g.fill();n++;}
   else{const o=(seed%3)+2;for(let k=0;k<3&&n<6;k++)bar(cx-w*px*.3+k*2,cy-3+k*2+k*o%2,3,1);}
   g.globalAlpha=1;return n;
 }
 // ---- animated engine exhaust (loops by construction) ----
 // 3-frame flicker cycle at 12fps from the sim clock; throttle scales length.
 function exhaust(g,x,y,len,wid,color,time,throttle,seed){
   if(!enabled)return 0;if(!(len>0)||!(wid>0)||!(time>=0)||!Number.isFinite(len+wid+time))return 0;
   const frame=Math.floor(time*12)%3,fl=[1,.8,.92][frame]*(0.35+0.65*clamp(throttle,0,1));
   const L=len*fl*(0.9+0.2*mix(seed+frame));
   let n=0;
   g.globalAlpha=.5;g.fillStyle=color;g.fillRect(x,y-wid/2,L,wid);n++;
   g.globalAlpha=.9;g.fillStyle='#eafcff';g.fillRect(x,y-wid*.22,L*.62,wid*.44);n++;
   g.globalAlpha=.85;g.fillStyle='#fff';g.fillRect(x+L*.5,y-1,Math.max(1,L*.14),2);n++;
   g.globalAlpha=1;return n;
 }
 // ---- mount readout (guns/thrusters/lights read off the parts) ----
 // Returns frame-local cell coords so agents and previews can place muzzles,
 // exhaust and lights without measuring art by hand. sizeOf(kind)->{w,h} or
 // null when unknown (part skipped).
 const GUN_KINDS={cannon:1,laser:1,railgun:1,missile:1,flak:1,lens:1,convergence:1,pulse:1,fighterBlaster:1};
 function mounts(parts,sizeOf){
   const guns=[],thrusters=[],lights=[];
   for(const p of parts){
     const s=sizeOf?sizeOf(p.kind):null;if(!s)continue;
     const rot=p.rotation||0,cx=p.x+s.w/2,cy=p.y+s.h/2;
     const dir=rot===1?[0,1]:rot===2?[-1,0]:rot===3?[0,-1]:[1,0];
     if(GUN_KINDS[p.kind])guns.push({x:cx+dir[0]*s.w/2,y:cy+dir[1]*s.h/2,dx:dir[0],dy:dir[1],kind:p.kind});
     else if(p.kind==='thruster')thrusters.push({x:cx-dir[0]*s.w/2,y:cy-dir[1]*s.h/2,dx:-dir[0],dy:-dir[1]});
     else if(p.kind==='bridge'||p.kind==='reactor'||p.kind==='sensor')lights.push({x:cx,y:cy,kind:p.kind});
   }
   return{guns,thrusters,lights};
 }
 return{VERSION,configure,head,detail,detailKind,styleFor,play,tierFor,TIMELINES,HEADS,variantSeed,shade,motif,motifFor,exhaust,mounts,get enabled(){return enabled;},set enabled(v){enabled=!!v;}};
});
