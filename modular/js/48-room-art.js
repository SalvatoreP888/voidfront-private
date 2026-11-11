/* Original room artwork and sampled crew activity for real component hulls.
 * Static rooms are cached by the host. Animation reads committed game state. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFRoomArt=api;})(globalThis,function(){
 'use strict';
 const VERSION='working-interiors-v1',CELL=24,PAD=10,TAU=Math.PI*2,CREW_BUDGET=256;
 let crewDrawn=0,roomLights=0,warfare=false;const paths=new WeakMap();
 function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
 function box(g,x,y,w,h,c='#758080'){rect(g,x+1.8,y+2.2,w,h,'#10191cb0');rect(g,x,y,w,h,c);rect(g,x,y,w,1.1,'#d5d9c480');rect(g,x+w-1.2,y,1.2,h,'#142328c0');rect(g,x,y+h-1.2,w,1.2,'#142328c0');}
 function ring(g,x,y,r,color,width=1){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();}
 function disk(g,x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();}
 function palette(bp,C){const p=C.paletteFor(bp.faction),bio=['xenohive','sporehost'].includes(bp.faction),machine=['machine','conclave'].includes(bp.faction),relic=['ancients','synod','aurora'].includes(bp.faction);return{...p,bio,machine,relic,floor:bio?'#504f42':machine?'#59656b':relic?'#81775b':'#777d7c',wall:bio?'#9b986d':machine?'#a5bab9':relic?'#d2c390':'#c4c8bd',dark:'#202b2d',light:bio?'#b9d985':machine?'#82e5d6':relic?'#f4dc9c':'#a5dce5'};}
 function floor(g,x,y,w,h,p){
  rect(g,x,y,w,h,p.floor);rect(g,x+2,y+2,w-4,h-4,p.bio?'#64614c':'#858a8130');
  g.strokeStyle='#26353955';g.lineWidth=.65;g.beginPath();for(let xx=x+CELL;xx<x+w;xx+=CELL){g.moveTo(xx,y);g.lineTo(xx,y+h);}for(let yy=y+CELL;yy<y+h;yy+=CELL){g.moveTo(x,yy);g.lineTo(x+w,yy);}g.stroke();
  for(let xx=x+5;xx<x+w;xx+=CELL)for(let yy=y+5;yy<y+h;yy+=CELL)rect(g,xx,yy,1.2,1.2,'#dce0ca45');
 }
 function equipment(g,kind,w,h,p,C){
  const x=-w/2,y=-h/2,pad=4;
  if(kind==='reactor'){
   box(g,x+4,y+4,w-8,h-8,'#555b57');
   for(let i=0;i<4;i++){const a=i*TAU/4;g.save();g.rotate(a);box(g,-4,-h*.45,8,h*.17,'#879187');rect(g,-2,-h*.4,4,2,p.light);g.restore();}
   disk(g,1,2,Math.min(w,h)*.31,'#111e24');disk(g,0,0,Math.min(w,h)*.30,'#a29a68');ring(g,0,0,Math.min(w,h)*.25,'#d8d5a8',2);disk(g,0,0,Math.min(w,h)*.20,'#324f58');ring(g,0,0,Math.min(w,h)*.16,p.light,2.8);disk(g,0,0,Math.min(w,h)*.09,'#d9f1d1');
   rect(g,x+5,y+h-7,w-10,2,'#172a2c');for(let i=0;i<4;i++)rect(g,x+7+i*5,y+h-7,2,1,'#dfb967');
  }else if(kind==='bridge'){
   box(g,x+4,y+4,w-8,h*.33,'#34474b');rect(g,x+7,y+6,w-14,h*.14,p.light);rect(g,x+9,y+8,w-18,1,'#f4f1cb');
   for(const side of [-1,1]){box(g,side*w*.23-5,0,10,h*.25,'#3a4648');box(g,side*w*.23-3,h*.24,6,5,'#a99d7e');rect(g,side*w*.23-2,1,4,2,'#85c9cc');}
   rect(g,-w*.22,h*.35,w*.44,2,'#d2ba73');
  }else if(kind==='ammo'||kind==='cargo'){
   for(let yy=y+6;yy<y+h-4;yy+=12)for(let xx=x+5;xx<x+w-4;xx+=12){box(g,xx,yy,9,9,kind==='ammo'?'#9d8056':'#8c8b78');rect(g,xx+2,yy+1,2,7,'#d5bb80');rect(g,xx+6,yy+2,1,5,'#4f4739');}
   rect(g,x+3,y+2,w-6,2,'#cfb56b');
  }else if(kind==='battery'){
   box(g,x+4,y+4,w-8,h-8,'#354c49');for(let yy=y+7;yy<y+h-5;yy+=8){box(g,x+7,yy,w-14,5,'#a0b6a0');rect(g,x+8,yy+1,w-16,1,'#d4e2bd');}rect(g,x+3,y+5,2,h-10,'#d0ba7e');
  }else if(kind==='crew'){
   for(const xx of [x+4,x+w*.53]){box(g,xx,y+4,w*.34,h-8,'#4e5854');rect(g,xx+1,y+5,w*.34-2,4,'#ddd7b8');rect(g,xx+1,y+11,w*.34-2,h-16,'#9eafa7');rect(g,xx+2,y+12,w*.34-4,1,'#d4ddca');}
  }else if(kind==='thruster'||kind==='maneuver'){
   box(g,x+3,y+4,w-6,h-8,'#49575b');for(let yy=y+7;yy<y+h-5;yy+=5){rect(g,x+5,yy,w-10,2,'#a0aaa6');rect(g,x+5,yy+2,w-10,1,'#26373d');}rect(g,x+2,y+h*.32,3,h*.36,'#15242c');rect(g,x+2,y+h*.37,1,h*.26,p.light);
  }else if(C.weapons[kind]){
   const r=Math.min(w,h)*.32;disk(g,1,2,r+2,'#253034');disk(g,0,0,r+1,'#9b9f91');ring(g,0,0,r,'#cfd1b0',1.5);disk(g,0,0,r*.75,'#44565a');for(let i=0;i<4;i++){const a=i*TAU/4;disk(g,Math.cos(a)*r*.88,Math.sin(a)*r*.88,1.1,'#27373b');}rect(g,x+4,y+h-5,w-8,1,'#d8c085');
  }else if(kind==='shield'||kind==='warp'){
   box(g,x+4,y+4,w-8,h-8,'#536369');disk(g,1,2,Math.min(w,h)*.29,'#172b33');ring(g,0,0,Math.min(w,h)*.28,'#9ca8a0',3);ring(g,0,0,Math.min(w,h)*.22,p.light,2);ring(g,0,0,Math.min(w,h)*.13,'#b3c5b8',1.3);for(let i=0;i<6;i++){g.save();g.rotate(i*TAU/6);rect(g,-2,-h*.34,4,4,'#bdc4ae');g.restore();}
  }else if(kind==='cooler'){
   box(g,x+4,y+4,w-8,h-8,'#3b555b');for(let yy=y+6;yy<y+h-5;yy+=3)rect(g,x+6,yy,w-12,1.3,'#a0b9b4');
  }else if(kind==='hangar'){
   rect(g,x+5,y+6,w-10,h-12,'#324146');g.strokeStyle='#c6b879';g.lineWidth=2;g.strokeRect(x+8,y+9,w-16,h-18);rect(g,-w*.16,-h*.11,w*.32,h*.22,'#a6b7b5');rect(g,-w*.06,-h*.27,w*.12,h*.5,'#cfdbca');
  }else{
   box(g,x+4,y+4,w-8,h-8,p.machine?'#536d71':'#5b6d68');rect(g,x+6,y+6,w-12,3,p.light);for(let yy=y+13;yy<y+h-5;yy+=5)rect(g,x+7,yy,w-14,1,'#283b3d');
  }
 }
 function bake(v,C,surface,health,patch=null){
  const w=v.nx*CELL+PAD*2,h=v.ny*CELL+PAD*2,canvas=patch?.canvas||surface(w,h),g=canvas.getContext('2d'),bp=v.blueprint,p=palette(bp,C);
  g.save();if(patch){const r=patch.rect;g.clearRect(PAD+r.x*CELL-2,PAD+r.y*CELL-2,r.w*CELL+4,r.h*CELL+4);g.beginPath();g.rect(PAD+r.x*CELL-2,PAD+r.y*CELL-2,r.w*CELL+4,r.h*CELL+4);g.clip();}else g.clearRect(0,0,w,h);
  g.save();g.beginPath();for(let y=0;y<v.ny;y++){let start=-1;for(let x=0;x<=v.nx;x++){const live=x<v.nx&&v.top[x+y*v.nx]>=0;if(live&&start<0)start=x;if(!live&&start>=0){g.rect(PAD+start*CELL,PAD+y*CELL,(x-start)*CELL,CELL);start=-1;}}}g.clip();
  rect(g,0,0,w,h,'#26383c');
  for(let i=0;i<bp.parts.length;i++){
   const part=bp.parts[i],size=C.size(part);if(patch&&(part.x+size.w<patch.rect.x||part.y+size.h<patch.rect.y||part.x>patch.rect.x+patch.rect.w||part.y>patch.rect.y+patch.rect.h))continue;const x=PAD+part.x*CELL,y=PAD+part.y*CELL,ww=size.w*CELL,hh=size.h*CELL,armor=part.kind==='armor'||part.kind==='heavyArmor';
   if(armor){box(g,x+.3,y+.3,ww-.6,hh-.6,p.hull);rect(g,x+3,y+3,ww-6,1,'#dce2ca65');if(part.kind==='heavyArmor'){rect(g,x+ww*.3,y+3,1,hh-6,'#26383b75');rect(g,x+ww*.67,y+3,1,hh-6,'#26383b75');}continue;}
   floor(g,x,y,ww,hh,p);
   if(part.kind==='frame'||part.kind==='corridor'){
    if(part.kind==='frame'){const code=(part.x*17+part.y*29)%11;rect(g,x+2,y+2,ww-4,hh-4,code<5?'#32424712':'#d5d7b418');if(code===0||code===7){box(g,x+5,y+7,ww-10,hh-14,'#596a69');for(let k=0;k<3;k++)rect(g,x+7,y+9+k*2.5,ww-14,.8,'#9cac9c');}if(code===3){rect(g,x+3,y+3,ww-6,.7,'#b0b493');rect(g,x+3,y+3,.7,hh-6,'#354b4c');}}
    if(part.kind==='corridor'){rect(g,x+2,y+2,2,hh-4,'#c6b77c70');rect(g,x+ww-4,y+2,2,hh-4,'#c6b77c70');for(let yy=y+6;yy<y+hh-2;yy+=6)rect(g,x+6,yy,ww-12,1,'#1e333a50');}continue;
   }
   g.save();g.translate(x+ww/2,y+hh/2);g.rotate(part.rotation*Math.PI/2);const c=C.catalog[part.kind];equipment(g,part.kind,c.w*CELL,c.h*CELL,p,C);g.restore();
   g.strokeStyle=p.wall;g.lineWidth=2.3;g.strokeRect(x+1.3,y+1.3,ww-2.6,hh-2.6);g.strokeStyle='#182c32';g.lineWidth=.8;g.strokeRect(x+3,y+3,ww-6,hh-6);
   const tag=({reactor:'REACTOR',bridge:'COMMAND',battery:'CAPACITOR',shield:'SHIELD',warp:'JUMP DRIVE',crew:'QUARTERS',ammo:'MAGAZINE',hangar:'FLIGHT DECK',thruster:'DRIVE',maneuver:'RCS'})[part.kind]||(C.weapons[part.kind]?'BATTERY':null);if(tag&&ww>=40){g.font='bold 5px ui-monospace,monospace';g.fillStyle='#e6dec28c';g.fillText(tag,x+5,y+hh-3,ww-10);}
   // An opening is drawn only where a real adjacent non-armor floor exists.
   const walk=(xx,yy)=>{if(xx<0||yy<0||xx>=v.nx||yy>=v.ny)return false;const k=v.partAt[xx+yy*v.nx];return v.top[xx+yy*v.nx]>=0&&k>=0&&!['armor','heavyArmor'].includes(bp.parts[k].kind);};
   const doors=[];for(let xx=part.x;xx<part.x+size.w;xx++){if(walk(xx,part.y-1))doors.push([PAD+(xx+.5)*CELL,y,0]);if(walk(xx,part.y+size.h))doors.push([PAD+(xx+.5)*CELL,y+hh,0]);}for(let yy=part.y;yy<part.y+size.h;yy++){if(walk(part.x-1,yy))doors.push([x,PAD+(yy+.5)*CELL,1]);if(walk(part.x+size.w,yy))doors.push([x+ww,PAD+(yy+.5)*CELL,1]);}
   const drawn=new Set();for(const [dx,dy,side]of doors){const k=side+':'+(side?dx:dy);if(drawn.has(k))continue;drawn.add(k);rect(g,dx-(side?2:6),dy-(side?6:2),side?4:12,side?12:4,p.floor);rect(g,dx-(side?1:4),dy-(side?4:1),side?2:8,side?8:2,'#c8ccad');rect(g,dx-(side?1:2),dy-(side?2:1),side?2:4,side?4:2,p.light);}
   const hp=health[i]??1;if(hp<.95){rect(g,x+2,y+2,ww-4,hh-4,`rgba(17,13,10,${Math.min(.85,(1-hp)*.85)})`);g.strokeStyle='#b1865b';g.lineWidth=1.2;g.beginPath();g.moveTo(x+ww*.2,y+hh*.35);g.lineTo(x+ww*.7,y+hh*.67);g.moveTo(x+ww*.34,y+hh*.7);g.lineTo(x+ww*.53,y+hh*.31);g.stroke();}
  }
  // Exposed physical faces receive a structural rim, including breach edges.
  for(let y=0;y<v.ny;y++)for(let x=0;x<v.nx;x++)if(v.top[x+y*v.nx]>=0){const px=PAD+x*CELL,py=PAD+y*CELL;for(const [dx,dy]of [[-1,0],[1,0],[0,-1],[0,1]])if(x+dx<0||y+dy<0||x+dx>=v.nx||y+dy>=v.ny||v.top[x+dx+(y+dy)*v.nx]<0){g.strokeStyle=dy<0||dx<0?'#e3e2c8':'#172a32';g.lineWidth=dy<0||dx<0?1.8:2.8;g.beginPath();if(dx){const xx=px+(dx>0?CELL-.5:.5);g.moveTo(xx,py);g.lineTo(xx,py+CELL);}else{const yy=py+(dy>0?CELL-.5:.5);g.moveTo(px,yy);g.lineTo(px+CELL,yy);}g.stroke();}}
  g.restore();g.restore();canvas.__vfAtlasVersion=(canvas.__vfAtlasVersion||0)+1;return{canvas,ox:-(PAD+v.nx*CELL/2)*v.cs/CELL,oy:-(PAD+v.ny*CELL/2)*v.cs/CELL,w:w*v.cs/CELL,h:h*v.cs/CELL,cutaway:false,finish:VERSION,cinematic:true,rooms:true};
 }
 function crewPaths(graph,model){
  let saved=paths.get(graph);if(saved)return saved;const parts=model.blueprint.parts,source=parts.findIndex((p,i)=>p.kind==='crew'&&graph.partNet[i]>=0);if(source<0){saved=[];paths.set(graph,saved);return saved;}
  const start=graph.labels.findIndex((n,i)=>n===graph.partNet[source]&&model.partAt[i]===source),parent=new Int32Array(model.plane),queue=new Int32Array(model.plane);parent.fill(-2);let head=0,tail=0;queue[tail++]=start;parent[start]=-1;
  while(head<tail){const i=queue[head++],x=i%model.nx,y=(i/model.nx)|0;for(const n of [x?i-1:-1,x<model.nx-1?i+1:-1,y?i-model.nx:-1,y<model.ny-1?i+model.nx:-1])if(n>=0&&graph.labels[n]>=0&&parent[n]===-2){parent[n]=i;queue[tail++]=n;}}
  saved=[];for(let k=0;k<parts.length&&saved.length<16;k++)if(!['frame','armor','heavyArmor','corridor','crew'].includes(parts[k].kind)&&graph.partNet[k]===graph.partNet[source]){const end=graph.labels.findIndex((n,i)=>n>=0&&model.partAt[i]===k&&parent[i]!==-2);if(end<0)continue;const route=[];for(let i=end;i>=0;i=parent[i])route.push(i);route.reverse();if(route.length>1)saved.push({part:k,cells:route});}paths.set(graph,saved);return saved;
 }
 function activity(g,s,scale,time,C,systems,reduced=false,showCrew=true){
  const v=s.vox||s.model;if(!v.sprite?.rooms)return;const graph=systems?.graph(s);if(!graph)return;const cs=v.cs,p=palette(s.model.blueprint,C);
  for(let i=0;i<s.model.blueprint.parts.length&&roomLights<800;i++){
   const part=s.model.blueprint.parts[i];if(!['reactor','bridge','battery','shield','warp'].includes(part.kind)||(s.componentState.health[i]||0)<.25)continue;
   const d=C.size(part),x=(part.x+d.w/2-v.nx/2)*cs,y=(part.y+d.h/2-v.ny/2)*cs,power=systems.powerFor(s,i);if(power<=0)continue;
   g.save();g.translate(x,y);const health=s.componentState.health[i],degraded=warfare&&health<.65,fault=degraded&&!reduced?Math.pow(Math.max(0,Math.sin(time*4+s.id+i)),10)*.55:0;g.globalAlpha=power*(reduced?.4:.36+.10*Math.sin(time*2.5+s.id+i))*(1-fault);g.fillStyle=degraded?'#dda66b':p.light;g.fillRect(-cs*.14,-cs*.08,cs*.28,cs*.16);g.restore();roomLights++;
  }
  if(reduced||!showCrew||scale*cs<5||crewDrawn>=CREW_BUDGET)return;
  const routes=crewPaths(graph,s.model),count=Math.min(routes.length*2,Math.max(1,Math.ceil((s.complement||12)/120)),12,CREW_BUDGET-crewDrawn);
  g.save();for(let j=0;j<count&&routes.length;j++){
   const route=routes[j%routes.length],cells=route.cells,length=cells.length-1,phase=(time*1.4+s.id*.31+j*1.73)%(length*2),distance=systems.powerFor(s,route.part)>0?(phase>length?length*2-phase:phase):0,index=Math.min(length-1,Math.floor(distance)),t=distance-index,a=cells[index],b=cells[index+1],x=((a%v.nx)*(1-t)+(b%v.nx)*t+.5-v.nx/2)*cs,y=(((a/v.nx)|0)*(1-t)+((b/v.nx)|0)*t+.5-v.ny/2)*cs;
   rect(g,x-cs*.08,y+cs*.02,cs*.18,cs*.19,'#101b2590');rect(g,x-cs*.055,y-cs*.02,cs*.11,cs*.15,p.machine?'#8adad7':'#cbb071');disk(g,x,y-cs*.06,cs*.055,'#e7d1ac');crewDrawn++;
  }g.restore();
 }
 function fleetHull(v,C,surface){
  const pad=2,w=v.nx+4,h=v.ny+4,old=v.sprite?.fleet?v.sprite.canvas:null,canvas=old&&old.width===w&&old.height===h?old:surface(w,h),g=canvas.getContext('2d'),p=C.paletteFor(v.blueprint.faction);
  g.clearRect(0,0,w,h);g.save();g.beginPath();for(let y=0;y<v.ny;y++){let start=-1;for(let x=0;x<=v.nx;x++){const occupied=x<v.nx&&v.top[x+y*v.nx]>=0;if(occupied&&start<0)start=x;if(!occupied&&start>=0){g.rect(pad+start,pad+y,x-start,1);start=-1;}}}g.clip();rect(g,0,0,w,h,p.hull);rect(g,pad+v.nx*.17,pad+v.ny*.44,v.nx*.68,Math.max(1,v.ny*.12),p.trim);
  for(let y=0;y<v.ny;y++)for(let x=0;x<v.nx;x++)if(v.top[x+y*v.nx]>=0){if(y===0||v.top[x+(y-1)*v.nx]<0)rect(g,pad+x,pad+y,1,.25,'#edf2df80');if(y===v.ny-1||v.top[x+(y+1)*v.nx]<0)rect(g,pad+x,pad+y+.7,1,.3,'#061523a0');}
  if(v.blueprint.faction==='veyra'){g.strokeStyle=p.engine;g.lineWidth=.6;g.beginPath();g.ellipse(pad+v.nx/2,pad+v.ny/2,v.nx*.28,v.ny*.28,0,0,TAU);g.stroke();disk(g,pad+v.nx/2,pad+v.ny/2,Math.min(v.nx,v.ny)*.1,p.accent);}
  g.restore();canvas.__vfAtlasVersion=(canvas.__vfAtlasVersion||0)+1;return{canvas,ox:-(pad+v.nx/2)*v.cs,oy:-(pad+v.ny/2)*v.cs,w:w*v.cs,h:h*v.cs,cutaway:false,cinematic:true,fleet:true,finish:'fleet-hull-v1'};
 }
 function weaponBox(g,x,y,w,h,c){rect(g,x+w*.04,y+h*.12,w,h,'#14222b80');rect(g,x,y,w,h,c);rect(g,x,y,w,h*.07,'#e4e7cd70');rect(g,x+w*.94,y,w*.06,h,'#1b30369c');}
 function weapon(g,s,part,m,pose,scale,time,C,angleOffset=0,clean=false,muzzleLength=null){
  const cs=s.model.cs;if(cs*scale<3.5)return false;const inactive=clean&&m.disabled,kit=C.weapons[part.kind],p=palette(s.model.blueprint,C),last=m.lastFired??m.lastShot??-100,age=Math.max(0,time-last+(clean?1/60:0)),recoil=clean?(m.feelShots?VFWeaponFeel.recoilTrain(kit.kind,time+1/60,m.feelShots):VFWeaponFeel.recoil(kit.kind,age))*cs:age<.22?Math.sin(age/.22*Math.PI)*cs*.20:0,a=(m.angle??s.turret??s.angle)+angleOffset;
  g.save();if(inactive)g.globalAlpha*=.38;g.translate(pose.x,pose.y);g.rotate(a);disk(g,cs*.04,cs*.05,cs*.39,'#0b1925b0');disk(g,0,0,cs*.38,'#7d8d8e');ring(g,0,0,cs*.34,'#c3c6ae',cs*.035);g.translate(-recoil,0);const muzzleScale=clean?(muzzleLength??cs*1.1)/(cs*(/rail|gauss|converg|torpedo/.test(kit.kind)?1.105:.975)):1;g.scale(muzzleScale,1);
  const heavy=/rail|gauss|converg|torpedo/.test(kit.kind),beam=kit.beam||kit.energyOnly;
  weaponBox(g,-cs*.23,-cs*.23,cs*.65,cs*.46,p.hull);const barrels=clean&&m.kind==='main'?s.arsenal?.cfg.barrels||1:clean&&m.kind==='pd'?2:1,gap=clean&&barrels>1?Math.max(1,s.r*.013):0;for(let barrel=0;barrel<barrels;barrel++){const off=(barrel-(barrels-1)/2)*gap;g.save();g.translate(0,off);weaponBox(g,cs*.15,-cs*.115,cs*(heavy?.96:.83),cs*.23,beam?'#6f9498':'#a5aaa1');rect(g,cs*.31,-cs*.07,cs*.5,cs*.03,'#e2e1c5');rect(g,cs*(heavy?1.04:.91),-cs*.14,cs*.10,cs*.28,'#263a43');rect(g,cs*(heavy?1.08:.95),-cs*.075,cs*.025,cs*.15,beam?p.light:'#111d22');g.restore();}rect(g,-cs*.13,-cs*.16,cs*.2,cs*.07,kit.color||'#d8b579');
  if(!inactive&&(m.charging||m.state==='charging'||m.phase==='charging'||clean&&m.cycle&&m.cycle.offsets[0]>0&&time<m.cycle.start+m.cycle.offsets[0])){const q=clean&&m.cycle?Math.max(0,Math.min(1,(time-m.cycle.start+1/60)/(m.cycle.offsets[0]+1/60))):1-Math.min(1,(m.charge||m.timer||0)/Math.max(.01,kit.charge||1));g.globalAlpha=clean?.12+.28*q:.4;ring(g,cs*.5,0,cs*(.2+.2*q),p.light,cs*.07);}g.restore();return true;
 }
 return{VERSION,bake,fleetHull,activity,weapon,beginFrame(context={}){crewDrawn=roomLights=0;warfare=context.fleet===true;},status(){return{crewDrawn,crewBudget:CREW_BUDGET,roomLights};}};
});
