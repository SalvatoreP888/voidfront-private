/* Original connected ship assemblies. No third-party engine or artwork.
 * Pure blueprint/volume operations are also exercised from Node. Runtime
 * actors remain owned by Voidfront's ordered fixed-tick simulation. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFComponents=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION=1,MAX_GRID=64,classes=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship','bastion','spear'];
 const groups=['Structure','Power','Propulsion','Weapons','Systems'];
 const specs=[
  ['frame','Hull frame','Structure',1,1,190,.35,0,0,'Structural support.','#687e8d'],
  ['armor','Armor plate','Structure',1,1,240,.65,0,0,'Protects adjacent systems.','#a1acb5'],
  ['corridor','Corridor','Structure',1,1,150,.25,0,0,'Connects systems and crew spaces.','#4e6578'],
  ['heavyArmor','Heavy armor','Structure',1,1,255,1.1,0,0,'Dense armor; more protection and mass.','#8995a4'],
  ['reactor','Reactor','Power',2,2,255,3,0,80,'Powers all attached systems.','#d8a446'],
  ['battery','Battery bank','Power',1,2,210,1,0,0,'Stores power for weapon bursts.','#97c693'],
  ['cooler','Heat sink','Power',1,2,190,.8,2,0,'Improves sustained weapon cooling.','#5eb5b6'],
  ['thruster','Main thruster','Propulsion',1,2,210,1.2,8,0,'Forward thrust; exhaust points aft.','#67d5ea'],
  ['maneuver','Maneuver jets','Propulsion',1,1,170,.5,3,0,'Improves turning and lateral control.','#90dce7'],
  ['cannon','Cannon turret','Weapons',2,1,220,1.4,3,0,'Rotating kinetic turret. Needs an ammo store.','#ddae6a'],
  ['laser','Laser turret','Weapons',2,1,210,1.2,12,0,'Rotating beam; hulls and terrain block its ray.','#eb8b89'],
  ['railgun','Rail accelerator','Weapons',3,1,240,2.5,15,0,'Fixed forward penetrator. Needs ammo and alignment.','#bad9ec'],
  ['missile','Missile rack','Weapons',2,2,190,1.8,5,0,'Unguided demolition rockets. Needs ammo.','#dcb489'],
  ['flak','Flak turret','Weapons',1,1,180,.8,4,0,'Fast anti-fighter fire and proximity bursts. Needs ammo.','#e1ca94'],
  ['bridge','Command bridge','Systems',2,2,220,1.2,4,0,'Controls the assembly and its weapons.','#b6a1eb'],
  ['shield','Shield generator','Systems',2,2,210,2,14,0,'Feeds directional shield banks.','#93b9ed'],
  ['sensor','Sensor array','Systems',1,1,170,.5,3,0,'Extends target acquisition range.','#72d5c7'],
  ['warp','Warp drive','Systems',2,2,220,2.5,8,0,'Enables legal jumps between linked systems.','#ab9dd7'],
  ['hangar','Hangar bay','Systems',3,2,200,2.5,6,0,'Supports carrier strike-craft production.','#7ea79e'],
  ['crew','Crew quarters','Systems',2,1,170,.6,1,0,'Provides the assembly crew complement.','#b7bba2'],
  ['ammo','Ammo store','Systems',1,2,190,.8,0,0,'Feeds connected projectile weapon mounts.','#cb8c67'],
  ['cargo','Cargo hold','Systems',2,2,180,.8,0,0,'Structural payload space for civilian hulls.','#a89b83'],
  ['repair','Repair workshop','Systems',2,1,210,1,3,0,'Speeds supplied shipyard refits.','#91b596']
 ];
 const catalog=Object.freeze(Object.fromEntries(specs.map(([id,name,group,w,h,hp,mass,power,generation,detail,color])=>[id,Object.freeze({id,name,group,w,h,hp,mass,power,generation,detail,color})])));
 const weapons=Object.freeze({
  cannon:{damage:24,range:1100,speed:600,cd:.75,kind:'shell',penetration:0,arc:Math.PI*2,energy:2},
  laser:{damage:18,range:950,speed:0,cd:.5,kind:'laser',penetration:0,arc:Math.PI*2,energy:12},
  railgun:{damage:110,range:2500,speed:950,cd:3.2,kind:'rail',penetration:4,arc:.24,energy:18},
  missile:{damage:75,range:1700,speed:310,cd:2.4,kind:'rocket',penetration:0,arc:Math.PI*2,energy:4,splash:70},
  flak:{damage:12,range:820,speed:720,cd:.28,kind:'flak',penetration:0,arc:Math.PI*2,energy:2,splash:34}
 });
 const widths={fighter:14,bomber:16,frigate:20,destroyer:24,cruiser:28,battleship:32,carrier:34,flagship:38,bastion:36,spear:34};
 const palettes={aegis:['#a1acb5','#687e8d','#67d5ea'],martian:['#a69b91','#695653','#e58769'],helios:['#c1b58c','#776849','#efbc53'],nomad:['#8eaaa6','#405958','#75d9c3'],imperium:['#d5c6ac','#726761','#e0b16c'],aurora:['#bcc7d4','#7388a8','#b59be9'],militia:['#baa38a','#6e6154','#ebb653'],federation:['#b7c3ce','#7c8b98','#81cdff'],xenohive:['#ab8da0','#695261','#bada88'],machine:['#748d99','#334e61','#8cdddc'],reavers:['#a78875','#5a3c3a','#e88761'],choir:['#aea0c3','#574866','#baa4f4'],crystal:['#9ac8c0','#3d6b70','#8bf2d5'],pirates:['#a39881','#675546','#d39b43'],ancients:['#dad4b2','#7a776c','#c4b7ed']};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const copy=v=>JSON.parse(JSON.stringify(v));
 function size(part){const c=catalog[part.kind];return part.rotation%2?{w:c.h,h:c.w}:{w:c.w,h:c.h};}
 function signature(bp){let a=2166136261,b=2246822519;const text=JSON.stringify([bp.name,bp.faction,bp.shipClass,bp.width,bp.height,bp.parts.map(p=>[p.kind,p.x,p.y,p.rotation])]);for(let i=0;i<text.length;i++){a=Math.imul(a^text.charCodeAt(i),16777619);b=Math.imul(b^text.charCodeAt(i),3266489917);}return(a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0');}
 function normalize(input){
  if(!input||input.magic!=='VF-SHIP'||input.version!==VERSION)throw Error('Use a Voidfront component blueprint (version 1).');
  if(!classes.includes(input.shipClass)||typeof input.faction!=='string'||!/^[a-z]+$/.test(input.faction))throw Error('Unknown ship class or faction.');
  if(![input.width,input.height].every(n=>Number.isInteger(n)&&n>=6&&n<=MAX_GRID))throw Error('The grid must be between 6 and 64 cells on each side.');
  if(!Array.isArray(input.parts)||input.parts.length>input.width*input.height)throw Error('Invalid part list.');
  const bp={magic:'VF-SHIP',version:VERSION,name:typeof input.name==='string'?input.name.trim().slice(0,60)||'Untitled ship':'Untitled ship',faction:input.faction,shipClass:input.shipClass,width:input.width,height:input.height,parts:[]};
  for(const p of input.parts){
   if(!p||!catalog[p.kind]||![p.x,p.y,p.rotation].every(Number.isInteger)||p.rotation<0||p.rotation>3)throw Error('A part has an invalid type, position, or rotation.');
   const part={kind:p.kind,x:p.x,y:p.y,rotation:p.rotation},s=size(part);
   if(part.x<0||part.y<0||part.x+s.w>bp.width||part.y+s.h>bp.height)throw Error('A part is outside the grid.');bp.parts.push(part);
  }
  bp.id='blocks-'+signature(bp);return bp;
 }
 function analyze(input){
  const bp=normalize(input),cells=new Int16Array(bp.width*bp.height);cells.fill(-1);
  const errors=[],warnings=[],counts={},parts=bp.parts;let occupied=0,mass=0,hull=0,power=0,generation=0;
  for(let i=0;i<parts.length;i++){
   const p=parts[i],c=catalog[p.kind],s=size(p);counts[p.kind]=(counts[p.kind]||0)+1;mass+=c.mass;hull+=c.hp*s.w*s.h*3;power+=c.power;generation+=c.generation;
   for(let y=p.y;y<p.y+s.h;y++)for(let x=p.x;x<p.x+s.w;x++){const k=x+y*bp.width;if(cells[k]>=0)throw Error('Parts overlap at '+x+', '+y+'.');cells[k]=i;occupied++;}
  }
  const visited=new Uint8Array(cells.length),queue=new Int32Array(cells.length);let components=0;
  for(let k=0;k<cells.length;k++)if(cells[k]>=0&&!visited[k]){components++;let head=0,end=1;queue[0]=k;visited[k]=1;while(head<end){const p=queue[head++],x=p%bp.width;for(const q of [x?p-1:-1,x+1<bp.width?p+1:-1,p-bp.width,p+bp.width])if(q>=0&&q<cells.length&&cells[q]>=0&&!visited[q]){visited[q]=1;queue[end++]=q;}}}
  if(!occupied)errors.push('Place parts on the grid.');else if(components!==1)errors.push('Join every section with frame or corridors.');
  if(!counts.bridge)errors.push('Add a command bridge.');if(!counts.reactor)errors.push('Add a reactor.');
  if(!parts.some(p=>p.kind==='thruster'&&p.rotation===0))errors.push('Add a forward-facing main thruster (rotation 0).');
  if(generation<power)warnings.push('Power demand exceeds generation; systems will run at reduced output.');
  if(parts.some(p=>weapons[p.kind]&&p.kind!=='laser')&&!counts.ammo)warnings.push('Projectile weapons need an ammo store to fire.');
  if(!counts.maneuver)warnings.push('No maneuver jets: slower turns.');if(!counts.sensor)warnings.push('No sensor array: short acquisition range.');if(!counts.warp)warnings.push('No warp drive: this ship stays in its current system.');
  return{blueprint:bp,cells,errors,warnings,valid:errors.length===0,connected:components===1,components,occupied,parts:parts.length,mass,hull,power,generation,counts};
 }
 function blank(faction='aegis',shipClass='fighter'){return normalize({magic:'VF-SHIP',version:VERSION,name:'Untitled ship',faction,shipClass,width:24,height:18,parts:[]});}
 function preset(faction,type,assets){
  const design=assets.designs[faction];if(!design?.allowed.includes(type))throw Error('This faction does not build '+type+' hulls.');
  const width=widths[type],height=Math.max(12,Math.round(width*.68)),tiny=type==='fighter'||type==='bomber',mask=new Uint8Array(width*height),reserved=new Uint8Array(mask.length),parts=[];
  const mid=(height-1)/2;
  // Coarse assembly grammar: an armored spine, substantial connecting ribs,
  // and faction-specific attached modules. Every system occupies whole cells.
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
   const u=(x+.5)/width*2-1,v=(y+.5-height/2)*2/width,av=Math.abs(v),aft=u<-.35,beam=(tiny?design.width*.82:design.width)*1.1;
   let body=av<Math.max(.13,beam*(1-Math.max(0,u)*.72));
   if(['aegis','martian','imperium','helios','crystal'].includes(faction))body=body||u<.18&&u>-.62&&av<beam+.14;
   if(faction==='martian')body=av<Math.max(.13,beam*(.30+(.94-u)*.60))||aft&&u>-.65&&av<beam+.14;
   if(faction==='imperium')body=body||u>.1&&u<.65&&av<beam*.9||aft&&av<beam+.19;
   if(faction==='helios')body=body||u>-.55&&u<.3&&av<beam+.19;
   if(faction==='crystal')body=body||u>-.5&&u<.5&&av<beam*(1.4-Math.abs(u)*1.4);
   if(['aurora','nomad','machine'].includes(faction)){const pod=u>-.70&&u<.34&&Math.abs(av-(tiny?.30:.42))<.085;const rib=(Math.abs(u+.35)<.11||Math.abs(u-.08)<.11)&&av<.49;body=body||pod||rib;}
   if(faction==='militia')body=body||u<.18&&u>-.6&&v>-.31&&v<.43||u<-.16&&u>-.65&&v<-.24&&v>-.4;
   if(['choir','ancients','federation'].includes(faction))body=body||Math.abs(Math.hypot((u+.1)/.74,v/.43)-1)<.18||Math.abs(u+.29)<.1&&av<.48;
   if(['reavers','pirates','xenohive'].includes(faction))body=body||u<.28&&u>-.65&&av<beam+.12+(v>0?.04:0);
   if(type==='carrier'||type==='bastion')body=body||u>-.55&&u<.4&&av<.38;
   if(type==='spear')body=av<.18||u>-.65&&u<-.28&&av<.35;
   if(body)mask[x+y*width]=1;
  }
  // Fill a broad central backbone, then connect any contour islands by real
  // frame cells. Presets never depend on a render-only bridge or thin sprite.
  for(let y=Math.floor(mid)-1;y<=Math.floor(mid)+2;y++)for(let x=1;x<width-1;x++)mask[x+y*width]=1;
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++)if(mask[x+y*width])for(let yy=Math.min(y,Math.floor(mid));yy<=Math.max(y,Math.floor(mid));yy++)mask[x+yy*width]=1;
  function install(kind,tx,ty,rotation=0){
   const part={kind,x:0,y:0,rotation},s=size(part);let best=null,score=Infinity;
   for(let y=1;y<=height-1-s.h;y++)for(let x=1;x<=width-1-s.w;x++){
    let fits=true;for(let yy=y;yy<y+s.h&&fits;yy++)for(let xx=x;xx<x+s.w;xx++)if(!mask[xx+yy*width]||reserved[xx+yy*width]){fits=false;break;}
    const d=(x+s.w/2-tx)**2+(y+s.h/2-ty)**2;if(fits&&d<score){score=d;best={kind,x,y,rotation};}
   }
   if(!best)throw Error('Preset has no space for '+kind+': '+faction+'/'+type);
   parts.push(best);for(let y=best.y;y<best.y+s.h;y++)for(let x=best.x;x<best.x+s.w;x++)reserved[x+y*width]=1;
  }
  install('reactor',width*.44,height*.5);install('bridge',width*.64,height*.5);
  install('thruster',width*.13,height*.34);install('thruster',width*.13,height*.66);
  install('maneuver',width*.3,height*.23);install('maneuver',width*.3,height*.77,2);
  install(type==='spear'?'railgun':faction==='militia'?'cannon':faction==='choir'||faction==='ancients'?'laser':faction==='machine'?'railgun':'cannon',width*.83,height*.5);
  if(!tiny){install(faction==='militia'?'missile':faction==='aurora'||faction==='federation'?'laser':'cannon',width*.56,height*.27);install('flak',width*.43,height*.73);install(faction==='machine'?'heavyArmor':'shield',width*.5,height*.7);install('battery',width*.38,height*.3);install('cooler',width*.32,height*.68);install('repair',width*.23,height*.5);}
  install('sensor',width*.75,height*.35);install('warp',width*.24,height*.5);install('crew',width*.53,height*.65);install('ammo',width*.61,height*.7);
  if(['carrier','flagship','bastion'].includes(type))install('hangar',width*.4,height*.35);
  if(faction==='militia'&&!tiny)install('cargo',width*.3,height*.6);
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++)if(mask[x+y*width]&&!reserved[x+y*width]){
   const boundary=!mask[x-1+y*width]||!mask[x+1+y*width]||!mask[x+(y-1)*width]||!mask[x+(y+1)*width];
   parts.push({kind:boundary?'armor':Math.abs(y-mid)<1?'corridor':'frame',x,y,rotation:0});
  }
  const bp=normalize({magic:'VF-SHIP',version:VERSION,name:design.name+' '+type,faction,shipClass:type,width,height,parts}),report=analyze(bp);if(!report.valid)throw Error(report.errors.join(' '));return bp;
 }
 function compile(input,{team=0,radius=5.5,materials={ARMOR:1,FRAME:2,INNER:3,ENGINE:4,CORE:5,HANGAR:6,BRIDGE:7,GUN:8}}={}){
  const report=analyze(input);if(!report.valid)throw Error(report.errors.join(' '));const bp=report.blueprint,nx=bp.width,ny=bp.height,nz=3,plane=nx*ny,cs=radius*1.88/widths[bp.shipClass],mat=new Uint8Array(plane*nz),hp=new Uint8Array(mat.length),role=new Uint8Array(mat.length),partAt=report.cells,top=new Int8Array(plane);top.fill(-1);
  const roles=new Uint32Array(8),componentDensity=new Float64Array(mat.length),guns=Array.from({length:3},()=>({x:0,y:0,n:0})),partRoles=[];let weapon=0,count=0,totalHP=0;
  for(let k=0;k<bp.parts.length;k++)partRoles[k]=bp.parts[k].kind==='reactor'?5:bp.parts[k].kind==='bridge'?7:bp.parts[k].kind==='thruster'||bp.parts[k].kind==='maneuver'?1:bp.parts[k].kind==='hangar'?6:weapons[bp.parts[k].kind]?2+(weapon++%3):0;
  for(let p=0;p<plane;p++){const k=partAt[p];if(k<0)continue;top[p]=nz-1;const c=catalog[bp.parts[k].kind],r=partRoles[k],m=c.id==='armor'||c.id==='heavyArmor'?materials.ARMOR:r===5?materials.CORE:r===7?materials.BRIDGE:r===1?materials.ENGINE:r===6?materials.HANGAR:r>=2&&r<=4?materials.GUN:materials.FRAME;
   const dims=size(bp.parts[k]),density=c.mass/(dims.w*dims.h*nz);
   for(let z=0;z<nz;z++){const i=p+z*plane;mat[i]=z===nz-1||r===5?m:materials.FRAME;hp[i]=c.hp;role[i]=r;componentDensity[i]=density;count++;totalHP+=hp[i];roles[r]++;if(r>=2&&r<=4){const g=guns[r-2];g.x+=(p%nx+.5-nx/2)*cs;g.y+=(Math.floor(p/nx)+.5-ny/2)*cs;g.n++;}}
  }
  for(const g of guns)if(g.n){g.x/=g.n;g.y/=g.n;}
  let boundingRadius=1;for(let p=0;p<plane;p++)if(partAt[p]>=0)boundingRadius=Math.max(boundingRadius,Math.hypot(p%nx+.5-nx/2,Math.floor(p/nx)+.5-ny/2)*cs+cs*.72);
  return{key:team+':'+bp.id,type:bp.shipClass,team,nx,ny,nz,plane,cs,mat,hp,role,top,count,totalHP,roles,guns,gunX:guns.map(g=>g.x/radius),sprite:null,rendition:3,factionStyle:bp.faction,componentVersion:VERSION,blueprint:bp,partAt,partRoles,componentDensity,boundingRadius,pixelScale:12};
 }
 function health(model,volume=model){
  const sums=new Float64Array(model.blueprint.parts.length),capacity=new Float64Array(sums.length),cells=model.partAt;
  for(let p=0;p<cells.length;p++){const k=cells[p];if(k<0)continue;for(let z=0;z<model.nz;z++){const i=p+z*model.plane;capacity[k]+=catalog[model.blueprint.parts[k].kind].hp;if(volume.mat[i])sums[k]+=volume.hp[i];}}
  return Array.from(sums,(value,i)=>capacity[i]?clamp(value/capacity[i],0,1):0);
 }
 function outputs(bp,healths=bp.parts.map(()=>1)){
  let generation=0,demand=0,thrust=0,turn=0,shield=0,bridge=0,core=0,hangar=0,ammo=0,warp=0,sensor=0,crew=0,battery=0,cooling=0,repair=0,weaponsAlive=0;
  for(let i=0;i<bp.parts.length;i++){
   const p=bp.parts[i],c=catalog[p.kind],h=healths[i]>=.25?healths[i]:0;generation+=c.generation*h;demand+=c.power*h;
   if(p.kind==='thruster'&&p.rotation===0)thrust+=h;if(p.kind==='maneuver')turn+=h;
   if(p.kind==='shield')shield+=h;if(p.kind==='bridge')bridge+=h;if(p.kind==='reactor')core+=h;
   if(p.kind==='hangar')hangar+=h;if(p.kind==='ammo')ammo+=h;if(p.kind==='warp')warp+=h;if(p.kind==='sensor')sensor+=h;
   if(p.kind==='crew')crew+=h*12;if(p.kind==='battery')battery+=h*120;if(p.kind==='cooler')cooling+=h;if(p.kind==='repair')repair+=h;
   if(weapons[p.kind])weaponsAlive+=h;
  }
  return{generation,demand,power:clamp(generation/Math.max(1,demand),0,1),thrust,turn,shield,bridge,core,hangar,ammo,warp,sensor,crew,battery,cooling,weaponsAlive,repair};
 }
 // Editor and physical sprites share the same part geometry and palette.
 // This is a schematic of actual blocks, never a substitute damage sprite.
 function paintPart(g,p,x,y,cell,health=1,selected=false,faction='aegis'){
  const c=catalog[p.kind],s=size(p),w=s.w*cell,h=s.h*cell,inset=Math.max(.7,cell*.045);g.save();g.translate(x,y);
  const palette=palettes[faction]||palettes.aegis,color=c.id==='armor'||c.id==='heavyArmor'?palette[0]:c.id==='frame'?palette[1]:c.color;
  g.fillStyle=health<.25?'#303942':color;g.fillRect(inset,inset,w-inset*2,h-inset*2);
  const bevel=g.createLinearGradient(0,0,w,h);bevel.addColorStop(0,'#ffffff30');bevel.addColorStop(.45,'#ffffff00');bevel.addColorStop(1,'#04101d65');g.fillStyle=bevel;g.fillRect(inset,inset,w-inset*2,h-inset*2);
  g.strokeStyle=selected?'#d6b8ff':'#22303c';g.lineWidth=selected?2:Math.max(1,cell*.06);g.strokeRect(inset,inset,w-inset*2,h-inset*2);
  if(cell>=9){
   g.save();g.translate(w/2,h/2);g.rotate(p.rotation*Math.PI/2);const a=c.w*cell,b=c.h*cell;g.translate(-a/2,-b/2);g.strokeStyle='#152632';g.lineWidth=Math.max(1,cell*.05);g.beginPath();
   if(c.id==='frame'){g.moveTo(3,3);g.lineTo(a-3,b-3);g.moveTo(a-3,3);g.lineTo(3,b-3);}
   else if(c.id==='cannon'||c.id==='flak'){g.arc(a*.43,b*.5,b*.25,0,Math.PI*2);g.moveTo(a*.42,b*.5);g.lineTo(a*.93,b*.5);if(c.id==='flak'){g.moveTo(a*.5,b*.35);g.lineTo(a*.93,b*.35);}}
   else if(c.id==='railgun'){for(const j of [.22,.4,.58,.76]){g.moveTo(a*j,b*.24);g.lineTo(a*j,b*.76);}g.moveTo(a*.18,b*.5);g.lineTo(a*.94,b*.5);}
   else if(c.id==='missile'){for(const dx of [.3,.7])for(const dy of [.3,.7])g.rect(a*dx-b*.08,b*dy-b*.13,b*.16,b*.26);}
   else if(c.id==='laser'){g.moveTo(a*.18,b*.5);g.lineTo(a*.4,b*.22);g.lineTo(a*.64,b*.5);g.lineTo(a*.4,b*.78);g.closePath();g.moveTo(a*.65,b*.5);g.lineTo(a*.94,b*.5);}
   else if(c.id==='reactor'){g.rect(a*.25,b*.25,a*.5,b*.5);g.moveTo(a*.5,b*.25);g.lineTo(a*.5,b*.75);g.moveTo(a*.25,b*.5);g.lineTo(a*.75,b*.5);}
   else if(c.id==='thruster'||c.id==='cooler'){g.rect(a*.22,b*.17,a*.56,b*.66);for(const j of [.3,.5,.7]){g.moveTo(a*.2,b*j);g.lineTo(a*.8,b*j);}if(c.id==='thruster'){g.moveTo(a*.2,b*.5);g.lineTo(a*.08,b*.5);}}
   else if(c.id==='armor'||c.id==='heavyArmor'){for(const dx of [.2,.8])for(const dy of [.2,.8]){g.moveTo(a*dx+1,b*dy);g.arc(a*dx,b*dy,Math.max(.7,cell*.04),0,Math.PI*2);}if(c.id==='heavyArmor')g.rect(a*.34,b*.34,a*.32,b*.32);}
   else if(c.id==='warp'){g.moveTo(a*.5,b*.2);g.lineTo(a*.8,b*.37);g.lineTo(a*.8,b*.63);g.lineTo(a*.5,b*.8);g.lineTo(a*.2,b*.63);g.lineTo(a*.2,b*.37);g.closePath();g.moveTo(a*.58,b*.31);g.lineTo(a*.4,b*.51);g.lineTo(a*.6,b*.51);g.lineTo(a*.42,b*.7);}
   else if(c.id==='bridge'){g.rect(a*.2,b*.25,a*.6,b*.3);g.moveTo(a*.3,b*.68);g.lineTo(a*.7,b*.68);g.moveTo(a*.5,b*.25);g.lineTo(a*.5,b*.55);}
   else if(c.id==='shield'){g.moveTo(a*.5,b*.18);g.lineTo(a*.8,b*.33);g.lineTo(a*.72,b*.65);g.lineTo(a*.5,b*.82);g.lineTo(a*.28,b*.65);g.lineTo(a*.2,b*.33);g.closePath();}
   else if(c.id==='sensor'){g.arc(a*.5,b*.55,a*.25,Math.PI,Math.PI*2);g.moveTo(a*.5,b*.55);g.lineTo(a*.5,b*.82);g.moveTo(a*.33,b*.82);g.lineTo(a*.67,b*.82);}
   else if(c.id==='maneuver'){g.rect(a*.3,b*.3,a*.4,b*.4);g.moveTo(a*.1,b*.5);g.lineTo(a*.28,b*.5);g.moveTo(a*.5,b*.1);g.lineTo(a*.5,b*.28);}
   else if(c.id==='repair'){g.moveTo(a*.25,b*.5);g.lineTo(a*.75,b*.5);g.moveTo(a*.5,b*.2);g.lineTo(a*.5,b*.8);}
   else{g.rect(a*.24,b*.25,a*.52,b*.5);if(c.id==='corridor'||c.id==='hangar'){g.moveTo(a*.24,b*.5);g.lineTo(a*.76,b*.5);}if(c.id==='battery'||c.id==='ammo'){g.moveTo(a*.24,b*.4);g.lineTo(a*.76,b*.4);g.moveTo(a*.24,b*.6);g.lineTo(a*.76,b*.6);}}
   g.stroke();g.restore();g.strokeStyle='#ffffff45';g.beginPath();g.moveTo(inset+1,h-inset-1);g.lineTo(inset+1,inset+1);g.lineTo(w-inset-1,inset+1);g.stroke();
   if(c.id==='frame'){g.fillStyle=palette[2];g.fillRect(inset+1,inset+1,Math.max(2,cell*.16),Math.max(1,cell*.07));}
  }
  if(health<.8){g.fillStyle='#181d2670';g.fillRect(w*.25,h*.25,w*.5,h*.5);}g.restore();
 }

 return{VERSION,MAX_GRID,classes,groups,catalog,weapons,widths,copy,size,signature,normalize,analyze,blank,preset,compile,health,outputs,paintPart};
});
