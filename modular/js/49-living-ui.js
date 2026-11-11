/* Contextual ship-system inspection, targeting and construction overlays. */
(()=>{
 'use strict';
 const root=document.getElementById('vf'),C=VFComponents,abort=new AbortController(),$=id=>document.getElementById(id),on=(el,type,fn)=>el.addEventListener(type,fn,{signal:abort.signal});
 const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
 const state=()=>root.__test.state();
 const living=()=>root.__shipSystems.enabled();
 root.dataset.living=String(living());
 const controls=make('div',undefined,'living-view-controls'),label=make('label','Ship view '),view=make('select');view.id='livingShipView';view.setAttribute('aria-label','Ship view');
 for(const [value,text]of [['auto','Auto interiors'],['exterior','Armored exteriors'],['interior','Open interiors']]){const o=make('option',text);o.value=value;view.append(o);}label.append(view);controls.append(label);
 const inspect=make('button','Inspect systems');inspect.type='button';inspect.id='livingInspect';inspect.setAttribute('aria-haspopup','dialog');inspect.setAttribute('aria-controls','livingSystemsDialog');controls.append(inspect);root.querySelector('.obs-viewing').append(controls);
 const dock=make('button','Systems');dock.id='livingDockSystems';dock.type='button';dock.setAttribute('aria-haspopup','dialog');root.querySelector('.film-dock').append(dock);
 view.value=root.__living.options.roomView||'auto';on(view,'change',()=>{root.__living.setRoomView(view.value);});
 const dialog=make('dialog',undefined,'living-systems-dialog');dialog.id='livingSystemsDialog';dialog.setAttribute('aria-labelledby','livingSystemsTitle');
 dialog.innerHTML='<header><div><span class="obs-kicker">SHIP SYSTEMS</span><h2 id="livingSystemsTitle">Inside the hull</h2></div><button id="livingSystemsClose" type="button">Close ×</button></header><div class="living-target-row"><label for="livingShipSelect">Vessel</label><select id="livingShipSelect"></select><span id="livingShipSummary"></span></div><div class="living-systems-grid"><div class="living-blueprint-wrap"><canvas id="livingBlueprint" width="1000" height="700" role="img" aria-label="Physical ship layout; choose a component using the adjacent list"></canvas><p>Doors follow connected floor space. Dark rooms have lost service.</p></div><section class="living-component-panel" aria-label="Installed equipment"><div id="livingPartList" role="group" aria-label="Choose a component"></div><div id="livingComponentDetail" aria-live="polite"></div></section></div><footer><div class="living-priorities" role="group" aria-label="Target a system category"><button type="button" data-priority="weapons">Suppress weapons</button><button type="button" data-priority="propulsion">Disable engines</button><button type="button" data-priority="power">Disrupt power</button></div><button id="livingTargetPart" class="obs-primary" type="button">Aim at this component</button><p id="livingTargetNotice" role="status">Shields and intervening armor still intercept every shot.</p></footer>';
 root.append(dialog);
 let previousFocus=null,wasPaused=true,attackers=[],actor=null,report=null,selectedPart=-1,transform=null,openSession=false;
 function currentActors(){return state().ships.filter(s=>s.alive&&s.componentState&&!s.transit);}
 function selectPart(i){selectedPart=i;for(const button of $('livingPartList').children)button.setAttribute('aria-pressed',String(Number(button.dataset.part)===i));$('livingTargetPart').disabled=!attackers.some(id=>state().ships.some(s=>s.id===id&&s.alive&&s.team!==actor.team))||report.parts[i].health<.25;const p=actor.model.blueprint.parts[i],r=report.parts[i],status=root.__fleetWarfare?.enabled()?root.__fleetWarfare.condition(r.health,r.power).replace(/^./,c=>c.toUpperCase()):r.health<.25?'Destroyed':r.isolated?'Isolated / no power':'Operational';$('livingComponentDetail').replaceChildren(make('strong',C.catalog[p.kind].name),make('p',status+' · '+Math.round(r.health*100)+'% integrity'),make('p','Power '+Math.round(r.power*100)+'% · '+Math.round(r.energy)+' stored energy · '+Math.floor(r.ammo)+' accessible ammunition'));draw();}
 function draw(){
  if(!actor)return;const canvas=$('livingBlueprint'),g=canvas.getContext('2d'),v=actor.vox||actor.model,pic=VFRoomArt.bake(v,C,(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;},actor.componentState.health);
  const w=canvas.width,h=canvas.height;let minX=v.nx,minY=v.ny,maxX=0,maxY=0;for(let i=0;i<v.top.length;i++)if(v.top[i]>=0){minX=Math.min(minX,i%v.nx);maxX=Math.max(maxX,i%v.nx);minY=Math.min(minY,(i/v.nx)|0);maxY=Math.max(maxY,(i/v.nx)|0);}if(minX>maxX){minX=minY=0;maxX=v.nx-1;maxY=v.ny-1;}
  const sx=minX*24,sy=minY*24,sw=(maxX-minX+1)*24+20,sh=(maxY-minY+1)*24+20;g.fillStyle='#101b20';g.fillRect(0,0,w,h);const scale=Math.min((w-70)/sw,(h-70)/sh),x=(w-sw*scale)/2,y=(h-sh*scale)/2;g.imageSmoothingEnabled=true;g.drawImage(pic.canvas,sx,sy,sw,sh,x,y,sw*scale,sh*scale);transform={x:x+(10-sx)*scale,y:y+(10-sy)*scale,cell:24*scale};
  if(selectedPart>=0){const part=actor.model.blueprint.parts[selectedPart],size=C.size(part);g.strokeStyle='#f3d294';g.lineWidth=3;g.strokeRect(transform.x+part.x*transform.cell,transform.y+part.y*transform.cell,size.w*transform.cell,size.h*transform.cell);}
  canvas.setAttribute('aria-label',actor.vesselName+' physical interior. '+(selectedPart>=0?C.catalog[actor.model.blueprint.parts[selectedPart].kind].name+' selected.':''));
 }
 function refresh(){
  actor=currentActors().find(s=>s.id===Number($('livingShipSelect').value));if(!actor)return;report=root.__shipSystems.inspect(actor.id);if(!report)return;
  const bp=actor.model.blueprint;$('livingSystemsTitle').textContent=actor.vesselName||bp.name;$('livingShipSummary').textContent=report.networks.length+' service network'+(report.networks.length===1?'':'s')+' · '+bp.parts.length+' installed parts';
  const list=$('livingPartList');list.replaceChildren();
  for(let i=0;i<bp.parts.length;i++)if(!['frame','corridor','armor','heavyArmor'].includes(bp.parts[i].kind)){const p=bp.parts[i],r=report.parts[i],button=make('button',undefined,'living-part');button.type='button';button.dataset.part=i;button.append(make('span',C.catalog[p.kind].name),make('small',root.__fleetWarfare?.enabled()?root.__fleetWarfare.condition(r.health,r.power).toUpperCase()+' · '+Math.round(r.power*100)+'% POWER':r.health<.25?'DESTROYED':r.isolated?'NO SERVICE':Math.round(r.power*100)+'% POWER'));button.dataset.status=r.health<.25?'lost':r.isolated?'isolated':'online';button.setAttribute('aria-pressed','false');on(button,'click',()=>selectPart(i));list.append(button);}
  const canAttack=attackers.some(id=>state().ships.some(s=>s.id===id&&s.alive&&s.team!==actor.team));for(const button of dialog.querySelectorAll('[data-priority],#livingTargetPart'))button.disabled=!canAttack;
  $('livingTargetNotice').textContent=canAttack?'Selected ships can aim at equipment. Shields and intervening armor still intercept.':'Inspecting this vessel. Select ships from the opposing fleet to issue targeting orders.';
  const first=Number(list.firstElementChild?.dataset.part);selectedPart=-1;if(Number.isInteger(first)&&list.firstElementChild)selectPart(first);else draw();
 }
 function close(){if(!openSession)return;openSession=false;if(dialog.open)dialog.close();root.__studio.pause(wasPaused);previousFocus?.isConnected&&previousFocus.focus({preventScroll:true});}
 function open(){
  if(!living())return;previousFocus=document.activeElement;wasPaused=root.__studio.paused();root.__studio.pause(true);attackers=root.__shipSystems.selected();const actors=currentActors(),selected=actors.find(s=>attackers.includes(s.id)),enemy=selected&&actors.find(s=>s.team!==selected.team);
  const select=$('livingShipSelect');select.replaceChildren();for(const s of actors){const option=make('option',(s.team===0?'A · ':'B · ')+(s.vesselName||s.model.blueprint.name));option.value=s.id;select.append(option);}select.value=String(selected?.id||enemy?.id||actors[0]?.id||'');openSession=true;refresh();dialog.showModal();$('livingSystemsClose').focus();
 }
 on(inspect,'click',open);on(dock,'click',open);on($('livingSystemsClose'),'click',close);on(dialog,'cancel',e=>{e.preventDefault();close();});on(dialog,'close',()=>{if(!dialog.open)close();});on(dialog,'keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();}});on($('livingShipSelect'),'change',refresh);
 on($('livingBlueprint'),'click',e=>{if(!transform||!actor)return;const canvas=e.currentTarget,r=canvas.getBoundingClientRect(),scale=Math.min(r.width/canvas.width,r.height/canvas.height),left=r.left+(r.width-canvas.width*scale)/2,top=r.top+(r.height-canvas.height*scale)/2,x=(e.clientX-left)/scale,y=(e.clientY-top)/scale,gx=Math.floor((x-transform.x)/transform.cell),gy=Math.floor((y-transform.y)/transform.cell),v=actor.vox||actor.model;if(gx<0||gy<0||gx>=v.nx||gy>=v.ny)return;const i=actor.model.partAt[gx+gy*v.nx];if(i>=0)selectPart(i);});
 async function issue(options){try{await root.__shipSystems.target(actor.id,{...options,attackers});close();}catch(error){$('livingTargetNotice').textContent=error.message;}}
 for(const button of dialog.querySelectorAll('[data-priority]'))on(button,'click',()=>issue({priority:button.dataset.priority}));on($('livingTargetPart'),'click',()=>{if(selectedPart>=0)issue({partIndex:selectedPart});});
 // Construction overlays use the same topology model, without game actors.
 const yardControls=make('label','Preview '),yardView=make('select');yardView.id='yardLivingView';yardView.setAttribute('aria-label','Shipyard preview overlay');for(const [value,text]of [['build','Build view'],['rooms','Room interiors'],['routes','Service routes'],['mass','Mass & thrust']]){const option=make('option',text);option.value=value;yardView.append(option);}yardControls.append(yardView);root.querySelector('#shipyardDialog .yard-tools')?.append(yardControls);
 let yardCache=null;
 on(yardView,'change',()=>root.__shipyardUI.invalidate());
 on(root,'vf-yard-draw',event=>{
  const {context:g,draft,report,transform:t}=event.detail;if(yardView.value==='build'||!report.valid)return;
  const signature=JSON.stringify(draft);if(!yardCache||yardCache.signature!==signature){const model=C.compile(draft),graph=VFShipSystems.topology(model,model,C),pic=VFRoomArt.bake(model,C,(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;},draft.parts.map(()=>1));yardCache={signature,model,graph,pic};}
  const {model,graph,pic}=yardCache;g.save();
  if(yardView.value==='rooms')g.drawImage(pic.canvas,10,10,model.nx*24,model.ny*24,t.x,t.y,model.nx*t.cell,model.ny*t.cell);
  if(yardView.value==='routes'){const colors=['#8ad5c8','#dfb77e','#b6a1d9','#8cbbd7','#d58c7b'];for(let i=0;i<graph.labels.length;i++)if(graph.labels[i]>=0){g.globalAlpha=.35;g.fillStyle=colors[graph.labels[i]%colors.length];g.fillRect(t.x+(i%model.nx)*t.cell,t.y+((i/model.nx)|0)*t.cell,t.cell,t.cell);}g.globalAlpha=1;}
  if(yardView.value==='mass'){const drive=C.propulsionCheck(draft),x=t.x+drive.cx*t.cell,y=t.y+drive.cy*t.cell;g.strokeStyle='#fff2b1';g.lineWidth=2;g.beginPath();g.arc(x,y,7,0,Math.PI*2);g.moveTo(x-11,y);g.lineTo(x+11,y);g.moveTo(x,y-11);g.lineTo(x,y+11);g.stroke();for(const p of draft.parts)if(p.kind==='thruster'){const d=C.size(p),x=t.x+(p.x+d.w/2)*t.cell,y=t.y+(p.y+d.h/2)*t.cell,a=p.rotation*Math.PI/2,ex=x+Math.cos(a)*t.cell*3,ey=y+Math.sin(a)*t.cell*3;g.strokeStyle='#8fddd7';g.beginPath();g.moveTo(x,y);g.lineTo(ex,ey);g.moveTo(ex-Math.cos(a-.5)*6,ey-Math.sin(a-.5)*6);g.lineTo(ex,ey);g.lineTo(ex-Math.cos(a+.5)*6,ey-Math.sin(a+.5)*6);g.stroke();}}
  g.restore();
 });
 on(root,'vf-battle-change',()=>{if(openSession){openSession=false;if(dialog.open)dialog.close();}root.dataset.living=String(living());});
 root.__livingUI={open,close,dispose(){if(openSession)close();abort.abort();dialog.remove();controls.remove();dock.remove();yardControls.remove();}};
})();
