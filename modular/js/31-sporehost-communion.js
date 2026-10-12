/* Sporehost Communion. Original open, asymmetrical graft hulls and a bounded
 * post-contact infection controller. Contacts, power, magazines, topology and
 * ownership stay authoritative in the host; renderData never changes state. */
(function(root,factory){const api=Object.freeze({...factory(),workerSource:()=> '('+factory.toString()+')()'});if(typeof module==='object'&&module.exports)module.exports=api;else root.VFSporehost=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION='sporehost-v1',classes=['fighter','bomber','frigate','destroyer','cruiser','battleship','carrier','flagship'];
 const colors=['#000000','#717a52','#252c22','#a19261','#cbdf91','#ddac73','#111b19','#bdcba0','#77654b','#eddfa7'];
 const names=Object.fromEntries(classes.map((c,i)=>[c,['Mote skirmisher','Pollen breachcraft','Graftroot frigate','Hookbough destroyer','Hollow Mycelium cruiser','Rotgarden battleship','Nursery Husk carrier','Old Growth flagship'][i]]));
 const faction={key:'sporehost',name:'Sporehost Communion',theme:'Hollow crooked scaffolds, grafted plates and asymmetrical living tendrils',weapon:'Breach spores / local caustic blooms / powered tendons / brood scatter',colors,names,allowed:classes,engines:[[-.62,-.30],[-.49,.36]],mounts:[[.67,-.15],[.29,.34]],width:.45,decks:5};
 const profile={name:faction.name,deployLabel:faction.name,descriptor:'An attrition fleet that corrodes exposed surfaces, holds breached hulls with finite tendons and contests disabled survivors. Intact shields deny infection.',short:'sporehost',color:colors[4],pressure:67,palette:colors,names,defaultDoctrine:'counterattack',home:['carrier','cruiser','destroyer'],relief:['carrier','battleship','frigate'],front:['cruiser','destroyer','frigate','frigate','carrier'],fighterWave:10,bomberWave:6,bomberEvery:2,reliefPeriod:90,siteWing:7};
 const doctrine={name:'Disable, breach, cultivate',detail:'Locally observed shielded targets receive corrosion; vulnerable survivors are held near the pod organs. Capital hulls commit to short attrition lanes.',range:.64,flank:.27,band:.19,escape:30,breakScale:1.25,passScale:1.05,leadScale:1.02,commit:.95,bomberBias:.85,screenBias:.35};
 const specs=[
  ['breachSporePod','Breach Spore Pod','Weapons',2,2,205,1.8,6,0,'Interceptable armored infection pod. Six finite magazine units become a deposited biomass budget only after a real unshielded surviving-material contact. Infection takes time and never repairs or duplicates the target.','#cbdf91'],
  ['causticBloom','Caustic Bloom','Weapons',2,1,190,1.4,10,0,'A charged physical caustic globule deposits at most 18 local corrosion damage over six seconds. Repaired shields, removed contact cells or disconnected organs stop the residue. Uses two magazine units.','#dfbd72'],
  ['tendonHarpoon','Tendon Harpoon','Weapons',2,1,220,2.0,7,0,'An interceptable hook establishes a breakable, powered tendon at its actual surface contact. Paired point impulses pull and twist both hulls. Consumes three magazine units and continuing power.','#e5cfa5'],
  ['broodShrapnel','Brood Shrapnel','Weapons',1,1,175,.8,4,0,'Two short, spaced bursts of three physical bone flechettes. Every burst pays power and three magazine units, recoils and can be blocked by actual material.','#bdce8b']
 ];
 const weapons={
  breachSporePod:{expansion:true,fleet:'sporehost',mechanic:'breachSporePod',kind:'rocket',damage:22,range:1250,speed:340,cd:4.2,energy:8,ammoCost:6,penetration:1.4,mass:.025,arc:1.5,tracking:1.6,infection:true},
  causticBloom:{expansion:true,fleet:'sporehost',mechanic:'causticBloom',kind:'plasma',damage:10,range:1450,speed:440,cd:2.6,charge:.5,energy:12,ammoCost:2,penetration:.1,mass:.012,arc:Math.PI*2,tracking:2.1,corrosionBudget:18},
  tendonHarpoon:{expansion:true,fleet:'sporehost',mechanic:'tendonHarpoon',kind:'rocket',damage:5,range:1050,speed:460,cd:3.8,energy:6,ammoCost:3,penetration:.2,mass:.018,arc:Math.PI*2,tracking:2.4,tether:true},
  broodShrapnel:{expansion:true,fleet:'sporehost',mechanic:'broodShrapnel',kind:'gauss',damage:17,range:680,speed:900,cd:1.4,energy:4,ammoCost:3,penetration:.7,mass:.004,arc:Math.PI*2,tracking:4.4,pellets:3,spread:.07,burst:2,gap:.15}
 };
 // Each class has its own crooked open bays, rear graft and projecting roots.
 // These rectangles are actual connected material; the openings stay empty.
 const assemblies=[
  {ratio:.90,rects:[[.13,.28,.72,.64],[.18,.58,.43,.83],[.60,.19,.89,.38],[.65,.30,.78,.65]],guns:[['broodShrapnel',.80,.30]],core:[.43,.46]},
  {ratio:.94,rects:[[.13,.32,.85,.55],[.14,.18,.45,.38],[.26,.49,.45,.81],[.37,.68,.76,.84],[.68,.43,.83,.78],[.70,.16,.91,.32]],guns:[['breachSporePod',.75,.59],['broodShrapnel',.77,.26]],core:[.42,.41]},
  {ratio:.87,rects:[[.12,.27,.29,.76],[.22,.27,.73,.44],[.22,.66,.58,.82],[.45,.35,.62,.74],[.66,.34,.88,.59],[.76,.54,.92,.73]],guns:[['causticBloom',.81,.47],['tendonHarpoon',.81,.65]],core:[.45,.36]},
  {ratio:.91,rects:[[.11,.25,.30,.80],[.24,.28,.79,.44],[.21,.66,.64,.81],[.51,.37,.66,.74],[.72,.16,.90,.40],[.74,.57,.94,.76],[.63,.60,.82,.70]],guns:[['breachSporePod',.81,.28],['causticBloom',.84,.67],['tendonHarpoon',.53,.73]],core:[.41,.36]},
  {ratio:.93,rects:[[.10,.18,.27,.76],[.22,.24,.68,.41],[.17,.65,.59,.84],[.43,.36,.59,.73],[.61,.16,.80,.34],[.66,.27,.82,.67],[.56,.68,.92,.80],[.81,.49,.95,.61]],guns:[['causticBloom',.87,.72],['breachSporePod',.71,.27],['tendonHarpoon',.87,.54],['broodShrapnel',.35,.76]],core:[.42,.32]},
  {ratio:.96,rects:[[.09,.20,.28,.76],[.22,.25,.77,.42],[.18,.66,.61,.87],[.46,.35,.64,.73],[.67,.12,.83,.31],[.69,.29,.85,.61],[.59,.68,.90,.84],[.82,.53,.95,.72],[.27,.15,.44,.30]],guns:[['causticBloom',.75,.24],['causticBloom',.81,.75],['breachSporePod',.88,.63],['tendonHarpoon',.52,.75],['broodShrapnel',.36,.23]],core:[.39,.36]},
  {ratio:1.02,rects:[[.11,.19,.28,.84],[.23,.21,.77,.36],[.23,.69,.70,.86],[.35,.31,.48,.76],[.65,.29,.80,.76],[.77,.39,.92,.55],[.71,.73,.91,.86],[.15,.42,.39,.57]],guns:[['causticBloom',.81,.80],['breachSporePod',.82,.47],['tendonHarpoon',.69,.29]],core:[.24,.46],hangars:[[.50,.27],[.51,.78]]},
  {ratio:.98,rects:[[.08,.20,.27,.84],[.21,.19,.77,.36],[.18,.70,.65,.88],[.39,.29,.55,.77],[.66,.29,.82,.79],[.74,.10,.88,.27],[.79,.38,.96,.54],[.72,.73,.93,.88],[.24,.39,.41,.57]],guns:[['causticBloom',.81,.18],['causticBloom',.83,.80],['breachSporePod',.87,.46],['breachSporePod',.51,.79],['tendonHarpoon',.70,.61],['broodShrapnel',.31,.25]],core:[.31,.48],hangars:[[.54,.27]]}
 ];
 function maskFor(shape,width,height){
  const mask=new Uint8Array(width*height);for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){const u=(x+.5)/width,v=(y+.5)/height;if(shape.rects.some(([a,b,c,d])=>u>=a&&u<=c&&v>=b&&v<=d))mask[x+y*width]=1;}
  // Quantized tiny grafts retain a shortest one-cell physical strut, never a
  // filled decorative bay. Every class still uses its own authored mask.
  const adjacent=(i,fn)=>{const x=i%width,y=Math.floor(i/width);if(x>1)fn(i-1);if(x<width-2)fn(i+1);if(y>1)fn(i-width);if(y<height-2)fn(i+width);};
  for(;;){const first=mask.indexOf(1);if(first<0)throw Error('Empty Sporehost hull.');const seen=new Uint8Array(mask.length),queue=[first];seen[first]=1;for(let n=0;n<queue.length;n++)adjacent(queue[n],q=>{if(mask[q]&&!seen[q]){seen[q]=1;queue.push(q);}});if(mask.every((v,i)=>!v||seen[i]))return mask;const parents=new Int32Array(mask.length);parents.fill(-1);for(const i of queue)parents[i]=i;let end=-1;for(let n=0;n<queue.length&&end<0;n++)adjacent(queue[n],q=>{if(parents[q]>=0||end>=0)return;parents[q]=queue[n];queue.push(q);if(mask[q]&&!seen[q])end=q;});if(end<0)throw Error('Disconnected Sporehost hull.');while(!seen[end]){mask[end]=1;end=parents[end];}}
 }
 function preset(type,C){
  const index=classes.indexOf(type),shape=assemblies[index];if(!shape)throw Error('Sporehost does not build '+type+'.');
  const width=C.widths[type],height=Math.max(12,Math.round(width*shape.ratio)),mask=maskFor(shape,width,height),used=new Uint8Array(mask.length),parts=[];
  function install(kind,at,rotation=0){const size=C.size({kind,rotation});let best=null,score=Infinity;for(let y=1;y<height-size.h;y++)for(let x=1;x<width-size.w;x++){let fits=true;for(let yy=y;yy<y+size.h&&fits;yy++)for(let xx=x;xx<x+size.w;xx++)if(!mask[xx+yy*width]||used[xx+yy*width]){fits=false;break;}const d=(x+size.w/2-at[0]*width)**2+(y+size.h/2-at[1]*height)**2;if(fits&&d<score){score=d;best={kind,x,y,rotation};}}if(!best)throw Error('Sporehost '+type+' has no room for '+kind);parts.push(best);for(let y=best.y;y<best.y+size.h;y++)for(let x=best.x;x<best.x+size.w;x++)used[x+y*width]=1;}
  install('reactor',shape.core);install('bridge',[.53,.37]);install('warp',[.22,.48]);for(const [kind,x,y]of shape.guns)install(kind,[x,y]);for(const bay of shape.hangars||[])install('hangar',bay);
  install('thruster',[.16,.32]);install('thruster',[.22,.70]);install('maneuver',[.34,.22]);install('maneuver',[.50,.78],2);install('crew',[.40,.51]);install('sensor',[.71,.37]);install('battery',[.37,.29]);install('cooler',[.53,.67]);install('ammo',[.68,.53]);if(index>=3)install('ammo',[.30,.73]);if(index>=5)install('ammo',[.73,.73]);
  if(index>=2){install('shield',[.51,.47]);install('repair',[.25,.42]);install('isolationBus',[.30,.36]);install('blastBulkhead',[.43,.60]);}install('ventPanel',[.22,.80],1);
  for(let generation=80;generation<parts.reduce((n,p)=>n+C.catalog[p.kind].power,0)+4;generation+=80)install('reactor',[.59,.37]);
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++)if(mask[x+y*width]&&!used[x+y*width]){const edge=!mask[x-1+y*width]||!mask[x+1+y*width]||!mask[x+(y-1)*width]||!mask[x+(y+1)*width];parts.push({kind:edge&&((x*7+y*11)%5===0)?'armor':Math.abs(y-height*.45)<1?'corridor':'frame',x,y,rotation:0});}
  const bp=C.normalize({magic:'VF-SHIP',version:C.VERSION,name:names[type],faction:'sporehost',shipClass:type,width,height,parts}),report=C.analyze(bp);if(!report.valid||report.generation<report.power)throw Error('Invalid Sporehost '+type+': '+report.errors.join(' '));return bp;
 }
 function initMount(){return{charging:false,charge:0,burstLeft:0,burstTimer:0,targetId:0};}
 function validateMount(m,kit){if(!m||typeof m!=='object'||Object.keys(m).some(k=>!['angle','cooldown','heat','beam','charging','charge','burstLeft','burstTimer','targetId','scanTick'].includes(k))||!Number.isFinite(m.angle)||!Number.isFinite(m.cooldown)||m.cooldown<0||m.cooldown>1e6||!Number.isFinite(m.heat)||m.heat<0||m.heat>1e6||m.scanTick!==undefined&&(!Number.isSafeInteger(m.scanTick)||m.scanTick<0)||typeof m.charging!=='boolean'||!Number.isFinite(m.charge)||m.charge<0||m.charge>(kit.charge||0)||!Number.isSafeInteger(m.burstLeft)||m.burstLeft<0||m.burstLeft>(kit.burst||1)-1||!Number.isFinite(m.burstTimer)||m.burstTimer<0||m.burstTimer>(kit.gap||0)||!Number.isSafeInteger(m.targetId)||m.targetId<0||m.charging&&(!kit.charge||m.charge<=0||!m.targetId)||m.burstLeft&&(!kit.burst||m.charging||!m.targetId))throw Error('Invalid saved Sporehost mount.');return m;}
 function updateMount(m,kit,host){const dt=host.dt;m.cooldown=Math.max(0,m.cooldown-dt);m.heat=Math.max(0,m.heat-dt*host.cooling);m.burstTimer=Math.max(0,m.burstTimer-dt);const cancel=()=>{if(m.burstLeft)m.cooldown=Math.max(m.cooldown,kit.cd*host.cycle);m.charging=false;m.charge=0;m.burstLeft=0;m.burstTimer=0;};if(!host.online){cancel();return false;}if(m.cooldown>0&&!m.burstLeft||m.heat>1.4)return false;if(!host.ready()){cancel();return false;}const solution=host.solution();if(!solution){cancel();return false;}if(m.targetId!==solution.id){cancel();m.targetId=solution.id;}if(m.cooldown>0&&!m.burstLeft)return false;if(kit.charge){if(!m.charging){m.charging=true;m.charge=kit.charge;}m.charge=Math.max(0,m.charge-dt);if(m.charge>0)return false;}if(m.burstLeft&&m.burstTimer>0)return false;if(!host.fire(solution)){cancel();return false;}m.charging=false;m.charge=0;m.heat+=.16;if(kit.burst){m.burstLeft=m.burstLeft?m.burstLeft-1:kit.burst-1;m.burstTimer=m.burstLeft?kit.gap:0;}if(!m.burstLeft)m.cooldown=kit.cd*host.cycle;return true;}
 function nativeScale(s){return !s||s.componentCustom||classes.indexOf(s.type)<2?1:Math.max(1,Math.min(3,(s.d?.damage||110)/150));}
 function definition(base,type){const i=classes.indexOf(type);if(i<0)return base;const range=Math.max(...assemblies[i].guns.map(([k])=>weapons[k].range));return{...base,range,sensor:Math.max(base.sensor,range+200),...(i>=2?{v:base.v*.85,a:base.a*.86,turn:base.turn*.92}:{})};}
 function goal(s,t,d,p,nearby,time){
  if(s.order||s.retreating||s.transit||s.warp>0||s.type==='fighter')return null;const a=Math.atan2(t.y-s.y,t.x-s.x),side=p.side||1,shielded=(t.shield||0)>0||t.shieldBanks?.some(b=>b.online&&b.energy>0),controls=t.systems?.bridge??t.componentState?.output?.bridge??1,disabled=controls<.25;
  if(s.type==='bomber'){if(p.phase==='Root withdrawal'&&time<p.phaseUntil)return{x:p.anchorX,y:p.anchorY};if(Math.hypot(s.x-t.x,s.y-t.y)<s.r+t.r+170){p.phase='Root withdrawal';p.phaseUntil=time+3;p.anchorX=s.x-Math.cos(a)*470-Math.sin(a)*side*250;p.anchorY=s.y-Math.sin(a)*470+Math.cos(a)*side*250;return{x:p.anchorX,y:p.anchorY};}p.phase=shielded?'Screen-gap approach':'Deliver breach spores';p.reason='Taking a locally observed side lane; pods require an actual unshielded material contact.';return{x:t.x-Math.cos(a)*550-Math.sin(a)*side*240,y:t.y-Math.sin(a)*550+Math.cos(a)*side*240};}
  const range=Math.max(s.r+t.r+90,Math.min(d.range*(s.type==='carrier'?.84:shielded?.73:disabled?.43:.62),disabled?720:1100)),bearing=Math.atan2(s.y-t.y,s.x-t.x),offset=side*((s.id%3)-1)*75;p.holding=Math.abs(Math.hypot(s.x-t.x,s.y-t.y)-range)<100;p.phase=shielded?'Erode the shielded screen':disabled?'Cultivate breached survivor':'Disable and breach';p.reason=shielded?'Holding outside the screen until real shield depletion permits contact.':disabled?'Remaining within powered-tendon and pod support distance of the observed disabled hull.':'Pressing an attrition lane before risking an infection commitment.';
  return{x:t.x+Math.cos(bearing)*range-Math.sin(bearing)*offset,y:t.y+Math.sin(bearing)*range+Math.cos(bearing)*offset,stop:true};
 }
 const clone=v=>JSON.parse(JSON.stringify(v)),integer=(v,min=0)=>Number.isSafeInteger(v)&&v>=min,finite=(v,min=0,max=1e9)=>Number.isFinite(v)&&v>=min&&v<=max,gen=b=>b?b._gen??b.generation??b.gen??0:0,bkind=b=>b?.isWreck?'wreck':'ship',key=(id,g,kind='ship')=>kind+':'+id+':'+g;
 const MIN_CONVERSION_TIME=30,INFECTION_RATE=.30,LIFETIME=120,MAX_ROWS=100000,COUNTERS=['pods','blocked','spent','salvaged','corrosion','tensions','converted','removed'];
 function empty(){return{version:VERSION,serial:0,colonies:[],residues:[],tendons:[],counters:Object.fromEntries(COUNTERS.map(k=>[k,0]))};}
 function exact(row,fields,label){if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).some(k=>!fields.includes(k))||fields.some(k=>!Object.hasOwn(row,k)))throw Error('Invalid Sporehost '+label+' fields.');}
 function validate(input){
  exact(input,['version','serial','colonies','residues','tendons','counters'],'state');if(input.version!==VERSION||!integer(input.serial))throw Error('Unsupported Sporehost rule.');const ids=new Set(),colonies=new Set();for(const list of ['colonies','residues','tendons'])if(!Array.isArray(input[list])||input[list].length>MAX_ROWS)throw Error('Sporehost '+list+' import limit exceeded.');
  const common=['id','ownerId','ownerGen','mountPart','bodyId','bodyGen','bodyKind','expires'];
  function identity(r){if(!integer(r.id,1)||r.id>input.serial||ids.has(r.id)||!integer(r.ownerId,1)||!integer(r.ownerGen)||!integer(r.mountPart)||!integer(r.bodyId,1)||!integer(r.bodyGen)||!['ship','wreck'].includes(r.bodyKind)||!finite(r.expires))throw Error('Invalid Sporehost contact identity.');ids.add(r.id);}
  for(const r of input.colonies){exact(r,[...common,'anchors','budget','spent','elapsed','required'],'colony');identity(r);const k=key(r.ownerId,r.ownerGen)+':'+r.mountPart+':'+key(r.bodyId,r.bodyGen,r.bodyKind);if(colonies.has(k)||r.bodyKind!=='ship'||!Array.isArray(r.anchors)||!r.anchors.length||r.anchors.length>MAX_ROWS||!finite(r.budget)||!finite(r.spent)||!finite(r.elapsed,0,LIFETIME)||!finite(r.required,4)||r.spent>r.required+1e-7)throw Error('Invalid Sporehost infection budget.');colonies.add(k);const cells=new Set();for(const a of r.anchors){exact(a,['cell','partIndex','breachHP'],'infection anchor');if(!integer(a.cell)||!integer(a.partIndex,-1)||!finite(a.breachHP,0,65535)||cells.has(a.cell))throw Error('Invalid Sporehost infection anchor.');cells.add(a.cell);}}
  for(const r of input.residues){exact(r,[...common,'cell','remaining','duration'],'residue');identity(r);if(!integer(r.cell)||!finite(r.remaining,0,18)||!finite(r.duration,0,6))throw Error('Invalid local corrosion.');}
  for(const r of input.tendons){exact(r,[...common,'cell','restLength','budget','health'],'tendon');identity(r);if(!integer(r.cell)||!finite(r.restLength,0,1150)||!finite(r.budget,0,3)||!finite(r.health,0,1))throw Error('Invalid finite tendon.');}
  exact(input.counters,COUNTERS,'counters');for(const c of Object.values(input.counters))if(!finite(c))throw Error('Invalid Sporehost counter.');return clone(input);
 }
 function create(host){
  if(!host||typeof host.world!=='function')throw Error('Sporehost controller requires a world.');let state=empty(),bodies=new Map();
  const world=()=>host.world(),now=()=>world().sim||0,dt=()=>typeof host.dt==='function'?host.dt():host.dt||1/60,hull=b=>host.hull?host.hull(b):b.vox||b.model,owner=r=>bodies.get(key(r.ownerId,r.ownerGen)),body=r=>bodies.get(key(r.bodyId,r.bodyGen,r.bodyKind));
  function refresh(){bodies=new Map();for(const b of [...(world().ships||[]),...(world().wrecks||[])])if(b&&b.alive!==false&&integer(b.id,1))bodies.set(key(b.id,gen(b),bkind(b)),b);}
  function supported(b,p){return !!b&&b.alive!==false&&!b.transit&&!(b.warp>0)&&(host.supported?!!host.supported(b,p):!!b.componentState&&b.componentState.health[p]>=.25&&b.componentState.output?.core>0&&b.componentState.output?.bridge>0&&b.componentState.output?.power>0);}
  const pose=(b,p)=>host.pose?host.pose(b,p):{x:b.x,y:b.y};
  function point(b,cell){const v=b&&hull(b);if(!v?.mat?.[cell])return null;if(host.point)return host.point(b,cell);const plane=v.plane||v.nx*v.ny,p=cell%plane,x=p%v.nx,y=Math.floor(p/v.nx),lx=(x+.5-v.nx/2)*(v.cs||1),ly=(y+.5-v.ny/2)*(v.cs||1),a=b.angle||0;return{x:b.x+lx*Math.cos(a)-ly*Math.sin(a),y:b.y+lx*Math.sin(a)+ly*Math.cos(a)};}
  function shielded(b,q){const i=host.shieldAt?.(b,q);return i!==null&&i!==undefined&&i!==false&&i!==-1||!host.shieldAt&&(b.shield||0)>0;}
  function scrammed(b){return !!b?.scrammed||!!b?.catastrophe?.reactors?.length&&b.catastrophe.reactors.every(r=>r.status==='safe'||r.status==='spent');}
  function power(b,p,n){if(!supported(b,p))return false;if(host.power)return !!host.power(b,p,n);if(!(b.componentState.energy>=n))return false;b.componentState.energy-=n;return true;}
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function blocked(a,b,s,t){if(!host.firstContact)return false;const hit=host.firstContact(a.x,a.y,b.x,b.y,{ignoreIds:[key(s.id,gen(s),bkind(s)),key(t.id,gen(t),bkind(t))],anyTeam:true});return !!hit;}
  function damage(b,q,amount,s,kind,cell){if(amount>0)host.damage?.(b,{x:q.x,y:q.y,amount,kind,by:s.team,sourceId:s.id,cell,contactKind:bkind(b)==='wreck'?'wreck':'hull'});}
  function effect(kind,s,q,extra={}){host.effect?.({kind,shipId:s.id,sourceId:s.id,time:now(),tick:world().tick||0,x:q.x,y:q.y,...extra});}
  function baseContact(meta,b){return{id:++state.serial,ownerId:meta.ownerId,ownerGen:meta.ownerGen,mountPart:meta.mountPart,bodyId:b.id,bodyGen:gen(b),bodyKind:bkind(b),expires:now()+LIFETIME};}
  function onHit(event){
   const round=event?.round,meta=round?.sporehost||event?.sporehost;if(!meta||!Object.hasOwn(weapons,meta.kind))return false;
   if(!integer(meta.ownerId,1)||!integer(meta.ownerGen)||!integer(meta.mountPart)||!finite(meta.budget,0,weapons[meta.kind].ammoCost))return false;
   if(!(meta.budget>0))return true;
   // Delivery consumes this same physical payload once, including blocked
   // contacts. Penetration or a repeated host notification cannot redeposit
   // its magazine-backed biomass/corrosion/tendon budget a second time.
   if(round)round.sporehost={...meta,budget:0};else event.sporehost={...meta,budget:0};
   refresh();const s=bodies.get(key(meta.ownerId,meta.ownerGen)),b=event.body||event.target,cell=event.cell,q=point(b,cell),pos=event.point||q;if(!s||!b||b.team===s.team&&!b.isWreck||!integer(cell)||!q||!supported(s,meta.mountPart))return true;
   // A captured owner cannot redirect an already launched physical payload
   // to its former allies. Ordinary projectile damage retains round.team;
   // continuing powered effects require that same launch allegiance.
   if(!round||![0,1].includes(round.team)||round.team!==s.team||event.shieldBlocked||event.kind==='shield'||shielded(b,pos)||b.transit||b.warp>0){state.counters.blocked++;return true;}
   if(meta.kind==='breachSporePod'){
    if(b.isWreck||!(meta.budget>0))return true;const group=state.colonies.find(c=>c.ownerId===s.id&&c.ownerGen===gen(s)&&c.mountPart===meta.mountPart&&c.bodyId===b.id&&c.bodyGen===gen(b));const a={cell,partIndex:event.partIndex??event.mountPart??-1,breachHP:hull(b).hp?.[cell]||0};
    if(group){group.budget+=meta.budget;if(!group.anchors.some(a=>a.cell===cell))group.anchors.push(a);group.expires=now()+LIFETIME;}else{const mass=Math.max(1,b.bodyMass||b.d?.mass||1);state.colonies.push({...baseContact(meta,b),anchors:[a],budget:meta.budget,spent:0,elapsed:0,required:Math.max(4,mass*.035)});}
    state.counters.pods++;effect('sporehost-contact',s,q,{radius:6,targetId:b.id});
   }else if(meta.kind==='causticBloom'){state.residues.push({...baseContact(meta,b),expires:now()+6,cell,remaining:18*(meta.budget/weapons.causticBloom.ammoCost),duration:6});effect('sporehost-caustic',s,q,{radius:8});}
   else if(meta.kind==='tendonHarpoon'&&meta.budget>0){const start=pose(s,meta.mountPart),length=distance(start,q);if(length<=1050){state.tendons.push({...baseContact(meta,b),expires:now()+12,cell,restLength:Math.max(4,length*.82),budget:meta.budget,health:1});effect('sporehost-tendon',s,q,{points:[start,q],radius:3});}}
   return true;
  }
  function viable(r,range){const s=owner(r),b=body(r);if(!s||!b||!supported(s,r.mountPart)||b.transit||b.warp>0||r.expires<=now()||b.team===s.team&&!b.isWreck||scrammed(s))return null;const a=pose(s,r.mountPart);if(distance(a,b)>range+(b.r||0))return null;return{s,b,a};}
  function hullFraction(b){if(host.integrity)return host.integrity(b);const v=hull(b),base=b.model;let hp=0,total=0;for(let i=0;i<v.mat.length;i++){if(v.mat[i])hp+=v.hp?.[i]||0;total+=base?.hp?.[i]||255;}return total?hp/total:0;}
  function update(){
   if(!state.colonies.length&&!state.residues.length&&!state.tendons.length)return;refresh();const step=dt();if(!finite(step,0,.1)||step<=0)throw Error('Invalid Sporehost simulation timestep.');
   state.residues=state.residues.filter(r=>{const live=viable(r,1450);if(!live){state.counters.removed++;return false;}const{s,b}=live,q=point(b,r.cell);if(!q||shielded(b,q)||scrammed(b)||!power(s,r.mountPart,.6*step)){state.counters.removed++;return false;}const n=Math.min(r.remaining,3*step);damage(b,q,n,s,'causticBloom',r.cell);r.remaining=Math.max(0,r.remaining-n);r.duration=Math.max(0,r.duration-step);state.counters.corrosion+=n;return r.remaining>1e-9&&r.duration>1e-9;});
   state.tendons=state.tendons.filter(r=>{const live=viable(r,1050);if(!live||r.health<=0||r.budget<=0){state.counters.removed++;return false;}const{s,b,a}=live,q=point(b,r.cell);if(!q||shielded(b,q)||scrammed(b)||blocked(a,q,s,b)||!power(s,r.mountPart,.8*step)){state.counters.removed++;return false;}const length=distance(a,q);if(length>1150)return false;const tension=Math.min(80,Math.max(0,length-r.restLength)*.32),j=tension*step,dx=(a.x-q.x)/(length||1),dy=(a.y-q.y)/(length||1);host.impulse?.(b,{x:q.x,y:q.y,jx:dx*j,jy:dy*j});host.impulse?.(s,{x:a.x,y:a.y,jx:-dx*j,jy:-dy*j});r.budget=Math.max(0,r.budget-step*.25);state.counters.tensions++;return r.budget>0;});
   const converted=new Set();state.colonies=state.colonies.filter(r=>{
    const live=viable(r,1250);if(!live||converted.has(key(r.bodyId,r.bodyGen))){state.counters.removed++;return false;}const{s,b,a}=live;
    r.anchors=r.anchors.filter(anchor=>!!point(b,anchor.cell));if(!r.anchors.length){state.counters.removed++;return false;}
    const active=r.anchors.find(anchor=>{const q=point(b,anchor.cell);return !shielded(b,q)&&(hull(b).hp?.[anchor.cell]||0)<=anchor.breachHP&&!blocked(a,q,s,b);});
    if(!active||scrammed(b)||!power(s,r.mountPart,1.2*step)){r.elapsed=Math.max(0,r.elapsed-step*.5);return true;}
    // Harvest only real nearby wreck material. The host removes and returns
    // consumed mass; no reserve or repair is invented by this controller.
    if(host.salvage&&r.budget<r.required-r.spent){const candidates=host.nearby?Array.from(host.nearby(s.x,s.y,140)||[]):world().wrecks||[];for(const wreck of candidates){if(!wreck.isWreck||wreck.alive===false||distance(s,wreck)>140||blocked(a,wreck,s,wreck))continue;const request=Math.min(.25*step,Math.max(0,r.required-r.spent-r.budget)),got=host.salvage(wreck,request,s);if(finite(got,0,request+1e-8)){r.budget+=got;state.counters.salvaged+=got;}break;}}
    const n=Math.min(r.budget,Math.max(0,r.required-r.spent),INFECTION_RATE*step);r.budget=Math.max(0,r.budget-n);r.spent=Math.min(r.required,r.spent+n);state.counters.spent+=n;if(n>0||r.spent>=r.required-1e-8)r.elapsed=Math.min(LIFETIME,r.elapsed+step);
    const controls=b.systems?.bridge??b.componentState?.output?.bridge??1,disabled=controls<.25||hullFraction(b)<.35;
    if(r.spent>=r.required-1e-8&&r.elapsed>=MIN_CONVERSION_TIME&&disabled&&!scrammed(b)&&host.convert?.(b,s.team,s)){state.counters.converted++;converted.add(key(b.id,gen(b)));effect('sporehost-conversion',s,point(b,active.cell),{radius:b.r||10,targetId:b.id,ownershipTeam:s.team});return false;}return true;
   });
  }
  function remapBody(parent,fragment,cellMap){if(!parent||!fragment||!cellMap)return;const mapping=typeof cellMap.entries==='function'&&typeof cellMap.get==='function'?new Map(cellMap.entries()):new Map(Object.entries(cellMap).map(([a,b])=>[Number(a),b]));for(const list of [state.residues,state.tendons])for(const r of list)if(r.bodyId===parent.id&&r.bodyGen===gen(parent)&&r.bodyKind===bkind(parent)&&mapping.has(r.cell)){r.bodyId=fragment.id;r.bodyGen=gen(fragment);r.bodyKind=bkind(fragment);r.cell=mapping.get(r.cell);}for(const colony of state.colonies)if(colony.bodyId===parent.id&&colony.bodyGen===gen(parent))colony.anchors=colony.anchors.filter(a=>!mapping.has(a.cell));state.colonies=state.colonies.filter(c=>c.anchors.length>0);}
  function transferFragment(parent,fragment,indices,origin){const v=hull(parent),f=hull(fragment);if(!v||!f)return;const map=new Map(),plane=v.plane||v.nx*v.ny,fplane=f.plane||f.nx*f.ny;for(const i of indices){const z=Math.floor(i/plane),p=i-z*plane,y=Math.floor(p/v.nx),x=p-y*v.nx;map.set(i,x-origin.xmin+(y-origin.ymin)*f.nx+(z-origin.zmin)*fplane);}remapBody(parent,fragment,map);}
  function damageAnchors(b,cell,amount){for(const r of state.tendons)if(r.bodyId===b.id&&r.bodyGen===gen(b)&&r.bodyKind===bkind(b)&&r.cell===cell)r.health=Math.max(0,r.health-Math.max(0,amount)*.03);}
  function renderData(){if(!state.colonies.length&&!state.residues.length&&!state.tendons.length)return{colonies:[],residues:[],tendons:[]};refresh();const colonies=[],residues=[],tendons=[];for(const r of state.colonies){const b=body(r),a=r.anchors.map(c=>point(b,c.cell)).filter(Boolean);if(a.length)colonies.push({id:r.id,bodyId:r.bodyId,ownerId:r.ownerId,points:a,progress:Math.min(r.spent/r.required,r.elapsed/MIN_CONVERSION_TIME),budget:r.budget,required:r.required,spent:r.spent});}for(const r of state.residues){const p=point(body(r),r.cell);if(p)residues.push({id:r.id,...p,remaining:r.remaining});}for(const r of state.tendons){const s=owner(r),p=point(body(r),r.cell);if(s&&p)tendons.push({id:r.id,points:[pose(s,r.mountPart),p],health:r.health,budget:r.budget});}return{colonies,residues,tendons};}
  function status(selected){
   const local=r=>!!selected&&(r.ownerId===selected.id&&r.ownerGen===gen(selected)&&!selected.isWreck||r.bodyId===selected.id&&r.bodyGen===gen(selected)&&r.bodyKind===bkind(selected));
   const relatedBody=r=>r.bodyId===selected?.id&&r.bodyGen===gen(selected)&&r.bodyKind===bkind(selected)?selected:body(r);
   const colonies=state.colonies.filter(local).map(r=>({ownerId:r.ownerId,bodyId:r.bodyId,progress:Math.max(0,Math.min(1,r.spent/r.required,r.elapsed/MIN_CONVERSION_TIME)),budget:r.budget,required:r.required,spent:r.spent,anchors:r.anchors.reduce((n,a)=>n+Number(!!point(relatedBody(r),a.cell)),0)}));
   const residues=state.residues.filter(local).map(r=>({id:r.id,ownerId:r.ownerId,bodyId:r.bodyId,cell:r.cell,remaining:r.remaining,duration:r.duration}));
   const tendons=state.tendons.filter(local).map(r=>({id:r.id,ownerId:r.ownerId,bodyId:r.bodyId,cell:r.cell,budget:r.budget,health:r.health,expires:r.expires}));
   return{colonies,residues,tendons};
  }
  function restore(input){state=validate(input);bodies.clear();}
  function clear(){state=empty();bodies.clear();}
  return Object.freeze({update,onHit,onProjectileHit:(round,contact)=>onHit({...contact,round}),snapshot:()=>clone(state),capture:()=>clone(state),validate,restore,clear,renderData,status,remapBody,transferFragment,damageAnchors,diagnostic:()=>({...state.counters,colonies:state.colonies.length,residues:state.residues.length,tendons:state.tendons.length,version:VERSION})});
 }
 function freeze(v){if(v&&typeof v==='object'){for(const child of Object.values(v))freeze(child);Object.freeze(v);}return v;}
 return freeze({VERSION,classes,faction,profile,doctrine,specs,weapons,assemblies,preset,initMount,validateMount,updateMount,nativeScale,definition,goal,create,validate,MIN_CONVERSION_TIME,INFECTION_RATE});
});
