// Real stock armadas with interleaved opposing firing lanes. Browser serializable.
export const fleetBenchmarkFixtureVersion='fleet-warfare-armada-v2';
export async function prepareFleetBattle(size=1024){
 if(![1024,2048].includes(size))throw Error('Unsupported benchmark size.');const g=vf(),each=size/1024;
 const config={...g.__v3.configuration(),map:'open-space',defender:'aegis',attacker:'veyra',seed:1048576,production:false,reinforceDefender:false,reinforceAttacker:false,scene:{version:1,formation:'cloud',distance:900,teams:['aegis','veyra'].map(f=>[['cruiser',8*each],['destroyer',24*each],['frigate',80*each],...Array.from({length:4*each},()=>['fighter',100])].flatMap(([type,count])=>Array.from({length:Math.ceil(count/100)},(_,i)=>({blueprint:g.__shipyard.preset(f,type),count:Math.min(100,count-i*100)}))))}};
 await g.__v3.start(config);g.__studio.pause(true);const t=g.__test,st=t.state(),bounds=g.__v3.status().arena.bounds,teams=[0,1].map(team=>st.ships.filter(s=>s.alive&&s.team===team)),columns=Math.ceil(Math.sqrt(size*bounds.w/bounds.h)),rows=Math.ceil(size/columns),grid=[],indices=[0,0],pad=350;
 for(let y=0;y<rows;y++)for(let x=0;x<columns&&grid.length<size;x++){
  let team=(x+y)%2;if(indices[team]>=teams[team].length)team=1-team;const s=teams[team][indices[team]++];s.x=s.px=bounds.x+pad+x*(bounds.w-pad*2)/Math.max(1,columns-1);s.y=s.py=bounds.y+pad+y*(bounds.h-pad*2)/Math.max(1,rows-1);s.vx=s.vy=s.driveOmega=s.impactSpin=0;s.warp=0;s.transit=null;s.homeStart=null;s.departAt=0;s.systemId=1;grid.push(s);
 }
 for(let i=0;i<grid.length;i++){
  const s=grid[i],x=i%columns,y=(i/columns)|0;let target=null,dd=Infinity;
  for(const j of [x?i-1:-1,x<columns-1?i+1:-1,y?i-columns:-1,i+columns<grid.length?i+columns:-1]){const q=grid[j];if(q&&q.team!==s.team){const d=Math.hypot(q.x-s.x,q.y-s.y);if(d<dd){dd=d;target=q;}}}target??=teams[1-s.team][0];
  s.target=target;s.order={kind:'attack',id:target.id};s.angle=s.turret=Math.atan2(target.y-s.y,target.x-s.x);s.aiVel=null;s.aiNext=s.scan=0;
  for(const m of [...(s.arsenal?.mounts||[]),...(s.extraArsenal?.mounts||[]),...(s.ancient?.mounts||[]),...(s.componentState?.mounts||[])])if(m){m.angle=s.angle;m.cooldown=0;}
 }
 t.refreshSpatialIndex();st.options.shakes=false;return{ships:grid.length,columns,rows,bounds};
}
