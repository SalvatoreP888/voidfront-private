/* Voidfront V2 player workspace. Original UI; native dialogs, IndexedDB and
 * browser gzip streams. Compression runs off-thread; combat stays authoritative
 * in the existing fixed-tick engine. Works in the standalone HTML as well. */
(() => {
 'use strict';
 const root=document.getElementById('vf'),game=root.__v2,abort=new AbortController(),signal=abort.signal;
 const $=id=>document.getElementById(id),on=(element,event,fn)=>element.addEventListener(event,fn,{signal});
 const button=document.createElement('button');button.id='v2Workspace';button.type='button';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls','v2Dialog');button.textContent='V2 Preview';root.querySelector('.tops').prepend(button);
 const dialog=document.createElement('dialog');dialog.id='v2Dialog';dialog.className='v2-dialog';dialog.setAttribute('aria-labelledby','v2Title');
 dialog.innerHTML=`<header class="v2-dialog-top"><div><span class="v2-kicker">VOIDFRONT / FLEET SANDBOX</span><h2 id="v2Title">Make a battle worth watching.</h2></div><button type="button" id="v2Close" aria-label="Close battle workspace">Close ×</button></header>
 <nav class="v2-work-tabs" aria-label="Battle workspace" role="tablist"><button type="button" id="v2TabSetup" role="tab" aria-selected="true" aria-controls="v2PanelSetup" data-v2-tab="Setup">New battle</button><button type="button" id="v2TabSaves" role="tab" aria-selected="false" aria-controls="v2PanelSaves" data-v2-tab="Saves" tabindex="-1">Saved battles</button><button type="button" id="v2TabWatch" role="tab" aria-selected="false" aria-controls="v2PanelWatch" data-v2-tab="Watch" tabindex="-1">Watch & explore</button></nav>
 <div class="v2-work-body"><section id="v2PanelSetup" role="tabpanel" aria-labelledby="v2TabSetup">
 <form id="v2Setup"><div class="v2-setup-intro"><div><h3>Your fleets. Your spectacle.</h3><p>Put any faction on either side, including mirror battles.</p></div><label class="v2-field v2-edition">Game version<select id="v2Edition"><option value="v1">V1 · original hulls</option><option value="v2">V2 · rebuilt hulls preview</option></select></label></div>
 <p id="v2EditionNote" class="v2-preview-note">V2 rebuilds physical hulls for every faction and adds local strike wings and smoother fighter turns. The silhouettes below preview V2. V1 remains available.</p>
 <label class="v2-check v2-component-choice"><input type="checkbox" id="v2Components">Component fleets · connected parts for every faction</label><p class="v2-muted">Use Shipyard to design custom ships. Turning this off keeps the existing V2 hulls.</p>
 <div class="v2-matchup"><article class="v2-faction-card"><span class="v2-kicker">01 / DEFENDING FLEET</span><label class="v2-field">Faction<select id="v2Defender"></select></label><canvas id="v2Hull0" width="640" height="210" aria-label="Defending faction hull silhouettes"></canvas><h4 id="v2Theme0"></h4><p id="v2Faction0"></p><label class="v2-check"><input type="checkbox" id="v2Wave0">Reinforcements</label></article>
 <button type="button" id="v2Swap" class="v2-swap" aria-label="Swap defending and attacking factions">⇄</button>
 <article class="v2-faction-card"><span class="v2-kicker">02 / ATTACKING FLEET</span><label class="v2-field">Faction<select id="v2Attacker"></select></label><canvas id="v2Hull1" width="640" height="210" aria-label="Attacking faction hull silhouettes"></canvas><h4 id="v2Theme1"></h4><p id="v2Faction1"></p><label class="v2-check"><input type="checkbox" id="v2Wave1">Reinforcements</label></article></div>
 <div class="v2-battle-options"><label class="v2-check"><input type="checkbox" id="v2Production">Carrier production</label><label class="v2-check"><input type="checkbox" id="v2Agile">Agile fighters</label><label class="v2-check"><input type="checkbox" id="v2Wings">Coordinated strike wings</label><label class="v2-check"><input type="checkbox" id="v2Concord">Concord forward warp</label><label class="v2-field">Ship pilots<select id="v2Pilots"><option value="tactical">Individual pilots</option><option value="classic">Classic steering</option></select></label></div>
 <p class="v2-muted">Reinforcements control home waves and shipyards for each side. Carrier production is separate. Controlled, supplied Concord opens forward warp arrivals.</p>
 <div class="v2-seed-row"><label class="v2-field">Battle seed<input type="number" id="v2Seed" min="0" max="4294967295" step="1" required></label><button type="button" id="v2RandomSeed">Randomize</button><p class="v2-muted">Use the same setup and seed to repeat a battle.</p></div>
 <details class="v2-preset-details"><summary>Reusable battle setups</summary><div class="v2-inline"><label class="v2-field">Saved setup<select id="v2Preset"></select></label><button type="button" id="v2UsePreset">Use setup</button><button type="button" id="v2DeletePreset">Remove</button></div><div class="v2-inline"><label class="v2-field">Setup name<input id="v2PresetName" maxlength="60" placeholder="Militia's last stand"></label><button type="button" id="v2SavePreset">Save setup</button></div></details>
 <footer class="v2-start-row"><p>Starting a new battle replaces the current fight. Save it first to return later.</p><button type="submit" id="v2Start" class="v2-primary">Start new battle <span aria-hidden="true">↗</span></button></footer></form>
 </section><section id="v2PanelSaves" role="tabpanel" aria-labelledby="v2TabSaves" hidden><div class="v2-section-heading"><div><h3>Keep the battles you love.</h3><p>Save the current fight, then pick up at the same moment. Saves stay in this browser; export a copy to take them with you.</p></div></div><div class="v2-inline v2-save-actions"><label class="v2-field">Battle name<input id="v2SaveName" maxlength="60" placeholder="Battle of Concord"></label><button type="button" id="v2SaveBattle" class="v2-primary">Save battle</button><button type="button" id="v2Export">Export current battle</button></div><div class="v2-import-row"><label class="v2-file" for="v2Import">Import a battle<input id="v2Import" type="file" accept=".vfb,.json,.gz,application/json,application/gzip"></label><p class="v2-muted">Loading a save replaces the current fight and leaves it paused.</p></div><div id="v2SavedList" class="v2-saved-list"></div></section>
 <section id="v2PanelWatch" role="tabpanel" aria-labelledby="v2TabWatch" hidden><div class="v2-section-heading"><div><h3>Find your favorite moment.</h3><p>Save a camera view or follow a surviving ship making a difference.</p></div></div><div class="v2-inline"><label class="v2-field">View name<input id="v2BookmarkName" maxlength="60" placeholder="The Concord frontline"></label><button type="button" id="v2Bookmark">Bookmark this view</button></div><div id="v2Bookmarks" class="v2-bookmarks"></div><h4 class="v2-list-heading">Battle contributors</h4><div id="v2Contributors"></div><details class="v2-diagnostics"><summary>Battle diagnostics</summary><pre id="v2Diagnostics"></pre><p class="v2-muted">Voxel memory counts unique typed buffers. Sprite memory is an estimate. These are live counts, not a hardware performance rating.</p></details></section></div>
 <div id="v2WorkStatus" class="v2-work-status" role="status" aria-live="polite"></div>`;
 root.append(dialog);
 let tab='Setup',busy=false,worker=null,workerReady=null,serial=0,database=null,lastFocus=null,draftRules=game.rules();
 const requests=new Map();
 const storage={presets:'voidfront.setups.v2',bookmarks:'voidfront.views.v2'};
 const builtins=[
  {id:'militia',name:"Militia's last stand",config:{format:1,edition:'v2',defender:'militia',attacker:'machine',seed:79321,reinforceDefender:true,reinforceAttacker:true,production:true,agileFighters:true,squadrons:true,concordWarp:true}},
  {id:'mirror',name:'Aegis mirror battle',config:{format:1,edition:'v2',defender:'aegis',attacker:'aegis',seed:43117,reinforceDefender:false,reinforceAttacker:false,production:false,agileFighters:true,squadrons:true,concordWarp:true}},
  {id:'relic',name:'Relics versus the swarm',config:{format:1,edition:'v2',defender:'ancients',attacker:'xenohive',seed:92840,reinforceDefender:true,reinforceAttacker:true,production:true,agileFighters:true,squadrons:true,concordWarp:true}}
 ];
 const factions=game.factions();
 for(const id of ['v2Defender','v2Attacker'])for(const f of factions){const option=document.createElement('option');option.value=f.key;option.textContent=f.name;$(id).append(option);}
 function readLocal(key){try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value:[];}catch{return[];}}
 function writeLocal(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{throw new Error('Browser storage is unavailable. Export a battle to keep a copy.');}}
 function uid(){return typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}
 function notify(text,error=false){$('v2WorkStatus').textContent=text;$('v2WorkStatus').dataset.error=String(error);$('v2WorkStatus').setAttribute('role',error?'alert':'status');}
 async function job(message,action){if(busy)return;busy=true;dialog.setAttribute('aria-busy','true');const disabled=new Map([...dialog.querySelectorAll('button,input,select')].map(el=>[el,el.disabled]));for(const el of disabled.keys())el.disabled=true;$('v2Close').disabled=false;notify(message);
  try{await new Promise(resolve=>requestAnimationFrame(resolve));await action();}catch(error){notify(error?.message||String(error),true);}
  finally{busy=false;dialog.removeAttribute('aria-busy');for(const el of dialog.querySelectorAll('button,input,select'))el.disabled=disabled.get(el)||false;pilotControls();}
 }
 function activate(name){tab=name;for(const b of dialog.querySelectorAll('[data-v2-tab]')){const active=b.dataset.v2Tab===name;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;$('v2Panel'+b.dataset.v2Tab).hidden=!active;}
  if(name==='Saves')refreshSaves().catch(error=>notify(error.message,true));if(name==='Watch')refreshWatch();
 }
 function drawFaction(team,key){
  const faction=factions.find(f=>f.key===key),design=VF2Assets.designs[key],canvas=$('v2Hull'+team),ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
  const color=team?'#eaae8b':'#99d5d1',allowed=design.allowed,types=['fighter','destroyer','cruiser'].filter(type=>allowed.includes(type));
  if(!types.length)types.push(allowed[0]);
  for(let i=0;i<types.length;i++){
   const type=types[i],{nx,ny}=VF2Assets.dimensions(type,key),scale=type==='fighter'?1.6:2.5,ox=canvas.width*(i+.5)/types.length-nx*scale/2,oy=80-ny*scale/2;
   for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const cell=VF2Assets.cell(type,key,(x+.5-nx/2)/(nx/2),(y+.5-ny/2)/(nx/2));if(!cell.body)continue;ctx.fillStyle=cell.surface===9?color:cell.surface===4?'#7192a2':color+(cell.z>4?'dd':'80');ctx.fillRect(ox+x*scale,oy+y*scale,scale-.35,scale-.35);}
   ctx.fillStyle='#b4becd';ctx.font='18px system-ui';ctx.textAlign='center';ctx.fillText(type,canvas.width*(i+.5)/types.length,184);
  }
  $('v2Theme'+team).textContent=design.theme;$('v2Faction'+team).textContent=key==='militia'?'Civilian fighters, workboats and patched haulers. Fighter to cruiser only: no capital ships.':key==='ancients'?'A fleet of relic capitals with physical emitter supports and finite weapon reserves.':design.weapon+'.';
  canvas.setAttribute('aria-label',faction.name+': '+design.theme+'. '+types.join(', ')+'. V2 hull preview.');
 }
 function pilotControls(){for(const id of ['v2Agile','v2Wings']){$(id).disabled=$('v2Pilots').value==='classic';$(id).closest('label').title=$('v2Pilots').value==='classic'?'Choose individual pilots to enable this behavior.':'';}}
 function configFromForm(){const rules={...draftRules,pilots:$('v2Pilots').value};delete rules.components;if($('v2Edition').value==='v2'&&$('v2Components').checked)rules.components=true;return{format:1,edition:$('v2Edition').value,defender:$('v2Defender').value,attacker:$('v2Attacker').value,seed:Number($('v2Seed').value),reinforceDefender:$('v2Wave0').checked,reinforceAttacker:$('v2Wave1').checked,production:$('v2Production').checked,agileFighters:$('v2Agile').checked,squadrons:$('v2Wings').checked,concordWarp:$('v2Concord').checked,rules};}
 function fillConfig(config){game.validateConfiguration(config);$('v2Edition').value=config.edition;$('v2Defender').value=config.defender;$('v2Attacker').value=config.attacker;$('v2Seed').value=config.seed;
  draftRules=JSON.parse(JSON.stringify(config.rules||game.defaultRules()));$('v2Pilots').value=draftRules.pilots;pilotControls();
  $('v2Components').checked=draftRules.components===true;$('v2Components').disabled=config.edition!=='v2';
  for(const [id,key] of [['v2Wave0','reinforceDefender'],['v2Wave1','reinforceAttacker'],['v2Production','production'],['v2Agile','agileFighters'],['v2Wings','squadrons'],['v2Concord','concordWarp']])$(id).checked=config[key];drawFaction(0,config.defender);drawFaction(1,config.attacker);
 }
 function refreshPresets(){const select=$('v2Preset'),selected=select.value;select.replaceChildren();for(const item of [...builtins,...readLocal(storage.presets)]){try{game.validateConfiguration(item.config);}catch{continue;}const option=document.createElement('option');option.value=item.id;option.textContent=item.name;select.append(option);}if([...select.options].some(o=>o.value===selected))select.value=selected;}
 function syncEdition(){button.textContent=game.configuration().edition==='v2'?'V2 Battle':'V2 Preview';button.dataset.active=String(game.configuration().edition==='v2');}
 function openWorkspace(options={}){
  if(busy)return;
  const current=game.configuration(),config={...current,edition:options.edition||'v2'};
  if(options.art)config.rules={...config.rules,art:options.art};
  if(options.components)config.rules={...config.rules,components:true};
  if(!dialog.open)lastFocus=document.activeElement;
  fillConfig(config);refreshPresets();notify('');activate((options.edition||current.edition==='v1')?'Setup':tab);
  if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
 }
 on(button,'click',()=>openWorkspace());
 on(root,'vf-open-battle-setup',event=>openWorkspace(event.detail));
 on($('v2Close'),'click',()=>dialog.close());on(dialog,'close',()=>lastFocus?.focus({preventScroll:true}));
 on(dialog,'keydown',event=>{event.stopPropagation();if(event.key==='Escape'&&busy)event.preventDefault();});
 on(dialog.querySelector('.v2-work-tabs'),'click',event=>{const b=event.target.closest('[data-v2-tab]');if(b&&!busy)activate(b.dataset.v2Tab);});
 on(dialog.querySelector('.v2-work-tabs'),'keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const tabs=[...dialog.querySelectorAll('[data-v2-tab]')],index=tabs.indexOf(document.activeElement),next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[next].focus();activate(tabs[next].dataset.v2Tab);});
 for(const team of [0,1])on($(team?'v2Attacker':'v2Defender'),'change',event=>drawFaction(team,event.target.value));
 on($('v2Pilots'),'change',pilotControls);
 on($('v2Edition'),'change',()=>{$('v2Components').disabled=$('v2Edition').value!=='v2';});
 on($('v2Swap'),'click',()=>{const old=$('v2Defender').value;$('v2Defender').value=$('v2Attacker').value;$('v2Attacker').value=old;drawFaction(0,$('v2Defender').value);drawFaction(1,$('v2Attacker').value);});
 on($('v2RandomSeed'),'click',()=>{$('v2Seed').value=crypto.getRandomValues(new Uint32Array(1))[0];});
 on($('v2Setup'),'submit',event=>{event.preventDefault();const config=configFromForm();job('Preparing your fleets…',async()=>{await game.start(config);notify('New battle started.');dialog.close();});});
 on($('v2UsePreset'),'click',()=>{const preset=[...builtins,...readLocal(storage.presets)].find(p=>p.id===$('v2Preset').value);if(preset){try{fillConfig(preset.config);notify('Setup loaded. Start a new battle when ready.');}catch(error){notify(error.message,true);}}});
 on($('v2SavePreset'),'click',()=>{try{const config=game.validateConfiguration(configFromForm()),name=$('v2PresetName').value.trim()||'My battle setup',items=readLocal(storage.presets);items.push({id:uid(),name,config});writeLocal(storage.presets,items);refreshPresets();$('v2Preset').value=items.at(-1).id;notify('Battle setup saved.');}catch(error){notify(error.message,true);}});
 on($('v2DeletePreset'),'click',()=>{try{if(builtins.some(p=>p.id===$('v2Preset').value)){notify('Included setups stay available. Save a personal setup to customize it.');return;}writeLocal(storage.presets,readLocal(storage.presets).filter(p=>p.id!==$('v2Preset').value));refreshPresets();notify('Setup removed.');}catch(error){notify(error.message,true);}});

 function openDatabase(){if(database)return database;database=new Promise((resolve,reject)=>{
  if(!globalThis.indexedDB){reject(new Error('Saved slots are unavailable here. Export a battle instead.'));return;}
  const request=indexedDB.open('voidfront.battles.v2',1);
  request.onupgradeneeded=()=>{const db=request.result;db.createObjectStore('meta',{keyPath:'id'});db.createObjectStore('data',{keyPath:'id'});};
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(new Error('Could not open saved battles. Export a battle instead.'));request.onblocked=()=>reject(new Error('Another tab is holding saved battle storage. Close it and retry.'));
 });return database;}
 async function databaseRead(store,key){const db=await openDatabase();return new Promise((resolve,reject)=>{const request=key===undefined?db.transaction(store).objectStore(store).getAll():db.transaction(store).objectStore(store).get(key);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(new Error('Could not read saved battles.'));});}
 async function databaseWrite(meta,bytes,remove=false){const db=await openDatabase();return new Promise((resolve,reject)=>{const tx=db.transaction(['meta','data'],'readwrite');if(remove){tx.objectStore('meta').delete(meta.id);tx.objectStore('data').delete(meta.id);}else{tx.objectStore('meta').put(meta);tx.objectStore('data').put({id:meta.id,bytes});}tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(new Error('Battle storage is full or unavailable. Export a copy instead.'));});}
 function createWorker(){if(workerReady)return workerReady;workerReady=new Promise((resolve,reject)=>{try{
  const url=URL.createObjectURL(new Blob(['('+VF2Core.compressionWorker.toString()+')()'],{type:'text/javascript'}));worker=new Worker(url);URL.revokeObjectURL(url);
  worker.onmessage=event=>{if(event.data.ready){resolve();return;}const task=requests.get(event.data.id);if(!task)return;requests.delete(event.data.id);event.data.error?task.reject(new Error(event.data.error)):task.resolve(new Uint8Array(event.data.bytes));};
  worker.onerror=()=>{reject(new Error('Compression worker unavailable.'));for(const task of requests.values())task.reject(new Error('Compression failed.'));requests.clear();worker?.terminate();worker=null;};
 }catch(error){reject(error);}});return workerReady;}
 async function gzip(bytes,kind){
  const Transform=kind==='compress'?globalThis.CompressionStream:globalThis.DecompressionStream;
  if(typeof Transform!=='function'){if(kind==='compress')return bytes;throw new Error('This browser cannot open gzip saves. Use an uncompressed JSON save.');}
  try{await createWorker();return await new Promise((resolve,reject)=>{const id=++serial;requests.set(id,{resolve,reject});worker.postMessage({id,kind,bytes:bytes.buffer},[bytes.buffer]);});}
  catch(error){if(!bytes.byteLength)throw error;return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new Transform('gzip'))).arrayBuffer());}
 }
 async function unpack(bytes){const content=bytes[0]===31&&bytes[1]===139?await gzip(bytes,'decompress'):bytes;const text=new TextDecoder('utf-8',{fatal:true}).decode(content);return game.validateBattle(text);}
 function describe(doc){const c=doc.globals.factionChoice,edition=doc.globals.extras?.v2?.edition==='v2'?'V2':'V1';return edition+' · '+factions.find(f=>f.key===c[0]).name+' vs '+factions.find(f=>f.key===c[1]).name;}
 async function packCurrent(){const doc=await game.capture(),bytes=await gzip(new TextEncoder().encode(VFSaveCodec.encode(doc)),'compress');return{doc,bytes};}
 const fileDownload=(bytes,name)=>{const url=URL.createObjectURL(new Blob([bytes],{type:bytes[0]===31&&bytes[1]===139?'application/gzip':'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);};
 async function refreshSaves(){const host=$('v2SavedList');try{const items=(await databaseRead('meta')).sort((a,b)=>b.at-a.at);host.replaceChildren();if(!items.length){const p=document.createElement('p');p.className='v2-empty';p.textContent='Your saved battles will appear here.';host.append(p);}
  for(const item of items){const row=document.createElement('article');row.className='v2-save-card';const info=document.createElement('div'),name=document.createElement('h4'),detail=document.createElement('p'),time=document.createElement('small');name.textContent=item.name;detail.textContent=item.description;time.textContent=new Date(item.at).toLocaleString()+' · '+Math.floor(item.sim/60)+':'+String(Math.floor(item.sim%60)).padStart(2,'0')+' in battle · '+(item.size/1048576).toFixed(2)+' MB';info.append(name,detail,time);const actions=document.createElement('div');actions.className='v2-card-actions';
   for(const [label,action] of [['Resume',async()=>{const data=await databaseRead('data',item.id);if(!data)throw new Error('Saved battle data is missing.');await game.load(await unpack(new Uint8Array(data.bytes)));notify('Battle restored and paused. Press Resume to continue.');dialog.close();}],['Export',async()=>{const data=await databaseRead('data',item.id);if(!data)throw new Error('Saved battle data is missing.');fileDownload(new Uint8Array(data.bytes),'Voidfront_'+item.id+'.vfb');notify('Saved battle exported.');}],['Remove',async()=>{await databaseWrite(item,null,true);await refreshSaves();notify('Saved battle removed.');}]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',label+' '+item.name);on(b,'click',()=>job(label==='Resume'?'Restoring the battle…':label==='Export'?'Preparing export…':'Removing save…',action));actions.append(b);}
   row.append(info,actions);host.append(row);
  }
 }catch(error){host.replaceChildren();const p=document.createElement('p');p.className='v2-empty';p.textContent=error.message;host.append(p);}}
 on($('v2SaveBattle'),'click',()=>job('Saving this moment…',async()=>{const {doc,bytes}=await packCurrent(),item={id:uid(),name:$('v2SaveName').value.trim()||'Battle of Concord',description:describe(doc),at:Date.now(),sim:doc.savedAt.sim,size:bytes.byteLength};await databaseWrite(item,bytes.buffer);await refreshSaves();notify('Battle saved. Your fleets can keep fighting.');}));
 on($('v2Export'),'click',()=>job('Preparing your battle file…',async()=>{const {bytes}=await packCurrent();fileDownload(bytes,'Voidfront_battle_'+Date.now()+'.vfb');notify('Battle exported.');}));
 on($('v2Import'),'change',event=>{const file=event.target.files[0];if(!file)return;job('Reading the battle file…',async()=>{try{const doc=await unpack(new Uint8Array(await file.arrayBuffer()));await game.load(doc);notify('Battle imported and paused. Press Resume to continue.');dialog.close();}finally{event.target.value='';}});});

 function refreshWatch(){
  const bookmarks=$('v2Bookmarks');bookmarks.replaceChildren();for(const item of readLocal(storage.bookmarks)){const row=document.createElement('div');row.className='v2-bookmark';const visit=document.createElement('button');visit.type='button';visit.textContent=item.name;on(visit,'click',()=>{try{game.visitCamera(item.point);dialog.close();}catch(error){notify(error.message,true);}});const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Remove '+item.name+' bookmark');on(remove,'click',()=>{try{writeLocal(storage.bookmarks,readLocal(storage.bookmarks).filter(x=>x.id!==item.id));refreshWatch();}catch(error){notify(error.message,true);}});row.append(visit,remove);bookmarks.append(row);}
  if(!bookmarks.children.length){const p=document.createElement('p');p.className='v2-empty';p.textContent='Bookmark a view to return to it in any battle.';bookmarks.append(p);}
  const host=$('v2Contributors');host.replaceChildren();for(const h of game.contributors()){const b=document.createElement('button');b.type='button';b.className='v2-contributor';b.disabled=!h.alive;const name=document.createElement('strong'),detail=document.createElement('span');name.textContent=h.name;detail.textContent=Math.round(h.damage).toLocaleString()+' hull damage · '+h.kills+' decisive hits · '+(h.alive?'Follow ship ↗':'Lost');b.append(name,detail);on(b,'click',()=>{if(game.inspect(h.id))dialog.close();else notify('This vessel has been lost.');});host.append(b);}
  if(!host.children.length){const p=document.createElement('p');p.className='v2-empty';p.textContent='Ships appear here after dealing actual hull damage.';host.append(p);}
  const s=game.status();$('v2Diagnostics').textContent=s.edition.toUpperCase()+' · seed '+s.seed+'\n'+s.ships.toLocaleString()+' alive ships · '+s.engaged+' engaging · '+s.visible+' on screen\n'+s.rounds.toLocaleString()+' projectiles · '+s.damaged+' damaged ships · '+s.wrecks+' wrecks\n'+(s.memory.voxelBytes/1048576).toFixed(2)+' MiB voxel data · '+(s.memory.estimatedSpriteBytes/1048576).toFixed(2)+' MiB estimated hull sprites\n'+s.memory.models+' shared models · '+s.compute+' simulation / '+s.renderer+' rendering';
 }
 on($('v2Bookmark'),'click',()=>{try{const items=readLocal(storage.bookmarks);items.push({id:uid(),name:$('v2BookmarkName').value.trim()||'My camera view',point:game.bookmark()});writeLocal(storage.bookmarks,items);refreshWatch();notify('Camera view bookmarked.');}catch(error){notify(error.message,true);}});
 on(root,'vf-battle-change',syncEdition);on(root,'change',event=>{if(['humanFaction','enemyFaction'].includes(event.target.id))syncEdition();});
 // No fleet scans while the workspace is closed.
 const timer=setInterval(()=>{if(!root.isConnected){dispose();return;}if(dialog.open&&tab==='Watch'&&!busy&&!$('v2Contributors').contains(document.activeElement))refreshWatch();},2000);
 function dispose(){abort.abort();clearInterval(timer);worker?.terminate();worker=null;for(const task of requests.values())task.reject(new Error('Battle closed.'));requests.clear();database?.then(db=>db.close()).catch(()=>{});}
 root.__v2UI={open:openWorkspace,dispose,compression(){return{worker:!!worker,pending:requests.size};}};
 fillConfig(game.configuration());refreshPresets();syncEdition();
})();
