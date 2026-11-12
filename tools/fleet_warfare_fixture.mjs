// Real stock armadas with interleaved opposing firing lanes. Browser serializable.
export const fleetBenchmarkFixtureVersion='fleet-warfare-armada-v3';
export async function prepareFleetBattle(input=1024){
 const size=typeof input==='number'?input:input.size,kind=typeof input==='number'?'mixed':input.kind||'mixed';
 if(![64,128,256,512,1024,2048,4096].includes(size)||!['mixed','capital','ordnance','terrain'].includes(kind))throw Error('Unsupported benchmark fixture.');const g=vf(),each=size/1024;if(g.__v3.rules().format!==3)throw Error('Fleet benchmarks require rules format 3; set VF_RULES_FORMAT=3.');
 const classes=kind==='capital'?[['flagship',8],['battleship',24],['cruiser',48],['destroyer',64],['frigate',112]]:kind==='ordnance'?[['flagship',4],['battleship',12],['cruiser',24],['destroyer',48],['frigate',64],['bomber',128]]:[['cruiser',8],['destroyer',24],['frigate',80]],counts=classes.map(([type,n])=>[type,Math.floor(n*each)]);counts.push(['fighter',size/2-counts.reduce((n,r)=>n+r[1],0)]);
 const factions=kind==='ordnance'?['imperium','machine']:['aegis','veyra'];let terrain=[];
 if(kind==='terrain'){await g.__v3.start({...g.__v3.configuration(),seed:1048576,map:undefined,scene:undefined,production:false,reinforceDefender:false,reinforceAttacker:false});g.__studio.pause(true);terrain=g.__test.state().rocks.slice(0,16);if(!terrain.length)throw Error('Terrain fixture requires actual stock asteroids.');}
 const config={...g.__v3.configuration(),map:'open-space',defender:factions[0],attacker:factions[1],seed:1048576,production:false,reinforceDefender:false,reinforceAttacker:false,scene:{version:1,formation:'cloud',distance:900,teams:factions.map(f=>counts.flatMap(([type,count])=>Array.from({length:Math.ceil(count/100)},(_,i)=>({blueprint:g.__shipyard.preset(f,type),count:Math.min(100,count-i*100)}))))}};
 await g.__v3.start(config);g.__studio.pause(true);if(kind==='ordnance')g.__test.setNukes(true);const t=g.__test,st=t.state(),bounds=g.__v3.status().arena.bounds,teams=[0,1].map(team=>st.ships.filter(s=>s.alive&&s.team===team)),columns=Math.ceil(Math.sqrt(size*bounds.w/bounds.h)),rows=Math.ceil(size/columns),grid=[],indices=[0,0],pad=350;
 for(let y=0;y<rows;y++)for(let x=0;x<columns&&grid.length<size;x++){
  let team=(x+y)%2;if(indices[team]>=teams[team].length)team=1-team;const s=teams[team][indices[team]++];s.x=s.px=bounds.x+pad+x*(bounds.w-pad*2)/Math.max(1,columns-1);s.y=s.py=bounds.y+pad+y*(bounds.h-pad*2)/Math.max(1,rows-1);s.vx=s.vy=s.driveOmega=s.impactSpin=0;s.warp=0;s.transit=null;s.homeStart=null;s.departAt=0;s.systemId=1;grid.push(s);
 }
 for(let i=0;i<grid.length;i++){
  const s=grid[i],x=i%columns,y=(i/columns)|0;let target=null,dd=Infinity;
  for(const j of [x?i-1:-1,x<columns-1?i+1:-1,y?i-columns:-1,i+columns<grid.length?i+columns:-1]){const q=grid[j];if(q&&q.team!==s.team){const d=Math.hypot(q.x-s.x,q.y-s.y);if(d<dd){dd=d;target=q;}}}target??=teams[1-s.team][0];
  s.target=target;s.order={kind:'attack',id:target.id};s.angle=s.turret=Math.atan2(target.y-s.y,target.x-s.x);s.aiVel=null;s.aiNext=s.scan=0;
  for(const m of [...(s.arsenal?.mounts||[]),...(s.extraArsenal?.mounts||[]),...(s.ancient?.mounts||[]),...(s.componentState?.mounts||[])])if(m){m.angle=s.angle;m.cooldown=0;}
 }
 if(kind==='terrain')for(let i=0;i<terrain.length;i++){const rock={...terrain[i],x:bounds.x+bounds.w*(i%4+1)/5,y:bounds.y+bounds.h*(Math.floor(i/4)+1)/5};st.rocks.push(rock);if(st.statics!==st.rocks)st.statics.push(rock);}
 t.refreshSpatialIndex();if(kind==='terrain')t.step(1); // Commit actual terrain colliders before a worker save/restore.
 st.options.shakes=false;return{ships:grid.length,columns,rows,bounds,kind,seed:1048576,rules:g.__v3.rules(),designCounts:counts,factions,nukes:kind==='ordnance',terrain:st.rocks.length,preparationTicks:kind==='terrain'?1:0,mounts:st.ships.reduce((n,b)=>n+(b.componentState?.mounts.filter(Boolean).length||0),0),allocatedMaterialCells:st.ships.reduce((n,b)=>n+b.model.mat.length,0),materialCells:st.ships.reduce((n,b)=>n+b.model.mat.reduce((n,m)=>n+!!m,0),0)};
}
