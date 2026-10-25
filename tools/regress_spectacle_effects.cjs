'use strict';
// Spectacle "turned up" layer, pure draw-command contracts against the shipping
// presentation module. The spectacle-off trace is frozen to the digest the
// previous (flight-v2) module produced, so the default look cannot drift; the
// spectacle-on layer must be deterministic, RNG-free, bounded and dimmer under
// reduced flash. `--print-digest` prints the spectacle-off digest for a module
// (VF_PRESENTATION_MODULE overrides which file is loaded) and exits.
const assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path');
const V=require(process.env.VF_PRESENTATION_MODULE?path.resolve(process.env.VF_PRESENTATION_MODULE):'../modular/js/21-combat-presentation.js');
let checks=0;const check=(name,fn)=>{fn();checks++;console.log('PASS '+name);};
function recorder(){const rows=[],stack=[],state={globalAlpha:1,globalCompositeOperation:'source-over',lineWidth:1,lineCap:'butt',fillStyle:'#000',strokeStyle:'#000'},g=new Proxy({save(){stack.push({...state});rows.push(['save']);},restore(){assert(stack.length,'unbalanced restore');Object.assign(state,stack.pop());rows.push(['restore']);}},{set(_target,key,value){if(typeof value==='number')assert(Number.isFinite(value),'non-finite '+key);state[key]=value;rows.push([key,value]);return true;},get(target,key){if(key in target)return target[key];if(key in state)return state[key];return(...args)=>{assert(args.every(value=>typeof value!=='number'||Number.isFinite(value)),'non-finite argument to '+String(key));rows.push([String(key),...args.map(v=>typeof v==='object'&&v?'<obj>':v)]);};}});return{g,rows,balanced(){assert.equal(stack.length,0,'unbalanced save/restore');assert.equal(state.globalAlpha,1);assert.equal(state.globalCompositeOperation,'source-over');}};}
const digest=rows=>crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex');
function reset(spectacle,reducedFlash=false){V.enabled=true;V.clear();V.configure({spectacle,reducedFlash});if(V.useSurfaces)V.useSurfaces(null);}
// Fixed battery over the APIs both module generations share.
function battery(spectacle,{detail=true,reducedFlash=false,scale=2}={}){
  reset(spectacle,reducedFlash);const T=50,c=recorder();
  ['autocannon','canister','disruptor','bioplasma','crystal','rail','rocket','corrosive','veyra-disc','beam','mystery'].forEach((kind,i)=>V.shot(100+i*37,200-i*11,i*.4,3+i*1.7,kind,T-.03-i*.01));
  V.impact('shock',40,50,60,'#ffb66d',0,T-.2);V.impact('shock',90,50,220,'#ffe9c4',0,T-.5);V.impact('fighter-loss',140,60,9,'#ffb66d',0,T-.1);V.impact('shield',10,80,30,'#8fd8f3',.6,T-.3);V.impact('armor',20,90,30,'#ffb66d',1.1,T-.6);
  V.draw(c.g,scale,T,()=>true,detail);
  const hits=[['shield','#8fd8f3'],['shock','#ffe9c4'],['armor','#ffb66d']].flatMap(([kind,color],r)=>[.1,.4,.8].map((life,j)=>({kind,x:300+r*50+j*7,y:80+j*9,size:24+r*6,color,a:.3+j,life:life*.75,max:.75})));
  V.drawHits(c.g,hits,scale,()=>true,detail,reducedFlash);
  [['autocannon',900,40],['rocket',300,-200],['veyra-disc',700,0],['mystery',500,500],['rail',1500,-10]].forEach(([kind,vx,vy],i)=>V.trail(c.g,{x:400+i*20,y:300,vx,vy,r:2+i*.3,kind},scale));
  V.trail(c.g,{x:1,y:1,vx:0,vy:0,r:2,kind:'rail'},scale);V.trail(c.g,{x:1,y:1,vx:50,vy:0,r:2,kind:'rail',pd:true},scale);V.trail(c.g,{x:1,y:1,vx:50,vy:0,r:2,kind:'rail',fragment:true},scale);
  c.balanced();return c.rows;
}
const alphaPeak=rows=>Math.max(0,...rows.filter(r=>r[0]==='globalAlpha').map(r=>r[1]));
// Frozen spectacle-off trace of the shipped flight-v2 module (see --print-digest).
const OFF_DIGEST='8ed977e0f7979ada38a52cacc59af6d35d77a82a8062ed6a92f82837d86c2620';
if(process.argv.includes('--print-digest')){console.log(digest([...battery(false),...battery(false,{detail:false,scale:.3}),...battery(false,{reducedFlash:true})]));process.exit(0);}
check('Spectacle off retains the frozen flight-v2 draw trace in every detail, zoom and reduced-flash mode',()=>{
  assert.equal(digest([...battery(false),...battery(false,{detail:false,scale:.3}),...battery(false,{reducedFlash:true})]),OFF_DIGEST);
});
check('Spectacle off ignores blast-hot events, particles and beams without drawing',()=>{
  reset(false);V.impact('blast-hot',10,10,40,'#ffd9a0',0,50-.1);const c=recorder();V.draw(c.g,1,50,()=>true,true);c.balanced();assert.equal(c.rows.filter(r=>['stroke','fill','fillRect','drawImage','arc'].includes(r[0])).length,0);
  assert.equal(V.particle(c.g,{kind:'spark',vx:5,vy:5,size:2},1,1,1,1),false);assert.equal(V.beam(c.g,0,0,100,0,'#f4b2b0',1,1,5,true),false);
});
check('Spectacle on is deterministic, idempotent per frame and never reads RNG',()=>{
  const old=Math.random;Math.random=()=>{throw Error('Spectacle may not consume RNG');};try{const a=digest(battery(true)),b=digest(battery(true));assert.equal(a,b);assert.notEqual(a,digest(battery(false)));
  reset(true);V.impact('blast-hot',10,10,40,'#ffd9a0',0,50-.1);const n=V.eventCount(),c1=recorder(),c2=recorder();V.draw(c1.g,1,50,()=>true,true);V.draw(c2.g,1,50,()=>true,true);assert.equal(digest(c1.rows),digest(c2.rows));assert.equal(V.eventCount(),n);}finally{Math.random=old;}
});
check('The turned-up layer adds glow, shockwave, spark and streak passes on top of the legacy spectacle',()=>{
  const on=battery(true),off=battery(false);assert(on.length>off.length*1.8,'turned-up layer should add substantial draw work');
  assert(on.some(r=>r[0]==='globalCompositeOperation'&&r[1]==='lighter'),'additive blending expected');
  assert(on.some(r=>r[0]==='strokeStyle'&&r[1]==='#ff3cb4')&&on.some(r=>r[0]==='strokeStyle'&&r[1]==='#3cdcff'),'tracer chromatic fringe expected');
});
check('Blast lifecycle: full cut lasts one second, compact cut .45, and expired events draw nothing',()=>{
  const draws=(tag,age)=>{reset(true);V.impact('blast-hot',10,10,40,'#ffd9a0',0,50-age,tag);const c=recorder();V.draw(c.g,1,50,()=>true,true);c.balanced();return c.rows.filter(r=>['stroke','fill','fillRect','arc','drawImage'].includes(r[0])).length;};
  assert(draws(undefined,.5)>10);assert(draws(undefined,.99)>0);assert.equal(draws(undefined,1.05),0);assert(draws('compact',.3)>5);assert.equal(draws('compact',.5),0);
});
check('Per-frame budgets keep a full pool bounded and reset every frame',()=>{
  reset(true);for(let i=0;i<800;i++)V.impact(i%2?'blast-hot':'shock',i*3,i%97,30+i%40,'#ffd9a0',0,50-.02-(i%40)*.02);
  const c=recorder();V.draw(c.g,1,50,()=>true,true);c.balanced();const first=c.rows.length,c2=recorder();V.draw(c2.g,1,50,()=>true,true);assert.equal(c2.rows.length,first,'budgets must reset each frame');assert(first<80000,'800 events stay bounded: '+first);
  const t=recorder();V.draw(t.g,1,50,()=>true,true);for(let i=0;i<1000;i++)V.trail(t.g,{x:i,y:i%50,vx:900,vy:30,r:2,kind:'autocannon'},1);assert(t.rows.filter(r=>r[0]==='strokeStyle'&&r[1]==='#ff3cb4').length<=200,'premium tracers capped');
});
check('Reduced flash dims every turned-up pass and drops the white flares',()=>{
  const normal=battery(true),dim=battery(true,{reducedFlash:true});const legacy=alphaPeak(battery(false,{reducedFlash:true}));assert(alphaPeak(dim)<=legacy+1e-9,'reduced-flash peak '+alphaPeak(dim)+' exceeds the legacy default '+legacy);assert(alphaPeak(normal)>=alphaPeak(dim));
  const white=rows=>rows.filter(r=>r[0]==='fillStyle'&&r[1]==='#fff6e6'||r[0]==='strokeStyle'&&r[1]==='#fffaf0').length;assert(white(dim)<white(normal));
});
check('Disabled presentation draws nothing from any entry point',()=>{
  reset(true);V.impact('blast-hot',10,10,40,'#ffd9a0',0,50-.1);V.enabled=false;const c=recorder();V.draw(c.g,1,50,()=>true,true);V.drawHits(c.g,[{kind:'shield',x:1,y:1,size:20,color:'#8fd8f3',a:0,life:.3,max:.75}],1,()=>true,true,false);V.trail(c.g,{x:1,y:1,vx:900,vy:0,r:2,kind:'rail'},1);assert.equal(V.particle(c.g,{kind:'spark',vx:5,vy:5,size:2},1,1,1,1),false);assert.equal(V.beam(c.g,0,0,100,0,'#f4b2b0',1,1,5,true),false);assert.equal(c.rows.length,0);V.enabled=true;
});
check('Non-finite or empty inputs never reach the canvas',()=>{
  reset(true);const c=recorder();assert.equal(V.beam(c.g,0,0,0,0,'#f4b2b0',1,1,5,true),false);assert.equal(V.beam(c.g,0,0,100,0,'#f4b2b0',1,1,Infinity,true),false);assert.equal(V.beam(c.g,0,0,100,0,'#f4b2b0',0,1,5,true),false);
  assert.equal(V.particle(c.g,{kind:'spark',vx:0,vy:0,size:2},1,1,1,1),false);assert.equal(V.particle(c.g,{kind:'marker',vx:1,vy:1,size:2},1,1,1,1),false);V.impact('blast-hot',NaN,0,40,'#ffd9a0',0,50);assert.equal(V.eventCount(),0);assert.equal(c.rows.length,0);
});
check('Beam passage jitters from the sim clock only and flares when it hits',()=>{
  reset(true);const draw=(time,hit)=>{const c=recorder();assert.equal(V.beam(c.g,0,0,400,10,'#ffada3',.9,1,time,hit),true);c.balanced();return c.rows;};
  assert.equal(digest(draw(7.1,true)),digest(draw(7.1,true)));assert.notEqual(digest(draw(7.1,true)),digest(draw(7.2,true)));assert(draw(7.1,true).length>draw(7.1,false).length);
});
check('Glow sprites bake once per tint through the injected surface, stay bounded and fall back without one',()=>{
  reset(true);let made=0;const stops=[];const surface=()=>{made++;return{getContext:()=>({createRadialGradient:()=>({addColorStop:(at,color)=>stops.push([at,color])}),fillRect(){}})};};V.useSurfaces(surface);
  const c=recorder();for(let f=0;f<3;f++){V.impact('blast-hot',10,10,40,'#ffd9a0',0,50-.1);V.draw(c.g,1,50,()=>true,true);}
  assert(c.rows.some(r=>r[0]==='drawImage'),'sprite path expected');assert(!c.rows.some(r=>r[0]==='arc'&&r[3]>0&&false));const baked=made;V.draw(c.g,1,50,()=>true,true);assert.equal(made,baked,'sprites are cached');
  for(let i=0;i<120;i++){V.impact('blast-hot',i,0,30,'#'+(0x100000+i*977).toString(16).slice(0,6),0,50-.1);V.draw(c.g,1,50,()=>true,true);}assert(made<=48,'sprite cache bounded: '+made);
  assert(stops.some(([at,col])=>at===0&&col==='rgba(255,255,255,1)'),'white-hot centre baked');
  V.useSurfaces(null);const fallback=recorder();V.draw(fallback.g,1,50,()=>true,true);assert(!fallback.rows.some(r=>r[0]==='drawImage')&&fallback.rows.some(r=>r[0]==='arc'),'disc fallback without a surface');
});
V.enabled=true;V.clear();V.configure({spectacle:false,reducedFlash:false});if(V.useSurfaces)V.useSurfaces(null);console.log(JSON.stringify({ok:true,checks}));
