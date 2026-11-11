/* The player-facing observatory. Curated scenes use the existing, validated
 * Fleet Studio scene API; this module owns presentation, never simulation. */
(() => {
 'use strict';
 const root = document.getElementById('vf');
 const game = root.__v3;
 const abort = new AbortController();
 const on = (node, name, handler) => node.addEventListener(name, handler, {signal: abort.signal});
 const $ = id => document.getElementById(id);
 const rules = {...game.configuration().rules, flight: 'flight-v2'};
 const scenarios = [
  {
   id: 'contact', number: '01', title: 'First contact', kind: 'CLOSE ENCOUNTER',
   factions: ['aegis', 'veyra'], seed: 54054, formation: 'wedge', distance: 1000,
   description: 'Two battleships lead their cruiser lines into contact. Fighter wings cross between measured battery salvos.',
   watch: 'Watch the heavy guns reload while the fighters cross the line. Follow a breach into the ship beneath the armor.',
   fleets: [0,1].map(()=>[['battleship',1],['cruiser',2],['destroyer',3],['frigate',4],['fighter',14]])
  },
  {
   id: 'relic', number: '02', title: 'Against the swarm', kind: 'RELICS / ORGANISMS',
   factions: ['ancients', 'xenohive'], seed: 92840, formation: 'line', distance: 1400,
   description: 'Four ancient capitals face a living fleet. Heavy beams, layered defenses and attacking wings test two very different doctrines.',
   watch: 'Follow the relic flagship through its firing cycle. Hold on the major failures as the swarm closes.',
   fleets: [[['flagship', 1], ['battleship', 1], ['cruiser', 2]], [['carrier', 1], ['cruiser', 2], ['destroyer', 4], ['fighter', 20]]]
  },
  {
   id: 'militia', number: '03', title: 'Scrap & steel', kind: 'CIVILIANS / MACHINES',
   factions: ['militia', 'machine'], seed: 79321, formation: 'cloud', distance: 900,
   description: 'Workboats and civilian wings take on a machine battle line. Separated stores and backup systems keep damaged hulls fighting.',
   watch: 'The machines have no shields. Watch material break away only where their lattice loses its connections.',
   fleets: [[['cruiser', 1], ['destroyer', 2], ['frigate', 4], ['fighter', 18]], [['cruiser', 2], ['destroyer', 2], ['frigate', 2], ['fighter', 8]]]
  },
  {
   id: 'armada', number: '04', title: 'Grand armada', kind: 'A THOUSAND SHIPS',
   factions: ['aegis', 'veyra'], seed: 1048576, formation: 'cloud', distance: 900,
   description: 'Two complete armadas. Eight capital ships, twenty-four destroyers, eighty frigates and four hundred fighters on each side.',
   watch: 'Follow a frontline exchange, change either fleet’s stance, then pull back to see the whole armada.',
   fleets: [0,1].map(()=>[['cruiser',8],['destroyer',24],['frigate',80],['fighter',100],['fighter',100],['fighter',100],['fighter',100]])
  }
 ];
 const factions = new Map(game.factions().map(f => [f.key, f.name]));
 const name = key => factions.get(key) || key;
 const count = scene => scene.fleets.reduce((n, fleet) => n + fleet.reduce((sum, row) => sum + row[1], 0), 0);
 const node = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
 };
 const makeButton = (text, className, handler) => {
  const button = node('button', className, text);
  button.type = 'button';
  on(button, 'click', handler);
  return button;
 };
 const arrow = () => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('obs-arrow');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', 'M6 18 18 6M6 6h12v12');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.5');
  svg.append(path);
  return svg;
 };
 let selected = scenarios[0], previousFocus = null, wasPaused = false, busy = false;
 let sessionOpen = false, disposed = false, selectedTab = 'watch', modern = root.classList.contains('ux-v2');
 root.classList.add('observatory');
 root.dataset.observerTab = selectedTab;

 // Keep all original controls and handlers. The record is intentionally one
 // disclosure deeper than staging and viewing, and remains expanded in legacy UI.
 const aside = root.querySelector('aside');
 const originalWatch = [...aside.children].filter(el => el.dataset.commandPanel?.split(' ').includes('watch'));
 const record = node('details', 'obs-record');
 record.dataset.commandPanel = 'watch';
 record.open = !modern;
 record.append(node('summary', '', 'Theater & battle record'));
 record.append(...originalWatch);
 aside.prepend(record);

 const discover = node('section', 'obs-discover');
 discover.dataset.commandPanel = 'watch';
 discover.innerHTML = '<div class="obs-kicker"><span class="obs-signal" aria-hidden="true"></span> FLEET WARFARE / THE OBSERVATORY</div><h2>Fleet against fleet.<br>Nothing scripted.</h2><p class="obs-lede">Build the encounter. Watch it unfold.</p><div class="obs-section-label"><span>CHOOSE AN ENCOUNTER</span><span>01—04</span></div><div class="obs-encounters"></div>';
 for (const scene of scenarios) {
  const button = makeButton('', 'obs-encounter', () => open(scene.id));
  button.dataset.observerScene = scene.id;
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-controls', 'observatoryDialog');
  button.append(node('span', 'obs-index', scene.number));
  const copy = node('span', 'obs-encounter-copy');
  copy.append(node('strong', '', scene.title), node('small', '', `${count(scene)} ships · ${scene.kind.toLowerCase()}`));
  button.append(copy, arrow());
  discover.querySelector('.obs-encounters').append(button);
 }
 discover.append(makeButton('Create your own matchup →', 'obs-text-button', () => root.dispatchEvent(new CustomEvent('vf-open-battle-setup', {detail: {setup: true}}))));
 aside.prepend(discover);

 const viewing = node('section', 'obs-viewing');
 viewing.dataset.commandPanel = 'watch';
 viewing.innerHTML = '<div class="obs-section-label">YOUR SEAT IN THE BATTLE</div><p id="observerWatchHint">30× is the cinematic pace. Use 1× for slow naval time, or follow a command ship.</p>';
 const watchActions = root.querySelector('.watch-actions');
 watchActions.classList.add('obs-watch-actions');
 viewing.append(watchActions);
 const framing = node('div', 'obs-framing');
 framing.setAttribute('role', 'group');
 framing.setAttribute('aria-label', 'Director framing');
 for (const [mode, label] of [['cinematic', 'Director'], ['context', 'Fleet view'], ['close', 'Close-up']]) {
  const button = makeButton(label, '', () => {
   setFraming(mode);
   root.__living.watch(true);
  });
  button.id = mode === 'close' ? 'observerFramingClose' : mode === 'cinematic' ? 'observerFramingDirector' : 'observerFramingFleet';
  button.dataset.framing = mode;
  button.setAttribute('aria-pressed', String(mode === 'context'));
  framing.append(button);
 }
 viewing.append(framing);
 const soundToggle=makeButton('Sound off','obs-sound-toggle',()=>{
  $('sound').checked=!$('sound').checked;
  $('sound').dispatchEvent(new Event('change',{bubbles:true}));
 });
 soundToggle.id='observerSound';soundToggle.setAttribute('aria-pressed','false');
 const quickStage=makeButton('Stage a battle','',()=>open(selected.id));quickStage.id='observerQuickStage';
 root.querySelector('.film-dock').append(soundToggle,quickStage);
 discover.after(viewing);

 const opener = makeButton('Stage a battle', 'obs-stage-button', () => open(selected.id));
 opener.id = 'observatoryOpen';
 opener.setAttribute('aria-haspopup', 'dialog');
 opener.setAttribute('aria-controls', 'observatoryDialog');
 root.querySelector('.tops').prepend(opener);
 const nav = root.querySelector('.atlas-nav');
 const playing = node('span', 'obs-now-playing', 'LIVE THEATER');
 playing.id = 'observerNowPlaying';
 root.querySelector('.film-heading').append(playing);
 const panelToggle = makeButton('Hide panel', 'obs-panel-toggle', () => setPanel(root.classList.contains('obs-immersive')));
 panelToggle.id = 'observerPanelToggle';
 panelToggle.setAttribute('aria-controls', 'commandDeck');
 panelToggle.setAttribute('aria-expanded', 'true');
 nav.append(panelToggle);

 const dialog = node('dialog', 'obs-dialog');
 dialog.id = 'observatoryDialog';
 dialog.setAttribute('aria-labelledby', 'observerTitle');
 dialog.innerHTML = `
  <header class="obs-dialog-header"><div class="obs-kicker">VOIDFRONT <span>/</span> ENCOUNTER ARCHIVE</div><button id="observerClose" type="button" aria-label="Close encounter archive">Close ×</button></header>
  <div class="obs-dialog-intro"><div><p class="obs-kicker">A FLEET BATTLE SANDBOX</p><h2 id="observerTitle">Set the void<br>in motion.</h2></div><p>Choose who meets.<br> The ships decide what happens next.</p></div>
  <div class="obs-staging"><div class="obs-scene-index" role="group" aria-label="Choose an encounter"></div><section class="obs-scene-detail" aria-labelledby="observerSceneTitle"><div class="obs-preview-heading"><span id="observerSceneKind"></span><span>FLEET ASSEMBLY / LIVE DESIGNS</span></div><canvas id="observerPreview" width="1100" height="430" role="img"></canvas><div class="obs-scene-copy"><div><span class="obs-kicker" id="observerSceneCount"></span><h3 id="observerSceneTitle"></h3><p id="observerSceneDescription"></p><p id="observerSceneWatch" class="obs-watch-note"></p></div><div class="obs-seed"><label for="observerSeed">BATTLE SEED</label><input id="observerSeed" type="number" min="0" max="4294967295" step="1" required><small>Same fleets. Same seed.<br>Repeat the encounter.</small></div></div></section></div>
  <footer class="obs-launch"><div><strong>Real ships. Real consequences.</strong><span>Replaces the current battle. Save it first to keep your place.</span><div class="obs-launch-preferences"><label><input id="observerCinema" type="checkbox" checked> Cinema view</label><label><input id="observerAudio" type="checkbox" checked> Battle audio</label></div></div><div class="obs-launch-actions"><button id="observerCustom" type="button">Custom battle</button><button id="observerLaunch" type="button" class="obs-primary">Launch encounter <span aria-hidden="true">↗</span></button></div><p id="observerStatus" role="status" aria-live="polite"></p></footer>`;
 dialog.querySelector('#observerLaunch span').replaceWith(arrow());
 root.append(dialog);
 for (const scene of scenarios) {
  const button = makeButton('', 'obs-scene-choice', () => choose(scene));
  button.dataset.scene = scene.id;
  button.setAttribute('aria-pressed', 'false');
  button.append(node('span', 'obs-index', scene.number));
  const copy = node('span', '');
  copy.append(node('small', '', scene.kind), node('strong', '', scene.title), node('span', '', `${name(scene.factions[0])} / ${name(scene.factions[1])}`));
  button.append(copy);
  dialog.querySelector('.obs-scene-index').append(button);
 }

 function configuration(scene, seed) {
  return game.validateConfiguration({
   format: 1, edition: 'v3', map: 'open-space', defender: scene.factions[0], attacker: scene.factions[1], seed,
   production: false, reinforceDefender: false, reinforceAttacker: false,
   agileFighters: true, squadrons: true, concordWarp: false, rules: {...rules,...(rules.fleetWarfare?{stances:root.__fleetWarfareUI?.stances()||rules.stances}:{})},
   scene: {version: 1, formation: scene.formation, distance: scene.distance,
    teams: scene.fleets.map((fleet, team) => fleet.map(([type, amount], row) => ({
     id: type+'-'+row, count: amount, blueprint: root.__shipyard.presetForRules(scene.factions[team], type,rules)
    })))}
  });
 }

 // A static assembly view made from the actual authored component blueprints.
 // It is not a promised combat outcome, and has no per-frame work or image fetches.
 function drawPreview(scene) {
  const canvas = $('observerPreview'), ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#080d10'; ctx.fillRect(0, 0, w, h);
  let random = 17041;
  for (let i = 0; i < 160; i++) {
   random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
   const x = random / 4294967296 * w;
   random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
   ctx.fillStyle = i % 5 ? '#45515a' : '#a8b3b6';
   ctx.fillRect(x, random / 4294967296 * h, i % 5 ? 1 : 1.5, 1);
  }
  ctx.strokeStyle = '#263036'; ctx.lineWidth = 1; ctx.setLineDash([3, 9]);
  ctx.beginPath(); ctx.moveTo(w / 2, 45); ctx.lineTo(w / 2, h - 45); ctx.stroke(); ctx.setLineDash([]);
  ctx.imageSmoothingEnabled = false;
  for (let team = 0; team < 2; team++) {
   const key = scene.factions[team], fleet = scene.fleets[team];
   const featured = fleet[0][0];
   const positions = [{x: team ? 790 : 310, y: 205, size: 260, type: featured}];
   const escort = fleet.find(([type]) => type === 'destroyer')?.[0] || fleet.at(-1)[0];
   positions.push({x: team ? 955 : 145, y: 117, size: 115, type: escort}, {x: team ? 955 : 145, y: 286, size: 115, type: escort});
   for (const position of positions) {
    const bp = root.__shipyard.presetForRules(key, position.type,rules);
    const bounds = bp.parts.reduce((box, part) => {
     const size = VFComponents.size(part);
     return {left: Math.min(box.left, part.x), top: Math.min(box.top, part.y), right: Math.max(box.right, part.x + size.w), bottom: Math.max(box.bottom, part.y + size.h)};
    }, {left: Infinity, top: Infinity, right: 0, bottom: 0});
    const cell = Math.min(position.size / (bounds.right - bounds.left), 170 / (bounds.bottom - bounds.top));
    const centerX = (bounds.left + bounds.right) / 2, centerY = (bounds.top + bounds.bottom) / 2;
    ctx.save(); ctx.translate(position.x, position.y);
    if (team) ctx.rotate(Math.PI);
    if(typeof VFCinematicArt!=='undefined'&&VFCinematicArt.enabled){
     const model=VFComponents.compile(bp),pic=root.__living.paint(model,team,false),sw=(bounds.right-bounds.left)*12,sh=(bounds.bottom-bounds.top)*12;
     ctx.imageSmoothingEnabled=true;
     ctx.drawImage(pic.canvas,10+bounds.left*12,10+bounds.top*12,sw,sh,-(bounds.right-bounds.left)*cell/2,-(bounds.bottom-bounds.top)*cell/2,(bounds.right-bounds.left)*cell,(bounds.bottom-bounds.top)*cell);
    }else for (const part of bp.parts) VFComponents.paintPart(ctx, part, (part.x - centerX) * cell, (part.y - centerY) * cell, cell, 1, false, key, false, bp);
    ctx.restore();
    ctx.fillStyle = team ? '#bd9da0' : '#91b9c4';
    ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(position.type.toUpperCase(), position.x, position.y + (position.size > 200 ? 102 : 62));
   }
   ctx.fillStyle = team ? '#d0aaa5' : '#a8c4cb'; ctx.textAlign = team ? 'right' : 'left';
   ctx.font = '12px ui-monospace, monospace';
   ctx.fillText(name(key).toUpperCase(), team ? w - 30 : 30, h - 22);
  }
  canvas.setAttribute('aria-label', `${name(scene.factions[0])} facing ${name(scene.factions[1])}. Actual ${scene.fleets.map(f => f.map(r => r[0]).join(', ')).join(' and ')} blueprints. ${count(scene)} ships total.`);
 }

 function choose(scene) {
  selected = scene;
  for (const button of dialog.querySelectorAll('[data-scene]')) button.setAttribute('aria-pressed', String(button.dataset.scene === scene.id));
  $('observerSceneKind').textContent = `${scene.number} / ${scene.kind}`;
  $('observerSceneCount').textContent = `${count(scene)} SHIPS · FINITE FLEETS · NO REINFORCEMENTS`;
  $('observerSceneTitle').textContent = scene.title;
  $('observerSceneDescription').textContent = scene.description;
  $('observerSceneWatch').textContent = scene.watch;
  $('observerSeed').value = scene.seed;
  $('observerStatus').textContent = '';
  drawPreview(scene);
 }

 function open(id) {
  if (busy || disposed) return;
  if (!dialog.open) {
   previousFocus = document.activeElement;
   wasPaused = root.__studio.paused();
   root.__studio.pause(true);
   sessionOpen = true;
  }
  choose(scenarios.find(scene => scene.id === id) || scenarios[0]);
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector(`[data-scene="${selected.id}"]`).focus({preventScroll: true});
 }

 function setPanel(visible) {
  root.classList.toggle('obs-immersive', !visible);
  panelToggle.setAttribute('aria-expanded', String(visible));
  panelToggle.textContent = visible ? 'Hide panel' : 'Show panel';
  // The engine already owns canvas sizing through its ResizeObserver.
 }
 function setFraming(mode) {
  root.__living.options.directorFraming = mode;
  for (const button of framing.children) button.setAttribute('aria-pressed', String(button.dataset.framing === mode));
 }
 on(root, 'vf-battle-change', () => {
  playing.textContent = 'LIVE THEATER';
  $('observerWatchHint').textContent = '30× is the cinematic pace. Use 1× for slow naval time, or follow a command ship.';
  setFraming('context');
  setPanel(true);
  if(resultDialog.open)resultDialog.close();
 });
 on($('sound'),'change',()=>{soundToggle.textContent=$('sound').checked?'Sound on':'Sound off';soundToggle.setAttribute('aria-pressed',String($('sound').checked));$('observerAudio').checked=$('sound').checked;});

 // Native `close` events arrive asynchronously. Restore synchronously on our
 // close paths so a quick reopen cannot inherit the preceding session's pause.
 function close(didLaunch = false) {
  if (!sessionOpen) return;
  sessionOpen = false;
  if (dialog.open) dialog.close();
  if (!didLaunch && !disposed) root.__studio.pause(wasPaused);
  if (didLaunch) $('space').focus({preventScroll: true});
  else previousFocus?.isConnected && previousFocus.focus({preventScroll: true});
 }
 on($('observerClose'), 'click', () => {if (!busy) close();});
 on(dialog, 'keydown', event => event.stopPropagation());
 on(dialog, 'cancel', event => {event.preventDefault(); if (!busy) close();});
 on(dialog, 'close', () => {
  if (!dialog.open) close();
 });
 on($('observerCustom'), 'click', () => {
  close();
  root.dispatchEvent(new CustomEvent('vf-open-battle-setup', {detail: {setup: true}}));
 });
 on($('observerLaunch'), 'click', async () => {
  if (busy || !$('observerSeed').reportValidity()) return;
  const seed = Number($('observerSeed').value);
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 4294967295) return;
  // Resume the audio context in this trusted gesture, including when a saved
  // preference already has sound enabled but this page has not opened audio.
  $('sound').checked=$('observerAudio').checked;
  $('sound').dispatchEvent(new Event('change',{bubbles:true}));
  busy = true;
  dialog.setAttribute('aria-busy', 'true');
  for (const control of dialog.querySelectorAll('button,input')) control.disabled = true;
  $('observerStatus').textContent = 'Assembling the fleets…';
  try {
   const config = configuration(selected, seed);
   await root.__studio.scene(config);
   if(rules.fleetWarfare){$('timescale').value=String(root.__battleTime.recommendedSpeed());$('timescale').dispatchEvent(new Event('input',{bubbles:true}));}
   root.__living.tab('watch');
   setFraming('cinematic');
   root.__living.watch(true);
   $('observerNowPlaying').textContent = selected.title.toUpperCase();
   $('observerWatchHint').textContent = selected.watch;
   $('observerStatus').textContent = '';
   close(true);
   root.__studio.pause(false);
   setPanel(false);
   if($('observerCinema').checked!==root.classList.contains('cinema'))$('cinema').click();
   $('space').focus({preventScroll: true});
  } catch (error) {
   $('observerStatus').textContent = error?.message || String(error);
  } finally {
   busy = false;
   dialog.removeAttribute('aria-busy');
   for (const control of dialog.querySelectorAll('button,input')) control.disabled = false;
  }
 });

 // Observe existing tab/UX state, rather than polling simulation state or
 // intercepting input. Inspecting a vessel brings its original panel back.
 const observer = new MutationObserver(() => {
  const current = nav.querySelector('[data-command-tab][aria-selected="true"]')?.dataset.commandTab;
  if (current && current !== selectedTab) {
   selectedTab = current;
   root.dataset.observerTab = current;
   if (current !== 'watch') {setPanel(true);if(root.classList.contains('cinema'))$('cinema').click();}
  }
  const nowModern = root.classList.contains('ux-v2');
  if (nowModern !== modern) {
   modern = nowModern;
   record.open = !modern;
   if (!modern) setPanel(true);
  }
 });
 observer.observe(nav, {subtree: true, attributes: true, attributeFilter: ['aria-selected']});
 observer.observe(root, {attributes: true, attributeFilter: ['class']});
 const resultDialog=node('dialog','obs-result-dialog');resultDialog.id='observerResult';resultDialog.setAttribute('aria-labelledby','observerResultTitle');
 resultDialog.innerHTML='<div class="obs-result-image"><img id="observerResultImage" alt="The real battlefield at the end of this encounter"></div><div class="obs-result-body"><span class="obs-kicker">ENCOUNTER COMPLETE</span><h2 id="observerResultTitle"></h2><p id="observerResultPair"></p><div id="observerResultNumbers" class="obs-result-numbers"></div><p id="observerResultDetail"></p><div class="obs-result-actions"><button id="observerReplay" class="obs-primary" type="button">Replay same seed</button><button id="observerResultInspect" type="button">Inspect the aftermath</button><button id="observerResultStage" type="button">Stage another battle</button></div><p id="observerResultError" role="status"></p></div>';
 root.append(resultDialog);
 let resultConfig=null,resultEpoch=0;
 on(root,'vf-battle-change',()=>{resultEpoch++;});
 on(root,'vf-arena-complete',event=>{
  const epoch=resultEpoch,result=event.detail,config=game.configuration();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(disposed||epoch!==resultEpoch)return;
   resultConfig=config;
   const winner=result.winner==='draw'?null:Number(result.winner),pair=[name(config.defender),name(config.attacker)],ledger=root.__living.ledger(),seconds=Math.round(result.completedAt||game.status().sim);
   $('observerResultTitle').textContent=winner===null?'Mutual destruction.':pair[winner]+' holds the field.';
   $('observerResultPair').textContent=pair.join(' / ');
   const numbers=$('observerResultNumbers');numbers.replaceChildren();
   for(const [label,value]of [['DURATION',Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')],['SHIPS REMAINING',(result.alive||[]).reduce((n,v)=>n+v,0)],['SHIPS LOST',ledger.teams.reduce((n,t)=>n+t.ships,0)]]){const row=node('div','');row.append(node('small','',label),node('strong','',String(value)));numbers.append(row);}
   const best=game.contributors()[0];$('observerResultDetail').textContent=best?(best.name||'Leading contributor')+' · '+Math.round(best.damage).toLocaleString()+' enemy hull damage recorded.':'The last active fleets and paid ordnance have resolved. The wreckage is yours to inspect.';
   try{$('observerResultImage').src=$('space').toDataURL('image/png');$('observerResultImage').hidden=false;}catch{$('observerResultImage').hidden=true;}
   $('observerResultError').textContent='';if(!resultDialog.open)resultDialog.showModal();
  }));
 });
 on($('observerResultInspect'),'click',()=>{resultDialog.close();$('space').focus();});
 on($('observerResultStage'),'click',()=>{resultDialog.close();open(selected.id);});
 on($('observerReplay'),'click',async()=>{
  if(!resultConfig)return;const config=resultConfig;
  $('observerReplay').disabled=true;
  try{await root.__studio.scene(config);root.__living.tab('watch');setFraming('cinematic');root.__living.watch(true);setPanel(false);root.__studio.pause(false);if(resultDialog.open)resultDialog.close();}
  catch(error){$('observerResultError').textContent=error?.message||String(error);}
  finally{$('observerReplay').disabled=false;}
 });
 on(resultDialog,'keydown',event=>event.stopPropagation());
 root.__observatory = {
  open,
  dispose() {
   if (disposed) return;
   disposed = true;
   observer.disconnect();
   abort.abort();
   if (dialog.open) dialog.close();
   dialog.remove();
   resultEpoch++;resultDialog.remove();
  }
 };
})();
