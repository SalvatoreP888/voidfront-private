// VF-038: legal fleets, three simultaneous system fights, normal growth rules.
// Only initial placement/orders are scenario-specific; stats and cadences stay.
export function setupSustainedBattle({kind='mixed',ships:requestedShips,armaments,expansionOff=false,compactOff=false,defender,attacker:requestedAttacker}={}) {
 if(requestedShips!==undefined&&(!Number.isInteger(requestedShips)||requestedShips<62||requestedShips%2))throw new Error('Expected an even fleet size of at least 62');
 const root=document.getElementById('vf'),t=root.__test;t.pause(true);
 const faction=document.getElementById('humanFaction'),attacker=document.getElementById('enemyFaction');
 for(const [value,select]of [[defender,faction],[requestedAttacker,attacker]])if(value!==undefined&&(typeof value!=='string'||![...select.options].some(option=>option.value===value)))throw new Error('Unknown sustained battle faction '+value);
 faction.value=defender??(kind==='veyra'?'veyra':kind==='machine'?'machine':kind==='militia'?'militia':'aegis');faction.dispatchEvent(new Event('change'));t.pause(true);
 attacker.value=requestedAttacker??(kind==='veyra'?'aegis':kind==='machine'?'machine':'xenohive');attacker.dispatchEvent(new Event('change'));t.pause(true);
 if(t.resetWithArmaments&&(armaments!==undefined||expansionOff||compactOff))t.resetWithArmaments(armaments===undefined?true:armaments,{...((expansionOff||compactOff)?{hullDesigns:false,capitalAdvance:false,spentHulks:false}:{}),...(expansionOff?{catastrophe:false,exotics:false}:{}),...(compactOff?{compactFighters:false}:{})});else document.getElementById('reset').click();t.pause(true);const st=t.state();
 Object.assign(st.options,{production:true,reinforce:true,director:false,shakes:false,speed:1});
 // Exercise the existing player-selectable maximum debris lifetime without
 // changing the game's default or any lifetime rule.
 const debris=document.getElementById('debrisLifetime');debris.value='30';debris.dispatchEvent(new Event('input'));
 for(const s of st.ships)s.alive=false;t.__save.syncRoster(st.ships);t.refreshSpatialIndex();
 const systems=st.systems,fleets=[[],[]],count=requestedShips!==undefined?requestedShips/2:kind==='capital'?90:kind==='militia'?300:500;
 for(const team of [0,1])for(let i=0;i<count;i++){
  const system=i%3,g=systems[system],slot=Math.floor(i/3),dir=team?-1:1;
  let type;
  if(kind==='capital')type=['battleship','carrier','flagship','cruiser','destroyer','frigate'][slot%6];
  else if(slot<18)type=kind==='militia'?['cruiser','destroyer','frigate'][slot%3]:['carrier','battleship','cruiser','destroyer','frigate','bomber'][slot%6];
  else type=slot%13===0?'bomber':'fighter';
  const heavy=type!=='fighter'&&type!=='bomber',column=heavy?Math.floor(slot/10):Math.floor((slot-18)/38),row=heavy?slot%10:slot%38;
  const x=g.x-dir*(heavy?1000+column*680:500+Math.max(0,column)*55),y=g.y+(row-(heavy?4.5:18.5))*(heavy?610:65);
  const s=t.spawn(team,type,x,y,false);if(!s)throw new Error('Could not place '+kind+' '+team+':'+i+' '+type);
  s.objective=system===0?5:system===1?6:14;s.aiNext=0;fleets[team].push(s);
 }
 for(const team of [0,1])for(let i=0;i<fleets[team].length;i++){
  const s=fleets[team][i],enemy=fleets[1-team][i];s.order={kind:'attack',id:enemy.id};s.target=enemy;
 }
 t.refreshSpatialIndex();Object.assign(st.camera,{x:72000,tx:72000,y:42000,ty:42000,z:6,tz:6});
 return{kind,ships:count*2,perSystem:systems.map(g=>st.ships.filter(s=>s.alive&&s.systemId===g.id).length),production:st.options.production,reinforce:st.options.reinforce,debrisSeconds:st.debrisCleanup.seconds,maxInitialId:Math.max(...st.ships.map(s=>s.id)),launched:st.launched.slice(),...(defender===undefined&&requestedAttacker===undefined?{}:{factions:[faction.value,attacker.value],rules:root.__v3.rules(),native:st.ships.filter(s=>s.alive).every(s=>!s.componentCustom),reinforcements:[st.options.reinforceDefender,st.options.reinforceAttacker]})};
}
