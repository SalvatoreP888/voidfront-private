/* Physical scale contracts run against the shipped component/compiler and
 * main mass, mount, voxel-ray, and saved-rule validation functions. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../modular/js/10-component-core.js'),A=require('../modular/js/07-v2-assets.js'),Combat=require('../modular/js/13-combat-refinement.js');
const source=fs.readFileSync(require.resolve('../modular/js/03-main.js'),'utf8');
function shipped(name){const start=source.indexOf('\nfunction '+name+'(')+1;assert.ok(start>0,name+' exists');const next=source.indexOf('\nfunction ',start+1),exportAt=source.indexOf('\nroot.__v2=',start+1),end=Math.min(...[next,exportAt].filter(v=>v>=0));return source.slice(start,end);}
const context={Components:C,Combat,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),hullData:s=>s.vox||s.model,compactFighters:true,gameEdition:'v3',
 VFSaveCodec:{decode:input=>input},factionDefinition:()=>true,validateStudioScene:()=>true,
 V2Assets:A,V2Core:{decodeTyped:()=>{throw Error('No typed arrays expected in empty saved-rule fixture.');}},Destruction:{VERSION:'catastrophe-v1'},Expansion:{VERSION:'exotic-v1'},
 Visual:{VERSION:'flight-v2'},Pacing:{VERSION:'heavy-v1'},Frontline:{VERSION:'frontline-v1',DOCTRINE_VERSION:'doctrine-v1'},
 Teamwork:{VERSION:'teamwork-v1'},DamagePresentation:{VERSION:'damage-v1'},SYSTEMS:[],DEF:{},
 terranOptions:{},escalationOptions:{},fighterBalance:{},biterOptions:{}};
require('./legacy_presentation_fixture.cjs')(context);vm.createContext(context);
for(const name of ['hullWorld','componentMountPose','fighterMuzzle','rayHull','physicalFloor','updateMassProperties','v2ValidateRules','v2ValidateBattleBody'])vm.runInContext(shipped(name),context);
let checks=0;function check(name,fn){try{fn();checks++;}catch(e){e.message=name+': '+e.message;throw e;}}
function close(a,b,label){assert.ok(Math.abs(a-b)<1e-9*Math.max(1,Math.abs(a),Math.abs(b)),label+': '+a+' vs '+b);}
const scale=Combat.COMPACT_FIGHTER_SCALE,area=scale*scale,base=Object.freeze({r:5.5,mass:.72,hp:72,v:93.6,a:53.2,turn:3.315,damage:16});
const compact=Combat.compactDefinition(base,'fighter',true),metrics=[];
check('legacy fighters and other ship classes retain exact definition identity',()=>{
 assert.equal(Combat.compactDefinition(base,'fighter',false),base);assert.equal(Combat.compactDefinition(base,'bomber',true),base);assert.equal(Combat.compactDefinition(base,'frigate',true),base);
 assert.equal(Combat.compactDefinition(base,'fighter',true),compact);assert.deepEqual(base,{r:5.5,mass:.72,hp:72,v:93.6,a:53.2,turn:3.315,damage:16});
});
check('only physical radius and mass change',()=>{assert.deepEqual(compact,{...base,r:3.0250000000000004,mass:.72*scale*scale});});
for(const[f,design]of Object.entries(A.designs))if(design.allowed.includes('fighter')){
 const bp=C.refit(C.preset(f,'fighter',A)),old=C.compile(bp,{radius:base.r}),small=C.compile(bp,{radius:compact.r});
 const actor=(model,d)=>({type:'fighter',model,d,r:Math.max(d.r,model.boundingRadius),x:100,y:70,angle:.37,alive:true});
 const o=actor(old,base),n=actor(small,compact);context.updateMassProperties(o);context.updateMassProperties(n);
 metrics.push({faction:f,oldRadius:o.r,newRadius:n.r,oldHullRadius:old.boundingRadius,newHullRadius:small.boundingRadius});
 check(f+' physical grid keeps every part, support, health and material',()=>{
  for(const key of ['mat','hp','role','top','partAt','componentDensity','partRoles','roles'])assert.deepEqual(small[key],old[key]);
  assert.equal(small.count,old.count);assert.equal(small.totalHP,old.totalHP);assert.deepEqual(small.blueprint,old.blueprint);
 });
 check(f+' physical radius, cells, COM and inertia shrink together',()=>{
  close(n.r/o.r,scale,'collision radius');close(small.cs/old.cs,scale,'cell scale');close(small.boundingRadius/old.boundingRadius,scale,'hull extent');
  close(n.bodyMass/o.bodyMass,area,'body mass');close(n.comX,o.comX*scale,'COM x');close(n.comY,o.comY*scale,'COM y');close(n.bodyInertia/o.bodyInertia,area*area,'polar inertia');
 });
 check(f+' real gun and component mount positions follow the physical hull',()=>{
  const om=context.fighterMuzzle(o),nm=context.fighterMuzzle(n);close(nm.x-n.x,(om.x-o.x)*scale,'gun x');close(nm.y-n.y,(om.y-o.y)*scale,'gun y');
  for(const p of bp.parts){const a=context.componentMountPose(o,p),b=context.componentMountPose(n,p);close(b.x-n.x,(a.x-o.x)*scale,'mount x');close(b.y-n.y,(a.y-o.y)*scale,'mount y');}
 });
 check(f+' voxel rays hit corresponding scaled physical material',()=>{
  const p=old.top.findIndex(z=>z>=0),x=p%old.nx+.5,y=Math.floor(p/old.nx)+.5;
  const a=context.hullWorld(o,x,y),b=context.hullWorld(n,x,y),oh=context.rayHull(o,a.x,a.y,a.x+.001,a.y),nh=context.rayHull(n,b.x,b.y,b.x+.001,b.y);
  assert.ok(oh&&nh);assert.equal(nh.i,oh.i);assert.equal(nh.x,oh.x);assert.equal(nh.y,oh.y);
 });
 check(f+' old exterior material becomes empty after genuine hull reduction',()=>{
  let p=-1,r=0;for(let i=0;i<old.top.length;i++)if(old.top[i]>=0){const rr=Math.hypot((i%old.nx+.5-old.nx/2)*old.cs,(Math.floor(i/old.nx)+.5-old.ny/2)*old.cs);if(rr>r){r=rr;p=i;}}
  assert.ok(r>small.boundingRadius);const point=context.hullWorld(o,p%old.nx+.5,Math.floor(p/old.nx)+.5);
  assert.ok(context.rayHull(o,point.x,point.y,point.x+.001,point.y));assert.equal(context.rayHull(n,point.x,point.y,point.x+.001,point.y),null);
 });
 check(f+' engine allocation preserves deliberate acceleration and angular response',()=>{
  const health=bp.parts.map(()=>1),opts=s=>({mass:s.d.mass,acceleration:s.d.a,turn:s.d.turn,cx:s.comX,cy:s.comY});
  const od=C.propulsion(old,health,opts(o)),nd=C.propulsion(small,health,opts(n));close(nd.forceScale/od.forceScale,area,'force budget');close(nd.torqueScale/od.torqueScale,area*area,'torque budget');
  const of=C.solvePropulsion(od,od.forceScale*.4,od.forceScale*.15,od.torqueScale*.1),nf=C.solvePropulsion(nd,nd.forceScale*.4,nd.forceScale*.15,nd.torqueScale*.1);
  close(nf.x/n.bodyMass,of.x/o.bodyMass,'forward acceleration');close(nf.y/n.bodyMass,of.y/o.bodyMass,'lateral acceleration');close(nf.torque/n.bodyInertia,of.torque/o.bodyInertia,'angular acceleration');
 });
}
check('player-authored fighter blueprints use the same physical scale',()=>{
 const stock=C.refit(C.preset('aegis','fighter',A)),custom=C.normalize({...stock,name:'Custom compact strike craft',width:stock.width+8,height:stock.height+6,parts:stock.parts.map(p=>({...p,x:p.x+3,y:p.y+2}))});
 assert.ok(C.analyze(custom).valid);const a=C.compile(custom,{radius:base.r}),b=C.compile(custom,{radius:compact.r});close(b.boundingRadius/a.boundingRadius,scale,'custom extent');assert.deepEqual(b.mat,a.mat);
});
const rules=()=>({format:1,pilots:'tactical',factionTactics:true,travel:'deliberate',art:'components',components:true,terran:{},escalation:{},wing:{},biters:{}});
const doc=(marker)=>({globals:{factionChoice:{0:'aegis',1:'machine'},extras:{v2:{edition:'v3',assets:A.VERSION,...(marker?{compactFighters:marker}:{})},player:{rules:{...rules(),...(marker?{compactFighters:marker}:{})}}}},savedAt:{tick:0},ships:[],sites:[],rounds:[]});
check('legacy saved rules remain valid with no compact marker',()=>{const d=doc();assert.equal(context.v2ValidateBattleBody(d),d);assert.equal(context.compactFighters,true);});
check('new saved rules accept the supported agreed compact marker',()=>{const d=doc(Combat.COMPACT_FIGHTERS_VERSION);assert.equal(context.v2ValidateBattleBody(d),d);assert.equal(context.compactFighters,true);});
check('unknown saved scale versions are rejected before changing active rules',()=>{assert.throws(()=>context.v2ValidateBattleBody(doc('compact-fighters-v99')),/unavailable/);assert.equal(context.compactFighters,true);});
check('disagreeing saved compact markers are rejected before changing active rules',()=>{const d=doc(Combat.COMPACT_FIGHTERS_VERSION);delete d.globals.extras.player.rules.compactFighters;assert.throws(()=>context.v2ValidateBattleBody(d),/disagree/);assert.equal(context.compactFighters,true);});
check('compact geometry cannot be applied to non-component saved fleets',()=>{const d=doc(Combat.COMPACT_FIGHTERS_VERSION);d.globals.extras.player.rules.components=false;assert.throws(()=>context.v2ValidateBattleBody(d),/component fleet/);});
check('committed fighter passes require finite persisted geometry before import',()=>{
 for(const phase of ['Attack run','Break'])for(const key of ['phaseUntil','anchorX','anchorY','bearing']){
  const d=doc(Combat.COMPACT_FIGHTERS_VERSION),pilot={phase,phaseUntil:4,anchorX:100,anchorY:90,bearing:.5};delete pilot[key];
  d.ships.push({type:'fighter',pilot});d.templates={};assert.throws(()=>context.v2ValidateBattleBody(d),/fighter pass state/);assert.equal(context.compactFighters,true);
 }
});
check('malformed compact setup rules are rejected',()=>{assert.throws(()=>context.v2ValidateRules({...rules(),compactFighters:true}),/unavailable/);assert.throws(()=>context.v2ValidateRules({...rules(),components:false,compactFighters:Combat.COMPACT_FIGHTERS_VERSION}),/component ships/);});
console.log(JSON.stringify({ok:true,checks,factions:metrics.length,version:Combat.COMPACT_FIGHTERS_VERSION,scale,metrics},null,2));
