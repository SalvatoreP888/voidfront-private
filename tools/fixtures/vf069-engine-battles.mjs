// Current V3 rules, actual component hulls, production and campaign relief.
// Positions select a repeatable workload; no physical actor or contact is capped.
export async function engineBattle({ships, left, right, density}) {
  const g = vf(), t = g.__test, v = g.__v3;
  await v.start({...v.configuration(), defender: left, attacker: right, seed: 69021,
    production: true, reinforceDefender: true, reinforceAttacker: true,
    customFactions: [], scene: undefined, rules: v.defaultRules()});
  t.pause(true);
  const st = t.state();
  for (const ship of st.ships) ship.alive = false;
  t.__save.syncRoster(st.ships);
  for (const key of ['rounds', 'pending', 'wrecks', 'chips']) st[key].length = 0;
  t.refreshSpatialIndex();
  Object.assign(st.options, {speed: 1, production: true, reinforce: true,
    reinforceDefender: true, reinforceAttacker: true, shakes: false, director: false});
  for (const team of [0, 1]) for (let i = 0; i < ships / 2; i++) {
    const system = density === 'dense' ? 0 : i % 3, center = st.systems[system];
    const slot = density === 'dense' ? i : Math.floor(i / 3);
    const type = slot < 18 ? ['carrier', 'battleship', 'cruiser', 'destroyer', 'frigate', 'bomber'][slot % 6] : slot % 13 === 0 ? 'bomber' : 'fighter';
    const heavy = !['fighter', 'bomber'].includes(type), sign = team ? -1 : 1;
    const column = heavy ? Math.floor(slot / 10) : Math.floor((slot - 18) / 38), row = heavy ? slot % 10 : slot % 38;
    const ship = t.spawn(team, type,
      center.x - sign * (heavy ? 1000 + column * 680 : 500 + Math.max(0, column) * 55),
      center.y + (row - (heavy ? 4.5 : 18.5)) * (heavy ? 610 : 65), false);
    if (!ship) throw Error('Benchmark failed to place the full physical fleet');
    Object.assign(ship, {objective: system === 0 ? 5 : system === 1 ? 6 : 14,
      homeStart: null, departAt: 0, warp: 0, order: null, scan: 0, aiNext: 0});
  }
  t.refreshSpatialIndex();
  // Keep the complete combat front visible, including in distributed fixtures.
  const center = density === 'dense' ? st.systems[0] : {x: 72000, y: 42000};
  Object.assign(st.camera, {x: center.x, tx: center.x, y: center.y, ty: center.y, z: 6, tz: 6});
  return {ships: st.ships.filter(s => s.alive).length,
    teams: [0, 1].map(team => st.ships.filter(s => s.alive && s.team === team).length),
    rules: v.rules(), production: st.options.production,
    reinforcements: [st.options.reinforceDefender, st.options.reinforceAttacker]};
}
