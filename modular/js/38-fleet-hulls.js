/* Original fleet architecture, rasterized into real component cells.
 * No sprites, copied silhouettes, random layout decisions or combat shortcuts.
 * The old component presets remain the historical source of fitted systems. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFFleetHulls=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='fleet-hulls-v1';
 // Class-specific proportions: beam, forward extension, aft extension, pods.
 // These change construction, not the world-space fighter/capital scale.
 const roles={
  fighter:[1.10,.91,.84,1],bomber:[1.05,.89,.94,2],frigate:[.73,1,.95,1],
  destroyer:[.84,1.06,.96,2],cruiser:[.95,1.02,1,3],battleship:[1.06,.97,1.05,4],
  carrier:[1.10,.87,1.06,5],flagship:[1.13,1.08,1.08,6],bastion:[1.18,.88,1.04,4],spear:[.62,1.13,1,2]
 };
 const descriptions={
  aegis:'Armored naval keels, stepped shoulders, a forward citadel and protected engine blocks.',
  martian:'Long accelerator spars, blunt workshop sterns and separated drive outriggers.',
  helios:'Radiator fins around a narrow power spine and a flared emitter bow.',
  nomad:'Long outriggers joined by service bridges around open convoy cargo lanes.',
  imperium:'Armored cathedral keels, buttressed broadside decks and vaulted prow crowns.',
  aurora:'Paired swept polar wings with an open ion channel between bow horns.',
  militia:'Asymmetric utility keels, cargo shoulders and an offset working drive pod.',
  federation:'Forward sensor dishes, a secondary engineering hull and paired aft nacelles.',
  xenohive:'Layered carapace chambers, brood lobes and irregular forward mandibles.',
  machine:'Open rectilinear foundry lattices with distributed power nodes.',
  reavers:'Swept hooked blades, a narrow raiding core and open attack jaws.',
  choir:'Nested resonator hoops carried on a ribbed central chamber.',
  crystal:'Unequal faceted branches around a forward crystal prism.',
  pirates:'An offset stolen keel with mismatched gun sponsons and stern machinery.',
  ancients:'Nested relic arches, independent ward chambers and a long emitter vault.',
  veyra:'Circular saucers with an armored central dome, lens rim and open aft notches.',
  stormglass:'Split conducting forks, compact capacitors and a protected lightning spine.',
  loom:'Interwoven parallel spars, transverse loom bridges and exposed emitter prongs.',
  inertial:'Offset ballast masses and a thin curved reaction keel.',
  frontier:'Long industrial armored slabs, exposed axial accelerators and aft engine banks.',
  synod:'Swept ceramic crescents, elongated plasma petals and hollow shield chambers.',
  dominion:'Broad angular siege shoulders tapering into an extended armored prow.',
  freeworlds:'Small winged interceptors; modular oval capital hulls with asymmetric service pods.',
  sporehost:'Irregular parasitic lobes, grafted ribs and branching infection tendrils.',
  conclave:'Dense faceted modular citadels, distributed nodes and physical recessed wells.',
  gravetide:'Bone-white reliquary barges with lancet prows, paired mantle ribs and open aft soul-voids.'
 };
 function geometry(faction,type,u,v){
  const role=roles[type]||roles.bastion;
  const [beam,bow,aft,pods]=role;u/=u>0?bow:aft;v/=beam;
  const av=Math.abs(v),tiny=type==='fighter'||type==='bomber',carrier=type==='carrier',heavy=['battleship','flagship','bastion'].includes(type);
  const rect=(a,b,c,d)=>u>=a&&u<=b&&v>=c&&v<=d;
  const ell=(x,y,rx,ry)=>((u-x)/rx)**2+((v-y)/ry)**2<=1;
  const ring=(x,y,rx,ry,t)=>{const d=((u-x)/rx)**2+((v-y)/ry)**2;return d<=1&&d>=(1-t)**2;};
  const line=(a,b,c,d,w)=>{const dx=c-a,dy=d-b,t=Math.max(0,Math.min(1,((u-a)*dx+(v-b)*dy)/(dx*dx+dy*dy)));return Math.hypot(u-a-t*dx,v-b-t*dy)<w;};
  const poly=points=>{let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>v)!==(b[1]>v)&&u<(b[0]-a[0])*(v-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;};
  const keel=rect(-.82,.82,-.14,.14),stern=rect(-.84,-.46,-.27,.27);
  switch(faction){
   case 'aegis':return keel||poly([[-.76,-.23],[-.32,-.23],[-.14,-.42],[.27,-.35],[.49,-.22],[.83,-.14],[.94,0],[.83,.14],[.49,.22],[.27,.35],[-.14,.42],[-.32,.23],[-.76,.23]])||heavy&&rect(-.55,-.23,-.42,.42)||carrier&&rect(-.62,.16,-.44,.44);
   case 'martian':return rect(-.43,.91,-.11,.11)||stern||rect(-.86,-.39,-.41,-.24)||rect(-.86,-.39,.24,.41)||rect(-.61,-.44,-.38,.38)||rect(-.25,.42,-.22,.22)||heavy&&rect(-.28,.24,-.34,.34)||carrier&&rect(-.7,-.08,-.43,.43);
   case 'helios':return keel||ell(.51,0,.31,.25)||rect(-.59,.1,-.25,.25)||[-.58,-.25,.08].slice(0,tiny?2:3).some(x=>rect(x,x+.15,-.46,.46))||heavy&&rect(.28,.43,-.39,.39);
   case 'nomad':return rect(-.64,.63,-.19,.19)||rect(-.86,.20,-.44,-.29)||rect(-.86,.38,.29,.44)||rect(-.62,-.4,-.35,.35)||rect(.02,.17,-.35,.35)||ell(.62,0,.24,.21)||carrier&&rect(-.28,-.03,-.38,.38);
   case 'imperium':return poly([[-.85,-.18],[-.59,-.31],[.39,-.31],[.47,-.20],[.94,0],[.47,.20],[.39,.31],[-.59,.31],[-.85,.18]])||[-.6,-.24,.12].slice(0,tiny?1:3).some(x=>rect(x,x+.17,-.45,.45))||heavy&&rect(-.31,.16,-.38,.38)||carrier&&rect(-.73,-.48,-.46,.46);
   case 'aurora':return rect(-.76,.26,-.18,.18)||poly([[-.72,-.17],[-.34,-.46],[.30,-.48],[.85,-.23],[.30,-.27],[-.10,-.12]])||poly([[-.72,.17],[-.34,.46],[.30,.48],[.85,.23],[.30,.27],[-.10,.12]])||heavy&&rect(-.55,-.33,-.37,.37)||carrier&&rect(-.44,.08,-.30,.30);
   case 'militia':return rect(-.72,.59,-.17,.20)||rect(-.43,.30,-.4,-.1)||ell(.54,.10,.33,.23)||rect(-.84,-.50,.15,.41)||type!=='fighter'&&rect(-.20,.18,.16,.4);
   case 'federation':return ell(.40,0,.51,tiny?.33:.42)||rect(-.73,.30,-.13,.13)||rect(-.86,-.20,-.48,-.32)||rect(-.86,-.12,.32,.48)||line(-.54,-.36,.1,-.14,.055)||line(-.54,.36,.1,.14,.055)||heavy&&ell(-.29,0,.27,.22)||carrier&&rect(-.57,-.20,-.28,.28);
   case 'xenohive':return ell(-.23,0,.56,.25)||ell(.2,0,.43,.31)||ell(-.4,-.29,.3,.19)||ell(-.40,.29,.34,.19)||poly([[.15,-.15],[.45,-.38],[.94,-.25],[.50,-.13]])||poly([[.15,.15],[.40,.40],[.84,.29],[.45,.13]])||heavy&&ell(-.54,0,.32,.34)||carrier&&ell(.10,0,.36,.43);
   case 'machine':return rect(-.78,.8,-.16,.16)||rect(-.78,-.56,-.43,.43)||rect(.28,.48,-.43,.43)||rect(-.70,.42,-.43,-.29)||rect(-.70,.64,.29,.43)||rect(.53,.88,-.30,-.13)||heavy&&rect(-.18,.02,-.43,.43)||carrier&&rect(-.54,-.28,-.33,.33);
   case 'reavers':return ell(-.15,0,.54,.22)||poly([[-.80,-.22],[-.47,-.47],[.07,-.40],[.86,-.25],[.64,-.08],[.19,-.25],[-.39,-.20]])||poly([[-.80,.22],[-.47,.47],[.07,.40],[.94,.25],[.68,.07],[.19,.25],[-.39,.20]])||heavy&&rect(-.53,-.3,-.38,.38)||carrier&&rect(-.4,.10,-.32,.32);
   case 'choir':return ell(-.28,0,.46,.21)||rect(-.65,.86,-.08,.08)||ring(.18,0,.60,.45,tiny?.42:.25)||heavy&&ring(-.20,0,.56,.35,.31)||carrier&&rect(-.34,.14,-.29,.29);
   case 'crystal':return poly([[-.85,0],[-.44,-.20],[.09,-.25],[.94,0],[.13,.20],[-.46,.24]])||poly([[-.58,-.12],[-.14,-.48],[.33,-.20],[.06,-.10]])||poly([[-.48,.08],[-.18,.43],[.59,.28],[.14,.10]])||heavy&&poly([[-.80,-.26],[-.40,-.4],[-.30,.36],[-.70,.29]])||carrier&&rect(-.42,-.17,-.30,.30);
   case 'pirates':return poly([[-.86,-.14],[-.63,-.3],[.39,-.22],[.87,-.05],[.60,.22],[-.44,.26],[-.77,.13]])||rect(-.65,-.17,-.44,-.22)||rect(-.19,.48,.17,.42)||rect(-.84,-.60,.1,.35)||heavy&&rect(-.25,.11,-.33,.30)||carrier&&rect(-.46,.26,-.2,.35);
   case 'ancients':return rect(-.83,.91,-.11,.11)||ring(-.2,0,.62,.47,.26)||ring(.31,0,.52,.36,.30)||rect(-.76,-.52,-.37,.37)||rect(.29,.49,-.30,.30)||heavy&&rect(-.17,.17,-.34,.34)||carrier&&ell(-.22,0,.29,.30);
   case 'veyra':return (ell(0,0,.89,.48)&&!(u<-.53&&av>.10&&av<.19))||heavy&&ell(.05,0,.63,.50)||carrier&&rect(-.18,.23,-.49,.49);
   case 'stormglass':return rect(-.81,.50,-.13,.13)||stern||poly([[-.22,-.10],[.02,-.43],[.49,-.43],[.92,-.28],[.59,-.25],[.27,-.25],[.12,-.07]])||poly([[-.22,.10],[.02,.43],[.49,.43],[.85,.30],[.49,.25],[.27,.25],[.12,.07]])||heavy&&rect(-.50,-.29,-.4,.4)||carrier&&rect(-.62,-.09,-.29,.29);
   case 'loom':return rect(-.77,.82,-.13,.13)||rect(-.76,.63,-.4,-.26)||rect(-.76,.82,.26,.40)||[-.65,-.25,.20].slice(0,tiny?2:3).some(x=>rect(x,x+.18,-.35,.35))||heavy&&rect(-.47,-.31,-.47,.47)||carrier&&rect(-.50,.04,-.27,.27);
   case 'inertial':return ell(-.1,0,.68,.20)||ring(-.05,.1,.74,.35,.3)&&u<.48||rect(-.81,-.44,-.42,-.1)||ell(.37,.26,.36,.20)||rect(.21,.89,-.08,.08)||heavy&&ell(-.14,-.23,.28,.18)||carrier&&rect(-.56,-.1,-.25,.27);
   case 'frontier':return rect(-.84,.73,-.18,.18)||rect(-.65,.27,-.29,.29)||rect(.24,.94,-.09,.09)||rect(-.85,-.57,-.40,.40)||heavy&&rect(-.36,.36,-.38,.38)||carrier&&rect(-.59,.46,-.43,.43)||type==='destroyer'&&rect(.14,.37,-.35,.35);
   case 'synod':return ell(-.3,0,.49,.23)||ring(-.08,0,.77,.46,tiny?.52:.34)&&u<.36||poly([[-.2,-.18],[.18,-.45],[.62,-.36],[.94,-.09],[.45,-.17]])||poly([[-.2,.18],[.18,.45],[.58,.38],[.87,.13],[.43,.17]])||heavy&&ell(-.27,0,.35,.34)||carrier&&rect(-.32,.10,-.3,.3);
   case 'dominion':return poly([[-.82,-.37],[-.20,-.42],[.12,-.32],[.33,-.26],[.92,0],[.33,.26],[.12,.32],[-.20,.42],[-.82,.37]])&&!(u<-.63&&av<.09)||rect(-.70,-.40,-.2,.2)||heavy&&rect(-.61,-.29,-.46,.46)||carrier&&rect(-.48,-.17,-.45,.45);
   case 'freeworlds':return tiny?ell(-.05,0,.64,.18)||poly([[-.68,-.35],[-.19,-.48],[.38,-.20],[.63,-.09],[-.19,-.09]])||poly([[-.66,.35],[-.17,.45],[.43,.19],[.67,.09],[-.17,.09]]):ell(-.04,0,.83,.26)||ell(-.51,-.25,.25,.18)||ell(.18,.26,.30,.17)||rect(.38,.80,-.11,.11)||heavy&&ell(-.17,0,.56,.36)||carrier&&rect(-.53,.31,-.31,.31);
   case 'sporehost':return ell(-.27,0,.51,.27)||ell(.12,.05,.45,.22)||ell(-.39,-.26,.3,.19)||ell(-.53,.24,.28,.20)||line(.05,-.08,.77,-.32,.075)||line(.2,.09,.85,.25,.085)||ell(.72,-.31,.15,.10)||ell(.77,.27,.15,.13)||heavy&&ell(-.20,.28,.37,.20)||carrier&&ell(.22,-.20,.28,.22);
   case 'conclave':return poly([[-.76,-.38],[-.41,-.48],[.52,-.43],[.83,-.24],[.86,.29],[.44,.43],[-.66,.40],[-.84,.15]])&&!(u>-.21&&u<.11&&av>.12&&av<.29)||heavy&&rect(-.49,.42,-.47,.47)&&!(u>-.21&&u<.11&&av>.12&&av<.29)||carrier&&rect(-.62,-.36,-.44,.44);
   case 'gravetide':return poly([[-.80,-.24],[-.40,-.36],[.34,-.30],[.90,-.11],[.90,.11],[.34,.30],[-.40,.36],[-.80,.24]])&&!(u>-.62&&u<-.30&&av>.09&&av<.24)||heavy&&rect(-.46,.30,-.42,.42)&&!(u>-.62&&u<-.30&&av>.09&&av<.24)||carrier&&rect(-.66,-.28,-.44,.44)||line(-.74,-.31,-.10,-.47,.05)||line(-.74,.31,-.10,.47,.05);
   default:throw Error('No original fleet architecture for '+faction);
  }
 }
 function connect(mask,width,height){
  const seen=new Uint8Array(mask.length),queue=new Int32Array(mask.length),parent=new Int32Array(mask.length);
  const visit=(p,fn)=>{const x=p%width,y=Math.floor(p/width);if(x>1)fn(p-1);if(x<width-2)fn(p+1);if(y>1)fn(p-width);if(y<height-2)fn(p+width);};
  for(;;){seen.fill(0);let head=0,end=1;const first=mask.indexOf(1);if(first<0)throw Error('Empty fleet hull');queue[0]=first;seen[first]=1;
   while(head<end)visit(queue[head++],n=>{if(mask[n]&&!seen[n]){seen[n]=1;queue[end++]=n;}});
   if(mask.every((v,i)=>!v||seen[i]))return;
   parent.fill(-1);for(let i=0;i<end;i++)parent[queue[i]]=queue[i];head=0;let found=-1;
   while(head<end&&found<0)visit(queue[head++],n=>{if(parent[n]>=0||found>=0)return;parent[n]=queue[head-1];queue[end++]=n;if(mask[n]&&!seen[n])found=n;});
   if(found<0)throw Error('Disconnected fleet hull');while(!seen[found]){mask[found]=1;found=parent[found];}
  }
 }
 function rebuild(input,C){
  const bp=C.normalize(input),width=bp.width,height=bp.height,mask=new Uint8Array(width*height),used=new Uint8Array(mask.length);
  if(!Object.hasOwn(descriptions,bp.faction))return bp; // Player factions keep their authored geometry.
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++)if(geometry(bp.faction,bp.shipClass,(x+.5)/width*2-1,(y+.5-height/2)*2/width))mask[x+y*width]=1;
  connect(mask,width,height);
  const structural=new Set(['frame','armor','corridor','heavyArmor']);
  const rooms=bp.parts.map((p,index)=>({p,index,size:C.size(p)})).filter(({p})=>!structural.has(p.kind));
  // Fit large physical rooms first. Keep their original record order so weapon
  // mount updates and magazine ownership are deterministic.
  const fitted=new Map();rooms.sort((a,b)=>
   (bp.shipClass==='fighter'?(a.p.kind==='thruster'?-1:0)-(b.p.kind==='thruster'?-1:0):0)||
   b.size.w*b.size.h-a.size.w*a.size.h||a.index-b.index);
  for(const {p,index,size}of rooms){
   let tx=(p.x+size.w/2)/bp.width*width,ty=(p.y+size.h/2)/bp.height*height;
   if(p.kind==='thruster'){tx=width*.14;ty=height*(ty<height/2?.32:.68);}
   if(C.weapons[p.kind])tx=Math.max(tx,width*.61);
   let best=null,score=Infinity;
   for(let y=1;y<=height-size.h-1;y++)for(let x=1;x<=width-size.w-1;x++){
    let occupied=false,missing=0;for(let yy=y;yy<y+size.h&&!occupied;yy++)for(let xx=x;xx<x+size.w;xx++){const n=xx+yy*width;if(used[n]){occupied=true;break;}if(!mask[n])missing++;}
    if(occupied)continue;const d=(x+size.w/2-tx)**2+(y+size.h/2-ty)**2+missing*width*height;
    if(d<score){score=d;best={kind:p.kind,x,y,rotation:p.rotation};}
   }
   if(!best)throw Error('No room for '+p.kind+' in '+bp.faction+'/'+bp.shipClass);
   fitted.set(index,best);for(let y=best.y;y<best.y+size.h;y++)for(let x=best.x;x<best.x+size.w;x++)mask[x+y*width]=used[x+y*width]=1;
  }
  // Energy-only historical fighters gain a real magazine in the blaster
  // refit. Leave a connected two-cell structural casing for that store.
  if(bp.shipClass==='fighter'&&!rooms.some(({p})=>p.kind==='ammo')){
   let best=null,score=Infinity;
   for(let y=1;y<height-2;y++)for(let x=1;x<width-1;x++)if(!used[x+y*width]&&!used[x+(y+1)*width]){
    const d=(!mask[x+y*width]+!mask[x+(y+1)*width])*width*height+(x-width*.4)**2+(y-height*.5)**2;
    if(d<score){score=d;best=[x,y];}
   }
   if(!best)throw Error('No physical magazine casing for '+bp.faction);const[x,y]=best;mask[x+y*width]=mask[x+(y+1)*width]=1;
  }
  connect(mask,width,height);bp.parts=[...fitted].sort((a,b)=>a[0]-b[0]).map(([,p])=>p);
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++)if(mask[x+y*width]&&!used[x+y*width]){
   const edge=!mask[x-1+y*width]||!mask[x+1+y*width]||!mask[x+(y-1)*width]||!mask[x+(y+1)*width];
   bp.parts.push({kind:edge?'armor':Math.abs(y-height/2)<1?'corridor':'frame',x,y,rotation:0});
  }
  const result=C.normalize(bp),report=C.analyze(result);if(!report.valid||report.generation<report.power)throw Error('Invalid rebuilt hull: '+bp.faction+'/'+bp.shipClass+' '+report.errors.join(' '));return result;
 }
 return Object.freeze({VERSION,descriptions:Object.freeze(descriptions),roles:Object.freeze(roles),geometry,rebuild});
});
