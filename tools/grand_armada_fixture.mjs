// Runs inside the page. The observatory owns the seed, rosters, formation,
// cinematic timing and Director setup. Pause between scene assembly and RAF.
export async function prepareGrandArmada() {
  const game = vf();
  game.__observatory.open('armada');
  const dialog = document.getElementById('observatoryDialog');
  const seed = Number(document.getElementById('observerSeed').value);
  await new Promise((resolve, reject) => {
    const observer = new MutationObserver(() => {
      if (dialog.hasAttribute('aria-busy')) return;
      observer.disconnect();
      if (dialog.open) return reject(Error(document.getElementById('observerStatus').textContent));
      game.__studio.pause(true);
      resolve();
    });
    observer.observe(dialog, {attributes: true, attributeFilter: ['aria-busy']});
    document.getElementById('observerLaunch').click();
  });
  const state = game.__test.state(), fleets = [{}, {}];
  for (const ship of state.ships) {
    const roster = fleets[ship.team];
    roster[ship.type] = (roster[ship.type] || 0) + 1;
  }
  if (seed !== 1048576 || state.tick !== 0 || state.options.speed !== 30 ||
      !fleets.every(f => f.cruiser === 8 && f.destroyer === 24 && f.frigate === 80 && f.fighter === 400)) {
    throw Error('Grand Armada did not open at its authored starting state: ' + JSON.stringify({seed,tick:state.tick,speed:state.options.speed,fleets}));
  }
  const formation=state.ships.map(s=>[s.id,s.team,s.type,s.modelKey,s.x,s.y,s.angle,s.warp,s.order?.kind,s.order?.x,s.order?.y]);
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(formation)));
  const formationSHA256=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  return {scenario:'armada', seed, ships:state.ships.length, fleets, tick:state.tick, formationSHA256};
}

export async function expandNativeCanvas() {
  const game=vf(),fullscreen=game.requestFullscreen;
  try {
    game.requestFullscreen=undefined;
    if(!game.classList.contains('expanded'))await document.getElementById('fullscreen').onclick();
  } finally {game.requestFullscreen=fullscreen;}
  if(!game.classList.contains('cinema'))document.getElementById('cinema').click();
}
export function nativeCanvasReady() {
  const canvas=document.getElementById('space'),box=canvas.getBoundingClientRect();
  return canvas.width===1920&&canvas.height===1080&&canvas.clientWidth===1920&&canvas.clientHeight===1080&&
    box.x===0&&box.y===0&&innerWidth===1920&&innerHeight===1080&&devicePixelRatio===1;
}
