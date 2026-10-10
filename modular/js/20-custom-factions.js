/* Player-owned, portable faction rosters. No simulation RNG or renderer state. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VFCustomFactions=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const VERSION=1,KEY='voidfront.factions.v1',MAX_BYTES=8*1024*1024;
 const clone=v=>JSON.parse(JSON.stringify(v));
 const idPattern=/^custom[a-z]{12,80}$/;
 function newId(){const bytes=new Uint8Array(12);if(globalThis.crypto?.getRandomValues)crypto.getRandomValues(bytes);else for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);return'custom'+Array.from(bytes,n=>String.fromCharCode(97+(n>>4),97+(n&15))).join('');}
 function blank(name='New faction'){return{magic:'VF-FACTION',version:VERSION,id:newId(),revision:1,name,description:'An original fleet.',colors:{hull:'#859baa',trim:'#bba0ff',engine:'#7dd8f3'},roster:[],launch:null,period:80};}
 function validate(input,C){
  if(!input||input.magic!=='VF-FACTION'||input.version!==VERSION||!idPattern.test(input.id))throw Error('Use a Voidfront faction package (version 1).');
  if(!Number.isSafeInteger(input.revision)||input.revision<1)throw Error('Invalid faction revision.');
  const name=typeof input.name==='string'?input.name.trim().slice(0,60):'';if(!name)throw Error('Name your faction.');
  const colors={};for(const key of ['hull','trim','engine']){if(!/^#[0-9a-f]{6}$/i.test(input.colors?.[key]))throw Error('Choose valid faction colors.');colors[key]=input.colors[key];}
  if(!Array.isArray(input.roster)||input.roster.length>64)throw Error('A faction package supports up to 64 roster designs.');
  const ids=new Set(),roster=input.roster.map(row=>{
   if(!row||typeof row.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(row.id)||ids.has(row.id))throw Error('Roster entries need unique IDs.');ids.add(row.id);
   const blueprint=C.normalize({...row.blueprint,faction:input.id}),report=C.analyze(blueprint);if(!report.valid)throw Error(blueprint.name+': '+report.errors.join(' '));
   if(!Number.isInteger(row.count)||row.count<0||row.count>100||typeof row.production!=='boolean')throw Error('Choose 0–100 starting ships per design and a production setting.');
   let history;if(row.history!==undefined){if(!Array.isArray(row.history)||row.history.length>20)throw Error('A design retains at most 20 previous revisions.');history=row.history.map(revision=>{if(!Number.isSafeInteger(revision.revision)||revision.revision<1)throw Error('Invalid design revision.');const bp=C.normalize({...revision.blueprint,faction:input.id});if(!C.analyze(bp).valid)throw Error('Invalid historical design.');return{revision:revision.revision,blueprint:bp};});}
   return{id:row.id,role:typeof row.role==='string'?row.role.slice(0,40):'',count:row.count,production:row.production,blueprint,...(history?{history}:{})};
  });
  if(input.launch!==null&&(!ids.has(input.launch)||roster.find(r=>r.id===input.launch).blueprint.shipClass!=='fighter'))throw Error('Choose a fighter design for carrier launches.');
  if(!Number.isInteger(input.period)||input.period<15||input.period>600)throw Error('Production interval must be between 15 and 600 seconds.');
  return{magic:'VF-FACTION',version:VERSION,id:input.id,revision:input.revision,name,description:typeof input.description==='string'?input.description.slice(0,240):'',colors,roster,launch:input.launch,period:input.period};
 }
 function decode(text,C){if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_BYTES)throw Error('Faction package exceeds the 8 MiB import limit.');return validate(JSON.parse(text),C);}
 function palette(f){return['#000000',f.colors.hull,'#354553','#ad8d68',f.colors.engine,'#e3b56d','#172333','#d6e4ed',f.colors.trim,'#eff6ff'];}
 function metadata(f){const classes=[...new Set(f.roster.map(r=>r.blueprint.shipClass))],names=Object.fromEntries(f.roster.map(r=>[r.blueprint.shipClass,r.blueprint.name]));return{name:f.name,deployLabel:f.name,descriptor:f.description,short:'custom',color:f.colors.trim,palette:palette(f),names,pressure:f.period,reliefPeriod:f.period,defaultDoctrine:'balanced',home:classes,front:classes,relief:classes,noFighters:!f.launch,fighterWave:0,bomberWave:0,siteWing:0};}
 function resolve(f,type){const launch=type==='fighter'&&f.launch?f.roster.find(r=>r.id===f.launch):null;return launch||f.roster.find(r=>r.blueprint.shipClass===type&&r.production)||f.roster.find(r=>r.blueprint.shipClass===type)||null;}
 function read(storage,C){const raw=storage.getItem(KEY);if(raw===null)return[];if(new TextEncoder().encode(raw).length>MAX_BYTES)throw Error('Faction library is too large. Export/recover it before saving.');const rows=JSON.parse(raw);if(!Array.isArray(rows))throw Error('Faction library is unreadable. Original data is preserved.');const ids=new Set();return rows.map(row=>{const f=validate(row,C);if(ids.has(f.id))throw Error('Duplicate faction identity in library.');ids.add(f.id);return f;});}
 function write(storage,rows,C){const normalized=rows.map(f=>validate(f,C)),text=JSON.stringify(normalized);if(new TextEncoder().encode(text).length>MAX_BYTES)throw Error('Faction library exceeds 8 MiB. Export designs before adding more.');storage.setItem(KEY,text);return normalized;}
 return Object.freeze({VERSION,KEY,MAX_BYTES,blank,newId,validate,decode,palette,metadata,resolve,read,write,clone,idPattern});
});
