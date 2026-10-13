// Browser-serializable, fixed-seed battle. No caps, balance overrides or camera
// shortcuts: both builds run the same real weapons, collisions and wreck rules.
export function setupSwarmBattle({ships = 460,armaments,expansionOff=false,compactOff=false} = {}) {
  if (!Number.isInteger(ships) || ships < 62 || ships % 2) throw new Error("Swarm size must be an even integer >= 62");
  const fightersPerTeam = ships / 2 - 30;
  const t = document.getElementById('vf').__test;
  t.pause(true);
  // Historical comparisons disable expansion rules before any fixture actor
  // is spawned. The reset-button path otherwise retains its original defaults.
  if(t.resetWithArmaments&&(armaments!==undefined||expansionOff||compactOff))t.resetWithArmaments(armaments===undefined?true:armaments,{...((expansionOff||compactOff)?{hullDesigns:false,capitalAdvance:false,spentHulks:false}:{}),...(expansionOff?{catastrophe:false,exotics:false}:{}),...(compactOff?{compactFighters:false}:{})});else document.getElementById('reset').click();
  t.pause(true);
  const st = t.state();
  st.options.production = false;
  st.options.reinforce = false;
  st.options.director = false;
  for (const s of st.ships) s.alive = false;
  t.__save.syncRoster(st.ships);
  t.refreshSpatialIndex();
  const fleets = [[], []];
  for (const team of [0, 1]) {
    const dir = team ? -1 : 1;
    for (let i = 0; i < 18; i++) {
      const type = ['cruiser', 'destroyer', 'frigate'][i % 3];
      const s = t.spawn(team, type, 72000 - dir * (850 + Math.floor(i / 9) * 270), 42000 + (i % 9 - 4) * 260, false);
      if (!s) throw new Error('Swarm fixture could not place escort ' + team + ':' + i);
      fleets[team].push(s);
    }
    for (let i = 0; i < fightersPerTeam; i++) {
      const s = t.spawn(team, 'fighter', 72000 - dir * (500 + Math.floor(i / 40) * 40), 42000 + (i % 40 - 19.5) * 52, false);
      if (!s) throw new Error('Swarm fixture could not place fighter ' + team + ':' + i);
      fleets[team].push(s);
    }
    for (let i = 0; i < 12; i++) {
      const s = t.spawn(team, 'bomber', 72000 - dir * 1450, 42000 + (i - 5.5) * 175, false);
      if (!s) throw new Error('Swarm fixture could not place bomber ' + team + ':' + i);
      fleets[team].push(s);
    }
  }
  for (const team of [0, 1]) for (let i = 0; i < fleets[team].length; i++) {
    const s = fleets[team][i], enemy = fleets[1 - team][i % 18];
    s.objective = 6;
    s.aiNext = 9999;
    s.order = {kind: 'attack', id: enemy.id};
    s.target = enemy;
  }
  t.refreshSpatialIndex();
  Object.assign(st.camera, {x:72000, tx:72000, y:42000, ty:42000, z:12, tz:12});
  return {ships:fleets[0].length + fleets[1].length, fighters:fightersPerTeam * 2, escorts:36, bombers:24};
}
