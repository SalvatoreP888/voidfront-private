'use strict';
// Real component nozzles and the actual launch function: presentation changes
// cannot change physical rounds, RNG, saved actors or archived render commands.
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const C=require('../modular/js/10-component-core.js'),A=require('../modular/js/07-v2-assets.js'),V=require('../modular/js/21-combat-presentation.js');
const main=fs.readFileSync(path.join(__dirname,'../modular/js/03-main.js'),'utf8');
let checks=0;const check=(name,fn)=>{fn();checks++;console.log('PASS '+name);};
function canvas(){
 const rows=[],stack=[],state={globalAlpha:1,globalCompositeOperation:'source-over',lineWidth:1};
 const g=new Proxy({save(){stack.push({...state});rows.push(['save']);},restore(){assert(stack.length);Object.assign(state,stack.pop());rows.push(['restore']);}},{
  set(_target,key,value){if(typeof value==='number')assert(Number.isFinite(value));state[key]=value;rows.push([key,value]);return true;},
  get(target,key){if(key in target)return target[key];if(key in state)return state[key];return(...args)=>{assert(args.every(value=>typeof value!=='number'||Number.isFinite(value)));rows.push([key,...args]);};}
 });return{g,rows,balanced(){assert.equal(stack.length,0);assert.equal(state.globalAlpha,1);assert.equal(state.globalCompositeOperation,'source-over');}};
}
function fixture(radius=5.5){
 const model=C.compile(C.preset('aegis','fighter',A),{radius}),health=model.blueprint.parts.map(()=>1),output=C.outputs(model.blueprint,health);
 const s={id:22,type:'fighter',r:model.boundingRadius,angle:.2,vx:110,vy:27,model,componentState:{health,output}},drive=C.propulsion(model,health,{mass:1,acceleration:3,turn:.5});
 C.solvePropulsion(drive,drive.forceScale,0,0,1);V.rememberDrive(s,drive);return{s,drive,health,output};
}
function paint(s,{compact=true,scale=5,reducedMotion=false,reducedFlash=false,time=1}={}){const c=canvas();assert.equal(V.engine(c.g,s,scale,time,C,compact,reducedMotion,reducedFlash),true);c.balanced();return c.rows;}
function traces(rows){return rows.filter(row=>row[0]==='quadraticCurveTo');}
check('Archived fighter drive drawing commands remain exact without the compact rule',()=>{
 const f=fixture(),rows=paint(f.s,{compact:false});
 // Frozen VF061 command digest, captured before compact fighter art was added.
 assert.equal(crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex'),'ca80d8cd2c31e9d4c4b0523b0d1b012f4d146b3d3387f6481bd2a1171913343a');
 assert.equal(traces(rows).length,0);
});
check('Motion traces follow real installed main thrusters and leave actor and RNG state unchanged',()=>{
 const f=fixture(),before=JSON.stringify(f.s),old=Math.random;Math.random=()=>{throw Error('Fighter art may not consume RNG');};Object.freeze(f.s);
 try{const rows=paint(f.s),mainCount=f.drive.axes.filter((axis,i)=>f.s.model.blueprint.parts[axis.part].kind==='thruster'&&Math.abs(f.drive.throttles[i])>=.025).length;assert(traces(rows).length>0);assert(traces(rows).length<=mainCount);assert.equal(JSON.stringify(f.s),before);assert.equal(V.eventCount(),0);}finally{Math.random=old;}
});
check('Traces bend with the real velocity without changing nozzles or physical hull geometry',()=>{
 const f=fixture(),first=paint(f.s),positions=first.filter(row=>row[0]==='translate'),model=JSON.stringify(f.s.model);f.s.vy=-70;const second=paint(f.s);
 assert.notDeepEqual(traces(first),traces(second));assert.deepEqual(positions,second.filter(row=>row[0]==='translate'));assert.equal(JSON.stringify(f.s.model),model);
});
check('Fast motion retains radius-bounded traces instead of building an unbounded trail',()=>{
 const f=fixture();f.s.vx=1e12;f.s.vy=-1e12;for(const row of traces(paint(f.s))){assert(Math.abs(row[3]-row[1])<=f.s.r*1.8+1e-12);assert(Math.abs(row[4])<=f.s.r*.85+1e-12);}
});
check('Reduced motion and reduced flashes each retain ordinary exhaust without added traces',()=>{
 const f=fixture(),ordinary=paint(f.s,{compact:false});for(const prefs of [{reducedMotion:true},{reducedFlash:true}])assert.deepEqual(paint(f.s,prefs),ordinary);
});
check('Distant fighters and stationary hulls skip extra wake work',()=>{
 const f=fixture();assert.equal(traces(paint(f.s,{scale:.3})).length,0);f.s.vx=f.s.vy=0;assert.equal(traces(paint(f.s)).length,0);
});
check('Power failure, destroyed engines and disabled art keep exhaust dark',()=>{
 const f=fixture();f.s.componentState.output={...f.output,power:0};assert.equal(paint(f.s).length,0);f.s.componentState.output=f.output;for(const axis of f.drive.axes)f.health[axis.part]=0;assert.equal(traces(paint(f.s)).length,0);
 V.enabled=false;try{const c=canvas();assert.equal(V.engine(c.g,f.s,5,1,C,true),false);assert.equal(c.rows.length,0);}finally{V.enabled=true;}
});
check('Compact exhaust is fighter-specific and does not alter bomber or capital draw commands',()=>{
 const f=fixture();for(const type of ['bomber','frigate','carrier']){f.s.type=type;assert.deepEqual(paint(f.s),paint(f.s,{compact:false}));}
});
function launch(compact,type='fighter'){
 const start=main.indexOf('function fire(s,target){'),end=main.indexOf('\nfunction ',start+1);assert(start>=0&&end>start);const source=main.slice(start,end);
 const shots=[],rounds=[],s={id:1,type,r:4,gun:0,angle:0,turret:0,x:0,y:0,vx:2,vy:-1,team:0,factionKey:'aegis',d:{shot:560,damage:16,range:620},systems:{turrets:[1,1,1]},model:{guns:[{n:1,x:0,y:0}]}},target={id:2,x:100,y:0,vx:0,vy:0,r:4,team:1};let calls=0;
 const weapon={kind:'rail',speed:1,damage:1,pellets:1,spread:.01,color:'#abc'},ctx={Math,sciFiEnabled:false,SciFi:require('../modular/js/33-sci-fi-fleets.js'),compactFighters:compact,gameEdition:'v3',hasComponentShips:false,isAncient:()=>false,Expansion:{factions:{}},sim:1,labMode:false,combatRange:false,catastropheEnabled:false,armamentFor:()=>weapon,shellSpeed:()=>560,aimVector:()=>({angle:0,time:.1}),angdiff:()=>0,lineBlocked:()=>false,tactical:{near:()=>[]},MAX_R:300,WEAPONS:{aegis:weapon},projectileLaunchFrame:()=>null,rand:(a,b)=>{calls++;return(a+b)/2;},pooledRound:p=>p,rounds,initRound(){},recordProjectileRecoil(){},applyProjectileRecoil:()=>true,flash(){},audioGun(){},Visual:{shot(...args){shots.push(args);}}};
 vm.createContext(ctx);ctx.fighterBlastersEnabled=false;vm.runInContext(main.match(/^function blasterFighter.*$/m)[0]+'\n'+source,ctx);assert.equal(ctx.fire(s,target),true);return{shots,rounds,s,calls};
}
check('Compact fighter muzzle art scales with its radius while live rounds, launch RNG and gun state remain exact',()=>{
 const ordinary=launch(false),compact=launch(true);assert.equal(ordinary.shots[0][3],4);assert.equal(compact.shots[0][3],compact.s.r*.55);assert(compact.shots[0][3]<ordinary.shots[0][3]);assert.equal(JSON.stringify(compact.rounds),JSON.stringify(ordinary.rounds));assert.equal(compact.calls,ordinary.calls);assert.equal(JSON.stringify(compact.s),JSON.stringify(ordinary.s));
 const bomber=launch(true,'bomber');assert.equal(bomber.shots[0][3],4);
});
console.log(JSON.stringify({ok:true,checks}));
