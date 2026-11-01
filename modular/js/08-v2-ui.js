/* Voidfront V3 player workspace. Original UI; native dialogs, IndexedDB and
 * browser gzip streams. Compression runs off-thread; combat stays authoritative
 * in the existing fixed-tick engine. Works in the standalone HTML as well. */
(() => {
 'use strict';
 const root=document.getElementById('vf'),game=root.__v2,abort=new AbortController(),signal=abort.signal;
 const $=id=>document.getElementById(id),on=(element,event,fn)=>element.addEventListener(event,fn,{signal});
 const button=document.createElement('button');button.id='v2Workspace';button.type='button';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls','v2Dialog');button.textContent='V3 Battle';root.querySelector('.tops').prepend(button);
 const dialog=document.createElement('dialog');dialog.id='v2Dialog';dialog.className='v2-dialog';dialog.setAttribute('aria-labelledby','v2Title');
 dialog.innerHTML=`<header class="v2-dialog-top"><div><span class="v2-kicker">VOIDFRONT / FLEET SANDBOX</span><h2 id="v2Title">Make a battle worth watching.</h2></div><button type="button" id="v2Close" aria-label="Close battle workspace">Close ×</button></header>
 <nav class="v2-work-tabs" aria-label="Battle workspace" role="tablist"><button type="button" id="v2TabSetup" role="tab" aria-selected="true" aria-controls="v2PanelSetup" data-v2-tab="Setup">New battle</button><button type="button" id="v2TabSaves" role="tab" aria-selected="false" aria-controls="v2PanelSaves" data-v2-tab="Saves" tabindex="-1">Saved battles</button><button type="button" id="v2TabWatch" role="tab" aria-selected="false" aria-controls="v2PanelWatch" data-v2-tab="Watch" tabindex="-1">Watch & explore</button></nav>
 <div class="v2-work-body"><section id="v2PanelSetup" role="tabpanel" aria-labelledby="v2TabSetup">
 <form id="v2Setup"><div class="v2-setup-intro"><div><h3>Your fleets. Your spectacle.</h3><p>Put any faction on either side, including mirror battles.</p></div><div class="v2-edition v3-edition" id="v3Edition"><strong>V3</strong><span>Faction-built component fleets</span></div></div>
 <p id="v2EditionNote" class="v2-preview-note">Every fleet flies its own faction-painted ships, built from connected parts. Engines, weapons and systems occupy the same grid you can edit in Shipyard.</p>
 <div class="v2-arena-option"><label class="v2-check"><input type="checkbox" id="v2OpenSpace" aria-describedby="v2OpenSpaceHint">Open space · Last fleet standing</label><p id="v2OpenSpaceHint" class="v2-muted">Full armadas warp in at opposite ends, then cross a wide approach corridor into battle. Place reinforcements to warp in more ships until the battle ends. Working carriers keep launching fighters. No obstacles or automatic home waves.</p></div>
 <div class="v2-matchup"><article class="v2-faction-card"><span class="v2-kicker">01 / DEFENDING FLEET</span><label class="v2-field">Faction<select id="v2Defender"></select></label><canvas id="v2Hull0" width="640" height="210" aria-label="Defending faction hull silhouettes"></canvas><h4 id="v2Theme0"></h4><p id="v2Faction0"></p><label class="v2-check"><input type="checkbox" id="v2Wave0">Reinforcements</label></article>
 <button type="button" id="v2Swap" class="v2-swap" aria-label="Swap defending and attacking factions">⇄</button>
 <article class="v2-faction-card"><span class="v2-kicker">02 / ATTACKING FLEET</span><label class="v2-field">Faction<select id="v2Attacker"></select></label><canvas id="v2Hull1" width="640" height="210" aria-label="Attacking faction hull silhouettes"></canvas><h4 id="v2Theme1"></h4><p id="v2Faction1"></p><label class="v2-check"><input type="checkbox" id="v2Wave1">Reinforcements</label></article></div>
 <div class="v2-battle-options"><label class="v2-check" title="Unified graphics, WebGPU flight and shields, tactical AI and physical contacts. Older saves retain their rules."><input type="checkbox" id="v2SimulationNext">Unified engine · graphics + simulation</label><label class="v2-check"><input type="checkbox" id="v2Flight">Refined maneuvering</label><label class="v2-check"><input type="checkbox" id="v2Production">Carrier production</label><label class="v2-check"><input type="checkbox" id="v2Agile">Agile fighters</label><label class="v2-check"><input type="checkbox" id="v2Wings">Coordinated strike wings</label><label class="v2-check"><input type="checkbox" id="v2Concord">Concord forward warp</label><label class="v2-field">Ship pilots<select id="v2Pilots"><option value="tactical">Individual pilots</option><option value="classic">Classic steering</option></select></label></div>
 <p class="v2-muted">Reinforcements control home waves and shipyards for each side. Carrier production is separate. Controlled, supplied Concord opens forward warp arrivals.</p>
 <div class="v2-seed-row"><label class="v2-field">Battle seed<input type="number" id="v2Seed" min="0" max="4294967295" step="1" required></label><button type="button" id="v2RandomSeed">Randomize</button><p class="v2-muted">Use the same setup and seed to repeat a battle.</p></div>
 <details class="v2-preset-details"><summary>Reusable battle setups</summary><div class="v2-inline"><label class="v2-field">Saved setup<select id="v2Preset"></select></label><button type="button" id="v2UsePreset">Use setup</button><button type="button" id="v2DeletePreset">Remove</button></div><div class="v2-inline"><label class="v2-field">Setup name<input id="v2PresetName" maxlength="60" placeholder="Militia's last stand"></label><button type="button" id="v2SavePreset">Save setup</button></div></details>
 <footer class="v2-start-row"><p>Starting a new battle replaces the current fight. Save it first to return later.</p><button type="submit" id="v2Start" class="v2-primary">Start new battle <span aria-hidden="true">↗</span></button></footer></form>
 </section><section id="v2PanelSaves" role="tabpanel" aria-labelledby="v2TabSaves" hidden><div class="v2-section-heading"><div><h3>Keep the battles you love.</h3><p>Save the current fight, then pick up at the same moment. Saves stay in this browser; export a copy to take them with you.</p></div></div><div class="v2-inline v2-save-actions"><label class="v2-field">Battle name<input id="v2SaveName" maxlength="60" placeholder="Battle of Concord"></label><button type="button" id="v2SaveBattle" class="v2-primary">Save battle</button><button type="button" id="v2Export">Export current battle</button></div><div class="v2-import-row"><label class="v2-file" for="v2Import">Import a battle<input id="v2Import" type="file" accept=".vfb,.json,.gz,application/json,application/gzip"></label><p class="v2-muted">Loading a save replaces the current fight and leaves it paused.</p></div><div id="v2SavedList" class="v2-saved-list"></div></section>
 <section id="v2PanelWatch" role="tabpanel" aria-labelledby="v2TabWatch" hidden><div class="v2-section-heading"><div><h3>Find your favorite moment.</h3><p>Save a camera view or follow a surviving ship making a difference.</p></div></div><div class="v2-inline"><label class="v2-field">View name<input id="v2BookmarkName" maxlength="60" placeholder="The Concord frontline"></label><button type="button" id="v2Bookmark">Bookmark this view</button></div><div id="v2Bookmarks" class="v2-bookmarks"></div><h4 class="v2-list-heading">Battle contributors</h4><div id="v2Contributors"></div><details class="v2-diagnostics"><summary>Battle diagnostics</summary><pre id="v2Diagnostics"></pre><p class="v2-muted">Voxel memory counts unique typed buffers. Sprite memory is an estimate. These are live counts, not a hardware performance rating.</p></details></section></div>
 <footer id="v2MobileActions" class="v2-mobile-actions"><span>Replaces the current battle</span><button type="submit" form="v2Setup" id="v2StartMobile" class="v2-primary">Start new battle</button></footer>
 <button type="button" id="v2CancelImport" class="v2-cancel-import" hidden>Cancel import</button>
 <div id="v2WorkStatus" class="v2-work-status" role="status" aria-live="polite"></div>`;
 root.append(dialog);
 let tab='Setup',busy=false,worker=null,workerReady=null,serial=0,database=null,lastFocus=null,draftRules=game.rules(),activeJob=null,rejectReady=null,workerTimer=null;
 let importLimits=VFSaveCodec.importLimits(root.__v2ImportLimits);
 const requests=new Map();
 const storage={presets:'voidfront.setups.v2',bookmarks:'voidfront.views.v2'};
 const builtins=[
  {id:'militia',name:"Militia's last stand",config:{format:1,edition:'v3',defender:'militia',attacker:'machine',seed:79321,reinforceDefender:true,reinforceAttacker:true,production:true,agileFighters:true,squadrons:true,concordWarp:true}},
  {id:'mirror',name:'Aegis mirror battle',config:{format:1,edition:'v3',defender:'aegis',attacker:'aegis',seed:43117,reinforceDefender:false,reinforceAttacker:false,production:false,agileFighters:true,squadrons:true,concordWarp:true}},
  {id:'relic',name:'Relics versus the swarm',config:{format:1,edition:'v3',defender:'ancients',attacker:'xenohive',seed:92840,reinforceDefender:true,reinforceAttacker:true,production:true,agileFighters:true,squadrons:true,concordWarp:true}},
  {id:'veyra',name:'First contact · Veyra versus Aegis',config:{format:1,edition:'v3',defender:'aegis',attacker:'veyra',seed:54054,reinforceDefender:true,reinforceAttacker:true,production:true,agileFighters:true,squadrons:true,concordWarp:true}}
 ];
 let factions=game.factions();
 function refreshFactions(){factions=game.factions();for(const id of ['v2Defender','v2Attacker']){const value=$(id).value;$(id).replaceChildren();for(const f of factions){const option=document.createElement('option');option.value=f.key;option.textContent=f.name;$(id).append(option);}if(factions.some(f=>f.key===value))$(id).value=value;}}refreshFactions();on(root,'vf-factions-change',refreshFactions);on(root,'vf-battle-change',refreshFactions);
 function readLocal(key){try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value:[];}catch{return[];}}
 function writeLocal(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{throw new Error('Browser storage is unavailable. Export a battle to keep a copy.');}}
 function uid(){return typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}
 function notify(text,error=false){$('v2WorkStatus').textContent=text;$('v2WorkStatus').dataset.error=String(error);$('v2WorkStatus').setAttribute('role',error?'alert':'status');}
 function cancelImport(){if(activeJob?.cancellable)activeJob.controller.abort(new DOMException('Battle import cancelled. The current battle was kept.','AbortError'));}
 async function job(message,action,options={}){
  if(busy)return;busy=true;const current=activeJob={controller:new AbortController(),cancellable:options.cancellable===true};
  const taskSignal=current.controller.signal;dialog.setAttribute('aria-busy','true');
  const disabled=new Map([...dialog.querySelectorAll('button,input,select')].map(el=>[el,el.disabled]));
  for(const el of disabled.keys())el.disabled=true;$('v2Close').disabled=false;
  $('v2CancelImport').hidden=!current.cancellable;$('v2CancelImport').disabled=false;notify(message);
  const cancelWorker=()=>stopWorker(taskSignal.reason);taskSignal.addEventListener('abort',cancelWorker,{once:true});
  try{await new Promise(resolve=>requestAnimationFrame(resolve));taskSignal.throwIfAborted();await action(taskSignal);}
  catch(error){notify(error?.message||String(error),error?.name!=='AbortError');}
  finally{taskSignal.removeEventListener('abort',cancelWorker);if(activeJob===current)activeJob=null;busy=false;dialog.removeAttribute('aria-busy');for(const el of dialog.querySelectorAll('button,input,select'))el.disabled=disabled.get(el)||false;$('v2CancelImport').hidden=true;pilotControls();arenaControls();}
 }
 on($('v2CancelImport'),'click',cancelImport);
 function activate(name){tab=name;for(const b of dialog.querySelectorAll('[data-v2-tab]')){const active=b.dataset.v2Tab===name;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;$('v2Panel'+b.dataset.v2Tab).hidden=!active;}
  $('v2MobileActions').hidden=name!=='Setup';
  if(name==='Saves')refreshSaves().catch(error=>notify(error.message,true));if(name==='Watch')refreshWatch();
 }
 function drawFaction(team,key){
  const faction=factions.find(f=>f.key===key),design=VF2Assets.designs[key],canvas=$('v2Hull'+team),ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
  const custom=root.__factions?.get(key),allowed=design?.allowed||[...new Set((custom?.roster||[]).map(r=>r.blueprint.shipClass))],types=['fighter','destroyer','cruiser'].filter(type=>allowed.includes(type));
  if(!types.length&&allowed.length)types.push(allowed[0]);ctx.imageSmoothingEnabled=false;
  for(let i=0;i<types.length;i++){
   const type=types[i],bp=root.__shipyard.preset(key,type),cell=Math.min((canvas.width/types.length-26)/bp.width,139/bp.height),ox=canvas.width*(i+.5)/types.length-bp.width*cell/2,oy=84-bp.height*cell/2;
   for(const p of bp.parts)VFComponents.paintPart(ctx,p,ox+p.x*cell,oy+p.y*cell,cell,1,false,key,false,bp);
   ctx.fillStyle='#b4becd';ctx.font='18px system-ui';ctx.textAlign='center';ctx.fillText(type,canvas.width*(i+.5)/types.length,188);
  }
  $('v2Theme'+team).textContent=design?.theme||'Your original fleet';$('v2Faction'+team).textContent=key==='militia'?'Civilian fighters, workboats and patched haulers. Fighter to cruiser only: no capital ships.':key==='ancients'?'A fleet of relic capitals with physical emitter supports and finite weapon reserves.':design?design.weapon+'.':(custom?.description||'Build roster ships in Fleet Studio.');
  canvas.setAttribute('aria-label',(faction?.name||key)+': '+(design?.theme||'Your original fleet')+'. '+types.join(', ')+'. V3 component ships.');
 }
 function pilotControls(){for(const id of ['v2Agile','v2Wings']){$(id).disabled=$('v2Pilots').value==='classic';$(id).closest('label').title=$('v2Pilots').value==='classic'?'Choose individual pilots to enable this behavior.':'';}}
 function arenaControls(){const arena=$('v2OpenSpace').checked;for(const id of ['v2Wave0','v2Wave1','v2Concord']){$(id).disabled=arena;$(id).closest('label').title=arena?'Unavailable in open space.':'';}}
 function configFromForm(){const rules={...draftRules,simulationNext:$('v2SimulationNext').checked?VFSimulationNext.VERSION:undefined,thrusters:$('v2SimulationNext').checked?true:draftRules.thrusters,pilots:$('v2SimulationNext').checked?'tactical':$('v2Pilots').value,art:'components',components:true,effects:'effects-v2',flight:$('v2Flight').checked?'flight-v2':undefined};return{...($('v2OpenSpace').checked?{map:'open-space'}:{}),format:1,edition:'v3',defender:$('v2Defender').value,attacker:$('v2Attacker').value,seed:Number($('v2Seed').value),reinforceDefender:!$('v2OpenSpace').checked&&$('v2Wave0').checked,reinforceAttacker:!$('v2OpenSpace').checked&&$('v2Wave1').checked,production:$('v2Production').checked,agileFighters:$('v2Agile').checked,squadrons:$('v2Wings').checked,concordWarp:!$('v2OpenSpace').checked&&$('v2Concord').checked,rules};}
 function fillConfig(input){refreshFactions();const config=game.validateConfiguration(input);$('v2Defender').value=config.defender;$('v2Attacker').value=config.attacker;$('v2Seed').value=config.seed;
  draftRules=JSON.parse(JSON.stringify(config.rules));$('v2SimulationNext').checked=draftRules.simulationNext===VFSimulationNext.VERSION;$('v2Flight').checked=draftRules.flight==='flight-v2';$('v2Pilots').value=draftRules.pilots;pilotControls();
  for(const [id,key] of [['v2Wave0','reinforceDefender'],['v2Wave1','reinforceAttacker'],['v2Production','production'],['v2Agile','agileFighters'],['v2Wings','squadrons'],['v2Concord','concordWarp']])$(id).checked=config[key];$('v2OpenSpace').checked=config.map==='open-space';arenaControls();drawFaction(0,config.defender);drawFaction(1,config.attacker);
 }
 function refreshPresets(){const select=$('v2Preset'),selected=select.value;select.replaceChildren();for(const item of [...builtins,...readLocal(storage.presets)]){try{game.validateConfiguration(item.config);}catch{continue;}const option=document.createElement('option');option.value=item.id;option.textContent=item.name;select.append(option);}if([...select.options].some(o=>o.value===selected))select.value=selected;}
 function syncEdition(){const edition=game.configuration().edition;button.textContent='V3 Battle';button.dataset.active='true';root.querySelector('.brand small').textContent=edition==='v3'?'COMPONENT FLEETS / V3':'ARCHIVED BATTLE / '+edition.toUpperCase();}
 function openWorkspace(options={}){
  if(busy)return;
  const config=game.validateConfiguration(game.configuration());
  if(!dialog.open)lastFocus=document.activeElement;
  fillConfig(config);refreshPresets();notify('');activate(options.setup?'Setup':tab);
  if(!dialog.open)dialog.showModal();dialog.scrollTop=0;dialog.querySelector('.v2-work-body').scrollTop=0;
 }
 on(button,'click',()=>openWorkspace());
 on(root,'vf-open-battle-setup',event=>openWorkspace(event.detail));
 on($('v2Close'),'click',()=>{cancelImport();dialog.close();});on(dialog,'close',()=>{cancelImport();lastFocus?.focus({preventScroll:true});});
 on(dialog,'cancel',event=>{if(busy){event.preventDefault();cancelImport();}});
 on(dialog,'keydown',event=>{event.stopPropagation();if(event.key==='Escape'&&busy){event.preventDefault();cancelImport();}});
 on(dialog.querySelector('.v2-work-tabs'),'click',event=>{const b=event.target.closest('[data-v2-tab]');if(b&&!busy)activate(b.dataset.v2Tab);});
 on(dialog.querySelector('.v2-work-tabs'),'keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const tabs=[...dialog.querySelectorAll('[data-v2-tab]')],index=tabs.indexOf(document.activeElement),next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[next].focus();activate(tabs[next].dataset.v2Tab);});
 for(const team of [0,1])on($(team?'v2Attacker':'v2Defender'),'change',event=>drawFaction(team,event.target.value));
 on($('v2Pilots'),'change',pilotControls);on($('v2OpenSpace'),'change',()=>{if($('v2OpenSpace').checked)$('v2Production').checked=true;arenaControls();});
 on($('v2Swap'),'click',()=>{const old=$('v2Defender').value;$('v2Defender').value=$('v2Attacker').value;$('v2Attacker').value=old;drawFaction(0,$('v2Defender').value);drawFaction(1,$('v2Attacker').value);});
 on($('v2RandomSeed'),'click',()=>{$('v2Seed').value=crypto.getRandomValues(new Uint32Array(1))[0];});
 on($('v2Setup'),'submit',event=>{event.preventDefault();const config=configFromForm();job('Preparing your fleets…',async()=>{await game.start(config);notify('New battle started.');dialog.close();});});
 on($('v2UsePreset'),'click',()=>{const preset=[...builtins,...readLocal(storage.presets)].find(p=>p.id===$('v2Preset').value);if(preset){try{fillConfig(preset.config);notify('Setup loaded. Start a new battle when ready.');}catch(error){notify(error.message,true);}}});
 on($('v2SavePreset'),'click',()=>{try{const config=game.validateConfiguration(configFromForm()),name=$('v2PresetName').value.trim()||'My battle setup',items=readLocal(storage.presets);items.push({id:uid(),name,config});writeLocal(storage.presets,items);refreshPresets();$('v2Preset').value=items.at(-1).id;notify('Battle setup saved.');}catch(error){notify(error.message,true);}});
 on($('v2DeletePreset'),'click',()=>{try{if(builtins.some(p=>p.id===$('v2Preset').value)){notify('Included setups stay available. Save a personal setup to customize it.');return;}writeLocal(storage.presets,readLocal(storage.presets).filter(p=>p.id!==$('v2Preset').value));refreshPresets();notify('Setup removed.');}catch(error){notify(error.message,true);}});

 function openDatabase(){if(database)return database;database=new Promise((resolve,reject)=>{
  if(!globalThis.indexedDB){reject(new Error('Saved slots are unavailable here. Export a battle instead.'));return;}
  let failed=false;const fail=message=>{failed=true;reject(new Error(message));};
  const request=indexedDB.open('voidfront.battles.v2',1);
  request.onupgradeneeded=()=>{const db=request.result;db.createObjectStore('meta',{keyPath:'id'});db.createObjectStore('data',{keyPath:'id'});};
  request.onsuccess=()=>{if(failed)request.result.close();else resolve(request.result);};request.onerror=()=>fail('Could not open saved battles. Export a battle instead.');request.onblocked=()=>fail('Another tab is holding saved battle storage. Close it and retry.');
 });const current=database;current.catch(()=>{if(database===current)database=null;});return current;}
 async function databaseRead(store,key){const db=await openDatabase();return new Promise((resolve,reject)=>{const request=key===undefined?db.transaction(store).objectStore(store).getAll():db.transaction(store).objectStore(store).get(key);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(new Error('Could not read saved battles.'));});}
 async function databaseWrite(meta,bytes,remove=false){const db=await openDatabase();return new Promise((resolve,reject)=>{const tx=db.transaction(['meta','data'],'readwrite');if(remove){tx.objectStore('meta').delete(meta.id);tx.objectStore('data').delete(meta.id);}else{tx.objectStore('meta').put(meta);tx.objectStore('data').put({id:meta.id,bytes});}tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(new Error('Battle storage is full or unavailable. Export a copy instead.'));});}
 function stopWorker(error=new Error('Battle closed.')){
  clearTimeout(workerTimer);workerTimer=null;worker?.terminate();worker=null;workerReady=null;
  const reject=rejectReady;rejectReady=null;if(reject)reject(error);
  for(const task of requests.values())task.reject(error);requests.clear();
 }
 function createWorker(){
  if(workerReady)return workerReady;
  workerReady=new Promise((resolve,reject)=>{rejectReady=reject;let url;
   try{
    const source='('+VF2Core.compressionWorker.toString()+')('+VF2Core.readBounded.toString()+','+VFSaveCodec.workerSource()+')';
    url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));worker=new Worker(url);const currentWorker=worker;
    workerTimer=setTimeout(()=>{if(worker===currentWorker)stopWorker(new Error('Battle worker did not start. Retry the operation.'));},15000);
    worker.onmessage=event=>{
     if(worker!==currentWorker)return;
     if(event.data.ready){clearTimeout(workerTimer);workerTimer=null;rejectReady=null;resolve();return;}
     const task=requests.get(event.data.id);if(!task)return;requests.delete(event.data.id);
     if(event.data.error){const error=new Error(event.data.error);error.code=event.data.code;task.reject(error);}
     else task.resolve(event.data.doc||new Uint8Array(event.data.bytes));
    };
    worker.onerror=event=>{event.preventDefault();if(worker!==currentWorker)return;stopWorker(new Error('Battle worker failed. Retry the operation.'));};
    worker.onmessageerror=()=>{if(worker===currentWorker)stopWorker(new Error('Battle worker response could not be read. Retry the operation.'));};
   }catch(error){rejectReady=null;worker?.terminate();worker=null;reject(error);}
   finally{if(url)URL.revokeObjectURL(url);}
  });
  // Failed initialization must not cache a rejected promise forever.
  const current=workerReady;current.catch(()=>{if(workerReady===current)workerReady=null;});return current;
 }
 function workerTask(bytes,kind,limits){return new Promise((resolve,reject)=>{
  const id=++serial;requests.set(id,{resolve,reject});
  try{worker.postMessage({id,kind,bytes:bytes.buffer,limits},[bytes.buffer]);}
  catch(error){requests.delete(id);stopWorker(error);reject(error);}
 });}
 async function gzip(bytes,kind){
  const Transform=kind==='compress'?globalThis.CompressionStream:globalThis.DecompressionStream;
  if(typeof Transform!=='function'){if(kind==='compress')return bytes;throw new Error('This browser cannot open gzip saves. Use an uncompressed JSON save.');}
  try{await createWorker();}catch{
   const stream=new Blob([bytes]).stream().pipeThrough(new Transform('gzip'));
   return kind==='decompress'?VF2Core.readBounded(stream,importLimits.maxOutputBytes):new Uint8Array(await new Response(stream).arrayBuffer());
  }
  // Once transferred, failures are explicit. A detached input cannot be retried.
  return workerTask(bytes,kind,importLimits);
 }
 async function unpack(bytes,taskSignal){
  taskSignal.throwIfAborted();const limits=VFSaveCodec.importLimits(importLimits);
  if(bytes.byteLength>limits.maxInputBytes)throw new Error('Battle file exceeds the import input byte limit ('+(limits.maxInputBytes/1048576).toFixed(2)+' MiB). Increase importLimits for a trusted larger battle.');
  try{await createWorker();}catch(error){taskSignal.throwIfAborted();
   let stream=new Blob([bytes]).stream();if(bytes[0]===31&&bytes[1]===139){if(typeof DecompressionStream!=='function')throw new Error('This browser cannot open gzip saves. Use an uncompressed JSON save.');stream=stream.pipeThrough(new DecompressionStream('gzip'));}
   const content=await VF2Core.readBounded(stream,limits.maxOutputBytes,taskSignal);taskSignal.throwIfAborted();
   return VFSaveCodec.decode(new TextDecoder('utf-8',{fatal:true}).decode(content),limits);
  }
  taskSignal.throwIfAborted();return workerTask(bytes,'import',limits);
 }
 async function importFile(file,taskSignal){
  if(file.size>importLimits.maxInputBytes)throw new Error('Battle file exceeds the import input byte limit ('+(importLimits.maxInputBytes/1048576).toFixed(2)+' MiB). Increase importLimits for a trusted larger battle.');
  const bytes=await VF2Core.readBounded(file.stream(),importLimits.maxInputBytes,taskSignal);
  return unpack(bytes,taskSignal);
 }
 function describe(doc){const c=doc.globals.factionChoice,edition={v1:'V1',v2:'V2',v3:'V3'}[doc.globals.extras?.v2?.edition]||'V1';return edition+' · '+(doc.globals.extras?.customFactions?.find(f=>f.id===c[0])?.name||factions.find(f=>f.key===c[0])?.name||c[0])+' vs '+(doc.globals.extras?.customFactions?.find(f=>f.id===c[1])?.name||factions.find(f=>f.key===c[1])?.name||c[1]);}
 async function packCurrent(){const doc=await game.capture(),bytes=await gzip(new TextEncoder().encode(VFSaveCodec.encode(doc)),'compress');return{doc,bytes};}
 const fileDownload=(bytes,name)=>{const url=URL.createObjectURL(new Blob([bytes],{type:bytes[0]===31&&bytes[1]===139?'application/gzip':'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);};
 async function refreshSaves(){const host=$('v2SavedList');try{const items=(await databaseRead('meta')).sort((a,b)=>b.at-a.at);host.replaceChildren();if(!items.length){const p=document.createElement('p');p.className='v2-empty';p.textContent='Your saved battles will appear here.';host.append(p);}
  for(const item of items){const row=document.createElement('article');row.className='v2-save-card';const info=document.createElement('div'),name=document.createElement('h4'),detail=document.createElement('p'),time=document.createElement('small');name.textContent=item.name;detail.textContent=item.description;time.textContent=new Date(item.at).toLocaleString()+' · '+Math.floor(item.sim/60)+':'+String(Math.floor(item.sim%60)).padStart(2,'0')+' in battle · '+(item.size/1048576).toFixed(2)+' MB';info.append(name,detail,time);const actions=document.createElement('div');actions.className='v2-card-actions';
   for(const [label,action] of [['Resume',async taskSignal=>{const data=await databaseRead('data',item.id);if(!data)throw new Error('Saved battle data is missing.');await game.load(await unpack(new Uint8Array(data.bytes),taskSignal),{signal:taskSignal,importLimits});notify('Battle restored and paused. Press Resume to continue.');dialog.close();}],['Export',async()=>{const data=await databaseRead('data',item.id);if(!data)throw new Error('Saved battle data is missing.');fileDownload(new Uint8Array(data.bytes),'Voidfront_'+item.id+'.vfb');notify('Saved battle exported.');}],['Remove',async()=>{await databaseWrite(item,null,true);await refreshSaves();notify('Saved battle removed.');}]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',label+' '+item.name);on(b,'click',()=>job(label==='Resume'?'Restoring the battle…':label==='Export'?'Preparing export…':'Removing save…',action,{cancellable:label==='Resume'}));actions.append(b);}
   row.append(info,actions);host.append(row);
  }
 }catch(error){host.replaceChildren();const p=document.createElement('p');p.className='v2-empty';p.textContent=error.message;host.append(p);}}
 on($('v2SaveBattle'),'click',()=>job('Saving this moment…',async()=>{const {doc,bytes}=await packCurrent(),item={id:uid(),name:$('v2SaveName').value.trim()||'Battle of Concord',description:describe(doc),at:Date.now(),sim:doc.savedAt.sim,size:bytes.byteLength};await databaseWrite(item,bytes.buffer);await refreshSaves();notify('Battle saved. Your fleets can keep fighting.');}));
 on($('v2Export'),'click',()=>job('Preparing your battle file…',async()=>{const {bytes}=await packCurrent();fileDownload(bytes,'Voidfront_battle_'+Date.now()+'.vfb');notify('Battle exported.');}));
 on($('v2Import'),'change',event=>{const file=event.target.files[0];if(!file)return;job('Reading the battle file…',async taskSignal=>{
  const doc=await importFile(file,taskSignal);taskSignal.throwIfAborted();await game.load(doc,{signal:taskSignal,importLimits});notify('Battle imported and paused. Press Resume to continue.');dialog.close();
 },{cancellable:true}).finally(()=>{event.target.value='';});});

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
 function dispose(){abort.abort();clearInterval(timer);cancelImport();stopWorker();database?.then(db=>db.close()).catch(()=>{});}
 root.__v2UI={open:openWorkspace,dispose,importLimits(value){if(value!==undefined){if(busy)throw new Error('Wait for the current operation before changing import limits.');importLimits=VFSaveCodec.importLimits(value);}return{...importLimits};},compression(){return{worker:!!worker,pending:requests.size};}};
 fillConfig(game.configuration());refreshPresets();syncEdition();
})();
