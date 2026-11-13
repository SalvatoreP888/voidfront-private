'use strict';
// Execute shipping emission and both shipping ordnance dispatchers. A contact
// record may be rendered once, and markerless drawing retains its VF061 trace.
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const V=require('../modular/js/21-combat-presentation.js'),source=fs.readFileSync(path.join(__dirname,'../modular/js/03-main.js'),'utf8');
let checks=0;const check=(name,fn)=>{fn();checks++;console.log('PASS '+name);};
function extract(text,name){
 const start=text.indexOf('function '+name+'(');assert(start>=0,'Missing shipping function '+name);let depth=0,quote=null,line=false,block=false;
 for(let i=text.indexOf('{',start);i<text.length;i++){const ch=text[i],next=text[i+1];if(line){if(ch==='\n')line=false;continue;}if(block){if(ch==='*'&&next==='/'){block=false;i++;}continue;}if(quote){if(ch==='\\')i++;else if(ch===quote)quote=null;continue;}if(ch==='/'&&next==='/'){line=true;i++;continue;}if(ch==='/'&&next==='*'){block=true;i++;continue;}if(ch==='\''||ch==='"'||ch==='`'){quote=ch;continue;}if(ch==='{')depth++;else if(ch==='}'&&--depth===0)return text.slice(start,i+1);}
 throw Error('Unterminated function '+name);
}
function recorder(){const rows=[],stack=[],state={globalAlpha:1,globalCompositeOperation:'source-over',lineWidth:1,lineCap:'butt'},g=new Proxy({save(){stack.push({...state});rows.push(['save']);},restore(){assert(stack.length);Object.assign(state,stack.pop());rows.push(['restore']);}},{set(_target,key,value){if(typeof value==='number')assert(Number.isFinite(value));state[key]=value;rows.push([key,value]);return true;},get(target,key){if(key in target)return target[key];if(key in state)return state[key];if(key==='rectDirect'||key==='blitSpriteDirect')return undefined;return(...args)=>{assert(args.every(value=>typeof value!=='number'||Number.isFinite(value)));rows.push([key,...args]);};}});return{g,rows,balanced(){assert.equal(stack.length,0);assert.equal(state.globalAlpha,1);assert.equal(state.globalCompositeOperation,'source-over');}};}
function fixture(effects=true,instanced=false,text=source){
 V.enabled=effects;V.clear();const c=recorder(),ctx={Math,Visual:V,rigidEnabled:false,livingRoundViews:new WeakMap(),combatPresentation:effects,sciFiEnabled:false,catastropheEnabled:false,exoticsEnabled:false,hasComponentShips:false,sim:10,quality:true,catastrophePrefs:{reducedFlash:false},hitEffects:[],rounds:[],TAU:Math.PI*2,HEAVY_KINDS:new Set(),ctx:c.g,visible:()=>true,extentVisible:()=>true,vfInstancing:{enabled:instanced,mode:'all',stats:{projectiles:0,fallbacks:0,saveAvoided:0}}};
 ctx.projectileViews=null;ctx.renderRounds=()=>ctx.rounds;
 for(const name of ['drawInterceptorWeapons','drawTerranBeams','drawEscalationBeams','drawAncientBeams','drawGodArsenal'])ctx[name]=()=>{};
 for(const name of ['drawSaucerRound','drawBiter','drawRamDrone','drawSeeker','drawEscalationRound','drawAncientProjectile'])ctx[name]=()=>false;
 require('./legacy_presentation_fixture.cjs')(ctx);vm.createContext(ctx);vm.runInContext(['livingRoundView','combatEffect','drawOrdnanceEffectsReference','drawOrdnance','drawOrdnanceReference','drawOrdnanceInstanced'].map(name=>extract(text,name)).join('\n'),ctx);return{ctx,c,emit(kind='shield'){ctx.combatEffect(kind,12,23,30,'#81c7e9',.4);},draw(){ctx.drawOrdnance(2);c.balanced();return c.rows;}};
}
check('A presented shield contact has one local arc and no second event-pool emission',()=>{
 const f=fixture();f.emit();assert.equal(V.eventCount(),0);assert.equal(f.ctx.hitEffects.length,1);const rows=f.draw(),arcs=rows.filter(row=>row[0]==='arc');assert.equal(arcs.length,1);assert(arcs[0][5]-arcs[0][4]<Math.PI);assert.equal(rows.filter(row=>row[0]==='stroke').length,1);
});
check('A shield collapse retains exactly one shock cue in each renderer route',()=>{
 for(const instanced of [false,true]){const f=fixture(true,instanced);f.emit('shock');const arcs=f.draw().filter(row=>row[0]==='arc');assert.equal(arcs.length,1);assert.equal(arcs[0][5]-arcs[0][4],Math.PI*2);assert.equal(V.eventCount(),0);}
});
check('Reference and instanced ordnance paint identical contact art',()=>{
 const a=fixture();for(const kind of ['shield','shock','armor'])a.emit(kind);const normal=a.draw();const b=fixture(true,true);for(const kind of ['shield','shock','armor'])b.emit(kind);assert.equal(JSON.stringify(b.draw()),JSON.stringify(normal));
});
check('The existing contact pool remains bounded with unchanged records and no RNG consumption',()=>{
 const a=fixture(),old=Math.random;Math.random=()=>{throw Error('Contact decoration may not consume RNG');};try{for(let i=0;i<1000;i++)a.ctx.combatEffect(i%2?'shield':'armor',i,23,30,'#81c7e9',.4);assert.equal(a.ctx.hitEffects.length,240);assert.equal(V.eventCount(),0);const before=JSON.stringify(a.ctx.hitEffects);a.draw();assert.equal(JSON.stringify(a.ctx.hitEffects),before);
 const b=fixture(false);for(let i=0;i<1000;i++)b.ctx.combatEffect(i%2?'shield':'armor',i,23,30,'#81c7e9',.4);assert.equal(JSON.stringify(b.ctx.hitEffects),before);}finally{Math.random=old;}
});
check('Paused rendering and a cleared presentation event pool preserve live shield feedback',()=>{
 const f=fixture();f.emit();const first=JSON.stringify(f.draw()),records=JSON.stringify(f.ctx.hitEffects);f.c.rows.length=0;V.clear();assert.equal(JSON.stringify(f.draw()),first);assert.equal(JSON.stringify(f.ctx.hitEffects),records);
});
check('Reduced flashes preserve contact cues with lower alpha and no record changes',()=>{
 const f=fixture();f.emit();const before=JSON.stringify(f.ctx.hitEffects),rows=f.draw(),normal=Math.max(...rows.filter(row=>row[0]==='globalAlpha').map(row=>row[1]));f.c.rows.length=0;f.ctx.catastrophePrefs.reducedFlash=true;const reduced=f.draw();assert.equal(reduced.filter(row=>row[0]==='stroke').length,1);assert(Math.max(...reduced.filter(row=>row[0]==='globalAlpha').map(row=>row[1]))<normal);assert.equal(JSON.stringify(f.ctx.hitEffects),before);
});
check('Disabling enhanced art falls back to the existing contact cue rather than losing the hit',()=>{
 const f=fixture();f.emit();V.enabled=false;try{const rows=f.draw();assert.equal(rows.filter(row=>row[0]==='stroke').length,1);assert(rows.some(row=>row[0]==='arc'&&row[5]-row[4]===Math.PI*2));}finally{V.enabled=true;}
});
check('Markerless reference and instanced contact commands retain the frozen VF061 drawing trace',()=>{
 for(const instanced of [false,true]){const f=fixture(false,instanced);for(const kind of ['shield','shock','armor'])f.emit(kind);const digest=crypto.createHash('sha256').update(JSON.stringify(f.draw())).digest('hex');assert.equal(digest,'2c6bf5d0ab8c19262e3d6699589c078c5f2b53a6bb2d39dfa987220f3fde48a0');}
});
check('Independent explosion events still render once alongside a contact',()=>{
 const f=fixture();f.emit('shield');V.impact('shock',60,70,20,'#ffc070',0,10);const arcs=f.draw().filter(row=>row[0]==='arc');assert.equal(arcs.length,3);assert.equal(V.eventCount(),1);
 // The explosion's extra filled disk is atmosphere; only one full shock arc.
 assert.equal(arcs.filter(row=>row[5]-row[4]===Math.PI*2&&row[3]===3).length,1);
});
check('Compact fighter losses show a brief three-spoke flare and finish within .30 seconds',()=>{
 const f=fixture();V.impact('fighter-loss',60,70,8,'#ffc070',0,10);const c=recorder();V.draw(c.g,2,10.1,()=>true,true);c.balanced();assert.equal(c.rows.filter(row=>row[0]==='stroke').length,3);assert.equal(c.rows.filter(row=>row[0]==='arc').length,1);assert.equal(c.rows.filter(row=>row[0]==='fill').length,1);
 const expired=recorder();V.draw(expired.g,2,10.301,()=>true,true);expired.balanced();assert.equal(expired.rows.filter(row=>row[0]==='stroke'||row[0]==='fill').length,0);assert.equal(f.ctx.hitEffects.length,0);
});
check('Invalid or expired contact decoration cannot submit nonfinite canvas geometry',()=>{
 const c=recorder(),hits=[{kind:'shield',x:Infinity,y:0,size:20,a:0,life:.5,max:.75},{kind:'shield',x:0,y:0,size:20,a:0,life:0,max:.75}];assert.equal(V.drawHits(c.g,hits,2,()=>true),true);c.balanced();assert.equal(c.rows.filter(row=>row[0]==='arc').length,0);
});
check('Shock rings expand and sparks reach further',()=>{
 const arcRadius=life=>{const f=fixture();f.emit('shock');f.ctx.hitEffects[0].life=life;const rows=f.draw();const arcs=rows.filter(row=>row[0]==='arc');assert.equal(arcs.length,1);return arcs[0][3];};
 const calm=arcRadius(.85),late=arcRadius(.085);
 assert(late>calm,'shock ring must grow as it fades');
 assert(late>30,'shock ring at progress .9 must exceed its record size (got '+late+')');
 const reach=()=>{const f=fixture();f.emit('spark');f.ctx.hitEffects[0].life=.04;const rows=f.draw();const tips=rows.filter(row=>row[0]==='lineTo').map(row=>Math.hypot(row[1],row[2]));assert(tips.length>0,'spark must draw spokes');return Math.max(...tips);};
 assert(reach()>40,'spark spokes at progress .9 must reach past 40 (record size 30)');
 const peak=reduced=>{const f=fixture();f.emit('shock');f.ctx.catastrophePrefs.reducedFlash=reduced;const rows=f.draw();return Math.max(...rows.filter(row=>row[0]==='globalAlpha').map(row=>row[1]));};
 assert(peak(true)<peak(false),'reduced flash must stay dimmer than normal');
});
check('Fighter losses flash harder but still end by .30s',()=>{
 const flashAt=age=>{const f=fixture();V.impact('fighter-loss',60,70,8,'#ffc070',0,10);const c=recorder();V.draw(c.g,2,10+age,()=>true,true);c.balanced();return c.rows;};
 const early=flashAt(.1),arcs=early.filter(row=>row[0]==='arc');
 assert.equal(arcs.length,1);assert(arcs[0][3]>1,'fighter-loss flash must exceed radius 1 at age .1 (got '+arcs[0][3]+')');
 const tips=early.filter(row=>row[0]==='lineTo').map(row=>Math.hypot(row[1],row[2]));
 assert(Math.max(...tips)>2.3,'fighter-loss spokes must reach past 2.3 at age .1');
 assert.equal(flashAt(.31).filter(row=>row[0]==='stroke'||row[0]==='fill').length,0);
});
V.enabled=true;V.clear();console.log(JSON.stringify({ok:true,checks}));
