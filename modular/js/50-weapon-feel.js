/* Clean Combat v1. Pure weapon contracts, plus disposable presentation samples.
 * The simulation owns discharges/contact times; rendering never spends or rolls. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFWeaponFeel=api;})(globalThis,function(){
 'use strict';
 const VERSION='weapon-feel-v1',ENDURANCE='progressive-hull-v1',HULL_SCALE=1.5,DT=1/60;
 const capitals=new Set(['frigate','destroyer','cruiser','battleship','carrier','flagship','bastion','spear']);
 const profiles=Object.freeze({
  rapid:Object.freeze({kick:DT,recovery:.12,travel:.15,flash:.065,span:.10}),
  heavy:Object.freeze({kick:2*DT,recovery:.28,travel:.24,flash:.09,span:.20}),
  rail:Object.freeze({kick:2*DT,recovery:.32,travel:.28,flash:.07,span:0,prepare:4*DT}),
  missile:Object.freeze({kick:DT,recovery:.16,travel:.10,flash:.11,span:8*DT}),
  beam:Object.freeze({kick:DT,recovery:.12,travel:.04,flash:.08,span:0}),
  plasma:Object.freeze({kick:2*DT,recovery:.23,travel:.13,flash:.12,span:0})
 });
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=v=>v*v*(3-2*v);
 function family(kind=''){return /rail|gauss|siege/i.test(kind)?'rail':/rocket|missile|torpedo/i.test(kind)?'missile':/beam|laser|lens|phase/i.test(kind)?'beam':/plasma|bio|crystal|corros|disc|pulse|disrupt/i.test(kind)?'plasma':/autocannon|burst|flak|blaster|pd/i.test(kind)?'rapid':'heavy';}
 function profile(kind){return profiles[family(kind)];}
 function recoil(kind,age){const p=profile(kind);if(age<0||age>=p.kick+p.recovery)return 0;if(age<p.kick)return smooth(age/p.kick)*p.travel;return (1-smooth((age-p.kick)/p.recovery))*p.travel;}
 function recoilTrain(kind,time,shots){const p=profile(kind);let rest=1;for(const at of shots)rest*=1-recoil(kind,time-at)/p.travel;return (1-rest)*p.travel;}
 function schedule(kind,count=1,{simultaneous=false,existing=false,pd=false}={}){count=Math.max(1,count|0);const p=profile(kind),span=simultaneous||existing||pd?0:p.span,prepare=existing||pd?0:p.prepare||0;return Array.from({length:count},(_,i)=>prepare+(count>1?Math.round(span/DT*i/(count-1))*DT:0));}
 function cycle(kind,count,target,start,options){return{version:VERSION,kind,count,target,start,next:0,offsets:schedule(kind,count,options)};}
 function validCycle(c,kind,count,at){return !!c&&c.version===VERSION&&c.kind===kind&&c.count===count&&Number.isSafeInteger(c.target)&&Number.isFinite(c.start)&&c.start>=0&&c.start<=at+1e-8&&Number.isInteger(c.next)&&c.next>=0&&c.next<count&&Array.isArray(c.offsets)&&c.offsets.length===count&&c.offsets.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=.25&&(!i||v>=c.offsets[i-1]));}
 function muzzle(pose,angle,length,offset=0){const c=Math.cos(angle),s=Math.sin(angle);return{x:pose.x+c*length-s*offset,y:pose.y+s*length+c*offset};}
 function mountedMuzzle(body,center,previous,current,length,offset,fraction,retreat=0){const c=Math.cos(body.angle),s=Math.sin(body.angle),a=angle(previous,current,fraction),point=muzzle({x:body.x+c*center.x-s*center.y,y:body.y+s*center.x+c*center.y},a,length-retreat,offset);return{...point,angle:a};}
 function definition(d,type,enabled,scale=HULL_SCALE){return enabled&&capitals.has(type)?{...d,combatHP:d.combatHP??d.hp,hp:Math.round(d.hp*scale)}:d;}
 function magazine(type,enabled){return enabled&&capitals.has(type)?720:480;}
 function clock({sim,fraction=1,dt=DT,paused=false}){return paused?sim:sim-dt+clamp(fraction,0,1)*dt;}
 function angle(previous,current,fraction){return current+Math.atan2(Math.sin(previous-current),Math.cos(previous-current))*(1-fraction);}
 function beamEnvelope(age,life=.16){return age<0||age>life?0:smooth(clamp(age/.028,0,1))*smooth(clamp((life-age)/.075,0,1));}
 // At most the current fixed step survives. Terminal samples copy their data:
 // a retired projectile may later be recycled without changing an old frame.
 function presentation(){let samples=new WeakMap(),views=new WeakMap(),terminal=[],tickTime=-1;const publication={time:-1,rows:[],terminal:[]},pairs=new WeakMap();
  function begin(time){if(time!==tickTime){terminal.length=0;tickTime=time;}}
  function start(p,time,birth=null){begin(time);let row=samples.get(p);if(!row){row={points:[],spare:[],view:Object.create(p)};samples.set(p,row);}row.time=time;row.end=DT;row.spare??=[];for(const point of row.points)row.spare.push(point);row.points.length=0;const first=row.spare.pop()||{};first.t=0;first.x=birth?.x??p.x;first.y=birth?.y??p.y;first.vx=p.vx;first.vy=p.vy;row.points.push(first);return row;}
  function point(p,t){const row=samples.get(p);if(row&&row.time===tickTime){const point=row.spare?.pop()||{};point.t=clamp(t,0,DT);point.x=p.x;point.y=p.y;point.vx=p.vx;point.vy=p.vy;row.points.push(point);}}
  function end(p,time,gone=false,elapsed=DT){let row=samples.get(p);if(!row||row.time!==time)row=start(p,time);point(p,elapsed);row.end=gone?clamp(elapsed,0,DT):DT;if(gone&&terminal.length<1000)terminal.push({round:{kind:p.kind,color:p.color,r:p.r,fragment:p.fragment,fighterRound:p.fighterRound,age:p.age,vx:p.vx,vy:p.vy},row:{time:row.time,end:row.end,points:row.points.map(p=>({...p}))}});}
  function privateView(p){const view=Object.create(p);for(const key of ['x','y','vx','vy','age'])Object.defineProperty(view,key,{value:undefined,writable:true,enumerable:true,configurable:true});return view;}
  function cachedView(p,row){if(row.view)return row.view;let view=views.get(row);if(!view){view=privateView(p);views.set(row,view);}return view;}
  function validPacked(row){if(!(row.points instanceof Float64Array)||!Number.isSafeInteger(row.count)||row.count<1||row.count*5>row.points.length)throw Error('Invalid projectile presentation samples.');}
  function at(p,row,fraction){if(!row)return p;const t=clamp(fraction,0,1)*DT;if(t>row.end+1e-9)return null;const points=row.points;if(points instanceof Float64Array){let a=0,b=(row.count-1)*5;for(let i=1;i<row.count;i++){b=i*5;if(points[b]>=t)break;a=b;}const f=points[b]>points[a]?clamp((t-points[a])/(points[b]-points[a]),0,1):1;const view=cachedView(p,row);view.x=points[a+1]+(points[b+1]-points[a+1])*f;view.y=points[a+2]+(points[b+2]-points[a+2])*f;view.vx=points[a+3]+(points[b+3]-points[a+3])*f;view.vy=points[a+4]+(points[b+4]-points[a+4])*f;view.age=Math.max(0,(p.age||0)-(1-fraction)*DT);return view;}let a=points[0],b=points.at(-1);for(let i=1;i<points.length;i++){b=points[i];if(b.t>=t)break;a=b;}const f=b.t>a.t?clamp((t-a.t)/(b.t-a.t),0,1):1;const view=cachedView(p,row);view.x=a.x+(b.x-a.x)*f;view.y=a.y+(b.y-a.y)*f;view.vx=a.vx+(b.vx-a.vx)*f;view.vy=a.vy+(b.vy-a.vy)*f;view.age=Math.max(0,(p.age||0)-(1-fraction)*DT);return view;}
  return{begin,start,point,end,exportFrame(rounds){publication.time=tickTime;publication.terminal=terminal;publication.rows.length=0;for(const p of rounds){const row=samples.get(p);if(!row||row.time!==tickTime)continue;let pair=pairs.get(p);if(!pair){pair=[p,row];pairs.set(p,pair);}else pair[1]=row;publication.rows.push(pair);}return publication;},importFrame(frame){const packed=frame.format==='trace-f64-v1';if(packed){for(const pair of frame.rows)validPacked(pair[1]);for(const t of frame.terminal)validPacked(t.row);}tickTime=frame.time;terminal=frame.terminal;for(const [p,row]of frame.rows){let local=samples.get(p);if(!local){local={view:privateView(p)};samples.set(p,local);}local.time=row.time;local.end=row.end;local.points=row.points;local.count=row.count;}},view(p,f){const row=samples.get(p);return at(p,row?.time===tickTime?row:null,f);},terminals(f){return terminal.map(t=>at(t.round,t.row,f)).filter(Boolean);},clear(){samples=new WeakMap();views=new WeakMap();terminal=[];tickTime=-1;},status(){return{terminals:terminal.length,maxTerminals:1000};}};
 }
 return{VERSION,ENDURANCE,HULL_SCALE,DT,profiles,family,profile,recoil,recoilTrain,schedule,cycle,validCycle,muzzle,mountedMuzzle,definition,magazine,clock,angle,beamEnvelope,presentation};
});
