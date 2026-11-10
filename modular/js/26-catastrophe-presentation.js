/* Original procedural catastrophe art. Only a finite copy of observed events
 * enters this module: decoration never changes world state or consumes its RNG. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFCatastrophePresentation=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const CAPACITY=512,MAX_POINTS=24,TAU=Math.PI*2,finite=Number.isFinite;
 const colors={electric:'#91ddff',filament:'#ffc1a3',inertial:'#ffe3a1',magazine:'#ffc486',reactor:'#adf5ed',fracture:'#c4d3db',breakup:'#ffb37a'};
 const clamp=(value,low,high)=>Math.max(low,Math.min(high,value));
 const hashMemo=new Map();
 function hash(value){const key=String(value),cached=hashMemo.get(key);if(cached!==undefined)return cached;let result=2166136261;for(const char of key){result^=char.charCodeAt(0);result=Math.imul(result,16777619);}const seed=result>>>0;if(hashMemo.size===CAPACITY)hashMemo.delete(hashMemo.keys().next().value);hashMemo.set(key,seed);return seed;}
 function family(kind){return /breakup/i.test(kind)?'breakup':/arc|storm|corona|seed|brownout|electric/i.test(kind)?'electric':/hook|stitch|ripcord|tether|cable|filament|tension/i.test(kind)?'filament':/vector|tidal|periapsis|cradle|brake|wreck.?launch|mass.?tag/i.test(kind)?'inertial':/magazine|cook|ammo|vent/i.test(kind)?'magazine':/reactor|meltdown|breach|scram|blackout/i.test(kind)?'reactor':'fracture';}
 function copyPoint(point){return point&&finite(point.x)&&finite(point.y)?{x:point.x,y:point.y}:null;}
 function shieldStatus(ship,time=0){
  if(!Array.isArray(ship?.shieldBanks)||ship.shieldBanks.length!==4||!finite(ship.shieldRx)||!finite(ship.shieldRy)||ship.shieldRx<=0||ship.shieldRy<=0||!finite(time))return null;
  const power=clamp(finite(ship.systems?.core)?ship.systems.core:1,0,1),delay=Math.max(0,Number(ship.shieldDelay)||0),regen=Math.max(0,Number(ship.shieldRegen)||0),emitterLost=!!ship.componentState&&ship.componentState.output?.shield<=0,labels=['FWD','STBD','AFT','PORT'],banks=[];
  for(let index=0;index<4;index++){
   const bank=ship.shieldBanks[index];if(!bank||!finite(bank.energy)||!finite(bank.cap)||bank.energy<0||bank.cap<0)return null;
   const lost=emitterLost||bank.cap===0||finite(ship.ancient?.emitterHealth?.[index])&&ship.ancient.emitterHealth[index]<.18,q=bank.cap>0?clamp(bank.energy/bank.cap,0,1):0,last=finite(bank.lastHit)?bank.lastHit:-1000,reboot=finite(bank.rebootUntil)?bank.rebootUntil:0,online=bank.online===true&&bank.energy>0,wait=Math.max(0,last+delay-time,reboot-time),charging=power>=.09&&!lost&&regen>0&&q<1&&wait<=0;
   let phase='ready';if(lost)phase='emitter-lost';else if(power<.09)phase='power-lost';else if(last>time)phase='overload';else if(reboot>time)phase='reboot';else if(charging)phase=online?'recharging':'charging';else if(!online)phase='offline';else if(q<1&&wait>0)phase='hit-delay';
   banks.push({index,label:labels[index],q,online,phase,charging,wait,reboot:Math.max(0,reboot-time),hot:finite(bank.pulse)?clamp(1-(time-bank.pulse)/.85,0,1):0});
  }
  return{power,rx:ship.shieldRx,ry:ship.shieldRy,banks};
 }
 function create(options={}){
  const ring=new Array(CAPACITY);let head=0,count=0,serial=0,prefs={enabled:true,reducedFlash:false,...options},shieldImpacts=new WeakMap();
  function configure(value={}){for(const key of ['enabled','reducedFlash'])if(typeof value[key]==='boolean')prefs[key]=value[key];return{...prefs};}
  function note(input){
   if(!input||typeof input!=='object')return false;const x=Number(input.x??input.position?.x),y=Number(input.y??input.position?.y),time=Number(input.time??input.at??(finite(input.tick)?input.tick/60:0));if(!finite(x)||!finite(y)||!finite(time))return false;
   const kind=String(input.kind||input.type||input.outcome||'fracture').slice(0,80),compact=input.compact===true&&(family(kind)==='reactor'||['hull-loss','section-detached','debris-impact','engine-exhausted'].includes(kind))||input.fighterSafety==='fighter-safety-v1'&&family(kind)==='magazine',radius=clamp(Number(input.radius??input.size??20)||20,compact?.5:2,compact?32:1200),points=[];
   for(const point of (Array.isArray(input.points)?input.points:[]).slice(0,MAX_POINTS)){const p=copyPoint(point);if(p)points.push(p);}if(!points.length){const end=copyPoint(input.to||input.target);if(end)points.push({x,y},end);}
   const event={id:input.id??serial,serial:serial++,kind,family:family(kind),x,y,time,radius,direction:finite(input.direction)?input.direction:finite(input.angle)?input.angle:finite(input.dx+input.dy)?Math.atan2(input.dy,input.dx):finite(input.rotation)?input.rotation*Math.PI/2:0,points,life:clamp(Number(input.duration??input.life??(/charge|warning|fuse|tension/.test(kind)?3.5:1.8))||1.8,.08,8),label:String(input.label||'').slice(0,60)};
   if(compact){event.compact=true;if(event.family==='fracture')event.life=Math.min(.3,event.life);}
   let extent=radius*1.5;for(const p of points)extent=Math.max(extent,Math.hypot(p.x-x,p.y-y));event.extent=extent;
   if(count===CAPACITY){head=(head+1)%CAPACITY;count--;}ring[(head+count)%CAPACITY]=event;count++;return true;
  }
  function clear(){ring.fill(undefined);head=count=serial=0;shieldImpacts=new WeakMap();}
  function noteShieldImpact(ship,index,x,y,time){
   if(!ship||!Number.isInteger(index)||index<0||index>=4||!finite(x)||!finite(y)||!finite(time)||!finite(ship.x)||!finite(ship.y)||!finite(ship.angle)||!shieldStatus(ship,time))return false;
   const c=Math.cos(ship.angle),s=Math.sin(ship.angle),dx=x-ship.x,dy=y-ship.y,angle=Math.atan2((-dx*s+dy*c)/ship.shieldRy,(dx*c+dy*s)/ship.shieldRx),center=index*Math.PI/2,relative=Math.atan2(Math.sin(angle-center),Math.cos(angle-center));
   let records=shieldImpacts.get(ship);if(!records){records=new Array(4);shieldImpacts.set(ship,records);}records[index]={time,angle:center+clamp(relative,-Math.PI/4+.03,Math.PI/4-.03)};return true;
  }
  function drawShield(g,ship,args={}){
   // The host opts in only on new marked battles. Existing shield rendering
   // remains available when this helper declines to handle an actor.
   if(args.enabled!==true||!prefs.enabled||!g||ship?.alive===false||ship?.transit||ship?.warp>0)return false;
   const time=finite(args.time)?args.time:0,status=shieldStatus(ship,time);if(!status||!finite(ship.x)||!finite(ship.y)||!finite(ship.angle))return false;
   const scale=clamp(finite(args.scale)?args.scale:1,.0001,100),reduced=typeof args.reducedFlash==='boolean'?args.reducedFlash:prefs.reducedFlash,gain=reduced?.55:1,color=args.color||'#91ddff',detail=args.selected===true,contacts=shieldImpacts.get(args.owner||ship),labels={'emitter-lost':'EMITTER LOST','power-lost':'POWER LOST',overload:'OVERLOAD',reboot:'REBOOT',charging:'CHARGING',recharging:'RECHARGING',offline:'OFFLINE','hit-delay':'HIT DELAY',ready:'READY'};
   g.save();g.translate(ship.x,ship.y);g.rotate(ship.angle);g.globalCompositeOperation='source-over';g.lineCap='round';
   for(const bank of status.banks){
    const center=bank.index*Math.PI/2,start=center-Math.PI/4+.035,end=center+Math.PI/4-.035,failed=!bank.online||bank.phase==='power-lost'||bank.phase==='emitter-lost',warning=failed||bank.phase==='overload';
    g.setLineDash(failed?[4/scale,5/scale]:[]);g.strokeStyle=warning?'#ffc18f':color;g.globalAlpha=args.cinematic&&!detail?(failed?.10:.035):(failed?.34:(.22+bank.q*.42));g.lineWidth=(detail?1.5:1.1)/scale;g.beginPath();g.ellipse(0,0,status.rx,status.ry,0,start,end);g.stroke();g.setLineDash([]);
    // Reserve ticks describe energy without shrinking the actual coverage arc.
    if((detail||!args.cinematic)&&status.rx*scale>=14)for(let tick=0;tick<5;tick++){const angle=start+(end-start)*(tick+.5)/5,filled=bank.q>=(tick+1)/5;g.globalAlpha=filled?(failed?.28:.64):.13;g.lineWidth=1/scale;g.beginPath();g.moveTo(Math.cos(angle)*status.rx*.971,Math.sin(angle)*status.ry*.971);g.lineTo(Math.cos(angle)*status.rx*.989,Math.sin(angle)*status.ry*.989);g.stroke();}
    const contact=contacts?.[bank.index],age=contact?time-contact.time:finite(ship.shieldBanks[bank.index].pulse)?time-ship.shieldBanks[bank.index].pulse:Infinity;
    if(age>=0&&age<.85){
     const angle=contact?.angle??center,fade=1-age/.85,spread=.06+age*.72;g.strokeStyle=failed?'#ffd0a5':'#e1faff';g.globalAlpha=fade*fade*.82*gain;g.lineWidth=(1.2+fade*1.8)/scale;g.beginPath();g.ellipse(0,0,status.rx*(1+age*.065),status.ry*(1+age*.065),0,Math.max(start,angle-spread),Math.min(end,angle+spread));g.stroke();
     if(!args.clean&&!reduced&&age>.08){g.globalAlpha=fade*.22;g.lineWidth=1/scale;g.beginPath();g.ellipse(0,0,status.rx*(1+age*.12),status.ry*(1+age*.12),0,Math.max(start,angle-spread*.8),Math.min(end,angle+spread*.8));g.stroke();}
     if(failed){const x=Math.cos(angle)*status.rx,y=Math.sin(angle)*status.ry,w=4/scale;g.globalAlpha=fade*.65*gain;g.beginPath();g.moveTo(x-w,y-w);g.lineTo(x+w,y+w);g.moveTo(x-w,y+w);g.lineTo(x+w,y-w);g.stroke();}
    }
    if(bank.charging&&status.rx*scale>=10){const phase=(time*.7+bank.index*.19)%1;g.strokeStyle='#a3ead9';g.globalAlpha=.48*gain;g.lineWidth=1.5/scale;for(const sign of [-1,1]){const angle=center+sign*(Math.PI/4-.08)*(1-phase);g.beginPath();g.ellipse(0,0,status.rx*.98,status.ry*.98,0,angle-.035,angle+.035);g.stroke();}}
    if(detail&&status.rx*scale>=24){
     const x=Math.cos(center)*(status.rx+15/scale),y=Math.sin(center)*(status.ry+15/scale),wait=bank.phase==='reboot'?bank.reboot:bank.wait,label=bank.label+' '+Math.round(bank.q*100)+'%'+(bank.phase==='ready'?'':' · '+labels[bank.phase]+(['reboot','hit-delay','overload'].includes(bank.phase)&&wait>0?' '+wait.toFixed(1)+'s':''));
     g.save();g.translate(x,y);g.rotate(-ship.angle);g.font='10px ui-monospace,monospace';g.scale(1/scale,1/scale);g.textAlign='center';g.textBaseline='middle';const width=g.measureText(label).width;g.globalAlpha=.86;g.fillStyle='#081321';g.fillRect(-width/2-4,-8,width+8,16);g.globalAlpha=1;g.fillStyle=warning?'#ffd0a5':'#c1e9fa';g.fillText(label,0,0);g.restore();
    }
   }
   g.restore();return true;
  }
  function line(g,points,event,age,scale,electric){
   if(points.length<2)return;g.beginPath();g.moveTo(points[0].x,points[0].y);const seed=electric?hash(event.id):0,phase=Math.floor(age*9);
   for(let i=1;i<points.length;i++){const from=points[i-1],to=points[i],dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy);if(electric&&length>.001){const n=clamp(Math.ceil(length/24),2,12),offset=Math.min(10/scale,length*.09);for(let k=1;k<n;k++){const q=k/n,noise=Math.sin(seed+i*21+k*13+phase)*offset*Math.sin(q*Math.PI);g.lineTo(from.x+dx*q-dy/length*noise,from.y+dy*q+dx/length*noise);}}g.lineTo(to.x,to.y);}g.stroke();
  }
  function draw(g,args={}){
   if(!prefs.enabled||!g)return 0;const time=finite(args.time)?args.time:0,scale=clamp(finite(args.scale)?args.scale:1,.0001,100),visible=typeof args.visible==='function'?args.visible:()=>true;let drawn=0;
   // Expire decoration without assuming event time is strictly ordered.
   while(count&&time-ring[head].time>8){ring[head]=undefined;head=(head+1)%CAPACITY;count--;}
   g.save();g.globalCompositeOperation='screen';
   for(let i=0;i<count;i++){
    const e=ring[(head+i)%CAPACITY],age=time-e.time;if(age<0||age>e.life)continue;if(!visible(e.x,e.y,e.extent))continue;drawn++;const q=1-age/e.life,color=colors[e.family],warning=/warning|charge|fuse|tension|armed/.test(e.kind),gain=prefs.reducedFlash?.38:1;
    g.save();g.strokeStyle=color;g.fillStyle=color;g.globalAlpha=(warning?.52:q*q*.8)*gain;g.lineWidth=Math.max(.9/scale,e.radius*.012);g.lineCap='round';
    if(e.points.length>1){line(g,e.points,e,age,scale,e.family==='electric');if(e.family==='filament'){g.globalAlpha=.9*gain;const first=e.points[0],last=e.points.at(-1),q=(age/e.life)%1;g.beginPath();g.arc(first.x+(last.x-first.x)*q,first.y+(last.y-first.y)*q,Math.max(2/scale,e.radius*.035),0,TAU);g.fill();}else if(e.family==='electric'&&!prefs.reducedFlash){g.globalAlpha=q*.7;g.strokeStyle='#effcff';g.lineWidth=.8/scale;line(g,e.points,e,age,scale,true);}}
    g.translate(e.x,e.y);g.rotate(e.direction);
    if(e.family==='inertial'){
     const radius=e.radius*(warning?.8:.6+age*.4);g.setLineDash([Math.max(2/scale,radius*.12),Math.max(3/scale,radius*.08)]);g.beginPath();g.arc(0,0,radius,-2.4,2.4);g.stroke();g.setLineDash([]);g.globalAlpha=.75*gain;g.beginPath();g.moveTo(radius*.7,-radius*.17);g.lineTo(radius,0);g.lineTo(radius*.7,radius*.17);g.stroke();for(const sign of [-1,1]){g.strokeRect(-radius*.13,sign*radius*.75-radius*.13,radius*.26,radius*.26);}
    }else if(e.family==='magazine'){
     if(e.compact){const r=e.radius;if(warning){g.globalAlpha=.4*gain;g.strokeRect(-r*.3,-r*.3,r*.6,r*.6);}else{g.globalAlpha=q*q*.6*gain;for(let k=0;k<3;k++){const a=k*TAU/3+hash(e.id)%9,d=r*(.2+.45*q);g.beginPath();g.moveTo(Math.cos(a)*d*.35,Math.sin(a)*d*.35);g.lineTo(Math.cos(a)*d,Math.sin(a)*d);g.stroke();}}}
     else{const distance=e.radius*(.15+age*.9);g.beginPath();g.moveTo(0,0);g.lineTo(distance,-distance*.3);g.moveTo(0,0);g.lineTo(distance,distance*.3);g.stroke();for(let k=0;k<(prefs.reducedFlash?3:7);k++){const angle=(k/6-.5)*.8,d=distance*(.65+(k%3)*.15);g.beginPath();g.moveTo(Math.cos(angle)*d*.65,Math.sin(angle)*d*.65);g.lineTo(Math.cos(angle)*d,Math.sin(angle)*d);g.stroke();}}
    }else if(e.family==='reactor'){
     if(e.compact){
      // Small cores show a local status mark, not a expanding blast radius.
      const r=e.radius;if(/warning|compromised|scram/.test(e.kind)){g.globalAlpha=(warning?.45+.15*Math.sin(age*18):q*.7)*gain;g.strokeRect(-r*.45,-r*.45,r*.9,r*.9);g.beginPath();g.moveTo(0,-r*.28);g.lineTo(0,r*.12);g.moveTo(0,r*.25);g.lineTo(0,r*.30);g.stroke();}
      else{g.strokeStyle='#ffd7a1';for(let k=0;k<3;k++){const a=k*TAU/3,d=r*(.3+.5*q);g.beginPath();g.moveTo(Math.cos(a)*d*.25,Math.sin(a)*d*.25);g.lineTo(Math.cos(a)*d,Math.sin(a)*d);g.stroke();}g.globalAlpha=q*q*.25*gain;g.beginPath();g.arc(0,0,r*.25*q,0,TAU);g.fill();}
     }else{g.setLineDash(warning?[6/scale,4/scale]:[]);g.beginPath();g.arc(0,0,e.radius*(warning?.8:.2+age*.7),0,TAU);g.stroke();g.setLineDash([]);if(!warning){g.globalAlpha=q*q*.1*gain;g.beginPath();g.arc(0,0,e.radius*(.12+age*.45),0,TAU);g.fill();}else{g.beginPath();g.moveTo(-e.radius*.3,-e.radius*.3);g.lineTo(e.radius*.3,e.radius*.3);g.moveTo(e.radius*.3,-e.radius*.3);g.lineTo(-e.radius*.3,e.radius*.3);g.stroke();}}
    }else if(e.family==='electric'){
     if(!e.points.length){const r=e.radius*(.2+age*.5);for(let k=0;k<3;k++){const a=k*TAU/3+hash(e.id)%20;g.beginPath();g.moveTo(Math.cos(a)*r*.15,Math.sin(a)*r*.15);g.lineTo(Math.cos(a+.25)*r*.6,Math.sin(a+.25)*r*.6);g.lineTo(Math.cos(a)*r,Math.sin(a)*r);g.stroke();}}g.beginPath();g.arc(0,0,Math.max(2/scale,e.radius*.08),0,TAU);g.stroke();
    }else if(e.family==='fracture'){
     for(let k=0;k<4;k++){const a=k*2.399+hash(e.id)%31,r=e.radius*(e.compact?.15+age*.35:.3+age*.4);g.save();g.translate(Math.cos(a)*r,Math.sin(a)*r);g.rotate(a+age);g.strokeRect(-e.radius*.05,-e.radius*.04,e.radius*.1,e.radius*.08);g.restore();}
    }else if(e.family==='breakup'){
     // Staged capital finale: an expanding shockwave, a cooling fireball and
     // deterministic debris chunks on golden-angle spokes. Sizes only scale
     // with age; all scatter derives from the event hash, never RNG.
     const R=e.radius,shock=R*(.15+age*1.05),fade=1-age/e.life;
     g.globalAlpha=q*q*.75*gain;g.lineWidth=Math.max(1.2/scale,R*.022);g.beginPath();g.arc(0,0,Math.max(.1,shock),0,TAU);g.stroke();
     g.globalAlpha=fade*fade*.5*gain;g.fillStyle='#ffd9a0';g.beginPath();g.arc(0,0,Math.max(.1,R*(.55-age*.2)),0,TAU);g.fill();
     const chunks=prefs.reducedFlash?4:8;g.globalAlpha=fade*.8*gain;g.strokeStyle=color;g.lineWidth=Math.max(.8/scale,R*.008);
     for(let k=0;k<chunks;k++){const a=(hash(e.id)+k*2.39996)%TAU,d=R*(.25+age*.55),sz=Math.max(.6/scale,R*.02*(1-age/e.life));g.beginPath();g.moveTo(Math.cos(a)*(d-sz),Math.sin(a)*(d-sz));g.lineTo(Math.cos(a)*(d+sz),Math.sin(a)*(d+sz));g.stroke();}
    }
    g.restore();
   }
   g.restore();
   const hazards=Array.isArray(args.hazards)?args.hazards:Array.isArray(args.world?.hazards)?args.world.hazards:[];
   // Only host-provided visible, authoritative danger areas are outlined.
   g.save();g.strokeStyle='#ffce96';g.lineWidth=1/scale;g.setLineDash([5/scale,5/scale]);for(const h of hazards.slice(0,CAPACITY)){if(!finite(h.x+h.y+h.radius)||h.radius<=0||!visible(h.x,h.y,h.radius))continue;g.globalAlpha=prefs.reducedFlash?.25:.42;g.beginPath();g.arc(h.x,h.y,h.radius,0,TAU);g.stroke();}g.restore();
   const exotic=args.exotic||args.world?.exotic;if(exotic&&typeof exotic==='object'){
    g.save();g.lineWidth=1.2/scale;g.lineCap='round';
    for(const a of (Array.isArray(exotic.anchors)?exotic.anchors:[]).slice(0,CAPACITY)){if(!finite(a.x+a.y)||!visible(a.x,a.y,10/scale))continue;g.strokeStyle=colors[family(String(a.kind))];g.globalAlpha=prefs.reducedFlash?.4:.7;g.beginPath();g.arc(a.x,a.y,4/scale,0,TAU);g.stroke();}
    for(const l of (Array.isArray(exotic.links)?exotic.links:[]).slice(0,CAPACITY)){const points=(Array.isArray(l.points)?l.points:[]).slice(0,MAX_POINTS).filter(p=>finite(p.x+p.y));if(points.length<2)continue;const f=family(String(l.kind)),first=points[0],extent=Math.max(...points.map(p=>Math.hypot(p.x-first.x,p.y-first.y)));if(!visible(first.x,first.y,extent))continue;g.strokeStyle=colors[f];g.globalAlpha=(prefs.reducedFlash?.35:.65)*(.5+.5*clamp(Number(l.charge)||Number(l.tension)||0,0,1));line(g,points,{id:l.id},time,scale,f==='electric'&&!prefs.reducedFlash);}
    for(const c of (Array.isArray(exotic.claims)?exotic.claims:[]).slice(0,CAPACITY)){if(!finite(c.x+c.y)||!visible(c.x,c.y,(c.radius||30)*2))continue;g.strokeStyle=colors.inertial;g.globalAlpha=prefs.reducedFlash?.35:.65;g.beginPath();g.arc(c.x,c.y,Math.max(8/scale,Number(c.radius)||30),Number(c.angle)||0,(Number(c.angle)||0)+Math.PI*1.65);g.stroke();if(finite(c.ownerX+c.ownerY)){g.setLineDash([3/scale,5/scale]);g.beginPath();g.moveTo(c.ownerX,c.ownerY);g.lineTo(c.x,c.y);g.stroke();g.setLineDash([]);}}
    g.restore();
   }
   return drawn;
  }
  return{note,clear,configure,draw,noteShieldImpact,drawShield,eventCount:()=>count,preferences:()=>({...prefs})};
 }
 function orientation(part,C){const s=C.size(part),rotation=(part.rotation||0)%4,dirs=[[1,0],[0,1],[-1,0],[0,-1]],d=dirs[rotation];return{x:part.x+s.w/2,y:part.y+s.h/2,dx:d[0],dy:d[1],label:['Right →','Down ↓','Left ←','Up ↑'][rotation]};}
 function blueprintRisks(bp,C){
  if(!bp||!C)return{hazards:[],rows:[]};const report=C.analyze(bp),hazards=[],rows=[],parts=bp.parts;
  const centers=parts.map(p=>orientation(p,C)),supports=parts.map((p,i)=>({p,i})).filter(({p})=>['blastBulkhead','ventPanel','isolationBus'].includes(p.kind));
  for(let i=0;i<parts.length;i++){
   const p=parts[i];if(!['reactor','ammo'].includes(p.kind))continue;const size=C.size(p),contacts=new Set(),center=centers[i];
   for(let y=Math.max(0,p.y-1);y<Math.min(bp.height,p.y+size.h+1);y++)for(let x=Math.max(0,p.x-1);x<Math.min(bp.width,p.x+size.w+1);x++){const index=report.cells[x+y*bp.width];if(index>=0&&index!==i)contacts.add(index);}
   const nearby=[...contacts].filter(index=>['reactor','ammo'].includes(parts[index].kind)),distance=index=>Math.hypot(centers[index].x-center.x,centers[index].y-center.y),bulkheads=supports.filter(({p,i:index})=>p.kind==='blastBulkhead'&&distance(index)<=2.6).map(({i})=>i),vents=supports.filter(({p,i:index})=>p.kind==='ventPanel'&&distance(index)<=3.5).map(({i})=>i),selectedVent=vents[0],openVents=[];
   if(selectedVent!==undefined){const o=centers[selectedVent],reach=Math.hypot(o.x-center.x,o.y-center.y);let blocked=false;for(let d=.5;d<reach;d+=.5){const x=Math.floor(center.x+(o.x-center.x)*d/reach),y=Math.floor(center.y+(o.y-center.y)*d/reach);if(x<0||y<0||x>=bp.width||y>=bp.height)continue;const hit=report.cells[x+y*bp.width];if(hit>=0&&hit!==i&&hit!==selectedVent){blocked=true;break;}}for(let d=1.1;d<Math.max(bp.width,bp.height);d+=.5){const x=Math.floor(o.x+o.dx*d),y=Math.floor(o.y+o.dy*d);if(x<0||y<0||x>=bp.width||y>=bp.height)break;if(report.cells[x+y*bp.width]>=0){blocked=true;break;}}if(!blocked)openVents.push(selectedVent);}
   const risk={part:i,kind:p.kind,nearby,bulkheads,vents,selectedVent,openVents};hazards.push(risk);
   if(nearby.length)rows.push({part:i,severity:bulkheads.length?'advice':'warning',text:C.catalog[p.kind].name+' touches '+nearby.map(index=>C.catalog[parts[index].kind].name).join(', ')+'. '+(bulkheads.length?'A nearby bulkhead can reduce collateral.':'Separate stores or protect their connections.')});
   if(p.kind==='ammo')rows.push({part:i,severity:openVents.length?'good':'warning',text:openVents.length?'Ammo store has a nearby outward-facing clear vent lane.':vents.length?'The selected ammo vent lane is blocked by this layout.':'Ammo store has no nearby outward-facing vent.'});
  }
  return{hazards,rows};
 }

 const singleton=create();return{CAPACITY,MAX_POINTS,create,orientation,blueprintRisks,shieldStatus,...singleton};
});
